import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { haQuanto, useAdmin } from '../context.jsx';
import { Avatar } from './bits.jsx';

// Pedidos de troca de plano feitos pelos alunos no app. O professor ou o dono confirma
// (o plano muda e a cobrança dos próximos meses já sai pelo novo) ou recusa.
// Sem pedidos, não aparece nada.
export default function PedidosPlano({ onMudou }) {
  const { ir, showToast } = useAdmin();
  const [lista, setLista] = useState([]);
  const [ocupado, setOcupado] = useState(null);

  const carregar = async () => {
    const r = await api.pedidosPlano();
    if (!r.error) setLista(r.data || []);
  };
  useEffect(() => { carregar(); }, []);

  const responder = async (p, aprovar) => {
    setOcupado(p.alunoId);
    const r = await api.responderPedidoPlano(p.alunoId, aprovar);
    setOcupado(null);
    if (r.error) { showToast(r.message, 'erro'); carregar(); return; }
    const nome = p.nome.split(' ')[0];
    showToast(aprovar ? `${nome} agora está no plano ${p.planoPedido}.` : `Pedido de ${nome} recusado.`);
    setLista((l) => l.filter((x) => x.alunoId !== p.alunoId));
    onMudou?.();
  };

  if (!lista.length) return null;

  return (
    <section className="card pedidos-plano" aria-labelledby="pedidos-plano-tit">
      <header className="card-head">
        <h2 id="pedidos-plano-tit"><i className="ti ti-credit-card" aria-hidden="true" /> Pedidos de troca de plano ({lista.length})</h2>
      </header>
      <ul>
        {lista.map((p) => (
          <li key={p.alunoId}>
            <button type="button" className="pedido-aluno" onClick={() => ir(`#/alunos/${p.alunoId}`)}>
              <Avatar iniciais={p.iniciais} />
              <span>
                <strong>{p.nome}</strong>
                <small>#{p.matricula} · {p.planoAtual} → <b>{p.planoPedido}</b>{p.em ? ` · ${haQuanto(p.em)}` : ''}</small>
              </span>
            </button>
            <div className="pedido-acoes">
              <button className="btn sm ghost" disabled={ocupado === p.alunoId} onClick={() => responder(p, false)}>Recusar</button>
              <button className="btn sm primary" disabled={ocupado === p.alunoId} onClick={() => responder(p, true)}>
                <i className="ti ti-check" aria-hidden="true" /> Confirmar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
