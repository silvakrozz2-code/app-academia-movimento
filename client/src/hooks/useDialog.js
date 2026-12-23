import { useEffect } from 'react';

// Comportamento padrão de diálogos/painéis deslizantes:
//  - Esc fecha
//  - quando fechado, o conteúdo fica fora da ordem de tabulação e do leitor de tela (inert)
export function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
}

// React 18 não conhece a prop booleana `inert`; o atributo precisa ir como string vazia.
export const inertProps = (open) => (open ? {} : { inert: '', 'aria-hidden': true });
