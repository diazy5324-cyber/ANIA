/* ANIA · horarios institucionales con control de cruces en PostgreSQL. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,schedules:[],assignments:[],groups:[],subjects:[],memberships:[],profiles:{},busy:false,filter:"all",proposal:[],proposalIssues:[],importRows:[],importIssues:[],rules:[],emergencies:[]};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const roles=()=>[...new Set([...(auth()?.roles||[]),...(auth()?.globalRoles||[])])],manager=()=>roles().some(r=>["platform_admin","institution_admin","academic_coordinator"].includes(r));
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const weekdays=["","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-schedule-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [s,g,sub]=await Promise.all([
   db().from("ania_class_schedules").select("id,institution_id,assignment_id,academic_group_id,academic_year_id,subject_id,weekday,starts_at,ends_at,room,valid_from,valid_until,schedule_status,created_at").eq("institution_id",state.institutionId).order("weekday").order("starts_at"),
   db().from("ania_academic_groups").select("id,name,academic_year_id").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId)
  ]);
  for(const q of [s,g,sub])if(q.error)throw q.error;
  state.schedules=s.data||[];state.groups=g.data||[];state.subjects=sub.data||[];
  if(manager()){
   const m=await db().from("ania_memberships").select("id,user_id,membership_status,ania_role_assignments(role_key,active)").eq("institution_id",state.institutionId).eq("membership_status","active");
   if(m.error)throw m.error;state.memberships=m.data||[];
   const ids=[...new Set(state.memberships.map(x=>x.user_id))];state.profiles={};
   if(ids.length){const p=await db().from("ania_profiles").select("user_id,full_name").in("user_id",ids);if(p.error)throw p.error;for(const row of p.data||[])state.profiles[row.user_id]=row;}

   const [a,rules,emergencies]=await Promise.all([
    db().from("ania_teacher_assignments").select("id,teacher_membership_id,academic_group_id,subject_id,weekly_hours,assignment_status").eq("institution_id",state.institutionId).eq("assignment_status","active"),
    db().from("ania_schedule_rules").select("id,rule_name,rule_type,rule_config,is_active,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false}),
    db().from("ania_schedule_emergencies").select("id,cause,absent_teacher_membership_ids,affected_date,status,created_at").eq("institution_id",state.institutionId).order("created_at",{ascending:false})
   ]);
   for(const q of [a,rules,emergencies])if(q.error)throw q.error;
   state.assignments=a.data||[];state.rules=rules.data||[];state.emergencies=emergencies.data||[];
  }else state.assignments=[];
 }
 const group=id=>state.groups.find(x=>x.id===id),subject=id=>state.subjects.find(x=>x.id===id);
 function minutes(value){const p=String(value||"").split(":").map(Number);return (p[0]||0)*60+(p[1]||0);}
 function clock(value){return String(Math.floor(value/60)).padStart(2,"0")+":"+String(value%60).padStart(2,"0")+":00";}
 function overlaps(a,b){return a.start<b.end&&b.start<a.end;}
 function generateProposal(form){
  state.proposal=[];state.proposalIssues=[];
  const fd=new FormData(form),days=fd.getAll("days").map(Number).filter(n=>n>=1&&n<=7),today=new Date().toISOString().slice(0,10),from=String(fd.get("valid_from")||today),until=String(fd.get("valid_until")||"")||null;
  if(until&&until<from)throw new Error("La vigencia final no puede ser anterior a la inicial.");
  const start=minutes(fd.get("start")),end=minutes(fd.get("end")),duration=Number(fd.get("duration")),pause=Number(fd.get("pause")||0);
  if(!days.length)throw new Error("Selecciona al menos un día de clase.");
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)throw new Error("La hora final debe ser posterior a la inicial.");
  if(!Number.isInteger(duration)||duration<20||duration>120)throw new Error("La duración de clase debe estar entre 20 y 120 minutos.");
  if(!Number.isInteger(pause)||pause<0||pause>60)throw new Error("El descanso debe estar entre 0 y 60 minutos.");
  const slots=[];let index=0;
  for(const day of days.sort((a,b)=>a-b)){for(let t=start;t+duration<=end;t+=duration+pause)slots.push({id:++index,day,start:t,end:t+duration});}
  if(!slots.length)throw new Error("El rango horario no alcanza para crear una franja de clase.");
  const active=state.schedules.filter(s=>s.schedule_status==="active"&&(!until||s.valid_from<=until)&&(!s.valid_until||s.valid_until>=from));
  const assignmentById=new Map(state.assignments.map(a=>[a.id,a]));
  const groupById=new Map(state.groups.map(g=>[g.id,g]));
  const subjectById=new Map(state.subjects.map(s=>[s.id,s]));
  const fixed=active.map(s=>{const a=assignmentById.get(s.assignment_id);return {day:Number(s.weekday),start:minutes(s.starts_at),end:minutes(s.ends_at),teacher:a?.teacher_membership_id||null,group:s.academic_group_id};});
  const tasks=[];
  for(const a of state.assignments){
   const group=groupById.get(a.academic_group_id),subject=subjectById.get(a.subject_id);
   if(!group||!subject)continue;
   const used=active.filter(s=>s.assignment_id===a.id).length,raw=Number(a.weekly_hours)||0,remaining=raw-used;
   if(remaining<0){state.proposalIssues.push("La asignación "+assignmentLabel(a)+" ya tiene más horas programadas que las horas semanales configuradas.");continue;}
   if(Math.abs(remaining-Math.round(remaining))>.001){state.proposalIssues.push("La asignación "+assignmentLabel(a)+" tiene horas fraccionarias; el generador requiere horas completas.");continue;}
   if(remaining>0)tasks.push({a,group,subject,hours:Math.round(remaining)});
  }
  if(!tasks.length)throw new Error("No hay horas pendientes por programar en las asignaciones activas.");
  if(tasks.reduce((n,t)=>n+t.hours,0)>slots.length*state.groups.length)throw new Error("La carga semanal supera la capacidad total de los grupos y franjas disponibles.");
  const run=seed=>{
   const busy=fixed.map(x=>({...x})),placed=[],dayCounts=new Map(),rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
   const order=tasks.map(t=>({t,k:slots.length/Math.max(1,t.hours)})).sort((x,y)=>x.k-y.k||y.t.hours-x.t.hours);
   for(const {t} of order){
    const usedDays=new Set();
    for(let n=0;n<t.hours;n++){
     const options=[];
     for(const slot of slots){
      const conflict=busy.some(b=>b.day===slot.day&&overlaps(b,slot)&&((b.teacher&&b.teacher===t.a.teacher_membership_id)||b.group===t.a.academic_group_id));
      if(conflict)continue;
      const groupDay=dayCounts.get("g|"+t.a.academic_group_id+"|"+slot.day)||0,teacherDay=dayCounts.get("t|"+t.a.teacher_membership_id+"|"+slot.day)||0;
      const adjacent=busy.some(b=>b.day===slot.day&&b.group===t.a.academic_group_id&&(b.end===slot.start||b.start===slot.end));
      options.push({slot,score:(usedDays.has(slot.day)?40:0)+groupDay*8+teacherDay*5+(adjacent?0:3)+slot.start/10000+rnd()*5});
     }
     options.sort((a,b)=>a.score-b.score);if(!options.length)break;
     const choice=options[0].slot,item={assignment_id:t.a.id,weekday:choice.day,starts_at:clock(choice.start),ends_at:clock(choice.end),start:choice.start,end:choice.end,subject:t.subject.name,group:t.group.name,teacher:t.a.teacher_membership_id};
     placed.push(item);busy.push({day:choice.day,start:choice.start,end:choice.end,teacher:item.teacher,group:t.a.academic_group_id});usedDays.add(choice.day);
     dayCounts.set("g|"+t.a.academic_group_id+"|"+choice.day,(dayCounts.get("g|"+t.a.academic_group_id+"|"+choice.day)||0)+1);
     dayCounts.set("t|"+t.a.teacher_membership_id+"|"+choice.day,(dayCounts.get("t|"+t.a.teacher_membership_id+"|"+choice.day)||0)+1);
    }
   }
   return placed;
  };
  let best=[];for(let i=1;i<=40;i++){const candidate=run(7919+i*104729);if(candidate.length>best.length)best=candidate;if(best.length===tasks.reduce((n,t)=>n+t.hours,0))break;}
  state.proposal=best.sort((a,b)=>a.weekday-b.weekday||a.start-b.start);
  const total=tasks.reduce((n,t)=>n+t.hours,0);
  if(best.length<total)state.proposalIssues.push("Quedaron "+(total-best.length)+" horas sin ubicar por cruces o falta de franjas. Amplía la jornada o revisa las cargas docentes.");
  state.proposalMeta={from,until,total,placed:best.length,complete:best.length===total&&state.proposalIssues.length===0};
 }
 async function saveProposal(){
  if(!state.proposal.length||state.busy)return;state.busy=true;
  try{
   if(!navigator.onLine)throw new Error("Conéctate para guardar la propuesta.");
   const payload=state.proposal.map(p=>{const a=state.assignments.find(x=>x.id===p.assignment_id),g=a&&group(a.academic_group_id);if(!a||!g)throw new Error("Una asignación dejó de estar disponible. Genera la propuesta nuevamente.");return {institution_id:state.institutionId,assignment_id:a.id,academic_group_id:a.academic_group_id,academic_year_id:g.academic_year_id,subject_id:a.subject_id,weekday:p.weekday,starts_at:p.starts_at,ends_at:p.ends_at,room:null,valid_from:state.proposalMeta.from,valid_until:state.proposalMeta.until,schedule_status:"active"};});
   const {error}=await db().from("ania_class_schedules").insert(payload);if(error)throw error;
   state.proposal=[];state.proposalIssues=[];await load();render();note("Propuesta guardada. Se insertaron "+payload.length+" franjas; PostgreSQL volvió a validar los cruces y permisos.");
  }catch(err){note(err.message||"No se pudo guardar la propuesta.",true);}finally{state.busy=false;}
 }


 const normText=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const teacherName=id=>{const m=state.memberships.find(x=>x.id===id);return m?(state.profiles[m.user_id]?.full_name||""):"";};
 const parseImportDay=v=>{const n=normText(v);const map={lunes:1,lun:1,martes:2,mar:2,miercoles:3,mie:3,miércoles:3,jueves:4,jue:4,viernes:5,vie:5,sabado:6,sab:6,domingo:7,dom:7};if(map[n])return map[n];const k=Number(v);return Number.isInteger(k)&&k>=1&&k<=7?k:null;};
 const parseImportTime=v=>{if(typeof v==="number"&&v>=0&&v<1){const mins=Math.round(v*1440);return String(Math.floor(mins/60)).padStart(2,"0")+":"+String(mins%60).padStart(2,"0")+":00";}const s=String(v??"").trim().toLowerCase();let m=s.match(/^(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*(a\.?m\.?|p\.?m\.?)?$/);if(!m)return null;let h=Number(m[1]),min=Number(m[2]),ap=(m[3]||"").replace(/[^ap]/g,"");if(ap==="p"&&h<12)h+=12;if(ap==="a"&&h===12)h=0;if(h>23||min>59)return null;return String(h).padStart(2,"0")+":"+String(min).padStart(2,"0")+":00";};
 async function loadXlsx(){if(window.XLSX)return window.XLSX;await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";s.onload=resolve;s.onerror=()=>reject(new Error("No se pudo cargar el lector de Excel. Puedes intentar con CSV."));document.head.appendChild(s);});if(!window.XLSX)throw new Error("El lector de Excel no quedó disponible.");return window.XLSX;}
 function parseCsv(text){const first=String(text).split(/\r?\n/,1)[0]||"",sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?";":",";const rows=[];let row=[],cell="",quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'&&quoted&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"'){quoted=!quoted;}else if(c===sep&&!quoted){row.push(cell);cell="";}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(cell);if(row.some(x=>String(x).trim()))rows.push(row);row=[];cell="";}else cell+=c;}row.push(cell);if(row.some(x=>String(x).trim()))rows.push(row);return rows;}
 function normalizeImportRows(matrix){
  if(!matrix.length)throw new Error("El archivo no contiene filas para importar.");
  const headers=matrix[0].map(normText),find=(...keys)=>headers.findIndex(h=>keys.some(k=>h===k||h.includes(k)));
  const ci={group:find("grupo","curso"),subject:find("asignatura","materia"),teacher:find("docente","profesor"),day:find("dia","día"),start:find("inicio","hora inicial","desde"),end:find("fin","hora final","hasta"),room:find("aula","salon","espacio"),from:find("vigente desde","fecha inicio","desde fecha"),until:find("vigente hasta","fecha fin","hasta fecha"),assignment:find("assignment id","id asignacion","id asignación")};
  if(ci.day<0||ci.start<0||ci.end<0||ci.group<0||ci.subject<0)throw new Error("Faltan columnas obligatorias: Grupo, Asignatura, Día, Inicio y Fin.");
  const out=[];
  matrix.slice(1).forEach((r,i)=>{if(!r.some(x=>String(x??"").trim()))return;const val=k=>ci[k]>=0?String(r[ci[k]]??"").trim():"";out.push({row:i+2,group:val("group"),subject:val("subject"),teacher:val("teacher"),day:parseImportDay(val("day")),start:parseImportTime(r[ci.start]),end:parseImportTime(r[ci.end]),room:val("room"),from:val("from")||new Date().toISOString().slice(0,10),until:val("until")||null,assignment:val("assignment"),errors:[],assignment_id:null});});
  return out;
 }
 function validateImportRows(rows){
  const normalized=[];
  rows.forEach(r=>{
   if(!r.group)r.errors.push("Falta el grupo.");
   if(!r.subject)r.errors.push("Falta la asignatura.");
   if(!r.day)r.errors.push("Día no reconocido.");
   if(!r.start||!r.end||r.start>=r.end)r.errors.push("Hora inicial/final inválida.");
   if(r.until&&r.until<r.from)r.errors.push("La vigencia final es anterior a la inicial.");
   const groups=state.groups.filter(g=>normText(g.name)===normText(r.group));
   if(groups.length!==1)r.errors.push(groups.length?"El nombre del grupo es ambiguo.":"El grupo no existe en ANIA.");
   const subjects=state.subjects.filter(s=>normText(s.name)===normText(r.subject));
   if(subjects.length!==1)r.errors.push(subjects.length?"La asignatura es ambigua.":"La asignatura no existe en ANIA.");
   if(groups.length===1&&subjects.length===1){
    let matches=state.assignments.filter(a=>a.academic_group_id===groups[0].id&&a.subject_id===subjects[0].id);
    if(r.assignment){matches=matches.filter(a=>a.id===r.assignment);}
    if(r.teacher){matches=matches.filter(a=>normText(teacherName(a.teacher_membership_id))===normText(r.teacher));}
    if(matches.length!==1)r.errors.push(matches.length?"Hay varias asignaciones posibles; agrega el nombre exacto del docente o el ID de asignación.":"No existe una asignación docente activa que coincida con grupo y asignatura.");
    else r.assignment_id=matches[0].id;
   }
   if(r.assignment_id&&r.day&&r.start&&r.end){
    const a=state.assignments.find(x=>x.id===r.assignment_id),g=state.groups.find(x=>x.id===a.academic_group_id);
    r.payload={institution_id:state.institutionId,assignment_id:a.id,academic_group_id:a.academic_group_id,academic_year_id:g.academic_year_id,subject_id:a.subject_id,weekday:r.day,starts_at:r.start,ends_at:r.end,room:r.room||null,valid_from:r.from,valid_until:r.until,schedule_status:"active"};
    const start=minutes(r.start),end=minutes(r.end);
    const overlapExisting=state.schedules.some(s=>s.schedule_status==="active"&&Number(s.weekday)===r.day&&(!r.until||s.valid_from<=r.until)&&(!s.valid_until||s.valid_until>=r.from)&&start<minutes(s.ends_at)&&minutes(s.starts_at)<end&&(s.academic_group_id===a.academic_group_id||state.assignments.some(x=>x.id===s.assignment_id&&x.teacher_membership_id===a.teacher_membership_id)));
    if(overlapExisting)r.errors.push("Cruza con un horario activo existente del grupo o docente.");
    const overlapFile=normalized.some(x=>x.payload&&x.payload.weekday===r.day&&x.payload.valid_from<= (r.until||"9999-12-31")&&(x.payload.valid_until||"9999-12-31")>=r.from&&start<minutes(x.payload.ends_at)&&minutes(x.payload.starts_at)<end&&(x.payload.academic_group_id===a.academic_group_id||state.assignments.some(q=>q.id===x.payload.assignment_id&&q.teacher_membership_id===a.teacher_membership_id)));
    if(overlapFile)r.errors.push("Cruza con otra fila del mismo archivo.");
   }
   normalized.push(r);
  });
  state.importRows=normalized;state.importIssues=normalized.flatMap(r=>r.errors.map(e=>"Fila "+r.row+": "+e));
 }
 async function readImportFile(file){
  const ext=file.name.split(".").pop().toLowerCase();let matrix;
  if(ext==="csv"||ext==="txt"){matrix=parseCsv(await file.text());}
  else if(["xlsx","xls"].includes(ext)){const X=await loadXlsx(),buf=await file.arrayBuffer(),wb=X.read(buf,{type:"array",cellDates:false});const sheet=wb.Sheets[wb.SheetNames[0]];matrix=X.utils.sheet_to_json(sheet,{header:1,raw:false,defval:""});}
  else throw new Error("Formato disponible en esta etapa: Excel (.xlsx/.xls) y CSV (.csv). Word y PDF se habilitarán en la siguiente etapa.");
  const rows=normalizeImportRows(matrix);validateImportRows(rows);render();const ok=rows.filter(x=>!x.errors.length).length;note("Vista previa lista: "+ok+" de "+rows.length+" filas válidas. Ningún dato se ha guardado."); 
 }
 async function saveImported(){
  if(state.busy)return;const rows=state.importRows;if(!rows.length||rows.some(r=>r.errors.length))return;
  state.busy=true;try{if(!navigator.onLine)throw new Error("Conéctate para importar horarios.");const payload=rows.map(r=>r.payload);const {error}=await db().from("ania_class_schedules").insert(payload);if(error)throw error;state.importRows=[];state.importIssues=[];await load();render();note("Importación completada: "+payload.length+" horarios guardados. PostgreSQL validó nuevamente permisos y cruces.");}catch(e){note(e.message||"No se pudo guardar la importación.",true);}finally{state.busy=false;}
 }
 function renderImportPreview(){if(!state.importRows.length)return "";const good=state.importRows.filter(r=>!r.errors.length).length;return '<div style="margin-top:12px;border:1px solid #dce5ec;border-radius:10px;padding:12px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>Vista previa: '+good+'/'+state.importRows.length+' filas válidas</strong><button type="button" data-clear-import style="border:1px solid #dce5ec;border-radius:7px;background:#fff;padding:6px 9px">Descartar</button></div><div style="overflow:auto;margin-top:10px"><table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr><th>Día</th><th>Hora</th><th>Grupo</th><th>Asignatura</th><th>Docente</th><th>Estado</th></tr></thead><tbody>'+state.importRows.map(r=>'<tr style="border-top:1px solid #e4eaf0"><td>'+esc(weekdays[r.day]||"—")+'</td><td>'+esc((r.start||"—").slice(0,5))+'–'+esc((r.end||"—").slice(0,5))+'</td><td>'+esc(r.group)+'</td><td>'+esc(r.subject)+'</td><td>'+esc(r.teacher||"Por asignación")+'</td><td style="color:'+(r.errors.length?"#a33b35":"#24745b")+'">'+(r.errors.length?esc(r.errors.join(" ")).slice(0,180):"Válida")+'</td></tr>').join("")+'</tbody></table></div><button type="button" data-save-import '+(good!==state.importRows.length?'disabled':'')+' style="margin-top:10px;border:0;border-radius:8px;background:#153a5b;color:white;padding:9px 12px" '+(good!==state.importRows.length?'title="Corrige todas las filas antes de importar"':'')+'>Importar '+good+' horarios válidos</button></div>';}


 const teacherMemberships=()=>state.memberships.filter(m=>(m.ania_role_assignments||[]).some(r=>r.role_key==="teacher"&&r.active));
 async function createRule(e){
  e.preventDefault();const fd=new FormData(e.currentTarget),name=String(fd.get("rule_name")||"").trim(),type=String(fd.get("rule_type")),value=String(fd.get("rule_value")||"").trim();
  if(!name||!value){note("Escribe el nombre y el valor de la restricción.",true);return;}
  const config={value,unit:String(fd.get("rule_unit")||""),notes:String(fd.get("rule_notes")||"").trim()};
  const {error}=await db().from("ania_schedule_rules").insert({institution_id:state.institutionId,rule_name:name,rule_type:type,rule_config:config,is_active:true,created_by:auth().user.id});
  if(error){note(error.message,true);return;}await load();render();note("Restricción guardada y activa para esta institución.");
 }
 async function toggleRule(id,active){
  const {error}=await db().from("ania_schedule_rules").update({is_active:active}).eq("id",id).eq("institution_id",state.institutionId);
  if(error){note(error.message,true);return;}await load();render();note(active?"Restricción activada.":"Restricción desactivada.");
 }
 async function createEmergency(e){
  e.preventDefault();const fd=new FormData(e.currentTarget),cause=String(fd.get("cause")||"").trim(),date=String(fd.get("affected_date")||"");
  const absent=fd.getAll("absent_teachers").filter(Boolean);
  if(cause.length<5){note("Describe la causa con al menos cinco caracteres.",true);return;}
  if(!date||!absent.length){note("Indica la fecha y selecciona al menos un docente ausente.",true);return;}
  const {error}=await db().from("ania_schedule_emergencies").insert({institution_id:state.institutionId,cause,affected_date:date,absent_teacher_membership_ids:absent,status:"draft",proposal:{stage:"pending_review"},created_by:auth().user.id});
  if(error){note(error.message,true);return;}await load();render();note("Novedad registrada como borrador. Todavía no modifica ni publica horarios.");
 }
 const assignmentLabel=a=>(subject(a.subject_id)?.name||"Asignatura")+" · "+(group(a.academic_group_id)?.name||"Grupo");
 function render(){
  const todayText=new Date().toISOString().slice(0,10);const rows=state.schedules.filter(s=>(manager()||(s.schedule_status==="active"&&s.valid_from<=todayText&&(!s.valid_until||s.valid_until>=todayText)))&&(state.filter==="all"||String(s.weekday)===state.filter));
  const cards=rows.map(s=>'<article style="display:grid;grid-template-columns:75px minmax(0,1fr) auto;gap:12px;align-items:center;border:1px solid #e4eaf0;border-radius:9px;padding:12px"><div><strong style="font-size:13px">'+esc(weekdays[s.weekday])+'</strong><div style="font-size:11px;color:#53697b">'+esc(String(s.starts_at).slice(0,5))+'–'+esc(String(s.ends_at).slice(0,5))+'</div></div><div><strong style="font-size:13px">'+esc(subject(s.subject_id)?.name||"Asignatura")+'</strong><div style="font-size:11px;color:#68798a">'+esc(group(s.academic_group_id)?.name||"Grupo")+(s.room?" · Aula "+esc(s.room):"")+'</div><div style="font-size:10px;color:#8997a3">Vigencia: '+esc(s.valid_from)+(s.valid_until?" a "+esc(s.valid_until):" · indefinida")+'</div></div><div style="display:grid;gap:6px;justify-items:end"><span class="status">'+(s.schedule_status==="active"?"Activo":"Inactivo")+'</span>'+(manager()&&s.schedule_status==="active"?'<button type="button" data-inactivate="'+esc(s.id)+'" style="border:1px solid #dce5ec;background:#fff;border-radius:7px;padding:6px 8px;font-size:10px">Desactivar</button>':'')+'</div></article>').join("");
  const teacherOptions=teacherMemberships().filter(m=>state.assignments.some(a=>a.teacher_membership_id===m.id)).map(m=>'<option value="'+esc(m.id)+'">'+esc(state.profiles[m.user_id]?.full_name||"Docente sin nombre")+'</option>').join("");
  const assignmentOptionsFor=teacherId=>state.assignments.filter(a=>a.teacher_membership_id===teacherId).map(a=>'<option value="'+esc(a.id)+'">'+esc(assignmentLabel(a))+' · '+esc(a.weekly_hours)+' horas semanales</option>').join("");
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Horarios institucionales</h3><span>Clases por grupo, asignatura y docente</span></div><section class="panel" style="padding:20px"><div id="ania-schedule-message"></div>'+
   (manager()?'<h3 style="margin:3px 0 12px">Programar horario manual</h3>'+(state.assignments.length?'<form id="ania-schedule-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px"><label class="ania-field">Docente<select id="ania-schedule-teacher" required><option value="">Primero selecciona un docente</option>'+teacherOptions+'</select></label><label class="ania-field">Grupo y asignatura asignados<select name="assignment_id" id="ania-schedule-assignment" required disabled><option value="">Selecciona primero el docente</option></select><span id="ania-schedule-workload" style="font-size:11px;color:#53697b">Aquí aparecerán únicamente sus grupos, asignaturas y horas semanales.</span></label><label class="ania-field">Día<select name="weekday" required>'+weekdays.slice(1).map((d,i)=>'<option value="'+(i+1)+'">'+d+'</option>').join("")+'</select></label><label class="ania-field">Hora inicial<input name="starts_at" type="time" required></label><label class="ania-field">Hora final<input name="ends_at" type="time" required></label><label class="ania-field">Aula / espacio<input name="room" maxlength="100" placeholder="Ej. Aula 203"></label><label class="ania-field">Vigente desde<input name="valid_from" type="date" required value="'+new Date().toISOString().slice(0,10)+'"></label><label class="ania-field">Vigente hasta (opcional)<input name="valid_until" type="date"></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px;font-weight:700">Guardar horario</button></form>':'<p class="notice">Primero crea asignaciones docentes activas para programar horarios.</p>')+
   (state.assignments.length?"<div style=\"border-top:1px solid #e4eaf0;margin-top:20px;padding-top:16px\"><h3>Importar horarios desde archivo</h3><p style=\"font-size:12px;color:#68798a\">Carga una plantilla Excel o CSV con las columnas Grupo, Asignatura, Día, Inicio y Fin. También puedes incluir Docente, Aula, Vigente desde y Vigente hasta. Primero se muestra una vista previa; no se guarda nada hasta tu confirmación.</p><label class=\"ania-field\">Archivo Excel o CSV<input id=\"ania-schedule-import-file\" type=\"file\" accept=\".xlsx,.xls,.csv,.txt\"></label><p style=\"font-size:11px;color:#68798a\">Si hay más de una asignación para el mismo grupo y asignatura, incluye el nombre exacto del docente para identificarla.</p>"+renderImportPreview()+"</div>"+'<div style="border-top:1px solid #e4eaf0;margin-top:22px;padding-top:18px"><h3>Generador inteligente de horarios</h3><p style="font-size:12px;color:#68798a">Crea una propuesta a partir de las horas semanales y asignaciones activas. Respeta cruces de docente y grupo; no reemplaza horarios existentes.</p><form id="ania-auto-schedule" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px"><fieldset style="grid-column:1/-1;border:1px solid #e4eaf0;border-radius:9px;padding:10px"><legend style="font-size:12px">Días de clase</legend>'+weekdays.slice(1,7).map((d,i)=>'<label style="display:inline-flex;gap:5px;align-items:center;margin:4px 12px 4px 0;font-size:12px"><input type="checkbox" name="days" value="'+(i+1)+'" '+(i<5?"checked":"")+' >'+d+'</label>').join("")+'</fieldset><label class="ania-field">Inicio de jornada<input name="start" type="time" value="07:00" required></label><label class="ania-field">Fin de jornada<input name="end" type="time" value="13:00" required></label><label class="ania-field">Duración de clase (minutos)<input name="duration" type="number" min="20" max="120" step="5" value="50" required></label><label class="ania-field">Descanso entre clases (minutos)<input name="pause" type="number" min="0" max="60" step="5" value="10"></label><label class="ania-field">Vigente desde<input name="valid_from" type="date" value="'+todayText+'" required></label><label class="ania-field">Vigente hasta (opcional)<input name="valid_until" type="date"></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#247f82;color:#fff;padding:11px;font-weight:700">Generar propuesta de horario</button></form>'+(state.proposal.length?'<div style="margin-top:14px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><strong>Propuesta: '+state.proposalMeta.placed+' de '+state.proposalMeta.total+' horas pendientes</strong><button type="button" data-save-proposal style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:9px 13px" '+(!state.proposalMeta.complete?'disabled title="Resuelve las incidencias antes de guardar"':'')+'>Guardar propuesta</button></div><div style="display:grid;gap:6px;margin-top:10px">'+state.proposal.map(p=>'<div style="display:flex;gap:10px;flex-wrap:wrap;border:1px solid #e4eaf0;border-radius:8px;padding:8px;font-size:12px"><strong>'+esc(weekdays[p.weekday])+' · '+esc(p.starts_at.slice(0,5))+'–'+esc(p.ends_at.slice(0,5))+'</strong><span>'+esc(p.subject)+' · '+esc(p.group)+'</span></div>').join("")+'</div></div>':'')+(state.proposalIssues.length?'<div class="notice" style="margin-top:10px">'+state.proposalIssues.map(x=>'<p>'+esc(x)+'</p>').join("")+'</div>':'')+'</div>':''):'')+
   (manager()?'<div style="border-top:1px solid #e4eaf0;margin-top:22px;padding-top:18px"><h3>Restricciones institucionales</h3><p style="font-size:12px;color:#68798a">Registra condiciones que rectoría y coordinación deben tener en cuenta al organizar los horarios.</p><form id="ania-schedule-rule-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:9px"><label class="ania-field">Nombre de la regla<input name="rule_name" maxlength="120" required placeholder="Ej. Jornada de la mañana"></label><label class="ania-field">Tipo<select name="rule_type"><option value="availability">Disponibilidad</option><option value="workload">Carga docente</option><option value="break">Descanso</option><option value="room">Aulas y espacios</option><option value="day">Días de clase</option><option value="custom">Otra condición</option></select></label><label class="ania-field">Valor o condición<input name="rule_value" maxlength="240" required placeholder="Ej. 7:00 a. m. a 1:00 p. m."></label><label class="ania-field">Unidad (opcional)<input name="rule_unit" maxlength="40" placeholder="Ej. horas, minutos"></label><label class="ania-field" style="grid-column:1/-1">Detalle adicional<textarea name="rule_notes" rows="2" maxlength="500" placeholder="Explica cómo debe aplicarse esta regla"></textarea></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:10px">Guardar restricción</button></form><div style="display:grid;gap:7px;margin-top:12px">'+(state.rules.map(r=>'<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;border:1px solid #e4eaf0;border-radius:8px;padding:9px"><div><strong style="font-size:12px">'+esc(r.rule_name)+'</strong><div style="font-size:11px;color:#68798a">'+esc(r.rule_type)+' · '+esc(r.rule_config?.value||"")+' · '+(r.is_active?"Activa":"Inactiva")+'</div></div><button type="button" data-rule-toggle="'+esc(r.id)+'" data-active="'+(!r.is_active)+'" style="border:1px solid #dce5ec;border-radius:7px;background:#fff;padding:6px 8px;font-size:11px">'+(r.is_active?"Desactivar":"Activar")+'</button></div>').join("")||'<p style="font-size:12px;color:#68798a">Aún no hay restricciones guardadas.</p>')+'</div></div><div style="border-top:1px solid #e4eaf0;margin-top:22px;padding-top:18px"><h3>Horario emergente por ausencia</h3><p style="font-size:12px;color:#68798a">Registra la causa y los docentes ausentes. ANIA guardará la novedad como borrador para revisión; no cambiará horarios publicados automáticamente.</p><form id="ania-emergency-form" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px"><label class="ania-field" style="grid-column:1/-1">Causa de la novedad<textarea name="cause" rows="2" maxlength="1000" required placeholder="Ej. Incapacidad médica, comisión o ausencia imprevista"></textarea></label><label class="ania-field">Fecha afectada<input name="affected_date" type="date" required value="'+todayText+'"></label><label class="ania-field" style="grid-column:1/-1">Docentes ausentes<select name="absent_teachers" multiple size="4" required>' + teacherMemberships().map(m=>'<option value="'+esc(m.id)+'">'+esc(state.profiles[m.user_id]?.full_name||"Docente")+'</option>').join("")+'</select><span style="font-size:10px;color:#68798a">Mantén Ctrl (Windows) para seleccionar más de uno.</span></label><button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#247f82;color:#fff;padding:10px">Registrar novedad y preparar revisión</button></form><div style="display:grid;gap:7px;margin-top:12px">'+(state.emergencies.map(x=>'<div style="border:1px solid #e4eaf0;border-radius:8px;padding:9px"><strong style="font-size:12px">'+esc(x.affected_date)+' · '+esc(x.status==="draft"?"Borrador":x.status==="published"?"Publicado":"Cancelado")+'</strong><div style="font-size:11px;color:#68798a">'+esc(x.cause)+' · '+(x.absent_teacher_membership_ids||[]).length+' docente(s) ausente(s)</div></div>').join("")||'<p style="font-size:12px;color:#68798a">No hay novedades registradas.</p>')+'</div></div>':'')+
   '<div class="sectionhead" style="margin:22px 0 10px"><h3>Horario semanal</h3><span>'+rows.length+' franjas visibles</span></div><label class="ania-field" style="max-width:230px">Filtrar por día<select id="ania-schedule-filter"><option value="all">Toda la semana</option>'+weekdays.slice(1).map((d,i)=>'<option value="'+(i+1)+'" '+(state.filter===String(i+1)?"selected":"")+'>'+d+'</option>').join("")+'</select></label><div style="display:grid;gap:8px;margin-top:12px">'+(cards||'<p style="font-size:13px;color:#68798a">No hay horarios registrados para mostrar.</p>')+'</div></section><p class="notice">El servidor impide cruces de horario para el mismo grupo o docente. La vigencia y los permisos se validan al guardar; los cambios no se aceptan solo por el estado visual del formulario.</p>';
  host.querySelector("#ania-schedule-filter")?.addEventListener("change",e=>{state.filter=e.target.value;render();});
  host.querySelector("#ania-schedule-import-file")?.addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{await readImportFile(f);}catch(err){note(err.message||"No se pudo leer el archivo.",true);}});
  host.querySelector("[data-save-import]")?.addEventListener("click",saveImported);
  host.querySelector("[data-clear-import]")?.addEventListener("click",()=>{state.importRows=[];state.importIssues=[];render();});
  host.querySelector("#ania-schedule-teacher")?.addEventListener("change",e=>{
   const teacherId=e.target.value,select=host.querySelector("#ania-schedule-assignment"),info=host.querySelector("#ania-schedule-workload");
   if(!select)return;
   const rows=state.assignments.filter(a=>a.teacher_membership_id===teacherId);
   select.innerHTML='<option value="">Selecciona grupo y asignatura</option>'+assignmentOptionsFor(teacherId);
   select.disabled=!rows.length;
   if(info)info.textContent=rows.length?rows.map(a=>(group(a.academic_group_id)?.name||"Grupo")+" · "+(subject(a.subject_id)?.name||"Asignatura")+": "+a.weekly_hours+" horas semanales").join(" | "):"Este docente no tiene asignaciones académicas activas registradas.";
  });
  host.querySelector("#ania-schedule-form")?.addEventListener("submit",create);
  host.querySelector("#ania-schedule-rule-form")?.addEventListener("submit",createRule);
  host.querySelectorAll("[data-rule-toggle]").forEach(b=>b.addEventListener("click",()=>toggleRule(b.dataset.ruleToggle,b.dataset.active==="true")));
  host.querySelector("#ania-emergency-form")?.addEventListener("submit",createEmergency);
  host.querySelector("#ania-auto-schedule")?.addEventListener("submit",e=>{e.preventDefault();try{generateProposal(e.currentTarget);render();note("Propuesta calculada. Revisa todas las franjas antes de guardarlas.");}catch(err){note(err.message,true);}});
  host.querySelector("[data-save-proposal]")?.addEventListener("click",saveProposal);
  host.querySelectorAll("[data-inactivate]").forEach(b=>b.addEventListener("click",()=>inactivate(b.dataset.inactivate)));
 }
 async function create(e){
  e.preventDefault();if(state.busy)return;state.busy=true;const form=e.currentTarget,b=form.querySelector("button");b.disabled=true;b.textContent="Guardando…";
  try{
   const fd=new FormData(form),a=state.assignments.find(x=>x.id===String(fd.get("assignment_id"))),g=a&&group(a.academic_group_id);
   if(!a||!g)throw new Error("La asignación seleccionada no está disponible.");
   const start=String(fd.get("starts_at")),end=String(fd.get("ends_at")),from=String(fd.get("valid_from")),until=String(fd.get("valid_until")||"");
   if(start>=end)throw new Error("La hora final debe ser posterior a la inicial.");
   if(until&&until<from)throw new Error("La fecha final no puede ser anterior a la inicial.");
   const {error}=await db().from("ania_class_schedules").insert({institution_id:state.institutionId,assignment_id:a.id,academic_group_id:a.academic_group_id,academic_year_id:g.academic_year_id,subject_id:a.subject_id,weekday:Number(fd.get("weekday")),starts_at:start,ends_at:end,room:String(fd.get("room")||"").trim()||null,valid_from:from,valid_until:until||null,schedule_status:"active"});
   if(error)throw error;await load();render();note("Horario guardado correctamente.");
  }catch(err){note(err.message||"No se pudo guardar el horario.",true);}finally{state.busy=false;}
 }
 async function inactivate(id){
  if(!navigator.onLine){note("Conéctate para modificar horarios.",true);return;}
  const {error}=await db().from("ania_class_schedules").update({schedule_status:"inactive"}).eq("id",id);
  if(error){note(error.message,true);return;}await load();render();note("Horario desactivado.");
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para consultar horarios.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!roles().some(r=>["platform_admin","institution_admin","academic_coordinator","teacher","student"].includes(r))){host.innerHTML='<div class="notice">Tu rol no tiene acceso a horarios.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar los horarios.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="horarios")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="horarios"]'))draw();
})();