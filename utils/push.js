// =============================================
//  Notificações push (Web Push / VAPID) — "Beba água"
// =============================================
// O celular do aluno se inscreve (permissão do navegador) e guardamos a inscrição.
// Um "despertador" externo (cron-job.org, a cada 15 min) chama /api/push/lembretes;
// aqui decidimos quem deve receber o lembrete agora e enviamos pelo serviço de push
// do próprio navegador (Google, Apple, Mozilla). Grátis e sem app na loja.
// Variáveis: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (segredo), CRON_SECRET (segredo).
// =============================================

const crypto = require('crypto');
const webpush = require('web-push');
const { db } = require('../config/firebase');
const User = require('../models/User');
const Agua = require('../models/Agua');
const helpers = require('./helpers');

const INSCRICOES = 'pushInscricoes';
const ESTADO = 'pushEstado';
const FUSO = 'America/Sao_Paulo';

let configurado = null;
function configurar() {
  if (configurado !== null) return configurado;
  const { VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv } = process.env;
  if (!pub || !priv) { configurado = false; return false; }
  const contato = String(process.env.DONO_EMAILS || '').split(',')[0].trim();
  webpush.setVapidDetails(contato ? `mailto:${contato}` : 'https://movimento-academia.vercel.app', pub, priv);
  configurado = true;
  return true;
}

const disponivel = () => configurar();
const chavePublica = () => (configurar() ? process.env.VAPID_PUBLIC_KEY : null);
const idInscricao = (endpoint) => crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 40);

// Só aceita endereços dos serviços de push conhecidos (evita usar o servidor para chamar sites quaisquer).
const HOSTS_PUSH = [/\.googleapis\.com$/, /\.push\.apple\.com$/, /\.mozilla\.com$/, /\.mozaws\.net$/, /\.notify\.windows\.com$/];
function inscricaoValida(sub) {
  if (!sub || typeof sub.endpoint !== 'string' || sub.endpoint.length > 1000) return false;
  let url;
  try { url = new URL(sub.endpoint); } catch { return false; }
  if (url.protocol !== 'https:' || !HOSTS_PUSH.some((r) => r.test(url.hostname))) return false;
  const k = sub.keys || {};
  return typeof k.p256dh === 'string' && typeof k.auth === 'string' && k.p256dh.length < 200 && k.auth.length < 100;
}

async function inscrever(userId, sub) {
  const limpa = { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } };
  await db.collection(INSCRICOES).doc(idInscricao(sub.endpoint)).set({ userId, sub: limpa, criadoEm: helpers.formatDate() });
}

async function cancelar(userId, endpoint) {
  const ref = db.collection(INSCRICOES).doc(idInscricao(String(endpoint || '')));
  const doc = await ref.get();
  if (doc.exists && doc.data().userId === userId) await ref.delete();
}

async function inscricoesDo(userId) {
  const snap = await db.collection(INSCRICOES).where('userId', '==', userId).get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Envia para todos os aparelhos da pessoa; remove inscrições que o navegador já cancelou.
async function enviar(userId, mensagem) {
  if (!configurar()) return 0;
  const lista = await inscricoesDo(userId);
  let ok = 0;
  await Promise.all(lista.map(async (i) => {
    try {
      await webpush.sendNotification(i.sub, JSON.stringify(mensagem), { TTL: 3600, urgency: 'normal' });
      ok += 1;
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) await db.collection(INSCRICOES).doc(i.id).delete();
      else console.warn('[push] falha ao enviar:', err.statusCode || err.message);
    }
  }));
  return ok;
}

const horaLocal = (agora) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: FUSO, hour: 'numeric', hourCycle: 'h23' }).format(agora));
const dataLocal = (agora) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(agora); // AAAA-MM-DD
const fmt = (n) => n.toLocaleString('pt-BR');

// Chamado pelo despertador externo. Idempotente: pode rodar a cada 5–15 min.
async function dispararLembretes(agora = new Date()) {
  if (!configurar()) return { enviados: 0, motivo: 'push não configurado' };
  const hora = horaLocal(agora);
  const hoje = dataLocal(agora);
  const usuarios = (await User.findAll()).filter((u) => u.ativo && u.notif.agua.ativo);
  let enviados = 0;
  for (const u of usuarios) {
    const { intervaloH, inicio, fim } = u.notif.agua;
    if (hora < inicio || hora >= fim) continue;
    const estadoRef = db.collection(ESTADO).doc(u.id);
    const estado = (await estadoRef.get()).data() || {};
    const ultimo = estado.ultimoAgua ? Date.parse(estado.ultimoAgua) : 0;
    if (agora - ultimo < intervaloH * 3600e3 - 5 * 60e3) continue; // folga de 5 min para o despertador
    const { ml } = await Agua.doDia(u.id, hoje);
    if (ml >= u.metaAgua) continue; // já bateu a meta: não incomoda
    const n = await enviar(u.id, {
      titulo: 'Hora de beber água 💧',
      corpo: ml > 0 ? `Você está em ${fmt(ml)} de ${fmt(u.metaAgua)} ml hoje.` : `Sua meta de hoje: ${fmt(u.metaAgua)} ml. Comece com um copo!`,
      url: '/#/metas',
      tag: 'agua',
    });
    // Só conta como "lembrado" se chegou a algum aparelho.
    if (n > 0) await estadoRef.set({ ultimoAgua: agora.toISOString() }, { merge: true });
    enviados += n;
  }
  return { enviados, verificados: usuarios.length, hora };
}

// Confere o segredo do despertador sem vazar tempo de comparação.
function segredoCronValido(cabecalho) {
  const esperado = String(process.env.CRON_SECRET || '').trim();
  // Tolera espaços/quebra de linha nas pontas (comum ao copiar do Bloco de Notas).
  const recebido = String(cabecalho || '').trim().replace(/^Bearer\s+/i, '').trim();
  if (esperado.length < 32 || recebido.length !== esperado.length) return false;
  return crypto.timingSafeEqual(Buffer.from(recebido), Buffer.from(esperado));
}

module.exports = { disponivel, chavePublica, inscricaoValida, inscrever, cancelar, enviar, dispararLembretes, segredoCronValido, dataLocal };
