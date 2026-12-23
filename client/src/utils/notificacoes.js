// =============================================
//  Notificações push neste aparelho (permissão + inscrição)
// =============================================
// iPhone/iPad: o Safari só entrega push para o app INSTALADO na Tela de Início
// (iOS 16.4+). No Android e no computador funciona direto no navegador.
// =============================================

import api from '../api/client.js';

const ehIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalado = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

// 'ok' | 'ios-instalar' | 'sem-suporte'
export function situacaoSuporte() {
  if (ehIOS() && !instalado()) return 'ios-instalar';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'sem-suporte';
  return 'ok';
}

export const permissao = () => (typeof Notification === 'undefined' ? 'default' : Notification.permission);

async function registro() {
  const reg = await navigator.serviceWorker.getRegistration();
  if (reg) return reg;
  // Em desenvolvimento o SW não é registrado automaticamente.
  return navigator.serviceWorker.register('/sw.js');
}

// Chave do servidor em base64url → bytes (formato exigido pelo PushManager).
function chaveBytes(base64) {
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const bruto = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0));
}

export async function inscritoNeste() {
  if (situacaoSuporte() !== 'ok') return false;
  const reg = await navigator.serviceWorker.getRegistration();
  return !!(reg && await reg.pushManager.getSubscription());
}

// Pede permissão e inscreve este aparelho. Devolve { ok } ou { ok:false, motivo }.
export async function ativarNeste() {
  const sup = situacaoSuporte();
  if (sup !== 'ok') return { ok: false, motivo: sup };
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return { ok: false, motivo: perm === 'denied' ? 'bloqueado' : 'cancelado' };
  const chave = await api.getChavePush();
  if (chave.error) return { ok: false, motivo: 'servidor', mensagem: chave.message };
  const reg = await registro();
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveBytes(chave.data.chave) });
  const r = await api.inscreverPush(sub.toJSON());
  if (r.error) return { ok: false, motivo: 'servidor', mensagem: r.message };
  return { ok: true };
}

export async function desativarNeste() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && await reg.pushManager.getSubscription();
  if (!sub) return;
  await api.cancelarPush(sub.endpoint).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}
