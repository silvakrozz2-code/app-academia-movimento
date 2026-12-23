// =============================================
//  ROUTES / INDEX — Agregador de Rotas
// =============================================

const router = require('express').Router();

// Rotas Web
router.use('/', require('./web'));

// Rotas da API
router.use('/api/auth', require('./api/auth'));
router.use('/api/treinos', require('./api/treinos'));
router.use('/api/exercicios', require('./api/exercicios'));
router.use('/api/metas', require('./api/metas'));
router.use('/api/notificacoes', require('./api/notificacoes'));
router.use('/api/sessoes', require('./api/sessoes'));
router.use('/api/fichas', require('./api/fichas'));
router.use('/api/admin', require('./api/admin'));
router.use('/api/nutricao', require('./api/nutricao'));
router.use('/api/conta', require('./api/conta'));

module.exports = router;

