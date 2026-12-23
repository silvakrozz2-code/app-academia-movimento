// Copia o leitor de código de barras (zxing-wasm, ~1 MB) para public/ort/ — o iPhone não
// tem leitor nativo no navegador. O motor do modelo de alimentos (onnxruntime-web, ~70 MB)
// NÃO é copiado: vem do jsDelivr, para não pesar no deploy nem no tráfego da Vercel.
// Roda sozinho antes de `npm run dev` e `npm run build`.
import { copyFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const destino = join(raiz, 'public', 'ort');
mkdirSync(destino, { recursive: true });

const fontes = [
  [join(raiz, 'node_modules', 'zxing-wasm', 'dist', 'reader'), (f) => f === 'zxing_reader.wasm'],
];

let n = 0;
for (const [dir, filtro] of fontes) {
  if (!existsSync(dir)) { console.warn(`Aviso: ${dir} não encontrado (rode npm install).`); continue; }
  for (const f of readdirSync(dir).filter(filtro)) {
    copyFileSync(join(dir, f), join(destino, f));
    n += 1;
  }
}
console.log(`WebAssembly do contador de calorias: ${n} arquivos em public/ort/`);
