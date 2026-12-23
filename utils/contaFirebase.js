// =============================================
//  Contas no Firebase Authentication (e-mail e senha)
// =============================================
// Quem entra por e-mail e senha tem a conta no Firebase Auth: ele guarda a senha,
// manda o e-mail de confirmação e o de "esqueci minha senha". O NOSSO banco guarda
// só o perfil (papel, matrícula, ficha...). No banco local de desenvolvimento
// (sem Firebase), estas funções não fazem nada.
// =============================================

const crypto = require('crypto');
const { auth } = require('../config/firebase');

const disponivel = () => !!auth;

// Senha temporária forte e fácil de digitar (sem 0/O, 1/l/I).
function senhaTemporaria() {
  const letras = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(10);
  return Array.from(bytes, (b) => letras[b % letras.length]).join('');
}

/**
 * Cria a conta de login de alguém cadastrado pelo painel (aluno ou professor).
 * O professor está "dando fé" do e-mail, então ele já nasce confirmado.
 * Se o e-mail já tem conta no Firebase (ex.: a pessoa já entrou com Google),
 * NÃO mexemos na senha dela — só devolvemos o uid.
 */
async function garantirConta({ email, senha, nome }) {
  if (!auth) return null;
  try {
    const existente = await auth.getUserByEmail(email);
    return { uid: existente.uid, criada: false };
  } catch (err) {
    if (err.code !== 'auth/user-not-found') throw err;
  }
  const nova = await auth.createUser({ email, password: senha, displayName: nome, emailVerified: true });
  return { uid: nova.uid, criada: true };
}

// Troca a senha (painel do dono → professor). Sem conta no Firebase, cria.
async function definirSenha({ email, senha, nome }) {
  if (!auth) return;
  try {
    const u = await auth.getUserByEmail(email);
    await auth.updateUser(u.uid, { password: senha });
  } catch (err) {
    if (err.code !== 'auth/user-not-found') throw err;
    await auth.createUser({ email, password: senha, displayName: nome, emailVerified: true });
  }
}

module.exports = { disponivel, senhaTemporaria, garantirConta, definirSenha };
