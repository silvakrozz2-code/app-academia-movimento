import React, { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import EditProfileModal from '../components/EditProfileModal.jsx';
import PlanoModal from '../components/PlanoModal.jsx';
import InfoModal from '../components/InfoModal.jsx';
import Avatar from '../components/Avatar.jsx';

function membroHa(dataStr) {
  if (!dataStr) return '';
  const inicio = new Date(dataStr);
  if (Number.isNaN(inicio.getTime())) return dataStr;
  const meses = Math.max(1, Math.round((Date.now() - inicio.getTime()) / (1000 * 60 * 60 * 24 * 30)));
  return `${meses} ${meses === 1 ? 'mês' : 'meses'} de academia`;
}

const PRIVACY_ITEMS = [
  { icon: 'ti-lock', title: 'Onde ficam seus dados', text: 'Seus dados ficam salvos no Firebase da academia, com acesso restrito ao seu login.' },
  { icon: 'ti-key', title: 'Sua senha', text: 'Fica no Firebase Authentication (Google), criptografada — nem a academia consegue vê-la. Para trocar, use Configurações → Redefinir senha.' },
  { icon: 'ti-camera', title: 'Fotos das refeições', text: 'São enviadas a um serviço de IA externo só para identificar os alimentos e estimar as porções, e não ficam guardadas no app. Sem internet, ou quando acabam as análises do dia, a foto é analisada no seu próprio celular.' },
  { icon: 'ti-device-mobile', title: 'Sessão', text: 'Você pode encerrar sua sessão a qualquer momento em "Sair da conta".' },
  { icon: 'ti-trash', title: 'Excluir conta ou dados', text: 'Para excluir sua conta ou seus dados, fale com a recepção da academia.' },
];

const HELP_ITEMS = [
  { icon: 'ti-barbell', title: 'Dúvidas sobre o treino', text: 'Fale direto com seu personal trainer na tela inicial.' },
  { icon: 'ti-credit-card', title: 'Pagamento ou plano', text: 'Fale com a recepção pelo WhatsApp abaixo.' },
  { icon: 'ti-bug', title: 'Encontrou um bug?', text: 'Nos avise por lá também — toda ajuda melhora o app.' },
];

export default function Perfil() {
  const { user, logout, demoMode, setNotifPanelOpen, chamarAcademia, setPage } = useApp();

  const [editOpen, setEditOpen] = useState(false);
  const [planoOpen, setPlanoOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const MENU = [
    { icon: 'ti-settings', label: 'Configurações', onClick: () => setPage('configuracoes') },
    { icon: 'ti-user', label: 'Editar perfil', onClick: () => setEditOpen(true) },
    { icon: 'ti-credit-card', label: 'Plano e pagamento', onClick: () => setPlanoOpen(true) },
    { icon: 'ti-bell', label: 'Avisos recebidos', onClick: () => setNotifPanelOpen(true) },
    { icon: 'ti-shield-lock', label: 'Privacidade e segurança', onClick: () => setPrivacyOpen(true) },
    { icon: 'ti-help-circle', label: 'Ajuda e suporte', onClick: () => setHelpOpen(true) },
  ];

  return (
    <div className="page-content perfil-page">
      <section className="profile-hero">
        <button className="profile-avatar" onClick={() => setPage('configuracoes')} aria-label="Trocar foto de perfil">
          <Avatar user={user} />
          <span className="profile-avatar-cam" aria-hidden="true"><i className="ti ti-camera" /></span>
        </button>
        <h2>{user?.nome}</h2>
        <span className="profile-email">{user?.email}</span>
        <span className="profile-since">{membroHa(user?.membroDesde)}</span>
      </section>

      {user?.matricula && (
        <section className="id-card" aria-label="Sua matrícula">
          <div>
            <span>Matrícula</span>
            <strong>#{user.matricula}</strong>
          </div>
          <p>Informe este número ao professor para ele encontrar sua ficha.</p>
        </section>
      )}

      <div className="stat-row">
        <div className="stat-card red">
          <i className="ti ti-barbell" />
          <strong>{user?.stats?.treinos ?? 0}</strong>
          <span>Treinos</span>
        </div>
        <div className="stat-card green">
          <i className="ti ti-clock" />
          <strong>{user?.stats?.horas ?? 0}h</strong>
          <span>Total</span>
        </div>
        <div className="stat-card blue">
          <i className="ti ti-scale" />
          <strong>{user?.stats?.pesoPerdido ?? '0kg'}</strong>
          <span>Peso</span>
        </div>
      </div>

      {demoMode && (
        <div className="notice-card">
          <i className="ti ti-info-circle" />
          <p>Você está em modo demonstração — os dados não vêm do banco real ainda. Configure o Firebase para usar sua conta de verdade.</p>
        </div>
      )}

      <section className="panel menu-panel">
        {MENU.map((item, i) => (
          <button className="menu-row" key={i} onClick={item.onClick}>
            <i className={`ti ${item.icon}`} />
            <span>{item.label}</span>
            <i className="ti ti-chevron-right menu-chevron" />
          </button>
        ))}
      </section>

      <button className="btn-outline btn-block danger" onClick={logout}>
        <i className="ti ti-logout" /> Sair da conta
      </button>

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <PlanoModal open={planoOpen} onClose={() => setPlanoOpen(false)} />

      <InfoModal
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="Privacidade e segurança"
        items={PRIVACY_ITEMS}
      />

      <InfoModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Ajuda e suporte"
        items={HELP_ITEMS}
        footer={
          <button className="btn-primary btn-block" onClick={() => { chamarAcademia(); setHelpOpen(false); }}>
            <i className="ti ti-brand-whatsapp" /> Falar com a academia
          </button>
        }
      />
    </div>
  );
}
