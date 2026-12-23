// =============================================
//  ROUTES / API — Notificações
// =============================================

const router = require('express').Router();
const notificacaoController = require('../../controllers/notificacaoController');
const { authenticate } = require('../../middleware/auth');
const { createLimiter } = require('../../middleware/limiter');

// Todas as rotas de notificações precisam de autenticação
router.use(authenticate);

// GET /api/notificacoes
router.get('/', (req, res, next) => notificacaoController.listar(req, res, next));

// POST /api/notificacoes
router.post('/', createLimiter, (req, res, next) => notificacaoController.criar(req, res, next));

// PATCH /api/notificacoes/:id/read
router.patch('/:id/read', (req, res, next) => notificacaoController.marcarComoLida(req, res, next));

// POST /api/notificacoes/read-all
router.post('/read-all', (req, res, next) => notificacaoController.marcarTodasComoLidas(req, res, next));

// DELETE /api/notificacoes/:id
router.delete('/:id', (req, res, next) => notificacaoController.deletar(req, res, next));

module.exports = router;

