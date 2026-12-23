// =============================================
//  MIDDLEWARE — Rate Limiters Específicos
// =============================================

const rateLimit = require('express-rate-limit');
// Contagem no banco: vale para todos os servidores da Vercel (ver limiteBanco.js).
const { LimiteNoBanco } = require('./limiteBanco');

// Limiter para login (mais restritivo)
// Conta por IP + e-mail: protege cada conta contra adivinhação de senha sem travar
// a academia inteira (todos no mesmo Wi-Fi compartilham o IP).
const loginLimiter = rateLimit({
  store: new LimiteNoBanco('login'),
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: process.env.NODE_ENV === 'production' ? 5 : 50,
  keyGenerator: (req) => `${req.ip}|${String(req.body?.email || '').toLowerCase().trim()}`,
  // Só senha ERRADA conta: quem entra certo (ex.: demonstração entrando e saindo) não gasta tentativa.
  skipSuccessfulRequests: true,
  message: {
    error: true,
    message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Login com Google/Firebase: não chega e-mail no corpo (só o token do Google), então a chave
// seria só o IP — e a academia inteira (mesmo Wi-Fi) dividiria 5 tentativas. A senha é
// conferida pelo Google; aqui só freamos tokens inválidos em massa, por IP e com folga.
const googleLimiter = rateLimit({
  store: new LimiteNoBanco('login-google'),
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 30 : 300,
  keyGenerator: (req) => req.ip,
  skipSuccessfulRequests: true,
  message: {
    error: true,
    message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiter para cadastro (evita criação em massa de contas)
const registerLimiter = rateLimit({
  store: new LimiteNoBanco('cadastro'),
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 30, // por IP — dia de matrícula na recepção usa o mesmo Wi-Fi
  message: {
    error: true,
    message: 'Muitas tentativas de cadastro. Tente novamente mais tarde.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiter para criação de recursos
const createLimiter = rateLimit({
  store: new LimiteNoBanco('criacao'),
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 30,
  // Por PESSOA (todas as rotas que usam este limite exigem login antes). Por IP, os alunos
  // no Wi-Fi da academia dividiriam 30 por hora: o 31º a terminar o treino levaria erro.
  keyGenerator: (req) => (req.userId ? `usr:${req.userId}` : `ip:${req.ip}`),
  message: {
    error: true,
    message: 'Limite de criação excedido. Tente novamente em 1 hora.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiter genérico para API
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 60,
  message: {
    error: true,
    message: 'Muitas requisições. Aguarde um momento.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { loginLimiter, googleLimiter, registerLimiter, createLimiter, apiLimiter };

