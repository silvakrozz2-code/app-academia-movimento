import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { vibrar } from '../utils/haptics.js';
import BottomSheet from './BottomSheet.jsx';
import { DayTabs, ExerciseList, dataCurta } from './Ficha.jsx';
import Comemoracao from './Comemoracao.jsx';
import { dateKey } from '../context/AppContext.jsx';

// Dias seguidos contando hoje (o treino acabou de ser concluído).
function sequenciaComHoje(checkins) {
  const set = new Set([...checkins, dateKey()]);
  const d = new Date();
  let n = 0;
  while (set.has(dateKey(d))) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
}

// Treino legado (sem ficha): a lista que vinha de /api/treinos/hoje.
function TreinoPadrao({ treino, onConcluir }) {
  return (
    <>
      {treino.nota && <p className="sheet-note"><i className="ti ti-message-circle-2" /> {treino.nota}</p>}
      <ol className="ex-list">
        {(treino.exercicios || []).map((ex, i) => (
          <li key={i}><div>
            <span className="ex-list-num">{i + 1}</span>
            <span className="ex-list-main"><strong>{ex.nome}</strong><span>{ex.detalhe}</span></span>
          </div></li>
        ))}
      </ol>
      <button className="btn-primary btn-block" onClick={onConcluir}><i className="ti ti-check" /> Concluir treino</button>
    </>
  );
}

// Exercícios marcados ficam guardados no celular (por dia da ficha), para não sumirem
// quando o aluno fecha a lista, vai para outra aba ou fecha o app. Valem só no dia de hoje.
const FEITOS_KEY = 'mv_feitos';
function lerFeitos(diaId) {
  try {
    const s = JSON.parse(localStorage.getItem(FEITOS_KEY) || 'null');
    if (!s || s.data !== dateKey() || !diaId) return new Set();
    return new Set(s.dias?.[diaId] || []);
  } catch { return new Set(); }
}
function gravarFeitos(diaId, feitos) {
  if (!diaId) return;
  try {
    const s = JSON.parse(localStorage.getItem(FEITOS_KEY) || 'null');
    const base = s && s.data === dateKey() ? s : { data: dateKey(), dias: {} };
    if (feitos.size) base.dias[diaId] = [...feitos]; else delete base.dias[diaId];
    localStorage.setItem(FEITOS_KEY, JSON.stringify(base));
  } catch { /* sem storage: só não guarda */ }
}

export default function TreinoModal() {
  const {
    treinoModalOpen, setTreinoModalOpen, treinoHoje, showToast, concluirTreino,
    ficha, diaAbertoId, setDiaAbertoId, concluirDiaFicha, checkins,
  } = useApp();
  const [festa, setFesta] = useState(null);
  const fecharFesta = React.useCallback(() => setFesta(null), []);
  const [feitos, setFeitos] = useState(() => new Set());
  const [saving, setSaving] = useState(false);

  const temFicha = !!ficha?.dias?.length;
  const dia = temFicha ? (ficha.dias.find((d) => d.id === diaAbertoId) || ficha.dias[0]) : null;

  // Ao abrir (ou trocar de dia), recupera o que já estava marcado hoje.
  useEffect(() => { setFeitos(lerFeitos(dia?.id)); }, [dia?.id, treinoModalOpen]);

  const fechar = () => setTreinoModalOpen(false);

  if (!temFicha) {
    if (!treinoHoje) return null;
    return (
      <>
      <Comemoracao dados={festa} onFechar={fecharFesta} />
      <BottomSheet open={treinoModalOpen} onClose={fechar} title={treinoHoje.titulo} subtitle={treinoHoje.subtitulo}>
        <TreinoPadrao
          treino={treinoHoje}
          onConcluir={() => { concluirTreino(); fechar(); setFesta({ titulo: 'Treino concluído', sequencia: sequenciaComHoje(checkins) }); }}
        />
      </BottomSheet>
      </>
    );
  }

  const toggle = (id) => {
    vibrar(8);
    setFeitos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      gravarFeitos(dia.id, next);
      return next;
    });
  };

  const total = dia.exercicios.length;
  const concluir = async () => {
    setSaving(true);
    const res = await concluirDiaFicha(dia.id);
    setSaving(false);
    if (res.ok) {
      gravarFeitos(dia.id, new Set()); // treino concluído: limpa as marcas desse dia
      fechar();
      setFesta({ titulo: `Treino ${dia.letra} concluído`, sub: dia.nome, sequencia: sequenciaComHoje(checkins) });
    }
  };

  const atualizado = ficha.atualizadoPor?.nome
    ? `Ficha ${ficha.divisao} · atualizada por ${ficha.atualizadoPor.nome}${ficha.updatedAt ? ` em ${dataCurta(ficha.updatedAt)}` : ''}`
    : `Ficha ${ficha.divisao}`;

  return (
    <>
    <Comemoracao dados={festa} onFechar={fecharFesta} />
    <BottomSheet
      open={treinoModalOpen}
      onClose={fechar}
      title={<><span className="sheet-letra">{dia.letra}</span> {dia.nome}</>}
      subtitle={atualizado}
    >
      {ficha.dias.length > 1 && (
        <DayTabs dias={ficha.dias} ativoId={dia.id} hojeId={ficha.hoje?.diaId} onChange={setDiaAbertoId} />
      )}

      <ExerciseList exercicios={dia.exercicios} feitos={feitos} onToggle={toggle} />

      <div className="sheet-footer">
        <span className="sheet-count">{feitos.size} de {total} feitos</span>
        <button className="btn-primary" onClick={concluir} disabled={saving || total === 0}>
          {saving ? <i className="ti ti-loader-2 spin" /> : <><i className="ti ti-check" /> Concluir treino {dia.letra}</>}
        </button>
      </div>
    </BottomSheet>
    </>
  );
}
