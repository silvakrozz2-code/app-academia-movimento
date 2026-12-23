import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/client.js';
import {
  concluirRedirectGoogle, entrarComGoogle, googleDisponivel, firebaseDisponivel,
  entrarComEmail, criarContaComEmail, enviarRedefinicaoSenha,
} from '../firebase.js';
import {
  exerciciosData as fallbackExercicios,
  gruposExercicios as fallbackGrupos,
  metasData as fallbackMetas,
  notificacoesData as fallbackNotifs,
  treinoPersonal as fallbackTreino,
  fichaDemo,
  usuarioData as fallbackUsuario,
  planosData,
} from '../data/fallbackData.js';

const AppContext = createContext(null);

// Modo demonstração (dados de exemplo) só existe em desenvolvimento, ou se for ligado de propósito
// com VITE_ENABLE_DEMO=true. Em produção, erro de login é erro de login.
// Modo demonstração desligado: o app usa só contas reais.
const DEMO_ENABLED = false;

const PAGES = ['home', 'exercicios', 'workout', 'metas', 'perfil', 'calorias', 'configuracoes'];
const CHECKIN_KEY = 'mv_checkins';
const SESSOES_KEY = 'mv_sessoes';
const DONO_HIST_KEY = 'mv_hist_dono'; // de qual conta é o histórico guardado neste aparelho
// Cópia dos dados da última abertura: o app abre NA HORA com ela e atualiza com o servidor por trás.
const CACHE_KEY = 'mv_cache';

// Apaga o histórico local (check-ins/sessões e a cópia dos dados) — usado ao sair e ao trocar
// de conta, para um aluno nunca ver os dados de outro no mesmo celular.
function limparHistoricoLocal() {
  try { [CHECKIN_KEY, SESSOES_KEY, DONO_HIST_KEY, CACHE_KEY, 'mv_feitos'].forEach((k) => localStorage.removeItem(k)); } catch { /* sem storage */ }
}

function lerCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    return c && c.v === 1 && c.user?.id && c.user.role === 'aluno' ? c : null;
  } catch {
    return null;
  }
}

// Conta da equipe entrou pelo app do aluno: passa a sessão para o painel (/admin),
// que guarda o próprio login — assim ele abre já logado, sem outro "Entrar com Google".
function entregarAoPainel(token) {
  try { if (token) localStorage.setItem('mv_admin_token', token); } catch { /* sem storage */ }
  api.logout();
}

function pageFromHash() {
  const h = window.location.hash.replace(/^#\/?/, '');
  return PAGES.includes(h) ? h : 'home';
}

// yyyy-mm-dd no fuso local (toISOString() usaria UTC e viraria o dia à noite no Brasil)
export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadSessoes() {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSOES_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function loadCheckins() {
  try {
    const raw = JSON.parse(localStorage.getItem(CHECKIN_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de <AppProvider>');
  return ctx;
}

export function AppProvider({ children }) {
  const [booting, setBooting] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [user, setUser] = useState(null);
  // true quando os dados na tela são reais (vieram do servidor ou da cópia da última abertura).
  // Só então a cópia é regravada — nunca com os dados de exemplo iniciais.
  const [sincronizado, setSincronizado] = useState(false);

  const [page, setPageState] = useState(pageFromHash);
  const [checkins, setCheckins] = useState(loadCheckins);
  const [sessoes, setSessoes] = useState(loadSessoes);

  // Histórico local é de UMA conta: se quem entrou é outra pessoa, começa do zero.
  useEffect(() => {
    if (!user?.id) return;
    let dono = null;
    try { dono = localStorage.getItem(DONO_HIST_KEY); } catch { /* sem storage */ }
    if (dono !== String(user.id)) {
      limparHistoricoLocal();
      setCheckins([]);
      setSessoes([]);
      try { localStorage.setItem(DONO_HIST_KEY, String(user.id)); } catch { /* sem storage */ }
    }
  }, [user?.id]);

  // Navegação sincronizada com a URL (#/metas): o botão "voltar" do celular passa a funcionar
  // e dá para abrir o app direto numa aba.
  const setPage = useCallback((next) => {
    setPageState(next);
    const target = `#/${next}`;
    if (window.location.hash !== target) window.location.hash = target;
  }, []);

  useEffect(() => {
    const onHash = () => setPageState(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const [exercicios, setExercicios] = useState(fallbackExercicios);
  const [grupos, setGrupos] = useState(fallbackGrupos);
  const [activeGroup, setActiveGroup] = useState('todos');

  const [metas, setMetas] = useState(fallbackMetas);
  const [progressoGeral, setProgressoGeral] = useState(68);

  const [treinoHoje, setTreinoHoje] = useState(fallbackTreino);
  // Ficha de treino (A/B/C...) montada pelo professor no painel /admin.
  // undefined = ainda carregando; null = aluno sem ficha.
  const [ficha, setFicha] = useState(undefined);
  const [fichaErro, setFichaErro] = useState(false); // ficha não carregou (rede/servidor)
  const [diaAbertoId, setDiaAbertoId] = useState(null); // dia exibido no sheet de treino

  const [notificacoes, setNotificacoes] = useState(fallbackNotifs);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);

  const [treinoModalOpen, setTreinoModalOpen] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  // acao opcional: { rotulo: 'Desfazer', onClick } — o aviso fica mais tempo e vira tocável.
  const showToast = useCallback((msg, icon = 'ti-check', acao = null) => {
    setToast({ msg, icon, acao, key: Date.now() });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), acao ? 5000 : 2800);
  }, []);
  const fecharToast = useCallback(() => { clearTimeout(toastTimer.current); setToast(null); }, []);

  const naoLidas = useMemo(() => notificacoes.filter(n => !n.read).length, [notificacoes]);

  // ─── Carregar dados reais da API (ignorando erros individualmente) ───
  const loadExercicios = useCallback(async (grupo = null) => {
    const res = await api.getExercicios(grupo);
    if (!res.error && res.data) {
      setExercicios(res.data.exercicios || []);
      if (res.data.grupos?.length) setGrupos(res.data.grupos);
      return true;
    }
    return false;
  }, []);

  const loadMetas = useCallback(async () => {
    const res = await api.getMetas();
    if (!res.error && res.data) {
      setMetas(res.data.metas || []);
      if (typeof res.data.progressoGeral === 'number') setProgressoGeral(res.data.progressoGeral);
      return true;
    }
    return false;
  }, []);

  const loadTreinoHoje = useCallback(async () => {
    const res = await api.getTreinoHoje();
    if (!res.error && res.data) {
      setTreinoHoje(res.data);
      return true;
    }
    return false;
  }, []);

  const loadFicha = useCallback(async () => {
    setFichaErro(false);
    const res = await api.getFichaMinha(dateKey());
    if (!res.error) {
      setFicha(res.data || null);
      return true;
    }
    // Sem isso a tela ficaria no "carregando" para sempre.
    setFichaErro(true);
    return false;
  }, []);

  const loadNotificacoes = useCallback(async () => {
    const res = await api.getNotificacoes();
    if (!res.error && res.data) {
      setNotificacoes(res.data.notificacoes || []);
      return true;
    }
    return false;
  }, []);

  // O histórico do servidor passa a ser a fonte da verdade; se a requisição falhar, mantém o local.
  const loadSessoesServidor = useCallback(async () => {
    const res = await api.getSessoes(30);
    if (res.error || !res.data?.sessoes) return;
    const lista = res.data.sessoes
      .map((x) => ({ d: x.data, t: x.tipo, s: x.segundos, k: x.kcal }))
      .reverse(); // servidor devolve mais recentes primeiro; o app guarda em ordem cronológica
    setSessoes(lista);
    try { localStorage.setItem(SESSOES_KEY, JSON.stringify(lista)); } catch { /* sem persistência */ }
  }, []);

  const loadAll = useCallback(async () => {
    // Histórico de treinos em paralelo (antes esperava as outras 5 chamadas terminarem).
    const sessoesP = loadSessoesServidor().catch(() => {});
    const results = await Promise.all([
      loadExercicios(),
      loadMetas(),
      loadTreinoHoje(),
      loadNotificacoes(),
      loadFicha(),
    ]);
    // Sem modo demonstração: se a API falhar, a tela mostra o estado vazio/offline.
    const semApi = results.every(ok => !ok);
    setDemoMode(false);
    // Sessão expirada já mostrou o próprio aviso; não troca por "verifique a conexão".
    if (semApi && api.isAuthenticated()) showToast('Não foi possível carregar seus dados. Verifique a conexão.', 'ti-wifi-off');
    await sessoesP;
    if (results.every(Boolean)) setSincronizado(true);
    return results.every(Boolean);
  }, [loadExercicios, loadMetas, loadTreinoHoje, loadNotificacoes, loadFicha, loadSessoesServidor, showToast]);

  // ─── Boot: tenta restaurar sessão ───
  useEffect(() => {
    (async () => {
      // Volta de um login com Google feito por redirecionamento (quando a janela foi bloqueada).
      const tokenGoogle = await concluirRedirectGoogle().catch(() => null);
      if (tokenGoogle) { await finalizarGoogle(tokenGoogle); setBooting(false); return; }
      if (api.isAuthenticated()) {
        // Abertura instantânea: com a cópia da última vez, a tela aparece já, sem esperar o
        // servidor (que pode levar segundos para "acordar"). O servidor confirma por trás.
        const c = lerCache();
        if (c) {
          setUser(c.user);
          if (Array.isArray(c.exercicios)) setExercicios(c.exercicios);
          if (c.grupos?.length) setGrupos(c.grupos);
          if (Array.isArray(c.metas)) setMetas(c.metas);
          if (typeof c.progressoGeral === 'number') setProgressoGeral(c.progressoGeral);
          if (c.treinoHoje) setTreinoHoje(c.treinoHoje);
          if (c.fichaDia === dateKey() && c.ficha !== undefined) setFicha(c.ficha); // ficha é do dia
          if (Array.isArray(c.notificacoes)) setNotificacoes(c.notificacoes);
          setSincronizado(true);
          setAuthed(true);
          setBooting(false);
          const res = await api.getProfile();
          if (!res.error && res.data) {
            api.renovarSessao().catch(() => {});
            setUser(res.data);
            await loadAll();
          } else if (res.status === 401 || res.status === 404) {
            encerrarSessao();
            showToast('Sua sessão expirou. Entre novamente.', 'ti-lock');
          } else {
            showToast('Sem conexão: mostrando seus dados da última vez.', 'ti-wifi-off');
          }
          return;
        }
        const res = await api.getProfile();
        if (!res.error && res.data) {
          api.renovarSessao().catch(() => {});
          setUser(res.data);
          setAuthed(true);
          await loadAll();
        } else if (res.status === 401 || res.status === 404) {
          // Token inválido/expirado ou usuário não existe mais.
          api.logout();
        } else {
          // Falha de rede/servidor: mantém o token (o usuário só está offline) e avisa,
          // para a tela de login não parecer que a pessoa foi deslogada sem motivo.
          showToast(res.offline
            ? 'Sem conexão. Verifique a internet e abra o app de novo.'
            : 'Não foi possível conectar agora. Tente de novo em instantes.', 'ti-wifi-off');
        }
      }
      setBooting(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entrarDemo = useCallback(() => {
    setUser(fallbackUsuario);
    setAuthed(true);
    setDemoMode(true);
    setFicha(fichaDemo);
    showToast('Modo demonstração', 'ti-device-mobile');
  }, [showToast]);

  // Resultado de login com Google (botão ou volta de redirecionamento).
  const finalizarGoogle = useCallback(async (idToken) => {
    const res = await api.loginGoogle(idToken);
    if (res.error) {
      showToast(res.message || 'Não foi possível entrar com o Google.', 'ti-alert-triangle');
      return { ok: false };
    }
    if (res.data.user?.role !== 'aluno') {
      entregarAoPainel(res.data.token);
      showToast('Conta da equipe. Abrindo o painel…', 'ti-lock');
      setTimeout(() => { window.location.href = '/admin/'; }, 900);
      return { ok: false };
    }
    setUser(res.data.user);
    setAuthed(true);
    setDemoMode(false);
    showToast(`Olá, ${res.data.user.nome.split(' ')[0]}!`, 'ti-check');
    await loadAll();
    return { ok: true };
  }, [loadAll, showToast]);

  const login = useCallback(async (email, senha) => {
    // Firebase configurado: e-mail/senha passa por ele (confirmação de e-mail + recuperar senha).
    if (firebaseDisponivel()) {
      try {
        const r = await entrarComEmail(email, senha);
        if (r.naoConfirmado) {
          showToast(`Confirme seu e-mail: reenviamos o link para ${email}.`, 'ti-mail');
          return { ok: false, naoConfirmado: true };
        }
        return await finalizarGoogle(r.token);
      } catch (err) {
        showToast(err.message, 'ti-alert-triangle');
        return { ok: false, message: err.message };
      }
    }
    const res = await api.login(email, senha);
    if (!res.error && res.data.user?.role && res.data.user.role !== 'aluno') {
      // Conta da equipe: o lugar dela é o painel.
      entregarAoPainel(res.data.token);
      showToast('Conta da equipe. Abrindo o painel…', 'ti-lock');
      setTimeout(() => { window.location.href = '/admin/'; }, 900);
      return { ok: false };
    }
    if (!res.error) {
      setUser(res.data.user);
      setAuthed(true);
      setDemoMode(false);
      showToast('Bem-vindo de volta!', 'ti-check');
      await loadAll();
      return { ok: true };
    }
    // Credencial errada, validação ou limite de tentativas: mostra o erro. NUNCA entra em demo.
    const serverDown = !res.status || res.status >= 500;
    if (serverDown && DEMO_ENABLED) {
      entrarDemo();
      return { ok: true, demo: true };
    }
    showToast(
      serverDown ? 'Servidor indisponível. Tente novamente em instantes.' : res.message,
      'ti-alert-triangle',
    );
    return { ok: false, message: res.message };
  }, [entrarDemo, finalizarGoogle, loadAll, showToast]);

  const loginGoogle = useCallback(async () => {
    try {
      const idToken = await entrarComGoogle();
      return idToken ? await finalizarGoogle(idToken) : { ok: false };
    } catch (err) {
      showToast(err.message, 'ti-alert-triangle');
      return { ok: false };
    }
  }, [finalizarGoogle, showToast]);

  const register = useCallback(async (nome, email, senha) => {
    if (firebaseDisponivel()) {
      try {
        await criarContaComEmail(nome, email, senha);
        showToast(`Conta criada! Confirme pelo link enviado para ${email} e depois entre.`, 'ti-mail');
        return { ok: true, confirmar: true };
      } catch (err) {
        showToast(err.message, 'ti-alert-triangle');
        return { ok: false, message: err.message };
      }
    }
    const res = await api.register(nome, email, senha);
    if (!res.error) {
      setUser(res.data.user);
      setAuthed(true);
      setDemoMode(false);
      showToast('Conta criada! Bem-vindo(a).', 'ti-check');
      await loadAll();
      return { ok: true };
    }
    showToast(res.message || 'Não foi possível cadastrar.', 'ti-alert-triangle');
    return { ok: false, message: res.message };
  }, [loadAll, showToast]);

  // "Esqueci minha senha" (e "Redefinir senha" nas Configurações).
  const recuperarSenha = useCallback(async (email) => {
    if (!firebaseDisponivel()) {
      showToast('Recuperação de senha indisponível neste ambiente.', 'ti-alert-triangle');
      return { ok: false };
    }
    try {
      await enviarRedefinicaoSenha(email);
      showToast(`Se houver conta com ${email}, o link para criar uma senha nova chegou no e-mail.`, 'ti-mail');
      return { ok: true };
    } catch (err) {
      showToast(err.message, 'ti-alert-triangle');
      return { ok: false };
    }
  }, [showToast]);

  // Limpeza comum a "Sair" e a sessão expirada: nada da conta fica no aparelho.
  const encerrarSessao = useCallback(() => {
    api.logout();
    // Se uma conta da equipe entrou por aqui, o acesso ao painel também foi guardado
    // neste aparelho (entregarAoPainel). Encerra os dois.
    try { localStorage.removeItem('mv_admin_token'); } catch { /* sem storage */ }
    limparHistoricoLocal();
    setSincronizado(false);
    setCheckins([]);
    setSessoes([]);
    setAuthed(false);
    setUser(null);
    setFicha(undefined);
    setFichaErro(false);
    setDemoMode(false);
  }, []);

  const logout = useCallback(() => {
    encerrarSessao();
    setPage('home');
    showToast('Você saiu da conta.', 'ti-logout');
  }, [encerrarSessao, setPage, showToast]);

  useEffect(() => {
    if (!authed || demoMode || !sincronizado || user?.role !== 'aluno') return undefined;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          v: 1, user, exercicios, grupos, metas, progressoGeral, treinoHoje, notificacoes,
          ...(ficha !== undefined ? { ficha, fichaDia: dateKey() } : {}),
        }));
      } catch { /* sem espaço/modo privado: só não abre instantâneo da próxima vez */ }
    }, 500);
    return () => clearTimeout(t);
  }, [authed, demoMode, sincronizado, user, exercicios, grupos, metas, progressoGeral, treinoHoje, ficha, notificacoes]);

  // Sessão expirou no meio do uso: volta para o login em vez de ficar "logado" com tudo falhando.
  useEffect(() => {
    api.onUnauthorized = () => {
      encerrarSessao();
      showToast('Sua sessão expirou. Entre novamente.', 'ti-lock');
    };
    return () => { api.onUnauthorized = null; };
  }, [encerrarSessao, showToast]);

  // A lista completa já está em memória: filtrar localmente evita uma requisição por clique
  // (e consumo do limite de requisições da API).
  const filterExercicios = useCallback((grupo) => {
    setActiveGroup(grupo);
  }, []);

  const visibleExercicios = useMemo(() => {
    if (activeGroup === 'todos') return exercicios;
    return exercicios.filter(e => e.group === activeGroup);
  }, [exercicios, activeGroup]);

  const openWA = useCallback((numero, mensagem = '') => {
    const msg = encodeURIComponent(mensagem);
    window.open(`https://wa.me/${numero}${msg ? '?text=' + msg : ''}`, '_blank');
  }, []);

  // Professor do aluno; sem professor definido (ou sem telefone), fala com a Recepção.
  const chamarPersonal = useCallback(() => {
    const nome = (user?.personal || '').split(' ')[0];
    const numero = user?.personalTel || user?.academiaWA;
    if (!numero) { showToast('WhatsApp ainda não cadastrado. Fale com a recepção.', 'ti-alert-triangle'); return; }
    openWA(numero, `Olá${nome && user?.personalTel ? `, ${nome}` : ''}! Sou ${user?.nome?.split(' ')[0] || 'aluno(a)'} da Movimento e tenho uma dúvida sobre o meu treino.`);
  }, [openWA, user, showToast]);

  const chamarAcademia = useCallback(() => {
    if (!user?.academiaWA) { showToast('WhatsApp da recepção ainda não cadastrado.', 'ti-alert-triangle'); return; }
    openWA(user.academiaWA, `Olá! Sou ${user?.nome?.split(' ')[0] || 'aluno(a)'} da academia Movimento e preciso de ajuda.`);
  }, [openWA, user, showToast]);

  const marcarTodasNotifsLidas = useCallback(async () => {
    setNotificacoes(prev => prev.map(n => ({ ...n, read: true })));
    if (!demoMode) await api.marcarTodasLidas();
    showToast('Todas marcadas como lidas', 'ti-check');
  }, [demoMode, showToast]);

  const updateUserProfile = useCallback(async (data) => {
    if (demoMode) {
      setUser(prev => ({ ...prev, ...data }));
      showToast('Perfil atualizado (modo demonstração)', 'ti-check');
      return { ok: true };
    }
    const res = await api.updateProfile(data);
    if (!res.error) {
      setUser(res.data);
      showToast('Perfil atualizado!', 'ti-check');
      return { ok: true };
    }
    showToast(res.message || 'Não foi possível atualizar.', 'ti-alert-triangle');
    return { ok: false, message: res.message };
  }, [demoMode, showToast]);

  // O aluno não troca o plano sozinho: pede, e o professor/dono confirma no painel.
  const pedirPlano = useCallback(async (planoNome) => {
    const res = planoNome ? await api.pedirPlano(planoNome) : await api.cancelarPedidoPlano();
    if (res.error) { showToast(res.message || 'Não foi possível enviar o pedido.', 'ti-alert-triangle'); return false; }
    setUser(res.data);
    showToast(planoNome ? 'Pedido enviado! A academia vai confirmar.' : 'Pedido cancelado.', planoNome ? 'ti-send' : 'ti-x');
    return true;
  }, [showToast]);

  // ─── Check-in de treino (salvo neste aparelho) ───
  const concluirTreino = useCallback(() => {
    const hoje = dateKey();
    setCheckins((prev) => {
      if (prev.includes(hoje)) return prev;
      const next = [...prev, hoje].slice(-120); // guarda ~4 meses
      try { localStorage.setItem(CHECKIN_KEY, JSON.stringify(next)); } catch { /* sem persistência */ }
      return next;
    });
  }, []);

  // Treino do modo Workout: guarda tempo e kcal e já conta como check-in do dia.
  const registrarSessao = useCallback((tipo, seg, kcal) => {
    setSessoes((prev) => {
      const next = [...prev, { d: dateKey(), t: tipo, s: seg, k: kcal }].slice(-200);
      try { localStorage.setItem(SESSOES_KEY, JSON.stringify(next)); } catch { /* sem persistência */ }
      return next;
    });
    concluirTreino();
    if (!demoMode) {
      api.criarSessao({ tipo, segundos: seg, kcal, data: dateKey() }).then((r) => {
        if (r.error) showToast('Treino salvo só neste aparelho (sem conexão).', 'ti-cloud-off');
      });
    }
  }, [concluirTreino, demoMode, showToast]);

  // Abre o sheet de treino num dia específico da ficha (padrão: o dia de hoje).
  const abrirTreino = useCallback((diaId = null) => {
    setDiaAbertoId(diaId || ficha?.hoje?.diaId || null);
    setTreinoModalOpen(true);
  }, [ficha]);

  // Conclui um dia da ficha: avança a rotação (A → B → C) e marca o check-in.
  const concluirDiaFicha = useCallback(async (diaId) => {
    concluirTreino();
    if (demoMode || !ficha) {
      setFicha((f) => f && ({ ...f, progresso: { ultimoDiaId: diaId, data: dateKey() }, hoje: { diaId, concluidoHoje: true } }));
      return { ok: true };
    }
    const res = await api.concluirDia(diaId, dateKey());
    if (!res.error) {
      setFicha(res.data);
      return { ok: true };
    }
    showToast(res.message || 'Treino salvo só neste aparelho.', 'ti-cloud-off');
    return { ok: false };
  }, [concluirTreino, demoMode, ficha, showToast]);

  // ─── CRUD de metas ─────────────────────────
  const recalcProgresso = useCallback((lista) => {
    if (lista.length === 0) return 0;
    return Math.round(lista.reduce((acc, m) => acc + (m.pct || 0), 0) / lista.length);
  }, []);

  const criarMeta = useCallback(async (dados) => {
    if (demoMode) {
      const nova = {
        id: `local-${Date.now()}`,
        icon: 'ti-target',
        iconClass: 'mi-r',
        fillColor: 'var(--red)',
        pct: 0,
        ...dados,
      };
      setMetas(prev => {
        const next = [...prev, nova];
        setProgressoGeral(recalcProgresso(next));
        return next;
      });
      showToast('Meta criada! 🎯', 'ti-target');
      return { ok: true };
    }
    const res = await api.criarMeta(dados);
    if (!res.error) {
      await loadMetas();
      showToast('Meta criada!', 'ti-target');
      return { ok: true };
    }
    showToast(res.message || 'Não foi possível criar a meta.', 'ti-alert-triangle');
    return { ok: false, message: res.message };
  }, [demoMode, loadMetas, recalcProgresso, showToast]);

  const atualizarMeta = useCallback(async (id, dados) => {
    if (demoMode) {
      setMetas(prev => {
        const next = prev.map(m => {
          if (m.id !== id) return m;
          const merged = { ...m, ...dados };
          const atualNum = parseFloat(String(merged.atual).replace(/[^0-9,.-]/g, '').replace(',', '.'));
          const metaNum = parseFloat(String(merged.meta).replace(/[^0-9,.-]/g, '').replace(',', '.'));
          if (!isNaN(atualNum) && !isNaN(metaNum) && metaNum > 0) {
            merged.pct = Math.min(100, Math.round((atualNum / metaNum) * 100));
          }
          return merged;
        });
        setProgressoGeral(recalcProgresso(next));
        return next;
      });
      showToast('Meta atualizada!', 'ti-check');
      return { ok: true };
    }
    const res = await api.atualizarMeta(id, dados);
    if (!res.error) {
      await loadMetas();
      showToast('Meta atualizada!', 'ti-check');
      return { ok: true };
    }
    showToast(res.message || 'Não foi possível atualizar a meta.', 'ti-alert-triangle');
    return { ok: false, message: res.message };
  }, [demoMode, loadMetas, recalcProgresso, showToast]);

  const refreshAll = useCallback(async () => {
    if (demoMode) {
      showToast('Modo demonstração — nada para atualizar.', 'ti-info-circle');
      return;
    }
    const ok = await loadAll();
    // Só confirma se tudo carregou e a sessão continua aberta; se falhou,
    // o aviso de erro (ou de sessão expirada) já foi mostrado e não é sobrescrito.
    if (ok && api.isAuthenticated()) showToast('Dados atualizados!', 'ti-refresh');
    else if (!ok && api.isAuthenticated()) showToast('Alguns dados não carregaram. Verifique a conexão.', 'ti-wifi-off');
  }, [demoMode, loadAll, showToast]);

  const value = {
    booting, authed, demoMode, user,
    page, setPage,
    exercicios: visibleExercicios, grupos, activeGroup, filterExercicios,
    metas, progressoGeral,
    treinoHoje,
    ficha, fichaErro, recarregarFicha: loadFicha, diaAbertoId, setDiaAbertoId, abrirTreino, concluirDiaFicha,
    notificacoes, naoLidas, notifPanelOpen, setNotifPanelOpen, marcarTodasNotifsLidas,
    treinoModalOpen, setTreinoModalOpen,
    toast, showToast, fecharToast,
    updateUserProfile, pedirPlano, atualizarUsuario: setUser,
    criarMeta, atualizarMeta, refreshAll,
    login, loginGoogle, googleDisponivel: googleDisponivel(), register, recuperarSenha, entrarDemo, logout, 
    checkins, concluirTreino, sessoes, registrarSessao,
    chamarPersonal, chamarAcademia, openWA,
    planosData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
