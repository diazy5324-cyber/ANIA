/* ANIA · gestión académica
   Diseño de áreas, asignaturas y planificación en borrador local. */
(() => {
 const host=document.getElementById("ania-workspace"); if(!host)return;
 const state={tab:"asignaturas",subjects:[
  {area:"Matemáticas",name:"Matemáticas",grade:"6°",hours:4,period:"Anual"},
  {area:"Lenguaje",name:"Lengua castellana",grade:"6°",hours:4,period:"Anual"}
 ],plans:[]};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const tabs=[["asignaturas","Áreas y asignaturas"],["plan","Planificación curricular"],["intensidad","Intensidad horaria"]];
 function draw(){
  const subjectMode=state.tab!=="plan", rows=subjectMode?state.subjects:state.plans;
  host.innerHTML=`
   <div class="sectionhead" style="margin-top:25px"><h3>Gestión académica</h3><span>Diseño curricular institucional</span></div>
   <section class="panel" style="padding:20px">
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px">
     ${tabs.map(t=>`<button type="button" data-tab="${t[0]}" style="border:1px solid ${state.tab===t[0]?"#245b88":"#e4eaf0"};background:${state.tab===t[0]?"#eaf3f8":"#fff"};color:#29465f;border-radius:9px;padding:9px 13px;cursor:pointer;font-size:12px;font-weight:700">${t[1]}</button>`).join("")}
    </div>
    <div class="eyebrow">Organización del currículo</div>
    <h3 style="margin:5px 0 15px;font-size:20px">${state.tab==="plan"?"Planeación y competencias":state.tab==="intensidad"?"Intensidad horaria semanal":"Catálogo de áreas y asignaturas"}</h3>
    <form id="ania-academic-form" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end">
     ${subjectMode?`
      <label style="font-size:11px;color:#53697b">Área<input name="area" required maxlength="70" placeholder="Ej. Ciencias naturales" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="font-size:11px;color:#53697b">Asignatura<input name="name" required maxlength="70" placeholder="Ej. Biología" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="font-size:11px;color:#53697b">Grado<input name="grade" required maxlength="20" placeholder="Ej. 8°" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="font-size:11px;color:#53697b">Horas semanales<input name="hours" type="number" min="1" max="20" required placeholder="4" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
     `: `
      <label style="font-size:11px;color:#53697b">Área o asignatura<input name="subject" required maxlength="90" placeholder="Ej. Matemáticas - 6°" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="font-size:11px;color:#53697b">Periodo<input name="period" required maxlength="30" placeholder="Ej. Periodo 1" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="grid-column:1/-1;font-size:11px;color:#53697b">Competencia o propósito de aprendizaje<textarea name="goal" required maxlength="500" rows="3" placeholder="Describe el aprendizaje que se espera desarrollar..." style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px;resize:vertical"></textarea></label>
     `}
     <button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px 15px;font-weight:700;cursor:pointer">Añadir al borrador</button>
    </form>
    <div style="display:flex;justify-content:space-between;align-items:center;margin:22px 0 9px"><strong style="font-size:13px">${state.tab==="plan"?"Planeaciones registradas en este borrador":"Asignaturas registradas en este borrador"}</strong><span style="font-size:11px;color:#68798a">${rows.length} registros</span></div>
    <div style="display:grid;gap:8px">
     ${rows.map((r,i)=>`<div style="border:1px solid #e4eaf0;border-radius:10px;padding:12px 14px;display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><div><strong style="font-size:13px">${esc(subjectMode?r.name:r.subject)}</strong><div style="font-size:11px;color:#68798a;margin-top:3px">${esc(subjectMode?`${r.area} · Grado ${r.grade} · ${r.hours} horas/semana`:`${r.period} · ${r.goal}`)}</div></div><button type="button" data-remove="${i}" style="border:1px solid #e4eaf0;background:#fff;color:#8b5360;border-radius:7px;padding:6px 9px;cursor:pointer;font-size:11px">Quitar</button></div>`).join("")}
    </div>
   </section>
   <div class="notice"><strong>Validación prevista:</strong> no se publicará un plan de estudios hasta confirmar que los grados existen en la estructura institucional, que no hay asignaturas duplicadas y que la suma de horas respeta la intensidad aprobada. Los datos actuales son ejemplos y borradores temporales.</div>
   <div class="sectionhead"><h3>Próximos controles del módulo</h3><span>Antes de publicar el plan oficial</span></div>
   <div class="modules">
    <article class="module"><div class="moduleicon">◎</div><div><h4>Coherencia curricular</h4><p>Áreas, asignaturas, competencias, estándares y evidencias relacionadas.</p></div></article>
    <article class="module"><div class="moduleicon">◷</div><div><h4>Horas y periodos</h4><p>Validación de intensidad por grado, jornada y calendario.</p></div></article>
    <article class="module"><div class="moduleicon">✓</div><div><h4>Aprobación institucional</h4><p>Revisión y publicación por personal con atribuciones verificadas.</p></div></article>
   </div>`;
  host.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{state.tab=b.dataset.tab;draw();}));
  host.querySelector("#ania-academic-form").addEventListener("submit",e=>{
   e.preventDefault();const f=new FormData(e.currentTarget);
   if(subjectMode){
    const row={area:String(f.get("area")).trim(),name:String(f.get("name")).trim(),grade:String(f.get("grade")).trim(),hours:Number(f.get("hours")),period:"Anual"};
    if(state.subjects.some(s=>s.name.toLowerCase()===row.name.toLowerCase()&&s.grade.toLowerCase()===row.grade.toLowerCase())){alert("Ya existe esa asignatura para el grado indicado en este borrador.");return;}
    state.subjects.push(row);
   } else state.plans.push({subject:String(f.get("subject")).trim(),period:String(f.get("period")).trim(),goal:String(f.get("goal")).trim()});
   draw();
  });
  host.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{rows.splice(Number(b.dataset.remove),1);draw();}));
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="academico")draw();});
})();
