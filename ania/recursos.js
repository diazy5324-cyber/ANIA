/* ANIA · biblioteca institucional privada de recursos de aprendizaje. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const BUCKET="ania-learning-resources",MAX=20*1024*1024;
 const state={institutionId:null,assignments:[],groups:[],subjects:[],resources:[],busy:false,filter:"all"};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[],teacher=()=>roles().includes("teacher"),student=()=>roles().includes("student"),admin=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const msg=(s,bad=false)=>{const n=host.querySelector("#ania-resource-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 const fileTypes=["application/pdf","image/png","image/jpeg","image/webp","text/plain","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.openxmlformats-officedocument.presentationml.presentation","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"];
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [r,g,s,a]=await Promise.all([
   db().from("ania_learning_resources").select("id,institution_id,assignment_id,academic_group_id,academic_year_id,subject_id,title,description,resource_type,storage_path,external_url,file_name,mime_type,size_bytes,resource_status,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false}),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId),
   db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active")
  ]);
  for(const q of [r,g,s,a])if(q.error)throw q.error;
  state.resources=r.data||[];state.groups=g.data||[];state.subjects=s.data||[];state.assignments=a.data||[];
 }
 const assignmentLabel=a=>{const g=state.groups.find(x=>x.id===a.academic_group_id),s=state.subjects.find(x=>x.id===a.subject_id);return (s?.name||"Asignatura")+" · "+(g?.name||"Grupo");};
 const formatSize=n=>!n?"":n<1024? n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(1)+" MB";
 function render(){
  const c=auth(),membership=snap()?.memberships?.find(m=>m.institution_id===state.institutionId&&m.user_id===c?.user?.id);
  const own=state.assignments.filter(a=>admin()||a.teacher_membership_id===membership?.id);
  const canManage=teacher()||admin();
  const filtered=state.resources.filter(r=>state.filter==="all"||r.resource_status===state.filter);
  const assignmentOptions=own.map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+'</option>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Recursos y aula virtual</h3><span>Biblioteca privada por grupo y asignación</span></div><section class="panel" style="padding:20px"><div id="ania-resource-message" aria-live="polite"></div>'+
   (canManage&&own.length?'<h3 style="margin:4px 0 12px">Publicar un recurso</h3><form id="ania-resource-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px"><label class="ania-field">Grupo y asignatura<select name="assignment_id" required><option value="">Selecciona asignación</option>'+assignmentOptions+'</select></label><label class="ania-field">Título<input name="title" maxlength="180" required placeholder="Nombre del material"></label><label class="ania-field">Tipo de recurso<select name="resource_type"><option value="document">Documento</option><option value="presentation">Presentación</option><option value="worksheet">Taller o guía</option><option value="image">Imagen</option><option value="audio">Audio</option><option value="video_link">Video (enlace)</option><option value="external_link">Enlace externo</option><option value="other">Otro</option></select></label><label class="ania-field" style="grid-column:1/-1">Descripción<textarea name="description" maxlength="8000" rows="2" placeholder="Indicaciones para los estudiantes"></textarea></label><label class="ania-field" id="ania-resource-file-wrap" style="grid-column:1/-1">Archivo (máximo 20 MB)<input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.docx,.pptx,.xlsx"></label><label class="ania-field" id="ania-resource-url-wrap" style="grid-column:1/-1;display:none">Enlace externo<input name="external_url" type="url" maxlength="2000" placeholder="https://…"></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar recurso como borrador</button></form><p style="font-size:11px;color:#68798a">Los archivos quedan en un bucket privado. Solo los docentes asignados y los estudiantes matriculados del grupo podrán abrir recursos publicados.</p>':'')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>Biblioteca de recursos</h3><span>'+filtered.length+' recursos visibles</span></div><label class="ania-field" style="max-width:230px">Filtrar<select id="ania-resource-filter"><option value="all" '+(state.filter==="all"?"selected":"")+'>Todos los estados</option><option value="published" '+(state.filter==="published"?"selected":"")+'>Publicados</option><option value="draft" '+(state.filter==="draft"?"selected":"")+'>Borradores</option><option value="archived" '+(state.filter==="archived"?"selected":"")+'>Archivados</option></select></label><div style="display:grid;gap:9px;margin-top:12px">'+(filtered.length?filtered.map(r=>{const g=state.groups.find(x=>x.id===r.academic_group_id),s=state.subjects.find(x=>x.id===r.subject_id),editable=canManage&&(admin()||own.some(a=>a.id===r.assignment_id));return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><strong>'+esc(r.title)+'</strong><span class="status">'+esc(({draft:"Borrador",published:"Publicado",archived:"Archivado"})[r.resource_status]||r.resource_status)+'</span></div><div style="font-size:11px;color:#68798a;margin-top:4px">'+esc((s?.name||"Asignatura")+" · "+(g?.name||"Grupo")+" · "+({document:"Documento",presentation:"Presentación",worksheet:"Guía",image:"Imagen",audio:"Audio",video_link:"Video",external_link:"Enlace",other:"Otro"}[r.resource_type]||r.resource_type))+(r.file_name?" · "+esc(r.file_name):"")+(r.size_bytes?" · "+formatSize(r.size_bytes):"")+'</div>'+(r.description?'<p style="font-size:12px;color:#53697b;margin:7px 0">'+esc(r.description)+'</p>':'')+'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'+(["external_link","video_link"].includes(r.resource_type)?'<button type="button" data-open-url="'+esc(r.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Abrir enlace</button>':r.storage_path?'<button type="button" data-download="'+esc(r.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Descargar archivo</button>':'')+(editable&&r.resource_status==="draft"?'<button type="button" data-publish="'+esc(r.id)+'" style="border:0;background:#1c6c68;color:#fff;border-radius:7px;padding:7px 10px">Publicar</button>':'')+(editable&&r.resource_status==="published"?'<button type="button" data-archive="'+esc(r.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Archivar</button>':'')+'</div></article>';}).join(""):'<p style="font-size:13px;color:#68798a">No hay recursos para mostrar con este filtro. No se crean materiales de demostración.</p>')+'</div></section><p class="notice">Los archivos se almacenan en un bucket privado de Supabase Storage. La autorización se verifica en PostgreSQL y en Storage; los enlaces de descarga no son públicos.</p>';
  host.querySelector("#ania-resource-filter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
  const form=host.querySelector("#ania-resource-form");
  form?.elements.resource_type.addEventListener("change",()=>{const ext=["external_link","video_link"].includes(form.elements.resource_type.value);host.querySelector("#ania-resource-file-wrap").style.display=ext?"none":"grid";host.querySelector("#ania-resource-url-wrap").style.display=ext?"grid":"none";form.elements.file.required=!ext;form.elements.external_url.required=ext;});
  form?.addEventListener("submit",create);
  host.querySelectorAll("[data-publish]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.publish,"published")));
  host.querySelectorAll("[data-archive]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.archive,"archived")));
  host.querySelectorAll("[data-download]").forEach(b=>b.addEventListener("click",()=>download(b.dataset.download)));
  host.querySelectorAll("[data-open-url]").forEach(b=>b.addEventListener("click",()=>openExternal(b.dataset.openUrl)));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const form=e.currentTarget,b=form.querySelector("button");b.disabled=true;b.textContent="Guardando…";
  let resourceId=null;
  try{
   if(!navigator.onLine)throw new Error("Para publicar recursos necesitas conexión a internet.");
   const fd=new FormData(form),assignment=state.assignments.find(a=>a.id===String(fd.get("assignment_id")));
   if(!assignment)throw new Error("La asignación seleccionada no está disponible.");
   const group=state.groups.find(g=>g.id===assignment.academic_group_id),file=form.elements.file.files[0],type=String(fd.get("resource_type"));
   const external=["external_link","video_link"].includes(type),url=String(fd.get("external_url")||"").trim();
   if(external){const parsed=new URL(url);if(!["https:","http:"].includes(parsed.protocol))throw new Error("El enlace debe usar HTTPS o HTTP.");}
   else {if(!file)throw new Error("Selecciona un archivo.");if(file.size>MAX)throw new Error("El archivo supera el límite de 20 MB.");if(!fileTypes.includes(file.type))throw new Error("El formato no está permitido. Usa PDF, imágenes, TXT, DOCX, PPTX o XLSX.");}
   const extension=external?null:(file.name.split(".").pop()||"bin").toLowerCase().replace(/[^a-z0-9]/g,"");
   const path=external?null:state.institutionId+"/"+assignment.id+"/"+crypto.randomUUID()+"."+extension;
   const payload={institution_id:state.institutionId,assignment_id:assignment.id,academic_group_id:assignment.academic_group_id,academic_year_id:group.academic_year_id,subject_id:assignment.subject_id,title:String(fd.get("title")).trim(),description:String(fd.get("description")||"").trim()||null,resource_type:type,storage_path:path,external_url:external?url:null,file_name:external?null:file.name,mime_type:external?null:file.type,size_bytes:external?null:file.size,resource_status:"draft"};
   const inserted=await db().from("ania_learning_resources").insert(payload).select("id").single();if(inserted.error)throw inserted.error;resourceId=inserted.data.id;
   if(file){const uploaded=await db().storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});if(uploaded.error){await db().from("ania_learning_resources").delete().eq("id",resourceId);throw uploaded.error;}}
   msg("Recurso guardado como borrador. Puedes revisarlo y publicarlo cuando esté listo.");
   await load();render();
  }catch(err){msg(err.message||"No se pudo guardar el recurso.",true);}finally{state.busy=false;}
 }
 async function setStatus(id,status){
  if(!navigator.onLine){msg("Conéctate para modificar el estado del recurso.",true);return;}
  const {error}=await db().from("ania_learning_resources").update({resource_status:status}).eq("id",id);
  if(error){msg(error.message,true);return;}await load();render();msg(status==="published"?"Recurso publicado para el grupo.":"Recurso archivado.");
 }
 async function download(id){
  if(!navigator.onLine){msg("Conéctate a internet para descargar el archivo.",true);return;}
  const r=state.resources.find(x=>x.id===id);if(!r?.storage_path)return;
  const {data,error}=await db().storage.from(BUCKET).download(r.storage_path);if(error){msg(error.message,true);return;}
  const url=URL.createObjectURL(data),a=document.createElement("a");a.href=url;a.download=r.file_name||"recurso";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 function openExternal(id){const r=state.resources.find(x=>x.id===id);if(!r?.external_url)return;const u=new URL(r.external_url);if(!["https:","http:"].includes(u.protocol)){msg("Enlace externo no válido.",true);return;}window.open(u.href,"_blank","noopener,noreferrer");}
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar recursos.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher","student"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a los recursos de aprendizaje.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los recursos.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="recursos")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="recursos"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="recursos"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="recursos"]'))draw();
})();