import React from 'react';

// Pictogramas de "boneco" (figura humana estilo placa de academia) em SVG puro.
// O corpo fica em tom neutro (.figure-shape / .figure-line) e a região
// trabalhada acende na cor do grupo (.figure-hot-shape / .figure-hot-line),
// como um diagrama muscular de academia.

function Figure({ highlight }) {
  return (
    <svg viewBox="0 0 40 44">
      <circle cx="20" cy="7" r="4.2" className="figure-shape" />
      <path
        d="M12 15.5c0-2.7 3.6-4.5 8-4.5s8 1.8 8 4.5v6.5c0 1.4-1 2.5-2.3 2.7l-1 6.8c-.2 1.4-1.4 2.5-2.9 2.5h-3.6c-1.5 0-2.7-1.1-2.9-2.5l-1-6.8A2.7 2.7 0 0 1 12 22v-6.5Z"
        className="figure-shape"
      />
      <path d="M12 16 6 21.5M28 16l6 5.5" className="figure-line" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16.5 33 15 42M23.5 33 25 42" className="figure-line" strokeWidth="2.6" strokeLinecap="round" />
      {highlight}
    </svg>
  );
}

const ICONS = {
  peito: (
    <Figure highlight={<ellipse cx="20" cy="17.5" rx="6.4" ry="4.4" className="figure-hot-shape" />} />
  ),
  ombros: (
    <Figure highlight={
      <>
        <circle cx="12.5" cy="14.5" r="3" className="figure-hot-shape" />
        <circle cx="27.5" cy="14.5" r="3" className="figure-hot-shape" />
      </>
    } />
  ),
  biceps: (
    <Figure highlight={
      <>
        <rect x="7.5" y="16" width="4.6" height="9" rx="2.3" className="figure-hot-shape" />
        <rect x="27.9" y="16" width="4.6" height="9" rx="2.3" className="figure-hot-shape" />
      </>
    } />
  ),
  pernas: (
    <Figure highlight={
      <>
        <rect x="14.2" y="30" width="4.6" height="10.5" rx="2.3" className="figure-hot-shape" />
        <rect x="21.2" y="30" width="4.6" height="10.5" rx="2.3" className="figure-hot-shape" />
      </>
    } />
  ),
  costas: (
    <svg viewBox="0 0 40 44">
      <circle cx="20" cy="7" r="4.2" className="figure-shape" />
      <path d="M12 16 6 21.5M28 16l6 5.5" className="figure-line" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16.5 33 15 42M23.5 33 25 42" className="figure-line" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M12 15.5c0-2.7 3.6-4.5 8-4.5s8 1.8 8 4.5v6.5c0 1.4-1 2.5-2.3 2.7l-1 6.8c-.2 1.4-1.4 2.5-2.9 2.5h-3.6c-1.5 0-2.7-1.1-2.9-2.5l-1-6.8A2.7 2.7 0 0 1 12 22v-6.5Z"
        className="figure-shape"
      />
      <path
        d="M20 12.5v14M14.5 15.5 20 19l5.5-3.5M15.5 24.5 20 27l4.5-2.5"
        className="figure-hot-line"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  cardio: (
    <svg viewBox="0 0 40 44">
      <circle cx="14" cy="7" r="4" className="figure-shape" />
      <path d="M14 12.5c-3 0-5 2-5.5 4.5l-2 9" className="figure-line" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M6.5 26 12 21l3 3 4-6" className="figure-line" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 17 10 30l4 12M14 17l7 4-2 21" className="figure-line" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M23 22h3l1.6-3 2 6 1.6-3H37" className="figure-hot-line" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};

export default function GroupIcon({ group, className = '' }) {
  const icon = ICONS[group] || ICONS.cardio;
  return <span className={`group-icon ${className}`}>{icon}</span>;
}
