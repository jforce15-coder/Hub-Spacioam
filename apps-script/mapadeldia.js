/* ═══ MAPA DEL DÍA (Decisión 230 (docs/decisiones/230-mapa-del-dia.md)) ═══ La primera pantalla de Spacio AM: js/mapa-del-dia.js.
   · mapaLugares: dónde queda cada propiedad (el catálogo de Hospitable que ya está en caché, calprops.js). Solo administradores.
   · mapaPasar: pasar UN trabajo de Epi a otra persona, con el mismo correo de Epi de siempre (epiPasarTrabajo_, epiajustes.js).
     Está en HUB_AJUSTES_PAPEL_ (papelajustes.js): la sesión se comprueba en ese momento y sin papel de administrador no pasa.
   Prueba: .github/mapa-del-dia.js. */
function mapaLugaresApi_(ses) {
  if (!ses || !ses.email || !hubPapelPerfil_(ses)) return { ok: false, error: 'Solo administradores.' };
  return { ok: true, lugares: calpCatalogo_().filter(function (x) { return x.lat && x.lng; }).map(function (x) { return { n: x.nombre, lat: x.lat, lng: x.lng }; }) };
}
function mapaPasarApi_(ses, b) {
  if (!ses || !ses.email || !hubPapelPerfil_(ses)) return { ok: false, error: 'Solo un administrador cambia esto.' };
  b = b || {}; var id = s_(b.id), a = s_(b.a), fecha = s_(b.fecha);
  if (!id || !a || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { ok: false, error: 'Falta el trabajo o la persona.' };
  if (fecha < Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM-dd')) return { ok: false, error: 'Ese día ya pasó.' };
  return conCandado_(function () {
    try {
      var r = epiPasarTrabajo_({ id: id, propiedad: s_(b.propiedad), fecha: fecha, tecnico_id: a, de: s_(b.de), por: (adminPorEmail_(ses.email) || {}).nombre || 'el Hub' });
      if (!r) return { ok: false, error: 'Ese trabajo ya no está en Epi. Actualiza el mapa.', cambio: true };
      return r.ok ? { ok: true, igual: !!r.igual, de: r.de, a: r.a, avisados: r.avisados || [] } : { ok: false, error: r.error, cambio: !!r.cambio };
    } catch (e) { console.error('mapaPasarApi_: ' + e); return { ok: false, error: 'Epi no contestó. Mira el mapa antes de repetirlo.', cambio: true }; }
  }, { espera: 15000, ocupado: { ok: false, error: 'Alguien está guardando en Epi. Prueba en un momento.' } });
}
