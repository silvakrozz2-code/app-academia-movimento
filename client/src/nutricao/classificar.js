// =============================================
//  Classificação dos alimentos a partir dos vetores do CLIP
//  Código puro (sem dependências) — usado no celular (Web Worker) E no servidor
//  (services/nutricaoService.js importa este mesmo arquivo), para os dois
//  caminhos darem exatamente o mesmo resultado.
// =============================================

// Recortes da foto: imagem inteira + centro + grade 3×3 (com sobreposição).
// Num prato, cada recorte "enxerga" melhor um alimento diferente (a farofa num canto,
// o bife no outro) — é o que permite sugerir vários itens sem um modelo de detecção.
const GRADE = [0, 0.3, 0.6].flatMap((y) => [0, 0.3, 0.6].map((x) => [x, y, 0.4, 0.4]));
export const RECORTES = [
  [0, 0, 1, 1],
  [0.15, 0.15, 0.7, 0.7],
  ...GRADE,
];

// Quantos itens de cada grupo podem aparecer juntos (evita "feijão carioca + feijão preto").
const MAX_POR_GRUPO = { arroz: 1, feijao: 1, base: 2, proteina: 2, salada: 3, fruta: 3, bebida: 1, prato: 1 };
const MAX_ITENS = 6;
const GRUPOS_EXIGENTES = new Set(['fruta', 'bebida', 'doce', 'lanche', 'acomp', 'prato']);
const LIMIAR_ITEM = 0.1;      // probabilidade mínima para sugerir um alimento
const LIMIAR_COMIDA = 0.06;   // abaixo disso no melhor alimento → "não achei comida"

function normalizar(v) {
  let n = 0;
  for (let i = 0; i < v.length; i += 1) n += v[i] * v[i];
  n = Math.sqrt(n) || 1;
  const out = new Float32Array(v.length);
  for (let i = 0; i < v.length; i += 1) out[i] = v[i] / n;
  return out;
}

function softmax(xs) {
  const max = Math.max(...xs);
  const ex = xs.map((x) => Math.exp(x - max));
  const s = ex.reduce((a, b) => a + b, 0);
  return ex.map((e) => e / s);
}

// Filtro "é comida?" treinado com 3.000 fotos (Food-5K): regressão logística sobre o vetor
// da foto inteira (data/nutricao/gerado/filtro-comida.json). Na avaliação com fotos que o
// treino nunca viu: 99,6% de acerto (a regra antiga, por texto, acertava 78%) e recusou
// todos os prints de tela testados. Retorna a probabilidade de ser comida (0–1).
export function probComida(vetorInteira, filtro) {
  const v = normalizar(vetorInteira);
  let z = filtro.b;
  for (let i = 0; i < v.length; i += 1) z += filtro.escala * v[i] * filtro.w[i];
  return 1 / (1 + Math.exp(-z));
}

const filtroValido = (f) => !!f && Array.isArray(f.w) && Number.isFinite(f.b) && Number.isFinite(f.limite) && Number.isFinite(f.escala);

/**
 * @param {Float32Array[]} imagens   vetores de imagem (um por recorte, na ordem de RECORTES)
 * @param {Float32Array}   textos    matriz achatada (rótulos × dim), já normalizada
 * @param {object}         meta      { dim, escala, rotulos: [...], naoComida }
 * @param {object}         [filtro]  filtro-comida.json; sem ele, vale a regra antiga (por texto)
 * @param {object}         [treinado] rotulos-treinados.json: pesos POR ALIMENTO aprendidos com
 *                         fotos reais. Na validação, o 1º palpite certo foi de 35% (só texto)
 *                         para 59% (treinado + 0,3×texto). Sem o arquivo, vale só o texto.
 */
export function classificar(imagens, textos, meta, filtro = null, treinado = null) {
  const { dim, escala, rotulos } = meta;
  const nComida = rotulos.length;
  const nTotal = textos.length / dim;

  const probsPorRecorte = imagens.map((img) => {
    const v = normalizar(img);
    const logits = new Array(nTotal);
    for (let r = 0; r < nTotal; r += 1) {
      let s = 0;
      const base = r * dim;
      for (let d = 0; d < dim; d += 1) s += textos[base + d] * v[d];
      logits[r] = s * escala;
    }
    return softmax(logits);
  });

  // Foto inteira decide se é comida; os recortes ajudam a achar os vários itens do prato.
  const inteira = probsPorRecorte[0];
  let massaNaoComida = 0;
  for (let r = nComida; r < nTotal; r += 1) massaNaoComida += inteira[r];

  // Recortes do maior para o menor. Pede que DOIS recortes concordem: um recorte isolado
  // costuma "ver" coisa que não existe (suco de laranja num pedaço de arroz).
  // Itens que raramente acompanham o prato (doce, bebida, fruta...) precisam de três recortes.
  const agregar = (porRecorte, i, exigente) => {
    const r = porRecorte.slice(1).map((p) => p[i]).sort((a, b) => b - a);
    let conf = Math.max(porRecorte[0][i], (r[0] + r[1]) / 2);
    if (exigente) conf = Math.max(porRecorte[0][i], Math.min(conf, (r[0] + r[1] + r[2]) / 3));
    return conf;
  };

  // Pesos treinados com fotos reais (quando existem): probabilidade por alimento, por recorte.
  const temTreinado = !!treinado && Array.isArray(treinado.w) && treinado.w.length === nComida
    && Array.isArray(treinado.w[0]) && treinado.w[0].length === dim;
  const probsTreinado = temTreinado ? imagens.map((img) => {
    const v = normalizar(img);
    return treinado.w.map((w, c) => {
      let z = treinado.b[c];
      for (let d = 0; d < dim; d += 1) z += treinado.escala * w[d] * v[d];
      return 1 / (1 + Math.exp(-z));
    });
  }) : null;

  const pontuacao = rotulos.map((rot, i) => {
    const exigente = GRUPOS_EXIGENTES.has(rot.grupo);
    const confTexto = agregar(probsPorRecorte, i, exigente);
    // O treinado manda; o texto entra como desempate (foi a mistura que venceu na validação).
    const conf = temTreinado
      ? Math.min(0.99, agregar(probsTreinado, i, exigente) + 0.3 * confTexto)
      : confTexto;
    // Nota só da FOTO INTEIRA: os pesos treinados foram ajustados com fotos inteiras. Nos
    // recortes ampliados, texturas claras (mandioca, pepino, melão) pontuavam alto demais e
    // "roubavam" o 1º lugar. Medido: 1º palpite certo 43% → 48%.
    const confFull = temTreinado ? Math.min(0.99, probsTreinado[0][i] + 0.3 * confTexto) : confTexto;
    return { id: rot.id, grupo: rot.grupo, confianca: conf, confTexto, confFull };
  }).sort((a, b) => b.confianca - a.confianca);

  // O 1º item vem da foto inteira; os recortes continuam achando os itens extras do prato.
  if (temTreinado) {
    let k = 0;
    pontuacao.forEach((p, j) => { if (p.confFull > pontuacao[k].confFull) k = j; });
    const [melhor] = pontuacao.splice(k, 1);
    melhor.confianca = Math.max(melhor.confianca, melhor.confFull);
    pontuacao.unshift(melhor);
  }

  const usarFiltro = filtroValido(filtro) && filtro.w.length === imagens[0].length;
  const pComida = usarFiltro ? probComida(imagens[0], filtro) : null;
  const ehComida = usarFiltro
    ? pComida >= filtro.limite
    : massaNaoComida < 0.5 && pontuacao[0].confianca >= LIMIAR_COMIDA;

  // A escala treinada (0–1 por alimento) é mais "generosa" que a antiga (softmax):
  // o corte de sugestões sobe, e o número mostrado é convertido para a escala que a tela
  // espera (selo alta ≥ 0.35 / média ≥ 0.18).
  const limiarItem = temTreinado ? 0.45 : LIMIAR_ITEM;
  const confSaida = (c) => Number((temTreinado ? c * 0.5 : c).toFixed(3));

  const contagem = {};
  const itens = [];
  for (const p of pontuacao) {
    if (itens.length >= MAX_ITENS) break;
    if (itens.length > 0 && p.confianca < limiarItem) break;
    // Na regra treinada, item EXTRA também precisa de apoio da regra de texto:
    // as notas treinadas não são comparáveis entre si quando a foto é de um item só
    // (uma coxinha dispara "pudim 0.87"), e o softmax do texto corta esse lixo.
    if (temTreinado && itens.length > 0 && p.confTexto < LIMIAR_ITEM) continue;
    const max = MAX_POR_GRUPO[p.grupo] ?? 2;
    if ((contagem[p.grupo] || 0) >= max) continue;
    contagem[p.grupo] = (contagem[p.grupo] || 0) + 1;
    itens.push({ id: p.id, confianca: confSaida(p.confianca) });
  }

  const escolhidos = new Set(itens.map((i) => i.id));
  const alternativas = pontuacao.filter((p) => !escolhidos.has(p.id)).slice(0, 8)
    .map((p) => ({ id: p.id, confianca: confSaida(p.confianca) }));

  return { comida: ehComida, probComida: pComida === null ? null : Number(pComida.toFixed(3)), naoComida: Number(massaNaoComida.toFixed(3)), itens: ehComida ? itens : [], alternativas: ehComida ? alternativas : pontuacao.slice(0, 8).map((p) => ({ id: p.id, confianca: confSaida(p.confianca) })) };
}

// Converte o Buffer/ArrayBuffer do rotulos.bin em Float32Array.
export function lerVetores(buffer) {
  const ab = buffer instanceof ArrayBuffer ? buffer : buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  return new Float32Array(ab);
}
