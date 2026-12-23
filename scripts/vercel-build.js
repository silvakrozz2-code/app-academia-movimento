// =============================================
//  Build na Vercel: app do aluno + painel → pasta publico/ (servida pela CDN)
// =============================================
//   publico/            ← client/dist   (app do aluno, em /)
//   publico/admin/      ← admin/dist    (painel, em /admin)
//   publico/nutricao/   ← data/nutricao/gerado (tabela de alimentos + rótulos do modelo)
// A API (/api) roda na função api/index.js.
// =============================================

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const SAIDA = path.join(RAIZ, 'publico');
const rodar = (cmd, cwd) => {
  console.log(`\n> ${cmd}  (${path.relative(RAIZ, cwd) || '.'})`);
  // Só roda os comandos fixos deste arquivo (npm ci / npm run build), sem entrada externa.
  // nosemgrep: javascript.lang.security.detect-child-process.detect-child-process
  execSync(cmd, { cwd, stdio: 'inherit' });
};

for (const app of ['client', 'admin']) {
  const dir = path.join(RAIZ, app);
  rodar('npm ci --include=dev --no-audit --no-fund', dir); // --include=dev: o Vite é dependência de desenvolvimento
  rodar('npm run build', dir);
}

fs.rmSync(SAIDA, { recursive: true, force: true });
fs.cpSync(path.join(RAIZ, 'client', 'dist'), SAIDA, { recursive: true });
fs.cpSync(path.join(RAIZ, 'admin', 'dist'), path.join(SAIDA, 'admin'), { recursive: true });
fs.cpSync(path.join(RAIZ, 'data', 'nutricao', 'gerado'), path.join(SAIDA, 'nutricao'), { recursive: true });

// Modelo de alimentos (só a parte de visão, ~85 MB): baixado do Hugging Face aqui no build
// (servidor a servidor, rápido) e servido pela CDN da Vercel — no Brasil o Hugging Face é lento.
rodar('node scripts/nutricao/baixar-modelo.js --build', RAIZ);
const MODELO = path.join('models', 'Xenova', 'clip-vit-base-patch32');
for (const f of ['config.json', 'preprocessor_config.json', path.join('onnx', 'vision_model_quantized.onnx')]) {
  const destino = path.join(SAIDA, MODELO, f);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.copyFileSync(path.join(RAIZ, MODELO, f), destino);
}

// Garantia: nada de segredo ou dado local dentro da pasta pública.
const proibidos = ['.env', 'serviceAccountKey.json', 'local-db.json'];
const varrer = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
  // Varre a própria pasta de build (nomes vindos do disco, não de usuário).
  // nosemgrep: javascript.lang.security.audit.path-traversal.path-join-resolve-traversal.path-join-resolve-traversal
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return varrer(p);
  if (proibidos.includes(e.name)) throw new Error(`Arquivo sensível na pasta pública: ${path.relative(RAIZ, p)}`);
});
varrer(SAIDA);

console.log('\nPronto: publico/ montado (aluno em /, painel em /admin).');
