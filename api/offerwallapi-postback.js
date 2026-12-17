import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function safeEqual(a, b) {
  const left = Buffer.from(String(a || "").toLowerCase());
  const right = Buffer.from(String(b || "").toLowerCase());
  return left.length === right.length && timingSafeEqual(left, right);
}

function getParams(req) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query || {})) {
    if (typeof value === "string") params.set(key, value);
  }
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    for (const [key, value] of Object.entries(req.body)) {
      if (typeof value === "string" || typeof value === "number") params.set(key, String(value));
    }
  }
  return params;
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).send("Method not allowed");
  }

  try {
    const secret = process.env.OFFERWALLAPI_SECRET_KEY;
    if (!secret || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(503).send("Server configuration missing");
    }

    const params = getParams(req);
    const subId = params.get("subid") || params.get("sub_id") || params.get("userid") || params.get("user_id");
    const transactionId = params.get("transid") || params.get("transaction_id") || params.get("transactionid");
    const rewardRaw = params.get("reward");
    const signature = params.get("signature") || params.get("hash");
    const status = params.get("status") || "1";

    if (!subId || !transactionId || !rewardRaw || !signature) {
      return res.status(400).send("Missing required postback fields");
    }
    if (!/^[0-9]+(?:\\.[0-9]+)?$/.test(rewardRaw) || transactionId.length > 200 || subId.length > 200) {
      return res.status(400).send("Invalid postback values");
    }

    // OfferwallAPI documents MD5(subid + transid + reward + secretkey).
    const expected = createHash("md5").update(subId + transactionId + rewardRaw + secret).digest("hex");
    if (!safeEqual(signature, expected)) return res.status(403).send("Invalid signature");

    // Dashboard test callbacks use a non-Telegram test SUB ID and are explicitly
    // marked as tests by their transaction ID. They must never credit a real wallet.
    if (subId === "test_user" || transactionId.startsWith("test-")) {
      return res.status(200).send("ok");
    }

    if (!/^\\d{1,20}$/.test(subId)) return res.status(400).send("Invalid user ID");
    const telegramId = Number(subId);
    if (!Number.isSafeInteger(telegramId) || telegramId <= 0) return res.status(400).send("Invalid user ID");
    if (!["1", "2"].includes(status)) return res.status(400).send("Invalid status");

    const payoutUsdRaw = params.get("payout") || params.get("payout_usd") || "0";
    const payoutUsd = Number(payoutUsdRaw);
    if (!Number.isFinite(payoutUsd) || payoutUsd < 0) return res.status(400).send("Invalid payout");
    const points = Math.round(Number(rewardRaw));
    if (!Number.isSafeInteger(points) || points <= 0 || points > 100000000) return res.status(400).send("Invalid reward");

    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { error } = await supabase.rpc("process_offerwallapi_postback", {
      p_telegram_id: telegramId,
      p_transaction_id: transactionId,
      p_status: status,
      p_points: points,
      p_payout_usd: payoutUsd,
      p_offer_name: params.get("offer_name") || params.get("offername") || null,
      p_offer_type: params.get("offer_type") || params.get("offertype") || null,
      p_country: params.get("country") || null
    });
    if (error) {
      console.error("OfferwallAPI postback processing failed:", error.message);
      return res.status(500).send("Reward processing failed");
    }
    return res.status(200).send("ok");
  } catch (error) {
    console.error("OfferwallAPI postback error:", error.message);
    return res.status(500).send("Server error");
  }
}
