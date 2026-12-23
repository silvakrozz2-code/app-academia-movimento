import React, { useEffect, useRef, useState } from 'react';
import Emoji from '../components/Emoji.jsx';
import { createPortal } from 'react-dom';
import Glyph from '../components/Glyph.jsx';
import { useApp } from '../context/AppContext.jsx';
import { vibrar } from '../utils/haptics.js';

const TIPOS = [
  { id: 'corrida', nome: 'Corrida ao ar livre', emoji: 'corrida', met: 9.8 },
  { id: 'caminhada', nome: 'Caminhada', emoji: 'caminhada', met: 3.8 },
  { id: 'bike', nome: 'Bicicleta', emoji: 'bike', met: 7.5 },
  { id: 'forca', nome: 'Musculação', emoji: 'musculacao', met: 5 },
  { id: 'hiit', nome: 'HIIT', emoji: 'fogo', met: 8 },
  { id: 'yoga', nome: 'Yoga', emoji: 'yoga', met: 2.5 },
];
const PESO_KG = 70; // estimativa; sem sensores, kcal = MET × peso × horas
const fmt = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');

function Live({ tipo, onEnd }) {
  const [seg, setSeg] = useState(0);
  const [pausado, setPausado] = useState(false);
  const ref = useRef();
  // Mantém a tela acesa durante o treino (quando o navegador suporta).
  useEffect(() => {
    let lock;
    navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    return () => { lock?.release?.().catch(() => {}); };
  }, []);
  useEffect(() => {
    if (pausado) return undefined;
    ref.current = setInterval(() => setSeg((s) => s + 1), 1000);
    return () => clearInterval(ref.current);
  }, [pausado]);
  const kcal = Math.round(tipo.met * PESO_KG * (seg / 3600));
  return (
    <div className="live" role="dialog" aria-modal="true" aria-label={`Treino: ${tipo.nome}`}>
      <h2 className="live-title"><Emoji nome={tipo.emoji} tamanho={30} /> {tipo.nome}</h2>
      <div className={`live-clock ${pausado ? 'paused' : ''}`}><span>{fmt(seg)}</span></div>
      <div className="live-metric"><strong>{kcal}</strong><small>KCAL ESTIMADAS</small></div>
      <div className="live-metric"><strong>{Math.floor(seg / 60)}</strong><small>MINUTOS</small></div>
      <div className="live-bar">
        <span className="live-time">{pausado ? 'PAUSADO' : 'EM ANDAMENTO'}</span>
        <button className="live-btn" onClick={() => setPausado((p) => !p)} aria-label={pausado ? 'Continuar' : 'Pausar'}>
          <Glyph name={pausado ? 'play' : 'pause'} size={28} />
        </button>
        <button className="live-btn stop" onClick={() => onEnd(seg, kcal)} aria-label="Finalizar">
          <Glyph name="stop" size={26} />
        </button>
      </div>
    </div>
  );
}

export default function Workout() {
  const { registrarSessao, sessoes, showToast } = useApp();
  const [ativo, setAtivo] = useState(null);
  const [resumo, setResumo] = useState(null);
  const fim = (seg, kcal) => {
    setAtivo(null);
    vibrar([30, 40, 30]);
    if (seg >= 60) { registrarSessao(ativo.nome, seg, kcal); setResumo({ nome: ativo.nome, min: Math.floor(seg / 60), kcal }); }
    else showToast('Treino muito curto — não foi salvo.', 'ti-info-circle');
  };
  return (
    <div className="page-content">
      <div className="workout-list">
        {TIPOS.map((t) => (
          <div className="workout-card" key={t.id}>
            <span className="workout-ico"><Emoji nome={t.emoji} tamanho={34} /></span>
            <strong>{t.nome}</strong>
            <button className="workout-play" onClick={() => { vibrar(); setAtivo(t); }} aria-label={`Iniciar ${t.nome}`}>
              <Glyph name="play" size={22} />
            </button>
          </div>
        ))}
      </div>
      {sessoes.length > 0 && (
        <>
          <h3 className="workout-h">Histórico recente</h3>
          <div className="workout-list">
            {[...sessoes].reverse().slice(0, 5).map((x, i) => (
              <div className="workout-card hist" key={i}>
                <strong>{x.t}</strong>
                <span>{x.d.slice(8)}/{x.d.slice(5, 7)} · {Math.floor(x.s / 60)} min · {x.k} kcal</span>
              </div>
            ))}
          </div>
        </>
      )}
      {resumo && createPortal(
        <div className="live done" role="dialog" aria-modal="true" aria-label="Treino concluído">
          <Emoji nome="trofeu" tamanho={96} className="done-logo" />
          <h2>TREINO CONCLUÍDO</h2>
          <p>{resumo.nome}</p>
          <div className="done-stats">
            <div><strong>{resumo.min}</strong><small>MIN</small></div>
            <div><strong>{resumo.kcal}</strong><small>KCAL</small></div>
          </div>
          <button className="btn-primary btn-block" onClick={() => setResumo(null)}>Fechar</button>
        </div>,
        document.body,
      )}
      {ativo && createPortal(<Live tipo={ativo} onEnd={fim} />, document.body)}
    </div>
  );
}
