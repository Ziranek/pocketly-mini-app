import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
function verifyTelegram(initData, token) {
 if (typeof initData !== "string" || !initData || !token) return null;
 const p = new URLSearchParams(initData), hash = p.get("hash");
 if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
 p.delete("hash");
 const check = [...p.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}=${v}`).join("\n");
 const secret = createHmac("sha256","WebAppData").update(token).digest();
 const calculated = createHmac("sha256",secret).update(check).digest("hex");
 const a=Buffer.from(hash,"hex"), b=Buffer.from(calculated,"hex");
 if(a.length!==b.length || !timingSafeEqual(a,b)) return null;
 const date=Number(p.get("auth_date")), now=Math.floor(Date.now()/1000);
 if(!date || date>now+60 || now-date>86400) return null;
 try { return JSON.parse(p.get("user") || "null"); } catch { return null; }
}
export default async function handler(req,res) {
 if(req.method!=="POST") return res.status(405).json({success:false,error:"Method not allowed"});
 try {
  const {SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,TELEGRAM_BOT_TOKEN}=process.env;
  if(!SUPABASE_URL||!SUPABASE_SERVICE_ROLE_KEY||!TELEGRAM_BOT_TOKEN) return res.status(503).json({success:false,error:"Bank details service unavailable"});
  const user=verifyTelegram(req.body?.initData,TELEGRAM_BOT_TOKEN);
  if(!user?.id) return res.status(401).json({success:false,error:"Telegram verification failed"});
  const db=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  if(req.body?.action==="load") {
   const {data,error}=await db.from("saved_bank_accounts").select("bank_name,account_name,account_number").eq("telegram_id",user.id).maybeSingle();
   if(error) throw error;
   return res.status(200).json({success:true,details:data||null});
  }
  if(req.body?.action==="save") {
   const bankName=String(req.body.bankName||"").trim(), accountName=String(req.body.accountName||"").trim(), accountNumber=String(req.body.accountNumber||"").trim();
   if(!bankName||bankName.length>100||!accountName||accountName.length>150||!/^\d{10}$/.test(accountNumber)) return res.status(400).json({success:false,error:"Enter a valid bank, account name and 10-digit account number."});
   const {error}=await db.from("saved_bank_accounts").upsert({telegram_id:user.id,bank_name:bankName,account_name:accountName,account_number:accountNumber,updated_at:new Date().toISOString()},{onConflict:"telegram_id"});
   if(error) throw error;
   return res.status(200).json({success:true,message:"Bank details saved securely."});
  }
  return res.status(400).json({success:false,error:"Invalid action"});
 } catch(error) { console.error("Pocketly saved bank details:",error); return res.status(500).json({success:false,error:"Unable to save or load bank details."}); }
}