// =============================================
//  CONTROLLER — Exercícios
// =============================================

const exercicioService = require('../services/exercicioService');
const helpers = require('../utils/helpers');

class ExercicioController {
  async listar(req, res, next) {
    try {
      const { grupo } = req.query;
      const exercicios = await exercicioService.listar(grupo || null);
      const grupos = await exercicioService.getGrupos();
      return res.status(200).json(helpers.success({
        exercicios,
        grupos,
        activeGroup: grupo || 'todos',
      }, 'Exercícios listados.'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  async getGrupos(req, res, next) {
    try {
      const grupos = await exercicioService.getGrupos();
      return res.status(200).json(helpers.success(grupos, 'Grupos de exercícios.'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  async buscarPorId(req, res, next) {
    try {
      const exercicio = await exercicioService.buscarPorId(req.params.id);
      return res.status(200).json(helpers.success(exercicio, 'Exercício encontrado.'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  async criar(req, res, next) {
    try {
      const exercicio = await exercicioService.criar(req.body);
      return res.status(201).json(helpers.success(exercicio, 'Exercício criado!'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  async atualizar(req, res, next) {
    try {
      const exercicio = await exercicioService.atualizar(req.params.id, req.body);
      return res.status(200).json(helpers.success(exercicio, 'Exercício atualizado!'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  async deletar(req, res, next) {
    try {
      await exercicioService.deletar(req.params.id);
      return res.status(200).json(helpers.success(null, 'Exercício removido.'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }
}

module.exports = new ExercicioController();
