# SPEED WhatsApp Bot — starter project

This is a starter scaffold for **individual WhatsApp chats** using Meta's official WhatsApp Business Platform Cloud API.

## Important limitations

- This does **not** connect to an ordinary personal WhatsApp account or act as a linked device.
- It does **not** manage WhatsApp groups. The official Cloud API does not provide the group-admin features requested here.
- Do not use this code to send unsolicited messages. Follow WhatsApp's messaging rules and consent requirements.
- The AI feature needs an OpenAI API key. API usage may cost money; ChatGPT access does not automatically include API credits.
- Keep all API keys private. Never paste them into public chats, screenshots, or source files.

Because setting up Meta business/developer access and API billing may require an adult account holder, ask a parent/guardian to handle those account and payment steps.

## Run locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`.
3. Fill in the values using credentials from the official provider dashboards. Do not share the values with anyone.
4. Run `npm install`.
5. Run `npm start`.
6. Configure the public HTTPS webhook URL as `https://YOUR-HOST/webhook` in Meta's WhatsApp webhook settings.
7. Subscribe the app to the WhatsApp `messages` webhook field.

`GRAPH_API_VERSION` must be set to a currently supported Graph API version shown in Meta's current documentation.

## Commands included

- `.help`
- `.about`
- `.joke`
- `.ai your question`

Simple greetings receive an automatic response. Unknown messages receive a help prompt.

## Next development steps

- Add a proper database for settings and chat context.
- Add webhook signature verification before production use.
- Add rate limits and message deduplication.
- Add opt-in/consent handling and approved templates where required.
- Add a small admin dashboard.
- Keep group-management features out of this Cloud API version unless Meta officially supports the required group capabilities.
