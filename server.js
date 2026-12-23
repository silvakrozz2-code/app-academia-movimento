// =============================================
//  SERVER.JS — Entry Point do Movimento App
// =============================================

require('dotenv').config();

const app = require('./app');
const { db, isLocalDb } = require('./config/firebase');

// Banco local vazio → popula com os dados de exemplo no primeiro boot.
if (isLocalDb && db.isEmpty()) {
  require('./scripts/seedData').aplicarSeed(db)
    .then(() => console.log('Banco local criado com dados de exemplo (data/local-db.json).'))
    .catch((err) => console.error('Falha ao criar banco local:', err.message));
}

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// ─── Checagem de configuração ──────────────
// Evita subir em produção com segredo fraco/padrão (facilitaria forjar tokens JWT).
const DEFAULT_SECRETS = ['movimento_secret_key', 'secret', 'changeme', ''];
if (NODE_ENV === 'production' && (!process.env.JWT_SECRET || DEFAULT_SECRETS.includes(process.env.JWT_SECRET))) {
  console.error('ERRO FATAL: JWT_SECRET não definido (ou usando valor padrão) em produção.');
  console.error('Defina uma string longa e aleatória em JWT_SECRET no .env antes de subir para produção.');
  process.exit(1);
}
if (NODE_ENV === 'production' && !process.env.APP_URL) {
  console.warn('Aviso: APP_URL não definida — o CORS pode bloquear o front-end em produção.');
}

// Evita que erros assíncronos não tratados (ex.: falha de credencial do Firestore)
// derrubem o processo inteiro — loga e mantém o servidor de pé.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason?.message || reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err?.message || err);
});

// Iniciar servidor
const server = app.listen(PORT, () => {
  console.log(`
========================================
  MOVIMENTO - Elite Fitness
----------------------------------------
  Status:  Rodando
  Porta:   ${String(PORT).padEnd(30)}
  Modo:    ${NODE_ENV.padEnd(30)}
  Banco:   ${isLocalDb ? 'Local (data/local-db.json)' : 'Firebase / Firestore'}
  Aluno:   http://localhost:${PORT}/
  Painel:  http://localhost:${PORT}/admin
========================================
  `);
});

// Graceful shutdown
function shutdown() {
  console.log('\nDesligando servidor...');
  server.close(() => {
    console.log('Servidor encerrado.');
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
