// =============================================
//  PRESETS — Divisões de treino pré-definidas
// =============================================
// Modelos FIXOS do sistema. Aplicar um preset a um aluno cria uma CÓPIA
// independente (services/fichaService.js → aplicarPreset); editar a ficha
// do aluno nunca altera o preset.
//
// Para adicionar um preset novo, acrescente um objeto à lista PRESETS:
//   { id, nome, descricao, diasSemana, nivel: [...], dias: [{ letra, nome, exercicios: [...] }] }
// Cada exercício pode ser só o nome (usa os valores padrão) ou um objeto
// { nome, series, reps, descanso, carga, obs } para sobrescrever.
// =============================================

const PADRAO = { series: 3, reps: '8–12', descanso: '60–90 s', carga: '', obs: '' };
const FORCA = { series: 4, reps: '3–5', descanso: '2–3 min' };

const NIVEIS = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

// Aplica um "modo" (ex.: FORCA) a uma lista de nomes de exercícios.
const comModo = (modo, nomes) => nomes.map((nome) => ({ nome, ...modo }));

const PUSH = ['Supino reto', 'Supino inclinado com halteres', 'Desenvolvimento', 'Elevação lateral', 'Tríceps corda', 'Tríceps francês'];
const PULL = ['Barra fixa/Puxada', 'Remada curvada', 'Remada baixa', 'Face pull', 'Rosca direta', 'Rosca martelo'];
const LEGS = ['Agachamento livre', 'Leg press', 'Stiff', 'Cadeira extensora', 'Mesa flexora', 'Panturrilha'];

const PRESETS = [
  {
    id: 'full-body',
    nome: 'Full Body',
    descricao: 'Corpo inteiro em cada sessão. Fazer em dias alternados.',
    diasSemana: '3x',
    nivel: ['iniciante'],
    dias: [
      { letra: 'A', nome: 'Treino A', exercicios: ['Agachamento livre', 'Supino reto', 'Remada curvada', 'Desenvolvimento com halteres', 'Rosca direta', 'Tríceps corda', 'Prancha'] },
      { letra: 'B', nome: 'Treino B', exercicios: ['Leg press', 'Supino inclinado com halteres', 'Puxada frontal', 'Elevação lateral', 'Stiff', 'Abdominal crunch'] },
      { letra: 'C', nome: 'Treino C', exercicios: ['Afundo/passada', 'Crucifixo máquina', 'Remada baixa', 'Desenvolvimento máquina', 'Mesa flexora', 'Panturrilha em pé'] },
    ],
  },
  {
    id: 'ab',
    nome: 'AB (Superior / Inferior)',
    descricao: 'Metade superior num dia, inferior no outro.',
    diasSemana: '2 a 4x',
    nivel: ['iniciante'],
    dias: [
      { letra: 'A', nome: 'Superior', exercicios: ['Supino reto', 'Puxada frontal', 'Desenvolvimento com halteres', 'Remada baixa', 'Rosca direta', 'Tríceps pulley'] },
      { letra: 'B', nome: 'Inferior', exercicios: ['Agachamento livre', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Stiff', 'Panturrilha sentado', 'Abdominal'] },
    ],
  },
  {
    id: 'abc',
    nome: 'ABC',
    descricao: 'Empurrar, puxar e pernas em três dias.',
    diasSemana: '3 ou 6x',
    nivel: ['iniciante', 'intermediario'],
    dias: [
      { letra: 'A', nome: 'Peito, Ombro e Tríceps', exercicios: ['Supino reto', 'Supino inclinado', 'Crucifixo', 'Desenvolvimento', 'Elevação lateral', 'Tríceps testa', 'Tríceps corda'] },
      { letra: 'B', nome: 'Costas e Bíceps', exercicios: ['Puxada frontal', 'Remada curvada', 'Remada unilateral', 'Pulldown', 'Rosca direta', 'Rosca martelo'] },
      { letra: 'C', nome: 'Pernas', exercicios: ['Agachamento livre', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Stiff', 'Panturrilha em pé'] },
    ],
  },
  {
    id: 'abcd',
    nome: 'ABCD',
    descricao: 'Quatro dias, ombros e abdômen com dia próprio.',
    diasSemana: '4x',
    nivel: ['intermediario'],
    dias: [
      { letra: 'A', nome: 'Peito e Tríceps', exercicios: ['Supino reto', 'Supino inclinado', 'Crucifixo', 'Crossover', 'Tríceps testa', 'Tríceps corda'] },
      { letra: 'B', nome: 'Costas e Bíceps', exercicios: ['Puxada frontal', 'Remada curvada', 'Remada baixa', 'Pulldown', 'Rosca direta', 'Rosca alternada'] },
      { letra: 'C', nome: 'Pernas', exercicios: ['Agachamento livre', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Stiff', 'Panturrilha em pé'] },
      { letra: 'D', nome: 'Ombros e Abdômen', exercicios: ['Desenvolvimento', 'Elevação lateral', 'Elevação frontal', 'Crucifixo invertido', 'Encolhimento', 'Abdominal crunch', 'Prancha'] },
    ],
  },
  {
    id: 'abcde',
    nome: 'ABCDE',
    descricao: 'Um grupo principal por dia, cinco dias.',
    diasSemana: '5x',
    nivel: ['intermediario', 'avancado'],
    dias: [
      { letra: 'A', nome: 'Peito', exercicios: ['Supino reto', 'Supino inclinado', 'Supino declinado', 'Crucifixo', 'Crossover'] },
      { letra: 'B', nome: 'Costas', exercicios: ['Puxada frontal', 'Remada curvada', 'Remada unilateral', 'Remada baixa', 'Pulldown'] },
      { letra: 'C', nome: 'Pernas', exercicios: ['Agachamento livre', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Stiff', 'Panturrilha'] },
      { letra: 'D', nome: 'Ombros', exercicios: ['Desenvolvimento', 'Elevação lateral', 'Elevação frontal', 'Crucifixo invertido', 'Encolhimento'] },
      { letra: 'E', nome: 'Braços e Abdômen', exercicios: ['Rosca direta', 'Rosca martelo', 'Rosca concentrada', 'Tríceps testa', 'Tríceps corda', 'Tríceps francês', 'Abdominal'] },
    ],
  },
  {
    id: 'upper-lower',
    nome: 'Upper / Lower',
    descricao: 'Superior e inferior, duas vezes por semana cada.',
    diasSemana: '4x',
    nivel: ['intermediario'],
    dias: [
      { letra: 'U1', nome: 'Upper 1', exercicios: ['Supino reto', 'Remada curvada', 'Desenvolvimento', 'Puxada frontal', 'Rosca direta', 'Tríceps testa'] },
      { letra: 'L1', nome: 'Lower 1', exercicios: ['Agachamento livre', 'Stiff', 'Leg press', 'Mesa flexora', 'Panturrilha em pé'] },
      { letra: 'U2', nome: 'Upper 2', exercicios: ['Supino inclinado com halteres', 'Remada baixa', 'Elevação lateral', 'Barra fixa', 'Rosca martelo', 'Tríceps corda'] },
      { letra: 'L2', nome: 'Lower 2', exercicios: ['Levantamento terra', 'Afundo', 'Cadeira extensora', 'Cadeira flexora', 'Panturrilha sentado', 'Abdominal'] },
    ],
  },
  {
    id: 'ppl',
    nome: 'Push / Pull / Legs',
    descricao: 'Empurrar, puxar, pernas. Na versão de 6 dias, o ciclo se repete duas vezes na semana.',
    diasSemana: '3 ou 6x',
    nivel: ['intermediario'],
    dias: [
      { letra: 'Push', nome: 'Peito, Ombro e Tríceps', exercicios: PUSH },
      { letra: 'Pull', nome: 'Costas, Bíceps e Deltoide posterior', exercicios: PULL },
      { letra: 'Legs', nome: 'Pernas', exercicios: LEGS },
    ],
  },
  {
    id: 'pplul',
    nome: 'PPL + Upper/Lower',
    descricao: 'Push, Pull e Legs seguidos de um dia superior e um inferior.',
    diasSemana: '5x',
    nivel: ['intermediario'],
    dias: [
      { letra: 'Push', nome: 'Peito, Ombro e Tríceps', exercicios: PUSH },
      { letra: 'Pull', nome: 'Costas, Bíceps e Deltoide posterior', exercicios: PULL },
      { letra: 'Legs', nome: 'Pernas', exercicios: LEGS },
      { letra: 'Upper', nome: 'Superior', exercicios: ['Supino inclinado', 'Remada unilateral', 'Desenvolvimento com halteres', 'Puxada frontal', 'Rosca alternada', 'Tríceps pulley'] },
      { letra: 'Lower', nome: 'Inferior', exercicios: ['Levantamento terra', 'Agachamento búlgaro', 'Cadeira extensora', 'Mesa flexora', 'Panturrilha sentado'] },
    ],
  },
  {
    id: 'bro-split',
    nome: 'Bro Split',
    descricao: 'Um grupo muscular por dia, com volume alto.',
    diasSemana: '5 a 6x',
    nivel: ['avancado'],
    dias: [
      { letra: '1', nome: 'Peito', exercicios: ['Supino reto', 'Supino inclinado', 'Supino declinado', 'Crucifixo', 'Crossover'] },
      { letra: '2', nome: 'Costas', exercicios: ['Barra fixa', 'Remada curvada', 'Remada unilateral', 'Puxada frontal', 'Pulldown'] },
      { letra: '3', nome: 'Pernas', exercicios: ['Agachamento livre', 'Leg press', 'Hack', 'Cadeira extensora', 'Mesa flexora', 'Stiff', 'Panturrilha'] },
      { letra: '4', nome: 'Ombros', exercicios: ['Desenvolvimento', 'Elevação lateral', 'Elevação frontal', 'Crucifixo invertido', 'Encolhimento'] },
      { letra: '5', nome: 'Braços', exercicios: ['Rosca direta', 'Rosca martelo', 'Rosca Scott', 'Tríceps testa', 'Tríceps corda', 'Mergulho'] },
      { letra: '6', nome: 'Abdômen/Core (opcional)', exercicios: ['Abdominal crunch', 'Elevação de pernas', 'Prancha', 'Abdominal oblíquo'] },
    ],
  },
  {
    id: 'arnold',
    nome: 'Arnold Split',
    descricao: 'Cada par de grupos é treinado 2x por semana (dias 1 e 4, 2 e 5, 3 e 6).',
    diasSemana: '6x',
    nivel: ['avancado'],
    dias: [
      { letra: 'A', nome: 'Peito e Costas', exercicios: ['Supino reto', 'Barra fixa', 'Supino inclinado', 'Remada curvada', 'Crucifixo', 'Pulldown'] },
      { letra: 'B', nome: 'Ombros e Braços', exercicios: ['Desenvolvimento', 'Elevação lateral', 'Crucifixo invertido', 'Rosca direta', 'Rosca alternada', 'Tríceps testa', 'Tríceps corda'] },
      { letra: 'C', nome: 'Pernas e Abdômen', exercicios: ['Agachamento livre', 'Leg press', 'Stiff', 'Mesa flexora', 'Panturrilha', 'Abdominal'] },
    ],
  },
  {
    id: 'phul',
    nome: 'PHUL',
    descricao: 'Power Hypertrophy Upper Lower: dias de força (3–5 reps, 2–3 min) e de hipertrofia (8–12 reps, 60–90 s).',
    diasSemana: '4x',
    nivel: ['intermediario', 'avancado'],
    dias: [
      { letra: 'UF', nome: 'Upper Força', exercicios: comModo(FORCA, ['Supino reto', 'Remada curvada', 'Desenvolvimento', 'Barra fixa com carga', 'Rosca direta', 'Tríceps testa']) },
      { letra: 'LF', nome: 'Lower Força', exercicios: comModo(FORCA, ['Agachamento livre', 'Levantamento terra', 'Leg press', 'Mesa flexora', 'Panturrilha']) },
      { letra: 'UH', nome: 'Upper Hipertrofia', exercicios: ['Supino inclinado com halteres', 'Crucifixo', 'Remada baixa', 'Puxada frontal', 'Elevação lateral', 'Rosca martelo', 'Tríceps corda'] },
      { letra: 'LH', nome: 'Lower Hipertrofia', exercicios: ['Agachamento frontal', 'Afundo', 'Cadeira extensora', 'Cadeira flexora', 'Panturrilha sentado'] },
    ],
  },
  {
    id: 'phat',
    nome: 'PHAT',
    descricao: 'Power Hypertrophy Adaptive Training: dois dias de força (3–5 reps) e três de hipertrofia.',
    diasSemana: '5x',
    nivel: ['avancado'],
    dias: [
      { letra: '1', nome: 'Superior Força', exercicios: comModo(FORCA, ['Remada curvada', 'Barra fixa com carga', 'Supino reto', 'Desenvolvimento', 'Rosca direta', 'Tríceps testa']) },
      { letra: '2', nome: 'Inferior Força', exercicios: comModo(FORCA, ['Agachamento livre', 'Leg press', 'Mesa flexora', 'Panturrilha']) },
      { letra: '3', nome: 'Costas e Ombros Hipertrofia', exercicios: ['Remada curvada', 'Puxada frontal', 'Remada baixa', 'Desenvolvimento com halteres', 'Elevação lateral', 'Encolhimento'] },
      { letra: '4', nome: 'Pernas Hipertrofia', exercicios: ['Agachamento', 'Hack', 'Cadeira extensora', 'Stiff', 'Mesa flexora', 'Panturrilha'] },
      { letra: '5', nome: 'Peito e Braços Hipertrofia', exercicios: ['Supino inclinado', 'Supino com halteres', 'Crossover', 'Rosca Scott', 'Rosca martelo', 'Tríceps corda', 'Tríceps francês'] },
    ],
  },
];

// Normaliza um exercício do preset para o formato completo usado na ficha.
function normalizarExercicio(ex) {
  const base = typeof ex === 'string' ? { nome: ex } : ex;
  return { ...PADRAO, ...base };
}

// Versão "resolvida" (todos os campos preenchidos) — é o que a API entrega.
function resolver(preset) {
  return {
    ...preset,
    nivelLabel: preset.nivel.map((n) => NIVEIS[n]).join(' / '),
    dias: preset.dias.map((d) => ({ ...d, exercicios: d.exercicios.map(normalizarExercicio) })),
  };
}

const PRESETS_RESOLVIDOS = PRESETS.map(resolver);

module.exports = {
  PADRAO,
  NIVEIS,
  listar: () => PRESETS_RESOLVIDOS,
  buscar: (id) => PRESETS_RESOLVIDOS.find((p) => p.id === id) || null,
};
