// =============================================
//  Avisar o aluno: sino do app + notificação no celular
// =============================================
// Guarda o aviso (aparece no sino) e, se o aluno deixou "Avisos do professor e da
// academia" ligado nas Configurações, manda também o push para os aparelhos dele.
// Aviso é cortesia: nunca derruba a ação principal (salvar ficha, trocar professor...).
// =============================================

const Notificacao = require('../models/Notificacao');
const User = require('../models/User');
const push = require('./push');

async function avisarAluno(alunoId, { titulo, sub, icon = 'ti-bell', url = '/#/home' }) {
  try {
    await Notificacao.create({ usuarioId: alunoId, titulo, sub, icon });
    const aluno = await User.findById(alunoId);
    if (aluno && aluno.notif.avisos !== false) {
      await push.enviar(alunoId, { titulo, corpo: sub, url, tag: `aviso-${icon}` });
    }
  } catch (err) {
    console.warn('[aviso] não enviado:', err.message);
  }
}

module.exports = { avisarAluno };
