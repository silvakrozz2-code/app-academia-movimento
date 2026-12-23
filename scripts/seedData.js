// =============================================
//  SEED DATA — monta o conjunto de dados de exemplo
// =============================================
// Usado por scripts/seed-firebase.js (Firestore) e pelo boot com banco local.
// TODOS os nomes, telefones e pagamentos aqui são FICTÍCIOS — substitua pelos reais.
//
// Logins de exemplo:
//   Dono ........ dono@movimento.com    / movimento123
//   Professor ... marcus@movimento.com  / 123456
//   Professora .. ana@movimento.com     / 123456
//   Aluno ....... joao@academia.com     / 123456   (matrícula 1001)
// =============================================

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const presets = require('../data/presets');

const id = () => crypto.randomUUID();
const curto = () => crypto.randomUUID().slice(0, 8);
const iniciais = (nome) => {
  const p = nome.trim().split(/\s+/);
  return (p.length === 1 ? p[0].slice(0, 2) : p[0][0] + p[p.length - 1][0]).toUpperCase();
};
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const mesAtras = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return ymd(d).slice(0, 7); };

function fichaDePreset(presetId, alunoId, professor, diasAtras = 3) {
  const p = presets.buscar(presetId);
  const quando = new Date(Date.now() - diasAtras * 86400000).toISOString();
  return {
    alunoId,
    presetId: p.id,
    divisao: p.nome,
    observacoes: p.descricao,
    dias: p.dias.map((d) => ({ id: curto(), letra: d.letra, nome: d.nome, exercicios: d.exercicios.map((e) => ({ id: curto(), ...e })) })),
    progresso: null,
    atualizadoPor: { id: professor.id, nome: professor.nome },
    createdAt: quando,
    updatedAt: quando,
  };
}

async function montarSeed() {
  const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'db.json'), 'utf-8'));
  const hash = (s) => bcrypt.hash(s, 10);
  const agora = new Date().toISOString();
  const preco = Object.fromEntries(base.planos.map((p) => [p.name, p.preco]));

  // ─── Equipe ────────────────────────────────
  const dono = {
    id: id(), nome: 'Ricardo Alves', email: 'dono@movimento.com', senha: await hash('movimento123'),
    telefone: '5541999990002', role: 'dono', plano: '', ativo: true,
  };
  const marcus = {
    id: id(), nome: 'Marcus Lima', email: 'marcus@movimento.com', senha: await hash('123456'),
    telefone: '5541999990001', role: 'professor', plano: '', ativo: true,
  };
  const ana = {
    id: id(), nome: 'Ana Ferreira', email: 'ana@movimento.com', senha: await hash('123456'),
    telefone: '5541999990003', role: 'professor', plano: '', ativo: true,
  };
  const equipe = [dono, marcus, ana];

  // ─── Alunos ────────────────────────────────
  const joaoBase = base.usuarios[0];
  const senhaAluno = await hash('123456');
  const lista = [
    // [nome, plano, professor, preset, ativo]
    ['Carla Mendes', 'Black', ana, 'abcd', true],
    ['Pedro Henrique Souza', 'Smart', marcus, 'full-body', true],
    ['Beatriz Rocha', 'Duo', ana, 'ab', true],
    ['Lucas Oliveira', 'Black', marcus, 'ppl', true],
    ['Fernanda Costa', 'Smart', ana, null, true],
    ['Rafael Martins', 'Smart', marcus, 'upper-lower', true],
    ['Juliana Pereira', 'Duo', ana, 'abc', true],
    ['Gustavo Ribeiro', 'Black', marcus, 'phul', true],
    ['Mariana Lopes', 'Smart', null, null, true],
    ['Thiago Almeida', 'Smart', marcus, 'abc', false],
  ];

  const joao = {
    ...joaoBase,
    senha: senhaAluno, // gerado na hora — nenhum hash de senha fica gravado no repositório
    personal: marcus.nome,
    personalTel: marcus.telefone,
    academiaWA: dono.telefone,
    role: 'aluno',
    matricula: '1001',
    professorId: marcus.id,
    ativo: true,
  };
  const alunos = [joao];
  lista.forEach(([nome, plano, prof, , ativo], i) => {
    const criado = new Date(Date.now() - (i < 2 ? 5 : 30 + i * 20) * 86400000).toISOString();
    alunos.push({
      id: id(), nome, iniciais: iniciais(nome),
      email: `${nome.split(' ')[0].toLowerCase()}@exemplo.com`,
      senha: senhaAluno,
      telefone: `55419988${String(10000 + i * 731).slice(-5)}`,
      plano, personal: prof?.nome || '', personalTel: prof?.telefone || '', academiaWA: dono.telefone,
      membroDesde: criado, stats: { treinos: 0, horas: 0, pesoPerdido: '0kg' },
      role: 'aluno', matricula: String(1002 + i), professorId: prof?.id || null, ativo,
      createdAt: criado, updatedAt: criado,
    });
  });

  // ─── Fichas ────────────────────────────────
  const fichas = [fichaDePreset('abc', joao.id, marcus, 1)];
  lista.forEach(([, , prof, presetId], i) => {
    if (presetId && prof) fichas.push(fichaDePreset(presetId, alunos[i + 1].id, prof, 2 + i * 3));
  });
  // João já fez o treino A ontem: hoje o app mostra o B.
  const ontem = ymd(new Date(Date.now() - 86400000));
  fichas[0].progresso = { ultimoDiaId: fichas[0].dias[0].id, data: ontem };
  // Ajuste de exemplo feito pelo professor (carga e observação).
  fichas[0].dias[0].exercicios[0].carga = '70 kg';
  fichas[0].dias[0].exercicios[0].obs = 'Desça a barra devagar, 2 s na descida.';
  fichas[0].dias[1].exercicios[0].carga = '55 kg';

  // ─── Mensalidades (últimos 6 meses) ────────
  const mensalidades = [];
  const hojeStr = ymd(new Date());
  for (let n = 5; n >= 0; n -= 1) {
    const comp = mesAtras(n);
    alunos.forEach((a, i) => {
      if (!a.ativo && n === 0) return;
      if (String(a.createdAt).slice(0, 7) > comp) return;
      const venc = `${comp}-10`;
      // Mês atual: alguns pendentes/atrasados; meses anteriores: quase todos pagos.
      let pago = true;
      if (n === 0) pago = i % 3 !== 1;
      if (n === 1 && i === 5) pago = false; // um atraso antigo
      if (n === 0 && venc > hojeStr && i % 2 === 0) pago = false;
      mensalidades.push({
        id: id(), alunoId: a.id, competencia: comp, valor: preco[a.plano] || 79, plano: a.plano,
        vencimento: venc, status: pago ? 'pago' : 'pendente',
        pagoEm: pago ? `${comp}-0${1 + (i % 9)}` : null, forma: pago ? ['pix', 'cartao', 'dinheiro'][i % 3] : null,
        createdAt: `${comp}-01T08:00:00.000Z`,
      });
    });
  }

  // ─── Metas e notificações do João ──────────
  const metas = base.metas.map((m) => ({ ...m, usuarioId: joao.id, createdAt: agora }));
  const notificacoes = base.notificacoes.map((n, i) => ({
    ...n, usuarioId: joao.id, sub: n.sub.replace('Prof. Marcus', 'Marcus Lima'),
    createdAt: new Date(Date.now() - i * 3600000 * 5).toISOString(),
  }));

  const usuarios = [...equipe, ...alunos].map((u) => ({
    iniciais: iniciais(u.nome), membroDesde: agora, stats: { treinos: 0, horas: 0, pesoPerdido: '0kg' },
    createdAt: agora, updatedAt: agora, personal: '', personalTel: '', academiaWA: '', telefone: '',
    ...u,
  }));

  return {
    usuarios,
    exercicios: base.exercicios,
    treinos: base.treinos.map((t) => ({ ...t, subtitulo: 'Treino padrão da academia' })),
    metas,
    notificacoes,
    planos: base.planos,
    fichas: fichas.map((f) => ({ ...f, id: f.alunoId })),
    mensalidades,
    config: [
      { id: 'gruposExercicios', grupos: base.gruposExercicios },
      { id: 'contadores', matricula: 1000 + alunos.length },
    ],
  };
}

// Dados REAIS da academia, sem nenhum aluno/pagamento fictício (para o Firestore de produção).
// Pessoas entram pelo app (Google ou e-mail/senha); dono e professores pelas listas de e-mail.
function montarBase() {
  const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'db.json'), 'utf-8'));
  return {
    exercicios: base.exercicios,
    planos: base.planos,
    config: [
      { id: 'gruposExercicios', grupos: base.gruposExercicios },
      { id: 'contadores', matricula: 1000 },
    ],
  };
}

// Grava o seed em qualquer "db" com a API do Firestore (real ou local).
// modo 'producao' → só a base real; padrão → dados de demonstração completos.
async function aplicarSeed(db, log = () => {}, modo = 'demo') {
  const dados = modo === 'producao' ? montarBase() : await montarSeed();
  for (const [colecao, docs] of Object.entries(dados)) {
    for (const doc of docs) {
      const { id: docId, ...resto } = doc;
      await db.collection(colecao).doc(docId).set(resto);
    }
    log(`  - ${colecao}: ${docs.length}`);
  }
  return dados;
}

module.exports = { montarSeed, montarBase, aplicarSeed };
