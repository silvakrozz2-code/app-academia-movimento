// =============================================
//  CATÁLOGO DE ALIMENTOS RECONHECÍVEIS POR FOTO
// =============================================
// Cada rótulo liga:
//   - en:    nomes em inglês que o modelo CLIP compara com a foto (zero-shot — sem treino);
//   - taco:  id do alimento na TACO (NEPA/UNICAMP) → calorias e macros por 100 g;
//   - porcao: medida caseira sugerida e quantos gramas ela tem (valor médio, o usuário ajusta).
//
// Porções: médias de referência de medidas caseiras brasileiras (IBGE/POF e manuais de
// quantificação alimentar). São SUGESTÕES — a tela sempre deixa o usuário corrigir.
//
// embalado: true → produto industrializado; a tela sugere ler o código de barras
// para pegar o valor exato da embalagem (Open Food Facts).
//
// Para adicionar um alimento: copie uma linha, troque os nomes e o id da TACO
// (lista em data/taco/food.csv) e rode `npm run nutricao:build`.
// =============================================

const P = (medida, g) => ({ medida, g });

module.exports = [
  // ─── Arroz, feijão e acompanhamentos ───
  { id: 'arroz-branco', nome: 'Arroz branco', en: ['a Brazilian lunch plate with white rice and beans', 'white rice', 'cooked white rice', 'a scoop of plain white rice on a plate'], taco: 3, porcao: P('colher de servir', 45), grupo: 'arroz' },
  { id: 'arroz-integral', nome: 'Arroz integral', en: ['brown whole grain rice'], taco: 1, porcao: P('colher de servir', 45), grupo: 'arroz' },
  { id: 'feijao-carioca', nome: 'Feijão carioca', en: ['a Brazilian lunch plate with rice and brown beans', 'brown beans stew', 'pinto beans', 'cooked brown beans in broth'], taco: 561, porcao: P('concha média', 86), grupo: 'feijao' },
  { id: 'feijao-preto', nome: 'Feijão preto', en: ['black beans', 'cooked black beans in broth'], taco: 567, porcao: P('concha média', 86), grupo: 'feijao' },
  { id: 'feijoada', nome: 'Feijoada', en: ['a bowl of dark feijoada with pieces of meat', 'feijoada', 'black bean stew with pork'], taco: 540, porcao: P('concha média', 150), grupo: 'feijao' },
  { id: 'feijao-tropeiro', nome: 'Feijão tropeiro', en: ['feijao tropeiro', 'beans mixed with cassava flour and bacon'], taco: 539, porcao: P('colher de servir', 60), grupo: 'feijao' },
  { id: 'baiao-de-dois', nome: 'Baião de dois', en: ['baiao de dois', 'rice and beans cooked together with cheese'], taco: 527, porcao: P('colher de servir', 60), grupo: 'base' },
  { id: 'lentilha', nome: 'Lentilha', en: ['lentils', 'cooked lentils'], taco: 577, porcao: P('concha média', 86), grupo: 'feijao' },
  { id: 'farofa', nome: 'Farofa', en: ['a bowl of toasted manioc flour', 'farofa', 'golden toasted cassava flour crumbs', 'yellow crumbly cassava flour side dish'], taco: 131, porcao: P('colher de sopa', 16), grupo: 'acomp' },
  { id: 'macarrao', nome: 'Macarrão com molho', en: ['spaghetti with tomato sauce', 'pasta with meat sauce', 'spaghetti bolognese'], taco: 542, porcao: P('pegador', 110), grupo: 'base' },
  { id: 'lasanha', nome: 'Lasanha', en: ['lasagna'], taco: 37, porcao: P('pedaço médio', 150), grupo: 'prato' },
  { id: 'nhoque', nome: 'Nhoque', en: ['gnocchi'], taco: 136, porcao: P('prato raso', 200), grupo: 'base' },
  { id: 'yakisoba', nome: 'Yakisoba', en: ['yakisoba', 'stir fried noodles with vegetables'], taco: 556, porcao: P('prato raso', 250), grupo: 'prato' },
  // Sopa / caldo: a TACO não tem sopa pronta (só caldo em tablete). Valor manual = média de
  // sopas caseiras brasileiras (legumes com carne, canja, caldo verde, creme de abóbora):
  // ~60 kcal por 100 g. Prato fundo ≈ 2 conchas ≈ 250 g.
  { id: 'sopa', nome: 'Sopa / caldo', en: ['a bowl of soup', 'a bowl of vegetable soup', 'chicken soup with vegetables in a bowl', 'a bowl of creamy soup', 'a bowl of hot broth'], taco: null, porcao: P('prato fundo (2 conchas)', 250), grupo: 'prato', manual: { kcal: 60, proteina: 3.5, carbo: 7, gordura: 2 } },
  { id: 'cuscuz', nome: 'Cuscuz de milho', en: ['couscous', 'corn couscous', 'cuscuz nordestino'], taco: 533, porcao: P('fatia média', 100), grupo: 'base' },
  { id: 'polenta', nome: 'Polenta', en: ['polenta'], taco: 62, porcao: P('pedaço médio', 100), grupo: 'base' },
  { id: 'pure-batata', nome: 'Purê / batata cozida', en: ['mashed potatoes', 'boiled potatoes'], taco: 91, porcao: P('colher de servir', 70), grupo: 'base' },
  { id: 'batata-frita', nome: 'Batata frita', en: ['french fries', 'fried potatoes'], taco: 93, porcao: P('porção pequena', 100), grupo: 'acomp' },
  { id: 'batata-doce', nome: 'Batata-doce', en: ['sweet potato', 'boiled sweet potato'], taco: 88, porcao: P('unidade média', 130), grupo: 'base' },
  { id: 'mandioca', nome: 'Mandioca cozida', en: ['boiled cassava', 'yuca'], taco: 129, porcao: P('pedaço médio', 100), grupo: 'base' },
  { id: 'mandioca-frita', nome: 'Mandioca frita', en: ['fried cassava', 'cassava fries'], taco: 132, porcao: P('porção pequena', 100), grupo: 'acomp' },
  { id: 'tapioca', nome: 'Tapioca', en: ['tapioca crepe', 'brazilian tapioca'], taco: 551, porcao: P('unidade', 70), grupo: 'base' },

  // ─── Carnes, aves, peixes e ovos ───
  { id: 'frango-grelhado', nome: 'Frango grelhado', en: ['grilled chicken breast with grill marks', 'grilled chicken breast', 'grilled chicken fillet'], taco: 410, porcao: P('filé médio', 100), grupo: 'proteina' },
  { id: 'frango-assado', nome: 'Frango assado (coxa/sobrecoxa)', en: ['roast chicken', 'roasted chicken thigh', 'chicken drumstick'], taco: 396, porcao: P('coxa', 90), grupo: 'proteina' },
  { id: 'frango-empanado', nome: 'Frango empanado', en: ['breaded chicken', 'chicken milanese', 'fried chicken'], taco: 401, porcao: P('filé médio', 100), grupo: 'proteina' },
  { id: 'estrogonofe-frango', nome: 'Estrogonofe de frango', en: ['chicken stroganoff'], taco: 538, porcao: P('concha média', 120), grupo: 'prato' },
  { id: 'estrogonofe-carne', nome: 'Estrogonofe de carne', en: ['beef stroganoff'], taco: 537, porcao: P('concha média', 120), grupo: 'prato' },
  { id: 'bife', nome: 'Bife grelhado', en: ['grilled beef steak', 'beef steak', 'a piece of grilled beef'], taco: 346, porcao: P('bife médio', 100), grupo: 'proteina' },
  { id: 'picanha', nome: 'Picanha / churrasco', en: ['slices of grilled picanha beef with a fat cap', 'Brazilian barbecue beef on a skewer', 'picanha', 'barbecue beef', 'grilled sirloin cap with fat'], taco: 381, porcao: P('fatia média', 100), grupo: 'proteina' },
  { id: 'carne-moida', nome: 'Carne moída', en: ['ground beef', 'minced meat'], taco: 326, porcao: P('colher de servir', 60), grupo: 'proteina' },
  { id: 'carne-panela', nome: 'Carne de panela', en: ['beef pot roast', 'braised beef', 'beef stew', 'chunks of cooked beef'], taco: 371, porcao: P('pedaço médio', 100), grupo: 'proteina' },
  { id: 'bife-milanesa', nome: 'Bife à milanesa', en: ['breaded beef steak', 'beef milanese'], taco: 340, porcao: P('bife médio', 100), grupo: 'proteina' },
  { id: 'almondega', nome: 'Almôndegas', en: ['meatballs'], taco: 331, porcao: P('unidade', 30), grupo: 'proteina' },
  { id: 'hamburguer', nome: 'Hambúrguer (carne)', en: ['hamburger patty', 'beef burger patty'], taco: 417, porcao: P('unidade', 90), grupo: 'proteina' },
  { id: 'linguica', nome: 'Linguiça', en: ['grilled sausage', 'pork sausage'], taco: 423, porcao: P('gomo', 60), grupo: 'proteina' },
  { id: 'porco', nome: 'Carne de porco', en: ['pork chop', 'roast pork loin'], taco: 429, porcao: P('bisteca', 100), grupo: 'proteina' },
  { id: 'peixe', nome: 'Peixe grelhado', en: ['grilled fish fillet', 'white fish fillet'], taco: 276, porcao: P('filé médio', 120), grupo: 'proteina' },
  { id: 'peixe-frito', nome: 'Peixe frito', en: ['fried fish', 'breaded fried fish'], taco: 306, porcao: P('filé médio', 120), grupo: 'proteina' },
  { id: 'salmao', nome: 'Salmão', en: ['salmon fillet', 'grilled salmon'], taco: 317, porcao: P('posta média', 120), grupo: 'proteina' },
  { id: 'atum', nome: 'Atum', en: ['canned tuna', 'tuna'], taco: 277, porcao: P('colher de sopa', 25), grupo: 'proteina' },
  // Frutos do mar (mexilhão, lula, polvo, mistura). A TACO só tem caranguejo cozido (83 kcal),
  // magro demais para a mistura. Valor manual = média de mexilhão, lula e polvo cozidos
  // (tabelas USDA): ~130 kcal, 21 g de proteína por 100 g. Camarão continua separado.
  { id: 'frutos-do-mar', nome: 'Frutos do mar (mexilhão, lula, polvo)', en: ['a plate of cooked mussels', 'fried squid rings calamari', 'grilled octopus', 'a plate of mixed seafood'], taco: null, porcao: P('porção média', 100), grupo: 'proteina', manual: { kcal: 130, proteina: 21, carbo: 4, gordura: 3 } },
  { id: 'camarao', nome: 'Camarão', en: ['shrimp', 'cooked prawns'], taco: 284, porcao: P('colher de servir', 60), grupo: 'proteina' },
  { id: 'ovo-cozido', nome: 'Ovo cozido', en: ['boiled egg', 'hard boiled egg'], taco: 488, porcao: P('unidade', 50), grupo: 'proteina' },
  { id: 'ovo-frito', nome: 'Ovo frito', en: ['fried egg with a runny yellow yolk', 'sunny side up egg', 'fried egg', 'sunny side up egg'], taco: 490, porcao: P('unidade', 50), grupo: 'proteina' },
  { id: 'omelete', nome: 'Omelete / ovos mexidos', en: ['omelette', 'scrambled eggs'], taco: 484, porcao: P('unidade (2 ovos)', 110), grupo: 'proteina' },
  { id: 'tofu', nome: 'Tofu', en: ['tofu'], taco: 584, porcao: P('fatia', 60), grupo: 'proteina' },

  // ─── Verduras e legumes ───
  { id: 'salada-folhas', nome: 'Salada de folhas', en: ['green salad', 'lettuce salad', 'leafy greens'], taco: 78, porcao: P('prato de sobremesa', 40), grupo: 'salada' },
  { id: 'tomate', nome: 'Tomate', en: ['sliced tomatoes', 'tomato salad'], taco: 157, porcao: P('unidade média', 80), grupo: 'salada' },
  { id: 'pepino', nome: 'Pepino', en: ['sliced cucumber'], taco: 142, porcao: P('porção', 50), grupo: 'salada' },
  { id: 'cenoura', nome: 'Cenoura', en: ['carrots', 'grated carrot'], taco: 109, porcao: P('colher de servir', 40), grupo: 'salada' },
  { id: 'brocolis', nome: 'Brócolis', en: ['broccoli'], taco: 100, porcao: P('ramo médio', 60), grupo: 'salada' },
  { id: 'couve-flor', nome: 'Couve-flor', en: ['cauliflower'], taco: 118, porcao: P('ramo médio', 60), grupo: 'salada' },
  { id: 'couve', nome: 'Couve refogada', en: ['sauteed collard greens', 'kale'], taco: 116, porcao: P('colher de servir', 40), grupo: 'salada' },
  { id: 'abobrinha', nome: 'Abobrinha', en: ['zucchini'], taco: 72, porcao: P('colher de servir', 60), grupo: 'salada' },
  { id: 'abobora', nome: 'Abóbora', en: ['pumpkin', 'cooked squash'], taco: 64, porcao: P('pedaço médio', 80), grupo: 'salada' },
  { id: 'beterraba', nome: 'Beterraba', en: ['beets', 'beetroot salad'], taco: 97, porcao: P('colher de servir', 40), grupo: 'salada' },
  { id: 'chuchu', nome: 'Chuchu', en: ['chayote'], taco: 112, porcao: P('colher de servir', 50), grupo: 'salada' },
  { id: 'legumes-vapor', nome: 'Legumes no vapor', en: ['steamed vegetables', 'mixed vegetables'], taco: 546, porcao: P('colher de servir', 70), grupo: 'salada' },
  { id: 'salada-maionese', nome: 'Salada de maionese', en: ['potato salad with mayonnaise'], taco: 545, porcao: P('colher de servir', 80), grupo: 'acomp' },
  { id: 'milho', nome: 'Milho verde', en: ['sweet corn kernels'], taco: 45, porcao: P('colher de sopa', 24), grupo: 'acomp' },
  { id: 'ervilha', nome: 'Ervilha', en: ['green peas'], taco: 560, porcao: P('colher de sopa', 20), grupo: 'acomp' },

  // ─── Frutas ───
  { id: 'banana', nome: 'Banana', en: ['banana', 'bananas'], taco: 182, porcao: P('unidade média', 70), grupo: 'fruta' },
  { id: 'maca', nome: 'Maçã', en: ['a whole red apple fruit', 'apple', 'red apple'], taco: 222, porcao: P('unidade média', 130), grupo: 'fruta' },
  { id: 'laranja', nome: 'Laranja', en: ['orange fruit', 'orange slices'], taco: 214, porcao: P('unidade média', 140), grupo: 'fruta' },
  { id: 'tangerina', nome: 'Tangerina / mexerica', en: ['tangerine', 'mandarin orange'], taco: 251, porcao: P('unidade média', 135), grupo: 'fruta' },
  { id: 'mamao', nome: 'Mamão', en: ['papaya cut in half with black seeds', 'orange papaya fruit slices', 'papaya', 'papaya cut in half with black seeds', 'orange papaya slices'], taco: 226, porcao: P('fatia média', 170), grupo: 'fruta' },
  { id: 'manga', nome: 'Manga', en: ['mango'], taco: 228, porcao: P('unidade média', 200), grupo: 'fruta' },
  { id: 'abacaxi', nome: 'Abacaxi', en: ['pineapple'], taco: 164, porcao: P('fatia média', 75), grupo: 'fruta' },
  { id: 'melancia', nome: 'Melancia', en: ['watermelon'], taco: 235, porcao: P('fatia média', 200), grupo: 'fruta' },
  { id: 'melao', nome: 'Melão', en: ['melon', 'cantaloupe'], taco: 236, porcao: P('fatia média', 115), grupo: 'fruta' },
  { id: 'uva', nome: 'Uva', en: ['grapes'], taco: 256, porcao: P('cacho pequeno', 100), grupo: 'fruta' },
  { id: 'morango', nome: 'Morango', en: ['strawberries'], taco: 239, porcao: P('xícara', 120), grupo: 'fruta' },
  { id: 'abacate', nome: 'Abacate', en: ['avocado'], taco: 163, porcao: P('colher de sopa', 45), grupo: 'fruta' },
  { id: 'kiwi', nome: 'Kiwi', en: ['kiwi fruit'], taco: 207, porcao: P('unidade', 75), grupo: 'fruta' },
  { id: 'goiaba', nome: 'Goiaba', en: ['guava'], taco: 200, porcao: P('unidade média', 170), grupo: 'fruta' },
  { id: 'acai', nome: 'Açaí', en: ['purple acai bowl with granola and banana', 'frozen purple acai cream in a bowl', 'acai bowl'], taco: 167, porcao: P('tigela média (300 ml)', 300), grupo: 'fruta' },

  // ─── Pães, lanches e café da manhã ───
  { id: 'pao-frances', nome: 'Pão francês', en: ['bread roll', 'french bread roll', 'brazilian pao frances'], taco: 53, porcao: P('unidade', 50), grupo: 'pao' },
  { id: 'pao-forma', nome: 'Pão de forma', en: ['sliced bread', 'toast'], taco: 52, porcao: P('fatia', 25), grupo: 'pao' },
  { id: 'pao-de-queijo', nome: 'Pão de queijo', en: ['small round Brazilian cheese bread balls', 'pao de queijo', 'brazilian cheese bread balls'], taco: 140, porcao: P('unidade média', 20), grupo: 'pao' },
  { id: 'coxinha', nome: 'Coxinha', en: ['coxinha, a Brazilian teardrop shaped fried chicken croquette', 'coxinha', 'brazilian chicken croquette'], taco: 386, porcao: P('unidade média', 80), grupo: 'lanche' },
  { id: 'pastel', nome: 'Pastel', en: ['brazilian pastel, a large crispy fried pastry with crimped edges', 'fried pastel pastry'], taco: 56, porcao: P('unidade média', 80), grupo: 'lanche' },
  { id: 'quibe', nome: 'Quibe', en: ['kibbeh', 'fried kibbeh'], taco: 442, porcao: P('unidade', 70), grupo: 'lanche' },
  { id: 'empada', nome: 'Empada', en: ['chicken pie', 'small savory pie'], taco: 389, porcao: P('unidade', 60), grupo: 'lanche' },
  { id: 'pizza', nome: 'Pizza', en: ['pizza slice', 'pizza'], taco: null, porcao: P('fatia', 100), grupo: 'lanche', manual: { kcal: 270, proteina: 11, carbo: 32, gordura: 11 } },
  { id: 'sanduiche', nome: 'Sanduíche / hambúrguer', en: ['hamburger sandwich', 'cheeseburger', 'sandwich'], taco: null, porcao: P('unidade', 200), grupo: 'lanche', manual: { kcal: 250, proteina: 13, carbo: 25, gordura: 11 } },
  // Wrap / rap10 / burrito: tortilha de trigo enrolada com recheio. Sem TACO; valor manual =
  // média de wraps de frango e burritos de carne com feijão (~210 kcal por 100 g). Unidade ≈ 180 g.
  { id: 'wrap', nome: 'Wrap / rap10 / burrito', en: ['a tortilla wrap sandwich cut in half', 'a burrito', 'a rolled flour tortilla with filling', 'a chicken wrap'], taco: null, porcao: P('unidade', 180), grupo: 'lanche', manual: { kcal: 210, proteina: 10, carbo: 24, gordura: 8 } },
  { id: 'queijo', nome: 'Queijo', en: ['sliced cheese', 'cheese'], taco: 463, porcao: P('fatia', 20), grupo: 'laticinio' },
  { id: 'presunto', nome: 'Presunto', en: ['sliced ham'], taco: 439, porcao: P('fatia', 15), grupo: 'proteina' },
  { id: 'iogurte', nome: 'Iogurte', en: ['yogurt', 'yogurt cup'], taco: 448, porcao: P('pote', 170), grupo: 'laticinio' },
  { id: 'leite', nome: 'Leite', en: ['glass of milk'], taco: null, porcao: P('copo (200 ml)', 200), grupo: 'bebida', manual: { kcal: 61, proteina: 3.2, carbo: 4.7, gordura: 3.3 } },
  { id: 'cafe', nome: 'Café', en: ['cup of coffee', 'black coffee'], taco: 471, porcao: P('xícara (50 ml)', 50), grupo: 'bebida' },
  { id: 'cereal', nome: 'Cereal matinal', en: ['breakfast cereal', 'corn flakes'], taco: 25, porcao: P('xícara', 30), grupo: 'pao' },
  { id: 'aveia', nome: 'Aveia / mingau', en: ['oatmeal', 'porridge'], taco: 46, porcao: P('colher de sopa', 15), grupo: 'pao' },
  { id: 'panqueca', nome: 'Panqueca', en: ['pancakes'], taco: null, porcao: P('unidade', 60), grupo: 'pao', manual: { kcal: 227, proteina: 6, carbo: 28, gordura: 10 } },

  // ─── Doces ───
  { id: 'chocolate', nome: 'Chocolate ao leite', en: ['milk chocolate bar', 'chocolate'], taco: 495, porcao: P('quadradinho', 10), grupo: 'doce', embalado: true },
  { id: 'kitkat', nome: 'Chocolate wafer (tipo KitKat)', en: ['KitKat chocolate bar', 'chocolate wafer bar'], taco: 11, porcao: P('barra (41,5 g)', 41.5), grupo: 'doce', embalado: true },
  { id: 'bolo', nome: 'Bolo', en: ['slice of cake', 'chocolate cake'], taco: 16, porcao: P('fatia média', 60), grupo: 'doce' },
  { id: 'biscoito-recheado', nome: 'Biscoito recheado', en: ['sandwich cookies', 'chocolate cookies'], taco: 9, porcao: P('unidade', 15), grupo: 'doce', embalado: true },
  { id: 'brigadeiro', nome: 'Brigadeiro', en: ['brigadeiro', 'chocolate truffle balls'], taco: null, porcao: P('unidade', 20), grupo: 'doce', manual: { kcal: 400, proteina: 5, carbo: 60, gordura: 15 } },
  { id: 'sorvete', nome: 'Sorvete', en: ['ice cream'], taco: null, porcao: P('bola', 60), grupo: 'doce', manual: { kcal: 207, proteina: 3.5, carbo: 24, gordura: 11 } },
  { id: 'pudim', nome: 'Pudim', en: ['flan', 'caramel pudding'], taco: null, porcao: P('fatia', 100), grupo: 'doce', manual: { kcal: 290, proteina: 7, carbo: 45, gordura: 9 } },
  { id: 'pacoca', nome: 'Paçoca', en: ['pacoca peanut candy'], taco: 579, porcao: P('unidade', 20), grupo: 'doce', embalado: true },

  // ─── Bebidas e suplementos (industrializados → código de barras dá o valor exato) ───
  { id: 'refrigerante-cola', nome: 'Refrigerante de cola', en: ['can of Coca-Cola', 'cola soda', 'glass of cola'], taco: 480, porcao: P('lata (350 ml)', 350), grupo: 'bebida', embalado: true },
  { id: 'refrigerante-guarana', nome: 'Refrigerante de guaraná', en: ['guarana soda can'], taco: 481, porcao: P('lata (350 ml)', 350), grupo: 'bebida', embalado: true },
  { id: 'suco-laranja', nome: 'Suco de laranja', en: ['glass of orange juice'], taco: 215, porcao: P('copo (240 ml)', 240), grupo: 'bebida' },
  // Suco de outras frutas (uva, maracujá, caju, acerola, morango, verde...). A TACO só tem
  // sucos concentrados de uma fruta (caju 45, maracujá 42, uva 58 kcal); valor manual = média
  // de suco natural com pouco açúcar: ~50 kcal por 100 ml.
  { id: 'suco-fruta', nome: 'Suco de fruta', en: ['a glass of fruit juice', 'a glass of red grape juice', 'a glass of green juice', 'a glass of yellow passion fruit juice', 'a fruit smoothie in a glass'], taco: null, porcao: P('copo (240 ml)', 240), grupo: 'bebida', manual: { kcal: 50, proteina: 0.4, carbo: 12, gordura: 0.1 } },
  { id: 'cerveja', nome: 'Cerveja', en: ['glass of beer', 'beer can'], taco: 474, porcao: P('lata (350 ml)', 350), grupo: 'bebida', embalado: true },
  { id: 'agua-coco', nome: 'Água de coco', en: ['coconut water'], taco: 478, porcao: P('copo (240 ml)', 240), grupo: 'bebida' },
  { id: 'whey', nome: 'Whey protein', en: ['protein powder scoop', 'whey protein shake'], taco: null, porcao: P('scoop', 30), grupo: 'suplemento', embalado: true, manual: { kcal: 400, proteina: 80, carbo: 8, gordura: 6 } },
  { id: 'barra-proteina', nome: 'Barra de proteína', en: ['protein bar', 'granola bar'], taco: null, porcao: P('unidade', 45), grupo: 'suplemento', embalado: true, manual: { kcal: 380, proteina: 30, carbo: 35, gordura: 12 } },
  { id: 'amendoim', nome: 'Amendoim / castanhas', en: ['peanuts', 'mixed nuts', 'cashew nuts'], taco: 558, porcao: P('punhado', 30), grupo: 'lanche' },
];

// Coisas que NÃO são comida — se uma delas ganhar, a tela avisa que não encontrou alimento.
module.exports.NAO_COMIDA = [
  'a person', 'a selfie', 'a dog', 'a cat', 'a car', 'a room interior', 'a computer screen',
  'a document with text', 'a gym with exercise equipment', 'an empty plate', 'a table without food', 'a landscape',
];
