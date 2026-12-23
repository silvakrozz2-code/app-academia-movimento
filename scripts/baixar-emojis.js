// =============================================
//  Baixa os emojis em SVG usados no app (Fluent Emoji — Microsoft, licença MIT)
//  https://github.com/microsoft/fluentui-emoji
//  Uso: node scripts/baixar-emojis.js   → salva em client/public/emoji/<nome>.svg
//  Os arquivos baixados VÃO para o git (são pequenos) — rode só para adicionar novos.
// =============================================

const fs = require('fs');
const path = require('path');

const BASE = 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets';
const DESTINO = path.join(__dirname, '..', 'client', 'public', 'emoji');

// nome no app → pasta do Fluent (pessoas usam a variante "Default")
const EMOJIS = {
  // Alimentos
  arroz: 'Cooked rice', frango: 'Poultry leg', carne: 'Cut of meat', ovo: 'Egg', 'ovo-frito': 'Cooking',
  peixe: 'Fish', camarao: 'Shrimp', salada: 'Green salad', brocolis: 'Broccoli', cenoura: 'Carrot',
  tomate: 'Tomato', folhas: 'Leafy green', pepino: 'Cucumber', milho: 'Ear of corn', batata: 'Potato',
  'batata-doce': 'Roasted sweet potato', batata_frita: 'French fries', feijao: 'Pot of food', tigela: 'Bowl with spoon',
  macarrao: 'Spaghetti', curry: 'Curry rice', pao: 'Bread', baguete: 'Baguette bread', sanduiche: 'Sandwich',
  hamburguer: 'Hamburger', pizza: 'Pizza', pastel: 'Dumpling', panqueca: 'Pancakes', queijo: 'Cheese wedge',
  banana: 'Banana', maca: 'Red apple', laranja: 'Tangerine', manga: 'Mango', abacaxi: 'Pineapple',
  melancia: 'Watermelon', melao: 'Melon', uva: 'Grapes', morango: 'Strawberry', abacate: 'Avocado', kiwi: 'Kiwi fruit',
  coco: 'Coconut', amendoim: 'Peanuts', chocolate: 'Chocolate bar', biscoito: 'Cookie', bolo: 'Shortcake',
  sorvete: 'Soft ice cream', pudim: 'Custard', doce: 'Candy', refrigerante: 'Cup with straw', cerveja: 'Beer mug',
  cafe: 'Hot beverage', leite: 'Glass of milk', suco: 'Beverage box', agua: 'Droplet', linguica: 'Bacon',
  // Treino
  corrida: 'Person running', caminhada: 'Person walking', bike: 'Person biking', musculacao: 'Person lifting weights',
  yoga: 'Person in lotus position', fogo: 'Fire',
  // Momentos e metas
  trofeu: 'Trophy', alvo: 'Bullseye', biceps: 'Flexed biceps', camera: 'Camera with flash', festa: 'Party popper',
  brilho: 'Sparkles', prancheta: 'Clipboard', cronometro: 'Stopwatch', coracao: 'Red heart', raio: 'High voltage',
  balanca: 'Balance scale', sino: 'Bell', medalha: 'Sports medal', codigo: 'Receipt',
};

const PESSOAS = new Set(['Person running', 'Person walking', 'Person biking', 'Person lifting weights', 'Person in lotus position', 'Flexed biceps']);

const arquivo = (pasta) => pasta.toLowerCase().replace(/ /g, '_');
const url = (pasta) => (PESSOAS.has(pasta)
  ? `${BASE}/${encodeURIComponent(pasta)}/Default/Color/${arquivo(pasta)}_color_default.svg`
  : `${BASE}/${encodeURIComponent(pasta)}/Color/${arquivo(pasta)}_color.svg`);

(async () => {
  fs.mkdirSync(DESTINO, { recursive: true });
  const falhas = [];
  for (const [nome, pasta] of Object.entries(EMOJIS)) {
    const dest = path.join(DESTINO, `${nome}.svg`);
    if (fs.existsSync(dest)) continue;
    const r = await fetch(url(pasta));
    const txt = r.ok ? await r.text() : '';
    if (!r.ok || !txt.includes('<svg')) { falhas.push(`${nome} (${pasta}) HTTP ${r.status}`); continue; }
    fs.writeFileSync(dest, txt);
  }
  fs.writeFileSync(path.join(DESTINO, 'LICENCA.txt'), 'Emojis: Fluent Emoji © Microsoft Corporation — licença MIT.\nhttps://github.com/microsoft/fluentui-emoji/blob/main/LICENSE\n');
  console.log(`${Object.keys(EMOJIS).length - falhas.length} emojis em client/public/emoji/`);
  if (falhas.length) console.log('Falharam:\n  ' + falhas.join('\n  '));
})();
