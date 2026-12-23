import React, { useCallback, useEffect, useRef, useState } from 'react';
import Emoji, { EMOJI_REFEICAO } from '../components/Emoji.jsx';
import api from '../api/client.js';
import { dateKey, useApp } from '../context/AppContext.jsx';
import MontarRefeicao from '../components/MontarRefeicao.jsx';
import BottomSheet from '../components/BottomSheet.jsx';
import { TIPOS } from '../nutricao/dados.js';
import { getModo, setModo, celularSuporta, modeloJaBaixado, servidorReconhece, atualizarRecursos } from '../nutricao/reconhecer.js';
import { vibrar } from '../utils/haptics.js';

const NOME_TIPO = Object.fromEntries(TIPOS);
const DEMO_KEY = 'mv_refeicoes_demo';
const lerDemo = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY) || '[]'); } catch { return []; } };
const salvarDemo = (l) => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(l)); } catch { /* sem storage */ } };
const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function Anel({ valor, meta }) {
  const pct = Math.min(1, meta ? valor / meta : 0);
  const r = 52;
  const c = 2 * Math.PI * r;
  const passou = valor > meta;
  return (
    <svg viewBox="0 0 120 120" className="kcal-anel" aria-hidden="true">
      <circle cx="60" cy="60" r={r} className="kcal-anel-fundo" />
      <circle cx="60" cy="60" r={r} className={`kcal-anel-valor ${passou ? 'passou' : ''}`}
        strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 60 60)" />
    </svg>
  );
}

export default function Calorias() {
  const { demoMode, showToast } = useApp();
  const [dia, setDia] = useState(null);
  const [semana, setSemana] = useState([]);
  const [entrada, setEntrada] = useState(null);
  const [metaOpen, setMetaOpen] = useState(false);
  const [metaValor, setMetaValor] = useState('');
  const [salvandoMeta, setSalvandoMeta] = useState(false);
  const [modo, setModoState] = useState(getModo());
  // "No servidor" só aparece se o servidor da academia reconhece fotos (na Vercel, não).
  const [servidorOk, setServidorOk] = useState(servidorReconhece());
  useEffect(() => {
    if (demoMode) return;
    atualizarRecursos().then((ok) => { setServidorOk(ok); setModoState(getModo()); });
  }, [demoMode]);
  const [guia, setGuia] = useState(() => { try { return localStorage.getItem('mv_calorias_guia') !== 'ok'; } catch { return false; } });
  const fecharGuia = () => { setGuia(false); try { localStorage.setItem('mv_calorias_guia', 'ok'); } catch { /* sem storage */ } };
  const inputCamera = useRef(null);
  const inputGaleria = useRef(null);
  const hoje = dateKey();

  const carregar = useCallback(async () => {
    if (demoMode) {
      const lista = lerDemo().filter((r) => r.data === hoje);
      const total = lista.reduce((a, r) => ({ kcal: a.kcal + r.total.kcal, proteina: a.proteina + r.total.proteina, carbo: a.carbo + r.total.carbo, gordura: a.gordura + r.total.gordura }), { kcal: 0, proteina: 0, carbo: 0, gordura: 0 });
      setDia({ refeicoes: lista, total, metaKcal: Number(localStorage.getItem('mv_meta_kcal_demo')) || 2000 });
      return;
    }
    const [d, s] = await Promise.all([api.getRefeicoes(hoje), api.getSemanaCalorias(hoje)]);
    if (!d.error) setDia(d.data);
    else setDia({ refeicoes: [], total: { kcal: 0, proteina: 0, carbo: 0, gordura: 0 }, metaKcal: 2000, erro: d.message });
    if (!s.error) setSemana(s.data);
  }, [demoMode, hoje]);

  useEffect(() => { carregar(); }, [carregar]);

  const escolherArquivo = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) setEntrada({ tipo: 'foto', arquivo: f, k: Date.now() });
  };

  const aoSalvar = (refeicao) => {
    if (demoMode) salvarDemo([...lerDemo(), refeicao]);
    setEntrada(null);
    carregar();
  };

  // Some da tela na hora; só apaga no servidor se o aluno não tocar em "Desfazer" em 5 s.
  const pendentes = useRef(new Map());
  const remover = (r) => {
    vibrar(10);
    setDia((d) => d && ({
      ...d,
      refeicoes: d.refeicoes.filter((x) => x.id !== r.id),
      total: { kcal: d.total.kcal - r.total.kcal, proteina: d.total.proteina - r.total.proteina, carbo: d.total.carbo - r.total.carbo, gordura: d.total.gordura - r.total.gordura },
    }));
    const timer = setTimeout(async () => {
      pendentes.current.delete(r.id);
      if (demoMode) { salvarDemo(lerDemo().filter((x) => x.id !== r.id)); return; }
      const res = await api.removerRefeicao(r.id);
      if (res.error) { showToast(res.message, 'ti-alert-triangle'); carregar(); }
      else api.getSemanaCalorias(hoje).then((s) => !s.error && setSemana(s.data));
    }, 5000);
    pendentes.current.set(r.id, timer);
    showToast('Refeição removida', 'ti-trash', {
      rotulo: 'Desfazer',
      onClick: () => { clearTimeout(pendentes.current.get(r.id)); pendentes.current.delete(r.id); vibrar(8); carregar(); },
    });
  };

  const salvarMeta = async () => {
    const v = Number(metaValor);
    if (!v || v < 800 || v > 8000) { showToast('Use um valor entre 800 e 8000 kcal.', 'ti-alert-triangle'); return; }
    if (salvandoMeta) return; // duplo toque não envia duas vezes
    if (demoMode) localStorage.setItem('mv_meta_kcal_demo', String(v));
    else {
      setSalvandoMeta(true);
      const r = await api.definirMetaKcal(v);
      setSalvandoMeta(false);
      if (r.error) { showToast(r.message, 'ti-alert-triangle'); return; }
    }
    setMetaOpen(false);
    carregar();
  };

  const trocarModo = (m) => { setModo(m); setModoState(m); };

  const total = dia?.total || { kcal: 0, proteina: 0, carbo: 0, gordura: 0 };
  const meta = dia?.metaKcal || 2000;
  const resta = meta - total.kcal;
  const maxSemana = Math.max(meta, ...semana.map((d) => d.kcal), 1);
  const porTipo = TIPOS.map(([k]) => [k, (dia?.refeicoes || []).filter((r) => r.tipo === k)]).filter(([, l]) => l.length);

  return (
    <div className="page-content calorias">
      <section className="kcal-hero">
        <div className="kcal-anel-wrap">
          <Anel valor={total.kcal} meta={meta} />
          <div className="kcal-anel-label">
            <strong>{total.kcal}</strong>
            <span>de {meta} kcal</span>
          </div>
        </div>
        <div className="kcal-lado">
          <p className="kcal-resta">{resta >= 0 ? <>Faltam <strong>{resta}</strong> kcal</> : <>Passou <strong>{-resta}</strong> kcal</>}</p>
          {[['Proteína', total.proteina, 'p'], ['Carboidrato', total.carbo, 'c'], ['Gordura', total.gordura, 'g']].map(([l, v, k]) => (
            <div className="macro" key={k}><span>{l}</span><strong>{Math.round(v)} g</strong></div>
          ))}
          <button className="link-btn" onClick={() => { setMetaValor(String(meta)); setMetaOpen(true); }}><i className="ti ti-adjustments" /> Meta diária</button>
        </div>
      </section>

      {guia && (
        <section className="guia" aria-label="Como funciona o contador de calorias">
          <h3>Como funciona</h3>
          <ol>
            <li><Emoji nome="camera" tamanho={40} /><span><strong>Tire a foto</strong><small>do prato ou do código de barras</small></span></li>
            <li><Emoji nome="salada" tamanho={40} /><span><strong>Confira os alimentos</strong><small>e ajuste as porções com um toque</small></span></li>
            <li><Emoji nome="alvo" tamanho={40} /><span><strong>Acompanhe a meta</strong><small>calorias e macros do dia</small></span></li>
          </ol>
          <p>A foto é analisada por IA para identificar os alimentos e estimar as porções, e não é guardada. Os valores são estimativas.</p>
          <button className="btn-outline btn-block" onClick={fecharGuia}>Entendi</button>
        </section>
      )}

      <section className="kcal-acoes" aria-label="Registrar refeição">
        <button className="kcal-camera" onClick={() => { vibrar(8); inputCamera.current?.click(); }}>
          <span className="kcal-camera-ico"><i className="ti ti-camera" /></span>
          <span><strong>Foto do prato ou da embalagem</strong><small>Com código de barras: valor exato. Sem: a IA reconhece e estima as porções</small></span>
        </button>
        <div className="kcal-mini">
          <button onClick={() => inputGaleria.current?.click()}><i className="ti ti-photo" /><span>Galeria</span></button>
          <button onClick={() => setEntrada({ tipo: 'codigo', k: Date.now() })}><i className="ti ti-barcode" /><span>Escanear</span></button>
          <button onClick={() => setEntrada({ tipo: 'buscar', k: Date.now() })}><i className="ti ti-search" /><span>Buscar</span></button>
        </div>
        <input ref={inputCamera} type="file" accept="image/*" capture="environment" hidden onChange={escolherArquivo} />
        <input ref={inputGaleria} type="file" accept="image/*" hidden onChange={escolherArquivo} />
      </section>

      <section className="panel">
        <div className="panel-head"><h3>Hoje</h3><span className="panel-aside">{(dia?.refeicoes || []).length} {(dia?.refeicoes || []).length === 1 ? "refeição" : "refeições"}</span></div>
        {!dia ? <div className="skeleton" style={{ height: 80, borderRadius: 16 }} /> : dia.erro ? (
          <div className="empty-state compact">
            <i className="ti ti-wifi-off" style={{ fontSize: 40 }} aria-hidden="true" />
            <p>Não foi possível carregar suas refeições. {dia.erro}</p>
            <button className="btn-outline" onClick={carregar}><i className="ti ti-refresh" /> Tentar de novo</button>
          </div>
        ) : porTipo.length === 0 ? (
          <div className="empty-state compact">
            <Emoji nome="salada" tamanho={56} />
            <p>Nenhuma refeição registrada hoje. Tire uma foto do prato para começar.</p>
          </div>
        ) : porTipo.map(([k, lista]) => (
          <div className="ref-dia" key={k}>
            <h4><span className="ref-dia-tipo"><Emoji nome={EMOJI_REFEICAO[k]} tamanho={22} /> {NOME_TIPO[k]}</span> <span>{lista.reduce((a, r) => a + r.total.kcal, 0)} kcal</span></h4>
            {lista.map((r) => (
              <div className="ref-dia-item" key={r.id}>
                <p>{r.itens.map((i) => i.nome).join(', ')}</p>
                <span>{r.total.kcal} kcal</span>
                <button onClick={() => remover(r)} aria-label="Apagar refeição"><i className="ti ti-trash" /></button>
              </div>
            ))}
          </div>
        ))}
      </section>

      {semana.length > 0 && (
        <section className="panel">
          <div className="panel-head"><h3>Últimos 7 dias</h3><span className="panel-aside">meta {meta} kcal</span></div>
          <div className="kcal-semana" role="img" aria-label={`Calorias por dia: ${semana.map((d) => `${d.data.slice(8)}/${d.data.slice(5, 7)} ${d.kcal} kcal`).join(', ')}`}>
            <span className="kcal-semana-meta" style={{ bottom: `${(meta / maxSemana) * 100}%` }} />
            {semana.map((d) => (
              <div key={d.data} className={`kcal-dia ${d.data === hoje ? 'hoje' : ''}`}>
                <div className="kcal-dia-barra"><span style={{ height: `${(d.kcal / maxSemana) * 100}%` }} className={d.kcal > meta ? 'passou' : ''} /></div>
                <small>{DIAS[new Date(`${d.data}T12:00:00`).getDay()]}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel kcal-config">
        <div className="panel-head"><h3>Sem internet ou sem análises de IA</h3></div>
        <div className="segmented-ios" role="tablist" aria-label="Onde analisar">
          {[['auto', 'Automático'], ['celular', 'No celular'], ...(servidorOk ? [['servidor', 'No servidor']] : [])].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={modo === k} className={modo === k ? 'active' : ''} onClick={() => trocarModo(k)} disabled={k === 'celular' && !celularSuporta()}>{l}</button>
          ))}
        </div>
        <p className="kcal-nota">
          {modo === 'servidor'
            ? 'Nesses casos, a foto é enviada ao servidor da academia, analisada e descartada (não é guardada).'
            : `Nesses casos, a foto é analisada no seu próprio celular e não sai dele.${modeloJaBaixado() ? '' : ' Na primeira vez o app baixa o reconhecimento (~85 MB).'}`}
        </p>
      </section>

      <p className="kcal-fontes">
        Calorias são estimativas. Tabela: TACO — NEPA/UNICAMP (4ª ed., 2011). Produtos: Open Food Facts (ODbL).
      </p>

      <MontarRefeicao entrada={entrada} onFechar={() => setEntrada(null)} onSalvo={aoSalvar} />

      <BottomSheet open={metaOpen} onClose={() => setMetaOpen(false)} title="Meta diária de calorias">
        <form className="sheet-form" onSubmit={(e) => { e.preventDefault(); salvarMeta(); }}>
          <label className="field">
            <span>Calorias por dia</span>
            <input type="number" inputMode="numeric" min="800" max="8000" value={metaValor} onChange={(e) => setMetaValor(e.target.value)} />
          </label>
          <p className="kcal-nota">Combine o valor ideal com seu professor ou nutricionista.</p>
          <button className="btn-primary btn-block" disabled={salvandoMeta}>{salvandoMeta ? 'Salvando…' : 'Salvar meta'}</button>
        </form>
      </BottomSheet>
    </div>
  );
}
