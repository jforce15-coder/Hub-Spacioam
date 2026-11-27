/* Spacio AM · Buscador de conversaciones (nov 2026)
   ---------------------------------------------------------------------------
   Una sola regla para buscar en el inbox del Hub (index.html) y en la Bandeja (alma/bandeja.html).
   Guardia 27-nov-2026: Juan buscó un número español escrito con «+» y espacios y no salió la conversación de WhatsApp
   con ese número: el buscador solo comparaba el texto tal cual y el número no estaba escrito así en ningún lado (la
   conversación se guarda solo con las cifras, p. ej. «+34 600 000 123» → wa:34600000123; número de ejemplo).

   SABusca.coincide(q, textos, tels) → true si la conversación entra:
   · Texto: cada palabra de la búsqueda aparece en alguno de los textos (sin importar mayúsculas ni tildes).
     Un número no se parte en palabras: «+34 600 000 123» no entra por un «600» suelto de otra conversación.
   · Teléfono (la búsqueda es solo números, espacios, «+», guiones o paréntesis, con 4 o más cifras): se comparan las
     cifras, nunca el formato. Con 8 o más cifras basta que coincidan las últimas 8 (con o sin «+», prefijo de país o
     «00»); con 4 a 7, que el número termine así. Se compara con los teléfonos de la conversación (tels) y con los
     números escritos dentro de los textos (un número entero, no cifras sueltas de fechas, montos o apartamentos).
   --------------------------------------------------------------------------- */
(function (g) {
  "use strict";
  function plano(x) {
    var s = String(x == null ? "" : x).toLowerCase();
    try { s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (e) {}
    return s;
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
    var qp = plano(q).trim(); if (!qp) return true;
    textos = [].concat(textos || []); tels = [].concat(tels || []);
    var todo = textos.map(plano).join("\n"), qd = telDe(q);
    if (!qd) return qp.split(/\s+/).every(function (p) { return todo.indexOf(p) >= 0; });
    /* Un número: tal cual o por sus cifras; nunca por pedazos («600» suelto en otra conversación no cuenta). */
    if (todo.indexOf(qp) >= 0) return true;
    if (tels.some(function (t) { return mismoTel(qd, cifras(t)); })) return true;
    return textos.some(function (t) { return telsEnTexto(t).some(function (d) { return mismoTel(qd, d); }); });
  }
  var api = { coincide: coincide, telDe: telDe, telsEnTexto: telsEnTexto, cifras: cifras };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (g) g.SABusca = api;
})(typeof window !== "undefined" ? window : this);
