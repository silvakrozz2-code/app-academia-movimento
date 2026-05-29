# 🏋️ MOVIMENTO — Elite Fitness App
### Versão 2.0 — Pronto para Produção

---

## 📁 Estrutura do Projeto

```
movimento-app/
├── index.html              ← Ponto de entrada (SPA)
├── manifest.json           ← PWA manifest (instalar como app)
├── icons/                  ← Ícones do app (adicione icon-192.png e icon-512.png)
│   ├── icon-192.png
│   └── icon-512.png
└── src/
    ├── app.js              ← Lógica principal
    ├── data/
    │   └── dados.js        ← Todos os dados (exercícios, planos, metas, usuário)
    ├── utils/
    │   └── utils.js        ← Funções auxiliares
    └── styles/
        ├── global.css      ← Reset, variáveis, fontes
        ├── login.css       ← Tela de login
        └── components.css  ← Todos os componentes UI
```

---

## 🚀 Como publicar (Deploy)

### Opção 1 — Vercel (recomendado, gratuito)
1. Crie conta em vercel.com
2. Instale Vercel CLI: `npm i -g vercel`
3. Na pasta do projeto: `vercel`
4. Pronto! URL gerada automaticamente.

### Opção 2 — Netlify (gratuito)
1. Acesse netlify.com → "Add new site" → "Deploy manually"
2. Arraste a pasta `movimento-app` inteira
3. Pronto em segundos!

### Opção 3 — GitHub Pages (gratuito)
1. Suba para GitHub
2. Settings → Pages → Branch: main / root
3. Acesse: `https://seuusuario.github.io/movimento-app`

### Opção 4 — VPS/Servidor próprio
```bash
# Com Nginx
sudo cp -r movimento-app /var/www/html/
# Configure Nginx para servir o index.html
```

---

## ⚙️ Configuração antes de publicar

### 1. WhatsApp (OBRIGATÓRIO)
Edite `src/data/dados.js` e troque os números:
```js
personalTel: '5541999990001',   // ← número do personal (DDD + número, sem formatação)
academiaWA:  '5541999990002',   // ← número da academia
```

### 2. Informações do usuário
No mesmo arquivo `dados.js`, atualize `usuarioData` com os dados reais.

### 3. Treino do personal
Edite `treinoPersonal` em `dados.js` para o treino real de cada aluno.
(No futuro, conecte a uma API/backend para envios individualizados.)

### 4. Ícones PWA
Crie/adicione:
- `icons/icon-192.png` (192×192px, fundo preto, logo MVT em vermelho)
- `icons/icon-512.png` (512×512px)

---

## 📱 Funcionalidades implementadas

- [x] **Login** com animação 3D (orb pulsante)
- [x] **Home** — treino do dia, stats rápidas, check-in semanal
- [x] **Card do Personal Trainer** — treino enviado, status online
- [x] **Modal de treino** — lista completa com observações do personal
- [x] **WhatsApp direto** — falar com personal e academia
- [x] **Exercícios** — filtros por grupo muscular, cards com emoji
- [x] **Body Map SVG** — destaca grupos musculares interativamente
- [x] **Metas** — barras de progresso animadas, progresso geral
- [x] **Planos** — Smart, Black Premium, Duo
- [x] **Perfil** — avatar, stats, menu completo
- [x] **Notificações** — painel dropdown
- [x] **Toast** — feedback de ações
- [x] **Bottom nav** — indicador animado
- [x] **PWA** — instalável como app no celular

---

## 🎨 Design System

| Variável         | Valor       | Uso                    |
|-----------------|-------------|------------------------|
| `--red`          | `#E8001D`   | Cor primária           |
| `--gold`         | `#C9A84C`   | Plano Premium          |
| `--green`        | `#00E5A0`   | Sucesso / Online       |
| `--blue`         | `#4AB0FF`   | Personal / Info        |
| `--font-display` | Bebas Neue  | Títulos grandes        |
| `--font-ui`      | Space Grotesk| Botões, labels, UI   |
| `--font-body`    | DM Sans     | Texto corrido          |

---

## 🔮 Próximos passos sugeridos

1. **Backend** (Supabase, Firebase) para autenticação real
2. **Treinos por usuário** no banco de dados (personal envia, aluno recebe)
3. **Push notifications** quando personal enviar treino novo
4. **Timer de descanso** durante o treino
5. **Histórico de treinos** com gráficos de evolução
6. **Agendamento** de aulas e consultas
7. **Pagamento** (Stripe, PagSeguro) para upgrade de plano

---

## 📞 Suporte

Desenvolvido para Academia Movimento — Elite Fitness Experience
