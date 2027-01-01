/* ── La isla de Alma: Los 4 en la isla (specs/2026-12-14-los-4-en-la-isla; Juan eligió «B · Isla anfitriona» el 14-dic-2026,
   banco pv:1krdDL5LjVvKLqcO7xYyNLGqbqMgpN-hS). Decisión 058 (docs/decisiones/058-los-4-en-la-isla.md).
   · iPhone con isla: los 4 (las chispas de su color) salen de la isla de verdad y se sientan en la oreja, entre la hora de
     iOS y la isla. Con un aviso entran a la isla y la isla crece HACIA LOS LADOS con una sola línea (el nombre a la
     izquierda de la isla, lo que pasa a la derecha); la app esconde la hora de iOS mientras tanto ({ accion: "isla" }).
   · iPad (no tiene isla): al centro de la franja de la barra de estado, una isla negra propia de Alma; los 4 juntos a un
     lado (descansando, visibles en su casa: Decisión 062). Con un aviso entran y la isla crece hacia los lados, sin salirse de la franja.
   · Adentro y afuera (Decisión 062): al terminar de trabajar la isla crece y los 4 descansan adentro 30 s; luego, afuera,
     a la izquierda, a la derecha o debajo de la isla (lo decide reposo() al pintar), siempre los 4 juntos, nunca 2 y 2.
   · Solo con una imagen o un archivo el aviso crece hacia abajo (Juan, 14-dic-2026: «lo más pequeño posible… altas solo
     cuando mostremos alguna imagen… o algún archivo»). El alto y el ancho salen SIEMPRE de AlmaIslaReglas.forma
     (js/alma-isla-reglas.js): aquí no se escribe ningún alto (lo revisa .github/isla-reglas.js).
   · Tocar el aviso baja una tarjeta debajo de la barra de la app: lo que hace, el avance de los 4 y sus botones («Ver sus
     pestañas / Cerrar», o «Sí / No» cuando espera tu sí). En la app, la franja nativa de arriba deja pasar los
     toques cortos a la página (alma-app, FranjaReglas.gesto).
   · La isla es UNA sola pieza con una entrada para todos (Juan, 14-dic-2026: el mismo espacio será el del modo En vivo
     de Jam Studio y el de los avisos en general). Los 4 son el primer usuario, no el único:
       AlmaIsla.avisar({ id, quien, texto, etiqueta, color, icono, adjunto, botones, fijo, tarjeta, responder })  → id o false
       AlmaIsla.estado({ … })   el estado fijo que se queda mientras dure («● En vivo · 3 escuchan»); null lo quita
       AlmaIsla.quitar(id)      quita un aviso o el estado
     La forma de cada aviso la deja AlmaIslaReglas.avisoDe (una línea; alto solo con imagen o archivo). Los botones
     («Aceptar» / «No») van en la tarjeta que baja al tocar; la respuesta llega a responder(valor) (si devuelve una
     promesa con { ok: false, error }, la tarjeta lo dice) y al evento «alma-isla-respuesta» { id, valor } de window. Los
     avisos de los demás pasan por encima del estado y el estado vuelve al terminar. Sin isla (Safari, la computadora)
     avisar devuelve false: quien llama usa su propio aviso.
   · Alma vive en la isla (Decisión 059, docs/decisiones/059-alma-vive-en-la-isla.md; Juan, 14-dic-2026): un aviso con
     alma: «escucha» (la llamada minimizada: la roca chiquita junto a la isla y un pulso leve) o «acompana» (un poco más
     ancha, con una línea). Es Alma misma: la pone sa-nav con AlmaIsla.estado({ id: "alma", alma, tocar }); su forma sale de
     AlmaIslaReglas.forma y la roca va donde dice AlmaIslaReglas.rocaEn (la dibuja SANav.roca: una sola roca). Tocarla llama
     a tocar() (la trae de vuelta grande) en vez de bajar la tarjeta. Con Alma escuchando, la hora de iOS no se esconde
     (escondeHora): no llega a ella. Decisión 059 (docs/decisiones/059-alma-vive-en-la-isla.md)
   · La Isla simulada (Decisión 069, docs/decisiones/069-isla-simulada.md; Juan, 16-dic-2026: «en mi iPad ya no viene el
     Island Bar… vamos a hacer un Island Bar simulado… siempre arriba en el centro… súper elástico… siempre regresa a su
     estado original, que es la barrita»): dónde y cuál sale de AlmaIslaReglas.isla (es: «verdad» o «simulada»). La simulada
     se ve SIEMPRE en el inicio (con o sin Los 4, para todos), como una barrita negra arriba al centro; cada cambio de forma
     es un morph elástico (AlmaIslaReglas.elastica: el resorte y la gelatina de la roca, al máximo; una animación del
     navegador) con un pulso de luz (brilloAviso) y un golpe háptico en la app ({ accion: "isla", golpe }). La guardia (vuelve)
     la devuelve a la barrita si algo se corta. Con «reducir movimiento», cambia de tamaño suave, sin rebote ni pulso.
     Decisión 069 (docs/decisiones/069-isla-simulada.md)
   · Los 4 primero : en reposo se ven Los 4; lo que pide algo entra con una
     palabra unos 10 s y queda en S.pend, el número junto a Los 4 (.i4-num), que abre la tarjeta con el texto completo. El
     avance de los pedidos (estado con avance) no escribe nada: enciende a quien de Los 4 lo lleva.
     Decisión 198 (docs/decisiones/198-los-4-primero.md)
   Lo pinta alma/inicio.html desde barraPintar (Los 4 en la barra): AlmaIsla.pintar(píldora, herramientas) dice si la isla
   está activa; si lo está, la barra de la app deja de pintar los puntitos. El movimiento es CSS (transiciones y las mismas
   animaciones de carácter de la barra: c4-pasitos, c4-carrito, c4-picada, c4-pendulo, c4-siesta) y, al viajar, el vuelo
   Weebo (volar, con los cuadros de AlmaIslaReglas.weebo); los tiempos pasan por el ritmo de Alma (SANav.rocaMs). Con
   «reducir movimiento», sin transiciones ni vuelo. */
(function (w, d) {
  "use strict";
  var REG = w.AlmaIslaReglas;
  if (!REG || w.AlmaIsla) return;
  var ROLES = REG.ROLES, NOMBRE = { coordinador: "Coordinador", buscador: "Buscador", navegador: "Navegador", revisor: "Revisor" };
  var ESTADO = { libre: "libre", trabajando: "trabajando", durmiendo: "durmiendo", trabado: "trabado", terminado: "terminó", apagado: "apagado" };
  var S = { ap: null, clave: "", el: null, v: null, h: {}, cola: [], actual: null, abierta: null, abiertaAviso: null, estado: null, ultimoPaso: 0, t: [], hora: true, respondido: {}, n: 0,
    /* los dos estados de reposo (Decisión 062): rep = { estado: «adentro» | «afuera», lado }; termino, cuándo dejaron de
       trabajar; cerca, el lado que pide una pantalla (AlmaIsla.cerca); toque, lo último que se tocó; semilla, su azar */
    rep: { estado: "afuera", lado: "izquierda" }, termino: null, trabajaba: false, cerca: null, toque: null, semilla: Math.floor(Math.random() * 2147483646),
    /* la Isla simulada (Decisión 069): fo, la forma pintada; anim, su morph; gt, la guardia; desde, cuándo salió el aviso; casa, el inicio */
    fo: null, anim: null, gt: 0, desde: 0, casa: false,
    /* o Los 4 o el texto (Decisión 142): tapada, una pantalla de la app encima del inicio (AlmaIsla.tapada); mira, Los 4
       miran llegar lo que traen (archivar) antes de que salga la línea */
    tapada: false, mira: false,
    /* busca: el Coordinador fue a buscar un pedido a la órbita (AlmaIsla.buscar; Decisión 128): pintar no lo devuelve a casa */
    busca: null,
    /* Los 4 primero (Decisión 198): pend, lo que pide algo y no se ha resuelto; avance, { rol: «mueve» | «atorado» } */
    pend: [], avance: {}, dicho: "",
    /* quién entregó y todavía no choca los cinco; estaba, el transform de cada uno al terminar; lee, a
       media lectura del Hub (primero se sabe si trae un aviso) (Decisión 270) */
    falta: [], estaba: {}, lee: false,
    /* linea, el trámite que la isla enseña con sus pasos: { quien, texto, pasos, tocar } (Decisión 124) */
    linea: null,
    /* la isla con señal y batería (Decisión 157): dat, lo último que mandó la app { bateria, cargando, senal }; juntas, de qué lado quedó la pila */
    dat: null, juntas: null };

  function ms(x) { try { var k = w.SANav && SANav.rocaMs ? SANav.rocaMs(1000) / 1000 : 0; return x * (k > 0.2 && k < 6 ? k : 1 / 0.6); } catch (e) { return x / 0.6; } }
  function despues(f, t) { var id = setTimeout(f, t); S.t.push(id); return id; }
  function limpiarT() { S.t.forEach(clearTimeout); S.t = []; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pedirAparato() { nativa({ accion: "isla", aparato: "?" }); }   // la batería y la señal de ahora (Decisión 157)
  function nativa(m) { try { if (w.webkit && webkit.messageHandlers && webkit.messageHandlers.alma) webkit.messageHandlers.alma.postMessage(m); } catch (e) {} }
  function col(r) { try { return w.AlmaCuatroColores.roles[r][3]; } catch (e) { return "#E9826A"; } }
  /* la chispa del sol de Alma, la misma de la barra (barraPintar la presta); su degradado con id propio: el de la barra
     puede quedar dentro de un display: none y entonces no se pintaría aquí */
  var nCh = 0;
  function chispa(r) {
    try {
      var f = S.h.chispa || (w.AlmaCuatroColores && w.AlmaCuatroColores.chispa ? function (q) { return w.AlmaCuatroColores.chispa(q, "c4g-"); } : null);   // sin la barra (la isla virtual): la misma chispa de su fuente
      return f ? f(r).replace(/c4g-/g, "i4g" + (++nCh) + "-") : "";
    } catch (e) { return ""; }
  }
  function agente(r) { var ag = (S.v && S.v.agentes) || []; for (var i = 0; i < ag.length; i++) if (ag[i].rol === r) return ag[i]; return { rol: r, estado: "libre", progreso: 0, paso: "" }; }
  function on() { return !!(S.v && S.v.ok && S.v.encendido); }
  function hayAlgo() { return !!(S.v || S.actual || S.cola.length || S.estado); }
  /* el ícono de un aviso: la chispa de su agente (Los 4) o el punto de su color (los demás; «vivo» late) */
  function icono(a) {
    if (a.de === "cuatro") return '<span class="ch">' + chispa(a.rol) + "</span>";
    return '<span class="pt' + (a.icono === "vivo" ? " vivo" : "") + '"' + (a.color ? ' style="--c:' + a.color + '"' : "") + "></span>";
  }

  /* ── El estilo (una sola vez) ── */
  /* LA CAPA DE LOS 4 (Decisión 077): una sola, con nombre (AlmaIslaReglas.CAPA.los4), por encima de toda barra de la página;
     la isla y Los 4 nunca quedan detrás de nada (lo revisa .github/los4-fila.js). Decisión 077 (docs/decisiones/077-los-4-grandes-en-la-isla.md) */
  var CAPA = REG.CAPA.los4;
  var CSS = [
    ".isla4-sonda { position: fixed; left: 0; top: 0; width: 0; height: env(safe-area-inset-top, 0px); visibility: hidden; pointer-events: none; }",
    ".isla4 { --i4-sis: -apple-system, \"SF Pro Text\", system-ui, \"Helvetica Neue\", Arial, sans-serif; --i4-t: .45s; --i4-cu: cubic-bezier(.34,1.22,.5,1); --i4-sale: cubic-bezier(.22,1,.36,1); position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: " + CAPA + "; font-family: -apple-system, \"SF Pro Text\", system-ui, \"Helvetica Neue\", Arial, sans-serif; }",
    ".isla4[hidden] { display: none; }",
    /* con un aviso o la tarjeta abierta, encima de los botones de arriba (un aviso alto, con imagen, pasa por encima de la
       barra unos segundos); los 4 debajo de la forma: al entrar a la isla se esconden en lo negro */
    ".isla4 .i4-u { z-index: 1; } .isla4 .i4-f { z-index: 2; } .isla4 .i4-tar { z-index: 4; }",
    /* la forma negra: se mueve con left/top/width/height (todo sale de forma()) */
    ".isla4 .i4-f { position: fixed; background: #000; color: #fff; overflow: hidden; pointer-events: auto; cursor: pointer; -webkit-tap-highlight-color: transparent;",
    "  transition: left var(--i4-t) var(--i4-cu), top var(--i4-t) var(--i4-cu), width var(--i4-t) var(--i4-cu), height var(--i4-t) var(--i4-cu), border-radius var(--i4-t) var(--i4-cu), opacity .2s ease; }",
    ".isla4[data-ap=\"iphone\"] .i4-f { opacity: 0; pointer-events: none; }",
    ".isla4[data-ap=\"iphone\"].avisa .i4-f { opacity: 1; pointer-events: auto; }",
    ".isla4 .i4-f:focus-visible { outline: 2px solid #E9826A; outline-offset: 2px; }",
    ".isla4 .i4-ln, .isla4 .i4-adj { opacity: 0; transition: opacity .18s ease; }",
    ".isla4.lleno .i4-ln, .isla4.lleno .i4-adj { opacity: 1; transition: opacity .28s ease calc(var(--i4-t) * .45); }",
    ".isla4 .i4-ln { position: absolute; left: 0; top: 0; display: flex; align-items: center; white-space: nowrap; font: 600 12px/1 var(--i4-sis); }",
    ".isla4 .i4-iz, .isla4 .i4-de { position: absolute; top: 0; display: flex; align-items: center; gap: 5px; overflow: hidden; white-space: nowrap; }",
    ".isla4 .i4-iz { justify-content: flex-end; } .isla4 .i4-de { justify-content: flex-start; }",
    ".isla4 .i4-de > span, .isla4 .i4-ln > span.tx { overflow: hidden; text-overflow: ellipsis; }",
    ".isla4 b { font-weight: 700; } .isla4 em { font-style: normal; font-weight: 600; } .isla4 .tx { font-weight: 500; opacity: .8; }",
    ".isla4 .pide em { color: #FF9B80; } .isla4 .ok em { color: #6FE3A0; } .isla4 .mal em { color: #FFC56B; }",
    ".isla4 .pt { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--c, #E9826A); box-shadow: 0 0 6px var(--c, #E9826A); }",
    ".isla4 .pt.vivo { animation: i4-late calc(1.2s * var(--c4-r, 1.6667)) ease-in-out infinite; } @keyframes i4-late { 50% { opacity: .35; } }",
    ".isla4 .otro em { color: var(--c, #FF9B80); } .isla4 .i4-tar .t1 em.otro { color: var(--sa-aviso-suave, #5E5857); }",   // el color del que avisa va en su punto; el texto, en la tinta de la tarjeta
    ".isla4 .ch { flex: none; width: 13px; height: 13px; position: relative; } .isla4 .ch svg { position: absolute; inset: -2px; width: 17px; height: 17px; overflow: visible; }",
    /* Alma en la isla (Decisión 059): su roca (la de SANav.roca, escalada en el iPad) y el pulso leve de «te escucho» */
    ".isla4 .i4-roca { position: absolute; top: 0; overflow: visible; pointer-events: none; opacity: 0; transition: opacity calc(var(--i4-t) * .4) ease; }",
    ".isla4.lleno .i4-roca { opacity: 1; transition: opacity calc(var(--i4-t) * .6) ease calc(var(--i4-t) * .3); }",
    ".isla4 .i4-roca .i4-rq { position: absolute; left: 0; top: 0; transform-origin: 0 0; }",
    ".isla4 .i4-oye { display: block; flex: none; width: 7px; height: 7px; border-radius: 50%; background: #E9826A; box-shadow: 0 0 6px #E9826A; animation: i4-late calc(1.4s * var(--c4-r, 1.6667)) ease-in-out infinite; }",
    ".isla4 .i4-ln.alma .tx { opacity: .86; font-weight: 600; font-size: 11px; letter-spacing: .01em; }",
    /* la fila de la imagen o del archivo (solo entonces la isla es alta) */
    ".isla4 .i4-adj { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; gap: 9px; font: 500 12px/1.2 var(--i4-sis); color: rgba(255,255,255,.86); }",
    ".isla4 .i4-adj img { width: 40px; height: 40px; border-radius: 9px; object-fit: cover; flex: none; background: #222; }",
    ".isla4 .i4-adj .fi { width: 30px; height: 38px; border-radius: 6px; flex: none; background: #2C2C2E; display: grid; place-items: center; font: 700 8px var(--i4-sis); letter-spacing: .04em; color: #FFB59F; }",
    ".isla4 .i4-adj span { max-width: 210px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .isla4 .i4-adj small { display: block; opacity: .6; font-size: 10.5px; }",
    /* iPad: los 4 tenues adentro de su isla (antes de la Decisión 062; ya no se muestran) */
    ".isla4 .i4-mini { position: absolute; left: 50%; top: 50%; display: flex; gap: 3px; transform: translate(-50%, -50%); transition: opacity .25s ease; }",
    ".isla4 .i4-mini i { width: 4.5px; height: 4.5px; border-radius: 50%; background: var(--c); box-shadow: 0 0 4px var(--c); opacity: .45; }",
    /* Decisión 062 (Los 4 viven en la isla): descansando se sientan visibles junto a la isla (no tenues adentro) */
    ".isla4 .i4-mini { opacity: 0; }",
    /* los 4: cada chispa con su carácter (las animaciones de la barra, a la mitad: la oreja es chiquita). Viajan con el vuelo
       Weebo (volar: AlmaIslaReglas.weebo); aquí solo se funde la opacidad. Su tamaño y la fuerza de su halo, de
       AlmaIslaReglas.LOS4 (--i4-tam, --i4-halo; Juan, 16-dic-2026: «el glow de cada uno fuera un poco más intenso. Los
       círculos de cada uno fueran un poco más pequeños»); sus colores en neón (AlmaCuatroColores). Descansando, la Espera viva
       (AlmaIslaReglas.esperaViva mueve su .i4-a: cada uno a su manera, nunca dos a la vez). Decisión 062 */
    ".isla4 .i4-u { position: fixed; left: 0; top: 0; width: 14px; height: 14px; margin: -7px 0 0 -7px; pointer-events: none;",
    "  transition: opacity calc(var(--i4-t) * .8) ease; }",
    ".isla4 .i4-u.dentro { opacity: 0; }",
    /* la Entrega a Los 4 (forma C, Decisión 128): el Coordinador sube con el destello colgando, la misma pieza del destello
       del anillo (centro claro y su tinte, ARCHIVAR.punto; nada de brillo nuevo, Decisión 062), sin bucles; al llegar se apaga */
    ".isla4 .i4-u.lleva::after { content: \"\"; position: absolute; left: 50%; top: 100%; width: calc(var(--i4-punto, 7px) * 2); height: calc(var(--i4-punto, 7px) * 2); margin: calc(var(--i4-punto, 7px) * -.6) 0 0 calc(var(--i4-punto, 7px) * -1); border-radius: 50%; background: radial-gradient(circle, #FFFDFB 0%, var(--i4-lleva, #fff) 34%, transparent 70%); }",
    ".isla4 .i4-u.lleva.suelta::after { opacity: 0; transition: opacity calc(var(--i4-t) * .45) ease-in; }",
    /* adentro (recién terminaron, Decisión 062): la isla grande se ve también en el iPhone y Los 4 van encima de lo negro,
       juntos, con su borde de partículas encendido (grandes); en claro, dentro de lo negro, sin su borde hondo */
    ".isla4[data-ap=\"iphone\"].crece .i4-f { opacity: 1; pointer-events: auto; } .isla4 .i4-u.adentro { z-index: 2; } .isla4 .i4-u.adentro .c4-rim { opacity: 1; }",
    "@media (prefers-color-scheme: light) { .isla4 .i4-u.adentro .c4-bo { opacity: 0; } }",
    ".isla4 .i4-k { position: absolute; left: 50%; top: 50%; width: 28px; height: 28px; margin: -14px 0 0 -14px; transform: scale(calc(.5 * var(--i4-tam, 1))); }",
    ".isla4 .i4-a { display: block; width: 100%; height: 100%; } .isla4 .i4-a svg { display: block; width: 100%; height: 100%; overflow: visible; transition: opacity .5s ease, transform .5s ease; }",
    ".isla4 .i4-u[data-e=\"apagado\"] svg { opacity: calc(.35 * var(--i4-halo, 1)); transform: scale(.55); }",
    ".isla4 .i4-u[data-e=\"durmiendo\"] svg, .isla4 .i4-u[data-e=\"libre\"] svg { opacity: calc(.55 * var(--i4-halo, 1)); transform: scale(.75); }",
    /* en claro (Juan, 16-dic-2026: lo que pedía era que se vieran en claro): la chispa descansa con más cuerpo y enciende su
       borde de tono hondo (.c4-bo, AlmaCuatroColores.claro: 3:1 contra lo claro), sin crecer; el oscuro queda igual. Decisión 062 */
    /* el mini universo (AlmaCuatroColores.chispa): trabajando enciende su borde de partículas; adentro de la isla, sin
       animar; en claro sus partículas van en su tono hondo (--c4-ptc), también en la tarjeta. Decisión 062 */
    ".isla4 .i4-u[data-e=\"trabajando\"] .c4-rim { opacity: 1; } .isla4 .i4-u.dentro .c4-gi, .isla4 .i4-u.dentro .c4-ti { animation: none; }",
    "@media (prefers-color-scheme: light) { .isla4 .i4-u:not(.adentro) .c4-pt, .isla4 .i4-tar .ch .c4-pt { fill: var(--c4-ptc); } .isla4 .i4-tar .ch .c4-bo { opacity: 1; } }",
    "@media (prefers-color-scheme: light) { .isla4 .i4-u .c4-bo { opacity: 1; } .isla4 .i4-u[data-e=\"apagado\"] svg { opacity: calc(.5 * var(--i4-halo, 1)); }",
    "  .isla4 .i4-u[data-e=\"durmiendo\"] svg, .isla4 .i4-u[data-e=\"libre\"] svg { opacity: 1; } }",
    ".isla4 .i4-u[data-e=\"trabajando\"] .i4-a { animation: c4-pasitos calc(1.4s * var(--c4-r, 1.6667)) linear infinite; }",
    ".isla4 .i4-u[data-e=\"trabajando\"][data-r=\"buscador\"] .i4-a { animation-name: c4-carrito; animation-duration: calc(2.6s * var(--c4-r, 1.6667)); animation-timing-function: ease-in-out; }",
    ".isla4 .i4-u[data-e=\"trabajando\"][data-r=\"navegador\"] .i4-a { animation-name: c4-picada; animation-duration: calc(1.9s * var(--c4-r, 1.6667)); animation-timing-function: ease-in-out; }",
    ".isla4 .i4-u[data-e=\"trabajando\"][data-r=\"revisor\"] .i4-a { animation-name: c4-pendulo; animation-duration: calc(1.92s * var(--c4-r, 1.6667)); }",
    ".isla4 .i4-u .aro { position: absolute; inset: -2px; border-radius: 50%; border: 1.4px solid #E9826A; opacity: 0; }",
    ".isla4 .i4-u[data-pide] .aro { animation: i4-aro calc(1.4s * var(--c4-r, 1.6667)) ease-out infinite; }",
    "@keyframes i4-aro { 0% { transform: scale(.7); opacity: .95; } 100% { transform: scale(1.45); opacity: 0; } }",
    /* la tarjeta que baja al tocar el aviso */
    /* la tarjeta es un .sa-aviso (Tema insignia, js/sa-nav.js SATinta): su superficie y su tinta van en pareja, en claro y en
       oscuro (Juan, 15-dic-2026: avisos negros con texto negro que no se leían). Ningún color de texto suelto aquí. */
    ".isla4 .i4-tar { position: fixed; width: 320px; box-sizing: border-box; border-radius: 20px; padding: 12px 14px; background: var(--sa-aviso-bg, #FCFAF8); color: var(--sa-aviso-tx, #2E2C2B);",
    "  box-shadow: 0 22px 36px -20px rgba(30,25,40,.6), 0 0 0 .5px rgba(30,25,40,.08); opacity: 0; transform: translateY(-16px) scale(.94); transform-origin: var(--pico, 50%) 0; pointer-events: none;",
    "  transition: transform calc(var(--i4-t) * 1.1) cubic-bezier(.34,1.3,.5,1), opacity calc(var(--i4-t) * .45) ease; }",
    ".isla4 .i4-tar.ve { opacity: 1; transform: none; pointer-events: auto; }",
    ".isla4 .i4-tar::before { content: \"\"; position: absolute; top: -5px; left: var(--pico, 50%); width: 12px; height: 12px; margin-left: -6px; border-radius: 2px; background: var(--i4-sis); transform: rotate(45deg); }",
    ".isla4 .i4-tar .t1 { display: flex; align-items: center; gap: 8px; font: 700 13.5px var(--i4-sis); } .isla4 .i4-tar .t1 em { color: var(--sa-aviso-suave, #5E5857); } .isla4 .i4-tar .t1 small { margin-left: auto; font: 500 11.5px var(--i4-sis); color: var(--sa-aviso-suave, #5E5857); }",
    ".isla4 .i4-tar .pide .t1 em, .isla4 .i4-tar .t1 em.pide { color: var(--sa-aviso-pide, #A8432E); } .isla4 .i4-tar .t1 em.ok { color: var(--sa-aviso-ok, #2E7A4D); }",
    ".isla4 .i4-tar .ch { width: 15px; height: 15px; } .isla4 .i4-tar .ch svg { inset: -3px; width: 21px; height: 21px; }",
    ".isla4 .i4-tar p { margin: 6px 0 0; font: 500 14px/1.3 var(--i4-sis); color: var(--sa-aviso-tx, #2E2C2B); } .isla4 .i4-tar p small { display: block; margin-top: 3px; font-size: 12.5px; color: var(--sa-aviso-suave, #5E5857); }",
    ".isla4 .i4-tar .img { display: block; width: 100%; max-height: 150px; object-fit: cover; border-radius: 12px; margin-top: 9px; background: #EEE; }",
    ".isla4 .i4-tar .ficha { display: flex; align-items: center; gap: 9px; margin-top: 9px; padding: 8px 10px; border-radius: 12px; background: #F1EDE8; font: 600 12.5px var(--i4-sis); color: #2E2D2C; text-decoration: none; }",
    ".isla4 .i4-tar .ficha small { display: block; font-weight: 500; color: var(--sa-aviso-suave, #5E5857); } .isla4 .i4-tar .ficha .fi { width: 26px; height: 32px; border-radius: 5px; background: #fff; display: grid; place-items: center; font: 700 7.5px var(--i4-sis); color: #B3553E; box-shadow: 0 0 0 .5px rgba(0,0,0,.12); }",
    ".isla4 .i4-tar .prog4 { display: flex; gap: 4px; margin-top: 10px; } .isla4 .i4-tar .prog4 i { flex: 1; height: 3.5px; border-radius: 2px; background: rgba(47,46,46,.12); overflow: hidden; }",
    ".isla4 .i4-tar .prog4 i b { display: block; height: 100%; background: var(--c); transform-origin: 0 50%; transform: scaleX(var(--p, 0)); }",
    ".isla4 .i4-tar .bts { display: flex; gap: 8px; margin-top: 11px; } .isla4 .i4-tar .bts button { flex: 1; min-height: 44px; border: 0; border-radius: 22px; background: #EFEBE6; color: #1D1C1C; font: 700 13.5px var(--i4-sis); cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform calc(var(--i4-t) * .35) var(--i4-sale); }",
    /* los botones de la tarjeta: 44 pt como pide Apple para un dedo, y se hunden un poco al tocarlos (ronda del Equipo Isla,
       24-dic-2026; lo revisa .github/isla-reglas.js, 12) */
    ".isla4 .i4-tar .bts button:active:not(:disabled) { transform: scale(.97); }",
    ".isla4 .i4-tar .bts button.si { background: #E9826A; color: #1B0F0B; } .isla4 .i4-tar .bts button:disabled { opacity: .5; }",
    ".isla4 .i4-tar .nota { margin: 8px 0 0; font: 500 12px/1.3 var(--i4-sis); color: var(--sa-aviso-pide, #A8432E); }",
    "@media (prefers-color-scheme: dark) { .isla4 .i4-tar .bts button { background: #3A3735; color: #F3EEE9; }",
    "  .isla4 .i4-tar .ficha { background: #2C2927; color: #F3EEE9; } .isla4 .i4-tar .prog4 i { background: rgba(255,255,255,.14); } }",
    /* la Isla simulada (Decisión 069): la barrita se ve siempre; su forma la mueve el morph elástico (una animación del
       navegador con los cuadros de AlmaIslaReglas.elastica), no una transición; en oscuro, un filo apenas visible para que
       la barrita negra se lea sobre un fondo oscuro. Sin Los 4 (sin4: no es el principal), solo la barrita. */
    ".isla4[data-isla=\"simulada\"] .i4-f { opacity: 1; pointer-events: auto; transition: opacity calc(var(--i4-t) * .45) ease; }",
    ".isla4[data-isla=\"simulada\"] .i4-f::after { content: \"\"; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; box-shadow: inset 0 0 0 .5px rgba(255,255,255,0); }",
    "@media (prefers-color-scheme: dark) { .isla4[data-isla=\"simulada\"] .i4-f::after { box-shadow: inset 0 0 0 .5px rgba(255,255,255,.18); } }",
    ".isla4.sin4 .i4-u { opacity: 0 !important; }",
    /* LA FILA (Decisiones 077 y 087; Juan, 17-dic-2026: «el mismo tamaño que usa Apple para sus botones… en las ventanas» y
       «se mira borrosa, están como difuminados, están como apagados»): Los 4 del tamaño AlmaIslaReglas.SEMAFORO (--i4-cara,
       12 pt: su nube de partículas mide eso), solo las 4 y sin texto, pegados a la derecha de la isla, AFUERA de lo negro y a
       su altura (z 3). Cada uno es SU DIBUJO DE SIEMPRE: el mini universo con la chispa (AlmaCuatroColores.chispa: su
       resplandor, sus partículas que giran y titilan, su núcleo y la estrella; Decisión 062). Juan, 17-dic-2026, cuando se
       cambió por un círculo sólido: «ya no son destellos ni son galaxias como lo habíamos diseñado con partículas, sino que
       ahora son círculos y no es lo que habíamos pedido… Lo que cambiamos fue únicamente funcionalidad y visibilidad y
       comportamiento». Lo borroso se arregla con nitidez y brillo, no cambiando el dibujo: sin desenfoque, filtro ni vidrio,
       a su escala entera (sin achicarse en reposo) y con opacidad 1 en todo estado, también en reposo y apagados (Juan,
       17-dic-2026, ya con el vestido galaxia: «aparecen como difuminados o como dos colores, como apagados, me parece
       extraño, no debería ser así»). Por eso en la fila van siempre en su neón: nada de su tono hondo (.c4-bo, --c4-ptc), que
       sobre el cielo de noche del inicio los partía en dos colores apagados (el tema del aparato no dice qué hay detrás: lo
       mide fondoFila con SATinta; sobre lo claro de verdad, solo sus partículas van en su tono hondo), y su borde de partículas (.c4-rim) solo
       trabajando, como en el resto de Los 4 (Decisión 062). Lo revisa .github/los4-fila.js.
       El estado se lee en el dibujo: trabajando se mueve a su manera (las animaciones c4-* de la barra, a la mitad: su caja
       mide el doble y se escala a .5) y enciende su borde de partículas; sin círculos (Decisión 200). Lo que te toca lo dicen
       la palabra y el número de la isla (Decisión 198). Lo negro (la isla plegada, del alto de la barra de estado) es sólido.
       Decisión 087 (docs/decisiones/087-los-4-del-tamano-de-los-semaforos.md) */
    ".isla4.fila .i4-f { opacity: 1; pointer-events: auto; background: #000; }",
    ".isla4.fila .i4-u { width: var(--i4-cara); height: var(--i4-cara); margin: calc(var(--i4-cara) / -2) 0 0 calc(var(--i4-cara) / -2); z-index: 3; filter: none; }",
    ".isla4.fila .i4-u:not(.dentro) { opacity: 1; }",
    /* el mini universo ocupa UNI.R de UNI.lado de su dibujo (el resto es su resplandor): la caja crece --i4-uni para que su
       nube mida la cara, y el doble para la mitad del movimiento */
    ".isla4.fila .i4-k { --i4-caja: calc(var(--i4-cara) * var(--i4-uni, 2.095) * 2); width: var(--i4-caja); height: var(--i4-caja); margin: calc(var(--i4-caja) / -2) 0 0 calc(var(--i4-caja) / -2); transform: scale(.5); }",
    ".isla4.fila .i4-a { opacity: 1; filter: none; } .isla4.fila .i4-u svg, .isla4.fila .i4-u[data-e] svg { transform: none; opacity: 1; filter: none; }",
    ".isla4.fila .i4-u .c4-bo, .isla4.fila .i4-u:not([data-e=\"trabajando\"]) .c4-rim { opacity: 0; }",
    /* sobre un fondo claro DE VERDAD (lo mide SATinta, no el tema del aparato: de noche el cielo del inicio es oscuro también
       en claro), sus partículas van en su tono hondo para leerse definidas; el núcleo y la estrella, siempre en su neón */
    ".isla4.fila[data-fondo=\"claro\"] .i4-u .c4-pt { fill: var(--c4-ptc); }",
    /* en la fila, sin círculos alrededor (Juan, 24-dic-2026: «tienen a algunos circulados pero no tiene ningún sentido»).
       Decisión 200 (docs/decisiones/200-los-4-sin-circulos-y-a-su-progreso.md) */
    ".isla4.fila .i4-u .aro { display: none; }",
    /* lo que se toca no se achica: la zona del toque (AlmaIslaReglas.fila().toque), de 44 pt o más de alto */
    ".isla4 .i4-toque { position: fixed; display: none; z-index: 5; background: transparent; cursor: pointer; -webkit-tap-highlight-color: transparent; }",
    ".isla4.fila:not(.avisa) .i4-toque { display: block; }",
    /* y el aviso también: la forma sigue de su alto, el dedo tiene 44 pt (AlmaIslaReglas.toqueAviso; ronda del 28-dic-2026) */
    ".isla4 .i4-dedo { position: fixed; display: none; z-index: 3; background: transparent; cursor: pointer; -webkit-tap-highlight-color: transparent; }",
    ".isla4.avisa .i4-dedo { display: block; } .isla4.cede .i4-dedo { pointer-events: none; }",
    /* EL NÚMERO junto a Los 4 (Decisión 198): lo que pide algo y sigue sin resolverse; se va con el texto y con «nada» */
    ".isla4 .i4-num { position: fixed; z-index: 6; display: grid; place-items: center; cursor: pointer; opacity: 1; transition: opacity calc(var(--i4-t) * .5) ease; -webkit-tap-highlight-color: transparent; }",
    ".isla4 .i4-num[hidden] { display: none; } .isla4[data-ve=\"texto\"] .i4-num { opacity: 0; pointer-events: none; transition: none; } .isla4 .i4-num:focus-visible { outline: 2px solid #E9826A; border-radius: 12px; }",
    ".isla4 .i4-num b { position: absolute; box-sizing: border-box; border-radius: 9px; background: #E9826A; color: #1B0F0B; font: 700 11px/16px var(--i4-sis); text-align: center; padding: 0 3px; }",
    ".isla4 .i4-tar .t1 .de { margin-left: auto; font: 500 11.5px var(--i4-sis); color: var(--sa-aviso-suave, #5E5857); } .isla4 .i4-tar .t1 .de + small { margin-left: 8px; }",
    /* O LOS 4 O EL TEXTO (Decisión 142, docs/decisiones/142-o-los-4-o-el-texto.md): data-ve lo pone verQue con
       AlmaIslaReglas.queSeVe. Con un aviso, Los 4 se van al instante (sin su escalón: antes el último seguía a la vista
       cuando ya salía la línea); el texto y la roca solo se ven con «texto». Tapada por una pantalla de la app, nada. */
    /* opacity va con !important porque «.isla4.fila .i4-u:not(.dentro)» la pone en 1 con más peso; lo demás gana solo. La roca
       y el pulso de Alma escuchando (.i4-ln.oye) no son texto: no los esconde (Decisión 059) */
    ".isla4[data-ve=\"texto\"] .i4-u, .isla4[data-ve=\"nada\"] .i4-u { opacity: 0 !important; transition-delay: 0s; transition-duration: calc(var(--i4-t) * .3); }",
    /* «barra» (Decisión 231): el saludo o un aviso están en el lugar de Los 4 en la barra de arriba: ceden, y la isla sigue */
    ".isla4[data-ve=\"barra\"] .i4-u, .isla4[data-ve=\"barra\"] .i4-num { opacity: 0 !important; transition-delay: 0s; } .isla4.cede .i4-toque, .isla4.cede .i4-num { pointer-events: none; }",
    ".isla4:not([data-ve=\"texto\"]) .i4-ln:not(.oye), .isla4:not([data-ve=\"texto\"]) .i4-adj { opacity: 0; transition-delay: 0s; }",
    ".isla4 { opacity: 1; transition: opacity calc(var(--i4-t) * .3) ease; } .isla4[data-ve=\"nada\"] { opacity: 0; pointer-events: none; } .isla4[data-ve=\"nada\"] * { pointer-events: none !important; }",
    "@media (prefers-reduced-motion: reduce) { .isla4 { transition: none !important; } }",
    /* LA ISLA CON SEÑAL Y BATERÍA (Decisión 157, docs/decisiones/157-isla-con-bateria-y-senal.md; Juan eligió «A · Isla
       ancha: todo adentro, en blanco»): en el inicio del iPhone la isla se ensancha (AlmaIslaReglas.aparatoAncho) y adentro
       de lo negro van la señal (3 barritas) y la pila con su número, en blanco, sin la hora. Es una capa sin vidrio, sin
       toques (pasan a la isla) y sin bucles: al cambiar de nivel, una transición corta con el reloj de Alma (var(--i4-t)). El número va en blanco sobre lo
       negro y en negro sobre el relleno (dos capas, la negra recortada al ancho del relleno): se lee siempre. */
    ".isla4 .i4-ap { position: fixed; z-index: 3; display: none; pointer-events: none; color: #fff; opacity: 0; transition: opacity calc(var(--i4-t) * .3) ease; }",
    ".isla4.aparato .i4-ap { display: block; } .isla4.aparato.ve-ap .i4-ap { opacity: 1; transition: opacity calc(var(--i4-t) * .3) ease calc(var(--i4-t) * .5); }",
    ".isla4[data-ve=\"texto\"] .i4-ap, .isla4[data-ve=\"nada\"] .i4-ap, .isla4.avisa .i4-ap, .isla4.crece .i4-ap { opacity: 0 !important; transition: none; }",
    ".isla4.aparato .i4-f { opacity: 1; pointer-events: auto; }",
    ".isla4 .i4-ap .lz { position: absolute; top: 0; bottom: 0; box-sizing: border-box; display: flex; align-items: center; gap: 6px; }",
    ".isla4 .i4-senal { display: flex; align-items: flex-end; gap: 2px; width: 15px; height: 11px; position: relative; }",
    ".isla4 .i4-senal i { display: block; width: 3.5px; border-radius: 1px; background: #fff; transition: opacity calc(var(--i4-t) * .3) ease; }",
    ".isla4 .i4-senal i:nth-child(1) { height: 4px; } .isla4 .i4-senal i:nth-child(2) { height: 7.5px; } .isla4 .i4-senal i:nth-child(3) { height: 11px; }",
    ".isla4 .i4-senal i.off { opacity: .4; }",
    ".isla4 .i4-senal b { display: none; position: absolute; left: -1px; top: 4.5px; width: 17px; height: 1.6px; border-radius: 1px; background: #fff; transform: rotate(-35deg); }",
    ".isla4 .i4-senal[data-n=\"0\"] b { display: block; }",
    ".isla4 .i4-bat { display: flex; align-items: center; gap: 2px; font: 600 9px/1 var(--i4-sis); font-variant-numeric: tabular-nums; letter-spacing: -.02em; }",
    ".isla4 .i4-bat .cu { position: relative; display: block; width: 25px; height: 12px; box-sizing: border-box; border-radius: 3.5px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.55); overflow: hidden; }",
    ".isla4 .i4-bat .re { position: absolute; left: 1.5px; top: 1.5px; bottom: 1.5px; width: calc((100% - 3px) * var(--b, 1)); border-radius: 2px; background: var(--bc, #fff); overflow: hidden; transition: width calc(var(--i4-t) * .45) ease, background-color calc(var(--i4-t) * .45) ease; }",
    ".isla4 .i4-bat .n { position: absolute; left: 0; top: 0; width: 25px; height: 12px; display: flex; align-items: center; justify-content: center; gap: .5px; box-sizing: border-box; padding-top: 1.5px; line-height: 1; color: #fff; }",
    ".isla4 .i4-bat .n svg { width: 4.5px; height: 7px; flex: none; }",
    ".isla4 .i4-bat .re .n { left: -1.5px; top: -1.5px; color: #000; }",
    ".isla4 .i4-bat .pu { display: block; width: 1.5px; height: 4px; border-radius: 0 1px 1px 0; background: rgba(255,255,255,.55); }",
    "@media (prefers-reduced-motion: reduce) { .isla4 .i4-ap, .isla4 .i4-senal i, .isla4 .i4-bat .re { transition: none !important; } }",
    /* LA LÍNEA DEL TRÁMITE (AlmaIslaReglas.lineaTramite; Juan, 29-dic-2026: «B · Línea de pasos»): puntos sobre lo negro, sin
       letras y sin bucles. Es un botón de 44 pt: abre su tarjeta. Se va con un aviso, tapada o con la isla grande. Decisión 124 */
    ".isla4 .i4-pasos { position: fixed; z-index: 5; display: none; margin: 0; padding: 0; border: 0; background: transparent; cursor: pointer; -webkit-tap-highlight-color: transparent; }",
    ".isla4.linea .i4-f { opacity: 1; pointer-events: auto; } .isla4.linea:not(.avisa):not(.crece) .i4-pasos { display: block; animation: i4-pasos calc(var(--i4-t) * .8) ease both; } @keyframes i4-pasos { from { opacity: 0; } }",
    ".isla4[data-ve=\"texto\"] .i4-pasos, .isla4[data-ve=\"nada\"] .i4-pasos { display: none !important; } .isla4 .i4-pasos:focus-visible { outline: 2px solid #E9826A; border-radius: 14px; }",
    ".isla4 .i4-pasos i { position: absolute; box-sizing: border-box; border-radius: 50%; background: #fff; } .isla4 .i4-pasos i[data-e=\"4\"] { background: none; border: 1.2px solid rgba(255,255,255,.62); }",
    ".isla4 .i4-pasos i[data-e=\"w\"] { background: var(--c); } .isla4 .i4-pasos i[data-e=\"t\"] { background: #B7A3F0; } .isla4 .i4-pasos i[data-e=\"a\"] { background: #FF6B5C; box-shadow: 0 0 0 1px #000, 0 0 0 2px #FF6B5C; }",
    "@media (prefers-reduced-motion: reduce) { .isla4 .i4-pasos { animation: none !important; } }",
    "@media (prefers-reduced-motion: reduce) { .isla4 .i4-f, .isla4 .i4-u, .isla4 .i4-tar, .isla4 .i4-tar .bts button, .isla4 .i4-ln, .isla4 .i4-adj, .isla4 .i4-roca { transition: none !important; } .isla4 .i4-a, .isla4 .aro, .isla4 .pt.vivo, .isla4 .i4-oye { animation: none !important; } }"
  ].join("\n");

  function armar() {
    if (S.el) return S.el;
    var st = d.createElement("style"); st.id = "isla4-css"; st.textContent = CSS; d.head.appendChild(st);
    var e = d.createElement("div"); e.className = "isla4"; e.hidden = true;
    /* al paso de Alma la isla ondula como agua y su tarjeta se hunde como algo blando (data-al-paso; lo hace js/alma-fisica.js).
       Decisión 132 (docs/decisiones/132-alma-y-su-entorno.md) */
    e.innerHTML = '<div class="i4-f" role="button" tabindex="-1" data-al-paso="agua"><div class="i4-ln"></div><div class="i4-adj"></div><div class="i4-mini"></div></div>' +
      ROLES.map(function (r) { return '<div class="i4-u dentro" data-r="' + r + '" data-e="apagado" style="--c:' + col(r) + '"><div class="i4-k"><span class="i4-a">' + chispa(r) + '</span><span class="aro"></span></div></div>'; }).join("") +
      '<div class="i4-ap" role="img"></div>' +
      '<div class="i4-toque" role="button" aria-label="Los 4 Fantásticos"></div><div class="i4-dedo" aria-hidden="true"></div><button type="button" class="i4-pasos"></button><div class="i4-num" role="button" tabindex="0" hidden><b></b></div><div class="i4-tar sa-aviso" role="dialog" aria-modal="false" data-al-paso="blando"></div><div class="i4-vivo" aria-live="polite" style="position:fixed;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"></div>';
    e.querySelector(".i4-mini").innerHTML = ROLES.map(function (r) { return '<i style="--c:' + col(r) + '"></i>'; }).join("");
    try { e.style.setProperty("--i4-tam", String(REG.LOS4.tamano)); e.style.setProperty("--i4-halo", String(REG.LOS4.halo)); } catch (x) {}   // Decisión 062 (16-dic-2026)
    d.body.appendChild(e); S.el = e;
    /* la Espera viva (AlmaIslaReglas.esperaViva): mueve la chispa (.i4-a, adentro de .i4-k, que la escala a la mitad de su
       tamaño: unidad); de uno a otro, la fila de su casa (siempre los 4 juntos: charlan los vecinos de la fila, también en
       el iPad; adentro de la isla grande, cada oreja_paso). Decisión 062 */
    try {
      S.esp = REG.esperaViva(ROLES.map(function (r) { return e.querySelector('.i4-u[data-r="' + r + '"] .i4-a'); }), {
        ms: ms, unidad: 1 / (0.5 * REG.LOS4.tamano),
        paso: function () { return S.ap && S.ap.tipo === "ipad" && S.rep.estado !== "adentro" ? REG.LOS4.ipad_paso : REG.LOS4.oreja_paso; }
      });
    } catch (x) { S.esp = null; }
    verQue();   // o Los 4 o el texto (Decisión 142)
    nativa({ accion: "isla", tapada: "?" });   // la página cargó: la app vuelve a decir si una pantalla suya la tapa (Decisión 142)
    pedirAparato();   // y manda su batería y su señal (Decisión 157)
    var f = e.querySelector(".i4-f");
    f.addEventListener("click", function (ev) { ev.stopPropagation(); tocar(); });
    f.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); tocar(); } });
    e.querySelector(".i4-toque").addEventListener("click", function (ev) { ev.stopPropagation(); tocar(); });
    var dd = e.querySelector(".i4-dedo"); dd.addEventListener("click", function (ev) { ev.stopPropagation(); tocar(); });   // el mismo toque que la forma (.i4-f), con 44 pt
    var ps = e.querySelector(".i4-pasos"); ps.addEventListener("click", function (ev) { ev.stopPropagation(); if (S.abierta) cerrarTarjeta(); else if (S.linea) abrirOtra(S.linea.aviso); });   // su nombre, en qué paso va y «Abrir»
    var nu = e.querySelector(".i4-num"), nuevo = function (ev) { ev.preventDefault(); ev.stopPropagation(); if (S.abierta) cerrarTarjeta(); else abrirPend(0); };
    nu.addEventListener("click", nuevo); nu.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") nuevo(ev); });
    e.querySelector(".i4-tar").addEventListener("click", function (ev) { ev.stopPropagation(); boton(ev.target.closest ? ev.target.closest("[data-b]") : null); });
    d.addEventListener("click", function (ev) { if (S.abierta && !e.querySelector(".i4-tar").contains(ev.target) && !f.contains(ev.target) && !e.querySelector(".i4-toque").contains(ev.target) && !dd.contains(ev.target) && !nu.contains(ev.target) && !ps.contains(ev.target)) cerrarTarjeta(); }, true);
    /* al irse: la hora a la vista y nada tapado (si la página vuelve del caché, empieza destapada y a la vista: verQue) */
    w.addEventListener("pagehide", function () { S.tapada = false; verQue(); horaSoltar(); });
    /* El inicio vivo de alma-app (#434, InicioVivoReglas): al dejarlo estacionado detrás de otra página manda «alma:estacionado»
       (queda tapado) y al destaparlo «alma:volver-inicio» (sin pageshow): la isla vuelve y la hora se manda otra vez. Decisión 142;
       el inicio vivo: Decisión 138 (docs/decisiones/138-el-inicio-queda-vivo.md) */
    w.addEventListener("alma:estacionado", function () { AlmaIsla.tapada(true); });
    w.addEventListener("alma:volver-inicio", function () { AlmaIsla.tapada(false); horaPoner(true); });
    w.addEventListener("alma:volver-inicio", pedirAparato);   // la batería y la señal de ahora (Decisión 157)
    /* lo que el usuario toca: su lado cuenta un rato (cerca_ms) para elegir dónde esperan afuera (se decide en pintar) */
    try { d.addEventListener("pointerdown", function (ev) { S.toque = { x: ev.clientX, y: ev.clientY, t: w.performance ? performance.now() : Date.now() }; }, { capture: true, passive: true }); } catch (x) {}
    /* la guardia también al volver a la pantalla; y la casa (el inicio) se vuelve a medir al girar o cambiar de tamaño */
    /* al volver, la hora se manda otra vez (pagehide la dejó a la vista y nadie la repetía: quedaba encima de Los 4;
       Decisión 142) */
    d.addEventListener("visibilitychange", function () { if (!d.hidden) { horaPoner(true); vuelve(); pedirAparato(); } });   // en el fondo iOS no avisa la batería
    w.addEventListener("pageshow", function (ev) { if (ev && ev.persisted) { nativa({ accion: "isla", tapada: "?" }); pedirAparato(); } horaPoner(true); vuelve(); });   // del caché: la app vuelve a decir si la tapa
    w.addEventListener("resize", function () { if (S.casa) { var era = S.clave; aparato(); if (S.clave !== era && simulada() && !S.v) pintar(null); } });
    return e;
  }
  function $q(s) { return S.el ? S.el.querySelector(s) : null; }
  function $all(s) { return S.el ? Array.prototype.slice.call(S.el.querySelectorAll(s)) : []; }

  /* ── Dónde vive (se mide cada vez: girar el aparato la cambia) ── */
  var sonda = null;
  function enApp() { return !!(w.webkit && webkit.messageHandlers && webkit.messageHandlers.alma); }
  function suelta() { try { return !!(w.navigator.standalone || (w.matchMedia && w.matchMedia("(display-mode: standalone)").matches)); } catch (e) { return false; } }
  function simulada() { return !!(S.ap && S.ap.es === "simulada"); }
  function medirAparato() {
    try {
      if (!sonda) { sonda = d.createElement("div"); sonda.className = "isla4-sonda"; d.body.appendChild(sonda); armar(); }
      var a = sonda.getBoundingClientRect().height, sc = w.screen || {};
      /* Decisión 069: la isla de verdad, la simulada de la franja (iPad) o, en la página dueña de arriba (el inicio: casa),
         la simulada libre (iPhone con muesca, acostado, iPad sin barra, la computadora en la app) */
      return REG.isla({ ancho: w.innerWidth, alto: w.innerHeight, arriba: a, pantalla: { ancho: sc.width, alto: sc.height }, app: enApp(), standalone: suelta(), casa: S.casa });
    } catch (e) { return null; }
  }
  /* La isla virtual (Decisión 060) solo mientras dura un aviso que la pidió (virtual: true; el destello que Los 4 archivan
     en el navegador del iPad o la computadora): REG.dondeViven dice si aquí va. */
  function virtualAp() {
    var barra = 0;
    try { var b = d.getElementById("ini-arriba"), rb = b && b.getBoundingClientRect(); if (rb && rb.height > 0 && rb.bottom < w.innerHeight / 3) barra = rb.bottom; } catch (e) {}   // debajo de la barra de arriba del inicio, nunca encima de la hora
    try { var dv = REG.dondeViven({ ancho: w.innerWidth, alto: w.innerHeight, arriba: sonda ? sonda.getBoundingClientRect().height : 0, barra: barra, app: enApp() }); if (dv.modo === "virtual") { dv.ap.es = "simulada"; return dv.ap; } return null; } catch (e) { return null; }
  }
  function aparato() {
    var ap = medirAparato(); if (!ap && S.virt) ap = virtualAp();
    var clave = ap ? ap.tipo + (ap.es || "") + (ap.libre ? "l" : "") + ap.ancho + "x" + ap.arriba : "";
    if (clave !== S.clave) { S.clave = clave; S.ap = ap; S.fo = null; if (S.el) colocar(true); }
    return S.ap;
  }

  /* La forma de reposo: la fila de Los 4 (Decisión 077) o la de siempre (formaReposo). Una sola puerta para todos. */
  /* con Alma escuchando en la isla (no es texto: Los 4 siguen a la vista), la fila se corre a la derecha de su forma
     (AlmaIslaReglas.filaJunto, Decisión 142) */
  /* la isla ancha con señal y batería (Decisión 157): solo en el inicio, sin la isla grande de «adentro» (sin la fila) */
  function anchaAhora() { return S.casa && S.ap && (S.fila || S.rep.estado !== "adentro") ? REG.aparatoAncho(S.ap, S.dat, { casa: S.casa, fila: !!S.fila, numero: S.pend.length > 0 }) : null; }
  /* la línea del trámite en reposo (Decisión 124): solo en el inicio, con la fila de Los 4 y sin un aviso */
  function lineaAhora() { return S.linea && S.casa && S.fila && S.ap && !S.virt && !S.actual ? REG.lineaTramite(S.ap, S.linea.pasos) : null; }
  function lineaPintar() {
    var e = S.el, b = $q(".i4-pasos"); if (!e || !b) return;
    var li = lineaAhora(); e.classList.toggle("linea", !!li); if (!li) return;
    var t = li.toque; b.style.left = t.x.toFixed(1) + "px"; b.style.top = t.y.toFixed(1) + "px"; b.style.width = t.w.toFixed(1) + "px"; b.style.height = li.toque.h.toFixed(1) + "px";
    var h = li.puntos.map(function (p) { return '<i data-e="' + p.e + '" style="left:' + (p.x - p.d / 2 - t.x).toFixed(1) + "px;top:" + (p.y - p.d / 2 - t.y).toFixed(1) + "px;width:" + p.d + "px;height:" + p.d + "px" + (p.e === "w" ? ";--c:" + col(p.r) : "") + '"></i>'; }).join("");
    if (b._clave !== h) { b._clave = h; b.innerHTML = h; }
    b.setAttribute("aria-label", S.linea.quien + ". " + S.linea.texto + ". Toca para verlo");
  }
  function filaAhora() {
    if (!S.fila || !S.ap) return null;
    if (S.actual && S.fo && S.el && S.el.getAttribute("data-ve") === "los4") return REG.filaJunto(S.ap, S.fo);
    var an = S.actual ? null : anchaAhora() || lineaAhora();   // sin aviso: Los 4 a la derecha de la isla ancha (si no caben, la pila pasó a la izquierda)
    return an ? REG.filaJunto(S.ap, an.forma) : REG.fila(S.ap);
  }
  function reposoForma() { var an = anchaAhora() || lineaAhora(); if (an) return an.forma; var f = filaAhora(); return f ? f.forma : REG.formaReposo(S.rep.estado, S.ap); }
  /* La señal y la pila, dentro de la isla ancha (Decisión 157). Se pinta al sentarse (sin relojes) y cuando la app manda
     datos nuevos (AlmaIsla.aparato). */
  var RAYO = '<svg viewBox="0 0 6 9" aria-hidden="true"><path d="M3.6 0 0 5h2.4L2 9l4-5.2H3.5z" fill="currentColor"/></svg>';   // cargando: adentro de la pila, junto al número
  function aparatoPintar() {
    var e = S.el, el = $q(".i4-ap"); if (!e || !el) return null;
    var an = anchaAhora(), ve = !!an && REG.aparatoSeVe({ ve: e.getAttribute("data-ve"), aviso: !!S.actual, tapada: S.tapada, grande: e.classList.contains("crece") });
    S.juntas = an ? an.juntas : null;
    e.classList.toggle("aparato", !!an && !S.actual);
    e.classList.toggle("ve-ap", ve);
    if (ve) el.removeAttribute("aria-hidden"); else el.setAttribute("aria-hidden", "true");   // lo que no se ve, VoiceOver no lo lee
    if (!an) { el.removeAttribute("aria-label"); el._clave = ""; return null; }
    var D = REG.aparatoDatos(S.dat), fo = an.forma, P = REG.PEGADO, A = REG.APARATO;
    var clave = [D.bateria, D.cargando, D.senal, an.juntas, fo.x, fo.y, fo.w, fo.h].join("|");
    if (el._clave === clave) return an;
    el._clave = clave;
    el.style.left = fo.x.toFixed(1) + "px"; el.style.top = fo.y.toFixed(1) + "px"; el.style.width = fo.w.toFixed(1) + "px"; el.style.height = fo.h.toFixed(1) + "px";
    var bc = REG.bateriaColor(D), rayo = D.cargando ? RAYO : "";
    var senal = '<span class="i4-senal" data-n="' + D.senal + '">' + [1, 2, 3].map(function (k) { return '<i class="' + (k <= D.senal ? "" : "off") + '"></i>'; }).join("") + "<b></b></span>";
    var bat = '<span class="i4-bat"' + (D.cargando ? " data-carga" : "") + '><span class="cu" style="--b:' + (D.bateria / 100).toFixed(2) + ";--bc:" + bc + '"><span class="n">' + rayo + D.bateria +
      '</span><span class="re"><span class="n">' + rayo + D.bateria + '</span></span></span><span class="pu"></span></span>';
    /* la señal pegada a la orilla izquierda y la pila a la derecha, con el mismo aire (A.aire): nada se corre al cambiar */
    var iz = an.izq - P, de = an.der - P, izq = "left:0;width:" + iz + "px;padding-left:" + A.aire + "px;justify-content:flex-start";
    el.innerHTML = an.juntas ? '<span class="lz" style="' + izq + '">' + senal + bat + "</span>"
      : '<span class="lz" style="' + izq + '">' + senal + '</span><span class="lz" style="right:0;width:' + de + "px;padding-right:" + A.aire + 'px;justify-content:flex-end">' + bat + "</span>";
    el.setAttribute("aria-label", REG.aparatoDice(D));
    return an;
  }
  /* ── La forma: todo sale de REG.forma ── */
  function ponerForma(fo) {
    var f = $q(".i4-f"); if (!f || !fo) return;
    var de = S.fo;
    if (S.anim && de) { try { var b = f.getBoundingClientRect(), rr = parseFloat(getComputedStyle(f).borderTopLeftRadius) || de.r; de = { x: b.left, y: b.top, w: b.width, h: b.height, r: rr }; } catch (e) {} }   // a medio morph: sale de donde va
    f.style.left = fo.x.toFixed(1) + "px"; f.style.top = fo.y.toFixed(1) + "px";
    f.style.width = fo.w.toFixed(1) + "px"; f.style.height = fo.h.toFixed(1) + "px"; f.style.borderRadius = fo.r.toFixed(1) + "px";
    S.fo = { x: fo.x, y: fo.y, w: fo.w, h: fo.h, r: fo.r };
    var dd = $q(".i4-dedo"), p = REG.toqueAviso(fo);   // la zona del toque del aviso: la forma a lo ancho, 44 pt de alto
    if (dd && p) { dd.style.left = p.toque.x.toFixed(1) + "px"; dd.style.top = p.toque.y.toFixed(1) + "px"; dd.style.width = p.toque.w.toFixed(1) + "px"; dd.style.height = p.toque.h.toFixed(1) + "px"; }
    if (simulada() && S.el && !S.el.hidden) morph(f, de || { x: fo.x + fo.w / 2 - fo.h / 2, y: fo.y, w: fo.h, h: fo.h, r: fo.h / 2 }, fo);   // la primera vez nace de un punto
  }
  /* El morph elástico de la Isla simulada (Decisión 069): de la forma que se ve a la nueva, con los cuadros de
     AlmaIslaReglas.elastica en UNA animación del navegador (sin bucles propios); el tiempo, por el reloj de la roca (ms). Al
     terminar (o si se corta) la guardia mira que todo haya vuelto a su lugar. */
  function morph(f, de, a) {
    if (S.anim) { var vieja = S.anim; S.anim = null; try { vieja.cancel(); } catch (e) {} }
    if (Math.abs(de.x - a.x) < 0.5 && Math.abs(de.y - a.y) < 0.5 && Math.abs(de.w - a.w) < 0.5 && Math.abs(de.h - a.h) < 0.5) return;
    var m = REG.elastica(de, a, { suave: quieto() }); if (!f.animate || !m.cuadros.length) return;
    var cs = m.cuadros.map(function (c) { return { offset: c.offset, left: c.x.toFixed(1) + "px", top: c.y.toFixed(1) + "px", width: c.w.toFixed(1) + "px", height: c.h.toFixed(1) + "px", borderRadius: c.r.toFixed(1) + "px" }; });
    var an; try { an = f.animate(cs, { duration: ms(m.ms), easing: "linear" }); } catch (e) { return; }
    S.anim = an; an.onfinish = an.oncancel = function () { if (S.anim === an) S.anim = null; };
    guardia(ms(m.ms + REG.ELASTICA.guardia_ms));
  }
  /* El pulso de luz de un aviso (AlmaIslaReglas.brilloAviso: sube y baja una vez, nunca un destello) con el color de quien
     avisa, y el golpe háptico de la app. Solo en la simulada: en la de verdad manda iOS. */
  function rgba(c, a) {
    var h = String(c || "#E9826A").replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&");
    var n = parseInt(h, 16); if (!isFinite(n)) n = 0xE9826A;
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a.toFixed(3) + ")";
  }
  function pulso(a, que) {
    if (!simulada()) return;
    nativa({ accion: "isla", golpe: que });
    if (que !== "aviso") return;
    var f = $q(".i4-f"), p = REG.brilloAviso({ suave: quieto() }), B = REG.ELASTICA.brillo; if (!f || !f.animate || !p) return;
    var c = a && a.de === "cuatro" ? col(a.rol) : (a && a.color) || "#E9826A";
    try { f.animate(p.cuadros.map(function (k) { return { offset: k.offset, boxShadow: "0 0 " + (B.radio * k.fuerza / B.fuerza).toFixed(1) + "px " + (B.radio * 0.15 * k.fuerza / B.fuerza).toFixed(1) + "px " + rgba(c, k.fuerza) }; }), { duration: ms(p.ms), easing: "linear" }); } catch (e) {}
  }
  /* LA GUARDIA (como menuVuelve, #1760): la Isla simulada nunca se queda deformada. Después de cada morph, al volver a la
     pantalla y mientras dura un aviso que se recoge solo, mira: un aviso que se quedó pegado (su recogida se perdió) se
     recoge; sin aviso, la forma tiene que ser la barrita y, si no lo es, vuelve. */
  function guardia(t) { clearTimeout(S.gt); S.gt = setTimeout(vuelve, Math.max(0, t)); }
  function vuelve() {
    var e = S.el; if (!e || !S.ap || e.hidden || !simulada()) return;
    if (S.actual && !S.actual.fijo && !S.abierta) {
      if (S.desde && Date.now() - S.desde > ms(3200 + REG.ELASTICA.ms)) { S.desde = 0; recoger(S.actual, true); }
      guardia(ms(1000)); return;
    }
    if (S.actual || S.abierta || S.anim) return;
    var f = $q(".i4-f"), fo = reposoForma(), b = f ? f.getBoundingClientRect() : null;
    if (!b) return;
    if (Math.abs(b.width - fo.w) > 1 || Math.abs(b.height - fo.h) > 1 || Math.abs(b.left - fo.x) > 1 || Math.abs(b.top - fo.y) > 1 || e.classList.contains("avisa")) {
      e.classList.remove("avisa", "lleno"); ponerForma(reposoForma()); verQue();
      sentar(false, false); despues(siguiente, ms(300));   // Los 4 a su casa y la fila sigue (lo que se cortó)
    }
  }
  /* Lo que la isla dice de sí a la página: cuál es (data-isla) y, si es la simulada libre, la banda de arriba que ocupa
     (html.isla-libre y --isla-banda: el inicio baja su barra de arriba para no taparla). */
  function marcar() {
    var e = S.el, ap = S.ap, ve = !!(e && !e.hidden && ap), fi = ve && !S.virt ? filaAhora() : null, libre = ve && (!!ap.libre || !!fi) && !S.virt, h = d.documentElement;
    if (e && ap) { e.setAttribute("data-ap", ap.tipo); e.setAttribute("data-isla", ap.es || "verdad"); }
    h.classList.toggle("isla-libre", libre);
    /* con la fila (Decisión 077) la barra de arriba baja lo que ella ocupa: Los 4 nunca quedan debajo ni encima de la barra */
    if (libre) h.style.setProperty("--isla-banda", (fi ? REG.bandaFila(ap) : REG.banda(ap)).toFixed(1) + "px"); else h.style.removeProperty("--isla-banda");
    h.classList.toggle("isla-fila", !!fi);
    acomodar();
  }
  /* LA BARRA DE ARRIBA DEL INICIO: dónde va la fecha (y la hora de Guatemala, el clima y la cocción). La cuenta es
     AlmaIslaReglas.arriba, la misma que sabe dónde van Los 4 (hueco); aquí solo se mide cada pieza y se le pone su lugar
     (--lx, --ly, y data-fuera si no va). html.arriba-lugar: esta cuenta manda; html.hora-nativa: nuestra hora se quita
     porque el aparato ya enseña la suya. Sin isla (una pestaña del navegador), nada de esto: la barra de siempre.
     Decisión 231 (docs/decisiones/231-la-fecha-y-los-4-en-la-barra.md) */
  var ojos = null;
  function mirarArriba(th) {   // cambia lo que mide una pieza (el clima llega, la cocción empieza, las letras cargan): se acomoda otra vez
    if (!ojos) {
      ojos = { th: null, vistas: [] };
      try { ojos.ro = new ResizeObserver(acomodar); } catch (e) {}
      try { ojos.mo = new MutationObserver(function () { ojos.vistas = []; acomodar(); }); } catch (e) {}
      /* el saludo (#hola.on), un aviso en la barra (html.sad-en-hora), el chat con Alma (html.cvt-on) o la barra abierta (html.arriba-crece) */
      try {
        var cual = "", cambio = new MutationObserver(function () { var c = [enBarra(), d.documentElement.classList.contains("arriba-crece")].join(); if (c === cual) return; cual = c; verQue(); acomodar(); });
        cambio.observe(d.documentElement, { attributes: true, attributeFilter: ["class", "data-arriba"] });
        if (d.getElementById("hola")) cambio.observe(d.getElementById("hola"), { attributes: true, attributeFilter: ["class"] });
      } catch (e) {}
      w.addEventListener("resize", acomodar);
    }
    if (ojos.th !== th) { ojos.th = th; if (ojos.ro) ojos.ro.observe(th); if (ojos.mo) ojos.mo.observe(th, { childList: true }); }
    var fila = th.querySelector(".th"); if (fila && ojos.fila !== fila) { ojos.fila = fila; if (ojos.mo) ojos.mo.observe(fila, { childList: true }); }
    piezas(th).forEach(function (p) { if (ojos.vistas.indexOf(p) < 0) { ojos.vistas.push(p); if (ojos.ro) ojos.ro.observe(p); } });
  }
  function piezas(th) { return Array.prototype.slice.call(th.querySelectorAll(".th-p")); }
  /* cvt-on: el chat con Alma (de voz o escrito) llena la pantalla y su barra («Te escucho», agrandar, colgar) está en ese mismo lugar: Los 4 le ceden */
  function enBarra() { var o = d.getElementById("hola"), c = d.documentElement.classList; return c.contains("sad-en-hora") || c.contains("cvt-on") || !!(o && o.classList.contains("on")); }
  function acomodar() {
    var th = d.getElementById("tb-hora"), h = d.documentElement; if (!S.casa || !th || !th.querySelectorAll) return;
    var ap = S.virt ? null : S.ap, sc = w.screen || {}, clase = h.classList;
    clase.toggle("arriba-lugar", !!ap);
    clase.toggle("hora-nativa", !!ap && REG.relojNativo({ ancho: w.innerWidth, alto: w.innerHeight, pantalla: { ancho: sc.width, alto: sc.height }, app: enApp(), desdeInicio: w.navigator.standalone === true }));
    mirarArriba(th);
    if (!ap || !th.querySelector(".th")) return;
    var k = parseFloat(w.getComputedStyle(h).getPropertyValue("--ini-k")) || 1, izq = th.offsetLeft, ancho = th.offsetWidth, fi = S.tapada ? null : filaAhora(), P = piezas(th), li = lineaAhora(), hu = REG.hueco(ap, fi);
    if (hu && li && !fi.debajo) hu = { x0: Math.min(hu.x0, li.toque.x), x1: Math.max(hu.x1, li.toque.x + li.toque.w) };   // la isla ensanchada tampoco tapa la fecha
    var lista = P.map(function (p) { p.style.maxWidth = ""; return { k: p.getAttribute("data-th") || "cocina", w: p.offsetWidth ? (p.offsetWidth + 1) * k : 0 }; });
    var corta = h.getAttribute("data-arriba") === "compacta", r = REG.arriba({ izq: izq, der: izq + ancho, piezas: lista, hueco: hu, colgada: !!(fi && fi.debajo), corta: corta, abierta: corta && clase.contains("arriba-crece") });
    P.forEach(function (p, i) {
      var s = r.sitios[lista[i].k]; p.toggleAttribute("data-fuera", !s); if (!s) return;
      if (s.w < lista[i].w) p.style.maxWidth = (s.w / k).toFixed(1) + "px";
      p.style.setProperty("--lx", ((s.x - izq) / k).toFixed(1) + "px"); p.style.setProperty("--ly", s.renglon ? "52px" : "0px");
    });
    th.style.setProperty("--l-alto", r.renglones > 1 ? "96px" : "44px");
  }
  /* los 4 en su asiento o adentro de la isla */
  /* El vuelo Weebo (Juan, 16-dic-2026: «cuando se mueven por la pantalla, todos los 4 fantásticos se deben mover con el
     movimiento weebo»): de donde está (aunque vaya a medio vuelo) a donde va, con los cuadros de AlmaIslaReglas.weebo
     (resorte, vaivén, su pirueta y su deformación) en una animación del navegador (sin bucles propios); el tiempo pasa por
     el ritmo de Alma (ms). Con «reducir movimiento», directo. Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
  var quieto = function () { try { return w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  function pose(v, ahora) {
    var L = REG.LOS4, t = Math.max(0, Math.min(1, (ahora - v.desde) / v.dura));
    var c = REG.weebo(v.i, v.de, v.a, t * L.sale_ms + v.i * L.escalon_ms, L.sale_ms, false, v.techo);   // nunca por encima de la isla
    return { x: c.x, y: c.y, esc: v.escDe + (v.escA - v.escDe) * c.llega, c: c };
  }
  function volar(u, i, a, escA, retraso, directo) {
    var ahora = w.performance ? performance.now() : Date.now(), v = u._v, de = u._p, escDe = u._esc;
    if (v && ahora < v.desde + v.dura) { var q = pose(v, Math.max(ahora, v.desde)); de = { x: q.x, y: q.y }; escDe = q.esc; }   // a medio vuelo: sale de donde va
    u._p = a; u._esc = escA;
    u.style.transform = "translate(" + a.x.toFixed(1) + "px," + a.y.toFixed(1) + "px) scale(" + escA + ")";
    if (u._anim) { try { u._anim.cancel(); } catch (e) {} u._anim = null; }
    if (directo || !de || quieto() || !u.animate || (Math.abs(de.x - a.x) < 0.5 && Math.abs(de.y - a.y) < 0.5 && escDe === escA)) { u._v = null; return; }
    var L = REG.LOS4, n = 30, cuadros = [];
    v = u._v = { i: i, de: de, a: a, escDe: escDe, escA: escA, desde: ahora + retraso, dura: ms(L.sale_ms), techo: REG.techo(S.ap) };
    for (var k = 0; k <= n; k++) {
      var p = pose(v, v.desde + k * v.dura / n);
      cuadros.push({ transform: "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px) scale(" + p.esc.toFixed(3) + ")" + REG.estiraCss(p.c) });
    }
    try { u._anim = u.animate(cuadros, { duration: v.dura, delay: retraso, easing: "linear", fill: "backwards" }); } catch (e) { u._v = null; }
  }
  /* Adentro o afuera, y de qué lado (Decisión 062; Juan, 16-dic-2026: «estén en un lado o estén en el otro o estén abajo…
     no me gusta que estén 2 de un lado y 2 del otro»). Se decide solo aquí, desde pintar (sin relojes): adentro mientras
     dura REG.estado desde que terminaron; afuera, el lado de REG.ladoAfuera (lo que pide una pantalla o lo último que se
     tocó manda; si no, cambia con calma cada lado_ms). Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
  function reposo() {
    var L = REG.LOS4, ahora = w.performance ? performance.now() : Date.now();
    var estado = S.termino == null ? "afuera" : REG.estado(ahora - S.termino, ms(L.adentro_ms));
    if (estado === "afuera") S.termino = null;
    var cerca = S.cerca || (S.toque && ahora - S.toque.t < ms(L.cerca_ms) ? REG.ladoCerca(w.innerWidth, S.toque) : null);
    S.rep = { estado: estado, lado: REG.ladoAfuera(S.semilla, ahora, cerca, ms(L.lado_ms)) };
    return S.rep;
  }
  /* Lo que hay detrás de la fila, claro u oscuro (SATinta del Tema insignia mide la luz real: el cielo de la fase, la barra),
     como mucho cada 30 s (sin relojes propios: se mide al sentarse). Sin SATinta, oscuro: su neón de siempre. */
  function fondoFila(tq) {
    var t = Date.now(); if (!tq || !w.SATinta || (S.fondoT && t - S.fondoT < 30000)) return;
    var r = tq.getBoundingClientRect(); if (!r.width || !r.height) return;
    S.fondoT = t;
    try { S.el.setAttribute("data-fondo", w.SATinta.elegir(w.SATinta.detras(tq, S.el), 4.5).modo); } catch (x) {}
  }
  function sentar(adentro, escalonado) {
    var A = REG.asientos(S.ap); if (!A) return;
    var fi = filaAhora();   // Decisiones 077 y 087: con la fila, Los 4 descansan al lado de la isla, a su derecha y a su altura
    var grande = !adentro && !fi && S.rep.estado === "adentro";   // recién terminaron: adentro de la isla grande, juntos
    S.el.classList.toggle("fila", !!fi);
    var mudos = S.el.getAttribute("data-ve") !== "los4";   // Decisión 142: con el texto (o tapada) Los 4 no se ven
    if (fi) { S.el.style.setProperty("--i4-cara", fi.cara + "px");
      /* el mini universo ocupa UNI.R de UNI.lado de su dibujo (el resto es su resplandor): su nube mide la cara */
      try { var U = w.AlmaCuatroColores.universo; S.el.style.setProperty("--i4-uni", (U.lado / U.R).toFixed(3)); } catch (x) {}
      var tq = $q(".i4-toque"); if (tq) { tq.style.left = fi.toque.x.toFixed(1) + "px"; tq.style.top = fi.toque.y.toFixed(1) + "px"; tq.style.width = fi.toque.w.toFixed(1) + "px"; tq.style.height = fi.toque.h.toFixed(1) + "px"; }
      fondoFila(tq); }
    ROLES.forEach(function (r, i) {
      var u = $q('.i4-u[data-r="' + r + '"]'); if (!u) return;
      if (S.busca && r === "coordinador") return;   // fue a buscar un pedido (AlmaIsla.buscar): vuelve solo al recogerlo
      /* Decisión 062 (Los 4 viven en la isla): descansando (apagados o libres) se quedan en su casa, visibles y disponibles;
         solo entran a la isla con un aviso. La primera vez salen de la isla (su centro), nunca de una esquina.
         Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
      var dentro = adentro;
      var p = dentro ? A.centro : fi ? fi.puntos[i] : grande ? REG.casaAdentro(i, S.ap, S.rep.lado) : REG.casa(i, S.ap, S.ap.ancho, S.rep.lado);
      if (!u._ya) { u._ya = true; u._p = { x: A.centro.x, y: A.centro.y }; u._esc = 0.3; }
      volar(u, i, p, dentro ? 0.3 : 1, mudos ? 0 : escalonado ? i * ms(REG.LOS4.escalon_ms) : 0, mudos);   // sin verse (texto o tapada) no vuelan: van directo
      u.style.transitionDelay = escalonado && !mudos ? (i * ms(REG.LOS4.escalon_ms)).toFixed(0) + "ms" : "0ms";
      u.classList.toggle("dentro", dentro); u.classList.toggle("adentro", grande || !!fi);   // sobre lo negro: el estilo de adentro
    });
    S.el.classList.toggle("crece", grande);
    aparatoPintar();   // la señal y la pila en la isla ancha (Decisión 157)
    horaPoner(); lineaPintar();   // y los pasos del trámite (Decisión 124)   // AlmaIslaReglas.horaVisible (Decisión 142): la fila pasa por donde iOS pone la señal y la batería (Decisión 087)   // la fila no llega a la hora: cuelga hacia abajo   // la isla grande del iPhone llega a la hora de iOS
    numeroPoner(fi); esperar();   // el número junto a Los 4 (Decisión 198)
    acomodar();   // la fecha, a un lado de donde quedaron Los 4 (Decisión 231)
    chocar();
  }
  /* CHOCA LOS CINCO (Juan, 1-ene-2027): quien entrega choca con su vecino, una vez por entrega. Cuándo, con quién y cómo lo
     dice AlmaIslaReglas (porChocar, chocaPlan, chocar). Si aquí no se ven (un aviso, una pantalla encima, la página
     escondida), espera: se llama al pintar, al sentarse y cuando vuelven a verse. Mueve .i4-k (translate y scale, aparte del vuelo y de
     su movimiento de siempre). Decisión 270 (docs/decisiones/270-choca-los-cinco.md) */
  function chocar(retraso) {
    if (!S.falta.length) return;
    var e = S.el, fi = filaAhora(), us = ROLES.map(function (r) { return $q('.i4-u[data-r="' + r + '"]'); });
    if (!e || !fi || e.hidden || d.hidden || S.lee || S.cola.length || S.mira || S.busca || e.getAttribute("data-ve") !== "los4" || us.some(function (u) { return !u || u.classList.contains("dentro"); })) return;
    var plan = REG.chocaPlan(S.falta, S.v), ahora = w.performance ? performance.now() : Date.now(), C = w.AlmaCuatroColores, claro = e.getAttribute("data-fondo") === "claro";
    S.falta = [];
    us.forEach(function (u) { if (u._v) retraso = Math.max(retraso || 0, u._v.desde + u._v.dura - ahora); });   // primero llegan a su sitio
    REG.chocar(us.map(function (u, i) { return { mueve: u.querySelector(".i4-k"), calma: u.querySelector(".i4-a"), desde: S.estaba[ROLES[i]], x: fi.puntos[i].x }; }), plan, {
      ms: ms, cara: fi.cara, salto: fi.debajo ? 0 : Math.max(2, fi.puntos[0].y - fi.cara / 2 - 1), retraso: retraso || 0,   // junto a la isla, sin salirse por arriba
      caja: e, y: fi.puntos[0].y, colores: ROLES.map(function (r) { return claro && C && C.claro ? C.claro(r) : col(r); })
    });
  }
  /* la Espera viva: solo los que descansan en su casa (apagados, libres, durmiendo o que terminaron; no adentro de la isla
     con un aviso ni trabajando). Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
  var PASIVO = { apagado: 1, libre: 1, durmiendo: 1, terminado: 1 };
  function esperar() {
    if (!S.esp || !S.el) return;
    var ve = !S.el.hidden;
    S.esp.activos(function (i) { var u = $q('.i4-u[data-r="' + ROLES[i] + '"]'); return ve && !!u && !(S.busca && ROLES[i] === "coordinador") && !u.classList.contains("dentro") && !!PASIVO[u.getAttribute("data-e")]; });
  }
  function colocar(sinTransicion) {
    var e = S.el; if (!e) return;
    if (!S.ap) { e.hidden = true; horaSoltar(); marcar(); return; }
    e.hidden = false; marcar();
    e.style.setProperty("--i4-t", (ms(450) / 1000).toFixed(3) + "s");
    if (sinTransicion) { e.classList.remove("avisa", "lleno"); S.actual = null; S.mira = false; limpiarT(); cerrarTarjeta(true); S.fo = null; verQue(); }
    ponerForma(S.actual ? REG.forma(S.actual, S.ap, S.medida) : reposoForma());
    sentar(!!S.actual, false);
  }

  /* ── Los avisos ── */
  function hora(visible) {
    /* solo el iPhone: la hora de iOS se esconde mientras la isla crece sobre ella (la app, Puente «isla») */
    if (S.hora === visible) return;
    S.hora = visible; nativa({ accion: "isla", hora: visible });
  }
  /* La hora en UNA cuenta (AlmaIslaReglas.horaVisible); forzar la vuelve a mandar aunque no haya cambiado (al volver a la
     página o al destaparse: la app la pudo cambiar con su pantalla). Decisión 142 */
  function horaPoner(forzar) {
    var e = S.el; if (!e) return;
    if (forzar) S.hora = null;
    hora(REG.horaVisible({ ap: e.hidden ? null : S.ap, aviso: S.actual, linea: e.classList.contains("lleno"), fila: e.classList.contains("fila"), grande: e.classList.contains("crece"), tapada: S.tapada, aparato: !!anchaAhora() }));   // la isla ancha posible: entre un aviso y otro la hora no parpadea
  }
  /* O LOS 4 O EL TEXTO: lo que se ve lo decide solo AlmaIslaReglas.queSeVe (data-ve; el CSS esconde lo otro). Se llama
     cada vez que cambia S.actual, S.mira o S.tapada. Decisión 142 (docs/decisiones/142-o-los-4-o-el-texto.md) */
  /* Sin isla o al irse de la página: la hora de iOS a la vista (la única otra puerta a hora, aparte de horaPoner). */
  function horaSoltar() { hora(true); }
  function verQue() {
    var e = S.el; if (!e) return;
    var v = REG.queSeVe({ linea: !!S.actual && !S.mira, escucha: !!S.actual && REG.tamanoDe(S.actual) === "escucha", tapada: S.tapada, barra: !!S.ap && REG.barraDeIos(S.ap) && S.casa && enBarra() });
    if (e.getAttribute("data-ve") !== v) { e.setAttribute("data-ve", v); if (v === "los4") chocar(ms(350)); }   // ya se ven: lo que esperaba
    e.classList.toggle("cede", enBarra());   // el toque de Los 4 no tapa el saludo ni el aviso de la barra (en el iPad su zona baja hasta ella)
  }
  function claseDe(a) { if (a.de !== "cuatro") return "otro"; return a.tipo === "pide" || a.tipo === "apagados" ? "pide" : a.tipo === "termino" ? "ok" : a.tipo === "trabado" ? "mal" : ""; }
  /* Alma misma en la isla (Decisión 059): su roca donde dice REG.rocaEn, y a la derecha el pulso (escucha) o su línea
     (acompaña). El ancho y el alto, de REG.forma, como todo aviso. */
  function llenarAlma(a) {
    var ln = $q(".i4-ln"), ap = S.ap, I = ap.isla, A = REG.ALMA, oye = a.alma === "escucha";
    var der = oye ? '<i class="i4-oye" aria-hidden="true"></i>' : '<span class="tx">' + esc(a.texto || a.quien || "Contigo") + "</span>";
    ln.className = "i4-ln alma" + (oye ? " oye" : ""); ln.style.removeProperty("--c"); ln.style.gap = ""; ln.style.justifyContent = "";   // oye: el pulso sin texto (no cuenta como texto, Decisión 142)
    var cam = ap.tipo === "iphone" && !ap.virtual;   // con la cámara en medio (la isla de verdad); la virtual y la simulada libre no
    if (cam) {
      ln.innerHTML = '<span class="i4-iz"></span><span class="i4-de"><span>' + der + "</span></span>";
      var de = ln.querySelector(".i4-de"); de.style.width = "max-content";
      S.medida = { izq: 0, der: oye ? 0 : de.getBoundingClientRect().width };
    } else {
      ln.innerHTML = '<span class="i4-hueco" style="flex:none;width:' + A.roca[ap.tipo] + 'px"></span>' + der;
      ln.style.width = "max-content"; var t = ln.querySelector(".tx");
      S.medida = { linea: t ? t.getBoundingClientRect().width : 0 };
    }
    var fo = REG.forma(a, ap, S.medida), rc = REG.rocaEn(fo, ap);
    if (cam) {
      var ix = I.x - fo.x, de2 = ln.querySelector(".i4-de"), lado = Math.max(0, fo.w - ix - I.w - REG.PEGADO - A.aire);
      de2.style.left = (ix + I.w + REG.PEGADO) + "px"; de2.style.width = lado + "px"; de2.style.height = I.h + "px";
      ln.style.width = fo.w + "px"; ln.style.height = I.h + "px";
    } else {
      ln.style.left = A.aire + "px"; ln.style.width = (fo.w - 2 * A.aire) + "px"; ln.style.height = I.h + "px";
      ln.style.gap = "6px"; ln.style.justifyContent = oye ? "space-between" : "flex-start";
      var tx = ln.querySelector(".tx"); if (tx) tx.style.minWidth = "0";
    }
    /* la roca: la de siempre (SANav.roca, mínimo 24 px), escalada a su diámetro en la isla */
    var ro = $q(".i4-roca");
    if (!ro) { ro = d.createElement("span"); ro.className = "i4-roca"; ro.innerHTML = '<span class="i4-rq"></span>'; $q(".i4-f").appendChild(ro); }
    if (!ro.getAttribute("data-d") && w.SANav && SANav.roca) { try { SANav.roca(ro.firstChild, { d: A.roca.iphone }); ro.setAttribute("data-d", "1"); } catch (e) {} }
    ro.hidden = false;
    ro.style.left = (rc.x - fo.x - rc.d / 2).toFixed(1) + "px"; ro.style.top = (rc.y - fo.y - rc.d / 2).toFixed(1) + "px";
    ro.style.width = ro.style.height = rc.d + "px";
    ro.firstChild.style.transform = "scale(" + (rc.d / A.roca.iphone).toFixed(4) + ")";
    $q(".i4-adj").innerHTML = "";
    var f = $q(".i4-f");
    f.tabIndex = 0; f.setAttribute("aria-label", (oye ? "Alma te escucha" : "Alma está contigo" + (a.texto ? ": " + a.texto : "")) + ". Toca para traerla");
    return fo;
  }
  /* El texto entero o su palabra, nunca un texto cortado (Decisión 198): lo que pide algo va siempre con su palabra; lo
     demás, entero si cabe (REG.cabe) y si no, su palabra. */
  function llenarLinea(a) {
    if (a.alma) return llenarAlma(a);
    a.corta = false;
    if (!pendiente(a)) { var fo = llenarTexto(a); if (fo.adjunto || REG.cabe(S.ap, S.medida)) return fo; if (!a.corto && palabraCabe(a.quien)) a.corto = a.quien; }
    a.corta = true; return llenarTexto(a);
  }
  function palabraCabe(q) { return !!q && q.length <= 12; }
  function llenarTexto(a) {
    var roca = $q(".i4-roca"); if (roca) roca.hidden = true;
    var ln = $q(".i4-ln"), ap = S.ap, I = ap.isla, nom = icono(a) + (a.quien ? "<b>" + esc(a.quien) + "</b>" : "");
    var der = a.etiqueta ? "<em>" + esc(a.etiqueta) + "</em>" : '<span class="tx">' + esc(a.texto) + "</span>";
    ln.className = "i4-ln " + claseDe(a);
    if (a.color) ln.style.setProperty("--c", a.color); else ln.style.removeProperty("--c");
    var cam = ap.tipo === "iphone" && !ap.virtual;   // con la cámara en medio (la isla de verdad); la virtual y la simulada libre no
    if (a.corta) {
      var pal = "<b>" + esc(REG.palabra(a)) + "</b>";
      ln.innerHTML = cam ? '<span class="i4-iz">' + icono(a) + '</span><span class="i4-de">' + pal + "</span>" : ap.muesca ? pal : icono(a) + pal;
      ln.style.gap = "5px"; ln.style.width = "max-content"; if (cam) ln.querySelector(".i4-de").style.width = "max-content";
      S.medida = { linea: (cam ? ln.querySelector(".i4-de") : ln).getBoundingClientRect().width };
    } else if (cam) {
      ln.innerHTML = '<span class="i4-iz">' + nom + '</span><span class="i4-de"><span>' + der + "</span></span>";
      var iz = ln.querySelector(".i4-iz"), de = ln.querySelector(".i4-de");
      iz.style.width = de.style.width = "max-content";   // medir sin tope
      S.medida = { izq: iz.getBoundingClientRect().width, der: de.getBoundingClientRect().width };
    } else {
      ln.innerHTML = nom + (a.etiqueta ? "<em>" + esc(a.etiqueta) + "</em>" : "") + (a.texto ? '<span class="tx">· ' + esc(a.texto) + "</span>" : "");
      ln.style.gap = "5px"; ln.style.width = "max-content";   // medir sin tope
      S.medida = { linea: ln.getBoundingClientRect().width };
    }
    var fo = REG.forma(a, ap, S.medida);
    /* el texto, dentro de la forma: en el iPhone a los dos lados de la isla de verdad (nunca encima de ella) */
    if (a.corta && cam) {
      var iz3 = ln.querySelector(".i4-iz"), de3 = ln.querySelector(".i4-de");
      iz3.style.left = "0px"; iz3.style.width = (I.x - fo.x - 6) + "px"; iz3.style.height = I.h + "px"; iz3.style.overflow = "visible";
      de3.style.left = (fo.tx - fo.x) + "px"; de3.style.height = I.h + "px";
      ln.style.left = "0px"; ln.style.width = fo.w + "px"; ln.style.height = I.h + "px";
    } else if (a.corta && fo.tx != null) {
      ln.style.left = (fo.tx - fo.x) + "px"; ln.style.height = I.h + "px"; ln.style.justifyContent = "flex-start";
    } else if (cam) {
      var ix = I.x - fo.x, lado = Math.max(0, ix - REG.PEGADO - REG.AIRE);
      var iz2 = ln.querySelector(".i4-iz"), de2 = ln.querySelector(".i4-de");
      iz2.style.left = REG.AIRE + "px"; iz2.style.width = lado + "px"; iz2.style.height = I.h + "px";
      de2.style.left = (ix + I.w + REG.PEGADO) + "px"; de2.style.width = lado + "px"; de2.style.height = I.h + "px";
      ln.style.width = fo.w + "px"; ln.style.height = I.h + "px";
    } else {
      ln.style.left = REG.AIRE + "px"; ln.style.width = (fo.w - 2 * REG.AIRE) + "px"; ln.style.height = I.h + "px"; ln.style.justifyContent = "center";
      var tx = ln.querySelector(".tx"); if (tx) { tx.style.minWidth = "0"; }
    }
    var adj = $q(".i4-adj"), x = fo.adjunto;
    adj.style.top = I.h + "px"; adj.style.height = (fo.h - I.h) + "px";
    adj.innerHTML = !x ? "" : x.tipo === "imagen" ? '<img alt="" src="' + esc(x.url) + '"><span>' + esc(x.nombre || "Imagen") + "</span>"
      : '<i class="fi">' + esc((x.nombre.split(".").pop() || "").slice(0, 4).toUpperCase()) + "</i><span>" + esc(x.nombre) + (x.peso ? "<small>" + esc(x.peso) + "</small>" : "") + "</span>";
    var f = $q(".i4-f");
    f.tabIndex = 0; f.setAttribute("aria-label", (a.quien || "Alma") + (a.etiqueta ? " " + a.etiqueta : "") + (a.texto ? ": " + a.texto : "") + ". Toca para abrirlo");
    var vivo = $q(".i4-vivo"); if (vivo) vivo.textContent = f.getAttribute("aria-label");
    return fo;
  }
  function mostrar(a) {
    S.actual = a; var e = S.el;
    /* recibe (archivar): la isla ya se ve y Los 4 en su casa miran llegar lo que traen; al llegar entran y sale la línea */
    if (a.recibe > 0 && !a.recibido) { a.recibido = true; S.mira = true; verQue(); e.hidden = false; sentar(false, false); despues(function () { if (S.actual === a) mostrar(a); }, a.recibe); return; }
    S.mira = false; verQue();   // con texto, Los 4 se van ya y la línea sale sola (Decisión 142), Alma escuchando no los apaga
    $all(".i4-u").forEach(function (u) { u.toggleAttribute("data-pide", a.de === "cuatro" && u.getAttribute("data-r") === a.rol && a.tipo === "pide"); });
    sentar(e.getAttribute("data-ve") === "texto", true);   // los 4 entran a la isla (solo con el texto de un aviso)
    despues(function () {
      if (S.actual !== a || !S.ap) return;
      e.classList.add("avisa");
      ponerForma(llenarLinea(a)); S.sono = a.tipo !== "paso"; if (S.sono) sonar("isla-abre");    // la isla crece (forma; en la simulada, el morph elástico); suena a goma salvo un paso de Los 4 (no es un momento importante)
      e.classList.add("lleno");
      horaPoner();
      if (e.getAttribute("data-ve") !== "texto") sentar(false, false);   // Alma escuchando: Los 4 se corren junto a su forma   // en el iPhone la línea llega a la hora; Alma escuchando no (Decisión 059)
      S.desde = Date.now(); pulso(a, "aviso"); guardia(ms(1000));   // el pulso, el golpe y la guardia (Decisión 069)
      /* Alma llegó a la isla: sa-nav esconde la roca que viajó hasta aquí cuando esta ya se ve (nunca dos, nunca ninguna) */
      if (a.alma) despues(function () { try { w.dispatchEvent(new CustomEvent("alma-isla-lleno", { detail: { id: a.id } })); } catch (x) {} }, ms(450));
      if (!REG.seQueda(a) && !S.abierta) despues(function () { recoger(a); }, ms(pendiente(a) ? REG.ENTRA.ms : 3200));   // Decisión 198: la palabra sale y queda el número
    }, ms(260));
  }
  function recoger(a, pronto) {
    if (a && S.actual !== a) return;
    var e = S.el; if (!e) return;
    e.classList.remove("lleno");
    despues(function () {
      S.actual = null; S.medida = null; S.desde = 0; verQue();
      e.classList.remove("avisa");
      ponerForma(reposoForma()); pulso(null, "vuelve"); if (S.sono) sonar("isla-cierra"); S.sono = false;
      var f = $q(".i4-f"); f.tabIndex = S.ap && S.ap.tipo === "ipad" ? 0 : -1; f.setAttribute("aria-label", S.v ? "Los 4 Fantásticos" : "Avisos de Alma");
      despues(function () {
        sentar(false, true); if (!hayAlgo() && !simulada()) { e.hidden = true; marcar(); horaPoner(); }
        if (S.virt && !S.cola.length) despues(function () { if (S.actual || S.cola.length) return; S.virt = false; S.ap = null; S.clave = ""; e.hidden = true; marcar(); }, ms(500));   // la isla virtual se va con Los 4 adentro de su casa
        despues(siguiente, ms(pronto ? 120 : 1200));
      }, ms(450));
    }, ms(160));
  }
  function siguiente() {
    if (S.actual || S.abierta || !S.ap || S.tapada) return;   // tapada: el aviso espera en la cola (Decisión 142)
    var a = S.cola.shift() || S.estado; if (a) { S.el.hidden = false; marcar(); mostrar(a); }
  }
  /* ── Lo que pide algo: entra con su palabra y queda en el número (Decisión 198) ── */
  function pendiente(a) { return !!a && !!a.fijo && !REG.seQueda(a); }
  /* La hora del último que entró pasa de una carga del inicio a la otra (solo la hora: nada de lo que dice). */
  function ultima(t) { try { if (t) w.localStorage.setItem("isla_entro", String(t)); return Number(w.localStorage.getItem("isla_entro")) || 0; } catch (e) { if (t) S.entro = t; return S.entro || 0; } }
  /* true: que entre ahora; false: solo suma al número */
  function anotarPend(a) {
    var r = REG.llega(S.pend, a, ultima(), Date.now()); S.pend = r.lista;
    if (S.actual && S.actual.id === a.id && S.actual !== a) { S.actual = a; if (S.el.classList.contains("lleno")) ponerForma(llenarLinea(a)); }
    if (r.entra) ultima(Date.now());
    numeroPoner(); return r.entra;
  }
  function soltarPend(id) { var n = S.pend.length; S.pend = S.pend.filter(function (x) { return x.id !== id; }); if (S.pend.length !== n) numeroPoner(); return S.pend.length !== n; }
  function numeroPoner(fi) {
    var nu = $q(".i4-num"); if (!nu) return;
    /* el número llegó o se fue y la pila cambia de lado (Decisión 157): se sienta todo una vez y sentar vuelve aquí */
    var an = S.actual || S.abierta || S.juntas === null ? null : anchaAhora();
    if (an && an.juntas !== S.juntas) { S.juntas = an.juntas; ponerForma(reposoForma()); sentar(false, false); return; }
    var n = REG.numero(S.pend), p = n && REG.numeroEn(S.ap, fi === undefined ? filaAhora() : fi); nu.hidden = !p; if (!p) return;
    var b = nu.firstChild, zona = p.toque, ancho = Math.max(p.d, n.length * 7 + 6); b.textContent = n;
    nu.style.left = zona.x.toFixed(1) + "px"; nu.style.top = zona.y.toFixed(1) + "px"; nu.style.width = zona.w.toFixed(1) + "px"; nu.style.height = p.toque.h.toFixed(1) + "px";
    b.style.left = (p.x - p.d / 2 - zona.x).toFixed(1) + "px"; b.style.top = (p.y - p.d / 2 - zona.y).toFixed(1) + "px"; b.style.width = ancho + "px";
    nu.setAttribute("aria-label", (n === "1" ? "1 cosa espera" : n + " cosas esperan") + " por ti. Toca para verla");
  }
  /* La forma media: la tarjeta con el texto completo. Si es lo único y trae su propia tarjeta (tocar sin detalle), esa. */
  function abrirPend(i) {
    var a = S.pend[i] || S.pend[0]; if (!a) return;
    if (a.de === "cuatro") { abrirTarjeta(a.rol, a); return; }
    if (a.tocar && !a.detalle && S.pend.length < 2) { try { a.tocar(); } catch (e) {} return; }
    abrirOtra(a);
  }
  /* «1 de 3» y «Siguiente»: lo que falta por ver, desde la misma tarjeta */
  function lugarPend(a) { for (var i = 0; i < S.pend.length; i++) if (a && S.pend[i].id === a.id) return i; return -1; }
  function cuentaDe(a) { var i = lugarPend(a); return i < 0 || S.pend.length < 2 ? "" : '<span class="de">' + (i + 1) + " de " + S.pend.length + "</span>"; }
  function otraDe(a) { var i = lugarPend(a); return i < 0 || S.pend.length < 2 ? "" : '<button type="button" data-b="otra" data-i="' + ((i + 1) % S.pend.length) + '">Siguiente</button>'; }
  /* El avance de los pedidos: { rol: «mueve» | «atorado» } se ve en Los 4 (REG.conAvance), sin texto */
  function estadoEn(r) { var a = agente(r); return REG.conAvance(on() ? (ESTADO[a.estado] ? a.estado : "libre") : "apagado", S.avance[r]); }
  function avanzar(x) {
    var av = {}; (x.avance || []).forEach(function (y) { if (y && ROLES.indexOf(y.rol) >= 0 && av[y.rol] !== "mueve") av[y.rol] = y.atorado ? "atorado" : "mueve"; });
    S.avance = av; S.dicho = String(x.dicho || "").slice(0, 240); vestir(); esperar();
    /* la línea del trámite que venga con el avance: { quien, texto, pasos, tocar } (Decisión 124) */
    var l = x.linea && (x.linea.pasos || []).length ? x.linea : null, habia = !!S.linea;
    S.linea = l ? { quien: String(l.quien || "Trámite"), texto: String(l.texto || ""), pasos: l.pasos, aviso: deOtro({ id: "linea-tramite", quien: l.quien || "Trámite", texto: l.texto || "", fijo: true, tocar: l.tocar, detalle: "Abrir" }) } : null;
    if ((l || habia) && S.el && S.ap && !S.actual && !S.abierta) { ponerForma(reposoForma()); sentar(false, false); }
  }
  function vestir() {
    var dichos = [];
    ROLES.forEach(function (r) {
      var a = agente(r), u = $q('.i4-u[data-r="' + r + '"]'); if (!u) return;
      var e = estadoEn(r);
      if (u.getAttribute("data-e") !== e) u.setAttribute("data-e", e);
      if (!u.querySelector("svg")) u.querySelector(".i4-a").innerHTML = chispa(r);
      u.toggleAttribute("data-toca", on() && REG.pide(a));   // «te toca a ti» también sin aviso (Decisión 087)
      dichos.push(NOMBRE[r] + ": " + REG.estadoCorto(a, on()));   // su estado en palabras: lo lee VoiceOver (Decisión 087)
    });
    var tq = $q(".i4-toque"); if (tq) tq.setAttribute("aria-label", "Los 4 Fantásticos. " + dichos.join(". ") + (S.dicho ? ". " + S.dicho : ""));
  }
  function encolar(lista) {
    lista.forEach(function (a) {
      if (S.respondido[a.rol] && a.tipo === "pide") return;
      if (pendiente(a) && !anotarPend(a)) return;
      if (a.tipo === "paso") {
        if (S.actual || S.cola.length || Date.now() - S.ultimoPaso < ms(20000)) return;
        S.ultimoPaso = Date.now();
      }
      if (S.cola.some(function (x) { return x.id === a.id; }) || (S.actual && S.actual.id === a.id)) return;
      S.cola.push(a);
    });
    S.cola.sort(function (x, y) { return (!!y.urgente - !!x.urgente) || ((y.tipo === "pide" || y.fijo) - (x.tipo === "pide" || x.fijo)); });
    /* el estado fijo («En vivo») deja pasar a los avisos y vuelve cuando terminan */
    if (S.cola.length && S.actual && S.actual === S.estado && !S.abierta) { recoger(S.actual, true); return; }
    siguiente();
  }

  /* ── La tarjeta (al tocar el aviso) ── */
  function tocar() {
    if (S.abierta) { cerrarTarjeta(); return; }
    if (pendiente(S.actual)) { abrirPend(lugarPend(S.actual)); return; }   // la palabra → el texto completo (Decisión 198)
    if (S.actual && typeof S.actual.tocar === "function") { try { S.actual.tocar(); } catch (e) {} return; }   // Alma en la isla: la trae de vuelta grande
    if (S.actual && S.actual.de !== "cuatro") { abrirOtra(S.actual); return; }
    /* Juan, 17-dic-2026: «al hacer clic en ellos debería llevarnos a la pantalla donde [está] lo que están trabajando».
       Con la fila y sin aviso, tocar a Los 4 abre sus pestañas (Sesiones de los 4, con el pedido de ahora). Decisión 077 */
    if (!S.actual && filaAhora() && typeof S.h.sesiones === "function") { try { S.h.sesiones(1); } catch (e) {} return; }
    if (!S.actual && S.pend.length) { abrirPend(0); return; }
    var r = S.actual ? S.actual.rol : null;
    if (!r && on()) {   // sin aviso (iPad): el que más importa ahora
      var ag = (S.v.agentes || []).filter(function (x) { return x.estado !== "libre"; });
      ag.sort(function (x, y) { return (REG.pide(y) - REG.pide(x)) || ((y.estado === "trabajando") - (x.estado === "trabajando")) || (y.progreso - x.progreso); });
      r = ag[0] ? ag[0].rol : null;
    }
    if (r) abrirTarjeta(r, S.actual);
  }
  function etiquetaDe(a) {
    if (REG.pide(a)) return { t: { aprobacion: "espera tu sí", pago: "aprobar pago", persona: "te toca a ti" }[a.espera], c: "pide" };
    return { t: ESTADO[a.estado] || a.estado, c: a.estado === "terminado" ? "ok" : "" };
  }
  function abrirTarjeta(r, aviso) {
    var t = $q(".i4-tar"), a = agente(r), et = etiquetaDe(a), x = aviso && aviso.rol === r ? aviso.adjunto : REG.adjuntoDe(a.adjunto);
    S.abierta = r; limpiarT();
    var pide = REG.pide(a) && a.espera === "aprobacion";
    var html = '<div class="t1"><span class="ch">' + chispa(r) + "</span>" + esc(NOMBRE[r]) + ' <em class="' + et.c + '">' + esc(et.t) + "</em>" + cuentaDe(aviso) + (a.progreso ? "<small>" + Math.round(a.progreso) + " %</small>" : "") + "</div>" +
      '<p class="i4-que">' + esc((aviso && aviso.tipo === "apagados" && aviso.texto) || a.paso || (aviso && aviso.texto) || (pide ? "Necesita tu sí para seguir." : "Sin paso por ahora.")) + "</p>";
    html += htmlAdjunto(x);
    html += '<div class="prog4">' + ROLES.map(function (q) { return '<i style="--c:' + col(q) + ";--p:" + (Math.max(0, Math.min(100, Number(agente(q).progreso) || 0)) / 100).toFixed(2) + '"><b></b></i>'; }).join("") + "</div>";
    html += pide ? '<div class="bts"><button type="button" class="si" data-b="si" disabled>Sí</button><button type="button" data-b="no">No</button>' + otraDe(aviso) + "</div>"
      : '<div class="bts"><button type="button" data-b="ver">Ver sus pestañas</button>' + (otraDe(aviso) || '<button type="button" data-b="cerrar">Cerrar</button>') + "</div>";
    t.innerHTML = html; t.className = "i4-tar sa-aviso" + (pide ? " pide" : "");
    ponerTarjeta(t, NOMBRE[r] + " " + et.t);
    if (pide) {
      /* la pregunta exacta (qué anuncio, cuántas se borran) vive en las sesiones: la misma que Los 4 y la esfera */
      hub("sesiones", {}).then(function (j) {
        var v = j && j.vista, ag = v && v.agentes ? v.agentes.filter(function (q) { return q.rol === r; })[0] : null, p = ag && ag.pide;
        if (S.abierta !== r || !p) return;
        var q = t.querySelector(".i4-que");
        if (q) q.innerHTML = esc("¿" + (p.que || "Sigo") + "?") + "<small>" + esc((p.anuncio || "") + (p.borrar ? ". Borraría " + p.borrar + "; ya quedaron " + (p.nuevas || 0) + " nuevas." : ".")) + "</small>";
        var bs = t.querySelector('[data-b="si"]'); if (bs) { bs.disabled = false; bs.setAttribute("data-de", p.id || ""); }   // el «Sí» se puede tocar cuando la pregunta ya se lee
      });
    }
  }
  /* la tarjeta de un aviso de cualquier otra parte de la app: quien, lo que dice, su imagen o archivo y sus botones */
  function htmlAdjunto(x) {
    if (!x) return "";
    if (x.tipo === "imagen") return '<img class="img" alt="' + esc(x.nombre || "Imagen del aviso") + '" src="' + esc(x.url) + '">';
    return (x.url ? '<a class="ficha" target="_blank" rel="noopener" href="' + esc(x.url) + '">' : '<div class="ficha">') + '<i class="fi">' + esc((x.nombre.split(".").pop() || "").slice(0, 4).toUpperCase()) + "</i><span>" + esc(x.nombre) + (x.peso ? "<small>" + esc(x.peso) + "</small>" : "") + "</span>" + (x.url ? "</a>" : "</div>");
  }
  function abrirOtra(a) {
    var t = $q(".i4-tar"), tj = a.tarjeta || {};
    S.abierta = "aviso:" + a.id; S.abiertaAviso = a; limpiarT();
    var html = '<div class="t1"' + (a.color ? ' style="--c:' + a.color + '"' : "") + ">" + icono(a) + esc(tj.titulo || a.quien) + (a.etiqueta ? ' <em class="otro">' + esc(a.etiqueta) + "</em>" : "") + cuentaDe(a) + "</div>" +
      '<p class="i4-que">' + esc(tj.texto || a.texto) + "</p>" + htmlAdjunto(a.adjunto);
    var bs = a.botones && a.botones.length ? a.botones : (a.tocar && pendiente(a) ? [{ texto: a.detalle || "Abrir", principal: true, abre: true }] : []).concat(otraDe(a) ? [] : [{ texto: "Cerrar", valor: "", principal: false, cerrar: true }]);
    html += '<div class="bts">' + bs.map(function (b, i) { return '<button type="button"' + (b.principal ? ' class="si"' : "") + ' data-b="' + (b.cerrar ? "cerrar" : b.abre ? "abre" : "r" + i) + '">' + esc(b.texto) + "</button>"; }).join("") + otraDe(a) + "</div>";
    t.innerHTML = html; t.className = "i4-tar sa-aviso";
    ponerTarjeta(t, (a.quien || "Alma") + (a.etiqueta ? " " + a.etiqueta : ""));
  }
  /* Sonidos de Alma (Hub specs/2026-12-18-sonidos-de-alma): la isla suena a goma por la única puerta, SANav.sonido; las
     reglas de calma (repetido en 2,5 s, encimado, llamada, conferencia) viven allí y en la app, no aquí.
     Decisión 158 (docs/decisiones/158-sonidos-de-alma.md) */
  function sonar(m) { try { if (w.SANav && SANav.sonido) SANav.sonido(m); } catch (e) {} }
  function ponerTarjeta(t, etiqueta) {
    /* debajo de la barra de la app; el pico apunta a la isla */
    var ap = S.ap, cx = ap.isla.x + ap.isla.w / 2, cw = Math.min(340, ap.ancho - 24), bar = d.getElementById("ini-arriba"), top = ap.arriba + 60;
    try { var rb = bar.getBoundingClientRect(); if (rb.height > 0) top = rb.bottom + 12; } catch (e) {}
    var left = Math.max(12, Math.min(cx - cw / 2, ap.ancho - cw - 12));
    t.style.width = cw + "px"; t.style.left = left + "px"; t.style.top = top + "px"; t.style.setProperty("--pico", Math.max(18, Math.min(cw - 18, cx - left)) + "px");
    t.setAttribute("aria-label", etiqueta);
    S.el.classList.add("abierta"); void t.offsetWidth; t.classList.add("ve"); sonar("isla-abre");
  }
  function cerrarTarjeta(sinSeguir) {
    var t = $q(".i4-tar"); if (!S.abierta) return;
    S.abierta = null; S.abiertaAviso = null; if (t) t.classList.remove("ve"); if (S.el) S.el.classList.remove("abierta"); sonar("isla-cierra");
    if (sinSeguir) return;
    if (S.actual && !REG.seQueda(S.actual)) recoger(S.actual); else despues(siguiente, ms(600));
  }
  function boton(b) {
    if (!b) return;
    var q = b.getAttribute("data-b"), r = S.abierta;
    if (q === "cerrar") return cerrarTarjeta();
    if (q === "otra") { var i = Number(b.getAttribute("data-i")) || 0; S.abierta = null; S.abiertaAviso = null; var s = S.pend[i]; if (s && s.de === "cuatro") abrirTarjeta(s.rol, s); else if (s) abrirOtra(s); return; }
    if (q === "abre") { var av = S.abiertaAviso; cerrarTarjeta(); try { if (av && av.tocar) av.tocar(); } catch (e) {} return; }
    if (q === "ver") { cerrarTarjeta(); try { if (S.h.sesiones) S.h.sesiones(); } catch (e) {} return; }
    if (/^r\d$/.test(q) && S.abiertaAviso) return responder(S.abiertaAviso, S.abiertaAviso.botones[Number(q.slice(1))]);
    if (q === "si" || q === "no") {
      var bs = $all(".i4-tar button"); bs.forEach(function (x) { x.disabled = true; });
      hub("sesiones", { op: "permiso", rol: r, si: q === "si", de: q === "si" ? ($q('.i4-tar [data-b="si"]').getAttribute("data-de") || "") : "" }).then(function (j) {
        if (j && j.ok) {
          if (q === "si") sonar("clave");   // el sí que aprueba ya llegó al Hub: botón clave (piedra)
          S.respondido[r] = true; S.pend = S.pend.filter(function (x) { return !(x.de === "cuatro" && x.rol === r); }); numeroPoner();
          if (S.actual && S.actual.rol === r) S.actual.fijo = false;
          cerrarTarjeta();
          try { if (S.h.cargar) S.h.cargar(false); } catch (e) {}
        } else {
          bs.forEach(function (x) { x.disabled = x.getAttribute("data-b") === "si" && !x.hasAttribute("data-de"); });
          var t = $q(".i4-tar"), n = t.querySelector(".nota") || t.appendChild(d.createElement("p")); n.className = "nota"; n.textContent = (j && j.error) || "No llegó tu respuesta. Tócalo otra vez.";
        }
      });
    }
  }
  /* la respuesta de un botón («Aceptar» / «No»): a quien mandó el aviso (responder) y al evento de window */
  function responder(a, b) {
    if (!b) return;
    var bs = $all(".i4-tar button"); bs.forEach(function (x) { x.disabled = true; });
    try { w.dispatchEvent(new CustomEvent("alma-isla-respuesta", { detail: { id: a.id, valor: b.valor } })); } catch (e) {}
    var r; try { r = a.responder ? a.responder(b.valor) : true; } catch (e) { r = { ok: false, error: "No pude mandar tu respuesta." }; }
    Promise.resolve(r).then(function (j) {
      if (j === false || (j && j.ok === false)) {
        bs.forEach(function (x) { x.disabled = false; });
        var t = $q(".i4-tar"), n = t.querySelector(".nota") || t.appendChild(d.createElement("p")); n.className = "nota"; n.textContent = (j && j.error) || "No llegó tu respuesta. Tócalo otra vez.";
        return;
      }
      if (a === S.estado) { cerrarTarjeta(); return; }   // el estado sigue hasta que quien lo puso lo quite
      soltarPend(a.id); a.fijo = false; cerrarTarjeta();   // resuelto: sale del número
    });
  }
  /* la entrada de todos: el aviso en su forma única (REG.avisoDe) y su respuesta */
  function deOtro(x) {
    var a = REG.avisoDe(x); if (!a) return null;
    a.id = a.id || "a" + (++S.n) + "-" + Date.now(); a.de = "otro"; a.tipo = "otro";
    a.responder = typeof x.responder === "function" ? x.responder : null;
    a.tocar = typeof x.tocar === "function" ? x.tocar : null;   // Alma en la isla (Decisión 059): lo que hace tocarla
    a.recibe = Math.max(0, Math.min(4000, Number(x.recibe) || 0));   // ms que Los 4 miran llegar lo que traen (archivar)
    return a;
  }
  function quitar(id) {
    id = String(id || ""); if (!id) return false;
    if (S.avanceId === id) { S.avanceId = ""; avanzar({}); return true; }
    var deP = soltarPend(id);
    S.cola = S.cola.filter(function (x) { return x.id !== id; });
    var era = S.estado && S.estado.id === id; if (era) S.estado = null;
    var a = S.actual && S.actual.id === id ? S.actual : null;
    if (a) { a.fijo = false; if (S.abiertaAviso === a) cerrarTarjeta(true); recoger(a); }
    return !!(era || a || deP);
  }
  function hub(accion, extra) {
    var dd = w.ALMA && w.ALMA.destino ? w.ALMA.destino() : null, ses = null;
    try { ses = w.SAAuth && SAAuth.session ? SAAuth.session() : null; } catch (e) {}
    if (!dd || !dd.url) return Promise.resolve({ ok: false, error: "Sin conexión con el Hub." });
    return fetch(dd.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: accion, token: dd.token, session: ses }, extra || {})) })
      .then(function (r) { return r.json(); }).then(function (j) { if (w.SAAuth && SAAuth.checkResponse) SAAuth.checkResponse(j); return j || {}; })
      .catch(function () { return { ok: false, error: "No pude hablar con el Hub. Revisa la conexión." }; });
  }

  /* ── Lo que usa el inicio ── */
  function pintar(v, herramientas) {
    if (herramientas) S.h = herramientas;
    S.casa = true;   // la página dueña de arriba (el inicio): aquí vive también la Isla simulada libre (Decisión 069)
    var ap = medirAparato() ? aparato() : null;   // la isla virtual de un aviso no cambia la barra (Los 4 siguen ahí)
    if (!ap) { if (S.el && !S.virt) { S.el.hidden = true; marcar(); } if (!S.virt) horaSoltar(); S.v = v && v.ok ? v : null; return false; }
    armar();
    S.el.classList.toggle("sin4", !(v && v.ok));
    S.fila = !!(v && v.ok);   // Decisión 077: con Los 4 a la vista, la isla los lleva adentro (si cabe: REG.fila)
    if (!v || !v.ok) {
      /* sin Los 4: se van sus avisos; los de los demás (y el estado) siguen */
      S.v = null; S.cola = S.cola.filter(function (x) { return x.de !== "cuatro"; }); S.pend = S.pend.filter(function (x) { return x.de !== "cuatro"; });
      S.trabajaba = false; S.termino = null; S.falta = []; reposo();
      if (S.actual && S.actual.de === "cuatro") { limpiarT(); S.actual = null; cerrarTarjeta(true); S.el.classList.remove("avisa", "lleno"); verQue(); ponerForma(REG.forma(null, ap)); horaPoner(); despues(siguiente, ms(300)); }
      sentar(false, false);
      /* la Isla simulada se ve siempre, aunque no haya Los 4 (la barrita); la de verdad no necesita nada (la pinta iOS) */
      if (simulada()) { S.el.hidden = false; marcar(); S.el.style.setProperty("--i4-t", (ms(450) / 1000).toFixed(3) + "s"); if (!S.actual) ponerForma(REG.forma(null, ap)); }
      else if (!hayAlgo() && !anchaAhora()) { S.el.hidden = true; horaSoltar(); marcar(); }   // con la isla ancha (Decisión 157) se queda
      return true;
    }
    var antes = S.v; S.v = v;
    /* acaban de terminar (nadie trabaja y antes alguien sí): 30 s adentro de la isla grande, luego afuera (Decisión 062) */
    var trabajan = on() && (v.agentes || []).some(function (x) { return x && x.estado === "trabajando"; });
    if (S.trabajaba && !trabajan) S.termino = w.performance ? performance.now() : Date.now();
    if (trabajan) S.termino = null;
    S.trabajaba = trabajan; reposo();
    S.el.hidden = false; marcar();
    S.el.style.setProperty("--i4-t", (ms(450) / 1000).toFixed(3) + "s");
    S.el.style.setProperty("--c4-r", (ms(1000) / 1000).toFixed(3));
    S.el.classList.toggle("llena", !on());
    S.falta = REG.porChocar(S.falta, antes, v); S.estaba = {}; S.lee = true;
    S.falta.forEach(function (r) { var a = $q('.i4-u[data-r="' + r + '"] .i4-a'); try { S.estaba[r] = getComputedStyle(a).transform; } catch (x) {} });   // antes de vestir: de ahí sale, sin saltar
    vestir();
    esperar();
    Object.keys(S.respondido).forEach(function (r) { if (!REG.pide(agente(r))) delete S.respondido[r]; });
    /* lo que ya se resolvió sale del número (Decisión 198) */
    S.pend = S.pend.filter(function (x) { return x.de !== "cuatro" || (x.tipo === "apagados" ? !on() : on() && REG.pide(agente(x.rol)) && agente(x.rol).espera === x.espera); });
    S.cola = S.cola.filter(function (x) { return x.de !== "cuatro" || x.tipo !== "pide" || lugarPend(x) >= 0; });
    numeroPoner();
    /* lo que esperaba a Juan y ya no espera: la isla se recoge sola */
    if (S.actual && S.actual.de === "cuatro" && S.actual.fijo && !REG.pide(agente(S.actual.rol))) { S.actual.fijo = false; if (!S.abierta) recoger(S.actual); }
    if (!on()) { S.cola = S.cola.filter(function (x) { return x.de !== "cuatro" || x.tipo === "apagados"; }); if (S.actual && S.actual.de === "cuatro" && S.actual.tipo !== "apagados" && !S.abierta) recoger(S.actual); }   // «apagados con pendientes» se queda; Decisión 104 (docs/decisiones/104-los-4-no-se-apagan-con-trabajo.md)
    else { S.cola = S.cola.filter(function (x) { return x.tipo !== "apagados"; }); if (S.actual && S.actual.tipo === "apagados" && !S.abierta) { S.actual.fijo = false; recoger(S.actual); } }   // encendidos: ya retoman, el aviso se va
    if (!S.actual) { ponerForma(reposoForma()); sentar(false, !antes); var f = $q(".i4-f"); f.tabIndex = ap.tipo === "ipad" ? 0 : -1; f.setAttribute("aria-label", "Los 4 Fantásticos"); }
    /* solo entra lo que pide algo: el paso, el «terminó» y el «se trabó» los cuentan Los 4 con su movimiento y su aro (Decisión 198) */
    encolar(REG.avisosDe(antes, v).filter(function (a) { return a.fijo; }).map(function (a) { a.de = "cuatro"; a.quien = NOMBRE[a.rol]; return a; }));
    S.lee = false; chocar(); S.estaba = {};
    return true;
  }

  /* la casa de la isla (el inicio: <html data-isla-casa>): la Isla simulada sale al cargar, aunque nadie haya entrado ni
     haya Los 4 (Decisión 069) */
  if (d.documentElement.hasAttribute("data-isla-casa")) {
    var casaYa = function () { if (!S.casa) pintar(null); };
    if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", casaYa); else casaYa();
  }

  function puedeBuscar() {
    if (!S.el || S.el.hidden || S.el.getAttribute("data-ve") !== "los4" || !S.ap || quieto() || S.busca || !REG.ENTREGA) return false;
    var u = $q('.i4-u[data-r="coordinador"]');
    return !!u && !u.classList.contains("dentro");
  }

  w.AlmaIsla = {
    /* ¿Vive la isla en este aparato? (iPhone con isla o iPad, con la página debajo de la barra de estado) */
    activa: function () { return !!aparato(); },
    pintar: pintar,
    /* LA ENTRADA de cualquier parte de la app (arriba, en la cabecera, cómo se usa). Con «rol» de uno de Los 4, el aviso
       es de ellos (lo usan el banco y las pruebas). Devuelve el id del aviso, o false si en este aparato no hay isla. */
    avisar: function (x) {
      if (!x) return false;
      if (!aparato() && x.virtual && !x.rol) { armar(); S.virt = true; if (!aparato()) S.virt = false; }   // la isla virtual, solo para este aviso
      if (!aparato()) return false; armar();
      var a = ROLES.indexOf(x.rol) >= 0 ? { id: "x" + (++S.n) + "-" + Date.now(), de: "cuatro", rol: x.rol, quien: NOMBRE[x.rol], tipo: x.tipo || "termino", etiqueta: x.etiqueta == null ? "" : String(x.etiqueta), texto: String(x.texto || ""), fijo: !!x.fijo, adjunto: REG.adjuntoDe(x.adjunto) } : deOtro(x);
      if (!a) return false;
      if (S.cola.some(function (y) { return y.id === a.id; }) || (S.actual && S.actual.id === a.id)) return a.id;
      S.el.hidden = false; marcar(); encolar([a]); return a.id;
    },
    /* un estado, tres casos (Decisión 198); el mismo id lo cambia en su lugar; null lo quita:
         · Alma misma o algo en vivo (sigue: «● En vivo»): se queda a la vista mientras dure.
         · avance: [{ rol, atorado }]: no escribe nada; enciende a Los 4 (dicho: lo mismo en palabras, para VoiceOver).
           Con linea: { quien, texto, pasos, tocar }, la isla se ensancha con los puntos de ese trámite (Decisión 124).
         · lo demás pide algo: su palabra unos 10 s y al número junto a Los 4, hasta que quien lo puso lo quite. */
    estado: function (x) {
      if (x == null) return S.estado ? quitar(S.estado.id) : false;
      if (!aparato()) return false; armar();
      if (x.avance) { S.avanceId = String(x.id || "avance"); avanzar(x); return S.avanceId; }
      var a = deOtro(Object.assign({}, x, { fijo: true })); if (!a) return false;
      if (!REG.seQueda(a)) { S.el.hidden = false; marcar(); encolar([a]); return a.id; }
      var antes = S.estado; S.estado = a; S.el.hidden = false; marcar();
      if (antes && S.actual === antes) {
        if (antes.id === a.id) { S.actual = a; if (S.abiertaAviso === antes) S.abiertaAviso = a; ponerForma(llenarLinea(a)); verQue(); sentar(S.el.getAttribute("data-ve") === "texto", false); }   // de escucha a acompaña: Los 4 y la hora también
        else recoger(antes);
      } else siguiente();
      return a.id;
    },
    quitar: quitar,
    /* De quién es el estado fijo ahora («alma», «progreso»…; "" si no hay): quien pone el suyo no le quita el lugar a otro
       (Fijar en la Isla, js/progreso-isla.js; Decisión 100 (docs/decisiones/100-progreso-de-cada-pedido.md)) */
    estadoDe: function () { return S.estado ? String(S.estado.id || "") : ""; },
    /* Dónde va la roca de Alma en la isla («escucha» o «acompana»): { x, y, d } en px, o null si aquí no hay isla. sa-nav la
       manda ahí al minimizarse (el viaje termina justo en su lugar) y de ahí sale al traerla grande. */
    /* El lado de afuera que pide una pantalla (Decisión 062: cerca de lo que trabajan): «izquierda», «derecha», «debajo»,
       un elemento o un punto { x, y } de la página (su tercio de la pantalla); null lo suelta y vuelven a elegir solos. Se
       aplica al pintar (sin relojes). Devuelve el lado o null. */
    cerca: function (x) {
      var l = x == null || x === false ? null : REG.LADOS.indexOf(x) >= 0 ? x : null;
      try { if (!l && x && x.getBoundingClientRect) { var b = x.getBoundingClientRect(); l = REG.ladoCerca(w.innerWidth, { x: b.left + b.width / 2, y: b.top + b.height / 2 }); } else if (!l && x) l = REG.ladoCerca(w.innerWidth, x); } catch (e) { l = null; }
      S.cerca = l;
      if (S.v && S.el) pintar(S.v);
      return l;
    },
    lugarAlma: function (t) { var ap = aparato(); if (!ap) return null; var a = { alma: t || "escucha" }; return REG.rocaEn(REG.forma(a, ap, {}), ap); },
    tocar: function () { tocar(); },
    /* La Isla simulada (Decisión 069): cuál hay aquí («verdad», «simulada» o "") y la guardia a mano (vuelve). cortar es
       para el banco y las pruebas: corta todo a medio morph, como si iOS congelara la página (sin animación ni recogida
       pendiente), y la guardia la devuelve a la barrita. */
    cual: function () { var ap = aparato(); return ap ? ap.es || "verdad" : ""; },
    /* Una pantalla de la app tapa el inicio (true) o ya se fue (false): la manda alma-app (Puente, IslaTapada en
       FranjaReglas). Tapada, la isla de la página no se ve (nada borroso debajo del vidrio ni detrás de la hora de iOS);
       al destaparse vuelve tal cual y la hora se manda otra vez. Decisión 142 */
    tapada: function (x) {
      var t = !!x; if (S.tapada === t) return t;
      S.tapada = t; if (!S.el) return t;
      verQue(); horaPoner(true); acomodar(); if (!t) { vuelve(); despues(siguiente, ms(300)); }   // lo que llegó tapado sale ahora
      return t;
    },
    vuelve: function () { vuelve(); },
    /* La batería y la señal que manda alma-app (Puente, Alma/IslaAparato.swift): { bateria 0..100, cargando, senal 0..3 }.
       Con ellas, en el inicio del iPhone la isla se ensancha y las muestra adentro, sin la hora de iOS; null las quita y
       todo vuelve a como era. Devuelve si la isla ancha se ve. Decisión 211 (docs/decisiones/211-la-barra-real-del-iphone.md): reemplazó a la 157, que ya no se pinta en el iPhone de pie */
    aparato: function (x) {
      var antes = S.casa && S.ap ? anchaAhora() : null;
      S.dat = REG.aparatoDatos(x);
      if (!S.el || !S.ap || !S.casa) return false;   // solo el inicio (la casa) la ensancha; las demás páginas, como antes
      var an = anchaAhora(), igual = !!an === !!antes && (!an || (an.juntas === antes.juntas && an.forma.w === antes.forma.w));
      if (S.el.hidden && an) { S.el.hidden = false; marcar(); }
      /* solo si la isla ancha aparece, se va o cambia de ancho se vuelve a sentar todo; si no, solo su dibujo (al volver al
         inicio la app lo manda otra vez y Los 4 no se cortan a medio vuelo) */
      if (!igual && !S.actual && !S.abierta) { ponerForma(reposoForma()); sentar(false, false); } else { aparatoPintar(); horaPoner(); }
      return !!an;
    },
    /* LA ENTREGA A LOS 4 (Juan, 18-dic-2026, eligió C: «El Coordinador baja a buscarlo»). puedeBuscar: ¿se ve el
       Coordinador en su casa, listo para bajar? buscar({ x, y, tinte, recoge }): baja con el vuelo Weebo hasta (x, y),
       llama recoge() (el inicio apaga el anillo), se cuelga el destello de su tinte y sube a su casa. Promise<boolean>:
       false si no pudo o si la isla se tapó en medio (vuelve a su casa igual: nunca se queda abajo).
       Decisión 128 (docs/decisiones/128-camino-del-pedido-en-las-orbitas.md) */
    puedeBuscar: puedeBuscar,
    buscar: function (o) {
      return new Promise(function (listo) {
        o = o || {};
        if (!puedeBuscar() || !isFinite(o.x) || !isFinite(o.y)) { listo(false); return; }
        var u = $q('.i4-u[data-r="coordinador"]'), L = REG.LOS4, A = REG.ARCHIVAR, fin = false, tope = 0;
        /* vuelve a su casa (o adentro, si llegó un aviso con texto: Decisión 142) y la promesa se cierra una sola vez */
        var casa = function () { S.busca = null; try { sentar(!!S.actual && S.el.getAttribute("data-ve") === "texto", false); } catch (e) {} };
        var termina = function (ok) {
          if (fin) return; fin = true; clearTimeout(tope);
          if (S.busca) casa();
          if (!ok) { u.classList.remove("lleva", "suelta"); listo(false); return; }
          /* llegó: el destello se apaga en su mano (Los 4 lo reciben, recibe_ms) */
          u.classList.add("suelta");   // se apaga con el reloj de la isla (--i4-t × .45 = ms(ARCHIVAR.recibe_ms))
          setTimeout(function () { u.classList.remove("lleva", "suelta"); }, ms(A.recibe_ms));
          listo(true);
        };
        var paso = function (f) { return function () { if (fin) return; try { f(); } catch (e) { termina(false); } }; };
        try {
          S.busca = true; esperar();
          tope = setTimeout(function () { termina(false); }, ms(3 * L.sale_ms + REG.ENTREGA.agarra_ms));   // nunca se queda abajo
          volar(u, ROLES.indexOf("coordinador"), { x: o.x, y: o.y }, 1, 0);
          setTimeout(paso(function () {
            if (!S.el || S.el.hidden || S.el.getAttribute("data-ve") !== "los4") { termina(false); return; }   // se tapó en medio
            u.style.setProperty("--i4-lleva", o.tinte || "#fff"); u.style.setProperty("--i4-punto", A.punto + "px"); u.classList.add("lleva");
            if (o.recoge) o.recoge();
            setTimeout(paso(function () {
              casa();   // sube a su casa desde donde está (volar sale de donde va)
              setTimeout(paso(function () { termina(true); }), ms(L.sale_ms));
            }), ms(REG.ENTREGA.agarra_ms));
          }), ms(L.sale_ms));
        } catch (e) { termina(false); }
      });
    },
    cortar: function () {
      var f = $q(".i4-f"); if (!f) return false;
      try { var b = f.getBoundingClientRect(); f.getAnimations().forEach(function (an) { an.cancel(); }); f.style.left = b.left + "px"; f.style.top = b.top + "px"; f.style.width = (b.width * 1.12) + "px"; } catch (e) {}
      limpiarT(); S.anim = null; guardia(ms(1000)); return true;
    }
  };
})(window, document);
