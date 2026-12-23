// =============================================
//  CONTROLLER — Sessões de Workout
// =============================================

const sessaoService = require('../services/sessaoService');
const helpers = require('../utils/helpers');

const fail = (res, err) => res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));

class SessaoController {
  async listar(req, res) {
    try {
      const dias = Math.min(365, Math.max(1, parseInt(req.query.dias, 10) || 30));
      return res.status(200).json(helpers.success(await sessaoService.listar(req.userId, dias), 'Sessões listadas.'));
    } catch (err) { return fail(res, err); }
  }

  async criar(req, res) {
    try {
      const sessao = await sessaoService.criar(req.userId, req.body);
      return res.status(201).json(helpers.success(sessao, 'Sessão registrada!'));
    } catch (err) { return fail(res, err); }
  }

  async deletar(req, res) {
    try {
      await sessaoService.deletar(req.params.id, req.userId);
      return res.status(200).json(helpers.success(null, 'Sessão removida.'));
    } catch (err) { return fail(res, err); }
  }
}

module.exports = new SessaoController();
