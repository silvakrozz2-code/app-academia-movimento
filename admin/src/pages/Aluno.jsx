import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { brl, dataBR, useAdmin } from '../context.jsx';
import { Avatar, Empty, Situacao, SkeletonRows } from '../components/bits.jsx';
import FichaEditor from '../components/FichaEditor.jsx';
import PresetPicker from '../components/PresetPicker.jsx';

const PLANOS = ['Smart', 'Black', 'Duo'];
const mesAno = (c) => {
  const [y, m] = c.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '');
};

function DadosAluno({ aluno, professores, onChange }) {
  const { showToast } = useAdmin();
  const [saving, setSaving] = useState(null);

  const salvar = async (campo, valor) => {
    setSaving(campo);
    const res = await api.atualizarAluno(aluno.id, { [campo]: valor });
    setSaving(null);
    if (res.error) return showToast(res.message, 'erro');
    onChange(res.data);
    showToast('Dados do aluno atualizados.');
  };

  return (
    <section className="side-card">
      <h2>Dados</h2>
      <dl className="facts">
        <div><dt>E-mail</dt><dd>{aluno.email}</dd></div>
        <div><dt>Telefone</dt><dd>{aluno.telefone || '—'}</dd></div>
        <div><dt>Aluno desde</dt><dd>{dataBR(aluno.membroDesde)}</dd></div>
      </dl>
      <label className="field"><span>Plano {saving === 'plano' && <i className="ti ti-loader-2 spin" />}</span>
        <select value={aluno.plano} onChange={(e) => salvar('plano', e.target.value)}>
          {PLANOS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className="field"><span>Professor responsável {saving === 'professorId' && <i className="ti ti-loader-2 spin" />}</span>
        <select value={aluno.professorId || ''} onChange={(e) => salvar('professorId', e.target.value || null)}>
          <option value="">Nenhum</option>
          {professores.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
      </label>
      <label className="switch">
        <input type="checkbox" checked={aluno.ativo} onChange={(e) => salvar('ativo', e.target.checked)} />
        <span className="switch-track" aria-hidden="true" />
        <span>{aluno.ativo ? 'Matrícula ativa' : 'Matrícula inativa (não consegue entrar no app)'}</span>
      </label>
      {aluno.telefone && (
        <a className="btn block" href={`https://wa.me/${aluno.telefone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">
          <i className="ti ti-brand-whatsapp" /> Conversar no WhatsApp
        </a>
      )}
    </section>
  );
}

export default function Aluno({ id }) {
  const { isDono, ir, showToast } = useAdmin();
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [presets, setPresets] = useState([]);
  const [professores, setProfessores] = useState([]);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    (async () => {
      const [d, p, pr] = await Promise.all([api.aluno(id), api.presets(), api.professores()]);
      if (d.error) setErro(d.message); else setDados(d.data);
      if (!p.error) setPresets(p.data);
      if (!pr.error) setProfessores(pr.data);
    })();
  }, [id]);

  const voltar = (e) => { e.preventDefault(); ir('#/alunos'); };

  if (erro) {
    return (
      <div className="page">
        <a href="#/alunos" className="back" onClick={voltar}><i className="ti ti-arrow-left" /> Alunos</a>
        <Empty icon="ti-user-off" title="Aluno não encontrado">{erro}</Empty>
      </div>
    );
  }
  if (!dados) return <div className="page"><SkeletonRows n={8} /></div>;

  const { aluno, ficha, mensalidades } = dados;

  const primeiraFicha = async (escolha) => {
    setBusy(escolha === 'custom' ? 'custom' : escolha.id);
    const res = escolha === 'custom' ? await api.fichaPersonalizada(aluno.id) : await api.aplicarPreset(aluno.id, escolha.id);
    setBusy(null);
    if (res.error) return showToast(res.message, 'erro');
    setDados((d) => ({ ...d, ficha: res.data }));
    showToast(escolha === 'custom' ? 'Ficha em branco criada. Adicione os exercícios.' : `${escolha.nome} aplicada. Ajuste o que quiser e salve.`);
  };

  return (
    <div className="page aluno-page">
      <a href="#/alunos" className="back" onClick={voltar}><i className="ti ti-arrow-left" /> Alunos</a>

      <header className="aluno-head">
        <Avatar iniciais={aluno.iniciais} inativo={!aluno.ativo} />
        <div>
          <h1>{aluno.nome}</h1>
          <p>
            <span className="id-tag">#{aluno.matricula}</span>
            <span>Plano {aluno.plano}</span>
            <span>{aluno.professor ? `com ${aluno.professor}` : 'sem professor'}</span>
            {!aluno.ativo && <span className="status bad"><i className="ti ti-ban" />Inativo</span>}
          </p>
        </div>
      </header>

      <div className="aluno-grid">
        <div className="aluno-main">
          {ficha ? (
            <FichaEditor
              key={aluno.id}
              aluno={aluno}
              ficha={ficha}
              presets={presets}
              onSaved={(f) => setDados((d) => ({ ...d, ficha: f }))}
            />
          ) : (
            <section className="editor">
              <div className="editor-top">
                <div className="editor-title">
                  <h2 className="h2">Escolha a divisão de {aluno.nome.split(' ')[0]}</h2>
                  <p className="muted small">O preset é copiado para a ficha do aluno. Depois, tudo pode ser editado.</p>
                </div>
              </div>
              {presets.length ? <PresetPicker presets={presets} onPick={primeiraFicha} busyId={busy} /> : <SkeletonRows n={3} />}
            </section>
          )}
        </div>

        <aside className="aluno-side">
          <DadosAluno aluno={aluno} professores={professores} onChange={(a) => setDados((d) => ({ ...d, aluno: { ...d.aluno, ...a } }))} />

          {isDono && (
            <section className="side-card">
              <h2>Mensalidades</h2>
              {mensalidades?.length ? (
                <ul className="mini-list">
                  {mensalidades.map((m) => (
                    <li key={m.id}>
                      <span className="mini-main"><strong>{mesAno(m.competencia)}</strong><small>{brl(m.valor)}</small></span>
                      <Situacao s={m.situacao} />
                    </li>
                  ))}
                </ul>
              ) : <p className="muted small">Nenhuma cobrança registrada.</p>}
              <a className="link" href="#/mensalidades" onClick={(e) => { e.preventDefault(); ir('#/mensalidades'); }}>Abrir mensalidades <i className="ti ti-arrow-right" /></a>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
