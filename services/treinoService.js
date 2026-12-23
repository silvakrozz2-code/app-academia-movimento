// =============================================
//  SERVICE — Treinos
// =============================================

const Treino = require('../models/Treino');

const erro = (msg, statusCode) => Object.assign(new Error(msg), { statusCode });

class TreinoService {
  async listar(usuarioId) {
    return Treino.findAll(usuarioId);
  }

  // Último treino do usuário (ou o padrão da academia, sem dono)
  async treinoDoDia(usuarioId) {
    return Treino.findLatestByUser(usuarioId);
  }

  // Só devolve treino do próprio usuário ou treino padrão (usuarioId null)
  async buscarPorId(id, usuarioId) {
    const treino = await Treino.findById(id);
    if (!treino || (treino.usuarioId && treino.usuarioId !== usuarioId)) {
      throw erro('Treino não encontrado.', 404);
    }
    return treino;
  }

  async criar(data) {
    if (!data.titulo || !Array.isArray(data.exercicios) || data.exercicios.length === 0) {
      throw erro('Título e ao menos um exercício são obrigatórios.', 400);
    }
    return Treino.create(data);
  }

  async atualizar(id, usuarioId, data) {
    const treino = await Treino.findById(id);
    if (!treino || treino.usuarioId !== usuarioId) throw erro('Treino não encontrado.', 404);
    return Treino.update(id, data);
  }

  async deletar(id, usuarioId) {
    const treino = await Treino.findById(id);
    if (!treino || treino.usuarioId !== usuarioId) throw erro('Treino não encontrado.', 404);
    await Treino.delete(id);
    return true;
  }
}

module.exports = new TreinoService();
