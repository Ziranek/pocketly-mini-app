import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

function verify(initData, token) {
  if (!initData || !token) return null;
  const p = new URLSearchParams(initData), hash = p.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  p.delete("hash");
  const data = [...p.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}=${v}`).join("\n");
  const secret = createHmac("sha256","WebAppData").update(token).digest();
  const calc = createHmac("sha256",secret).update(data).digest(), received = Buffer.from(hash,"hex");
  if (received.length !== calc.length || !timingSafeEqual(received,calc)) return null;
  const age = Date.now()/1000-Number(p.get("auth_date"));
  if (!Number.isFinite(age)||age < -60||age>86400) return null;
  try { return JSON.parse(p.get("user")||"null"); } catch { return null; }
}
const allowedSettings = new Set([
 "watch_ads_enabled","community_tasks_enabled","offerwall_enabled","clixwall_enabled",
 "checkin_enabled","referrals_enabled","ad_reward_points","checkin_reward_points",
 "referral_reward_points","daily_ad_limit","bank_min_withdrawal_points",
 "usdt_min_withdrawal_points","customer_care_url","maintenance_mode"
]);
async function audit(db, adminId, action, targetId, details={}) {
 const {error}=await db.from("admin_action_logs").insert({
  admin_telegram_id:adminId,action,target_telegram_id:targetId||null,details
 });
 if(error) throw error;
}
export default async function handler(req,res) {
 if(req.method!=="POST") return res.status(405).json({success:false,error:"Method not allowed"});
 try {
  const {TELEGRAM_BOT_TOKEN,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,ADMIN_TELEGRAM_ID}=process.env;
  if(!TELEGRAM_BOT_TOKEN||!SUPABASE_URL||!SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({success:false,error:"Admin service unavailable"});
  const admin=verify(req.body?.initData,TELEGRAM_BOT_TOKEN);
  if(!ADMIN_TELEGRAM_ID||String(admin?.id)!==String(ADMIN_TELEGRAM_ID)) return res.status(403).json({success:false,error:"Admin access denied"});
  const db=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const {action}=req.body||{};
  if(action==="overview") {
   const [profiles,withdrawals,logs,announcements,settings] = await Promise.all([
    db.from("profiles").select("telegram_id,is_suspended",{count:"exact"}),
    db.from("withdrawal_requests").select("id,status,points"),
    db.from("admin_action_logs").select("id",{count:"exact",head:true}),
    db.from("platform_announcements").select("id,title,is_active,created_at").order("created_at",{ascending:false}).limit(10),
    db.from("platform_settings").select("key,value,updated_at")
   ]);
   const failed=[profiles,withdrawals,logs,announcements,settings].find(x=>x.error); if(failed) throw failed.error;
   return res.status(200).json({success:true,metrics:{members:profiles.count||0,suspended:(profiles.data||[]).filter(x=>x.is_suspended).length,pendingWithdrawals:(withdrawals.data||[]).filter(x=>x.status==="pending").length,approvedWithdrawals:(withdrawals.data||[]).filter(x=>x.status==="approved").length,paidPoints:(withdrawals.data||[]).filter(x=>x.status==="paid").reduce((s,x)=>s+Number(x.points||0),0),auditEntries:logs.count||0},settings:Object.fromEntries((settings.data||[]).map(x=>[x.key,x.value])),announcements:announcements.data||[]});
  }
  if(action==="member") {
   const id=String(req.body?.telegramId||""); if(!/^\d{1,20}$/.test(id)) return res.status(400).json({success:false,error:"Invalid Telegram ID"});
   const [profile,transactions,referrals,withdrawals,events,submissions] = await Promise.all([
    db.from("profiles").select("*").eq("telegram_id",id).maybeSingle(),
    db.from("wallet_transactions").select("*").eq("telegram_id",id).order("created_at",{ascending:false}).limit(100),
    db.from("referrals").select("referred_telegram_id,created_at").eq("referrer_telegram_id",id).order("created_at",{ascending:false}).limit(100),
    db.from("withdrawal_requests").select("id,points,payout_method,status,created_at").eq("telegram_id",id).order("created_at",{ascending:false}).limit(100),
    db.from("reward_events").select("event_id,points,status,created_at").eq("telegram_id",id).order("created_at",{ascending:false}).limit(100),
    db.from("task_submissions").select("id,task_id,status,created_at").eq("telegram_id",id).order("created_at",{ascending:false}).limit(100)
   ]);
   const failed=[profile,transactions,referrals,withdrawals,events,submissions].find(x=>x.error);if(failed)throw failed.error;
   if(!profile.data)return res.status(404).json({success:false,error:"Member not found"});
   const {data:referredBy}=await db.from("referrals").select("referrer_telegram_id,created_at").eq("referred_telegram_id",id).maybeSingle();
   const tx=transactions.data||[];
   const suspicious=[];
   if(tx.length>=30){const recent=tx.filter(x=>Date.now()-new Date(x.created_at).getTime()<3600000);if(recent.length>=20)suspicious.push("20 or more wallet transactions in the last hour");}
   const duplicateRefs=tx.filter(x=>!x.reference_id);
   if(duplicateRefs.length)suspicious.push("Wallet transactions missing reference IDs");
   return res.status(200).json({success:true,member:profile.data,transactions:tx,referrals:referrals.data||[],referredBy:referredBy||null,withdrawals:withdrawals.data||[],rewardEvents:events.data||[],submissions:submissions.data||[],suspicious});
  }
  if(action==="suspend"||action==="reactivate") {
   const id=String(req.body?.telegramId||""),reason=String(req.body?.reason||"").trim();
   if(!/^\d{1,20}$/.test(id)||id===String(ADMIN_TELEGRAM_ID))return res.status(400).json({success:false,error:"Invalid target member"});
   if(action==="suspend"&&reason.length<5)return res.status(400).json({success:false,error:"A reason of at least 5 characters is required"});
   const patch=action==="suspend"?{is_suspended:true,suspended_at:new Date().toISOString(),suspension_reason:reason}:{is_suspended:false,suspended_at:null,suspension_reason:null};
   const {data,error}=await db.from("profiles").update(patch).eq("telegram_id",id).select("telegram_id,is_suspended,suspension_reason").maybeSingle();
   if(error)throw error;if(!data)return res.status(404).json({success:false,error:"Member not found"});
   await audit(db,admin.id,action,Number(id),{reason:reason||null});
   return res.status(200).json({success:true,member:data});
  }
  if(action==="adjust-wallet") {
   const id=String(req.body?.telegramId||""),points=Number(req.body?.points),reason=String(req.body?.reason||"").trim();
   if(!/^\d{1,20}$/.test(id)||!Number.isSafeInteger(points)||points===0||Math.abs(points)>1000000||reason.length<5||reason.length>500)return res.status(400).json({success:false,error:"Enter a valid non-zero whole-point adjustment and reason"});
   const referenceId="admin:"+randomUUID();
   const {data,error}=await db.rpc("admin_adjust_wallet",{p_telegram_id:id,p_points:points,p_reason:reason,p_reference_id:referenceId});
   if(error)throw error;
   await audit(db,admin.id,"wallet_adjustment",Number(id),{points,reason,referenceId,result:data});
   return res.status(200).json({success:true,result:data});
  }
  if(action==="settings") {
   const key=String(req.body?.key||"");if(!allowedSettings.has(key))return res.status(400).json({success:false,error:"Setting is not editable"});
   let value=req.body?.value;
   if(["watch_ads_enabled","community_tasks_enabled","offerwall_enabled","clixwall_enabled","checkin_enabled","referrals_enabled","maintenance_mode"].includes(key)&&typeof value!=="boolean")return res.status(400).json({success:false,error:"Choose enabled or disabled"});
   if(["ad_reward_points","checkin_reward_points","referral_reward_points","daily_ad_limit","bank_min_withdrawal_points","usdt_min_withdrawal_points"].includes(key)&&(!Number.isSafeInteger(Number(value))||Number(value)<0||Number(value)>100000))return res.status(400).json({success:false,error:"Enter a valid whole number"});
   if(key==="customer_care_url"&&(typeof value!=="string"||!/^https:\/\//i.test(value)||value.length>500))return res.status(400).json({success:false,error:"Enter a valid HTTPS customer-care URL"});
   const {data:before}=await db.from("platform_settings").select("value").eq("key",key).maybeSingle();
   const {error}=await db.from("platform_settings").upsert({key,value,updated_at:new Date().toISOString(),updated_by:admin.id},{onConflict:"key"});if(error)throw error;
   await audit(db,admin.id,"setting_updated",null,{key,before:before?.value??null,after:value});
   return res.status(200).json({success:true,key,value});
  }
  if(action==="announce") {
   const title=String(req.body?.title||"").trim(),message=String(req.body?.message||"").trim();
   if(title.length<3||title.length>100||message.length<5||message.length>2000)return res.status(400).json({success:false,error:"Announcement title or message is invalid"});
   const {data,error}=await db.from("platform_announcements").insert({title,message,created_by:admin.id}).select().single();if(error)throw error;
   await audit(db,admin.id,"announcement_created",null,{announcementId:data.id,title});
   return res.status(200).json({success:true,announcement:data});
  }
  if(action==="logs") {
   const {data,error}=await db.from("admin_action_logs").select("*").order("created_at",{ascending:false}).limit(200);if(error)throw error;
   return res.status(200).json({success:true,logs:data||[]});
  }
  if(action==="deactivate-announcement") {
   const id=Number(req.body?.announcementId);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({success:false,error:"Invalid announcement"});
   const {data,error}=await db.from("platform_announcements").update({is_active:false}).eq("id",id).select("id").maybeSingle();if(error)throw error;
   if(!data)return res.status(404).json({success:false,error:"Announcement not found"});
   await audit(db,admin.id,"announcement_deactivated",null,{announcementId:id});
   return res.status(200).json({success:true});
  }
  return res.status(400).json({success:false,error:"Unknown admin action"});
 } catch(error) { console.error("Pocketly super admin:",error.message);return res.status(500).json({success:false,error:"Super admin action failed",diagnostic:process.env.NODE_ENV==="production"?undefined:error.message});}
}
