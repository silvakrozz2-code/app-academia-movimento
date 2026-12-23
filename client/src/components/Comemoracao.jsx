import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import Emoji from './Emoji.jsx';
import { vibrar } from '../utils/haptics.js';

// Momento raro (1×/dia): treino concluído. Único lugar do app com movimento "de festa".
export default function Comemoracao({ dados, onFechar }) {
  useEffect(() => {
    if (!dados) return undefined;
    vibrar([30, 50, 30, 50, 60]);
    const t = setTimeout(onFechar, 4200);
    const esc = (e) => { if (e.key === 'Escape') onFechar(); };
    document.addEventListener('keydown', esc);
    return () => { clearTimeout(t); document.removeEventListener('keydown', esc); };
  }, [dados, onFechar]);

  if (!dados) return null;
  return createPortal(
    <div className="festa" role="alertdialog" aria-modal="true" aria-label={dados.titulo} onClick={onFechar}>
      <div className="festa-card" onClick={(e) => e.stopPropagation()}>
        <div className="festa-emojis" aria-hidden="true">
          <Emoji nome="festa" tamanho={44} className="festa-lado esq" />
          <Emoji nome="trofeu" tamanho={112} className="festa-trofeu" />
          <Emoji nome="brilho" tamanho={44} className="festa-lado dir" />
        </div>
        <h2>{dados.titulo}</h2>
        {dados.sub && <p>{dados.sub}</p>}
        {dados.sequencia > 1 && (
          <span className="festa-seq"><Emoji nome="fogo" tamanho={22} /> {dados.sequencia} dias seguidos</span>
        )}
        <button className="btn-primary btn-block" onClick={onFechar} autoFocus>Mandou bem!</button>
      </div>
    </div>,
    document.body,
  );
}
