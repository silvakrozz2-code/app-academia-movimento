# TACO — Tabela Brasileira de Composição de Alimentos

Fonte: **NEPA – UNICAMP. Tabela Brasileira de Composição de Alimentos (TACO), 4ª edição revisada e ampliada. Campinas: NEPA-UNICAMP, 2011.**
A publicação permite reprodução total ou parcial **desde que citada a fonte** — por isso este crédito aparece aqui e na tela de calorias do app.

Os CSVs (`food.csv`, `nutrients.csv`, `categories.csv`) foram obtidos do projeto open source
[raulfdm/taco-api](https://github.com/raulfdm/taco-api) (`references/csv/`), que organiza a TACO em arquivos.

Valores por **100 g** de parte comestível. Campos vazios = não analisado pela TACO.

Usado por `scripts/nutricao/build-alimentos.js`, que gera `data/nutricao/gerado/alimentos.json`.
