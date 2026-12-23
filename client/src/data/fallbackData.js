// =============================================
//  DADOS DE DEMONSTRAÇÃO — usados quando a API/Firestore
//  ainda não está configurada, para o app continuar navegável.
// =============================================

export const exerciciosData = [
  { id: 'd1', name: 'Supino Reto', group: 'peito', sets: '4×10', diff: 'Intermediário', dc: 'd-m' },
  { id: 'd2', name: 'Crucifixo', group: 'peito', sets: '3×12', diff: 'Iniciante', dc: 'd-i' },
  { id: 'd3', name: 'Supino Inclinado', group: 'peito', sets: '4×10', diff: 'Intermediário', dc: 'd-m' },
  { id: 'd4', name: 'Puxada Frontal', group: 'costas', sets: '3×12', diff: 'Iniciante', dc: 'd-i' },
  { id: 'd5', name: 'Remada Curvada', group: 'costas', sets: '4×10', diff: 'Intermediário', dc: 'd-m' },
  { id: 'd6', name: 'Levantamento Terra', group: 'costas', sets: '5×5', diff: 'Avançado', dc: 'd-a' },
  { id: 'd7', name: 'Agachamento', group: 'pernas', sets: '5×8', diff: 'Avançado', dc: 'd-a' },
  { id: 'd8', name: 'Leg Press', group: 'pernas', sets: '4×12', diff: 'Iniciante', dc: 'd-i' },
  { id: 'd9', name: 'Cadeira Extensora', group: 'pernas', sets: '3×15', diff: 'Iniciante', dc: 'd-i' },
  { id: 'd10', name: 'HIIT Cardio', group: 'cardio', sets: '6 rd', diff: 'Avançado', dc: 'd-a' },
  { id: 'd12', name: 'Desenvolvimento', group: 'ombros', sets: '4×10', diff: 'Intermediário', dc: 'd-m' },
  { id: 'd13', name: 'Elevação Lateral', group: 'ombros', sets: '3×15', diff: 'Iniciante', dc: 'd-i' },
  { id: 'd14', name: 'Rosca Direta', group: 'biceps', sets: '3×12', diff: 'Iniciante', dc: 'd-i' },
  { id: 'd15', name: 'Rosca Martelo', group: 'biceps', sets: '3×12', diff: 'Iniciante', dc: 'd-i' },
];

export const gruposExercicios = ['todos', 'peito', 'costas', 'pernas', 'ombros', 'biceps', 'cardio'];

export const planosData = [
  { id: 'smart', name: 'Smart', preco: 79, iconClass: 'pi-red', icon: 'ti-bolt', gold: false, badge: 'ATIVO', badgeClass: 'red', features: ['Acesso livre', 'App incluso', 'Aulas coletivas'] },
  { id: 'black', name: 'Black', preco: 139, iconClass: 'pi-gold', icon: 'ti-crown', gold: true, badge: 'PREMIUM', badgeClass: 'gold', features: ['Personal trainer', 'Nutrição inclusa', 'Acesso 24h'] },
  { id: 'duo', name: 'Duo', preco: 119, iconClass: 'pi-red', icon: 'ti-users', gold: false, badge: null, badgeClass: null, features: ['2 acessos', 'Compartilhar', 'App incluso'] },
];

export const metasData = [
  { id: 'm1', icon: 'ti-barbell', iconClass: 'mi-r', name: 'Treinos por semana', atual: '4 de 5', meta: '5', pct: 80, fillClass: 'mf1', fillColor: 'var(--red)' },
  { id: 'm2', icon: 'ti-flame', iconClass: 'mi-g', name: 'Calorias queimadas', atual: '1.640 kcal', meta: '2.500', pct: 66, fillClass: 'mf2', fillColor: 'var(--green)' },
  { id: 'm3', icon: 'ti-clock', iconClass: 'mi-b', name: 'Tempo ativo', atual: '3h 20min', meta: '5h', pct: 67, fillClass: 'mf3', fillColor: 'var(--blue)' },
  { id: 'm4', icon: 'ti-weight', iconClass: 'mi-r', name: 'Perda de peso', atual: '-2,1 kg', meta: '-5 kg', pct: 42, fillClass: 'mf4', fillColor: 'var(--red)' },
];

export const treinoPersonal = {
  titulo: 'Peito & Tríceps',
  subtitulo: 'Enviado por Prof. Marcus • Hoje às 08:15',
  nota: 'João, foque na mente-músculo no supino. Descanso máximo de 60s entre as séries. Hidratação a cada 2 exercícios.',
  exercicios: [
    { nome: 'Supino Reto com Barra', detalhe: '4 séries × 10 reps • 70kg', badge: '4×10' },
    { nome: 'Supino Inclinado Haltere', detalhe: '3 séries × 12 reps • 30kg', badge: '3×12' },
    { nome: 'Crucifixo na Polia', detalhe: '3 séries × 15 reps • 20kg', badge: '3×15' },
    { nome: 'Tríceps Pulley', detalhe: '4 séries × 12 reps • 25kg', badge: '4×12' },
    { nome: 'Tríceps Corda', detalhe: '3 séries × 15 reps • 15kg', badge: '3×15' },
    { nome: 'Mergulho entre Bancos', detalhe: '3 séries × Até a falha', badge: 'FALHA' },
  ],
};

export const notificacoesData = [
  { id: 'n1', icon: 'ti-barbell', titulo: 'Treino disponível', sub: 'Prof. Marcus enviou seu treino de hoje', time: 'agora', read: false },
  { id: 'n2', icon: 'ti-target', titulo: 'Meta em andamento', sub: 'Você está a 80% da sua meta semanal', time: '2h', read: false },
  { id: 'n3', icon: 'ti-chart-bar', titulo: 'Relatório semanal', sub: 'Seu resumo da semana está pronto', time: '8h', read: true },
  { id: 'n4', icon: 'ti-bulb', titulo: 'Dica do dia', sub: 'Hidrate-se bem durante o treino', time: '1d', read: true },
];

export const usuarioData = {
  nome: 'João Silva',
  iniciais: 'JS',
  email: 'joao@academia.com',
  telefone: '+55 41 99999-0000',
  plano: 'Smart',
  personal: 'Prof. Marcus Lima',
  personalTel: '5541999990001',
  academiaWA: '5541999990002',
  membroDesde: '2024-01-15',
  stats: { treinos: 127, horas: 84, pesoPerdido: '-8kg' },
};

// Ficha ABC de exemplo (modo demonstração). No app real ela vem do professor, via /admin.
const ex = (id, nome, extra = {}) => ({ id, nome, series: 3, reps: '8–12', carga: '', descanso: '60–90 s', obs: '', ...extra });
export const fichaDemo = {
  divisao: 'ABC',
  observacoes: 'Empurrar, puxar e pernas em três dias.',
  atualizadoPor: { nome: 'Marcus Lima' },
  updatedAt: new Date().toISOString(),
  progresso: null,
  hoje: { diaId: 'demo-a', concluidoHoje: false },
  dias: [
    { id: 'demo-a', letra: 'A', nome: 'Peito, Ombro e Tríceps', exercicios: [
      ex('a1', 'Supino reto', { series: 4, reps: '10', carga: '70 kg', obs: 'Desça a barra devagar, 2 s na descida.' }),
      ex('a2', 'Supino inclinado', { carga: '30 kg' }),
      ex('a3', 'Crucifixo'),
      ex('a4', 'Desenvolvimento'),
      ex('a5', 'Elevação lateral'),
      ex('a6', 'Tríceps testa'),
      ex('a7', 'Tríceps corda'),
    ] },
    { id: 'demo-b', letra: 'B', nome: 'Costas e Bíceps', exercicios: [
      ex('b1', 'Puxada frontal'), ex('b2', 'Remada curvada'), ex('b3', 'Remada unilateral'),
      ex('b4', 'Pulldown'), ex('b5', 'Rosca direta'), ex('b6', 'Rosca martelo'),
    ] },
    { id: 'demo-c', letra: 'C', nome: 'Pernas', exercicios: [
      ex('c1', 'Agachamento livre'), ex('c2', 'Leg press'), ex('c3', 'Cadeira extensora'),
      ex('c4', 'Mesa flexora'), ex('c5', 'Stiff'), ex('c6', 'Panturrilha em pé'),
    ] },
  ],
};
