/* ANIA · estudiantes y vinculación académica institucional.
 * Directorio y matrículas persistentes; datos documentales sensibles viven
 * en ania_student_private_data y no se exponen al rol docente.
 */
(() => {
 const host=document.getElementById("ania-workspace");if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const state={institutionId:null,students:[],groups:[],years:[],enrollments:[],tab:"students",busy:false,search:"",importRows:[],importErrors:[],importFileName:"",importSummary:null};
 const roles=()=>[...new Set([...(window.ANIA_AUTH_CONTEXT?.roles||[]),...(window.ANIA_AUTH_CONTEXT?.globalRoles||[])])];
 const canManageStudents=()=>roles().some(r=>["institution_admin","administrative_staff","platform_admin"].includes(r));
 const canEnroll=()=>roles().some(r=>["institution_admin","administrative_staff","platform_admin"].includes(r));
 const note=(s,bad=false)=>'<p role="status" style="color:'+(bad?"#a33b35":"#53697b")+';font-size:12px">'+esc(s)+'</p>';
 async function load(){
  const db=window.ANIA_SUPABASE,ctx=window.ANIA_AUTH_CONTEXT,snap=window.ANIA_CORE?.context.getSnapshot();
  if(!db||!ctx?.user||!snap?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución activa.");
  state.institutionId=snap.activeInstitutionId;
  const iid=state.institutionId;
  const [students,groups,years,enrollments]=await Promise.all([
   db.from("ania_students").select("id,institution_id,student_code,first_names,last_names,student_status,created_at").eq("institution_id",iid).order("last_names"),
   db.from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",iid).eq("status","active").order("name"),
   db.from("ania_academic_years").select("id,name,is_current,status").eq("institution_id",iid).order("name",{ascending:false}),
   db.from("ania_enrollments").select("id,student_id,academic_year_id,academic_group_id,enrollment_status,enrolled_on,ended_on").eq("institution_id",iid).order("created_at",{ascending:false})
  ]);
  for(const r of [students,groups,years,enrollments])if(r.error)throw r.error;
  state.students=students.data||[];state.groups=groups.data||[];state.years=years.data||[];state.enrollments=enrollments.data||[];
 }
 const groupName=id=>state.groups.find(x=>x.id===id)?.name||"Grupo";
 const yearName=id=>state.years.find(x=>x.id===id)?.name||"Año lectivo";
 const studentName=id=>{const s=state.students.find(x=>x.id===id);return s?s.last_names+", "+s.first_names:"Estudiante";};
 function picker(){
  const snap=window.ANIA_CORE?.context.getSnapshot();
  const opts=[...(snap?.memberships||[]).map(m=>({id:m.institution_id,name:m.ania_institutions?.display_name||m.ania_institutions?.legal_name||"Institución"}))];
  if(snap?.isPlatformAdmin)for(const i of snap.institutions||[])if(!opts.some(o=>o.id===i.id))opts.push({id:i.id,name:i.display_name||i.legal_name||"Institución"});
  return '<label style="display:grid;gap:6px;max-width:500px;font-size:12px;color:#53697b">Institución activa<select id="ania-student-institution" style="padding:10px;border:1px solid #dce5ec;border-radius:8px"><option value="">Selecciona…</option>'+opts.map(o=>'<option value="'+esc(o.id)+'" '+(o.id===snap?.activeInstitutionId?"selected":"")+'>'+esc(o.name)+'</option>').join("")+'</select></label>';
 }
 function render(){
  const filtered=state.students.filter(s=>(s.first_names+" "+s.last_names+" "+(s.student_code||"")).toLowerCase().includes(state.search.toLowerCase()));
  const importPanel=canEnroll()?'<section style="border:1px solid #e4eaf0;border-radius:9px;padding:12px;margin:14px 0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><strong>Importar estudiantes desde CSV</strong><button type="button" data-template style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Descargar plantilla</button></div><p style="font-size:11px;color:#68798a">Crea estudiantes y vinculación académicas activas. Los códigos existentes se reutilizan sin duplicar matrículas. Máximo 500 filas. No incluye documentos de identidad.</p><form id="ania-student-import" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px"><label class="ania-field">Año lectivo<select name="academic_year_id" required><option value="">Selecciona año</option>'+state.years.map(y=>'<option value="'+esc(y.id)+'">'+esc(y.name)+'</option>').join("")+'</select></label><label class="ania-field">Grupo destino<select name="academic_group_id" required><option value="">Selecciona grupo</option>'+state.groups.map(g=>'<option value="'+esc(g.id)+'" data-year="'+esc(g.academic_year_id)+'">'+esc(g.name)+'</option>').join("")+'</select></label><label class="ania-field" style="grid-column:1/-1">Archivo CSV<input name="file" type="file" accept=".csv,text/csv" required></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px;font-weight:700" '+(state.importRows.length?"":"disabled")+'>Importar '+state.importRows.length+' filas válidas</button></form><div id="ania-import-preview" style="font-size:11px;color:#53697b;margin-top:8px">'+(state.importFileName?'<strong>'+esc(state.importFileName)+'</strong> · '+state.importRows.length+' válidas · '+state.importErrors.length+' observaciones':"Selecciona un CSV para validar antes de importar.")+(state.importErrors.length?'<ul>'+state.importErrors.slice(0,8).map(x=>'<li>Fila '+x.row+': '+esc(x.reason)+'</li>').join("")+'</ul>':"")+(state.importSummary?'<p>Resultado: '+state.importSummary.created_students+' estudiantes nuevos, '+state.importSummary.existing_students+' fichas existentes, '+state.importSummary.created_enrollments+' vinculaciones creadas, '+state.importSummary.skipped_rows+' filas omitidas.</p>':"")+'</div></section>':'';

  host.innerHTML=`
   <div class="sectionhead" style="margin-top:25px"><h3>Estudiantes y matrícula</h3><span>Registros institucionales</span></div>
   <section class="panel" style="padding:20px">
    ${picker()}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:18px 0">
     <button type="button" data-tab="students" class="ania-tab">Directorio</button>
     <button type="button" data-tab="enrollments" class="ania-tab">Vinculaciones académicas</button>
    </div>
    <div id="ania-student-feedback"></div>
    ${state.tab==="students"?`
     <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap">
      <h3 style="margin:4px 0">Directorio de estudiantes</h3>
      <input id="ania-student-search" value="${esc(state.search)}" placeholder="Buscar por nombre o código" style="padding:9px 11px;border:1px solid #dce5ec;border-radius:8px;min-width:220px">${canManageStudents()||roles().includes("teacher")?'<button type="button" data-export-students style="border:1px solid #dce5ec;background:#fff;border-radius:8px;padding:9px 11px">Exportar CSV</button>':""}
     </div>
     ${canManageStudents()?`
      <form id="ania-student-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:15px 0">
       <label class="ania-field">Nombres<input name="first_names" required maxlength="120"></label>
       <label class="ania-field">Apellidos<input name="last_names" required maxlength="120"></label>
       <label class="ania-field">Código institucional<input name="student_code" maxlength="60"></label>
       <button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px 14px;font-weight:700">Registrar estudiante</button>
      </form>`:''}
     ${importPanel}<div style="display:flex;justify-content:space-between;margin:18px 0 8px"><strong>Estudiantes registrados</strong><span style="font-size:11px;color:#68798a">${filtered.length} de ${state.students.length}</span></div>
     <div class="ania-table-wrap"><table class="ania-students-table"><thead><tr><th>#</th><th>Nombre completo</th><th>Código institucional</th><th>Año / grupo activo</th><th>Estado</th></tr></thead><tbody>${filtered.length?filtered.map((s,i)=>{const active=state.enrollments.filter(e=>e.student_id===s.id&&e.enrollment_status==="active");const academic=active.map(e=>yearName(e.academic_year_id)+" · "+groupName(e.academic_group_id)).join(" / ")||"Sin vinculación activa";return '<tr><td>'+(i+1)+'</td><td><strong>'+esc(s.last_names)+', '+esc(s.first_names)+'</strong></td><td>'+esc(s.student_code||"—")+'</td><td>'+esc(academic)+'</td><td><span class="status">'+(s.student_status==="active"?"Activo":"Inactivo")+'</span></td></tr>';}).join(""):'<tr><td colspan="5" class="ania-empty">No hay estudiantes disponibles para esta institución o tus grupos asignados.</td></tr>'}</tbody></table></div>
    `: `
     <h3 style="margin:4px 0 12px">Vinculaciones académicas por año y grupo</h3>
     ${canEnroll()?`
      <form id="ania-enrollment-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:15px 0">
       <label class="ania-field">Estudiante<select name="student_id" required><option value="">Selecciona estudiante</option>${state.students.map(s=>'<option value="'+s.id+'">'+esc(s.last_names+', '+s.first_names)+'</option>').join("")}</select></label>
       <label class="ania-field">Año lectivo<select name="academic_year_id" required><option value="">Selecciona año</option>${state.years.map(y=>'<option value="'+y.id+'">'+esc(y.name)+(y.is_current?" · Actual":"")+'</option>').join("")}</select></label>
       <label class="ania-field">Grupo<select name="academic_group_id" required><option value="">Selecciona grupo</option>${state.groups.map(g=>'<option value="'+g.id+'" data-year="'+g.academic_year_id+'">'+esc(g.name)+'</option>').join("")}</select></label>
       <label class="ania-field">Fecha de vinculación<input name="enrolled_on" type="date" value="${new Date().toISOString().slice(0,10)}" required></label>
       <button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px 14px;font-weight:700">Guardar vinculación</button>
      </form>`:''}
     <div style="display:grid;gap:8px">${state.enrollments.length?state.enrollments.map(e=>'<article style="border:1px solid #e4eaf0;border-radius:9px;padding:11px 13px"><div style="display:flex;justify-content:space-between;gap:10px"><strong>'+esc(studentName(e.student_id))+'</strong><span class="status">'+esc(e.enrollment_status)+'</span></div><div style="font-size:11px;color:#68798a">'+esc(yearName(e.academic_year_id))+' · '+esc(groupName(e.academic_group_id))+' · '+esc(e.enrolled_on)+'</div>'+(canEnroll()&&e.enrollment_status==="active"?'<button type="button" data-withdraw="'+e.id+'" style="margin-top:8px;border:1px solid #e4eaf0;background:#fff;border-radius:7px;padding:6px 9px;cursor:pointer;font-size:11px">Finalizar vinculación</button>':'')+'</article>').join(""):'<p style="color:#68798a;font-size:13px">No hay vinculaciones académicas registradas.</p>'}</div>
    `}
   </section>
   <p class="notice">Los documentos de identidad y fechas de nacimiento se almacenan por separado en una tabla de acceso restringido. El directorio docente solo recibe nombres de estudiantes de grupos asignados. No se cargan datos de demostración.</p>`;
  host.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.tab===state.tab);b.addEventListener("click",()=>{state.tab=b.dataset.tab;render();});});
  host.querySelector("#ania-student-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});
  host.querySelector("[data-export-students]")?.addEventListener("click",downloadStudentsCsv);
  host.querySelector("#ania-student-search")?.addEventListener("input",e=>{state.search=e.target.value;const pos=e.target.selectionStart;render();const next=host.querySelector("#ania-student-search");next?.focus();next?.setSelectionRange(pos,pos);});
  host.querySelector("#ania-student-form")?.addEventListener("submit",createStudent);
  host.querySelector("[data-template]")?.addEventListener("click",downloadTemplate);
  const importForm=host.querySelector("#ania-student-import");
  importForm?.elements.file.addEventListener("change",parseImportFile);
  importForm?.addEventListener("submit",importStudents);
  const importYear=importForm?.elements.academic_year_id,importGroup=importForm?.elements.academic_group_id;
  importYear?.addEventListener("change",()=>{[...importGroup.options].forEach(o=>{if(o.value)o.hidden=o.dataset.year!==importYear.value;});importGroup.value="";});

  host.querySelector("#ania-enrollment-form")?.addEventListener("submit",createEnrollment);
  host.querySelectorAll("[data-withdraw]").forEach(b=>b.addEventListener("click",()=>withdraw(b.dataset.withdraw)));
  const year=host.querySelector('#ania-enrollment-form select[name="academic_year_id"]');
  const group=host.querySelector('#ania-enrollment-form select[name="academic_group_id"]');
  year?.addEventListener("change",()=>{[...group.options].forEach(o=>{if(o.value)o.hidden=o.dataset.year!==year.value;});group.value="";});
 }
 function downloadStudentsCsv(){
  const rows=state.students.filter(s=>(s.first_names+" "+s.last_names+" "+(s.student_code||"")).toLowerCase().includes(state.search.toLowerCase()));
  const quote=v=>{let value=String(v??"");if(/^[\s\u0000-\u001f]*[=+\-@]/.test(value))value="\'"+value;return '"' + value.replace(/"/g,'""') + '"';};
  const csv=["student_code,first_names,last_names,student_status",...rows.map(s=>[s.student_code,s.first_names,s.last_names,s.student_status].map(quote).join(","))].join("\r\n");
  const blob=new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="estudiantes_ania.csv";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
 }
 function parseCsv(text){
  const first=(text.split(/\r?\n/,1)[0]||"");const delimiter=(first.split(";").length>first.split(",").length)?";":",";
  const rows=[];let row=[],cell="",quoted=false,malformed=false;
  for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(ch==='"')quoted=false;else cell+=ch;}else if(ch==='"'&&cell.length===0)quoted=true;else if(ch===delimiter){row.push(cell);cell="";}else if(ch==="\n"){row.push(cell);rows.push(row);row=[];cell="";}else if(ch==="\r"){if(text[i+1]==="\n")continue;row.push(cell);rows.push(row);row=[];cell="";}else if(ch==='"'){malformed=true;}else cell+=ch;}
  if(quoted)malformed=true;
  row.push(cell);if(row.some(x=>x.trim()))rows.push(row);
  if(malformed)return {rows:[],errors:[{row:0,reason:"El CSV contiene comillas sin cerrar o comillas fuera de lugar."}]};
  const headers=(rows.shift()||[]).map(h=>h.replace(/^\uFEFF/,"").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""));
  const codeIndex=headers.findIndex(h=>["student_code","codigo","codigo_estudiantil","codigo estudiante"].includes(h));
  const firstIndex=headers.findIndex(h=>["first_names","nombres","nombre"].includes(h));
  const lastIndex=headers.findIndex(h=>["last_names","apellidos","apellido"].includes(h));
  if(codeIndex<0||firstIndex<0||lastIndex<0)return {rows:[],errors:[{row:1,reason:"La cabecera debe incluir student_code, first_names y last_names (o equivalentes en español)."}]};
  const valid=[],errors=[],seen=new Set();
  rows.forEach((cells,i)=>{const code=String(cells[codeIndex]||"").trim().toUpperCase(),first=String(cells[firstIndex]||"").trim(),last=String(cells[lastIndex]||"").trim(),line=i+2;
   if(!code||!first||!last){errors.push({row:line,reason:"Falta código, nombres o apellidos."});return;}
   if(code.length>80||first.length>120||last.length>120){errors.push({row:line,reason:"El código supera 80 caracteres o nombres/apellidos 120."});return;}
   if(seen.has(code)){errors.push({row:line,reason:"Código duplicado dentro del archivo."});return;}
   seen.add(code);valid.push({student_code:code,first_names:first,last_names:last});
  });
  if(valid.length>500)return {rows:[],errors:[{row:0,reason:"El archivo supera el límite de 500 filas válidas."}]};
  return {rows:valid,errors};
 }
 function updateImportPreview(){
  const preview=host.querySelector("#ania-import-preview"),button=host.querySelector("#ania-student-import button[type=submit]");
  if(preview)preview.innerHTML=(state.importFileName?"<strong>"+esc(state.importFileName)+"</strong> · "+state.importRows.length+" filas válidas · "+state.importErrors.length+" observaciones":"Selecciona un CSV.")+(state.importErrors.length?"<ul>"+state.importErrors.slice(0,8).map(x=>"<li>Fila "+x.row+": "+esc(x.reason)+"</li>").join("")+"</ul>":"")+(state.importSummary?"<p>Resultado: "+state.importSummary.created_students+" estudiantes nuevos, "+state.importSummary.existing_students+" fichas existentes, "+state.importSummary.created_enrollments+" vinculaciones creadas, "+state.importSummary.skipped_rows+" filas omitidas.</p>":"");
  if(button){button.disabled=!state.importRows.length;button.textContent="Importar "+state.importRows.length+" filas válidas";}
 }
 async function parseImportFile(e){
  const file=e.target.files?.[0];if(!file)return;
  if(file.size>5*1024*1024){state.importRows=[];state.importErrors=[{row:0,reason:"El archivo supera 5 MB."}];state.importFileName=file.name;state.importSummary=null;updateImportPreview();return;}
  const parsed=parseCsv(await file.text());state.importRows=parsed.rows;state.importErrors=parsed.errors;state.importFileName=file.name;state.importSummary=null;updateImportPreview();
 }
 function downloadTemplate(){
  const blob=new Blob(["student_code,first_names,last_names\n"],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="plantilla_estudiantes_ania.csv";document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
 }
 async function importStudents(e){
  e.preventDefault();if(state.busy)return;
  if(!state.importRows.length){host.querySelector("#ania-student-feedback").innerHTML=note("No hay filas válidas para importar.",true);return;}
  const form=e.currentTarget,fd=new FormData(form),year=String(fd.get("academic_year_id")),group=state.groups.find(g=>g.id===String(fd.get("academic_group_id")));
  if(!group||group.academic_year_id!==year){host.querySelector("#ania-student-feedback").innerHTML=note("El grupo no pertenece al año lectivo seleccionado.",true);return;}
  state.busy=true;const btn=form.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="Importando…";
  try{
   const {data,error}=await window.ANIA_SUPABASE.rpc("ania_import_students_and_enrollments",{p_institution_id:state.institutionId,p_academic_year_id:year,p_academic_group_id:group.id,p_rows:state.importRows});
   if(error)throw error;state.importSummary=data;state.importRows=[];await load();state.tab="students";render();
   host.querySelector("#ania-student-feedback").innerHTML=note("Importación procesada. Revisa el resumen y las filas omitidas.");
  }catch(err){host.querySelector("#ania-student-feedback").innerHTML=note(err.message||"No fue posible importar el archivo.",true);}
  finally{state.busy=false;if(btn.isConnected){btn.disabled=!state.importRows.length;btn.textContent="Importar "+state.importRows.length+" filas válidas";}}
 }
 async function createStudent(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  const form=e.currentTarget,btn=form.querySelector("button");btn.disabled=true;
  try{
   const fd=new FormData(form);
   const payload={institution_id:state.institutionId,first_names:String(fd.get("first_names")).trim(),last_names:String(fd.get("last_names")).trim(),student_code:String(fd.get("student_code")||"").trim()||null};
   const {error}=await window.ANIA_SUPABASE.from("ania_students").insert(payload);
   if(error)throw error;
   await load();state.tab="students";render();
   host.querySelector("#ania-student-feedback").innerHTML=note("Estudiante registrado correctamente.");
  }catch(err){host.querySelector("#ania-student-feedback").innerHTML=note(err.message||"No fue posible registrar al estudiante.",true);}
  finally{state.busy=false;if(btn.isConnected)btn.disabled=false;}
 }
 async function createEnrollment(e){
  e.preventDefault();if(state.busy)return;state.busy=true;
  const form=e.currentTarget,btn=form.querySelector("button");btn.disabled=true;
  try{
   const fd=new FormData(form),payload={institution_id:state.institutionId,student_id:String(fd.get("student_id")),academic_year_id:String(fd.get("academic_year_id")),academic_group_id:String(fd.get("academic_group_id")),enrolled_on:String(fd.get("enrolled_on"))};
   const {error}=await window.ANIA_SUPABASE.from("ania_enrollments").insert(payload);
   if(error)throw error;
   await load();state.tab="enrollments";render();
   host.querySelector("#ania-student-feedback").innerHTML=note("Vinculación académica registrada correctamente.");
  }catch(err){host.querySelector("#ania-student-feedback").innerHTML=note(err.message||"No fue posible guardar la vinculación académica.",true);}
  finally{state.busy=false;if(btn.isConnected)btn.disabled=false;}
 }
 async function withdraw(id){
  if(state.busy)return;state.busy=true;
  try{
   const {error}=await window.ANIA_SUPABASE.from("ania_enrollments").update({enrollment_status:"withdrawn",ended_on:new Date().toISOString().slice(0,10)}).eq("id",id);
   if(error)throw error;await load();render();
   host.querySelector("#ania-student-feedback").innerHTML=note("Vinculación académica finalizada.");
  }catch(err){host.querySelector("#ania-student-feedback").innerHTML=note(err.message||"No fue posible finalizar la vinculación académica.",true);}
  finally{state.busy=false;}
 }
 async function draw(){
  const ctx=window.ANIA_AUTH_CONTEXT,snap=window.ANIA_CORE?.context.getSnapshot();
  if(!ctx?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!ctx.user){host.innerHTML='<section class="panel" style="padding:20px">Inicia sesión para consultar estudiantes.</section>';return;}
  if(ctx.error){host.innerHTML='<div class="notice">La autorización no pudo validarse.</div>';return;}
  if(!snap?.activeInstitutionId){host.innerHTML='<section class="panel" style="padding:20px">'+picker()+'</section>';host.querySelector("#ania-student-institution")?.addEventListener("change",e=>{if(e.target.value){window.ANIA_CORE.context.select(e.target.value);draw();}});return;}
  try{await load();render();}catch(err){host.innerHTML='<div class="notice">No fue posible cargar el módulo: '+esc(err.message||"Error de conexión")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="estudiantes")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="estudiantes"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="estudiantes"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="estudiantes"]'))draw();
})();
