// =============================================
//  CONTROLLER — Notificações
// =============================================

const Notificacao = require('../models/Notificacao');
const helpers = require('../utils/helpers');

class NotificacaoController {
  async listar(req, res, next) {
    try {
      const notificacoes = await Notificacao.findAll(req.userId);
      const naoLidas = await Notificacao.findUnread(req.userId);
      return res.status(200).json(helpers.success({
        notificacoes,
        naoLidas,
      }, 'Notificações listadas.'));
    } catch (err) {
      return res.status(500).json(helpers.error(err.message, 500));
    }
  }

  async criar(req, res, next) {
    try {
      const { titulo, sub } = req.body;
      if (!titulo) {
        return res.status(400).json(helpers.error('Título é obrigatório.', 400));
      }
      const notif = await Notificacao.create({
        titulo,
        sub: sub || '',
        usuarioId: req.userId,
      });
      return res.status(201).json(helpers.success(notif, 'Notificação criada!'));
    } catch (err) {
      return res.status(500).json(helpers.error(err.message, 500));
    }
  }

  async marcarComoLida(req, res, next) {
    try {
      const notif = await Notificacao.markAsRead(req.params.id, req.userId);
      if (!notif) {
        return res.status(404).json(helpers.error('Notificação não encontrada.', 404));
      }
      return res.status(200).json(helpers.success(notif, 'Notificação marcada como lida.'));
    } catch (err) {
      return res.status(500).json(helpers.error(err.message, 500));
    }
  }

  async marcarTodasComoLidas(req, res, next) {
    try {
      await Notificacao.markAllAsRead(req.userId);
      return res.status(200).json(helpers.success(null, 'Todas as notificações foram marcadas como lidas.'));
    } catch (err) {
      return res.status(500).json(helpers.error(err.message, 500));
    }
  }

  async deletar(req, res, next) {
    try {
      const removida = await Notificacao.delete(req.params.id, req.userId);
      if (!removida) {
        return res.status(404).json(helpers.error('Notificação não encontrada.', 404));
      }
      return res.status(200).json(helpers.success(null, 'Notificação removida.'));
    } catch (err) {
      return res.status(500).json(helpers.error(err.message, 500));
    }
  }
}

module.exports = new NotificacaoController();
