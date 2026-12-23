// =============================================
//  Vercel — função única que roda o Express (só /api e /health)
// =============================================
// O app do aluno e o painel /admin são arquivos estáticos servidos pela CDN da Vercel
// (pasta publico/, montada por scripts/vercel-build.js). Esta função atende só a API.
// Variáveis de ambiente vêm do painel da Vercel (nada de .env em produção).
// =============================================

const SEGREDOS_FRACOS = ['movimento_secret_key', 'secret', 'changeme', ''];
if (!process.env.JWT_SECRET || SEGREDOS_FRACOS.includes(process.env.JWT_SECRET) || process.env.JWT_SECRET.length < 32) {
  // Sem segredo forte qualquer um poderia forjar um token de dono: melhor não subir.
  throw new Error('JWT_SECRET ausente ou fraco nas variáveis de ambiente da Vercel.');
}

module.exports = require('../app');
