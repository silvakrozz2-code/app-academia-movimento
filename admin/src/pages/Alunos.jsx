import React, { useEffect, useRef, useState } from 'react';
import api from '../api/client.js';
import { haQuanto, useAdmin } from '../context.jsx';
import { Avatar, Empty, PageHead, Situacao, SkeletonRows } from '../components/bits.jsx';
import NovoAluno from '../components/NovoAluno.jsx';
import PedidosPlano from '../components/PedidosPlano.jsx';

export default function Alunos() {
  const { isDono, ir } = useAdmin();
  const [q, setQ] = useState(() => sessionStorage.getItem('mv_busca') || '');
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('ativos'); // ativos | sem-ficha | todos
  const [novoOpen, setNovoOpen] = useState(false);
  const [listaQ, setListaQ] = useState(null); // busca à qual a lista atual pertence
  const [versao, setVersao] = useState(0);    // muda para recarregar a lista (ex.: plano trocado)
  const inputRef = useRef(null);
  const pedido = useRef(0);
  const enterPendente = useRef(false);

  // Busca com pequeno atraso enquanto digita. Resposta de busca antiga é descartada.
  useEffect(() => {
    try { sessionStorage.setItem('mv_busca', q); } catch { /* sem storage */ }
    enterPendente.current = false;
    const t = setTimeout(async () => {
      const id = ++pedido.current;
      const termo = q.trim();
      const res = await api.alunos(termo);
      if (id !== pedido.current) return;
      if (res.error) { setErro(res.message); setLista([]); } else { setErro(''); setLista(res.data); }
      setListaQ(termo);
    }, q ? 180 : 0);
    return () => clearTimeout(t);
  }, [q, versao]);

  // Atalho "/" foca a busca.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const visiveis = (lista || []).filter((a) => {
    if (filtro === 'ativos') return a.ativo;
    if (filtro === 'sem-ficha') return a.ativo && !a.ficha;
    return true;
  });
  const semFicha = (lista || []).filter((a) => a.ativo && !a.ficha).length;

  // Enter abre direto quando só sobra um resultado (ex.: digitou a matrícula).
  // Se a busca do que foi digitado ainda não voltou, espera por ela em vez de usar
  // a lista antiga (que poderia abrir o aluno errado).
  const listaAtual = listaQ !== null && listaQ === q.trim();
  const onEnter = (e) => {
    if (e.key !== 'Enter') return;
    if (!listaAtual) { enterPendente.current = true; return; }
    if (visiveis.length === 1) ir(`#/alunos/${visiveis[0].id}`);
  };
  useEffect(() => {
    if (!enterPendente.current || !listaAtual) return;
    enterPendente.current = false;
    if (visiveis.length === 1) ir(`#/alunos/${visiveis[0].id}`);
  }, [listaAtual, lista]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page">
      <PageHead title="Alunos" sub="Encontre qualquer aluno pelo nome ou pela matrícula e edite a ficha.">
        <button className="btn primary" onClick={() => setNovoOpen(true)}><i className="ti ti-user-plus" /> Novo aluno</button>
      </PageHead>

      <PedidosPlano onMudou={() => setVersao((n) => n + 1)} />

      <div className="search">
        <i className="ti ti-search" />
        <input
          ref={inputRef}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onEnter}
          placeholder="Nome ou matrícula (ex.: 1001)"
          aria-label="Buscar aluno por nome ou matrícula"
          autoFocus
        />
        <kbd>/</kbd>
      </div>

      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Filtrar alunos">
          {[['ativos', 'Ativos'], ['sem-ficha', `Sem ficha${semFicha ? ` (${semFicha})` : ''}`], ['todos', 'Todos']].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={filtro === k} className={filtro === k ? 'active' : ''} onClick={() => setFiltro(k)}>{l}</button>
          ))}
        </div>
        {lista && <span className="muted small">{visiveis.length} {visiveis.length === 1 ? 'aluno' : 'alunos'}</span>}
      </div>

      {lista === null ? <SkeletonRows /> : erro ? (
        <Empty icon="ti-plug-connected-x" title="Não foi possível carregar os alunos">{erro}</Empty>
      ) : visiveis.length === 0 ? (
        <Empty emoji="prancheta" title={q ? `Nenhum aluno encontrado para "${q}"` : 'Nenhum aluno aqui'}>
          {q ? 'Confira a grafia ou busque pela matrícula.' : 'Cadastre o primeiro aluno pelo botão "Novo aluno".'}
        </Empty>
      ) : (
        <div className="table-wrap">
          <table className="table rows-link">
            <thead>
              <tr>
                <th className="num">Matrícula</th>
                <th>Aluno</th>
                <th>Ficha</th>
                <th className="hide-sm">Professor</th>
                <th className="hide-sm">Plano</th>
                {isDono && <th>Mensalidade</th>}
              </tr>
            </thead>
            <tbody>
              {visiveis.map((a) => (
                <tr key={a.id} onClick={() => ir(`#/alunos/${a.id}`)} className={a.ativo ? '' : 'inativo'}>
                  <td className="num mono">#{a.matricula || '—'}</td>
                  <td>
                    <a className="cell-person" href={`#/alunos/${a.id}`} onClick={(e) => { e.preventDefault(); ir(`#/alunos/${a.id}`); }}>
                      <Avatar iniciais={a.iniciais} inativo={!a.ativo} />
                      <span>
                        <strong>{a.nome}</strong>
                        <small>{a.ativo ? a.email : 'Inativo'}</small>
                      </span>
                    </a>
                  </td>
                  <td>
                    {a.ficha ? (
                      <span className="cell-stack">
                        <strong>{a.ficha.divisao}</strong>
                        <small>atualizada {haQuanto(a.ficha.updatedAt)}</small>
                      </span>
                    ) : <span className="status warn"><i className="ti ti-clipboard-off" />Sem ficha</span>}
                  </td>
                  <td className="hide-sm">{a.professor || <span className="muted">—</span>}</td>
                  <td className="hide-sm">{a.plano}</td>
                  {isDono && <td><Situacao s={a.mensalidade} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <NovoAluno
        open={novoOpen}
        onClose={() => setNovoOpen(false)}
        onCreated={(aluno) => { setNovoOpen(false); ir(`#/alunos/${aluno.id}`); }}
      />
    </div>
  );
}
