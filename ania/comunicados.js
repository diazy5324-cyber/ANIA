/* ANIA · comunicados institucionales y confirmaciones de lectura. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,announcements:[],groups:[],assignments:[],reads:[],messages:[],busy:false,offlineMode:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>auth()?.roles||[];
 const teacher=()=>roles().includes("teacher"),manager=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-announcement-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;const key="announcements:bundle:"+state.institutionId,offline=window.ANIA_OFFLINE;
  state.offlineMode=!navigator.onLine;
  if(!navigator.onLine){
   const cached=await offline?.cacheGet(c.user.id,key);if(!cached)throw new Error("No hay comunicados guardados para este dispositivo. Conéctate y abre el módulo antes de trabajar sin internet.");
   state.announcements=cached.announcements||[];state.groups=cached.groups||[];state.reads=cached.reads||[];state.assignments=cached.assignments||[];state.messages=cached.messages||[];return;
  }
  state.offlineMode=false;
  const [ar,gr,rd,mr]=await Promise.all([
   db().from("ania_announcements").select("id,institution_id,target_type,academic_group_id,academic_year_id,title,body,priority,announcement_status,published_at,expires_at,created_by,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false}),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId).order("name"),
   db().from("ania_announcement_reads").select("announcement_id,read_at").eq("institution_id",state.institutionId).eq("user_id",c.user.id),
   db().from("ania_announcement_messages").select("id,announcement_id,sender_user_id,body,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:true}).limit(1000)
  ]);
  for(const q of [ar,gr,rd,mr])if(q.error)throw q.error;state.announcements=ar.data||[];state.groups=gr.data||[];state.reads=rd.data||[];state.messages=mr.data||[];
  if(teacher()&&!manager()){
   const a=await db().from("ania_teacher_assignments").select("id,academic_group_id,teacher_membership_id,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active");
   if(a.error)throw a.error;state.assignments=a.data||[];
  }else state.assignments=[];
  try{await offline?.cachePut(c.user.id,key,{announcements:state.announcements,groups:state.groups,reads:state.reads,assignments:state.assignments,messages:state.messages});}catch(cacheError){console.warn("ANIA: no se pudo guardar caché de comunicados",cacheError);}
 }
 const groupName=id=>state.groups.find(g=>g.id===id)?.name||"Toda la institución";
 function render(){
  const allowedGroups=manager()?state.groups:state.groups.filter(g=>state.assignments.some(a=>a.academic_group_id===g.id));
  const options=allowedGroups.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join("");
  const items=state.announcements.map(a=>{const read=state.reads.some(r=>r.announcement_id===a.id),editable=manager()||(teacher()&&a.target_type==="group"&&state.assignments.some(x=>x.academic_group_id===a.academic_group_id)),messages=state.messages.filter(m=>m.announcement_id===a.id);return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><strong>'+esc(a.title)+'</strong><span class="status">'+esc(({draft:"Borrador",published:"Publicado",archived:"Archivado"})[a.announcement_status]||a.announcement_status)+'</span></div><div style="font-size:11px;color:#68798a;margin:5px 0">'+esc(a.target_type==="institution"?"Toda la institución":groupName(a.academic_group_id))+' · '+esc(({low:"Prioridad baja",normal:"Normal",high:"Prioridad alta"})[a.priority]||a.priority)+(a.published_at?" · "+esc(new Date(a.published_at).toLocaleDateString("es-CO")):"")+'</div><p style="font-size:13px;white-space:pre-wrap;color:#53697b;margin:8px 0">'+esc(a.body)+'</p><div style="display:flex;gap:8px;flex-wrap:wrap">'+(a.announcement_status==="published"&&!editable&&!read&&!state.offlineMode?'<button type="button" data-read="'+esc(a.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Marcar como leído</button>':'')+(a.announcement_status==="published"&&!editable&&read?'<span class="status">Leído</span>':'')+(editable&&!state.offlineMode&&a.announcement_status==="draft"?'<button type="button" data-publish="'+esc(a.id)+'" style="border:0;background:#1c6c68;color:#fff;border-radius:7px;padding:7px 10px">Publicar</button>':'')+(editable&&navigator.onLine&&a.announcement_status==="published"?'<button type="button" data-archive="'+esc(a.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Archivar</button>':'')+'</div>'+(a.announcement_status==="published"?'<div style="border-top:1px solid #edf1f4;margin-top:12px;padding-top:10px"><strong style="font-size:12px">Conversación del comunicado</strong>'+(messages.length?messages.map(m=>'<p style="font-size:12px;background:#f5f8fa;padding:7px 9px;border-radius:7px;margin:6px 0"><strong>'+esc(m.sender_user_id===auth().user.id?"Tú":"Participante")+'</strong> · '+esc(new Date(m.created_at).toLocaleString("es-CO"))+'<br>'+esc(m.body)+'</p>').join(""):'<p style="font-size:11px;color:#68798a">Aún no hay respuestas.</p>')+(state.offlineMode?"":'<form data-reply="'+esc(a.id)+'" style="display:flex;gap:7px;align-items:end;margin-top:8px"><label class="ania-field" style="flex:1">Responder<textarea name="body" rows="2" maxlength="4000" required placeholder="Escribe una respuesta para los destinatarios…"></textarea></label><button type="submit" style="border:0;border-radius:7px;background:#245b88;color:#fff;padding:9px 12px">Enviar</button></form>')+'</div>':"")+'</article>';}).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Comunicados y mensajes institucionales</h3><span>Información por institución o grupo</span></div><section class="panel" style="padding:20px"><div id="ania-announcement-message"></div>'+
   (!state.offlineMode&&(manager()||teacher())&&allowedGroups.length?'<h3 style="margin:3px 0 12px">Crear comunicado</h3><form id="ania-announcement-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Destinatarios<select name="target_type" '+(manager()?"":"disabled")+'><option value="group">Grupo</option>'+(manager()?'<option value="institution">Toda la institución</option>':'')+'</select></label><label class="ania-field" id="ania-announcement-group-wrap">Grupo<select name="academic_group_id" required><option value="">Selecciona grupo</option>'+options+'</select></label><label class="ania-field">Prioridad<select name="priority"><option value="normal">Normal</option><option value="high">Alta</option><option value="low">Baja</option></select></label><label class="ania-field">Título<input name="title" maxlength="180" required></label><label class="ania-field">Fecha de vencimiento (opcional)<input name="expires_at" type="date"></label><label class="ania-field" style="grid-column:1/-1">Mensaje<textarea name="body" rows="3" maxlength="12000" required></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar borrador</button></form>':'')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>Comunicados visibles</h3><span>'+state.announcements.length+' comunicados</span></div><div style="display:grid;gap:9px">'+(items||'<p style="font-size:13px;color:#68798a">No hay comunicados disponibles.</p>')+'</div></section><p class="notice">Los estudiantes y acudientes reciben únicamente comunicados publicados dirigidos a su institución o grupo autorizado. Las confirmaciones de lectura se guardan por cuenta.</p>';
  const form=host.querySelector("#ania-announcement-form");
  if(form){form.elements.target_type.addEventListener("change",()=>{const institution=form.elements.target_type.value==="institution";host.querySelector("#ania-announcement-group-wrap").style.display=institution?"none":"grid";form.elements.academic_group_id.required=!institution;});form.addEventListener("submit",create);}
  host.querySelectorAll("[data-publish]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.publish,"published")));
  host.querySelectorAll("[data-archive]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.archive,"archived")));
  host.querySelectorAll("[data-read]").forEach(b=>b.addEventListener("click",()=>markRead(b.dataset.read)));
  host.querySelectorAll("[data-reply]").forEach(form=>form.addEventListener("submit",sendMessage));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;b.textContent="Guardando…";
  try{
   const fd=new FormData(f),target=manager()?String(fd.get("target_type")):"group",g=target==="group"?state.groups.find(x=>x.id===String(fd.get("academic_group_id"))):null;
   if(target==="group"&&!g)throw new Error("Selecciona un grupo válido.");
   if(target==="group"&&teacher()&&!manager()&&!state.assignments.some(a=>a.academic_group_id===g.id))throw new Error("No tienes una asignación activa en ese grupo.");
   const expiry=String(fd.get("expires_at")||"");
   const payload={institution_id:state.institutionId,target_type:target,academic_group_id:g?.id||null,academic_year_id:g?.academic_year_id||null,title:String(fd.get("title")).trim(),body:String(fd.get("body")).trim(),priority:String(fd.get("priority")),announcement_status:"draft",expires_at:expiry?new Date(expiry+"T23:59:59").toISOString():null};
   const {error}=await db().from("ania_announcements").insert(payload);if(error)throw error;await load();render();note("Comunicado guardado como borrador.");
  }catch(err){note(err.message||"No se pudo guardar el comunicado.",true);}finally{state.busy=false;}
 }
 async function setStatus(id,status){
  const payload=status==="published"?{announcement_status:status,published_at:new Date().toISOString()}:{announcement_status:status};
  const {error}=await db().from("ania_announcements").update(payload).eq("id",id);if(error){note(error.message,true);return;}
  await load();render();note(status==="published"?"Comunicado publicado.":"Comunicado archivado.");
 }
 async function markRead(id){
  const {error}=await db().from("ania_announcement_reads").insert({institution_id:state.institutionId,announcement_id:id,user_id:auth().user.id});
  if(error&&error.code!=="23505"){note(error.message,true);return;}await load();render();note("Lectura registrada.");
 }
 async function sendMessage(e){
  e.preventDefault();if(!navigator.onLine){note("Conéctate para enviar una respuesta.",true);return;}
  const form=e.currentTarget,body=form.elements.body.value.trim();if(!body)return;
  const {error}=await db().from("ania_announcement_messages").insert({institution_id:state.institutionId,announcement_id:form.dataset.reply,sender_user_id:auth().user.id,body});
  if(error){note(error.message,true);return;}await load();render();note("Respuesta enviada a la conversación del comunicado.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar comunicados.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","administrative_staff","teacher","student","guardian"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a comunicados.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){
   const cached=/fetch|network|timeout|offline/i.test(String(e.message||""))?await window.ANIA_OFFLINE?.cacheGet(c.user.id,"announcements:bundle:"+x.activeInstitutionId):null;
   if(cached){state.offlineMode=true;state.institutionId=x.activeInstitutionId;state.announcements=cached.announcements||[];state.groups=cached.groups||[];state.reads=cached.reads||[];state.assignments=cached.assignments||[];state.messages=cached.messages||[];render();note("Mostrando comunicados guardados localmente. Publicar y confirmar lectura requiere conexión.");return;}
   host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar comunicados.")+'</div>';
  }
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="comunicados")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="comunicados"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="comunicados"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="comunicados"]'))draw();
})();