/* ═══ GUARDIA: LA SECRETARIA DEL HUB · PARTE 3 (Juan, 26-nov-2026, microproyecto «Guardia: la secretaria del Hub», #1032) ═══
   Llamada de 18:25-18:32 UTC (modo calle, voz de respaldo): 5 de 6 respuestas de la secretaria pasaron de 15 s (hasta
   32,3 s). voz_traza: buscar_contacto 2-5,8 s (cuatro veces en la misma llamada), buscar_reservas 7,4 y 2,5 s, prep 3,7-5,5 s
   con «tema» 1,2-1,8 s, «guardar» 0,5-1 s y «weebo» 0,5 s. Lo que se hizo (solo en un turno de voz con plazo, vrTurnoVoz_:
   el chat, WhatsApp y el segundo plano siguen igual):
     1. BUSCAR_CONTACTO SIN RELEER ALMA_WHATSAPP: contactoRecientes_ (relevo.js) leía las últimas 3000 filas de ALMA_WHATSAPP
        y luego relevoConversacion_ las volvía a leer por cada persona que salía (hasta 4 lecturas por búsqueda). Ahora:
        · la cola de la hoja se lee una sola vez por turno (vcColaWA_) y la usan los dos;
        · el índice de quién escribió o recibió en 30 días (número, nombres, de dónde y lo que se le pidió; sin textos) queda
          en la caché VC_GENTE_S_ (2 min): las otras búsquedas de la misma llamada no leen ninguna hoja para eso.
        Lo que dice si un mensaje LLEGÓ (waEstadoContacto_) y el historial de la persona se siguen leyendo en vivo.
     2. BUSCAR_CONTACTO MEDIDO: voz_traza guarda d.bc (cuánto tardó cada parte: fichas, recientes, socio, estado, historial),
        como d.br para buscar_reservas: la próxima guardia ve en qué se va.
     3. EL TEMA SIN JEV EN LA VOZ: temaElegir_ (temas.js) le preguntaba a Jev (otra llamada por internet, 1-1,8 s) a qué tema
        va el mensaje. En la voz con plazo se salta: va al tema que se nombra, al del número, o al más reciente (lo mismo
        que ya hacía cuando Jev dudaba). Queda en prep_salto como «tema_jev». Al cerrar el turno Alma igual corrige el tema
        con su etiqueta [[tema: …]].
   Check con dobles: .github/voz-contactos.js. */
var VC_GENTE_S_ = 120;          // el índice de quién escribió o recibió en 30 días, en la caché (s)
var VC_COLA_ = null;            // la cola de ALMA_WHATSAPP de este turno: { t, desde, filas }

/* ¿Es un turno de voz con plazo? (vrTurnoVoz_, vozlocaltope.js) */
function vcVoz_() { return typeof vrTurnoVoz_ === 'function' && vrTurnoVoz_(); }

/* Las últimas 3000 filas de ALMA_WHATSAPP (9 columnas), una sola vez por turno de voz. Fuera de la voz, null (cada uno
   lee como siempre). La copia vale VOZ_LECTURA_SEG_ (un turno). */
function vcColaWA_() {
  if (!vcVoz_()) return null;
  var seg = typeof VOZ_LECTURA_SEG_ !== 'undefined' ? VOZ_LECTURA_SEG_ : 60;
  if (VC_COLA_ && Date.now() - VC_COLA_.t < seg * 1000) return VC_COLA_.filas;
  var sh = hojaWA_(), last = sh.getLastRow(), filas = [];
  if (last >= 2) { var desde = Math.max(2, last - 2999); filas = sh.getRange(desde, 1, last - desde + 1, 9).getValues(); }
  VC_COLA_ = { t: Date.now(), filas: filas };
  return filas;
}

/* El índice de gente de contactoRecientes_ en la caché (solo en voz). clave = los días. */
function vcGenteLeer_(dias) {
  if (!vcVoz_()) return null;
  try { var h = CacheService.getScriptCache().get('vc_gente_' + dias); if (h) { if (AG_MS_) AG_MS_.bc_copia = 1; return JSON.parse(h); } } catch (e) {}
  return null;
}
function vcGenteGuardar_(dias, gente) {
  if (!vcVoz_()) return;
  try { var t = JSON.stringify(gente); if (t.length < 95000) CacheService.getScriptCache().put('vc_gente_' + dias, t, VC_GENTE_S_); } catch (e) {}
}

/* Cuánto tardó una parte de buscar_contacto, en la traza de la voz (d.bc en segundos). Devuelve lo que fn devuelve. */
function vcMedir_(parte, fn) {
  if (typeof AG_MS_ === 'undefined' || !AG_MS_) return fn();
  var t = Date.now();
  try { return fn(); } finally { var b = AG_MS_ && (AG_MS_.bc || (AG_MS_.bc = {})); if (b) b[parte] = Math.round(((b[parte] || 0) * 1000 + (Date.now() - t)) / 100) / 10; }
}

/* ¿temaElegir_ se salta a Jev? Solo en la voz con plazo; queda en prep_salto. */
function vcTemaSinJev_() {
  if (!vcVoz_()) return false;
  if (typeof AG_PREP_ !== 'undefined' && AG_PREP_ && AG_PREP_.salto.indexOf('tema_jev') < 0) AG_PREP_.salto.push('tema_jev');
  return true;
}
