// =============================================
//  SERVICE — Fichas de treino
// =============================================

const crypto = require('crypto');
const Ficha = require('../models/Ficha');
const User = require('../models/User');
const avisos = require('../utils/avisos');
const presets = require('../data/presets');
const helpers = require('../utils/helpers');

const erro = (msg, statusCode) => Object.assign(new Error(msg), { statusCode });
const novoId = () => crypto.randomUUID().slice(0, 8);
const txt = (v, max, fallback = '') => String(v ?? fallback).trim().slice(0, max);

const LIMITES = { dias: 7, exercicios: 20 };

// Limpa tudo que vem do painel: só campos conhecidos, tamanhos limitados.
function sanitizarExercicio(ex = {}) {
  const series = parseInt(ex.series, 10);
  return {
    id: txt(ex.id, 20) || novoId(),
    nome: txt(ex.nome, 80),
    series: Number.isFinite(series) ? Math.min(20, Math.max(1, series)) : presets.PADRAO.series,
    reps: txt(ex.reps, 20, presets.PADRAO.reps),
    carga: txt(ex.carga, 20),
    descanso: txt(ex.descanso, 20, presets.PADRAO.descanso),
    obs: txt(ex.obs, 200),
  };
}

function sanitizarDias(dias) {
  if (!Array.isArray(dias)) throw erro('A ficha precisa de uma lista de dias.', 400);
  if (dias.length === 0) throw erro('A ficha precisa de pelo menos um dia de treino.', 400);
  if (dias.length > LIMITES.dias) throw erro(`No máximo ${LIMITES.dias} dias por ficha.`, 400);

  return dias.map((d, i) => {
    const exercicios = Array.isArray(d.exercicios) ? d.exercicios : [];
    if (exercicios.length > LIMITES.exercicios) {
      throw erro(`No máximo ${LIMITES.exercicios} exercícios por dia.`, 400);
    }
    const limpos = exercicios.map(sanitizarExercicio).filter((e) => e.nome);
    return {
      id: txt(d.id, 20) || novoId(),
      letra: txt(d.letra, 8) || String.fromCharCode(65 + i),
      nome: txt(d.nome, 60) || `Treino ${String.fromCharCode(65 + i)}`,
      exercicios: limpos,
    };
  });
}

// Copia profunda do preset → ficha do aluno (ids novos em tudo).
function copiarPreset(preset) {
  return preset.dias.map((d) => ({
    id: novoId(),
    letra: d.letra,
    nome: d.nome,
    exercicios: d.exercicios.map((ex) => ({ id: novoId(), ...ex })),
  }));
}

async function garantirAluno(alunoId) {
  const aluno = await User.findById(alunoId);
  if (!aluno || aluno.role !== 'aluno') throw erro('Aluno não encontrado.', 404);
  return aluno;
}

const autor = (user) => ({ id: user.id, nome: user.nome });

// Sino + notificação no celular (utils/avisos.js). Nunca impede salvar a ficha.
async function avisarAluno(alunoId, professor, titulo) {
  await avisos.avisarAluno(alunoId, {
    titulo,
    sub: `${professor.nome} atualizou sua ficha de treino`,
    icon: 'ti-barbell',
    url: '/#/exercicios',
  });
}

class FichaService {
  listarPresets() {
    return presets.listar();
  }

  async buscar(alunoId) {
    await garantirAluno(alunoId);
    return Ficha.findByAluno(alunoId);
  }

  // Aplica (ou troca para) um preset: sempre substitui os dias atuais por uma cópia nova.
  async aplicarPreset(alunoId, presetId, professor) {
    await garantirAluno(alunoId);
    const preset = presets.buscar(presetId);
    if (!preset) throw erro('Preset não encontrado.', 404);
    const ficha = await Ficha.save(alunoId, {
      presetId: preset.id,
      divisao: preset.nome,
      observacoes: preset.descricao,
      dias: copiarPreset(preset),
      progresso: null, // nova divisão recomeça a rotação no primeiro dia
      atualizadoPor: autor(professor),
    });
    await avisarAluno(alunoId, professor, 'Nova ficha de treino');
    return ficha;
  }

  // Ficha do zero ("Personalizado").
  async criarPersonalizada(alunoId, professor) {
    await garantirAluno(alunoId);
    return Ficha.save(alunoId, {
      presetId: null,
      divisao: 'Personalizado',
      observacoes: '',
      dias: [{ id: novoId(), letra: 'A', nome: 'Treino A', exercicios: [] }],
      progresso: null,
      atualizadoPor: autor(professor),
    });
  }

  // Salva a ficha editada pelo professor (substituição completa dos dias).
  async salvar(alunoId, dados, professor) {
    await garantirAluno(alunoId);
    const atual = await Ficha.findByAluno(alunoId);
    const dias = sanitizarDias(dados.dias);
    // Se o dia que o aluno fez por último sumiu, a rotação recomeça.
    const progresso = atual?.progresso && dias.some((d) => d.id === atual.progresso.ultimoDiaId)
      ? atual.progresso
      : null;
    const ficha = await Ficha.save(alunoId, {
      presetId: atual?.presetId ?? dados.presetId ?? null,
      divisao: txt(dados.divisao, 60) || atual?.divisao || 'Personalizado',
      observacoes: txt(dados.observacoes, 500),
      dias,
      progresso,
      atualizadoPor: autor(professor),
    });
    await avisarAluno(alunoId, professor, 'Seu treino foi atualizado');
    return ficha;
  }

  async remover(alunoId) {
    await garantirAluno(alunoId);
    return Ficha.delete(alunoId);
  }

  // ─── Lado do aluno ──────────────────────────
  // Próximo dia da rotação. Se o aluno já concluiu um dia hoje, ele continua sendo "o de hoje".
  diaDeHoje(ficha, hoje = helpers.formatDate().slice(0, 10)) {
    if (!ficha || ficha.dias.length === 0) return { diaId: null, concluidoHoje: false };
    const p = ficha.progresso;
    const idx = p ? ficha.dias.findIndex((d) => d.id === p.ultimoDiaId) : -1;
    if (idx >= 0 && p.data === hoje) return { diaId: ficha.dias[idx].id, concluidoHoje: true };
    const proximo = ficha.dias[(idx + 1) % ficha.dias.length];
    return { diaId: proximo.id, concluidoHoje: false };
  }

  async minha(alunoId, hoje) {
    const ficha = await Ficha.findByAluno(alunoId);
    if (!ficha) return null;
    return { ...ficha, hoje: this.diaDeHoje(ficha, hoje) };
  }

  async concluirDia(alunoId, diaId, data) {
    const ficha = await Ficha.findByAluno(alunoId);
    if (!ficha) throw erro('Você ainda não tem ficha de treino.', 404);
    if (!ficha.dias.some((d) => d.id === diaId)) throw erro('Dia de treino não encontrado.', 404);
    const dia = /^\d{4}-\d{2}-\d{2}$/.test(String(data)) ? data : helpers.formatDate().slice(0, 10);
    const atualizada = await Ficha.update(alunoId, { progresso: { ultimoDiaId: diaId, data: dia } });
    return { ...atualizada, hoje: this.diaDeHoje(atualizada, dia) };
  }
}

module.exports = new FichaService();
