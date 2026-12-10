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
    ["subjects","Asignaturas","ania_subjects"]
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
    subjects:{title:"Asignaturas",desc:"Áreas, asignaturas e intensidad horaria semanal.",fields:[["name","Nombre de la asignatura","text",true],["area_name","Área","text",false],["weekly_hours","Horas semanales","number",false]],columns:["name","area_name","weekly_hours","status"]}
  };
  async function getInstitution(){
    const client=window.ANIA_SUPABASE, ctx=window.ANIA_AUTH_CONTEXT;
    if(!client || !ctx?.user) return null;
    isPlatformAdmin=(ctx.roles||[]).includes("platform_admin");
    const {data:ms,error:me}=await client.from("ania_memberships")
      .select("id,institution_id,ania_institutions(id,display_name,legal_name)")
      .eq("user_id",ctx.user.id).eq("membership_status","active");
    if(me) throw me;
    memberships=ms||[];
    if(memberships.length){institutionId=memberships[0].institution_id;institutionName=memberships[0].ania_institutions?.display_name||memberships[0].ania_institutions?.legal_name||"Institución";}
    else if(isPlatformAdmin){
      const {data:inst,error}=await client.from("ania_institutions").select("id,display_name,legal_name").order("display_name").limit(1).maybeSingle();
      if(error) throw error;
      institutionId=inst?.id||null;institutionName=inst?.display_name||inst?.legal_name||"";
    } else {institutionId=null;institutionName="";}
    return institutionId;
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
  function fieldHtml(field, years){
    const [name,label,type,required]=field;
    if(type==="select") return '<label class="ania-field">'+esc(label)+'<select name="'+name+'" '+(required?"required":"")+'><option value="">Selecciona…</option>'+years.map(y=>'<option value="'+y.id+'">'+esc(y.name)+'</option>').join("")+'</select></label>';
    return '<label class="ania-field">'+esc(label)+'<input name="'+name+'" type="'+type+'" '+(required?"required":"")+(type==="number"?' min="0" max="100" step="1"':'')+'></label>';
  }
  async function draw(){
    const ctx=window.ANIA_AUTH_CONTEXT;
    if(!ctx?.ready){host.innerHTML='<div class="panel" style="padding:20px">Validando sesión y permisos…</div>';return;}
    if(!ctx.user){host.innerHTML='<div class="panel" style="padding:20px">Inicia sesión para consultar la estructura académica.</div>';return;}
    if(ctx.error){host.innerHTML='<div class="notice">No se pudieron verificar tus permisos. El módulo permanece bloqueado.</div>';return;}
    try{
      if(!institutionId) await getInstitution();
      if(!institutionId){host.innerHTML='<div class="panel" style="padding:20px"><h3>Institución pendiente de vinculación</h3><p>Tu cuenta no tiene una membresía activa ni hay una institución asignada al administrador de plataforma. No se mostrarán datos de ejemplo.</p></div>';return;}
      const rows=await loadRows();
      let years=[];
      if(tab==="periods"){const res=await window.ANIA_SUPABASE.from("ania_academic_years").select("id,name").eq("institution_id",institutionId);years=res.data||[];}
      const spec=config[tab], canWrite=roleCanWrite();
      host.innerHTML=`
        <div class="sectionhead" style="margin-top:25px"><h3>Estructura académica</h3><span>${esc(institutionName)}</span></div>
        <section class="panel" style="padding:20px">
          <div class="ania-tabs">${tabs.map(t=>'<button type="button" data-tab="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+t[1]+'</button>').join("")}</div>
          <div class="eyebrow">Datos institucionales · sincronizados</div>
          <h3 style="margin:6px 0">${spec.title}</h3><p style="color:#68798a;font-size:13px">${spec.desc}</p>
          ${canWrite?'<form id="ania-live-form" class="ania-live-form">'+spec.fields.map(f=>fieldHtml(f,years)).join("")+'<button type="submit">Guardar en ANIA</button></form>':'<p class="notice">Tu rol tiene acceso de consulta. Para modificar estos datos solicita permisos al administrador institucional.</p>'}
          <div style="display:flex;justify-content:space-between;margin:20px 0 8px"><strong>${spec.title} registrados</strong><span>${rows.length} registros</span></div>
          <div class="ania-live-list">${rows.length?rows.map(row=>'<article><strong>'+esc(row.name)+'</strong><small>'+spec.columns.filter(c=>c!=="name").map(c=>esc(row[c]??"")).filter(Boolean).join(" · ")+'</small></article>').join(""):'<p>Aún no hay registros para esta institución.</p>'}</div>
        </section>
        <p class="notice">Los datos mostrados provienen de Supabase. Cada operación se valida nuevamente en el servidor mediante políticas RLS y restricciones de integridad institucional.</p>`;
      host.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{tab=b.dataset.tab;draw();}));
      const form=host.querySelector("#ania-live-form");
      if(form) form.addEventListener("submit",async e=>{
        e.preventDefault();if(busy)return;busy=true;
        const button=form.querySelector("button[type=submit]");button.disabled=true;button.textContent="Guardando…";
        try{
          const fd=new FormData(form), payload={};
          spec.fields.forEach(([key,,type])=>{const v=String(fd.get(key)||"").trim();if(v!=="")payload[key]=type==="number"?Number(v):v;});
          if(tab!=="periods")payload.institution_id=institutionId;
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
