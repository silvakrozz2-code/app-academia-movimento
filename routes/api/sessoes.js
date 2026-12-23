// =============================================
//  ROUTES / API — Sessões de Workout (histórico)
// =============================================

const router = require('express').Router();
const { body } = require('express-validator');
const sessaoController = require('../../controllers/sessaoController');
const { authenticate } = require('../../middleware/auth');
const { createLimiter } = require('../../middleware/limiter');
const { handleValidation } = require('../../middleware/validate');

const sessaoValidation = [
  body('tipo').trim().isLength({ min: 2, max: 60 }).withMessage('Tipo de treino inválido.'),
  body('segundos').isInt({ min: 60, max: 86400 }).withMessage('Duração deve ser de 1 min a 24 h.').toInt(),
  body('kcal').isInt({ min: 0, max: 10000 }).withMessage('Calorias inválidas.').toInt(),
  body('data').optional().isISO8601({ strict: true }).withMessage('Data inválida (use AAAA-MM-DD).')
    .customSanitizer((v) => String(v).slice(0, 10)),
];

router.use(authenticate);

// GET /api/sessoes?dias=30
router.get('/', (req, res) => sessaoController.listar(req, res));

// POST /api/sessoes
router.post('/', createLimiter, sessaoValidation, handleValidation, (req, res) => sessaoController.criar(req, res));

// DELETE /api/sessoes/:id
router.delete('/:id', (req, res) => sessaoController.deletar(req, res));

module.exports = router;
