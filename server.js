import express from "express";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(express.json());

const {
  PORT = 3000,
  VERIFY_TOKEN,
  WHATSAPP_TOKEN,
  PHONE_NUMBER_ID,
  GRAPH_API_VERSION,
  OPENAI_API_KEY,
  OPENAI_MODEL = "gpt-6.2-astra"
} = process.env;

const memory = new Map(); // Short-lived, in-memory chat context for this demo.

function getText(message) {
  return message?.type === "text" ? message.text?.body?.trim() : "";
}

async function sendWhatsAppText(to, body) {
  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID || !GRAPH_API_VERSION) {
    console.log("WhatsApp credentials missing. Would reply to", to, ":", body);
    return;
  }

  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${PHONE_NUMBER_ID}/messages`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body: String(body).slice(0, 4000) }
    })
  });

  if (!response.ok) {
    const details = await response.text();
    console.error("WhatsApp send failed:", response.status, details);
  }
}

async function askAI(userId, prompt) {
  if (!OPENAI_API_KEY) {
    return "AI chat isn't configured yet. Ask the bot owner to add an AI API key.";
  }

  const previous = memory.get(userId) || [];
  const input = [
    ...previous,
    { role: "user", content: prompt }
  ];

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      instructions: "You are SPEED, a friendly, helpful WhatsApp assistant. Keep replies concise and age-appropriate.",
      input
    })
  });

  if (!response.ok) {
    console.error("AI request failed:", response.status, await response.text());
    return "Sorry, AI chat is temporarily unavailable.";
  }

  const data = await response.json();
  const answer = data.output_text || "I couldn't create a reply just now.";
  memory.set(userId, [
    ...input,
    { role: "assistant", content: answer }
  ].slice(-10));
  return answer;
}

async function handleMessage(from, text) {
  const lower = text.toLowerCase();

  if (lower === ".help") {
    return [
      "⚡ SPEED BOT COMMANDS",
      ".help — show commands",
      ".about — about SPEED",
      ".joke — get a joke",
      ".ai your question — chat with AI",
      "",
      "This starter currently supports individual chats only."
    ].join("\\n");
  }

  if (lower === ".about") {
    return "⚡ SPEED is your friendly WhatsApp assistant.";
  }

  if (lower === ".joke") {
    return "Why did the computer go to the doctor? It had a virus! 😄";
  }

  if (lower.startsWith(".ai ")) {
    return await askAI(from, text.slice(4).trim());
  }

  if (["hi", "hello", "hey", "good morning", "good evening"].includes(lower)) {
    return "Hello! 👋 I'm SPEED. Type .help to see what I can do.";
  }

  return "I'm SPEED. Type .help for commands, or use .ai followed by your question.";
}

// Meta webhook verification.
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// Receive incoming WhatsApp messages.
app.post("/webhook", async (req, res) => {
  // Acknowledge quickly; process the event after returning 200.
  res.sendStatus(200);

  try {
    const entries = req.body?.entry || [];
    for (const entry of entries) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        for (const message of value.messages || []) {
          const from = message.from;
          const text = getText(message);
          if (!from || !text) continue;

          const reply = await handleMessage(from, text);
          await sendWhatsAppText(from, reply);
        }
      }
    }
  } catch (error) {
    console.error("Webhook processing error:", error);
  }
});

app.get("/", (_req, res) => {
  res.type("text").send("SPEED BOT is running. Webhook endpoint: /webhook");
});

app.listen(PORT, () => {
  console.log(`SPEED BOT listening on port ${PORT}`);
});
