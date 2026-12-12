const CACHE="ania-shell-v172";
const ASSETS=["./","./index.html","./app.js","./offline.js","./config.js","./auth.js","./role-navigation.js","./registro-rector.js","./core/context.js","./institution-switcher.js","./core/module-manifest.js","./access-control.js","./instituciones.js","./configuracion.js","./mensajeria.js","./estructura-academica.js","./docentes-asignaciones.js","./solicitudes-docentes.js","./estudiantes.js","./usuarios.js","./gestion-academica.js","./planeacion-clases.js","./asistencia.js","./evaluaciones.js","./evaluacion-competencias.js","./calificacion-rubricas.js","./banco-preguntas.js","./simulacros.js","./instrumentos-imprimibles.js","./revision-hojas.js","./vinculos-estudiantes.js","./mi-espacio.js","./informes.js","./alertas-tempranas.js","./recursos.js","./laboratorios.js","./espacios-academicos.js","./horarios.js","./clases-virtuales.js","./aula-ingles.js","./cobertura-curricular.js","./acompanamiento-docente.js","./planes-mejoramiento.js","./tutorias.js","./guias-aprendizaje.js","./actividades.js","./seguimiento.js","./comunicados.js","./novedades.js","./calendario.js","./inicio.js","./boletines.js","./documentos.js","./carnes-estudiantiles.js","./reconocimientos.js","./plan-estudio.js","./portafolio-academico.js","./progreso-academico.js","./secretaria.js","./cierre-academico.js","./manifest.webmanifest","./ania-icon.svg","./ania-brand.svg"];
self.addEventListener("install",event=>{event.waitUntil(Promise.all([
 caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(path=>new Request(path,{cache:"reload"})))),
 caches.open("ania-cdn-v1").then(async cache=>{const request=new Request("https://esm.sh/@supabase/supabase-js@2.57.0",{mode:"cors"});try{const response=await fetch(request);if(response.ok)await cache.put(request,response);}catch(_) {}})
]).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("ania-")&&key!==CACHE&&key!=="ania-cdn-v1").map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
 const req=event.request;if(req.method!=="GET")return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin){
  if(url.hostname==="esm.sh"){
   event.respondWith(caches.open("ania-cdn-v1").then(async cache=>{const hit=await cache.match(req);try{const fresh=await fetch(req);if(fresh.ok)cache.put(req,fresh.clone());return fresh;}catch(_){return hit||Response.error();}}));
  }return;
 }
 if(req.mode==="navigate"){
  event.respondWith(fetch(req).then(response=>{const copy=response.clone();caches.open(CACHE).then(c=>c.put("./index.html",copy));return response;}).catch(()=>caches.match("./index.html")));
  return;
 }
 if(url.pathname.endsWith("/sw.js"))return;
 event.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(c=>c.put(req,copy));}return response;})));
});