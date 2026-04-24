require("dotenv").config();
const TelegramBot = require("node-telegram-bot-api");

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
if (!TELEGRAM_TOKEN) throw new Error("TELEGRAM_TOKEN não definido no .env");

const bot = new TelegramBot(TELEGRAM_TOKEN, { polling: true });

// ─── Base de conhecimento ────────────────────────────────────────────────────
const KB = {
  valores:    "Empréstimos de R$200 a R$5.000. Para clientes novos, limite inicial de R$800. Após pagamento em dia, o limite aumenta.",
  requisitos: "Ter renda comprovada (CLT, autônomo ou beneficiário). CPF ativo. Idade entre 18 e 70 anos.",
  prazo:      "Após aprovação, dinheiro liberado em até 2 horas no horário comercial. Fora do horário, no próximo dia útil.",
  pagamento:  "Pagamento via PIX ou dinheiro em mãos com o agente. Não aceitamos boleto ou cartão.",
  faq:        "Negativado pode, analisamos caso a caso. Não precisa de fiador. Nunca cobramos taxa antecipada.",
  extra:      "Atendemos seg a sáb das 8h às 18h. Dúvidas após cadastro, aguarde contato da equipe pelo WhatsApp.",
  geral: [
    "Quando o cliente perguntar sobre renovação, informe que é possível após quitar 50% do empréstimo atual.",
    "Se o cliente mencionar indicação, diga que temos um programa de indicação com bônus. Peça para informar no cadastro quem indicou.",
  ],
};

const LINK_CADASTRO = "https://forms.gle/seu-cadastro-aqui";

// ─── Estado por usuário ──────────────────────────────────────────────────────
// etapa: 0 = início, 1 = aguardando profissão, 2 = pós-cadastro (dúvidas livres)
const usuarios = new Map();

function getUser(id) {
  if (!usuarios.has(id)) usuarios.set(id, { etapa: 0 });
  return usuarios.get(id);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function contem(texto, ...palavras) {
  const t = texto.toLowerCase();
  return palavras.some((p) => t.includes(p));
}

// Procura resposta nos conhecimentos gerais livres
function buscarKbGeral(texto) {
  const t = texto.toLowerCase();
  for (const item of KB.geral) {
    // Extrai palavras-chave do item (palavras > 4 letras)
    const palavras = item.toLowerCase().match(/\b\w{4,}\b/g) || [];
    const matches = palavras.filter((p) => t.includes(p));
    if (matches.length >= 2) {
      // Retorna a parte depois da vírgula (a resposta)
      const partes = item.split(/,|informe que|diga que/i);
      return partes[partes.length - 1].trim();
    }
  }
  return null;
}

// ─── Fluxo principal ─────────────────────────────────────────────────────────
async function handleMensagem(chatId, texto) {
  const user = getUser(chatId);

  // ETAPA 1 — aguardando profissão
  if (user.etapa === 1) {
    user.profissao = texto;
    user.etapa = 2;

    await bot.sendMessage(
      chatId,
      `Entendido! 👍\n\nAqui na *Crédito Rápido* nós *não cobramos nenhuma taxa antecipada* para liberar o seu empréstimo.\n\n⚠️ Qualquer cobrança prévia não é nossa — fique atento!`,
      { parse_mode: "Markdown" }
    );

    await bot.sendMessage(
      chatId,
      `Vou liberar agora o link do nosso *cadastro*.\n\nPor favor, *leia com atenção* todos os campos antes de preencher. 📋`,
      { parse_mode: "Markdown" }
    );

    // Botão inline com link do cadastro
    await bot.sendMessage(chatId, "Clique no botão abaixo para acessar:", {
      reply_markup: {
        inline_keyboard: [
          [{ text: "📝  Acessar cadastro", url: LINK_CADASTRO }],
        ],
      },
    });

    return;
  }

  // ETAPA 2 — dúvidas livres após apresentação do cadastro
  if (user.etapa === 2) {
    // Taxa antecipada
    if (contem(texto, "taxa", "cobr", "pagar antes", "adiantado", "antecip")) {
      return bot.sendMessage(
        chatId,
        `⚠️ Reforçando: *não cobramos nenhuma taxa* para liberar o empréstimo!\n\nSe alguém pedir pagamento antes da liberação, não é da Crédito Rápido.`,
        { parse_mode: "Markdown" }
      );
    }

    // Negativado / restrição
    if (contem(texto, "negativ", "serasa", "spc", "nome sujo", "restrição", "restricao")) {
      return bot.sendMessage(
        chatId,
        `Negativado pode sim! ✅\n\nAnalisamos cada caso individualmente. Preencha o cadastro e nossa equipe entrará em contato em breve. 😊`
      );
    }

    // Prazo / liberação
    if (contem(texto, "prazo", "quanto tempo", "demora", "quando cai", "libera", "rápido")) {
      return bot.sendMessage(chatId, KB.prazo);
    }

    // Valores / limites
    if (contem(texto, "valor", "quanto", "limite", "máximo", "maximo", "mínimo", "minimo", "empresta")) {
      return bot.sendMessage(chatId, KB.valores);
    }

    // Pagamento
    if (contem(texto, "pag", "pix", "boleto", "dinheiro", "forma de pag", "cartão", "cartao")) {
      return bot.sendMessage(chatId, KB.pagamento);
    }

    // Requisitos
    if (contem(texto, "requisito", "precisa", "documento", "cpf", "rg", "comprovante")) {
      return bot.sendMessage(chatId, KB.requisitos);
    }

    // Horário
    if (contem(texto, "horário", "horario", "funciona", "atende", "seg", "sábado", "sabado")) {
      return bot.sendMessage(chatId, KB.extra);
    }

    // Link do cadastro
    if (contem(texto, "cadastro", "formulário", "formulario", "link", "preencher")) {
      return bot.sendMessage(chatId, "O link do cadastro está aqui:", {
        reply_markup: {
          inline_keyboard: [
            [{ text: "📝  Acessar cadastro", url: LINK_CADASTRO }],
          ],
        },
      });
    }

    // Renovação
    if (contem(texto, "renov", "novo empréstimo", "novo emprestimo", "segundo")) {
      return bot.sendMessage(
        chatId,
        `A renovação é possível após quitar *50% do empréstimo atual*. 😊\n\nQuando chegar nessa etapa, nossa equipe entrará em contato automaticamente.`,
        { parse_mode: "Markdown" }
      );
    }

    // Indicação
    if (contem(texto, "indic", "amigo", "conhecid")) {
      return bot.sendMessage(
        chatId,
        `Temos um *programa de indicação com bônus*! 🎉\n\nQuando preencher o cadastro, informe o nome de quem te indicou no campo de observações.`,
        { parse_mode: "Markdown" }
      );
    }

    // Busca nos conhecimentos gerais livres
    const respostaGeral = buscarKbGeral(texto);
    if (respostaGeral) {
      return bot.sendMessage(chatId, respostaGeral);
    }

    // Resposta padrão
    return bot.sendMessage(
      chatId,
      `Obrigada pela pergunta! 😊\n\nNossa equipe vai te responder com todos os detalhes assim que analisar seu cadastro.\n\nEnquanto isso, não esqueça de preenchê-lo! 👆`
    );
  }
}

// ─── Handlers ────────────────────────────────────────────────────────────────
bot.onText(/\/start/, async (msg) => {
  const { id: chatId, first_name } = msg.chat;
  usuarios.delete(chatId); // reseta estado
  const user = getUser(chatId);
  user.etapa = 1;

  await bot.sendMessage(
    chatId,
    `Olá${first_name ? ", " + first_name : ""}! Tudo bem? 😊\n\nMeu nome é *Milena*, sou atendente da *Crédito Rápido*!\n\nTrabalhamos com empréstimo rápido e descomplicado, com opções de pagamento *diário, semanal, quinzenal e mensal*.`,
    { parse_mode: "Markdown" }
  );

  await bot.sendMessage(
    chatId,
    `Para verificar as melhores condições para você, me conta: *de que você trabalha?* 💼`,
    { parse_mode: "Markdown" }
  );
});

bot.onText(/\/ajuda/, async (msg) => {
  await bot.sendMessage(
    msg.chat.id,
    `*Comandos disponíveis:*\n\n/start — Iniciar atendimento\n/ajuda — Ver esta mensagem\n/reiniciar — Reiniciar a conversa`,
    { parse_mode: "Markdown" }
  );
});

bot.onText(/\/reiniciar/, async (msg) => {
  usuarios.delete(msg.chat.id);
  await bot.sendMessage(msg.chat.id, "Conversa reiniciada! Digite /start para começar. 😊");
});

bot.on("message", async (msg) => {
  if (!msg.text) return;
  if (msg.text.startsWith("/")) return;

  const chatId = msg.chat.id;
  const user = getUser(chatId);

  // Se usuário nunca iniciou, manda para o /start
  if (user.etapa === 0) {
    user.etapa = 1;
    await bot.sendMessage(
      chatId,
      `Olá! Tudo bem? 😊\n\nMeu nome é *Milena*, sou atendente da *Crédito Rápido*!\n\nTrabalhamos com empréstimo rápido, com pagamento *diário, semanal, quinzenal e mensal*.\n\nPara começar, me conta: *de que você trabalha?* 💼`,
      { parse_mode: "Markdown" }
    );
    return;
  }

  try {
    await bot.sendChatAction(chatId, "typing");
    await handleMensagem(chatId, msg.text.trim());
  } catch (err) {
    console.error("Erro:", err.message);
    await bot.sendMessage(chatId, "Ocorreu um erro. Por favor, tente novamente em instantes.");
  }
});

console.log("✅ Bot Milena — Crédito Rápido iniciado!");
console.log("📨 Aguardando mensagens...\n");
