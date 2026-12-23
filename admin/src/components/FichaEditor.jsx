import ExercicioIcon, { desenhoDoExercicio } from './ExercicioIcon.jsx';
import React, { useEffect, useMemo, useState } from 'react';
import api from '../api/client.js';
import { haQuanto, useAdmin } from '../context.jsx';
import { DayPlate } from './bits.jsx';
import Dialog, { Confirm } from './Dialog.jsx';
import PresetPicker from './PresetPicker.jsx';

const novoId = () => Math.random().toString(36).slice(2, 10);
const PADRAO = { series: 3, reps: '8–12', carga: '', descanso: '60–90 s', obs: '' };
const MAX_DIAS = 7;
const MAX_EX = 20;

// Só o que o servidor guarda — para comparar "tem alteração?" sem ruído.
const essencia = (f) => JSON.stringify({ divisao: f.divisao, observacoes: f.observacoes || '', dias: f.dias });

function proximaLetra(dias) {
  const usadas = new Set(dias.map((d) => d.letra));
  for (let i = 0; i < 26; i += 1) {
    const l = String.fromCharCode(65 + i);
    if (!usadas.has(l)) return l;
  }
  return String(dias.length + 1);
}

function mover(lista, i, delta) {
  const j = i + delta;
  if (j < 0 || j >= lista.length) return lista;
  const copia = [...lista];
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}

export default function FichaEditor({ aluno, ficha: fichaInicial, presets, onSaved }) {
  const { guarda, showToast } = useAdmin();
  const [base, setBase] = useState(fichaInicial);
  const [draft, setDraft] = useState(() => structuredClone(fichaInicial));
  const [diaId, setDiaId] = useState(fichaInicial.dias[0]?.id);
  const [saving, setSaving] = useState(false);
  const [trocarOpen, setTrocarOpen] = useState(false);
  const [pendente, setPendente] = useState(null); // preset escolhido aguardando confirmação
  const [aplicando, setAplicando] = useState(null);
  const [removerDia, setRemoverDia] = useState(null);

  const dirty = essencia(draft) !== essencia(base);
  const dia = draft.dias.find((d) => d.id === diaId) || draft.dias[0];
  const diaIdx = draft.dias.findIndex((d) => d.id === dia?.id);

  // Sugestões de nome: todos os exercícios dos presets.
  const sugestoes = useMemo(() => {
    const s = new Set();
    presets.forEach((p) => p.dias.forEach((d) => d.exercicios.forEach((e) => s.add(e.nome))));
    return [...s].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [presets]);

  // Avisos de alteração não salva: ao trocar de tela no painel e ao fechar a aba.
  useEffect(() => {
    guarda.current = () => !dirty || window.confirm('Há alterações não salvas na ficha. Sair mesmo assim?');
    const onUnload = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', onUnload);
    return () => { guarda.current = null; window.removeEventListener('beforeunload', onUnload); };
  }, [dirty, guarda]);

  // Ctrl/Cmd+S salva.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (dirty && !saving) salvar(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const carregar = (f) => {
    setBase(f);
    setDraft(structuredClone(f));
    setDiaId((atual) => (f.dias.some((d) => d.id === atual) ? atual : f.dias[0]?.id));
  };

  // ─── Edição ──────────────────────────────
  const editar = (fn) => setDraft((d) => { const c = structuredClone(d); fn(c); return c; });
  const editarDia = (fn) => editar((c) => fn(c.dias[diaIdx]));
  const editarEx = (i, campo, valor) => editarDia((d) => { d.exercicios[i][campo] = valor; });

  const addEx = () => {
    if (dia.exercicios.length >= MAX_EX) return showToast(`No máximo ${MAX_EX} exercícios por dia.`, 'erro');
    editarDia((d) => d.exercicios.push({ id: novoId(), nome: '', ...PADRAO }));
    requestAnimationFrame(() => {
      const inputs = document.querySelectorAll('.ex-row .ex-nome input');
      inputs[inputs.length - 1]?.focus();
    });
  };
  const addDia = () => {
    if (draft.dias.length >= MAX_DIAS) return showToast(`No máximo ${MAX_DIAS} dias por ficha.`, 'erro');
    const novo = { id: novoId(), letra: proximaLetra(draft.dias), nome: '', exercicios: [] };
    editar((c) => c.dias.push(novo));
    setDiaId(novo.id);
  };
  const confirmarRemoverDia = () => {
    const idx = draft.dias.findIndex((d) => d.id === removerDia.id);
    editar((c) => c.dias.splice(idx, 1));
    setDiaId(draft.dias[idx === 0 ? 1 : idx - 1]?.id);
    setRemoverDia(null);
  };

  const salvar = async () => {
    const vazios = draft.dias.flatMap((d) => d.exercicios.filter((e) => !e.nome.trim()).map(() => d.letra));
    if (vazios.length) {
      showToast(`Há exercício sem nome no treino ${vazios[0]}. Preencha ou remova.`, 'erro');
      return;
    }
    setSaving(true);
    const res = await api.salvarFicha(aluno.id, draft);
    setSaving(false);
    if (res.error) return showToast(res.message, 'erro');
    carregar(res.data);
    onSaved?.(res.data);
    showToast(`Ficha de ${aluno.nome.split(' ')[0]} salva. O aluno já vê a versão nova.`);
  };

  // ─── Trocar divisão ──────────────────────
  const aplicar = async () => {
    const escolha = pendente;
    setPendente(null);
    setAplicando(escolha === 'custom' ? 'custom' : escolha.id);
    const res = escolha === 'custom'
      ? await api.fichaPersonalizada(aluno.id)
      : await api.aplicarPreset(aluno.id, escolha.id);
    setAplicando(null);
    if (res.error) return showToast(res.message, 'erro');
    setTrocarOpen(false);
    carregar(res.data);
    setDiaId(res.data.dias[0]?.id);
    onSaved?.(res.data);
    showToast(escolha === 'custom' ? 'Ficha em branco criada.' : `Divisão ${escolha.nome} aplicada.`);
  };

  return (
    <section className="editor" aria-label="Ficha de treino">
      <div className="editor-top">
        <div className="editor-title">
          <label className="inline-edit">
            <span className="sr-only">Nome da divisão</span>
            <input value={draft.divisao} maxLength={60} onChange={(e) => editar((c) => { c.divisao = e.target.value; })} />
          </label>
          <p className="muted small">
            {draft.presetId ? 'Baseada em preset · ' : 'Personalizada · '}
            {base.atualizadoPor?.nome ? `salva por ${base.atualizadoPor.nome} ${haQuanto(base.updatedAt)}` : `criada ${haQuanto(base.createdAt)}`}
          </p>
        </div>
        <button className="btn" onClick={() => setTrocarOpen(true)}><i className="ti ti-arrows-exchange" /> Trocar divisão</button>
      </div>

      {/* Dias */}
      <div className="day-bar" role="tablist" aria-label="Dias da ficha">
        {draft.dias.map((d) => (
          <button key={d.id} role="tab" aria-selected={d.id === dia?.id} className={`day-btn ${d.id === dia?.id ? 'active' : ''}`} onClick={() => setDiaId(d.id)}>
            <DayPlate letra={d.letra || '?'} size="sm" />
            <span>{d.nome || 'Sem nome'}</span>
            <small>{d.exercicios.length}</small>
          </button>
        ))}
        <button className="day-add" onClick={addDia} disabled={draft.dias.length >= MAX_DIAS} aria-label="Adicionar dia">
          <i className="ti ti-plus" /> Dia
        </button>
      </div>

      {dia && (
        <div className="day-panel">
          <div className="day-fields">
            <label className="field letra"><span>Letra</span>
              <input value={dia.letra} maxLength={8} onChange={(e) => editarDia((d) => { d.letra = e.target.value.toUpperCase(); })} />
            </label>
            <label className="field grow"><span>Nome do dia</span>
              <input value={dia.nome} maxLength={60} placeholder="Ex.: Peito e Tríceps" onChange={(e) => editarDia((d) => { d.nome = e.target.value; })} />
            </label>
            <div className="day-tools">
              <button className="icon-btn" onClick={() => editar((c) => { c.dias = mover(c.dias, diaIdx, -1); })} disabled={diaIdx === 0} aria-label="Mover dia para a esquerda" title="Mover para a esquerda"><i className="ti ti-arrow-left" /></button>
              <button className="icon-btn" onClick={() => editar((c) => { c.dias = mover(c.dias, diaIdx, 1); })} disabled={diaIdx === draft.dias.length - 1} aria-label="Mover dia para a direita" title="Mover para a direita"><i className="ti ti-arrow-right" /></button>
              <button className="icon-btn danger" onClick={() => setRemoverDia(dia)} disabled={draft.dias.length <= 1} aria-label="Remover este dia" title="Remover dia"><i className="ti ti-trash" /></button>
            </div>
          </div>

          <div className="ex-table" role="table" aria-label={`Exercícios do treino ${dia.letra}`}>
            <div className="ex-row head" role="row">
              <span role="columnheader">#</span>
              <span role="columnheader">Exercício</span>
              <span role="columnheader">Séries</span>
              <span role="columnheader">Reps</span>
              <span role="columnheader">Carga</span>
              <span role="columnheader">Descanso</span>
              <span role="columnheader">Observação</span>
              <span role="columnheader"><span className="sr-only">Ações</span></span>
            </div>
            {dia.exercicios.map((ex, i) => (
              <div className="ex-row" role="row" key={ex.id}>
                <span className={`ex-num ${desenhoDoExercicio(ex.nome) ? 'com-ico' : ''}`} role="cell" title={`Exercício ${i + 1}`}>
                  {desenhoDoExercicio(ex.nome) ? <ExercicioIcon nome={ex.nome} /> : i + 1}
                </span>
                <label className="ex-nome" role="cell"><span className="sr-only">Exercício</span>
                  <input value={ex.nome} list="ex-sugestoes" maxLength={80} placeholder="Nome do exercício" onChange={(e) => editarEx(i, 'nome', e.target.value)} aria-invalid={!ex.nome.trim()} />
                </label>
                <label role="cell"><span className="ex-lbl">Séries</span>
                  <input type="number" min="1" max="20" inputMode="numeric" value={ex.series} onChange={(e) => editarEx(i, 'series', e.target.value === '' ? '' : Number(e.target.value))} />
                </label>
                <label role="cell"><span className="ex-lbl">Reps</span>
                  <input value={ex.reps} maxLength={20} onChange={(e) => editarEx(i, 'reps', e.target.value)} />
                </label>
                <label role="cell"><span className="ex-lbl">Carga</span>
                  <input value={ex.carga} maxLength={20} placeholder="—" onChange={(e) => editarEx(i, 'carga', e.target.value)} />
                </label>
                <label role="cell"><span className="ex-lbl">Descanso</span>
                  <input value={ex.descanso} maxLength={20} onChange={(e) => editarEx(i, 'descanso', e.target.value)} />
                </label>
                <label className="ex-obs" role="cell"><span className="ex-lbl">Observação</span>
                  <input value={ex.obs} maxLength={200} placeholder="—" onChange={(e) => editarEx(i, 'obs', e.target.value)} />
                </label>
                <span className="ex-actions" role="cell">
                  <button className="icon-btn sm" onClick={() => editarDia((d) => { d.exercicios = mover(d.exercicios, i, -1); })} disabled={i === 0} aria-label={`Subir ${ex.nome || 'exercício'}`}><i className="ti ti-chevron-up" /></button>
                  <button className="icon-btn sm" onClick={() => editarDia((d) => { d.exercicios = mover(d.exercicios, i, 1); })} disabled={i === dia.exercicios.length - 1} aria-label={`Descer ${ex.nome || 'exercício'}`}><i className="ti ti-chevron-down" /></button>
                  <button className="icon-btn sm danger" onClick={() => editarDia((d) => { d.exercicios.splice(i, 1); })} aria-label={`Remover ${ex.nome || 'exercício'}`}><i className="ti ti-x" /></button>
                </span>
              </div>
            ))}
            {dia.exercicios.length === 0 && (
              <p className="ex-empty">Nenhum exercício neste dia. Adicione o primeiro abaixo.</p>
            )}
          </div>
          <datalist id="ex-sugestoes">{sugestoes.map((s) => <option key={s} value={s} />)}</datalist>

          <button className="btn add-ex" onClick={addEx}><i className="ti ti-plus" /> Adicionar exercício</button>
        </div>
      )}

      <label className="field">
        <span>Observações gerais da ficha</span>
        <textarea rows={2} maxLength={500} value={draft.observacoes || ''} onChange={(e) => editar((c) => { c.observacoes = e.target.value; })} placeholder="Frequência, aquecimento, cuidados…" />
      </label>

      {/* Barra de salvar: aparece quando há alteração */}
      <div className={`savebar ${dirty ? 'show' : ''}`} aria-hidden={!dirty}>
        <span><i className="dot" aria-hidden="true" /> Alterações não salvas</span>
        <button className="btn ghost" onClick={() => carregar(base)} tabIndex={dirty ? 0 : -1}>Descartar</button>
        <button className="btn primary" onClick={salvar} disabled={saving} tabIndex={dirty ? 0 : -1}>
          {saving ? <i className="ti ti-loader-2 spin" /> : <>Salvar ficha <kbd>Ctrl S</kbd></>}
        </button>
      </div>

      <Dialog open={trocarOpen} onClose={() => setTrocarOpen(false)} title={`Trocar a divisão de ${aluno.nome.split(' ')[0]}`} wide>
        <PresetPicker presets={presets} currentId={draft.presetId} onPick={setPendente} actionLabel="Trocar para esta" busyId={aplicando} />
      </Dialog>

      <Confirm
        open={!!pendente}
        onClose={() => setPendente(null)}
        onConfirm={aplicar}
        danger
        title={pendente === 'custom' ? 'Começar uma ficha do zero?' : `Trocar para ${pendente?.nome}?`}
        confirmLabel="Substituir ficha"
      >
        <p>
          {pendente === 'custom'
            ? 'A ficha atual será substituída por um dia em branco.'
            : 'Os exercícios padrão da nova divisão substituem os atuais, porque os grupos musculares de cada dia mudam.'}
        </p>
        <p className="warn-text"><i className="ti ti-alert-triangle" /> Todas as edições feitas no treino atual serão perdidas{dirty ? ', inclusive as que ainda não foram salvas' : ''}.</p>
      </Confirm>

      <Confirm
        open={!!removerDia}
        onClose={() => setRemoverDia(null)}
        onConfirm={confirmarRemoverDia}
        danger
        title={`Remover o treino ${removerDia?.letra}?`}
        confirmLabel="Remover dia"
      >
        <p>{removerDia?.exercicios.length ? `${removerDia.exercicios.length} exercícios deste dia saem da ficha.` : 'Este dia está vazio.'} A mudança só vale depois de salvar.</p>
      </Confirm>
    </section>
  );
}
