import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Painel servido pelo Express em /admin (build em admin/dist).
// Em desenvolvimento: http://localhost:5174/admin/ com proxy da API para :3000.
export default defineConfig({
  base: '/admin/',
  plugins: [react()],
  server: {
    port: 5174,
    proxy: { '/api': 'http://localhost:3000', '/emoji': 'http://localhost:3000' },
  },
  build: { outDir: 'dist', sourcemap: false },
});
