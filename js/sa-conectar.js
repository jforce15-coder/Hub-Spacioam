/* SAConecta · Conectar con una persona nueva (Juan, 28-dic-2026; Decisión 233 (docs/decisiones/233-conectar.md))
   «Una forma sencilla para conectar con personas nuevas. Puede ser foto, nombre, referencia o datos más específicos.»
   La lógica de alma/conectar.html, sin red y sin pantalla: qué dato es lo que Juan escribió, el enlace de un perfil, la búsqueda
   de cada red (él mira y elige), el contacto para su teléfono, el primer mensaje y el enlace de «Mi código». Nada de esto sale del
   aparato: un nombre, un usuario, un correo o un teléfono nunca van al Hub. Pruebas: .github/conectar.js. */
(function (raiz) {
  "use strict";
  var REDES = {
    Instagram: { base: "https://www.instagram.com/", re: /\b(?:instagram|insta|ig)\b/i }, LinkedIn: { base: "https://www.linkedin.com/in/", re: /\blinked ?in\b/i },
    Facebook: { base: "https://www.facebook.com/", re: /\b(?:facebook|fb)\b/i }, TikTok: { base: "https://www.tiktok.com/@", re: /\btik ?tok\b/i },
    YouTube: { base: "https://www.youtube.com/@", re: /\byou ?tube\b/i }, Threads: { base: "https://www.threads.net/@", re: /\bthreads\b/i }, X: { base: "https://x.com/", re: /\b(?:en x|twitter)\b|^x:/i }
  };
  var HOSTS = { instagram: "Instagram", linkedin: "LinkedIn", facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube", threads: "Threads", x: "X", twitter: "X" };
  /* Lo que el Hub contesta con una palabra → lo que lee Juan. */
  var ERRORES = {
    session: "Entra primero al Hub con tu usuario. Conectar es solo del administrador principal.", tope: "Ya van 20 en estas horas, que es el tope. Más tarde seguimos.",
    foto: "No pude abrir esa foto. Prueba con otra.", lectura: "No pude leer la foto ahora. Prueba otra vez.", enlace: "Ese enlace no es de una página pública y segura. Pide otro que esa persona comparta.",
    nota: "Esa página es una nota sobre alguien, no la suya. Pide la que esa persona publica.", red: "No pude conectar con el Hub. Revisa tu internet y prueba otra vez."
  };
  var CARA = "No reconozco a nadie por su cara ni busco con ella. Si tienes su tarjeta, su usuario o su nombre, empezamos por ahí.";
  var limpio = function (t, n) { return String(t == null ? "" : t).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060\ufeff]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n || 120); };
  var digitos = function (t) { return String(t || "").replace(/\D/g, ""); };

  /* El enlace de un perfil → { red, url } sin lo que rastrea; null si no es de una red o no es un perfil. La misma regla que
     conectaArmar_ (apps-script/conectar.js): la prueba compara las dos. */
  function perfil(u) {
    var m = /^https?:\/\/(?:(?:www|\w\w?)\.)?((instagram|linkedin|facebook|tiktok|youtube|x|twitter|threads)\.(?:com|net))(\/(?:(?:in|company|c|channel)\/)?@?(?!(?:share[\w.]*|log-?in|home|explore|watch|privacy|help|events|in|company)\/?(?:[?#]|$))(?!\S*\d{7})[\w.%-]{2,80})\/?(?:[?#]|$)/i.exec(String(u || "").trim());
    return m ? { red: HOSTS[m[2].toLowerCase()], url: "https://www." + m[1].toLowerCase() + m[3] } : null;
  }
  /* Un usuario en su red → su perfil, o null. */
  function deUsuario(red, us) {
    us = limpio(us).replace(/^@/, "");
    return REDES[red] && /^[\w.-]{2,60}$/.test(us) && !/\d{7}/.test(us) ? perfil(REDES[red].base + us) : null;
  }
  /* Qué es lo que escribió: { tipo: perfil | red | web | usuario | correo | telefono | nombre | nada, … }.
     «Ana, la conocí en el bar Luna» → nombre «Ana», lugar «el bar Luna». */
  function leer(texto) {
    var t = limpio(texto, 300), m;
    if (!t) return { tipo: "nada" };
    if (/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(t)) return { tipo: "correo", correo: t };
    if (/^[+(]?\d[\d\s().-]*$/.test(t) && digitos(t).length >= 7 && digitos(t).length <= 15) return { tipo: "telefono", telefono: t };
    if (/^(?:https?:\/\/|www\.)\S+$/i.test(t) || /^[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|gt|mx|es|io|co|app|me|info|biz|store|shop|studio|art|dev|ai|tv|us)(?:\/\S*)?$/i.test(t)) {
      var u = "https://" + t.replace(/^https?:\/\//i, "");
      if ((m = /^https:\/\/(?:wa\.me|api\.whatsapp\.com)\/\D*(\d{7,15})/i.exec(u))) return { tipo: "telefono", telefono: "+" + m[1] };
      var p = perfil(u); if (p) return { tipo: "perfil", perfil: p };
      return /^https:\/\/(?:[\w-]+\.)*(?:instagram|linkedin|facebook|tiktok|youtube|threads|twitter)\.(?:com|net)(?:[\/?#]|$)|^https:\/\/x\.com(?:[\/?#]|$)/i.test(u) ? { tipo: "red" } : { tipo: "web", web: u };
    }
    var red = Object.keys(REDES).filter(function (r) { return REDES[r].re.test(t.replace(/@\S+/g, " ")); })[0] || "";
    m = /(?:^|\s)@([\w.-]{2,60})(?=\s|$)/.exec(t) || (red && /^[\w.-]+$/.test(t.replace(REDES[red].re, "").replace(/\b(?:en|de|su|es|el)\b|:/gi, "").trim()) ? [0, t.replace(REDES[red].re, "").replace(/\b(?:en|de|su|es|el)\b|:/gi, "").trim()] : null) || (/^[\w-]*[._\d][\w.-]*$/.test(t) && /[a-z]/i.test(t) ? [0, t] : null);
    if (m) return { tipo: "usuario", usuario: m[1], red: red };
    m = /^(.+?)[,;]?\s+(?:(?:que|a quien)\s+)?(?:(?:la|lo|le|nos)\s+)?conoc(?:í|i|imos)\s+(?:(?:hoy|ayer|anoche)\s+)?en\s+(.+)$/i.exec(t);
    return m ? { tipo: "nombre", nombre: m[1], lugar: m[2].replace(/[.!]+$/, "") } : { tipo: "nombre", nombre: t };
  }
  /* La búsqueda de la propia red con el nombre: Juan mira y elige. Alma no la abre ni la lee. */
  function busquedas(nombre) {
    var q = encodeURIComponent(limpio(nombre, 80));
    return [{ red: "Instagram", url: "https://www.instagram.com/explore/search/keyword/?q=" + q }, { red: "LinkedIn", url: "https://www.linkedin.com/search/results/people/?keywords=" + q }];
  }
  /* El primer mensaje: corto, y dice de dónde se conocen. Lo manda Juan. d: { nombre, lugar, yo } */
  function mensaje(d) {
    var n = limpio(d.nombre, 60).split(" ")[0], yo = limpio(d.yo, 60).split(" ")[0], l = limpio(d.lugar, 80).replace(/^en\s+/i, "");
    return "¡Hola" + (n ? ", " + n : "") + "! " + (yo ? "Soy " + yo + ". " : "") + (l ? "Nos conocimos en " + l + " y me dio gusto platicar contigo." : "Me dio gusto conocerte.") + " ¿Seguimos en contacto?";
  }
  /* A dónde se escribe: WhatsApp necesita el código del país; con menos dígitos, no se adivina cuál es. */
  function whatsapp(tel, texto) { var d = digitos(tel).replace(/^00/, ""); return d.length >= 10 && d.length <= 15 ? "https://wa.me/" + d + (texto ? "?text=" + encodeURIComponent(texto) : "") : ""; }
  function correoUrl(c, texto) { return /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(c || "") ? "mailto:" + c + "?subject=" + encodeURIComponent("Gusto en conocerte") + "&body=" + encodeURIComponent(texto || "") : ""; }
  /* El contacto para el teléfono (vCard 3.0). d: { nombre, negocio, telefono, correo, enlaces: [url], lugar }. Un salto de línea en un
     dato no puede abrir otro campo. */
  function contacto(d) {
    var e = function (t) { return limpio(t, 300).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1"); }, n = limpio(d.nombre || d.negocio, 80) || "Persona nueva", i = n.indexOf(" ");
    var l = ["BEGIN:VCARD", "VERSION:3.0", "N:" + (i > 0 ? e(n.slice(i + 1)) + ";" + e(n.slice(0, i)) : ";" + e(n)) + ";;;", "FN:" + e(n)];
    if (d.negocio) l.push("ORG:" + e(d.negocio));
    if (digitos(d.telefono).length >= 7) l.push("TEL;TYPE=CELL:" + (/^\s*\+/.test(d.telefono) ? "+" : "") + digitos(d.telefono));
    if (correoUrl(d.correo)) l.push("EMAIL:" + d.correo);
    (d.enlaces || []).forEach(function (u) { if (/^https:\/\/\S+$/.test(u)) l.push("URL:" + u); });
    if (d.lugar) l.push("NOTE:" + e("Nos conocimos en " + limpio(d.lugar, 80).replace(/^en\s+/i, "")));
    return l.concat("END:VCARD", "").join("\r\n");
  }
  /* «Mi código»: lo que Juan escribió para cada opción → el enlace que abre su QR, o "" si falta algo. */
  function miEnlace(que, v) {
    v = limpio(v, 200); if (!v) return "";
    if (que === "WhatsApp") return whatsapp(/wa\.me\//i.test(v) ? v.split("wa.me/")[1] : v);
    var p = perfil(/^https?:\/\//i.test(v) ? v : /\.com\//i.test(v) ? "https://" + v : "") || deUsuario(que, v);
    return p && p.red === que ? p.url : "";
  }
  var API = { REDES: Object.keys(REDES), ERRORES: ERRORES, CARA: CARA, leer: leer, perfil: perfil, deUsuario: deUsuario, busquedas: busquedas, mensaje: mensaje, whatsapp: whatsapp, correoUrl: correoUrl, contacto: contacto, miEnlace: miEnlace };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  raiz.SAConecta = API;
})(typeof window !== "undefined" ? window : globalThis);
