// =============================================
//  ROUTES / API — Metas
// =============================================

const router = require('express').Router();
const { body } = require('express-validator');
const metaController = require('../../controllers/metaController');
const { authenticate } = require('../../middleware/auth');
const { createLimiter } = require('../../middleware/limiter');
const { handleValidation } = require('../../middleware/validate');

const metaValidation = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Nome da meta deve ter entre 2 e 60 caracteres.'),
  body('atual').optional().trim().isLength({ max: 20 }),
  body('meta').optional().trim().isLength({ max: 20 }),
];

// Todas as rotas de metas precisam de autenticação
router.use(authenticate);

// GET /api/metas
router.get('/', (req, res, next) => metaController.listar(req, res, next));

// GET /api/metas/:id
router.get('/:id', (req, res, next) => metaController.buscarPorId(req, res, next));

// POST /api/metas
router.post('/', createLimiter, metaValidation, handleValidation, (req, res, next) => metaController.criar(req, res, next));

// PUT /api/metas/:id
router.put('/:id', (req, res, next) => metaController.atualizar(req, res, next));

// DELETE /api/metas/:id
router.delete('/:id', (req, res, next) => metaController.deletar(req, res, next));

module.exports = router;
