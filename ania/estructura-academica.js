/* ANIA · estructura académica
   Prototipo interactivo local. Los cambios viven solo en memoria del navegador;
   no se envían a Supabase ni representan registros oficiales. */
(() => {
  const host = document.getElementById("ania-workspace");
  if (!host) return;
  const state = {
    tab:"sedes",
    rows:{
      sedes:[{name:"Sede principal",detail:"Sede de referencia · ejemplo"}],
      niveles:[{name:"Básica primaria",detail:"1° a 5° · ejemplo"},{name:"Básica secundaria",detail:"6° a 9° · ejemplo"},{name:"Media",detail:"10° y 11° · ejemplo"}],
      jornadas:[{name:"Mañana",detail:"Horario por definir"},{name:"Tarde",detail:"Horario por definir"}],
      grupos:[{name:"6-A",detail:"Grado 6° · jornada mañana · ejemplo"},{name:"10-A",detail:"Grado 10° · jornada mañana · ejemplo"}],
      periodos:[{name:"Periodo 1",detail:"Fechas pendientes de configurar"},{name:"Periodo 2",detail:"Fechas pendientes de configurar"}]
    }
  };
  const tabs=[
    ["sedes","Sedes","⌂"],["niveles","Niveles y grados","▦"],["jornadas","Jornadas","◷"],["grupos","Grupos","♙"],["periodos","Periodos","▤"]
  ];
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function draw(){
    const active=tabs.find(t=>t[0]===state.tab);
    const rows=state.rows[state.tab];
    host.innerHTML=`
      <div class="sectionhead" style="margin-top:25px"><h3>Estructura académica</h3><span>Diseño y organización institucional</span></div>
      <section class="panel" style="padding:20px">
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:20px" role="tablist" aria-label="Componentes de estructura académica">
          ${tabs.map(t=>`<button type="button" data-tab="${t[0]}" aria-selected="${state.tab===t[0]}" style="border:1px solid ${state.tab===t[0]?"#245b88":"#e4eaf0"};background:${state.tab===t[0]?"#eaf3f8":"#fff"};color:${state.tab===t[0]?"#153a5b":"#53697b"};border-radius:9px;padding:9px 13px;cursor:pointer;font-size:12px;font-weight:700">${t[2]} &nbsp; ${t[1]}</button>`).join("")}
        </div>
        <div class="eyebrow">Componente seleccionado</div>
        <h3 style="margin:5px 0 4px;font-size:20px">${active[1]}</h3>
        <p style="margin:0 0 17px;color:#68798a;font-size:13px">${description(state.tab)}</p>
        <form id="ania-structure-form" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:9px;align-items:end">
          <label style="font-size:11px;color:#53697b">Nombre<input name="name" required maxlength="80" placeholder="${placeholder(state.tab)}" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
          <label style="font-size:11px;color:#53697b">Detalle<input name="detail" maxlength="120" placeholder="${detailPlaceholder(state.tab)}" style="display:block;width:100%;margin-top:5px;padding:10px;border:1px solid #dce5ec;border-radius:8px"></label>
          <button type="submit" style="border:0;border-radius:8px;background:#153a5b;color:#fff;padding:11px 15px;font-weight:700;cursor:pointer">Añadir borrador</button>
        </form>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:22px 0 9px"><strong style="font-size:13px">Elementos de ejemplo y borradores</strong><span style="font-size:11px;color:#68798a">${rows.length} elementos</span></div>
        <div style="display:grid;gap:8px">
          ${rows.map((r,i)=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid #e4eaf0;border-radius:10px;padding:12px 14px"><div><strong style="font-size:13px">${esc(r.name)}</strong><div style="font-size:11px;color:#68798a;margin-top:2px">${esc(r.detail||"Sin detalle")}</div></div><button type="button" data-remove="${i}" aria-label="Quitar ${esc(r.name)} del borrador" style="border:1px solid #e4eaf0;background:#fff;color:#8b5360;border-radius:7px;padding:6px 9px;cursor:pointer;font-size:11px">Quitar</button></div>`).join("")}
        </div>
      </section>
      <div class="notice"><strong>Modo de demostración:</strong> puedes añadir y quitar elementos para explorar la organización. Estos cambios solo permanecen mientras esta página esté abierta; no se guardan en el servidor ni constituyen información institucional oficial.</div>
      <div class="sectionhead"><h3>Reglas de diseño del módulo</h3><span>Validaciones previstas</span></div>
      <div class="modules">
        <article class="module"><div class="moduleicon">1</div><div><h4>Jerarquía coherente</h4><p>Institución → sede → nivel → grado → grupo, con relaciones verificadas.</p></div></article>
        <article class="module"><div class="moduleicon">2</div><div><h4>Periodos sin solapamientos</h4><p>Fechas y calendario validados antes de publicar el año lectivo.</p></div></article>
        <article class="module"><div class="moduleicon">3</div><div><h4>Trazabilidad</h4><p>Cambios oficiales con autor, fecha, institución y auditoría en servidor.</p></div></article>
      </div>`;
    host.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{state.tab=b.dataset.tab;draw();}));
    host.querySelector("#ania-structure-form").addEventListener("submit",e=>{
      e.preventDefault();const data=new FormData(e.currentTarget);
      const name=String(data.get("name")||"").trim();const detail=String(data.get("detail")||"").trim();
      if(!name)return;
      state.rows[state.tab].push({name,detail});draw();
    });
    host.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{state.rows[state.tab].splice(Number(b.dataset.remove),1);draw();}));
  }
  function description(k){return ({sedes:"Organiza las sedes y sus espacios físicos dentro de una misma institución.",niveles:"Define niveles educativos y sus grados asociados.",jornadas:"Registra jornadas y posteriormente sus franjas horarias.",grupos:"Organiza los grupos por grado, sede y jornada.",periodos:"Define periodos lectivos y fechas del calendario escolar."})[k];}
  function placeholder(k){return ({sedes:"Ej. Sede principal",niveles:"Ej. Educación media",jornadas:"Ej. Jornada mañana",grupos:"Ej. 8-B",periodos:"Ej. Periodo 1"})[k];}
  function detailPlaceholder(k){return ({sedes:"Dirección o identificación interna",niveles:"Grados que comprende",jornadas:"Horario de referencia",grupos:"Grado · sede · jornada",periodos:"Fechas de inicio y cierre"})[k];}
  window.addEventListener("ania:view",e=>{if(e.detail?.view==="estructura")draw();});
})();
