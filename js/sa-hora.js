/* Spacio AM · La hora que se ve (Juan, 5-dic-2026)
   ---------------------------------------------------------------------------
   «Las horas en los relojes siempre se van a reproducir en todos los tableros, Kindle, el Alma App, en desktop, móvil,
   siempre formato de 12 horas.» Toda hora que una página pinta sale de aquí (en el Hub, apps-script/horapantalla.js;
   en la app, Alma/HoraReglas.swift):
     SAHora.texto(fecha, zona)   → «5:30 p. m.»   agenda, familia, avisos, listas (sin cero adelante)
     SAHora.reloj(fecha, zona)   → { hhmm: «05:30», momento: «tarde», ampm: «p. m.», h: 17, m: 30 }
                                   reloj de paletas: 4 cifras en 12 horas con cero adelante y la palabra del momento
                                   al lado o junto a la fecha (madrugada <6, mañana <12, tarde <19, noche)
     SAHora.deHm(h, m)           → «5:30 p. m.»   desde la hora de 0 a 23 y los minutos
     SAHora.deTexto(«17:30»)     → «5:30 p. m.»   una hora que llega escrita (de una hoja, «T17:30» de un ISO local)
     SAHora.momento(h)           → «madrugada» | «mañana» | «tarde» | «noche»
     SAHora.fecha(fecha, zona, op) → «5 dic»: la fecha sola (op de Intl sin hour), para juntarla con SAHora.texto
     SAHora.partes(fecha, zona)  → { anio, mes, dia, h (0–23), m, s, dow (1 lunes … 7 domingo) }: para la lógica
                                   (comparar horas, fases del día, modo noche), nunca para pintar.
   zona: la de cada reloj («Europe/Madrid», «America/Guatemala»); sin zona, la del dispositivo. Una zona que el
   navegador no conoce se ignora. La revisión «hora-24» de .github/correcciones.js detiene hour12: false, hourCycle h23,
   toLocaleTimeString y getHours() + ":" fuera de este archivo, y dice que se use SAHora.
   Se carga en <head>, antes de los scripts de la página:
       <script src="../js/sa-hora.js?v=…"></script>
   --------------------------------------------------------------------------- */
(function (w) {
  "use strict";
  var FMT = {}, NBSP = " ";
  function formateador(zona) {
    var k = zona || "";
    if (!FMT[k]) {
      var o = { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", weekday: "short", hourCycle: "h23" };
      if (zona) o.timeZone = zona;
      try { FMT[k] = new Intl.DateTimeFormat("en-US", o); } catch (e) { delete o.timeZone; FMT[k] = new Intl.DateTimeFormat("en-US", o); }
    }
    return FMT[k];
  }
  function fecha(v) {
    if (v === null || v === undefined || v === "") return null;
    var d = v instanceof Date ? v : new Date(typeof v === "number" ? v : isNaN(+v) ? String(v) : +v);
    return isNaN(d.getTime()) ? null : d;
  }
  var DIAS = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  function partes(v, zona) {
    var d = fecha(v); if (!d) return null;
    var p = {}; formateador(zona).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return { anio: +p.year, mes: +p.month, dia: +p.day, h: +p.hour % 24, m: +p.minute, s: +p.second, dow: DIAS[p.weekday] || 0 };
  }
  function momento(h) { h = +h || 0; return h < 6 ? "madrugada" : h < 12 ? "mañana" : h < 19 ? "tarde" : "noche"; }
  function ampm(h) { return h < 12 ? "a." + NBSP + "m." : "p." + NBSP + "m."; }
  function deHm(h, m) {
    h = ((+h || 0) % 24 + 24) % 24; m = +m || 0;
    return (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + NBSP + ampm(h);
  }
  function texto(v, zona) { var p = partes(v, zona); return p ? deHm(p.h, p.m) : ""; }
  function reloj(v, zona) {
    var p = partes(v, zona); if (!p) return null;
    var h12 = p.h % 12 || 12;
    return { hhmm: (h12 < 10 ? "0" : "") + h12 + ":" + (p.m < 10 ? "0" : "") + p.m, momento: momento(p.h), ampm: ampm(p.h), h: p.h, m: p.m };
  }
  /* «17:30», «9:05», «T17:30» (ISO sin zona: la hora tal cual), «5:30 pm», «5:30 p. m.» → «5:30 p. m.»; lo demás, igual. */
  function deTexto(t) {
    var s = String(t == null ? "" : t), x = /(?:^|T|\s)(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([ap])\.?\s*m\.?)?\s*$/i.exec(s) || /T(\d{2}):(\d{2})/.exec(s);
    if (!x) return s;
    var h = +x[1], m = +x[2];
    if (x[3]) { if (/p/i.test(x[3]) && h < 12) h += 12; if (/a/i.test(x[3]) && h === 12) h = 0; }
    return h < 24 && m < 60 ? deHm(h, m) : s;
  }
  /* La fecha sin la hora («5 dic», «sáb 5 dic»), con el formateador guardado: para escribir «5 dic, 5:30 p. m.» se junta
     con SAHora.texto. op: las de Intl sin hour ni minute (las horas salen solo de texto y reloj). */
  var FF = {};
  function fechaSola(v, zona, op) {
    var d = fecha(v); if (!d) return "";
    var k = (zona || "") + "|" + JSON.stringify(op || {});
    if (!FF[k]) {
      var o = {}; for (var x in op || {}) if (x !== "hour" && x !== "minute" && x !== "second") o[x] = op[x];
      if (zona) o.timeZone = zona;
      try { FF[k] = new Intl.DateTimeFormat("es-GT", o); } catch (e) { delete o.timeZone; FF[k] = new Intl.DateTimeFormat("es-GT", o); }
    }
    return FF[k].format(d);
  }
  w.SAHora = { texto: texto, reloj: reloj, deHm: deHm, deTexto: deTexto, momento: momento, partes: partes, fecha: fechaSola };
})(typeof window !== "undefined" ? window : globalThis);
