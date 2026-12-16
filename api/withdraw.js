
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

export default async function handler(req, res) {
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
