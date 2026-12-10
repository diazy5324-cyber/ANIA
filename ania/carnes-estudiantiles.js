/* ANIA · carnés estudiantiles imprimibles. No crea credenciales ni altera registros académicos. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,institution:null,years:[],groups:[],enrollments:[],students:[],yearId:"",groupId:"",search:""};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const roles=()=>auth()?.roles||[],allowed=()=>roles().some(r=>["institution_admin","administrative_staff","academic_coordinator","platform_admin"].includes(r));
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const iid=state.institutionId;
  const qs=await Promise.all([
   db().from("ania_institutions").select("id,display_name,institution_code").eq("id",iid).maybeSingle(),
   db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",iid).order("starts_on",{ascending:false}),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",iid).eq("status","active").order("name"),
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status").eq("institution_id",iid).eq("enrollment_status","active").limit(3000)
  ]);
  for(const q of qs)if(q.error)throw q.error;
  state.institution=qs[0].data;state.years=qs[1].data||[];state.groups=qs[2].data||[];state.enrollments=qs[3].data||[];
  if(!state.institution)throw new Error("No se pudo consultar la institución activa.");
  if(!state.yearId)state.yearId=state.years.find(y=>y.is_current)?.id||state.years[0]?.id||"";
  const ids=[...new Set(state.enrollments.filter(e=>e.academic_year_id===state.yearId).map(e=>e.student_id))];
  if(ids.length){const s=await db().from("ania_students").select("id,student_code,first_names,last_names,student_status").eq("institution_id",iid).in("id",ids).order("last_names").limit(3000);if(s.error)throw s.error;state.students=s.data||[];}else state.students=[];
 }
 function selected(){
  const names=new Map(state.students.map(s=>[s.id,s]));
  return state.enrollments.filter(e=>e.academic_year_id===state.yearId&&(!state.groupId||e.academic_group_id===state.groupId)).map(e=>({enrollment:e,student:names.get(e.student_id),group:state.groups.find(g=>g.id===e.academic_group_id)})).filter(x=>x.student&&x.group&&x.student.student_status==="active"&&(!state.search||(x.student.first_names+" "+x.student.last_names+" "+(x.student.student_code||"")).toLocaleLowerCase("es").includes(state.search.toLocaleLowerCase("es")))).sort((a,b)=>(a.student.last_names+" "+a.student.first_names).localeCompare(b.student.last_names+" "+b.student.first_names,"es"));
 }
 function initials(s){return ((s.first_names||"").trim().split(/\s+/)[0]?.[0]||"") + ((s.last_names||"").trim().split(/\s+/)[0]?.[0]||"");}
 function printCards(){
  const rows=selected();if(!rows.length){message("No hay estudiantes activos para los filtros seleccionados.",true);return;}
  const year=state.years.find(y=>y.id===state.yearId)?.name||"";
  const cards=rows.map(x=>'<article class="card"><div class="brand"><span class="mark">A</span><div><strong>'+esc(state.institution.display_name)+'</strong><small>IDENTIFICACIÓN ESTUDIANTIL</small></div></div><div class="body"><div class="avatar">'+esc(initials(x.student).toUpperCase())+'</div><div class="data"><strong>'+esc(x.student.first_names+" "+x.student.last_names)+'</strong><span>'+esc(x.group.name)+'</span><span>Código: '+esc(x.student.student_code||"No asignado")+'</span><span>Vigencia: '+esc(year)+'</span></div></div><div class="foot">'+esc(state.institution.institution_code||"Institución educativa")+' · Carné escolar</div></article>').join("");
  const w=window.open("","_blank");if(!w){message("El navegador bloqueó la ventana. Permite ventanas emergentes para imprimir.",true);return;}
  w.document.open();w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Carnés estudiantiles</title><style>@page{size:letter;margin:12mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:0;color:#152f45}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:9mm 7mm}.card{height:49mm;border:1px solid #9aabba;border-radius:10px;padding:9px 11px;break-inside:avoid;position:relative;overflow:hidden}.brand{display:flex;align-items:center;gap:8px;border-bottom:1px solid #d9e2e9;padding-bottom:6px}.mark{width:25px;height:25px;border-radius:7px;background:#153a5b;color:white;display:grid;place-items:center;font-weight:bold}.brand strong{display:block;font-size:10px}.brand small{display:block;font-size:7px;letter-spacing:1px;color:#65798a}.body{display:flex;gap:10px;align-items:center;padding-top:8px}.avatar{width:44px;height:44px;border-radius:50%;background:#eaf1f5;color:#153a5b;display:grid;place-items:center;font-weight:bold;font-size:15px;flex:none}.data{display:grid;gap:3px}.data strong{font-size:11px}.data span{font-size:8px;color:#40596d}.foot{position:absolute;bottom:6px;left:11px;right:11px;border-top:1px solid #d9e2e9;padding-top:4px;font-size:7px;color:#65798a}@media print{.card{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style></head><body><main class="grid">'+cards+'</main><script>window.addEventListener("load",()=>setTimeout(()=>window.print(),250));<\/script></body></html>');w.document.close();
 }
 function message(s,bad=false){const n=host.querySelector("#ania-card-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';}
 function render(){
  const years=state.years.map(y=>'<option value="'+esc(y.id)+'" '+(y.id===state.yearId?"selected":"")+'>'+esc(y.name)+'</option>').join("");
  const groups=state.groups.filter(g=>g.academic_year_id===state.yearId).map(g=>'<option value="'+esc(g.id)+'" '+(g.id===state.groupId?"selected":"")+'>'+esc(g.name)+'</option>').join("");
  const rows=selected();
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Carnés estudiantiles</h3><span>Diseño e impresión por grupo o año lectivo</span></div><section class="panel" style="padding:20px"><div id="ania-card-message"></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px"><label class="ania-field">Año lectivo<select id="ania-card-year">'+years+'</select></label><label class="ania-field">Grupo<select id="ania-card-group"><option value="">Todos los grupos</option>'+groups+'</select></label><label class="ania-field">Buscar estudiante<input id="ania-card-search" type="search" maxlength="100" value="'+esc(state.search)+'" placeholder="Nombre o código"></label></div><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:16px"><span style="font-size:12px;color:#53697b">'+rows.length+' carnés disponibles</span><button id="ania-card-print" type="button" style="border:0;border-radius:8px;background:#153a5b;color:white;padding:10px 14px;font-weight:700">Imprimir carnés / Guardar PDF</button></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;margin-top:16px">'+(rows.slice(0,12).map(x=>'<div style="border:1px solid #e4eaf0;border-radius:9px;padding:10px"><strong style="font-size:12px">'+esc(x.student.first_names+" "+x.student.last_names)+'</strong><div style="font-size:11px;color:#68798a">'+esc(x.group.name)+' · '+esc(x.student.student_code||"Sin código")+'</div></div>').join("")||'<p style="font-size:12px;color:#68798a">No hay estudiantes que coincidan con los filtros.</p>')+'</div>'+(rows.length>12?'<p style="font-size:11px;color:#68798a">Vista previa de los primeros 12. La impresión incluye todos los resultados.</p>':'')+'</section><p class="notice">El carné se genera con los datos autorizados de vinculación académica. Este diseño no incorpora fotografía ni código QR porque la institución aún no ha configurado esos datos; tampoco reemplaza un documento oficial de identidad.</p>';
  host.querySelector("#ania-card-year")?.addEventListener("change",async e=>{state.yearId=e.target.value;state.groupId="";try{await load();render();}catch(err){message(err.message,true);}});
  host.querySelector("#ania-card-group")?.addEventListener("change",e=>{state.groupId=e.target.value;render();});
  host.querySelector("#ania-card-search")?.addEventListener("input",e=>{state.search=e.target.value;const pos=e.target.selectionStart;render();const input=host.querySelector("#ania-card-search");input?.focus();input?.setSelectionRange(pos,pos);});
  host.querySelector("#ania-card-print")?.addEventListener("click",printCards);
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para preparar carnés.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar los permisos.</div>';return;}
  if(!allowed()){host.innerHTML='<div class="notice">Tu rol no tiene acceso a la impresión de carnés.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los estudiantes.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="carnes")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="carnes"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="carnes"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="carnes"]'))draw();
})();