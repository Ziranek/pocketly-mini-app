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
    const admin=Boolean(process.env.ADMIN_TELEGRAM_ID) && String(user.id)===String(process.env.ADMIN_TELEGRAM_ID);
    const db=createClient(SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
    const {action}=req.body||{};
    if(action==="checkin-settings-get"){
      if(!admin)return res.status(403).json({success:false,error:"Admin access required"});
      const {data,error}=await db.from("platform_settings").select("value").eq("key","checkin_day_rewards").maybeSingle();
      if(error)throw error;
      const values=Array.isArray(data?.value)&&data.value.length===7&&data.value.every(v=>Number.isSafeInteger(Number(v))&&Number(v)>=1&&Number(v)<=100000)
        ? data.value.map(Number) : [5,10,15,20,25,30,50];
      return res.status(200).json({success:true,dayRewards:values});
    }
    if(action==="checkin-settings-save"){
      if(!admin)return res.status(403).json({success:false,error:"Admin access required"});
      const values=req.body?.dayRewards;
      if(!Array.isArray(values)||values.length!==7||values.some(v=>!Number.isSafeInteger(v)||v<1||v>100000))
        return res.status(400).json({success:false,error:"Enter seven whole-number rewards between 1 and 100,000."});
      const {error}=await db.from("platform_settings").upsert({key:"checkin_day_rewards",value:values,updated_at:new Date().toISOString(),updated_by:user.id},{onConflict:"key"});
      if(error)throw error;
      await db.from("admin_action_logs").insert({admin_telegram_id:user.id,action:"update_daily_checkin_rewards",details:{dayRewards:values}});
      return res.status(200).json({success:true,dayRewards:values});
    }
    if(action==="list"){
      const {data,error}=await db.from("tasks").select("id,title,platform,description,task_url,reward_points,task_limit,created_at").eq("is_active",true).eq("is_archived",false).order("created_at",{ascending:false});
      if(error) throw error;
      const {data:mine,error:e}=await db.from("task_submissions").select("task_id,status").eq("telegram_id",user.id);
      if(e) throw e;
      const statuses=new Map((mine||[]).map(x=>[x.task_id,x.status]));
      return res.status(200).json({success:true,tasks:(data||[]).map(t=>({...t,my_status:statuses.get(t.id)||null}))});
    }
    if(action==="submit"){
      const taskId=Number(req.body?.taskId),proof=typeof req.body?.proof==="string"?req.body.proof.trim():"",imageData=req.body?.imageData;
      const hasImage=typeof imageData==="string" && imageData.length>0;
      if(!Number.isSafeInteger(taskId)||taskId<1||(!proof && !hasImage)||(proof.length>0 && proof.length<3 && !hasImage)||proof.length>2000) return res.status(400).json({error:"Add at least 3 characters of written proof or upload a screenshot."});
      let proofImagePath=null;
      if(imageData){
        const match=String(imageData).match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
        if(!match) return res.status(400).json({error:"Use a JPG, PNG or WEBP image."});
        const bytes=Buffer.from(match[2],"base64");
        if(bytes.length>2*1024*1024) return res.status(413).json({error:"Image must be 2 MB or smaller."});
        const ext=match[1].split("/")[1].replace("jpeg","jpg"),path=`${user.id}/${taskId}-${Date.now()}.${ext}`;
        const {error:uploadError}=await db.storage.from("task-proofs").upload(path,bytes,{contentType:match[1],upsert:false});
        if(uploadError) throw uploadError;
        proofImagePath=path;
      }
      const {data:t,error:te}=await db.from("tasks").select("id,is_active,task_limit").eq("id",taskId).maybeSingle();
      if(te) throw te; if(!t?.is_active) return res.status(404).json({error:"Task unavailable."});
      if(t.task_limit>0){const {count,error}=await db.from("task_submissions").select("id",{count:"exact",head:true}).eq("task_id",taskId).in("status",["pending","approved"]);if(error)throw error;if(count>=t.task_limit)return res.status(409).json({error:"Task limit reached."});}
      // The database requires proof text of at least 3 characters, so image-only
      // submissions receive a descriptive placeholder while retaining the image path.
      const storedProof=proof.length>=3?proof:"Image proof attached."; 
      const {data,error}=await db.from("task_submissions").insert({task_id:taskId,telegram_id:user.id,proof:storedProof,proof_image_path:proofImagePath}).select("id,status").single();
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
      const {data,error}=await db.from("task_submissions").select("id,task_id,telegram_id,proof,proof_image_path,status,created_at,tasks(title,platform,reward_points)").order("created_at",{ascending:false}).limit(200);if(error)throw error;
      const submissions=await Promise.all((data||[]).map(async s=>{if(!s.proof_image_path)return s;const {data:signed}=await db.storage.from("task-proofs").createSignedUrl(s.proof_image_path,3600);return {...s,proof_image_url:signed?.signedUrl||null};}));
      return res.status(200).json({success:true,submissions});
    }
    if(action==="admin-tasks"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const {data,error}=await db.from("tasks").select("*").order("created_at",{ascending:false});if(error)throw error;
      return res.status(200).json({success:true,tasks:data||[]});
    }
    if(action==="update"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const id=Number(req.body?.taskId),{title,platform,description,taskUrl,rewardPoints,taskLimit,isActive}=req.body||{},pts=Number(rewardPoints),limit=Number(taskLimit||0);
      if(!Number.isSafeInteger(id)||id<1||typeof title!=="string"||title.trim().length<3||title.length>120||typeof platform!=="string"||platform.length>40||typeof description!=="string"||description.trim().length<5||description.length>2000||!Number.isSafeInteger(pts)||pts<1||pts>100000||!Number.isSafeInteger(limit)||limit<0||(taskUrl&&(!/^https:\/\//i.test(taskUrl))))return res.status(400).json({error:"Check the task details."});
      const {data,error}=await db.from("tasks").update({title:title.trim(),platform:platform.trim(),description:description.trim(),task_url:taskUrl||null,reward_points:pts,task_limit:limit,is_active:isActive!==false}).eq("id",id).select().single();if(error)throw error;
      return res.status(200).json({success:true,task:data});
    }
    if(action==="delete"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const id=Number(req.body?.taskId);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:"Invalid task."});
      const {data,error}=await db.from("tasks").update({is_active:false}).eq("id",id).select("id").single();if(error)throw error;
      return res.status(200).json({success:true,task:data});
    }
    if(action==="archive" || action==="unarchive"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const id=Number(req.body?.taskId);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:"Invalid task."});
      const {data:task,error:taskError}=await db.from("tasks").select("id,is_active,is_archived").eq("id",id).maybeSingle();
      if(taskError)throw taskError;
      if(!task)return res.status(404).json({error:"Task not found."});
      if(action==="archive" && task.is_active)return res.status(409).json({error:"Deactivate this task before archiving it."});
      const {data,error}=await db.from("tasks").update({is_archived:action==="archive"}).eq("id",id).select("id,is_archived").single();
      if(error)throw error;
      return res.status(200).json({success:true,task:data});
    }
    if(action==="permanent-delete"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const id=Number(req.body?.taskId);if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({error:"Invalid task."});
      const {data:task,error:taskError}=await db.from("tasks").select("id,is_active").eq("id",id).maybeSingle();
      if(taskError)throw taskError;
      if(!task)return res.status(404).json({error:"Task not found."});
      if(task.is_active)return res.status(409).json({error:"Deactivate this task before permanently deleting it."});
      const {count,error:countError}=await db.from("task_submissions").select("id",{count:"exact",head:true}).eq("task_id",id);
      if(countError)throw countError;
      if(count>0)return res.status(409).json({error:"This inactive task has submission history. It cannot be permanently deleted so user reward and approval records remain safe."});
      const {data,error}=await db.from("tasks").delete().eq("id",id).select("id").single();
      if(error)throw error;
      return res.status(200).json({success:true,task:data});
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