# 🤖 Bot Milena — Crédito Rápido

Bot de atendimento automático no Telegram, sem dependência de API paga.
Responde com base nas informações configuradas diretamente no código.

---

## 🚀 Como rodar (3 passos)

### 1. Instale as dependências
```bash
npm install
```

### 2. Verifique o .env
O arquivo `.env` já está configurado com seu token.
Se precisar trocar o token:
```
TELEGRAM_TOKEN=seu_novo_token_aqui
```

### 3. Inicie o bot
```bash
npm start
```

Você verá:
```
✅ Bot Milena — Crédito Rápido iniciado!
📨 Aguardando mensagens...
```

A partir daí, qualquer pessoa que mandar mensagem para o bot será atendida pela Milena automaticamente.

---

## ☁️ Para ficar online 24/7

### Opção A — Railway (recomendado, gratuito para começar)
1. Crie conta em railway.app
2. New Project → Deploy from GitHub
3. Suba este projeto no GitHub
4. Em Variables, adicione: `TELEGRAM_TOKEN=seu_token`
5. Pronto — o bot fica online permanentemente

### Opção B — Rodar no PC (só funciona com o PC ligado)
```bash
npm start
```

### Opção C — VPS com PM2
```bash
npm install -g pm2
pm2 start bot.js --name milena-bot
pm2 save && pm2 startup
```

---

## 📝 Atualizar informações do bot

Abra o arquivo `bot.js` e edite o objeto `KB` no topo do arquivo:

```js
const KB = {
  valores:    "...",   // valores e limites
  requisitos: "...",   // requisitos para aprovação
  prazo:      "...",   // prazo de liberação
  pagamento:  "...",   // formas de pagamento
  faq:        "...",   // perguntas frequentes
  extra:      "...",   // horário e contato
  geral: [             // conhecimentos adicionais livres
    "...",
    "...",
  ],
};
```

Também atualize o link do cadastro:
```js
const LINK_CADASTRO = "https://seu-link-aqui.com";
```

---

## ⚠️ Segurança
- Não suba o `.env` para o GitHub (já está no .gitignore)
- Se suspeitar que o token foi exposto, revogue em @BotFather → /revoke
