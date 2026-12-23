import React, { useEffect, useState } from 'react';
import { dateKey, useApp } from '../context/AppContext.jsx';

// Três anéis concêntricos alimentados pelas sessões registradas no Workout.
const META = { kcal: 500, min: 30, treinos: 5 }; // metas diárias/semanais padrão

export default function ActivityRings() {
  const { sessoes } = useApp();
  const [ready, setReady] = useState(false); // anima os anéis do zero ao valor real
  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);
  const hoje = dateKey();
  const ini = new Date(); ini.setDate(ini.getDate() - 6); // últimos 7 dias
  const semana = sessoes.filter((x) => x.d >= dateKey(ini));
  const dia = sessoes.filter((x) => x.d === hoje);
  const kcal = dia.reduce((a, x) => a + x.k, 0);
  const min = Math.floor(dia.reduce((a, x) => a + x.s, 0) / 60);
  const rings = [
    { label: 'Movimento', val: `${kcal}/${META.kcal} kcal`, pct: (kcal / META.kcal) * 100, color: 'var(--red)', ink: 'var(--red-ink)', r: 52 },
    { label: 'Exercício', val: `${min}/${META.min} min`, pct: (min / META.min) * 100, color: 'var(--bone)', ink: 'var(--bone)', r: 38 },
    { label: 'Treinos (7 dias)', val: `${semana.length}/${META.treinos}`, pct: (semana.length / META.treinos) * 100, color: 'var(--steel)', ink: 'var(--text2)', r: 24 },
  ];
  return (
    <section className="panel rings-card" aria-label="Atividade de hoje">
      <svg viewBox="0 0 120 120" className="rings-svg" role="img" aria-label="Anéis de atividade">
        {rings.map(({ color, r, pct }) => {
          const c = 2 * Math.PI * r;
          return (
            <g key={r} transform="rotate(-90 60 60)">
              <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeOpacity=".16" strokeWidth="11" />
              <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
                strokeDasharray={c} strokeDashoffset={ready ? c * (1 - Math.min(100, pct) / 100) : c} className="ring-anim" />
            </g>
          );
        })}
      </svg>
      <div className="rings-legend">
        {rings.map(({ label, val, color, ink }) => (
          <div key={label}>
            <span><i className="ring-key" style={{ background: color }} />{label}</span>
            <strong style={{ color: ink }}>{val}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
