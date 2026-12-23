# Design — Movimento

Sistema visual compartilhado pelo app do aluno (`client/`) e pelo painel (`admin/`).
Tokens: `client/src/styles/tokens.css` (cópia idêntica em `admin/src/styles/tokens.css`).

## Mundo

Academia à noite, celular na mão entre uma série e outra; recepção com monitor. Fundo quase preto
(`#0b0a0a`) com brilho vermelho ambiente; vermelho da marca (`#e8001d`) onde há ação, seleção ou o treino do dia.
O logo é a caveira branca (`client/src/assets/logo-skull.png`, em relevo com `--emboss`); o ícone do app é a
caveira sobre vidro vermelho com faixas de brilho (`client/public/icons/`). Logo anterior guardado como
`logo-skull-antigo.png`.

## Assinatura: a placa do dia

A letra do treino (A, B, C… ou Push, U1) em Bebas Neue sobre bloco vermelho sólido, como a numeração das
estações na academia. Aparece no cartão "treino de hoje", nas abas da ficha, no sheet de treino, no editor do
professor e nos cards de divisão. Concluído: placa cinza com check verde. Sem ficha: placa tracejada com "?".

## Cor

| Papel | Token | Uso |
|---|---|---|
| Fundo / superfícies | `--bg`, `--surface`, `--surface-strong`, `--surface-hover` | Profundidade por degraus, sem brilho |
| Marca (preenchimento) | `--red` | Botão primário, placa do dia, aba ativa, barras de dados |
| Marca (texto) | `--red-ink` `#ff4256` | Vermelho como texto/ícone sobre o escuro (contraste ≥ 4.5) |
| Status | `--ok`, `--warn`, `--red-ink` | Sempre com ícone + texto, nunca só cor |
| Apoio | `--bone`, `--steel`, `--gold` | Toast/tooltip claros, segundo/terceiro tom de dados, observação do professor |

Gráficos: uma cor só. "Previsto" é forma (barra em contorno), "recebido" é a barra vermelha preenchida.
Vermelho + dourado foi testado e reprovado para daltonismo deutan (ΔE < 8).

## Tipografia

- **Bebas Neue** — letreiro: títulos de página, placa do dia, valores em destaque, matrícula.
- **Archivo** (variável) — toda a interface, números tabulares.
- Escala fixa em rem (12 / 13 / 15 / 17 / 22). Sem rótulo acima de título (eyebrow).

## Componentes e estados

Raios estilo iOS: 14 (controles) / 22 (cartões) / 28 (destaques) / 34 (sheets); botões em pílula e
botões de ícone redondos. Profundidade pelos níveis da seção abaixo. Toque: escala 0.96 com mola
(`--spring`), resposta no pressionar. Movimento 150–450 ms; sem entradas escalonadas. Todo controle tem hover, foco
visível (`--red-ink`), desabilitado e carregando; listas têm estado vazio que diz o próximo passo.
Seleção de texto, cursor de digitação e barras de rolagem seguem a paleta.

## Profundidade 3D (padrão)

Inspirado no ícone do app. Tokens em `tokens.css`; aplicação em `styles/depth.css` (aluno e painel).

| Nível | Tokens | Onde | Regra |
|---|---|---|---|
| 3 — destaque | `--red-glass` + `--waves` + `--sheen` + `--rim` + `--depth-3` + `--glow-red` | Treino de hoje, resumo de calorias, login, resumo financeiro do mês | **Um por tela.** Texto secundário em rosa-claro (não cinza); botão principal vira branco com texto vermelho. |
| 2 — cartão | `--sheen` + `--glass` + `--rim` + `--depth-2` | Painéis, listas, cartões | Padrão de qualquer superfície. |
| 1 — controle | `--bevel` + `--depth-1` (+ brilho vermelho em botões vermelhos) | Botões, placa do dia, ícones de ação | Ao tocar: `translateY(1px)` + sombra interna — o botão "afunda". |
| Relevo | `--emboss` | Caveira (topo, login, carregamento, treino concluído) | Só no logo. |

Faça: empilhar sempre na ordem superfície → brilho → borda de luz → sombra.
Não faça: dois destaques de nível 3 na mesma tela; brilho vermelho em itens inativos; `--emboss` em ícones comuns.
Acessibilidade: com "reduzir transparência" o vidro vira gradiente sólido; com "mais contraste" as faixas de brilho somem.
