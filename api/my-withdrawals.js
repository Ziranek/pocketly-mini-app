import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function verifyTelegram(initData, botToken) {
  if (!initData || !botToken) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;

  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const calculatedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const a = Buffer.from(calculatedHash, "hex");
  const b = Buffer.from(hash, "hex");

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  const authDate = Number(params.get("auth_date"));
  if (!authDate || Math.floor(Date.now() / 1000) - authDate > 86400) {
    return null;
  }

  try {
    return JSON.parse(params.get("user"));
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const { initData } = req.body || {};
    const user = verifyTelegram(initData, process.env.TELEGRAM_BOT_TOKEN);

    if (!user?.id) {
      return res.status(401).json({ success: false, error: "Telegram verification failed" });
    }

    const { data, error } = await supabase
      .from("withdrawal_requests")
      .select("id, points, payout_method, status, created_at")
      .eq("telegram_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("User withdrawal history query error:", error);
      return res.status(500).json({
        success: false,
        error: "Unable to retrieve your withdrawal history"
      });
    }

    return res.status(200).json({ success: true, requests: data || [] });
  } catch (error) {
    console.error("User withdrawal history API error:", error);
    return res.status(500).json({
      success: false,
      error: "Unable to retrieve your withdrawal history"
    });
  }
}
