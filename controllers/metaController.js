// =============================================
//  CONTROLLER — Metas
// =============================================

const metaService = require('../services/metaService');
const helpers = require('../utils/helpers');

const CAMPOS = ['icon', 'iconClass', 'name', 'atual', 'meta', 'fillClass', 'fillColor'];
const fail = (res, err) => res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));

// Garante que a meta existe e pertence ao usuário logado.
async function minhaMeta(id, userId) {
  const meta = await metaService.buscarPorId(id);
  if (meta.usuarioId !== userId) {
    throw Object.assign(new Error('Meta não encontrada.'), { statusCode: 404 });
  }
  return meta;
}

class MetaController {
  async listar(req, res) {
    try {
      const metas = await metaService.listar(req.userId);
      const progressoGeral = await metaService.progressoGeral(req.userId);
      return res.status(200).json(helpers.success({ metas, progressoGeral }, 'Metas listadas.'));
    } catch (err) { return fail(res, err); }
  }

  async buscarPorId(req, res) {
    try {
      return res.status(200).json(helpers.success(await minhaMeta(req.params.id, req.userId), 'Meta encontrada.'));
    } catch (err) { return fail(res, err); }
  }

  async criar(req, res) {
    try {
      const meta = await metaService.criar({ ...helpers.pick(req.body, CAMPOS), usuarioId: req.userId });
      return res.status(201).json(helpers.success(meta, 'Meta criada!'));
    } catch (err) { return fail(res, err); }
  }

  async atualizar(req, res) {
    try {
      await minhaMeta(req.params.id, req.userId);
      const meta = await metaService.atualizar(req.params.id, helpers.pick(req.body, CAMPOS));
      return res.status(200).json(helpers.success(meta, 'Meta atualizada!'));
    } catch (err) { return fail(res, err); }
  }

  async deletar(req, res) {
    try {
      await minhaMeta(req.params.id, req.userId);
      await metaService.deletar(req.params.id);
      return res.status(200).json(helpers.success(null, 'Meta removida.'));
    } catch (err) { return fail(res, err); }
  }
}

module.exports = new MetaController();
