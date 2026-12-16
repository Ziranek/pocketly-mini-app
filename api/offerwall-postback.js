import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function collectParams(req) {
  const values = {};
  for (const [key,value] of Object.entries(req.query || {})) {
    if (typeof value === "string") values[key] = value;
    else if (Array.isArray(value) && typeof value[0] === "string") values[key] = value[0];
  }
  if (typeof req.body === "string") {
    for (const [key,value] of new URLSearchParams(req.body).entries()) values[key] = value;
  } else if (req.body && typeof req.body === "object") {
    for (const [key,value] of Object.entries(req.body)) {
      if (typeof value === "string" || typeof value === "number") values[key] = String(value);
    }
  }
  return values;
}
function safeEqualHex(a,b) {
  if (typeof a !== "string" || typeof b !== "string" || !/^[a-f0-9]{32}$/i.test(a) || !/^[a-f0-9]{32}$/i.test(b)) return false;
  const left=Buffer.from(a,"hex"), right=Buffer.from(b,"hex");
  return left.length===right.length && timingSafeEqual(left,right);
}
export default async function handler(req,res) {
  if (!["GET","POST"].includes(req.method)) {
    res.setHeader("Allow","GET, POST");
    return res.status(405).send("Method not allowed");
  }
  try {
    const { OFFERWALL_PLACEMENT_SECRET,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY } = process.env;
    if (!OFFERWALL_PLACEMENT_SECRET || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return res.status(500).send("Server configuration missing");
    }
    const p=collectParams(req);
    const subId=p.subId, transId=p.transId, rewardRaw=p.reward, status=p.status || "1";
    if (!/^\d{1,20}$/.test(subId || "") || typeof transId !== "string" || !transId.trim() || transId.length > 200) {
      return res.status(400).send("Invalid user or transaction");
    }
    if (!["1","2"].includes(status)) return res.status(400).send("Unsupported status");
    if (typeof rewardRaw!=="string" || !/^\d{1,9}(?:\.\d{1,4})?$/.test(rewardRaw)) return res.status(400).send("Invalid reward");
    const rewardAmount=Number(rewardRaw);
    if (!Number.isFinite(rewardAmount) || rewardAmount<=0 || rewardAmount>100000000) return res.status(400).send("Invalid reward");
    const expected=createHash("md5").update(subId+transId+rewardRaw+OFFERWALL_PLACEMENT_SECRET,"utf8").digest("hex");
    if (!safeEqualHex(expected,p.signature)) return res.status(403).send("Invalid signature");

    // Offerwall.me sends reward in the placement's configured currency.
    // Pocketly's placement currency is points, configured at 3,000 points per USD.
    const points=Math.round(rewardAmount);
    if (!Number.isSafeInteger(points) || points<1) return res.status(400).send("Reward below minimum");

    const telegramId=Number(subId);
    if (!Number.isSafeInteger(telegramId) || telegramId<=0) return res.status(400).send("Invalid user ID");
    const supabase=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    const [profile, settings] = await Promise.all([
      supabase.from("profiles").select("is_suspended").eq("telegram_id",telegramId).maybeSingle(),
      supabase.from("platform_settings").select("key,value").in("key",["offerwall_enabled","maintenance_mode"])
    ]);
    if (profile.error || settings.error) throw profile.error || settings.error;
    const flags = Object.fromEntries((settings.data || []).map(x => [x.key,x.value]));
    if (profile.data?.is_suspended || flags.offerwall_enabled === false || flags.maintenance_mode === true) return res.status(200).send("Reward ignored");
    const {data,error}=await supabase.rpc("process_offerwall_postback",{
      p_telegram_id:telegramId,
      p_transaction_id:transId,
      p_status:status,
      p_points:points,
      p_payout_usd:p.payout && /^\d+(?:\.\d{1,6})?$/.test(p.payout) ? Number(p.payout) : 0,
      p_offer_name:p.offer_name || null,
      p_offer_type:p.offer_type || null,
      p_country:p.country || null
    });
    if (error) {
      console.error("Offerwall.me postback processing failed:",error.message);
      return res.status(500).send("Reward processing failed");
    }
    return res.status(200).send(data?.duplicate ? "ok" : "ok");
  } catch(error) {
    console.error("Offerwall.me postback error:",error?.message || error);
    return res.status(500).send("Server error");
  }
}
