/* Spacio AM · Buscador de conversaciones (nov 2026)
   ---------------------------------------------------------------------------
   Una sola regla para buscar en el inbox del Hub (index.html) y en la Bandeja (alma/bandeja.html).
   Guardia 27-nov-2026: Juan buscó un número español escrito con «+» y espacios y no salió la conversación de WhatsApp
   con ese número: el buscador solo comparaba el texto tal cual y el número no estaba escrito así en ningún lado (la
   conversación se guarda solo con las cifras, p. ej. «+34 600 000 123» → wa:34600000123; número de ejemplo).

   SABusca.coincide(q, textos, tels) → true si la conversación entra:
   · Texto: cada palabra de la búsqueda aparece en alguno de los textos (sin importar mayúsculas, tildes, emojis ni
     signos: «Izas🤍», «izas» e «IZAS!» encuentran a «Izas🤍»; una búsqueda que es solo un emoji se compara tal cual).
     Un número no se parte en palabras: «+34 600 000 123» no entra por un «600» suelto de otra conversación.
   · Teléfono (la búsqueda es solo números, espacios, «+», guiones o paréntesis, con 4 o más cifras): se comparan las
     cifras, nunca el formato. Con 8 o más cifras basta que coincidan las últimas 8 (con o sin «+», prefijo de país o
     «00»); con 4 a 7, que el número termine así. Se compara con los teléfonos de la conversación (tels) y con los
     números escritos dentro de los textos (un número entero, no cifras sueltas de fechas, montos o apartamentos).
   SABusca.tsHoja(v) → la hora de una celda de la hoja en milisegundos, o 0 (guardia 27-nov-2026, #1105). La hoja la
   entrega como texto de Guatemala: «2026-11-27 05:37», «2026-11-27 5:37:00» o «27/11/2026 5:37:00». Safari (el iPhone y
   la app) no entiende esas formas con Date.parse ni con new Date(texto): la conversación quedaba con hora 0, fuera de
   «Ver todo» y de la búsqueda. Es la ÚNICA regla para las horas que llegan de la hoja en el Hub, la Bandeja y
   Conversaciones (index.html la usa como self.tsHoja); hay un check (.github/busqueda-telefono.js, paso 7).
   --------------------------------------------------------------------------- */
(function (g) {
  "use strict";
  /* Emojis y signos fuera (guardia 27-nov-2026: «Izas🤍» no encontraba la conversación: el corazón puede llegar con o sin
     el selector U+FE0F, o el nombre guardado lo trae distinto). Quedan letras sin tilde, cifras y espacios. */
  var NO_LETRA = null;
  try { NO_LETRA = new RegExp("[^\\p{L}\\p{N}\\s]+", "gu"); } catch (e) {}
  function plano(x) {
    var s = String(x == null ? "" : x).toLowerCase();
    try { s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
    s = NO_LETRA ? s.replace(NO_LETRA, " ") : s.replace(/[\u2000-\u2bff\ufe00-\ufe0f\u200d\ud800-\udfff]/g, " ").replace(/[!-\/:-@\[-`{-~]/g, " ");
    return s.replace(/\s+/g, " ");
  }
  function cifras(x) { var d = String(x == null ? "" : x).replace(/\D/g, ""); return d.indexOf("00") === 0 ? d.slice(2) : d; }
  /* ¿La búsqueda es un número de teléfono (o su final)? Devuelve sus cifras o "". */
  function telDe(q) {
    var t = String(q == null ? "" : q).trim();
    if (!/^[(+\d][\d\s().+\-\/]*$/.test(t)) return "";
    var d = cifras(t); return d.length >= 4 ? d : "";
  }
  /* Los números escritos dentro de un texto: secuencias de 7 o más cifras con sus separadores (+502 5555-1234). */
  function telsEnTexto(t) {
    var m = String(t == null ? "" : t).match(/\+?\d[\d\s().\-]{5,}\d/g) || [];
    return m.map(cifras).filter(function (d) { return d.length >= 7; });
  }
  function mismoTel(qd, d) {
    if (!d) return false;
    if (qd.length >= 8) return d.length >= 8 && d.slice(-8) === qd.slice(-8);
    return d.length >= qd.length && d.slice(-qd.length) === qd;
  }
  function coincide(q, textos, tels) {
    var qp = plano(q).trim(), q0 = String(q == null ? "" : q).trim();
    if (!qp) return !q0 || [].concat(textos || []).some(function (t) { return String(t || "").indexOf(q0) >= 0; });   // solo un emoji: tal cual
    textos = [].concat(textos || []); tels = [].concat(tels || []);
    var todo = textos.map(plano).join("\n"), qd = telDe(q);
    if (!qd) return qp.split(/\s+/).every(function (p) { return todo.indexOf(p) >= 0; });
    /* Un número: tal cual o por sus cifras; nunca por pedazos («600» suelto en otra conversación no cuenta). */
    if (todo.indexOf(qp) >= 0) return true;
    if (tels.some(function (t) { return mismoTel(qd, cifras(t)); })) return true;
    return textos.some(function (t) { return telsEnTexto(t).some(function (d) { return mismoTel(qd, d); }); });
  }
  function tsHoja(v) {
    if (v instanceof Date) return v.getTime() || 0;
    var n = typeof v === "number" ? v : 0; if (n) return n;
    var t = String(v == null ? "" : v).trim(); if (!t) return 0;
    var m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/) || null, d = null;
    if (m) d = [+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] || 0)];
    else if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/))) d = [+m[3], +m[2], +m[1], +m[4], +m[5], +(m[6] || 0)];
    if (d) return Date.UTC(d[0], d[1] - 1, d[2], d[3] + 6, d[4], d[5]);   // Guatemala = UTC-6, sin horario de verano
    var x = Date.parse(t); return isNaN(x) ? 0 : x;
  }
  var api = { coincide: coincide, telDe: telDe, telsEnTexto: telsEnTexto, cifras: cifras, tsHoja: tsHoja };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (g) g.SABusca = api;
})(typeof window !== "undefined" ? window : this);
