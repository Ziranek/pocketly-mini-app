import { createHmac, timingSafeEqual } from "node:crypto";

function verifyTelegramInitData(initData, botToken) {
  if (typeof initData !== "string" || !initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  params.delete("hash");
  const check = [...params.entries()].sort(([a],[b])=>a.localeCompare(b))
    .map(([key,value])=>`${key}=${value}`).join("\n");
  const secret = createHmac("sha256","WebAppData").update(botToken).digest();
  const calculated = createHmac("sha256",secret).update(check).digest();
  const received = Buffer.from(hash,"hex");
  if (received.length !== calculated.length || !timingSafeEqual(received,calculated)) return null;
  const authDate = Number(params.get("auth_date"));
  const now = Math.floor(Date.now()/1000);
  if (!authDate || authDate > now+60 || now-authDate > 86400) return null;
  try { return JSON.parse(params.get("user") || "null"); } catch { return null; }
}

export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow","POST");
    return res.status(405).json({success:false,error:"Method not allowed"});
  }
  try {
    const { TELEGRAM_BOT_TOKEN, OFFERWALL_PUBLIC_KEY, OFFERWALL_PLACEMENT_SECRET } = process.env;
    if (!TELEGRAM_BOT_TOKEN || !OFFERWALL_PUBLIC_KEY || !OFFERWALL_PLACEMENT_SECRET) {
      return res.status(503).json({success:false,error:"Offerwall.me is not fully configured"});
    }
    const user = verifyTelegramInitData(req.body?.initData, TELEGRAM_BOT_TOKEN);
    if (!user?.id || !Number.isSafeInteger(user.id) || user.id <= 0) {
      return res.status(401).json({success:false,error:"Telegram verification failed"});
    }
    const { createClient } = await import("@supabase/supabase-js");
    const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
    const [profile,settings]=await Promise.all([
      db.from("profiles").select("is_suspended").eq("telegram_id",user.id).maybeSingle(),
      db.from("platform_settings").select("key,value").in("key",["offerwall_enabled","maintenance_mode"])
    ]);
    if(profile.error||settings.error) throw profile.error||settings.error;
    if(profile.data?.is_suspended) return res.status(403).json({success:false,error:"Your account is suspended."});
    const flags=Object.fromEntries((settings.data||[]).map(x=>[x.key,x.value]));
    if(flags.offerwall_enabled===false||flags.maintenance_mode===true) return res.status(403).json({success:false,error:"Offerwall.me is temporarily unavailable."});
    const userId = String(user.id);
    const expires = String(Math.floor(Date.now()/1000)+3600);
    const message = ["offerwall-user-v1",OFFERWALL_PUBLIC_KEY,userId,expires].join("\n");
    const signature = createHmac("sha256",OFFERWALL_PLACEMENT_SECRET).update(message,"utf8").digest("hex");
    const url = `https://offerwall.me/offerwall/${encodeURIComponent(OFFERWALL_PUBLIC_KEY)}/${encodeURIComponent(userId)}?identityExpires=${expires}&identitySignature=${signature}`;
    return res.status(200).json({success:true,url,expiresAt:Number(expires)});
  } catch (error) {
    console.error("Offerwall.me signed link error:",error?.message || error);
    return res.status(500).json({success:false,error:"Unable to open Offerwall.me right now"});
  }
}
