// =============================================
//  Aprendizado com as correções do aluno
// =============================================
// Só aprende quando o aluno CORRIGE um resultado (salvar sem mexer não conta, para o
// app não reforçar os próprios erros). Guarda neste aparelho, por conta, um resumo
// numérico da foto (nunca a foto) e o que era de verdade, com as porções.
// =============================================

const MAX = 150;
// Calibrado em 1.684 fotos: alimentos diferentes quase nunca passam de 0,81.
const LIMIAR = 0.85;
const chave = (uid) => `mv_nutri_aprendido_${uid}`;

function ler(uid) {
  try { return JSON.parse(localStorage.getItem(chave(uid)) || '[]'); } catch { return []; }
}

// 512 números em 1 byte cada: ~700 caracteres por exemplo.
function comprimir(v) {
  let n = 0;
  for (let i = 0; i < v.length; i += 1) n += v[i] * v[i];
  n = Math.sqrt(n) || 1;
  const b = new Int8Array(v.length);
  for (let i = 0; i < v.length; i += 1) b[i] = Math.max(-127, Math.min(127, Math.round((v[i] / n) * 508)));
  return btoa(String.fromCharCode(...new Uint8Array(b.buffer)));
}

function expandir(txt) {
  const bin = atob(txt);
  const b = new Int8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) b[i] = (bin.charCodeAt(i) << 24) >> 24;
  const v = new Float32Array(b.length);
  let n = 0;
  for (let i = 0; i < b.length; i += 1) { v[i] = b[i]; n += b[i] * b[i]; }
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < v.length; i += 1) v[i] /= n;
  return v;
}

function similaridade(a, b) {
  let s = 0; let n = 0;
  for (let i = 0; i < a.length; i += 1) n += a[i] * a[i];
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < a.length; i += 1) s += (a[i] / n) * b[i];
  return s;
}

// Prato já corrigido antes por este aluno? Devolve os itens certos (ou null).
export function exemploParecido(uid, vetor) {
  if (!uid || !vetor) return null;
  let melhor = null; let nota = LIMIAR;
  for (const ex of ler(uid)) {
    const s = similaridade(vetor, expandir(ex.v));
    if (s >= nota) { nota = s; melhor = ex; }
  }
  return melhor ? melhor.itens : null;
}

export function aprender(uid, vetor, itens) {
  if (!uid || !vetor || !itens.length) return;
  const lista = ler(uid);
  lista.push({ v: comprimir(vetor), itens });
  try { localStorage.setItem(chave(uid), JSON.stringify(lista.slice(-MAX))); } catch { /* sem espaço: segue sem aprender */ }
}
