import React from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function Toast() {
  const { toast, fecharToast } = useApp();
  return (
    <div className={`toast ${toast ? 'show' : ''} ${toast?.acao ? 'com-acao' : ''}`} key={toast?.key} role="status" aria-live="polite">
      {toast && (
        <>
          <i className={`ti ${toast.icon}`} />
          <span>{toast.msg}</span>
          {toast.acao && (
            <button className="toast-acao" onClick={() => { toast.acao.onClick(); fecharToast(); }}>{toast.acao.rotulo}</button>
          )}
        </>
      )}
    </div>
  );
}
