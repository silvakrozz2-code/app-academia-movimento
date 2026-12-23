// =============================================
//  CONTROLLER — Treinos
// =============================================

const treinoService = require('../services/treinoService');
const helpers = require('../utils/helpers');

const CAMPOS = ['titulo', 'subtitulo', 'nota', 'exercicios'];
const fail = (res, err) => res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));

class TreinoController {
  async listar(req, res) {
    try {
      const treinos = await treinoService.listar(req.userId);
      return res.status(200).json(helpers.success({ treinos }, 'Treinos listados.'));
    } catch (err) { return fail(res, err); }
  }

  async treinoDoDia(req, res) {
    try {
      const treino = await treinoService.treinoDoDia(req.userId);
      return res.status(200).json(helpers.success(treino, 'Treino de hoje.'));
    } catch (err) { return fail(res, err); }
  }

  async buscarPorId(req, res) {
    try {
      const treino = await treinoService.buscarPorId(req.params.id, req.userId);
      return res.status(200).json(helpers.success(treino, 'Treino encontrado.'));
    } catch (err) { return fail(res, err); }
  }

  async criar(req, res) {
    try {
      const treino = await treinoService.criar({ ...helpers.pick(req.body, CAMPOS), usuarioId: req.userId });
      return res.status(201).json(helpers.success(treino, 'Treino criado!'));
    } catch (err) { return fail(res, err); }
  }

  async atualizar(req, res) {
    try {
      const treino = await treinoService.atualizar(req.params.id, req.userId, helpers.pick(req.body, CAMPOS));
      return res.status(200).json(helpers.success(treino, 'Treino atualizado!'));
    } catch (err) { return fail(res, err); }
  }

  async deletar(req, res) {
    try {
      await treinoService.deletar(req.params.id, req.userId);
      return res.status(200).json(helpers.success(null, 'Treino removido.'));
    } catch (err) { return fail(res, err); }
  }
}

module.exports = new TreinoController();
