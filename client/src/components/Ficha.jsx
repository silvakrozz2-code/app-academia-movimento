import ExercicioIcon, { desenhoDoExercicio } from './ExercicioIcon.jsx';
import React from 'react';
import Glyph from './Glyph.jsx';

// Placa do dia: a letra do treino em bloco vermelho, como a numeração das estações na academia.
export function DayPlate({ letra, size = 'md', state = 'default' }) {
  const longa = String(letra || '').length > 2;
  return (
    <span className={`day-plate ${size} ${state} ${longa ? 'long' : ''}`} aria-hidden="true">
      {state === 'done' ? <i className="ti ti-check" /> : letra}
    </span>
  );
}

// Seletor de dias (A · B · C …). `hojeId` ganha a marca "hoje".
export function DayTabs({ dias, ativoId, hojeId, onChange, label = 'Dias da ficha' }) {
  return (
    <div className="day-tabs" role="tablist" aria-label={label}>
      {dias.map((d) => (
        <button
          key={d.id}
          role="tab"
          aria-selected={d.id === ativoId}
          className={`day-tab ${d.id === ativoId ? 'active' : ''}`}
          onClick={() => onChange(d.id)}
          title={d.nome}
        >
          <span className="day-tab-letra">{d.letra}</span>
          {d.id === hojeId && <span className="day-tab-hoje">hoje</span>}
        </button>
      ))}
    </div>
  );
}

export const resumoSerie = (ex) => [
  `${ex.series} × ${ex.reps}`,
  ex.carga && ex.carga,
  ex.descanso && `descanso ${ex.descanso}`,
].filter(Boolean).join(' · ');

// Lista de exercícios de um dia. Com `feitos`/`onToggle`, vira checklist durante o treino.
export function ExerciseList({ exercicios, feitos, onToggle }) {
  if (!exercicios?.length) {
    return (
      <div className="empty-state compact">
        <i className="ti ti-list" />
        <p>Este dia ainda não tem exercícios. Seu professor vai completar.</p>
      </div>
    );
  }
  const checklist = !!onToggle;
  return (
    <ol className={`ex-list ${checklist ? 'checklist' : ''}`}>
      {exercicios.map((ex, i) => {
        const feito = checklist && feitos?.has(ex.id);
        const conteudo = (
          <>
            <span className="ex-list-num">{checklist ? (
              <span className={`check ${feito ? 'on' : ''}`} aria-hidden="true">
                <span className="check-ring" />
                <Glyph name="check" size={28} className="check-fill" />
              </span>
            ) : i + 1}</span>
            {desenhoDoExercicio(ex.nome) && (
              <span className="ex-list-ico"><ExercicioIcon nome={ex.nome} reserva={false} /></span>
            )}
            <span className="ex-list-main">
              <strong>{ex.nome}</strong>
              <span>{resumoSerie(ex)}</span>
              {ex.obs && <em>{ex.obs}</em>}
            </span>
          </>
        );
        return (
          <li key={ex.id || i} className={feito ? 'done' : ''}>
            {checklist ? (
              <button type="button" onClick={() => onToggle(ex.id)} aria-pressed={feito}>{conteudo}</button>
            ) : (
              <div>{conteudo}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export const dataCurta = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};
