// =============================================
//  ROUTES / API — Treinos
// =============================================

const router = require('express').Router();
const { body } = require('express-validator');
const treinoController = require('../../controllers/treinoController');
const { authenticate } = require('../../middleware/auth');
const { createLimiter } = require('../../middleware/limiter');
const { handleValidation } = require('../../middleware/validate');

const treinoValidation = [
  body('titulo').trim().isLength({ min: 2, max: 80 }).withMessage('Título deve ter entre 2 e 80 caracteres.'),
  body('exercicios').isArray({ min: 1 }).withMessage('Informe ao menos um exercício.'),
];

// Todas as rotas de treino precisam de autenticação
router.use(authenticate);

// GET /api/treinos
router.get('/', (req, res, next) => treinoController.listar(req, res, next));

// GET /api/treinos/hoje
router.get('/hoje', (req, res, next) => treinoController.treinoDoDia(req, res, next));

// GET /api/treinos/:id
router.get('/:id', (req, res, next) => treinoController.buscarPorId(req, res, next));

// POST /api/treinos
router.post('/', createLimiter, treinoValidation, handleValidation, (req, res, next) => treinoController.criar(req, res, next));

// PUT /api/treinos/:id
router.put('/:id', (req, res, next) => treinoController.atualizar(req, res, next));

// DELETE /api/treinos/:id
router.delete('/:id', (req, res, next) => treinoController.deletar(req, res, next));

module.exports = router;

