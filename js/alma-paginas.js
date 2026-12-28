/* Las páginas que se pueden pedir por su nombre: «abre los chats» (Juan, 28-dic-2026: «cuando se le pida una página a Alma… que subieran varias
   pantallas y hasta que encuentra la página correcta y te la pone en pantalla»). Una sola lista: la usan alma/guia.html (el muro) y el chat del
   inicio (js/sa-nav.js, chatEnviar). c = su celda en assets/alma/guia/atlas.jpg · w = cómo se pide · ir = abre un camino en vez de una página.
   Decisión 239 (docs/decisiones/239-paginas-que-te-guian.md) */
(function (w) {
  "use strict";
  var P = [
    { c: 0, n: "Pruébate unas gafas", w: "gafas lentes wearables", url: "wearables.html" },
    { c: 1, n: "Inicio", w: "inicio casita", url: "inicio.html" },
    { c: 2, n: "Conversaciones", w: "chat chats conversacion conversaciones", url: "conversaciones.html" },
    { c: 3, n: "Conectar", w: "conectar", url: "conectar.html" },
    { c: 4, n: "Epi", w: "epi turnos", url: "https://epi.spacioam.com/" },
    { c: 5, n: "Jam Studio", w: "jam studio estudio musica piano", url: "musica-estudio.html" },
    { c: 6, n: "Avisos", w: "aviso avisos notificaciones", url: "avisos.html" },
    { c: 12, n: "Cocina", w: "cocina recetas recetario", url: "cocina.html" },
    { c: 9, n: "Proyectos", w: "proyecto proyectos", url: "proyectos.html" },
    { c: 14, n: "Correos", w: "correo correos", url: "correos.html" },
    { c: 7, n: "Una estancia", w: "estancia reservar hospedaje apartamento", ir: "estancia", foto: "patio" },
    { c: 8, n: "Ser socio", w: "socio socios propietario", ir: "socio", foto: "maqueta" },
    { c: 13, n: "Conocer Alma", w: "alma empezar conocer", ir: "alma", foto: "estudio" }
  ];
  function llano(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function palabras(t) { return llano(t).split(/[^a-z0-9]+/).filter(Boolean); }
  var VACIAS = { la: 1, el: 1, los: 1, las: 1, un: 1, una: 1, unas: 1, mi: 1, mis: 1, de: 1, del: 1, a: 1, al: 1, pagina: 1, pantalla: 1, por: 1, favor: 1, en: 1, que: 1, quiero: 1, ver: 1, abre: 1, abreme: 1, pruebate: 1 };
  /* La que más se parece a lo escrito en «Pídele una página a Alma»; null si ninguna. */
  function halla(t) {
    var q = palabras(t).filter(function (x) { return !VACIAS[x]; }), m = 0, r = null;
    P.forEach(function (p) {
      var k = palabras(p.w + " " + p.n), n = 0;
      q.forEach(function (y) { if (k.some(function (z) { return z === y || (y.length > 3 && z.indexOf(y.slice(0, -1)) === 0); })) n++; });
      if (n > m) { m = n; r = p; }
    });
    return r;
  }
  /* En el chat, solo una orden limpia: «abre X» y nada más. Con cualquier otra palabra («abre los correos de Ana») le toca a Alma. */
  function orden(t) {
    var m = /^\s*(?:alma[\s,]+)?(?:por favor[\s,]+)?(?:abre(?:me)?|muestrame|llevame a|vamos a)\s+(.{2,40}?)(?:[\s,]+por favor)?\s*[.!]*\s*$/.exec(llano(t)); if (!m) return null;
    var q = palabras(m[1]).filter(function (x) { return !VACIAS[x]; }); if (!q.length) return null;
    var l = P.filter(function (p) { var k = palabras(p.w); return p.url && q.every(function (x) { return k.indexOf(x) >= 0; }); });
    return l.length === 1 ? l[0] : null;
  }
  w.AlmaPaginas = { lista: P, halla: halla, orden: orden };
})(typeof window !== "undefined" ? window : globalThis);
