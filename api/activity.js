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

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = crypto.createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();
  const calculatedHash = crypto.createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const a = Buffer.from(calculatedHash, "hex");
  const b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  const authDate = Number(params.get("auth_date"));
  if (!authDate || authDate > Math.floor(Date.now() / 1000) + 60 ||
      Math.floor(Date.now() / 1000) - authDate > 86400) return null;

  try { return JSON.parse(params.get("user")); } catch { return null; }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const user = verifyTelegram(req.body?.initData, process.env.TELEGRAM_BOT_TOKEN);
    if (!user?.id) {
      return res.status(401).json({ success: false, error: "Telegram verification failed" });
    }

    // Load each history category independently. A problem in referrals or
    // withdrawals must not prevent the user's ad rewards from appearing.
    const [adsResult, referralsResult, withdrawalsResult] = await Promise.all([
      supabase.from("reward_events")
        .select("event_id, points, status, created_at")
        .eq("telegram_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("referrals")
        .select("referred_telegram_id, created_at")
        .eq("referrer_telegram_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("withdrawal_requests")
        .select("id, points, status, created_at")
        .eq("telegram_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100)
    ]);

    if (adsResult.error) {
      console.error("Pocketly ad activity query error:", adsResult.error);
      return res.status(500).json({
        success: false,
        error: "Unable to load ad reward history right now"
      });
    }
    if (referralsResult.error) {
      console.error("Pocketly referral activity query error:", referralsResult.error);
    }
    if (withdrawalsResult.error) {
      console.error("Pocketly withdrawal activity query error:", withdrawalsResult.error);
    }

    const ads = (adsResult.data || []).map(row => {
      const status = String(row.status || "pending").toLowerCase();
      const credited = status === "credited";
      const isTask = String(row.event_id || "").startsWith("task_");
      return {
        id: `reward-${row.event_id}`,
        type: isTask ? "tasks" : "ads",
        title: isTask ? "Task completion reward" : "Advertisement reward",
        points: credited ? (Number(row.points) || 0) : 0,
        created_at: row.created_at,
        statusLabel: credited ? "Credited" : status.replace(/_/g, " ")
      };
    });

    const referrals = (referralsResult.data || []).map(row => ({
      id: `referral-${row.referred_telegram_id}`,
      type: "referrals",
      title: "Referral joined",
      points: 0,
      created_at: row.created_at,
      statusLabel: "Joined · Qualification in progress"
    }));

    const withdrawals = (withdrawalsResult.data || []).map(row => ({
      id: `withdrawal-${row.id}`,
      type: "withdrawals",
      title: "Withdrawal request",
      points: -(Number(row.points) || 0),
      created_at: row.created_at,
      statusLabel: String(row.status || "submitted").replace(/_/g, " ")
    }));

    const activity = [...ads, ...referrals, ...withdrawals]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return res.status(200).json({ success: true, activity });
  } catch (error) {
    console.error("Pocketly activity API error:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve your activity" });
  }
}
