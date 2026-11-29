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
  GRAPH_API_VERSION = "v23.0",
  OPENAI_API_KEY,
  OPENAI_MODEL = "gpt-6.2-sol"
} = process.env;

async function sendMessage(to, message) {
  if (!WHATSAPP_TOKEN || !PHONE_NUMBER_ID) {
    console.log("WhatsApp credentials are not configured.");
    return;
  }

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: message.slice(0, 4000) }
      })
    }
  );

  if (!response.ok) {
    console.error("WhatsApp error:", await response.text());
  }
}

async function askAI(question) {
  if (!OPENAI_API_KEY) {
    return "AI is not configured yet. ⚡";
  }

  try {
    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          instructions: "You are SPEED, a friendly and helpful WhatsApp assistant. Keep replies concise and age-appropriate.",
          input: question
        })
      }
    );

    if (!response.ok) {
      console.error("AI error:", await response.text());
      return "AI is temporarily unavailable.";
    }

    const data = await response.json();
    return data.output_text || "I couldn't generate a reply.";
  } catch (error) {
    console.error(error);
    return "Something went wrong.";
  }
}

async function handleMessage(text) {
  const command = text.trim().toLowerCase();

  if (command === ".help") {
    return [
      "⚡ SPEED BOT COMMANDS",
      "",
      ".help - Show commands",
      ".about - About SPEED",
      ".joke - Get a joke",
      ".ai your question - Chat with AI"
    ].join("\n");
  }

  if (command === ".about") {
    return "⚡ SPEED is your personal WhatsApp assistant!";
  }

  if (command === ".joke") {
    return "Why did the computer go to the doctor? It had a virus! 😂";
  }

  if (command.startsWith(".ai ")) {
    return await askAI(text.slice(4).trim());
  }

  if (["hi", "hello", "hey"].includes(command)) {
    return "Hello! 👋 I'm SPEED. Type .help to see my commands.";
  }

  return "I'm SPEED! Type .help to see my commands.";
}

app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }

  res.sendStatus(403);
});

app.post("/webhook", async (req, res) => {
  res.sendStatus(200);

  try {
    for (const entry of req.body?.entry || []) {
      for (const change of entry.changes || []) {
        for (const message of change.value?.messages || []) {
          if (message.type !== "text") continue;

          const reply = await handleMessage(message.text.body);
          await sendMessage(message.from, reply);
        }
      }
    }
  } catch (error
