/* ANIA · Aula virtual de inglés en directo, con SFU LiveKit y controles de dispositivos. */
(() => {
 "use strict";
 const host=document.getElementById("ania-workspace");if(!host)return;
 const db=()=>window.ANIA_SUPABASE,auth=()=>window.ANIA_AUTH_CONTEXT,snap=()=>window.ANIA_CORE?.context.getSnapshot();
 const state={sessions:[],groups:[],subjects:[],room:null,role:null,activeSession:null,devices:[],audioOn:true,videoOn:true,screenOn:false,tracks:new Map(),sdk:null};
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const say=(m,bad=false)=>{const n=host.querySelector("#english-status");if(n)n.innerHTML='<div role="status" style="padding:10px 12px;border-radius:9px;background:'+(bad?'#fff0ed':'#eaf7f4')+';color:'+(bad?'#9b3930':'#216d62')+';font-size:12px">'+esc(m)+'</div>';};
 const subject=id=>state.subjects.find(x=>x.id===id)?.name||"Inglés";
 const group=id=>state.groups.find(x=>x.id===id)?.name||"Grupo académico";
 const isTeacher=()=>["teacher","institution_admin","academic_coordinator","platform_admin"].some(r=>(auth()?.roles||[]).includes(r));
 async function load(){
  const c=auth(),x=snap();if(!db()||!c?.user||!x?.activeInstitutionId)throw new Error("Inicia sesión y selecciona tu institución para consultar las clases.");
  const iid=x.activeInstitutionId;
  const [s,g,j]=await Promise.all([
   db().from("ania_virtual_sessions").select("id,institution_id,assignment_id,academic_group_id,academic_year_id,subject_id,title,description,starts_at,ends_at,session_status").eq("institution_id",iid).in("session_status",["scheduled","live"]).order("starts_at",{ascending:true}).limit(100),
   db().from("ania_academic_groups").select("id,name").eq("institution_id",iid),
   db().from("ania_subjects").select("id,name").eq("institution_id",iid)
  ]);
  for(const q of [s,g,j])if(q.error)throw q.error;
  state.sessions=s.data||[];state.groups=g.data||[];state.subjects=j.data||[];
  state.sessions=state.sessions.filter(x=>/ingl[eé]s|english/i.test(subject(x.subject_id)));\n  const requested=window.ANIA_ENGLISH_SESSION_ID;if(requested){state.sessions.sort((x,y)=>(y.id===requested?1:0)-(x.id===requested?1:0));delete window.ANIA_ENGLISH_SESSION_ID;}
 }
 function render(){
  const cards=state.sessions.map(s=>{
   const d=new Date(s.starts_at),date=Number.isNaN(d.getTime())?"Horario por confirmar":d.toLocaleString("es-CO",{dateStyle:"medium",timeStyle:"short"});
   return '<article class="panel" style="padding:14px;display:grid;gap:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:start"><div><strong style="color:#173b57">'+esc(s.title)+'</strong><div style="font-size:12px;color:#68798a">'+esc(group(s.academic_group_id))+' · '+esc(subject(s.subject_id))+'</div></div><span class="status">'+(s.session_status==="live"?"En directo":"Programada")+'</span></div><small style="color:#667b8d">'+esc(date)+'</small>'+(s.description?'<p style="margin:0;font-size:12px;color:#566c7d">'+esc(s.description)+'</p>':'')+'<button type="button" data-join="'+esc(s.id)+'" style="border:0;border-radius:9px;padding:10px;background:#153a5b;color:white;font-weight:750">Entrar al aula de inglés</button></article>';
  }).join("");
  host.innerHTML='<section style="margin-top:18px"><div class="panel" style="padding:clamp(15px,2.5vw,24px);background:linear-gradient(125deg,#102b46,#1e5470);color:white"><div style="font-size:11px;letter-spacing:2px;color:#7de0d5;font-weight:800">ANIA · ENGLISH LIVE CLASSROOM</div><h2 style="margin:5px 0;font-size:clamp(22px,3vw,30px)">Aula virtual de inglés</h2><p style="margin:0;color:#d5e8f1;font-size:13px;max-width:760px">Clases en vivo con audio, video, conversación, escucha y pronunciación. Capacidad técnica configurada para un docente y hasta 50 estudiantes.</p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px"><span class="status">50 estudiantes + docente</span><span class="status">Micrófono y diadema</span><span class="status">Cámaras y pantalla compartida</span><span class="status">Actividades de listening & speaking</span></div></div><div id="english-status" style="margin:12px 0"></div><div id="english-lobby" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(245px,1fr));gap:12px">'+(cards||'<div class="panel" style="padding:18px"><strong>No hay clases de inglés programadas</strong><p style="font-size:12px;color:#68798a">El docente debe programar primero una sesión vinculada a la asignatura Inglés desde el módulo Clases virtuales. Después aparecerá aquí para ingresar.</p><button type="button" id="english-schedule" style="border:0;border-radius:8px;padding:9px 12px;background:#173b57;color:white">Ir a Clases virtuales</button></div>')+'</div><p class="notice" style="margin-top:14px">Recomendación para estudiantes: conectar una diadema USB o Bluetooth con micrófono, permitir el uso de cámara y micrófono en el navegador y utilizar Chrome o Edge actualizado. En celulares se requiere permitir los permisos de audio y video.</p></section>';
  host.querySelectorAll("[data-join]").forEach(b=>b.addEventListener("click",()=>join(b.dataset.join)));
  host.querySelector("#english-schedule")?.addEventListener("click",()=>document.querySelector('.navitem[data-view="clases-virtuales"]')?.click());
 }
 async function devices(){
  let temp;try{temp=await navigator.mediaDevices.getUserMedia({audio:true,video:true});}catch{temp=await navigator.mediaDevices.getUserMedia({audio:true,video:false});}
  temp.getTracks().forEach(t=>t.stop());
  const all=await navigator.mediaDevices.enumerateDevices();
  state.devices=all;
  const m=all.filter(x=>x.kind==="audioinput"),sp=all.filter(x=>x.kind==="audiooutput"),cam=all.filter(x=>x.kind==="videoinput");
  return {m,sp,cam};
 }
 function roomUI(s,role,dev){
  host.innerHTML='<section class="panel" style="margin-top:18px;padding:clamp(12px,2vw,22px)"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><span class="eyebrow">AULA EN DIRECTO · '+(role==="teacher"?"DOCENTE":"ESTUDIANTE")+'</span><h2 style="margin:3px 0;color:#173b57">'+esc(s.title)+'</h2><p style="margin:0;color:#68798a;font-size:12px">'+esc(group(s.academic_group_id))+' · '+esc(subject(s.subject_id))+'</p></div><span id="english-count" class="status">Conectando…</span></div><div id="english-status" style="margin:12px 0"></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:9px;margin:12px 0"><label class="ania-field">Diadema / micrófono<select id="english-mic">'+dev.m.map(d=>'<option value="'+esc(d.deviceId)+'">'+esc(d.label||"Micrófono")+'</option>').join("")+'</select></label><label class="ania-field">Salida de audio<select id="english-speaker">'+dev.sp.map(d=>'<option value="'+esc(d.deviceId)+'">'+esc(d.label||"Altavoz / diadema")+'</option>').join("")+'</select></label><label class="ania-field">Cámara<select id="english-camera">'+dev.cam.map(d=>'<option value="'+esc(d.deviceId)+'">'+esc(d.label||"Cámara")+'</option>').join("")+'</select></label></div><div style="display:flex;gap:7px;flex-wrap:wrap;margin:12px 0"><button id="english-mute" type="button" class="status">Silenciar micrófono</button><button id="english-video" type="button" class="status">Apagar cámara</button>'+(role==="teacher"?'<button id="english-share" type="button" class="status">Compartir pantalla</button><button id="english-activity" type="button" class="status">Actividad de pronunciación</button>':'')+'<button id="english-leave" type="button" style="border:0;border-radius:8px;background:#a83e39;color:white;padding:9px 13px;font-weight:750">Salir de la clase</button></div><div id="english-stage" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:9px"><article style="background:#102b46;border-radius:12px;overflow:hidden;min-height:150px;position:relative"><video id="english-self" autoplay playsinline muted style="width:100%;height:100%;min-height:150px;object-fit:cover"></video><span style="position:absolute;bottom:7px;left:8px;color:white;background:#071d31bb;padding:3px 7px;border-radius:6px;font-size:11px">Tú</span></article><div id="english-participants" style="display:contents"></div></div><div id="english-audio-bin" style="display:none"></div><div id="english-activity-panel" style="display:none;margin-top:14px;padding:15px;border:1px solid #dfe9ee;border-radius:12px;background:#f5fafb"><strong>Speaking practice · Describe your day</strong><p style="font-size:13px">Speak for 30 seconds in English. Use: “Today I…”, “I usually…”, “After school…”</p><button id="english-activity-close" type="button" class="status">Cerrar actividad</button></div></section>';
  host.querySelector("#english-leave").addEventListener("click",leave);
  host.querySelector("#english-mute").addEventListener("click",async()=>{state.audioOn=!state.audioOn;await state.room.localParticipant.setMicrophoneEnabled(state.audioOn);host.querySelector("#english-mute").textContent=state.audioOn?"Silenciar micrófono":"Activar micrófono";});
  host.querySelector("#english-video").addEventListener("click",async()=>{state.videoOn=!state.videoOn;await state.room.localParticipant.setCameraEnabled(state.videoOn);host.querySelector("#english-video").textContent=state.videoOn?"Apagar cámara":"Activar cámara";});
  host.querySelector("#english-share")?.addEventListener("click",async()=>{state.screenOn=!state.screenOn;await state.room.localParticipant.setScreenShareEnabled(state.screenOn);host.querySelector("#english-share").textContent=state.screenOn?"Dejar de compartir":"Compartir pantalla";});
  host.querySelector("#english-activity")?.addEventListener("click",()=>host.querySelector("#english-activity-panel").style.display="block");
  host.querySelector("#english-activity-close")?.addEventListener("click",()=>host.querySelector("#english-activity-panel").style.display="none");
  host.querySelector("#english-mic").addEventListener("change",e=>state.room.switchActiveDevice("audioinput",e.target.value).catch(err=>say(err.message,true)));
  host.querySelector("#english-camera").addEventListener("change",e=>state.room.switchActiveDevice("videoinput",e.target.value).catch(err=>say(err.message,true)));
  host.querySelector("#english-speaker").addEventListener("change",e=>state.room.switchActiveDevice("audiooutput",e.target.value).catch(err=>say("Este navegador no permite cambiar la salida de audio desde la página.",true)));
 }
 function tile(participant){
  const id="participant-"+participant.sid.replace(/[^a-zA-Z0-9_-]/g,"");
  let el=host.querySelector("#"+id);
  if(!el){el=document.createElement("article");el.id=id;el.style.cssText="background:#102b46;border-radius:12px;overflow:hidden;min-height:150px;position:relative";el.innerHTML='<div class="participant-media" style="min-height:150px"></div><span style="position:absolute;bottom:7px;left:8px;color:white;background:#071d31bb;padding:3px 7px;border-radius:6px;font-size:11px"></span>';host.querySelector("#english-participants")?.appendChild(el);}
  el.querySelector("span").textContent=participant.name||"Estudiante";
  return el.querySelector(".participant-media");
 }
 function attachTrack(track,participant){
  if(track.kind==="audio"){const el=track.attach();el.autoplay=true;host.querySelector("#english-audio-bin")?.appendChild(el);return;}
  const parent=participant===state.room.localParticipant?host.querySelector("#english-self"):tile(participant);
  if(!parent)return;
  const el=track.attach();el.autoplay=true;el.playsInline=true;el.style.cssText="width:100%;height:100%;min-height:150px;object-fit:cover";if(parent.tagName==="VIDEO")parent.replaceWith(el),el.id="english-self";else parent.appendChild(el);
 }
 function updateCount(){const n=state.room?.numParticipants||1;const el=host.querySelector("#english-count");if(el)el.textContent=n+" / 51 conectados";}
 async function join(id){
  try{
   const s=state.sessions.find(x=>x.id===id);if(!s)throw new Error("La sesión seleccionada ya no está disponible.");
   if(!navigator.mediaDevices?.getUserMedia)throw new Error("Este navegador no permite audio y video. Abre ANIA en Chrome o Edge y utiliza HTTPS.");
   say("Solicitando permisos de micrófono y cámara…");
   const dev=await devices();
   say("Validando tu acceso institucional y preparando la conexión segura…");
   const {data,error}=await db().functions.invoke("ania-livekit-token",{body:{session_id:id}});
   if(error)throw new Error(error.message||"No fue posible solicitar el acceso a la sala.");
   if(data?.error)throw new Error(data.error);
   if(!data?.server_url||!data?.participant_token)throw new Error("El servicio de videoconferencia no entregó credenciales válidas.");
   const sdk=await import("https://esm.sh/livekit-client@2.25.0");
   const room=new sdk.Room({adaptiveStream:true,dynacast:true,stopLocalTrackOnUnpublish:true});
   state.room=room;state.sdk=sdk;state.role=data.role;state.activeSession=s;
   roomUI(s,data.role,dev);
   room.on(sdk.RoomEvent.TrackSubscribed,(track,publication,participant)=>attachTrack(track,participant));
   room.on(sdk.RoomEvent.TrackUnsubscribed,(track,publication,participant)=>{track.detach().forEach(el=>el.remove());});
   room.on(sdk.RoomEvent.ParticipantConnected,updateCount);
   room.on(sdk.RoomEvent.ParticipantDisconnected,p=>{host.querySelector("#participant-"+p.sid.replace(/[^a-zA-Z0-9_-]/g,""))?.remove();updateCount();});
   room.on(sdk.RoomEvent.Disconnected,()=>say("La conexión con la sala se cerró.",true));
   await room.connect(data.server_url,data.participant_token);
   state.audioOn=data.role==="teacher";state.videoOn=true;
   await room.localParticipant.setMicrophoneEnabled(state.audioOn);
   await room.localParticipant.setCameraEnabled(true);
   host.querySelector("#english-mute").textContent=state.audioOn?"Silenciar micrófono":"Activar micrófono";
   const pub=room.localParticipant.getTrackPublication(sdk.Track.Source.Camera);if(pub?.track)attachTrack(pub.track,room.localParticipant);
   for(const p of room.remoteParticipants.values()){for(const publication of p.trackPublications.values())if(publication.track)attachTrack(publication.track,p);}
   updateCount();say("Conectado. Comprueba el audio de tu diadema antes de comenzar.");
  }catch(e){if(state.room){try{await state.room.disconnect();}catch{}state.room=null;}say(e.message||"No se pudo abrir el aula.",true);}
 }
 async function leave(){try{await state.room?.disconnect();}catch{}state.room=null;state.activeSession=null;state.sdk=null;render();}
 async function activate(){try{await load();render();}catch(e){host.innerHTML='<div class="panel" style="padding:20px;margin-top:20px"><h3>Aula virtual de inglés</h3><p class="notice">'+esc(e.message)+'</p></div>';}}
 document.addEventListener("ania:view",e=>{if(e.detail?.view==="aula-ingles"){if(state.room)leave();else activate();}});
 if(document.querySelector('.navitem[data-view="aula-ingles"].active'))activate();
})();
