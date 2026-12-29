/* SAConecta · Conectar con una persona nueva (Juan, 28-dic-2026; Decisión 233 (docs/decisiones/233-conectar.md))
   «Una forma sencilla para conectar con personas nuevas. Puede ser foto, nombre, referencia o datos más específicos.»
   La lógica de alma/conectar.html, sin red y sin pantalla: qué dato es lo que Juan escribió, el enlace de un perfil, la búsqueda
   en Instagram, LinkedIn y Google (la abre él, mira y elige), el contacto para su teléfono, el primer mensaje y el enlace de «Mi código».
   A un buscador solo va el nombre y, si Juan lo escribió, el lugar donde se conocieron (Juan, 29-dic-2026). Al Hub lo escrito
   va solo cuando Juan toca «Que Alma busque», y solo el nombre, el lugar y la ciudad (pedido); lo que el Hub encuentra se revisa
   aquí otra vez (candidatos). Lo que Juan escribe en Teléfono y Correo nunca va a un buscador (con la foto de una tarjeta sí viajan
   en la foto). Pruebas: .github/conectar.js. */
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
    foto: "No pude abrir esa foto. Prueba con otra.", lectura: "No pude leer la foto ahora. Prueba otra vez.", red: "No pude conectar con el Hub. Revisa tu internet y prueba otra vez.",
    busca: "Para que Alma busque, deja en Nombre su nombre y su apellido, o escribe dónde se conocieron.", busqueda: "No pude buscar ahora. Prueba otra vez, o usa los botones: los abres tú.",
    sinbuscar: "Alma no pudo hacer esta búsqueda. Te quedan los botones: los abres tú.", ocupado: "El Hub está ocupado. Prueba otra vez en un momento."
  };
  var FIJAS = ["Instagram", "LinkedIn", "Facebook", "TikTok", "X"];
  var CARA = "No reconozco a nadie por su cara ni busco con ella. Si tienes su tarjeta, su usuario o su nombre, empezamos por ahí.";
  var limpio = function (t, n) { t = String(t == null ? "" : t).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060\ufeff]+/g, " ").replace(/\s+/g, " ").trim(); return Array.from(t).slice(0, n || 120).join("").trim(); };
  var digitos = function (t) { return String(t || "").replace(/\D/g, ""); };

  /* El enlace de un perfil → { red, url } sin lo que rastrea; null si no es de una red o no es un perfil. */
  function perfil(u) {
    var m = /^https?:\/\/(?:(?:www|\w\w?)\.)?((instagram|linkedin|facebook|tiktok|youtube|x|twitter|threads)\.(?:com|net))(\/(?:(?:in|company|c|channel)\/)?@?(?!(?:share[\w.]*|log-?in|home|explore|watch|privacy|help|events|in|company)\/?(?:[?#]|$))[\w.%-]{2,80})\/?(?:[?#]|$)/i.exec(String(u || "").trim());
    return m ? { red: HOSTS[m[2].toLowerCase()], url: "https://www." + m[1].toLowerCase() + m[3] } : null;
  }
  /* Un usuario en su red → su perfil, o null. */
  function deUsuario(red, us) {
    us = limpio(us).replace(/^@/, "");
    return REDES[red] && /^[\w.-]{2,60}$/.test(us) && digitos(us).length < 7 ? perfil(REDES[red].base + us) : null;
  }
  /* Solo el nombre del sitio, para que Juan vea a dónde va antes de abrirlo. */
  function sitio(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } }
  /* Un enlace → perfil | red | telefono (wa.me) | web | raro. Nadie lo abre ni lo lee: es para el navegador de Juan. */
  function deEnlace(t) {
    var u = "https://" + t.replace(/^https?:\/\//i, ""), p = perfil(u), m = /^https:\/\/(?:wa\.me|api\.whatsapp\.com)\/\D*(\d{7,15})/i.exec(u), o;
    if (m) return { tipo: "telefono", telefono: "+" + m[1] };
    if (p) return { tipo: "perfil", perfil: p };
    if (/^https:\/\/(?:[\w-]+\.)*(?:instagram|linkedin|facebook|tiktok|youtube|threads|twitter)\.(?:com|net)(?:[\/?#]|$)|^https:\/\/x\.com(?:[\/?#]|$)/i.test(u)) return { tipo: "red" };
    try { o = new URL(u); } catch (e) { return { tipo: "raro" }; }
    return o.username || o.password || !/\.[a-z][a-z\d-]+$/i.test(o.hostname) ? { tipo: "raro" } : { tipo: "web", web: u };
  }
  /* El teléfono (6 a 15 dígitos) y el correo salen del texto a su casilla → { telefono, correo, resto }. */
  function separar(texto) {
    var o = { telefono: "", correo: "" }, t = limpio(String(texto == null ? "" : texto).normalize("NFKC").replace(/[\u2010-\u2015\u2212]/g, "-"), 300), QUE = "(^|[\\s,;:(])(?:(?:tel(?:[eé]fono)?|cel(?:ular)?|m[oó]vil|whats ?app|correo|e-?mail)[.:]*\\s*)?";
    t = t.replace(new RegExp(QUE + "([^\\s@,;:<>()]+@[^\\s@,;:<>()]+)", "gi"), function (x, a, c) { if (o.correo) return x; o.correo = c.replace(/[.!?]+$/, ""); return a + " "; });
    t = t.replace(new RegExp(QUE + "(\\+?\\(?\\d[\\d\\s().-]*\\d)(?=$|[\\s,;:.!?)])", "gi"), function (x, a, n) { var d = digitos(n).length; if (o.telefono || d < 6 || d > 15) return x; if (/^\([^)]*$/.test(n)) { a += "("; n = n.slice(1); } o.telefono = n; return a + " "; });
    o.resto = t.replace(/[(<]\s*[>)]/g, " ").replace(/\s*[,;](?:\s*[,;])*/g, ",").replace(/,/g, ", ").replace(/^[\s,;:|)-]+|[\s,;:.|(-]+$/g, "").replace(/\s+/g, " ");
    return o;
  }
  var DOMINIO = "[\\w-]+(?:\\.[\\w-]+)*\\.(?:com|net|org|gt|mx|es|io|co|app|me|info|biz|store|shop|studio|art|dev|ai|tv|us)";
  var ENLACE = new RegExp("(?:^|[\\s,;(])((?:https?:\\/\\/|www\\.)\\S+|" + DOMINIO + "\\/\\S*)", "i"), SOLO_DOMINIO = new RegExp("^" + DOMINIO + "$", "i");
  /* Qué es lo que escribió: { tipo: perfil | red | web | duda | raro | usuario | correo | telefono | nombre | nada, telefono, correo, … }.
     «Ana, la conocí en el bar Luna» → nombre «Ana», lugar «el bar Luna». «ana.art» → duda: puede ser su página o su usuario. */
  function leer(texto) {
    var t = limpio(texto, 300), m = ENLACE.exec(t), s, r, x, y;
    if (m) {
      s = separar(t.replace(m[1], " ")); x = deEnlace(m[1].replace(/[.,;)]+$/, "")); y = nombrar(s.resto);
      if (/^[\p{L}.'’-]+(?: [\p{L}.'’-]+){0,3}$/u.test(y.nombre) && !redDe(y.nombre)) Object.assign(s, y);   // «Ana https://…»; el texto de compartir de una red no es un nombre
      x.telefono = x.telefono || s.telefono; return Object.assign(s, x);
    }
    s = separar(t); r = s.resto;
    if (!r) { s.tipo = s.correo ? "correo" : s.telefono ? "telefono" : "nada"; return s; }
    if (SOLO_DOMINIO.test(r)) { x = deEnlace(r); return Object.assign(s, x.tipo === "web" ? { tipo: "duda", web: x.web, usuario: r } : x); }
    var red = redDe(r), solo = red && r.replace(REDES[red].re, "").replace(/\b(?:en|de|su|es|el)\b|:/gi, "").trim();
    m = /(?:^|\s)@([\w.-]{2,60})(?=[\s,]|$)/.exec(r) || (red && /^[\w.-]+$/.test(solo) ? [0, solo] : null) || (/^[\w-]*[._\d][\w.-]*$/.test(r) && /[a-z]/i.test(r) ? [0, r] : null);
    return Object.assign(s, m ? { tipo: "usuario", usuario: m[1], red: red } : Object.assign({ tipo: "nombre" }, nombrar(r)));
  }
  function redDe(t) { return Object.keys(REDES).filter(function (r) { return REDES[r].re.test(t.replace(/@\S+/g, " ")); })[0] || ""; }
  function nombrar(t) {
    var m = /^(.+?)[,;]?\s+(?:(?:que|a quien)\s+)?(?:(?:la|lo|le|nos)\s+)?conoc(?:í|i|imos)\s+(?:(?:hoy|ayer|anoche)\s+)?en\s+(.+)$/i.exec(t);
    return m ? { nombre: m[1], lugar: m[2].replace(/[.!]+$/, "") } : { nombre: t };
  }
  /* Los botones para buscar un NOMBRE: los abre Juan en su navegador, mira y elige. Con @ o con 6 dígitos o más no es solo un nombre: sin botones. */
  function busquedas(nombre, lugar) {
    var n = limpio(String(nombre == null ? "" : nombre).normalize("NFKC"), 80), q = encodeURIComponent(n);
    if (!/\p{L}/u.test(n) || /@/.test(n) || (n.match(/\p{Nd}/gu) || []).length >= 6) return [];
    var L = [{ red: "Instagram", url: "https://www.instagram.com/explore/search/keyword/?q=" + q }, { red: "LinkedIn", url: "https://www.linkedin.com/search/results/people/?keywords=" + q }, { red: "Google", url: "https://www.google.com/search?q=" + q }];
    /* Juan, 29-dic-2026: «simplemente buscar personas que conozco en redes sociales como para hacer una conexión más fácil… Lo único
       que quiero es facilitarlo». Con el lugar donde se conocieron, la búsqueda lo suma y aparece la cuenta del lugar: ahí, en sus
       etiquetadas y sus seguidores, suele estar la persona. Sigue abriéndola Juan y sigue eligiendo él. Decisión 233 (anexo). */
    var l = limpio(String(lugar == null ? "" : lugar).normalize("NFKC"), 80).replace(/^en\s+/i, ""), ql = encodeURIComponent(l), nl = encodeURIComponent(n + " " + l);
    /* El teléfono y el correo nunca van a un buscador: los dígitos se cuentan con el nombre y el lugar juntos, y un enlace no es un lugar. */
    var dig = ((n + " " + l).match(/\p{Nd}/gu) || []).length;
    if (!l || !/\p{L}/u.test(l) || l.indexOf("@") >= 0 || dig >= 6 || /:\/\/|\bwww\./i.test(l)) return L;
    return [L[0], { red: "Instagram · " + l, url: "https://www.instagram.com/explore/search/keyword/?q=" + ql },
      { red: "LinkedIn", url: "https://www.linkedin.com/search/results/people/?keywords=" + nl }, { red: "Google", url: "https://www.google.com/search?q=" + nl + encodeURIComponent(" instagram") },
      { red: "Facebook", url: "https://www.facebook.com/search/people/?q=" + q }, { red: "TikTok", url: "https://www.tiktok.com/search/user?q=" + q }];
  }
  /* «Que Alma busque» (Juan, 29-dic-2026: «simplemente buscar personas que conozco en redes sociales como para hacer una conexión
     más fácil»). Decisión 233 (anexo 2). Lo único que sale al Hub: { nombre, apellido, lugar, ciudad }, o null si no hay qué buscar.
     Con apellido, el Hub busca a la persona; con solo el nombre de pila, busca la cuenta del lugar. El teléfono, el correo y un
     enlace no salen por aquí: cada casilla lleva solo letras, dígitos, espacio, punto, apóstrofo, guion y & (la misma lista que en
     el Hub, conectaPedido_), nada que parezca un dominio, y los dígitos se cuentan con las tres casillas juntas. */
  var LETRAS = /^[\p{L}\p{M}\p{Nd} .\u0027\u2019&-]*$/u, PARECE_DOMINIO = /\p{L}\.\p{L}{2,}/u;   /* letra, punto y dos letras o más, en cualquier parte: «Dr. Ana», «Co.» y «S.A.» pasan */
  function pedido(nombre, lugar, ciudad) {
    var n = limpio(String(nombre == null ? "" : nombre).normalize("NFKC"), 80), l = limpio(String(lugar == null ? "" : lugar).normalize("NFKC"), 80).replace(/^en\s+/i, ""), c = limpio(String(ciudad == null ? "" : ciudad).normalize("NFKC"), 60), todo = n + " " + l + " " + c;
    if (!/\p{L}{2}/u.test(n) || !LETRAS.test(todo) || PARECE_DOMINIO.test(todo) || (todo.match(/\p{Nd}/gu) || []).length >= 6) return null;
    var i = n.indexOf(" "), o = { nombre: i < 0 ? n : n.slice(0, i), apellido: i < 0 ? "" : n.slice(i + 1), lugar: l, ciudad: c };
    return o.apellido || /\p{L}{3}/u.test(l) ? o : null;
  }
  /* Lo que el Hub encontró → hasta 6 { red, url, nombre, por_que }: solo el perfil de una de las cinco redes fijas, sin repetir y
     sin lo que rastrea. Lo que no pasa por perfil() no se muestra, y tampoco una dirección con %, que termina en .php o que es
     /tv, /p o /l. modo «lugar»: son cuentas del lugar, no de una persona. */
  function candidatos(lista, modo) {
    var vistos = {}, L = [];
    (Array.isArray(lista) ? lista : []).forEach(function (x) {
      var p = perfil(x && x.url), n = limpio(x && x.nombre, 60), k = p && p.url.toLowerCase();
      if (!p || FIJAS.indexOf(p.red) < 0 || !n || vistos[k] || L.length >= 6 || /%|\.php$|\/(?:tv|p|l)$/.test(k) || /linkedin\.com\/(?:in|company)\//.test(k) && /\/in\//.test(k) === (modo === "lugar")) return;
      vistos[k] = 1; L.push({ red: p.red, url: p.url, nombre: n, por_que: limpio(x.por_que, 160) });
    });
    return L;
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
    if (digitos(d.telefono).length >= 6) l.push("TEL;TYPE=CELL:" + (/^\s*\+/.test(d.telefono) ? "+" : "") + digitos(d.telefono));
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
  var API = { REDES: Object.keys(REDES), ERRORES: ERRORES, CARA: CARA, leer: leer, separar: separar, sitio: sitio, perfil: perfil, deUsuario: deUsuario, busquedas: busquedas, pedido: pedido, candidatos: candidatos, mensaje: mensaje, whatsapp: whatsapp, correoUrl: correoUrl, contacto: contacto, miEnlace: miEnlace };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  raiz.SAConecta = API;
})(typeof window !== "undefined" ? window : globalThis);
