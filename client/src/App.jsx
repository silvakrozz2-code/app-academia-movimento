import React, { Suspense, lazy, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import Toast from './components/Toast.jsx';
import VLibras from './components/VLibras.jsx';
import TopBar from './components/TopBar.jsx';
import BottomNav from './components/BottomNav.jsx';
import NotifPanel from './components/NotifPanel.jsx';
import TreinoModal from './components/TreinoModal.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import logo from './assets/logo-skull.png';

// Abertura rápida: só o Início vem no pacote principal. As outras abas são baixadas logo
// depois que o app aparece (em segundo plano), então trocar de aba continua instantâneo.
const CARREGAR = {
  exercicios: () => import('./pages/Treinos.jsx'),
  workout: () => import('./pages/Workout.jsx'),
  metas: () => import('./pages/Metas.jsx'),
  perfil: () => import('./pages/Perfil.jsx'),
  calorias: () => import('./pages/Calorias.jsx'),
  configuracoes: () => import('./pages/Configuracoes.jsx'),
};
const PAGES = {
  home: Home,
  ...Object.fromEntries(Object.entries(CARREGAR).map(([k, f]) => [k, lazy(f)])),
};

function preCarregarAbas() {
  const todas = () => Object.values(CARREGAR).forEach((f) => f().catch(() => {}));
  if ('requestIdleCallback' in window) window.requestIdleCallback(todas, { timeout: 3000 });
  else setTimeout(todas, 1200);
}

function Shell() {
  const { booting, authed, page } = useApp();

  useEffect(() => { if (authed) preCarregarAbas(); }, [authed]);

  if (booting) {
    return (
      <div className="boot-screen">
        <img className="boot-logo" src={logo} alt="Movimento" width="72" height="82" />
      </div>
    );
  }

  if (!authed) {
    return (
      <>
        <Toast />
        <Login />
      </>
    );
  }

  const Page = PAGES[page] || Home;

  return (
    <div className="app-shell">
      <Toast />
      <BottomNav />
      <div className="app-content-col">
        <TopBar />
        <main className="app-main">
          <Suspense fallback={<div className="page-carregando" aria-busy="true" />}>
            <Page />
          </Suspense>
        </main>
      </div>
      <NotifPanel />
      <TreinoModal />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <VLibras />
      <Shell />
    </AppProvider>
  );
}
