import React, { useEffect, useId, useRef } from 'react';
import { inertProps, useEscape } from '../hooks/useDialog.js';
import { vibrar } from '../utils/haptics.js';

// Projeção de momento do iOS: para onde o gesto "iria" se continuasse desacelerando.
const projetar = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);
// Resistência progressiva além do limite (rubber-band).
const elastico = (x, dim, c = 0.55) => (x * dim * c) / (dim + c * Math.abs(x));

function useArrastarParaFechar(sheetRef, scrimRef, onClose) {
  const g = useRef(null);

  const onPointerDown = (e) => {
    if (window.matchMedia('(min-width: 900px)').matches) return; // no desktop é um diálogo central
    if (e.button !== 0 || e.target.closest('button, a, input')) return;
    const el = sheetRef.current;
    g.current = { id: e.pointerId, y0: e.clientY, h: el.offsetHeight, hist: [{ y: e.clientY, t: e.timeStamp }], ativo: false };
  };

  const onPointerMove = (e) => {
    const s = g.current;
    if (!s || e.pointerId !== s.id) return;
    const dy = e.clientY - s.y0;
    if (!s.ativo) {
      if (Math.abs(dy) < 8) return; // limiar antes de assumir o gesto
      s.ativo = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      sheetRef.current.style.transition = 'none';
      if (scrimRef.current) scrimRef.current.style.transition = 'none';
    }
    const y = dy < 0 ? elastico(dy, s.h) : dy;
    sheetRef.current.style.transform = `translate(-50%, ${y}px)`;
    if (scrimRef.current) scrimRef.current.style.opacity = String(Math.max(0, 1 - y / s.h));
    s.hist.push({ y: e.clientY, t: e.timeStamp });
    if (s.hist.length > 6) s.hist.shift();
  };

  const onPointerUp = (e) => {
    const s = g.current;
    g.current = null;
    if (!s || !s.ativo) return;
    const a = s.hist[0];
    const b = s.hist[s.hist.length - 1];
    const v = b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0; // px/s
    const dy = e.clientY - s.y0;
    const fecha = dy + projetar(v) > s.h * 0.45;
    // Solta o estilo inline: a transição CSS parte da posição atual (interrompível).
    sheetRef.current.style.transition = '';
    sheetRef.current.style.transform = '';
    if (scrimRef.current) { scrimRef.current.style.transition = ''; scrimRef.current.style.opacity = ''; }
    if (fecha) { vibrar(8); onClose(); }
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}

// Botão "Voltar" (Android, navegador) fecha a janela em vez de trocar de página por baixo dela.
// Ao abrir, a janela ocupa um passo no histórico (mesmo endereço); "Voltar" consome esse passo.
// Fechou pelo X/fundo/arraste: devolve o passo — mas só se ele ainda for o atual, para não
// desfazer uma troca de página feita de dentro da janela.
function useVoltarFecha(open, onClose, id) {
  const fechar = useRef(onClose);
  fechar.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    window.history.pushState({ ...(window.history.state || {}), mvSheet: id }, '');
    let aberto = true;
    const onPop = () => {
      // Voltou para um passo que não é o desta janela (ou uma janela de baixo): fecha esta.
      if (aberto && window.history.state?.mvSheet !== id) { aberto = false; fechar.current?.(); }
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (aberto && window.history.state?.mvSheet === id) window.history.back();
    };
  }, [open, id]);
}

export default function BottomSheet({ open, onClose, title, subtitle, children, wide = false }) {
  const titleId = useId();
  const sheetRef = useRef(null);
  const scrimRef = useRef(null);
  useEscape(open, onClose);
  useVoltarFecha(open, onClose, titleId);
  const drag = useArrastarParaFechar(sheetRef, scrimRef, onClose);

  return (
    <>
      <div ref={scrimRef} className={`scrim ${open ? 'show' : ''}`} onClick={onClose} aria-hidden="true" />
      <div
        ref={sheetRef}
        className={`modal-sheet ${wide ? 'wide' : ''} ${open ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        {...inertProps(open)}
      >
        <div className="sheet-grab" {...drag}>
          <div className="modal-handle" />
          <div className="modal-head">
            <div>
              <h2 id={titleId}>{title}</h2>
              {subtitle && <p className="modal-sub">{subtitle}</p>}
            </div>
            <button className="icon-btn close" onClick={onClose} aria-label="Fechar">
              <i className="ti ti-x" />
            </button>
          </div>
        </div>
        {children}
      </div>
    </>
  );
}
