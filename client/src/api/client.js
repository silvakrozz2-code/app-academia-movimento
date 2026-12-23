// =============================================
//  API CLIENT — Cliente HTTP para o backend
// =============================================

const API_BASE = '/api';
const TOKEN_KEY = 'mv_token';
const TIMEOUT_MS = 12000;

const storage = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* modo privado/cheio: segue sem persistir */ }
  },
  remove(key) {
    try { localStorage.removeItem(key); } catch { /* idem */ }
  },
};

const api = {
  _token: null,
  // Callback registrado pelo AppContext: chamado quando uma sessão que EXISTIA expira (401).
  onUnauthorized: null,

  setToken(token) {
    this._token = token;
    if (token) storage.set(TOKEN_KEY, token);
    else storage.remove(TOKEN_KEY);
  },

  getToken() {
    if (!this._token) this._token = storage.get(TOKEN_KEY);
    return this._token;
  },

  isAuthenticated() {
    return !!this.getToken();
  },

  _headers() {
    const headers = { 'Content-Type': 'application/json' };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  },

  // Todas as chamadas passam por aqui: timeout, parse seguro e erro padronizado
  // { error: true, status, message, offline }.
  async _request(method, path, body) {
    const hadToken = this.isAuthenticated();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(`${API_BASE}${path}`, {
        method,
        headers: this._headers(),
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Só desloga se havia sessão (um 401 no próprio login = senha errada, não sessão expirada).
        if (res.status === 401 && hadToken) {
          this.setToken(null);
          this.onUnauthorized?.();
        }
        return { error: true, status: res.status, message: data.message || `Erro ${res.status}` };
      }
      return data;
    } catch (err) {
      if (err.name === 'AbortError') {
        return { error: true, message: 'O servidor demorou para responder. Tente novamente.' };
      }
      if (!navigator.onLine) {
        return { error: true, message: 'Sem conexão com a internet.', offline: true };
      }
      return { error: true, message: 'Não foi possível conectar ao servidor.' };
    } finally {
      clearTimeout(timer);
    }
  },

  get(path) { return this._request('GET', path); },
  post(path, body = {}) { return this._request('POST', path, body); },
  put(path, body = {}) { return this._request('PUT', path, body); },
  patch(path, body = {}) { return this._request('PATCH', path, body); },
  del(path, body) { return this._request('DELETE', path, body); },

  // ─── Auth ─────────────────────────────────
  async login(email, senha) {
    const result = await this.post('/auth/login', { email, senha });
    if (!result.error && result.data?.token) this.setToken(result.data.token);
    return result;
  },

  // Login pelo Firebase (Google ou e-mail/senha): o servidor confere o ID token e devolve a nossa sessão.
  async loginGoogle(idToken, nome) {
    const result = await this.post('/auth/firebase', { idToken, ...(nome ? { nome } : {}) });
    if (!result.error && result.data?.token) this.setToken(result.data.token);
    return result;
  },

  async register(nome, email, senha, telefone = '') {
    const result = await this.post('/auth/register', { nome, email, senha, telefone });
    if (!result.error && result.data?.token) this.setToken(result.data.token);
    return result;
  },

  getProfile() { return this.get('/auth/profile'); },

  // Sessão deslizante: troca o token por um novo se o atual tem mais de 1 dia.
  async renovarSessao() {
    const t = this.getToken();
    try {
      const { iat } = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (Date.now() / 1000 - iat < 86400) return;
    } catch { return; }
    const r = await this.post('/auth/renovar');
    if (!r.error && r.data?.token) this.setToken(r.data.token);
  },
  updateProfile(data) { return this.put('/auth/profile', data); },

  logout() { this.setToken(null); },

  // ─── Conta: foto, preferências, água, notificações push ───
  salvarFoto(foto) { return this.put('/conta/foto', { foto }); },
  salvarPreferencias(dados) { return this.put('/conta/preferencias', dados); },
  getAgua(data) { return this.get(`/conta/agua?data=${encodeURIComponent(data)}`); },
  somarAgua(ml, data) { return this.post('/conta/agua', { ml, data }); },
  situacaoAnaliseDetalhada() { return this.get('/nutricao/analise-detalhada'); },
  getRecursosNutricao() { return this.get('/nutricao/recursos'); },
  salvarProduto(codigo, dados) { return this.post(`/nutricao/produto/${encodeURIComponent(codigo)}`, dados); },
  pedirPlano(plano) { return this.post('/conta/plano/pedido', { plano }); },
  cancelarPedidoPlano() { return this.del('/conta/plano/pedido'); },
  getChavePush() { return this.get('/conta/push/chave'); },
  inscreverPush(subscription) { return this.post('/conta/push', { subscription }); },
  cancelarPush(endpoint) { return this.del('/conta/push', { endpoint }); },
  testarPush() { return this.post('/conta/push/teste'); },

  // ─── Treinos ──────────────────────────────
  getTreinos() { return this.get('/treinos'); },
  getTreinoHoje() { return this.get('/treinos/hoje'); },
  getTreino(id) { return this.get(`/treinos/${encodeURIComponent(id)}`); },

  // ─── Ficha (montada pelo professor) ───────
  getFichaMinha(hoje) { return this.get(`/fichas/minha?hoje=${encodeURIComponent(hoje)}`); },
  concluirDia(diaId, data) { return this.post('/fichas/minha/concluir', { diaId, data }); },

  // ─── Contador de calorias (API própria) ───
  // Foto vai como binário (não JSON). Só usada no modo "servidor".
  reconhecerFoto(blob) { return this._enviarFoto('/nutricao/reconhecer', blob); },
  // Análise detalhada (IA na nuvem): identifica e estima as gramas. Limite diário por aluno.
  // `nota` (opcional): o que o aluno explicou, ex.: "comi a panela toda".
  // `evitar` (opcional): ids das IAs que já responderam esta foto → o servidor tenta outra.
  // `cancelar` (opcional): AbortSignal — o aluno fechou a tela, não precisa mais da resposta.
  analiseDetalhada(blob, nota = '', evitar = [], cancelar) { return this._enviarFoto('/nutricao/analise-detalhada', blob, nota, evitar, cancelar); },
  async _enviarFoto(caminho, blob, nota = '', evitar = [], cancelar) {
    if (!blob) return { error: true, message: 'Não consegui preparar a foto. Tente outra.' };
    const controller = new AbortController();
    let cancelado = false;
    const aoCancelar = () => { cancelado = true; controller.abort(); };
    cancelar?.addEventListener('abort', aoCancelar);
    // O servidor desiste aos ~42 s (e a função da Vercel morre aos 60 s).
    const timer = setTimeout(() => controller.abort(), 52000);
    const hadToken = this.isAuthenticated();
    try {
      const res = await fetch(`${API_BASE}${caminho}`, {
        method: 'POST',
        headers: {
          'Content-Type': blob.type || 'image/jpeg',
          Authorization: `Bearer ${this.getToken()}`,
          ...(nota ? { 'X-Nota': encodeURIComponent(String(nota).slice(0, 140)) } : {}),
          ...(evitar.length ? { 'X-Evitar': evitar.join(',') } : {}),
        },
        body: blob,
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      // Sessão expirada: igual às outras chamadas (antes virava "IA indisponível").
      if (res.status === 401 && hadToken) { this.setToken(null); this.onUnauthorized?.(); }
      const amigavel = res.status === 502 || res.status === 504 ? 'A análise demorou demais. Tente de novo.' : null;
      return { error: true, status: res.status, message: data.message || amigavel || `Erro ${res.status}` };
    } catch (err) {
      if (cancelado) return { error: true, cancelado: true, message: '' };
      if (err.name === 'AbortError') return { error: true, message: 'A análise demorou demais. Tente de novo.' };
      if (!navigator.onLine) return { error: true, message: 'Sem conexão com a internet.', offline: true };
      return { error: true, message: 'Não foi possível conectar ao servidor.' };
    } finally {
      clearTimeout(timer);
      cancelar?.removeEventListener('abort', aoCancelar);
    }
  },
  getProduto(codigo) { return this.get(`/nutricao/produto/${encodeURIComponent(codigo)}`); },
  getRefeicoes(data) { return this.get(`/nutricao/refeicoes?data=${encodeURIComponent(data)}`); },
  getSemanaCalorias(ate) { return this.get(`/nutricao/semana?ate=${encodeURIComponent(ate)}`); },
  criarRefeicao(dados) { return this.post('/nutricao/refeicoes', dados); },
  removerRefeicao(id) { return this.del(`/nutricao/refeicoes/${encodeURIComponent(id)}`); },
  definirMetaKcal(metaKcal) { return this.put('/nutricao/meta', { metaKcal }); },

  // ─── Exercícios ───────────────────────────
  getExercicios(grupo = null) {
    const query = grupo && grupo !== 'todos' ? `?grupo=${encodeURIComponent(grupo)}` : '';
    return this.get(`/exercicios${query}`);
  },

  // ─── Metas ────────────────────────────────
  getMetas() { return this.get('/metas'); },
  criarMeta(data) { return this.post('/metas', data); },
  atualizarMeta(id, data) { return this.put(`/metas/${encodeURIComponent(id)}`, data); },

  // ─── Sessões de Workout (histórico) ───────
  getSessoes(dias = 30) { return this.get(`/sessoes?dias=${dias}`); },
  criarSessao(data) { return this.post('/sessoes', data); },

  // ─── Notificações ─────────────────────────
  getNotificacoes() { return this.get('/notificacoes'); },
  marcarLida(id) { return this.patch(`/notificacoes/${encodeURIComponent(id)}/read`); },
  marcarTodasLidas() { return this.post('/notificacoes/read-all'); },
};

export default api;
