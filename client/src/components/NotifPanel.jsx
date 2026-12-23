import React from 'react';
import { useApp } from '../context/AppContext.jsx';
import { inertProps, useEscape } from '../hooks/useDialog.js';

export default function NotifPanel() {
  const { notifPanelOpen, setNotifPanelOpen, notificacoes, marcarTodasNotifsLidas } = useApp();

  const fechar = () => setNotifPanelOpen(false);
  useEscape(notifPanelOpen, fechar);

  return (
    <>
      <div
        className={`scrim ${notifPanelOpen ? 'show' : ''}`}
        onClick={fechar}
        aria-hidden="true"
      />
      <aside
        className={`notif-panel ${notifPanelOpen ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Notificações"
        {...inertProps(notifPanelOpen)}
      >
        <div className="notif-panel-head">
          <h3>Notificações</h3>
          <button className="icon-btn" onClick={() => setNotifPanelOpen(false)} aria-label="Fechar">
            <i className="ti ti-x" />
          </button>
        </div>
        <div className="notif-list">
          {notificacoes.length === 0 && (
            <div className="notif-empty">
              <i className="ti ti-bell-off" />
              <p>Nenhuma notificação por aqui.</p>
            </div>
          )}
          {notificacoes.map((n, i) => (
            <div key={n.id || i} className={`notif-item ${n.read ? '' : 'unread'}`}>
              <div className="notif-item-icon"><i className={`ti ${n.icon || 'ti-bell'}`} /></div>
              <div className="notif-item-main">
                <strong>{n.titulo}</strong>
                <p>{n.sub}</p>
              </div>
              <span className="notif-time">{n.time}</span>
            </div>
          ))}
        </div>
        {notificacoes.some(n => !n.read) && (
          <button className="btn-ghost notif-read-all" onClick={marcarTodasNotifsLidas}>
            Marcar todas como lidas
          </button>
        )}
      </aside>
    </>
  );
}
