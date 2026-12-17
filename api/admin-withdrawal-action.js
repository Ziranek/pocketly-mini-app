import crypto from "crypto";
import { createClient } from "@supabase/supabase-js";

function verifyTelegram(initData) {
  if (typeof initData !== "string" || !initData || !process.env.TELEGRAM_BOT_TOKEN) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");

  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;

  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = crypto
    .createHmac("sha256", "WebAppData")
    .update(process.env.TELEGRAM_BOT_TOKEN)
    .digest();

  const calculatedHash = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const received = Buffer.from(hash, "hex");
  const calculated = Buffer.from(calculatedHash, "hex");
  if (received.length !== calculated.length || !crypto.timingSafeEqual(received, calculated)) {
    return null;
  }

  const authDate = Number(params.get("auth_date"));

  const now = Math.floor(Date.now() / 1000);
  if (!authDate || authDate > now + 60 || now - authDate > 3600) {
    return null;
  }

  try {
    return JSON.parse(params.get("user") || "null");
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.TELEGRAM_BOT_TOKEN) return res.status(503).json({ error: "Withdrawal service is temporarily unavailable" });
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const { initData, requestId, action, reason } = req.body || {};
    const admin = verifyTelegram(initData || "");

    if (!admin) {
      return res.status(401).json({ error: "Invalid Telegram session" });
    }

    if (!process.env.ADMIN_TELEGRAM_ID || String(admin.id) !== String(process.env.ADMIN_TELEGRAM_ID)) {
      return res.status(403).json({ error: "Admin access denied" });
    }

    const id = Number(requestId);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid request ID" });
    }

    if (!["approve", "reject", "mark-paid"].includes(action)) {
      return res.status(400).json({ error: "Invalid action" });
    }

    if (action === "reject" && (typeof reason !== "string" || reason.trim().length < 5 || reason.trim().length > 500)) return res.status(400).json({ success: false, error: "A rejection reason of 5-500 characters is required." });

    if (action === "mark-paid") {
      // Conditional update makes this transition one-way and prevents duplicate processing.
      // The points were already deducted when the withdrawal was requested; marking paid
      // must never deduct them again or create another ledger entry.
      const { data, error } = await supabase
        .from("withdrawal_requests")
        .update({ status: "paid" })
        .eq("id", id)
        .eq("status", "approved")
        .select("id,status")
        .maybeSingle();

      if (error) {
        console.error("Withdrawal paid transition failed:", error.message);
        return res.status(500).json({ error: "Unable to mark this withdrawal as paid." });
      }
      if (!data) {
        return res.status(409).json({ error: "Only approved withdrawals can be marked as paid. Refresh the list and check its current status." });
      }
      return res.status(200).json({ success: true, message: "Withdrawal marked as paid." });
    }

    const { error } = await supabase.rpc("process_withdrawal", {
      p_request_id: id,
      p_action: action,
    });

    if (error) {
      console.error("Withdrawal action failed:", error.message);
      return res.status(400).json({ error: error.message });
    }
    if (action === "reject") {
      const { error: auditError } = await supabase.from("admin_action_logs").insert({
        admin_telegram_id: admin.id,
        action: "withdrawal_rejected",
        target_telegram_id: null,
        details: { requestId: id, reason: reason.trim() }
      });
      if (auditError) console.error("Withdrawal rejection audit failed:", auditError.message);
    }

    return res.status(200).json({
      success: true,
      message: action === "approve"
        ? "Withdrawal approved. Mark it as paid only after the transfer is complete."
        : "Withdrawal rejected and points refunded.",
    });
  } catch (error) {
    console.error("Admin action error:", error.message);
    return res.status(500).json({ error: "Internal server error" });
  }
}
