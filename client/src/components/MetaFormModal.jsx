import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import BottomSheet from './BottomSheet.jsx';

const ICONES = [
  { icon: 'ti-target', iconClass: 'mi-r', fillColor: 'var(--red)' },
  { icon: 'ti-flame', iconClass: 'mi-g', fillColor: 'var(--green)' },
  { icon: 'ti-clock', iconClass: 'mi-b', fillColor: 'var(--blue)' },
  { icon: 'ti-weight', iconClass: 'mi-r', fillColor: 'var(--red)' },
];

// meta = null -> criar nova; meta = objeto -> editar existente
export default function MetaFormModal({ open, onClose, meta }) {
  const { criarMeta, atualizarMeta } = useApp();
  const [name, setName] = useState('');
  const [atual, setAtual] = useState('');
  const [meta1, setMetaAlvo] = useState('');
  const [iconIdx, setIconIdx] = useState(0);
  const [saving, setSaving] = useState(false);

  const editando = !!meta;

  useEffect(() => {
    if (open) {
      setName(meta?.name || '');
      setAtual(meta?.atual || '');
      setMetaAlvo(meta?.meta || '');
      setIconIdx(0);
    }
  }, [open, meta]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const dados = { name, atual, meta: meta1 };
    const res = editando
      ? await atualizarMeta(meta.id, dados)
      : await criarMeta({ ...dados, ...ICONES[iconIdx] });
    setSaving(false);
    if (res.ok) onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editando ? meta?.name : 'Criar meta'}
    >
      <form className="sheet-form" onSubmit={submit}>
        {!editando && (
          <label className="field">
            <span>Nome da meta</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Beber mais água" required maxLength={60} />
          </label>
        )}

        <div className="two-field-row">
          <label className="field">
            <span>Valor atual</span>
            <input type="text" value={atual} onChange={(e) => setAtual(e.target.value)} placeholder="Ex.: 3 de 5" required maxLength={20} />
          </label>
          <label className="field">
            <span>Meta</span>
            <input type="text" value={meta1} onChange={(e) => setMetaAlvo(e.target.value)} placeholder="Ex.: 5" required maxLength={20} />
          </label>
        </div>

        {!editando && (
          <div className="icon-choice-row">
            {ICONES.map((ic, i) => (
              <button
                type="button"
                key={i}
                className={`icon-choice ${ic.iconClass} ${iconIdx === i ? 'active' : ''}`}
                onClick={() => setIconIdx(i)}
              >
                <i className={`ti ${ic.icon}`} />
              </button>
            ))}
          </div>
        )}

        <button className="btn-primary btn-block" type="submit" disabled={saving}>
          {saving ? <i className="ti ti-loader-2 spin" /> : (editando ? 'Salvar progresso' : 'Criar meta')}
        </button>
      </form>
    </BottomSheet>
  );
}
