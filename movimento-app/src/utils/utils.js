// =============================================
//  UTILS — Funções auxiliares
// =============================================

export function animateHome() {
  setTimeout(() => {
    const hp = document.getElementById('hp1');
    if (hp) hp.style.width = '62%';

    const ring = document.getElementById('ring1');
    if (ring) ring.style.strokeDashoffset = String(220 - 220 * 0.8);
  }, 350);
}

export function animateMetas() {
  setTimeout(() => {
    const fill = document.getElementById('pg-fill');
    if (fill) fill.style.width = '68%';

    document.querySelectorAll('.mf1').forEach(e => (e.style.width = '80%'));
    document.querySelectorAll('.mf2').forEach(e => (e.style.width = '66%'));
    document.querySelectorAll('.mf3').forEach(e => (e.style.width = '67%'));
    document.querySelectorAll('.mf4').forEach(e => (e.style.width = '42%'));
  }, 250);
}

export function highlightMuscle(musculo, cor) {
  const mapaIds = {
    torso: 'bm-torso',
    larm:  'bm-larm',
    rarm:  'bm-rarm',
    lleg:  'bm-lleg',
    rleg:  'bm-rleg',
    core:  'bm-core',
  };

  Object.values(mapaIds).forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.setAttribute('fill', '#1a1a1a');
      el.setAttribute('stroke', '#2a2a2a');
    }
  });

  const id = mapaIds[musculo];
  const el = document.getElementById(id);
  if (el) {
    el.setAttribute('fill', cor + '28');
    el.setAttribute('stroke', cor);
    el.style.filter = `drop-shadow(0 0 6px ${cor}60)`;
  }
}

export function showToast(msg, icon = 'ti-check') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.innerHTML = `<i class="ti ${icon}"></i>${msg}`;
  t.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

export function goPage(nome, navBtn = null) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.bn-item').forEach(b => b.classList.remove('active'));

  const pg = document.getElementById('pg-' + nome);
  if (pg) pg.classList.add('active');

  if (navBtn) {
    navBtn.classList.add('active');
  } else {
    const idx = { home: 0, exercicios: 1, metas: 2, perfil: 3 }[nome];
    if (idx !== undefined) {
      const btns = document.querySelectorAll('.bn-item');
      if (btns[idx]) btns[idx].classList.add('active');
    }
  }

  if (nome === 'metas')      animateMetas();
  if (nome === 'exercicios') {
    window._renderChips?.();
    window._renderEx?.();
  }
}

export function openWA(numero, mensagem = '') {
  const msg = encodeURIComponent(mensagem);
  const url = `https://wa.me/${numero}${msg ? '?text=' + msg : ''}`;
  window.open(url, '_blank');
}
