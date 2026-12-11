/* ANIA · vinculación verificada entre cuenta Auth y ficha oficial del estudiante. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,students:[],memberships:[],profiles:[],links:[],busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>[...new Set([...(auth()?.roles||[]),...(auth()?.globalRoles||[])])];
 const allowed=()=>roles().some(r=>["institution_admin","administrative_staff","platform_admin"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const msg=(m,bad=false)=>{const n=host.querySelector("#ania-student-link-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(m)+'</p>';};
 const studentName=id=>{const s=state.students.find(x=>x.id===id);return s?s.last_names+", "+s.first_names:"Estudiante";};
 const memberName=id=>{const m=state.memberships.find(x=>x.id===id),p=state.profiles.find(x=>x.user_id===m?.user_id);return p?.full_name||("Cuenta · "+(m?.user_id||"").slice(0,8));};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;const iid=state.institutionId;
  const [sr,mr,lr]=await Promise.all([
   db().from("ania_students").select("id,first_names,last_names,student_code,student_status").eq("institution_id",iid).order("last_names"),
   db().from("ania_memberships").select("id,user_id,membership_status,ania_role_assignments(role_key,active)").eq("institution_id",iid).eq("membership_status","active"),
   db().from("ania_student_membership_links").select("id,student_id,student_membership_id,link_status,verified_at,created_at").eq("institution_id",iid).order("created_at",{ascending:false})
  ]);
  for(const q of [sr,mr,lr])if(q.error)throw q.error;
  state.students=sr.data||[];state.memberships=(mr.data||[]).filter(m=>(m.ania_role_assignments||[]).some(r=>r.active&&r.role_key==="student"));state.links=lr.data||[];
  const ids=[...new Set(state.memberships.map(m=>m.user_id))];
  state.profiles=[];
  if(ids.length){const p=await db().from("ania_profiles").select("user_id,full_name").in("user_id",ids);if(!p.error)state.profiles=p.data||[];}
 }
 function render(){
  const activeStudentIds=new Set(state.links.filter(x=>x.link_status!=="revoked").map(x=>x.student_id));
  const studentOptions=state.students.filter(s=>s.student_status==="active"&&!activeStudentIds.has(s.id)).map(s=>'<option value="'+esc(s.id)+'">'+esc(studentName(s.id)+(s.student_code?" · "+s.student_code:""))+'</option>').join("");
  const usedMemberships=new Set(state.links.filter(x=>x.link_status!=="revoked").map(x=>x.student_membership_id));
  const memberOptions=state.memberships.filter(m=>!usedMemberships.has(m.id)).map(m=>'<option value="'+esc(m.id)+'">'+esc(memberName(m.id))+'</option>').join("");
  const rows=state.links.map(l=>{
   const actions=l.link_status==="revoked"?'<span class="status">Revocado</span>':'<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-link-id="'+esc(l.id)+'" data-next="'+(l.link_status==="active"?"suspended":"active")+'" style="border:1px solid #dce5ec;border-radius:7px;background:#fff;padding:7px 10px;color:'+(l.link_status==="active"?"#a33b35":"#24745b")+';font-size:11px">'+(l.link_status==="active"?"Suspender acceso":"Reactivar acceso")+'</button><button type="button" data-link-id="'+esc(l.id)+'" data-next="revoked" style="border:1px solid #f0d7d4;border-radius:7px;background:#fff;padding:7px 10px;color:#a33b35;font-size:11px">Revocar vínculo</button></div>';
   return '<article style="border:1px solid #e4eaf0;border-radius:9px;padding:12px;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><strong style="font-size:13px">'+esc(studentName(l.student_id))+'</strong><div style="font-size:11px;color:#68798a">'+esc(memberName(l.student_membership_id))+' · '+esc(l.link_status)+' · '+(l.verified_at?"Verificado":"Pendiente")+'</div></div>'+actions+'</article>';
  }).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Vinculación de cuentas de estudiantes</h3><span>Verificación institucional</span></div><section class="panel" style="padding:20px"><div id="ania-student-link-message"></div><p style="font-size:13px;color:#53697b">Relaciona una cuenta que ya tenga una membresía activa con rol Estudiante con la ficha oficial del directorio. La cuenta no puede elegir por sí misma qué ficha le pertenece.</p><form id="ania-student-link-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;align-items:end"><label class="ania-field">Ficha del estudiante<select name="student_id" required><option value="">Selecciona una ficha…</option>'+studentOptions+'</select></label><label class="ania-field">Cuenta autenticada con rol Estudiante<select name="student_membership_id" required><option value="">Selecciona una cuenta…</option>'+memberOptions+'</select></label><button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px 14px;font-weight:700">Verificar y vincular</button></form><div class="sectionhead" style="margin:24px 0 10px"><h3>Vínculos registrados</h3><span>'+state.links.length+' registros</span></div><div style="display:grid;gap:8px">'+(rows||'<p style="font-size:12px;color:#68798a">Todavía no hay cuentas vinculadas.</p>')+'</div></section><p class="notice">La vinculación queda auditada con la cuenta del administrador que la verifica. Suspender o revocar el vínculo bloquea el acceso del estudiante a su ficha y resultados.</p>';
  host.querySelector("#ania-student-link-form")?.addEventListener("submit",createLink);
  host.querySelectorAll("[data-link-id]").forEach(b=>b.addEventListener("click",changeLink));
 }
 async function createLink(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  try{
   const f=e.currentTarget,c=auth(),payload={institution_id:state.institutionId,student_id:f.elements.student_id.value,student_membership_id:f.elements.student_membership_id.value,link_status:"active",created_by:c.user.id};
   const {error}=await db().from("ania_student_membership_links").insert(payload);if(error)throw error;
   await load();render();msg("Cuenta vinculada y verificada correctamente.");
  }catch(err){msg(err.message||"No se pudo crear la vinculación.",true);}finally{state.busy=false;}
 }
 async function changeLink(e){
  const id=e.currentTarget.dataset.linkId,next=e.currentTarget.dataset.next,c=auth();
  const payload={link_status:next};
  const {error}=await db().from("ania_student_membership_links").update(payload).eq("id",id).eq("institution_id",state.institutionId);
  if(error){msg(error.message,true);return;}await load();render();msg(next==="active"?"Acceso reactivado y verificado.":next==="revoked"?"Vínculo revocado; la cuenta ya no puede consultar la ficha.":"Acceso suspendido.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML="Validando sesión…";return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para administrar vínculos.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">'+esc(c.error)+'</div>';return;}
  if(!allowed()){host.innerHTML='<div class="notice">Tu rol no puede verificar vínculos de estudiantes.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los vínculos.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="vinculos")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="vinculos"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="vinculos"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="vinculos"]'))draw();
})();