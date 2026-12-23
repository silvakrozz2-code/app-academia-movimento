// Gera um slug estável a partir do nome do exercício.
// Ex.: "Supino Reto" -> "supino-reto"  =>  arquivo esperado: /videos/supino-reto.mp4
export function slugify(text = '') {
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function videoUrlFor(exerciseName) {
  return `/videos/${slugify(exerciseName)}.mp4`;
}
