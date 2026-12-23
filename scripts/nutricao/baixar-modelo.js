// =============================================
//  Baixa o modelo de reconhecimento (CLIP ViT-B/32, licença MIT)
//  para a pasta models/ do projeto — o app NUNCA depende do site da
//  Hugging Face em produção: o Express serve esses arquivos em /models.
//
//  Uso:
//    node scripts/nutricao/baixar-modelo.js           → só o que o app precisa (parte de visão)
//    node scripts/nutricao/baixar-modelo.js --texto   → + parte de texto (só para gerar os rótulos)
// =============================================

const fs = require('fs');
const path = require('path');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

// Na Vercel, o `npm ci` não baixa (postinstall): quem baixa é o build (scripts/vercel-build.js,
// com --build), que publica a parte de visão em /models para os celulares.
if (process.env.VERCEL && !process.argv.includes('--build')) { console.log('Vercel: o modelo é baixado no build.'); process.exit(0); }

const REPO = 'Xenova/clip-vit-base-patch32';
const BASE = `https://huggingface.co/${REPO}/resolve/main`;
const DESTINO = path.join(__dirname, '..', '..', 'models', REPO);

const ARQUIVOS = [
  'config.json',
  'preprocessor_config.json',
  'onnx/vision_model_quantized.onnx', // ~89 MB — o que roda no celular e no servidor
];
const ARQUIVOS_TEXTO = [
  'tokenizer.json',
  'tokenizer_config.json',
  'special_tokens_map.json',
  'onnx/text_model_quantized.onnx', // ~64 MB — só no desenvolvimento
];

async function baixar(rel) {
  const dest = path.join(DESTINO, rel); // nosemgrep: javascript.lang.security.audit.path-traversal.path-join-resolve-traversal.path-join-resolve-traversal — rel vem da lista fixa ARQUIVOS
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    console.log(`  ✓ ${rel} (já existe)`);
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetch(`${BASE}/${rel}`);
  if (!res.ok) throw new Error(`Falha ao baixar ${rel}: HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  let lido = 0;
  let ultimo = 0;
  const tmp = `${dest}.part`;
  const corpo = Readable.fromWeb(res.body);
  corpo.on('data', (c) => {
    lido += c.length;
    const pct = total ? Math.floor((lido / total) * 100) : 0;
    if (total && pct >= ultimo + 10) { ultimo = pct; process.stdout.write(`\r  ↓ ${rel} ${pct}%   `); }
  });
  await pipeline(corpo, fs.createWriteStream(tmp));
  fs.renameSync(tmp, dest);
  console.log(`\r  ✓ ${rel} (${(lido / 1048576).toFixed(1)} MB)        `);
}

(async () => {
  const lista = process.argv.includes('--texto') ? [...ARQUIVOS, ...ARQUIVOS_TEXTO] : ARQUIVOS;
  console.log(`Baixando ${REPO} para models/ ...`);
  for (const f of lista) await baixar(f);
  console.log('Pronto.');
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
