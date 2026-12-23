import React from 'react';
import { useAdmin } from '../context.jsx';

export default function Toast() {
  const { toast } = useAdmin();
  return (
    <div className={`toast ${toast ? 'show' : ''} ${toast?.tipo || ''}`} role="status" aria-live="polite" key={toast?.key}>
      {toast && <><i className={`ti ${toast.tipo === 'erro' ? 'ti-alert-circle' : 'ti-check'}`} /><span>{toast.msg}</span></>}
    </div>
  );
}
