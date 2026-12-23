# 🏋️ Movimento — Elite Fitness

Sistema de academia com back-end **Node.js + Express + Firebase (Firestore)** e dois front-ends em **React (Vite)**:

| App | Pasta | Endereço | Quem usa |
|---|---|---|---|
| App do aluno | `client/` | `/` | Alunos: ficha de treino A/B/C, metas, workout |
| Painel | `admin/` | `/admin` | Professores (alunos e fichas) e dono (tudo + mensalidades, dashboard, equipe) |

## Logins de exemplo (banco local / seed)

| Papel | E-mail | Senha | Entra em |
|---|---|---|---|
| Dono | dono@movimento.com | movimento123 | `/admin` |
| Professor | marcus@movimento.com | 123456 | `/admin` |
| Aluno (matrícula #1001) | joao@academia.com | 123456 | `/` |

Todos os nomes, telefones e pagamentos do seed são **fictícios** (`scripts/seedData.js`).

## Papéis e permissões

- **Aluno**: vê e executa a própria ficha; não edita. Cadastro público sempre cria aluno, com matrícula automática.
- **Professor**: busca qualquer aluno por **nome ou matrícula**, aplica uma divisão pronta ou monta do zero, e edita tudo (exercícios, séries, reps, carga, descanso, observações, dias). Cadastra alunos.
- **Dono**: tudo do professor + **Painel** (receita, inadimplência, alunos sem ficha), **Mensalidades** (gerar cobranças do mês, registrar pagamento) e **Equipe** (criar/desativar professores). Só o dono altera o catálogo de exercícios.

Professores nunca recebem dados financeiros (a API filtra por papel — `middleware/auth.js → requireRole`).

## Fichas e divisões (presets)

- Os 12 presets ficam em `data/presets.js` (Full Body, AB, ABC, ABCD, ABCDE, Upper/Lower, PPL, PPLUL, Bro Split, Arnold, PHUL, PHAT). Para criar um novo, acrescente um objeto à lista.
- Aplicar um preset **copia** os dias para a ficha do aluno (coleção `fichas`, 1 documento por aluno). Editar a ficha nunca altera o preset.
- Trocar de divisão substitui os exercícios pelos padrões da nova divisão, com confirmação avisando que as edições serão perdidas.
- O app do aluno mostra o "treino de hoje" pela rotação: ao concluir A, o próximo é B, e assim por diante.

## Banco local (sem Firebase)

Sem uma chave real em `config/serviceAccountKey.json`, o servidor usa automaticamente um banco JSON local
(`data/local-db.json`, criado e populado no primeiro boot). Para recomeçar do zero, apague esse arquivo.
Com a chave real configurada, tudo vai para o Firestore — rode `npm run seed` para popular.

## Estrutura

```
movimento-app/
├── server.js              # entrypoint do back-end
├── app.js                 # configuração do Express
├── config/
│   ├── firebase.js        # inicialização do Firebase Admin (Firestore)
│   └── serviceAccountKey.json   # ⚠️ sua chave do Firebase (ainda é um placeholder)
├── models/                # models Firestore (User, Treino, Meta, Exercicio, Notificacao)
├── services/, controllers/, routes/
├── data/db.json           # dados de exemplo — usados apenas para popular o Firestore (seed)
├── scripts/seed-firebase.js   # migra data/db.json → Firestore
├── data/presets.js        # divisões de treino pré-definidas
├── client/                # app do aluno (React + Vite) → servido em /
└── admin/                 # painel professor/dono (React + Vite) → servido em /admin
```

## 1. Configurar o Firebase (obrigatório)

O `config/serviceAccountKey.json` que veio no projeto **ainda é um placeholder**
(`"private_key": "SUBSTITUA_PELA_SUA_PRIVATE_KEY"`). Sem isso, o app roda,
mas todas as rotas que usam o banco (`/api/exercicios`, `/api/auth/login`, etc.)
vão retornar erro — o servidor não trava, mas não tem dados reais.

Para conectar de verdade:

1. Acesse o [Console do Firebase](https://console.firebase.google.com/) → seu projeto (`academia-7afd9`)
2. **Configurações do projeto** → **Contas de serviço** → **Gerar nova chave privada**
3. Salve o arquivo baixado como `config/serviceAccountKey.json` (substituindo o placeholder)
4. Garanta que o **Firestore Database** está criado no projeto (modo produção ou teste)

## 2. Migrar os dados para o Firestore

Depois de configurar a chave real:

```bash
npm install
node scripts/seed-firebase.js
```

Isso copia os dados de exemplo de `data/db.json` (usuário demo, exercícios,
metas, treino do personal, notificações) para as coleções do Firestore:
`usuarios`, `exercicios`, `metas`, `treinos`, `notificacoes`.

> Login de demonstração após a migração: **joao@academia.com** / **123456**

## 3. Rodar em desenvolvimento

Backend (porta 3000):
```bash
npm install
npm run dev        # ou: node server.js
```

App do aluno (porta 5173, com proxy para a API):
```bash
cd client && npm install && npm run dev      # http://localhost:5173
```

Painel (porta 5174, com proxy para a API):
```bash
cd admin && npm install && npm run dev       # http://localhost:5174/admin/
```

## 4. Rodar em produção (um único servidor)

```bash
cd client && npm install && npm run build && cd ..
cd admin && npm install && npm run build && cd ..
npm install
NODE_ENV=production node server.js
```

O Express detecta automaticamente os builds em `client/dist` e `admin/dist` —
aluno em `http://localhost:3000/` e painel em `http://localhost:3000/admin`.

Em produção, defina um `JWT_SECRET` forte e único no `.env` (o servidor recusa
subir com `JWT_SECRET` vazio ou com o valor padrão). Copie `.env.example` como
ponto de partida:

```bash
cp .env.example .env
# edite o .env com seus valores reais
openssl rand -hex 32   # gera um JWT_SECRET forte, se precisar
```

## 5. Deploy com Docker

```bash
docker build -t movimento-app .
docker run -p 3000:3000 --env-file .env \
  -v $(pwd)/config/serviceAccountKey.json:/app/config/serviceAccountKey.json:ro \
  movimento-app
```

O `Dockerfile` builda o front-end React e o back-end em uma única imagem.
A chave do Firebase **não** é copiada para dentro da imagem — monte-a como
volume (como no exemplo acima) ou use as variáveis `FIREBASE_*` do `.env`.

## Segurança

- **Rate limiting**: login (5 tentativas/15min em produção), cadastro (8/hora), criação de
  recursos (30/hora), e um limite global de 400 req/15min em toda a API.
- **Validação de entrada** (`express-validator`) em login, cadastro, edição de
  perfil, criação de metas, treinos e exercícios — respostas 400 com mensagem
  clara em vez de dados inválidos chegando ao banco.
- **Helmet**: cabeçalhos de segurança HTTP (CSP, HSTS, X-Frame-Options, etc.),
  com CSP configurado para liberar as fontes/ícones usados pelo front-end
  (Google Fonts, jsDelivr).
- **Compressão gzip** das respostas (`compression`).
- Senhas com **bcrypt**; o servidor recusa iniciar em produção com
  `JWT_SECRET` ausente ou padrão.
- `.env` e `config/serviceAccountKey.json` estão no `.gitignore` — nunca
  versione essas chaves.
- **Papéis** (aluno / professor / dono) checados no servidor a cada requisição, lendo o papel do banco (não do token).
- `npm audit` ainda acusa vulnerabilidades moderadas transitivas dentro do
  cliente de Storage do `firebase-admin` (não exercitadas por este app, que
  não usa upload de arquivos). Rodar `npm audit fix --force` resolve, mas
  força uma major do `firebase-admin` — teste bem antes de aplicar.

## Contador de calorias por foto (100% gratuito)

Tela **Calorias** (atalho no Início e em Metas). O aluno tira foto do prato, escolhe da galeria,
lê o código de barras ou busca o alimento; ajusta as porções e salva a refeição.

- **Reconhecimento:** modelo aberto CLIP ViT-B/32 (licença MIT) rodando **no próprio celular**
  (Transformers.js + WebAssembly, num Web Worker). A foto não sai do aparelho. Em celulares fracos
  (ou se o aluno escolher), a foto vai para a **nossa** API `POST /api/nutricao/reconhecer`, é analisada
  no servidor e descartada — nada é gravado.
- **Sem treino de IA:** o modelo compara a foto com nomes de alimentos escritos por nós
  (`data/nutricao/rotulos.js`, ~107 alimentos brasileiros). Para adicionar um: edite o arquivo e rode
  `npm run nutricao:build`.
- **Calorias:** tabela **TACO** (NEPA/UNICAMP, 4ª ed. 2011) embutida em `data/taco/`. A conta é exata;
  a **porção** é estimativa (medidas caseiras ajustáveis).
- **Produtos embalados:** código de barras → **Open Food Facts** (gratuito, sem chave, ODbL), com cópia
  no nosso banco (coleção `produtos`) para consultar cada produto uma vez só. Só o número do código sai do app.
- **Sem API paga, sem chave, sem cartão.** O único serviço externo é o Open Food Facts.

Arquivos grandes (não vão para o git):
- `models/` — modelo (~85 MB). Baixado automaticamente no `npm install` (ou `npm run nutricao:modelo`).
- `client/public/ort/` — WebAssembly do motor e do leitor de código de barras, copiado de `node_modules`
  antes de `npm run dev` / `npm run build`.

Na primeira vez que o aluno usa no celular, o navegador baixa o modelo (~85 MB) e guarda em cache;
depois funciona até offline. A câmera ao vivo para código de barras exige HTTPS; sem HTTPS o app usa
"tirar foto do código", que funciona sempre.

## Funcionalidades do app

- Login/cadastro, treino do dia, catálogo de exercícios com vídeo por
  exercício (pasta `client/public/videos/`), metas com progresso.
- **Metas**: criar novas metas e atualizar o progresso direto pelo app (tela
  Metas → "Nova meta" ou tocar numa meta existente).
- **Perfil**: editar nome/telefone, trocar de plano, ver notificações,
  privacidade e contato de suporte — tudo funcional.
- Botão de **atualizar dados** (ícone de refresh no topo) para forçar um novo
  fetch da API sem recarregar a página.
- **PWA**: manifest + service worker (`client/public/sw.js`) cacheiam o app
  shell para abrir mais rápido e funcionar parcialmente offline; chamadas de
  API nunca são cacheadas (sempre buscam dado fresco).
- **Error Boundary** no React: um erro de interface não derruba o app inteiro
  — mostra uma tela de recarregar em vez de tela branca.
- Sessão expirada (token JWT vencido) desloga automaticamente no front-end.

## Observações técnicas

- Todos os models agora leem/escrevem direto no **Firestore** (antes, só o
  script de seed usava o Firebase — o resto do app lia um `data/db.json` local).
- `config/firebase.js` usa o SDK modular do `firebase-admin` v14 e, sem chave válida,
  cai no banco local (`config/localStore.js`, mesma API usada pelos models).
- O front-end React tem um **modo demonstração**: se o login contra a API
  falhar (por falta de credenciais do Firebase), ele libera o app com dados de
  exemplo em memória, para você navegar pela interface mesmo sem o banco
  configurado ainda.
