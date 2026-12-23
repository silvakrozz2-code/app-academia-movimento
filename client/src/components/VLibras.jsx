import { useEffect } from 'react';
import { iniciarLibras } from '../utils/libras.js';

// Só aparece para quem ativou em Perfil → Configurações → Acessibilidade.
export default function VLibras() {
  useEffect(() => { iniciarLibras(); }, []);
  return null;
}
