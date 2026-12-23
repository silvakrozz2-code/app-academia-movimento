// =============================================
//  "Instalar o app" (PWA): detecta o aparelho e diz como instalar
// =============================================
// Android / computador (Chrome, Edge): o navegador oferece a instalação → guardamos o
// evento "beforeinstallprompt" e mostramos um botão "Instalar app".
// iPhone/iPad: a Apple não deixa instalar por botão → mostramos o passo a passo do
// Safari (Compartilhar → Adicionar à Tela de Início).
// Já instalado (aberto pelo ícone): não mostra nada.
// =============================================

let eventoInstalar = null;
const ouvintes = new Set();
const avisar = () => ouvintes.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // nós mostramos o botão na hora certa
    eventoInstalar = e;
    avisar();
  });
  window.addEventListener('appinstalled', () => { eventoInstalar = null; avisar(); });
}

export const aoMudarInstalacao = (fn) => { ouvintes.add(fn); return () => ouvintes.delete(fn); };

export const appInstalado = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

// 'ios-safari' | 'ios-outro' | 'android' | 'computador'
export function tipoAparelho() {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios) {
    // Chrome/Firefox/Edge no iPhone, ou navegador interno (WhatsApp, Instagram…)
    const outro = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|Instagram|FBAN|FBAV|WhatsApp|Line\//.test(ua);
    return outro ? 'ios-outro' : 'ios-safari';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'computador';
}

export const podeInstalarComBotao = () => !!eventoInstalar;

// Abre a janela de instalação do navegador. Devolve true se a pessoa aceitou.
export async function instalarAgora() {
  if (!eventoInstalar) return false;
  const e = eventoInstalar;
  eventoInstalar = null;
  e.prompt();
  const { outcome } = await e.userChoice.catch(() => ({ outcome: 'dismissed' }));
  avisar();
  return outcome === 'accepted';
}
