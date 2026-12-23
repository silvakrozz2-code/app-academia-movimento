import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

const ORT_VERSION = JSON.parse(readFileSync(new URL('./node_modules/onnxruntime-web/package.json', import.meta.url))).version;

// Em desenvolvimento, o front roda em :5173 e o Express em :3000.
// O proxy encaminha /api e /videos para o backend, evitando CORS.
export default defineConfig({
  plugins: [react()],
  define: { __ORT_VERSION__: JSON.stringify(ORT_VERSION) },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/models': 'http://localhost:3000',
      '/nutricao': 'http://localhost:3000',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
