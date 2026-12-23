import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import BottomSheet from './BottomSheet.jsx';

const fmtData = (iso) => { try { return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); } catch { return ''; } };

// O aluno não troca o plano sozinho (ainda não há pagamento pelo app):
// ele SOLICITA a troca e o professor/dono confirma no painel.
export default function PlanoModal({ open, onClose }) {
  const { user, planosData, pedirPlano, chamarAcademia } = useApp();
  const [enviando, setEnviando] = useState(null);
  const pedido = user?.pedidoPlano || null;

  const enviar = async (nome) => {
    if (enviando) return;
    setEnviando(nome || 'cancelar');
    await pedirPlano(nome);
    setEnviando(null);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Plano e pagamento"
      subtitle={<>Plano atual: <strong>{user?.plano}</strong></>}
    >
      {pedido && (
        <div className="plano-pedido" role="status">
          <i className="ti ti-clock-hour-4" aria-hidden="true" />
          <div>
            <strong>Troca para {pedido.plano} solicitada{pedido.em ? ` em ${fmtData(pedido.em)}` : ''}</strong>
            <span>Aguardando a academia confirmar. Seu plano só muda depois disso.</span>
          </div>
          <button className="btn-outline" onClick={() => enviar(null)} disabled={!!enviando}>
            {enviando === 'cancelar' ? 'Cancelando…' : 'Cancelar pedido'}
          </button>
        </div>
      )}

      <div className="plan-choice-list">
        {planosData.map((p) => {
          const ativo = p.name === user?.plano;
          const pedido1 = pedido?.plano === p.name;
          return (
            <div key={p.id} className={`plan-choice ${p.gold ? 'gold' : ''} ${ativo ? 'active' : ''}`}>
              <div className="plan-choice-top">
                <div className={`plan-card-icon ${p.gold ? 'gold' : ''}`}><i className={`ti ${p.icon}`} aria-hidden="true" /></div>
                <div className="plan-card-info">
                  <strong>{p.name}</strong>
                  <span>R$ {p.preco}/mês</span>
                </div>
                {ativo && <span className="badge red">ATUAL</span>}
                {pedido1 && <span className="badge">SOLICITADO</span>}
              </div>
              <ul className="plan-choice-features">
                {p.features.map((f, i) => <li key={i}><i className="ti ti-check" aria-hidden="true" /> {f}</li>)}
              </ul>
              {!ativo && !pedido1 && (
                <button className="btn-outline btn-block" onClick={() => enviar(p.name)} disabled={!!enviando}>
                  {enviando === p.name ? 'Enviando…' : pedido ? `Trocar o pedido para ${p.name}` : 'Solicitar troca'}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className="modal-sub" style={{ margin: '12px 0' }}>
        A troca é confirmada pela academia. O pagamento é combinado com a recepção.
      </p>
      <button className="btn-outline btn-block" onClick={chamarAcademia}>
        <i className="ti ti-brand-whatsapp" aria-hidden="true" /> Falar com a recepção
      </button>
    </BottomSheet>
  );
}
