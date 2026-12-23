import React from 'react';
import { vibrar } from '../utils/haptics.js';
import { useApp } from '../context/AppContext.jsx';
import logo from '../assets/logo-skull.png';
import Avatar from './Avatar.jsx';

// Celular: barra inferior com 5 itens (Calorias fica "dentro" de Metas).
// PC (≥ 900 px): a mesma <nav> vira coluna lateral com a marca, Calorias como item próprio
// e o cartão do aluno no rodapé.
const ITEMS = [
  { key: 'home', icon: 'ti-home', label: 'Início' },
  { key: 'exercicios', icon: 'ti-clipboard-list', label: 'Ficha' },
  { key: 'workout', icon: 'ti-stopwatch', label: 'Workout' },
  { key: 'metas', icon: 'ti-target', label: 'Metas' },
  { key: 'calorias', icon: 'ti-salad', label: 'Calorias', soPc: true },
  { key: 'perfil', icon: 'ti-user', label: 'Perfil' },
];
const MOBILE = ITEMS.filter((i) => !i.soPc);

export default function BottomNav() {
  const { page, setPage, user } = useApp();
  const atualMobile = page === 'calorias' ? 'metas' : page === 'configuracoes' ? 'perfil' : page;
  const idx = Math.max(0, MOBILE.findIndex((i) => i.key === atualMobile));
  const ir = (key) => { if (page !== key) vibrar(6); setPage(key); };

  return (
    <nav className="app-nav" aria-label="Navegação principal" style={{ '--i': idx, '--n': MOBILE.length }}>
      <div className="nav-brand" aria-hidden="true">
        <img src={logo} alt="" width="34" height="39" />
        <span><strong>Movimento</strong><small>Elite Fitness</small></span>
      </div>
      <span className="nav-pill" aria-hidden="true" />
      {ITEMS.map((item) => {
        const ativo = page === item.key || (item.key === 'perfil' && page === 'configuracoes');
        // No celular, estando em Calorias, quem acende é Metas.
        const ativoMobile = !ativo && item.key === 'metas' && page === 'calorias';
        return (
          <button
            key={item.key}
            className={`nav-item ${ativo ? 'active' : ''} ${ativoMobile ? 'active-mobile' : ''} ${item.soPc ? 'so-pc' : ''}`}
            aria-current={ativo ? 'page' : undefined}
            onClick={() => ir(item.key)}
          >
            <i className={`ti ${item.icon}`} />
            <span>{item.label}</span>
          </button>
        );
      })}
      {user && (
        <button className="nav-user" onClick={() => ir('perfil')} aria-label="Abrir perfil">
          <span className="nav-user-av"><Avatar user={user} /></span>
          <span className="nav-user-txt">
            <strong>{user.nome}</strong>
            <small>{user.matricula ? `Matrícula #${user.matricula}` : user.email}</small>
          </span>
          <i className="ti ti-chevron-right" />
        </button>
      )}
    </nav>
  );
}
