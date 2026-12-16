/* ── La isla de Alma: las reglas (specs/2026-12-14-los-4-en-la-isla; Juan eligió «B · Isla anfitriona» el 14-dic-2026 en el
   banco pv:1krdDL5LjVvKLqcO7xYyNLGqbqMgpN-hS). Lógica pura, sin DOM: la usan js/alma-isla.js (la pinta) y la prueba
   .github/isla-reglas.js (node). Decisión 058 (docs/decisiones/058-los-4-en-la-isla.md).

   Juan, al elegir: «me gustaría que las notificaciones fueran lo más pequeño posible, o sea, que no fueran tan altas y que
   solo aparecieran notificaciones altas cuando mostremos alguna imagen en la notificación o algún archivo».
   Por eso el alto de un aviso sale de UNA sola función, forma(): una línea del alto mínimo de la isla (en el iPhone, la
   isla crece hacia los lados; en el iPad, cabe en la franja de la barra de estado) y SOLO si el aviso trae una imagen o un
   archivo válidos (adjuntoDe) crece hacia abajo para mostrar la miniatura o la ficha. La página nunca pone el alto por su
   cuenta: lo copia de forma() (lo revisa .github/isla-reglas.js).

   Dónde vive (aparato()): con la página debajo de la barra de estado (la app de Alma pone el inicio a pantalla completa).
   · iPhone con isla (zona segura de arriba de 51 a 70 pt, vertical): la isla de verdad mide 126 × 37,33 pt; empieza 11 pt
     abajo (14 pt en los Pro de zona 62). Una app no puede dibujar ENCIMA de la isla (iOS la pinta negra sobre todo), solo
     formas negras pegadas a ella: por eso el texto del aviso va a los dos lados de la isla, nunca en medio.
   · iPad (sin isla; barra de estado de 18 a 32 pt y pantalla ancha): una isla negra propia de Alma al centro de la franja.
   · Cualquier otro caso (Safari, la computadora, un iPhone con muesca o acostado): null; los 4 siguen en la barra de la app. */
(function (raiz) {
  "use strict";
  var R = {};
  R.ISLA = { w: 126, h: 37.33 };            // la isla del iPhone (14 Pro a 16 Pro Max), en pt
  R.MARGEN = 8;                             // aire a cada orilla de la pantalla cuando la isla crece
  R.AIRE = 14;                              // aire del texto a la orilla de la forma
  R.PEGADO = 8;                             // del texto a la isla de verdad (no se dibuja encima de ella)
  R.ALTO_ADJUNTO = { iphone: 54, ipad: 46 };// lo ÚNICO que hace un aviso más alto: la fila de la imagen o del archivo
  R.IPAD = { base: 64, izq: 210, der: 100, max: 460, min: 150 };   // la isla propia del iPad: sin aviso, 64 pt; la franja libre
  /* Alma en la isla (Decisión 059, docs/decisiones/059-alma-vive-en-la-isla.md; Juan, 14-dic-2026: «cuando Alma está
     minimizada, que solo está escuchando, Alma debería vivir en el Island… cuando estamos revisando páginas web… tal vez un
     Island más grande… el island no crece tanto»). Tres tamaños, todos de una línea (el alto de la isla), sin números sueltos:
     · escucha: la roca chiquita junto a la isla de la cámara (iPhone) o dentro de la isla propia (iPad), con un pulso leve;
       del tamaño de la isla. Lo de la nota no la agranda (va debajo, como el karaoke).
     · acompaña: crece poco hacia los lados con la roca y una línea («Leyendo contigo», el título de la página, la nota).
     · aviso: el de siempre (forma con un aviso sin «alma»), igual que antes.
     En alma-app la misma regla vive en Alma/AlmaEnIslaReglas.swift (los mismos números).
     Decisión 059 (docs/decisiones/059-alma-vive-en-la-isla.md) */
  R.TAMANOS = ["escucha", "acompana", "aviso"];
  R.ALMA = { roca: { iphone: 24, ipad: 14 }, aire: 8, pulso: 7, lado: { escucha: 40, acompana: 108 }, ipad: { acompana: 240 } };
  R.JUAN = ["aprobacion", "pago", "persona"];   // lo que espera a Juan (apps-script/cuatro.js, CUATRO_JUAN_)
  R.ROLES = ["coordinador", "buscador", "navegador", "revisor"];
  var PIDE = { aprobacion: "espera tu sí", pago: "aprobar pago", persona: "te toca a ti" };
  var PRIORIDAD = { pide: 3, termino: 2, trabado: 2, paso: 1 };

  function num(x) { x = Number(x); return isFinite(x) ? x : 0; }
  function texto(x) { return Math.ceil(num(x)) + 1; }   // lo medido, redondeado hacia arriba (un pelo menos y sale «…»)

  /* Dónde vive la isla en este aparato: null, o { tipo, ancho, arriba, isla: { x, y, w, h } } (en px de la página). */
  R.aparato = function (o) {
    o = o || {};
    var w = num(o.ancho), h = num(o.alto), a = num(o.arriba);
    if (w > 0 && w < 500 && h > w && a >= 51 && a <= 70) {
      return { tipo: "iphone", ancho: w, arriba: a, isla: { x: (w - R.ISLA.w) / 2, y: a >= 62 ? 14 : 11, w: R.ISLA.w, h: R.ISLA.h } };
    }
    if (w >= 600 && a >= 18 && a <= 32) {
      var ih = Math.min(18, a - 6);
      return { tipo: "ipad", ancho: w, arriba: a, isla: { x: w / 2 - R.IPAD.base / 2, y: (a - ih) / 2, w: R.IPAD.base, h: ih } };
    }
    return null;
  };
  /* La isla de una página sin isla de verdad (Decisión 060, docs/decisiones/060-sala-enlace-reunion-isla.md; Juan,
     15-dic-2026, de la Sala de Alma: «Alma no aparecía en el Island Bar… dijimos que iba en el Island Bar hasta arriba;
     también debería aparecer así en el iPad»). En Safari (iPhone o iPad) la isla de la cámara queda fuera de la página:
     la página pinta su propia isla negra arriba al centro, debajo de la barra de estado (arriba = la zona segura que sí le
     toca), con el alto de la isla de verdad en el teléfono y el de la isla del iPad en pantallas anchas. No tiene cámara en
     medio: la roca va a la izquierda y la línea a su derecha (forma con alma); sin alma, un aviso es la forma de siempre.
     Decisión 060 (docs/decisiones/060-sala-enlace-reunion-isla.md) */
  R.VIRTUAL = { y: 6, iphone: { w: R.ISLA.w, h: R.ISLA.h }, ipad: { w: 64, h: 26 } };
  R.virtual = function (o) {
    o = o || {};
    var w = num(o.ancho), a = Math.max(0, num(o.arriba)); if (!(w > 0)) return null;
    var tipo = w >= 600 ? "ipad" : "iphone", V = R.VIRTUAL[tipo];
    return { tipo: tipo, virtual: true, ancho: w, arriba: a, isla: { x: (w - V.w) / 2, y: a + R.VIRTUAL.y, w: V.w, h: V.h } };
  };

  /* Nunca dos islas (Decisión 061, docs/decisiones/061-nunca-dos-islas.md; Juan, 15-dic-2026: en el iPhone la isla virtual
     de la Sala quedaba justo debajo de la Dynamic Island y se veían dos islas: «no se ve bien»). Dónde va la isla de una
     página que no es la de la app:
     · «virtual»: iPad y computadora (no hay isla de verdad), arriba al centro, como en la Decisión 060.
     · «sobre-la-real»: iPhone con Dynamic Island, vertical y con la página debajo de la barra de estado (abierta desde inicio,
       standalone, o en la app de Alma): la forma negra va EXACTAMENTE encima de la isla de verdad (aparato()) y solo crece
       hacia los lados cuando Alma tiene algo que decir: se ve una sola isla que crece.
     · «fila-superior»: iPhone en una pestaña del navegador (Safari, Chrome, Firefox, Edge: todos WebKit; la página empieza
       debajo de la barra del navegador), con muesca, sin isla o acostado: no hay píldora; la nota va en la fila de arriba de
       la página.
     Decisión 061 (docs/decisiones/061-nunca-dos-islas.md) */
  R.PANTALLAS_CON_ISLA = [[393, 852], [402, 874], [420, 912], [430, 932], [440, 956]];   // en pt, de pie (14 Pro a 17 Pro Max y Air)
  R.tieneIslaReal = function (o) {
    o = o || {};
    var a = Math.min(num(o.ancho), num(o.alto)), b = Math.max(num(o.ancho), num(o.alto));
    return R.PANTALLAS_CON_ISLA.some(function (p) { return p[0] === a && p[1] === b; });
  };
  R.DONDE = ["sobre-la-real", "fila-superior", "virtual"];
  /* La forma sobre la isla de verdad: escuchando, la isla misma (no se ve nada más). Con algo que decir crece solo hacia
     los lados: con la hora de iOS arriba (desde inicio no se puede esconder, como sí hace la app con escondeHora) crece la
     roca a la izquierda (lo de «escucha» de la 059) y el punto de «te escucho» a la derecha, sin llegar a la hora ni a la
     señal y la batería, y la nota va en la fila de arriba de la página; sin la hora (la pantalla Sala de la app la esconde)
     crece con la nota adentro, como la isla de la app. */
  R.sobreLaReal = function (modo, ap, medida, conHora) {
    if (!ap || ap.virtual || ap.tipo !== "iphone") return null;
    if (R.tamanoDe({ alma: modo }) !== "acompana") return R.forma(null, ap);
    if (!conHora) return R.forma({ alma: "acompana" }, ap, medida);
    var I = ap.isla, A = R.ALMA, izq = A.lado.escucha, der = A.aire + A.pulso + A.aire;
    return { x: I.x - izq, y: I.y, w: I.w + izq + der, h: I.h, r: I.h / 2, adjunto: null, alma: "escucha" };
  };
  R.dondeVaLaIsla = function (o) {
    o = o || {};
    if (!o.esIphone) return "virtual";
    return o.standalone && o.tieneIsla && !o.acostado ? "sobre-la-real" : "fila-superior";
  };

  /* Una imagen o un archivo que el aviso puede mostrar; cualquier otra cosa no cuenta (y no hace alto el aviso). */
  R.adjuntoDe = function (x) {
    if (!x || typeof x !== "object") return null;
    var nombre = String(x.nombre || "").replace(/\s+/g, " ").trim().slice(0, 80), url = String(x.url || "").trim();
    if (x.tipo === "imagen" && /^(https:\/\/|data:image\/(png|jpe?g|webp|gif);base64,)/i.test(url)) return { tipo: "imagen", url: url, nombre: nombre };
    if (x.tipo === "archivo" && nombre) return { tipo: "archivo", nombre: nombre, peso: String(x.peso || "").slice(0, 20), url: /^https:\/\//i.test(url) ? url : "" };
    return null;
  };

  /* LA regla del alto (y del ancho): la forma negra de la isla para un aviso (o sin aviso: null).
     medida = lo que mide el texto en la página: iPhone { izq, der } (cada lado de la isla); iPad { linea }.
     Devuelve { x, y, w, h, r, adjunto } en px. Una línea = el alto mínimo; alto SOLO con imagen o archivo. */
  R.forma = function (aviso, ap, medida) {
    if (!ap) return null;
    var I = ap.isla, m = medida || {}, alma = aviso ? R.tamanoDe(aviso) : "", adj = aviso && !alma ? R.adjuntoDe(aviso.adjunto) : null, w, h, x;
    if (alma === "escucha" || alma === "acompana") return formaAlma(alma, ap, m);
    if (ap.tipo === "iphone") {
      if (!aviso) return { x: I.x, y: I.y, w: I.w, h: I.h, r: I.h / 2, adjunto: null };
      var tope = (ap.ancho - 2 * R.MARGEN - I.w) / 2;                       // lo que cabe a cada lado de la isla
      var lado = Math.min(tope, Math.max(texto(m.izq), texto(m.der), adj ? 120 : 0) + R.PEGADO + R.AIRE);
      w = I.w + 2 * Math.max(0, lado); x = (ap.ancho - w) / 2;
      h = I.h + (adj ? R.ALTO_ADJUNTO.iphone : 0);
      return { x: x, y: I.y, w: w, h: h, r: adj ? 26 : I.h / 2, adjunto: adj };
    }
    var maxW = Math.max(R.IPAD.min, Math.min(R.IPAD.max, 2 * (ap.ancho / 2 - R.IPAD.izq) - 10));
    w = !aviso ? I.w : Math.max(R.IPAD.min, Math.min(maxW, texto(m.linea) + 2 * R.AIRE, adj ? maxW : Infinity));
    if (adj) w = Math.max(w, Math.min(maxW, 300));
    h = I.h + (adj ? R.ALTO_ADJUNTO.ipad : 0);
    return { x: ap.ancho / 2 - w / 2, y: I.y, w: w, h: h, r: adj ? 14 : I.h / 2, adjunto: adj };
  };

  /* El tamaño de Alma en la isla de un aviso: «escucha», «acompana» o "" (un aviso de los de siempre). */
  R.tamanoDe = function (a) { var t = a && String(a.alma || "").replace("acompaña", "acompana"); return t === "escucha" || t === "acompana" ? t : ""; };
  /* La forma de Alma en la isla: siempre de una línea (I.h); escucha, del tamaño de la isla; acompaña, un poco más ancha. */
  function formaAlma(t, ap, m) {
    var I = ap.isla, A = R.ALMA, w, lado;
    if (ap.virtual) {
      /* sin cámara en medio: la roca a la izquierda y lo de Alma a su derecha; escucha, del tamaño de la isla; acompaña,
         crece poco (iPhone: lo que crecería la isla de verdad; iPad: lo mismo que su isla propia) */
      var d = A.roca[ap.tipo], dentro = A.aire + d + 6, tope = ap.tipo === "iphone" ? Math.min(ap.ancho - 2 * R.MARGEN, I.w + 2 * A.lado.acompana) : Math.min(ap.ancho - 2 * R.MARGEN, A.ipad.acompana);
      w = t === "escucha" ? Math.max(I.w, dentro + A.pulso + A.aire) : Math.max(I.w, Math.min(tope, dentro + texto(m.linea) + A.aire));
      return { x: (ap.ancho - w) / 2, y: I.y, w: w, h: I.h, r: I.h / 2, adjunto: null, alma: t };
    }
    if (ap.tipo === "iphone") {
      var tope = (ap.ancho - 2 * R.MARGEN - I.w) / 2;
      lado = t === "escucha" ? A.lado.escucha : Math.max(A.lado.escucha, Math.min(A.lado.acompana, texto(m.der) + R.PEGADO + A.aire));
      lado = Math.min(tope, lado); w = I.w + 2 * lado;
      return { x: (ap.ancho - w) / 2, y: I.y, w: w, h: I.h, r: I.h / 2, adjunto: null, alma: t };
    }
    var maxW = Math.max(R.IPAD.min, Math.min(R.IPAD.max, 2 * (ap.ancho / 2 - R.IPAD.izq) - 10));
    var base = A.aire + A.roca.ipad + 6 + A.pulso + A.aire;
    w = t === "escucha" ? Math.max(I.w, base) : Math.max(I.w, Math.min(maxW, A.ipad.acompana, A.aire + A.roca.ipad + 6 + texto(m.linea) + A.aire));
    return { x: ap.ancho / 2 - w / 2, y: I.y, w: w, h: I.h, r: I.h / 2, adjunto: null, alma: t };
  }
  /* Dónde va la roca dentro de la forma de Alma (centro y diámetro, en px de la página): en el iPhone, a la izquierda de la
     isla de la cámara (nunca encima de ella); en el iPad, a la izquierda de su isla propia. La usa la página para pintarla y
     sa-nav para que la roca viaje justo ahí al minimizarse. */
  R.rocaEn = function (fo, ap) {
    if (!fo || !ap) return null;
    var I = ap.isla, d = R.ALMA.roca[ap.tipo];
    var cx = ap.tipo === "iphone" && !ap.virtual ? I.x - R.PEGADO - d / 2 : fo.x + R.ALMA.aire + d / 2;
    return { x: cx, y: I.y + I.h / 2, d: d };
  };
  /* ¿La hora de iOS se esconde con este aviso? En el iPhone sí, salvo con Alma escuchando: es del tamaño de la isla y no
     llega a la hora (nunca en el iPad: ahí la isla cabe en la franja). */
  R.escondeHora = function (a, ap) { return !!ap && !ap.virtual && ap.tipo === "iphone" && R.tamanoDe(a) !== "escucha"; };

  /* Dónde se sientan los 4 (el centro de cada chispa): su casa (casa, abajo: UNA sola función). Dentro de la isla
     (durante un aviso): su centro. */
  R.asientos = function (ap) {
    if (!ap) return null;
    var I = ap.isla, out = {};
    R.ROLES.forEach(function (r, i) { out[r] = R.casa(i, ap); });
    out.centro = { x: I.x + I.w / 2, y: I.y + I.h / 2 };
    return out;
  };

  /* ── LOS 4 VIVEN EN LA ISLA (Decisión 062, docs/decisiones/062-los-4-viven-en-la-isla.md; Juan, 15-dic-2026: «Siempre que
     tengamos alguna pantalla donde intervienen los 4 fantásticos, salen siempre del Island Bar. Ya cuando descansan van y se
     posicionan en el Island Bar, disponibles. De ahí salen y ahí se esconden cuando terminan las tareas, o cuando se les
     llama tienen que salir de ahí y ponerse a trabajar»). UNA sola regla de dónde viven y por dónde salen y vuelven, para
     toda pantalla (la isla del inicio, el destello que archivan, lo que venga). En alma-app, la misma regla con los mismos
     números: Alma/LosCuatroIslaReglas.swift (y LosCuatroIsla.punto los pinta).
     · dondeViven({ ancho, alto, arriba, app, barra }): «isla» (la de la cámara del iPhone o la propia del iPad, en la app),
       «virtual» (el navegador del iPad o la computadora: la isla virtual de Decisión 060) o «arriba» (el navegador del
       iPhone: nunca dos islas, salen y entran por arriba al centro, bajo la isla de verdad).
     · casa(i, ap, ancho): donde descansan, visibles y disponibles (iPhone: la oreja entre la hora y la isla; iPad y
       virtual: dos a cada lado; arriba: por encima del borde, al centro).
     · salir(i, ap, ancho, trabajo, ms) y volver(i, ap, ancho, desde, ms): un cuadro del viaje { x, y, escala, u }, uno tras
       otro (escalon_ms), con curva (nada va en línea recta), creciendo del tamaño de reposo al de trabajo y al revés.
     Los tiempos van en ms del reloj de la roca (pásalos por SANav.rocaMs: a la base de 0,6 duran 1/0,6 más; la app usa
     los segundos ya estirados: 1,1 · 0,9 · 0,15). Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
  R.LOS4 = { oreja_desde: 39.5, oreja_paso: 10.5, ipad_aire: 15, ipad_paso: 19, arriba_fuera: 12, arriba_paso: 14,
    sale_ms: 660, vuelve_ms: 540, escalon_ms: 90, arco: 40, reposo: 0.55 };
  R.dondeViven = function (o) {
    o = o || {};
    var ap = R.aparato(o);
    if (ap) return { modo: "isla", ap: ap, ancho: ap.ancho };
    var w = num(o.ancho);
    if (!o.app && w >= 600) { var v = R.virtual({ ancho: w, arriba: Math.max(num(o.arriba), num(o.barra)) }); if (v) { v.tipo = "ipad"; return { modo: "virtual", ap: v, ancho: w }; } }   // barra: el borde de abajo de la barra de arriba de la página (la isla va debajo, nunca encima de la hora)
    return { modo: "arriba", ap: null, ancho: w };
  };
  function idx(i) { i = Math.round(num(i)); return Math.max(0, Math.min(3, i)); }
  R.casa = function (i, ap, ancho) {
    var k = idx(i), L = R.LOS4;
    if (!ap) return { x: num(ancho) / 2 + (k - 1.5) * L.arriba_paso, y: -L.arriba_fuera };
    var I = ap.isla, cy = I.y + I.h / 2;
    if (ap.tipo === "iphone") return { x: I.x - L.oreja_desde + k * L.oreja_paso, y: cy };
    var lado = k < 2 ? -1 : 1, j = k < 2 ? 1 - k : k - 2;
    return { x: ap.ancho / 2 + lado * (I.w / 2 + L.ipad_aire + L.ipad_paso * j), y: cy };
  };
  R.avance = function (i, ms, dur) {
    if (!(dur > 0) || !isFinite(ms)) return 1;
    var u = Math.max(0, Math.min(1, (ms - idx(i) * R.LOS4.escalon_ms) / dur));
    return u * u * (3 - 2 * u);
  };
  R.curva = function (i, a, b, u) {
    var k = idx(i) * 2 - 3, c = { x: (a.x + b.x) / 2 + k * R.LOS4.arco * 0.6, y: Math.min(a.y, b.y) + R.LOS4.arco };
    var v = Math.max(0, Math.min(1, num(u))), w = 1 - v;
    return { x: w * w * a.x + 2 * w * v * c.x + v * v * b.x, y: w * w * a.y + 2 * w * v * c.y + v * v * b.y };
  };
  R.salir = function (i, ap, ancho, trabajo, ms) {
    var u = R.avance(i, ms, R.LOS4.sale_ms), p = R.curva(i, R.casa(i, ap, ancho), trabajo, u);
    return { x: p.x, y: p.y, escala: R.LOS4.reposo + (1 - R.LOS4.reposo) * u, u: u };
  };
  R.volver = function (i, ap, ancho, desde, ms) {
    var u = R.avance(i, ms, R.LOS4.vuelve_ms), p = R.curva(i, desde, R.casa(i, ap, ancho), u);
    return { x: p.x, y: p.y, escala: 1 - (1 - R.LOS4.reposo) * u, u: u };
  };

  /* ── ARCHIVAR EN LA ISLA (Juan, 15-dic-2026: «Las tareas que están orbitando cuando se resuelven… deberían de pasar al
     Island Bar con los 4 fantásticos. Entonces, pum, se va para allá, como que se convierte en un destello y Alma se lo
     manda a los 4 fantásticos para que lo archiven»). Un pedido en órbita que se resuelve (listo) se encoge hasta ser un
     destello (un punto de luz con su tinte), Alma hace su gesto «listo» y el destello vuela en curva hasta donde viven Los
     4 (dondeViven): en la app, la isla de verdad (Los 4 entran a recibirlo y la isla dice «Archivado»); en el navegador
     del iPad o la computadora, la isla virtual; en el navegador del iPhone sube hasta arriba al centro, se desvanece bajo
     la isla de verdad y el aviso sale bajito en la página. Varios a la vez: en fila (fila_ms), como mucho max destellos
     (nunca más de 3 por segundo); el resto se cuenta en el aviso. Con «reducir movimiento», un fundido y el aviso.
     ARCHIVAR (ms del reloj de la roca, pásalos por SANav.rocaMs): encoge_ms (el anillo se vuelve punto), vuela_ms (el
     viaje), recibe_ms (la isla lo recibe antes del aviso), fila_ms (entre uno y otro), pausa_ms (el check se ve antes de
     irse), arco (px que sube la curva), lado (px que se abre hacia un lado), punto (px del destello), corto (letras del
     nombre en el aviso), cada_ms (entre dos tandas: nunca más de max destellos en un segundo), aviso_ms (lo que dura el aviso
     bajito de la página, el mismo de la isla), tinte (el del check: su color si el pedido no trae otro). */
  R.ARCHIVAR = { max: 3, encoge_ms: 150, vuela_ms: 400, recibe_ms: 200, fila_ms: 90, pausa_ms: 420, arco: 70, lado: 46, punto: 7, corto: 22, cada_ms: 1000, aviso_ms: 3200, tinte: "#93B78E" };
  R.cortoDe = function (n) {
    var t = linea(n, 120) || "Pedido";
    return t.length > R.ARCHIVAR.corto ? t.slice(0, R.ARCHIVAR.corto - 1).replace(/\s+$/, "") + "…" : t;
  };
  /* o: { ancho, alto, arriba, app, barra, reducir, tareas: [{ id, nombre, tinte }] } → el plan, o null sin tareas:
     { modo, ap, destino: { x, y }, aviso: "isla" | "pagina", fundido, fila: [{ id, nombre, corto, tinte, espera_ms }],
       resto, quien, etiqueta, puente: { accion: "archivar", tareas: [{ nombre, tinte }], resto } (solo en la app) } */
  R.archivar = function (o) {
    o = o || {};
    var A = R.ARCHIVAR, ts = (Array.isArray(o.tareas) ? o.tareas : []).filter(function (t) { return t && (t.nombre || t.id); });
    if (!ts.length) return null;
    var dv = R.dondeViven(o), ap = dv.ap, I = ap && ap.isla;
    var destino = I ? { x: I.x + I.w / 2, y: I.y + I.h / 2 } : { x: dv.ancho / 2, y: -A.punto };
    var fila = ts.slice(0, A.max).map(function (t, k) {
      var c = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(t.tinte || "")) ? String(t.tinte) : A.tinte;
      return { id: linea(t.id, 90), nombre: linea(t.nombre, 120) || "Pedido", corto: R.cortoDe(t.nombre), tinte: c, espera_ms: k * A.fila_ms };
    });
    var resto = ts.length - fila.length, n = ts.length;
    return { modo: dv.modo, ap: ap, destino: destino, aviso: dv.modo === "arriba" ? "pagina" : "isla", fundido: !!o.reducir,
      /* la línea del aviso: a la izquierda lo que pasó (cabe siempre, aun en la oreja del iPhone), a la derecha el nombre corto
         (se corta con «…» si no cabe); con varios, cuántas y sus nombres */
      fila: fila, resto: resto, quien: n === 1 ? "Archivado" : n + " archivadas", texto: fila.map(function (f) { return f.corto; }).join(", ") + (resto ? " y " + resto + " más" : ""),
      puente: o.app ? { accion: "archivar", tareas: fila.map(function (f) { return { nombre: f.corto, tinte: f.tinte }; }), resto: resto } : null };
  };

  /* LA ENTRADA DE LA ISLA (Juan, 14-dic-2026: el mismo espacio será el del modo En vivo del Estudio de música y el de los
     avisos en general; Los 4 son el primer usuario, no el único). Cualquier parte de la app le manda un aviso con
     AlmaIsla.avisar(aviso) o deja un estado fijo con AlmaIsla.estado(aviso); avisoDe lo deja en su forma única:
       { id, quien, texto, etiqueta, color, icono, adjunto, botones, fijo, tarjeta }
     · quien, texto y etiqueta: UNA línea (los saltos se juntan y se cortan a su tope): la regla del alto no cambia.
     · color: «#rgb» o «#rrggbb» (el punto y la etiqueta); icono: «punto» (de fábrica) o «vivo» (un punto que late).
     · adjunto: imagen o archivo (adjuntoDe): lo único que hace alto el aviso.
     · botones: hasta 2, { texto, valor, principal } («Aceptar» / «No»); van en la tarjeta que baja al tocar.
     · fijo: se queda hasta que se contesta o se quita (AlmaIsla.quitar(id)); sin fijo se recoge solo.
     · tarjeta: { titulo, texto } lo que dice la tarjeta al tocar (si no, quien y texto).
     · alma: «escucha» o «acompana» (Decisión 059): es Alma misma en la isla, con su roca; nunca alto (sin adjunto).
     Devuelve null si no trae ni quien ni texto (ni alma). */
  R.MAX = { quien: 24, texto: 90, etiqueta: 22, boton: 18, tarjeta: 240 };
  function linea(x, n) { return String(x == null ? "" : x).replace(/\s+/g, " ").trim().slice(0, n); }
  R.avisoDe = function (x) {
    if (!x || typeof x !== "object") return null;
    var quien = linea(x.quien, R.MAX.quien), texto = linea(x.texto, R.MAX.texto), alma = R.tamanoDe(x);
    if (!quien && !texto && !alma) return null;
    var color = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(x.color || "")) ? String(x.color) : "";
    var botones = (Array.isArray(x.botones) ? x.botones : []).map(function (b) {
      b = b || {}; var t = linea(b.texto, R.MAX.boton);
      return t ? { texto: t, valor: linea(b.valor == null ? t : b.valor, 40), principal: !!b.principal } : null;
    }).filter(Boolean).slice(0, 2);
    var tj = x.tarjeta && typeof x.tarjeta === "object" ? { titulo: linea(x.tarjeta.titulo, R.MAX.texto), texto: linea(x.tarjeta.texto, R.MAX.tarjeta) } : null;
    return { id: linea(x.id, 60), quien: quien, texto: texto, etiqueta: linea(x.etiqueta, R.MAX.etiqueta), color: color,
      icono: x.icono === "vivo" ? "vivo" : "punto", adjunto: alma ? null : R.adjuntoDe(x.adjunto), botones: botones, fijo: !!x.fijo, tarjeta: tj, alma: alma };
  };

  function pideDe(a) { return !!a && (a.estado === "durmiendo" || a.estado === "trabado") && R.JUAN.indexOf(a.espera) >= 0; }
  R.pide = pideDe;

  /* Los avisos nuevos entre dos lecturas del Hub (la píldora de apps-script/cuatro.js: encendido y, de cada uno, rol,
     estado, progreso, paso y espera; adjunto si un día lo trae). Sin la lectura anterior (recién abierto) solo sale lo que
     espera a Juan. Ordenados: lo que espera a Juan primero. */
  R.avisosDe = function (antes, ahora) {
    if (!ahora || !ahora.ok || !ahora.encendido) return [];
    var prev = {};
    ((antes && antes.ok && antes.encendido && antes.agentes) || []).forEach(function (a) { prev[a.rol] = a; });
    var out = [];
    (ahora.agentes || []).forEach(function (a) {
      if (R.ROLES.indexOf(a.rol) < 0) return;
      var p = prev[a.rol] || null, tipo = "", etiqueta = "";
      if (pideDe(a)) { if (!(p && pideDe(p) && p.espera === a.espera)) { tipo = "pide"; etiqueta = PIDE[a.espera]; } }
      else if (!p) return;
      else if (a.estado === "terminado" && p.estado !== "terminado") { tipo = "termino"; etiqueta = "terminó"; }
      else if (a.estado === "trabado" && p.estado !== "trabado") { tipo = "trabado"; etiqueta = "se trabó"; }
      else if (a.estado === "trabajando" && a.paso && a.paso !== p.paso) { tipo = "paso"; etiqueta = ""; }
      if (!tipo) return;
      out.push({ id: a.rol + ":" + tipo + ":" + (a.espera || "") + ":" + String(a.paso || "").slice(0, 40), rol: a.rol, tipo: tipo, etiqueta: etiqueta,
        espera: tipo === "pide" ? a.espera : "", texto: String(a.paso || "").replace(/\s+/g, " ").trim().slice(0, 140), fijo: tipo === "pide",
        adjunto: R.adjuntoDe(a.adjunto) });
    });
    return out.sort(function (x, y) { return PRIORIDAD[y.tipo] - PRIORIDAD[x.tipo]; });
  };

  if (typeof module !== "undefined" && module.exports) module.exports = R;
  else raiz.AlmaIslaReglas = R;
})(typeof window !== "undefined" ? window : this);
