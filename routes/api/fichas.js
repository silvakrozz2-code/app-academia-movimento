// =============================================
//  ROUTES / API — Ficha do aluno (somente leitura + concluir dia)
// =============================================
// Quem edita a ficha é o professor, pelo painel /admin.

const router = require('express').Router();
const { body, query } = require('express-validator');
const { authenticate } = require('../../middleware/auth');
const { handleValidation } = require('../../middleware/validate');
const fichaService = require('../../services/fichaService');
const helpers = require('../../utils/helpers');

const DATA = /^\d{4}-\d{2}-\d{2}$/;

router.use(authenticate);

// GET /api/fichas/minha?hoje=AAAA-MM-DD  (data local do aparelho, para a virada do dia bater)
router.get('/minha',
  query('hoje').optional().matches(DATA),
  handleValidation,
  async (req, res) => {
    try {
      const ficha = await fichaService.minha(req.userId, req.query.hoje);
      return res.status(200).json(helpers.success(ficha, ficha ? 'Sua ficha.' : 'Você ainda não tem ficha.'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  });

// POST /api/fichas/minha/concluir { diaId, data }
router.post('/minha/concluir',
  body('diaId').isString().isLength({ min: 1, max: 20 }),
  body('data').optional().matches(DATA),
  handleValidation,
  async (req, res) => {
    try {
      const ficha = await fichaService.concluirDia(req.userId, req.body.diaId, req.body.data);
      return res.status(200).json(helpers.success(ficha, 'Treino concluído!'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  });

module.exports = router;
