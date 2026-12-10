/* ANIA · docentes y asignaciones
   Prototipo local: no crea usuarios ni guarda datos académicos oficiales. */
(() => {
 const host=document.getElementById("ania-workspace"); if(!host)return;
 const state={tab:"docentes",teachers:[{name:"Docente de ejemplo",subject:"Matemáticas",status:"Pendiente de vinculación"}],assignments:[{teacher:"Docente de ejemplo",subject:"Matemáticas",group:"6-A",hours:"4"}]};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const tabs=[["docentes","Directorio docente"],["asignaciones","Asignaciones"],["carga","Carga académica"]];
 function draw(){
  const isTeachers=state.tab==="docentes";
  const rows=isTeachers?state.teachers:state.assignments;
  host.innerHTML=`
   <div class="sectionhead" style="margin-top:25px"><h3>Docentes y asignaciones</h3><span>Gestión del equipo pedagógico</span></div>
   <section class="panel" style="padding:20px">
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px">
     ${tabs.map(t=>`<button type="button" data-tab="${t[0]}" style="border:1px solid ${state.tab===t[0]?"#245b88":"#e4eaf0"};background:${state.tab===t[0]?"#eaf3f8":"#fff"};color:#29465f;border-radius:9px;padding:9px 13px;cursor:pointer;font-size:12px;font-weight:700">${t[1]}</button>`).join("")}
    </div>
    <div class="eyebrow">${isTeachers?"Equipo docente":state.tab==="asignaciones"?"Distribución pedagógica":"Resumen de horas"}</div>
    <h3 style="margin:5px 0 15px;font-size:20px">${isTeachers?"Directorio de docentes":state.tab==="asignaciones"?"Asignar áreas y grupos":"Carga académica por docente"}</h3>
    <form id="ania-teacher-form" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:end">
     ${isTeachers?`
      <label style="font-size:11px;color:#53697b">Nombre del docente<input name="name" required maxlength="90" placeholder="Nombre para el borrador" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="font-size:11px;color:#53697b">Área principal<input name="subject" required maxlength="80" placeholder="Ej. Ciencias naturales" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
     `: `
      <label style="font-size:11px;color:#53697b">Docente<input name="teacher" required maxlength="90" placeholder="Docente del borrador" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="font-size:11px;color:#53697b">Área o asignatura<input name="subject" required maxlength="80" placeholder="Ej. Matemáticas" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="font-size:11px;color:#53697b">Grupo<input name="group" required maxlength="20" placeholder="Ej. 7-B" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
      <label style="font-size:11px;color:#53697b">Horas semanales<input name="hours" type="number" min="1" max="40" required placeholder="4" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
     `}
     <button type="submit" style="grid-column:1/-1;border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px 15px;font-weight:700;cursor:pointer">Añadir al borrador</button>
    </form>
    <div style="display:flex;justify-content:space-between;align-items:center;margin:22px 0 9px"><strong style="font-size:13px">${isTeachers?"Docentes de ejemplo y borradores":state.tab==="asignaciones"?"Asignaciones de ejemplo y borradores":"Detalle de carga por asignación"}</strong><span style="font-size:11px;color:#68798a">${rows.length} registros</span></div>
    <div style="display:grid;gap:8px">
     ${rows.map((r,i)=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid #e4eaf0;border-radius:10px;padding:12px 14px"><div><strong style="font-size:13px">${esc(isTeachers?r.name:r.teacher)}</strong><div style="font-size:11px;color:#68798a;margin-top:2px">${esc(isTeachers?r.subject:`${r.subject} · Grupo ${r.group} · ${r.hours} horas/semana`)}</div>${isTeachers?`<span class="status">${esc(r.status)}</span>`:""}</div><button type="button" data-remove="${i}" style="border:1px solid #e4eaf0;background:#fff;color:#8b5360;border-radius:7px;padding:6px 9px;cursor:pointer;font-size:11px">Quitar</button></div>`).join("")}
    </div>
   </section>
   <div class="notice"><strong>Seguridad:</strong> vincular una cuenta real requerirá invitación verificada, membresía institucional activa y aceptación del docente. La asignación oficial deberá comprobar que el grupo, la institución y la carga pertenecen al mismo ámbito autorizado. Estos borradores no se guardan.</div>
   <div class="sectionhead"><h3>Controles que tendrá la versión operativa</h3><span>Antes de activar datos reales</span></div>
   <div class="modules">
    <article class="module"><div class="moduleicon">✓</div><div><h4>Invitación verificada</h4><p>El docente acepta su vinculación desde un correo verificado.</p></div></article>
    <article class="module"><div class="moduleicon">⌖</div><div><h4>Asignación por institución</h4><p>Solo se asignan grupos y materias de la institución autorizada.</p></div></article>
    <article class="module"><div class="moduleicon">◷</div><div><h4>Control de carga</h4><p>Validación de horas, cruces y duplicados antes de publicar.</p></div></article>
   </div>`;
  host.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{state.tab=b.dataset.tab;draw();}));
  host.querySelector("#ania-teacher-form").addEventListener("submit",e=>{
   e.preventDefault();const f=new FormData(e.currentTarget);
   if(isTeachers)state.teachers.push({name:String(f.get("name")).trim(),subject:String(f.get("subject")).trim(),status:"Borrador local"});
   else state.assignments.push({teacher:String(f.get("teacher")).trim(),subject:String(f.get("subject")).trim(),group:String(f.get("group")).trim(),hours:String(f.get("hours"))});
   draw();
  });
  host.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{rows.splice(Number(b.dataset.remove),1);draw();}));
 }
 window.addEventListener("ania:view",e=>{if(e.detail?.view==="docentes")draw();});
})();
