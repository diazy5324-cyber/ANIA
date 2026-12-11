/* ANIA · emisión y consulta de constancias de vinculación académica y certificados de estudio. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,institution:null,students:[],enrollments:[],groups:[],years:[],documents:[],lastIssued:null,busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot(),roles=()=>[...new Set([...(auth()?.roles||[]),...(auth()?.globalRoles||[])])];
 const canIssue=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator","administrative_staff"].includes(r));
 const canRevoke=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-documents-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  if(state.institutionId&&state.institutionId!==x.activeInstitutionId)state.lastIssued=null;
  state.institutionId=x.activeInstitutionId;
  const [i,s,e,g,y,d]=await Promise.all([
   db().from("ania_institutions").select("id,legal_name,display_name,institution_code").eq("id",state.institutionId).maybeSingle(),
   db().from("ania_students").select("id,first_names,last_names,student_code,student_status").eq("institution_id",state.institutionId).order("last_names"),
   db().from("ania_enrollments").select("id,student_id,academic_year_id,academic_group_id,enrollment_status,enrolled_on").eq("institution_id",state.institutionId).order("enrolled_on",{ascending:false}),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_academic_years").select("id,name").eq("institution_id",state.institutionId).order("starts_on",{ascending:false}),
   db().from("ania_issued_documents").select("id,enrollment_id,student_id,academic_group_id,academic_year_id,document_type,document_number,document_status,issued_by,issued_at,revoked_at,revocation_reason").eq("institution_id",state.institutionId).order("issued_at",{ascending:false})
  ]);
  for(const q of [i,s,e,g,y,d])if(q.error)throw q.error;
  state.institution=i.data;state.students=s.data||[];state.enrollments=e.data||[];state.groups=g.data||[];state.years=y.data||[];state.documents=d.data||[];
 }
 const student=id=>state.students.find(s=>s.id===id),group=id=>state.groups.find(g=>g.id===id),year=id=>state.years.find(y=>y.id===id);
 function details(d){
  const s=student(d.student_id),g=group(d.academic_group_id),y=year(d.academic_year_id);
  return {...d,institution_legal_name:state.institution?.legal_name||"Institución educativa",institution_display_name:state.institution?.display_name||"",student_name:s?s.first_names+" "+s.last_names:"Estudiante",student_code:s?.student_code||"No asignado",group_name:g?.name||"Grupo",year_name:y?.name||"Año lectivo"};
 }
 function render(){
  const enrollmentOptions=state.enrollments.filter(e=>["active","completed","withdrawn"].includes(e.enrollment_status)).map(e=>{const s=student(e.student_id),g=group(e.academic_group_id),y=year(e.academic_year_id);return '<option value="'+esc(e.id)+'">'+esc((s?s.last_names+", "+s.first_names:"Estudiante")+" · "+(g?.name||"Grupo")+" · "+(y?.name||"Año")+" · "+e.enrollment_status)+'</option>';}).join("");
  const docs=state.documents.map(d=>{const x=details(d);return '<article style="border:1px solid #e4eaf0;border-radius:9px;padding:12px"><div style="display:flex;justify-content:space-between;gap:8px"><strong>'+esc(x.document_number)+'</strong><span class="status">'+(d.document_status==="issued"?"Vigente":"Revocado")+'</span></div><div style="font-size:12px;color:#53697b;margin:5px 0">'+esc(x.student_name)+' · '+esc(x.group_name)+' · '+esc(x.year_name)+'</div><div style="font-size:11px;color:#68798a">'+esc(d.document_type==="enrollment_certificate"?"Constancia de vinculación académica":"Certificado de estudio")+' · '+esc(new Date(d.issued_at).toLocaleDateString("es-CO"))+'</div>'+(d.document_status==="revoked"?'<p style="font-size:11px;color:#a33b35">Motivo de revocación: '+esc(d.revocation_reason||"No especificado")+'</p>':'')+'<div style="display:flex;gap:8px;margin-top:9px">'+(d.document_status==="issued"?'<button type="button" data-print="'+esc(d.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:7px 10px">Imprimir / PDF</button>':'')+(canRevoke()&&d.document_status==="issued"?'<button type="button" data-revoke="'+esc(d.id)+'" style="border:1px solid #e5c9c7;background:#fff;border-radius:7px;padding:7px 10px;color:#a33b35">Revocar</button>':'')+'</div></article>';}).join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Documentos y constancias</h3><span>Emisión, consulta y trazabilidad</span></div><section class="panel" style="padding:20px"><div id="ania-documents-message"></div>'+
   (canIssue()?'<h3 style="margin:3px 0 12px">Emitir documento</h3><form id="ania-document-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px"><label class="ania-field" style="grid-column:1/-1">Estudiante y vinculación académica<select name="enrollment_id" required><option value="">Selecciona vinculación académica</option>'+enrollmentOptions+'</select></label><label class="ania-field">Tipo de documento<select name="document_type"><option value="enrollment_certificate">Constancia de vinculación académica</option><option value="study_certificate">Certificado de estudio</option></select></label><button type="submit" style="align-self:end;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px;font-weight:700">Emitir y numerar</button></form>':'')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>Documentos emitidos</h3><span>'+state.documents.length+' registros</span></div><div style="display:grid;gap:9px">'+(docs||'<p style="font-size:13px;color:#68798a">No hay documentos emitidos para esta cuenta o institución.</p>')+'</div><div id="ania-document-preview" style="margin-top:18px"></div></section><p class="notice">La emisión queda registrada con número único y usuario responsable. El documento imprimible es una constancia generada por ANIA; para validez oficial requiere revisión, firma y sello de la institución. ANIA no inventa NIT, dirección ni firmas.</p>';
  host.querySelector("#ania-document-form")?.addEventListener("submit",issue);
  host.querySelectorAll("[data-print]").forEach(b=>b.addEventListener("click",()=>printDocument(state.documents.find(d=>d.id===b.dataset.print))));
  host.querySelectorAll("[data-revoke]").forEach(b=>b.addEventListener("click",()=>revoke(b.dataset.revoke)));
  if(state.lastIssued)printDocument(state.lastIssued,false);
 }
 async function issue(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;b.textContent="Emitiendo…";
  try{
   const fd=new FormData(f),enrollmentId=String(fd.get("enrollment_id")),type=String(fd.get("document_type"));
   if(!state.enrollments.some(x=>x.id===enrollmentId))throw new Error("La vinculación académica seleccionada no está disponible.");
   const {data,error}=await db().rpc("ania_issue_student_document",{p_enrollment_id:enrollmentId,p_document_type:type});
   if(error)throw error;state.lastIssued=data;await load();render();note("Documento emitido y registrado con número "+data.document_number+".");
  }catch(err){note(err.message||"No se pudo emitir el documento.",true);}finally{state.busy=false;if(b.isConnected){b.disabled=false;b.textContent="Emitir y numerar";}}
 }
 function printDocument(d,showMessage=true){
  if(!d||d.document_status==="revoked"){if(showMessage)note("El documento está revocado y no se puede imprimir.",true);return;}
  const x=details(d),title=d.document_type==="enrollment_certificate"?"CONSTANCIA DE VINCULACIÓN ACADÉMICA":"CERTIFICADO DE ESTUDIO";
  const body=d.document_type==="enrollment_certificate"
   ?"Hace constar que "+x.student_name+", identificado en los registros académicos con el código "+x.student_code+", registra vinculación académica con el grupo "+x.group_name+" durante el año lectivo "+x.year_name+"."
   :"Certifica que "+x.student_name+", identificado en los registros académicos con el código "+x.student_code+", registra vinculación académica en el grupo "+x.group_name+" correspondiente al año lectivo "+x.year_name+".";
  const p=host.querySelector("#ania-document-preview");if(!p)return;
  p.innerHTML='<style>@media print{body *{visibility:hidden!important}.ania-print-certificate,.ania-print-certificate *{visibility:visible!important}.ania-print-certificate{position:absolute;left:0;top:0;width:100%;background:#fff!important;color:#111!important;padding:34px!important;box-shadow:none!important}.ania-print-certificate button{display:none!important}}</style><article class="ania-print-certificate" style="border:2px solid #153a5b;padding:34px;background:#fff;color:#1d2d3a;min-height:500px"><header style="text-align:center;border-bottom:1px solid #ccd5dd;padding-bottom:18px"><div style="font-size:11px;letter-spacing:2px">INSTITUCIÓN EDUCATIVA</div><h2 style="font-size:24px;margin:10px 0">'+esc(x.institution_legal_name)+'</h2><div style="font-size:11px;color:#68798a">'+esc(x.institution_display_name)+'</div></header><div style="text-align:center;margin:34px 0 24px"><h1 style="font-size:22px;letter-spacing:1px">'+title+'</h1><div style="font-size:12px;color:#53697b">Documento No. '+esc(d.document_number)+'</div></div><p style="font-size:15px;line-height:1.9;text-align:justify">'+esc(body)+'</p><p style="font-size:13px;line-height:1.8">Se expide a solicitud del interesado, en la fecha '+esc(new Date(d.issued_at).toLocaleDateString("es-CO",{day:"numeric",month:"long",year:"numeric"}))+'.</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:50px;margin-top:90px;text-align:center"><div style="border-top:1px solid #1d2d3a;padding-top:8px;font-size:12px">Rector(a)</div><div style="border-top:1px solid #1d2d3a;padding-top:8px;font-size:12px">Secretaría académica</div></div><div style="text-align:center;font-size:10px;color:#68798a;margin-top:35px">Emitido en ANIA · Requiere firma y sello institucional para validación oficial.</div><div style="text-align:right;margin-top:18px"><button id="ania-print-certificate" type="button" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:9px 13px">Imprimir / Guardar como PDF</button></div></article>';
  p.querySelector("#ania-print-certificate")?.addEventListener("click",()=>window.print());
  if(showMessage)note("Vista imprimible preparada.");
 }
 async function revoke(id){
  const reason=window.prompt("Escribe el motivo de la revocación (mínimo 5 caracteres):");if(!reason)return;
  const {error}=await db().rpc("ania_revoke_student_document",{p_document_id:id,p_reason:reason});
  if(error){note(error.message,true);return;}state.lastIssued=null;await load();render();note("Documento revocado. La trazabilidad se conserva.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar documentos.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","administrative_staff","student"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a documentos.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los documentos.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="documentos")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="documentos"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="documentos"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="documentos"]'))draw();
})();