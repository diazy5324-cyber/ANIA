/* ANIA · docentes y asignaciones académicas conectadas a Supabase.
 * No crea usuarios: las cuentas docentes ingresan por invitación verificada.
 * Las escrituras se vuelven a validar en PostgreSQL mediante RLS y FK compuestas.
 */
(() => {
  const host=document.getElementById("ania-workspace");
  if(!host)return;
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const state={tab:"asignaciones",busy:false,loaded:false,assignments:[],schedules:[],teachers:[],groups:[],subjects:[],profiles:{},memberships:[],institutionId:null,selectedTeacherId:""};
  const canManage=()=>{
    const c=window.ANIA_AUTH_CONTEXT;
    return Boolean(c?.user && c.ready && !c.error &&
      ((c.globalRoles||[]).includes("platform_admin") ||
       (c.roles||[]).some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r))));
  };
  const statusLabel=s=>({active:"Activa",paused:"En pausa",ended:"Finalizada"}[s]||s);
  const msg=(text,bad=false)=>'<p role="status" style="margin:12px 0;color:'+(bad?"#a33b35":"#53697b")+';font-size:12px">'+esc(text)+'</p>';
  async function load(){
    const db=window.ANIA_SUPABASE,ctx=window.ANIA_AUTH_CONTEXT,snap=window.ANIA_CORE?.context.getSnapshot();
    if(!db||!ctx?.user||!snap?.activeInstitutionId) throw new Error("Inicia sesión y selecciona una institución activa.");
    state.institutionId=snap.activeInstitutionId;
    const iid=state.institutionId;
    const [members,groups,subjects,assignments,schedules]=await Promise.all([
      db.from("ania_memberships").select("id,user_id,membership_status,teacher_preferences,ania_role_assignments(role_key,active)").eq("institution_id",iid).eq("membership_status","active"),
      db.from("ania_academic_groups").select("id,name,grade_level_id,academic_year_id").eq("institution_id",iid).eq("status","active").order("name"),
      db.from("ania_subjects").select("id,name,area_name,weekly_hours").eq("institution_id",iid).eq("status","active").order("name"),
      db.from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,weekly_hours,effective_from,effective_to,assignment_status,notes,created_at").eq("institution_id",iid).order("created_at",{ascending:false}),
      db.from("ania_class_schedules").select("assignment_id,valid_from,valid_until,schedule_status,weekday,starts_at,ends_at").eq("institution_id",iid).eq("schedule_status","active")
    ]);
    for(const r of [members,groups,subjects,assignments,schedules]) if(r.error) throw r.error;
    state.memberships=members.data||[];
    state.teachers=state.memberships.filter(m=>(m.ania_role_assignments||[]).some(r=>r.role_key==="teacher"&&r.active));
    state.groups=groups.data||[];
    state.subjects=subjects.data||[];
    state.assignments=assignments.data||[];
    state.schedules=schedules.data||[];
    const ids=[...new Set(state.memberships.map(m=>m.user_id))];
    state.profiles={};
    if(ids.length){
      const p=await db.from("ania_profiles").select("user_id,full_name").in("user_id",ids);
      if(p.error) throw p.error;
      for(const row of p.data||[]) state.profiles[row.user_id]=row;
    }
    state.loaded=true;
  }
  const teacherPrefs=id=>state.teachers.find(m=>m.id===id)?.teacher_preferences||{};
  const eligibleGroups=id=>{if(!id)return [];const p=teacherPrefs(id),assigned=state.assignments.filter(a=>a.teacher_membership_id===id&&a.assignment_status==="active"),ids=Array.isArray(p.group_ids)?p.group_ids:[],grades=Array.isArray(p.grade_ids)?p.grade_ids:[];if(ids.length)return state.groups.filter(g=>ids.includes(g.id));if(grades.length)return state.groups.filter(g=>grades.includes(g.grade_level_id));const names=(p.grades||[]).map(x=>String(x).toLocaleLowerCase("es"));if(names.length)return state.groups.filter(g=>names.some(n=>String(g.name||"").toLocaleLowerCase("es").startsWith(n)));const assignedIds=[...new Set(assigned.map(a=>a.academic_group_id))];return state.groups.filter(g=>assignedIds.includes(g.id));};
  const eligibleSubjects=id=>{if(!id)return [];const ids=teacherPrefs(id).subject_ids||[];if(ids.length)return state.subjects.filter(s=>ids.includes(s.id));const assignedIds=[...new Set(state.assignments.filter(a=>a.teacher_membership_id===id&&a.assignment_status==="active").map(a=>a.subject_id))];return state.subjects.filter(s=>assignedIds.includes(s.id));};
  const programmedPeriods=assignmentId=>{const today=new Date().toISOString().slice(0,10);return state.schedules.filter(s=>s.assignment_id===assignmentId&&s.schedule_status==="active"&&s.valid_from<=today&&(!s.valid_until||s.valid_until>=today)).length;};
  const person=m=>state.profiles[m.user_id]?.full_name||"Docente sin nombre registrado";
  const teacherName=id=>{const m=state.memberships.find(x=>x.id===id);return m?person(m):"Membresía no disponible";};
  const groupName=id=>state.groups.find(x=>x.id===id)?.name||"Grupo";
  const subjectName=id=>state.subjects.find(x=>x.id===id)?.name||"Asignatura";
  function picker(){
    const s=window.ANIA_CORE?.context.getSnapshot();
    const options=[...(s?.memberships||[]).map(m=>({id:m.institution_id,name:m.ania_institutions?.display_name||m.ania_institutions?.legal_name||"Institución"}))];
    if(s?.isPlatformAdmin)for(const x of s.institutions||[])if(!options.some(o=>o.id===x.id))options.push({id:x.id,name:x.display_name||x.legal_name||"Institución"});
    return '<label style="display:grid;gap:6px;max-width:500px;font-size:12px;color:#53697b">Institución activa<select id="ania-assignment-institution" style="padding:10px;border:1px solid #dce5ec;border-radius:8px"><option value="">Selecciona…</option>'+options.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===s?.activeInstitutionId?"selected":"")+'>'+esc(o.name)+'</option>').join("")+'</select></label>';
  }
  function render(){
    const manageable=canManage();
    const rows=state.assignments;
    host.innerHTML=`
      <div class="sectionhead" style="margin-top:25px"><h3>Docentes y asignaciones</h3><span>Registros institucionales conectados</span></div>
      <section class="panel" style="padding:20px">
        ${picker()}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:18px 0">
          <button type="button" data-tab="asignaciones" class="ania-tab">Asignaciones</button>
          <button type="button" data-tab="docentes" class="ania-tab">Directorio docente</button>
          <button type="button" data-tab="carga" class="ania-tab">Carga académica</button>
        </div>
        <div id="ania-assignment-feedback"></div>
        ${state.tab==="asignaciones"?`
          <h3 style="margin:4px 0 8px">Asignar docente a grupo y asignatura</h3>
          ${manageable?`
          <style>
            #ania-assignment-form{grid-template-columns:repeat(3,minmax(0,1fr))!important;align-items:start!important}
            #ania-assignment-form .ania-field{display:grid;align-content:start;gap:6px;min-width:0;width:100%;box-sizing:border-box}
            #ania-assignment-form .ania-field input,#ania-assignment-form .ania-field select{display:block;width:100%;min-width:0;max-width:100%;height:42px;min-height:42px;box-sizing:border-box}
            #ania-assignment-form .ania-field small{display:block;line-height:1.35;min-height:27px}
            @media(max-width:850px){#ania-assignment-form{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
            @media(max-width:560px){#ania-assignment-form{grid-template-columns:minmax(0,1fr)!important}}
          </style>
          <form id="ania-assignment-form" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:stretch;width:100%;min-width:0">
            <label class="ania-field">Docente<select name="teacher_membership_id" id="ania-assignment-teacher" required><option value="">Selecciona docente</option>${state.teachers.map(m=>'<option value="'+m.id+'">'+esc(person(m))+'</option>').join("")}</select></label>
            <div id="ania-assignment-teacher-summary" style="grid-column:1/-1;min-width:0"></div>
            <label class="ania-field">Grupo<select name="academic_group_id" id="ania-assignment-group" required disabled><option value="">Primero selecciona un docente</option></select></label>
            <label class="ania-field">Asignatura<select name="subject_id" id="ania-assignment-subject" required disabled><option value="">Primero selecciona un docente</option></select></label>
            <label class="ania-field">Carga prevista para programar (periodos/semana)<input name="weekly_hours" id="ania-assignment-hours" type="number" min="0.5" max="60" step="0.5" required><small id="ania-assignment-hours-help" style="font-size:10px;line-height:1.35;color:#68798a">Solo se usa para crear la primera programación. Después ANIA mostrará los periodos reales del horario.</small></label>
            <label class="ania-field">Desde<input name="effective_from" type="date"></label>
            <label class="ania-field">Hasta<input name="effective_to" type="date"></label>
            <label class="ania-field" style="grid-column:1/-1">Observaciones<input name="notes" maxlength="500" placeholder="Opcional"></label>
            <button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:white;padding:11px 15px;font-weight:700;cursor:pointer">Guardar asignación</button>
          </form>`:'<p class="notice">Tu perfil tiene acceso de consulta. Para asignar docentes solicita el permiso correspondiente.</p>'}
          <div style="display:flex;justify-content:space-between;align-items:center;margin:22px 0 10px"><strong>Asignaciones registradas</strong><span style="font-size:11px;color:#68798a">${rows.length} registros</span></div>
          <div style="display:grid;gap:8px">
          ${rows.length?rows.map(a=>`
            <article style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;border:1px solid #e4eaf0;border-radius:10px;padding:12px">
              <div><strong>${esc(teacherName(a.teacher_membership_id))}</strong><div style="font-size:12px;color:#68798a">${esc(subjectName(a.subject_id))} · Grupo ${esc(groupName(a.academic_group_id))} · ${programmedPeriods(a.id)>0?esc(programmedPeriods(a.id))+" periodos programados/semana": "Carga prevista: "+esc(a.weekly_hours)+" periodos · Pendiente de programación"}</div><small style="color:#68798a">${esc(statusLabel(a.assignment_status))}${a.effective_from?" · Desde "+esc(a.effective_from):""}${a.effective_to?" · Hasta "+esc(a.effective_to):""}</small></div>
              ${manageable&&a.assignment_status==="active"?'<button type="button" data-end="'+a.id+'" style="border:1px solid #e4eaf0;background:#fff;border-radius:8px;padding:7px 10px;cursor:pointer">Finalizar</button>':""}
            </article>`).join(""):'<p style="color:#68798a;font-size:13px">Todavía no hay asignaciones para esta institución.</p>'}
          </div>
        `:state.tab==="docentes"?`
          <h3 style="margin:4px 0 12px">Docentes vinculados</h3>
          ${state.teachers.length?'<div style="display:grid;gap:8px">'+state.teachers.map(m=>'<article style="border:1px solid #e4eaf0;border-radius:10px;padding:12px"><strong>'+esc(person(m))+'</strong><div style="font-size:12px;color:#68798a">Membresía activa · Cuenta institucional vinculada</div></article>').join("")+'</div>':'<p style="color:#68798a;font-size:13px">No hay docentes activos vinculados a esta institución. Las cuentas se incorporan mediante invitación verificada.</p>'}
          <p class="notice">No se crean docentes ficticios. El directorio presenta únicamente membresías activas con rol docente.</p>
        `: `
          <h3 style="margin:4px 0 12px">Resumen de carga académica</h3>
          ${state.teachers.length?state.teachers.map(m=>{const list=rows.filter(a=>a.teacher_membership_id===m.id&&a.assignment_status==="active");const hours=list.reduce((n,a)=>n+Number(a.weekly_hours),0);return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:12px;margin-bottom:8px"><div style="display:flex;justify-content:space-between;gap:10px"><strong>'+esc(person(m))+'</strong><strong>'+hours.toFixed(1)+' h/semana</strong></div><small style="color:#68798a">'+list.length+' asignaciones activas</small></article>';}).join(""):'<p style="color:#68798a;font-size:13px">No hay docentes activos vinculados.</p>'}
        `}
      </section>
      <p class="notice">Los datos provienen de Supabase. PostgreSQL valida que el docente, el grupo y la asignatura pertenezcan a la misma institución; las cuentas deben haber aceptado una invitación antes de recibir asignaciones.</p>`;
    host.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.tab===state.tab);b.addEventListener("click",()=>{state.tab=b.dataset.tab;render();});});
    host.querySelector("#ania-assignment-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);state.loaded=false;draw();}});
    host.querySelector("#ania-assignment-teacher")?.addEventListener("change",e=>{
      state.selectedTeacherId=e.target.value;const groups=eligibleGroups(state.selectedTeacherId),subjects=eligibleSubjects(state.selectedTeacherId);
      const gs=host.querySelector("#ania-assignment-group"),ss=host.querySelector("#ania-assignment-subject"),hours=host.querySelector("#ania-assignment-hours"),help=host.querySelector("#ania-assignment-hours-help");
      if(gs){gs.innerHTML='<option value="">'+(groups.length?"Selecciona grupo":"No hay grupos de su grado registrados")+'</option>'+groups.map(g=>'<option value="'+g.id+'">'+esc(g.name)+'</option>').join("");gs.disabled=!groups.length;}
      if(ss){ss.innerHTML='<option value="">'+(subjects.length?"Selecciona asignatura":"No tiene asignaturas declaradas en su registro")+'</option>'+subjects.map(s=>'<option value="'+s.id+'">'+esc(s.name)+'</option>').join("");ss.disabled=!subjects.length;}
      if(hours)hours.value="";if(help)help.textContent="Esta carga inicial permite crear el primer horario. Una vez existan franjas vigentes, ANIA calculará los periodos semanales automáticamente.";const feedback=host.querySelector("#ania-assignment-feedback");
      const summary=host.querySelector("#ania-assignment-teacher-summary");
      const current=state.assignments.filter(a=>a.teacher_membership_id===state.selectedTeacherId&&a.assignment_status==="active");
      if(summary)summary.innerHTML=state.selectedTeacherId?'<section style="border:1px solid #e4eaf0;border-radius:9px;padding:12px;background:#f8fafc"><strong style="font-size:12px">Grupos y asignaturas que ya tiene asignados</strong>'+(current.length?'<div style="display:grid;gap:7px;margin-top:9px">'+current.map(a=>'<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;border:1px solid #e4eaf0;border-radius:7px;background:#fff;padding:9px;font-size:12px"><span>'+esc(groupName(a.academic_group_id))+' · '+esc(subjectName(a.subject_id))+'</span><strong>'+(programmedPeriods(a.id)>0?programmedPeriods(a.id)+' periodos/semana':'Pendiente de programación')+'</strong></div>').join("")+'</div>':'<p style="font-size:11px;color:#68798a;margin:8px 0 0">Este docente todavía no tiene asignaciones activas registradas.</p>')+'</section>':"";
      if(feedback&&(!groups.length||!subjects.length))feedback.innerHTML=msg("No se encontraron grupos o asignaturas compatibles con el registro aprobado del docente. Revisa primero sus datos de vinculación.",true);else if(feedback)feedback.innerHTML="";
    });
    host.querySelector("#ania-assignment-subject")?.addEventListener("change",e=>{const s=state.subjects.find(x=>x.id===e.target.value),h=host.querySelector("#ania-assignment-hours"),help=host.querySelector("#ania-assignment-hours-help");if(s?.weekly_hours!=null&&h){h.value=s.weekly_hours;if(help)help.textContent="Carga inicial sugerida por la asignatura. El horario vigente será la fuente del total real programado.";}});
    host.querySelector("#ania-assignment-form")?.addEventListener("submit",save);
    host.querySelectorAll("[data-end]").forEach(b=>b.addEventListener("click",()=>endAssignment(b.dataset.end)));
  }
  async function save(e){
    e.preventDefault();if(state.busy)return;state.busy=true;
    const form=e.currentTarget,button=form.querySelector("button[type=submit]"),feedback=host.querySelector("#ania-assignment-feedback");
    button.disabled=true;button.textContent="Guardando…";
    try{
      const fd=new FormData(form),payload={
        institution_id:state.institutionId,
        teacher_membership_id:String(fd.get("teacher_membership_id")),
        academic_group_id:String(fd.get("academic_group_id")),
        subject_id:String(fd.get("subject_id")),
        weekly_hours:Number(fd.get("weekly_hours")),
        effective_from:String(fd.get("effective_from")||"")||null,
        effective_to:String(fd.get("effective_to")||"")||null,
        notes:String(fd.get("notes")||"").trim()||null,
        created_by:window.ANIA_AUTH_CONTEXT.user.id
      };
      if(!payload.teacher_membership_id||!payload.academic_group_id||!payload.subject_id)throw new Error("Selecciona docente, grupo y asignatura.");
      if(!Number.isFinite(payload.weekly_hours)||payload.weekly_hours<0.5||payload.weekly_hours>60)throw new Error("Las horas semanales deben estar entre 0,5 y 60.");
      if(payload.effective_from&&payload.effective_to&&payload.effective_to<payload.effective_from)throw new Error("La fecha final no puede ser anterior a la fecha inicial.");
      const duplicate=state.assignments.find(a=>a.assignment_status==="active"&&
        a.teacher_membership_id===payload.teacher_membership_id&&
        a.academic_group_id===payload.academic_group_id&&
        a.subject_id===payload.subject_id);
      if(duplicate)throw new Error("Este docente ya tiene una asignación activa para ese grupo y asignatura. Finaliza la asignación anterior antes de crear otra; las fechas por sí solas no permiten duplicar una asignación activa.");
      const {error}=await window.ANIA_SUPABASE.from("ania_teacher_assignments").insert(payload);
      if(error){
        if(error.code==="23505")throw new Error("La asignación ya existe. Actualiza la lista y revisa los registros.");
        throw error;
      }
      state.loaded=false;await load();state.tab="asignaciones";render();
      host.querySelector("#ania-assignment-feedback").innerHTML=msg("Asignación guardada correctamente.");
    }catch(error){feedback.innerHTML=msg(error.message||"No fue posible guardar la asignación.",true);}
    finally{state.busy=false;if(button.isConnected){button.disabled=false;button.textContent="Guardar asignación";}}
  }
  async function endAssignment(id){
    if(state.busy)return;state.busy=true;
    try{
      const {error}=await window.ANIA_SUPABASE.from("ania_teacher_assignments").update({assignment_status:"ended",effective_to:new Date().toISOString().slice(0,10)}).eq("id",id);
      if(error)throw error;
      state.loaded=false;await load();render();
      host.querySelector("#ania-assignment-feedback").innerHTML=msg("La asignación fue finalizada.");
    }catch(error){host.querySelector("#ania-assignment-feedback").innerHTML=msg(error.message||"No fue posible finalizar la asignación.",true);}
    finally{state.busy=false;}
  }
  async function draw(){
    const ctx=window.ANIA_AUTH_CONTEXT,snap=window.ANIA_CORE?.context.getSnapshot();
    if(!ctx?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
    if(!ctx.user){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para consultar docentes y asignaciones.</section>';return;}
    if(ctx.error){host.innerHTML='<div class="notice">No se pudo validar la autorización institucional. El módulo permanece bloqueado.</div>';return;}
    if(!snap?.activeInstitutionId){host.innerHTML='<section class="panel" style="padding:20px"><h3>Selecciona una institución</h3>'+picker()+'</section>';host.querySelector("#ania-assignment-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});return;}
    try{await load();render();}catch(error){host.innerHTML='<div class="notice">No fue posible cargar el módulo: '+esc(error.message||"Error de conexión")+'</div>';}
  }
  window.addEventListener("ania:view",e=>{if(e.detail?.view==="docentes")draw();});
  window.addEventListener("ania:authorization",()=>{state.loaded=false;if(document.querySelector('.navitem.active[data-view="docentes"]'))draw();});
  window.addEventListener("ania:core:institution-context",()=>{state.loaded=false;if(document.querySelector('.navitem.active[data-view="docentes"]'))draw();});
  if(document.querySelector('.navitem.active[data-view="docentes"]'))draw();
})();
