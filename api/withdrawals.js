import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

function verifyTelegram(initData, botToken) {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  params.delete("hash");
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const calculatedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  const received = Buffer.from(hash, "hex");
  const calculated = Buffer.from(calculatedHash, "hex");
  if (received.length !== calculated.length || !crypto.timingSafeEqual(received, calculated)) return null;
  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);
  if (!authDate || authDate > now + 60 || now - authDate > 86400) return null;
  try { return JSON.parse(params.get("user") || "null"); } catch { return null; }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }
  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ success: false, error: "Withdrawal service is temporarily unavailable" });
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const { initData, scope } = req.body || {};
    const user = verifyTelegram(initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user?.id) {
      return res.status(401).json({ success: false, error: "Telegram verification failed" });
    }

    if (scope === "admin") {
      if (!process.env.ADMIN_TELEGRAM_ID || String(user.id) !== String(process.env.ADMIN_TELEGRAM_ID)) {
        return res.status(403).json({ success: false, error: "Admin access denied" });
      }
      const { data, error } = await supabase
        .from("withdrawal_requests")
        .select("id, telegram_id, points, payout_method, payout_details, status, created_at")
        .order("created_at", { ascending: false });
      if (error) {
        console.error("Admin withdrawal query error:", error);
        return res.status(500).json({ success: false, error: "Unable to retrieve withdrawal requests" });
      }
      const ids=[...new Set((data||[]).map(x=>String(x.telegram_id)))];
      const {data:members,error:memberError}=ids.length?await supabase.from("profiles").select("telegram_id,first_name,last_name,username").in("telegram_id",ids):{data:[],error:null};
      if(memberError) throw memberError;
      const memberMap=new Map((members||[]).map(m=>[String(m.telegram_id),m]));
      const requests=(data||[]).map(x=>({...x,member:memberMap.get(String(x.telegram_id))||null}));
      return res.status(200).json({ success: true, requests });
    }

    if (scope !== "member") {
      return res.status(400).json({ success: false, error: "Invalid withdrawal request scope" });
    }
    const { data, error } = await supabase
      .from("withdrawal_requests")
      .select("id, points, payout_method, status, created_at")
      .eq("telegram_id", user.id)
      .order("created_at", { ascending: false });
    if (error) {
      console.error("User withdrawal history query error:", error);
      return res.status(500).json({ success: false, error: "Unable to retrieve your withdrawal history" });
    }
    return res.status(200).json({ success: true, requests: data || [] });
  } catch (error) {
    console.error("Withdrawal API error:", error);
    return res.status(500).json({ success: false, error: "Unable to process withdrawal request" });
  }
}
