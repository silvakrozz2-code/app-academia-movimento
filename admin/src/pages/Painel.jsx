import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { brl, haQuanto, useAdmin } from '../context.jsx';
import { Empty, PageHead, SkeletonRows } from '../components/bits.jsx';
import RevenueChart from '../components/RevenueChart.jsx';
import PedidosPlano from '../components/PedidosPlano.jsx';
import SaudeIA from '../components/SaudeIA.jsx';

const nomeMes = (c) => {
  const [y, m] = c.split('-');
  const s = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export default function Painel() {
  const { ir, showToast } = useAdmin();
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');

  const carregar = async () => {
    const r = await api.dashboard();
    if (r.error) setErro(r.message); else setD(r.data);
  };
  useEffect(() => { carregar(); }, []);

  const marcarPago = async (m) => {
    const r = await api.pagamento(m.mensalidadeId, true, 'pix');
    if (r.error) return showToast(r.message, 'erro');
    showToast(`Pagamento de ${m.nome.split(' ')[0]} registrado.`);
    carregar();
  };

  if (erro) return <div className="page"><Empty icon="ti-plug-connected-x" title="Não foi possível carregar o painel">{erro}</Empty></div>;
  if (!d) return <div className="page"><SkeletonRows n={8} /></div>;

  const f = d.financeiro;
  const pct = f.previsto ? Math.round((f.recebido / f.previsto) * 100) : 0;
  const maxPlano = Math.max(1, ...d.porPlano.map((p) => p.alunos));
  const link = (hash) => (e) => { e.preventDefault(); ir(hash); };

  return (
    <div className="page">
      <PageHead title="Painel" sub={nomeMes(d.competencia)} />
      <PedidosPlano onMudou={carregar} />

      {/* Mês corrente */}
      <section className="month">
        <div className="month-main">
          <span className="label">Recebido no mês</span>
          <strong className="money">{brl(f.recebido)}</strong>
          <span className="muted">de {brl(f.previsto)} previstos · {pct}%</span>
          <div className="meter" role="img" aria-label={`${pct}% das mensalidades do mês recebidas`}>
            <div style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
        </div>
        <dl className="month-facts">
          <div>
            <dt><i className="ti ti-clock" /> A vencer</dt>
            <dd>{brl(f.emAberto)}</dd>
          </div>
          <div className={f.qtdAtrasadas ? 'bad' : ''}>
            <dt><i className="ti ti-alert-triangle" /> Em atraso</dt>
            <dd>{brl(f.atrasado)} <small>{f.qtdAtrasadas} {f.qtdAtrasadas === 1 ? 'cobrança' : 'cobranças'}</small></dd>
          </div>
          <div>
            <dt><i className="ti ti-users" /> Alunos ativos</dt>
            <dd>{d.alunos.ativos} <small>{d.alunos.novosNoMes ? `+${d.alunos.novosNoMes} no mês` : 'nenhum novo no mês'}</small></dd>
          </div>
        </dl>
      </section>

      <SaudeIA />

      <div className="cols">
        <section className="card span-2">
          <header className="card-head"><h2>Receita dos últimos 6 meses</h2></header>
          <RevenueChart meses={d.meses} />
        </section>

        <section className="card">
          <header className="card-head"><h2>Alunos por plano</h2></header>
          <ul className="hbars">
            {d.porPlano.map((p) => (
              <li key={p.plano}>
                <span className="hbar-label">{p.plano}</span>
                <span className="hbar-track"><span style={{ width: `${(p.alunos / maxPlano) * 100}%` }} /></span>
                <span className="hbar-val"><strong>{p.alunos}</strong> <small>{brl(p.receita)}/mês</small></span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="cols">
        <section className="card span-2">
          <header className="card-head">
            <h2>Em atraso</h2>
            <a className="link" href="#/mensalidades" onClick={link('#/mensalidades')}>Todas as mensalidades <i className="ti ti-arrow-right" /></a>
          </header>
          {d.inadimplentes.length === 0 ? (
            <Empty emoji="festa" title="Ninguém em atraso">Todas as cobranças vencidas foram pagas.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Aluno</th><th>Mês</th><th className="num">Valor</th><th className="num">Atraso</th><th><span className="sr-only">Ações</span></th></tr></thead>
                <tbody>
                  {d.inadimplentes.map((m) => (
                    <tr key={m.mensalidadeId}>
                      <td>
                        <a className="cell-stack" href={`#/alunos/${m.alunoId}`} onClick={link(`#/alunos/${m.alunoId}`)}>
                          <strong>{m.nome}</strong><small className="mono">#{m.matricula}</small>
                        </a>
                      </td>
                      <td>{m.competencia}</td>
                      <td className="num">{brl(m.valor)}</td>
                      <td className="num"><span className="status bad"><i className="ti ti-alert-triangle" />{m.diasAtraso} dias</span></td>
                      <td className="actions">
                        {m.telefone && (
                          <a className="btn sm" target="_blank" rel="noreferrer"
                            href={`https://wa.me/${m.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá, ${m.nome.split(' ')[0]}! Aqui é da Movimento. Sua mensalidade de ${m.competencia} (${brl(m.valor)}) está em aberto. Podemos ajudar?`)}`}>
                            <i className="ti ti-brand-whatsapp" /> Cobrar
                          </a>
                        )}
                        <button className="btn sm" onClick={() => marcarPago(m)}><i className="ti ti-check" /> Pago</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <header className="card-head"><h2>Sem ficha</h2><span className="count">{d.alunos.semFicha}</span></header>
          {d.semFicha.length === 0 ? <p className="muted small">Todo aluno ativo tem ficha.</p> : (
            <ul className="mini-list">
              {d.semFicha.map((a) => (
                <li key={a.id}>
                  <a href={`#/alunos/${a.id}`} onClick={link(`#/alunos/${a.id}`)} className="mini-main">
                    <strong>{a.nome}</strong><small className="mono">#{a.matricula}</small>
                  </a>
                  <a className="btn sm" href={`#/alunos/${a.id}`} onClick={link(`#/alunos/${a.id}`)}>Montar</a>
                </li>
              ))}
            </ul>
          )}

          <header className="card-head sub"><h2>Fichas atualizadas</h2></header>
          <ul className="mini-list">
            {d.fichasRecentes.map((x) => (
              <li key={x.alunoId}>
                <a href={`#/alunos/${x.alunoId}`} onClick={link(`#/alunos/${x.alunoId}`)} className="mini-main">
                  <strong>{x.nome}</strong><small>{x.divisao} · {x.professor}</small>
                </a>
                <small className="muted">{haQuanto(x.updatedAt)}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
