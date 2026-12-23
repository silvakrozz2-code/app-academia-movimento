import React from 'react';

// Foto de perfil (se houver) ou as iniciais. Mesmo componente em todo o app.
export default function Avatar({ user, className = '', alt = '' }) {
  if (user?.foto) {
    return <img className={`avatar-img ${className}`} src={user.foto} alt={alt} draggable="false" />;
  }
  return <span className={className}>{user?.iniciais || '?'}</span>;
}

// Recorta no centro (quadrado), reduz para 256 px e devolve um data URL JPEG (~20 KB).
// Corrige a rotação das fotos do celular. A foto original nunca sai do aparelho.
export async function prepararFotoPerfil(arquivo) {
  if (!arquivo || !arquivo.type?.startsWith('image/')) throw new Error('Escolha uma imagem.');
  if (arquivo.size > 25 * 1024 * 1024) throw new Error('Imagem muito grande.');
  let bitmap;
  try {
    bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(arquivo);
    bitmap = await new Promise((ok, erro) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => erro(new Error('Não consegui abrir esta imagem.'));
      img.src = url;
    });
  }
  const w = bitmap.width || bitmap.naturalWidth;
  const h = bitmap.height || bitmap.naturalHeight;
  const lado = Math.min(w, h);
  const LADO = 256;
  const canvas = document.createElement('canvas');
  canvas.width = LADO; canvas.height = LADO;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, (w - lado) / 2, (h - lado) / 2, lado, lado, 0, 0, LADO, LADO);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', 0.84);
}
