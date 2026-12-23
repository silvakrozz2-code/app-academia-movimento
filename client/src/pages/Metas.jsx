import AguaCard from '../components/AguaCard.jsx';
import React, { useState } from 'react';
import Emoji, { EMOJI_META } from '../components/Emoji.jsx';
import { useApp } from '../context/AppContext.jsx';
import MetaFormModal from '../components/MetaFormModal.jsx';

export default function Metas() {
  const { metas, progressoGeral, setPage } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [editingMeta, setEditingMeta] = useState(null);

  const abrirNova = () => { setEditingMeta(null); setFormOpen(true); };
  const abrirEdicao = (m) => { setEditingMeta(m); setFormOpen(true); };

  return (
    <div className="page-content metas-page">
      <section className="panel progress-hero">
        <div className="progress-ring-wrap">
          <svg viewBox="0 0 120 120" className="progress-ring">
            <circle cx="60" cy="60" r="52" className="ring-bg" />
            <circle
              cx="60" cy="60" r="52"
              className="ring-fg"
              style={{
                strokeDasharray: 2 * Math.PI * 52,
                strokeDashoffset: 2 * Math.PI * 52 * (1 - progressoGeral / 100),
              }}
            />
          </svg>
          <div className="progress-ring-label">
            <strong>{progressoGeral}%</strong>
            <span>da semana</span>
          </div>
        </div>
        <p>{progressoGeral >= 100 ? 'Semana fechada. Todas as metas batidas.' : progressoGeral >= 60 ? 'Bom ritmo. Continue até o fim da semana.' : 'Ainda dá tempo de virar a semana.'}</p>
      </section>

      <AguaCard />

      <button className="kcal-atalho" onClick={() => setPage('calorias')}>
        <span className="kcal-atalho-ico"><i className="ti ti-salad" /></span>
        <span className="kcal-atalho-txt"><strong>Calorias de hoje</strong><small>Registre refeições por foto ou código de barras</small></span>
        <i className="ti ti-chevron-right" />
      </button>

      <div className="section-row">
        <h2 className="section-title">Suas metas</h2>
        <button className="btn-add" onClick={abrirNova}>
          <i className="ti ti-plus" /> Nova meta
        </button>
      </div>

      <div className="goal-list">
        {metas.map((m, i) => (
          <button className="goal-card" key={m.id || i} onClick={() => abrirEdicao(m)}>
            <div className={`goal-icon ${m.iconClass}`}>
              {EMOJI_META[m.icon] ? <Emoji nome={EMOJI_META[m.icon]} tamanho={28} /> : <i className={`ti ${m.icon}`} />}
            </div>
            <div className="goal-info">
              <div className="goal-info-top">
                <strong>{m.name}</strong>
                <span>{m.pct}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${m.pct}%`, background: m.fillColor }} />
              </div>
              <div className="goal-numbers">
                <span>{m.atual}</span>
                <span className="goal-target">meta: {m.meta}</span>
              </div>
            </div>
            <i className="ti ti-chevron-right goal-chevron" />
          </button>
        ))}
        {metas.length === 0 && (
          <div className="empty-state">
            <Emoji nome="alvo" tamanho={56} />
            <p>Nenhuma meta ainda. Crie uma para acompanhar seu progresso na semana.</p>
          </div>
        )}
      </div>

      <MetaFormModal open={formOpen} onClose={() => setFormOpen(false)} meta={editingMeta} />
    </div>
  );
}
