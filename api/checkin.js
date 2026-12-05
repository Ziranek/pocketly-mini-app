import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function verifyTelegram(initData, token) {
  const params = new URLSearchParams(initData || "");
  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  params.delete("hash");
  const data = [...params.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const calculated = createHmac("sha256", secret).update(data).digest();
  const received = Buffer.from(hash, "hex");
  if (received.length !== calculated.length || !timingSafeEqual(received, calculated)) return null;
  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate > now + 60 || now - authDate > 86400) return null;
  try { return JSON.parse(params.get("user") || "null"); } catch { return null; }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ success: false, error: "Method not allowed" });
  try {
    const { TELEGRAM_BOT_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!TELEGRAM_BOT_TOKEN || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({ success: false, error: "Server configuration is incomplete" });
    }
    const user = verifyTelegram(req.body?.initData, TELEGRAM_BOT_TOKEN);
    if (!user || !Number.isSafeInteger(user.id)) return res.status(401).json({ success: false, error: "Telegram verification failed" });
    const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    if (req.body?.action === "status") {\n      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());\n      const { data, error } = await db.from("daily_checkins").select("checkin_date,streak_day").eq("telegram_id", user.id).order("checkin_date", { ascending: false }).limit(1);\n      if (error) throw error;\n      const last = data?.[0];\n      const claimedToday = last?.checkin_date === today;\n      const yesterday = new Date(Date.parse(today + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);\n      const streak = last && (claimedToday || last.checkin_date === yesterday) ? Number(last.streak_day) : 0;\n      return res.status(200).json({ success: true, streak, claimedToday });\n    }\n    const { data, error } = await db.rpc("claim_daily_checkin", { p_telegram_id: user.id });\n    if (error) throw error;\n    return res.status(200).json(data);
  } catch (error) {
    console.error("Pocketly daily check-in:", error.message);
    return res.status(500).json({ success: false, error: "Could not process your daily check-in. Please try again." });
  }
}
