/* ANIA · centro personal de novedades académicas.
 * Reúne comunicados publicados y eventos visibles por RLS; registra lectura personal.
 */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,announcements:[],reads:new Set(),events:[],filter:"all",busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>[...new Set([...(auth()?.roles||[]),...(auth()?.globalRoles||[])])];
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fmt=v=>v?new Intl.DateTimeFormat("es-CO",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v)):"Fecha pendiente";
 const notice=(s,bad=false)=>{const n=host.querySelector("#ania-updates-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const since=new Date(Date.now()-30*86400000).toISOString(),until=new Date(Date.now()+90*86400000).toISOString();
  const [a,r,e]=await Promise.all([
   db().from("ania_announcements").select("id,institution_id,target_type,academic_group_id,academic_year_id,title,body,priority,announcement_status,published_at,expires_at,created_at").eq("institution_id",state.institutionId).eq("announcement_status","published").order("published_at",{ascending:false}).limit(100),
   db().from("ania_announcement_reads").select("announcement_id,read_at").eq("institution_id",state.institutionId).eq("user_id",c.user.id),
   db().from("ania_calendar_events").select("id,target_type,academic_group_id,academic_year_id,event_type,title,description,starts_at,ends_at,location,event_status").eq("institution_id",state.institutionId).eq("event_status","published").gte("ends_at",since).lte("starts_at",until).order("starts_at",{ascending:true}).limit(100)
  ]);
  for(const q of [a,r,e])if(q.error)throw q.error;
  state.announcements=a.data||[];state.reads=new Set((r.data||[]).map(x=>x.announcement_id));state.events=e.data||[];
 }
 function render(){
  const announcements=state.announcements.filter(a=>state.filter==="all"||(state.filter==="unread"&&!state.reads.has(a.id))||(state.filter==="read"&&state.reads.has(a.id)));
  const unread=state.announcements.filter(a=>!state.reads.has(a.id)).length;
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Centro de novedades académicas</h3><span>Comunicados y calendario institucional</span></div><section class="panel" style="padding:18px"><div id="ania-updates-message" aria-live="polite"></div><div style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:14px"><div class="stat"><strong>'+unread+'</strong><span>Comunicados sin leer</span></div><div class="stat"><strong>'+state.announcements.length+'</strong><span>Comunicados visibles</span></div><div class="stat"><strong>'+state.events.length+'</strong><span>Eventos próximos</span></div></div><label class="ania-field" style="max-width:240px">Mostrar comunicados<select id="ania-updates-filter"><option value="all" '+(state.filter==="all"?"selected":"")+'>Todos</option><option value="unread" '+(state.filter==="unread"?"selected":"")+'>Sin leer</option><option value="read" '+(state.filter==="read"?"selected":"")+'>Leídos</option></select></label><div class="sectionhead" style="margin:18px 0 9px"><h3>Comunicados</h3><span>'+announcements.length+' visibles</span></div><div style="display:grid;gap:9px">'+(announcements.length?announcements.map(a=>'<article style="border:1px solid #e3eaf0;border-radius:10px;padding:13px"><div style="display:flex;gap:8px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap"><strong>'+esc(a.title)+'</strong><span class="status">'+(!state.reads.has(a.id)?"Sin leer":"Leído")+'</span></div><div style="font-size:11px;color:#68798a;margin:5px 0">'+fmt(a.published_at)+' · '+(a.target_type==="group"?"Dirigido a grupo":"Institucional")+' · '+({low:"Prioridad baja",normal:"Prioridad normal",high:"Prioridad alta"}[a.priority]||"Comunicado")+'</div><p style="white-space:pre-wrap;font-size:13px;color:#53697b;margin:8px 0">'+esc(a.body)+'</p>'+(!state.reads.has(a.id)?'<button type="button" data-read="'+esc(a.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Marcar como leído</button>':'')+'</article>').join(""):'<p style="font-size:13px;color:#68798a">No hay comunicados publicados para tu perfil.</p>')+'</div><div class="sectionhead" style="margin:22px 0 9px"><h3>Próximos eventos</h3><span>Ventana de 90 días</span></div><div style="display:grid;gap:8px">'+(state.events.length?state.events.map(e=>'<article style="border:1px solid #e3eaf0;border-radius:10px;padding:12px"><div style="display:flex;gap:8px;justify-content:space-between;flex-wrap:wrap"><strong>'+esc(e.title)+'</strong><span class="status">'+esc(({academic:"Académico",meeting:"Reunión",assessment:"Evaluación",holiday:"Receso",ceremony:"Ceremonia",deadline:"Fecha límite",other:"Otro"})[e.event_type]||e.event_type)+'</span></div><div style="font-size:11px;color:#68798a;margin-top:5px">'+fmt(e.starts_at)+' — '+fmt(e.ends_at)+(e.location?" · "+esc(e.location):"")+'</div>'+(e.description?'<p style="font-size:12px;color:#53697b;margin:7px 0 0">'+esc(e.description)+'</p>':'')+'</article>').join(""):'<p style="font-size:13px;color:#68798a">No hay eventos publicados en este periodo.</p>')+'</div><div style="display:flex;justify-content:flex-end;margin-top:14px"><button id="ania-updates-refresh" type="button" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:8px 12px">Actualizar</button></div></section><p class="notice">Solo se muestran comunicados y eventos que las políticas de acceso de ANIA autorizan a tu cuenta. El registro de lectura es personal.</p>';
  host.querySelector("#ania-updates-filter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
  host.querySelectorAll("[data-read]").forEach(b=>b.addEventListener("click",()=>markRead(b.dataset.read,b)));
  host.querySelector("#ania-updates-refresh")?.addEventListener("click",async()=>{try{await load();render();notice("Novedades actualizadas.");}catch(e){notice(e.message,true);}});
 }
 async function markRead(id,b){
  if(state.busy)return;state.busy=true;b.disabled=true;
  try{
   const c=auth(),row={id:crypto.randomUUID(),institution_id:state.institutionId,announcement_id:id,user_id:c.user.id,read_at:new Date().toISOString()};
   const {error}=await db().from("ania_announcement_reads").upsert(row,{onConflict:"announcement_id,user_id",ignoreDuplicates:true});
   if(error)throw error;
   state.reads.add(id);render();notice("Lectura registrada.");
  }catch(e){notice(e.message||"No se pudo registrar la lectura.",true);b.disabled=false;}
  finally{state.busy=false;}
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar novedades académicas.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","administrative_staff","teacher","student"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a este módulo.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar las novedades.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="novedades")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="novedades"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="novedades"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="novedades"]'))draw();
})();