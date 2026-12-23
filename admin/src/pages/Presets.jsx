import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { Empty, PageHead, SkeletonRows } from '../components/bits.jsx';
import PresetPicker from '../components/PresetPicker.jsx';

// Biblioteca de consulta. Para aplicar a um aluno: abra o aluno → "Trocar divisão".
export default function Presets() {
  const [presets, setPresets] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api.presets().then((r) => (r.error ? setErro(r.message) : setPresets(r.data)));
  }, []);

  return (
    <div className="page">
      <PageHead
        title="Divisões"
        sub="Modelos fixos do sistema. Ao aplicar num aluno, uma cópia é criada e pode ser editada à vontade, sem mexer no modelo."
      />
      {erro ? <Empty icon="ti-plug-connected-x" title="Não foi possível carregar">{erro}</Empty>
        : !presets ? <SkeletonRows /> : <PresetPicker presets={presets} />}
    </div>
  );
}
