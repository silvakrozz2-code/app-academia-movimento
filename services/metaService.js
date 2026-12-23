// =============================================
//  SERVICE — Metas
// =============================================

const Meta = require('../models/Meta');

class MetaService {
  async listar(usuarioId = null) {
    return Meta.findAll(usuarioId);
  }

  async buscarPorId(id) {
    const meta = await Meta.findById(id);
    if (!meta) {
      throw Object.assign(new Error('Meta não encontrada.'), { statusCode: 404 });
    }
    return meta;
  }

  async criar(data) {
    if (!data.name) {
      throw Object.assign(new Error('Nome da meta é obrigatório.'), { statusCode: 400 });
    }
    return Meta.create(data);
  }

  async atualizar(id, data) {
    const meta = await Meta.update(id, data);
    if (!meta) {
      throw Object.assign(new Error('Meta não encontrada.'), { statusCode: 404 });
    }
    return meta;
  }

  async deletar(id) {
    const deleted = await Meta.delete(id);
    if (!deleted) {
      throw Object.assign(new Error('Meta não encontrada.'), { statusCode: 404 });
    }
    return true;
  }

  async progressoGeral(usuarioId = null) {
    const metas = await this.listar(usuarioId);
    if (metas.length === 0) return 0;

    const total = metas.reduce((acc, m) => acc + m.pct, 0);
    return Math.round(total / metas.length);
  }
}

module.exports = new MetaService();
