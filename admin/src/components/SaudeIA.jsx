import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { useAdmin } from '../context.jsx';

// Saúde da análise de fotos com IA (fila de serviços grátis): o que cada serviço fez HOJE.
// Os logs da Vercel somem em 1 h; isto fica guardado no registro da cota do dia.
const MOTIVOS = {
  cota: 'cota do dia', minuto: 'limite/min', chave: 'chave recusada', modelo: 'modelo indisponível',
  fora: 'fora do ar', tempo: 'demorou', lento: 'mais lenta que outra', ilegivel: 'resposta ilegível',
  conexao: 'conexão', foto: 'foto recusada', outro: 'outro',
};
const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');

function Estado({ p }) {
  const nFalhas = Object.entries(p.falhas).reduce((s, [m, n]) => s + (m === 'lento' ? 0 : n), 0);
  const [cls, icon, label] =
    !p.configurado ? ['mute', 'ti-key-off', 'Sem chave']
      : p.esgotado ? ['bad', 'ti-battery-off', 'Esgotado hoje']
        : p.pausadoAte ? ['warn', 'ti-player-pause', `Pausa até ${hora(p.pausadoAte)}`]
          : nFalhas && !p.ok ? ['bad', 'ti-alert-triangle', 'Falhando']
            : ['ok', 'ti-circle-check', 'Na fila'];
  return <span className={`status ${cls}`}><i className={`ti ${icon}`} aria-hidden="true" /> {label}</span>;
}

export default function SaudeIA() {
  const { showToast } = useAdmin();
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(null);
  const [testando, setTestando] = useState(false);
  const [teste, setTeste] = useState(null);

  // Manda a foto de teste para todas as IAs (antes de uma apresentação, por exemplo).
  const testar = async () => {
    setTestando(true);
    setTeste(null);
    const r = await api.testarIA();
    setTestando(false);
    if (r.error) { showToast(r.message, 'erro'); return; }
    setTeste(r.data.resultados);
    setD(r.data.saude);
    const ok = r.data.resultados.filter((x) => x.ok).length;
    showToast(`${ok} de ${r.data.resultados.length} IAs responderam.`, ok ? undefined : 'erro');
  };

  const carregar = async () => {
    const r = await api.saudeIA();
    if (r.error) setErro(r.message); else { setErro(''); setD(r.data); }
  };
  useEffect(() => { carregar(); }, []);

  const liberar = async (p) => {
    setOcupado(p.id);
    const r = await api.liberarIA(p.id);
    setOcupado(null);
    if (r.error) { showToast(r.message, 'erro'); return; }
    setD(r.data);
    showToast(`${p.nome} voltou para a fila.`);
  };

  if (erro) {
    return (
      <section className="card"><header className="card-head"><h2>Saúde da IA</h2></header>
        <p className="muted small">{erro}</p></section>
    );
  }
  if (!d) return null;
  const ativos = d.provedores.filter((p) => p.configurado);
  const semChave = d.provedores.filter((p) => !p.configurado);
  const naFila = ativos.filter((p) => !p.esgotado && !p.pausadoAte).length;

  return (
    <section className="card" aria-labelledby="saude-ia-tit">
      <header className="card-head">
        <h2 id="saude-ia-tit"><i className="ti ti-sparkles" aria-hidden="true" /> Saúde da IA (análise da foto)</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn sm" onClick={testar} disabled={testando}
            title="Manda uma foto de teste para todas as IAs (gasta 1 análise de cada). Quem responder sai da pausa.">
            <i className="ti ti-player-play" aria-hidden="true" /> {testando ? 'Testando… (até 30 s)' : 'Testar todas agora'}
          </button>
          <button className="btn sm ghost" onClick={carregar} disabled={testando}><i className="ti ti-refresh" aria-hidden="true" /> Atualizar</button>
        </div>
      </header>
      {teste && (
        <ul className="small" style={{ listStyle: 'none', padding: 0, margin: '0 0 12px', display: 'grid', gap: 4 }} aria-live="polite">
          {teste.map((t) => (
            <li key={t.id}>
              <span className={`status ${t.ok ? 'ok' : 'bad'}`}>
                <i className={`ti ${t.ok ? 'ti-circle-check' : 'ti-circle-x'}`} aria-hidden="true" /> {t.ok ? 'OK' : 'Falhou'}
              </span>{' '}
              <strong>{t.nome}</strong>{' '}
              <span className="muted">
                {(t.ms / 1000).toFixed(1).replace('.', ',')} s
                {t.ok ? (t.itens?.length ? ` · viu: ${t.itens.join(', ')}` : ' · respondeu') : ` · ${t.erro}`}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="muted small">
        Hoje: {d.total} análise(s) de {d.alunos} aluno(s) · {naFila} de {ativos.length} serviço(s) disponíveis agora · limite {d.limiteAluno} por aluno
      </p>
      {naFila === 0 && ativos.length > 0 && (
        <p className="small"><strong>Nenhum serviço disponível agora:</strong> os alunos estão usando o reconhecimento no celular. Veja o motivo em cada linha.</p>
      )}
      <div className="table-wrap">
        <table className="table compact">
          <thead>
            <tr>
              <th>Serviço</th><th>Situação</th><th className="num">Usadas</th><th className="num">Respostas</th>
              <th>Falhas</th><th className="num">Tempo médio</th><th>Último erro</th><th><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {ativos.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.nome}</strong></td>
                <td><Estado p={p} /></td>
                <td className="num">{p.usadas}/{p.limite}</td>
                <td className="num">{p.ok}{p.semComida ? <small> +{p.semComida} sem comida</small> : null}</td>
                <td><small>{Object.entries(p.falhas).map(([m, n]) => `${n} ${MOTIVOS[m] || m}`).join(' · ') || '—'}</small></td>
                <td className="num">{p.msMedio ? `${(p.msMedio / 1000).toFixed(1).replace('.', ',')} s` : '—'}</td>
                <td><small className="muted" title={p.ultimoErro?.msg}>{p.ultimoErro ? `${hora(p.ultimoErro.em)} · ${p.ultimoErro.msg}` : '—'}</small></td>
                <td>
                  {(p.pausadoAte || p.esgotado) && (
                    <button className="btn sm" onClick={() => liberar(p)} disabled={ocupado === p.id}
                      title="Use se você trocou a chave na Vercel ou o serviço já voltou. Não gasta cota.">
                      {ocupado === p.id ? 'Liberando…' : 'Tirar da pausa'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {semChave.length > 0 && (
        <p className="muted small">Sem chave configurada: {semChave.map((p) => p.nome).join(', ')}.</p>
      )}
    </section>
  );
}
