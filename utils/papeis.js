// =============================================
//  Papéis por e-mail (dono / professor) — decididos SÓ no servidor
// =============================================
// Configure no .env (local) ou nas Environment Variables do Vercel:
//   DONO_EMAILS=dono@exemplo.com,socio@exemplo.com
//   PROFESSOR_EMAILS=prof1@exemplo.com,prof2@exemplo.com
// Quem estiver numa lista recebe esse papel em todo login/requisição (a lista manda).
// Quem não estiver em nenhuma mantém o papel salvo no banco (aluno, ou professor
// cadastrado pelo dono na tela Equipe).
// =============================================

// Forma "canônica" do e-mail: no Gmail, pontos e +etiqueta não mudam a caixa de entrada
// (joao.silva+x@gmail.com = joaosilva@gmail.com). Usada só para COMPARAR, nunca para gravar
// no lugar do e-mail real (gravar sem os pontos criava um 2º aluno no login com Google).
function emailCanonico(email) {
  const e = String(email || '').trim().toLowerCase();
  const [local, dominio] = e.split('@');
  if (!local || !dominio) return e;
  if (dominio === 'gmail.com' || dominio === 'googlemail.com') {
    return `${local.split('+')[0].replace(/\./g, '')}@gmail.com`;
  }
  return e;
}

const lista = (nome) => String(process.env[nome] || '')
  .split(',')
  .map((e) => emailCanonico(e))
  .filter(Boolean);

function papelPorEmail(email) {
  const e = emailCanonico(email);
  if (!e) return null;
  if (lista('DONO_EMAILS').includes(e)) return 'dono';
  if (lista('PROFESSOR_EMAILS').includes(e)) return 'professor';
  return null;
}

// Papel efetivo: lista de e-mails tem prioridade sobre o que está salvo.
const papelEfetivo = (user) => papelPorEmail(user?.email) || user?.role || 'aluno';

module.exports = { papelPorEmail, papelEfetivo, emailCanonico };
