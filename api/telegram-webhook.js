const APP_URL = "https://pocketly-mini-app.vercel.app/";
const BOT_USERNAME = "Pocketlyearnbot";

function getWebhookSecret(token) {
  return createHmac("sha256", token).update("pocketly-telegram-webhook-v1").digest("hex");
}
import { createHmac, timingSafeEqual } from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).send("Method not allowed");
  const token = process.env.TELEGRAM_BOT_TOKEN;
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
    const text = message?.text || "";
    if (message?.chat?.id && /^\/start(?:\s|$)/i.test(text)) {
      const chatId = message.chat.id;
      const name = (message.from?.first_name || "there").replace(/[<>]/g, "");
      const welcome = [
        `Hey ${name}! 👋 Welcome to Pocketly.`,
        "",
        "Pocketly is a rewards platform where you can earn points by:",
        "🎬 Watching available advertisements",
        "📲 Completing social media tasks",
        "🤝 Inviting friends to join",
        "",
        "Complete activities, collect points and request a withdrawal once you reach the minimum requirement.",
        "",
        "Tap the button below to open Pocketly and get started. 🚀"
      ].join("\n");
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: welcome,
          reply_markup: {
            inline_keyboard: [
              [{ text: "🚀 Open Pocketly", web_app: { url: APP_URL } }],
              [{ text: "💬 Customer Care", url: "https://t.me/Ziranek_op" }]
            ]
          },
          disable_web_page_preview: true
        })
      });
    }
    return res.status(200).send("OK");
  } catch (error) {
    console.error("Pocketly Telegram webhook:", error?.message || error);
    return res.status(200).send("OK");
  }
}
