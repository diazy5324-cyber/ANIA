/* ANIA · Acudientes y vínculos familiares.
 * El acudiente solo ve estudiantes con una relación activa aprobada por la institución.
 */
(() => {
 const host=document.getElementById("ania-workspace");
 if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const state={institutionId:null,links:[],students:[],guardians:[],groups:[],years:[],enrollments:[],results:[],attendance:[],mockResults:[],observations:[],busy:false};
 const roles=()=>window.ANIA_AUTH_CONTEXT?.roles||[];
 const manage=()=>roles().some(r=>["institution_admin","administrative_staff","platform_admin"].includes(r));
 const guardian=()=>roles().includes("guardian");
 const message=(v,bad)=>'<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#53697b")+'">'+esc(v)+'</p>';
 function institutionPicker(){
  const snap=window.ANIA_CORE?.context.getSnapshot();
  const opts=[...(snap?.memberships||[]).map(m=>({id:m.institution_id,name:m.ania_institutions?.display_name||m.ania_institutions?.legal_name||"Institución"}))];
  if(snap?.isPlatformAdmin)for(const i of snap.institutions||[])if(!opts.some(o=>o.id===i.id))opts.push({id:i.id,name:i.display_name||i.legal_name||"Institución"});
  return '<label style="display:grid;gap:6px;max-width:500px;font-size:12px;color:#53697b">Institución activa<select id="ania-guardian-institution" style="padding:10px;border:1px solid #dce5ec;border-radius:8px"><option value="">Selecciona…</option>'+opts.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===snap?.activeInstitutionId?"selected":"")+'>'+esc(o.name)+'</option>').join("")+'</select></label>';
 }
 async function load(){
  const db=window.ANIA_SUPABASE,ctx=window.ANIA_AUTH_CONTEXT,snap=window.ANIA_CORE?.context.getSnapshot();
  if(!db||!ctx?.user||!snap?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=snap.activeInstitutionId;
  const iid=state.institutionId;
  if(!navigator.onLine){const cached=await window.ANIA_OFFLINE?.cacheGet(ctx.user.id,"guardian-space:"+iid);if(!cached)throw new Error("No hay información familiar guardada en este dispositivo. Conéctate para cargarla primero.");for(const key of ["links","students","enrollments","groups","years","results","attendance","mockResults","observations","guardians"])state[key]=cached[key]||[];return;}
  const [links,students,enrollments,groups,years]=await Promise.all([
   db.from("ania_guardian_student_links").select("id,guardian_membership_id,student_id,relationship,link_status,created_at").eq("institution_id",iid).order("created_at",{ascending:false}),
   db.from("ania_students").select("id,institution_id,first_names,last_names,student_code,student_status").eq("institution_id",iid).order("last_names"),
   db.from("ania_enrollments").select("id,student_id,academic_year_id,academic_group_id,enrollment_status,enrolled_on").eq("institution_id",iid).eq("enrollment_status","active"),
   db.from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",iid),
   db.from("ania_academic_years").select("id,name,is_current").eq("institution_id",iid)
  ]);
  for(const r of [links,students,enrollments,groups,years])if(r.error)throw r.error;
  state.links=links.data||[];state.students=students.data||[];state.enrollments=enrollments.data||[];state.groups=groups.data||[];state.years=years.data||[];
  state.results=[];state.attendance=[];state.mockResults=[];state.observations=[];
  if(guardian()){
   const rr=await db.rpc("ania_guardian_results",{p_institution_id:iid});
   if(rr.error)throw rr.error;state.results=rr.data||[];
   const mr=await db.rpc("ania_guardian_mock_exam_results",{p_institution_id:iid});if(mr.error)throw mr.error;state.mockResults=mr.data||[];
   const ob=await db.from("ania_student_observations").select("id,student_id,observation_type,title,details,severity,follow_up_due,follow_up_status,created_at").eq("institution_id",iid).eq("guardian_visible",true).order("created_at",{ascending:false});if(ob.error)throw ob.error;state.observations=ob.data||[];
   const enrollmentIds=state.enrollments.map(e=>e.id);
   if(enrollmentIds.length){const ar=await db.from("ania_attendance_records").select("id,enrollment_id,attendance_status,arrival_time,created_at").eq("institution_id",iid).in("enrollment_id",enrollmentIds);if(ar.error)throw ar.error;state.attendance=ar.data||[];}
  }
  state.guardians=[];
  if(manage()){
   const m=await db.from("ania_memberships").select("id,user_id,ania_role_assignments(role_key,active)").eq("institution_id",iid).eq("membership_status","active");
   if(m.error)throw m.error;
   const gs=(m.data||[]).filter(x=>(x.ania_role_assignments||[]).some(a=>a.active&&a.role_key==="guardian"));
   if(gs.length){
    const p=await db.from("ania_profiles").select("user_id,full_name").in("user_id",gs.map(x=>x.user_id));
    if(p.error)throw p.error;
    state.guardians=gs.map(x=>({id:x.id,name:p.data.find(z=>z.user_id===x.user_id)?.full_name||"Acudiente"}));
   }
  }
  try{await window.ANIA_OFFLINE?.cachePut(ctx.user.id,"guardian-space:"+iid,{links:state.links,students:state.students,enrollments:state.enrollments,groups:state.groups,years:state.years,results:state.results,attendance:state.attendance,mockResults:state.mockResults,observations:state.observations,guardians:state.guardians});}catch(cacheError){console.warn("ANIA: no se pudo guardar la información familiar offline",cacheError);}
 }
 const childName=id=>{const s=state.students.find(x=>x.id===id);return s?s.last_names+", "+s.first_names:"Estudiante";};
 const guardianName=id=>state.guardians.find(x=>x.id===id)?.name||"Acudiente";
 const groupName=id=>state.groups.find(x=>x.id===id)?.name||"Grupo";
 const yearName=id=>state.years.find(x=>x.id===id)?.name||"Año lectivo";
 function render(){
  const mine=state.links.filter(l=>l.link_status==="active");
  const observationsPanel=guardian()?"<h3>Observaciones compartidas por la institución</h3>"+state.observations.map(o=>"<article><strong>"+esc(childName(o.student_id))+" · "+esc(o.title)+"</strong><p>"+esc(o.details)+"</p></article>").join(""):"";

  const rel={mother:"Madre",father:"Padre",legal_guardian:"Representante legal",grandparent:"Abuelo/a",other:"Otro"};
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Familia y acudientes</h3><span>Vínculos institucionales verificados</span></div>'+
   '<section class="panel" style="padding:20px">'+institutionPicker()+
   '<div id="ania-guardian-feedback"></div>'+
   (manage()?'<h3 style="margin:18px 0 10px">Autorizar acudiente</h3>'+
    '<form id="ania-guardian-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">'+
    '<label class="ania-field">Cuenta de acudiente<select name="guardian_membership_id" required><option value="">Selecciona una cuenta</option>'+state.guardians.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.name)+'</option>').join("")+'</select></label>'+
    '<label class="ania-field">Estudiante<select name="student_id" required><option value="">Selecciona estudiante</option>'+state.students.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.last_names+", "+s.first_names)+'</option>').join("")+'</select></label>'+
    '<label class="ania-field">Relación<select name="relationship"><option value="mother">Madre</option><option value="father">Padre</option><option value="legal_guardian">Representante legal</option><option value="grandparent">Abuelo/a</option><option value="other">Otro</option></select></label>'+
    '<button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px 14px;font-weight:700">Autorizar vínculo</button></form>'+
    '<p style="font-size:11px;color:#68798a;margin:8px 0 18px">Solo se muestran cuentas activas que ya tienen rol de acudiente en esta institución.</p>':'')+
   '<h3 style="margin:18px 0 10px">'+(manage()?"Vínculos registrados":"Estudiantes a tu cargo")+'</h3>'+
   '<div style="display:grid;gap:8px">'+(state.links.length?state.links.map(l=>{
    const show=manage()||l.link_status==="active";
    if(!show)return "";
    return '<article style="border:1px solid #e4eaf0;border-radius:9px;padding:12px">'+
     '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><strong>'+esc(childName(l.student_id))+'</strong><span class="status">'+esc(l.link_status)+'</span></div>'+
     '<div style="font-size:11px;color:#68798a;margin-top:4px">'+(manage()?esc(guardianName(l.guardian_membership_id))+" · ":"")+esc(rel[l.relationship]||l.relationship)+'</div>'+
     (manage()&&l.link_status==="active"?'<button type="button" data-revoke="'+esc(l.id)+'" style="margin-top:8px;border:1px solid #e4eaf0;background:#fff;border-radius:7px;padding:6px 9px;cursor:pointer;font-size:11px">Retirar autorización</button>':manage()&&l.link_status==="ended"?'<button type="button" data-reactivate="'+esc(l.id)+'" style="margin-top:8px;border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:6px 9px;cursor:pointer;font-size:11px;color:#24745b">Reactivar autorización</button>':'')+
    '</article>';
   }).join(""):'<p style="color:#68798a;font-size:13px">No hay vínculos disponibles.</p>')+'</div>'+
   (guardian()?'<h3 style="margin:22px 0 10px">Vinculación académica activa</h3><div style="display:grid;gap:8px">'+state.enrollments.map(e=>'<article style="border:1px solid #e4eaf0;border-radius:8px;padding:10px"><strong>'+esc(childName(e.student_id))+'</strong><div style="font-size:11px;color:#68798a">'+esc(yearName(e.academic_year_id))+' · '+esc(groupName(e.academic_group_id))+'</div></article>').join("")+'</div>':'')+
   (guardian()?'<h3 style="margin:22px 0 10px">Resultados académicos</h3><div style="display:grid;gap:8px">'+(state.results.length?state.results.map(r=>'<article style="border:1px solid #e4eaf0;border-radius:8px;padding:11px"><div style="display:flex;justify-content:space-between;gap:10px"><strong>'+esc(childName(r.student_id))+'</strong><span class="status">'+Number(r.score).toFixed(2)+' / '+Number(r.max_score).toFixed(2)+'</span></div><div style="font-size:12px;margin-top:4px">'+esc(r.assessment_title)+'</div><div style="font-size:11px;color:#68798a">'+esc(r.subject_name)+' · '+esc(r.period_name)+'</div>'+(r.feedback?'<p style="font-size:12px;margin:8px 0 0;color:#53697b">Retroalimentación: '+esc(r.feedback)+'</p>':'')+'</article>').join(""):'<p style="font-size:12px;color:#68798a">Aún no hay calificaciones publicadas para los estudiantes vinculados.</p>')+'</div>':'')+
   (guardian()?'<h3 style="margin:22px 0 10px">Asistencia</h3><div style="display:grid;gap:8px">'+(state.students.filter(s=>state.links.some(l=>l.student_id===s.id&&l.link_status==="active")).map(s=>{const ids=state.enrollments.filter(e=>e.student_id===s.id).map(e=>e.id);const records=state.attendance.filter(a=>ids.includes(a.enrollment_id));const ok=records.filter(a=>["present","late"].includes(a.attendance_status)).length;const absent=records.filter(a=>a.attendance_status==="absent").length;const excused=records.filter(a=>a.attendance_status==="excused").length;return '<article style="border:1px solid #e4eaf0;border-radius:8px;padding:10px"><strong>'+esc(childName(s.id))+'</strong><div style="font-size:11px;color:#68798a;margin-top:4px">'+records.length+' registros · '+ok+' presente/tarde · '+absent+' ausencias · '+excused+' excusas</div></article>';}).join("")||'<p style="font-size:12px;color:#68798a">No hay registros de asistencia.</p>')+'</div>':'')+
   (guardian()?'<h3 style="margin:22px 0 10px">Resultados de simulacros</h3><div style="display:grid;gap:8px">'+(state.mockResults.length?state.mockResults.map(r=>'<article style="border:1px solid #e4eaf0;border-radius:8px;padding:10px"><div style="display:flex;justify-content:space-between;gap:10px"><strong>'+esc(childName(r.student_id))+'</strong><span class="status">'+Number(r.score||0).toFixed(2)+' / '+Number(r.max_score||0).toFixed(2)+'</span></div><div style="font-size:12px;margin-top:5px">'+esc(r.exam_title)+' · Intento '+r.attempt_no+'</div><div style="font-size:11px;color:#68798a">'+(r.attempt_status==="expired"?"Tiempo agotado":"Entregado")+' · '+(r.submitted_at?new Date(r.submitted_at).toLocaleDateString("es-CO"):"")+'</div></article>').join(""):'<p style="font-size:12px;color:#68798a">No hay resultados de simulacros publicados.</p>')+'</div>':'')+
   +observationsPanel+
   '</section><p class="notice">El acceso familiar se limita a vínculos activos creados por personal autorizado. Los documentos de identidad y demás datos sensibles no se muestran en este módulo.</p>';
  host.querySelector("#ania-guardian-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});
  host.querySelector("#ania-guardian-form")?.addEventListener("submit",createLink);
  host.querySelectorAll("[data-revoke]").forEach(b=>b.addEventListener("click",()=>revoke(b.dataset.revoke)));
  host.querySelectorAll("[data-reactivate]").forEach(b=>b.addEventListener("click",()=>reactivate(b.dataset.reactivate)));
 }
 async function createLink(e){
  e.preventDefault();if(!navigator.onLine){const el=host.querySelector("#ania-guardian-feedback");if(el)el.innerHTML=message("La autorización de vínculos requiere conexión.",true);return;}if(state.busy)return;state.busy=true;
  const form=e.currentTarget,button=form.querySelector("button");button.disabled=true;
  try{
   const fd=new FormData(form);
   const {error}=await window.ANIA_SUPABASE.from("ania_guardian_student_links").insert({
    institution_id:state.institutionId,guardian_membership_id:String(fd.get("guardian_membership_id")),
    student_id:String(fd.get("student_id")),relationship:String(fd.get("relationship")),link_status:"active"
   });
   if(error)throw error;
   await load();render();
   host.querySelector("#ania-guardian-feedback").innerHTML=message("Vínculo autorizado y registrado.");
  }catch(err){host.querySelector("#ania-guardian-feedback").innerHTML=message(err.message||"No fue posible autorizar el vínculo.",true);}
  finally{state.busy=false;if(button.isConnected)button.disabled=false;}
 }
 async function revoke(id){
  if(!navigator.onLine){const el=host.querySelector("#ania-guardian-feedback");if(el)el.innerHTML=message("Retirar autorizaciones requiere conexión.",true);return;}
  if(state.busy)return;state.busy=true;
  try{
   const {error}=await window.ANIA_SUPABASE.from("ania_guardian_student_links").update({link_status:"ended"}).eq("id",id);
   if(error)throw error;await load();render();
   host.querySelector("#ania-guardian-feedback").innerHTML=message("Autorización retirada.");
  }catch(err){host.querySelector("#ania-guardian-feedback").innerHTML=message(err.message||"No fue posible retirar la autorización.",true);}
  finally{state.busy=false;}
 }
 async function reactivate(id){
  if(!navigator.onLine){const el=host.querySelector("#ania-guardian-feedback");if(el)el.innerHTML=message("Reactivar autorizaciones requiere conexión.",true);return;}
  if(state.busy)return;state.busy=true;
  try{
   const {error}=await window.ANIA_SUPABASE.from("ania_guardian_student_links").update({link_status:"active"}).eq("id",id);
   if(error)throw error;await load();render();
   host.querySelector("#ania-guardian-feedback").innerHTML=message("Autorización reactivada y verificada.");
  }catch(err){host.querySelector("#ania-guardian-feedback").innerHTML=message(err.message||"No fue posible reactivar la autorización.",true);}
  finally{state.busy=false;}
 }
 async function draw(){
  const ctx=window.ANIA_AUTH_CONTEXT,snap=window.ANIA_CORE?.context.getSnapshot();
  if(!ctx?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!ctx.user){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para acceder al módulo.</section>';return;}
  if(ctx.error){host.innerHTML='<div class="notice">No fue posible validar tus permisos.</div>';return;}
  if(!snap?.activeInstitutionId){host.innerHTML='<section class="panel" style="padding:20px">'+institutionPicker()+'</section>';host.querySelector("#ania-guardian-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});return;}
  if(!manage()&&!guardian()){host.innerHTML='<div class="notice">Tu perfil no tiene acceso al módulo de acudientes.</div>';return;}
  try{await load();render();}catch(err){host.innerHTML='<div class="notice">No fue posible cargar el módulo: '+esc(err.message||"Error de conexión")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="acudientes")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="acudientes"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="acudientes"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="acudientes"]'))draw();
})();