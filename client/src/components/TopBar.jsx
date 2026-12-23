import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import logo from '../assets/logo-skull.png';
import Avatar from './Avatar.jsx';

const TITLES = {
  home: 'Início',
  exercicios: 'Ficha',
  calorias: 'Calorias',
  workout: 'Workout',
  metas: 'Metas',
  perfil: 'Perfil',
  configuracoes: 'Configurações',
};

export default function TopBar() {
  const { page, user, naoLidas, setNotifPanelOpen, demoMode, refreshAll, setPage } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };

  return (
    <header className="topbar">
      <div className="topbar-brand topbar-info">
        <img className="topbar-logo" src={logo} alt="Movimento" width="26" height="30" />
        <h1>{TITLES[page] || TITLES.home} {demoMode && <em className="demo-pill">DEMO</em>}</h1>
      </div>
      <div className="topbar-actions">
        <button className="icon-btn" onClick={handleRefresh} aria-label="Atualizar dados">
          <i className={`ti ti-refresh ${refreshing ? 'spin' : ''}`} />
        </button>
        <button className="icon-btn" onClick={() => setNotifPanelOpen(true)} aria-label={`Notificações${naoLidas ? `, ${naoLidas} não lidas` : ''}`}>
          <i className="ti ti-bell" />
          {naoLidas > 0 && user?.notif?.avisos !== false && <span className="badge-dot">{naoLidas}</span>}
        </button>
        <button className="avatar-chip" onClick={() => setPage('perfil')} aria-label="Abrir perfil"><Avatar user={user} /></button>
      </div>
    </header>
  );
}
