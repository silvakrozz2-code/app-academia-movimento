import React, { useState } from 'react';
import { brl } from '../context.jsx';

const mesCurto = (c) => {
  const [y, m] = c.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
};

// Previsto x recebido por mês. Uma cor só: o previsto é a FORMA (contorno = meta),
// o recebido é a barra vermelha preenchida dentro dele. Sem depender de matiz.
export default function RevenueChart({ meses }) {
  const [hover, setHover] = useState(null);
  const W = 560; const H = 220; const padL = 52; const padB = 28; const padT = 12;
  const max = Math.max(1, ...meses.map((m) => Math.max(m.previsto, m.recebido)));
  // Escala "redonda" para as linhas de grade.
  const passo = 10 ** Math.floor(Math.log10(max)) * (max / 10 ** Math.floor(Math.log10(max)) > 5 ? 2 : 1);
  const topo = Math.ceil(max / passo) * passo;
  const linhas = Array.from({ length: Math.floor(topo / passo) + 1 }, (_, i) => i * passo);
  const plotW = W - padL; const plotH = H - padB - padT;
  const slot = plotW / meses.length;
  const barW = Math.min(44, slot * 0.56);
  const y = (v) => padT + plotH - (v / topo) * plotH;

  return (
    <figure className="chart">
      <div className="chart-legend" aria-hidden="true">
        <span><i className="key fill" /> Recebido</span>
        <span><i className="key outline" /> Previsto</span>
      </div>
      <div className="chart-box">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Receita prevista e recebida nos últimos 6 meses">
          {linhas.map((v) => (
            <g key={v}>
              <line x1={padL} x2={W} y1={y(v)} y2={y(v)} className="grid" />
              <text x={padL - 8} y={y(v)} className="axis" textAnchor="end" dominantBaseline="middle">
                {v >= 1000 ? `${(v / 1000).toLocaleString('pt-BR')} mil` : v}
              </text>
            </g>
          ))}
          {meses.map((m, i) => {
            const cx = padL + slot * i + slot / 2;
            const x = cx - barW / 2;
            const hp = (m.previsto / topo) * plotH;
            const hr = (m.recebido / topo) * plotH;
            const ativo = hover === i;
            return (
              <g key={m.competencia}>
                {m.previsto > 0 && (
                  <rect x={x} y={y(m.previsto)} width={barW} height={Math.max(0, hp)} rx="4" className="bar-target" />
                )}
                {m.recebido > 0 && (
                  <rect x={x + 3} y={y(m.recebido) + 2} width={barW - 6} height={Math.max(0, hr - 2)} rx="3" className={`bar-fill ${ativo ? 'on' : ''}`} />
                )}
                <text x={cx} y={H - 8} className={`axis x ${ativo ? 'on' : ''}`} textAnchor="middle">{mesCurto(m.competencia)}</text>
                {/* Alvo de hover maior que a barra */}
                <rect
                  x={padL + slot * i} y={padT} width={slot} height={plotH + padB}
                  fill="transparent"
                  onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                  tabIndex={0}
                  aria-label={`${mesCurto(m.competencia)}: recebido ${brl(m.recebido)} de ${brl(m.previsto)}`}
                />
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div className="tooltip" style={{ left: `${((padL + slot * hover + slot / 2) / W) * 100}%` }}>
            <strong>{mesCurto(meses[hover].competencia)}</strong>
            <span><i className="key fill" /> Recebido <b>{brl(meses[hover].recebido)}</b></span>
            <span><i className="key outline" /> Previsto <b>{brl(meses[hover].previsto)}</b></span>
            {meses[hover].previsto > 0 && (
              <span className="muted">{Math.round((meses[hover].recebido / meses[hover].previsto) * 100)}% recebido</span>
            )}
          </div>
        )}
      </div>
      <details className="chart-table">
        <summary>Ver em tabela</summary>
        <table className="table compact">
          <thead><tr><th>Mês</th><th className="num">Previsto</th><th className="num">Recebido</th></tr></thead>
          <tbody>
            {meses.map((m) => (
              <tr key={m.competencia}><td>{m.competencia}</td><td className="num">{brl(m.previsto)}</td><td className="num">{brl(m.recebido)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
