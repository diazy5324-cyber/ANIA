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
    <div class="panel" style="padding:14px;margin:14px 0;background:#f8fbfd">
      <label style="display:grid;gap:6px;font-size:12px;color:#53697b">Seleccionar colegio
        <select id="ania-admin-school-select" disabled><option value="">Selecciona primero un municipio</option></select>
      </label>
      <div style="margin-top:10px;padding:12px;border-radius:9px;background:#fff;border:1px solid #dce6ed">
        <span style="font-size:11px;color:#68798a">Código DANE del establecimiento</span>
        <strong id="ania-admin-school-dane" style="display:block;font-size:18px;color:#173b56;margin-top:4px">Se mostrará al seleccionar el colegio</strong>
      </div>
    </div>
    <div class="sectionhead"><h3>Instituciones del territorio</h3><span id="ania-admin-territory-count"></span></div>
    <div id="ania-admin-territory-list" style="display:grid;gap:9px"><p class="notice">Selecciona un departamento y municipio para consultar el catálogo.</p></div>
    <details style="margin-top:18px;border:1px solid #dce6ed;border-radius:12px;padding:14px;background:#fff">
      <summary style="font-weight:700;color:#173b56;cursor:pointer">＋ Agregar colegio no encontrado</summary>
      <p style="font-size:12px;color:#68798a">Registra un colegio nuevo o ausente del directorio. El código DANE es opcional: si aún no ha sido asignado, ANIA lo dejará pendiente de verificación.</p>
      <style>
        #ania-admin-add-school{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 18px;width:100%;align-items:end;box-sizing:border-box}
        #ania-admin-add-school label{display:flex;flex-direction:column;gap:7px;min-width:0;width:100%;box-sizing:border-box;font-size:12px;color:#53697b}
        #ania-admin-add-school input,#ania-admin-add-school select{display:block;width:100%;min-width:0;max-width:100%;height:42px;padding:9px 11px;border:1px solid #cbd8e2;border-radius:8px;background:#fff;box-sizing:border-box;font:inherit;color:#243b4d}
        #ania-admin-add-school input:focus,#ania-admin-add-school select:focus{outline:2px solid #8bb9dc;outline-offset:1px}
        #ania-admin-add-school button{grid-column:1/-1;justify-self:start;min-width:180px;border:0;border-radius:9px;background:#153a5b;color:white;padding:12px 18px;font-weight:700;cursor:pointer}
        @media(max-width:620px){#ania-admin-add-school{grid-template-columns:minmax(0,1fr);gap:13px}#ania-admin-add-school button{grid-column:1}}
      </style>
      <form id="ania-admin-add-school">
        <label>Departamento<select name="department_code" id="ania-admin-add-department" required><option value="">Selecciona departamento</option></select></label>
        <label>Municipio<select name="municipality_code" id="ania-admin-add-municipality" required disabled><option value="">Selecciona primero departamento</option></select></label>
        <label>Colegio del catálogo<select id="ania-admin-add-school-select" disabled><option value="">Selecciona primero municipio</option></select></label>
        <label>Nombre del colegio<input name="institution_name" id="ania-admin-add-school-name" maxlength="180" required placeholder="Selecciona uno o escribe el nuevo colegio"></label>
        <label>Código DANE<input name="dane_code" id="ania-admin-add-school-dane" maxlength="20" inputmode="numeric" placeholder="Se completa al elegir del catálogo"></label>
        <button type="submit">Guardar colegio</button>
      </form>
    </details>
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
  const adminSchoolSelect=$("#ania-admin-school-select",adminPanel),adminSchoolDane=$("#ania-admin-school-dane",adminPanel),adminAddSchool=$("#ania-admin-add-school",adminPanel);
  const addDepartment=$("#ania-admin-add-department",adminPanel),addMunicipality=$("#ania-admin-add-municipality",adminPanel),addSchoolSelect=$("#ania-admin-add-school-select",adminPanel),addSchoolName=$("#ania-admin-add-school-name",adminPanel),addSchoolDane=$("#ania-admin-add-school-dane",adminPanel);
  let adminSchools=[],adminVisibleSchools=[],adminInstitutions=[],adminRequests=[],adminCustomSchools=[];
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
    schools=rows.filter(x=>x.codigo_dane&&x.nombre_establecimiento).map(x=>({...x,customId:null}));
    const db=client();
    if(db){
      const {data,error}=await db.from("ania_territorial_schools").select("id,institution_name,dane_code,status").eq("department_code",String(depCode)).eq("municipality_code",String(munCode)).limit(1000);
      if(error)throw error;
      (data||[]).forEach(x=>{if(!x.dane_code||!schools.some(s=>String(s.codigo_dane)===String(x.dane_code)))schools.push({codigo_dane:x.dane_code||null,nombre_establecimiento:x.institution_name,customId:x.id,customStatus:x.status});});
    }
    renderSchools();search.disabled=false;
  }
  function renderSchools() {
    const term=search.value.trim().toLocaleLowerCase("es");
    const filtered=schools.filter(x=>!term||x.nombre_establecimiento.toLocaleLowerCase("es").includes(term)||String(x.codigo_dane||"").includes(term));
    school.innerHTML='<option value="">Selecciona tu institución ('+filtered.length+')</option>'+filtered.map(x=>'<option value="'+esc(x.customId?"custom:"+x.customId:x.codigo_dane)+'">'+esc(x.nombre_establecimiento)+(x.codigo_dane?' · DANE '+esc(x.codigo_dane):' · Pendiente de código DANE')+'</option>').join("");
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
    const values=new FormData(form),dep=departments.find(x=>String(x.cod_dane_departamento)===department.value),mun=municipalities.find(x=>String(x.cod_dane_municipio)===municipality.value),inst=schools.find(x=>(x.customId?"custom:"+x.customId:String(x.codigo_dane))===school.value);
    if(!dep||!mun||!inst){say(message,"Selecciona departamento, municipio e institución del catálogo.",true);return;}
    submit.disabled=true;say(message,"Enviando solicitud para revisión…");
    const {error}=await c.from("ania_institution_requests").insert({
      user_id:a.user.id,applicant_name:String(values.get("applicant_name")||"").trim(),
      applicant_phone:String(values.get("applicant_phone")||"").trim()||null,applicant_email:a.user.email,
      institution_name:inst.nombre_establecimiento,institution_code:inst.codigo_dane?String(inst.codigo_dane):null,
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
    const departmentOptions='<option value="">Selecciona un departamento</option>'+list.map(x=>'<option value="'+esc(x.cod_dane_departamento)+'">'+esc(x.departamento)+'</option>').join("");
    adminDepartment.innerHTML=departmentOptions;adminDepartment.disabled=false;addDepartment.innerHTML=departmentOptions;addDepartment.disabled=false;
  }
  async function loadAdminTerritoryMunicipalities(code){
    adminMunicipality.disabled=true;adminMunicipality.innerHTML='<option value="">Cargando municipios…</option>';adminSearch.disabled=true;adminSearch.value="";adminSchools=[];adminVisibleSchools=[];adminSchoolSelect.disabled=true;adminSchoolSelect.innerHTML='<option value="">Selecciona primero un municipio</option>';adminSchoolDane.textContent="Se mostrará al seleccionar el colegio";
    const rows=await catalog({"$select":"cod_dane_municipio,municipio","$where":"a_o="+year+" AND cod_dane_departamento="+Number(code),"$group":"cod_dane_municipio,municipio","$order":"municipio","$limit":"2000"});
    const list=rows.filter(x=>x.cod_dane_municipio&&x.municipio);
    adminMunicipality.innerHTML='<option value="">Selecciona un municipio</option>'+list.map(x=>'<option value="'+esc(x.cod_dane_municipio)+'">'+esc(x.municipio)+'</option>').join("");adminMunicipality.disabled=false;
  }
  async function loadAdminTerritorySchools(){
    const dep=adminDepartment.value,mun=adminMunicipality.value;if(!dep||!mun)return;
    adminTerritoryList.innerHTML='<p class="notice">Consultando establecimientos del municipio…</p>';
    const rows=await catalog({"$select":"codigo_dane,nombre_establecimiento","$where":"a_o="+year+" AND cod_dane_departamento="+Number(dep)+" AND cod_dane_municipio="+Number(mun),"$group":"codigo_dane,nombre_establecimiento","$order":"nombre_establecimiento","$limit":"5000"});
    const db=client();if(!db)throw new Error("No hay conexión con Supabase.");
    const [ins,req,custom]=await Promise.all([
      db.from("ania_institutions").select("institution_code,display_name,status").limit(1000),
      db.from("ania_institution_requests").select("institution_code,institution_name,status,applicant_name").limit(2000),
      db.from("ania_territorial_schools").select("id,department_code,municipality_code,institution_name,dane_code,status").eq("department_code",String(dep)).eq("municipality_code",String(mun)).limit(1000)
    ]);
    if(ins.error)throw ins.error;if(req.error)throw req.error;if(custom.error)throw custom.error;
    adminSchools=rows.filter(x=>x.codigo_dane&&x.nombre_establecimiento).map(x=>({name:x.nombre_establecimiento,code:String(x.codigo_dane),source:"official"}));
    adminCustomSchools=custom.data||[];
    const seen=new Set(adminSchools.map(x=>x.code));
    adminCustomSchools.forEach(x=>{if(!x.dane_code||!seen.has(String(x.dane_code))){adminSchools.push({name:x.institution_name,code:x.dane_code?String(x.dane_code):"",source:"custom",status:x.status,id:x.id});if(x.dane_code)seen.add(String(x.dane_code));}});
    adminInstitutions=ins.data||[];adminRequests=req.data||[];
    adminSearch.disabled=false;adminSchoolSelect.disabled=false;renderAdminTerritorySchools();
  }
  function renderAdminTerritorySchools(){
    const term=adminSearch.value.trim().toLocaleLowerCase("es"),rows=adminSchools.filter(x=>!term||x.name.toLocaleLowerCase("es").includes(term)||String(x.code).includes(term));
    const registered=new Map(adminInstitutions.map(x=>[String(x.institution_code),x])),pending=new Map(adminRequests.filter(x=>x.status==="pending").map(x=>[String(x.institution_code),x]));
    const active=rows.filter(x=>x.code&&registered.get(x.code)?.status==="active").length,linked=rows.filter(x=>x.code&&registered.has(x.code)).length,waiting=rows.filter(x=>x.code&&pending.has(x.code)).length;
    adminTerritorySummary.innerHTML=[["En catálogo",rows.length],["Registradas en ANIA",linked],["Activas en ANIA",active],["Solicitudes pendientes",waiting]].map(([label,n])=>'<article class="stat" style="padding:13px"><div class="stathead">'+label+'</div><strong style="font-size:24px;display:block;margin-top:6px">'+n+'</strong></article>').join("");
    adminVisibleSchools=rows;adminTerritoryCount.textContent=rows.length+" resultados";
    adminSchoolSelect.innerHTML='<option value="">Selecciona un colegio</option>'+rows.map((x,i)=>'<option value="'+i+'">'+esc(x.name)+(x.code?' · DANE '+esc(x.code):' · Código pendiente')+'</option>').join("");
    adminSchoolDane.textContent="Se mostrará al seleccionar el colegio";
    const selected=adminSchools.find(x=>x.code===adminSchoolSelect.dataset.selectedCode);if(selected)adminSchoolDane.textContent=selected.code||"Pendiente de asignación/verificación";
    adminTerritoryList.innerHTML=rows.length?rows.slice(0,100).map(x=>{const key=x.code,inst=key?registered.get(key):null,req=key?pending.get(key):null,state=x.source==="custom"?(x.status==="verified"?"Agregado · verificado":"Agregado · pendiente de verificación"):inst?(inst.status==="active"?"Activa en ANIA":"Registrada · "+inst.status):req?"Solicitud pendiente":"Sin vinculación en ANIA",color=inst?.status==="active"?"#17643b":req?"#8a6513":"#68798a";return '<article style="padding:12px 14px;border:1px solid #e1e9ef;border-radius:11px;background:#fff;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><strong>'+esc(x.name)+'</strong><div style="font-size:12px;color:#68798a;margin-top:4px">Código DANE: '+esc(key||"Pendiente de asignación")+'</div></div><span style="font-size:11px;font-weight:700;color:'+color+'">'+esc(state)+'</span></article>';}).join("")+(rows.length>100?'<p class="notice">Se muestran los primeros 100 resultados. Usa el buscador para precisar.</p>':""):'<p class="notice">No se encontraron instituciones con ese criterio.</p>';
  }
  async function loadAddMunicipalities(code){
    addMunicipality.disabled=true;addMunicipality.innerHTML='<option value="">Cargando municipios…</option>';addSchoolSelect.disabled=true;addSchoolSelect.innerHTML='<option value="">Selecciona primero municipio</option>';
    const rows=await catalog({"$select":"cod_dane_municipio,municipio","$where":"a_o="+year+" AND cod_dane_departamento="+Number(code),"$group":"cod_dane_municipio,municipio","$order":"municipio","$limit":"2000"});
    const list=rows.filter(x=>x.cod_dane_municipio&&x.municipio);
    addMunicipality.innerHTML='<option value="">Selecciona municipio</option>'+list.map(x=>'<option value="'+esc(x.cod_dane_municipio)+'">'+esc(x.municipio)+'</option>').join("");addMunicipality.disabled=false;
  }
  async function loadAddSchools(dep,mun){
    addSchoolSelect.disabled=true;addSchoolSelect.innerHTML='<option value="">Consultando colegios…</option>';addSchoolName.value="";addSchoolDane.value="";
    const rows=await catalog({"$select":"codigo_dane,nombre_establecimiento","$where":"a_o="+year+" AND cod_dane_departamento="+Number(dep)+" AND cod_dane_municipio="+Number(mun),"$group":"codigo_dane,nombre_establecimiento","$order":"nombre_establecimiento","$limit":"5000"});
    const list=rows.filter(x=>x.codigo_dane&&x.nombre_establecimiento);
    addSchoolSelect.innerHTML='<option value="">No aparece / escribir nuevo colegio</option>'+list.map((x,i)=>'<option value="'+i+'">'+esc(x.nombre_establecimiento)+'</option>').join("");addSchoolSelect._schools=list;addSchoolSelect.disabled=false;
  }
  addDepartment.innerHTML='<option value="">Selecciona departamento</option>'+Array.from(adminDepartment.options).filter(x=>x.value).map(x=>'<option value="'+esc(x.value)+'">'+esc(x.textContent)+'</option>').join("");
  addDepartment.addEventListener("change",async()=>{try{if(!addDepartment.value)return;await loadAddMunicipalities(addDepartment.value);}catch(e){say(adminMessage,e.message,true);}});
  addMunicipality.addEventListener("change",async()=>{try{if(addDepartment.value&&addMunicipality.value)await loadAddSchools(addDepartment.value,addMunicipality.value);}catch(e){say(adminMessage,e.message,true);}});
  addSchoolSelect.addEventListener("change",()=>{const x=addSchoolSelect._schools?.[Number(addSchoolSelect.value)];if(x){addSchoolName.value=x.nombre_establecimiento;addSchoolDane.value=String(x.codigo_dane);}else{addSchoolName.value="";addSchoolDane.value="";addSchoolName.focus();}});
  adminSchoolSelect.addEventListener("change",()=>{const x=adminSchoolSelect.value===""?null:adminVisibleSchools[Number(adminSchoolSelect.value)];adminSchoolDane.textContent=x?(x.code||"Pendiente de asignación/verificación"):"Se mostrará al seleccionar el colegio";});
  adminAddSchool.addEventListener("submit",async ev=>{
    ev.preventDefault();const fd=new FormData(adminAddSchool),name=String(fd.get("institution_name")||"").trim(),code=String(fd.get("dane_code")||"").trim(),dep=addDepartment.value,mun=addMunicipality.value;
    if(!dep||!mun){say(adminMessage,"Selecciona departamento y municipio en el formulario de agregar colegio.",true);return;}
    if(!name){say(adminMessage,"Selecciona un colegio del catálogo o escribe su nombre.",true);return;}
    if(code&&!/^\\d{8,15}$/.test(code)){say(adminMessage,"El código DANE debe contener entre 8 y 15 dígitos, sin puntos ni espacios.",true);return;}
    const db=client(),btn=adminAddSchool.querySelector('button[type="submit"]');btn.disabled=true;btn.textContent="Guardando…";
    try{
      const depName=addDepartment.options[addDepartment.selectedIndex]?.textContent||"",munName=addMunicipality.options[addMunicipality.selectedIndex]?.textContent||"";
      const {error}=await db.from("ania_territorial_schools").insert({department_code:String(dep),department_name:depName,municipality_code:String(mun),municipality_name:munName,institution_name:name,dane_code:code||null,status:"pending_verification",created_by:auth().user.id});
      if(error)throw error;adminAddSchool.reset();addDepartment.value="";addMunicipality.innerHTML='<option value="">Selecciona primero departamento</option>';addMunicipality.disabled=true;addSchoolSelect.innerHTML='<option value="">Selecciona primero municipio</option>';addSchoolSelect.disabled=true;addDepartment.value="";addSchoolName.value="";addSchoolDane.value="";await loadAdminTerritorySchools();say(adminMessage,code?"Colegio agregado. El código DANE queda pendiente de verificación.":"Colegio agregado sin código DANE; queda pendiente de asignación/verificación.");
    }catch(e){say(adminMessage,e.message||"No fue posible guardar el colegio.",true);}
    finally{btn.disabled=false;btn.textContent="Guardar colegio";}
  });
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