import React from 'react';

// Emoji em SVG (Fluent Emoji — Microsoft, licença MIT), servido de /emoji/<nome>.svg.
// Decorativo por padrão (alt vazio); passe `rotulo` quando o emoji carregar significado sozinho.
export default function Emoji({ nome, tamanho = 28, rotulo = '', className = '' }) {
  if (!nome) return null;
  return (
    <img
      className={`emoji ${className}`}
      src={`/emoji/${nome}.svg`}
      width={tamanho}
      height={tamanho}
      alt={rotulo}
      aria-hidden={rotulo ? undefined : true}
      loading="lazy"
      decoding="async"
      draggable="false"
    />
  );
}

// ─── Mapas de emoji ─────────────────────────────
const POR_ROTULO = {
  'arroz-branco': 'arroz', 'arroz-integral': 'arroz', 'baiao-de-dois': 'arroz', cuscuz: 'milho', polenta: 'milho',
  'feijao-carioca': 'feijao', 'feijao-preto': 'feijao', feijoada: 'feijao', 'feijao-tropeiro': 'feijao', lentilha: 'feijao',
  farofa: 'tigela', macarrao: 'macarrao', lasanha: 'macarrao', nhoque: 'macarrao', yakisoba: 'macarrao',
  'pure-batata': 'batata', 'batata-frita': 'batata_frita', 'batata-doce': 'batata-doce', mandioca: 'batata', 'mandioca-frita': 'batata_frita', tapioca: 'panqueca',
  'frango-grelhado': 'frango', 'frango-assado': 'frango', 'frango-empanado': 'frango', 'estrogonofe-frango': 'curry', 'estrogonofe-carne': 'curry',
  bife: 'carne', picanha: 'carne', 'carne-moida': 'carne', 'carne-panela': 'carne', 'bife-milanesa': 'carne', almondega: 'carne',
  hamburguer: 'hamburguer', linguica: 'linguica', porco: 'carne', peixe: 'peixe', 'peixe-frito': 'peixe', salmao: 'peixe', atum: 'peixe', camarao: 'camarao',
  'ovo-cozido': 'ovo', 'ovo-frito': 'ovo-frito', omelete: 'ovo-frito', tofu: 'queijo',
  'salada-folhas': 'salada', tomate: 'tomate', pepino: 'pepino', cenoura: 'cenoura', brocolis: 'brocolis', 'couve-flor': 'brocolis', couve: 'folhas',
  abobrinha: 'pepino', abobora: 'batata-doce', beterraba: 'tomate', chuchu: 'pepino', 'legumes-vapor': 'salada', 'salada-maionese': 'salada', milho: 'milho', ervilha: 'folhas',
  banana: 'banana', maca: 'maca', laranja: 'laranja', tangerina: 'laranja', mamao: 'manga', manga: 'manga', abacaxi: 'abacaxi', melancia: 'melancia', melao: 'melao',
  uva: 'uva', morango: 'morango', abacate: 'abacate', kiwi: 'kiwi', goiaba: 'maca', acai: 'tigela',
  'pao-frances': 'baguete', 'pao-forma': 'pao', 'pao-de-queijo': 'pao', coxinha: 'pastel', pastel: 'pastel', quibe: 'pastel', empada: 'pastel',
  pizza: 'pizza', sanduiche: 'sanduiche', queijo: 'queijo', presunto: 'linguica', iogurte: 'tigela', leite: 'leite', cafe: 'cafe', cereal: 'tigela', aveia: 'tigela', panqueca: 'panqueca',
  chocolate: 'chocolate', kitkat: 'chocolate', bolo: 'bolo', 'biscoito-recheado': 'biscoito', brigadeiro: 'doce', sorvete: 'sorvete', pudim: 'pudim', pacoca: 'amendoim',
  'refrigerante-cola': 'refrigerante', 'refrigerante-guarana': 'refrigerante', 'suco-laranja': 'suco', cerveja: 'cerveja', 'agua-coco': 'coco',
  whey: 'biceps', 'barra-proteina': 'chocolate', amendoim: 'amendoim',
  sopa: 'tigela', wrap: 'sanduiche', 'frutos-do-mar': 'camarao', 'suco-fruta': 'suco',
};

// Para itens da TACO / código de barras: adivinha pelo nome.
const POR_PALAVRA = [
  [/arroz/, 'arroz'], [/feij|lentilha|grão/, 'feijao'], [/frango|galinha|peru/, 'frango'], [/carne|bife|bovin|picanha|costela|porco|lombo/, 'carne'],
  [/peixe|pescada|merluza|salm|atum|sardinha|til[aá]pia|bacalhau/, 'peixe'], [/camar/, 'camarao'], [/ovo|omelete/, 'ovo'],
  [/banana/, 'banana'], [/ma[cç][aã]/, 'maca'], [/laranja|tangerina|mexerica/, 'laranja'], [/manga|mam[aã]o/, 'manga'], [/uva/, 'uva'], [/morango/, 'morango'],
  [/abacaxi/, 'abacaxi'], [/melancia/, 'melancia'], [/mel[aã]o/, 'melao'], [/abacate/, 'abacate'], [/coco/, 'coco'],
  [/p[aã]o|torrada|biscoito salgado/, 'pao'], [/pizza/, 'pizza'], [/macarr|lasanha|massa/, 'macarrao'], [/batata/, 'batata'],
  // Chocolate antes de leite: "Chocolate ao leite" é chocolate, não copo de leite.
  [/chocolate|wafer|bombom/, 'chocolate'], [/queijo|requeij|manteiga(?! de amendoim)|margarina/, 'queijo'], [/leite|iogurte/, 'leite'], [/caf[eé]/, 'cafe'], [/bolo/, 'bolo'],
  [/biscoito|cookie|bolacha/, 'biscoito'], [/sorvete/, 'sorvete'], [/refrigerante|cola|guaran/, 'refrigerante'], [/cerveja/, 'cerveja'], [/suco/, 'suco'],
  [/whey|prote[ií]na/, 'biceps'], [/alface|couve|r[uú]cula|agri[aã]o|espinafre/, 'folhas'], [/tomate/, 'tomate'], [/cenoura/, 'cenoura'], [/br[oó]colis/, 'brocolis'],
  [/milho|cuscuz|pipoca/, 'milho'], [/amendoim|castanha|am[eê]ndoa|noz/, 'amendoim'], [/doce|bala|a[cç][uú]car|mel /, 'doce'],
];

export function emojiDoAlimento(ref, nome = '') {
  if (ref && POR_ROTULO[ref]) return POR_ROTULO[ref];
  const n = nome.toLowerCase();
  const achado = POR_PALAVRA.find(([re]) => re.test(n));
  return achado ? achado[1] : 'salada';
}

export const EMOJI_REFEICAO = { cafe: 'cafe', almoco: 'arroz', lanche: 'sanduiche', jantar: 'macarrao', outro: 'tigela' };

// Ícones de metas (dados vêm do banco com nomes do Tabler) → emoji
export const EMOJI_META = { 'ti-barbell': 'musculacao', 'ti-flame': 'fogo', 'ti-clock': 'cronometro', 'ti-weight': 'balanca', 'ti-target': 'alvo' };
