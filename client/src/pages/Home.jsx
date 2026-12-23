import AguaCard from '../components/AguaCard.jsx';
import InstalarApp from '../components/InstalarApp.jsx';
import Unidades from '../components/Unidades.jsx';
import React from 'react';
import Emoji from '../components/Emoji.jsx';
import Glyph from '../components/Glyph.jsx';
import ActivityRings from '../components/ActivityRings.jsx';
import { DayPlate, resumoSerie } from '../components/Ficha.jsx';
import { dateKey, useApp } from '../context/AppContext.jsx';

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const DIAS_NOME = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

// Dias seguidos com treino (hoje ainda conta mesmo sem treinar, até o dia acabar).
function sequencia(checkins) {
  const set = new Set(checkins);
  const d = new Date();
  if (!set.has(dateKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dateKey(d))) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
}

function semanaAtual() {
  const hoje = new Date();
  const dow = (hoje.getDay() + 6) % 7; // segunda = 0
  return Array.from({ length: 7 }, (_, i) => dateKey(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dow + i)));
}

function saudacao() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function TodayCard() {
  const { ficha, fichaErro, recarregarFicha, abrirTreino, treinoHoje, setTreinoModalOpen, user, chamarPersonal } = useApp();

  if (ficha === undefined && fichaErro) {
    return (
      <section className="today empty">
        <div className="today-body">
          <h2>Não foi possível carregar seu treino</h2>
          <p className="today-meta">Verifique a conexão e tente de novo.</p>
          <button className="btn-outline" onClick={recarregarFicha}><i className="ti ti-refresh" /> Tentar de novo</button>
        </div>
      </section>
    );
  }

  if (ficha === undefined) {
    return <section className="today skeleton" aria-busy="true" aria-label="Carregando seu treino" />;
  }

  // Sem ficha montada ainda
  if (!ficha || !ficha.dias?.length) {
    return (
      <section className="today empty">
        <DayPlate letra="?" size="lg" state="empty" />
        <div className="today-body">
          <h2>Sua ficha ainda não foi montada</h2>
          <p className="today-meta">
            Mostre sua matrícula {user?.matricula ? <strong>#{user.matricula}</strong> : null} ao professor na academia.
          </p>
          {treinoHoje?.exercicios?.length > 0 && (
            <button className="btn-outline" onClick={() => setTreinoModalOpen(true)}>Ver treino padrão da academia</button>
          )}
          <button className="btn-primary" onClick={chamarPersonal}>
            <i className="ti ti-brand-whatsapp" /> Falar com o professor
          </button>
        </div>
      </section>
    );
  }

  const idx = Math.max(0, ficha.dias.findIndex((d) => d.id === ficha.hoje?.diaId));
  const dia = ficha.dias[idx];
  const feito = !!ficha.hoje?.concluidoHoje;
  const proximo = ficha.dias[(idx + 1) % ficha.dias.length];
  const preview = dia.exercicios.slice(0, 3);
  const resto = dia.exercicios.length - preview.length;

  return (
    <section className={`today ${feito ? 'is-done' : ''}`}>
      <div className="today-head">
        <DayPlate letra={dia.letra} size="lg" state={feito ? 'done' : 'default'} />
        <div className="today-title">
          <h2>{feito ? `Treino ${dia.letra} concluído` : dia.nome}</h2>
          <p className="today-meta">
            {feito
              ? <>Próximo: <strong>{proximo.letra}</strong> · {proximo.nome}</>
              : <>Treino {dia.letra} da ficha {ficha.divisao} · {dia.exercicios.length} exercícios</>}
          </p>
        </div>
      </div>

      {!feito && preview.length > 0 && (
        <ul className="today-preview">
          {preview.map((ex) => (
            <li key={ex.id}><span>{ex.nome}</span><span>{resumoSerie(ex).split(' · ').slice(0, 2).join(' · ')}</span></li>
          ))}
          {resto > 0 && <li className="more">+ {resto} {resto === 1 ? 'exercício' : 'exercícios'}</li>}
        </ul>
      )}

      <div className="today-actions">
        {feito ? (
          <button className="btn-outline btn-block" onClick={() => abrirTreino(proximo.id)}>
            Ver treino {proximo.letra}
          </button>
        ) : (
          <button className="btn-primary btn-block" onClick={() => abrirTreino(dia.id)}>
            <Glyph name="play" size={18} /> Começar treino {dia.letra}
          </button>
        )}
      </div>

      <div className="today-rotation" aria-label="Sequência da ficha">
        {ficha.dias.map((d) => (
          <button key={d.id} className={d.id === dia.id ? 'current' : ''} onClick={() => abrirTreino(d.id)} aria-label={`Treino ${d.letra}: ${d.nome}`}>
            {d.letra}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const { user, metas, progressoGeral, chamarPersonal, chamarAcademia, planosData, checkins, setPage } = useApp();

  const planoAtivo = planosData.find((p) => p.name === (user?.plano || 'Smart')) || planosData[0];
  const semana = semanaAtual();
  const hoje = dateKey();
  const feitos = semana.map((d) => checkins.includes(d));
  const streak = sequencia(checkins);
  const totalFeitos = feitos.filter(Boolean).length;
  const primeiroNome = (user?.nome || '').split(' ')[0];

  return (
    <div className="page-content home-page">
      <header className="greeting">
        <h2>{saudacao()}{primeiroNome ? `, ${primeiroNome}` : ''}</h2>
        {streak > 0 && (
          <span className="streak"><Emoji nome="fogo" tamanho={18} /> {streak} {streak === 1 ? 'dia seguido' : 'dias seguidos'}</span>
        )}
      </header>

      <InstalarApp modo="aviso" />

      <TodayCard />

      <button className="kcal-atalho" onClick={() => setPage('calorias')}>
        <span className="kcal-atalho-ico"><i className="ti ti-camera" /></span>
        <span className="kcal-atalho-txt"><strong>Registrar refeição</strong><small>Tire uma foto do prato e veja as calorias</small></span>
        <i className="ti ti-chevron-right" />
      </button>

      <section className="panel">
        <div className="panel-head">
          <h3>Sua semana</h3>
          <span className="panel-aside">{totalFeitos} de 7 dias</span>
        </div>
        <div className="week-strip">
          {DIAS.map((d, i) => (
            <div
              key={i}
              className={`week-day ${feitos[i] ? 'done' : ''} ${semana[i] === hoje ? 'is-today' : ''}`}
              aria-label={`${DIAS_NOME[i]}: ${feitos[i] ? 'treinou' : 'sem treino'}`}
            >
              <span>{d}</span>
              <div className="week-dot">{feitos[i] && <i className="ti ti-check" />}</div>
            </div>
          ))}
        </div>
        {metas.length > 0 && (
          <button className="week-goals" onClick={() => setPage('metas')}>
            <span>Metas da semana</span>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${Math.min(100, progressoGeral)}%` }} /></div>
            <strong>{progressoGeral}%</strong>
            <i className="ti ti-chevron-right" />
          </button>
        )}
      </section>

      <AguaCard />

      <ActivityRings />

      <div className="two-col">
        <section className="contact-card">
          <div className="contact-avatar">{(user?.personal || 'P').split(' ').map((p) => p[0]).slice(0, 2).join('')}</div>
          <div className="contact-info">
            <strong>{user?.personal || 'Seu professor'}</strong>
            <span>Seu professor</span>
          </div>
          <button className="wa-btn" onClick={chamarPersonal} aria-label="Chamar o professor no WhatsApp">
            <i className="ti ti-brand-whatsapp" />
          </button>
        </section>

        <section className="contact-card">
          <div className="contact-avatar alt"><i className="ti ti-building" /></div>
          <div className="contact-info">
            <strong>Recepção</strong>
            <span>Planos, horários e pagamento</span>
          </div>
          <button className="wa-btn" onClick={chamarAcademia} aria-label="Chamar a recepção no WhatsApp">
            <i className="ti ti-brand-whatsapp" />
          </button>
        </section>
      </div>

      <section className={`plan-card ${planoAtivo.gold ? 'gold' : ''}`}>
        <div className="plan-card-icon"><i className={`ti ${planoAtivo.icon}`} /></div>
        <div className="plan-card-info">
          <strong>Plano {planoAtivo.name}</strong>
          <span>R$ {planoAtivo.preco}/mês · {planoAtivo.features.join(' · ')}</span>
        </div>
      </section>

      <Unidades />
    </div>
  );
}
