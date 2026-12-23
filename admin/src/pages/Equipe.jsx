import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { useAdmin } from '../context.jsx';
import { Avatar, PageHead, SkeletonRows } from '../components/bits.jsx';
import Dialog from '../components/Dialog.jsx';

function NovoProfessor({ open, onClose, onCreated }) {
  const { showToast } = useAdmin();
  const [form, setForm] = useState({});
  const [erro, setErro] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (open) { setForm({ nome: '', email: '', telefone: '', senha: '' }); setErro(''); } }, [open]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const r = await api.criarProfessor(form);
    setSaving(false);
    if (r.error) return setErro(r.message);
    showToast(`${r.data.nome} agora tem acesso ao painel.`);
    onCreated();
  };

  return (
    <Dialog open={open} onClose={onClose} title="Novo professor">
      <form className="form" onSubmit={submit}>
        <label className="field"><span>Nome</span><input value={form.nome || ''} onChange={set('nome')} required minLength={2} autoFocus /></label>
        <div className="grid-2">
          <label className="field"><span>E-mail (login)</span><input type="email" value={form.email || ''} onChange={set('email')} required /></label>
          <label className="field"><span>Telefone</span><input type="tel" value={form.telefone || ''} onChange={set('telefone')} /></label>
        </div>
        <label className="field"><span>Senha inicial</span><input type="text" value={form.senha || ''} onChange={set('senha')} required minLength={6} autoComplete="off" /></label>
        <p className="muted small">Professores veem e editam alunos e fichas. Não veem mensalidades nem este painel de equipe.</p>
        {erro && <p className="form-error" role="alert"><i className="ti ti-alert-circle" /> {erro}</p>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn primary" disabled={saving}>{saving ? <i className="ti ti-loader-2 spin" /> : 'Cadastrar professor'}</button>
        </div>
      </form>
    </Dialog>
  );
}

export default function Equipe() {
  const { showToast } = useAdmin();
  const [lista, setLista] = useState(null);
  const [novo, setNovo] = useState(false);

  const carregar = () => api.equipe().then((r) => (r.error ? showToast(r.message, 'erro') : setLista(r.data)));
  useEffect(() => { carregar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const alternar = async (p) => {
    const r = await api.atualizarProfessor(p.id, { ativo: !p.ativo });
    if (r.error) return showToast(r.message, 'erro');
    showToast(r.data.ativo ? `${p.nome} reativado.` : `${p.nome} não consegue mais entrar no painel.`);
    carregar();
  };

  return (
    <div className="page">
      <PageHead title="Equipe" sub="Quem tem acesso ao painel.">
        <button className="btn primary" onClick={() => setNovo(true)}><i className="ti ti-user-plus" /> Novo professor</button>
      </PageHead>

      {!lista ? <SkeletonRows /> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Pessoa</th><th>Função</th><th className="num">Alunos</th><th className="num hide-sm">Fichas salvas</th><th><span className="sr-only">Ações</span></th></tr></thead>
            <tbody>
              {lista.map((p) => (
                <tr key={p.id} className={p.ativo ? '' : 'inativo'}>
                  <td>
                    <span className="cell-person">
                      <Avatar iniciais={p.iniciais} inativo={!p.ativo} />
                      <span><strong>{p.nome}</strong><small>{p.email}</small></span>
                    </span>
                  </td>
                  <td>{p.role === 'dono' ? 'Dono' : 'Professor'}{!p.ativo && <span className="status mute"><i className="ti ti-ban" />Sem acesso</span>}</td>
                  <td className="num">{p.alunos}</td>
                  <td className="num hide-sm">{p.fichasAtualizadas}</td>
                  <td className="actions">
                    {p.role === 'professor' && (
                      <button className={`btn sm ${p.ativo ? 'ghost' : ''}`} onClick={() => alternar(p)}>
                        {p.ativo ? 'Remover acesso' : 'Devolver acesso'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <NovoProfessor open={novo} onClose={() => setNovo(false)} onCreated={() => { setNovo(false); carregar(); }} />
    </div>
  );
}
