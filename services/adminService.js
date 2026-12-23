// =============================================
//  SERVICE — Painel administrativo (professor e dono)
// =============================================

const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Ficha = require('../models/Ficha');
const Mensalidade = require('../models/Mensalidade');
const { planos } = require('../data/db.json');
const helpers = require('../utils/helpers');
const contaFirebase = require('../utils/contaFirebase');
const { avisarAluno } = require('../utils/avisos');
const { papelPorEmail } = require('../utils/papeis');
const { competencia: competenciaValida } = require('../utils/validacao');

const erro = (msg, statusCode) => Object.assign(new Error(msg), { statusCode });

const hoje = () => helpers.formatDate().slice(0, 10);
const competenciaAtual = () => hoje().slice(0, 7);
const precoDoPlano = (nome) => (planos.find((p) => p.name === nome) || planos[0]).preco;

// Remove acentos e caixa para a busca por nome.
const normalizar = (s = '') => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function statusMensalidade(m, ref = hoje()) {
  if (!m) return 'sem-cobranca';
  if (m.status === 'pago') return 'pago';
  return m.vencimento < ref ? 'atrasado' : 'pendente';
}

// Professor (ou dono) que pode receber alunos: precisa existir e estar ativo.
// Sem id → null (aluno fica sem professor).
async function professorAtivo(id) {
  if (!id) return null;
  const prof = await User.findById(String(id));
  if (!prof || prof.role === 'aluno') throw erro('Professor inválido.', 400);
  if (prof.ativo === false) throw erro('Este professor está desativado. Escolha outro.', 400);
  return prof;
}

const diasEntre =(a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

function competenciasAnteriores(n, base = competenciaAtual()) {
  const [y, m] = base.split('-').map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(y, m - 1 - (n - 1 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
}

class AdminService {
  // ─── Alunos ──────────────────────────────────
  async _alunos() {
    const todos = await User.findAll();
    return todos.filter((u) => u.role === 'aluno');
  }

  async _mapaProfessores() {
    const staff = (await User.findAll()).filter((u) => u.role !== 'aluno');
    return new Map(staff.map((p) => [p.id, p.nome]));
  }

  // Busca por nome (sem acento, parcial) ou matrícula (exata ou prefixo).
  async listarAlunos({ q = '', viewer }) {
    const termo = normalizar(q).replace(/^#/, '');
    const [alunos, fichas, professores] = await Promise.all([
      this._alunos(),
      Ficha.findAll(),
      this._mapaProfessores(),
    ]);
    const fichaPorAluno = new Map(fichas.map((f) => [f.alunoId, f]));

    let mensalidadePorAluno = new Map();
    if (viewer.role === 'dono') {
      const doMes = await Mensalidade.findByCompetencia(competenciaAtual());
      mensalidadePorAluno = new Map(doMes.map((m) => [m.alunoId, m]));
    }

    const filtrados = !termo ? alunos : alunos.filter((a) => {
      if (/^\d+$/.test(termo)) return String(a.matricula || '').startsWith(termo);
      return normalizar(a.nome).includes(termo) || normalizar(a.email).includes(termo);
    });

    return filtrados
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
      .map((a) => {
        const f = fichaPorAluno.get(a.id);
        const resumo = {
          id: a.id,
          nome: a.nome,
          iniciais: a.iniciais,
          email: a.email,
          matricula: a.matricula,
          plano: a.plano,
          pedidoPlano: a.pedidoPlano,
          ativo: a.ativo,
          professorId: a.professorId,
          professor: professores.get(a.professorId) || null,
          ficha: f ? { divisao: f.divisao, dias: f.dias.length, updatedAt: f.updatedAt, atualizadoPor: f.atualizadoPor } : null,
        };
        // Dinheiro só para o dono.
        if (viewer.role === 'dono') resumo.mensalidade = statusMensalidade(mensalidadePorAluno.get(a.id));
        return resumo;
      });
  }

  async detalheAluno(id, viewer) {
    const aluno = await User.findById(id);
    if (!aluno || aluno.role !== 'aluno') throw erro('Aluno não encontrado.', 404);
    const [ficha, professores] = await Promise.all([Ficha.findByAluno(id), this._mapaProfessores()]);
    const dados = {
      aluno: { ...aluno.toJSON(), professor: professores.get(aluno.professorId) || null },
      ficha,
    };
    if (viewer.role === 'dono') {
      dados.mensalidades = (await Mensalidade.findByAluno(id)).slice(0, 6)
        .map((m) => ({ ...m, situacao: statusMensalidade(m) }));
    }
    return dados;
  }

  async criarAluno(data, viewer) {
    const email = String(data.email || '').toLowerCase().trim();
    if (await User.findByEmail(email)) throw erro('Este e-mail já está cadastrado.', 409);
    // E-mail das listas DONO_EMAILS/PROFESSOR_EMAILS ganha esse papel no login. Se um professor
    // cadastrasse um deles como "aluno", criaria a conta com uma senha escolhida por ele
    // (já confirmada) e poderia entrar como dono.
    if (papelPorEmail(email)) throw erro('Este e-mail pertence à equipe e não pode ser cadastrado como aluno.', 400);
    if (data.professorId) await professorAtivo(data.professorId);
    const senha = data.senha || contaFirebase.senhaTemporaria();
    // Conta de login no Firebase (e-mail já confirmado: o professor está cadastrando).
    const conta = await contaFirebase.garantirConta({ email, senha, nome: data.nome.trim() });
    const aluno = await User.create({
      nome: data.nome.trim(),
      email,
      senha: await bcrypt.hash(senha, 10),
      telefone: data.telefone || '',
      plano: data.plano || 'Smart',
      role: 'aluno',
      matricula: await User.nextMatricula(),
      professorId: data.professorId || (viewer.role === 'professor' ? viewer.id : null),
      personal: '',
    });
    // Se o e-mail já tinha conta (ex.: Google), a senha dela não muda — então não há senha temporária.
    const senhaValida = !conta || conta.criada;
    return { aluno: aluno.toJSON(), senhaTemporaria: data.senha || !senhaValida ? null : senha };
  }

  async atualizarAluno(id, data) {
    const aluno = await User.findById(id);
    if (!aluno || aluno.role !== 'aluno') throw erro('Aluno não encontrado.', 404);
    const updates = helpers.pick(data, ['nome', 'telefone', 'plano', 'ativo', 'professorId']);
    if (updates.nome) updates.iniciais = helpers.getInitials(updates.nome);
    // Trocou o plano pelo cadastro: um pedido aberto do aluno perde o sentido.
    if (updates.plano && aluno.pedidoPlano) updates.pedidoPlano = null;
    if (updates.professorId !== undefined) {
      const prof = await professorAtivo(updates.professorId);
      updates.personal = prof ? prof.nome : '';
      updates.personalTel = prof ? prof.telefone : '';
    }
    const trocouProfessor = updates.professorId !== undefined && (updates.professorId || null) !== (aluno.professorId || null);
    const atualizado = await User.update(id, updates);
    // Professor novo → o aluno é avisado no sino e no celular.
    if (trocouProfessor && updates.professorId) {
      await avisarAluno(id, {
        titulo: 'Novo professor responsável',
        sub: `${updates.personal} assumiu a sua ficha de treino. Dúvidas? Chame no WhatsApp pela tela inicial.`,
        icon: 'ti-user-check',
        url: '/#/home',
      });
    }
    return atualizado.toJSON();
  }

  // ─── Pedidos de troca de plano (professor e dono) ───
  async listarPedidosPlano() {
    const alunos = (await this._alunos()).filter((a) => a.pedidoPlano);
    return alunos
      .sort((a, b) => String(a.pedidoPlano.em).localeCompare(String(b.pedidoPlano.em)))
      .map((a) => ({
        alunoId: a.id, nome: a.nome, iniciais: a.iniciais, matricula: a.matricula, foto: a.foto,
        planoAtual: a.plano, planoPedido: a.pedidoPlano.plano, em: a.pedidoPlano.em,
      }));
  }

  // aprovar=true troca o plano (a cobrança dos próximos meses já sai pelo novo);
  // aprovar=false só fecha o pedido. O aluno é avisado nos dois casos.
  async responderPedidoPlano(id, aprovar, viewer) {
    const aluno = await User.findById(id);
    if (!aluno || aluno.role !== 'aluno') throw erro('Aluno não encontrado.', 404);
    if (!aluno.pedidoPlano) throw erro('Este aluno não tem pedido de troca aberto.', 404);
    const novo = aluno.pedidoPlano.plano;
    if (aprovar && !planos.some((p) => p.name === novo)) throw erro('Plano pedido não existe mais.', 400);
    const updates = aprovar ? { plano: novo, pedidoPlano: null } : { pedidoPlano: null };
    const atualizado = await User.update(id, updates);
    await avisarAluno(id, aprovar
      ? { titulo: `Seu plano agora é ${novo}`, sub: `${viewer.nome} confirmou a troca. Combine o pagamento com a recepção.`, icon: 'ti-credit-card', url: '/#/perfil' }
      : { titulo: 'Troca de plano não aprovada', sub: `Seu plano continua ${aluno.plano}. Dúvidas? Fale com a recepção.`, icon: 'ti-credit-card', url: '/#/perfil' });
    return atualizado.toJSON();
  }

  // ─── Equipe (dono) ───────────────────────────
  async listarEquipe() {
    const [todos, fichas] = await Promise.all([User.findAll(), Ficha.findAll()]);
    const alunos = todos.filter((u) => u.role === 'aluno');
    return todos
      .filter((u) => u.role !== 'aluno')
      .sort((a, b) => (a.role === b.role ? a.nome.localeCompare(b.nome) : a.role === 'dono' ? -1 : 1))
      .map((p) => ({
        ...p.toJSON(),
        alunos: alunos.filter((a) => a.professorId === p.id).length,
        fichasAtualizadas: fichas.filter((f) => f.atualizadoPor?.id === p.id).length,
      }));
  }

  async criarProfessor(data) {
    const email = String(data.email || '').toLowerCase().trim();
    if (await User.findByEmail(email)) throw erro('Este e-mail já está cadastrado.', 409);
    await contaFirebase.garantirConta({ email, senha: data.senha, nome: data.nome.trim() });
    const prof = await User.create({
      nome: data.nome.trim(),
      email,
      senha: await bcrypt.hash(data.senha, 10),
      telefone: data.telefone || '',
      role: 'professor',
      plano: '',
    });
    return prof.toJSON();
  }

  async atualizarProfessor(id, data, viewer) {
    const prof = await User.findById(id);
    if (!prof || prof.role !== 'professor') throw erro('Professor não encontrado.', 404);
    if (id === viewer.id) throw erro('Você não pode alterar a própria conta por aqui.', 400);
    const updates = helpers.pick(data, ['nome', 'telefone', 'ativo']);
    if (updates.nome) updates.iniciais = helpers.getInitials(updates.nome);
    if (data.senha) {
      updates.senha = await bcrypt.hash(data.senha, 10);
      await contaFirebase.definirSenha({ email: prof.email, senha: data.senha, nome: prof.nome });
    }
    const atualizado = await User.update(id, updates);
    return atualizado.toJSON();
  }

  // ─── Mensalidades (dono) ─────────────────────
  async listarMensalidades(competencia = competenciaAtual()) {
    const [lista, alunos] = await Promise.all([Mensalidade.findByCompetencia(competencia), this._alunos()]);
    const porId = new Map(alunos.map((a) => [a.id, a]));
    const itens = lista
      .map((m) => {
        const a = porId.get(m.alunoId);
        return {
          ...m,
          situacao: statusMensalidade(m),
          diasAtraso: statusMensalidade(m) === 'atrasado' ? diasEntre(m.vencimento, hoje()) : 0,
          aluno: a ? { id: a.id, nome: a.nome, matricula: a.matricula, telefone: a.telefone } : { nome: 'Aluno removido' },
        };
      })
      .sort((x, y) => x.aluno.nome.localeCompare(y.aluno.nome, 'pt-BR'));

    const soma = (f) => itens.filter(f).reduce((acc, m) => acc + m.valor, 0);
    const ativosSemCobranca = alunos.filter((a) => a.ativo && !lista.some((m) => m.alunoId === a.id)).length;

    return {
      competencia,
      itens,
      totais: {
        previsto: soma(() => true),
        recebido: soma((m) => m.situacao === 'pago'),
        pendente: soma((m) => m.situacao === 'pendente'),
        atrasado: soma((m) => m.situacao === 'atrasado'),
      },
      ativosSemCobranca,
    };
  }

  // Cria a cobrança do mês para todo aluno ativo que ainda não tem.
  async gerarMensalidades(competencia = competenciaAtual(), diaVencimento = 10) {
    if (!competenciaValida(competencia)) throw erro('Competência inválida (use AAAA-MM, mês de 01 a 12).', 400);
    const [alunos, existentes] = await Promise.all([this._alunos(), Mensalidade.findByCompetencia(competencia)]);
    const ja = new Set(existentes.map((m) => m.alunoId));
    const dia = String(Math.min(28, Math.max(1, parseInt(diaVencimento, 10) || 10))).padStart(2, '0');
    let criadas = 0;
    for (const a of alunos) {
      if (!a.ativo || ja.has(a.id)) continue;
      await Mensalidade.create({
        alunoId: a.id,
        competencia,
        valor: precoDoPlano(a.plano),
        plano: a.plano,
        vencimento: `${competencia}-${dia}`,
      });
      criadas += 1;
    }
    return { criadas };
  }

  async registrarPagamento(id, { pago, forma }) {
    const m = await Mensalidade.findById(id);
    if (!m) throw erro('Mensalidade não encontrada.', 404);
    const FORMAS = ['pix', 'cartao', 'dinheiro', 'boleto'];
    const updates = pago
      ? { status: 'pago', pagoEm: hoje(), forma: FORMAS.includes(forma) ? forma : 'pix' }
      : { status: 'pendente', pagoEm: null, forma: null };
    const atualizada = await Mensalidade.update(id, updates);
    return { ...atualizada, situacao: statusMensalidade(atualizada) };
  }

  // ─── Dashboard (dono) ────────────────────────
  async dashboard() {
    const [alunos, fichas, todas, professores] = await Promise.all([
      this._alunos(),
      Ficha.findAll(),
      Mensalidade.findAll(),
      this._mapaProfessores(),
    ]);
    const comp = competenciaAtual();
    const doMes = todas.filter((m) => m.competencia === comp);
    const ativos = alunos.filter((a) => a.ativo);
    const porId = new Map(alunos.map((a) => [a.id, a]));
    const comFicha = new Set(fichas.map((f) => f.alunoId));

    const soma = (lista) => lista.reduce((acc, m) => acc + m.valor, 0);
    const atrasadas = todas.filter((m) => statusMensalidade(m) === 'atrasado');

    const meses = competenciasAnteriores(6).map((c) => {
      const lista = todas.filter((m) => m.competencia === c);
      return { competencia: c, previsto: soma(lista), recebido: soma(lista.filter((m) => m.status === 'pago')) };
    });

    const porPlano = planos.map((p) => {
      const n = ativos.filter((a) => a.plano === p.name).length;
      return { plano: p.name, alunos: n, receita: n * p.preco };
    });

    return {
      competencia: comp,
      alunos: {
        ativos: ativos.length,
        inativos: alunos.length - ativos.length,
        novosNoMes: alunos.filter((a) => String(a.createdAt).slice(0, 7) === comp).length,
        semFicha: ativos.filter((a) => !comFicha.has(a.id)).length,
      },
      financeiro: {
        previsto: soma(doMes),
        recebido: soma(doMes.filter((m) => m.status === 'pago')),
        emAberto: soma(doMes.filter((m) => statusMensalidade(m) === 'pendente')),
        atrasado: soma(atrasadas),
        qtdAtrasadas: atrasadas.length,
      },
      meses,
      porPlano,
      inadimplentes: atrasadas
        .map((m) => {
          const a = porId.get(m.alunoId);
          return {
            mensalidadeId: m.id,
            alunoId: m.alunoId,
            nome: a?.nome || 'Aluno removido',
            matricula: a?.matricula,
            telefone: a?.telefone,
            valor: m.valor,
            competencia: m.competencia,
            diasAtraso: diasEntre(m.vencimento, hoje()),
          };
        })
        .sort((x, y) => y.diasAtraso - x.diasAtraso)
        .slice(0, 8),
      semFicha: ativos.filter((a) => !comFicha.has(a.id)).slice(0, 8)
        .map((a) => ({ id: a.id, nome: a.nome, matricula: a.matricula })),
      fichasRecentes: fichas
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
        .slice(0, 6)
        .map((f) => ({
          alunoId: f.alunoId,
          nome: porId.get(f.alunoId)?.nome || '—',
          matricula: porId.get(f.alunoId)?.matricula,
          divisao: f.divisao,
          professor: f.atualizadoPor?.nome || professores.get(porId.get(f.alunoId)?.professorId) || '—',
          updatedAt: f.updatedAt,
        })),
    };
  }
}

module.exports = new AdminService();
