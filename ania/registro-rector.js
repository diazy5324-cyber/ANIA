/* ANIA · registro territorial de rector y aprobación global. */
(() => {
  const host = document.querySelector(".content");
  if (!host) return;
  const panel = document.createElement("section");
  panel.id = "ania-rector-registration";
  panel.className = "panel";
  panel.hidden = true;
  panel.style.cssText = "padding:22px;margin:18px 0;border-radius:18px";
  panel.innerHTML = `
    <div class="sectionhead" style="margin:0 0 8px"><div><div class="eyebrow">Vinculación institucional</div><h3>Registro de rector</h3></div><span id="ania-rector-state">Requiere sesión</span></div>
    <p style="margin:0 0 16px;color:#68798a;font-size:13px">Selecciona la ubicación y la institución educativa del catálogo nacional. La solicitud será revisada por la administración general de ANIA; no activa permisos hasta ser aprobada.</p>
    <form id="ania-rector-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;align-items:end">
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Nombre completo
        <input name="applicant_name" maxlength="160" required autocomplete="name" placeholder="Nombre del rector o rectora">
      </label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Teléfono de contacto
        <input name="applicant_phone" maxlength="40" autocomplete="tel" placeholder="Teléfono">
      </label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Departamento
        <select id="ania-rector-department" required><option value="">Cargando departamentos…</option></select>
      </label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Municipio
        <select id="ania-rector-municipality" required disabled><option value="">Selecciona primero un departamento</option></select>
      </label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Buscar institución
        <input id="ania-rector-search" type="search" maxlength="100" placeholder="Escribe parte del nombre" disabled>
      </label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Institución educativa
        <select id="ania-rector-school" required disabled><option value="">Selecciona primero un municipio</option></select>
      </label>
      <button id="ania-rector-submit" type="submit" style="padding:12px 16px;border:0;border-radius:10px;background:#153a5b;color:white;font-weight:700">Enviar solicitud de rectoría</button>
    </form>
    <p id="ania-rector-message" role="status" aria-live="polite" style="margin:13px 0 0;font-size:12px;color:#53697b"></p>
    <div id="ania-rector-my-request" style="margin-top:12px"></div>
  `;
  const adminPanel = document.createElement("section");
  adminPanel.id = "ania-rector-requests-admin";
  adminPanel.className = "panel";
  adminPanel.hidden = true;
  adminPanel.style.cssText = "padding:22px;margin:18px 0;border-radius:18px";
  adminPanel.innerHTML = `
    <div class="sectionhead" style="margin:0 0 8px"><div><div class="eyebrow">Control territorial · Colombia</div><h3>Registro territorial de rectoría</h3></div><span>Consulta del catálogo oficial</span></div>
    <p style="margin:0 0 15px;color:#68798a;font-size:13px">Consulta instituciones educativas por departamento, municipio y nombre. ANIA contrasta cada código DANE con su directorio y las solicitudes recibidas. Este espacio es de supervisión: no crea instituciones ni concede roles.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;align-items:end">
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Departamento<select id="ania-admin-department"><option value="">Cargando departamentos…</option></select></label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Municipio<select id="ania-admin-municipality" disabled><option value="">Selecciona departamento</option></select></label>
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Buscar institución<input id="ania-admin-school-search" type="search" placeholder="Nombre o código DANE" disabled></label>
    </div>
    <div id="ania-admin-territory-summary" class="dashboard-stats" style="margin:16px 0"></div>
    <div class="sectionhead"><h3>Instituciones del territorio</h3><span id="ania-admin-territory-count"></span></div>
    <div id="ania-admin-territory-list" style="display:grid;gap:9px"><p class="notice">Selecciona un departamento y municipio para consultar el catálogo.</p></div>
    <p id="ania-rector-admin-message" role="status" aria-live="polite" style="font-size:12px;color:#68798a;margin-top:12px"></p>
  `;
  host.append(panel, adminPanel);

  const $ = (selector, root=panel) => root.querySelector(selector);
  const form = $("#ania-rector-form"), department = $("#ania-rector-department");
  const municipality = $("#ania-rector-municipality"), school = $("#ania-rector-school");
  const search = $("#ania-rector-search"), message = $("#ania-rector-message");
  const submit = $("#ania-rector-submit"), myRequest = $("#ania-rector-my-request");
  const adminMessage = $("#ania-rector-admin-message");
  const adminDepartment=$("#ania-admin-department",adminPanel),adminMunicipality=$("#ania-admin-municipality",adminPanel),adminSearch=$("#ania-admin-school-search",adminPanel);
  const adminTerritoryList=$("#ania-admin-territory-list",adminPanel),adminTerritorySummary=$("#ania-admin-territory-summary",adminPanel),adminTerritoryCount=$("#ania-admin-territory-count",adminPanel);
  let adminSchools=[],adminInstitutions=[],adminRequests=[];
  const api = "https://www.datos.gov.co/resource/cfw5-qzt5.json";
  const year = "2025";
  let departments = [], municipalities = [], schools = [], visible = false, adminVisible = false, loading = false;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const say = (target, text, bad=false) => { target.textContent=text; target.style.color=bad?"#a33b35":"#53697b"; };
  const client = () => window.ANIA_SUPABASE || null;
  const auth = () => window.ANIA_AUTH_CONTEXT || {};
  async function catalog(params) {
    const url = new URL(api);
    Object.entries(params).forEach(([k,v]) => url.searchParams.set(k,v));
    const response = await fetch(url.toString(), {headers:{Accept:"application/json"}});
    if (!response.ok) throw new Error("El catálogo nacional no respondió ("+response.status+").");
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("El catálogo nacional devolvió un formato inesperado.");
    return rows;
  }
  async function loadDepartments() {
    department.disabled=true;
    department.innerHTML='<option value="">Consultando catálogo nacional…</option>';
    const rows=await catalog({
      "$select":"cod_dane_departamento,departamento",
      "$where":"a_o="+year,
      "$group":"cod_dane_departamento,departamento",
      "$order":"departamento",
      "$limit":"100"
    });
    departments=rows.filter(x=>x.cod_dane_departamento&&x.departamento);
    department.innerHTML='<option value="">Selecciona un departamento</option>'+departments.map(x=>'<option value="'+esc(x.cod_dane_departamento)+'">'+esc(x.departamento)+'</option>').join("");
    department.disabled=false;
  }
  function resetMunicipality() {
    municipality.disabled=true;municipality.innerHTML='<option value="">Selecciona primero un departamento</option>';
    school.disabled=true;school.innerHTML='<option value="">Selecciona primero un municipio</option>';
    search.disabled=true;search.value="";municipalities=[];schools=[];
  }
  async function loadMunicipalities(code) {
    resetMunicipality();
    municipality.innerHTML='<option value="">Cargando municipios…</option>';
    const rows=await catalog({
      "$select":"cod_dane_municipio,municipio",
      "$where":"a_o="+year+" AND cod_dane_departamento="+Number(code),
      "$group":"cod_dane_municipio,municipio",
      "$order":"municipio",
      "$limit":"2000"
    });
    municipalities=rows.filter(x=>x.cod_dane_municipio&&x.municipio);
    municipality.innerHTML='<option value="">Selecciona un municipio</option>'+municipalities.map(x=>'<option value="'+esc(x.cod_dane_municipio)+'">'+esc(x.municipio)+'</option>').join("");
    municipality.disabled=false;
  }
  async function loadSchools(depCode,munCode) {
    school.disabled=true;search.disabled=true;school.innerHTML='<option value="">Cargando instituciones…</option>';schools=[];
    const rows=await catalog({
      "$select":"codigo_dane,nombre_establecimiento",
      "$where":"a_o="+year+" AND cod_dane_departamento="+Number(depCode)+" AND cod_dane_municipio="+Number(munCode),
      "$group":"codigo_dane,nombre_establecimiento",
      "$order":"nombre_establecimiento",
      "$limit":"5000"
    });
    schools=rows.filter(x=>x.codigo_dane&&x.nombre_establecimiento);
    renderSchools();search.disabled=false;
  }
  function renderSchools() {
    const term=search.value.trim().toLocaleLowerCase("es");
    const filtered=schools.filter(x=>!term||x.nombre_establecimiento.toLocaleLowerCase("es").includes(term));
    school.innerHTML='<option value="">Selecciona tu institución ('+filtered.length+')</option>'+filtered.map(x=>'<option value="'+esc(x.codigo_dane)+'">'+esc(x.nombre_establecimiento)+' · '+esc(x.codigo_dane)+'</option>').join("");
    school.disabled=filtered.length===0;
    if(!filtered.length)school.innerHTML='<option value="">No hay coincidencias; revisa la búsqueda</option>';
  }
  async function loadMyRequest() {
    const c=client(),u=auth().user;if(!c||!u)return;
    const {data,error}=await c.from("ania_institution_requests").select("status,institution_name,department_name,municipality_name,created_at,review_note").eq("user_id",u.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
    if(error){myRequest.textContent="No fue posible consultar el estado de tu solicitud.";return;}
    if(data)myRequest.innerHTML='<div class="notice">Tu solicitud más reciente: <strong>'+esc(data.institution_name)+'</strong> · '+esc(data.municipality_name)+', '+esc(data.department_name)+' · Estado: <strong>'+esc(data.status)+'</strong>'+(data.review_note?' · '+esc(data.review_note):'')+'</div>';
  }
  async function loadAdminRequests() {
    const c=client(),a=auth();
    if(!a.ready||!a.user||(a.globalRoles||[]).indexOf("platform_admin")<0){adminList.innerHTML='<div class="notice">Esta bandeja está reservada al administrador general de ANIA.</div>';return;}
    say(adminMessage,"Consultando solicitudes de todos los perfiles…");
    const [rectors, roles] = await Promise.all([
      c.from("ania_institution_requests").select("id,applicant_name,applicant_phone,applicant_email,institution_name,institution_code,department_name,municipality_name,created_at").eq("status","pending").order("created_at",{ascending:true}).limit(100),
      c.from("ania_role_requests").select("id,requested_role,applicant_name,applicant_phone,applicant_email,institution_name,institution_code,institution_id,teacher_details,created_at").eq("status","pending").order("created_at",{ascending:true}).limit(100)
    ]);
    if(rectors.error||roles.error){say(adminMessage,(rectors.error||roles.error).message,true);return;}
    const roleNames={academic_coordinator:"Coordinador académico",teacher:"Docente",administrative_staff:"Secretaría",student:"Estudiante"};
    const rectorCards=(rectors.data||[]).map(r=>'<article style="padding:15px;border:1px solid #e1e9ef;border-radius:12px;background:#fbfdff"><strong>Rector · '+esc(r.institution_name)+'</strong><p style="margin:5px 0;color:#68798a;font-size:12px">'+esc(r.applicant_name)+' · '+esc(r.applicant_email)+' · '+esc(r.applicant_phone||"Sin teléfono")+'</p><p style="margin:0;color:#68798a;font-size:12px">'+esc(r.municipality_name)+', '+esc(r.department_name)+' · Código DANE: '+esc(r.institution_code||"No disponible")+'</p><button type="button" data-approve-rector="'+esc(r.id)+'" style="margin-top:10px;padding:10px 14px;border:0;border-radius:9px;background:#17643b;color:white;font-weight:700">Aprobar institución y asignar rector</button></article>');
    const roleCards=(roles.data||[]).map(r=>{const d=r.teacher_details||{};const details=r.requested_role==="teacher"?'<p style="margin:7px 0 0;color:#53697b;font-size:12px"><strong>Grados:</strong> '+esc((d.grades||[]).join(", ")||"Sin seleccionar")+'<br><strong>Grupos académicos:</strong> '+esc((d.groups||[]).join(", ")||"Sin seleccionar")+'<br><strong>Salones físicos:</strong> '+esc((d.classrooms||[]).join(", ")||"Sin seleccionar")+'<br><strong>Asignaturas:</strong> '+esc((d.subjects||[]).map(x=>typeof x==="string"?x:[x.area,x.name].filter(Boolean).join(" · ")).join(", ")||"Sin seleccionar")+'</p>':'';return '<article style="padding:15px;border:1px solid #e1e9ef;border-radius:12px;background:#fbfdff"><strong>'+esc(roleNames[r.requested_role]||r.requested_role)+' · '+esc(r.institution_name)+'</strong><p style="margin:5px 0;color:#68798a;font-size:12px">'+esc(r.applicant_name)+' · '+esc(r.applicant_email)+' · '+esc(r.applicant_phone||"Sin teléfono")+'</p><p style="margin:0;color:#68798a;font-size:12px">Código de institución: '+esc(r.institution_code||"No disponible")+'</p>'+details+'<button type="button" data-approve-role="'+esc(r.id)+'" style="margin-top:10px;padding:10px 14px;border:0;border-radius:9px;background:#17643b;color:white;font-weight:700">Aprobar y asignar '+esc(roleNames[r.requested_role]||"rol")+'</button></article>';});
    adminList.innerHTML='<h4 style="margin:8px 0">Solicitudes de rectoría</h4>'+ (rectorCards.join("")||'<div class="notice">No hay solicitudes de rectoría pendientes.</div>') + '<h4 style="margin:18px 0 8px">Solicitudes de otros roles</h4>'+(roleCards.join("")||'<div class="notice">No hay solicitudes de otros roles pendientes.</div>');
    const total=(rectors.data||[]).length+(roles.data||[]).length;
    say(adminMessage,total+" solicitudes pendientes.");
    adminList.querySelectorAll("[data-approve-rector]").forEach(button=>button.addEventListener("click",async()=>{
      if(!confirm("¿Aprobar esta institución y asignar el rol de rector a esta cuenta?"))return;
      button.disabled=true;say(adminMessage,"Aprobando solicitud de rectoría…");
      const {error:approvalError}=await c.rpc("approve_ania_institution_request",{p_request_id:button.dataset.approveRector});
      if(approvalError){say(adminMessage,approvalError.message,true);button.disabled=false;return;}
      say(adminMessage,"Solicitud de rectoría aprobada.");await loadAdminRequests();window.dispatchEvent(new CustomEvent("ania:authorization"));
    }));
    adminList.querySelectorAll("[data-approve-role]").forEach(button=>button.addEventListener("click",async()=>{
      if(!confirm("¿Aprobar este perfil y asignarlo a la institución indicada?"))return;
      button.disabled=true;say(adminMessage,"Validando institución y asignando el rol solicitado…");
      const {error:approvalError}=await c.rpc("approve_ania_role_request",{p_request_id:button.dataset.approveRole});
      if(approvalError){say(adminMessage,approvalError.message,true);button.disabled=false;return;}
      say(adminMessage,"Perfil aprobado y vinculado a la institución.");await loadAdminRequests();window.dispatchEvent(new CustomEvent("ania:authorization"));
    }));
  }
  department.addEventListener("change",async()=>{
    try{await loadMunicipalities(department.value);}catch(e){say(message,e.message,true);resetMunicipality();}
  });
  municipality.addEventListener("change",async()=>{
    try{await loadSchools(department.value,municipality.value);}catch(e){say(message,e.message,true);school.disabled=true;search.disabled=true;say(message,e.message,true);}
  });
  search.addEventListener("input",renderSchools);
  form.addEventListener("submit",async e=>{
    e.preventDefault();const a=auth(),c=client();
    if(!a.user){say(message,"Primero inicia sesión o crea tu cuenta ANIA y confirma el correo.",true);return;}
    if(!c){say(message,"La conexión institucional no está disponible.",true);return;}
    const values=new FormData(form),dep=departments.find(x=>String(x.cod_dane_departamento)===department.value),mun=municipalities.find(x=>String(x.cod_dane_municipio)===municipality.value),inst=schools.find(x=>String(x.codigo_dane)===school.value);
    if(!dep||!mun||!inst){say(message,"Selecciona departamento, municipio e institución del catálogo oficial.",true);return;}
    submit.disabled=true;say(message,"Enviando solicitud para revisión…");
    const {error}=await c.from("ania_institution_requests").insert({
      user_id:a.user.id,applicant_name:String(values.get("applicant_name")||"").trim(),
      applicant_phone:String(values.get("applicant_phone")||"").trim()||null,applicant_email:a.user.email,
      institution_name:inst.nombre_establecimiento,institution_code:String(inst.codigo_dane),
      department_code:String(dep.cod_dane_departamento),department_name:dep.departamento,
      municipality_code:String(mun.cod_dane_municipio),municipality_name:mun.municipio,status:"pending"
    });
    if(error){say(message,/duplicate|unique/i.test(error.message)?"Ya tienes una solicitud pendiente de revisión.":error.message,true);}
    else{say(message,"Solicitud enviada correctamente. La administración general revisará la institución y tu identidad antes de activar el rol de rector.");form.reset();resetMunicipality();await loadMyRequest();}
    submit.disabled=false;
  });
  async function loadAdminTerritoryDepartments(){
    adminDepartment.disabled=true;adminDepartment.innerHTML='<option value="">Consultando catálogo…</option>';
    const rows=await catalog({"$select":"cod_dane_departamento,departamento","$where":"a_o="+year,"$group":"cod_dane_departamento,departamento","$order":"departamento","$limit":"100"});
    const list=rows.filter(x=>x.cod_dane_departamento&&x.departamento);
    adminDepartment.innerHTML='<option value="">Selecciona un departamento</option>'+list.map(x=>'<option value="'+esc(x.cod_dane_departamento)+'">'+esc(x.departamento)+'</option>').join("");adminDepartment.disabled=false;
  }
  async function loadAdminTerritoryMunicipalities(code){
    adminMunicipality.disabled=true;adminMunicipality.innerHTML='<option value="">Cargando municipios…</option>';adminSearch.disabled=true;adminSearch.value="";adminSchools=[];
    const rows=await catalog({"$select":"cod_dane_municipio,municipio","$where":"a_o="+year+" AND cod_dane_departamento="+Number(code),"$group":"cod_dane_municipio,municipio","$order":"municipio","$limit":"2000"});
    const list=rows.filter(x=>x.cod_dane_municipio&&x.municipio);
    adminMunicipality.innerHTML='<option value="">Selecciona un municipio</option>'+list.map(x=>'<option value="'+esc(x.cod_dane_municipio)+'">'+esc(x.municipio)+'</option>').join("");adminMunicipality.disabled=false;
  }
  async function loadAdminTerritorySchools(){
    const dep=adminDepartment.value,mun=adminMunicipality.value;if(!dep||!mun)return;
    adminTerritoryList.innerHTML='<p class="notice">Consultando establecimientos del municipio…</p>';
    const rows=await catalog({"$select":"codigo_dane,nombre_establecimiento","$where":"a_o="+year+" AND cod_dane_departamento="+Number(dep)+" AND cod_dane_municipio="+Number(mun),"$group":"codigo_dane,nombre_establecimiento","$order":"nombre_establecimiento","$limit":"5000"});
    adminSchools=rows.filter(x=>x.codigo_dane&&x.nombre_establecimiento);
    const db=client();if(!db)throw new Error("No hay conexión con Supabase.");
    const [ins,req]=await Promise.all([db.from("ania_institutions").select("institution_code,display_name,status").limit(1000),db.from("ania_institution_requests").select("institution_code,institution_name,status,applicant_name").limit(2000)]);
    if(ins.error)throw ins.error;if(req.error)throw req.error;adminInstitutions=ins.data||[];adminRequests=req.data||[];
    adminSearch.disabled=false;renderAdminTerritorySchools();
  }
  function renderAdminTerritorySchools(){
    const term=adminSearch.value.trim().toLocaleLowerCase("es"),rows=adminSchools.filter(x=>!term||x.nombre_establecimiento.toLocaleLowerCase("es").includes(term)||String(x.codigo_dane).includes(term));
    const registered=new Map(adminInstitutions.map(x=>[String(x.institution_code),x])),pending=new Map(adminRequests.filter(x=>x.status==="pending").map(x=>[String(x.institution_code),x]));
    const active=rows.filter(x=>registered.get(String(x.codigo_dane))?.status==="active").length,linked=rows.filter(x=>registered.has(String(x.codigo_dane))).length,waiting=rows.filter(x=>pending.has(String(x.codigo_dane))).length;
    adminTerritorySummary.innerHTML=[["En catálogo",rows.length],["Registradas en ANIA",linked],["Activas en ANIA",active],["Solicitudes pendientes",waiting]].map(([label,n])=>'<article class="stat" style="padding:13px"><div class="stathead">'+label+'</div><strong style="font-size:24px;display:block;margin-top:6px">'+n+'</strong></article>').join("");
    adminTerritoryCount.textContent=rows.length+" resultados";
    adminTerritoryList.innerHTML=rows.length?rows.slice(0,100).map(x=>{const key=String(x.codigo_dane),inst=registered.get(key),req=pending.get(key),state=inst?(inst.status==="active"?"Activa en ANIA":"Registrada · "+inst.status):req?"Solicitud pendiente":"Sin vinculación en ANIA",color=inst?.status==="active"?"#17643b":req?"#8a6513":"#68798a";return '<article style="padding:12px 14px;border:1px solid #e1e9ef;border-radius:11px;background:#fff;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><strong>'+esc(x.nombre_establecimiento)+'</strong><div style="font-size:12px;color:#68798a;margin-top:4px">Código DANE: '+esc(key)+(inst?.display_name?" · ANIA: "+esc(inst.display_name):"")+(req?.applicant_name?" · Solicitante: "+esc(req.applicant_name):"")+'</div></div><span style="font-size:11px;font-weight:700;color:'+color+'">'+esc(state)+'</span></article>';}).join("")+(rows.length>100?'<p class="notice">Se muestran los primeros 100 resultados. Usa el buscador para precisar.</p>':""):'<p class="notice">No se encontraron instituciones con ese criterio.</p>';
  }
  adminDepartment.addEventListener("change",async()=>{try{await loadAdminTerritoryMunicipalities(adminDepartment.value);}catch(e){say(adminMessage,e.message,true);}});
  adminMunicipality.addEventListener("change",async()=>{try{await loadAdminTerritorySchools();}catch(e){say(adminMessage,e.message,true);}});
  adminSearch.addEventListener("input",renderAdminTerritorySchools);
  window.addEventListener("ania:view",async e=>{
    visible=e.detail?.view==="registro-rector";adminVisible=visible&&auth().ready&&auth().user&&(auth().globalRoles||[]).includes("platform_admin");
    panel.hidden=!visible||adminVisible;adminPanel.hidden=!adminVisible;
    if(visible&&!adminVisible){const a=auth();$("#ania-rector-state").textContent=a.user?"Cuenta autenticada":"Requiere sesión";if(a.user){$("#ania-rector-form").querySelector('[name="applicant_name"]').value=$("#ania-rector-form").querySelector('[name="applicant_name"]').value||a.user.user_metadata?.full_name||"";}try{if(!departments.length)await loadDepartments();await loadMyRequest();}catch(err){say(message,err.message+" Puedes volver a abrir este módulo para reintentar.",true);}}
    if(adminVisible){try{if(adminDepartment.options.length<=1)await loadAdminTerritoryDepartments();say(adminMessage,"Catálogo territorial listo para consulta.");}catch(err){say(adminMessage,err.message,true);}}
  });
  window.addEventListener("ania:authorization",()=>{if(visible&&!adminVisible)loadMyRequest();if(adminVisible)loadAdminTerritoryDepartments().catch(e=>say(adminMessage,e.message,true));});
})();