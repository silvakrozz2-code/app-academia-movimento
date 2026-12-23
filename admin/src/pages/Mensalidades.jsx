import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { brl, dataBR, useAdmin } from '../context.jsx';
import { Empty, PageHead, Situacao, SkeletonRows } from '../components/bits.jsx';

const FORMAS = { pix: 'Pix', cartao: 'Cartão', dinheiro: 'Dinheiro', boleto: 'Boleto' };
const hojeComp = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const deslocar = (c, n) => {
  const [y, m] = c.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
const nomeMes = (c) => {
  const [y, m] = c.split('-');
  const s = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export default function Mensalidades() {
  const { ir, showToast } = useAdmin();
  const [comp, setComp] = useState(hojeComp);
  const [d, setD] = useState(null);
  const [filtro, setFiltro] = useState('todas');
  const [busy, setBusy] = useState(null);

  const carregar = async (c = comp) => {
    const r = await api.mensalidades(c);
    if (r.error) showToast(r.message, 'erro'); else setD(r.data);
  };
  useEffect(() => { setD(null); carregar(comp); }, [comp]); // eslint-disable-line react-hooks/exhaustive-deps

  const gerar = async () => {
    setBusy('gerar');
    const r = await api.gerarMensalidades(comp);
    setBusy(null);
    if (r.error) return showToast(r.message, 'erro');
    showToast(r.message);
    carregar();
  };

  const alternar = async (m, pago, forma) => {
    setBusy(m.id);
    const r = await api.pagamento(m.id, pago, forma);
    setBusy(null);
    if (r.error) return showToast(r.message, 'erro');
    setD((x) => ({ ...x, itens: x.itens.map((i) => (i.id === m.id ? { ...i, ...r.data } : i)) }));
    showToast(r.message);
    carregar();
  };

  const itens = (d?.itens || []).filter((m) => filtro === 'todas' || m.situacao === filtro);
  const t = d?.totais;

  return (
    <div className="page">
      <PageHead title="Mensalidades" sub="Visível só para a administração.">
        <div className="month-switch">
          <button className="icon-btn" onClick={() => setComp((c) => deslocar(c, -1))} aria-label="Mês anterior"><i className="ti ti-chevron-left" /></button>
          <strong>{nomeMes(comp)}</strong>
          <button className="icon-btn" onClick={() => setComp((c) => deslocar(c, 1))} aria-label="Próximo mês" disabled={comp >= deslocar(hojeComp(), 1)}><i className="ti ti-chevron-right" /></button>
        </div>
      </PageHead>

      {!d ? <SkeletonRows n={8} /> : (
        <>
          <dl className="totals">
            <div><dt>Previsto</dt><dd>{brl(t.previsto)}</dd></div>
            <div className="ok"><dt><i className="ti ti-circle-check" /> Recebido</dt><dd>{brl(t.recebido)}</dd></div>
            <div className="warn"><dt><i className="ti ti-clock" /> A vencer</dt><dd>{brl(t.pendente)}</dd></div>
            <div className="bad"><dt><i className="ti ti-alert-triangle" /> Em atraso</dt><dd>{brl(t.atrasado)}</dd></div>
          </dl>

          {d.ativosSemCobranca > 0 && (
            <div className="notice">
              <i className="ti ti-info-circle" />
              <p>{d.ativosSemCobranca} {d.ativosSemCobranca === 1 ? 'aluno ativo ainda não tem' : 'alunos ativos ainda não têm'} cobrança em {nomeMes(comp).toLowerCase()}.</p>
              <button className="btn sm primary" onClick={gerar} disabled={busy === 'gerar'}>
                {busy === 'gerar' ? <i className="ti ti-loader-2 spin" /> : 'Gerar cobranças'}
              </button>
            </div>
          )}

          <div className="toolbar">
            <div className="segmented" role="tablist" aria-label="Filtrar por situação">
              {[['todas', 'Todas'], ['atrasado', 'Em atraso'], ['pendente', 'A vencer'], ['pago', 'Pagas']].map(([k, l]) => (
                <button key={k} role="tab" aria-selected={filtro === k} className={filtro === k ? 'active' : ''} onClick={() => setFiltro(k)}>
                  {l} <small>{k === 'todas' ? d.itens.length : d.itens.filter((m) => m.situacao === k).length}</small>
                </button>
              ))}
            </div>
          </div>

          {itens.length === 0 ? (
            <Empty emoji="codigo" title={d.itens.length ? 'Nada nesta situação' : 'Nenhuma cobrança neste mês'}>
              {d.itens.length ? null : 'Use "Gerar cobranças" para criar as mensalidades dos alunos ativos.'}
            </Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Aluno</th><th className="hide-sm">Plano</th><th className="num">Valor</th><th className="hide-sm">Vencimento</th><th>Situação</th><th><span className="sr-only">Ações</span></th></tr>
                </thead>
                <tbody>
                  {itens.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <a className="cell-stack" href={`#/alunos/${m.aluno.id}`} onClick={(e) => { e.preventDefault(); ir(`#/alunos/${m.aluno.id}`); }}>
                          <strong>{m.aluno.nome}</strong><small className="mono">#{m.aluno.matricula}</small>
                        </a>
                      </td>
                      <td className="hide-sm">{m.plano}</td>
                      <td className="num">{brl(m.valor)}</td>
                      <td className="hide-sm">{dataBR(m.vencimento)}</td>
                      <td>
                        <Situacao s={m.situacao} />
                        {m.situacao === 'pago' && <small className="muted block">{FORMAS[m.forma] || ''} · {dataBR(m.pagoEm)}</small>}
                        {m.situacao === 'atrasado' && <small className="muted block">{m.diasAtraso} dias</small>}
                      </td>
                      <td className="actions">
                        {busy === m.id ? <i className="ti ti-loader-2 spin" /> : m.situacao === 'pago' ? (
                          <button className="btn ghost sm" onClick={() => alternar(m, false)}>Desfazer</button>
                        ) : (
                          <label className="pay">
                            <span className="sr-only">Registrar pagamento de {m.aluno.nome}</span>
                            <select defaultValue="" onChange={(e) => e.target.value && alternar(m, true, e.target.value)}>
                              <option value="" disabled>Registrar pagamento</option>
                              {Object.entries(FORMAS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                            </select>
                          </label>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
