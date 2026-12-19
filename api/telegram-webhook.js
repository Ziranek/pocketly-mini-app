import { timingSafeEqual } from "node:crypto";

const APP_URL = "https://pocketly-mini-app.vercel.app/";

export default async function handler(req, res) {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) return res.status(500).send("Bot token is not configured");

  if (req.method === "GET" && req.query?.setup === "1") {
    try {
      const webhookUrl = "https://pocketly-mini-app.vercel.app/api/telegram-webhook";
      const payload = { url: webhookUrl, allowed_updates: ["message", "callback_query"], drop_pending_updates: false };
      if (process.env.TELEGRAM_WEBHOOK_SECRET) payload.secret_token = process.env.TELEGRAM_WEBHOOK_SECRET;
      const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(10000)
      });
      const result = await response.json();
      return res.status(result.ok ? 200 : 502).json(result);
    } catch (error) {
      console.error("Pocketly webhook setup failed:", error?.message || error);
      return res.status(502).json({ ok: false, error: "Webhook registration failed." });
    }
  }
  if (req.method === "GET") return res.status(200).send("Pocketly Telegram webhook is online.");
  if (req.method !== "POST") return res.status(405).send("Method not allowed");

  // Enforce Telegram's webhook secret only when an explicit secret is configured.
  // This preserves compatibility with the existing webhook registration while allowing
  // a secret-token protected registration to be enabled without code changes.
  const configuredSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const receivedSecret = req.headers["x-telegram-bot-api-secret-token"];
  if (configuredSecret && (typeof receivedSecret !== "string" ||
      receivedSecret.length !== configuredSecret.length ||
      !timingSafeEqual(Buffer.from(receivedSecret), Buffer.from(configuredSecret)))) {
    return res.status(401).send("Unauthorized");
  }

  try {
    const update = req.body || {};
    const message = update.message;
    const callback = update.callback_query;
    const sendTelegram = async (method, payload) => {
      const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(payload), signal:AbortSignal.timeout(10000) });
      const result = await response.json();
      if (!response.ok || !result.ok) console.error("Telegram API error:", result.description || response.status);
      return result;
    };
    const messageText = typeof message?.text === "string" ? message.text.trim() : "";
    const startParts = messageText.split(/\s+/);
    if (message?.chat?.id && /^\/start(?:@[^ \t\r\n]+)?$/i.test(startParts[0] || "")) {
      const chatId = message.chat.id;
      const referralCode = /^ref_\d+$/.test(startParts[1] || "") ? startParts[1] : "none";
      const displayName = message.from?.username ? `@${message.from.username}` : (message.from?.first_name || "there");
      const sent = await sendTelegram("sendMessage", {
        chat_id: chatId,
        text: `Hey ${displayName}! 👋 Welcome to Pocketly.\n\nPocketly is a rewards platform where you can earn points by completing community tasks and inviting friends:\n📲 Completing community tasks\n🤝 Inviting friends to join\n\nComplete activities, collect points and request a withdrawal once you reach the minimum requirement.\n\nTap the button below to open Pocketly and get started. 🚀`,
        reply_markup: { inline_keyboard: [
          [{ text: "🚀 Open Pocketly", web_app: { url: referralCode !== "none" ? `${APP_URL}?ref=${encodeURIComponent(referralCode)}` : APP_URL } }],
          [{ text: "💬 Customer Care", url: "https://t.me/Ziranek_op" }]
        ] },
        disable_web_page_preview: true
      });
      if (!sent.ok) console.error("Pocketly /start reply failed:", sent.description || "Unknown Telegram API error");
    }
    if (callback?.data?.startsWith("verify_channel:")) {
      const chatId = callback.message?.chat?.id;
      const userId = callback.from?.id;
      const referralCode = callback.data.split(":")[1] || "none";
      const memberResponse = await fetch(`https://api.telegram.org/bot${token}/getChatMember?chat_id=@pocketlyearn&user_id=${userId}`, { signal: AbortSignal.timeout(10000) });
      const memberData = await memberResponse.json();
      const status = memberData.result?.status;
      const isMember = memberData.ok && (["member", "administrator", "creator"].includes(status) || (status === "restricted" && memberData.result?.is_member === true));
      if (isMember) {
        await sendTelegram("answerCallbackQuery", { callback_query_id: callback.id, text: "Membership verified! Pocketly is unlocked." });
        const appUrl = referralCode !== "none" ? `${APP_URL}?ref=${encodeURIComponent(referralCode)}` : APP_URL;
        await sendTelegram("editMessageText", {
          chat_id: chatId, message_id: callback.message.message_id,
          text: "✅ You're in! Your membership in @Pocketly Earn has been verified. Tap below to open Pocketly.",
          reply_markup: { inline_keyboard: [
            [{ text: "🚀 Open Pocketly", web_app: { url: appUrl } }],
            [{ text: "💬 Customer Care", url: "https://t.me/Ziranek_op" }]
          ] }
        });
      } else {
        await sendTelegram("answerCallbackQuery", { callback_query_id: callback.id, text: "We couldn't find you in @Pocketly Earn. Join the channel first, then verify again.", show_alert: true });
      }
    }
    return res.status(200).send("OK");
  } catch (error) {
    console.error("Pocketly Telegram webhook:", error?.message || error);
    return res.status(200).send("OK");
  }
}
