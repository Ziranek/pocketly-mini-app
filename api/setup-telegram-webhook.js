import { createHmac } from "node:crypto";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(500).json({ error: "TELEGRAM_BOT_TOKEN is missing in Vercel environment variables." });
  const webhookUrl = "https://pocketly-mini-app.vercel.app/api/telegram-webhook";
  const secret = createHmac("sha256", token).update("pocketly-telegram-webhook-v1").digest("hex");
  const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ url: webhookUrl, secret_token: secret, allowed_updates: ["message"], drop_pending_updates: false })
  });
  const result = await response.json();
  if (!response.ok || !result.ok) return res.status(502).json({ error: result.description || "Telegram webhook setup failed." });
  return res.status(200).json({ success: true, message: "Pocketly /start welcome message is now configured.", webhook: webhookUrl });
}
