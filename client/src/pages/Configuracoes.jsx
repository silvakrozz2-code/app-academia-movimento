import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import api from '../api/client.js';
import Avatar, { prepararFotoPerfil } from '../components/Avatar.jsx';
import EditProfileModal from '../components/EditProfileModal.jsx';
import { situacaoSuporte, permissao, inscritoNeste, ativarNeste, desativarNeste } from '../utils/notificacoes.js';
import { vibrar } from '../utils/haptics.js';
import InstalarApp from '../components/InstalarApp.jsx';
import { appInstalado } from '../utils/instalar.js';
import { librasAtivo, ativarLibras, desativarLibras, estadoLibras } from '../utils/libras.js';

// Interruptor estilo iOS, acessível (role="switch").
function Chave({ ligado, onChange, rotulo, desativado = false }) {
  return (
    <button
      type="button" role="switch" aria-checked={ligado} aria-label={rotulo} disabled={desativado}
      className={`chave ${ligado ? 'on' : ''}`}
      onClick={() => { vibrar(6); onChange(!ligado); }}
    ><span /></button>
  );
}

const HORAS = Array.from({ length: 25 }, (_, h) => h);
const fmtH = (h) => `${String(h).padStart(2, '0')}:00`;

export default function Configuracoes() {
  const { user, atualizarUsuario, showToast, setPage, recuperarSenha, logout, setNotifPanelOpen } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const [salvandoFoto, setSalvandoFoto] = useState(false);
  const [noAparelho, setNoAparelho] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const inputFoto = useRef(null);
  const [libras, setLibras] = useState(librasAtivo);
  const [librasEstado, setLibrasEstado] = useState(estadoLibras);
  useEffect(() => {
    const ao = (e) => setLibrasEstado(e.detail);
    window.addEventListener('libras-estado', ao);
    return () => window.removeEventListener('libras-estado', ao);
  }, []);
  const librasFalhou = libras && librasEstado === 'falhou';
  const suporte = situacaoSuporte();
  const notif = user?.notif || { agua: { ativo: false, intervaloH: 2, inicio: 8, fim: 22 }, avisos: true };

  useEffect(() => { inscritoNeste().then(setNoAparelho).catch(() => {}); }, []);

  // Salva preferências com atualização otimista (volta atrás se o servidor recusar).
  const salvarPrefs = async (dados) => {
    const antes = user;
    atualizarUsuario((u) => ({ ...u, ...dados, notif: dados.notif ? { ...u.notif, ...dados.notif, agua: { ...u.notif.agua, ...(dados.notif.agua || {}) } } : u.notif }));
    const r = await api.salvarPreferencias(dados);
    if (r.error) { atualizarUsuario(antes); showToast(r.message, 'ti-alert-triangle'); return false; }
    atualizarUsuario(r.data);
    return true;
  };

  const trocarFoto = async (e) => {
    const arq = e.target.files?.[0];
    e.target.value = '';
    if (!arq) return;
    setSalvandoFoto(true);
    try {
      const foto = await prepararFotoPerfil(arq);
      const r = await api.salvarFoto(foto);
      if (r.error) throw new Error(r.message);
      atualizarUsuario(r.data);
      showToast('Foto atualizada!', 'ti-check');
    } catch (err) {
      showToast(err.message || 'Não foi possível salvar a foto.', 'ti-alert-triangle');
    } finally {
      setSalvandoFoto(false);
    }
  };

  const removerFoto = async () => {
    const r = await api.salvarFoto(null);
    if (r.error) return showToast(r.message, 'ti-alert-triangle');
    atualizarUsuario(r.data);
    return showToast('Foto removida.', 'ti-check');
  };

  const mensagemFalha = (r) => ({
    'ios-instalar': 'No iPhone, adicione o app à Tela de Início primeiro (veja abaixo).',
    'sem-suporte': 'Este navegador não recebe notificações.',
    bloqueado: 'Notificações bloqueadas. Libere nas configurações do navegador/celular.',
    cancelado: 'Permissão não concedida.',
  }[r.motivo] || r.mensagem || 'Não foi possível ativar as notificações.');

  const alternarAparelho = async (ligar) => {
    setOcupado(true);
    try {
      if (ligar) {
        const r = await ativarNeste();
        if (!r.ok) { showToast(mensagemFalha(r), 'ti-alert-triangle'); return; }
        setNoAparelho(true);
        showToast('Notificações ativadas neste aparelho.', 'ti-bell');
      } else {
        await desativarNeste();
        setNoAparelho(false);
        showToast('Notificações desativadas neste aparelho.', 'ti-bell-off');
      }
    } finally { setOcupado(false); }
  };

  const alternarAgua = async (ligar) => {
    // Ligar o lembrete já ativa as notificações neste aparelho (senão ele não chegaria aqui).
    if (ligar && !noAparelho) {
      setOcupado(true);
      const r = await ativarNeste().finally(() => setOcupado(false));
      if (!r.ok) { showToast(mensagemFalha(r), 'ti-alert-triangle'); return; }
      setNoAparelho(true);
    }
    if (await salvarPrefs({ notif: { agua: { ativo: ligar } } })) {
      showToast(ligar ? `Lembrete de água a cada ${notif.agua.intervaloH} h.` : 'Lembrete de água desligado.', 'ti-droplet');
    }
  };

  const testar = async () => {
    const r = await api.testarPush();
    showToast(r.error ? r.message : 'Enviada! Ela chega em alguns segundos.', r.error ? 'ti-alert-triangle' : 'ti-send');
  };

  const metaAgua = user?.metaAgua || 2000;

  return (
    <div className="page-content config-page">
      <button className="voltar" onClick={() => setPage('perfil')}><i className="ti ti-chevron-left" /> Perfil</button>

      {/* ─── Conta ─── */}
      <section className="config-grupo" aria-labelledby="cfg-conta">
        <h2 id="cfg-conta">Conta</h2>
        <div className="config-foto">
          <div className="config-foto-av"><Avatar user={user} alt="Sua foto" /></div>
          <div className="config-foto-acoes">
            <button className="btn-outline" onClick={() => inputFoto.current?.click()} disabled={salvandoFoto}>
              {salvandoFoto ? <i className="ti ti-loader-2 spin" /> : <i className="ti ti-camera" />} {user?.foto ? 'Trocar foto' : 'Adicionar foto'}
            </button>
            {user?.foto && <button className="btn-ghost" onClick={removerFoto}>Remover</button>}
          </div>
          <input ref={inputFoto} type="file" accept="image/*" hidden onChange={trocarFoto} />
        </div>
        <div className="config-lista">
          <button className="config-linha" onClick={() => setEditOpen(true)}>
            <span>Nome</span><strong>{user?.nome}</strong><i className="ti ti-chevron-right" />
          </button>
          <div className="config-linha"><span>E-mail</span><strong className="quebra">{user?.email}</strong></div>
          {user?.matricula && <div className="config-linha"><span>Matrícula</span><strong className="num">#{user.matricula}</strong></div>}
        </div>
      </section>

      {/* ─── Acessibilidade ─── */}
      <section className="config-grupo" aria-labelledby="cfg-acess">
        <h2 id="cfg-acess">Acessibilidade</h2>
        <div className="config-lista">
          <div className="config-linha">
            <span>Tradutor de Libras<small>{librasFalhou
                ? <>Não carregou agora (sem internet?). <button type="button" className="link-inline" onClick={async () => { if (!(await ativarLibras())) { setLibras(false); showToast('Ainda não foi possível abrir o tradutor de Libras. Ligue de novo mais tarde.', 'ti-wifi-off'); } }}>Tentar de novo</button></>
                : libras ? 'Ativo: toque no botão azul e depois em um texto' : 'Mostra um avatar que traduz os textos do app'}</small></span>
            <Chave rotulo="Tradutor de Libras" ligado={libras} onChange={async (v) => {
              if (!v) { desativarLibras(); return; }
              setLibras(true);
              if (!(await ativarLibras())) {
                setLibras(false);
                showToast('Não foi possível abrir o tradutor de Libras agora. Verifique a internet e tente de novo.', 'ti-wifi-off');
              }
            }} />
          </div>
        </div>
      </section>

      {/* ─── Instalar o app ─── */}
      {!appInstalado() && (
        <section className="config-grupo" aria-labelledby="cfg-inst">
          <h2 id="cfg-inst">Instalar o app</h2>
          <InstalarApp modo="secao" />
        </section>
      )}

      {/* ─── Notificações ─── */}
      <section className="config-grupo" aria-labelledby="cfg-notif">
        <h2 id="cfg-notif">Notificações</h2>
        {suporte === 'ios-instalar' && (
          <div className="config-dica">
            <i className="ti ti-brand-apple" />
            <p>No iPhone, as notificações só funcionam com o app na Tela de Início: no Safari, toque em <strong>Compartilhar</strong> <i className="ti ti-share" /> → <strong>Adicionar à Tela de Início</strong>, abra o app por lá e volte aqui.</p>
          </div>
        )}
        {suporte === 'ok' && permissao() === 'denied' && (
          <div className="config-dica">
            <i className="ti ti-bell-off" />
            <p>As notificações estão bloqueadas para este site. Libere nas configurações do navegador (ícone de cadeado ao lado do endereço) ou do celular.</p>
          </div>
        )}
        <div className="config-lista">
          <div className="config-linha">
            <span>Notificações neste aparelho<small>{ocupado ? 'Ativando… (pode levar alguns segundos)' : noAparelho ? 'Ativas' : 'Desligadas'}</small></span>
            <Chave rotulo="Notificações neste aparelho" ligado={noAparelho} onChange={alternarAparelho} desativado={ocupado || suporte !== 'ok'} />
          </div>
          <div className="config-linha">
            <span>Lembrete de beber água<small>{notif.agua.ativo ? `A cada ${notif.agua.intervaloH} h, das ${fmtH(notif.agua.inicio)} às ${fmtH(notif.agua.fim)}` : 'Desligado'}</small></span>
            <Chave rotulo="Lembrete de beber água" ligado={notif.agua.ativo} onChange={alternarAgua} desativado={ocupado || suporte !== 'ok'} />
          </div>
          {notif.agua.ativo && (
            <>
              <div className="config-linha coluna">
                <span>Lembrar a cada</span>
                <div className="segmentos" role="radiogroup" aria-label="Intervalo do lembrete">
                  {[1, 2, 3, 4].map((h) => (
                    <button key={h} role="radio" aria-checked={notif.agua.intervaloH === h}
                      className={notif.agua.intervaloH === h ? 'on' : ''}
                      onClick={() => salvarPrefs({ notif: { agua: { intervaloH: h } } })}>{h} h</button>
                  ))}
                </div>
              </div>
              <div className="config-linha">
                <span>Horário</span>
                <span className="config-horario">
                  <select aria-label="Começar às" value={notif.agua.inicio} onChange={(e) => salvarPrefs({ notif: { agua: { inicio: Number(e.target.value) } } })}>
                    {HORAS.slice(0, 24).map((h) => <option key={h} value={h} disabled={h >= notif.agua.fim}>{fmtH(h)}</option>)}
                  </select>
                  <span>às</span>
                  <select aria-label="Parar às" value={notif.agua.fim} onChange={(e) => salvarPrefs({ notif: { agua: { fim: Number(e.target.value) } } })}>
                    {HORAS.slice(1).map((h) => <option key={h} value={h} disabled={h <= notif.agua.inicio}>{fmtH(h)}</option>)}
                  </select>
                </span>
              </div>
            </>
          )}
          <div className="config-linha">
            <span>Avisos do professor e da academia<small>Aparecem no sino do app</small></span>
            <Chave rotulo="Avisos do professor e da academia" ligado={notif.avisos} onChange={(v) => salvarPrefs({ notif: { avisos: v } })} />
          </div>
          <button className="config-linha" onClick={() => setNotifPanelOpen(true)}>
            <span>Ver avisos recebidos</span><i className="ti ti-chevron-right" />
          </button>
          {noAparelho && (
            <button className="config-linha" onClick={testar}>
              <span>Enviar notificação de teste</span><i className="ti ti-send" />
            </button>
          )}
        </div>
      </section>

      {/* ─── Água ─── */}
      <section className="config-grupo" aria-labelledby="cfg-agua">
        <h2 id="cfg-agua">Meta de água</h2>
        <div className="config-lista">
          <div className="config-linha">
            <span>Por dia<small>Referência: 35 ml por kg de peso</small></span>
            <span className="stepper">
              <button aria-label="Diminuir 250 ml" onClick={() => salvarPrefs({ metaAgua: Math.max(500, metaAgua - 250) })} disabled={metaAgua <= 500}><i className="ti ti-minus" /></button>
              <strong className="num">{(metaAgua / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} L</strong>
              <button aria-label="Aumentar 250 ml" onClick={() => salvarPrefs({ metaAgua: Math.min(6000, metaAgua + 250) })} disabled={metaAgua >= 6000}><i className="ti ti-plus" /></button>
            </span>
          </div>
        </div>
      </section>

      {/* ─── Segurança ─── */}
      <section className="config-grupo" aria-labelledby="cfg-seg">
        <h2 id="cfg-seg">Segurança</h2>
        <div className="config-lista">
          <button className="config-linha" onClick={() => recuperarSenha(user.email)}>
            <span>Redefinir senha<small>Enviamos um link para {user?.email}</small></span><i className="ti ti-key" />
          </button>
        </div>
        <p className="config-nota">Entrou com o Google? Sua senha é a da conta Google. O link acima cria uma senha para entrar também por e-mail.</p>
      </section>

      <button className="btn-outline btn-block danger" onClick={logout}>
        <i className="ti ti-logout" /> Sair da conta
      </button>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  );
}
