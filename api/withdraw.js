
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

function verifyTelegram(initData, botToken) {
  if (typeof initData !== "string" || !initData || typeof botToken !== "string" || !botToken) return null;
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
  if (!Number.isFinite(authDate) || authDate <= 0 || authDate > now + 60 || now - authDate > 86400) return null;
  try { return JSON.parse(params.get("user") || "null"); } catch { return null; }
}


function safeEqual(a, b) {
  const left = Buffer.from(String(a || "").toLowerCase());
  const right = Buffer.from(String(b || "").toLowerCase());
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function getOfferwallParams(req) {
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

async function handleOfferwallApiPostback(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).send("Method not allowed");
  }
  try {
    const secret = process.env.OFFERWALLAPI_SECRET_KEY;
    if (!secret || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(503).send("Server configuration missing");
    }
    const params = getOfferwallParams(req);
    const subId = params.get("subId") || params.get("subid") || params.get("sub_id") || params.get("userid") || params.get("user_id");
    const transactionId = params.get("transId") || params.get("transid") || params.get("transaction_id") || params.get("transactionid");
    const rewardRaw = params.get("reward");
    const signature = params.get("signature") || params.get("hash");
    const signature2 = params.get("signature2");
    const status = params.get("status") || "1";
    if (!subId || !transactionId || !rewardRaw || (!signature && !signature2)) return res.status(400).send("Missing required postback fields");
    if (!/^[0-9]+(?:\\.[0-9]+)?$/.test(rewardRaw) || transactionId.length > 200 || subId.length > 200) return res.status(400).send("Invalid postback values");

    // Prefer HMAC-SHA256; retain MD5 fallback for legacy OfferwallAPI deliveries.
    const signedPayload = subId + transactionId + rewardRaw;
    const expectedHmac = crypto.createHmac("sha256", secret).update(signedPayload).digest("hex");
    const validHmac = signature2 && safeEqual(signature2, expectedHmac);
    const expectedMd5 = crypto.createHash("md5").update(signedPayload + secret).digest("hex");
    const validMd5 = signature && safeEqual(signature, expectedMd5);
    if (!validHmac && !validMd5) return res.status(403).send("Invalid signature");
    if (!["1", "2"].includes(status)) return res.status(400).send("Invalid status");

    // Test deliveries must never credit a real wallet.
    if (params.get("debug") === "1" || subId === "test_user" || transactionId.startsWith("test-")) return res.status(200).send("ok");

    if (!/^\\d{1,20}$/.test(subId)) return res.status(400).send("Invalid user ID");
    const telegramId = Number(subId);
    if (!Number.isSafeInteger(telegramId) || telegramId <= 0) return res.status(400).send("Invalid user ID");
    const payoutUsd = Number(params.get("payout") || params.get("payout_usd") || "0");
    if (!Number.isFinite(payoutUsd) || payoutUsd < 0) return res.status(400).send("Invalid payout");
    const points = Number(rewardRaw);
    if (!Number.isFinite(points) || points <= 0 || points > 100000000 || !Number.isInteger(points * 100)) return res.status(400).send("Invalid reward");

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

export default async function handler(req, res) {
  if (req.query?.action === "offerwallapi-postback") return handleOfferwallApiPostback(req, res);
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.TELEGRAM_BOT_TOKEN) return res.status(503).json({ success: false, error: "Withdrawal service is temporarily unavailable" });
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const { initData, points, payoutMethod, payoutDetails } =
      req.body || {};

    if (!initData) {
      return res.status(401).json({
        success: false,
        error: "Telegram verification required"
      });
    }

    const user = verifyTelegram(
      initData,
      process.env.TELEGRAM_BOT_TOKEN
    );

    if (!user?.id) {
      return res.status(401).json({
        success: false,
        error: "Invalid Telegram verification"
      });
    }

    if (req.body?.action === "offerwallapi-task-feed" || req.body?.action === "offerwallapi-task-submit") {
      const apiKey = process.env.OFFERWALLAPI_API_KEY;
      const bearer = process.env.OFFERWALLAPI_BEARER_TOKEN;
      if (!apiKey || !bearer) return res.status(503).json({ success: false, error: "OfferwallAPI is not fully configured." });
      const { data: member, error: memberError } = await supabase.from("profiles").select("is_suspended").eq("telegram_id", user.id).maybeSingle();
      if (memberError) throw memberError;
      if (member?.is_suspended) return res.status(403).json({ success: false, error: "Your account is suspended." });
      const forwarded = req.headers["x-vercel-forwarded-for"] || req.headers["x-forwarded-for"] || "";
      const userIp = String(Array.isArray(forwarded) ? forwarded[0] : forwarded).split(",")[0].trim();
      if (!/^\\d{1,3}(?:\\.\\d{1,3}){3}$/.test(userIp)) return res.status(400).json({ success: false, error: "We could not verify your network address. Please try again." });
      const endpoint = `https://offerwallapi.com/task-api/${encodeURIComponent(apiKey)}/${encodeURIComponent(String(user.id))}/${encodeURIComponent(userIp)}`;
      if (req.body.action === "offerwallapi-task-feed") {
        const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${bearer}` }, signal: AbortSignal.timeout(15000) });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || String(result.status) !== "200") {
          console.error("OfferwallAPI task feed:", response.status, result.message || "Unknown response");
          return res.status(response.status >= 400 && response.status < 600 ? response.status : 502).json({ success: false, error: result.message || "Could not load partner tasks." });
        }
        return res.status(200).json({ success: true, tasks: Array.isArray(result.data) ? result.data : [] });
      }
      const taskId = String(req.body.taskId || "").trim();
      const proof = String(req.body.proof || "").trim();
      const ticket = typeof req.body.ticket === "string" ? req.body.ticket : "";
      if (!taskId || taskId.length > 200 || !proof || proof.length > 2000) return res.status(400).json({ success: false, error: "Enter the required proof before submitting." });
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, proof, ...(ticket ? { ticket } : {}) }),
        signal: AbortSignal.timeout(15000)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || String(result.status) !== "200") {
        return res.status(response.status >= 400 && response.status < 600 ? response.status : 400).json({ success: false, error: result.message || "Task proof could not be submitted." });
      }
      return res.status(200).json({ success: true, message: result.message || "Submitted for review." });
    }

    if (req.body?.action === "bank-details") {
      const db = supabase;
      if (req.body.operation === "load") {
        const { data, error } = await db.from("saved_bank_accounts").select("bank_name,account_name,account_number").eq("telegram_id", user.id).maybeSingle();
        if (error) throw error;
        return res.status(200).json({ success: true, details: data || null });
      }
      if (req.body.operation === "save") {
        const bankName=String(req.body.bankName||"").trim(), accountName=String(req.body.accountName||"").trim(), accountNumber=String(req.body.accountNumber||"").trim();
        if(!bankName||bankName.length>100||!accountName||accountName.length>150||!/^[0-9]{10}$/.test(accountNumber)) return res.status(400).json({success:false,error:"Enter a valid bank, account name and 10-digit account number."});
        const {data:existing,error:lookupError}=await db.from("saved_bank_accounts").select("telegram_id").eq("telegram_id",user.id).maybeSingle();
        if(lookupError) throw lookupError;
        if(existing) return res.status(200).json({success:true,locked:true});
        const {error}=await db.from("saved_bank_accounts").insert({telegram_id:user.id,bank_name:bankName,account_name:accountName,account_number:accountNumber});
        if(error && error.code !== "23505") throw error;
        return res.status(200).json({success:true,locked:true});
      }
      return res.status(400).json({success:false,error:"Invalid bank details action"});
    }

    const [profileResult, settingsResult] = await Promise.all([
      supabase.from("profiles").select("is_suspended").eq("telegram_id",user.id).maybeSingle(),
      supabase.from("platform_settings").select("key,value").in("key",["maintenance_mode","bank_min_withdrawal_points","usdt_min_withdrawal_points"])
    ]);
    if(profileResult.error||settingsResult.error) throw profileResult.error||settingsResult.error;
    if(profileResult.data?.is_suspended) return res.status(403).json({success:false,error:"Your account is suspended. Contact customer care."});
    const flags=Object.fromEntries((settingsResult.data||[]).map(x=>[x.key,x.value]));
    if(flags.maintenance_mode===true) return res.status(503).json({success:false,error:"Withdrawals are temporarily paused for maintenance."});
    const allowedMethods = ["Bank Transfer", "USDT (BNB Chain)"];

    if (typeof payoutMethod !== "string" || !allowedMethods.includes(payoutMethod)) {
      return res.status(400).json({
        success: false,
        error: "Invalid payout method"
      });
    }

    const configuredMinimum = payoutMethod === "USDT (BNB Chain)" ? flags.usdt_min_withdrawal_points : flags.bank_min_withdrawal_points;
    const minimumPoints = Number(configuredMinimum ?? (payoutMethod === "USDT (BNB Chain)" ? 3000 : 2000));
    const requestedPoints = Number(points);

    if (!Number.isSafeInteger(requestedPoints) || requestedPoints < minimumPoints) {
      return res.status(400).json({
        success: false,
        error: `Minimum ${payoutMethod === "USDT (BNB Chain)" ? "USDT" : "bank"} withdrawal is ${minimumPoints} points`
      });
    }

    if (typeof payoutDetails !== "string" || payoutDetails.trim().length > 500) {
      return res.status(400).json({
        success: false,
        error: "Please provide valid payment details"
      });
    }

    if (payoutMethod === "USDT (BNB Chain)") {
      const address = payoutDetails.trim();
      if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
        return res.status(400).json({
          success: false,
          error: "Enter a valid BNB Smart Chain (BEP20) wallet address."
        });
      }
    } else if (payoutDetails.trim().length < 5) {
      return res.status(400).json({
        success: false,
        error: "Please provide valid bank details"
      });
    }

    const { data, error } = await supabase.rpc(
      "request_withdrawal",
      {
        p_telegram_id: user.id,
        p_points: requestedPoints,
        p_payout_method: payoutMethod,
        p_payout_details: payoutDetails.trim()
      }
    );

    if (error) {
      console.error("Withdrawal request error:", error);

      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    return res.status(200).json({
      success: true,
      requestId: data,
      status: "pending",
      message: "Your withdrawal request has been submitted."
    });
  } catch (error) {
    console.error("Withdrawal API error:", error);

    return res.status(500).json({
      success: false,
      error: "Unable to process withdrawal right now."
    });
  }
}
