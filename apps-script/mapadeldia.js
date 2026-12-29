/* ═══ MAPA DEL DÍA (Decisión 235 (docs/decisiones/235-mapa-del-dia.md)) ═══ La primera pantalla de Spacio AM: js/mapa-del-dia.js.
   · mapaPuede_: el mapa pide el papel de Epi. Lo ven y pasan trabajos el administrador principal o secundario EN EPI, el
     administrador principal del Hub, o quien tenga su única ficha activa en la lista de Epi marcada como administrador.
     Si no se puede leer, no.
   · mapaLugares: dónde queda cada propiedad (el catálogo de Hospitable que ya está en caché, calprops.js).
   · mapaPasar: pasar UN trabajo de Epi a otra persona, con el mismo correo de Epi de siempre (epiPasarTrabajo_, epiajustes.js).
     Está en HUB_AJUSTES_PAPEL_ (papelajustes.js): la sesión se comprueba en ese momento, y además pide mapaPuede_.
   Prueba: .github/mapa-del-dia.js. */
function mapaPuede_(ses) {
  try {
    var bajo = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); }, correo = bajo(ses && ses.email), apps = (ses && ses.apps) || {};
    if (!correo) return false;
    if (/^admin_(principal|secundario)$/.test(bajo(apps.epi)) || bajo(apps.hub) === 'admin_principal') return true;
    var suyas = epiCfg_().vendors.filter(function (v) { return v && bajo(v.email) === correo && v.active !== false && v.activo !== false; });
    return suyas.length === 1 && suyas[0].isAdmin === true;
  } catch (e) { console.error('mapaPuede_: ' + e); return false; }
}
var MAPA_NO_ = { ok: false, no_puede: true, error: 'El mapa pide el papel de administrador de Epi.' };
function mapaLugaresApi_(ses) {
  if (!mapaPuede_(ses)) return MAPA_NO_;
  return { ok: true, lugares: calpCatalogo_().filter(function (x) { return x.lat && x.lng; }).map(function (x) { return { n: x.nombre, lat: x.lat, lng: x.lng }; }) };
}
function mapaPasarApi_(ses, b) {
  if (!mapaPuede_(ses)) return MAPA_NO_;
  b = b || {}; var id = s_(b.id), a = s_(b.a), fecha = s_(b.fecha);
  if (!id || !a || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { ok: false, error: 'Falta el trabajo o la persona.' };
  if (fecha < Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM-dd')) return { ok: false, error: 'Ese día ya pasó.' };
  return conCandado_(function () {
    try {
      var r = epiPasarTrabajo_({ id: id, propiedad: s_(b.propiedad), fecha: fecha, tecnico_id: a, de: s_(b.de), avisa: b.avisa, por: (adminPorEmail_(ses.email) || {}).nombre || 'el Hub' });
      if (!r) return { ok: false, error: 'Ese trabajo ya no está en Epi. Actualiza el mapa.', cambio: true };
      return r.ok ? { ok: true, igual: !!r.igual, de: r.de, a: r.a, avisados: r.avisados || [] } : { ok: false, error: r.error, cambio: !!r.cambio };
    } catch (e) { console.error('mapaPasarApi_: ' + e); return { ok: false, error: 'Epi no contestó. Mira el mapa antes de repetirlo.', cambio: true }; }
  }, { espera: 15000, ocupado: { ok: false, error: 'Alguien está guardando en Epi. Prueba en un momento.' } });
}
