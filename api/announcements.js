import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function verifyTelegram(initData, botToken) {
  if (typeof initData !== "string" || !initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  params.delete("hash");
  const check = [...params.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `${k}=${v}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const calculated = createHmac("sha256", secret).update(check).digest();
  const received = Buffer.from(hash, "hex");
  if (received.length !== calculated.length || !timingSafeEqual(received, calculated)) return null;
  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now()/1000);
  if (!Number.isFinite(authDate) || authDate > now + 60 || now - authDate > 86400) return null;
  try {
    const user = JSON.parse(params.get("user") || "null");
    return Number.isSafeInteger(user?.id) ? user : null;
  } catch { return null; }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ success:false, error:"Method not allowed" });
  try {
    const { TELEGRAM_BOT_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!TELEGRAM_BOT_TOKEN || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ success:false, error:"Announcement service is unavailable" });
    const user = verifyTelegram(req.body?.initData, TELEGRAM_BOT_TOKEN);
    if (!user) return res.status(401).json({ success:false, error:"Telegram verification failed" });
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth:{ persistSession:false, autoRefreshToken:false } });
    const { data, error } = await supabase.from("platform_announcements")
      .select("id,title,message,created_at,expires_at")
      .eq("is_active", true)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .order("created_at", { ascending:false })
      .limit(20);
    if (error) throw error;
    return res.status(200).json({ success:true, announcements:data || [] });
  } catch (error) {
    console.error("Pocketly announcements API:", error?.message || error);
    return res.status(500).json({ success:false, error:"Could not load announcements" });
  }
}
