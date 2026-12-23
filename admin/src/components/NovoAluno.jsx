import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { useAdmin } from '../context.jsx';
import Dialog from './Dialog.jsx';

const PLANOS = ['Smart', 'Black', 'Duo'];

export default function NovoAluno({ open, onClose, onCreated }) {
  const { user, showToast } = useAdmin();
  const [form, setForm] = useState({});
  const [professores, setProfessores] = useState([]);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');
  const [criado, setCriado] = useState(null); // mostra a senha temporária antes de sair

  useEffect(() => {
    if (!open) return;
    setForm({ nome: '', email: '', telefone: '', plano: 'Smart', professorId: user.role === 'professor' ? user.id : '' });
    setErro('');
    setCriado(null);
    api.professores().then((r) => !r.error && setProfessores(r.data));
  }, [open, user]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErro('');
    const res = await api.criarAluno({ ...form, professorId: form.professorId || null });
    setSaving(false);
    if (res.error) { setErro(res.message); return; }
    showToast(`${res.data.aluno.nome} cadastrado com a matrícula #${res.data.aluno.matricula}.`);
    setCriado(res.data);
  };

  if (criado) {
    return (
      <Dialog
        open={open}
        onClose={() => onCreated(criado.aluno)}
        title="Aluno cadastrado"
        footer={<button className="btn primary" onClick={() => onCreated(criado.aluno)}>Montar a ficha <i className="ti ti-arrow-right" /></button>}
      >
        <div className="created">
          <div><span>Matrícula</span><strong className="big-id">#{criado.aluno.matricula}</strong></div>
          <div><span>Login</span><strong>{criado.aluno.email}</strong></div>
          {criado.senhaTemporaria && <div><span>Senha temporária</span><strong className="mono">{criado.senhaTemporaria}</strong></div>}
        </div>
        <p className="muted small">Passe esses dados ao aluno. Ele entra pelo app em {window.location.origin}/.</p>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={onClose} title="Novo aluno">
      <form className="form" onSubmit={submit} id="novo-aluno">
        <label className="field"><span>Nome completo</span>
          <input value={form.nome || ''} onChange={set('nome')} required minLength={2} maxLength={80} autoFocus />
        </label>
        <div className="grid-2">
          <label className="field"><span>E-mail (login)</span>
            <input type="email" value={form.email || ''} onChange={set('email')} required />
          </label>
          <label className="field"><span>Telefone</span>
            <input type="tel" value={form.telefone || ''} onChange={set('telefone')} placeholder="41 99999-0000" maxLength={20} />
          </label>
        </div>
        <div className="grid-2">
          <label className="field"><span>Plano</span>
            <select value={form.plano || 'Smart'} onChange={set('plano')}>
              {PLANOS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label className="field"><span>Professor responsável</span>
            <select value={form.professorId || ''} onChange={set('professorId')}>
              <option value="">Nenhum</option>
              {professores.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </label>
        </div>
        <p className="muted small">A matrícula é gerada automaticamente. Uma senha temporária aparece depois de salvar.</p>
        {erro && <p className="form-error" role="alert"><i className="ti ti-alert-circle" /> {erro}</p>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn primary" disabled={saving}>{saving ? <i className="ti ti-loader-2 spin" /> : 'Cadastrar aluno'}</button>
        </div>
      </form>
    </Dialog>
  );
}
