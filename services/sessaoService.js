// =============================================
//  SERVICE — Sessões de Workout
// =============================================

const Sessao = require('../models/Sessao');

const erro = (msg, statusCode) => Object.assign(new Error(msg), { statusCode });

class SessaoService {
  async listar(usuarioId, dias = 30) {
    const d = new Date();
    d.setDate(d.getDate() - (dias - 1));
    const sessoes = await Sessao.findByUser(usuarioId, d.toISOString().slice(0, 10));
    const resumo = sessoes.reduce(
      (acc, s) => ({ treinos: acc.treinos + 1, minutos: acc.minutos + Math.floor(s.segundos / 60), kcal: acc.kcal + s.kcal }),
      { treinos: 0, minutos: 0, kcal: 0 },
    );
    return { sessoes, resumo, dias };
  }

  async criar(usuarioId, { tipo, segundos, kcal, data }) {
    return Sessao.create({ usuarioId, tipo, segundos, kcal, data });
  }

  async deletar(id, usuarioId) {
    const sessao = await Sessao.findById(id);
    if (!sessao || sessao.usuarioId !== usuarioId) throw erro('Sessão não encontrada.', 404);
    await Sessao.delete(id);
    return true;
  }
}

module.exports = new SessaoService();
