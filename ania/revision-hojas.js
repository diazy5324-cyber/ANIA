/* ANIA · recepción y revisión docente de hojas de respuesta fotografiadas. No ejecuta OCR ni califica automáticamente. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const BUCKET="ania-answer-sheets",MAX=20*1024*1024;
 const state={institutionId:null,exams:[],enrollments:[],students:[],reviews:[],busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[],allowed=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const say=(s,bad=false)=>{const n=host.querySelector("#ania-sheet-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 const studentName=id=>{const s=state.students.find(x=>x.id===id);return s?[s.first_names,s.last_names].filter(Boolean).join(" "):"Matrícula sin ficha visible";};
 const examLabel=e=>e.title+" · "+(e.exam_status==="published"?"Publicado":e.exam_status==="closed"?"Cerrado":"Borrador");
 async function load(){
  const c=auth(),ctx=snap();if(!db()||!c?.user||!ctx?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=ctx.activeInstitutionId;
  const [ex,en,st,rv]=await Promise.all([
   db().from("ania_mock_exams").select("id,title,assignment_id,academic_group_id,academic_year_id,subject_id,exam_status").eq("institution_id",state.institutionId).in("exam_status",["published","closed"]).order("created_at",{ascending:false}),
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status").eq("institution_id",state.institutionId).eq("enrollment_status","active").limit(1500),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",state.institutionId).limit(1500),
   db().from("ania_answer_sheet_reviews").select("id,institution_id,exam_id,assignment_id,academic_group_id,academic_year_id,enrollment_id,attempt_id,storage_path,original_filename,mime_type,size_bytes,review_status,manual_score,feedback,reviewed_at,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false}).limit(200)
  ]);
  for(const q of [ex,en,st,rv])if(q.error)throw q.error;
  state.exams=ex.data||[];state.enrollments=en.data||[];state.students=st.data||[];state.reviews=rv.data||[];
 }
 const formatSize=n=>n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(1)+" MB";
 function render(){
  const options=state.exams.map(e=>'<option value="'+esc(e.id)+'">'+esc(examLabel(e))+'</option>').join("");
  const cards=state.reviews.map(r=>{
   const exam=state.exams.find(e=>e.id===r.exam_id),status={uploaded:"Recibida",in_review:"En revisión",reviewed:"Revisada",needs_resubmission:"Requiere nueva carga"}[r.review_status]||r.review_status;
   const student=r.enrollment_id?state.enrollments.find(x=>x.id===r.enrollment_id):null;
   return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>'+esc(student?studentName(student.student_id):"Hoja sin matrícula asociada")+'</strong><span class="status">'+esc(status)+'</span></div><div style="font-size:11px;color:#68798a;margin-top:5px">'+esc(exam?.title||"Simulacro")+' · '+esc(r.original_filename)+' · '+formatSize(r.size_bytes)+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" data-download="'+esc(r.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Abrir hoja</button></div>'+(r.review_status!=="reviewed"?'<form data-review="'+esc(r.id)+'" style="display:grid;grid-template-columns:minmax(110px,160px) minmax(0,1fr) auto;gap:8px;align-items:end;margin-top:11px"><label class="ania-field">Puntaje manual<input name="manual_score" type="number" min="0" step="0.01" max="100000" value="'+(r.manual_score??"")+'" placeholder="Puntos"></label><label class="ania-field">Observación<textarea name="feedback" rows="2" maxlength="4000">'+esc(r.feedback||"")+'</textarea></label><button type="submit" style="border:0;border-radius:7px;background:#153a5b;color:#fff;padding:9px 10px">Guardar revisión</button></form>':'<p style="font-size:12px;color:#53697b;margin:8px 0 0">Puntaje registrado: <strong>'+Number(r.manual_score).toFixed(2)+'</strong> · '+esc(r.feedback||"Sin observaciones")+'</p>')+'</article>';
  }).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Revisión de hojas de respuesta</h3><span>Recepción digital y revisión docente</span></div><section class="panel" style="padding:20px"><div id="ania-sheet-message" aria-live="polite"></div><h3 style="margin:3px 0 12px">Cargar hoja fotografiada o escaneada</h3><form id="ania-sheet-upload" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px"><label class="ania-field">Simulacro<select name="exam_id" required><option value="">Selecciona simulacro…</option>'+options+'</select></label><label class="ania-field">Estudiante / matrícula<select name="enrollment_id"><option value="">Sin asociar estudiante</option></select></label><label class="ania-field" style="grid-column:1/-1">Fotografía o PDF (máximo 20 MB)<input name="sheet" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Cargar hoja para revisión</button></form><p style="font-size:11px;color:#68798a">Formatos admitidos: JPG, PNG, WEBP y PDF. La hoja se guarda en almacenamiento privado y solo la consultan usuarios autorizados de la asignación o institución.</p><div class="sectionhead" style="margin:22px 0 10px"><h3>Hojas recibidas</h3><span>'+state.reviews.length+' registros recientes</span></div><div style="display:grid;gap:9px">'+(cards||'<p style="font-size:13px;color:#68798a">Todavía no hay hojas cargadas.</p>')+'</div></section><p class="notice">La revisión es manual por parte del docente. ANIA no interpreta imágenes mediante OCR ni genera calificaciones automáticas a partir de una fotografía. El puntaje aquí registrado es un dato de revisión y no modifica por sí solo el boletín ni las calificaciones oficiales.</p>';
  const form=host.querySelector("#ania-sheet-upload");
  form?.elements.exam_id.addEventListener("change",()=>{
   const e=state.exams.find(x=>x.id===form.elements.exam_id.value);
   const rows=e?state.enrollments.filter(x=>x.academic_group_id===e.academic_group_id&&x.academic_year_id===e.academic_year_id):[];
   form.elements.enrollment_id.innerHTML='<option value="">Sin asociar estudiante</option>'+rows.map(x=>'<option value="'+esc(x.id)+'">'+esc(studentName(x.student_id))+'</option>').join("");
  });
  form?.addEventListener("submit",upload);
  host.querySelectorAll("[data-download]").forEach(b=>b.addEventListener("click",()=>download(b.dataset.download)));
  host.querySelectorAll("[data-review]").forEach(f=>f.addEventListener("submit",saveReview));
 }
 async function upload(ev){
  ev.preventDefault();if(state.busy)return;state.busy=true;
  const f=ev.currentTarget,b=f.querySelector("button[type=submit]");b.disabled=true;b.textContent="Cargando…";
  try{
   if(!navigator.onLine)throw new Error("Necesitas conexión para cargar una hoja.");
   const exam=state.exams.find(e=>e.id===f.elements.exam_id.value),file=f.elements.sheet.files[0];
   if(!exam)throw new Error("Selecciona un simulacro válido.");
   if(!file)throw new Error("Selecciona una fotografía o PDF.");
   if(file.size<1||file.size>MAX)throw new Error("El archivo debe pesar entre 1 byte y 20 MB.");
   if(!["image/jpeg","image/png","image/webp","application/pdf"].includes(file.type))throw new Error("Formato no permitido. Usa JPG, PNG, WEBP o PDF.");
   const id=crypto.randomUUID(),ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/pdf":"pdf"})[file.type];
   const path=state.institutionId+"/"+exam.assignment_id+"/"+id+"."+ext;
   const c=auth(),payload={id,institution_id:state.institutionId,exam_id:exam.id,assignment_id:exam.assignment_id,academic_group_id:exam.academic_group_id,academic_year_id:exam.academic_year_id,enrollment_id:f.elements.enrollment_id.value||null,storage_path:path,original_filename:file.name.slice(0,255),mime_type:file.type,size_bytes:file.size,review_status:"uploaded",created_by:c.user.id};
   const inserted=await db().from("ania_answer_sheet_reviews").insert(payload);if(inserted.error)throw inserted.error;
   const uploaded=await db().storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});
   if(uploaded.error){await db().from("ania_answer_sheet_reviews").update({review_status:"needs_resubmission",feedback:"La carga del archivo falló. Conserva el registro de incidencia y crea una nueva carga cuando el archivo esté listo."}).eq("id",id);throw new Error("El registro de incidencia se conservó; crea una nueva carga cuando el archivo esté listo. Detalle: "+uploaded.error.message);}
   await load();render();say("Hoja cargada correctamente. Quedó disponible para revisión docente.");
  }catch(err){say(err.message||"No se pudo cargar la hoja.",true);}finally{state.busy=false;}
 }
 async function download(id){
  const row=state.reviews.find(x=>x.id===id);if(!row)return;
  const {data,error}=await db().storage.from(BUCKET).createSignedUrl(row.storage_path,90);
  if(error){say("No fue posible abrir la hoja: "+error.message,true);return;}
  const a=document.createElement("a");a.href=data.signedUrl;a.target="_blank";a.rel="noopener noreferrer";a.click();
 }
 async function saveReview(ev){
  ev.preventDefault();const f=ev.currentTarget,id=f.dataset.review,row=state.reviews.find(x=>x.id===id);if(!row)return;
  const raw=f.elements.manual_score.value,score=raw===""?null:Number(raw),feedback=f.elements.feedback.value.trim();
  if(score===null||!Number.isFinite(score)||score<0){say("Registra un puntaje válido para cerrar la revisión.",true);return;}
  const {error}=await db().from("ania_answer_sheet_reviews").update({review_status:"reviewed",manual_score:score,feedback}).eq("id",id).eq("institution_id",state.institutionId);
  if(error){say(error.message,true);return;}await load();render();say("Revisión guardada. El puntaje no se ha trasladado al boletín académico.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para revisar hojas de respuesta.</div>';return;}
  if(c.error||!allowed()){host.innerHTML='<div class="notice">Tu rol no tiene permiso para este módulo.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar las hojas.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="revision-hojas")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="revision-hojas"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="revision-hojas"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="revision-hojas"]'))draw();
})();