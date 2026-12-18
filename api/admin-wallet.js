import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
function verifyTelegram(initData, token) {
  if (!initData || !token) return null;
  const p = new URLSearchParams(initData), hash = p.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  p.delete("hash");
  const check = [...p.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}=${v}`).join("\n");
  const secret = crypto.createHmac("sha256","WebAppData").update(token).digest();
  const calculated = crypto.createHmac("sha256",secret).update(check).digest("hex");
  const a=Buffer.from(calculated,"hex"), b=Buffer.from(hash,"hex");
  if(a.length!==b.length || !crypto.timingSafeEqual(a,b)) return null;
  const authDate=Number(p.get("auth_date"));
  if(!authDate || authDate>Math.floor(Date.now()/1000)+60 || Math.floor(Date.now()/1000)-authDate>86400) return null;
  try{return JSON.parse(p.get("user"));}catch{return null;}
}
const allowedSettings=new Set(["watch_ads_enabled","community_tasks_enabled","offerwall_enabled","clixwall_enabled","offerwallapi_enabled","checkin_enabled","referrals_enabled","maintenance_mode","ad_reward_points","checkin_reward_points","referral_reward_points","daily_ad_limit","bank_min_withdrawal_points","usdt_min_withdrawal_points","customer_care_url","checkin_day_rewards"]);
async function audit(db,adminId,action,targetId,details={}){const {error}=await db.from("admin_action_logs").insert({admin_telegram_id:adminId,action,target_telegram_id:targetId,details});if(error)throw error;}
export default async function handler(req,res){
  if(req.method!=="POST") return res.status(405).json({success:false,error:"Method not allowed"});
  try{
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({success:false,error:"Wallet service is temporarily unavailable"});
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const admin=verifyTelegram(req.body?.initData,process.env.TELEGRAM_BOT_TOKEN);
    if(!process.env.ADMIN_TELEGRAM_ID || String(admin?.id)!==String(process.env.ADMIN_TELEGRAM_ID)) return res.status(403).json({success:false,error:"Admin access denied"});
    if (req.body?.action) {
      const {action}=req.body||{};
      if(action==="overview") {
       const [profiles,withdrawals,logs,announcements,settings] = await Promise.all([
        supabase.from("profiles").select("telegram_id,is_suspended",{count:"exact"}),
        supabase.from("withdrawal_requests").select("id,status,points"),
        supabase.from("admin_action_logs").select("id",{count:"exact",head:true}),
        supabase.from("platform_announcements").select("id,title,is_active,created_at").order("created_at",{ascending:false}).limit(10),
        supabase.from("platform_settings").select("key,value,updated_at")
       ]);
       const failed=[profiles,withdrawals,logs,announcements,settings].find(x=>x.error); if(failed) throw failed.error;
       return res.status(200).json({success:true,metrics:{members:profiles.count||0,suspended:(profiles.data||[]).filter(x=>x.is_suspended).length,pendingWithdrawals:(withdrawals.data||[]).filter(x=>x.status==="pending").length,approvedWithdrawals:(withdrawals.data||[]).filter(x=>x.status==="approved").length,paidPoints:(withdrawals.data||[]).filter(x=>x.status==="paid").reduce((s,x)=>s+Number(x.points||0),0),auditEntries:logs.count||0},settings:Object.fromEntries((settings.data||[]).map(x=>[x.key,x.value])),announcements:announcements.data||[]});
      }
      if(action==="member") {
       const id=String(req.body?.telegramId||""); if(!/^\d{1,20}$/.test(id)) return res.status(400).json({success:false,error:"Invalid Telegram ID"});
       const [profile,transactions,referrals,withdrawals,events,submissions] = await Promise.all([
        supabase.from("profiles").select("*").eq("telegram_id",id).maybeSingle(),
        supabase.from("wallet_transactions").select("*").eq("telegram_id",id).order("created_at",{ascending:false}).limit(100),
        supabase.from("referrals").select("referred_telegram_id,created_at").eq("referrer_telegram_id",id).order("created_at",{ascending:false}).limit(100),
        supabase.from("withdrawal_requests").select("id,points,payout_method,status,created_at").eq("telegram_id",id).order("created_at",{ascending:false}).limit(100),
        supabase.from("reward_events").select("event_id,points,status,created_at").eq("telegram_id",id).order("created_at",{ascending:false}).limit(100),
        supabase.from("task_submissions").select("id,task_id,status,created_at").eq("telegram_id",id).order("created_at",{ascending:false}).limit(100)
       ]);
       const failed=[profile,transactions,referrals,withdrawals,events,submissions].find(x=>x.error);if(failed)throw failed.error;
       if(!profile.data)return res.status(404).json({success:false,error:"Member not found"});
       const {data:referredBy}=await supabase.from("referrals").select("referrer_telegram_id,created_at").eq("referred_telegram_id",id).maybeSingle();
       const tx=transactions.data||[];
       const suspicious=[];
       if(tx.length>=30){const recent=tx.filter(x=>Date.now()-new Date(x.created_at).getTime()<3600000);if(recent.length>=20)suspicious.push("20 or more wallet transactions in the last hour");}
       const duplicateRefs=tx.filter(x=>!x.reference_id);
       if(duplicateRefs.length)suspicious.push("Wallet transactions missing reference IDs");
        const {data:creatorBadge,error:creatorBadgeError}=await supabase.from("pocketly_creator_badges").select("telegram_id,awarded_by,awarded_at,note").eq("telegram_id",id).maybeSingle();if(creatorBadgeError)throw creatorBadgeError;
       return res.status(200).json({success:true,member:profile.data,creatorBadge:creatorBadge||null,transactions:tx,referrals:referrals.data||[],referredBy:referredBy||null,withdrawals:withdrawals.data||[],rewardEvents:events.data||[],submissions:submissions.data||[],suspicious});
      }
      if(action==="creator-badges") {
       const {data,error}=await supabase.from("pocketly_creator_badges").select("telegram_id,awarded_by,awarded_at,note").order("awarded_at",{ascending:false}).limit(500);if(error)throw error;
       const ids=(data||[]).map(x=>x.telegram_id);let profiles=[];
       if(ids.length){const result=await supabase.from("profiles").select("telegram_id,first_name,last_name,username").in("telegram_id",ids);if(result.error)throw result.error;profiles=result.data||[];}
       const byId=new Map(profiles.map(p=>[String(p.telegram_id),p]));
       return res.status(200).json({success:true,badges:(data||[]).map(b=>({...b,profile:byId.get(String(b.telegram_id))||null}))});
      }
      if(action==="award-creator-badge"||action==="revoke-creator-badge") {
       const id=String(req.body?.telegramId||"").trim(),note=String(req.body?.note||"").trim().slice(0,300);
       if(!/^\d{1,20}$/.test(id))return res.status(400).json({success:false,error:"Enter a valid Telegram ID."});
       const {data:member,error:memberError}=await supabase.from("profiles").select("telegram_id").eq("telegram_id",id).maybeSingle();
       if(memberError)throw memberError;if(!member)return res.status(404).json({success:false,error:"Pocketly member not found."});
       if(action==="award-creator-badge"){const {data,error}=await supabase.from("pocketly_creator_badges").upsert({telegram_id:id,awarded_by:admin.id,awarded_at:new Date().toISOString(),note},{onConflict:"telegram_id"}).select().single();if(error)throw error;await audit(supabase,admin.id,"creator_badge_awarded",Number(id),{note});return res.status(200).json({success:true,badge:data,message:"Pocketly Creator Badge awarded."});}
       const {data,error}=await supabase.from("pocketly_creator_badges").delete().eq("telegram_id",id).select("telegram_id").maybeSingle();if(error)throw error;if(!data)return res.status(404).json({success:false,error:"This member does not have a Creator Badge."});
       await audit(supabase,admin.id,"creator_badge_revoked",Number(id),{});return res.status(200).json({success:true,message:"Pocketly Creator Badge revoked."});
      }
      if(action==="suspend"||action==="reactivate") {
       const id=String(req.body?.telegramId||""),reason=String(req.body?.reason||"").trim();
       if(!/^\d{1,20}$/.test(id)||id===String(process.env.ADMIN_TELEGRAM_ID))return res.status(400).json({success:false,error:"Invalid target member"});
       if(action==="suspend"&&reason.length<5)return res.status(400).json({success:false,error:"A reason of at least 5 characters is required"});
       const patch=action==="suspend"?{is_suspended:true,suspended_at:new Date().toISOString(),suspension_reason:reason}:{is_suspended:false,suspended_at:null,suspension_reason:null};
       const {data,error}=await supabase.from("profiles").update(patch).eq("telegram_id",id).select("telegram_id,is_suspended,suspension_reason").maybeSingle();
       if(error)throw error;if(!data)return res.status(404).json({success:false,error:"Member not found"});
       await audit(supabase,admin.id,action,Number(id),{reason:reason||null});
       return res.status(200).json({success:true,member:data});
      }
      if(action==="adjust-wallet") {
       const id=String(req.body?.telegramId||""),points=Number(req.body?.points),reason=String(req.body?.reason||"").trim();
       if(!/^\d{1,20}$/.test(id)||!Number.isSafeInteger(points)||points===0||Math.abs(points)>1000000||reason.length<5||reason.length>500)return res.status(400).json({success:false,error:"Enter a valid non-zero whole-point adjustment and reason"});
       const referenceId="admin:"+crypto.randomUUID();
       const {data,error}=await supabase.rpc("admin_adjust_wallet",{p_telegram_id:id,p_points:points,p_reason:reason,p_reference_id:referenceId,p_admin_telegram_id:Number(admin.id)});
       if(error)throw error;
       await audit(supabase,admin.id,"wallet_adjustment",Number(id),{points,reason,referenceId,result:data});
       return res.status(200).json({success:true,result:data});
      }
      if(action==="settings") {
       const key=String(req.body?.key||"");if(!allowedSettings.has(key))return res.status(400).json({success:false,error:"Setting is not editable"});
       let value=req.body?.value;
       if(["watch_ads_enabled","community_tasks_enabled","offerwall_enabled","clixwall_enabled","offerwallapi_enabled","checkin_enabled","referrals_enabled","maintenance_mode"].includes(key)&&typeof value!=="boolean")return res.status(400).json({success:false,error:"Choose enabled or disabled"});
       if(["ad_reward_points","checkin_reward_points","referral_reward_points","daily_ad_limit","bank_min_withdrawal_points","usdt_min_withdrawal_points"].includes(key)&&(!Number.isSafeInteger(Number(value))||Number(value)<0||Number(value)>100000))return res.status(400).json({success:false,error:"Enter a valid whole number"});
       if(key==="checkin_day_rewards"&&(!Array.isArray(value)||value.length!==7||value.some(x=>!Number.isSafeInteger(Number(x))||Number(x)<1||Number(x)>100000)))return res.status(400).json({success:false,error:"Enter seven whole-number daily rewards (1–100000)."});
        if(key==="customer_care_url"&&(typeof value!=="string"||!/^https:\/\//i.test(value)||value.length>500))return res.status(400).json({success:false,error:"Enter a valid HTTPS customer-care URL"});
       const {data:before}=await supabase.from("platform_settings").select("value").eq("key",key).maybeSingle();
       const {error}=await supabase.from("platform_settings").upsert({key,value,updated_at:new Date().toISOString(),updated_by:admin.id},{onConflict:"key"});if(error)throw error;
       await audit(supabase,admin.id,"setting_updated",null,{key,before:before?.value??null,after:value});
       return res.status(200).json({success:true,key,value});
      }
      if(action==="broadcast-batch") {
       const message=String(req.body?.message||"").trim();
       const offset=Number(req.body?.offset||0);
       if(message.length<1||message.length>4096)return res.status(400).json({success:false,error:"Message must be between 1 and 4096 characters."});
       if(!Number.isSafeInteger(offset)||offset<0)return res.status(400).json({success:false,error:"Invalid broadcast position."});
       const {data:recipients,error:recipientError}=await supabase.from("profiles").select("telegram_id").order("telegram_id",{ascending:true}).range(offset,offset+9);
       if(recipientError)throw recipientError;
       const rows=recipients||[];
       let sent=0,failed=0;
       for(const recipient of rows) {
        try {
         const response=await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,{
          method:"POST",headers:{"content-type":"application/json"},
          body:JSON.stringify({chat_id:recipient.telegram_id,text:message,disable_web_page_preview:false}),
          signal:AbortSignal.timeout(8000)
         });
         const result=await response.json().catch(()=>({}));
         if(response.ok&&result.ok)sent++;else failed++;
        } catch { failed++; }
       }
       await audit(supabase,admin.id,"telegram_broadcast_batch",null,{offset,processed:rows.length,sent,failed});
       return res.status(200).json({success:true,processed:rows.length,sent,failed,nextOffset:offset+rows.length,hasMore:rows.length===10});
      }
      if(action==="announce") {
       const title=String(req.body?.title||"").trim(),message=String(req.body?.message||"").trim();
       if(title.length<3||title.length>100||message.length<5||message.length>2000)return res.status(400).json({success:false,error:"Announcement title or message is invalid"});
       const {data,error}=await supabase.from("platform_announcements").insert({title,message,created_by:admin.id}).select().single();if(error)throw error;
       await audit(supabase,admin.id,"announcement_created",null,{announcementId:data.id,title});
       return res.status(200).json({success:true,announcement:data});
      }
      if(action==="logs") {
       const {data,error}=await supabase.from("admin_action_logs").select("*").order("created_at",{ascending:false}).limit(200);if(error)throw error;
       return res.status(200).json({success:true,logs:data||[]});
      }
      if(action==="deactivate-announcement") {
       const id=Number(req.body?.announcementId);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({success:false,error:"Invalid announcement"});
       const {data,error}=await supabase.from("platform_announcements").update({is_active:false}).eq("id",id).select("id").maybeSingle();if(error)throw error;
       if(!data)return res.status(404).json({success:false,error:"Announcement not found"});
       await audit(supabase,admin.id,"announcement_deactivated",null,{announcementId:id});
       return res.status(200).json({success:true});
      }
    
    }
    const [pr,wr,dr]=await Promise.all([
      supabase.from("profiles").select("telegram_id,first_name,last_name,username,points,created_at"),
      supabase.from("wallet_transactions").select("telegram_id,transaction_type,points,reference_id,created_at"),
      supabase.from("withdrawal_requests").select("id,telegram_id,points,status,created_at")
    ]);
    if(pr.error) throw pr.error; if(wr.error) throw wr.error; if(dr.error) throw dr.error;
    const profiles=pr.data||[], ledger=wr.data||[], withdrawals=dr.data||[];
    const ledgerByUser=new Map();
    for(const t of ledger) ledgerByUser.set(String(t.telegram_id),(ledgerByUser.get(String(t.telegram_id))||0)+Number(t.points||0));
    const users=profiles.map(p=>{
      const ledgerBalance=ledgerByUser.get(String(p.telegram_id))||0;
      return {telegram_id:p.telegram_id,name:[p.first_name,p.last_name].filter(Boolean).join(" ")||"Pocketly member",username:p.username,points:Number(p.points)||0,ledger_balance:ledgerBalance,difference:(Number(p.points)||0)-ledgerBalance,created_at:p.created_at};
    }).sort((a,b)=>Math.abs(b.difference)-Math.abs(a.difference));
    const rewardTypes=["ad_reward","task_reward","referral_reward","clixwall_reward","clixwall_reversal"];
    const rewardTotal=ledger.filter(t=>rewardTypes.includes(t.transaction_type)).reduce((s,t)=>s+Number(t.points||0),0);
    const sumStatus=(status)=>withdrawals.filter(w=>w.status===status).reduce((s,w)=>s+Number(w.points||0),0);
    const query=String(req.body?.search||"").trim().toLowerCase();
    const filteredUsers=query?users.filter(u=>String(u.telegram_id).includes(query)||(u.name||"").toLowerCase().includes(query)||(u.username||"").toLowerCase().includes(query.replace(/^@/,""))):users;
    const selectedId=req.body?.telegramId?String(req.body.telegramId):null;
    const selectedTransactions=selectedId?ledger.filter(t=>String(t.telegram_id)===selectedId).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,100):[];
    return res.status(200).json({success:true,metrics:{users:profiles.length,pointsInCirculation:profiles.reduce((s,p)=>s+Number(p.points||0),0),rewardsCredited:rewardTotal,pendingWithdrawals:withdrawals.filter(w=>w.status==="pending").length,pendingPoints:sumStatus("pending"),approvedWithdrawals:withdrawals.filter(w=>w.status==="approved").length,approvedPoints:sumStatus("approved"),paidWithdrawals:withdrawals.filter(w=>w.status==="paid").length,paidPoints:sumStatus("paid"),discrepancies:users.filter(u=>u.difference!==0).length},users:filteredUsers.slice(0,200),transactions:selectedTransactions});
  }catch(error){console.error("Admin wallet overview error:",error);return res.status(500).json({success:false,error:"Wallet overview query failed",diagnostic:process.env.NODE_ENV==="production"?(error?.message||"Unknown server error"):String(error)});}
}