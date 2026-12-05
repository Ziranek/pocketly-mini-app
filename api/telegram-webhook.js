import { createHmac, timingSafeEqual } from "node:crypto";

const APP_URL = "https://pocketly-mini-app.vercel.app/";

function getWebhookSecret(token) {
  return createHmac("sha256", token).update("pocketly-telegram-webhook-v1").digest("hex");
}

export default async function handler(req, res) {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (req.method === "GET" && req.query?.setup === "1") {
    if (!token) return res.status(500).json({ error: "TELEGRAM_BOT_TOKEN is not configured in Vercel." });
    try {
      const webhookUrl = "https://pocketly-mini-app.vercel.app/api/telegram-webhook";
      const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          url: webhookUrl,
          secret_token: getWebhookSecret(token),
          allowed_updates: ["message"],
          drop_pending_updates: false
        }),
        signal: AbortSignal.timeout(10000)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        console.error("Telegram webhook setup rejected:", result.description || response.status);
        return res.status(502).json({ error: result.description || "Telegram rejected webhook setup." });
      }
      return res.status(200).json({
        success: true,
        message: "Pocketly /start welcome message is configured.",
        webhook: webhookUrl
      });
    } catch (error) {
      console.error("Telegram webhook setup failed:", error?.message || error);
      return res.status(502).json({ error: "Could not contact Telegram to configure the webhook. Please retry." });
    }
  }

  if (req.method !== "POST") return res.status(405).send("Method not allowed");
  if (!token) return res.status(500).send("Bot token is not configured");

  const expected = getWebhookSecret(token);
  const received = req.headers["x-telegram-bot-api-secret-token"];
  if (typeof received !== "string" || received.length !== expected.length ||
      !timingSafeEqual(Buffer.from(received), Buffer.from(expected))) {
    return res.status(401).send("Unauthorized");
  }

  try {
    const update = req.body || {};
    const message = update.message;
    const messageText = message?.text || "";
    if (message?.chat?.id && /^\/start(?:\s|$)/i.test(messageText)) {
      const chatId = message.chat.id;
      const startMatch = messageText.match(/^\/start(?:\s+(ref_\d+))?/i);
      const referralCode = startMatch?.[1] || "";
      const name = (message.from?.first_name || "there").replace(/[<>]/g, "");
      const welcome = [
        `Hey ${name}! 👋 Welcome to Pocketly.`,
        "",
        "Pocketly is a rewards platform where you can earn points by completing community tasks and inviting friends:",
        "📲 Completing community tasks",
        "🤝 Inviting friends to join",
        "",
        "Complete activities, collect points and request a withdrawal once you reach the minimum requirement.",
        "",
        "Tap the button below to open Pocketly and get started. 🚀"
      ].join("\n");

      const reply = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: welcome,
          reply_markup: {
            inline_keyboard: [
              [{ text: "🚀 Open Pocketly", web_app: { url: referralCode ? `${APP_URL}?ref=${encodeURIComponent(referralCode)}` : APP_URL } }],
              [{ text: "💬 Customer Care", url: "https://t.me/Ziranek_op" }]
            ]
          },
          disable_web_page_preview: true
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!reply.ok) console.error("Telegram sendMessage HTTP error:", reply.status);
    }
    return res.status(200).send("OK");
  } catch (error) {
    console.error("Pocketly Telegram webhook:", error?.message || error);
    return res.status(200).send("OK");
  }
}
