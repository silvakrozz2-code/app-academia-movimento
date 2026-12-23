// =============================================
//  UTILS — Checagens comuns de entrada (datas, competência, planos)
// =============================================

const { planos } = require('../data/db.json');

const NOMES_PLANOS = planos.map((p) => p.name);

// "AAAA-MM-DD" que existe no calendário (recusa 2031-02-31, 2026-13-01 etc.).
function dataReal(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [a, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d));
  return dt.getUTCFullYear() === a && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Data de registro do dia a dia (água): real, no máximo 1 ano para trás e
// no máximo 1 dia à frente (fuso do celular pode estar adiantado em relação ao servidor).
function dataDeRegistro(s) {
  if (!dataReal(s)) return false;
  const alvo = Date.parse(`${s}T00:00:00Z`);
  const dia = 24 * 60 * 60 * 1000;
  const hoje = Date.now();
  return alvo >= hoje - 366 * dia && alvo <= hoje + dia;
}

// Competência de mensalidade "AAAA-MM" com mês de 01 a 12 e ano plausível.
function competencia(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}$/.test(s)) return false;
  const [a, m] = s.split('-').map(Number);
  return m >= 1 && m <= 12 && a >= 2020 && a <= 2100;
}

const planoValido = (nome) => NOMES_PLANOS.includes(nome);

module.exports = { NOMES_PLANOS, dataReal, dataDeRegistro, competencia, planoValido };
