import React, { useEffect, useState } from 'react';
import { videoUrlFor } from '../utils/slug.js';
import { inertProps, useEscape } from '../hooks/useDialog.js';

export default function ExerciseVideoModal({ exercicio, onClose }) {
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setNotFound(false);
  }, [exercicio]);

  const open = !!exercicio;
  useEscape(open, onClose);
  const src = exercicio ? videoUrlFor(exercicio.name) : null;

  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={onClose} aria-hidden="true" />
      <div
        className={`video-modal ${open ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={exercicio ? `Vídeo: ${exercicio.name}` : 'Vídeo do exercício'}
        {...inertProps(open)}
      >
        {exercicio && (
          <>
            <div className="video-modal-head">
              <div>
                <h2>{exercicio.name}</h2>
              </div>
              <button className="icon-btn" onClick={onClose} aria-label="Fechar">
                <i className="ti ti-x" />
              </button>
            </div>

            {!notFound ? (
              <video
                key={src}
                className="video-player"
                src={src}
                poster={src.replace(/\.mp4$/, '.jpg')}
                controls
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onError={() => setNotFound(true)}
              />
            ) : (
              <div className="video-missing">
                <i className="ti ti-video-off" />
                <p>O vídeo deste exercício chega em breve.</p>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
