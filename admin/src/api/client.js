// =============================================
//  API — cliente HTTP do painel
// =============================================
// Token próprio (mv_admin_token), separado do app do aluno.

const TOKEN_KEY = 'mv_admin_token';
const TIMEOUT_MS = 15000;

const storage = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } },
  del: (k) => { try { localStorage.removeItem(k); } catch { /* idem */ } },
};

const api = {
  _token: storage.get(TOKEN_KEY),
  onUnauthorized: null,

  setToken(t) {
    this._token = t;
    if (t) storage.set(TOKEN_KEY, t); else storage.del(TOKEN_KEY);
  },
  hasToken() { return !!this._token; },

  async request(method, path, body, timeoutMs = TIMEOUT_MS) {
    const hadToken = !!this._token;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(`/api${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(this._token ? { Authorization: `Bearer ${this._token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401 && hadToken) {
          this.setToken(null);
          this.onUnauthorized?.();
        }
        return { error: true, status: res.status, message: data.message || `Erro ${res.status}` };
      }
      return data;
    } catch (err) {
      if (err.name === 'AbortError') return { error: true, message: 'O servidor demorou para responder. Tente de novo.' };
      return { error: true, message: navigator.onLine ? 'Não foi possível conectar ao servidor.' : 'Sem conexão com a internet.' };
    } finally {
      clearTimeout(timer);
    }
  },

  get(p) { return this.request('GET', p); },
  post(p, b = {}) { return this.request('POST', p, b); },
  put(p, b = {}) { return this.request('PUT', p, b); },
  patch(p, b = {}) { return this.request('PATCH', p, b); },
  del(p) { return this.request('DELETE', p); },

  async login(email, senha) {
    const res = await this.post('/auth/login', { email, senha });
    if (res.error) return res;
    if (!['professor', 'dono'].includes(res.data.user?.role)) {
      return { error: true, message: 'Esta conta é de aluno. Use o app em ' + window.location.origin + '/' };
    }
    this.setToken(res.data.token);
    return res;
  },
  async loginGoogle(idToken) {
    const res = await this.post('/auth/firebase', { idToken });
    if (res.error) return res;
    if (!['professor', 'dono'].includes(res.data.user?.role)) {
      return { error: true, message: 'Esta conta não é da equipe. Alunos usam o app em ' + window.location.origin + '/' };
    }
    this.setToken(res.data.token);
    return res;
  },
  // Sessão deslizante: troca o token por um novo se o atual tem mais de 1 dia.
  async renovarSessao() {
    try {
      const { iat } = JSON.parse(atob(this._token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (Date.now() / 1000 - iat < 86400) return;
    } catch { return; }
    const r = await this.post('/auth/renovar');
    if (!r.error && r.data?.token) this.setToken(r.data.token);
  },
  me() { return this.get('/admin/me'); },
  logout() { this.setToken(null); },

  alunos(q = '') { return this.get(`/admin/alunos?q=${encodeURIComponent(q)}`); },
  aluno(id) { return this.get(`/admin/alunos/${encodeURIComponent(id)}`); },
  criarAluno(d) { return this.post('/admin/alunos', d); },
  atualizarAluno(id, d) { return this.put(`/admin/alunos/${encodeURIComponent(id)}`, d); },

  pedidosPlano() { return this.get('/admin/pedidos-plano'); },
  saudeIA() { return this.get('/admin/ia/saude'); },
  liberarIA(id) { return this.post(`/admin/ia/${encodeURIComponent(id)}/liberar`, {}); },
  // O teste chama todas as IAs ao mesmo tempo: pode levar até ~30 s.
  testarIA() { return this.request('POST', '/admin/ia/testar', {}, 45000); },
  responderPedidoPlano(alunoId, aprovar) { return this.post(`/admin/alunos/${encodeURIComponent(alunoId)}/pedido-plano`, { aprovar }); },
  presets() { return this.get('/admin/presets'); },
  professores() { return this.get('/admin/professores'); },

  aplicarPreset(alunoId, presetId) { return this.post(`/admin/alunos/${encodeURIComponent(alunoId)}/ficha/preset`, { presetId }); },
  fichaPersonalizada(alunoId) { return this.post(`/admin/alunos/${encodeURIComponent(alunoId)}/ficha/personalizada`); },
  salvarFicha(alunoId, ficha) { return this.put(`/admin/alunos/${encodeURIComponent(alunoId)}/ficha`, ficha); },

  dashboard() { return this.get('/admin/dashboard'); },
  mensalidades(comp) { return this.get(`/admin/mensalidades?competencia=${comp}`); },
  gerarMensalidades(competencia) { return this.post('/admin/mensalidades/gerar', { competencia }); },
  pagamento(id, pago, forma) { return this.patch(`/admin/mensalidades/${encodeURIComponent(id)}`, { pago, forma }); },
  equipe() { return this.get('/admin/equipe'); },
  criarProfessor(d) { return this.post('/admin/equipe', d); },
  atualizarProfessor(id, d) { return this.put(`/admin/equipe/${encodeURIComponent(id)}`, d); },
};

export default api;
