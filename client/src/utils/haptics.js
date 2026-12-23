// Vibração curta em celulares que suportam (ignorada no resto).
export const vibrar = (ms = 12) => {
  try { navigator.vibrate?.(ms); } catch { /* sem suporte */ }
};
