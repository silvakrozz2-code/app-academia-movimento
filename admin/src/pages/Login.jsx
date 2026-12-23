import React, { useEffect, useState } from 'react';
import { preCarregarLogin } from '../firebase.js';
import { useAdmin } from '../context.jsx';
import logo from '../assets/logo-skull.png';

export default function Login() {
  const { login, loginGoogle, recuperarSenha, googleDisponivel } = useAdmin();
  const [info, setInfo] = useState('');
  useEffect(() => { preCarregarLogin(); }, []);
  const [googleCarregando, setGoogleCarregando] = useState(false);
  const comGoogle = async () => {
    setErro('');
    setGoogleCarregando(true);
    const res = await loginGoogle();
    setGoogleCarregando(false);
    if (res?.error) setErro(res.message);
  };
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);

  const esqueci = async () => {
    setErro(''); setInfo('');
    const e = email.trim();
    if (!e.includes('@')) { setErro('Digite seu e-mail acima e toque em "Esqueci minha senha" de novo.'); return; }
    const r = await recuperarSenha(e);
    if (r.error) setErro(r.message);
    else setInfo(`Se houver conta com ${e}, o link para criar uma senha nova chegou no e-mail (veja também o spam).`);
  };

  const submit = async (e) => {
    e.preventDefault();
    setErro('');
    setLoading(true);
    const res = await login(email.trim(), senha);
    setLoading(false);
    if (res.error) setErro(res.message);
  };

  return (
    <div className="login">
      <div className="login-side" aria-hidden="true">
        <img src={logo} alt="" className="login-side-logo" />
        <span>MOVIMENTO</span>
      </div>
      <form className="login-card" onSubmit={submit}>
        <img src={logo} alt="" width="40" height="46" />
        <h1>Painel da academia</h1>
        <p className="muted">Professores e administração.</p>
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
              <span>Entrar com Google</span>
            </button>
            <div className="login-ou" aria-hidden="true"><span>ou com e-mail</span></div>
          </>
        )}
        <label className="field">
          <span>E-mail</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
        </label>
        <label className="field">
          <span>Senha</span>
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required />
        </label>
        <button type="button" className="login-esqueci" onClick={esqueci}>Esqueci minha senha</button>
        {erro && <p className="form-error" role="alert"><i className="ti ti-alert-circle" /> {erro}</p>}
        {info && <p className="form-info" role="status"><i className="ti ti-mail" /> {info}</p>}
        <button className="btn primary block" disabled={loading}>
          {loading ? <i className="ti ti-loader-2 spin" /> : 'Entrar'}
        </button>
        <a className="login-back" href="/">É aluno? Abrir o app do aluno</a>
      </form>
    </div>
  );
}
