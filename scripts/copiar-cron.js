// Copia "Bearer <segredo do despertador>" para a área de transferência do Windows,
// para colar no campo Value do cron-job.org. O segredo não aparece na tela.
//   node scripts\copiar-cron.js
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const arq = path.join(__dirname, '..', 'config', 'cron-secret.txt');
if (!fs.existsSync(arq)) {
  console.error('Não achei config\\cron-secret.txt. Rode antes: node scripts\\vercel-segredos.js PUSH');
  process.exit(1);
}
const valor = `Bearer ${fs.readFileSync(arq, 'utf8').trim()}`;
// Comando fixo do Windows (clip.exe); o valor vai pela entrada padrão.
// nosemgrep: javascript.lang.security.detect-child-process.detect-child-process
const r = spawnSync('clip', { input: valor, shell: false });
if (r.status !== 0) { console.error('Não consegui copiar para a área de transferência.'); process.exit(1); }
console.log('Copiado! No cron-job.org: clique no campo Value, apague o que tiver (Ctrl+A) e cole (Ctrl+V). Depois SAVE.');
