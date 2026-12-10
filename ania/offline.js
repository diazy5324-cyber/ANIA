/* ANIA Offline Core · caché cifrado y cola idempotente. No sustituye la autorización RLS. */
(() => {
 "use strict";
 const DB_NAME="ania-offline-v1",DB_VERSION=1;
 let dbPromise=null;
 const listeners=new Set();
 const isCurrentOwner=ownerId=>{const auth=window.ANIA_AUTH_CONTEXT;return Boolean(ownerId&&auth?.ready===true&&auth.user?.id===ownerId&&!auth.error);};
 const emit=()=>{for(const fn of listeners){try{fn(api.status());}catch(_){}}window.dispatchEvent(new CustomEvent("ania:offline:change",{detail:api.status()}));};
 function openDB(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
   if(!("indexedDB" in window)){reject(new Error("Este navegador no permite almacenamiento offline seguro."));return;}
   const req=indexedDB.open(DB_NAME,DB_VERSION);
   req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains("keys"))d.createObjectStore("keys",{keyPath:"ownerId"});if(!d.objectStoreNames.contains("records"))d.createObjectStore("records",{keyPath:"id"});if(!d.objectStoreNames.contains("queue"))d.createObjectStore("queue",{keyPath:"id"});};
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error("No se pudo abrir el almacenamiento offline."));
  });return dbPromise;
 }
 function request(store,mode,action){
  return openDB().then(d=>new Promise((resolve,reject)=>{const tx=d.transaction(store,mode),s=tx.objectStore(store);let req;try{req=action(s);}catch(e){reject(e);return;}req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error("Error de almacenamiento local."));}));
 }
 async function getKey(ownerId){
  let row=await request("keys","readonly",s=>s.get(ownerId));
  if(row?.key)return row.key;
  const key=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
  try{await request("keys","readwrite",s=>s.put({ownerId,key,createdAt:Date.now()}));return key;}
  catch(e){const current=await request("keys","readonly",s=>s.get(ownerId));if(current?.key)return current.key;throw e;}
 }
 async function seal(ownerId,value){
  if(!crypto?.subtle)throw new Error("Este navegador no ofrece cifrado local.");
  const key=await getKey(ownerId),iv=crypto.getRandomValues(new Uint8Array(12)),plain=new TextEncoder().encode(JSON.stringify(value));
  const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,plain);
  return {iv:Array.from(iv),cipher:Array.from(new Uint8Array(encrypted))};
 }
 async function unseal(ownerId,record){
  const key=await getKey(ownerId),plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(record.iv)},key,new Uint8Array(record.cipher));
  return JSON.parse(new TextDecoder().decode(plain));
 }
 async function cachePut(ownerId,key,value){
  const encrypted=await seal(ownerId,value);
  await request("records","readwrite",s=>s.put({id:ownerId+":"+key,ownerId,key,iv:encrypted.iv,cipher:encrypted.cipher,updatedAt:Date.now()}));
 }
 async function cacheGet(ownerId,key){
  const row=await request("records","readonly",s=>s.get(ownerId+":"+key));
  if(!row)return null;
  try{return await unseal(ownerId,row);}catch(_){return null;}
 }
 async function authPut(ownerId,snapshot){
  await cachePut(ownerId,"auth-snapshot",{...snapshot,verifiedAt:Date.now()});
 }
 async function authGet(ownerId){
  const row=await cacheGet(ownerId,"auth-snapshot");
  if(!row||!row.verifiedAt||Date.now()-row.verifiedAt>12*60*60*1000)return null;
  return row;
 }
 async function enqueueAttendance(ownerId,payload){
  if(!ownerId||payload?.recorded_by!==ownerId)throw new Error("No se puede guardar una operación sin identidad autenticada.");
  const encrypted=await seal(ownerId,payload),id=crypto.randomUUID();
  await request("queue","readwrite",s=>s.put({id,ownerId,institutionId:payload.institution_id,kind:"attendance",iv:encrypted.iv,cipher:encrypted.cipher,createdAt:Date.now(),attempts:0}));
  emit();return id;
 }
 async function pending(ownerId){
  const all=await request("queue","readonly",s=>s.getAll());
  return all.filter(x=>!ownerId||x.ownerId===ownerId).length;
 }
 async function flushAttendance(supabase,ownerId){
  if(!navigator.onLine||!supabase||!ownerId)return {synced:0,pending:await pending(ownerId)};
  const all=await request("queue","readonly",s=>s.getAll()),items=all.filter(x=>x.ownerId===ownerId&&x.kind==="attendance").sort((a,b)=>a.createdAt-b.createdAt);
  let synced=0;
  for(const item of items){
   try{
    if(!isCurrentOwner(ownerId))break;
    const payload=await unseal(ownerId,item);
    if(!isCurrentOwner(ownerId))break;
    if(payload.recorded_by!==ownerId||payload.institution_id!==item.institutionId)throw new Error("La identidad o institución de la operación no coincide.");
    const {error}=await supabase.from("ania_attendance_records").upsert(payload,{onConflict:"lesson_plan_id,enrollment_id"});
    if(error){await request("queue","readwrite",s=>s.put({...item,attempts:(item.attempts||0)+1,lastError:String(error.message||"No autorizado").slice(0,180)}));continue;}
    await request("queue","readwrite",s=>s.delete(item.id));synced++;
   }catch(e){await request("queue","readwrite",s=>s.put({...item,attempts:(item.attempts||0)+1,lastError:String(e.message||"Error").slice(0,180)}));}
  }
  emit();return {synced,pending:await pending(ownerId)};
 }
 async function enqueueLessonPlan(ownerId,payload){
  if(!ownerId||payload?.created_by!==ownerId||payload?.lesson_status!=="draft"||!payload?.institution_id||!payload?.assignment_id||!payload?.grading_period_id||!payload?.title)throw new Error("La planeación offline no contiene una identidad y un alcance válidos.");
  const row={...payload,id:payload.id||crypto.randomUUID()};
  const encrypted=await seal(ownerId,row);
  await request("queue","readwrite",s=>s.put({id:crypto.randomUUID(),ownerId,institutionId:row.institution_id,kind:"lesson-plan",iv:encrypted.iv,cipher:encrypted.cipher,createdAt:Date.now(),attempts:0}));
  emit();return row.id;
 }
 async function flushLessonPlans(supabase,ownerId){
  if(!navigator.onLine||!supabase||!ownerId)return {synced:0,pending:await pending(ownerId)};
  const all=await request("queue","readonly",s=>s.getAll()),items=all.filter(x=>x.ownerId===ownerId&&x.kind==="lesson-plan").sort((a,b)=>a.createdAt-b.createdAt);
  let synced=0;
  for(const item of items){
   try{
    if(!isCurrentOwner(ownerId))break;
    const payload=await unseal(ownerId,item);
    if(!isCurrentOwner(ownerId))break;
    if(payload.created_by!==ownerId||payload.institution_id!==item.institutionId||payload.lesson_status!=="draft")throw new Error("La identidad o el alcance de la planeación cambió.");
    const {error}=await supabase.from("ania_lesson_plans").upsert(payload,{onConflict:"id"});
    if(error){await request("queue","readwrite",s=>s.put({...item,attempts:(item.attempts||0)+1,lastError:String(error.message||"No autorizado").slice(0,180)}));continue;}
    await request("queue","readwrite",s=>s.delete(item.id));synced++;
   }catch(e){await request("queue","readwrite",s=>s.put({...item,attempts:(item.attempts||0)+1,lastError:String(e.message||"Error").slice(0,180)}));}
  }
  emit();return {synced,pending:await pending(ownerId)};
 }
 async function enqueueActivitySubmission(ownerId,payload){
  if(!ownerId||payload?.student_user_id!==ownerId||payload?.submission_status!=="submitted"||!payload?.institution_id||!payload?.activity_id||!payload?.enrollment_id||!payload?.content||String(payload.content).length>12000)throw new Error("La entrega offline no contiene identidad o alcance válidos.");
  const encrypted=await seal(ownerId,payload),id=crypto.randomUUID();
  await request("queue","readwrite",s=>s.put({id,ownerId,institutionId:payload.institution_id,kind:"activity-submission",iv:encrypted.iv,cipher:encrypted.cipher,createdAt:Date.now(),attempts:0}));
  emit();return id;
 }
 async function pendingActivitySubmissions(ownerId){
  const all=await request("queue","readonly",s=>s.getAll()),items=all.filter(x=>x.ownerId===ownerId&&x.kind==="activity-submission").sort((a,b)=>a.createdAt-b.createdAt),out=[];
  for(const item of items){try{out.push({...await unseal(ownerId,item),queueId:item.id,offline_pending:true,lastError:item.lastError||null,attempts:item.attempts||0});}catch(_){ }}
  return out;
 }
 async function flushActivitySubmissions(supabase,ownerId){
  if(!navigator.onLine||!supabase||!ownerId)return {synced:0,pending:await pending(ownerId)};
  const all=await request("queue","readonly",s=>s.getAll()),items=all.filter(x=>x.ownerId===ownerId&&x.kind==="activity-submission").sort((a,b)=>a.createdAt-b.createdAt);
  let synced=0;
  for(const item of items){
   try{
    if(!isCurrentOwner(ownerId))break;
    const payload=await unseal(ownerId,item);
    if(!isCurrentOwner(ownerId))break;
    if(payload.student_user_id!==ownerId||payload.institution_id!==item.institutionId||payload.submission_status!=="submitted")throw new Error("La identidad o institución de la entrega cambió.");
    const {error}=await supabase.from("ania_activity_submissions").upsert(payload,{onConflict:"activity_id,enrollment_id"});
    if(error){await request("queue","readwrite",s=>s.put({...item,attempts:(item.attempts||0)+1,lastError:String(error.message||"No autorizado").slice(0,180)}));continue;}
    await request("queue","readwrite",s=>s.delete(item.id));synced++;
   }catch(e){await request("queue","readwrite",s=>s.put({...item,attempts:(item.attempts||0)+1,lastError:String(e.message||"Error").slice(0,180)}));}
  }
  emit();return {synced,pending:await pending(ownerId)};
 }
 const api={
  status(){return {online:navigator.onLine};},
  subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},
  cachePut,cacheGet,authPut,authGet,enqueueAttendance,flushAttendance,enqueueLessonPlan,flushLessonPlans,enqueueActivitySubmission,pendingActivitySubmissions,flushActivitySubmissions,pending,
  async start(){
   if("serviceWorker" in navigator){try{await navigator.serviceWorker.register("./sw.js",{scope:"./"});}catch(e){console.warn("ANIA: no se pudo registrar el modo instalable",e);}}
   const top=document.querySelector(".topbar");if(top&&!document.getElementById("ania-offline-indicator")){const badge=document.createElement("div");badge.id="ania-offline-indicator";badge.style.cssText="font-size:11px;color:#53697b;padding:7px 10px;border:1px solid #e4eaf0;border-radius:9px;margin-left:auto;margin-right:16px";top.insertBefore(badge,top.querySelector(".user"));}
   const refresh=async()=>{const badge=document.getElementById("ania-offline-indicator");if(!badge)return;const owner=window.ANIA_AUTH_CONTEXT?.user?.id;let count=0;try{if(owner)count=await pending(owner);}catch(_){}badge.textContent=navigator.onLine?"En línea"+(count?" · "+count+" pendiente(s)":""):"Sin conexión"+(count?" · "+count+" pendiente(s)":"");badge.style.color=navigator.onLine?"#24745b":"#a36a16";};
   const syncSubmissions=async()=>{const owner=window.ANIA_AUTH_CONTEXT?.user?.id;if(!owner||!navigator.onLine||!window.ANIA_SUPABASE)return;try{const result=await flushActivitySubmissions(window.ANIA_SUPABASE,owner);if(result.synced)console.info("ANIA: entregas académicas sincronizadas",result.synced);}catch(error){console.warn("ANIA: no se pudieron sincronizar entregas",error);}};window.addEventListener("ania:authorization",()=>{refresh();syncSubmissions();});window.addEventListener("ania:offline:change",refresh);window.addEventListener("online",syncSubmissions);refresh();emit();
  }
 };
 window.ANIA_OFFLINE=api;
 window.addEventListener("online",emit);window.addEventListener("offline",emit);
 api.start();
})();