import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function safeCompare(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function collectParams(req) {
  const values = {};
  for (const [key, value] of Object.entries(req.query || {})) {
    if (typeof value === "string") values[key] = value;
    else if (Array.isArray(value) && typeof value[0] === "string") values[key] = value[0];
  }
  if (typeof req.body === "string") {
    for (const [key, value] of new URLSearchParams(req.body).entries()) values[key] = value;
  } else if (req.body && typeof req.body === "object") {
    for (const [key, value] of Object.entries(req.body)) {
      if (typeof value === "string" || typeof value === "number") values[key] = String(value);
    }
  }
  return values;
}

function parseAmount(value) {
  if (typeof value !== "string" || !/^\d{1,8}(?:\.\d{1,6})?$/.test(value)) return null;
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 && amount <= 100000000 ? amount : null;
}

export default async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).send("Method not allowed");
  }
  try {
    const { CLIXWALL_NEW_POSTBACK_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!CLIXWALL_NEW_POSTBACK_SECRET || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).send("Server configuration missing");
    }

    const params = collectParams(req);
    if (!params.secret || !safeCompare(params.secret, CLIXWALL_NEW_POSTBACK_SECRET)) {
      return res.status(403).send("Forbidden");
    }

    if (!/^\d{1,20}$/.test(params.user_id || "")) return res.status(400).send("Invalid user ID");
    const telegramId = Number(params.user_id);
    if (!Number.isSafeInteger(telegramId) || telegramId <= 0) return res.status(400).send("Invalid user ID");

    const transactionId = params.transaction_id;
    if (typeof transactionId !== "string" || !transactionId.trim() || transactionId.length > 200) {
      return res.status(400).send("Invalid transaction ID");
    }

    // ClixWall documents 1 = credit and 2 = reversal for offer/task events.
    // Unknown statuses are rejected; verify the dashboard's test callback before launch.
    if (!["1", "2"].includes(params.status)) return res.status(400).send("Unsupported conversion status");

    // ClixWall's user_payout is already denominated in Pocketly's configured currency (PTS).
    // Prefer it to preserve fractional PTS; use USD conversion only for legacy callbacks.
    const directPoints = params.user_payout ? parseAmount(params.user_payout) : null;
    const payoutUsd = params.user_payout_usd ? parseAmount(params.user_payout_usd) : null;
    if (params.user_payout && directPoints === null) return res.status(400).send("Invalid user payout");
    if (!params.user_payout && payoutUsd === null) return res.status(400).send("Invalid user payout");
    const points = directPoints !== null ? directPoints : payoutUsd * 3000;
    const recordedPayoutUsd = payoutUsd !== null ? payoutUsd : points / 3000;
    if (!Number.isFinite(points) || points <= 0 || points > 100000000) {
      return res.status(400).send("Payout is outside the allowed range");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const [profile, settings] = await Promise.all([
      supabase.from("profiles").select("is_suspended").eq("telegram_id",telegramId).maybeSingle(),
      supabase.from("platform_settings").select("key,value").in("key",["clixwall_enabled","maintenance_mode"])
    ]);
    if (profile.error || settings.error) throw profile.error || settings.error;
    const flags = Object.fromEntries((settings.data || []).map(x => [x.key,x.value]));
    if (profile.data?.is_suspended || flags["clixwall_enabled"] === false || flags.maintenance_mode === true) return res.status(200).send("Reward ignored");
    const { data, error } = await supabase.rpc("process_clixwall_postback", {
      p_telegram_id: telegramId,
      p_transaction_id: transactionId.trim(),
      p_status: params.status,
      p_points: points,
      p_payout_usd: recordedPayoutUsd,
      p_offer_id: params.offer_id || null,
      p_offer_name: params.offer_name || null
    });
    if (error) {
      console.error("ClixWall postback processing failed:", error.message);
      return res.status(500).send("Reward processing failed");
    }
    return res.status(200).send(data?.duplicate ? "Duplicate event" : "OK");
  } catch (error) {
    console.error("ClixWall postback error:", error.message);
    return res.status(500).send("Server error");
  }
}
