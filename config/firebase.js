// =============================================
//  FIREBASE — Admin SDK (Backend)
// =============================================
// 1. Baixe a chave serviceAccount.json em:
//    Console Firebase → Config. Projeto → Contas de Serviço → Gerar nova chave
// 2. Salve em: config/serviceAccountKey.json
// 3. Ou use variáveis de ambiente no .env
// =============================================

const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const { getStorage } = require('firebase-admin/storage');

// Tenta carregar service account do arquivo
let serviceAccount;
try {
  serviceAccount = require('./serviceAccountKey.json');
} catch (e) {
  // Fallback para variáveis de ambiente
  if (process.env.FIREBASE_PROJECT_ID) {
    serviceAccount = {
      type: "service_account", // nosemgrep: detected-google-gcm-service-account -- campos vêm das variáveis de ambiente, sem chave no código
      project_id: process.env.FIREBASE_PROJECT_ID,
      private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
      private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      client_id: process.env.FIREBASE_CLIENT_ID,
      auth_uri: "https://accounts.google.com/o/oauth2/auth",
      token_uri: "https://oauth2.googleapis.com/token",
      auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
      client_x509_cert_url: process.env.FIREBASE_CERT_URL,
    };
  }
}

// A chave pode existir mas ainda ser um placeholder (ex: "SUBSTITUA_PELA_SUA_PRIVATE_KEY")
const looksLikePlaceholder =
  !serviceAccount ||
  !serviceAccount.private_key ||
  serviceAccount.private_key.includes('SUBSTITUA') ||
  serviceAccount.private_key.length < 100;

// Sem credencial válida, o app usa o banco JSON local (config/localStore.js).
const useLocal = !serviceAccount || looksLikePlaceholder || process.env.USE_LOCAL_DB === 'true';

// Em produção (Vercel) o disco é só leitura e os dados precisam ser reais:
// nunca cair silenciosamente no banco JSON local.
if (useLocal && process.env.VERCEL) {
  throw new Error('Credenciais do Firebase ausentes na Vercel: defina FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY.');
}

let app = null;
let db;
let auth = null;
let bucket = null;

if (!useLocal) {
  try {
    app = getApps().length ? getApps()[0] : initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id || 'academia-7afd9',
      storageBucket: `${serviceAccount.project_id || 'academia-7afd9'}.firebasestorage.app`,
    });
    db = getFirestore(app);
    auth = getAuth(app);
    try { bucket = getStorage(app).bucket(); } catch { bucket = null; }
  } catch (err) {
    console.error('Falha ao inicializar o Firebase com as credenciais fornecidas:', err.message);
    // Em produção NUNCA cair no banco local: sem o Firebase, o cadastro antigo (sem confirmação
    // de e-mail) voltaria a funcionar e alguém poderia criar conta com o e-mail do dono.
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
      throw new Error(`Firebase não inicializou (verifique FIREBASE_PRIVATE_KEY e demais credenciais): ${err.message}`);
    }
    db = null;
  }
}

if (!db) {
  db = require('./localStore');
  console.warn('Firebase não configurado — usando o banco local em data/local-db.json.');
  console.warn('Para usar o Firestore: Console Firebase → Configurações do Projeto → Contas de Serviço → Gerar nova chave.');
}

module.exports = { admin: { app, db, auth, bucket }, db, auth, bucket, isLocalDb: !!db.isLocal };
