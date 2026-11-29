import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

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
  const a = Buffer.from(calculatedHash, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const authDate = Number(params.get("auth_date"));
  if (!authDate || authDate > Math.floor(Date.now() / 1000) + 60 ||
      Math.floor(Date.now() / 1000) - authDate > 86400) return null;
  try { return JSON.parse(params.get("user")); } catch { return null; }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ success: false, error: "Method not allowed" });
  try {
    const user = verifyTelegram(req.body?.initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user?.id) return res.status(401).json({ success: false, error: "Telegram verification failed" });

    const [ledgerResult, withdrawalsResult, referralsResult] = await Promise.all([
      supabase.from("wallet_transactions")
        .select("id, transaction_type, points, reference_id, created_at")
        .eq("telegram_id", user.id).order("created_at", { ascending: false }).limit(200),
      supabase.from("withdrawal_requests")
        .select("id, status").eq("telegram_id", user.id),
      supabase.from("referrals")
        .select("referred_telegram_id, created_at")
        .eq("referrer_telegram_id", user.id).order("created_at", { ascending: false }).limit(100)
    ]);
    if (ledgerResult.error) throw ledgerResult.error;
    if (withdrawalsResult.error) throw withdrawalsResult.error;
    if (referralsResult.error) throw referralsResult.error;

    const withdrawalStatuses = new Map((withdrawalsResult.data || []).map(row => [String(row.id), row.status]));
    const labels = {
      ad_reward: ["ads", "Advertisement reward"],
      task_reward: ["tasks", "Task completion reward"],
      referral_reward: ["referrals", "Referral reward"],
      withdrawal: ["withdrawals", "Withdrawal request"],
      withdrawal_refund: ["withdrawals", "Withdrawal refund"]
    };
    const ledger = (ledgerResult.data || []).map(row => {
      const [type, title] = labels[row.transaction_type] || ["all", "Wallet transaction"];
      const withdrawalId = String(row.reference_id || "").match(/^withdrawal(?:_refund)?:([0-9]+)$/)?.[1];
      const status = withdrawalId ? withdrawalStatuses.get(withdrawalId) : null;
      return {
        id: `wallet-${row.id}`, type, title,
        points: Number(row.points) || 0,
        created_at: row.created_at,
        statusLabel: row.transaction_type === "withdrawal_refund" ? "Refunded" : (status ? status.replace(/_/g, " ") : "Completed")
      };
    });

    // Keep referral registrations visible as non-monetary events; actual referral
    // bonuses are represented separately by their wallet ledger entries.
    const referralJoins = (referralsResult.data || []).map(row => ({
      id: `referral-join-${row.referred_telegram_id}`,
      type: "referrals", title: "Referral joined", points: 0,
      created_at: row.created_at, statusLabel: "Joined · Qualification in progress"
    }));

    const activity = [...ledger, ...referralJoins]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return res.status(200).json({ success: true, activity });
  } catch (error) {
    console.error("Pocketly activity API error:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve your wallet history" });
  }
}
