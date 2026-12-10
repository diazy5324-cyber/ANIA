/* ANIA · instrumentos imprimibles y hojas de respuesta sin exponer claves. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const state={institutionId:null,exams:[],groups:[],subjects:[],items:[],questions:[],selectedId:"",busy:false};
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const roles=()=>auth()?.roles||[],canRead=()=>roles().some(r=>["teacher","academic_coordinator","institution_admin","platform_admin"].includes(r));
 const note=(s,bad=false)=>{const n=host.querySelector("#ania-print-message");if(n)n.innerHTML='<p role="status" style="font-size:12px;color:'+(bad?"#a33b35":"#24745b")+'">'+esc(s)+'</p>';};
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona una institución.");
  state.institutionId=x.activeInstitutionId;
  const [ex,gr,su]=await Promise.all([
   db().from("ania_mock_exams").select("id,title,description,assignment_id,academic_group_id,subject_id,academic_year_id,duration_minutes,exam_status,available_from,available_to,created_at").eq("institution_id",state.institutionId).eq("exam_status","published").order("created_at",{ascending:false}),
   db().from("ania_academic_groups").select("id,name").eq("institution_id",state.institutionId),
   db().from("ania_subjects").select("id,name").eq("institution_id",state.institutionId)
  ]);
  for(const q of [ex,gr,su])if(q.error)throw q.error;
  state.exams=ex.data||[];state.groups=gr.data||[];state.subjects=su.data||[];
  if(!state.exams.some(e=>e.id===state.selectedId))state.selectedId=state.exams[0]?.id||"";
  await loadItems();
 }
 async function loadItems(){
  state.items=[];state.questions=[];if(!state.selectedId)return;
  const q=await db().from("ania_mock_exam_items").select("id,exam_id,question_id,position,points").eq("institution_id",state.institutionId).eq("exam_id",state.selectedId).order("position");
  if(q.error)throw q.error;state.items=q.data||[];
  if(!state.items.length)return;
  const ids=state.items.map(x=>x.question_id);
  const r=await db().from("ania_questions").select("id,question_type,prompt,options").eq("institution_id",state.institutionId).in("id",ids).eq("question_status","published");
  if(r.error)throw r.error;state.questions=r.data||[];
  if(state.questions.length!==ids.length)throw new Error("El instrumento contiene preguntas que ya no están disponibles o publicadas. Revisa el simulacro antes de imprimir.");
 }
 function render(){
  const exam=state.exams.find(e=>e.id===state.selectedId),opts=state.exams.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===state.selectedId?"selected":"")+'>'+esc(e.title)+'</option>').join("");
  const group=state.groups.find(x=>x.id===exam?.academic_group_id)?.name||"Grupo",subject=state.subjects.find(x=>x.id===exam?.subject_id)?.name||"Asignatura";
  const count=state.items.length,types=state.questions.reduce((a,q)=>(a[q.question_type]=(a[q.question_type]||0)+1,a),{});
  host.innerHTML='<div class="sectionhead" style="margin-top:25px"><h3>Instrumentos imprimibles</h3><span>Pruebas, cuadernillos y hojas de respuesta</span></div><section class="panel" style="padding:20px"><div id="ania-print-message"></div><label class="ania-field" style="max-width:650px">Simulacro publicado<select id="ania-print-exam"><option value="">Selecciona una prueba…</option>'+opts+'</select></label>'+(exam?'<div style="border:1px solid #e4eaf0;border-radius:11px;padding:14px;margin-top:14px"><strong>'+esc(exam.title)+'</strong><div style="font-size:12px;color:#68798a">'+esc(group)+' · '+esc(subject)+' · '+exam.duration_minutes+' minutos · '+count+' preguntas</div><p style="font-size:13px;color:#53697b">'+esc(exam.description)+'</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="ania-print-booklet" type="button" style="border:0;border-radius:8px;background:#153a5b;color:white;padding:10px 13px;font-weight:700">Imprimir cuadernillo</button><button id="ania-print-sheet" type="button" style="border:1px solid #dce5ec;border-radius:8px;background:white;color:#245b88;padding:10px 13px;font-weight:700">Imprimir hoja de respuestas</button></div><div style="font-size:11px;color:#68798a;margin-top:10px">Tipos: '+Object.entries(types).map(([k,v])=>esc(({single_choice:"Selección única",multiple_choice:"Selección múltiple",true_false:"V/F",short_answer:"Respuesta corta"}[k]||k))+": "+v).join(" · ")+'</div></div>':'<p style="font-size:13px;color:#68798a;margin-top:14px">No hay simulacros publicados disponibles para impresión.</p>')+'</section><p class="notice">La impresión contiene únicamente preguntas y opciones publicadas. Las claves de respuesta y explicaciones nunca se consultan ni se incluyen en el cuadernillo ni en la hoja entregada al estudiante. La calificación de hojas fotografiadas requiere un módulo de captura y revisión docente independiente.</p>';
  host.querySelector("#ania-print-exam")?.addEventListener("change",async e=>{state.selectedId=e.target.value;try{await loadItems();render();}catch(err){note(err.message,true);}});
  host.querySelector("#ania-print-booklet")?.addEventListener("click",()=>printDocument("booklet"));
  host.querySelector("#ania-print-sheet")?.addEventListener("click",()=>printDocument("sheet"));
 }
 function openPrintWindow(title,body){
  const w=window.open("","_blank","noopener,noreferrer");if(!w){note("El navegador bloqueó la ventana. Permite ventanas emergentes para imprimir.",true);return;}
  const html='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>@page{size:letter;margin:16mm}*{box-sizing:border-box}body{font:12px/1.5 Arial,sans-serif;color:#111;margin:0}.head{text-align:center;border-bottom:2px solid #243c50;padding-bottom:12px;margin-bottom:16px}.head h1{font-size:18px;margin:3px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.line{border-bottom:1px solid #444;min-height:23px}.question{break-inside:avoid;margin:0 0 17px}.question strong{display:block;margin-bottom:5px}.option{margin:3px 0 3px 14px}.small{font-size:10px;color:#444}.answer-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:9px 18px}.answer-row{display:flex;align-items:center;gap:8px;break-inside:avoid;border-bottom:1px dotted #bbb;padding:5px 0}.bubble{display:inline-block;width:17px;height:17px;border:1px solid #222;border-radius:50%;text-align:center;line-height:16px;font-size:9px;margin-right:5px}.shortline{height:25px;border-bottom:1px solid #999;margin:5px 0}.footer{margin-top:20px;border-top:1px solid #bbb;padding-top:8px;font-size:9px;color:#555}@media print{button{display:none}}</style></head><body>'+body+'<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),300));<\/script></body></html>';
  w.document.open();w.document.write(html);w.document.close();
 }
 function printDocument(mode){
  const exam=state.exams.find(e=>e.id===state.selectedId);if(!exam||!state.items.length){note("Selecciona un simulacro que tenga preguntas publicadas.",true);return;}
  const group=state.groups.find(x=>x.id===exam.academic_group_id)?.name||"Grupo",subject=state.subjects.find(x=>x.id===exam.subject_id)?.name||"Asignatura";
  const head='<header class="head"><div class="small">INSTITUCIÓN EDUCATIVA · ANIA</div><h1>'+esc(exam.title)+'</h1><div>'+esc(subject)+' · '+esc(group)+'</div><div class="small">Duración: '+exam.duration_minutes+' minutos</div></header><div class="meta"><div>Nombre: <span class="line"></span></div><div>Documento: <span class="line"></span></div><div>Grupo: '+esc(group)+'</div><div>Fecha: <span class="line"></span></div></div>';
  if(mode==="booklet"){
   const questions=state.items.map((item,index)=>{
    const q=state.questions.find(x=>x.id===item.question_id);if(!q)return "";
    const options=Array.isArray(q.options)?q.options:[];
    const opts=options.map(o=>'<div class="option">'+esc(o.id)+'. '+esc(o.text)+'</div>').join("");
    const answer=q.question_type==="short_answer"?'<div class="shortline"></div><div class="shortline"></div><div class="shortline"></div>':q.question_type==="true_false"?'<div class="option">A. Verdadero　 B. Falso</div>':opts;
    return '<section class="question"><strong>'+String(index+1)+'. '+esc(q.prompt)+'</strong>'+answer+'</section>';
   }).join("");
   openPrintWindow(exam.title+" · Cuadernillo",head+'<main>'+questions+'</main><div class="footer">Responde en la hoja de respuestas cuando el tipo de pregunta lo permita. No escribas en los márgenes.</div>');
  }else{
   const rows=state.items.map((item,index)=>{
    const q=state.questions.find(x=>x.id===item.question_id);if(!q)return "";
    const options=Array.isArray(q.options)?q.options:[];
    const marks=q.question_type==="true_false"?["V","F"]:q.question_type==="short_answer"?[]:options.map(o=>o.id);
    const cells=marks.length?marks.map(m=>'<span class="bubble">'+esc(m)+'</span>').join(""):'<span style="display:inline-block;width:82%;border-bottom:1px solid #555;height:20px"></span>';
    return '<div class="answer-row"><strong style="width:28px">'+(index+1)+'.</strong><div>'+cells+'</div></div>';
   }).join("");
   openPrintWindow(exam.title+" · Hoja de respuestas",head+'<h3 style="font-size:13px">Marca una sola respuesta, salvo que la pregunta indique selección múltiple.</h3><div class="answer-grid">'+rows+'</div><div class="footer">Rellena completamente el círculo elegido. Evita tachones y marcas fuera de los espacios.</div>');
  }
 }
 async function draw(){
  const c=auth(),x=snap();if(!c?.ready){host.innerHTML='<div class="notice">Validando sesión…</div>';return;}
  if(!c.user){host.innerHTML='<div class="notice">Inicia sesión para preparar instrumentos.</div>';return;}
  if(c.error){host.innerHTML='<div class="notice">No se pudieron validar tus permisos.</div>';return;}
  if(!canRead()){host.innerHTML='<div class="notice">Tu rol no tiene acceso a instrumentos imprimibles.</div>';return;}
  if(!x?.activeInstitutionId){host.innerHTML='<div class="notice">Selecciona una institución.</div>';return;}
  try{await load();render();}catch(e){host.innerHTML='<div class="notice">'+esc(e.message||"No se pudieron cargar instrumentos.")+'</div>';}
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="instrumentos")draw();});
 window.addEventListener("ania:authorization",()=>{if(document.querySelector('.navitem.active[data-view="instrumentos"]'))draw();});
 window.addEventListener("ania:core:institution-context",()=>{if(document.querySelector('.navitem.active[data-view="instrumentos"]'))draw();});
 if(document.querySelector('.navitem.active[data-view="instrumentos"]'))draw();
})();