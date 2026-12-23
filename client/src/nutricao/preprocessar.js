// =============================================
//  Preparo da foto para o modelo CLIP — na TELA PRINCIPAL (canvas comum)
// =============================================
// Antes isso rodava dentro do Web Worker usando OffscreenCanvas, que o Safari/iPhone
// não oferecia ali — o reconhecimento no aparelho falhava e caía para o servidor.
// Agora a foto é preparada aqui (todo navegador tem <canvas>) e o worker recebe só os
// números prontos. Os parâmetros são os do modelo (preprocessor_config.json do CLIP):
//   lado menor → 224 (bicúbico), recorte central 224×224, ÷255, normaliza por canal.
// =============================================

import { RECORTES } from './classificar.js';

const LADO = 224;
const MEDIA = [0.48145466, 0.4578275, 0.40821073];
const DESVIO = [0.26862954, 0.26130258, 0.27577711];

/**
 * Gera o tensor de entrada do modelo para todos os recortes da foto.
 * @param {HTMLCanvasElement} origem  foto já desenhada num canvas
 * @returns {{ pixels: Float32Array, n: number }}  formato [n, 3, 224, 224]
 */
export function pixelsDosRecortes(origem) {
  const W = origem.width;
  const H = origem.height;
  const n = RECORTES.length;
  const plano = LADO * LADO;
  const pixels = new Float32Array(n * 3 * plano);

  const tela = document.createElement('canvas');
  tela.width = LADO;
  tela.height = LADO;
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  RECORTES.forEach(([x, y, w, h], k) => {
    // Região do recorte → maior quadrado central (= "lado menor 224 + recorte central").
    const rx = x * W;
    const ry = y * H;
    const rw = w * W;
    const rh = h * H;
    const s = Math.min(rw, rh);
    const sx = rx + (rw - s) / 2;
    const sy = ry + (rh - s) / 2;
    ctx.clearRect(0, 0, LADO, LADO);
    ctx.drawImage(origem, sx, sy, s, s, 0, 0, LADO, LADO);
    const { data } = ctx.getImageData(0, 0, LADO, LADO);
    const base = k * 3 * plano;
    for (let i = 0; i < plano; i += 1) {
      pixels[base + i] = (data[i * 4] / 255 - MEDIA[0]) / DESVIO[0];
      pixels[base + plano + i] = (data[i * 4 + 1] / 255 - MEDIA[1]) / DESVIO[1];
      pixels[base + 2 * plano + i] = (data[i * 4 + 2] / 255 - MEDIA[2]) / DESVIO[2];
    }
  });
  return { pixels, n };
}
