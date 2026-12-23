import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { lerCodigo } from '../nutricao/codigoBarras.js';
import { vibrar } from '../utils/haptics.js';

// Câmera traseira ao vivo procurando um código de barras (só em HTTPS/localhost).
// Se a câmera não abrir, o aluno usa "Tirar foto do código" (funciona em qualquer lugar).
export default function ScannerCodigo({ onCodigo, onFoto, onFechar }) {
  const video = useRef(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let stream;
    let parar = false;
    let timer;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
        if (parar) return;
        video.current.srcObject = stream;
        await video.current.play();
        const ler = async () => {
          if (parar) return;
          try {
            const codigo = await lerCodigo(video.current);
            if (codigo) { vibrar([20, 30, 20]); onCodigo(codigo); return; }
          } catch { /* quadro ruim — tenta o próximo */ }
          timer = setTimeout(ler, 300);
        };
        ler();
      } catch {
        setErro('Não consegui abrir a câmera. Permita o acesso nas configurações do navegador ou tire uma foto do código.');
      }
    })();
    return () => { parar = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [onCodigo]);

  return createPortal(
    <div className="scanner" role="dialog" aria-modal="true" aria-label="Ler código de barras">
      <video ref={video} playsInline muted className="scanner-video" />
      <div className="scanner-mira" aria-hidden="true"><span /></div>
      <p className="scanner-dica">{erro || 'Aponte para o código de barras da embalagem'}</p>
      <div className="scanner-acoes">
        <button className="btn-outline" onClick={onFoto}><i className="ti ti-camera" /> Tirar foto do código</button>
        <button className="icon-btn" onClick={onFechar} aria-label="Fechar"><i className="ti ti-x" /></button>
      </div>
    </div>,
    document.body,
  );
}
