/* ANIA · cierre y transición del año académico.
 * Prepara decisiones revisables; no modifica matrículas ni cierra periodos/años automáticamente.
 */
(() => {
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const db = () => window.ANIA_SUPABASE;
  const ctx = () => window.ANIA_CORE?.context.getSnapshot() || {};
  const roles = ["platform_admin","institution_admin","academic_coordinator","administrative_staff"];
  const allowed = () => (window.ANIA_AUTH_CONTEXT?.roles || []).some(r => roles.includes(r));
  const root = () => document.getElementById("ania-workspace");
  let selectedProcess = null;
  const msg = (text, error=false) => { const el=root()?.querySelector("#ania-yearend-message"); if(el){el.textContent=text;el.style.color=error?"#a12626":"#315b48";} };
  function shell(text){const el=root();if(el)el.innerHTML='<section class="panel" style="padding:20px"><h3>Cierre y transición académica</h3><p>'+esc(text)+'</p></section>';}
  async function render(){
    const el=root(); if(!el)return;
    if(!allowed()){shell("Este módulo requiere un rol directivo o de Secretaría académica.");return;}
    const institutionId=ctx().activeInstitutionId;
    if(!window.ANIA_AUTH_CONTEXT?.user){shell("Inicia sesión para continuar.");return;}
    if(!institutionId){shell("Selecciona primero la institución activa.");return;}
    el.innerHTML='<div class="sectionhead"><h3>Cierre y transición del año académico</h3><span>Proceso revisable y trazable</span></div>'+
      '<section class="panel" style="padding:18px;margin-bottom:14px"><p style="margin:0;color:#53697b">Prepara el cierre, revisa las decisiones de promoción y conserva el historial. Esta fase no altera matrículas, calificaciones ni periodos; las decisiones quedan como borrador hasta una futura aprobación institucional.</p><div id="ania-yearend-message" class="notice" style="margin-top:12px"></div></section>'+
      '<section class="panel" style="padding:18px;margin-bottom:14px"><h4 style="margin-top:0">Crear proceso de revisión</h4><div class="formgrid"><label>Año académico de origen<select id="ania-yearend-source"><option value="">Cargando años…</option></select></label><label>Próximo año (opcional)<select id="ania-yearend-target"><option value="">Sin definir</option></select></label></div><label style="display:block;margin-top:10px">Observaciones<textarea id="ania-yearend-notes" rows="2" maxlength="2000" style="width:100%"></textarea></label><button id="ania-yearend-create" class="primary" type="button">Preparar revisión</button><div id="ania-yearend-readiness" style="margin-top:14px;color:#53697b;font-size:13px">Selecciona un año para consultar su estado académico.</div></section>'+
      '<section class="panel" style="padding:18px"><h4 style="margin-top:0">Procesos existentes</h4><div id="ania-yearend-processes">Consultando…</div><div id="ania-yearend-detail"></div></section>';
    const {data:years,error}=await db().from("ania_academic_years").select("id,name,starts_on,ends_on,status").eq("institution_id",institutionId).order("starts_on",{ascending:false});
    if(error){msg(error.message,true);return;}
    const opts=years||[];
    const readiness=el.querySelector("#ania-yearend-readiness");
    const inspectYear=async yearId=>{
      if(!yearId){readiness.textContent="Selecciona un año para consultar su estado académico.";return;}
      readiness.textContent="Revisando periodos, evaluaciones y vinculaciones…";
      try{
        const [periods,assessments,enrollments]=await Promise.all([
          db().from("ania_grading_periods").select("id,status").eq("academic_year_id",yearId),
          db().from("ania_assessments").select("id,assessment_status").eq("academic_year_id",yearId),
          db().from("ania_enrollments").select("id",{count:"exact",head:true}).eq("institution_id",institutionId).eq("academic_year_id",yearId)
        ]);
        const err=periods.error||assessments.error||enrollments.error;if(err)throw err;
        const open=(periods.data||[]).filter(x=>x.status!=="closed").length;
        const drafts=(assessments.data||[]).filter(x=>x.assessment_status==="draft").length;
        readiness.innerHTML="<strong>Estado de revisión:</strong> "+(periods.data||[]).length+" periodos ("+open+" sin cerrar) · "+(assessments.data||[]).length+" evaluaciones ("+drafts+" en borrador) · "+Number(enrollments.count||0)+" vinculaciones académicas. <span>Este resumen es informativo; no certifica notas completas.</span>";
      }catch(e){readiness.textContent="No fue posible consultar el estado: "+(e.message||"error");}
    };
    const option=y=>'<option value="'+esc(y.id)+'">'+esc(y.name)+' · '+esc(y.status)+' ('+esc(y.starts_on)+' – '+esc(y.ends_on)+')</option>';
    el.querySelector("#ania-yearend-source").innerHTML='<option value="">Selecciona…</option>'+opts.map(option).join("");
    el.querySelector("#ania-yearend-target").innerHTML='<option value="">Sin definir</option>'+opts.map(option).join("");
    const {data:processes,error:pe}=await db().from("ania_year_end_processes").select("id,source_academic_year_id,target_academic_year_id,process_status,notes,created_at").eq("institution_id",institutionId).order("created_at",{ascending:false});
    const pbox=el.querySelector("#ania-yearend-processes");
    if(pe){pbox.textContent=pe.message;return;}
    pbox.innerHTML=processes?.length?processes.map(p=>'<button type="button" class="module" data-process="'+esc(p.id)+'" style="display:block;width:100%;text-align:left;margin:6px 0"><strong>'+esc(opts.find(y=>y.id===p.source_academic_year_id)?.name||"Año académico")+'</strong><p>'+esc(p.process_status)+' · '+new Date(p.created_at).toLocaleDateString("es-CO")+'</p></button>').join(""):'<p>No hay procesos creados para esta institución.</p>';
    el.querySelector("#ania-yearend-source").addEventListener("change",e=>inspectYear(e.target.value));
    el.querySelector("#ania-yearend-create").addEventListener("click",async()=>{
      const source=el.querySelector("#ania-yearend-source").value,target=el.querySelector("#ania-yearend-target").value||null;
      if(!source){msg("Selecciona el año académico de origen.",true);return;}
      const button=el.querySelector("#ania-yearend-create");button.disabled=true;
      try{
        const {data:process,error}=await db().from("ania_year_end_processes").insert({institution_id:institutionId,source_academic_year_id:source,target_academic_year_id:target,notes:el.querySelector("#ania-yearend-notes").value.trim()}).select("id").single();
        if(error)throw error;
        const {data:enrollments,error:ee}=await db().from("ania_enrollments").select("id").eq("institution_id",institutionId).eq("academic_year_id",source).in("enrollment_status",["active","completed"]);
        if(ee)throw ee;
        if(enrollments?.length){
          const rows=enrollments.map(x=>({process_id:process.id,institution_id:institutionId,enrollment_id:x.id,decision:"pending"}));
          const {error:de}=await db().from("ania_year_end_decisions").insert(rows);if(de)throw de;
        }
        msg("Proceso creado. "+(enrollments?.length||0)+" vinculaciones académicas quedaron pendientes de revisión.");
        selectedProcess=process.id;await render();
      }catch(e){msg(e.message||"No fue posible crear el proceso.",true);button.disabled=false;}
    });
    pbox.querySelectorAll("[data-process]").forEach(b=>b.addEventListener("click",()=>loadProcess(b.dataset.process,institutionId,opts)));
    if(selectedProcess)await loadProcess(selectedProcess,institutionId,opts);
  }
  async function loadProcess(id,institutionId,years){
    selectedProcess=id;const box=root()?.querySelector("#ania-yearend-detail");if(!box)return;
    box.innerHTML='<p>Consultando decisiones…</p>';
    const {data:process,error}=await db().from("ania_year_end_processes").select("id,source_academic_year_id,target_academic_year_id,process_status").eq("id",id).single();
    if(error){box.textContent=error.message;return;}
    const {data:decisions,error:de}=await db().from("ania_year_end_decisions").select("id,enrollment_id,decision,academic_note").eq("process_id",id).order("created_at");
    if(de){box.textContent=de.message;return;}
    const enrollmentIds=(decisions||[]).map(d=>d.enrollment_id);
    const {data:enrollments,error:ee}=enrollmentIds.length?await db().from("ania_enrollments").select("id,student_id,academic_group_id,student:ania_students(first_names,last_names,student_code)").in("id",enrollmentIds):{data:[],error:null};
    if(ee){box.textContent=ee.message;return;}
    const names=new Map((enrollments||[]).map(e=>[e.id,e]));
    box.innerHTML='<div class="sectionhead"><h4>Decisiones académicas</h4><span>'+esc(process.process_status)+' · '+decisions.length+' estudiantes</span></div>'+
      (decisions.length?'<div style="overflow:auto"><table class="data-table"><thead><tr><th>Estudiante</th><th>Decisión</th><th>Observación académica</th></tr></thead><tbody>'+decisions.map(d=>{const s=names.get(d.enrollment_id)?.student||{};return '<tr><td>'+esc([s.first_names,s.last_names].filter(Boolean).join(" ")||"Estudiante")+'</td><td><select data-decision="'+esc(d.id)+'" '+(process.process_status==="completed"||process.process_status==="cancelled"?"disabled":"")+'><option value="pending" '+(d.decision==="pending"?"selected":"")+'>Pendiente</option><option value="promote" '+(d.decision==="promote"?"selected":"")+'>Promover</option><option value="repeat" '+(d.decision==="repeat"?"selected":"")+'>Repetir</option><option value="graduate" '+(d.decision==="graduate"?"selected":"")+'>Graduar</option><option value="withdraw" '+(d.decision==="withdraw"?"selected":"")+'>Retirar</option></select></td><td><input data-note="'+esc(d.id)+'" maxlength="1000" value="'+esc(d.academic_note)+'" placeholder="Observación..." '+(process.process_status==="completed"||process.process_status==="cancelled"?"disabled":"")+'></td></tr>';}).join("")+'</tbody></table></div>':'<p>Este año no tiene vinculaciones académicas activas o completadas para revisar.</p>')+
      '<p style="font-size:12px;color:#68798a">Las decisiones son propuestas de trabajo: no se aplican a la matrícula académica ni cambian el historial del estudiante.</p>'+
      (process.process_status==="draft"?'<button id="ania-yearend-review" type="button" class="primary">Enviar a revisión institucional</button>':"");
    box.querySelectorAll("[data-decision]").forEach(sel=>sel.addEventListener("change",async()=>{const {error}=await db().from("ania_year_end_decisions").update({decision:sel.value,decided_by:window.ANIA_AUTH_CONTEXT.user.id,decided_at:new Date().toISOString()}).eq("id",sel.dataset.decision);if(error)msg(error.message,true);else msg("Decisión guardada.");}));
    box.querySelectorAll("[data-note]").forEach(inp=>inp.addEventListener("change",async()=>{const {error}=await db().from("ania_year_end_decisions").update({academic_note:inp.value}).eq("id",inp.dataset.note);if(error)msg(error.message,true);}));
    box.querySelector("#ania-yearend-review")?.addEventListener("click",async()=>{const {error}=await db().from("ania_year_end_processes").update({process_status:"in_review"}).eq("id",id);if(error)msg(error.message,true);else{msg("Proceso enviado a revisión. Aún no se ha cerrado el año ni aplicado promoción alguna.");await render();}});
  }
  window.addEventListener("ania:view",e=>{if(e.detail?.view==="cierre-academico")render();});
  window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem[data-view="cierre-academico"].active'))render();});
  window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem[data-view="cierre-academico"].active'))render();});
})();
