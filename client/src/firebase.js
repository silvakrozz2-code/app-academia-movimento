// =============================================
//  Login pelo Firebase Authentication — só no navegador
// =============================================
// Google ou e-mail/senha. O Firebase confirma QUEM é a pessoa (e manda os e-mails de
// confirmação e de "esqueci minha senha"); o ID token vai para o NOSSO servidor
// (/api/auth/firebase), que confere com o Google e decide o papel.
// O app não usa o Firebase para mais nada (o banco é acessado só pelo servidor).
// A biblioteca é carregada sob demanda (só quando um botão de login é tocado).
// (Arquivo idêntico em client/ e admin/.)
// =============================================

const CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
};

const MARCA_REDIRECT = 'mv_google_redirect';

export const googleDisponivel = () => !!(CONFIG.apiKey && CONFIG.authDomain);
// Com o Firebase configurado, e-mail/senha também passa por ele.
export const firebaseDisponivel = googleDisponivel;

let carregado = null; // { auth, authMod } depois do 1º carregamento
let carregando = null;
function carregar() {
  if (carregado) return Promise.resolve(carregado);
  if (!carregando) {
    carregando = Promise.all([import('firebase/app'), import('firebase/auth')]).then(([{ initializeApp, getApps }, authMod]) => {
      const app = getApps()[0] || initializeApp(CONFIG);
      const auth = authMod.getAuth(app);
      auth.languageCode = 'pt';
      carregado = { auth, authMod };
      return carregado;
    });
    carregando.catch(() => { carregando = null; });
  }
  return carregando;
}

// Chamado quando a tela de login aparece. Assim, no toque em "Entrar com Google", a janela
// abre NA HORA — o celular (iPhone principalmente) bloqueia janelas abertas depois de uma
// espera, e aí o login caía no modo "redirecionar", que volta sem entrar (precisava de 2 toques).
export function preCarregarLogin() {
  if (googleDisponivel()) carregar().catch(() => {});
}

async function tokenESair(auth, authMod, credencial) {
  const token = await credencial.user.getIdToken();
  // A sessão do app é a nossa (JWT do servidor); a do Firebase não precisa ficar aberta.
  await authMod.signOut(auth).catch(() => {});
  return token;
}

// Mensagens em português para os erros do Firebase (sem revelar se o e-mail existe).
const ERROS = {
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/invalid-email': 'E-mail inválido.',
  'auth/email-already-in-use': 'Este e-mail já tem conta. Entre ou use "Esqueci minha senha".',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  'auth/network-request-failed': 'Sem conexão. Verifique a internet.',
  'auth/user-disabled': 'Conta desativada. Fale com a recepção da academia.',
  'auth/unauthorized-domain': 'Este endereço ainda não está autorizado para login.',
  'auth/operation-not-allowed': 'Login por e-mail ainda não foi ativado pela academia.',
};
const traduzir = (err, padrao) => new Error(ERROS[err?.code] || padrao);

// Abre a janela do Google e devolve o ID token (ou null se a pessoa fechou a janela).
// Se o navegador bloquear a janela, cai para o modo "redirecionar" (a página volta logada).
// App aberto pelo atalho da Tela de Início (PWA): a janela do Google não consegue
// "voltar" para o app → usa o modo redirecionar (a página vai ao Google e volta logada).
const appInstalado = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

export async function entrarComGoogle() {
  // Já carregado (pré-carga da tela de login): abre a janela sem nenhuma espera antes.
  const { auth, authMod } = carregado || await carregar();
  const provedor = new authMod.GoogleAuthProvider();
  provedor.setCustomParameters({ prompt: 'select_account' });
  if (appInstalado()) {
    try { sessionStorage.setItem(MARCA_REDIRECT, '1'); } catch { /* sem storage */ }
    await authMod.signInWithRedirect(auth, provedor);
    return null; // a página vai ao Google e volta
  }
  try {
    const cred = await authMod.signInWithPopup(auth, provedor);
    return await tokenESair(auth, authMod, cred);
  } catch (err) {
    console.warn('Login Google:', err?.code, err?.message);
    if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') return null;
    if (err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') {
      try { sessionStorage.setItem(MARCA_REDIRECT, '1'); } catch { /* sem storage */ }
      await authMod.signInWithRedirect(auth, provedor);
      return null; // a página vai sair e voltar
    }
    throw traduzir(err, 'Não foi possível entrar com o Google. Tente de novo.');
  }
}

// Ao abrir o app: se voltamos de um login por redirecionamento, pega o token.
export async function concluirRedirectGoogle() {
  let marcado = false;
  try { marcado = sessionStorage.getItem(MARCA_REDIRECT) === '1'; sessionStorage.removeItem(MARCA_REDIRECT); } catch { /* sem storage */ }
  if (!marcado || !googleDisponivel()) return null;
  const { auth, authMod } = await carregar();
  const cred = await authMod.getRedirectResult(auth).catch(() => null);
  return cred ? tokenESair(auth, authMod, cred) : null;
}

// Entrar com e-mail e senha. Devolve { token } ou { naoConfirmado: true } (reenvia o link).
export async function entrarComEmail(email, senha) {
  const { auth, authMod } = await carregar();
  let cred;
  try {
    cred = await authMod.signInWithEmailAndPassword(auth, email, senha);
  } catch (err) {
    throw traduzir(err, 'Não foi possível entrar. Tente de novo.');
  }
  if (!cred.user.emailVerified) {
    await authMod.sendEmailVerification(cred.user).catch(() => {});
    await authMod.signOut(auth).catch(() => {});
    return { naoConfirmado: true };
  }
  return { token: await tokenESair(auth, authMod, cred) };
}

// Criar conta: guarda o nome no Firebase e manda o link de confirmação.
// A pessoa só entra depois de confirmar (o servidor também exige).
export async function criarContaComEmail(nome, email, senha) {
  const { auth, authMod } = await carregar();
  try {
    const cred = await authMod.createUserWithEmailAndPassword(auth, email, senha);
    await authMod.updateProfile(cred.user, { displayName: nome });
    await authMod.sendEmailVerification(cred.user);
    await authMod.signOut(auth).catch(() => {});
  } catch (err) {
    throw traduzir(err, 'Não foi possível criar a conta. Tente de novo.');
  }
}

// "Esqueci minha senha": o Firebase manda o e-mail com o link para criar uma senha nova.
// Responde igual exista ou não a conta (não revela quem é cliente).
export async function enviarRedefinicaoSenha(email) {
  const { auth, authMod } = await carregar();
  try {
    await authMod.sendPasswordResetEmail(auth, email);
  } catch (err) {
    if (err?.code === 'auth/user-not-found') return;
    throw traduzir(err, 'Não foi possível enviar o e-mail. Tente de novo.');
  }
}
