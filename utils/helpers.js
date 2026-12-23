// =============================================
//  UTILS — Helpers compartilhados
// =============================================

const crypto = require('crypto');

const helpers = {
  // Resposta padrão de sucesso: { error: false, message, data }
  success(data = null, message = 'OK') {
    return { error: false, message, data };
  },

  // Resposta padrão de erro: { error: true, message, statusCode }
  // Erro 500 = falha inesperada (banco, credencial, bug): a mensagem interna fica só no log
  // do servidor e o usuário recebe um texto genérico — nunca detalhes da infraestrutura.
  // Erros previstos (400, 401, 403, 404, 409, 503…) mantêm a mensagem escrita para o usuário.
  error(message = 'Erro interno.', statusCode = 500) {
    if (statusCode === 500 && process.env.NODE_ENV !== 'development') {
      console.error('[erro 500]', message);
      return { error: true, message: 'Erro interno do servidor. Tente novamente em instantes.', statusCode };
    }
    return { error: true, message, statusCode };
  },

  generateId() {
    return crypto.randomUUID();
  },

  // "João Silva" → "JS"; "Maria" → "MA"
  getInitials(nome = '') {
    const partes = String(nome).trim().split(/\s+/).filter(Boolean);
    if (partes.length === 0) return '??';
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
  },

  // Data em ISO 8601 (ordenável e aceita por new Date()).
  formatDate(date = new Date()) {
    return new Date(date).toISOString();
  },

  // "agora", "há 5 min", "há 2 h", "há 3 dias" — usado no texto das notificações.
  timeAgo(date) {
    const ms = Date.now() - new Date(date).getTime();
    if (!Number.isFinite(ms) || ms < 60000) return 'agora';
    const min = Math.floor(ms / 60000);
    if (min < 60) return `há ${min} min`;
    const h = Math.floor(min / 60);
    if (h < 24) return `há ${h} h`;
    const d = Math.floor(h / 24);
    return d === 1 ? 'há 1 dia' : `há ${d} dias`;
  },

  isValidEmail(email) {
    return typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  },

  // Copia só os campos permitidos (evita o cliente sobrescrever usuarioId, id etc.)
  pick(obj = {}, campos = []) {
    return campos.reduce((acc, c) => (obj[c] !== undefined ? { ...acc, [c]: obj[c] } : acc), {});
  },
};

module.exports = helpers;
