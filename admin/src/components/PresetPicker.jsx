import React, { useState } from 'react';
import { DayPlate } from './bits.jsx';

const NIVEIS = [
  ['todos', 'Todos os níveis'],
  ['iniciante', 'Iniciante'],
  ['intermediario', 'Intermediário'],
  ['avancado', 'Avançado'],
];

// Biblioteca de divisões. `onPick(preset)` ou `onPick('custom')`.
// `actionLabel` = texto do botão do card; sem `onPick`, só exibe (página Divisões).
export default function PresetPicker({ presets, onPick, currentId, actionLabel = 'Usar esta divisão', showCustom = true, busyId }) {
  const [nivel, setNivel] = useState('todos');
  const [aberto, setAberto] = useState(null);
  const lista = presets.filter((p) => nivel === 'todos' || p.nivel.includes(nivel));

  return (
    <div className="presets">
      <div className="segmented" role="tablist" aria-label="Filtrar por nível">
        {NIVEIS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={nivel === k} className={nivel === k ? 'active' : ''} onClick={() => setNivel(k)}>{l}</button>
        ))}
      </div>

      <div className="preset-grid">
        {lista.map((p) => {
          const expandido = aberto === p.id;
          return (
            <article key={p.id} className={`preset ${currentId === p.id ? 'current' : ''}`}>
              <header>
                <h3>{p.nome}</h3>
                <p className="preset-meta">
                  <span><i className="ti ti-calendar-week" /> {p.diasSemana}/semana</span>
                  <span className={`lvl ${p.nivel[p.nivel.length - 1]}`}>{p.nivelLabel}</span>
                </p>
              </header>
              <p className="preset-desc">{p.descricao}</p>
              <ul className="preset-days">
                {p.dias.map((d) => (
                  <li key={d.letra + d.nome}>
                    <DayPlate letra={d.letra} size="xs" />
                    <span>{d.nome}</span>
                    <small>{d.exercicios.length} ex.</small>
                  </li>
                ))}
              </ul>
              {expandido && (
                <div className="preset-detail">
                  {p.dias.map((d) => (
                    <div key={d.letra + d.nome}>
                      <strong>{d.letra} · {d.nome}</strong>
                      <p>{d.exercicios.map((e) => `${e.nome} (${e.series}×${e.reps})`).join(' · ')}</p>
                    </div>
                  ))}
                </div>
              )}
              <footer>
                <button className="btn ghost sm" onClick={() => setAberto(expandido ? null : p.id)} aria-expanded={expandido}>
                  {expandido ? 'Ocultar exercícios' : 'Ver exercícios'}
                </button>
                {onPick && (
                  currentId === p.id
                    ? <span className="status mute"><i className="ti ti-check" />Divisão atual</span>
                    : <button className="btn primary sm" onClick={() => onPick(p)} disabled={!!busyId}>
                        {busyId === p.id ? <i className="ti ti-loader-2 spin" /> : actionLabel}
                      </button>
                )}
              </footer>
            </article>
          );
        })}

        {onPick && showCustom && nivel === 'todos' && (
          <article className="preset custom">
            <header>
              <h3>Personalizado</h3>
              <p className="preset-meta"><span><i className="ti ti-pencil" /> Do zero</span></p>
            </header>
            <p className="preset-desc">Comece com um dia em branco e monte cada exercício você mesmo.</p>
            <footer>
              <span />
              <button className="btn sm" onClick={() => onPick('custom')} disabled={!!busyId}>
                {busyId === 'custom' ? <i className="ti ti-loader-2 spin" /> : 'Começar do zero'}
              </button>
            </footer>
          </article>
        )}
      </div>
    </div>
  );
}
