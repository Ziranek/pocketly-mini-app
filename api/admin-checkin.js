import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function verifyTelegramInitData(initData, botToken) {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData), receivedHash = params.get("hash");
  if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) return null;
  params.delete("hash");
  const dataCheckString = [...params.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>`${key}=${value}`).join("\n");
  const secretKey = createHmac("sha256","WebAppData").update(botToken).digest();
  const calculatedHash = createHmac("sha256",secretKey).update(dataCheckString).digest();
  const receivedBuffer = Buffer.from(receivedHash,"hex");
  if(receivedBuffer.length!==calculatedHash.length || !timingSafeEqual(receivedBuffer,calculatedHash)) return null;
  const authDate = Number(params.get("auth_date"));
  if(!Number.isFinite(authDate) || authDate>Math.floor(Date.now()/1000)+60 || Math.floor(Date.now()/1000)-authDate>86400) return null;
  try { return JSON.parse(params.get("user") || "null"); } catch { return null; }
}

export default async function handler(req,res) {
  if(req.method!=="POST") return res.status(405).json({success:false,error:"Method not allowed"});
  try {
    const {TELEGRAM_BOT_TOKEN,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,ADMIN_TELEGRAM_ID}=process.env;
    if(!TELEGRAM_BOT_TOKEN||!SUPABASE_URL||!SUPABASE_SERVICE_ROLE_KEY||!ADMIN_TELEGRAM_ID) return res.status(500).json({success:false,error:"Server configuration is incomplete"});
    const user=verifyTelegramInitData(req.body?.initData,TELEGRAM_BOT_TOKEN);
    if(!user?.id) return res.status(401).json({success:false,error:"Telegram verification failed"});
    if(String(user.id)!==String(ADMIN_TELEGRAM_ID)) return res.status(403).json({success:false,error:"Admin access denied"});
    const db=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    const {action}=req.body||{};
    if(action==="get") {
      const {data,error}=await db.from("platform_settings").select("value").eq("key","checkin_day_rewards").maybeSingle();
      if(error) throw error;
      const values=Array.isArray(data?.value)&&data.value.length===7&&data.value.every(v=>Number.isSafeInteger(Number(v))&&Number(v)>=1&&Number(v)<=100000)
        ? data.value.map(Number) : [5,10,15,20,25,30,50];
      return res.status(200).json({success:true,dayRewards:values});
    }
    if(action==="save") {
      const values=req.body?.dayRewards;
      if(!Array.isArray(values)||values.length!==7||values.some(v=>!Number.isSafeInteger(v)||v<1||v>100000))
        return res.status(400).json({success:false,error:"Enter seven whole-number rewards between 1 and 100,000."});
      const {error}=await db.from("platform_settings").upsert({key:"checkin_day_rewards",value:values,updated_at:new Date().toISOString(),updated_by:user.id},{onConflict:"key"});
      if(error) throw error;
      await db.from("admin_action_logs").insert({admin_telegram_id:user.id,action:"update_daily_checkin_rewards",details:{dayRewards:values}});
      return res.status(200).json({success:true,dayRewards:values});
    }
    return res.status(400).json({success:false,error:"Unknown admin check-in action"});
  } catch(error) {
    console.error("Pocketly admin check-in settings:",error?.message||error);
    return res.status(500).json({success:false,error:"Unable to process daily reward settings."});
  }
}