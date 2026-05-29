// =============================================
//  DADOS — Exercícios, Planos, Metas, Perfil
// =============================================

export const exerciciosData = [
  { name: 'Supino Reto',       group: 'peito',   emoji: '🏋️', sets: '4×10', diff: 'Intermediário', dc: 'd-m', bg: '#1a0505' },
  { name: 'Crucifixo',         group: 'peito',   emoji: '🦅', sets: '3×12', diff: 'Iniciante',     dc: 'd-i', bg: '#051515' },
  { name: 'Supino Inclinado',  group: 'peito',   emoji: '💪', sets: '4×10', diff: 'Intermediário', dc: 'd-m', bg: '#1a0505' },
  { name: 'Puxada Frontal',    group: 'costas',  emoji: '🔝', sets: '3×12', diff: 'Iniciante',     dc: 'd-i', bg: '#051515' },
  { name: 'Remada Curvada',    group: 'costas',  emoji: '⚓', sets: '4×10', diff: 'Intermediário', dc: 'd-m', bg: '#1a0a02' },
  { name: 'Levantamento Terra',group: 'costas',  emoji: '🏗️', sets: '5×5',  diff: 'Avançado',      dc: 'd-a', bg: '#1a0505' },
  { name: 'Agachamento',       group: 'pernas',  emoji: '🦵', sets: '5×8',  diff: 'Avançado',      dc: 'd-a', bg: '#1a0505' },
  { name: 'Leg Press',         group: 'pernas',  emoji: '🚀', sets: '4×12', diff: 'Iniciante',     dc: 'd-i', bg: '#051515' },
  { name: 'Cadeira Extensora', group: 'pernas',  emoji: '🪑', sets: '3×15', diff: 'Iniciante',     dc: 'd-i', bg: '#051515' },
  { name: 'HIIT Cardio',       group: 'cardio',  emoji: '🔥', sets: '6 rd', diff: 'Avançado',      dc: 'd-a', bg: '#1a0505' },
  { name: 'Corda Naval',       group: 'cardio',  emoji: '🌊', sets: '5 rd', diff: 'Avançado',      dc: 'd-a', bg: '#1a0505' },
  { name: 'Desenvolvimento',   group: 'ombros',  emoji: '🏔️', sets: '4×10', diff: 'Intermediário', dc: 'd-m', bg: '#1a0a02' },
  { name: 'Elevação Lateral',  group: 'ombros',  emoji: '✈️', sets: '3×15', diff: 'Iniciante',     dc: 'd-i', bg: '#051515' },
  { name: 'Rosca Direta',      group: 'biceps',  emoji: '💪', sets: '3×12', diff: 'Iniciante',     dc: 'd-i', bg: '#051515' },
  { name: 'Rosca Martelo',     group: 'biceps',  emoji: '🔨', sets: '3×12', diff: 'Iniciante',     dc: 'd-i', bg: '#051515' },
];

export const gruposExercicios = ['todos','peito','costas','pernas','ombros','biceps','cardio'];

// =============================================
//  PLANOS
// =============================================
export const planosData = [
  {
    id: 'smart', name: 'Smart', preco: 79,
    iconClass: 'pi-red', icon: 'ti-bolt', gold: false, ativo: true,
    badge: 'ATIVO', badgeClass: 'red',
    features: ['Acesso livre', 'App incluso', 'Aulas coletivas'],
  },
  {
    id: 'black', name: 'Black', preco: 139,
    iconClass: 'pi-gold', icon: 'ti-crown', gold: true, ativo: false,
    badge: 'PREMIUM', badgeClass: 'gold',
    features: ['Personal trainer', 'Nutrição inclusa', 'Acesso 24h'],
  },
  {
    id: 'duo', name: 'Duo', preco: 119,
    iconClass: 'pi-red', icon: 'ti-users', gold: false, ativo: false,
    badge: null, badgeClass: null,
    features: ['2 acessos', 'Compartilhar', 'App incluso'],
  },
];

// =============================================
//  METAS
// =============================================
export const metasData = [
  { icon: 'ti-barbell', iconClass: 'mi-r', name: 'Treinos por semana', atual: '4', meta: '5', fillColor: 'var(--red)',   pct: 80, fillClass: 'mf1', unidade: '' },
  { icon: 'ti-flame',   iconClass: 'mi-g', name: 'Calorias queimadas', atual: '1.640', meta: '2.500', fillColor: 'var(--green)', pct: 66, fillClass: 'mf2', unidade: ' kcal' },
  { icon: 'ti-clock',   iconClass: 'mi-b', name: 'Tempo ativo', atual: '3h 20min', meta: '5h', fillColor: 'var(--blue)',  pct: 67, fillClass: 'mf3', unidade: '' },
  { icon: 'ti-weight',  iconClass: 'mi-r', name: 'Perda de peso', atual: '-2,1 kg', meta: '-5 kg', fillColor: 'var(--red)',   pct: 42, fillClass: 'mf4', unidade: '' },
];

// =============================================
//  TREINO DO PERSONAL (por usuário)
// =============================================
export const treinoPersonal = {
  titulo: 'Peito & Tríceps',
  subtitulo: 'Enviado por Prof. Marcus • Hoje às 08:15',
  nota: 'João, foque na mente-músculo no supino. Descanso máximo de 60s entre as séries. Hidratação a cada 2 exercícios. 💪',
  exercicios: [
    { nome: 'Supino Reto com Barra',  detalhe: '4 séries × 10 reps • 70kg', badge: '4×10' },
    { nome: 'Supino Inclinado Haltere',detalhe: '3 séries × 12 reps • 30kg', badge: '3×12' },
    { nome: 'Crucifixo na Polia',     detalhe: '3 séries × 15 reps • 20kg', badge: '3×15' },
    { nome: 'Tríceps Pulley',         detalhe: '4 séries × 12 reps • 25kg', badge: '4×12' },
    { nome: 'Tríceps Corda',          detalhe: '3 séries × 15 reps • 15kg', badge: '3×15' },
    { nome: 'Mergulho entre Bancos',  detalhe: '3 séries × Até a falha',    badge: 'FALHA' },
  ],
};

// =============================================
//  NOTIFICAÇÕES
// =============================================
export const notificacoesData = [
  { titulo: '🏋️ Treino disponível!', sub: 'Prof. Marcus enviou seu treino de hoje', time: 'agora', read: false },
  { titulo: '🎯 Meta em andamento',  sub: 'Você está a 80% da sua meta semanal', time: '2h', read: false },
  { titulo: '📊 Relatório semanal',  sub: 'Seu resumo da semana está pronto', time: '8h', read: true },
  { titulo: '💡 Dica do dia',        sub: 'Hidrate-se bem durante o treino', time: '1d', read: true },
];

// =============================================
//  PERFIL DO USUÁRIO
// =============================================
export const usuarioData = {
  nome: 'João Silva',
  iniciais: 'JS',
  email: 'joao@academia.com',
  telefone: '+55 41 99999-0000',
  plano: 'Smart',
  personal: 'Prof. Marcus Lima',
  personalTel: '5541999990001', // número WhatsApp sem formatação
  academiaWA: '5541999990002',  // WhatsApp da academia
  membroDesde: 'Jan 2024',
  mesesMembro: 17,
  stats: { treinos: 127, horas: 84, peso: '-8kg' },
};
