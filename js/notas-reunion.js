/* Notas de una reunión (Juan, 27-dic-2026; specs/2026-12-27-notas-de-reunion): «toma notas de esta reunión» y «termina las notas», escritas en el
   chat del inicio. La misma regla que oye la app por voz (alma-app Alma/NotasReunionReglas.swift): si cambias una frase aquí,
   cámbiala allá; los dos corren los mismos casos (.github/notas-reunion.js y Pruebas/NotasReunion).
   La frase ENTERA tiene que ser el pedido: lo que sobra («…y mándaselas a Ana»), una negación, una pregunta o una reunión de
   otro día no enciende el micrófono; sigue a Alma como cualquier mensaje. Pura: no enciende nada. */
(function (raiz) {
  "use strict";
  var EVENTO = "(?:reunion|junta|llamada|videollamada|clase|conferencia|platica|sesion|meeting)";
  var ESTA = "(?:la|esta|mi|nuestra|una)(?: siguiente)? ";
  var ANTES = /^(?:(?:alma|oye|hola|bueno|ok|vale|por favor|porfa|puedes|podrias|me puedes|me podrias|quiero que|necesito que|te pido que|ayudame a|ahora|ya) )+/;
  var DESPUES = /(?: (?:por favor|porfa|gracias|ya|ahora|ahora mismo|alma|en silencio|callada|please))+$/;
  var RESUMEN = / y (?:(?:al final|al terminar|cuando termine|luego|despues) )?(?:me )?(?:haz|haces|hazme|das|dame|dejas|dejame|mandas|mandame) (?:un|el) resumen(?: (?:al final|al terminar))?$/;
  var EMPEZAR = [
    new RegExp("^(?:toma|tomar|tomes|tomas|tomame|empieza a tomar|comienza a tomar|saca|lleva|haz) (?:(?:las|unas) )?(?:notas?|apuntes) (?:de|en|para|sobre) " + ESTA + EVENTO + "(?: con (?:[a-z]+ ?){1,4})?$"),
    /^(?:toma|tomar|tomes|tomame|empieza a tomar|comienza a tomar) (?:(?:las|unas) )?(?:notas|apuntes)(?: (?:de|a) (?:esto|todo|lo que (?:se )?(?:diga|digan|digamos|hable|hablen|hablemos)))?$/,
    new RegExp("^(?:escucha|escuches|graba|grabes|anota|anotes) (?:en silencio )?" + ESTA + EVENTO + "$"),
    /^escucha(?: en silencio)? y toma (?:notas|apuntes)$/,
    /^(?:enciende|activa|prende|pon|ponte en|entra en) (?:el )?modo (?:conferencia|reunion)$/,
    /^(?:take|start taking) (?:meeting )?notes(?: (?:on|of|for|in) (?:this|the|my) (?:meeting|call))?$/
  ];
  var TERMINAR = [
    new RegExp("^(?:termina|terminar|termines|para|deten|detener|apaga|cierra|acaba|corta|finaliza)(?: de tomar)?(?: (?:las|tus|mis))? (?:notas|apuntes)(?: de " + ESTA + EVENTO + ")?$"),
    new RegExp("^(?:deja|dejes) de (?:tomar (?:las )?(?:notas|apuntes)|escuchar|grabar)(?: (?:de )?" + ESTA + EVENTO + ")?$"),
    /^(?:apaga|quita|termina|cierra|sal de|salte de|sal del) (?:el )?modo (?:conferencia|reunion)$/,
    new RegExp("^(?:(?:se )?termino|(?:se )?acabo) " + ESTA + EVENTO + "$"),
    /^(?:stop|finish|end) (?:taking )?(?:the )?(?:meeting )?notes$/
  ];
  var OTRO_DIA = / (?:manana|ayer|anoche|pasad[oa]|proxim[oa]|lunes|martes|miercoles|jueves|viernes|sabado|domingo|semana|mes|hoy|tarde|noche|luego|cuando)(?: |$)/;
  function llano(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9?]+/g, " ").trim(); }
  /* "empezar" | "terminar" | "" */
  function pide(texto) {
    var t = llano(texto); if (!t || t.length > 160) return "";
    /* «¿puedes tomar notas de esta reunión?» es un pedido; «¿tomaste notas de la reunión?» no encaja con ninguna regla. */
    t = t.replace(/\?/g, " ").replace(/ +/g, " ").trim();
    for (var a = ""; a !== t;) { a = t; t = t.replace(ANTES, "").replace(DESPUES, "").replace(RESUMEN, ""); }
    if (TERMINAR.some(function (r) { return r.test(t); })) return "terminar";
    if (OTRO_DIA.test(" " + t + " ") || /\d/.test(t)) return "";
    return EMPEZAR.some(function (r) { return r.test(t); }) ? "empezar" : "";
  }
  raiz.SANotasReunion = { pide: pide };
  if (typeof module !== "undefined" && module.exports) module.exports = raiz.SANotasReunion;
})(typeof window !== "undefined" ? window : globalThis);
