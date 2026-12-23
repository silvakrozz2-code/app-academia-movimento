// =============================================
//  SERVICE — Exercícios
// =============================================

const Exercicio = require('../models/Exercicio');

class ExercicioService {
  async listar(group = null) {
    return Exercicio.findAll(group);
  }

  async buscarPorId(id) {
    const exercicio = await Exercicio.findById(id);
    if (!exercicio) {
      throw Object.assign(new Error('Exercício não encontrado.'), { statusCode: 404 });
    }
    return exercicio;
  }

  async getGrupos() {
    return Exercicio.getGrupos();
  }

  async criar(data) {
    if (!data.name || !data.group) {
      throw Object.assign(new Error('Nome e grupo são obrigatórios.'), { statusCode: 400 });
    }
    return Exercicio.create(data);
  }

  async atualizar(id, data) {
    const exercicio = await Exercicio.update(id, data);
    if (!exercicio) {
      throw Object.assign(new Error('Exercício não encontrado.'), { statusCode: 404 });
    }
    return exercicio;
  }

  async deletar(id) {
    const deleted = await Exercicio.delete(id);
    if (!deleted) {
      throw Object.assign(new Error('Exercício não encontrado.'), { statusCode: 404 });
    }
    return true;
  }
}

module.exports = new ExercicioService();
