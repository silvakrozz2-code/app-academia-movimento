import React, { useEffect } from 'react';
import { AdminProvider, useAdmin } from './context.jsx';
import Toast from './components/Toast.jsx';
import Login from './pages/Login.jsx';
import Alunos from './pages/Alunos.jsx';
import Aluno from './pages/Aluno.jsx';
import Presets from './pages/Presets.jsx';
import Painel from './pages/Painel.jsx';
import Mensalidades from './pages/Mensalidades.jsx';
import Equipe from './pages/Equipe.jsx';
import logo from './assets/logo-skull.png';

const NAV = [
  { secao: 'painel', label: 'Painel', icon: 'ti-layout-dashboard', dono: true },
  { secao: 'alunos', label: 'Alunos', icon: 'ti-users' },
  { secao: 'presets', label: 'Divisões', icon: 'ti-stack-2' },
  { secao: 'mensalidades', label: 'Mensalidades', icon: 'ti-receipt', dono: true },
  { secao: 'equipe', label: 'Equipe', icon: 'ti-id-badge-2', dono: true },
];

function Shell() {
  const { user, isDono, rota, ir, logout } = useAdmin();
  const itens = NAV.filter((n) => !n.dono || isDono);
  const padrao = isDono ? 'painel' : 'alunos';
  const secao = itens.some((n) => n.secao === rota.secao) ? rota.secao : padrao;

  // Rota inexistente (ou do dono, para um professor) volta para a seção padrão.
  useEffect(() => {
    if (rota.secao !== secao) window.location.replace(`#/${secao}`);
  }, [rota.secao, secao]);

  let pagina;
  if (secao === 'alunos' && rota.id) pagina = <Aluno id={rota.id} />;
  else pagina = { painel: <Painel />, alunos: <Alunos />, presets: <Presets />, mensalidades: <Mensalidades />, equipe: <Equipe /> }[secao];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <img src={logo} alt="" width="28" height="32" />
          <div>
            <strong>MOVIMENTO</strong>
            <span>{isDono ? 'Administração' : 'Professores'}</span>
          </div>
        </div>
        <nav className="nav" aria-label="Seções do painel">
          {itens.map((n) => (
            <a
              key={n.secao}
              href={`#/${n.secao}`}
              className={secao === n.secao ? 'active' : ''}
              aria-current={secao === n.secao ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); ir(`#/${n.secao}`); }}
            >
              <i className={`ti ${n.icon}`} /> <span>{n.label}</span>
            </a>
          ))}
        </nav>
        <div className="me">
          <span className="avatar">{user.iniciais}</span>
          <div className="me-info">
            <strong>{user.nome}</strong>
            <span>{isDono ? 'Dono' : 'Professor'}</span>
          </div>
          <button className="icon-btn" onClick={logout} aria-label="Sair" title="Sair"><i className="ti ti-logout" /></button>
        </div>
      </aside>
      <main className="main" key={`${secao}/${rota.id || ''}`}>{pagina}</main>
    </div>
  );
}

function Root() {
  const { booting, user } = useAdmin();
  if (booting) return <div className="boot"><img src={logo} alt="Movimento" width="56" height="64" /></div>;
  return (
    <>
      <Toast />
      {user ? <Shell /> : <Login />}
    </>
  );
}

export default function App() {
  return <AdminProvider><Root /></AdminProvider>;
}
