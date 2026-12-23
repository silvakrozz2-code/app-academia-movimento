import Caveira3D from '../components/Caveira3D.jsx';
import React, { useEffect, useState } from 'react';
import { preCarregarLogin } from '../firebase.js';
import InstalarApp from '../components/InstalarApp.jsx';
import { useApp } from '../context/AppContext.jsx';

export default function Login() {
  const { login, register, recuperarSenha, loginGoogle, googleDisponivel } = useApp();
  const [aviso, setAviso] = useState(null); // e-mail para o qual mandamos um link
  useEffect(() => { preCarregarLogin(); }, []);
  const [googleCarregando, setGoogleCarregando] = useState(false);
  const comGoogle = async () => {
    setGoogleCarregando(true);
    try { await loginGoogle(); } finally { setGoogleCarregando(false); }
  };
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);
  // Credenciais de exemplo só aparecem pré-preenchidas em desenvolvimento.
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [nome, setNome] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const r = await login(email.trim(), senha);
        if (r?.naoConfirmado) setAviso({ tipo: 'confirmar', email: email.trim() });
      } else {
        const r = await register(nome.trim() || 'Novo Aluno', email.trim(), senha);
        if (r?.confirmar) { setAviso({ tipo: 'confirmar', email: email.trim() }); setMode('login'); setSenha(''); }
      }
    } finally {
      setLoading(false);
    }
  };

  const esqueci = async () => {
    const e = email.trim();
    if (!e || !e.includes('@')) {
      setAviso({ tipo: 'digite' });
      return;
    }
    const r = await recuperarSenha(e);
    if (r.ok) setAviso({ tipo: 'senha', email: e });
  };

  return (
    <div className="login-screen">
      <div className="login-visual">
        <div className="login-visual-glow" />
        <div className="login-visual-content">
          <Caveira3D className="brand-logo-3d" />
          <h1>MOVIMENTO</h1>
          <p>Elite Fitness</p>
          <ul className="login-highlights">
            <li><i className="ti ti-clipboard-list" /> Sua ficha A/B/C montada pelo professor</li>
            <li><i className="ti ti-target" /> Metas e progresso da semana</li>
            <li><i className="ti ti-brand-whatsapp" /> Contato direto com seu professor</li>
          </ul>
        </div>
      </div>

      <div className="login-form-side">
        <form className="login-card" onSubmit={submit}>
          <InstalarApp modo="aviso" />
          <div className={`login-tabs ${mode}`} role="tablist">
            <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Entrar</button>
            <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Criar conta</button>
          </div>

          <h2>{mode === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}</h2>
          <p className="login-hint">
            {mode === 'login'
              ? 'Entre com sua conta da academia.'
              : 'Crie sua conta para acompanhar seus treinos e metas.'}
          </p>

          {googleDisponivel && (
            <>
              <button type="button" className="btn-google" onClick={comGoogle} disabled={googleCarregando}>
                {googleCarregando ? <i className="ti ti-loader-2 spin" /> : (
                  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                  </svg>
                )}
                <span>{mode === 'login' ? 'Entrar com Google' : 'Criar conta com Google'}</span>
              </button>
              <div className="login-ou" aria-hidden="true"><span>ou com e-mail</span></div>
            </>
          )}

          {mode === 'register' && (
            <label className="field">
              <span>Nome</span>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome completo"
                required
              />
            </label>
          )}

          <label className="field">
            <span>E-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span>Senha</span>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'register' ? 6 : undefined}
            />
          </label>

          {mode === 'login' && (
            <button type="button" className="login-esqueci" onClick={esqueci}>Esqueci minha senha</button>
          )}

          {aviso && (
            <p className="login-aviso" role="status">
              <i className={`ti ${aviso.tipo === 'digite' ? 'ti-info-circle' : 'ti-mail'}`} />
              <span>
                {aviso.tipo === 'digite' && 'Digite seu e-mail acima e toque em "Esqueci minha senha" de novo.'}
                {aviso.tipo === 'confirmar' && <>Enviamos um link de confirmação para <strong>{aviso.email}</strong>. Abra o e-mail (veja também o spam), confirme e depois entre aqui.</>}
                {aviso.tipo === 'senha' && <>Se houver conta com <strong>{aviso.email}</strong>, o link para criar uma senha nova chegou no e-mail (veja também o spam).</>}
              </span>
            </p>
          )}

          <button className="btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? <i className="ti ti-loader-2 spin" /> : (mode === 'login' ? 'Entrar' : 'Criar conta')}
          </button>

          <a className="login-staff" href="/admin/">
            <i className="ti ti-lock" /> Sou professor ou administrador
          </a>

        </form>
      </div>
    </div>
  );
}
