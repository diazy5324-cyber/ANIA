/* ANIA · calendario académico institucional y por grupo. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,events:[],groups:[],assignments:[],busy:false,filter:"upcoming",offlineMode:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>auth()?.roles||[];
 const teacher=()=>roles().includes("teacher"),manager=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-calendar-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;const key="calendar:bundle:"+state.institutionId,offline=window.ANIA_OFFLINE;
  state.offlineMode=!navigator.onLine;
  if(!navigator.onLine){
   const cached=await offline?.cacheGet(c.user.id,key);if(!cached)throw new Error("No hay eventos guardados para este dispositivo. Conéctate y abre el calendario antes de trabajar sin internet.");
   state.events=cached.events||[];state.groups=cached.groups||[];state.assignments=cached.assignments||[];return;
  }
  state.offlineMode=false;
  const [ev,g]=await Promise.all([
   db().from("ania_calendar_events").select("id,institution_id,target_type,academic_group_id,academic_year_id,event_type,title,description,starts_at,ends_at,location,event_status,created_by").eq("institution_id",state.institutionId).order("starts_at",{ascending:true}),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId).eq("status","active").order("name")
  ]);
  for(const q of [ev,g])if(q.error)throw q.error;state.events=ev.data||[];state.groups=g.data||[];
  if(manager()||teacher()){
   const a=await db().from("ania_teacher_assignments").select("id,academic_group_id,teacher_membership_id,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active");
   if(a.error)throw a.error;state.assignments=a.data||[];
  }else state.assignments=[];
  try{await offline?.cachePut(c.user.id,key,{events:state.events,groups:state.groups,assignments:state.assignments});}catch(cacheError){console.warn("ANIA: no se pudo guardar caché de calendario",cacheError);}
 }
 const groupName=id=>state.groups.find(g=>g.id===id)?.name||"Toda la institución";
 function render(){
  const allowed=manager()?state.groups:state.groups.filter(g=>state.assignments.some(a=>a.academic_group_id===g.id));
  const options=allowed.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join("");
  const now=Date.now(),events=state.events.filter(e=>state.filter==="all"||(state.filter==="upcoming"?new Date(e.ends_at).getTime()>=now:new Date(e.ends_at).getTime()<now));
  const cards=events.map(e=>{const editable=manager()||(teacher()&&e.target_type==="group"&&state.assignments.some(a=>a.academic_group_id===e.academic_group_id));return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><strong>'+esc(e.title)+'</strong><span class="status">'+esc(({draft:"Borrador",published:"Publicado",cancelled:"Cancelado"})[e.event_status]||e.event_status)+'</span></div><div style="font-size:11px;color:#68798a;margin:5px 0">'+esc(groupName(e.academic_group_id))+' · '+esc(({academic:"Académico",meeting:"Reunión",assessment:"Evaluación",holiday:"Festivo",ceremony:"Ceremonia",deadline:"Fecha límite",other:"Otro"})[e.event_type]||e.event_type)+'</div><div style="font-size:12px;color:#53697b">'+esc(new Date(e.starts_at).toLocaleString("es-CO",{dateStyle:"medium",timeStyle:"short"}))+' — '+esc(new Date(e.ends_at).toLocaleString("es-CO",{dateStyle:"medium",timeStyle:"short"}))+(e.location?" · "+esc(e.location):"")+'</div>'+(e.description?'<p style="font-size:12px;color:#53697b;white-space:pre-wrap;margin:8px 0">'+esc(e.description)+'</p>':'')+(editable&&!state.offlineMode&&e.event_status==="draft"?'<button type="button" data-publish="'+esc(e.id)+'" style="margin-top:9px;border:0;background:#1c6c68;color:#fff;border-radius:7px;padding:7px 10px">Publicar</button>':'')+(editable&&navigator.onLine&&e.event_status==="published"?'<button type="button" data-cancel="'+esc(e.id)+'" style="margin-top:9px;border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Cancelar evento</button>':'')+'</article>';}).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Calendario académico</h3><span>Eventos institucionales y por grupo</span></div><section class="panel" style="padding:20px"><div id="ania-calendar-message"></div>'+
   (!state.offlineMode&&(manager()||teacher())&&allowed.length?'<h3 style="margin:3px 0 12px">Crear evento</h3><form id="ania-calendar-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Destinatarios<select name="target_type" '+(manager()?"":"disabled")+'><option value="group">Grupo</option>'+(manager()?'<option value="institution">Toda la institución</option>':'')+'</select></label><label class="ania-field" id="ania-calendar-group-wrap">Grupo<select name="academic_group_id" required><option value="">Selecciona grupo</option>'+options+'</select></label><label class="ania-field">Tipo<select name="event_type"><option value="academic">Académico</option><option value="meeting">Reunión</option><option value="assessment">Evaluación</option><option value="holiday">Festivo</option><option value="ceremony">Ceremonia</option><option value="deadline">Fecha límite</option><option value="other">Otro</option></select></label><label class="ania-field">Título<input name="title" maxlength="180" required></label><label class="ania-field">Inicio<input name="starts_at" type="datetime-local" required></label><label class="ania-field">Fin<input name="ends_at" type="datetime-local" required></label><label class="ania-field">Lugar<input name="location" maxlength="180"></label><label class="ania-field" style="grid-column:1/-1">Descripción<textarea name="description" rows="2" maxlength="12000"></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar borrador</button></form>':'')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>Eventos</h3><span>'+events.length+' eventos</span></div><label class="ania-field" style="max-width:230px">Mostrar<select id="ania-calendar-filter"><option value="upcoming" '+(state.filter==="upcoming"?"selected":"")+'>Próximos y vigentes</option><option value="past" '+(state.filter==="past"?"selected":"")+'>Anteriores</option><option value="all" '+(state.filter==="all"?"selected":"")+'>Todos</option></select></label><div style="display:grid;gap:9px;margin-top:12px">'+(cards||'<p style="font-size:13px;color:#68798a">No hay eventos para este filtro.</p>')+'</div></section><p class="notice">Los eventos institucionales se comparten con la comunidad autorizada; los eventos de grupo solo se muestran a integrantes con matrícula o vínculo familiar verificado.</p>';
  const form=host.querySelector("#ania-calendar-form");
  if(form){form.elements.target_type.addEventListener("change",()=>{const institution=form.elements.target_type.value==="institution";host.querySelector("#ania-calendar-group-wrap").style.display=institution?"none":"grid";form.elements.academic_group_id.required=!institution;});form.addEventListener("submit",create);}
  host.querySelector("#ania-calendar-filter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
  host.querySelectorAll("[data-publish]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.publish,"published")));
  host.querySelectorAll("[data-cancel]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.cancel,"cancelled")));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;b.textContent="Guardando…";
  try{
   const fd=new FormData(f),target=manager()?String(fd.get("target_type")):"group",g=target==="group"?state.groups.find(x=>x.id===String(fd.get("academic_group_id"))):null;
   if(target==="group"&&!g)throw new Error("Selecciona un grupo válido.");
   if(target==="group"&&teacher()&&!manager()&&!state.assignments.some(a=>a.academic_group_id===g.id))throw new Error("No tienes una asignación activa en ese grupo.");
   const starts=new Date(String(fd.get("starts_at"))),ends=new Date(String(fd.get("ends_at")));if(!(ends>starts))throw new Error("La hora final debe ser posterior a la inicial.");
   const payload={institution_id:state.institutionId,target_type:target,academic_group_id:g?.id||null,academic_year_id:g?.academic_year_id||null,event_type:String(fd.get("event_type")),title:String(fd.get("title")).trim(),description:String(fd.get("description")||"").trim()||null,starts_at:starts.toISOString(),ends_at:ends.toISOString(),location:String(fd.get("location")||"").trim()||null,event_status:"draft"};
   const {error}=await db().from("ania_calendar_events").insert(payload);if(error)throw error;await load();render();note("Evento guardado como borrador.");
  }catch(err){note(err.message||"No se pudo guardar el evento.",true);}finally{state.busy=false;}
 }
 async function setStatus(id,status){
  const {error}=await db().from("ania_calendar_events").update({event_status:status}).eq("id",id);
  if(error){note(error.message,true);return;}await load();render();note(status==="published"?"Evento publicado.":"Evento cancelado.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar el calendario.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","administrative_staff","teacher","student","guardian"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso al calendario.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){
   const cached=/fetch|network|timeout|offline/i.test(String(e.message||""))?await window.ANIA_OFFLINE?.cacheGet(c.user.id,"calendar:bundle:"+x.activeInstitutionId):null;
   if(cached){state.offlineMode=true;state.institutionId=x.activeInstitutionId;state.events=cached.events||[];state.groups=cached.groups||[];state.assignments=cached.assignments||[];render();note("Mostrando eventos guardados localmente. Crear, publicar o cancelar eventos requiere conexión.");return;}
   host.innerHTML='<div class="notice">'+esc(e.message||"No se pudo cargar el calendario.")+'</div>';
  }
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="calendario")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="calendario"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="calendario"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="calendario"]'))draw();
})();