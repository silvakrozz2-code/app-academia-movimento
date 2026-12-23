// =============================================
//  CONTROLLER — Autenticação
// =============================================

const authService = require('../services/authService');
const helpers = require('../utils/helpers');

class AuthController {
  /**
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const { email, senha } = req.body;

      if (!email || !senha) {
        return res.status(400).json(helpers.error('E-mail e senha são obrigatórios.', 400));
      }

      const result = await authService.login(email, senha);
      return res.status(200).json(helpers.success(result, 'Login realizado com sucesso!'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  /**
   * POST /api/auth/google  { idToken }
   */
  async loginGoogle(req, res) {
    try {
      const result = await authService.loginFirebase(req.body.idToken, req.body.nome);
      return res.status(200).json(helpers.success(result, 'Login realizado com sucesso!'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  /**
   * POST /api/auth/register
   */
  async register(req, res, next) {
    try {
      const { nome, email, senha, telefone } = req.body;

      if (!nome || !email || !senha) {
        return res.status(400).json(helpers.error('Nome, e-mail e senha são obrigatórios.', 400));
      }

      const result = await authService.register({ nome, email, senha, telefone });
      return res.status(201).json(helpers.success(result, 'Conta criada com sucesso!'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  /**
   * GET /api/auth/profile
   */
  async getProfile(req, res, next) {
    try {
      const user = await authService.getProfile(req.userId);
      return res.status(200).json(helpers.success(user, 'Perfil carregado.'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }

  /**
   * PUT /api/auth/profile
   */
  async updateProfile(req, res, next) {
    try {
      const user = await authService.updateProfile(req.userId, req.body);
      return res.status(200).json(helpers.success(user, 'Perfil atualizado!'));
    } catch (err) {
      return res.status(err.statusCode || 500).json(helpers.error(err.message, err.statusCode || 500));
    }
  }
}

module.exports = new AuthController();

