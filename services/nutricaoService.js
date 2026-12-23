// =============================================
//  SERVICE — Contador de calorias (API própria, gratuita)
// =============================================
// - reconhecer(imagem): roda o modelo CLIP AQUI no servidor (caminho alternativo para
//   celulares que não conseguem rodar o modelo localmente). Nenhum serviço externo;
//   a imagem fica só na memória durante a análise e NÃO é gravada.
// - buscarAlimentos(q): busca na TACO + catálogo.
// - produto(codigo): código de barras → Open Food Facts (gratuito, sem chave), com
//   cópia no nosso banco para cada produto ser consultado lá uma única vez.
// =============================================

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { db } = require('../config/firebase');

const RAIZ = path.join(__dirname, '..');
const GERADO = path.join(RAIZ, 'data', 'nutricao', 'gerado');
const MODELO = 'Xenova/clip-vit-base-patch32';
const OFF_UA = process.env.OFF_USER_AGENT || 'MovimentoAcademia/1.0 (app de academia; contato via site)';
const PRODUTOS = 'produtos';
const FONTE_ALUNOS = 'Alunos da academia';
// Quem cadastrou o produto fica só no banco: o app não precisa (nem deve) ver o id de outro aluno.
const semAutor = ({ cadastradoPor, ...resto } = {}) => resto;
const NAO_ENCONTRADO_TTL = 7 * 24 * 3600 * 1000; // tenta de novo depois de 7 dias

const erro = (msg, statusCode) => Object.assign(new Error(msg), { statusCode });
const normalizar = (s = '') => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

let dados = null;
function carregarDados() {
  if (dados) return dados;
  const arq = path.join(GERADO, 'alimentos.json');
  if (!fs.existsSync(arq)) throw erro('Dados do contador ainda não foram gerados. Rode: npm run nutricao:build', 503);
  const meta = JSON.parse(fs.readFileSync(arq, 'utf8'));
  const bin = fs.readFileSync(path.join(GERADO, 'rotulos.bin'));
  const textos = new Float32Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
  // Filtro "é comida?" treinado (opcional: sem ele, vale a regra antiga).
  const arqFiltro = path.join(GERADO, 'filtro-comida.json');
  const filtro = fs.existsSync(arqFiltro) ? JSON.parse(fs.readFileSync(arqFiltro, 'utf8')) : null;
  // Pesos por alimento treinados com fotos reais (opcional).
  const arqTreinado = path.join(GERADO, 'rotulos-treinados.json');
  const treinado = fs.existsSync(arqTreinado) ? JSON.parse(fs.readFileSync(arqTreinado, 'utf8')) : null;
  dados = { meta, textos, filtro, treinado };
  return dados;
}

// Modelo carregado sob demanda (só na 1ª foto analisada pelo servidor) e mantido na memória.
let motor = null;
async function carregarMotor() {
  if (motor) return motor;
  motor = (async () => {
    // Na Vercel o modelo (~150 MB) não cabe na função: lá a análise é sempre no celular.
    if (process.env.VERCEL) throw erro('Este servidor não analisa fotos. Use a análise com IA ou adicione os alimentos manualmente.', 503);
    const dir = path.join(RAIZ, 'models', MODELO, 'onnx', 'vision_model_quantized.onnx');
    if (!fs.existsSync(dir)) throw erro('Modelo não encontrado. Rode: npm run nutricao:modelo', 503);
    // Nome montado em tempo de execução: assim o empacotador da Vercel não arrasta a biblioteca
    // (e o onnxruntime-node, centenas de MB) para dentro da função.
    const pacote = ['@huggingface', 'transformers'].join('/');
    const tf = await import(pacote);
    tf.env.localModelPath = path.join(RAIZ, 'models') + path.sep;
    tf.env.allowRemoteModels = false;
    const [processor, modelo, cls] = await Promise.all([
      tf.AutoProcessor.from_pretrained(MODELO),
      tf.CLIPVisionModelWithProjection.from_pretrained(MODELO, { dtype: 'q8' }),
      import(pathToFileURL(path.join(RAIZ, 'client', 'src', 'nutricao', 'classificar.js')).href),
    ]);
    return { tf, processor, modelo, cls };
  })();
  try {
    return await motor;
  } catch (e) {
    motor = null; // permite tentar de novo
    throw e;
  }
}

class NutricaoService {
  async reconhecer(buffer) {
    if (!buffer || !buffer.length) throw erro('Envie uma imagem.', 400);
    const { meta, textos, filtro, treinado } = carregarDados();
    const { tf, processor, modelo, cls } = await carregarMotor();

    let imagem;
    try {
      imagem = await tf.RawImage.fromBlob(new Blob([buffer]));
    } catch {
      throw erro('Não consegui ler a imagem. Envie JPG, PNG ou WebP.', 400);
    }
    const { width: W, height: H } = imagem;
    const recortes = await Promise.all(cls.RECORTES.map(([x, y, w, h]) => (x === 0 && y === 0 && w === 1 && h === 1
      ? imagem
      : imagem.crop([Math.round(x * W), Math.round(y * H), Math.round((x + w) * W) - 1, Math.round((y + h) * H) - 1]))));

    const entradas = await processor(recortes);
    const { image_embeds } = await modelo(entradas);
    const [n, dim] = image_embeds.dims;
    const vetores = Array.from({ length: n }, (_, i) => image_embeds.data.slice(i * dim, (i + 1) * dim));
    return cls.classificar(vetores, textos, meta, filtro, treinado);
  }

  buscarAlimentos(q = '') {
    const { meta } = carregarDados();
    const termo = normalizar(q);
    if (termo.length < 2) return [];
    const partes = termo.split(/\s+/);
    return meta.taco
      .filter((t) => t.kcal != null && partes.every((p) => normalizar(t.nome).includes(p)))
      .sort((a, b) => a.nome.length - b.nome.length)
      .slice(0, 30);
  }

  // ─── Código de barras → Open Food Facts ─────
  async produto(codigo) {
    const cod = String(codigo || '').replace(/\D/g, '');
    if (cod.length < 8 || cod.length > 14) throw erro('Código de barras inválido.', 400);

    const ref = db.collection(PRODUTOS).doc(cod);
    const cache = await ref.get();
    if (cache.exists) {
      const c = cache.data();
      // Produto cadastrado por aluno: vale, mas de tempos em tempos tenta a base aberta
      // (se ela ganhar o produto, os dados oficiais substituem os digitados).
      if (c.encontrado && c.fonte === FONTE_ALUNOS) {
        const tentou = c.ultimaTentativaOFF ? Date.now() - new Date(c.ultimaTentativaOFF).getTime() : Infinity;
        if (tentou < NAO_ENCONTRADO_TTL) return { ...semAutor(c), codigo: cod, origem: 'alunos' };
        await ref.update({ ultimaTentativaOFF: new Date().toISOString() });
        try {
          // marcarNaoEncontrado=false: um "não existe" da base aberta NÃO apaga o cadastro do aluno.
          return await this._buscarNaBaseAberta(cod, false);
        } catch {
          return { ...semAutor(c), codigo: cod, origem: 'alunos' };
        }
      }
      if (c.encontrado) return { ...semAutor(c), codigo: cod, origem: 'cache' };
      if (Date.now() - new Date(c.consultadoEm).getTime() < NAO_ENCONTRADO_TTL) {
        throw erro('Produto não encontrado na base aberta. Digite os valores da embalagem.', 404);
      }
    }

    return this._buscarNaBaseAberta(cod, true);
  }

  // Consulta a Open Food Facts e grava o resultado no nosso banco.
  async _buscarNaBaseAberta(cod, marcarNaoEncontrado) {
    const ref = db.collection(PRODUTOS).doc(cod);
    const campos = 'product_name,product_name_pt,brands,quantity,serving_size,serving_quantity,nutriments,image_front_small_url';
    let res;
    try {
      res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${cod}.json?fields=${campos}`, {
        headers: { 'User-Agent': OFF_UA },
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw erro('Não consegui consultar a base de produtos agora. Tente de novo em instantes.', 503);
    }
    if (res.status === 429 || res.status === 503) throw erro('A base de produtos está ocupada. Tente de novo em instantes.', 503);
    const json = await res.json().catch(() => ({}));
    const p = json.product;
    const n = p?.nutriments || {};
    const kcal = n['energy-kcal_100g'] ?? (n.energy_100g != null ? n.energy_100g / 4.184 : null);

    if (!p || kcal == null) {
      if (marcarNaoEncontrado) await ref.set({ encontrado: false, consultadoEm: new Date().toISOString() });
      throw erro('Produto não encontrado na base aberta (ou sem tabela nutricional). Digite os valores da embalagem.', 404);
    }

    const produto = {
      encontrado: true,
      nome: p.product_name_pt || p.product_name || 'Produto',
      marca: (p.brands || '').split(',')[0].trim(),
      quantidade: p.quantity || '',
      porcao: p.serving_quantity ? { medida: p.serving_size || 'porção', g: Number(p.serving_quantity) } : null,
      kcal: Math.round(kcal),
      proteina: n.proteins_100g ?? null,
      carbo: n.carbohydrates_100g ?? null,
      gordura: n.fat_100g ?? null,
      imagem: p.image_front_small_url || null,
      fonte: 'Open Food Facts (ODbL)',
      consultadoEm: new Date().toISOString(),
    };
    await ref.set(produto);
    return { ...produto, codigo: cod, origem: 'openfoodfacts' };
  }

  // Produto que a base aberta não tem: o aluno digita os dados da embalagem e eles ficam
  // guardados PARA TODA A ACADEMIA, ligados ao código de barras. Dados oficiais, se um dia
  // existirem, têm prioridade (ver produto()); cadastro de aluno nunca sobrepõe os oficiais.
  async salvarProdutoAluno(usuarioId, codigo, { nome, kcal, gramas, unidade } = {}) {
    const cod = String(codigo || '').replace(/\D/g, '');
    if (cod.length < 8 || cod.length > 14) throw erro('Código de barras inválido.', 400);
    const nomeLimpo = String(nome || '').trim().slice(0, 60);
    if (nomeLimpo.length < 2) throw erro('Dê um nome ao produto (como está na embalagem).', 400);
    const g = Number(gramas);
    const k = Number(kcal);
    if (!Number.isFinite(g) || g < 1 || g > 5000) throw erro('Porção inválida (1 a 5000 g).', 400);
    if (!Number.isFinite(k) || k < 0 || k > 10000) throw erro('Calorias inválidas.', 400);
    const kcal100 = (k / g) * 100;
    // Sanidade: nem óleo puro passa de ~900 kcal por 100 g.
    if (kcal100 > 950) throw erro('Confira os valores: ficaram acima do máximo possível por 100 g.', 400);

    const ref = db.collection(PRODUTOS).doc(cod);
    const atual = await ref.get();
    if (atual.exists && atual.data().encontrado && atual.data().fonte !== FONTE_ALUNOS) {
      // Já há dados oficiais: não deixa sobrescrever.
      return { ...semAutor(atual.data()), codigo: cod, origem: 'cache' };
    }
    // Cadastro de OUTRO aluno: não deixa trocar (um aluno não pode "estragar" o produto de toda a
    // academia por brincadeira). Quem cadastrou pode corrigir o próprio.
    if (atual.exists && atual.data().encontrado && atual.data().fonte === FONTE_ALUNOS
      && atual.data().cadastradoPor && atual.data().cadastradoPor !== usuarioId) {
      return { ...semAutor(atual.data()), codigo: cod, origem: 'alunos' };
    }
    const produto = {
      encontrado: true,
      nome: nomeLimpo,
      marca: '',
      quantidade: '',
      // "1 tablete (25 g)" — no formato da embalagem, que o app já sabe ler e contar em tabletes.
      porcao: (() => {
        const u = String(unidade || '').trim().toLowerCase().replace(/[^a-zà-ú\s-]/gi, '').replace(/\s+/g, ' ').slice(0, 30);
        return u ? { medida: `1 ${u} (${Math.round(g)} g)`, g: Math.round(g) } : { medida: `porção de ${Math.round(g)} g`, g: Math.round(g) };
      })(),
      kcal: Math.round(kcal100),
      proteina: null,
      carbo: null,
      gordura: null,
      imagem: null,
      fonte: FONTE_ALUNOS,
      cadastradoPor: usuarioId,
      ultimaTentativaOFF: new Date().toISOString(),
      consultadoEm: new Date().toISOString(),
    };
    await ref.set(produto);
    return { ...semAutor(produto), codigo: cod, origem: 'alunos' };
  }
}

module.exports = new NutricaoService();
