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
    const [profileResult, settingsResult] = await Promise.all([
      db.from("profiles").select("is_suspended").eq("telegram_id",user.id).maybeSingle(),
      db.from("platform_settings").select("key,value")
    ]);
    if(profileResult.error) throw profileResult.error;
    if(profileResult.data?.is_suspended && !admin) return res.status(403).json({success:false,error:"Your Pocketly account is suspended. Contact customer care for assistance."});
    if(settingsResult.error) throw settingsResult.error;
    const settings=Object.fromEntries((settingsResult.data||[]).map(x=>[x.key,x.value]));
    const setting=(key,fallback)=>settings[key]===undefined?fallback:settings[key];
    if(action==="list"){
      if(setting("community_tasks_enabled",true)===false || setting("maintenance_mode",false)===true) return res.status(200).json({success:true,tasks:[]});
      const {data,error}=await db.from("tasks").select("id,title,platform,description,task_url,reward_points,task_limit,created_at").eq("is_active",true).eq("is_archived",false).order("created_at",{ascending:false});
      if(error) throw error;
      const {data:mine,error:e}=await db.from("task_submissions").select("task_id,status,created_at").eq("telegram_id",user.id).order("created_at",{ascending:false});
      if(e) throw e;
      const {data:completed,error:completionError}=await db.from("task_completions").select("task_id").eq("telegram_id",user.id);
      if(completionError) throw completionError;
      const completedIds=new Set((completed||[]).map(row=>String(row.task_id)));
      // Normalize BIGINT IDs before matching and retain approved state from either source.
      const statuses=new Map();
      for(const submission of mine||[]){
        const key=String(submission.task_id);
        const current=statuses.get(key);
        if(!current || submission.status==="approved"){
          statuses.set(key,submission.status);
        }
      }
      const available=(data||[])
        .map(t=>({...t,my_status:completedIds.has(String(t.id))?"approved":(statuses.get(String(t.id))||null)}))
        .filter(t=>t.my_status!=="approved");
      return res.status(200).json({success:true,tasks:available});
    }
    if(action==="submit"){
      if(setting("community_tasks_enabled",true)===false || setting("maintenance_mode",false)===true) return res.status(403).json({success:false,error:"Community tasks are temporarily unavailable."});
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
      // The database requires proof text of at least 3 characters, so image-only
      // submissions receive a descriptive placeholder while retaining the image path.
      const storedProof=proof.length>=3?proof:"Image proof attached.";
      const {data,error}=await db.rpc("submit_task_with_limit",{
        p_task_id:taskId,
        p_telegram_id:user.id,
        p_proof:storedProof,
        p_proof_image_path:proofImagePath
      });
      if(error) {
        if(proofImagePath) {
          const {error:cleanupError}=await db.storage.from("task-proofs").remove([proofImagePath]);
          if(cleanupError) console.error("Task proof cleanup failed:",cleanupError.message);
        }
        const message=String(error.message||"");
        if(message.includes("Task limit reached")) return res.status(409).json({error:"Task limit reached."});
        if(message.includes("already submitted")) return res.status(409).json({error:"You already submitted this task."});
        if(message.includes("Task unavailable")) return res.status(404).json({error:"Task unavailable."});
        if(message.includes("Invalid task submission")) return res.status(400).json({error:"Invalid task submission."});
        throw error;
      }
      return res.status(200).json({success:true,submission:data.submission});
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
      const nextIsActive=isActive!==false;const {data,error}=await db.from("tasks").update({title:title.trim(),platform:platform.trim(),description:description.trim(),task_url:taskUrl||null,reward_points:pts,task_limit:limit,is_active:nextIsActive,is_archived:nextIsActive?false:undefined}).eq("id",id).select().single();if(error)throw error;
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
      const {data:rows,error:rowsError}=await db.from("task_submissions").select("id,status,proof_image_path").eq("task_id",id);
      if(rowsError)throw rowsError;
      if((rows||[]).some(row=>row.status==="pending"))return res.status(409).json({error:"This task still has pending submissions. Approve or reject them before permanently deleting the task."});
      const reviewed=(rows||[]).filter(row=>["approved","rejected"].includes(row.status));
      if(reviewed.length){
        const {error:deleteSubmissionsError}=await db.from("task_submissions").delete().eq("task_id",id).in("status",["approved","rejected"]);
        if(deleteSubmissionsError)throw deleteSubmissionsError;
        const proofPaths=reviewed.map(row=>row.proof_image_path).filter(Boolean);
        if(proofPaths.length){
          const {error:storageError}=await db.storage.from("task-proofs").remove(proofPaths);
          if(storageError)console.error("Reviewed task proof cleanup failed:",storageError.message);
        }
      }
      const {data,error}=await db.from("tasks").delete().eq("id",id).select("id").single();
      if(error)throw error;
      return res.status(200).json({success:true,task:data,removedSubmissions:reviewed.length});
    }
    if(action==="clear-reviewed"){
      if(!admin)return res.status(403).json({error:"Admin access required"});
      const status=req.body?.status;
      if(!["approved","rejected"].includes(status))return res.status(400).json({error:"Choose approved or rejected submissions."});
      const {data:rows,error:rowsError}=await db.from("task_submissions").select("id,proof_image_path").eq("status",status);
      if(rowsError)throw rowsError;
      if(!rows?.length)return res.status(200).json({success:true,deletedCount:0});
      const {data:deleted,error:deleteError}=await db.from("task_submissions").delete().eq("status",status).select("id");
      if(deleteError)throw deleteError;
      const proofPaths=rows.map(row=>row.proof_image_path).filter(Boolean);
      if(proofPaths.length){
        const {error:storageError}=await db.storage.from("task-proofs").remove(proofPaths);
        if(storageError)console.error("Reviewed task proof cleanup failed:",storageError.message);
      }
      return res.status(200).json({success:true,deletedCount:deleted?.length||0});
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