// =============================================
//  SEED — Prepara o banco
//  Uso:
//    node scripts/seed-firebase.js --producao   → Firestore real: só a base (exercícios, planos,
//                                                  grupos, contador de matrícula). NENHUM usuário.
//    node scripts/seed-firebase.js              → dados de DEMONSTRAÇÃO (alunos/pagamentos fictícios
//                                                  com senhas de teste) — SÓ no banco local.
// =============================================
// Trava de segurança: dados de demonstração têm senhas conhecidas (ex.: dono de teste).
// Por isso o modo demonstração se RECUSA a rodar no Firestore de verdade.

require('dotenv').config();
const { db, isLocalDb } = require('../config/firebase');
const { aplicarSeed } = require('./seedData');

const PRODUCAO = process.argv.includes('--producao');
const sair = (code = 0) => setTimeout(() => process.exit(code), 300); // banco local grava com atraso

(async () => {
  if (!PRODUCAO && !isLocalDb) {
    console.error('RECUSADO: dados de demonstração (com senhas de teste) não podem ir para o Firestore real.');
    console.error('Use: node scripts/seed-firebase.js --producao');
    return sair(1);
  }

  if (PRODUCAO) {
    // Nunca reprocessa um banco já preparado (não mexe no contador de matrícula com alunos existentes).
    const cont = await db.collection('config').doc('contadores').get();
    const usuarios = await db.collection('usuarios').limit(1).get();
    if (cont.exists || !usuarios.empty) {
      console.log('O banco já foi preparado antes (config/contadores ou usuarios existem). Nada foi alterado.');
      return sair(0);
    }
    console.log(`Preparando ${isLocalDb ? 'o banco LOCAL' : 'o Firestore'} — modo PRODUÇÃO (sem dados fictícios)...\n`);
    await aplicarSeed(db, console.log, 'producao');
    console.log('\nPronto. Nenhum usuário foi criado: alunos entram pelo app; dono e professores pelas listas de e-mail.');
    return sair(0);
  }

  console.log('Populando o banco LOCAL (data/local-db.json) com dados de DEMONSTRAÇÃO...\n');
  await aplicarSeed(db, console.log, 'demo');
  console.log(`
Concluído. Logins de exemplo (só no banco local):
  Dono ........ dono@movimento.com   / movimento123   → /admin
  Professor ... marcus@movimento.com / 123456         → /admin
  Aluno ....... joao@academia.com    / 123456         → /  (matrícula 1001)
`);
  return sair(0);
})().catch((err) => {
  console.error('\nErro no seed:', err);
  process.exit(1);
});
