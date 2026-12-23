// =============================================
//  ROUTES / API — Exercícios
// =============================================

const router = require('express').Router();
const { body } = require('express-validator');
const exercicioController = require('../../controllers/exercicioController');
const { authenticate, requireRole } = require('../../middleware/auth');
const { handleValidation } = require('../../middleware/validate');

const exercicioValidation = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Nome do exercício deve ter entre 2 e 60 caracteres.'),
  body('group').trim().isLength({ min: 2, max: 30 }).withMessage('Grupo muscular inválido.'),
  body('sets').optional().trim().isLength({ max: 20 }),
  body('diff').optional().trim().isLength({ max: 20 }),
];

// GET /api/exercicios
router.get('/', (req, res, next) => exercicioController.listar(req, res, next));

// GET /api/exercicios/grupos
router.get('/grupos', (req, res, next) => exercicioController.getGrupos(req, res, next));

// GET /api/exercicios/:id
router.get('/:id', (req, res, next) => exercicioController.buscarPorId(req, res, next));

// Gerenciar o catálogo é exclusivo do dono.
const dono = [authenticate, requireRole('dono')];
router.post('/', dono, exercicioValidation, handleValidation, (req, res, next) => exercicioController.criar(req, res, next));
router.put('/:id', dono, (req, res, next) => exercicioController.atualizar(req, res, next));
router.delete('/:id', dono, (req, res, next) => exercicioController.deletar(req, res, next));

module.exports = router;
