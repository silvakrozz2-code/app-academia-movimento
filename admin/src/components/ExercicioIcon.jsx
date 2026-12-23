import React from 'react';

// (Cópia de client/src/components/ExercicioIcon.jsx para o painel — manter as duas iguais.)
// =============================================
//  Pictogramas dos exercícios (desenho próprio, SVG 48×48)
// =============================================
// Um bonequinho por TIPO de movimento, no mesmo traço: corpo em branco (currentColor),
// banco/aparelho em cinza (.eq) e peso em vermelho (.peso). O nome do exercício é
// ligado ao desenho por palavras-chave; sem par, cai no ícone do grupo muscular.
// =============================================

const Cabeca = ({ x, y }) => <circle cx={x} cy={y} r="3.4" className="cab" />;
const Anilha = ({ x, y, r = 4.6 }) => (<><circle cx={x} cy={y} r={r} className="peso" /><circle cx={x} cy={y} r="1.3" className="furo" /></>);
const Halter = ({ x, y, v = false }) => (v
  ? <rect x={x - 1.6} y={y - 4} width="3.2" height="8" rx="1.2" className="peso-f" />
  : <rect x={x - 4} y={y - 1.6} width="8" height="3.2" rx="1.2" className="peso-f" />);
const Chao = ({ y = 42, x1 = 6, x2 = 42 }) => <line x1={x1} y1={y} x2={x2} y2={y} className="eq chao" />;

const DESENHOS = {
  supino: (
    <>
      <rect x="9" y="29" width="27" height="3.2" rx="1.6" className="eq-f" />
      <line x1="13" y1="32" x2="13" y2="41" className="eq" /><line x1="32" y1="32" x2="32" y2="41" className="eq" />
      <Cabeca x={11} y={24.6} />
      <line x1="15" y1="27" x2="29" y2="27" />
      <polyline points="29,27 35,32 35,41" />
      <line x1="18.5" y1="27" x2="18.5" y2="15" />
      <Anilha x={18.5} y={11.5} />
    </>
  ),
  inclinado: (
    <>
      <line x1="10" y1="24" x2="29" y2="34" className="eq grosso" />
      <line x1="14" y1="26.5" x2="14" y2="41" className="eq" /><line x1="28" y1="33.5" x2="28" y2="41" className="eq" />
      <Cabeca x={10.6} y={18.4} />
      <line x1="14" y1="21.3" x2="27" y2="28.2" />
      <polyline points="27,28.2 34,30 35,41" />
      <line x1="17.5" y1="23" x2="20.5" y2="12" />
      <Anilha x={21} y={8.6} />
    </>
  ),
  crucifixo: (
    <>
      <rect x="20.5" y="14" width="7" height="22" rx="2" className="eq-f fraco" />
      <Cabeca x={24} y={9} />
      <line x1="24" y1="13" x2="24" y2="29" />
      <polyline points="24,29 20,41" /><polyline points="24,29 28,41" />
      <polyline points="24,16.5 15,19 8.5,14.5" /><polyline points="24,16.5 33,19 39.5,14.5" />
      <Halter x={7.5} y={13.5} v /><Halter x={40.5} y={13.5} v />
      <path d="M12 6 Q24 0.5 36 6" className="seta" />
    </>
  ),
  crossover: (
    <>
      <line x1="5" y1="4" x2="20.5" y2="25" className="eq fino" /><line x1="43" y1="4" x2="27.5" y2="25" className="eq fino" />
      <circle cx="5" cy="4" r="1.6" className="eq-f" /><circle cx="43" cy="4" r="1.6" className="eq-f" />
      <Cabeca x={24} y={9} />
      <line x1="24" y1="13" x2="24" y2="29" />
      <polyline points="24,29 20,42" /><polyline points="24,29 28,42" />
      <polyline points="24,16.5 18,20 21,25.5" /><polyline points="24,16.5 30,20 27,25.5" />
      <circle cx="24" cy="25.6" r="2.2" className="peso-f" />
    </>
  ),
  puxada: (
    <>
      <line x1="24" y1="1.5" x2="24" y2="7" className="eq fino" />
      <line x1="8" y1="7.5" x2="40" y2="7.5" className="eq grosso" />
      <Cabeca x={24} y={16.5} />
      <line x1="24" y1="20.5" x2="24" y2="32" />
      <polyline points="24,22.5 15,19.5 12.5,8.5" /><polyline points="24,22.5 33,19.5 35.5,8.5" />
      <rect x="15" y="32" width="18" height="3.2" rx="1.6" className="eq-f" />
      <polyline points="21,33 19,41" /><polyline points="27,33 29,41" />
    </>
  ),
  barra: (
    <>
      <line x1="5" y1="5.5" x2="43" y2="5.5" className="eq grosso" />
      <line x1="7" y1="5.5" x2="7" y2="42" className="eq fino" /><line x1="41" y1="5.5" x2="41" y2="42" className="eq fino" />
      <Cabeca x={24} y={14.5} />
      <line x1="15.5" y1="6.5" x2="21" y2="19.5" /><line x1="32.5" y1="6.5" x2="27" y2="19.5" />
      <line x1="24" y1="18.5" x2="24" y2="31" />
      <polyline points="24,31 21.5,37 25,41" /><polyline points="24,31 26,37 29.5,40" />
    </>
  ),
  remada: (
    <>
      <Chao />
      <Cabeca x={11.6} y={16.5} />
      <line x1="15" y1="18.6" x2="31" y2="25" />
      <polyline points="31,25 28,33 31,41.5" />
      <polyline points="18.5,20 24,24.5 21.5,31" />
      <Anilha x={21.5} y={33} />
    </>
  ),
  terra: (
    <>
      <Chao />
      <Cabeca x={11.4} y={18.6} />
      <line x1="14.8" y1="20.6" x2="29.5" y2="23.5" />
      <polyline points="29.5,23.5 32,32 31,41.5" />
      <line x1="17.5" y1="21.5" x2="18.5" y2="32.5" />
      <Anilha x={18.5} y={36.6} />
    </>
  ),
  agachamento: (
    <>
      <Chao />
      <Anilha x={25.6} y={12.4} />
      <Cabeca x={20} y={8.6} />
      <line x1="23" y1="14" x2="31.5" y2="26" />
      <polyline points="31.5,26 19.5,28.5 23.5,41.5" />
      <polyline points="24,15 19.5,17 24,12" />
    </>
  ),
  afundo: (
    <>
      <Chao />
      <Cabeca x={23} y={7} />
      <line x1="23" y1="11" x2="23" y2="25" />
      <polyline points="23,25 31.5,28.5 32,41.5" />
      <polyline points="23,25 16,37 9.5,37.5" />
      <line x1="23" y1="13.5" x2="20.5" y2="24" /><Halter x={20.2} y={26.4} v />
    </>
  ),
  legpress: (
    <>
      <Chao />
      <line x1="7" y1="21" x2="16" y2="37" className="eq grosso" />
      <line x1="31" y1="13" x2="36" y2="30" className="peso grosso" />
      <line x1="36" y1="30" x2="42" y2="41" className="eq fino" /><line x1="31" y1="13" x2="42" y2="9" className="eq fino" />
      <Cabeca x={8.5} y={16.4} />
      <line x1="11" y1="20.6" x2="16.5" y2="32.5" />
      <polyline points="16.5,32.5 23.5,21 32.5,21.5" />
      <line x1="12.5" y1="23.5" x2="18" y2="33" />
    </>
  ),
  extensora: (
    <>
      <Chao />
      <rect x="9" y="26" width="15" height="3.2" rx="1.6" className="eq-f" />
      <line x1="9.5" y1="26.5" x2="8" y2="11" className="eq grosso" />
      <line x1="12" y1="29" x2="12" y2="42" className="eq" /><line x1="21.5" y1="29" x2="21.5" y2="42" className="eq" />
      <Cabeca x={13} y={9} />
      <line x1="13.3" y1="13" x2="14.5" y2="25" />
      <polyline points="14.5,25 25,25 35.5,20" />
      <circle cx="35.6" cy="23.8" r="3" className="peso-f" />
      <line x1="14" y1="16" x2="18.5" y2="24" />
    </>
  ),
  flexora: (
    <>
      <rect x="7" y="28" width="30" height="3.2" rx="1.6" className="eq-f" />
      <line x1="11" y1="31" x2="11" y2="42" className="eq" /><line x1="33" y1="31" x2="33" y2="42" className="eq" />
      <Cabeca x={9.5} y={23.4} />
      <line x1="13" y1="25.5" x2="25.5" y2="25.5" />
      <polyline points="25.5,25.5 33.5,25.5 37,15" />
      <circle cx="38.6" cy="12.8" r="3" className="peso-f" />
      <line x1="16" y1="25.5" x2="12" y2="28" />
    </>
  ),
  panturrilha: (
    <>
      <rect x="15" y="38" width="18" height="4" rx="1.4" className="eq-f" />
      <Cabeca x={23} y={6.6} />
      <line x1="23" y1="10.6" x2="23" y2="25" />
      <polyline points="23,25 22,33.5 24.5,38" /><polyline points="23,25 25,33.5 27.5,38" />
      <polyline points="23,13.5 19,22" /><polyline points="23,13.5 27,22" />
      <path d="M35.5 34 V24.5 M32.5 27.5 L35.5 24.5 L38.5 27.5" className="seta" />
    </>
  ),
  desenvolvimento: (
    <>
      <line x1="7" y1="6" x2="41" y2="6" className="eq grosso" />
      <rect x="4.5" y="1.5" width="4" height="9" rx="1.4" className="peso-f" /><rect x="39.5" y="1.5" width="4" height="9" rx="1.4" className="peso-f" />
      <Cabeca x={24} y={14.5} />
      <line x1="24" y1="18.5" x2="24" y2="31" />
      <polyline points="24,20.5 15.5,18 14,7" /><polyline points="24,20.5 32.5,18 34,7" />
      <polyline points="24,31 20,42" /><polyline points="24,31 28,42" />
    </>
  ),
  elevacao: (
    <>
      <Cabeca x={24} y={9} />
      <line x1="24" y1="13" x2="24" y2="29" />
      <polyline points="24,29 20,42" /><polyline points="24,29 28,42" />
      <line x1="24" y1="16" x2="9" y2="16" /><line x1="24" y1="16" x2="39" y2="16" />
      <Halter x={6.6} y={16} v /><Halter x={41.4} y={16} v />
      <path d="M9 27 Q8 21 11 19.5 M37 27 Q40 21 37 19.5" className="seta" />
    </>
  ),
  encolhimento: (
    <>
      <Cabeca x={24} y={8.6} />
      <line x1="24" y1="12.6" x2="24" y2="29" />
      <polyline points="24,29 20,42" /><polyline points="24,29 28,42" />
      <polyline points="24,14.5 17.5,16 16.5,28" /><polyline points="24,14.5 30.5,16 31.5,28" />
      <Halter x={16.4} y={30.5} v /><Halter x={31.6} y={30.5} v />
      <path d="M10 16 V9 M7.5 11.5 L10 9 L12.5 11.5 M38 16 V9 M35.5 11.5 L38 9 L40.5 11.5" className="seta" />
    </>
  ),
  facepull: (
    <>
      <line x1="44" y1="13" x2="31" y2="13" className="eq fino" />
      <circle cx="44" cy="13" r="1.6" className="eq-f" />
      <Cabeca x={22} y={9} />
      <line x1="22" y1="13" x2="22" y2="28" />
      <polyline points="22,28 19,42" /><polyline points="22,28 26,42" />
      <polyline points="22,16 26.5,9.5 30.5,13" />
      <circle cx="30.6" cy="13" r="2" className="peso-f" />
    </>
  ),
  rosca: (
    <>
      <Cabeca x={21} y={8} />
      <line x1="21" y1="12" x2="21" y2="27" />
      <polyline points="21,27 19,41.5" /><polyline points="21,27 24.5,41.5" />
      <polyline points="21,15 22.5,24 30,18" />
      <Anilha x={31.5} y={16.5} r={3.8} />
      <path d="M33 30 Q38 25 35.5 20.5" className="seta" />
    </>
  ),
  triceps: (
    <>
      <line x1="33" y1="2" x2="33" y2="25" className="eq fino" />
      <rect x="29" y="1" width="8" height="3" rx="1.2" className="eq-f" />
      <Cabeca x={20} y={8} />
      <line x1="20" y1="12" x2="20" y2="27" />
      <polyline points="20,27 18,41.5" /><polyline points="20,27 23.5,41.5" />
      <polyline points="20,15 23.5,22.5 32,27" />
      <path d="M31 26 l2 3.5 l2 -3.5" className="peso" />
    </>
  ),
  mergulho: (
    <>
      <line x1="9" y1="23" x2="39" y2="23" className="eq grosso" />
      <line x1="12" y1="23" x2="12" y2="42" className="eq fino" /><line x1="36" y1="23" x2="36" y2="42" className="eq fino" />
      <Cabeca x={22} y={9.6} />
      <line x1="22" y1="13.6" x2="23" y2="28" />
      <line x1="22.2" y1="16" x2="25" y2="22.5" />
      <polyline points="23,28 19.5,35 25,39" />
    </>
  ),
  prancha: (
    <>
      <Chao />
      <Cabeca x={10} y={30.4} />
      <line x1="13.4" y1="32.2" x2="39" y2="38" />
      <polyline points="15,33 15,41 21,41" />
      <line x1="39" y1="38" x2="39.5" y2="41.5" />
    </>
  ),
  abdominal: (
    <>
      <Chao />
      <Cabeca x={11} y={26.5} />
      <line x1="14" y1="29" x2="23.5" y2="39" />
      <polyline points="23.5,39 31,29.5 37,41.5" />
      <polyline points="14.5,30 11.5,24.5" />
      <path d="M7 21 Q9 15 15 16" className="seta" />
    </>
  ),
  corda: (
    <>
      <Chao />
      <Cabeca x={13} y={11.4} />
      <line x1="14.3" y1="15.2" x2="18" y2="27" />
      <polyline points="18,27 24,32 23,41.5" /><polyline points="18,27 14,34.5 16,41.5" />
      <polyline points="15.5,18 23,23.5" />
      <path d="M23 23.5 c3 -5 6 5 9 0 s6 5 9 0" className="peso onda" />
    </>
  ),
  cardio: (
    <>
      <Cabeca x={27.5} y={7.4} />
      <line x1="26.5" y1="11.4" x2="22" y2="24.5" />
      <polyline points="25.5,14 31,19 35.5,15" /><polyline points="25.5,14 19.5,17.5 16,22.5" />
      <polyline points="22,24.5 29,30.5 27.5,40" /><polyline points="22,24.5 17,32 10.5,31" />
      <path d="M5 13 H12 M3 19 H10 M6 25 H12" className="seta" />
    </>
  ),
};

// Palavras-chave → desenho (a ordem importa: o mais específico primeiro).
const REGRAS = [
  [/supino.*inclinad|inclinad.*supino/, 'inclinado'],
  [/supino/, 'supino'],
  [/crucifixo invertid|face pull|voador invertid/, 'facepull'],
  [/crucifixo|peck|voador|fly/, 'crucifixo'],
  [/crossover|cross over/, 'crossover'],
  [/puxada|pulldown|pull down/, 'puxada'],
  [/barra fixa|pull ?up|chin ?up/, 'barra'],
  [/remada/, 'remada'],
  [/terra|stiff|deadlift|rdl/, 'terra'],
  [/leg ?press/, 'legpress'],
  [/bulgar|afundo|passada|avanco|lunge/, 'afundo'],
  [/agachamento|hack|squat|smith/, 'agachamento'],
  [/extensora/, 'extensora'],
  [/flexora/, 'flexora'],
  [/panturrilha|gemeos/, 'panturrilha'],
  [/desenvolvimento|arnold|militar/, 'desenvolvimento'],
  [/elevacao lateral|elevacao frontal/, 'elevacao'],
  [/encolhimento/, 'encolhimento'],
  [/rosca/, 'rosca'],
  [/mergulho|paralela/, 'mergulho'],
  [/triceps/, 'triceps'],
  [/prancha/, 'prancha'],
  [/abdominal|crunch|elevacao de pernas/, 'abdominal'],
  [/corda naval|battle/, 'corda'],
  [/hiit|cardio|corrida|esteira|bike|bicicleta|eliptico|polichinelo/, 'cardio'],
];

const normalizar = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function desenhoDoExercicio(nome) {
  const n = normalizar(nome);
  const regra = REGRAS.find(([re]) => re.test(n));
  return regra ? regra[1] : null;
}

export default function ExercicioIcon({ nome, className = '' }) {
  const chave = desenhoDoExercicio(nome);
  if (!chave) return null; // no painel não há ícone de grupo: quem chama mostra o número
  return (
    <svg className={`exi ${className}`} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {DESENHOS[chave]}
    </svg>
  );
}
