/* ANIA · menciones y reconocimientos institucionales imprimibles. No son títulos ni certificados oficiales. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,institutionName:"Institución educativa",enrollments:[],students:[],groups:[],years:[],records:[],busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>auth()?.roles||[],canRead=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator","administrative_staff"].includes(r));
 const canIssue=()=>canRead()&&roles().some(r=>["platform_admin","institution_admin","academic_coordinator","administrative_staff"].includes(r));
 const canRevoke=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const msg=(s,bad=false)=>{const n=host.querySelector("#ania-recognition-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 const studentName=id=>{const s=state.students.find(x=>x.id===id);return s?[s.first_names,s.last_names].filter(Boolean).join(" "):"Estudiante";};
 const groupName=id=>state.groups.find(x=>x.id===id)?.name||"Grupo";
 const yearName=id=>state.years.find(x=>x.id===id)?.name||"Año lectivo";
 const types={honor_roll:"Cuadro de honor",academic_excellence:"Excelencia académica",participation:"Participación destacada",achievement:"Logro destacado",improvement:"Superación y progreso",leadership:"Liderazgo",other:"Reconocimiento especial"};
 async function load(){
  const c=auth(),ctx=snap();if(!db()||!c?.user||!ctx?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=ctx.activeInstitutionId;
  const [i,en,st,g,y,r]=await Promise.all([
   db().from("ania_institutions").select("display_name,legal_name").eq("id",state.institutionId).single(),
   db().from("ania_enrollments").select("id,student_id,academic_group_id,academic_year_id,enrollment_status").eq("institution_id",state.institutionId).eq("enrollment_status","active").limit(1500),
   db().from("ania_students").select("id,first_names,last_names,student_code").eq("institution_id",state.institutionId).limit(1500),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_academic_years").select("id,name,is_current").eq("institution_id",state.institutionId).order("starts_on",{ascending:false}),
   db().from("ania_student_recognitions").select("id,institution_id,enrollment_id,student_id,academic_group_id,academic_year_id,recognition_type,title,description,recognition_status,issued_by,issued_at,revoked_by,revoked_at,revocation_reason,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false}).limit(300)
  ]);
  for(const q of [i,en,st,g,y,r])if(q.error)throw q.error;
  state.institutionName=i.data.display_name||i.data.legal_name||"Institución educativa";
  state.enrollments=en.data||[];state.students=st.data||[];state.groups=g.data||[];state.years=y.data||[];state.records=r.data||[];
 }
 function render(){
  const rows=state.records.map(r=>{
   const status={draft:"Borrador",issued:"Emitido",revoked:"Revocado"}[r.recognition_status]||r.recognition_status;
   return '<article style="border:1px solid #e4eaf0;border-radius:10px;padding:13px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>'+esc(r.title)+'</strong><span class="status">'+esc(status)+'</span></div><div style="font-size:11px;color:#68798a;margin-top:5px">'+esc(studentName(r.student_id))+' · '+esc(groupName(r.academic_group_id))+' · '+esc(yearName(r.academic_year_id))+' · '+esc(types[r.recognition_type]||r.recognition_type)+'</div>'+(r.description?'<p style="font-size:12px;color:#53697b;margin:8px 0">'+esc(r.description)+'</p>':'')+'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px">'+(r.recognition_status==="issued"?'<button type="button" data-print="'+esc(r.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Imprimir reconocimiento</button>':'')+(r.recognition_status==="draft"&&canIssue()?'<button type="button" data-issue="'+esc(r.id)+'" style="border:0;background:#1c6c68;color:#fff;border-radius:7px;padding:7px 10px">Emitir</button>':'')+(r.recognition_status==="issued"&&canRevoke()?'<button type="button" data-revoke="'+esc(r.id)+'" style="border:1px solid #dce5ec;background:#fff;color:#a33b35;border-radius:7px;padding:7px 10px">Revocar</button>':'')+'</div></article>';
  }).join("");
  const enrollmentOptions=state.enrollments.map(e=>'<option value="'+esc(e.id)+'">'+esc(studentName(e.student_id))+' · '+esc(groupName(e.academic_group_id))+' · '+esc(yearName(e.academic_year_id))+'</option>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Reconocimientos y menciones</h3><span>Distinciones institucionales imprimibles</span></div><section class="panel" style="padding:20px"><div id="ania-recognition-message" aria-live="polite"></div>'+(canIssue()?'<h3 style="margin:3px 0 12px">Crear reconocimiento</h3><form id="ania-recognition-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px"><label class="ania-field" style="grid-column:1/-1">Estudiante y vinculación académica<select name="enrollment_id" required><option value="">Selecciona estudiante…</option>'+enrollmentOptions+'</select></label><label class="ania-field">Tipo de reconocimiento<select name="recognition_type">'+Object.entries(types).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join("")+'</select></label><label class="ania-field">Título<input name="title" required minlength="3" maxlength="180" placeholder="Ej. Reconocimiento a la excelencia"></label><label class="ania-field" style="grid-column:1/-1">Motivo o descripción<textarea name="description" rows="3" maxlength="4000" placeholder="Describe el mérito, logro o participación que se reconoce."></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar como borrador</button></form>':'')+'<div class="sectionhead" style="margin:22px 0 10px"><h3>Registro de reconocimientos</h3><span>'+state.records.length+' registros</span></div><div style="display:grid;gap:9px">'+(rows||'<p style="font-size:13px;color:#68798a">Todavía no hay reconocimientos.</p>')+'</div></section><p class="notice">Estos documentos son menciones honoríficas internas. No sustituyen diplomas de grado, títulos académicos, certificados oficiales ni documentos que requieran firma, sello o validación de la autoridad educativa.</p>';
  host.querySelector("#ania-recognition-form")?.addEventListener("submit",create);
  host.querySelectorAll("[data-issue]").forEach(b=>b.addEventListener("click",()=>setStatus(b.dataset.issue,"issued")));
  host.querySelectorAll("[data-revoke]").forEach(b=>b.addEventListener("click",()=>revoke(b.dataset.revoke)));
  host.querySelectorAll("[data-print]").forEach(b=>b.addEventListener("click",()=>printRecord(b.dataset.print)));
 }
 async function create(ev){
  ev.preventDefault();const f=ev.currentTarget,en=state.enrollments.find(x=>x.id===f.elements.enrollment_id.value);
  if(!en){msg("Selecciona una vinculación académica activa.",true);return;}
  const student=state.students.find(x=>x.id===en.student_id);
  if(!student){msg("No se pudo verificar la ficha del estudiante.",true);return;}
  const payload={institution_id:state.institutionId,enrollment_id:en.id,student_id:en.student_id,academic_group_id:en.academic_group_id,academic_year_id:en.academic_year_id,recognition_type:f.elements.recognition_type.value,title:f.elements.title.value.trim(),description:f.elements.description.value.trim(),recognition_status:"draft",created_by:auth().user.id};
  const {error}=await db().from("ania_student_recognitions").insert(payload);
  if(error){msg(error.message,true);return;}await load();render();msg("Reconocimiento guardado como borrador.");
 }
 async function setStatus(id,status){
  const {error}=await db().from("ania_student_recognitions").update({recognition_status:status}).eq("id",id).eq("institution_id",state.institutionId);
  if(error){msg(error.message,true);return;}await load();render();msg("Reconocimiento emitido y disponible para impresión.");
 }
 async function revoke(id){
  const reason=window.prompt("Motivo de revocación (obligatorio):");if(!reason||!reason.trim())return;
  const {error}=await db().from("ania_student_recognitions").update({recognition_status:"revoked",revocation_reason:reason.trim().slice(0,1000)}).eq("id",id).eq("institution_id",state.institutionId);
  if(error){msg(error.message,true);return;}await load();render();msg("Reconocimiento revocado. Se conserva su trazabilidad.");
 }
 function printRecord(id){
  const r=state.records.find(x=>x.id===id);if(!r||r.recognition_status!=="issued")return;
  const w=window.open("","_blank");if(!w){msg("Permite las ventanas emergentes para imprimir.",true);return;}
  const issued=new Date(r.issued_at).toLocaleDateString("es-CO",{year:"numeric",month:"long",day:"numeric"});
  w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reconocimiento institucional</title><style>@page{size:landscape;margin:18mm}body{font-family:Georgia,serif;color:#20364a;margin:0}.sheet{border:8px double #b59a5a;min-height:165mm;padding:22mm;text-align:center;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box}.small{font:12px Arial,sans-serif;letter-spacing:3px;text-transform:uppercase}.name{font-size:36px;margin:22px 0;color:#173c5d}.title{font-size:25px;margin:12px 0}.desc{font-size:17px;max-width:760px;margin:12px auto;line-height:1.6}.foot{font:13px Arial,sans-serif;margin-top:35px}</style></head><body><main class="sheet"><div class="small">'+esc(state.institutionName)+'</div><h1>Reconocimiento institucional</h1><p>Se otorga la presente mención a</p><div class="name">'+esc(studentName(r.student_id))+'</div><div class="title">'+esc(r.title)+'</div><p class="desc">'+esc(r.description||types[r.recognition_type])+'</p><div class="foot">'+esc(groupName(r.academic_group_id))+' · '+esc(yearName(r.academic_year_id))+'<br>Emitido el '+esc(issued)+'<br><br>Este reconocimiento es una distinción interna y no constituye un título académico oficial.</div></main><script>window.onload=()=>window.print();<\/script></body></html>');
  w.document.close();
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<section class="panel" style="padding:20px">Validando sesión…</section>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para gestionar reconocimientos.</div>';return;}
  if(c.error||!canRead()){host.innerHTML='<div class="notice">Tu rol no tiene permiso para consultar reconocimientos.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución activa.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los reconocimientos.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="reconocimientos")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="reconocimientos"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="reconocimientos"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="reconocimientos"]'))draw();
})();