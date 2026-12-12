/* ANIA · estructura académica conectada a Supabase.
 * Todas las lecturas/escrituras están sujetas a sesión, RLS y permisos de institución.
 */
(() => {
  const host = document.getElementById("ania-workspace");
  if (!host) return;
  const tabs = [
    ["campuses","Sedes","ania_campuses"],
    ["grades","Grados","ania_grade_levels"],
    ["years","Años lectivos","ania_academic_years"],
    ["periods","Periodos","ania_grading_periods"],
    ["subjects","Asignaturas","ania_subjects"],
    ["classrooms","Salones","ania_classrooms"]
  ];
  const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let tab = "campuses", institutionId = null, institutionName = "", memberships = [], isPlatformAdmin = false, busy = false;
  const roleCanWrite = () => {
    const roles = window.ANIA_AUTH_CONTEXT?.roles || [];
    return isPlatformAdmin || roles.some(r => ["institution_admin","academic_coordinator"].includes(r));
  };
  const config = {
    campuses:{title:"Sedes",desc:"Sedes y espacios físicos de la institución.",fields:[["name","Nombre de la sede","text",true],["code","Código interno","text",false],["address","Dirección","text",false]],columns:["name","code","address","status"]},
    grades:{title:"Grados",desc:"Niveles y grados que ofrece la institución.",fields:[["name","Nombre del grado","text",true],["level_code","Código o nivel","text",false],["sort_order","Orden","number",false]],columns:["name","level_code","sort_order","status"]},
    years:{title:"Años lectivos",desc:"Vigencias académicas y año actual.",fields:[["name","Nombre (ej. 2027)","text",true],["starts_on","Fecha inicial","date",true],["ends_on","Fecha final","date",true]],columns:["name","starts_on","ends_on","status"]},
    periods:{title:"Periodos",desc:"Periodos de evaluación asociados a un año lectivo.",fields:[["academic_year_id","Año lectivo","select",true],["name","Nombre del periodo","text",true],["sequence_no","Número de orden","number",true],["starts_on","Fecha inicial","date",false],["ends_on","Fecha final","date",false]],columns:["name","sequence_no","starts_on","ends_on"]},
    subjects:{title:"Asignaturas",desc:"Áreas, asignaturas e intensidad horaria semanal.",fields:[["name","Nombre de la asignatura","text",true],["area_name","Área","text",false],["weekly_hours","Horas semanales","number",false]],columns:["name","area_name","weekly_hours","status"]},
    classrooms:{title:"Salones físicos",desc:"Registra los espacios físicos donde se desarrollan las clases. Los docentes podrán seleccionar estos salones al solicitar su vinculación.",fields:[["name","Nombre del salón","text",true],["room_code","Número o código del salón","text",false],["campus_id","Sede","select",false],["capacity","Capacidad de estudiantes","number",false]],columns:["name","room_code","capacity","status"]}
  };
  async function getInstitution(){
    const ctx=window.ANIA_AUTH_CONTEXT;
    if(!window.ANIA_SUPABASE || !ctx?.user) return null;
    const snap=window.ANIA_CORE?.context.getSnapshot();
    memberships=snap?.memberships||ctx.memberships||[];
    isPlatformAdmin=Boolean(snap?.isPlatformAdmin);
    institutionId=snap?.activeInstitutionId||null;
    institutionName=snap?.activeInstitutionName||"";
    return institutionId;
  }
  function institutionPicker(){
    const snap=window.ANIA_CORE?.context.getSnapshot();
    const options=[...(snap?.memberships||[]).map(m=>({id:m.institution_id,name:m.ania_institutions?.display_name||m.ania_institutions?.legal_name||"Institución"}))];
    if(snap?.isPlatformAdmin) for(const i of snap.institutions||[]) if(!options.some(o=>o.id===i.id)) options.push({id:i.id,name:i.display_name||i.legal_name||"Institución"});
    return '<section class="panel" style="padding:22px"><h3>Selecciona la institución activa</h3><p style="color:#68798a;font-size:13px">Elige el espacio institucional en el que vas a trabajar. El servidor volverá a validar tus permisos en cada operación.</p><label style="display:grid;gap:7px;max-width:520px">Institución<select id="ania-institution-context" style="padding:12px;border:1px solid #dce5ec;border-radius:9px"><option value="">Selecciona una institución…</option>'+options.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===snap?.activeInstitutionId?'selected':'')+'>'+esc(o.name)+'</option>').join('')+'</select></label></section>';
  }
  async function loadRows(){
    const client=window.ANIA_SUPABASE, spec=config[tab];
    let query=client.from(tabs.find(t=>t[0]===tab)[2]).select("*");
    if(tab==="periods"){
      const years=await client.from("ania_academic_years").select("id,institution_id").eq("institution_id",institutionId);
      const ids=(years.data||[]).map(x=>x.id);
      if(!ids.length) return [];
      query=query.in("academic_year_id",ids);
    } else query=query.eq("institution_id",institutionId);
    const {data,error}=await query.order(tab==="grades"?"sort_order":tab==="periods"?"sequence_no":tab==="subjects"?"name":"created_at",{ascending:true});
    if(error) throw error;
    return data||[];
  }
  function fieldHtml(field, choices){
    const [name,label,type,required]=field;
    if(type==="select") return '<label class="ania-field">'+esc(label)+'<select name="'+name+'" '+(required?"required":"")+'><option value="">Selecciona…</option>'+choices.map(y=>'<option value="'+y.id+'">'+esc(y.name)+'</option>').join("")+'</select></label>';
    return '<label class="ania-field">'+esc(label)+'<input name="'+name+'" type="'+type+'" '+(required?"required":"")+(type==="number"?' min="0" max="100" step="1"':'')+'></label>';
  }
  async function draw(){
    const ctx=window.ANIA_AUTH_CONTEXT;
    if(!ctx?.ready){host.innerHTML='<div class="panel" style="padding:20px">Validando sesión y permisos…</div>';return;}
    if(!ctx.user){host.innerHTML='<div class="panel" style="padding:20px">Inicia sesión para consultar la estructura académica.</div>';return;}
    if(ctx.error){host.innerHTML='<div class="notice">No se pudieron verificar tus permisos. El módulo permanece bloqueado.</div>';return;}
    try{
      if(!institutionId) await getInstitution();
      if(!institutionId){
        const snap=window.ANIA_CORE?.context.getSnapshot();
        const available=(snap?.memberships?.length||0)+(snap?.isPlatformAdmin?(snap?.institutions?.length||0):0);
        if(available){host.innerHTML=institutionPicker();host.querySelector("#ania-institution-context")?.addEventListener("change",e=>{if(!e.target.value)return;window.ANIA_CORE.context.select(e.target.value);draw();});}
        else host.innerHTML='<div class="panel" style="padding:20px"><h3>Institución pendiente de vinculación</h3><p>Tu cuenta no tiene una membresía activa. No se mostrarán datos de ejemplo.</p></div>';
        return;
      }
      const rows=await loadRows();
      let years=[],campuses=[];
      if(tab==="periods"){const res=await window.ANIA_SUPABASE.from("ania_academic_years").select("id,name").eq("institution_id",institutionId);years=res.data||[];}
      if(tab==="classrooms"){const res=await window.ANIA_SUPABASE.from("ania_campuses").select("id,name").eq("institution_id",institutionId).eq("status","active").order("name");if(res.error)throw res.error;campuses=res.data||[];}
      const spec=config[tab], canWrite=roleCanWrite();
      host.innerHTML=`
        <div class="sectionhead" style="margin-top:25px"><h3>Estructura académica</h3><span>${esc(institutionName)}</span></div>
        ${(window.ANIA_CORE?.context.getSnapshot()?.memberships?.length||0)>1 || isPlatformAdmin?institutionPicker():''}
        <section class="panel" style="padding:20px">
          <div class="ania-tabs">${tabs.map(t=>'<button type="button" data-tab="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+t[1]+'</button>').join("")}</div>
          <div class="eyebrow">Datos institucionales · sincronizados</div>
          <h3 style="margin:6px 0">${spec.title}</h3><p style="color:#68798a;font-size:13px">${spec.desc}</p>
          ${canWrite?'<form id="ania-live-form" class="ania-live-form">'+spec.fields.map(f=>fieldHtml(f,tab==="classrooms"?campuses:years)).join("")+'<button type="submit">Guardar en ANIA</button></form>':'<p class="notice">Tu rol tiene acceso de consulta. Para modificar estos datos solicita permisos al administrador institucional.</p>'}
          <div style="display:flex;justify-content:space-between;margin:20px 0 8px"><strong>${spec.title} registrados</strong><span>${rows.length} registros</span></div>
          <div class="ania-live-list">${rows.length?rows.map(row=>'<article><strong>'+esc(row.name)+'</strong><small>'+spec.columns.filter(c=>c!=="name").map(c=>esc(row[c]??"")).filter(Boolean).join(" · ")+'</small></article>').join(""):'<p>Aún no hay registros para esta institución.</p>'}</div>
        </section>
        <p class="notice">Los datos mostrados provienen de Supabase. Cada operación se valida nuevamente en el servidor mediante políticas RLS y restricciones de integridad institucional.</p>`;
      host.querySelectorAll("#ania-institution-context").forEach(sel=>sel.addEventListener("change",e=>{if(!e.target.value)return;window.ANIA_CORE.context.select(e.target.value);draw();}));
      host.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{tab=b.dataset.tab;draw();}));
      const form=host.querySelector("#ania-live-form");
      if(form) form.addEventListener("submit",async e=>{
        e.preventDefault();if(busy)return;busy=true;
        const button=form.querySelector("button[type=submit]");button.disabled=true;button.textContent="Guardando…";
        try{
          const fd=new FormData(form), payload={};
          spec.fields.forEach(([key,,type])=>{const v=String(fd.get(key)||"").trim();if(v!=="")payload[key]=type==="number"?Number(v):v;});
          if(tab!=="periods")payload.institution_id=institutionId;
          if(tab==="classrooms" && payload.campus_id==="")delete payload.campus_id;
          if(tab==="years" && payload.starts_on>payload.ends_on)throw new Error("La fecha inicial debe ser anterior a la fecha final.");
          if(tab==="periods" && payload.starts_on && payload.ends_on && payload.starts_on>payload.ends_on)throw new Error("La fecha inicial debe ser anterior a la fecha final.");
          const {error}=await window.ANIA_SUPABASE.from(tabs.find(t=>t[0]===tab)[2]).insert(payload);
          if(error)throw error;
          await draw();
        }catch(err){const msg=err?.message||"No fue posible guardar. Verifica los permisos y los datos.";let note=host.querySelector(".ania-form-error");if(!note){note=document.createElement("p");note.className="notice ania-form-error";form.insertAdjacentElement("afterend",note);}note.textContent=msg;}
        finally{busy=false;}
      });
    }catch(err){host.innerHTML='<div class="notice">No se pudo cargar la estructura académica. Se bloqueó la operación para proteger los datos. '+esc(err?.message||"")+'</div>';}
  }
  window.addEventListener("ania:view",e=>{if(e.detail?.view==="estructura"){institutionId=null;draw();}});
  window.addEventListener("ania:authorization",()=>{institutionId=null;if(document.querySelector('[data-view="estructura"].active'))draw();});
})();
