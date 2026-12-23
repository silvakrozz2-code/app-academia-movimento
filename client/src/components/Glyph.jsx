import React from 'react';

// Ícones sólidos que o webfont do Tabler não tem (as variantes "-filled").
// Desenhados em 24×24, cor = currentColor.
const PATHS = {
  // Triângulo levemente à direita: centralização óptica (o centro de massa fica à esquerda).
  play: <path d="M8.6 4.9c-.9-.55-2.1.1-2.1 1.16v11.88c0 1.06 1.2 1.7 2.1 1.16l9.7-5.94a1.36 1.36 0 0 0 0-2.32L8.6 4.9Z" transform="translate(1.2 0)" />,
  pause: <><rect x="6" y="4.5" width="4.4" height="15" rx="1.6" /><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.6" /></>,
  stop: <rect x="5.5" y="5.5" width="13" height="13" rx="3" />,
  check: <path d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm4.3 7.3-5 5.3a1 1 0 0 1-1.45.02l-2.2-2.2a1 1 0 1 1 1.42-1.42l1.47 1.47 4.3-4.55a1 1 0 0 1 1.46 1.38Z" />,
};

export default function Glyph({ name, size = 22, className = '' }) {
  return (
    <svg className={`glyph ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
