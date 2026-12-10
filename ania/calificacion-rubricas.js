/* ANIA · calificación individual mediante rúbricas publicadas. */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const db=()=>window.ANIA_SUPABASE,ctx=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const st={institutionId:null,membershipId:null,assignments:[],groups:[],subjects:[],years:[],assessments:[],rubrics:[],criteria:[],roster:[],students:[],scores:[],assessmentId:"",rubricId:""};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const teacher=()=> (ctx()?.roles||[]).includes("teacher");
 const msg=(s,bad=false)=>{const n=host.querySelector("#ania-rubric-grade-msg");if(n)n.textContent=s,n.style.color=bad?"#a33b35":"#24745b";};
 async function load(){
  const c=ctx(),x=snap();if(!c?.user||!x?.activeInstitutionId)throw Error("Inicia sesión y selecciona una institución.");
  st.institutionId=x.activeInstitutionId;st.membershipId=(x.memberships||[]).find(m=>m.institution_id===st.institutionId&&m.user_id===c.user.id)?.id||null;
  const [a,g,s,y,as,r]=await Promise.all([
   db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,assignment_status").eq("institution_id",st.institutionId).eq("assignment_status","active"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",st.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",st.institutionId),
   db().from("ania_academic_years").select("id,name").eq("institution_id",st.institutionId),
   db().from("ania_assessments").select("id,title,academic_year_id,academic_group_id,subject_id,assignment_id,assessment_status,rubric_id,max_score").eq("institution_id",st.institutionId).order("created_at",{ascending:false}),
   db().from("ania_rubrics").select("id,title,assignment_id,scale_max,status").eq("institution_id",st.institutionId).eq("status","published")
  ]);
  for(const z of [a,g,s,y,as,r])if(z.error)throw z.error;
  Object.assign(st,{assignments:a.data||[],groups:g.data||[],subjects:s.data||[],years:y.data||[],assessments:as.data||[],rubrics:r.data||[]});
  if(!st.assessments.some(v=>v.id===st.assessmentId))st.assessmentId="";
  if(st.assessmentId)await loadRoster();
 }
 const own=()=>st.assignments.filter(a=>a.teacher_membership_id===st.membershipId);
 const group=id=>st.groups.find(v=>v.id===id),subject=id=>st.subjects.find(v=>v.id===id);
 const label=a=>[subject(a.subject_id)?.name,group(a.academic_group_id)?.name].filter(Boolean).join(" · ");
 async function loadRoster(){
  const a=st.assessments.find(v=>v.id===st.assessmentId);if(!a){st.roster=[];st.students=[];st.scores=[];st.criteria=[];return;}
  st.rubricId=a.rubric_id||"";
  const [e,s]=await Promise.all([
   db().from("ania_enrollments").select("id,student_id").eq("institution_id",st.institutionId).eq("academic_year_id",a.academic_year_id).eq("academic_group_id",a.academic_group_id).eq("enrollment_status","active"),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",st.institutionId).eq("student_status","active").order("last_names")
  ]);if(e.error)throw e.error;if(s.error)throw s.error;st.roster=e.data||[];st.students=s.data||[];
  if(st.rubricId){
   const [c,r]=await Promise.all([
    db().from("ania_rubric_criteria").select("*").eq("institution_id",st.institutionId).eq("rubric_id",st.rubricId).order("sequence_no"),
    db().from("ania_rubric_scores").select("*").eq("institution_id",st.institutionId).eq("assessment_id",a.id)
   ]);if(c.error)throw c.error;if(r.error)throw r.error;st.criteria=c.data||[];st.scores=r.data||[];
  }else{st.criteria=[];st.scores=[];}
 }
 function render(){
  const ownIds=new Set(own().map(a=>a.id));
  const options=st.assessments.filter(a=>ownIds.has(a.assignment_id)).map(a=>'<option value="'+esc(a.id)+'" '+(a.id===st.assessmentId?'selected':'')+'>'+esc(a.title+" · "+label(a)+" · "+(a.assessment_status==="published"?"Publicada":a.assessment_status))+'</option>').join("");
  const selected=st.assessments.find(a=>a.id===st.assessmentId);
  const available=st.rubrics.filter(r=>selected&&r.assignment_id===selected.assignment_id);
  const link=selected&&selected.assessment_status==="draft"?'<div class="ania-formgrid" style="margin:12px 0"><label>Rúbrica publicada<select id="ania-rubric-link"><option value="">Selecciona una rúbrica</option>'+available.map(r=>'<option value="'+esc(r.id)+'" '+(r.id===selected.rubric_id?'selected':'')+'>'+esc(r.title)+'</option>').join("")+'</select></label><button id="ania-rubric-attach" type="button" class="ania-primary">Asociar rúbrica</button></div>':'';
  let roster="";
  if(selected&&selected.assessment_status==="published"&&selected.rubric_id&&st.criteria.length){
   roster=st.roster.map(en=>{
    const student=st.students.find(v=>v.id===en.student_id),name=student?[student.last_names,student.first_names].join(", "):"Estudiante";
    const cells=st.criteria.map(c=>{
     const old=st.scores.find(x=>x.enrollment_id===en.id&&x.criterion_id===c.id),levels=Array.isArray(c.performance_levels)?c.performance_levels:[];
     return '<div class="ania-subcard" style="margin:8px 0"><strong>'+esc(c.sequence_no+". "+c.criterion)+'</strong><small style="display:block">'+esc(c.description||"")+' · Peso '+esc(c.weight)+'%</small><div class="ania-formgrid" style="margin-top:8px"><label>Nivel de desempeño<select data-level="'+esc(en.id)+'" data-criterion="'+esc(c.id)+'"><option value="">Seleccionar nivel</option>'+levels.map(l=>'<option value="'+esc(l.key)+'" '+(old?.level_key===l.key?'selected':'')+'>'+esc(l.label)+'</option>').join("")+'</select></label><label>Puntaje (máx. '+esc(st.rubrics.find(r=>r.id===st.rubricId)?.scale_max||100)+')<input data-score="'+esc(en.id)+'" data-criterion="'+esc(c.id)+'" type="number" min="0" max="'+esc(st.rubrics.find(r=>r.id===st.rubricId)?.scale_max||100)+'" step="0.001" value="'+(old?esc(old.score):"")+'"></label><label style="grid-column:1/-1">Retroalimentación<textarea data-feedback="'+esc(en.id)+'" data-criterion="'+esc(c.id)+'" rows="2" maxlength="4000">'+esc(old?.feedback||"")+'</textarea></label></div><button type="button" data-save-score="'+esc(en.id)+'" data-criterion="'+esc(c.id)+'">Guardar criterio</button></div>';
    }).join("");
    const saved=st.scores.filter(v=>v.enrollment_id===en.id),max=Number(st.rubrics.find(r=>r.id===st.rubricId)?.scale_max||100),total=saved.reduce((sum,v)=>{const criterion=st.criteria.find(k=>k.id===v.criterion_id);return sum+(criterion?Number(v.score)/max*Number(criterion.weight)/100:0);},0)*Number(selected.max_score||max),complete=st.criteria.length>0&&saved.length===st.criteria.length;return '<article class="ania-subcard"><strong>'+esc(name)+'</strong><small style="display:block">'+esc(student?.student_code||"")+'</small><div style="padding:8px 0;color:#315b4b;font-size:12px"><strong>Resultado ponderado: '+(saved.length?esc(total.toFixed(2))+' / '+esc(selected.max_score):'Pendiente')+'</strong> · '+saved.length+'/'+st.criteria.length+' criterios valorados · '+(complete?'Completa':'En proceso')+'</div>'+cells+'</article>';
   }).join("");
  }
  const panel='<section class="panel" id="ania-rubric-grading-panel" style="padding:18px;margin-top:18px"><div class="sectionhead"><h3>Calificación individual con rúbricas</h3><span>Valoración por criterio y evidencia</span></div><p id="ania-rubric-grade-msg" role="status" style="font-size:12px"></p><div class="ania-formgrid"><label>Evaluación<select id="ania-rubric-assessment"><option value="">Selecciona una evaluación</option>'+options+'</select></label></div>'+link+(selected&&selected.assessment_status==="published"&&!selected.rubric_id?'<p class="notice">Esta evaluación aún no tiene una rúbrica asociada. Asocia una rúbrica mientras esté en borrador.</p>':'')+(selected&&selected.rubric_id&&selected.assessment_status==="published"?(roster||'<p class="notice">No hay estudiantes activos o criterios configurados para esta evaluación.</p>'):'')+'</section>';
  const old=host.querySelector("#ania-rubric-grading-panel");if(old)old.outerHTML=panel;else host.insertAdjacentHTML("beforeend",panel);
  host.querySelector("#ania-rubric-assessment")?.addEventListener("change",async e=>{st.assessmentId=e.target.value;try{await loadRoster();render();}catch(err){msg(err.message,true);}});
  host.querySelector("#ania-rubric-attach")?.addEventListener("click",attach);
  host.querySelectorAll("[data-save-score]").forEach(b=>b.addEventListener("click",()=>saveScore(b.dataset.saveScore,b.dataset.criterion)));
 }
 async function attach(){
  try{const a=st.assessments.find(v=>v.id===st.assessmentId),id=host.querySelector("#ania-rubric-link")?.value;if(!a||a.assessment_status!=="draft"||!id)throw Error("Selecciona una rúbrica y una evaluación en borrador.");const r=st.rubrics.find(v=>v.id===id);if(!r||r.assignment_id!==a.assignment_id)throw Error("La rúbrica debe pertenecer a la misma asignación docente.");const {error}=await db().from("ania_assessments").update({rubric_id:id}).eq("id",a.id).eq("assessment_status","draft");if(error)throw error;await load();render();msg("Rúbrica asociada. Publica la evaluación para comenzar a calificar.");}catch(e){msg(e.message||"No se pudo asociar la rúbrica.",true);}
 }
 async function saveScore(enrollmentId,criterionId){
  try{const a=st.assessments.find(v=>v.id===st.assessmentId),criterion=st.criteria.find(v=>v.id===criterionId);if(!a||a.assessment_status!=="published"||!a.rubric_id||!criterion)throw Error("La evaluación o el criterio no están disponibles.");const level=host.querySelector('[data-level="'+enrollmentId+'"][data-criterion="'+criterionId+'"]')?.value,score=host.querySelector('[data-score="'+enrollmentId+'"][data-criterion="'+criterionId+'"]')?.value,feedback=host.querySelector('[data-feedback="'+enrollmentId+'"][data-criterion="'+criterionId+'"]')?.value||"";if(!level||score==="")throw Error("Selecciona nivel y puntaje.");const value=Number(score),max=Number(st.rubrics.find(r=>r.id===a.rubric_id)?.scale_max||100);if(!Number.isFinite(value)||value<0||value>max)throw Error("El puntaje está fuera de la escala.");const old=st.scores.find(v=>v.enrollment_id===enrollmentId&&v.criterion_id===criterionId);const payload={institution_id:st.institutionId,assessment_id:a.id,rubric_id:a.rubric_id,enrollment_id:enrollmentId,criterion_id:criterionId,level_key:level,score:value,feedback,graded_by:ctx().user.id};const q=old?db().from("ania_rubric_scores").update(payload).eq("id",old.id):db().from("ania_rubric_scores").insert(payload);const {error}=await q;if(error)throw error;await loadRoster();render();msg("Valoración guardada correctamente.");}catch(e){msg(e.message||"No se pudo guardar la valoración.",true);}
 }
 let active=false;
 async function mount(){if(!document.querySelector('.navitem.active[data-view="competencias"]'))return;try{await load();render();active=true;}catch(e){const panel=host.querySelector("#ania-rubric-grading-panel");if(panel)panel.remove();}}
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="competencias"){active=false;queueMicrotask(mount);}else active=false;});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="competencias"]'))queueMicrotask(mount);});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="competencias"]'))queueMicrotask(mount);});
 const observer=new MutationObserver(()=>{if(document.querySelector('.navitem.active[data-view="competencias"]')&&!host.querySelector("#ania-rubric-grading-panel"))queueMicrotask(mount);});
 observer.observe(host,{childList:true,subtree:false});
 if(document.querySelector('.navitem.active[data-view="competencias"]'))mount();
})();