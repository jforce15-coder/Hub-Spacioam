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
  R.IPAD = { base: 64, izq: 210, der: 100, max: 460, min: 150, bajo: 6 };   // bajo: el aire entre la barra de estado y un aviso (Decisión 108)   // la isla propia del iPad: sin aviso, 64 pt; la franja libre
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
  var PRIORIDAD = { apagados: 4, pide: 3, termino: 2, trabado: 2, paso: 1 };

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
      /* plegada, la isla mide EXACTAMENTE la barra de estado de Apple (la zona segura de arriba) y vive en ella, nunca
         debajo (Juan, 17-dic-2026: «el island bar tiene que ser de la misma altura que lo que ocupa el header… la batería,
         el Wi-Fi, la hora… Ahí en ese espacio debería caber»). Decisión 087 (docs/decisiones/087-los-4-del-tamano-de-los-semaforos.md) */
      return { tipo: "ipad", ancho: w, arriba: a, isla: { x: w / 2 - R.IPAD.base / 2, y: 0, w: R.IPAD.base, h: a } };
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
  R.VIRTUAL = { y: 6, iphone: { w: R.ISLA.w, h: R.ISLA.h }, ipad: { w: 64, h: 26 }, muesca: 26 };   // muesca: Decisión 069 (isla())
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

  /* ── LA ISLA SIMULADA (Decisión 069, docs/decisiones/069-isla-simulada.md; Juan, 16-dic-2026: «en mi iPad ya no viene el
     Island Bar… vamos a hacer un Island Bar simulado para las pantallas que no lo tienen… siempre arriba en el centro como lo
     tiene Apple… súper elástico… pero siempre regresa a su estado original, que es la barrita»). UNA sola regla dice qué isla
     hay en este aparato: isla(o) → el aparato (el de aparato() o el de virtual()) con es: «verdad» o «simulada», o null.
     · «verdad»: el iPhone con Dynamic Island, de pie, con la página debajo de la hora (aparato tipo iphone). La pinta iOS.
     · «simulada» en la franja: el iPad con barra de estado (aparato tipo ipad): al centro, entre la hora y la batería.
     · «simulada» libre (libre: true): en la app o desde inicio, en la página dueña de arriba (casa: el inicio), todo lo
       demás: iPhone con muesca, cualquier iPhone acostado, iPad sin barra de estado (en ventana o Split View) y la app en la
       computadora. Arriba al centro, debajo de la zona segura (virtual; en el iPhone con muesca, colgada de ella: muesca);
       banda(ap) es lo que ocupa debajo de la zona segura: la página le deja ese lugar (nunca tapa los botones de arriba).
     · null: un iPhone con Dynamic Island de pie cuya página no llega a la hora (pantalla = screen: la de verdad ya está ahí,
       nunca dos islas) y una pestaña del navegador (arriba está la barra del navegador: ahí la isla virtual solo sale con un
       aviso que la pide, Decisión 060).
     o: { ancho, alto, arriba, pantalla: { ancho, alto } (screen), app (el puente de la app), standalone, casa }.
     Decisión 069 (docs/decisiones/069-isla-simulada.md) */
  R.ES = ["verdad", "simulada"];
  R.isla = function (o) {
    o = o || {};
    var ap = R.aparato(o);
    if (ap) { ap.es = ap.tipo === "iphone" ? "verdad" : "simulada"; return ap; }
    if (!(o.app || o.standalone) || !o.casa) return null;
    var w = num(o.ancho), h = num(o.alto), p = o.pantalla && num(o.pantalla.ancho) > 0 ? o.pantalla : o;
    if (R.tieneIslaReal(p) && h > w) return null;   // la Dynamic Island de pie ya está ahí: nunca dos islas
    var v = R.virtual({ ancho: w, arriba: o.arriba }); if (!v) return null;
    v.es = "simulada"; v.libre = true;
    /* el iPhone con muesca de pie (zona segura de 40 o más, sin Dynamic Island): la isla cuelga de la muesca (empieza en
       VIRTUAL.muesca, un poco arriba del borde de abajo de toda muesca, a 30–33 pt): se ve UNA sola forma negra que crece de
       la muesca, nunca dos (Decisión 061) */
    if (v.tipo === "iphone" && h > w && num(o.arriba) >= 40) v.muesca = true;
    /* el iPhone chico de pie (sin isla ni muesca, con la barra de estado de iOS): al lado de la isla Los 4 quedaban sobre Notas
       y Ajustes; van en la barra de arriba, como en los demás iPhone de pie. Decisión 231 (docs/decisiones/231-la-fecha-y-los-4-en-la-barra.md) */
    else if (v.tipo === "iphone" && h > w && num(o.arriba) >= 18) v.conBarra = true;
    /* Decisión 087 (Juan, 17-dic-2026): plegada, la isla vive EN la barra de estado y mide su alto exacto (arriba), pegada
       arriba; en el iPhone con muesca sale de la muesca misma (una sola forma negra). Sin barra de estado (acostado, en
       ventana), del alto de la de Apple (BARRA_ESTADO). Nunca se monta debajo. */
    v.isla.y = 0; v.isla.h = num(o.arriba) >= 18 ? num(o.arriba) : R.BARRA_ESTADO;
    return v;
  };
  /* Lo que ocupa arriba la isla simulada libre (px desde la zona segura): su aire de arriba, su alto y el mismo aire abajo. */
  R.banda = function (ap) { var b = ap && ap.libre ? ap.isla.y + ap.isla.h - ap.arriba : 0; return b > 0.01 ? b + R.VIRTUAL.y : 0; };   // dentro de la barra de estado no empuja nada (Decisión 087)

  /* ── LA FILA DE LOS 4 EN LA ISLA (Decisión 077, docs/decisiones/077-los-4-grandes-en-la-isla.md, y Decisión 087,
     docs/decisiones/087-los-4-del-tamano-de-los-semaforos.md). En la página dueña de arriba (el inicio) y con Los 4 a la
     vista, Los 4 van en fila pegados a la derecha de la isla, afuera de lo negro y a su misma altura.
     Juan, 17-dic-2026: «el tamaño de los 4 fantásticos tiene que ser el mismo tamaño que usa Apple para sus botones cuando
     están minimizados en las ventanas… El mismo» y, el mismo día: «se mira borrosa, están como difuminados, están como
     apagados… deberían de estar justo al lado del island bar. Sobre todo en la versión móvil, no deberían estar abajo».
     · SEMAFORO: los botones de ventana de Apple (cerrar, minimizar y pantalla completa) en reposo, sin su símbolo: un
       círculo de 12 pt con 8 pt entre uno y otro (20 pt de centro a centro), iguales en el iPhone y en el iPad. Es la ÚNICA
       medida de Los 4 en la fila; lo revisa .github/los4-fila.js (exacto, sin rango).
     · Solo las 4 esferas, sin texto: el estado se lee en el color, el aro y el movimiento (y en las Sesiones al tocar).
     · Al LADO de la isla, nunca dentro ni debajo: la isla es una cosa y Los 4 van pegados a su derecha, afuera de lo negro,
       con SEMAFORO.hueco de aire y su mismo centro vertical. La forma de reposo es la isla misma (plegada: el alto de la barra
       de estado, aparato() e isla()). En el iPhone con Dynamic Island la fila pasa por donde iOS pone la señal y la batería:
       mientras se ve, la app esconde la barra de estado (hora(false), como con un aviso).
     · Lo que se toca no se achica: toque es la zona del toque, de FILA4.toque (44 pt) o más de alto, de la isla a la fila.
     · Si en este ancho no cabe, fila() da null y Los 4 se quedan en la barra de arriba (encima de ella, a la vista).
     CAPA.los4 es la capa de Los 4: por encima de toda barra de la página (lo revisa .github/los4-fila.js).
     Decisión 077 (docs/decisiones/077-los-4-grandes-en-la-isla.md)
     Decisión 087 (docs/decisiones/087-los-4-del-tamano-de-los-semaforos.md) */
  R.SEMAFORO = { punto: 12, hueco: 8 };
  R.BARRA_ESTADO = 24;                      // la barra de estado de Apple en el iPad (y la isla plegada sin barra visible)
  R.FILA4 = { cara: R.SEMAFORO.punto, hueco: R.SEMAFORO.hueco, toque: 44 };
  /* Por encima también de las hojas de sa-nav cuando la roca va encima de ellas (CAPA.z de js/sa-nav.js, 2147483620): el
     Centro de mando en vidrio quedaba encima de la isla y la desenfocaba (Juan, 18-dic-2026: «el Island Bar se mira borroso
     en la parte de arriba»). La isla es la barra de estado de Alma: nada se pinta encima de ella. Decisión 108. */
  R.CAPA = { los4: 2147483640 };
  /* ── LA BARRA DE ESTADO DEL iPhone ES LA DE iOS (Decisión 211, docs/decisiones/211-la-barra-real-del-iphone.md; Juan,
     25-dic-2026: «el indicador de batería y de señal debe ir en la misma ubicación que está nativamente en el iPhone», y
     eligió «Barra real del iPhone»). En el iPhone de pie (con Dynamic Island, con muesca o el chico) la hora, la señal, el Wi-Fi y la
     pila son los de iOS, en su lugar de siempre, y nada de la isla en reposo pasa por ahí:
     · Los 4 no van al lado de la isla: su fila baja a la barra de arriba de la página, centrada debajo de la isla, con la
       misma medida (SEMAFORO) y el mismo toque (fila da debajo: true). FILA_DEBAJO.centro es de la zona segura al centro de
       la fila: el aire de la barra de arriba (6) más medio botón (40 / 2), los de alma/inicio.html (lo revisa los4-fila.js).
     · La isla no se ensancha con la señal y la pila (aparatoAncho da null): son las de iOS.
     · La hora solo se esconde mientras el texto de un aviso llega a ella (horaVisible).
     barraDeIos(ap) es la ÚNICA cuenta de «aquí manda la barra de iOS». El iPad, el iPhone acostado y la computadora, igual.
     Decisión 211 (docs/decisiones/211-la-barra-real-del-iphone.md) */
  R.barraDeIos = function (ap) { return !!ap && ap.tipo === "iphone" && (!ap.virtual || !!ap.muesca || !!ap.conBarra); };
  R.FILA_DEBAJO = { centro: 26 };
  R.fila = function (ap) {
    if (!ap || !ap.isla) return null;
    var F = R.FILA4, I = ap.isla, c = F.cara, paso = c + F.hueco;
    var cy = I.y + I.h / 2, x0 = I.x + I.w + F.hueco + c / 2, puntos = [];
    if (R.barraDeIos(ap)) {   // Decisión 211: debajo de la isla, en la barra de arriba; la forma de reposo sigue siendo la isla
      var yb = num(ap.arriba) + R.FILA_DEBAJO.centro;
      for (var j = 0; j < 4; j++) puntos.push({ x: I.x + I.w / 2 + (j - 1.5) * paso, y: yb });
      return { forma: { x: I.x, y: I.y, w: I.w, h: I.h, r: I.h / 2, adjunto: null }, puntos: puntos, cara: c, paso: paso, debajo: true,
        toque: { x: I.x, y: I.y, w: I.w, h: yb + F.toque / 2 - I.y } };
    }
    for (var k = 0; k < 4; k++) puntos.push({ x: x0 + k * paso, y: cy });
    var fin = puntos[3].x + c / 2;
    if (fin > num(ap.ancho) - R.MARGEN) return null;   // no cabe: Los 4 se quedan en la barra de arriba
    var th = Math.max(I.h, F.toque);
    return { forma: { x: I.x, y: I.y, w: I.w, h: I.h, r: I.h / 2, adjunto: null }, puntos: puntos, cara: c, paso: paso,
      toque: { x: I.x, y: Math.max(0, cy - th / 2), w: fin + F.hueco / 2 - I.x, h: th } };
  };
  /* La fila junto a una forma más ancha que la isla (Alma escuchando, Decisión 059: la roca y el pulso a los lados de la
     cámara): Los 4 siguen a la vista (no es texto, Decisión 142) y se corren a la derecha de esa forma, nunca encima de
     ella; la forma de reposo y el alto no cambian. Sin forma o si no es más ancha, la fila de siempre. Si corrida no cabe,
     la de siempre también (fila da null y Los 4 se quedan en la barra). Decisión 142 (docs/decisiones/142-o-los-4-o-el-texto.md) */
  R.filaJunto = function (ap, fo) {
    var f = R.fila(ap); if (!f || !fo || f.debajo) return f;   // debajo de la isla (Decisión 211) nada la corre
    var dx = fo.x + fo.w - (ap.isla.x + ap.isla.w); if (dx <= 0.5) return f;
    var g = R.fila(Object.assign({}, ap, { isla: Object.assign({}, ap.isla, { w: ap.isla.w + dx }) }));
    return g ? { forma: f.forma, puntos: g.puntos, cara: g.cara, paso: g.paso, toque: g.toque } : f;
  };
  /* ── EL LUGAR DE CADA COSA EN LA BARRA DE ARRIBA (Decisión 231, docs/decisiones/231-la-fecha-y-los-4-en-la-barra.md; Juan,
     28-dic-2026: «Los 4… quedan superpuestos encima de la hora que tenemos ahí arriba en la barra» y «quitemos la hora de
     esta barra superior… solo dejemos la fecha… y después dejemos esa barra a los 4 fantásticos»). Dónde va la fecha y dónde
     van Los 4 sale de la MISMA cuenta: hueco() es lo que ocupan Los 4 (sus esferas, su número y lo que se toca de ellos) y
     arriba() reparte lo demás a los lados de ese hueco. Así no se pueden encimar: lo que no cabe a un lado no se pinta
     encima, se queda para cuando la barra se abre.
     · relojNativo(o): ¿el aparato ya enseña su reloj? En la app de iPhone y iPad, sí (la barra de estado de iOS), menos en el
       iPhone acostado, donde iOS la esconde: ahí nuestra hora se queda. En el navegador, igual que siempre.
     · hueco(ap, fila): { x0, x1 } en px de la página. El lugar del número se guarda siempre: la fecha no brinca al llegar uno.
     · arriba(o): { sitios: { pieza: { x, renglon, w } | null }, renglones }. o: { izq, der (la barra, entre los botones),
       piezas: [{ k, w }] (lo que mide cada una, en px), hueco (null: Los 4 no están o la isla está tapada, y lo que queda se
       centra: sin un espacio vacío en medio), corta (el teléfono de pie: cerrada, solo la fecha), abierta, colgada (Los 4 van
       dentro de la barra) }. La primera pieza que hay (la cocción, si está; si no, la fecha) siempre sale. */
  R.relojNativo = function (o) {
    o = o || {}; if (!o.app && !o.desdeInicio) return false;
    var p = o.pantalla && num(o.pantalla.ancho) > 0 ? o.pantalla : o;
    return !(Math.min(num(p.ancho), num(p.alto)) < 500 && num(o.ancho) > num(o.alto));
  };
  R.hueco = function (ap, fila) {
    if (!ap || !fila) return null;
    var n = R.numeroEn(ap, fila), t = fila.toque;
    return { x0: t.x, x1: Math.max(t.x + t.w, n ? n.toque.x + n.toque.w : 0) };
  };
  R.ARRIBA = { orden: ["cocina", "valencia", "fecha", "guate", "clima"], extra: ["guate", "clima"], aire: 8 };
  R.arriba = function (o) {
    o = o || {}; var A = R.ARRIBA, izq = num(o.izq), der = num(o.der), H = o.hueco, sitios = {}, hay = [];
    A.orden.forEach(function (k) { (o.piezas || []).forEach(function (p) { if (p.k === k && num(p.w) > 0) { hay.push({ k: k, w: num(p.w) }); sitios[k] = null; } }); });
    if (!hay.length || der <= izq) return { sitios: sitios, renglones: 1 };
    var arriba = o.corta ? hay.filter(function (p) { return A.extra.indexOf(p.k) < 0; }) : hay, a = izq, z = der, fin;
    /* Los 4 al lado de la isla (no dentro de la barra) y una barra tan angosta que ni la primera pieza cabe a su lado: van
       en renglones distintos de la pantalla, así que se centra como siempre */
    if (H && !o.colgada && hay[0].w > H.x0 - izq) H = null;
    function pon(p, x, w) { sitios[p.k] = { x: x, renglon: 0, w: w }; }
    function centrar(l, renglon, medio) {   // las que caben, en orden, centradas y sin salirse
      var van = [], suma = 0;
      l.forEach(function (p) { var s = suma + (van.length ? A.aire : 0) + p.w; if (!van.length || s <= der - izq) { van.push(p); suma = s; } });
      suma = Math.min(suma, der - izq); var x = Math.max(izq, Math.min(der - suma, medio - suma / 2));
      van.forEach(function (p) { sitios[p.k] = { x: x, renglon: renglon, w: Math.min(p.w, der - izq) }; x += p.w + A.aire; });
    }
    if (!H) centrar(arriba, 0, (izq + der) / 2);
    else {
      fin = Math.min(der, H.x0);
      arriba.forEach(function (p, i) {
        var der1 = p.k === "clima" && z - p.w >= Math.max(izq, H.x1);          // el clima, a la derecha, junto a los botones
        if (der1) { pon(p, z - p.w, p.w); z -= p.w + A.aire; return; }
        if (a + p.w <= fin || !i) { pon(p, a, Math.min(p.w, fin - a)); a += p.w + A.aire; return; }   // la primera siempre sale: si no cabe entera, se acorta
        if (z - p.w >= Math.max(izq, H.x1)) { pon(p, z - p.w, p.w); z -= p.w + A.aire; }
      });
    }
    if (o.abierta) { var faltan = hay.filter(function (p) { return !sitios[p.k]; }); if (faltan.length) { centrar(faltan, 1, H ? (H.x0 + H.x1) / 2 : (izq + der) / 2); return { sitios: sitios, renglones: 2 }; } }
    return { sitios: sitios, renglones: 1 };
  };
  /* Lo que la fila ocupa debajo de la zona segura: nada más que la isla (banda). */
  R.bandaFila = function (ap) { return R.fila(ap) ? R.banda(ap) : 0; };
  /* El estado de cada uno en una palabra o el avance: lo lee VoiceOver (en la fila no hay texto escrito; Decisión 087). */
  R.estadoCorto = function (ag, encendido) {
    if (!encendido) return "apagado";
    var e = ag && ag.estado, p = Math.max(0, Math.min(100, Math.round(num(ag && ag.progreso))));
    if (R.pide && R.pide(ag)) return "te toca";
    return e === "trabajando" ? (p > 0 ? p + " %" : "trabaja") : e === "durmiendo" ? "duerme" : e === "trabado" ? "trabado" : e === "terminado" ? "listo" : "libre";
  };

  /* LA ELASTICIDAD de la isla simulada (Juan: «la elasticidad, esa misma que le aplicamos a Alma… y el bounce… todo eso lo
     tiene que tener el Island Bar, pero al máximo… que se reduzca, que se haga más grande, que vibre»). Las piezas son las de
     la roca: el resorte (R.resorte, el del vuelo Weebo, con su amortiguación y su frecuencia), la gelatina de roca.json
     (amort = gelatina.bamboleo_amortiguacion: la roca se mueve con 0,36; la isla con su bamboleo, lo más blando; aplasta =
     gelatina.aplasta: lo que se estira a lo ancho lo pierde a lo alto) y el reloj de la roca (ms, por SANav.rocaMs).
     ELASTICA: ms (lo que dura el morph), hz (sus vaivenes en ese tiempo, a la base), alto_hz (el alto vibra un poco más rápido
     que el ancho: desfasados, como gelatina), pasa (px que como mucho se pasa: suave, nunca de golpe), anticipa / anticipa_u
     (antes de crecer se encoge un poco, en la primera parte), vibra / vibra_hz / vibra_u (el temblor al llegar: px, vaivenes
     por segundo de la base y cuánto dura), cuadros (de la animación del navegador), suave_ms (con reducir movimiento: cambia
     de tamaño suave, sin rebote), brillo (el pulso de luz de cada aviso: ms ≥ 334, nunca más de 3 por segundo; fuerza ≤ 0,6,
     como los avisos del halo de roca.json), guardia_ms (después de cada morph, la guardia mira que haya vuelto a la barrita)
     y golpe (el háptico de la app: «aviso» al llegar, «vuelve» al recogerse). Los mismos números en alma-app
     (AlmaEnIslaReglas.Elastica). Decisión 069 (docs/decisiones/069-isla-simulada.md) */
  R.ELASTICA = { ms: 1000, hz: 3.6, amort: 0.22, alto_hz: 1.35, aplasta: 0.85, pasa: 34, anticipa: 0.12, anticipa_u: 0.12,
    vibra: 2.6, vibra_hz: 15, vibra_u: 0.45, cuadros: 48, suave_ms: 420, brillo: { ms: 900, fuerza: 0.55, radio: 18 }, guardia_ms: 400,
    golpe: ["aviso", "vuelve"] };
  function limita(x, tope) { return x / (1 + Math.abs(x) / tope); }
  /* El morph de la forma de → a ({ x, y, w, h, r } en px; las dos salen de forma()): { ms (del reloj de la roca), cuadros:
     [{ offset, x, y, w, h, r }] }. Arriba se queda pegada (como la de Apple: crece hacia abajo y hacia los lados, centrada);
     el último cuadro es EXACTAMENTE a (nunca se queda deformada). suave (reducir movimiento): directo, sin pasarse ni temblar. */
  R.elastica = function (de, a, o) {
    o = o || {};
    var E = R.ELASTICA, n = E.cuadros, out = [];
    if (!de || !a) return { ms: 0, cuadros: [] };
    var dw = a.w - de.w, dh = a.h - de.h, dr = a.r - de.r, cx0 = de.x + de.w / 2, cx1 = a.x + a.w / 2;
    var crece = a.w * a.h > de.w * de.h + 0.5, seg = E.ms / 1000, W = 2 * Math.PI * E.hz * seg;
    for (var k = 0; k <= n; k++) {
      var u = k / n, w, h, cx, y, r;
      if (o.suave) {
        var s = suaveU(u);
        w = de.w + dw * s; h = de.h + dh * s; cx = cx0 + (cx1 - cx0) * s; y = de.y + (a.y - de.y) * s; r = de.r + dr * s;
      } else {
        var pw = R.resorte(u, E.amort, W), ph = R.resorte(u, E.amort, W * E.alto_hz);
        w = de.w + dw * pw; h = de.h + dh * ph;
        if ((w - a.w) * dw > 0) w = a.w + limita(w - a.w, E.pasa);       // lo que se pasa: suave y con tope
        if ((h - a.h) * dh > 0) h = a.h + limita(h - a.h, E.pasa * a.h / Math.max(a.w, 1) * 2);
        if (crece && u < E.anticipa_u) { var q = Math.sin(Math.PI * u / E.anticipa_u); w -= de.w * E.anticipa * q; h += de.h * E.anticipa * E.aplasta * q; }   // se encoge antes de crecer
        var estira = (w - a.w) / Math.max(a.w, 1) * Math.min(1, u * 4);   // mismo volumen: más ancha que su forma, más bajita (y al revés)
        h -= a.h * estira * E.aplasta;
        if (crece && u > 0.12 && u < 0.12 + E.vibra_u) {   // tiembla al llegar
          var t = (u - 0.12) / E.vibra_u, vb = E.vibra * Math.sin(2 * Math.PI * E.vibra_hz * seg * (u - 0.12)) * (1 - t) * (1 - t);
          w += vb; h -= vb * E.aplasta * a.h / Math.max(a.w, 1);
        }
        cx = cx0 + (cx1 - cx0) * Math.max(0, Math.min(1, pw)); y = de.y + (a.y - de.y) * Math.max(0, Math.min(1, pw));
        r = de.r + dr * Math.max(0, Math.min(1, pw));
      }
      h = Math.max(h, Math.min(de.h, a.h) * 0.6); w = Math.max(w, h);
      if (k === n) { w = a.w; h = a.h; cx = cx1; y = a.y; r = a.r; }
      out.push({ offset: u, x: cx - w / 2, y: y, w: w, h: h, r: Math.min(r, h / 2) });
    }
    return { ms: o.suave ? E.suave_ms : E.ms, cuadros: out };
  };
  /* El pulso de luz de un aviso en la isla simulada: { ms, cuadros: [{ offset, fuerza }] } (fuerza 0…brillo.fuerza): sube y
     baja UNA vez, suave (nunca un destello); con reducir movimiento, null (sin pulso). */
  R.brilloAviso = function (o) {
    if (o && o.suave) return null;
    var B = R.ELASTICA.brillo, out = [];
    for (var k = 0; k <= 12; k++) { var u = k / 12; out.push({ offset: u, fuerza: B.fuerza * (1 - Math.cos(2 * Math.PI * u)) / 2 }); }
    return { ms: B.ms, cuadros: out };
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
    if (aviso && aviso.corta && !adj) return formaCorta(ap, m);   // la palabra corta (Decisión 198)
    if (ap.virtual) {
      /* sin cámara en medio (la isla virtual o la simulada libre, Decisión 069): una línea centrada, arriba al centro; sin
         aviso, la barrita (la isla misma). Crece hacia los lados hasta IPAD.max sin salirse de la pantalla. */
      var maxV = Math.max(I.w, Math.min(ap.ancho - 2 * R.MARGEN, R.IPAD.max));
      w = !aviso ? I.w : Math.max(I.w, Math.min(maxV, texto(m.linea) + 2 * R.AIRE, adj ? maxV : Infinity));
      if (adj) w = Math.max(w, Math.min(maxV, 300));
      h = I.h + (adj ? R.ALTO_ADJUNTO[ap.tipo] : 0);
      return { x: (ap.ancho - w) / 2, y: I.y, w: w, h: h, r: adj ? (ap.tipo === "iphone" ? 26 : 14) : I.h / 2, adjunto: adj };
    }
    if (ap.tipo === "iphone") {
      if (!aviso) return { x: I.x, y: I.y, w: I.w, h: I.h, r: I.h / 2, adjunto: null };
      var tope = (ap.ancho - 2 * R.MARGEN - I.w) / 2;                       // lo que cabe a cada lado de la isla
      var lado = Math.min(tope, Math.max(texto(m.izq), texto(m.der), adj ? 120 : 0) + R.PEGADO + R.AIRE);
      w = I.w + 2 * Math.max(0, lado); x = (ap.ancho - w) / 2;
      h = I.h + (adj ? R.ALTO_ADJUNTO.iphone : 0);
      return { x: x, y: I.y, w: w, h: h, r: adj ? 26 : I.h / 2, adjunto: adj };
    }
    /* EL AVISO DEL iPAD VA DEBAJO DE LA BARRA DE ESTADO, PEGADO A LA ISLA (Juan, 18-dic-2026, con captura del Centro de
       mando: «cuando hay algunas notificaciones tapan la hora y se miran extrañas… deberían de ir debajo de esa barra
       superior en donde está la hora»). Plegada, la isla sigue viviendo en la franja (Decisión 087); con un aviso, la forma
       baja a IPAD.bajo debajo de la barra de estado (como la ventanita del iPhone, Decisión 107) y ahí crece hacia los
       lados: nunca tapa la hora, la fecha, «◀ TestFlight» ni la batería, digan lo que digan. El ancho sigue dejando libres
       los lados (IPAD.izq y der): ahí, debajo de la hora, van el título de la página y sus botones.
       Decisión 108 (docs/decisiones/108-el-aviso-del-ipad-debajo-de-la-hora.md) */
    var maxW = Math.max(R.IPAD.min, Math.min(R.IPAD.max, 2 * (ap.ancho / 2 - R.IPAD.izq) - 10));
    w = !aviso ? I.w : Math.max(R.IPAD.min, Math.min(maxW, texto(m.linea) + 2 * R.AIRE, adj ? maxW : Infinity));
    if (adj) w = Math.max(w, Math.min(maxW, 300));
    h = I.h + (adj ? R.ALTO_ADJUNTO.ipad : 0);
    return { x: ap.ancho / 2 - w / 2, y: aviso ? I.y + I.h + R.IPAD.bajo : I.y, w: w, h: h, r: adj ? 14 : I.h / 2, adjunto: adj };
  };

  /* LOS 4 PRIMERO (Juan, 24-dic-2026: «ya nunca se miran Los 4 porque siempre está en notificación… tapan la señal, el texto
     no sale completo… en la forma más minimizada, tal vez poner iconos o textos rápidos… si el usuario hace clic, se expande»).
       · En reposo la isla es de Los 4. Lo que pide algo entra con UNA palabra corta y entera (PALABRA) unos 10 s
         (ENTRA.ms, a la base del reloj de Alma) y se vuelve un número junto a Los 4, que no se va hasta que se resuelve.
       · Entra uno cada ENTRA.cada_ms como mucho; los demás suman al número callados. Lo urgente entra siempre.
       · El mismo aviso (mismo id o mismo texto) no se repite: cambia en su lugar.
       · Se quedan sin tiempo solo Alma misma y algo en vivo que la persona empezó (sigue: En vivo de Jam Studio).
       · Un texto que no cabe entero no se corta: sale su palabra; el texto completo va en la tarjeta que baja al tocar.
     Todo sale de aquí; js/alma-isla.js solo lo pinta. Decisión 198 (docs/decisiones/198-los-4-primero.md) */
  R.ENTRA = { ms: 6000, cada_ms: 600000 };
  R.PALABRA = { decide: "Decide", toca: "Te toca", para: "Para ti" };
  R.NUMERO = { d: 16, aire: 8, toque: 44, tope: 9 };
  /* La zona del toque de un aviso (ronda del Equipo Isla, 28-dic-2026): la isla con un aviso mide su alto plegado (20 pt en
     el iPhone chico, 24 en el iPad y la computadora), menos que el dedo. Lo que se ve no cambia; lo que se toca crece hasta
     FILA4.toque (44 pt) de alto, a todo su ancho, centrado en la forma y sin salirse por arriba. Lo pinta .i4-dedo (js/alma-isla.js). */
  R.toqueAviso = function (fo) {
    if (!fo) return null;
    var h = Math.max(num(fo.h), R.FILA4.toque), y = Math.max(0, num(fo.y) + num(fo.h) / 2 - h / 2);
    return { toque: { x: num(fo.x), y: y, w: num(fo.w), h: h } };
  };
  R.CORTA = { icono: 26, muesca: 84 };      // icono: lo que crece a la izquierda de la cámara (no llega a la hora); muesca: la mitad de la muesca más ancha, con su aire
  R.seQueda = function (a) { return !!a && (!!R.tamanoDe(a) || !!a.sigue); };
  R.palabra = function (a) {
    a = a || {};
    if (a.corto) return a.corto;
    if (a.decide || a.espera === "aprobacion" || a.espera === "pago") return R.PALABRA.decide;
    return a.espera === "persona" || a.tipo === "apagados" ? R.PALABRA.toca : R.PALABRA.para;
  };
  /* Llega algo que pide: la lista de pendientes que queda y si entra a la isla. ultima: cuándo entró el último (ms). */
  R.llega = function (lista, a, ultima, ahora) {
    var antes = null, texto = String(a.texto || "").trim().toLowerCase(), quien = String(a.quien || "");
    var queda = (lista || []).filter(function (x) {
      var igual = x.id === a.id || (texto && String(x.texto || "").trim().toLowerCase() === texto && String(x.quien || "") === quien);
      if (igual) antes = x; return !igual;
    });
    queda.push(a);
    queda.sort(function (x, y) { return (!!y.urgente - !!x.urgente) || (!!(y.decide || y.espera) - !!(x.decide || x.espera)) || (!!x.callado - !!y.callado); });   // lo urgente, lo que decides y lo demás
    var pasado = num(ahora) - num(ultima);
    return { lista: queda, entra: a.urgente ? !(antes && antes.urgente) : !antes && !a.callado && (!num(ultima) || pasado < 0 || pasado >= R.ENTRA.cada_ms) };
  };
  R.numero = function (lista) {
    var n = (lista || []).reduce(function (s, x) { return s + Math.max(1, Math.round(num(x.cuantos))); }, 0);
    return !n ? "" : n > R.NUMERO.tope ? R.NUMERO.tope + "+" : String(n);
  };
  /* Dónde va el número: después del cuarto de Los 4 (fila); sin fila, pegado a la isla de verdad (antes de la señal) o en
     medio de la isla simulada, que no tiene cámara. { x, y, d, toque } */
  R.numeroEn = function (ap, fila) {
    if (!ap || !ap.isla) return null;
    var N = R.NUMERO, I = ap.isla, x, y = I.y + I.h / 2, x0;
    if (fila && fila.debajo) y = fila.puntos[3].y;   // Decisión 211: la fila va debajo de la isla y el número, en su línea
    if (fila) { x = fila.puntos[3].x + fila.cara / 2 + N.aire + N.d / 2; x0 = fila.toque.x + fila.toque.w; }
    if (!fila || x + N.d / 2 > ap.ancho - R.MARGEN / 2) {
      y = I.y + I.h / 2;
      x = ap.tipo === "iphone" && !ap.virtual ? I.x + I.w + 1 + N.d / 2 : I.x + I.w / 2; x0 = x - N.toque / 2;
    } else if (fila.debajo) x0 = fila.puntos[3].x + fila.cara / 4;   // en la barra de arriba, los 44 pt empiezan en su orilla: si no, tapaban el botón de Notas (Decisión 231)
    return { x: x, y: y, d: N.d, toque: { x: x0, y: Math.max(0, y - N.toque / 2), w: Math.min(N.toque, ap.ancho - x0), h: N.toque } };
  };
  /* ¿El texto entero cabe sin taparle nada a nadie? En la isla de verdad o en la muesca, nunca (ahí van la hora y la señal). */
  R.cabe = function (ap, medida) {
    if (!ap || (ap.tipo === "iphone" && !ap.virtual) || ap.muesca) return false;
    var tope = ap.virtual ? Math.max(ap.isla.w, Math.min(ap.ancho - 2 * R.MARGEN, R.IPAD.max)) : Math.max(R.IPAD.min, Math.min(R.IPAD.max, 2 * (ap.ancho / 2 - R.IPAD.izq) - 10));
    return texto((medida || {}).linea) + 2 * R.AIRE <= tope;
  };
  /* La forma de la palabra corta: con cámara, el ícono a su izquierda y la palabra a su derecha, en el lugar de Los 4 (que
     en ese momento no se ven); con muesca, solo la palabra, después de ella; sin cámara, centrada en la franja (en el iPad
     no baja: es tan corta que no llega a la hora ni tapa la tarjeta de la hora). tx: dónde empieza la palabra. */
  function formaCorta(ap, m) {
    var I = ap.isla, w = texto(m.linea), x = I.x, tx, fin;
    if ((ap.tipo === "iphone" && !ap.virtual) || ap.muesca) {
      if (!ap.muesca) x -= R.CORTA.icono;
      tx = ap.muesca ? Math.max(I.x + I.w, ap.ancho / 2 + R.CORTA.muesca) : I.x + I.w + R.PEGADO;
      fin = Math.min(ap.ancho - R.MARGEN, tx + w + R.AIRE);
      return { x: x, y: I.y, w: fin - x, h: I.h, r: I.h / 2, adjunto: null, tx: tx };
    }
    w = Math.max(I.w, Math.min(ap.ancho - 2 * R.MARGEN, w + 2 * R.AIRE));
    return { x: ap.ancho / 2 - w / 2, y: I.y, w: w, h: I.h, r: I.h / 2, adjunto: null, tx: null };
  }
  /* El avance de los pedidos se cuenta con Los 4, no con texto: qué estado muestra cada uno. avance: { rol: «mueve» | «atorado» } */
  R.conAvance = function (estado, av) {
    if (av === "mueve" && estado !== "trabado" && estado !== "durmiendo") return "trabajando";
    return av === "atorado" && estado !== "trabajando" ? "trabado" : estado;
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
  /* La Isla simulada colgada de la muesca (Decisión 069) crece a los lados como la de verdad y llega a la hora: también la
     esconde mientras dura el aviso. */
  R.escondeHora = function (a, ap) { return !!ap && ((!ap.virtual && ap.tipo === "iphone") || !!ap.muesca) && R.tamanoDe(a) !== "escucha"; };

  /* O LOS 4 O EL TEXTO, nunca los dos (Juan, 18-dic-2026: «a veces salía una notificación, salía el texto y encima
     aparecían Los 4, encima del texto. Eso no puede pasar: o aparecen Los 4 o aparece el texto, no los dos al mismo
     tiempo»). Lo que se ve en la isla lo decide SOLO queSeVe (js/alma-isla.js lo pone en data-ve y el CSS esconde lo otro
     al instante, sin el escalón de Los 4):
       · «barra»: Los 4 van dentro de la Barra de arriba (iPhone de pie) y ahí está saliendo un texto (el saludo o un aviso,
         Decisión 144): ceden el centro mientras dura, como la fecha. Decisión 231.
       · «nada»: una pantalla de la app tapa el inicio (una hoja, Sesiones de Los 4, Progreso): la isla de la página no se
         queda borrosa debajo del vidrio ni detrás de la hora de iOS (AlmaIsla.tapada; Juan, 18-dic-2026: «la isla se puso
         borrosa… Los 4 pasaron como a un layer atrás… quedaban atrás de la hora»).
       · «texto»: hay un aviso con texto en la isla (desde que empieza a entrar hasta que se recoge): Los 4 no se ven.
       · «los4»: sin aviso, Los 4 en su fila (o adentro de la isla grande, Decisión 062) y ningún texto. También con Alma
         escuchando (Decisión 059: la roca y el pulso, sin texto): eso no es texto y Los 4 no se apagan por ella (presidencia
         del Consejo, 18-dic-2026: Los 4 solo se apagan con el texto de un aviso).
     o: { linea (hay un aviso en la isla), escucha (ese aviso es Alma escuchando), tapada, barra (hay un texto en su lugar de la barra) }.
     Decisión 142 (docs/decisiones/142-o-los-4-o-el-texto.md) */
  R.VE = ["texto", "los4", "nada", "barra"];
  R.queSeVe = function (o) { o = o || {}; return o.tapada ? "nada" : o.linea && !o.escucha ? "texto" : o.barra ? "barra" : "los4"; };
  /* La hora de iOS, en UNA sola cuenta (antes se mandaba en cinco lugares y al volver a la página nadie la repetía: la
     hora quedaba encima de Los 4). Se esconde solo en el iPhone (isla de verdad o colgada de la muesca), y solo cuando algo
     de la isla llega a ella: la línea de un aviso que la alcanza (escondeHora) o la isla grande (Decisión 062). La fila de
     Los 4 ya no: va debajo de la isla (Decisión 211, docs/decisiones/211-la-barra-real-del-iphone.md). Tapada por una
     pantalla de la app, se ve (es la de esa pantalla).
     o: { ap, aviso (el que se ve), linea (su línea ya se ve), fila, grande, tapada } → true: la hora se ve. Decisión 142 */
  R.horaVisible = function (o) {
    o = o || {}; var ap = o.ap;
    if (!ap || o.tapada || ap.tipo !== "iphone" || (ap.virtual && !ap.muesca)) return true;
    if (o.aviso && o.linea && R.escondeHora(o.aviso, ap)) return false;   // la línea llega a la hora (Alma escuchando no)
    return !o.grande;   // Decisión 211: la fila va debajo de la isla y la señal y la pila son las de iOS; solo la isla grande llega a la hora
  };

  /* ── LA ISLA CON SEÑAL Y BATERÍA (Decisión 157, docs/decisiones/157-isla-con-bateria-y-senal.md; Juan eligió el
     18-dic-2026 en el banco de prueba «¿Cómo van la batería y la señal?»: «A · Isla ancha: todo adentro, en blanco»). En el
     inicio del iPhone con Dynamic Island, Los 4 van a la derecha de la isla y la app esconde la barra de estado de iOS: Juan
     se quedaba sin batería ni señal. La isla se ensancha y las muestra ADENTRO de lo negro, en blanco, sin la hora.
     · La «señal» es la calidad de la conexión de la app (iOS no le da a una app las barras del celular), de 0 a 3. La regla
       vive SOLO en alma-app (IslaAparatoReglas.senalNivel): la página recibe el nivel hecho y solo lo pinta.
     · Señal a la izquierda de la cámara, la pila con su número a la derecha (como iOS). APARATO.izq y APARATO.der son lo que
       la isla crece de cada lado. Si con la pila a la derecha Los 4 ya no caben en su fila, la pila se pasa a la izquierda,
       junto a la señal: nunca se esconden Los 4 por la batería.
     · Con Alma escuchando (una llamada minimizada, Decisión 059) la isla es la suya (la roca y el pulso) y la señal y la pila
       se van mientras dura: dos cosas a cada lado de la cámara no caben. Vuelven al recogerse.
     · Solo el iPhone con Dynamic Island de pie (la isla de verdad), en la casa (el inicio) y con los datos de la app. Sin
       datos (aún no llegan, o es Safari), null: todo queda como antes. Muesca, iPad y navegador, igual que antes.
     Decisión 211 (docs/decisiones/211-la-barra-real-del-iphone.md): reemplazó a la 157, que ya no se pinta en el iPhone de pie */
  /* izq y der: lo que crece la isla de cada lado (pt); aire: de la orilla de la isla a la señal y a la pila; bajo: desde
     cuánto la pila es roja; los colores, los de siempre de Apple (rojo baja, verde cargando). */
  R.APARATO = { izq: 36, der: 44, aire: 8, bajo: 20, baja: "#FF453A", carga: "#30D158" };
  R.SENAL = ["Sin internet", "Señal baja", "Señal regular", "Señal buena"];
  /* Lo que manda la app, limpio: { bateria 0..100 (entero), cargando, senal 0..3 } o null si falta algo. */
  R.aparatoDatos = function (x) {
    if (!x || typeof x !== "object") return null;
    var b = Number(x.bateria), s = Number(x.senal);
    if (!isFinite(b) || b < 0 || b > 100 || !isFinite(s) || s < 0 || s > 3) return null;
    return { bateria: Math.round(b), cargando: !!x.cargando, senal: Math.round(s) };
  };
  /* La isla ancha de reposo: null, o { forma, izq, der, juntas } (izq y der: lo que crece de cada lado; juntas: la pila se
     pasó a la izquierda). o: { casa, fila (Los 4 en su fila a la derecha), numero (hay algo esperando) }. */
  R.aparatoAncho = function (ap, dat, o) {
    o = o || {};
    if (R.barraDeIos(ap)) return null;   // Decisión 211: la señal y la pila son las de iOS, en su lugar; la isla no se ensancha
    if (!o.casa || !ap || !ap.isla || ap.tipo !== "iphone" || ap.virtual || !R.aparatoDatos(dat)) return null;
    var I = ap.isla, A = R.APARATO;
    function forma(izq, der) { return { x: I.x - izq, y: I.y, w: I.w + izq + der, h: I.h, r: I.h / 2, adjunto: null, aparato: true }; }
    var fo = forma(A.izq, A.der), juntas = false;
    if (o.fila && R.fila(ap)) {
      var fj = R.filaJunto(ap, fo);
      /* con algo en el número de la isla (Decisión 198), tiene que caber él también después de Los 4 */
      var fin = fj && fj.puntos[3].x + fj.cara / 2 + (o.numero ? R.NUMERO.aire + R.NUMERO.d : 0);
      if (!fj || fj.puntos[0].x - fj.cara / 2 < fo.x + fo.w - 0.01 || (o.numero && fin > num(ap.ancho) - R.MARGEN / 2)) { juntas = true; fo = forma(A.izq + A.der, 0); }
    }
    if (fo.x < R.MARGEN || fo.x + fo.w > num(ap.ancho) - R.MARGEN) return null;
    return { forma: fo, izq: I.x - fo.x, der: fo.x + fo.w - I.x - I.w, juntas: juntas };
  };
  /* ── LA LÍNEA DEL TRÁMITE EN LA ISLA (Juan eligió «B · Línea de pasos: la isla se ensancha» el 29-dic-2026 en el banco
     «Trámite en la isla»; antes, el 18-dic, la píldora). Con un trámite en la isla, en reposo la isla crece un poco hacia los
     lados y lleva un punto por paso: relleno = listo, grande del color de quien lo hace = va en ese, lila = te toca, rojo =
     atorado, aro = por venir. Son puntos, no texto: Los 4 siguen a la vista en su fila (Decisión 198) y el alto no cambia.
     pasos: [{ e, r }] tal cual los manda el Hub (progresoPasosIsla_); aquí no se decide ningún estado.
     · iPhone con isla de verdad: 3 puntos antes de la cámara y 2 después, sin llegar a la hora ni a la señal, que son las de
       iOS (Decisión 211). Con más pasos, los que rodean al de ahora.
     · iPad, iPhone acostado y computadora: hasta 8 puntos en fila, al centro.
     · iPhone con muesca o sin isla, de pie: no hay lugar sin tapar la barra de iOS; null (lo cuentan Los 4, como siempre).
     Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
  R.LINEA = { real: { punto: 5, ahora: 8, hueco: 3, orilla: 5, camara: 2, antes: 3, despues: 2 }, libre: { punto: 7, ahora: 11, hueco: 5, orilla: 11, max: 8 } };
  R.lineaTramite = function (ap, pasos) {
    var l = (pasos || []).filter(function (p) { return p && /^[lw4ta]$/.test(p.e); });
    if (!ap || !ap.isla || !l.length || ap.muesca || (ap.virtual && R.barraDeIos(ap))) return null;
    var I = ap.isla, real = ap.tipo === "iphone" && !ap.virtual, L = real ? R.LINEA.real : R.LINEA.libre, max = real ? L.antes + L.despues : L.max, k = l.length - 1;
    for (var i = 0; i < l.length; i++) if (l[i].e !== "l") { k = i; break; }
    var desde = Math.max(0, Math.min(l.length - max, k - Math.floor(max / 2)));
    l = l.slice(desde, desde + max);
    function d(p) { return p.e === "l" || p.e === "4" ? L.punto : L.ahora; }
    function mide(g) { return g.reduce(function (a, p) { return a + d(p); }, 0) + Math.max(0, g.length - 1) * L.hueco; }
    function poner(g, x) { return g.map(function (p) { var q = { x: x + d(p) / 2, y: I.y + I.h / 2, d: d(p), e: p.e, r: p.r }; x += d(p) + L.hueco; return q; }); }
    var fo, puntos;
    if (real) {
      var a = l.slice(0, L.antes), b = l.slice(L.antes), izq = mide(a) + L.camara + L.orilla, der = b.length ? mide(b) + L.camara + L.orilla : 0;
      fo = { x: I.x - izq, w: I.w + izq + der };
      puntos = poner(a, fo.x + L.orilla).concat(poner(b, I.x + I.w + L.camara));
    } else {
      var w = Math.max(I.w, mide(l) + 2 * L.orilla), cx = I.x + I.w / 2;
      fo = { x: cx - w / 2, w: w }; puntos = poner(l, cx - mide(l) / 2);
    }
    if (fo.x < R.MARGEN || fo.x + fo.w > num(ap.ancho) - R.MARGEN) return null;
    fo = { x: fo.x, y: I.y, w: fo.w, h: I.h, r: I.h / 2, adjunto: null };
    return { forma: fo, puntos: puntos, toque: R.toqueAviso(fo).toque };
  };
  /* Señal y batería se ven solo con la isla en reposo con Los 4 (o sin ellos): no con el texto de un aviso, ni tapada,
     ni con la isla grande. */
  R.aparatoSeVe = function (o) { o = o || {}; return !o.tapada && !o.grande && !o.aviso && o.ve !== "texto" && o.ve !== "nada"; };
  /* Lo que lee VoiceOver, en el orden en que se ve: «Señal buena. Batería 84 por ciento, cargando». */
  R.aparatoDice = function (dat) {
    var d = R.aparatoDatos(dat); if (!d) return "";
    return R.SENAL[d.senal] + ". Batería " + d.bateria + " por ciento" + (d.cargando ? ", cargando" : "");
  };
  /* El color del relleno de la pila: verde cargando, rojo baja, si no blanco. */
  R.bateriaColor = function (dat) { var d = R.aparatoDatos(dat); return !d ? "" : d.cargando ? R.APARATO.carga : d.bateria <= R.APARATO.bajo ? R.APARATO.baja : "#fff"; };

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
     · dondeViven({ ancho, alto, arriba, app, barra, pantalla }): «isla» (la de la cámara del iPhone o la propia del iPad, en
       la app; con pantalla, también la isla simulada libre del inicio: Decisión 069),
       «virtual» (el navegador del iPad o la computadora: la isla virtual de Decisión 060) o «arriba» (el navegador del
       iPhone: nunca dos islas, salen y entran por arriba al centro, bajo la isla de verdad).
     · casa(i, ap, ancho, lado): donde descansan, visibles y disponibles, SIEMPRE los 4 juntos en un solo lado de la isla
       (lado: «izquierda», la oreja entre la hora y la isla; «derecha», su espejo entre la isla y la batería; «debajo», en
       fila bajo la isla; también en el iPad: nunca dos de un lado y dos del otro); arriba: por encima del borde, al centro.
     · Los dos estados de reposo (Juan, 16-dic-2026: «Solo serían los que te dije»; Decisión 062): estado(ms) dice
       «adentro» (acaban de terminar de trabajar: la isla crece, islaAdentro, y los 4 descansan adentro juntos a un lado de la
       cámara, casaAdentro) durante adentro_ms y luego «afuera» (la isla chica y ellos en su casa). ladoAfuera(semilla, ms,
       cerca) elige el lado de afuera: si hay contexto (lo que el usuario toca, ladoCerca) ese manda; si no, cada bloque de
       lado_ms cambia, con calma, a un lado distinto del anterior.
     · salir(i, ap, ancho, trabajo, ms, suave) y volver(i, ap, ancho, desde, ms, suave): un cuadro del viaje { x, y, escala,
       u, estira, rumbo }, uno tras otro (escalon_ms), con el vuelo Weebo (weebo: curva, resorte, vaivén y su deformación),
       creciendo del tamaño de reposo al de trabajo y al revés; suave (Reducir movimiento): directo, sin piruetas.
     Los tiempos van en ms del reloj de la roca (pásalos por SANav.rocaMs: a la base de 0,6 duran 1/0,6 más; la app usa
     los segundos ya estirados: 1,1 · 0,9 · 0,15). Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
  R.LOS4 = { oreja_desde: 39.5, oreja_paso: 10.5, ipad_aire: 15, ipad_paso: 19, arriba_fuera: 12, arriba_paso: 14,
    sale_ms: 660, vuelve_ms: 540, escalon_ms: 90, arco: 40, reposo: 0.55,
    /* Su punto y su halo (Juan, 16-dic-2026: «el glow de cada uno fuera un poco más intenso. Los círculos de cada uno fueran
       un poco más pequeños»): tamano multiplica el punto de cada dibujo (el puntito de la barra, la chispa de la oreja,
       LosCuatroIsla.punto de la app) y halo la fuerza de su mismo halo (no es otro brillo). Decisión 062 (precisión del
       16-dic-2026: docs/decisiones/062-los-4-viven-en-la-isla.md) */
    tamano: 0.8, halo: 1.6,
    /* El vuelo Weebo (Juan, 16-dic-2026: «cuando se mueven por la pantalla, todos los 4 fantásticos se deben mover con el
       movimiento weebo»): un resorte que arranca con ganas y se pasa un poquito (resorte_z, resorte_w; nunca más de pasa
       pt), se mece de lado
       (mece pt, mece_vueltas vaivenes, desfase entre uno y otro), el naranja da un saltito (salto pt) y el azul una vueltita
       (vuelta pt); se estira hacia donde va (estira por pt/s) y se aplasta al frenar (aplasta por pt/s²), entre estira_min y
       estira_max. Todo lo de lado escala con la distancia (corto: hasta corto pt). Los mismos números en
       LosCuatroIslaReglas.Num (alma-app). */
    resorte_z: 0.66, resorte_w: 7.5, pasa: 16, mece: 9, mece_vueltas: 1.5, desfase: 0.9, salto: 10, vuelta: 7, corto: 160,
    estira: 0.0005, aplasta: 0.00015, estira_min: 0.78, estira_max: 1.4,
    /* Adentro y afuera, híbrido, nunca 2 y 2 (Juan, 16-dic-2026: «estén en un lado o estén en el otro o estén abajo… no me
       gusta que estén 2 de un lado y 2 del otro. Eso lo quiero eliminar»): debajo_aire, del borde de abajo de la isla a la
       fila de debajo (pt); adentro_ms, cuánto se quedan adentro de la isla grande al terminar (30 s a la base); lado_ms, cada
       cuánto pueden cambiar de lado sin contexto (60 s a la base); cerca_ms, cuánto cuenta lo último que se tocó (20 s);
       adentro_crece, lo que crece la isla del iPhone a cada lado (pt) y adentro_ipad, lo que crece la del iPad. Ms del reloj
       de la roca; en la app (LosCuatroIslaReglas.Num), en segundos ya estirados: 30 · 60 · 20. Decisión 062 */
    debajo_aire: 9, adentro_ms: 18000, lado_ms: 36000, cerca_ms: 12000, adentro_crece: 54, adentro_ipad: 24,
    /* Nunca por encima de la isla (16-dic-2026: al entrar a la isla grande del iPad, de 18 pt de alto, el resorte se pasaba
       hasta 16 pt y Los 4 se salían por arriba): techo, del borde de arriba de la isla al centro de cada uno, lo más arriba
       que llega (medio punto: nunca asoma por encima); techo_suave, los pt en que el vuelo se va frenando contra ese techo
       (sin tope duro: se aplasta un poquito y sigue). Lo usan weebo, salir, volver y la isla (techo(ap)). */
    techo: 5, techo_suave: 6 };
  R.LADOS = ["izquierda", "derecha", "debajo"];
  R.dondeViven = function (o) {
    o = o || {};
    var ap = R.aparato(o);
    if (ap) return { modo: "isla", ap: ap, ancho: ap.ancho };
    /* en la app, con la pantalla medida (screen): la isla simulada libre del inicio (Decisión 069) */
    if (o.app && o.pantalla) { var sim = R.isla(Object.assign({}, o, { casa: true })); if (sim) return { modo: "isla", ap: sim, ancho: sim.ancho }; }
    var w = num(o.ancho);
    if (!o.app && w >= 600) { var v = R.virtual({ ancho: w, arriba: Math.max(num(o.arriba), num(o.barra)) }); if (v) { v.tipo = "ipad"; return { modo: "virtual", ap: v, ancho: w }; } }   // barra: el borde de abajo de la barra de arriba de la página (la isla va debajo, nunca encima de la hora)
    return { modo: "arriba", ap: null, ancho: w };
  };
  function idx(i) { i = Math.round(num(i)); return Math.max(0, Math.min(3, i)); }
  function ladoDe(l) { return R.LADOS.indexOf(l) >= 0 ? l : "izquierda"; }
  /* Su casa afuera: los 4 en fila, juntos, del lado que toca (sin lado: la oreja de siempre, a la izquierda). En el iPhone
     la fila va a 39,5 pt del borde de la isla y cada 10,5 (a la derecha, el espejo: el mismo hueco junto a la isla); en el
     iPad, a 15 pt y cada 19; debajo, centrada bajo la isla. Nunca dos de un lado y dos del otro (lo revisan
     .github/los4-isla.js y Pruebas/LosCuatroIsla). Decisión 062 */
  R.casa = function (i, ap, ancho, lado) {
    var k = idx(i), L = R.LOS4;
    if (!ap) return { x: num(ancho) / 2 + (k - 1.5) * L.arriba_paso, y: -L.arriba_fuera };
    var I = ap.isla, cy = I.y + I.h / 2, tel = ap.tipo === "iphone", l = ladoDe(lado);
    var paso = tel ? L.oreja_paso : L.ipad_paso, junto = tel ? L.oreja_desde - 3 * L.oreja_paso : L.ipad_aire;
    if (l === "debajo") return { x: I.x + I.w / 2 + (k - 1.5) * paso, y: I.y + I.h + L.debajo_aire };
    if (l === "derecha") return { x: I.x + I.w + junto + k * paso, y: cy };
    return { x: I.x - junto - (3 - k) * paso, y: cy };
  };
  /* El lado de afuera. cerca (un lado de LADOS, de lo que el usuario toca o de la pantalla que trabaja) manda; sin él, el
     bloque b = piso(ms / bloque) elige con la semilla: piso(b · φ + β) sube 1 o 2 de un bloque al siguiente (φ entre 1 y
     2), así que su resto entre 3 nunca repite el lado del bloque anterior, sin recordar nada (la misma cuenta en la app).
     bloque: lado_ms del reloj de la roca (pásalo por rocaMs; sin él, a la base). */
  R.PHI = 1.618033988749895;
  R.ladoAfuera = function (semilla, ms, cerca, bloque) {
    if (R.LADOS.indexOf(cerca) >= 0) return cerca;
    var s = Math.abs(Math.floor(num(semilla))) % 2147483647, bl = num(bloque) > 0 ? num(bloque) : R.LOS4.lado_ms / 0.6;
    var b = Math.max(0, Math.floor(num(ms) / bl)), beta = (s * 0.7548776662466927) % 1;
    return R.LADOS[(Math.floor(b * R.PHI + beta) + s) % 3];
  };
  /* Lo que el usuario toca (o el objeto con que trabajan), en px de la página: a la izquierda (primer tercio de la
     pantalla), a la derecha (último tercio) o en medio (debajo). Sin punto: null. */
  R.ladoCerca = function (ancho, punto) {
    var w = num(ancho); if (!punto || !(w > 0) || !isFinite(Number(punto.x))) return null;
    var x = num(punto.x); return x < w / 3 ? "izquierda" : x > 2 * w / 3 ? "derecha" : "debajo";
  };
  /* El estado de reposo: «adentro» los primeros dura ms después de que terminaron de trabajar (dura: adentro_ms ya pasado
     por rocaMs; sin él, a la base), «afuera» después o si nunca terminaron (desde: null). */
  R.estado = function (desde, dura) {
    var d = num(dura) > 0 ? num(dura) : R.LOS4.adentro_ms / 0.6;
    return desde != null && isFinite(Number(desde)) && Number(desde) >= 0 && Number(desde) < d ? "adentro" : "afuera";
  };
  /* La isla grande del estado «adentro» (la misma forma que forma(): { x, y, w, h, r }): en el iPhone crece adentro_crece a
     cada lado (como una Actividad en vivo); en el iPad, adentro_ipad a cada lado. Sin isla: null. */
  R.islaAdentro = function (ap) {
    if (!ap) return null;
    var I = ap.isla, c = ap.tipo === "iphone" ? R.LOS4.adentro_crece : R.LOS4.adentro_ipad;
    return { x: I.x - c, y: I.y, w: I.w + 2 * c, h: I.h, r: I.h / 2, adjunto: null };
  };
  /* La forma de la isla sin aviso: la grande en el estado «adentro», la de siempre (forma) en «afuera». */
  R.formaReposo = function (estado, ap) { return estado === "adentro" ? R.islaAdentro(ap) : R.forma(null, ap); };
  /* Dónde descansa cada uno adentro de la isla grande: los 4 juntos, en fila (cada oreja_paso), centrados en la parte que
     creció del lado que toca (derecha; si no, izquierda) en el iPhone (nunca encima de la cámara); en el iPad, al centro
     (su isla no tiene cámara). */
  R.casaAdentro = function (i, ap, lado) {
    var fo = R.islaAdentro(ap); if (!fo) return null;
    var k = idx(i), L = R.LOS4, I = ap.isla, cy = I.y + I.h / 2, cx;
    if (ap.tipo !== "iphone") cx = I.x + I.w / 2;
    else cx = ladoDe(lado) === "derecha" ? I.x + I.w + L.adentro_crece / 2 : I.x - L.adentro_crece / 2;
    return { x: cx + (k - 1.5) * L.oreja_paso, y: cy };
  };
  /* El techo del vuelo en este aparato: lo más arriba que puede ir el centro de cada uno (px de la página), el borde de
     arriba de la isla más LOS4.techo. Sin isla (el navegador del iPhone, donde esperan arriba a propósito): null. */
  R.techo = function (ap) { return ap && ap.isla ? ap.isla.y + R.LOS4.techo : null; };
  /* Frena y contra el techo sin tope duro: igual que antes hasta techo_suave pt por encima del techo y, de ahí para
     arriba, se acerca al techo sin llegar nunca (la misma velocidad en el empalme: no hay quiebre). Si a o b quedan más
     cerca del techo que techo_suave, el frenado empieza en el más alto de los dos (así sale y llega justo donde iba). */
  function bajoTecho(y, a, b, techo) {
    if (techo == null || !isFinite(Number(techo))) return y;
    var m = Math.min(R.LOS4.techo_suave, a.y - techo, b.y - techo);
    if (!(m > 0)) return y;
    var e = techo + m;
    return y >= e ? y : techo + m * Math.exp((y - e) / m);
  }
  R.bajoTecho = function (y, a, b, techo) { return bajoTecho(num(y), a, b, techo); };
  R.avance = function (i, ms, dur) {
    if (!(dur > 0) || !isFinite(ms)) return 1;
    var u = Math.max(0, Math.min(1, (ms - idx(i) * R.LOS4.escalon_ms) / dur));
    return u * u * (3 - 2 * u);
  };
  /* La curva; con v más de 1 (el resorte del vuelo Weebo) sigue por donde venía, un poquito: lo que se pasa crece suave y
     nunca más de pasa pt (sin frenazo: a la misma velocidad con que llegó). */
  function curvaLibre(i, a, b, v) {
    var k = idx(i) * 2 - 3, c = { x: (a.x + b.x) / 2 + k * R.LOS4.arco * 0.6, y: Math.min(a.y, b.y) + R.LOS4.arco };
    if (v > 1) {
      var tx = b.x - c.x, ty = b.y - c.y, m = Math.sqrt(tx * tx + ty * ty), largo = (v - 1) * 2 * m, pasa = largo / (1 + largo / R.LOS4.pasa);
      return m > 0.001 ? { x: b.x + tx / m * pasa, y: b.y + ty / m * pasa } : { x: b.x, y: b.y };
    }
    var w = 1 - v;
    return { x: w * w * a.x + 2 * w * v * c.x + v * v * b.x, y: w * w * a.y + 2 * w * v * c.y + v * v * b.y };
  }
  R.curva = function (i, a, b, u) { return curvaLibre(i, a, b, Math.max(0, Math.min(1, num(u)))); };
  /* El resorte del vuelo Weebo (0…1 → 0…1, se pasa un poquito y vuelve): sale del reposo con ganas y llega justo a 1. */
  /* z y w (opcionales): su amortiguación y su frecuencia (en radianes por todo el viaje); la isla simulada lo usa con los
     suyos, más blandos (ELASTICA, Decisión 069). */
  R.resorte = function (t, z0, w0) {
    var L = R.LOS4, z = z0 > 0 && z0 < 1 ? z0 : L.resorte_z, w = w0 > 0 ? w0 : L.resorte_w, wd = w * Math.sqrt(1 - z * z);
    var x = function (s) { return 1 - Math.exp(-z * w * s) * (Math.cos(wd * s) + z * w / wd * Math.sin(wd * s)); };
    t = Math.max(0, Math.min(1, num(t)));
    return t >= 1 ? 1 : x(t) + (1 - x(1)) * t * t * t * t;
  };
  /* Un cuadro del vuelo Weebo de a a b, ms después de empezar (uno tras otro: escalon_ms), en un viaje de dur ms del reloj de
     la roca: { x, y, u, llega, estira, rumbo }. u (0…1, suave, nunca da un paso atrás) es cuánto lleva del tiempo; llega,
     cuánto del camino (con el resorte: se pasa un poquito de 1 y vuelve; su tamaño lo sigue); estira es su deformación
     (más de 1: estirado hacia rumbo, en radianes; menos de 1: aplastado al frenar). suave (Reducir movimiento): directo y
     suave, sin vaivén, sin piruetas y sin estirarse. La app (LosCuatroIslaReglas.weebo) hace la misma cuenta en segundos ya
     estirados: aquí la velocidad se mide igual (dur / 0,6, en segundos). techo (opcional, techo(ap)): lo más arriba que va,
     frenado suave contra él (bajoTecho); con reducir movimiento el viaje es directo y no lo necesita. */
  function weeboEn(i, a, b, t, suave, techo) {
    var L = R.LOS4, k = idx(i), dx = b.x - a.x, dy = b.y - a.y, dist = Math.sqrt(dx * dx + dy * dy);
    t = Math.max(0, Math.min(1, t));
    if (t <= 0) return { x: a.x, y: a.y };
    if (t >= 1) return { x: b.x, y: b.y };
    var u = t * t * (3 - 2 * t);
    if (suave) return { x: a.x + dx * u, y: a.y + dy * u };
    var q = R.resorte(t), p = curvaLibre(k, a, b, q), f = Math.min(1, dist / L.corto);
    var nx = dist > 0.5 ? -dy / dist : 0, ny = dist > 0.5 ? dx / dist : 1, haciaX = dx >= 0 ? 1 : -1;
    var mece = L.mece * f * (k === 3 ? 0.6 : 1) * Math.sin(2 * Math.PI * L.mece_vueltas * t + k * L.desfase) * Math.sin(Math.PI * t);
    var x = p.x + nx * mece, y = p.y + ny * mece;
    var ventana = function (de, a2) { var s = Math.max(0, Math.min(1, (t - de) / (a2 - de))); return s * s * (3 - 2 * s); };
    if (k === 0) { var sb = Math.sin(Math.PI * ventana(0.55, 0.75)); y -= L.salto * f * sb * sb; }   // el naranja: un saltito
    if (k === 2) { var sv = 2 * Math.PI * ventana(0.25, 0.55); x += haciaX * L.vuelta * f * Math.sin(sv); y -= L.vuelta * f * (1 - Math.cos(sv)); }   // el azul: una vueltita
    return { x: x, y: bajoTecho(y, a, b, techo) };   // nunca por encima de la isla (techo)
  }
  R.weebo = function (i, a, b, ms, dur, suave, techo) {
    var L = R.LOS4, seg = dur / 0.6 / 1000, t0 = dur > 0 && isFinite(ms) ? Math.max(0, Math.min(1, (ms - idx(i) * L.escalon_ms) / dur)) : 1;
    var u = R.avance(i, ms, dur), p = weeboEn(i, a, b, t0, suave, techo), estira = 1, rumbo = 0;
    if (!suave && t0 > 0 && t0 < 1 && seg > 0) {
      var e = 0.01, p1 = weeboEn(i, a, b, t0 - e, false, techo), p2 = weeboEn(i, a, b, t0 + e, false, techo);
      var vx = (p2.x - p1.x) / (2 * e * seg), vy = (p2.y - p1.y) / (2 * e * seg), v = Math.sqrt(vx * vx + vy * vy);
      var ax = (p2.x - 2 * p.x + p1.x) / (e * e * seg * seg), ay = (p2.y - 2 * p.y + p1.y) / (e * e * seg * seg);
      var frena = v > 1 ? Math.max(0, -(ax * vx + ay * vy) / v) : 0;
      estira = Math.max(L.estira_min, Math.min(L.estira_max, 1 + L.estira * v - L.aplasta * frena));
      rumbo = v > 1 ? Math.atan2(vy, vx) : 0;
    }
    return { x: p.x, y: p.y, u: u, llega: suave ? u : R.resorte(t0), estira: estira, rumbo: rumbo };
  };
  R.salir = function (i, ap, ancho, trabajo, ms, suave) {
    var w = R.weebo(i, R.casa(i, ap, ancho), trabajo, ms, R.LOS4.sale_ms, suave, R.techo(ap));
    return { x: w.x, y: w.y, escala: R.LOS4.reposo + (1 - R.LOS4.reposo) * w.llega, u: w.u, estira: w.estira, rumbo: w.rumbo };
  };
  R.volver = function (i, ap, ancho, desde, ms, suave) {
    var w = R.weebo(i, desde, R.casa(i, ap, ancho), ms, R.LOS4.vuelve_ms, suave, R.techo(ap));
    return { x: w.x, y: w.y, escala: 1 - (1 - R.LOS4.reposo) * w.llega, u: w.u, estira: w.estira, rumbo: w.rumbo };
  };
  /* La deformación de un cuadro como transform de CSS (después del translate): estirado hacia su rumbo, el mismo volumen. */
  R.estiraCss = function (c) {
    if (!c || !(c.estira > 0) || Math.abs(c.estira - 1) < 0.005) return "";
    var g = (c.rumbo * 180 / Math.PI).toFixed(1);
    return " rotate(" + g + "deg) scale(" + c.estira.toFixed(3) + "," + (1 / c.estira).toFixed(3) + ") rotate(" + (-c.rumbo * 180 / Math.PI).toFixed(1) + "deg)";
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
  /* LA ENTREGA A LOS 4 (Juan, 18-dic-2026, eligió C en su prueba: «El Coordinador baja a buscarlo»). Cuando un pedido en
     órbita pasa a ejecución, el Coordinador baja de la isla hasta el anillo, lo recoge (el anillo se vuelve destello en su
     mano) y sube con él a su casa. Solo si Los 4 se ven (puede = AlmaIsla.puedeBuscar()); sin isla a la vista (navegador
     del iPhone, Los 4 tapados o adentro con un aviso) sale la entrega de siempre (el destello vuela solo, Decisión 062) y
     con «reducir movimiento», el fundido. ENTREGA: forma («busca» o «destello»), agarra_ms (lo que tarda el anillo en
     volverse destello en su mano, = ARCHIVAR.encoge_ms). o: { plan (el de R.archivar), puede (Los 4 a la vista), reducir } → «busca» |
     «destello» | «fundido» | "" (sin plan).
     Precisión del 18-dic-2026: la forma C.
     Decisión 128 (docs/decisiones/128-camino-del-pedido-en-las-orbitas.md) */
  R.ENTREGA = { forma: "busca", agarra_ms: R.ARCHIVAR.encoge_ms };
  R.entregaForma = function (o) {
    o = o || {}; var p = o.plan;
    if (!p) return "";
    if (p.fundido || o.reducir) return "fundido";
    if (R.ENTREGA.forma === "busca" && o.puede) return "busca";   // puede ya dice que Los 4 se ven (el plan del inicio va sin puente: en la app del iPhone su modo es «arriba»)
    return "destello";
  };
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
     · fijo (o un estado sin sigue): pide algo; entra con su palabra y queda en el número (Decisión 198). corto: su palabra
       (12 letras); decide, urgente, callado (solo suma al número); cuantos suma; detalle: el botón de la tarjeta que
       llama a tocar(); sigue: algo en vivo que la persona empezó y se queda a la vista.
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
      icono: x.icono === "vivo" ? "vivo" : "punto", corto: linea(x.corto, 12), sigue: !!x.sigue, decide: !!x.decide, urgente: !!x.urgente, callado: !!x.callado,
      cuantos: Math.max(1, Math.round(num(x.cuantos))), detalle: linea(x.detalle, R.MAX.boton), adjunto: alma ? null : R.adjuntoDe(x.adjunto), botones: botones, fijo: !!x.fijo, tarjeta: tj, alma: alma };
  };

  function pideDe(a) { return !!a && (a.estado === "durmiendo" || a.estado === "trabado") && R.JUAN.indexOf(a.espera) >= 0; }
  R.pide = pideDe;

  /* Los avisos nuevos entre dos lecturas del Hub (la píldora de apps-script/cuatro.js: encendido y, de cada uno, rol,
     estado, progreso, paso y espera; adjunto si un día lo trae). Sin la lectura anterior (recién abierto) solo sale lo que
     espera a Juan. Ordenados: lo que espera a Juan primero. */
  R.avisosDe = function (antes, ahora) {
    /* Apagados con pedidos pendientes (Decisión 104, Juan 18-dic-2026: un pedido suyo nunca muere en silencio): la isla
       lo dice claro y se queda («Los 4 están apagados con 2 pedidos pendientes: toca Encender»), una vez por cambio.
       Decisión 104 (docs/decisiones/104-los-4-no-se-apagan-con-trabajo.md) */
    if (ahora && ahora.ok && !ahora.encendido) {
      var n = Number(ahora.pendientes) || 0;
      if (!n || (antes && antes.ok && !antes.encendido && Number(antes.pendientes) === n)) return [];
      return [{ id: "coordinador:apagados:" + n, rol: "coordinador", tipo: "apagados", etiqueta: "toca Encender", espera: "", fijo: true, adjunto: null,
        texto: String(ahora.apagado || ("Los 4 están apagados con " + n + (n === 1 ? " pedido pendiente" : " pedidos pendientes") + ": toca Encender y retoman donde iban")).slice(0, 140) }];
    }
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

  /* ── LA ESPERA VIVA (Juan, 16-dic-2026: «Estado pasivo: no deberían estar rebotando. Tal vez rebotar un par de veces, pero
     nunca al mismo tiempo. Moverse aleatoriamente, en el mismo sitio, con movimientos que ya tenemos preestablecidos, cada
     uno distinto. A veces interactúan entre ellos. Que se vea que están presentes y esperando… nunca se quedan quietos del
     todo. Pero en pasivo, medio tranquilos»). Cómo esperan Los 4 en su casa cuando nadie trabaja (la barra de arriba del
     inicio, la oreja de la isla, la isla liviana de Pagar y, en alma-app, LosCuatroIslaReglas.espera con la misma cuenta).
     · Respiran siempre (nunca quietos del todo): cada uno con su ritmo (respira_ms) y su fase al azar, así nunca respiran a la vez.
     · El tiempo va en ciclos de 4 turnos (turno_ms). En cada ciclo, barajados con su semilla, cada uno tiene su turno y en
       él hace UNA pieza que ya existía (PIEZAS: el rebote de la barra con 1 o 2 botes, los pasitos, el carrito, la picada,
       el péndulo, la vueltita y el vaivén del vuelo Weebo, el desgano y el dormitar de la siesta, el desperezo de su
       deformación), con su gusto (SUYA: la de su carácter sale más) y con pausas tranquilas entre una y otra. En un ciclo
       nunca se repite una pieza y los turnos no se pisan: nunca dos hacen algo a la vez, menos lo mismo (un rebote, siempre suelto).
       Como mucho descansa 1 por ciclo (solo respira): siempre se ve algo.
     · Cada 3 a 5 ciclos (24 a 40 s a la base), una charla entre dos vecinos en los turnos del medio (CHARLAS: se miran,
       uno empuja suave al otro, uno sigue al otro y vuelve), cada uno con su parte, nunca la misma.
     · Con reducir movimiento (suave): casi quietos, solo una respiración lenta.
     Todo en pt alrededor de su casa y en ms del reloj de la roca (pásalos por SANav.rocaMs). espera(i, ms, semilla, o) da
     { x, y, escala, estira, rumbo, pieza }; esperaPlan, el ciclo; esperaCuadros, los cuadros para una animación del
     navegador; esperaViva, el único que los pone en la página (sin bucles propios ni relojes: animaciones del navegador
     encadenadas, en pausa con la pantalla escondida). La prueba: .github/los4-isla.js (3c), con las mismas muestras que
     alma-app. Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
  R.ESPERA = { turno_ms: 1200, turnos: 4, gesto_min: 0.6, gesto_max: 0.9, descansa: 0.3, descansan_max: 1, carino: 3, charla_racha: 4,
    respira_ms: [1900, 2240, 2560, 2080], respira: 0.04, respira_y: 0.35, suave_lento: 1.6, suave_k: 0.6,
    alto: 3.4, lado: 2.6, bloque: 6, paso_ms: 50, quieto_ms: 240 };
  R.ESPERA_PIEZAS = ["rebote", "pasitos", "carrito", "picada", "pendulo", "vueltita", "mece", "desgano", "dormita", "despereza"];
  R.ESPERA_SUYA = [["pasitos"], ["carrito"], ["picada", "vueltita"], ["pendulo", "mece"]];   // su carácter (el de la barra trabajando); el rebote, de vez en cuando
  R.ESPERA_CHARLAS = [["mira", "responde"], ["empuja", "empujado"], ["guia", "sigue"]];
  /* el azar con semilla (mulberry32; la app hace la misma cuenta con UInt32) */
  function azar(a) {
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function sembrar(semilla, n, sal) { return azar(((num(semilla) >>> 0) ^ Math.imul(n + 1, 0x9E3779B1) ^ Math.imul(sal, 0x85EBCA77)) >>> 0); }
  function suaveU(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function ven(u, a, b) { return suaveU((u - a) / (b - a)); }
  function campana(u, a, b) { var w = (u - a) / (b - a); return w <= 0 || w >= 1 ? 0 : Math.sin(Math.PI * w); }
  function parab(u, a, b) { var w = (u - a) / (b - a); return w <= 0 || w >= 1 ? 0 : 4 * w * (1 - w); }
  function meseta(u, a, b, c, d) { return ven(u, a, b) * (1 - ven(u, c, d)); }
  /* Una pieza en u (0…1): { x, y, s, e, r } (s su tamaño, e su deformación hacia r en radianes). Empieza y termina en su
     casa, redonda y de su tamaño. v (0…1) es su variante (para dónde va, cuántos botes); d, para dónde está su vecino; g,
     la distancia entre los dos (pt). */
  R.esperaPieza = function (nombre, u, v, d, g) {
    var E = R.ESPERA, P = { x: 0, y: 0, s: 1, e: 1, r: 0 }, dir = v < 0.5 ? -1 : 1, V = Math.PI / 2, w, a;
    u = Math.max(0, Math.min(1, num(u))); d = d < 0 ? -1 : 1; g = num(g) > 0 ? num(g) : R.LOS4.oreja_paso;
    switch (nombre) {
      case "rebote":   // c4-rebota y los brincos de la siesta: 1 o 2 botes sueltos
        var dos = v >= 0.5;
        P.y = -E.alto * parab(u, 0.1, 0.56) - (dos ? 0.4 * E.alto * parab(u, 0.56, 0.82) : 0);
        P.e = 1 + 0.1 * parab(u, 0.12, 0.54) - 0.14 * campana(u, 0, 0.1) - 0.2 * campana(u, 0.52, 0.64) - (dos ? 0.1 * campana(u, 0.8, 0.9) : 0); P.r = V; break;
      case "pasitos":   // c4-pasitos: tres pasitos de lado, un respiro y vuelve
        var ida = 0; for (var k = 0; k < 3; k++) { ida += ven(u, 0.18 * k, 0.18 * k + 0.18); P.y -= 1.1 * parab(u, 0.18 * k, 0.18 * k + 0.18); }
        P.x = dir * 0.9 * E.lado * ida / 3 * (1 - ven(u, 0.68, 1)); break;
      case "carrito":   // c4-carrito: rueda a un lado, un saltito y rueda de vuelta
        P.x = dir * E.lado * ven(u, 0, 0.34) * (1 - ven(u, 0.58, 0.95)); P.y = -1.5 * parab(u, 0.37, 0.55);
        if (u > 0.34 && u < 0.58) { P.e = 1 + 0.1 * parab(u, 0.37, 0.55) - 0.12 * campana(u, 0.34, 0.39) - 0.12 * campana(u, 0.53, 0.58); P.r = V; }
        else P.e = 1 + 0.06 * campana(u, 0, 0.34) + 0.06 * campana(u, 0.58, 0.95);
        break;
      case "picada":   // c4-picada: flota un poco y pica hacia adelante
        w = ven(u, 0.42, 0.66);
        P.x = dir * 2.4 * w * (1 - ven(u, 0.7, 1)); P.y = (-1.4 * ven(u, 0, 0.4) + 1.8 * w) * (1 - ven(u, 0.7, 1));
        P.e = 1 + 0.16 * campana(u, 0.42, 0.66); P.r = Math.atan2(1.8, dir * 2.4); break;
      case "pendulo":   // c4-pendulo: un vaivén de péndulo
        a = Math.sin(2 * Math.PI * u); P.x = dir * 1.1 * E.lado * a * Math.sin(Math.PI * u); P.y = -1.1 * a * a; break;
      case "vueltita":   // la vueltita del vuelo Weebo, chiquita y en su sitio
        a = 2 * Math.PI * suaveU(u); P.x = dir * 1.7 * Math.sin(a); P.y = -1.7 * (1 - Math.cos(a));
        P.e = 1 + 0.08 * Math.sin(Math.PI * u); P.r = dir > 0 ? a : Math.PI - a; break;
      case "mece":   // el vaivén del vuelo Weebo: se mece dos veces
        P.x = dir * 1.9 * Math.sin(4 * Math.PI * u) * Math.sin(Math.PI * u); P.y = -0.5 * Math.pow(Math.sin(Math.PI * u), 2); break;
      case "desgano":   // el desgano de la siesta: dice que no despacito y se hunde un poco
        P.x = 0.9 * Math.sin(4 * Math.PI * ven(u, 0, 0.55)) * campana(u, 0, 0.55);
        w = meseta(u, 0.55, 0.68, 0.86, 1); P.s = 1 - 0.09 * w; P.y = 0.7 * w; break;
      case "dormita":   // la siesta: cabecea, se achica, y despierta de golpe
        w = meseta(u, 0.05, 0.35, 0.68, 0.8); P.s = 1 - 0.12 * w; P.y = 0.9 * w - 1.1 * campana(u, 0.72, 0.94);
        P.e = 1 + 0.14 * campana(u, 0.72, 0.94); P.r = V; break;
      case "despereza":   // su deformación de vuelo: se estira, se aplasta y vuelve
        P.e = 1 + 0.25 * campana(u, 0.1, 0.5) - 0.14 * campana(u, 0.5, 0.75); P.r = V;
        P.y = -0.8 * campana(u, 0.1, 0.5) + 0.3 * campana(u, 0.5, 0.75); P.s = 1 + 0.06 * campana(u, 0.1, 0.5); break;
      case "mira":   // la charla: se inclina hacia su vecino y lo mira
        w = meseta(u, 0.05, 0.25, 0.75, 0.95); P.x = d * 0.16 * g * w; P.e = 1 + 0.1 * w; break;
      case "responde":   // le responde: se voltea y da un saltito
        P.x = d * 0.12 * g * meseta(u, 0.3, 0.45, 0.75, 0.95); P.y = -1.6 * parab(u, 0.5, 0.66);
        P.e = 1 + 0.12 * parab(u, 0.5, 0.66) - 0.12 * campana(u, 0.64, 0.7); P.r = V; break;
      case "empuja":   // se acerca y lo empuja suave
        P.x = d * 0.36 * g * ven(u, 0.05, 0.35) * (1 - ven(u, 0.5, 0.95));
        P.e = 1 + 0.12 * campana(u, 0.05, 0.35) - 0.12 * campana(u, 0.33, 0.45); break;
      case "empujado":   // sale para el otro lado y vuelve con resorte
        w = Math.max(0, (u - 0.36) / 0.64);
        P.x = u <= 0.36 ? 0 : -d * 0.3 * g * 2 * Math.sin(2.5 * Math.PI * w) * Math.exp(-3 * w) * (1 - w);
        P.e = 1 - 0.15 * campana(u, 0.34, 0.46); break;
      case "guia":   // se aleja de su vecino en un arco y vuelve
        w = ven(u, 0.05, 0.3) * (1 - ven(u, 0.5, 0.78)); P.x = -d * 0.25 * g * w; P.y = -1.4 * campana(u, 0.05, 0.78); break;
      case "sigue":   // lo sigue por el mismo camino, un poco después, y vuelve
        var u2 = u - 0.14; w = ven(u2, 0.05, 0.3) * (1 - ven(u2, 0.5, 0.78)); P.x = d * 0.24 * g * w; P.y = -1.3 * campana(u2, 0.05, 0.78); break;
    }
    return P;
  };
  /* El ciclo c: { charla: { a, b, tipo } o null, gestos: [{ i, pieza, desde, dura, v, d }] } (desde y dura en ms dentro del
     ciclo). o.pares: los vecinos que pueden charlar (sin él, los de la fila: siempre los 4 juntos, Decisión 062). */
  R.esperaPlan = function (semilla, ciclo, o) {
    var E = R.ESPERA, T = E.turno_ms, c = Math.max(0, Math.floor(num(ciclo))), pares = (o && o.pares && o.pares.length) ? o.pares : [[0, 1], [1, 2], [2, 3]];
    var racha = Math.floor(c / E.charla_racha), enRacha = 1 + Math.floor(sembrar(semilla, racha, 7)() * 2);
    var z = sembrar(semilla, c, 1), orden = [0, 1, 2, 3], gestos = [], usadas = {}, charla = null, k, j, x;
    for (k = 3; k > 0; k--) { j = Math.floor(z() * (k + 1)); x = orden[k]; orden[k] = orden[j]; orden[j] = x; }
    var turnos = [[orden[0], 0], [orden[1], 1], [orden[2], 2], [orden[3], 3]];
    if (c % E.charla_racha === enRacha) {
      var par = pares[Math.floor(z() * pares.length)], tipo = R.ESPERA_CHARLAS[Math.floor(z() * R.ESPERA_CHARLAS.length)], lider = z() < 0.5 ? 0 : 1;
      var a = par[lider], b = par[1 - lider];
      charla = { a: a, b: b, tipo: tipo[0] };
      gestos.push({ i: a, pieza: tipo[0], desde: T, dura: 2 * T, v: 0, d: b > a ? 1 : -1 });
      gestos.push({ i: b, pieza: tipo[1], desde: T, dura: 2 * T, v: 0, d: a > b ? 1 : -1 });
      var libres = orden.filter(function (q) { return q !== a && q !== b; });
      turnos = [[libres[0], 0], [libres[1], 3]];
    }
    var descansan = 0;
    turnos.forEach(function (tu) {
      var i = tu[0], r = z();
      if (descansan < E.descansan_max && r < E.descansa) { descansan++; return; }
      var suya = R.ESPERA_SUYA[i], peso = 0, pesos = R.ESPERA_PIEZAS.map(function (p) { var q = usadas[p] ? 0 : suya.indexOf(p) >= 0 ? E.carino : 1; peso += q; return q; });
      var t = z() * peso, pieza = "";
      for (var m = 0; m < pesos.length; m++) { if (pesos[m] > 0) { pieza = R.ESPERA_PIEZAS[m]; t -= pesos[m]; if (t < 0) break; } }
      usadas[pieza] = true;
      var dura = T * (E.gesto_min + z() * (E.gesto_max - E.gesto_min)), desde = tu[1] * T + z() * (T - dura);
      gestos.push({ i: i, pieza: pieza, desde: desde, dura: dura, v: z(), d: 1 });
    });
    return { charla: charla, gestos: gestos };
  };
  /* Uno de Los 4 esperando, ms después de empezar (reloj de la roca): { x, y, escala, estira, rumbo, pieza } alrededor de su
     casa. o: { suave (reducir movimiento), paso (pt entre vecinos), pares }. */
  R.espera = function (i, ms, semilla, o) {
    o = o || {};
    var E = R.ESPERA, k = idx(i), t = Math.max(0, num(ms)), suave = !!o.suave, amp = suave ? E.suave_k : 1;
    var fase = sembrar(semilla, k, 3)(), P = E.respira_ms[k] * (suave ? E.suave_lento : 1), b = Math.sin(2 * Math.PI * (t / P + fase));
    var out = { x: 0, y: -E.respira_y * amp * b, escala: 1 + E.respira * amp * b, estira: 1, rumbo: 0, pieza: "" };
    if (suave) return out;
    var cic = E.turno_ms * E.turnos, c = Math.floor(t / cic), dentro = t - c * cic, plan = R.esperaPlan(semilla, c, o);
    for (var n = 0; n < plan.gestos.length; n++) {
      var g = plan.gestos[n];
      if (g.i !== k || dentro < g.desde || dentro >= g.desde + g.dura) continue;
      var p = R.esperaPieza(g.pieza, (dentro - g.desde) / g.dura, g.v, g.d, o.paso);
      out.x = p.x; out.y += p.y; out.escala *= p.s; out.estira = p.e; out.rumbo = p.r; out.pieza = g.pieza;
      break;
    }
    return out;
  };
  /* Un cuadro como transform de CSS (unidad: px por pt de quien lo dibuja; el revés de la escala de su caja) */
  R.esperaCss = function (p, unidad) {
    var u = num(unidad) || 1, r = (p.rumbo * 180 / Math.PI).toFixed(1), e = p.estira > 0 ? p.estira : 1;
    return "translate(" + (p.x * u).toFixed(2) + "px," + (p.y * u).toFixed(2) + "px) rotate(" + r + "deg) scale(" + (e * p.escala).toFixed(4) + "," + (p.escala / e).toFixed(4) + ") rotate(" + (-p.rumbo * 180 / Math.PI).toFixed(1) + "deg)";
  };
  /* Los cuadros de uno de 4 para una animación del navegador: del ciclo desde, ciclos ciclos (ms del reloj de la roca).
     Junto a cada pieza, un cuadro cada paso_ms; en la pausa, cada quieto_ms (solo respira). { cuadros: [{ offset, transform }], ms } */
  R.esperaCuadros = function (i, semilla, desde, ciclos, o) {
    o = o || {};
    var E = R.ESPERA, cic = E.turno_ms * E.turnos, c0 = Math.max(0, Math.floor(num(desde))), n = Math.max(1, Math.floor(num(ciclos)) || 1), k = idx(i);
    var t0 = c0 * cic, t1 = (c0 + n) * cic, marcas = [];
    if (!o.suave) for (var c = c0; c < c0 + n; c++) R.esperaPlan(semilla, c, o).gestos.forEach(function (g) { if (g.i === k) marcas.push([c * cic + g.desde, c * cic + g.desde + g.dura]); });
    marcas.sort(function (a, b) { return a[0] - b[0]; });
    var ts = [], t = t0, tramo = function (a, b, paso) { var m = Math.max(1, Math.ceil((b - a) / paso)); for (var q = 0; q < m; q++) ts.push(a + (b - a) * q / m); };
    marcas.forEach(function (m) { if (m[0] > t) tramo(t, m[0], E.quieto_ms * (o.suave ? 2 : 1)); tramo(m[0], m[1], E.paso_ms); t = m[1]; });
    if (t < t1) tramo(t, t1, E.quieto_ms * (o.suave ? 2 : 1));
    ts.push(t1);
    return { ms: t1 - t0, cuadros: ts.map(function (x) { return { offset: Math.min(1, (x - t0) / (t1 - t0)), transform: R.esperaCss(R.espera(k, Math.min(x, t1 - 0.001), semilla, o), o.unidad) }; }) };
  };
  /* El único que pone la espera viva en una página. els: los 4 elementos (o null), en el orden de ROLES. o: { semilla, ms
     (ms del reloj de la roca → ms de verdad: SANav.rocaMs), unidad, paso y pares (un valor o una función que lo da),
     quieto () → reducir movimiento }.
     Cada uno corre una animación del navegador por bloque (bloque ciclos) y al terminar encadena la siguiente: sin
     bucles ni relojes propios. Con la pantalla escondida, todo en pausa. Devuelve { activos(f), parar() }: activos(f)
     enciende la espera de los que f(i) dice (los que descansan) y la apaga de los demás. */
  R.esperaViva = function (els, o) {
    o = o || {};
    var E = R.ESPERA, d = typeof document !== "undefined" ? document : null, ahora = function () { return typeof performance !== "undefined" ? performance.now() : Date.now(); };
    var real = typeof o.ms === "function" ? o.ms : function (x) { return x / 0.6; }, k = real(1000) / 1000;
    if (!(k > 0.2 && k < 6)) k = 1 / 0.6;   // el ritmo de la roca se toma al empezar: los 4 van con el mismo reloj
    var semilla = o.semilla != null ? num(o.semilla) >>> 0 : Math.floor(Math.random() * 4294967296) >>> 0;
    var S = { t0: ahora(), oculta: 0, an: [null, null, null, null], on: [false, false, false, false] }, cic = E.turno_ms * E.turnos, bms = cic * E.bloque;
    var quieto = function () { try { return typeof o.quieto === "function" ? !!o.quieto() : !!(typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
    function lleva() { return ((S.oculta || ahora()) - S.t0) / k; }   // ms del reloj de la roca desde que empezó
    function correr(i, b) {
      var el = els[i]; if (!el || !el.animate || !S.on[i]) return;
      var val = function (x) { return typeof x === "function" ? x() : x; };
      var c = R.esperaCuadros(i, semilla, b * E.bloque, E.bloque, { suave: quieto(), paso: val(o.paso), pares: val(o.pares), unidad: o.unidad }), viejo = S.an[i], an;
      try { an = el.animate(c.cuadros, { duration: c.ms * k, easing: "linear", fill: "forwards" }); } catch (e) { return; }
      an.currentTime = Math.max(0, Math.min(c.ms, lleva() - b * bms)) * k;
      if (S.oculta && an.pause) an.pause();
      an.onfinish = function () { if (S.an[i] === an && S.on[i]) correr(i, b + 1); };
      S.an[i] = an;
      if (viejo) try { viejo.cancel(); } catch (e) {}
    }
    function apagar(i) { var an = S.an[i]; S.an[i] = null; S.on[i] = false; if (an) try { an.onfinish = null; an.cancel(); } catch (e) {} }
    function visible() {
      if (!d) return;
      if (d.hidden) { if (!S.oculta) { S.oculta = ahora(); S.an.forEach(function (an) { if (an && an.pause) an.pause(); }); } }
      else if (S.oculta) { S.t0 += ahora() - S.oculta; S.oculta = 0; S.an.forEach(function (an) { if (an && an.play) an.play(); }); }
    }
    if (d && d.addEventListener) d.addEventListener("visibilitychange", visible);
    return {
      semilla: semilla,
      activos: function (f) {
        for (var i = 0; i < 4; i++) {
          var quiere = !!(els[i] && (typeof f === "function" ? f(i) : f));
          if (quiere && !S.on[i]) { S.on[i] = true; correr(i, Math.floor(lleva() / bms)); }
          else if (!quiere && S.on[i]) apagar(i);
        }
      },
      parar: function () { for (var i = 0; i < 4; i++) apagar(i); if (d && d.removeEventListener) d.removeEventListener("visibilitychange", visible); }
    };
  };

  /* ── CHOCA LOS CINCO: cómo celebran Los 4 al entregar (Juan, 1-ene-2027, eligió «C · Choca los cinco» en la prueba
     «Equipo Los 4 · cómo entregan»). El que entrega se agacha, salta hacia su vecino, se tocan en lo alto con un destello y
     cada uno rebota a su sitio. Es la ÚNICA cuenta y la usan la barra (alma/inicio.html) y la isla (js/alma-isla.js).
     · Cuándo (entregaron): solo entre dos lecturas del Hub, cuando quien tenía un encargo pasa a «terminado» con el 100 %.
       El tope, lo trabado, lo devuelto, la Base y una entrega con algo pendiente no llegan al 100: eso no se celebra. Al
       abrir no hay lectura anterior, así que nunca se repite.
     · Si no se ven, espera (porChocar): la entrega queda guardada mientras siga en «terminado» y sale una vez, al verse.
     · Con quién (chocaPlan): su vecino, primero el de la derecha y mejor uno despierto; nunca quien está trabado o espera a
       Juan. Dos vecinos que terminan a la vez chocan entre ellos; si son más, dos choques, uno tras otro. Sin vecino libre,
       salta solo.
     · Cómo (choca): física de verdad, calculada cuadro a cuadro. Salto con gravedad, choque con rebote (el golpeado sale más
       rápido), resorte que se pasa un poco y vuelve, y la cadena: el hueco, el rebote y la caída mueven apenas a los demás.
     · Quieto con «reducir movimiento». Solo translate y scale: el dibujo de Los 4 no cambia (Decisión 200).
     Ms del reloj de la roca (pásalos por SANav.rocaMs) y pt con la cara de 12 (escala con ella).
     Decisión 270 (docs/decisiones/270-choca-los-cinco.md) */
  R.CHOCA = { agacha_ms: 130, responde_ms: 45, vuela_ms: 150, asienta_ms: 320, escalon_ms: 260, chispa_ms: 260, paso_ms: 10,
    salto: 4.6, atras: 1.1, agacha: 0.13, toca: 0.94, parte: 0.6, rebota: 0.6, bota: 0.35,
    resorte_w: 24, resorte_z: 0.34, cadena: 0.42, blando_w: 34, blando_z: 0.42, golpe: 4.4, cae: 0.05, suelo_ms: 30, suelo: 0.45 };
  var ACTIVO = { trabajando: 1, durmiendo: 1, trabado: 1 };
  function porRol(v) { var o = {}; ((v && v.ok && v.encendido && v.agentes) || []).forEach(function (a) { if (a) o[a.rol] = a; }); return o; }
  function entrego(a) { return !!a && a.estado === "terminado" && num(a.progreso) >= 100; }
  R.entregaron = function (antes, ahora) {
    var p = porRol(antes), a = porRol(ahora);
    return R.ROLES.filter(function (r) { return entrego(a[r]) && !!p[r] && !!ACTIVO[p[r].estado]; });
  };
  R.porChocar = function (faltan, antes, ahora) {
    var a = porRol(ahora), nuevas = R.entregaron(antes, ahora);
    return R.ROLES.filter(function (r) { return nuevas.indexOf(r) >= 0 || ((faltan || []).indexOf(r) >= 0 && entrego(a[r])); });
  };
  /* [{ a, b, juntos }]: a entrega y choca con b (b: -1, salta solo); juntos, los dos entregaron. fuera(rol): no está a la vista */
  R.chocaPlan = function (roles, v, fuera) {
    var ag = porRol(v), ent = R.ROLES.map(function (r) { return (roles || []).indexOf(r) >= 0 && !(fuera && fuera(r)); });
    var puede = R.ROLES.map(function (r, i) { var a = ag[r]; return ent[i] || (!(fuera && fuera(r)) && !!a && a.estado !== "trabado" && !pideDe(a)); });
    var mejor = [], punto = 0;
    [[0, 2], [0], [1], [2]].forEach(function (choques) {   // los choques posibles: k es el de k con k + 1
      var ps = choques.map(function (k) { return [k, k + 1]; }).filter(function (p) { return (ent[p[0]] || ent[p[1]]) && puede[p[0]] && puede[p[1]]; });
      var n = ps.reduce(function (s, p) {
        var juntos = ent[p[0]] && ent[p[1]], otro = ent[p[0]] ? p[1] : p[0];
        return s + (juntos ? 200 : 100) - 10 - (!juntos && (ag[R.ROLES[otro]] || {}).estado === "durmiendo" ? 4 : 0) - (!juntos && otro === p[0] ? 1 : 0);
      }, 0);
      if (n > punto) { punto = n; mejor = ps; }
    });
    var out = mejor.map(function (p) { return ent[p[0]] ? { a: p[0], b: p[1], juntos: ent[p[1]] } : { a: p[1], b: p[0], juntos: false }; });
    ent.forEach(function (e, i) { if (e && !out.some(function (c) { return c.a === i || c.b === i; })) out.push({ a: i, b: -1, juntos: false }); });
    return out.sort(function (x, y) { return x.a - y.a; });
  };
  /* El movimiento entero: { ms, calma: [desde, hasta], toques: [{ ms, x, y, a, b }], cuadros: [4 listas de { offset, x, y, sx,
     sy }] } alrededor de su sitio. xs: el centro de cada uno (px); o: { cara, salto (lo más que puede subir) } */
  R.choca = function (plan, xs, o) {
    o = o || {};
    var C = R.CHOCA, cara = num(o.cara) || R.SEMAFORO.punto, u = cara / 12, W = C.resorte_w, K = C.blando_w, dt = 0.001;
    var alto = Math.min(C.salto * u, num(o.salto) > 0 ? num(o.salto) : Infinity), T = C.vuela_ms, g = 2 * alto / Math.pow(T / 1000, 2);
    var total = C.agacha_ms + 2 * T + C.asienta_ms + Math.max(0, plan.length - 1) * C.escalon_ms;
    var B = [0, 1, 2, 3].map(function () { return { x: 0, vx: 0, y: 0, vy: 0, w: 0, vw: 0, aire: false, ido: false, atras: 0, baja: 0 }; });
    var toques = [], suelo = [], cuadros = [[], [], [], []], n, i;
    var L = plan.map(function (c, k) {
      var sep = c.b < 0 ? 0 : xs[c.b] - xs[c.a], dir = sep < 0 ? -1 : 1, falta = Math.max(0, Math.abs(sep) - cara * C.toca) * dir, t0 = k * C.escalon_ms, pa = c.juntos ? 0.5 : C.parte;
      return { c: c, dir: dir, t0: t0, sale: t0 + C.agacha_ms, toca: t0 + C.agacha_ms + T, xa: falta * pa, xb: -falta * (1 - pa) };
    });
    function agacha(b, hacia) { b.atras = -hacia * C.atras * u; b.baja = C.agacha; }
    function salta(b, a) { b.aire = true; b.ido = true; b.atras = 0; b.baja = 0; b.vx = (a - b.x) / (T / 1000); b.vy = -2 * alto / (T / 1000); }
    for (n = 0; n <= total; n++) {
      if (n % C.paso_ms === 0) {
        var fin = Math.min(1, (total - n) / 120), q = fin * fin * (3 - 2 * fin);   // termina justo en su sitio
        for (i = 0; i < 4; i++) { var b = B[i], w = b.w * q; cuadros[i].push({ offset: n / total, x: b.x * q, y: b.y * q, sx: 1 + w, sy: 1 / (1 + w) }); }
      }
      L.forEach(function (l) {
        var A = B[l.c.a], V = l.c.b < 0 ? null : B[l.c.b];
        if (n === l.t0) agacha(A, V ? l.dir : 0);
        if (V && n === l.t0 + (l.c.juntos ? 0 : C.responde_ms)) agacha(V, -l.dir);
        if (n === l.sale) { salta(A, l.xa); if (V) salta(V, l.xb); }
        if (n !== l.toca) return;
        if (V) {   // el choque: misma masa, se reparten el impulso y pierden un poco (rebota)
          var m = (A.vx + V.vx) / 2, r = C.rebota * (A.vx - V.vx) / 2;
          A.vx = m - r; V.vx = m + r; A.vw -= C.golpe; V.vw -= C.golpe; A.ido = V.ido = false;
        } else { A.ido = false; A.vw -= C.golpe / 2; }
        toques.push({ ms: n, x: V ? (xs[l.c.a] + A.x + xs[l.c.b] + V.x) / 2 : xs[l.c.a], y: A.y, a: l.c.a, b: l.c.b });
      });
      suelo.forEach(function (s) { if (s.ms === n) for (i = 0; i < 4; i++) if (i !== s.i && Math.abs(i - s.i) === s.lejos && !B[i].aire) B[i].vw += s.v; });
      var xs0 = B.map(function (b) { return b.x; });
      for (i = 0; i < 4; i++) {
        var z = B[i];
        if (!z.ido) {   // al ir, vuela derecho; si no, el resorte de su sitio y el tirón de sus vecinos
          var tira = 0; [i - 1, i + 1].forEach(function (j) { if (j >= 0 && j < 4) tira += C.cadena * xs0[j] / (1 + Math.abs(xs0[j]) / (4 * u)); });
          z.vx += (-W * W * (z.x - z.atras - tira) - 2 * C.resorte_z * W * z.vx) * dt;
        }
        z.x += z.vx * dt;
        if (z.aire) {
          z.vy += g * dt; z.y += z.vy * dt;
          if (z.y >= 0 && z.vy > 0) {   // cae: se aplasta, rebota una vez y el piso lo cuenta a los demás
            var v = z.vy; z.y = 0; z.vw += C.cae * v / u;
            [1, 2, 3].forEach(function (l) { suelo.push({ ms: n + l * C.suelo_ms, i: i, lejos: l, v: C.cae * v / u * Math.pow(C.suelo, l) }); });
            z.vy = -C.bota * v; if (v < 12 * u) { z.aire = false; z.vy = 0; }
          }
        }
        z.vw += (-K * K * (z.w - z.baja) - 2 * C.blando_z * K * z.vw) * dt; z.w += z.vw * dt;
      }
    }
    return { ms: total, calma: [C.agacha_ms, total - 120], toques: toques, cuadros: cuadros };
  };
  /* El único que lo pone en la página. els: los 4 de la fila, en orden: { mueve (translate y scale), calma (lo que lleva su
     movimiento de siempre: se aquieta mientras choca), desde (su transform al terminar, para no saltar), x (su centro) }.
     o: { ms, cara, salto, retraso, caja y y (dónde va el destello), colores, fin }. Animaciones del navegador: sin relojes propios. Devuelve
     cuánto dura (ms de verdad) o 0 si no se mueve. */
  R.chocar = function (els, plan, o) {
    try { if (typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches) return 0; } catch (e) {}
    if (!plan.length || els.some(function (e) { return !e || !e.mueve || !e.mueve.animate; })) return 0;
    var C = R.CHOCA, M = R.choca(plan, els.map(function (e) { return e.x; }), o), dura = o.ms(M.ms), espera = num(o.retraso);
    els.forEach(function (e, i) {
      var an = e.mueve.animate(M.cuadros[i].map(function (c) { return { offset: c.offset, translate: c.x.toFixed(2) + "px " + c.y.toFixed(2) + "px", scale: c.sx.toFixed(4) + " " + c.sy.toFixed(4) }; }), { duration: dura, delay: espera, easing: "linear" });
      if (!i && o.fin) an.onfinish = an.oncancel = o.fin;
      if (!e.calma || !plan.some(function (c) { return c.a === i || c.b === i; })) return;
      /* sin cuadro al principio ni al final: sale de su movimiento de siempre y vuelve a él, esté donde esté */
      var k = [{ offset: M.calma[0] / M.ms, transform: "none" }, { offset: M.calma[1] / M.ms, transform: "none" }];
      if (e.desde && e.desde !== "none") k.unshift({ offset: 0, transform: e.desde });
      e.calma.animate(k, { duration: dura, delay: espera, easing: "linear", fill: "backwards" });
    });
    M.toques.forEach(function (t) {
      var s = document.createElement("span"), col = o.colores;
      s.className = "los4-choca"; s.setAttribute("aria-hidden", "true");
      s.style.cssText = "left:" + t.x.toFixed(1) + "px;top:" + (num(o.y) + t.y).toFixed(1) + "px;--u:" + Math.max(0.5, (num(o.cara) || 12) / 12).toFixed(3) + ";--a:" + col[t.a] + ";--b:" + col[t.b < 0 ? t.a : t.b] + ";--l:" + (t.b >= 0 && els[t.b].x < els[t.a].x ? 1 : -1);
      o.caja.insertBefore(s, o.caja.firstChild);   // detrás de Los 4
      var an = s.animate([{ opacity: 0, scale: "0.35" }, { opacity: 1, scale: "0.55", offset: 0.08 }, { opacity: 1, scale: "1.15", offset: 0.5 }, { opacity: 0, scale: "1.4" }], { duration: o.ms(C.chispa_ms), delay: espera + o.ms(t.ms), easing: "cubic-bezier(.15,.7,.35,1)", fill: "both" });
      an.onfinish = an.oncancel = function () { s.remove(); };
    });
    return espera + dura;
  };

  if (typeof module !== "undefined" && module.exports) module.exports = R;
  else raiz.AlmaIslaReglas = R;
})(typeof window !== "undefined" ? window : this);
