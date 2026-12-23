// =============================================
//  APP.JS — Configuração do Express
// =============================================

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');

const routes = require('./routes/index');
const errorHandler = require('./middleware/errorHandler');

// CSRF não se aplica: a sessão é um JWT enviado no cabeçalho Authorization (sem cookies),
// então outro site não consegue fazer requisições autenticadas em nome do aluno.
const app = express(); // nosemgrep: javascript.express.security.audit.express-check-csurf-middleware-usage.express-check-csurf-middleware-usage

// Na Vercel há um proxy na frente: sem isso, todos os alunos teriam o mesmo IP e o
// limitador de tentativas bloquearia todo mundo junto.
if (process.env.VERCEL) app.set('trust proxy', 1);

const USA_HTTPS = String(process.env.APP_URL || '').startsWith('https://');
const FIREBASE_AUTH_DOMAIN = process.env.FIREBASE_AUTH_DOMAIN || 'academiamovimento-475dd.firebaseapp.com';

const CLIENT_DIST = path.join(__dirname, 'client', 'dist');
const CLIENT_INDEX = path.join(CLIENT_DIST, 'index.html');
const hasClientBuild = () => fs.existsSync(CLIENT_INDEX);

// Painel do professor/dono (projeto separado em admin/, build em admin/dist)
const ADMIN_DIST = path.join(__dirname, 'admin', 'dist');
const ADMIN_INDEX = path.join(ADMIN_DIST, 'index.html');
const hasAdminBuild = () => fs.existsSync(ADMIN_INDEX);

// ─── Segurança: cabeçalhos HTTP (helmet) ───
// CSP customizado para liberar as fontes/ícones carregados via CDN pelo front-end React.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      // 'wasm-unsafe-eval': o modelo de reconhecimento de alimentos roda em WebAssembly no celular.
      // jsDelivr: motor WebAssembly do contador de calorias (onnxruntime-web)
      scriptSrc: ["'self'", "'wasm-unsafe-eval'", 'https://apis.google.com', 'https://cdn.jsdelivr.net', 'https://vlibras.gov.br'],
      // Janela de login com Google (Firebase Authentication)
      // 'self': o login do Google passa pelo nosso domínio (/__/auth → firebaseapp.com).
      frameSrc: ["'self'", `https://${FIREBASE_AUTH_DOMAIN}`, 'https://accounts.google.com', 'https://vlibras.gov.br'],
      workerSrc: ["'self'", 'blob:'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net', 'https://vlibras.gov.br'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https://images.openfoodfacts.org', 'https://vlibras.gov.br', 'https://cdn.jsdelivr.net'],
      mediaSrc: ["'self'"],
      // O service worker do app do aluno busca (e guarda em cache) fontes e ícones das CDNs.
      connectSrc: ["'self'", 'https://fonts.googleapis.com', 'https://fonts.gstatic.com', 'https://cdn.jsdelivr.net',
        'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://www.googleapis.com',
        // Modelo de reconhecimento de alimentos (Hugging Face e a CDN dele)
        'https://huggingface.co', 'https://*.huggingface.co', 'https://*.hf.co',
        // Mapa das unidades (OpenFreeMap: estilo, blocos vetoriais, fontes e ícones)
        'https://tiles.openfreemap.org',
        // Tradutor de Libras (VLibras, Governo Federal)
        'https://vlibras.gov.br'],
      // Só força HTTPS quando o site está publicado com HTTPS. Em http (rede local, testes no
      // celular via IP) o Safari/iPhone obedeceria e o app abriria em branco.
      upgradeInsecureRequests: USA_HTTPS ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false,
  // A janela do Google precisa conversar com o app ao terminar o login.
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  // HSTS só faz sentido com HTTPS de verdade.
  strictTransportSecurity: USA_HTTPS ? undefined : false,
}));

// ─── Compressão gzip das respostas ───
app.use(compression());

// ─── Middlewares Globais ───────────────────
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.APP_URL
    : '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Nota', 'X-Evitar'],
}));

// 1 MB: o maior JSON do app é a foto de perfil (≤ 200 KB, já reduzida no celular). As fotos de
// comida vão como imagem pura (express.raw, 4 MB) nas rotas de nutrição. Antes eram 10 MB em
// TODA rota: qualquer um podia mandar 10 MB de lixo e ocupar a função à toa.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Rate limiting global
// Limite POR PESSOA quando há login (token) e por IP só sem login.
// Motivo: na academia todos os alunos usam o mesmo Wi-Fi = mesmo IP público;
// um limite só por IP bloquearia todo mundo junto no horário de pico.
const jwt = require('jsonwebtoken');
const PRODUCAO = process.env.NODE_ENV === 'production';
const usuarioDoToken = (auth) => {
  const [tipo, token] = String(auth || '').split(' ');
  if (tipo !== 'Bearer' || !token) return null;
  try { return jwt.verify(token, process.env.JWT_SECRET || 'movimento_secret_key', { algorithms: ['HS256'] }).id || null; } catch { return null; }
};
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  // Token VÁLIDO → 300 por pessoa; sem token (ou expirado) → 1000 por IP (o Wi-Fi da academia
  // é um IP só; antes, alunos com sessão vencida dividiam um balde de 300 e se bloqueavam).
  max: (req) => (!PRODUCAO ? 10000 : usuarioDoToken(req.headers.authorization) ? 300 : 1000),
  // Só conta "por pessoa" quando o token é válido (assinado por nós). Sem essa checagem,
  // quem mandasse um token inventado diferente a cada requisição ganharia um limite novo
  // a cada vez e escaparia do limite por IP.
  keyGenerator: (req) => {
    const id = usuarioDoToken(req.headers.authorization);
    return id ? `usr:${id}` : `ip:${req.ip}`;
  },
  message: {
    error: true,
    message: 'Muitas requisições. Tente novamente em alguns minutos.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', globalLimiter);

// ─── Arquivos Estáticos ───────────────────
// Contador de calorias: modelo de IA (models/, baixado por `npm run nutricao:modelo`) e dados gerados.
// Arquivos imutáveis → cache longo no navegador (o celular baixa o modelo uma vez só).
// Só a subpasta do modelo de IA: models/ também guarda o código do servidor (User.js etc.),
// que nunca pode ser servido.
app.use('/models/Xenova', express.static(path.join(__dirname, 'models', 'Xenova'), { maxAge: '30d', immutable: true, fallthrough: false }));
app.use('/nutricao', express.static(path.join(__dirname, 'data', 'nutricao', 'gerado'), { maxAge: '1h', fallthrough: false }));

// Painel /admin primeiro (para o fallback do app do aluno não engolir /admin/*).
app.use('/admin', (req, res, next) => {
  if (!hasAdminBuild()) {
    return res.status(200).send('Painel ainda não foi buildado. Rode: cd admin && npm install && npm run build');
  }
  return next();
}, express.static(ADMIN_DIST), (req, res) => res.sendFile(ADMIN_INDEX));

// Serve o build do app React (client/dist) quando ele existir.
if (hasClientBuild()) {
  app.use(express.static(CLIENT_DIST));
}

// ─── Rotas ─────────────────────────────────
app.use(routes);

// ─── Tratamento de Erros ──────────────────
app.use(errorHandler);

// ─── 404 handler / fallback SPA ────────────
app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({
      error: true,
      message: `Rota não encontrada: ${req.method} ${req.path}`,
    });
  }
  if (hasClientBuild()) {
    return res.sendFile(CLIENT_INDEX);
  }
  // Sem build do React ainda — a rota "/" já mostra uma página de ajuda (routes/web.js).
  return res.redirect('/');
});

module.exports = app;
