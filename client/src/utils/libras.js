// Tradutor de Libras (VLibras, Governo Federal): só carrega se a pessoa ativar em Configurações.
// A escolha fica guardada neste aparelho.
const ROOT = 'https://vlibras.gov.br/app';
const CHAVE = 'mv_libras';

export function librasAtivo() {
  try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; }
}

// Resolve true quando o VLibras abriu, false se não carregou (sem internet, site fora do ar).
// Em caso de falha o <script> é removido, para a próxima tentativa baixar de novo.
// Situação da última tentativa, para a tela de Configurações saber se o VLibras abriu:
// null (nada tentado) | 'carregando' | 'ok' | 'falhou'. Mudanças avisam com o evento 'libras-estado'.
let estado = null;
const mudarEstado = (e) => { estado = e; window.dispatchEvent(new CustomEvent('libras-estado', { detail: e })); };
export const estadoLibras = () => estado;

// O plugin do VLibras desenha o botão sozinho assim que o arquivo roda (mesmo sem
// "new VLibras.Widget"). Para desfazer uma tentativa, é preciso tirar o que ele montou.
function removerWidget() {
  ['vlibras-access-wrapper', 'vlibras-app-root'].forEach((id) => document.getElementById(id)?.remove());
  document.querySelectorAll('[vw]').forEach((el) => el.remove());
}

// Tentativa que chegou depois do prazo: o plugin monta o botão um pouco DEPOIS do onload,
// então vigia a página por 10 s e remove o que ele criar.
let vigia = null;
function pararVigia() { vigia?.disconnect(); vigia = null; }
function vigiarERemover() {
  pararVigia();
  removerWidget();
  const obs = new MutationObserver(() => {
    if (document.getElementById('vlibras-access-wrapper') || document.getElementById('vlibras-app-root') || document.querySelector('[vw]')) removerWidget();
  });
  obs.observe(document.body, { childList: true, subtree: true });
  // Fica vigiando até a próxima tentativa (que recarrega a página): o plugin pode montar
  // o botão vários segundos depois de chegar.
  vigia = obs;
}

// Um plugin atrasado deixa estado pela metade (window.VLibras, ouvintes) mesmo depois de
// tirarmos o botão. Ligar de novo nessa página falha às vezes; então guarda a escolha e
// recarrega limpo — igual ao "desligar".
// Também vale quando o prazo estourou e o arquivo ainda pode estar chegando (não dá para cancelar).
let desistiuPorPrazo = false;
const sobraDeTentativaAtrasada = () => desistiuPorPrazo
  || (!!window.VLibras && !document.getElementById('vlibras-script'));

function carregar() {
  if (document.getElementById('vlibras-script')) return Promise.resolve(true);
  pararVigia(); // nova tentativa: o botão desta vez é bem-vindo
  removerWidget(); // sobra de uma tentativa que chegou atrasada: evita botão duplicado
  mudarEstado('carregando');
  return new Promise((resolve) => {
    let acabou = false;
    const fim = (ok) => {
      if (acabou) return;
      acabou = true;
      clearTimeout(limite);
      if (!ok) document.getElementById('vlibras-script')?.remove();
      mudarEstado(ok ? 'ok' : 'falhou');
      resolve(ok);
    };
    const limite = setTimeout(() => { desistiuPorPrazo = true; fim(false); }, 15000);
    montar(fim, () => acabou);
  });
}

function montar(fim, encerrado) {
  // O VLibras reabre sozinho se foi fechado aberto, e a janela dele cobre a tela no celular.
  try {
    const salvo = localStorage.getItem('@vlibras-widget');
    if (salvo) localStorage.setItem('@vlibras-widget', salvo.replace('"isOpen":true', '"isOpen":false'));
  } catch { /* sem storage */ }
  const script = document.createElement('script');
  script.id = 'vlibras-script';
  script.src = `${ROOT}/vlibras-plugin.js`;
  script.async = true;
  script.onload = () => {
    // Chegou depois do prazo: a tentativa já foi dada como falha (e o botão já desligou).
    // Remover o <script> não cancela um download em andamento, então ignora aqui.
    if (encerrado()) { vigiarERemover(); return; }
    try {
      new window.VLibras.Widget(ROOT);
      fim(true);
    } catch (e) { console.warn('VLibras indisponível:', e); fim(false); }
  };
  script.onerror = () => fim(false);
  document.body.appendChild(script);
}

export const iniciarLibras = () => { if (librasAtivo()) carregar(); };

// Liga e guarda a escolha só se o VLibras realmente abriu.
export async function ativarLibras() {
  if (sobraDeTentativaAtrasada()) {
    try { localStorage.setItem(CHAVE, '1'); } catch { /* sem storage */ }
    window.location.reload();
    return new Promise(() => {}); // a página vai recarregar
  }
  const ok = await carregar();
  try {
    if (ok) localStorage.setItem(CHAVE, '1');
    else localStorage.removeItem(CHAVE);
  } catch { /* sem storage */ }
  return ok;
}

// O VLibras não tem comando para sair: limpa a escolha e recarrega a página sem ele.
export function desativarLibras() {
  try {
    localStorage.removeItem(CHAVE);
    localStorage.removeItem('@vlibras-widget');
  } catch { /* sem storage */ }
  window.location.reload();
}
