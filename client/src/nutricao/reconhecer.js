// =============================================
//  Reconhecimento: decide entre CELULAR (padrão) e SERVIDOR (nossa API)
// =============================================
// - Celular: grátis, privado (a foto não sai do aparelho), funciona offline depois
//   do 1º uso. Precisa baixar o modelo (~85 MB) uma vez.
// - Servidor: para aparelhos fracos/antigos, ou quando o aluno não quer baixar o modelo.
// O aluno pode escolher; no modo "auto" o app decide e cai para o servidor se o celular falhar.
// =============================================

import api from '../api/client.js';
import { pixelsDosRecortes } from './preprocessar.js';

const CHAVE_MODO = 'mv_nutri_modo';
const CHAVE_MODELO_OK = 'mv_nutri_modelo_ok';

const storage = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem storage */ } },
};

// O servidor da academia sabe reconhecer fotos? Na Vercel, não (o modelo não cabe na função).
// '1' sim · '0' não · null ainda não perguntou.
const CHAVE_SERVIDOR = 'mv_nutri_servidor';
export const servidorReconhece = () => storage.get(CHAVE_SERVIDOR) !== '0';
export async function atualizarRecursos() {
  const r = await api.getRecursosNutricao().catch(() => null);
  if (r && !r.error && r.data) storage.set(CHAVE_SERVIDOR, r.data.reconhecimentoServidor ? '1' : '0');
  return servidorReconhece();
}

// Modo "servidor" salvo de antes, num servidor que não reconhece: vira "auto".
export const getModo = () => {
  const m = storage.get(CHAVE_MODO) || 'auto'; // 'auto' | 'celular' | 'servidor'
  return m === 'servidor' && !servidorReconhece() ? 'auto' : m;
};
export const setModo = (m) => storage.set(CHAVE_MODO, m);
export const modeloJaBaixado = () => storage.get(CHAVE_MODELO_OK) === '1';

export function celularSuporta() {
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') return false;
  if (navigator.deviceMemory && navigator.deviceMemory < 2) return false; // aparelhos com <2 GB de RAM
  return true;
}

let worker = null;
let seq = 0;
const pendentes = new Map();
let ouvintesProgresso = new Set();

function obterWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./reconhecedor.worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.tipo === 'progresso') ouvintesProgresso.forEach((f) => f(data));
    if (data.tipo === 'pronto') { storage.set(CHAVE_MODELO_OK, '1'); pendentes.get('iniciar')?.resolve(); pendentes.delete('iniciar'); }
    if (data.tipo === 'resultado') { pendentes.get(data.id)?.resolve(data); pendentes.delete(data.id); }
    if (data.tipo === 'erro') {
      const p = pendentes.get(data.id ?? 'iniciar');
      p?.reject(new Error(data.mensagem));
      pendentes.delete(data.id ?? 'iniciar');
    }
  };
  worker.onerror = (e) => {
    pendentes.forEach((p) => p.reject(new Error(e.message || 'Falha no reconhecimento local')));
    pendentes.clear();
    worker = null;
    preparo = null;
  };
  return worker;
}

// Desliga o worker travado: a próxima foto começa do zero (sem herdar um download parado).
function descartarWorker(motivo) {
  try { worker?.terminate(); } catch { /* já parado */ }
  worker = null;
  preparo = null; // worker novo precisa preparar de novo
  pendentes.forEach((p) => p.reject(new Error(motivo)));
  pendentes.clear();
}

// Espera a promessa, mas desiste se ficar `ms` sem sinal de vida.
// Com `progresso`, cada avanço do download renova o prazo (internet lenta não é travamento),
// e `ms` pode ser uma função do último progresso recebido.
function comLimite(promessa, ms, motivo, { progresso = false } = {}) {
  return new Promise((resolve, reject) => {
    let timer;
    const armar = (p) => {
      clearTimeout(timer);
      const prazo = typeof ms === 'function' ? ms(p) : ms;
      timer = setTimeout(() => { parar(); descartarWorker(motivo); reject(new Error(motivo)); }, prazo);
    };
    const parar = progresso ? onProgresso(armar) : () => {};
    armar();
    promessa.then(
      (v) => { clearTimeout(timer); parar(); resolve(v); },
      (e) => { clearTimeout(timer); parar(); reject(e); },
    );
  });
}

export function onProgresso(fn) {
  ouvintesProgresso.add(fn);
  return () => ouvintesProgresso.delete(fn);
}

// Carrega o modelo no celular (baixa só na 1ª vez). Promessa ÚNICA: antes, uma 2ª chamada
// (outra foto) sobrescrevia a 1ª, e o prazo da 1ª derrubava o worker da 2ª.
let preparo = null;
export function prepararCelular() {
  if (preparo) return preparo;
  const w = obterWorker();
  preparo = new Promise((resolve, reject) => {
    pendentes.set('iniciar', { resolve, reject });
    w.postMessage({ tipo: 'iniciar' });
  });
  preparo.catch(() => { preparo = null; });
  return preparo;
}

// O aluno fechou a tela ou pulou: para um download do modelo que ainda está em andamento
// (antes ele continuava gastando os dados do celular em segundo plano).
export function cancelarPreparo() {
  if (worker && !modeloJaBaixado()) descartarWorker(CANCELADO);
}

// Precisa baixar o modelo (~85 MB) antes de analisar no celular?
export const precisaBaixar = () => celularSuporta() && !modeloJaBaixado() && getModo() !== 'servidor';
// Dados móveis / economia de dados ligada (quando o navegador informa).
export function conexaoEconomica() {
  const c = navigator.connection;
  if (!c) return false;
  return !!c.saveData || c.type === 'cellular' || ['slow-2g', '2g', '3g'].includes(c.effectiveType);
}

// A foto é preparada AQUI (canvas da tela principal) e o worker recebe só os números.
function reconhecerNoCelular(canvas) {
  const w = obterWorker();
  const id = ++seq;
  const { pixels, n } = pixelsDosRecortes(canvas);
  return new Promise((resolve, reject) => {
    pendentes.set(id, { resolve, reject });
    w.postMessage({ tipo: 'reconhecer', id, pixels, n }, [pixels.buffer]);
  });
}

async function reconhecerNoServidor(blob) {
  const res = await api.reconhecerFoto(blob);
  if (res.error) throw new Error(res.message);
  return { resultado: res.data };
}

// Ponto único usado pela tela. onEstado recebe 'preparando' | 'analisando'.
// blob → usado no modo servidor; canvas → usado no celular (preparo local).
// Prazos do preparo no celular:
//  - modelo baixando: 30 s sem nenhum avanço = travou;
//  - modelo já baixado (≥ 99%): o motor WebAssembly (~27 MB, sem aviso de progresso) ainda
//    precisa baixar e iniciar — 2 min, para internet lenta não ser confundida com travamento.
const PRAZO_PREPARO = (p) => (p && p.pct >= 99 ? 120000 : 30000);
const CANCELADO = 'cancelado';

// `vivo()` (opcional) diz se a tela ainda quer o resultado; se não, nada vai ao servidor.
export async function reconhecerFoto(blob, { onEstado, canvas, vivo = () => true } = {}) {
  const modo = getModo();
  const usarCelular = !!canvas && (modo === 'celular' || (modo === 'auto' && celularSuporta()));
  if (usarCelular) {
    try {
      if (!modeloJaBaixado()) { onEstado?.('preparando'); }
      // Download parado ou análise acima de 25 s = travou: usa o servidor.
      await comLimite(prepararCelular(), PRAZO_PREPARO, 'O download do modelo parou.', { progresso: true });
      if (!vivo()) throw new Error(CANCELADO);
      onEstado?.('analisando');
      const r = await comLimite(reconhecerNoCelular(canvas), 25000, 'A análise no celular demorou demais.');
      return { ...r.resultado, onde: 'celular', ms: r.ms, vetor: r.vetor };
    } catch (err) {
      if (modo === 'celular' || !vivo()) throw err;
      // Servidor que não reconhece: ir até ele só daria outro erro (e mais espera).
      if (storage.get(CHAVE_SERVIDOR) === null) await atualizarRecursos();
      if (!servidorReconhece()) throw new Error(`${err.message || 'Não consegui analisar no celular.'} Adicione os alimentos manualmente.`);
      console.warn('Reconhecimento no celular falhou; usando o servidor.', err);
    }
  }
  if (!vivo()) throw new Error(CANCELADO);
  if (storage.get(CHAVE_SERVIDOR) === null) await atualizarRecursos();
  if (!servidorReconhece()) {
    throw new Error('Este aparelho não consegue analisar fotos sozinho. Use a análise com IA ou adicione os alimentos manualmente.');
  }
  onEstado?.('analisando');
  const r = await reconhecerNoServidor(blob);
  return { ...r.resultado, onde: 'servidor' };
}
