/* ANIA · directorio público de instituciones.
 * Solo lee campos del directorio cubiertos por políticas SELECT públicas verificadas.
 * Nunca lee perfiles, estudiantes, cursos, matrículas ni suscripciones.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const host = document.getElementById("ania-workspace");
if (!host) throw new Error("No se encontró el espacio de trabajo de ANIA.");

const panel = document.createElement("section");
panel.id = "ania-institutions";
panel.className = "panel";
panel.hidden = true;
panel.style.cssText = "padding:20px;margin-top:16px";
panel.innerHTML = `
  <div class="sectionhead" style="margin:0 0 14px"><h3>Directorio de instituciones</h3><span id="ania-directory-count">Directorio público</span></div>
  <form id="ania-directory-form" style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:14px">
    <input id="ania-directory-query" type="search" maxlength="100" placeholder="Nombre de institución o código DANE" aria-label="Buscar institución" style="flex:1;min-width:220px;padding:11px;border:1px solid #dce5ec;border-radius:9px;font:inherit">
    <button type="submit" style="padding:10px 16px;border:0;border-radius:9px;background:#153a5b;color:#fff;font-weight:700;cursor:pointer">Buscar</button>
    <button id="ania-directory-clear" type="button" style="padding:10px 14px;border:1px solid #dce5ec;border-radius:9px;background:#fff;color:#245b88;cursor:pointer">Limpiar</button>
  </form>
  <p id="ania-directory-message" role="status" aria-live="polite" style="font-size:12px;color:#68798a"></p>
  <div id="ania-directory-results" class="modules" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))"></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px">
    <button id="ania-directory-prev" type="button" disabled style="padding:8px 12px;border:1px solid #dce5ec;border-radius:8px;background:#fff">Anterior</button>
    <span id="ania-directory-page" style="font-size:12px;color:#68798a">Página 1</span>
    <button id="ania-directory-next" type="button" disabled style="padding:8px 12px;border:1px solid #dce5ec;border-radius:8px;background:#fff">Siguiente</button>
  </div>
  <p style="font-size:11px;color:#8795a2;margin:14px 0 0">Información de directorio público. Este módulo no habilita acceso a expedientes ni datos académicos.</p>
`;
host.insertAdjacentElement("afterend", panel);
const form=panel.querySelector("#ania-directory-form");
const input=panel.querySelector("#ania-directory-query");
const results=panel.querySelector("#ania-directory-results");
const message=panel.querySelector("#ania-directory-message");
const count=panel.querySelector("#ania-directory-count");
const pageLabel=panel.querySelector("#ania-directory-page");
const prev=panel.querySelector("#ania-directory-prev");
const next=panel.querySelector("#ania-directory-next");
let page=0, term="", loading=false, hasNext=false, supabase=null;
const pageSize=20;
function say(t,bad=false){message.textContent=t;message.style.color=bad?"#a33b35":"#68798a";}
function escapeHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function setBusy(v){loading=v;form.querySelector('button[type="submit"]').disabled=v;prev.disabled=v||page===0;next.disabled=v||!hasNext;}
async function load(){
 if(!supabase){say("Conexión pendiente. Configura la URL y la clave pública de Supabase en config.js.",true);return;}
 if(loading)return;
 setBusy(true);say("Consultando directorio público…");results.innerHTML="";
 try{
  let q=supabase.from("colegios").select("id,nombre,codinst,naturaleza,municipios(nombre)",{count:"exact"}).eq("activo",true).order("nombre",{ascending:true}).range(page*pageSize,(page+1)*pageSize);
  if(term){const safe=term.replace(/[,%()]/g," ").trim();q=q.or("nombre.ilike.%"+safe+"%,codinst.ilike.%"+safe+"%");}
  const {data,error,count:total}=await q;
  if(error)throw error;
  hasNext=(data||[]).length===pageSize;
  count.textContent=typeof total==="number"?total.toLocaleString("es-CO")+" instituciones activas":"Resultados";
  pageLabel.textContent="Página "+(page+1);
  if(!data?.length){say("No se encontraron instituciones con ese criterio.");}
  else{
   say("Se muestran "+data.length+" instituciones en esta página.");
   results.innerHTML=data.map(row=>{
    const city=Array.isArray(row.municipios)?row.municipios[0]?.nombre:row.municipios?.nombre;
    return '<article class="module"><div class="moduleicon">⌂</div><div><h4>'+escapeHTML(row.nombre)+'</h4><p>'+escapeHTML(city||"Municipio no disponible")+'</p><p style="margin-top:5px">Código: '+escapeHTML(row.codinst||"No disponible")+'</p><span class="status">'+escapeHTML(row.naturaleza||"Institución educativa")+'</span></div></article>';
   }).join("");
  }
 }catch(_e){say("No fue posible consultar el directorio. Verifica la conexión y vuelve a intentarlo.",true);}
 finally{setBusy(false);}
}
if(SUPABASE_URL&&SUPABASE_ANON_KEY){
 supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
}else{say("Conexión pendiente. Configura Supabase para activar la consulta.",true);}
form.addEventListener("submit",e=>{e.preventDefault();term=input.value.trim().slice(0,100);page=0;load();});
panel.querySelector("#ania-directory-clear").addEventListener("click",()=>{input.value="";term="";page=0;load();});
prev.addEventListener("click",()=>{if(page>0){page--;load();}});
next.addEventListener("click",()=>{if(hasNext){page++;load();}});
window.addEventListener("ania:view",e=>{
 const active=e.detail?.view==="instituciones";
 panel.hidden=!active;
 if(active&&!panel.dataset.loaded){panel.dataset.loaded="1";load();}
});
