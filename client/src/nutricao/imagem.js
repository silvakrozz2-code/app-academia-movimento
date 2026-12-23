// Prepara a foto: corrige a rotação do celular e reduz para no máx. `max` px
// (o modelo do celular usa 224 px; a IA na nuvem recebe ~1024 px, em geral 120–350 KB).

// canvas.toBlob pode devolver null (foto grande demais para o aparelho, falta de memória).
function paraBlob(canvas) {
  return new Promise((ok, erro) => canvas.toBlob(
    (b) => (b ? ok(b) : erro(new Error('Foto grande demais para este aparelho. Tente outra foto.'))),
    'image/jpeg', 0.86,
  ));
}

// Desenha com fundo branco: PNG/print com transparência viraria fundo PRETO no JPEG.
function desenhar(canvas, origem) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(origem, 0, 0, canvas.width, canvas.height);
}

export async function prepararImagem(arquivo, max = 640) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    // Safari antigo: cai para <img>
    const url = URL.createObjectURL(arquivo);
    try {
      bitmap = await new Promise((ok, erro) => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => erro(new Error('Não consegui abrir esta imagem. Tire a foto direto pela câmera.'));
        img.src = url;
      });
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 0);
    }
  }
  const w = bitmap.width || bitmap.naturalWidth;
  const h = bitmap.height || bitmap.naturalHeight;
  const escala = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * escala);
  canvas.height = Math.round(h * escala);
  desenhar(canvas, bitmap);
  bitmap.close?.();
  const blob = await paraBlob(canvas);
  return { blob, url: URL.createObjectURL(blob), canvas };
}

// Cria uma versão menor de um canvas (para o modelo / envio ao servidor / pré-visualização).
export async function reduzir(origem, max = 640) {
  const escala = Math.min(1, max / Math.max(origem.width, origem.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(origem.width * escala);
  canvas.height = Math.round(origem.height * escala);
  desenhar(canvas, origem);
  const blob = await paraBlob(canvas);
  return { blob, url: URL.createObjectURL(blob), canvas };
}
