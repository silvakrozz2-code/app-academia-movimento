// =============================================
//  MIDDLEWARE — Contador de tentativas GUARDADO NO BANCO
// =============================================
// Na Vercel cada requisição pode cair num servidor diferente. Com o contador só na memória,
// "5 tentativas de login" viravam 5 POR SERVIDOR — quem insistisse ganhava várias vezes o
// limite. Aqui a contagem fica no banco (coleção "limites"), igual para todos os servidores.
//
// - Usado só nas rotas sensíveis (login, cadastro, criação, análise de foto).
// - A chave (IP, e-mail, id do aluno) vira HASH: o banco não guarda IP/e-mail.
// - Banco fora do ar/lento → conta na memória deste servidor (como antes). Um problema
//   nosso nunca pode impedir o aluno de entrar.
// - Cada registro tem "expiraEm": dá para ligar a limpeza automática (TTL) do Firestore
//   nesse campo da coleção "limites" (opcional; os registros são minúsculos).
// =============================================

const crypto = require('crypto');
const { db } = require('../config/firebase');

const COLECAO = 'limites';
const PRAZO_BANCO_MS = 2500;

const comPrazo = (p) => Promise.race([
  p,
  new Promise((_, rej) => { setTimeout(() => rej(new Error('banco lento')), PRAZO_BANCO_MS); }),
]);

class LimiteNoBanco {
  /** @param {string} nome  nome do limitador (separa as contagens de cada um) */
  constructor(nome) {
    this.nome = nome;
    this.prefix = nome;
    this.localKeys = false;
    this.memoria = new Map(); // reserva quando o banco falha: id → { n, ate }
  }

  init(opcoes) { this.windowMs = opcoes.windowMs; }

  janela(key) {
    const n = Math.floor(Date.now() / this.windowMs);
    const id = crypto.createHash('sha256').update(`${this.nome}|${key}|${n}`).digest('hex').slice(0, 40);
    return { ref: db.collection(COLECAO).doc(id), resetTime: new Date((n + 1) * this.windowMs), id };
  }

  naMemoria(id, resetTime, delta) {
    const agora = Date.now();
    if (this.memoria.size > 5000) for (const [k, v] of this.memoria) if (v.ate < agora) this.memoria.delete(k);
    const atual = this.memoria.get(id);
    const n = Math.max(0, (atual && atual.ate > agora ? atual.n : 0) + delta);
    this.memoria.set(id, { n, ate: resetTime.getTime() });
    return n;
  }

  async increment(key) {
    const { ref, resetTime, id } = this.janela(key);
    try {
      const total = await comPrazo(db.runTransaction(async (tx) => {
        const s = await tx.get(ref);
        const n = (s.exists ? Number(s.data().n) || 0 : 0) + 1;
        tx.set(ref, { n, expiraEm: resetTime });
        return n;
      }));
      return { totalHits: total, resetTime };
    } catch (e) {
      console.warn(`[limite ${this.nome}] banco indisponível, contando na memória: ${e.message}`);
      return { totalHits: this.naMemoria(id, resetTime, 1), resetTime };
    }
  }

  async decrement(key) {
    const { ref, resetTime, id } = this.janela(key);
    try {
      await comPrazo(db.runTransaction(async (tx) => {
        const s = await tx.get(ref);
        if (s.exists) tx.set(ref, { n: Math.max(0, (Number(s.data().n) || 0) - 1), expiraEm: resetTime });
      }));
    } catch { this.naMemoria(id, resetTime, -1); }
  }

  async resetKey(key) {
    const { ref, id } = this.janela(key);
    this.memoria.delete(id);
    try { await comPrazo(ref.delete()); } catch { /* expira sozinho no fim da janela */ }
  }
}

module.exports = { LimiteNoBanco };
