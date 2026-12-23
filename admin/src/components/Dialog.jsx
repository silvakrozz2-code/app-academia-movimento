import React, { useEffect, useId, useRef } from 'react';

// Diálogo nativo (<dialog>): foco preso, Esc fecha, fica acima de tudo.
export default function Dialog({ open, onClose, title, children, wide = false, footer }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`dialog ${wide ? 'wide' : ''}`}
      aria-labelledby={titleId}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open && (
        <div className="dialog-inner">
          <header className="dialog-head">
            <h2 id={titleId}>{title}</h2>
            <button className="icon-btn" onClick={onClose} aria-label="Fechar"><i className="ti ti-x" /></button>
          </header>
          <div className="dialog-body">{children}</div>
          {footer && <footer className="dialog-foot">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

// Confirmação curta; ação destrutiva em vermelho.
export function Confirm({ open, title, children, confirmLabel = 'Confirmar', onConfirm, onClose, danger = false }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={<>
        <button className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className={`btn ${danger ? 'danger' : 'primary'}`} onClick={onConfirm}>{confirmLabel}</button>
      </>}
    >
      {children}
    </Dialog>
  );
}
