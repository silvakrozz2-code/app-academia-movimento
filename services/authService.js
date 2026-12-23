// =============================================
//  SERVICE — Autenticação
// =============================================

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { generateToken } = require('../middleware/auth');
const helpers = require('../utils/helpers');
const crypto = require('crypto');
const { auth: firebaseAuth } = require('../config/firebase');
const { papelPorEmail, papelEfetivo } = require('../utils/papeis');
const contaFirebase = require('../utils/contaFirebase');

// Com o Firebase real, e-mail/senha passa pelo Firebase Authentication (confirmação de
// e-mail e "esqueci minha senha"). O login antigo (senha no nosso banco) fica só para o
// banco local de desenvolvimento.
const loginAntigoDesligado = () => Object.assign(
  new Error('Atualize a página: o login por e-mail mudou.'), { statusCode: 410 },
);
// Login antigo só no desenvolvimento local. Em produção ele NUNCA liga, nem se o Firebase
// cair: ele não confirma o e-mail, e a lista de e-mails daria papel de dono a quem digitasse
// o e-mail do dono.
const producao = () => !!process.env.VERCEL || process.env.NODE_ENV === 'production';
const loginAntigoBloqueado = () => contaFirebase.disponivel() || producao();

class AuthService {
  /**
   * Login do usuário
   */
  async login(email, senha) {
    if (loginAntigoBloqueado()) throw loginAntigoDesligado();
    if (!email || !helpers.isValidEmail(email)) {
      throw Object.assign(new Error('E-mail inválido.'), { statusCode: 400 });
    }

    if (typeof senha !== 'string' || senha.length < 3) {
      throw Object.assign(new Error('Senha inválida.'), { statusCode: 400 });
    }

    const user = await User.findByEmail(email);
    if (!user) {
      throw Object.assign(new Error('E-mail ou senha incorretos.'), { statusCode: 401 });
    }

    const senhaCorreta = await bcrypt.compare(senha, user.senha);
    if (!senhaCorreta) {
      throw Object.assign(new Error('E-mail ou senha incorretos.'), { statusCode: 401 });
    }

    if (user.ativo === false) {
      throw Object.assign(new Error('Conta desativada. Fale com a recepção da academia.'), { statusCode: 403 });
    }

    user.role = papelEfetivo(user);
    const token = generateToken(user);

    return {
      user: user.toJSON(),
      token,
    };
  }

  /**
   * Login pelo Firebase Authentication — Google OU e-mail/senha.
   * O app manda o ID token do Firebase; aqui ele é CONFERIDO com o Google
   * (assinatura, validade, projeto e se não foi revogado). Nada do que o app diz
   * sobre papel é aceito: o papel vem das listas de e-mail (dono/professor) ou é aluno.
   * E-mail confirmado é obrigatório: sem isso, alguém criaria uma conta com senha
   * usando o e-mail do dono e ganharia acesso ao painel.
   */
  async loginFirebase(idToken, nomeSugerido = '') {
    if (!firebaseAuth) {
      throw Object.assign(new Error('Login indisponível (Firebase não configurado no servidor).'), { statusCode: 503 });
    }
    let dados;
    try {
      dados = await firebaseAuth.verifyIdToken(String(idToken || ''), true);
    } catch {
      throw Object.assign(new Error('Não foi possível confirmar o login. Tente de novo.'), { statusCode: 401 });
    }
    const email = String(dados.email || '').toLowerCase().trim();
    if (!email) {
      throw Object.assign(new Error('Sua conta precisa ter um e-mail.'), { statusCode: 401 });
    }
    if (dados.email_verified !== true) {
      throw Object.assign(new Error('Confirme seu e-mail pelo link que enviamos antes de entrar.'), { statusCode: 403 });
    }

    let user = await User.findByEmail(email);
    const papelLista = papelPorEmail(email);
    if (!user) {
      const nome = String(dados.name || nomeSugerido || email.split('@')[0]).trim().slice(0, 80) || 'Aluno';
      const role = papelLista || 'aluno';
      user = await User.create({
        nome,
        email,
        // A senha mora no Firebase. Aqui fica um hash aleatório (o login antigo nunca aceita).
        senha: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10),
        iniciais: helpers.getInitials(nome),
        role,
        matricula: role === 'aluno' ? await User.nextMatricula() : null,
        googleUid: dados.uid,
        membroDesde: helpers.formatDate(),
        stats: { treinos: 0, horas: 0, pesoPerdido: '0kg' },
      });
    } else {
      const ajustes = {};
      if (papelLista && user.role !== papelLista) ajustes.role = papelLista;
      if (!user.googleUid) ajustes.googleUid = dados.uid;
      // Cadastros antigos: grava a forma canônica para as próximas buscas acharem direto.
      if (user.semEmailCanonico) ajustes.emailCanonico = user.emailCanonico;
      if (Object.keys(ajustes).length) user = await User.update(user.id, ajustes);
    }

    if (user.ativo === false) {
      throw Object.assign(new Error('Conta desativada. Fale com a recepção da academia.'), { statusCode: 403 });
    }
    user.role = papelEfetivo(user);
    return { user: user.toJSON(), token: generateToken(user) };
  }

  // Compatibilidade: versões anteriores do app chamam /api/auth/google.
  async loginGoogle(idToken) {
    return this.loginFirebase(idToken);
  }

  /**
   * Cadastro de novo usuário
   */
  async register(data) {
    if (loginAntigoBloqueado()) throw loginAntigoDesligado();
    const { nome, email, senha, telefone } = data;

    if (!nome || nome.trim().length < 2) {
      throw Object.assign(new Error('Nome deve ter pelo menos 2 caracteres.'), { statusCode: 400 });
    }

    if (!email || !helpers.isValidEmail(email)) {
      throw Object.assign(new Error('E-mail inválido.'), { statusCode: 400 });
    }

    if (!senha || senha.length < 6) {
      throw Object.assign(new Error('Senha deve ter pelo menos 6 caracteres.'), { statusCode: 400 });
    }

    const existing = await User.findByEmail(email);
    if (existing) {
      throw Object.assign(new Error('Este e-mail já está cadastrado.'), { statusCode: 409 });
    }

    const salt = await bcrypt.genSalt(10);
    const senhaHash = await bcrypt.hash(senha, salt);

    const user = await User.create({
      nome: nome.trim(),
      email: email.toLowerCase().trim(),
      senha: senhaHash,
      telefone: telefone || '',
      iniciais: helpers.getInitials(nome),
      membroDesde: helpers.formatDate(),
      stats: { treinos: 0, horas: 0, pesoPerdido: '0kg' },
      // Cadastro público é sempre de aluno. Professores e dono são criados pelo painel.
      role: 'aluno',
      matricula: await User.nextMatricula(),
    });

    const token = generateToken(user);

    return {
      user: user.toJSON(),
      token,
    };
  }

  /**
   * Verificar token e retornar dados do usuário
   */
  async getProfile(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw Object.assign(new Error('Usuário não encontrado.'), { statusCode: 404 });
    }
    const dados = user.toJSON();
    // Professor responsável: nome e telefone sempre atualizados (se o professor trocar de
    // número no painel, o botão de WhatsApp do aluno já usa o novo).
    if (user.role === 'aluno') {
      const prof = user.professorId ? await User.findById(user.professorId) : null;
      dados.personal = prof ? prof.nome : '';
      dados.personalTel = prof ? String(prof.telefone || '').replace(/\D/g, '') : '';
    }
    return dados;
  }

  /**
   * Atualizar perfil
   */
  async updateProfile(userId, data) {
    const user = await User.findById(userId);
    if (!user) {
      throw Object.assign(new Error('Usuário não encontrado.'), { statusCode: 404 });
    }

    const updates = {};
    if (data.nome) {
      updates.nome = data.nome.trim();
      updates.iniciais = helpers.getInitials(data.nome);
    }
    // Telefone vazio é aceito de propósito: é como o aluno apaga o número.
    if (typeof data.telefone === 'string') updates.telefone = data.telefone.trim();

    const updated = await User.update(userId, updates);
    return updated ? updated.toJSON() : null;
  }
}

module.exports = new AuthService();
