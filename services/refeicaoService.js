// =============================================
//  SERVICE — Refeições (diário de calorias do aluno)
// =============================================

const Refeicao = require('../models/Refeicao');
const User = require('../models/User');

const erro = (msg, statusCode) => Object.assign(new Error(msg), { statusCode });
const TIPOS = ['cafe', 'almoco', 'lanche', 'jantar', 'outro'];
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const META_PADRAO = 2000;

const n = (v, max) => {
  const x = Number(v);
  return Number.isFinite(x) && x >= 0 ? Math.min(max, Math.round(x * 10) / 10) : 0;
};

function somar(itens) {
  const t = itens.reduce((a, i) => ({
    kcal: a.kcal + i.kcal, proteina: a.proteina + i.proteina, carbo: a.carbo + i.carbo, gordura: a.gordura + i.gordura,
  }), { kcal: 0, proteina: 0, carbo: 0, gordura: 0 });
  return { kcal: Math.round(t.kcal), proteina: n(t.proteina, 1e4), carbo: n(t.carbo, 1e4), gordura: n(t.gordura, 1e4) };
}

class RefeicaoService {
  async dia(usuarioId, data) {
    if (!DATA.test(String(data))) throw erro('Data inválida (use AAAA-MM-DD).', 400);
    const [refeicoes, user] = await Promise.all([Refeicao.findByUserAndDate(usuarioId, data), User.findById(usuarioId)]);
    return {
      data,
      refeicoes,
      total: somar(refeicoes.map((r) => r.total)),
      metaKcal: user?.metaKcal || META_PADRAO,
    };
  }

  // Calorias por dia (para o gráfico da semana).
  async semana(usuarioId, ate) {
    if (!DATA.test(String(ate))) throw erro('Data inválida (use AAAA-MM-DD).', 400);
    const fim = new Date(`${ate}T12:00:00`);
    const dias = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(fim);
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().slice(0, 10);
    });
    const lista = await Refeicao.findByUserSince(usuarioId, dias[0]);
    return dias.map((d) => ({ data: d, kcal: Math.round(lista.filter((r) => r.data === d).reduce((a, r) => a + r.total.kcal, 0)) }));
  }

  async criar(usuarioId, body) {
    const itensBrutos = Array.isArray(body.itens) ? body.itens : [];
    if (itensBrutos.length === 0) throw erro('Adicione pelo menos um alimento.', 400);
    if (itensBrutos.length > 30) throw erro('No máximo 30 alimentos por refeição.', 400);
    const itens = itensBrutos.map((i) => ({
      nome: String(i.nome || '').trim().slice(0, 80) || 'Alimento',
      gramas: n(i.gramas, 5000),
      kcal: n(i.kcal, 10000),
      proteina: n(i.proteina, 1000),
      carbo: n(i.carbo, 1000),
      gordura: n(i.gordura, 1000),
      fonte: String(i.fonte || '').slice(0, 40),
      ref: String(i.ref || '').slice(0, 40),
    }));
    return Refeicao.create({
      usuarioId,
      data: DATA.test(String(body.data)) ? body.data : new Date().toISOString().slice(0, 10),
      tipo: TIPOS.includes(body.tipo) ? body.tipo : 'outro',
      origem: ['foto', 'codigo', 'manual'].includes(body.origem) ? body.origem : 'manual',
      itens,
      total: somar(itens),
      // Medição de acerto da IA (sem foto): 1º palpite e se o aluno aceitou sem corrigir.
      ...(body.ia && typeof body.ia === 'object' ? { ia: { primeiro: String(body.ia.primeiro || '').slice(0, 40), aceito: body.ia.aceito === true, aprendido: body.ia.aprendido === true } } : {}),
    });
  }

  async remover(usuarioId, id) {
    const r = await Refeicao.findById(id);
    if (!r || r.usuarioId !== usuarioId) throw erro('Refeição não encontrada.', 404);
    await Refeicao.delete(id);
    return true;
  }

  async definirMeta(usuarioId, metaKcal) {
    const v = Math.round(Number(metaKcal));
    if (!Number.isFinite(v) || v < 800 || v > 8000) throw erro('Meta deve ficar entre 800 e 8000 kcal.', 400);
    await User.update(usuarioId, { metaKcal: v });
    return { metaKcal: v };
  }
}

module.exports = new RefeicaoService();
