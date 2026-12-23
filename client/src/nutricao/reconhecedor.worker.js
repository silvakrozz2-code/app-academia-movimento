// =============================================
//  Web Worker — reconhecimento de alimentos NO CELULAR
// =============================================
// Recebe a foto JÁ PREPARADA (números do tensor, feitos em preprocessar.js na tela
// principal) e só roda o modelo. Assim não depende de OffscreenCanvas (Safari/iPhone).
// O modelo (CLIP, licença MIT, ~85 MB) vem do próprio site (/models, CDN da Vercel — rápida);
// se faltar, cai para o Hugging Face. O motor WebAssembly vem do jsDelivr.
// Baixa uma vez só (fica no Cache Storage). A FOTO nunca sai do aparelho.
// =============================================

import { env, CLIPVisionModelWithProjection, Tensor } from '@huggingface/transformers';
import { classificar, lerVetores } from './classificar.js';

const MODELO = 'Xenova/clip-vit-base-patch32';
env.allowLocalModels = true;    // 1º: /models/ do próprio site (rápido)
env.localModelPath = '/models/';
env.allowRemoteModels = true;   // reserva: https://huggingface.co/Xenova/clip-vit-base-patch32 (lento no Brasil)
env.useBrowserCache = true; // guarda o modelo no Cache Storage: baixa uma vez só
// Mesma versão do onnxruntime-web instalado (injetada pelo vite.config.js)
env.backends.onnx.wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${__ORT_VERSION__}/dist/`;
env.backends.onnx.wasm.proxy = false;

let pronto = null;

function carregar() {
  if (pronto) return pronto;
  pronto = (async () => {
    const [meta, bin, filtro, treinado] = await Promise.all([
      fetch('/nutricao/alimentos.json').then((r) => { if (!r.ok) throw new Error('dados'); return r.json(); }),
      fetch('/nutricao/rotulos.bin').then((r) => { if (!r.ok) throw new Error('dados'); return r.arrayBuffer(); }),
      // Filtro "é comida?" (opcional: sem ele, vale a regra antiga).
      fetch('/nutricao/filtro-comida.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
      // Pesos por alimento treinados com fotos reais (opcional: sem eles, vale só o texto).
      fetch('/nutricao/rotulos-treinados.json').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    const arquivos = {};
    // O tamanho do modelo é conhecido (~85 MB). Sem isso, antes de o arquivo grande
    // começar a chegar a barra mostrava 99% só por causa dos arquivos pequenos.
    const ESPERADO = 89 * 1000 * 1000;
    const progresso = (p) => {
      if (p.status !== 'progress' || !p.total) return;
      arquivos[p.file] = { loaded: p.loaded, total: p.total };
      const vals = Object.values(arquivos);
      const total = Math.max(ESPERADO, vals.reduce((a, v) => a + v.total, 0));
      const lido = vals.reduce((a, v) => a + v.loaded, 0);
      self.postMessage({ tipo: 'progresso', pct: Math.min(99, Math.round((lido / total) * 100)), mb: Math.round(total / 1048576) });
    };
    const modelo = await CLIPVisionModelWithProjection.from_pretrained(MODELO, { dtype: 'q8', device: 'wasm', progress_callback: progresso });
    return { meta, textos: lerVetores(bin), modelo, filtro, treinado };
  })();
  pronto.catch(() => { pronto = null; });
  return pronto;
}

async function reconhecer(pixels, n) {
  const { meta, textos, modelo, filtro, treinado } = await carregar();
  const entrada = new Tensor('float32', pixels, [n, 3, 224, 224]);
  const { image_embeds } = await modelo({ pixel_values: entrada });
  const dim = image_embeds.dims[1];
  const vetores = Array.from({ length: n }, (_, i) => image_embeds.data.slice(i * dim, (i + 1) * dim));
  return { resultado: classificar(vetores, textos, meta, filtro, treinado), vetor: vetores[0] };
}

self.onmessage = async ({ data }) => {
  try {
    if (data.tipo === 'iniciar') {
      await carregar();
      self.postMessage({ tipo: 'pronto' });
    } else if (data.tipo === 'reconhecer') {
      const t = performance.now();
      const { resultado, vetor } = await reconhecer(data.pixels, data.n);
      self.postMessage({ tipo: 'resultado', id: data.id, resultado, vetor, ms: Math.round(performance.now() - t) });
    }
  } catch (err) {
    self.postMessage({ tipo: 'erro', id: data.id, mensagem: String(err?.message || err) });
  }
};
