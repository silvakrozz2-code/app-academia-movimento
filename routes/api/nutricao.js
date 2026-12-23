// =============================================
//  ROUTES / API — Contador de calorias (API própria e gratuita)
// =============================================
// POST /api/nutricao/reconhecer      foto (corpo binário image/*) → alimentos sugeridos
// GET  /api/nutricao/alimentos?q=    busca na TACO
// GET  /api/nutricao/produto/:codigo código de barras → Open Food Facts (com cópia local)
// GET  /api/nutricao/refeicoes?data= diário do dia + meta
// GET  /api/nutricao/semana?ate=     calorias dos últimos 7 dias
// POST /api/nutricao/refeicoes       registra uma refeição (sem foto)
// DELETE /api/nutricao/refeicoes/:id
// PUT  /api/nutricao/meta            { metaKcal }
// =============================================

const express = require('express');
const rateLimit = require('express-rate-limit');
const { LimiteNoBanco } = require('../../middleware/limiteBanco');
const { authenticate } = require('../../middleware/auth');
const nutricao = require('../../services/nutricaoService');
const refeicoes = require('../../services/refeicaoService');
const helpers = require('../../utils/helpers');

const router = express.Router();

const handle = (fn, status = 200, msg = 'OK') => async (req, res) => {
  try {
    return res.status(status).json(helpers.success(await fn(req), msg));
  } catch (err) {
    const code = err.statusCode || 500;
    if (code === 500) console.error('[nutricao]', err);
    return res.status(code).json(helpers.error(code === 500 ? 'Erro ao processar. Tente de novo.' : err.message, code));
  }
};

// Reconhecimento no servidor custa CPU: limite por aluno (o celular faz isso de graça localmente).
const limiteFoto = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  keyGenerator: (req) => req.userId || req.ip,
  message: { error: true, message: 'Muitas fotos em pouco tempo. Tente de novo mais tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(authenticate);

// ─── Análise detalhada (IA na nuvem, opcional, com limite diário) ───
const analiseIA = require('../../services/analiseIAService');
router.get('/analise-detalhada', handle((req) => analiseIA.situacao(req.userId)));
// O que este servidor oferece (sem banco: resposta instantânea). Na Vercel o modelo de
// reconhecimento não cabe na função → o app esconde a opção "No servidor".
router.get('/recursos', handle(() => ({ reconhecimentoServidor: !process.env.VERCEL })));
// Freio por aluno ANTES de ler a foto: o limite diário já é atômico no banco, mas sem isso
// dava para disparar dezenas de fotos de uma vez e gastar a cota das IAs de todo mundo.
const limiteAnalise = rateLimit({
  store: new LimiteNoBanco('analise'), // contagem no banco: vale em todos os servidores
  windowMs: 60 * 1000,
  max: 6,
  keyGenerator: (req) => req.userId || req.ip,
  message: { error: true, message: 'Calma! Espere um minutinho antes de mandar outra foto.' },
  standardHeaders: true,
  legacyHeaders: false,
});
router.post('/analise-detalhada',
  limiteAnalise,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '4mb' }),
  // Observação opcional do aluno ("comi a panela toda") vem no cabeçalho X-Nota (codificada).
  handle((req) => {
    let nota = '';
    try { nota = decodeURIComponent(String(req.get('x-nota') || '')).slice(0, 300); } catch { nota = ''; }
    // "Tentar com outra IA": ids dos serviços que já responderam esta foto (vão para o fim da fila).
    const evitar = String(req.get('x-evitar') || '').split(',').map((s) => s.trim()).filter((s) => /^[a-z]{2,20}$/.test(s)).slice(0, 12);
    return analiseIA.analisar(req.userId, Buffer.isBuffer(req.body) ? req.body : null, String(req.get('content-type') || '').split(';')[0].trim(), nota, evitar);
  }));

router.post('/reconhecer',
  limiteFoto,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '4mb' }),
  handle((req) => nutricao.reconhecer(Buffer.isBuffer(req.body) ? req.body : null)));

router.get('/alimentos', handle((req) => nutricao.buscarAlimentos(String(req.query.q || '').slice(0, 60))));

router.get('/produto/:codigo', handle((req) => nutricao.produto(req.params.codigo)));

// Produto que a base aberta não tem: o aluno cadastra os dados da embalagem para toda a academia.
const limiteCadastro = rateLimit({
  store: new LimiteNoBanco('produto'),
  windowMs: 60 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => req.userId || req.ip,
  message: { error: true, message: 'Muitos cadastros em pouco tempo. Tente de novo mais tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
});
router.post('/produto/:codigo', limiteCadastro,
  handle((req) => nutricao.salvarProdutoAluno(req.userId, req.params.codigo, req.body || {}), 201,
    'Produto guardado! O próximo aluno que escanear já encontra.'));

router.get('/refeicoes', handle((req) => refeicoes.dia(req.userId, String(req.query.data || ''))));
router.get('/semana', handle((req) => refeicoes.semana(req.userId, String(req.query.ate || ''))));
router.post('/refeicoes', handle((req) => refeicoes.criar(req.userId, req.body || {}), 201, 'Refeição registrada!'));
router.delete('/refeicoes/:id', handle((req) => refeicoes.remover(req.userId, req.params.id), 200, 'Refeição removida.'));
router.put('/meta', handle((req) => refeicoes.definirMeta(req.userId, req.body?.metaKcal), 200, 'Meta atualizada!'));

module.exports = router;
