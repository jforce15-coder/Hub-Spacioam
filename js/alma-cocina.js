/* ═══ ALMA SE QUEDA EN LA COCINA (Juan, 12-dic-2026; specs/2026-12-12-cocina-alma-se-queda) ═══════════════════════════
   Juan: «Alma debería quedarse ahí, siempre disponible para que si en algún momento se le presiona, Alma debería de
   interactuar con el usuario específicamente sobre lo que está viendo en pantalla o sobre lo que están hablando de la
   cocina. Si el usuario le hace un cambio de tema, entonces te vas a la pantalla de inicio nuevamente. Y si vuelves a
   preguntar sobre la cocina o sobre lo que están cocinando, entonces vuelve a la pantalla donde se quedó, que puede ser el
   temporizador o algo por el estilo.»
   · Dónde quedó la Cocina: UNA función lo guarda (guardar: pantalla, receta, escena, término) en este aparato y UNA lo
     restaura (restaurar, en alma/cocina.html, con la API pública del Recetario: sirve a cualquier diseño de la Cocina).
     La cocción no se guarda aquí: la cuida la app (alma-app CoccionJoule.swift) y se lee al momento (AlmaCoccion).
   · Tocar la roca en la Cocina (app de Alma): la llamada de siempre (alma-app VozNativa) sin salir de la página, con lo que
     se ve como contexto (hablar: accion voz · que hablar · contexto · quedarse). Cada cambio de pantalla o de la cocción se
     guarda y, con la llamada abierta, se le cuenta a Alma (contar). Con la llamada abierta, tocarla otra vez le vuelve a
     contar lo que se ve.
   · El cambio de tema lo dice Alma con la herramienta de voz tema_cocina (apps-script/voz.js, vozTemaCocina_): sin otra
     llamada al modelo. La app lo pasa a la página como AlmaVoz.evento({ tipo: "tema_cocina", cocina }) y tema() decide:
     otro tema estando en la Cocina → el inicio; de vuelta a la cocina fuera de ella → la Cocina donde quedó (#volver).
   · En el inicio, al abrir la llamada con la roca, si la Cocina quedó abierta hace poco (VIGENCIA) o la cocción sigue, Alma
     lo sabe (paraInicio) y puede volver si Juan pregunta por la cocina.
   Fuera de la app la llamada vive en la página y cambiar de página la cortaría: ahí la roca de la Cocina hace lo de antes.
   Las reglas son puras (decidir, contexto, paraInicio, limpio): las prueba .github/cocina-alma.js. */
(function (w) {
  "use strict";
  var CLAVE = "sa_cocina_donde", VIGENCIA = 4 * 3600e3, HUB = "https://hub.spacioam.com/alma/", HERRAMIENTA = "tema_cocina";
  var PANT = { biblioteca: 1, portada: 1, chef: 1 };
  /* Los lugares de la Cocina: el Libro (la portada de la Cocina, js/alma-cocina-libro.js), el Recetario (sus recetas),
     Ajustes del Joule, la Pantalla de cocción (js/alma-coccion.js) y la Entrada de Cocina (js/alma-cocina-entrada.js: su paso
     es entrada, preparar o rueda).
     Decisión 245 (docs/decisiones/245-entrada-de-cocina-y-rueda-del-joule.md) */
  var LUGARES = { libro: 1, recetario: 1, joule: 1, coccion: 1, entrada: 1 };
  var ENTRADA = { entrada: "la entrada de Cocina («¿Qué quieres cocinar hoy?»)", preparar: "Preparar el Joule (los utensilios y tres pasos)", rueda: "la Rueda del Joule (elegir la temperatura y encender)" };
  var V = { llamada: false, dicho: "", reloj: 0 };

  function puente() { try { return (w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma) || null; } catch (e) { return null; } }
  function corto(t, n) { t = String(t == null ? "" : t).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
  function gr(t) { var m = Math.round(t * 2) / 2; return m % 1 ? Math.floor(m) + ",5" : String(m); }
  function tiempo(s) { var m = Math.max(1, Math.ceil(s / 60)), h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + r + " min" : "") : m + " min"; }

  /* Solo los campos conocidos, cortos: lo que se guarda y lo que se le cuenta a Alma nunca lleva otra cosa. */
  function limpio(d) {
    if (!d || typeof d !== "object") return null;
    var o = { pagina: LUGARES[d.pagina] ? d.pagina : "recetario" };
    if (o.pagina === "libro") o.hoja = /^[a-z0-9-]{1,24}$/.test(String(d.hoja || "")) ? d.hoja : "portada";   // la hoja del Libro de la Cocina
    if (o.pagina === "recetario") { var n = Math.round(+d.pant); o.pant = PANT[d.pant] ? d.pant : n >= 1 && n <= 40 ? n : "biblioteca"; }
    if (typeof d.term === "number" && d.term >= 40 && d.term <= 99) o.term = d.term;
    ["receta", "paso", "termino", "dia", "titulo", "jam"].forEach(function (k) { if (d[k]) o[k] = corto(d[k], 80); });
    if (+d.de >= 1) o.de = Math.round(+d.de);
    if (+d.minimo >= 1) o.minimo = Math.round(+d.minimo);   // los minutos mínimos del término (Recetario.TERM, la única tabla)
    return o;
  }
  /* Guarda dónde quedó la Cocina (la única que escribe CLAVE). */
  function guardar(d, ahora) {
    var o = limpio(d); if (!o) return null;
    o.t = ahora || Date.now();
    try { w.localStorage.setItem(CLAVE, JSON.stringify(o)); } catch (e) {}
    return o;
  }
  /* Dónde quedó, si sigue vigente: menos de VIGENCIA o con la cocción del Joule en curso. */
  function donde(c, ahora) {
    var g = null; try { g = JSON.parse(w.localStorage.getItem(CLAVE) || "null"); } catch (e) {}
    var o = limpio(g); if (!o) return null;
    o.t = +g.t || 0;
    return (ahora || Date.now()) - o.t < VIGENCIA || !!(c && c.activa) ? o : null;
  }
  function coccionAhora() {
    try { if (w.AlmaCoccion && w.AlmaCoccion.estado) return w.AlmaCoccion.estado(); } catch (e) {}
    return (w.AlmaJoule && w.AlmaJoule.estado) || null;
  }

  /* La pantalla en palabras: «la receta «Hamburguesa sous vide», paso 6 de 8: «Espera»». */
  function lugar(o) {
    if (!o) return "la Cocina";
    if (o.pagina === "libro") return o.hoja === "todas" ? "la Cocina, en Todas las recetas" : "el Libro de la Cocina" + (o.titulo ? ", en la página «" + o.titulo + "»" : "");
    if (o.pagina === "coccion") return "la Pantalla de cocción del Joule";
    if (o.pagina === "entrada") return ENTRADA[o.paso] || ENTRADA.entrada;
    if (o.pagina === "joule") return "Ajustes del Joule" + (o.receta ? " (para «" + o.receta + "»)" : "");
    if (o.pant === "biblioteca") return "el Recetario, en la biblioteca de recetas";
    if (o.pant === "chef") return "el Recetario, en la ficha del Chef del día";
    var r = o.receta ? "la receta «" + o.receta + "»" : "una receta";
    if (o.pant === "portada") return r + ", en su portada";
    return r + ", paso " + o.pant + (o.de ? " de " + o.de : "") + (o.paso ? ": «" + o.paso + "»" : "");
  }
  /* La cocción del Joule en palabras (mismas fases que la píldora de la hora, js/sa-nav.js coccionJoule). */
  function coccion(c, ahora) {
    if (!c || !c.activa) return "";
    var s = (ahora || Date.now()) / 1000, f = c.fase;
    var e = f === "termino" ? "ya está lista: hay que sacarla del agua"
      : f === "agua_lista" ? "el agua está lista: falta meter la comida"
      : f === "sin_senal" ? "sin señal, reconectando"
      : f === "cocinando" && typeof c.fin === "number" ? "cocinando, faltan " + tiempo(c.fin - s)
      : "calentando el agua" + (typeof c.agua === "number" ? " (va en " + Math.round(c.agua) + " °C)" : "");
    return " El Joule: " + (c.receta ? "«" + corto(c.receta, 60) + "»" : "cocción libre") + (typeof c.objetivo === "number" ? " a " + gr(c.objetivo) + " °C" : "") + ", " + e + ".";
  }
  function termino(o) {
    if (!o || o.pagina !== "recetario" || PANT[o.pant] || !o.term || !o.minimo) return "";   // sin mínimo: uno guardado de antes, que quizá ya no existe (52 °C). Decisión 261 (docs/decisiones/261-carne-molida-segura.md)
    return ", término " + gr(o.term) + " °C" + (o.termino ? " (" + o.termino + ")" : "") + ", mínimo " + tiempo(o.minimo * 60) + " en el agua (congelada, 1 h más)";
  }
  /* Lo que Alma sabe en la Cocina (contextual_update de la llamada). */
  function contexto(o, c, ahora) {
    return "COCINA (lo que Juan ve ahora en la app de Alma): " + lugar(o) + termino(o) + "." + (o && o.jam ? " " + o.jam + " (el anfitrión marca el paso; Decisión 123 (docs/decisiones/123-jam-session-cocina.md))." : "") + coccion(c, ahora) +
      (termino(o) ? " Carne molida: nunca sugieras menos temperatura ni menos tiempo que ese mínimo, ni menos de 56 °C; para niños, embarazadas, mayores o defensas bajas, 71 °C en el centro." : "") +
      " Habla de esto: la receta, el paso, el término, el Joule o lo que está cocinando. Si Juan cambia a un tema que no es la cocina, llama a " +
      HERRAMIENTA + " con cocina=false, en silencio, y sigue con lo que pidió: la app se va al inicio. Si después vuelve a la cocina o a lo que cocina, llama a " +
      HERRAMIENTA + " con cocina=true: la app regresa a esa pantalla.";
  }
  /* Lo que Alma sabe en el inicio si la Cocina quedó abierta ('' si no quedó nada vigente). */
  function paraInicio(o, c, ahora) {
    if (!o) return "";
    return "COCINA EN PAUSA: Juan dejó la Cocina de la app en " + lugar(o) + termino(o) + "." + coccion(c, ahora) +
      " Si te habla de la cocina, de la receta o de lo que cocina, llama a " + HERRAMIENTA + " con cocina=true, en silencio: la app vuelve a esa pantalla y ahí le contestas.";
  }
  /* El cambio de tema: «inicio» (otro tema estando en la Cocina), «cocina» (de vuelta a la cocina fuera de ella) o ''. */
  function decidir(cocina, enCocina) {
    if (cocina === false && enCocina) return "inicio";
    if (cocina === true && !enCocina) return "cocina";
    return "";
  }
  function enCocina(ruta) { return /\/alma\/cocina\.html$/.test(String(ruta || "")); }
  function ir(u) { if (api._ir) api._ir(u); else w.location.href = u; }
  function tema(cocina) {
    var a = decidir(cocina, enCocina(w.location.pathname));
    if (a === "inicio") ir(HUB + "inicio.html");
    else if (a === "cocina") ir(HUB + "cocina.html" + (donde(coccionAhora()) ? "#volver" : ""));
    return a;
  }

  /* Tocar la roca en la Cocina: la llamada de siempre con lo que se ve. false fuera de la app (la página hace lo de antes). */
  function hablar(d) {
    var p = puente(); if (!p) return false;
    var o = guardar(d) || limpio(d); V.dicho = contexto(o, coccionAhora());
    try { p.postMessage({ accion: "voz", que: "hablar", contexto: V.dicho, quedarse: true }); return true; } catch (e) { return false; }
  }
  /* La pantalla o la cocción cambiaron: se guarda y, con la llamada abierta, se le cuenta a Alma (una vez por cambio, sin
     ráfagas: espera 1,2 s quieta). ya: al llegar a la Cocina con la llamada abierta (también baja su pantalla). */
  function contar(d, ya) {
    var o = guardar(d), p = puente(); if (!o || !p) return;
    clearTimeout(V.reloj);
    V.reloj = setTimeout(function () {
      var t = contexto(o, coccionAhora());
      if (!ya && (!V.llamada || t === V.dicho)) return;
      V.dicho = t;
      try { p.postMessage({ accion: "voz", que: "contexto", texto: t, quedarse: true }); } catch (e) {}
    }, ya ? 0 : 1200);
  }
  /* Lo que la app cuenta de la llamada (AlmaVoz.evento): si sigue abierta y el cambio de tema. */
  function evento(e) {
    if (!e) return;
    if (e.tipo === "estado") V.llamada = e.estado === "hablando" || e.estado === "conectando";
    else if (e.tipo === HERRAMIENTA && typeof e.cocina === "boolean") tema(e.cocina);
  }
  /* El inicio, al abrir la llamada con la roca: lo que Alma debe saber de la Cocina ('' si no quedó nada). */
  function inicio() { var c = coccionAhora(); return paraInicio(donde(c), c); }

  var api = { guardar: guardar, donde: donde, hablar: hablar, contar: contar, evento: evento, tema: tema, inicio: inicio,
    decidir: decidir, contexto: contexto, paraInicio: paraInicio, limpio: limpio, enCocina: enCocina, llamada: function () { return V.llamada; },
    HERRAMIENTA: HERRAMIENTA, CLAVE: CLAVE, VIGENCIA: VIGENCIA };
  w.AlmaCocina = api;
})(window);
