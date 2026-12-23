// =============================================
//  Leitura de código de barras (EAN/UPC) — 100% no aparelho
// =============================================
// Usa o leitor nativo do navegador quando existe (Chrome/Android) e, se não
// (iPhone/Safari), o ZXing em WebAssembly servido pelo próprio app (/ort/zxing_reader.wasm).
// =============================================

const FORMATOS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
let detector = null;

async function obterDetector() {
  if (detector) return detector;
  if ('BarcodeDetector' in window) {
    try {
      const suportados = await window.BarcodeDetector.getSupportedFormats();
      if (FORMATOS.some((f) => suportados.includes(f))) {
        detector = new window.BarcodeDetector({ formats: FORMATOS.filter((f) => suportados.includes(f)) });
        return detector;
      }
    } catch { /* cai no ZXing */ }
  }
  const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
  prepareZXingModule({
    overrides: { locateFile: (arquivo, prefixo) => (arquivo.endsWith('.wasm') ? '/ort/zxing_reader.wasm' : prefixo + arquivo) },
  });
  detector = new BarcodeDetector({ formats: FORMATOS });
  return detector;
}

// Lê o código a partir de uma foto, vídeo ou canvas. Retorna a string ou null.
export async function lerCodigo(fonte) {
  const d = await obterDetector();
  const achados = await d.detect(fonte);
  const bom = achados.find((a) => /^\d{8,14}$/.test(a.rawValue));
  return bom ? bom.rawValue : null;
}

// Câmera ao vivo só existe em contexto seguro (HTTPS ou localhost).
export const podeEscanearAoVivo = () => window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
