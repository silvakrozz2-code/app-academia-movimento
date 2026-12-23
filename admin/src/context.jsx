import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from './api/client.js';
import {
  concluirRedirectGoogle, entrarComGoogle, googleDisponivel, firebaseDisponivel, entrarComEmail, enviarRedefinicaoSenha,
} from './firebase.js';

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

// Rotas por hash: #/alunos, #/alunos/<id>, #/presets, #/painel, #/mensalidades, #/equipe
function lerRota() {
  const [secao = '', id = null] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { secao, id };
}

export const brl = (v) => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export const dataBR = (iso) => {
  if (!iso) return '—';
  const d = new Date(String(iso).length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
};
export function haQuanto(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dias = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 30) return `há ${dias} dias`;
  const meses = Math.floor(dias / 30);
  return meses === 1 ? 'há 1 mês' : `há ${meses} meses`;
}

export function AdminProvider({ children }) {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState(null);
  const [rota, setRota] = useState(lerRota);
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  // Guarda de alterações não salvas (editor de ficha registra aqui).
  const guarda = useRef(null);

  const showToast = useCallback((msg, tipo = 'ok') => {
    setToast({ msg, tipo, key: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const ir = useCallback((hash) => {
    if (guarda.current && !guarda.current()) return;
    window.location.hash = hash;
  }, []);

  useEffect(() => {
    const onHash = () => setRota(lerRota());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    api.onUnauthorized = () => { setUser(null); showToast('Sua sessão expirou. Entre novamente.', 'erro'); };
    (async () => {
      const tokenGoogle = await concluirRedirectGoogle().catch(() => null);
      if (tokenGoogle) {
        const res = await api.loginGoogle(tokenGoogle);
        if (!res.error) { setUser(res.data.user); setBooting(false); return; }
        showToast(res.message, 'erro');
      }
      if (api.hasToken()) {
        const res = await api.me();
        if (!res.error) { setUser(res.data); api.renovarSessao().catch(() => {}); }
        else if (res.status === 401 || res.status === 403) api.logout();
      }
      setBooting(false);
    })();
  }, [showToast]);

  const login = useCallback(async (email, senha) => {
    let res;
    if (firebaseDisponivel()) {
      // E-mail/senha pelo Firebase (a conta do professor é criada pelo dono no painel).
      try {
        const r = await entrarComEmail(email, senha);
        if (r.naoConfirmado) return { error: true, message: `Confirme seu e-mail pelo link enviado para ${email}.` };
        res = await api.loginGoogle(r.token);
      } catch (err) {
        return { error: true, message: err.message };
      }
    } else {
      res = await api.login(email, senha);
    }
    if (res.error) return res;
    setUser(res.data.user);
    window.location.hash = res.data.user.role === 'dono' ? '#/painel' : '#/alunos';
    return res;
  }, []);

  const loginGoogle = useCallback(async () => {
    let idToken;
    try { idToken = await entrarComGoogle(); } catch (err) { return { error: true, message: err.message }; }
    if (!idToken) return { cancelado: true };
    const res = await api.loginGoogle(idToken);
    if (res.error) return res;
    setUser(res.data.user);
    window.location.hash = res.data.user.role === 'dono' ? '#/painel' : '#/alunos';
    return res;
  }, []);

  const recuperarSenha = useCallback(async (email) => {
    if (!firebaseDisponivel()) return { error: true, message: 'Recuperação de senha indisponível neste ambiente.' };
    try { await enviarRedefinicaoSenha(email); return { ok: true }; } catch (err) { return { error: true, message: err.message }; }
  }, []);

  const logout = useCallback(() => {
    api.logout();
    setUser(null);
    window.location.hash = '';
  }, []);

  const value = { booting, user, isDono: user?.role === 'dono', rota, ir, guarda, toast, showToast, login, loginGoogle, recuperarSenha, googleDisponivel: googleDisponivel(), logout };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
