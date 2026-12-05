import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
function verify(initData, token) {
  const p = new URLSearchParams(initData || ""), hash = p.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  p.delete("hash");
  const data = [...p.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `${k}=${v}`).join("\n");
  const secret = createHmac("sha256","WebAppData").update(token).digest();
  const calc = createHmac("sha256",secret).update(data).digest(), received = Buffer.from(hash,"hex");
  if (received.length !== calc.length || !timingSafeEqual(received,calc)) return null;
  const age = Date.now()/1000 - Number(p.get("auth_date"));
  if (!Number.isFinite(age) || age < -60 || age > 86400) return null;
  try { return JSON.parse(p.get("user") || "null"); } catch { return null; }
}
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST") return res.status(405).json({success:false,error:"Method not allowed"});
  try {
    const {TELEGRAM_BOT_TOKEN,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY}=process.env;
    const user=verify(req.body?.initData,TELEGRAM_BOT_TOKEN);
    if(!user?.id || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return res.status(401).json({success:false,error:"Telegram verification failed"});
    const db=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
    const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const {data,error}=await db.from("daily_checkins").select("checkin_date,streak_day,points").eq("telegram_id",user.id).order("checkin_date",{ascending:false}).limit(1);
    if(error) throw error;
    const last=data?.[0];
    const claimedToday=last?.checkin_date===today;
    const yesterday=new Date(Date.parse(today+"T00:00:00Z")-86400000).toISOString().slice(0,10);
    const streak=last && (claimedToday || last.checkin_date===yesterday) ? Number(last.streak_day) : 0;
    return res.status(200).json({success:true,streak,claimedToday});
  } catch(e) { console.error("Pocketly check-in status:",e.message); return res.status(500).json({success:false,error:"Could not load check-in status"}); }
}
