/* ═══ LECTURAS MÁS RÁPIDAS EN LA VOZ (guardia 20-nov-2026, microproyecto «Guardia: Alma no contesta tras», parte 4) ══════
   La guardia del 19-nov midió (voz_traza, d.lentas): buscar_reservas hasta 15,8 s (varias de 4-7 s), enviar_a_huesped
   9,5-10,9 s, buscar_contacto 3-4 s. Y d.rapido de 9,5-11,7 s aunque el tope es 5 s: el tope solo impide EMPEZAR otra
   vuelta; la primera vuelta corre entera, con sus herramientas lentas adentro. Lo que se hizo:
   · hubInbox_ (Código.js) buscaba la ficha de cada chat de WhatsApp de la bandeja una por una (contactoFicha_: caché
     + JSON de toda la lista por fila, o la hoja entera si la lista no cabía en la caché). Ahora arma el mapa una vez.
   · Mientras dura un turno de voz (AG_MS_ puesto por calle.js o voz.js), la bandeja y la hoja Reservas se leen una sola
     vez por turno (VOZ_LECTURA_SEG_ como máximo); una escritura en la bandeja (inboxUpsert_) borra la copia.
   · buscar_reservas pregunta a Hospitable el estado en vivo de sus primeras reservas TODAS A LA VEZ (fetchAll), no una
     tras otra; y, si una reserva no tiene su conversación en la bandeja, la busca solo alrededor de su llegada (no la
     búsqueda amplia de 6 páginas: esa queda para historial_reserva y para enviar, que sí la necesitan).
   · voz_traza guarda br (cuánto tardó cada parte de buscar_reservas: hoja, bandeja, vivo) y rapido_tope (el tope que
     de verdad usó la vía rápida, para ver si VOZ_RAPIDO_MS cambió en el Hub). */
var VOZ_LECTURA_SEG_ = 60;
var VOZ_LECTURA_ = { t: 0, inbox: null, reservas: null, parcial: false, busq: {}, pal: null, br: {} };
function vozLecturaNueva_() { return { t: Date.now(), inbox: null, reservas: null, parcial: false, busq: {}, pal: null, br: {} }; }

/* ¿Estamos en un turno de voz? Solo entonces se guarda la copia (fuera de la voz todo se lee como siempre). */
function vozLecturaActiva_() { return typeof AG_MS_ !== 'undefined' && !!AG_MS_; }
function vozLecturaFresca_() {
  if (!vozLecturaActiva_()) return false;
  if (Date.now() - VOZ_LECTURA_.t > VOZ_LECTURA_SEG_ * 1000) { VOZ_LECTURA_ = vozLecturaNueva_(); }
  return true;
}
/* Una escritura en la bandeja: la próxima lectura va a la hoja. */
function vozLecturaOlvidarBandeja_() { VOZ_LECTURA_.inbox = null; }
/* La bandeja (hubInbox_) una sola vez por turno de voz. Copia de la lista: quien la filtra no toca la guardada. */
function vozInbox_(leer) {
  if (!vozLecturaFresca_()) return leer();
  if (!VOZ_LECTURA_.inbox) VOZ_LECTURA_.inbox = leer();
  return VOZ_LECTURA_.inbox.slice();
}
/* La hoja Reservas una sola vez por turno de voz (agBuscarReservas_, reservaFila_). */
function vozReservas_() {
  if (!vozLecturaFresca_()) return leerTabla_(CFG.TAB_RESERVAS);
  if (!VOZ_LECTURA_.reservas) {
    var tL = Date.now();
    /* En un turno de voz con plazo, la copia en caché de las filas recientes (vozlocaltope.js, guardia 26-nov-2026 parte 2):
       leer la hoja entera tardaba ~6 s. Sin copia, la hoja y queda la copia para el turno siguiente. */
    var enVoz = typeof vrTurnoVoz_ === 'function' && vrTurnoVoz_(), copia = enVoz ? vrReservasCopia_() : null;
    if (enVoz) vrReservasUso_();
    if (copia) { VOZ_LECTURA_.reservas = copia; VOZ_LECTURA_.parcial = true; if (AG_MS_) AG_MS_.res_copia = 1; }
    else { VOZ_LECTURA_.reservas = leerTabla_(CFG.TAB_RESERVAS); VOZ_LECTURA_.parcial = false; if (enVoz && vrReservasGuardar_(VOZ_LECTURA_.reservas) < 0 && AG_MS_) AG_MS_.res_grande = 1; }
    vozLecturaMedir_('leer', Date.now() - tL);   // br.leer: la copia o la hoja (br.hoja = leer + buscar)
  }
  return VOZ_LECTURA_.reservas.slice();
}

/* ── Guardia 30-nov-2026 (microproyecto «Guardia: la voz de respaldo», parte 3) ──
   En un turno de enviar, la secretaria llamó a buscar_reservas 2-3 veces (6,2 / 4,3 / 3,2 s) y br.hoja sumó 12-13 s:
   cada búsqueda normalizaba otra vez el nombre de todas las filas, y la misma búsqueda (la de enviar_a_huesped incluida)
   se repetía entera. En un turno de voz con plazo (vrTurnoVoz_): */
/* 1. las palabras de cada fila de Reservas se normalizan una sola vez por turno (bqBuscar_ con palabrasDe); */
function vozBqPalabras_(item, texto) {
  if (!vozLecturaActiva_() || !VOZ_LECTURA_.reservas || typeof Map === 'undefined') return bqPalabras_(texto);
  var m = VOZ_LECTURA_.pal || (VOZ_LECTURA_.pal = new Map()), p = m.get(item);
  if (!p) { p = bqPalabras_(texto); m.set(item, p); }
  return p;
}
/* 2. la misma búsqueda de reservas (texto, fecha, máximo) en el mismo turno se reusa, no se repite. */
function vozBusqueda_(clave, buscar) {
  if (typeof vrTurnoVoz_ !== 'function' || !vrTurnoVoz_() || !vozLecturaFresca_()) return buscar();
  var b = VOZ_LECTURA_.busq || (VOZ_LECTURA_.busq = {});
  if (Object.prototype.hasOwnProperty.call(b, clave)) { if (AG_MS_) AG_MS_.br_memo = (AG_MS_.br_memo || 0) + 1; return b[clave].slice(); }
  var r = buscar(); b[clave] = r.slice(); return r;
}
/* 3. si la secretaria pide otra vez buscar_reservas con lo mismo, le llega el resultado de hace un momento (sin la hoja,
   la bandeja ni Hospitable otra vez). */
function vozBrClave_(inp) { inp = inp || {}; return JSON.stringify([String(inp.texto || '').trim().toLowerCase(), String(inp.fecha || '').slice(0, 10), !!inp.solo_llegadas, inp.consultas === true]); }
function vozBrRepetida_(inp) {
  if (typeof vrTurnoVoz_ !== 'function' || !vrTurnoVoz_() || !vozLecturaFresca_()) return null;
  var o = (VOZ_LECTURA_.br || {})[vozBrClave_(inp)]; if (!o) return null;
  if (AG_MS_) AG_MS_.br_memo = (AG_MS_.br_memo || 0) + 1;
  return Object.assign({}, o, { repetida: 'Es la misma búsqueda de hace un momento en este turno: el mismo resultado. No la repitas; usa el código que ya tienes.' });
}
function vozBrGuardar_(inp, out) {
  if (typeof vrTurnoVoz_ !== 'function' || !vrTurnoVoz_() || !vozLecturaFresca_() || !out) return out;
  (VOZ_LECTURA_.br || (VOZ_LECTURA_.br = {}))[vozBrClave_(inp)] = out;
  return out;
}
/* Cuánto tardó una parte de buscar_reservas, en la traza de la voz (d.br: { hoja, bandeja, vivo } en segundos). */
function vozLecturaMedir_(parte, ms) {
  if (!vozLecturaActiva_()) return;
  var b = AG_MS_.br || (AG_MS_.br = {});
  b[parte] = Math.round(((b[parte] || 0) * 1000 + ms) / 100) / 10;
}

/* El estado en vivo de varias reservas a la vez: una sola tanda a Hospitable (fetchAll) para las que no están en la
   caché de agEstadoReserva_ (10 min). Después agEstadoReserva_ las encuentra en la caché y no llama de nuevo.
   pares: [{ uuid, fila }] (la fila de la hoja da el estado si Hospitable no lo trae). Nunca rompe la búsqueda: si falla,
   agEstadoReserva_ pregunta como siempre. */
function agEstadosVivos_(pares) {
  try {
    var c = CacheService.getScriptCache(), token = PropertiesService.getScriptProperties().getProperty('HOSPITABLE_TOKEN'), filaDe = {};
    (pares || []).forEach(function (p) { if (p && p.uuid && !filaDe[p.uuid]) filaDe[p.uuid] = p.fila || {}; });
    var faltan = Object.keys(filaDe).filter(function (u) { return !/^(wa|op|inq):/.test(u); });
    if (!faltan.length || !token) return;
    var ya = c.getAll(faltan.map(function (u) { return 'agest_' + String(u).slice(-40); })) || {};
    faltan = faltan.filter(function (u) { return !ya['agest_' + String(u).slice(-40)]; });
    if (!faltan.length) return;
    var rs = ufAll_(faltan.map(function (u) {
      return { url: CFG.HOSPITABLE_API + '/reservations/' + u, method: 'get', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } };
    }));
    faltan.forEach(function (u, i) {
      var r = rs[i]; if (!r || r.getResponseCode() !== 200) return;   // 429 u otro: agEstadoReserva_ lo intenta solo, como antes
      var d = null; try { d = JSON.parse(r.getContentText()).data; } catch (e) {}
      if (d) c.put('agest_' + String(u).slice(-40), JSON.stringify(agEstadoDeHosp_(d, agEstadoHoja_(filaDe[u]))), 600);
    });
  } catch (e) { console.error('agEstadosVivos_: ' + e); }
}
