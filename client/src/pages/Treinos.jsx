import React, { useEffect, useState } from 'react';
import Emoji from '../components/Emoji.jsx';
import Glyph from '../components/Glyph.jsx';
import { useApp } from '../context/AppContext.jsx';
import ExercicioIcon from '../components/ExercicioIcon.jsx';
import ExerciseVideoModal from '../components/ExerciseVideoModal.jsx';
import { DayPlate, DayTabs, ExerciseList, dataCurta } from '../components/Ficha.jsx';

const GRUPO_LABELS = {
  todos: 'Todos',
  peito: 'Peito',
  costas: 'Costas',
  pernas: 'Pernas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  cardio: 'Cardio',
};

function MinhaFicha() {
  const { ficha, fichaErro, recarregarFicha, abrirTreino, user } = useApp();
  const [ativoId, setAtivoId] = useState(null);

  useEffect(() => {
    if (ficha?.dias?.length && !ficha.dias.some((d) => d.id === ativoId)) {
      setAtivoId(ficha.hoje?.diaId || ficha.dias[0].id);
    }
  }, [ficha, ativoId]);

  if (ficha === undefined && fichaErro) {
    return (
      <section className="ficha-block">
        <div className="empty-state">
          <i className="ti ti-wifi-off" style={{ fontSize: 40 }} aria-hidden="true" />
          <p>Não foi possível carregar sua ficha.</p>
          <button className="btn-outline" onClick={recarregarFicha}><i className="ti ti-refresh" /> Tentar de novo</button>
        </div>
      </section>
    );
  }

  if (ficha === undefined) return <section className="ficha-block skeleton" aria-busy="true" />;

  if (!ficha || !ficha.dias?.length) {
    return (
      <section className="ficha-block">
        <div className="empty-state">
          <Emoji nome="prancheta" tamanho={56} />
          <p>Seu professor ainda não montou sua ficha.</p>
          {user?.matricula && <p className="empty-hint">Sua matrícula: <strong>#{user.matricula}</strong></p>}
        </div>
      </section>
    );
  }

  const dia = ficha.dias.find((d) => d.id === ativoId) || ficha.dias[0];

  return (
    <section className="ficha-block">
      <div className="ficha-head">
        <div>
          <h2>Ficha {ficha.divisao}</h2>
          <p>
            {ficha.dias.length} {ficha.dias.length === 1 ? 'dia' : 'dias'}
            {ficha.atualizadoPor?.nome && <> · por {ficha.atualizadoPor.nome}</>}
            {ficha.updatedAt && <> · {dataCurta(ficha.updatedAt)}</>}
          </p>
        </div>
      </div>

      <DayTabs dias={ficha.dias} ativoId={dia.id} hojeId={ficha.hoje?.diaId} onChange={setAtivoId} />

      <div className="ficha-day">
        <div className="ficha-day-head">
          <DayPlate letra={dia.letra} />
          <div>
            <h3>{dia.nome}</h3>
            <span>{dia.exercicios.length} exercícios</span>
          </div>
        </div>
        <ExerciseList exercicios={dia.exercicios} />
        <button className="btn-primary btn-block" onClick={() => abrirTreino(dia.id)}>
          <Glyph name="play" size={18} /> Começar treino {dia.letra}
        </button>
      </div>

      {ficha.observacoes && <p className="ficha-obs">{ficha.observacoes}</p>}
    </section>
  );
}

export default function Treinos() {
  const { exercicios, grupos, activeGroup, filterExercicios } = useApp();
  const [videoEx, setVideoEx] = useState(null);

  return (
    <div className="page-content ficha-page">
      <MinhaFicha />

      <section className="catalog">
        <div className="section-row">
          <h2 className="section-title">Como fazer cada exercício</h2>
        </div>
        <div className="chip-row" role="tablist" aria-label="Grupo muscular">
          {grupos.map((g) => (
            <button
              key={g}
              role="tab"
              aria-selected={activeGroup === g}
              className={`chip ${activeGroup === g ? 'active' : ''}`}
              onClick={() => filterExercicios(g)}
            >
              {GRUPO_LABELS[g] || g}
            </button>
          ))}
        </div>

        <div className="ex-grid">
          {exercicios.map((ex, i) => (
            <button className="ex-card" key={ex.id || i} onClick={() => setVideoEx(ex)}>
              <div className={`ex-icon gi-${ex.group}`}>
                <ExercicioIcon nome={ex.name} grupo={ex.group} />
              </div>
              <strong>{ex.name}</strong>
              <span className="ex-sets">{ex.sets} · <span className={`ex-diff ${ex.dc}`}>{ex.diff}</span></span>
              <span className="ex-play"><i className="ti ti-player-play" /> Vídeo</span>
            </button>
          ))}
          {exercicios.length === 0 && (
            <div className="empty-state">
              <i className="ti ti-search-off" />
              <p>Nenhum exercício neste grupo ainda.</p>
            </div>
          )}
        </div>
      </section>

      <ExerciseVideoModal exercicio={videoEx} onClose={() => setVideoEx(null)} />
    </div>
  );
}
