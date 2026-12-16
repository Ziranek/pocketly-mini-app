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
export default async function handler(req,res){
  if(req.method!=="POST") return res.status(405).json({success:false,error:"Method not allowed"});
  try{
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({success:false,error:"Wallet service is temporarily unavailable"});
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const admin=verifyTelegram(req.body?.initData,process.env.TELEGRAM_BOT_TOKEN);
    if(!process.env.ADMIN_TELEGRAM_ID || String(admin?.id)!==String(process.env.ADMIN_TELEGRAM_ID)) return res.status(403).json({success:false,error:"Admin access denied"});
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