// =============================================
//  Gera os dados do contador de calorias
//  Uso: npm run nutricao:build   (precisa do modelo: npm run nutricao:modelo -- --texto)
//
//  Saída em data/nutricao/gerado/ (servido pelo Express em /nutricao):
//    alimentos.json  — TACO completa (busca manual) + catálogo de rótulos com porções
//    rotulos.bin     — vetores de texto do CLIP para cada rótulo (Float32, já normalizados)
//
//  Os vetores de texto são calculados AQUI, uma vez, no computador do desenvolvedor.
//  Assim o celular só baixa a parte de VISÃO do modelo (metade do tamanho).
// =============================================

const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..', '..');
const SAIDA = path.join(RAIZ, 'data', 'nutricao', 'gerado');
const rotulos = require('../../data/nutricao/rotulos');
const { NAO_COMIDA } = rotulos;

// Modelos de frase do CLIP (média de vários melhora o acerto — técnica do artigo original).
const MODELOS_COMIDA = ['a photo of {}, a type of food.', 'a close-up photo of {}.', 'a plate of {}.', 'a photo of a meal with {}.'];
const MODELOS_OUTROS = ['a photo of {}.', 'a blurry photo of {}.'];

function lerCsv(arquivo) {
  // `arquivo` é sempre um nome fixo deste script (tabela TACO), nunca entrada de usuário.
  // nosemgrep: javascript.lang.security.audit.path-traversal.path-join-resolve-traversal.path-join-resolve-traversal
  const linhas = fs.readFileSync(path.join(RAIZ, 'data', 'taco', arquivo), 'utf8').trim().split(/\r?\n/);
  const cab = linhas.shift().split(',');
  return linhas.map((l) => {
    const cols = [];
    let atual = '';
    let aspas = false;
    for (const ch of l) {
      if (ch === '"') { aspas = !aspas; continue; }
      if (ch === ',' && !aspas) { cols.push(atual); atual = ''; continue; }
      atual += ch;
    }
    cols.push(atual);
    return Object.fromEntries(cab.map((c, i) => [c, cols[i]]));
  });
}

const num = (v) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

function montarTaco() {
  const nutr = new Map(lerCsv('nutrients.csv').map((n) => [n.foodId, n]));
  return lerCsv('food.csv').map((f) => {
    const n = nutr.get(f.id) || {};
    return {
      id: Number(f.id),
      nome: f.name.trim().replace(/\s+/g, ' '),
      kcal: num(n.kcal),
      proteina: num(n.protein),
      carbo: num(n.carbohydrates),
      gordura: num(n.lipids),
      fibra: num(n.dietaryFiber),
    };
  });
}

async function vetoresDeTexto(grupos) {
  const { env, AutoTokenizer, CLIPTextModelWithProjection } = await import('@huggingface/transformers');
  env.localModelPath = path.join(RAIZ, 'models') + path.sep;
  env.allowRemoteModels = false;
  const MODELO = 'Xenova/clip-vit-base-patch32';
  const tokenizer = await AutoTokenizer.from_pretrained(MODELO);
  const modelo = await CLIPTextModelWithProjection.from_pretrained(MODELO, { dtype: 'q8' });

  const saida = [];
  for (const frases of grupos) {
    const entrada = tokenizer(frases, { padding: true, truncation: true });
    const { text_embeds } = await modelo(entrada);
    const [qtd, dim] = text_embeds.dims;
    const media = new Float32Array(dim);
    for (let i = 0; i < qtd; i += 1) {
      // normaliza cada frase antes da média
      let norma = 0;
      for (let d = 0; d < dim; d += 1) norma += text_embeds.data[i * dim + d] ** 2;
      norma = Math.sqrt(norma);
      for (let d = 0; d < dim; d += 1) media[d] += text_embeds.data[i * dim + d] / norma;
    }
    let n2 = 0;
    for (let d = 0; d < dim; d += 1) n2 += media[d] ** 2;
    n2 = Math.sqrt(n2);
    for (let d = 0; d < dim; d += 1) media[d] /= n2;
    saida.push(media);
  }
  return saida;
}

(async () => {
  const taco = montarTaco();
  const porId = new Map(taco.map((t) => [t.id, t]));

  // Valida o catálogo: todo rótulo precisa de nutrição (TACO ou valor manual).
  for (const r of rotulos) {
    if (r.taco != null) {
      const t = porId.get(r.taco);
      if (!t) throw new Error(`Rótulo ${r.id}: id TACO ${r.taco} não existe.`);
      if (t.kcal == null) throw new Error(`Rótulo ${r.id}: TACO ${r.taco} (${t.nome}) não tem calorias — use "manual".`);
    } else if (!r.manual) {
      throw new Error(`Rótulo ${r.id}: sem TACO e sem valores manuais.`);
    }
  }

  const frasesComida = rotulos.map((r) => r.en.flatMap((nome) => MODELOS_COMIDA.map((m) => m.replace('{}', nome))));
  const frasesOutros = NAO_COMIDA.map((nome) => MODELOS_OUTROS.map((m) => m.replace('{}', nome)));

  console.log(`Calculando vetores de ${rotulos.length} alimentos + ${NAO_COMIDA.length} "não comida"...`);
  const vetores = await vetoresDeTexto([...frasesComida, ...frasesOutros]);
  const dim = vetores[0].length;
  const bin = new Float32Array(vetores.length * dim);
  vetores.forEach((v, i) => bin.set(v, i * dim));

  fs.mkdirSync(SAIDA, { recursive: true });
  fs.writeFileSync(path.join(SAIDA, 'rotulos.bin'), Buffer.from(bin.buffer));

  const json = {
    versao: 1,
    geradoEm: new Date().toISOString(),
    modelo: 'Xenova/clip-vit-base-patch32',
    dim,
    escala: 100, // logit_scale do CLIP
    naoComida: NAO_COMIDA.length,
    fontes: [
      'TACO — Tabela Brasileira de Composição de Alimentos, 4ª ed., NEPA/UNICAMP, 2011.',
      'Open Food Facts (produtos por código de barras) — dados sob licença ODbL.',
    ],
    rotulos: rotulos.map(({ en, ...r }) => r),
    taco,
  };
  fs.writeFileSync(path.join(SAIDA, 'alimentos.json'), JSON.stringify(json));
  console.log(`OK: ${rotulos.length} rótulos, ${taco.length} alimentos TACO → data/nutricao/gerado/`);
})().catch((err) => {
  console.error('Erro:', err.message);
  process.exit(1);
});
