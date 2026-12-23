import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/client.js';
import { useApp, dateKey } from '../context/AppContext.jsx';
import { vibrar } from '../utils/haptics.js';

const fmtL = (ml) => (ml / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

// Água de hoje: copo que enche, +copo / +garrafa e desfazer o último.
export default function AguaCard() {
  const { user, showToast, setPage, demoMode } = useApp();
  const [dia, setDia] = useState(null);
  const [ultimo, setUltimo] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const meta = dia?.meta || user?.metaAgua || 2000;

  const carregar = useCallback(async () => {
    if (demoMode) { setDia({ ml: 0, meta }); return; }
    const r = await api.getAgua(dateKey());
    setFalhou(!!r.error);
    if (!r.error) setDia(r.data);
  }, [demoMode, meta]);

  useEffect(() => { carregar(); }, [carregar]);
  // Voltou para o app (ex.: tocou na notificação): atualiza.
  useEffect(() => {
    const ao = () => { if (document.visibilityState === 'visible') carregar(); };
    document.addEventListener('visibilitychange', ao);
    return () => document.removeEventListener('visibilitychange', ao);
  }, [carregar]);

  const somar = async (ml) => {
    if (ocupado) return;
    setOcupado(true);
    vibrar(ml > 0 ? 10 : 6);
    const antes = dia;
    const novoMl = Math.max(0, (dia?.ml || 0) + ml);
    setDia((d) => ({ ...(d || {}), ml: novoMl, meta }));
    const r = await api.somarAgua(ml, dateKey());
    setOcupado(false);
    if (r.error) { setDia(antes); showToast(r.message, 'ti-alert-triangle'); return; }
    setDia(r.data);
    setUltimo(ml > 0 ? ml : null);
    if (ml > 0 && antes?.ml < meta && r.data.ml >= meta) { vibrar([20, 40, 20]); showToast('Meta de água batida! 💧', 'ti-droplet'); }
  };

  const ml = dia?.ml || 0;
  const pct = Math.min(100, Math.round((ml / meta) * 100));

  return (
    <section className="agua-card" aria-label="Água de hoje">
      <div className="agua-topo">
        <div className="agua-copo" role="img" aria-label={`${pct}% da meta de água`}><span style={{ height: `${pct}%` }} /></div>
        <div className="agua-txt">
          <h3>Água de hoje</h3>
          <p><strong>{fmtL(ml)} L</strong> de {fmtL(meta)} L {pct >= 100 && <span className="agua-feita"><i className="ti ti-check" /> meta batida</span>}</p>
        </div>
        <span className="agua-pct num">{pct}%</span>
      </div>
      <div className="agua-barra" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
      {falhou && !dia && (
        <button className="agua-lembrete" onClick={carregar}>
          <i className="ti ti-wifi-off" /> Não foi possível carregar. Toque para tentar de novo
        </button>
      )}
      <div className="agua-acoes">
        <button onClick={() => somar(250)} disabled={!dia || ocupado}><i className="ti ti-cup" /> Copo 250 ml</button>
        <button onClick={() => somar(500)} disabled={!dia || ocupado}><i className="ti ti-bottle" /> Garrafa 500 ml</button>
        <button className="desfazer" onClick={() => somar(-(ultimo || 250))} disabled={!dia || ocupado || ml === 0} aria-label="Desfazer o último registro">
          <i className="ti ti-arrow-back-up" />
        </button>
      </div>
      {!user?.notif?.agua?.ativo && (
        <button className="agua-lembrete" onClick={() => setPage('configuracoes')}>
          <i className="ti ti-bell-ringing" /> Ativar lembrete para beber água
        </button>
      )}
    </section>
  );
}
