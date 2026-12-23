import React, { useEffect, useRef, useState } from 'react';

// =============================================
//  Onde estamos — mapa próprio da academia (MapLibre + OpenFreeMap)
// =============================================
// Mapa vetorial gratuito (sem chave, uso comercial liberado), recolorido com a paleta
// do app: fundo quase preto, ruas em cinza quente, avenidas com contorno vinho e o
// vermelho reservado às duas unidades (pino com a caveira + nota em estrelas vermelhas).
// A biblioteca só é baixada quando o mapa aparece na tela.
// Posições exatas pelos Plus Codes das fichas do Google (MP6H+CH e MQ32+HC).
// Notas: avaliações públicas das fichas no Google Maps (novembro/2026).
// =============================================

const UNIDADES = [
  {
    id: 'u1', nome: 'Unidade 1', curto: 'U1',
    rua: 'R. Prof. Antônio Rodrigues Dias, 38',
    bairro: 'Planta Nossa Sra. de Lourdes · Almirante Tamandaré – PR',
    nota: 4.7, avaliacoes: 228,
    lngLat: [-49.271062, -25.338938],
    busca: 'Academia Movimento, R. Prof. Antônio Rodrigues Dias, 38 - Planta Nossa Sra. de Lourdes, Almirante Tamandaré - PR, 83506-000',
  },
  {
    id: 'u2', nome: 'Unidade 2', curto: 'U2',
    rua: 'R. José Milek Filho, 713',
    bairro: 'Campina do Arruda · Almirante Tamandaré – PR',
    nota: 4.8, avaliacoes: 137,
    lngLat: [-49.248938, -25.346063],
    busca: 'Academia Movimento, R. José Milek Filho, 713 - Campina do Arruda, Almirante Tamandaré - PR, 83505-000',
  },
];

const ESTILO = 'https://tiles.openfreemap.org/styles/dark';
const rotas = (q) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
const abrir = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const fmtNota = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1 });

// Paleta do app aplicada às camadas do estilo escuro.
const CORES = {
  background: { 'background-color': '#0b0a0a' },
  water: { 'fill-color': '#15181d' },
  waterway: { 'line-color': '#15181d' },
  landuse_residential: { 'fill-color': '#171313', 'fill-opacity': 0.6 },
  landcover_wood: { 'fill-color': '#141a14' },
  landuse_park: { 'fill-color': '#141a14' },
  building: { 'fill-color': '#1d1818', 'fill-outline-color': '#2a2323' },
  highway_path: { 'line-color': '#3a3232' },
  highway_minor: { 'line-color': '#3b3434', 'line-opacity': 1 },
  highway_major_casing: { 'line-color': '#5a1520' },
  highway_major_inner: { 'line-color': '#4a4040' },
  highway_major_subtle: { 'line-color': '#4a4040' },
  highway_motorway_casing: { 'line-color': '#7a0f1f' },
  highway_motorway_inner: { 'line-color': '#5a4c4c' },
  highway_motorway_subtle: { 'line-color': '#5a4c4c' },
  highway_name_other: { 'text-color': '#a39696', 'text-halo-color': 'rgba(11,10,10,0.9)', 'text-halo-width': 1.4 },
  highway_name_motorway: { 'text-color': '#c4b6b6' },
  place_suburb: { 'text-color': '#8c7f7f' },
  place_village: { 'text-color': '#8c7f7f' },
  place_town: { 'text-color': '#b3a5a5' },
  place_city: { 'text-color': '#b3a5a5' },
  place_other: { 'text-color': '#7a6e6e' },
};

const Estrelas = ({ nota }) => (
  <span className="estrelas" role="img" aria-label={`Nota ${fmtNota(nota)} de 5`}>
    {[1, 2, 3, 4, 5].map((i) => {
      const cheio = Math.max(0, Math.min(1, nota - (i - 1)));
      return (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true">
          <defs><linearGradient id={`e${i}-${Math.round(nota * 10)}`}><stop offset={`${cheio * 100}%`} stopColor="#ff1a33" /><stop offset={`${cheio * 100}%`} stopColor="rgba(255,255,255,0.18)" /></linearGradient></defs>
          <path fill={`url(#e${i}-${Math.round(nota * 10)})`} d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" />
        </svg>
      );
    })}
  </span>
);

function criarPino(u, ativo, onClick) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `pino ${ativo ? 'ativo' : ''}`;
  el.setAttribute('aria-label', `${u.nome}: ${u.rua}, nota ${fmtNota(u.nota)}`);
  el.innerHTML = `<span class="pino-gota"><img src="/icons/icon-192.png" alt="" /></span><span class="pino-rotulo"><strong>${u.curto}</strong> <span class="pino-nota">★ ${fmtNota(u.nota)}</span></span>`;
  el.addEventListener('click', (e) => { e.stopPropagation(); onClick(u.id); });
  return el;
}

export default function Unidades() {
  const [atual, setAtual] = useState(UNIDADES[0].id);
  const [estado, setEstado] = useState('aguardando'); // aguardando | carregando | pronto | erro
  const caixa = useRef(null);
  const mapaRef = useRef(null);
  const pinos = useRef({});
  const u = UNIDADES.find((x) => x.id === atual);
  const reduzir = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Só carrega quando a seção aparece na tela.
  useEffect(() => {
    const el = caixa.current;
    if (!el) return undefined;
    let visivel = false; let timer; let idle;
    const fim = () => { window.removeEventListener('scroll', rolou); clearTimeout(timer); io.disconnect(); };
    // O mapa é pesado para iniciar: espera a seção aparecer E a pessoa parar de rolar.
    const tentar = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!visivel) return;
        const ligar = () => { fim(); setEstado((s) => (s === 'aguardando' ? 'carregando' : s)); };
        idle = window.requestIdleCallback ? window.requestIdleCallback(ligar, { timeout: 800 }) : setTimeout(ligar, 50);
      }, 450);
    };
    const rolou = () => { if (visivel) tentar(); };
    const io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) tentar(); }, { threshold: 0.25 });
    io.observe(el);
    window.addEventListener('scroll', rolou, { passive: true });
    return () => { fim(); if (idle && window.cancelIdleCallback) window.cancelIdleCallback(idle); };
  }, []);

  // Liga uma vez quando a seção aparece; só desmonta o mapa ao sair da tela.
  const ativo = estado !== 'aguardando';
  useEffect(() => {
    if (!ativo) return undefined;
    let mapa;
    let limite;
    let cancelado = false;
    (async () => {
      try {
        const [{ default: maplibregl }] = await Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl.css')]);
        if (cancelado || !caixa.current) return;
        mapa = new maplibregl.Map({
          container: caixa.current,
          style: ESTILO,
          bounds: [[-49.2795, -25.3505], [-49.2405, -25.3345]],
          fitBoundsOptions: { padding: 60 },
          attributionControl: { compact: true },
          cooperativeGestures: true,
          locale: {
            'CooperativeGesturesHandler.WindowsHelpText': 'Use Ctrl + rolagem para dar zoom no mapa',
            'CooperativeGesturesHandler.MacHelpText': 'Use ⌘ + rolagem para dar zoom no mapa',
            'CooperativeGesturesHandler.MobileHelpText': 'Use dois dedos para mover o mapa',
          },
          maxZoom: 18,
          renderWorldCopies: false,
          maxTileCacheSize: 40,
        });
        mapaRef.current = mapa;
        mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
        mapa.on('styledata', () => {
          Object.entries(CORES).forEach(([camada, pintura]) => {
            if (!mapa.getLayer(camada)) return;
            Object.entries(pintura).forEach(([prop, valor]) => { try { mapa.setPaintProperty(camada, prop, valor); } catch { /* propriedade não existe nesta camada */ } });
          });
        });
        UNIDADES.forEach((x) => {
          const el = criarPino(x, x.id === atual, setAtual);
          pinos.current[x.id] = el;
          new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat(x.lngLat).addTo(mapa);
        });
        let carregou = false;
        const falhou = () => { if (!carregou && !cancelado) setEstado('erro'); };
        // Sem internet ou servidor de mapas fora: não deixa "Carregando mapa…" para sempre.
        limite = setTimeout(falhou, 12000);
        mapa.once('load', () => { carregou = true; clearTimeout(limite); if (!cancelado) setEstado('pronto'); });
        mapa.on('error', (e) => {
          console.warn('Mapa:', e?.error?.message || e);
          // Erro do estilo (sem sourceId) antes de carregar = mapa não vai abrir.
          // Um quadradinho que falha sozinho não derruba o mapa.
          if (!e?.sourceId) falhou();
        });
      } catch (err) {
        console.warn('Mapa indisponível:', err);
        if (!cancelado) setEstado('erro');
      }
    })();
    return () => { cancelado = true; clearTimeout(limite); mapa?.remove(); mapaRef.current = null; pinos.current = {}; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo]);

  // Trocar de unidade: destaca o pino e leva o mapa até ela.
  useEffect(() => {
    Object.entries(pinos.current).forEach(([id, el]) => el.classList.toggle('ativo', id === atual));
    const mapa = mapaRef.current;
    if (!mapa) return;
    const alvo = { center: u.lngLat, zoom: 15.5 };
    if (reduzir) mapa.jumpTo(alvo); else mapa.flyTo({ ...alvo, speed: 1.4, curve: 1.3 });
  }, [atual]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="unidades" aria-labelledby="unidades-tit">
      <div className="unidades-topo">
        <h3 id="unidades-tit">Onde estamos</h3>
        <div className="segmentos unidades-seg" role="tablist" aria-label="Escolher unidade">
          {UNIDADES.map((x) => (
            <button key={x.id} role="tab" aria-selected={atual === x.id} className={atual === x.id ? 'on' : ''} onClick={() => setAtual(x.id)}>
              {x.nome}
            </button>
          ))}
        </div>
      </div>

      <div className="unidades-mapa">
        <div ref={caixa} className="unidades-canvas" aria-label="Mapa com as duas unidades da Academia Movimento" role="region" />
        {estado !== 'pronto' && estado !== 'erro' && <div className="unidades-carregando"><i className="ti ti-loader-2 spin" /> Carregando mapa…</div>}
        {estado === 'erro' && (
          <div className="unidades-carregando"><i className="ti ti-map-off" /> Mapa indisponível agora. Use "Como chegar".</div>
        )}
      </div>

      <div className="unidades-rodape">
        <div className="unidades-end">
          <i className="ti ti-map-pin-filled" />
          <span>
            <strong>{u.nome} · {u.rua}</strong>
            <small>{u.bairro}</small>
            <span className="unidades-nota"><b>{fmtNota(u.nota)}</b> <Estrelas nota={u.nota} /> <small>{u.avaliacoes} avaliações no Google</small></span>
          </span>
        </div>
        <div className="unidades-acoes">
          <a className="btn-primary" href={rotas(u.busca)} target="_blank" rel="noopener noreferrer"><i className="ti ti-navigation" /> Como chegar</a>
          <a className="btn-outline" href={abrir(u.busca)} target="_blank" rel="noopener noreferrer"><i className="ti ti-external-link" /> Abrir no Maps</a>
        </div>
      </div>
    </section>
  );
}
