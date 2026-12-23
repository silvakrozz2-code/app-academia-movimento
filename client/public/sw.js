// =============================================
//  SERVICE WORKER — Movimento
// =============================================
// Estratégia:
// - /api/*:           nunca interceptado (dado sempre fresco, e o app trata o offline)
// - /videos/*:        nunca interceptado (o navegador usa Range requests; respostas 206 não podem ir pro cache)
// - Externos:         só fontes/ícones das CDNs (login do Google passa direto)
// - /__/auth/*:       nunca interceptado (login do Google pelo nosso domínio)
// - /admin/*:         nunca interceptado (o painel é outro app, sem modo offline)
// - /models, /ort, /nutricao: modelo de IA (~85 MB) — a própria biblioteca guarda em cache
// - Navegação (HTML): rede primeiro, cache como reserva — assim um deploy novo aparece na hora
// - Assets (JS/CSS/fontes/ícones): cache primeiro (os nomes têm hash, então nunca ficam velhos)

const CACHE_VERSION = 'movimento-v9';
const APP_SHELL = ['/', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function guardar(request, response) {
  // Só guarda respostas completas e válidas (200 normal ou CORS), nunca erro/206/opaca.
  if (response && response.status === 200 && (response.type === 'basic' || response.type === 'cors')) {
    const copia = response.clone();
    caches.open(CACHE_VERSION).then((cache) => cache.put(request, copia)).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Externos: só guardamos fontes e ícones das CDNs. O resto (login do Google/Firebase,
  // imagens do Open Food Facts...) passa direto, sem o service worker no meio.
  const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];
  if (url.origin !== self.location.origin && !CDN.includes(url.hostname)) return;
  if (url.origin === self.location.origin &&
      (url.pathname.startsWith('/api') || url.pathname.startsWith('/__/') || url.pathname.startsWith('/videos/') || url.pathname.startsWith('/admin') ||
       url.pathname.startsWith('/models/') || url.pathname.startsWith('/nutricao/') || url.pathname.startsWith('/ort/'))) {
    return; // deixa o navegador resolver
  }

  // Navegação: rede primeiro, mas sem deixar o aluno esperando. Com internet boa, a versão
  // nova aparece na hora; com internet lenta, em 1,5 s abre a cópia guardada (e a rede
  // continua por trás, atualizando a cópia para a próxima abertura).
  if (request.mode === 'navigate') {
    const rede = fetch(request).then((res) => guardar(new Request('/'), res));
    event.waitUntil(rede.catch(() => {}));
    event.respondWith((async () => {
      const copia = await caches.match('/');
      if (!copia) return rede;
      const limite = new Promise((ok) => { setTimeout(() => ok(null), 1500); });
      const r = await Promise.race([rede.catch(() => null), limite]);
      return r || copia;
    })());
    return;
  }

  // Assets: cache primeiro.
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((res) => guardar(request, res)))
  );
});

// ─── Notificações push ("Beba água" e outras) ───
// O servidor manda { titulo, corpo, url, tag }. Mostramos com o ícone do app.
self.addEventListener('push', (event) => {
  let dados = {};
  try { dados = event.data ? event.data.json() : {}; } catch { dados = { corpo: event.data && event.data.text() }; }
  const titulo = dados.titulo || 'Movimento';
  event.waitUntil(self.registration.showNotification(titulo, {
    body: dados.corpo || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: dados.tag || 'movimento',
    renotify: true,
    data: { url: typeof dados.url === 'string' && dados.url.startsWith('/') ? dados.url : '/' },
  }));
});

// Tocar na notificação: foca o app aberto (indo para a tela certa) ou abre um novo.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const destino = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of janelas) {
      if (new URL(c.url).origin === self.location.origin) {
        await c.focus();
        return c.navigate ? c.navigate(destino) : undefined;
      }
    }
    return self.clients.openWindow(destino);
  })());
});
