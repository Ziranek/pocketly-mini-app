import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

function verifyTelegram(initData, botToken) {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  params.delete("hash");
  const dataCheckString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`).join("\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const calculatedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  const left = Buffer.from(calculatedHash, "hex");
  const right = Buffer.from(hash, "hex");
  if (left.length !== right.length || !crypto.timingSafeEqual(left, right)) return null;
  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now() / 1000);
  if (!authDate || authDate > now + 60 || now - authDate > 86400) return null;
  try { return JSON.parse(params.get("user")); } catch { return null; }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  let stage = "configuration";
  try {
    const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, TELEGRAM_BOT_TOKEN } = process.env;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !TELEGRAM_BOT_TOKEN) {
      console.error("Pocketly activity configuration is incomplete");
      return res.status(500).json({ success: false, error: "Wallet history is temporarily unavailable" });
    }

    stage = "telegram_verification";
    const user = verifyTelegram(req.body?.initData, TELEGRAM_BOT_TOKEN);
    if (!user?.id || !Number.isSafeInteger(user.id)) {
      return res.status(401).json({ success: false, error: "Telegram verification failed" });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    stage = "wallet_ledger";
    const { data: ledgerRows, error: ledgerError } = await supabase
      .from("wallet_transactions")
      .select("id, transaction_type, points, reference_id, created_at")
      .eq("telegram_id", user.id)
      .order("created_at", { ascending: false })
      .limit(200);
    if (ledgerError) throw Object.assign(new Error(ledgerError.message), { code: ledgerError.code });

    // These two sources enrich the ledger but must not make the wallet history
    // disappear if an optional history query is temporarily unavailable.
    const [withdrawalsResult, referralsResult] = await Promise.all([
      supabase.from("withdrawal_requests").select("id, status").eq("telegram_id", user.id),
      supabase.from("referrals").select("referred_telegram_id, created_at")
        .eq("referrer_telegram_id", user.id)
        .order("created_at", { ascending: false }).limit(100)
    ]);

    if (withdrawalsResult.error) {
      console.error("Pocketly activity withdrawal status query failed:", withdrawalsResult.error.message);
    }
    if (referralsResult.error) {
      console.error("Pocketly activity referral query failed:", referralsResult.error.message);
    }

    const withdrawalStatuses = new Map(
      (withdrawalsResult.data || []).map(row => [String(row.id), row.status])
    );
    const labels = {
      ad_reward: ["ads", "Advertisement reward"],
      task_reward: ["tasks", "Task completion reward"],
      clixwall_reward: ["tasks", "Offerwall task reward"],
      clixwall_reversal: ["tasks", "ClixWall reward reversal"],
      offerwall_reward: ["tasks", "Offerwall.me reward"],
      offerwall_reversal: ["tasks", "Offerwall.me reward reversal"],
      referral_reward: ["referrals", "Referral reward"],
      withdrawal: ["withdrawals", "Withdrawal request"],
      withdrawal_refund: ["withdrawals", "Withdrawal refund"],
      admin_adjustment: ["all", "Wallet adjustment"]
    };

    const ledger = (ledgerRows || []).map(row => {
      const [type, title] = labels[row.transaction_type] || ["all", "Wallet transaction"];
      const withdrawalId = String(row.reference_id || "").match(/^withdrawal(?:_refund)?:([0-9]+)$/)?.[1];
      const status = withdrawalId ? withdrawalStatuses.get(withdrawalId) : null;
      return {
        id: `wallet-${row.id}`,
        type,
        title,
        points: Number(row.points) || 0,
        created_at: row.created_at,
        statusLabel: row.transaction_type === "withdrawal_refund"
          ? "Refunded"
          : (status ? status.replace(/_/g, " ") : "Completed")
      };
    });

    const referralJoins = (referralsResult.data || []).map(row => ({
      id: `referral-join-${row.referred_telegram_id}`,
      type: "referrals",
      title: "Referral joined",
      points: 0,
      created_at: row.created_at,
      statusLabel: "Joined · Qualification in progress"
    }));

    const activity = [...ledger, ...referralJoins]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return res.status(200).json({ success: true, activity });
  } catch (error) {
    console.error("Pocketly activity API error:", {
      stage,
      code: error?.code || null,
      message: error?.message || String(error)
    });
    return res.status(500).json({
      success: false,
      error: "Unable to retrieve your wallet history"
    });
  }
}
