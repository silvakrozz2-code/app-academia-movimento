// =============================================
//  ROUTES / API — Autenticação
// =============================================

const router = require('express').Router();
const { body } = require('express-validator');
const authController = require('../../controllers/authController');
const { authenticate } = require('../../middleware/auth');
const { loginLimiter, googleLimiter, registerLimiter } = require('../../middleware/limiter');
const { handleValidation } = require('../../middleware/validate');

const loginValidation = [
  body('email').isString().trim().isLength({ max: 120 }).isEmail().withMessage('Informe um e-mail válido.').toLowerCase(),
  body('senha').isString().withMessage('Senha inválida.').bail().isLength({ min: 3, max: 72 }).withMessage('Senha inválida.'),
];

const registerValidation = [
  body('nome').trim().isLength({ min: 2, max: 80 }).withMessage('Nome deve ter entre 2 e 80 caracteres.'),
  body('email').isString().trim().isLength({ max: 120 }).isEmail().withMessage('Informe um e-mail válido.').toLowerCase(),
  body('senha').isString().withMessage('Senha inválida.').bail().isLength({ min: 6, max: 72 }).withMessage('Senha deve ter entre 6 e 72 caracteres.'),
  body('telefone').optional({ checkFalsy: true }).isString().trim().isLength({ max: 20 }).withMessage('Telefone inválido.'),
];

const profileValidation = [
  body('nome').optional().isString().withMessage('Nome inválido.').bail().trim().isLength({ min: 2, max: 80 }).withMessage('Nome deve ter entre 2 e 80 caracteres.'),
  // Vazio é permitido: apaga o telefone.
  body('telefone').optional().isString().withMessage('Telefone inválido.').bail().trim().isLength({ max: 20 }).withMessage('Telefone inválido.'),
  // Plano mexe na cobrança: o aluno só PEDE a troca (POST /api/conta/plano/pedido);
  // quem troca é o professor ou o dono, pelo painel.
  body('plano').not().exists().withMessage('Para trocar de plano, use "Solicitar troca".'),
];

// POST /api/auth/login
router.post('/login', loginLimiter, loginValidation, handleValidation, (req, res, next) => authController.login(req, res, next));

// POST /api/auth/firebase — login pelo Firebase (Google ou e-mail/senha); token conferido no servidor.
// /api/auth/google continua respondendo (versões anteriores do app).
const firebaseValidation = [
  body('idToken').isString().isLength({ min: 100, max: 4096 }).withMessage('Token de login inválido.'),
  body('nome').optional({ checkFalsy: true }).isString().trim().isLength({ max: 80 }).withMessage('Nome inválido.'),
];
router.post(['/firebase', '/google'], googleLimiter, firebaseValidation, handleValidation,
  (req, res, next) => authController.loginGoogle(req, res, next));

// POST /api/auth/register
router.post('/register', registerLimiter, registerValidation, handleValidation, (req, res, next) => authController.register(req, res, next));

// POST /api/auth/renovar — troca um token válido por um novo (sessão deslizante).
// Só funciona com token ainda válido; conta desativada/removida já é barrada no authenticate.
router.post('/renovar', authenticate, (req, res) => {
  const { generateToken } = require('../../middleware/auth');
  res.json({ error: false, message: 'OK', data: { token: generateToken(req.user) } });
});

// GET /api/auth/profile — precisa de autenticação
router.get('/profile', authenticate, (req, res, next) => authController.getProfile(req, res, next));

// PUT /api/auth/profile — precisa de autenticação
router.put('/profile', authenticate, profileValidation, handleValidation, (req, res, next) => authController.updateProfile(req, res, next));

module.exports = router;
