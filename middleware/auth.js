// =============================================
//  MIDDLEWARE — Autenticação JWT
// =============================================

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { papelEfetivo } = require('../utils/papeis');

const JWT_SECRET = process.env.JWT_SECRET || 'movimento_secret_key';

/**
 * Middleware de autenticação — verifica token JWT
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        error: true,
        message: 'Token de autenticação não fornecido.',
      });
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({
        error: true,
        message: 'Formato de token inválido. Use: Bearer <token>',
      });
    }

    const token = parts[1];

    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });

    // Verificar se usuário ainda existe
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        error: true,
        message: 'Usuário não encontrado.',
      });
    }

    if (user.ativo === false) {
      return res.status(401).json({
        error: true,
        message: 'Conta desativada. Fale com a recepção da academia.',
      });
    }

    // Anexar usuário à requisição
    // As listas DONO_EMAILS / PROFESSOR_EMAILS mandam no papel (efeito imediato ao editar).
    user.role = papelEfetivo(user);
    req.user = user;
    req.userId = user.id;

    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: true,
        message: 'Token expirado. Faça login novamente.',
      });
    }

    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: true,
        message: 'Token inválido.',
      });
    }

    return res.status(500).json({
      error: true,
      message: 'Erro interno de autenticação.',
    });
  }
}

/**
 * Gera token JWT
 */
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      nome: user.nome,
      role: user.role,
    },
    JWT_SECRET,
    {
      // Sessão longa (o app renova sozinho a cada abertura: quem usa não precisa entrar de novo).
      expiresIn: process.env.JWT_EXPIRES_IN || '30d',
    }
  );
}

/**
 * Autorização por papel — usar DEPOIS de authenticate.
 * Ex.: router.use(authenticate, requireRole('professor', 'dono'))
 * O papel vem do banco (req.user), nunca do token, para que trocar o papel
 * de alguém tenha efeito imediato.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: true,
        message: 'Você não tem permissão para acessar este recurso.',
      });
    }
    return next();
  };
}

module.exports = { authenticate, generateToken, requireRole };
