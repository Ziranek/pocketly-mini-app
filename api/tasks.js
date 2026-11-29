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
  if(req.method!=="POST") return res.status(405).json({error:"Method not allowed"});
  try {
    const {TELEGRAM_BOT_TOKEN,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY}=process.env;
    if(!TELEGRAM_BOT_TOKEN||!SUPABASE_URL||!SUPABASE_SERVICE_ROLE_KEY) return res.status(500).json({error:"Server configuration is incomplete"});
    const user=verify(req.body?.initData,TELEGRAM_BOT_TOKEN);
    if(!user?.id) return res.status(401).json({error:"Telegram verification failed"});
    const admin=String(user.id)===String(process.env.ADMIN_TELEGRAM_ID || "8746260958");
    const db=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
    const {action}=req.body||{};
    if(action==="list"){
      const {data,error}=await db.from("tasks").select("id,title,platform,description,task_url,reward_points,task_limit,created_at").eq("is_active",true).order("created_at",{ascending:false});
      if(error) throw error;
      const {data:mine,error:e}=await db.from("task_submissions").select("task_id,status").eq("telegram_id",user.id);
      if(e) throw e;
      const statuses=new Map((mine||[]).map(x=>[x.task_id,x.status]));
      return res.status(200).json({success:true,tasks:(data||[]).map(t=>({...t,my_status:statuses.get(t.id)||null}))});
    }
    if(action==="submit"){
      const taskId=Number(req.body?.taskId),proof=req.body?.proof;
      if(!Number.isSafeInteger(taskId)||taskId<1||typeof proof!=="string"||proof.trim().length<3||proof.length>2000) return res.status(400).json({error:"Enter valid proof."});
      const {data:t,error:te}=await db.from("tasks").select("id,is_active,task_limit").eq("id",taskId).maybeSingle();
      if(te) throw te; if(!t?.is_active) return res.status(404).json({error:"Task unavailable."});
      if(t.task_limit>0){const {count,error}=await db.from("task_submissions").select("id",{count:"exact",head:true}).eq("task_id",taskId).in("status",["pending","approved"]);if(error)throw error;if(count>=t.task_limit)return res.status(409).json({error:"Task limit reached."});}
      const {data,error}=await db.from("task_submissions").insert({task_id:taskId,telegram_id:user.id,proof:proof.trim()}).select("id,status").single();
      if(error?.code==="23505") return res.status(409).json({error:"You already submitted this task."}); if(error)throw error;
      return res.status(200).json({success:true,submission:data});
    }
    if(action==="create"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const {title,platform,description,taskUrl,rewardPoints,taskLimit}=req.body||{},pts=Number(rewardPoints),limit=Number(taskLimit||0);
      if(typeof title!=="string"||title.trim().length<3||title.length>120||typeof platform!=="string"||platform.trim().length<2||platform.length>40||typeof description!=="string"||description.trim().length<5||description.length>2000||!Number.isSafeInteger(pts)||pts<1||pts>100000||!Number.isSafeInteger(limit)||limit<0||(taskUrl&&(!/^https:\/\//i.test(taskUrl))))return res.status(400).json({error:"Check the task details."});
      const {data,error}=await db.from("tasks").insert({title:title.trim(),platform:platform.trim(),description:description.trim(),task_url:taskUrl||null,reward_points:pts,task_limit:limit}).select().single();if(error)throw error;
      return res.status(200).json({success:true,task:data});
    }
    if(action==="admin-list"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const {data,error}=await db.from("task_submissions").select("id,task_id,telegram_id,proof,status,created_at,tasks(title,platform,reward_points)").order("created_at",{ascending:false}).limit(200);if(error)throw error;
      return res.status(200).json({success:true,submissions:data||[]});
    }
    if(action==="review"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const id=Number(req.body?.submissionId),decision=req.body?.decision;
      if(!Number.isSafeInteger(id)||id<1||!["approve","reject"].includes(decision))return res.status(400).json({error:"Invalid review."});
      const {data,error}=await db.rpc("review_task_submission",{p_submission_id:id,p_action:decision});if(error)throw error;
      return res.status(200).json({success:true,result:data});
    }
    return res.status(400).json({error:"Unknown task action"});
  }catch(e){console.error("Pocketly tasks API:",e.message);return res.status(500).json({error:"Unable to process task request."});}
}