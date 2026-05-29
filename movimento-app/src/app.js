// =============================================
//  APP.JS — Lógica principal
// =============================================

import { exerciciosData, gruposExercicios, treinoPersonal, notificacoesData, usuarioData } from './data/dados.js';
import { animateHome, animateMetas, highlightMuscle, goPage, showToast, openWA } from './utils/utils.js';

let activeGroup = 'todos';

// -----------------------------------------------
//  CHIPS DE FILTRO
// -----------------------------------------------
function renderChips() {
  const container = document.getElementById('ex-chips');
  if (!container) return;

  container.innerHTML = gruposExercicios
    .map(g => {
      const isActive = g === activeGroup;
      return `<button
        class="chip-btn${isActive ? ' active' : ''}"
        onclick="app.filterEx(this,'${g}')"
      >${g.charAt(0).toUpperCase() + g.slice(1)}</button>`;
    })
    .join('');
}

// -----------------------------------------------
//  GRID DE EXERCÍCIOS
// -----------------------------------------------
function renderEx() {
  const list =
    activeGroup === 'todos'
      ? exerciciosData
      : exerciciosData.filter(e => e.group === activeGroup);

  const grid = document.getElementById('ex-grid');
  if (!grid) return;

  grid.innerHTML = list
    .map(e => `
      <div class="ex-card">
        <div class="ex-thumb" style="background:${e.bg}">
          <div class="ex-emoji-bg">${e.emoji}</div>
          <div class="ex-emoji-fg">${e.emoji}</div>
          <div class="ex-play"><i class="ti ti-player-play"></i></div>
        </div>
        <div class="ex-body">
          <div class="ex-name">${e.name}</div>
          <div class="ex-meta">
            <span class="ex-sets">${e.sets}</span>
            <span class="ex-diff ${e.dc}">${e.diff}</span>
          </div>
        </div>
      </div>`)
    .join('');
}

function filterEx(el, group) {
  activeGroup = group;
  renderChips();
  renderEx();
}

// -----------------------------------------------
//  NOTIFICAÇÕES
// -----------------------------------------------
function renderNotifs() {
  const list = document.getElementById('notif-list');
  if (!list) return;
  list.innerHTML = notificacoesData
    .map(n => `
      <div class="notif-item">
        <div class="notif-dot-indicator${n.read ? ' read' : ''}"></div>
        <div class="notif-item-info">
          <div class="notif-item-title">${n.titulo}</div>
          <div class="notif-item-sub">${n.sub}</div>
        </div>
        <div class="notif-item-time">${n.time}</div>
      </div>`)
    .join('');
}

function toggleNotifPanel() {
  const panel = document.getElementById('notif-panel');
  if (!panel) return;
  panel.classList.toggle('open');
  if (panel.classList.contains('open')) {
    renderNotifs();
    // click outside to close
    setTimeout(() => {
      document.addEventListener('click', closeNotifOnOutside, { once: true });
    }, 100);
  }
}

function closeNotifOnOutside(e) {
  const panel = document.getElementById('notif-panel');
  if (panel && !panel.contains(e.target)) {
    panel.classList.remove('open');
  }
}

// -----------------------------------------------
//  MODAL TREINO DO PERSONAL
// -----------------------------------------------
function openTreinoModal() {
  const modal = document.getElementById('treino-modal');
  if (!modal) return;

  const exHtml = treinoPersonal.exercicios
    .map((ex, i) => `
      <div class="treino-ex-item">
        <div class="treino-ex-num">${String(i + 1).padStart(2, '0')}</div>
        <div class="treino-ex-info">
          <div class="treino-ex-name">${ex.nome}</div>
          <div class="treino-ex-detail">${ex.detalhe}</div>
        </div>
        <div class="treino-ex-badge">${ex.badge}</div>
      </div>`)
    .join('');

  document.getElementById('modal-treino-content').innerHTML = `
    <div class="modal-drag"></div>
    <div class="modal-content">
      <div class="modal-title">${treinoPersonal.titulo}</div>
      <div class="modal-sub">${treinoPersonal.subtitulo}</div>
      <div class="treino-exercise-list">${exHtml}</div>
      <div class="modal-note">
        <div class="modal-note-head">
          <i class="ti ti-message-circle"></i> Observação do Prof. Marcus
        </div>
        <div class="modal-note-text">${treinoPersonal.nota}</div>
      </div>
      <button class="btn-red" style="width:100%;margin-top:16px;justify-content:center;padding:14px"
        onclick="app.startTreino()">
        <i class="ti ti-player-play"></i> INICIAR TREINO
      </button>
      <button class="btn-ghost" style="width:100%;margin-top:8px;text-align:center"
        onclick="app.closeTreinoModal()">Fechar</button>
    </div>`;

  modal.classList.add('open');
}

function closeTreinoModal() {
  document.getElementById('treino-modal')?.classList.remove('open');
}

function startTreino() {
  closeTreinoModal();
  showToast('Treino iniciado! 💪 Bora!', 'ti-flame');
}

// -----------------------------------------------
//  LOGIN / LOGOUT
// -----------------------------------------------
function doLogin() {
  document.getElementById('login').style.display = 'none';
  const main = document.getElementById('main');
  main.style.display = 'flex';

  renderChips();
  renderEx();
  animateHome();
}

function doLogout() {
  document.getElementById('main').style.display = 'none';
  const login = document.getElementById('login');
  login.style.display = 'flex';
}

// -----------------------------------------------
//  WHATSAPP
// -----------------------------------------------
function chamarPersonal() {
  openWA(usuarioData.personalTel, `Olá Prof. Marcus! Tenho uma dúvida sobre o meu treino de hoje.`);
}

function chamarAcademia() {
  openWA(usuarioData.academiaWA, `Olá! Sou aluno(a) da academia Movimento e preciso de ajuda.`);
}

// -----------------------------------------------
//  GLOBAL EXPOSURE
// -----------------------------------------------
const app = {
  doLogin, doLogout, filterEx, goPage,
  highlightMuscle, openTreinoModal, closeTreinoModal,
  startTreino, chamarPersonal, chamarAcademia,
  toggleNotifPanel, showToast,
};

window.doLogin         = doLogin;
window.doLogout        = doLogout;
window.goPage          = (nome, el) => goPage(nome, el);
window.highlightMuscle = highlightMuscle;
window.app             = app;

window._renderChips = renderChips;
window._renderEx    = renderEx;
