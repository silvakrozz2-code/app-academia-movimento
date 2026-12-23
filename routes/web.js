// =============================================
//  ROUTES / WEB — Rotas de Páginas
// =============================================

const router = require('express').Router();
const path = require('path');
const fs = require('fs');

const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');
const CLIENT_INDEX = path.join(CLIENT_DIST, 'index.html');

function hasClientBuild() {
  return fs.existsSync(CLIENT_INDEX);
}

// Página exibida quando o front-end React ainda não foi buildado / não está rodando em dev
const SETUP_HELP_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Movimento — configuração pendente</title>
  <style>
    body { background:#0a0a0a; color:#eee; font-family: system-ui, sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:24px; }
    .box { max-width: 560px; background:#141414; border:1px solid #262626; border-radius:14px; padding:32px; }
    h1 { color:#e8001d; font-size:22px; margin:0 0 12px; }
    code { background:#1f1f1f; padding:2px 6px; border-radius:4px; color:#f5c518; }
    pre { background:#1f1f1f; padding:14px; border-radius:8px; overflow-x:auto; }
    p { line-height:1.6; color:#ccc; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Front-end React ainda não foi buildado</h1>
    <p>O back-end está rodando normalmente, mas não encontrei <code>client/dist/index.html</code>.</p>
    <p><strong>Opção 1 — Produção (um servidor só, esta porta 3000):</strong></p>
    <pre>cd client
npm install
npm run build</pre>
    <p>Depois recarregue esta página.</p>
    <p><strong>Opção 2 — Desenvolvimento (com hot-reload, porta 5173):</strong></p>
    <pre>cd client
npm install
npm run dev</pre>
    <p>E acesse <code>http://localhost:5173</code> em vez desta porta.</p>
  </div>
</body>
</html>`;

// Rota principal — serve o app React (build) se existir
router.get('/', (req, res) => {
  if (hasClientBuild()) {
    return res.sendFile(CLIENT_INDEX);
  }
  return res.status(200).send(SETUP_HELP_HTML);
});

// Health check
router.get('/health', (req, res) => {
  // Só o necessário para saber se está no ar: versão e tempo ligado ajudariam um atacante
  // a mirar falhas de uma versão específica.
  res.json({ status: 'online', timestamp: new Date().toISOString() });
});

// API Status
router.get('/api/status', (req, res) => {
  res.json({
    api: 'online',
    version: 'v1',
    environment: process.env.NODE_ENV || 'development',
  });
});

module.exports = router;
