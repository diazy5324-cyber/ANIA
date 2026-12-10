/* ANIA · constructor pedagógico de guías y talleres. No simula IA: el docente diseña y valida el contenido. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const st={institutionId:null,membershipId:null,assignments:[],groups:[],subjects:[],years:[],competencies:[],guides:[],busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[],teacher=()=>roles().includes("teacher"),admin=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const msg=(s,bad=false)=>{const n=host.querySelector("#ania-guides-message");if(n)n.innerHTML='<p role="status" style="color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 const group=id=>st.groups.find(x=>x.id===id),subject=id=>st.subjects.find(x=>x.id===id),year=id=>st.years.find(x=>x.id===id);
 const own=()=>st.assignments.filter(a=>admin()||a.teacher_membership_id===st.membershipId);
 const label=a=>[subject(a.subject_id)?.name,group(a.academic_group_id)?.name,year(group(a.academic_group_id)?.academic_year_id)?.name].filter(Boolean).join(" · ");
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw Error("Inicia sesión y selecciona una institución.");
  st.institutionId=x.activeInstitutionId;st.membershipId=(x.memberships||[]).find(m=>m.institution_id===st.institutionId&&m.user_id===c.user.id)?.id||null;
  const [guides,groups,subjects,years]=await Promise.all([
   db().from("ania_learning_guides").select("id,institution_id,assignment_id,academic_year_id,academic_group_id,subject_id,competency_id,title,guide_type,learning_objective,prior_knowledge,instructions,materials,activity_sequence,evidence_of_learning,assessment_criteria,estimated_minutes,guide_status,created_at,updated_at").eq("institution_id",st.institutionId).order("updated_at",{ascending:false}),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",st.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",st.institutionId),
   db().from("ania_academic_years").select("id,name").eq("institution_id",st.institutionId)
  ]);
  for(const r of [guides,groups,subjects,years])if(r.error)throw r.error;
  Object.assign(st,{guides:guides.data||[],groups:groups.data||[],subjects:subjects.data||[],years:years.data||[]});
  if(admin()||teacher()){
   const [a,cx]=await Promise.all([
    db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",st.institutionId).eq("assignment_status","active"),
    db().from("ania_competencies").select("id,assignment_id,academic_group_id,subject_id,name,code,status").eq("institution_id",st.institutionId).eq("status","active")
   ]);
   if(a.error)throw a.error;if(cx.error)throw cx.error;
   st.assignments=a.data||[];st.competencies=cx.data||[];
  }
 }
 function printable(g){
  const parts=[["Objetivo de aprendizaje",g.learning_objective],["Saberes previos",g.prior_knowledge],["Indicaciones",g.instructions],["Materiales",g.materials],["Secuencia de actividades",g.activity_sequence],["Evidencias de aprendizaje",g.evidence_of_learning],["Criterios de valoración",g.assessment_criteria]];
  const win=window.open("","_blank");if(!win){msg("El navegador bloqueó la ventana de impresión. Permite ventanas emergentes para ANIA.",true);return;}
  win.document.write('<!doctype html><html lang="es"><meta charset="utf-8"><title>'+esc(g.title)+'</title><style>body{font:15px/1.55 Arial,sans-serif;max-width:850px;margin:36px auto;padding:0 24px;color:#172b3c}h1{font-size:25px}h2{font-size:16px;margin:22px 0 5px}p{white-space:pre-wrap;margin:5px 0}.meta{color:#526579;font-size:12px;border-bottom:1px solid #ccd6df;padding-bottom:12px}@media print{body{margin:0 auto}}</style><h1>'+esc(g.title)+'</h1><p class="meta">'+esc(subject(g.subject_id)?.name||"Área académica")+' · '+esc(group(g.academic_group_id)?.name||"Grupo")+' · '+esc(g.estimated_minutes)+' minutos</p>'+parts.map(([h,v])=>'<h2>'+h+'</h2><p>'+esc(v||"—")+'</p>').join("")+'<script>window.onload=()=>window.print()<\/script></html>');
  win.document.close();
 }
 function render(){
  const available=own(),isManager=admin()||teacher();
  const assignmentOptions=available.map(a=>'<option value="'+esc(a.id)+'">'+esc(label(a))+'</option>').join("");
  const competencyOptions=st.competencies.map(c=>'<option value="'+esc(c.id)+'">'+esc((c.code?c.code+" · ":"")+c.name)+'</option>').join("");
  const cards=st.guides.map(g=>{
   const editable=isManager&&(admin()||available.some(a=>a.id===g.assignment_id));
   const status=({draft:"Borrador",published:"Publicada",archived:"Archivada"})[g.guide_status]||g.guide_status;
   return '<article style="border:1px solid #e2e9ef;border-radius:11px;padding:14px;margin:9px 0"><div style="display:flex;gap:9px;justify-content:space-between;flex-wrap:wrap"><strong>'+esc(g.title)+'</strong><span class="status">'+status+'</span></div><p style="font-size:12px;color:#627589">'+esc(label(g)||"Guía académica")+' · '+esc(({worksheet:"Taller",reading:"Lectura guiada",project:"Proyecto",lab:"Laboratorio",recovery:"Refuerzo",practice:"Práctica"})[g.guide_type]||g.guide_type)+' · '+esc(g.estimated_minutes)+' min</p><p style="font-size:13px">'+esc(g.learning_objective)+'</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-print="'+esc(g.id)+'">Vista e imprimir</button>'+(editable&&g.guide_status==="draft"?'<button type="button" data-guide-publish="'+esc(g.id)+'">Publicar al grupo</button>':"")+(editable&&g.guide_status==="published"?'<button type="button" data-guide-archive="'+esc(g.id)+'">Archivar</button>':"")+'</div></article>';
  }).join("");
  host.innerHTML='<style>.ania-guide-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:11px}.ania-guide-form label{display:grid;gap:5px;font-size:12px;color:#526579}.ania-guide-form input,.ania-guide-form select,.ania-guide-form textarea{width:100%;min-width:0;box-sizing:border-box;border:1px solid #d8e1e9;border-radius:8px;padding:10px;font:inherit}.ania-guide-form textarea{min-height:86px}.ania-guide-form button,.ania-guide-card button{border:0;border-radius:8px;background:#153a5b;color:white;padding:10px 13px;font-weight:700}.ania-guide-actions{display:flex;gap:8px;flex-wrap:wrap}.ania-guide-actions button{border:1px solid #dce5ec;background:#fff;color:#183d5c;border-radius:8px;padding:8px 11px}</style><div class="sectionhead" style="margin-top:25px"><h3>Constructor de guías y talleres</h3><span>Diseño pedagógico vinculado al currículo</span></div><section class="panel" style="padding:18px"><div id="ania-guides-message" aria-live="polite"></div>'+(isManager&&available.length?'<h3>Crear guía de aprendizaje</h3><p style="font-size:12px;color:#68798a">Completa la estructura pedagógica. El contenido queda como borrador hasta que el docente lo revise y lo publique.</p><form id="ania-guide-form" class="ania-guide-form"><label>Asignación docente<select name="assignment_id" required><option value="">Seleccionar grupo y asignatura</option>'+assignmentOptions+'</select></label><label>Competencia relacionada (opcional)<select name="competency_id"><option value="">Sin competencia asociada</option>'+competencyOptions+'</select></label><label>Tipo de material<select name="guide_type"><option value="worksheet">Taller</option><option value="reading">Lectura guiada</option><option value="project">Proyecto</option><option value="lab">Laboratorio</option><option value="recovery">Refuerzo o recuperación</option><option value="practice">Práctica</option></select></label><label>Duración estimada (minutos)<input name="estimated_minutes" type="number" min="5" max="600" value="60" required></label><label style="grid-column:1/-1">Título<input name="title" maxlength="180" minlength="4" required placeholder="Ej. Taller de interpretación de textos"></label><label style="grid-column:1/-1">Objetivo de aprendizaje<textarea name="learning_objective" minlength="10" maxlength="3000" required placeholder="Al finalizar, el estudiante estará en capacidad de…"></textarea></label><label style="grid-column:1/-1">Saberes previos<textarea name="prior_knowledge" maxlength="3000" placeholder="Conceptos o habilidades que se necesitan"></textarea></label><label style="grid-column:1/-1">Indicaciones para el estudiante<textarea name="instructions" maxlength="5000" placeholder="Instrucciones claras para desarrollar la guía"></textarea></label><label style="grid-column:1/-1">Materiales y recursos<textarea name="materials" maxlength="3000" placeholder="Lecturas, materiales, enlaces o recursos"></textarea></label><label style="grid-column:1/-1">Secuencia de actividades<textarea name="activity_sequence" minlength="10" maxlength="10000" required placeholder="1. Exploración…&#10;2. Desarrollo…&#10;3. Aplicación…&#10;4. Cierre y reflexión…"></textarea></label><label style="grid-column:1/-1">Evidencias de aprendizaje<textarea name="evidence_of_learning" minlength="5" maxlength="4000" required placeholder="Qué producto, desempeño o evidencia demostrará el aprendizaje"></textarea></label><label style="grid-column:1/-1">Criterios de valoración<textarea name="assessment_criteria" maxlength="4000" placeholder="Criterios observables para valorar el trabajo"></textarea></label><div class="ania-guide-actions" style="grid-column:1/-1"><button type="submit">Guardar como borrador</button><button type="button" id="ania-guide-clear">Limpiar formulario</button></div></form>':'')+'<div class="sectionhead" style="margin:24px 0 10px"><h3>Guías disponibles</h3><span>'+st.guides.length+' registros autorizados</span></div>'+(cards||'<p style="font-size:13px;color:#68798a">No hay guías para mostrar. Los materiales publicados se comparten únicamente con el grupo autorizado.</p>')+'</section><p class="notice">La publicación se controla por asignación y vinculación académica. Este constructor utiliza una estructura pedagógica editable; no afirma generar contenido mediante IA.</p>';
  host.querySelector("#ania-guide-form")?.addEventListener("submit",create);
  host.querySelector("#ania-guide-clear")?.addEventListener("click",()=>host.querySelector("#ania-guide-form")?.reset());
  host.querySelectorAll("[data-print]").forEach(b=>b.addEventListener("click",()=>{const g=st.guides.find(x=>x.id===b.dataset.print);if(g)printable(g);}));
  host.querySelectorAll("[data-guide-publish]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.guidePublish,"published")));
  host.querySelectorAll("[data-guide-archive]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.guideArchive,"archived")));
 }
 async function create(e){
  e.preventDefault();if(st.busy)return;st.busy=true;const form=e.currentTarget,button=form.querySelector('[type="submit"]');button.disabled=true;
  try{
   const fd=new FormData(form),a=st.assignments.find(x=>x.id===String(fd.get("assignment_id")));
   if(!a||!(admin()||a.teacher_membership_id===st.membershipId))throw Error("La asignación no está autorizada para tu cuenta.");
   const g=group(a.academic_group_id);if(!g?.academic_year_id)throw Error("El grupo no tiene un año académico activo asociado.");
   const competencyId=String(fd.get("competency_id")||"")||null;
   if(competencyId&&!st.competencies.some(c=>c.id===competencyId&&c.assignment_id===a.id))throw Error("La competencia debe pertenecer a esta asignación.");
   const payload={institution_id:st.institutionId,assignment_id:a.id,academic_year_id:g.academic_year_id,academic_group_id:a.academic_group_id,subject_id:a.subject_id,competency_id:competencyId,title:String(fd.get("title")).trim(),guide_type:String(fd.get("guide_type")),learning_objective:String(fd.get("learning_objective")).trim(),prior_knowledge:String(fd.get("prior_knowledge")||"").trim(),instructions:String(fd.get("instructions")||"").trim(),materials:String(fd.get("materials")||"").trim(),activity_sequence:String(fd.get("activity_sequence")).trim(),evidence_of_learning:String(fd.get("evidence_of_learning")).trim(),assessment_criteria:String(fd.get("assessment_criteria")||"").trim(),estimated_minutes:Number(fd.get("estimated_minutes")),guide_status:"draft",created_by:auth().user.id};
   const {error}=await db().from("ania_learning_guides").insert(payload);if(error)throw error;
   await load();render();msg("Guía guardada como borrador. Revísala antes de publicarla.");
  }catch(err){msg(err.message||"No se pudo guardar la guía.",true);}finally{st.busy=false;if(button.isConnected)button.disabled=false;}
 }
 async function setStatus(id,status){
  if(st.busy)return;st.busy=true;
  try{const {error}=await db().from("ania_learning_guides").update({guide_status:status}).eq("id",id).eq("institution_id",st.institutionId);if(error)throw error;await load();render();msg(status==="published"?"Guía publicada para el grupo autorizado.":"Guía archivada.");}
  catch(e){msg(e.message||"No se pudo cambiar el estado.",true);}finally{st.busy=false;}
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user||c.error){host.innerHTML='<div class="notice">Inicia sesión para consultar las guías.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar las guías.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="guias")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="guias"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="guias"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="guias"]'))draw();
})();