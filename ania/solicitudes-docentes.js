/* ANIA · aprobación institucional de solicitudes docentes. */
(() => {
 const host=document.getElementById("ania-workspace");
 if(!host)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 let visible=false,busy=false;
 function say(node,text,bad=false){node.textContent=text;node.style.color=bad?"#a33b35":"#53697b";}
 async function load(){
  if(!visible||busy)return;
  const db=window.ANIA_SUPABASE,ctx=window.ANIA_AUTH_CONTEXT,snap=window.ANIA_CORE?.context.getSnapshot();
  if(!db||!ctx?.user||!ctx.ready)return;
  const institutionId=snap?.activeInstitutionId||(snap?.memberships||[]).find(m=>m.membership_status==="active")?.institution_id;
  let panel=document.getElementById("ania-teacher-requests-panel");
  if(!panel){panel=document.createElement("section");panel.id="ania-teacher-requests-panel";panel.className="panel";panel.style.cssText="padding:20px;margin-top:22px";host.append(panel);}
  if(!institutionId){panel.innerHTML='<h3>Solicitudes de vinculación docente</h3><p class="notice">Selecciona primero una institución activa.</p>';return;}
  panel.innerHTML='<h3 style="margin:0 0 8px">Solicitudes de vinculación docente</h3><p id="ania-teacher-requests-message" style="font-size:12px;color:#53697b">Verificando permiso institucional…</p><div id="ania-teacher-requests-list" style="display:grid;gap:10px"></div>';
  const message=panel.querySelector("#ania-teacher-requests-message"),list=panel.querySelector("#ania-teacher-requests-list");
  const check=await db.rpc("ania_can_manage_teacher_requests",{p_institution_id:institutionId});
  if(check.error){say(message,"No se pudo validar el permiso de aprobación.",true);return;}
  if(check.data!==true){say(message,"La aprobación está reservada al rector y a las personas de secretaría a quienes el rector haya concedido el permiso «Gestionar docentes».");return;}
  const result=await db.from("ania_role_requests").select("id,applicant_name,applicant_phone,applicant_email,teacher_details,created_at").eq("institution_id",institutionId).eq("requested_role","teacher").eq("status","pending").order("created_at",{ascending:true}).limit(100);
  if(result.error){say(message,"No fue posible cargar las solicitudes: "+result.error.message,true);return;}
  const requests=result.data||[];
  say(message,requests.length+" solicitudes docentes pendientes.");
  if(!requests.length){list.innerHTML='<p class="notice">No hay solicitudes docentes pendientes para esta institución.</p>';return;}
  list.innerHTML=requests.map(r=>{
   const d=r.teacher_details||{};
   const subjects=(d.subjects||[]).map(s=>typeof s==="string"?s:[s.area,s.name].filter(Boolean).join(" · "));
   return '<article style="padding:14px;border:1px solid #e1e9ef;border-radius:12px;background:#fbfdff"><strong>'+esc(r.applicant_name)+'</strong><p style="margin:5px 0;color:#68798a;font-size:12px">'+esc(r.applicant_email)+' · '+esc(r.applicant_phone||"Sin teléfono")+'</p><p style="margin:0;color:#53697b;font-size:12px"><strong>Grados:</strong> '+esc((d.grades||[]).join(", ")||"No indicados")+'<br><strong>Grupos académicos:</strong> '+esc((d.groups||[]).join(", ")||"No indicados")+'<br><strong>Salones físicos:</strong> '+esc((d.classrooms||[]).join(", ")||"No indicados")+'<br><strong>Áreas y asignaturas:</strong> '+esc(subjects.join(", ")||"No indicadas")+'</p><button type="button" data-approve-teacher="'+esc(r.id)+'" style="margin-top:11px;padding:10px 14px;border:0;border-radius:9px;background:#17643b;color:white;font-weight:700">Autorizar docente</button></article>';
  }).join("");
  list.querySelectorAll("[data-approve-teacher]").forEach(button=>button.addEventListener("click",async()=>{
   if(busy)return;
   if(!confirm("¿Autorizar a este docente y activar su vinculación con la institución?"))return;
   busy=true;button.disabled=true;button.textContent="Autorizando…";
   try{
    const {error}=await db.rpc("approve_ania_role_request",{p_request_id:button.dataset.approveTeacher});
    if(error)throw error;
    say(message,"Docente autorizado y vinculado correctamente.");
    busy=false;
    await load();
    window.dispatchEvent(new CustomEvent("ania:authorization"));
   }catch(error){say(message,error.message||"No fue posible autorizar al docente.",true);button.disabled=false;button.textContent="Autorizar docente";}
   finally{busy=false;}
  }));
 }
 window.addEventListener("ania:view",e=>{visible=e.detail?.view==="docentes";if(visible)load();});
 window.addEventListener("ania:authorization",()=>{if(visible)load();});
 window.addEventListener("ania:core:institution-context",()=>{if(visible)load();});
})();
