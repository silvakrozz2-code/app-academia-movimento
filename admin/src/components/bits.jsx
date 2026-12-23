import React from 'react';

// Placa do dia — a mesma assinatura do app do aluno.
export function DayPlate({ letra, size = 'md' }) {
  const longa = String(letra || '').length > 2;
  return <span className={`plate ${size} ${longa ? 'long' : ''}`} aria-hidden="true">{letra}</span>;
}

const SITUACAO = {
  pago: { label: 'Pago', icon: 'ti-circle-check', cls: 'ok' },
  pendente: { label: 'A vencer', icon: 'ti-clock', cls: 'warn' },
  atrasado: { label: 'Atrasado', icon: 'ti-alert-triangle', cls: 'bad' },
  'sem-cobranca': { label: 'Sem cobrança', icon: 'ti-minus', cls: 'mute' },
};
// Status sempre com ícone + texto (nunca só cor).
export function Situacao({ s }) {
  const x = SITUACAO[s] || SITUACAO['sem-cobranca'];
  return <span className={`status ${x.cls}`}><i className={`ti ${x.icon}`} />{x.label}</span>;
}

export function Avatar({ iniciais, inativo }) {
  return <span className={`avatar ${inativo ? 'off' : ''}`}>{iniciais || '?'}</span>;
}

// emoji: nome de um SVG em /emoji (Fluent Emoji, MIT) — usado nos estados vazios.
export function Empty({ icon, emoji, title, children }) {
  return (
    <div className="empty">
      {emoji ? <img className="empty-emoji" src={`/emoji/${emoji}.svg`} width="56" height="56" alt="" aria-hidden="true" /> : <i className={`ti ${icon}`} />}
      <strong>{title}</strong>
      {children && <div className="empty-body">{children}</div>}
    </div>
  );
}

export function SkeletonRows({ n = 6 }) {
  return <div className="skeleton-rows" aria-busy="true" aria-label="Carregando">{Array.from({ length: n }, (_, i) => <div key={i} />)}</div>;
}

export function PageHead({ title, sub, children }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}
