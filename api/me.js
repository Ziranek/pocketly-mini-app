
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function verifyTelegramInitData(initData, botToken) {
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash");

  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) {
    return null;
  }

  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = createHmac("sha256", "WebAppData")
    .update(botToken)
    .digest();

  const calculatedHash = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest();

  const receivedBuffer = Buffer.from(receivedHash, "hex");

  if (
    receivedBuffer.length !== calculatedHash.length ||
    !timingSafeEqual(receivedBuffer, calculatedHash)
  ) {
    return null;
  }

  const authDate = Number(params.get("auth_date"));

  if (
    !Number.isFinite(authDate) ||
    authDate > Math.floor(Date.now() / 1000) + 60 ||
    Math.floor(Date.now() / 1000) - authDate > 86400
  ) {
    return null;
  }

  try {
    return {
      user: JSON.parse(params.get("user") || "null"),
      startParam: params.get("start_param")
    };
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      TELEGRAM_BOT_TOKEN,
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY
    } = process.env;

    if (!TELEGRAM_BOT_TOKEN) {
      return res.status(500).json({
        error: "Telegram bot configuration is incomplete"
      });
    }

    const initData = req.body?.initData;
    const referralCode = typeof req.body?.referralCode === "string" ? req.body.referralCode : null;

    if (typeof initData !== "string" || !initData) {
      return res.status(400).json({ error: "Telegram data is missing" });
    }

    const verified = verifyTelegramInitData(
      initData,
      TELEGRAM_BOT_TOKEN
    );

    const user = verified?.user;

    if (!user || !Number.isSafeInteger(user.id)) {
      return res.status(401).json({
        error: "Telegram verification failed"
      });
    }

    if (req.body?.action === "channel-status") {
      const membershipResponse = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getChatMember?chat_id=@pocketlyearn&user_id=${user.id}`, { signal: AbortSignal.timeout(10000) });
      const membershipResult = await membershipResponse.json();
      if (!membershipResponse.ok || !membershipResult.ok) {
        const description = String(membershipResult.description || "Telegram membership lookup failed");
        console.error("Pocketly channel membership check:", description);
        const lower = description.toLowerCase();
        let message = "Telegram could not check your membership. Please retry in a moment.";
        if (lower.includes("chat_admin_required") || lower.includes("not enough rights")) {
          message = "Pocketly's verification bot needs administrator access in @pocketlyearn. Contact support so the bot can be added as an admin.";
        } else if (lower.includes("chat not found")) {
          message = "Telegram cannot find @pocketlyearn. The channel username or bot access needs to be corrected.";
        } else if (lower.includes("user not found") || lower.includes("user_id_invalid")) {
          message = "Telegram could not find this account in the channel. Join @pocketlyearn using this same Telegram account, then retry.";
        }
        return res.status(503).json({ success: false, error: message });
      }
      const status = membershipResult.result?.status;
      const isMember = ["member", "administrator", "creator"].includes(status) || (status === "restricted" && membershipResult.result?.is_member === true);
      return res.status(200).json({ success: true, isMember, status: status || "unknown" });
    }

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).json({
        error: "Database configuration is incomplete"
      });
    }

    const supabase = createClient(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false
        }
      }
    );

    if (req.body?.action === "announcements") {
      const { data, error } = await supabase.from("platform_announcements")
        .select("id,title,message,is_active,created_at,expires_at")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) {
        console.error("Pocketly announcements:", error.message);
        return res.status(500).json({ success: false, error: "Could not load announcements" });
      }
      const now = Date.now();
      const active = (data || []).filter(item =>
        item.is_active === true && (!item.expires_at || new Date(item.expires_at).getTime() > now)
      );
      return res.status(200).json({ success: true, announcements: active });
    }

    if (req.body?.action === "achievements") {
      const [ads, tasks, checkins, referrals, withdrawals] = await Promise.all([
        supabase.from("reward_events").select("id", { count: "exact", head: true }).eq("telegram_id", user.id).eq("status", "credited"),
        supabase.from("wallet_transactions").select("id", { count: "exact", head: true }).eq("telegram_id", user.id).eq("transaction_type", "task_reward").gt("points", 0),
        supabase.from("daily_checkins").select("streak_day").eq("telegram_id", user.id),
        supabase.from("referrals").select("id", { count: "exact", head: true }).eq("referrer_telegram_id", user.id),
        supabase.from("withdrawal_requests").select("id", { count: "exact", head: true }).eq("telegram_id", user.id).eq("status", "paid")
      ]);
      const failed = [ads, tasks, checkins, referrals, withdrawals].find(result => result.error);
      if (failed) {
        console.error("Pocketly achievements:", failed.error.message);
        return res.status(500).json({ success: false, error: "Could not load achievements" });
      }
      return res.status(200).json({
        success: true,
        stats: {
          ads: ads.count || 0,
          tasks: tasks.count || 0,
          checkins: checkins.data?.length || 0,
          bestStreak: Math.max(0, ...(checkins.data || []).map(row => Number(row.streak_day) || 0)),
          referrals: referrals.count || 0,
          withdrawals: withdrawals.count || 0
        }
      });
    }

    // Daily check-in actions share this verified endpoint to stay within Vercel Hobby's function limit.
    if (req.body?.action === "checkin_status") {
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
      const { data, error } = await supabase.from("daily_checkins").select("checkin_date,streak_day").eq("telegram_id", user.id).order("checkin_date", { ascending: false }).limit(7);
      if (error) {
        console.error("Pocketly check-in status:", error.message);
        return res.status(500).json({ success: false, error: "Could not load check-in status" });
      }
      const last = data?.[0];
      const claimedToday = last?.checkin_date === today;
      const yesterday = new Date(Date.parse(today + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
      const activeStreak = Boolean(last && (claimedToday || last.checkin_date === yesterday));
      const streak = activeStreak ? Number(last.streak_day) || 0 : 0;
      const claimedDays = [];
      if (activeStreak) {
        let expectedDate = last.checkin_date;
        let expectedStreakDay = Number(last.streak_day) || 0;
        for (const row of data || []) {
          if (row.checkin_date !== expectedDate || Number(row.streak_day) !== expectedStreakDay) break;
          claimedDays.push(expectedStreakDay);
          if (expectedStreakDay === 1) break;
          expectedStreakDay -= 1;
          expectedDate = new Date(Date.parse(expectedDate + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
        }
      }
      return res.status(200).json({ success: true, streak, claimedToday, claimedDays });
    }

    if (req.body?.action === "claim_checkin") {
      const { data, error } = await supabase.rpc("claim_daily_checkin", { p_telegram_id: user.id });
      if (error) {
        console.error("Pocketly daily check-in:", error.message);
        return res.status(500).json({ success: false, error: "Could not process your daily check-in. Please try again." });
      }
      return res.status(200).json(data);
    }

    const { data: existingProfile, error: lookupError } = await supabase
      .from("profiles")
      .select("telegram_id, referred_by_telegram_id")
      .eq("telegram_id", user.id)
      .maybeSingle();

    if (lookupError) {
      console.error("Pocketly profile lookup:", lookupError.message);
      return res.status(500).json({ error: "Could not check profile" });
    }

    // Resolve the incoming referral code before branching so both existing and new profiles can use it.
    const incomingReferralCode = verified.startParam || referralCode;
    let profile;

    if (existingProfile) {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          first_name: user.first_name || null,
          last_name: user.last_name || null,
          username: user.username || null,
          photo_url: user.photo_url || null,
          updated_at: new Date().toISOString()
        })
        .eq("telegram_id", user.id)
        .select("telegram_id, first_name, last_name, username, photo_url, points")
        .single();

      if (error) {
        console.error("Pocketly profile update:", error.message);
        return res.status(500).json({ error: "Could not update profile" });
      }

      profile = data;

      // Recover a referral when the member already registered before opening the Mini App.
      if (!existingProfile.referred_by_telegram_id && /^ref_\d+$/.test(incomingReferralCode || "")) {
        const candidate = Number(incomingReferralCode.slice(4));
        if (Number.isSafeInteger(candidate) && candidate !== user.id) {
          const { data: inviter, error: inviterError } = await supabase
            .from("profiles").select("telegram_id").eq("telegram_id", candidate).maybeSingle();
          if (inviterError) {
            console.error("Pocketly referral recovery lookup:", inviterError.message);
            return res.status(500).json({ error: "Could not verify referral" });
          }
          if (inviter) {
            const { error: referralUpdateError } = await supabase
              .from("profiles").update({ referred_by_telegram_id: candidate })
              .eq("telegram_id", user.id).is("referred_by_telegram_id", null);
            if (referralUpdateError) {
              console.error("Pocketly referral recovery update:", referralUpdateError.message);
              return res.status(500).json({ error: "Could not save referral" });
            }
          }
        }
      }
    } else {
      let referrerId = null;
      const startParam = incomingReferralCode;

      if (
        typeof startParam === "string" &&
        /^ref_\d+$/.test(startParam)
      ) {
        const candidate = Number(startParam.slice(4));

        if (
          Number.isSafeInteger(candidate) &&
          candidate !== user.id
        ) {
          const { data: inviter, error: inviterError } = await supabase
            .from("profiles")
            .select("telegram_id")
            .eq("telegram_id", candidate)
            .maybeSingle();

          if (inviterError) {
            console.error("Pocketly inviter lookup:", inviterError.message);
            return res.status(500).json({ error: "Could not verify inviter" });
          }

          if (inviter) referrerId = candidate;
        }
      }

      const { data, error } = await supabase
        .from("profiles")
        .insert({
          telegram_id: user.id,
          first_name: user.first_name || null,
          last_name: user.last_name || null,
          username: user.username || null,
          photo_url: user.photo_url || null,
          referred_by_telegram_id: referrerId
        })
        .select("telegram_id, first_name, last_name, username, photo_url, points")
        .single();

      if (error) {
        console.error("Pocketly profile creation:", error.message);

        if (error.code === "23505") {
          return res.status(409).json({
            error: "Profile was created simultaneously. Please reopen Pocketly."
          });
        }

        return res.status(500).json({ error: "Could not create profile" });
      }

      profile = data;
    }

    // Count credited Monetag events for the current Lagos calendar day.
    const lagosDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const dayStart = new Date(lagosDate + "T00:00:00+01:00");
    const nextDay = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const { count: adsUsedToday, error: adsCountError } = await supabase
      .from("reward_events")
      .select("id", { count: "exact", head: true })
      .eq("telegram_id", user.id)
      .eq("status", "credited")
      .like("event_id", String(user.id) + "\\_%")
      .gte("created_at", dayStart.toISOString())
      .lt("created_at", nextDay.toISOString());
    if (adsCountError) {
      console.error("Pocketly daily ad count:", adsCountError.message);
      return res.status(500).json({ error: "Could not load daily ad progress" });
    }

    // Fetch everyone who registered using this user's referral link.
    const { data: referredUsers, error: referredError } = await supabase
      .from("profiles")
      .select("telegram_id, first_name, last_name, username")
      .eq("referred_by_telegram_id", user.id);

    if (referredError) {
      console.error("Pocketly referred users:", referredError.message);
      return res.status(500).json({ error: "Could not load referrals" });
    }

    const referredIds = (referredUsers || []).map(
      referred => referred.telegram_id
    );

    let adCounts = {};
    let rewardedIds = new Set();

    if (referredIds.length > 0) {
      const { data: events, error: eventsError } = await supabase
        .from("reward_events")
        .select("telegram_id, event_id")
        .in("telegram_id", referredIds)
        .eq("status", "credited")
        .eq("points", 10);

      if (eventsError) {
        console.error("Pocketly referral ad counts:", eventsError.message);
        return res.status(500).json({ error: "Could not load referral progress" });
      }

      for (const event of events || []) {
        // Monetag ad IDs are formatted as <telegram_id>_<provider_event_id>.
        if (event.event_id.startsWith(`${event.telegram_id}_`)) {
          adCounts[event.telegram_id] = (adCounts[event.telegram_id] || 0) + 1;
        }
      }

      const { data: rewards, error: rewardsError } = await supabase
        .from("referrals")
        .select("referred_telegram_id")
        .eq("referrer_telegram_id", user.id);

      if (rewardsError) {
        console.error("Pocketly referral rewards:", rewardsError.message);
        return res.status(500).json({ error: "Could not load referral rewards" });
      }

      rewardedIds = new Set(
        (rewards || []).map(item => item.referred_telegram_id)
      );
    }

    const referralList = (referredUsers || []).map(referred => {
      const adsCompleted = Math.min(adCounts[referred.telegram_id] || 0, 20);
      const qualified = rewardedIds.has(referred.telegram_id);
      return {
        telegram_id: referred.telegram_id,
        name:
          [referred.first_name, referred.last_name].filter(Boolean).join(" ") ||
          (referred.username ? `@${referred.username}` : "Pocketly user"),
        ads_completed: adsCompleted,
        ads_remaining: Math.max(20 - adsCompleted, 0),
        qualified,
        points_earned: qualified ? 50 : 0
      };
    });

    const { data: announcementRows, error: announcementsError } = await supabase
      .from("platform_announcements")
      .select("id,title,message,created_at,expires_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(20);
    if (announcementsError) console.error("Pocketly member announcements:", announcementsError.message);
    const activeAnnouncements = (announcementRows || []).filter(item => !item.expires_at || new Date(item.expires_at).getTime() > Date.now());
    const { data: earningSettingRows, error: earningSettingsError } = await supabase
      .from("platform_settings")
      .select("key,value")
      .in("key", ["ad_reward_points", "daily_ad_limit"]);
    if (earningSettingsError) {
      console.error("Pocketly earning settings:", earningSettingsError.message);
      return res.status(500).json({ error: "Could not load earning settings" });
    }
    const earningSettings = Object.fromEntries((earningSettingRows || []).map(row => [row.key, Number(row.value)]));

    const { data: creatorBadge, error: creatorBadgeError } = await supabase
      .from("pocketly_creator_badges")
      .select("awarded_at,note")
      .eq("telegram_id", String(user.id))
      .maybeSingle();
    if (creatorBadgeError) console.error("Pocketly creator badge lookup:", creatorBadgeError.message);

    return res.status(200).json({
      success: true,
      profile,
      creatorBadge: creatorBadge || null,
      announcements: activeAnnouncements || [],
      adsUsedToday: adsUsedToday || 0,
      earningSettings: {
        ad_reward_points: Number.isFinite(earningSettings.ad_reward_points) ? earningSettings.ad_reward_points : 10,
        daily_ad_limit: Number.isFinite(earningSettings.daily_ad_limit) ? earningSettings.daily_ad_limit : 20
      },
      referralLink: `https://t.me/Pocketlyearnbot?startapp=ref_${user.id}`,
      referrals: referralList,
      referralCount: referralList.length,
      qualifiedReferrals: referralList.filter(item => item.qualified).length
    });

  } catch (error) {
    console.error("Pocketly API error:", error.message);
    return res.status(500).json({ error: "Something went wrong" });
  }
}
