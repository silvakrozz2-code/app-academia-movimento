// =============================================
import { emojiDoAlimento } from '../components/Emoji.jsx';
//  Tabela de alimentos (TACO + catálogo) e cálculo de nutrientes
// =============================================
// A conta é exata: nutrientes por 100 g × gramas ÷ 100.
// O que é ESTIMATIVA é a porção (a foto não sabe o peso) — o aluno ajusta.
// =============================================

let cache = null;

export function carregarAlimentos() {
  if (!cache) {
    cache = fetch('/nutricao/alimentos.json')
      .then((r) => { if (!r.ok) throw new Error('Tabela de alimentos indisponível.'); return r.json(); })
      .then((d) => ({
        ...d,
        rotuloPorId: new Map(d.rotulos.map((r) => [r.id, r])),
        tacoPorId: new Map(d.taco.map((t) => [t.id, t])),
      }));
    cache.catch(() => { cache = null; });
  }
  return cache;
}

const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
let chaveSeq = 0;
const novaChave = () => `i${Date.now().toString(36)}${(chaveSeq += 1)}`;

// Nome amigável a partir do nome da TACO ("Frango, peito, sem pele, grelhado" → "Frango peito sem pele grelhado")
export const nomeTaco = (nome) => nome.replace(/,\s*/g, ' ').replace(/\s+/g, ' ').trim();

// Item a partir do reconhecimento por foto (rótulo do catálogo).
export function itemDeRotulo(dados, id, confianca = null) {
  const rot = dados.rotuloPorId.get(id);
  if (!rot) return null;
  const t = rot.taco != null ? dados.tacoPorId.get(rot.taco) : null;
  const por100 = t
    ? { kcal: t.kcal, proteina: t.proteina, carbo: t.carbo, gordura: t.gordura }
    : rot.manual;
  return {
    chave: novaChave(),
    ref: rot.id,
    nome: rot.nome,
    emoji: emojiDoAlimento(rot.id),
    fonte: t ? 'TACO' : 'valor médio',
    aproximado: !t,
    embalado: !!rot.embalado,
    por100,
    porcao: rot.porcao,
    qtd: 1,
    gramas: rot.porcao.g,
    confianca,
    ativo: confianca == null || confianca >= 0.15,
  };
}

// Item a partir da busca manual na TACO.
export function itemDeTaco(t) {
  return {
    chave: novaChave(),
    ref: `taco-${t.id}`,
    nome: nomeTaco(t.nome),
    emoji: emojiDoAlimento(null, t.nome),
    fonte: 'TACO',
    por100: { kcal: t.kcal, proteina: t.proteina, carbo: t.carbo, gordura: t.gordura },
    porcao: { medida: 'porção de 100 g', g: 100 },
    qtd: 1,
    gramas: 100,
    ativo: true,
  };
}

// ─── Unidades "de gente": o aluno pensa em "2 quadradinhos", não em "17 g" ───

// Unidades oferecidas ao trocar a porção de um item.
export const UNIDADES_COMUNS = ['unidade', 'fatia', 'pedaço', 'quadradinho', 'tablete', 'biscoito', 'colher de sopa', 'colher de servir', 'copo', 'xícara', 'porção'];

const limparUnidade = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 30);
// "quadradinhos" → "quadradinho" (a tela mostra "2 quadradinho"… igual às demais medidas do app).
const singular = (s) => s.replace(/(ões)$/, 'ão').replace(/(ães)$/, 'ão').replace(/([^s])s$/, '$1');

// Porção da embalagem: "1 tablete (25 g)", "3 quadradinhos (17g)", "2 biscoitos (30 g)".
// Devolve { porcao: { medida, g por unidade }, qtd } ou null se não houver unidade contável.
export function porcaoDeEmbalagem(texto, gramas) {
  const g = Number(gramas);
  if (!texto || !Number.isFinite(g) || g <= 0) return null;
  const t = String(texto).trim();
  // "1 tablete (25 g)" ou, comum nos rótulos brasileiros, "30 g (2 unidades)".
  const regras = [
    /^(\d+(?:[.,]\d+)?)\s+([a-zà-ú][a-zà-ú\s-]*?)\s*\(/i,
    /^\d+(?:[.,]\d+)?\s*(?:g|gr|ml)\s*\(\s*(\d+(?:[.,]\d+)?)\s+([a-zà-ú][a-zà-ú\s-]*?)\s*\)/i,
  ];
  for (const r of regras) {
    const m = t.match(r);
    if (!m) continue;
    const n = Number(m[1].replace(',', '.'));
    const medida = singular(limparUnidade(m[2]));
    if (!n || n <= 0 || n > 100 || !medida || /^(g|gr|grama|ml|porç)/.test(medida)) continue;
    return { porcao: { medida, g: Math.round((g / n) * 10) / 10 }, qtd: n };
  }
  return null;
}

// Troca a unidade de um item mantendo o total em gramas (arredondado a ½ unidade).
export function trocarPorcao(item, medida, gPorUnidade) {
  const g = Math.min(5000, Math.max(0.1, Number(gPorUnidade) || 0));
  if (!g || !limparUnidade(medida)) return item;
  const qtd = Math.max(0.5, Math.round(((item.gramas || g) / g) * 2) / 2);
  return { ...item, porcao: { medida: limparUnidade(medida), g }, qtd, gramas: Math.min(5000, Math.round(qtd * g)) };
}

// Item a partir do código de barras (Open Food Facts ou cadastro de aluno).
export function itemDeProduto(p) {
  const emb = p.porcao?.g ? porcaoDeEmbalagem(p.porcao.medida, p.porcao.g) : null;
  const porcao = emb ? emb.porcao : p.porcao?.g ? p.porcao : { medida: 'porção de 100 g', g: 100 };
  const qtd = emb ? emb.qtd : 1;
  return {
    chave: novaChave(),
    ref: `off-${p.codigo}`,
    nome: [p.nome, p.marca].filter(Boolean).join(' · '),
    emoji: emojiDoAlimento(null, p.nome),
    fonte: p.fonte === 'Alunos da academia' ? 'cadastrado por aluno' : 'Open Food Facts',
    imagem: p.imagem,
    por100: { kcal: p.kcal, proteina: p.proteina, carbo: p.carbo, gordura: p.gordura },
    porcao,
    qtd,
    gramas: Math.round(qtd * porcao.g),
    ativo: true,
  };
}

// Item digitado pelo aluno (valores da embalagem) ou estimado pela análise detalhada.
// Opcional: unidade + gramasUnidade (ex.: "quadradinho", 5) e quantidade (ex.: 4).
export function itemManual({ nome, kcal, gramas = 100, unidade = '', gramasUnidade = 0, quantidade = 0, proteina = null, carbo = null, gordura = null }) {
  // Mesmos tetos do servidor (5000 g e 10000 kcal por item), para o total da tela bater com o salvo.
  const g = Math.min(5000, Math.max(1, Number(gramas) || 100));
  const k = Math.min(10000, Math.max(0, Number(kcal) || 0));
  // Proteína/carbo/gordura daquela quantidade (a análise detalhada estima) → por 100 g.
  const por100g = (v) => (v == null || !Number.isFinite(Number(v)) ? null : (Number(v) / g) * 100);
  const u = singular(limparUnidade(unidade)); // a tela põe no plural quando precisa
  const gu = Number(gramasUnidade) > 0 ? Math.min(5000, Number(gramasUnidade)) : 0;
  let porcao = { medida: `porção de ${g} g`, g };
  let qtd = 1;
  if (u && gu) { // ex.: 4 quadradinhos de 5 g
    porcao = { medida: u, g: gu };
    qtd = Number(quantidade) > 0 ? Math.round(Number(quantidade) * 2) / 2 : Math.max(0.5, Math.round((g / gu) * 2) / 2);
  } else if (u) { // "1 tablete" = a quantidade digitada
    porcao = { medida: u, g };
  }
  return {
    chave: novaChave(),
    ref: 'manual',
    nome: nome || 'Alimento',
    emoji: emojiDoAlimento(null, nome || ''),
    fonte: 'digitado',
    por100: { kcal: (k / g) * 100, proteina: por100g(proteina), carbo: por100g(carbo), gordura: por100g(gordura) },
    porcao,
    qtd,
    gramas: Math.min(5000, Math.round(qtd * porcao.g)),
    ativo: true,
  };
}

export function nutrientes(item) {
  const f = (item.gramas || 0) / 100;
  const p = item.por100 || {};
  return {
    kcal: Math.round((p.kcal || 0) * f),
    proteina: r1((p.proteina || 0) * f),
    carbo: r1((p.carbo || 0) * f),
    gordura: r1((p.gordura || 0) * f),
  };
}

export function totais(itens) {
  return itens.filter((i) => i.ativo).reduce((a, i) => {
    const n = nutrientes(i);
    return { kcal: a.kcal + n.kcal, proteina: r1(a.proteina + n.proteina), carbo: r1(a.carbo + n.carbo), gordura: r1(a.gordura + n.gordura) };
  }, { kcal: 0, proteina: 0, carbo: 0, gordura: 0 });
}

const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Busca local (sem internet): catálogo primeiro, depois TACO.
export function buscar(dados, termo) {
  const q = semAcento(termo.trim());
  if (q.length < 2) return [];
  const partes = q.split(/\s+/);
  const bate = (nome) => partes.every((p) => semAcento(nome).includes(p));
  const rotulos = dados.rotulos.filter((r) => bate(r.nome)).map((r) => ({ tipo: 'rotulo', id: r.id, nome: r.nome, sub: r.porcao.medida }));
  const taco = dados.taco.filter((t) => t.kcal != null && bate(t.nome))
    .sort((a, b) => a.nome.length - b.nome.length)
    .slice(0, 25)
    .map((t) => ({ tipo: 'taco', id: t.id, nome: nomeTaco(t.nome), sub: `${Math.round(t.kcal)} kcal / 100 g` }));
  return [...rotulos, ...taco].slice(0, 30);
}

export const confiancaRotulo = (c) => (c == null ? null : c >= 0.35 ? 'alta' : c >= 0.18 ? 'média' : 'baixa');

export function tipoPelaHora(d = new Date()) {
  const h = d.getHours();
  if (h < 10) return 'cafe';
  if (h < 15) return 'almoco';
  if (h < 18) return 'lanche';
  return 'jantar';
}

export const TIPOS = [
  ['cafe', 'Café'],
  ['almoco', 'Almoço'],
  ['lanche', 'Lanche'],
  ['jantar', 'Jantar'],
  ['outro', 'Outro'],
];
