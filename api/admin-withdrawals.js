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

  if (
    !authDate ||
    Math.floor(Date.now() / 1000) - authDate > 86400
  ) {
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
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  try {
    const { initData } = req.body || {};

    const admin = verifyTelegram(
      initData,
      process.env.TELEGRAM_BOT_TOKEN
    );

    if (!admin?.id) {
      return res.status(401).json({
        success: false,
        error: "Telegram verification failed"
      });
    }

    if (
      String(admin.id) !==
      String(process.env.ADMIN_TELEGRAM_ID)
    ) {
      return res.status(403).json({
        success: false,
        error: "Admin access denied"
      });
    }

    const { data, error } = await supabase
      .from("withdrawal_requests")
      .select(
        "id, telegram_id, points, payout_method, payout_details, status, created_at"
      )
      .eq("status", "pending")
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Admin withdrawal query error:", error);

      return res.status(500).json({
        success: false,
        error: "Unable to retrieve withdrawal requests"
      });
    }

    return res.status(200).json({
      success: true,
      withdrawals: data || []
    });

  } catch (error) {
    console.error("Admin API error:", error);

    return res.status(500).json({
      success: false,
      error: "Unable to process admin request"
    });
  }
}
