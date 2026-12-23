import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import './styles/index.css';
// Escuta o convite de instalação do navegador desde o 1º instante (Android/computador).
import './utils/instalar.js';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);

// PWA — registra o service worker apenas em produção (build), para permitir
// que o app abra offline (tela de login/últimos dados em cache).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      // App instalado fica aberto na memória: procura versão nova sempre que volta à tela.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    }).catch((err) => {
      console.warn('Falha ao registrar service worker:', err);
    });
  });

  // Versão nova assumiu: recarrega uma vez, exceto durante um treino cronometrado.
  const tinhaVersao = !!navigator.serviceWorker.controller;
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!tinhaVersao || recarregou || document.querySelector('.live')) return;
    recarregou = true;
    window.location.reload();
  });
}
