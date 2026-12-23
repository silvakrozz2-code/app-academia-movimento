// =============================================
//  ROUTES / API — Painel administrativo (/admin)
// =============================================
// Professor e dono: alunos, presets e fichas.
// Somente dono: dashboard, mensalidades e equipe.
// =============================================

const router = require('express').Router();
const { body, query } = require('express-validator');
const { authenticate, requireRole } = require('../../middleware/auth');
const { createLimiter } = require('../../middleware/limiter');
const { handleValidation } = require('../../middleware/validate');
const adminService = require('../../services/adminService');
const fichaService = require('../../services/fichaService');
const helpers = require('../../utils/helpers');
const validacao = require('../../utils/validacao');

const competenciaMsg = 'Competência inválida (use AAAA-MM, mês de 01 a 12).';

// Envolve o handler: resposta padrão de sucesso e erro.
const handle = (fn, status = 200, msg = 'OK') => async (req, res) => {
  try {
    const data = await fn(req);
    return res.status(status).json(helpers.success(data, typeof msg === 'function' ? msg(data) : msg));
  } catch (err) {
    const code = err.statusCode || 500;
    if (code === 500) console.error('[admin]', err);
    return res.status(code).json(helpers.error(code === 500 ? 'Erro interno. Tente novamente.' : err.message, code));
  }
};

const staff = requireRole('professor', 'dono');
const dono = requireRole('dono');

router.use(authenticate, staff);

// ─── Sessão ─────────────────────────────────
router.get('/me', handle((req) => req.user.toJSON()));

// ─── Presets ────────────────────────────────
router.get('/presets', handle(() => fichaService.listarPresets()));

// ─── Professores (para os selects; ambos os papéis) ─
router.get('/professores', handle(async () => (await adminService.listarEquipe())
  .filter((p) => p.ativo)
  .map(({ id, nome, role }) => ({ id, nome, role }))));

// ─── Alunos ─────────────────────────────────
router.get('/alunos',
  query('q').optional().isString().isLength({ max: 80 }),
  handleValidation,
  handle((req) => adminService.listarAlunos({ q: req.query.q || '', viewer: req.user })));

router.get('/alunos/:id', handle((req) => adminService.detalheAluno(req.params.id, req.user)));

router.post('/alunos',
  createLimiter,
  body('nome').trim().isLength({ min: 2, max: 80 }).withMessage('Nome deve ter entre 2 e 80 caracteres.'),
  body('email').isString().trim().isLength({ max: 120 }).isEmail().withMessage('Informe um e-mail válido.').toLowerCase(),
  body('senha').optional({ checkFalsy: true }).isLength({ min: 6, max: 72 }).withMessage('Senha deve ter entre 6 e 72 caracteres.'),
  body('telefone').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
  body('plano').optional({ checkFalsy: true }).isIn(validacao.NOMES_PLANOS).withMessage('Plano inválido.'),
  handleValidation,
  handle((req) => adminService.criarAluno(req.body, req.user), 201, 'Aluno cadastrado!'));

router.put('/alunos/:id',
  body('nome').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Nome deve ter entre 2 e 80 caracteres.'),
  body('telefone').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
  body('plano').optional().isIn(validacao.NOMES_PLANOS).withMessage('Plano inválido.'),
  body('ativo').optional().isBoolean().toBoolean(),
  handleValidation,
  handle((req) => adminService.atualizarAluno(req.params.id, req.body), 200, 'Aluno atualizado!'));

// ─── Pedidos de troca de plano (professor e dono) ───
router.get('/pedidos-plano', handle(() => adminService.listarPedidosPlano()));

router.post('/alunos/:id/pedido-plano',
  body('aprovar').isBoolean().withMessage('Informe se aprova ou recusa.').toBoolean(),
  handleValidation,
  handle((req) => adminService.responderPedidoPlano(req.params.id, req.body.aprovar, req.user), 200,
    (d) => `Pedido respondido. Plano atual: ${d.plano}.`));

// ─── Ficha do aluno ─────────────────────────
router.get('/alunos/:id/ficha', handle((req) => fichaService.buscar(req.params.id)));

router.post('/alunos/:id/ficha/preset',
  body('presetId').isString().isLength({ min: 1, max: 40 }).withMessage('Escolha um preset.'),
  handleValidation,
  handle((req) => fichaService.aplicarPreset(req.params.id, req.body.presetId, req.user), 200, 'Divisão aplicada!'));

router.post('/alunos/:id/ficha/personalizada',
  handle((req) => fichaService.criarPersonalizada(req.params.id, req.user), 200, 'Ficha em branco criada.'));

router.put('/alunos/:id/ficha',
  body('dias').isArray({ min: 1, max: 7 }).withMessage('A ficha precisa ter de 1 a 7 dias.'),
  handleValidation,
  handle((req) => fichaService.salvar(req.params.id, req.body, req.user), 200, 'Ficha salva!'));

router.delete('/alunos/:id/ficha', handle((req) => fichaService.remover(req.params.id), 200, 'Ficha removida.'));

// ─── Somente dono ───────────────────────────
router.get('/dashboard', dono, handle(() => adminService.dashboard()));

// Saúde da análise de fotos com IA: o que cada serviço fez hoje (os logs da Vercel somem em 1 h).
const analiseIA = require('../../services/analiseIAService');
router.get('/ia/saude', dono, handle(() => analiseIA.saude()));
// Testa todas as IAs com uma foto de teste (gasta 1 da cota de cada uma).
router.post('/ia/testar', dono, createLimiter, handle(() => analiseIA.testar(), 200, 'Teste concluído.'));
router.post('/ia/:id/liberar', dono, createLimiter,
  handle((req) => analiseIA.liberar(String(req.params.id || '').slice(0, 20)), 200, 'Serviço liberado.'));

router.get('/mensalidades', dono,
  query('competencia').optional().custom(validacao.competencia).withMessage(competenciaMsg),
  handleValidation,
  handle((req) => adminService.listarMensalidades(req.query.competencia)));

router.post('/mensalidades/gerar', dono,
  body('competencia').custom(validacao.competencia).withMessage(competenciaMsg),
  body('diaVencimento').optional().isInt({ min: 1, max: 28 }).withMessage('Dia de vencimento entre 1 e 28.').toInt(),
  handleValidation,
  handle((req) => adminService.gerarMensalidades(req.body.competencia, req.body.diaVencimento), 201,
    (d) => (d.criadas ? `${d.criadas} cobranças geradas.` : 'Todos os alunos ativos já têm cobrança neste mês.')));

router.patch('/mensalidades/:id', dono,
  body('pago').isBoolean().toBoolean(),
  handleValidation,
  handle((req) => adminService.registrarPagamento(req.params.id, req.body), 200,
    (d) => (d.status === 'pago' ? 'Pagamento registrado.' : 'Pagamento desfeito.')));

router.get('/equipe', dono, handle(() => adminService.listarEquipe()));

router.post('/equipe', dono,
  createLimiter,
  body('nome').trim().isLength({ min: 2, max: 80 }).withMessage('Nome deve ter entre 2 e 80 caracteres.'),
  body('email').isString().trim().isLength({ max: 120 }).isEmail().withMessage('Informe um e-mail válido.').toLowerCase(),
  body('senha').isLength({ min: 6, max: 72 }).withMessage('Senha deve ter entre 6 e 72 caracteres.'),
  handleValidation,
  handle((req) => adminService.criarProfessor(req.body), 201, 'Professor cadastrado!'));

router.put('/equipe/:id', dono,
  body('nome').optional().isString().withMessage('Nome inválido.').bail().trim().isLength({ min: 2, max: 80 }).withMessage('Nome deve ter entre 2 e 80 caracteres.'),
  body('telefone').optional({ checkFalsy: true }).isString().trim().isLength({ max: 20 }).withMessage('Telefone inválido.'),
  body('ativo').optional().isBoolean().toBoolean(),
  body('senha').optional({ checkFalsy: true }).isLength({ min: 6, max: 72 }).withMessage('Senha deve ter entre 6 e 72 caracteres.'),
  handleValidation,
  handle((req) => adminService.atualizarProfessor(req.params.id, req.body, req.user), 200, 'Professor atualizado!'));

module.exports = router;
