/* ANIA Core · contexto institucional, eventos y registro modular.
 * El contexto solo controla la experiencia del cliente; RLS valida cada operación real.
 */
(() => {
  const events = {
    emit(name, detail) { window.dispatchEvent(new CustomEvent("ania:core:" + name, { detail })); },
    on(name, handler) { window.addEventListener("ania:core:" + name, handler); return () => window.removeEventListener("ania:core:" + name, handler); }
  };
  const modules = new Map();
  const registry = {
    register(definition) {
      if (!definition?.id || modules.has(definition.id)) throw new Error("Módulo ANIA inválido o duplicado.");
      modules.set(definition.id, Object.freeze({ ...definition }));
      events.emit("modules:changed", [...modules.values()]);
    },
    get(id) { return modules.get(id) || null; },
    list() { return [...modules.values()]; }
  };
  const state = { userId:null, memberships:[], institutions:[], activeInstitutionId:null, activeInstitutionName:"", activeRoles:[], isPlatformAdmin:false, ready:false };
  const snapshot = () => Object.freeze({ ...state, memberships:[...state.memberships], institutions:[...state.institutions], activeRoles:[...state.activeRoles] });
  function publishContext() {
    const snap=snapshot();
    if(window.ANIA_AUTH_CONTEXT) window.ANIA_AUTH_CONTEXT={...window.ANIA_AUTH_CONTEXT,roles:[...state.activeRoles]};
    window.dispatchEvent(new CustomEvent("ania:authorization",{detail:window.ANIA_AUTH_CONTEXT||{roles:state.activeRoles,ready:state.ready}}));
    events.emit("institution-context",snap);
  }
  function resolveActive() {
    const m=state.memberships.find(x=>x.institution_id===state.activeInstitutionId);
    const i=state.institutions.find(x=>x.id===state.activeInstitutionId);
    state.activeInstitutionName=i?.display_name||i?.legal_name||m?.ania_institutions?.display_name||m?.ania_institutions?.legal_name||"";
    state.activeRoles=m?(m.ania_role_assignments||[]).filter(r=>r.active).map(r=>r.role_key):[];
    if(state.isPlatformAdmin) state.activeRoles=[...new Set([...state.activeRoles,"platform_admin"])];
  }
  const context = {
    initialize({user,memberships=[],institutions=[],isPlatformAdmin=false}) {
      state.userId=user?.id||null; state.memberships=memberships||[]; state.institutions=institutions||[]; state.isPlatformAdmin=Boolean(isPlatformAdmin);
      const allowed=new Set([...state.memberships.map(m=>m.institution_id),...(state.isPlatformAdmin?state.institutions.map(i=>i.id):[])]);
      if(!allowed.has(state.activeInstitutionId)) state.activeInstitutionId=allowed.size===1?[...allowed][0]:null;
      state.ready=true; resolveActive(); publishContext(); return snapshot();
    },
    select(id) {
      const allowed=state.memberships.some(m=>m.institution_id===id)||(state.isPlatformAdmin&&state.institutions.some(i=>i.id===id));
      if(!allowed) throw new Error("No tienes una vinculación autorizada con esa institución.");
      state.activeInstitutionId=id; resolveActive(); publishContext(); return snapshot();
    },
    clear() { Object.assign(state,{userId:null,memberships:[],institutions:[],activeInstitutionId:null,activeInstitutionName:"",activeRoles:[],isPlatformAdmin:false,ready:false}); publishContext(); },
    getSnapshot:snapshot
  };
  window.ANIA_CORE=Object.freeze({events,modules:registry,context});
})();
