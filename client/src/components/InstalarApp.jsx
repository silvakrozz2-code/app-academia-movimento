import React, { useEffect, useState } from 'react';
import {
  appInstalado, tipoAparelho, podeInstalarComBotao, instalarAgora, aoMudarInstalacao,
} from '../utils/instalar.js';

const CHAVE_FECHADO = 'mv_instalar_fechado';

// Ícone de "Compartilhar" do iPhone (quadrado com seta para cima), desenhado em SVG.
const IconeCompartilhar = () => (
  <svg className="inst-ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3v12M8 7l4-4 4 4" /><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1" />
  </svg>
);

function Passos({ tipo, comBotao, onInstalar }) {
  if (tipo === 'ios-outro') {
    return (
      <p className="inst-txt">
        No iPhone, a instalação é pelo <strong>Safari</strong>. Abra <strong>movimento-academia.vercel.app</strong> no Safari e siga os passos que vão aparecer lá.
      </p>
    );
  }
  if (tipo === 'ios-safari') {
    return (
      <ol className="inst-passos">
        <li><span>Toque em <strong>Compartilhar</strong> <IconeCompartilhar /> na barra do Safari</span></li>
        <li><span>Role e toque em <strong>Adicionar à Tela de Início</strong></span></li>
        <li><span>Toque em <strong>Adicionar</strong> e abra o app pelo ícone da caveira</span></li>
      </ol>
    );
  }
  if (comBotao) {
    return (
      <>
        <p className="inst-txt">Fica com ícone na tela inicial e abre em tela cheia, como app de loja.</p>
        <button className="btn-primary inst-btn" onClick={onInstalar}><i className="ti ti-download" /> Instalar app</button>
      </>
    );
  }
  return tipo === 'android' ? (
    <ol className="inst-passos">
      <li><span>No Chrome, toque nos <strong>três pontinhos ⋮</strong> (canto de cima)</span></li>
      <li><span>Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong></span></li>
      <li><span>Confirme e abra o app pelo ícone da caveira</span></li>
    </ol>
  ) : (
    <p className="inst-txt">No Chrome ou Edge, clique no ícone de <strong>instalar</strong> <i className="ti ti-download" /> na barra de endereço (ou no menu ⋮ → <strong>Instalar Movimento</strong>).</p>
  );
}

/**
 * modo="aviso": cartão que aparece logo de início (login / Início) e pode ser fechado.
 * modo="secao": bloco fixo nas Configurações.
 * Já instalado → não mostra nada.
 */
export default function InstalarApp({ modo = 'aviso' }) {
  const [, forcar] = useState(0);
  const [fechado, setFechado] = useState(() => {
    try { return localStorage.getItem(CHAVE_FECHADO) === '1'; } catch { return false; }
  });
  useEffect(() => aoMudarInstalacao(() => forcar((n) => n + 1)), []);

  if (appInstalado()) return null;
  if (modo === 'aviso' && fechado) return null;

  const tipo = tipoAparelho();
  const comBotao = podeInstalarComBotao();
  const fechar = () => {
    setFechado(true);
    try { localStorage.setItem(CHAVE_FECHADO, '1'); } catch { /* sem storage */ }
  };
  const instalar = async () => { if (await instalarAgora()) fechar(); };
  const titulo = tipo.startsWith('ios') ? 'Instale no seu iPhone' : tipo === 'android' ? 'Instale no seu Android' : 'Instale no computador';

  return (
    <section className={`inst inst-${modo}`} aria-label="Instalar o app">
      <div className="inst-topo">
        <span className="inst-logo"><img src="/icons/icon-192.png" alt="" width="40" height="40" /></span>
        <span className="inst-tit">
          <strong>{titulo}</strong>
          <small>{tipo.startsWith('ios') ? 'Necessário para receber os lembretes no iPhone' : 'Acesso rápido e notificações'}</small>
        </span>
        {modo === 'aviso' && (
          <button className="inst-fechar" onClick={fechar} aria-label="Fechar aviso de instalação"><i className="ti ti-x" /></button>
        )}
      </div>
      <Passos tipo={tipo} comBotao={comBotao} onInstalar={instalar} />
    </section>
  );
}
