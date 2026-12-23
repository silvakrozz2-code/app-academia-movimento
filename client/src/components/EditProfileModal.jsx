import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import BottomSheet from './BottomSheet.jsx';

export default function EditProfileModal({ open, onClose }) {
  const { user, updateUserProfile } = useApp();
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setNome(user?.nome || '');
      setTelefone(user?.telefone || '');
    }
  }, [open, user]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateUserProfile({ nome: nome.trim(), telefone: telefone.trim() });
    setSaving(false);
    if (res.ok) onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Editar perfil">
      <form className="sheet-form" onSubmit={submit}>
        <label className="field">
          <span>Nome</span>
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
          />
        </label>

        <label className="field">
          <span>Telefone</span>
          <input
            type="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="+55 41 99999-0000"
            maxLength={20}
            autoComplete="tel"
          />
        </label>

        <label className="field">
          <span>E-mail</span>
          <input type="email" value={user?.email || ''} disabled />
        </label>

        <button className="btn-primary btn-block" type="submit" disabled={saving}>
          {saving ? <i className="ti ti-loader-2 spin" /> : 'Salvar alterações'}
        </button>
      </form>
    </BottomSheet>
  );
}
