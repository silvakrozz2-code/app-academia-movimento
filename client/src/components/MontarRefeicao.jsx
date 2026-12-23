import React, { useCallback, useEffect, useRef, useState } from 'react';
import Emoji, { emojiDoAlimento } from './Emoji.jsx';
import BottomSheet from './BottomSheet.jsx';
import ScannerCodigo from './ScannerCodigo.jsx';
import api from '../api/client.js';
import { useApp } from '../context/AppContext.jsx';
import { vibrar } from '../utils/haptics.js';
import { prepararImagem, reduzir } from '../nutricao/imagem.js';
import { reconhecerFoto, onProgresso, cancelarPreparo, precisaBaixar, conexaoEconomica } from '../nutricao/reconhecer.js';
import { lerCodigo, podeEscanearAoVivo } from '../nutricao/codigoBarras.js';
import { aprender, exemploParecido } from '../nutricao/aprendizado.js';
import {
  TIPOS, UNIDADES_COMUNS, buscar, carregarAlimentos, confiancaRotulo, itemDeProduto, itemDeRotulo, itemDeTaco, itemManual, trocarPorcao,
  nutrientes, tipoPelaHora, totais,
} from '../nutricao/dados.js';

const fmtQtd = (q) => (Number.isInteger(q) ? String(q) : q.toFixed(1).replace('.', ','));

// Plural de gente: "2 quadradinhos", "3 colheres de servir", "2 fatias médias", "1 tablete".
// Medidas com número/parênteses ("barra (41,5 g)", "porção de 100 g") ficam só com a 1ª palavra no plural.
function pluralPalavra(w) {
  if (/s$/i.test(w)) return w;
  if (/ão$/i.test(w)) return w.replace(/ão$/i, 'ões');
  if (/[rz]$/i.test(w)) return `${w}es`;
  if (/l$/i.test(w)) return w.replace(/l$/i, 'is');
  if (/[aeiouáéíóú]$/i.test(w)) return `${w}s`;
  return w;
}
function fmtMedida(qtd, medida) {
  const m = String(medida || '');
  if (qtd <= 1 || !m) return m;
  const [primeira, ...resto] = m.split(' ');
  // "fatia média" → "fatias médias"; "colher de servir" → "colheres de servir"
  const adjetivo = resto.length === 1 && /^(média|médio|pequena|pequeno|grande|rasa|raso)$/i.test(resto[0]);
  return [pluralPalavra(primeira), ...(adjetivo ? [pluralPalavra(resto[0])] : resto)].join(' ');
}

function LinhaItem({ item, onChange, onRemover }) {
  const n = nutrientes(item);
  const [editandoQtd, setEditandoQtd] = useState(false);
  const [trocando, setTrocando] = useState(null); // { medida, g } enquanto troca a unidade
  const definirQtd = (q) => {
    const qtd = Math.min(999, Math.max(0.5, Math.round((Number(q) || 0) * 2) / 2));
    onChange({ ...item, qtd, gramas: Math.min(5000, Math.round(qtd * item.porcao.g)), ativo: true });
  };
  const passo = (d) => { vibrar(6); definirQtd(item.qtd + d); };
  const definirGramas = (g) => onChange({ ...item, gramas: g, qtd: Math.max(0.5, Math.round((g / item.porcao.g) * 2) / 2), ativo: true });
  const conf = confiancaRotulo(item.confianca);
  return (
    <li className={`ref-item ${item.ativo ? '' : 'off'}`}>
      <button className={`ref-check ${item.ativo ? 'on' : ''}`} onClick={() => { vibrar(6); onChange({ ...item, ativo: !item.ativo }); }}
        aria-pressed={item.ativo} aria-label={item.ativo ? `Remover ${item.nome} da refeição` : `Incluir ${item.nome}`}>
        <i className={`ti ${item.ativo ? 'ti-check' : 'ti-plus'}`} />
      </button>
      <div className="ref-info">
        <div className="ref-nome">
          <Emoji nome={item.emoji} tamanho={26} />
          <strong>{item.nome}</strong>
          {conf && <span className={`conf ${conf}`}>{conf}</span>}
        </div>
        <div className="ref-porcao">
          <button className="mini-btn" onClick={() => passo(-0.5)} aria-label="Menos" disabled={item.qtd <= 0.5}><i className="ti ti-minus" /></button>
          {/* Toque na quantidade para digitar (ex.: 12 quadradinhos). */}
          {editandoQtd ? (
            <span className="ref-qtd-edit">
              <input type="number" inputMode="decimal" min="0.5" max="999" step="0.5" autoFocus
                defaultValue={item.qtd} aria-label={`Quantidade de ${item.nome}`}
                onBlur={(e) => { definirQtd(e.target.value); setEditandoQtd(false); }}
                onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
              {item.porcao.medida}
            </span>
          ) : (
            <button type="button" className="ref-qtd" onClick={() => setEditandoQtd(true)} aria-label={`Quantidade: ${fmtQtd(item.qtd)} ${fmtMedida(item.qtd, item.porcao.medida)}. Toque para digitar`}>
              {fmtQtd(item.qtd)} {fmtMedida(item.qtd, item.porcao.medida)}
            </button>
          )}
          <button className="mini-btn" onClick={() => passo(0.5)} aria-label="Mais"><i className="ti ti-plus" /></button>
          {/* Um toque na quantidade comum: ½, 1, 2 ou 3 porções. */}
          <span className="porcao-rapida" role="group" aria-label={`Quantidade de ${item.nome}`}>
            {[0.5, 1, 2, 3].map((q) => (
              <button key={q} className={item.qtd === q ? 'on' : ''}
                onClick={() => { vibrar(6); onChange({ ...item, qtd: q, gramas: Math.round(q * item.porcao.g), ativo: true }); }}>
                {fmtQtd(q).replace('0,5', '½')}
              </button>
            ))}
          </span>
        </div>
        <label className="ref-gramas">
          <input
            type="number" inputMode="decimal" min="1" max="5000" value={item.gramas}
            onChange={(e) => { const g = Math.min(5000, Math.max(0, Number(e.target.value) || 0)); /* mesmo teto do servidor */ onChange({ ...item, gramas: g, qtd: Math.max(0.5, Math.round((g / item.porcao.g) * 2) / 2), ativo: true }); }}
            aria-label={`Gramas de ${item.nome}`}
          />
          <span>g</span>
          <em>{item.fonte}{item.aproximado ? ' · aproximado' : ''}</em>
        </label>
        {/* Panela, pote ou embalagem na foto: a IA estima uma porção E o recipiente inteiro. */}
        {item.ia?.total > 0 && (
          <div className="ref-ia-qtd" role="group" aria-label={`Quanto de ${item.nome} você comeu`}>
            <span>Você comeu:</span>
            <button type="button" className={item.gramas === item.ia.porcao ? 'on' : ''} aria-pressed={item.gramas === item.ia.porcao}
              onClick={() => { vibrar(6); definirGramas(item.ia.porcao); }}>1 porção · {item.ia.porcao} g</button>
            <button type="button" className={item.gramas === item.ia.total ? 'on' : ''} aria-pressed={item.gramas === item.ia.total}
              onClick={() => { vibrar(6); definirGramas(item.ia.total); }}>Tudo · {item.ia.total} g</button>
          </div>
        )}
        {/* Trocar a unidade: "porção de 100 g" → "quadradinho de 5 g", "fatia de 80 g"… */}
        {trocando ? (
          <div className="ref-unidade">
            <select value={trocando.medida} onChange={(e) => setTrocando({ ...trocando, medida: e.target.value })} aria-label="Unidade">
              {[...new Set([item.porcao.medida, ...UNIDADES_COMUNS])].map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <label>
              1 {trocando.medida} =
              <input type="number" inputMode="decimal" min="0.1" max="5000" value={trocando.g}
                onChange={(e) => setTrocando({ ...trocando, g: e.target.value })} aria-label={`Gramas de 1 ${trocando.medida}`} />
              g
            </label>
            <button className="btn-outline" onClick={() => { onChange(trocarPorcao(item, trocando.medida, trocando.g)); setTrocando(null); }} disabled={!(Number(trocando.g) > 0)}>Usar</button>
            <button className="ref-unidade-x" onClick={() => setTrocando(null)} aria-label="Cancelar"><i className="ti ti-x" /></button>
          </div>
        ) : (
          <button type="button" className="ref-trocar" onClick={() => setTrocando({ medida: item.porcao.medida, g: item.porcao.g })}>
            <i className="ti ti-switch-horizontal" aria-hidden="true" /> trocar porção
          </button>
        )}
      </div>
      <div className="ref-kcal">
        <strong>{n.kcal}</strong><small>kcal</small>
        {onRemover && <button className="ref-x" onClick={onRemover} aria-label={`Apagar ${item.nome}`}><i className="ti ti-trash" /></button>}
      </div>
    </li>
  );
}

export default function MontarRefeicao({ entrada, onFechar, onSalvo }) {
  const { showToast, demoMode, user } = useApp();
  const palpite = useRef(null); // { vetor, itens, aprendido }: o que a foto sugeriu, para saber se houve correção
  const [etapa, setEtapa] = useState('inicio');   // preparando | analisando | resultado | nada | erro
  const [progresso, setProgresso] = useState(null);
  const [foto, setFoto] = useState(null);
  const [info, setInfo] = useState(null);         // { onde, ms }
  const [itens, setItens] = useState([]);
  const [sugestoes, setSugestoes] = useState([]);
  const [dados, setDados] = useState(null);
  const [busca, setBusca] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [tipo, setTipo] = useState(tipoPelaHora());
  const [scanner, setScanner] = useState(false);
  const [msgErro, setMsgErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [origem, setOrigem] = useState('manual');
  const [manual, setManual] = useState(null);     // { nome, kcal, gramas } — produto não encontrado
  const inputCodigo = useRef(null);
  const aberto = !!entrada;
  // Análise detalhada (IA na nuvem): foto reduzida guardada para enviar só se o aluno pedir.
  const fotoBlob = useRef(null);
  const [detalhada, setDetalhada] = useState(null); // { disponivel, restantes, limite }
  const [detalhando, setDetalhando] = useState(false);
  const detalhandoRef = useRef(false);
  const situacaoP = useRef(null); // promessa: { disponivel, restantes } da IA na nuvem
  const [nota, setNota] = useState(''); // "comi a panela toda": o aluno explica e a IA refaz
  // IAs que já analisaram ESTA foto: "Tentar com outra IA" pede ao servidor para pular essas.
  const iasUsadas = useRef([]);
  // Fechou a tela ou trocou de foto: cancela o envio em andamento (não fica esperando à toa).
  const cancelarEnvio = useRef(null);
  // Endereços de imagem criados para esta foto (liberados ao trocar/fechar).
  const urlsFoto = useRef([]);
  // Esperando o aluno decidir se baixa o reconhecimento do celular (~85 MB).
  const escolhaDownload = useRef(null);
  const responderDownload = (r) => { const f = escolhaDownload.current; escolhaDownload.current = null; f?.(r); };

  useEffect(() => onProgresso((p) => setProgresso(p)), []);

  // Cada abertura é uma "rodada". Resultado que chega depois de fechar (ou de trocar
  // de foto) pertence a uma rodada antiga e é ignorado.
  const rodada = useRef(0);

  // Toda vez que abre com uma entrada nova, recomeça.
  useEffect(() => {
    rodada.current += 1;
    responderDownload('cancelar');
    cancelarPreparo(); // fechou no meio do download: para de gastar dados
    cancelarEnvio.current?.abort();
    cancelarEnvio.current = new AbortController();
    // Libera depois da animação de fechar (a imagem ainda aparece enquanto a folha desce).
    const velhas = urlsFoto.current;
    urlsFoto.current = [];
    if (velhas.length) setTimeout(() => velhas.forEach((u) => URL.revokeObjectURL(u)), 1500);
    if (!entrada) return;
    palpite.current = null;
    setItens([]); setSugestoes([]); setFoto(null); setInfo(null); setBusca(''); setMsgErro(''); setManual(null);
    setTipo(tipoPelaHora()); setProgresso(null);
    fotoBlob.current = null; setDetalhada(null); setDetalhando(false); detalhandoRef.current = false; setNota('');
    iasUsadas.current = [];
    carregarAlimentos().then(setDados).catch(() => setMsgErro('Tabela de alimentos indisponível.'));
    if (entrada.tipo === 'foto') {
      // Sem a função ativada na academia (ou no modo demonstração), fica só o reconhecimento no celular.
      const minha = rodada.current;
      const pedido = demoMode ? Promise.resolve(null) : api.situacaoAnaliseDetalhada().then((r) => (r.error ? null : r.data)).catch(() => null);
      // A foto não espera mais que 10 s pela resposta (servidor "acordando")…
      situacaoP.current = Promise.race([pedido, new Promise((ok) => { setTimeout(() => ok(null), 10000); })]);
      // …mas se ela chegar depois, o botão "Analisar com IA" ainda aparece (antes sumia de vez).
      pedido.then((x) => { if (x && rodada.current === minha) setDetalhada(x); });
      analisarFoto(entrada.arquivo);
    }
    else if (entrada.tipo === 'codigo') { setEtapa('resultado'); abrirCodigo(); }
    else { setEtapa('resultado'); setBuscando(true); }
  }, [entrada]); // eslint-disable-line react-hooks/exhaustive-deps

  const adicionar = (novo) => {
    if (!novo) return;
    setItens((lista) => (lista.some((i) => i.ref === novo.ref && novo.ref !== 'manual') ? lista : [...lista, novo]));
    setSugestoes((s) => s.filter((id) => id !== novo.ref));
  };

  async function buscarProduto(codigo) {
    const minha = rodada.current;
    showToast(`Código ${codigo} — buscando…`, 'ti-barcode');
    const r = await api.getProduto(codigo);
    if (rodada.current !== minha) return false; // janela fechada/reaberta: resposta antiga
    if (r.error) {
      // 404 = a base não tem o produto; outro erro = base fora do ar (vale tentar de novo).
      const indisponivel = r.status !== 404;
      setManual({ nome: '', kcal: '', gramas: 100, codigo });
      // O selo guarda o motivo (fica certo mesmo depois que o formulário manual some).
      setInfo((i) => ({ ...(i || {}), onde: 'codigo', codigo, naoAchou: true, indisponivel }));
      setMsgErro(r.message);
      showToast(indisponivel ? 'Base de produtos fora do ar. Digite os dados da embalagem.' : 'Produto não está na base. Digite os dados da embalagem.', 'ti-barcode');
      return false;
    }
    adicionar(itemDeProduto(r.data));
    setOrigem('codigo');
    setEtapa('resultado');
    vibrar([20, 30, 20]);
    return true;
  }

  // Uma foto só, três caminhos (o aluno não precisa escolher):
  //  1) procura código de barras na foto em ALTA resolução → achou o produto? valor exato, pronto;
  //  2) senão → IA na nuvem (identifica e estima as gramas; limite diário por aluno);
  //  3) sem internet / sem análises / IA fora do ar → reconhecimento no próprio celular.
  async function analisarFoto(arquivo) {
    const minha = rodada.current;
    const vivo = () => rodada.current === minha;
    try {
      setEtapa('analisando');
      setOrigem('foto');
      const grande = await prepararImagem(arquivo, 1600);
      const pequena = await reduzir(grande.canvas, 640);
      // Para a IA na nuvem vai uma versão maior (~1024 px): com 640 px ela via pouco detalhe
      // e errava mais as gramas e os itens pequenos. O modelo do celular continua com 640 px.
      const nuvem = await reduzir(grande.canvas, 1024);
      urlsFoto.current.push(grande.url, pequena.url, nuvem.url);
      if (!vivo()) return;
      setFoto(pequena.url);
      fotoBlob.current = nuvem.blob;

      const codigo = await lerCodigo(grande.canvas).catch(() => null);
      if (!vivo()) return;
      if (codigo) {
        const achou = await buscarProduto(codigo);
        if (!vivo()) return;
        // Código lido: é um produto embalado. Se a base não tem (ou falhou), o certo é
        // digitar os dados da embalagem — reconhecer pela imagem daria um chute errado.
        if (achou) setInfo({ onde: 'codigo', codigo }); // falha: buscarProduto já marcou o motivo
        else setEtapa('resultado');
        return;
      }

      // 2) IA na nuvem (caminho principal): reconhece melhor e já estima as gramas.
      const sit = await situacaoP.current;
      if (!vivo()) return;
      if (sit?.disponivel && sit.restantes > 0 && navigator.onLine !== false) {
        const ok = await analiseDetalhada({ automatica: true });
        if (!vivo() || ok) return;
      }

      // 3) Reserva: reconhecimento no próprio celular (sem internet ou sem análises sobrando).
      // Primeira vez: PERGUNTA antes de baixar ~85 MB (antes baixava sozinho, até no 4G).
      while (precisaBaixar()) {
        const escolha = await new Promise((ok) => { escolhaDownload.current = ok; setEtapa('baixar'); });
        if (!vivo() || escolha === 'cancelar') return;
        if (escolha === 'manual') { setEtapa('resultado'); setBuscando(true); return; }
        if (escolha === 'ia') {
          setEtapa('analisando');
          const ok = await analiseDetalhada({});
          if (!vivo() || ok) return;
          continue; // IA falhou de novo: pergunta outra vez
        }
        break; // 'baixar'
      }
      const [d, r] = await Promise.all([
        carregarAlimentos(),
        reconhecerFoto(pequena.blob, { onEstado: (e) => vivo() && setEtapa(e), canvas: pequena.canvas, vivo }),
      ]);
      if (!vivo()) return;
      setInfo({ onde: r.onde, ms: r.ms });
      // Prato que este aluno já corrigiu antes: usa o que ele ensinou, com as porções dele.
      const ensinado = exemploParecido(user?.id, r.vetor);
      if (ensinado) {
        const novos = ensinado.map(({ ref, gramas }) => {
          const it = itemDeRotulo(d, ref, 1);
          return it && { ...it, ativo: true, gramas, qtd: Math.max(0.5, Math.round((gramas / it.porcao.g) * 2) / 2) };
        }).filter(Boolean);
        if (novos.length) {
          palpite.current = { vetor: r.vetor, itens: novos.map((i) => ({ ref: i.ref, gramas: i.gramas })), aprendido: true };
          setInfo({ onde: r.onde, ms: r.ms, aprendido: true });
          setItens(novos);
          setSugestoes(r.alternativas.map((a) => a.id));
          setEtapa('resultado');
          vibrar(12);
          return;
        }
      }
      palpite.current = { vetor: r.vetor, itens: [], aprendido: false };
      if (!r.comida || r.itens.length === 0) {
        setSugestoes(r.alternativas.map((a) => a.id));
        setEtapa('nada');
        return;
      }
      const novos = r.itens.map((i, idx) => {
        const it = itemDeRotulo(d, i.id, i.confianca);
        if (it && idx === 0) it.ativo = true; // o mais provável sempre vem marcado
        return it;
      }).filter(Boolean);
      palpite.current.itens = novos.filter((i) => i.ativo).map((i) => ({ ref: i.ref, gramas: i.gramas }));
      setItens((atuais) => [...atuais, ...novos]);
      setSugestoes(r.alternativas.map((a) => a.id));
      setEtapa('resultado');
      vibrar(12);
    } catch (err) {
      if (!vivo()) return;
      setMsgErro(err.message || 'Não consegui analisar a foto.');
      setEtapa('erro');
    }
  }

  // Função estável: o leitor reabre a câmera sempre que esta função muda.
  const buscarRef = useRef(buscarProduto);
  buscarRef.current = buscarProduto;
  const aoLerCodigo = useCallback((c) => { setScanner(false); buscarRef.current(c); }, []);

  // A IA identifica os alimentos E estima as gramas. Alimento conhecido usa a nossa tabela
  // (TACO) com as gramas da IA; desconhecido entra com as calorias e nutrientes estimados pela IA.
  // automatica: chamada logo depois da foto (se falhar, quem chamou cai no reconhecimento do celular).
  // nota: o que o aluno explicou ("comi a panela toda"). Devolve true se a IA respondeu.
  // outra: o aluno pediu "Tentar com outra IA" → o servidor pula as que já responderam esta foto.
  async function analiseDetalhada({ automatica = false, nota: obs = '', outra = false } = {}) {
    if (detalhandoRef.current || !fotoBlob.current) return false;
    const minha = rodada.current;
    detalhandoRef.current = true;
    setDetalhando(true);
    try {
      return await analiseDetalhadaDe(minha, { automatica, obs, outra });
    } catch (err) {
      if (rodada.current === minha && !automatica) showToast('Não consegui usar a análise da IA agora.', 'ti-alert-triangle');
      return false;
    } finally {
      // Sempre destrava o botão (antes, um erro inesperado o deixava "Analisando…" para sempre).
      if (rodada.current === minha) { detalhandoRef.current = false; setDetalhando(false); }
    }
  }
  async function analiseDetalhadaDe(minha, { automatica, obs, outra }) {
    const r = await api.analiseDetalhada(fotoBlob.current, obs, outra ? iasUsadas.current : [], cancelarEnvio.current?.signal);
    if (rodada.current !== minha || r.cancelado) return false;
    if (r.error) {
      // Limite do aluno acabou: o botão mostra "esgotadas". (429 da cota da academia também.)
      if (r.status === 429) setDetalhada((x) => (x ? { ...x, restantes: 0 } : x));
      const motivo = r.status === 401 ? null : r.message || 'Análise com IA indisponível agora.';
      if (motivo) showToast(automatica ? `${motivo} Analisando no seu celular…` : motivo, 'ti-alert-triangle');
      return false;
    }
    const d = r.data;
    if (!d || !Array.isArray(d.itens)) {
      if (!automatica) showToast('A IA respondeu algo que não entendi. Tente de novo.', 'ti-alert-triangle');
      return false;
    }
    // A mesma IA respondeu de novo: não havia outra disponível agora (compara com o que já tinha).
    const jaTinha = !!d.servicoId && iasUsadas.current.includes(d.servicoId);
    const repetiu = outra && jaTinha;
    if (d.servicoId && !jaTinha) iasUsadas.current = [...iasUsadas.current, d.servicoId];
    if (typeof d.restantes === 'number') setDetalhada((x) => ({ ...(x || { disponivel: true }), restantes: d.restantes }));
    const servico = d.servico || 'A IA';
    if (!d.comida || !d.itens.length) {
      // Só uma IA disse "não é comida" e as outras falharam: incerto (não foi cobrado).
      // Na automática, deixa o celular tentar.
      if (d.incerto && automatica) return false;
      const temItens = itens.some((i) => i.ativo);
      if (outra && temItens) {
        // Não apaga um resultado bom só porque a 2ª IA não viu comida.
        showToast(repetiu
          ? `Nenhuma outra IA disponível agora. ${servico} não encontrou comida; mantive o resultado anterior.`
          : `${servico} não encontrou comida nesta foto; mantive o resultado anterior.`, 'ti-info-circle');
      } else if (automatica || outra) {
        palpite.current = null;
        setInfo({ onde: 'ia', servico: d.servico });
        setItens([]);
        setSugestoes([]);
        setEtapa('nada');
        if (outra) showToast(repetiu ? `Nenhuma outra IA disponível agora; ${servico} também não encontrou comida.` : `${servico} também não encontrou comida nesta foto.`, 'ti-info-circle');
      } else showToast('A IA não encontrou comida nesta foto.', 'ti-info-circle');
      return true;
    }
    palpite.current = null; // a IA da nuvem não usa o "aprendizado" do celular
    const base = dados || await carregarAlimentos().catch(() => null);
    if (rodada.current !== minha) return false;
    const novos = d.itens.map((i) => {
      // Panela/pote/embalagem: guarda a porção e o recipiente inteiro (o aluno escolhe).
      const ia = i.gramasTotal > i.gramas ? { porcao: i.gramas, total: i.gramasTotal } : null;
      const conhecido = i.id && base ? itemDeRotulo(base, i.id, 1) : null;
      if (conhecido) {
        return { ...conhecido, ativo: true, gramas: i.gramas, qtd: Math.max(0.5, Math.round((i.gramas / conhecido.porcao.g) * 2) / 2), confianca: null, ia };
      }
      // Fora da nossa lista: usa a unidade que a IA viu (ex.: "4 quadradinho" de 5 g).
      return {
        ...itemManual({
          nome: i.nome, kcal: i.kcal, gramas: i.gramas, unidade: i.unidade, gramasUnidade: i.gramasUnidade, quantidade: i.quantidade,
          proteina: i.proteina, carbo: i.carbo, gordura: i.gordura,
        }),
        fonte: 'estimativa da IA',
        ativo: true,
        ia,
      };
    }).filter(Boolean);
    // Guarda o que havia (com os ajustes do aluno) para poder voltar: "Desfazer" no aviso.
    const antes = { itens, info };
    const desfazer = antes.itens.length && !automatica
      ? { rotulo: 'Desfazer', onClick: () => { if (rodada.current === minha) { setItens(antes.itens); setInfo(antes.info); } } }
      : null;
    setItens(novos);
    setSugestoes([]);
    setInfo({ onde: 'ia', ms: null, aprendido: false, servico: d.servico });
    setEtapa('resultado');
    vibrar([20, 30, 20]);
    const n = d.restantes;
    const resta = typeof n !== 'number' ? '' : n === 1 ? 'Resta 1 análise com IA hoje.' : n > 1 ? `Restam ${n} análises com IA hoje.` : 'Foi a última análise com IA de hoje.';
    // Automática: só avisa quando estiver acabando (não precisa de aviso a cada foto).
    if (repetiu) showToast(`Nenhuma outra IA disponível agora; ${servico} analisou de novo. ${resta}`, 'ti-sparkles', desfazer);
    else if (outra) showToast(`Nova análise feita por ${servico}. ${resta}`, 'ti-sparkles', desfazer);
    else if (!automatica) showToast(obs ? `Refeito com a sua explicação. ${resta}` : `Análise pronta. ${resta}`, 'ti-sparkles', desfazer);
    else if (typeof n === 'number' && n <= 5) showToast(resta, 'ti-sparkles');
    return true;
  }

  function abrirCodigo() {
    if (podeEscanearAoVivo()) setScanner(true);
    else inputCodigo.current?.click();
  }

  async function codigoPorFoto(arquivo) {
    setScanner(false);
    try {
      const { canvas } = await prepararImagem(arquivo, 1280);
      const codigo = await lerCodigo(canvas);
      if (!codigo) { showToast('Não achei um código de barras na foto. Tente mais de perto.', 'ti-alert-triangle'); return; }
      await buscarProduto(codigo);
    } catch {
      showToast('Não consegui ler o código.', 'ti-alert-triangle');
    }
  }

  async function salvar() {
    const ativos = itens.filter((i) => i.ativo && i.gramas > 0);
    if (!ativos.length) return;
    setSalvando(true);
    // Foi corrigido? Compara o que o aluno salvou com o que a foto sugeriu.
    const p = origem === 'foto' ? palpite.current : null;
    const finais = ativos.filter((i) => dados?.rotuloPorId.has(i.ref)).map((i) => ({ ref: i.ref, gramas: i.gramas }));
    const assinatura = (l) => l.map((i) => `${i.ref}:${i.gramas}`).sort().join('|');
    const corrigiu = !!p && assinatura(ativos.map((i) => ({ ref: i.ref, gramas: i.gramas }))) !== assinatura(p.itens);
    const corpo = {
      data: new Date().toLocaleDateString('sv-SE'), // AAAA-MM-DD no fuso do aparelho
      tipo,
      origem,
      itens: ativos.map((i) => ({ nome: i.nome, gramas: i.gramas, fonte: i.fonte, ref: i.ref, ...nutrientes(i) })),
      ...(p ? { ia: { primeiro: p.itens[0]?.ref || '', aceito: !corrigiu, aprendido: !!p.aprendido } } : {}),
    };
    const r = demoMode ? { data: { ...corpo, id: `demo-${Date.now()}`, total: totais(ativos) } } : await api.criarRefeicao(corpo);
    setSalvando(false);
    if (r.error) { showToast(r.message || 'Não foi possível salvar.', 'ti-alert-triangle'); return; }
    if (corrigiu && p.vetor) aprender(user?.id, p.vetor, finais);
    vibrar([20, 40, 20]);
    showToast(`Refeição salva · ${totais(ativos).kcal} kcal`, 'ti-check');
    onSalvo?.(r.data);
  }

  const total = totais(itens);
  const refazer = () => { const t = nota.trim(); if (t) analiseDetalhada({ nota: t }); };
  // A IA não sabe se a pessoa comeu a panela toda ou dividiu: o aluno explica e ela refaz a conta.
  const blocoExplicar = foto && info?.onde === 'ia' && (
    <div className="ref-explicar">
      <label htmlFor="ref-nota">A foto não mostra tudo? Explique e a IA refaz a conta:</label>
      <div>
        <input id="ref-nota" maxLength={140} enterKeyHint="send" placeholder="ex.: comi a panela toda" value={nota}
          onChange={(e) => setNota(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') refazer(); }} />
        <button className="btn-outline" onClick={refazer} disabled={!nota.trim() || detalhando || (detalhada?.restantes ?? 1) <= 0}>
          <i className={`ti ${detalhando ? 'ti-loader-2 spin' : 'ti-refresh'}`} aria-hidden="true" /> Refazer
        </button>
      </div>
      {/* Resultado estranho (ou "não achei comida")? Outra IA olha a mesma foto (com a explicação, se houver). */}
      <button className="btn-outline btn-block ref-outra" onClick={() => analiseDetalhada({ outra: true, nota: nota.trim() })}
        disabled={detalhando || (detalhada?.restantes ?? 1) <= 0} aria-busy={detalhando}>
        <i className={`ti ${detalhando ? 'ti-loader-2 spin' : 'ti-arrows-shuffle'}`} aria-hidden="true" />
        {detalhando ? ' Analisando com outra IA…' : ' Resultado errado? Analisar com outra IA'}
      </button>
      {(detalhada?.restantes ?? 1) <= 0 && <small>As análises com IA de hoje acabaram. Ajuste os itens à mão ou use “O que é isso?”.</small>}
      <small>A foto é analisada por um serviço de IA externo e não fica guardada no app.</small>
      <span className="sr-only" aria-live="polite">{detalhando ? 'Analisando a foto com IA. Pode levar até um minuto.' : ''}</span>
    </div>
  );
  const resultadosBusca = dados && busca ? buscar(dados, busca) : [];
  const titulo = { preparando: 'Preparando…', analisando: 'Analisando a foto…', baixar: 'Analisar no celular?', nada: 'Não encontrei comida', erro: 'Algo deu errado' }[etapa] || 'Sua refeição';
  const iaAinda = !!detalhada?.disponivel && detalhada.restantes > 0 && navigator.onLine !== false;
  // Pula o download/preparo do celular e vai para a busca manual.
  const pularCelular = () => { rodada.current += 1; cancelarPreparo(); setEtapa('resultado'); setBuscando(true); };

  return (
    <>
      <BottomSheet open={aberto} onClose={onFechar} title={titulo} subtitle={etapa === 'resultado' && itens.length > 0 ? 'Se estiver certo, é só salvar' : null}>
        {foto && (
          <div className={`ref-foto ${etapa === 'analisando' || etapa === 'preparando' ? 'scanning' : ''}`}>
            <img src={foto} alt="Foto da refeição" />
            {info && etapa === 'resultado' && (
              <span className="ref-onde"><i className={`ti ${info.onde === 'codigo' ? 'ti-barcode' : info.onde === 'ia' ? 'ti-sparkles' : info.onde === 'celular' ? 'ti-device-mobile' : 'ti-server'}`} />
                {info.aprendido ? 'Reconhecido pelas suas correções' : info.onde === 'codigo' ? `Código ${info.codigo} lido${info.naoAchou ? (info.indisponivel ? ' · base indisponível' : ' · produto não encontrado') : ''}` : info.onde === 'ia' ? `Analisado com IA${info.servico ? ` · ${info.servico}` : ''} (porções estimadas)` : info.onde === 'celular' ? 'Analisado no seu celular' : 'Analisado no servidor da academia'}{info.ms ? ` · ${(info.ms / 1000).toFixed(1).replace('.', ',')} s` : ''}
              </span>
            )}
          </div>
        )}

        {/* Análise detalhada: só aparece com a função ativada na academia e com foto de prato. */}
        {foto && detalhada?.disponivel && (etapa === 'resultado' || etapa === 'nada') && info?.onde !== 'codigo' && info?.onde !== 'ia' && (
          <div className="ref-detalhada">
            <button className="btn-outline btn-block" onClick={() => analiseDetalhada()} disabled={detalhando || detalhada.restantes <= 0}>
              <i className={`ti ${detalhando ? 'ti-loader-2 spin' : 'ti-sparkles'}`} aria-hidden="true" />
              {detalhando ? ' Analisando com IA…' : detalhada.restantes > 0 ? ` Analisar com IA (estima as gramas) · ${detalhada.restantes} hoje` : ' Análises com IA de hoje esgotadas'}
            </button>
            <small>A foto é enviada a um serviço de IA externo para esta análise e não fica guardada no app.</small>
          </div>
        )}

        {etapa === 'baixar' && (
          <div className="ref-preparo">
            <p>
              <strong>A IA não conseguiu analisar agora.</strong> Para analisar no próprio celular, o app precisa baixar o
              reconhecimento de alimentos (~85 MB) uma única vez. Depois funciona até sem internet.
            </p>
            {conexaoEconomica() && <p><i className="ti ti-antenna-bars-3" aria-hidden="true" /> Parece que você está nos dados móveis: prefira esperar o Wi-Fi.</p>}
            <button className="btn-primary btn-block" onClick={() => responderDownload('baixar')}><i className="ti ti-download" aria-hidden="true" /> Baixar agora (~85 MB)</button>
            {iaAinda && <button className="btn-outline btn-block" onClick={() => responderDownload('ia')}><i className="ti ti-sparkles" aria-hidden="true" /> Tentar a IA de novo</button>}
            <button className="btn-outline btn-block" onClick={() => responderDownload('manual')}><i className="ti ti-search" aria-hidden="true" /> Adicionar manualmente</button>
          </div>
        )}

        {etapa === 'preparando' && (
          <div className="ref-preparo">
            {progresso?.pct >= 99 ? (
              <>
                {/* Modelo baixado; falta o motor (~27 MB, sem medida de progresso). */}
                <div className="ref-barra indeterminada"><span /></div>
                <p><strong>Quase lá:</strong> preparando o motor do reconhecimento. Só na primeira vez; na internet lenta pode levar um minuto.</p>
              </>
            ) : (
              <>
                <div className="ref-barra"><span style={{ width: `${progresso?.pct || 2}%` }} /></div>
                <p><strong>Só na primeira vez:</strong> baixando o reconhecimento de alimentos{progresso?.mb ? ` (${progresso.mb} MB)` : ''}. Depois funciona até sem internet. Prefira o Wi-Fi.</p>
              </>
            )}
            <button className="btn-outline btn-block" onClick={pularCelular}><i className="ti ti-player-skip-forward" aria-hidden="true" /> Pular e adicionar manualmente</button>
          </div>
        )}

        {etapa === 'nada' && (
          <div className="ref-vazio">
            <Emoji nome="camera" tamanho={56} />
            {/* Só o reconhecimento do celular aprende com a correção; a IA da nuvem não. */}
            <p>{info?.onde === 'ia'
              ? 'A IA não encontrou comida nesta foto. Me diga o que é, ou peça para outra IA olhar.'
              : 'Não reconheci este prato. Me diga o que é, e da próxima vez eu já sei.'}</p>
            <button className="btn-primary btn-block" onClick={() => { setEtapa('resultado'); setBuscando(true); }}><i className="ti ti-search" /> O que é isso?</button>
          </div>
        )}
        {etapa === 'nada' && blocoExplicar}

        {etapa === 'erro' && (
          <div className="ref-vazio">
            <p>{msgErro}</p>
            {foto && iaAinda && (
              <button className="btn-outline btn-block" onClick={() => analiseDetalhada({})} disabled={detalhando}>
                <i className={`ti ${detalhando ? 'ti-loader-2 spin' : 'ti-sparkles'}`} aria-hidden="true" />{detalhando ? ' Analisando com IA…' : ' Tentar com IA'}
              </button>
            )}
            <button className="btn-primary btn-block" onClick={() => { setEtapa('resultado'); setBuscando(true); }}><i className="ti ti-search" /> Adicionar manualmente</button>
          </div>
        )}

        {etapa === 'resultado' && (
          <>
            {itens.length > 0 && (
              <ul className="ref-lista">
                {itens.map((it) => (
                  <LinhaItem
                    key={it.chave}
                    item={it}
                    onChange={(novo) => setItens((l) => l.map((x) => (x.chave === it.chave ? novo : x)))}
                    onRemover={() => setItens((l) => l.filter((x) => x.chave !== it.chave))}
                  />
                ))}
              </ul>
            )}

            {blocoExplicar}

            {itens.some((i) => i.embalado && i.ativo) && (
              <button className="ref-dica" onClick={abrirCodigo}>
                <i className="ti ti-barcode" /> Produto embalado? Leia o código de barras para o valor exato da embalagem.
              </button>
            )}

            {dados && sugestoes.length > 0 && (
              <div className="ref-sugestoes">
                <span>Também pode ter:</span>
                <div>
                  {sugestoes.slice(0, 6).map((id) => {
                    const r = dados.rotuloPorId.get(id);
                    return r ? <button key={id} className="chip" onClick={() => { vibrar(6); adicionar(itemDeRotulo(dados, id)); }}><Emoji nome={emojiDoAlimento(id)} tamanho={20} /> {r.nome}</button> : null;
                  })}
                </div>
              </div>
            )}

            {manual && (
              <div className="ref-manual">
                <p>{msgErro || 'Produto não encontrado.'} Digite os dados da tabela nutricional da embalagem:</p>
                <input placeholder="Nome do produto" value={manual.nome} onChange={(e) => setManual({ ...manual, nome: e.target.value })} />
                <div className="ref-manual-linha">
                  <label><input type="number" inputMode="decimal" placeholder="kcal" value={manual.kcal} onChange={(e) => setManual({ ...manual, kcal: e.target.value })} /> kcal em</label>
                  <label><input type="number" inputMode="decimal" value={manual.gramas} onChange={(e) => setManual({ ...manual, gramas: e.target.value })} /> g</label>
                </div>
                {/* A tabela da embalagem costuma dizer "Porção 25 g (1 tablete)": com isso o aluno conta em tabletes. */}
                <label className="ref-manual-unidade">
                  essa quantidade é 1
                  <input list="unidades-comuns" placeholder="tablete, fatia, biscoito… (opcional)" value={manual.unidade || ''} onChange={(e) => setManual({ ...manual, unidade: e.target.value })} />
                  <datalist id="unidades-comuns">{UNIDADES_COMUNS.map((u) => <option key={u} value={u} />)}</datalist>
                </label>
                <button className="btn-outline btn-block" disabled={!manual.kcal} onClick={() => {
                  adicionar(itemManual(manual));
                  // Tem código de barras e nome? Guarda para a academia toda: o próximo aluno
                  // que escanear este produto já encontra. (Falhar aqui não atrapalha a refeição.)
                  if (manual.codigo && manual.nome.trim().length >= 2) {
                    api.salvarProduto(manual.codigo, { nome: manual.nome, kcal: Number(manual.kcal), gramas: Number(manual.gramas) || 100, unidade: manual.unidade || '' })
                      .then((r) => { if (!r.error) showToast('Produto guardado! O próximo aluno que escanear já encontra.', 'ti-barcode'); })
                      .catch(() => {});
                  }
                  setManual(null); setMsgErro('');
                }}>Adicionar</button>
                {manual.codigo && (
                  <button className="btn-outline btn-block" onClick={() => { const c = manual.codigo; setManual(null); setMsgErro(''); buscarProduto(c).then((ok) => ok && setInfo((i) => (i ? { ...i, naoAchou: false, indisponivel: false } : i))); }}>
                    <i className="ti ti-refresh" /> Tentar buscar o código de novo
                  </button>
                )}
              </div>
            )}

            {buscando ? (
              <div className="ref-busca">
                <div className="ref-busca-campo">
                  <i className="ti ti-search" />
                  <input autoFocus placeholder="Buscar alimento (ex.: arroz, banana, frango)" value={busca} onChange={(e) => setBusca(e.target.value)} />
                  <button onClick={() => { setBuscando(false); setBusca(''); }} aria-label="Fechar busca"><i className="ti ti-x" /></button>
                </div>
                {resultadosBusca.length > 0 && (
                  <ul className="ref-resultados">
                    {resultadosBusca.map((r) => (
                      <li key={`${r.tipo}-${r.id}`}>
                        <button onClick={() => {
                          vibrar(6);
                          adicionar(r.tipo === 'rotulo' ? itemDeRotulo(dados, r.id) : itemDeTaco(dados.tacoPorId.get(r.id)));
                          setBusca('');
                        }}>
                          <Emoji nome={emojiDoAlimento(r.tipo === 'rotulo' ? r.id : null, r.nome)} tamanho={28} />
                          <span><strong>{r.nome}</strong><small>{r.sub}</small></span>
                          <i className="ti ti-plus" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {busca.length >= 2 && resultadosBusca.length === 0 && <p className="ref-nada">Nada encontrado para "{busca}".</p>}
              </div>
            ) : (
              <div className="ref-acoes">
                <button className="btn-outline" onClick={() => setBuscando(true)}><i className="ti ti-search" /> Adicionar alimento</button>
                <button className="btn-outline" onClick={abrirCodigo}><i className="ti ti-barcode" /> Código de barras</button>
              </div>
            )}

            {itens.length > 0 && (
              <div className="ref-rodape">
                <div className="segmented-ios" role="tablist" aria-label="Refeição">
                  {TIPOS.slice(0, 4).map(([k, l]) => (
                    <button key={k} role="tab" aria-selected={tipo === k} className={tipo === k ? 'active' : ''} onClick={() => setTipo(k)}>{l}</button>
                  ))}
                </div>
                <div className="ref-total">
                  <div>
                    <strong>≈ {total.kcal} kcal</strong>
                    <span>P {total.proteina} g · C {total.carbo} g · G {total.gordura} g</span>
                  </div>
                  <button className="btn-primary" onClick={salvar} disabled={salvando || total.kcal === 0}>
                    {salvando ? <i className="ti ti-loader-2 spin" /> : 'Salvar'}
                  </button>
                </div>
                <p className="ref-aviso">Valores aproximados, com porção média. Toque em um alimento só se quiser ajustar.</p>
              </div>
            )}
          </>
        )}
      </BottomSheet>

      <input ref={inputCodigo} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) codigoPorFoto(f); }} />
      {scanner && (
        <ScannerCodigo
          onCodigo={aoLerCodigo}
          onFoto={() => { setScanner(false); inputCodigo.current?.click(); }}
          onFechar={() => setScanner(false)}
        />
      )}
    </>
  );
}
