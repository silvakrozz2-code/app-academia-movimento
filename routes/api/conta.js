// =============================================
//  ROUTES / API — Conta do usuário: foto, preferências, água e notificações push
// =============================================
//   PUT    /api/conta/foto            { foto: dataURL | null }
//   PUT    /api/conta/preferencias    { metaAgua?, notif?: { agua?: {...}, avisos? } }
//   GET    /api/conta/agua?data=AAAA-MM-DD
//   POST   /api/conta/agua            { ml, data }
//   GET    /api/conta/push/chave      (pública: chave VAPID para o navegador se inscrever)
//   POST   /api/conta/push            { subscription }
//   DELETE /api/conta/push            { endpoint }
//   POST   /api/conta/push/teste
//   POST   /api/conta/push/lembretes  (despertador externo — Authorization: Bearer CRON_SECRET)
// =============================================

const router = require('express').Router();
const { body, query } = require('express-validator');
const { authenticate } = require('../../middleware/auth');
const rateLimit = require('express-rate-limit');
const { handleValidation } = require('../../middleware/validate');
const User = require('../../models/User');
const Agua = require('../../models/Agua');
const push = require('../../utils/push');
const helpers = require('../../utils/helpers');
const validacao = require('../../utils/validacao');

const responder = (fn) => async (req, res) => {
  try {
    return res.json(helpers.success(await fn(req)));
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json(helpers.error(err.message, status));
  }
};
const erro = (msg, statusCode) => Object.assign(new Error(msg), { statusCode });

// Limites POR ALUNO (não por IP: na academia todo mundo usa o mesmo Wi-Fi).
const porAluno = (max, windowMs) => rateLimit({
  windowMs, max, standardHeaders: true, legacyHeaders: false,
  keyGenerator: (req) => `u:${req.userId}`,
  message: { error: true, message: 'Muitas ações seguidas. Espere um pouco e tente de novo.' },
});
const limiteAgua = porAluno(120, 60 * 60 * 1000);
const limiteTeste = porAluno(10, 60 * 60 * 1000);

// ─── Despertador dos lembretes (sem login de usuário; protegido pelo CRON_SECRET) ───
router.all('/push/lembretes', responder(async (req) => {
  if (!push.segredoCronValido(req.get('authorization'))) throw erro('Não autorizado.', 401);
  return push.dispararLembretes();
}));

// ─── Chave pública do push (o navegador precisa dela para se inscrever) ───
router.get('/push/chave', responder(async () => {
  const chave = push.chavePublica();
  if (!chave) throw erro('Notificações ainda não foram ativadas no servidor.', 503);
  return { chave };
}));

router.use(authenticate);

// ─── Foto de perfil: imagem já reduzida no celular (256 px) ───
router.put('/foto',
  body('foto').custom((v) => v === null || (typeof v === 'string' && v.length <= 200000
    && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$/.test(v)))
    .withMessage('Foto inválida. Use JPG, PNG ou WebP.'),
  handleValidation,
  responder(async (req) => (await User.update(req.userId, { foto: req.body.foto })).toJSON()));

// ─── Preferências (aba Configurações) ───
router.put('/preferencias',
  body('metaAgua').optional().not().isArray().withMessage('Meta de água inválida.').bail().isInt({ min: 500, max: 6000 }).withMessage('Meta de água entre 500 e 6000 ml.').toInt(),
  body('notif.avisos').optional().isBoolean().toBoolean(),
  body('notif.agua.ativo').optional().isBoolean().toBoolean(),
  body('notif.agua.intervaloH').optional().isInt({ min: 1, max: 6 }).withMessage('Intervalo entre 1 e 6 horas.').toInt(),
  body('notif.agua.inicio').optional().isInt({ min: 0, max: 23 }).toInt(),
  body('notif.agua.fim').optional().isInt({ min: 1, max: 24 }).toInt(),
  handleValidation,
  responder(async (req) => {
    const user = await User.findById(req.userId);
    if (!user) throw erro('Usuário não encontrado.', 404);
    const updates = {};
    if (req.body.metaAgua !== undefined) updates.metaAgua = req.body.metaAgua;
    if (req.body.notif) {
      const n = req.body.notif;
      const agua = { ...user.notif.agua, ...helpers.pick(n.agua || {}, ['ativo', 'intervaloH', 'inicio', 'fim']) };
      if (agua.fim <= agua.inicio) throw erro('O horário final precisa ser depois do inicial.', 400);
      updates.notif = User.normalizarNotif({ agua, avisos: n.avisos ?? user.notif.avisos });
    }
    return (await User.update(req.userId, updates)).toJSON();
  }));

// ─── Pedido de troca de plano ───
// O aluno não troca o plano sozinho (ainda não há pagamento pelo app): ele pede,
// e o professor ou o dono confirma no painel. Um pedido aberto por aluno.
router.post('/plano/pedido',
  body('plano').isIn(validacao.NOMES_PLANOS).withMessage('Plano inválido.'),
  handleValidation,
  responder(async (req) => {
    const user = await User.findById(req.userId);
    if (!user) throw erro('Usuário não encontrado.', 404);
    if (user.role !== 'aluno') throw erro('Só alunos pedem troca de plano.', 403);
    if (user.plano === req.body.plano) throw erro('Este já é o seu plano.', 400);
    const pedidoPlano = { plano: req.body.plano, em: helpers.formatDate() };
    return (await User.update(req.userId, { pedidoPlano })).toJSON();
  }));

router.delete('/plano/pedido', responder(async (req) => {
  const user = await User.findById(req.userId);
  if (!user) throw erro('Usuário não encontrado.', 404);
  return (await User.update(req.userId, { pedidoPlano: null })).toJSON();
}));

// ─── Água ───
router.get('/agua',
  query('data').custom(validacao.dataReal).withMessage('Data inválida.'),
  handleValidation,
  responder(async (req) => {
    const user = await User.findById(req.userId);
    const dia = await Agua.doDia(req.userId, req.query.data);
    return { ...dia, meta: user?.metaAgua || 2000 };
  }));

router.post('/agua', limiteAgua,
  body('ml').not().isArray().bail().isInt({ min: -2000, max: 2000 }).withMessage('Quantidade inválida.').toInt(),
  body('data').custom(validacao.dataDeRegistro).withMessage('Data inválida.'),
  handleValidation,
  responder(async (req) => {
    if (req.body.ml === 0) throw erro('Quantidade inválida.', 400);
    const user = await User.findById(req.userId);
    const dia = await Agua.somar(req.userId, req.body.data, req.body.ml);
    return { ...dia, meta: user?.metaAgua || 2000 };
  }));

// ─── Push: inscrição deste aparelho ───
router.post('/push',
  body('subscription').custom((s) => push.inscricaoValida(s)).withMessage('Inscrição de notificação inválida.'),
  handleValidation,
  responder(async (req) => {
    if (!push.disponivel()) throw erro('Notificações ainda não foram ativadas no servidor.', 503);
    await push.inscrever(req.userId, req.body.subscription);
    return { inscrito: true };
  }));

router.delete('/push',
  body('endpoint').isString().isLength({ min: 10, max: 1000 }),
  handleValidation,
  responder(async (req) => {
    await push.cancelar(req.userId, req.body.endpoint);
    return { inscrito: false };
  }));

router.post('/push/teste', limiteTeste, responder(async (req) => {
  const n = await push.enviar(req.userId, {
    titulo: 'Notificações ativadas ✅', corpo: 'É assim que o lembrete de água vai aparecer.', url: '/#/configuracoes', tag: 'teste',
  });
  if (!n) throw erro('Nenhum aparelho inscrito. Ative as notificações neste celular primeiro.', 400);
  return { enviados: n };
}));

module.exports = router;
