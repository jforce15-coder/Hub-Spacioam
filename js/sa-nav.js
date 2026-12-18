/* Spacio AM · Menú de navegación compartido (oct 2026)
   ---------------------------------------------------------------------------
   UN solo archivo para todas las apps del equipo. Se carga desde el Hub:
       <script src="https://hub.spacioam.com/js/sa-nav.js"></script>
   y cada app lo monta con sus propias pantallas:

     SANav.mount({
       app: "epi",                                   // hub | hola | epi | grow | mi | docs
       home: { k: "dash", l: "Dashboard" },          // pantalla principal de la app (botón central)
       items: [ { k: "form", l: "Formulario", icon: "edit", badge: 0 }, … ],   // 4 caben; más → «Más»
       current: "dash",                              // pantalla actual
       onNavigate: function (k) { … },               // la app cambia de pantalla
       apps: ["hub","epi"] | null,                   // apps permitidas; null = las lee de la sesión
       appBadges: { hola: 2 }                        // opcional; si no, lee las cookies sa_noti_<app>
     });
     SANav.update({ current: "sched", items: [...] });   // al cambiar de pantalla o de contadores
     SANav.hide(true|false);  SANav.unmount();

   Estados: 1 círculo · 2 barra con las pantallas (las opciones) · 3 abanico de apps · 4 barra + abanico.
   Al abrir una app de Spacio AM (llegar de fuera, no cambiar de pantalla adentro) la roca empieza en el estado 2, abajo
   al centro (Juan, 26-nov-2026). Un toque (saNavToque): en 1 abre las opciones (sin opciones: fuera del inicio va al
   inicio) · en 2 vuelve a 1. Ningún toque simple lleva al Hub. Doble toque (saNavDoble) = subir un nivel en la jerarquía
   Hub → web app (p. ej. Hola) → sus páginas: en una página va al inicio de la app; en el inicio de la app, al Hub; en el
   inicio del Hub (la cima) abre el abanico de conversaciones relevantes, con «Apps» para el abanico de apps (#1102 T3).
   Mantener (fuera de una llamada) abre la rueda: Alma, Claudio, Maricarmen, Creator o Mover, según el lugar y la persona
   (Hub #1209 T6); «Mover» lo lleva a una de las 8 posiciones. En la llamada, mantener sigue igual. Lo de adentro de la pantalla
   (openSub): tocar en la barra la opción de la pantalla actual, o mantenerla y deslizar hacia el centro.
   Tutoriales (js/sa-tutoriales.js): el video del botón roca se reproduce solo, en pantalla completa, hasta que
   se ve; después queda en el «?» flotante del costado. cfg.tutoriales: función (centro propio, sin «?») o false.
   La posición se comparte entre apps (cookie .spacioam.com). Los huéspedes no lo ven:
   solo lo montan las pantallas del equipo.
   --------------------------------------------------------------------------- */
(function (w, d) {
  "use strict";
  if (w.SANav) return;
  /* Llegada desde otra app con Alma (#sa_portal=<posición>): la pantalla se cubre ya con el color de la página
     (el mismo blanco de carga) y se quita el parámetro de la URL; el resto lo hace llegada() al montar el menú. */
  var LLEGADA = null;
  try {
    var mh = location.hash.match(/(^#|&)sa_portal=([a-z]{2})(?=&|$)/);
    if (mh) {
      LLEGADA = { a: mh[2] };
      var nh = location.hash.replace(/(^#|&)sa_portal=[a-z]{2}(?=&|$)/, "$1").replace(/^#&/, "#").replace(/&&/, "&").replace(/&$/, "");
      try { history.replaceState(history.state, "", location.pathname + location.search + (nh === "#" ? "" : nh)); } catch (e) {}
      var cs0 = d.createElement("style"); cs0.textContent = 'html.san-llegando::after{content:"";position:fixed;inset:0;z-index:2147483500;background:#FAFAFA;transition:opacity .4s ease}html.san-llegando.san-fin::after{opacity:0}';
      (d.head || d.documentElement).appendChild(cs0); d.documentElement.classList.add("san-llegando");
      setTimeout(function () { var h = d.documentElement; if (h.classList.contains("san-llegando")) { h.classList.add("san-fin"); setTimeout(function () { h.classList.remove("san-llegando", "san-fin"); }, 420); } }, 4000);   // si el menú no llega a montarse
    }
  } catch (e) {}

  var HUB = "https://hub.spacioam.com";
  var APPS = [
    { k: "hub", n: "Hub", desc: "Centro", url: "https://hub.spacioam.com" },
    { k: "hola", n: "Hola", desc: "Huéspedes", url: "https://hola.spacioam.com" },
    { k: "epi", n: "Epi", desc: "Operación", url: "https://epi.spacioam.com" },
    { k: "grow", n: "Grow", desc: "Proyectos", url: "https://grow.spacioam.com" },
    { k: "mi", n: "Mi", desc: "Finanzas", url: "https://mi.spacioam.com" },
    { k: "docs", n: "Docs", desc: "Contratos", url: "https://docs.spacioam.com" }
  ];
  /* La bocina de «Solo texto» en la llamada dentro del chat (chatLlamada): con voz · callada. */
  var P_VOZ_SI = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    P_VOZ_NO = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>';
  var P = {
    edit: '<path d="M14 4h-7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/><path d="M17.5 3.5l3 3L12 15l-4 1 1-4z"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    star: '<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8z"/>',
    coins: '<ellipse cx="9" cy="7" rx="5.5" ry="2.6"/><path d="M3.5 7v4c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6V7"/><path d="M9.5 16.2c.9 1.3 3 2.2 5.5 2.2 3 0 5.5-1.2 5.5-2.6v-4c0-1.2-1.8-2.2-4.3-2.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
    chat: '<path d="M20 12a8 8 0 0 1-11.7 7.1L4 20l1-4A8 8 0 1 1 20 12z"/>',
    check: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.2l2.4 2.4 4.8-5"/>',
    user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.3 7.5-5.3s6.3 1.7 7.5 5.3"/>',
    home: '<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5H9v5.5H5.5A1.5 1.5 0 0 1 4 19z"/>',
    dash: '<rect x="3.5" y="3.5" width="7" height="9" rx="2"/><rect x="13.5" y="3.5" width="7" height="5" rx="2"/><rect x="3.5" y="15.5" width="7" height="5" rx="2"/><rect x="13.5" y="11.5" width="7" height="9" rx="2"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>',
    list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1"/><circle cx="4.8" cy="12" r="1"/><circle cx="4.8" cy="17.5" r="1"/>',
    help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6"/><circle cx="12" cy="16.9" r=".7"/>',
    more: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
    bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
    review: '<path d="M4 5.5h16v10H9l-5 4z"/><path d="M12 8l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>',
    door: '<path d="M6 20.5V4.5l9-1.5v18"/><path d="M15 4.5h3.5v16H4"/><circle cx="12" cy="12.5" r=".8"/>',
    task: '<path d="M9 5h10M9 12h10M9 19h10"/><path d="M3.8 5.2l1.3 1.3 2.2-2.4M3.8 12.2l1.3 1.3 2.2-2.4M3.8 19.2l1.3 1.3 2.2-2.4"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    doc: '<path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5M8.5 13h7M8.5 16.5h5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16.5 6.5l2.5 2.5"/>',
    users: '<circle cx="9" cy="8.5" r="3.4"/><path d="M2.8 19.5c1-3.2 3.4-4.8 6.2-4.8s5.2 1.6 6.2 4.8"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 6.1M17.6 14.9c1.8.6 3.1 2.1 3.6 4.6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/>',
    wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 0-2-2z"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>'
  };
  /* Lo que el «+» → «Archivo» del chat de Alma acepta (#544), por extensión: el iPhone a veces no dice el tipo. */
  var DOC_EXT = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", doc: "application/msword",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel", csv: "text/csv", txt: "text/plain",
    mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", amr: "audio/amr" };
  var DOC_ACCEPT = Object.keys(DOC_EXT).map(function (e) { return "." + e; }).join(",") + ",application/pdf,audio/*,image/*";
  /* Una sola roca (Hub #1067): todos los números de la roca (material, halo, pulso, gelatina, resortes, sombras, tamaños,
     logo y destello) salen de ds/tokens/roca.json. sa-nav se carga suelto en otros dominios: el bloque de abajo lo escribe
     tools/roca-generar.js (y el mismo script escribe RocaTokens.swift de la app). Nunca cambies un número aquí a mano. */
  /* ROCA: GENERADO por tools/roca-generar.js desde ds/tokens/roca.json; no lo edites a mano. */
  var ROCA = {"version":1,"material":{"alabastro":{"centro":[0.4,0.34],"paradas":[["#F7F5F2",0],["#EFECE8",0.42],["#E3DFDA",0.78],["#D3CEC8",1]]},"esfera":{"centro":[0.4,0.34],"paradas":[["#FBFAF8",0],["#F1EEEA",0.45],["#E4DFD9",0.8],["#D3CDC6",1]],"_":"las esferas, proyectos y satélites del inicio: no son roca, pero llevan su material (var(--san-esfera))"},"grano":{"opacidad":0.9,"tam_px":120},"borde":{"centro":[0.36,0.3],"brillo":[[0.28,0],[0,0.4]],"sombra":[[0,0.46],[0.045,0.74],[0.1,1]]},"luz":{"_":"El brillo interno de la roca (Juan, 4-dic-2026: «el glow interno del botón roca está muy fuerte… muy naranja… un poquito más blanco, pero siempre con un tono anaranjado» y «nunca los glow internos van a ser adicionales: siempre el del botón roca, el oficial»). Uno solo: la capa san-st-lit de piedraHTML (en la app, el brilloInterno de RocaAlma). nucleo: su centro (blanco cálido); tinte: su color de reposo (melocotón claro, no naranja saturado); fuerza: cuánto se ve (multiplica toda su luz; antes era 1). Nadie más pinta luz dentro de la roca: una expresión (cara.expresiones, su color luz) solo lo tiñe con rocaBrillo: el tinte toma su color en la medida de la expresión, el núcleo en tine_nucleo de eso, y sube luz_k × expresion; al terminar vuelve a su color de reposo con un fundido de fundido_ms. Lo revisa .github/una-roca.js (paso 8).","nucleo":["#FFF8EC","#FFF6E8","#FFF4E4"],"tinte":["#F6BE9A","#F9CDB0","#FBDCC6"],"fuerza":0.62,"tine_nucleo":0.55,"expresion":0.8,"fundido_ms":450,"reposo":0.06,"llamada":0.32,"suelta":0.32,"portal":0.55,"chat":0.5,"boton":0.12}},"halo":{"estados":{"alma":[["#8FA5C8",0],["#B8B6C8",0.3],["#E9826A",0.56],["#E3A47F",0.74],["#A98C93",1]],"claudio":[["#FFB25E",0],["#FF9A3C",0.34],["#F5821F",0.66],["#E66A0E",1]]},"esferas":{"proposito":[["#F2B08F",0],["#E9826A",0.55],["#C9705E",1]],"relaciones":[["#F0C4C3",0],["#D99AA0",0.55],["#B06F7A",1]],"finanzas":[["#C3D9B8",0],["#8FB38C",0.55],["#5F8A5E",1]],"health":[["#F3CDA6",0],["#E3A47F",0.55],["#C47E52",1]],"comunidad":[["#C2D0E6",0],["#8FA5C8",0.55],["#5F7BA8",1]],"espiritualidad":[["#D5D1EA",0],["#A9A4CC",0.55],["#7C76A8",1]]},"anillo":{"afuera":0.047,"banda":0.029,"banda_min_px":1.2,"borde":0.0053},"brillo":{"afuera":0.505,"paradas":[[0,0.547],[0.9,0.463],[0.55,0.316],[0.2,0.158],[0,0]]},"opacidad":{"reposo":0.5,"suelta":0.42,"portal":0.9,"chat":0.5,"reducir":0.5,"respira":[0.64,1.36]},"tine":{"_":"Un solo halo (Juan, 4-dic-2026: «implementemos los de un solo halo para los avisos»). El halo de afuera es uno: el brillo (san-st-glow) y su anillo (san-st-ring) con el degradado de su estado (estados.alma, estados.claudio o la esfera). Quien quiera cambiarlo (una expresión, un aviso) no pinta otra capa: lo tiñe y le sube la luz con rocaHalo; las fuentes se mezclan en este orden (la última queda encima: el aviso sobre la expresión; un modo de la pantalla, como el Modo Alice, sobre la fase del día; el temporizador del Joule encima del modo y debajo de la expresión) y, sin ninguna, vuelve a su color de reposo. mas_max: lo más que todas juntas le suben a su luz (en unidades de --halo). Lo revisa .github/una-roca.js (paso 9).","orden":["fase","modo","temporizador","expresion","aviso"],"mas_max":0.9},"temporizador":{"_":"El halo temporizador (Juan, 12-dic-2026, banco «Halo de Joule»: eligió C · Anillo con manecilla). Mientras el Joule cocina, el MISMO halo dice cuánto falta: la fuente «temporizador» de rocaHalo lo tiñe y su brillo y su anillo se recortan en un arco que empieza a las 12 y se acorta en el sentido del reloj (rastro: lo que se ve de lo ya gastado; pluma_grados: su borde suave). El arco se desliza (deslizar_ms), nunca salta. Colores: calma hasta los últimos tibio_desde_s; de ahí se entibia de corrido hasta el coral del último minuto (tramos). C: una manecilla (un punto claro en la punta del arco, mano) y los minutos junto a Alma. Al terminar el arco se cierra (llenar_ms) y el halo late en coral (fin; latido_s, menos de una vez por segundo) hasta que se para la alarma; sin señal se pone gris y parpadea lento sin dejar de contar; calentando el agua, sube desde abajo como una marea (agua). coccion: la pantalla de cocción (el zoom lentísimo de la foto, ida y vuelta, y cuánto se ven Parar y Volver). fin_oro: el fin de la cocción «B · Pan de oro» (Juan, 12-dic-2026): hojas de oro que caen detrás de Alma con su peso (la cuenta de AlmaFisica: a = g − arrastre/masa · v·|v|), la luz cálida, Alma se alegra, se encoge y baja a su esquina y entra el platillo (la foto final, Decisión 043). Con reducir movimiento: quieto; dice el tiempo con el arco o el color. Lo usan SANav.rocaTemporizador (js/sa-nav.js) y js/alma-coccion.js; lo revisa .github/coccion-elegida.js.","tine":0.92,"fuerza":0.55,"rastro":0.16,"pluma_grados":36,"deslizar_ms":700,"llenar_ms":900,"tibio_desde_s":600,"tramos":[{"k":"calma","colores":["#E8ECF9","#D5D1EA","#F3CDA6","#D5D1EA","#DCE2F6"]},{"k":"cinco","hasta_s":300,"colores":["#F3CDA6","#F2B08F","#E3A47F","#F2B08F","#F3CDA6"]},{"k":"ultimo","hasta_s":60,"colores":["#F2B08F","#E9826A","#C9705E","#E9826A","#F2B08F"]}],"fin":["#E9826A","#F2876F","#C9705E","#F6A07A","#E9826A"],"latido_s":1.2,"latido_luz":0.22,"sin_senal":{"colores":["#C9C5C1","#B4AFAA","#A7A29D","#B4AFAA","#C9C5C1"],"periodo_s":2.4,"piso":0.35},"agua":{"colores":["#E8ECF9","#C2D0E6","#BCC6E8","#C2D0E6","#DCE2F6"],"pluma":0.12},"mano":{"tam":0.075,"aclara":0.45},"coccion":{"zoom":[1.08,1.2],"zoom_s":90,"controles_ms":4000},"fin_oro":{"espera_ms":1800,"celebra_ms":2900,"encoge_ms":380,"pasa_ms":1150,"hojas":44,"masa":1,"arrastre":0.08,"vaiven":9,"vaiven_hz":0.9,"giro":260,"solidas":0.3,"g":3400,"ref":844,"margen":24,"escalon_s":1.1,"azar_s":0.08,"chico":{"frac":0.13,"min":44,"max":72,"margen":16},"platillo":{"toma_s":7,"zoom":[1.04,1.17],"paneo":2.4},"frase":"¡Lista! Quedó en su punto."}},"modos":{"_":"El halo de un modo de la pantalla (Juan, 12-dic-2026: «vamos a cambiar el halo de alma para que sea un color azul marino oscuro»). Es el MISMO halo: la fuente «modo» de rocaHalo lo tiñe con los 5 colores del modo (SANav.haloModo(nombre, k), k de 0 a 1); sin modo, vuelve al de su fase. «_noche»: el mismo modo sobre el cielo de noche, un poco más claro para que se vea. Modo Alice (traducción en vivo en el inicio): azul marino oscuro, principal #13284D.","alice":["#2C4A80","#1B3560","#13284D","#0E1F3D","#1A2E57"],"alice_noche":["#5D7DB4","#40609A","#2C4A80","#22396A","#34508A"]},"fases":{"_":"El brillo de Alma por fase del día (Juan, 11-dic-2026, banco «Menú único y cielo por hora»: «día = los colores actuales; amanecer, atardecer y noche varían, como los colores del menú»). El anochecer (Juan, 12-dic-2026, Decisión 041): sacado de su foto del cielo a las 6 p.m. (pizarra, lavanda, rosa y crema), más intenso que el cielo para que Alma resalte. Es el MISMO halo: la fuente «fase» de rocaHalo (la de más abajo) lo tiñe con los 5 colores de su fase; el Día no lo tiñe (estados.alma tal cual). La fase sale de SAVidrio.fase (js/sa-nav.js) y en cada borde se mezcla con su fundido. Al abrir, el halo de siempre (el paquete de inicio) y a los espera_ms pasa a su fase en fundido_ms. Decisión 035.","espera_ms":4000,"fundido_ms":9000,"pasos":12,"amanecer":["#A9B6E6","#D7B8DC","#F2B3B9","#F8C7B0","#C8B5DA"],"atardecer":["#E58DB4","#EC94AA","#F2876F","#F6A07A","#E98AA4"],"anochecer":["#6F7CC6","#A48CD2","#E896B0","#F2C27E","#9A84CA"],"noche":["#DCE2F6","#BCC6E8","#9EABD9","#C6CEEC","#E8ECF9"]}},"pulso":{"ciclo_s":3.6,"curva":"(1-cos)/2","quieta":-0.03,"llamada":0.02,"halo_en_fase":true},"gelatina":{"resorte_s":0.34,"amortiguacion":0.36,"tope":0.2,"piso":-0.025,"rebote_tope":-0.3,"rebote_piso":-0.4,"bamboleo_s":0.24,"bamboleo_amortiguacion":0.22,"bamboleo_max":0.09,"aplasta":0.85,"pico":0.16,"pico_ms":150,"golpe":1.7,"golpe_bamboleo":3.2,"estira":9,"sube":0.55,"baja":0.1,"lenta":0.04,"envolvente":0.15,"nivel":2.6,"halo_voz":2.2,"luz_voz":1.6},"resortes":{"seguir":[0.5,0.8],"pegarse":[0.25,1],"abrir":[0.74,0.72,0.66],"minimizar":[0.62,0.82,0.8],"chat":[0.6,0.78,0.76,0.7],"inicio":[0.7,0.8,0.72],"levantar":[0.4,0.85],"soltar":[0.55,0.8],"comio":[0.7,0.72,0.07],"boton":"cubic-bezier(.3,1.25,.55,1)","boton_s":0.55,"apretar":0.93,"alzar":1.07},"sombras":{"color":"#463228","lejos":{"y":0.158,"blur":0.232,"spread":-0.095,"alfa":0.45},"cerca":{"y":0.042,"blur":0.074,"spread":-0.032,"alfa":0.18},"min_d":24,"max_d":600,"fuerza":{"desde_d":74,"hasta_d":270,"min":0.6,"max":1}},"tamanos":{"inicio":{"min":190,"max":270,"ancho":0.66,"alto":0.4},"llamada":180,"tarjeta":96,"portal":140,"salud":150,"lista":84,"boton":74,"bandeja":46,"alice":230,"encajada":38,"chat":38,"mapa":34,"minimapa":18},"anclas":{"inicio":[0.5,0.42],"llamada":[0.5,0.44],"posiciones":["tl","tc","tr","ml","mr","bl","bc","br"],"esquina":"br","arriba":"tc","pie_chat":"san-send"},"viajes":{"_":"La roca viaja por la línea (Hub #1209, docs/specs/roca-lenguaje-corporal.md §2-§4): en cada cambio de tema un punto en el sentido del reloj; al despedirse, a casa paso a paso. grande: «achica» (sale del centro al tamaño botón y lo recupera al volver) o «quieta» (no viaja mientras está grande). Cómo viaja (rocaEstiloPara): con Claudio, claudio; si el tema de la conversación está en temas, temas[tema] = [[estilo, peso]…]; si no (general), estilos[energía] = [[estilo, peso]…]. Los ms son a energía 0; energia.rapidez los acorta y energia.alto sube el vuelo del viaje. ms_paso: px_paso por paso, entre pasos_min y pasos_max. choque: al llegar, prob[energía] de ir a la pared más cercana, aplastarse y volver, solo con los temas de choque.temas. En la llamada (Hub #1212): un cambio de tema es una frase de cambio (rocaCambioDeTema), un tema nuevo (otra categoría de rocaTema) o un tablero de tema nuevo; entre viaje y viaje de tema, al menos tema_min_ms (rocaTemaEspera). Con el tablero de la llamada (SANav.escena con libres) viaja solo por esos lugares y vuelve a su lugar del tablero (rocaSiguienteLibre). Flote (rocaFlotePx): energia.flote_pct del diámetro, nunca menos de energia.flote_px; cada llamada empieza con energia.inicio.","grande":"achica","plano":{"_":"Juan, 4-dic-2026: «que Alma se quede en 2 dimensiones: que no se aleje ni se acerque». Al viajar, la roca nunca cambia de tamaño mientras se mueve: si tiene que achicarse (sale del centro) lo hace en su lugar antes de salir, y si tiene que crecer (llega al centro) lo hace en su lugar al llegar; cambio_ms es lo que dura ese cambio quieta.","cambio_ms":320},"estilos":[[["carril",0.75],["flotar",0.25]],[["carril",0.4],["zancada",0.3],["globo",0.3]],[["carril",0.15],["oruga",0.425],["zancada",0.425]],[["revoloteo",1]]],"temas":{"salud":[["globo",1]],"familia":[["sereno",1]],"fe":[["sereno",1]],"bienestar":[["sereno",1]],"crecimiento":[["sereno",1]],"serio":[["carril",0.85],["flotar",0.15]]},"claudio":"correteo","flotar":{"ms":1300,"ms_px":1.1,"alto":7,"arco":14,"inclina":8,"asienta":0.04},"carril":{"ms_tramo":520,"ms_extra":360,"agacha":3,"pasa":6,"frena":2,"inclina":8,"estira":0.06,"cola":true},"oruga":{"ms":1500,"ms_px":1.2,"asoma":6,"duda":14,"pasos":10,"tropiezo":4,"mece":3,"timida":3,"estira":0.08,"asienta":0.05},"globo":{"ms":2200,"ms_px":1.6,"mece":7,"bota":3,"vaivenes":4,"infla":0.05},"zancada":{"ms_paso":520,"ms_extra":700,"px_paso":90,"pasos_min":2,"pasos_max":4,"alto":16,"mira":9,"inclina":6},"sereno":{"ms":2800,"ms_px":1.8,"mece":10,"vaivenes":3,"alto":6,"inclina":4,"respira":0.045,"respira_ms":2400,"onda":{"anillos":2,"ms":2200,"separa_ms":520,"desde":0.9,"hasta":2.3,"alfa":0.28,"grosor":1.5}},"revoloteo":{"ms":1100,"ms_px":0.9,"alto":60,"rizo":16,"rizo_alto":12,"aleteo":3,"aleteos":12,"inclina":10},"correteo":{"ms_paso":70,"ms_extra":420,"px_paso":16,"pasos_min":6,"pasos_max":30,"alto":5,"inclina":4,"toc":4,"toc2":3},"choque":{"ms":1150,"prob":[0,0.15,0.35,0.6],"temas":["general"],"espera_ms":250,"atras":6,"vuelve":5,"aplasta":0.76,"estira":1.16,"max_px":140},"cola":{"px":70,"ms":260,"alfa":0.3},"colgar":{"_":"Al colgar (Juan, 5-dic-2026: «presioné el botón roca para cerrar. Primero el botón roca cambió de posición repentinamente, cosa que no debería pasar»). En la llamada, tocar la roca la cuelga (si la página no le dio otra cosa que hacer, como plegar el tablero); la roca se queda donde estaba y vuelve a su lugar con su viaje (estilo, con rocaViaje y rocaTrayecto, nunca con un resorte rápido). Mientras la llamada sigue y hasta ventana_ms después de colgar, cualquier cambio de lugar que pida la página (SANav.escena: el tablero que se va, la pestañita) también es ese viaje. Un toque a la roca hasta gracia_ms después de colgar no hace nada (era para colgar: no abre las esferas ni otra llamada). max_px_cuadro: lo más que se mueve entre dos cuadros de 60 por segundo al colgar (lo mide .github/colgar-roca-navegador.js).","estilo":"flotar","ventana_ms":6000,"gracia_ms":1500,"max_px_cuadro":16},"pausa_casa_ms":450,"pausa_tema_ms":350,"tema_min_ms":20000,"energia":{"alto":[1,1.2,1.4,1.6],"rapidez":[1,1.1,1.2,1.35],"flote_px":[2,3,4,5],"flote_pct":[0.015,0.02,0.025,0.03],"flote_s":[3.4,2.9,2.5,2.1],"inicio":1}},"gestos":{"_":"Los gestos de la roca (Hub #1209 T3, docs/specs/roca-lenguaje-corporal.md §5-§6): cortos, sobre el cuerpo y sin moverse de su punto; se leen en el teléfono de lo que dicen Alma y la persona (rocaGesto) y su curva (rocaGestoCurva) empieza y termina en neutro. ms: cuánto dura; px a la roca botón (más grande, hasta el doble); luz: cuánto sube el brillo y el halo; flote: cuánto flota mientras dura (1 = igual). color: la esfera de halo.esferas que tiñe su reacción; palabra: la de la reacción (sin palabra, no hay reacción). Un gesto a la vez: el nuevo reemplaza al viejo solo si este pasó cambia_desde (la mitad). reaccion: la tarjetita aparte, solo con energía ≥ energia_min o en los de siempre; nunca con reducir movimiento, en el chat ni con un GIF a la vista; a hueco_px o más de la roca y del subtítulo; la sigue con sigue (por cuadro) y se va sola a los ms.","cambia_desde":0.5,"mezcla_ms":160,"reaccion":{"ms":2600,"energia_min":2,"siempre":["nopudo"],"hueco_px":12,"aire_px":8,"sigue":0.12,"alto":28,"opacidad":0.94},"saluda":{"ms":900,"alto":10,"inclina":8,"luz":0.5,"color":"health","palabra":"¡Hola!"},"escucha":{"ms":1800,"baja":3,"inclina":4,"estira":0.02,"flote":0.5,"luz":0.2,"color":"comunidad"},"piensa":{"ms":1400,"gira":9,"luz":0.35,"color":"espiritualidad","palabra":"Veamos…"},"pregunta":{"ms":1300,"inclina":12,"estira":0.08,"sube":3,"luz":0.4,"color":"comunidad","palabra":"¿Mmm?"},"alegra":{"ms":1000,"alto":14,"aplasta":0.12,"luz":0.5,"color":"finanzas","palabra":"¡Bien!"},"seria":{"ms":2600,"baja":4,"aplasta":0.03,"flote":0.2,"luz":0.15,"color":"health"},"nopudo":{"ms":1200,"sacude":5,"inclina":4,"baja":3,"encoge":0.05,"luz":0.25,"color":"proposito","palabra":"Uy…"},"listo":{"ms":700,"baja":4,"sube":2,"aplasta":0.04,"luz":0.55,"color":"finanzas","palabra":"Listo"}},"avisos":{"_":"Los avisos del halo (Hub #1209 T4, docs/specs/roca-lenguaje-corporal.md §6 bis): la roca avisa desde su halo que hay algo, sin sonido ni vibración. Se muestra uno solo, el primero de orden que esté encendido (rocaAvisoGana). Cada uno es un respiro del halo oficial (rocaAvisoCurva), sin capas aparte: halo = opacidad + amplitud × (1 − cos(2πt / periodo_s)) / 2 (cuánta luz le sube al halo de siempre, con rocaHalo), luz = luz × (0,5 + 0,5 × la misma onda) (la luz de adentro) y tinte (cuánto toman su color el halo y su anillo, fijo; halo.tine). periodo_s nunca baja de 1/3 s (≤ 3 Hz) y la amplitud nunca pasa de 0,6: sin destellos. Con reducir movimiento la onda se queda fija en reducir (sin pulso). color: una clave de halo (estados.alma, estados.claudio, esferas.<esfera>). conversacion: cuánto se ve en la conversación (más tenue, sin tapar la voz ni los gestos). fundido_ms: entra y se va suave; cuadro_ms: cada cuánto se repinta el botón. texto: lo que lee el lector de pantalla.","orden":["urgente","importante","claudio","suave"],"conversacion":0.45,"fundido_ms":600,"cuadro_ms":33,"suave":{"periodo_s":5.2,"amplitud":0.22,"opacidad":0.12,"luz":0.06,"tinte":0.3,"reducir":0.5,"color":"estados.alma","texto":"Alma tiene algo para ti"},"importante":{"periodo_s":2.4,"amplitud":0.42,"opacidad":0.22,"luz":0.14,"tinte":0.75,"reducir":0.6,"color":"esferas.comunidad","texto":"Alma tiene algo importante"},"urgente":{"periodo_s":0.9,"amplitud":0.5,"opacidad":0.4,"luz":0.22,"tinte":1,"reducir":0.8,"color":"esferas.proposito","texto":"Alma tiene algo urgente"},"claudio":{"periodo_s":3.6,"amplitud":0.3,"opacidad":0.3,"luz":0.1,"tinte":1,"reducir":0.6,"color":"estados.claudio","texto":"Claudio tiene algo para ti"}},"invitados":{"_":"Los invitados del mes (Hub #1209 T5, docs/specs/roca-lenguaje-corporal.md §4 bis): a veces, en la conversación, la roca viaja con el movimiento de un invitado. lista: los 7 (los robots que rotan y los de temporada). Cada mes (1-12) trae los de temporada[mes] más el robot del mes, robots[(mes − 1) % 4], hasta max (rocaInvitadosDelMes). pesos[mes]: cuánto sale cada uno según el día (dias [desde, hasta]; robot = el robot del mes; sin pesos, todos igual; rocaPesosDia, rocaInvitadoHoy). Sale (rocaInvitadoSale) uno por llamada como mucho, solo con los temas de temas, energía ≥ energia_min y azar < prob; nunca con reducir movimiento, hablando con Claudio ni de vuelta a casa. En la conversación va sutil: las amplitudes × sutil.factor y la duración × sutil.ms, sin giro completo, sin temblor de pantalla y sin sonido; completo solo en «Probar la roca» (Ajustes › Personalidad, solo el administrador principal). Mientras viaja, su objeto (la pista: un dibujo propio de 34 × 20, nunca la silueta de un personaje) va chiquito junto a la roca (pista.px, a pista.hueco_px del halo). Duración: ms + ms_px × distancia (o ms_paso por paso, como la Zancada); los px son a energía 0. luz: cuánto se enciende la luz de adentro. corto: lo que dice su botón en «Probar la roca»; desc: cómo se ve, abajo del escenario.","lista":["brinco","chatarra","esquive","gigante","noel","duende","grunon"],"robots":["brinco","chatarra","esquive","gigante"],"temporada":{"12":["noel","duende","grunon"]},"max":4,"pesos":{"12":[{"dias":[1,15],"noel":1,"duende":3,"grunon":1,"robot":2},{"dias":[16,23],"noel":2,"duende":2,"grunon":2,"robot":1},{"dias":[24,25],"noel":6,"duende":1,"grunon":1,"robot":0},{"dias":[26,31],"noel":1,"duende":1,"grunon":1,"robot":2}]},"prob":0.6,"energia_min":2,"temas":["general"],"sutil":{"factor":0.55,"ms":0.85},"pista":{"px":30,"hueco_px":6,"alfa":0.92},"brinco":{"nombre":"Brinco","ms":1000,"ms_px":0.8,"alto":40,"alto2":55,"inclina":5,"aplasta":0.06,"vuelta":360,"objeto":"M12 8 h8 v10 h-8z M13.5 4.5 h5 v3.5 h-5z M21.5 6 l3 -1.5 M21.5 8 h4 M21.5 10 l3 1.5","corto":"Dos brincos con ganas.","desc":"Dos brincos con ganas y, completo, una vuelta entera al final."},"chatarra":{"nombre":"Chatarra","ms":1300,"ms_px":1.1,"traqueteo":3,"gira":5,"piezas":22,"aplasta":0.1,"objeto":"M7 4 h7 M10.5 4 v13 M8.5 7 l4 1 M8.5 10 l4 1 M8.5 13 l4 1 M20 4 q5 1.5 0 3 q-5 1.5 0 3 q5 1.5 0 3 q-5 1.5 0 3 q5 1.5 0 3","corto":"Avanza traqueteando.","desc":"Avanza traqueteando, como armada con piezas sueltas, y se asienta al llegar."},"esquive":{"nombre":"Esquive","ms":650,"ms_px":0.5,"lado":26,"gira":12,"objeto":"M9 10 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M14 6 h5.5 l-3.2 3.6 q4 .2 3.4 3.6 q-.8 2.6 -5.4 1.6","corto":"Esquiva de lado y frena.","desc":"Arranca rápido, esquiva de lado a mitad de camino y frena exacto."},"gigante":{"nombre":"Gigante","ms":2400,"ms_px":1.2,"pasos":3,"alto":10,"gira":4,"aplasta":0.05,"tiembla":2,"objeto":"M12 12 a5 6.5 0 1 0 10 0 a5 6.5 0 1 0 -10 0 M11 4.5 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M14.6 2.6 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M18.4 2.6 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0 M22 4.5 a1.3 1.3 0 1 0 2.6 0 a1.3 1.3 0 1 0 -2.6 0","corto":"Tres pasos pesados.","desc":"Tres pasos pesados y lentos; completo, cada paso hace temblar un poco la pantalla."},"noel":{"nombre":"Noel","ms":2100,"ms_px":1.1,"rebotes":3,"rebote":6,"aplasta":0.1,"arco":70,"inclina":6,"luz":0.35,"objeto":"M10 9 h14 v9 h-14z M9 6 h16 v3 h-16z M17 6 v12 M17 6 q-4 -5 -6 -1 q2 2 6 1 q4 -5 6 -1 q-2 2 -6 1","corto":"Rebotes y un arco alto.","desc":"Tres rebotes de panza y un arco alto y tranquilo, como en trineo; completo, un cascabel al llegar."},"duende":{"nombre":"Duende","ms_paso":200,"ms_extra":600,"px_paso":40,"pasos_min":4,"pasos_max":12,"alto":7,"alto2":14,"inclina":9,"vuelta":25,"luz":0.25,"objeto":"M9 17 h16 M11 17 Q14 9 21 4 Q22 10 23 17 M21 4 L26 8 M27.4 9.6 a1.5 1.5 0 1 0 .1 0","corto":"Pasitos con prisa.","desc":"Pasitos saltados con prisa, inclinada hacia adelante, y media vuelta al llegar."},"grunon":{"nombre":"Gruñón","ms":2700,"ms_px":1.3,"atras":4,"gira":12,"niega":5,"brinco":12,"aplasta":0.07,"luz":0.5,"objeto":"M10 16 h14 a4 4 0 0 0 0 -8 a6 6 0 0 0 -11 -1 a4.5 4.5 0 0 0 -3 9z M14 13.5 q3 -2 6 0 M14 9.5 l2 1 M20 9.5 l-2 1","corto":"De mala gana… y se ablanda.","desc":"Avanza de mala gana, se detiene a negar… y al final se ablanda con luz cálida y un brinquito."}},"rueda":{"_":"La rueda de la roca (Hub #1209 T6, docs/specs/roca-lenguaje-corporal.md §1): fuera de una llamada, mantener presionada la roca abre la rueda para elegir con quién hablar o Mover. Las opciones (rocaRuedaOpciones) van en orden: Alma si el lugar la abre; Claudio y Creator solo para el administrador principal; Maricarmen solo dentro de la app de iPhone (es su voz local) y para el principal; Mover siempre que la roca se pueda mover. Con una sola opción (Mover) no sale la rueda: la roca se mueve como antes. Geometría (rocaRuedaGeometria): en el centro, rueda completa de radio (o el de la roca + aire, si es más grande); en las 8 del borde, un abanico hacia adentro (esquinas: cuarto de círculo en diagonal, esquina.abre radianes y esquina.radio; medio de un borde: borde.abre radianes y radio). El radio crece hasta que dos opciones queden a separa px o más (más 6 de holgura); cada opción queda dentro del área segura a margen px (abajo un poco más por su nombre). Elegir (rocaRuedaElige): nada a menos de muerta px del centro de la roca ni a más de radio + fuera; si no, la opción más cercana si está a radio × 0,9 + 10 px o menos. velo: lo oscuro detrás (0-1). ms: cuánto tarda en abrirse (sin animación con reducir movimiento). opciones: nombre, signo (lo que lleva el círculo), color (los del prototipo aprobado; el de Claudio, el de su halo) y lo que dice el lector de pantalla.","orden":["alma","claudio","maricarmen","creator","mover"],"radio":104,"aire":44,"esquina":{"radio":150,"abre":1.5},"borde":{"abre":2.6},"separa":52,"margen":{"lado":34,"arriba":30,"abajo":46},"muerta":30,"fuera":72,"velo":0.42,"ms":280,"opciones":{"alma":{"nombre":"Alma","signo":"A","color":"#C9B79C","aria":"Hablar con Alma"},"claudio":{"nombre":"Claudio","signo":"C","color":"#F5821F","aria":"Hablar directo con Claudio"},"maricarmen":{"nombre":"Maricarmen","signo":"M","color":"#D49A8A","aria":"Hablar directo con Maricarmen"},"creator":{"nombre":"Creator","signo":"✎","color":"#A9C29A","aria":"Abrir el Modo Creator"},"mover":{"nombre":"Mover","signo":"✥","color":"#B8B2AA","aria":"Mover la roca a otra posición"}}},"logo":{"regla":{"logo":["reposo","inicio","boton","saludo","portal","salud","suelta"],"destello":["pensando","generando","mejorando","redactando","hablando","llamada","escucha"]},"grande_desde":120,"trazo_min_px":1.15,"color":"#AAA198","color_chico":"#A79E95","completo":{"viewBox":[-9,-9,560,118],"d":"M-1.98 115L51 0.5L103.98 115M156.5 -5V95.5H223M283.5 115V0L333.5 45.05L383.5 0V115M438.02 115L491 0.5L543.98 115","trazo":9,"recorte":[-29,0,600,100],"ancho":0.6199},"monograma":{"_":"Juan, 4-dic-2026: el monograma «ΛL» deja de existir; la roca chica lleva solo los dos ojos (las dos Λ), donde van los de la carita feliz, sin nariz. La caja es toda la roca (radio 50).","viewBox":[-50,-50,100,100],"d":"M-21.5 -11L-13.5 -20L-5.5 -11M5.5 -11L13.5 -20L21.5 -11","trazo":3.2,"recorte":[-50,-50,100,100],"ancho":1,"ancho_chico":1,"chico_hasta":50}},"destello":{"viewBox":[0,0,24,24],"d":"M12 2.5c.4 4.6 1.6 6.2 7 7.5-5.4 1.3-6.6 2.9-7 9.5-.4-6.6-1.6-8.2-7-9.5 5.4-1.3 6.6-2.9 7-7.5z","ancho":0.22,"ancho_chico":0.3,"color":"#CBC4BC"},"ritmo":{"_":"El ritmo de Alma (Juan, 4-dic-2026: «la cámara lenta… la velocidad de hecho me gustó más. Entonces creo que tenemos que bajarle un poco la velocidad a Alma. Y Alma debe ir aumentando su velocidad dependiendo el estado de ánimo, la urgencia… Debe ser más rápida entre más urgente y cuando está en modo súper urgente tiene que ponerse en modo [el que sigue la línea] automáticamente»). Un solo número, k (la velocidad: 1 = la de antes del 4-dic), que lo calcula UNA función: rocaRitmo(estado, ROCA.ritmo) en js/sa-nav.js. Es la velocidad del reloj de la roca (rocaAhora): TODOS sus movimientos (viajes, gestos, siesta, la cara, las escenas de la apertura, la caída de los botones con sus topes) duran su tiempo de los tokens ÷ k. Nadie multiplica tiempos por su cuenta (lo revisa .github/ritmo-roca.js). base: la calma (entre la cámara lenta de 0,5 y la de antes). animo: cuánto la cambia la expresión o el gesto que tiene puesto (lo tranquilo, más lento; lo alegre, un poco más rápido). avisos: la velocidad con un Aviso del halo importante o urgente (suave y Claudio, la calma). super: Súper urgente (un aviso urgente sin atender min_sin_atender minutos o más, o la persona dice la frase): su velocidad (la más alta: tope) y el estilo de viaje que toma solo (estilo; vuelve al de siempre cuando se atiende). min y tope: nunca más lenta ni más rápida que esto. Con reducir movimiento, siempre base (sin cambios de velocidad). Los avisos del halo no van con este reloj: su pulso nunca pasa de 3 por segundo.","base":0.6,"min":0.45,"tope":1.25,"animo":{"triste":0.85,"llanto":0.85,"sueno":0.8,"piensa":0.85,"cerrados":0.85,"verguenza":0.9,"escucha":0.9,"seria":0.9,"alegre":1.12,"risa":1.18,"hurra":1.2,"amor":1.05,"guino":1.05,"saluda":1.1,"alegra":1.15,"listo":1.1},"avisos":{"importante":0.8,"urgente":1},"super":{"k":1.25,"min_sin_atender":15,"estilo":"carril","frase":"esto es urgente"}},"apertura":{"_":"Las escenas juguetonas de la apertura del inicio (Juan, 4-dic-2026: «cada 4 animaciones hagamos una quinta que sea como una versión un poco más juguetona»; eligió las 3 del prototipo y su cámara lenta: «me gustan las aperturas juguetonas. Implementémoslas»). cada: la apertura número cada (la 5.ª) es juguetona y las otras 4 son la caída normal, estricto (localStorage sa_alma_apertura_n, rocaApertura en js/sa-nav.js); escenas: el orden en que rotan. Nunca con reducir movimiento, con la página escondida, en la conversación o el chat, con un aviso urgente, ni en la apertura con el logo ΛLMΛ (la primera del día): esas no cuentan. Cada escena: con qué botones juega (botones: ids de AlmaFisica.cuerpos), sus lugares (en px de un iPhone de 390 x 844 y se escalan con la pantalla: atorado.traba = [desde la orilla izquierda, debajo del centro de la roca] y lo demás desde ahí; perdido.cae = desde el lugar del botón, rueda = [desde la orilla derecha, debajo del botón], alcanza desde rueda y lleva desde la roca; pelea, en el medio de los dos botones: arriba, medio y sube = cuánto más abajo que ellos va la roca) y sus tiempos en ms a velocidad 1 (el Ritmo de Alma los alarga: a la base de 0,6 duran 1/0,6 más). La roca se encoge en su lugar antes de salir (ROCA.siesta.chico, plano.encoge_ms), viaja siempre de ese tamaño y crece al volver a casa (plano.crece_ms, pop); nunca cambia de tamaño mientras viaja y nada la tapa (las marcas «!», «?» y el polvo van debajo de ella). La cara es la de siempre (cara.expresiones) y el brillo, el único. Un toque salta al final (todo a su lugar); el botón tocado se queda bajo el dedo y se puede usar. tope_ms: ninguna escena dura más que esto (a velocidad 1). Alma tranquila (Juan, 5-dic-2026: «Las mini animaciones que tenemos solo se ven de dos formas: haciendo tap en algún espacio vacío de la pantalla o esperando a que se ponga en modo sleep»): al_abrir false, la apertura nunca es juguetona (rocaApertura da siempre la caída normal); las escenas se quedan para el banco de prueba (SANav.apertura con escena). Lo revisa .github/alma-tranquila.js.","estilos":{"_":"Cómo entran los botones en la apertura (Juan, 7-dic-2026: «hoy tenemos la animación donde los botones caen, pero tenemos que tener 3 o 4 aperturas alternativas: una donde los botones aparecen con fade, otra donde flotan…»). lista: los estilos. Al azar con pesos (Juan, 7-dic-2026: «La que sale más será E [Globo]. Luego C [Flotan] como segunda con mayor probabilidad»): pesos dice cuánto sale cada uno (rocaAperturaEstilo en js/sa-nav.js, la única que elige) y nunca sale el mismo dos veces seguidas, salvo los de repite (localStorage sa_alma_apertura_estilo_ult: el de la vez anterior). Al reabrir (Juan, 7-dic-2026: «B debe usarse cuando el app se está reabriendo 5 min o menos desde la última apertura»): si la apertura anterior fue hace reabrir.ms o menos (localStorage sa_alma_apertura_ts), sale reabrir.estilo. El resto (Juan, 7-dic-2026: «El resto random con probabilidad menor»): Caen, Aparecen y Decidido al azar con el mismo peso, menor. La roca entra en sintonía con el estilo (ENTRADA.roca de js/alma-fisica.js, AlmaFisica.entradaRoca), salvo en la apertura juguetona. cae: la caída con peso de siempre (CAE y MATERIAL); aparece: un fundido suave; flota: suben flotando y se asientan; decidido: entran derechos y rápidos desde la orilla, frenan en seco con un rebote corto y nervioso; globo: blandos y lentos, bajan inflándose, se bambolean y se aplastan suave. Sus números están en ENTRADA de js/alma-fisica.js (como CAE), con el reloj de la roca (el Ritmo de Alma). Se fija uno con ?apertura=<id> en la dirección o con localStorage sa_alma_apertura_estilo (el favorito de Juan, cuando lo elija); con reducir movimiento no se mueve nada (aparece, sin animación). Nombres nuestros: la cualidad del movimiento, nunca un personaje (regla PERSONAJE).","lista":["cae","aparece","flota","decidido","globo"],"pesos":{"cae":10,"aparece":10,"flota":30,"decidido":10,"globo":40},"repite":["globo","flota"],"reabrir":{"ms":300000,"estilo":"aparece"},"nombres":{"cae":"Caen","aparece":"Aparecen","flota":"Flotan","decidido":"Decidido","globo":"Globo"}},"al_abrir":false,"cada":5,"escenas":["atorado","perdido","pelea"],"tope_ms":6000,"fin_ms":500,"marcas":{"pop_ms":180,"chica":0.7,"polvo_ms":420,"polvo_px":38},"salto_px":9,"paso_px":55,"ladea":6,"atorado":{"nombre":"Atorado","desc":"El Tablero se traba en la orilla y tiembla; la roca toma impulso y lo empuja: cae a su lugar.","botones":["tb-b-tablero"],"traba":[46,101],"espera_ms":60,"cae_ms":420,"cae_gira":26,"golpe":0.1,"mira_ms":160,"tiembla":2.4,"duda_ms":420,"va":[92,-64],"va_ms":420,"impulso":[112,-80],"impulso_ms":160,"empuja":[66,-44],"empuja_ms":90,"suelta_giro":-260,"alegre_ms":330,"vuelve_ms":560,"hurra_ms":400},"perdido":{"nombre":"Perdido","desc":"«Pregúntale a Alma» se pasa de largo y se va rodando; la roca lo alcanza y él la sigue como patito.","botones":["chat"],"cae":[-46,105],"espera_ms":80,"cae_ms":480,"cae_gira":-40,"golpe":0.09,"rueda":[-74,97],"rueda_ms":650,"rueda_px":28,"duda_ms":220,"duda_hz":1.4,"duda_gira":9,"alcanza":[-94,4],"alcanza_ms":520,"salta_ms":180,"sigue_px":92,"sigue_salto":11,"sigue_hz":4.2,"lleva":[-73,155],"lleva_ms":760,"lleva_salto":7,"llega_ms":80,"vuelve_ms":560,"lugar_ms":260,"lugar_alto":40,"hurra_ms":300},"pelea":{"nombre":"Pelea","desc":"Los dos botones redondos caen al mismo lugar y se empujan; la roca se mete en medio y los separa.","botones":["chat","start"],"espera_ms":100,"cae_ms":520,"cae_gira":14,"golpe":0.08,"junto_px":18,"pelea_ms":1360,"pelea_hz":2.6,"pelea_px":8,"mira_ms":250,"sorpresa_ms":350,"arriba":-107,"va_ms":400,"medio":-29,"baja_ms":260,"separa_px":50,"sube":-91,"sube_ms":160,"vuelve_ms":520,"hurra_ms":380}},"arranque":{"_":"El Arranque de la app (Juan, 17-dic-2026; Decisión 105): el portal de la app tapa la primera carga del inicio con la roca oficial en su lugar y, al abrirse la página, su círculo se encoge hasta la roca en aterriza_ms (con reducir movimiento, solo se desvanece en quieto_ms). Mientras, la roca de la página espera escondida; al terminar aparece entera debajo de la del portal, que se funde en cruce_ms, y solo el halo y el anillo de la página entran con ese mismo fundido (nunca dos halos sumados). SANav.aterriza en js/sa-nav.js; en la app, ArranqueReglas.swift (lo compara su robot).","aterriza_ms":500,"quieto_ms":250,"cruce_ms":250},"siesta":{"_":"La siesta de Alma (Juan, 4-dic-2026): en el inicio, sin conversación ni toques, la roca hace microescenas por la pantalla y vuelve a su lugar; ahí late más fuerte (pulso.fuerza) y baja a su ritmo de siempre en pulso.baja_s. La primera escena a los primera_s; después espera esperas_s (la última se repite), hasta max_s (5 minutos, Juan) en las primeras 5; después, en tramos (10, 15, 20… minutos; Juan, 4-dic-2026). Siesta v2 (Juan, 4-dic-2026: «escenas de los robots de los movimientos, cada uno con su forma de moverse, que agarren los botones como cajas»): cada escena es de un invitado (invitados: los mismos de ROCA.invitados, con su camino: brincos, bordes, libre, piso, arco, pasitos o desgano; caminos: los números de cada uno) y casi todas agarran algo de la pantalla (objeto: un botón del inicio o un satélite de la órbita; n: cuántos) con js/alma-fisica.js; al final todo vuelve a su lugar levitando. Salen solo los invitados del mes con los pesos del día (rocaInvitadosDelMes, rocaPesosDia; el robot del mes siempre está) y el orden del día es una baraja de las combinaciones (invitado, escena, objeto entre objeto.variantes, espejo) con el día como semilla: en el día no se repite ninguna ni sale el mismo invitado dos veces seguidas (rocaSiestaOrden). chico: el tamaño de la roca mientras pasea. objeto.llevar_px: el aire entre la roca y lo que lleva; suelta_ms: cuánto levita al volver a su lugar; luz: cuánto brilla lo que toca. toque: tocar la pantalla vacía empieza una escena (como la carátula animada de un reloj), no antes de toque_min_ms de la anterior. Escenas propias en el espíritu de cada invitado: nunca un personaje, ni una toma, dibujo o sonido de una película. Nunca con reducir movimiento, en la conversación, en el chat, con un panel abierto ni con la página escondida.","primera_s":45,"esperas_s":[60,120,180,240,300],"max_s":300,"tramos":{"_":"Juan, 4-dic-2026: entre más duerme, más espacio entre escenas. Las primeras 5 llegan hasta cada max_s (5 min); de la 6 a la 10, cada 10 min; de la 11 a la 15, cada 15 min; y así, sube_s más cada «cada» escenas, nunca más de tope_s. Cualquier actividad vuelve a empezar.","cada":5,"sube_s":300,"tope_s":1800},"pulso":{"fuerza":4,"baja_s":24},"chico":0.42,"toque":true,"toque_min_ms":2500,"plano":{"_":"Juan, 4-dic-2026: «que Alma se quede en 2 dimensiones, salvo muy pocas excepciones». La roca nunca cambia de tamaño mientras camina (eso se ve como alejarse o acercarse): se encoge en su lugar antes de salir de casa (encoge_ms), pasea siempre a su tamaño chico y, ya en casa, crece en su lugar (crece_ms) con un saltito (pop). Al volver tras un toque, la última parte (crece_parte) es crecer en casa. excepciones: escenas («invitado/escena») que sí cambian de tamaño andando porque la escena lo pide (ninguna por ahora).","encoge_ms":360,"crece_ms":420,"crece_parte":0.24,"pop":0.06,"excepciones":[]},"objeto":{"llevar_px":6,"suelta_ms":700,"luz":0.35,"max":3,"variantes":4},"corte":{"_":"Juan, 4-dic-2026: «si se toca la pantalla a mitad de una escena, que todos regresen a sus posiciones, pero en personaje». Al tocar, todos se asombran (asombro) y después: primero lo que llevaba vuelve a su lugar con la forma de moverse de su invitado (su camino: brincos, bordes, libre…; esquiva la roca con un brinco) y después la roca vuelve a casa con ese mismo camino; todo rapidez veces más rápido que en la escena, sin pasar de px_cuadro por cuadro (lo que lleva, px_objeto), entre min_ms y max_ms (más el asombro). Al llegar, cada objeto se suelta con un saltito de suelta_ms. Los toques a los botones funcionan desde el primer momento.","rapidez":2,"min_ms":550,"max_ms":2200,"px_cuadro":40,"px_objeto":60,"suelta_ms":120,"asombro":{"_":"Juan, 4-dic-2026: «al tocar, todos primero hacen una expresión de asombro y luego se mueven a su posición». Antes de volver, ms de asombro en su lugar: la roca se encoge (aplasta), da un brinquito de salta px estirándose (estira) con luz y un «!» encima; lo que lleva brinca objeto_px con ella. Termina justo como estaba y empieza la vuelta.","ms":480,"salta":12,"aplasta":0.12,"estira":0.16,"luz":0.5,"objeto_px":9}},"caminos":{"brincos":{"salto_px":96,"alto":0.5,"aplasta":0.2},"bordes":{"px_s":230,"traqueteo":1.6,"gira":7},"libre":{"px_s":520,"curva":0.28,"inclina":14},"piso":{"paso_px":84,"alto":0.16,"aplasta":0.22,"tiembla":7},"arco":{"alto":0.42,"inclina":9},"pasitos":{"px_s":360,"saltito":0.12,"paso_px":26,"inclina":10},"desgano":{"px_s":210,"para":1,"niega":9}},"invitados":{"brinco":{"camino":"brincos","forma":"Solo a brincos: su piso es el borde de abajo y la parte de arriba de los botones; nunca vuela.","escenas":{"trampolin":{"ms":6400,"objeto":"boton","nombre":"Trampolín"},"pelota":{"ms":7600,"objeto":"satelite","nombre":"La pelota"},"curiosa":{"ms":6200,"objeto":"boton","nombre":"Curiosa"},"aplasta":{"ms":6000,"objeto":"boton","nombre":"Se sube encima"}}},"chatarra":{"camino":"bordes","forma":"Rueda por los bordes en líneas rectas y gira en las esquinas, traqueteando; nunca cruza por el centro.","escenas":{"caja":{"ms":11000,"objeto":"boton","nombre":"La caja"},"apila":{"ms":14000,"objeto":"satelite","n":2,"nombre":"Apila"},"barre":{"ms":8200,"objeto":null,"nombre":"Barre el borde"},"mira_el_cielo":{"ms":8600,"objeto":null,"nombre":"Mira el cielo"}}},"esquive":{"camino":"libre","forma":"Vuela libre por toda la pantalla en curvas rápidas; flota y nunca toca el piso.","escenas":{"escanea":{"ms":7400,"objeto":"boton","n":3,"nombre":"Escanea"},"persigue":{"ms":7000,"objeto":"satelite","nombre":"Persigue"},"baila":{"ms":7600,"objeto":"boton","nombre":"Baila con un botón"},"frena":{"ms":3600,"objeto":"boton","nombre":"Esquiva y frena"}}},"gigante":{"camino":"piso","forma":"Camina lento por abajo con pasos pesados que hacen saltar los botones; también sube flotando, despacio.","escenas":{"con_cuidado":{"ms":10400,"objeto":"boton","nombre":"Con cuidado"},"atrapa":{"ms":9000,"objeto":"satelite","nombre":"Atrapa"},"se_sienta":{"ms":8600,"objeto":null,"nombre":"Se sienta"},"sube":{"ms":8800,"objeto":null,"nombre":"Sube despacio"}}},"noel":{"camino":"arco","forma":"Arcos altos y tranquilos por arriba; al aterrizar rebota de panza.","escenas":{"regalo":{"ms":6400,"objeto":"boton","nombre":"El regalito"},"fila":{"ms":9200,"objeto":"satelite","n":2,"nombre":"En fila"}}},"duende":{"camino":"pasitos","forma":"Pasitos rápidos por los bordes, inclinada hacia adelante.","escenas":{"ordena":{"ms":16000,"objeto":"boton","n":3,"nombre":"Ordena en fila"},"envuelve":{"ms":7200,"objeto":"boton","nombre":"Envuelve"}}},"grunon":{"camino":"desgano","forma":"Camina de mala gana por el borde y se detiene a negar.","escenas":{"roba":{"ms":17000,"objeto":"satelite","n":2,"nombre":"Se los lleva… y los devuelve"},"empuja":{"ms":10000,"objeto":"boton","nombre":"Empuja de mala gana"}}}}},"giro":{"_":"El Giro (Juan, 11-dic-2026; Decisión 034): al girar el aparato (teléfono, iPad o la ventana de la computadora) con el Tablero abierto, la roca guarda el menú, se lo lleva a su nueva esquina y ahí lo despliega. El viaje es uno de los movimientos de la siesta (siesta.caminos: los mismos de rocaSiestaCamino), al azar en cada giro y nunca el mismo dos veces seguidas (rocaGiroCamino). Corre con el reloj de la roca (rocaAhora) y dura lo que dura ese movimiento en esa pantalla, apretado entre min_ms y max_ms para que el menú no se haga esperar. Con «reducir movimiento» o con Alma ocupada no hay viaje: la roca y el menú cambian de lugar. El guardado y el despliegue del menú (el Acordeón) son de ds/movimiento.js (SAMov.acordeon).","min_ms":450,"max_ms":800,"ida_y_vuelta":"Juan, 11-dic-2026: la ida y la vuelta usan el MISMO movimiento; el modo vertical lleva la cuenta. De vertical a horizontal se sortea uno nuevo (distinto del anterior); de horizontal a vertical vuelve con el mismo (rocaGiroCamino con vuelta).","inclina":{"_":"El margen de inclinación (Juan, 11-dic-2026: «un margen para inclinarlo sin que pase nada; pasado cierto ángulo, el menú empieza a girar y acompaña la inclinación»). Con el sensor de movimiento (devicemotion, con su permiso en iOS): hasta desde_grados de inclinación no pasa nada; de ahí a hasta_grados el menú se va guardando en la roca al paso de la inclinación (y se vuelve a abrir si el aparato vuelve), con sigue (1/s) de suavidad. iOS gira la pantalla cerca de los 45 a 60 grados: para entonces el menú ya está casi guardado y el Giro sigue desde ahí. Sin sensor, el Giro completo al girar la pantalla. plano_ms2: con menos gravedad que esto en el plano de la pantalla, el aparato está acostado sobre la mesa y la inclinación no cuenta.","desde_grados":22,"hasta_grados":48,"sigue":10,"plano_ms2":4}},"astro":{"_":"El astro del inicio (Juan, 11-dic-2026, banco «Menú único y cielo por hora»): gira alrededor de Alma como la manecilla de un reloj de 12 horas (Alma es la esfera; arriba son las 12). De dia_desde a dia_hasta (minutos del día) un solecito: la chispa, casi un punto (Juan, 12-dic-2026: «la figura de adentro casi que solo un puntito, que solo si se le hace zoom deberíamos poder ver que es un sparkle. Y el halo de ese sparkle sí tiene que ser más grande o más intenso»), con su resplandor (sol_halo: su radio; sol_luz: lo opaco de su centro, de 0 a 1); después, la luna con su fase real (sinodico_d desde la luna nueva de luna_nueva_utc), su luz cenicienta (ceniza) y un halo suave (halo: su radio en radios de la luna). orbita: cuánto más allá del borde de Alma va su centro; sol: el radio de la chispa (la punta de la estrella); luna: su radio; todo en fracciones del diámetro de Alma (crece y se achica con ella). cambio_min: el paso de sol a luna (la mitad antes y la mitad después). inclina: el giro del creciente (radianes). No es otra roca ni otro brillo: va fuera de Alma, en su órbita. Decisión 035.","dia_desde":360,"dia_hasta":1080,"cambio_min":10,"orbita":0.14,"sol":0.01,"sol_halo":0.24,"sol_luz":0.95,"luna":0.074,"halo":4,"ceniza":0.34,"inclina":0.55,"sinodico_d":29.530588853,"luna_nueva_utc":"2000-01-06T18:14:00Z"},"cara":{"_":"La cara de la roca (Juan, 4-dic-2026): al abrir el inicio, el logo ΛLMΛ en la roca. Juan, 4-dic-2026: «el texto ALMA debe aparecer una sola vez en la primera sesión del día; después, ya solo los ojos normales» y «que se convierta en cara en el primer minuto»: solo la primera apertura del día (fecha local, localStorage sa_alma_cara_dia; rocaCaraHoy) empieza con el logo, que en espera_s y luego forma_s (juntos, menos de 60 s) se transforma: las dos Λ se juntan y quedan como ojos, la L va con ellas (mismo tramo, sin quedarse atrás) y queda al centro como nariz y la M sale de escena con una de sus salidas (m.salidas, con su peso: casi siempre el sobre que vuela al Centro de mando). Al llegar saluda con uno de sus saludos (el del personaje). La cara se queda queda_s (15 minutos sin tocar; Juan, 7-dic-2026: «Los ojos se apagan después de 15 min sin tocar»; antes 7), parpadeando de vez en cuando (parpadeo_s), y en se_va_s los ojos y la nariz se desvanecen: la roca queda lisa, sin texto, hasta la próxima vez que se abra la app; las demás aperturas del día empiezan con la cara ya formada: los ojos redondos abren con dos parpadeos, saluda y siguen los mismos tiempos, sin logo, sin nariz y sin la M; las expresiones (color de adentro y de afuera y sus marcas) siguen siempre. ojos y nariz: dónde terminan, en unidades del viewBox del logo completo (dx, dy desde su lugar en el logo; s y sy, su tamaño). mira: cuánto miran los ojos de lado (unidades) y la roca con ellos (grados). Con reducir movimiento cambia igual, sin saludo, sin parpadeo, sin mirar y con las marcas quietas. Después (Juan, 4-dic-2026): la nariz y lo que la M se volvió llegan y se desvanecen (nariz_se_va_s); de la cara solo quedan los ojos. De las Λ a los ojos redondos con dos parpadeos. Cuando Alma vuelve (un comando, una conversación) los ojos reaparecen abriendo con dos parpadeos y se van otra vez a los queda_s. Alma es una sola: la roca chica lleva los mismos ojos, sin logo aparte.","letras":["a1","l","m","a2"],"espera_s":10,"forma_s":40,"saludo_s":3.2,"queda_s":900,"se_va_s":6,"ojos":{"a1":{"dx":98,"dy":-140,"s":0.92,"sy":0.52},"a2":{"dx":-98,"dy":-140,"s":0.92,"sy":0.52}},"nariz":{"_":"Juan, 4-dic-2026: «la nariz debemos subirla, debe estar ligeramente debajo de los ojos, levemente girada». rot: su giro final en grados.","dx":81,"dy":-65,"s":0.72,"rot":8},"m":{"_":"Juan, 4-dic-2026: «la M ya tiene forma de correo: aparecen 2 líneas, arriba y abajo, se vuelve un sobre y se va al botón del Centro de mando y se fusiona con él; otras veces la M se vuelve sombrero, bigote, pelo, moño o corbata». salidas: cada salida con su peso (rocaCaraSalida). sobre: las líneas se dibujan en el tramo lineas de la forma (u); en vuela_en sale volando vuela_ms (reloj real) en un arco de arco_px hasta el botón de a y el botón late (se fusiona). accesorios: dónde queda la M (x, y en unidades del logo; sx, sy, rot) y el trazo d del accesorio, que se dibuja cuando la M ya casi se apagó (nunca dos M a la vez); se va con la nariz. Ningún accesorio va entre los ojos ni encima de ellos (Juan, 4-dic-2026: el pelo quedaba como «uniceja»): sombrero, pelo y moño arriba de los ojos; bigote debajo de la nariz.","s":0.55,"hasta":0.55,"salidas":{"sobre":6,"sombrero":1,"bigote":1,"pelo":1,"mono":1,"corbata":1},"temporada":{"_":"Juan, 4-dic-2026: «la preferencia siempre va a ser sin accesorios, pero van a haber algunas apariciones durante el mes». La M sale como accesorio solo en los días de accesorio (dias_al_mes, los mismos todo el mes) y solo de su juego: Alma y Maricarmen son chicas, Claudio es chico. Los demás días sale como sobre.","dias_al_mes":4,"personas":{"alma":"chica","maricarmen":"chica","claudio":"chico"},"juegos":{"chica":["mono","sombrero","pelo"],"chico":["corbata","bigote","sombrero","pelo"]}},"sobre":{"lineas":[0.02,0.2],"vuela_en":0.24,"vuela_ms":1500,"arco_px":90,"a":"#tb-b-pend","d":"M279 4.5 H388 M279 95.5 H388","m":"M283.5 100V0L333.5 45.05L383.5 0V100","caja":[276,-4,115,108]},"accesorios":{"sombrero":{"nombre":"Sombrero","x":271,"y":-204,"sx":1.3,"sy":0.6,"rot":0,"d":"M206 -170 V-238 L271 -200 L336 -238 V-170 M176 -170 H366"},"bigote":{"nombre":"Bigote","x":271,"y":80,"sx":1.3,"sy":0.3,"rot":180,"d":"M196 96 Q232 58 271 80 Q310 58 346 96"},"pelo":{"nombre":"Pelo","x":271,"y":-195,"sx":2,"sy":0.45,"rot":0,"d":"M166 -168 L198 -214 L230 -170 L271 -224 L312 -170 L344 -214 L376 -168"},"mono":{"nombre":"Moño","x":432,"y":-204,"sx":0.45,"sy":0.45,"rot":90,"d":"M432 -204 L472 -230 V-178 Z M432 -204 L392 -230 V-178 Z"},"corbata":{"nombre":"Corbata","x":271,"y":252,"sx":0.45,"sy":1,"rot":180,"d":"M254 194 H288 L281 214 H261 Z M261 214 L248 292 L271 318 L294 292 L281 214"}}},"tramos":{"m":[0,0.55],"ojos":[0.08,1],"nariz":[0.08,1]},"nariz_se_va_s":4,"vivo":{"_":"Juan, 4-dic-2026: «que cada elemento vaya moviéndose en modo vivo y que cada uno se posicione en su lugar». Cada letra llega a su lugar a saltitos, como la roca (la nariz da los mismos saltos que los ojos, para que la cara no se desarme): se agacha, salta en arco inclinándose hacia donde va, cae aplastándose y se acomoda; cada una a su ritmo (desfase). salto_ms es tiempo real, aunque el banco corra rápido. Nunca en la conversación.","saltos":{"a1":7,"a2":7,"l":7,"m":4},"desfase":{"a1":0,"a2":0.45,"l":0.2,"m":0.7},"salto_ms":620,"alto":22,"alto_por_paso":0.35,"aplasta":0.16,"inclina":9},"saludo":{"mece":9,"veces":2,"salta":12,"cierra":0.35},"parpadeo_s":5.5,"parpadeo_ms":170,"parpadeo_cierra":0.85,"aperturas":{"_":"Juan, 4-dic-2026 (pedido pc1796433492580: «una segunda alternativa… que Alma esté con la misma animación de dormido y se despierte, abra los ojos… que tenemos que ir rotando en el modo de inicio, para que se ponga una o la otra»): las aperturas con la cara formada (todas las del día menos la primera, que es el logo ΛLMΛ) se turnan, una y la otra, en el orden de lista (rocaCaraApertura; localStorage sa_alma_apertura_cara). parpadea: la roca lisa, sin ojos, dos parpadeos y los ojos (decisión 009). despierta: Alma dormida (los ojos cerrados con la expresión ex y sus Zzz, respirando, sin color: decisión 009) durante duerme_ms; luego la expresión se va y abre los ojos con los mismos dos parpadeos. Si la tocas o le hablas dormida, se despierta ya. Con reducir movimiento, siempre parpadea.","lista":["parpadea","despierta"],"despierta":{"ex":"sueno","duerme_ms":3500}},"mira":{"_":"Mirar de lado en reposo: solo los ojos (unidades del logo, cada ciclo_s). La roca no se ladea con ellos (Juan, 7-dic-2026: quieta en su lugar del inicio; Decisión 015).","unidades":14,"ciclo_s":17,"sigue":{"_":"Los ojos siguen a los botones que vuelven a su lugar después de una escena de la siesta (Juan, 7-dic-2026: «los ojos de Alma deberían seguir los iconos, con su mirada, como que los está viendo: este va para arriba, este va para allá. Y ahí podríamos meter una que otra emoción… nada muy dramático»). Desde que empieza la escena hasta que el último llega a su lugar (o max_s después de terminar), uno a la vez: el que está más lejos de su lugar, sin contar lo que la roca lleva en la mano (rocaMiraSigue en js/sa-nav.js); cambia a otro solo si está cambia veces más lejos. x, y: cuánto se corren los ojos (unidades del logo) mirando de lado y arriba o abajo; lejos_px: a esa distancia de la roca (en px de una roca de 190) mira del todo hacia allá; min_px: más cerca de su lugar que esto, ya llegó; suave_ms: cuánto tarda la mirada en alcanzar el botón (se suaviza, nunca salta); suelta_ms: al llegar el último, la mirada vuelve al frente en este tiempo. emociones: solo de los ojos (el cuerpo no se ladea ni brinca), a medias (k), y no en todas las escenas (prob; una de cada una por escena y nunca encima de la expresión de la escena): cuando empieza a seguir uno, curiosidad (sale: Pensando a medias); al llegar el último, contento (llega: Alegría a medias). Solo leves (cara.grupos.leves), nunca una fuerte; dura_s cada una.","x":24,"y":16,"lejos_px":150,"min_px":6,"cambia":1.4,"suave_ms":220,"suelta_ms":600,"max_s":6,"emociones":{"prob":0.5,"sale":"piensa","llega":"alegre","k":0.5,"dura_s":1.8}}},"saludos":{"_":"Juan, 4-dic-2026: «debemos hacer varios saludos, no solo uno». Cada saludo es una expresión (ex) con un movimiento de toda la roca: saltos (cuántos brincos de salta px a la roca de 190, aplasta al caer), mece (grados, veces), inclina (grados), baja (px, aplasta). El saludo de cada vez es el del personaje (personajes.<invitado>.saludo). Los ojos nunca se aplastan del todo: la expresión se queda clara todo el saludo.","lista":["brinco","mece","guino","reverencia","corazon"],"brinco":{"nombre":"Dos brincos","ex":"alegre","saltos":2,"salta":14,"aplasta":0.1},"mece":{"nombre":"Se mece riendo","ex":"risa","mece":9,"veces":2,"salta":6},"guino":{"nombre":"Guiño","ex":"guino","inclina":10,"salta":5},"reverencia":{"nombre":"Reverencia","ex":"cerrados","baja":9,"aplasta":0.08},"corazon":{"nombre":"Con corazón","ex":"amor","saltos":1,"salta":10,"aplasta":0.06}},"expresiones":{"_":"Las expresiones de la roca (Juan, 4-dic-2026, con el libro de dibujo de referencia: solo la técnica, nunca sus dibujos). Cada una cambia los ojos (si todavía están: ojos.a1 y a2 = [giro en grados, ancho ×, alto × (negativo = al revés), dx, dy en unidades del logo]), el color de afuera (color: el halo, 3 colores de arriba abajo) y de adentro (luz, con su fuerza luz_k), sus marcas (gotas, destellos, vapor… dibujos de marcas) y un poco el cuerpo (salta, ritmo, mece, inclina, tiembla, baja, infla, encoge, respira). Entra en entra_ms, se queda y sale en sale_ms (rocaExCurva). Lo que siempre queda, aunque los ojos ya se hayan ido: el color y las marcas.","alegre":{"nombre":"Alegría","ojos":{"a1":[0,1.05,1.15,0,0],"a2":[0,1.05,1.15,0,0]},"color":["#FBE3A0","#F6C177","#EFA27A"],"luz":"#FFD98A","luz_k":0.45,"marcas":["destellos"],"cuerpo":{"salta":4,"ritmo":2},"robot":{"feliz":0.8,"dy":-4}},"risa":{"nombre":"Risa","ojos":{"a1":[90,0.62,1.25,6,2],"a2":[-90,0.62,1.25,-6,2]},"color":["#FBD7A0","#F4A86E","#E9826A"],"luz":"#FFC48A","luz_k":0.45,"marcas":["rubor","rafaga"],"cuerpo":{"tiembla":1.4,"salta":2,"ritmo":5},"robot":{"feliz":0.92,"h":0.82,"w":1.1}},"asombro":{"nombre":"Asombro","ojos":{"a1":[0,0.82,1.9,0,-8],"a2":[0,0.82,1.9,0,-8]},"color":["#D6E3F4","#A9C0E2","#F2B08F"],"luz":"#DCE8FA","luz_k":0.4,"marcas":["exclama","chispa"],"cuerpo":{"salta":5,"ritmo":1,"infla":0.03},"robot":{"w":1.16,"h":1.2,"dy":-4}},"triste":{"nombre":"Tristeza","ojos":{"a1":[16,1,-0.55,0,6],"a2":[-16,1,-0.55,0,6]},"color":["#C9D6EA","#93A9CB","#6A7FA6"],"luz":"#A8C0E0","luz_k":0.45,"marcas":[],"cuerpo":{"baja":4,"encoge":0.02},"robot":{"tapa":0.34,"ang":20,"dy":6,"h":0.92}},"llanto":{"nombre":"Llanto","ojos":{"a1":[12,1.05,-0.7,0,6],"a2":[-12,1.05,-0.7,0,6]},"color":["#C2D3EC","#8FA9D2","#5F7BA8"],"luz":"#9DBBE6","luz_k":0.55,"marcas":["lagrimas"],"cuerpo":{"tiembla":0.8,"baja":3},"robot":{"tapa":0.42,"ang":24,"dy":6,"h":0.9}},"enojo":{"nombre":"Enojo","ojos":{"a1":[24,1.05,0.5,8,4],"a2":[-24,1.05,0.5,-8,4]},"color":["#F6A48C","#E0483A","#B5302A"],"luz":"#FF5A48","luz_k":0.7,"marcas":["vena","vapor"],"cuerpo":{"tiembla":2.2,"infla":0.04},"robot":{"tapa":0.42,"ang":-28,"w":1.05}},"verguenza":{"nombre":"Vergüenza","ojos":{"a1":[90,0.55,1.05,6,4],"a2":[-90,0.55,1.05,-6,4]},"color":["#F6CFD0","#E3A0A8","#E9826A"],"luz":"#F7A2A6","luz_k":0.55,"marcas":["rubor","gota"],"cuerpo":{"baja":2,"encoge":0.03},"robot":{"feliz":0.62,"h":0.72,"dy":8,"dx":6}},"nervios":{"nombre":"Nervios","ojos":{"a1":[0,1,0.42,0,0],"a2":[0,1,0.42,0,0]},"color":["#DCE6F0","#B0C3DA","#8FA5C8"],"luz":"#C9D9EC","luz_k":0.35,"marcas":["gotas","ondas"],"cuerpo":{"tiembla":1.6},"robot":{"w":0.78,"h":0.84}},"sueno":{"nombre":"Sueño","ojos":{"a1":[0,1.05,-0.25,0,8],"a2":[0,1.05,-0.25,0,8]},"color":["#DDD9F0","#AEA8D6","#7C76A8"],"luz":"#C9C3EC","luz_k":0.45,"marcas":["zz"],"cuerpo":{"baja":3,"respira":0.03},"robot":{"tapa":0.62,"abajo":0.12,"dy":6}},"piensa":{"nombre":"Pensando","ojos":{"a1":[0,1,0.72,10,-8],"a2":[0,1,0.34,10,-8]},"color":["#E1DEF2","#B3AED8","#8FA5C8"],"luz":"#D3CEF0","luz_k":0.35,"marcas":["burbujas","nube","remolino"],"cuerpo":{"inclina":6},"robot":{"tapa":0.18,"dx":10,"dy":-10,"w":0.92},"robot_a2":{"tapa":0.46,"dx":10,"dy":-10,"w":0.92}},"amor":{"nombre":"Cariño","ojos":{"a1":[0,1.05,1.15,0,0],"a2":[0,1.05,1.15,0,0]},"color":["#FAD3DC","#F28AA0","#E9826A"],"luz":"#FFB3C4","luz_k":0.5,"marcas":["corazones"],"cuerpo":{"salta":3,"ritmo":1.5,"mece":4},"robot":{"feliz":0.72,"w":1.05}},"hurra":{"nombre":"¡Hurra!","ojos":{"a1":[0,1.15,1.3,0,-4],"a2":[0,1.15,1.3,0,-4]},"color":["#FFE7A0","#F6B64A","#E9826A"],"luz":"#FFD36B","luz_k":0.55,"marcas":["rafaga","destellos"],"cuerpo":{"salta":10,"ritmo":2},"robot":{"feliz":0.86,"w":1.16,"h":1.1,"dy":-4}},"preocupada":{"nombre":"Preocupación","ojos":{"a1":[-14,1,0.8,0,2],"a2":[14,1,0.8,0,2]},"color":["#D3DCE8","#A3B2C9","#8C93A8"],"luz":"#C4D0E2","luz_k":0.35,"marcas":["gota"],"cuerpo":{"baja":2},"robot":{"tapa":0.26,"ang":16,"w":0.95}},"berrinche":{"nombre":"Frustración","ojos":{"a1":[8,1.1,0.26,0,4],"a2":[-8,1.1,0.26,0,4]},"color":["#D2D6DE","#A0A8B8","#7A8296"],"luz":"#9AA3B4","luz_k":0.5,"marcas":["lineas","soplo"],"cuerpo":{"baja":3,"infla":0.05},"robot":{"tapa":0.5,"abajo":0.24,"ang":-12}},"guino":{"nombre":"Guiño","ojos":{"a1":[0,1.05,1.15,0,0],"a2":[0,1.1,-0.22,0,4]},"color":["#FBE3A0","#F6C177","#EFA27A"],"luz":"#FFD98A","luz_k":0.4,"marcas":["destello1"],"cuerpo":{"inclina":-8},"robot":{"feliz":0.72},"robot_a2":{"tapa":0.93,"dy":6}},"cerrados":{"nombre":"Ojos cerrados","ojos":{"a1":[0,1.05,-0.3,0,4],"a2":[0,1.05,-0.3,0,4]},"color":["#F8E2C8","#F0BE98","#E3A47F"],"luz":"#FFE2C2","luz_k":0.35,"marcas":["destello1"],"cuerpo":{},"robot":{"feliz":0.94,"h":0.74,"dy":4}}},"grupos":{"_":"Alma tranquila (Juan, 5-dic-2026: «Las animaciones deben ser expresiones únicamente cuando haya conversaciones… Alma debería tener una que otra expresión leve, pero no debería hacer randomly expresión de enojo o de susto»). Cada expresión está en uno solo de los dos grupos. leves: las Microexpresiones, lo único que la roca hace sola en reposo (solo los ojos, a medias, sin marcas, sin color y sin mover el cuerpo). conversacion: las Expresiones, que salen solo por lo que se dice en una conversación (la llamada, ROCA.cara.llamada) o dentro de una mini escena (la Siesta de Alma: por inactividad o al tocar un espacio vacío). Lo revisa .github/alma-tranquila.js.","leves":["alegre","cerrados","piensa","guino"],"conversacion":["risa","asombro","triste","llanto","enojo","verguenza","nervios","sueno","amor","hurra","preocupada","berrinche"]},"ritmo":{"_":"Cómo entra y sale una expresión (entra_ms, sale_ms) y cuánto dura la de una mini escena o la del banco (dura_s). reposo: las Microexpresiones de Alma tranquila (Juan, 5-dic-2026): fuera de la conversación y de las escenas, solo de grupos.leves con su peso (leves), a medias (k), solo los ojos, la primera a primera_s y después una cada cada_s a hasta_s (al azar entre los dos), cada una dura_s. La elige rocaReposoEx, la única que elige la expresión de reposo. escena: la expresión del personaje dentro de su mini escena (su invitado, ROCA.cara.personajes) empieza en desde (0…1 de la escena).","dura_s":6.5,"entra_ms":450,"sale_ms":700,"reposo":{"leves":[["alegre",3],["cerrados",3],["piensa",1],["guino",1]],"k":0.45,"primera_s":150,"cada_s":120,"hasta_s":240,"dura_s":2.6},"escena":{"desde":0.3}},"llamada":{"_":"La cara en la llamada (Juan, 4-dic-2026: «iniciar la llamada no debe interrumpir lo que se está mostrando ya en el botón roca… si tiene ojos, empieza a expresarse con los ojos; si no tiene nada, simplemente es el botón roca»). Al empezar la llamada la cara sigue como estaba (rocaCaraDespierta: la llamada sola nunca la trae ni la quita) y, mientras tenga ojos, se expresa solo con ellos: habla, la expresión de cuando Alma habla; escucha, la de cuando te escucha (null: los ojos de siempre, que parpadean y miran); k, cuánto se nota (0…1). Sin marcas, sin color y sin mover el cuerpo: nunca un cambio drástico. Lo revisa .github/llamada-roca.js.","habla":"alegre","escucha":null,"k":0.6,"gestos":{"_":"Alma tranquila (Juan, 5-dic-2026: «Las animaciones deben ser expresiones únicamente cuando haya conversaciones»): por lo que se dice (el gesto de rocaGesto), los ojos toman esta expresión gesto_s segundos, solo los ojos y a medias (k), y después vuelven a la de habla o escucha. Sin gesto (escucha, una frase cualquiera), la de siempre.","saluda":"alegre","alegra":"hurra","listo":"alegre","piensa":"piensa","pregunta":"piensa","seria":"preocupada","nopudo":"triste"},"gesto_s":3},"personajes":{"_":"Juan, 4-dic-2026: «Alma toma un personaje, el último que tuvo en la siesta, y lo imita con expresiones». Por invitado: sus expresiones con su peso (ex) y su saludo. Sin siesta todavía, el robot del mes. Alma tranquila (Juan, 5-dic-2026: «no apoya la construcción del personaje que tenga tantos estados de ánimo entre conversaciones»): las expresiones del personaje salen solo DENTRO de su mini escena (la Siesta de Alma, ritmo.escena); fuera de ella, solo Microexpresiones (ritmo.reposo). El saludo es el de la primera apertura del día.","brinco":{"ex":[["alegre",3],["hurra",2],["risa",1]],"saludo":"brinco"},"chatarra":{"ex":[["nervios",2],["piensa",2],["asombro",1],["preocupada",1]],"saludo":"mece"},"esquive":{"ex":[["asombro",3],["risa",1],["hurra",1]],"saludo":"guino"},"gigante":{"ex":[["sueno",2],["alegre",2],["preocupada",1]],"saludo":"reverencia"},"noel":{"ex":[["amor",2],["risa",2],["alegre",2]],"saludo":"corazon"},"duende":{"ex":[["guino",2],["risa",2],["hurra",1],["verguenza",1]],"saludo":"guino"},"grunon":{"ex":[["berrinche",2],["enojo",2],["verguenza",1],["llanto",1]],"saludo":"mece"}},"marcas":{"_":"Las marcas de las expresiones (técnica de manga del libro de referencia; dibujos propios). En unidades de la roca: radio 50, centro 0,0 (los ojos quedan en ±15, 0 y la nariz en 0, 6). copias: [x, y, tamaño, fase 0-1, giro]. mov: cómo se mueven en su ciclo_ms (brilla, resbala, cae, late, sube, flota, gira, tiembla, baja, sale, brinca, fija). Con reducir movimiento se quedan quietas.","destellos":{"nombre":"Destellos","d":"M0 -9.5c.4 4.6 1.6 6.2 7 7.5-5.4 1.3-6.6 2.9-7 9.5-.4-6.6-1.6-8.2-7-9.5 5.4-1.3 6.6-2.9 7-7.5z","relleno":"#FFE6A8","trazo":"#E8B95A","grosor":0.6,"mov":"brilla","ciclo_ms":1400,"copias":[[-44,-36,0.9,0],[44,-28,0.7,0.33],[38,38,0.55,0.66]]},"destello1":{"nombre":"Un destello","d":"M0 -9.5c.4 4.6 1.6 6.2 7 7.5-5.4 1.3-6.6 2.9-7 9.5-.4-6.6-1.6-8.2-7-9.5 5.4-1.3 6.6-2.9 7-7.5z","relleno":"#FFE6A8","trazo":"#E8B95A","grosor":0.6,"mov":"brilla","ciclo_ms":1600,"copias":[[30,-30,0.8,0]]},"gota":{"nombre":"Gota de sudor","d":"M0 -6 C3 -1 4.5 2 4.5 4 A4.5 4.5 0 0 1 -4.5 4 C-4.5 2 -3 -1 0 -6Z","relleno":"#BFE0F5","trazo":"#6FA8D0","grosor":0.9,"mov":"resbala","ciclo_ms":1900,"copias":[[38,-32,1,0]]},"gotas":{"nombre":"Gotas","d":"M0 -6 C3 -1 4.5 2 4.5 4 A4.5 4.5 0 0 1 -4.5 4 C-4.5 2 -3 -1 0 -6Z","relleno":"#BFE0F5","trazo":"#6FA8D0","grosor":0.9,"mov":"resbala","ciclo_ms":1300,"copias":[[38,-32,1,0],[-40,-22,0.8,0.5]]},"lagrimas":{"nombre":"Lágrimas","d":"M0 -6 C3 -1 4.5 2 4.5 4 A4.5 4.5 0 0 1 -4.5 4 C-4.5 2 -3 -1 0 -6Z","relleno":"#BFE0F5","trazo":"#6FA8D0","grosor":0.7,"mov":"cae","ciclo_ms":950,"copias":[[-15,5,0.55,0],[15,5,0.55,0.5],[-18,5,0.45,0.25],[18,5,0.45,0.75]]},"vena":{"nombre":"Vena de enojo","d":"M-6 -2 Q-2 -2 -2 -6 M2 -6 Q2 -2 6 -2 M6 2 Q2 2 2 6 M-2 6 Q-2 2 -6 2","relleno":"none","trazo":"#E04A3C","grosor":1.8,"mov":"late","ciclo_ms":520,"copias":[[34,-36,1.1,0]]},"vapor":{"nombre":"Vapor","d":"M-5 2 a3.2 3.2 0 0 1 1 -6 a4 4 0 0 1 7.5 -.5 a3 3 0 0 1 1.5 6.5 Z","relleno":"#F7F4F1","trazo":"#B9B2AA","grosor":0.8,"mov":"sube","ciclo_ms":1300,"copias":[[-30,-50,1,0],[30,-50,1,0.5]]},"rubor":{"nombre":"Rubor","d":"M-6 0 a6 3.2 0 1 0 12 0 a6 3.2 0 1 0 -12 0 M-3.5 -1.6 l-1.6 3.2 M0 -1.9 l-1.6 3.8 M3.5 -1.6 l-1.6 3.2","relleno":"#F4A3A3","trazo":"#E07A7A","grosor":0.7,"mov":"fija","ciclo_ms":2400,"copias":[[-24,9,1,0],[24,9,1,0]]},"rafaga":{"nombre":"Ráfaga","d":"M0 -56 V-63","relleno":"none","trazo":"#E8B95A","grosor":1.6,"mov":"rafaga","ciclo_ms":900,"copias":[[0,0,1,0,0],[0,0,1,0,45],[0,0,1,0,90],[0,0,1,0,135],[0,0,1,0,180],[0,0,1,0,225],[0,0,1,0,270],[0,0,1,0,315]]},"zz":{"nombre":"Zzz","d":"M-3 -3 H3 L-3 3 H3","relleno":"none","trazo":"#9C97C4","grosor":1.4,"mov":"flota","ciclo_ms":2400,"copias":[[28,-38,0.8,0],[36,-48,1,0.33],[44,-58,1.2,0.66]]},"nube":{"nombre":"Nube de pensar","d":"M-9 3 a4 4 0 0 1 1 -7.5 a5.5 5.5 0 0 1 10 -1.5 a4.5 4.5 0 0 1 6 5.5 a3.5 3.5 0 0 1 -3 4.5 h-11 a3.5 3.5 0 0 1 -3 -1z","relleno":"#F7F4FB","trazo":"#A9A4CC","grosor":0.9,"mov":"flota","ciclo_ms":2600,"copias":[[42,-52,1.25,0]]},"burbujas":{"nombre":"Burbujas","d":"M-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0","relleno":"#F7F4FB","trazo":"#A9A4CC","grosor":0.7,"mov":"flota","ciclo_ms":2600,"copias":[[30,-34,0.8,0],[35,-41,1.15,0.2]]},"remolino":{"nombre":"Remolino","d":"M0 0 a2 2 0 1 1 2 2 a4 4 0 1 1 -4 -4","relleno":"none","trazo":"#7C76A8","grosor":0.9,"mov":"gira","ciclo_ms":2200,"copias":[[42,-53,0.9,0]]},"corazones":{"nombre":"Corazones","d":"M0 4 C-6 -1 -5 -6 -2.5 -6 C-1 -6 0 -5 0 -3.5 C0 -5 1 -6 2.5 -6 C5 -6 6 -1 0 4Z","relleno":"#F59AAE","trazo":"#D86080","grosor":0.6,"mov":"sube","ciclo_ms":1800,"copias":[[32,-30,1,0],[-36,-24,0.8,0.5]]},"ondas":{"nombre":"Ondas de nervios","d":"M0 -8 q2 2 0 4 q-2 2 0 4 q2 2 0 4 q-2 2 0 4","relleno":"none","trazo":"#8FA5C8","grosor":1.2,"mov":"tiembla","ciclo_ms":300,"copias":[[-58,-6,1,0],[58,-6,1,0.5]]},"lineas":{"nombre":"Líneas de desánimo","d":"M0 0 V10","relleno":"none","trazo":"#8C9BB8","grosor":1.3,"mov":"baja","ciclo_ms":2200,"copias":[[-18,-44,1,0],[-12,-44.666666666666664,1,0.14285714285714285],[-6,-45.333333333333336,1,0.2857142857142857],[0,-46,1,0.42857142857142855],[6,-45.333333333333336,1,0.5714285714285714],[12,-44.666666666666664,1,0.7142857142857143],[18,-44,1,0.8571428571428571]]},"soplo":{"nombre":"Resoplido","d":"M-5 2 a3.2 3.2 0 0 1 1 -6 a4 4 0 0 1 7.5 -.5 a3 3 0 0 1 1.5 6.5 Z","relleno":"#F7F4F1","trazo":"#B9B2AA","grosor":0.7,"mov":"sale","ciclo_ms":1600,"copias":[[30,22,0.7,0]]},"chispa":{"nombre":"Chispas","d":"M0 0 l3 -4 l2 3 l3 -5","relleno":"none","trazo":"#E8B95A","grosor":1.3,"mov":"late","ciclo_ms":700,"copias":[[-44,-40,1,0,-30],[36,-46,1,0.5,20]]},"exclama":{"nombre":"¡!","d":"M0 -7 V1 M0 4.6 V5","relleno":"none","trazo":"#E9826A","grosor":2.2,"mov":"brinca","ciclo_ms":900,"copias":[[30,-46,1.2,0]]}},"robot":{"_":"Juan, 4-dic-2026: «los ojos de Alma, como los de un robot de bolsillo que expresa todo con los ojos: empezamos con la A y se convierten en ese tipo de ojos; de momento dejamos la nariz». Juan, 4-dic-2026: «que los ojos sean más circulares»: en reposo cada ojo es un círculo (w = h, r = la mitad); solo la forma, sin la raya que une los ojos ni ningún rasgo de un personaje. Técnica de ojos de pantalla (nunca su dibujo): cada ojo es un rectángulo redondeado (w × h, esquinas r, en unidades del logo; r se recorta a la mitad del lado más corto: al estirarse con una expresión queda una píldora) que se corta con párpados: tapa (de arriba, 0-1) con su giro ang (grados: + baja el lado de afuera, triste; − baja el de adentro, enojo), abajo (de abajo, 0-1) y feliz (el borde de abajo sube en arco: ◠). La transición dura ms y termina justo al formarse la cara: las piernas de la Λ se juntan en una raya, la raya se vuelve una píldora y la píldora se abre en el ojo con un rebote. Cada expresión trae su robot (y robot_a2 si el ojo derecho es distinto); lo que no dice es neutro.","ms":1500,"abre_ms":1300,"cerrado":0.07,"parpadeos":"Juan, 4-dic-2026: de las Λ a los ojos redondos con dos parpadeos (la Λ se cierra en una raya, abre redonda, se cierra y abre); al volver Alma (un comando, una conversación) los ojos reaparecen abriendo con dos parpadeos; al irse se cierran y se apagan.","w":80,"h":80,"r":40,"pasos":24,"neutro":{"w":1,"h":1,"tapa":0,"ang":0,"abajo":0,"feliz":0,"dx":0,"dy":0}}}};
  /* fin ROCA */
  var RS = ROCA.resortes, RT = ROCA.tamanos;
  function degr(ps) { return "linear-gradient(180deg," + ps.map(function (p) { return p[0] + " " + Math.round(p[1] * 100) + "%"; }).join(",") + ")"; }
  var SPARK = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="' + ROCA.destello.d + '"/></svg>';
  /* El logo ΛLMΛ (piedra de 120 px o más) y el monograma «ΛL» de un solo trazo (botón, chat): un trazo recortado por su
     caja (un <svg> adentro recorta solo, sin ids que choquen con otra roca en la misma página). */
  function glifo(g, cls, letras) {
    var r = g.recorte, caja = function (dd) { return '<svg x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" viewBox="' + r.join(" ") + '">' +
      '<path d="' + dd + '" fill="none" stroke="currentColor" stroke-width="' + g.trazo + '" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="12"/></svg>'; };
    /* Con letras (la cara de la roca, ROCA.cara): cada trazo del logo en su grupo, con su centro (data-c), para moverlo
       solo; se ve igual que el logo de un solo trazo. */
    var tr = letras ? g.d.split(/(?=M)/) : null;
    return '<svg class="' + cls + '" viewBox="' + g.viewBox.join(" ") + '" aria-hidden="true">' + (tr && tr.length === letras.length ? tr.map(function (dd, i) {
      var n = dd.match(/-?\d*\.?\d+/g).map(Number), xs = [], ys = [], x = 0, y = 0, op = dd.match(/[MLHV]/g), k = 0;
      op.forEach(function (o) { if (o === "H") x = n[k++]; else if (o === "V") y = n[k++]; else { x = n[k++]; y = n[k++]; } xs.push(x); ys.push(Math.max(r[1], Math.min(r[1] + r[3], y))); });
      return '<g class="san-lp" data-l="' + letras[i] + '" data-c="' + ((Math.min.apply(0, xs) + Math.max.apply(0, xs)) / 2).toFixed(1) + " " + ((Math.min.apply(0, ys) + Math.max.apply(0, ys)) / 2).toFixed(1) + '">' + caja(dd) + '</g>';
    }).join("") + glifoAcc(g) : caja(g.d)) + '</svg>';
  }
  /* Lo que la M puede volverse (ROCA.cara.m): las dos líneas del sobre y los accesorios de la cara; cada trazo se dibuja
     solo (pathLength 1) cuando la cara lo pide. */
  function glifoAcc(g) {
    var MM = ROCA.cara && ROCA.cara.m; if (!MM || !MM.accesorios) return "";
    var tr = function (k, dd, w, cap) { return '<g class="san-acc" data-acc="' + k + '" opacity="0"><path d="' + dd + '" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="' + cap + '" stroke-linejoin="round"/></g>'; };
    return '<path class="san-ojo" data-ojo="a1" fill="currentColor" opacity="0" d="M0 0"/><path class="san-ojo" data-ojo="a2" fill="currentColor" opacity="0" d="M0 0"/>' + tr("sobre", MM.sobre.d, g.trazo, "butt") + Object.keys(MM.accesorios).map(function (k) { return tr(k, MM.accesorios[k].d, g.trazo * .85, "round"); }).join("");
  }
  /* Modo instrucción (Juan, 5-dic-2026: «Alma se transforma en el botón del micrófono: no cambia Alma, pero se le van los ojos,
     el ícono del micrófono aparece en la roca… y luego de algún tiempo cambia al ícono del cuadrado»): en la misma piedra, en
     lugar de la cara, el micrófono y el cuadrado de detener, grabados como el logo. Escondidos hasta SANav.rocaInstruccion. */
  var MICROFONO = '<svg class="san-mi" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<g class="san-mi-m"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></g>' +
    '<g class="san-mi-p"><rect x="6.5" y="6.5" width="11" height="11" rx="2.4" fill="currentColor" stroke="none"/></g></svg>';
  var LOGO = glifo(ROCA.logo.completo, "san-lg san-lg-a", ROCA.cara && ROCA.cara.letras) + glifo(ROCA.logo.monograma, "san-lg san-lg-c") + MICROFONO;
  /* UNA ROCA (Juan, 16-nov-2026: «siempre tiene que ser la misma con diferentes tamaños»): el dibujo de la piedra vive solo
     aquí. El botón de todas las web apps (encajado, en la ranura), la llamada (la piedra al centro y en el pie del chat), el
     portal entre apps y la roca suelta (SANav.roca, p. ej. Health) usan este mismo marcado, a su tamaño (--d): el halo y el
     anillo proporcionales, el alabastro con su luz, el borde y, al centro, su cara: el logo, los ojos, la nariz, el
     accesorio o nada, siempre lo mismo que ya tiene (Juan, 4-dic-2026: nunca un destello en la piedra; el destello solo es la
     ✕ del menú, el estado 2 del botón, SPARK en san-g-x). La casa o la ✕ del botón van en una capa encima. Lo revisa .github/una-roca.js (en
     la app, Alma/RocaAlma.swift es su gemela, con los mismos tokens). */
  function piedraHTML(cls, attrs, extra) {
    return '<div class="' + cls + '"' + (attrs || "") + '><span class="san-st-glow"></span><span class="san-st-ring"></span><div class="san-st-body"><div class="san-st-lit"></div></div><div class="san-st-rim"></div><div class="san-st-spark">' + LOGO + '</div>' + (extra || "") + '</div>';
  }
  function svg(p, sz) { return '<svg viewBox="0 0 24 24" width="' + (sz || 19) + '" height="' + (sz || 19) + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  function icon(i) { return i && i.indexOf("<") >= 0 ? i : svg(P[i] || P.grid); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ================= estilos (todo bajo #sa-nav-root, prefijo san-) ================= */
  var GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .38 0 0 0 0 .34 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E\")";
  var MAPA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150'%3E%3Cfilter id='m'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.018' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .22 -.07'/%3E%3C/filter%3E%3Crect width='150' height='150' filter='url(%23m)'/%3E%3C/svg%3E\")";
  var STONE = MAPA + "," + GRAIN;
  /* EL BRILLO INTERNO (uno solo; Juan, 4-dic-2026: «siempre vamos a usar el del botón roca, el oficial»): luz desde adentro,
     como alabastro iluminado: el núcleo blanco cálido y el tinte melocotón claro (ROCA.material.luz); se ve igual en grande y
     en pequeño. Sus 6 colores son variables (--san-luz-0…5: núcleo y tinte) que solo cambia rocaBrillo; sin ellas, los de
     reposo. Su fuerza (LUZ_OP) multiplica toda su luz. */
  var LUZ_C = ROCA.material.luz.nucleo.concat(ROCA.material.luz.tinte).map(function (h) { return hexRgb(h).join(","); });
  var LUZ_V = function (i) { return "var(--san-luz-" + i + "," + LUZ_C[i] + ")"; };
  var LUZ = "radial-gradient(closest-side,rgba(" + LUZ_V(0) + ",.95) 0%,rgba(" + LUZ_V(1) + ",.6) 36%,rgba(" + LUZ_V(2) + ",0) 80%),linear-gradient(100deg,rgb(" + LUZ_V(3) + ") 0%,rgb(" + LUZ_V(4) + ") 50%,rgb(" + LUZ_V(5) + ") 100%)";
  var LUZ_OP = .5 * ROCA.material.luz.fuerza;
  var LUZ_MASK = "radial-gradient(closest-side,#000 0%,#000 55%,rgba(0,0,0,.78) 100%)";
  /* El color de acento (--san-t1…6, --san-acc). Por defecto el del Hub; una app puede teñirlo con SANav.update({ tint: "#4B6A94" })
     (null vuelve al del Hub). Se aplica con variables CSS en <html> y cambia con un fundido suave. Ya no tiñe el brillo
     interno de la roca: ese solo lo cambia rocaBrillo. */
  /* El halo de la roca en todas las web apps: el atardecer de la app de Alma (RocaAlma.swift: azul, lavanda, coral, durazno,
     malva). Antes era un rojo-coral propio del Hub; Juan, 19-nov-2026: «que coincida con la estética y colores de la app de ALMA». */
  /* El paquete de inicio (Juan, 4-dic-2026): «el halo y el fondo y el globo interno de la roca van unidos como un mismo
     paquete de inicio». Al abrir, siempre el fondo base, este halo (estados.alma) y la luz de siempre. Después cada uno va
     por su lado: el fondo pasa a la hora del día o al clima (js/alma-fondo.js) y el halo cambia solo con la conversación de
     Alma (gestos, Claudio, avisos de la llamada). Por eso aquí no hay manera de que el fondo tiña el halo.
     Juan, 11-dic-2026 (banco «Menú único y cielo por hora»): el brillo de Alma también va con la fase del día (el Día, este
     mismo; amanecer, atardecer y noche, los suyos). Lo tiñe solo rocaHalo con la fuente «fase» (haloFase), después de abrir
     con este halo de siempre. Decisión 035 (docs/decisiones/035-fase-del-dia.md) */
  var GRAD = degr(ROCA.halo.estados.alma);
  /* La piedra a su tamaño (--d, en px): el halo, el anillo y la sombra son fracciones del diámetro (ROCA.halo, ROCA.sombras),
     así la roca de 38 px no lleva el halo de la de 190 (antes cada lugar tenía su receta). */
  function kd(k) { return "var(--d) * " + k; }
  var AN = ROCA.halo.anillo, BR = ROCA.halo.brillo, SO = ROCA.sombras, MAT = ROCA.material;
  /* Vidrio líquido (glosario; Juan, 19-nov-2026): el material de las tarjetas del tablero (alma/inicio.html: .tvb-t, bento vivo)
     y de Pendientes (.san-vidrio). Vive solo aquí, como tokens de :root; inicio.html los usa con var(--san-vidrio-*) y una
     prueba (.github/pendientes-temas.js) se niega si vuelve a copiar los valores. */
  var VIDRIO = "--san-vidrio:linear-gradient(150deg,rgba(255,255,255,.9) 0%,rgba(255,253,251,.82) 46%,rgba(255,251,248,.86) 100%);" +
    "--san-vidrio-filtro:blur(30px) saturate(185%);" +
    "--san-vidrio-sombra:inset 0 1px 0 rgba(255,255,255,.95),inset 1px 0 0 rgba(255,255,255,.5),inset 0 -1px 0 rgba(255,255,255,.3),inset 0 0 0 1px rgba(255,255,255,.42),0 22px 46px -30px rgba(40,30,25,.55);" +
    "--san-vidrio-brillo:radial-gradient(120% 60% at 0% 0%,rgba(255,255,255,.34),rgba(255,255,255,0) 58%);" +
    "--san-atardecer:url(" + HUB + "/assets/alma/atardecer-difuso.jpg)";
  var RING_MASK = "radial-gradient(farthest-side,transparent calc(100% - " + kd(AN.afuera + AN.borde) + "),#000 calc(100% - " + kd(AN.afuera) + "),#000 calc(100% - " + kd(AN.afuera) + " + max(" + AN.banda_min_px + "px, " + kd(AN.banda) + ")),transparent 100%)";
  var GLOW_MASK = "radial-gradient(closest-side," + BR.paradas.map(function (p) { return (p[0] ? "rgba(0,0,0," + p[0] + ")" : "transparent") + " " + (p[1] ? "calc(100% - " + kd(p[1]) + ")" : "100%"); }).join(",") + ")";
  function sombra(f) { var c = hexRgb(SO.color).join(","); return [SO.lejos, SO.cerca].map(function (s) { return "0 calc(" + kd(s.y) + ") calc(" + kd(s.blur) + ") calc(" + kd(s.spread) + ") rgba(" + c + "," + +(s.alfa * (f || 1)).toFixed(3) + ")"; }).join(","); }
  var ALAB = "radial-gradient(circle at " + MAT.alabastro.centro[0] * 100 + "% " + MAT.alabastro.centro[1] * 100 + "%," + MAT.alabastro.paradas.map(function (p) { return p[0] + " " + Math.round(p[1] * 100) + "%"; }).join(",") + ")";
  var BORDE = "radial-gradient(circle at " + MAT.borde.centro[0] * 100 + "% " + MAT.borde.centro[1] * 100 + "%," + MAT.borde.brillo.map(function (p) { return "rgba(255,255,255," + p[0] + ") " + Math.round(p[1] * 100) + "%"; }).concat(MAT.borde.sombra.map(function (p) { return "rgba(0,0,0," + p[0] + ") " + Math.round(p[1] * 100) + "%"; })).join(",") + ")";
  /* El halo que respira (botón, encajada, suelta): su opacidad va de .64 a 1,36 × --halo en el ciclo del pulso. */
  var PULSO_S = ROCA.pulso.ciclo_s + "s";
  var LG = ROCA.logo;
  /* Los halos por estado: cada esfera que se comió la roca (inicio) y el naranja de Claudio. */
  var HALOS = Object.keys(ROCA.halo.esferas).map(function (k) { return ".san-scope .san-rock[data-esfera='" + k + "']{--san-halo:" + degr(ROCA.halo.esferas[k]) + "}"; }).join("");
  var TINT0 = ["#E64E37", "#EE7552", "#F59D68", "#F2A07E", "#F6B696", "#FAD0B6"];
  var tintNow = TINT0.map(hexRgb), tintRaf = 0, tintKey = "";
  function hexRgb(h) { h = String(h || "").replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); var n = parseInt(h.slice(0, 6), 16); return isNaN(n) ? [233, 130, 106] : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mixRgb(a, b, t) { return [0, 1, 2].map(function (i) { return a[i] + (b[i] - a[i]) * t; }); }
  function rgbCss(c) { return "rgb(" + c.map(Math.round).join(",") + ")"; }
  function tintStops(hex) {
    if (!hex) return TINT0.map(hexRgb);
    var b = hexRgb(hex), K0 = [0, 0, 0], W = [255, 255, 255];
    return [mixRgb(b, K0, .12), b, mixRgb(b, W, .28), mixRgb(b, W, .36), mixRgb(b, W, .5), mixRgb(b, W, .64)];
  }
  function setTint(hex) {
    var k = String(hex || ""); if (k === tintKey) return; tintKey = k;
    var from = tintNow.map(function (c) { return c.slice(); }), to = tintStops(hex), t0 = 0, el = d.documentElement;
    cancelAnimationFrame(tintRaf);
    (function step(t) {
      if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 700), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      tintNow = from.map(function (c, i) { return mixRgb(c, to[i], e); });
      tintNow.forEach(function (c, i) { el.style.setProperty("--san-t" + (i + 1), rgbCss(c)); });
      el.style.setProperty("--san-acc", rgbCss(tintNow[1]));
      if (p < 1) tintRaf = requestAnimationFrame(step);
    })(performance.now());
  }
  function scrimCss(e, g) { return ".san-scope .san-scrim[data-e='" + e + "']{background:" + g + "}"; }
  /* El fade mide 140 px más por cada lado que la pantalla: con las barras flotantes de Safari (que aparecen y se esconden
     al hacer scroll) nunca se ve su borde cortado. Los degradados se corren esos 140 px para verse igual. */
  var SX = 140;
  var LIN = function (dir) { return "linear-gradient(to " + dir + ",rgba(38,36,35,.26) 0px,rgba(38,36,35,.26) " + SX + "px,rgba(38,36,35,.18) " + (SX + 110) + "px,rgba(38,36,35,.05) " + (SX + 210) + "px,rgba(38,36,35,0) " + (SX + 290) + "px)"; };
  var RAD = function (at) {
    var p = at.split(" ").map(function (v) { return v === "0%" ? SX + "px" : "calc(100% - " + SX + "px)"; }).join(" ");
    return "radial-gradient(circle at " + p + ",rgba(38,36,35,.26) 0px,rgba(38,36,35,.17) 160px,rgba(38,36,35,.05) 280px,rgba(38,36,35,0) 380px)";
  };
  /* La roca siempre visible (Juan, 4-dic-2026; ver tapaCheck): CAPA.tope es el z-index más alto que puede usar una página
     (y lo demás de sa-nav, como el portal); cuando algo la tapa, la roca sube a CAPA.z (su --san-z), por encima del tope.
     Las páginas lo leen con SANav.capa() o var(--sa-capa-tope). .github/roca-siempre.js revisa los números.
     CAPA.base es la capa de siempre de la roca (su --san-z): la escena de la roca (.san-ov) va en base + 10. Justo debajo,
     la capa de vuelo (base + 9, SANav.capa().vuelo): lo que cae en la apertura, lo que la roca lleva en la siesta y lo que
     vuelve a su lugar pasa por ahí (js/alma-fisica.js), debajo de la roca y nunca por delante (Juan, 4-dic-2026: «el botón
     roca siempre está visible»). Más abajo (base + 8) el velo de la escena: así lo que vuela no se oscurece al pasar. */
  var CAPA = { tope: 2147483600, z: 2147483620, base: 880 };
  var CSS = [
    ".san-scope{--san-ink:#9C928A;--san-spark:#C9C1B8;--san-z:" + CAPA.base + ";font-family:Montserrat,system-ui,-apple-system,sans-serif}",
    ":root{--sa-capa-tope:" + CAPA.tope + ";--sa-capa-roca:" + (CAPA.z + 3) + ";--sa-capa-vuelo:" + (CAPA.base + 9) + "}",
    /* encima (algo la tapaba): la roca y lo suyo a su capa; el velo del menú no oscurece la hoja de encima; en la escena (el
       inicio, la llamada) solo sube la piedra: el fondo y los botones de la escena se quedan en la página y no atrapan toques */
    ".san-scope.san-encima{--san-z:" + CAPA.z + "}.san-scope.san-encima .san-scrim{opacity:0!important}",
    ".san-scope.san-encima .san-ov:not(.chat){pointer-events:none}.san-scope.san-encima .san-ov .san-rock{z-index:6}",
    ".san-scope.san-encima .san-ov:not(.chat):not(.pend):not(.noti)>:not(.san-rock):not(.san-cola):not(.san-reac):not(.san-inv){visibility:hidden!important;pointer-events:none!important}",
    /* en el hueco de una hoja (la prueba, ver huecoDe): de la escena de debajo solo se ve la roca; ni Pendientes ni el velo suben con ella */
    ".san-scope.san-hueco>:not(.san-ov),.san-scope.san-hueco .san-ov>:not(.san-rock){visibility:hidden!important;pointer-events:none!important}.san-scope.san-hueco .san-ov{pointer-events:none}",
    "#sa-nav-root[hidden]{display:none!important}",
    ".san-scope .san-scrim{position:fixed;inset:-140px;pointer-events:none;z-index:var(--san-z);opacity:.35;transition:opacity .6s cubic-bezier(.45,0,.55,1)}",
    ".san-scope .san-scrim[data-s='2']{opacity:.7}.san-scope .san-scrim[data-s='3']{opacity:.82}.san-scope .san-scrim[data-s='4']{opacity:1}.san-scope .san-scrim.moving{opacity:.2}",
    scrimCss("b", LIN("top")), scrimCss("t", LIN("bottom")), scrimCss("l", LIN("right")), scrimCss("r", LIN("left")),
    scrimCss("bl", RAD("0% 100%")), scrimCss("br", RAD("100% 100%")), scrimCss("tl", RAD("0% 0%")), scrimCss("tr", RAD("100% 0%")),
    ".san-scope .san-probe{position:fixed;left:0;bottom:0;width:0;height:0;visibility:hidden;pointer-events:none}",
    ".san-scope .san-catch{position:fixed;inset:0;z-index:calc(var(--san-z) + 1);display:none}.san-scope .san-catch.on{display:block}",
    ".san-scope .san-dots{position:fixed;inset:0;pointer-events:none;z-index:calc(var(--san-z) + 2)}",
    ".san-scope .san-dot{position:absolute;left:0;top:0;width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;background:#EEEBE7;box-shadow:inset 0 3px 5px rgba(110,90,80,.18),inset 0 -2px 3px rgba(255,255,255,.7);opacity:0;transition:opacity .35s ease,transform .5s cubic-bezier(.3,1.3,.55,1),box-shadow .25s}",
    ".san-scope .san-dots.on .san-dot{opacity:1}.san-scope .san-dot.near{transform:scale(1.4);box-shadow:inset 0 3px 5px rgba(110,90,80,.18),0 0 0 2px rgba(236,112,80,.85),0 0 14px rgba(236,112,80,.35)}",
    ".san-scope .san-nav{position:fixed;left:0;top:0;width:0;height:0;z-index:calc(var(--san-z) + 3);touch-action:none;-webkit-tap-highlight-color:transparent}",
    ".san-scope .san-nav,.san-scope .san-nav *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;box-sizing:border-box}",
    "body.san-dragging{-webkit-user-select:none;user-select:none;cursor:grabbing}",
    ".san-scope .san-abs{position:absolute;left:0;top:0;will-change:transform,opacity}",
    ".san-scope .san-grain::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background-image:" + GRAIN + "}",
    ".san-scope .san-arms{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:0}.san-scope .san-fan{position:absolute;left:0;top:0;width:0;height:0;z-index:1}.san-scope .san-core{z-index:5}",
    ".san-scope .san-arm{position:absolute;border-radius:999px;background:#E9E4DE;box-shadow:0 14px 22px -6px rgba(60,45,38,.30),0 3px 6px rgba(60,45,38,.12),inset 0 3px 5px rgba(255,255,255,.55),inset 0 -4px 7px rgba(110,90,80,.10)}",
    ".san-scope .san-item{width:0;height:0}.san-scope .san-items{position:absolute;left:0;top:0;width:0;height:0;z-index:1}",
    ".san-scope .san-btn{position:absolute;left:-29px;top:-29px;width:58px;height:58px;border-radius:50%;border:0;padding:0;margin:0;cursor:pointer;color:var(--san-ink);font:inherit;" +
      "background:radial-gradient(120% 120% at 50% 20%,#F4F1EE 0%,#ECE8E3 55%,#E3DED8 100%);--lx:0;--ly:0;--la:0;" +
      "box-shadow:inset calc(var(--lx)*1px) calc(var(--ly)*1px) 10px rgba(238,116,82,var(--la)),0 7px 12px -5px rgba(96,76,66,.24),0 1px 3px rgba(96,76,66,.10),inset 0 2px 4px rgba(255,255,255,.55),inset 0 -4px 7px rgba(110,90,80,.09);" +
      "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;transition:transform .55s cubic-bezier(.3,1.25,.55,1),box-shadow .4s ease,background .3s;-webkit-tap-highlight-color:transparent}",
    ".san-scope .san-btn svg{position:relative;z-index:1;transition:color .25s;filter:drop-shadow(0 1px 0 rgba(255,255,255,.75)) drop-shadow(0 -.6px 0 rgba(90,70,60,.30))}",
    ".san-scope .san-btn .san-t{position:relative;z-index:1;font:600 8.6px/1 Montserrat,system-ui,sans-serif;letter-spacing:.01em;white-space:nowrap;color:var(--san-ink);text-shadow:0 1px 0 rgba(255,255,255,.75)}",
    ".san-scope .san-btn.pressed,.san-scope .san-btn[aria-current='page']{transform:scale(.94);transition:transform .12s ease-out,box-shadow .14s ease-out;background:radial-gradient(120% 120% at 50% 80%,#EFEBE7 0%,#E6E1DB 60%,#DED8D1 100%);" +
      "box-shadow:inset calc(var(--lx)*1px) calc(var(--ly)*1px) 9px rgba(238,116,82,var(--la)),inset 0 3px 6px rgba(100,80,70,.22),inset 0 -1px 2px rgba(255,255,255,.5)}",
    ".san-scope .san-btn[aria-current='page'] svg{color:#E0613F}",
    ".san-scope .san-btn:focus-visible{outline:2px solid var(--san-acc,#E9826A);outline-offset:6px}",
    ".san-scope .san-badge{position:absolute;top:-4px;right:-5px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#E9826A;color:#fff;font:600 9.5px/18px Montserrat,system-ui,sans-serif;text-align:center;z-index:2;box-shadow:0 0 0 2.5px #EDE9E4,0 2px 4px rgba(200,90,60,.25)}",
    ".san-scope .san-fanb .san-btn{left:-30px;top:-30px;width:60px;height:60px;gap:3px;box-shadow:0 12px 18px -6px rgba(90,70,60,.32),0 3px 5px rgba(90,70,60,.14),inset 0 2px 4px rgba(255,255,255,.55),inset 0 -4px 7px rgba(110,90,80,.10)}",
    ".san-scope .san-btn.san-foco{outline:2.5px solid var(--san-acc,#E9826A);outline-offset:3px;transform:scale(1.08)}",
    ".san-scope .san-fanb .san-btn.pressed{box-shadow:inset 0 3px 6px rgba(100,80,70,.22),inset 0 -1px 2px rgba(255,255,255,.5)}",
    ".san-scope .san-fanb img{width:21px;height:21px;object-fit:contain;position:relative;z-index:1;pointer-events:none;filter:drop-shadow(0 1px 0 rgba(255,255,255,.75))}",
    ".san-scope .san-core{width:0;height:0;animation:san-core " + PULSO_S + " ease-in-out infinite}",
    "@keyframes san-core{0%,100%{scale:1}50%{scale:" + (1 + ROCA.pulso.quieta) + "}}",
    ".san-scope .san-body{position:absolute;left:0;top:0;width:0;height:0;transition:transform " + RS.boton_s + "s " + RS.boton + "}",
    /* El botón ES la piedra (Hub #1067): piedraHTML a su tamaño (boton, 74 px; encajado o en la ranura se escala entero), con
       el halo, el anillo y la sombra proporcionales. Encima, en su capa, la casa o la ✕. Lo que antes era su propio halo
       (encender al apretar, cargar, la voz minimizada, el empuje) mueve el mismo --halo y la misma luz (--lit) de la piedra. */
    ".san-scope .san-face{position:absolute;left:" + (-RT.boton / 2) + "px;top:" + (-RT.boton / 2) + "px;width:" + RT.boton + "px;height:" + RT.boton + "px;border-radius:50%;border:0;padding:0;margin:0;cursor:pointer;color:var(--san-ink);touch-action:none;-webkit-tap-highlight-color:transparent;outline:none;background:transparent}",
    ".san-scope .san-rock.san-bt{inset:0;width:auto;height:auto;visibility:inherit;pointer-events:none;cursor:inherit;will-change:auto;--d:" + RT.boton + "px;--sombra:.6;--halo:calc(" + ROCA.halo.opacidad.reposo + " + .9 * var(--pull,0));--lit:calc(" + MAT.luz.boton + " + .6 * var(--pull,0));transition:--halo .35s ease,box-shadow .35s ease}",
    ".san-scope .san-face[data-mode='home'] .san-bt{--lit:.26}.san-scope .san-face[data-mode='close'] .san-bt{--lit:.4}",
    ".san-scope .san-face.charge .san-bt,.san-scope .san-face.lift .san-bt{--lit:.68}",
    ".san-scope .san-core.hot .san-bt{--halo:.8;transition-duration:.12s}.san-scope .san-core.charge .san-bt{--halo:1.05;transition-duration:.28s}",
    "@keyframes san-surge{0%{--halo:1.2}100%{--halo:" + ROCA.halo.opacidad.reposo + "}}.san-scope .san-core.surge .san-bt{animation:san-surge 1.1s cubic-bezier(.22,.61,.36,1)}",
    ".san-scope .san-core.alma-live .san-bt{--halo:calc(.6 + 1.2 * var(--voice,0));--lit:calc(.28 + .7 * var(--voice,0) + .6 * var(--pull,0))}",
    ".san-scope .san-st-rim{opacity:var(--sombra,1)}",
    "@keyframes san-sombra{0%,100%{opacity:calc(.7*var(--sombra,1))}50%{opacity:var(--sombra,1)}}",
    ".san-scope .san-body.pressed{transform:scale(" + RS.apretar + ");transition:transform .12s ease-out}",
    ".san-scope .san-face.pressed .san-bt{box-shadow:" + sombra(.6) + "}",
    ".san-scope .san-body.pressed.charge{transform:scale(1);transition:transform .28s cubic-bezier(.3,1.2,.55,1)}",
    ".san-scope .san-body.lift{transform:scale(" + RS.alzar + ")}",
    ".san-scope .san-face.lift .san-bt{box-shadow:" + sombra(1.3) + "}",
    ".san-scope .san-face:focus-visible{outline:2px solid var(--san-acc,#E9826A);outline-offset:13px}",
    ".san-scope .san-g{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;z-index:1;transition:opacity .4s ease,transform .6s cubic-bezier(.3,1.25,.55,1),filter .4s ease}",
    ".san-scope .san-g svg{filter:drop-shadow(0 1px 0 rgba(255,255,255,.75)) drop-shadow(0 -.6px 0 rgba(90,70,60,.30))}",
    ".san-scope .san-g .san-t{font:600 8.8px/1 Montserrat,system-ui,sans-serif;letter-spacing:.03em;color:var(--san-ink);text-shadow:0 1px 0 rgba(255,255,255,.7)}",
    ".san-scope .san-face[data-mode='idle'] .san-g-home,.san-scope .san-face[data-mode='idle'] .san-g-x,.san-scope .san-face[data-mode='home'] .san-st-spark,.san-scope .san-face[data-mode='home'] .san-g-x,.san-scope .san-face[data-mode='close'] .san-st-spark,.san-scope .san-face[data-mode='close'] .san-g-home{opacity:0;transform:scale(.75);filter:blur(4px)}",
    ".san-scope .san-face[data-mode='close'] .san-g-x{color:#E9826A}.san-scope .san-face[data-mode='close'] .san-g-x svg{transform:rotate(45deg)}",
    ".san-scope .san-hint{position:fixed;z-index:calc(var(--san-z) + 4);max-width:min(300px,calc(100vw - 32px));font:500 11.5px/1.45 Montserrat,system-ui,sans-serif;color:#3E3F3F;background:#F3F0EC;padding:10px 14px;border-radius:16px;box-shadow:0 10px 18px -8px rgba(96,76,66,.28),inset 0 2px 3px rgba(255,255,255,.6);opacity:0;pointer-events:none;transform:translate(-50%,-100%) translateY(8px);transition:opacity .45s ease,transform .6s cubic-bezier(.3,1.25,.55,1);text-align:center}",
    ".san-scope .san-hint b{font-weight:600}.san-scope .san-hint span{display:block;white-space:nowrap}",
    ".san-scope .san-hint[data-side='down']{transform:translate(-50%,0) translateY(-8px)}.san-scope .san-hint[data-side='right']{transform:translate(0,-50%) translateX(-8px)}.san-scope .san-hint[data-side='left']{transform:translate(-100%,-50%) translateX(8px)}",
    ".san-scope .san-hint.on{opacity:1;transform:translate(-50%,-100%)}.san-scope .san-hint.on[data-side='down']{transform:translate(-50%,0)}.san-scope .san-hint.on[data-side='right']{transform:translate(0,-50%)}.san-scope .san-hint.on[data-side='left']{transform:translate(-100%,-50%)}",
    /* «Reducir movimiento»: la roca quieta, sin gelatina, con el halo fijo (ROCA.halo.opacidad.reducir). */
    "@media (prefers-reduced-motion:reduce){.san-scope .san-core,.san-scope .san-st-rim,.san-scope .san-core.surge .san-bt{animation:none}.san-scope .san-rock.san-bt,.san-scope .san-rock.san-rs{--halo:" + ROCA.halo.opacidad.reducir + "}.san-scope .san-scrim{transition:none}.san-scope .san-btn,.san-scope .san-face,.san-scope .san-g,.san-scope .san-body,.san-scope .san-bt{transition-duration:.01s!important}}",
    ".san-scope .san-ph{position:fixed;z-index:calc(var(--san-z) + 12);white-space:nowrap;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.04em;color:#3E3F3F;background:rgba(243,240,236,.94);padding:8px 13px;border-radius:999px;box-shadow:0 8px 16px -8px rgba(96,76,66,.3);transform:translate(-50%,-50%) scale(.9);opacity:0;pointer-events:none;transition:opacity .25s,transform .4s cubic-bezier(.3,1.3,.55,1)}",
    ".san-scope .san-ph.on{opacity:1;transform:translate(-50%,-50%) scale(1)}",
    ".san-scope .san-ov{position:fixed;inset:0;z-index:calc(var(--san-z) + 10);pointer-events:none;font-family:Montserrat,system-ui,sans-serif;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.san-scope .san-ov.on{pointer-events:auto}",
    /* La llamada sobre el atardecer de la app de Alma (LlamadaVista.swift), no sobre una sombra gris: la página se ve apenas detrás. */
    ".san-scope .san-ov-bg{position:absolute;inset:0;opacity:0;transition:opacity .7s cubic-bezier(.45,0,.55,1);background:linear-gradient(180deg,rgba(92,107,135,.95) 0%,rgba(158,145,158,.94) 32%,rgba(242,179,148,.94) 62%,rgba(250,166,128,.95) 100%)}",
    ".san-scope .san-ov.on .san-ov-bg{opacity:1}.san-scope .san-ov.min .san-ov-bg{opacity:.22}",
    /* Alma vive en la isla de la app (Decisión 059, SANav.enIsla): el botón roca no se ve ni recibe el dedo */
    "#sa-nav-root.san-isla-app .san-core{visibility:hidden!important;pointer-events:none!important}",
    /* escena (inicio de la app de Alma): solo la piedra con sus botones sobre el fondo de la página */
    ".san-scope.san-escena>:not(.san-ov):not(.san-ph):not(.san-rueda):not(.san-velo){display:none!important}",   // la rueda (T6) también se ve sobre la piedra del inicio
    /* el velo de la escena (la sombra suave alrededor de la piedra) va afuera de la escena, en su propia capa (CAPA.base + 8):
       debajo de la capa de vuelo, para que lo que cae detrás de la roca no se oscurezca al pasar ni cambie de color al llegar */
    ".san-scope .san-ov.escena .san-ov-bg{background:none}",
    ".san-scope .san-velo{position:fixed;inset:0;z-index:" + (CAPA.base + 8) + ";pointer-events:none;opacity:0;transition:opacity .7s cubic-bezier(.45,0,.55,1);background:radial-gradient(circle at 50% 62%,rgba(40,30,32,.2) 0px,rgba(40,30,32,.08) 260px,rgba(40,30,32,0) 520px)}",
    ".san-scope .san-ov.escena.on~.san-velo{opacity:1}.san-scope .san-ov.escena.min~.san-velo{opacity:.22}",
    ".san-scope .san-ov.escena .san-ov-tip{display:none}.san-scope .san-ov.quieta .san-ob.end{display:none}.san-scope .san-ob.start{display:none}.san-scope .san-ov.escena.quieta .san-ob.start{display:grid}.san-scope .san-ob.start svg{color:#2E9E6B}",
    "@property --halo{syntax:'<number>';inherits:true;initial-value:.5}",
    /* el cometa del Carril (viajeCola): un lienzo detrás de la piedra, sin toques */
    ".san-scope .san-cola{position:absolute;left:0;top:0;pointer-events:none}",
    /* La capa de la escena juguetona de la apertura (escenaFin, esMarca, esPolvo): debajo de la roca; nada la tapa. */
    ".san-scope .san-esc{position:absolute;inset:0;pointer-events:none;overflow:visible}",
    ".san-scope .san-esc-m{position:absolute;left:0;top:0;font:800 26px/1 Montserrat,system-ui,sans-serif;font-style:normal;color:#FFF8EC;text-shadow:0 0 10px rgba(242,160,126,.9),0 1px 3px rgba(70,50,40,.45);transform-origin:50% 100%;opacity:0}",
    ".san-scope .san-esc-p{position:absolute;left:0;top:0;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:rgba(255,250,244,.85);opacity:0}",
    /* la reacción de un gesto (gestoReac): una tarjetita con una palabra y el color de su esfera, aparte de la roca */
    ".san-scope .san-reac{position:absolute;left:0;top:0;display:flex;align-items:center;box-sizing:border-box;height:" + ROCA.gestos.reaccion.alto + "px;line-height:1;padding:1px 12px 0;border-radius:" + ROCA.gestos.reaccion.alto / 2 + "px;font:600 12px Montserrat,system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;color:" + SO.color + ";box-shadow:0 6px 16px rgba(" + hexRgb(SO.color).join(",") + ",.22);pointer-events:none;opacity:0;transition:opacity .3s ease;will-change:transform,opacity}",
    ".san-scope .san-reac.on{opacity:" + ROCA.gestos.reaccion.opacidad + "}",
    /* la pista de un invitado del mes (invPista, Hub #1209 T5): su objeto chiquito junto a la roca mientras viaja */
    ".san-scope .san-inv{position:absolute;left:0;top:0;width:" + ROCA.invitados.pista.px + "px;height:" + ROCA.invitados.pista.px + "px;margin:" + (-ROCA.invitados.pista.px / 2) + "px 0 0 " + (-ROCA.invitados.pista.px / 2) + "px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.9);color:" + SO.color + ";box-shadow:0 4px 12px rgba(" + hexRgb(SO.color).join(",") + ",.18);pointer-events:none;opacity:0;transition:opacity .35s ease;will-change:transform,opacity}",
    ".san-scope .san-inv.on{opacity:" + ROCA.invitados.pista.alfa + "}.san-scope .san-inv svg{width:76%;height:auto;display:block}",
    /* «Probar la roca» (rocaProbar, Hub #1209 T5): el escenario lo pone la página; adentro, la misma roca suelta */
    ".san-scope.san-pr{position:relative;overflow:hidden}.san-scope .san-pr-r{position:absolute;left:0;top:0;width:0;height:0;will-change:transform}",
    ".san-scope .san-pr-r .san-rock.san-rs{position:absolute;left:calc(var(--d) / -2);top:calc(var(--d) / -2)}.san-scope.san-pr .san-inv{z-index:2}",
    ".san-scope .san-rock{position:absolute;left:0;top:0;width:0;height:0;border-radius:50%;visibility:hidden;will-change:transform;touch-action:none;cursor:pointer;pointer-events:auto;--d:" + RT.inicio.min + "px;--halo:" + ROCA.halo.opacidad.reposo + ";--lit:" + MAT.luz.reposo + ";box-shadow:" + sombra() + "}",
    /* El astro del inicio (astroPon): en la órbita de Alma, fuera de ella; gira con el resorte calmado y su hijo gira al revés
       (la luna no se voltea). Solo con Alma quieta en el inicio (.san-astro-on); con «reducir movimiento», sin transición. */
    ".san-scope .san-astro{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;visibility:hidden;opacity:0;transform:rotate(var(--astro-a,0deg));transition:transform 1.2s var(--resorte,cubic-bezier(.3,1.3,.55,1)),opacity .6s ease,visibility 0s linear .6s}" +
    ".san-scope .san-rock.san-astro-on .san-astro{visibility:inherit;opacity:1;transition:transform 1.2s var(--resorte,cubic-bezier(.3,1.3,.55,1)),opacity .6s ease,visibility 0s}" +
    ".san-scope .san-astro-b{position:absolute;left:0;top:calc(var(--d) * -" + (.5 + ROCA.astro.orbita) + ");width:0;height:0;transform:rotate(calc(var(--astro-a,0deg) * -1));transition:transform 1.2s var(--resorte,cubic-bezier(.3,1.3,.55,1))}" +
    ".san-scope .san-astro-b svg{position:absolute;overflow:visible;transition:opacity 60s linear}.san-scope .san-astro-sol{width:calc(var(--d) * " + (ROCA.astro.sol_halo * 2) + ");height:calc(var(--d) * " + (ROCA.astro.sol_halo * 2) + ");left:calc(var(--d) * -" + ROCA.astro.sol_halo + ");top:calc(var(--d) * -" + ROCA.astro.sol_halo + ")}" +
    ".san-scope .san-astro-luna{width:calc(var(--d) * " + (ROCA.astro.luna * 2 * ROCA.astro.halo) + ");height:calc(var(--d) * " + (ROCA.astro.luna * 2 * ROCA.astro.halo) + ");left:calc(var(--d) * -" + (ROCA.astro.luna * ROCA.astro.halo) + ");top:calc(var(--d) * -" + (ROCA.astro.luna * ROCA.astro.halo) + ")}" +
    ".san-scope .san-astro.quieto,.san-scope .san-astro.quieto .san-astro-b,.san-scope .san-astro.quieto svg{transition:none}" +
    "@media (prefers-reduced-motion:reduce){.san-scope .san-astro,.san-scope .san-astro-b,.san-scope .san-astro-b svg{transition:none}}",
    HALOS,
    /* el material de las esferas del inicio (no son roca, pero son de la misma piedra): ROCA.material.esfera */
    ":root{--san-esfera:radial-gradient(circle at " + MAT.esfera.centro[0] * 100 + "% " + MAT.esfera.centro[1] * 100 + "%," + MAT.esfera.paradas.map(function (p) { return p[0] + " " + Math.round(p[1] * 100) + "%"; }).join(",") + ");" + VIDRIO + "}",
    ".san-scope .san-st-ring,.san-scope .san-st-glow{position:absolute;border-radius:50%;pointer-events:none;background:var(--san-halo," + GRAD + ")}",
    ".san-scope .san-st-ring{inset:calc(" + kd(-AN.afuera) + ");-webkit-mask:" + RING_MASK + ";mask:" + RING_MASK + "}",
    /* Un solo halo (Juan, 4-dic-2026): este brillo y el anillo de arriba, con el degradado de su estado (--san-halo). Una
       expresión o un aviso no le suman otra capa: lo tiñen (--san-halo) y le suben la luz (--halo-mas) con rocaHalo. La luz
       que suben llena lo que le falta al halo para 1 (h + m × (1 − h)): nunca se pasa ni aplana el pulso del aviso. */
    ".san-scope .san-st-glow{inset:calc(" + kd(-BR.afuera) + ");opacity:calc(var(--halo) + var(--halo-mas,0) * max(0, 1 - var(--halo)));-webkit-mask:" + GLOW_MASK + ";mask:" + GLOW_MASK + "}",
    /* El Arranque de la app (Decisión 105 (docs/decisiones/105-arranque-aterriza-en-la-roca.md); SANav.aterriza): mientras el
       portal de la app aterriza, la roca espera escondida (san-at); al aparecer, la piedra entra entera y solo su halo y su
       anillo suben de 0 a lo suyo en ROCA.arranque.cruce_ms (san-at-h → san-at-s), lo mismo que tarda en irse la del portal:
       así nunca hay dos halos sumados ni una piedra aclarada a medias. Solo opacidad: el color sigue siendo el de var(--san-halo). */
    ".san-scope .san-rock.san-at{opacity:0!important}.san-scope .san-rock.san-at-h .san-st-glow,.san-scope .san-rock.san-at-h .san-st-ring{opacity:0!important;transition:none!important}" +
      ".san-scope .san-rock.san-at-s .san-st-glow,.san-scope .san-rock.san-at-s .san-st-ring{transition:opacity " + ROCA.arranque.cruce_ms + "ms ease-in-out}",
    ".san-scope .san-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}",
    /* el halo que respira (todas menos la del centro, que la mueve la voz cuadro a cuadro) */
    "@keyframes san-halo{" + ROCA.halo.opacidad.respira.map(function (r, i) { return (i ? "50%" : "0%,100%") + "{opacity:calc(var(--halo) * " + r + " + var(--halo-mas,0) * max(0, 1 - var(--halo) * " + r + "))}"; }).join("") + "}",
    ".san-scope .san-rock.san-bt .san-st-glow,.san-scope .san-rock.san-rs .san-st-glow{animation:san-halo " + PULSO_S + " ease-in-out infinite}",
    ".san-scope .san-st-body{position:absolute;inset:0;border-radius:50%;overflow:hidden;-webkit-mask-image:-webkit-radial-gradient(white,black);transform:translateZ(0);background:" + ALAB + "}",
    ".san-scope .san-ex{position:absolute;left:-30%;top:-30%;width:160%;height:160%;overflow:visible;pointer-events:none;z-index:3}",
    ".san-vuela{position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;overflow:visible;will-change:transform,opacity}",
    "@keyframes san-recibe{0%{scale:1}35%{scale:1.16;box-shadow:0 0 0 7px rgba(233,130,106,.22)}65%{scale:.95}100%{scale:1;box-shadow:0 0 0 0 rgba(233,130,106,0)}}.san-recibe{animation:san-recibe .8s cubic-bezier(.3,1.3,.5,1)}",
    ".san-scope .san-st-body::before{content:'';position:absolute;inset:0;background-image:" + GRAIN + ";background-size:" + MAT.grano.tam_px + "px " + MAT.grano.tam_px + "px;opacity:" + MAT.grano.opacidad + "}",
    ".san-scope .san-st-lit{position:absolute;inset:0;border-radius:50%;background:" + LUZ + ";-webkit-mask:" + LUZ_MASK + ";mask:" + LUZ_MASK + ";opacity:calc((var(--lit) + var(--av-luz,0) + var(--brillo-mas,0))*" + LUZ_OP + ")}",
    ".san-scope .san-st-rim{position:absolute;inset:0;border-radius:50%;background:" + BORDE + "," + MAPA + ";background-size:100% 100%;background-repeat:no-repeat;animation:san-sombra " + PULSO_S + " ease-in-out infinite}",
    /* Al centro: el logo (ΛLMΛ desde 120 px, «ΛL» más chica) o la cara que tenga, también cuando Alma hace algo (en llamada,
       pensando, mejorando): nada lo cambia por un destello (Juan, 4-dic-2026). Grabados en la piedra: luz abajo, sombra arriba. */
    ".san-scope .san-st-spark{position:absolute;inset:0;display:grid;place-items:center;color:" + ROCA.destello.color + ";pointer-events:none;container-type:inline-size;transition:opacity .4s ease,transform .6s " + RS.boton + ",filter .4s ease}",
    ".san-scope .san-st-spark>svg{grid-area:1/1;transition:opacity .35s ease,transform .5s " + RS.boton + "}",
    ".san-scope .san-lg{height:auto;overflow:visible;color:" + LG.color + ";filter:drop-shadow(0 1px 0 rgba(255,255,255,.85)) drop-shadow(0 -.8px 0 rgba(80,70,60,.30))}",
    ".san-scope .san-lg-a{display:none;width:" + LG.completo.ancho * 100 + "%}.san-scope .san-lg-c{width:" + LG.monograma.ancho * 100 + "%}",
    "@container (min-width:" + LG.grande_desde + "px){.san-scope .san-lg-a{display:block}.san-scope .san-lg-c{display:none}}",
    /* Alma es una sola: con su cara (ROCA.cara), la roca lleva el mismo dibujo a cualquier tamaño (los ojos), sin logo chico aparte. */
    ".san-scope .san-cara .san-lg-a{display:block!important}.san-scope .san-cara .san-lg-c{display:none!important}",
    /* Modo instrucción: se van la cara y el logo (con un fundido) y aparece el micrófono; con san-instr-para, el cuadrado. */
    ".san-scope .san-mi{width:36%;height:auto;overflow:visible;color:" + LG.color + ";filter:drop-shadow(0 1px 0 rgba(255,255,255,.85)) drop-shadow(0 -.8px 0 rgba(80,70,60,.30));opacity:0;transform:scale(.6)}",
    ".san-scope .san-mi g{transition:opacity .25s ease,transform .4s " + RS.boton + ";transform-origin:12px 12px}.san-scope .san-mi-p{opacity:0;transform:scale(.3) rotate(-45deg)}",
    "html.san-instr .san-scope .san-st-spark>.san-lg{opacity:0!important;transform:scale(.7)}html.san-instr .san-scope .san-st-spark>.san-mi{opacity:1;transform:none}",
    "html.san-instr-para .san-scope .san-mi-m{opacity:0;transform:scale(.3)}html.san-instr-para .san-scope .san-mi-p{opacity:1;transform:none}",
    "@container (max-width:" + LG.monograma.chico_hasta + "px){.san-scope .san-lg-c{width:" + LG.monograma.ancho_chico * 100 + "%;color:" + LG.color_chico + ";filter:drop-shadow(0 .5px 0 rgba(255,255,255,.8))}}",
    "@media (prefers-reduced-motion:reduce){.san-scope .san-st-glow{animation:none!important}.san-scope .san-st-spark,.san-scope .san-st-spark>svg{transition-duration:.01s}}",
    ".san-scope .san-ov-ui{position:absolute;left:50%;top:calc(44% + min(33vw,20vh,135px) + 34px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:16px;width:min(320px,calc(100% - 32px));opacity:0;scale:.96;transition:opacity .16s ease,scale .2s ease}",
    ".san-scope .san-ov.on .san-ov-ui{opacity:1;scale:1;transition:opacity 1.1s cubic-bezier(.45,0,.55,1) .55s,scale 1.3s cubic-bezier(.22,.61,.36,1) .55s}",
    ".san-scope .san-ov.chat .san-ov-ui,.san-scope .san-ov.min .san-ov-ui{opacity:0;pointer-events:none;transition:opacity .16s ease}.san-scope .san-ov.ending .san-ov-ui{opacity:.25;transition:opacity .2s ease}",
    ".san-scope .san-ov-st{font:600 10.5px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#F5F1EC;text-shadow:0 1px 6px rgba(40,30,25,.35)}",
    ".san-scope .san-ov-cap{font:500 15px/1.45 Montserrat,system-ui,sans-serif;color:#FFFDFB;text-align:center;min-height:44px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;text-shadow:0 1px 8px rgba(40,30,25,.45);text-wrap:balance;transition:opacity .9s cubic-bezier(.45,0,.55,1)}",
    ".san-scope .san-ov-cap.in{opacity:0;transition:none}",
    /* El karaoke B (Juan, 2-dic-2026): la caja de vidrio con dos renglones; la palabra que suena en coral.
       El mismo vidrio que el botón de Silencio y los demás botones redondos del inicio (Juan, 4-dic-2026: «el cuadro de
       subtítulos tiene que tener las mismas características que tienen los botones como el botón de mute… diseño, brillos,
       color… y también en el tema físico y de motions»): el fondo, el esmerilado y el filo de luz de .ajustes
       (alma/inicio.html; .github/llamada-roca.js revisa que sigan iguales). Lo físico (flotar, peso al apretarlo, levitar,
       caer con gravedad) se lo da js/alma-fisica.js por su data-fisica="bloque" data-material="vidrio", como a los botones:
       por eso aquí no lleva transición de scale (la física escribe translate, rotate y scale en cada cuadro). */
    ".san-scope .san-ov-cap.kar{display:block;-webkit-line-clamp:unset;line-clamp:unset;text-align:left;font:500 21px/1.38 'Cormorant Garamond',Georgia,serif;padding:14px 18px;border-radius:20px;background:rgba(255,255,255,.18);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.35);text-shadow:none;box-sizing:border-box;width:min(92vw,420px);margin-left:auto;margin-right:auto}",
    ".san-scope .san-ov-cap.kar .ka{opacity:.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".san-scope .san-ov-cap.kar .kn{white-space:nowrap;overflow:hidden}",
    ".san-scope .san-ov-cap.kar .kf{opacity:.45}",
    ".san-scope .san-ov-cap.kar .kw{background:rgba(236,122,102,.85);border-radius:7px;padding:0 4px;margin:0 -2px}",
    /* El karaoke con Alma minimizada (Juan, 4-dic-2026: «cuando Alma está minimizada… el cuadro de subtítulos no se ve en la
       pantalla»): la misma caja, más chica y en vidrio oscuro (va sobre cualquier página), junto al botón y hacia el centro de
       la pantalla, sin tocarlo nunca (mcapLugar). Es un espejo de .san-ov-cap: lo que sale ahí sale aquí. */
    ".san-scope .san-mcap{position:fixed;left:50%;top:0;z-index:calc(var(--san-z) + 11);width:min(360px,calc(100% - 32px));box-sizing:border-box;pointer-events:none;padding:9px 15px;border-radius:16px;background:rgba(46,42,40,.78);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 10px 24px -12px rgba(40,30,25,.45);color:#FFFDFB;font:500 14px/1.42 Montserrat,system-ui,sans-serif;text-align:center;opacity:0;transform:translate(-50%,6px);transition:opacity .35s cubic-bezier(.45,0,.55,1),transform .45s cubic-bezier(.22,.61,.36,1)}",
    ".san-scope .san-mcap.on{opacity:1;transform:translate(-50%,0)}",
    ".san-scope .san-mcap:not(.kar){display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;text-wrap:balance}",
    ".san-scope .san-mcap.kar{text-align:left;font:500 18px/1.36 'Cormorant Garamond',Georgia,serif}",
    ".san-scope .san-mcap .ka{opacity:.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-mask-image:linear-gradient(180deg,transparent,#000 75%);mask-image:linear-gradient(180deg,transparent,#000 75%)}",
    ".san-scope .san-mcap .kn{white-space:nowrap;overflow:hidden}.san-scope .san-mcap .kf{opacity:.5}",
    ".san-scope .san-mcap .kw{background:rgba(236,122,102,.9);border-radius:6px;padding:0 4px;margin:0 -2px}",
    "@media (prefers-reduced-motion:reduce){.san-scope .san-mcap{transition:opacity .01s}}",
    /* El espacio fijo de los subtítulos (Juan, 4-dic-2026: «nunca debe ni siquiera tocar Alma»; rocaSubZona y subLugar): en la
       llamada con la roca grande al centro, lo de debajo de la roca empieza en --san-pie (donde acaba la roca más grande que
       puede ponerse) y el estado o los subtítulos comparten un solo lugar de --san-sub-alto; los botones van debajo y no se
       mueven. Si el texto no cabe, se recorre hacia arriba dentro de la caja (el renglón viejo se desvanece). Gana a lo que
       acomode la página (!important): la roca manda. */
    ".san-scope .san-ov.san-sub .san-ov-ui{top:var(--san-pie)!important;bottom:auto!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:min(420px,calc(100% - 32px))!important;display:grid!important;grid-template-rows:var(--san-sub-alto) auto;row-gap:var(--san-sub-hueco);justify-items:center;align-items:start}",
    ".san-scope .san-ov.san-sub .san-ov-st,.san-scope .san-ov.san-sub .san-ov-cap{grid-area:1/1;max-width:100%}",
    ".san-scope .san-ov.san-sub .san-ov-cap{min-height:0!important;max-height:100%;overflow:hidden;box-sizing:border-box}",
    ".san-scope .san-ov.san-sub .san-ov-cap.kar{width:100%;margin:0;display:flex;flex-direction:column;justify-content:flex-end}.san-scope .san-ov.san-sub .san-ov-cap.kar>*{flex:none}",
    ".san-scope .san-ov.san-sub .san-ov-cap.kar .ka{-webkit-mask-image:linear-gradient(180deg,transparent,#000 75%);mask-image:linear-gradient(180deg,transparent,#000 75%)}",
    ".san-scope .san-ov.san-sub-chica .san-ov-cap.kar{font-size:18px;padding:7px 14px;border-radius:16px}.san-scope .san-ov.san-sub-chica .san-ov-cap:not(.kar){-webkit-line-clamp:1;line-clamp:1}",
    ".san-scope .san-ov.san-sub .san-ov-btns{grid-area:2/1}.san-scope .san-ov.san-sub .san-ov-tip{display:none}",
    /* «Te escucho» o «Alma habla» y los subtítulos nunca a la vez (Juan, 4-dic-2026): con subtítulos, el estado se va. */
    ".san-scope .san-ov-ui:has(>.san-ov-cap:not(:empty))>.san-ov-st{display:none}",
    ".san-scope .san-ov-btns{display:flex;gap:22px}.san-scope .san-ob[hidden]{display:none}",
    /* «Pregúntale a Alma» (antes «Chat», Juan 21-nov-2026): en dos líneas para no chocar con «Iniciar llamada». */
    ".san-scope .san-ob[data-a=\"chat\"] span{white-space:normal;width:84px;text-align:center;line-height:1.3}",
    /* Pendientes de Claude (solo la app de Alma): tercer botón con su número y una lista que se abre a pantalla completa */
    ".san-scope .san-badge{position:absolute;top:-5px;right:-5px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#E9826A;color:#fff;font:700 9.5px/17px Montserrat,system-ui,sans-serif;font-style:normal;text-align:center;box-shadow:0 3px 8px -3px rgba(233,130,106,.8)}",
    /* la burbuja de pendientes: arriba a la izquierda, con el mismo diseño del botón de Ajustes (arriba a la derecha) */
    ".san-scope .san-ov.suelta .san-pendb{opacity:0!important;pointer-events:none!important}",
    ".san-scope .san-pendb{position:fixed;left:max(16px,env(safe-area-inset-left));top:max(14px,calc(env(safe-area-inset-top) + 6px));width:40px;height:40px;margin:0;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;pointer-events:auto;color:#FFFDFB;background:rgba(255,255,255,.18);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.35);transition:opacity .4s ease,scale .3s cubic-bezier(.3,1.35,.55,1)}",
    ".san-scope .san-pendb[hidden]{display:none}.san-scope .san-ov.chat .san-pendb,.san-scope .san-ov.pend .san-pendb,.san-scope .san-ov.noti .san-pendb{opacity:0;pointer-events:none}.san-scope .san-pendb:active{scale:.9}",
    /* notificaciones: la misma burbuja, junto a la de pendientes; su hoja es la misma de pendientes */
    ".san-scope .san-pendb.san-notib{left:calc(max(16px,env(safe-area-inset-left)) + 50px)}.san-scope .san-notib .san-badge:empty{display:none}",
    ".san-scope .san-ov.pend .san-noti{opacity:0;transform:translateY(24px);pointer-events:none}.san-scope .san-ov.noti .san-noti{opacity:1;transform:none;pointer-events:auto}",
    ".san-scope .san-nt{flex:none;background:#fff;border-radius:20px;padding:14px 18px;box-shadow:0 18px 40px -26px rgba(70,50,40,.32);border:0;text-align:left;cursor:pointer;width:100%;font:inherit;color:#3E3F3F}.san-scope .san-nt small{display:block;margin-bottom:4px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#938B8A}.san-scope .san-nt span{display:block;font:500 14px/1.5 Montserrat,system-ui,sans-serif}.san-scope .san-nt.nuevo small{color:#B54D36}",
    ".san-scope .san-nt b{display:block;margin-bottom:2px;font:600 14.5px/1.35 Montserrat,system-ui,sans-serif;color:#3E3F3F}.san-scope .san-nt .det{display:none;margin:10px 0 0;font:500 13.5px/1.5 Montserrat,system-ui,sans-serif;color:#6F6867;white-space:pre-wrap;overflow-wrap:anywhere}.san-scope .san-nt.abierta .det{display:block}",
    ".san-scope .san-nt .san-nt-p{display:inline-block;margin-top:8px;font:600 9.5px Montserrat,system-ui,sans-serif;font-style:normal;letter-spacing:.12em;text-transform:uppercase;padding:5px 9px;border-radius:999px;background:rgba(233,130,106,.16);color:#B3553E}",
    ".san-scope .san-pend{position:absolute;inset:0;z-index:4;background:#FAF8F6;display:flex;flex-direction:column;opacity:0;transform:translateY(24px);pointer-events:none;transition:opacity .45s cubic-bezier(.45,0,.55,1),transform .6s cubic-bezier(.3,1.15,.55,1);padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);box-sizing:border-box}",
    ".san-scope .san-ov.pend .san-pend{opacity:1;transform:none;pointer-events:auto}",
    ".san-scope .san-pend header{position:relative;display:flex;align-items:center;padding:18px 18px 12px;gap:10px}.san-scope .san-pend header .t{flex:1}.san-scope .san-pend header b{display:block;font:400 30px/1 Valky,Georgia,serif;color:#3E3F3F}.san-scope .san-pend header small{display:block;margin-top:6px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#A39B93}",
    ".san-scope .san-pend-l{flex:1;min-height:0;overflow:auto;padding:8px 16px 28px;display:flex;flex-direction:column;gap:16px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}",
    ".san-scope .san-pop{animation:sanPop .26s cubic-bezier(.3,1.3,.55,1)}@keyframes sanPop{35%{transform:scale(.9)}100%{transform:scale(1)}}",
    ".san-scope .san-se-va{overflow:hidden;transition:height .24s cubic-bezier(.22,.61,.36,1),opacity .16s ease,margin .24s ease,padding .24s ease}",
    ".san-scope .san-foto{margin:0 0 10px;text-align:center;font:500 11.5px Montserrat,system-ui,sans-serif;color:#9C928A}",
    ".san-scope .san-visto{box-shadow:0 0 0 2px rgba(233,130,106,.55),0 10px 24px rgba(233,130,106,.18)!important;transition:box-shadow .6s ease}",
    ".san-scope .san-pc{flex:none;background:#fff;border-radius:24px;box-shadow:0 28px 60px -30px rgba(70,50,40,.36),0 2px 6px -3px rgba(70,50,40,.07);overflow:hidden}",
    ".san-scope .san-pc>button{width:100%;border:0;background:none;text-align:left;cursor:pointer;padding:16px 18px;display:flex;gap:12px;align-items:flex-start;font:inherit;color:#3E3F3F}",
    ".san-scope .san-pc .tt{flex:1;min-width:0}.san-scope .san-pc .tt b{display:block;font:600 15px/1.35 Montserrat,system-ui,sans-serif}.san-scope .san-pc .tt em{display:block;margin-top:4px;font:500 13px/1.45 Montserrat,system-ui,sans-serif;font-style:normal;color:#8A8580}",
    ".san-scope .san-chip{flex:none;font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:5px 9px;border-radius:999px;background:#F3EFEA;color:#8A8580}.san-scope .san-chip.listo{background:rgba(233,130,106,.14);color:#B3553E}.san-scope .san-chip.pregunta{background:#EEF1F7;color:#55668A}.san-scope .san-chip.fallo{background:#FBEAE6;color:#B54D36}",
    ".san-scope .san-pc .cu{display:none;padding:0 18px 18px}.san-scope .san-pc.abierta .cu{display:block}.san-scope .san-pc .cu p{margin:0 0 14px;font:500 14px/1.55 Montserrat,system-ui,sans-serif;color:#3E3F3F;white-space:pre-wrap;overflow-wrap:anywhere}",
    ".san-scope .san-pc .bt{display:flex;flex-wrap:wrap;gap:8px}.san-scope .san-pc .bt button{border:0;cursor:pointer;padding:11px 16px;border-radius:999px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:#3E3F3F;color:#FAF8F6}.san-scope .san-pc .bt button.sec{background:#F3EFEA;color:#3E3F3F}",
    ".san-scope .san-pc .tt em{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.san-scope .san-pc.abierta .tt em{display:block}",
    ".san-scope .san-pc ol{margin:0 0 16px;padding:0;list-style:none;counter-reset:p}.san-scope .san-pc ol li{counter-increment:p;position:relative;padding:2px 0 10px 36px;font:500 14.5px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".san-scope .san-pc ol li::before{content:counter(p);position:absolute;left:0;top:0;width:24px;height:24px;border-radius:50%;background:rgba(233,130,106,.16);color:#B3553E;font:700 12px/24px Montserrat,system-ui,sans-serif;text-align:center}",
    ".san-scope .san-pc .pq{margin:0 0 16px;padding:12px 14px;border-radius:16px;background:#EEF1F7;color:#3E4A66;font:500 14px/1.5 Montserrat,system-ui,sans-serif}",
    /* «Responder» en la tarjeta: escribes o mandas una nota de voz (la ves en texto antes de enviarla) */
    ".san-scope .san-rp{padding:0 18px 16px}.san-scope .san-rp[hidden]{display:none}.san-scope .san-rp textarea{width:100%;box-sizing:border-box;min-height:84px;resize:none;border:1px solid #E6E1DB;border-radius:18px;padding:12px 14px;font:500 14.5px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F;background:#FBFAF8;outline:none}.san-scope .san-rp textarea:focus{border-color:#E9826A;background:#fff}",
    ".san-scope .san-rp .cj{position:relative;border-radius:18px}.san-scope .san-rp .mas{flex:none;width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;display:grid;place-items:center;background:transparent;color:#3E3F3F}.san-scope .san-rp .mas[hidden]{display:none}.san-scope .san-rp .fi{display:flex;align-items:center;gap:10px;margin-top:10px}.san-scope .san-rp .st{flex:1;min-width:0;font:500 12.5px/1.4 Montserrat,system-ui,sans-serif;color:#8A8580}.san-scope .san-rp .mic{flex:none;width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;display:grid;place-items:center;background:#F3EFEA;color:#3E3F3F}.san-scope .san-rp .mic.on{background:#E9826A;color:#fff;animation:sanLate 1.2s ease-in-out infinite}",
    ".san-scope .san-rp .ev{flex:none;border:0;cursor:pointer;padding:12px 18px;border-radius:999px;background:#3E3F3F;color:#FAF8F6;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase}.san-scope .san-rp .ev:disabled{opacity:.45}.san-scope .san-rp .ok{margin:0;padding:12px 14px;border-radius:16px;background:#E6F2EA;color:#2F6B47;font:500 14px/1.5 Montserrat,system-ui,sans-serif}",
    ".san-scope .san-pc .og .md{margin-top:10px;font-size:13px;line-height:1.45;color:#5C5650;overflow-wrap:anywhere}.san-scope .san-pc .og .md p{margin:0 0 8px}.san-scope .san-pc .og .md h4{margin:10px 0 6px;font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#8A8580}.san-scope .san-pc .og .md ul,.san-scope .san-pc .og .md ol{margin:0 0 8px;padding-left:18px}.san-scope .san-pc .og .md li{margin:2px 0}.san-scope .san-pc .og .md .md-tabla{overflow-x:auto;margin:0 0 8px}.san-scope .san-pc .og .md table{border-collapse:collapse;font-size:12px}.san-scope .san-pc .og .md td,.san-scope .san-pc .og .md th{padding:4px 8px;border-bottom:1px solid #ECE6DF;text-align:left}" +
    ".san-scope .san-pc .og{margin-top:12px}.san-scope .san-pc .og summary{cursor:pointer;font:600 10.5px Montserrat,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#A39B93;list-style:none}.san-scope .san-pc .og p{margin:10px 0 0;font-size:12.5px;color:#8A8580}",
    /* Las opciones de una pregunta (de Claudio, de Alma o del borrador) como la tarjeta de acción del chat (ds/chat.css): filas con ícono y título; al tocar una se envía como respuesta (#374). */
    ".san-scope .san-ops{margin:0 14px 14px;padding:4px 0;border-radius:20px;background:#FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,.04),0 10px 28px rgba(0,0,0,.08)}.san-scope .san-op{width:100%;display:flex;align-items:center;gap:12px;min-height:48px;padding:6px 14px;border:0;background:transparent;text-align:left;cursor:pointer;font:600 14px/1.2 Montserrat,system-ui,sans-serif;color:#222;-webkit-tap-highlight-color:transparent;transition:background .18s cubic-bezier(.22,.61,.36,1),transform .1s}",
    /* Teléfono angosto: el estado va en su propia línea arriba, así el título no queda en una columna estrecha («Claudio pregunta», «Listo para unir»). */
    "@media (max-width:440px){.san-scope .san-pc>button{flex-wrap:wrap;row-gap:8px}.san-scope .san-pc>button .san-chip{order:-1}.san-scope .san-pc>button .tt{flex-basis:100%}}",
    ".san-scope .san-op .ic{width:34px;height:34px;border-radius:11px;background:#F3F3F3;display:grid;place-items:center;flex:none}.san-scope .san-op:active{transform:scale(.98);background:#F7F7F7}.san-scope .san-op:disabled{cursor:default;opacity:.5;transform:none}.san-scope .san-op.on,.san-scope .san-op.on:disabled{opacity:1;background:#F7F7F7}.san-scope .san-op:focus-visible{outline:2px solid #222;outline-offset:-2px}",
    ".san-scope .san-ops .ok{margin:6px 14px 8px;font:500 13px/1.45 Montserrat,system-ui,sans-serif;color:#2F6B47}.san-scope .san-ops .er{margin:6px 14px 8px;font:500 13px/1.45 Montserrat,system-ui,sans-serif;color:#B54D36}",
    ".san-scope .san-pc .aj{margin:10px 0 0;padding:0;list-style:none}.san-scope .san-pc .aj li{margin:0 0 8px;font:500 12.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6867;overflow-wrap:anywhere}.san-scope .san-pc .aj li b{font-weight:600;color:#3E3F3F}",
    ".san-scope .san-chip.publicando,.san-scope .san-chip.revisando{background:#FBF3E2;color:#9A6B12}.san-scope .san-chip.publicado{background:#E6F2EA;color:#2F6B47}.san-scope .san-chip.fallo_pub{background:#FBEAE6;color:#B54D36}",
    ".san-scope .san-chip.publicando::before{content:'';display:inline-block;width:6px;height:6px;margin-right:6px;border-radius:50%;background:currentColor;vertical-align:1px;animation:sanLate 1.2s ease-in-out infinite}@keyframes sanLate{50%{opacity:.25}}",
    ".san-scope .san-pc.publicado{box-shadow:0 28px 60px -30px rgba(47,107,71,.4),0 0 0 1.5px rgba(47,107,71,.25)}",
    ".san-scope .san-prog{height:5px;margin:0 18px 16px;border-radius:3px;background:#F3EFEA;overflow:hidden}.san-scope .san-prog i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#E9C27A,#E9826A);transition:width .8s cubic-bezier(.22,.61,.36,1)}",
    "body.san-hoja .hola,body.san-hoja .ajustes{opacity:0!important;pointer-events:none!important}",
    ".san-scope .san-pend-v{margin:auto;text-align:center;font:400 24px/1.3 Valky,Georgia,serif;color:#8A8580;padding:40px 20px}",
    /* esqueleto (ds/velocidad.md): la forma de lo que viene, con un brillo lento que se apaga con reduced-motion */
    ".san-scope .san-esq-arco{flex:none;height:150px;margin:6px 24px 0;border-radius:50% 50% 0 0/100% 100% 0 0;background:linear-gradient(90deg,#EFEBE6 0%,#F7F4F1 50%,#EFEBE6 100%);background-size:200% 100%;animation:sanEsq 1.6s ease-in-out infinite;opacity:.8}",
    ".san-scope .san-esq{flex:none;background:#fff;border-radius:24px;padding:18px;display:grid;gap:10px;box-shadow:0 28px 60px -30px rgba(70,50,40,.24)}.san-scope .san-esq i{display:block;height:11px;border-radius:6px;background:linear-gradient(90deg,#EFEBE6 0%,#F7F4F1 50%,#EFEBE6 100%);background-size:200% 100%;animation:sanEsq 1.6s ease-in-out infinite}.san-scope .san-esq i:nth-child(1){width:38%;height:9px}.san-scope .san-esq i:nth-child(2){width:72%;height:14px}.san-scope .san-esq i:nth-child(3){width:90%}",
    "@keyframes sanEsq{0%{background-position:100% 0}100%{background-position:-100% 0}}@media (prefers-reduced-motion:reduce){.san-scope .san-esq i,.san-scope .san-esq-arco,.san-scope .san-raya{animation:none}}",
    /* la raya del esqueleto: lo que la copia de la última vez no guarda (js/sa-copia.js) mientras dice «actualizando…» */
    ".san-scope .san-raya{display:inline-block;vertical-align:middle;width:72%;max-width:100%;height:.72em;border-radius:6px;background:linear-gradient(90deg,#EFEBE6 0%,#F7F4F1 50%,#EFEBE6 100%);background-size:200% 100%;animation:sanEsq 1.6s ease-in-out infinite}",
    /* Pendientes por esfera: semicírculo de las esferas del inicio con su conteo, secciones por urgencia y tarjetas. Los números van en Montserrat. */
    ".san-scope .san-arco{position:relative;flex:none;height:208px;margin:4px 0 0}.san-scope .san-arco .cn{position:absolute;left:0;right:0;text-align:center;pointer-events:none}.san-scope .san-arco .cn b{display:block;font:300 44px/1 Montserrat,system-ui,sans-serif;color:#3E3F3F;letter-spacing:-.02em}.san-scope .san-arco .cn span{display:block;margin-top:6px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#938B8A}.san-scope .san-arco button{position:absolute;width:64px;margin-left:-32px;border:0;background:none;padding:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;transition:opacity .3s,transform .35s cubic-bezier(.3,1.3,.5,1)}",
    ".san-scope .san-arco .pz{position:relative;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:#3E3F3F;background:radial-gradient(120% 120% at 50% 20%,#FFFFFF 0%,#F4F1EE 60%,#ECE8E3 100%);box-shadow:0 10px 18px -10px rgba(60,40,30,.45),inset 0 -3px 6px rgba(110,90,80,.12)}.san-scope .san-arco .pz svg{width:21px;height:21px}",
    ".san-scope .san-arco .nm{font:500 10.5px Montserrat,system-ui,sans-serif;color:#6F6867;white-space:nowrap}.san-scope .san-arco .ct{position:absolute;top:-4px;right:-6px;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;background:#3E3F3F;color:#FAFAFA;font:600 11px/20px Montserrat,system-ui,sans-serif;text-align:center}",
    ".san-scope .san-arco .ct.at{background:#E9826A;color:#fff}.san-scope .san-arco button.vacia .pz{opacity:.55}.san-scope .san-arco.filtra button:not(.on){opacity:.4}.san-scope .san-arco button.on{transform:translateY(-4px)}.san-scope .san-arco button.on .pz{box-shadow:0 0 0 1.5px #E9826A,0 12px 20px -10px rgba(233,130,106,.6)}",
    ".san-scope .san-pc>.bt{padding:0 18px 16px}.san-scope .san-sec{display:flex;justify-content:space-between;align-items:baseline;margin:10px 4px -4px;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#938B8A}.san-scope .san-sec b{font-weight:600}",
    /* Pruebas guiadas (#1063, prototipo C): las pestañas «Necesita tu sí N | Pruebas N» y las pruebas por Proyecto › Subproyecto */
    ".san-scope .san-seg{flex:none;display:flex;margin:0 0 2px;padding:4px;border-radius:999px;background:#EFEAE4}.san-scope .san-seg button{flex:1;border:0;border-radius:999px;padding:10px 0;background:transparent;font:600 12px Montserrat,system-ui,sans-serif;letter-spacing:.04em;color:#6F6867;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;transition:background .25s,color .25s,box-shadow .25s}",
    ".san-scope .san-seg button.on{background:#fff;color:#3E3F3F;box-shadow:0 4px 12px -6px rgba(60,45,35,.35)}.san-scope .san-seg i{font-style:normal;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;background:#E9826A;color:#fff;font:600 11px/20px Montserrat,system-ui,sans-serif}.san-scope .san-seg i.gris{background:#D8D1CA;color:#5C5650}.san-scope .san-seg i:empty{display:none}",
    /* Pendientes v2 · Todo por temas + Decidir con contexto (pendTemas, pvDecidir; Juan, 3 y 4-dic-2026). Juan, 4-dic: «igual
       al diseño que tenemos actualmente en el tablero del iPad»: la hoja es el atardecer de Alma y todo lo de adentro es el
       vidrio líquido del tablero (.san-vidrio, los mismos tokens --san-vidrio-* que usa alma/inicio.html), en bento: 2
       columnas en el teléfono (data-col 1 o 2, como .tvb-g.dos) y 4 en el iPad; claves como .tvb-k, números en Valky. */
    ".san-scope .san-vidrio{position:relative;box-sizing:border-box;border-radius:20px;background:var(--san-vidrio);-webkit-backdrop-filter:var(--san-vidrio-filtro);backdrop-filter:var(--san-vidrio-filtro);box-shadow:var(--san-vidrio-sombra)}",
    ".san-scope .san-vidrio::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:var(--san-vidrio-brillo);mix-blend-mode:soft-light}",
    "@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.san-scope .san-vidrio{background:rgba(255,253,251,.95)}}",
    "@media (prefers-reduced-transparency:reduce){.san-scope .san-vidrio{background:#FFFDFB;-webkit-backdrop-filter:none;backdrop-filter:none}}",
    ".san-scope .san-pend.san-pv-hoja{background:#B9ABAE var(--san-atardecer) center/cover no-repeat}.san-scope .san-pv-hoja::before{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(40,30,25,.2),rgba(40,30,25,0) 30%)}.san-scope .san-pv-hoja>*{position:relative}",
    ".san-scope .san-pv-hoja header b,.san-scope .san-pv-hoja header small{color:#fff;text-shadow:0 1px 8px rgba(40,30,25,.22)}.san-scope .san-pv-hoja header small{opacity:.92}.san-scope .san-pv-hoja .san-pend-l{gap:12px;padding:6px 14px 28px}",
    ".san-scope .san-pv-roca{flex:none;width:54px;height:54px}.san-scope .san-ov.pend .san-rock,.san-scope .san-ov.noti .san-rock{z-index:6}",
    ".san-scope .san-pv-hoja .san-hb{background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5),0 12px 26px -14px rgba(40,30,25,.45)}",
    ".san-scope .san-pv-k{display:flex;align-items:center;gap:7px;min-width:0;font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.san-scope .san-pv-k>i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--c,#E9826A)}",
    ".san-scope .san-pv-top{flex:none;display:flex;justify-content:center;padding:2px 0 6px}.san-scope .san-pv-menu{flex:none;--vid-pil:#FFFFFF;--vid-nom-on:#B3553E;--vid-ico-on:#E9826A;--vid-ico:rgba(46,42,85,.78)}.san-scope .san-pv-seg{margin:0;background:rgba(255,255,255,.3);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.45)}.san-scope .san-pv-seg button{flex:none;min-height:40px;padding:0 18px;color:#fff;text-shadow:0 1px 6px rgba(40,30,25,.25)}.san-scope .san-pv-seg button.on{color:#3E3F3F;text-shadow:none}",
    ".san-scope .san-pv-cn{flex:none;display:grid;gap:10px}.san-scope .san-pv-cn button{min-height:70px;border:0;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:6px;text-align:left;cursor:pointer;transition:opacity .25s,transform .18s cubic-bezier(.22,.61,.36,1);font:inherit;color:#3E3F3F}.san-scope .san-pv-cn button:active{transform:scale(.97)}.san-scope .san-pv-cn button b{font:400 28px/1 Valky,'Cormorant Garamond',Georgia,serif;color:#3E3F3F}.san-scope .san-pv-cn button.off{opacity:.45}.san-scope .san-pv-cn button{padding:10px 10px}.san-scope .san-pv-cn .san-pv-k{letter-spacing:.05em;gap:5px;max-width:100%}@media (max-width:430px){.san-scope .san-pv-cn{gap:8px}.san-scope .san-pv-cn button{padding:10px 8px}.san-scope .san-pv-cn .san-pv-k{font-size:9px;letter-spacing:.02em;gap:4px}}",
    ".san-scope .san-pv-g{flex:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row dense;gap:10px}.san-scope .san-pv-g>[data-col='2']{grid-column:1 / -1}",
    /* Pruebas en dos clases: «Ya en la app» y «Prototipos», cada una con su título que cruza la cuadrícula */
    "@media (min-width:700px){.san-scope .san-pv-hoja .san-pend-l{padding:6px 24px 32px;gap:14px}.san-scope .san-pv-g{grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.san-scope .san-pv-g>[data-col='2']{grid-column:span 2}.san-scope .san-pv-dec,.san-scope .san-pv-dec+*{width:100%;max-width:680px;margin-left:auto;margin-right:auto}.san-scope .san-pv-mig{width:100%;max-width:680px;margin:0 auto}}",
    ".san-scope .san-pv-card{display:flex;flex-direction:column;align-items:stretch;min-width:0;width:100%;text-align:left;border:0;padding:12px 14px 14px;font:inherit;color:#3E3F3F}.san-scope button.san-pv-card{cursor:pointer;transition:transform .18s cubic-bezier(.22,.61,.36,1)}.san-scope button.san-pv-card:active{transform:scale(.985)}",
    ".san-scope .san-pv-kf{display:flex;align-items:center;gap:8px;min-width:0}.san-scope .san-pv-kf .san-pv-k{flex:1}.san-scope .san-pv-kf .n{flex:none;min-width:22px;height:22px;padding:0 7px;box-sizing:border-box;border-radius:11px;display:grid;place-items:center;font:700 10.5px Montserrat,system-ui,sans-serif;background:rgba(62,63,63,.08);color:#3E3F3F}",
    ".san-scope .san-pv-card h3{margin:8px 0 0;font:400 23px/1.08 Valky,'Cormorant Garamond',Georgia,serif;color:#3E3F3F;overflow-wrap:anywhere}",
    ".san-scope .san-pv-urg{display:flex;gap:8px;align-items:center;margin:10px 0 0;padding:7px 9px;border-radius:12px;background:rgba(242,218,213,.9);font:600 12px/1.35 Montserrat,system-ui,sans-serif;color:#9E3326}.san-scope .san-pv-urg>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.san-scope .san-pv-urg .pill,.san-scope .san-pv-u{flex:none;padding:3px 8px;border-radius:999px;font:700 9px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase}.san-scope .san-pv-urg .pill{color:#fff;background:#D9674F}.san-scope .san-pv-u{color:#9E3326;background:#F2DAD5}",
    ".san-scope .san-pv-pr{display:flex;gap:9px;align-items:flex-start;padding:8px 0 0;min-width:0}.san-scope .san-pv-pr+.san-pv-pr{margin-top:8px;border-top:1px solid rgba(62,63,63,.08)}.san-scope .san-pv-pr>div{flex:1;min-width:0}.san-scope .san-pv-pr b{display:block;font:600 13px/1.35 Montserrat,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.san-scope .san-pv-pr em{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font:500 12px/1.4 Montserrat,system-ui,sans-serif;font-style:normal;color:#6F6867}",
    ".san-scope .san-pv-bd{flex:none;display:flex;gap:3px}.san-scope .san-pv-bd s{min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;display:grid;place-items:center;font:700 10px Montserrat,system-ui,sans-serif;text-decoration:none;color:#fff}.san-scope .san-pv-mas{margin-top:6px;font:500 11.5px Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".san-scope .san-pv-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:auto;padding-top:10px}.san-scope .san-pv-chips s{display:inline-block;padding:4px 9px;border-radius:999px;font:600 10px Montserrat,system-ui,sans-serif;text-decoration:none;white-space:nowrap;background:#F5E6BF;color:#6F5210}",
    ".san-scope [data-t='decidir']{--tb:#F2DAD5;--tc:#9E3326}.san-scope [data-t='probar']{--tb:rgba(232,237,243,.96);--tc:#3B6691}.san-scope [data-t='leer']{--tb:#EEEAE6;--tc:#5C5650}.san-scope [data-t='curso']{--tb:#F5E6BF;--tc:#6F5210}.san-scope .san-pv-chips s[data-t]{background:var(--tb);color:var(--tc)}",
    ".san-scope .san-pv-mig{flex:none;display:flex;align-items:center;gap:8px;font:600 13px Montserrat,system-ui,sans-serif;color:#fff;text-shadow:0 1px 8px rgba(40,30,25,.25)}.san-scope .san-pv-mig button{min-height:40px;border:0;border-radius:20px;padding:0 14px;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5);font:600 13px Montserrat,system-ui,sans-serif;color:#3E3F3F;text-shadow:none;cursor:pointer}",
    ".san-scope .san-pv-fila{border-top:1px solid rgba(62,63,63,.08)}.san-scope .san-pv-kf+.san-pv-fila,.san-scope h3+.san-pv-fila{margin-top:6px}.san-scope .san-pv-card .san-pv-prg{margin:6px 0 0;background:transparent;box-shadow:none;border-radius:0;border-top:1px solid rgba(62,63,63,.08)}.san-scope .san-pv-card .san-pv-prg .san-prf{padding:12px 2px}.san-scope .san-pv-card .san-prw+.san-prw{border-top-color:rgba(62,63,63,.08)}",
    ".san-scope .san-pv-row{display:flex;box-sizing:border-box;gap:11px;align-items:center;width:100%;min-height:54px;text-align:left;border:0;background:none;padding:10px 2px;cursor:pointer;font:inherit;color:#3E3F3F}.san-scope .san-pv-row>div{flex:1;min-width:0}.san-scope .san-pv-row b{display:block;font:600 13.5px/1.35 Montserrat,system-ui,sans-serif;overflow-wrap:anywhere}.san-scope .san-pv-row em{display:block;margin-top:2px;font:500 11px/1.4 Montserrat,system-ui,sans-serif;font-style:normal;color:#6F6867}.san-scope .san-pv-row:disabled{cursor:default}",
    ".san-scope .san-pv-ic{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font:700 11px Montserrat,system-ui,sans-serif;color:var(--tc,#fff);background:var(--tb,var(--c))}.san-scope .san-pv-fila.nuevo .san-pv-row b::after{content:'';display:inline-block;width:7px;height:7px;margin-left:6px;border-radius:50%;background:#E9826A;vertical-align:2px}",
    /* Revisado, como Gmail (4-dic-2026): lo no revisado, ink en negrita con el punto peach; lo revisado, graphite sin negrita */
    ".san-scope .san-pv-fila.nuevo .san-pv-row b{font-weight:700;color:#3E3F3F}.san-scope .san-pv-fila.rev .san-pv-row b{font-weight:500;color:#6F6867}",
    ".san-scope .san-prw.nuevo .san-prf .tt b{font-weight:700;color:#3E3F3F}.san-scope .san-prw.nuevo .san-prf .tt b::after{content:'';display:inline-block;width:7px;height:7px;margin-left:6px;border-radius:50%;background:#E9826A;vertical-align:2px}.san-scope .san-prw.rev .san-prf .tt b{font-weight:500;color:#6F6867}",
    /* La plataforma de pruebas: Recientes y los grupos por tipo (plegados), en el vidrio del tablero */
    ".san-scope .san-prh-f{display:flex;align-items:center;gap:11px;width:100%;min-height:56px;box-sizing:border-box;padding:11px 2px;border:0;border-top:1px solid rgba(62,63,63,.08);background:none;text-align:left;cursor:pointer;font:inherit;color:#3E3F3F}.san-scope .san-pv-kf+.san-prh-f,.san-scope summary+.san-prh-f{margin-top:6px}",
    ".san-scope .san-prh-f>div{flex:1;min-width:0}.san-scope .san-prh-f b{display:block;font:500 14px/1.35 Montserrat,system-ui,sans-serif;color:#6F6867;overflow-wrap:anywhere}.san-scope .san-prh-f.nuevo b{font-weight:700;color:#3E3F3F}",
    ".san-scope .san-prh-f em{display:block;margin-top:2px;font:500 11px/1.4 Montserrat,system-ui,sans-serif;font-style:normal;color:#6F6867}.san-scope .san-prh-f small{display:block;margin-top:2px;font:600 10.5px/1.4 Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".san-scope .san-prh-f .pt{flex:none;width:9px;height:9px;border-radius:50%;background:#E9826A;box-shadow:0 0 0 3px rgba(233,130,106,.18)}.san-scope .san-prh-f.rev .pt{background:transparent;box-shadow:inset 0 0 0 1.5px var(--k,#8E8A86);opacity:.55}",
    ".san-scope .san-prh-ic{flex:none;position:relative;display:grid;place-items:center;width:30px;height:30px;border-radius:10px;color:var(--k);background:var(--kf)}.san-scope .san-prh-f.rev .san-prh-ic{opacity:.62}.san-scope .san-prh-f.nuevo .san-prh-ic::after{content:'';position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:50%;background:#E9826A;box-shadow:0 0 0 2px rgba(255,255,255,.92)}.san-scope .san-prh-val summary .san-prh-ic{width:26px;height:26px;border-radius:9px}",
    ".san-scope .san-prh-f .ir{flex:none;font:600 10.5px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#3E3F3F}.san-scope .san-prh-f:active{transform:scale(.99)}.san-scope div.san-prh-f{cursor:default}.san-scope div.san-prh-f:active{transform:none}",
    ".san-scope .san-prh-g summary{display:flex;align-items:center;gap:8px;min-height:40px;list-style:none;cursor:pointer;color:#3E3F3F}.san-scope .san-prh-g summary::-webkit-details-marker{display:none}.san-scope .san-prh-g summary .san-pv-k{flex:1;font-size:10.5px;color:#3E3F3F}",
    ".san-scope .san-prh-g summary .n{flex:none;min-width:22px;height:22px;padding:0 7px;box-sizing:border-box;border-radius:11px;display:grid;place-items:center;font:700 10.5px Montserrat,system-ui,sans-serif;background:rgba(62,63,63,.08)}.san-scope .san-prh-g summary .nv{flex:none;font:600 10.5px Montserrat,system-ui,sans-serif;color:#3E3F3F}.san-scope .san-prh-g summary .nv::before{content:'';display:inline-block;width:7px;height:7px;margin-right:5px;border-radius:50%;background:#E9826A;vertical-align:0}",
    ".san-scope .san-prh-g summary svg{flex:none;transition:transform .25s cubic-bezier(.22,.61,.36,1)}.san-scope .san-prh-g[open] summary svg{transform:rotate(180deg)}.san-scope .san-prh-otra{display:block;margin:14px auto 0;border:0;border-radius:999px;padding:11px 18px;background:#fff;color:#3E3F3F;font:600 12px Montserrat,system-ui,sans-serif;text-shadow:none;cursor:pointer}",
    "@media (max-width:430px){.san-scope .san-pv-seg button{padding:0 13px}}",
    /* Reportes (7-dic-2026): con cinco pestañas, más juntas en el teléfono; si aun así no caben, la barra se desliza */
    ".san-scope .san-pv-seg{max-width:100%;overflow-x:auto;scrollbar-width:none}.san-scope .san-pv-seg::-webkit-scrollbar{display:none}@media (max-width:430px){.san-scope .san-pv-seg[data-n='5'] button{padding:0 9px;letter-spacing:0}}",
    ".san-scope .san-rep-tema{margin:12px 0 0;font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867}.san-scope .san-rep-mas{margin:0 0 4px 20px}.san-scope .san-rep-mas summary{min-height:44px;display:flex;align-items:center;list-style:none;cursor:pointer;font:600 11px Montserrat,system-ui,sans-serif;color:#6F6867}.san-scope .san-rep-mas summary::-webkit-details-marker{display:none}",
    ".san-scope .san-rep-mas button{display:flex;width:100%;min-height:44px;align-items:center;justify-content:space-between;border:0;border-top:1px solid rgba(62,63,63,.06);background:none;padding:0 2px;font:500 12.5px Montserrat,system-ui,sans-serif;color:#3E3F3F;cursor:pointer;text-align:left}",
    ".san-scope .san-rep-rec{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 10px 20px}.san-scope .san-rep-rec button{min-height:40px;border:0;border-radius:999px;padding:0 14px;background:rgba(62,63,63,.07);font:600 11px Montserrat,system-ui,sans-serif;color:#3E3F3F;cursor:pointer}.san-scope .san-rep-rec button.on{background:#3E3F3F;color:#FAF8F6}.san-scope .san-rep-rec em{flex-basis:100%;font:500 11px/1.4 Montserrat,system-ui,sans-serif;font-style:normal;color:#6F6867}",
    /* El Archivo (al final, plegado) y la marca de la Muestra en la fila */
    ".san-scope .san-prh-eli{display:inline-flex;align-items:center;gap:5px;margin-top:6px;padding:5px 11px 5px 8px;border-radius:999px;background:#5B3F86;color:#fff;font:700 12.5px/1.2 Montserrat,system-ui,sans-serif;letter-spacing:.01em;box-shadow:0 2px 8px rgba(91,63,134,.22)}.san-scope .san-prh-eli svg{flex:none;stroke:#fff;stroke-width:2.6}.san-scope .san-prh-elegidas .san-prh-f b{color:#3E3F3F}.san-scope .san-prh-g>.san-prh-nota,.san-scope .san-prh-sin>.san-prh-nota{margin:2px 2px 4px;font:500 11.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".san-scope .san-prh-val{opacity:.86}.san-scope .san-prh-val[open]{opacity:1}.san-scope .san-prh-val[open] summary .san-prh-ic svg{transform:none}.san-scope .san-prh-val .san-prh-nota{margin:2px 2px 4px;font:500 11.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6867}.san-scope .san-prh-sub{display:flex;align-items:baseline;gap:8px;margin:10px 4px 2px}.san-scope .san-prh-sub b{font:600 10.5px Montserrat,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#3E3F3F}.san-scope .san-prh-sub span{font:600 10.5px Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".san-scope .san-prh-arch .san-prh-nota{margin:2px 2px 4px;font:500 11.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6867}.san-scope .san-prh-arch .san-prh-f{opacity:.78}.san-scope .san-prh-f .mu{display:flex;align-items:center;gap:4px;margin-top:3px;font:600 10.5px/1.4 Montserrat,system-ui,sans-serif;color:#2F6B47}.san-scope .san-prh-f .mu svg{width:12px;height:12px}",
    ".san-scope .san-pv-fila .cu{padding:0 2px 14px 43px;font:500 13px/1.5 Montserrat,system-ui,sans-serif;color:#55524F}.san-scope .san-pv-fila .cu p{margin:0 0 8px}.san-scope .san-pv-fila .cu .md{font-size:12.5px;color:#6F6867;overflow-wrap:anywhere}.san-scope .san-pv-fila .cu button{border:0;padding:10px 14px;border-radius:999px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:#3E3F3F;color:#FAF8F6;cursor:pointer}",
    ".san-scope .san-pc.san-pv-dec{padding:16px 16px 0;overflow:visible;border-radius:22px}.san-scope .san-pv-dq{display:flex;align-items:center;gap:8px;font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867}.san-scope .san-pv-dq>i{width:10px;height:10px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#F2B08F,#E9826A 60%,#8FA5C8)}.san-scope .san-pv-dq.claudio>i{background:radial-gradient(circle at 35% 35%,#FFB25E,#E66A0E)}.san-scope .san-pv-dq .san-pv-u{margin-left:auto}",
    ".san-scope .san-pv-dt{margin:10px 0 4px;font:400 27px/1.1 Valky,'Cormorant Garamond',Georgia,serif;color:#3E3F3F;overflow-wrap:anywhere}.san-scope .san-pv-dm{font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#6F6867}",
    ".san-scope .san-pv-ctx{margin:14px 0 4px;padding:2px 14px;border-radius:16px;background:rgba(255,255,255,.62);box-shadow:inset 0 0 0 1px rgba(255,255,255,.6)}.san-scope .san-pv-ctx .r{padding:10px 0}.san-scope .san-pv-ctx .r+.r{border-top:1px solid rgba(62,63,63,.08)}.san-scope .san-pv-ctx b{display:block;font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867}.san-scope .san-pv-ctx p{margin:4px 0 0;font:500 14.5px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F;overflow-wrap:anywhere}.san-scope .san-pv-ctx p.poco{padding:10px 0;color:#6F6867;font-size:13px}" +
    /* La tarjeta abierta es sólida, no de vidrio: un vidrio grande dentro de la lista que se desplaza se repinta en cada
       cuadro y el scroll se atora (Juan, 17-dic-2026). Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md) */
    ".san-scope .san-pc.san-pv-dec{background:#FFFDFB;-webkit-backdrop-filter:none;backdrop-filter:none}.san-scope .san-pc.san-pv-dec::after{display:none}" +
    ".san-scope .san-pv-ctx q.frag{display:block;margin:8px 0 0;padding:8px 12px;border-radius:12px;background:#F4F2F0;font:italic 500 13.5px/1.45 Montserrat,system-ui,sans-serif;color:#3E3F3F;quotes:'«' '»'}.san-scope .san-pv-ctx q.frag::before{content:open-quote}.san-scope .san-pv-ctx q.frag::after{content:close-quote}" +
    ".san-scope .san-pv-ctx .r.conv q.frag{margin:6px 0 8px;border-radius:14px 14px 14px 4px;background:#FFFFFF;box-shadow:inset 0 0 0 1px #E4E1DE;font-style:normal}.san-scope .san-pv-ctx details.verconv summary{margin-top:6px;font:600 12.5px Montserrat,system-ui,sans-serif;color:#9E3326;cursor:pointer}" +
    ".san-scope .san-pv-ctx .chat{margin:8px 0 2px;display:flex;flex-direction:column;gap:6px}.san-scope .san-pv-ctx .chat span{max-width:86%;padding:7px 11px;border-radius:14px;font:500 13px/1.4 Montserrat,system-ui,sans-serif;color:#3E3F3F;overflow-wrap:anywhere}.san-scope .san-pv-ctx .chat .h{align-self:flex-start;background:#FFFFFF;box-shadow:inset 0 0 0 1px #E4E1DE;border-bottom-left-radius:4px}.san-scope .san-pv-ctx .chat .n{align-self:flex-end;background:#F7ECE7;border-bottom-right-radius:4px}.san-scope .san-pv-ctx .chat small{display:block;font:600 9px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#6F6867}" +
    ".san-scope .san-pv-ctx p.sin{color:#6F6867;font-style:italic}.san-scope .san-pv-ctx p.fte{font-size:12px;color:#6F6867}" +
    ".san-scope .san-pv-ctx .r.viable dl.ficha{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px 0 0}.san-scope .san-pv-ctx dl.ficha>div{padding:8px 10px;border-radius:12px;background:#F4F2F0}.san-scope .san-pv-ctx dl.ficha dt{font:600 9px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#6F6867}.san-scope .san-pv-ctx dl.ficha dd{margin:2px 0 0;font:600 15px/1.25 Montserrat,system-ui,sans-serif;color:#3E3F3F;overflow-wrap:anywhere}" +
    ".san-scope .san-pv-ctx .r.viable p.conc{margin-top:8px;padding:8px 12px;border-radius:12px;font-weight:600}.san-scope .san-pv-ctx .r.viable.si p.conc{background:#E9F0EA;color:#2F5E3C}.san-scope .san-pv-ctx .r.viable.no p.conc{background:#F6EAE6;color:#8A3322}.san-scope .san-pv-ctx .r.viable.duda p.conc{background:#F9EEE3;color:#7A4A12}" +
    ".san-scope .san-pv-ctx details.siempre{padding:10px 0;border-top:1px solid #ECE9E6}.san-scope .san-pv-ctx details.siempre summary{font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6F6867;cursor:pointer}.san-scope .san-pv-ctx details.siempre ul{list-style:none;margin:8px 0 0;padding:0}.san-scope .san-pv-ctx details.siempre li{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;font:500 13.5px Montserrat,system-ui,sans-serif;color:#3E3F3F}.san-scope .san-pv-ctx details.siempre li.no{color:#6F6867}.san-scope .san-pv-ctx details.siempre button.quitar{border:0;border-radius:14px;min-height:30px;padding:0 12px;background:#F1EFED;font:600 12px Montserrat,system-ui,sans-serif;color:#3E3F3F;cursor:pointer}.san-scope .san-pv-ctx details.siempre p.ayuda{font-size:12.5px;color:#6F6867}" +
    ".san-scope .san-pv-ctx .r.rec{padding-left:10px;border-left:3px solid #A8432E}.san-scope .san-pv-ctx .r.rec p{font-weight:600}.san-scope .san-pv-ctx .r.rec p.pq{font-weight:500;font-size:13.5px}" +
    ".san-scope .san-op.rec{background:#FBEFEB}.san-scope .san-op .rch{margin-left:auto;padding:3px 8px;border-radius:999px;background:#A8432E;color:var(--sa-sobre-oscuro,#fff);font:600 10.5px Montserrat,system-ui,sans-serif;font-style:normal;letter-spacing:.04em;flex:none}",
    ".san-scope .san-pv-dec>.cu{display:block;padding:4px 0 6px}.san-scope .san-pv-pie{position:relative;margin:8px -16px 0;padding:14px 16px 16px;border-radius:0 0 22px 22px;border-top:1px solid rgba(62,63,63,.08);background:transparent;display:flex;flex-direction:column;gap:10px}.san-scope .san-pv-pie .san-ops{margin:0}.san-scope .san-pv-pie .san-rp{padding:0}.san-scope .san-pv-pie .bt{justify-content:center}",
    ".san-scope .san-pv-sn{display:flex;gap:8px}.san-scope .san-pv-sn button{flex:1;min-height:50px;border:0;border-radius:25px;cursor:pointer;font:600 15px Montserrat,system-ui,sans-serif;background:#fff;color:#3E3F3F;box-shadow:inset 0 0 0 1px rgba(62,63,63,.12)}.san-scope .san-pv-sn button.si{background:#3E3F3F;color:#FAF8F6;box-shadow:none}.san-scope .san-pv-sn button.nt{flex:.7;font-size:13px}.san-scope .san-pv-sn button:disabled{opacity:.5}",
    ".san-scope .san-pv-msg{margin:0;padding:10px 14px;border-radius:14px;font:500 13.5px/1.45 Montserrat,system-ui,sans-serif}.san-scope .san-pv-msg.ok{background:#E6F2EA;color:#2F6B47}.san-scope .san-pv-msg.er{background:#FBEAE6;color:#B54D36}",
    ".san-scope .san-pv-habla{display:flex;align-items:center;justify-content:center;gap:10px;min-height:50px;border:0;border-radius:25px;background:rgba(255,247,239,.9);box-shadow:inset 0 0 0 1.5px rgba(230,106,14,.4);color:#9A4A0B;font:600 14px Montserrat,system-ui,sans-serif;cursor:pointer}.san-scope .san-pv-habla.alma{background:rgba(253,241,236,.9);box-shadow:inset 0 0 0 1.5px rgba(233,130,106,.5);color:#9E3326}",
    ".san-scope .san-pv-hoja .san-pend-v{padding:22px;text-align:center;border-radius:20px;color:#fff;font:400 22px Valky,Georgia,serif;text-shadow:0 1px 8px rgba(40,30,25,.25)}",
    /* Para ti · «Lo que necesito de ti» (Decisión 075): el CTA en grande (Valky), qué es, el porqué chico y el control ahí mismo */
    ".san-scope .san-pt-cab{padding:4px 4px 2px;color:#fff;text-shadow:0 1px 10px rgba(40,30,25,.28)}.san-scope .san-pt-cab h2{margin:0;font:400 29px/1.05 Valky,'Cormorant Garamond',Georgia,serif;letter-spacing:-.01em}.san-scope .san-pt-cab p{margin:6px 0 0;font:600 12.5px/1.3 Montserrat,system-ui,sans-serif;opacity:.9}",
    ".san-scope .san-pt-g{display:flex;flex-direction:column;gap:10px}.san-scope .san-pt-gh{display:flex;align-items:center;gap:8px;margin:10px 4px 0;font:600 11px/1.2 Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#fff;text-shadow:0 1px 8px rgba(40,30,25,.3)}.san-scope .san-pt-gh>i{flex:none;width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.75)}",
    ".san-scope .san-pt{display:flex;flex-direction:column;padding:16px 18px 12px;border-radius:22px;color:#3E3F3F}.san-scope .san-pt.urgente{box-shadow:var(--san-vidrio-sombra),inset 0 0 0 1.5px rgba(217,103,79,.55)}",
    ".san-scope .san-pt-mt{display:flex;align-items:center;gap:8px;font:600 11.5px/1.3 Montserrat,system-ui,sans-serif;color:#6F6867}.san-scope .san-pt-mt>span:first-child{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.san-scope .san-pt-u{flex:none;padding:4px 9px;border-radius:999px;background:#D9674F;color:#fff;font:700 10.5px/1 Montserrat,system-ui,sans-serif}",
    ".san-scope .san-pt-cta{margin:8px 0 2px;font:400 30px/1.04 Valky,'Cormorant Garamond',Georgia,serif;letter-spacing:-.01em;color:#3E3F3F}.san-scope .san-pt.urgente .san-pt-cta{color:#B4513C}",
    ".san-scope .san-pt-t{margin:6px 0 0;font:600 15.5px/1.35 Montserrat,system-ui,sans-serif;color:#3E3F3F;white-space:nowrap;overflow:hidden;text-overflow:clip;max-width:100%}.san-scope .san-pt-p{margin:4px 0 0;font:500 13.5px/1.45 Montserrat,system-ui,sans-serif;color:#6F6867;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}",
    ".san-scope .san-pt-acc{display:flex;flex-direction:column;gap:8px;margin-top:14px}.san-scope .san-pt-acc .san-ops{margin:0}.san-scope .san-pt-acc .san-rp{padding:0}.san-scope .san-pt-acc>button{display:flex;align-items:center;justify-content:center;gap:9px;min-height:50px;border:0;border-radius:25px;padding:0 18px;background:#3E3F3F;color:#FAF8F6;font:600 15px Montserrat,system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s cubic-bezier(.22,.61,.36,1),opacity .2s}.san-scope .san-pt-acc>button:active{transform:scale(.97)}.san-scope .san-pt-acc>button:disabled{opacity:.5}.san-scope .san-pt-acc>button[hidden]{display:none}",
    ".san-scope .san-pt-acc>button.san-pt-2{background:#FFFDFB;color:var(--sa-sobre-claro,#3E3F3F);box-shadow:inset 0 0 0 1px rgba(62,63,63,.12)}.san-scope .san-op.rec{background:#FFF4EF}.san-scope .san-pt-rec{flex:none;margin-left:auto;padding:4px 9px;border-radius:999px;background:#FBE1D8;color:#A8452F;font:700 10.5px/1 Montserrat,system-ui,sans-serif}",
    /* Leída (Juan, 17-dic-2026: «si ya elegí, en la tarjeta debería verse muy claro… como leído»): tono apagado y sólido, la marca
       de listo, lo que eligió en grande y sin CTA ni botones. Una sola pieza (pvLeida) en Para ti y en el resto del Centro de mando. */
    ".san-scope .san-pt-leida{background:#EFEAE6;box-shadow:inset 0 0 0 1px rgba(62,63,63,.07);color:var(--sa-sobre-claro,#3E3F3F)}.san-scope .san-pt-leida .san-pt-mt{color:#6F6867}.san-scope .san-pt-leida .san-pt-mt>.san-pt-ok{flex:none;width:22px;min-width:22px;overflow:visible}.san-scope .san-pt-ok{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#DCE7DE;color:#3F6B4B}.san-scope .san-pt-ok svg{width:13px;height:13px}.san-scope .san-pt-resp{margin:8px 0 0;font:400 24px/1.1 Valky,'Cormorant Garamond',Georgia,serif;letter-spacing:-.005em;color:var(--sa-sobre-claro,#3E3F3F);overflow-wrap:anywhere}.san-scope .san-pt-leida .san-pt-t{font-weight:500;color:#6F6867}",
    ".san-scope .san-pt-leyendo>*{animation:san-pt-lee .32s cubic-bezier(.22,.61,.36,1) both}@keyframes san-pt-lee{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.san-scope .san-pt-leyendo>*{animation:none}}",
    ".san-scope .san-pt-ya{display:flex;flex-direction:column;gap:10px;margin-top:8px}.san-scope .san-pt-ya>.san-pt-gh{min-height:44px;margin:6px 4px 0;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}.san-scope .san-pt-ya>.san-pt-gh svg{margin-left:auto;transition:transform .2s}.san-scope .san-pt-ya.cerrada>.san-pt-gh svg{transform:rotate(-90deg)}.san-scope .san-pt-ya.cerrada>.san-pt-leida{display:none}",
    /* La tarjeta de lo que se repite (Decisión 076): la lista adentro, chica, y al abrir cada una va sólida (sin vidrio dentro del vidrio) */
    ".san-scope .san-pt-li{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column}.san-scope .san-pt-li>li{display:flex;flex-direction:column;gap:1px;padding:7px 0;border-top:1px solid rgba(62,63,63,.08);min-width:0}.san-scope .san-pt-li b{font:600 13px/1.3 Montserrat,system-ui,sans-serif;color:#3E3F3F;white-space:nowrap;overflow:hidden;text-overflow:clip}.san-scope .san-pt-li span{font:500 12px/1.35 Montserrat,system-ui,sans-serif;color:#6F6867;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}",
    ".san-scope .san-pt-sub{display:flex;flex-direction:column;gap:10px;margin-top:12px}.san-scope .san-pt-sub>.san-pt{background:#FFFDFB;box-shadow:inset 0 0 0 1px rgba(62,63,63,.08);padding:14px 14px 10px}.san-scope .san-pt-sub .san-pt-cta{font-size:24px}",
    ".san-scope .san-pt-mas{align-self:flex-start;min-height:44px;margin-top:2px;padding:0 2px;border:0;background:none;font:600 12.5px Montserrat,system-ui,sans-serif;color:#6F6867;cursor:pointer}",
    ".san-scope .san-pt-vacio{display:flex;flex-direction:column;align-items:center;gap:8px;padding:38px 22px;text-align:center;border-radius:22px;color:#3E3F3F}.san-scope .san-pt-vacio b{font:400 32px/1.05 Valky,'Cormorant Garamond',Georgia,serif}.san-scope .san-pt-vacio span{font:500 14px/1.4 Montserrat,system-ui,sans-serif;color:#6F6867}",
    "@media (min-width:700px){.san-scope .san-pt-cab,.san-scope .san-pt-g,.san-scope .san-pt-vacio{width:100%;max-width:640px;margin-left:auto;margin-right:auto;box-sizing:border-box}.san-scope .san-pt-cta{font-size:34px}}",
    /* El Buscador del Centro de mando (11-dic-2026): como el de Archivos de iOS, en el Vidrio del momento (tokens --vid-*, html[data-vidrio]); la misma disposición en todos los tamaños */
    ".san-scope .san-cmb{flex:none;padding:0 14px 8px;max-height:120px;overflow:hidden;transition:max-height .34s var(--vid-salida,cubic-bezier(.16,1,.3,1)),opacity .22s ease,padding .34s var(--vid-salida,cubic-bezier(.16,1,.3,1))}.san-scope .san-cmb.oculto{max-height:0;opacity:0;padding-bottom:0;pointer-events:none}.san-scope .san-cmb-fila{display:flex;align-items:center}",
    ".san-scope .san-cmb-campo{flex:1;min-width:0;display:flex;align-items:center;gap:7px;height:40px;padding:0 8px 0 11px;box-sizing:border-box;border-radius:12px;background:var(--vid-barra);-webkit-backdrop-filter:var(--vid-filtro);backdrop-filter:var(--vid-filtro);box-shadow:inset 0 0 0 1px var(--vid-luz),var(--vid-sombra);color:var(--vid-ico);cursor:text;transition:box-shadow .25s ease}.san-scope .san-cmb-campo>svg{flex:none}.san-scope .san-cmb-campo:focus-within{box-shadow:inset 0 0 0 1px var(--vid-luz),0 0 0 3px rgba(233,130,106,.32),var(--vid-sombra)}",
    ".san-scope .san-cmb-campo input{flex:1;min-width:0;height:100%;border:0;outline:0;background:none;padding:0;margin:0;font:500 16px Montserrat,system-ui,sans-serif;color:var(--vid-tx);-webkit-appearance:none;appearance:none}.san-scope .san-cmb-campo input::placeholder{color:var(--vid-ico);opacity:1}.san-scope .san-cmb-campo input::-webkit-search-cancel-button,.san-scope .san-cmb-campo input::-webkit-search-decoration{-webkit-appearance:none;display:none}",
    ".san-scope .san-cmb-borra{flex:none;width:30px;height:30px;border:0;padding:0;background:none;display:grid;place-items:center;color:var(--vid-ico);cursor:pointer}.san-scope .san-cmb-borra[hidden]{display:none}.san-scope .san-cmb-ficha{flex:none;display:inline-flex;align-items:center;gap:1px;height:26px;padding:0 1px 0 9px;border-radius:8px;background:var(--vid-ico-on);color:#fff;font:600 13px Montserrat,system-ui,sans-serif;white-space:nowrap}.san-scope .san-cmb-ficha[hidden]{display:none}.san-scope .san-cmb-ficha button{width:24px;height:24px;border:0;padding:0;background:none;color:inherit;display:grid;place-items:center;cursor:pointer}",
    ".san-scope .san-cmb-cancela{flex:none;max-width:0;opacity:0;overflow:hidden;white-space:nowrap;border:0;background:none;padding:0;min-height:40px;font:600 15px Montserrat,system-ui,sans-serif;color:#fff;text-shadow:0 1px 8px rgba(40,30,25,.3);cursor:pointer;transition:max-width .42s var(--vid-salida,cubic-bezier(.16,1,.3,1)),opacity .24s ease,padding .42s var(--vid-salida,cubic-bezier(.16,1,.3,1))}.san-scope .san-pv-hoja.cmb-on .san-cmb-cancela{max-width:120px;opacity:1;padding:0 4px 0 12px}",
    ".san-scope .san-pv-hoja header .t{transform-origin:0 50%;transition:transform .42s var(--vid-salida,cubic-bezier(.16,1,.3,1)),opacity .24s ease}.san-scope .san-pv-hoja.cmb-on header .t{opacity:0;transform:translateY(-8px) scale(.82);pointer-events:none}",
    ".san-scope .san-cmb-alc{margin:10px 0 0;background:var(--vid-tono);-webkit-backdrop-filter:var(--vid-filtro);backdrop-filter:var(--vid-filtro);box-shadow:inset 0 0 0 1px var(--vid-luz)}.san-scope .san-cmb-alc[hidden]{display:none}.san-scope .san-cmb-alc button{min-height:34px;padding:0;color:var(--vid-tx)}.san-scope .san-cmb-alc button.on{background:var(--vid-pil);color:#3E3F3F}",
    ".san-scope .san-cmb-r{display:none;flex:1;overflow:auto;padding:6px 14px 28px;flex-direction:column;gap:12px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}.san-scope .san-pv-hoja.cmb-on .san-cmb-r{display:flex}.san-scope .san-pv-hoja.cmb-on .san-pend-l{display:none}",
    ".san-scope .san-cmb-h{flex:none;display:flex;align-items:baseline;justify-content:space-between;margin:6px 4px -4px;color:#fff;text-shadow:0 1px 8px rgba(40,30,25,.3)}.san-scope .san-cmb-h b{font:400 22px/1.1 Valky,Georgia,serif}.san-scope .san-cmb-h button{border:0;background:none;padding:6px 2px;min-height:34px;font:600 14px Montserrat,system-ui,sans-serif;color:#fff;text-shadow:inherit;cursor:pointer}",
    ".san-scope .san-cmb-rec{flex:none;padding:2px 6px 2px 12px}.san-scope .san-cmb-rf{display:flex;align-items:center}.san-scope .san-cmb-rf+.san-cmb-rf{border-top:1px solid rgba(62,63,63,.08)}.san-scope .san-cmb-rq{flex:1;min-width:0;display:flex;align-items:center;gap:10px;min-height:46px;border:0;background:none;padding:0;text-align:left;font:500 15px Montserrat,system-ui,sans-serif;color:#3E3F3F;cursor:pointer}.san-scope .san-cmb-rq svg{flex:none;color:#8E8A86}.san-scope .san-cmb-rq span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.san-scope .san-cmb-rx{flex:none;width:40px;height:40px;border:0;background:none;display:grid;place-items:center;color:#8E8A86;cursor:pointer}",
    ".san-scope .san-cmb-sug{flex:none;display:flex;flex-wrap:wrap;gap:8px}.san-scope .san-cmb-ch{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 14px 0 6px;border:0;border-radius:999px;background:var(--vid-barra);-webkit-backdrop-filter:var(--vid-filtro);backdrop-filter:var(--vid-filtro);box-shadow:inset 0 0 0 1px var(--vid-luz),var(--vid-sombra);font:600 13px Montserrat,system-ui,sans-serif;color:var(--vid-tx);cursor:pointer}.san-scope .san-cmb-ch .san-cmb-ic{width:28px;height:28px;border-radius:50%}",
    ".san-scope .san-cmb-ic{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:10px;color:#fff;background:var(--k,#8E8A86)}.san-scope .san-cmb-g .san-pv-kf{margin-bottom:2px}",
    ".san-scope .san-cmb-f{display:flex;align-items:center;gap:11px;width:100%;min-height:54px;box-sizing:border-box;padding:9px 4px;margin:0 -2px;border:0;border-top:1px solid rgba(62,63,63,.08);border-radius:0;background:none;text-align:left;cursor:pointer;font:inherit;color:#3E3F3F}.san-scope .san-pv-kf+.san-cmb-f{border-top:0}.san-scope .san-cmb-f>div{flex:1;min-width:0}.san-scope .san-cmb-f b{display:block;font:600 14px/1.35 Montserrat,system-ui,sans-serif;overflow-wrap:anywhere}.san-scope .san-cmb-f em{display:block;margin-top:2px;font:500 11.5px/1.4 Montserrat,system-ui,sans-serif;font-style:normal;color:#6F6867;overflow-wrap:anywhere}.san-scope .san-cmb-f .ir{flex:none;font:400 20px Montserrat,system-ui,sans-serif;color:#B3ABA5}.san-scope .san-cmb-f:active{background:rgba(62,63,63,.05)}.san-scope .san-cmb-f.sel{background:rgba(233,130,106,.14);border-radius:12px}",
    ".san-scope .san-pv-g[data-pv='buscar']>*{grid-column:1 / -1}.san-scope .san-cmb-f small{display:block;margin-top:3px;font:500 12px/1.4 Montserrat,system-ui,sans-serif;color:#55524F;overflow-wrap:anywhere}",
    ".san-scope .san-cmb-f mark{background:rgba(233,130,106,.24);color:inherit;border-radius:3px;padding:0 1px;margin:0 -1px;font-weight:700}",
    ".san-scope .san-cmb-nada{display:flex;flex-direction:column;align-items:center;gap:6px;padding:40px 18px}.san-scope .san-cmb-nada b{font:400 26px Valky,Georgia,serif}.san-scope .san-cmb-nada span{font:500 14px/1.45 Montserrat,system-ui,sans-serif}.san-scope .san-cmb-nota{margin:0;text-align:center;font:500 12px Montserrat,system-ui,sans-serif;color:#fff;text-shadow:0 1px 6px rgba(40,30,25,.3)}",
    "@media (prefers-reduced-motion:reduce){.san-scope .san-cmb,.san-scope .san-cmb-cancela,.san-scope .san-pv-hoja header .t{transition:none}}",
    /* la entrada del bento vivo (.bv-c): de a uno, de chico, borroso y transparente a su lugar; solo al abrir o cambiar de vista */
    ".san-scope .san-pv-in{animation:sanPvIn .7s cubic-bezier(.22,.61,.36,1) both;animation-delay:calc(var(--i,0) * 60ms)}@keyframes sanPvIn{from{opacity:0;transform:scale(.94);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}",
    "@media (prefers-reduced-motion:reduce){.san-scope .san-pv-in{animation:sanPvSuave .25s ease both}@keyframes sanPvSuave{from{opacity:0}}}",
    /* la forma mientras llegan los datos: las cuentas y el bento, en vidrio */
    ".san-scope .san-esq-cn{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.san-scope .san-esq-cn>i,.san-scope .san-pv-g>.san-esq{display:block;min-height:70px;border-radius:20px;background:rgba(255,255,255,.55);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}.san-scope .san-pv-g>.san-esq{min-height:130px;padding:16px}",
    ".san-scope .san-pr-in{margin:0 4px;font:500 13px/1.5 Montserrat,system-ui,sans-serif;color:#8A8580}.san-scope .san-prg{flex:none;background:#fff;border-radius:24px;box-shadow:0 28px 60px -30px rgba(70,50,40,.36),0 2px 6px -3px rgba(70,50,40,.07);overflow:hidden}",
    ".san-scope .san-prf{display:flex;align-items:center;gap:12px;width:100%;padding:14px 16px;border:0;background:transparent;text-align:left;cursor:pointer;color:#3E3F3F;font:inherit}.san-scope .san-prw+.san-prw{border-top:1px solid #F1ECE6}.san-scope .san-prf .cir{flex:none;width:26px;height:26px;box-sizing:border-box;border-radius:50%;border:1.5px solid #D8D1CA;display:grid;place-items:center}",
    ".san-scope .san-prf .cir.ok{border:0;background:#2F6B47;color:#fff}.san-scope .san-prf .cir.mal{border:0;background:#FBF3E2;color:#9A6B12}.san-scope .san-prf .cir.no{border:0;background:#FBEAE6;color:#B54D36}.san-scope .san-prf .tt{flex:1;min-width:0}.san-scope .san-prf .tt b{display:block;font:600 14.5px/1.35 Montserrat,system-ui,sans-serif}.san-scope .san-prf .tt em{display:block;margin-top:2px;font:500 12px/1.4 Montserrat,system-ui,sans-serif;font-style:normal;color:#8A8580}",
    ".san-scope .san-prf .ir{flex:none;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#B3553E}.san-scope .san-prf .ir.ver{color:#9A6B12}.san-scope .san-prw.hecha .tt b{color:#8A8580}",
    ".san-scope .san-prw .cu{display:none;padding:0 16px 16px 54px;font:500 13px/1.5 Montserrat,system-ui,sans-serif;color:#5C5650}.san-scope .san-prw.abierta .cu{display:block}.san-scope .san-prw .cu p{margin:0 0 10px}.san-scope .san-prw .cu .bt{display:flex;flex-wrap:wrap;gap:8px}",
    ".san-scope .san-prw .cu button{border:0;padding:10px 14px;border-radius:999px;font:600 11px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;background:#3E3F3F;color:#FAF8F6;cursor:pointer}.san-scope .san-prw .cu button.sec{background:#F3EFEA;color:#3E3F3F}",
    ".san-scope .san-nivel{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;font:600 9px/1.5 Montserrat,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;vertical-align:1px}.san-scope .san-nivel.sonnet{background:#EEF1F7;color:#55668A}.san-scope .san-nivel.opus{background:#F1ECF6;color:#6E5A8C}",
    ".san-scope .san-pc .tag{display:block;margin-bottom:8px;font:500 11.5px Montserrat,system-ui,sans-serif;color:#6F6867}.san-scope .san-pc .tag::before{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;background:#E9826A;margin-right:7px;vertical-align:1px}",
    ".san-scope .san-vu{padding:0 18px 4px}.san-scope .san-vu .rt{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}.san-scope .san-vu .ia{font:300 34px/1 Valky,Georgia,serif;color:#3E3F3F}.san-scope .san-vu .cd{margin-top:4px;font:500 11px Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".san-scope .san-vu .md{flex:1;margin:0 4px 16px;border-top:1px dashed #D8D4CE;text-align:center}.san-scope .san-vu .md span{position:relative;top:-8px;background:#fff;padding:0 6px;font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#938B8A}",
    ".san-scope .san-pr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px 16px}.san-scope .san-pr .n{font:600 26px/1 Montserrat,system-ui,sans-serif;color:#3E3F3F;letter-spacing:-.01em}.san-scope .san-pr .n small{margin-left:6px;font:500 11.5px Montserrat,system-ui,sans-serif;color:#6F6867;letter-spacing:0}",
    ".san-scope .san-pr .ir{flex:none;border:0;cursor:pointer;padding:12px 20px;border-radius:999px;background:#3E3F3F;color:#FAFAFA;font:600 12px Montserrat,system-ui,sans-serif;letter-spacing:.04em}.san-scope .san-vu .al{margin:-6px 0 0;padding:0 0 14px;font:500 12px Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".san-scope .san-ob{position:relative;width:56px;height:56px;border-radius:50%;border:0;padding:0;cursor:pointer;display:grid;place-items:center;color:var(--san-ink);background:radial-gradient(120% 120% at 50% 20%,#F4F1EE 0%,#ECE8E3 55%,#E3DED8 100%);box-shadow:0 12px 18px -6px rgba(40,30,25,.4),0 3px 5px rgba(40,30,25,.16),inset 0 2px 4px rgba(255,255,255,.55),inset 0 -4px 7px rgba(110,90,80,.10);transition:transform .45s cubic-bezier(.3,1.35,.55,1)}",
    ".san-scope .san-ob:active{transform:scale(.92);transition-duration:.1s}.san-scope .san-ob.end{color:#E9826A;background:radial-gradient(120% 120% at 50% 20%,#4A4B4B 0%,#2E3030 60%,#252626 100%);box-shadow:0 12px 18px -6px rgba(40,30,25,.45),0 3px 5px rgba(40,30,25,.2),inset 0 1px 2px rgba(255,255,255,.14)}.san-scope .san-ob.end svg{color:#E9826A}.san-scope .san-ob:focus-visible{outline:2px solid var(--san-acc,#E9826A);outline-offset:4px}",
    ".san-scope .san-ob span{position:absolute;top:62px;left:50%;transform:translateX(-50%);font:600 9.5px Montserrat,system-ui,sans-serif;letter-spacing:.06em;color:#F5F1EC;white-space:nowrap;text-shadow:0 1px 6px rgba(40,30,25,.4)}",
    ".san-scope .san-ov-tip{font:500 10.5px Montserrat,system-ui,sans-serif;letter-spacing:.04em;color:rgba(245,241,236,.8);text-align:center;text-shadow:0 1px 6px rgba(40,30,25,.4)}",
    /* Chat de la roca, estilo A (#317, «Airbnb fiel»): fondo blanco, encabezado simple con una línea fina y el hilo con las piezas
       de ds/chat.css (burbujas, etiqueta, avatar, tarjeta de acción, filas con «›» y «pensando»), pintado por SAChat.pintor (js/sa-chat.js). */
    ".san-scope .san-chat{position:absolute;inset:0;z-index:2;background:#FFFFFF;display:flex;flex-direction:column;opacity:0;transform:translateY(24px);pointer-events:none;transition:opacity .45s cubic-bezier(.45,0,.55,1),transform .6s cubic-bezier(.3,1.15,.55,1);padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);box-sizing:border-box}",
    ".san-scope .san-ov.chat .san-chat{opacity:1;transform:none;pointer-events:auto}.san-scope .san-ov.chat .san-rock{z-index:3;pointer-events:none}",
    /* En el chat la roca es la MISMA piedra del centro, del tamaño «chat» (38 px) en el pie: el halo, el anillo y la sombra
       son proporcionales (ROCA.halo), sin receta propia. La luz de adentro va más baja (ROCA.material.luz.chat). */
    ".san-scope .san-ov.chat .san-st-lit{opacity:calc((var(--lit) + var(--brillo-mas,0)) * " + LUZ_OP + " * " + MAT.luz.chat + ")}",
    ".san-scope .san-chat header{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:14px 64px 12px;min-height:64px;box-sizing:border-box;border-bottom:1px solid #EEEEEE;touch-action:none;transition:padding .3s cubic-bezier(.22,.61,.36,1)}.san-scope .san-chat header .asa{position:absolute;top:5px;left:50%;width:36px;height:4px;margin-left:-18px;border-radius:3px;background:rgba(0,0,0,.10)}.san-scope .san-chat header .t{min-width:0}",
    ".san-scope .san-chat header b{display:block;font:600 15px/1.2 Montserrat,system-ui,sans-serif;color:#222222}",
    /* con el cuadro enfocado el encabezado se encoge: avatar chico y el nombre al lado */
    ".san-scope .san-chat:has(.san-in:focus) header{flex-direction:row;justify-content:flex-start;gap:10px;padding:10px 64px}",
    ".san-scope .san-chat header .san-atras{position:absolute;left:8px;top:50%;margin-top:-22px;width:44px;height:44px;border:0;border-radius:50%;padding:0;display:grid;place-items:center;cursor:pointer;background:transparent;color:#222222}.san-scope .san-chat header .san-atras:active{transform:scale(.92);background:#F3F3F3}",
    ".san-scope .san-hb{width:42px;height:42px;flex:none;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;background:#fff;color:var(--san-ink);box-shadow:0 12px 26px -14px rgba(60,45,35,.4),0 1px 3px rgba(60,45,35,.06)}.san-scope .san-hb:active{transform:scale(.92)}",
    ".san-scope .san-msgs{flex:1;overflow:auto;padding:16px 16px 20px;display:flex;flex-direction:column;gap:14px;-webkit-overflow-scrolling:touch;-webkit-user-select:text;user-select:text}",
    ".san-scope .san-vacio{padding:0 16px 14px;display:flex;flex-direction:column;gap:12px}.san-scope .san-chat:has(.sa-chat-msg--mia) .san-vacio,.san-scope .san-chat:has(.sa-chat-hilo--historial) .san-vacio{display:none}",
    ".san-scope .san-vacio h3{margin:0;font:600 22px/1.2 Montserrat,system-ui,sans-serif;letter-spacing:-.01em;color:#222222}.san-scope .san-vacio p{margin:0;font:400 13.5px/1.5 Montserrat,system-ui,sans-serif;color:#8A8A8A}",
    ".san-scope .san-sug{display:flex;flex-wrap:wrap;gap:8px}.san-scope .san-sug button{border:1px solid #DDDDDD;cursor:pointer;padding:10px 15px;min-height:44px;border-radius:999px;background:#fff;color:#222222;font:500 13.5px Montserrat,system-ui,sans-serif}.san-scope .san-sug button:active{transform:scale(.96);background:#F7F7F7}",
    /* El nuevo chat (#304), un solo cuadro en la app y en el Hub: vacío, cuadro · micrófono · roca; con texto, «+» · cuadro · enviar · roca.
       El aspecto del «+», el micrófono, enviar y la roca sale de ds/chat.css (sa-chat-pie, sa-chat-mas, sa-chat-redondo, sa-chat-roca). Enter nunca envía. */
    ".san-scope .san-chat form{position:relative;margin:0;display:flex;align-items:flex-end;gap:8px;padding:10px 12px 12px;background:#fff;border-top:1px solid #EEEEEE}",
    ".san-scope .san-in{flex:1;min-width:0;border:1px solid #DDDDDD;border-radius:21px;background:#fff;padding:11px 16px;font:400 15px/20px Montserrat,system-ui,sans-serif;color:#222222;outline:none;resize:none;height:44px;max-height:126px;overflow-y:hidden;box-sizing:border-box;transition:border-color .18s cubic-bezier(.22,.61,.36,1)}.san-scope .san-in:focus{border-color:#222222}.san-scope .san-in::placeholder{color:#8A8A8A}",
    "@supports (-webkit-touch-callout:none){.san-scope .san-in{font-size:16px}}",
    ".san-scope .san-chat form.mejorando .san-in{opacity:.5}",
    /* Archivo cargado (Juan, 18-nov-2026): queda arriba del cuadro hasta el próximo mensaje; ✕ lo quita. Entra con 200 ms. */
    ".san-scope .san-adj{display:flex;align-items:center;gap:10px;margin:0 12px 8px;padding:8px 8px 8px 10px;border:1px solid #EEEEEE;border-radius:16px;background:#FAF8F6;font:500 13px/1.3 Montserrat,system-ui,sans-serif;color:#222222;animation:san-adj-in .2s cubic-bezier(.23,1,.32,1)}",
    ".san-scope .san-adj[hidden]{display:none}.san-scope .san-adj .ic{width:36px;height:36px;flex:none;border-radius:10px;display:grid;place-items:center;background:#fff;color:#E9826A;box-shadow:inset 0 0 0 1px #EEEEEE;background-size:cover;background-position:center}",
    ".san-scope .san-adj .tx{flex:1;min-width:0}.san-scope .san-adj b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.san-scope .san-adj small{display:block;color:#8A8A8A;font-size:12px}",
    ".san-scope .san-adj.leyendo small::after{content:'';display:inline-block;width:10px;height:10px;margin-left:6px;vertical-align:-1px;border-radius:50%;border:1.5px solid #E9826A;border-right-color:transparent;animation:san-adj-gira .9s linear infinite}",
    ".san-scope .san-adj.mal small{color:#B4452A}.san-scope .san-adj .x{width:44px;height:44px;margin:-4px -4px -4px 0;flex:none;border:0;background:none;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#8A8A8A}.san-scope .san-adj .x:active{background:#EFEDEA}",
    "@keyframes san-adj-in{from{opacity:0;transform:translateY(6px) scale(.97)}}@keyframes san-adj-gira{to{transform:rotate(360deg)}}",
    "@media (prefers-reduced-motion:reduce){.san-scope .san-adj{animation:none}.san-scope .san-adj.leyendo small::after{animation:none}}",
    /* Soltar un archivo sobre el chat: un marco durazno mientras está encima. */
    ".san-scope .san-chat.soltando::after{content:'Suelta el archivo para Alma';position:absolute;inset:8px;border:2px dashed #E9826A;border-radius:22px;background:rgba(255,248,244,.86);display:grid;place-items:center;font:600 15px Montserrat,system-ui,sans-serif;color:#B4452A;pointer-events:none;z-index:5}",
    ".san-scope .san-chat form .san-env{display:none}.san-scope .san-chat form.lleno .san-env{display:grid}.san-scope .san-chat form.lleno .san-mic{display:none}",
    ".san-scope .san-chat form .san-tips{right:auto;left:0;bottom:0;width:0;height:0;position:absolute}.san-scope .san-chat form.lleno:focus-within .san-tips span{opacity:1;transform:none}",
    /* ── Chat con Alma estilo messenger (Juan, 21-nov-2026): colores claros de Alma, estructura de un chat moderno. La cabecera en
       una fila (atrás · roca con punto verde · Alma con insignia y su estado · llamar · ⋯), la barra de lo fijado, el hilo con
       burbujas grandes (ds/chat.css, .sa-chat-hilo--msn) y la caja en píldora (cámara · texto · micrófono · emoji · imagen). ── */
    ".san-scope .san-chat{background:#FFFDFB}",
    ".san-scope .san-chat header,.san-scope .san-chat:has(.san-in:focus) header{flex-direction:row;justify-content:flex-start;align-items:center;gap:12px;text-align:left;padding:10px 10px 10px 56px;min-height:72px;border-bottom:1px solid #EFEBE7;background:#FFFDFB}",
    ".san-scope .san-chat header .san-enlinea{flex:none;width:9px;height:9px;border-radius:50%;background:#34C759;margin-right:2px}.san-scope .san-chat header .sa-chat-total{position:static;margin-left:2px;border:0}",
    ".san-scope .san-chat header .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}",
    ".san-scope .san-chat header b{display:flex;align-items:center;gap:5px;font:600 17px/1.2 Montserrat,system-ui,sans-serif;color:#262423}.san-scope .san-insignia{width:17px;height:17px;flex:none;color:#E9826A}",
    ".san-scope .san-estado{font:400 13px/1.3 Montserrat,system-ui,sans-serif;color:#8F8883;transition:color .2s}.san-scope .san-chat.escribe .san-estado{color:#E9826A}",
    /* La llamada dentro del chat (Juan, 17-dic-2026): llamar se vuelve colgar (rojo) y sale «Solo texto» al lado. */
    ".san-scope .san-chat .san-silencio{display:none}.san-scope .san-chat.en-llamada .san-silencio{display:grid}.san-scope .san-chat.en-llamada .san-llamar{background:#E5484D;color:#fff}.san-scope .san-chat.en-llamada .san-llamar:active{background:#C93A3F}",
    ".san-scope .san-chat .san-silencio[aria-pressed='true']{background:#F3EFEB;color:#B4452A}.san-scope .san-chat.en-llamada:not(.escribe) .san-estado{color:#2E9E6B}",
    ".san-scope .san-cb{width:44px;height:44px;flex:none;border:0;border-radius:50%;padding:0;display:grid;place-items:center;cursor:pointer;background:transparent;color:#3E3F3F;-webkit-tap-highlight-color:transparent}.san-scope .san-cb:active{transform:scale(.92);background:#F3EFEB}",
    "@media (hover:hover){.san-scope .san-cb:hover,.san-scope .san-pb:hover{background:#F3EFEB}}.san-scope .san-cb:focus-visible,.san-scope .san-pb:focus-visible,.san-scope .san-fijado:focus-visible{outline:2px solid #E9826A;outline-offset:1px}",
    ".san-scope .san-menu3{position:absolute;right:10px;top:calc(100% - 4px);z-index:6;min-width:200px;padding:6px;border-radius:16px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.05),0 16px 40px -10px rgba(60,40,30,.28);display:flex;flex-direction:column}",
    ".san-scope .san-menu3[hidden]{display:none}.san-scope .san-menu3 button{border:0;background:transparent;text-align:left;padding:11px 14px;min-height:44px;border-radius:10px;font:500 14px Montserrat,system-ui,sans-serif;color:#262423;cursor:pointer}.san-scope .san-menu3 button:hover{background:#F6F2EE}.san-scope .san-menu3 button[hidden]{display:none}",
    ".san-scope .san-fijado{flex:none;display:flex;align-items:center;gap:12px;width:100%;min-height:52px;padding:8px 8px 8px 14px;border:0;border-bottom:1px solid #EFEBE7;background:#FFFDFB;text-align:left;cursor:pointer;font:500 14px/1.3 Montserrat,system-ui,sans-serif;color:#262423}",
    ".san-scope .san-fijado[hidden]{display:none}.san-scope .san-fijado .pin{width:34px;height:34px;flex:none;border-radius:50%;display:grid;place-items:center;background:#F3EFEB;color:#6F6867}",
    ".san-scope .san-fijado .tx{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.san-scope .san-fijado .tx small{color:#8F8883;font-weight:400;margin-right:6px}",
    ".san-scope .san-fijado .x{width:40px;height:40px;flex:none;border-radius:50%;display:grid;place-items:center;color:#9A938E}.san-scope .san-fijado .x:hover{background:#F3EFEB}",
    ".san-scope .san-chat .sa-chat-esferas{background:#FFFDFB}",
    ".san-scope .san-msgs{padding:14px 14px 18px}",
    ".san-scope .san-chat form.san-pie{align-items:flex-end;gap:8px;padding:10px 14px 14px;border-top:0;background:#FFFDFB}",
    ".san-scope .san-pil{position:relative;flex:1;min-width:0;display:flex;align-items:flex-end;gap:2px;min-height:52px;padding:4px 6px;box-sizing:border-box;border-radius:26px;background:#F4F1EE;border:1px solid #E9E4DF;transition:border-color .18s cubic-bezier(.22,.61,.36,1),background .18s}",
    ".san-scope .san-pil:focus-within{border-color:#DDD6CF;background:#fff}",
    ".san-scope .san-pil .san-in,.san-scope .san-pil .san-in:focus{flex:1;border:0;background:transparent;padding:11px 6px;height:42px;border-radius:0}",
    ".san-scope .san-pb{width:42px;height:42px;flex:none;border:0;border-radius:50%;padding:0;display:grid;place-items:center;cursor:pointer;background:transparent;color:#4A4746;-webkit-tap-highlight-color:transparent;transition:background .15s,transform .1s}.san-scope .san-pb:active{transform:scale(.9)}",
    ".san-scope .san-chat form .san-env{width:40px;height:40px;margin:1px;flex:none;border:0;border-radius:50%;padding:0;place-items:center;cursor:pointer;background:#3B6FD8;color:#fff}.san-scope .san-chat form .san-env:active{transform:scale(.92)}",
    ".san-scope .san-chat form.lleno .san-mas{display:none}",
    ".san-scope .san-emojis{position:absolute;right:0;bottom:calc(100% + 10px);z-index:6;display:grid;grid-template-columns:repeat(6,40px);gap:2px;padding:8px;border-radius:18px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.05),0 16px 40px -10px rgba(60,40,30,.28)}",
    ".san-scope .san-emojis[hidden]{display:none}.san-scope .san-emojis button{width:40px;height:40px;border:0;border-radius:10px;background:transparent;font-size:22px;line-height:1;cursor:pointer}.san-scope .san-emojis button:hover{background:#F6F2EE}",
    ".san-scope .san-chat .san-adj{margin:0 14px 8px}",
    /* En la computadora (chat a pantalla completa) el hilo y la caja no pasan de ~880 px de ancho, al centro. */
    "@media (min-width:1100px){.san-scope .san-msgs,.san-scope .san-chat form.san-pie{padding-left:max(14px,calc((100% - 880px)/2));padding-right:max(14px,calc((100% - 880px)/2))}}",
    ".san-scope .san-chat .san-vacio{padding:0 16px 14px}.san-scope .san-sug button{background:#FFFDFB;border-color:#E6E0DA}",
    /* el lugar de la roca: transparente, solo el área de toque (la piedra de verdad, E.stone, se pinta encima). 1 toque mejora · 2 toques, hablar */
    ".san-scope .san-send{width:46px;height:46px;flex:none;border-radius:50%;border:0;padding:0;cursor:pointer;position:relative;display:grid;place-items:center;touch-action:none;-webkit-user-select:none;user-select:none;background:transparent!important;box-shadow:none;outline-offset:4px}",
    ".san-scope .san-send.graba{animation:sanGraba 1.2s ease-in-out infinite}@keyframes sanGraba{50%{box-shadow:0 0 0 14px rgba(233,130,106,.2)}}",
    /* hints del botón roca: una burbuja a la vez que rota sin parar (1 toque → 2 toques → 3 toques → …), ver rotador() */
    ".san-scope .san-tips{position:absolute;right:4px;bottom:64px;width:0;height:0;pointer-events:none}",
    ".san-scope .san-tips span,.san-scope .san-dtips span{position:absolute;right:0;bottom:0;padding:8px 13px;border-radius:999px;background:#3E3F3F;color:#FAF8F6;font:500 11.5px Montserrat,system-ui,sans-serif;white-space:nowrap;box-shadow:0 16px 32px -14px rgba(30,25,20,.6);" +
      "opacity:0;transform:translateY(6px) scale(.94);transform-origin:100% 100%;transition:opacity .28s ease,transform .5s cubic-bezier(.3,1.35,.5,1)}",
    ".san-scope .san-tips span.on,.san-scope .san-dtips span.on{opacity:1;transform:none}",
    ".san-scope .san-tips b,.san-scope .san-dtips b{color:#F2A07E;font-weight:700;margin-right:6px}",

    "body.san-docked [data-sa-dock]{visibility:hidden!important}[data-sa-dock].san-hosting{position:relative!important;overflow:visible!important}",
    "[data-sa-slot]{transition:padding-right .55s cubic-bezier(.34,1.45,.6,1)}[data-sa-slot].san-slotted{position:relative;padding-right:var(--san-slot-w)!important}",
    ".san-slothost{position:absolute;top:50%;width:0;height:0;visibility:visible;z-index:5;pointer-events:none}.san-slothost .san-nav{position:absolute!important;left:0!important;top:0!important;bottom:auto!important;pointer-events:auto}",
    "@media (prefers-reduced-motion:reduce){[data-sa-slot]{transition:none}}",
    /* portal: la piedra de Alma cubre la pantalla al irse a otra página y la recibe al llegar */
    ".san-scope.san-portal{position:fixed;inset:0;z-index:" + CAPA.tope + ";overflow:hidden;pointer-events:auto;touch-action:none}",
    ".san-scope .san-rock.san-pp{--d:" + RT.portal + "px;width:" + RT.portal + "px;height:" + RT.portal + "px;margin:" + (-RT.portal / 2) + "px 0 0 " + (-RT.portal / 2) + "px;visibility:visible;--halo:" + ROCA.halo.opacidad.portal + ";--lit:" + MAT.luz.portal + ";--sombra:.6;pointer-events:none}",
    /* La roca suelta (SANav.roca): la misma piedra en otra pantalla, de su tamaño con nombre (--d), con el halo del atardecer de Alma (el del inicio) que respira; la piedra respira con el ciclo del botón (propiedad scale: no choca con el transform de quien la mueva o la agrande) */
    ".san-scope .san-rock.san-rs{position:relative;left:auto;top:auto;width:var(--d);height:var(--d);visibility:visible;pointer-events:none;cursor:default;--halo:" + ROCA.halo.opacidad.suelta + ";--lit:" + MAT.luz.suelta + ";--sombra:.85;--san-halo:" + GRAD + ";animation:san-core " + PULSO_S + " ease-in-out infinite}",
    "@media (prefers-reduced-motion:reduce){.san-scope .san-rock.san-rs{animation:none}}",
    ".san-scope .san-pw{position:absolute;inset:-1px;border-radius:50%;background:#FAFAFA;opacity:0;pointer-events:none}",
    ".san-scope .san-pcap{position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);width:min(320px,82vw);text-align:center;font:500 15px/1.5 Montserrat,system-ui,sans-serif;letter-spacing:.04em;color:#6F6867;opacity:0;pointer-events:none}",
    ".san-dockhost{position:absolute;left:50%;top:50%;width:0;height:0;visibility:visible;z-index:2;pointer-events:none}.san-dockhost .san-nav{position:absolute!important;left:0!important;top:0!important;bottom:auto!important;pointer-events:auto}",
    ".san-scope.docked .san-hint{display:none}",
    /* Encajada en el cuadro: el mismo botón (la piedra) escalado entero al tamaño «encajada»; el monograma un poco más ancho
       para que su trazo no baje de ROCA.logo.trazo_min_px. Sin halo propio. */
    ".san-dockhost .san-lg-c{width:" + LG.monograma.ancho_chico * 100 + "%}",
    /* encajado en el editor: sus propios hints, encima del botón (las primeras veces) */
    ".san-scope .san-dtips{position:fixed;z-index:calc(var(--san-z) + 12);width:0;height:0;pointer-events:none}",
    /* La rueda (Hub #1209 T6): encima de todo lo de sa-nav; lo oscuro tiene un hueco donde está la roca (se sigue viendo).
       Cada opción es un botón: el círculo va justo en su punto y el nombre abajo. Rueda A · Burbujas (Juan, 10-dic-2026): las
       opciones salen de detrás de la roca como las esferas; las mueve ruedaPinta (resortes), no CSS. Con reducir movimiento, sin animación. */
    ".san-scope .san-rueda{position:fixed;inset:0;z-index:calc(var(--san-z) + 20);pointer-events:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.san-scope .san-rueda[hidden]{display:none}",
    ".san-scope .san-ru-velo{position:absolute;inset:0;pointer-events:auto;opacity:0;transition:opacity .25s ease;background:radial-gradient(circle at var(--x) var(--y),rgba(30,28,27,0) var(--h),rgba(30,28,27," + ROCA.rueda.velo + ") calc(var(--h) + 1px))}",
    ".san-scope .san-ru-op{position:absolute;left:0;top:0;display:grid;justify-items:center;gap:4px;min-width:56px;padding:0;margin:0;border:0;background:none;cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent;font:600 11px/1.25 Montserrat,system-ui,sans-serif;opacity:0;transform:translate(-50%,-24px) scale(.4);transform-origin:50% 24px}",
    ".san-scope .san-rueda.on .san-ru-velo{opacity:1}.san-scope .san-rueda:not(.on) .san-ru-op,.san-scope .san-rueda:not(.on) .san-ru-velo{pointer-events:none}",
    ".san-scope .san-ru-ic{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;background:var(--c);color:#1C1B1A;font:600 18px/1 Montserrat,system-ui,sans-serif;box-shadow:0 6px 16px rgba(0,0,0,.28);transition:transform .15s ease,box-shadow .15s ease}",
    ".san-scope .san-ru-op.sel .san-ru-ic{box-shadow:0 0 0 3px #F2EFEA,0 8px 22px rgba(0,0,0,.35)}.san-scope .san-ru-op:focus-visible .san-ru-ic{transform:scale(1.2);box-shadow:0 0 0 3px #F2EFEA,0 8px 22px rgba(0,0,0,.35)}.san-scope .san-ru-op:focus{outline:none}",
    ".san-scope .san-ru-n{color:#F2EFEA;text-shadow:0 1px 6px rgba(0,0,0,.7);white-space:nowrap}",
    ".san-scope .san-rueda.rm .san-ru-op,.san-scope .san-rueda.rm .san-ru-velo,.san-scope .san-rueda.rm .san-ru-ic{transition:none!important}",
    "@media (prefers-reduced-motion:reduce){.san-scope .san-ru-op,.san-scope .san-ru-velo,.san-scope .san-ru-ic{transition:none!important}}",
    "@media print{#sa-nav-root{display:none!important}}"
  ].join("\n");

  /* ================= geometría ================= */
  var T = 84, SLOT = [84, 160], ARM_L = 202, IDLE_MS = 6000, TAP_MS = 320, LONG_MS = 420, PULSE = ROCA.pulso.ciclo_s * 1000;
  var ANCH = ["tl", "tc", "tr", "ml", "mr", "bl", "bc", "br"];
  var RM = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function VW() { return d.documentElement.clientWidth || w.innerWidth; }
  function VH() { return (w.visualViewport && w.visualViewport.height) || d.documentElement.clientHeight || w.innerHeight; }
  function K() { return Math.min(1, (Math.min(VW(), VH()) - 20) / (2 * ARM_L)); }
  var insetCache = null;
  function insets() {
    if (insetCache) return insetCache;
    var p = d.createElement("div"); p.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)";
    d.body.appendChild(p); var c = getComputedStyle(p);
    insetCache = { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 };
    p.remove(); return insetCache;
  }
  /* ── LAS 9 POSICIONES DE LA ROCA (Juan, 2-dic-2026: «Siempre debe estar en alguna de las 9 posiciones que hemos definido
     para el botón roca (8 alrededor de la pantalla y 1 al centro)»; en su captura salía cortada arriba a la derecha,
     encima de la barra de estado). Tres funciones puras son la única puerta (las prueba .github/una-roca.js):
       · rocaLugar(a, A, m): el punto de una posición con nombre dentro del área segura A (tl tc tr ml mr bl bc br alrededor,
         cc al centro), a m del borde del área; un nombre que no es de las 9 vale «bc».
       · rocaEncaje(x, y, r, A): la roca de radio r queda entera dentro de A: nunca cortada ni bajo la barra de estado.
         render() (el botón) y stoneRender() (la piedra) pintan siempre lo que dice, salvo mientras la arrastras con el dedo:
         un resorte que se pasa, un área que cambió (girar, teclado, volver de otra app) o una ranura que se fue no la sacan.
       · rocaCabe(rect, A): una ranura de la página (data-sa-slot) o el botón donde se encaja (data-sa-dock) cuenta como su
         posición solo si la roca cabe ahí entera; si la página la sube bajo la barra de estado, la roca vuelve a su lugar.
     areaSegura(): la pantalla visible sin las zonas del sistema (env(safe-area-inset-*)), medida otra vez con medir(). ── */
  function rocaLugar(a, A, m) {
    var P = ["tl", "tc", "tr", "ml", "mr", "bl", "bc", "br", "cc"]; if (P.indexOf(a) < 0) a = "bc";
    var x = a[1] === "l" ? A.l + m : a[1] === "r" ? A.r - m : (A.l + A.r) / 2, y = a[0] === "t" ? A.t + m : a[0] === "b" ? A.b - m : (A.t + A.b) / 2;
    return { a: a, x: x, y: y };
  }
  function rocaEncaje(x, y, r, A) {
    var l = A.l + r + 2, d = A.r - r - 2, t = A.t + r + 2, b = A.b - r - 2;
    return { x: l > d ? (A.l + A.r) / 2 : Math.max(l, Math.min(d, x)), y: t > b ? (A.t + A.b) / 2 : Math.max(t, Math.min(b, y)) };
  }
  /* El radio que se ve: el cuerpo (r) y su anillo de color por fuera, hasta la mitad de donde se desvanece (ROCA.halo.anillo: banda y afuera, en diámetros). */
  function rocaRadioVisible(r) { return r * (1 + ROCA.halo.anillo.afuera + ROCA.halo.anillo.banda); }
  function rocaCabe(r, A) { return !!r && r.left >= A.l - 1 && r.top >= A.t - 1 && r.right <= A.r + 1 && r.bottom <= A.b + 1; }
  /* ── LOS SUBTÍTULOS NUNCA TOCAN LA ROCA (Juan, 4-dic-2026: «la caja de los subtítulos, cuando va incrementando el número
     de filas, se sobrepone en Alma. Nunca debe ni siquiera tocar Alma… ponerle un espacio fijo»). En la llamada con la roca
     grande al centro, lo de debajo de la roca (el estado o los subtítulos, y los botones) vive en un espacio fijo que
     empieza donde acaba la roca más grande que puede ponerse, medido desde el borde de su halo (rocaRadioVisible), no
     desde su centro. rocaSubZona(c, A, T, S): c, la casa de la roca { x, y, s } (su centro y su diámetro sin la voz); A, el
     área segura; T, ROCA; S, SUB. Devuelve { pie, alto, chica }: pie, la línea (px desde arriba) que nada cruza; alto, el
     espacio de los subtítulos (como mucho S.max: si el texto no cabe, se recorre hacia arriba DENTRO de la caja y la
     línea vieja se desvanece; la caja nunca crece hacia la roca); chica, si el espacio solo da para un renglón chico.
     La roca más grande: su halo (anillo) con la voz al tope (pulso de la llamada + gelatina.tope), el bamboleo, el gesto
     que más la estira, y flotando con toda la energía (rocaFlotePx) más lo que más baja un gesto. Lo revisa
     .github/llamada-roca.js (sin navegador) y .github/llamada-roca-navegador.js (midiendo la roca y la caja). ── */
  function rocaSubZona(c, A, T, S) {
    var G = T.gelatina, GS = T.gestos || {}, est = 0, baja = 0;
    Object.keys(GS).forEach(function (k) { var g = GS[k]; if (g && typeof g === "object") { est = Math.max(est, +g.estira || 0); baja = Math.max(baja, +g.baja || 0); } });
    var r = c.s / 2, borde = r * (1 + T.halo.anillo.afuera + T.halo.anillo.banda);
    var crece = (1 + T.pulso.llamada + G.tope) * (1 + G.bamboleo_max) * (1 + est);
    var pie = c.y + borde * crece + rocaFlotePx(c.s, 3, T.viajes.energia) + baja * c.s / 190 + S.aire;
    var alto = Math.min(S.max, A.b - S.bajo - S.botones - S.hueco - pie);
    return { pie: Math.ceil(pie), alto: Math.max(0, Math.floor(alto)), chica: alto < S.renglon };
  }
  /* ── LA RUTA DE LA ROCA (Hub #1209 T1; docs/specs/roca-lenguaje-corporal.md §2-§4). En la conversación la roca viaja por
     «la línea» (las 8 posiciones del borde, en el sentido del reloj) en cada cambio de tema y, al despedirse, vuelve a casa
     paso a paso. Funciones puras, sin nada de afuera (las prueba .github/roca-ruta.js); el viaje en sí es viajeIr():
       · rocaSiguiente(p, azar): el próximo lugar. Del centro va a ml o mr; en la fila de arriba (tl) o la de abajo (br)
         salta 2 la mitad de las veces (azar < .5); hacia arriba, de a 1.
       · rocaPasoACasa(p, casa): el próximo paso a casa por el lado más corto, de a un punto (una esquina pasa por el medio
         de al lado); null si ya llegó. Casa: «cc» (el centro) en la app de Alma, «bc» en las demás páginas.
       · rocaCambioDeTema(texto) · rocaDespedida(texto): lo que Alma dice cambia de tema o se despide.
       · rocaEstilo(energia, azar, tabla): cómo viaja según la energía del Modo Weebo (ROCA.viajes.estilos).
       · rocaTema(texto): el tema de la conversación leído en el teléfono, con palabras claras y sin IA: «salud», «familia», «fe»,
         «bienestar», «crecimiento», «serio» (dinero, pagos, contratos, problemas, quejas, urgencias…) o «general».
       · rocaEstiloPara(tema, energia, conClaudio, azar, tabla, ritmo): el tema manda antes que la energía (Hub #1209 T2).
         Súper urgente (ritmo de rocaRitmo con estilo): Carril, gane lo que gane. Con Claudio, Correteo; con un tema de tabla.temas, el suyo (salud → Globo; familia, fe, bienestar, crecimiento → Sereno;
         serio → casi siempre Carril); si no, rocaEstilo por energía. tabla = ROCA.viajes.
       · rocaChoca(tema, energia, azar, tabla): al llegar, si va a chocar con el borde (tabla = ROCA.viajes.choque: solo
         con sus temas, nunca con energía 0).
       · rocaViaje(estilo, dist, tramos, energia, rm, VJ): cuánto dura y si deja cometa; con reducir movimiento, 0 ms y sin cometa.
       · rocaTrayecto(estilo, A, B, t, o): dónde va la roca en t (0…1) entre A y B: { x, y, rot (grados), sx, sy }.
         TR es la tabla de trayectorias por estilo (Flotar, Carril, Oruga, Globo, Zancada, Sereno, Revoloteo, Correteo).
       · rocaChoque(A, pared, t, o): el choque con el borde: desde A va a la pared (pared = { x, y, nx, ny }: dónde la toca
         y hacia qué lado está), se aplasta en el eje de la pared, se despega y vuelve a A. Además de { x, y, rot, sx, sy }
         da { ox, oy }: lo que se corre el centro para que el aplaste quede pegado a la pared sin salirse.
     En la llamada (Hub #1212, Juan 3-dic-2026: «durante la conversación la roca siempre flota; cuando cambia de tema […] viaja
     a otra posición por la línea del borde»):
       · rocaPuedeViajar(s): si la roca puede viajar ahora. El tablero de la llamada (la escena con libres) ya no la ancla.
       · rocaSiguienteLibre(p, azar, libres): como rocaSiguiente, pero solo por los lugares libres que deja el tablero (un
         paso, o 2 en la fila de arriba o la de abajo); null = nada libre más adelante: vuelve a su lugar del tablero.
       · rocaTemaCambio(antes, despues, frase) · rocaTemaEspera(ahora, ultimo, min): un tema de otra categoría (o la frase)
         cuenta como cambio de tema; entre viaje y viaje de tema, al menos min ms (ROCA.viajes.tema_min_ms).
       · rocaFlotePx(d, energia, en): cuánto flota, proporcional al diámetro d (en.flote_pct), nunca menos de en.flote_px. ── */
  function rocaSiguiente(p, azar) {
    var L = ["tl", "tc", "tr", "mr", "br", "bc", "bl", "ml"], i = L.indexOf(p);
    if (i < 0) return azar < .5 ? "ml" : "mr";                       // del centro (o de un lugar que no es de la línea)
    var dos = (p === "tl" || p === "br") && azar < .5;                // arriba tl → tr, abajo br → bl (por el medio)
    return L[(i + (dos ? 2 : 1)) % 8];
  }
  function rocaPasoACasa(p, casa) {
    var L = ["tl", "tc", "tr", "mr", "br", "bc", "bl", "ml"], MED = { tc: 1, mr: 1, bc: 1, ml: 1 };
    if (p === casa) return null;
    if (casa === "cc") return MED[p] || L.indexOf(p) < 0 ? "cc" : { tl: "ml", tr: "mr", br: "bc", bl: "bc" }[p];
    var h = L.indexOf(casa), i = L.indexOf(p); if (h < 0) return null;
    if (i < 0) return MED[casa] ? casa : casa[0] === "t" ? "tc" : "bc";   // del centro a la línea
    return L[(h - i + 8) % 8 <= 4 ? (i + 1) % 8 : (i + 7) % 8];
  }
  /* rocaPrimerEje(A, B, C, min): para ir de A a B por las líneas de la pantalla y no en diagonal (Juan, 3-dic-2026), qué
     eje se mueve primero. Saliendo del centro C: primero de lado y luego abajo o arriba (cc → mr → br); volviendo hacia el
     centro, al revés (br → mr → cc). null = recto (en algún eje se mueve menos de min px). */
  function rocaPrimerEje(A, B, C, min) {
    if (!A || !B || Math.abs(B.x - A.x) < min || Math.abs(B.y - A.y) < min) return null;
    var dA = Math.abs(A.x - C.x) + Math.abs(A.y - C.y), dB = Math.abs(B.x - C.x) + Math.abs(B.y - C.y);
    return dB >= dA ? "x" : "y";
  }
  function rocaPuedeViajar(s) {
    s = s || {};
    if (!s.piedra || !s.vis || s.chat || s.arrastre || s.menu || s.escPos) return false;
    if (s.esc && s.escO && !(s.escO.libres && s.escO.libres.length && (s.on || s.casa))) return false;   // un lugar de la página sin libres la ancla, como siempre
    return s.casa ? true : !!(s.on && !s.quieta);
  }
  function rocaSiguienteLibre(p, azar, libres) {
    if (!libres) return rocaSiguiente(p, azar);
    var L = ["tl", "tc", "tr", "mr", "br", "bc", "bl", "ml"], i = L.indexOf(p), q = rocaSiguiente(p, azar), libre = function (x) { return libres.indexOf(x) >= 0; };
    if (libre(q) && q !== p) return q;
    if (i < 0) return null;
    if (libre(L[(i + 1) % 8])) return L[(i + 1) % 8];
    return (p === "tl" || p === "br") && libre(L[(i + 2) % 8]) ? L[(i + 2) % 8] : null;   // salta 2 solo arriba (tl) y abajo (br)
  }
  function rocaTemaCambio(antes, despues, frase) { return !!frase || (!!despues && despues !== antes); }
  function rocaTemaEspera(ahora, ultimo, min) { return ultimo ? Math.max(0, (+min || 0) - (ahora - ultimo)) : 0; }
  function rocaFlotePx(d, energia, en) {
    var n = Math.max(0, Math.min(3, Math.round(+energia) || 0)), pc = en && en.flote_pct ? +en.flote_pct[n] : 0, px = en && en.flote_px ? +en.flote_px[n] : 0;
    return Math.max(px || 0, (+d > 0 ? +d : 0) * (pc || 0));
  }
  /* ── LA SIESTA DE ALMA (Juan, 4-dic-2026: «un sleep mode para Alma: cada vez que no hay actividad, Alma hace animaciones
     o se mueve libre por la pantalla, muy caricaturesco»). En el inicio, sin conversación ni toques, la roca hace una
     escena de uno de los invitados del mes (Siesta v2): sale con su forma de moverse, juega con los botones y los
     satélites (los agarra como cajas, los apila, los hace brillar; js/alma-fisica.js) y vuelve a su lugar con todo en su
     lugar; al volver late más fuerte y baja a su ritmo de siempre. Entre escena y escena espera más cada vez, nunca más de
     5 minutos, y en un día no repite ninguna. Escenas propias, en el espíritu de cada invitado: nunca un personaje ni una
     escena de una película (regla PERSONAJE).
     Tokens: ROCA.siesta. Funciones puras (las revisa .github/roca-siesta.js):
       · rocaSiestaEspera(n, T): ms hasta la escena n (0 = la primera, T.primera_s; luego T.esperas_s hasta max_s y después T.tramos),
         nunca más de T.max_s.
       · rocaSiestaPulso(ms, T): cuánto más late ms después de volver (T.pulso.fuerza → 1 en T.pulso.baja_s).
       · rocaSiestaPuede(s): si puede empezar o seguir una escena ahora.
       · rocaSiestaOrden(dia, T, IV): las escenas del día (Siesta v2, Juan, 4-dic-2026: «escenas de los robots de los
         movimientos, cada uno con su forma de moverse, que agarren los botones como cajas»). Solo los invitados del mes
         (rocaInvitadosDelMes, IV = ROCA.invitados; el robot del mes siempre está) con los pesos del día (rocaPesosDia).
         Cada combinación [invitado, escena, variante del objeto, espejo] una vez, barajadas con el día como semilla y
         sin el mismo invitado dos veces seguidas. rocaSiestaEscena(dia, i, T, IV): la escena i del día.
       · rocaSiestaPose(esc, u, g, T): dónde va la roca en u (0…1) de la escena: { x, y, rot (grados), s (1 = su tamaño),
         sx, sy, luz, p (la chispa), z, tiembla (0…1, el golpe de un paso pesado), o: [lo que lleva] }. o[i] es null si el
         objeto i está en su lugar, o { x, y, ag: 1 (agarrado: va a ese punto) o 0 (solo brilla), luz }. g = { hx, hy } su
         casa, { l, t, r, b } por dónde va su centro ya chica (b es el piso), R su radio en casa, c su tamaño chico y o
         [{ x, y, w, h }] los objetos en su lugar. Empieza y termina en casa, a su tamaño, con todo en su lugar.
         rocaSiestaDura(esc, g, T): cuánto dura de verdad en esa pantalla (más o menos esc.ms: lo lejos que están las cosas
         la estira o la acorta un poco). rocaSiestaGuion arma la escena en tramos (con la forma de moverse de su invitado: rocaSiestaCamino; por los
         bordes: rocaSiestaBorde). ── */
  function rocaSiestaEspera(n, T) {
    var e = T && T.esperas_s && T.esperas_s.length ? T.esperas_s : [300]; n = Math.max(0, Math.floor(+n) || 0);
    var s = n === 0 ? +T.primera_s : +e[Math.min(n - 1, e.length - 1)], max = +T.max_s || 300, tr = T.tramos;
    s = Math.min(s, max);
    if (tr && n > 0 && +tr.cada > 0) {   // tramos (Juan, 4-dic-2026): de la 6.ª escena cada 10 min, de la 11.ª cada 15 min… hasta tope_s
      var paso = Math.floor((n - 1) / tr.cada);
      if (paso > 0) s = Math.min(+tr.tope_s || max, max + paso * (+tr.sube_s || max));
    }
    return Math.round(Math.max(1, s) * 1000);
  }
  function rocaSiestaPulso(ms, T) {
    var P = T && T.pulso; if (!P || !(ms >= 0)) return 1;
    var u = ms / (P.baja_s * 1000); return u >= 1 ? 1 : 1 + (P.fuerza - 1) * (1 - u) * (1 - u);
  }
  /* La mirada que sigue (ROCA.cara.mira.sigue; Juan, 7-dic-2026: «los ojos de Alma deberían seguir los iconos, con su
     mirada, como que los está viendo: este va para arriba, este va para allá»). rocaMiraSigue(roca, L, T, antes) → { i,
     x, y }: a cuál de L mira (i: el que está más lejos de su lugar; -1 si ya llegaron todos) y hacia dónde (x, y de -1 a
     1: de lado y arriba o abajo; del todo a lejos_px de una roca de 190). roca: { x, y, R } (su centro y radio en px); L:
     [{ x, y, lejos }] (dónde va cada botón y a cuántos px de su lugar); antes: a cuál miraba (sigue con él mientras el
     otro no esté cambia veces más lejos: la mirada no salta de uno a otro). Uno a la vez; pura (.github/alma-tranquila.js). */
  function rocaMiraSigue(roca, L, T, antes) {
    var out = { i: -1, x: 0, y: 0 }; if (!T || !roca || !L || !L.length) return out;
    var mx = -1, im = -1;
    L.forEach(function (o, i) { if (o && o.lejos > T.min_px && o.lejos > mx) { mx = o.lejos; im = i; } });
    if (im < 0) return out;
    var a = L[antes]; if (a && a.lejos > T.min_px && a.lejos * T.cambia >= mx) im = antes;
    var o = L[im], dx = o.x - roca.x, dy = o.y - roca.y, dd = Math.hypot(dx, dy);
    out.i = im; if (!(dd > 0)) return out;
    var m = Math.min(1, dd / (T.lejos_px * Math.max(1, roca.R || 95) / 95));
    out.x = dx / dd * m; out.y = dy / dd * m; return out;
  }
  function rocaSiestaPuede(s) {
    s = s || {};
    return !!(s.activa && s.esc && !s.escO && !s.on && !s.chat && s.vis && s.menu === 1 && !s.arrastre && !s.rm && !s.viaje && s.visible !== false && !s.panel);
  }
  function rocaSiestaOrden(dia, T, IV) {
    var pz = String(dia).split("-"), mes = +pz[1], d0 = +pz[2], I = T.invitados, R = (IV && IV.robots) || [], h = 2166136261, a, i;
    var lista = rocaInvitadosDelMes(mes, IV).filter(function (k) { return I[k]; });
    if (!lista.length) lista = Object.keys(I);
    var p = rocaPesosDia(mes, d0, IV), L = [], V = Math.max(1, (T.objeto && T.objeto.variantes) || 1);
    String(dia).split("").forEach(function (ch) { h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; });
    a = h;
    var azar = function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    lista.forEach(function (k) {
      var rob = R.indexOf(k) >= 0, w = rob ? p.robot : p[k]; w = w == null ? 1 : +w; if (rob) w = Math.max(.5, w);   // el robot del mes siempre está
      if (!(w > 0)) return;
      var es = Object.keys(I[k].escenas), c = [];
      es.forEach(function (e) { var nv = I[k].escenas[e].objeto ? V : 1; for (var o = 0; o < nv; o++) for (var x = 0; x < 2; x++) c.push([k, e, o, x]); });
      c.forEach(function (x) { L.push({ c: x, w: w / c.length }); });
    });
    L.forEach(function (x) { x.key = -Math.log(1 - azar() * .999999) / x.w; });   // baraja con pesos: sale antes lo que pesa más
    L.sort(function (x, y) { return x.key - y.key; });
    var out = [], ult = null, cu = {};
    L.forEach(function (x) { cu[x.c[0]] = (cu[x.c[0]] || 0) + 1; });
    while (L.length) {   // la primera de la baraja que no sea del mismo invitado que la anterior (si a uno le quedan más de la mitad, va él)
      var urge = null; for (var k in cu) if (k !== ult && cu[k] * 2 - 1 >= L.length) urge = k;
      for (i = 0; i < L.length && (urge ? L[i].c[0] !== urge : L[i].c[0] === ult); i++);
      if (i >= L.length) i = 0;
      out.push(L[i].c); ult = L[i].c[0]; cu[ult]--; L.splice(i, 1);
    }
    return out;
  }
  function rocaSiestaEscena(dia, i, T, IV) {
    var L = rocaSiestaOrden(dia, T, IV), n = L.length, c = L[((Math.floor(+i) || 0) % n + n) % n], I = T.invitados[c[0]], E = I.escenas[c[1]];
    return { invitado: c[0], escena: c[1], camino: I.camino, objeto: E.objeto || null, n: E.objeto ? E.n || 1 : 0, variante: c[2], espejo: !!c[3], ms: E.ms };
  }
  function rocaSiestaDura(esc, g, T) {   // cuánto dura de verdad la escena en esta pantalla (ms)
    var Gc = esc.__g; if (!Gc || Gc.g !== g) { Gc = { g: g, S: rocaSiestaGuion(esc, g, T), ms: 0 }; Gc.S.forEach(function (s) { Gc.ms += s.ms; }); try { Object.defineProperty(esc, "__g", { value: Gc, writable: true, configurable: true }); } catch (x) {} }
    return Gc.ms;
  }
  /* Alma nunca sale de la pantalla (Juan, 4-dic-2026): toda pose de la siesta pasa por aquí y la roca entera (con su
     tamaño, su estirón y su aplastón) queda dentro del área segura. Los demás objetos sí pueden salir y volver. */
  function rocaSiestaPose(esc, u, g, T) { return rocaSiestaDentro(rocaSiestaPoseLibre(esc, u, g, T), g); }
  function rocaSiestaDentro(p, g) {
    var vis = g.vis || 1, m = g.R * g.c * vis, A = g.A || { l: g.l - m, t: g.t - m, r: g.r + m, b: g.b + m };   // con su anillo, sin margen inventado
    var rad = g.R * p.s * vis * Math.max(1, p.sx, p.sy), l = A.l + rad, d = A.r - rad, t = A.t + rad, b = A.b - rad;
    p.x = l > d ? (A.l + A.r) / 2 : Math.max(l, Math.min(d, p.x)); p.y = t > b ? (A.t + A.b) / 2 : Math.max(t, Math.min(b, p.y));
    return p;
  }
  /* Cortada en personaje (Juan, 4-dic-2026: «que regresen a sus posiciones, pero todos en personaje»): desde la pose p
     donde iba, primero lo que llevaba (p.o[i].ag) vuelve a su lugar (g.o[i]) con el andar de su invitado (rocaSiestaAndar)
     y por fuera de la roca, que lo deja ir quieta; después la roca vuelve a casa con su camino (rocaSiestaCamino).
     → { ms, sp (dónde empieza la roca, 0-1), f(v) → pose }, siempre con la roca dentro de la pantalla. */
  function rocaSiestaCorte(esc, p, g, T) {
    var C = T.corte || {}, H = { x: g.hx, y: g.hy }, cam = esc.camino || "libre", sg = esc.espejo ? -1 : 1, O = p.o || [], PX = C.px_cuadro || 40;
    var L = function (a, b, t) { return a + (b - a) * t; }, sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    var k = rocaSiestaCamino(cam, { x: p.x, y: p.y }, H, g, T, sg);
    var rq = g.R * Math.max(p.s * Math.max(p.sx || 1, p.sy || 1), g.c) + 3, Q = { x: p.x, y: p.y };   // la roca quieta mientras lo deja ir
    var ob = O.map(function (o, i) { var B = g.o && g.o[i]; return o && o.ag && B ? rocaSiestaAndar(cam, { x: o.x, y: o.y }, B, Q, rq, T) : null; });
    var vel = function (f) { var a = f(0), m = 0, j; for (j = 1; j <= 120; j++) { var b = f(j / 120); m = Math.max(m, Math.hypot(b.x - a.x, b.y - a.y) * 120); a = b; } return m; };
    var msA = Math.max(k.ms / (C.rapidez || 2), vel(k.f) / PX * 16.7), msO = 0;
    ob.forEach(function (b) { if (b) msO = Math.max(msO, b.ms / (C.rapidez || 2), vel(b.f) / (C.px_objeto || 60) * 16.7); });   // lo que lleva puede ir más rápido que la roca
    var AS = C.asombro || {}, msS = AS.ms || 0;   // primero el asombro, en su lugar
    /* mismo plano (T.plano): si anda chica, al final crece quieta ya en casa (msG), aparte de lo que tarda en andar */
    var PL = T.plano || {}, msG = p.s < .995 && (PL.excepciones || []).indexOf(esc.invitado + "/" + esc.escena) < 0 ? PL.crece_ms || 420 : 0;
    var mv = Math.max(C.min_ms || 550, Math.min(C.max_ms || 2200, msA + msO)), ms0 = mv + msG, sp = msO / (msA + msO) * mv / ms0, cg = msG / (ms0 * (1 - sp)), ms = msS + ms0, fa = msS / ms;
    var r0 = (((p.rot || 0) % 360) + 540) % 360 - 180;
    var asombro = function (t) {   // se encoge, brinca estirándose con un «!» y queda justo como estaba
      var sal = Math.sin(Math.PI * sm(t)), ap = t < .22 ? Math.sin(Math.PI * t / .22) : 0, es = t >= .22 ? Math.sin(Math.PI * (t - .22) / .78) : 0;
      var sube = (AS.salta || 12) * es;
      var P = { x: p.x, y: p.y - sube, rot: p.rot || 0, s: p.s, sx: (p.sx || 1) * (1 + (AS.aplasta || .12) * ap - (AS.estira || .16) * .6 * es), sy: (p.sy || 1) * (1 - (AS.aplasta || .12) * ap + (AS.estira || .16) * es),
        luz: Math.max(p.luz || 0, (AS.luz || .5) * sal), p: null, z: 0, a: Math.min(1, sal * 1.6), tiembla: 0 };
      P.o = O.map(function (o) { return o && (o.ag || o.luz > .01) ?   /* lo que va debajo de ella (el trampolín) no brinca: lo tiene apretado */ { x: o.x, y: o.y - (o.ag && o.y < p.y ? sube + g.R * p.s * (P.sy - (p.sy || 1)) + (AS.objeto_px || 9) * es : 0), ag: o.ag, luz: o.luz || 0 } : null; });
      P = rocaSiestaDentro(P, g);
      P.o.forEach(function (o, i) {   // si al encogerse o estirarse lo tocaría, lo empuja un poquito (está quieta: no salta de lado)
        var B = g.o && g.o[i]; if (!o || !o.ag || !B) return;
        var dx = o.x - P.x, dy = o.y - P.y, d0 = Math.hypot(dx, dy) || 1, r = g.R * P.s * Math.max(P.sx, P.sy) + Math.max(B.w, B.h) / 2 + 2, r0 = g.R * p.s * Math.max(p.sx || 1, p.sy || 1) + Math.max(B.w, B.h) / 2 + 2;
        if (d0 < r && d0 >= r0 - 1) { o.x = P.x + dx / d0 * r; o.y = P.y + dy / d0 * r; }
      });
      return P;
    };
    return { ms: ms, a: fa, sp: sp, cg: cg, f: function (v) {
      v = Math.max(0, Math.min(1, +v || 0));
      if (fa && v < fa) return asombro(v / fa);
      if (fa) v = (v - fa) / (1 - fa);
      if (v >= 1) return { x: H.x, y: H.y, rot: 0, s: 1, sx: 1, sy: 1, luz: 0, p: null, z: 0, tiembla: 0, o: O.map(function () { return null; }) };
      var va = sp ? Math.max(0, (v - sp) / (1 - sp)) : v, vo = sp ? Math.min(1, v / sp) : 1;
      /* en el mismo plano (T.plano): camina a su tamaño y, ya en casa, crece en su lugar (la última parte, cg) */
      var vw = Math.min(1, va / (1 - cg)), gc = cg ? sm((va - (1 - cg)) / cg) : 0, pop = (PL.pop || .06) * Math.sin(Math.PI * gc);
      var q = k.f(vw), a = sm(v / .2), cr = sm((vw - .7) / .3), fin = sm((vw - .85) / .15);   // fin: los últimos pasos se asientan justo en casa
      var P = { x: L(q.x, H.x, fin), y: L(q.y, H.y, fin), rot: L(r0, q.rot, a) * (1 - cr) + q.rot * cr, s: L(cg ? p.s : L(p.s, q.s, a), 1, cg ? gc : cr), sx: L(L(p.sx || 1, q.sx, a), 1, cr) * (1 - pop * .6), sy: L(L(p.sy || 1, q.sy, a), 1, cr) * (1 + pop),
        luz: (p.luz || 0) * (1 - a), p: null, z: 0, tiembla: va > 0 && vw < 1 ? q.tiembla || 0 : 0 };
      P.o = O.map(function (o, i) {
        var b = ob[i]; if (b) { if (vo >= 1) return null; var w = b.f(vo); return { x: w.x, y: w.y, ag: 1, luz: (o.luz || 0) * (1 - a) }; }
        return o && o.luz > .01 && !o.ag ? { x: o.x, y: o.y, ag: 0, luz: o.luz * (1 - a) } : null;
      });
      return rocaSiestaDentro(P, g);
    } };
  }
  /* El andar de lo que la roca llevaba, de A a su lugar B, por fuera de la roca quieta (Q, radio rq): sube o baja, se
     desliza y llega (como via de rocaSiestaGuion), con el modo de su invitado encima: a brincos, traqueteando, flotando,
     pesado, en arco, a pasitos o de mala gana. → { ms, f(v) → { x, y } } (en v = 1, justo en B). */
  function rocaSiestaAndar(tipo, A, B, Q, rq, T) {
    var PI = Math.PI, sin = Math.sin, sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, L = function (a, b, t) { return a + (b - a) * t; };
    var aire = 16, rx = rq + aire, R = null;
    var toca = function (x0, y0, x1, y1) { return Math.max(x0, x1) > Q.x - rx && Math.min(x0, x1) < Q.x + rx && Math.max(y0, y1) > Q.y - rx && Math.min(y0, y1) < Q.y + rx; };
    var libreR = function (pts) {   // ningún tramo pasa por la roca (el primero, si ya va pegado a ella y se aleja, cuenta solo dónde llega)
      for (var i = 1; i < pts.length; i++) {
        var a0 = pts[i - 1], a1 = pts[i], sale = i === 1 && ((a1.y - a0.y) * (a0.y - Q.y) > 0 || (a1.x - a0.x) * (a0.x - Q.x) > 0);
        if (sale ? toca(a1.x, a1.y, a1.x, a1.y) : toca(a0.x, a0.y, a1.x, a1.y)) return false;
      }
      return true;
    };
    var arr = Q.y - rx - 2, aba = Q.y + rx + 2, izq = Q.x - rx - 2, der = Q.x + rx + 2, Xb = B.x < Q.x ? izq : der;
    var rutas = [];
    [Math.min(A.y, B.y) - 12, Math.max(A.y, B.y) + 12, arr, aba].forEach(function (y) { rutas.push([A, { x: A.x, y: y }, { x: B.x, y: y }, B]); });
    [arr, aba].forEach(function (y) { rutas.push([A, { x: A.x, y: y }, { x: Xb, y: y }, { x: Xb, y: B.y }, B]); });   // rodea la roca por un lado
    [izq, der].forEach(function (x) { rutas.push([A, { x: x, y: A.y }, { x: x, y: B.y }, B]); });
    if (Math.hypot(B.x - A.x, B.y - A.y) < 40) R = [A, B];   // ya casi en su lugar (el botón hundido del trampolín): directo
    else rutas.some(function (r) { if (libreR(r)) { R = r; return true; } });
    if (!R) R = [A, { x: A.x, y: Math.min(A.y, B.y, arr) - 12 }, { x: B.x, y: Math.min(A.y, B.y, arr) - 12 }, B];
    var dd = [0]; for (var i0 = 1; i0 < R.length; i0++) dd.push(dd[i0 - 1] + Math.hypot(R[i0].x - R[i0 - 1].x, R[i0].y - R[i0 - 1].y));
    var tot = dd[dd.length - 1] || 1;
    var en = function (m) { var i = 1; while (i < R.length - 1 && dd[i] < m) i++; var t = dd[i] > dd[i - 1] ? Math.max(0, Math.min(1, (m - dd[i - 1]) / (dd[i] - dd[i - 1]))) : 1; return { x: L(R[i - 1].x, R[i].x, t), y: L(R[i - 1].y, R[i].y, t) }; };
    var n = Math.max(2, Math.round(tot / (tipo === "pasitos" ? 26 : tipo === "brincos" ? 90 : 120)));
    var anda = { brincos: [14, 1], arco: [aire, 0], pasitos: [6, 1], piso: [3, 1] }[tipo];   // [alto del brinco, ¿varios?]
    return { ms: 380 + tot * (tipo === "piso" ? 2.6 : tipo === "libre" ? 1.1 : 1.7), f: function (v) {
      v = Math.max(0, Math.min(1, v));
      var e = tipo === "desgano" ? (v < .4 ? sm(v / .4) * .45 : v < .6 ? .45 : .45 + sm((v - .6) / .4) * .55) : sm(v);   // de mala gana: se detiene a medio camino
      var q = en(e * tot), y = q.y, x = q.x;
      var lej = sm(Math.min(e * tot, (1 - e) * tot + 30) / 30);   // el brinco crece al alejarse de la roca (no la toca al arrancar)
      if (anda) y -= anda[0] * lej * Math.abs(sin(PI * (anda[1] ? n : 1) * e));
      if (tipo === "bordes") y += 1.6 * sin(e * tot / 5) * (1 - e);   // traqueteo
      if (tipo === "libre") x += 4 * sin(4 * PI * e) * (1 - e);       // flota
      if (tipo === "desgano") x += 3 * sin(10 * PI * v) * (v > .4 && v < .6 ? 1 : 0);   // niega
      return { x: x, y: y };
    } };
  }
  function rocaSiestaPoseLibre(esc, u, g, T) {
    u = Math.max(0, Math.min(1, +u || 0));
    var tot = rocaSiestaDura(esc, g, T), S = esc.__g.S, n = esc.n || 0, i;
    if (u >= 1 || !S.length) { var o = []; for (i = 0; i < n; i++) o.push(null); return { x: g.hx, y: g.hy, rot: 0, s: 1, sx: 1, sy: 1, luz: 0, p: null, z: 0, tiembla: 0, o: o }; }
    var m = u * tot; for (i = 0; i < S.length - 1 && m > S[i].ms; i++) m -= S[i].ms;
    return S[i].f(Math.max(0, Math.min(1, S[i].ms ? m / S[i].ms : 1)));
  }
  /* La escena en tramos: cada tramo dura ms (al final se estiran o se aprietan todos para que la escena dure esc.ms) y su
     f(v) da la pose. est: dónde está cada objeto al empezar el tramo («casa»: en su lugar; «lleva»: encima de la roca;
     «fijo»: donde lo dejó). */
  function rocaSiestaGuion(esc, g, T) {
    var PI = Math.PI, sin = Math.sin, cos = Math.cos, C = T.caminos || {}, OB = T.objeto || {}, lp = OB.llevar_px || 6, LZ = OB.luz || .35;
    var sg = esc.espejo ? -1 : 1, rr = g.R * g.c, H = { x: g.hx, y: g.hy }, n = esc.n || 0, cam = esc.camino || "libre", W = g.r - g.l, Hh = g.b - g.t;
    var Ob = []; for (var q0 = 0; q0 < n; q0++) Ob.push((g.o && g.o[q0]) || { x: g.l + W * (q0 + 1) / (n + 1), y: g.t + Hh * .3, w: 40, h: 40 });   // sin objeto real: uno de mentira (no se dibuja)
    var L = function (a, b, t) { return a + (b - a) * t; }, sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    var cl = function (p) { return { x: Math.max(g.l, Math.min(g.r, p.x)), y: Math.max(g.t, Math.min(g.b, p.y)) }; };
    var hol = function (p, k) { var d = rr * k; return { x: Math.max(g.l + d, Math.min(g.r - d, p.x)), y: Math.max(g.t + d, Math.min(g.b - d, p.y)) }; };   // con aire para que, estirada o aplastada, siga entera en la pantalla
    var P = function (px, py) { return { x: esc.espejo ? g.r - px * W : g.l + px * W, y: g.t + py * Hh }; };   // un punto de la pantalla (con espejo)
    var junto = function (i) { var o = Ob[i], ld = o.x > g.hx ? -1 : 1; return cl({ x: o.x + ld * (o.w / 2 + rr + 4), y: o.y }); };   // al lado del objeto, del lado del centro
    var arriba = function (i) { var o = Ob[i]; return cl({ x: o.x, y: o.y - o.h / 2 - rr }); };
    var abajo = function (i) { var o = Ob[i], y = o.y + o.h / 2 + rr + 2; return y <= g.b ? { x: Math.max(g.l, Math.min(g.r, o.x)), y: y } : junto(i); };   // debajo si cabe; si no, al lado
    var pisoObj = function (i) { return g.b + rr - Ob[i].h / 2; };   // un objeto «en el piso»: a la altura del pie de la roca
    var est = Ob.map(function () { return { m: "casa", luz: 0 }; }), S = [], cur = { x: H.x, y: H.y }, pri = true, sAct = 1;
    /* via: un objeto va de fr a to sin pasar por la roca (en q): sube un poquito, se desliza y baja; si al deslizarse
       tocaría la roca, se desliza por encima de ella. */
    var via = function (fr, to, e, q, i, hop, otros) {
      if (Math.hypot(to.x - fr.x, to.y - fr.y) < 1) return { x: to.x, y: to.y };
      var h2 = Ob[i].h / 2, w2 = Ob[i].w / 2, rx = rr * 1.12 + 3, hp = hop == null ? 12 : hop, Y = null;
      var obs = [{ x: q.x, y: q.y, w: 2 * rx, h: 2 * rx }].concat(otros || []), alto = Math.min(fr.y, to.y);
      obs.forEach(function (o) { alto = Math.min(alto, o.y - o.h / 2 - h2); });
      var toca = function (x0, y0, x1, y1) { return obs.some(function (o) { return Math.max(x0, x1) + w2 > o.x - o.w / 2 + 1 && Math.min(x0, x1) - w2 < o.x + o.w / 2 - 1 && Math.max(y0, y1) + h2 > o.y - o.h / 2 + 1 && Math.min(y0, y1) - h2 < o.y + o.h / 2 - 1; }); };
      [Math.min(fr.y, to.y) - hp, Math.max(fr.y, to.y) + hp, q.y - rx - h2 - lp, q.y + rx + h2 + lp, alto - hp].some(function (y) {   // por arriba, por abajo, por encima o por debajo de la roca, o por encima de todo
        if (!toca(fr.x, fr.y, fr.x, y) && !toca(fr.x, y, to.x, y) && !toca(to.x, y, to.x, to.y)) { Y = y; return true; }
      });
      if (Y == null) Y = Math.min(fr.y, to.y) - hp;
      var a = Math.abs(fr.y - Y), b = Math.abs(to.x - fr.x), c = Math.abs(to.y - Y), m = sm(e) * (a + b + c);
      if (m <= a) return { x: fr.x, y: L(fr.y, Y, a ? m / a : 1) };
      if (m <= a + b) return { x: L(fr.x, to.x, b ? (m - a) / b : 1), y: Y };
      return { x: to.x, y: L(Y, to.y, c ? (m - a - b) / c : 1) };
    };
    var copia = function () { return est.map(function (e) { return { m: e.m, x: e.x, y: e.y, dx: e.dx || 0, dy: e.dy || 0, luz: e.luz || 0 }; }); };
    var llevaPt = function (e, i, p) { return { x: p.x + (e.dx || 0), y: p.y - g.R * p.s * p.sy - Ob[i].h / 2 - lp + (e.dy || 0) }; };
    var objDe = function (e, i, p) {
      if (e.m === "casa") return e.luz > .005 ? { x: Ob[i].x, y: Ob[i].y, ag: 0, luz: e.luz } : null;
      var q = e.m === "lleva" ? llevaPt(e, i, p) : { x: e.x, y: e.y }; return { x: q.x, y: q.y, ag: 1, luz: e.luz || 0 };
    };
    var pose = function (x, y, o) { o = o || {}; return { x: x, y: y, rot: o.rot || 0, s: o.s == null ? g.c : o.s, sx: o.sx || 1, sy: o.sy || 1, luz: o.luz || 0, p: o.p || null, z: o.z || 0, tiembla: o.tiembla || 0, o: [] }; };
    var tramo = function (ms, fr, fo) { var E0 = copia(); S.push({ ms: Math.max(60, ms), f: function (v) { var p = fr(v); p.o = E0.map(function (e, i) { return objDe(e, i, p); }); if (fo) fo(v, p); return p; } }); };
    /* ir: la roca va de donde está a B con la forma de moverse de su invitado. Siempre en el mismo plano (T.plano, Juan,
       4-dic-2026: «que se quede en 2 dimensiones»): nunca cambia de tamaño andando; sale: se encoge en su lugar antes;
       llega: crece en su lugar al llegar. */
    var PL = T.plano || {}, plano = (PL.excepciones || []).indexOf(esc.invitado + "/" + esc.escena) < 0;
    var ir = function (B, op) {
      op = op || {}; if (pri && plano) encoge(PL.encoge_ms || 360);
      var A = cur, k = rocaSiestaCamino(op.camino || cam, A, B, g, T, sg, op.por), sale = pri, llega = !!op.llega; pri = false; sAct = g.c; cur = { x: B.x, y: B.y };
      tramo(k.ms * (op.lento || 1), function (v) {
        var p = k.f(v), e0 = sm((v - .85) / .15); p.x = L(p.x, B.x, e0); p.y = L(p.y, B.y, e0);   // llega justo a B
        if (!plano) { var lejos = sm(Math.hypot(p.x - H.x, p.y - H.y) / (g.R * 1.2)); if (sale) p.s = L(1, g.c, Math.max(sm(v / .35), lejos)); if (llega) p.s = L(g.c, 1, Math.min(sm((v - .65) / .35), 1 - lejos)); }
        if (llega && v > .65) { var e = sm((v - .65) / .35); p.rot *= 1 - e; p.sx = L(p.sx, 1, e); p.sy = L(p.sy, 1, e); }
        return p;
      });
      if (llega && plano) crece(PL.crece_ms || 420);
    };
    var crece = function (ms) { var A = cur, w = PL.pop || .06; sAct = 1; tramo(ms, function (v) { var b = sin(PI * v); return pose(A.x, A.y, { s: L(g.c, 1, sm(v)), sx: 1 - w * .6 * b, sy: 1 + w * b }); }); };   // crece en su lugar, con un saltito
    var quieta = function (ms, fx, fo) { var A = cur, s0 = sAct; tramo(ms, function (v) { var o = fx ? fx(v) || {} : {}; if (o.s == null) o.s = s0; return pose(A.x + (o.dx || 0), A.y + (o.dy || 0), o); }, fo); };
    var donde = function (e0, i) { return e0.m === "lleva" ? llevaPt(e0, i, pose(cur.x, cur.y)) : e0.m === "fijo" ? { x: e0.x, y: e0.y } : { x: Ob[i].x, y: Ob[i].y }; };
    var encoge = function (ms) { var A = cur; pri = false; sAct = g.c; tramo(ms, function (v) { return pose(A.x, A.y, { s: L(1, g.c, sm(v)), sy: 1 + .06 * sin(PI * v) }); }); };   // se hace chica en su lugar
    var agarra = function (i, op) {   // el objeto va de donde está a encima de la roca
      op = op || {}; var from = donde(copia()[i], i), q = cur;
      quieta(420, function (v) { var w = sin(PI * v); return { sx: 1 + .06 * w, sy: 1 - .07 * w }; }, function (v, p) { var to = llevaPt({ dx: op.dx || 0, dy: op.dy || 0 }, i, p), b = via(from, to, v, q, i, 10); p.o[i] = { x: b.x, y: b.y, ag: 1, luz: 0 }; });
      est[i] = { m: "lleva", dx: op.dx || 0, dy: op.dy || 0, luz: 0 };
    };
    var deja = function (i, Q, ms) {   // de encima de la roca (o de donde esté) a Q, y se queda ahí agarrado
      var e0 = copia()[i], fr = donde(e0, i), q = cur, E1 = copia(), ot = [];
      E1.forEach(function (x, j) { if (j !== i && x.m === "fijo") ot.push({ x: x.x, y: x.y, w: Ob[j].w, h: Ob[j].h }); });
      quieta(ms || 420, null, function (v, p) { var b = via(fr, Q, v, q, i, 6, ot); p.o[i] = { x: b.x, y: b.y, ag: 1, luz: e0.luz || 0 }; });
      est[i] = { m: "fijo", x: Q.x, y: Q.y, luz: e0.luz || 0 };
    };
    var aCasa = function (L2, ms, hop) {   // los objetos de la lista vuelven a su lugar, uno tras otro (el de más arriba primero), levitando
      var E0 = copia(), q = cur, n2 = L2.length, fr = L2.map(function (i) { return donde(E0[i], i); });
      var du = L2.map(function (i, k) { return 320 + 1.6 * (Math.abs(fr[k].x - Ob[i].x) + Math.abs(fr[k].y - Ob[i].y) + 28); }), tt = 0, ac = [0];   // a su ritmo: más lejos, más tiempo
      du.forEach(function (x) { tt += x; ac.push(tt); });
      quieta(Math.max(ms || 0, tt), null, function (v, p) { L2.forEach(function (i, k) { var e = Math.max(0, Math.min(1, (v * tt - ac[k]) / du[k])), b = via(fr[k], Ob[i], e, q, i, hop || 14, L2.map(function (j, m) { return m === k ? null : m < k ? Ob[j] : { x: fr[m].x, y: fr[m].y, w: Ob[j].w, h: Ob[j].h }; }).filter(Boolean)); p.o[i] = { x: b.x, y: b.y, ag: 1, luz: (E0[i].luz || 0) * (1 - e) }; }); });
      L2.forEach(function (i) { est[i] = { m: "casa", luz: 0 }; });
    };
    /* en L: al piso, primero de lado y luego abajo (nunca pasa por encima de lo que dejó en el piso); del piso, primero
       arriba hasta despejar lo que hay en el piso y luego de lado. */
    var alPiso = function (Q) { return ir(Q, { por: [{ x: Q.x, y: cur.y }] }); };
    var delPiso = function (Q) { var yc = Math.min(Q.y, g.b - 50 - 4); return ir(Q, { por: [{ x: cur.x, y: yc }, { x: Q.x, y: yc }] }); };
    var libre = function () {   // un lugar para esperar lejos de las casas de los objetos (mientras vuelven)
      var M = [P(.5, .1), P(.5, .9), P(.12, .5), P(.88, .5), P(.5, .5)], mejor = M[0], md = -1;
      M.forEach(function (q) { var d = 1e9; Ob.forEach(function (o) { d = Math.min(d, Math.hypot(o.x - q.x, o.y - q.y) - Math.max(o.w, o.h) / 2); }); if (d > md) { md = d; mejor = q; } });
      return cl(mejor);
    };
    var juntoA = function (Q, i) { var ld = Q.x > cur.x ? -1 : 1; return cl({ x: Q.x + ld * (Ob[i].w / 2 + rr + 5), y: Q.y }); };   // al lado de un punto, del lado de la roca
    var luz = function (i, x) { est[i].luz = x; };
    var esq = function (k) { return { bl: P(0, 1), br: P(1, 1), tl: P(0, 0), tr: P(1, 0) }[k]; };
    var rincon = function (i) {   // dejar algo en el rincón de abajo: el objeto pegado a la orilla y la roca a su lado, del lado de adentro
      var w = Ob[i].w, x = esc.espejo ? g.r + rr - w / 2 - 2 : g.l - rr + w / 2 + 2;
      return { o: { x: x, y: pisoObj(i) }, roca: { x: x + sg * (w / 2 + rr + 6), y: g.b } };
    };
    var e = esc.escena;
    /* ── brinco: solo a brincos ── */
    if (e === "trampolin") {
      var A1 = arriba(0); ir(A1);
      est[0] = { m: "fijo", x: Ob[0].x, y: Ob[0].y, luz: 0 };
      quieta(1700, function (v) { var k = Math.min(2, Math.floor(v * 3)), t = v * 3 - k, alto = (k === 0 ? 0 : k === 1 ? 1 : .55) * rr * 2.2, w = k === 0 ? sin(PI * t) : t < .15 ? sin(PI * t / .15) : 0;
        return { dy: k === 0 ? 0 : -alto * sin(PI * t), sx: 1 + .22 * w, sy: 1 - .26 * w, rot: k === 1 ? sg * 360 * sm(t) : 0 }; },
        function (v, p) { var k = Math.min(2, Math.floor(v * 3)), t = v * 3 - k, w = k === 0 ? sin(PI * t) : t < .15 ? sin(PI * t / .15) : 0; p.o[0] = { x: Ob[0].x, y: Ob[0].y + 8 * w, ag: 1, luz: LZ * w }; });
      aCasa([0], 300); ir(H, { llega: true });
    } else if (e === "pelota") {
      encoge(500); var o0 = Ob[0], fu = o0.x >= g.hx ? 1 : -1, fx = Math.max(g.l - rr + o0.w / 2 + 64, Math.min(g.r + rr - o0.w / 2 - 64, o0.x + fu * W * .2)), fy = pisoObj(0);
      quieta(1000, function (v) { return { rot: fu * 10 * sin(PI * v) }; }, function (v, p) { var e2 = v * v; p.o[0] = { x: L(o0.x, fx, 1 - (1 - v) * (1 - v)), y: L(o0.y, fy, e2), ag: 1, luz: 0 }; });
      est[0] = { m: "fijo", x: fx, y: fy, luz: 0 };
      ir(cl({ x: fx - fu * (rr + o0.w / 2 + 3), y: g.b }));
      var B1 = cl({ x: fx - fu * (rr + o0.w / 2 + 3) + fu * 60, y: g.b });
      tramo(900, function (v) { var a = { x: L(fx - fu * (rr + o0.w / 2 + 3), B1.x, sm(v)), y: g.b }; return pose(a.x, a.y - rr * .5 * Math.abs(sin(2 * PI * v)), { rot: fu * 8 * sin(2 * PI * v) }); },
        function (v, p) { p.o[0] = { x: L(fx, fx + fu * 60, sm(v)), y: fy, ag: 1, luz: 0 }; });
      cur = B1; est[0] = { m: "fijo", x: fx + fu * 60, y: fy, luz: 0 };
      quieta(260); aCasa([0], 900); ir(H, { llega: true });
    } else if (e === "curiosa") {
      var J1 = junto(0), ld = Ob[0].x > J1.x ? 1 : -1; ir(J1);
      quieta(2200, function (v) { var env = sin(PI * v); return { rot: ld * 22 * env, dx: ld * 2 * env, s: g.c * (v > .55 && v < .8 ? .7 : 1) }; },
        function (v, p) { var env = v > .3 && v < .62 ? sin(PI * (v - .3) / .32) : 0; if (env > .01) p.o[0] = { x: Ob[0].x + 3 * sin(v * 90) * env, y: Ob[0].y, ag: 1, luz: 0 }; });
      ir(H, { llega: true });
    } else if (e === "aplasta") {
      ir(arriba(0)); est[0] = { m: "fijo", x: Ob[0].x, y: Ob[0].y, luz: 0 };
      quieta(2200, function (v) { var w = v < .15 ? sin(PI * v / .15) : 0; return { sx: 1 + .2 * w, sy: 1 - .24 * w, rot: v > .3 ? 7 * sin(4 * PI * v) * sin(PI * (v - .3) / .7) : 0, luz: .4 * sin(PI * v) }; },
        function (v, p) { var e2 = v < .12 ? sm(v / .12) : v > .88 ? 1 - sm((v - .88) / .12) : 1; p.o[0] = { x: Ob[0].x, y: Ob[0].y + 9 * e2, ag: 1, luz: 0 }; });
      aCasa([0], 260); ir(H, { llega: true });
    /* ── chatarra: por los bordes, en líneas ── */
    } else if (e === "caja") {
      var J2 = junto(0); ir(J2); agarra(0);
      var R1 = rincon(0); alPiso(R1.roca); deja(0, R1.o);
      quieta(900, function (v) { return { rot: sg * 16 * sin(PI * v), dx: sg * 6 * sin(PI * v) }; });
      agarra(0); delPiso(J2); aCasa([0]); ir(H, { llega: true });
    } else if (e === "apila") {
      ir(junto(0)); agarra(0); var R2 = rincon(0); alPiso(R2.roca); deja(0, R2.o);
      delPiso(junto(1)); agarra(1); alPiso(R2.roca);
      deja(1, { x: R2.o.x, y: R2.o.y - Ob[0].h / 2 - Ob[1].h / 2 - 3 });
      quieta(1000, function (v) { return { sy: 1 + .06 * sin(2 * PI * v), luz: .3 * sin(PI * v) }; });
      aCasa([1, 0], 900); ir(H, { llega: true });
    } else if (e === "barre") {
      ir(esq("bl")); ir(esq("br"), { lento: 1.6 }); ir(H, { llega: true });
    } else if (e === "mira_el_cielo") {
      ir(esq("br")); quieta(1800, function (v) { var w = sin(PI * v); return { rot: -sg * 16 * w, luz: .45 * w, sy: 1 + .05 * w }; }); ir(esq("bl")); ir(H, { llega: true });
    /* ── esquive: libre, en curvas ── */
    } else if (e === "escanea") {
      for (var k3 = 0; k3 < n; k3++) { (function (i) {
        ir(cl({ x: Ob[i].x, y: Ob[i].y + (Ob[i].y < g.hy ? 1 : -1) * (Ob[i].h / 2 + rr + 8) }));
        quieta(700, function (v) { return { rot: 12 * sin(2 * PI * v), luz: .3 * sin(PI * v) }; }, function (v, p) { p.o[i] = { x: Ob[i].x, y: Ob[i].y, ag: 0, luz: LZ * sin(PI * v) }; });
      })(k3); }
      ir(H, { llega: true });
    } else if (e === "persigue") {
      var C3 = P(.5, .45), a3 = Math.atan2(Ob[0].y - C3.y, Ob[0].x - C3.x) + PI, o3 = Ob[0], ad = .17, q3;   // empieza del otro lado del óvalo
      var Lj = function (t) { var a = a3 + sg * 2 * PI * t; return cl({ x: C3.x + W * .38 * cos(a), y: C3.y + Hh * .3 * sin(a) }); };
      ir(Lj(0)); q3 = cur; var Z0 = Lj(ad);
      quieta(700, function (v) { return { rot: sg * 12 * sin(PI * v) }; }, function (v, p) { var b = via({ x: o3.x, y: o3.y }, Z0, v, q3, 0, 16); p.o[0] = { x: b.x, y: b.y, ag: 1, luz: 0 }; });   // el satélite se escapa
      tramo(3000, function (v) { var a = Lj(.72 * v); return pose(a.x, a.y, { rot: sg * 10 * sin(6 * PI * v) }); },
        function (v, p) { var b = Lj(.72 * v + ad); p.o[0] = { x: b.x, y: b.y, ag: 1, luz: 0 }; });
      cur = Lj(.72); var Z3 = Lj(.72 + ad); est[0] = { m: "fijo", x: Z3.x, y: Z3.y, luz: LZ };
      ir(juntoA(Z3, 0), { camino: "recto" }); agarra(0); ir(junto(0)); aCasa([0]); ir(H, { llega: true });   // lo alcanza, lo lleva junto a su lugar y lo deja
    } else if (e === "baila") {
      var J4 = junto(0); ir(J4); agarra(0);
      var o4 = Ob[0], K4 = rr + o4.h / 2 + lp, ro = rr * 1.15 + Math.hypot(o4.w, o4.h) / 2 + 6, mg = ro + Math.max(o4.w, o4.h) / 2 - rr - 6;
      var Cc = cl(P(.5, .45)), r0 = Math.hypot(J4.x - Cc.x, J4.y - Cc.y), a0 = Math.atan2(J4.y - Cc.y, J4.x - Cc.x);
      var den = function (q) { return { x: Math.max(g.l + mg, Math.min(g.r - mg, q.x)), y: Math.max(g.t + mg, Math.min(g.b - mg, q.y)) }; };
      var pB = function (v) { var r = L(r0, Math.max(24, r0 * .3), sin(PI * v)), a = a0 + sg * 2 * PI * sm(v), q = den({ x: Cc.x + r * cos(a), y: Cc.y + r * sin(a) }), w = sm(v / .12) * (1 - sm((v - .88) / .12)); return { x: L(J4.x, q.x, w), y: L(J4.y, q.y, w) }; };
      tramo(3000, function (v) { var a = pB(v); return pose(a.x, a.y, { rot: sg * 360 * sm(v), luz: .3 * sin(PI * v) }); },
        function (v, p) { var rad = v < .12 ? L(K4, ro, sm(v / .12)) : v > .88 ? L(ro, K4, sm((v - .88) / .12)) : ro, ph = -PI / 2 + sg * 2 * PI * sm((v - .12) / .76);
          p.o[0] = { x: p.x + rad * cos(ph), y: p.y + rad * sin(ph), ag: 1, luz: LZ * .5 * sin(PI * v) }; });
      aCasa([0], 700); ir(H, { llega: true });
    } else if (e === "frena") {
      var o5 = Ob[0], dx5 = o5.x - H.x, dy5 = o5.y - H.y, d5 = Math.hypot(dx5, dy5) || 1, F = cl({ x: o5.x + dx5 / d5 * (rr * 2.5 + o5.w), y: o5.y + dy5 / d5 * (rr * 2.5 + o5.h) });
      var M5 = cl({ x: o5.x - dy5 / d5 * sg * (rr + Math.max(o5.w, o5.h) / 2 + 12), y: o5.y + dx5 / d5 * sg * (rr + Math.max(o5.w, o5.h) / 2 + 12) });
      F = hol(F, .22); ir(M5, { lento: .5 }); ir(F, { lento: .5 }); quieta(650, function (v) { var w = sin(PI * v); return { sx: 1 + .18 * w, sy: 1 - .16 * w, rot: (dx5 > 0 ? 1 : -1) * 14 * w }; }); ir(H, { llega: true });
    /* ── gigante: por el piso, pesado; sube flotando ── */
    } else if (e === "con_cuidado") {
      ir(junto(0)); agarra(0);
      quieta(1800, function (v) { return { rot: 6 * sin(2 * PI * v), dy: -10 * sin(PI * v) }; }, function (v, p) { var lv = llevaPt({}, 0, p); p.o[0] = { x: lv.x + 6 * sin(2 * PI * v), y: lv.y - 34 * sin(PI * v), ag: 1, luz: LZ * .6 * sin(PI * v) }; });
      aCasa([0], 700); ir(H, { llega: true });
    } else if (e === "atrapa") {
      var o6 = Ob[0], X6 = cl({ x: o6.x, y: g.b }); ir(X6);
      var lv6 = { x: X6.x, y: X6.y - g.R * g.c - o6.h / 2 - lp };
      quieta(900, function (v) { var w = v > .8 ? sin(PI * (v - .8) / .2) : 0; return { sx: 1 + .2 * w, sy: 1 - .24 * w }; }, function (v, p) { var e2 = v < .2 ? 0 : Math.pow((v - .2) / .8, 2); p.o[0] = { x: L(o6.x, lv6.x, e2), y: L(o6.y, lv6.y, e2), ag: 1, luz: 0 }; });
      est[0] = { m: "lleva", luz: 0 };
      ir(abajo(0)); aCasa([0], 700); ir(H, { llega: true });
    } else if (e === "se_sienta") {
      var E10 = hol(esq("bl"), .36); ir({ x: E10.x, y: E10.y - rr * .34 }); quieta(2000, function (v) { var w = v < .12 ? sin(PI * v / .12) : 0, sit = v > .08 && v < .85 ? 1 : 0; var sy = 1 - .26 * sit - .08 * w; return { sx: 1 + .22 * sit + .1 * w, sy: sy, dy: rr * (1 - sy), tiembla: v > .08 && v < .2 ? 1 : 0, z: v > .3 && v < .8 ? sin(PI * (v - .3) / .5) : 0 }; });
      ir(H, { llega: true });
    } else if (e === "sube") {
      var X7 = P(.7, 1); ir(X7); var T7 = { x: X7.x, y: g.t }; ir(T7, { camino: "flota" });
      quieta(1100, function (v) { return { rot: 10 * sin(2 * PI * v), luz: .3 * sin(PI * v) }; }); ir(H, { llega: true, camino: "flota" });
    /* ── noel: arcos altos por arriba ── */
    } else if (e === "regalo") {
      var o8 = Ob[0], A8 = cl({ x: o8.x, y: Math.min(o8.y - o8.h / 2 - rr - 70, g.hy) }); ir(A8);
      quieta(1300, function (v) { return { dy: -6 * sin(2 * PI * v), rot: 6 * sin(2 * PI * v), luz: .3 * sin(PI * v), p: { x: o8.x, y: L(A8.y + rr, o8.y - o8.h / 2, Math.min(1, v / .7) * Math.min(1, v / .7)), a: v < .75 ? 1 : 0 } }; },
        function (v, p) { if (v > .7) p.o[0] = { x: o8.x, y: o8.y, ag: 0, luz: LZ * 1.4 * sin(PI * (v - .7) / .3) }; });
      ir(H, { llega: true });
    } else if (e === "fila") {   // los junta encima, cruza en arco y lo siguen en fila; al llegar se vuelven a juntar y regresan
      var A9 = Hh * .12, S9 = P(0, .3), E9 = P(1, .3), lag = .2, alto9 = 30, dys = [], acu = 0;
      var Q9 = function (t) { t = Math.max(0, Math.min(1, t)); return { x: L(S9.x, E9.x, t), y: S9.y - A9 * (1 - cos(2 * PI * t)) / 2 }; };
      for (var k9 = 0; k9 < n; k9++) { dys.push(-(alto9 + acu)); acu += Ob[k9].h + 3; ir(junto(k9)); agarra(k9, { dy: dys[k9] }); }
      ir(S9); var dN = lag * n;   // sale primero el de arriba y llega al último: nunca se cruzan encimados
      tramo(4200, function (v) { var a = Q9(v * (1 + dN)); return pose(a.x, a.y, { rot: sg * 8 * sin(2 * PI * Math.min(1, v * (1 + dN))), luz: .25 * sin(PI * v) }); },
        function (v, p) { for (var i = 0; i < n; i++) {
          var r = n - i, s0 = lag * r, f0 = 1 + lag * (n - r + 1), z = Q9((v * (1 + dN) - s0) / (f0 - s0)), c0 = llevaPt({ dy: dys[i] }, i, p);
          p.o[i] = { x: z.x + (c0.x - p.x), y: z.y + (c0.y - p.y), ag: 1, luz: LZ * .4 };
        } });
      cur = E9; ir(libre()); aCasa(Ob.map(function (x, i) { return n - 1 - i; }), 1200); ir(H, { llega: true });
    /* ── duende: pasitos rápidos por los bordes ── */
    } else if (e === "ordena") {
      var xs = g.r + rr - 4, slots = [], mx = 0;   // en fila por abajo, en la orilla lejos de donde están
      Ob.forEach(function (o) { mx += o.x / n; }); var lado = mx < (g.l + g.r) / 2 ? 1 : -1;
      for (var k4 = 0; k4 < n; k4++) { var wq = Ob[k4].w; xs -= wq / 2; slots.push({ x: lado > 0 ? xs : g.l + g.r - xs, y: pisoObj(k4) }); xs -= wq / 2 + 10; }
      slots.forEach(function (S1, i) { if (i) delPiso(junto(i)); else ir(junto(i)); agarra(i); alPiso(cl({ x: S1.x - lado * (rr + Ob[i].w / 2 + 6), y: g.b })); deja(i, S1, 300); });
      quieta(700, function (v) { return { sy: 1 + .08 * sin(4 * PI * v), luz: .3 * sin(PI * v) }; });
      delPiso(cl(P(.5, .55))); aCasa(slots.map(function (x, i) { return i; }), 1200, 12 + Math.max.apply(null, Ob.map(function (o) { return o.h; }))); ir(H, { llega: true });
    } else if (e === "envuelve") {
      var o10 = Ob[0], J10 = junto(0), rad = Math.max(o10.w, o10.h) / 2 + rr + 6, a10 = Math.atan2(J10.y - o10.y, J10.x - o10.x); ir(J10);
      var pE = function (v) { var a = a10 + sg * 4 * PI * v; return cl({ x: o10.x + rad * cos(a), y: o10.y + rad * sin(a) }); };
      tramo(2600, function (v) { var a = pE(v); return pose(a.x, a.y - rr * .2 * Math.abs(sin(10 * PI * v)), { rot: sg * 10 * sin(10 * PI * v) }); }, function (v, p) { p.o[0] = { x: o10.x, y: o10.y, ag: 0, luz: LZ * 1.3 * sm(v) * (v > .9 ? 1 - (v - .9) / .1 * .6 : 1) }; });
      cur = pE(1); ir(H, { llega: true });
    /* ── gruñón: de mala gana, se detiene a negar ── */
    } else if (e === "roba") {
      ir(junto(0)); agarra(0); ir(junto(1)); agarra(1, { dy: -(Ob[0].h + 3) });
      ir(esq("br"));
      quieta(1700, function (v) { var ni = v < .55 ? sin(6 * PI * v / .55) : 0, bl = v > .6 ? sin(PI * (v - .6) / .4) : 0; return { rot: 10 * ni, luz: .55 * bl, dy: -rr * .4 * (v > .8 ? sin(PI * (v - .8) / .2) : 0) }; });
      aCasa([1, 0], 1100); ir(H, { llega: true });
    } else if (e === "empuja") {
      var J11 = junto(0), o11 = Ob[0], dir = o11.x >= J11.x ? 1 : -1, lim = function (x) { return Math.max(g.l - rr + o11.w / 2, Math.min(g.r + rr - o11.w / 2, x)); }, X11 = lim(o11.x + dir * 54);
      ir(J11); est[0] = { m: "fijo", x: o11.x, y: o11.y, luz: 0 };
      var K11 = cl({ x: J11.x + (X11 - o11.x), y: J11.y });
      tramo(1000, function (v) { var e2 = sm(v); return pose(L(J11.x, K11.x, e2), J11.y, { rot: dir * 10 * sin(PI * v) }); }, function (v, p) { p.o[0] = { x: L(o11.x, X11, sm(v)), y: o11.y, ag: 1, luz: 0 }; });
      cur = K11; est[0] = { m: "fijo", x: X11, y: o11.y, luz: 0 };
      quieta(1100, function (v) { return { rot: 9 * sin(6 * PI * v) * sin(PI * v) }; });
      ir(J11, { camino: "recto" });
      var hb = Math.min(rr * .4, cur.y - g.t);
      quieta(800, function (v) { return { dy: -hb * sin(PI * Math.min(1, v * 1.6)), luz: .5 * sin(PI * v) }; }, function (v, p) { var b = via({ x: X11, y: o11.y }, o11, sm(v), cur, 0, 18); p.o[0] = { x: b.x, y: b.y, ag: 1, luz: 0 }; });
      est[0] = { m: "casa", luz: 0 }; ir(H, { llega: true });
    } else { ir(P(.5, .2)); ir(H, { llega: true }); }
    var tot = 0; S.forEach(function (s) { tot += s.ms; });
    var k = Math.max(.75, Math.min(1.3, (esc.ms || tot) / (tot || 1))); S.forEach(function (s) { s.ms *= k; });   // dura más o menos lo que dice roca.json (sin correr de más)
    return S;
  }
  /* El Giro (Juan, 11-dic-2026: «los movimientos que tenemos para el sleep mode… aquí debería ser lo mismo… aleatoriamente,
     cada vez que se gire el teléfono o la pantalla de cualquier dispositivo»). Decisión 034 (docs/decisiones/034-giro-del-menu.md)
     rocaGiroCamino(antes, T, azar, vuelta) → el movimiento de la siesta con el que la roca se lleva el menú en este giro: uno
     de T.caminos (ROCA.siesta.caminos, los mismos que dibuja rocaSiestaCamino), al azar y nunca «antes» (el del giro pasado).
     La ida y la vuelta van con el mismo (Juan, 11-dic-2026: el modo vertical lleva la cuenta): con vuelta (de horizontal a
     vertical) devuelve «antes» si es uno de la siesta; la siguiente ida sortea otro.
     Pura; la revisa .github/giro-menu.js. No inventes otro motor de viaje: agrega el movimiento a la siesta. */
  function rocaGiroCamino(antes, T, azar, vuelta) {
    var C = (T && T.caminos) || {};
    if (vuelta && antes && C[antes]) return antes;
    var L = Object.keys(C).filter(function (k) { return k !== antes; });
    if (!L.length) return antes || "libre";
    var r = +(typeof azar === "function" ? azar() : Math.random()) || 0;
    return L[Math.max(0, Math.min(L.length - 1, Math.floor(r * L.length)))];
  }
  /* Cómo va la roca de A a B según su invitado: { ms, f(v) → pose sin objetos }. Siempre dentro de g (rocaSiestaGuion). */
  function rocaSiestaCamino(tipo, A, B, g, T, sg, por) {
    var PI = Math.PI, sin = Math.sin, C = (T.caminos || {})[tipo] || {}, rr = g.R * g.c, d = Math.hypot(B.x - A.x, B.y - A.y), dirx = B.x > A.x + .5 ? 1 : B.x < A.x - .5 ? -1 : sg || 1;   // de arriba abajo, hacia donde mira la escena (el espejo, al revés)
    var L = function (a, b, t) { return a + (b - a) * t; }, sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    var cl = function (p) { return { x: Math.max(g.l, Math.min(g.r, p.x)), y: Math.max(g.t, Math.min(g.b, p.y)) }; };
    var pose = function (x, y, o) { o = o || {}; var q = cl({ x: x, y: y }); return { x: q.x, y: q.y, rot: o.rot || 0, s: g.c, sx: o.sx || 1, sy: o.sy || 1, luz: o.luz || 0, p: null, z: 0, tiembla: o.tiembla || 0, o: [] }; };
    var linea = function (pts, v) {   // a velocidad pareja por una línea de puntos
      var dd = [0], i; for (i = 1; i < pts.length; i++) dd.push(dd[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      var m = Math.max(0, Math.min(1, v)) * dd[dd.length - 1]; for (i = 1; i < pts.length - 1 && dd[i] < m; i++);
      var t = dd[i] > dd[i - 1] ? Math.min(1, (m - dd[i - 1]) / (dd[i] - dd[i - 1])) : 1;
      return { x: L(pts[i - 1].x, pts[i].x, t), y: L(pts[i - 1].y, pts[i].y, t), dx: pts[i].x - pts[i - 1].x, dy: pts[i].y - pts[i - 1].y, m: m, tot: dd[dd.length - 1] };
    };
    if (d < 1) return { ms: 200, f: function () { return pose(B.x, B.y); } };
    if (tipo === "recto") return { ms: 300 + d * 5, f: function (v) { var t = sm(v); return pose(L(A.x, B.x, t), L(A.y, B.y, t), { rot: -dirx * 6 * sin(PI * v) }); } };
    if (tipo === "brincos") {
      var n = Math.max(1, Math.round(d / (C.salto_px || 96))), alto = rr * 2 * (C.alto || .5) + Math.min(60, d / n * .35), ap = C.aplasta || .2;
      return { ms: n * 520, f: function (v) {
        var j = Math.min(n - 1, Math.floor(v * n)), t = v * n - j, b = sm((j + t) / n), w = t > .85 ? sin(PI * (t - .85) / .15) : t < .1 ? sin(PI * t / .1) * .6 : 0;
        return pose(L(A.x, B.x, b), L(A.y, B.y, b) - alto * sin(PI * t), { rot: dirx * 9 * sin(PI * t), sx: 1 + ap * w, sy: 1 - ap * 1.2 * w });
      } };
    }
    if (tipo === "bordes" || tipo === "pasitos" || tipo === "desgano") {
      var pts = por ? [A].concat(por, [B]) : rocaSiestaBorde(A, B, g), l0 = linea(pts, 1).tot, vel = C.px_s || 230, para = tipo === "desgano" ? (C.para || 2) : 0;
      var ms = l0 / vel * 1000 + 300 + para * 900;
      return { ms: ms, f: function (v) {
        var w = v, ni = 0;
        if (para) {   // avanza, se detiene a negar, sigue
          var mov = .72, tramoM = mov / (para + 1), tramoP = (1 - mov) / para, acc = 0, prog = 0, k;
          for (k = 0; k <= para; k++) {
            if (v <= acc + tramoM) { prog = (k + (v - acc) / tramoM) / (para + 1); break; }
            acc += tramoM; if (k < para && v <= acc + tramoP) { prog = (k + 1) / (para + 1); ni = sin(PI * (v - acc) / tramoP); break; } acc += tramoP; prog = (k + 1) / (para + 1);
          }
          w = prog;
        }
        var q = linea(pts, sm(w) * .15 + w * .85), lado = q.dx >= 0 ? 1 : -1;
        if (tipo === "pasitos") { var ph = q.m / (C.paso_px || 26); return pose(q.x, q.y - rr * 2 * (C.saltito || .12) * Math.abs(sin(PI * ph)), { rot: lado * (C.inclina || 10) }); }
        if (tipo === "desgano") return pose(q.x, q.y + 1.2 * sin(q.m / 7), { rot: ni * (C.niega || 9) * sin(6 * PI * v * (para + 1)) + lado * 3 });
        return pose(q.x, q.y + (C.traqueteo || 1.6) * sin(q.m / 5), { rot: lado * (C.gira || 7) * .6 + (C.traqueteo || 1.6) * sin(q.m / 3.3) });
      } };
    }
    if (tipo === "piso" || tipo === "flota") {
      var fl = g.b, pz = [], A2 = { x: A.x, y: A.y };
      if (tipo === "flota") pz.push({ k: "flota", a: A, b: B, ms: 900 + d * 2.4 });
      else {
        if (A.y < fl - 2) { pz.push({ k: "baja", a: A2, b: { x: A.x, y: fl }, ms: 500 + (fl - A.y) * 1.1 }); A2 = { x: A.x, y: fl }; }
        var dx = B.x - A2.x, np = Math.max(1, Math.round(Math.abs(dx) / (C.paso_px || 84)));
        if (Math.abs(dx) > 2) pz.push({ k: "pasos", a: A2, b: { x: B.x, y: fl }, ms: np * 620, n: np });
        if (B.y < fl - 2) pz.push({ k: "flota", a: { x: B.x, y: fl }, b: B, ms: 900 + (fl - B.y) * 2.4 });
        if (!pz.length) pz.push({ k: "flota", a: A, b: B, ms: 300 });
      }
      var tot = 0; pz.forEach(function (x) { tot += x.ms; });
      return { ms: tot, f: function (v) {
        var m = v * tot, i = 0; while (i < pz.length - 1 && m > pz[i].ms) { m -= pz[i].ms; i++; }
        var z = pz[i], t = Math.max(0, Math.min(1, m / z.ms));
        if (z.k === "baja") { var e = t * t, w0 = t > .85 ? sin(PI * (t - .85) / .15) : 0; return pose(z.a.x, L(z.a.y, z.b.y, e), { sx: 1 + .2 * w0, sy: 1 - .24 * w0, tiembla: t > .9 ? 1 : 0 }); }
        if (z.k === "pasos") {
          var j = Math.min(z.n - 1, Math.floor(t * z.n)), s = t * z.n - j, sube = Math.min(1, s / .78), ate = s < .78 ? 0 : (s - .78) / .22, w = ate ? sin(PI * ate) : 0;
          return pose(L(z.a.x, z.b.x, (j + sm(sube)) / z.n), fl - rr * 2 * (C.alto || .16) * sin(PI * sube), { sx: 1 + (C.aplasta || .22) * w, sy: 1 - (C.aplasta || .22) * 1.1 * w, rot: (z.b.x >= z.a.x ? 1 : -1) * 4 * sin(PI * sube), tiembla: ate > 0 && ate < .5 ? 1 : 0 });
        }
        var e3 = sm(t), sf = sg || 1; return pose(L(z.a.x, z.b.x, e3) + sf * rr * .25 * sin(2 * PI * t), L(z.a.y, z.b.y, e3), { rot: sf * 5 * sin(2 * PI * t), luz: .15 * sin(PI * t) });
      } };
    }
    if (tipo === "arco") {
      var top = Math.max(g.t, Math.min(A.y, B.y) - (C.alto || .42) * (g.b - g.t)), cy = 2 * top - (A.y + B.y) / 2, mx = (A.x + B.x) / 2;
      return { ms: 1000 + d * 1.5, f: function (v) {
        var t = sm(Math.min(1, v / .82)), x = (1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * mx + t * t * B.x, y = (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * cy + t * t * B.y;
        if (v <= .82) return pose(x, y, { rot: sg * (C.inclina || 9) * sin(2 * PI * t), luz: .2 * sin(PI * t) });
        var k = (v - .82) / .18, b = Math.abs(sin(2 * PI * k)) * (1 - k), w = b < .15 ? 1 - b / .15 : 0;   // dos rebotes de panza
        return pose(B.x, B.y - rr * .5 * b, { sx: 1 + .14 * w * (1 - k), sy: 1 - .16 * w * (1 - k) });
      } };
    }
    /* «libre»: una curva que se abre de lado, inclinada hacia donde va, flotando */
    var cu = (C.curva || .28) * d * sg, nx = -(B.y - A.y) / d, ny = (B.x - A.x) / d, M = { x: (A.x + B.x) / 2 + nx * cu, y: (A.y + B.y) / 2 + ny * cu };
    return { ms: 300 + d / (C.px_s || 520) * 1000, f: function (v) {
      var t = sm(v), x = (1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * M.x + t * t * B.x, y = (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * M.y + t * t * B.y;
      return pose(x, y - 4 * sin(4 * PI * v), { rot: dirx * (C.inclina || 14) * sin(PI * v) });
    } };
  }
  /* Por los bordes: de A a la orilla más cercana, por la orilla (dando la vuelta por las esquinas, del lado más corto) y
     de la orilla a B. Devuelve los puntos. */
  function rocaSiestaBorde(A, B, g) {
    var l = g.l, t = g.t, r = g.r, b = g.b, W = r - l, H = b - t, P = 2 * (W + H), i;
    var c = function (x, a, z) { return Math.max(a, Math.min(z, x)); };
    var proj = function (p) { var dl = p.x - l, dr = r - p.x, dt = p.y - t, db = b - p.y, m = Math.min(dl, dr, dt, db); if (m === dt) return { x: c(p.x, l, r), y: t }; if (m === dr) return { x: r, y: c(p.y, t, b) }; if (m === db) return { x: c(p.x, l, r), y: b }; return { x: l, y: c(p.y, t, b) }; };
    var sDe = function (q) { if (q.y === t) return q.x - l; if (q.x === r) return W + (q.y - t); if (q.y === b) return W + H + (r - q.x); return 2 * W + H + (b - q.y); };
    var pDe = function (s) { s = ((s % P) + P) % P; if (s <= W) return { x: l + s, y: t }; if (s <= W + H) return { x: r, y: t + s - W }; if (s <= 2 * W + H) return { x: r - (s - W - H), y: b }; return { x: l, y: b - (s - 2 * W - H) }; };
    var a = proj(A), z = proj(B), sa = sDe(a), sz = sDe(z), dd = (((sz - sa) % P) + P) % P, dir = dd <= P / 2 ? 1 : -1, len = dir > 0 ? dd : P - dd;
    var pts = [{ x: A.x, y: A.y }]; if (Math.hypot(A.x - a.x, A.y - a.y) > 1) pts.push(a);
    var cs = [0, W, W + H, 2 * W + H].map(function (s) { return { off: dir > 0 ? (((s - sa) % P) + P) % P : (((sa - s) % P) + P) % P, p: pDe(s) }; }).filter(function (x) { return x.off > .5 && x.off < len - .5; });
    cs.sort(function (x, y) { return x.off - y.off; }); for (i = 0; i < cs.length; i++) pts.push(cs[i].p);
    if (Math.hypot(z.x - pts[pts.length - 1].x, z.y - pts[pts.length - 1].y) > 1) pts.push(z);
    if (Math.hypot(B.x - z.x, B.y - z.y) > 1) pts.push({ x: B.x, y: B.y });
    return pts;
  }
  function rocaCambioDeTema(texto) {
    var s = " " + String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ") + " ";
    if (/cambiando de tema|cambiemos de tema|en otro tema|pasando a otro tema|hablando de otra cosa|\bpor cierto\b/.test(s)) return true;
    if (/(^|[.!?¡¿;:])\s*y sobre (?!todo\b)/.test(s)) return true;          // «… Y sobre la limpieza…» (no «y sobre todo»)
    return /(^|[.!?¡;:])\s*otra cosa\b(?![^.!?]*\?)/.test(s);              // «Otra cosa: …» (no «¿necesitas otra cosa?»)
  }
  function rocaDespedida(texto) {
    var s = " " + String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ") + " ";
    return /\b(adios|hasta luego|hasta pronto|hasta manana|hasta la proxima|nos vemos|nos hablamos|que descanses|cuidate|chao|chau|bye)\b/.test(s) ||
      /\bque (tengas|pases) (un |una )?(buen|buena|lindo|linda|bonito|bonita|excelente|feliz) (dia|tarde|noche|fin de semana)\b/.test(s);
  }
  function rocaEstilo(energia, azar, tabla) {
    var n = Math.max(0, Math.min(3, Math.round(+energia) || 0)), fila = (tabla && tabla[n]) || [["flotar", 1]], tot = 0, acc = 0, i;
    for (i = 0; i < fila.length; i++) tot += +fila[i][1] || 0;
    if (!(tot > 0)) return "flotar";
    for (i = 0; i < fila.length; i++) { acc += (+fila[i][1] || 0) / tot; if (azar < acc) return fila[i][0]; }
    return fila[fila.length - 1][0];
  }
  function rocaTema(texto) {
    var s = " " + String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ") + " ";
    s = s.replace(/\b(no hay|ningun|sin|no es|no tiene) (ningun )?(problema|pena|prisa|urgencia|cobro|costo)s?\b/g, " ").replace(/\ba proposito\b/g, " ");   // «no hay problema», «a propósito»
    var P = {
      serio: /\b(dinero|deudas?|pag(o|os|ar|ue|aste|amos|ado|ada|aron)|cobr(o|os|ar|aron|ado)|facturas?|contratos?|legal(es)?|abogad[oa]s?|demandas?|multas?|impuestos?|banco|prestamos?|problemas?|quejas?|reclam(o|os|ar|aron)|urgentes?|urgencia|emergencias?|denuncias?|policia|robo|reembolsos?|averias?)\b/g,
      salud: /\b(salud|medic(o|a|os|as|ina|inas|amentos?)|doctor(a|es)?|hospital(es)?|clinica|enferm(o|a|os|as|edad)|dolor(es)?|duele|sintomas?|fiebre|gripe|tos|vacunas?|cirugia|dentista|presion arterial|diabetes|colesterol|alergias?|resfriado|lesion|pastillas?|terapia)\b/g,
      familia: /\b(familia|familiares|mama|papa|mami|papi|hij[oa]s?|herman[oa]s?|espos[oa]s?|abuel[oa]s?|ti[oa]s?|sobrin[oa]s?|niet[oa]s?|novi[oa]|pareja|bebe)\b/g,
      fe: /\b(dios|jesus|jesucristo|cristo|cristian(o|a|os|as|ismo)|religion(es)?|religios(o|a|os|as)|iglesias?|biblia|orar|oracion|rezar|creyentes?|creencias?|espiritual(es|idad)?|ate(o|a|os|as)|fe)\b/g,
      bienestar: /\b(bienestar|medit(ar|o|acion)|respir(ar|a|acion)|descans(ar|o|a)|relaj(ar|arte|acion|ado|ada)|estres|ansiedad|calma|yoga|dormir|dormiste|insomnio|tranquil(o|a|idad)|paz interior|gratitud|animo)\b/g,
      crecimiento: /\b(crecimiento|crecer|aprend(er|iendo|izaje)|metas?|proposito|habitos?|libros?|cursos?|estudiar|estudiando|desarrollo personal|superacion|disciplina|mentor(a|ia)?)\b/g
    };
    var mejor = "general", n = 0;   // gana el que más palabras tiene; en empate, el primero de la lista (serio, salud, …)
    ["serio", "salud", "familia", "fe", "bienestar", "crecimiento"].forEach(function (k) { var c = (s.match(P[k]) || []).length; if (c > n) { n = c; mejor = k; } });
    return mejor;
  }
  function rocaEstiloPara(tema, energia, conClaudio, azar, tabla, ritmo) {
    tabla = tabla || {};
    if (ritmo && ritmo.estilo && tabla[ritmo.estilo]) return ritmo.estilo;   // Súper urgente (rocaRitmo): Carril, sola, gane lo que gane
    if (conClaudio && tabla.claudio) return tabla.claudio;
    var fila = tabla.temas && tabla.temas[tema];
    return fila ? rocaEstilo(0, azar, [fila]) : rocaEstilo(energia, azar, tabla.estilos);
  }
  function rocaChoca(tema, energia, azar, tabla) {
    var n = Math.max(0, Math.min(3, Math.round(+energia) || 0)), p = tabla && tabla.prob ? +tabla.prob[n] || 0 : 0;
    return !!tabla && (tabla.temas || []).indexOf(tema) >= 0 && azar < p;
  }
  /* En el mismo plano (ROCA.viajes.plano, Juan, 4-dic-2026: «que Alma se quede en 2 dimensiones»): de u (0-1 del viaje)
     → { m: cuánto va del camino, s: su tamaño }. Nunca cambia de tamaño moviéndose: si se achica, primero se achica quieta
     (la parte fc del viaje) y luego anda; si crece, primero anda y al final crece quieta. */
  function rocaPlanoViaje(u, sA, sB, fc) {
    var sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    u = Math.max(0, Math.min(1, +u || 0)); if (!fc || Math.abs(sB - sA) < .5) return { m: u, s: sA + (sB - sA) * sm(u) };
    if (sB < sA) return u < fc ? { m: 0, s: sA + (sB - sA) * sm(u / fc) } : { m: (u - fc) / (1 - fc), s: sB };
    return u < 1 - fc ? { m: u / (1 - fc), s: sA } : { m: 1, s: sA + (sB - sA) * sm((u - 1 + fc) / fc) };
  }
  /* Al colgar (ROCA.viajes.colgar; Juan, 5-dic-2026: «presioné el botón roca para cerrar. Primero el botón roca cambió de
     posición repentinamente, cosa que no debería pasar»). Funciones puras (las revisa .github/alma-tranquila.js):
       · rocaColgarToque(e, C): qué hace un toque a la roca del inicio. e = { llamada, chat, tocar (la página le dio algo que
         hacer, p. ej. plegar el tablero), desde_ms (desde que colgó; Infinity si no) } → "chat" (vuelve a la voz),
         "pagina" (lo de la página), "colgar" (cuelga: la roca se queda donde está), "nada" (hasta C.gracia_ms después
         de colgar: ese toque era para colgar, no abre las esferas ni otra llamada) o null (lo de siempre).
       · rocaColgarViaja(e, C): si un cambio de lugar que pide la página (SANav.escena) va con el viaje de la roca (C.estilo
         con rocaViaje y rocaTrayecto) en lugar del resorte rápido: en la llamada y hasta C.ventana_ms después de colgar;
         nunca con reducir movimiento ni arrastrándola. e = { llamada, desde_ms, rm, arrastre }. */
  function rocaColgarToque(e, C) {
    e = e || {}; C = C || {};
    if (e.llamada) return e.chat ? "chat" : e.tocar ? "pagina" : "colgar";
    return +e.desde_ms >= 0 && +e.desde_ms < (+C.gracia_ms || 0) ? "nada" : null;
  }
  function rocaColgarViaja(e, C) {
    e = e || {}; C = C || {};
    if (e.rm || e.arrastre || !C.estilo) return false;
    return !!e.llamada || (+e.desde_ms >= 0 && +e.desde_ms < (+C.ventana_ms || 0));
  }
  function rocaViaje(estilo, dist, tramos, energia, rm, VJ) {
    if (rm) return { ms: 0, cola: false, k: 1 };
    var n = Math.max(0, Math.min(3, Math.round(+energia) || 0)), en = VJ.energia || {}, p = VJ[estilo] || VJ.flotar, rap = (en.rapidez && en.rapidez[n]) || 1;
    var ms = p.ms_tramo ? p.ms_tramo * Math.max(1, tramos || 1) + (p.ms_extra || 0) :
      p.ms_paso ? (p.ms_extra || 0) + p.ms_paso * Math.max(p.pasos_min || 1, Math.min(p.pasos_max || 99, Math.round(Math.max(0, dist || 0) / (p.px_paso || 1)))) :   // Zancada, Correteo: por pasos
      (p.ms || 0) + Math.max(0, dist || 0) * (p.ms_px || 0);
    return { ms: Math.round(ms / rap), cola: !!p.cola, k: (en.alto && en.alto[n]) || 1 };
  }
  function rocaTrayecto(estilo, A, B, t, o) {
    o = o || {}; t = Math.max(0, Math.min(1, +t || 0));
    if (t >= 1) return { x: B.x, y: B.y, rot: 0, sx: 1, sy: 1 };
    var k = o.k || 1, dx = B.x - A.x, dy = B.y - A.y, v = function (key, def) { return o[key] != null ? o[key] : def; };
    var lis = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    var L = Math.hypot(dx, dy), ux = L ? dx / L : 0, uy = L ? dy / L : 0, px = -uy, py = ux, dd = Math.abs(ux) >= Math.abs(uy) ? (ux < 0 ? -1 : 1) : (uy < 0 ? -1 : 1);
    var paso = function (L0) { return Math.max(v("pasos_min", 1), Math.min(v("pasos_max", 99), Math.round(L0 / v("px_paso", 1)))); };   // el mismo número de pasos que rocaViaje
    /* Momentos clave [t, fracción del camino, px hacia donde va, px hacia arriba, giro, Δsx, Δsy], suaves entre uno y otro. */
    var kf = function (M) {
      var j = 1; while (j < M.length - 1 && t > M[j][0]) j++;
      var a = M[j - 1], b = M[j], u = lis((t - a[0]) / (b[0] - a[0])), m = function (i) { return a[i] + (b[i] - a[i]) * u; }, s = m(1) * L + m(2);
      return { x: A.x + ux * s, y: A.y + uy * s - m(3), rot: m(4), sx: 1 + m(5), sy: 1 + m(6) };
    };
    /* Los invitados del mes (T5): fu baja las amplitudes en la conversación (o.sutil = ROCA.invitados.sutil.factor); completo
       (sin o.sutil) solo en «Probar la roca». bump: un piquito suave en c, de medio ancho w. adentro: hacia el centro (o.cx, o.cy). */
    var fu = o.sutil ? Math.max(0, Math.min(1, +o.sutil)) : 1, comp = !o.sutil, bump = function (c, w) { return Math.max(0, 1 - Math.abs(t - c) / w); };
    var adentro = function () {
      var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, bx = L ? px : 0, by = L ? py : -1, hx = o.cx != null ? o.cx - mx : 0, hy = o.cy != null ? o.cy - my : -1;
      return bx * hx + by * hy < 0 ? { x: -bx, y: -by } : { x: bx, y: by };
    };
    var TR = {
      /* Flotar: se eleva, se inclina hacia donde va, planea en una curva suave y se asienta. */
      flotar: function () {
        var alto = v("alto", 7) * k, arco = v("arco", 14) * k, inc = v("inclina", 8);
        var e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, cx = (A.x + B.x) / 2 + dy * .1, cy = (A.y + B.y) / 2 - arco;
        var sube = alto * (t < .15 ? lis(t / .15) : t > .85 ? lis((1 - t) / .15) : 1), q = t > .88 ? v("asienta", .04) * Math.sin(Math.PI * (t - .88) / .12) : 0;
        return { x: (1 - e) * (1 - e) * A.x + 2 * (1 - e) * e * cx + e * e * B.x, y: (1 - e) * (1 - e) * A.y + 2 * (1 - e) * e * cy + e * e * B.y - sube,
          rot: Math.max(-inc, Math.min(inc, dx * .03)) * Math.sin(Math.PI * t), sx: 1 + q, sy: 1 - q };
      },
      /* Carril: un tramo recto por la línea; se agacha para arrancar, llega rápido, se pasa un poco y frena seco. */
      carril: function () {
        var L = Math.hypot(dx, dy), ux = L ? dx / L : 0, uy = L ? dy / L : 0, dd = Math.abs(ux) >= Math.abs(uy) ? (ux < 0 ? -1 : 1) : (uy < 0 ? -1 : 1);
        var inc = v("inclina", 8), es = v("estira", .06);
        var M = [[0, 0, 0, 0], [.12, -v("agacha", 3), -inc * .5, 0], [.45, L * .55, inc * .6, es], [.7, L + v("pasa", 6) * k, inc, 0], [.86, L - v("frena", 2), -inc * .375, -es * .6], [1, L, 0, 0]];   // [momento, avance, giro, estira]
        var j = 1; while (j < M.length - 1 && t > M[j][0]) j++;
        var a = M[j - 1], b = M[j], u = lis((t - a[0]) / (b[0] - a[0])), s = a[1] + (b[1] - a[1]) * u, st = a[3] + (b[3] - a[3]) * u;
        return { x: A.x + ux * s, y: A.y + uy * s, rot: dd * (a[2] + (b[2] - a[2]) * u), sx: 1 + st * Math.abs(ux) - st * .5 * Math.abs(uy), sy: 1 + st * Math.abs(uy) - st * .5 * Math.abs(ux) };
      },
      /* Oruga: se asoma hacia donde va, duda, vuelve, rueda con tropezones (de a poquito) y llega tímida. */
      oruga: function () {
        var as = v("asoma", 6), du = v("duda", 14) * dd, n = Math.max(2, Math.round(v("pasos", 10))), tr = v("tropiezo", 4) * k, me = v("mece", 3), ti = v("timida", 3), es = v("estira", .08), q = v("asienta", .05);
        var M = [[0, 0, 0, 0, 0, 0, 0], [.12, 0, as, 2, du, -es / 2, es], [.2, 0, as * .66, 2, du * .7, -es / 4, es / 2], [.26, 0, 0, 0, 0, 0, 0]];
        for (var i = 1; i <= n; i++) M.push([.26 + i / n * .62, i / n, 0, i % 3 === 0 ? tr : 0, i % 2 ? me : -me, 0, 0]);
        M.push([.94, 1, -ti, 0, -dd * 2 * ti, q, -q], [1, 1, 0, 0, 0, 0, 0]);
        return kf(M);
      },
      /* Globo: lento y blandito; avanza parejo, se bambolea de un lado al otro y se infla un poco. */
      globo: function () {
        var e = lis(t), n = Math.max(1, Math.round(v("vaivenes", 4))), w = Math.sin(2 * Math.PI * n * t), c = Math.pow(Math.sin(2 * Math.PI * t), 2), fl = v("infla", .05);
        return { x: A.x + dx * e, y: A.y + dy * e + v("bota", 3) * k * w * w, rot: v("mece", 7) * w, sx: 1 + fl * c, sy: 1 - fl * .8 * c };
      },
      /* Zancada: mira hacia donde va y avanza en pasos largos y bajos (más pasos si el camino es largo), con una pausa entre uno y otro. */
      zancada: function () {
        var n = paso(L), mi = v("mira", 9) * dd, inc = v("inclina", 6) * dd, al = v("alto", 16) * k;
        if (t < .12) return { x: A.x, y: A.y, rot: mi * lis(t / .12), sx: 1, sy: 1 };
        var g = (t - .12) / .84;
        if (g >= 1) return { x: B.x, y: B.y, rot: inc * .5 * (1 - lis((t - .96) / .04)), sx: 1, sy: 1 };
        var i = Math.min(n - 1, Math.floor(g * n)), s = g * n - i, m = Math.min(1, s / .8), f = (i + lis(m)) / n;
        var r0 = i === 0 ? mi + (inc * .5 - mi) * m : inc * .5, q = s > .8 ? .04 * Math.sin(Math.PI * (s - .8) / .2) : 0;   // al pisar se asienta un poco
        return { x: A.x + dx * f, y: A.y + dy * f - al * Math.sin(Math.PI * m), rot: r0 + (inc - r0) * Math.sin(Math.PI * m), sx: 1 + q, sy: 1 - q };
      },
      /* Sereno: muy lento, como una hoja sobre agua quieta: se mece de lado cada vez menos y se asienta (al llegar, la onda). */
      sereno: function () {
        var e = lis(t), n = Math.max(1, Math.round(v("vaivenes", 3))), w = Math.sin(Math.PI * n * t) * (1 - t), sw = w * v("mece", 10) * k;
        return { x: A.x + dx * e + px * sw, y: A.y + dy * e + py * sw - Math.sin(Math.PI * t) * v("alto", 6) * k, rot: w * v("inclina", 4), sx: 1, sy: 1 };
      },
      /* Revoloteo: sube hacia adentro de la pantalla (o.cx, o.cy), aletea con un temblor rápido, da un rizo chico y llega flotando. */
      revoloteo: function () {
        var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, bx = L ? px : 0, by = L ? py : -1, hx = o.cx != null ? o.cx - mx : 0, hy = o.cy != null ? o.cy - my : -1;
        if (bx * hx + by * hy < 0) { bx = -bx; by = -by; }   // el arco va hacia adentro, nunca contra el borde
        var al = v("alto", 60) * k, e = lis(t), cx = mx + bx * al, cy = my + by * al, env = Math.sin(Math.PI * t);
        var x = (1 - e) * (1 - e) * A.x + 2 * (1 - e) * e * cx + e * e * B.x, y = (1 - e) * (1 - e) * A.y + 2 * (1 - e) * e * cy + e * e * B.y;
        if (t > .35 && t < .6) { var an = (t - .35) / .25 * 2 * Math.PI, rz = Math.sin(an) * v("rizo", 16), ra = (1 - Math.cos(an)) * v("rizo_alto", 12); x += ux * rz + bx * ra; y += uy * rz + by * ra; }
        var al2 = v("aleteo", 3) * Math.sin(2 * Math.PI * v("aleteos", 12) * t) * env;
        return { x: x + bx * al2, y: y + by * al2, rot: dd * v("inclina", 10) * Math.sin(9 * t) * env, sx: 1, sy: 1 };
      },
      /* Correteo: muchos pasitos rápidos y bajos; al llegar, toc-toc (dos brinquitos, sin sonido). */
      correteo: function () {
        var n = paso(L), al = v("alto", 5) * k;
        if (t < .86) { var m = t / .86, w = Math.sin(Math.PI * n * m); return { x: A.x + dx * m, y: A.y + dy * m - al * Math.abs(w), rot: v("inclina", 4) * w, sx: 1, sy: 1 }; }
        var r = (t - .86) / .14, tk = r < .5 ? v("toc", 4) * Math.sin(Math.PI * r / .5) : v("toc2", 3) * Math.sin(Math.PI * (r - .5) / .5);
        return { x: B.x, y: B.y - tk * k, rot: 0, sx: 1, sy: 1 };
      },
      /* ── Los invitados del mes (Hub #1209 T5; ROCA.invitados). Además de { x, y, rot, sx, sy } pueden dar luz (la de adentro)
         y tiembla (px de la pantalla, solo completo). Sutil: amplitudes × fu, sin vuelta entera ni temblor. ── */
      /* Brinco: dos brincos con ganas; completo, una vuelta entera al final (360°: termina igual que empezó). */
      brinco: function () {
        var h = (t < .5 ? Math.sin(2 * Math.PI * t) * v("alto", 40) : Math.sin(2 * Math.PI * (t - .5)) * v("alto2", 55)) * fu * k, q = v("aplasta", .06) * fu * bump(.5, .05);
        var rot = comp ? (t > .6 ? dd * v("vuelta", 360) * lis((t - .6) / .4) : 0) : dd * v("inclina", 5) * fu * Math.sin(2 * Math.PI * t);
        return { x: A.x + dx * t, y: A.y + dy * t - Math.abs(h), rot: rot, sx: 1 + q, sy: 1 - q };
      },
      /* Chatarra: avanza traqueteando, como armada con piezas sueltas (un temblor fijo por pieza, o.semilla), y se asienta al llegar. */
      chatarra: function () {
        var n = Math.max(4, Math.round(v("piezas", 22))), s0 = +o.semilla || 0, g = t * n, i = Math.floor(g), u = lis(g - i);
        var ru = function (j, c) { if (j <= 0 || j >= n) return 0; var z = Math.sin((j + s0) * 12.9898 + c * 78.233) * 43758.5453; return (z - Math.floor(z)) * 2 - 1; };
        var mz = function (c) { return ru(i, c) + (ru(i + 1, c) - ru(i, c)) * u; }, tr = v("traqueteo", 3) * fu * k, q = v("aplasta", .1) * fu * bump(.93, .06);
        return { x: A.x + dx * t + tr * mz(1), y: A.y + dy * t + tr * mz(2), rot: v("gira", 5) * fu * mz(3), sx: 1 + q, sy: 1 - q * 1.2 };
      },
      /* Esquive: arranca rápido, esquiva de lado (hacia adentro) a mitad de camino y frena exacto. */
      esquive: function () {
        var s = t < .35 ? .4 * (1 - Math.pow(1 - t / .35, 2)) : t < .65 ? .4 + .3 * (t - .35) / .3 : t < .92 ? .7 + .3 * (1 - Math.pow(1 - (t - .65) / .27, 2)) : 1;
        var b = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - .3) / .4))), n0 = adentro(), la = v("lado", 26) * fu * k * b;
        return { x: A.x + dx * s + n0.x * la, y: A.y + dy * s + n0.y * la, rot: dd * v("gira", 12) * fu * b, sx: 1, sy: 1 };
      },
      /* Gigante: tres pasos pesados y lentos que se asientan; completo, cada paso hace temblar un poco la pantalla (tiembla). */
      gigante: function () {
        var n = Math.max(1, Math.round(v("pasos", 3))), g = t * n, i = Math.min(n - 1, Math.floor(g)), s = g - i, m = Math.min(1, s / .88), w = s > .88 ? (s - .88) / .12 : 0, f = (i + lis(m)) / n;
        var q = s > .88 ? v("aplasta", .05) * fu * Math.sin(Math.PI * w) : 0;
        return { x: A.x + dx * f, y: A.y + dy * f - v("alto", 10) * fu * k * Math.sin(Math.PI * m), rot: (i % 2 ? -1 : 1) * v("gira", 4) * fu * Math.sin(Math.PI * m), sx: 1 + q, sy: 1 - q,
          tiembla: comp && w > 0 ? v("tiembla", 2) * Math.sin(3 * Math.PI * w) * (1 - w) : 0 };
      },
      /* Noel: tres rebotes de panza en su lugar y un arco alto y tranquilo (hacia adentro), como en trineo; luz cálida. */
      noel: function () {
        var R = Math.max(1, Math.round(v("rebotes", 3))), t1 = .27, q = 0, lu = v("luz", .35) * fu * Math.sin(Math.PI * t);
        for (var i = 1; i <= R; i++) q += v("aplasta", .1) * fu * bump(t1 * i / R, .02);
        if (t < t1) return { x: A.x, y: A.y - Math.abs(Math.sin(Math.PI * R * t / t1)) * v("rebote", 6) * fu * k, rot: 0, sx: 1 + q, sy: 1 - q, luz: lu };
        var u = (t - t1) / (1 - t1), e = lis(u), n0 = adentro(), al = v("arco", 70) * fu * k, cx = (A.x + B.x) / 2 + n0.x * al, cy = (A.y + B.y) / 2 + n0.y * al;
        return { x: (1 - e) * (1 - e) * A.x + 2 * (1 - e) * e * cx + e * e * B.x, y: (1 - e) * (1 - e) * A.y + 2 * (1 - e) * e * cy + e * e * B.y,
          rot: -dd * v("inclina", 6) * fu * Math.sin(Math.PI * u), sx: 1 + q, sy: 1 - q, luz: lu };
      },
      /* Duende: pasitos saltados con prisa (bajo, alto), inclinada hacia adelante, y media vuelta al llegar; luz suave. */
      duende: function () {
        var n = paso(L), inc = v("inclina", 9) * fu * dd, lu = v("luz", .25) * fu * Math.sin(Math.PI * t);
        if (t < .8) {
          var g = t / .8 * n, i = Math.min(n - 1, Math.floor(g)), s = g - i, f = (i + lis(s)) / n, al = (i % 2 ? v("alto2", 14) : v("alto", 7)) * fu * k;
          return { x: A.x + dx * f, y: A.y + dy * f - al * Math.sin(Math.PI * s), rot: inc * lis(t / .08), sx: 1, sy: 1, luz: lu };
        }
        var r = (t - .8) / .2, vu = -dd * v("vuelta", 25) * fu;
        return { x: B.x, y: B.y, rot: r < .5 ? inc + (vu - inc) * lis(r / .5) : vu * (1 - lis((r - .5) / .5)), sx: 1, sy: 1, luz: lu };
      },
      /* Gruñón: de mala gana (se echa atrás, pasitos lentos), se detiene a negar… y al final se ablanda: luz cálida y un brinquito. */
      grunon: function () {
        var at = v("atras", 4) * fu * k, gi = v("gira", 12) * fu, ni = v("niega", 5) * fu * k, br = v("brinco", 12) * fu * k, ap = v("aplasta", .07) * fu, ab = -2 * fu;
        var M = [[0, 0, 0, 0, 0, 0, 0], [.1, 0, -at, ab, -dd * gi, ap * .8, -ap]];
        for (var i = 1; i <= 6; i++) M.push([.1 + i / 6 * .38, i / 12, 0, ab, -dd * gi * (i % 2 ? .5 : .25), ap * .8, -ap]);
        M.push([.53, .5, -ni, ab, -gi * .5, ap * .8, -ap], [.58, .5, ni, ab, gi * .5, ap * .8, -ap], [.63, .5, 0, ab, 0, ap * .8, -ap], [.75, .72, 0, 0, 0, 0, 0], [.86, .92, 0, br * .5, 0, 0, 0], [.94, 1, 0, br, 0, 0, 0], [1, 1, 0, 0, 0, 0, 0]);
        var r = kf(M); r.luz = t > .66 ? v("luz", .5) * fu * Math.sin(Math.PI * (t - .66) / .34) : 0; return r;
      }
    };
    return (TR[estilo] || TR.flotar)();
  }
  function rocaChoque(A, pared, t, o) {
    o = o || {}; t = Math.max(0, Math.min(1, +t || 0));
    if (t <= 0 || t >= 1 || !pared) return { x: A.x, y: A.y, rot: 0, sx: 1, sy: 1, ox: 0, oy: 0 };
    var v = function (key, def) { return o[key] != null ? o[key] : def; }, lis = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    var nx = +pared.nx || 0, ny = +pared.ny || 0, D = Math.max(0, (pared.x - A.x) * nx + (pared.y - A.y) * ny), r = +o.r || 0, ap = v("aplasta", .76), es = v("estira", 1.16);
    /* [t, px hacia la pared]: toma impulso, va acelerando hasta la pared, se queda pegada, se despega pasándose un poco y vuelve */
    var S = [[0, 0], [.18, -v("atras", 6)], [.42, D], [.56, D], [.78, -v("vuelve", 5)], [1, 0]], j = 1;
    while (j < S.length - 1 && t > S[j][0]) j++;
    var u = (t - S[j - 1][0]) / (S[j][0] - S[j - 1][0]), s = S[j - 1][1] + (S[j][1] - S[j - 1][1]) * (j === 2 ? u * u : lis(u));
    /* [t, escala en el eje de la pared, escala de lado]: se aplasta contra ella y rebota */
    var Q = [[0, 1, 1], [.4, 1, 1], [.47, ap, es], [.56, ap + (1 - ap) / 3, es - (es - 1) * .375], [.64, 1 + (1 - ap) / 4, 1 - (es - 1) / 4], [.76, 1, 1], [1, 1, 1]], i = 1;
    while (i < Q.length - 1 && t > Q[i][0]) i++;
    var w = lis((t - Q[i - 1][0]) / (Q[i][0] - Q[i - 1][0])), qa = Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * w, qb = Q[i - 1][2] + (Q[i][2] - Q[i - 1][2]) * w, eje = Math.abs(nx) >= Math.abs(ny);
    return { x: A.x + nx * s, y: A.y + ny * s, rot: 0, sx: eje ? qa : qb, sy: eje ? qb : qa, ox: nx * r * (1 - qa), oy: ny * r * (1 - qa) };   // ox, oy: el lado de la pared no se mueve al aplastarse
  }
  /* ── LA CARA DE LA ROCA (Juan, 4-dic-2026: «el logo de Alma se va transformando: las A se vuelven los ojos, la L la nariz
     y la M sale de escena… la posición final estaría saludando; se queda así 7 minutos y luego los ojos y la nariz
     desaparecen; lo que sí permanece siempre son las expresiones y sus elementos de apoyo: gotas, destellos, el color»).
     Tokens: ROCA.cara. Funciones puras (las revisa .github/roca-cara.js):
       · rocaCaraPose(ms, T, rm, op): cómo va cada letra ms después de abrir el inicio: { fase (logo, forma, saludo, cara,
         se_va, lisa), u (0…1 de la forma), letras: { a1, l, m, a2 } con { dx, dy (unidades del logo), sx, sy, rot
         (grados), o (opacidad) }, m: { salida, lineas, vuela, acc, dibuja } (cómo sale la M), roca: { dy (px a la roca de
         190), rot (grados), sx, sy }, ex: { nombre, k } (la expresión que se ve: la del saludo o op.ex) }. op: { saludo
         (de T.saludos), m (de T.m.salidas), ex: { nombre, t (ms desde que empezó), dura }, mira: { x, y, w } (los
         ojos siguen a un botón: rocaMiraSigue) }. Con rm (reducir movimiento):
         sin saludo de la roca, sin parpadeo, sin mirar de lado y sin mover el cuerpo con la expresión.
       · rocaCaraHoy(fecha, guardada): si esta apertura es la primera del día (ve el logo volverse cara) o no (empieza
         con la cara formada: op.formada en rocaCaraPose).
       · rocaExCurva(t, dura, R): cuánto se ve una expresión (0…1) t ms después de empezar: entra, se queda y sale.
       · rocaCaraSalida(azar, T, fecha, persona) y rocaPersonajeEx(personaje, azar, T): eligen con sus pesos la salida
         de la M (con fecha: el sobre salvo en los días de accesorio, rocaDiasAccesorio(año, mes, T), y solo del juego
         de la persona) y la expresión del personaje dentro de su mini escena (la Siesta de Alma; nunca fuera de ella).
       · rocaReposoEx(azar, T) y rocaReposoEspera(n, azar, T): Alma tranquila (Juan, 5-dic-2026). La ÚNICA que elige la
         expresión de reposo (fuera de la conversación y de las escenas): solo de T.grupos.leves (las Microexpresiones),
         con los pesos de T.ritmo.reposo, a medias y solo los ojos → { nombre, k, solo, dura } o null; y cuánto falta
         para la próxima (ms; n = 0 la primera). Nunca enojo ni susto al azar: lo revisa .github/alma-tranquila.js.
       · rocaMarcas(lista, t, k, T, rm): las marcas de la expresión en unidades de la roca (radio 50): [{ key, d, f, s, w,
         x, y, sc, rot, o }].
       · rocaHaloEx(base, colores, k): el halo mezclado con el color de la expresión ([[color, parada]…]).
       · rocaHaloMezcla(base, capas): el halo oficial teñido por sus fuentes en orden (la expresión, el aviso encima); sin
         tinte, la base exacta. La usa rocaHalo, la única que tiñe el halo de afuera o le sube la luz.
       · rocaBrilloMezcla(L, color, tine): los 6 colores del brillo interno (núcleo y tinte de L = ROCA.material.luz, como
         "r,g,b") teñidos hacia color en tine (0…1); el núcleo, solo L.tine_nucleo de eso. Sin color o con tine 0, los de
         reposo exactos. La usa rocaBrillo, la única que pinta el brillo. ── */
  function rocaExCurva(t, dura, R) {
    var sm = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    if (!(t >= 0)) return 0;
    return sm(t / R.entra_ms) * (dura === Infinity ? 1 : 1 - sm((t - (dura - R.sale_ms)) / R.sale_ms));
  }
  function rocaElige(pesos, azar) {
    var tot = 0, i; for (i = 0; i < pesos.length; i++) tot += Math.max(0, pesos[i][1]);
    var a = Math.max(0, Math.min(.999999, +azar || 0)) * tot;
    for (i = 0; i < pesos.length; i++) { a -= Math.max(0, pesos[i][1]); if (a < 0) return pesos[i][0]; }
    return pesos.length ? pesos[pesos.length - 1][0] : null;
  }
  /* La salida de la M (Juan, 4-dic-2026: «la preferencia siempre va a ser sin accesorios»): fuera de los días de
     accesorio del mes (T.m.temporada) siempre el sobre; en esos días, un accesorio del juego de la persona (Alma y
     Maricarmen chicas, Claudio chico) con su peso. Sin fecha, elige entre todas las salidas (el banco). */
  function rocaDiasAccesorio(anio, mes, T) {
    var TP = T.m.temporada, n = TP ? Math.max(0, TP.dias_al_mes | 0) : 0, ult = new Date(anio, mes + 1, 0).getDate(), s = (anio * 12 + mes) * 2654435761 % 4294967296, dias = [];
    while (dias.length < Math.min(n, ult)) { s = (s * 1103515245 + 12345) % 2147483648; var d = 1 + s % ult; if (dias.indexOf(d) < 0) dias.push(d); }
    return dias.sort(function (a, b) { return a - b; });
  }
  function rocaCaraSalida(azar, T, fecha, persona) {
    var S = T.m.salidas, TP = T.m.temporada, ks = Object.keys(S);
    if (fecha && TP) {
      if (rocaDiasAccesorio(fecha.getFullYear(), fecha.getMonth(), T).indexOf(fecha.getDate()) < 0) return "sobre";
      var J = TP.juegos[TP.personas[persona] || "chica"] || [];
      ks = ks.filter(function (k) { return J.indexOf(k) >= 0; });
      if (!ks.length) return "sobre";
    }
    return rocaElige(ks.map(function (k) { return [k, S[k]]; }), azar);
  }
  /* Una vez al día (Juan, 4-dic-2026: «el texto ALMA debe aparecer una sola vez en la primera sesión del día; después,
     ya solo los ojos normales»): { primera, marca } con la fecha local de hoy (AAAA-MM-DD) y la marca guardada de la
     última vez que se vio el logo (localStorage sa_alma_cara_dia). Sin marca (o sin almacenamiento) cuenta como primera. */
  function rocaCaraHoy(fecha, guardada) {
    var z = function (n) { return (n < 10 ? "0" : "") + n; }, marca = fecha.getFullYear() + "-" + z(fecha.getMonth() + 1) + "-" + z(fecha.getDate());
    return { primera: guardada !== marca, marca: marca };
  }
  /* Las dos aperturas con la cara formada se turnan (Juan, 4-dic-2026, pedido pc1796433492580: «tenemos que ir rotando en
     el modo de inicio, para que se ponga una o la otra»; ROCA.cara.aperturas): rocaCaraApertura(i, T, rm) da la que toca
     en la vez i ("parpadea" o "despierta"), en el orden de T.aperturas.lista. Con reducir movimiento, siempre "parpadea". */
  function rocaCaraApertura(i, T, rm) {
    var A = T && T.aperturas, L = A && A.lista && A.lista.length ? A.lista : ["parpadea"];
    if (rm) return "parpadea";
    var n = L[((Math.floor(+i) || 0) % L.length + L.length) % L.length];
    return n === "despierta" && !(A.despierta && T.expresiones && T.expresiones[A.despierta.ex]) ? "parpadea" : n;
  }
  /* La cara cuando Alma se activa (ROCA.cara.llamada; Juan, 4-dic-2026: «iniciar la llamada no debe interrumpir lo que se
     está mostrando ya en el botón roca… si tiene ojos, empieza a expresarse con los ojos; si no tiene nada, simplemente es
     el botón roca»). rocaCaraDespierta(fase, motivo): "nada" (sigue igual: la entrada, o la llamada sola con la cara ida o
     yéndose), "sigue" (con la cara puesta su tiempo vuelve a empezar: no se va mientras hablas) o "abre" (un comando, el
     chat o tocarla: ya ida, abre con dos parpadeos, la regla de «Alma vuelve»). motivo: "llamada" o "comando".
     rocaCaraLlamadaEx(habla, T, gesto): la expresión de los ojos en la llamada: la del gesto de lo que se acaba de decir
     (T.llamada.gestos[gesto], de rocaGesto; Alma tranquila, Juan 5-dic-2026: las Expresiones salen por lo que se dice en
     la conversación) o, sin gesto, T.llamada.habla o .escucha (null, los de siempre). */
  function rocaCaraDespierta(fase, motivo) {
    if (fase === "cara") return "sigue";
    if (fase === "se_va" || fase === "lisa") return motivo === "llamada" ? "nada" : "abre";
    return "nada";
  }
  function rocaCaraLlamadaEx(habla, T, gesto) {
    var LL = T && T.llamada, g = LL && LL.gestos && gesto ? LL.gestos[gesto] : null, n = g || (LL ? (habla ? LL.habla : LL.escucha) : null);
    return n && T.expresiones && T.expresiones[n] ? n : null;
  }
  function rocaReposoEx(azar, T) {
    var R = T && T.ritmo && T.ritmo.reposo, G = T && T.grupos && T.grupos.leves; if (!R || !G || !T.expresiones) return null;
    var n = rocaElige((R.leves || []).filter(function (p) { return G.indexOf(p[0]) >= 0 && !!T.expresiones[p[0]]; }), azar);
    return n ? { nombre: n, k: Math.max(0, Math.min(1, +R.k || 0)), solo: true, dura: Math.round((+R.dura_s || 0) * 1000) } : null;
  }
  function rocaReposoEspera(n, azar, T) {
    var R = T && T.ritmo && T.ritmo.reposo; if (!R) return Infinity;
    if (!(n > 0)) return Math.round(R.primera_s * 1000);
    var a = Math.max(0, Math.min(1, +azar || 0)); return Math.round((R.cada_s + (Math.max(R.cada_s, +R.hasta_s || 0) - R.cada_s) * a) * 1000);
  }
  function rocaPersonajeEx(pers, azar, T) { var P = T.personajes[pers] || T.personajes[Object.keys(T.personajes).filter(function (k) { return k !== "_"; })[0]]; return rocaElige(P.ex, azar); }
  function rocaCaraPose(ms, T, rm, op) {
    ms = +ms || 0; op = op || {};
    var sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, PI = Math.PI, sin = Math.sin, abs = Math.abs;
    var t1 = T.espera_s * 1000, t2 = t1 + T.forma_s * 1000, t3 = t2 + T.saludo_s * 1000, t4 = t2 + T.queda_s * 1000, t5 = t4 + T.se_va_s * 1000;
    var fase = ms < t1 ? "logo" : ms < t2 ? "forma" : ms < t3 ? "saludo" : ms < t4 ? "cara" : ms < t5 ? "se_va" : "lisa";
    var u = Math.max(0, Math.min(1, (ms - t1) / (t2 - t1))), tramo = function (a) { return sm((u - a[0]) / (a[1] - a[0])); };
    var km = tramo(T.tramos.m), ko = tramo(T.tramos.ojos), kn = tramo(T.tramos.nariz), O = T.ojos, N = T.nariz, MM = T.m;
    var L = {}, roca = { dy: 0, rot: 0, sx: 1, sy: 1 };
    /* Modo vivo (T.vivo): cada letra llega a su lugar a saltitos, a su ritmo; agacharse, arco inclinado hacia donde va,
       caer aplastada. k es cuánto camino lleva; y, sx, sy y rot son el salto de ese momento (se suman a la pose). */
    var VV = T.vivo, RBm = T.robot ? T.robot.ms : 0;
    var salta = function (key, a, dx, dy) {
      var k = tramo(a), z = { k: k, y: 0, sx: 1, sy: 1, rot: 0 }, n = VV && VV.saltos[key];
      if (!n || rm) return z;
      var ta = t1 + a[0] * (t2 - t1), tb = t1 + a[1] * (t2 - t1) - RBm, H = VV.salto_ms * Math.max(1, op.rap || 1), paso = (tb - ta - H) / n, d = VV.desfase[key] || 0;
      if (paso <= 0) return z;
      var i = Math.floor((ms - ta) / paso - d), f = i < 0 ? 0 : i >= n ? 1 : Math.min(1, (ms - ta - paso * (i + d)) / H);
      if (i >= n) { i = n - 1; f = 1; }
      var vuela = sm((f - .2) / .65), aire = f > .2 && f < .85 ? sin(PI * (f - .2) / .65) : 0;
      var cae = f < .2 ? sin(PI * f / .2) : f >= .85 && f < 1 ? sin(PI * (f - .85) / .15) : 0, A = VV.aplasta;
      z.k = Math.max(0, Math.min(1, (Math.max(0, i) + (i < 0 ? 0 : vuela)) / n));
      z.y = -(VV.alto + VV.alto_por_paso * Math.sqrt(dx * dx + dy * dy) / n) * aire;
      z.sx = 1 + A * cae - .5 * A * aire; z.sy = 1 - A * cae + .6 * A * aire;
      z.rot = VV.inclina * (dx > 0 ? 1 : dx < 0 ? -1 : 0) * aire;
      return z;
    };
    var VZ = {};
    ["a1", "a2"].forEach(function (k) { var o = O[k], s = VZ[k] = salta(k, T.tramos.ojos, o.dx, o.dy), q = s.k;
      L[k] = { dx: o.dx * q, dy: o.dy * q + s.y, sx: (1 + (o.s - 1) * q) * s.sx, sy: (1 + (o.s * o.sy - 1) * q) * s.sy, rot: s.rot, o: 1 }; });
    var sl = VZ.l = salta("l", T.tramos.nariz, N.dx, N.dy), qn = sl.k;
    L.l = { dx: N.dx * qn, dy: N.dy * qn + sl.y, sx: (1 + (N.s - 1) * qn) * sl.sx, sy: (1 + (N.s - 1) * qn) * sl.sy, rot: (N.rot || 0) * qn + sl.rot, o: 1 };
    /* La M sale de escena (Juan: «no un fade»): el sobre que vuela a Pendientes o un accesorio de la cara. */
    var sal = MM.salidas && MM.salidas[op.m] != null ? op.m : MM.salidas ? "sobre" : null;
    var m = { salida: sal, lineas: 0, vuela: 0, acc: null, dibuja: 0 };
    L.m = { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, o: 1 };
    if (sal === "sobre") {
      var SB = MM.sobre, tv = t1 + SB.vuela_en * (t2 - t1);
      m.lineas = sm((u - SB.lineas[0]) / (SB.lineas[1] - SB.lineas[0]));
      m.vuela = ms <= tv ? 0 : Math.min(1, (ms - tv) / SB.vuela_ms);
      L.m.sx = L.m.sy = 1 - .08 * m.lineas;
      if (m.vuela > 0) L.m.o = 0;
    } else if (sal) {   // accesorio: la M va a su lugar y se apaga mientras el accesorio se dibuja
      var A = MM.accesorios[sal], c = [333.5, 50], sm2 = salta("m", T.tramos.m, A.x - c[0], A.y - c[1]), kw = sm2.k;
      /* Nunca dos M (Juan, 4-dic-2026: «aparecía una M atrás»): la M se apaga antes de que el accesorio se dibuje. */
      L.m = { dx: (A.x - c[0]) * kw, dy: (A.y - c[1]) * kw + sm2.y, sx: (1 + (A.sx - 1) * kw) * sm2.sx, sy: (1 + (A.sy - 1) * kw) * sm2.sy, rot: A.rot * kw + sm2.rot, o: 1 - sm((km - .25) / .35) };
      m.acc = sal; m.dibuja = sm((km - .5) / .5);
    } else { L.m = { dx: 0, dy: 0, sx: 1 + (MM.s - 1) * km, sy: 1 + (MM.s - 1) * km, rot: 0, o: 1 - km }; }
    /* La expresión: la del saludo mientras saluda; si no, la que pide op.ex (la del personaje o la del banco). */
    var X = T.expresiones || {}, exN = null, exK = 0, exT = 0, SL = T.saludos && T.saludos[op.saludo] ? T.saludos[op.saludo] : T.saludos ? T.saludos[T.saludos.lista[0]] : null;
    if (op.ex && X[op.ex.nombre]) { exN = op.ex.nombre; exT = op.ex.t || 0; exK = rocaExCurva(exT, op.ex.dura == null ? Infinity : op.ex.dura, T.ritmo) * (op.ex.k != null ? Math.max(0, Math.min(1, +op.ex.k)) : 1); }
    var mira = 0, cierra = 0;
    if (fase === "saludo") {
      var v = (ms - t2) / (t3 - t2), env = sin(PI * v), hold = sm(v / .14) * (1 - sm((v - .82) / .18));
      if (SL && X[SL.ex]) { exN = SL.ex; exK = Math.max(hold, exN === (op.ex && op.ex.nombre) ? exK : 0); exT = ms - t2; }
      if (!rm && SL) {   // toda la roca saluda, a su manera; los ojos nunca se aplastan del todo
        if (SL.saltos) { var hop = abs(sin(PI * SL.saltos * v)), q = (SL.aplasta || 0) * Math.pow(1 - hop, 6) * Math.sqrt(env); roca.dy -= SL.salta * hop * env; roca.sx += q; roca.sy -= q; }
        if (SL.mece) { roca.rot += SL.mece * sin(2 * PI * SL.veces * v) * env; roca.dy -= (SL.salta || 0) * env * env; L.l.rot += 6 * sin(4 * PI * v) * env; }
        if (SL.inclina) { roca.rot += SL.inclina * sm(v / .3) * (1 - sm((v - .7) / .3)); roca.dy -= (SL.salta || 0) * env * env; }
        if (SL.baja) { roca.dy += SL.baja * env; roca.sy -= (SL.aplasta || 0) * env; roca.sx += (SL.aplasta || 0) * .6 * env; }
      }
    }
    if ((fase === "cara" || fase === "se_va") && !rm) {
      var tc = ms - t3, pp = T.parpadeo_s * 1000, ph = (tc + pp / 2) % pp;
      if (tc > pp && ph < T.parpadeo_ms && exK < .05) cierra = T.parpadeo_cierra * sin(PI * ph / T.parpadeo_ms);   // parpadea de vez en cuando (no con una expresión); el primero, pasado un ciclo: al abrir son solo dos parpadeos. Decisión 009 (docs/decisiones/009-inicio-sin-sol.md)
      mira = sin(2 * PI * tc / (T.mira.ciclo_s * 1000)) * sm(tc / 1500) * (1 - exK);   // mira de lado despacio, y la roca con ella
    }
    /* op.mira { x, y, w } (la siesta, rocaMiraSigue): los ojos siguen a un botón que vuelve a su lugar; w (0…1) mezcla con
       la mirada de reposo, así entra y sale sin saltar. Solo los ojos (y la nariz un poco): la roca no se ladea. */
    var miraY = 0, SG = T.mira.sigue;
    if (op.mira && SG && !rm && (fase === "cara" || fase === "se_va")) { var mw = Math.max(0, Math.min(1, +op.mira.w || 0)); mira = mira * (1 - mw) + (+op.mira.x || 0) * SG.x / T.mira.unidades * mw; miraY = (+op.mira.y || 0) * mw; }
    var va = fase === "se_va" ? sm((ms - t4) / (t5 - t4)) : fase === "lisa" ? 1 : 0;
    mira *= 1 - va; miraY *= 1 - va;
    var mY = SG ? SG.y * miraY : 0;
    var E = exN ? X[exN] : null;
    ["a1", "a2"].forEach(function (k) {
      var e = L[k];
      if (E && exK > 0) { var z = E.ojos[k], kk = exK * ko; e.rot += z[0] * kk; e.sx *= 1 + (z[1] - 1) * kk; e.sy *= 1 + (z[2] - 1) * kk; e.dx += z[3] * kk; e.dy += z[4] * kk; }
      e.sy *= 1 - cierra; e.dx += T.mira.unidades * mira; e.dy += mY; e.o = 1 - va; e.sx *= 1 - .2 * va; e.sy *= 1 - .2 * va;
    });
    L.l.dx += T.mira.unidades * .45 * mira; L.l.dy += .45 * mY; L.l.o = 1 - va; L.l.sx *= 1 - .2 * va; L.l.sy *= 1 - .2 * va;
    /* La nariz llega a su lugar y luego se desvanece (Juan, 4-dic-2026): de la cara solo quedan los ojos. */
    var nzVa = T.nariz_se_va_s ? sm((ms - (t2 - (T.robot ? T.robot.ms : 0))) / (T.nariz_se_va_s * 1000)) : 0;
    L.l.o *= 1 - nzVa;
    /* Los ojos de robot (T.robot). Al final de la forma, dos parpadeos (Juan, 4-dic-2026): la Λ se cierra en una raya,
       abre ya redonda, se cierra y abre otra vez. Al volver (op.abre: ms desde que Alma se reactivó) también abren con
       dos parpadeos, como despertando; al irse (se_va) se cierran y luego se apagan. */
    var RB = T.robot, rob = null;
    if (RB) {
      var kr = ms <= t2 - RB.ms ? 0 : Math.min(1, (ms - (t2 - RB.ms)) / RB.ms);
      if (kr > 0) {
        var dos = function (a, c) { return a < c ? 0 : a < c + .23 ? sm((a - c) / .23) : a < c + .36 ? 1 - sm((a - c - .23) / .13) : sm((a - c - .36) / .27); };
        var ab = dos(kr, .22), ver = kr >= .22 ? 1 : 0;
        if (op.abre != null && op.abre < RB.abre_ms) { var a2 = op.abre / RB.abre_ms; ab = Math.min(ab, dos(a2, .12)); ver *= op.dormida ? 1 : sm(a2 / .12); }   // dormida (op.abre < 0): los ojos se ven cerrados hasta despertar
        if (va > 0) { ab = Math.min(ab, 1 - sm(va / .35)); ver *= 1 - sm((va - .3) / .5); }
        rob = { k: kr, abre: ab };
        ["a1", "a2"].forEach(function (k, i) {
          var e = L[k], Pn = RB.neutro, Px = E && E.robot ? (k === "a2" && E.robot_a2 ? E.robot_a2 : E.robot) : null, P = {};
          Object.keys(Pn).forEach(function (q) { P[q] = Pn[q] + ((Px && Px[q] != null ? Px[q] : Pn[q]) - Pn[q]) * (Px ? exK : 0); });
          var lado = i ? 1 : -1, c = O[k];
          rob[k] = { cx: (i ? 491 : 51) + c.dx + T.mira.unidades * mira + P.dx, cy: 50.25 + c.dy + mY + P.dy, w: RB.w * P.w, h: RB.h * P.h * Math.max(RB.cerrado, ab * (1 - cierra)), r: RB.r, tapa: P.tapa, ang: P.ang, abajo: P.abajo, feliz: P.feliz, lado: lado, o: ver };
          e.sy *= Math.max(RB.cerrado, 1 - sm(kr / .22)); if (kr >= .22) e.o = 0;
        });
      }
    }
    if (m.acc) { m.dibuja *= (1 - va) * (1 - nzVa); }   // el accesorio de la M se va con la nariz: solo quedan los ojos
    m.mx = T.mira.unidades * .7 * mira;
    /* Quieta en su lugar (Juan, 7-dic-2026: «Alma debería permanecer en el centro lista para ser usada»): mirar de lado y
       las Microexpresiones del reposo (op.ex.reposo) son solo de los ojos; el cuerpo de la roca no se ladea ni brinca.
       Decisión 015 (docs/decisiones/015-inicio-quieto.md) */
    var exReposo = !!(op.ex && op.ex.reposo && op.ex.nombre === exN);
    if (E && exK > 0 && !rm && fase !== "saludo" && !exReposo) {   // el cuerpo acompaña la expresión, poquito
      var C = E.cuerpo || {}, ts = exT / 1000;
      if (C.salta) roca.dy -= C.salta * abs(sin(PI * (C.ritmo || 1) * ts)) * exK;
      if (C.tiembla) roca.rot += C.tiembla * sin(2 * PI * 7 * ts) * exK;
      if (C.mece) roca.rot += C.mece * sin(2 * PI * ts / 1.4) * exK;
      if (C.inclina) roca.rot += C.inclina * exK;
      if (C.baja) roca.dy += C.baja * exK;
      if (C.infla) { roca.sx += C.infla * exK; roca.sy += C.infla * exK; }
      if (C.encoge) { roca.sx -= C.encoge * exK; roca.sy -= C.encoge * exK; }
      if (C.respira) roca.sy += C.respira * sin(2 * PI * ts / 2.6) * exK;
    }
    if (fase === "lisa") { L.m.o = 0; }
    /* La cara ya formada (op.formada: las demás aperturas del día, rocaCaraHoy): solo los ojos redondos; ni logo, ni
       nariz, ni la M. */
    if (op.formada) { L.a1.o = L.a2.o = L.l.o = L.m.o = 0; m.lineas = m.dibuja = 0; m.vuela = 0; m.acc = null; }
    /* Sin sol al iniciar (Juan, 5-dic-2026: «nunca iniciemos con Alma haciendo un sol»): la expresión del saludo es solo
       de los ojos; nunca pinta la roca de amarillo con luz y destellos. Decisión 009 (docs/decisiones/009-inicio-sin-sol.md) */
    return { fase: fase, u: u, letras: L, m: m, roca: roca, ojos: rob, ex: exN ? { nombre: exN, k: exK, t: exT, solo: fase === "saludo" || !!(op.ex && op.ex.solo && op.ex.nombre === exN), marcas: !!(op.ex && op.ex.marcas && op.ex.nombre === exN && fase !== "saludo") } : null };
  }
  /* El trazo de un ojo de robot (rocaCaraPose → ojos.a1/a2): rectángulo redondeado cortado por sus párpados, en unidades
     del logo. Arriba: el borde redondeado o la tapa (con su giro, + baja el lado de afuera); abajo: el borde, la tapa de
     abajo o el arco feliz. */
  function rocaOjoPath(o, n) {
    n = n || 24;
    var hw = Math.max(.5, o.w / 2), hh = Math.max(.25, o.h / 2), r = Math.min(o.r, hw, hh), tg = Math.tan((o.ang || 0) * Math.PI / 180), top = [], bot = [];
    var borde = function (x) { var ax = Math.abs(x) - (hw - r); return -hh + (ax > 0 ? r - Math.sqrt(Math.max(0, r * r - ax * ax)) : 0); };
    for (var i = 0; i <= n; i++) {
      var x = -hw + 2 * hw * i / n, b = borde(x), t = b, bo = -b;
      if (o.tapa > 0 || o.ang) t = Math.max(t, -hh + 2 * hh * (o.tapa || 0) + tg * x * o.lado);
      if (o.abajo > 0) bo = Math.min(bo, hh - 2 * hh * o.abajo);
      if (o.feliz > 0) bo = Math.min(bo, hh - o.feliz * 1.5 * hh * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / hw, 2.2)), .7));
      if (bo < t) { var mi = (t + bo) / 2; t = bo = mi; }
      top.push((o.cx + x).toFixed(2) + " " + (o.cy + t).toFixed(2)); bot.push((o.cx + x).toFixed(2) + " " + (o.cy + bo).toFixed(2));
    }
    return "M" + top.join("L") + "L" + bot.reverse().join("L") + "Z";
  }
  function rocaMarcas(lista, t, k, T, rm) {
    var out = [], PI = Math.PI, sin = Math.sin, MK = T.marcas || {};
    if (!(k > 0)) return out;
    (lista || []).forEach(function (n) {
      var M = MK[n]; if (!M) return;
      M.copias.forEach(function (c, i) {
        var ph = rm ? .5 : ((t / M.ciclo_ms + (c[3] || 0)) % 1 + 1) % 1, x = c[0], y = c[1], sc = c[2], rot = c[4] || 0, o = k, w = sin(PI * ph);
        switch (M.mov) {
          case "brilla": sc *= .45 + .65 * w; rot += 40 * ph; break;
          case "resbala": y += 7 * ph; o *= Math.min(1, (1 - ph) * 4); break;
          case "cae": y += 26 * ph; o *= 1 - ph * ph; sc *= .8 + .3 * ph; break;
          case "late": sc *= 1 + .22 * w; break;
          case "sube": y -= 14 * ph; sc *= .7 + .5 * ph; o *= w; break;
          case "flota": y -= 3 * sin(2 * PI * ph); o *= .75 + .25 * w; break;
          case "gira": rot += 360 * ph; break;
          case "tiembla": x += 1.2 * sin(2 * PI * ph * 2); break;
          case "baja": sc *= .6 + .4 * Math.min(1, ph * 2); o *= .5 + .5 * w; break;
          case "sale": x += 10 * ph; y += 5 * ph; sc *= .6 + .7 * ph; o *= 1 - ph; break;
          case "brinca": y -= 4 * Math.abs(sin(2 * PI * ph)); break;
          case "rafaga": sc *= .9 + .2 * w; o *= .4 + .6 * w; break;
        }
        out.push({ key: n + i, d: M.d, f: M.relleno, s: M.trazo, w: M.grosor, x: x, y: y, sc: sc, rot: rot, o: Math.max(0, Math.min(1, o)) });
      });
    });
    return out;
  }
  function rocaBrilloMezcla(L, color, tine) {
    var hx = function (c) { c = String(c || "").replace("#", ""); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; };
    var k = color && /^#?[0-9a-f]{6}$/i.test(color) ? Math.max(0, Math.min(1, +tine || 0)) : 0, c = k ? hx(color) : null;
    var tn = function (h, f) { var a = hx(h); return (f > 0 ? a.map(function (v, i) { return Math.round(v + (c[i] - v) * f); }) : a).join(","); };
    return L.nucleo.map(function (h) { return tn(h, k * (L.tine_nucleo == null ? 1 : L.tine_nucleo)); }).concat(L.tinte.map(function (h) { return tn(h, k); }));
  }
  function rocaHaloEx(base, colores, k) {
    var hx = function (c) { c = c.replace("#", ""); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; };
    var mezcla = function (a, b, t) { a = hx(a); b = hx(b); return "#" + a.map(function (v, i) { var x = Math.round(v + (b[i] - v) * t); return (x < 16 ? "0" : "") + x.toString(16); }).join(""); };
    var en = function (p) { var n = colores.length - 1, f = p * n, i = Math.min(n - 1, Math.floor(f)); return mezcla(colores[i], colores[i + 1], f - i); };
    k = Math.max(0, Math.min(1, k));
    return base.map(function (s) { return [mezcla(s[0], en(s[1]), k), s[1]]; });
  }
  /* El halo oficial teñido (pura; Juan, 4-dic-2026: un solo halo): base = las paradas de su estado ([[#hex, en]…]); capas = las
     fuentes que lo tiñen, en orden (la última queda encima): [{ colores: [#hex…] o paradas de un halo, tine: 0…1 }]. Sin
     tinte devuelve la base tal cual. */
  function rocaHaloMezcla(base, capas) {
    return (capas || []).reduce(function (h, c) {
      var col = c && c.colores ? c.colores.map(function (x) { return Array.isArray(x) ? x[0] : x; }).filter(function (x) { return /^#[0-9a-f]{6}$/i.test(x); }) : [], k = c ? Math.max(0, Math.min(1, +c.tine || 0)) : 0;
      if (!col.length || !(k > 0)) return h;
      return rocaHaloEx(h, col.length > 1 ? col : [col[0], col[0]], k);
    }, base);
  }
  /* ── LOS GESTOS DE LA ROCA (Hub #1209 T3; docs/specs/roca-lenguaje-corporal.md §5-§6). Gestos cortos sobre el cuerpo, sin
     moverse de su punto, leídos en el teléfono de lo que se dice (sin IA ni red). Funciones puras (las prueba
     .github/roca-gestos.js); el cableado es gestoOye/gestoPon/gestoPaso, junto al viaje:
       · rocaGesto(texto, quien): «saluda», «escucha», «piensa», «pregunta», «alegra», «seria», «nopudo», «listo» o null.
         quien = "ai" (Alma) o "persona": cuando la persona habla, escucha. De Alma: no pudo gana; luego el saludo al
         empezar, la buena noticia, el «listo», el «déjame revisar», la pregunta (termina en ?) y el tema serio (rocaTema).
         Al despedirse, ninguno: vuelve a casa (rocaDespedida).
       · rocaGestoCurva(k, t, o): el gesto k en t (0…1): { dx, dy, rot (grados), sx, sy, luz, flote }; empieza y termina en
         neutro (0, 0, 0, 1, 1, 0, 1). o = ROCA.gestos[k] (más o.k: cuánto crece con la roca). flote: cuánto flota mientras.
       · rocaReacSale(k, energia, rm, gif, G): si el gesto lleva su reacción (la tarjetita con una palabra y un color): solo
         con energía ≥ G.reaccion.energia_min o en los de G.reaccion.siempre (no pudo); nunca con reducir movimiento ni con
         un GIF a la vista.
       · rocaReacLugar(c, r, w, h, A, evitar, hueco): dónde va la reacción (su centro): aparte, hacia adentro de la
         pantalla, a hueco px o más del borde de la roca (c, r) y de cada caja de evitar (el subtítulo), entera dentro
         de A; null si no cabe en ningún lado.
       · rocaReacToca(p, w, h, c, r, evitar, hueco): si la reacción en p tapa la roca o algo de evitar. ── */
  function rocaGesto(texto, quien) {
    var crudo = String(texto == null ? "" : texto).trim();
    if (!crudo || /^[\s.…]*$/.test(crudo)) return null;
    if (quien !== "ai") return "escucha";
    var s = " " + crudo.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ") + " ";
    if (rocaDespedida(crudo)) return null;   // al despedirse vuelve a casa (el viaje): sin gesto
    if (/\bno (pude|puedo|pudimos|logre|logramos|encontre|encontramos|consegui|conseguimos|se pudo|fue posible|me fue posible|contesto|contestaron|respondio|respondieron|funciono|salio)\b|\bhubo un (error|fallo)\b|\bme (dio|salio) (un )?error\b|\bno tengo acceso\b/.test(s)) return "nopudo";
    if (/^\s*[¡¿"«(]*\s*(hola|buen(os|as) (dias|tardes|noches)|bienvenid[oa]s?|que gusto (verte|saludarte|escucharte))\b/.test(s)) return "saluda";
    if (/\b(que bien|que bueno|que alegria|me alegra|excelente|felicidades|felicitaciones|enhorabuena|buenas noticias|buena noticia|genial|maravillos[oa]|fantastic[oa])\b/.test(s)) return "alegra";
    if (/(^|[.!¡;:,])\s*(listo|lista|hecho)\b(?![^.!?]*\?)|\btodo listo\b|\bya (quedo|quedaron|esta listo|esta lista|esta hecho|lo (hice|envie|mande|agende|programe|guarde|anote|reserve|cambie))\b|\bquedo (listo|lista|agendad[oa]|programad[oa]|guardad[oa])\b/.test(s)) return "listo";
    if (/\b(dejame|dejeme|permiteme|permitame) (ver|revisar|buscar|checar|chequear|pensar|consultar|mirar|confirmar|verificar)\b|\b(dame )?un (momento|momentito|segundo|segundito)\b|\b(estoy|voy a) (revisar|revisando|buscar|buscando|consultar|consultando|checar|checando|verificar|verificando)\b/.test(s)) return "piensa";
    if (/\?\s*["»”')\]]*\s*$/.test(crudo)) return "pregunta";
    return rocaTema(crudo) === "serio" ? "seria" : null;
  }
  function rocaGestoCurva(k, t, o) {
    o = o || {}; t = +t || 0;
    var N = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, luz: 0, flote: 1 };
    if (t <= 0 || t >= 1) return N;
    var v = function (key, def) { return o[key] != null ? +o[key] : def; }, lis = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    var L = v("luz", .3), F = 1 - v("flote", 1), z = [0, 0, 0, 0, 0, 0, 0, 0];
    /* Momentos clave [t, dx, dy, giro, Δsx, Δsy, luz, cuánto deja de flotar], suaves entre uno y otro; empiezan y terminan en 0. */
    var GC = {
      /* Saluda: brinquito y se inclina a un lado y al otro; luz cálida, un destello. */
      saluda: function () { var A = v("alto", 10), I = v("inclina", 8); return [[.3, 0, -A, -I, 0, 0, L, 0], [.6, 0, -A * .4, I, 0, 0, L * .6, 0]]; },
      /* Escucha: se inclina hacia la persona, se asienta un poco y flota más lento; luz suave. */
      escucha: function () { var B = v("baja", 3), I = v("inclina", 4), E = v("estira", .02); return [[.3, 0, B, I, E, -E, L, F], [.8, 0, B, I, E, -E, L, F]]; },
      /* Piensa: gira a un lado y al otro, como escaneando; la luz late. */
      piensa: function () { var G = v("gira", 9); return [[.2, 0, 0, -G, 0, 0, L, 0], [.45, 0, 0, G, 0, 0, L * .4, 0], [.7, 0, 0, -G, 0, 0, L, 0]]; },
      /* Pregunta: se ladea y se estira, curiosa; la luz se aviva. */
      pregunta: function () { var I = v("inclina", 12), E = v("estira", .08), S = v("sube", 3); return [[.3, 0, -S, I, -E * .5, E, L, 0], [.75, 0, -S, I, -E * .5, E, L, 0]]; },
      /* Se alegra: dos brinquitos con aplaste. */
      alegra: function () { var A = v("alto", 14), P = v("aplasta", .12); return [[.12, 0, 0, 0, P, -P, L * .5, 0], [.3, 0, -A, 0, -P * .66, P * .8, L, 0], [.48, 0, 0, 0, P, -P * .9, L * .8, 0], [.66, 0, -A * .64, 0, -P * .4, P * .5, L * .7, 0], [.84, 0, 0, 0, P * .5, -P * .5, L * .4, 0]]; },
      /* Seria: se asienta y casi no flota; luz baja. */
      seria: function () { var B = v("baja", 4), P = v("aplasta", .03); return [[.25, 0, B, 0, P, -P, L, F], [.85, 0, B, 0, P, -P, L, F]]; },
      /* No pudo: sacude a los lados y se encoge. */
      nopudo: function () { var S = v("sacude", 5), I = v("inclina", 4), B = v("baja", 3), C = v("encoge", .05); return [[.15, -S, 0, -I, 0, 0, L, 0], [.3, S, 0, I, 0, 0, L, 0], [.45, -S * .8, 0, -I * .75, 0, 0, L, 0], [.6, S * .6, 0, 0, 0, 0, L * .8, 0], [.8, 0, B, 0, -C * .4, -C, L * .5, 0]]; },
      /* Listo: asiente una vez; luz, un destello. */
      listo: function () { var B = v("baja", 4), S = v("sube", 2), P = v("aplasta", .04); return [[.35, 0, B, 0, P * .75, -P, L, 0], [.7, 0, -S, 0, 0, 0, L * .5, 0]]; }
    };
    if (!GC[k]) return N;
    var M = [z].concat(GC[k](), [[1, 0, 0, 0, 0, 0, 0, 0]]), j = 1;
    while (j < M.length - 1 && t > M[j][0]) j++;
    var a = M[j - 1], b = M[j], u = lis((t - a[0]) / (b[0] - a[0])), m = function (i) { return a[i] + (b[i] - a[i]) * u; }, s = v("k", 1);
    return { dx: m(1) * s, dy: m(2) * s, rot: m(3), sx: 1 + m(4), sy: 1 + m(5), luz: m(6), flote: 1 - m(7) };
  }
  function rocaReacSale(k, energia, rm, gif, G) {
    var R = G && G.reaccion, g = G && G[k];
    if (rm || gif || !R || !g || !g.palabra) return false;
    return (+energia || 0) >= R.energia_min || (R.siempre || []).indexOf(k) >= 0;
  }
  function rocaReacToca(p, w, h, c, r, evitar, hueco) {
    var x0 = p.x - w / 2, x1 = p.x + w / 2, y0 = p.y - h / 2, y1 = p.y + h / 2;
    var qx = Math.max(x0, Math.min(c.x, x1)), qy = Math.max(y0, Math.min(c.y, y1));
    if (Math.hypot(c.x - qx, c.y - qy) < r + hueco) return true;   // la roca y su hueco
    return (evitar || []).some(function (e) { return e && x0 < e.r + hueco && x1 > e.l - hueco && y0 < e.b + hueco && y1 > e.t - hueco; });
  }
  function rocaReacLugar(c, r, w, h, A, evitar, hueco) {
    var mx = (A.l + A.r) / 2, my = (A.t + A.b) / 2, ux = mx - c.x, uy = my - c.y, L = Math.hypot(ux, uy), m = 8;
    if (L < Math.max(20, r)) { ux = .6; uy = -.8; L = 1; }   // al centro (el centro de la pantalla bajo la roca): arriba a la derecha; abajo va el subtítulo
    var a0 = Math.atan2(uy / L, ux / L), giros = [0, -45, 45, -90, 90, -135, 135, 180];
    for (var i = 0; i < giros.length; i++) {
      var an = a0 + giros[i] * Math.PI / 180, dx = Math.cos(an), dy = Math.sin(an), d = r + hueco + 2 + w / 2 * Math.abs(dx) + h / 2 * Math.abs(dy);
      var p = { x: Math.max(A.l + w / 2 + m, Math.min(A.r - w / 2 - m, c.x + dx * d)), y: Math.max(A.t + h / 2 + m, Math.min(A.b - h / 2 - m, c.y + dy * d)) };
      if (A.r - A.l < w + 2 * m || A.b - A.t < h + 2 * m) return null;
      if (!rocaReacToca(p, w, h, c, r, evitar, hueco)) return p;
    }
    return null;
  }
  /* ── LOS AVISOS DEL HALO (Hub #1209 T4; docs/specs/roca-lenguaje-corporal.md §6 bis). La roca avisa desde su halo que hay
     algo (suave, importante, urgente o de Claudio), sin sonido ni vibración. Qué dato enciende cada aviso lo decide otra
     parte (la jornada de Alma, #1036, u otra): aquí solo el cómo se ve. Funciones puras (las prueba .github/roca-avisos.js);
     el cableado es avisoPon/avisoPaso/avisoPinta, junto al bucle de la piedra:
       · rocaAvisoGana(lista, orden): el aviso que se muestra (uno solo): el primero de orden que esté en lista; null si
         ninguno. lista: niveles o { nivel }; orden = ROCA.avisos.orden (urgente > importante > claudio > suave).
       · rocaAvisoCurva(nivel, t, rm, A): el aviso en t (segundos desde que se ve): { luz, halo, tinte }. Un respiro suave
         (1 − cos) / 2 de periodo A[nivel].periodo_s (nunca más de 3 por segundo); con reducir movimiento (rm), fijo en
         A[nivel].reducir: un cambio de luz y color sin pulso. A = ROCA.avisos; un nivel que no existe, todo en 0.
       · rocaAvisoDeDatos(pend, noti, visto, orden): qué aviso enciende lo que llega a Pendientes y a Notificaciones (Juan,
         3-dic-2026: «las notificaciones también deben animar el botón roca»); null si nada. Solo lo nuevo desde que miraste:
         en Pendientes, lo que no estaba la última vez que la abriste (visto.pend: sus ids; lo de Claude no trae hora); en
         Notificaciones, lo que llegó después (visto.noti: la hora, la misma del número de la campana). Cada cosa da un nivel:
           nivel 1 (urgente, avisoNivel_ del Hub) → urgente · lo de Claude o Claudio (fuente claude, pr o proyecto) → claudio ·
           lo demás de Pendientes, o un aviso que pide algo de ti (pendiente o nivel 2) → importante · lo demás → suave.
         Lo que Alma está vigilando no enciende nada (no espera tu sí). Gana uno (rocaAvisoGana). ── */
  function rocaAvisoGana(lista, orden) {
    orden = orden || ["urgente", "importante", "claudio", "suave"];
    var hay = (lista || []).map(function (x) { return x && typeof x === "object" ? x.nivel : x; });
    for (var i = 0; i < orden.length; i++) if (hay.indexOf(orden[i]) >= 0) return orden[i];
    return null;
  }
  function rocaAvisoDeDatos(pend, noti, visto, orden) {
    visto = visto || {};
    var vp = Array.isArray(visto.pend) ? visto.pend.map(String) : [], vn = +visto.noti || 0, hay = [];
    var deClaude = function (x) { return /^(claude|pr|proyecto)$/.test(String(x.fuente || "")); };
    (Array.isArray(pend) ? pend : []).forEach(function (x) {
      if (!x || x.fuente === "vigilancia" || vp.indexOf(String(x.id)) >= 0) return;
      hay.push(+x.nivel === 1 ? "urgente" : deClaude(x) ? "claudio" : "importante");
    });
    (Array.isArray(noti) ? noti : []).forEach(function (x) {
      if (!x || !(+x.ts > vn)) return;
      hay.push(+x.nivel === 1 ? "urgente" : deClaude(x) ? "claudio" : x.pendiente || +x.nivel === 2 ? "importante" : "suave");
    });
    return rocaAvisoGana(hay, orden);
  }
  function rocaAvisoCurva(nivel, t, rm, A) {
    var o = A && Object.prototype.hasOwnProperty.call(A, nivel) && A[nivel] && A[nivel].periodo_s ? A[nivel] : null;
    if (!o) return { luz: 0, halo: 0, tinte: 0 };
    var per = Math.max(1 / 3, +o.periodo_s), w = rm ? Math.max(0, Math.min(1, +o.reducir || 0)) : (1 - Math.cos(2 * Math.PI * Math.max(0, +t || 0) / per)) / 2;
    return { luz: +o.luz * (.5 + .5 * w), halo: +o.opacidad + Math.min(.6, +o.amplitud) * w, tinte: +o.tinte };
  }
  /* ── EL RITMO DE ALMA (Juan, 4-dic-2026; ROCA.ritmo). La ÚNICA función que dice qué tan rápido se mueve la roca: k es la
     velocidad de su reloj (rocaAhora, el cableado), y todos sus movimientos (viajes, gestos, siesta, cara, escenas de la
     apertura y la caída de los botones) duran su tiempo de los tokens ÷ k. Nadie más multiplica tiempos (lo revisa
     .github/ritmo-roca.js). e: { rm, ex (la expresión o el gesto que tiene puesto), aviso (el Aviso del halo que gana),
     urgente_min (minutos del aviso urgente más viejo sin atender), dicho (la persona dijo «esto es urgente») }.
     → { k, nivel: "calma" | "importante" | "urgente" | "super", estilo: el estilo de viaje que toma sola (Súper urgente:
     Carril) o null }. Con reducir movimiento, siempre la base: sin cambios de velocidad. ── */
  function rocaRitmo(e, T) {
    e = e || {}; T = T || {};
    var base = +T.base || 1, lo = Math.min(base, +T.min || base), hi = Math.max(base, +T.tope || base), S = T.super || {}, A = T.avisos || {};
    if (e.rm) return { k: base, nivel: "calma", estilo: null };
    if (e.dicho || (e.aviso === "urgente" && +e.urgente_min >= (+S.min_sin_atender || Infinity))) return { k: Math.min(hi, +S.k || hi), nivel: "super", estilo: S.estilo || null };
    var nivel = e.aviso === "urgente" || e.aviso === "importante" ? e.aviso : "calma";
    var k = (nivel === "calma" ? base : +A[nivel] || base) * (+((T.animo || {})[e.ex]) || 1);
    return { k: Math.max(lo, Math.min(hi, k)), nivel: nivel, estilo: null };
  }
  /* ¿La persona dijo la frase de Súper urgente (ROCA.ritmo.super.frase: «esto es urgente»)? Sin tildes ni mayúsculas. */
  function rocaUrgenteDicho(texto, T) {
    var f = T && T.super && T.super.frase, n = function (x) { return " " + String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim() + " "; };
    return !!f && n(texto).indexOf(n(f)) >= 0;
  }
  /* La apertura del inicio (ROCA.apertura): n, cuántas van (lo guardado en sa_alma_apertura_n), y e, cómo es esta
     ({ rm, escondida, conversacion, logo, urgente }) → { cuenta, n (lo que se guarda), escena (null = la caída normal) }.
     Las que no pueden llevar escena no cuentan (reducir movimiento, la página escondida, la conversación o el chat, un aviso
     urgente y la apertura con el logo ΛLMΛ, la primera del día). De las que cuentan, 4 normales y la 5.ª (T.cada) juguetona,
     estricto; las juguetonas rotan por T.escenas (Atorado → Perdido → Pelea). Alma tranquila (Juan, 5-dic-2026: las mini
     animaciones solo al tocar un espacio vacío o en la siesta): sin T.al_abrir ninguna cuenta y nunca hay escena al abrir. */
  function rocaApertura(n, e, T) {
    e = e || {}; T = T || {}; var L = T.escenas || [], cada = Math.max(2, Math.round(+T.cada) || 5);
    n = Math.max(0, Math.floor(+n) || 0);
    if (T.al_abrir !== true || e.rm || e.escondida || e.conversacion || e.logo || e.urgente || !L.length) return { cuenta: false, n: n, escena: null };
    var m = n % (cada * L.length) + 1;
    return { cuenta: true, n: m, escena: m % cada === 0 ? L[(m / cada - 1) % L.length] : null };
  }
  /* Cómo entran los botones (ROCA.apertura.estilos; Juan, 7-dic-2026: «3 o 4 aperturas alternativas»). La única que elige:
     rocaAperturaEstilo(azar, T, rm, fijo, antes, hace) → el estilo de esta apertura: fijo si es uno de T.estilos.lista
     (?apertura=<id> o el favorito guardado en sa_alma_apertura_estilo); si la apertura anterior fue hace (ms) ≤
     T.estilos.reabrir.ms, T.estilos.reabrir.estilo (Juan, 7-dic-2026: «B debe usarse cuando el app se está reabriendo
     5 min o menos desde la última apertura»); si no, al azar con los pesos de T.estilos.pesos (Juan, 7-dic-2026: «La que
     sale más será E [Globo]. Luego C [Flotan] como segunda»), sin repetir antes (el de la vez anterior) salvo los de
     T.estilos.repite. azar: un número de 0 a 1 (Math.random en la página; fijo en la revisión). Con reducir movimiento,
     siempre "aparece" (y AlmaFisica no anima nada). Los movimientos son de js/alma-fisica.js (ENTRADA).
     Decisión 015 (docs/decisiones/015-inicio-quieto.md) */
  function rocaAperturaEstilo(azar, T, rm, fijo, antes, hace) {
    var S = T && T.estilos, L = S && S.lista && S.lista.length ? S.lista : ["cae"], P = S && S.pesos, R = S && S.repite || [], RA = S && S.reabrir;
    if (rm) return L.indexOf("aparece") >= 0 ? "aparece" : L[0];
    if (typeof fijo === "string" && L.indexOf(fijo) >= 0) return fijo;
    if (RA && L.indexOf(RA.estilo) >= 0 && typeof hace === "number" && hace >= 0 && hace <= RA.ms) return RA.estilo;
    var pe = L.map(function (k) { var p = P ? +P[k] : 1; return !(p > 0) || (k === antes && R.indexOf(k) < 0) ? 0 : p; });
    var tot = pe.reduce(function (a, b) { return a + b; }, 0); if (!(tot > 0)) return L[0];
    var x = (azar >= 0 && azar < 1 ? +azar : 0) * tot;
    for (var i = 0; i < L.length; i++) { if (pe[i] > 0 && (x -= pe[i]) < 0) return L[i]; }
    for (i = L.length - 1; i >= 0; i--) if (pe[i] > 0) return L[i];
    return L[0];
  }
  /* ── LOS INVITADOS DEL MES (Hub #1209 T5; docs/specs/roca-lenguaje-corporal.md §4 bis). A veces, en la conversación, la roca
     viaja con el movimiento de un invitado: uno por llamada como mucho, sutil y sin sonido; completo solo en «Probar la roca».
     Nombres neutros y un objeto propio como pista (nunca un personaje). Funciones puras (las prueba .github/roca-invitados.js);
     IV = ROCA.invitados. Las trayectorias van en la tabla TR de rocaTrayecto; el cableado es viajeIr/invPista y rocaProbar:
       · rocaInvitadosDelMes(mes, IV): los invitados del mes (1-12): los de la temporada (IV.temporada[mes]) más el robot del
         mes (IV.robots[(mes − 1) % 4]), hasta IV.max. Diciembre: Noel, Duende, Gruñón y Gigante; los demás meses, solo el robot.
       · rocaPesosDia(mes, dia, IV): cuánto sale cada uno ese día ({ noel, duende, grunon, robot }); {} si el mes no tiene pesos.
       · rocaInvitadoHoy(fecha, azar, IV): el invitado de ese día, al azar según los pesos; null si no hay ninguno.
       · rocaInvitadoSale(usado, energia, tema, rm, azar, IV): si este viaje lleva al invitado: nunca si ya salió en la llamada
         (usado) ni con reducir movimiento (rm); solo con los temas de IV.temas (general), energía ≥ IV.energia_min y azar < IV.prob. ── */
  function rocaInvitadosDelMes(mes, IV) {
    IV = IV || {}; var m = Math.round(+mes); if (!(m >= 1 && m <= 12)) return [];
    var R = IV.robots || [], tem = (IV.temporada && IV.temporada[m]) || [], rob = R.length ? R[(m - 1) % R.length] : null;
    return tem.concat(rob ? [rob] : []).filter(function (k, i, a) { return a.indexOf(k) === i; }).slice(0, IV.max || 4);
  }
  function rocaPesosDia(mes, dia, IV) {
    var P = IV && IV.pesos && IV.pesos[Math.round(+mes)], d0 = Math.round(+dia) || 0;
    for (var i = 0; P && i < P.length; i++) {
      var r = P[i] || {}, ds = r.dias || [1, 31];
      if (d0 >= ds[0] && d0 <= ds[1]) { var o = {}; for (var q in r) if (q !== "dias") o[q] = Math.max(0, +r[q] || 0); return o; }
    }
    return {};
  }
  function rocaInvitadoHoy(fecha, azar, IV) {
    var f = fecha instanceof Date ? fecha : new Date(fecha), m = f.getMonth() + 1;
    if (!(m >= 1)) return null;
    var lista = rocaInvitadosDelMes(m, IV), p = rocaPesosDia(m, f.getDate(), IV), R = (IV && IV.robots) || [], tot = 0, i;
    var w = lista.map(function (k) { var x = R.indexOf(k) >= 0 ? p.robot : p[k]; return x == null ? 1 : x; });
    for (i = 0; i < w.length; i++) tot += w[i];
    if (!(tot > 0)) return null;
    var r = Math.max(0, Math.min(.999999, +azar || 0)) * tot, ult = null;
    for (i = 0; i < lista.length; i++) { if (w[i] > 0) ult = lista[i]; r -= w[i]; if (r < 0 && w[i] > 0) return lista[i]; }
    return ult;
  }
  function rocaInvitadoSale(usado, energia, tema, rm, azar, IV) {
    IV = IV || {}; var n = Math.max(0, Math.min(3, Math.round(+energia) || 0));
    return !usado && !rm && (IV.temas || ["general"]).indexOf(tema) >= 0 && n >= (IV.energia_min != null ? +IV.energia_min : 2) && +azar < (IV.prob != null ? +IV.prob : .6);
  }
  /* ── LA RUEDA DE LA ROCA (Hub #1209 T6; docs/specs/roca-lenguaje-corporal.md §1). Fuera de una llamada, mantener presionada
     la roca abre la rueda: deslizar el dedo resalta una opción y soltar la abre (soltar en el centro o fuera cierra sin
     hacer nada); soltar sin moverse la deja abierta para tocar una opción. En la llamada, mantener sigue minimizando. Funciones
     puras, sin nada de afuera (las prueba .github/roca-rueda.js); lo de afuera es ruedaAbre, ruedaMueve, ruedaSuelta y ruedaHaz:
       · rocaMantener(llamada, opciones): qué hace mantener presionada la roca: «llamada» (lo de hoy: minimizar o mover),
         «rueda» o, con una sola opción, «mover» (la roca se mueve como antes, sin rueda).
       · rocaRuedaOpciones(lugar, permisos, RU): la lista ordenada. lugar = { alma, app, mover }: Alma se abre aquí, estamos en
         la app de iPhone (hay puente) y la roca se puede mover; permisos = { principal, sin: [opciones que la página quita] }.
         Claudio y Creator, solo el principal; Maricarmen, solo el principal y solo en la app (es su voz local).
       · rocaRuedaGeometria(ancla, opciones, w, h, area, o, RU): dónde va cada opción. En «cc» la rueda completa; en las 8 del
         borde un abanico hacia adentro. o = { x, y, roca }: el centro de la roca y su radio. Devuelve { ancla, c, r, puntos }.
       · rocaRuedaElige(g, x, y, RU): la opción bajo el dedo (la geometría g), o null en el centro (zona muerta) o fuera. ── */
  function rocaMantener(llamada, opciones) {
    if (llamada) return "llamada";
    return opciones && opciones.length > 1 ? "rueda" : "mover";
  }
  function rocaRuedaOpciones(lugar, permisos, RU) {
    lugar = lugar || {}; permisos = permisos || {}; RU = RU || {};
    var orden = RU.orden || ["alma", "claudio", "maricarmen", "creator", "mover"], sin = permisos.sin || [], pr = !!permisos.principal;
    var puede = { alma: !!lugar.alma, claudio: pr, maricarmen: pr && !!lugar.app, creator: pr, mover: lugar.mover !== false };
    return orden.filter(function (k) { return puede[k] === true && sin.indexOf(k) < 0; });
  }
  function rocaRuedaGeometria(ancla, opciones, w, h, area, o, RU) {
    o = o || {}; RU = RU || {}; opciones = opciones || [];
    var A = area || { l: 0, t: 0, r: w, b: h }, n = opciones.length, M = RU.margen || {}, mx = M.lado != null ? M.lado : 34, mt = M.arriba != null ? M.arriba : 30, mb = M.abajo != null ? M.abajo : 46;
    var P8 = ["tl", "tc", "tr", "ml", "mr", "bl", "bc", "br"], borde = P8.indexOf(ancla) >= 0, a = borde ? ancla : "cc";
    var cx = o.x != null ? +o.x : a[1] === "l" ? A.l + 60 : a[1] === "r" ? A.r - 60 : (A.l + A.r) / 2;
    var cy = o.y != null ? +o.y : a[0] === "t" ? A.t + 60 : a[0] === "b" ? A.b - 60 : (A.t + A.b) / 2;
    var base = Math.max(RU.radio || 104, (+o.roca || 0) + (RU.aire != null ? RU.aire : 44)), sep = (RU.separa || 52) + 6, th, abre, r;
    var esquina = borde && a[0] !== "m" && a[1] !== "c";
    if (!borde) { th = -Math.PI / 2; abre = 2 * Math.PI; r = base; }
    else if (esquina) { var Q = RU.esquina || {}; th = Math.atan2(a[0] === "t" ? 1 : -1, a[1] === "l" ? 1 : -1); abre = Q.abre || 1.5; r = Math.max(Q.radio || 150, base); }
    else { th = a === "tc" ? Math.PI / 2 : a === "bc" ? -Math.PI / 2 : a === "ml" ? 0 : Math.PI; abre = (RU.borde && RU.borde.abre) || 2.6; r = base; }
    var paso = !borde ? abre / Math.max(1, n) : n > 1 ? abre / (n - 1) : 0;
    if (n > 1) r = Math.max(r, sep / (2 * Math.sin(Math.min(Math.PI, paso) / 2)));
    var puntos = opciones.map(function (k, i) {
      var t = borde ? th + (i - (n - 1) / 2) * paso : th + i * paso;
      var x = cx + r * Math.cos(t), y = cy + r * Math.sin(t);
      return { k: k, x: Math.max(A.l + mx, Math.min(A.r - mx, x)), y: Math.max(A.t + mt, Math.min(A.b - mb, y)) };
    });
    return { ancla: a, c: { x: cx, y: cy }, r: r, puntos: puntos };
  }
  function rocaRuedaElige(g, x, y, RU) {
    RU = RU || {}; if (!g || !g.c || !g.puntos || !g.puntos.length) return null;
    var d0 = Math.hypot(x - g.c.x, y - g.c.y), muerta = RU.muerta != null ? RU.muerta : 30, fuera = RU.fuera != null ? RU.fuera : 72;
    if (!(d0 >= muerta) || d0 > g.r + fuera) return null;
    var b = null, bd = 1e9;
    g.puntos.forEach(function (p) { var dd = Math.hypot(x - p.x, y - p.y); if (dd < bd) { bd = dd; b = p.k; } });
    return bd <= g.r * 0.9 + 10 ? b : null;
  }
  var areaCache = null;
  function areaSegura() {
    if (areaCache) return areaCache;
    var i = insets(), vv = w.visualViewport, ox = vv ? vv.offsetLeft || 0 : 0, oy = vv ? vv.offsetTop || 0 : 0;
    return (areaCache = { l: ox + i.l, t: oy + i.t, r: ox + VW() - i.r, b: oy + VH() - i.b });
  }
  /* Las paredes de verdad (Juan, 4-dic-2026: «Alma no está realmente rebotando en el borde de la pantalla, sino que
     tiene como un margen imaginario; que los márgenes se ajusten al dispositivo»): donde la roca choca, rebota o camina
     (el choque, la siesta). Los lados y el piso son el borde real de la pantalla visible (la rayita de inicio del iPhone
     es solo un dibujo encima); el techo es el borde de la barra de estado (la hora y la batería sí se ven) y, de lado,
     la muesca si el teléfono está acostado. Sin márgenes inventados: la roca toca con su borde visible, el anillo
     incluido (rocaRadioVisible). Los lugares donde descansa siguen en areaSegura. */
  function areaPared() {
    var i = insets(), vv = w.visualViewport, ox = vv ? vv.offsetLeft || 0 : 0, oy = vv ? vv.offsetTop || 0 : 0;
    return { l: ox + i.l, t: oy + i.t, r: ox + VW() - i.r, b: oy + VH() };
  }
  function medir() { insetCache = null; areaCache = null; }
  /* Ranuras: en algunas pantallas una de las 8 posiciones no es la esquina de la pantalla sino un lugar de la página.
     · La del botón de Alma del editor (data-sa-dock) reemplaza a la posición más cercana: soltar ahí = volver a encajarlo.
     · Un contenedor con data-sa-slot="tr" (p. ej. los botones del encabezado del Resumen) es la esquina superior derecha:
       el botón se acomoda al final de ese contenedor, a su tamaño normal, y empuja hacia la izquierda lo que había ahí. */
  var ptsCache = null;
  function anchorPt(a, raw) {
    if (!raw) {
      if (ptsCache && ptsCache[a]) return ptsCache[a];
      var da = dockAnchor(); if (da && da.a === a) return { x: da.x, y: da.y, dock: true };
      var sl = slotFor(a); if (sl) return { x: sl.r.right - slotW() / 2, y: sl.r.top + sl.r.height / 2, slot: true };
    }
    var q = rocaLugar(a, areaSegura(), 60 * K());
    return { x: q.x, y: q.y };
  }
  function dockAnchor() {
    if (!dock.el || !root) return null;
    var t = dockTarget(); if (!t) return null;
    var cx = t.r.left + t.r.width / 2, cy = t.r.top + t.r.height / 2, b = null, bd = 1e9;
    ANCH.forEach(function (a) { var p = anchorPt(a, true), dd = Math.hypot(p.x - cx, p.y - cy); if (dd < bd) { bd = dd; b = a; } });
    return b ? { a: b, x: cx, y: cy } : null;
  }
  function slotW() { return Math.round(74 * K()) + 10; }
  /* Con Alma en la isla de la app (Decisión 059) la ranura no guarda un hueco vacío. */
  function slotFor(a) {
    if (root && root.classList.contains("san-isla-app")) return null;
    var els = d.querySelectorAll('[data-sa-slot="' + a + '"]'), lim = Math.max(w.innerHeight, d.documentElement.clientHeight || 0);
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect(), cy = r.top + r.height / 2, sw = slotW();   // la roca va al final de la ranura: ahí tiene que caber entera
      if (r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < lim && rocaCabe({ left: r.right - sw, right: r.right, top: cy - sw / 2, bottom: cy + sw / 2 }, areaSegura()) && dockShown(els[i], r)) return { el: els[i], r: r };
    }
    return null;
  }
  var slotEl = null;
  function slotPush(el) {
    if (slotEl === el) return; slotPull();
    if (!el) return; slotEl = el; el.style.setProperty("--san-slot-w", slotW() + "px"); el.classList.add("san-slotted");
  }
  function slotPull() { if (slotEl) { slotEl.classList.remove("san-slotted"); slotEl = null; } }
  function armsFor(a) {
    if (a === "tc" || a === "bc") return [[-1, 0], [1, 0]];
    if (a === "ml" || a === "mr") return [[0, -1], [0, 1]];
    return [a[0] === "t" ? [0, 1] : [0, -1], a[1] === "l" ? [1, 0] : [-1, 0]];
  }
  function inward(a) { var x = a[1] === "l" ? 1 : a[1] === "r" ? -1 : 0, y = a[0] === "t" ? 1 : a[0] === "b" ? -1 : 0; if (a === "ml") { x = 1; y = 0; } if (a === "mr") { x = -1; y = 0; } var l = Math.hypot(x, y); return [x / l, y / l]; }
  function isCorner(a) { return a[0] !== "m" && a[1] !== "c"; }
  function fanGeo(a, n, armsOpen) {
    var v = inward(a), th = Math.atan2(v[1], v[0]), gap = 70, half, R, off = armsOpen ? 54 : 0;
    if (isCorner(a)) { gap = 76; if (armsOpen) off = 82; half = 46 * Math.PI / 180; R = Math.max(104, (n - 1) * gap / (2 * half)); }
    else { half = 72 * Math.PI / 180; R = Math.max(98, (n - 1) * gap / (2 * half)); }
    var pol = []; for (var j = 0; j < n; j++) { var t = n === 1 ? th : th - half + 2 * half * j / (n - 1); pol.push({ a: t, c: th, r: R, ox: v[0] * off, oy: v[1] * off }); }
    return { pol: pol, R: R };
  }

  /* ================= resortes ================= */
  function Spring(v) { this.x = v; this.v = 0; this.t = v; this.k = 200; this.c = 28; }
  Spring.prototype.to = function (t, resp, damp, vel) { if (RM) { resp = .2; damp = 1; } this.t = t; var wn = 2 * Math.PI / (resp || .42); this.k = wn * wn; this.c = 2 * (damp == null ? .75 : damp) * wn; if (vel != null) this.v = vel; kick(); };
  Spring.prototype.step = function (dt) { var f = -this.k * (this.x - this.t) - this.c * this.v; this.v += f * dt; this.x += this.v * dt; };
  Spring.prototype.rest = function (e) { return Math.abs(this.x - this.t) < e && Math.abs(this.v) < e * 8; };
  var springs = [], pend = [], running = false, last = 0;
  function S(v, big) { var s = new Spring(v); s.big = !!big; springs.push(s); return s; }
  function later(sp, t, ms, resp, damp, vel) { pend.push({ sp: sp, t: t, at: performance.now() + ms, r: resp, d: damp, v: vel }); kick(); }
  function cancelPend(list) { pend = pend.filter(function (p) { return list.indexOf(p.sp) < 0; }); }
  function kick() { if (!running && root) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    if (!root) { running = false; return; }
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    pend = pend.filter(function (p) { if (now >= p.at) { p.sp.to(p.t, p.r, p.d, p.v); return false; } return true; });
    var n = Math.max(1, Math.round(dt / (1 / 240))), h = dt / n; for (var i = 0; i < n; i++) springs.forEach(function (s) { s.step(h); });
    render();
    var busy = pend.length || springs.some(function (s) { return !s.rest(s.big ? .05 : .0008); });
    if (busy || dragging) requestAnimationFrame(tick); else { springs.forEach(function (s) { s.x = s.t; s.v = 0; }); render(); running = false; }
  }

  /* ================= almacenamiento compartido ================= */
  function dom() { return /(^|\.)spacioam\.com$/i.test(location.hostname) ? "; domain=.spacioam.com" : ""; }
  function getCk(k) { var m = d.cookie.match(new RegExp("(?:^|;\\s*)" + k + "=([^;]*)")); return m ? decodeURIComponent(m[1]) : null; }
  function setCk(k, v) { try { d.cookie = k + "=" + encodeURIComponent(v) + dom() + "; path=/; max-age=" + (365 * 86400) + "; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : ""); } catch (e) {} }
  function appBadge(k) { if (cfg && cfg.appBadges && typeof cfg.appBadges[k] === "number") return cfg.appBadges[k]; var m = d.cookie.match(new RegExp("(?:^|;\\s*)sa_noti_" + k + "=([^;]*)")); var n = m ? parseInt(String(m[1]).split(".")[0], 10) : 0; return isNaN(n) ? 0 : n; }

  /* ================= estado ================= */
  /* Un toque simple a la roca (Juan, 26-nov-2026: «si hacemos un tap, nos abre las opciones»). S = estado (1-4),
     enInicio = la pantalla actual es la de inicio de la app, hayItems = la app tiene opciones.
     Devuelve "s1" | "s2" | "inicio" | "nope". Nunca "hub": al Hub solo se sube con doble toque (saNavDoble).
     Lo prueba .github/roca-toque.js con la tabla de Juan; las etiquetas del centro (setCoreLbl) salen de aquí mismo. */
  function saNavToque(S, enInicio, hayItems) {
    if (S === 2 || S === 3) return "s1";
    if (S === 4) return "s2";
    if (hayItems) return "s2";
    return enInicio ? "nope" : "inicio";
  }
  /* Un doble toque a la roca en el estado 1 o 2 (Juan, 26-nov-2026: «el doble tap es el que debería ayudarnos a ir
     subiendo en la jerarquía: Hub → web app → las páginas dentro»). Sube un nivel: en una página que no es el inicio de la
     app → "inicio"; en el inicio de una web app de Spacio AM → "hub"; en el inicio del Hub (la cima) → "apps" (el abanico
     de apps); en el inicio de una app que no es de Spacio AM → "nope".
     Solo donde se miran las conversaciones → "conv", el abanico de conversaciones relevantes (#1102; Juan, 27-nov-2026:
     «solo debería funcionar cuando estemos dentro […] de la pestaña de Alma donde se miran las conversaciones. Si estamos
     en el bento box principal […] debería de mostrar directamente las apps»). donde = "app:pantalla" (dondeEstoy): la
     vista Alma del Hub, la Bandeja (alma/bandeja.html) y Conversaciones (alma/conversaciones.html). */
  function saNavDoble(enInicio, esHub, esSpacio, donde) {
    if (/^(hub:alma|alma:bandeja|alma:conversaciones)$/.test(donde || "")) return "conv";
    if (!enInicio) return "inicio";
    if (esHub) return "apps";
    return esSpacio ? "hub" : "nope";
  }
  /* ¿Esta carga es ABRIR la app? Sí al llegar de fuera (sin referencia, de otro dominio o de otra app en esta pestaña);
     no al recargar, al volver con «atrás» ni al pasar a otra página de la misma app (p. ej. Docs). */
  function saNavAbre(tipo, ref, origen, previa, app) {
    if (tipo === "reload" || tipo === "back_forward") return false;
    var mismo = false; try { mismo = !!ref && new URL(ref).origin === origen; } catch (e) {}
    return !mismo || previa !== app;
  }
  var cfg = null, root = null, st = { S: 1, anchor: "bc", fan: "apps" }, entrada = false;
  var px, py, arm, barS, zoom, navP = [], fanP = [], fanW = [], arms, geo = { pol: [], R: 0 };
  var E = {}, itemEls = [], fanEls = [], fanList = [], shown = [], overflow = [];
  var allowed = null, dragging = false;

  function build() {
    if (!d.getElementById("sa-nav-css")) { var s = d.createElement("style"); s.id = "sa-nav-css"; s.textContent = CSS; d.head.appendChild(s); }
    root = d.createElement("div"); root.id = "sa-nav-root"; root.className = "san-scope";
    root.innerHTML = '<div class="san-probe"></div><div class="san-scrim" aria-hidden="true"></div><div class="san-catch"></div><div class="san-dots" aria-hidden="true"></div>' +
      '<nav class="san-nav" aria-label="Navegación"><div class="san-arms"><div class="san-arm san-grain"></div><div class="san-arm san-grain"></div></div><div class="san-fan"></div><div class="san-items"></div>' +
      '<div class="san-abs san-core"><span class="san-body">' +
      '<button type="button" class="san-face" data-mode="idle" aria-label="Abrir menú" aria-expanded="false">' + piedraHTML("san-rock san-bt", ' aria-hidden="true"', "") +
      '<span class="san-g san-g-home">' + svg(P.home, 22) + '<span class="san-t"></span></span><span class="san-g san-g-x">' + SPARK + '<span class="san-t">Cerrar</span></span></button></span></div></nav>' +
      '<div class="san-ph" role="status"></div><div class="san-hint" role="note"><span><b>Toca</b> · opciones</span><span><b>Doble toque</b> · atrás (inicio → Hub)</span><span><b>Mantén</b> · mover y más (la rueda)</span></div>';
    d.body.appendChild(root);
    E.scrim = root.querySelector(".san-scrim"); E.probe = root.querySelector(".san-probe"); E.catch = root.querySelector(".san-catch"); E.dots = root.querySelector(".san-dots");
    E.nav = root.querySelector(".san-nav"); E.arms = root.querySelectorAll(".san-arm"); E.armsBox = root.querySelector(".san-arms"); E.fan = root.querySelector(".san-fan"); E.items = root.querySelector(".san-items");
    E.core = root.querySelector(".san-core"); E.face = root.querySelector(".san-face"); E.body = root.querySelector(".san-body"); E.lbl = root.querySelector(".san-g-home .san-t"); E.hint = root.querySelector(".san-hint"); E.ph = root.querySelector(".san-ph");
    E.bt = E.face.querySelector(".san-bt"); setTimeout(ojosPaso, 0);   // la piedra del botón: ahí se pinta el aviso del halo (avisoPinta)
    ANCH.forEach(function (a) { var s = d.createElement("span"); s.className = "san-dot"; s.dataset.a = a; E.dots.appendChild(s); });
    E.nav.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    E.nav.addEventListener("selectstart", function (e) { e.preventDefault(); });
    E.catch.addEventListener("pointerdown", function () { if (st.S === 3) setS(1); else if (st.S === 4) setS(2); });
    bindCore();
  }

  /* ================= botones ================= */
  function pressable(btn, fn) {
    btn.addEventListener("pointerdown", function () { btn.classList.add("pressed"); activity(); });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { btn.addEventListener(ev, function () { btn.classList.remove("pressed"); }); });
    btn.addEventListener("click", function (e) { e.stopPropagation(); fn(); });
  }
  function btnHtml(label, ic, badge, img) {
    return '<button type="button" class="san-btn san-grain" aria-label="' + esc(label) + (badge ? " · " + badge : "") + '">' + (img ? '<img alt="" src="' + img + '">' : icon(ic)) +
      '<span class="san-t">' + esc(label) + '</span>' + (badge ? '<span class="san-badge" aria-hidden="true">' + (badge > 99 ? "99+" : badge) + "</span>" : "") + "</button>";
  }
  function buildItems() {
    var items = cfg.items || [];
    /* hasta 4 directos; con más, 3 + «Más». La app puede fijar cuántos van directos (cfg.masDesde) */
    var lim = typeof cfg.masDesde === "number" ? cfg.masDesde : (items.length > 4 ? 3 : 4);
    if (items.length > lim) { shown = items.slice(0, lim).concat([{ k: "__more", l: "Más", icon: "more", badge: items.slice(lim).reduce(function (a, it) { return a + (it.badge || 0); }, 0) }]); overflow = items.slice(lim); }
    else { shown = items.slice(); overflow = []; }
    E.items.innerHTML = ""; itemEls = [];
    springs = springs.filter(function (s) { return navP.indexOf(s) < 0; }); navP = [];
    shown.forEach(function (it) {
      var el = d.createElement("div"); el.className = "san-abs san-item"; el.innerHTML = btnHtml(it.l, it.icon, it.badge);
      pressable(el.firstChild, function () {
        if (Date.now() - (el.firstChild._sub || 0) < 700) return;
        if (it.k === "__more") openFan("more"); else if (it.k === cfg.current && subDe(it.k)) openSub(it.k); else go(it.k);   // la pantalla actual: lo de adentro
      });
      subGesto(el.firstChild, it.k);
      E.items.appendChild(el); itemEls.push(el); navP.push(S(st.S === 2 || st.S === 4 ? 1 : 0));
    });
    markCurrent(); fitLabels();
  }
  /* ── Opciones de adentro (estado 2) ──
     Cada pantalla de la barra puede traer sus propias opciones: cfg.items[i].sub = [{ k, l, icon, badge }].
     Se abren en abanico, con la misma animación que las apps: tocar en la barra la opción de la pantalla actual, doble
     toque del anillo sobre la opción o, con el dedo, mantener la opción y deslizar hacia el centro de la pantalla.
     (El doble toque de la roca ya no: ahora sube un nivel, saNavDoble; mantener la roca la mueve.) */
  function subDe(k) { var it = (cfg.items || []).filter(function (x) { return x.k === k; })[0]; return it && it.sub && it.sub.length ? it : null; }
  function openSub(k) {
    activity();
    if (k === "__more") { openFan("more"); return true; }
    if (!subDe(k)) { nope(); return false; }
    if (st.S !== 2 && st.S !== 4) setS(2);
    openFan("sub:" + k);
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
    return true;
  }
  function subGesto(btn, k) {
    var p0 = null, hecho = false;
    btn.addEventListener("pointerdown", function (e) { p0 = [e.clientX, e.clientY]; hecho = false; try { btn.setPointerCapture(e.pointerId); } catch (x) {} });
    btn.addEventListener("pointermove", function (e) {
      if (!p0 || hecho) return;
      var v = inward(st.anchor), dx = e.clientX - p0[0], dy = e.clientY - p0[1], al = dx * v[0] + dy * v[1], cruz = Math.abs(dx * v[1] - dy * v[0]);
      if (al > 34 && cruz < al) { hecho = true; btn._sub = Date.now(); btn.classList.remove("pressed"); openSub(k); }
    });
    ["pointerup", "pointercancel"].forEach(function (ev) { btn.addEventListener(ev, function () { p0 = null; }); });
  }
  function buildFan(mode) {
    st.fan = mode;
    if (/^sub:/.test(mode)) {
      var padre = subDe(mode.slice(4)) || { sub: [] };
      fanList = padre.sub.map(function (o) { return { label: o.l, icon: o.icon || padre.icon, badge: o.badge, k: o.k, tap: function () { go(o.k); } }; });
    } else if (mode === "more") fanList = overflow.map(function (it) { return { label: it.l, icon: it.icon, badge: it.badge, k: it.k, tap: function () { go(it.k); } }; });
    else fanList = APPS.filter(function (a) { return a.k !== cfg.app && (!allowed || allowed.indexOf(a.k) >= 0); })
      .map(function (a) { return { label: a.n, img: HUB + "/assets/apps/glyph-" + a.k + ".webp", badge: appBadge(a.k), tap: function () { openApp(a); }, aria: "Abrir " + a.n + " · " + a.desc }; });
    E.fan.innerHTML = ""; fanEls = [];
    springs = springs.filter(function (s) { return fanP.indexOf(s) < 0 && fanW.indexOf(s) < 0; }); fanP = []; fanW = [];
    fanList.forEach(function (f) {
      var el = d.createElement("div"); el.className = "san-abs san-item san-fanb"; el.innerHTML = btnHtml(f.label, f.icon, f.badge, f.img);
      if (f.aria) el.firstChild.setAttribute("aria-label", f.aria);
      if (f.k && f.k === cfg.current) el.firstChild.setAttribute("aria-current", "page");
      pressable(el.firstChild, f.tap); E.fan.appendChild(el); fanEls.push(el); fanP.push(S(0)); fanW.push(S(0));
    });
    fitLabels();
  }
  function markCurrent() {
    var inOverflow = overflow.some(function (it) { return it.k === cfg.current; });
    itemEls.forEach(function (el, i) { var on = shown[i].k === cfg.current || (shown[i].k === "__more" && inOverflow); if (on) el.firstChild.setAttribute("aria-current", "page"); else el.firstChild.removeAttribute("aria-current"); });
  }
  /* una etiqueta larga se achica hasta caber dentro del círculo */
  function fitLabels() {
    if (!root) return;
    root.querySelectorAll(".san-btn .san-t").forEach(function (t) { t.style.fontSize = ""; var room = t.closest(".san-fanb") ? 46 : 43, wd = t.scrollWidth; if (wd > room) t.style.fontSize = Math.max(6.6, 8.6 * room / wd).toFixed(2) + "px"; });
  }

  /* ================= render ================= */
  function slotOf(i) { var a = i < 2 ? 0 : 1, s = i === 0 || i === 3 ? SLOT[1] : SLOT[0]; return { d: arms[a], s: s }; }
  /* Los botones de abajo se pintan contados desde el borde inferior (bottom:0): cuando la barra de Safari aparece o se
     esconde al hacer scroll, el navegador los mueve en el mismo cuadro, sin esperar a JavaScript. */
  var fbTop = 0, fbOn = false;
  function measureBottom() { if (E.probe) { var t = E.probe.getBoundingClientRect().top; if (t > 0) fbTop = t; } return fbTop; }
  function render() {
    if (!root) return;
    if (hosted) E.nav.style.transform = "scale(" + zoom.x.toFixed(4) + ")";
    else {
      if (!fbTop) measureBottom();
      var fb = fbTop > 0 && py.t > fbTop / 2;
      if (fb !== fbOn) { fbOn = fb; E.nav.style.top = fb ? "auto" : ""; E.nav.style.bottom = fb ? "0" : ""; }
      var q = dragging ? { x: px.x, y: py.x } : rocaEncaje(px.x, py.x, faceD() / 2, areaSegura());   // las 9 posiciones: nunca cortada
      E.nav.style.transform = "translate(" + q.x + "px," + (fb ? q.y - fbTop : q.y) + "px) scale(" + zoom.x.toFixed(4) + ")";
    }
    if (pullS && (pullS.x || pulling)) pullRender(); else if (pullS) pullClear();
    var bs = "scale(" + barS.x.toFixed(4) + ")"; E.armsBox.style.transform = bs; E.items.style.transform = bs;
    var h = T / 2, A0 = arms[0], A1 = arms[1], L0 = clamp(arm[0].x, h, ARM_L), L1 = clamp(arm[1].x, h, ARM_L), op = clamp(Math.max(arm[0].x, arm[1].x) / 24, 0, 1);
    if (A0[0] === -A1[0] && A0[1] === -A1[1]) {
      E.arms[0].style.cssText = A0[0] !== 0 ? "left:" + (-L0) + "px;top:" + (-h) + "px;width:" + (L0 + L1) + "px;height:" + T + "px;opacity:" + op
        : "left:" + (-h) + "px;top:" + (-L0) + "px;width:" + T + "px;height:" + (L0 + L1) + "px;opacity:" + op;
      E.arms[1].style.cssText = "display:none";
    } else for (var a = 0; a < 2; a++) {
      var L = a ? L1 : L0, dd = arms[a], l, t, wd, hh;
      if (dd[0] !== 0) { wd = L + h; hh = T; t = -h; l = dd[0] > 0 ? -h : -L; } else { wd = T; hh = L + h; l = -h; t = dd[1] > 0 ? -h : -L; }
      E.arms[a].style.cssText = "left:" + l + "px;top:" + t + "px;width:" + wd + "px;height:" + hh + "px;opacity:" + clamp(arm[a].x / 24, 0, 1);
    }
    itemEls.forEach(function (el, i) {
      var p = navP[i].x, o = slotOf(i), x = o.d[0] * o.s * p, y = o.d[1] * o.s * p;
      el.style.transform = "translate(" + x + "px," + y + "px) scale(" + (.45 + .55 * p) + ")"; el.style.opacity = clamp(p * 1.6 - .3, 0, 1);
      var dist = Math.max(1, Math.hypot(x, y)), b = el.firstChild;
      b.style.setProperty("--lx", (x / dist * 5).toFixed(2)); b.style.setProperty("--ly", (y / dist * 5).toFixed(2)); b.style.setProperty("--la", (clamp(1 - (dist - 70) / 130, 0, 1) * .32).toFixed(3));
      el.style.pointerEvents = p > .6 ? "auto" : "none";
    });
    fanEls.forEach(function (el, j) {
      var q = fanP[j].x, pl = geo.pol[j]; if (!pl) return;
      var u = clamp(q, 0, 1.2), ang = pl.c + (pl.a - pl.c) * clamp(u * u * (3 - 2 * Math.min(u, 1)), 0, 1.1), r = pl.r * q; ang += fanW[j].x;
      el.style.transform = "translate(" + (pl.ox * q + Math.cos(ang) * r) + "px," + (pl.oy * q + Math.sin(ang) * r) + "px) scale(" + (.4 + .6 * q) + ")";
      el.style.opacity = clamp(q * 1.5 - .2, 0, 1); el.style.pointerEvents = q > .6 ? "auto" : "none";
    });
    if (RD && RD.sp) ruedaPinta();   // la rueda A (burbujas): sus resortes van con los de siempre
  }

  /* ================= estados ================= */
  /* ================= encaje en el campo de texto =================
     Si la pantalla tiene un botón marcado con data-sa-dock (p. ej. «Mejorar con ALMA» del Hub), el menú se encaja ahí,
     a su tamaño. Mantener presionado lo saca a uno de los 8 puntos y vuelve a ser menú.
     Encajado (el nuevo chat, #304): 1 toque hace lo del botón encajado (Mejorar, o Redactar con ALMA si está vacío) y
     2 toques llaman a Alma o cuelgan. Enviar es solo el botón de enviar del editor; el triple toque ya no existe. */
  var dock = { on: false, el: null, out: false, gone: 0, ox: 0, oy: 0 };
  /* ¿Se ve de verdad? El Hub pinta la conversación anterior y la siguiente justo fuera del área visible (paginador
     vertical): su botón tiene tamaño y cae dentro de la pantalla, pero queda recortado por el contenedor. Se descarta
     cualquier botón cuyo centro quede fuera de un contenedor que recorta, o dentro de algo oculto o transparente. */
  function dockShown(el, r) {
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (var p = el.parentElement; p && p !== d.body && p !== d.documentElement; p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (cs.display === "none" || parseFloat(cs.opacity) < .05) return false;
      if (cs.overflowX !== "visible" || cs.overflowY !== "visible") {
        var pr = p.getBoundingClientRect();
        if (cx < pr.left || cx > pr.right || cy < pr.top || cy > pr.bottom) return false;
      }
    }
    return true;
  }
  /* Varias pantallas pueden tener su lugar para la roca (#304: el nuevo chat va en todos los cuadros). Gana, en orden:
     el del cuadro donde estás escribiendo, luego el de mayor data-sa-dock (una hoja encima usa "2"), luego el primero. */
  function dockTarget() {
    var els = d.querySelectorAll("[data-sa-dock]"); if (!els.length) return null;
    var ae = d.activeElement, escribe = ae && /^(TEXTAREA|INPUT)$/.test(ae.tagName) ? ae : null;
    var lim = Math.max(w.innerHeight, d.documentElement.clientHeight || 0), cand = [];
    /* Primero lo barato (tamaño y lugar en pantalla, prioridad); dockShown sube por todos los ancestros con
       getComputedStyle y es lo caro: se revisa solo en orden de prioridad hasta encontrar el primero que se ve
       (antes se revisaba en todos, varias veces por segundo, y la roca iba a tirones en el Hub). */
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect(); if (!(r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < lim && rocaCabe(r, areaSegura()))) continue;
      var p = (parseInt(els[i].getAttribute("data-sa-dock"), 10) || 1) * 10;
      if (escribe) for (var a = els[i].parentElement, k = 0; a && k < 5; a = a.parentElement, k++) if (a.contains(escribe)) { p += 100; break; }
      cand.push({ el: els[i], r: r, p: p, i: i });
    }
    cand.sort(function (x, y) { return y.p - x.p || x.i - y.i; });   // misma regla de antes: mayor prioridad y, si empatan, el primero
    for (var j = 0; j < cand.length; j++) if (dockShown(cand[j].el, cand[j].r)) return { el: cand[j].el, r: cand[j].r };
    return null;
  }
  /* El botón encajado vive DENTRO del botón real de la página: el navegador lo mantiene en su lugar al abrir una
     conversación, al hacer scroll o con el teclado, sin cálculos de coordenadas (en iPhone a veces quedaba arriba). */
  var hosted = false, hostKind = "";
  function hostIn() {
    if (hosted || !dock.on || !dock.el || !d.body.contains(dock.el)) return;
    var h = d.createElement("span"); h.className = "san-scope san-dockhost"; h.setAttribute("data-no-swipe", "1"); h.setAttribute("aria-hidden", "false");
    dock.el.classList.add("san-hosting"); dock.el.appendChild(h); h.appendChild(E.nav); dock.host = h; hosted = true; hostKind = "dock"; render();
  }
  /* En la ranura del encabezado: el botón vive dentro del contenedor (se mueve con la página, a su tamaño normal). */
  function slotIn(el) {
    if (hosted || !el || !d.body.contains(el)) return;
    var h = d.createElement("span"); h.className = "san-scope san-slothost"; h.setAttribute("data-no-swipe", "1"); h.style.right = (slotW() / 2) + "px";
    el.appendChild(h); h.appendChild(E.nav); dock.host = h; dock.hostEl = null; hosted = true; hostKind = "slot"; render();
  }
  function hostOut() {
    if (!hosted) return; hosted = false;
    var fr = E.face.getBoundingClientRect(), live = fr.width > 0 && d.body.contains(E.nav);
    root.appendChild(E.nav); fbOn = null;
    if (dock.host && dock.host.parentNode) dock.host.parentNode.removeChild(dock.host);
    if (dock.hostEl) dock.hostEl.classList.remove("san-hosting");
    dock.host = null; hostKind = "";
    if (live) { px.x = px.t = fr.left + fr.width / 2; py.x = py.t = fr.top + fr.height / 2; px.v = py.v = 0; }
    render(); kick();
  }
  function setDocked(on) {
    if (dock.on === on) return; if (!on) hostOut(); dock.on = on;
    d.body.classList.toggle("san-docked", on); root.classList.toggle("docked", on);
    if (on) { setS(1); E.scrim.style.opacity = "0"; setTimeout(function () { if (dock.on) dockTips(); }, 700); } else { if (E.rotD) E.rotD.parar(); E.scrim.style.opacity = ""; var p = anchorPt(st.anchor); px.to(p.x, .55, .8); py.to(p.y, .55, .8); zoom.to(K(), .55, .8); }
  }
  /* Hints que rotan: una burbuja a la vez, sin parar. 1 toque se queda más (8 s), 2 toques menos (6.5 s), 3 toques menos
     (5 s), y vuelve a empezar; entre una y otra, un respiro de .9 s (más lento: que se lean con calma). dondeFn: se llama antes de cada burbuja (por si el
     botón se movió). */
  function rotador(cont, textos, dondeFn) {
    cont.innerHTML = textos.map(function (t) { return "<span>" + t + "</span>"; }).join("");
    var DUR = [8000, 6500, 5000], i = -1, t = 0, on = false;
    function paso() {
      if (!on) return;
      var L = cont.children; for (var k = 0; k < L.length; k++) L[k].classList.remove("on");
      i = (i + 1) % L.length; var s = L[i];
      t = setTimeout(function () { if (!on) return; if (dondeFn) dondeFn(); s.classList.add("on"); t = setTimeout(paso, DUR[i % DUR.length]); }, 900);
    }
    return { andar: function () { if (on) return; on = true; i = -1; paso(); },
      parar: function () { on = false; clearTimeout(t); for (var k = 0; k < cont.children.length; k++) cont.children[k].classList.remove("on"); },
      va: function () { return on; } };
  }
  /* Encajado en el editor: el único hint es «Mejorar», fijo encima de la roca y solo cuando hay texto que mejorar
     (el botón encajado dice «Mejorar»; vacío dice «Redactar con ALMA») (#304). Se acomoda en cada revisión del encaje
     (scroll, cambios de la página, al escribir y cada 1.5 s), sin un reloj propio que mida la pantalla cada 350 ms. */
  function dockTips() {
    if (!root || !E.face) return;
    if (!E.dtips) {
      E.dtips = d.createElement("div"); E.dtips.className = "san-dtips"; E.dtips.setAttribute("aria-hidden", "true"); E.dtips.innerHTML = "<span>Mejorar</span>"; root.appendChild(E.dtips);
      var on = false;
      E.rotD = { andar: function () { on = true; dockTipPos(); },
        parar: function () { on = false; E.dtips.firstChild.classList.remove("on"); }, va: function () { return on; } };
    }
    E.rotD.andar();
  }
  function dockTipPos() {
    if (!E.dtips || !E.rotD || !E.rotD.va()) return;
    var r = E.face.getBoundingClientRect(), hay = dock.on && dock.el && /^Mejorar/.test(dock.el.getAttribute("aria-label") || "") && !AL.on && !AL.min;
    E.dtips.firstChild.classList.toggle("on", !!(hay && r.width));
    if (r.width) { E.dtips.style.left = Math.min(r.right, innerWidth - 8) + "px"; E.dtips.style.top = (r.top - 12) + "px"; }   // encima de la roca, alineado a su borde derecho
  }
  function dockCheck() {
    if (!root) return;
    if (hosted && (!dock.host || !d.body.contains(dock.host))) { hosted = false; root.appendChild(E.nav); fbOn = null; dock.host = null; if (dock.hostEl) dock.hostEl.classList.remove("san-hosting"); var t0 = dockTarget(); if (t0) { px.x = px.t = t0.r.left + t0.r.width / 2; py.x = py.t = t0.r.top + t0.r.height / 2; } render(); }
    tapaCheck(); avisosAparta();   // la roca siempre visible: antes que el encaje (con algo encima no vuelve al hueco)
    var t = (!root.hidden && !dragging) ? dockTarget() : null;
    if (TP.on && t && !(TP.el && TP.el.contains(t.el))) t = null;   // un editor tapado no la recibe; uno dentro de la hoja, sí
    slotCheck(t); libreCheck();
    if (!t) { if (dock.el && !dragging) { if (!dock.gone) dock.gone = Date.now(); if (Date.now() - dock.gone > 1500) { dock.el = null; dock.out = false; } } if (dock.on && !dragging) setDocked(false); }
    else {
      dock.gone = 0;
      if (t.el !== dock.el) { if (hostKind === "dock") hostOut(); dock.el = t.el; if (dockRO) { dockRO.disconnect(); dockRO.observe(t.el); } }
      if (hosted && hostKind === "dock") { if (!dock.out) return; hostOut(); }
      if (!dock.out) {
        var cx = t.r.left + t.r.width / 2 + dock.ox, cy = t.r.top + t.r.height / 2 + dock.oy, z = Math.min(t.r.width, t.r.height) / 92;
        if (!dock.on) { setDocked(true); px.to(cx, .4, .82); py.to(cy, .4, .82); zoom.to(z, .4, .8); }
        else if (Math.abs(px.t - cx) > .5 || Math.abs(py.t - cy) > .5 || Math.abs(zoom.t - z) > .01) { px.x = px.t = cx; py.x = py.t = cy; zoom.x = zoom.t = z; kick(); }
        else if (!pulling && !dragging && !AL.on && px.rest(.5) && py.rest(.5) && zoom.rest(.01)) { dock.hostEl = dock.el; hostIn(); }
        else if (false) {
          /* comprobación real: si el botón pintado no quedó sobre el destino (capas fijas desplazadas en iPhone), se corrige */
          var fr = E.face.getBoundingClientRect(), ex = cx - dock.ox - (fr.left + fr.width / 2), ey = cy - dock.oy - (fr.top + fr.height / 2);
          if (fr.width && (Math.abs(ex) > 4 || Math.abs(ey) > 4)) { dock.ox += ex; dock.oy += ey; px.x = px.t = px.t + ex; py.x = py.t = py.t + ey; kick(); }
        }
      }
    }
  }
  function slotCheck(t) {
    if (dragging || pulling || AL.on || root.hidden || TP.on) return;   // con algo encima no vuelve a la ranura (tapaCheck)
    var sl = (!t || dock.out) && !dock.on ? slotFor(st.anchor) : null;
    if (!sl) { if (hosted && hostKind === "slot") { hostOut(); var p = anchorPt(st.anchor); px.to(p.x, .5, .8); py.to(p.y, .5, .8); } if (slotEl) slotPull(); return; }
    slotPush(sl.el);
    if (hosted) { if (hostKind === "slot" && dock.host && dock.host.parentNode !== sl.el) hostOut(); return; }
    var cx = sl.r.right - slotW() / 2, cy = sl.r.top + sl.r.height / 2;
    if (Math.abs(px.t - cx) > .5 || Math.abs(py.t - cy) > .5) { px.to(cx, .45, .8); py.to(cy, .45, .8); }
    else if (px.rest(.5) && py.rest(.5) && zoom.rest(.01)) slotIn(sl.el);
  }
  /* Un lugar libre (bots #1078): la roca suelta de SANav.pagina (proyectos, Claudio, biblioteca…) no sabe dónde están los
     botones de la página. Al abrir (los primeros segundos, mientras la página termina de llenarse) mira si debajo de ella
     queda un botón, un enlace o un campo y, si es así, se aparta a la primera de las 8 posiciones libre, de paso (no cambia
     el lugar guardado). Si la persona la mueve, ya no se aparta sola; si ninguna está libre, se queda donde estaba. */
  var libreHasta = 0, LIBRE_SEL = "button,a[href],[role=button],input:not([type=hidden]),select,textarea";
  var LIBRE_ORDEN = ["bc", "br", "bl", "mr", "ml", "tr", "tl", "tc"];
  function tapaAlgo(a, els) {
    var p = anchorPt(a, true), rr = RT.boton * K() / 2 + 8;
    for (var i = 0; i < els.length; i++) {
      var e = els[i]; if (root.contains(e)) continue;
      var r = e.getBoundingClientRect(); if (r.width <= 0 || r.height <= 0) continue;
      var cx = Math.max(r.left, Math.min(p.x, r.right)), cy = Math.max(r.top, Math.min(p.y, r.bottom));
      if (Math.hypot(cx - p.x, cy - p.y) >= rr) continue;
      if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (e.closest("[aria-hidden='true'],[inert]")) continue;
      return true;
    }
    return false;
  }
  function libreCheck() {
    if (!libreHasta || Date.now() > libreHasta) { libreHasta = 0; return; }
    if (dragging || pulling || dock.on || hosted || AL.on || root.hidden || st.S !== 1 || TP.on) return;
    var els = d.querySelectorAll(LIBRE_SEL); if (!tapaAlgo(st.anchor, els)) return;
    var orden = [st.anchor].concat(LIBRE_ORDEN.filter(function (a) { return a !== st.anchor; }));
    for (var i = 1; i < orden.length; i++) if (!tapaAlgo(orden[i], els)) {
      st.anchor = orden[i]; ptsCache = null; arms = armsFor(st.anchor);
      var p = anchorPt(st.anchor); px.to(p.x, .46, .78); py.to(p.y, .46, .78); placeScrim();
      geo = fanGeo(st.anchor, fanEls.length, false); kick(); return;
    }
  }
  /* ── LA ROCA SIEMPRE VISIBLE (Juan, 4-dic-2026: «en cualquier pantalla siempre tiene que estar el botón roca de Alma
     presente, visible. Si se pone una notificación, nunca tapa al botón roca»). Nada la tapa, por diseño:
     · tapaCheck mira qué hay encima del centro de la roca (elementsFromPoint) en cada revisión (cambios de la página, de
       clases o de hidden, scroll y cada 1,5 s). Si algo que no es ella la tapa, sube a su capa (san-encima, CAPA.z, por
       encima de CAPA.tope) y, si estaba en un hueco de la página (ranura o editor), sale a su capa.
     · Si lo que la tapa es una hoja o pantalla completa (una capa fija de al menos el 40 % de la pantalla), se va de paso
       (no cambia su lugar guardado) a una esquina donde no hay botones de la hoja (rocaLibreEn). La piedra grande del
       inicio primero se achica quieta al tamaño botón y después viaja; al irse la hoja, viaja de vuelta y luego crece:
       nunca cambia de tamaño mientras se mueve. Mientras, ni pasea (siesta) ni viaja por la línea. Sigue tocable.
     · Lo pequeño que la tapa (una barra, un aviso) no la mueve: ella queda encima. Los avisos (data-sa-aviso, o role=status
       o alert dentro de una capa fija) se apartan solos del rectángulo de la roca (avisosAparta).
     · Al irse lo que la tapaba, vuelve a su lugar y se queda encima un momento (mientras la hoja se desvanece); luego baja
       a su capa de siempre y se revisa en el mismo cuadro por si otra cosa la tapa.
     SANav.capa() da los números; SANav.tapada() el estado (lo usan .github/roca-siempre-navegador.js y los bots). ── */
  var TP = { on: false, el: null, hoja: false, a: null, antes: null, pt: null, vuelve: 0, gen: 0, hueco: null, entro: false }, TP_HOJA = .4, TP_GRACIA = 750;
  var HOJAS_NAV = ".san-pend,.san-noti", AVISO_SEL = "[data-sa-aviso],[role=status],[role=alert]";
  /* La roca que se ve: la piedra (inicio, llamada) o el botón. En el chat la roca es la del pie del chat: ahí no se revisa. */
  function rocaEl() {
    if (!root || root.hidden || AL.chat) return null;
    if (AL.vis && E.stone) return E.stone;
    if (root.classList.contains("san-escena") || !E.face || E.face.style.visibility === "hidden") return null;
    return E.face;
  }
  /* El Arranque de la app (Juan, 17-dic-2026: «ese círculo no está alineado: debería estar alineado con la posición de Alma
     en la pantalla de inicio»; Decisión 105 (docs/decisiones/105-arranque-aterriza-en-la-roca.md)). El portal de la app se
     encoge hasta la roca en ROCA.arranque.aterriza_ms (quieto_ms con reducir movimiento) con su propia roca oficial encima;
     la de la página espera escondida y después aparece entera mientras su halo y su anillo entran en cruce_ms (las reglas
     san-at). Devuelve el centro y el diámetro de la piedra, la misma medida que SANav.tapada. */
  var AT = { t: 0 };
  function rocaAterriza() {
    var el = rocaEl(); if (!el) return null;
    var A = ROCA.arranque, RMq = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, r = el.getBoundingClientRect();
    clearTimeout(AT.t); el.classList.remove("san-at-h", "san-at-s"); el.classList.add("san-at");
    AT.t = setTimeout(function () {
      el.classList.add("san-at-h"); el.classList.remove("san-at"); void el.offsetWidth;
      el.classList.add("san-at-s"); el.classList.remove("san-at-h");
      AT.t = setTimeout(function () { el.classList.remove("san-at-s"); }, A.cruce_ms + 50);
    }, RMq ? A.quieto_ms : A.aterriza_ms);
    var d = el === E.stone ? aS.x : faceD();
    return r.width > 0 && d > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, d: d } : null;
  }
  /* Lo de sa-nav cuenta como roca, salvo sus hojas (Pendientes, Notificaciones), que sí la pueden tapar. */
  function deLaRoca(e) { return !!(root && (root.contains(e) || (dock.host && dock.host.contains(e))) && !(e.closest && e.closest(HOJAS_NAV))); }
  /* La capa de algo: su hoja de sa-nav, o su ancestro fijo más de afuera (fija: true), o el hijo del body donde vive. */
  function capaDe(e) {
    var h = e.closest && e.closest(HOJAS_NAV); if (h && root.contains(h)) return { el: h, fija: true };
    var fija = null, top = e;
    for (var p = e; p && p !== d.body && p !== d.documentElement; p = p.parentElement) { top = p; var ps = getComputedStyle(p).position; if (ps === "fixed" || ps === "sticky") fija = p; }
    return { el: fija || top, fija: !!fija };
  }
  /* Lo primero que tapa el punto c de la roca: lo que está antes que ella en la lista; null si nada (o si la roca no
     recibe toques en ese punto: entonces no se puede saber y no se mueve). */
  function tapaDe(c, roca) {
    var L = d.elementsFromPoint ? d.elementsFromPoint(c.x, c.y) : [], i, k = -1;
    for (i = 0; i < L.length; i++) if (L[i] === roca || roca.contains(L[i])) { k = i; break; }
    for (i = 0; i < k; i++) if (!deLaRoca(L[i]) && L[i] !== d.body && L[i] !== d.documentElement) return L[i];
    return null;
  }
  function enPunto(c, capa) { var L = d.elementsFromPoint ? d.elementsFromPoint(c.x, c.y) : []; for (var i = 0; i < L.length; i++) if (L[i] === capa || capa.contains(L[i])) return true; return false; }
  /* ¿Hay un botón, enlace o campo (de la página o de una hoja de sa-nav) donde iría la roca? Mira lo que de verdad está
     arriba en 5 puntos del círculo (no lo tapado). */
  function rocaLibreEn(p, r) {
    var pts = [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]];
    for (var i = 0; i < pts.length; i++) {
      var x = p.x + pts[i][0] * r, y = p.y + pts[i][1] * r, L = d.elementsFromPoint ? d.elementsFromPoint(x, y) : [];
      for (var j = 0; j < L.length; j++) { var e = L[j]; if (deLaRoca(e)) continue; if (e.closest && e.closest(LIBRE_SEL)) return false; break; }
    }
    return true;
  }
  /* Espera a que la roca quede quieta (un resorte en reposo) y sigue; otro movimiento de la roca cancela la espera. */
  function cuandoQuieta(listo, fn, g) { var t0 = Date.now(); (function paso() { if (g !== TP.gen) return; if (listo() || Date.now() - t0 > 1600) { fn(); return; } requestAnimationFrame(paso); })(); }
  /* La piedra a su lugar en dos tiempos: se achica quieta y viaja, o viaja y crece quieta. */
  function piedraDosTiempos(t) {
    var g = ++TP.gen, R = RS.inicio, P = RS.pegarse;   // el tamaño, con el resorte sin rebote (pegarse): quieta, sin pasarse
    var lejos = Math.hypot(aX.x - t.x, aY.x - t.y) > 2 || Math.hypot(aX.t - t.x, aY.t - t.y) > 2, cambia = Math.abs(aS.x - t.s) > .5 || Math.abs(aS.t - t.s) > .5;
    if (!lejos || !cambia) { piedraPorLinea(t, R, R[2]); return; }
    if (t.s < aS.x) { aX.t = aX.x; aY.t = aY.x; aX.v = aY.v = 0; aS.to(t.s, P[0], P[1]); cuandoQuieta(function () { return aS.rest(.3); }, function () { aS.x = aS.t; aS.v = 0; piedraPorLinea(t, R, R[2]); }, g); }
    else { aS.x = aS.t = aS.x; aS.v = 0; piedraPorLinea({ x: t.x, y: t.y, s: aS.x }, R, R[2]); cuandoQuieta(function () { return aX.rest(.5) && aY.rest(.5); }, function () { aX.x = aX.t; aY.x = aY.t; aX.v = aY.v = 0; aS.to(t.s, P[0], P[1]); }, g); }
  }
  /* Al colgar (ROCA.viajes.colgar, rocaColgarViaja): la piedra va a t con su viaje de siempre (rocaViaje y rocaTrayecto, el
     tamaño quieto aparte como en ROCA.viajes.plano), nunca con el resorte rápido: sin saltos entre un cuadro y otro. */
  function piedraViaje(t) {
    ++TP.gen;   // lo que piedraDosTiempos dejó esperando ya no se hace
    var C = VJ.colgar, A = { x: aX.x, y: aY.x }, sA = aS.x, dist = Math.hypot(t.x - A.x, t.y - A.y);
    if (dist < 2) { piedraPorLinea(t, RS.inicio, RS.inicio[2]); return; }
    var est = VJ[C.estilo] ? C.estilo : "flotar", plan = rocaViaje(est, dist, 1, V.energia, RM, VJ);
    if (!plan.ms) { piedraPorLinea(t, RS.inicio, RS.inicio[2]); return; }
    var o = { k: plan.k }, src = VJ[est], Ar = areaSegura(); for (var q in src) o[q] = src[q];
    o.cx = (Ar.l + Ar.r) / 2; o.cy = (Ar.t + Ar.b) / 2;
    var cm = Math.abs(t.s - sA) >= .5 && VJ.plano ? VJ.plano.cambio_ms || 0 : 0;
    aX.t = A.x; aY.t = A.y; aX.v = aY.v = aS.v = 0;
    V.anim = { t0: rocaAhora(), ms: plan.ms + cm, pts: [A, { x: t.x, y: t.y }], sA: sA, sB: t.s, fc: cm / (plan.ms + cm), estilo: est, o: o };
    almaLoopOn(); kick();
  }
  /* El Giro (Decisión 034): la roca se lleva el menú a su nueva esquina con un movimiento de la siesta (rocaGiroCamino, al
     azar y nunca el mismo dos veces seguidas; lo dibuja rocaSiestaCamino, el de la siesta). o.desde { x, y } (fracción de la
     pantalla nueva): dónde quedó de verdad al girar el aparato; o.espera: se queda ahí hasta suelta() (mientras se guarda el
     menú); o.llega(): al llegar. El camino se arma en el primer cuadro (viajePaso), cuando la pantalla ya tiene su tamaño nuevo.
     Nunca cambia de tamaño mientras viaja (Una roca, un plano). */
  var GIRO = { antes: null };
  function piedraGiro(o, tn) {
    ++TP.gen;   // lo que piedraDosTiempos dejó esperando ya no se hace
    var cam = rocaGiroCamino(GIRO.antes, ST, Math.random, !!o.vuelta); GIRO.antes = cam;
    var de = o.desde && isFinite(o.desde.x) && isFinite(o.desde.y) ? { x: +o.desde.x, y: +o.desde.y } : null;
    aX.v = aY.v = aS.v = 0;
    var A0 = { x: aX.x, y: aY.x }, an = V.anim = { t0: rocaAhora(), ms: 1, pts: [A0, A0], sA: aS.x, sB: aS.x, fc: 0, estilo: "flotar", o: {},
      giro: { cam: cam, de: de, A: A0, f: null, sg: Math.random() < .5 ? -1 : 1, espera: !!o.espera }, llega: typeof o.llega === "function" ? o.llega : null };
    if (de) { aX.x = aX.t = de.x * VW(); aY.x = aY.t = de.y * VH(); }   // donde quedó de verdad (sin esperar al primer cuadro)
    almaLoopOn(); kick();
    /* suelta(): el menú ya se guardó, la roca arranca; tope_ms: lo más que tarda desde ahí (para quien espera que llegue) */
    return { x: tn.x, y: tn.y, s: tn.s / PB, camino: cam, tope_ms: rocaMs((ROCA.giro || {}).max_ms), suelta: function () { an.giro.espera = false; } };
  }
  function giroArmar(an) {
    var G = ROCA.giro || {}, gg = an.giro, Ar = areaPared(), R = Math.max(12, aS.x / 2), r = rocaRadioVisible(R);
    var g = { l: Ar.l + r, t: Ar.t + r, r: Math.max(Ar.l + r + 1, Ar.r - r), b: Math.max(Ar.t + r + 1, Ar.b - r), R: R, c: 1 };
    var A = gg.de ? { x: clamp(gg.de.x * VW(), g.l, g.r), y: clamp(gg.de.y * VH(), g.t, g.b) } : gg.A, B = stoneTarget();
    var k = rocaSiestaCamino(gg.cam, A, { x: B.x, y: B.y }, g, ST, gg.sg);
    gg.f = k.f; an.ms = clamp(k.ms, G.min_ms || 0, G.max_ms || k.ms);
  }
  /* El botón a una de las 8, de paso (no cambia el lugar guardado): si viene más grande (encajado), primero toma su tamaño. */
  function navDosTiempos(a) {
    var g = ++TP.gen, p = anchorPt(a, true);
    st.anchor = a; ptsCache = null; arms = armsFor(a); placeScrim(); geo = fanGeo(a, fanEls.length, false);
    var ir = function () { var q = anchorPt(st.anchor, true); px.to(q.x, .46, .78); py.to(q.y, .46, .78); kick(); };
    if (Math.abs(zoom.x - K()) > .01) { px.to(px.x, .3, 1); py.to(py.x, .3, 1); zoom.to(K(), .3, .9); cuandoQuieta(function () { return zoom.rest(.01); }, ir, g); }
    else ir();
    return p;
  }
  /* A dónde se va con una hoja encima: su lugar si ya está libre (el botón, o la piedra que la página ya puso chica), o la
     primera esquina libre; si ninguna lo está, abajo a la derecha (la piedra) o donde estaba (el botón). */
  var TP_ESQ = ["br", "bl", "tr", "tl"];
  function tapaLugar(piedra) {
    /* La hoja puede pedir su esquina (data-sa-esquina): la capa de Conversaciones del inicio pide «tl», donde sus páginas
       dejan el hueco de la roca (no ve los botones de adentro de su iframe). */
    var pide = TP.el && TP.el.getAttribute ? TP.el.getAttribute("data-sa-esquina") : "";
    if (pide && TP_ESQ.indexOf(pide) >= 0) return pide;
    var r = RT.boton * K() / 2 + 6, sp = piedra ? stonePt() : null;
    if (!piedra && rocaLibreEn(anchorPt(st.anchor, true), r)) return st.anchor;
    if (piedra && aS.t <= RT.boton * K() * 1.3 && rocaLibreEn(sp, r)) return "";
    for (var i = 0; i < TP_ESQ.length; i++) if (rocaLibreEn(anchorPt(TP_ESQ[i], true), r)) return TP_ESQ[i];
    return piedra ? "br" : st.anchor;
  }
  /* ── EL HUECO DE LA HOJA (Juan, 7-dic-2026: «Alma está como estática en esta pantalla. No debería estar estática. Si Alma
     está leyendo algo, debería reaccionar. Y además a Alma deberíamos de poder moverla del lugar, poder interactuar con ella
     como lo hacemos en cualquier otra pantalla»). Una hoja que tapa la pantalla (la prueba, js/sa-prueba.js) le deja a la
     roca un lugar suyo: un elemento con data-sa-hueco="<tamaño de ROCA.tamanos>" (bandeja si no dice). Ahí va la roca DE
     VERDAD, no una copia: en dos tiempos (piedraDosTiempos), encima de la hoja (san-encima), a ese tamaño, y sigue viva
     (respira y se mueve con la voz por vozFuera). De la escena de debajo no se ve nada más (san-hueco: ni Pendientes ni el
     velo suben con ella). Los gestos son de la hoja, nunca los del inicio de debajo (nada se abre ni se llama a escondidas):
     · un toque: la hoja recibe el evento «sa-roca» (detail { que: "toque" }) y decide qué hace;
     · mantener presionada o arrastrar: la levantas (sin cambiar de tamaño); al soltarla va a la más cercana de las 8
       posiciones sin un botón debajo (rocaLibreEn: nunca encima de Atrás ni le roba el toque) o vuelve a su hueco. Es de
       paso: no cambia el lugar guardado. Si después algo tocable queda debajo, vuelve sola a su hueco (huecoSigue).
     Sin data-sa-hueco (la hoja se está yendo) o al irse la hoja, la roca vuelve a donde estaba (huecoSuelta, tapaVuelve).
     Lo revisa .github/armazon-prueba-navegador.js en la vista real de la app. ── */
  function huecoDe(hoja) {
    var h = hoja && hoja.querySelector ? hoja.querySelector("[data-sa-hueco]") : null, r = h && h.getBoundingClientRect();
    return r && r.width && r.height ? h : null;
  }
  function huecoEncima() { var h = d.querySelector("[data-sa-hueco]"); return !!(h && root && !root.contains(h) && h.getBoundingClientRect().width); }
  function huecoTam(h) { var v = RT[h && h.getAttribute("data-sa-hueco")]; return typeof v === "number" ? v : RT.bandeja; }
  /* Dónde queda el hueco con la hoja ya en su lugar: sin el corrimiento con que la hoja entra (su translate) */
  function huecoPt(h, hoja) {
    var r = h.getBoundingClientRect(), dx = 0, dy = 0;
    try { var m = w.DOMMatrixReadOnly && hoja ? new w.DOMMatrixReadOnly(getComputedStyle(hoja).transform) : null; if (m) { dx = m.m41 || 0; dy = m.m42 || 0; } } catch (x) {}
    return { x: r.left + r.width / 2 - dx, y: r.top + r.height / 2 - dy, s: huecoTam(h) };
  }
  /* Libre para la roca en p: ningún botón, enlace ni campo de la hoja toca su cuadro (con aire; también en las esquinas, que
     rocaLibreEn no mira) y nada tocable debajo de su centro. */
  var HUECO_AIRE = 8;
  function huecoLibre(p, s) {
    var m = s / 2 + HUECO_AIRE, L = TP.el && TP.el.querySelectorAll ? TP.el.querySelectorAll(LIBRE_SEL) : [];
    for (var i = 0; i < L.length; i++) {
      var r = L[i].getBoundingClientRect();
      if (r.width && r.height && r.left < p.x + m && r.right > p.x - m && r.top < p.y + m && r.bottom > p.y - m && getComputedStyle(L[i]).visibility !== "hidden") return false;
    }
    return rocaLibreEn(p, m);
  }
  /* En cada revisión: el hueco se mide otra vez (la hoja terminó de entrar o cambió) y, si la roca está en una de las 8 y
     ahora hay algo tocable debajo, vuelve a su hueco. Sin hueco, la hoja la suelta. */
  function huecoSigue() {
    if (stoneDrag) return;
    var h = huecoDe(TP.el); if (!h) { huecoSuelta(); return; }
    TP.hueco = h;
    var q = TP.a === "hueco" ? huecoPt(h, TP.el) : null;
    if (!q && TP.pt && !huecoLibre(TP.pt, TP.pt.s)) { TP.a = "hueco"; q = huecoPt(h, TP.el); }
    if (q && (!TP.pt || Math.hypot(q.x - TP.pt.x, q.y - TP.pt.y) > 1 || q.s !== TP.pt.s)) { TP.pt = q; piedraDosTiempos(q); }
  }
  function huecoSuelta() {
    if (!TP.hueco) return; TP.hueco = null; TP.a = null; root.classList.remove("san-hueco");
    if (TP.pt) { TP.pt = null; if (AL.vis && E.stone && !stoneDrag) piedraDosTiempos(stoneTarget()); }
  }
  /* LA HOJA CON HUECO QUE VIENE ENTRANDO (Juan, 15-dic-2026, Ajustes › Dispositivos: «Debería estar solo la del menú»). Al
     abrir Ajustes, el velo (otra capa fija a pantalla completa, sin hueco) tapa la roca un momento antes que la hoja, que
     todavía sube. La roca tomaba al velo por la hoja: se iba a una esquina y no volvía a mirar, y quedaban dos Almas (la viva
     en la esquina y la quieta del menú). Una hoja fija y grande, a la vista, con data-sa-hueco y encima de todo en su hueco,
     gana al velo: la roca va a su hueco (al empezar si la hoja ya se ve, o en cuanto su hueco asoma encima del velo). Lo revisa .github/roca-siempre-navegador.js (Ajustes: la roca en su hueco). */
  function hojaConHueco() {
    var L = d.querySelectorAll("[data-sa-hueco]");
    for (var i = 0; i < L.length; i++) {
      var h = L[i]; if (root.contains(h)) continue;
      var r = h.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(h).visibility === "hidden") continue;
      var cp = capaDe(h), rr = cp.el.getBoundingClientRect(); if (!cp.fija || (rr.width * rr.height < TP_HOJA * VW() * VH() && !cp.el.hasAttribute("data-sa-hoja"))) continue;   // la ventanita de los mensajes (data-sa-hoja) es chica y igual lleva el lugar de Alma (Decisión 099)
      var x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > VW() || y > VH()) continue;
      var E2 = d.elementsFromPoint ? d.elementsFromPoint(x, y) : [];
      for (var j = 0; j < E2.length; j++) { if (deLaRoca(E2[j])) continue; if (cp.el === E2[j] || cp.el.contains(E2[j])) return cp.el; break; }
    }
    return null;
  }
  function huecoToque() { var h = TP.el; try { if (h) h.dispatchEvent(new CustomEvent("sa-roca", { detail: { que: "toque" } })); } catch (x) {} }
  function tapaEmpieza(e) {
    var cp = capaDe(e), rr = cp.el.getBoundingClientRect();
    TP.on = true; TP.el = cp.el; TP.vuelve = 0; TP.entro = false;
    /* data-sa-hoja: la ventanita de mensajes cuelga de la isla y es hoja aunque sea chica. Decisión 092 (docs/decisiones/092-la-ventanita-cuelga-de-la-isla.md) */
    TP.hoja = cp.fija && rr.width * rr.height >= TP_HOJA * VW() * VH() || (cp.fija && cp.el.hasAttribute("data-sa-hoja"));
    if (TP.hoja && AL.vis && E.stone && !huecoDe(TP.el)) { var ch = hojaConHueco(); if (ch) TP.el = ch; }   // el velo no le gana a la hoja que entra
    root.classList.add("san-encima");
    if (dock.on) setDocked(false); else if (hosted) hostOut();   // del hueco de la página a su capa
    if (slotEl) slotPull();
    if (!TP.hoja) return;
    if (AL.vis && E.stone) {
      if (cfg && cfg.siesta) siestaActividad();   // la siesta se corta: la roca no pasea con una hoja encima
      var hu = huecoDe(TP.el);   // la hoja le deja su lugar a la roca (la prueba): va ahí, viva y tocable
      if (hu) { TP.hueco = hu; TP.a = "hueco"; if (!TP.el.hasAttribute("data-sa-hoja")) root.classList.add("san-hueco"); TP.pt = huecoPt(hu, TP.el); piedraDosTiempos(TP.pt); return; }   // la ventanita no esconde el inicio de debajo
      var a = tapaLugar(true); TP.a = a;
      if (a) { var q = anchorPt(a, true); TP.pt = { x: q.x, y: q.y, s: RT.boton * K() }; piedraDosTiempos(TP.pt); }
    } else {
      if (st.S !== 1) setS(1);
      TP.antes = TP.antes || st.anchor; var b = tapaLugar(false); TP.a = b;
      if (b !== st.anchor || Math.abs(zoom.x - K()) > .01) navDosTiempos(b);
    }
  }
  /* Lo que la tapaba se fue: vuelve a su lugar (aún encima, mientras la hoja se desvanece). */
  function tapaVuelve() {
    TP.vuelve = Date.now() + TP_GRACIA; setTimeout(tapaSchedule, TP_GRACIA + 40);   // baja a su capa al terminar la gracia
    if (TP.hueco) { TP.hueco = null; root.classList.remove("san-hueco"); }   // lo de debajo vuelve a verse mientras la hoja se desvanece
    if (!TP.hoja) return;
    if (TP.pt) { TP.pt = null; if (AL.vis && E.stone) piedraDosTiempos(stoneTarget()); }
    else if (TP.antes) { var a = TP.antes; TP.antes = null; if (st.anchor === TP.a && a !== st.anchor) navDosTiempos(a); }   // si la persona la movió, se respeta
    TP.a = null;
  }
  function tapaCheck() {
    if (!root) return;
    if (E.stone && AL.vis && rocaEnHoja() && !huecoEncima()) { if (TP.on) tapaBaja(); return; }   // Pendientes y Notificaciones ya la llevan a su ranura del encabezado, encima (rocaHoja); una hoja con hueco (la prueba) se abre encima de ellas
    var el = (dragging || stoneDrag || pulling) ? null : rocaEl(), r = el && el.getBoundingClientRect();
    if (!r || !r.width) { if (TP.on && !el && !dragging && !stoneDrag && !pulling) { tapaVuelve(); tapaBaja(); } return; }
    var c = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    if (c.x < 0 || c.y < 0 || c.x > VW() || c.y > VH()) return;
    if (TP.on) {
      /* La hoja con hueco que todavía sube aún no llega al punto de la roca: sigue siendo la que la tapa (no se va y vuelve). */
      var tapa = TP.el && TP.el.isConnected && enPunto(c, TP.el); if (tapa) TP.entro = true;
      else if (TP.hueco && !TP.entro && TP.el && TP.el.isConnected && hojaConHueco() === TP.el) tapa = true;
      if (tapa) {
        if (TP.vuelve) { TP.vuelve = 0; var e0 = TP.el; TP.on = false; tapaEmpieza(e0); }   // volvió la misma hoja
        else if (TP.hueco) huecoSigue();
        else if (TP.hoja && AL.vis && E.stone && !stoneDrag) { var ch = hojaConHueco(); if (ch && ch !== TP.el) { TP.on = false; tapaEmpieza(ch); } }   // la hoja con hueco llegó encima del velo
        return;
      }
      if (!TP.vuelve) { tapaVuelve(); return; }
      if (Date.now() < TP.vuelve) return;
      tapaBaja();
    }
    var e = tapaDe(c, el); if (e) { tapaEmpieza(e); return; }
    /* LA VENTANITA DE LOS MENSAJES (Juan, 17-dic-2026: «Alma… se queda arriba… si la toco se va para arriba, se pone en el
       centro de la pantalla tapando el texto»): mientras está abierta, Alma va a su lugar fijo en ella (su hueco en la barra
       de arriba, js/sa-destino.js marco) aunque la ventanita no le tape el centro: nunca queda cruzada con ella ni con la
       barra de abajo, y tocarla es de la ventanita (no la manda al centro). Decisión 099 (docs/decisiones/099-la-ventanita-solo-sale-con-una-decision.md) */
    if (AL.vis && E.stone && d.querySelector("[data-sa-hoja] [data-sa-hueco]")) { var hv = hojaConHueco(); if (hv && hv.hasAttribute("data-sa-hoja")) tapaEmpieza(hv); }
  }
  function tapaBaja() { TP.on = false; TP.el = null; TP.hoja = false; TP.vuelve = 0; TP.pt = null; TP.a = null; TP.hueco = null; root.classList.remove("san-encima", "san-hueco"); }
  /* Los avisos nunca tapan la roca: si uno cae sobre ella, se corre hacia arriba o hacia abajo (lo que sea menos) con
     translate (no toca el transform de la página) y vuelve a su lugar cuando ya no choca. */
  function enCapaFija(e) { for (var p = e; p && p !== d.body; p = p.parentElement) { var ps = getComputedStyle(p).position; if (ps === "fixed" || ps === "sticky") return true; } return false; }
  function avisosAparta() {
    if (!root) return;
    var el = rocaEl(), rc = el && el.getBoundingClientRect(), L = d.querySelectorAll(AVISO_SEL), m = 10;
    for (var i = 0; i < L.length; i++) {
      var a = L[i]; if (root.contains(a)) continue;
      var dy0 = a._saAp || 0, r = a.getBoundingClientRect(), dy = 0;
      if (rc && rc.width && r.width && r.height) {
        var top = r.top - dy0, bot = r.bottom - dy0;
        if (r.left < rc.right + m && r.right > rc.left - m && bot > rc.top - m && top < rc.bottom + m && (a.hasAttribute("data-sa-aviso") || enCapaFija(a))) {
          var up = rc.top - m - bot, down = rc.bottom + m - top;
          dy = (top + up >= 0 && (-up <= down || bot + down > VH())) ? up : down;
        }
      }
      if (Math.abs(dy - dy0) > .5) { a._saAp = dy; a.style.translate = dy ? "0 " + Math.round(dy) + "px" : ""; }
    }
  }
  var tapaT = 0, tapaLast = 0;
  function tapaSchedule() { if (tapaT) return; tapaT = setTimeout(function () { tapaT = 0; tapaLast = Date.now(); requestAnimationFrame(function () { tapaCheck(); avisosAparta(); }); }, Math.max(0, 100 - (Date.now() - tapaLast))); }
  var dockLast = 0, dockT = null, dockRaf = 0, dockMO = null, dockRO = null;
  /* a lo sumo una revisión cada 120 ms, leída dentro de un cuadro (no fuerza diseño extra) */
  var dockRafAt = 0;
  function dockSchedule() {
    if (dockRaf && Date.now() - dockRafAt > 700) { cancelAnimationFrame(dockRaf); dockRaf = 0; }   /* un cuadro que nunca llegó (app en segundo plano) */
    if (dockRaf || dockT) return;
    var wait = Math.max(0, 120 - (Date.now() - dockLast));
    dockT = setTimeout(function () { dockT = null; dockRafAt = Date.now(); dockRaf = requestAnimationFrame(function () { dockRaf = 0; dockLast = Date.now(); dockCheck(); dockTipPos(); }); }, wait);
  }
  function dockWatch() {
    if (w.MutationObserver) { dockMO = new MutationObserver(dockSchedule); dockMO.observe(d.body, { childList: true, subtree: true }); }
    /* Una hoja que se abre con una clase (o hidden, open, inert): la roca lo ve al instante (tapaCheck), sin esperar la ronda
       de 1,5 s. Lo que cambia dentro de la roca no cuenta. */
    if (w.MutationObserver) new MutationObserver(function (rs) { for (var i = 0; i < rs.length; i++) if (!root || !root.contains(rs[i].target)) { tapaSchedule(); return; } })
      .observe(d.body, { attributes: true, subtree: true, attributeFilter: ["class", "hidden", "open", "inert"] });
    if (w.ResizeObserver) dockRO = new ResizeObserver(dockSchedule);
    w.addEventListener("scroll", dockSchedule, { capture: true, passive: true });
    if (w.visualViewport) { w.visualViewport.addEventListener("resize", onResize); w.visualViewport.addEventListener("scroll", dockSchedule); }
    (function slow() { if (!root) return; dockSchedule(); setTimeout(slow, 1500); })();
    var back = function () { if (!root) return; if (dragging && !downAt) { dragging = false; } onResize(); dockSchedule(); };
    d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") back(); });
    w.addEventListener("pageshow", back);
    d.addEventListener("input", function () { if (dock.on) dockSchedule(); }, true);   // «Alma» ↔ «Mejorar» cambia al escribir
    d.addEventListener("focusin", function () { setTimeout(dockSchedule, 350); }); d.addEventListener("focusout", function () { setTimeout(back, 350); });
  }
  function placeScrim() { var a = st.anchor; E.scrim.dataset.e = isCorner(a) ? a : a === "bc" ? "b" : a === "tc" ? "t" : a === "ml" ? "l" : "r"; }
  function onHome() { return cfg.current === cfg.home.k; }
  /* ¿la app es de Spacio AM? (otras, como The Gentle Stoic Parent, usan el menú sin ir al Hub) */
  function spacio() { return APPS.some(function (a) { return a.k === cfg.app; }); }
  function hayItems() { return !!(cfg.items && cfg.items.length); }
  /* «app:pantalla» para saNavDoble: en el Hub, su vista (hub:alma); en las demás, el nombre de la página (alma:bandeja). */
  function dondeEstoy() {
    var pag = (String(location.pathname).match(/([^\/]+?)(?:\.html)?$/) || ["", ""])[1];
    return cfg.app + ":" + (cfg.app === "hub" ? cfg.current : pag);
  }
  /* Lo que dice el centro es lo que hará el toque (saNavToque): «Opciones» en el estado 1 (sin opciones: «Inicio» fuera
     del inicio), «Cerrar» con la barra o el abanico abiertos. El aria-label dice también el doble toque (saNavDoble). */
  function setCoreLbl() {
    var a = st.S !== 1 ? "cerrar" : saNavToque(1, onHome(), hayItems());
    var lt = a === "inicio" ? "Inicio" : a === "s2" ? "Opciones" : "Cerrar"; if (E.lbl.textContent !== lt) E.lbl.textContent = lt;
    var uno = a === "inicio" ? "Ir al inicio" : a === "s2" ? "Abrir las opciones" : a === "nope" ? "Roca · ya estás en el inicio" : "Cerrar";
    var b = st.S === 3 || st.S === 4 ? "" : saNavDoble(onHome(), cfg.app === "hub", spacio(), dondeEstoy());
    var dos = b === "inicio" ? "ir al inicio" : b === "hub" ? "volver al Hub" : b === "apps" && multi() ? "abrir las apps" : b === "conv" ? "ver las conversaciones relevantes" : "";
    E.face.setAttribute("aria-label", (dos ? uno + " · doble toque: " + dos : uno) + " · mantén: la rueda (con quién hablar o mover)");
  }
  var surgeT = null;
  function surge() { E.core.classList.remove("surge"); void E.core.offsetWidth; E.core.classList.add("surge"); clearTimeout(surgeT); surgeT = setTimeout(function () { if (E.core) E.core.classList.remove("surge"); }, 1100); }
  function applyState(prev) {
    var s = st.S, open = s === 2 || s === 4, fan = s === 3 || s === 4;
    E.scrim.dataset.s = s;
    cancelPend(navP.concat(fanP, fanW, arm));
    arms = armsFor(st.anchor);
    arm.forEach(function (sp) { open ? sp.to(ARM_L, .78, .84) : sp.to(0, .62, 1); });
    /* la barra respira con el cambio: crece mientras se abre y se asienta con un rebote, como el botón central */
    var wasOpen = prev === 2 || prev === 4;
    if (prev && open !== wasOpen) { barS.x = 1; barS.to(1, .62, .42, open ? .95 : -.55); }
    navP.forEach(function (sp, i) { var near = (i === 1 || i === 2) ? 0 : 1; open ? later(sp, 1, 90 + near * 80, .7, .82) : later(sp, 0, (1 - near) * 60, .5, 1); });
    geo = fanGeo(st.anchor, fanEls.length, open);
    /* las esferas salen de detrás de la roca con un resorte suave (rebote leve) y, ya en su lugar, se mecen un poco más
       (resorte aparte, poco amortiguado) hasta quedar quietas */
    if (fan) fanP.forEach(function (sp, j) { later(sp, 1, 70 + j * 70, .9, .78); later(fanW[j], 0, 70 + j * 70 + 430, .9, .3, .32); });
    else fanP.forEach(function (sp, j) { fanW[j].to(0, .3, 1, 0); later(sp, 0, (fanP.length - 1 - j) * 40, .55, 1); });
    E.face.dataset.mode = fan || open ? "close" : "idle"; setCoreLbl();   // en 2 el toque cierra: el centro dice «Cerrar»
    if (prev !== s && prev) surge();
    E.face.setAttribute("aria-expanded", open || fan ? "true" : "false");
    E.catch.classList.toggle("on", fan);
    try { sessionStorage.setItem("sa_nav_state", JSON.stringify({ S: open ? 2 : 1, t: Date.now() })); } catch (e) {}
    armIdle();
  }
  function setS(n) { var p = st.S; if (p === n) return; st.S = n; applyState(p); if (n !== 1) almaActiva(); }
  function almaActiva() { if (cfg && cfg.cara) { if (CA.t1) caraDespierta(rocaAhora(), "comando"); } else ojosGuarda(); }   // Alma vuelve: los ojos también
  function openFan(mode) { var same = mode === st.fan && fanEls.length; if (!same) buildFan(mode); var t = (st.S === 2 || st.S === 4) ? 4 : 3; if (st.S !== t) setS(t); else if (!same) applyState(0); }
  var idleT = null;
  function armIdle() { clearTimeout(idleT); if (st.S === 1) return; idleT = setTimeout(function () { if (!dragging) setS(1); }, st.S === 2 ? IDLE_MS : IDLE_MS + 4000); }
  function activity() { armIdle(); try { sessionStorage.setItem("sa_nav_state", JSON.stringify({ S: st.S === 2 || st.S === 4 ? 2 : 1, t: Date.now() })); } catch (e) {} }

  /* ================= acciones ================= */
  function go(k) {
    if (k === "__tut") { setS(1); activity(); abrirTutoriales(); return; }
    var esSub = /^sub:/.test(st.fan || "") && (st.S === 3 || st.S === 4), base = String(k).split(":")[0];
    if (st.S === 3 || st.S === 4) setS(esSub ? 1 : 2);
    if (base !== cfg.current) { cfg.current = base; markCurrent(); setCoreLbl(); }
    activity();
    try { cfg.onNavigate && cfg.onNavigate(k); } catch (e) { console.error(e); }
  }
  /* ── Tutoriales (js/sa-tutoriales.js): se carga solo cuando hace falta ── */
  var tutCb = [], tutCargando = false, tutPrimera = false;
  function conTutoriales(cb) {
    if (w.SATutoriales) { cb(); return; }
    tutCb.push(cb); if (tutCargando) return; tutCargando = true;
    var s = d.createElement("script"); s.async = true; s.src = HUB + "/js/sa-tutoriales.js?v=2026-11-26-roca";
    s.onload = function () { var l = tutCb; tutCb = []; l.forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); };
    s.onerror = function () { tutCargando = false; tutCb = []; };
    (d.head || d.documentElement).appendChild(s);
  }
  function abrirTutoriales() {
    if (typeof cfg.tutoriales === "function") { try { cfg.tutoriales(); } catch (e) { console.error(e); } return; }
    conTutoriales(function () { if (w.SATutoriales) w.SATutoriales.centro({ app: cfg.app }); });
  }
  /* Cuando el menú se ve: el «?» flotante (si la app no tiene centro propio) y el video del botón roca
     en pantalla completa hasta que la persona lo haya visto. */
  function tutBoton(on) {
    if (typeof cfg.tutoriales === "function" || cfg.tutoriales === false) return;
    if (on) conTutoriales(function () { if (w.SATutoriales && root && !root.hidden) w.SATutoriales.boton(true, cfg.app); });   // si el archivo no trae SATutoriales (red, copia vieja), no se cae
    else if (w.SATutoriales) w.SATutoriales.boton(false);
  }
  function bienvenida() {
    if (!root || root.hidden) return;
    tutBoton(true);
    if (tutPrimera || cfg.bienvenida === false || cfg.tutoriales === false) return; tutPrimera = true;
    setTimeout(function () { if (root && !root.hidden) conTutoriales(function () { if (w.SATutoriales) w.SATutoriales.primeraVez(cfg.app); }); else tutPrimera = false; }, 1600);
  }
  /* Subir al Hub (doble toque en el inicio de una web app). Las apps se abren desde el Hub en otra pestaña: si esta pestaña
     la abrió el Hub, se cierra y vuelve a él. Dentro del panel del Hub (iPhone) le pide al Hub que cierre el panel. */
  function goHub() {
    setS(1); surge();
    if (w.parent !== w && d.referrer.indexOf(HUB + "/") === 0) { try { w.parent.postMessage({ saNav: "hub" }, HUB); return; } catch (e) {} }
    var closed = false;
    try { if (w.opener && !w.opener.closed) { w.close(); closed = w.closed; } } catch (e) {}
    setTimeout(function () { if (!w.closed && !closed) irA(HUB, false); }, 160);
  }
  function openApp(a) {
    setS(1);
    if (cfg.abrirApp) { try { if (cfg.abrirApp(a.url, a.k) !== false) return; } catch (e) {} }   // la app decide (p. ej. el panel del Hub)
    irA(a.url, cfg.app === "hub");
  }
  function nope() { E.body.animate && E.body.animate([{ translate: "0 0" }, { translate: "-4px 0" }, { translate: "4px 0" }, { translate: "-2px 0" }, { translate: "0 0" }], { duration: 420, easing: "ease-out" }); }
  function multi() { return APPS.filter(function (a) { return a.k !== cfg.app && (!allowed || allowed.indexOf(a.k) >= 0); }).length > 0; }
  /* El enviar del mismo editor: el más cercano subiendo desde el botón encajado (el Hub pinta otras conversaciones al lado). */
  function dockEnviar() {
    for (var p = dock.el && dock.el.parentElement; p && p !== d.body; p = p.parentElement) { var b = p.querySelector("[data-sa-dock-enviar]"); if (b) return b; }
    return null;
  }
  function onDock(n) {
    activity();
    if (n >= 2) { if (AL.min || AL.on) almaEnd(false); else if (almaOk()) almaMini(); else nope(); return; }
    try { dock.el.click(); } catch (e) {} surge();
  }
  /* Un toque simple: lo decide saNavToque (nunca lleva al Hub). Sin opciones, en el inicio no abre un menú vacío: se sacude. */
  function onSingle() {
    if (CV.on) { convCerrar(); return; }
    if (dock.on) { onDock(1); return; } activity();
    var a = saNavToque(st.S, onHome(), hayItems());
    if (a === "inicio") { surge(); go(cfg.home.k); } else if (a === "s1") setS(1); else if (a === "s2") setS(2); else nope();
  }
  /* Al abrir la app: la roca empieza con las opciones a la vista (estado 2) en cuanto se ve. El cierre por inactividad
     (armIdle) sigue igual. No en el editor, la escena del inicio de Alma ni las páginas que cuentan sus toques. */
  function abrirAlEntrar() {
    if (!entrada || !root || root.hidden) return; entrada = false;
    if (dock.on || AL.esc || cfg.alToques || !hayItems() || st.S !== 1) return;
    setS(2);
  }
  /* Doble toque: con un abanico abierto lo cierra; en el estado 1 o 2 sube un nivel (lo decide saNavDoble). */
  function onDouble() {
    activity();
    if (CV.on) { convCerrar(); return; }
    if (st.S === 3) { setS(1); return; } if (st.S === 4) { setS(2); return; }
    var a = saNavDoble(onHome(), cfg.app === "hub", spacio(), dondeEstoy());
    if (a === "inicio") { setS(1); surge(); go(cfg.home.k); }
    else if (a === "hub") goHub();
    else if (a === "apps" && multi()) openFan("apps");   // la cima del Hub: el abanico de apps
    else if (a === "conv") convAbrir();   // donde se miran las conversaciones: el abanico de conversaciones relevantes (#1102 T3)
    else nope();
  }

  /* ================= abanico de conversaciones (#1102 T3; Juan, 27-nov-2026, R = A) =================
     Doble toque a la roca donde se miran las conversaciones (la vista Alma del Hub; lo decide saNavDoble): burbujas de
     las conversaciones relevantes alrededor de la roca. Cerca: las urgentes (punto rojo) y la que espera tu decisión; más afuera: los temas que tocaste hoy y otras personas que necesitan
     algo. Cada burbuja: foto o iniciales, el ícono del canal o de la esfera y su momento. Arriba, «Todas las conversaciones
     →» (la vista B de alma/conversaciones.html) y «Apps» (el abanico de apps de siempre). Lo que llega del servidor
     (bandeja op «relevantes», momentos.js; sin IA) deja una copia en el teléfono para abrir al instante la próxima vez: solo
     la lista cerrada SACopia.conv (js/sa-copia.js; lugar, canal, esfera, urgente y hora), en sa_foto:nav:1:conv:<correo>,
     24 h y se borra al cerrar sesión. Sin nombres, fotos, iniciales ni ids: la copia sale con rayas, dice «Actualizando…»
     y sus burbujas no son botón hasta que llega lo fresco. */
  var CV = { on: false, el: null, datos: null };
  function convClave() { var p = null; try { p = w.SASesion && w.SASesion.perfilRapido ? w.SASesion.perfilRapido() : null; } catch (x) {} var e = String((p && p.email) || "").toLowerCase(); return e ? "sa_foto:nav:1:conv:" + e : ""; }
  try { localStorage.removeItem("sa_conv_relev"); } catch (e) {}   // la copia completa de antes (traía nombres de huéspedes)
  var CV_CANAL = { whatsapp: ["#25D366", "W"], booking: ["#003580", "B"], airbnb: ["#FF5A5F", "A"], vrbo: ["#245ABC", "V"], expedia: ["#1E2A55", "E"], instagram: ["#DD2A7B", "I"], messenger: ["#0084FF", "M"], directa: ["#8A8580", "D"], correo: ["#6F6867", "@"], llamada: ["#E9826A", "☎"], hospitable: ["#3E3F3F", "H"] };
  var CV_ESF = { "Propósito": ["#E9826A", "#C9705E", "#F2B08F"], "Relaciones": ["#D99AA0", "#B06F7A", "#F0C4C3"], "Finanzas": ["#8FB38C", "#5F8A5E", "#C3D9B8"], "Health": ["#E3A47F", "#C47E52", "#F3CDA6"], "Comunidad": ["#8FA5C8", "#5F7BA8", "#C2D0E6"], "Esencia": ["#A9A4CC", "#7C76A8", "#D5D1EA"] };
  var CV_ESF_K = { proposito: "Propósito", relaciones: "Relaciones", finanzas: "Finanzas", health: "Health", comunidad: "Comunidad", espiritualidad: "Esencia" };
  var CV_CSS = "#san-conv{position:fixed;inset:0;z-index:879;opacity:0;transition:opacity .28s ease;font-family:Montserrat,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}" +
    "#san-conv.on{opacity:1}#san-conv .cv-velo{position:absolute;inset:0;background:rgba(250,248,246,.78);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}" +
    "#san-conv .cv-b{position:absolute;width:90px;margin-left:-45px;display:flex;flex-direction:column;align-items:center;gap:3px;border:0;background:transparent;padding:0;cursor:pointer;text-align:center;transform:scale(.6);opacity:0;transition:transform .42s cubic-bezier(.3,1.35,.55,1),opacity .25s ease}" +
    "#san-conv.on .cv-b{transform:none;opacity:1}#san-conv .cv-av{position:relative;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;color:#fff;font:600 18px Montserrat,sans-serif;background-size:cover;background-position:center;box-shadow:0 0 0 3px #fff,0 10px 22px -12px rgba(70,50,40,.55)}" +
    "#san-conv .cv-tema{background:#fff;border:2px solid var(--c);color:var(--c)}" +
    "#san-conv .cv-copia{cursor:default}#san-conv .cv-copia .cv-av{opacity:.55}#san-conv .san-raya{display:inline-block;vertical-align:middle;height:.72em;border-radius:6px;background:#EFEBE6}" +
    "#san-conv .cv-cn{position:absolute;right:-4px;bottom:-4px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font:700 11px/1 Montserrat,sans-serif;box-shadow:0 0 0 2px #fff}" +
    "#san-conv .cv-rojo{position:absolute;right:-2px;top:-2px;width:14px;height:14px;border-radius:50%;background:#C0392B;box-shadow:0 0 0 2.5px #fff}" +
    "#san-conv .cv-n{font:600 12.5px/1.15 Montserrat,sans-serif;color:#3E3F3F;max-width:90px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}" +
    "#san-conv .cv-m{font:600 10.5px/1.2 Montserrat,sans-serif;max-width:90px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}" +
    "#san-conv .cv-arriba{position:absolute;display:flex;gap:8px;transform:translateX(-50%);white-space:nowrap}" +
    "#san-conv .cv-p{border:0;border-radius:999px;background:#fff;color:#3E3F3F;font:600 13px Montserrat,sans-serif;padding:0 16px;min-height:40px;box-shadow:0 8px 20px -12px rgba(70,50,40,.45);cursor:pointer}" +
    "#san-conv .cv-p.cv-apps{background:rgba(255,255,255,.6);color:#6F6867}#san-conv .cv-nota{position:absolute;left:50%;transform:translateX(-50%);font:500 12.5px Montserrat,sans-serif;color:#8A8580;white-space:nowrap}" +
    "html.san-conv-on .san-scope .san-hint{opacity:0!important;pointer-events:none}" +
    "html.san-conv-on .san-slothost{z-index:880}" +   /* la roca en su ranura del encabezado se ve sobre el velo */
    "@media (prefers-reduced-motion:reduce){#san-conv,#san-conv .cv-b{transition:none}}";
  function convAbrir() {
    if (!w.ALMA || !w.ALMA.bandeja) { if (multi()) openFan("apps"); else nope(); return; }
    setS(1); surge(); hideHint();
    var k = convClave(), c = k && w.SACopia ? w.SACopia.leer(k) : null;
    CV.datos = c && c.datos && Array.isArray(c.datos.burbujas) && c.datos.burbujas.length ? c.datos.burbujas : null;
    convPintar(CV.datos ? "Actualizando…" : "Buscando lo relevante…");
    w.ALMA.bandeja({ op: "relevantes" }).then(function (r) {
      if (!CV.on) return;
      if (!r || !r.ok) { if (!CV.datos) { convCerrar(); if (multi()) openFan("apps"); } else convPintar("Sin conexión · es lo de la última vez."); return; }
      CV.datos = r.burbujas || []; if (k && w.SACopia) w.SACopia.guardar(k, "conv", r);
      convPintar(CV.datos.length ? "" : "Nada urgente ahora. Todo va en orden.");
    }, function () { if (CV.on) convPintar(CV.datos ? "Sin conexión · es lo de la última vez." : "Sin conexión."); });
  }
  function convCerrar() {
    if (!CV.el) { CV.on = false; d.documentElement.classList.remove("san-conv-on"); return; }
    var el = CV.el; CV.on = false; CV.el = null; el.classList.remove("on"); d.documentElement.classList.remove("san-conv-on");
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
  }
  /* La app puede abrir la conversación en su misma página (cfg.abrirConv; el inicio de Alma, #aligerar-inicio): sin cargar otra. */
  function convIr(url) { convCerrar(); if (cfg && cfg.abrirConv) { try { if (cfg.abrirConv(url)) return; } catch (e) {} } irA(url, false); }
  function convHora(ts) { var n = w.SABusca && w.SABusca.tsHoja ? w.SABusca.tsHoja(ts) : 0; return n ? w.SAHora.texto(n) : ""; }
  function convBurbuja(b) {
    var x = d.createElement("button"); x.type = "button"; x.className = "cv-b" + (b.copia ? " cv-copia" : "");
    var av = d.createElement("span"), cn = d.createElement("span"), n = d.createElement("span"), m = d.createElement("span");
    if (b.tipo === "tema") {
      var e = CV_ESF[b.esfera] || CV_ESF["Propósito"];
      av.className = "cv-av cv-tema"; av.style.setProperty("--c", e[0]); av.textContent = (b.nombre || "·").charAt(0).toUpperCase(); cn.className = "cv-cn"; cn.style.background = e[0]; cn.textContent = "✦";
      m.style.color = e[1]; m.textContent = "Tocaste " + convHora(b.ts);
      x.setAttribute("aria-label", (b.copia ? "Un tema" : b.nombre) + ", tema de " + b.esfera + ", " + m.textContent);
      if (!b.copia) x.onclick = function () { convIr(HUB + "/alma/conversaciones.html?tab=tema&tema=" + encodeURIComponent(b.id)); };
    } else {
      var z = CV_ESF[CV_ESF_K[b.esfera] || b.esfera] || CV_ESF["Propósito"], k = CV_CANAL[b.canal] || CV_CANAL.directa;
      av.className = "cv-av"; av.style.backgroundImage = b.foto ? 'url("' + String(b.foto).replace(/"/g, "") + '")' : "linear-gradient(135deg," + z[2] + "," + z[0] + ")";
      if (!b.foto) av.textContent = b.ini || "·";
      cn.className = "cv-cn"; cn.style.background = k[0]; cn.textContent = k[1];
      if (b.rojo) { var r = d.createElement("i"); r.className = "cv-rojo"; av.appendChild(r); }
      m.style.color = b.rojo ? "#C0392B" : b.decision ? "#B5624E" : "#8A8580"; textoORaya(m, b.momento === null ? null : b.momento || "", "48px");
      x.setAttribute("aria-label", (b.copia ? "Una conversación" : b.nombre) + ": " + (b.momento || ""));
      if (!b.copia) x.onclick = function () { convIr(HUB + "/alma/bandeja.html?p=" + encodeURIComponent(b.id)); };
    }
    if (b.copia) x.setAttribute("aria-disabled", "true");   // la copia no es botón: nada se decide con ella
    av.appendChild(cn); n.className = "cv-n"; textoORaya(n, b.nombre === null ? null : b.nombre || "", "56px"); m.className = "cv-m";
    x.appendChild(av); x.appendChild(n); x.appendChild(m); return x;
  }
  function convPintar(nota) {
    if (!d.getElementById("san-conv-css")) { var st0 = d.createElement("style"); st0.id = "san-conv-css"; st0.textContent = CV_CSS; d.head.appendChild(st0); }
    var el = CV.el, nuevo = !el; d.documentElement.classList.add("san-conv-on");
    if (nuevo) { d.addEventListener("keydown", function esc(e) { if (e.key === "Escape" && CV.on) { convCerrar(); d.removeEventListener("keydown", esc); } }); el = d.createElement("div"); el.id = "san-conv"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Conversaciones relevantes"); CV.el = el; CV.on = true; d.body.appendChild(el); }
    el.innerHTML = ""; var velo = d.createElement("div"); velo.className = "cv-velo"; velo.onclick = convCerrar; el.appendChild(velo);
    var fr = E.face.getBoundingClientRect(), vw = VW(), vh = VH(), cx = fr.left + fr.width / 2, cy = fr.top + fr.height / 2;
    /* Dos filas en arco, como en el prototipo R-A: cerca (a ~125 px de la roca) y afuera (a ~255 px); hacia arriba si la
       roca está abajo y hacia abajo si está arriba. Lo ancho se limita a la pantalla (nada se sale ni se encima). */
    var abajo = cy > vh / 2, sg = abajo ? -1 : 1, mitad = Math.min(vw / 2, 260);
    /* El arco se centra en la roca, pero sin salirse: con la roca en una esquina (la ranura del encabezado de la Bandeja y
       Conversaciones) se corre hacia adentro para que las burbujas no se encimen contra el borde. */
    var ax = Math.max(mitad, Math.min(vw - mitad, cx));
    var L = CV.datos || [], cerca = L.filter(function (b) { return b.anillo === 1; }), lejos = L.filter(function (b) { return b.anillo !== 1; });
    var poner = function (lista, base, alza, rx) {
      lista.forEach(function (b, i) {
        var n = lista.length, t = n === 1 ? 90 : 180 - (20 + 140 * i / (n - 1)), a = t * Math.PI / 180;
        var x = Math.max(54, Math.min(vw - 54, ax + rx * Math.cos(a))), up = base + alza * Math.sin(a), y = sg < 0 ? cy - up - 29 : cy + up - 29;
        var bb = convBurbuja(b); bb.style.left = x.toFixed(0) + "px"; bb.style.top = Math.max(8, Math.min(vh - 120, y)).toFixed(0) + "px"; bb.style.transitionDelay = (i * 35) + "ms"; el.appendChild(bb);
      });
    };
    poner(cerca, 118, 26, Math.min(cerca.length > 2 ? 118 : 80, mitad - 56));
    poner(lejos, 250, 34, mitad - 54);
    var arr = d.createElement("div"); arr.className = "cv-arriba";
    var yA = sg < 0 ? cy - 372 : cy + 392;   // hacia abajo, debajo de los nombres de la fila de afuera yA = Math.max(16, Math.min(vh - 56, yA));
    arr.style.left = Math.max(150, Math.min(vw - 150, ax)) + "px"; arr.style.top = yA + "px";
    var todas = d.createElement("button"); todas.type = "button"; todas.className = "cv-p"; todas.textContent = "Todas las conversaciones →";
    todas.onclick = function () { convIr(HUB + "/alma/conversaciones.html?vista=todas"); }; arr.appendChild(todas);
    if (multi()) { var ap = d.createElement("button"); ap.type = "button"; ap.className = "cv-p cv-apps"; ap.textContent = "Apps"; ap.onclick = function () { convCerrar(); openFan("apps"); }; arr.appendChild(ap); }
    el.appendChild(arr);
    if (nota) { var nt = d.createElement("div"); nt.className = "cv-nota"; nt.textContent = nota; nt.style.top = (cy + sg * 150 - 10) + "px"; el.appendChild(nt); }
    if (nuevo) requestAnimationFrame(function () { requestAnimationFrame(function () { if (CV.el === el) el.classList.add("on"); }); });
    else el.classList.add("on");
  }

  /* ================= gestos del botón central ================= */
  var pid = null, taps = 0, downAt = null, lpT = null, tapT = null, chT = null, grab = [0, 0], hist = [], prevS = 1, moved = false;
  function unCharge() { clearTimeout(chT); E.core.classList.remove("charge"); E.face.classList.remove("charge"); E.body.classList.remove("charge"); }
  function release() { clearTimeout(lpT); unCharge(); E.face.classList.remove("pressed"); E.body.classList.remove("pressed"); E.core.classList.remove("hot"); }
  function bindCore() {
    var f = E.face;
    f.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return; e.preventDefault();
      if (RD.on) { ruedaCierra(); return; }   // con la rueda abierta, tocar la roca la cierra
      try { f.setPointerCapture(e.pointerId); } catch (x) {} pid = e.pointerId;
      f.classList.add("pressed"); E.body.classList.add("pressed"); E.core.classList.add("hot"); moved = false;
      if (hosted) { var fr0 = E.face.getBoundingClientRect(); px.x = px.t = fr0.left + fr0.width / 2; py.x = py.t = fr0.top + fr0.height / 2; px.v = py.v = 0; }
      downAt = [e.clientX, e.clientY]; grab = [e.clientX - px.x, e.clientY - py.x];
      clearTimeout(lpT);
      if (RD.mover) { ruedaMoverFin(); startDrag(); } else lpT = setTimeout(mantener, LONG_MS);   // mantener: la rueda (Hub #1209 T6); tras «Mover», arrastra ya
      clearTimeout(chT); chT = setTimeout(function () { if (downAt && !moved) { E.core.classList.add("charge"); f.classList.add("charge"); E.body.classList.add("charge"); } }, 170);
      activity(); hideHint();
    });
    f.addEventListener("pointermove", function (e) {
      if (!downAt) return;
      if (RD.on && RD.dedo) { ruedaMueve(e.clientX, e.clientY); return; }
      if (dragging) { var x = e.clientX - grab[0], y = e.clientY - grab[1]; px.x = px.t = x; py.x = py.t = y; px.v = py.v = 0; hist.push({ x: x, y: y, t: performance.now() }); if (hist.length > 8) hist.shift(); markNear(x, y); kick(); return; }
      if ((pulling || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10) && pullMove(e)) return;
      if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10) { moved = true; release(); }
    });
    function up(cancel) {
      if (!downAt) return; release(); downAt = null;
      if (RD.on && RD.dedo) { ruedaSuelta(cancel); return; }
      if (pulling) { pullEnd(); return; }
      if (dragging) { endDrag(); return; }
      if (cancel || moved) return;
      /* La página cuenta los toques (navegador de la app de Alma: 1 Alma · 2 escribe en el cuadro · 3 captura). */
      if (AL.esc && AL.escBtn) { escena(AL.escO); try { cfg.alVolver && cfg.alVolver(); } catch (x) {} return; }
      if (cfg.alToques) {
        taps++; clearTimeout(tapT);
        tapT = setTimeout(function () { var n = taps; taps = 0; tapT = null; try { cfg.alToques(n); } catch (x) {} }, TAP_MS);
        return;
      }
      /* Encajado en el editor: 1 mejora (o redacta) · 2 llama o cuelga (también con la llamada en curso). */
      if (dock.on) {
        taps++; clearTimeout(tapT);
        tapT = setTimeout(function () { var n = taps; taps = 0; tapT = null; onDock(n); }, TAP_MS);
        return;
      }
      /* Triple toque (botón en reposo): Alma por voz ahí mismo, sin abrir la piedra al centro. */
      var trio = almaOk() && !AL.on && !AL.min && st.S === 1;
      if (trio) {
        taps++; clearTimeout(tapT);
        tapT = setTimeout(function () { var n = taps; taps = 0; tapT = null; if (n >= 3) almaMini(); else if (n === 2) onDouble(); else onSingle(); }, TAP_MS);
        return;
      }
      if (dock.on || st.S === 3 || st.S === 4) { onSingle(); return; }
      if (tapT) { clearTimeout(tapT); tapT = null; onDouble(); } else tapT = setTimeout(function () { tapT = null; onSingle(); }, TAP_MS);
    }
    f.addEventListener("pointerup", function () { up(false); });
    f.addEventListener("pointercancel", function () { up(true); });
    f.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); });
    ["pointerdown", "pointerup", "touchstart", "touchend", "mousedown", "mouseup"].forEach(function (ev) { f.addEventListener(ev, function (e) { if (hosted) e.stopPropagation(); }, { passive: true }); });
    f.addEventListener("dblclick", function (e) { e.preventDefault(); });
    /* La rueda sin mantener el dedo: clic derecho, la tecla de menú o Mayús+F10 (también para quien usa teclado). */
    f.addEventListener("contextmenu", function (e) { e.preventDefault(); if (!downAt && !RD.on) ruedaAbre("boton"); });
    f.addEventListener("keydown", function (e) {
      if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) { e.preventDefault(); ruedaAbre("boton"); return; }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (dock.on) onDock(e.shiftKey ? 2 : 1); else e.shiftKey ? onDouble() : onSingle(); }
      else if (e.altKey && /^Arrow/.test(e.key)) {
        e.preventDefault(); var r = st.anchor[0], c = st.anchor[1];
        if (e.key === "ArrowUp") r = r === "b" ? "m" : "t"; if (e.key === "ArrowDown") r = r === "t" ? "m" : "b";
        if (e.key === "ArrowLeft") c = c === "r" ? "c" : "l"; if (e.key === "ArrowRight") c = c === "l" ? "c" : "r";
        var a = r + c; if (a === "mc") return; if (r === "m") a = c === "l" ? "ml" : c === "r" ? "mr" : a; prevS = st.S; moveTo(a, 0, 0);
      }
    });
  }
  function onKey(e) { if (e.key !== "Escape" || !root) return; if (RD.on) { ruedaCierra(true); return; } if (AL.on) almaEnd(false); else if (st.S !== 1) setS(1); }
  function placeDots() { E.dots.querySelectorAll(".san-dot").forEach(function (s) { var p = anchorPt(s.dataset.a); s.style.left = p.x + "px"; s.style.top = p.y + "px"; }); }
  function startDrag() {
    /* sacarlo del botón de la página mueve el nodo y el navegador suelta la captura del dedo: se vuelve a capturar */
    var was = hosted; hostOut(); if (was && pid != null) { try { E.face.setPointerCapture(pid); } catch (x) {} }
    unCharge(); E.scrim.classList.add("moving"); dragging = true; libreHasta = 0; prevS = st.S; zoom.to(K(), .45, .85);
    E.face.classList.remove("pressed"); E.face.classList.add("lift"); E.body.classList.remove("pressed", "charge"); E.body.classList.add("lift"); E.core.classList.add("lifted"); d.body.classList.add("san-dragging");
    try { getSelection().removeAllRanges(); } catch (e) {}
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
    st.S = 1; cancelPend(navP.concat(fanP, fanW, arm));
    arm.forEach(function (s) { s.to(0, .26, 1); }); navP.forEach(function (s) { s.to(0, .2, 1); }); fanP.forEach(function (s) { s.to(0, .2, 1); }); fanW.forEach(function (s) { s.to(0, .2, 1, 0); });
    E.face.dataset.mode = "idle"; E.catch.classList.remove("on");
    ptsCache = null; var pc = {}; ANCH.forEach(function (a) { pc[a] = anchorPt(a); }); ptsCache = pc;
    placeDots(); E.dots.classList.add("on"); hist = [{ x: px.x, y: py.x, t: performance.now() }]; kick();
  }
  function project(v) { var dd = .99; return (v / 1000) * dd / (1 - dd); }
  function nearest(x, y, raw) { var b = null, bd = 1e9; ANCH.forEach(function (a) { var p = anchorPt(a, raw), dd = Math.hypot(p.x - x, p.y - y); if (dd < bd) { bd = dd; b = a; } }); return b; }
  function markNear(x, y) {
    var n = nearest(x, y); E.dots.querySelectorAll(".san-dot").forEach(function (s) { s.classList.toggle("near", s.dataset.a === n); });
    /* acercarlo a la ranura del encabezado ya va abriendo espacio */
    var p = ptsCache && ptsCache[n]; if (p && p.slot) { var sl = slotFor(n); if (sl) slotPush(sl.el); } else if (slotEl) slotPull();
  }
  function endDrag() {
    dragging = false; E.face.classList.remove("lift"); E.body.classList.remove("lift"); E.core.classList.remove("lifted", "hot"); d.body.classList.remove("san-dragging"); E.dots.classList.remove("on");
    var a = hist[0], b = hist[hist.length - 1], dt = Math.max(16, b.t - a.t), vx = (b.x - a.x) / dt * 1000, vy = (b.y - a.y) / dt * 1000;
    if (performance.now() - b.t > 90) vx = vy = 0;
    var to = nearest(px.x + project(vx), py.x + project(vy)), pt = ptsCache && ptsCache[to]; ptsCache = null;
    if (pt && pt.dock) { E.scrim.classList.remove("moving"); redock(); if (navigator.vibrate) try { navigator.vibrate(6); } catch (e) {} return; }
    if (AL.escBtn) AL.escPos = to;
    moveTo(to, vx, vy, !AL.escBtn);
    if (navigator.vibrate) try { navigator.vibrate(6); } catch (e) {}
  }
  function moveTo(a, vx, vy, abrir, depaso) {
    if (ANCH.indexOf(a) < 0) a = "bc";   // el botón solo vive en una de las 8 de alrededor (el centro es de la piedra)
    if (dock.on || dock.el) { dock.out = true; setDocked(false); }
    zoom.to(K(), .5, .8);
    st.anchor = a; if (!depaso && !cfg.posFija) setCk("sa_nav_pos", a);   // de paso: se aparta un momento, no cambia tu lugar
    if (!depaso && cfg.alMover) { try { cfg.alMover(a); } catch (x) {} }   // la página guarda su propio lugar
    var p = anchorPt(a); px.to(p.x, .46, .78, vx); py.to(p.y, .46, .78, vy); placeScrim();
    if (p.slot) { var sl = slotFor(a); if (sl) slotPush(sl.el); } else slotPull();
    setTimeout(dockSchedule, 700);
    setTimeout(function () { if (E.scrim) E.scrim.classList.remove("moving"); }, 250);
    var back = abrir || prevS === 2 || prevS === 4 ? 2 : 1; prevS = 1;   /* al soltarla en una de las 8 posiciones se abre el navegador */
    setTimeout(function () { if (!root) return; st.S = 0; setS(back); }, 170);
  }
  var vvRaf = 0, vvH = 0, vvO = 0;
  function onVV() {
    if (vvRaf) return;
    vvRaf = requestAnimationFrame(function () {
      vvRaf = 0; var h = VH(), o = w.visualViewport ? w.visualViewport.offsetTop || 0 : 0;   // el alto o lo que se corrió el visor (teclado)
      if (Math.abs(h - vvH) < 2 && Math.abs(o - vvO) < 2) return; vvH = h; vvO = o; medir();
      if (!root || dragging || dock.on || AL.on || pulling) return;
      measureBottom(); var p = anchorPt(st.anchor); px.t = p.x; py.t = p.y; geo = fanGeo(st.anchor, fanEls.length, st.S === 2 || st.S === 4); kick();
    });
  }
  function onResize() { if (!root) return; medir(); if (RD.on && RD.tam !== VW() + "x" + VH()) ruedaCierra();   // la rueda: solo si cambió el tamaño de verdad (girar), no por las medidas de rutina
    if (AL.min) islaAlma();   // girar el aparato puede traer o quitar la isla (Decisión 059 (docs/decisiones/059-alma-vive-en-la-isla.md))
    if (TP.pt && TP.a && TP.hueco) { var qh = TP.a === "hueco" ? huecoPt(TP.hueco, TP.el) : anchorPt(TP.a, true); TP.pt = { x: qh.x, y: qh.y, s: TP.pt.s }; }   // en el hueco de una hoja: su lugar, medido otra vez, al mismo tamaño
    else if (TP.pt && TP.a) { var qa = anchorPt(TP.a, true); TP.pt = { x: qa.x, y: qa.y, s: RT.boton * K() }; }   // con una hoja encima: su esquina, medida otra vez
    if (AL.vis && (AL.on || AL.esc) && !stoneDrag && TP.pt) piedraDosTiempos(stoneTarget());   // en dos tiempos, sin cortar el que ya va
    else if (AL.vis && (AL.on || AL.esc) && !stoneDrag) { var tg = AL.escPos && !AL.on ? escPosPt() : stoneTarget(); aX.to(tg.x, RS.seguir[0], RS.seguir[1]); aY.to(tg.y, RS.seguir[0], RS.seguir[1]); aS.to(tg.s, RS.seguir[0], RS.seguir[1]); } measureBottom(); if (dock.on) { dockSchedule(); return; } if (dragging) return; zoom.x = zoom.t = K(); var p = anchorPt(st.anchor); px.x = px.t = p.x; py.x = py.t = p.y; geo = fanGeo(st.anchor, fanEls.length, st.S === 2 || st.S === 4); kick(); }

  /* El pulso (luz y tamaño) son animaciones CSS con la misma duración, montadas en el mismo instante: corren en el
     compositor, sin trabajo de JavaScript por cuadro, y siguen sincronizadas. */

  /* ================= guía de primera vez ================= */
  function hideHint() { if (E.hint && E.hint.classList.contains("on")) { E.hint.classList.remove("on"); setCk("sa_nav_hint", "1"); } }
  function showHint() {
    if (!root || root.hidden || AL.esc || getCk("sa_nav_hint")) return;
    var dt = E.hint.children[1]; if (dt && !spacio()) dt.lastChild.textContent = " · atrás (inicio)";   /* app que no es de Spacio AM: no sube al Hub */
    var v = inward(st.anchor); E.hint.style.left = (px.t + v[0] * 76) + "px"; E.hint.style.top = (py.t + v[1] * 76) + "px";
    E.hint.dataset.side = v[1] < 0 ? "up" : v[1] > 0 ? "down" : v[0] > 0 ? "right" : "left";
    E.hint.classList.add("on"); setTimeout(hideHint, 6500);
  }

  /* ================= apps permitidas ================= */
  function loadAllowed() {
    if (cfg.apps) { allowed = cfg.apps.slice(); return; }
    allowed = [cfg.app];
    var v = w.SASesion && w.SASesion.verificar ? w.SASesion.verificar() : null;
    if (v && v.then) v.then(function (prof) {
      if (!prof || !root) return;
      var ap = prof.apps || {}, no = /^(no|0|false|-|—|ninguno|sin acceso)?$/i;
      if (typeof ap === "string") ap = ap.split(/[\s,;]+/);
      allowed = Array.isArray(ap) ? ap.map(function (k) { return String(k).toLowerCase(); }) : Object.keys(ap).filter(function (k) { return !no.test(String(ap[k] == null ? "" : ap[k]).trim()); });
      if (/admin/i.test(String(prof.rol || prof.role || ""))) allowed = APPS.map(function (a) { return a.k; });
      if (allowed.indexOf(cfg.app) < 0) allowed.push(cfg.app);
      if (st.fan === "apps") buildFan("apps");
    });
  }

  /* ================= Alma por voz =================
     Presiona el botón y deslízalo hacia el centro (antes de que se active mover): el mismo botón sube al centro
     convertido en la piedra y empieza la conversación de voz. La app da el proveedor en cfg.alma:
       { prepare(): adelanta la conexión, start(h): Promise<{ end(), level(), sendText(t), chat(on) }> }
     h = { status(texto), message(origen 'ai'|'user', texto), ended(), error(texto) }. */
  var AL = { on: false, min: false, chat: false, ses: null, vis: false, built: false, breath: 0, loop: false };
  /* Cómo trabaja Alma (vozmodo.js del Hub): «conversacion» (de fábrica) o «instruccion». La página lo pone con SANav.modoVoz
     al leerlo del Hub; aquí queda una copia en el teléfono para el primer toque, antes de que conteste el Hub. */
  var VM = { modo: "conversacion" };
  try { if (localStorage.getItem("sa_modo_voz") === "instruccion") VM.modo = "instruccion"; } catch (x) {}
  /* Gelatina de la voz: J.v tamaño extra (resorte poco amortiguado que sigue la envolvente de la voz),
     J.w deformación (bamboleo) que se dispara en cada pico o subida brusca de la voz. */
  var J = { env: 0, slow: 0, v: 0, vv: 0, w: 0, wv: 0, ang: 0, lt: 0, pk: 0, p: 0 };
  function jReset() { J.env = J.slow = J.v = J.vv = J.w = J.wv = 0; J.lt = 0; }
  /* Los números de la gelatina son los de ROCA.gelatina (los mismos en Swift: RocaTokens.Gelatina, RocaPulso.Gelatina). */
  var GJ = ROCA.gelatina;
  function jStep(t, lv) { jPaso(J, t, lv); }
  /* Un paso de la gelatina sobre un estado J cualquiera: el de la roca (J) o el de otro botón que se mueve con una voz
     (SANav.gelatina: el micrófono de las pruebas, la roca en Modo instrucción). Una sola fórmula. */
  function jPaso(J, t, lv) {
    var dt = J.lt ? Math.min(.05, (t - J.lt) / 1000) : .016; J.lt = t;
    var pe = J.env;
    J.env += (lv - J.env) * (lv > J.env ? GJ.sube : GJ.baja);          /* sube rápido, baja suave */
    J.slow += (lv - J.slow) * GJ.lenta;
    if (lv - J.slow > GJ.pico && t - J.pk > GJ.pico_ms) {              /* pico: golpe de rebote + bamboleo */
      var g = Math.min(1, lv - J.slow); J.pk = t;
      J.vv += GJ.golpe * g; J.wv += (Math.random() < .5 ? -1 : 1) * GJ.golpe_bamboleo * g; J.ang = Math.random() * Math.PI;
    }
    J.wv += (J.env - pe) * GJ.estira;                                   /* las subidas también estiran */
    var wn = 2 * Math.PI / GJ.resorte_s, k = wn * wn, c = 2 * GJ.amortiguacion * wn;  /* tamaño: gelatina con rebote */
    J.vv += (-k * (J.v - J.env * GJ.envolvente) - c * J.vv) * dt; J.v += J.vv * dt;
    var wn2 = 2 * Math.PI / GJ.bamboleo_s, k2 = wn2 * wn2, c2 = 2 * GJ.bamboleo_amortiguacion * wn2;
    J.wv += (-k2 * J.w - c2 * J.wv) * dt; J.w += J.wv * dt;
    if (J.v > GJ.tope) { J.v = GJ.tope; if (J.vv > 0) J.vv *= GJ.rebote_tope; }
    if (J.v < GJ.piso) { J.v = GJ.piso; if (J.vv < 0) J.vv *= GJ.rebote_piso; }     /* nunca más chica que su tamaño en reposo */
    J.w = clamp(J.w, -GJ.bamboleo_max, GJ.bamboleo_max);
    J.p = (1 - Math.cos(2 * Math.PI * ((t % PULSE) / PULSE))) / 2;
  }
  var PULL_MIN = 14, PULL_GO = 88, PULL_END = 70, pulling = 0, pullAlong = 0, pullS = null;
  var aX, aY, aS, aSq, aDX, aDY, aL, aH;

  /* ================= anillo (QRing / Colmi en modo «Touch Control») =================
     El anillo no tiene un botón que la página pueda leer: se comporta como un dedo invisible que toca SIEMPRE el mismo
     punto de la pantalla. Un dedo nunca cae dos veces en el mismo píxel; el anillo sí. Se aprende ese punto solo (tres
     toques idénticos seguidos) y desde entonces los toques en ese punto son del anillo: no tocan la página y controlan
     a Alma. Por app y por equipo (localStorage). SANav.anillo(false) lo olvida; SANav.anillo(true) vuelve a aprender.
       sin llamada ....... 1 toque: menú · 2 toques: apps · 3 toques: Alma por voz minimizada · deslizar: 8 posiciones
       menú abierto ...... ↑↓ marcan una opción (dan la vuelta, no salen) · 2 toques: abre sus opciones o entra · 1 toque: cierra
       opciones abiertas . ↑↓ marcan (dan la vuelta) · 2 toques: abre la marcada · 1 toque: vuelve a la barra
       Alma minimizada ... deslizar ↑: al centro (luego ↑↓ la mueven) · 1 toque: al centro · 2 toques: termina
       Alma al centro .... deslizar ↓: termina · deslizar ↑: se minimiza arriba · 1 toque: pausa el micrófono (como mucho 30 s) */
  var RING = { pt: null, prev: [], taps: 0, tT: null, on: false, aprender: false };
  function anilloCargar() { try { var v = JSON.parse(localStorage.getItem("sa_anillo") || "null"); if (v && v.fx >= 0 && v.fy >= 0) RING.pt = v; } catch (x) {} }
  function anilloPunto() { return RING.pt ? { x: RING.pt.fx * VW(), y: RING.pt.fy * VH() } : null; }
  function anilloEs(t) { var p = anilloPunto(); return !!p && Math.abs(t.clientX - p.x) <= 4 && Math.abs(t.clientY - p.y) <= 4; }
  /* Recorrido de las 8 posiciones con el anillo, como lo pensó Juan: «arriba» sube por los lados y en el borde de arriba
     va y viene entre el centro y la esquina izquierda; «abajo» baja por los lados y en el borde de abajo va y viene entre
     el centro y la esquina derecha. Ej.: esquina sup. derecha ↑ centro sup. ↑ esquina sup. izq.; ahí ↓ baja y ↑ vuelve
     a la derecha. */
  var RING_SUBE = { tl: "tc", tc: "tl", tr: "tc", ml: "tl", mr: "tr", bl: "ml", bc: "bl", br: "mr" };
  var RING_BAJA = { tl: "ml", tc: "tr", tr: "mr", ml: "bl", mr: "br", bl: "bc", bc: "br", br: "bc" };
  /* Recorrido alrededor de la pantalla: ↓ en el sentido del reloj, ↑ en contra. */
  var RING_RELOJ = ["tl", "tc", "tr", "mr", "br", "bc", "bl", "ml"];
  function anilloMover(dir) {
    activity();
    var i = RING_RELOJ.indexOf(st.anchor); if (i < 0) i = 5;
    var a = RING_RELOJ[(i + (dir === "down" ? 1 : RING_RELOJ.length - 1)) % RING_RELOJ.length];
    prevS = st.S; if (st.S !== 1) setS(1); moveTo(a, 0, 0);
    if (AL.min) { var v = inward(a), p = anchorPt(a); phShow("Alma sigue contigo aquí", p.x + v[0] * 90, p.y + v[1] * 90, 1600); }
  }
  function anilloAprende(t) {
    var n = performance.now(); RING.prev.push({ x: t.clientX, y: t.clientY, t: n }); RING.prev = RING.prev.filter(function (q) { return n - q.t < 5000; }).slice(-3);
    if (RING.prev.length < 3) return false;
    var a = RING.prev[0], ok = RING.prev.every(function (q) { return Math.abs(q.x - a.x) <= .6 && Math.abs(q.y - a.y) <= .6; });
    if (!ok) return false;
    RING.pt = { fx: a.x / VW(), fy: a.y / VH() }; RING.prev = []; RING.aprender = false;
    try { localStorage.setItem("sa_anillo", JSON.stringify(RING.pt)); } catch (x) {}
    if (navigator.vibrate) try { navigator.vibrate([6, 40, 6]); } catch (x) {}
    phShow("Anillo listo · 1 toque: menú · 3 toques: Alma", VW() / 2, Math.max(60, a.y - 70), 3600);
    return true;
  }
  /* Toques: 1 = menú · 2 = apps · 3 = Alma por voz minimizada. En llamada al centro, 1 toque pausa el micrófono;
     con Alma minimizada, 1 toque la trae al centro y 2 terminan. */
  /* ── Navegar dentro del menú con el anillo (jerarquía: barra de pantallas → «Más» / apps) ──
     ↑ / ↓ cambian la opción marcada · 1 toque entra (abre la pantalla o despliega «Más») · 2 toques regresan un nivel ·
     doble ↓ (dos deslizar hacia abajo seguidos) vuelve siempre al estado 1. */
  function anilloNivel() { return st.S === 3 || st.S === 4 ? "fan" : st.S === 2 ? "bar" : ""; }
  function anilloLista() { return anilloNivel() === "fan" ? fanEls : anilloNivel() === "bar" ? itemEls : []; }
  function anilloFoco(i) {
    root.querySelectorAll(".san-foco").forEach(function (b) { b.classList.remove("san-foco"); });
    if (i < 0) { RING.foco = -1; RING.nivel = ""; return; }
    var L = anilloLista(); if (!L.length) { RING.foco = -1; return; }
    RING.foco = ((i % L.length) + L.length) % L.length; RING.nivel = anilloNivel();
    var b = L[RING.foco] && L[RING.foco].firstChild; if (b) b.classList.add("san-foco");
  }
  function anilloFocoInicial() {
    var i = 0;
    if (anilloNivel() === "bar") shown.forEach(function (it, j) { if (it.k === cfg.current) i = j; });
    setTimeout(function () { anilloFoco(i); }, 30);
  }
  function anilloMenuMover(dir) { activity(); if (RING.nivel !== anilloNivel()) { anilloFocoInicial(); return; } var n = anilloLista().length || 1; anilloFoco(((RING.foco < 0 ? 0 : RING.foco) + (dir === "down" ? 1 : -1) + n) % n); }   // da la vuelta en los dos sentidos
  function anilloMenuEntrar() {
    activity(); var nv = anilloNivel(), i = RING.foco < 0 ? 0 : RING.foco;
    if (nv === "bar") {
      var it = shown[i]; if (!it) return;
      if (it.k === "__more") { openFan("more"); anilloFocoInicial(); return; }
      go(it.k); setS(1); anilloFoco(-1); return;
    }
    if (nv === "fan") { var f = fanList[i]; if (!f) return; var wasMore = st.fan === "more"; f.tap(); if (wasMore && st.S !== 1) setS(1); anilloFoco(-1); }
  }
  /* Estado 2 con el anillo: doble toque sobre la opción marcada abre sus opciones en abanico (sin opciones: se sacude). */
  function anilloSub() {
    var i = RING.nivel === "bar" && RING.foco >= 0 ? RING.foco : -1, it = i >= 0 ? shown[i] : null, k = it ? it.k : cfg.current;
    if (k !== "__more" && !subDe(k)) { go(k); setS(1); anilloFoco(-1); return; }   // sin opciones de adentro: entra directo
    if (openSub(k)) anilloFocoInicial();
  }
  function anilloMenuAtras() {
    activity();
    if (st.S === 4) { setS(2); anilloFocoInicial(); return; }
    setS(1); anilloFoco(-1);
  }
  /* La pausa del anillo nunca queda pegada (guardia #1550): dura como mucho RING_PAUSA_MS y se abre sola; el registro de la app
     dice qué firma la puso. Decisión 032. */
  function anilloPausa(on, motivo) {
    clearTimeout(RING.pausaT); RING.pausaT = null;
    AL.mudo = !!on; if (AL.ses && AL.ses.mute) { try { AL.ses.mute(AL.mudo, motivo ? "anillo: " + motivo : ""); } catch (x) {} }
    if (AL.mudo) RING.pausaT = setTimeout(function () { RING.pausaT = null; if (AL.on && AL.mudo) { anilloPausa(false, "se abrió sola a los " + Math.round(RING_PAUSA_MS / 1000) + " s"); status("Te escucho otra vez"); } }, RING_PAUSA_MS);
  }
  function anilloAccion(n) {
    activity();
    /* Menú abierto con el anillo: 2 toques abren (en la barra, las opciones de adentro; en un abanico, la opción marcada),
       1 toque cierra (el abanico vuelve a la barra; la barra, al reposo). */
    if (!AL.on && !AL.min && st.S !== 1) { if (n >= 2) { if (st.S === 2) anilloSub(); else anilloMenuEntrar(); } else anilloMenuAtras(); return; }
    if (AL.on && !AL.chat) {
      if (n !== 1) return;
      anilloPausa(!AL.mudo, RING.firma || "");
      status(AL.mudo ? "Micrófono en pausa · toca el anillo para seguir (se abre sola en " + Math.round(RING_PAUSA_MS / 1000) + " s)" : "Te escucho"); surge(); return;
    }
    if (AL.on && AL.chat) { if (n === 1) almaChat(false); return; }
    if (dock.on) { onDock(n); return; }   // encajado en el editor: los mismos 1 · 2 toques que con el dedo
    if (AL.min) { if (n === 1) { RING.rotar = false; almaOpen(); } else if (n === 2) almaEnd(false); return; }
    if (n >= 3) { if (almaOk()) { RING.rotar = false; almaMini(); } return; }
    if (n === 2) { onDouble(); anilloFocoInicial(); } else { onSingle(); anilloFocoInicial(); }
  }
  /* Deslizar: con Alma al centro, abajo termina y arriba la minimiza arriba (al centro superior) para seguir moviéndola;
     con Alma recién minimizada (triple toque), arriba la lleva al centro; en lo demás, mueve el botón por las 8 posiciones. */
  function anilloSwipe(dir) {
    activity();
    /* Con un menú abierto: ↑ / ↓ cambian la opción y dan la vuelta dentro de las que hay; nunca salen del menú. */
    if (!AL.on && !AL.min && st.S !== 1) { anilloMenuMover(dir); return; }
    if (AL.on) { if (dir === "down") almaEnd(false); else { RING.rotar = true; minimizarEn("tc", 0, 0, false); } return; }
    if (AL.min && !RING.rotar && dir === "up") { almaOpen(); return; }
    anilloMover(dir);
  }
  /* Firma del anillo medida en el iPhone de Juan: su «dedo» es ancho (pointer width ~93 px, radio ~47; un dedo ~24 / 12).
     Un toque baja y sube en el mismo punto; al deslizar no hay arrastre: baja en un punto y SUBE ~140 px más arriba (↑) o
     más abajo (↓). Se reconoce por un ancho de 80 px o más (o por el punto aprendido, solo si el toque no trae ancho de
     dedo) y nunca llega a la página. Al deslizar, el anillo empieza en la misma columna exacta pero puede caer unos
     píxeles más arriba o abajo (±1.5 px en x, ±40 px en y). */
  /* Umbral de la firma (Juan, 11-dic-2026, guardia #1550: un pulgar apoyado de lleno mide 60-70 px y se tomaba como anillo:
     la página se tragaba el toque y la llamada quedaba en pausa). El anillo mide ~93 / 47.
     Decisión 032 (docs/decisiones/032-firma-del-anillo-y-pausa-con-limite.md). Lo revisa .github/anillo-toque.js. */
  var RING_ANCHO = 80, RING_RADIO = 40, RING_PAUSA_MS = 30000;
  function anilloFirma(e, p) {
    if (!e || e.pointerType !== "touch") return "";
    var an = e.width || 0;
    if (an >= RING_ANCHO) return "ancho " + Math.round(an) + " px";
    if (an > 1) return "";   // trae ancho de dedo: es un dedo, aunque caiga en el punto aprendido
    return p && Math.abs(e.clientX - p.x) <= 1.5 && Math.abs(e.clientY - p.y) <= 40 ? "punto aprendido" : "";
  }
  function anilloAncho(e) { return anilloFirma(e, null).indexOf("ancho") === 0; }
  /* El anillo solo vive en el teléfono (Juan, 11-dic-2026: «En el iPad las funciones touch no están funcionando»). Su firma
     (un dedo ancho, o tres toques en el mismo píxel) se midió en el iPhone; en el iPad el mismo dedo de Juan puede medir más
     (iOS da el radio del toque según la pantalla) y en el iPad con trackpad tres clics quietos caen en el mismo píxel: la
     página se tragaba esos toques como si fueran del anillo (preventDefault + stopImmediatePropagation en captura). Por
     eso los detectores del anillo solo se ponen en un teléfono (iPhone o Android); en el iPad y la computadora no existen.
     Decisión 031 (docs/decisiones/031-anillo-solo-en-el-telefono.md). Lo revisa .github/modo-aparato.js. */
  function anilloAparato(n) { return /iPhone|iPod|Android.*Mobile|Mobile.*Android/.test(String((n && n.userAgent) || "")); }
  function anilloBind() {
    if (RING.on || !anilloAparato(w.navigator)) return; RING.on = true; anilloCargar();
    var tapa = function (e) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); };
    w.addEventListener("pointerdown", function (e) {
      if (!root || RING.aprender) return;
      var firma = anilloFirma(e, anilloPunto());
      if (firma) { tapa(e); RING.dentro = true; RING.y0 = e.clientY; RING.pid = e.pointerId; RING.firma = firma; }
    }, true);
    w.addEventListener("pointermove", function (e) { if (RING.dentro && e.pointerId === RING.pid) tapa(e); }, true);
    ["pointerup", "pointercancel"].forEach(function (ev) {
      w.addEventListener(ev, function (e) {
        if (!RING.dentro || e.pointerId !== RING.pid) return; tapa(e); RING.dentro = false; RING.hasta = Date.now() + 600;
        if (ev === "pointercancel") return;
        var dy = e.clientY - RING.y0;
        /* Deslizar: mueve la roca (o entra / sale de Alma); nunca hace scroll en la página. */
        if (Math.abs(dy) > 50) { clearTimeout(RING.tT); RING.taps = 0; anilloSwipe(dy > 0 ? "down" : "up"); return; }
        RING.taps++; clearTimeout(RING.tT);
        RING.tT = setTimeout(function () { var n = RING.taps; RING.taps = 0; anilloAccion(n); }, 380);
      }, true);
    });
    /* touchmove va PASIVO (Juan, 17-dic-2026: «el scrolling… se queda atorado»): un touchmove no pasivo en el documento hace
       que el iPhone espere a la página en cada movimiento antes de desplazar. Lo del anillo se frena en touchstart (con su
       preventDefault, iOS ya no desplaza ese toque) y en pointermove; en touchmove solo se corta la propagación.
       Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md). Lo revisa .github/decision-un-scroll.js. */
    ["touchstart", "touchmove", "touchend"].forEach(function (ev) {
      var pasivo = ev === "touchmove";
      d.addEventListener(ev, function (e) {
        var t = (e.changedTouches || e.touches || [])[0];
        if (RING.dentro || (t && (t.radiusX || 0) >= RING_RADIO) || Date.now() < (RING.hasta || 0)) { if (pasivo) { e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } else tapa(e); return; }
        if (ev === "touchstart" && root && e.touches.length === 1) anilloAprende(e.touches[0]);
      }, { capture: true, passive: pasivo });
    });
    /* Por si el navegador igual manda el clic del toque del anillo. */
    d.addEventListener("click", function (e) { if (Date.now() < (RING.hasta || 0)) tapa(e); }, true);
  }
  function almaOk() { return !!(cfg && cfg.alma && cfg.alma.start); }
  /* hacia dónde queda «el centro» desde donde está el botón (encajado puede estar en cualquier lado) */
  function towardCenter() { if (!dock.on) return inward(st.anchor); var dx = VW() / 2 - px.x, dy = VH() * .42 - py.x, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }
  /* ¿se puede volver a encajar? hay botón de Alma en pantalla y el menú está fuera */
  function canRedock() { return !!(dock.el && dock.out && !dock.on && !AL.min && !AL.on); }
  var pv = [0, -1], pullT0 = 0;
  function rubber(x, lim) { return lim * (1 - Math.exp(-x / lim)); }
  function pullRender() {
    var v = pv, x = pullS.x, a = Math.abs(x), t = (x < 0 ? -1 : 1) * rubber(a, 26), lim = x < 0 ? PULL_END : PULL_GO;
    E.core.style.translate = (v[0] * t).toFixed(2) + "px " + (v[1] * t).toFixed(2) + "px";
    var ax = Math.abs(v[0]), ay = Math.abs(v[1]), s = .045 * clamp(a / lim, 0, 1.3);
    E.body.style.scale = (1 + s * ax - s * .45 * ay).toFixed(4) + " " + (1 + s * ay - s * .45 * ax).toFixed(4);
    E.core.style.setProperty("--pull", (x > 0 ? clamp(x / PULL_GO, 0, 1.2) : 0).toFixed(3));
  }
  function pullClear() { if (E.core.style.translate) { E.core.style.translate = ""; if (!AL.min) E.body.style.scale = ""; E.core.style.setProperty("--pull", "0"); } }
  function phShow(txt, x, y, ms) {
    E.ph.textContent = txt; var hw = (E.ph.offsetWidth || 240) / 2 + 10; E.ph.style.left = clamp(x, hw, VW() - hw) + "px"; E.ph.style.top = clamp(y, 30, VH() - 30) + "px"; E.ph.classList.add("on");
    clearTimeout(E.ph._t); if (ms) E.ph._t = setTimeout(function () { if (!pulling) E.ph.classList.remove("on"); }, ms);
  }
  function pullMove(e) {
    var dx = e.clientX - downAt[0], dy = e.clientY - downAt[1];
    if (pulling === 2 || (!pulling && canRedock())) {
      /* menú → volver a encajarlo en el botón de Alma: lanzarlo hacia abajo (o hacia su borde) */
      var vi = inward(st.anchor), aw = -(dx * vi[0] + dy * vi[1]), down = st.anchor[0] !== "t" && dy > 0 && Math.abs(dx) < dy * .9;
      var mag = down ? dy : (aw > 0 && Math.abs(dx * vi[1] - dy * vi[0]) < aw * .9 ? aw : 0);
      if (!pulling) { if (mag > PULL_MIN) { pulling = 2; pullT0 = performance.now(); release(); clearTimeout(tapT); tapT = null; } else if (!almaOk() || !(dx * vi[0] + dy * vi[1] > 0)) return false; }
      if (pulling === 2) {
        var l = Math.hypot(dx, dy) || 1; pv = [dx / l, dy / l]; pullAlong = l; pullS.x = pullS.t = l; pullS.v = 0;
        var fast = l > 26 && l / Math.max(1, performance.now() - pullT0) > .55, go = l >= 64 || fast;
        if (go) phShow("Suelta para volver al botón de Alma", px.x + pv[0] * 90, py.x + pv[1] * 90); else E.ph.classList.remove("on");
        kick(); return true;
      }
    }
    if (!almaOk() && !AL.min) return false;
    var v = towardCenter(), along = dx * v[0] + dy * v[1], perp = Math.abs(dx * v[1] - dy * v[0]);
    if (!pulling) {
      if (along > PULL_MIN && perp < along * .9) pulling = 1;
      else if (AL.min && along < -PULL_MIN && perp < -along * .9) pulling = -1;
      else return false;
      pv = v;
      release(); clearTimeout(tapT); tapT = null;
      if (pulling > 0 && !AL.min && cfg.alma.prepare) { try { cfg.alma.prepare(); } catch (x) {} }
    }
    pullAlong = along; pullS.x = pullS.t = pulling > 0 ? Math.max(0, along) : Math.min(0, along); pullS.v = 0;
    var go = pulling > 0 ? along >= PULL_GO : along <= -PULL_END, k = pulling > 0 ? 96 : -90;
    if (go) phShow(pulling > 0 ? (AL.min ? "Suelta para volver con Alma" : "Suelta para hablar con Alma") : "Suelta para terminar con Alma", px.x + v[0] * k, py.x + v[1] * k);
    else E.ph.classList.remove("on");
    if (go && !pullMove.buzz) { pullMove.buzz = 1; if (navigator.vibrate) try { navigator.vibrate(10); } catch (x) {} } if (!go) pullMove.buzz = 0;
    kick(); return true;
  }
  function pullEnd() {
    var dir = pulling, go = dir === 2 ? (pullAlong >= 64 || (pullAlong > 26 && pullAlong / Math.max(1, performance.now() - pullT0) > .55)) : dir > 0 ? pullAlong >= PULL_GO : pullAlong <= -PULL_END;
    pulling = 0; pullAlong = 0; E.ph.classList.remove("on"); pullS.to(0, .5, .62); moved = true;
    if (go && dir === 2) redock();
    else if (go && dir > 0) almaOpen(); else if (go && dir < 0) almaEnd(false);
  }
  function redock() {
    dock.out = false; dock.gone = 0; setS(1);
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
    dockCheck(); if (!dock.on) dockSchedule();
  }

  function almaBuild() {
    if (AL.built) return; AL.built = true;
    var ov = d.createElement("div"); ov.className = "san-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Alma");
    /* El orden es el apilado (la roca siempre visible): el fondo, los botones de la escena (lo que cae en la apertura) y
       después la piedra, que queda encima de ellos; luego el chat y las hojas, que sí la tapan (y entonces ella sube). */
    ov.innerHTML = '<div class="san-ov-bg"></div>' +
      '<div class="san-ov-ui"><div class="san-ov-st"></div><div class="san-ov-cap" data-fisica="bloque" data-material="vidrio" aria-live="polite"></div><div class="san-ov-btns">' +
      '<button type="button" class="san-ob" data-a="chat" data-fisica="bloque" data-material="solido" aria-label="Pregúntale a Alma por escrito">' + svg(P.chat, 21) + '<span>Pregúntale a Alma</span></button>' +
      '<button type="button" class="san-ob start" data-a="start" data-fisica="bloque" data-material="solido" aria-label="Iniciar llamada">' + svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', 21) + '<span>Iniciar llamada</span></button>' +
      '<button type="button" class="san-ob end" data-a="end" aria-label="Terminar">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 21) + '<span>Terminar</span></button></div>' +
      '<div class="san-ov-tip">Mantén la piedra para minimizarla · desliza hacia abajo para terminar</div></div>' +
      piedraHTML("san-rock", ' aria-label="Alma"', "") +
      /* Cabecera estilo messenger (Juan, 21-nov-2026): el punto verde, «Alma» con su insignia y debajo el estado («En línea»
         o «Escribiendo…»); a la derecha, llamar y «⋯». Debajo, la barra de lo fijado (un tema o un pedido). Sin piedra: la
         única roca del chat es la del pie, junto al cuadro (Una sola roca, Juan 26-nov-2026, mini piedras → A). */
      '<div class="san-chat"><header><div class="asa"></div><button type="button" class="san-atras" aria-label="Cerrar el chat">' + svg('<path d="M19 12H5M11 6l-6 6 6 6"/>', 22) + '</button>' +
      '<div class="t"><b><i class="san-enlinea" aria-hidden="true"></i>Alma<svg class="san-insignia" viewBox="0 0 24 24" aria-label="Alma, de Spacio AM" role="img"><path fill="currentColor" d="M12 1.8l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3 1 3-2.6 1.9-1 3-3.2-.1L12 22.2l-2.6-1.9-3.2.1-1-3-2.6-1.9 1-3-1-3 2.6-1.9 1-3 3.2.1z"/><path d="M8 12.3l2.7 2.6L16.2 9.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><i class="sa-chat-total" hidden></i></b>' +
      '<small class="san-estado" aria-live="polite">En línea</small></div>' +
      '<button type="button" class="san-cb san-silencio" aria-label="Solo texto: Alma contesta escrito" aria-pressed="false">' + svg(P_VOZ_SI, 22) + '</button>' +
      '<button type="button" class="san-cb san-llamar" aria-label="Llamar a Alma">' + svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>', 22) + '</button>' +
      '<button type="button" class="san-cb san-mas3" aria-label="Más opciones del chat" aria-haspopup="menu" aria-expanded="false">' + svg(P.more, 22) + '</button>' +
      '<div class="san-menu3" role="menu" hidden><button type="button" role="menuitem" data-m="historial">Cargar historial</button><button type="button" role="menuitem" data-m="fijar">Fijar este tema</button>' +
      '<button type="button" role="menuitem" data-m="desfijar" hidden>Quitar lo fijado</button><button type="button" role="menuitem" data-m="cerrar">Cerrar el chat</button></div></header>' +
      '<button type="button" class="san-fijado" hidden><span class="pin" aria-hidden="true">' + svg('<path d="M9 4h6l-1 5 3 3v2H7v-2l3-3z"/><path d="M12 14v6"/>', 16) + '</span><span class="tx"></span><span class="x" role="button" tabindex="0" aria-label="Quitar lo fijado">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 14) + '</span></button>' +
      '<div class="sa-chat-esferas san-esferas" hidden></div><div class="san-msgs"></div>' +
      '<div class="san-vacio"><h3>¿En qué te ayudo?</h3><p>Escríbeme o díctame con el micrófono. Con la cámara me mandas una foto; con la imagen, una foto, un archivo o tus plantillas.</p><div class="san-sug">' +
      '<button type="button" data-s="¿Qué hay hoy?" data-y="1">¿Qué hay hoy?</button><button type="button" data-s="Crea una tarea para ">Crea una tarea</button>' +
      '<button type="button" data-s="Escríbele a ">Escríbele a alguien</button><button type="button" data-s="Dile a Claudio que ">Mejorar el sistema</button></div></div>' +
      '<div class="san-adj" hidden aria-live="polite"></div>' +
      /* La caja en píldora (estilo messenger): cámara a la izquierda; micrófono, emoji e imagen a la derecha (la imagen abre lo que
         antes abría el «+»: foto, archivo y plantillas). Con texto, enviar toma el lugar del micrófono y la imagen. La roca sigue afuera. */
      '<form class="sa-chat-pie san-pie" data-lleno="0"><div class="san-pil">' +
      '<button type="button" class="san-pb san-cam" aria-label="Mandar una foto">' + svg('<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/>', 22) + '</button>' +
      '<textarea class="san-in" rows="1" placeholder="Mensaje…" autocomplete="off" aria-label="Mensaje para Alma" enterkeyhint="enter"></textarea>' +
      '<button type="button" class="san-pb san-mic" aria-label="Dictar: toca y habla">' + svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', 22) + '</button>' +
      '<button type="button" class="san-pb san-emo" aria-label="Emoji" aria-haspopup="true" aria-expanded="false">' + svg('<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0"/><circle cx="9.3" cy="10" r=".9" fill="currentColor"/><circle cx="14.7" cy="10" r=".9" fill="currentColor"/>', 22) + '</button>' +
      '<button type="button" class="san-pb san-mas" aria-label="Foto, archivo y plantillas">' + svg('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 15.5l-5-5-9 9"/>', 22) + '</button>' +
      '<button type="submit" class="san-env" aria-label="Enviar">' + svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 20) + '</button>' +
      '<div class="san-emojis" role="dialog" aria-label="Emojis" hidden></div></div>' +
      '<button type="button" class="san-send sa-chat-roca" aria-label="Alma · un toque mejora tu texto, dos toques para hablar"></button>' +
      '<div class="san-tips" aria-hidden="true"><span>Mejorar</span></div>' +
      '<input type="file" accept="image/*" hidden class="san-file"><input type="file" accept="image/*" capture="environment" hidden class="san-camf"><input type="file" accept="' + DOC_ACCEPT + '" hidden class="san-doc"></form></div>';
    /* los botones de Pendientes y Notificaciones caen y la siesta los lleva: van antes de la piedra (debajo de ella) */
    var piedraEl = ov.querySelector(".san-rock");
    piedraEl.insertAdjacentHTML("beforebegin", '<button type="button" class="san-pendb san-notib" data-a="noti" data-fisica="bloque" data-material="vidrio" aria-label="Notificaciones" hidden>' + svg('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', 20) + '<i class="san-badge"></i></button>');
    ov.insertAdjacentHTML("beforeend", '<div class="san-pend san-noti" role="dialog" aria-label="Notificaciones"><header><div class="t"><b>Notificaciones</b><small>Sin nada que hacer · 3 días</small></div>' +
      '<span class="san-pv-roca" aria-hidden="true"></span><button type="button" class="san-hb san-noti-x" aria-label="Cerrar">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 18) + '</button></header><div class="san-pend-l san-noti-l"></div></div>');
    piedraEl.insertAdjacentHTML("beforebegin", '<button type="button" class="san-pendb" data-a="pend" data-fisica="bloque" data-material="vidrio" aria-label="Centro de mando" hidden>' + svg('<path d="M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01"/>', 20) + '<i class="san-badge"></i></button>');
    ov.insertAdjacentHTML("beforeend", '<div class="san-pend san-pv-hoja" role="dialog" aria-label="Centro de mando"><header><div class="t"><b>Centro de mando</b><small>Lo que decides, pruebas y lees</small></div>' +
      '<span class="san-pv-roca" aria-hidden="true"></span><button type="button" class="san-hb san-pend-x" aria-label="Cerrar">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 18) + '</button></header>' + cmbHtml() + '<div class="san-pend-l"></div><div class="san-cmb-r" aria-live="polite"></div></div>');
    root.appendChild(ov);
    var velo = d.createElement("div"); velo.className = "san-velo"; velo.setAttribute("aria-hidden", "true"); root.appendChild(velo);   // el velo de la escena, en su capa (debajo de la de vuelo)
    var mcap = d.createElement("div"); mcap.className = "san-mcap"; mcap.setAttribute("aria-hidden", "true"); ov.appendChild(mcap); E.mcap = mcap;   // el karaoke con Alma minimizada (mcapPinta); en la capa de la llamada, que la escena del inicio no esconde
    haloFaseArranca();   // el brillo por fase: después de abrir con el de siempre
    E.ov = ov; E.pb = ov.querySelector('[data-a="pend"]'); E.stone = ov.querySelector(".san-rock"); E.ost = ov.querySelector(".san-ov-st"); E.cap = ov.querySelector(".san-ov-cap"); E.msgs = ov.querySelector(".san-msgs");
    if (cfg && cfg.astro) { astroPon(); setInterval(astroPon, 60000); }   // el astro: el reloj de 12 horas alrededor de Alma
    try { new MutationObserver(mcapPinta).observe(E.cap, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] }); } catch (x) {}
    try { new MutationObserver(libreMarca).observe(ov, { attributes: true, attributeFilter: ["class"] }); } catch (x) {}   // el inicio libre: una sola verdad (libre)
    aX = S(0, true); aY = S(0, true); aS = S(0, true); aSq = S(0); aDX = S(0, true); aDY = S(0, true); aL = S(.06); aH = S(.5);
    ov.querySelector('[data-a="end"]').onclick = function () { almaEnd(false); };
    /* La burbuja se mueve con la respiración de Alma: el «click» del toque puede caer fuera de ella. Se abre al soltar. */
    var pb = ov.querySelector('[data-a="pend"]'), pbDown = false;
    pb.addEventListener("pointerdown", function (e) { e.stopPropagation(); pbDown = true; });
    pb.addEventListener("pointerup", function (e) { e.stopPropagation(); if (pbDown) { pbDown = false; pendDesdeBoton(); } });
    pb.addEventListener("pointercancel", function () { pbDown = false; });
    pb.addEventListener("click", function (e) { e.stopPropagation(); });
    ov.querySelector(".san-pend-x").onclick = function () { pendAbrir(false); };
    cmbPreparar(ov.querySelector(".san-pend.san-pv-hoja"));   // el Buscador del Centro de mando
    var nb = ov.querySelector('[data-a="noti"]');
    nb.addEventListener("pointerdown", function (e) { e.stopPropagation(); }); nb.addEventListener("click", function (e) { e.stopPropagation(); notiAbrir(true); });
    ov.querySelector(".san-noti-x").onclick = function () { notiAbrir(false); };
    setTimeout(notiCargar, 500);
    setTimeout(pendCargar, 300);
    ov.querySelector('[data-a="chat"]').onclick = function () { if (AL.esc && !AL.on) escActivar(true); else almaChat(true); };
    ov.querySelector('[data-a="start"]').onclick = function () { if (AL.esc && !AL.on) escActivar(false); };
    chatBind(ov); conChat(function () {});   // las piezas del chat estilo A se piden ya, antes del primer mensaje
    ov.querySelector(".san-ov-bg").onclick = function () { if (!AL.chat && !stoneDrag && !AL.esc) almaEnd(false); };
    bindStone();
  }
  /* El chat (el nuevo chat de Alma, #304): «+» con plantillas y foto · cuadro de hasta 5 líneas · micrófono que dicta (vacío) o enviar (con texto) ·
     y a la derecha la roca (1 toque mejora · 2, hablar). Solo envía el botón. */
  /* Chat sin actividad CHAT_INACTIVO_MS (3 min): la conversación termina sola (Alma no se queda preguntando «¿sigues ahí?»). */
  var CHAT_INACTIVO_MS = 180000, chatT = 0;
  /* Con el chat único (#334) nada termina solo: sin llamada el texto va por el Hub y el chat se queda; con la llamada
     abierta (se pasó de la voz al chat), Alma sigue oyendo y la llamada sigue hasta que Juan cuelgue (decisión de Juan). */
  function chatQuieto() {
    clearTimeout(chatT);
    if (AL.chat && !chatServidor()) chatT = setTimeout(function () { if (AL.chat && (AL.on || AL.min)) almaEnd(false); }, CHAT_INACTIVO_MS);
  }
  /* Chat único con Alma (#334): en el chat el texto va al Hub (ALMA.opEnviar, canal app) y se guarda en vivo en el mismo
     chat del Hub; la respuesta trae su esfera. La voz sigue por ElevenLabs y se guarda como llamada. Sin el cliente del
     Hub (páginas sin alma-client.js), el texto va a la llamada como antes.
     Con una llamada abierta (o conectando), el chat es el modo chat de esa llamada: lo que escribes entra a la llamada
     (una sola conversación, que al colgar se guarda como llamada con su esfera) y Alma responde por escrito, sin sonar. */
  function enLlamada() { return !!(AL.sesTok && (AL.on || AL.min)); }
  function chatServidor() { return !!(w.ALMA && w.ALMA.opEnviar && w.ALMA.opHilo && w.SAChat && w.SAChat.unico); }
  function chatCanal() { return cfg.app === "hub" ? "hub" : "app"; }
  /* El id del anillo o de la notificación que se tocó (#583 T1): viaja solo con ESE texto, una vez y en los próximos 20 s,
     para que el Hub lo lleve a su tema y le dé a Alma su estado (chatEnviar_, apps-script/chat.js). */
  function chatConOrbita(q) {
    var o = E.orb; E.orb = null;
    if (o && o.texto === q.texto && Date.now() - o.t < 20000) q.orbita = o.id;
    return q;
  }
  function chatEnviar(v) {
    v = String(v || "").trim(); if (!v) return false; chatQuieto();
    adjVuelta();
    if (E.adj) { adjEnviar(v); return true; }
    if (AL.chat && chatServidor() && !enLlamada()) { chatPintar(function () { if (E.u) E.u.enviar(v); }); return true; }
    addMsg(v, "u", v); chatPensando(true);   // v: la llamada lo devuelve como tuyo; ese eco no se pinta otra vez (SAChat.repetido)
    if (AL.ses && AL.ses.sendText) { try { AL.ses.sendText(v); } catch (x) {} } else AL.cola = v;   // aún conectando: va en cuanto conecte
    return true;
  }
  function chatBind(ov) {
    var f = ov.querySelector("form"), i = ov.querySelector(".san-in"), b = ov.querySelector(".san-send"), tips = ov.querySelector(".san-tips"), file = ov.querySelector(".san-file"),
      masB = ov.querySelector(".san-mas"), mic = ov.querySelector(".san-mic");
    var fotoOk = !!(w.ALMA && w.ALMA.almaFoto), docOk = !!(w.ALMA && w.ALMA.almaArchivo), doc = ov.querySelector(".san-doc");
    var alto = function () { i.style.height = "44px"; var h = i.scrollHeight + 2; i.style.height = Math.min(124, h) + "px"; i.style.overflowY = h > 124 ? "auto" : "hidden"; };   // hasta 5 líneas, como WhatsApp
    /* Con texto sale el «+» (ds/chat.css, 180 ms): el cuadro se angosta, así que se vuelve a medir al terminar. */
    var lleno = function () { var y = !!i.value.trim(); if (f.classList.contains("lleno") === y) return; f.classList.toggle("lleno", y); f.setAttribute("data-lleno", y ? "1" : "0"); setTimeout(function () { alto(); colocarTip(); }, 200); };
    var crecer = function () { alto(); lleno(); colocarTip(); };
    var enviar = function () { if (chatEnviar(i.value)) { i.value = ""; crecer(); } };
    /* El único hint: «Mejorar», encima de la roca, mientras hay texto (CSS: form.lleno). */
    var colocarTip = function () { var rb = b.getBoundingClientRect(), rf = f.getBoundingClientRect(); if (rb.width) { tips.style.left = (rb.right - rf.left) + "px"; tips.style.top = (rb.top - rf.top - 10) + "px"; } };
    E.rotC = { andar: colocarTip, parar: function () {}, va: function () { return true; } };
    var verTips = colocarTip; E.verTips = verTips;
    i.addEventListener("input", crecer);
    i.addEventListener("focus", function () { colocarTip(); });
    f.onsubmit = function (e) { e.preventDefault(); enviar(); try { i.focus(); } catch (x) {} };   // solo el botón enviar (Enter salta de línea)
    /* deslizar la cabecera hacia abajo cierra el chat */
    var hd = ov.querySelector(".san-chat header"), y0 = null;
    hd.querySelector(".san-atras").onclick = function (e) { e.stopPropagation(); almaEnd(false); };
    hd.addEventListener("pointerdown", function (e) { if (e.target.closest && e.target.closest(".san-atras")) return; y0 = e.clientY; });
    hd.addEventListener("pointerup", function (e) { if (y0 != null && e.clientY - y0 > 70) almaEnd(false); y0 = null; });
    /* la roca sigue a su lugar junto al cuadro (teclado que sube, texto que crece) */
    var fija = function () { if (!AL.chat) return; var t = stoneTarget(); aX.to(t.x, RS.pegarse[0], RS.pegarse[1]); aY.to(t.y, RS.pegarse[0], RS.pegarse[1]); aS.to(t.s, RS.pegarse[0], RS.pegarse[1]); };
    if (w.visualViewport) { w.visualViewport.addEventListener("resize", fija); w.visualViewport.addEventListener("scroll", fija); }
    i.addEventListener("input", function () { setTimeout(fija, 0); });
    i.addEventListener("focus", function () { setTimeout(fija, 350); });
    Array.prototype.forEach.call(ov.querySelectorAll(".san-sug button"), function (x) {
      x.onclick = function () { var t = x.getAttribute("data-s"); if (x.getAttribute("data-y")) { chatEnviar(t); return; } i.value = t; crecer(); try { i.focus(); i.setSelectionRange(t.length, t.length); } catch (e) {} };
    });
    /* La roca: 1 toque mejora tu texto (ALMA.mejorarTexto) · 2 toques, hablar con Alma. Sin texto, 1 toque no hace nada. */
    var toques = 0, toqT = 0, mejorando = false;
    var mejorar = function () {
      var t = i.value.trim(); if (!t || mejorando) { nope(); return; }
      if (!(w.ALMA && w.ALMA.mejorarTexto)) { nope(); return; }
      mejorando = true; hace("mejorando", true); f.classList.add("mejorando"); i.readOnly = true; var antes = i.value;
      w.ALMA.mejorarTexto(t, { pagina: "Chat con Alma", etiqueta: "Mensaje para Alma" }).then(function (r) {
        mejorando = false; hace("mejorando", false); f.classList.remove("mejorando"); i.readOnly = false;
        if (r && r.ok && r.texto && i.value === antes) { i.value = r.texto; crecer(); try { i.focus(); } catch (x) {} } else if (!(r && r.ok)) nope();
      }, function () { mejorando = false; hace("mejorando", false); f.classList.remove("mejorando"); i.readOnly = false; nope(); });
    };
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); aSq.to(1, .22, 1); });
    b.addEventListener("pointerup", function (e) {
      e.preventDefault(); aSq.to(0, .5, .55);
      toques++; clearTimeout(toqT);
      toqT = setTimeout(function () { var n = toques; toques = 0; if (n >= 2) almaChat(false); else mejorar(); }, 300);
    });
    b.addEventListener("pointercancel", function () { aSq.to(0, .5, .55); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    /* El micrófono: dicta al cuadro (js/sa-compositor.js); lo dicho queda escrito para revisarlo antes de enviar. */
    mic.onclick = function () { conComp(function () { w.SAComp.dictar({ caja: f, onTexto: function (t) { i.value = (i.value.replace(/\s+$/, "") ? i.value.replace(/\s+$/, "") + " " : "") + t; crecer(); try { i.focus(); } catch (x) {} } }); }); };
    /* El «+»: mis plantillas, guardar este texto como plantilla y, aquí, mandarle una foto a Alma. */
    masB.onclick = function () {
      conComp(function () {
        w.SAComp.mas({ ancla: masB, texto: function () { return i.value; }, poner: function (t) { i.value = t; crecer(); try { i.focus(); i.setSelectionRange(t.length, t.length); } catch (x) {} },
          extras: (fotoOk ? [{ txt: "Foto", icono: svg('<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/>', 18), fn: function () { file.click(); } }] : [])
            .concat(docOk ? [{ txt: "Archivo", icono: svg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>', 18), fn: function () { doc.click(); } }] : []) });
      });
    };
    file.onchange = function () { var x = file.files && file.files[0]; file.value = ""; if (x) chatFoto(x, i); };
    doc.onchange = function () { var x = doc.files && doc.files[0]; doc.value = ""; if (x) chatArchivo(x, i); };
    /* Soltar un archivo sobre el chat (iPad, Mac): queda cargado como con el «+». */
    var hj = ov.querySelector(".san-chat"), conArch = function (e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0; };
    hj.addEventListener("dragover", function (e) { if (!conArch(e)) return; e.preventDefault(); e.stopPropagation(); hj.classList.add("soltando"); });
    hj.addEventListener("dragleave", function (e) { if (e.target === hj) hj.classList.remove("soltando"); });
    hj.addEventListener("drop", function (e) { if (!conArch(e)) return; e.preventDefault(); e.stopPropagation(); hj.classList.remove("soltando"); var x = e.dataTransfer.files && e.dataTransfer.files[0]; if (x) adjCargar(x); });
    /* Estilo messenger (Juan, 21-nov-2026): llamar, «⋯», lo fijado, la cámara y los emojis. */
    /* Llamar desde el chat se queda en el chat (Juan, 17-dic-2026): no vuelve al inicio ni agranda a Alma (chatLlamada). */
    hd.querySelector(".san-llamar").onclick = function (e) { e.stopPropagation(); if (AL.chat) chatLlamada(); else if (AL.esc && !AL.on) escActivar(false); };
    hd.querySelector(".san-silencio").onclick = function (e) { e.stopPropagation(); chatSoloTexto(); };
    var m3 = hd.querySelector(".san-menu3"), b3 = hd.querySelector(".san-mas3");
    var menu3 = function (on) { m3.hidden = !on; b3.setAttribute("aria-expanded", on ? "true" : "false"); if (on) { var p0 = m3.querySelector("button:not([hidden])"); if (p0) try { p0.focus(); } catch (x) {} } };
    b3.onclick = function (e) { e.stopPropagation(); menu3(m3.hidden); };
    m3.onclick = function (e) {
      var x = e.target.closest && e.target.closest("[data-m]"); if (!x) return; e.stopPropagation(); menu3(false);
      var q = x.getAttribute("data-m");
      if (q === "historial") chatPintar(function () { if (E.u) E.u.cargar(); });
      else if (q === "fijar") {
        var ult = E.msgs.querySelectorAll(".sa-chat-msg--otro[title]"), t = ult.length ? ult[ult.length - 1].title.replace(/^Alma · /, "") : "", es = E.u && E.u.esfera ? E.u.esfera() : "";
        fijPoner({ texto: t || es || "Chat con Alma", tipo: "tema", esfera: (t.split(" · ")[0] || es) });
      } else if (q === "desfijar") fijPoner(null);
      else if (q === "cerrar") almaEnd(false);
    };
    d.addEventListener("click", function (e) { if (!m3.hidden && !m3.contains(e.target) && e.target !== b3) menu3(false); if (!emo.hidden && !emo.contains(e.target) && !emoB.contains(e.target)) emoAbrir(false); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") { if (!m3.hidden) { menu3(false); try { b3.focus(); } catch (x) {} } if (!emo.hidden) emoAbrir(false); } });
    var fj = ov.querySelector(".san-fijado");
    fj.onclick = function (e) {
      var v = fijLeer(); if (!v) return;
      if (e.target.closest && e.target.closest(".x")) { e.stopPropagation(); fijPoner(null); return; }
      if (v.tipo === "pedido") { var t2 = "¿Cómo va «" + v.texto + "»?"; i.value = t2; crecer(); try { i.focus(); } catch (x) {} return; }
      if (v.esfera) chatPintar(function () { if (E.u) E.u.filtro(v.esfera, true); });
    };
    fj.querySelector(".x").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); fijPoner(null); } });
    fijPintar();
    var camf = ov.querySelector(".san-camf");
    ov.querySelector(".san-cam").onclick = function () { if (!fotoOk) { nope(); return; } camf.click(); };
    camf.onchange = function () { var x = camf.files && camf.files[0]; camf.value = ""; if (x) chatFoto(x, i); };
    var emo = ov.querySelector(".san-emojis"), emoB = ov.querySelector(".san-emo");
    var EMO = ["👍", "🙏", "😊", "😂", "❤️", "🙌", "👌", "✅", "🎉", "🔥", "🤔", "😅", "👀", "💪", "🏠", "🧹", "🔑", "📅"];
    var emoAbrir = function (on) {
      if (on && !emo.firstChild) EMO.forEach(function (x) { var bb = d.createElement("button"); bb.type = "button"; bb.textContent = x; bb.setAttribute("aria-label", x); emo.appendChild(bb); });
      emo.hidden = !on; emoB.setAttribute("aria-expanded", on ? "true" : "false");
    };
    emoB.onclick = function (e) { e.stopPropagation(); emoAbrir(emo.hidden); };
    emo.onclick = function (e) {
      var x = e.target.closest && e.target.closest("button"); if (!x) return; e.stopPropagation();
      var a = i.selectionStart != null ? i.selectionStart : i.value.length, z = i.selectionEnd != null ? i.selectionEnd : a;
      i.value = i.value.slice(0, a) + x.textContent + i.value.slice(z); crecer(); emoAbrir(false);
      try { i.focus(); var k = a + x.textContent.length; i.setSelectionRange(k, k); } catch (y) {}
    };
  }
  /* El compositor compartido (js/sa-compositor.js) se carga solo la primera vez que se usa, junto a este archivo. */
  function conComp(cb) {
    if (w.SAComp) { cb(); return; }
    var yo = d.querySelector('script[src*="sa-nav.js"]'), base = yo ? yo.src.replace(/sa-nav\.js.*$/, "") : "js/";
    var s = d.createElement("script"); s.src = base + "sa-compositor.js?v=2026-12-17-guardar"; s.onload = function () { if (w.SAComp) cb(); }; d.head.appendChild(s);
  }
  /* Las piezas del chat estilo A (ds/chat.css y js/sa-chat.js) se cargan la primera vez que se abre Alma, junto a este
     archivo (las páginas que ya las tienen no las vuelven a pedir). Sin ellas el chat pinta texto simple. */
  var CHAT_V = "2026-12-12-sugerida", chatCb = [], chatCargando = false, chatSin = false;
  function conChat(cb) {
    if (w.SAChat && w.SAChat.pintor) { cb(true); return; }
    if (chatSin) { cb(false); return; }
    chatCb.push(cb); if (chatCargando) return; chatCargando = true;
    var yo = d.querySelector('script[src*="sa-nav.js"]'), base = yo ? yo.src.replace(/js\/sa-nav\.js.*$/, "") : "";
    if (!d.querySelector('link[href*="ds/chat.css"]')) { var l = d.createElement("link"); l.rel = "stylesheet"; l.href = base + "ds/chat.css?v=" + CHAT_V; d.head.appendChild(l); }
    var fin = function (ok) { chatCargando = false; if (!ok) chatSin = true; var l2 = chatCb; chatCb = []; l2.forEach(function (f) { try { f(ok); } catch (e) { console.error(e); } }); };
    if (w.SAChat && w.SAChat.pintor) { fin(true); return; }
    /* Primero el pintor de las superficies (js/sa-ui.js, #1113): sa-chat.js lo usa para la Tarjeta de acción. */
    conUi(function (okUi) {
      if (!okUi) { fin(false); return; }
      var s = d.createElement("script"); s.src = base + "js/sa-chat.js?v=" + CHAT_V; s.onload = function () { fin(!!(w.SAChat && w.SAChat.pintor)); }; s.onerror = function () { fin(false); }; d.head.appendChild(s);
    });
  }
  /* El pintor de las superficies A2UI (js/sa-ui.js): lo usan el chat y Pendientes. Se carga una vez, la primera vez que hace falta. */
  var uiCb = [], uiCargando = false;
  function conUi(cb) {
    if (w.SAUi) { cb(true); return; }
    uiCb.push(cb); if (uiCargando) return; uiCargando = true;
    var yo = d.querySelector('script[src*="sa-nav.js"]'), base = yo ? yo.src.replace(/js\/sa-nav\.js.*$/, "") : "";
    var fin = function (ok) { uiCargando = false; var l = uiCb; uiCb = []; l.forEach(function (f) { try { f(ok); } catch (e) { console.error(e); } }); };
    var s = d.createElement("script"); s.src = base + "js/sa-ui.js?v=" + CHAT_V; s.onload = function () { fin(!!w.SAUi); }; s.onerror = function () { fin(false); }; d.head.appendChild(s);
  }
  /* El pintor del hilo (SAChat.pintor sobre .san-msgs). cb(p): p es null si las piezas no cargaron. En orden de llegada. */
  function chatPintar(cb) {
    conChat(function (ok) {
      if (ok && !E.pt) {
        if (chatServidor()) {
          /* El chat único: «Cargar historial», la fila de esferas y la insignia con el total (js/sa-chat.js). */
          E.u = w.SAChat.unico({ hilo: E.msgs, fila: E.ov.querySelector(".san-esferas"), insignia: E.ov.querySelector(".san-chat .sa-chat-total"),
            api: { hilo: function (q) { return w.ALMA.opHilo(q); }, enviar: function (t) { return w.ALMA.opEnviar(chatConOrbita({ texto: t, canal: chatCanal() })); },
              accion: function (a) { return w.ALMA.uiAccion(a, { canal: chatCanal() }); } },
            alElegir: function (t) { chatEnviar(t); },
            /* Tocar una opción: la action va al Hub (ui.js); en una llamada abierta o sin uiAccion (página vieja), como texto. */
            alAccion: function (a) { if (enLlamada() || !(w.ALMA && w.ALMA.uiAccion)) chatEnviar(a.userMessage); else { chatQuieto(); E.u.accion(a); } }, alAbrir: chatAbrir, estilo: "messenger", alPensando: chatEscribe,
            alEnviar: function () { clearTimeout(pensT); pensT = setTimeout(function () { chatPensando(false); }, 90000); },
            alResponder: function () { clearTimeout(pensT); chatQuieto(); }, alTema: fijTema });
          E.pt = E.u.pintor; fijPintar();
        } else E.pt = w.SAChat.pintor(E.msgs, { alElegir: function (t) { chatEnviar(t); }, alAbrir: chatAbrir, estilo: "messenger", alPensando: chatEscribe });
      }
      cb(ok ? E.pt : null);
    });
  }
  /* La cabecera dice «Escribiendo…» mientras Alma prepara su respuesta (los tres puntos del hilo) y «En línea» el resto. */
  function chatEscribe(on) {
    var c = E.ov && E.ov.querySelector(".san-chat"), e = c && c.querySelector(".san-estado"); if (!c) return;
    c.classList.toggle("escribe", !!on); if (e) e.textContent = on ? "Escribiendo…" : "En línea";
    if (!on) chatLlamadaPinta();
  }
  /* La llamada dentro del chat (Juan, 17-dic-2026: «cuando estoy en el chat, si yo pongo iniciar una llamada, debería
     permanecer en la pantalla del chat… y yo debería de poder mutear esa pantalla para que solo me conteste por texto»).
     Llamar no cierra el chat ni agranda a Alma: la llamada corre aquí, lo que dices y lo que responde Alma se van escribiendo
     como burbujas (un chat de voz) y «Solo texto» calla su voz (la sesión: soloTexto; en la app, SoloTextoReglas). Tocar
     llamar otra vez cuelga y el chat sigue. Lo revisa .github/llamada-en-chat.js. */
  function chatLlamada() {
    if (!AL.chat) return;
    if (AL.sesTok) { chatColgar(); return; }
    if (!almaOk()) return;
    AL.chatMudo = false; almaSesion(); chatLlamadaPinta("Conectando…");
  }
  function chatColgar() {
    var s = AL.ses; AL.ses = null; AL.sesTok = 0; AL.cola = null; AL.chatMudo = false;
    try { if (s && s.end) s.end(); } catch (x) {}
    chatLlamadaPinta();
  }
  function chatSoloTexto() {
    if (!AL.sesTok) return;
    AL.chatMudo = !AL.chatMudo;
    try { if (AL.ses && AL.ses.soloTexto) AL.ses.soloTexto(AL.chatMudo); } catch (x) {}
    chatLlamadaPinta();
  }
  function chatLlamadaPinta(t) {
    var c = E.ov && E.ov.querySelector(".san-chat"); if (!c) return;
    var on = !!(AL.chat && AL.sesTok), l = c.querySelector(".san-llamar"), m = c.querySelector(".san-silencio"), e = c.querySelector(".san-estado");
    c.classList.toggle("en-llamada", on);
    if (l) l.setAttribute("aria-label", on ? "Colgar la llamada" : "Llamar a Alma");
    if (m) { var mu = !!AL.chatMudo; if (m.getAttribute("aria-pressed") !== String(mu)) { m.setAttribute("aria-pressed", String(mu)); m.innerHTML = svg(mu ? P_VOZ_NO : P_VOZ_SI, 22); }
      m.setAttribute("aria-label", mu ? "Con voz: Alma vuelve a hablar" : "Solo texto: Alma contesta escrito"); }
    if (e && !c.classList.contains("escribe")) e.textContent = on ? (t || (AL.chatMudo ? "En llamada · solo texto" : "En llamada")) : "En línea";
  }
  /* Lo fijado (Juan, 21-nov-2026): la barra bajo la cabecera con un tema o un pedido. Se fija desde «⋯ → Fijar este tema»
     (la esfera y el tema del último mensaje de Alma) o sola al abrir el chat desde un pedido en órbita. Tocarla filtra el
     hilo en su esfera o, si es un pedido, deja lista la pregunta. Se guarda por persona en este navegador.
     Desde el 23-nov-2026 («Chat recomendado») Alma fija SOLA el tema de la conversación (temaChat en la respuesta del chat,
     SAChat.fijado en js/sa-chat.js): cambia cuando cambia el tema y lo fijado a mano gana hasta que lo quitas con la «×». */
  function fijCorreo() { var p = null; try { p = w.SASesion && w.SASesion.perfilRapido ? w.SASesion.perfilRapido() : null; } catch (x) {} return String((p && p.email) || "yo").toLowerCase(); }
  function fijClave() { return "sa_chat_fijado:" + fijCorreo(); }
  function fijF() { return w.SAChat && w.SAChat.fijado && w.SAChat.fijado.ver ? w.SAChat.fijado : null; }
  function fijLeer() { var F = fijF(); if (F) return F.ver(fijCorreo()); try { var v = JSON.parse(localStorage.getItem(fijClave()) || "null"); return v && v.texto ? v : null; } catch (x) { return null; } }
  function fijPoner(v) {
    var F = fijF();
    if (!v && F) F.quitar(fijCorreo());   // la «×»: quita lo tuyo (vuelve el de Alma) o esconde el de Alma hasta que cambie el tema
    else { try { if (v && v.texto) localStorage.setItem(fijClave(), JSON.stringify({ texto: String(v.texto).slice(0, 120), tipo: v.tipo || "tema", esfera: v.esfera || "", t: Date.now() })); else localStorage.removeItem(fijClave()); } catch (x) {} }
    fijPintar();
  }
  /* El tema que trajo la respuesta del chat (opEnviar u opHilo): la barra cambia sola si cambió. */
  function fijTema(info) { var F = fijF(); if (F && F.auto(fijCorreo(), info)) fijPintar(); }
  function fijPintar() {
    var b = E.ov && E.ov.querySelector(".san-fijado"); if (!b) return;
    var v = fijLeer(), m = E.ov.querySelector('.san-menu3 [data-m="desfijar"]'); if (m) m.hidden = !(v && !v.auto);
    var F = fijF(); if (F && F.pintar) { F.pintar(b, v, d); return; }
    b.hidden = !v; if (!v) return;
    var tx = b.querySelector(".tx"); tx.textContent = ""; var sm = d.createElement("small"); sm.textContent = v.tipo === "pedido" ? "Pedido" : "Tema"; tx.appendChild(sm); tx.appendChild(d.createTextNode(v.texto));
    b.setAttribute("aria-label", "Fijado: " + v.texto);
  }
  /* «Pensando» (#317): desde que mandas hasta que llega la respuesta de Alma (o 45 s, por si no llega). */
  var pensT = 0;
  function chatPensando(on) {
    clearTimeout(pensT); if (on) pensT = setTimeout(function () { chatPensando(false); }, 45000); hace("pensando", on);
    chatPintar(function (p) { if (p) p.pensando(on); });
  }
  /* El enlace a una conversación: la ÚNICA forma de armarlo (Juan, 6-dic-2026: abrió una conversación en el iPhone, la raíz
     del Hub se recargó y WebKit mostró «A problem repeatedly occurred on …/?conv=…»). La raíz (~1,2 MB) con una conversación
     abierta hace que iOS mate la página; en el teléfono o en la app el enlace va a la vista liviana (alma/inicio.html?conv=<id>,
     que la abre ahí mismo en bandeja.html). En pantalla ancha va a la raíz. o.raiz: siempre la raíz (el Chat con Alma,
     op:<correo>, vive ahí); o.esfera: el filtro del Chat con Alma. La misma cuenta hace index.html al empezar (si la
     dirección trae ?conv= en el teléfono o la app, se va a la vista liviana). Lo revisa .github/correcciones.js («conv-enlace»). */
  var CONV_ID = /^[A-Za-z0-9_-]{1,80}$/;
  function convLiviana() {
    try { if (w.webkit && w.webkit.messageHandlers) return true; } catch (e) {}
    try { return Math.min(w.screen.width || 9999, w.screen.height || 9999) < 600 || w.matchMedia("(max-width: 640px)").matches; } catch (e) { return false; }
  }
  function convUrl(id, o) {
    o = o || {}; id = String(id || "");
    if (!o.raiz && CONV_ID.test(id) && convLiviana()) return HUB + "/alma/inicio.html?conv=" + encodeURIComponent(id);
    return HUB + "/?conv=" + encodeURIComponent(id) + (o.esfera ? "&esfera=" + encodeURIComponent(o.esfera) : "");
  }
  /* Una fila con «›»: el enlace en otra pestaña; la reserva, en su conversación (convUrl). En el Hub en pantalla ancha se
     abre ahí (cierra el chat de la roca para dejarla a la vista); en el teléfono o la app, el Hub se cambia por la vista liviana. */
  function chatAbrir(f) {
    if (f.tipo === "url") { w.open(f.url, "_blank", "noopener"); return; }
    var u = convUrl(f.codigo);
    if (cfg.app === "hub") {
      almaEnd(false);
      if (u.indexOf(HUB + "/?") !== 0) { w.location.assign(u); return; }
      try { w.dispatchEvent(new CustomEvent("sa-push-click", { detail: u })); } catch (x) {} return;
    }
    w.open(u, "_blank", "noopener");
  }
  /* ── Archivo cargado (Juan, 18-nov-2026: «el archivo solo quedará cargado y el usuario tiene que dar un prompt») ──
     Una foto («+» → Foto) o un archivo («+» → Archivo, soltarlo encima, compartirlo a la app): se sube y se lee YA (el Hub
     lo guarda privado y lo pone en órbita, apps-script/archivosorbita.js), pero no se manda: queda arriba del cuadro hasta
     el próximo mensaje, que lo lleva con lo que escribiste. ✕ lo quita (y sale de la órbita). Uno a la vez: el nuevo
     reemplaza al anterior. PDF, Word, Excel, CSV, texto, audio o foto; hasta 8 MB (adjuntos.js, almaArchivo_). */
  var ICO_DOC = '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>';
  function adjNota(t) { chatPintar(function (p) { if (p) p.nota(t); }); }
  function adjPintar() {
    var c = E.ov && E.ov.querySelector(".san-adj"), a = E.adj; if (!c) return;
    if (!a) { c.hidden = true; c.innerHTML = ""; return; }
    var est = a.estado === "leyendo" ? (a.foto ? "Mirando la foto…" : "Leyendo…") : a.estado === "mal" ? a.error : "Listo · escribe qué quieres que haga";
    c.className = "san-adj " + a.estado; c.hidden = false;
    c.innerHTML = '<i class="ic" aria-hidden="true">' + (a.foto ? "" : svg(ICO_DOC, 20)) + '</i><span class="tx"><b></b><small></small></span>' +
      '<button type="button" class="x" aria-label="Quitar el archivo">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', 16) + '</button>';
    if (a.foto) c.querySelector(".ic").style.backgroundImage = "url(" + a.foto + ")";
    c.querySelector("b").textContent = a.nombre; c.querySelector("small").textContent = est;
    c.querySelector(".x").onclick = function () { adjQuitar(true); };
  }
  function adjQuitar(delHub) {
    var a = E.adj; E.adj = null; adjPintar();
    if (delHub && a && a.orbita && w.ALMA && w.ALMA.destino) archHub({ que: "quitar", id: a.orbita.id });
    if (a && a.orbita) adjAvisar("quitado", a.orbita);
  }
  /* La página (el inicio) pinta la órbita: se le avisa al instante, sin esperar su próxima consulta. */
  function adjAvisar(que, o) { try { w.dispatchEvent(new CustomEvent("sa-archivo", { detail: { que: que, archivo: o } })); } catch (x) {} }
  /* El Hub directo (sin tocar alma-client.js): acción archivosOrbita con la sesión de la página. */
  function archHub(b) {
    var dd = w.ALMA && w.ALMA.destino ? w.ALMA.destino() : null, s = null; try { s = w.SAAuth && w.SAAuth.session ? w.SAAuth.session() : null; } catch (x) {}
    if (!dd || !dd.url || !s) return Promise.resolve({ ok: false });
    return fetch(dd.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: "archivosOrbita", token: dd.token, session: s }, b)) }).then(function (r) { return r.json(); }).catch(function () { return { ok: false }; });
  }
  /* Un chat con Alma cuenta como una vuelta de los archivos en órbita la primera vez que se escribe (no al abrirlo). */
  function adjVuelta() {
    if (!AL.chat || E.chatContado || enLlamada()) return; E.chatContado = true;
    archHub({ que: "interaccion", clave: E.chatClave, desde: E.chatDesde }).then(function (j) { if (j && j.pasan && j.pasan.length) adjAvisar("lista", null); });
  }
  function adjCargar(archivo) {
    if (!archivo || !E.ov) return;
    var foto = /^image\//.test(archivo.type) || /\.(jpe?g|png|heic|webp)$/i.test(archivo.name || "");
    var nombre = archivo.name || (foto ? "Foto" : "archivo"), ext = String((/\.([a-z0-9]+)$/i.exec(nombre) || [])[1] || "").toLowerCase();
    var mime = foto ? "image" : DOC_EXT[ext] || (/^audio\//.test(archivo.type) ? archivo.type.split(";")[0] : "");
    if (!mime) { adjNota("Ese tipo de archivo no lo puedo abrir. Mándame un PDF, Word, Excel, CSV, una foto o un audio."); return; }
    if (archivo.size > 8e6) { adjNota("«" + nombre + "» pasa de 8 MB."); return; }
    if (!(w.ALMA && (foto ? w.ALMA.almaFoto : w.ALMA.almaArchivo))) { adjNota("Aquí no puedo recibir archivos."); return; }
    if (E.adj) adjQuitar(true);
    var a = E.adj = { nombre: foto && !archivo.name ? "Foto" : nombre, estado: "leyendo", foto: "" }; adjPintar();
    var listo = function (j, texto) {
      if (E.adj !== a) { if (j && j.orbita) archHub({ que: "quitar", id: j.orbita.id }); return; }   // ya lo quitaron
      if (!(j && j.ok)) { a.estado = "mal"; a.error = (j && j.error && j.error !== "foto") ? j.error : "No lo pude subir. Quítalo e intenta de nuevo."; adjPintar(); return; }
      a.estado = "listo"; a.texto = texto(j); a.orbita = j.orbita || null; adjPintar();
      if (a.orbita) adjAvisar("nuevo", a.orbita);
    };
    var falla = function () { listo({ ok: false }); };
    var r = new FileReader();
    r.onerror = function () { listo({ ok: false, error: "No pude leer «" + nombre + "»." }); };
    if (foto) {
      r.onload = function () {
        var im = new Image();
        im.onerror = function () { listo({ ok: false, error: "No pude abrir la foto." }); };
        im.onload = function () {
          var k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = d.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); var du = c.toDataURL("image/jpeg", .8);
          a.foto = du; adjPintar();
          w.ALMA.almaFoto(du).then(function (j) {
            listo(j, function (q) { return "[Te mando una foto" + (q.drive_id ? " (quedó en el Drive del Hub, drive_id " + q.drive_id + ")" : "") + (q.texto ? ". Lo que se ve: " + q.texto : ", pero no pude describirla") + "]"; });
          }, falla);
        };
        im.src = r.result;
      };
    } else {
      r.onload = function () {
        w.ALMA.almaArchivo({ data: String(r.result).split(",")[1] || "", mime: mime, nombre: nombre }).then(function (j) {
          listo(j, function (q) { return "[Te mando el archivo «" + q.nombre + "» (quedó en el Drive del Hub, drive_id " + q.drive_id + ")" + (q.texto ? ". Lo que dice: " + q.texto : ". " + (q.nota || "")) + "]"; });
        }, falla);
      };
    }
    r.readAsDataURL(archivo);
  }
  /* El mensaje que lleva el archivo cargado: se ve «📎 nombre» y tu texto; a Alma le llega lo que dice el archivo y tu
     texto. Si todavía se está leyendo, sale en cuanto termine. */
  function adjEnviar(v) {
    var a = E.adj; E.adj = null; adjPintar();
    var srv = AL.chat && chatServidor() && !enLlamada(), ver = (a.foto ? "" : "📎 " + a.nombre + "\n") + v, m = null;
    if (a.foto) chatPintar(function (p) { if (E.u && srv) E.u.foto(a.foto); else if (p) p.foto(a.foto); });
    if (srv && E.u) m = E.u.yo(a.foto ? v : ver); else addMsg(a.foto ? v : ver, "u", a.texto + " " + v);   // lo que la llamada devolverá como tuyo
    chatQuieto(); chatPensando(true);
    var ir = function () {
      if (a.estado !== "listo") { chatPensando(false); if (E.u) E.u.pensando(false); adjNota("No pude leer «" + a.nombre + "». Mándalo otra vez."); return; }
      var t = a.texto + " " + v;
      if (srv && E.u) { E.u.pensando(false); E.u.mandar(m, t); return; }   // chat único: va al Hub como un mensaje más
      if (AL.ses && AL.ses.sendText) { try { AL.ses.sendText(t); } catch (x) {} } else AL.cola = t;
    };
    if (a.estado !== "leyendo") { ir(); return; }
    var n = 0, esp = setInterval(function () { if (a.estado !== "leyendo" || ++n > 240) { clearInterval(esp); ir(); } }, 250);
  }
  /* Volver a usar un archivo de la Carpeta de archivos (el inicio): ya está leído, solo queda cargado. */
  function adjYaLeido(o) {
    if (!E.ov || !o || !o.texto) return;
    if (E.adj) adjQuitar(true);
    E.adj = { nombre: (o.archivo && o.archivo.nombre) || "Archivo", estado: "listo", foto: "", texto: o.texto, orbita: o.archivo || null }; adjPintar();
  }
  function chatFoto(archivo) { adjCargar(archivo); }
  function chatArchivo(archivo) { adjCargar(archivo); }
  /* Pendientes de Claude: la app da cfg.pendientes = { cargar(): Promise<{ok, lista}>, hecho(id), unir(url), responder(id, texto), nota({audio, mime}) }. Sin eso, el botón no existe. */
  /* Sondeo con cuidado del cupo (24-nov-2026, apps-script/pendcache.js): solo con la pantalla a la vista (al volver, si lo
     último tiene más de 30 s, se pide ya); cada 60 s mientras usas la app; si nada cambia y no tocas la pantalla en 5 min,
     cada 2 min, y desde 15 min, cada 3 min. Tocar la pantalla vuelve a 60 s y, si lo último tiene más de 60 s, pide ya. */
  var SONDEO = { tocado: Date.now(), pend: { t: 0, igual: 0 }, noti: { t: 0, igual: 0 } };
  function sondeoCada(k) {
    var quieto = Date.now() - SONDEO.tocado, x = SONDEO[k];
    if (x.igual >= 3 && quieto > 15 * 60000) return 180000;
    if (x.igual >= 3 && quieto > 5 * 60000) return 120000;
    return 60000;
  }
  function sondeoMarcar(k, r) { var x = SONDEO[k]; x.t = Date.now(); if (r && r.ok) x.igual = r.igual ? x.igual + 1 : 0; }
  /* Al volver a la pantalla o tocarla: lo que quedó parado o tiene más de «edad» se pide ya; lo demás, a más tardar a los 60 s. */
  function sondeoDespierta(edad) {
    if (d.hidden || !E.ov) return;
    [["pend", cfg.pendientes], ["noti", cfg.notificaciones]].forEach(function (z) {
      if (!z[1]) return;
      var x = SONDEO[z[0]], hace = Date.now() - x.t, pend = z[0] === "pend";
      if (x.parado || hace > edad) { x.parado = false; if (pend) pendCargar(); else notiCargar(); return; }
      if (pend && pendRapido()) return;   // publicando: sigue cada 15 s
      var falta = Math.max(1000, 60000 - hace);
      if (pend) { clearTimeout(pendT); pendT = setTimeout(pendCargar, falta); } else { clearTimeout(notiT); notiT = setTimeout(notiCargar, falta); }
    });
  }
  function pendRapido() { return !!E.ov && E.ov.classList.contains("pend") && (AL.pend || []).some(function (q) { return q.estado === "publicando"; }); }
  d.addEventListener("visibilitychange", function () { if (!d.hidden) sondeoDespierta(30000); });
  ["pointerdown", "keydown"].forEach(function (ev) { d.addEventListener(ev, function () { var antes = SONDEO.tocado; SONDEO.tocado = Date.now(); if (SONDEO.tocado - antes > 60000) sondeoDespierta(60000); }, true); });
  var pendT = 0;
  function pendCargar() {
    if (!E.ov || !cfg.pendientes || !cfg.pendientes.cargar) return;
    clearTimeout(pendT);
    if (d.hidden) { SONDEO.pend.parado = true; return; }   // con la pantalla oculta no se pide nada: vuelve con visibilitychange
    /* mientras algo se publica y la lista está abierta, se actualiza cada 15 s; si no, sondeoCada */
    pendT = setTimeout(pendCargar, pendRapido() ? 15000 : sondeoCada("pend"));
    SONDEO.pend.t = Date.now();
    Promise.resolve(cfg.pendientes.cargar()).then(function (r) {
      sondeoMarcar("pend", r);
      if (r && r.ok) AL.pendFoto = 0;   // ya es lo fresco, no la copia del teléfono
      if (r && r.ok && r.pruebas && !AL.pvPrecargado) { AL.pvPrecargado = true; pvPrecargar(3000); }   // el inicio ya está libre: Pruebas y Mapas por detrás
      if (!(r && r.igual && AL.pendCargado)) pendAplicar(r);   // igual que lo de antes: no se repinta
      if ((AL.pend || []).some(function (q) { return q.estado === "publicando"; }) && E.ov.classList.contains("pend")) { clearTimeout(pendT); pendT = setTimeout(pendCargar, 15000); } }, function () {});
  }
  /* forma nueva (por esfera): { areas, atencion, leer, listo }; la vieja: { lista } */
  function pendAplicar(r) {
    if (r && r.ok) AL.pendCargado = true;
    if (r && r.ok && r.areas) { AL.pendData = r; AL.pend = [].concat(r.atencion || [], r.leer || [], r.listo || []); }
    else { AL.pendData = null; AL.pend = r && r.ok ? r.lista || [] : (AL.pend || []); }
    pendPintar();
  }
  /* Lo último que viste, primero (ds/velocidad.md, regla 8): la página puede dar la copia guardada en el teléfono
     ({ t, datos }); se pinta al instante con «actualizando…» y la fresca la reemplaza en cuanto llega. */
  function fotoUsar(c) {
    if (c.pendientes && c.pendientes.foto && !AL.pendCargado && c.pendientes.foto.datos) { AL.pendFoto = c.pendientes.foto.t || 1; pendAplicar(c.pendientes.foto.datos); }
    if (c.notificaciones && c.notificaciones.foto && !AL.notiCargado && c.notificaciones.foto.datos) { AL.notiFoto = c.notificaciones.foto.t || 1; notiAplicar(c.notificaciones.foto.datos); }
  }
  /* Un texto de la copia: null es lo que no se guardó (js/sa-copia.js) y sale como raya del esqueleto. */
  function textoORaya(el, t, ancho) {
    if (t !== null) { el.textContent = t || ""; return el; }
    var r = d.createElement("i"); r.className = "san-raya"; r.setAttribute("aria-hidden", "true"); if (ancho) r.style.width = ancho; el.appendChild(r); return el;
  }
  function fotoAviso(l, t) {
    if (!t) return; var m = Math.max(1, Math.round((Date.now() - t) / 60000));
    var a = d.createElement("div"); a.className = "san-foto"; a.textContent = "Lo de hace " + (m < 60 ? m + " min" : Math.round(m / 60) + " h") + " · actualizando…"; l.appendChild(a);
  }
  /* la página puede seguir los datos (la barra de avisos del inicio): cfg.alDatos({ pend, noti }) */
  function aviseDatos() { if (typeof cfg.alDatos === "function") { try { cfg.alDatos({ pend: AL.pendData, noti: AL.notiData }); } catch (e) {} } }
  function pendPintar() {
    aviseDatos(); avisoDatos();
    var b = E.pb, n0 = (AL.pend || []).length, np = AL.pendData && AL.pendData.pruebas ? AL.pendData.pruebas.total || 0 : 0;
    /* Notificaciones va dentro de Pendientes (notiUnida): sus nuevas suman al número y el botón sigue a la vista si hay alguna */
    var un = notiUnida(), hayN = un && notiTodas().length > 0, n = pendNumero();   // lo que espera a Juan (Decidir + pruebas de elegir); las notificaciones no esperan nada (Decisión 075)
    /* las pruebas (#1063) no suman al globo, pero el botón sigue a la vista para llegar a ellas */
    b.hidden = !n && !np && !hayN && !!AL.pendCargado; b.querySelector(".san-badge").textContent = n ? (n > 9 ? "9+" : String(n)) : "";
    if (E.ov.classList.contains("pend") && !pendOcupado()) pendLista();
    cmbAlDia();
  }
  /* mientras respondes una tarjeta (escribiendo, grabando o leyendo la confirmación) la lista no se repinta sola */
  /* El número del botón: lo que de verdad espera a Juan (Decisión 075). */
  function pendNumero() { var ya = pvRespondidaIds(), pr = AL.pendData && AL.pendData.pruebas ? (AL.pendData.pruebas.lista || []).filter(function (p) { return p.tipo === "elegir" && p.estado === "por probar" && !ya[p.id]; }).length : 0; var gr = {}; return (AL.pend || []).filter(function (p) { if (ya[p.id]) return false; var k = p.grupo && p.grupo.k; return !k || (gr[k] ? false : (gr[k] = 1)); }).length + pr; }   // solo lo que no tiene respuesta; lo agrupado cuenta una vez (Decisión 076)
  function pendOcupado() {
    return Array.prototype.some.call(E.ov.querySelectorAll(".san-pend:not(.san-noti) .san-rp:not([hidden])"), function (r) {
      var ta = r.querySelector("textarea"); return !ta || ta.value.trim() || ta === d.activeElement || r.querySelector(".mic.on"); });
  }
  function pendAbrir(on) { if (on) { AL.pvAntes = notiVisto(); PV.entrar = true; pendLista(); } else { PV.dec = null; PV.esfera = null; PV.abierto = null; cmbSalir(); CMB.pedido = false; } var ya = rocaEnHoja(); E.ov.classList.toggle("pend", on); hoja(); if (ya !== rocaEnHoja()) rocaHoja(on); if (on) { avisoDatos(); pendCargar(); if (notiUnida()) notiCargar(); revCargar(); pvPrecargar(400); } }
  /* Notificaciones unida a Pendientes (Juan, 4-dic-2026: «Notificaciones todavía tiene su botón independiente. Ya habíamos
     dicho que lo íbamos a unir a pendientes»): con Pendientes y Notificaciones en la misma página, la campana suelta no
     existe; Notificaciones es una pestaña de Pendientes y sus nuevas suman al número del botón. */
  function notiUnida() { return !!(cfg && cfg.pendientes && cfg.notificaciones); }
  function notiTodas() { return (AL.notiData && AL.notiData.items) || AL.noti || []; }
  function notiNuevas() { var v = notiVisto(); return notiTodas().filter(function (x) { return x.ts > v; }).length; }
  /* El botón de Pendientes: abre en «Necesita tu sí» (o en las pruebas, si ahí estabas); si no hay nada que pida tu sí y
     llegaron notificaciones nuevas, en Notificaciones. */
  function pendDesdeBoton(tab) {
    /* Pendientes v2 (pendTemas): «pruebas» y «noti» abren con solo Probar o solo Leer prendido; sin tab, todo */
    PV.apag = tab === "pruebas" && !phHay() ? { decidir: 1, leer: 1, curso: 1 } : tab === "noti" ? { decidir: 1, probar: 1, curso: 1 } : {};
    /* La plataforma de pruebas (4-dic-2026): «pruebas» abre la vista Pruebas (Recientes y por tipo); sin tab, la de siempre */
    if (tab === "pruebas" && phHay()) { PV.vista = "pruebas"; PV.dec = null; prHistFresca(); }
    else if (tab === "reportes" && repHay()) { PV.vista = "reportes"; PV.dec = null; repFresca(); }   // Ajustes → «Reportes» (7-dic-2026)
    else PV.vista = "para";   // sin tab: siempre «Lo que necesito de ti» (Decisión 075)
    if (tab) AL.pendTab = tab;
    else if (AL.pendTab === "noti" || (notiUnida() && !(AL.pend || []).length && notiNuevas())) AL.pendTab = notiUnida() && !(AL.pend || []).length && notiNuevas() ? "noti" : "si";
    pendAbrir(true);
  }
  /* Con una hoja abierta (chat o pendientes), la pantalla de atrás esconde su saludo y su engrane */
  function hoja() { d.body.classList.toggle("san-hoja", !!(E.ov && (E.ov.classList.contains("pend") || E.ov.classList.contains("noti") || E.ov.classList.contains("chat")))); }
  /* Notificaciones: lo que Alma ya avisó (la app las muestra una vez; aquí se pueden volver a leer). cfg.notificaciones = { cargar() } */
  var notiT = 0;
  function notiVisto() { try { return +localStorage.getItem("sa_noti_visto") || 0; } catch (e) { return 0; } }
  function notiMarcar() { try { localStorage.setItem("sa_noti_visto", String(Date.now())); } catch (e) {} }   // lo nuevo ya se vio (campana o pestaña)
  /* El aviso del halo que encienden Pendientes y Notificaciones (rocaAvisoDeDatos), con su motivo «datos»: se apaga al
     abrir cada panel (lo que estás viendo ya está visto). Pendientes recuerda los ids que viste (sa_pend_visto). */
  function pendVistos() { try { var l = JSON.parse(localStorage.getItem("sa_pend_visto") || "[]"); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function avisoDatos() {
    if (!E.ov) return;
    /* En el inicio de la app de Alma (cfg.avisoDatos === false) lo que llega a Pendientes no tiñe el halo: el paquete de
       inicio queda como siempre y el número del botón Pendientes ya lo dice (Juan, 4-dic-2026). En las demás páginas sí. */
    if (cfg.avisoDatos === false) { if (AL.avDatos) { AL.avDatos = null; avisoPon(null, false, "datos"); } return; }
    var pl = AL.pend || [];
    if (E.ov.classList.contains("pend") && (AL.pendCargado || AL.pendFoto)) { try { localStorage.setItem("sa_pend_visto", JSON.stringify(pl.map(function (x) { return String(x && x.id); }).slice(0, 200))); } catch (e) {} }
    if (E.ov.classList.contains("noti")) { notiMarcar(); }
    var n = rocaAvisoDeDatos(pl, (AL.notiData && AL.notiData.items) || AL.noti || [], { pend: pendVistos(), noti: notiVisto() }, AVT.orden);
    if (n === AL.avDatos) return;
    AL.avDatos = n; avisoPon(n, !!n, "datos");
  }
  function notiCargar() {
    if (!E.ov || !cfg.notificaciones || !cfg.notificaciones.cargar) return;
    clearTimeout(notiT);
    if (d.hidden) { SONDEO.noti.parado = true; return; }   // con la pantalla oculta no se pide nada: vuelve con visibilitychange
    notiT = setTimeout(notiCargar, sondeoCada("noti"));
    SONDEO.noti.t = Date.now();
    Promise.resolve(cfg.notificaciones.cargar()).then(function (r) {
      sondeoMarcar("noti", r);
      if (r && r.ok) AL.notiFoto = 0;
      if (!(r && r.igual && AL.notiCargado)) notiAplicar(r);
    }, function () {});
  }
  function notiAplicar(r) { if (r && r.ok) { AL.notiCargado = true; AL.noti = r.lista || []; AL.notiData = r.items && r.areas ? r : null; notiPintar(); cmbAlDia(); } }
  function notiPintar() {
    aviseDatos(); avisoDatos();
    var b = E.ov.querySelector('[data-a="noti"]'), v = notiVisto(), n = ((AL.notiData && AL.notiData.items) || AL.noti || []).filter(function (x) { return x.ts > v; }).length;
    b.hidden = notiUnida(); b.querySelector(".san-badge").textContent = n ? (n > 9 ? "9+" : String(n)) : "";
    if (E.ov.classList.contains("noti")) notiLista();
    if (notiUnida()) { pendPintar(); return; }   // la pestaña y el número viven en Pendientes
  }
  function notiLista(dentro) {
    var l = dentro || E.ov.querySelector(".san-noti-l"), v = AL.notiVistoAntes || 0; if (!dentro) l.innerHTML = "";
    if (!AL.notiCargado) { esqueleto(l); return; }   // la forma antes que el contenido (ds/velocidad.md)
    fotoAviso(l, AL.notiFoto);
    if (AL.notiData) { notiEsferas(l, AL.notiData, v); return; }
    if (!(AL.noti || []).length) { var e0 = d.createElement("div"); e0.className = "san-pend-v"; e0.textContent = "Sin notificaciones."; l.appendChild(e0); return; }
    AL.noti.forEach(function (x) {
      var c = d.createElement("button"); c.type = "button"; c.className = "san-nt" + (x.ts > v ? " nuevo" : "");
      var cu = pvHace(x.ts);   // la misma referencia de tiempo fija que Pruebas y Pendientes
      var sm = d.createElement("small"); sm.textContent = cu; var sp = textoORaya(d.createElement("span"), x.texto); c.appendChild(sm); c.appendChild(sp);
      if (!x.copia) c.onclick = function () { notiAlSi(); };   // el detalle vive en Pendientes
      l.appendChild(c);
    });
  }
  /* Notificaciones por proyecto (Juan, 8-dic-2026: nunca por esfera): el semicírculo arriba con los proyectos del Hub
     (D.proyectos, x.ruta) y abajo lo que llegó, por día (lo que no pide nada de ti; un aviso de algo que sí lo pide lleva
     al Centro de mando). */
  /* lo que pide algo: a «Necesita tu sí» (la pestaña de Pendientes, o el panel si no están unidas) */
  function notiAlSi() { if (notiUnida()) { AL.pendTab = "si"; pendLista(); return; } notiAbrir(false); if (cfg.pendientes) pendAbrir(true); }
  function notiEsferas(l, D, v) {
    var kDe = function (x) { return x.ruta ? x.ruta.k : "otros"; };
    var P = (D.proyectos || []).map(function (z) { return { k: z.k, n: z.n, total: z.total, atencion: (D.items || []).filter(function (x) { return x.pendiente && kDe(x) === z.k; }).length }; });
    pendArco(l, Object.assign({}, D, { areas: P }), "notiFiltro", "notificaciones", notiUnida() ? pendLista : notiLista);
    var L = (D.items || []).filter(function (x) { return !AL.notiFiltro || kDe(x) === AL.notiFiltro; });
    if (!L.length) { var e0 = d.createElement("div"); e0.className = "san-pend-v"; e0.textContent = AL.notiFiltro ? "Nada aquí." : "Sin notificaciones."; l.appendChild(e0); return; }
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0); var grupo = "";
    L.forEach(function (x) {
      var g = x.ts >= hoy.getTime() ? "Hoy" : x.ts >= hoy.getTime() - 864e5 ? "Ayer" : "Antes";
      if (g !== grupo) { grupo = g; var h = d.createElement("div"); h.className = "san-sec"; var hb = d.createElement("b"); hb.textContent = g; h.appendChild(hb); l.appendChild(h); }
      var c = d.createElement("button"); c.type = "button"; c.className = "san-nt" + (x.ts > v ? " nuevo" : ""); if (x.id) c.setAttribute("data-id", x.id);
      var cu = pvHace(x.ts);   // la misma referencia de tiempo fija que Pruebas y Pendientes
      var sm = d.createElement("small"); sm.textContent = [cu, x.ruta ? x.ruta.texto : x.proyecto].filter(Boolean).join(" · "); c.appendChild(sm);
      if (x.titulo || x.titulo === null) c.appendChild(textoORaya(d.createElement("b"), x.titulo, "58%"));
      c.appendChild(textoORaya(d.createElement("span"), x.texto === null ? null : x.texto || ""));
      if (x.pendiente) { var ch = d.createElement("i"); ch.className = "san-nt-p"; ch.textContent = "Necesita tu sí"; c.appendChild(ch); }
      if (x.enlace && !x.pendiente) { var ab = d.createElement("i"); ab.className = "san-nt-p"; ab.textContent = "Abrir"; c.appendChild(ab); }
      if (x.detalle && !x.pendiente && !x.enlace) { var dt = d.createElement("p"); dt.className = "det"; dt.textContent = x.detalle; c.appendChild(dt); }
      if (!x.copia) c.onclick = function () {   // con la copia no se decide nada
        if (x.pendiente && cfg.pendientes) { notiAlSi(); return; }   // el detalle de lo que pide algo vive en Pendientes
        if (x.enlace) { if (/^https:\/\/hub\.spacioam\.com\//.test(x.enlace)) location.href = x.enlace; else w.open(x.enlace, "_blank", "noopener"); return; }   // p. ej. el reporte de llamadas
        if (x.detalle) c.classList.toggle("abierta");
      };
      l.appendChild(c);
    });
  }
  function notiAbrir(on) {
    if (notiUnida()) { if (on) pendDesdeBoton("noti"); else if (AL.pendTab === "noti") pendAbrir(false); return; }
    if (on) { AL.notiVistoAntes = notiVisto(); notiMarcar(); notiLista(); notiCargar(); }
    var ya = rocaEnHoja(); E.ov.classList.toggle("noti", on); hoja(); if (ya !== rocaEnHoja()) rocaHoja(on); notiPintar();
  }
  var PEND_TX = { revisando: "Revisando", listo: "Listo para unir", trabajando: "En trabajo", pregunta: "Claudio pregunta", fallo: "No se pudo", publicando: "Publicando", publicado: "Unido ✓", fallo_pub: "Falló al publicar" };
  /* ── El semicírculo (Notificaciones: los proyectos) ── */
  /* El semicírculo con su conteo (D.areas: los grupos que le pasan; Notificaciones le pasa los proyectos). k: dónde se guarda el filtro (pendFiltro / notiFiltro); palabra: lo que se cuenta; repinta: al elegir uno. */
  function pendArco(l, D, k, palabra, repinta) {
    k = k || "pendFiltro"; palabra = palabra || "pendientes"; repinta = repinta || pendLista;
    var ic = (cfg.pendientes && cfg.pendientes.iconos) || {}, a = d.createElement("div"); a.className = "san-arco" + (AL[k] ? " filtra" : "");
    var A = D.areas || [], W = Math.min(VW(), 560) - 32, n = A.length, R = Math.min(W / 2 - 34, 170), Ry = Math.min(124, R * .85);
    a.style.height = (Ry + 84) + "px";
    /* al centro del arco: cuántos hay (o de la esfera elegida) */
    var fz = AL[k] && A.filter(function (z) { return z.k === AL[k]; })[0], cn = d.createElement("div"); cn.className = "cn";
    cn.style.top = (Ry * .72) + "px"; cn.innerHTML = "<b></b><span></span>";
    cn.querySelector("b").textContent = String(fz ? fz.total : D.total || 0); cn.querySelector("span").textContent = fz ? fz.n : palabra; a.appendChild(cn);
    A.forEach(function (z, i) {
      var t = n > 1 ? Math.PI - i * Math.PI / (n - 1) : Math.PI / 2, b = d.createElement("button"); b.type = "button";
      b.className = (z.total ? "" : "vacia") + (AL[k] === z.k ? " on" : ""); b.setAttribute("aria-label", z.n + ": " + z.total + " " + palabra);
      b.style.left = (W / 2 + R * Math.cos(t)) + "px"; b.style.top = (Ry - Ry * Math.sin(t) + 6) + "px";
      b.innerHTML = '<span class="pz">' + svg(ic[z.k] || '<circle cx="12" cy="12" r="5"/>', 21) + (z.total ? '<i class="ct' + (z.atencion ? " at" : "") + '">' + (z.total > 99 ? "99+" : z.total) + "</i>" : "") + '</span><span class="nm"></span>';
      b.querySelector(".nm").textContent = z.n;
      b.onclick = function () { AL[k] = AL[k] === z.k ? null : z.k; repinta(); };
      a.appendChild(b);
    });
    l.appendChild(a);
  }
  function pendTarjetaVuelo(c, v) {
    var w = d.createElement("div"); w.className = "san-vu";
    var rt = d.createElement("div"); rt.className = "rt";
    var lado = function (iata, ciudad, der) { var x = d.createElement("div"); if (der) x.style.textAlign = "right"; var i1 = d.createElement("div"); i1.className = "ia"; i1.textContent = iata || "—"; var c1 = d.createElement("div"); c1.className = "cd"; c1.textContent = ciudad || ""; x.appendChild(i1); x.appendChild(c1); return x; };
    var md = d.createElement("div"); md.className = "md"; var sp = d.createElement("span");
    var f = v.fecha ? new Date(v.fecha + "T12:00:00") : null, ft = f && !isNaN(f) ? f.toLocaleDateString("es", { day: "numeric", month: "short" }) : "";
    sp.textContent = [v.aerolinea, ft].filter(Boolean).join(" · "); md.appendChild(sp);
    rt.appendChild(lado(v.desde, v.desde_ciudad)); rt.appendChild(md); rt.appendChild(lado(v.hasta, v.hasta_ciudad, true));
    w.appendChild(rt); c.appendChild(w);
  }
  function pendPrecio(c, p, accion) {
    var t = p.tarjeta || {}, pr = d.createElement("div"); pr.className = "san-pr";
    var n = d.createElement("div"); n.className = "n";
    if (t.precio) { n.textContent = (t.moneda && t.moneda !== "USD" ? t.moneda + " " : "$") + Number(t.precio).toLocaleString("es"); var sm = d.createElement("small"); sm.textContent = t.extra || t.detalle || ""; n.appendChild(sm); }
    pr.appendChild(n);
    if (accion) { var b = d.createElement("button"); b.type = "button"; b.className = "ir"; b.textContent = accion.texto || "Abrir"; b.onclick = function (e) { e.stopPropagation(); w.open(accion.url, "_blank", "noopener"); }; pr.appendChild(b); }
    c.appendChild(pr);
    if (t.alternativa) { var al = d.createElement("div"); al.className = "san-vu"; var q = d.createElement("p"); q.className = "al"; q.textContent = t.alternativa; al.appendChild(q); c.appendChild(al); }
  }
  /* Pruebas guiadas (Juan, 26-nov-2026, #1063, prototipo C): dos pestañas. «Necesita tu sí» es lo de siempre (el número,
     el arco y el globo); «Pruebas» trae lo que ya está hecho y falta ver funcionar, por Proyecto › Subproyecto, con su estado y
     «Probadas hoy». No suman a nada. «Probar» abre la prueba guiada (cfg.pruebas.abrir, js/sa-prueba.js). */
  function pendPestanas(l, D) {
    var P = D && D.pruebas && cfg.pruebas ? D.pruebas : null, N = notiUnida(); if (!P && !N) return "si";
    var tab = AL.pendTab === "pruebas" && P ? "pruebas" : AL.pendTab === "noti" && N ? "noti" : "si", seg = d.createElement("div"); seg.className = "san-seg"; seg.setAttribute("role", "tablist");
    var tabs = [["si", "Necesita tu sí", (D && D.total) || (AL.pend || []).length || 0, ""]];
    if (P) tabs.push(["pruebas", "Pruebas", P.total || 0, "gris"]);
    if (N) tabs.push(["noti", "Notificaciones", AL.pendTab === "noti" ? 0 : notiNuevas(), ""]);   // Notificaciones, unida a Pendientes (4-dic-2026)
    tabs.forEach(function (x) {
      var b = d.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tab === x[0])); if (tab === x[0]) b.className = "on";
      b.appendChild(d.createTextNode(x[1])); var i = d.createElement("i"); if (x[3]) i.className = x[3]; i.textContent = x[2] ? String(x[2]) : ""; b.appendChild(i);
      b.onclick = function () { if (AL.pendTab === x[0]) return; AL.pendTab = x[0]; pendLista(); };
      seg.appendChild(b);
    });
    l.appendChild(seg);
    return tab;
  }
  var PR_ICO = { ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', mal: '<path d="M12 8v5M12 16.5v.5"/>', no: '<path d="M7 7l10 10M17 7L7 17"/>' };
  function pruebasLista(l, P) {
    var it = d.createElement("p"); it.className = "san-pr-in"; it.textContent = "Lo que ya está hecho y falta que veas funcionar. No suman a tus pendientes."; l.appendChild(it);
    var grupos = [], porG = {};
    (P.lista || []).forEach(function (p) { var g = p.ruta ? p.ruta.texto : p.proyecto || "Sin proyecto"; if (!porG[g]) { porG[g] = []; grupos.push(g); } porG[g].push(p); });   // Proyecto › Subproyecto, nunca la esfera (Juan, 8-dic-2026)
    if (!grupos.length && !(P.probadas || []).length) { var v = d.createElement("div"); v.className = "san-pend-v"; v.textContent = "Nada por probar."; l.appendChild(v); return; }
    grupos.forEach(function (g) { pruebasGrupo(l, g, porG[g]); });
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var ph = (P.probadas || []).filter(function (p) { return p.ts >= hoy.getTime(); });
    if (ph.length) pruebasGrupo(l, "Probadas hoy", ph);
  }
  function pruebasGrupo(l, titulo, L) {
    var h = d.createElement("div"); h.className = "san-sec"; var hb = d.createElement("b"); hb.textContent = titulo; var hn = d.createElement("b"); hn.textContent = String(L.length); h.appendChild(hb); h.appendChild(hn); l.appendChild(h);
    var g = d.createElement("div"); g.className = "san-prg"; L.forEach(function (p) { g.appendChild(pruebaFila(p)); }); l.appendChild(g);
  }
  function pruebaFila(p) {
    var fila = d.createElement("div"), hecha = p.estado === "probada", probar = p.estado === "por probar";
    fila.className = "san-prw" + (hecha ? " hecha" : "") + ((AL.pendAb || {})[p.id] ? " abierta" : "") + (revEs(REV.mapa, p.id, p.desde) ? " rev" : " nuevo"); fila.setAttribute("data-id", p.id);
    var f = d.createElement("button"); f.type = "button"; f.className = "san-prf";
    var cir = d.createElement("span"), k = hecha ? "ok" : probar ? "" : p.raro === "no" ? "no" : "mal"; cir.className = "cir" + (k ? " " + k : ""); if (k) cir.innerHTML = svg(PR_ICO[k], 15);
    var tt = d.createElement("span"); tt.className = "tt"; var b = d.createElement("b"); b.textContent = p.titulo; var em = d.createElement("em"); em.textContent = p.linea || ""; tt.appendChild(b); tt.appendChild(em);
    f.appendChild(cir); f.appendChild(tt);
    if (!hecha) { var ir = d.createElement("span"); ir.className = "ir" + (probar ? "" : " ver"); ir.textContent = probar ? (p.medias ? "Seguir ›" : "Probar ›") : "Ver"; f.appendChild(ir); }
    fila.appendChild(f);
    if (probar) { f.onclick = function () { tocado(f); revMarcar([p.id], fila); pruebaAbrir(p); }; return fila; }
    if (hecha) { f.disabled = true; return fila; }
    /* lo que Claudio concluyó, su arreglo (espera tu «une») y «Probar otra vez» */
    var cu = d.createElement("div"); cu.className = "cu";
    var tx = d.createElement("p"); tx.textContent = p.conclusiones ? "Claudio: " + p.conclusiones : p.estado === "pregunta" ? "Claudio te preguntó algo: lo ves en «Necesita tu sí»." : "Claudio está revisando el registro de la prueba."; cu.appendChild(tx);
    var bt = d.createElement("div"); bt.className = "bt";
    if (p.pr) { var vr = d.createElement("button"); vr.type = "button"; vr.className = "sec"; vr.textContent = "Ver arreglo"; vr.onclick = function () { w.open(p.pr, "_blank", "noopener"); }; bt.appendChild(vr); }
    if (p.estado === "arreglo" && p.pr && cfg.pendientes && cfg.pendientes.unir) { var un = d.createElement("button"); un.type = "button"; un.textContent = "Unir";
      un.onclick = function () { tocado(un); un.disabled = true; un.textContent = "Uniendo…"; Promise.resolve(cfg.pendientes.unir(p.pr)).then(function (r) { un.textContent = r && r.ok ? "Unido" : "No se pudo"; if (!(r && r.ok)) un.disabled = false; pendCargar(); }, function () { un.textContent = "No se pudo"; un.disabled = false; }); }; bt.appendChild(un); }
    if (p.estado === "revisado") { var ot = d.createElement("button"); ot.type = "button"; ot.textContent = "Probar otra vez"; ot.onclick = function () { tocado(ot); pruebaAbrir(p); }; bt.appendChild(ot); }
    if (bt.children.length) cu.appendChild(bt);
    fila.appendChild(cu);
    f.onclick = function () { revMarcar([p.id], fila); fila.classList.toggle("abierta"); };
    return fila;
  }
  /* La prueba guiada en pantalla completa (js/sa-prueba.js); al cerrarla, Pendientes se pide otra vez */
  function pruebaAbrir(p) {
    if (!cfg.pruebas || !cfg.pruebas.abrir) return;
    var fin = function () { revMarcar([p.id]); pendCargar(); if (AL.prHist) prHistCargar(true); };   // al volver: revisada y la lista al día
    Promise.resolve(cfg.pruebas.abrir(p)).then(fin, fin);
  }
  /* ── Pendientes v2 · Todo por temas + Decidir con contexto ─────────────────────────────────────────────────────────────
     Juan, 3-dic-2026: «un sistema de navegación por jerarquías: ordenarlos por grandes temas, solo con el conteo de cuántos
     hay dentro, y al abrir se expande»; eligió las tarjetas de una fila con su brief, las cuentas de arriba como filtro y el
     cambio a la vista de tareas (prototipo «Todo por temas v2»). Juan, 4-dic-2026: «dice necesita tu sí y no me explica
     nada… se debería poder responder por voz o hablar con Claudio o con Alma o quien sea responsable» (prototipo «Inicio:
     un botón y audio»). Revisión: .github/pendientes-temas.js (no deja volver a la lista plana ni a un sí sin contexto).
     · Arriba, Temas · Tareas y las cuentas Decidir · Probar · Leer · En curso: tocar una la apaga o la prende.
     · Temas: una tarjeta por proyecto (lo urgente primero) con su urgente, sus subproyectos y lo que pide cada uno; al
       tocarla, sus subproyectos con cada cosa en su fila. Proyecto › Subproyecto lo dice el Hub en x.ruta (Juan, 8-dic-2026:
       nunca por esfera; apps-script/proyectoruta.js); lo que llega sin ruta va a «Sin proyecto».
     · Tareas: las cuatro listas, lo urgente primero, cada cosa con su Proyecto › Subproyecto.
     · Decidir (pvDecidir): quién lo pide, Qué pasaba · Qué necesito de ti · Qué te propongo · Si dices sí · Si dices no,
       Sí · No · Nota (escrita o dictada) o sus opciones, y «Háblalo con» quien lo pide: Claudio (su hilo, con la pregunta
       ya escrita) o Alma (su chat, con la pregunta ya enviada). Probar abre la prueba guiada; Leer se abre ahí mismo; En
       curso pregunta por el pedido. */
  var PV_TIPOS = [["decidir", "Decidir", "#D9674F", "Sí", "por decidir"], ["probar", "Probar", "#4F6F9E", "✓", "por probar"], ["leer", "Leer", "#8E8A86", "i", "para leer"], ["curso", "En curso", "#D97A22", "●", "en curso"]];
  var PV = { vista: "temas", gAbierto: {}, apag: {}, esfera: null, dec: null, abierto: null, entrar: false, nom: {}, tono: {} };
  function pvVistaGuardada() { try { return localStorage.getItem("sa_pv_vista") === "tareas" ? "tareas" : "temas"; } catch (e) { return "temas"; } }
  PV.vista = "para";   // Para ti (Juan, 17-dic-2026, Decisión 075): el botón de Pendientes siempre abre en «Lo que necesito de ti»
  /* Todo en una sola forma: { tipo, id, titulo, k (proyecto), proyecto (subproyecto), ts, urgente, p }. Puro: lo prueba la
     revisión. k y el subproyecto salen de x.ruta (el Hub, proyectoRuta_); sin ruta, «Sin proyecto». */
  function pvJuntar(D, noti, cola) {
    D = D || {}; var L = [];
    var kDe = function (x) { return x.ruta && x.ruta.k ? x.ruta.k : "otros"; };
    var sub = function (x) { return x.ruta && x.ruta.subproyecto ? x.ruta.subproyecto : ""; };
    (D.atencion || []).forEach(function (p) { L.push({ tipo: "decidir", id: String(p.id), titulo: p.titulo, k: kDe(p), proyecto: sub(p), ts: p.ts || 0, urgente: p.nivel === 1 || p.importancia >= 3, p: p }); });
    ((D.pruebas && D.pruebas.lista) || []).forEach(function (p) { L.push({ tipo: "probar", id: String(p.id), titulo: p.titulo, k: kDe(p), proyecto: sub(p), ts: p.ts || 0, p: p }); });
    (noti || []).forEach(function (x) { if (x.pendiente) return; L.push({ tipo: "leer", id: String(x.id), titulo: x.titulo || x.texto, k: kDe(x), proyecto: sub(x), ts: x.ts || 0, urgente: x.nivel === 1, p: x }); });   // lo que pide algo ya está en Decidir
    (cola || []).forEach(function (x) { L.push({ tipo: "curso", id: String(x.id), titulo: x.nombre || "Pedido en curso", k: kDe(x), proyecto: sub(x), ts: x.desde || 0, p: x }); });
    var o = { decidir: 0, probar: 1, leer: 2, curso: 3 };
    return L.sort(function (a, b) { return (o[a.tipo] - o[b.tipo]) || ((b.urgente ? 1 : 0) - (a.urgente ? 1 : 0)) || (b.ts - a.ts); });
  }
  function pvCuenta(L) { var c = { decidir: 0, probar: 0, leer: 0, curso: 0 }; L.forEach(function (x) { c[x.tipo]++; }); return c; }
  /* Por Proyecto › Subproyecto, en el orden de los proyectos del Hub (D.proyectos); el proyecto con algo urgente, primero. Puro. */
  function pvGrupos(L, orden) {
    var E = {}, out = [];
    L.forEach(function (x) {
      var g = E[x.k] || (E[x.k] = { k: x.k, items: [], proyectos: [], porP: {} }); g.items.push(x);
      var n = x.proyecto || "General", pr = g.porP[n] || (g.porP[n] = { nombre: n, items: [] }); if (!pr.items.length) g.proyectos.push(pr); pr.items.push(x);
    });
    (orden || []).concat(Object.keys(E)).forEach(function (k) { if (E[k] && out.indexOf(E[k]) < 0) out.push(E[k]); });
    out.forEach(function (g) { delete g.porP; g.urgente = g.items.filter(function (x) { return x.urgente && x.tipo === "decidir"; })[0] || null; });
    return out.map(function (g, i) { return [g, i]; }).sort(function (a, b) { return ((b[0].urgente ? 1 : 0) - (a[0].urgente ? 1 : 0)) || (a[1] - b[1]); }).map(function (z) { return z[0]; });
  }
  /* Quién lo pide (y con quién se habla): lo de Alma y sus vigilancias, Alma; lo de Claude, los cambios y los proyectos de
     las sesiones, Claudio. Puro. */
  function pvQuien(p) {
    if (p && (p.quien === "alma" || p.quien === "claudio")) return p.quien;
    return p && (p.fuente === "alma" || /^vg:/.test(String(p.id))) ? "alma" : "claudio";
  }
  /* El contexto de algo que pide tu sí, con lo que ya trae la tarjeta: p.contexto si viene; si no, Qué pasaba sale de lo
     que dijo quien lo pide (detalle u original) y Qué necesito de ti de su pregunta o su resumen; Qué te propongo, de la
     opción recomendada. Nunca repite lo mismo dos veces. Puro. */
  function pvContexto(p) {
    p = p || {}; var c = p.contexto || {};
    var plano = function (t) { return String(t || "").replace(/\[\[[\s\S]*?\]\]/g, "").replace(/[*#>`|]/g, "").replace(/\s+/g, " ").trim(); };
    var corto = function (t, n) { if (t.length <= n) return t; var r = t.slice(0, n), i = Math.max(r.lastIndexOf(". "), r.lastIndexOf("? "), r.lastIndexOf("! ")); return i > n * .45 ? r.slice(0, i + 1) : r.replace(/\s+\S*$/, "") + "…"; };
    var det = plano(String(p.detalle || p.original || "").replace(/^Lo último de la sesión de Claude Code:\s*/i, ""));
    var ops = p.tarjeta && p.tarjeta.tipo === "pregunta" ? p.tarjeta.opciones || [] : [];
    var rec = ops.map(function (o) { return typeof o === "string" ? o : o && o.titulo; }).filter(function (t) { return /recomend/i.test(t || ""); })[0] || "";
    var necesito = plano(c.necesito || p.pregunta || p.resumen), pasaba = plano(c.pasaba) || corto(det, 360);
    if (pasaba && necesito && (pasaba === necesito || pasaba.indexOf(necesito) === 0)) pasaba = "";
    /* El problema y UNA recomendada con su porqué (Juan, 17-dic-2026: «qué pasó, cuál es el problema, qué necesita de
       nosotros… una opción recomendada»; decisionContexto_ en apps-script/mensajes.js). Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md) */
    var rc = c.recomendada && typeof c.recomendada === "object" ? c.recomendada : p.recomendada ? { texto: p.recomendada } : null;
    var o = { pasaba: pasaba, problema: plano(c.problema), necesito: necesito, propone: rc && rc.porque ? "" : plano(c.propone || rec), si: plano(c.si), no: plano(c.no),
      rec: rc && rc.texto && rc.porque ? { texto: plano(rc.texto), porque: plano(rc.porque) } : null };
    /* El contexto completo y lo que siempre debe traer (Juan, 17-dic-2026: «el huésped, ¿qué es lo que está pidiendo? ¿Qué
       le prometimos? ¿Tenemos alguna regla?… si es viable»; apps-script/contextoaprende.js). Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md) */
    var pi = c.pidio && typeof c.pidio === "object" ? c.pidio : null, rg = c.regla && typeof c.regla === "object" ? c.regla : null, vi = c.viable && typeof c.viable === "object" ? c.viable : null;
    o.pidio = pi && plano(pi.resumen) ? { resumen: plano(pi.resumen), fragmento: plano(pi.fragmento), conv: (pi.conversacion || []).filter(function (m) { return m && plano(m.texto); }).slice(0, 2).map(function (m) { return { de: m.de === "nosotros" ? "nosotros" : "huesped", quien: plano(m.quien), cuando: plano(m.cuando), texto: plano(m.texto) }; }) } : null;
    o.prometimos = plano(c.prometimos);
    o.regla = rg && plano(rg.texto) ? { texto: plano(rg.texto), fuente: plano(rg.fuente) } : null;
    o.viable = vi && plano(vi.conclusion) ? { conclusion: plano(vi.conclusion), datos: (vi.datos || []).filter(function (z) { return z && z.e && z.v; }), no: /^No cabe/.test(plano(vi.conclusion)), duda: /^No lo puedo/.test(plano(vi.conclusion)) } : null;
    o.trae = (c.trae || []).filter(function (t) { return t && t.texto; }); o.tipo = plano(c.tipo).replace(/·/g, " · ").replace(/_/g, " ");
    if (o.pidio && o.pasaba) o.pasaba = "";   // lo que pidió y lo que prometimos ya dicen qué pasaba
    o.poco = !o.pasaba && !o.problema && !o.propone && !o.rec && !o.si && !o.no && !o.pidio;   // sin contexto: se dice, y Háblalo pide que lo explique
    o.mas = det.length > 360;
    return o;
  }
  function pvCola() { try { return (cfg.cola && cfg.cola.lista && cfg.cola.lista()) || []; } catch (e) { return []; } }
  /* El color de un proyecto: el tono del halo que el Hub le da (proyectoruta.js); ningún color nuevo. */
  function pvColor(k) { var e = ROCA.halo.esferas[PV.tono[k] || k] || ROCA.halo.esferas.proposito; return e[1][0]; }
  function pvNombre(D, k) { var z = ((D && D.proyectos) || []).filter(function (a) { return a.k === k; })[0]; return z ? z.n : PV.nom[k] || "Sin proyecto"; }
  function pvSub(x, p) { return x && x.proyecto ? x.proyecto : p && p.ruta ? p.ruta.subproyecto : ""; }
  /* Una referencia de tiempo fija (Juan, 7-dic-2026): «hoy 11:40 a. m.», «ayer 6:05 p. m.» o «5 dic» (y el año si es otro);
     nada de «hace 3 h», que cambia cada vez que se mira. La misma en Pruebas, Pendientes y Avisos. */
  function pvHace(ts) {
    ts = Number(ts); if (!ts) return "";
    var f = new Date(ts), hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var h = w.SAHora && w.SAHora.texto ? w.SAHora.texto(f) : "";   // SAHora va en el <head> de toda página
    if (ts >= hoy.getTime()) return h ? "hoy " + h : "hoy";
    if (ts >= hoy.getTime() - 864e5) return h ? "ayer " + h : "ayer";
    return pendFecha(ts) + (f.getFullYear() !== hoy.getFullYear() ? " " + f.getFullYear() : "");
  }
  function pvEl(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  /* Las pestañas de arriba del Centro de mando son el Menú único (SAMenu, T6 de specs/2026-12-11-menu-unico; Juan,
     11-dic-2026: «arriba en el Centro de mando, en lugar de sus pestañas»): un solo menú por página, que se arma una vez y se
     vuelve a poner en cada pintada (así su movimiento sigue aunque la lista se pinte de nuevo). Pruebas, Mapas y Reportes
     solo donde la página sabe abrirlos (el inicio). */
  var PV_MENU = [["para", "Para ti", '<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>'], ["temas", "Temas", '<path d="M4 5.5h16v10H10l-5 4v-4H4z"/>'], ["tareas", "Tareas", '<path d="M10 6.5h10M10 12h10M10 17.5h10"/><path d="M3.8 6.5l1.2 1.2 2-2.2M3.8 12l1.2 1.2 2-2.2M3.8 17.5l1.2 1.2 2-2.2"/>'],
    ["pruebas", "Pruebas", '<path d="M9 3h6M10 3v6l-5.2 9a2 2 0 0 0 1.8 3h10.8a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 15h9"/>'], ["mapas", "Mapas", '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>'],
    ["reportes", "Reportes", '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 16.5v-3M12 16.5v-6M15 16.5v-4"/>']];
  function pvMenu() {
    var hay = { pruebas: phHay(), mapas: mapHay(), reportes: repHay() };
    if (!PV.menuEl) {
      var sg = PV.menuEl = pvEl("div", "san-pv-menu"); sg.setAttribute("data-pv", "vista"); sg.setAttribute("aria-label", "Vistas del Centro de mando");
      PV_MENU.forEach(function (v) { var b = pvEl("button"); b.type = "button"; b.setAttribute("data-vista", v[0]); b.setAttribute("data-k", v[0]); b.setAttribute("aria-label", v[1]); b.innerHTML = '<svg viewBox="0 0 24 24">' + v[2] + "</svg>" + v[1]; sg.appendChild(b); });
      if (w.SAMenu) PV.menu = w.SAMenu.crear(sg, { eje: "x", vidrio: true, sel: 0 });   // primero el menú (su píldora), después lo que hace cada opción
      [].forEach.call(sg.querySelectorAll("button"), function (b) {
        var k = b.getAttribute("data-vista");
        b.addEventListener("click", function () { if (PV.vista === k) return; PV.vista = k; PV.esfera = null; PV.entrar = true; if (k === "pruebas") prHistFresca(); else if (k === "mapas") mapFresca(); else if (k === "reportes") repFresca(); else { try { localStorage.setItem("sa_pv_vista", k); } catch (e) {} } pendLista(); });
      });
    }
    var sig = "";
    [].forEach.call(PV.menuEl.querySelectorAll("button"), function (b) { var k = b.getAttribute("data-vista"); b.hidden = k in hay && !hay[k]; sig += b.hidden ? "0" : "1"; if (!PV.menu) { b.className = PV.vista === k ? "on" : ""; b.setAttribute("aria-selected", String(PV.vista === k)); } });
    PV.menuSig = sig;
    return PV.menuEl;
  }
  function pendTemas(l, D) {
    var un = notiUnida(), hay = { decidir: true, probar: !!(D.pruebas && cfg.pruebas), leer: un, curso: !!cfg.cola };
    if (un) notiMarcar();   // lo que ves aquí ya está visto (lo nuevo lleva su punto: AL.pvAntes, al abrir)
    var todos = pvJuntar(D, un ? notiTodas() : [], hay.curso ? pvCola() : []).filter(function (x) { return hay[x.tipo]; });
    todos.forEach(function (x) { var r = x.p && x.p.ruta; if (r && r.k) { PV.nom[r.k] = r.proyecto; PV.tono[r.k] = r.tono; } });   // nombre y color de cada proyecto (pvNombre, pvColor)
    if (PV.dec) { var it = todos.filter(function (x) { return x.tipo === "decidir" && x.id === PV.dec; })[0]; if (it) { pvDecidir(l, it, D); pvEntra(l); return; } PV.dec = null; }
    if (PV.vista === "pruebas" && !phHay()) PV.vista = pvVistaGuardada();
    if (PV.vista === "mapas" && !mapHay()) PV.vista = pvVistaGuardada();
    if (PV.vista === "reportes" && !repHay()) PV.vista = pvVistaGuardada();
    var top = pvEl("div", "san-pv-top"), sg = pvMenu();
    top.appendChild(sg); l.appendChild(top);
    if (PV.menu) { if (PV.menuMed !== PV.menuSig) { PV.menu.medir(); PV.menuMed = PV.menuSig; } PV.menu.elegir(PV.vista, { animar: false }); }   // medir solo si cambió qué opciones hay (medir asienta: cortaría el movimiento)
    if (PV.vista === "para") { pvParaTi(l, todos, D); pvEntra(l); pendNumeroPoner(); return; }
    if (PV.vista === "pruebas") { pvPruebas(l); pvEntra(l); return; }
    if (PV.vista === "mapas") { pvMapas(l); pvEntra(l); return; }
    if (PV.vista === "reportes") { pvReportes(l); pvEntra(l); return; }
    var c = pvCuenta(todos), cn = pvEl("div", "san-pv-cn"); cn.setAttribute("data-pv", "cuentas");
    PV_TIPOS.forEach(function (t) {
      if (!hay[t[0]]) return;
      var b = pvEl("button", "san-vidrio" + (PV.apag[t[0]] ? " off" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(!PV.apag[t[0]])); b.setAttribute("data-tipo", t[0]);
      b.appendChild(pvClave(t[1], t[2])); b.appendChild(pvEl("b", "", String(c[t[0]])));
      b.onclick = function () { tocado(b); PV.apag[t[0]] = !PV.apag[t[0]]; pendLista(); };
      cn.appendChild(b);
    });
    cn.style.gridTemplateColumns = "repeat(" + cn.children.length + ",minmax(0,1fr))"; l.appendChild(cn);
    var L = todos.filter(function (x) { return !PV.apag[x.tipo]; });
    if (!L.length) { l.appendChild(pvEl("div", "san-pend-v", todos.length ? "Prende una de las cuentas de arriba para ver lo suyo." : "Todo al día.")); }
    else if (PV.vista === "tareas") pvTareas(l, L, D); else pvTemasVista(l, L, D);
    pvYaRespondiste(l);   // la misma pieza leída que en Para ti
    pvEntra(l);
    pendNumeroPoner();
  }
  function pendNumeroPoner() { setTimeout(function () { var bd = E.pb && E.pb.querySelector(".san-badge"), n = pendNumero(); if (bd) bd.textContent = n ? (n > 9 ? "9+" : String(n)) : ""; avisoDatos(); }, 0); }
  /* ── Para ti · «Lo que necesito de ti» (Juan, 17-dic-2026: «al entrar al botón de Pendientes debería de ver todo
     actualizado lo que tú necesitas de mí… súper claro cuál es el CTA… solo las pruebas de ABC, no las de producto»;
     Decisión 075 (docs/decisiones/075-para-ti-lo-que-necesito-de-ti.md)). Una sola lista, armada en cada apertura con lo fresco del Hub (Decidir + pruebas de elegir), por
     Proyecto › Subproyecto (nunca esferas) y lo urgente primero. Cada tarjeta: el CTA en grande (x.p.cta, del Hub:
     pendCta_), qué es, el porqué en corto y el control para hacerlo ahí mismo (opciones con la recomendada marcada,
     responder escrito o dictado, abrir la prueba, ir al lugar exacto). Al responder se va con su hueco cerrándose.
     Revisión: .github/pendientes-para-ti.js (nada de pruebas de producto aquí, el CTA siempre visible). ── */
  /* Puro: lo que espera a Juan, en orden (urgente, luego decidir, luego pruebas de elegir; lo más nuevo primero). */
  function pvParaJuntar(todos) {
    var L = (todos || []).filter(function (x) { return x.tipo === "decidir" || (x.tipo === "probar" && x.p && x.p.tipo === "elegir" && x.p.estado === "por probar"); });
    var peso = function (x) { return x.urgente ? 0 : x.tipo === "decidir" ? 1 : 2; };
    return L.sort(function (a, b) { return (peso(a) - peso(b)) || (b.ts - a.ts); });
  }
  /* Puro: lo que se repite va en UNA tarjeta, en el lugar de su primera cosa (Juan, 17-dic-2026: Para ti con 66 tarjetas casi
     iguales no era «ordenado, claro y fácil»). El grupo lo arma el Hub (pendAgrupar_, p.grupo: promesas vencidas y encargos
     listos por subproyecto, y lo que tiene el mismo título); aquí solo se juntan. Si queda una sola, va suelta. Decisión 076 (docs/decisiones/076-para-ti-agrupado.md). */
  function pvParaGrupos(L) {
    var out = [], por = {};
    L.forEach(function (x) {
      var g = x.p && x.p.grupo; if (!g || !g.k) { out.push(x); return; }
      var e = por[g.k];
      if (!e) { e = por[g.k] = { tipo: "grupo", id: "g:" + g.k, k: x.k, proyecto: x.proyecto, ts: x.ts, urgente: false, miembros: [], p: { grupo: g, ruta: x.p.ruta } }; out.push(e); }
      e.miembros.push(x); if (x.urgente) e.urgente = true; if (x.ts > e.ts) e.ts = x.ts;
    });
    return out.map(function (e) { return e.tipo === "grupo" && e.miembros.length < 2 ? e.miembros[0] : e; });
  }
  /* Puro: el CTA de una cosa (el del Hub, o el mismo cálculo si llega de una copia vieja). */
  function pvCta(x) {
    if (x && x.tipo === "grupo") return x.p.grupo.cta || "Revísalas";
    var p = (x && x.p) || {}; if (p.cta) return p.cta;
    if (x && x.tipo === "probar") return "Mira la prueba y elige";
    var tj = p.tarjeta || {}, ops = tj.tipo === "pregunta" ? tj.opciones || [] : [];
    if (p.tipo_tarjeta === "desbloquear") return "Hazlo tú";
    if (p.tipo_tarjeta === "revisar") return "Revisa y aprueba";
    if ((p.unir || []).length) return "Di «une»";
    if (ops.length >= 2 || p.ui) return "Elige una";
    return p.responder ? "Responde" : p.resolver ? "Avísame cuando esté" : "Revísalo";
  }
  /* La opción recomendada: la que marca el Hub, la de «Te recomiendo: …» o la que lo dice en su texto. Puro. */
  function pvRecomendada(p) {
    p = p || {}; if (p.recomendada) return String(p.recomendada);
    var pr = String((p.contexto && p.contexto.propone) || "").replace(/^Te recomiendo:\s*/i, "");
    var ops = p.tarjeta && p.tarjeta.tipo === "pregunta" ? p.tarjeta.opciones || [] : [];
    var t = ops.map(function (o) { return typeof o === "string" ? o : o && o.titulo; }).filter(function (o) { return o && (o === pr || /recomend/i.test(o)); })[0];
    return t || "";
  }
  /* ── Ya respondiste (Juan, 17-dic-2026; Decisión 075): lo que Juan contestó hoy, del Hub (respondidas: tarjeta, prueba, voz o
     chat) más lo que acaba de contestar aquí (AL.respLocal, hasta que el Hub lo traiga). Lo más nuevo primero. ── */
  function pvRespondidas() {
    var hoy = new Date().toDateString(), por = {};
    ((AL.pendData && AL.pendData.respondidas) || []).concat(AL.respLocal || []).forEach(function (r) {
      if (!r || !r.id || new Date(r.ts || 0).toDateString() !== hoy) return; if (!por[r.id] || (por[r.id].ts || 0) <= (r.ts || 0)) por[r.id] = r; });
    return Object.keys(por).map(function (k) { return por[k]; }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }
  function pvRespondidaIds() { var s = {}; pvRespondidas().forEach(function (r) { s[r.id] = 1; }); return s; }
  /* Puro: lo que se ve en grande. «opcion» → «Elegiste …»; «hecho» → «Dijiste: …»; lo demás → «Respondiste: …». */
  function pvRespTexto(t, tipo) { t = String(t || "").trim(); return tipo === "opcion" ? "Elegiste " + t : tipo === "hecho" ? "Dijiste: " + t.replace(/\.$/, "") : "Respondiste: " + t; }
  function pvRespAnotar(p, t, tipo) {
    var r = { id: p.id, titulo: p.titulo, titulo_corto: p.titulo_corto, ruta: p.ruta, tipo: tipo === "opcion" ? "eleccion" : "respuesta", respuesta: pvRespTexto(t, tipo), ts: Date.now() };
    AL.respLocal = (AL.respLocal || []).filter(function (z) { return z.id !== r.id; }).concat([r]); return r;
  }
  /* LA pieza de una tarjeta leída: la marca de listo, cuándo, lo que eligió o respondió en grande y su título corto. Sin CTA ni
     botones, como un correo leído. La usan Para ti y las demás vistas del Centro de mando (pvYaRespondiste). */
  function pvLeida(r) {
    var c = pvEl("article", "san-pt san-pt-leida"); c.setAttribute("data-id", r.id); c.setAttribute("data-leida", "1"); c.setAttribute("aria-label", "Leída · " + (r.respuesta || ""));
    var mt = pvEl("div", "san-pt-mt"), ok = pvEl("span", "san-pt-ok"); ok.innerHTML = svg('<path d="M5 12.5l4.2 4.2L19 7"/>', 13); mt.appendChild(ok);
    var ru = r.ruta && r.ruta.texto ? r.ruta.texto : ""; mt.appendChild(pvEl("span", "", "Respondiste" + (r.ts ? " · " + pvHace(r.ts) : "") + (ru ? " · " + ru : ""))); c.appendChild(mt);
    c.appendChild(pvEl("h4", "san-pt-resp", r.respuesta || "Respondiste"));
    var corto = r.titulo_corto || r.titulo || ""; if (corto) { var tt = pvEl("p", "san-pt-t", corto); if (r.titulo && r.titulo !== corto) tt.title = r.titulo; c.appendChild(tt); }
    return c;
  }
  /* «Ya respondiste» al final de la lista: las de hoy, plegable (se recuerda en PV.yaCerrada). */
  function pvYaRespondiste(l) {
    var R = pvRespondidas(); if (!R.length) return;
    var sec = pvEl("section", "san-pt-ya" + (PV.yaCerrada ? " cerrada" : "")); sec.setAttribute("data-pv", "ya");
    var h = pvEl("button", "san-pt-gh"); h.type = "button"; h.setAttribute("aria-expanded", String(!PV.yaCerrada));
    h.appendChild(pvEl("i")); h.lastChild.style.background = "#9DB8A3"; h.appendChild(d.createTextNode("Ya respondiste · " + R.length));
    var ch = d.createElement("span"); ch.innerHTML = svg('<path d="M6 9l6 6 6-6"/>', 16); h.appendChild(ch.firstChild);
    h.onclick = function () { tocado(h); PV.yaCerrada = !PV.yaCerrada; sec.classList.toggle("cerrada", PV.yaCerrada); h.setAttribute("aria-expanded", String(!PV.yaCerrada)); };
    sec.appendChild(h); R.forEach(function (r) { sec.appendChild(pvLeida(r)); }); l.appendChild(sec);
  }
  function pvParaTi(l, todos, D) {
    var ya = pvRespondidaIds(); todos = todos.filter(function (x) { return !ya[x.id]; });
    var L = pvParaGrupos(pvParaJuntar(todos)), urg = L.filter(function (x) { return x.urgente; }).length;
    var cab = pvEl("div", "san-pt-cab"); cab.setAttribute("data-pv", "para");
    cab.appendChild(pvEl("h2", "", "Lo que necesito de ti"));
    cab.appendChild(pvEl("p", "", L.length ? (L.length === 1 ? "Una cosa" : L.length + " cosas") + (urg ? " · " + urg + (urg === 1 ? " urgente" : " urgentes") : "") + " · al día " + pvHace(Date.now()) : "Al día " + pvHace(Date.now())));
    l.appendChild(cab);
    if (!L.length) { var v = pvEl("div", "san-pt-vacio san-vidrio"); v.appendChild(pvEl("b", "", "Nada te espera.")); v.appendChild(pvEl("span", "", "Alma sigue trabajando.")); l.appendChild(v); pvYaRespondiste(l); return; }
    /* por Proyecto › Subproyecto, en el orden de su primera cosa (que ya viene por urgencia) */
    var grupos = [], porG = {};
    L.forEach(function (x) { var g = pvNombre(D, x.k) + (pvSub(x, x.p) ? " › " + pvSub(x, x.p) : ""); if (!porG[g]) { porG[g] = []; grupos.push(g); } porG[g].push(x); });
    grupos.forEach(function (g) {
      var sec = pvEl("section", "san-pt-g"); sec.setAttribute("aria-label", g);
      var h = pvEl("h3", "san-pt-gh"); h.appendChild(pvEl("i")); h.lastChild.style.background = pvColor(porG[g][0].k); h.appendChild(d.createTextNode(g)); sec.appendChild(h);
      porG[g].forEach(function (x) { sec.appendChild(x.tipo === "grupo" ? pvParaGrupo(x, D) : pvParaTarjeta(x, D)); });
      l.appendChild(sec);
    });
    pvYaRespondiste(l);
  }
  /* Una tarjeta para lo que se repite: el CTA, «N promesas vencidas» o «N encargos listos», la lista adentro y una acción.
     Los encargos: «Ya los revisé» los cierra todos. Las promesas: «Ver una por una» abre cada una con sus opciones (lo que se
     le manda a un huésped pide tu sí para ese texto exacto). Lo abierto se recuerda (PV.gAbierto) al responder una. */
  function pvParaGrupo(x, D) {
    var g = x.p.grupo, M = x.miembros, n = M.length, ab = !!PV.gAbierto[g.k], nom = pvQuien(M[0].p) === "claudio" ? "Claudio" : "Alma";
    var c = pvEl("article", "san-pt san-pt-gr san-vidrio" + (x.urgente ? " urgente" : "")); c.setAttribute("data-id", x.id); c.setAttribute("data-tipo", "grupo"); c.style.setProperty("--c", pvColor(x.k));
    var mt = pvEl("div", "san-pt-mt"); mt.appendChild(pvEl("span", "", "Lo pide " + nom + " · " + n + " juntas" + (x.ts ? " · " + pvHace(x.ts) : ""))); if (x.urgente) mt.appendChild(pvEl("span", "san-pt-u", "Urgente")); c.appendChild(mt);
    c.appendChild(pvEl("h4", "san-pt-cta", pvCta(x)));
    c.appendChild(pvEl("p", "san-pt-t", String(g.titulo || "").replace(/^\d+/, String(n))));
    var ul = pvEl("ul", "san-pt-li");
    M.forEach(function (m) { var t = String(m.p.titulo || "").replace(/^Ticket (T-\w+) listo\s*·?\s*/, "$1 · "), r = String(m.p.resumen || ""); var li = pvEl("li"); li.appendChild(pvEl("b", "", t)); if (r) li.appendChild(pvEl("span", "", r)); ul.appendChild(li); });
    if (!ab) c.appendChild(ul);
    var acc = pvEl("div", "san-pt-acc"); acc.setAttribute("data-pv", "cta");
    if (g.todas && cfg.pendientes.resolver) {
      var tb = pvEl("button", "san-pt-1", g.todas); tb.type = "button";
      tb.onclick = function () {
        tocado(tb); var ids = {}; M.forEach(function (m) { ids[m.id] = 1; try { cfg.pendientes.resolver(m.id); } catch (e) {} });
        var lr = pvLeida(pvRespAnotar({ id: x.id, titulo: String(g.titulo || "").replace(/^\d+/, String(n)), titulo_corto: String(g.titulo || "").replace(/^\d+/, String(n)), ruta: x.p.ruta }, g.todas, "hecho"));
        c.className = lr.className + " san-pt-leyendo"; while (c.firstChild) c.removeChild(c.firstChild); while (lr.firstChild) c.appendChild(lr.firstChild);
        pendNumeroPoner(); setTimeout(function () { cerrarHueco(c, function () {
          if (AL.pendData && AL.pendData.atencion) AL.pendData.atencion = AL.pendData.atencion.filter(function (z) { return !ids[z.id]; });
          AL.pend = (AL.pend || []).filter(function (z) { return !ids[z.id]; }); pendPintar(); pendLista(); }); }, 1500);
      };
      acc.appendChild(tb);
    }
    var vb = pvEl("button", g.todas ? "san-pt-2" : "san-pt-1", ab ? "Cerrar la lista" : "Ver una por una (" + n + ")"); vb.type = "button";
    vb.onclick = function () { tocado(vb); PV.gAbierto[g.k] = !ab; pendLista(); };
    acc.appendChild(vb); c.appendChild(acc);
    if (ab) { var sub = pvEl("div", "san-pt-sub"); M.forEach(function (m) { var mc = pvParaTarjeta(m, D); mc.classList.remove("san-vidrio"); sub.appendChild(mc); }); c.appendChild(sub); }
    return c;
  }
  function pvParaTarjeta(x, D) {
    var p = x.p || {}, q = pvQuien(p), nom = q === "claudio" ? "Claudio" : "Alma", cx = x.tipo === "decidir" ? pvContexto(p) : {};
    var c = pvEl("article", "san-pt san-vidrio" + (x.urgente ? " urgente" : "")); c.setAttribute("data-id", x.id); c.setAttribute("data-tipo", x.tipo); c.style.setProperty("--c", pvColor(x.k));
    /* Al responder (Juan, 17-dic-2026): la tarjeta no se va de golpe. Muestra en grande lo que eligió, pasa a leída (la misma
       pieza pvLeida) y luego baja a «Ya respondiste»; arriba queda solo lo que sigue esperando. */
    var saca = function () { cerrarHueco(c, function () {
      if (AL.pendData) { if (AL.pendData.atencion) AL.pendData.atencion = AL.pendData.atencion.filter(function (z) { return z.id !== p.id; }); if (AL.pendData.pruebas && AL.pendData.pruebas.lista) { AL.pendData.pruebas.lista = AL.pendData.pruebas.lista.filter(function (z) { return z.id !== p.id; }); AL.pendData.pruebas.total = AL.pendData.pruebas.lista.length; } }
      AL.pend = (AL.pend || []).filter(function (z) { return z.id !== p.id; }); pendPintar(); pendLista(); }); };
    var quita = function (t, tipo) {
      if (t == null) { saca(); return; }
      var lr = pvLeida(pvRespAnotar(p, t, tipo)); c.className = lr.className + " san-pt-leyendo"; c.setAttribute("data-leida", "1"); c.style.removeProperty("--c");
      while (c.firstChild) c.removeChild(c.firstChild); while (lr.firstChild) c.appendChild(lr.firstChild);
      pendNumeroPoner(); setTimeout(saca, 1500);
    };
    quita.ya = true;   // pendOpciones / pendResponder: sin su propio «✓ Respondido», la tarjeta misma lo muestra
    var mt = pvEl("div", "san-pt-mt"); mt.appendChild(pvEl("span", "", (x.tipo === "probar" ? "Prueba A · B · C" : "Lo pide " + nom) + (x.ts ? " · " + pvHace(x.ts) : ""))); if (x.urgente) mt.appendChild(pvEl("span", "san-pt-u", "Urgente")); c.appendChild(mt);
    c.appendChild(pvEl("h4", "san-pt-cta", pvCta(x)));
    /* El título: 4 palabras o menos en una línea (Juan, 17-dic-2026), el titulo_corto que arma el Hub con la única regla
       (tituloEnCuatro_, pruebaguiada.js). Aquí no se recorta: la línea no se parte ni desborda y nunca lleva «…». El largo
       pasa al porqué, para que nada se pierda. */
    var corto = p.titulo == null ? null : (p.titulo_corto || p.titulo), largo = p.titulo && p.titulo !== corto && p.titulo.split("›").pop().trim() !== corto ? p.titulo : "";
    var tt = textoORaya(pvEl("p", "san-pt-t"), corto, "70%"); if (largo) tt.title = largo; c.appendChild(tt);
    var porque = x.tipo === "probar" ? (p.necesita || "Ábrela, mira las opciones y toca la que te guste. Tu elección le llega a la sesión.") : (cx.necesito && cx.necesito !== p.titulo ? cx.necesito : cx.pasaba) || p.resumen || "";
    if (largo) porque = largo + (porque && porque !== largo && porque.indexOf(largo) < 0 ? " · " + porque : "");
    if (porque) c.appendChild(pvEl("p", "san-pt-p", porque));
    var acc = pvEl("div", "san-pt-acc"); acc.setAttribute("data-pv", "cta");
    if (x.tipo === "probar") {
      var ab = pvEl("button", "san-pt-1"); ab.type = "button"; ab.innerHTML = svg('<path d="M7 5l11 7-11 7z"/>', 18); ab.appendChild(pvEl("span", "", "Abrir la prueba"));
      ab.onclick = function () { tocado(ab); revMarcar([p.id], c); pruebaAbrir(p); };
      acc.appendChild(ab); c.appendChild(acc); return c;
    }
    var ops = p.tarjeta && p.tarjeta.tipo === "pregunta" ? (p.tarjeta.opciones || []) : [];
    var lu = p.ui && w.SAUi ? w.SAUi.leer(p.ui) : null; if (lu && lu.opciones.length >= 2) ops = lu.opciones;
    if (p.ui && !w.SAUi) conUi(function (ok) { if (ok) pendPintar(); });
    var ir = (p.acciones || []).filter(function (a) { return a && a.url && !/proyectos\.html/.test(a.url); })[0];
    if (ir) { var ib = pvEl("button", "san-pt-1"); ib.type = "button"; ib.innerHTML = svg('<path d="M7 17L17 7M9 7h8v8"/>', 17); ib.appendChild(pvEl("span", "", ir.texto || "Abrir")); ib.onclick = function () { tocado(ib); if (ir.chat) { chatEn({ esfera: ir.chat.esfera, conv: ir.chat.conv, url: ir.url }); return; } w.open(ir.url, "_blank", "noopener"); }; acc.appendChild(ib); }
    if (!p.copia) pendBotonesUnir(p, acc, acc);
    if (ops.length >= 2 && p.responder && cfg.pendientes.responder) {
      var oe = pendOpciones(p, ops.slice(0, 5), quita, lu), rec = pvRecomendada(p);
      if (rec) Array.prototype.forEach.call(oe.querySelectorAll(".san-op"), function (b) { if ((b.querySelector(".tx") || {}).textContent === rec) { b.classList.add("rec"); b.appendChild(pvEl("span", "san-pt-rec", "Recomendada")); } });
      acc.appendChild(oe);
    }
    if (p.responder && cfg.pendientes.responder) {
      var rp = pendResponder(p, quita), rb = pvEl("button", ops.length >= 2 ? "san-pt-2" : "san-pt-1"); rb.type = "button";
      rb.innerHTML = svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', 17); rb.appendChild(pvEl("span", "", ops.length >= 2 ? "Otra respuesta" : "Responder"));
      rb.onclick = function () { tocado(rb); rp.hidden = !rp.hidden; rb.hidden = !rp.hidden; if (!rp.hidden) { try { rp.querySelector("textarea").focus(); } catch (e) {} } };
      acc.appendChild(rb); acc.appendChild(rp);
    }
    if (p.resolver && cfg.pendientes.resolver) { var rx = pvEl("button", "san-pt-2", p.resolver_texto || "Ya está"); rx.type = "button"; rx.onclick = function () { tocado(rx); quita(p.resolver_texto || "Ya está", "hecho"); try { cfg.pendientes.resolver(p.id); } catch (e) {} }; acc.appendChild(rx); }
    if (acc.childNodes.length) c.appendChild(acc);
    var mas = pvEl("button", "san-pt-mas", "Todo el contexto ›"); mas.type = "button"; mas.onclick = function () { tocado(mas); revMarcar([x.id], c); PV.dec = x.id; PV.entrar = true; pendLista(); pvArriba(); };
    c.appendChild(mas);
    return c;
  }
  function pvBadges(items, el) { var cc = pvCuenta(items), bd = pvEl("span", "san-pv-bd"); PV_TIPOS.forEach(function (t) { if (!cc[t[0]]) return; var s = pvEl("s", "", String(cc[t[0]])); s.style.background = t[2]; s.setAttribute("aria-label", cc[t[0]] + " " + t[4]); bd.appendChild(s); }); el.appendChild(bd); }
  /* La clave de una tarjeta, como .tvb-k del tablero: el punto de su color y la palabra en mayúsculas chicas */
  function pvClave(txt, color) { var k = pvEl("span", "san-pv-k"), i = pvEl("i"); if (color) i.style.background = color; k.appendChild(i); k.appendChild(d.createTextNode(txt)); return k; }
  function pvCabeza(c, txt, color, n) { var kf = pvEl("div", "san-pv-kf"); kf.appendChild(pvClave(txt, color)); if (n != null) kf.appendChild(pvEl("span", "n", String(n))); c.appendChild(kf); }
  function pvChips(c, items) { var cc = pvCuenta(items), ch = pvEl("div", "san-pv-chips"); PV_TIPOS.forEach(function (t) { if (!cc[t[0]]) return; var s = pvEl("s", "", cc[t[0]] + " " + t[4]); s.setAttribute("data-t", t[0]); ch.appendChild(s); }); c.appendChild(ch); }
  /* La entrada del bento vivo, de a una tarjeta; solo al abrir Pendientes o al cambiar de vista (no al refrescar) */
  function pvEntra(l) {
    if (!PV.entrar) return; PV.entrar = false; var i = 0;
    Array.prototype.forEach.call(l.children, function (x) {
      if (x.classList.contains("san-pv-top")) return;   // el menú no entra otra vez: su píldora ya se está moviendo (SAMenu)
      var hijos = x.classList.contains("san-pv-g") ? x.children : [x];
      Array.prototype.forEach.call(hijos, function (y) { y.classList.add("san-pv-in"); y.style.setProperty("--i", Math.min(i++, 10)); });
    });
  }
  /* Todo por temas: el bento de proyectos. Un proyecto con varios subproyectos o algo urgente va ancha (data-col 2); las demás,
     de a dos por fila en el teléfono (como .tvb-g.dos). Si queda una sola chica, va ancha para no dejar un hueco. */
  function pvTemasVista(l, L, D) {
    (D.proyectos || []).forEach(function (z) { PV.tono[z.k] = z.tono; PV.nom[z.k] = z.n; });
    var orden = (D.proyectos || []).map(function (z) { return z.k; }), G = pvGrupos(L, orden);
    if (PV.esfera) { var g = G.filter(function (x) { return x.k === PV.esfera; })[0]; if (g) { pvEsfera(l, g, D); return; } PV.esfera = null; }
    var grid = pvEl("div", "san-pv-g"); grid.setAttribute("data-pv", "temas");
    var chicas = G.filter(function (g) { return !pvAncha(g); });
    G.forEach(function (g) {
      var ancha = pvAncha(g) || (chicas.length % 2 === 1 && g === chicas[chicas.length - 1]);
      var c = pvEl("button", "san-pv-card san-vidrio"); c.type = "button"; c.style.setProperty("--c", pvColor(g.k)); c.setAttribute("data-proyecto", g.k); c.setAttribute("data-col", ancha ? "2" : "1");
      pvCabeza(c, g.proyectos.length === 1 ? "1 subproyecto" : g.proyectos.length + " subproyectos", pvColor(g.k), g.items.length);
      c.appendChild(pvEl("h3", "", pvNombre(D, g.k)));
      if (g.urgente) { var u = pvEl("div", "san-pv-urg"); u.appendChild(pvEl("span", "pill", "Urgente")); u.appendChild(textoORaya(pvEl("span"), g.urgente.titulo, "60%")); c.appendChild(u); }
      g.proyectos.slice(0, ancha ? 3 : 1).forEach(function (p) {
        var r = pvEl("div", "san-pv-pr"), dv = pvEl("div"), nec = p.items.filter(function (x) { return x.tipo === "decidir"; })[0] || p.items[0];
        dv.appendChild(pvEl("b", "", p.nombre)); dv.appendChild(textoORaya(pvEl("em"), nec.titulo, "70%")); r.appendChild(dv); if (ancha) pvBadges(p.items, r); c.appendChild(r);
      });
      var resto = g.proyectos.length - (ancha ? 3 : 1); if (resto > 0) c.appendChild(pvEl("div", "san-pv-mas", "y " + resto + " más…"));
      pvChips(c, g.items);
      c.onclick = function () { tocado(c); PV.esfera = g.k; PV.entrar = true; pendLista(); pvArriba(); };
      grid.appendChild(c);
    });
    l.appendChild(grid);
  }
  function pvAncha(g) { return g.proyectos.length > 1 || !!g.urgente; }
  function pvArriba() { var lz = E.ov && E.ov.querySelector(".san-pend:not(.san-noti) .san-pend-l"); if (lz) lz.scrollTop = 0; }
  function pvEsfera(l, g, D) {
    var mg = pvEl("div", "san-pv-mig"), vb = pvEl("button", "", "‹ Todo"); vb.type = "button"; vb.onclick = function () { PV.esfera = null; PV.entrar = true; pendLista(); };
    mg.appendChild(vb); mg.appendChild(pvEl("span", "", "› " + pvNombre(D, g.k))); l.appendChild(mg);
    var grid = pvEl("div", "san-pv-g"); grid.setAttribute("data-pv", "esfera");
    g.proyectos.forEach(function (p) {
      var c = pvEl("div", "san-pv-card san-vidrio"); c.style.setProperty("--c", pvColor(g.k)); c.setAttribute("data-col", "2"); c.setAttribute("data-sub", p.nombre);
      pvCabeza(c, pvNombre(D, g.k), pvColor(g.k), p.items.length);
      c.appendChild(pvEl("h3", "", p.nombre));
      pvFilas(c, p.items, D);
      grid.appendChild(c);
    });
    l.appendChild(grid);
  }
  function pvTareas(l, L, D) {
    var grid = pvEl("div", "san-pv-g"); grid.setAttribute("data-pv", "tareas");
    PV_TIPOS.forEach(function (t) {
      var E2 = L.filter(function (x) { return x.tipo === t[0]; }); if (!E2.length) return;
      var c = pvEl("div", "san-pv-card san-vidrio san-pv-sec"); c.setAttribute("data-col", "2"); c.setAttribute("data-tipo", t[0]);
      pvCabeza(c, t[1], t[2], E2.length);
      pvFilas(c, E2, D);
      grid.appendChild(c);
    });
    l.appendChild(grid);
  }
  /* ── Revisado (Juan, 4-dic-2026: «una vez que ya se revisaron, así como pasa en Gmail con el correo, tienen que cambiar de
     color»). Lo que abres (una prueba, algo por decidir, un aviso, un pedido en curso) queda revisado: su fila baja de tono
     (graphite, sin negrita, sin punto); lo no revisado se ve con fuerza (ink en negrita y el punto peach). Vive en el Hub
     por administrador y por id (cfg.revisado: cargar() → { mapa, desde } · marcar(ids); apps-script/pruebahistorial.js),
     igual en el iPhone, el iPad y la web; aquí, una copia rápida en el teléfono (sa_revisado). Una prueba que cambió después
     de abrirla vuelve a verse nueva (su ts). Lo para leer de antes de que existiera el revisado (desde) cuenta como visto. */
  var REV = { mapa: {}, desde: 0, cola: [], t: 0 };
  try { var rv0 = JSON.parse(localStorage.getItem("sa_revisado") || "null"); if (rv0 && rv0.mapa) { REV.mapa = rv0.mapa; REV.desde = +rv0.desde || 0; } } catch (e) {}
  /* Puro (lo prueba la revisión): ¿se abrió después de su último cambio? Sin ts, con haberlo abierto basta. */
  function revEs(mapa, id, ts) { var t = mapa && mapa[id]; return !!t && (!ts || t >= ts - 1000); }
  function revDe(x) {
    if (!x) return false;
    if (x.tipo === "probar") return revEs(REV.mapa, x.id, x.p && x.p.desde);
    if (x.tipo === "leer" && !(cfg.revisado && cfg.revisado.cargar)) return revEs(REV.mapa, x.id, 0) || !(x.ts > (AL.pvAntes || 0));   // sin el Hub: lo de antes de abrir, visto
    return revEs(REV.mapa, x.id, 0) || (x.tipo === "leer" && !!x.ts && !!REV.desde && x.ts <= REV.desde);
  }
  function revGuardar() {
    try { var ks = Object.keys(REV.mapa).sort(function (a, b) { return REV.mapa[b] - REV.mapa[a]; }).slice(0, 1000), m = {}; ks.forEach(function (k) { m[k] = REV.mapa[k]; }); REV.mapa = m;
      localStorage.setItem("sa_revisado", JSON.stringify({ mapa: m, desde: REV.desde })); } catch (e) {}
  }
  /* Marca al instante (la fila baja de tono ya) y se lo dice al Hub juntando los toques de medio segundo. */
  function revMarcar(ids, el) {
    var ahora = Date.now(); (ids || []).forEach(function (id) { if (!id) return; REV.mapa[String(id)] = ahora; if (REV.cola.indexOf(String(id)) < 0) REV.cola.push(String(id)); });
    if (el && el.classList) { el.classList.remove("nuevo"); el.classList.add("rev"); }
    revGuardar();
    if (!cfg.revisado || !cfg.revisado.marcar) return;
    clearTimeout(REV.t);
    REV.t = setTimeout(function () {
      var l = REV.cola.splice(0, 60); if (!l.length) return;
      Promise.resolve(cfg.revisado.marcar(l)).then(function (r) { if (!(r && r.ok)) REV.cola = l.concat(REV.cola); }, function () { REV.cola = l.concat(REV.cola); });
    }, 500);
  }
  function revCargar() {
    if (!cfg.revisado || !cfg.revisado.cargar) return;
    Promise.resolve(cfg.revisado.cargar()).then(function (r) {
      if (!(r && r.ok)) return;
      var cambio = false;
      Object.keys(r.mapa || {}).forEach(function (k) { var t = +r.mapa[k] || 0; if (t > (REV.mapa[k] || 0)) { REV.mapa[k] = t; cambio = true; } });
      if (r.desde && +r.desde !== REV.desde) { REV.desde = +r.desde; cambio = true; }
      revGuardar();
      if (REV.cola.length) revMarcar([]);   // lo que no llegó la otra vez
      if (cambio && E.ov && E.ov.classList.contains("pend") && !pendOcupado()) pendLista();
    }, function () {});
  }
  /* ── Plataforma de pruebas (Juan, 4-dic-2026: «Plataforma de prototipos A. En Alma debe abrirse en la sección de pruebas…
     Siempre tenemos que tener hasta arriba las más recientes… que solo tuviéramos visibles las 5 más recientes y después todas
     las demás… por tipo»). La vista Pruebas del Centro de mando (Temas · Tareas · Pruebas). Desde el 16-dic-2026 (Juan: «los que ya
     se eligieron deberían de pasar a otra sección. Ahí deberían de verse primero los que no se han revisado»): arriba «Sin
     revisar», luego «Abiertas, sin elegir» y «Ya elegiste» (plegadas), luego lo ya hecho (Solo validar) y el Archivo. Nada se
     borra al terminarse (el Historial de pruebas, apps-script/pruebahistorial.js). Carga perezosa: la lista trae solo título,
     tipo, proyecto, fecha, estado y revisado; la página se pide al abrirla. «Por probar» abre la prueba guiada
     (cfg.pruebas.abrir); lo demás se abre para ver, elegir y anotar (cfg.pruebas.ver, js/sa-prueba.js). Enlace directo:
     alma/inicio.html?prueba=<id> (SANav.prueba). cfg.pruebas.historial() → { tipos, lista (con revisado, abierta, eligio), secciones, cuantos }. */
  /* Dos clases (Juan, 7-dic-2026): lo ya hecho en la app, para usarlo y decir si funciona, y los prototipos, para decidir */
  var PH_CLASES = [{ k: "proto", n: "Prototipos", sub: "Para decidir antes de construir" }, { k: "app", n: "Solo validar", sub: "Ya está en la app: úsalo y dime si funciona" }];
  /* La etiqueta de cada clase es un ícono con su color, sin nombre (Juan, 7-dic-2026: «no le pondría el nombre a la etiqueta.
     En su lugar… algún icono y algún color distinto para diferenciarlas… que se sepa que uno es prototipo y el otro es prueba
     de resultados»). El nombre queda para VoiceOver (aria-label) y al dejar el dedo encima (title). */
  var PH_ICONO = {
    app: { c: "#2F6B47", f: "rgba(47,107,71,.13)", n: "Prueba de resultados: ya está en la app", d: '<circle cx="12" cy="12" r="8.5"/><path d="M8.4 12.3l2.5 2.5 4.8-5"/>' },
    proto: { c: "#7E5FA6", f: "rgba(126,95,166,.13)", n: "Prototipo: para decidir antes de construir", d: '<path d="M4.5 19.5l3.8-.9L18.6 8.3a2 2 0 0 0-2.9-2.9L5.4 15.7z"/><path d="M14.2 6.9l2.9 2.9"/>' }
  };
  function phIcono(cl) {
    var k = PH_ICONO[cl] || PH_ICONO.proto, i = pvEl("i", "san-prh-ic");
    i.style.setProperty("--k", k.c); i.style.setProperty("--kf", k.f); i.setAttribute("role", "img"); i.setAttribute("aria-label", k.n); i.title = k.n; i.innerHTML = svg(k.d, 17);
    return i;
  }
  function phClase(g, tipos) { var t = (tipos || []).filter(function (z) { return z.k === g.k; })[0]; return (t && t.clase) || (g.k === "app" || g.k === "funciona" ? "app" : "proto"); }
  function phHay() { return !!(cfg && cfg.pruebas && cfg.pruebas.historial && cfg.pruebas.ver); }
  /* Puro (lo prueba la revisión). Juan, 16-dic-2026: «debería verse claramente los que tienen una elección. Y los que ya se
     eligieron deberían de pasar a otra sección. Ahí deberían de verse primero los que no se han revisado». Tres secciones de
     prototipos y, aparte, lo ya hecho por tipo (Juan, 8-dic-2026: abajo, plegado):
       sinRevisar: los prototipos que no abriste ni contestaste desde su último guion; Elegir diseño antes que Ver en
                   pantalla, el más nuevo arriba (una prueba que cambió después de elegir vuelve aquí, como nueva);
       abiertas:   los que abriste pero no contestaste;
       elegidas:   Ya elegiste: lo que contestaste desde el último guion (x.eligio: «B», «tu versión», «nota»); de lo ya
                   hecho, solo si elegiste;
       grupos:     lo ya hecho que queda, por tipo, lo no revisado primero.
     La misma regla que phSeccion_ (apps-script/pruebahistorial.js). x.abierta la pone el Hub; sin ella, revisado. */
  function phOrdenar(lista, tipos) {
    var cl = function (k) { var t = (tipos || []).filter(function (z) { return z.k === k; })[0]; return (t && t.clase) || (k === "app" || k === "funciona" ? "app" : "proto"); };   // como phClase (esta es pura)
    var ab = function (x) { return "abierta" in x ? !!x.abierta : !!x.revisado; };
    var sec = function (x) { var p = cl(x.tipo) === "proto"; if (x.eligio && (p || x.eligio !== "nota")) return "elegidas"; if (!p) return ""; return ab(x) ? "abiertas" : "sin"; };
    var nuevo = function (a, b) { return ((b.ts || 0) - (a.ts || 0)) || String(a.id).localeCompare(String(b.id)); };
    var S = { sin: [], abiertas: [], elegidas: [] }, resto = [], orden = (tipos || []).map(function (t) { return t.k; });
    (lista || []).slice().sort(nuevo).forEach(function (x) { var k = sec(x); if (k) S[k].push(x); else resto.push(x); });
    S.sin.sort(function (a, b) { return ((a.tipo === "elegir" ? 0 : 1) - (b.tipo === "elegir" ? 0 : 1)) || nuevo(a, b); });
    resto.sort(function (a, b) { return ((a.revisado ? 1 : 0) - (b.revisado ? 1 : 0)) || nuevo(a, b); });
    resto.forEach(function (x) { if (orden.indexOf(x.tipo) < 0) orden.push(x.tipo); });
    return { sinRevisar: S.sin, abiertas: S.abiertas, elegidas: S.elegidas, grupos: orden.map(function (k) {
      var t = (tipos || []).filter(function (z) { return z.k === k; })[0];
      return { k: k, n: t ? t.n : k, clase: cl(k), items: resto.filter(function (x) { return x.tipo === k; }) };
    }).filter(function (g) { return g.items.length; }) };
  }
  function phRev(x) { return !!x.revisado || revEs(REV.mapa, x.id, x.ts); }
  /* Rápido (Juan, 7-dic-2026: «debería ya estar de hecho precargado. O por lo menos una buena parte precargada, tal vez los
     últimos 10 de cada cosa. Y ya después el resto»): 1) la copia de la última vez (cfg.pruebas.foto, SACopia.pruebas: sin
     textos libres, con rayas y «actualizando…») se pinta al instante; 2) Pruebas y Mapas se piden por detrás al quedar libre
     el inicio y al abrir Pendientes (pvPrecargar), así al tocar la pestaña ya están; 3) la primera llamada trae solo lo de
     arriba ({ primeros: 10 }: las Recientes y las 10 más nuevas de cada tipo, con cuántas hay) y el resto llega al abrir un
     grupo que tiene más (phTodo). La más nueva gana: una respuesta vieja que llega tarde no pisa a la nueva. */
  var PH_PRIMEROS = 10;
  function prHistCargar(forzar, todo) {
    if (!phHay() || (PV.phCargando && !forzar)) return;
    var H0 = AL.prHist, quiere = !!todo || !!(H0 && H0.ok && !H0.copia && !H0.parcial), n = PV.phN = (PV.phN || 0) + 1;   // si ya tenías todo, sigue todo
    PV.phCargando = true; PV.phTodo = quiere;
    var fin = function (r) {
      if (n !== PV.phN) return;   // llegó tarde: ya hay una más nueva en camino
      PV.phCargando = false; PV.phTodo = false; AL.prHistT = Date.now();
      if (r && r.ok) { AL.prHist = r; AL.prHistFoto = 0; }
      else if (!(AL.prHist && AL.prHist.ok && !AL.prHist.copia)) { AL.prHist = { ok: false, error: (r && r.error) || "" }; AL.prHistFoto = 0; }
      if (E.ov && E.ov.classList.contains("pend") && PV.vista === "pruebas" && !pendOcupado()) pendLista();
      cmbAlDia(); phIrA();
    };
    Promise.resolve(cfg.pruebas.historial(quiere ? {} : { primeros: PH_PRIMEROS })).then(fin, function () { fin(null); });
  }
  /* Al tocar la pestaña: lo que ya está se pinta y, si tiene más de 20 s (o es la copia), se pide por detrás. */
  function prHistFresca() { var H = AL.prHist; if (!H || H.copia || !H.ok || !AL.prHistT || Date.now() - AL.prHistT > 20000) prHistCargar(); }
  /* El resto de la lista (al abrir un grupo que tiene más); solo, como mucho una vez cada 15 s si falló. */
  function phTodo(auto) { if (PV.phTodo || (auto && PV.phTodoT && Date.now() - PV.phTodoT < 15000)) return; PV.phTodoT = Date.now(); prHistCargar(true, true); }
  /* La copia del teléfono, la primera vez que hace falta y si todavía no llegó nada fresco. */
  function phFoto() {
    var f = cfg.pruebas && cfg.pruebas.foto; if (AL.prHist || AL.prHistFotoUsada || !f || !f.datos) return;
    AL.prHistFotoUsada = true; AL.prHist = f.datos; AL.prHistFoto = f.t || 1;
  }
  /* Pruebas y Mapas por detrás, cuando la página está libre (sin competir con la apertura del inicio) y solo si faltan. */
  function pvPrecargar(espera) {
    var hazlo = function () {
      if (d.hidden) return;
      if (phHay() && (!AL.prHist || AL.prHist.copia || !AL.prHist.ok)) prHistCargar();
      if (mapHay() && (!AL.mapas || AL.mapas.copia || !AL.mapas.ok)) mapCargar();
      if (repHay() && (!AL.reportes || !AL.reportes.ok)) repCargar();
    };
    setTimeout(function () { if (w.requestIdleCallback) w.requestIdleCallback(hazlo, { timeout: 2500 }); else hazlo(); }, espera || 0);
  }
  function pvPruebas(l) {
    phFoto();
    var H = AL.prHist;
    if (!H) { esqueleto(l, true); prHistCargar(); return; }
    if (!H.ok) { var v = pvEl("div", "san-pend-v", "No pude traer tus pruebas."); var ot = pvEl("button", "san-prh-otra", "Intentar otra vez"); ot.type = "button"; ot.onclick = function () { AL.prHist = null; prHistCargar(true); pendLista(); }; v.appendChild(ot); l.appendChild(v); return; }
    if (H.copia) { fotoAviso(l, AL.prHistFoto); prHistCargar(); }
    /* Lo que abriste aquí mismo (la copia rápida de Revisado) cuenta como abierto desde su último guion */
    (H.lista || []).forEach(function (x) { if (!x.copia && !x.abierta && revEs(REV.mapa, x.id, x.desde || x.ts)) x.abierta = true; });
    var O = phOrdenar(H.lista, H.tipos);
    if (!O.sinRevisar.length && !O.abiertas.length && !O.elegidas.length && !O.grupos.length) { l.appendChild(pvEl("div", "san-pend-v", "Todavía no hay pruebas.")); return; }
    var grid = pvEl("div", "san-pv-g"); grid.setAttribute("data-pv", "pruebas");
    PV.phAb = PV.phAb || {};
    var mas = function (dt) { var m = pvEl("div", "san-prh-f san-prh-mas"); m.setAttribute("aria-hidden", "true"); m.appendChild(textoORaya(pvEl("div"), null, "55%")); dt.appendChild(m); };
    /* Cuántas tiene una sección (con la lista parcial vienen en secciones) y si faltan por traer. */
    var enSec = function (k, items) { var cu = H.parcial && H.secciones && H.secciones[k], total = cu ? Math.max(Number(cu.n) || 0, items.length) : items.length; return { total: total, faltan: total > items.length }; };
    /* 1 · Sin revisar: arriba, abierto siempre; lo de elegir antes que lo de ver. */
    var qs = enSec("sin", O.sinRevisar), c = pvEl("div", "san-pv-card san-vidrio san-prh san-prh-sin"); c.setAttribute("data-col", "2"); c.setAttribute("data-ph", "sin");
    pvCabeza(c, "Sin revisar", "#E9826A", qs.total);
    O.sinRevisar.forEach(function (x) { c.appendChild(phFila(x)); });
    if (!O.sinRevisar.length) c.appendChild(pvEl("p", "san-prh-nota", "Nada nuevo: ya abriste todos los prototipos."));
    if (qs.faltan) { mas(c); if (!H.copia) phTodo(true); }
    grid.appendChild(c);
    /* 2 y 3 · Abiertas, sin elegir · Ya elegiste: cada una plegada, con su número; se queda como la dejaste (PV.phAb). */
    [["abiertas", "Abiertas, sin elegir", "#7E5FA6", O.abiertas, "Las abriste, pero todavía no elegiste ni dejaste una nota."],
     ["elegidas", "Ya elegiste", "#5B3F86", O.elegidas, "Lo que ya contestaste. Si la prueba cambia, vuelve arriba como nueva."]].forEach(function (z) {
      var k = z[0], q = enSec(k, z[3]); if (!q.total) return;
      var dt = pvEl("details", "san-pv-card san-vidrio san-prh san-prh-g san-prh-" + k); dt.setAttribute("data-col", "2"); dt.setAttribute("data-ph", k); if (PV.phAb[k]) dt.open = true;
      var sm = pvEl("summary"); sm.appendChild(pvClave(z[1], z[2])); sm.appendChild(pvEl("span", "n", String(q.total))); sm.insertAdjacentHTML("beforeend", svg('<path d="M6 9l6 6 6-6"/>', 16)); dt.appendChild(sm);
      dt.appendChild(pvEl("p", "san-prh-nota", z[4]));
      dt.addEventListener("toggle", function () { PV.phAb[k] = dt.open; if (dt.open && q.faltan && !H.copia) phTodo(); });
      z[3].forEach(function (x) { dt.appendChild(phFila(x)); });
      if (q.faltan) { mas(dt); if (dt.open && !H.copia) phTodo(true); }
      grid.appendChild(dt);
    });
    /* Cuántas tiene un tipo de lo ya hecho (con la lista parcial vienen en cuantos), cuántas nuevas y si faltan por traer. */
    var cuenta = function (g) {
      var cu = H.parcial && H.cuantos && H.cuantos[g.k], total = cu ? Math.max(cu.n, g.items.length) : g.items.length;
      var nuevas = cu ? Math.max(0, cu.nuevas - g.items.filter(function (x) { return !x.revisado && phRev(x); }).length) : g.items.filter(function (x) { return !phRev(x); }).length;
      return { total: total, nuevas: nuevas, faltan: total > g.items.length };
    };
    var resumen = function (dt, nombre, color, q) {
      var sm = pvEl("summary"); sm.appendChild(pvClave(nombre, color)); if (q.nuevas) sm.appendChild(pvEl("span", "nv", q.nuevas === 1 ? "1 nueva" : q.nuevas + " nuevas")); sm.appendChild(pvEl("span", "n", String(q.total)));
      sm.insertAdjacentHTML("beforeend", svg('<path d="M6 9l6 6 6-6"/>', 16)); dt.appendChild(sm);
    };
    phValidar(grid, H, O.grupos.filter(function (g) { return g.clase === "app"; }), cuenta, resumen, mas);
    phArchivo(grid, H);
    l.appendChild(grid);
  }
  /* Ya en la app · solo validar (Juan, 8-dic-2026: «lo que está ya en la plataforma y que solo tenemos que probarlo para
     validar… que eso pase a segundo plano, tal vez minimizado y que si alguien lo quiere expandir está bien. Pero no quiero
     que esté como principal»): un solo bloque plegado y apagado debajo de los prototipos, con Ya en la app y Probar que
     funciona adentro. Se abre con un toque y se queda como lo dejaste (PV.phAb.validar). */
  function phValidar(grid, H, grupos, cuenta, resumen, mas) {
    if (!grupos.length) return;
    var qs = grupos.map(cuenta), q = { total: 0, nuevas: 0, faltan: false };
    qs.forEach(function (z) { q.total += z.total; q.nuevas += z.nuevas; q.faltan = q.faltan || z.faltan; });
    var dt = pvEl("details", "san-pv-card san-vidrio san-prh san-prh-g san-prh-val"); dt.setAttribute("data-col", "2"); dt.setAttribute("data-ph", "validar"); if (PV.phAb.validar) dt.open = true;
    resumen(dt, PH_CLASES[1].n, PH_ICONO.app.c, { total: q.total, nuevas: 0 });   // sin el punto de «nuevas»: que no llame la atención
    dt.firstChild.insertBefore(phIcono("app"), dt.firstChild.firstChild);   // el mismo ícono verde de las filas
    dt.appendChild(pvEl("p", "san-prh-nota", PH_CLASES[1].sub + "."));
    dt.addEventListener("toggle", function () { PV.phAb.validar = dt.open; if (dt.open && q.faltan && !H.copia) phTodo(); });
    grupos.forEach(function (g, i) {
      var hd = pvEl("div", "san-prh-sub"); hd.appendChild(pvEl("b", "", g.n)); hd.appendChild(pvEl("span", "", String(qs[i].total))); dt.appendChild(hd);
      g.items.forEach(function (x) { dt.appendChild(phFila(x)); });
      if (qs[i].faltan) mas(dt);
    });
    if (q.faltan && dt.open && !H.copia) phTodo(true);
    grid.appendChild(dt);
  }
  /* El Archivo (Juan, 7-dic-2026): al final, plegado, lo archivado a mano (pruebas_archivar) y lo «Ya en la app» que ya
     funcionó o se cerró hace archivo_dias días (el número llega del Hub: vive solo en PH_AUTO_DIAS_). Nada se borra: se
     abre igual. Si la prueba cambia después, vuelve sola a su grupo. */
  function phArchivo(grid, H) {
    var A = H.archivo || [], total = Math.max(Number(H.archivo_n) || 0, A.length); if (!total || H.copia) return;
    var faltan = total > A.length, dt = pvEl("details", "san-pv-card san-vidrio san-prh san-prh-g san-prh-arch"); dt.setAttribute("data-col", "2"); dt.setAttribute("data-ph", "archivo"); if (PV.phAb.archivo) dt.open = true;
    var sm = pvEl("summary"); sm.appendChild(pvClave("Archivo", "#8E8A86")); sm.appendChild(pvEl("span", "n", String(total)));
    sm.insertAdjacentHTML("beforeend", svg('<path d="M6 9l6 6 6-6"/>', 16)); dt.appendChild(sm);
    dt.appendChild(pvEl("p", "san-prh-nota", "Lo ya en la app que funcionó o se cerró pasa aquí " + (H.archivo_dias ? "a los " + H.archivo_dias + " días" : "solo") + ". Nada se borra."));
    dt.addEventListener("toggle", function () { PV.phAb.archivo = dt.open; if (dt.open && faltan) phTodo(); });
    A.slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).forEach(function (x) { dt.appendChild(phFila(x)); });
    if (faltan) { var mas = pvEl("div", "san-prh-f san-prh-mas"); mas.setAttribute("aria-hidden", "true"); mas.appendChild(textoORaya(pvEl("div"), null, "55%")); dt.appendChild(mas); if (dt.open) phTodo(true); }
    grid.appendChild(dt);
  }
  /* Mapas (Juan, 6-dic-2026: «pongámoslo en Alma junto a Pruebas»): la librería de mapas de cómo funciona cada cosa, por
     esfera, con su borrador si lo tiene. Tocar uno abre alma/mapas.html en ese mapa (cfg.mapas.abrir), a pantalla completa:
     se mueve con el dedo, se acerca con dos y se anota con presión larga. cfg.mapas.lista() → { ok, mapas: [{ id, titulo,
     esfera, resumen, pasos, ajustes, enviado }] }. */
  function mapHay() { return !!(cfg && cfg.mapas && cfg.mapas.lista && cfg.mapas.abrir); }
  function mapCargar(forzar) {
    if (!mapHay() || (PV.mapCargando && !forzar)) return;
    PV.mapCargando = true; var n = PV.mapN = (PV.mapN || 0) + 1;
    var fin = function (r) {
      if (n !== PV.mapN) return;   // llegó tarde
      PV.mapCargando = false; AL.mapasT = Date.now();
      if (r && r.ok) { AL.mapas = r; AL.mapasFoto = 0; } else if (!(AL.mapas && AL.mapas.ok && !AL.mapas.copia)) { AL.mapas = { ok: false }; AL.mapasFoto = 0; }
      if (E.ov && E.ov.classList.contains("pend") && PV.vista === "mapas" && !pendOcupado()) pendLista();
      cmbAlDia();
    };
    Promise.resolve(cfg.mapas.lista()).then(fin, function () { fin(null); });
  }
  /* Como prHistFresca: lo que ya está se pinta y se pide por detrás si tiene más de 20 s (o es la copia). */
  function mapFresca() { var M = AL.mapas; if (!M || M.copia || !M.ok || !AL.mapasT || Date.now() - AL.mapasT > 20000) mapCargar(); }
  function pvMapas(l) {
    var f = cfg.mapas && cfg.mapas.foto;
    if (!AL.mapas && !AL.mapasFotoUsada && f && f.datos) { AL.mapasFotoUsada = true; AL.mapas = f.datos; AL.mapasFoto = f.t || 1; }   // la copia del teléfono (SACopia.mapas)
    var M = AL.mapas;
    if (!M) { esqueleto(l, true); mapCargar(); return; }
    if (!M.ok) { var v = pvEl("div", "san-pend-v", "No pude traer los mapas."); var ot = pvEl("button", "san-prh-otra", "Intentar otra vez"); ot.type = "button"; ot.onclick = function () { AL.mapas = null; mapCargar(true); pendLista(); }; v.appendChild(ot); l.appendChild(v); return; }
    if (M.copia) { fotoAviso(l, AL.mapasFoto); mapCargar(); }
    var L = M.mapas || []; if (!L.length) { l.appendChild(pvEl("div", "san-pend-v", "Todavía no hay mapas.")); return; }
    var grid = pvEl("div", "san-pv-g"); grid.setAttribute("data-pv", "mapas");
    var conB = L.filter(function (x) { return x.ajustes; }), esferas = [];
    L.forEach(function (x) { if (esferas.indexOf(x.esfera) < 0) esferas.push(x.esfera); });
    var tarjeta = function (titulo, items, k) {
      var c = pvEl("div", "san-pv-card san-vidrio san-prh"); c.setAttribute("data-col", "2"); c.setAttribute("data-map", k);
      pvCabeza(c, titulo, "#3E3F3F", items.length); items.forEach(function (x) { c.appendChild(mapFila(x)); }); grid.appendChild(c);
    };
    if (conB.length) tarjeta("Con borrador", conB, "borrador");
    esferas.forEach(function (e) { tarjeta(e || "Otro", L.filter(function (x) { return x.esfera === e && !x.ajustes; }), e); });
    [].slice.call(grid.children).forEach(function (c) { if (c.querySelectorAll(".san-prh-f").length === 0) c.remove(); });
    var todos = pvEl("button", "san-prh-otra", "Abrir la librería completa"); todos.type = "button"; todos.onclick = function () { cfg.mapas.abrir(""); };
    l.appendChild(grid); l.appendChild(todos);
  }
  function mapFila(x) {
    /* la copia del teléfono no es botón (nada se decide con ella): sin id, el título que no se guardó sale como raya */
    var b = pvEl(x.copia ? "div" : "button", "san-prh-f " + (x.ajustes && !x.enviado ? "nuevo" : "rev")); if (!x.copia) { b.type = "button"; b.setAttribute("data-id", x.id); }
    var pt = pvEl("i", "pt"); pt.style.setProperty("--k", "#E9826A"); b.appendChild(pt);
    var dv = pvEl("div"); dv.appendChild(x.copia ? textoORaya(pvEl("b"), x.titulo, "62%") : pvEl("b", "", x.titulo || "Mapa"));
    dv.appendChild(pvEl("em", "", [x.pasos ? x.pasos + " pasos" : "", x.ajustes ? (x.enviado ? "enviado a Claudio" : x.ajustes === 1 ? "1 ajuste en borrador" : x.ajustes + " ajustes en borrador") : ""].filter(Boolean).join(" · ")));
    if (x.resumen) dv.appendChild(pvEl("small", "", x.resumen.length > 110 ? x.resumen.slice(0, 108) + "…" : x.resumen));
    b.appendChild(dv); if (x.copia) return b;
    b.appendChild(pvEl("span", "ir", "Ver ›"));
    b.onclick = function () { tocado(b); cfg.mapas.abrir(x.id); };
    return b;
  }
  /* Reportes (Juan, 7-dic-2026: «una nueva pestaña que se llame reportes […] todos los reportes que hayamos pedido […]
     recurrentes y […] únicos que se pueden hacer recurrentes […] clasificados por proyecto y su tema»): una tarjeta por
     proyecto con sus temas adentro (Alma app › Voz). Tocar uno abre su última entrega; debajo, las de antes; un único se
     vuelve recurrente aquí mismo (cada día, semana o mes: lo arma Alma). Los de Ajustes (Gasto de Alma, Cupos y Calidad de
     las llamadas) viven aquí desde el 7-dic-2026. cfg.reportes = { lista() → { ok, reportes: [{ id, titulo, proyecto, tema,
     tipo, cada, linea, abrir, ultima, entregas: [{ ts, abrir, nombre }], puede }], frecuencias: [{ k, n }] },
     recurrente({ id, frecuencia }), abrir(url) } (apps-script/reportes.js). */
  function repHay() { return !!(cfg && cfg.reportes && cfg.reportes.lista && cfg.reportes.abrir); }
  function repCargar(forzar) {
    if (!repHay() || (PV.repCargando && !forzar)) return;
    PV.repCargando = true; var n = PV.repN = (PV.repN || 0) + 1;
    var fin = function (r) {
      if (n !== PV.repN) return;   // llegó tarde
      PV.repCargando = false; AL.reportesT = Date.now();
      if (r && r.ok) AL.reportes = r; else if (!(AL.reportes && AL.reportes.ok)) AL.reportes = { ok: false };
      if (E.ov && E.ov.classList.contains("pend") && PV.vista === "reportes" && !pendOcupado()) pendLista();
      cmbAlDia();
    };
    Promise.resolve(cfg.reportes.lista()).then(fin, function () { fin(null); });
  }
  function repFresca() { var R = AL.reportes; if (!R || !R.ok || !AL.reportesT || Date.now() - AL.reportesT > 20000) repCargar(); }
  /* Puro (lo prueba la revisión): los proyectos en orden (el del reporte más nuevo primero) y, en cada uno, sus temas. */
  function repGrupos(L) {
    var G = [], por = {};
    (L || []).slice().sort(function (a, b) { return (b.ultima || 0) - (a.ultima || 0); }).forEach(function (x) {
      var p = x.proyecto || "Otro", t = x.tema || "General";
      if (!por[p]) { por[p] = { proyecto: p, temas: [], n: 0, _t: {} }; G.push(por[p]); }
      var g = por[p]; if (!g._t[t]) { g._t[t] = { tema: t, items: [] }; g.temas.push(g._t[t]); }
      g._t[t].items.push(x); g.n++;
    });
    G.forEach(function (g) { delete g._t; });
    return G;
  }
  function repNuevo(x) { return !!x.ultima && !x.fijo && !revEs(REV.mapa, "rep:" + x.id, x.ultima); }
  function pvReportes(l) {
    var R = AL.reportes;
    if (!R) { esqueleto(l, true); repCargar(); return; }
    if (!R.ok) { var v = pvEl("div", "san-pend-v", "No pude traer los reportes."); var ot = pvEl("button", "san-prh-otra", "Intentar otra vez"); ot.type = "button"; ot.onclick = function () { AL.reportes = null; repCargar(true); pendLista(); }; v.appendChild(ot); l.appendChild(v); return; }
    var G = repGrupos(R.reportes); if (!G.length) { l.appendChild(pvEl("div", "san-pend-v", "Todavía no hay reportes.")); return; }
    var grid = pvEl("div", "san-pv-g"); grid.setAttribute("data-pv", "reportes");
    PV.repAb = PV.repAb || {};
    G.forEach(function (g) {
      var dt = pvEl("details", "san-pv-card san-vidrio san-prh san-prh-g"); dt.setAttribute("data-col", "2"); dt.setAttribute("data-rep", g.proyecto);
      dt.open = PV.repAb[g.proyecto] != null ? PV.repAb[g.proyecto] : G.length <= 2;   // con uno o dos proyectos, abiertos de una
      var sm = pvEl("summary"), nuevos = 0; g.temas.forEach(function (t) { t.items.forEach(function (x) { if (repNuevo(x)) nuevos++; }); });
      sm.appendChild(pvClave(g.proyecto, "#3E3F3F")); if (nuevos) sm.appendChild(pvEl("span", "nv", nuevos === 1 ? "1 nuevo" : nuevos + " nuevos")); sm.appendChild(pvEl("span", "n", String(g.n)));
      sm.insertAdjacentHTML("beforeend", svg('<path d="M6 9l6 6 6-6"/>', 16));
      dt.appendChild(sm);
      dt.addEventListener("toggle", function () { PV.repAb[g.proyecto] = dt.open; });
      g.temas.forEach(function (t) { dt.appendChild(pvEl("div", "san-rep-tema", t.tema)); t.items.forEach(function (x) { dt.appendChild(repFila(x, R.frecuencias || [])); }); });
      grid.appendChild(dt);
    });
    l.appendChild(grid);
  }
  function repFila(x, frecs) {
    var w = pvEl("div", "san-rep"); w.setAttribute("data-id", x.id);
    var b = pvEl("button", "san-prh-f " + (repNuevo(x) ? "nuevo" : "rev")); b.type = "button";
    var pt = pvEl("i", "pt"); pt.style.setProperty("--k", "#E9826A"); b.appendChild(pt);
    var dv = pvEl("div"); dv.appendChild(pvEl("b", "", x.titulo || "Reporte"));
    dv.appendChild(pvEl("em", "", [x.tipo === "recurrente" ? "Recurrente · " + (x.cada || "") : "Único", x.ultima ? pvHace(x.ultima) : ""].filter(Boolean).join(" · ")));
    if (x.linea) dv.appendChild(pvEl("small", "", x.linea));
    b.appendChild(dv); b.appendChild(pvEl("span", "ir", "Ver ›"));
    b.onclick = function () { tocado(b); if (!x.fijo) revMarcar(["rep:" + x.id], b); cfg.reportes.abrir(x.abrir); };
    w.appendChild(b);
    var antes = (x.entregas || []).slice(1);
    if (antes.length) {
      var de = pvEl("details", "san-rep-mas"); de.appendChild(pvEl("summary", "", (x.tipo === "recurrente" ? "Entregas anteriores · " : "Versiones anteriores · ") + antes.length));
      de.addEventListener("toggle", function () {
        if (!de.open || de.getAttribute("data-lleno")) return; de.setAttribute("data-lleno", "1");   // se arman al abrir: un recurrente puede tener muchas
        antes.forEach(function (e) { var eb = pvEl("button", "", e.nombre || pvHace(e.ts)); eb.type = "button"; eb.appendChild(pvEl("span", "", "›")); eb.onclick = function () { tocado(eb); cfg.reportes.abrir(e.abrir); }; de.appendChild(eb); });
      });
      w.appendChild(de);
    }
    if (x.puede && cfg.reportes.recurrente) w.appendChild(repRecurrir(x, frecs));
    return w;
  }
  /* Hacerlo recurrente: cada cuánto (los botones de cfg: cada día, semana o mes) y, si ya lo es, dejar de repetirlo. */
  function repRecurrir(x, frecs) {
    var c = pvEl("div", "san-rep-rec"), abierto = false;
    var pinta = function () {
      c.innerHTML = "";
      if (!abierto) {
        var t = pvEl("button", "", x.tipo === "recurrente" ? "Cambiar cada cuánto" : "Hacerlo recurrente"); t.type = "button";
        t.onclick = function () { tocado(t); abierto = true; pinta(); }; c.appendChild(t); return;
      }
      frecs.forEach(function (f) {
        var fb = pvEl("button", x.frecuencia === f.k ? "on" : "", f.n.charAt(0).toUpperCase() + f.n.slice(1)); fb.type = "button"; fb.setAttribute("aria-pressed", String(x.frecuencia === f.k));
        fb.onclick = function () { tocado(fb); guarda(f.k); }; c.appendChild(fb);
      });
      if (x.tipo === "recurrente") { var no = pvEl("button", "", "Dejar de repetir"); no.type = "button"; no.onclick = function () { tocado(no); guarda(""); }; c.appendChild(no); }
      var ca = pvEl("button", "", "Cancelar"); ca.type = "button"; ca.onclick = function () { abierto = false; pinta(); }; c.appendChild(ca);
      c.appendChild(pvEl("em", "", "Alma lo vuelve a armar con los datos de ese día y llega aquí."));
    };
    var guarda = function (k) {
      c.innerHTML = ""; c.appendChild(pvEl("em", "", "Guardando…"));
      Promise.resolve(cfg.reportes.recurrente({ id: x.id, frecuencia: k })).then(function (r) {
        if (!(r && r.ok)) { c.innerHTML = ""; c.appendChild(pvEl("em", "", (r && r.error) || "No pude guardarlo. Intenta otra vez.")); setTimeout(function () { abierto = true; pinta(); }, 2500); return; }
        x.tipo = r.tipo; x.frecuencia = k; x.cada = r.cada; abierto = false; repCargar(true); pendLista();
      }, function () { c.innerHTML = ""; c.appendChild(pvEl("em", "", "No pude guardarlo. Intenta otra vez.")); });
    };
    pinta();
    return c;
  }
  function phFila(x) {
    /* la copia del teléfono (SACopia.pruebas) no es botón: sin id ni textos libres; el título y la línea salen como raya */
    var b = pvEl(x.copia ? "div" : "button", "san-prh-f " + (phRev(x) ? "rev" : "nuevo")); if (!x.copia) { b.type = "button"; b.setAttribute("data-id", x.id); } b.setAttribute("data-tipo", x.tipo);
    b.appendChild(phIcono(phClase({ k: x.tipo }, AL.prHist && AL.prHist.tipos)));   // la clase va en el ícono, sin su nombre
    var dv = pvEl("div"); dv.appendChild(x.copia ? textoORaya(pvEl("b"), x.titulo, "68%") : pvEl("b", "", x.titulo || "Prueba"));
    dv.appendChild(pvEl("em", "", [x.proyecto, phFecha(x)].filter(Boolean).join(" · ")));
    if (x.muestra === "foto" || x.muestra === "video") { var mu = pvEl("span", "mu"); mu.innerHTML = svg(x.muestra === "video" ? '<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3"/>' : '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5.5-5.5L6 19"/>', 12); mu.appendChild(d.createTextNode(x.muestra === "video" ? "Con video" : "Con foto")); dv.appendChild(mu); }   // la Muestra: se ve arriba de los pasos
    if (x.eligio) dv.appendChild(phElegiste(x.eligio));   // Ya elegiste: grande y de color (Juan, 16-dic-2026: «debería verse claramente»)
    if (x.linea) dv.appendChild(pvEl("small", "", x.linea)); else if (x.copia) dv.appendChild(textoORaya(pvEl("small"), null, "40%"));
    b.appendChild(dv); if (x.copia) return b;
    b.appendChild(pvEl("span", "ir", phProbar(x) ? (x.medias ? "Seguir ›" : "Probar ›") : "Ver ›"));
    b.onclick = function () { tocado(b); phAbrir(x, b); };
    return b;
  }
  /* El chip de lo que contestaste: «Elegiste B», «Elegiste tu versión», «Dejaste una nota» (x.eligio del Hub, phEligio_). */
  function phElegiste(e) {
    var s = pvEl("span", "san-prh-eli"); s.innerHTML = svg('<path d="M5 12.5l4.2 4.2L19 7"/>', 13);
    s.appendChild(d.createTextNode(e === "nota" ? "Dejaste una nota" : e === "tu versión" ? "Elegiste tu versión" : e === "sí" ? "Ya elegiste" : "Elegiste " + e));
    return s;
  }
  /* La fecha fija de cada prueba (Juan, 7-dic-2026: «tienen que tener fechas… para poder tener una referencia de tiempo»):
     lo ya hecho, «Lista el 7 dic»; un prototipo, «Subido el 7 dic» (x.desde del Hub; si no viene, la última vez que cambió). */
  function phFecha(x) { var t = x.desde || x.ts; if (!t) return ""; return (x.tipo === "app" ? "Lista " : x.tipo === "ver" || x.tipo === "elegir" ? "Subido " : "") + pvHace(t); }
  function phProbar(x) { return !!(x.proyecto_id && (x.estado === "por probar" || x.estado === "revisado") && cfg.pruebas && cfg.pruebas.abrir); }
  /* Abrir = revisada. «Por probar» (o «Claudio la revisó»: probar otra vez), la prueba guiada; lo demás, para ver. */
  function phAbrir(x, el) {
    revMarcar([x.id], el); x.revisado = true; x.abierta = true;   // pasa a «Abiertas, sin elegir» (o se queda en Ya elegiste)
    var fin = function () { revMarcar([x.id]); prHistCargar(true); pendCargar(); };
    if (phProbar(x)) { Promise.resolve(cfg.pruebas.abrir({ id: x.id, proyecto_id: x.proyecto_id, titulo: x.titulo })).then(fin, fin); return; }
    Promise.resolve(cfg.pruebas.ver({ id: x.id, titulo: x.titulo })).then(fin, fin);
  }
  /* El enlace directo (?prueba=<id>): cuando llega el historial, abre esa prueba sola (sin abrir el Centro de mando); si no está en la lista, la pide igual. */
  function phIrA() {
    var id = PV.irA; if (!id || !phHay()) return;
    var L = ((AL.prHist && AL.prHist.ok && AL.prHist.lista) || []).concat((AL.prHist && AL.prHist.archivo) || []);   // también lo del Archivo
    if (!AL.prHist || AL.prHist.copia) return;   // espera la lista (la fresca: la copia no tiene ids)
    PV.irA = null;
    var x = L.filter(function (z) { return z.id === id || z.id === "pr:" + id || z.id === "pv:" + id || z.proyecto_id === id; })[0];
    if (!x) x = /^pv:/.test(id) ? { id: id, titulo: "Prototipo", estado: "visual" } : { id: /^pr:/.test(id) ? id : "pr:" + id, proyecto_id: id.replace(/^pr:/, ""), titulo: "Prueba" };
    phAbrir(x, E.ov && E.ov.querySelector('.san-prh-f[data-id="' + String(x.id).replace(/"/g, "") + '"]'));   // directo: sin lista de por medio
  }
  /* Las filas: lo de probar va junto, con la fila de siempre de las pruebas (Probar › abre la prueba guiada). */
  function pvFilas(l, items, D) {
    var grupo = null;
    items.forEach(function (x) {
      if (x.tipo === "probar") { if (!grupo) { grupo = pvEl("div", "san-prg san-pv-prg"); l.appendChild(grupo); } grupo.appendChild(pruebaFila(x.p)); return; }
      grupo = null; l.appendChild(pvFila(x, D));
    });
  }
  function pvFila(x, D) {
    var t = PV_TIPOS.filter(function (z) { return z[0] === x.tipo; })[0], abierta = x.tipo === "leer" && PV.abierto === x.id;
    var w2 = pvEl("div", "san-pv-fila" + (abierta ? " abierta" : "") + (revDe(x) ? " rev" : " nuevo")); w2.setAttribute("data-id", x.id); w2.setAttribute("data-tipo", x.tipo);
    var b = pvEl("button", "san-pv-row"); b.type = "button";
    var ic = pvEl("span", "san-pv-ic", t[3]); ic.setAttribute("data-t", t[0]); b.appendChild(ic);
    var dv = pvEl("div"); dv.appendChild(textoORaya(pvEl("b"), x.titulo, "62%"));
    dv.appendChild(pvEl("em", "", [pvNombre(D, x.k) + (x.proyecto ? " › " + x.proyecto : ""), t[1], pvHace(x.ts)].filter(Boolean).join(" · ")));
    b.appendChild(dv); if (x.urgente) b.appendChild(pvEl("span", "san-pv-u", "Urgente"));
    w2.appendChild(b);
    if (abierta) {
      var p = x.p, cu = pvEl("div", "cu");
      if (p.texto && p.texto !== x.titulo) cu.appendChild(textoORaya(pvEl("p"), p.texto));
      if (p.detalle) { var md = mdNodos(String(p.detalle).replace(/\[\[[\s\S]*?\]\]/g, "").trim()); md.className = "md"; cu.appendChild(md); }
      if (p.enlace) { var ab = pvEl("button", "", "Abrir"); ab.type = "button"; ab.onclick = function () { if (/^https:\/\/hub\.spacioam\.com\//.test(p.enlace)) location.href = p.enlace; else w.open(p.enlace, "_blank", "noopener"); }; cu.appendChild(ab); }
      w2.appendChild(cu);
    }
    if (x.p && x.p.copia) { b.disabled = true; return w2; }   // con la copia del teléfono no se decide nada
    b.onclick = function () {
      tocado(b); revMarcar([x.id], w2);   // abierto = revisado (como un correo leído)
      if (x.tipo === "decidir") { PV.dec = x.id; PV.entrar = true; pendLista(); pvArriba(); return; }
      if (x.tipo === "curso") { if (cfg.cola && cfg.cola.abrir) cfg.cola.abrir(x.id); return; }
      if (x.tipo === "leer") { PV.abierto = PV.abierto === x.id ? null : x.id; pendLista(); }
    };
    return w2;
  }
  /* Decidir con contexto: la tarjeta abierta, con quién lo pide, su contexto y lo que se puede contestar a la vista. */
  function pvDecidir(l, x, D) {
    var p = x.p, q = pvQuien(p), nom = q === "claudio" ? "Claudio" : "Alma", cx = pvContexto(p);
    var mg = pvEl("div", "san-pv-mig"), vb = pvEl("button", "", "‹ Volver"); vb.type = "button"; vb.onclick = function () { PV.dec = null; PV.entrar = true; pendLista(); };
    mg.appendChild(vb); mg.appendChild(pvEl("span", "", "› Decidir")); l.appendChild(mg);
    var c = pvEl("div", "san-pc abierta san-vidrio san-pv-dec " + (p.estado || "")); c.setAttribute("data-id", p.id); c.setAttribute("data-pv", "decidir"); c.style.setProperty("--c", pvColor(x.k));
    var qn = pvEl("div", "san-pv-dq " + q); qn.appendChild(pvEl("i")); qn.appendChild(pvEl("span", "", "Lo pide " + nom + (x.ts ? " · " + pvHace(x.ts) : ""))); if (x.urgente) qn.appendChild(pvEl("span", "san-pv-u", "Urgente")); c.appendChild(qn);
    c.appendChild(textoORaya(pvEl("h2", "san-pv-dt"), p.titulo, "80%"));
    c.appendChild(pvEl("div", "san-pv-dm", pvNombre(D, x.k) + (pvSub(x, p) ? " › " + pvSub(x, p) : "") + (p.etiqueta ? " · " + p.etiqueta : "")));
    var vuelo = p.tarjeta && p.tarjeta.tipo === "vuelo", accion = (p.acciones || [])[0];
    if (vuelo) pendTarjetaVuelo(c, p.tarjeta);
    if (vuelo || (p.tarjeta && p.tarjeta.precio)) pendPrecio(c, p, accion);
    var g = pvEl("div", "san-pv-ctx"); g.setAttribute("data-pv", "contexto");
    pvCompleto(g, cx, p);   // lo que pidió · lo que prometimos · la regla · ¿es viable? (Decisión 095)
    [["Qué pasaba", cx.pasaba], ["El problema", cx.problema], ["Qué necesito de ti", cx.necesito], ["Qué te propongo", cx.propone], ["Si dices sí", cx.si], ["Si dices no", cx.no]].forEach(function (z) {
      if (!z[1]) return; var r = pvEl("div", "r"); r.appendChild(pvEl("b", "", z[0])); r.appendChild(pvEl("p", "", z[1])); g.appendChild(r);
    });
    if (cx.rec) { var rr = pvEl("div", "r rec"); rr.setAttribute("data-pv", "recomendada"); rr.appendChild(pvEl("b", "", "Te recomiendo")); rr.appendChild(pvEl("p", "", "«" + cx.rec.texto + "»")); rr.appendChild(pvEl("p", "pq", "Por qué: " + cx.rec.porque)); g.appendChild(rr); }
    if (cx.poco) g.appendChild(pvEl("p", "poco", nom + " no dejó más contexto. Tócale «Háblalo con " + nom + "» y te lo explica antes de que decidas."));
    pvSiempre(g, cx, p);
    c.appendChild(g);
    var cu = pvEl("div", "cu");
    if ((p.pasos || []).length) { var ol = pvEl("ol"); p.pasos.forEach(function (s) { ol.appendChild(pvEl("li", "", s)); }); cu.appendChild(ol); }
    if ((p.ajustes || []).length) { var aj = pvEl("details", "og"), ul = pvEl("ul", "aj"); aj.appendChild(pvEl("summary", "", "Ajustes · " + p.ajustes.length));
      p.ajustes.forEach(function (a) { var li = pvEl("li"); li.appendChild(pvEl("b", "", (a.de === "claude" ? "Claudio" : a.de === "sesion" ? "Claudio (sesión)" : "Tú") + (a.ts ? " · " + pendFecha(a.ts) : "") + ": ")); li.appendChild(d.createTextNode(a.texto || "")); ul.appendChild(li); });
      aj.appendChild(ul); cu.appendChild(aj); }
    if (p.detalle || p.original) { var og = pvEl("details", "og"); og.appendChild(pvEl("summary", "", cx.mas ? "Todo lo que dijo " + nom : "Lo que dijo " + nom)); var po = mdNodos(String(p.detalle || p.original).replace(/\[\[[\s\S]*?\]\]/g, "").trim()); po.className = "md"; og.appendChild(po); cu.appendChild(og); }
    if (cu.childNodes.length) c.appendChild(cu);
    /* lo que se contesta: sus opciones (la acción exacta, como siempre) o Sí · No · Nota; y «Háblalo con» quien lo pide */
    var quita = function (t, tipo) { if (t != null) pvRespAnotar(p, t, tipo); PV.dec = null; ["atencion", "leer", "listo"].forEach(function (k) { if (AL.pendData && AL.pendData[k]) AL.pendData[k] = AL.pendData[k].filter(function (z) { return z.id !== p.id; }); }); AL.pend = (AL.pend || []).filter(function (z) { return z.id !== p.id; }); pendPintar(); pendLista(); };
    var ops = p.tarjeta && p.tarjeta.tipo === "pregunta" ? (p.tarjeta.opciones || []) : [];
    var lu = p.ui && w.SAUi ? w.SAUi.leer(p.ui) : null;
    if (p.ui && !w.SAUi) conUi(function (ok) { if (ok) pendPintar(); });
    if (lu && lu.opciones.length >= 2) ops = lu.opciones;
    var pie = pvEl("div", "san-pv-pie"); pie.setAttribute("data-pv", "responder");
    var opsEl = ops.length >= 2 && p.responder && cfg.pendientes.responder ? pendOpciones(p, ops.slice(0, 5), quita, lu) : null;
    var rp = p.responder && cfg.pendientes.responder ? pendResponder(p, quita) : null;
    if (opsEl) pie.appendChild(opsEl);
    if (rp) {
      var sn = pvEl("div", "san-pv-sn"), msg = pvEl("p", "san-pv-msg"); msg.hidden = true;
      var manda = function (b, t) {
        if (b.disabled) return; tocado(b); Array.prototype.forEach.call(sn.querySelectorAll("button"), function (z) { z.disabled = true; }); msg.hidden = true;
        Promise.resolve(cfg.pendientes.responder(p.id, t)).then(function (r) {
          if (!r || !r.ok) { Array.prototype.forEach.call(sn.querySelectorAll("button"), function (z) { z.disabled = false; }); msg.className = "san-pv-msg er"; msg.textContent = (r && r.error) || "No se pudo enviar. Inténtalo otra vez."; msg.hidden = false; return; }
          msg.className = "san-pv-msg ok"; msg.textContent = "✓ " + t + " · " + (r.respuesta || "Listo, se lo pasé a " + nom + "."); msg.hidden = false;
          setTimeout(function () { quita(); setTimeout(pendCargar, 1500); }, 2400);
        }, function () { Array.prototype.forEach.call(sn.querySelectorAll("button"), function (z) { z.disabled = false; }); });
      };
      if (!opsEl) { [["Sí", "si"], ["No", "no"]].forEach(function (z) { var b = pvEl("button", z[1], z[0]); b.type = "button"; b.setAttribute("data-a", z[1]); b.onclick = function () { manda(b, z[0]); }; sn.appendChild(b); }); }
      var nt = pvEl("button", "nt", opsEl ? "Otra respuesta" : "Nota"); nt.type = "button"; nt.setAttribute("data-a", "nota"); nt.setAttribute("aria-label", "Escribir o dictar una nota");
      nt.onclick = function () { rp.hidden = !rp.hidden; if (!rp.hidden) { try { rp.querySelector("textarea").focus(); } catch (e) {} } };
      sn.appendChild(nt); pie.appendChild(sn); pie.appendChild(msg); pie.appendChild(rp);
    }
    var hb = pvEl("button", "san-pv-habla " + q); hb.type = "button"; hb.setAttribute("data-a", "hablar");
    hb.innerHTML = svg('<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>', 18); hb.appendChild(pvEl("span", "", "Háblalo con " + nom));
    hb.onclick = function () { tocado(hb); pvHablar(p, q, D, x.k); };
    pie.appendChild(hb);
    var bt = pvEl("div", "bt");
    (vuelo || (p.tarjeta && p.tarjeta.precio) ? (p.acciones || []).slice(1) : (p.acciones || [])).forEach(function (a) { var z = pvEl("button", "sec", a.texto || "Abrir"); z.type = "button"; z.onclick = function () { if (a.chat) { tocado(z); chatEn({ esfera: a.chat.esfera, conv: a.chat.conv, url: a.url }); return; } w.open(a.url, "_blank", "noopener"); }; bt.appendChild(z); });
    if (!p.copia) pendBotonesUnir(p, bt, cu);
    (p.enlaces || []).forEach(function (u, i) { var z = pvEl("button", "sec", p.enlaces.length > 1 ? "Ver cambio " + (i + 1) : "Ver cambio"); z.type = "button"; z.onclick = function () { w.open(u, "_blank", "noopener"); }; bt.appendChild(z); });
    if (p.resolver && cfg.pendientes.resolver) { var rx = pvEl("button", "sec", p.resolver_texto || "Ya está"); rx.type = "button"; rx.onclick = function () { tocado(rx); quita(); try { cfg.pendientes.resolver(p.id); } catch (e) {} }; bt.appendChild(rx); }
    if (p.hecho && cfg.pendientes.hecho) { var hx = pvEl("button", "sec", "Ya lo hice"); hx.type = "button"; hx.onclick = function () { tocado(hx); quita(); try { cfg.pendientes.hecho(p.id); } catch (e) {} }; bt.appendChild(hx); }
    if (bt.childNodes.length) pie.appendChild(bt);
    if (p.copia) { pie.hidden = true; }
    c.appendChild(pie);
    l.appendChild(c);
  }
  /* La decisión completa (Juan, 17-dic-2026; Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md)): la única que
     presenta lo que pidió, lo que prometimos, la regla y ¿es viable?. PV_FORMA es la forma que Juan elija en la prueba
     «Contexto de la decisión» (A · resumen fácil y ficha con los números; B · el fragmento de la conversación arriba;
     C · resumen, «Ver la conversación» que se despliega y la ficha). Cambiar de forma es cambiar esta letra.
     Juan eligió C (17-dic-2026): el resumen fácil arriba y, al tocar «Ver la conversación», el mensaje del huésped y lo que
     le contestamos, tal cual, como en el chat (pidio.conversacion; apps-script/contextoaprende.js, ctxVerConversacion_). */
  var PV_FORMA = "C";
  function pvChat(caja, conv, frag) {
    var ch = pvEl("div", "chat");
    (conv.length ? conv : [{ de: "huesped", quien: "", cuando: "", texto: frag }]).forEach(function (m) {
      var bu = pvEl("span", m.de === "nosotros" ? "n" : "h"), qn = [m.quien, m.cuando].filter(Boolean).join(" · ");
      if (qn) bu.appendChild(pvEl("small", "", qn));
      bu.appendChild(d.createTextNode(m.texto)); ch.appendChild(bu);
    });
    caja.appendChild(ch);
  }
  function pvCompleto(g, cx, p) {
    if (!cx.pidio && !cx.prometimos && !cx.regla && !cx.viable) return;
    var fila = function (t, cl) { var r = pvEl("div", "r" + (cl ? " " + cl : "")); r.appendChild(pvEl("b", "", t)); g.appendChild(r); return r; };
    var cita = function (r, t) { if (t) r.appendChild(pvEl("q", "frag", t)); };
    if (cx.pidio) {
      if (PV_FORMA === "B" && cx.pidio.fragmento) { var rb = fila("Lo que escribió el huésped", "conv"); cita(rb, cx.pidio.fragmento); rb.appendChild(pvEl("p", "", cx.pidio.resumen)); }
      else { var ra = fila("Lo que pidió"); ra.appendChild(pvEl("p", "", cx.pidio.resumen)); if (PV_FORMA === "A") cita(ra, cx.pidio.fragmento);
        if (PV_FORMA === "C" && (cx.pidio.conv.length || cx.pidio.fragmento)) { var dv = pvEl("details", "verconv"); dv.appendChild(pvEl("summary", "", "Ver la conversación")); pvChat(dv, cx.pidio.conv, cx.pidio.fragmento); ra.appendChild(dv); } }
    }
    if (cx.prometimos) { var rp = fila("Lo que le prometimos"); rp.appendChild(pvEl("p", "", "«" + cx.prometimos + "»")); }
    if (cx.regla) { var rr = fila("La regla de la casa"); rr.appendChild(pvEl("p", cx.regla.fuente ? "" : "sin", cx.regla.texto)); if (cx.regla.fuente) rr.appendChild(pvEl("p", "fte", "De " + cx.regla.fuente)); }
    if (cx.viable) {
      var rv = fila("¿Es viable?", "viable " + (cx.viable.no ? "no" : cx.viable.duda ? "duda" : "si")); rv.setAttribute("data-pv", "viable");
      if (cx.viable.datos.length) { var dl = pvEl("dl", "ficha"); cx.viable.datos.forEach(function (z) { var it = pvEl("div"); it.appendChild(pvEl("dt", "", z.e)); it.appendChild(pvEl("dd", "", z.v)); dl.appendChild(it); }); rv.appendChild(dl); }
      rv.appendChild(pvEl("p", "conc", cx.viable.conclusion));
    }
    /* Lo que Juan pidió que traiga (lo de fábrica ya está en la ficha) */
    cx.trae.filter(function (t) { return t.de === "juan"; }).forEach(function (t) { var rj = fila(t.texto, "juan"); rj.appendChild(pvEl("p", t.ok ? "" : "sin", t.valor)); });
  }
  /* «Lo que siempre reviso» de este tipo de decisión: Juan la ve y quita lo que no quiere («Ya no me traigas: …», el mismo
     camino que su respuesta; apps-script/contextoaprende.js). Para agregar, responde «me falta …». */
  function pvSiempre(g, cx, p) {
    if (!cx.trae.length) return;
    var dt = pvEl("details", "siempre"); dt.setAttribute("data-pv", "siempre");
    dt.appendChild(pvEl("summary", "", "Lo que siempre reviso" + (cx.tipo ? " · " + cx.tipo : "") + " · " + cx.trae.length));
    var ul = pvEl("ul");
    cx.trae.forEach(function (t) {
      var li = pvEl("li", t.ok ? "ok" : "no"); li.appendChild(pvEl("span", "", (t.ok ? "✓ " : "— ") + t.texto));
      if (p.responder && cfg.pendientes && cfg.pendientes.responder) {
        var qx = pvEl("button", "quitar", "Quitar"); qx.type = "button"; qx.setAttribute("aria-label", "Ya no traer " + t.texto);
        qx.onclick = function () { if (qx.disabled) return; qx.disabled = true; Promise.resolve(cfg.pendientes.responder(p.id, "Ya no me traigas: " + t.texto)).then(function (r) { if (r && r.ok) li.remove(); else qx.disabled = false; }, function () { qx.disabled = false; }); };
        li.appendChild(qx);
      }
      ul.appendChild(li);
    });
    dt.appendChild(ul); dt.appendChild(pvEl("p", "ayuda", "¿Te falta algo para decidir? Respóndeme «me falta …» y desde ahí lo traigo siempre."));
    g.appendChild(dt);
  }
  /* «Háblalo con» quien lo pide, con el contexto del pendiente: con Claudio, su hilo (alma/claudio.html) con la pregunta ya
     escrita (la mandas tú, por texto o dictada); con Alma, su chat con la pregunta ya enviada. Nada se decide ahí: el sí o
     el no se dan aquí o en esa conversación. */
  function pvHablar(p, q, D, k) {
    var donde = [pvNombre(D, k), pvSub(null, p)].filter(Boolean).join(" › ");
    var tx = "Antes de decidir «" + String(p.titulo || "esto") + "»" + (donde ? " (" + donde + ")" : "") + ": cuéntame qué pasaba, qué me propones y qué pasa si digo que sí o que no. Todavía no hagas nada.";
    if (q === "claudio") { irA(HUB + "/alma/claudio.html?t=" + encodeURIComponent((tx + " [" + p.id + "]").slice(0, 500)), false); return; }
    chatEn({ texto: tx, url: HUB + "/alma/inicio.html" });
  }
  /* Movimiento con sentido (ds/movimiento.md): el toque se siente (regla 2) y nada salta al quitar una tarjeta (regla 6) */
  function quieto() { try { return w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  function tocado(b) { if (quieto()) return; b.classList.remove("san-pop"); void b.offsetWidth; b.classList.add("san-pop"); }
  function cerrarHueco(c, fin) {
    if (quieto() || !c.offsetHeight || !c.isConnected) { fin(); return; }
    c.style.height = c.offsetHeight + "px"; c.classList.add("san-se-va"); void c.offsetWidth;
    setTimeout(function () { c.style.height = "0px"; c.style.opacity = "0"; c.style.marginTop = c.style.marginBottom = "0px"; c.style.paddingTop = c.style.paddingBottom = "0px"; }, 140);   // primero el pop, luego el hueco
    var hecho = false, f = function () { if (hecho) return; hecho = true; fin(); };
    c.addEventListener("transitionend", function (e) { if (e.propertyName === "height") f(); }); setTimeout(f, 480);
  }
  /* Nivel del pedido (sencillo · complejo): con qué Claudio va el microproyecto, «Sonnet» u «Opus», como chip pequeño. */
  function nivelChip(el, p) {
    if (!p || (p.modelo !== "Sonnet" && p.modelo !== "Opus")) return;
    var k = d.createElement("span"); k.className = "san-nivel " + p.modelo.toLowerCase(); k.textContent = p.modelo;
    k.title = p.modelo === "Sonnet" ? "Pedido sencillo: va con Sonnet" : "Pedido complejo: va con Opus"; el.appendChild(k);
  }
  function pendTarjeta(p, tag) {
    var c = d.createElement("div"); c.className = "san-pc " + (p.estado || p.seccion || ""); c.setAttribute("data-id", p.id);
    if ((AL.pendAb || {})[p.id]) c.classList.add("abierta");
    var t = d.createElement("button"); t.type = "button";
    var tt = d.createElement("span"); tt.className = "tt"; var tg = d.createElement("span"); tg.className = "tag"; tg.textContent = tag + (p.etiqueta ? " · " + p.etiqueta : "");
    nivelChip(tg, p);
    var b = textoORaya(d.createElement("b"), p.titulo); tt.appendChild(tg); tt.appendChild(b);
    var vuelo = p.tarjeta && p.tarjeta.tipo === "vuelo", accion = (p.acciones || [])[0];
    if (!vuelo && (p.resumen || p.resumen === null)) tt.appendChild(textoORaya(d.createElement("em"), p.resumen, "88%"));
    t.appendChild(tt);
    if (p.estado && PEND_TX[p.estado]) { var ch = d.createElement("span"); ch.className = "san-chip " + p.estado; ch.textContent = PEND_TX[p.estado]; t.appendChild(ch); }
    if (!p.copia) t.onclick = function () { c.classList.toggle("abierta"); };   // la copia de la última vez no es botón
    c.appendChild(t);
    if (vuelo) pendTarjetaVuelo(c, p.tarjeta);
    if (vuelo || (p.tarjeta && p.tarjeta.precio)) pendPrecio(c, p, accion);
    if (p.estado === "publicando") { var pg = d.createElement("div"); pg.className = "san-prog"; var pi2 = d.createElement("i"); pi2.style.width = Math.max(8, Math.round((p.progreso || 0) * 100)) + "%"; pg.appendChild(pi2); c.appendChild(pg); }
    var cu = d.createElement("div"); cu.className = "cu";
    if (vuelo && p.resumen) { var rs = d.createElement("p"); rs.textContent = p.resumen; cu.appendChild(rs); }
    if (p.pregunta) { var pq = d.createElement("div"); pq.className = "pq"; pq.textContent = "Claudio te pregunta: " + p.pregunta; cu.appendChild(pq); }
    if ((p.pasos || []).length) { var ol = d.createElement("ol"); p.pasos.forEach(function (x) { var li = d.createElement("li"); li.textContent = x; ol.appendChild(li); }); cu.appendChild(ol); }
    var bt = d.createElement("div"); bt.className = "bt";
    (vuelo || (p.tarjeta && p.tarjeta.precio) ? (p.acciones || []).slice(1) : (p.acciones || [])).forEach(function (a) { var x = d.createElement("button"); x.type = "button"; x.textContent = a.texto || "Abrir"; x.onclick = function () { if (a.chat) { tocado(x); chatEn({ esfera: a.chat.esfera, conv: a.chat.conv, url: a.url }); return; } w.open(a.url, "_blank", "noopener"); }; bt.appendChild(x); });
    if (!p.copia) pendBotonesUnir(p, bt, cu);
    (p.enlaces || []).forEach(function (u, i) { var x = d.createElement("button"); x.type = "button"; x.className = "sec"; x.textContent = p.enlaces.length > 1 ? "Ver cambio " + (i + 1) : "Ver cambio"; x.onclick = function () { w.open(u, "_blank", "noopener"); }; bt.appendChild(x); });
    /* nada salta (ds/movimiento.md, regla 6): la tarjeta se cierra suave y lo de abajo sube; después se repinta la lista */
    var quita = function (t, tipo) { if (t != null) pvRespAnotar(p, t, tipo); cerrarHueco(c, function () { ["atencion", "leer", "listo"].forEach(function (k) { if (AL.pendData && AL.pendData[k]) AL.pendData[k] = AL.pendData[k].filter(function (q) { return q.id !== p.id; }); }); AL.pend = AL.pend.filter(function (q) { return q.id !== p.id; }); pendPintar(); pendLista(); }); };
    /* Una pregunta con opciones: botones como la tarjeta de acción del chat. Sin opciones en la tarjeta, se leen de lo que
       dijo Claudio con SAChat.opciones (js/sa-chat.js); si no hay, queda «Responder» como siempre. */
    var ops = p.tarjeta && p.tarjeta.tipo === "pregunta" ? (p.tarjeta.opciones || []) : [];
    /* Con su superficie (pend:<id>, #1113): las opciones salen de ahí y la respuesta vuelve como action con la opción exacta. */
    var lu = p.ui && w.SAUi ? w.SAUi.leer(p.ui) : null;
    if (p.ui && !w.SAUi) conUi(function (ok) { if (ok) pendPintar(); });
    if (lu && lu.opciones.length >= 2) ops = lu.opciones;
    var opsEl = ops.length >= 2 && cfg.pendientes.responder ? pendOpciones(p, ops.slice(0, 5), quita, lu) : null;
    /* Microproyecto: los ajustes (lo que pidió Juan y lo que respondió Claudio), plegados. */
    if ((p.ajustes || []).length) { var aj = d.createElement("details"); aj.className = "og"; var as = d.createElement("summary"); as.textContent = "Ajustes · " + p.ajustes.length; var ul = d.createElement("ul"); ul.className = "aj";
      p.ajustes.forEach(function (a) { var li = d.createElement("li"), bb = d.createElement("b"); bb.textContent = (a.de === "claude" ? "Claudio" : "Tú") + (a.ts ? " · " + pendFecha(a.ts) : "") + ": "; li.appendChild(bb); li.appendChild(d.createTextNode(a.texto || "")); ul.appendChild(li); });
      aj.appendChild(as); aj.appendChild(ul); cu.appendChild(aj); }
    if (p.resolver && cfg.pendientes.resolver) { var rx = d.createElement("button"); rx.type = "button"; rx.className = "sec"; rx.textContent = p.resolver_texto || "Ya está";   /* «Dejar de vigilar» en una vigilancia (apps-script/vigilancias.js) */ rx.onclick = function () { tocado(rx); quita(); try { cfg.pendientes.resolver(p.id); } catch (e) {} }; bt.appendChild(rx); }
    if (p.hecho && cfg.pendientes.hecho) { var hx = d.createElement("button"); hx.type = "button"; hx.className = "sec"; hx.textContent = "Ya lo hice"; hx.onclick = function () { tocado(hx); quita(); try { cfg.pendientes.hecho(p.id); } catch (e) {} }; bt.appendChild(hx); }
    /* La respuesta completa, con sus listas y tablas (mdNodos, lo mismo que pinta «Mostrar en el chat»). Lo que terminó en
       segundo plano (p.resultado) viene abierto: es la respuesta que pidió (Juan, 3-nov). */
    if (p.detalle || p.original) { var og = d.createElement("details"); og.className = "og"; if (p.resultado) og.open = true; var sm = d.createElement("summary"); sm.textContent = p.fuente === "alma" ? (p.resultado ? "La respuesta completa" : "Lo que respondió Alma") : "Lo que dijo Claudio"; var po = mdNodos(String(p.detalle || p.original).replace(/\[\[[\s\S]*?\]\]/g, "").trim()); po.className = "md"; og.appendChild(sm); og.appendChild(po); cu.appendChild(og); }
    var rp = p.responder && cfg.pendientes.responder ? pendResponder(p, quita) : null;
    if (rp) { var rb = d.createElement("button"); rb.type = "button"; rb.setAttribute("data-a", "responder"); rb.textContent = opsEl ? "Otra respuesta" : "Responder"; if (opsEl) rb.className = "sec";
      rb.onclick = function () { rp.hidden = !rp.hidden; if (!rp.hidden) { c.classList.add("abierta"); try { rp.querySelector("textarea").focus(); } catch (e) {} } }; bt.insertBefore(rb, bt.firstChild); }
    if (opsEl) c.appendChild(opsEl);   // las opciones, a la vista: un toque responde
    if (bt.childNodes.length) c.appendChild(bt);   // los botones siempre a la vista; lo demás se abre con un toque
    c.appendChild(cu);
    if (rp) c.appendChild(rp);   // debajo de la pregunta: lees y respondes
    return c;
  }
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  /* Markdown sencillo (títulos, listas, tablas y negritas) armado con nodos: el texto nunca entra como HTML. Lo usan las
     tarjetas de Pendientes y «Mostrar en el chat» (alma/index.html, SANav.md). */
  function mdLinea(el, t) {
    String(t).split(/(\*\*[^*]+\*\*)/).forEach(function (p) {
      if (!p) return;
      if (/^\*\*[^*]+\*\*$/.test(p)) { var b = d.createElement("strong"); b.textContent = p.slice(2, -2); el.appendChild(b); }
      else el.appendChild(d.createTextNode(p));
    });
    return el;
  }
  function mdNodos(md) {
    var box = d.createElement("div"), ls = String(md || "").replace(/\r/g, "").split("\n"), i = 0, lista = null, m;
    var esFila = function (x) { return /^\|.*\|$/.test(x.trim()); }, esRaya = function (x) { return /^\|[\s:|-]+\|$/.test(x.trim()); };
    var celdas = function (x) { return x.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) { return c.trim(); }); };
    while (i < ls.length) {
      var t = ls[i].trim();
      if (!t) { lista = null; i++; continue; }
      if (esFila(t)) {
        lista = null; var filas = [];
        while (i < ls.length && esFila(ls[i])) filas.push(ls[i++]);
        var cab = filas.length > 1 && esRaya(filas[1]), tw = d.createElement("div"), tb = d.createElement("table");
        tw.className = "md-tabla";
        filas.forEach(function (f, n) {
          if (esRaya(f)) return;
          var tr = d.createElement("tr");
          celdas(f).forEach(function (c) { tr.appendChild(mdLinea(d.createElement(n === 0 && cab ? "th" : "td"), c)); });
          tb.appendChild(tr);
        });
        tw.appendChild(tb); box.appendChild(tw); continue;
      }
      if ((m = /^#{1,4}\s+(.*)$/.exec(t))) { lista = null; box.appendChild(mdLinea(d.createElement("h4"), m[1])); i++; continue; }
      if ((m = /^([-*•·]|\d+[.)])\s+(.*)$/.exec(t))) {
        var tipo = /^\d/.test(m[1]) ? "OL" : "UL";
        if (!lista || lista.tagName !== tipo) { lista = d.createElement(tipo); box.appendChild(lista); }
        lista.appendChild(mdLinea(d.createElement("li"), m[2])); i++; continue;
      }
      lista = null; box.appendChild(mdLinea(d.createElement("p"), t)); i++;
    }
    return box;
  }
  function pendFecha(ts) { var f = new Date(Number(ts)); return isNaN(f) ? "" : f.getDate() + " " + MESES[f.getMonth()]; }
  var OP_IC = { check: '<path d="M5 12.5l4.2 4.2L19 7"/>', x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', chat: '<path d="M5 6h14v9H9l-4 3.5z"/>', pencil: '<path d="M5 19l1-4 9.5-9.5 3 3L9 18z"/>',
    calendar: '<rect x="4.5" y="5.5" width="15" height="14" rx="2.5"/><path d="M4.5 10h15M9 3.5v4M15 3.5v4"/>', clock: '<circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.5l3 2"/>', file: '<path d="M7 3.5h7l4 4V20H7z"/><path d="M14 3.5V8h4"/>', arrowUpRight: '<path d="M7.5 16.5l9-9M9 7.5h7.5V15"/>' };
  /* Las opciones de una pregunta: al tocar una se envía como respuesta (va a quien preguntó: Claudio, Alma o el borrador)
     y la tarjeta se cierra suave. Si el Hub dice que no, las opciones vuelven con el aviso. */
  /* ops: títulos (o las opciones de SAUi.leer); lu: la superficie leída (con ella, la respuesta va como action). */
  function pendOpciones(p, ops, quita, lu) {
    var tj = d.createElement("div"); tj.className = "san-ops"; tj.setAttribute("role", "group"); tj.setAttribute("aria-label", "Opciones"); tj.setAttribute("data-a", "opciones");
    var botones = [], aviso = null;
    var soltar = function (on) { botones.forEach(function (x) { x.disabled = !on; if (on) x.classList.remove("on"); }); };
    ops.forEach(function (op) {
      var t = typeof op === "string" ? op : op.titulo;
      var b = d.createElement("button"); b.type = "button"; b.className = "san-op";
      var ic = w.SAUi ? w.SAUi.iconoOpcion(t) : (w.SAChat && w.SAChat.iconoOpcion) ? w.SAChat.iconoOpcion(t) : (/^(no|cancel)/i.test(t) ? "x" : /^(s[ií]|m[aá]ndalo|dale|ok)/i.test(t) ? "check" : "arrowUpRight");
      b.innerHTML = '<span class="ic">' + svg(OP_IC[ic] || OP_IC.arrowUpRight, 18) + '</span><span class="tx"></span>'; b.querySelector(".tx").textContent = t;
      var rcT = p.contexto && p.contexto.recomendada ? p.contexto.recomendada.texto : p.recomendada;   // la recomendada, marcada (Decisión 091)
      if (rcT && t === rcT) { b.classList.add("rec"); var ch = d.createElement("em"); ch.className = "rch"; ch.textContent = "Recomendada"; b.appendChild(ch); }
      b.onclick = function () {
        if (b.disabled) return; tocado(b); soltar(false); b.classList.add("on"); if (aviso) { aviso.remove(); aviso = null; }
        var falla = function (e) { soltar(true); aviso = d.createElement("p"); aviso.className = "er"; aviso.textContent = e || "No se pudo enviar. Inténtalo de nuevo."; tj.appendChild(aviso); };
        var envio = lu && typeof op !== "string" && w.ALMA && w.ALMA.uiAccion
          ? w.ALMA.uiAccion(w.SAUi.accion(lu, op.id, op.evento, lu.datos || {}, t), { canal: cfg.app === "hub" ? "hub" : "app" })
          : cfg.pendientes.responder(p.id, t);
        Promise.resolve(envio).then(function (r) {
          if (!r || !r.ok) { falla(r && r.error); return; }
          if (quita.ya) { quita(t, "opcion"); setTimeout(pendCargar, 1500); return; }   // Para ti: la tarjeta misma pasa a leída
          /* P3 A: la tarjeta se encoge a su línea («Respondido · título») y debajo lo que dijo quien preguntó. */
          botones.forEach(function (x) { x.hidden = true; });
          var hecho = d.createElement("p"); hecho.className = "ok san-ops-hecho"; hecho.textContent = "✓ Respondido · " + t; tj.appendChild(hecho);
          var ok = d.createElement("p"); ok.className = "ok"; ok.textContent = r.respuesta || "Listo, se lo pasé."; tj.appendChild(ok);
          setTimeout(function () { quita(t, "opcion"); setTimeout(pendCargar, 1500); }, 2600);
        }, function () { falla(); });
      };
      botones.push(b); tj.appendChild(b);
    });
    return tj;
  }
  /* «Responder»: la respuesta va a quien preguntó (Claude o Alma, lo decide el Hub). El nuevo chat (#304): el micrófono dicta
     al cuadro (js/sa-compositor.js) y lo dicho queda escrito para revisarlo; el «+» trae mis plantillas. Solo envía el botón.
     Si la página no tiene ALMA.dictar, el micrófono dicta con lo que da la app (cfg.pendientes.nota), como antes. */
  function pendResponder(p, quita) {
    var rp = d.createElement("div"); rp.className = "san-rp"; rp.hidden = true;
    var cj = d.createElement("div"); cj.className = "cj";
    var ta = d.createElement("textarea"); ta.placeholder = p.pregunta ? "Tu respuesta a Claudio…" : "Tu respuesta…"; cj.appendChild(ta);
    var fi = d.createElement("div"); fi.className = "fi";
    var mas = d.createElement("button"); mas.type = "button"; mas.className = "mas"; mas.setAttribute("aria-label", "Plantillas");
    mas.innerHTML = svg('<path d="M12 5v14M5 12h14"/>', 22); mas.hidden = !(w.ALMA && w.ALMA.plantillas);
    var mic = d.createElement("button"); mic.type = "button"; mic.className = "mic"; mic.setAttribute("aria-label", "Dictar: toca y habla");
    mic.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    var st = d.createElement("span"); st.className = "st"; st.textContent = "Escribe o dicta con el micrófono.";
    var ev = d.createElement("button"); ev.type = "button"; ev.className = "ev"; ev.textContent = "Enviar";
    fi.appendChild(mas); fi.appendChild(mic); fi.appendChild(st); fi.appendChild(ev); rp.appendChild(cj); rp.appendChild(fi);
    var poner = function (t) { ta.value = t; try { ta.focus(); ta.setSelectionRange(t.length, t.length); } catch (e) {} };
    var sumar = function (t) { poner((ta.value.replace(/\s+$/, "") ? ta.value.replace(/\s+$/, "") + " " : "") + t); st.textContent = "Revísala y toca Enviar."; };
    mas.onclick = function () { conComp(function () { w.SAComp.mas({ ancla: mas, texto: function () { return ta.value; }, poner: poner }); }); };
    var dictaApi = function () { return !!(w.ALMA && w.ALMA.dictar && (!w.ALMA.hasApi || w.ALMA.hasApi())); };
    var rec = null, partes = [];
    mic.onclick = function () {
      if (!rec && dictaApi()) { conComp(function () { w.SAComp.dictar({ caja: cj, onTexto: sumar }); }); return; }
      if (rec) { rec.stop(); return; }
      if (!navigator.mediaDevices || !w.MediaRecorder || !cfg.pendientes.nota) { st.textContent = "Aquí no puedo grabar; escríbelo."; return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (flujo) {
        var tipo = ["audio/mp4", "audio/webm"].filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0];
        partes = []; rec = new MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined);
        rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
        rec.onstop = function () {
          flujo.getTracks().forEach(function (t) { t.stop(); }); var mime = rec.mimeType || tipo || "audio/mp4"; rec = null; mic.classList.remove("on");
          if (!partes.length) { st.textContent = "No se grabó nada."; return; }
          st.textContent = "Pasándola a texto…"; ev.disabled = true;
          var fr = new FileReader();
          fr.onload = function () {
            Promise.resolve(cfg.pendientes.nota({ audio: String(fr.result).split(",")[1], mime: mime })).then(function (r) {
              ev.disabled = false;
              if (r && r.ok) sumar(r.texto);
              else st.textContent = (r && r.error) || "No te entendí. ¿Otra vez?";
            }, function () { ev.disabled = false; st.textContent = "No se pudo. ¿Otra vez?"; });
          };
          fr.readAsDataURL(new Blob(partes, { type: mime }));
        };
        rec.start(); mic.classList.add("on"); st.textContent = "Te escucho… toca para terminar.";
      }, function () { st.textContent = "Sin permiso del micrófono; escríbelo."; });
    };
    ev.onclick = function () {
      var t = ta.value.trim(); if (!t) { ta.focus(); return; }
      /* el resultado primero (ds/velocidad.md): «Listo» al instante; si el Hub dice que no, vuelve el cuadro con el aviso */
      ev.disabled = true; mic.disabled = true;
      var antes = Array.prototype.slice.call(rp.childNodes), ok = d.createElement("p"); ok.className = "ok"; ok.textContent = "Listo, se lo pasé.";
      rp.replaceChildren(ok);
      var falla = function (e) { rp.replaceChildren.apply(rp, antes); ev.disabled = false; mic.disabled = false; st.textContent = e || "No se pudo enviar. Inténtalo de nuevo."; };
      Promise.resolve(cfg.pendientes.responder(p.id, t)).then(function (r) {
        if (!r || !r.ok) { falla(r && r.error); return; }
        if (quita.ya) { quita(t, "texto"); setTimeout(pendCargar, 1500); return; }   // Para ti: la tarjeta misma pasa a leída
        if (r.respuesta) ok.textContent = r.respuesta;
        setTimeout(function () { quita(t, "texto"); setTimeout(pendCargar, 1500); }, 4000);
      }, function () { falla(); });
    };
    return rp;
  }
  /* «Unir» sin entrar a GitHub: el Hub lo une con la llave de Conexiones y la lista lo sigue mientras se publica */
  function pendBotonesUnir(p, bt, cu) {
    if (!cfg.pendientes.unir) return;
    (p.unir || []).forEach(function (u, i) { var x = d.createElement("button"); x.type = "button"; x.textContent = p.unir.length > 1 ? "Unir " + (i + 1) : "Unir";
      x.onclick = function () { x.disabled = true; x.textContent = "Uniendo…";
        Promise.resolve(cfg.pendientes.unir(u)).then(function (r) {
          var no = r && r.no_unidos && r.no_unidos[0];
          if (r && r.ok) { p.estado = "publicando"; p.resumen = "Ya lo uniste. GitHub lo está publicando."; p.unir = []; pendLista(); setTimeout(pendCargar, 4000); }
          else { x.disabled = false; x.textContent = "Unir"; var er = d.createElement("p"); er.className = "pq"; er.style.margin = "0 18px 12px"; er.textContent = (no && no.error) || (r && r.error) || "No se pudo unir."; bt.parentNode.insertBefore(er, bt); }
        }, function () { x.disabled = false; x.textContent = "Unir"; }); };
      bt.appendChild(x); });
  }
  /* Rápido de sentir (ds/velocidad.md): mientras llegan los datos, la forma de lo que viene en gris; nunca «Todo al día»
     antes de tiempo. */
  function esqueleto(l, pv) {
    if (pv) {   // Pendientes v2: las cuentas y el bento, en vidrio
      var cn = d.createElement("div"); cn.className = "san-esq-cn"; cn.innerHTML = "<i></i><i></i><i></i><i></i>"; l.appendChild(cn);
      var g = d.createElement("div"); g.className = "san-pv-g"; l.appendChild(g);
      ["2", "1", "1", "2"].forEach(function (k) { var c = d.createElement("div"); c.className = "san-esq"; c.setAttribute("data-col", k); c.innerHTML = "<i></i><i></i><i></i>"; g.appendChild(c); });
      return;
    }
    var a = d.createElement("div"); a.className = "san-esq-arco"; l.appendChild(a);
    for (var i = 0; i < 3; i++) { var c = d.createElement("div"); c.className = "san-esq"; c.innerHTML = "<i></i><i></i><i></i>"; l.appendChild(c); }
  }
  /* La pestaña Notificaciones de Pendientes: lo que llegó, igual que el panel de antes; al verla, queda vista */
  /* ── Buscador del Centro de mando (Juan, 11-dic-2026: «El centro de mando tiene que tener un buscador similar al buscador
     que existe en Files de iOS»). Como el de Archivos:
     · El campo redondeado con su lupa y «Buscar», bajo el título. Al bajar la lista se esconde y se asoma al volver a
       subir; mientras buscas queda fijo. Al tocarlo el título se recoge y sale «Cancelar» a la derecha.
     · Antes de escribir: «Recientes» (las últimas búsquedas de este aparato, cada una se quita o «Borrar» todas) y
       «Sugerencias», una ficha por tipo de lo que el Centro de mando tiene: tocarla busca solo ese tipo (la ficha queda
       dentro del campo y se quita con su × o borrando hacia atrás).
     · Al escribir: los resultados en vivo, agrupados por tipo (CMB_TIPOS), con lo que coincide resaltado, sin distinguir
       tildes ni mayúsculas; arriba el alcance «Todo · la pestaña donde estabas» (como «Recientes / Esta carpeta»).
     · Tocar un resultado lo abre donde ya vive: cmbAbrir hace lo mismo que su fila en su pestaña. Sin resultados, lo dice.
     · Busca en lo que el Centro de mando ya tiene (pvJuntar, Pruebas, Mapas y Reportes): ninguna llamada nueva al Hub. Lo
       que una pestaña carga aparte se pide una vez al empezar a buscar, con su acción de siempre (phTodo, mapCargar,
       repCargar), y los resultados se ponen al día solos cuando llega (cmbAlDia).
     · Igual en el teléfono, el iPad y la computadora. En el Modo escritorio, ⌘F (o Ctrl F) o / enfoca el campo; ↑ ↓ eligen,
       Enter abre y Esc borra o sale. Revisión: .github/buscador-centro.js. */
  var CMB_TIPOS = [["decidir", "Decidir", "#D9674F"], ["prueba", "Pruebas", "#4F6F9E"], ["proyecto", "Proyectos", "#6F6867"], ["noti", "Notificaciones", "#8E8A86"], ["curso", "En curso", "#D97A22"], ["mapa", "Mapas", "#E9826A"], ["reporte", "Reportes", "#2F6B47"]];
  var CMB_ICO = {
    decidir: '<path d="M9.3 9.2a2.8 2.8 0 1 1 3.9 2.6c-.7.3-1.2.9-1.2 1.7v.5"/><path d="M12 17.3v.2"/>',
    prueba: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    proyecto: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    noti: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    curso: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5"/>',
    mapa: '<path d="M9 4.5l-5 2v13l5-2 6 2 5-2v-13l-5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
    reporte: '<path d="M5 19.5V11M10 19.5V5M15 19.5v-6M20 19.5V8"/>',
    lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'
  };
  var CMB_VISTAS = { temas: "Temas", tareas: "Tareas", pruebas: "Pruebas", mapas: "Mapas", reportes: "Reportes" };
  var CMB = { on: false, q: "", tipo: "", alc: "todo", vista: "", sel: 0, pedido: false, filas: [], oculto: false, y: 0, sube: 0, hj: null };
  /* Puro: el texto sin tildes y en minúsculas (s) y, por cada letra, de qué letra del original sale (m: para resaltar). */
  function cmbPlano(t) {
    t = String(t == null ? "" : t); var s = "", m = [];
    for (var i = 0; i < t.length; i++) {
      var n = t.charAt(i).toLowerCase(); try { n = n.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch (e) {}
      for (var j = 0; j < n.length; j++) { s += n.charAt(j); m.push(i); }
    }
    return { s: s, m: m };
  }
  function cmbPalabras(q) { return cmbPlano(q).s.split(/\s+/).filter(Boolean); }
  /* Puro: el texto original en trozos [texto, coincide], con cada palabra de la búsqueda marcada donde aparece. */
  function cmbTrozos(t, pal) {
    t = String(t == null ? "" : t); var P = cmbPlano(t), marca = [], out = [];
    (pal || []).forEach(function (w) {
      if (!w) return;
      for (var i = P.s.indexOf(w); i >= 0; i = P.s.indexOf(w, i + w.length)) { var fin = P.m[i + w.length - 1]; for (var k = P.m[i]; k <= fin; k++) marca[k] = 1; while (fin + 1 < t.length && /[̀-ͯ]/.test(t.charAt(fin + 1))) marca[++fin] = 1; }
    });
    for (var i = 0; i < t.length; i++) { var on = !!marca[i], u = out[out.length - 1]; if (u && u[1] === on) u[0] += t.charAt(i); else out.push([t.charAt(i), on]); }
    return out;
  }
  /* Puro: todo lo que el Centro de mando tiene, en una sola forma para buscar: { t (tipo de CMB_TIPOS), id, titulo, sub,
     mas (más texto donde buscar), ts, k (proyecto), en (las vistas donde vive) } más lo de su pestaña: x (de pvJuntar),
     h (de Pruebas), ref (de Mapas o Reportes). o = { D, noti, cola, prHist, mapas, reportes }; la copia del teléfono no
     entra (sin ids ni textos, no se abre). */
  function cmbFuentes(o) {
    o = o || {}; var D = o.D || {}, L = [], TT = { temas: 1, tareas: 1 }, nom = {}, por = {}, orden = [], pr = {};
    (D.proyectos || []).forEach(function (z) { nom[z.k] = z.n; });
    var J = pvJuntar(D, o.noti || [], o.cola || []).filter(function (x) { return !(x.p && x.p.copia) && x.titulo; });
    J.forEach(function (x) { var r = x.p && x.p.ruta; if (r && r.k && !nom[r.k] && r.proyecto) nom[r.k] = r.proyecto; });
    var nombre = function (k) { return nom[k] || "Sin proyecto"; };
    J.forEach(function (x) {
      var t = { decidir: "decidir", probar: "prueba", leer: "noti", curso: "curso" }[x.tipo], p = x.p || {};
      var it = { t: t, id: x.id, titulo: String(x.titulo), sub: nombre(x.k) + (x.proyecto ? " › " + x.proyecto : ""), ts: x.ts || 0, k: x.k, x: x,
        mas: [p.resumen, p.texto !== x.titulo ? p.texto : "", p.linea, p.etiqueta].filter(function (z) { return typeof z === "string" && z; }).join(" "),
        en: t === "prueba" ? { temas: 1, tareas: 1, pruebas: 1 } : TT };
      if (t === "prueba") pr[x.id] = it;
      L.push(it);
      var g = por[x.k]; if (!g) { g = por[x.k] = { n: 0, subs: [] }; orden.push(x.k); }
      g.n++; if (x.proyecto && g.subs.indexOf(x.proyecto) < 0) g.subs.push(x.proyecto);
    });
    /* Proyectos y subproyectos: los mismos de Temas (los que tienen algo) */
    orden.forEach(function (k) {
      var g = por[k], nm = nombre(k);
      L.push({ t: "proyecto", id: "p:" + k, titulo: nm, sub: (g.n === 1 ? "1 cosa" : g.n + " cosas") + (g.subs.length ? " · " + g.subs.join(", ") : ""), ts: 0, k: k, en: TT });
      g.subs.forEach(function (s) { L.push({ t: "proyecto", id: "p:" + k + "›" + s, titulo: s, sub: nm, ts: 0, k: k, sp: s, en: TT }); });
    });
    var H = o.prHist;
    if (H && H.ok && !H.copia) {
      var tn = {}; (H.tipos || []).forEach(function (z) { tn[z.k] = z.n; });
      (H.lista || []).concat(H.archivo || []).forEach(function (x) {
        if (!x || x.copia || !x.id) return;
        if (pr[x.id]) { pr[x.id].h = x; return; }   // la misma prueba que ya está en Probar: una sola fila
        L.push({ t: "prueba", id: String(x.id), titulo: String(x.titulo || "Prueba"), sub: [x.proyecto, tn[x.tipo]].filter(Boolean).join(" · "), mas: x.linea || "", ts: x.desde || x.ts || 0, en: { pruebas: 1 }, h: x });
      });
    }
    var M = o.mapas;
    if (M && M.ok && !M.copia) (M.mapas || []).forEach(function (x) { if (x && x.id && !x.copia) L.push({ t: "mapa", id: "m:" + x.id, titulo: String(x.titulo || "Mapa"), sub: x.esfera || "", mas: x.resumen || "", ts: 0, en: { mapas: 1 }, ref: x }); });
    var R = o.reportes;
    if (R && R.ok) (R.reportes || []).forEach(function (x) { if (x && x.id) L.push({ t: "reporte", id: "r:" + x.id, titulo: String(x.titulo || "Reporte"), sub: (x.proyecto || "Otro") + " › " + (x.tema || "General"), mas: x.linea || "", ts: x.ultima || 0, en: { reportes: 1 }, ref: x }); });
    return L;
  }
  /* Puro: los resultados de q, agrupados por tipo en el orden de CMB_TIPOS: [{ k, n, items }]. o = { tipo (solo ese tipo),
     alcance ("todo" o la vista donde estabas: solo lo que vive en ella) }. Cada palabra tiene que estar en el título, la
     línea de abajo o su texto; primero lo que empieza con la búsqueda, luego lo que la tiene en el título, luego lo demás;
     y en cada uno, lo más nuevo primero. Sin palabras ni tipo, nada. */
  function cmbBuscar(q, items, o) {
    o = o || {}; var pal = cmbPalabras(q), G = {};
    if (!pal.length && !o.tipo) return [];
    (items || []).forEach(function (x) {
      if (o.tipo && x.t !== o.tipo) return;
      if (o.alcance && o.alcance !== "todo" && !(x.en && x.en[o.alcance])) return;
      var tit = cmbPlano(x.titulo).s, todo = tit + " \n " + cmbPlano(x.sub).s + " \n " + cmbPlano(x.mas).s;
      if (!pal.every(function (w) { return todo.indexOf(w) >= 0; })) return;
      var r = !pal.length ? 1 : pal.every(function (w) { return tit.indexOf(w) >= 0; }) ? (tit.indexOf(pal[0]) === 0 ? 0 : 1) : 2;
      (G[x.t] || (G[x.t] = [])).push({ x: x, r: r });
    });
    return CMB_TIPOS.filter(function (t) { return G[t[0]]; }).map(function (t) {
      return { k: t[0], n: t[1], items: G[t[0]].sort(function (a, b) { return (a.r - b.r) || ((b.x.ts || 0) - (a.x.ts || 0)); }).map(function (z) { return z.x; }) };
    });
  }
  /* Tocar un resultado = tocar su fila en su pestaña. Lo que vive dentro de Temas o Tareas (Decidir, un proyecto, una
     notificación, una prueba que no se prueba) cierra la búsqueda y se abre ahí; lo que se abre encima (la prueba guiada,
     un prototipo, un mapa, un reporte, un pedido en curso) deja la búsqueda como estaba, como en Archivos. */
  function cmbAbrir(it) {
    if (!it) return;
    cmbRecordar(CMB.q);
    var x = it.x;
    if (it.t === "prueba") {
      if (it.h && (CMB.vista === "pruebas" || !x || x.p.estado !== "por probar")) { phAbrir(it.h); return; }   // como su fila en Pruebas
      if (x.p.estado === "por probar") { revMarcar([x.id]); pruebaAbrir(x.p); return; }   // como su fila en Temas
    }
    if (it.t === "curso") { if (cfg.cola && cfg.cola.abrir) cfg.cola.abrir(x.id); return; }
    if (it.t === "mapa") { cfg.mapas.abrir(it.ref.id); return; }
    if (it.t === "reporte") { if (!it.ref.fijo) revMarcar(["rep:" + it.ref.id]); cfg.reportes.abrir(it.ref.abrir); return; }
    cmbSalir();
    PV.apag = {}; PV.entrar = true;
    if (PV.vista !== "temas" && PV.vista !== "tareas") PV.vista = pvVistaGuardada();
    if (it.t === "decidir") { revMarcar([x.id]); PV.dec = x.id; pendLista(); pvArriba(); return; }
    PV.dec = null;
    if (it.t === "proyecto") { PV.vista = "temas"; PV.esfera = it.k; pendLista(); pvArriba(); if (it.sp) cmbMostrar("data-sub", it.sp); return; }
    if (it.t === "noti") { revMarcar([x.id]); PV.abierto = x.id; }
    if (PV.vista === "temas") PV.esfera = x.k;   // en Temas vive dentro de su proyecto; en Tareas, en su lista
    pendLista(); pvArriba();
    cmbMostrar("data-id", x.id, it.t === "prueba");
  }
  /* Lo abierto, a la vista y marcado un momento (.san-visto) */
  function cmbMostrar(atr, v, abre) {
    var l = E.ov && E.ov.querySelector(".san-pend:not(.san-noti) .san-pend-l"); if (!l) return;
    var el = [].filter.call(l.querySelectorAll("[" + atr + "]"), function (z) { return z.getAttribute(atr) === String(v); })[0]; if (!el) return;
    if (abre) el.classList.add("abierta");
    try { el.scrollIntoView({ block: "center", behavior: quieto() ? "auto" : "smooth" }); } catch (e) { el.scrollIntoView(); }
    el.classList.add("san-visto"); setTimeout(function () { el.classList.remove("san-visto"); }, 1600);   // la marca dura 1,6 s
  }
  function cmbRecientes() { try { var l = JSON.parse(localStorage.getItem("sa_cmb_recientes") || "[]"); return Array.isArray(l) ? l.filter(function (s) { return typeof s === "string" && s; }).slice(0, 8) : []; } catch (e) { return []; } }
  function cmbGuardar(l) { try { localStorage.setItem("sa_cmb_recientes", JSON.stringify(l.slice(0, 8))); } catch (e) {} }
  function cmbRecordar(q) { q = String(q || "").replace(/\s+/g, " ").trim(); if (q.length < 2) return; var p = cmbPlano(q).s; cmbGuardar([q].concat(cmbRecientes().filter(function (s) { return cmbPlano(s).s !== p; }))); }
  function cmbOlvidar(q) { cmbGuardar(q == null ? [] : cmbRecientes().filter(function (s) { return s !== q; })); }
  /* Los tipos que esta página tiene (las Sugerencias) y lo que hay para buscar, de lo ya cargado */
  function cmbHay() { return { decidir: 1, prueba: !!(cfg.pruebas || phHay()), proyecto: 1, noti: notiUnida(), curso: !!cfg.cola, mapa: mapHay(), reporte: repHay() }; }
  function cmbDatos() {
    var D = AL.pendData || {}; if (D.pruebas && !cfg.pruebas) D = Object.assign({}, D, { pruebas: null });
    return cmbFuentes({ D: D, noti: notiUnida() ? notiTodas() : [], cola: cfg.cola ? pvCola() : [], prHist: phHay() ? AL.prHist : null, mapas: mapHay() ? AL.mapas : null, reportes: repHay() ? AL.reportes : null });
  }
  function cmbHtml() {
    return '<div class="san-cmb" role="search"><div class="san-cmb-fila"><label class="san-cmb-campo">' + svg(CMB_ICO.lupa, 17) +
      '<span class="san-cmb-ficha" hidden><span></span><button type="button" aria-label="Quitar el tipo">' + svg('<path d="M7 7l10 10M17 7L7 17"/>', 12) + '</button></span>' +
      '<input type="search" placeholder="Buscar" aria-label="Buscar en el Centro de mando" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
      '<button type="button" class="san-cmb-borra" aria-label="Borrar la búsqueda" hidden>' + svg('<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M9 9l6 6M15 9l-6 6" stroke="#fff"/>', 17) + '</button></label>' +
      '<button type="button" class="san-cmb-cancela" tabindex="-1">Cancelar</button></div>' +
      '<div class="san-seg san-cmb-alc" role="tablist" aria-label="Dónde buscar" hidden><button type="button" role="tab" data-alc="todo">Todo</button><button type="button" role="tab" data-alc="vista"></button></div></div>';
  }
  function cmbInp() { return CMB.hj && CMB.hj.querySelector(".san-cmb input"); }
  function cmbPreparar(hj) {
    if (!hj) return; CMB.hj = hj;
    var caja = hj.querySelector(".san-cmb"), inp = caja.querySelector("input"), lst = hj.querySelector(".san-pend-l"), r = hj.querySelector(".san-cmb-r");
    inp.addEventListener("focus", cmbEntrar);
    inp.addEventListener("input", function () { CMB.q = inp.value; CMB.sel = 0; cmbPintar(); });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (CMB.q || CMB.tipo) { CMB.q = inp.value = ""; CMB.tipo = ""; cmbPintar(); } else cmbSalir(); return; }
      if (e.key === "Backspace" && !inp.value && CMB.tipo) { CMB.tipo = ""; cmbPintar(); return; }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!CMB.filas.length) return; e.preventDefault(); cmbSel(CMB.sel + (e.key === "ArrowDown" ? 1 : -1), true); return; }
      if (e.key === "Enter") { e.preventDefault(); var f = CMB.filas[CMB.sel] || CMB.filas[0]; if (f) cmbAbrir(f.it); else { cmbRecordar(CMB.q); inp.blur(); } }
    });
    var quieto0 = function (b) { b.addEventListener("pointerdown", function (e) { e.preventDefault(); }); };   // tocarlo no le quita el teclado al campo
    var borra = caja.querySelector(".san-cmb-borra"); quieto0(borra);
    borra.onclick = function () { CMB.q = inp.value = ""; CMB.tipo = ""; CMB.sel = 0; cmbPintar(); try { inp.focus(); } catch (e) {} };
    var fx = caja.querySelector(".san-cmb-ficha button"); quieto0(fx);
    fx.onclick = function () { CMB.tipo = ""; CMB.sel = 0; cmbPintar(); try { inp.focus(); } catch (e) {} };
    caja.querySelector(".san-cmb-cancela").onclick = function () { cmbSalir(); };
    [].forEach.call(caja.querySelectorAll(".san-cmb-alc button"), function (b) { quieto0(b); b.onclick = function () { CMB.alc = b.getAttribute("data-alc"); CMB.sel = 0; cmbPintar(); }; });
    /* Al bajar la lista el campo se esconde; al volver a subir (o arriba del todo) se asoma. Mientras buscas, queda fijo. */
    lst.addEventListener("scroll", function () {
      if (CMB.on) return;
      var y = lst.scrollTop, dy = y - CMB.y; CMB.y = y; CMB.sube = dy < 0 ? CMB.sube - dy : 0;
      var o = y < 8 || CMB.sube > 36 ? false : y > 48 && dy > 0 ? true : CMB.oculto;
      if (o !== CMB.oculto) { CMB.oculto = o; caja.classList.toggle("oculto", o); }
    }, { passive: true });
    r.addEventListener("touchmove", function () { if (d.activeElement === inp) inp.blur(); }, { passive: true });   // como en Archivos: deslizar los resultados baja el teclado
    /* Modo escritorio: ⌘F (o Ctrl F) o / enfoca el buscador con el Centro de mando abierto */
    d.addEventListener("keydown", function (e) {
      if (!E.ov || !E.ov.classList.contains("pend") || E.ov.classList.contains("chat")) return;
      var m = d.documentElement.getAttribute("data-modo"); if (m && m !== "escritorio") return;
      var a = d.activeElement, escribe = a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.nodeName));
      if (((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === "f" || e.key === "F")) || (e.key === "/" && !escribe && !e.metaKey && !e.ctrlKey && !e.altKey)) { e.preventDefault(); cmbFoco(); }
    });
  }
  function cmbFoco() { var inp = cmbInp(); if (!inp) return; CMB.oculto = false; inp.closest(".san-cmb").classList.remove("oculto"); try { inp.focus(); inp.select(); } catch (e) {} }
  function cmbEntrar() {
    if (CMB.on || !CMB.hj) return;
    CMB.on = true; CMB.vista = PV.vista; CMB.alc = "todo"; CMB.sel = 0; CMB.oculto = false;
    CMB.hj.querySelector(".san-cmb").classList.remove("oculto"); CMB.hj.classList.add("cmb-on");
    if (!CMB.pedido) {   // lo que una pestaña carga aparte, una vez, con su acción de siempre
      CMB.pedido = true;
      if (phHay() && !(AL.prHist && AL.prHist.ok && !AL.prHist.copia && !AL.prHist.parcial)) phTodo();
      if (mapHay() && !(AL.mapas && AL.mapas.ok && !AL.mapas.copia)) mapCargar();
      if (repHay() && !(AL.reportes && AL.reportes.ok)) repCargar();
    }
    cmbPintar();
  }
  function cmbSalir() {
    if (!CMB.hj) return;
    var inp = cmbInp(), r = CMB.hj.querySelector(".san-cmb-r");
    CMB.on = false; CMB.q = ""; CMB.tipo = ""; CMB.sel = 0; CMB.filas = [];
    if (inp) { inp.value = ""; if (d.activeElement === inp) inp.blur(); }
    CMB.hj.classList.remove("cmb-on"); if (r) r.innerHTML = "";
    cmbCampo();
  }
  function cmbAlDia() { if (CMB.on) cmbPintar(); }
  /* El campo según el estado: la ficha del tipo, la × de borrar y el alcance (Todo · la pestaña) */
  function cmbCampo() {
    var caja = CMB.hj && CMB.hj.querySelector(".san-cmb"); if (!caja) return;
    var t = CMB_TIPOS.filter(function (z) { return z[0] === CMB.tipo; })[0], fi = caja.querySelector(".san-cmb-ficha");
    fi.hidden = !t; if (t) fi.firstChild.textContent = t[1];
    caja.querySelector(".san-cmb-borra").hidden = !(CMB.q || CMB.tipo);
    
    var al = caja.querySelector(".san-cmb-alc"), vn = CMB_VISTAS[CMB.vista];
    al.hidden = !(CMB.on && (cmbPalabras(CMB.q).length || CMB.tipo) && vn);
    if (vn) al.lastChild.textContent = vn;
    [].forEach.call(al.children, function (b) { var on = b.getAttribute("data-alc") === CMB.alc; b.className = on ? "on" : ""; b.setAttribute("aria-selected", String(on)); });
  }
  function cmbPintar() {
    var r = CMB.hj && CMB.hj.querySelector(".san-cmb-r"); if (!r || !CMB.on) return;
    cmbCampo();
    var antes = CMB.filas[CMB.sel] && CMB.filas[CMB.sel].it.id;
    r.innerHTML = ""; CMB.filas = [];
    var pal = cmbPalabras(CMB.q);
    if (!pal.length && !CMB.tipo) { cmbInicio(r); return; }
    var G = cmbBuscar(CMB.q, cmbDatos(), { tipo: CMB.tipo, alcance: CMB.alc === "vista" ? CMB.vista : "todo" });
    var trae = [phHay() && (PV.phCargando || !(AL.prHist && AL.prHist.ok)) ? "Pruebas" : "", mapHay() && (PV.mapCargando || !(AL.mapas && AL.mapas.ok)) ? "Mapas" : "", repHay() && (PV.repCargando || !(AL.reportes && AL.reportes.ok)) ? "Reportes" : ""].filter(Boolean);
    if (!G.length) {
      var v = pvEl("div", "san-pend-v san-cmb-nada"), qq = CMB.q.trim();
      v.appendChild(pvEl("b", "", "Sin resultados"));
      v.appendChild(pvEl("span", "", qq ? "Nada coincide con «" + qq + "»" + (CMB.tipo || CMB.alc !== "todo" ? " aquí." : ".") : "No hay nada de este tipo."));
      if (CMB.alc !== "todo" || CMB.tipo) { var en = pvEl("button", "san-prh-otra", "Buscar en todo"); en.type = "button"; en.onclick = function () { CMB.alc = "todo"; CMB.tipo = ""; cmbPintar(); }; v.appendChild(en); }
      r.appendChild(v);
    } else {
      var grid = pvEl("div", "san-pv-g"); grid.setAttribute("data-pv", "buscar");
      G.forEach(function (g) {
        var t = CMB_TIPOS.filter(function (z) { return z[0] === g.k; })[0], c = pvEl("div", "san-pv-card san-vidrio san-cmb-g"); c.setAttribute("data-col", "2"); c.setAttribute("data-tipo", g.k);
        pvCabeza(c, g.n, t[2], g.items.length);
        g.items.slice(0, 40).forEach(function (it) { c.appendChild(cmbFila(it, pal)); });
        if (g.items.length > 40) c.appendChild(pvEl("div", "san-pv-mas", "y " + (g.items.length - 40) + " más: escribe otra palabra para afinar"));
        grid.appendChild(c);
      });
      r.appendChild(grid);
    }
    if (trae.length) r.appendChild(pvEl("p", "san-cmb-nota", "Trayendo " + trae.join(" y ") + "…"));
    var i = 0; CMB.filas.forEach(function (f, j) { if (f.it.id === antes) i = j; }); cmbSel(i, false);
  }
  function cmbSel(i, ver) {
    if (!CMB.filas.length) { CMB.sel = 0; return; }
    CMB.sel = Math.max(0, Math.min(CMB.filas.length - 1, i));
    var esc = d.documentElement.getAttribute("data-modo") === "escritorio";   // la fila elegida solo se marca con teclado
    CMB.filas.forEach(function (f, j) { f.b.classList.toggle("sel", esc && j === CMB.sel); });
    if (ver) { var b = CMB.filas[CMB.sel].b; b.classList.add("sel"); try { b.scrollIntoView({ block: "nearest" }); } catch (e) {} }
  }
  /* Puro: si alguna palabra está solo en el texto de adentro (mas), un trozo corto de ese texto alrededor de ella; si no, "". */
  function cmbExtracto(it, pal) {
    var vis = cmbPlano((it.titulo || "") + " \n " + (it.sub || "")).s, P = cmbPlano(it.mas || "");
    var w = (pal || []).filter(function (x) { return vis.indexOf(x) < 0 && P.s.indexOf(x) >= 0; })[0]; if (!w) return "";
    var t = String(it.mas), i = P.m[P.s.indexOf(w)], a = Math.max(0, i - 30), b = Math.min(t.length, i + w.length + 60);
    return (a ? "…" : "") + t.slice(a, b).replace(/\s+/g, " ").trim() + (b < t.length ? "…" : "");
  }
  function cmbResalta(el, t, pal) { cmbTrozos(t, pal).forEach(function (z) { el.appendChild(z[1] ? pvEl("mark", "", z[0]) : d.createTextNode(z[0])); }); return el; }
  function cmbFila(it, pal) {
    var t = CMB_TIPOS.filter(function (z) { return z[0] === it.t; })[0], b = pvEl("button", "san-cmb-f"); b.type = "button"; b.setAttribute("data-id", it.id); b.setAttribute("data-tipo", it.t);
    var ic = pvEl("span", "san-cmb-ic"); ic.style.setProperty("--k", t[2]); ic.innerHTML = svg(CMB_ICO[it.t], 16); b.appendChild(ic);
    var dv = pvEl("div"); dv.appendChild(cmbResalta(pvEl("b"), it.titulo, pal));
    var sub = [it.sub, it.ts ? pvHace(it.ts) : ""].filter(Boolean).join(" · "); if (sub) dv.appendChild(cmbResalta(pvEl("em"), sub, pal));
    var ex = cmbExtracto(it, pal); if (ex) dv.appendChild(cmbResalta(pvEl("small"), ex, pal));   // lo que coincide en su texto, a la vista
    b.appendChild(dv); b.appendChild(pvEl("span", "ir", "›"));
    b.onclick = function () { tocado(b); cmbAbrir(it); };
    CMB.filas.push({ b: b, it: it });
    return b;
  }
  /* Antes de escribir: Recientes y Sugerencias */
  function cmbInicio(r) {
    var rec = cmbRecientes(), inp = cmbInp();
    if (rec.length) {
      var h = pvEl("div", "san-cmb-h"); h.appendChild(pvEl("b", "", "Recientes"));
      var br = pvEl("button", "", "Borrar"); br.type = "button"; br.onclick = function () { cmbOlvidar(null); cmbPintar(); }; h.appendChild(br); r.appendChild(h);
      var c = pvEl("div", "san-pv-card san-vidrio san-cmb-rec"); c.setAttribute("data-cmb", "recientes");
      rec.forEach(function (q) {
        var f = pvEl("div", "san-cmb-rf"), b = pvEl("button", "san-cmb-rq"); b.type = "button"; b.innerHTML = svg(CMB_ICO.reloj, 16); b.appendChild(pvEl("span", "", q));
        b.onclick = function () { CMB.q = q; if (inp) inp.value = q; CMB.sel = 0; cmbPintar(); };
        var x = pvEl("button", "san-cmb-rx"); x.type = "button"; x.setAttribute("aria-label", "Quitar «" + q + "» de Recientes"); x.innerHTML = svg('<path d="M7 7l10 10M17 7L7 17"/>', 14);
        x.onclick = function () { cmbOlvidar(q); cmbPintar(); };
        f.appendChild(b); f.appendChild(x); c.appendChild(f);
      });
      r.appendChild(c);
    }
    var hay = cmbHay(), tipos = CMB_TIPOS.filter(function (t) { return hay[t[0]]; });
    var h2 = pvEl("div", "san-cmb-h"); h2.appendChild(pvEl("b", "", "Sugerencias")); r.appendChild(h2);
    var sg = pvEl("div", "san-cmb-sug"); sg.setAttribute("data-cmb", "sugerencias");
    tipos.forEach(function (t) {
      var b = pvEl("button", "san-cmb-ch"); b.type = "button"; b.setAttribute("data-tipo", t[0]);
      var ic = pvEl("span", "san-cmb-ic"); ic.style.setProperty("--k", t[2]); ic.innerHTML = svg(CMB_ICO[t[0]], 15); b.appendChild(ic); b.appendChild(d.createTextNode(t[1]));
      b.onclick = function () { tocado(b); CMB.tipo = t[0]; CMB.sel = 0; cmbPintar(); if (inp && d.documentElement.getAttribute("data-modo") === "escritorio") try { inp.focus(); } catch (e) {} };
      sg.appendChild(b);
    });
    r.appendChild(sg);
  }
  function pendNoti(l) {
    if (!AL.notiVistoAntes || AL.notiTabVista !== true) AL.notiVistoAntes = notiVisto();
    AL.notiTabVista = true; notiMarcar();
    var c = d.createElement("div"); c.className = "san-noti-l"; c.style.display = "contents"; l.appendChild(c); notiLista(c);
    setTimeout(function () { var bd = E.pb && E.pb.querySelector(".san-badge"); if (bd) { var n = (AL.pend || []).length; bd.textContent = n ? (n > 9 ? "9+" : String(n)) : ""; } avisoDatos(); }, 0);
  }
  function pendLista() {
    if (AL.pendTab !== "noti") AL.notiTabVista = false;
    if (notiUnida() && AL.pendTab === "noti" && AL.pendCargado && !AL.pendData) { var ln = E.ov.querySelector(".san-pend:not(.san-noti) .san-pend-l"); ln.innerHTML = ""; pendPestanas(ln, AL.pendData); pendNoti(ln); return; }
    if (!AL.pendCargado) { var lq = E.ov.querySelector(".san-pend:not(.san-noti) .san-pend-l"); lq.innerHTML = ""; esqueleto(lq, true); return; }
    if (AL.pendData) { var lz = E.ov.querySelector(".san-pend:not(.san-noti) .san-pend-l"), st = lz.scrollTop; AL.pendAb = {}; Array.prototype.forEach.call(lz.querySelectorAll(".san-pc.abierta,.san-prw.abierta"), function (x) { AL.pendAb[x.getAttribute("data-id")] = 1; }); lz.innerHTML = ""; fotoAviso(lz, AL.pendFoto); pendTemas(lz, AL.pendData); lz.scrollTop = st; return; }
    var l = E.ov.querySelector(".san-pend:not(.san-noti) .san-pend-l"), abiertas = {}; Array.prototype.forEach.call(l.querySelectorAll(".san-pc.abierta"), function (x) { abiertas[x.getAttribute("data-id")] = 1; });
    l.innerHTML = ""; if (notiUnida()) pendPestanas(l, null);
    if (!(AL.pend || []).length) { var v = d.createElement("div"); v.className = "san-pend-v"; v.textContent = "Todo al día."; l.appendChild(v); return; }
    AL.pend.forEach(function (p) {
      var c = d.createElement("div"); c.className = "san-pc" + (abiertas[p.id] ? " abierta" : ""); c.setAttribute("data-id", p.id);
      var t = d.createElement("button"); t.type = "button";
      var tt = d.createElement("span"); tt.className = "tt"; var b = d.createElement("b"); b.textContent = p.titulo; var em = d.createElement("em"); em.textContent = (p.fecha ? p.fecha + " · " : "") + (p.resumen || "");
      tt.appendChild(b); tt.appendChild(em); var ch = d.createElement("span"); ch.className = "san-chip " + p.estado; ch.textContent = PEND_TX[p.estado] || p.estado;
      t.appendChild(tt); t.appendChild(ch); t.onclick = function () { c.classList.toggle("abierta"); };
      c.className += " " + p.estado;
      var cu = d.createElement("div"); cu.className = "cu";
      /* Lo que Juan tiene que hacer, en pasos de una línea (Alma ya lo tradujo de lo que dijo Claude) */
      if (p.pregunta) { var pq = d.createElement("div"); pq.className = "pq"; pq.textContent = "Claudio te pregunta: " + p.pregunta; cu.appendChild(pq); }
      if ((p.pasos || []).length) { var ol = d.createElement("ol"); p.pasos.forEach(function (x) { var li = d.createElement("li"); li.textContent = x; ol.appendChild(li); }); cu.appendChild(ol); }
      else if (p.instrucciones) { var pi = d.createElement("p"); pi.textContent = p.instrucciones; cu.appendChild(pi); }
      var bt = d.createElement("div"); bt.className = "bt";
      /* «Unir» sin entrar a GitHub: el Hub lo une con la llave de Conexiones y la lista lo sigue mientras se publica */
      if (cfg.pendientes.unir) (p.unir || []).forEach(function (u, i) { var x = d.createElement("button"); x.type = "button"; x.textContent = p.unir.length > 1 ? "Unir " + (i + 1) : "Unir";
        x.onclick = function () { x.disabled = true; x.textContent = "Uniendo…";
          Promise.resolve(cfg.pendientes.unir(u)).then(function (r) {
            var no = r && r.no_unidos && r.no_unidos[0];
            if (r && r.ok) { p.estado = "publicando"; p.resumen = "Ya lo uniste. GitHub lo está publicando."; p.unir = []; pendLista(); setTimeout(pendCargar, 4000); }
            else { x.disabled = false; x.textContent = "Unir"; var er = d.createElement("p"); er.className = "pq"; er.textContent = (no && no.error) || (r && r.error) || "No se pudo unir."; cu.insertBefore(er, bt); }
          }, function () { x.disabled = false; x.textContent = "Unir"; }); };
        bt.appendChild(x); });
      (p.enlaces || []).forEach(function (u, i) { var x = d.createElement("button"); x.type = "button"; if ((p.unir || []).length) x.className = "sec"; x.textContent = (p.enlaces.length > 1 ? "Ver cambio " + (i + 1) : "Ver cambio"); x.onclick = function () { w.open(u, "_blank", "noopener"); }; bt.appendChild(x); });
      if (cfg.pendientes.hecho && !p.pr) { var hx = d.createElement("button"); hx.type = "button"; hx.className = "sec"; hx.textContent = "Ya lo hice";
        hx.onclick = function () { AL.pend = AL.pend.filter(function (q) { return q.id !== p.id; }); pendPintar(); pendLista(); try { cfg.pendientes.hecho(p.id); } catch (e) {} }; bt.appendChild(hx); }
      cu.appendChild(bt);
      if (p.original) { var og = d.createElement("details"); og.className = "og"; var sm = d.createElement("summary"); sm.textContent = "Lo que dijo Claudio"; var po = d.createElement("p"); po.textContent = p.original; og.appendChild(sm); og.appendChild(po); cu.appendChild(og); }
      c.appendChild(t);
      if (p.estado === "publicando") { var pg = d.createElement("div"); pg.className = "san-prog"; var pi2 = d.createElement("i"); pi2.style.width = Math.max(8, Math.round((p.progreso || 0) * 100)) + "%"; pg.appendChild(pi2); c.appendChild(pg); }
      c.appendChild(cu); l.appendChild(c);
    });
  }
  /* La roca nunca se tapa (Juan, 4-dic-2026: «en cualquier pantalla… siempre tiene que estar el botón roca de Alma presente
     y visible… nunca tapa al botón roca»). Con Pendientes o Notificaciones abiertas, la roca va a su ranura del encabezado
     (.san-pv-roca, junto a cerrar), al tamaño de la Bandeja (ROCA.tamanos.bandeja), y queda encima de la hoja (z-index) y
     tocable: un toque cierra la hoja y la roca vuelve a su lugar. Nunca cambia de tamaño mientras se mueve: al abrir se
     achica en su lugar y después viaja; al cerrar viaja chica y crece ya en su lugar (rocaHoja). */
  function rocaEnHoja() { return !!(E.ov && !AL.chat && /(^|\s)(pend|noti)(\s|$)/.test(E.ov.className)); }
  function rocaHojaPt() {
    if (!rocaEnHoja()) return null;
    var hj = E.ov.querySelector(E.ov.classList.contains("pend") ? ".san-pend:not(.san-noti)" : ".san-noti"), r = hj && hj.querySelector(".san-pv-roca");
    if (!r) return null;
    var a = r.getBoundingClientRect(), b = hj.getBoundingClientRect();   // sin el corrimiento de la hoja mientras entra (inset: 0)
    return a.width ? { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, s: RT.bandeja } : null;
  }
  function rocaCasa() { return AL.escPos && !AL.on ? escPosPt() : stoneTarget(); }
  function rocaHoja(on) {
    if (!E.stone || !AL.vis || stoneDrag) return;
    viajeReset(); var R = RS.inicio;
    if (on) { aX.to(aX.x, R[0], R[1]); aY.to(aY.x, R[0], R[1]); aS.to(RT.bandeja, R[0], R[2]);
      alReposo([aS], function () { var t = rocaHojaPt(); if (t) piedraPorLinea({ x: t.x, y: t.y, s: aS.t }, R, R[2]); }); return; }
    var c = rocaCasa(); piedraPorLinea({ x: c.x, y: c.y, s: aS.x }, R, R[2]);
    alReposo([aX, aY], function () { if (!rocaEnHoja()) aS.to(rocaCasa().s, R[0], R[2]); }, 2400);
  }
  function stoneTarget() { if (TP.hueco && TP.pt) return TP.pt;   // en el hueco de una hoja (la prueba), aunque Pendientes siga abierta debajo
    var rh = rocaHojaPt(); if (rh) return rh; if (AL.chat) { var sb = E.ov && E.ov.querySelector(".san-send"), rb = sb && sb.getBoundingClientRect(); if (rb && rb.width) return { x: rb.left + rb.width / 2, y: rb.top + rb.height / 2, s: RT.chat }; return { x: VW() - 40, y: VH() - 44, s: RT.chat }; }   // el tamaño «chat» + su anillo = la roca encajada del Hub en un botón de 46
    if (TP.pt) return TP.pt;   // una hoja encima: su esquina libre, al tamaño botón (tapaEmpieza)
    var vj = viajePt(); if (vj) return vj;   // de viaje por la línea (rocaSiguiente): su lugar, al tamaño botón
    return stoneCasa(); }
  /* La casa de la roca en la pantalla de Alma: al centro (o donde la ponga la página con SANav.escena), a su tamaño. */
  /* El inicio acostado (Juan, 11-dic-2026: «la versión horizontal del teléfono debe ser una versión adaptada del iPad
     horizontal… Alma más chica según la altura disponible, botones a un lado de Alma sin encimarse»): la página puede dar
     la casa de Alma (SANav.casa(fn): fn(ROCA.tamanos.inicio) → { x, y, s } en px, o null para la de siempre). Solo sin un lugar pedido
     (escena con x, y o s). Decisión 037 (docs/decisiones/037-giro-sin-cortes.md) */
  var CASA = { fn: null };
  function casaPagina() { if (!CASA.fn) return null; var c = null; try { c = CASA.fn(RT.inicio); } catch (e) { c = null; } return c && isFinite(c.x) && isFinite(c.y) && c.s > 0 ? { x: c.x, y: c.y, s: c.s } : null; }
  function stoneCasa() { var eo = AL.esc ? AL.escO : null, TI = RT.inicio, cp = AL.esc && !eo ? casaPagina() : null; if (cp) return cp; return { x: VW() * (eo && eo.x || ROCA.anclas.inicio[0]), y: VH() * (eo && eo.y || ROCA.anclas.inicio[1]), s: Math.min(VW() * TI.ancho, VH() * TI.alto, eo && eo.s || TI.max) }; }
  /* El espacio fijo de los subtítulos (rocaSubZona): en la llamada con la roca grande al centro, la capa lleva la clase
     san-sub y sus medidas (--san-pie, --san-sub-alto); solo se escriben cuando cambian. Con la roca en una esquina, arriba
     chica (la tarjeta de la llamada) o en el chat, lo de debajo de la roca se acomoda como siempre. */
  var SUB = { aire: 12, botones: 88, hueco: 16, bajo: 10, renglon: 64, max: 92 }, subK = "";
  function subLugar() {
    if (!E.ov) return;
    var c = stoneCasa(), on = !!(AL.on && !AL.chat && !AL.min && E.ov.classList.contains("on") && c.s >= RT.inicio.min * .9 && Math.abs(c.x - VW() / 2) < 2);
    var z = on ? rocaSubZona(c, areaSegura(), ROCA, SUB) : null, k = z ? z.pie + "|" + z.alto + "|" + z.chica : "";
    if (k === subK) return; subK = k;
    E.ov.classList.toggle("san-sub", !!z); E.ov.classList.toggle("san-sub-chica", !!(z && z.chica));
    if (z) { E.ov.style.setProperty("--san-pie", z.pie + "px"); E.ov.style.setProperty("--san-sub-alto", z.alto + "px"); E.ov.style.setProperty("--san-sub-hueco", SUB.hueco + "px"); }
    else ["--san-pie", "--san-sub-alto", "--san-sub-hueco"].forEach(function (v) { E.ov.style.removeProperty(v); });
  }
  function faceD() { return RT.boton * zoom.x; }
  /* Dónde se pinta la piedra: su resorte, encajado en el área segura (rocaEncaje); con el dedo encima, donde está el dedo. */
  function stonePt() { return stoneDrag || AL.aIsla ? { x: aX.x, y: aY.x } : rocaEncaje(aX.x, aY.x + V.flote, Math.max(0, aS.x) / 2, areaSegura()); }   // V.flote: flota en la conversación; AL.aIsla: va o sale de su lugar en la isla (Decisión 059), arriba del área segura
  function stoneRender() {
    caraPinta(); subLugar();   // la cara de la roca (ROCA.cara): las letras del logo y el saludo
    var dx = aDX.x, dy = aDY.x, dd = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), st2 = Math.min(.05, dd / 1100);
    /* inicio de la app, sin conversación: respira como el botón del Hub (escala 1 → .97) y su halo y su luz laten con ella.
       Quieta no es apagada (Juan, 7-dic-2026: «tiene que tener como siempre los pulse… El glow también tiene que tener su
       pulse»): no se desplaza, pero el pulso no se quita. Decisión 015 (docs/decisiones/015-inicio-quieto.md) */
    var quieta = AL.esc && !AL.on;
    if (AS.el) { var av = quieta && !AL.chat; if (av !== AS.v) { AS.v = av; E.stone.classList.toggle("san-astro-on", av); } }   // el astro, solo con Alma quieta en el inicio
    var sk = quieta ? siestaK() : 1;   // la siesta: al volver de una escena late más fuerte y baja a su ritmo
    /* Quieta pero con una voz por el canal de afuera (vozFuera: un aviso dicho por Alma o tu voz en Modo instrucción): la misma
       gelatina de la llamada (J.v crece, J.w bambolea), encima de su respiración. */
    var vf = quieta && vozFueraSigue() ? 1 : 0;
    var D = Math.max(0, aS.x * (1 - .035 * aSq.x) * (AL.on ? 1 + ROCA.pulso.llamada * J.p + J.v : quieta ? 1 + ROCA.pulso.quieta * J.p * sk + vf * J.v : 1));
    /* Tamaño: mientras crece o se encoge se cambia el tamaño real (anillo y halo quedan exactos); quieta, la respiración
       va por transform (sin recalcular el diseño ni repintar las máscaras en cada cuadro). */
    var s = E.stone.style, Ds = E.stone._D || 0;
    if (!Ds || Math.abs(aS.v) > 4 || Math.abs(D - Ds) / Ds > .08) { Ds = E.stone._D = D; s.width = s.height = D + "px"; s.marginLeft = s.marginTop = (-D / 2) + "px"; s.setProperty("--d", D.toFixed(1) + "px"); }
    var kD = D / Ds;
    var jw = AL.on || vf ? J.w : 0;
    var sp = stonePt();   // las 9 posiciones: nunca cortada (salvo con el dedo)
    s.transform = "translate(" + (sp.x + dx) + "px," + (sp.y + dy) + "px) rotate(" + ang + "rad) scale(" + (1 + st2) + "," + (1 - st2 * .6) + ") rotate(" + (-ang) + "rad)" +
      (jw ? " rotate(" + J.ang.toFixed(3) + "rad) scale(" + (1 + jw).toFixed(4) + "," + (1 - jw * GJ.aplasta).toFixed(4) + ") rotate(" + (-J.ang).toFixed(3) + "rad)" : "") +
      (Math.abs(kD - 1) > .0005 ? " scale(" + kD.toFixed(4) + ")" : "") + entradaTf() + viajeTf() + gestoTf() + siestaTf() + escenaTf() + caraTf();   // el gesto se suma al viaje, sin interrumpirlo; la siesta, encima de todo; el saludo de la cara, al final
    /* Sombras según el tamaño: en el menú (74 px) más claras, en grande (voz, ~270 px) completas; cambian suave con la piedra. */
    var SF = SO.fuerza; E.stone.style.setProperty("--sombra", clamp(SF.min + (SF.max - SF.min) * (D - SF.desde_d) / (SF.hasta_d - SF.desde_d), SF.min, SF.max).toFixed(3));
    E.stone.style.setProperty("--lit", (aL.x + (quieta ? .35 * J.p * sk : .3 * AL.bth) + aSq.x * .15 + (AL.on ? J.v * GJ.luz_voz : 0) + viajeLuz() + gestoLuz() + siestaLuz()).toFixed(3));
    E.stone.style.setProperty("--halo", clamp(aH.x * (quieta ? .45 + 1.05 * J.p * sk : .72 + .3 * AL.bth + (AL.on ? J.v * GJ.halo_voz : 0)) + viajeLuz() * .8 + gestoLuz() * .8, 0, 1.5).toFixed(3));   // la luz del gesto
    avisoPinta(E.stone, E.stone);   // el aviso tiñe el halo oficial (rocaHalo); en la conversación, más tenue
  }
  /* ── EL VIAJE DE LA ROCA (Hub #1209 T1). En la conversación la piedra flota según la energía (Modo Weebo 0-3: la manda
     SANav.rocaEnergia desde nivel_weebo) y viaja por la línea en cada cambio de tema que se lee en lo que Alma dice
     (rocaCambioDeTema); al despedirse (rocaDespedida, o al colgar en la app de Alma) vuelve a casa paso a paso y se queda
     quieta. No viaja en el chat, con el menú abierto, arrastrándola ni cuando la página la puso en otro lugar
     (SANav.escena con o), salvo en la llamada si la página dice qué lugares deja libres (o.libres: el tablero, Hub #1212).
     El viaje se muestrea cuadro a cuadro (rocaTrayecto) sobre los resortes de la piedra, que solo
     lo siguen; con reducir movimiento cambia de lugar sin animación, sin cometa y sin flotar. Al salir del centro se
     achica al tamaño botón y en casa recupera el suyo (ROCA.viajes.grande: «achica» o «quieta», decisión de Juan).
     T2: cómo viaja lo eligen el tema de la conversación (V.tema: rocaTema de lo último que dijeron Alma o la persona) y la
     energía (rocaEstiloPara); con Claudio, Correteo. El Sereno deja una onda en el lienzo del cometa (.san-cola). Al llegar,
     a veces choca con el borde (rocaChoca, rocaChoque): solo con tema general, nunca con reducir movimiento, en el chat,
     arrastrándola ni con el menú abierto. En la llamada no suena nada: solo el movimiento. ── */
  /* ── EL RELOJ DE LA ROCA (el Ritmo de Alma, ROCA.ritmo). Avanza a la velocidad k que da rocaRitmo (la única que la
     calcula): todo movimiento de la roca toma su «ahora» de rocaAhora() (nunca de performance.now) y sus esperas pasan por
     rocaMs(ms); así nadie multiplica tiempos por su cuenta (lo revisa .github/ritmo-roca.js). rocaRitmoAhora() arma el
     estado de ahora (la expresión o el gesto puesto, el Aviso del halo que gana, cuánto lleva el urgente más viejo sin
     atender y si la persona dijo «esto es urgente») y deja su k para lo que sigue. js/alma-fisica.js lo lee con
     SANav.rocaRitmo() para la caída de los botones. ── */
  var RR = { t: 0, prev: 0, k: ROCA.ritmo ? +ROCA.ritmo.base || 1 : 1, r: null };
  function rocaAhora() { var n = performance.now(); if (!RR.prev) { RR.prev = RR.t = n; } RR.t += (n - RR.prev) * RR.k; RR.prev = n; return RR.t; }
  function rocaMs(ms) { return Math.max(0, +ms || 0) / RR.k; }
  function rocaRitmoAhora() {
    var urg = 0, ahora = Date.now();
    if (typeof AV !== "undefined" && AV.lista) AV.lista.forEach(function (x) { if (x.nivel === "urgente" && x.desde) urg = Math.max(urg, (ahora - x.desde) / 60000); });
    var ex = (CA && CA.ex && CA.ex.nombre) || (GE && GE.k) || null;
    RR.r = rocaRitmo({ rm: RM, ex: ex, aviso: typeof AV !== "undefined" ? AV.gana : null, urgente_min: urg, dicho: !!V.dicho }, ROCA.ritmo);
    rocaAhora(); RR.k = RR.r.k; return RR.r;
  }
  var VJ = ROCA.viajes, V = { pos: null, anim: null, energia: 0, tema: "general", pend: false, casaVa: false, quieta: false, rot: 0, sx: 1, sy: 1, ox: 0, oy: 0, fase: 0, flote: 0, tPrev: 0, cola: [], colaHasta: 0, cv: null, onda: null, invUsado: false, luz: 0, pista: null, temaT: 0 };
  /* T5: los invitados del mes (ROCA.invitados). INVJ es su tabla de viaje para rocaViaje (sus ms con la misma energía). */
  var IV = ROCA.invitados, INVJ = { energia: VJ.energia }; IV.lista.forEach(function (k) { INVJ[k] = IV[k]; });
  var COLA_RGB = [ROCA.halo.estados.alma[2][0], ROCA.halo.estados.alma[0][0]].map(function (h) { var n = parseInt(h.slice(1), 16); return (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255); });
  function viajeCasa() { return AL.esc ? "cc" : "bc"; }
  /* Dónde está la piedra si viajó: el punto de su lugar (rocaLugar, área segura) al tamaño botón; en el centro, null. */
  function viajePt() {
    if (!V.pos || V.pos === "cc" || AL.chat || AL.escPos || !(AL.on || AL.esc)) return null;
    var p = anchorPt(V.pos, true); return { x: p.x, y: p.y, s: RT.boton * K() };
  }
  /* casa: el camino de vuelta también sigue después de colgar (la piedra de la app de Alma se queda a la vista). */
  function viajePuede(casa) {
    return !TP.pt && rocaPuedeViajar({ piedra: !!E.stone, vis: AL.vis, chat: AL.chat, arrastre: stoneDrag || dragging, menu: st.S !== 1, escPos: AL.escPos, esc: AL.esc, escO: AL.escO, on: AL.on, quieta: V.quieta, casa: casa });
  }
  /* Con el tablero de la llamada (Hub #1212): los lugares libres que deja la página (SANav.escena con libres) y desde dónde
     sale la roca (su lugar del tablero cuenta como el punto de la línea más cercano). En casa, V.pos «cc» = su lugar del
     tablero. La página lee dónde está con data-roca-lugar en <html> (p. ej. el tablero pasa sus botones al otro lado). */
  function viajeLibres() { return AL.esc && AL.escO && AL.escO.libres && AL.escO.libres.length ? AL.escO.libres : null; }
  function viajeDesde() {
    if (V.pos && V.pos !== "cc") return V.pos;
    var eo = viajeLibres() && AL.escO, b = "cc", bd = 1e9; if (!eo) return b;
    var t = stoneTarget(); ANCH.forEach(function (a) { var q = anchorPt(a, true), dd = Math.hypot(q.x - t.x, q.y - t.y); if (dd < bd) { bd = dd; b = a; } });
    return b;
  }
  function viajeLugar(b) { V.pos = b; try { d.documentElement.setAttribute("data-roca-lugar", b || "cc"); } catch (x) {} }
  function viajeReset() { V.anim = null; viajeLugar(null); V.pend = V.casaVa = false; V.rot = 0; V.sx = V.sy = 1; V.ox = V.oy = 0; V.luz = 0; V.colaHasta = 0; if (V.pista) V.pista.classList.remove("on"); V.onda = null; gestoFin(); }
  /* Con quién es la conversación: js/alma-voz.js marca data-voz-agente="claudio" en la página mientras habla Claudio. */
  function viajeConClaudio() { try { return d.documentElement.getAttribute("data-voz-agente") === "claudio"; } catch (x) { return false; } }
  function viajeIr(b, casa) {
    var a = V.pos || "cc";
    if (b === a || !viajePuede(casa)) return false;
    if (VJ.grande === "quieta" && a === "cc") return false;   // «quieta»: la piedra grande no sale del centro
    var A = { x: aX.x, y: aY.x }, sA = aS.x, ar = viajeDesde();
    viajeLugar(b); var tg = stoneTarget(), B = { x: tg.x, y: tg.y }, pts = [A];
    var rit = rocaRitmoAhora(), estilo = rocaEstiloPara(V.tema, V.energia, viajeConClaudio(), Math.random(), VJ, rit), L = ["tl", "tc", "tr", "mr", "br", "bc", "bl", "ml"], ia = L.indexOf(ar), ib = L.indexOf(b);
    /* T5: a veces, un invitado del mes (sutil, uno por llamada; nunca de vuelta a casa, con Claudio ni con reducir movimiento). */
    var inv = !casa && !rit.estilo && !viajeConClaudio() && rocaInvitadoSale(V.invUsado, V.energia, V.tema, RM, Math.random(), IV) ? rocaInvitadoHoy(new Date(), Math.random(), IV) : null;
    if (inv) { estilo = inv; V.invUsado = true; }
    if (estilo === "carril" && ia >= 0 && ib >= 0 && (ib - ia + 8) % 8 === 2) { var m = anchorPt(L[(ia + 1) % 8], true); pts.push({ x: m.x, y: m.y }); }   // el salto de 2 frena en el medio
    pts.push(B);
    var dist = 0; for (var i = 1; i < pts.length; i++) dist += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    var plan = rocaViaje(estilo, dist, pts.length - 1, V.energia, RM, VJ);
    if (inv) { plan = rocaViaje(estilo, dist, 1, V.energia, RM, INVJ); plan.ms = Math.round(plan.ms * IV.sutil.ms); }   // el invitado: sus tiempos, más corto
    if (!plan.ms) { V.anim = null; aX.x = aX.t = B.x; aY.x = aY.t = B.y; aS.x = aS.t = tg.s; aX.v = aY.v = aS.v = 0; kick(); setTimeout(viajeLlego, 0); return true; }   // reducir movimiento: de una vez
    var o = { k: plan.k }, src = VJ[estilo] || INVJ[estilo] || VJ.flotar, Ar = areaSegura(); for (var q in src) o[q] = src[q];
    if (inv) { o.sutil = IV.sutil.factor; o.semilla = Math.random() * 100; }   // sutil: amplitudes bajas, sin vuelta entera ni temblor
    o.cx = (Ar.l + Ar.r) / 2; o.cy = (Ar.t + Ar.b) / 2;   // el Revoloteo arquea hacia adentro de la pantalla
    var cm = Math.abs(tg.s - sA) >= .5 && VJ.plano ? VJ.plano.cambio_ms || 0 : 0;   // en el mismo plano: el cambio de tamaño va quieto, aparte
    V.anim = { t0: rocaAhora(), ms: plan.ms + cm, pts: pts, sA: sA, sB: tg.s, fc: cm / (plan.ms + cm), estilo: estilo, o: o, inv: inv };
    if (plan.cola) V.colaHasta = V.anim.t0 + plan.ms + VJ.cola.ms;
    almaLoopOn(); return true;
  }
  function viajeLlego(an) {
    if (V.casaVa) { setTimeout(viajePasoCasa, RM ? 0 : rocaMs(VJ.pausa_casa_ms)); return; }
    if (V.pend) { V.pend = false; setTimeout(viajeTema, rocaMs(VJ.pausa_tema_ms)); return; }
    if (an && !an.choque && rocaChoca(V.tema, V.energia, Math.random(), VJ.choque)) setTimeout(viajeChoque, rocaMs(VJ.choque.espera_ms));   // a veces, choca con el borde
  }
  /* El choque con el borde: va hacia la pared más cercana, se aplasta contra ella (rocaChoque) y vuelve a su lugar.
     Siempre entera dentro del área segura: llega justo al borde de rocaEncaje y de lado solo se estira lo que cabe. */
  function viajeChoque() {
    if (RM || V.anim || V.casaVa || V.pend || !V.pos || V.pos === "cc" || !viajePuede()) return false;
    var C = VJ.choque, r = Math.max(0, aS.x) / 2, A = rocaEncaje(aX.x, aY.x, r, areaSegura()), Ar = areaPared(), rv = rocaRadioVisible(r);
    var izq = A.x - rv - Ar.l, der = Ar.r - rv - A.x, arr = A.y - rv - Ar.t, aba = Ar.b - rv - A.y;   // hasta la pared de verdad, con su anillo
    var g = [[izq, -1, 0, Math.min(arr, aba)], [der, 1, 0, Math.min(arr, aba)], [arr, 0, -1, Math.min(izq, der)], [aba, 0, 1, Math.min(izq, der)]].sort(function (p, q) { return p[0] - q[0]; })[0];
    if (!(g[0] >= 0) || g[0] > C.max_px) return false;
    var o = {}; for (var q in C) o[q] = C[q];
    o.r = rv; o.estira = Math.max(1, Math.min(C.estira, 1 + Math.max(0, g[3]) / Math.max(1, rv)));
    aX.x = aX.t = A.x; aY.x = aY.t = A.y; aX.v = aY.v = 0;
    V.anim = { t0: rocaAhora(), ms: C.ms, pts: [A, A], sA: aS.x, sB: aS.x, estilo: "choque", o: o, choque: { x: A.x + g[1] * g[0], y: A.y + g[2] * g[0], nx: g[1], ny: g[2] } };
    almaLoopOn(); return true;
  }
  /* El Sereno al llegar: anillos que se abren y se apagan, muy suaves, y la piedra respira una vez (ROCA.viajes.sereno). */
  function viajeOnda() { if (RM) return; var c = stonePt(); V.onda = { x: c.x, y: c.y, r: Math.max(6, aS.x / 2), t0: rocaAhora() }; }
  function viajeTema() {
    if (V.casaVa || !viajePuede()) return;
    if (V.anim) { V.pend = true; return; }   // un tema a la vez: el siguiente sale al llegar
    var ahora = Date.now(); if (rocaTemaEspera(ahora, V.temaT, VJ.tema_min_ms)) return;   // ~20 s entre viajes de tema: no se mueve a cada frase
    var lib = viajeLibres(), b = lib ? rocaSiguienteLibre(viajeDesde(), Math.random(), lib) : rocaSiguiente(V.pos || "cc", Math.random());
    if (lib && !b) b = V.pos && V.pos !== "cc" ? "cc" : null;   // nada libre más adelante: vuelve a su lugar del tablero
    if (b && viajeIr(b)) V.temaT = ahora;
  }
  function viajeACasa() { V.pend = false; V.casaVa = true; if (!V.anim) viajePasoCasa(); }
  function viajePasoCasa() {
    if (!V.casaVa) return;
    var c = viajeCasa(), p = V.pos || "cc", s = RM || viajeLibres() ? c : rocaPasoACasa(p, c);   // reducir movimiento (o con el tablero: su lugar del tablero): a casa de una vez
    if (!s || s === p) { V.casaVa = false; V.quieta = true; return; }           // llegó: quieta hasta que vuelvas a hablar
    if (!viajeIr(s, true)) V.casaVa = false;
  }
  /* El tema de la conversación: lo fija el último texto (de Alma o de la persona) que tiene uno; un cambio de tema sin tema
     claro vuelve a «general». */
  function viajeTemaDe(x) { var t = rocaTema(x), antes = V.tema, fr = rocaCambioDeTema(x); if (t !== "general" || fr) V.tema = t; return rocaTemaCambio(antes, V.tema, fr); }
  /* Lo que dice Alma: despedirse gana a cambiar de tema. Un tema de otra categoría también es cambio de tema (Hub #1212). */
  function viajeOye(x) { if (!AL.on) return; var cambio = viajeTemaDe(x); if (rocaDespedida(x)) viajeACasa(); else if (cambio) viajeTema(); }
  function viajePaso(now) {
    var dt = V.tPrev ? Math.min(.1, (now - V.tPrev) / 1000) : 0, n = clamp(V.energia, 0, 3), en = VJ.energia; V.tPrev = now;
    /* Solo flota en la conversación. En su lugar del inicio la roca se queda quieta, lista para usarse (Juan, 7-dic-2026:
       «Alma debería permanecer en el centro lista para ser usada. No debería moverse hasta que entre a sleep mode por
       inactividad»; antes, 4-dic, levitaba con la opción flota de la página): ahí solo respira. Se mueve con la siesta (por inactividad o al
       tocar un espacio vacío) y con la conversación. Decisión 015 (docs/decisiones/015-inicio-quieto.md) */
    var vivo = AL.on && !V.quieta && !AL.chat && !stoneDrag && !(V.anim && V.anim.choque) && !RM;   // al chocar no flota
    var gf = gestoFlote();   // escucha: flota más lento; seria: casi no flota
    V.fase = (V.fase + dt * (.5 + .5 * gf) * 2 * Math.PI / en.flote_s[n]) % (2 * Math.PI);
    V.flote += ((vivo ? -rocaFlotePx(aS.x, n, en) * gf * Math.sin(V.fase) : 0) - V.flote) * Math.min(1, dt * 8);   // entra y se apaga suave; proporcional al tamaño (Hub #1212)
    var an = V.anim;
    if (an && (stoneDrag || AL.chat || !AL.vis)) { V.anim = null; V.rot = 0; V.sx = V.sy = 1; V.ox = V.oy = 0; V.luz = 0; an = null; }
    if (an) {
      if (an.giro) { if (!an.giro.f) giroArmar(an); if (an.giro.espera) an.t0 = now; }   // el Giro: su camino, ya con la pantalla nueva; quieta mientras se guarda el menú
      var u = clamp((now - an.t0) / an.ms, 0, 1), pl = rocaPlanoViaje(u, an.sA, an.sB, an.fc || 0), um = an.choque ? u : pl.m, nt = an.pts.length - 1, j = Math.min(nt - 1, Math.floor(um * nt));
      var r = rocaTrayecto(an.estilo, an.pts[j], an.pts[j + 1], um * nt - j, an.o);
      if (an.giro) r = an.giro.f(u);   // el Giro: el movimiento de la siesta (rocaSiestaCamino)
      if (an.choque) r = rocaChoque(an.pts[0], an.choque, u, an.o);   // el choque con el borde: ida y vuelta a su lugar
      aX.x = aX.t = r.x; aY.x = aY.t = r.y; aS.x = aS.t = an.choque ? an.sA + (an.sB - an.sA) * u * u * (3 - 2 * u) : pl.s; aX.v = aY.v = aS.v = 0;
      V.rot = r.rot; V.sx = r.sx; V.sy = r.sy; V.ox = r.ox || 0; V.oy = r.oy || 0; V.luz = r.luz || 0;   // la luz de un invitado (Noel, Duende, Gruñón)
      if (u >= 1) {
        V.anim = null; V.rot = 0; V.sx = V.sy = 1; V.ox = V.oy = 0; V.luz = 0;
        var tg = stoneTarget(); aX.to(tg.x, RS.pegarse[0], RS.pegarse[1]); aY.to(tg.y, RS.pegarse[0], RS.pegarse[1]); aS.to(tg.s, RS.pegarse[0], RS.pegarse[1]);   // si la pantalla cambió en el camino
        if (an.estilo === "sereno" && !an.choque) viajeOnda();
        if (an.giro) { if (an.llega) try { an.llega(); } catch (x) {} }   // el Giro: el menú se despliega (sin choques ni temas)
        else viajeLlego(an);
      }
    }
    if (V.onda && !V.anim) { var SR = VJ.sereno, po = (now - V.onda.t0) / SR.respira_ms; V.sx = V.sy = po > 0 && po < 1 ? 1 + SR.respira * Math.sin(Math.PI * po) : 1; }   // el Sereno respira una vez al llegar
    invPista();
    viajeCola(now);
    gestoPaso(now);
  }
  function viajeLuz() { return V.luz || 0; }
  /* ── LA SIESTA, el cableado (ROCA.siesta; las funciones puras van con las del viaje: rocaSiestaPose y compañía). Solo
     si la página la pide (cfg.siesta: el inicio de la app de Alma). siestaPaso corre en cada cuadro de la roca: cuenta el
     tiempo sin actividad, empieza la escena que toca hoy (siestaSiguiente: una vez cada una en el día, por dispositivo),
     la dibuja como un transform extra (siestaTf, sin tocar los resortes: su casa sigue siendo su casa) y al terminar deja
     el pulso fuerte (siestaK). Lo que la escena agarra (botones y satélites, SI.objs) lo mueve js/alma-fisica.js:
     siestaObjetos elige cuáles, siestaManos los agarra, los lleva y los suelta. Cualquier toque a algo de la página, una tecla, la conversación, el chat, un panel o
     esconder la página la cortan (vuelve a casa en personaje: rocaSiestaCorte) y el reloj empieza otra vez desde la primera espera.
     Tocar la pantalla vacía empieza una escena (ROCA.siesta.toque). ── */
  var ST = ROCA.siesta, SI = { n: 0, prox: 0, esc: null, t0: 0, g: null, pose: null, corte: null, pulsoT: 0, rapido: 1, toqueT: 0, oye: false, el: null, objs: [], ag: [], tb: false,
    mira: { on: false, el: null, x: 0, y: 0, w: 0, t: 0, fin: 0, emo: false, sale: false, llego: false, vio: false } };
  function siestaHoy() { var f = new Date(); return f.getFullYear() + "-" + (f.getMonth() + 1) + "-" + f.getDate(); }
  function siestaSiguiente() {
    var dia = siestaHoy(), r = null; try { r = JSON.parse(localStorage.getItem("sa-siesta-dia") || "null"); } catch (x) {}   // solo el día y cuántas van
    var i = r && r.dia === dia ? Math.max(0, r.i | 0) : 0; try { localStorage.setItem("sa-siesta-dia", JSON.stringify({ dia: dia, i: i + 1 })); } catch (x) {}
    return rocaSiestaEscena(dia, i, ST, ROCA.invitados);
  }
  function siestaPuede() {
    return !TP.pt && !ES.on && rocaSiestaPuede({ activa: !!(cfg && cfg.siesta), esc: AL.esc, escO: AL.escO, on: AL.on, chat: AL.chat, vis: AL.vis, menu: st.S, arrastre: !!(stoneDrag || dragging), rm: RM, viaje: !!V.anim,
      visible: d.visibilityState !== "hidden", panel: !!(E.ov && /\b(pend|noti|chat|ending)\b/.test(E.ov.className)) });
  }
  function siestaGeo() {
    var A = areaPared(), sp = stonePt(), R = Math.max(12, aS.x / 2), r = rocaRadioVisible(R * ST.chico);
    return { hx: sp.x, hy: sp.y, l: A.l + r, t: A.t + r, r: Math.max(A.l + r + 1, A.r - r), b: Math.max(A.t + r + 1, A.b - r), R: R, c: ST.chico, vis: rocaRadioVisible(1), A: { l: A.l, t: A.t, r: A.r, b: A.b } };
  }
  function siestaReloj(n) { SI.n = n; SI.prox = Date.now() + rocaSiestaEspera(n, ST) / SI.rapido; }
  /* Con qué juega la escena: n botones o satélites de js/alma-fisica.js (los botones: lo que se ve y no es grande; los
     satélites: .pob-s .an), en orden fijo, empezando por su variante. null si no hay suficientes (la escena no sale). */
  function siestaObjetos(esc, g) {
    if (!esc.n) return [];
    var AF = w.AlmaFisica; if (!AF || !AF.cuerpos) return null;
    var vw = w.innerWidth || 390, vh = w.innerHeight || 844, rr = g.R * g.c;
    var L = AF.cuerpos().filter(function (c) {
      var r = c.rect, sat = !!(c.el.matches && c.el.matches(".pob-s .an"));
      if (!r || r.width < 8 || r.width > 200 || r.height > 120 || c.agarrado) return false;
      if (c.casa.x < 0 || c.casa.x > vw || c.casa.y < 0 || c.casa.y > vh) return false;
      if (esc.objeto === "satelite" ? !sat : sat) return false;
      if ((esc.escena === "trampolin" || esc.escena === "aplasta") && c.casa.y - r.height / 2 - rr < g.t) return false;   // necesita lugar arriba
      return Math.hypot(c.casa.x - g.hx, c.casa.y - g.hy) > g.R + Math.max(r.width, r.height) / 2 - 2;   // nada debajo de la roca
    });
    L.sort(function (a, b) { return Math.round(a.casa.y / 40) - Math.round(b.casa.y / 40) || a.casa.x - b.casa.x; });
    if (L.length < esc.n) return null;
    var out = [], k0 = (esc.variante || 0) % L.length;
    for (var i = 0; i < esc.n; i++) out.push(L[(k0 + i) % L.length]);
    return out;
  }
  function siestaEmpieza(esc) {
    if (!esc) return false;
    var g = siestaGeo(), ob = siestaObjetos(esc, g);
    if (!ob) return false;   // faltan botones o satélites: esta no sale
    g.o = ob.map(function (c) { return { x: c.casa.x, y: c.casa.y, w: c.rect.width, h: c.rect.height }; });
    siestaSuelta(0); SI.objs = ob.map(function (c) { return c.el; }); SI.ag = []; SI.tb = false;
    caraPersonaje(esc.invitado, true);
    SI.esc = esc; SI.dur = rocaSiestaDura(esc, g, ST); SI.t0 = rocaAhora(); SI.g = g; SI.corte = null; almaLoopOn(); return true;
  }
  function siestaCorta() {   // en personaje: la roca y lo que lleva vuelven con el camino del invitado (rocaSiestaCorte)
    if (!SI.esc) return;
    if (SI.pose) { SI.corte = { t0: rocaAhora(), k: rocaSiestaCorte(SI.esc, SI.pose, SI.g, ST), g: SI.g }; SI.esc = null; }
    else { SI.esc = null; siestaSuelta(ST.corte.suelta_ms); }
  }
  function siestaCorteYa() { if (SI.corte) { SI.corte = null; SI.pose = null; siestaSuelta(ST.corte.suelta_ms); } }   // otra escena empieza ya: lo que llevaba, a su lugar
  /* Las manos de la roca: agarra lo que la pose dice (o[i].ag), lo lleva a su punto, lo hace brillar (o[i].luz) y lo
     suelta cuando ya no lo lleva (vuelve levitando a su lugar). tiembla: el paso pesado hace saltar a los demás. */
  function siestaManos(p) {
    var AF = w.AlmaFisica; if (!AF || !AF.mover) return;
    SI.objs.forEach(function (el, i) {
      var o = p && p.o ? p.o[i] : null;
      if (o && o.ag) { if (!SI.ag[i]) { AF.agarrar(el); SI.ag[i] = true; } AF.mover(el, o.x, o.y); }
      else if (SI.ag[i]) { AF.soltar(el, { volver: true, ms: rocaMs(ST.objeto.suelta_ms) }); SI.ag[i] = false; }   // vuelve con el reloj de la roca (Un solo reloj)
      var lz = o && o.luz > .01 ? o.luz : 0, f = lz ? "brightness(" + (1 + lz).toFixed(2) + ") drop-shadow(0 0 " + (4 + 24 * lz).toFixed(1) + "px rgba(255,236,214,.95))" : "";
      if (el._siLuz !== f) { el._siLuz = f; el.style.filter = f; }
    });
    var tb = !!(p && p.tiembla > .5); if (tb && !SI.tb && AF.sacudir) AF.sacudir(ST.caminos.piso.tiembla); SI.tb = tb;
  }
  function siestaSuelta(ms) {   // suelta todo (al terminar o al cortar): vuelve levitando a su lugar
    var AF = w.AlmaFisica;
    SI.objs.forEach(function (el, i) { if (SI.ag[i] && AF) AF.soltar(el, { volver: true, ms: rocaMs(ms || ST.objeto.suelta_ms) }); if (el._siLuz) { el._siLuz = ""; el.style.filter = ""; } });
    SI.ag = []; SI.tb = false; if (!SI.esc) SI.objs = [];
  }
  /* Los ojos siguen a lo que vuelve a su lugar (ROCA.cara.mira.sigue, rocaMiraSigue): desde que empieza una escena de la
     siesta hasta que, terminada (o cortada), el último botón llegó a su lugar (o pasan max_s), siestaMira mira en cada
     cuadro al botón que está más lejos de su lugar (lo que la roca empuja al pasar, lo que suelta y vuelve; nunca lo que
     lleva en la mano), uno a la vez y suave; después la mirada vuelve al frente. Solo los ojos: el cuerpo no se ladea.
     Emociones leves, solo de los ojos y no en todas las escenas (prob; una de cada una por escena, y nunca encima de la
     expresión de la escena): curiosidad cuando empieza a seguir uno y contento cuando el último llega a su lugar.
     AlmaFisica.donde() dice dónde va cada uno sin medir el diseño. */
  function siestaEmocion(cual, now) {
    var EM = CT && CT.mira && CT.mira.sigue && CT.mira.sigue.emociones, n = EM && EM[cual];
    if (!n || !CT.expresiones[n] || !CT.grupos || (CT.grupos.leves || []).indexOf(n) < 0 || (CA.ex && !CA.ex.mira) || CA.fija || ES.on) return false;   // solo leves: nunca una fuerte
    CA.ex = { nombre: n, t0: now, dura: EM.dura_s * 1000, k: EM.k, solo: true, reposo: true, mira: true };   // reposo: solo los ojos, como las Microexpresiones
    return true;
  }
  function siestaMira(now) {
    var M = SI.mira, T = CT && CT.mira && CT.mira.sigue, AF = w.AlmaFisica, EM = T && T.emociones;
    var dt = M.t ? Math.max(0, Math.min(100, now - M.t)) : 16; M.t = now;
    if (!T || !AF || !AF.donde || RM || !(cfg && cfg.cara)) { M.on = false; M.el = null; M.x = M.y = M.w = 0; return; }
    var enEsc = !!(SI.esc || SI.corte);
    if (enEsc && !M.on) { M.on = true; M.emo = !!EM && Math.random() < EM.prob; M.sale = M.llego = M.vio = false; }
    if (enEsc) M.fin = now;
    var L = [];
    if (M.on) AF.donde().forEach(function (q) { if (!q.agarrado && q.lejos > T.min_px) L.push(q); });
    var tx = 0, ty = 0, tw = 0;
    if (L.length && (enEsc || now - M.fin < T.max_s * 1000)) {
      var p = SI.pose && SI.g ? { x: SI.pose.x, y: SI.pose.y, R: SI.g.R * SI.pose.s } : (function () { var sp = stonePt(); return { x: sp.x, y: sp.y, R: Math.max(12, aS.x / 2) }; })();
      var r = rocaMiraSigue(p, L, T, L.map(function (q) { return q.el; }).indexOf(M.el));
      M.el = r.i >= 0 ? L[r.i].el : null; tx = r.x; ty = r.y; tw = r.i >= 0 ? 1 : 0; M.vio = true;
      if (M.emo && !M.sale) M.sale = siestaEmocion("sale", now);   // curiosidad al ver salir uno
    } else {
      if (M.vio && M.emo && M.sale && !M.llego) M.llego = siestaEmocion("llega", now);   // llegó el último: contento
      M.vio = false; M.el = null;
      if (M.on && !enEsc) M.on = M.emo = false;   // la escena terminó y todo está en su lugar: la mirada vuelve al frente
    }
    var a = 1 - Math.exp(-dt / (tw ? T.suave_ms : T.suelta_ms));   // suave: la mirada nunca salta
    M.x += (tx - M.x) * a; M.y += (ty - M.y) * a; M.w += (tw - M.w) * a;
    if (!tw && M.w < .002) { M.x = M.y = M.w = 0; }
  }
  function siestaActividad() { siestaCorta(); siestaReloj(0); }
  function siestaOir() {
    if (SI.oye) return; SI.oye = true;
    var vacio = function (e) {   // la pantalla vacía: nada que se pueda tocar ni la roca
      var t = e.target; if (!t || !t.closest) return false;
      return !(E.stone && E.stone.contains(t)) && !t.closest("button,a,input,textarea,select,label,summary,[role=button],[role=link],[tabindex],[onclick],[data-a],[data-k]");
    };
    d.addEventListener("pointerdown", function (e) {
      if (!cfg || !cfg.siesta) return;
      if (SI.esc) { siestaActividad(); return; }   // en plena escena, un toque en cualquier lado la corta
      if (vacio(e) && ST.toque && cfg.siesta.toque !== false && siestaPuede()) {   // como la carátula de un reloj: tocar = una escena
        if (!SI.esc && Date.now() - SI.toqueT > ST.toque_min_ms) { SI.toqueT = Date.now(); for (var k = 0; k < 6 && !siestaEmpieza(siestaSiguiente()); k++); }
        return;
      }
      siestaActividad();
    }, true);
    d.addEventListener("keydown", function () { if (cfg && cfg.siesta) siestaActividad(); }, true);
    d.addEventListener("visibilitychange", function () { if (cfg && cfg.siesta) siestaActividad(); });
  }
  /* Lo de adorno: la chispa del regalito y los «z z z» cuando se sienta (aria-hidden, sin sonido). */
  function siestaDeco(p) {
    if (!p || (!p.p && !p.z && !p.a)) { if (SI.el) SI.el.style.opacity = "0"; return; }
    if (!SI.el) {
      SI.el = d.createElement("div"); SI.el.setAttribute("aria-hidden", "true");
      SI.el.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483000;transition:opacity .3s";
      SI.el.innerHTML = '<i style="position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:radial-gradient(circle,#FFF8EC 0,#FAD0B6 45%,rgba(242,160,126,0) 72%);box-shadow:0 0 14px 4px rgba(255,236,214,.75)"></i>' +
        '<b style="position:absolute;font:600 15px/1 system-ui,sans-serif;color:rgba(255,255,255,.9);text-shadow:0 1px 4px rgba(70,50,40,.35);white-space:nowrap">z<span style="font-size:.8em;margin-left:3px;position:relative;top:-6px">z</span><span style="font-size:.65em;margin-left:3px;position:relative;top:-12px">z</span></b>' +
        '<em style="position:absolute;font:700 22px/1 system-ui,sans-serif;font-style:normal;color:#FFF8EC;text-shadow:0 0 10px rgba(242,160,126,.9),0 1px 3px rgba(70,50,40,.4)">!</em>';   // el asombro
      d.body.appendChild(SI.el);
    }
    var i = SI.el.children[0], z = SI.el.children[1], am = SI.el.children[2], R = SI.g.R * p.s * (p.sy || 1), now = rocaAhora();
    if (p.a) {   // el «!» encima de la roca; si arriba no cabe, a su lado (siempre a la vista)
      var ay = p.y - R - 30 - 6 * p.a, ax = p.x - 4, vw = w.innerWidth || 390;
      if (ay < 6) { ay = p.y - R * .7 - 11; ax = p.x + R * 1.25 + 26 < vw ? p.x + R * 1.1 + 6 : p.x - R * 1.1 - 18; }
      am.style.transform = "translate(" + ax.toFixed(1) + "px," + ay.toFixed(1) + "px) scale(" + (.6 + .5 * p.a).toFixed(2) + ")"; am.style.opacity = p.a.toFixed(2);
    }
    am.style.display = p.a ? "" : "none";
    SI.el.style.opacity = "1";
    i.style.display = p.p ? "" : "none"; if (p.p) { i.style.transform = "translate(" + p.p.x.toFixed(1) + "px," + p.p.y.toFixed(1) + "px)"; i.style.opacity = p.p.a.toFixed(2); }
    z.style.display = p.z ? "" : "none"; if (p.z) { z.style.transform = "translate(" + (p.x + R * .7).toFixed(1) + "px," + (p.y - R * 1.15 - 4 * Math.sin(now / 420)).toFixed(1) + "px)"; z.style.opacity = p.z.toFixed(2); }
  }
  function siestaPaso(now) {
    if (!ST || !cfg || !cfg.siesta) { SI.pose = null; return; }
    siestaOir();
    var ahora = Date.now(), puede = siestaPuede();
    if (SI.esc && !puede) siestaCorta();
    if (SI.esc) {
      var u = (now - SI.t0) / (SI.dur || SI.esc.ms);
      if (u >= 1) { SI.esc = null; SI.pose = null; siestaSuelta(0); SI.pulsoT = now; siestaReloj(SI.n + 1); }   // de vuelta en casa: late fuerte y espera más
      else { SI.pose = rocaSiestaPose(SI.esc, u, SI.g, ST); siestaManos(SI.pose); }
    } else if (SI.corte) {   // cortada: vuelve a casa en personaje, con todo lo que llevaba
      var c = (now - SI.corte.t0) / SI.corte.k.ms; SI.g = SI.corte.g;
      if (c >= 1) { SI.corte = null; SI.pose = null; siestaSuelta(ST.corte.suelta_ms); }   // en su lugar: lo suelta con un saltito
      else { SI.pose = SI.corte.k.f(c); siestaManos(SI.pose); }
    } else {
      SI.pose = null;
      if (!puede) siestaReloj(0);   // en la conversación, en el chat o con un panel: el reloj vuelve a empezar
      else if (!SI.prox) siestaReloj(0);
      else if (ahora >= SI.prox) { for (var k = 0; k < 6 && !siestaEmpieza(siestaSiguiente()); k++); if (!SI.esc) siestaReloj(SI.n + 1); }   // si a una le faltan botones, la que sigue
    }
    siestaMira(now);   // los ojos siguen a lo que vuelve a su lugar
    siestaDeco(SI.esc || SI.corte ? SI.pose : null);
    var fuera = !!SI.pose; if (SI.fuera !== fuera) { SI.fuera = fuera; try { if (fuera) d.documentElement.setAttribute("data-siesta", ""); else d.documentElement.removeAttribute("data-siesta"); } catch (x) {} }   // la página esconde lo que orbita mientras la roca pasea
  }
  function siestaTf() {
    var p = SI.pose; if (!p || !SI.g) return "";
    return " translate(" + (p.x - SI.g.hx).toFixed(2) + "px," + (p.y - SI.g.hy).toFixed(2) + "px) rotate(" + p.rot.toFixed(2) + "deg) scale(" + (p.s * p.sx).toFixed(4) + "," + (p.s * p.sy).toFixed(4) + ")";
  }
  function siestaLuz() { return SI.pose ? SI.pose.luz || 0 : 0; }
  function siestaK() { return SI.pulsoT ? rocaSiestaPulso(rocaAhora() - SI.pulsoT, ST) : 1; }   // el pulso fuerte al volver
  /* ── LA APERTURA JUGUETONA, el cableado (ROCA.apertura; las funciones puras son rocaApertura y rocaRitmo). La página
     llama SANav.apertura() cuando el inicio aparece (alma/inicio.html, AlmaApertura): aperturaEmpieza decide con
     rocaApertura si es la juguetona (la 5.ª de las que cuentan; sa_alma_apertura_n), deja caer a los demás botones con
     AlmaFisica.gravedad({ menos }) y corre la escena. Los botones de la escena los lleva la roca con las manos de
     js/alma-fisica.js (mover, pose, golpe, soltar); la roca va como un transform más (escenaTf, como la siesta), con la
     cara de siempre (CA.ex, el brillo único) y las marcas «!», «?» y el polvo en una capa debajo de ella (nada la tapa).
     Todo con el reloj de la roca (rocaAhora): el Ritmo de Alma la alarga o la acorta. La roca se encoge en su lugar antes
     de salir y crece al volver (esTam se niega mientras viaja: nunca cambia de tamaño viajando). Un toque salta al final
     (escenaFin: todo a su lugar; el botón tocado se queda bajo el dedo y se usa); se corta sola si la página se esconde,
     empieza una conversación o el chat, se abre un panel o pasa el tope. ── */
  var AP = ROCA.apertura, ES = { on: false, nombre: null, tk: 0, tareas: [], ahora: 0, t0: 0, e: 1, R: null, casa: null, B: [], marcas: [], capa: null, rastro: [], sigue: null, duda: null, oye: false, fin: null };
  function esSuave(u) { return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function esSale(u) { return 1 - (1 - u) * (1 - u); }
  function esLerp(a, b, u) { return a + (b - a) * u; }
  /* Las tareas de la escena, con el reloj de la roca: esTw corre fn(u) cada cuadro durante ms; esEsp espera ms; esCorre
     hace los pasos uno tras otro ([ms, fn]: fn al empezar, el siguiente ms después). Un toque o el fin las cortan (ES.tk). */
  function esTw(ms, fn, listo) { var t = { t0: ES.ahora, ms: Math.max(1, +ms || 0), fn: fn, listo: listo, tk: ES.tk }; t.fin = t.t0 + t.ms; ES.tareas.push(t); fn(0); }
  function esEsp(ms, listo) { ES.tareas.push({ t0: ES.ahora, fin: ES.ahora + Math.max(0, +ms || 0), listo: listo, tk: ES.tk }); }
  function esCorre(pasos) {
    var i = 0, tk = ES.tk;
    (function sig() { if (tk !== ES.tk || i >= pasos.length) return; var p = pasos[i++]; if (p[1]) p[1](); esEsp(p[0], sig); })();
  }
  function esTareas() {
    var L = ES.tareas; ES.tareas = [];
    L.forEach(function (t) {
      if (t.tk !== ES.tk) return;
      if (t.fn) t.fn(Math.min(1, (ES.ahora - t.t0) / t.ms));
      if (ES.ahora >= t.fin) { if (t.listo) t.listo(); } else ES.tareas.push(t);
    });
  }
  /* La roca de la escena: viaja (esVa, con saltitos y ladeada, siempre del mismo tamaño) y cambia de tamaño solo quieta. */
  function esVa(x, y, ms, op) {
    op = op || {}; var R = ES.R, x0 = R.x, y0 = R.y, s0 = R.s, d0 = Math.hypot(x - x0, y - y0), e = ES.e;
    var pasos = op.pasos != null ? op.pasos : Math.max(1, Math.round(d0 / (AP.paso_px * e))), salto = (op.salto != null ? op.salto : AP.salto_px) * e, dir = x >= x0 ? 1 : -1, la = op.ladea == null ? 1 : op.ladea;
    R.mueve = true;
    esTw(ms, function (u) {
      var q = op.lineal ? u : esSuave(u); R.x = esLerp(x0, x, q); R.y = esLerp(y0, y, q); R.s = s0;   // nunca cambia de tamaño viajando
      R.dy = -salto * Math.abs(Math.sin(Math.PI * pasos * u)); R.rot = dir * AP.ladea * Math.sin(Math.PI * u) * la;
    }, function () { R.mueve = false; R.dy = 0; R.rot = 0; });
  }
  function esTam(s, ms, pop) {
    var R = ES.R; if (!R || R.mueve) return false;   // la roca no cambia de tamaño mientras se mueve (ROCA.siesta.plano)
    var s0 = R.s;
    esTw(ms, function (u) { if (R.mueve) return; var q = esSuave(u); R.s = esLerp(s0, s, q) + (pop ? pop * Math.sin(Math.PI * Math.min(1, u * 1.25)) * (u < .8 ? 1 : 0) : 0); }, function () { R.s = s; });
    return true;
  }
  function esCasa() { return ES.casa; }
  function esCara(nombre) {
    var now = rocaAhora();
    if (nombre && CT && CT.expresiones[nombre]) CA.ex = { nombre: nombre, t0: now, dura: Infinity, solo: true };   // la escena es parte del inicio: solo los ojos, sin sol (Decisión 009 (docs/decisiones/009-inicio-sin-sol.md))
    else if (CA.ex) CA.ex.dura = Math.max(0, now - CA.ex.t0) + CT.ritmo.sale_ms;   // se va con su fundido, sin saltos
  }
  /* Los botones de la escena (las manos de js/alma-fisica.js). b = { id, el, casa: { x, y }, w, h, p: dónde lo lleva }. */
  function esLleva(b, x, y) { var AF = w.AlmaFisica; if (!AF || !AF.mover) return; AF.mover(b.el, x, y, { ya: !b.p }); b.p = { x: x, y: y }; }
  function esPose(b, o) { var AF = w.AlmaFisica; if (o.rot != null) b.r = o.rot; if (AF && AF.pose) AF.pose(b.el, o); }
  function esSuelta(b, o) { var AF = w.AlmaFisica; b.suelto = true; if (AF && AF.soltar) AF.soltar(b.el, o); }
  function esGolpe(b, k) { var AF = w.AlmaFisica; if (AF && AF.golpe) AF.golpe(b.el, k); }
  /* Una caída dibujada (gravedad: y con u²) desde arriba de la pantalla hasta un lugar que no es el suyo. */
  function esCae(b, x0, x1, y1, ms, gira) {
    var y0 = -(b.h / 2 + 12 * ES.e);
    esTw(ms, function (u) { esLleva(b, esLerp(x0, x1, u), esLerp(y0, y1, u * u)); esPose(b, { rot: gira * u * u, fija: true }); });
  }
  /* Las marcas de dibujo animado: «!» o «?» (aparecen con un saltito y se van) y el polvo de un choque, en la capa de la
     escena (debajo de la roca). x, y: números o funciones (para seguir a la roca). Sin destellos: solo aparecen y se van. */
  function esCapa() {
    if (ES.capa && ES.capa.parentNode) return ES.capa;
    var c = ES.capa = d.createElement("div"); c.className = "san-esc"; c.setAttribute("aria-hidden", "true");
    if (E.ov && E.stone) E.ov.insertBefore(c, E.stone); else d.body.appendChild(c);
    return c;
  }
  function esMarca(txt, x, y, ms, chica) {
    var m = d.createElement("b"); m.className = "san-esc-m"; m.textContent = txt; m.style.fontSize = (26 * ES.e * (chica ? AP.marcas.chica : 1)).toFixed(1) + "px"; esCapa().appendChild(m);
    ES.marcas.push({ el: m, t0: ES.ahora, ms: ms, x: x, y: y, tipo: "m" });
  }
  function esPolvo(x, y, n) {
    n = n || 6;
    for (var i = 0; i < n; i++) {
      var p = d.createElement("i"); p.className = "san-esc-p"; esCapa().appendChild(p);
      ES.marcas.push({ el: p, t0: ES.ahora, ms: AP.marcas.polvo_ms, x: x, y: y, a: Math.PI * (i / Math.max(1, n - 1)) + Math.PI, v: (AP.marcas.polvo_px + (i % 3) * 10) * ES.e, tipo: "p" });
    }
  }
  function esMarcasPaso() {
    ES.marcas = ES.marcas.filter(function (m) {
      var u = (ES.ahora - m.t0) / m.ms; if (u >= 1 || !m.el.parentNode) { if (m.el.parentNode) m.el.parentNode.removeChild(m.el); return false; }
      if (m.tipo === "p") {
        var q = esSale(u);
        m.el.style.transform = "translate(" + (m.x + Math.cos(m.a) * m.v * q).toFixed(1) + "px," + (m.y + Math.sin(m.a) * m.v * .55 * q).toFixed(1) + "px) scale(" + (1 - u * .7).toFixed(2) + ")"; m.el.style.opacity = (1 - u).toFixed(2);
        return true;
      }
      var pu = AP.marcas.pop_ms / m.ms, pop = u < pu ? esSale(u / pu) * 1.25 : 1.25 - .25 * Math.min(1, (u - pu) / .2), o = u > .75 ? 1 - (u - .75) / .25 : 1;
      var X = typeof m.x === "function" ? m.x() : m.x, Y = typeof m.y === "function" ? m.y() : m.y, wv = m.el.offsetWidth, hv = m.el.offsetHeight;
      m.el.style.transform = "translate(" + (X - wv / 2).toFixed(1) + "px," + (Y - hv - 4 * Math.sin(Math.PI * u)).toFixed(1) + "px) scale(" + pop.toFixed(3) + ")"; m.el.style.opacity = o.toFixed(3);
      return true;
    });
  }
  /* Dónde va el «!» de la roca: arriba a su derecha, siguiéndola. */
  function esArribaX() { var R = ES.R, r = Math.max(0, aS.x) / 2; return R ? R.x + r * .56 * R.s : 0; }
  function esArribaY() { var R = ES.R, r = Math.max(0, aS.x) / 2; return R ? R.y + R.dy - r * .95 * R.s : 0; }
  /* Las tres escenas (ROCA.apertura): pasos [ms a velocidad 1, qué empieza]. Lugares en px de un iPhone de 390 x 844,
     escalados con ES.e. ST.plano y ST.chico: el mismo encogerse, pasear chica y crecer de la siesta. */
  var ESCENAS = {
    atorado: function (S, B) {
      var e = ES.e, b = B[0], c = ES.casa, AX = S.traba[0] * e, AY = c.y + S.traba[1] * e, P = ST.plano;
      esCorre([
        [S.espera_ms],
        [S.cae_ms, function () { esCae(b, b.casa.x, AX, AY, S.cae_ms, S.cae_gira); }],   // el Tablero cae y se traba en la orilla
        [S.mira_ms, function () {
          esGolpe(b, S.golpe); esPolvo(AX - 40 * e, AY + 18 * e, 5); esCara("asombro"); esMarca("!", esArribaX, esArribaY, 800);   // Alma se sorprende
          esTw(S.mira_ms, function (u) { esPose(b, { rot: S.cae_gira + 9 * Math.sin(Math.PI * u) * (1 - u), fija: true }); });
        }],
        [S.duda_ms, function () { esPose(b, { tiembla: S.tiembla }); }],   // tiembla: está trabado
        [P.encoge_ms, function () { esCara(null); esTam(ST.chico, P.encoge_ms, 0); }],
        [S.va_ms, function () { esVa(AX + S.va[0] * e, AY + S.va[1] * e, S.va_ms); }],   // la roca va hacia el botón
        [S.impulso_ms, function () { esCara("berrinche"); esVa(AX + S.impulso[0] * e, AY + S.impulso[1] * e, S.impulso_ms, { pasos: 0, ladea: -2 }); }],   // toma impulso
        [S.empuja_ms, function () { esVa(AX + S.empuja[0] * e, AY + S.empuja[1] * e, S.empuja_ms, { pasos: 0, lineal: true, ladea: 3 }); }],   // lo empuja
        [S.alegre_ms, function () { esPolvo(AX + 30 * e, AY - 20 * e, 6); esPose(b, { tiembla: 0 }); esSuelta(b, { cae: true, giro: S.suelta_giro }); esCara("asombro"); esVa(esCasa().x, esCasa().y, S.vuelve_ms); }],   // cae a su lugar con un rebote; la roca vuelve a casa
        [Math.max(0, S.vuelve_ms - S.alegre_ms), function () { esCara("alegre"); }],
        [P.crece_ms, function () { esTam(1, P.crece_ms, P.pop); }],
        [S.hurra_ms, function () { esCara("hurra"); }],
        [AP.fin_ms, function () { esCara(null); }],
        [0, escenaTermina]
      ]);
    },
    perdido: function (S, B) {
      var e = ES.e, b = B[0], c = b.casa, X0 = c.x + S.cae[0] * e, Y0 = c.y + S.cae[1] * e, PX = VW() + S.rueda[0] * e, PY = c.y + S.rueda[1] * e, P = ST.plano, rr = 0;
      esCorre([
        [S.espera_ms],
        [S.cae_ms, function () { esCae(b, c.x - 30 * e, X0, Y0, S.cae_ms, S.cae_gira); }],   // «Pregúntale a Alma» se pasa de largo
        [S.rueda_ms, function () {   // se va rodando hacia donde no es
          esGolpe(b, S.golpe); esPolvo(X0, Y0 + 28 * e, 5);
          esTw(S.rueda_ms, function (u) { var q = esSale(u), x = esLerp(X0, PX, q); esLleva(b, x, esLerp(Y0, PY, q) - 24 * e * Math.abs(Math.sin(Math.PI * 2 * q)) * (1 - q)); rr = S.cae_gira + (x - X0) / (S.rueda_px * e) * 57.3; esPose(b, { rot: rr, fija: true }); });
        }],
        [P.encoge_ms, function () {   // está perdido
          var r0 = rr % 360; esMarca("?", PX + 18 * e, PY - 40 * e, 1100, true); esCara("preocupada");
          esTw(S.duda_ms, function (u) { esPose(b, { rot: r0 * (1 - u), fija: true }); }, function () { ES.duda = { b: b, t0: ES.ahora }; });
          esTam(ST.chico, P.encoge_ms, 0);
        }],
        [S.alcanza_ms, function () { esCara(null); esVa(PX + S.alcanza[0] * e, PY + S.alcanza[1] * e, S.alcanza_ms); }],   // la roca lo alcanza
        [S.salta_ms, function () {
          esCara("alegre"); ES.duda = null; esPose(b, { rot: 0, fija: true }); esMarca("!", PX, PY - 46 * e, 600, true);
          esTw(S.salta_ms, function (u) { esLleva(b, PX, PY - 22 * e * Math.sin(Math.PI * u)); });
        }],
        [S.lleva_ms, function () {   // el botón la sigue como patito
          ES.rastro = [[PX, PY], [ES.R.x, ES.R.y]]; ES.sigue = { b: b, d: S.sigue_px * e };
          esVa(esCasa().x + S.lleva[0] * e, esCasa().y + S.lleva[1] * e, S.lleva_ms, { salto: S.lleva_salto });
        }],
        [S.llega_ms],
        [S.lugar_ms, function () {   // salta a su lugar
          ES.sigue = null; var p = b.p || { x: c.x, y: c.y };
          esVa(esCasa().x, esCasa().y, S.vuelve_ms);
          esTw(S.lugar_ms, function (u) { esLleva(b, esLerp(p.x, c.x, u), esLerp(p.y, c.y - S.lugar_alto * e, u) - 30 * e * Math.sin(Math.PI * u)); });
        }],
        [Math.max(0, S.vuelve_ms - S.lugar_ms), function () { esSuelta(b, { cae: true }); esCara("hurra"); }],
        [P.crece_ms, function () { esCara("alegre"); esTam(1, P.crece_ms, P.pop); }],
        [S.hurra_ms],
        [AP.fin_ms, function () { esCara(null); }],
        [0, escenaTermina]
      ]);
    },
    pelea: function (S, B) {
      var e = ES.e, a = B[0], b = B[1], MX = (a.casa.x + b.casa.x) / 2, Y = (a.casa.y + b.casa.y) / 2, P = ST.plano, j = S.junto_px * e, ya = S.mira_ms + S.sorpresa_ms + P.encoge_ms + S.va_ms;
      esCorre([
        [S.espera_ms],
        [S.cae_ms, function () { esCae(a, a.casa.x - 20 * e, MX - j, Y, S.cae_ms, S.cae_gira); esCae(b, b.casa.x + 20 * e, MX + j, Y, S.cae_ms, -S.cae_gira); }],   // los dos caen al mismo lugar
        [S.mira_ms, function () {   // se empujan por el lugar
          esGolpe(a, S.golpe); esGolpe(b, S.golpe); esPolvo(MX, Y - 6 * e, 7);
          esTw(S.pelea_ms, function (u) {
            var t = u * S.pelea_ms / 1000, s = Math.sin(2 * Math.PI * S.pelea_hz * t), g = Math.max(0, Math.sin(2 * Math.PI * S.pelea_hz * t + .6)), px = S.pelea_px * e;
            esLleva(a, MX - 30 * e + px * s, Y - 10 * e * Math.abs(Math.sin(Math.PI * S.pelea_hz * t)));
            esLleva(b, MX + 30 * e + px * s, Y - 10 * e * Math.abs(Math.cos(Math.PI * S.pelea_hz * t)));
            esPose(a, { rot: 11 + 7 * s, sx: 1 - .07 * g, fija: true }); esPose(b, { rot: -11 + 7 * s, sx: 1 - .07 * (1 - g), fija: true });
          });
          esEsp(380, function () { esPolvo(MX, Y - 12 * e, 5); }); esEsp(860, function () { esPolvo(MX, Y - 6 * e, 5); });
        }],
        [S.sorpresa_ms, function () { esCara("asombro"); esMarca("!", esArribaX, esArribaY, 700); }],   // Alma se sorprende
        [P.encoge_ms, function () { esCara(null); esTam(ST.chico, P.encoge_ms, 0); }],
        [S.va_ms, function () { esCara("berrinche"); esVa(MX, Y + S.arriba * e, S.va_ms); }],   // la roca va a ayudar
        [Math.max(0, S.pelea_ms - ya)],
        [S.baja_ms, function () {   // se mete en medio y los separa
          var a0 = a.p || a.casa, b0 = b.p || b.casa, ra = a.r || 0, rb = b.r || 0;
          esVa(MX, Y + S.medio * e, S.baja_ms, { pasos: 0, lineal: true });
          esTw(S.baja_ms, function (u) {
            var q = esSale(u); esLleva(a, esLerp(a0.x, a.casa.x - S.separa_px * e, q), a0.y); esLleva(b, esLerp(b0.x, b.casa.x + S.separa_px * e, q), b0.y);
            esPose(a, { rot: ra * (1 - q) - 8 * q, sx: 1, fija: true }); esPose(b, { rot: rb * (1 - q) + 8 * q, sx: 1, fija: true });
          });
        }],
        [S.sube_ms, function () { esPolvo(MX - 70 * e, Y, 4); esPolvo(MX + 70 * e, Y, 4); esVa(MX, Y + S.sube * e, S.sube_ms, { pasos: 0 }); }],   // la roca se aparta
        [120, function () { esSuelta(a, { salto: 14 * e, giro: 120 }); esSuelta(b, { salto: 14 * e, giro: -120 }); esCara("alegre"); }],   // un saltito y cada uno a su lugar
        [S.vuelve_ms, function () { esVa(esCasa().x, esCasa().y, S.vuelve_ms); }],
        [P.crece_ms, function () { esTam(1, P.crece_ms, P.pop); }],
        [S.hurra_ms, function () { esCara("hurra"); }],
        [AP.fin_ms, function () { esCara(null); }],
        [0, escenaTermina]
      ]);
    }
  };
  /* Los botones con que juega la escena (AlmaFisica.cuerpos), a la vista y en la pantalla; null si falta alguno. */
  function escenaBotones(nombre) {
    var AF = w.AlmaFisica, S = AP && AP[nombre]; if (!AF || !AF.cuerpos || !AF.pose || !E.stone || !S || !ESCENAS[nombre]) return null;
    var L = AF.cuerpos(), vw = VW(), vh = VH(), out = [];
    S.botones.forEach(function (id) {
      var c = L.filter(function (x) { return x.id === id; })[0];
      if (c && c.rect.width && c.casa.x > 0 && c.casa.x < vw && c.casa.y > 0 && c.casa.y < vh) out.push({ id: id, el: c.el, casa: { x: c.casa.x, y: c.casa.y }, w: c.el.offsetWidth || c.rect.width, h: c.el.offsetHeight || c.rect.height, p: null });
    });
    return out.length === S.botones.length ? out : null;
  }
  function escenaPuede() { return !RM && !AL.on && !AL.chat && !AL.min && AL.vis && d.visibilityState !== "hidden" && !(E.ov && /\b(pend|noti|chat|ending)\b/.test(E.ov.className)); }
  /* Cuánto pasó (ms, hora de verdad) desde la apertura anterior, y anota esta (sa_alma_apertura_ts); null si no hay. No es
     movimiento: decide si la app se está reabriendo (ROCA.apertura.estilos.reabrir; Juan, 7-dic-2026). */
  function aperturaHace() {
    var ahora = Date.now(), hace = null;
    try { var ts = +localStorage.getItem("sa_alma_apertura_ts"); if (ts > 0) hace = ahora - ts; localStorage.setItem("sa_alma_apertura_ts", String(ahora)); } catch (x) {}
    return hace;
  }
  function aperturaEmpieza(op) {
    var AF = w.AlmaFisica, n = 0, g = null; try { n = +localStorage.getItem("sa_alma_apertura_n") || 0; g = localStorage.getItem("sa_alma_cara_dia"); } catch (x) {}
    var logo = !!(cfg && cfg.cara && CT) && (CA.t1 ? !CA.formada : rocaCaraHoy(new Date(), g).primera);   // la apertura con el logo ΛLMΛ (la primera del día)
    var rit = rocaRitmoAhora(), est = { rm: RM, escondida: d.visibilityState === "hidden", conversacion: !!(AL.on || AL.chat || AL.min), logo: logo, urgente: AV.gana === "urgente" || rit.nivel === "super" };
    var a = op.escena ? { cuenta: false, n: n, escena: AP && AP[op.escena] && !RM && escenaPuede() ? op.escena : null } : rocaApertura(n, est, AP);
    var B = a.escena && escenaPuede() ? escenaBotones(a.escena) : null;
    if (a.cuenta && (B || !a.escena)) { try { localStorage.setItem("sa_alma_apertura_n", String(a.n)); } catch (x) {} }   // si a la escena le faltan sus botones, la próxima lo vuelve a intentar
    /* el estilo de esta apertura (rocaAperturaEstilo): fijo por la dirección o el favorito guardado; si no, al azar con
       sus pesos y sin repetir el de la vez anterior (sa_alma_apertura_estilo_ult), salvo Globo y Flotan; al reabrir, Aparecen */
    var qe = null, fav = null, ult = null, hace = aperturaHace(); try { qe = (location.search.match(/[?&]apertura=([a-z]+)/) || [])[1] || null; fav = localStorage.getItem("sa_alma_apertura_estilo"); ult = localStorage.getItem("sa_alma_apertura_estilo_ult"); } catch (x) {}
    var es = rocaAperturaEstilo(Math.random(), AP, RM, op.estilo || qe || fav, ult, hace);   // al reabrir en 5 min o menos, Aparecen (ROCA.apertura.estilos.reabrir)
    if (!(op.estilo || qe || fav)) try { localStorage.setItem("sa_alma_apertura_estilo_ult", es); } catch (x) {}
    w.SANav.aperturaEstilo = es;
    /* La roca entra en sintonía con los botones (ENTRADA.roca, AlmaFisica.entradaRoca), con el reloj de la roca; no en la
       apertura juguetona (esa escena ya mueve la roca) ni con reducir movimiento. Tampoco con op.aterriza (el inicio dentro
       de la app): ahí la roca ya está en su lugar, la trae el portal de la app, que aterriza en ella.
       Decisión 105 (docs/decisiones/105-arranque-aterriza-en-la-roca.md) */
    /* La roca ya en su casa antes de aparecer: la página acaba de ubicar todo (AlmaApertura.antes; el teléfono acostado da
       su casa con SANav.casa) mientras nadie la ve. Sin esto, la roca aparecía en la casa de antes (al centro) y se
       deslizaba a la nueva justo después de aparecer, y el portal de la app aterrizaba donde ya no estaba. */
    if (!op.escena && AL.esc && aX && !AL.on && !stoneDrag && !dragging && !V.anim) { var tc = stoneTarget(); aX.x = aX.t = tc.x; aY.x = aY.t = tc.y; aS.x = aS.t = tc.s; aX.v = aY.v = aS.v = 0; stoneRender(); }
    ER.estilo = !RM && !B && AF && AF.entradaRoca && !op.aterriza ? es : null; ER.t0 = rocaAhora(); if (ER.estilo) almaLoopOn();
    if (AF && AF.gravedad) AF.gravedad({ menos: B ? B.map(function (b) { return b.el; }) : null, estilo: es === "cae" ? null : es });
    if (B) escenaEmpieza(a.escena, B);
    return { escena: B ? a.escena : null, n: a.n, cuenta: a.cuenta, estilo: es };
  }
  function escenaEmpieza(nombre, B) {
    escenaFin();
    var sp = stonePt(); ES.on = true; ES.nombre = nombre; ES.tk++; ES.tareas = []; ES.ahora = ES.t0 = rocaAhora(); ES.fin = null;
    ES.e = Math.max(.6, Math.min(2, Math.min(VW() / 390, VH() / 844))); ES.casa = { x: sp.x, y: sp.y }; ES.R = { x: sp.x, y: sp.y, s: 1, rot: 0, dy: 0, mueve: false };
    ES.B = B; ES.rastro = []; ES.sigue = null; ES.duda = null;
    siestaCorta(); siestaReloj(0);
    if (CT && CA.t1 && CA.formada) { CA.base = (CT.espera_s + CT.forma_s + CT.saludo_s) * 1000; CA.t1 = rocaAhora(); CA.rap = CA.rapG = 1; caraDespiertaYa(CA.t1); }   // la escena es el saludo: la cara ya puesta (si dormía, despierta)
    escenaOir(); almaLoopOn();
    try { d.documentElement.setAttribute("data-apertura", nombre); } catch (x) {}
    ESCENAS[nombre](AP[nombre], B);
    return true;
  }
  function escenaPaso(now) {
    if (!ES.on) return;
    if (!escenaPuede()) { escenaFin(); return; }
    ES.ahora = now; ES.casa = (function (p) { return { x: p.x, y: p.y }; })(stonePt());
    if (now - ES.t0 > (AP.tope_ms + AP.fin_ms)) { escenaFin(); return; }   // el tope: nunca más que esto
    esTareas();
    if (!ES.on || !ES.R) return;
    var R = ES.R; ES.rastro.push([R.x, R.y]); if (ES.rastro.length > 900) ES.rastro.shift();
    if (ES.sigue) {   // como patito: por donde pasó la roca, siempre a la misma distancia detrás, dando saltitos
      var L = ES.rastro, acc = 0, p = null, S = AP.perdido, t = (now - ES.t0) / 1000;
      for (var i = L.length - 1; i > 0; i--) {
        var dd = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); acc += dd;
        if (acc >= ES.sigue.d) { var k = (acc - ES.sigue.d) / Math.max(.01, dd); p = { x: esLerp(L[i - 1][0], L[i][0], k), y: esLerp(L[i - 1][1], L[i][1], k) }; break; }
      }
      if (p) esLleva(ES.sigue.b, p.x, p.y - S.sigue_salto * ES.e * Math.abs(Math.sin(Math.PI * S.sigue_hz * t)));
    }
    if (ES.duda) { var D = AP.perdido; esPose(ES.duda.b, { rot: D.duda_gira * Math.sin(2 * Math.PI * D.duda_hz * (now - ES.duda.t0) / 1000), fija: true }); }   // duda: se mece de un lado al otro
    esMarcasPaso();
  }
  function escenaTermina() { if (!ES.on) return; escenaFin(); }
  /* Todo a su lugar: los botones a su casa exacta (el tocado, bajo el dedo hasta soltarlo), la roca de su tamaño en casa,
     sin marcas y la cara sin la expresión de la escena. toque: el elemento tocado (un toque salta al final). */
  function escenaFin(toque) {
    if (!ES.on && !ES.marcas.length) return;
    var AF = w.AlmaFisica; ES.on = false; ES.tk++; ES.tareas = []; ES.sigue = null; ES.duda = null; ES.R = null;
    (ES.B || []).forEach(function (b) {
      if (!AF) return;
      if (toque && b.el.contains(toque)) {   // el botón tocado se queda bajo el dedo y se puede usar; al soltar vuelve levitando
        AF.agarrar(b.el); if (AF.pose) AF.pose(b.el, { rot: 0, sx: 1, tiembla: 0, fija: false });
        var suelta = function () { w.removeEventListener("pointerup", suelta, true); w.removeEventListener("pointercancel", suelta, true); AF.soltar(b.el, { volver: true, ms: 260 }); };
        w.addEventListener("pointerup", suelta, true); w.addEventListener("pointercancel", suelta, true);
      } else AF.soltar(b.el, { ya: true });
    });
    ES.B = [];
    ES.marcas.forEach(function (m) { if (m.el.parentNode) m.el.parentNode.removeChild(m.el); }); ES.marcas = [];
    if (CA.ex && CT && CT.expresiones[CA.ex.nombre]) esCara(null);
    try { d.documentElement.removeAttribute("data-apertura"); } catch (x) {}
  }
  function escenaOir() {
    if (ES.oye) return; ES.oye = true;
    d.addEventListener("pointerdown", function (e) { if (ES.on) escenaFin(e.target); }, true);   // un toque salta al final
    d.addEventListener("visibilitychange", function () { if (ES.on && d.visibilityState === "hidden") escenaFin(); });
  }
  function escenaTf() {
    var R = ES.R; if (!ES.on || !R) return "";
    var sp = stonePt(), dx = R.x - sp.x, dy = R.y + R.dy - sp.y;
    if (Math.abs(dx) < .01 && Math.abs(dy) < .01 && !R.rot && R.s === 1) return "";
    return " translate(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px) rotate(" + R.rot.toFixed(2) + "deg) scale(" + R.s.toFixed(4) + ")";
  }
  /* La entrada de la roca (ENTRADA.roca de js/alma-fisica.js, AlmaFisica.entradaRoca; la empieza aperturaEmpieza con el
     estilo de los botones): un transform más mientras dura, con el reloj de la roca. El aplastón se apoya en su borde de
     abajo (si se aplasta, no se hunde ni flota); al terminar no queda nada: su lugar exacto, sin salto. El fundido es el de
     la página (la apertura del inicio): aquí nunca se esconde la roca. */
  var ER = { estilo: null, t0: 0 };
  function entradaTf() {
    if (!ER.estilo) return "";
    var AF = w.AlmaFisica, P = AF && AF.entradaRoca ? AF.entradaRoca(ER.estilo, (rocaAhora() - ER.t0) / 1000) : null;
    if (!P || P.fin) { ER.estilo = null; return ""; }
    var y = P.y + (P.sx !== P.sy ? Math.max(0, aS.x) / 2 * (1 - P.sy) : 0);
    return " translate(" + P.x.toFixed(2) + "px," + y.toFixed(2) + "px)" + (P.sx !== 1 || P.sy !== 1 ? " scale(" + P.sx.toFixed(4) + "," + P.sy.toFixed(4) + ")" : "");
  }
  var CT = ROCA.cara, CA = { t1: 0, base: 0, rap: 1, rapG: 1, hasta: null, pose: null, els: null, acc: null, txt: {}, ex: null, fija: false, prox: 0, ritmo: 0, pers: null, saludo: null, m: null, exEls: {}, exSvg: null, vuela: null, llego: false, mCaja: null };
  function caraMs() { return CA.base + (rocaAhora() - CA.t1) * CA.rap; }
  /* El personaje de Alma (ROCA.cara.personajes): el invitado de la última siesta (se guarda), o el robot del mes. */
  function caraPersonaje(k, guarda) {
    if (!CT || !CT.personajes || !CT.personajes[k]) return;
    CA.pers = k; if (!CA.saludoFijo) CA.saludo = CT.personajes[k].saludo;
    if (guarda) try { localStorage.setItem("sa_alma_personaje", k); } catch (x) {}
  }
  function caraEmpieza() {
    /* Una vez al día: la primera apertura del día ve el logo volverse cara; las demás empiezan sin ojos y sin saludo: la
       roca lisa, dos parpadeos y los ojos (Juan, 5-dic-2026: «en el modo de inicio, Alma siempre va a iniciar sin ojos;
       dos blinks y mostrar los ojos»). Decisión 009 (docs/decisiones/009-inicio-sin-sol.md) */
    var g = null; try { g = localStorage.getItem("sa_alma_cara_dia"); } catch (x) {}
    var hoy = rocaCaraHoy(new Date(), g);
    CA.formada = !hoy.primera;
    if (hoy.primera) { try { localStorage.setItem("sa_alma_cara_dia", hoy.marca); } catch (x) {} }
    else { CA.base = (CT.espera_s + CT.forma_s + CT.saludo_s) * 1000; CA.abreT0 = RM ? 0 : rocaAhora(); caraApertura(); }   // la cara puesta, sin saludo: solo abren los ojos (o despierta)
    var k = null; try { k = localStorage.getItem("sa_alma_personaje"); } catch (x) {}
    if (!k || !CT.personajes[k]) { var IVs = ROCA.invitados; k = IVs.robots[new Date().getMonth() % IVs.robots.length]; }
    caraPersonaje(k, false);
    if (!CA.m) CA.m = rocaCaraSalida(Math.random(), CT, new Date(), "alma");
  }
  /* La apertura con la cara formada que toca esta vez (ROCA.cara.aperturas, rocaCaraApertura): se turnan. "parpadea" deja
     lo de caraEmpieza (la roca lisa, dos parpadeos y los ojos); "despierta" (Juan, 4-dic-2026: «que Alma esté con la misma
     animación de dormido y se despierte, abra los ojos»): los ojos cerrados con la expresión Sueño y sus Zzz, solo los ojos
     y las marcas (sin color: decisión 009), y a los duerme_ms abren con los mismos dos parpadeos. nombre: el del banco. */
  function caraApertura(nombre) {
    var i = 0; try { i = +localStorage.getItem("sa_alma_apertura_cara") || 0; } catch (x) {}
    var a = nombre || rocaCaraApertura(i, CT, RM);
    if (!nombre) try { localStorage.setItem("sa_alma_apertura_cara", String((i + 1) % 1000)); } catch (x) {}
    CA.dormida = false; CA.apertura = a;
    if (a !== "despierta" || RM) return a;
    var D = CT.aperturas.despierta, now = rocaAhora();
    CA.dormida = true; CA.abreT0 = now + D.duerme_ms;
    CA.ex = { nombre: D.ex, t0: now, dura: D.duerme_ms + CT.ritmo.sale_ms, solo: true, marcas: true };   // Decisión 009 (docs/decisiones/009-inicio-sin-sol.md)
    return a;
  }
  /* Dormida, un toque o una conversación la despiertan ya: la expresión se va y los ojos abren con sus dos parpadeos. */
  function caraDespiertaYa(now) {
    if (!CA.dormida) return; CA.dormida = false;
    if (CA.abreT0 > now) CA.abreT0 = now;
    if (CA.ex && CA.ex.marcas) CA.ex.dura = Math.max(0, now - CA.ex.t0) + CT.ritmo.sale_ms;
  }
  /* La cara entre conversaciones (Alma tranquila, Juan 5-dic-2026: «no debería hacer randomly expresión de enojo o de
     susto… Algunas microexpresiones por aquí y por allá»). En la llamada, la de la llamada (caraLlamadaEx). Dentro de una
     mini escena (la Siesta de Alma: por inactividad o al tocar un espacio vacío), una expresión de su personaje
     (rocaPersonajeEx) a ROCA.cara.ritmo.escena.desde de la escena. Fuera de eso, solo Microexpresiones (rocaReposoEx:
     leves, a medias, solo los ojos), la primera a reposo.primera_s y después una cada 2 a 4 minutos; al volver de una
     conversación, el reloj empieza otra vez (nada sale de golpe al colgar). */
  function caraAgenda(now) {
    var R = CT.ritmo, quieta = AL.esc && !AL.on && !AL.chat, enLl = AL.on && !AL.chat, enEsc = !!(SI.esc || SI.corte); if (!R || CA.fija || ES.on) return;   // en la escena de la apertura la cara la pone la escena
    /* las de la mirada que sigue (siestaMira: cortas y solo de los ojos) duran lo suyo, dentro o fuera de la escena: sin
       cortarse de golpe al terminar la escena; la conversación sí las quita */
    if (CA.ex && (now - CA.ex.t0 > CA.ex.dura || (CA.ex.llamada ? !enLl : CA.ex.mira ? enLl || !AL.esc : CA.ex.escena ? !enEsc : !quieta || enEsc))) CA.ex = null;
    if (enLl) { caraLlamadaEx(now); CA.prox = 0; return; }
    if (enEsc) {
      if (SI.esc && !CA.ex && CA.exEsc !== SI.t0 && now - SI.t0 >= (SI.dur || SI.esc.ms) * R.escena.desde) { CA.exEsc = SI.t0; CA.ex = { nombre: rocaPersonajeEx(SI.esc.invitado, Math.random(), CT), t0: now, dura: R.dura_s * 1000, solo: true, escena: true }; }
      return;
    }
    if (!quieta) { CA.prox = 0; return; }   // en el chat o fuera del inicio: el reloj de las microexpresiones espera
    if (!CA.prox) { CA.nRep = 0; CA.prox = now + (CA.ritmo ? CA.ritmo * 1000 : rocaReposoEspera(0, 0, CT)); }
    if (!CA.ex && now >= CA.prox) {
      CA.nRep = (CA.nRep || 0) + 1; CA.prox = now + (CA.ritmo ? CA.ritmo * 1000 : rocaReposoEspera(CA.nRep, Math.random(), CT));
      var x = rocaReposoEx(Math.random(), CT); if (x) CA.ex = { nombre: x.nombre, t0: now, dura: x.dura, k: x.k, solo: x.solo, reposo: true };
    }
  }
  /* En la llamada los ojos se expresan (ROCA.cara.llamada): la de cuando Alma habla o la de cuando te escucha, solo los
     ojos (solo: sin marcas, sin color, sin mover el cuerpo) y a medias (k). Al cambiar, la de antes sale y entra la nueva. */
  function caraLlamadaEx(now) {
    var LL = CT.llamada || {}, g = CA.gesto && now - CA.gesto.t0 < (LL.gesto_s || 0) * 1000 ? CA.gesto.k : null;   // lo que se acaba de decir (gestoPon) se queda gesto_s en los ojos
    var n = rocaCaraLlamadaEx(AL.habla, CT, g), x = CA.ex;
    if (x && !x.llamada) CA.ex = x = null;
    if (x && x.dura === Infinity && x.nombre !== n) { x.dura = now - x.t0 + CT.ritmo.sale_ms; return; }   // la de antes sale
    if (!x && n) CA.ex = { nombre: n, t0: now, dura: Infinity, llamada: true, solo: true, k: LL.k == null ? 1 : LL.k };
  }
  /* ── LA CARA, el cableado (ROCA.cara; las funciones puras son rocaCaraPose, rocaMarcas, rocaHaloEx…). Solo si la página
     la pide (cfg.cara: el inicio de la app de Alma). El reloj empieza al montar (una vez por cada vez que se abre la app).
     stoneRender la pinta en cada cuadro: cada letra del logo (.san-lp, con su centro en data-c) con su transform, solo
     cuando cambia; lo que la M se vuelve (.san-acc); el sobre que vuela a Pendientes (.san-vuela); el color de adentro
     (el brillo interno oficial, con rocaBrillo) y de afuera (el halo oficial, con rocaHalo) y las marcas de la expresión (.san-ex); y el saludo, la mirada y el cuerpo
     de la expresión como un transform más de la roca (caraTf), solo en el inicio sin conversación. ── */
  function caraPinta() {
    var activo = AL.on || AL.chat || stoneDrag || st.S === 3 || st.S === 4;   // un comando o una conversación
    if (!CT || !cfg || !cfg.cara || !E.stone) { CA.pose = null; if (activo && (caraMotivo() !== "llamada" || !ojosIdos())) ojosGuarda(); ojosPaso(); return; }
    var now = rocaAhora();
    if (!CA.t1) { CA.t1 = now; caraEmpieza(); E.stone.classList.add("san-cara"); }
    caraAgenda(now);
    if (CA.dormida && CA.abreT0 <= now) CA.dormida = false;   // ya despertó
    if (activo) caraDespiertaYa(now);   // dormida (la apertura «despierta»): un comando o la llamada la despiertan ya
    if (activo) caraDespierta(now, caraMotivo());   // los ojos vuelven (con un comando); la llamada sola no cambia la cara
    var op = { saludo: CA.saludo, m: CA.m, rap: CA.rap, formada: CA.formada, abre: CA.abreT0 ? now - CA.abreT0 : null, dormida: !!CA.dormida, ex: CA.ex ? { nombre: CA.ex.nombre, t: now - CA.ex.t0, dura: CA.ex.dura, k: CA.ex.k, solo: CA.ex.solo, marcas: CA.ex.marcas, reposo: !!CA.ex.reposo } : null,
      mira: SI.mira.w > .002 ? { x: SI.mira.x, y: SI.mira.y, w: SI.mira.w } : null };   // los ojos siguen a lo que vuelve (siestaMira)
    var p = CA.pose = rocaCaraPose(caraMs(), CT, RM, op);
    if (p.fase === "cara" && !CA.guardoCara) { CA.guardoCara = true; ojosGuarda(true); }
    /* El saludo y el vuelo del sobre van siempre a su tiempo, aunque el reloj de la cara corra rápido (banco de prueba). */
    var rq = p.fase === "saludo" || (p.m.vuela > 0 && p.m.vuela < 1) ? 1 : CA.hasta && p.fase === CA.hasta ? (CA.rapG = 1) : CA.rapG;
    if (rq !== CA.rap) { CA.base = caraMs(); CA.t1 = now; CA.rap = rq; }
    if (!CA.els || !CA.els.length || !E.stone.contains(CA.els[0])) CA.els = Array.prototype.slice.call(E.stone.querySelectorAll(".san-lp"));
    CA.els.forEach(function (g) {
      var k = g.getAttribute("data-l"), e = p.letras[k]; if (!e) return;
      var c = (g.getAttribute("data-c") || "0 0").split(" "), cx = +c[0], cy = +c[1];
      var tx = "translate(" + (cx + e.dx).toFixed(2) + " " + (cy + e.dy).toFixed(2) + ")" + (e.rot ? " rotate(" + e.rot.toFixed(2) + ")" : "") + " scale(" + e.sx.toFixed(4) + " " + e.sy.toFixed(4) + ") translate(" + (-cx) + " " + (-cy) + ")";
      if (CA.txt[k] !== tx) { CA.txt[k] = tx; g.setAttribute("transform", tx); }
      var o = e.o.toFixed(3); if (CA.txt[k + "o"] !== o) { CA.txt[k + "o"] = o; g.setAttribute("opacity", o); }
      if (k === "m" && p.m.salida === "sobre" && p.m.lineas > 0 && !(p.m.vuela > 0)) CA.mCaja = caraCajaM(g);
    });
    caraOjos(p); caraAcc(p); caraVuela(p); caraEx(p);
  }
  /* Alma vuelve (Juan, 4-dic-2026: «cada vez que se reactiva Alma con algún comando o con alguna comunicación, vuelven
     a aparecer los ojos; después de cierto tiempo se vuelven a ocultar; y cuando vuelvan a aparecer hagan blinks, como que
     se están abriendo los ojos»). Durante la entrada (logo, forma, saludo) no cambia nada; con la cara puesta, su tiempo
     vuelve a empezar (sin saltar la mirada); ya ida, los ojos abren con dos parpadeos (op.abre en rocaCaraPose). */
  function caraDespierta(now, motivo) {
    var p = CA.pose, q = rocaCaraDespierta(p ? p.fase : "", motivo);
    if (!(p && q === "nada" && motivo === "llamada" && (p.fase === "se_va" || p.fase === "lisa"))) ojosGuarda();   // la llamada con la cara ida no la «despierta» en las otras páginas
    if (!p || !CA.t1) return;
    var t3 = (CT.espera_s + CT.forma_s + CT.saludo_s) * 1000, cic = CT.mira.ciclo_s * 1000, ms = caraMs();
    if (q === "sigue") { if (ms - t3 > 2 * cic) { CA.base = t3 + cic + (ms - t3) % cic; CA.t1 = now; } return; }
    if (q === "abre") { CA.base = t3 + cic; CA.t1 = now; CA.rap = CA.rapG = 1; CA.hasta = null; CA.abreT0 = now; }
  }
  /* Qué activó a Alma: "llamada" (solo la conversación de voz) o "comando" (el chat, arrastrarla, el menú abierto). */
  function caraMotivo() { return AL.chat || stoneDrag || st.S === 3 || st.S === 4 ? "comando" : "llamada"; }
  /* Alma es una sola (Juan, 4-dic-2026: «al minimizar hay que darle continuidad a lo que pasa en grande; Alma en sí es un
     objeto»): la roca chica (el botón en todas las páginas, la piedra fuera del inicio) lleva los mismos ojos, sin logo
     aparte. Cuándo se ven lo dice la última vez que Alma estuvo activa (localStorage sa_alma_ojos, de cualquier página):
     abiertos ROCA.cara.queda_s, luego se cierran y se apagan; al volver abren con dos parpadeos. */
  var OB = { guardado: 0, raf: 0, abreT0: 0, ult: -1, txt: {}, txtS: {}, timer: 0, on: false };
  function ojosUltimo() { try { return +localStorage.getItem("sa_alma_ojos") || 0; } catch (x) { return 0; } }
  /* ¿Los ojos ya se fueron (o se están yendo)? Entonces la llamada sola no los trae (rocaCaraDespierta). */
  function ojosIdos() { return !!CT && Date.now() - ojosUltimo() >= CT.queda_s * 1000; }
  function ojosGuarda(ya) {
    var n = Date.now(); if (!ya && n - OB.guardado < 4000) return; OB.guardado = n;
    var antes = ojosUltimo(); try { localStorage.setItem("sa_alma_ojos", String(n)); } catch (x) {}
    if (!(cfg && cfg.cara) && CT && antes && n - antes > (CT.queda_s + CT.se_va_s) * 1000) OB.abreT0 = rocaAhora();   // estaban idos: abren
    ojosPaso();
  }
  function ojosPinta(root, p, C) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll(".san-lp"), function (g) {
      var k = g.getAttribute("data-l"), o = (k === "a1" || k === "a2") && !p.ojos ? "1" : "0";   // sin ojos de robot, las Λ (solo con reducir movimiento antes de llegar)
      if (C[k] !== o) { C[k] = o; g.setAttribute("opacity", o); }
    });
    Array.prototype.forEach.call(root.querySelectorAll(".san-ojo"), function (el) {
      var k = el.getAttribute("data-ojo"), o = p.ojos && p.ojos[k], op = o ? o.o.toFixed(3) : "0";
      if (C["o" + k] !== op) { C["o" + k] = op; el.setAttribute("opacity", op); }
      if (!o || o.o <= 0) return;
      var dd = rocaOjoPath(o, CT.robot.pasos); if (C["d" + k] !== dd) { C["d" + k] = dd; el.setAttribute("d", dd); }
    });
    Array.prototype.forEach.call(root.querySelectorAll(".san-acc"), function (g) { if (C["a" + g.getAttribute("data-acc")] !== 1) { C["a" + g.getAttribute("data-acc")] = 1; g.setAttribute("opacity", "0"); } });
  }
  /* Una sola cara (Juan, 17-dic-2026: «Tenemos que siempre usar el oficial. No podemos tener pantallas como esta con un
     alma distinta»): la roca suelta (SANav.roca: la isla, Health, el detalle de Lo que pienso, la lista, la Sala, la
     cocción, los bancos) lleva la misma cara que el botón: los ojos redondos mientras Alma está activa y lisa cuando se
     fueron; nunca las dos Λ ni el logo ΛLMΛ suelto. SANav.roca la anota aquí y ojosPaso la pinta con todas. */
  var SUELTAS = [];
  function ojosPaso() {
    if (!CT || !CT.robot) return;
    SUELTAS = SUELTAS.filter(function (s) { return s.el.isConnected; });
    var conBt = !(cfg && cfg.cara) && E.bt;
    if (!conBt && !SUELTAS.length) return;
    if (conBt && !OB.on) {
      OB.on = true; E.bt.classList.add("san-cara"); if (E.stone) E.stone.classList.add("san-cara");
      d.addEventListener("pointerdown", function (e) { var t = e.target; if (t && ((E.bt && E.bt.contains(t)) || (E.stone && E.stone.contains(t)) || (t.closest && t.closest(".san-face")))) almaActiva(); }, true);   // tocar a Alma
    }
    var T = CT, t3 = (T.espera_s + T.forma_s + T.saludo_s) * 1000, cic = T.mira.ciclo_s * 1000, q = T.queda_s * 1000, sv = T.se_va_s * 1000;
    var el = Date.now() - ojosUltimo(), now = rocaAhora(), ms = el < q ? t3 + cic : el < q + sv ? t3 + q + (el - q) : t3 + q + sv + 1;
    var abre = OB.abreT0 && now - OB.abreT0 < T.robot.abre_ms ? now - OB.abreT0 : null;
    var p = rocaCaraPose(ms, T, RM, { abre: abre });
    if (conBt) { ojosPinta(E.bt, p, OB.txt); if (E.stone) ojosPinta(E.stone, p, OB.txtS); }
    SUELTAS.forEach(function (s) { ojosPinta(s.el, p, s.txt); });
    var anima = abre != null || (el >= q && el < q + sv);
    if (anima && !OB.raf) OB.raf = requestAnimationFrame(function () { OB.raf = 0; ojosPaso(); });
    clearTimeout(OB.timer); if (el < q) OB.timer = setTimeout(ojosPaso, q - el + 30);   // cuando toque irse
  }
  /* Los ojos de robot: su trazo (rocaOjoPath) solo cuando cambia. */
  function caraOjos(p) {
    if (!CA.ojos || !CA.ojos.length || !E.stone.contains(CA.ojos[0])) CA.ojos = Array.prototype.slice.call(E.stone.querySelectorAll(".san-ojo"));
    CA.ojos.forEach(function (el) {
      var k = el.getAttribute("data-ojo"), o = p.ojos && p.ojos[k], op = o ? o.o.toFixed(3) : "0";
      if (CA.txt["ojo" + k + "o"] !== op) { CA.txt["ojo" + k + "o"] = op; el.setAttribute("opacity", op); }
      if (!o || o.o <= 0) return;
      var dd = rocaOjoPath(o, CT.robot.pasos); if (CA.txt["ojo" + k] !== dd) { CA.txt["ojo" + k] = dd; el.setAttribute("d", dd); }
    });
  }
  /* Dónde está la M en la pantalla (la caja del sobre, ROCA.cara.m.sobre.caja), para que el sobre salga volando de ahí. */
  function caraCajaM(g) {
    var pa = g.querySelector("path"), r = pa && pa.getBoundingClientRect(), B = CT.m.sobre.caja; if (!r || !r.width) return CA.mCaja;
    var kx = r.width / 100, ky = r.height / 115;
    return { l: r.left + (B[0] - 283.5) * kx, t: r.top + B[1] * ky, w: B[2] * kx, h: B[3] * ky };
  }
  function caraAcc(p) {
    if (!CA.acc || !CA.acc.length || !E.stone.contains(CA.acc[0])) CA.acc = Array.prototype.slice.call(E.stone.querySelectorAll(".san-acc"));
    CA.acc.forEach(function (g) {
      var k = g.getAttribute("data-acc"), o = 0, dib = 0, tf = "";
      if (k === "sobre") { if (p.m.salida === "sobre" && !(p.m.vuela > 0)) { o = p.letras.m.o; dib = p.m.lineas; tf = CA.txt.m || ""; } }
      else if (k === p.m.acc) { dib = p.m.dibuja; o = dib > .001 ? 1 : 0; tf = "translate(" + (p.m.mx || 0).toFixed(2) + " 0)"; }
      var key = o.toFixed(2) + "|" + dib.toFixed(3) + "|" + tf;
      if (CA.txt["acc" + k] === key) return; CA.txt["acc" + k] = key;
      g.setAttribute("opacity", o.toFixed(2)); if (tf) g.setAttribute("transform", tf); else g.removeAttribute("transform");
      g.firstChild.style.strokeDashoffset = (1 - dib).toFixed(3);
    });
  }
  /* El sobre vuela a Pendientes (ROCA.cara.m.sobre): sale de donde estaba la M, hace un arco, se achica y el botón lo
     recibe con un latido (san-recibe). Sin el botón a la vista, sube y se va. */
  function caraVuela(p) {
    var v = p.m.salida === "sobre" ? p.m.vuela : 0, F = CA.vuela, SB = CT.m.sobre, sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    if (!(v > 0 && v < 1)) {
      if (F) { CA.vuela = null; if (F.el.parentNode) F.el.parentNode.removeChild(F.el); if (v >= 1 && F.btn) { var b = F.btn; b.classList.remove("san-recibe"); void b.offsetWidth; b.classList.add("san-recibe"); setTimeout(function () { b.classList.remove("san-recibe"); }, 900); } }
      if (!(v > 0)) CA.llego = false; else CA.llego = true;
      return;
    }
    if (!F) {
      if (CA.llego || !CA.mCaja) return;
      var el = d.createElementNS("http://www.w3.org/2000/svg", "svg"), r = CA.mCaja, btn = d.querySelector(SB.a);
      el.setAttribute("viewBox", SB.caja.join(" ")); el.setAttribute("class", "san-vuela"); el.setAttribute("aria-hidden", "true");
      el.innerHTML = '<path d="' + SB.m + " " + SB.d + '" fill="none" stroke="currentColor" stroke-width="' + ROCA.logo.completo.trazo + '" stroke-linejoin="round" stroke-linecap="round"/>';
      el.style.width = r.w + "px"; el.style.height = r.h + "px"; el.style.color = ROCA.logo.color;
      d.body.appendChild(el); F = CA.vuela = { el: el, r: r, btn: btn && btn.getBoundingClientRect().width ? btn : null };
    }
    var e = sm(v), R0 = F.r, c0 = { x: R0.l + R0.w / 2, y: R0.t + R0.h / 2 }, tb = F.btn ? F.btn.getBoundingClientRect() : null;
    var c1 = tb ? { x: tb.left + tb.width / 2, y: tb.top + tb.height / 2 } : { x: c0.x + 40, y: -R0.h }, s1 = tb ? Math.min(1, tb.height * .55 / R0.h) : .4;
    var x = c0.x + (c1.x - c0.x) * e, y = c0.y + (c1.y - c0.y) * e - SB.arco_px * Math.sin(Math.PI * e), sc = 1 + (s1 - 1) * e;
    F.el.style.transform = "translate(" + (x - R0.w / 2).toFixed(1) + "px," + (y - R0.h / 2).toFixed(1) + "px) rotate(" + (-14 * Math.sin(Math.PI * e)).toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";
    F.el.style.opacity = (1 - sm((v - .86) / .14)).toFixed(3);
  }
  /* EL BRILLO INTERNO, el cableado (Juan, 4-dic-2026: «cuando haya una animación como la de enojo, que el glow interno del
     botón roca, el oficial, se ponga rojo. Igual con cualquier otro color… nunca adicionales»). rocaBrillo(el, color, tine,
     fuerza, ms) es la ÚNICA forma de cambiar el color o la fuerza del brillo interno de una roca (la capa san-st-lit):
     color (#RRGGBB o null = su color de reposo) y tine (0…1, cuánto lo toma); fuerza: cuánta luz suma (en unidades de
     --lit, 0 = la de siempre); ms: el fundido desde como está ahora (sin ms, ROCA.material.luz.fundido_ms; 0 = ya; con
     reducir movimiento, ya). En reposo no deja nada en la roca. Nadie pinta otra luz dentro de la piedra (.github/una-roca.js, 8). */
  function rocaBrillo(el, color, tine, fuerza, ms) {
    if (!el) return;
    var L = MAT.luz, B = el._brillo, cero = rocaBrilloMezcla(L, null, 0);
    if (!B) B = el._brillo = { c: cero.map(function (x) { return x.split(",").map(Number); }), f: 0, raf: 0 };
    var a = rocaBrilloMezcla(L, color, tine).map(function (x) { return x.split(",").map(Number); }), fa = Math.max(0, +fuerza || 0);
    var dur = RM ? 0 : ms == null ? L.fundido_ms : Math.max(0, +ms || 0), de = B.c, f0 = B.f, t0 = performance.now(), s = el.style;
    var pinta = function (e) {
      B.c = de.map(function (c, i) { return c.map(function (v, j) { return v + (a[i][j] - v) * e; }); }); B.f = f0 + (fa - f0) * e;
      var txt = B.c.map(function (c) { return c.map(Math.round).join(","); }), reposo = B.f < .001 && txt.join(";") === cero.join(";");
      txt.forEach(function (t, i) { if (reposo) s.removeProperty("--san-luz-" + i); else s.setProperty("--san-luz-" + i, t); });
      if (reposo) s.removeProperty("--brillo-mas"); else s.setProperty("--brillo-mas", B.f.toFixed(3));
    };
    cancelAnimationFrame(B.raf); B.raf = 0;
    if (!dur) { pinta(1); return; }
    (function paso(t) { var e = Math.min(1, (t - t0) / dur); pinta(e * e * (3 - 2 * e)); if (e < 1) B.raf = requestAnimationFrame(paso); })(t0);
  }
  /* EL HALO DE AFUERA, el cableado (Juan, 4-dic-2026: «implementemos los de un solo halo para los avisos»; antes, del
     brillo: «nunca van a ser adicionales: siempre el del botón roca, el oficial»). El halo es uno: el brillo de afuera
     (san-st-glow) y su anillo (san-st-ring), con el degradado del estado de la roca (Alma, Claudio o su esfera).
     rocaHalo(el, quien, colores, tine, fuerza) es la ÚNICA forma de teñirlo o de subirle la luz: quien = la fuente
     ("expresion" o "aviso", ROCA.halo.tine.orden); colores = [#hex…] o las paradas de un halo de los tokens; tine (0…1) =
     cuánto toma su color; fuerza = cuánta luz le sube (en unidades de --halo). Las fuentes se mezclan en ese orden (el aviso
     encima de la expresión) sobre el halo de su estado; tine y fuerza en 0 quitan la fuente y, sin ninguna, el halo vuelve
     a su color de reposo sin dejar nada en la roca. El fundido lo pone quien llama (el aviso, ROCA.avisos.fundido_ms; la
     expresión, su curva). Nadie pinta otra capa en el halo ni en el anillo (.github/una-roca.js, paso 9). */
  function rocaHalo(el, quien, colores, tine, fuerza) {
    if (!el || ROCA.halo.tine.orden.indexOf(quien) < 0) return;
    var H = el._halo || (el._halo = { f: {}, g: "", m: "" }), k = Math.max(0, Math.min(1, +tine || 0)), fz = Math.max(0, +fuerza || 0);
    if ((k > 0 && colores && colores.length) || fz > 0) H.f[quien] = { colores: colores, tine: k, fuerza: fz }; else delete H.f[quien];
    var capas = ROCA.halo.tine.orden.map(function (q) { return H.f[q]; }).filter(Boolean);
    var tinto = capas.some(function (c) { return c.tine > 0 && c.colores && c.colores.length; }), mas = capas.reduce(function (a, c) { return a + c.fuerza; }, 0);
    var g = tinto ? degr(rocaHaloMezcla(rocaHaloBase(el), capas)) : "", m = mas > .0005 ? Math.min(ROCA.halo.tine.mas_max, mas).toFixed(3) : "";
    if (H.g !== g) { H.g = g; if (g) el.style.setProperty("--san-halo", g); else el.style.removeProperty("--san-halo"); }
    if (H.m !== m) { H.m = m; if (m) el.style.setProperty("--halo-mas", m); else el.style.removeProperty("--halo-mas"); }
  }
  /* EL BRILLO POR FASE (Juan, 11-dic-2026; ROCA.halo.fases): la fase del día (SAVidrio.fase, la única que la decide) tiñe el
     halo oficial de cada roca con la fuente «fase» de rocaHalo, la de más abajo (una expresión o un aviso quedan encima).
     El Día no lo tiñe; en cada borde se mezcla con el fundido de la fase. Al abrir, el halo de siempre y, a los espera_ms,
     pasa a su fase en «pasos» escalones durante fundido_ms; después lo revisa cada minuto. Con «reducir movimiento», de una. */
  var HF = { k: 0, t: 0, pasos: 0 };
  function haloFaseColores(ms) {
    var Fz = ROCA.halo.fases, V = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase(ms) : null; if (!V) return null;
    var de = Fz[V.de] || null, a = Fz[V.a] || null, k = V.de === V.a ? 0 : V.k;
    if (!de && !a) return null;
    if (de && a) return { colores: k ? de.map(function (c, i) { return rocaHaloEx([[c, 0]], [a[i], a[i]], k)[0][0]; }) : de, tine: 1 };
    return de ? { colores: de, tine: 1 - k } : { colores: a, tine: k };
  }
  function haloFase() {
    var c = haloFaseColores(), q = HF.pasos > 0 ? HF.k : 1;
    var rocas = root ? root.querySelectorAll(".san-rock") : [];
    for (var i = 0; i < rocas.length; i++) rocaHalo(rocas[i], "fase", c && c.colores, c ? c.tine * q : 0, 0);
  }
  /* EL HALO DE UN MODO (Juan, 12-dic-2026, Modo Alice en el inicio: «vamos a cambiar el halo de alma para que sea un color
     azul marino oscuro»; ROCA.halo.modos): el MISMO halo oficial, teñido con la fuente «modo» de rocaHalo (sobre la fase del
     día, debajo de la expresión y del aviso). nombre: un modo de ROCA.halo.modos («alice») o null para quitarlo; k (0…1):
     cuánto lo tiñe (quien lo cambia lo sube o lo baja cuadro a cuadro: el fundido es suyo). De noche, su versión «_noche». */
  function haloModo(nombre, k) {
    var M = ROCA.halo.modos || {}, V = w.SAVidrio && w.SAVidrio.fase ? w.SAVidrio.fase() : null;
    var col = nombre ? (V && V.de === "noche" && M[nombre + "_noche"]) || M[nombre] || null : null;
    var rocas = root ? root.querySelectorAll(".san-rock") : [];
    for (var i = 0; i < rocas.length; i++) rocaHalo(rocas[i], "modo", col, col ? Math.max(0, Math.min(1, +k || 0)) : 0, 0);
  }
  /* EL HALO TEMPORIZADOR (Juan, 12-dic-2026, banco «Halo de Joule»: eligió «C · Anillo con manecilla»; ROCA.halo.temporizador).
     Mientras el Joule cocina, el MISMO halo oficial dice cuánto falta, sin otra capa: la fuente «temporizador» de rocaHalo lo
     tiñe (calma; en los últimos 10 min se entibia de corrido hasta el coral del último minuto) y su brillo y su anillo se
     recortan en un arco que empieza a las 12 y se acorta en el sentido del reloj (una máscara cónica junto a la suya; el arco
     se desliza con --san-tj-a, nunca salta). C: la manecilla (un punto claro en la punta del arco) y los minutos junto a
     Alma, arriba de ella (solo en una roca de 120 px o más; abajo van «Toca a Alma» y sus botones). Al terminar el arco se cierra y el halo late en coral hasta que se para la
     alarma; sin señal, gris y parpadea lento sin dejar de contar; calentando el agua, sube desde abajo como una marea.
     Con «reducir movimiento», quieto: dice el tiempo con el arco y el color. Puras: rocaTjEstado (qué se ve) y rocaTjColores.
     rocaTemporizador(el, c) pinta una roca con la cocción c (la de AlmaCoccion: fase, fin, minutos, objetivo, agua…); c sin
     activa la quita. La llaman coccionJoule (las rocas de sa-nav) y la pantalla de cocción (js/alma-coccion.js). */
  function rocaTjColores(s) {
    var T = ROCA.halo.temporizador, tr = T.tramos, c0 = tr[0].colores, c5 = tr[1].colores, c1 = tr[2].colores;
    var entre = function (a, b, k) { return a.map(function (x, i) { return rocaHaloEx([[x, 0]], [b[i], b[i]], Math.max(0, Math.min(1, k)))[0][0]; }); };
    if (s >= T.tibio_desde_s) return c0;
    if (s >= tr[1].hasta_s) return entre(c0, c5, (T.tibio_desde_s - s) / (T.tibio_desde_s - tr[1].hasta_s));
    if (s >= tr[2].hasta_s) return entre(c5, c1, (tr[1].hasta_s - s) / (tr[1].hasta_s - tr[2].hasta_s));
    return c1;
  }
  /* Qué se ve con la cocción c a la hora ahora (s): { tipo: "arco" | "marea" | "lleno" | "", p (0…1), s (lo que falta),
     colores, clase ("" | "fin" | "sin"), texto (los minutos) }. Pura (la prueba .github/coccion-elegida.js). */
  function rocaTjEstado(c, ahora) {
    var T = ROCA.halo.temporizador;
    if (!c || !c.activa) return { tipo: "", p: 0, s: 0, colores: null, clase: "", texto: "" };
    /* total_s: un Temporizador con Alma (AlmaTemporizador, abajo) dice su largo exacto, también de menos de un minuto */
    var total = +c.total_s > 0 ? +c.total_s : Math.max(60, (+c.minutos || 0) * 60), s = typeof c.fin === "number" ? Math.max(0, c.fin - ahora) : typeof c.restante === "number" ? Math.max(0, c.restante) : total;
    var f = c.fase;
    if (f === "termino") return { tipo: "lleno", p: 1, s: 0, colores: T.fin, clase: c.alarma === false ? "" : "fin", texto: c.fin_texto || "¡lista!" };
    if (f === "calentando" || f === "agua_lista") {
      var ob = +c.objetivo || 0, ag = typeof c.agua === "number" ? c.agua : 20, p = f === "agua_lista" || !ob ? 1 : Math.max(0, Math.min(1, (ag - 20) / Math.max(1, ob - 20)));
      return { tipo: "marea", p: p, s: s, colores: T.agua.colores, clase: "", texto: f === "agua_lista" ? "agua lista" : Math.round(ag) + " °C" };
    }
    var m = Math.ceil(s / 60), h = Math.floor(m / 60), r = m % 60;
    var txt = s < 60 ? Math.ceil(s) + " s" : h ? h + " h" + (r ? " " + r + " min" : "") : m + " min";
    return { tipo: "arco", p: Math.max(0, Math.min(1, s / total)), s: s, colores: f === "sin_senal" ? T.sin_senal.colores : rocaTjColores(s), clase: f === "sin_senal" ? "sin" : "", texto: txt };
  }
  var TJ = { css: false };
  function rocaTjCss() {
    if (TJ.css) return; TJ.css = true;
    var T = ROCA.halo.temporizador, R = T.rastro, pl = T.pluma_grados / 2;
    try { [["--san-tj-a", "<angle>", "360deg"], ["--san-tj-agua", "<percentage>", "100%"]].forEach(function (p) { CSS.registerProperty({ name: p[0], syntax: p[1], inherits: true, initialValue: p[2] }); }); } catch (e) {}
    var cono = "conic-gradient(rgba(0,0,0," + R + ") 0deg,#000 var(--san-tj-f,0deg),#000 max(var(--san-tj-f,0deg), calc(var(--san-tj-a) - " + pl + "deg)),rgba(0,0,0," + R + ") calc(var(--san-tj-a) + " + pl + "deg))";
    var marea = "linear-gradient(0deg,#000 calc(var(--san-tj-agua) - " + T.agua.pluma * 50 + "%),rgba(0,0,0," + R + ") calc(var(--san-tj-agua) + " + T.agua.pluma * 50 + "%))";
    var cap = function (sel, base, extra) { return sel + "{-webkit-mask:" + base + "," + extra + ";-webkit-mask-composite:source-in;mask:" + base + "," + extra + ";mask-composite:intersect}"; };
    var st = d.createElement("style"); st.id = "san-tj-css";
    st.textContent = ".san-rock.san-tj{--san-tj-a:360deg;transition:--san-tj-a " + T.deslizar_ms + "ms cubic-bezier(.22,.61,.36,1),--san-tj-agua " + T.deslizar_ms + "ms ease}" +
      cap(".san-rock.san-tj-arco .san-st-glow", GLOW_MASK, cono) + cap(".san-rock.san-tj-arco .san-st-ring", RING_MASK, cono) +
      cap(".san-rock.san-tj-marea .san-st-glow", GLOW_MASK, marea) + cap(".san-rock.san-tj-marea .san-st-ring", RING_MASK, marea) +
      ".san-rock.san-tj-fin .san-st-glow{animation:san-tj-late " + T.latido_s + "s ease-in-out infinite}" +
      ".san-rock.san-tj-sin .san-st-glow,.san-rock.san-tj-sin .san-st-ring{animation:san-tj-sin " + T.sin_senal.periodo_s + "s ease-in-out infinite}" +
      "@keyframes san-tj-late{0%,100%{opacity:calc(var(--halo) + var(--halo-mas,0) * max(0, 1 - var(--halo)))}50%{opacity:1}}" +
      "@keyframes san-tj-sin{0%,100%{opacity:" + T.sin_senal.piso + "}50%{opacity:1}}" +
      ".san-tj-mano{position:absolute;left:50%;top:50%;z-index:2;width:calc(var(--d) * " + T.mano.tam + ");height:calc(var(--d) * " + T.mano.tam + ");min-width:7px;min-height:7px;border-radius:50%;pointer-events:none;" +
      "background:var(--san-tj-mc,#FFF6EC);box-shadow:0 0 0 2px rgba(255,255,255,.55),0 1px 4px rgba(60,40,40,.3);transform:translate(-50%,-50%) rotate(var(--san-tj-a)) translateY(calc(var(--d) * -.52)) rotate(calc(var(--san-tj-a) * -1))}" +
      ".san-tj-min{position:absolute;left:50%;top:calc(var(--d) * -.15);transform:translate(-50%,-100%);font:600 14px/1 Montserrat,system-ui,sans-serif;letter-spacing:.04em;color:rgba(255,255,255,.95);" +
      "text-shadow:0 1px 6px rgba(40,30,40,.45);white-space:nowrap;pointer-events:none;font-variant-numeric:tabular-nums}" +
      ".san-rock:not(.san-tj-arco) .san-tj-mano{display:none}" +
      "@media (prefers-reduced-motion:reduce){.san-rock.san-tj{transition:none}.san-rock.san-tj .san-st-glow,.san-rock.san-tj .san-st-ring{animation:none!important}}";
    (d.head || d.documentElement).appendChild(st);
  }
  function rocaTemporizador(el, c, ahora) {
    if (!el) return null;
    var T = ROCA.halo.temporizador, x = rocaTjEstado(c, (ahora || Date.now()) / 1000), cl = el.classList;
    var mano = el.querySelector(":scope > .san-tj-mano"), min = el.querySelector(":scope > .san-tj-min");
    if (!x.tipo) {
      if (cl.contains("san-tj")) { ["san-tj", "san-tj-arco", "san-tj-marea", "san-tj-fin", "san-tj-sin"].forEach(function (k) { cl.remove(k); }); rocaHalo(el, "temporizador", null, 0, 0); }
      if (mano) mano.remove(); if (min) min.remove();
      return x;
    }
    rocaTjCss();
    cl.add("san-tj"); cl.toggle("san-tj-arco", x.tipo === "arco"); cl.toggle("san-tj-marea", x.tipo === "marea"); cl.toggle("san-tj-fin", x.clase === "fin"); cl.toggle("san-tj-sin", x.clase === "sin");
    var a = Math.max(.5, 360 * x.p), s = el.style;
    s.setProperty("--san-tj-a", a.toFixed(2) + "deg"); s.setProperty("--san-tj-f", Math.min(T.pluma_grados, a * .5).toFixed(2) + "deg");
    s.setProperty("--san-tj-agua", (x.tipo === "marea" ? x.p * 100 : 100).toFixed(1) + "%");
    rocaHalo(el, "temporizador", x.colores, T.tine, T.fuerza + (x.clase === "fin" ? T.latido_luz : 0));
    if (!mano) { mano = d.createElement("i"); mano.className = "san-tj-mano"; mano.setAttribute("aria-hidden", "true"); el.appendChild(mano); }
    var k = Math.max(0, Math.min(1, (Math.sin((a - 90) * Math.PI / 180) + 1) / 2)), cs = x.colores, n = cs.length - 1, fi = k * n, ii = Math.min(n - 1, Math.floor(fi));
    s.setProperty("--san-tj-mc", rocaHaloEx([[rocaHaloEx([[cs[ii], 0]], [cs[ii + 1], cs[ii + 1]], fi - ii)[0][0], 0]], ["#FFFFFF", "#FFFFFF"], T.mano.aclara)[0][0]);
    var grande = (parseFloat(s.getPropertyValue("--d")) || el.offsetWidth || 0) >= 120;
    if (grande && !min) { min = d.createElement("span"); min.className = "san-tj-min"; min.setAttribute("aria-hidden", "true"); el.appendChild(min); }
    if (min && !grande) { min.remove(); min = null; }
    if (min && min.textContent !== x.texto) min.textContent = x.texto;
    return x;
  }
  function haloFaseArranca() {
    if (HF.t) return;
    var Fz = ROCA.halo.fases;
    HF.t = setTimeout(function () {
      if (RM) { HF.k = 1; haloFase(); }
      else { HF.pasos = Fz.pasos; HF.k = 0; (function sube() { HF.k = Math.min(1, HF.k + 1 / Fz.pasos); haloFase(); if (HF.k < 1) setTimeout(sube, Fz.fundido_ms / Fz.pasos); else HF.pasos = 0; })(); }
      setInterval(haloFase, 60000);
      d.addEventListener("sa-vidrio", haloFase);
    }, Fz.espera_ms);
  }
  /* EL ASTRO (Juan, 11-dic-2026, banco «Menú único y cielo por hora»; ROCA.astro): en el inicio (cfg.astro) un astro gira
     alrededor de Alma como la manecilla de un reloj de 12 horas (arriba son las 12): de día un solecito, de noche la luna con
     su fase real. Va dentro de la roca grande (se mueve, crece y respira con ella: un solo objeto) pero fuera de su cuerpo, en
     su órbita; no es otro brillo de Alma. Los grados se acumulan (nunca da la vuelta de golpe) y se revisa cada minuto. */
  var AS = { el: null, a: null, luna: "" };
  function astroLuna(ms) {   // la fase real: edad (0 nueva … .5 llena) y cuánto se ve iluminada (0 … 1)
    var A = ROCA.astro, e = (((ms - Date.parse(A.luna_nueva_utc)) / 864e5 / A.sinodico_d) % 1 + 1) % 1;
    return { edad: e, k: (1 - Math.cos(2 * Math.PI * e)) / 2 };
  }
  /* El sol es una chispa casi punto con su resplandor grande (Juan, 12-dic-2026: «la figura de adentro casi que solo un
     puntito, que solo si se le hace zoom deberíamos poder ver que es un sparkle. Y el halo… más grande o más intenso»).
     Medidas en radios de la chispa (la punta = 1): la estrella blanca sobre un resplandor dorado, para que con zoom se lea. */
  function astroSvg() {
    var A = ROCA.astro, H = A.halo, S = A.sol_halo / A.sol, L = A.sol_luz, ns = 'xmlns="http://www.w3.org/2000/svg"';
    var pts = []; for (var i = 0; i < 8; i++) { var an = i * Math.PI / 4, r = i % 2 ? .2 : 1; pts.push((r * Math.sin(an)).toFixed(3) + "," + (-r * Math.cos(an)).toFixed(3)); }
    var luz = function (o, c, k) { return '<stop offset="' + o + '" stop-color="' + c + '" stop-opacity="' + (L * k).toFixed(3) + '"/>'; };
    return '<svg class="san-astro-sol" ' + ns + ' viewBox="-' + S + ' -' + S + ' ' + 2 * S + ' ' + 2 * S + '"><defs><radialGradient id="san-as-g">' +
      luz(0, "#FFE2A2", 1) + luz(.1, "#FFDA94", .86) + luz(.28, "#FFD58E", .5) + luz(.6, "#FFD89E", .16) + luz(1, "#FFDCA0", 0) + '</radialGradient></defs>' +
      '<circle r="' + S + '" fill="url(#san-as-g)"/><polygon points="' + pts.join(" ") + '" fill="#FFFFFF"/><circle r=".24" fill="#FFFFFF"/></svg>' +
      '<svg class="san-astro-luna" ' + ns + ' viewBox="-' + H + ' -' + H + ' ' + 2 * H + ' ' + 2 * H + '"><defs><radialGradient id="san-al-g"><stop offset=".2" stop-color="#CED8F5" stop-opacity=".4"/><stop offset="1" stop-color="#CED8F5" stop-opacity="0"/></radialGradient></defs>' +
      '<circle r="' + H + '" fill="url(#san-al-g)"/><g transform="rotate(' + (A.inclina * 180 / Math.PI).toFixed(1) + ')"><circle r="1" fill="#96A4C8" fill-opacity="' + A.ceniza + '"/><path fill="#FBF8F0"/></g></svg>';
  }
  function astroPon() {
    if (!cfg || !cfg.astro || !E.stone) return;
    var A = ROCA.astro, ms = Date.now();
    if (!AS.el) { AS.el = d.createElement("span"); AS.el.className = "san-astro quieto"; AS.el.setAttribute("aria-hidden", "true"); AS.el.innerHTML = '<span class="san-astro-b">' + astroSvg() + "</span>"; E.stone.appendChild(AS.el); }
    var f = new Date(ms), min = f.getHours() * 60 + f.getMinutes() + f.getSeconds() / 60, obj = (min % 720) / 720 * 360;
    AS.a = AS.a == null ? obj : AS.a + ((((obj - AS.a) % 360) + 540) % 360 - 180);
    AS.el.style.setProperty("--astro-a", AS.a.toFixed(2) + "deg");
    var X = A.cambio_min / 2, sm = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    var sw = sm((min - A.dia_desde + X) / (2 * X)) * (1 - sm((min - A.dia_hasta + X) / (2 * X))), b = AS.el.firstChild;
    b.querySelector(".san-astro-sol").style.opacity = sw.toFixed(3); b.querySelector(".san-astro-luna").style.opacity = (1 - sw).toFixed(3);
    var lu = astroLuna(ms), clave = Math.round(lu.edad * 200);
    if (AS.luna !== clave) {   // la parte iluminada: el borde de un lado y el terminador (una elipse de ancho 1 − 2k)
      AS.luna = clave; var lado = lu.edad < .5 ? 1 : -1, t = 1 - 2 * lu.k, p = [], i, y, q;
      for (i = 0; i <= 24; i++) { y = -1 + i / 12; q = Math.sqrt(Math.max(0, 1 - y * y)); p.push((lado * q).toFixed(3) + "," + y.toFixed(3)); }
      for (i = 24; i >= 0; i--) { y = -1 + i / 12; q = Math.sqrt(Math.max(0, 1 - y * y)); p.push((lado * t * q).toFixed(3) + "," + y.toFixed(3)); }
      b.querySelector(".san-astro-luna path").setAttribute("d", "M" + p.join("L") + "Z");
    }
    if (/quieto/.test(AS.el.className) && !RM) setTimeout(function () { if (AS.el) AS.el.classList.remove("quieto"); }, 50);   // el primero, en su lugar; luego, con el resorte
  }
  /* El halo de reposo de una roca: el de su esfera (inicio), el naranja de Claudio mientras habla Claudio o el de Alma. */
  function rocaHaloBase(el) {
    var H = ROCA.halo, e = el.getAttribute && el.getAttribute("data-esfera");
    return e && H.esferas[e] ? H.esferas[e] : viajeConClaudio() ? H.estados.claudio : H.estados.alma;
  }
  /* El color y las marcas de la expresión: siguen aunque la cara ya se haya ido. El color de afuera tiñe el halo oficial
     (rocaHalo) y el de adentro, el brillo interno oficial (rocaBrillo), sin capas de luz aparte. */
  function caraEx(p) {
    var x = p.ex, X = x && !x.solo && CT.expresiones[x.nombre], X0 = x && CT.expresiones[x.nombre], k = X ? x.k : 0, s = E.stone.style, kk = Math.round(k * 100) / 100, n = X ? x.nombre : "";
    if (CA.exK !== kk || CA.exN !== n) {
      CA.exK = kk; CA.exN = n;
      if (kk > 0) { rocaHalo(E.stone, "expresion", X.color, k, 0); rocaBrillo(E.stone, X.luz, k, k * X.luz_k * MAT.luz.expresion, 0); }
      else { rocaHalo(E.stone, "expresion", null, 0, 0); rocaBrillo(E.stone, null, 0, 0); }   // vuelven a su color de reposo con un fundido
    }
    var items = X0 && (X || x.marcas) ? rocaMarcas(X0.marcas, x.t, x.k, CT, RM) : [], sv = CA.exSvg, vivos = {};   // solo con marcas (la apertura dormida): sus Zzz, sin color
    if (!items.length && !(sv && sv.firstChild)) return;
    if (!sv || !E.stone.contains(sv)) { sv = CA.exSvg = d.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("class", "san-ex"); sv.setAttribute("viewBox", "-80 -80 160 160"); sv.setAttribute("aria-hidden", "true"); E.stone.appendChild(sv); CA.exEls = {}; }
    items.forEach(function (it) {
      var el = CA.exEls[it.key];
      if (!el) { el = CA.exEls[it.key] = d.createElementNS("http://www.w3.org/2000/svg", "path"); el.setAttribute("d", it.d); el.setAttribute("fill", it.f); el.setAttribute("stroke", it.s); el.setAttribute("stroke-width", it.w); el.setAttribute("stroke-linecap", "round"); el.setAttribute("stroke-linejoin", "round"); sv.appendChild(el); }
      vivos[it.key] = 1;
      el.setAttribute("transform", "translate(" + it.x.toFixed(2) + " " + it.y.toFixed(2) + ") rotate(" + it.rot.toFixed(1) + ") scale(" + it.sc.toFixed(3) + ")");
      el.setAttribute("opacity", it.o.toFixed(3));
    });
    Object.keys(CA.exEls).forEach(function (q) { if (!vivos[q]) { var el = CA.exEls[q]; if (el.parentNode) el.parentNode.removeChild(el); delete CA.exEls[q]; } });
  }
  function caraTf() {
    var p = CA.pose; if (!p || !(AL.esc && !AL.on)) return "";
    var r = p.roca, sc = Math.abs(r.sx - 1) > 1e-4 || Math.abs(r.sy - 1) > 1e-4; if (!r.dy && !r.rot && !sc) return "";
    var k = Math.max(0, aS.x) / 190;
    return " translate(0px," + (r.dy * k).toFixed(2) + "px) rotate(" + r.rot.toFixed(2) + "deg)" + (sc ? " scale(" + r.sx.toFixed(4) + "," + r.sy.toFixed(4) + ")" : "");
  }
  /* La pista del invitado (T5): su objeto chiquito junto a la roca mientras viaja (aria-hidden, sin sonido); al llegar, se va. */
  function invPista() {
    var an = V.anim, k = an && an.inv, el = V.pista, P = IV.pista;
    if (!k || AL.chat || !AL.vis) { if (el && el.classList.contains("on")) el.classList.remove("on"); return; }
    if (!el || !el.parentNode) { el = V.pista = d.createElement("div"); el.className = "san-inv"; el.setAttribute("aria-hidden", "true"); E.ov.appendChild(el); }
    if (el._k !== k) { el._k = k; el.innerHTML = '<svg viewBox="0 0 34 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + IV[k].objeto + '"/></svg>'; }
    var c = stonePt(), r = Math.max(0, aS.x) / 2 * (1 + 2 * ROCA.halo.anillo.afuera) + P.hueco_px + P.px / 2, Ar = areaSegura(), h = P.px / 2 + 4;
    var x = clamp(c.x + r * .72, Ar.l + h, Ar.r - h), y = clamp(c.y - r * .72, Ar.t + h, Ar.b - h);
    el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    if (!el.classList.contains("on")) el.classList.add("on");
  }
  function viajeTf() { return V.rot || V.sx !== 1 || V.sy !== 1 || V.ox || V.oy ? (V.ox || V.oy ? " translate(" + V.ox.toFixed(2) + "px," + V.oy.toFixed(2) + "px)" : "") + " rotate(" + V.rot.toFixed(2) + "deg) scale(" + V.sx.toFixed(4) + "," + V.sy.toFixed(4) + ")" : ""; }
  /* El cometa del Carril: el brillo de Alma deja una cola corta detrás (≤ ROCA.viajes.cola.px, ROCA.viajes.cola.ms), nunca una
     línea. Con mezcla normal (no «lighter»): sobre el fondo claro de la app una mezcla que aclara casi no se ve.
     En el mismo lienzo, la onda del Sereno (ROCA.viajes.sereno.onda): anillos que se abren y se apagan, muy suaves. */
  function viajeCola(now) {
    var C = VJ.cola, va = now < V.colaHasta && !RM;
    if (!va && !V.cola.length && !V.onda) return;
    if (!V.cv) { V.cv = d.createElement("canvas"); V.cv.className = "san-cola"; V.cv.setAttribute("aria-hidden", "true"); E.ov.insertBefore(V.cv, E.stone); }
    var cv = V.cv, k = Math.min(2, w.devicePixelRatio || 1), W = VW(), H = VH(), x = cv.getContext("2d");
    if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) { cv.width = Math.round(W * k); cv.height = Math.round(H * k); cv.style.width = W + "px"; cv.style.height = H + "px"; }
    if (!x) { V.cola = []; V.onda = null; return; }
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    if (V.onda) {
      var OD = VJ.sereno.onda, acabo = true;
      for (var a = 0; a < OD.anillos; a++) {
        var pr = (now - V.onda.t0 - a * OD.separa_ms) / OD.ms; if (pr < 1) acabo = false; if (pr <= 0 || pr >= 1) continue;
        x.strokeStyle = "rgba(" + COLA_RGB[1] + "," + (OD.alfa * (1 - pr)).toFixed(3) + ")"; x.lineWidth = OD.grosor;
        x.beginPath(); x.arc(V.onda.x, V.onda.y, V.onda.r * (OD.desde + (OD.hasta - OD.desde) * (1 - Math.pow(1 - pr, 3))), 0, 7); x.stroke();
      }
      if (acabo && now - V.onda.t0 >= VJ.sereno.respira_ms) V.onda = null;
    }
    var c = stonePt();
    if (va) { var u0 = V.cola[0]; if (!u0 || Math.hypot(c.x - u0[0], c.y - u0[1]) > 1.5) V.cola.unshift([c.x, c.y, now]); }
    V.cola = V.cola.filter(function (p) { return now - p[2] < C.ms; });
    var largo = 0; for (var i = 1; i < V.cola.length; i++) { largo += Math.hypot(V.cola[i][0] - V.cola[i - 1][0], V.cola[i][1] - V.cola[i - 1][1]); if (largo > C.px) { V.cola.length = i; break; } }
    var R0 = Math.max(6, aS.x / 2), nc = V.cola.length;
    V.cola.forEach(function (p, j) {
      var f = 1 - (now - p[2]) / C.ms, r = R0 * (.95 - j / (nc + 2) * .55), g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      g.addColorStop(0, "rgba(" + COLA_RGB[0] + "," + (C.alfa * f).toFixed(3) + ")"); g.addColorStop(.5, "rgba(" + COLA_RGB[1] + "," + (C.alfa * .6 * f).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + COLA_RGB[1] + ",0)");
      x.fillStyle = g; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill();
    });
  }
  /* ── LOS GESTOS DE LA ROCA, el cableado (Hub #1209 T3; las funciones puras van junto a la ruta: rocaGesto,
     rocaGestoCurva, rocaReacSale, rocaReacLugar, rocaReacToca). Lo que dicen Alma y la persona llega por h.message: primero
     el subtítulo y el chat, después gestoOye agenda la lectura del gesto (setTimeout 0): nunca retrasa la voz ni el texto.
     Un gesto a la vez: el nuevo entra solo si el viejo ya pasó la mitad (ROCA.gestos.cambia_desde) y lo que quedaba del
     viejo se apaga suave (mezcla_ms). El gesto se suma al transform de la piedra después del viaje (gestoTf, como viajeTf):
     no interrumpe el flote ni el viaje. Su luz sube --lit y --halo (gestoLuz); flote: escucha flota más lento, seria casi
     no flota. Dentro del chat, con reducir movimiento, arrastrándola o en el choque con el borde: solo la luz.
     La reacción: una tarjetita (.san-reac, aria-hidden) con una palabra y el color de su esfera, aparte de la roca
     (rocaReacLugar: a ROCA.gestos.reaccion.hueco_px o más de la roca y del subtítulo), que la sigue con retraso y se va
     sola. Solo con energía ≥ 2 o en «no pudo» (rocaReacSale); nunca con reducir movimiento, en el chat ni con un GIF a la
     vista (gestoGif: la ventana del GIF o la broma). Sin sonido. ── */
  var GS = ROCA.gestos, GE = { k: null, t0: 0, ms: 0, o: null, de: null, dt0: 0, val: null, mov: false, reac: null, el: null };
  function gestoOye(x, quien) { setTimeout(function () { try { gestoPon(rocaGesto(x, quien)); } catch (e) {} }, 0); }
  function gestoPon(k) {
    if (!k || !GS[k] || !AL.on || !E.stone) return false;
    var now = rocaAhora();
    if (GE.k && (now - GE.t0) / GE.ms < GS.cambia_desde) return false;   // un gesto a la vez: el nuevo entra solo si el viejo ya pasó la mitad
    GE.de = GE.k && GE.val ? GE.val : null; GE.dt0 = now;                 // lo que quedaba del viejo se apaga suave: sin saltos
    var o = {}; for (var q in GS[k]) o[q] = GS[k][q]; o.k = clamp(aS.x / RT.boton, 1, 2);   // más grande la roca, gesto un poco más grande
    GE.k = k; GE.t0 = now; GE.ms = GS[k].ms; GE.o = o;
    CA.gesto = { k: k, t0: now };   // los ojos van con lo que se dice (ROCA.cara.llamada.gestos)
    if (!AL.chat && rocaReacSale(k, V.energia, RM, gestoGif(), GS)) gestoReac(k);
    almaLoopOn(); return true;
  }
  function gestoFin() { GE.k = null; GE.val = GE.de = null; GE.reac = null; if (GE.el) GE.el.classList.remove("on"); }
  function gestoPaso(now) {
    if (!AL.on) { if (GE.k || GE.val || GE.reac) gestoFin(); return; }
    GE.mov = !RM && !AL.chat && !stoneDrag && !(V.anim && V.anim.choque);   // si no, solo la luz
    var g = null;
    if (GE.k) { var u = (now - GE.t0) / GE.ms; if (u >= 1) GE.k = null; else g = rocaGestoCurva(GE.k, u, GE.o); }
    if (GE.de) {
      var f = 1 - clamp((now - GE.dt0) / GS.mezcla_ms, 0, 1), de = GE.de; f = f * f * (3 - 2 * f);
      if (f <= 0) GE.de = null;
      else { g = g || rocaGestoCurva(null, 0); g = { dx: g.dx + de.dx * f, dy: g.dy + de.dy * f, rot: g.rot + de.rot * f, sx: g.sx + (de.sx - 1) * f, sy: g.sy + (de.sy - 1) * f, luz: g.luz + de.luz * f, flote: g.flote + (de.flote - 1) * f }; }
    }
    GE.val = g;
    gestoReacPaso(now);
  }
  function gestoTf() { var g = GE.val; return g && GE.mov ? " translate(" + g.dx.toFixed(2) + "px," + g.dy.toFixed(2) + "px) rotate(" + g.rot.toFixed(2) + "deg) scale(" + g.sx.toFixed(4) + "," + g.sy.toFixed(4) + ")" : ""; }
  function gestoLuz() { return GE.val ? GE.val.luz : 0; }
  function gestoFlote() { return GE.val && GE.mov ? GE.val.flote : 1; }
  /* ¿Hay un GIF a la vista? La ventana del GIF (js/alma-bento.js, .gv) o la broma sobre un cuadro (js/alma-gif.js, .gifb). */
  function gestoGif() {
    try { var g = d.querySelectorAll(".gv.on,.gifb.on"); for (var i = 0; i < g.length; i++) { var b = g[i].getBoundingClientRect(); if (b.width > 4 && b.height > 4 && b.bottom > 0 && b.right > 0 && b.top < VH() && b.left < VW()) return true; } } catch (x) {}
    return false;
  }
  /* Lo que la reacción nunca tapa: los subtítulos (y el karaoke) con los botones de la llamada. */
  function gestoEvitar() {
    var ev = [];
    if (!AL.chat && E.ov) [E.ov.querySelector(".san-ov-ui"), E.cap].forEach(function (x) {
      if (!x) return; var b = x.getBoundingClientRect(); if (b.width > 2 && b.height > 2 && +getComputedStyle(x).opacity > .05) ev.push({ l: b.left, t: b.top, r: b.right, b: b.bottom });
    });
    return ev;
  }
  function gestoReac(k) {
    var g = GS[k], R = GS.reaccion, el = GE.el, c = ROCA.halo.esferas[g.color] || ROCA.halo.estados.alma;
    if (!el || !el.parentNode) { el = GE.el = d.createElement("div"); el.className = "san-reac"; el.setAttribute("aria-hidden", "true"); E.ov.appendChild(el); }
    el.textContent = g.palabra; el.style.background = "linear-gradient(135deg," + c[0][0] + "," + c[1][0] + ")";
    GE.reac = { t0: rocaAhora(), ms: R.ms, p: null, w: el.offsetWidth || 64, h: el.offsetHeight || R.alto, ev: null, evT: 0 };
  }
  function gestoReacPaso(now) {
    var re = GE.reac, el = GE.el; if (!re || !el) return;
    var R = GS.reaccion, c = stonePt(), r = Math.max(0, aS.x) / 2 * (1 + 2 * ROCA.halo.anillo.afuera), A = areaSegura();
    if (GE.val && GE.mov) { c = { x: c.x + GE.val.dx, y: c.y + GE.val.dy }; r *= Math.max(1, GE.val.sx, GE.val.sy); }   // con el gesto puesto (brinco, aplaste)
    if (!re.ev || now - re.evT > 250) { re.ev = gestoEvitar(); re.evT = now; }
    var obj = now - re.t0 >= re.ms || AL.chat || !AL.vis || RM || gestoGif() ? null : rocaReacLugar(c, r, re.w, re.h, A, re.ev, R.hueco_px);
    if (!obj) { el.classList.remove("on"); GE.reac = null; return; }   // se va sola (o no cabe): un fundido
    re.p = re.p ? { x: re.p.x + (obj.x - re.p.x) * R.sigue, y: re.p.y + (obj.y - re.p.y) * R.sigue } : obj;   // la sigue con un poco de retraso
    if (rocaReacToca(re.p, re.w, re.h, c, r, re.ev, R.hueco_px)) re.p = obj;   // si la roca la alcanza, a su lugar: nunca la tapa
    el.style.transform = "translate(" + (re.p.x - re.w / 2).toFixed(1) + "px," + (re.p.y - re.h / 2).toFixed(1) + "px)";
    if (!el.classList.contains("on")) el.classList.add("on");
  }
  /* UN SOLO CANAL DE VOZ (Juan, 4-dic-2026, Hub #1308: «las notificaciones que entren o que se hablen deben afectar los
     movimientos de Alma… y no solo cuando estemos en llamada»). Fuera de una llamada, la app de iPhone dice los avisos con la
     voz de Alma (alma-app ModoCalle) y manda su nivel aquí, en las mismas unidades que el de la llamada (VozNativa: rms × 6;
     la llamada lo divide entre 2,6). La roca se mueve igual que cuando Alma habla en la llamada: la misma gelatina (jStep);
     sin roca grande a la vista, el botón crece y se bambolea como minimizada. Lo de la llamada siempre gana (AL.ses). */
  /* Un nivel sintético (o.sintetica: la prueba, js/sa-prueba.js, mientras dice algo sin nivel de verdad) cede siempre: si la
     app manda el nivel real (AlmaVozFuera(v), sin nada más), ese gana y el sintético se ignora mientras siga llegando. */
  var VF = { v: 0, t: 0, on: false, real: 0 };
  var VF_VIVO = 300, VF_ASIENTA = 1500;   // ms: el nivel vale este rato; después la gelatina se asienta y suelta el botón
  function vozFuera(v, o) {
    var sint = !!(o && o.sintetica);
    if (sint && Date.now() - VF.real < VF_VIVO) return;
    if (!sint) VF.real = Date.now();
    VF.v = clamp((+v || 0) / 2.6, 0, 1); if (!isFinite(VF.v)) VF.v = 0;
    VF.t = Date.now(); VF.on = true; almaLoopOn();
  }
  function vozFueraSigue() { return VF.on && Date.now() - VF.t < VF_ASIENTA; }
  function vozFueraSuelta() { if (!VF.on) return; VF.on = false; VF.v = 0; if (!AL.min && !pulling && !(pullS && pullS.x) && E.body) E.body.style.scale = ""; }
  /* respiración de la piedra: el mismo ciclo del menú más el volumen real de la voz de Alma (en llamada o, fuera, un aviso) */
  /* LO QUE SE MUEVE CON LA ROCA (Juan, 12-dic-2026, Modo Alice en el inicio): quien necesita algo cuadro a cuadro junto a
     ella (el fundido del halo de un modo) no abre otro requestAnimationFrame: pide un paso en este bucle, el único de la
     roca, con SANav.cuadro(f). f(t) corre en cada cuadro hasta que devuelve false (o falla). */
  var CU = [];
  function cuadroPasos(t) { if (CU.length) CU = CU.filter(function (f) { try { return f(t) !== false; } catch (x) { return false; } }); }
  function almaLoop(t) {
    haceUpd();
    cuadroPasos(t);
    if (!AL.vis && !AL.min && !vozFueraSigue() && !CU.length) { AL.loop = false; vozFueraSuelta(); return; }
    var lv = 0; if (AL.ses && AL.ses.level) { try { lv = clamp((AL.ses.level() || 0) * GJ.nivel, 0, 1); } catch (x) {} }
    else if (VF.on && Date.now() - VF.t < VF_VIVO) lv = clamp(VF.v * GJ.nivel, 0, 1);
    if (!isFinite(lv)) lv = 0;   /* un nivel inválido contagiaba a la gelatina (NaN) y la roca se quedaba quieta para siempre */
    /* Un error en un cuadro no puede cortar la cadena de cuadros: antes AL.loop quedaba en true sin nadie que lo reanudara y la roca se congelaba a media conversación. */
    try {
      jStep(t, lv);
      if (![J.env, J.slow, J.v, J.vv, J.w, J.wv, J.p].every(isFinite)) { jReset(); J.p = 0; }
      AL.breath = J.env;
      AL.bth = .55 * J.p + J.env * .7;
      rocaRitmoAhora(); var rt = rocaAhora();   // el reloj de la roca (el Ritmo de Alma): viaje, gestos, siesta, escena y cara
      viajePaso(rt);
      siestaPaso(rt);
      escenaPaso(rt);
      if (AL.vis) stoneRender();
      if (AL.min && E.mcap && E.mcap.classList.contains("on")) mcapLugar();
      if (AL.min) { E.core.style.setProperty("--voice", AL.breath.toFixed(3)); if (!pulling && !pullS.x) { var bs = 1 + .015 * J.p + J.v * .75; E.body.style.scale = (bs + J.w * .8).toFixed(4) + " " + (bs - J.w * .7).toFixed(4); } }
      else if (!AL.vis && VF.on && E.body && !pulling && !(pullS && pullS.x)) { var bf = 1 + J.v * .75; E.body.style.scale = (bf + J.w * .8).toFixed(4) + " " + (bf - J.w * .7).toFixed(4); }   // un aviso dicho fuera de la llamada (vozFuera)
    } catch (x) { jReset(); }
    requestAnimationFrame(almaLoop);
  }
  function almaLoopOn() { if (!AL.loop) { AL.loop = true; AL.bth = 0; jReset(); requestAnimationFrame(almaLoop); } }
  /* ── LOS AVISOS DEL HALO, el cableado (Hub #1209 T4; las funciones puras van junto a los gestos: rocaAvisoGana y
     rocaAvisoCurva). Quien quiera avisar pide o quita un aviso con SANav.rocaAviso(nivel, on, motivo) o con el evento
     «sa-roca-aviso» en window (detail { nivel, on, motivo }: no hace falta saber si SANav ya cargó). Cada motivo es uno:
     varias fuentes conviven y una no apaga el aviso de otra. Qué dato enciende cada aviso NO se decide aquí (la jornada de
     Alma, #1036, u otra parte llama a esta puerta). Se muestra uno solo (rocaAvisoGana: urgente > importante > claudio >
     suave); al cambiar, el viejo se va y el nuevo entra con un fundido (ROCA.avisos.fundido_ms), sin saltos.
     avisoBucle lo calcula cuadro a cuadro (avisoPaso, rocaAvisoCurva) y lo pinta en el botón del Hub (avisoPinta; minimizado
     con la voz, más tenue por CSS); la piedra del centro (la roca quieta del inicio de la app y la de la conversación, más
     tenue) lo pinta stoneRender. Un solo halo (Juan, 4-dic-2026): no suma capas; tiñe el halo oficial y su anillo con el
     color del aviso y le sube la luz con rocaHalo, más luz de adentro (--av-luz); no toca --halo ni --lit de la voz ni de
     los gestos, ni lo que hace el toque. Con reducir movimiento, fijo y
     sin bucle. Accesible: el texto del aviso («Alma tiene algo urgente») en .san-sr (role status), y aria-describedby en el
     botón y en la piedra. Sin sonido, sin vibración y sin red. ── */
  var AVT = ROCA.avisos, AV = { lista: [], gana: null, mostrado: null, f: 0, t0: 0, ult: 0, pintT: 0, val: null, loop: false };
  function avisoPon(nivel, on, motivo, desde) {
    var quita = on === false;
    if (!quita && AVT.orden.indexOf(nivel) < 0) return false;
    var m = String(motivo == null || motivo === "" ? nivel : motivo).slice(0, 80), viejo = AV.lista.filter(function (x) { return x.motivo === m; })[0];
    AV.lista = AV.lista.filter(function (x) { return x.motivo !== m; });   // por motivo: cada fuente quita solo el suyo
    /* desde: cuándo empezó (ms); si no lo dice, desde que se vio aquí (el mismo aviso que se repite no vuelve a empezar). Con
       él, un urgente sin atender ROCA.ritmo.super.min_sin_atender minutos es Súper urgente (rocaRitmo). */
    if (!quita) { AV.lista.push({ nivel: nivel, motivo: m, desde: +desde > 0 ? +desde : viejo && viejo.nivel === nivel && viejo.desde ? viejo.desde : Date.now() }); if (AV.lista.length > 24) AV.lista.shift(); }
    avisoAplica(); return AV.gana;
  }
  function avisoAplica() {
    AV.gana = rocaAvisoGana(AV.lista, AVT.orden); avisoAria();
    if (!root) return;
    if (RM) { AV.mostrado = AV.gana; AV.f = AV.gana ? 1 : 0; AV.val = AV.gana ? rocaAvisoCurva(AV.gana, 0, true, AVT) : null; avisoPinta(E.bt, E.face); avisoPinta(E.stone, E.stone); return; }   // fijo, sin pulso
    if (!AV.loop && (AV.gana || AV.mostrado)) { AV.loop = true; AV.ult = performance.now(); requestAnimationFrame(avisoBucle); }
  }
  function avisoPaso(now) {
    var dt = clamp(now - AV.ult, 0, 100), fm = AVT.fundido_ms; AV.ult = now;
    if (AV.mostrado !== AV.gana) { AV.f = AV.mostrado ? AV.f - dt / fm : 0; if (AV.f <= 0) { AV.f = 0; AV.mostrado = AV.gana; AV.t0 = now; } }   // el viejo se va antes de que entre el nuevo
    else if (AV.mostrado && AV.f < 1) AV.f = Math.min(1, AV.f + dt / fm);
    if (!AV.mostrado) { AV.val = null; return false; }
    var c = rocaAvisoCurva(AV.mostrado, (now - AV.t0) / 1000, false, AVT), f = AV.f * AV.f * (3 - 2 * AV.f);
    AV.val = { luz: c.luz * f, halo: c.halo * f, tinte: c.tinte * f }; return true;
  }
  function avisoBucle(now) {
    if (!AV.loop || !root) { AV.loop = false; return; }
    var vivo = avisoPaso(now);
    if (!vivo || now - AV.pintT >= AVT.cuadro_ms) { AV.pintT = now; avisoPinta(E.bt, E.face); if (!vivo) avisoPinta(E.stone, E.stone); }
    if (vivo) requestAnimationFrame(avisoBucle); else AV.loop = false;
  }
  /* Pone el aviso de ahora (AV.val) en una roca: tiñe su halo oficial y le sube la luz (rocaHalo) y la luz de adentro
     (--av-luz); sin aviso, los quita. En la conversación (la piedra con la voz o el botón minimizado con la voz), más tenue
     (ROCA.avisos.conversacion). ar: quien lo dice al lector. */
  function avisoPinta(el, ar) {
    if (!el) return;
    var v = AV.val, s = el.style, c = el._av;
    if (!v) { if (c) { el._av = null; rocaHalo(el, "aviso", null, 0, 0); s.removeProperty("--av-luz"); if (ar) ar.removeAttribute("aria-describedby"); } return; }
    if (!c) { c = el._av = {}; if (ar) ar.setAttribute("aria-describedby", "san-aviso"); }
    var k = (el === E.stone ? AL.on : !!(E.core && E.core.classList.contains("alma-live") && E.core.contains(el))) ? AVT.conversacion : 1;
    rocaHalo(el, "aviso", avisoColores(AV.mostrado), v.tinte * k, v.halo * k);
    var l = (v.luz * k).toFixed(3);
    if (c.l !== l) { c.l = l; s.setProperty("--av-luz", l); }
  }
  /* El color del aviso: las paradas de una clave de halo de los tokens (estados.claudio, esferas.comunidad…); nadie copia colores. */
  function avisoColores(n) { var k = String((AVT[n] || {}).color || "").split("."), H = ROCA.halo; return (H[k[0]] && H[k[0]][k[1]]) || H.estados.alma; }
  function avisoAria() {
    if (!root) return;
    var t = AV.gana ? AVT[AV.gana].texto : "", sr = E.avSr;
    if (!sr || !sr.parentNode) { sr = E.avSr = d.createElement("span"); sr.className = "san-sr"; sr.id = "san-aviso"; sr.setAttribute("role", "status"); root.appendChild(sr); }
    if (sr.textContent !== t) sr.textContent = t;
  }
  w.addEventListener("sa-roca-aviso", function (e) { var x = (e && e.detail) || {}; try { avisoPon(x.nivel, x.on, x.motivo, x.desde); } catch (er) {} });
  /* ── PROBAR LA ROCA (Hub #1209 T5; docs/specs/roca-lenguaje-corporal.md §4 bis). En Ajustes › Personalidad (solo el
     administrador principal) se ve a mano cada movimiento, invitado, gesto y aviso, con la misma roca (SANav.roca) y las mismas
     funciones puras que en la conversación (rocaTrayecto, rocaViaje, rocaGestoCurva, rocaReacLugar, rocaAvisoCurva,
     avisoColor). La página pone el escenario (un cuadro); la roca va de una esquina del escenario a la siguiente.
     SANav.rocaProbar(k, completo, el): k = un movimiento (flotar…correteo), un invitado (brinco…grunon), un gesto (saluda…listo)
     o un aviso (suave, importante, urgente, claudio); completo: el invitado con todo (vuelta entera, temblor del escenario y,
     en Noel, un cascabel propio con WebAudio local). Solo aquí puede sonar: en la llamada, nunca. Con reducir movimiento, los
     movimientos cambian de lugar de una vez, los gestos son solo luz, los avisos fijos y los invitados no salen.
     Sin red y sin guardar nada. ── */
  var PRB = { el: null, r: null, roca: null, pos: 0, mov: null, ges: null, av: null, reac: null, loop: false, actx: null, sono: false };
  var PB_MOV = ["flotar", "carril", "oruga", "globo", "zancada", "sereno", "revoloteo", "correteo"], PB_GES = ["saluda", "escucha", "piensa", "pregunta", "alegra", "seria", "nopudo", "listo"];
  function probarTipo(k) { return PB_MOV.indexOf(k) >= 0 ? "movimiento" : IV.lista.indexOf(k) >= 0 ? "invitado" : PB_GES.indexOf(k) >= 0 ? "gesto" : AVT.orden.indexOf(k) >= 0 ? "aviso" : null; }
  /* Las 4 esquinas del escenario (abajo-izquierda, abajo-derecha, arriba-derecha, arriba-izquierda), con aire para el halo. */
  function probarPuntos() {
    var e = PRB.el, W = e.clientWidth, H = e.clientHeight, m = RT.boton / 2 + 16;
    return [{ x: m, y: H - m }, { x: W - m, y: H - m }, { x: W - m, y: m }, { x: m, y: m }];
  }
  function probarArmar(el) {
    if (!d.getElementById("sa-nav-css")) { var cs = d.createElement("style"); cs.id = "sa-nav-css"; cs.textContent = CSS; d.head.appendChild(cs); }
    if (PRB.el !== el || !PRB.r || !PRB.r.parentNode) {
      PRB.el = el; el.classList.add("san-scope", "san-pr");
      var r = PRB.r = d.createElement("div"); r.className = "san-pr-r"; r.setAttribute("aria-hidden", "true"); el.appendChild(r);
      PRB.roca = w.SANav.roca(r, { tam: "boton" }); PRB.pos = 0;
    }
    return !!(el.clientWidth > RT.boton * 1.6 && el.clientHeight > RT.boton * 1.2);
  }
  function probarCascabel() {   // un cascabel chiquito y propio (WebAudio local): solo Noel completo, solo aquí
    try {
      var C = PRB.actx = PRB.actx || new (w.AudioContext || w.webkitAudioContext)(), t0 = C.currentTime;
      [0, .11, .2].forEach(function (dl) { [2093, 3136].forEach(function (f, j) { var o = C.createOscillator(), g = C.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + dl); g.gain.linearRampToValueAtTime(j ? .008 : .018, t0 + dl + .005); g.gain.exponentialRampToValueAtTime(.0001, t0 + dl + .35); o.connect(g); g.connect(C.destination); o.start(t0 + dl); o.stop(t0 + dl + .4); }); });
    } catch (e) {}
  }
  function rocaProbar(k, completo, el) {
    if (el && !probarArmar(el)) return false;
    if (!PRB.el || !PRB.r || !PRB.r.parentNode) return false;
    var tipo = probarTipo(k), now = rocaAhora(), P = probarPuntos();   // con el reloj de la roca: se ve a su ritmo de verdad
    if (!tipo) { probarBucle(); return { tipo: null }; }
    if (tipo === "invitado" && RM) return { tipo: tipo, k: k, ms: 0, reducir: true };   // reducir movimiento: nunca invitados
    if (tipo === "movimiento" || tipo === "invitado") {
      var a = PRB.pos, b = (a + 1) % 4, A = P[a], B = P[b], dist = Math.hypot(B.x - A.x, B.y - A.y), inv = tipo === "invitado";
      var plan = rocaViaje(k, dist, 1, 0, RM, inv ? INVJ : VJ), o = { k: plan.k, cx: PRB.el.clientWidth / 2, cy: PRB.el.clientHeight / 2, semilla: Math.random() * 100 }, src = (inv ? INVJ : VJ)[k];
      for (var q in src) o[q] = src[q];
      if (inv && !completo) { o.sutil = IV.sutil.factor; plan.ms = Math.round(plan.ms * IV.sutil.ms); }
      PRB.pos = b; PRB.ges = null;
      PRB.mov = plan.ms ? { k: k, t0: now, ms: plan.ms, A: A, B: B, o: o, inv: inv, completo: !!(inv && completo), son: false } : null;
      if (inv) probarPista(k);
      probarBucle(); return { tipo: tipo, k: k, ms: plan.ms, completo: !!(inv && completo) };
    }
    if (tipo === "gesto") {
      var G = {}; for (var g in GS[k]) G[g] = GS[k][g]; G.k = 1;
      PRB.ges = { k: k, t0: now, ms: GS[k].ms, o: G };
      PRB.reac = rocaReacSale(k, 3, RM, false, GS) ? { k: k, t0: now, ms: GS.reaccion.ms } : null;
      probarBucle(); return { tipo: tipo, k: k, ms: GS[k].ms };
    }
    var ms = Math.max(4000, AVT[k].periodo_s * 3000);   // el aviso: unas vueltas de su respiro y se va
    PRB.av = { k: k, t0: performance.now(), ms: ms };   // el aviso es luz, no movimiento: a su tiempo (nunca más de 3 por segundo)
    probarBucle(); return { tipo: tipo, k: k, ms: ms };
  }
  function probarPista(k) {
    var el = PRB.pista;
    if (!el || !el.parentNode) { el = PRB.pista = d.createElement("div"); el.className = "san-inv"; el.setAttribute("aria-hidden", "true"); PRB.el.appendChild(el); }
    el.innerHTML = '<svg viewBox="0 0 34 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + IV[k].objeto + '"/></svg>';
  }
  function probarBucle() { if (!PRB.loop) { PRB.loop = true; requestAnimationFrame(probarPaso); } }
  function probarPaso(tr) {
    if (!PRB.el || !PRB.r || !PRB.r.parentNode) { PRB.loop = false; return; }
    var now = rocaAhora();
    var P = probarPuntos(), c = P[PRB.pos], rot = 0, sx = 1, sy = 1, luz = 0, tb = 0, vivo = false, m = PRB.mov;
    if (m) {
      var u = Math.min(1, (now - m.t0) / m.ms), r = rocaTrayecto(m.k, m.A, m.B, u, m.o);
      c = { x: r.x, y: r.y }; rot = r.rot; sx = r.sx; sy = r.sy; luz = r.luz || 0; tb = m.completo ? r.tiembla || 0 : 0;
      if (m.completo && m.k === "noel" && !m.son && u >= .94) { m.son = true; probarCascabel(); }
      if (u >= 1) PRB.mov = null; else vivo = true;
    }
    var gx = 0, gy = 0;
    if (PRB.ges) {
      var gu = (now - PRB.ges.t0) / PRB.ges.ms, gv = rocaGestoCurva(PRB.ges.k, gu, PRB.ges.o);
      if (gu >= 1) PRB.ges = null; else vivo = true;
      luz += gv.luz; if (!RM) { gx = gv.dx; gy = gv.dy; rot += gv.rot; sx *= gv.sx; sy *= gv.sy; }   // reducir movimiento: solo la luz
    }
    PRB.r.style.transform = "translate(" + (c.x + gx).toFixed(1) + "px," + (c.y + gy).toFixed(1) + "px)";
    var R0 = PRB.roca;
    if (R0) {
      R0.style.transform = rot || sx !== 1 || sy !== 1 ? "rotate(" + rot.toFixed(2) + "deg) scale(" + sx.toFixed(4) + "," + sy.toFixed(4) + ")" : "";
      R0.style.setProperty("--lit", (MAT.luz.suelta + luz).toFixed(3)); R0.style.setProperty("--halo", (ROCA.halo.opacidad.suelta + luz * .8).toFixed(3));
      var av = PRB.av;
      if (av) {
        var au = (tr - av.t0) / av.ms, f = Math.min(1, Math.min(au * av.ms, (1 - au) * av.ms) / AVT.fundido_ms), cv = rocaAvisoCurva(av.k, (tr - av.t0) / 1000, RM, AVT);
        f = f * f * (3 - 2 * f);
        if (au >= 1) { PRB.av = null; rocaHalo(R0, "aviso", null, 0, 0); R0.style.removeProperty("--av-luz"); }
        else { vivo = true; rocaHalo(R0, "aviso", avisoColores(av.k), cv.tinte * f, cv.halo * f); R0.style.setProperty("--av-luz", (cv.luz * f).toFixed(3)); }
      }
    }
    PRB.el.style.transform = tb ? "translateY(" + tb.toFixed(2) + "px)" : "";   // el temblor del Gigante completo: solo el escenario
    var pi = PRB.pista;
    if (pi) {
      var ve = !!(m && m.inv && PRB.mov), rr = RT.boton / 2 + IV.pista.hueco_px + IV.pista.px / 2, h = IV.pista.px / 2 + 2;
      if (ve) pi.style.transform = "translate(" + clamp(c.x + rr * .72, h, PRB.el.clientWidth - h).toFixed(1) + "px," + clamp(c.y - rr * .72, h, PRB.el.clientHeight - h).toFixed(1) + "px)";
      pi.classList.toggle("on", ve);
    }
    vivo = probarReac(now, c) || vivo;
    if (vivo) requestAnimationFrame(probarPaso); else PRB.loop = false;
  }
  /* La reacción del gesto en el escenario: aparte de la roca (rocaReacLugar), la misma tarjetita de la conversación. */
  function probarReac(now, c) {
    var re = PRB.reac, el = PRB.reacEl;
    if (!re || now - re.t0 >= re.ms) { PRB.reac = null; if (el) el.classList.remove("on"); return false; }
    var g = GS[re.k], col = ROCA.halo.esferas[g.color] || ROCA.halo.estados.alma;
    if (!el || !el.parentNode) { el = PRB.reacEl = d.createElement("div"); el.className = "san-reac"; el.setAttribute("aria-hidden", "true"); PRB.el.appendChild(el); }
    if (el.textContent !== g.palabra) { el.textContent = g.palabra; el.style.background = "linear-gradient(135deg," + col[0][0] + "," + col[1][0] + ")"; }
    var Ar = { l: 0, t: 0, r: PRB.el.clientWidth, b: PRB.el.clientHeight }, p = rocaReacLugar(c, RT.boton / 2 * (1 + 2 * ROCA.halo.anillo.afuera), el.offsetWidth || 64, el.offsetHeight || GS.reaccion.alto, Ar, [], GS.reaccion.hueco_px);
    if (!p) { el.classList.remove("on"); return true; }
    el.style.transform = "translate(" + (p.x - (el.offsetWidth || 64) / 2).toFixed(1) + "px," + (p.y - (el.offsetHeight || GS.reaccion.alto) / 2).toFixed(1) + "px)";
    el.classList.add("on"); return true;
  }
  /* Brillo interno que tiene el botón ahora (la piedra arranca y termina con el mismo, sin salto al cambiar de objeto). */
  function litFace() { try { return (+getComputedStyle(E.face.querySelector(".san-st-lit")).opacity / LUZ_OP) || .12; } catch (x) { return .12; } }   // la luz del botón (--lit), sin su fuerza
  /* El cambio piedra → botón se hace cuando la piedra ya terminó su rebote (no a un tiempo fijo, que cortaba el rebote). */
  function alReposo(list, cb, max) {
    var t0 = performance.now();
    (function chk() {
      if (list.every(function (sp) { return Math.abs(sp.x - sp.t) < .6 && Math.abs(sp.v) < 25; }) || performance.now() - t0 > (max || 1500)) cb();
      else requestAnimationFrame(chk);
    })();
  }
  /* La respiración deja el botón a otra escala: vuelve a 1 con un rebote corto en vez de saltar. */
  function suelta(el) {
    if (!el || !el.style.scale) return;
    el.style.transition = "transform .55s cubic-bezier(.3,1.25,.55,1),scale .5s cubic-bezier(.3,1.35,.55,1)"; el.style.scale = "";
    clearTimeout(el._sT); el._sT = setTimeout(function () { el.style.transition = ""; }, 560);
  }
  /* Alma hace algo (pensando o generando, mejorando o redactando, hablando, en llamada, escuchando): la clase san-hace en la
     raíz. Antes cambiaba el logo por el destello (Juan, 26-nov-2026, A); ya no (Juan, 4-dic-2026: «ese icono de sparkle ya
     no lo vamos a tener ahí… la única vez que va a aparecer es en el estado 2, el botón roca en modo menú, como una X»).
     La cara de la roca sigue igual; lo revisa .github/llamada-roca.js. */
  var HACE = { pensando: false, mejorando: false, escucha: false, fuera: false, on: false };
  function hace(k, on) { HACE[k] = !!on; haceUpd(); }
  function haceUpd() {
    if (!root) return;
    var on = !!((AL.on && (!AL.chat || AL.ses)) || (AL.min && E.core && E.core.classList.contains("alma-live")) || HACE.pensando || HACE.mejorando || HACE.escucha || HACE.fuera);
    if (on !== HACE.on) { HACE.on = on; root.classList.toggle("san-hace", on); }
  }
  function showStone(on) { AL.vis = on; E.stone.style.visibility = on ? "visible" : "hidden"; if (on) almaLoopOn(); }
  function hideCore(h) { E.face.style.visibility = h ? "hidden" : ""; }
  /* AL.habla: Alma (o Claudio) habla ahora; lo usan los ojos de la llamada (caraLlamadaEx). */
  function status(t) { AL.habla = /^(Alma|Claudio) habla$/.test(t || ""); if (E.ost) E.ost.textContent = t || ""; }
  /* Subtítulos: nunca más de dos líneas. Lo que Alma dice se parte en trozos cortos (por frase, ~84 letras) que se
     muestran uno tras otro al ritmo de su voz (~15 letras por segundo); la conversación completa queda en el chat. */
  var CAP = { q: [], t: 0 }, CAP_MAX = 84;
  function capTrozos(t) {
    var fr = String(t).match(/[^.!?…]+[.!?…]*["»”)]*\s*/g) || [t], out = [];
    fr.forEach(function (f) {
      f = f.trim(); if (!f) return;
      while (f.length > CAP_MAX) {   // frase larga: se corta en la última coma o espacio que quepa
        var c = f.lastIndexOf(", ", CAP_MAX); if (c < CAP_MAX * .5) c = f.lastIndexOf(" ", CAP_MAX); if (c < 20) c = CAP_MAX;
        out.push(f.slice(0, c + (f.charAt(c) === "," ? 1 : 0)).trim()); f = f.slice(c + 1).trim();
      }
      var u = out[out.length - 1];
      if (u && u.length < 34 && u.length + f.length + 1 <= CAP_MAX) out[out.length - 1] = u + " " + f;   // una frase muy corta va con la siguiente
      else if (f) out.push(f);
    });
    return out;
  }
  function capSig() {
    clearTimeout(CAP.t);
    if (!AL.on && !AL.min) { CAP.q = []; return; }
    var x = CAP.q.shift(); if (x == null) return;
    E.cap.classList.add("in"); E.cap.textContent = x; void E.cap.offsetWidth; E.cap.classList.remove("in");
    if (CAP.q.length) CAP.t = setTimeout(capSig, Math.max(1700, x.length * 66));
  }
  function capQuitar() { clearTimeout(CAP.t); CAP.q = []; }
  /* El karaoke B (Juan, 2-dic-2026, eligió B: «a veces el texto aparece muy prematuro… a veces es muy largo o no cabe…
     como karaoke me gustaría que estuvieran haciendo highlights los textos que se van diciendo»). Con la app de iPhone y
     ElevenLabs, lo que Alma dice llega palabra por palabra con su momento (ms desde 1970, el reloj del teléfono; alma-app
     VozNativa.karaokeTrozo). Se ven dos renglones de hasta 30 letras: el de antes tenue y en el de ahora lo dicho, la
     palabra que suena en coral y lo que falta tenue. Nada antes de que suene; se va 1,6 s después de la última palabra.
     La misma regla de los renglones que la app (alma-app Alma/KaraokeReglas.swift). */
  var KAR = { p: [], raf: 0, k: "" }, KAR_MAX = 30, KAR_QUEDA = 1600, KAR_COLA = 250;
  function karRenglones(ps) {
    var out = [], cur = [], largo = 0;
    ps.forEach(function (p, i) {
      var n = Array.from(p.t).length;
      if (cur.length && largo + 1 + n > KAR_MAX) { out.push(cur); cur = []; largo = 0; }
      cur.push(i); largo += (largo ? 1 : 0) + n;
      if (/[.?!…]$/.test(p.t) && largo >= 12) { out.push(cur); cur = []; largo = 0; }
    });
    if (cur.length) out.push(cur);
    return out;
  }
  function karVista(ps, t) {
    if (!ps.length || t > ps[ps.length - 1].b + KAR_QUEDA) return null;
    var k = -1; for (var i = 0; i < ps.length; i++) if (ps[i].a <= t) k = i;
    if (k < 0) return null;
    var rs = karRenglones(ps), li = -1; rs.forEach(function (r, j) { if (r.indexOf(k) >= 0) li = j; });
    if (li < 0) return null;
    var txt = function (ix) { return ix.map(function (x) { return ps[x].t; }).join(" "); };
    var r = rs[li], suena = t <= ps[k].b + KAR_COLA;
    var dicho = txt(r.filter(function (x) { return x < k || (!suena && x === k); })), falta = txt(r.filter(function (x) { return x > k; }));
    return { antes: li > 0 ? txt(rs[li - 1]) : "", dicho: dicho && (suena || falta) ? dicho + " " : dicho, ahora: suena ? ps[k].t : "", falta: falta ? " " + falta : "" };
  }
  function karSalir() { if (E.cap && E.cap.classList.contains("kar")) { E.cap.classList.remove("kar"); E.cap.textContent = ""; E.cap.setAttribute("aria-live", "polite"); } KAR.k = ""; }
  function karPaso() {
    KAR.raf = 0;
    if ((!AL.on && !AL.min) || !E.cap) { KAR.p = []; karSalir(); return; }
    var ahora = Date.now(), v = karVista(KAR.p, ahora);
    if (v) {
      var key = v.antes + "|" + v.dicho + "|" + v.ahora + "|" + v.falta;
      if (key !== KAR.k) {
        KAR.k = key; E.cap.classList.add("kar"); E.cap.setAttribute("aria-live", "off"); E.cap.textContent = "";
        if (v.antes) { var a = d.createElement("div"); a.className = "ka"; a.textContent = v.antes; E.cap.appendChild(a); }
        var n = d.createElement("div"); n.className = "kn"; n.appendChild(d.createTextNode(v.dicho));
        if (v.ahora) { var s = d.createElement("span"); s.className = "kw"; s.textContent = v.ahora; n.appendChild(s); }
        if (v.falta) { var f = d.createElement("span"); f.className = "kf"; f.textContent = v.falta; n.appendChild(f); }
        E.cap.appendChild(n);
      }
    } else if (KAR.k) karSalir();
    if (KAR.p.length && ahora <= KAR.p[KAR.p.length - 1].b + KAR_QUEDA) KAR.raf = requestAnimationFrame(karPaso);
  }
  function karaoke(e) {
    KAR.p = ((e && e.palabras) || []).filter(function (p) { return p && typeof p.t === "string" && isFinite(p.a) && isFinite(p.b); }).slice(0, 400);
    if (KAR.p.length) { clearTimeout(CAP.t); CAP.q = []; } else karSalir();
    KAR.k = ""; if (!KAR.raf) KAR.raf = requestAnimationFrame(karPaso);
  }
  /* El karaoke con Alma minimizada (Juan, 4-dic-2026: «cuando Alma está minimizada… el cuadro de subtítulos no se ve en la
     pantalla, por lo menos en la versión móvil»). La caja grande vive en la escena de la llamada (.san-ov-ui), que se apaga al
     minimizar; los subtítulos seguían llegando ahí, sin verse. Ahora, con Alma en el botón, la caja chica (.san-mcap) copia lo
     que dice la grande (mismo texto, misma palabra en coral) y se pone junto al botón, hacia el centro de la pantalla:
     encima si el botón está en la mitad de abajo, debajo si está arriba, con un hueco de MCAP_HUECO px: nunca toca la roca.
     Una sola fuente: el karaoke y los subtítulos escriben en E.cap como siempre; esto solo lo refleja. */
  var MCAP_HUECO = 14;
  function mcapVisible() { return !!(E.mcap && E.cap && AL.min && !AL.on && !AL.chat && E.cap.textContent.trim()); }
  function mcapLugar() {
    var m = E.mcap; if (!m) return;
    /* Donde está el botón: su lugar de las 8 (anchorPt) y su tamaño (ROCA.tamanos.boton), aunque la página lo esconda. */
    var c = anchorPt(st.anchor, true), r = RT.boton * K() / 2, H = VH(), h = m.offsetHeight || 60, il = AL.enIsla ? islaLugar() : null;
    if (il) { c = { x: il.x, y: il.y }; r = il.d / 2 + 6; }   // Alma en la isla (Decisión 059): la nota va debajo de la isla, sin agrandarla
    var arriba = c.y > H / 2;
    var y = arriba ? c.y - r - MCAP_HUECO - h : c.y + r + MCAP_HUECO;
    m.style.top = Math.round(clamp(y, 16, Math.max(16, H - 16 - h))) + "px";
  }
  function mcapPinta() {
    var m = E.mcap; if (!m) return;
    if (!mcapVisible()) { m.classList.remove("on"); return; }
    m.classList.toggle("kar", E.cap.classList.contains("kar"));
    var ns = []; Array.prototype.forEach.call(E.cap.childNodes, function (n) { ns.push(n.cloneNode(true)); });
    m.textContent = ""; ns.forEach(function (n) { m.appendChild(n); });
    mcapLugar(); m.classList.add("on");
    /* Sin karaoke (la voz del navegador), el último subtítulo no se queda flotando sobre la página: se va solo. */
    clearTimeout(m._t); if (!m.classList.contains("kar")) m._t = setTimeout(function () { m.classList.remove("on"); }, Math.max(4000, m.textContent.length * 70));
  }
  function caption(t) { t = String(t).replace(/\[[^\]\n]{1,40}\]/g, "").replace(/\s{2,}/g, " ").trim(); if (!t) return; CAP.q = capTrozos(t); capSig(); }
  /* Un mensaje al hilo del chat (estilo A, SAChat.pintor). Sin las piezas, una línea de texto simple.
     espera: lo que escribiste y se mandó a la llamada; la llamada lo devuelve como «lo que dijo Juan» y ese eco no se pinta
     otra vez (Juan, 2-dic-2026: «en el chat duplica mis mensajes»; SAChat.repetido). */
  function addMsg(t, who, espera) {
    if (who === "a") clearTimeout(pensT);   // llegó la respuesta: el pintor quita «pensando»
    chatPintar(function (p) {
      if (E.u) { E.u.voz(who === "a" ? "alma" : "yo", t, espera); return; }
      /* Sin el chat único (página sin el cliente del Hub): la misma regla, sobre lo pintado en esta llamada. */
      var mm = { de: who === "a" ? "alma" : "yo", texto: t, ts: Date.now() }; if (espera && who !== "a") mm.espera = espera;
      if (w.SAChat && w.SAChat.repetido) { E.dichos = (E.dichos || []).slice(-30); if (w.SAChat.repetido(E.dichos, mm)) return; E.dichos.push(mm); }
      if (p) { if (who === "a") p.alma(t); else p.yo(t); return; }
      var m = d.createElement("div"); m.style.cssText = "max-width:82%;padding:9px 15px;border-radius:20px;white-space:pre-wrap;font:400 15px/1.42 Montserrat,system-ui,sans-serif;" + (who === "a" ? "align-self:flex-start;background:#F3F3F3;color:#222" : "align-self:flex-end;background:#1F1F1F;color:#fff");
      m.textContent = t; E.msgs.appendChild(m); E.msgs.scrollTop = E.msgs.scrollHeight;
    });
  }
  function chatVaciar() { clearTimeout(pensT); E.dichos = []; if (E.u) E.u.vaciar(); else if (E.pt) E.pt.vaciar(); else E.msgs.innerHTML = ""; }

  /* Modo instrucción (SANav.modoVoz): despertar a Alma no abre la conversación; la página escucha la instrucción (cfg.instruccion:
     en la app, el Modo calle de una vez; en el navegador, la grabadora de alma/inicio.html). Los tres caminos a la voz (almaOpen,
     almaMini y escActivar sin chat) preguntan aquí primero. */
  function almaInstruccion() {
    if (VM.modo !== "instruccion" || !cfg || typeof cfg.instruccion !== "function") return false;
    try { cfg.instruccion(); } catch (x) {}
    return true;
  }
  function almaOpen() {
    if (AL.on) return;
    if (almaInstruccion()) return;
    almaBuild(); var resume = AL.min, deIsla = AL.enIsla ? islaLugar() : null; viajeReset();
    AL.on = true; AL.min = false; AL.chat = false; AL.mudo = false; clearTimeout(RING.pausaT); RING.pausaT = null; E.ov.classList.remove("chat"); setS(1); E.core.classList.remove("alma-live"); mcapPinta();
    pullClear(); E.body.style.scale = ""; pullS.x = pullS.t = 0;
    var r = E.face.getBoundingClientRect();
    if (deIsla) r = { left: deIsla.x - deIsla.d / 2, top: deIsla.y - deIsla.d / 2, width: deIsla.d, height: deIsla.d };   // Decisión 059: sale de su lugar en la isla
    AL.aIsla = !!deIsla; islaAlma();
    aX.x = aX.t = r.left + r.width / 2; aY.x = aY.t = r.top + r.height / 2; aS.x = aS.t = r.width; aSq.x = aSq.t = 0; aDX.x = aDX.t = aDY.x = aDY.t = 0;
    /* el mismo objeto: el botón se oculta en el mismo cuadro en que la piedra toma su lugar */
    aL.x = aL.t = litFace(); aH.x = aH.t = 1; showStone(true); stoneRender(); hideCore(true);
    E.ov.classList.add("on"); var t = stoneTarget();
    aX.to(t.x, RS.abrir[0], RS.abrir[1]); aY.to(t.y, RS.abrir[0], RS.abrir[1]); aS.to(t.s, RS.abrir[0], RS.abrir[2]);
    aL.to(.5, .74, .32, 1.2); aH.to(.85, .74, .32, 1.4);
    if (deIsla) alReposo([aX, aY, aS], function () { AL.aIsla = false; });   // ya en el área segura: vuelve el encaje de siempre
    E.scrim.style.opacity = "0"; clearTimeout(idleT);
    if (resume) { status("Te escucho"); return; }
    status("Conectando…"); capQuitar(); E.cap.textContent = ""; chatVaciar();
    almaSesion();
  }
  /* Conversación de voz (la misma para la piedra al centro y para el modo en el botón). */
  function almaSesion() {
    /* Cada llamada lleva su turno: una llamada vieja (se cerró y se abrió otra) ya no cierra nada con su «terminó» o su error.
       Si termina con el chat único abierto, el chat se queda y lo que escribas vuelve a ir al Hub. */
    var tok = AL.sesTok = (AL.sesN = (AL.sesN || 0) + 1), viva = function () { return AL.sesTok === tok; };
    var h = {
      status: function (x) { if (AL.chat && viva()) chatLlamadaPinta(/^(Alma|Claudio) habla$|^Conectando/.test(x || "") ? x : ""); if (AL.on || AL.min) status(x); if (AL.min && !AL.on && x === "Te escucho" && !almaSesion.dicho) { almaSesion.dicho = 1; phMini("Alma te escucha"); } },
      /* op.sinSub: el texto va al chat pero no a los subtítulos (con el karaoke sale a tiempo con la voz). */
      message: function (src, x, op) { if (!x || (!AL.on && !AL.min)) return;
        if (src !== "ai" && /^[\s.…]*$/.test(x)) return;   // «…»: la señal de silencio del agente, no algo que dijo la persona
        if (src !== "ai") chatQuieto();
        if (src === "ai") { x = String(x).replace(/\[(?!\[)[^\[\]\n]{1,40}\](?!\])/g, "").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim(); if (!x) return; if (!AL.chat && !(op && op.sinSub)) caption(x); addMsg(x, "a"); viajeOye(x); gestoOye(x, "ai"); } else { V.quieta = false; if (rocaUrgenteDicho(x, ROCA.ritmo)) V.dicho = true; if (viajeTemaDe(x) && AL.on) viajeTema(); addMsg(x, "u"); gestoOye(x, "persona"); } },
      karaoke: function (e) { if (AL.on || AL.min) karaoke(e); },
      ended: function () { if (!viva()) return; if (AL.chat && chatServidor()) { AL.ses = null; AL.sesTok = 0; AL.chatMudo = false; chatLlamadaPinta(); return; } if (AL.on || AL.min) almaEnd(true); },
      error: function (m) { if (!viva()) return; if (AL.chat && chatServidor()) { AL.ses = null; AL.sesTok = 0; AL.chatMudo = false; chatLlamadaPinta(); return; } status("No pude conectar con Alma"); capQuitar(); E.cap.textContent = m || ""; if (AL.min && !AL.on) phMini(m || "No pude conectar con Alma"); setTimeout(function () { if (AL.on || AL.min) almaEnd(true); }, 2600); }
    };
    almaSesion.dicho = 0;
    AL.ses = null;
    V.energia = VJ.energia.inicio != null ? +VJ.energia.inicio : 0; V.tema = "general"; V.quieta = false; V.pend = V.casaVa = false; V.invUsado = false; V.temaT = 0;   // cada conversación empieza con la energía de inicio (1: se nota que flota) y con tema general (la piedra sigue donde está)
    /* Un dictado abierto (js/sa-compositor.js) suelta el micrófono antes de que Alma lo pida: en iPhone solo una
       grabación a la vez tiene el micrófono, y la llamada quedaba sin audio. */
    try { if (w.SAComp && w.SAComp.cancelar) w.SAComp.cancelar(); } catch (x) {}
    var pr; try { pr = cfg.alma.start(h); } catch (x) { pr = Promise.reject(x); }
    Promise.resolve(pr).then(function (s) {
      if ((!AL.on && !AL.min) || !viva()) { try { s && s.end && s.end(true); } catch (x) {} return; }
      AL.ses = s || null;
      if (s && AL.chat && s.chat) { try { s.chat(true); } catch (x) {} }
      if (s && AL.cola && s.sendText) { try { s.sendText(AL.cola); } catch (x) {} } AL.cola = null;
    }).catch(function (e) { h.error(String((e && e.message) || e || "")); });
  }
  function phMini(t) { var v = towardCenter(), fr = E.face.getBoundingClientRect(), cx = fr.left + fr.width / 2, cy = fr.top + fr.height / 2; phShow(t, cx + v[0] * 80, cy + v[1] * 80, 2600); }
  /* Triple toque: la llamada empieza en el botón, minimizada (respira con la voz). Deslizar al centro la abre en grande;
     hacia el borde la termina. */
  function almaMini() {
    if (AL.on || AL.min || !almaOk()) return;
    if (almaInstruccion()) return;
    almaBuild(); setS(1); clearTimeout(idleT);
    AL.min = true; AL.on = false; AL.chat = false; capQuitar(); E.cap.textContent = ""; chatVaciar();
    E.core.classList.add("alma-live"); almaLoopOn(); surge();
    if (navigator.vibrate) try { navigator.vibrate([6, 30, 6]); } catch (x) {}
    phMini("Conectando con Alma…"); islaAlma();   // con isla, Alma minimizada vive en ella (Decisión 059)
    dockTipPos();   // el hint «Mejorar» se esconde en cuanto empieza la llamada
    almaSesion();
  }
  /* Cuánto hace que colgó (ms; Infinity si no ha colgado): cuándo, no cuánto dura un movimiento (rocaColgarToque, rocaColgarViaja). */
  function colgarDesde() { return AL.finT ? Date.now() - AL.finT : Infinity; }
  function almaEnd(remote) {
    clearTimeout(RING.pausaT); RING.pausaT = null;
    AL.finT = Date.now();   // al colgar (ROCA.viajes.colgar): la roca no salta y un toque enseguida no abre nada
    V.dicho = false;   // «esto es urgente»: al colgar ya se atendió (vuelve el ritmo de siempre)
    var deIsla = AL.enIsla && AL.min ? islaLugar() : null;   // colgó con Alma en la isla (Decisión 059): la roca sale de ahí
    if (deIsla) { aX.x = aX.t = deIsla.x; aY.x = aY.t = deIsla.y; aS.x = aS.t = deIsla.d; AL.aIsla = true; alReposo([aX, aY, aS], function () { AL.aIsla = false; }, 2500); }
    if (AL.esc && E.ov) {
      var se = AL.ses, deMin = AL.min; AL.on = false; AL.min = false; AL.ses = null; AL.sesTok = 0; AL.breath = 0; AL.cola = null; jReset(); islaAlma();
      if (se && !remote) { try { se.end(); } catch (x) {} }
      if (AL.chat) almaChat(false);
      /* Colgó con Alma minimizada (en el botón): la roca deja el botón y vuelve a su reposo del inicio (quieta y libre). Antes
         se quedaba escondida, el botón seguía «en llamada» y la .san-ov sin «on» (Juan, 11-dic-2026). */
      if (deMin) { E.core.classList.remove("alma-live"); E.core.style.setProperty("--voice", "0"); mcapPinta(); escReposo(); return; }
      escQuieta(); viajeACasa(); return;   // la piedra se queda a la vista: vuelve a casa paso a paso
    }
    var wasMin = AL.min, s = AL.ses; AL.on = false; AL.min = false; AL.ses = null; AL.sesTok = 0; AL.breath = 0; jReset(); viajeReset(); islaAlma();
    if (s && !remote) { try { s.end(); } catch (x) {} }
    E.core.classList.remove("alma-live"); E.core.style.setProperty("--voice", "0"); suelta(E.body);
    if (!E.ov) return;
    if (wasMin) { phMini("Llamada con Alma terminada"); if (navigator.vibrate) try { navigator.vibrate([8, 40, 8]); } catch (x) {} return; }
    var r = E.face.getBoundingClientRect(); E.ov.classList.remove("on", "chat", "min", "ending"); hoja();
    aX.to(r.left + r.width / 2, RS.minimizar[0], RS.minimizar[1]); aY.to(r.top + r.height / 2, RS.minimizar[0], RS.minimizar[1]); aS.to(r.width, RS.minimizar[0], RS.minimizar[2]); aL.to(litFace(), .62, 1); aH.to(1, .62, .5);
    E.scrim.style.opacity = dock.on ? "0" : "";
    alReposo([aX, aY, aS], function () { if (AL.on || AL.min) return; hideCore(false); showStone(false); });
  }
  /* La piedra va a t por las líneas (rocaPrimerEje): un eje y, cuando ya avanzó, el otro; el tamaño cambia a la vez.
     Con reducir movimiento o un tramo corto, recta como antes. Si algo la mueve antes del segundo tramo, no se pisa. */
  function piedraPorLinea(t, R, dS) {
    aS.to(t.s, R[0], dS);
    var eje = RM ? null : rocaPrimerEje({ x: aX.x, y: aY.x }, t, { x: VW() / 2, y: VH() / 2 }, 40 * K());
    if (!eje) { aX.to(t.x, R[0], R[1]); aY.to(t.y, R[0], R[1]); return; }
    var uno = eje === "x" ? aX : aY, otro = eje === "x" ? aY : aX, vU = eje === "x" ? t.x : t.y, vO = eje === "x" ? t.y : t.x;
    uno.to(vU, R[0], R[1]); otro.to(otro.x, R[0], R[1]);
    setTimeout(function () { if (uno.t === vU) otro.to(vO, R[0], R[1]); }, R[0] * 650);
  }
  function almaChat(on) {
    AL.chat = on; E.ov.classList.toggle("chat", on); hoja(); if (on) chatQuieto(); else clearTimeout(chatT);
    if (on) { E.chatDesde = Date.now(); E.chatContado = false; E.chatClave = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }   // una vuelta de los archivos en órbita (adjVuelta)
    if (on) chatPintar(function () {});   // el hilo (y «Cargar historial») listo al abrir
    /* los hints del botón roca rotan mientras el chat está abierto; al cerrarlo, paran */
    if (on && E.verTips) setTimeout(function () { if (AL.chat) E.verTips(); }, 650); else if (!on && E.rotC) E.rotC.parar();
    if (AL.ses && AL.ses.chat) { try { AL.ses.chat(on); } catch (x) {} }
    /* Del chat a la voz sin llamada abierta (el chat único no la abre): empieza la llamada aquí. */
    if (!on && AL.on && !AL.sesTok && chatServidor()) { status("Conectando…"); capQuitar(); E.cap.textContent = ""; almaSesion(); }
    var t = stoneTarget(); piedraPorLinea(t, RS.chat, on ? RS.chat[2] : RS.chat[3]);
    if (on) setTimeout(function () { var i = E.ov.querySelector(".san-in"); if (i) try { i.focus(); } catch (x) {} E.msgs.scrollTop = E.msgs.scrollHeight; }, 400);
  }
  /* Escena (inicio de la app de Alma): la piedra grande al centro, quieta hasta que se toca; tocarla (o Chat) abre la
     conversación. Terminar la deja quieta en su lugar: no vuelve a un botón. */
  /* o = { x, y: centro en fracción del ancho y del alto, s: diámetro máximo, tocar: qué hace un toque en plena llamada }
     (p. ej. más arriba y más chica mientras se entra; abajo a la derecha con el tablero bento de la llamada).
     Si la escena ya está, la piedra va a su nuevo lugar con su resorte. */
  function escena(o) {
    if (!root) return false;
    /* el Giro (piedraGiro): sus datos son de este viaje; lo que se guarda como lugar (AL.escO) va sin ellos */
    var og = o && o.giro ? o : null; if (og) { o = {}; for (var kg in og) if (!/^(giro|desde|espera|llega|vuelta)$/.test(kg)) o[kg] = og[kg]; if (!Object.keys(o).length) o = null; }   // sin lugar: su lugar de siempre
    /* En la llamada, el mismo tablero (o uno nuevo) con libres no la ancla (Hub #1212): si la roca anda en un lugar que
       sigue libre, se queda ahí; un tablero de tema nuevo (o.tema) cuenta como cambio de tema. Sin la llamada, como siempre. */
    var enLlamada = AL.on && AL.esc && o && o.libres, temaAntes = AL.escO && AL.escO.tema, sigue = enLlamada && V.pos && V.pos !== "cc" && !V.casaVa && o.libres.indexOf(V.pos) >= 0;
    if (enLlamada && o.tema && temaAntes && o.tema !== temaAntes) setTimeout(viajeTema, rocaMs(VJ.pausa_tema_ms));   // otro tablero de tema: un viaje
    if (sigue) { AL.escO = o; AL.escPos = null; var ts = stoneTarget(); if (!V.anim) piedraPorLinea(ts, RS.inicio, RS.inicio[2]); return { x: ts.x, y: ts.y, s: ts.s / PB }; }
    viajeReset();   // la página pone la piedra en su lugar
    if (AL.esc) {
      escPiedra(); AL.escO = o || null; AL.escPos = null; E.ov.classList.remove("suelta"); if (!stoneDrag) E.ov.classList.remove("min"); var tn = stoneTarget();
      if (og && !RM && !AL.on && !stoneDrag && !dragging) return piedraGiro(og, tn);   // el Giro: con un movimiento de la siesta
      if (rocaColgarViaja({ llamada: AL.on, desde_ms: colgarDesde(), rm: RM, arrastre: stoneDrag || dragging }, VJ.colgar)) piedraViaje(tn);   // en la llamada y al colgar: con su viaje, sin saltos
      else piedraDosTiempos(tn);   // nunca cambia de tamaño mientras se mueve
      return { x: tn.x, y: tn.y, s: tn.s / PB };
    }
    AL.escO = o || null;
    almaBuild(); AL.esc = true; root.classList.add("san-escena"); E.ov.classList.add("escena"); setS(1); clearTimeout(idleT); E.hint.classList.remove("on");
    var t = stoneTarget();
    aX.x = aX.t = t.x; aY.x = aY.t = t.y; aS.x = aS.t = t.s; aSq.x = aSq.t = 0; aDX.x = aDX.t = aDY.x = aDY.t = 0; aL.x = aL.t = .2; aH.x = aH.t = .5;
    showStone(true); stoneRender(); E.ov.classList.add("on"); escQuieta();
    return { x: t.x, y: t.y, s: t.s / PB };   // dónde quedó la piedra (para que el portal de entrada termine justo ahí)
  }
  function escQuieta() { E.ov.classList.add("quieta"); status("Toca a Alma"); capQuitar(); E.cap.textContent = ""; aL.to(.2, .8, .9); aH.to(.5, .8, .9); }
  /* El inicio libre: Alma quieta en su reposo, sin llamada (tampoco minimizada), chat, hoja ni arrastre. UNA sola verdad
     (Juan, 11-dic-2026, en el iPad: «toca Tablero y no pasa nada» después de hablar con Alma): antes la barra del inicio
     miraba unas clases (CSS) y el Tablero otras (quieta() en js/alma-tablero.js); con la llamada minimizada la .san-ov
     quedaba sin «on» y sin «quieta»: la barra se veía y recibía el dedo, pero el Tablero se negaba en silencio. Ahora las
     dos preguntan aquí: la barra y la franja se apartan con html.san-ocupada (libreMarca, la pone y la quita solo esta
     función) y el Tablero pregunta SANav.libre() / SANav.liberar(). No agregues otra lista de clases en la página. */
  function libre() {
    if (!root || !E.ov) return true;
    if (AL.on || AL.min || AL.chat || stoneDrag) return false;
    if (/(^|\s)(chat|pend|noti|suelta|min|ending)(\s|$)/.test(E.ov.className)) return false;
    return !AL.esc || (E.ov.classList.contains("on") && E.ov.classList.contains("quieta"));
  }
  /* Alma vuelve a su reposo del inicio desde donde esté (el botón de la llamada minimizada o la roca suelta): la piedra sale
     de ese lugar (aX, aY, aS ya están ahí) y va a su lugar con el viaje de siempre (escena); queda quieta. */
  function escReposo() {
    if (!AL.escBtn && !E.ov.classList.contains("on")) { showStone(true); stoneRender(); hideCore(true); root.classList.add("san-escena"); E.ov.classList.add("on"); }
    escena(AL.escO); escQuieta();
  }
  function libreMarca() { var o = !libre(), h = d.documentElement; if (h.classList.contains("san-ocupada") !== o) h.classList.toggle("san-ocupada", o); }
  /* Un toque al Tablero nunca muere en silencio: si Alma ya colgó pero no volvió a su reposo, la devuelve (y queda libre);
     si de verdad está ocupada, lo dice en una línea junto al dedo (p: [x, y]) y devuelve false. */
  function liberar(p) {
    if (libre()) return true;
    var x = p && isFinite(p[0]) ? p[0] : VW() / 2, y = p && isFinite(p[1]) ? p[1] - 70 : VH() * .8;
    var c = E.ov.className, por = AL.on || AL.min ? "Alma sigue en la llamada: cuélgala y abre el Tablero"
      : AL.chat || /(^|\s)chat(\s|$)/.test(c) ? "Cierra el chat con Alma y abre el Tablero"
      : /(^|\s)(pend|noti)(\s|$)/.test(c) ? "Cierra el Centro de mando y abre el Tablero"
      : stoneDrag || /(^|\s)(min|ending)(\s|$)/.test(c) ? "Suelta a Alma y abre el Tablero" : "";
    if (!por && AL.esc) { var vuelve = !!AL.escPos; escReposo(); if (vuelve) { try { cfg.alVolver && cfg.alVolver(); } catch (x) {} } libreMarca(); if (libre()) return true; }
    phShow(por || "Alma se está acomodando: tócalo otra vez", x, y, 2600); libreMarca(); return false;
  }
  function escActivar(chat) {
    if (AL.on || !almaOk()) return;
    if (!chat && almaInstruccion()) return;
    AL.on = true; AL.chat = false; AL.mudo = false; clearTimeout(RING.pausaT); RING.pausaT = null; E.ov.classList.remove("quieta", "chat");
    aSq.x = 1; aSq.to(0, .5, .55); aL.to(.5, .74, .32, 1.2); aH.to(.85, .74, .32, 1.4);
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
    capQuitar(); E.cap.textContent = ""; chatVaciar();
    /* Chat único (#334): el chat va por el Hub, sin llamada; la llamada empieza al pasar a la voz. */
    if (chat && chatServidor()) { status(""); almaChat(true); return; }
    status("Conectando…"); almaSesion(); if (chat) almaChat(true);
  }
  /* piedra pesada: cede poco, se estira poco, rebote corto · mantener = minimizar · deslizar abajo = terminar */
  var stoneDrag = false, sHist = [], sDown = null, sLp = null, sEnd = false, sMov = 0, sHueco = false, sEsf = null, sT0 = 0;
  /* La esfera de encargo (Juan, 13-dic-2026: «si presionamos a alma y hacemos swipe hacia alguno de los lados, debería salir de
     alma una nueva esfera»; specs/2026-12-13-esfera-pestana). En el inicio quieto, sin llamada ni chat: presionar a Alma y
     deslizar enseguida a un lado (más de 18 px antes de LONG_MS y más de lado que de arriba abajo) le pasa el dedo a la
     página: cfg.alDeslizar({ lado, x, y }) → { mover(x, y), soltar(cancelado) } o null si no lo toma (js/sa-esfera.js).
     Quieto LONG_MS sigue siendo la rueda (Hub #1209 T6), deslizar hacia abajo sigue terminando y un toque es lo de siempre. */
  function esferaGesto(dx, dy, e) {
    if (typeof cfg.alDeslizar !== "function" || !AL.esc || AL.on || AL.min || AL.chat || TP.hueco || RD.on || RD.mover || stoneDrag || sEnd) return false;
    if (performance.now() - sT0 >= LONG_MS) return false;
    if (Math.hypot(dx, dy) <= 18 || Math.abs(dx) < Math.abs(dy) * 1.2) return false;
    var h = null; try { h = cfg.alDeslizar({ lado: dx < 0 ? "izq" : "der", x: e.clientX, y: e.clientY }); } catch (x) { console.error(x); }
    if (!h) return false;
    clearTimeout(sLp); sEsf = h; aDX.to(0, .55, .6); aDY.to(0, .55, .6); E.ph.classList.remove("on");
    return true;
  }
  function bindStone() {
    var el = E.stone;
    el.addEventListener("pointerdown", function (e) {
      e.preventDefault(); if (RD.on) { ruedaCierra(); return; }   // con la rueda abierta, tocar la piedra la cierra
      try { el.setPointerCapture(e.pointerId); } catch (x) {}
      sDown = [e.clientX, e.clientY, aX.x, aY.x]; sMov = 0; sT0 = performance.now(); sEsf = null; aSq.to(1, .22, 1); clearTimeout(sLp);
      if (TP.hueco) sLp = setTimeout(huecoLevantar, LONG_MS);   // en el hueco de una hoja: mantener la levanta (sin la rueda del inicio)
      else if (RD.mover && escSuelta()) { ruedaMoverFin(); startStoneDrag(); }   // tras «Mover» en la rueda: arrastra ya
      else if (!AL.chat && (!AL.esc || escSuelta() || !AL.on)) sLp = setTimeout(piedraMantener, LONG_MS);   // quieta: la rueda (Hub #1209 T6); en la llamada: minimizar
    });
    el.addEventListener("pointermove", function (e) {
      if (!sDown) return; var dx = e.clientX - sDown[0], dy = e.clientY - sDown[1];
      if (sEsf) { try { sEsf.mover(e.clientX, e.clientY); } catch (x) {} return; }   // la esfera de encargo sigue al dedo (la página)
      if (RD.on && RD.dedo) { ruedaMueve(e.clientX, e.clientY); return; }
      if (!stoneDrag && esferaGesto(dx, dy, e)) return;
      if (!stoneDrag && TP.hueco && Math.hypot(dx, dy) > 10) huecoLevantar();   // en el hueco de una hoja: arrastrar la levanta ya
      if (stoneDrag) { aX.x = aX.t = sDown[2] + dx; aY.x = aY.t = sDown[3] + dy; aX.v = aY.v = 0; sHist.push({ x: aX.x, y: aY.x, t: performance.now() }); if (sHist.length > 8) sHist.shift(); if (!sHueco) markNear(aX.x, aY.x); kick(); return; }
      var dd = Math.hypot(dx, dy) || 1; if (dd > (AL.esc ? 18 : 10)) clearTimeout(sLp); sMov = Math.max(sMov, dd);   // escena: margen para el dedo; solo mantener la mueve
      var r = rubber(dd, 22); aDX.x = aDX.t = dx / dd * r; aDY.x = aDY.t = dy / dd * r;
      sEnd = !AL.chat && (AL.on || !AL.esc) && dy > 80 && Math.abs(dx) < dy * .8; E.ov.classList.toggle("ending", sEnd);
      if (sEnd) phShow("Suelta para terminar", VW() / 2, aY.x + aS.x / 2 + 60); else E.ph.classList.remove("on");
    });
    function up(e) {
      if (!sDown) return; sDown = null; clearTimeout(sLp);
      if (sEsf) { var hEsf = sEsf; sEsf = null; aSq.to(0, .5, .55); try { hEsf.soltar(!!e && e.type === "pointercancel"); } catch (x) { console.error(x); } return; }
      if (stoneDrag) { endStoneDrag(); return; }
      aSq.to(0, .5, .55); aDX.to(0, .55, .6); aDY.to(0, .55, .6);
      if (RD.on && RD.dedo) { ruedaSuelta(!!e && e.type === "pointercancel"); return; }
      if (TP.hueco) { if (sMov < 12 && e && e.type !== "pointercancel") huecoToque(); return; }   // el toque es de la hoja
      if (sEnd) { sEnd = false; E.ov.classList.remove("ending"); E.ph.classList.remove("on"); almaEnd(false); }
      else if (sMov < 12 && rocaEnHoja()) { if (E.ov.classList.contains("pend")) pendAbrir(false); else notiAbrir(false); }
      else if (AL.esc && sMov < 12) {
        var qt = rocaColgarToque({ llamada: AL.on, chat: AL.chat, tocar: !!(AL.escO && typeof AL.escO.tocar === "function"), desde_ms: colgarDesde() }, VJ.colgar);
        if (qt === "nada") return;   // recién colgada: ese toque era para colgar (no abre las esferas ni otra llamada)
        if (qt === "colgar") almaEnd(false);   // tocar la roca en la llamada la cuelga; la roca se queda donde está
        else if (qt === "chat") almaChat(false);
        else if (qt === "pagina") { try { AL.escO.tocar(); } catch (x) {} }
        else if (AL.escPos) { escena(AL.escO); try { cfg.alVolver && cfg.alVolver(); } catch (x) {} } else escToque();
      }
    }
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }
  /* Alma quieta con escena: si la página tiene cfg.alTocar, 1 toque es de la página (abre/cierra sus áreas; si no lo toma, empieza la voz) y
     2 toques seguidos activan la voz sin cambiar lo que se ve. Sin cfg.alTocar, el toque empieza la voz de una vez. */
  var escTapT = 0;
  function escToque() {
    if (typeof cfg.alTocar !== "function") { escActivar(false); return; }
    if (escTapT) { clearTimeout(escTapT); escTapT = 0; if (typeof cfg.alDoble === "function") { try { cfg.alDoble(); } catch (x) {} } escActivar(false); return; }
    escTapT = setTimeout(function () {
      escTapT = 0; var tomo = false; try { tomo = !!(cfg.alTocar() === true); } catch (x) {}
      if (!tomo) escActivar(false);
    }, TAP_MS - 40);
  }
  function startStoneDrag() {
    viajeReset(); stoneDrag = true; sHist = []; aSq.to(0, .3, 1); aDX.x = aDX.t = aDY.x = aDY.t = 0; aS.to(Math.max(110, faceD() * 1.6), RS.levantar[0], RS.levantar[1]); E.ov.classList.add("min");
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
    var pc = {}; ANCH.forEach(function (a) { pc[a] = anchorPt(a, true); }); ptsCache = pc; placeDots(); E.dots.classList.add("on");
  }
  function endStoneDrag() {
    stoneDrag = false; E.dots.classList.remove("on"); ptsCache = null;
    var a = sHist[0] || { x: aX.x, y: aY.x, t: 0 }, b = sHist[sHist.length - 1] || a, dt = Math.max(16, b.t - a.t), vx = (b.x - a.x) / dt * 1000, vy = (b.y - a.y) / dt * 1000;
    if (performance.now() - b.t > 90) vx = vy = 0;
    if (sHueco) { sHueco = false; huecoSoltar(aX.x + project(vx), aY.x + project(vy), vx, vy); return; }   // levantada en el hueco de una hoja
    var an = nearest(aX.x + project(vx), aY.x + project(vy), true);
    if (escSuelta()) { escSoltar(an, vx, vy); return; }
    minimizarEn(an, vx, vy, true);
  }
  /* En el hueco de una hoja (ver huecoDe): levantarla no la agranda (nunca cambia de tamaño mientras se mueve) y al soltarla
     va al lugar libre más cercano a donde la lanzaste: su hueco o una de las 8 sin botones debajo. */
  function huecoLevantar() {
    if (!TP.hueco || stoneDrag) return; clearTimeout(sLp);
    viajeReset(); stoneDrag = true; sHueco = true; sHist = []; aSq.to(0, .3, 1); aDX.x = aDX.t = aDY.x = aDY.t = 0;
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
  }
  function huecoSoltar(x, y, vx, vy) {
    if (!TP.hueco) { if (AL.vis && E.stone) piedraDosTiempos(stoneTarget()); return; }   // la hoja se fue mientras la llevabas
    var s = TP.pt ? TP.pt.s : huecoTam(TP.hueco), lugares = [{ a: "hueco", p: huecoPt(TP.hueco, TP.el) }], mejor = null, md = 1e9;
    ANCH.forEach(function (a) { var p = anchorPt(a, true); if (huecoLibre(p, s)) lugares.push({ a: a, p: p }); });
    lugares.forEach(function (l) { var dd = Math.hypot(l.p.x - x, l.p.y - y); if (dd < md) { md = dd; mejor = l; } });
    TP.a = mejor.a; TP.pt = { x: mejor.p.x, y: mejor.p.y, s: s };
    aX.to(TP.pt.x, RS.soltar[0], RS.soltar[1], vx); aY.to(TP.pt.y, RS.soltar[0], RS.soltar[1], vy); aS.to(s, RS.soltar[0], RS.soltar[1]); kick();
    if (navigator.vibrate) try { navigator.vibrate(6); } catch (x) {}
  }
  /* cfg.alTocar(): la página puede quedarse con el toque a Alma quieta (la app abre sus áreas); devuelve true si lo tomó. */
  /* App de Alma (inicio): sin llamada, la piedra de la escena se puede llevar a una de las 8 posiciones; ahí queda como
     botón y la página decide qué sigue (cfg.alSoltar(posición): la app abre el navegador). SANav.escena(null) la regresa. */
  function escPosPt() { var p = anchorPt(AL.escPos, true); return { x: p.x, y: p.y, s: 74 * K() }; }
  function escSuelta() { return !!(AL.esc && !AL.on && !AL.chat && cfg && typeof cfg.alSoltar === "function"); }
  function escSoltar(an, vx, vy) {
    st.anchor = an; setCk("sa_nav_pos", an); AL.escPos = an; E.ov.classList.add("suelta");   // los pendientes se quedan en el inicio   // «min» se queda: sin los botones de abajo mientras es botón
    var p = escPosPt(); aX.to(p.x, RS.soltar[0], RS.soltar[1], vx); aY.to(p.y, RS.soltar[0], RS.soltar[1], vy); aS.to(p.s, RS.soltar[0], RS.soltar[1]); aL.to(.28, .55, .8); aH.to(1, .55, .45); kick();
    if (navigator.vibrate) try { navigator.vibrate(6); } catch (x) {}
    /* ya en su lugar: la piedra le pasa el lugar al botón del Hub (el mismo objeto, como al minimizar una llamada) */
    alReposo([aX, aY, aS], function () { if (AL.escPos && !AL.on) escBoton(); });
    try { cfg.alSoltar(an); } catch (x) { console.error(x); }
  }
  function escBoton() {
    var q = anchorPt(AL.escPos, true); st.anchor = AL.escPos;
    px.x = px.t = q.x; py.x = py.t = q.y; zoom.x = zoom.t = K(); arms = armsFor(st.anchor); placeScrim(); setS(1); kick();
    root.classList.remove("san-escena"); E.ov.classList.remove("on"); hideCore(false); showStone(false); AL.escBtn = true;
  }
  /* del botón otra vez a la piedra (para volver al centro): la piedra toma el lugar del botón en el mismo cuadro */
  function escPiedra() {
    if (!AL.escBtn) return; AL.escBtn = false;
    var r = E.face.getBoundingClientRect();
    aX.x = aX.t = r.left + r.width / 2; aY.x = aY.t = r.top + r.height / 2; aS.x = aS.t = r.width; aSq.x = aSq.t = 0; aDX.x = aDX.t = aDY.x = aDY.t = 0;
    aL.x = aL.t = litFace(); showStone(true); stoneRender(); hideCore(true);
    root.classList.add("san-escena"); E.ov.classList.add("on");
  }
  /* Ir de paso a una posición (p. ej. abajo al centro mientras se escribe), sin cambiar tu lugar guardado. */
  function irDePaso(a) {
    if (!root || ANCH.indexOf(a) < 0 || dragging || stoneDrag || dock.on || dock.el || AL.on || AL.chat) return;   // encajado en un editor: se queda ahí
    if (AL.esc) {
      if (!AL.escPos) return;                    // al centro del inicio no se mueve
      AL.escPos = a;
      if (!AL.escBtn) { var p = escPosPt(); aX.to(p.x, RS.soltar[0], RS.soltar[1]); aY.to(p.y, RS.soltar[0], RS.soltar[1]); aS.to(p.s, RS.soltar[0], RS.soltar[1]); kick(); return; }
    }
    if (a !== st.anchor) moveTo(a, 0, 0, false, true);
  }
  /* ── Alma vive en la isla (Decisión 059, docs/decisiones/059-alma-vive-en-la-isla.md; Juan, 14-dic-2026: «cuando Alma
     está minimizada, que solo está escuchando, Alma debería vivir en el Island… del mismo tamaño que el island, pequeñita») ──
     Con la isla de js/alma-isla.js activa (la app en el iPhone con isla o en el iPad, en el inicio), la llamada minimizada no
     va al botón: la roca viaja a su lugar en la isla (AlmaIsla.lugarAlma; AL.aIsla la deja pasar arriba del área segura) y se
     queda ahí escuchando: AlmaIsla.estado con alma «escucha» (la roca chiquita y un pulso leve). Una sola roca: el botón no se
     ve y la que viajó se esconde cuando la de la isla ya se ve (alma-isla-lleno). Tocar la isla la trae de vuelta grande
     (almaOpen sale de la isla). Sin isla (Safari, la computadora, el aparato acostado), el botón de siempre. Con «reducir
     movimiento», sin viaje. El karaoke (la nota) va debajo de la isla y no la agranda (mcapLugar). */
  /* Decisión 059 (docs/decisiones/059-alma-vive-en-la-isla.md) */
  function islaLugar() { try { return w.AlmaIsla && AlmaIsla.lugarAlma ? AlmaIsla.lugarAlma("escucha") : null; } catch (x) { return null; } }
  function islaAlma() {
    if (!root || !E.face) return;
    var I = w.AlmaIsla, en = !!(AL.min && !AL.on && !AL.chat && islaLugar());
    if (en && !AL.enIsla) {
      AL.enIsla = true; hideCore(true);
      try { I.estado({ id: "alma", alma: "escucha", quien: "Alma", texto: "Te escucho", tocar: function () { if (AL.min && !AL.on) almaOpen(); } }); } catch (x) {}
    } else if (!en && AL.enIsla) {
      AL.enIsla = false; try { I.quitar("alma"); } catch (x) {}
      if (!AL.on) { hideCore(false); if (AL.min) { AL.aIsla = false; showStone(false); } }   // colgó, o se fue la isla (giró el aparato): el botón de siempre
    }
    mcapPinta();
  }
  if (w.addEventListener) w.addEventListener("alma-isla-lleno", function (e) { if (AL.enIsla && AL.min && !AL.on && e && e.detail && e.detail.id === "alma") showStone(false); });
  /* Alma (piedra al centro) se minimiza a una de las 8 posiciones y sigue la llamada en el botón. */
  function minimizarEn(an, vx, vy, ayuda) {
    viajeReset(); st.anchor = an; setCk("sa_nav_pos", an);
    if (dock.on || dock.el) { dock.out = true; setDocked(false); }
    var p = anchorPt(an, true); px.x = px.t = p.x; py.x = py.t = p.y; zoom.x = zoom.t = K(); arms = armsFor(an); placeScrim(); kick();
    /* Con isla (Decisión 059): Alma no va al botón, viaja a su lugar en la isla y ahí se queda escuchando (islaAlma). */
    var il = islaLugar(); AL.aIsla = !!il; if (il) p = { x: il.x, y: il.y };
    aX.to(p.x, RS.soltar[0], RS.soltar[1], vx); aY.to(p.y, RS.soltar[0], RS.soltar[1], vy); aS.to(il ? il.d : RT.boton * K(), RS.soltar[0], RS.soltar[1]); aL.to(.28, .55, .8); aH.to(1, .55, .45);
    if (il && RM) { aX.x = aX.t = il.x; aY.x = aY.t = il.y; aS.x = aS.t = il.d; }   // reducir movimiento: sin viaje
    E.ov.classList.remove("on", "chat", "min"); AL.on = false; AL.min = true; AL.chat = false; E.scrim.style.opacity = ""; mcapPinta();
    if (AL.ses && AL.ses.chat) { try { AL.ses.chat(false); } catch (x) {} }
    alReposo([aX, aY, aS], function () {
      if (!AL.min) return;
      if (AL.aIsla) { islaAlma(); if (AL.enIsla) { E.core.classList.add("alma-live"); almaLoopOn(); return; } AL.aIsla = false; }
      hideCore(false); showStone(false); E.core.classList.add("alma-live"); almaLoopOn();
      if (ayuda) { var v = inward(st.anchor); phShow("Hacia el centro: Alma · hacia el borde: terminar", px.t + v[0] * 92, py.t + v[1] * 92, 3400); }
    });
  }

  /* ================= la rueda (Hub #1209 T6; docs/specs/roca-lenguaje-corporal.md §1) =================
     Fuera de una llamada, mantener presionada la roca (el botón o la piedra quieta del inicio de la app) abre la rueda con lo
     que este lugar y esta persona pueden abrir (rocaRuedaOpciones): con el dedo aún abajo, deslizar resalta y soltar abre;
     soltar en el centro o fuera cierra sin hacer nada; soltar sin moverse la deja abierta para tocar una opción. «Mover» entra
     al modo de arrastrar de hoy: el próximo toque arrastra la roca a uno de los puntos (los iPhone de ahora no miden la
     fuerza del dedo). Escape o tocar fuera la cierra; con reducir movimiento, sin animación; sin sonido; vibración corta solo
     donde ya existía (navigator.vibrate). En la app de iPhone la elección va a Swift por el puente de la página (alma:
     { accion: "rueda", que } · el navegador, almaRoca: { tipo: "rueda", que }) y la app abre directo la llamada con Claudio o
     Maricarmen, o el Modo Creator. En la web, Alma se abre aquí, Claudio va a su hilo (alma/claudio.html) y Creator a su
     página (alma/creator.html): la web no tiene llamada directa con ellos. Durante una llamada no hay rueda: mantener
     sigue minimizando (dónde iría la rueda en la llamada: por decidir, Juan). SANav.rocaRueda(abrir) para probarla. */
  var RUT = ROCA.rueda, RD = { on: false, dedo: false, de: "", g: null, sel: null, lejos: 0, x0: 0, y0: 0, mover: false, moverT: 0, el: null, gen: 0, tam: "", sp: null };
  function ruedaPrincipal() {
    var p = null; try { p = w.SASesion && w.SASesion.perfilRapido ? w.SASesion.perfilRapido() : null; } catch (x) {}
    var a = (p && p.apps) || {}; return Object.keys(a).some(function (k) { return a[k] === "admin_principal"; });
  }
  /* El puente de la app de iPhone (el mismo de siempre): la página del Hub habla con «alma»; la roca del navegador, con «almaRoca». */
  function ruedaPuente() {
    var m = null; try { m = w.webkit && w.webkit.messageHandlers; } catch (x) {}
    if (m && m.alma) return function (k) { try { m.alma.postMessage({ accion: "rueda", que: k }); return true; } catch (x) { return false; } };
    if (m && m.almaRoca) return function (k) { try { m.almaRoca.postMessage({ tipo: "rueda", que: k }); return true; } catch (x) { return false; } };
    return null;
  }
  function ruedaOpciones(de) {
    var c = cfg && cfg.rueda; if (c === false) return [];   // una página puede quitarla (rueda: false) o quitar opciones (rueda: { sin: [...] })
    var pu = !!ruedaPuente();
    return rocaRuedaOpciones({ alma: almaOk() || pu, app: pu, mover: de === "piedra" ? escSuelta() : true }, { principal: ruedaPrincipal(), sin: (c && c.sin) || [] }, RUT);
  }
  /* La posición de las 9 más cercana a un punto (la roca encajada en un cuadro o la piedra del inicio). */
  function ruedaAnclaDe(x, y) {
    var A = areaSegura(), b = "cc", bd = 1e9;
    ANCH.concat(["cc"]).forEach(function (a) { var q = rocaLugar(a, A, 60 * K()), dd = Math.hypot(q.x - x, q.y - y); if (dd < bd) { bd = dd; b = a; } });
    return b;
  }
  function ruedaDe() { return AL.esc && !AL.escBtn && AL.vis ? "piedra" : "boton"; }
  /* Abre la rueda. de: «boton» o «piedra»; punto: [x, y] del dedo que la abrió (sin punto: con el teclado o a mano). false si
     no salió (en una llamada, o con una sola opción: entonces quien llama hace lo de antes). */
  function ruedaAbre(de, punto) {
    if (!root || RD.on) return false;
    var ops = ruedaOpciones(de);
    if (rocaMantener(AL.on || AL.min, ops) !== "rueda") return false;
    var c, rr, an;
    if (de === "piedra") { c = stonePt(); rr = Math.max(0, aS.x) / 2; an = ruedaAnclaDe(c.x, c.y); }
    else { var fr = E.face.getBoundingClientRect(); c = { x: fr.left + fr.width / 2, y: fr.top + fr.height / 2 }; rr = fr.width / 2; an = hosted || dock.on ? ruedaAnclaDe(c.x, c.y) : st.anchor; }
    RD.g = rocaRuedaGeometria(an, ops, VW(), VH(), areaSegura(), { x: c.x, y: c.y, roca: rr }, RUT);
    RD.on = true; RD.de = de; RD.sel = null; RD.lejos = 0; RD.dedo = !!punto; RD.gen++; RD.tam = VW() + "x" + VH();
    if (punto) { RD.x0 = punto[0]; RD.y0 = punto[1]; }
    ruedaMoverFin();
    if (de === "boton") unCharge();
    var el = RD.el;
    if (!el) {
      el = RD.el = d.createElement("div"); el.className = "san-rueda"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
      el.setAttribute("aria-label", "Rueda de la roca: elige con quién hablar o mover la roca");
      el.addEventListener("keydown", ruedaTecla);
      el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    }
    if (el.parentNode !== root) root.appendChild(el);
    el.innerHTML = ""; el.hidden = false; el.classList.toggle("rm", !!RM); el.classList.remove("on");
    var velo = d.createElement("div"); velo.className = "san-ru-velo"; velo.setAttribute("aria-hidden", "true");
    velo.style.setProperty("--x", c.x.toFixed(1) + "px"); velo.style.setProperty("--y", c.y.toFixed(1) + "px"); velo.style.setProperty("--h", (rr + 6).toFixed(1) + "px");
    velo.addEventListener("click", function () { ruedaCierra(); });
    el.appendChild(velo);
    RD.g.puntos.forEach(function (p, i) {
      var o = RUT.opciones[p.k] || { nombre: p.k, signo: "·", color: "#B8B2AA" }, b = d.createElement("button");
      b.type = "button"; b.className = "san-ru-op"; b.dataset.k = p.k; b.setAttribute("aria-label", o.aria || o.nombre);
      b.style.left = c.x.toFixed(1) + "px"; b.style.top = c.y.toFixed(1) + "px"; b.style.setProperty("--c", o.color); b.style.transitionDelay = RM ? "0ms" : (i * 35) + "ms";   // sale de detrás de la roca (ruedaPinta la lleva a su punto)
      b.innerHTML = '<span class="san-ru-ic" aria-hidden="true">' + esc(o.signo) + '</span><span class="san-ru-n" aria-hidden="true">' + esc(o.nombre) + "</span>";
      b.addEventListener("click", function (e) { e.stopPropagation(); ruedaElige(p.k); });
      el.appendChild(b);
    });
    d.documentElement.classList.add("san-rueda-on");   // la roca del navegador de la app deja tocar toda la pantalla mientras está abierta
    ruedaResortes(el, c);
    if (RM) el.classList.add("on"); else requestAnimationFrame(function () { if (RD.on && RD.el === el) el.classList.add("on"); });
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
    if (!punto) ruedaFoco();   // con el teclado (o a mano): el foco en la primera opción
    return true;
  }
  function ruedaFoco() { var b = RD.el && RD.el.querySelector(".san-ru-op"); if (b) try { b.focus({ preventScroll: true }); } catch (x) {} }
  function ruedaMarca() {
    if (RD.el) RD.el.querySelectorAll(".san-ru-op").forEach(function (b) { b.classList.toggle("sel", b.dataset.k === RD.sel); });
    var R = RD.sp; if (R) R.L.forEach(function (sp, i) { var es = R.els[i] && R.els[i].dataset.k === RD.sel; sp.to(es ? 1 : 0, ruedaSeg(.38), es ? .55 : .9); });   // la elegida crece (A · Burbujas)
    ruedaLuz(RD.sel);
  }
  /* ── RUEDA A · BURBUJAS (Juan, 10-dic-2026, banco «Efectos»: «la rueda sale desde detrás de la roca, 70 ms como las
     esferas»). Las opciones salen de detrás de la roca igual que las esferas (fanEls en render): escalonadas 70 ms, resorte
     .9 / .78 y al llegar un vaivén .9 / .3; la resaltada crece (1 + .28) con su resorte .38 / .55 y su anillo; al cerrar
     vuelven escalonadas 40 ms (.55 / 1). La piedra del inicio se encoge y rebota al soltarlas (piedraPulso). Con las piezas
     únicas de la roca: los tiempos van al Ritmo de Alma (rocaMs, el reloj de rocaRitmo; ruedaSeg para la respuesta de un
     resorte), la opción resaltada tiñe el halo oficial (rocaHalo) y el brillo interno (rocaBrillo) con su color y al cerrar
     vuelven a su reposo (con una expresión puesta no los toca: la roca es de ella). Reducir movimiento: todo en su lugar. ── */
  /* Un empujón al resorte del tamaño de la piedra sin cambiar su destino (v: su velocidad, en tamaños por segundo; resp y
     amortiguación del resorte): crece (v > 0) o se encoge (v < 0) y vuelve sola, sin moverse. Quieta con «reducir movimiento». */
  function piedraPulso(v, resp, damp) {
    if (!root || !AL.esc || RM || !isFinite(aS.x) || aS.x <= 0) return false;
    aS.to(aS.t, resp, damp, aS.x * v); return true;
  }
  function ruedaSeg(seg) { return rocaMs(seg * 1000) / 1000; }
  function ruedaRocaEl() { return RD.de === "piedra" ? E.stone : E.face && E.face.querySelector(".san-rock"); }
  function ruedaLuz(k) {
    var el = ruedaRocaEl(); if (!el || CA.exK > 0) return;
    var o = k && RUT.opciones[k];
    if (o) { rocaHalo(el, "expresion", [o.color], .55, .2); rocaBrillo(el, o.color, .35, .15, rocaMs(180)); }
    else { rocaHalo(el, "expresion", null, 0, 0); rocaBrillo(el, null, 0, 0, rocaMs(240)); }
  }
  function ruedaSoltarResortes() {
    var R = RD.sp; if (!R) return; RD.sp = null;
    var l = R.P.concat(R.W, R.L); cancelPend(l); springs = springs.filter(function (x) { return l.indexOf(x) < 0; });
  }
  function ruedaResortes(el, c) {
    ruedaSoltarResortes();
    var g = RD.g, cc = g.ancla === "cc", mx = 0, my = 0;
    g.puntos.forEach(function (p) { var l = Math.hypot(p.x - c.x, p.y - c.y) || 1; mx += (p.x - c.x) / l; my += (p.y - c.y) / l; });
    var th = Math.atan2(my, mx), dif = function (a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); };
    var R = RD.sp = { els: [].slice.call(el.querySelectorAll(".san-ru-op")), pol: g.puntos.map(function (p) {
      var a = Math.atan2(p.y - c.y, p.x - c.x), a0 = cc ? a - .55 : th;   // la rueda completa gira un poco al salir; el abanico se abre desde su centro
      return { a0: a0, d: dif(a, a0), r: Math.hypot(p.x - c.x, p.y - c.y) };
    }) };
    R.P = R.pol.map(function () { return S(0); }); R.W = R.pol.map(function () { return S(0); }); R.L = R.pol.map(function () { return S(0); });
    if (RM) { R.P.forEach(function (sp) { sp.x = sp.t = 1; }); ruedaPinta(); return; }
    var v = .32 * .9 / ruedaSeg(.9);   // el mismo vaivén aunque el ritmo cambie la respuesta
    R.P.forEach(function (sp, j) { later(sp, 1, rocaMs(70 + j * 70), ruedaSeg(.9), .78); later(R.W[j], 0, rocaMs(70 + j * 70 + 430), ruedaSeg(.9), .3, v); });
    if (RD.de === "piedra") piedraPulso(-1.2 * .5 / ruedaSeg(.5), ruedaSeg(.5), .4);   // la piedra se encoge y rebota al soltar las opciones
    ruedaPinta();
  }
  function ruedaPinta() {
    var R = RD.sp; if (!R) return;
    R.els.forEach(function (b, i) {
      var pl = R.pol[i]; if (!pl) return;
      var q = R.P[i].x, u = clamp(q, 0, 1.2), ang = pl.a0 + pl.d * clamp(u * u * (3 - 2 * Math.min(u, 1)), 0, 1.1) + R.W[i].x, r = pl.r * q, sc = (.4 + .6 * q) * (1 + .28 * R.L[i].x);
      b.style.transform = "translate(" + (Math.cos(ang) * r).toFixed(1) + "px," + (Math.sin(ang) * r).toFixed(1) + "px) translate(-50%,-24px) scale(" + sc.toFixed(3) + ")";
      b.style.opacity = clamp(q * 1.5 - .2, 0, 1).toFixed(3);
    });
  }
  function ruedaMueve(x, y) {
    if (!RD.on) return;
    RD.lejos = Math.max(RD.lejos, Math.hypot(x - RD.x0, y - RD.y0));
    var k = rocaRuedaElige(RD.g, x, y, RUT);
    if (k !== RD.sel) { RD.sel = k; ruedaMarca(); if (k && navigator.vibrate) try { navigator.vibrate(4); } catch (e) {} }
  }
  /* Soltó el dedo: sin moverse, la rueda queda abierta para tocar; si no, abre lo resaltado (o nada en el centro o fuera). */
  function ruedaSuelta(cancel) {
    if (!RD.on) return; RD.dedo = false;
    if (cancel) { ruedaCierra(); return; }
    if (RD.lejos < 12) { ruedaFoco(); return; }
    var k = RD.sel; ruedaCierra(); if (k) ruedaHaz(k);
  }
  function ruedaElige(k) { if (!RD.on) return; ruedaCierra(); ruedaHaz(k); }
  function ruedaCierra(foco) {
    if (!RD.on) return; RD.on = false; RD.dedo = false; RD.sel = null;
    d.documentElement.classList.remove("san-rueda-on");
    var el = RD.el, g = ++RD.gen, R = RD.sp, n = R ? R.P.length : 0;
    ruedaLuz(null);
    if (R && !RM) { R.P.forEach(function (sp, j) { R.W[j].to(0, ruedaSeg(.3), 1, 0); later(sp, 0, rocaMs((n - 1 - j) * 40), ruedaSeg(.55), 1); }); R.L.forEach(function (sp) { sp.to(0, ruedaSeg(.3), 1); }); }   // vuelven detrás de la roca
    if (el) { el.classList.remove("on"); setTimeout(function () { if (!RD.on && RD.gen === g) { ruedaSoltarResortes(); el.hidden = true; el.innerHTML = ""; } }, RM ? 0 : rocaMs((n - 1) * 40 + 480)); }
    if (foco && RD.de === "boton" && E.face) try { E.face.focus({ preventScroll: true }); } catch (x) {}
  }
  function ruedaTecla(e) {
    var bs = Array.prototype.slice.call(RD.el.querySelectorAll(".san-ru-op")), i = bs.indexOf(d.activeElement);
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); ruedaCierra(true); return; }
    var paso = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (paso && bs.length) { e.preventDefault(); bs[(i + paso + bs.length) % bs.length].focus(); }
    else if (e.key === "Tab" && bs.length) { e.preventDefault(); bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); }   // el foco no sale de la rueda
  }
  /* Lo que abre cada opción. Alma: aquí mismo (como tocarla) o, sin voz en la página, la app. Claudio, Maricarmen y Creator:
     en la app, directo por el puente (sin pasar por Alma); en la web, sus páginas. */
  function ruedaHaz(k) {
    activity();
    if (k === "mover") { ruedaMover(); return true; }
    var pu = ruedaPuente();
    if (k === "alma") {
      if (almaOk()) { if (AL.esc) { if (AL.escBtn) { escena(AL.escO); try { cfg.alVolver && cfg.alVolver(); } catch (x) {} } escActivar(false); } else almaOpen(); return true; }
      return pu ? pu("alma") : false;
    }
    if (pu) return pu(k);
    if (k === "claudio") { irA(HUB + "/alma/claudio.html", false); return true; }
    if (k === "creator") { irA(HUB + "/alma/creator.html", false); return true; }
    return false;
  }
  /* Mover: los puntos se ven y el próximo toque arrastra la roca (sin esperar); a los 6 s sin tocarla, se olvida. */
  function ruedaMover() {
    RD.mover = true; clearTimeout(RD.moverT);
    E.dots.classList.add("on");
    var g = RD.g, A = areaSegura(), dx = (A.l + A.r) / 2 - g.c.x, dy = (A.t + A.b) / 2 - g.c.y, l = Math.hypot(dx, dy) || 1;
    phShow("Arrastra la roca a uno de los puntos", g.c.x + dx / l * 96, g.c.y + dy / l * 96, 3200);
    RD.moverT = setTimeout(ruedaMoverFin, 6000);
  }
  function ruedaMoverFin() { if (!RD.mover) return; RD.mover = false; clearTimeout(RD.moverT); if (!dragging && !stoneDrag && E.dots) E.dots.classList.remove("on"); }
  /* Mantener presionado el botón: la rueda o, en la llamada (o con una sola opción), mover como siempre. */
  function mantener() {
    lpT = null;
    if (!downAt || moved) return;
    if (ruedaAbre("boton", downAt)) return;
    startDrag();
  }
  /* Mantener presionada la piedra: quieta en el inicio, la rueda; en la llamada, minimizar como siempre. */
  function piedraMantener() {
    if (!sDown) return;
    if (AL.esc && !AL.on && !AL.chat && ruedaAbre("piedra", [sDown[0], sDown[1]])) return;
    if (!AL.esc || escSuelta()) startStoneDrag();
  }

  /* ================= portal =================
     SANav.portal("out", { texto }) → la piedra sale del botón, sube y crece hasta cubrir la pantalla (como si Alma te
     llevara a otro lado). Resuelve con una función para deshacerlo si al final no se salió de la página.
     SANav.portal("in", { texto }) → la pantalla empieza cubierta por la piedra y Alma vuelve a su lugar en el botón.
     o.desde / o.hacia = { x, y, s } (s = diámetro / 140): de dónde sale la piedra y adónde vuelve, si no es el botón
     (p. ej. el video del tutorial termina la transición donde está la piedra dentro del video). */
  var PB = 140;
  function portalPt() {
    if (root && !root.hidden && E.face) { var r = E.face.getBoundingClientRect(); if (r.width > 4) return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width / PB }; }
    var p = anchorPt(st.anchor || "bc", true); return { x: p.x, y: p.y, s: 74 * K() / PB };
  }
  function portal(dir, o) {
    o = o || {};
    if (!d.getElementById("sa-nav-css")) { var cs = d.createElement("style"); cs.id = "sa-nav-css"; cs.textContent = CSS; d.head.appendChild(cs); }
    /* blanco: la piedra se vuelve del color de la página (cambio de app: el blanco de carga del navegador queda «pintado» por Alma) */
    var bl = !!o.blanco, fondo = o.fondo || (bl ? (function () { try { var c = getComputedStyle(d.body).backgroundColor; return c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c) ? c : "#FAFAFA"; } catch (e) { return "#FAFAFA"; } })() : "");
    var DO = o.rapido ? 760 : 1150, DI = o.rapido ? 900 : 1250;
    portalBarrer(true);   // nunca dos piedras: si quedó un portal anterior (animación que el teléfono pausó), se quita
    var pv = d.createElement("div"); pv.className = "san-scope san-portal"; pv.setAttribute("aria-hidden", "true"); pv._t = Date.now(); pv._dir = dir;
    pv.innerHTML = piedraHTML("san-rock san-pp", "", '<div class="san-pw"></div>') + '<div class="san-pcap"></div>';
    /* De llegada solo se mira: la pantalla de abajo ya está lista, así que los toques pasan (#1216: si el teléfono
       tardaba en terminar la animación, la piedra tapaba Ajustes, Compañero y Archivos del inicio). La de salida sí los
       detiene, porque la página se está yendo. */
    if (dir === "in") pv.style.pointerEvents = "none";
    d.body.appendChild(pv);
    var rk = pv.firstChild, li = rk.querySelector(".san-st-lit"), lf = (tengo0() ? Math.min(1.2, litFace()) : .12) * LUZ_OP, lp = MAT.luz.portal * LUZ_OP, sp = rk.querySelector(".san-st-spark"), pw = rk.querySelector(".san-pw"), gl = rk.querySelector(".san-st-glow"), cap = pv.lastChild; cap.textContent = o.texto || "";
    if (bl) pw.style.background = fondo;
    var b = portalPt(), bI = o.hacia || b, bO = o.desde || b, cx = VW() / 2, cy = VH() * .45, sC = Math.hypot(VW(), VH()) * 1.2 / PB;
    var T = function (x, y, k) { return "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) scale(" + k.toFixed(4) + ")"; };
    var tengo = !!(root && E.face); if (tengo) hideCore(true);
    /* al terminar, el botón vuelve; si mientras tanto se abrió Alma (la piedra está a la vista), se queda escondido: nunca dos rocas */
    var fin = function () { if (pv._fin === null) return; pv._fin = null; if (pv.parentNode) pv.remove(); if (tengo && root) { if (!AL.vis) { hideCore(false); surge(); } } };
    pv._fin = fin;
    /* Red de seguridad: si el navegador pausó la animación (pestaña en segundo plano, iPhone bloqueado) y nunca terminó,
       la piedra del portal se queda pegada encima del botón y se ven dos. Al llegar, se quita sola. */
    if (dir === "in") setTimeout(fin, DI + (o.espera != null ? o.espera : 450) + 900);
    var recibir = function (ok, espera) {
      if (RM || !rk.animate) { pv.animate ? pv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260 }).onfinish = function () { fin(); ok(); } : (fin(), ok()); return; }
      setTimeout(function () {
        cap.animate([{ opacity: +getComputedStyle(cap).opacity }, { opacity: 0 }], { duration: 260, fill: "forwards" });
        sp.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], { duration: DI, fill: "forwards" });
        li.animate([{ opacity: lp }, { opacity: lp, offset: .5 }, { opacity: lf }], { duration: DI, fill: "forwards", easing: "cubic-bezier(.4,0,.2,1)" });
        if (bl) { pw.animate([{ opacity: 1 }, { opacity: 1, offset: .3 }, { opacity: 0, offset: .82 }, { opacity: 0 }], { duration: DI, fill: "forwards" });
          gl.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: DI, fill: "forwards" }); }
        var a = rk.animate([
          { transform: T(cx, cy, sC) },
          { transform: T(cx, cy, bI.s * 2.3), offset: .45, easing: "cubic-bezier(.4,0,.2,1)" },
          { transform: T(bI.x, bI.y - 12, bI.s * 1.1), offset: .8, easing: "cubic-bezier(.3,0,.2,1)" },
          { transform: T(bI.x, bI.y + 2, bI.s * .95), offset: .91 },
          { transform: T(bI.x, bI.y, bI.s) }
        ], { duration: DI, fill: "forwards", easing: "linear" });
        a.onfinish = function () { fin(); ok(); };
      }, espera);
    };
    return new Promise(function (ok) {
      if (dir === "in") {
        rk.style.transform = T(cx, cy, sC); sp.style.opacity = 0; if (o.texto) cap.style.opacity = 1;
        if (bl) { pw.style.opacity = 1; gl.style.opacity = 0; }
        recibir(ok, o.espera != null ? o.espera : 450); return;
      }
      var deshacer = function () { return new Promise(function (ok2) { recibir(ok2, 0); }); };
      if (RM || !rk.animate) { rk.style.transform = T(cx, cy, sC); if (bl) pw.style.opacity = 1; cap.style.opacity = o.texto ? 1 : 0; pv.animate && pv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); setTimeout(function () { ok(deshacer); }, 240); return; }
      sp.animate([{ opacity: 1 }, { opacity: 1, offset: .45 }, { opacity: 0 }], { duration: DO, fill: "forwards" });
      li.animate([{ opacity: lf }, { opacity: lp, offset: .35 }, { opacity: lp }], { duration: DO, fill: "forwards", easing: "cubic-bezier(.4,0,.2,1)" });
      if (bl) { pw.animate([{ opacity: 0 }, { opacity: 0, offset: .38 }, { opacity: 1, offset: .9 }, { opacity: 1 }], { duration: DO, fill: "forwards" });
        gl.animate([{ opacity: 1 }, { opacity: 1, offset: .4 }, { opacity: 0, offset: .85 }, { opacity: 0 }], { duration: DO, fill: "forwards" }); }
      var a = rk.animate([
        { transform: T(bO.x, bO.y, bO.s) },
        { transform: T(bO.x, bO.y + 4, bO.s * .86), offset: .1 },
        { transform: T(bO.x, bO.y - 16, bO.s * 1.18), offset: .24, easing: "cubic-bezier(.3,0,.2,1)" },
        { transform: T(cx, cy, bO.s * 2.2), offset: .56, easing: "cubic-bezier(.6,0,.85,.3)" },
        { transform: T(cx, cy, sC) }
      ], { duration: DO, fill: "forwards", easing: "linear" });
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (x) {}
      a.onfinish = function () {
        if (!o.texto) { ok(deshacer); return; }
        cap.animate([{ opacity: 0, transform: "translate(-50%,-40%)" }, { opacity: 1, transform: "translate(-50%,-50%)" }], { duration: 380, fill: "forwards", easing: "cubic-bezier(.2,.8,.2,1)" });
        setTimeout(function () { ok(deshacer); }, 420);
      };
    });
  }
  /* Cambio de app (Hub → Epi, Epi → Hub…): Alma pinta la pantalla del color de la página y se va; la otra app la recibe
     en la MISMA posición (#sa_portal=<posición>) y Alma vuelve al botón destapando la pantalla nueva. */
  function tengo0() { return !!(root && E.face); }
  /* Quita portales que quedaron colgados. todos = también los de salida (al volver con «atrás» o crear uno nuevo). */
  function portalBarrer(todos, edad) {
    var L = d.querySelectorAll(".san-portal"), ahora = Date.now();
    for (var i = 0; i < L.length; i++) {
      var pv = L[i];
      if (!todos && pv._dir !== "in") continue;
      if (edad && ahora - (pv._t || 0) < edad) continue;
      if (typeof pv._fin === "function") pv._fin(); else pv.remove();
    }
    if (!d.querySelector(".san-portal") && root && E.face) hideCore(false);
  }
  d.addEventListener("visibilitychange", function () { if (!d.hidden) setTimeout(function () { portalBarrer(false, 2500); }, 300); });
  /* Volver con «atrás»: el portal de salida se deshace solo (irA); si su animación no terminó, se quita igual. */
  w.addEventListener("pageshow", function (e) { if (e.persisted) setTimeout(function () { portalBarrer(true, 2000); }, 2500); });
  function irA(url, nueva) {
    var u = String(url || ""); if (!u) return;
    u += (u.indexOf("#") >= 0 ? "&" : "#") + "sa_portal=" + (st.anchor || "bc");
    if (nueva) { var win = null; try { win = w.open(u, "_blank"); } catch (e) {} if (win) return; }
    if (RM) { location.href = u; return; }
    portal("out", { blanco: true, rapido: true }).then(function (deshacer) {
      w.addEventListener("pageshow", function (e) { if (e.persisted) deshacer(); }, { once: true });   // volvió con «atrás»
      location.href = u;
    });
  }
  /* Llegada: la pantalla empieza del color de la página y Alma la destapa en cuanto el menú se monta. */
  function llegadaFin() { var h = d.documentElement; if (!h.classList.contains("san-llegando")) return; h.classList.add("san-fin"); setTimeout(function () { h.classList.remove("san-llegando", "san-fin"); }, 420); }
  function llegada() {
    if (!LLEGADA) return; var a = LLEGADA.a; LLEGADA = null;
    if (!root || root.hidden || RM) { llegadaFin(); return; }
    portal("in", { blanco: true, rapido: true, espera: 140 });
    requestAnimationFrame(function () { d.documentElement.classList.remove("san-llegando", "san-fin"); });
  }

  /* ================= API ================= */
  /* Ver una tarjeta en su hoja: tipo "pend" o "noti", ya filtrada en su esfera, abierta y a la vista */
  function verTarjeta(tipo, id, area) {
    if (!E.ov) return;
    var un = notiUnida();
    if (tipo === "noti" && un) { AL.notiFiltro = area || null; pendDesdeBoton("noti"); }
    else if (tipo === "noti") { AL.notiFiltro = area || null; if (E.ov.classList.contains("pend")) pendAbrir(false); notiAbrir(true); }
    else { AL.pendFiltro = area || null; if (E.ov.classList.contains("noti")) notiAbrir(false); pendDesdeBoton(un ? "si" : ""); }
    /* Pendientes v2: lo que pide tu sí se abre con su contexto (pvDecidir); una notificación, abierta en Tareas › Leer */
    if (AL.pendData && un && tipo !== "noti" && (AL.pend || []).some(function (q) { return String(q.id) === String(id); })) { PV.dec = String(id); pendLista(); return; }
    if (AL.pendData && un && tipo === "noti") { PV.vista = "tareas"; PV.abierto = String(id); pendLista(); }
    setTimeout(function () {
      var l = E.ov.querySelector(tipo === "noti" && !un ? ".san-noti-l" : ".san-pend:not(.san-noti) .san-pend-l"), c = null;
      Array.prototype.some.call(l.querySelectorAll("[data-id]"), function (x) { if (x.getAttribute("data-id") === String(id)) { c = x; return true; } });
      if (!c) return;
      c.classList.add("abierta", "san-visto"); try { c.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
      setTimeout(function () { c.classList.remove("san-visto"); }, 2400);
    }, 120);
  }
  /* Abre el Chat con Alma en una esfera («Abrir el chat» de una pregunta sin responder en Pendientes, #334).
     En el Hub: su Chat con Alma con el filtro (?conv=op:<correo>&esfera=…). En la app: el chat de la roca, filtrado y
     con esa esfera pedida al servidor. Donde no hay chat único, abre «Alma aquí» filtrado (o.url). */
  function chatEn(o) {
    o = o || {}; var e = String(o.esfera || "");
    if (cfg && cfg.app === "hub" && o.conv) {
      var u = convUrl(o.conv, { raiz: true, esfera: e });
      if (E.ov && E.ov.classList.contains("pend")) pendAbrir(false);
      try { w.dispatchEvent(new CustomEvent("sa-push-click", { detail: u })); } catch (x) {} return true;
    }
    if (!E.ov || !AL.esc || !chatServidor()) { if (o.url) w.open(o.url, "_blank", "noopener"); return false; }
    if (E.ov.classList.contains("pend")) pendAbrir(false);
    if (E.ov.classList.contains("noti")) notiAbrir(false);
    if (!AL.on) escActivar(true); else if (!AL.chat) almaChat(true);
    E.orb = o.texto && o.orbita ? { id: String(o.orbita).slice(0, 90), texto: String(o.texto).trim(), t: Date.now() } : null;   // con su id (#583 T1)
    if (o.orbita && o.texto) { var mq = String(o.texto).match(/«([^»]{2,120})»/); if (mq) fijPoner({ texto: mq[1], tipo: "pedido" }); }   // el pedido en órbita queda fijado arriba
    chatPintar(function () { if (E.u) E.u.filtro(e, true); if (o.texto) chatEnviar(o.texto); });   // o.texto: lo pregunta ya (un anillo en órbita del inicio)
    return true;
  }
  /* La app de iPhone manda aquí el nivel de la voz de Alma cuando dice un aviso fuera de la llamada (alma-app Puente →
     AlmaVozFuera(v); también SANav.vozFuera). Ver vozFuera arriba (Hub #1308). */
  w.AlmaVozFuera = vozFuera;
  w.SANav = {
    convUrl: convUrl,
    vozFuera: vozFuera,
    /* Abre el Chat con Alma filtrado en una esfera: SANav.chat({ esfera: "Finanzas" }) (también para la app nativa).
       Con texto, además se lo manda a Alma: SANav.chat({ texto: "¿Qué pasó con «X»?", orbita: "mp…" }) (al tocar un pedido en
       órbita o su notificación en la app de iPhone; orbita: su id, para que vaya a su tema con el estado ya cargado, #583). */
    chat: function (o) { return root ? chatEn(o) : false; },
    /* Un archivo para Alma (Juan, 18-nov-2026): abre el chat y lo deja cargado hasta el próximo mensaje. archivo: un File
       (soltarlo, elegirlo) o { nombre, mime, data } en base64 (la app: «Compartir» o «Abrir en Alma»). Con { texto, archivo }
       (la Carpeta de archivos: ya leído) solo lo deja cargado. */
    adjuntar: function (x) {
      if (!root || !x || !chatEn({})) return false;
      if (x.error) { var er = String(x.error).slice(0, 200); setTimeout(function () { adjNota(er); }, 300); return true; }   // la app: lo que no sirve se dice aquí
      if (x.texto) { adjYaLeido(x); return true; }
      if (!(x instanceof Blob) && x.data) {
        try { var bin = atob(String(x.data).replace(/^data:[^,]*,/, "")), u8 = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) u8[k] = bin.charCodeAt(k); x = new File([u8], x.nombre || "archivo", { type: x.mime || "" }); }
        catch (e) { return false; }
      }
      setTimeout(function () { adjCargar(x); }, 60); return true;
    },
    /* la barra de avisos del inicio: los datos de Pendientes y Notificaciones, una tarjeta con sus botones y abrirla en su hoja */
    datos: function () { return { pend: AL.pendData, noti: AL.notiData }; },
    tarjeta: function (p, tag) { var c = pendTarjeta(p, tag || ""); c.classList.add("abierta"); return c; },
    /* Markdown sencillo → nodos (sin HTML): SANav.md("- uno\n- dos") */
    md: function (t) { return mdNodos(t); },
    ver: verTarjeta,
    /* Abrir Pendientes desde la página (la barra del inicio): tab «si», «pruebas», «reportes» o «noti»; sin tab, como el botón */
    pendientes: function (tab) { if (!E.ov) return false; pendDesdeBoton(tab || ""); return true; },
    /* El enlace directo a una prueba (alma/inicio.html?prueba=<id>; Plataforma de pruebas, 4-dic-2026): abre ESA prueba,
       directo, sin pasar por el Centro de mando ni la lista de Pruebas (Juan, 11-dic-2026: «que sea un link directo al
       prototipo… ninguna pantalla de por medio»). Espera el historial solo para saber su estado (probar o ver) y su
       proyecto; al cerrarla se vuelve a donde estabas. id: pr:<proyecto> · pv:<prueba visual> · <proyecto>. */
    prueba: function (id) {
      if (!phHay() || !id) return false; PV.irA = String(id);
      if (AL.prHist && AL.prHist.ok && !AL.prHist.copia) phIrA(); else prHistCargar(true);
      return true;
    },
    /* La roca de Alma sin voz, respiración ni gelatina: centro y diámetro (px) a los que va. Las órbitas del inicio la usan
       para no seguir el pulso de la voz. null si la roca no está a la vista. */
    piedra: function () { if (!(root && E.stone && AL.vis && isFinite(aS.x))) return null; var sp = stonePt(); return { x: sp.x, y: sp.y, s: aS.x }; },
    /* Pulso de tamaño en su sitio (inicio de la app, #831; Juan, 18-nov-2026: «aumenta su tamaño y lo vuelve a reducir»):
       algo se escondió en la roca. Un empujón al resorte del tamaño (el mismo de la escena, .7 / .72) sin cambiar su
       destino: crece ~f (7 %) en ~120 ms y vuelve solo, sin moverse. Quieta con «reducir movimiento». */
    pulso: function (f) { return piedraPulso((f || RS.comio[2]) * (2 * Math.PI / RS.comio[0]) * 2.2, RS.comio[0], RS.comio[1]); },
    /* UNA ROCA en otra pantalla (Health, Respira, conectar el anillo): la misma piedra, de un tamaño con nombre
       (ROCA.tamanos: salud, lista, bandeja, portal…), dentro de el. SANav.roca(el, { tam: "salud" }) → la piedra (respira
       sola, con el halo que respira; quien la agrande o la mueva usa transform en el, no en ella). { d: 150 } sigue sirviendo.
       Lleva el logo (con { hace: true } también: la piedra nunca lleva el destello, Juan 4-dic-2026). */
    roca: function (el, o) {
      if (!el) return null;
      if (!d.getElementById("sa-nav-css")) { var cs = d.createElement("style"); cs.id = "sa-nav-css"; cs.textContent = CSS; d.head.appendChild(cs); }
      var tv = o && RT[o.tam], tm = typeof tv === "number" ? tv : tv && tv.min ? tv.min : +(o && o.d) || RT.salud;   // «inicio» es un rango: su tamaño de entrada
      var dm = Math.max(SO.min_d, Math.min(SO.max_d, Math.round(tm)));
      el.classList.add("san-scope"); el.classList.toggle("san-hace", !!(o && o.hace)); el.innerHTML = piedraHTML("san-rock san-rs", ' aria-hidden="true" style="--d:' + dm + 'px"', "");
      var rs = el.firstChild;
      if (CT && CT.robot) { rs.classList.add("san-cara"); SUELTAS.push({ el: rs, txt: {} }); ojosPaso(); }   // la cara de siempre (Una sola cara)
      return rs;
    },
    /* Una página del equipo sin menú propio (proyectos, agentes, Claudio…): la roca de siempre, para que nunca falte (Una
       sola roca, #1067; en la app, el Navegador esconde la roca nativa en las páginas de Spacio AM porque espera esta). Solo
       en la ventana de arriba (dentro de un marco la roca es la de la página de afuera) y solo si la página no montó la suya. */
    /* La roca siempre visible: tope = el z-index más alto que puede usar una página (sus hojas, avisos y velos van debajo:
       z-index: var(--sa-capa-tope) o menos); roca = la capa de la roca cuando algo la tapaba; vuelo = la capa de lo que cae
       o la roca lleva (js/alma-fisica.js), justo debajo de la escena de la roca. */
    capa: function () { return { tope: CAPA.tope, roca: CAPA.z + 3, vuelo: CAPA.base + 9 }; },
    /* Alma vive en la isla de la app (Decisión 059): en alma-app, fuera del inicio (páginas del Hub en el navegador de la app:
       lectura, el Tablero, cualquiera), Alma vive en la isla nativa (Alma/AlmaEnIslaReglas.swift) y el botón roca de la
       página no se ve: una sola roca. SANav.enIsla(true) lo esconde, false lo devuelve. Una llamada que se abre aquí se ve
       como siempre (la piedra de la llamada no es el botón). */
    enIsla: function (on) { if (!root) return false; root.classList.toggle("san-isla-app", !!on); if (on) { slotPull(); ptsCache = null; } return true; },
    /* Los resortes de la roca (ds/tokens/roca.json › resortes: [respuesta s, amortiguación]): lo que nace de ella (la esfera de
       encargo, js/sa-esfera.js) se mueve con estos mismos números, nunca con otros. */
    resortes: function () { return JSON.parse(JSON.stringify(ROCA.resortes)); },
    /* Para las revisiones y los bots: si algo la tapa, si es una hoja (entonces se fue a una esquina) y cuál. */
    tapada: function () { var el = rocaEl(), r = el && el.getBoundingClientRect(); return { on: TP.on, hoja: TP.hoja, lugar: TP.a, encima: !!(root && root.classList.contains("san-encima")), roca: r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, d: r.width, tam: el === E.stone ? aS.x : faceD() } : null }; },
    pagina: function (o) {
      if (root) return false;
      try { if (w.top !== w) return false; } catch (e) { return false; }
      var go = function () { if (!root && d.body) w.SANav.mount(Object.assign({ app: "alma", home: { k: "alma", l: "Alma" }, apps: [], items: [], alma: null, tutoriales: false, bienvenida: false, libre: true }, o || {})); };
      if (d.body) go(); else d.addEventListener("DOMContentLoaded", go);
      return true;
    },
    mount: function (c) {
      if (root) { this.update(c); return; }
      /* Una sola piedra por página: si otro script dejó un menú montado, se quita antes de construir el nuevo. */
      var viejos = d.querySelectorAll("#sa-nav-root"); for (var vi = 0; vi < viejos.length; vi++) viejos[vi].remove();
      cfg = Object.assign({ items: [], current: c && c.home ? c.home.k : "" }, c);
      build(); avisoAplica();   // un aviso pedido antes de montar se ve al montar
      /* posición: la que el usuario eligió (mantener y mover) o la inicial de la app (abajo al centro por defecto) */
      var sv = getCk("sa_nav_pos"); st.anchor = sv && ANCH.indexOf(sv) >= 0 ? sv : (cfg.pos && ANCH.indexOf(cfg.pos) >= 0 ? cfg.pos : "bc");
      if (cfg.posFija && ANCH.indexOf(cfg.posFija) >= 0) st.anchor = cfg.posFija;   // un lugar propio (navegador de la app)
      if (LLEGADA && ANCH.indexOf(LLEGADA.a) >= 0) { st.anchor = LLEGADA.a; setCk("sa_nav_pos", st.anchor); }   // donde estaba en la otra app
      /* Abrir una app de Spacio AM: abajo al centro y con las opciones (abrirAlEntrar), sin importar la posición guardada.
         Si la persona la mueve, se respeta mientras siga en esta app (la cookie ya dice «bc» para sus otras páginas). */
      var nav0 = null; try { nav0 = performance.getEntriesByType("navigation")[0]; } catch (e) {}
      var previa = null; try { previa = sessionStorage.getItem("sa_nav_app"); sessionStorage.setItem("sa_nav_app", cfg.app); } catch (e) {}
      entrada = spacio() && saNavAbre(nav0 && nav0.type, d.referrer, location.origin, previa, cfg.app);
      if (entrada && !(cfg.posFija && ANCH.indexOf(cfg.posFija) >= 0)) { st.anchor = "bc"; setCk("sa_nav_pos", "bc"); }
      try { var ss = JSON.parse(sessionStorage.getItem("sa_nav_state") || "null"); if (ss && ss.S === 2 && Date.now() - ss.t < IDLE_MS) st.S = 2; } catch (e) {}
      var p0 = anchorPt(st.anchor); px = S(p0.x, true); py = S(p0.y, true); arm = [S(0, true), S(0, true)]; barS = S(1); zoom = S(K()); pullS = S(0, true);
      arms = armsFor(st.anchor);
      loadAllowed(); buildItems(); buildFan("apps"); placeScrim(); placeDots();
      if (cfg.hidden) root.hidden = true;
      if (cfg.tint) setTint(cfg.tint);
      w.addEventListener("resize", onResize); d.addEventListener("keydown", onKey); dockWatch(); anilloBind();
      /* Safari esconde y muestra sus barras al hacer scroll sin avisar con resize: se reacomoda con el visor visible. */
      if (w.visualViewport) { w.visualViewport.addEventListener("resize", onVV); w.visualViewport.addEventListener("scroll", onVV); }
      /* en la app de inicio de iPhone el alto real llega tarde: se recoloca al cargar */
      w.addEventListener("load", onResize); setTimeout(onResize, 400); setTimeout(onResize, 1200); setTimeout(onResize, 2600);
      if (cfg.libre) { libreHasta = Date.now() + 4500; [0, 400, 1200, 2600].forEach(function (ms) { setTimeout(dockSchedule, ms); }); }
      var s0 = st.S; st.S = 1; applyState(1); if (s0 === 2) setS(2);
      abrirAlEntrar();
      render(); kick();
      if (LLEGADA) requestAnimationFrame(llegada);
      setTimeout(showHint, 1200);
      bienvenida();
    },
    update: function (c) {
      if (!root) { this.mount(c); return; }
      var rebuild = c.items && JSON.stringify(c.items) !== JSON.stringify(cfg.items);
      Object.assign(cfg, c);
      if (E.ov) fotoUsar(c);
      /* los botones de Pendientes y Notificaciones aparecen al instante, sin esperar a los datos; el conteo llega después y, si no hay nada, Pendientes se esconde */
      if (E.ov) { if (c.pendientes && !AL.pendCargado && E.pb) E.pb.hidden = false; if (c.notificaciones) { var nbx = E.ov.querySelector('[data-a="noti"]'); if (nbx) nbx.hidden = notiUnida(); } }   // con Pendientes, nunca suelto (ni un momento: la Carpeta se ubica junto a él)
      if (c.pendientes && E.ov) setTimeout(pendCargar, 0);   // nada en fila (ds/velocidad.md, regla 7)
      if (c.notificaciones && E.ov) setTimeout(notiCargar, 0);
      if (c.apps) allowed = c.apps.slice();
      if (c.appBadges && st.fan === "apps" && st.S !== 3 && st.S !== 4 && JSON.stringify(c.appBadges) !== root._ab) { root._ab = JSON.stringify(c.appBadges); buildFan("apps"); }
      if ("tint" in c) setTint(c.tint);
      if ("hidden" in c) { root.hidden = !!c.hidden; if (c.hidden && st.S !== 1) setS(1); if (!c.hidden) bienvenida(); else tutBoton(false); }
      if (rebuild) { buildItems(); if (st.fan === "more") buildFan("more"); applyState(0); }
      else markCurrent();
      setCoreLbl();
      abrirAlEntrar();   // la primera vez que se ve (el Hub monta escondido mientras carga)
    },
    /* Abre a Alma al centro desde la app (un botón de la pantalla), igual que deslizar el botón hacia el centro. */
    alma: function () { if (!root || root.hidden || !almaOk()) return false; if (AL.esc) { escActivar(false); return true; } almaOpen(); return true; },
    /* El inicio libre (Alma quieta en su reposo): la misma verdad que aparta la barra del inicio (html.san-ocupada).
       SANav.liberar([x, y]): true si está libre (o la devolvió a su reposo porque ya había colgado); si no, lo dice ahí. */
    libre: function () { return libre(); },
    liberar: function (p) { return liberar(p); },
    /* Inicio de la app de Alma: la piedra grande al centro (quieta hasta tocarla) en vez del menú.
       Devuelve { x, y, s } de la piedra, para SANav.portal("in", { hacia }). */
    escena: function (o) { return escena(o); },
    casa: function (fn) { CASA.fn = typeof fn === "function" ? fn : null; },   // la casa de Alma que da la página (el inicio acostado, Decisión 037)
    giro: function () { return ROCA.giro || null; },   // los números del Giro (ds/tokens/roca.json: el margen de inclinación)
    /* El Giro de la barra del inicio en casa (Decisión 034 (docs/decisiones/034-giro-del-menu.md)): la barra se guarda en su
       botón Tablero y es él quien viaja a su nueva esquina (la roca grande del inicio se queda en su lugar: por los bordes se
       saldría de la pantalla). El mismo sorteo que la roca (rocaGiroCamino con GIRO.antes: nunca el mismo dos idas seguidas;
       o.vuelta, de horizontal a vertical, repite el de la ida) y el mismo dibujo (rocaSiestaCamino), de A a B para algo de
       radio R. → { camino, ms (con el ritmo de la roca), f(u 0…1) → { x, y, sx, sy } } */
    giroCamino: function (o, A, B, R) {
      if (!ST || !A || !B) return null;
      var cam = rocaGiroCamino(GIRO.antes, ST, Math.random, !!(o && o.vuelta)); GIRO.antes = cam;
      var G = ROCA.giro || {}, Ar = areaPared(), r = Math.max(8, +R || 24), g = { l: Ar.l + r, t: Ar.t + r, r: Math.max(Ar.l + r + 1, Ar.r - r), b: Math.max(Ar.t + r + 1, Ar.b - r), R: r, c: 1 };
      var k = rocaSiestaCamino(cam, { x: A.x, y: A.y }, { x: B.x, y: B.y }, g, ST, Math.random() < .5 ? -1 : 1);
      return { camino: cam, ms: rocaMs(clamp(k.ms, G.min_ms || 0, G.max_ms || k.ms)), f: k.f };
    },
    /* La siesta de Alma (ROCA.siesta): SANav.siesta() → { escena, invitado, n, prox_s, pulso, puede, roca }. Para el banco
       de prueba: { probar: { invitado, escena, variante, espejo } } la hace ya (si la roca puede), { siguiente: true } hace
       la que toca hoy, { hoy: true } trae el orden del día, { geo: true } por dónde puede ir, { rapido: 10 } divide las esperas, { despertar: true } la corta
       como un toque. roca: dónde va y su radio (los botones del inicio se apartan, menos los de la escena: ignora;
       js/alma-fisica.js). */
    siesta: function (o) {
      o = o || {}; var hecho = null;
      if (o.rapido > 0) { SI.rapido = +o.rapido; siestaReloj(SI.n); }
      if (o.despertar) siestaActividad();
      if ((o.probar || o.siguiente) && ST && siestaPuede()) {
        siestaCorta(); siestaCorteYa();
        if (o.siguiente) { for (var k = 0; k < 6 && !hecho; k++) { var e0 = siestaSiguiente(); if (siestaEmpieza(e0)) hecho = e0; } }
        else {
          var I = ST.invitados[o.probar.invitado], E = I && I.escenas[o.probar.escena];
          if (E && siestaEmpieza({ invitado: o.probar.invitado, escena: o.probar.escena, camino: I.camino, objeto: E.objeto || null, n: E.objeto ? E.n || 1 : 0, variante: +o.probar.variante || 0, espejo: !!o.probar.espejo, ms: E.ms })) hecho = SI.esc;
        }
      }
      var pz = SI.pose && SI.g, sp = pz ? null : stonePt();
      return { escena: SI.esc ? SI.esc.escena : null, invitado: SI.esc ? SI.esc.invitado : null, hecho: !!hecho, n: SI.n, lleva: SI.ag.filter(Boolean).length, vuelve: !!SI.corte, prox_s: SI.esc ? 0 : Math.max(0, Math.round((SI.prox - Date.now()) / 1000)), pulso: +siestaK().toFixed(2), puede: siestaPuede(), lista: ST,
        hoy: o.hoy ? rocaSiestaOrden(siestaHoy(), ST, ROCA.invitados) : undefined,
        geo: o.geo ? (SI.g || siestaGeo()) : undefined,
        mira: { x: +SI.mira.x.toFixed(3), y: +SI.mira.y.toFixed(3), w: +SI.mira.w.toFixed(3), sigue: !!SI.mira.el, on: !!SI.mira.on, emo: SI.mira.emo, sale: SI.mira.sale, llego: SI.mira.llego },   // los ojos que siguen a lo que vuelve
        roca: pz ? { x: SI.pose.x, y: SI.pose.y, r: SI.g.R * SI.pose.s * Math.max(SI.pose.sx, SI.pose.sy), fuera: true, ignora: SI.objs } : { x: sp.x, y: sp.y, r: Math.max(0, aS.x) / 2, fuera: false, ignora: SI.objs } };
    },
    /* La cara de la roca (ROCA.cara): SANav.cara() → { fase, ms, u, ex, m, saludo, personaje }. Para el banco de prueba:
       { ir: "logo" | "forma" | "m" | "saludo" | "cara" | "lisa" } salta a ese momento; { rapido: 30 } corre el reloj más
       rápido (hasta: "cara" lo vuelve normal al llegar ahí); { m } la salida de la M, { saludo }, { personaje } (y sus
       expresiones), { ex, fija } una expresión (fija: se queda; ex: null la quita), { ritmo: s } cada cuánto y { dia: "otra" }
       empieza como una apertura que no es la primera del día (la cara ya formada; rocaCaraHoy), con { apertura: "parpadea" |
       "despierta" } para elegir cuál de las dos (ROCA.cara.aperturas). */
    cara: function (o) {
      o = o || {}; if (!CT) return null;
      if (!CA.t1) { CA.t1 = rocaAhora(); caraEmpieza(); }
      if (o.despierta) { if (!CA.pose) CA.pose = rocaCaraPose(caraMs(), CT, RM, {}); caraDespierta(rocaAhora(), "comando"); }   // Alma vuelve: los ojos abren con dos parpadeos
      var now = rocaAhora(), ms = caraMs(), t1 = CT.espera_s * 1000, t2 = t1 + CT.forma_s * 1000;
      if (o.personaje && CT.personajes[o.personaje]) { CA.saludoFijo = false; caraPersonaje(o.personaje, false); CA.ex = null; CA.fija = false; CA.prox = now + 4500; }
      if (o.saludo && CT.saludos[o.saludo]) { CA.saludo = o.saludo; CA.saludoFijo = true; }
      if (o.m && CT.m.salidas[o.m] != null) CA.m = o.m;
      if (o.ritmo > 0) { CA.ritmo = +o.ritmo; CA.prox = Math.min(CA.prox || Infinity, now + CA.ritmo * 1000); }
      if (o.ex !== undefined) { if (o.ex && CT.expresiones[o.ex]) { CA.ex = { nombre: o.ex, t0: now, dura: o.fija ? Infinity : CT.ritmo.dura_s * 1000 }; CA.fija = !!o.fija; } else { CA.ex = null; CA.fija = false; CA.prox = now + (CA.ritmo ? CA.ritmo * 1000 : rocaReposoEspera(1, Math.random(), CT)); } }
      if (o.rapido > 0) { CA.base = ms; CA.t1 = now; CA.rap = CA.rapG = +o.rapido; CA.hasta = o.hasta || null; }
      if (o.ir) {
        var a = { logo: 0, forma: t1 + CT.forma_s * 500, m: t1 - 300, robot: t2 - (CT.robot ? CT.robot.ms : 0) - 900, saludo: t2 - 400, cara: t2 + CT.saludo_s * 1000 + 600, lisa: t2 + (CT.queda_s + CT.se_va_s) * 1000 - 1200, sin_ojos: t2 + (CT.queda_s + CT.se_va_s) * 1000 + 400 }[o.ir];
        if (a != null) { CA.base = a; CA.t1 = now; ms = a; CA.llego = false; CA.formada = false; CA.abreT0 = 0; }
      }
      if (o.dia === "otra") { CA.base = ms = t2 + CT.saludo_s * 1000; CA.t1 = now; CA.formada = true; CA.abreT0 = RM ? 0 : now; CA.llego = false; CA.ex = null; CA.fija = false; caraApertura(o.apertura === "parpadea" || o.apertura === "despierta" ? o.apertura : null); }   // como una apertura que no es la primera del día (apertura: cuál de las dos; sin ella, la que toca)
      almaLoopOn();
      var p = rocaCaraPose(ms, CT, RM, { saludo: CA.saludo, m: CA.m, formada: CA.formada });
      return { formada: !!CA.formada, fase: p.fase, ms: Math.round(ms), u: +p.u.toFixed(3), rapido: CA.rap, total_ms: t2 + (CT.queda_s + CT.se_va_s) * 1000, ex: CA.ex ? CA.ex.nombre : null, fija: CA.fija, m: CA.m, saludo: CA.saludo, personaje: CA.pers, apertura: CA.apertura || null, dormida: !!CA.dormida };
    },
    anillo: function (on) { if (on === false) { RING.pt = null; try { localStorage.removeItem("sa_anillo"); } catch (x) {} return false; } if (on === true) { if (!anilloAparato(w.navigator)) { phShow("El anillo funciona con el teléfono", VW() / 2, VH() * .4, 3000); return false; } RING.aprender = true; RING.prev = []; phShow("Toca el anillo 3 veces", VW() / 2, VH() * .4, 4000); return true; } return !!RING.pt; },
    portal: portal,
    ir: function (url, nueva) { irA(url, nueva); },
    hide: function (h) { if (root) this.update({ hidden: h !== false }); },
    /* Navegador de la app de Alma: se aparta del cuadro de texto activo (a la posición más lejana, sin cambiar tu lugar),
       vuelve a tu lugar al soltarlo, y brilla mientras escucha. r = { x, y, w, h } en la pantalla. */
    ir: function (a) { irDePaso(a); },
    apartar: function (r) {
      if (!root || !r || dragging) return; var cx = r.x + r.w / 2, cy = r.y + r.h / 2, b = null, bd = -1;
      ANCH.forEach(function (a) { var p = anchorPt(a, true), dd = Math.hypot(p.x - cx, p.y - cy); if (dd > bd) { bd = dd; b = a; } });
      if (b && b !== st.anchor) moveTo(b, 0, 0, false, true);
    },
    volver: function () { var a = getCk("sa_nav_pos"); if (a && ANCH.indexOf(a) >= 0) irDePaso(a); },
    escuchar: function (on) { if (E.core) E.core.classList.toggle("charge", !!on); hace("escucha", on); },
    /* La página avisa que Alma está haciendo algo (mejorar o redactar con la roca encajada, un botón de IA): la clase
       san-hace en la raíz; la cara de la roca no cambia (sin destello, Juan 4-dic-2026). SANav.hace(false) al terminar. */
    hace: function (on) { hace("fuera", on); },
    /* La energía de la conversación (Modo Weebo 0-3, de nivel_weebo): más energía, la roca flota un poco más y más rápido
       y viaja más suelta (Hub #1209). Devuelve el nivel que quedó, o false si no es un número. */
    /* La gelatina de la roca para otro botón que se mueve con una voz (Juan, 5-dic-2026: «ese botón puede tener las mismas
       propiedades mientras esté grabando que el botón roca de Alma, que con la voz se mueve y se expande»). Los mismos
       números (ROCA.gelatina) y la misma fórmula (jPaso) que la roca; estado propio. paso(t ms, nivel) con el nivel en las
       unidades de la llamada (VozNativa: rms × 6 / 2,6) → { sx, sy, voz }: la escala de cada eje y la envolvente (0-1).
       Con reducir movimiento, quieto: { sx: 1, sy: 1, voz }. Nunca barras de nivel. */
    gelatina: function () {
      var g = { env: 0, slow: 0, v: 0, vv: 0, w: 0, wv: 0, ang: 0, lt: 0, pk: 0, p: 0 };
      return {
        paso: function (t, nivel) {
          var lv = clamp((+nivel || 0) * GJ.nivel, 0, 1); if (!isFinite(lv)) lv = 0;
          jPaso(g, +t || 0, lv);
          if (![g.env, g.slow, g.v, g.vv, g.w, g.wv].every(isFinite)) { g.env = g.slow = g.v = g.vv = g.w = g.wv = 0; g.lt = 0; }
          if (RM) return { sx: 1, sy: 1, voz: g.env };
          var b = 1 + g.v * .75;
          return { sx: b + g.w * .8, sy: b - g.w * .7, voz: g.env };
        }
      };
    },
    /* Cómo trabaja Alma: «conversacion» o «instruccion» (vozmodo.js). Sin argumento, el de ahora. */
    modoVoz: function (m) {
      if (m != null) { VM.modo = m === "instruccion" ? "instruccion" : "conversacion"; try { localStorage.setItem("sa_modo_voz", VM.modo); } catch (x) {} }
      return VM.modo;
    },
    /* La roca en Modo instrucción: "microfono" (se van los ojos y aparece el micrófono), "cuadrado" (el de detener) o ""
       (vuelve su cara). Se mueve con la voz de quien habla por el mismo canal de los avisos: SANav.vozFuera(nivel). */
    rocaInstruccion: function (estado) {
      estado = estado === "microfono" || estado === "cuadrado" ? estado : "";
      var r = d.documentElement; r.classList.toggle("san-instr", !!estado); r.classList.toggle("san-instr-para", estado === "cuadrado");
      if (estado) ojosGuarda();
      return estado;
    },
    rocaEnergia: function (n) { n = Math.round(+n); if (!isFinite(n)) return false; V.energia = clamp(n, 0, 3); return V.energia; },
    /* Un gesto de la roca a mano (Hub #1209 T3: «saluda», «escucha», «piensa», «pregunta», «alegra», «seria», «nopudo», «listo»),
       con las mismas reglas que los que se leen de la conversación. Devuelve si entró. */
    rocaGesto: function (k) { return gestoPon(k); },
    /* Un aviso del halo (Hub #1209 T4): nivel «suave», «importante», «urgente» o «claudio»; on false lo quita; motivo (de
       quién es) deja que varias fuentes convivan: cada una quita solo el suyo. Devuelve el aviso que se ve (uno solo) o
       false si el nivel no existe. Lo mismo con window.dispatchEvent(new CustomEvent("sa-roca-aviso", { detail: { nivel, on, motivo } })). */
    rocaAviso: function (nivel, on, motivo, desde) { return avisoPon(nivel, on, motivo, desde); },
    /* El Ritmo de Alma de ahora (rocaRitmo): { k (la velocidad: 1 = la de antes del 4-dic), nivel, estilo }. js/alma-fisica.js
       lo lee para la caída de los botones. */
    rocaRitmo: function () { var r = rocaRitmoAhora(); return { k: r.k, nivel: r.nivel, estilo: r.estilo }; },
    /* el reloj de la roca para quien mueve algo con ella (una duración de ms pasa por el ritmo de Alma) */
    rocaMs: function (ms) { rocaRitmoAhora(); return rocaMs(ms); },
    /* el halo de un modo de la pantalla (ROCA.halo.modos; el Modo Alice en el inicio): SANav.haloModo("alice", k) o (null) */
    haloModo: function (nombre, k) { haloModo(nombre, k); },
    /* El halo temporizador del Joule en una roca (el = null: las de sa-nav). c = la cocción (AlmaCoccion.estado()). */
    rocaTemporizador: function (el, c) { if (el) return rocaTemporizador(el, c); var r = root ? root.querySelectorAll(".san-rock") : [], x = null; for (var i = 0; i < r.length; i++) x = rocaTemporizador(r[i], c); return x; },
    rocaTjEstado: function (c, s) { return rocaTjEstado(c, s); },
    /* un paso cuadro a cuadro en el bucle de la roca (sin otro requestAnimationFrame): f(t) hasta que devuelve false */
    cuadro: function (f) { if (typeof f === "function") { CU.push(f); almaLoopOn(); } },
    /* La apertura del inicio (ROCA.apertura): la página la llama cuando el inicio aparece (alma/inicio.html, AlmaApertura).
       Decide si es la juguetona (rocaApertura), deja caer los botones (AlmaFisica.gravedad) y corre la escena. op:
       { escena: "atorado" | "perdido" | "pelea" } la fuerza (banco de prueba; no toca la cuenta); { estilo } fija cómo entran
       los botones (ROCA.apertura.estilos: cae, aparece, flota, decidido o globo; sin él, ?apertura=, el favorito o el que toca).
       → { escena, n, cuenta, estilo }. SANav.aperturaEstilo: el estilo de la última apertura (para las pruebas). La roca
       entra con el mismo estilo (entradaTf; SANav.entradaRoca() → el estilo de la entrada que va, o null). */
    apertura: function (op) { return aperturaEmpieza(op || {}); },
    /* El Arranque de la app (Decisión 105 (docs/decisiones/105-arranque-aterriza-en-la-roca.md)): esconde la roca mientras
       el portal aterriza en ella y devuelve dónde está ({ x, y, d }: centro y diámetro de la piedra, o null). */
    aterriza: function () { return rocaAterriza(); },

    entradaRoca: function () { return ER.estilo; },
    aperturaEstilo: null,
    /* «Probar la roca» (Hub #1209 T5): muestra a mano un movimiento, invitado, gesto o aviso en el escenario el (un cuadro
       de la página; basta pasarlo una vez). completo: el invitado con todo (solo aquí). Devuelve { tipo, k, ms } o false. */
    rocaProbar: function (k, completo, el) { return rocaProbar(k, completo, el); },
    /* Lo que se puede probar y los invitados de un mes (1-12; sin mes, el de hoy), con su nombre, objeto y descripción. */
    rocaInvitados: function (mes) {
      var f = new Date(), m = mes || f.getMonth() + 1, p = mes ? {} : rocaPesosDia(m, f.getDate(), IV), hoy = null, bw = 0;
      if (!mes) rocaInvitadosDelMes(m, IV).forEach(function (k) { var x = IV.robots.indexOf(k) >= 0 ? p.robot : p[k]; x = x == null ? 1 : x; if (x > bw) { bw = x; hoy = k; } });   // el que más sale hoy
      return { mes: rocaInvitadosDelMes(m, IV), lista: IV.lista.slice(), hoy: hoy, movimientos: PB_MOV.slice(), gestos: PB_GES.slice(), avisos: AVT.orden.slice(),
        datos: IV.lista.reduce(function (o, k) { o[k] = { nombre: IV[k].nombre, objeto: IV[k].objeto, corto: IV[k].corto, desc: IV[k].desc, robot: IV.robots.indexOf(k) >= 0 }; return o; }, {}) };
    },
    /* La rueda de la roca (Hub #1209 T6), para probarla: rocaRueda(true) la abre (como con el teclado), rocaRueda(false) la
       cierra, rocaRueda("mover") elige esa opción (como tocarla) y rocaRueda() solo dice cómo está: { abierta, de, ancla,
       opciones, puntos, c, r }. Fuera de una llamada; en la llamada no hay rueda. */
    rocaRueda: function (abrir) {
      if (!root) return false;
      if (abrir === false) ruedaCierra();
      else if (typeof abrir === "string") {
        if (!RD.on && !ruedaAbre(ruedaDe())) return false;
        if (!RD.g.puntos.some(function (p) { return p.k === abrir; })) return false;
        ruedaElige(abrir); return true;
      } else if (abrir) ruedaAbre(ruedaDe());
      var g = RD.g || {};
      return { abierta: RD.on, de: RD.de, ancla: g.ancla || null, opciones: (g.puntos || []).map(function (p) { return p.k; }),
        puntos: (g.puntos || []).map(function (p) { return { k: p.k, x: p.x, y: p.y }; }), c: g.c || null, r: g.r || 0 };
    },
    /* Con quién es la llamada, para la roca (Hub #1209 T6): la app de iPhone avisa «claudio» o «alma» y la roca corretea con
       Claudio (el mismo data-voz-agente que pone js/alma-voz.js y que lee viajeConClaudio). Devuelve el que quedó. */
    rocaAgente: function (a) {
      try { var r = d.documentElement; if (a === "claudio") r.setAttribute("data-voz-agente", "claudio"); else if (a === "alma") r.removeAttribute("data-voz-agente"); } catch (x) {}
      return viajeConClaudio() ? "claudio" : "alma";
    },
    /* Los avisos encendidos ahora: [{ nivel, motivo }], en el orden en que llegaron. */
    rocaAvisos: function () { return AV.lista.map(function (x) { return { nivel: x.nivel, motivo: x.motivo, desde: x.desde }; }); },
    /* El halo de un estado (Claudio, una esfera) como degradado de CSS, desde los tokens: nadie copia los colores. */
    halo: function (k) { var h = ROCA.halo; return h.estados[k] ? degr(h.estados[k]) : h.esferas[k] ? degr(h.esferas[k]) : GRAD; },
    tokens: function () { return JSON.parse(JSON.stringify(ROCA)); },
    close: function () { if (root) setS(1); },
    tutoriales: function () { if (root) abrirTutoriales(); },
    unmount: function () {
      if (!root) return;
      w.removeEventListener("resize", onResize); d.removeEventListener("keydown", onKey); if (w.visualViewport) { w.visualViewport.removeEventListener("resize", onVV); w.visualViewport.removeEventListener("scroll", onVV); } if (dockMO) dockMO.disconnect(); if (dockRO) dockRO.disconnect();
      tutBoton(false); clearTimeout(idleT); root.remove(); root = null; springs = []; pend = []; running = false; cfg = null; E = {}; AS.el = null; AS.a = null; AS.v = null; AS.luna = "";
    },
    icons: Object.keys(P)
  };

/* Enlaces que se pueden tocar: en los textos de las conversaciones (que llegan como texto plano), cada https://… pasa a ser un
   enlace que abre en otra pestaña. Solo toca nodos de texto fuera de enlaces, campos y código. */
(function (w, d) {
  if (w.__saLinks) return; w.__saLinks = true;
  var RX = /https?:\/\/[^\s<>"'«»]+[^\s<>"'«».,;:!?)\]]/g, NO = /^(A|INPUT|TEXTAREA|SCRIPT|STYLE|CODE|PRE|BUTTON|SELECT|OPTION)$/;
  function nodo(t) {
    var v = t.nodeValue; if (!v || v.indexOf("http") < 0) return;
    for (var p = t.parentNode; p && p !== d.body; p = p.parentNode) { if (NO.test(p.nodeName) || p.isContentEditable) return; }
    RX.lastIndex = 0; if (!RX.test(v)) return; RX.lastIndex = 0;
    var f = d.createDocumentFragment(), i = 0, m;
    while ((m = RX.exec(v))) {
      if (m.index > i) f.appendChild(d.createTextNode(v.slice(i, m.index)));
      var a = d.createElement("a"); a.href = m[0]; a.textContent = m[0]; a.target = "_blank"; a.rel = "noopener";
      a.style.cssText = "color:inherit;text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere;pointer-events:auto";
      a.addEventListener("click", function (e) { e.stopPropagation(); }, true);
      f.appendChild(a); i = m.index + m[0].length;
    }
    if (i < v.length) f.appendChild(d.createTextNode(v.slice(i)));
    t.parentNode.replaceChild(f, t);
  }
  function barrer(r) {
    if (!r) return; if (r.nodeType === 3) { nodo(r); return; } if (r.nodeType !== 1 || NO.test(r.nodeName)) return;
    var tw = d.createTreeWalker(r, NodeFilter.SHOW_TEXT, null), l = [], x; while ((x = tw.nextNode())) l.push(x); l.forEach(nodo);
  }
  var cola = [], pend = 0;
  function luego(n) { cola.push(n); if (pend) return; pend = 1; (w.requestAnimationFrame || setTimeout)(function () { pend = 0; var c = cola; cola = []; c.forEach(barrer); }); }
  function iniciar() { barrer(d.body); new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === "characterData") luego(m.target); else for (var k = 0; k < m.addedNodes.length; k++) luego(m.addedNodes[k]); }); })
    .observe(d.body, { childList: true, subtree: true, characterData: true }); }
  if (d.body) iniciar(); else d.addEventListener("DOMContentLoaded", iniciar);
})(window, document);
})(window, document);

/* El Vidrio del momento (Juan, 11-dic-2026, banco «Menú de navegación con vidrio líquido»: «una mezcla. B y C como el modo
   de la noche y el modo del día. Y luego el A para menús de navegación en sistemas más básicos, como un Kindle, o cuando
   estemos en modo ahorro de energía»). Una sola función decide el vidrio del menú, vidrioMomento(): «dia» (C · la Gota con
   brillo de vidrio), «noche» (B · vidrio oscuro) o «basico» (A · vidrio claro simple: el Kindle o el ahorro de energía), y
   lo pone en html[data-vidrio]. El CSS del inicio (.tb-barra) y del Tablero (.tbo-rail, el mismo en el teléfono y en el
   iPad) cuelga de ahí con los tokens --vid-*; el estilo del Tablero (data-tbo-estilo) también sale de aquí. Nunca del ancho
   de la pantalla (Decisión 030). Día y noche: la regla que ya usaba el Tablero (de la puesta al amanecer en Valencia,
   js/alma-fondo.js); sin ella, de 19:00 a 6:00 en la hora del aparato. Ahorro: la batería en 20 % o menos sin cargar
   (navigator.getBattery, donde exista) o html[data-ahorro="1"], que puede poner la app. ?vidrio=amanecer|dia|atardecer|anochecer|noche|basico lo fija
   para probarlo. Lo revisa .github/vidrio-momento.js. Decisión 033 (docs/decisiones/033-vidrio-del-momento.md)
   La fase del día (Juan, 11-dic-2026, banco «Menú único y cielo por hora»): el momento ya no es solo día o noche sino una de
   cuatro fases, con la salida y la puesta del sol reales del lugar (AlmaFondo, la zona del aparato): amanecer, día, atardecer
   y noche. faseDia() es la ÚNICA que la decide (SAVidrio.fase): el vidrio, el cielo del inicio (js/alma-fondo.js), el brillo
   de Alma (rocaHalo con la fuente «fase») y el astro (el reloj alrededor de Alma) salen de ella. Y el vidrio (Juan: «una mezcla
   de A y C»): siempre el vidrio líquido claro, con el tinte de su fase; sobre lo claro (el día) más orilla y sombra para que
   resalte. Lo revisa .github/fase-dia.js. Decisión 035 (docs/decisiones/035-fase-del-dia.md)
   El anochecer (Juan, 12-dic-2026, sus fotos del cielo a las 6 p.m.: «mira el degradé del cielo, qué lindo… justo antes de
   que se ponga la noche»): la segunda mitad del atardecer es una quinta fase, de la puesta a 30 min después, con su cielo
   liso (azul pizarra, lavanda, rosa pálido y crema en el horizonte), su vidrio lavanda pálido y su brillo de Alma. El
   atardecer queda de 20 min antes de la puesta hasta la puesta. Decisión 041 (docs/decisiones/041-anochecer.md) */
(function (w, d) {
  if (w.SAVidrio) return;
  var h = d.documentElement, BAT = null, MODOS = /^(amanecer|dia|atardecer|anochecer|noche|basico)$/;
  /* La fase del día, en minutos (en tinta, Juan 11-dic-2026 y 12-dic-2026): el amanecer dura amanecer_min desde que sale el
     sol; el atardecer va de atardecer_antes minutos antes de la puesta hasta la puesta; el anochecer, de la puesta a
     anochecer_min después (Decisión 041); fundido_min: el paso de una fase a la otra (la mitad antes y la mitad después de
     cada borde). Sin el sol (una página sin AlmaFondo): sale a las sin_sol[0] y
     se pone a las sin_sol[1] en la hora del aparato (la noche, de 19:00 a 6:00, como antes). */
  var FASE = { amanecer_min: 30, atardecer_antes: 20, anochecer_min: 45, fundido_min: 12, sin_sol: [6, 18.5] };
  /* los valores son los del prototipo elegido (bancos de prueba: vidrio.html), uno por momento */
  /* el día: el vidrio líquido claro sobre el fondo de siempre (el más claro): más cuerpo, una orilla oscura finita y más sombra
     para que resalte; el amanecer, el atardecer y el anochecer, el mismo vidrio con el tinte de su cielo (el del anochecer,
     lavanda pálido: entre el del atardecer y el de la noche, con el texto oscuro); la noche, claro con tinte lunar */
  var CSS = ":root{--vid-barra:rgba(255,255,255,.34);--vid-filtro:blur(12px) saturate(1.5) brightness(1.08);--vid-luz:rgba(255,255,255,.9);--vid-sombra:0 0 0 .5px rgba(28,22,58,.18),0 14px 30px -16px rgba(20,14,40,.52);" +
    "--vid-tono:rgba(255,255,255,.5);--vid-pil:#FFFFFF;--vid-ico:rgba(46,42,85,.78);--vid-tx:#2A2652;--vid-ico-on:#E9826A;--vid-nom-on:#B3553E;--vid-accion:#E9826A;--vid-accion-ico:#FFFFFF;--vid-salida:cubic-bezier(.16,1,.3,1)}" +
    ":root[data-vidrio=amanecer]{--vid-barra:rgba(255,246,242,.3);--vid-filtro:blur(10px) saturate(1.45) brightness(1.06);--vid-luz:rgba(255,255,255,.92);--vid-sombra:0 0 0 .5px rgba(28,22,58,.14),0 14px 30px -16px rgba(30,24,70,.46);" +
    "--vid-tono:rgba(255,255,255,.46);--vid-pil:rgba(255,255,255,.92);--vid-ico:rgba(38,48,106,.8);--vid-tx:#1D2550}" +
    ":root[data-vidrio=atardecer]{--vid-barra:rgba(255,232,239,.26);--vid-filtro:blur(10px) saturate(1.4) brightness(1.04);--vid-luz:rgba(255,255,255,.85);--vid-sombra:0 0 0 .5px rgba(58,22,50,.12),0 14px 30px -16px rgba(60,20,50,.46);" +
    "--vid-tono:rgba(255,255,255,.4);--vid-pil:rgba(255,245,240,.96);--vid-ico:rgba(74,33,66,.8);--vid-tx:#3A1C35}" +
    ":root[data-vidrio=anochecer]{--vid-barra:rgba(236,232,250,.36);--vid-filtro:blur(10px) saturate(1.3) brightness(1.08);--vid-luz:rgba(255,255,255,.82);--vid-sombra:0 0 0 .5px rgba(30,30,72,.14),0 14px 30px -16px rgba(26,26,66,.5);" +
    "--vid-tono:rgba(255,255,255,.42);--vid-pil:rgba(246,243,252,.95);--vid-ico:rgba(40,42,90,.8);--vid-tx:#242647}" +
    ":root[data-vidrio=noche]{--vid-barra:rgba(201,209,242,.14);--vid-filtro:blur(12px) saturate(1.3);--vid-luz:rgba(255,255,255,.3);--vid-sombra:0 16px 34px -18px rgba(0,0,0,.7);" +
    "--vid-tono:rgba(255,255,255,.1);--vid-pil:rgba(230,233,247,.2);--vid-ico:rgba(228,232,248,.78);--vid-tx:#EEF0FA;--vid-ico-on:#F2A089;--vid-nom-on:#FFFFFF}" +   // el nombre elegido de noche, blanco (el ícono lleva el coral): el #F6B5A2 daba 2.9:1 sobre la píldora (Tema insignia); el #FFF6F2, 4.45:1 con la píldora bajo el centro de la pantalla, donde el cielo de la noche es más claro (16-dic-2026)
    ":root[data-vidrio=basico]{--vid-barra:rgba(255,255,255,.38);--vid-filtro:blur(22px) saturate(1.7);--vid-luz:rgba(255,255,255,.8);--vid-sombra:0 14px 32px -18px rgba(46,36,30,.42);" +
    "--vid-tono:rgba(255,255,255,.34);--vid-pil:rgba(255,255,255,.9)}";
  function fijo() { try { var m = /[?&]vidrio=([a-z]+)/.exec(w.location.search || ""); return m && MODOS.test(m[1]) ? m[1] : ""; } catch (e) { return ""; } }
  function kindle() { return /Kindle|Silk\/|KFAPWI|KFTRWI|KFSUWI/.test((w.navigator && w.navigator.userAgent) || ""); }
  function ahorro() { return h.getAttribute("data-ahorro") === "1" || !!(BAT && BAT.level <= .2 && !BAT.charging); }
  /* LA FASE DEL DÍA, la única que la decide (ms: otra hora, para las pruebas): { fase, de, a, k } = la fase de ahora y, cerca
     de un borde, el paso de «de» a «a» (k de 0 a 1, ya suavizado); lejos de los bordes, de = a = fase y k = 0. sale y pone:
     la salida y la puesta del sol de ese día (ms). */
  function faseDia(ms) {
    var fx = ms == null ? fijo() : ""; if (fx && fx !== "basico") return { fase: fx, de: fx, a: fx, k: 0, sale: NaN, pone: NaN };   // ?vidrio=<fase> la fija para probar
    ms = ms == null ? Date.now() : +ms;
    var F = w.AlmaFondo, f = new Date(ms), am = NaN, pu = NaN, M = 6e4;
    if (F && F.puesta && F.amanecer) { am = +F.amanecer(f); pu = +F.puesta(f); }
    if (!(am === am && pu === pu)) { var o = new Date(ms); o.setHours(0, 0, 0, 0); am = +o + FASE.sin_sol[0] * 36e5; pu = +o + FASE.sin_sol[1] * 36e5; }
    var B = [[am, "noche", "amanecer"], [am + FASE.amanecer_min * M, "amanecer", "dia"], [pu - FASE.atardecer_antes * M, "dia", "atardecer"], [pu, "atardecer", "anochecer"], [pu + FASE.anochecer_min * M, "anochecer", "noche"]];
    var fase = ms < B[0][0] || ms >= B[4][0] ? "noche" : ms < B[1][0] ? "amanecer" : ms < B[2][0] ? "dia" : ms < B[3][0] ? "atardecer" : "anochecer", X = FASE.fundido_min / 2 * M;
    for (var i = 0; i < B.length; i++) if (Math.abs(ms - B[i][0]) < X) { var t = (ms - B[i][0] + X) / (2 * X); return { fase: fase, de: B[i][1], a: B[i][2], k: t * t * (3 - 2 * t), sale: am, pone: pu }; }
    return { fase: fase, de: fase, a: fase, k: 0, sale: am, pone: pu };
  }
  function noche(ms) { return faseDia(ms).fase === "noche"; }
  /* La única que decide el vidrio: la fase del día, o «basico» (ms: otra hora, para las pruebas) */
  function vidrioMomento(ms) {
    var f = fijo(); if (f) return f;
    if (kindle() || ahorro()) return "basico";
    return faseDia(ms == null ? Date.now() : ms).fase;
  }
  function poner() {
    var k = vidrioMomento();
    if (h.getAttribute("data-vidrio") !== k) { h.setAttribute("data-vidrio", k); try { d.dispatchEvent(new CustomEvent("sa-vidrio", { detail: k })); } catch (e) {} }
    return k;
  }
  if (!d.getElementById("sa-vidrio-css")) { var st = d.createElement("style"); st.id = "sa-vidrio-css"; st.textContent = CSS; (d.head || h).appendChild(st); }
  poner();
  try { if (w.navigator && w.navigator.getBattery) w.navigator.getBattery().then(function (b) { BAT = b; b.addEventListener("levelchange", poner); b.addEventListener("chargingchange", poner); poner(); }, function () {}); } catch (e) {}
  if (w.MutationObserver) new MutationObserver(poner).observe(h, { attributes: true, attributeFilter: ["data-ahorro"] });
  d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") poner(); });
  setTimeout(function () { poner(); setInterval(poner, 60000); }, 0);   // la hora cambia sola; AlmaFondo puede llegar después
  w.SAVidrio = { momento: vidrioMomento, poner: poner, fase: faseDia, noche: noche, FASE: FASE };
})(window, document);

/* LA TINTA SOBRE SU FONDO · el Tema insignia (Juan, 15-dic-2026, con la captura de la Prueba guiada: el título y sus líneas en
   blanco sobre el gris claro con un halo oscuro casi no se leían. «Tenemos que empezar a usar lo que ya tenemos como base
   visual para tener nuestro tema insignia. Siempre alimentarnos de lo que ya hemos construido»). Nadie medía el fondo: cada
   pantalla escribía su blanco o su gris a mano. Ahora UNA función decide la tinta de un texto sobre un fondo que cambia
   (foto, halo, vidrio, la fase del día) y las piezas del Tema insignia (ds/readme.md) la usan:
     · SATinta.aplicar(el, { zona, fuera, objetivo }) mide la luz REAL de lo que hay detrás de «zona» (por defecto el mismo
       el): los colores de fondo y los degradados de lo que queda debajo (el halo de la roca entra por su degradado), el
       cielo de la fase (js/alma-fondo.js marca cada capa con data-sa-luz) y una foto o un lienzo sin data-sa-luz cuenta como
       «cualquier cosa». Elige la pareja que pasa WCAG (objetivo 4.5:1 para la tinta suave, la más débil) con el velo más
       leve: «claro» (tinta --sa-sobre-claro sobre velo alabastro) u «oscuro» (--sa-sobre-oscuro sobre velo tinta). Pone
       data-sa-sobre="claro|oscuro" y las variables --sa-tinta, --sa-tinta-suave, --sa-velo (y --sa-solido, --sa-solido-tx,
       --sa-tenue-bg para los botones) en el elemento; el CSS solo las usa. Devuelve { modo, tinta, suave, velo, alfa, luz }.
     · SATinta.para(color) → la pareja («claro» u «oscuro») para un fondo FIJO de ese color (p. ej. el color de un agente).
     · SATinta.contraste(a, b) → el ratio WCAG entre dos colores.
   Las piezas (CSS de abajo, una sola vez): las parejas --sa-sobre-* y la escala --sa-t-* · .sa-aviso (aviso o
   notificación: superficie y tinta en pareja, en claro y en oscuro) · .sa-titulo-pildora con .sa-titulo-pildora-tx (el
   título de una píldora: centrado a lo alto, cortado con «…», del tamaño de la escala) · .sa-titulo-pantalla (el título
   grande: tope por ancho, cabe en 2 líneas a 390 px). Lo revisa .github/contraste.js en un navegador de verdad. */
(function (w, d) {
  if (w.SATinta || !d.documentElement) return;
  /* Las parejas (ds/readme.md, «Tema insignia»): la tinta y su suave sobre su velo. El suave de «claro» es el graphite del
     sistema oscurecido hasta pasar 4.5:1 con el velo más leve (6.7:1 sobre alabastro); el de «oscuro», el beige cálido. */
  var PAR = {
    claro: { tinta: "#3E3F3F", suave: "#5E5857", velo: [247, 245, 242], solido: "#3E3F3F", solidoTx: "#FFFDFB", tenue: "rgba(62,63,63,.08)" },
    oscuro: { tinta: "#FFFDFB", suave: "#DDD6D0", velo: [34, 28, 30], solido: "rgba(250,248,246,.94)", solidoTx: "#3E3F3F", tenue: "rgba(255,255,255,.18)" }
  };
  var CSS = ":root{--sa-sobre-claro:#3E3F3F;--sa-sobre-claro-suave:#5E5857;--sa-sobre-oscuro:#FFFDFB;--sa-sobre-oscuro-suave:#DDD6D0;" +
    "--sa-t-titulo:clamp(22px,6.2vw,34px);--sa-t-subtitulo:18px;--sa-t-cuerpo:15px;--sa-t-nota:13px;--sa-t-etiqueta:11px;" +
    "--sa-aviso-bg:#FCFAF8;--sa-aviso-tx:#2E2C2B;--sa-aviso-suave:#5E5857;--sa-aviso-pide:#A8432E;--sa-aviso-ok:#2E7A4D;--sa-aviso-borde:rgba(62,63,63,.08)}" +
    "@media (prefers-color-scheme:dark){:root{--sa-aviso-bg:#23201F;--sa-aviso-tx:#F6F1EC;--sa-aviso-suave:#CFC7C0;--sa-aviso-pide:#FF9B80;--sa-aviso-ok:#6FE3A0;--sa-aviso-borde:rgba(255,255,255,.08)}}" +
    "[data-sa-sobre=claro]{--sa-tinta:var(--sa-sobre-claro);--sa-tinta-suave:var(--sa-sobre-claro-suave);--sa-solido:#3E3F3F;--sa-solido-tx:#FFFDFB;--sa-tenue-bg:rgba(62,63,63,.08);--sa-tenue-borde:rgba(62,63,63,.16);--sa-error:#A8432E}" +
    "[data-sa-sobre=oscuro]{--sa-tinta:var(--sa-sobre-oscuro);--sa-tinta-suave:var(--sa-sobre-oscuro-suave);--sa-solido:rgba(250,248,246,.94);--sa-solido-tx:#3E3F3F;--sa-tenue-bg:rgba(255,255,255,.18);--sa-tenue-borde:rgba(255,255,255,.45);--sa-error:#FFC9BC}" +
    ".sa-aviso{background:var(--sa-aviso-bg);color:var(--sa-aviso-tx);box-shadow:0 0 0 .5px var(--sa-aviso-borde),0 22px 36px -20px rgba(30,25,40,.55)}.sa-aviso small,.sa-aviso .suave{color:var(--sa-aviso-suave)}" +
    ".sa-titulo-pildora{display:flex;align-items:center;min-width:0;box-sizing:border-box}" +
    ".sa-titulo-pildora-tx{display:block;flex:1 1 auto;min-width:0;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:600 14px/1.25 Montserrat,-apple-system,system-ui,sans-serif;color:inherit}" +
    ".sa-titulo-pantalla{margin:0;font:400 var(--sa-t-titulo)/1.12 Valky,'Cormorant Garamond',Georgia,serif;letter-spacing:-.01em;text-wrap:balance;overflow-wrap:anywhere}";
  if (!d.getElementById("sa-tinta-css")) { var st = d.createElement("style"); st.id = "sa-tinta-css"; st.textContent = CSS; (d.head || d.documentElement).appendChild(st); }

  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function luz(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function gris(L) { var v = L <= 0.0031308 ? L * 12.92 : 1.055 * Math.pow(L, 1 / 2.4) - 0.055; return v * 255; }   // la luz como un gris de pantalla
  function rgb(s) {
    s = String(s || "").trim(); var m = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (m) { var h = m[1]; if (h.length < 6) h = h.split("").map(function (x) { return x + x; }).join(""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length > 6 ? parseInt(h.slice(6, 8), 16) / 255 : 1]; }
    m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null;
    var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  function contraste(a, b) { var x = luz(rgb(a) || [0, 0, 0]), y = luz(rgb(b) || [255, 255, 255]); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  /* La luz de una capa: [min, max] o null (no pinta nada que cuente) */
  function capa(e, cs) {
    var marca = e.getAttribute && e.getAttribute("data-sa-luz");
    if (marca) { var q = marca.split(",").map(parseFloat); if (q.length === 2 && q[0] === q[0] && q[1] === q[1]) return q; }
    if (/^(IMG|VIDEO|CANVAS|IFRAME|PICTURE)$/.test(e.tagName)) return [0, 1];
    var L = null, junta = function (c) { if (!c || c[3] < 0.35) return; var l = luz(c); L = L ? [Math.min(L[0], l), Math.max(L[1], l)] : [l, l]; };
    var bi = cs.backgroundImage || "none";
    if (bi !== "none") {
      if (/url\(/.test(bi)) return [0, 1];
      (bi.match(/rgba?\([^)]+\)|#[0-9a-f]{3,8}\b/gi) || []).forEach(function (c) { junta(rgb(c)); });
    }
    junta(rgb(cs.backgroundColor));
    return L;
  }
  /* La luz de lo que hay detrás de «zona», sin contar «fuera» (la hoja misma) ni lo que va dentro de la zona: cada capa que la
     cubre aporta su luz con el peso del área que tapa (la página, toda la zona). Se queda con lo que cubre del 6 % al 94 % del
     área: una cosa chiquita detrás de un vidrio se difumina y no manda (un botón oscuro de la página de carga sí llegaba a
     teñir todo de oscuro). Sin nada, la página (blanca si no dice otra cosa). */
  function detras(zona, fuera) {
    var r = zona.getBoundingClientRect(), area = Math.max(1, r.width * r.height), M = [];
    var junta = function (q, peso) { if (!q) return; if (q[0] === q[1]) M.push([q[0], peso]); else { M.push([q[0], peso / 2]); M.push([q[1], peso / 2]); } };
    var todos = d.body ? d.body.getElementsByTagName("*") : [];
    [d.documentElement, d.body].forEach(function (e) { if (e) junta(capa(e, w.getComputedStyle(e)), area); });
    for (var x = zona.parentElement; x && x !== d.body; x = x.parentElement) if (!(fuera && fuera.contains(x))) junta(capa(x, w.getComputedStyle(x)), area);
    for (var i = 0; i < todos.length; i++) {
      var e = todos[i];
      if (e === zona || (fuera && (e === fuera || fuera.contains(e))) || zona.contains(e) || e.contains(zona)) continue;
      var b = e.getBoundingClientRect(); if (!b.width || !b.height) continue;
      var ix = Math.min(r.right, b.right) - Math.max(r.left, b.left), iy = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
      if (ix <= 0 || iy <= 0) continue;
      var cs = w.getComputedStyle(e); if (cs.visibility !== "visible" || +cs.opacity < 0.35) continue;
      junta(capa(e, cs), ix * iy);
    }
    if (!M.length) return [1, 1];
    M.sort(function (a, b) { return a[0] - b[0]; });
    var tot = 0, k, acc = 0, lo = M[0][0], hi = M[M.length - 1][0];
    for (k = 0; k < M.length; k++) tot += M[k][1];
    for (k = 0; k < M.length; k++) { acc += M[k][1]; if (acc >= tot * 0.06) { lo = M[k][0]; break; } }
    for (acc = 0, k = M.length - 1; k >= 0; k--) { acc += M[k][1]; if (acc >= tot * 0.06) { hi = M[k][0]; break; } }
    return [lo, hi];
  }
  /* El velo más leve (de 0 a 1, de .02 en .02) para que la tinta suave pase «objetivo» contra lo peor de la luz de detrás */
  function veloPara(P, L, objetivo) {
    var sv = luz(rgb(P.suave)), vg = gris(luz(P.velo));
    for (var a = 0; a <= 1.0001; a += 0.02) {
      var peor = Infinity;
      [L[0], L[1]].forEach(function (l) { var g = a * vg + (1 - a) * gris(l), lb = luz([g, g, g]); peor = Math.min(peor, (Math.max(lb, sv) + 0.05) / (Math.min(lb, sv) + 0.05)); });
      if (peor >= objetivo) return Math.round(a * 100) / 100;
    }
    return 1;
  }
  function elegir(L, objetivo) {
    var ac = veloPara(PAR.claro, L, objetivo), ao = veloPara(PAR.oscuro, L, objetivo);
    var modo = ac < ao || (ac === ao && (L[0] + L[1]) / 2 >= 0.18) ? "claro" : "oscuro", P = PAR[modo], a = modo === "claro" ? ac : ao;
    return { modo: modo, tinta: P.tinta, suave: P.suave, alfa: a, velo: "rgba(" + P.velo.join(",") + "," + a + ")", luz: L };
  }
  function aplicar(el, o) {
    o = o || {}; if (!el || !el.getBoundingClientRect) return null;
    var r = elegir(detras(o.zona || el, o.fuera || el), o.objetivo || 4.5);
    el.setAttribute("data-sa-sobre", r.modo); el.style.setProperty("--sa-velo", r.velo);
    return r;
  }
  function para(color) { var c = rgb(color); if (!c) return "claro"; var l = luz(c); return (l + 0.05) / (luz(rgb(PAR.claro.suave)) + 0.05) >= (luz(rgb(PAR.oscuro.suave)) + 0.05) / (l + 0.05) ? "claro" : "oscuro"; }
  w.SATinta = { aplicar: aplicar, elegir: elegir, detras: detras, para: para, contraste: contraste, PAR: PAR };
})(window, document);

/* El encabezado píldora (Juan, 11-dic-2026, banco «Encabezado que se minimiza al escribir»: B · Píldora arriba, en todas
   las pantallas). Al tocar un campo de texto, el encabezado de la página se esconde y deja arriba una píldora con su título;
   tocarla, tocar fuera del campo o mandar lo devuelve. Uno para todas las páginas que cargan este archivo: el encabezado es
   el que lleva data-sa-encabezado o, si no, el primer <header> que se ve arriba (fuera de diálogos y de la capa de Alma, que
   tiene el suyo: el chat de la roca ya se encoge solo). Movimiento: el Motion Insignia (Decisión 029), solo alto, transform y
   opacidad; reducir movimiento lo hace sin animar. Decisión 033 (docs/decisiones/033-vidrio-del-momento.md) */
(function (w, d) {
  if (w.SAEncabezado || !d.addEventListener) return;
  var E = { cab: null, pil: null, t: 0, esp: 0 }, D = "var(--insignia-d,520ms) var(--insignia-curva,cubic-bezier(.34,1.36,.5,1))";
  var CSS = ".sa-enc-pil{position:fixed;top:max(8px,calc(env(safe-area-inset-top,0px) + 4px));left:50%;z-index:870;height:38px;max-width:min(78vw,420px);box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:0 12px 0 14px;" +
    "border:1px solid #EEEAE6;border-radius:999px;background:#fff;color:#3E3F3F;box-shadow:0 8px 20px -10px rgba(60,45,35,.45);font:600 14px Montserrat,-apple-system,system-ui,sans-serif;white-space:nowrap;cursor:pointer;" +
    "transform:translate(-50%,-14px) scale(.5);opacity:0;visibility:hidden;pointer-events:none;transition:transform " + D + ",opacity 180ms ease,visibility 0s linear var(--insignia-d,520ms);-webkit-tap-highlight-color:transparent}" +
    ".sa-enc-pil span{overflow:hidden;text-overflow:ellipsis}.sa-enc-pil svg{flex:none;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}" +
    ".sa-enc-pil.on{transform:translate(-50%,0) scale(1);opacity:1;visibility:visible;pointer-events:auto;transition:transform " + D + " 60ms,opacity 180ms ease 60ms,visibility 0s}" +
    ".sa-enc-fuera{height:0!important;min-height:0!important;padding-top:0!important;padding-bottom:0!important;margin-top:0!important;margin-bottom:0!important;border-top-width:0!important;border-bottom-width:0!important;opacity:0!important;overflow:hidden!important;pointer-events:none!important}" +
    "@media (prefers-reduced-motion:reduce){.sa-enc-pil,.sa-enc-pil.on{transition:none}}";
  function quieto() { try { return w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  function campo(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    if (el.nodeName === "TEXTAREA") return !el.readOnly && !el.disabled;
    if (el.nodeName !== "INPUT" || el.readOnly || el.disabled) return false;
    return /^(text|search|email|url|tel|password|number)$/.test(String(el.type || "text").toLowerCase());
  }
  function fuera(el) { return !!(el.closest && el.closest("#sa-nav-root,.san-scope,[data-sa-sin-encabezado]")); }
  /* el encabezado de la página para ese campo (null si no hay o si el campo está dentro de él) */
  function encabezado(el) {
    var c = d.querySelector("[data-sa-encabezado]");
    if (!c) {
      var caja = el.closest && el.closest("dialog,[role=dialog],[aria-modal=true]"), hs = (caja || d).querySelectorAll("header");
      for (var i = 0; i < hs.length && !c; i++) {
        var x = hs[i]; if (fuera(x) || (!caja && x.closest("dialog,[role=dialog],[aria-modal=true]"))) continue;
        var r = x.getBoundingClientRect(); if (r.height < 24 || r.bottom <= 0 || r.top > 140) continue;
        var cs = w.getComputedStyle(x); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) continue;
        c = x;
      }
    }
    return c && !c.contains(el) ? c : null;
  }
  function titulo(c) {
    var t = null; ["h1", "h2", "[class*=tit] b", "[class*=tit]", "b,strong"].some(function (q) { t = c.querySelector(q); return t && String(t.textContent || "").trim(); });
    var s = String((t && t.textContent) || d.title || "").replace(/\s+/g, " ").trim();
    return s.length > 42 ? s.slice(0, 41) + "…" : s;
  }
  function pildora() {
    if (E.pil) return E.pil;
    if (!d.getElementById("sa-enc-css")) { var st = d.createElement("style"); st.id = "sa-enc-css"; st.textContent = CSS; (d.head || d.documentElement).appendChild(st); }
    var b = d.createElement("button"); b.type = "button"; b.className = "sa-enc-pil"; b.setAttribute("aria-label", "Mostrar el encabezado"); b.tabIndex = -1;
    b.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); });   // que el campo no pierda el foco antes del click
    b.addEventListener("click", function () { mostrar(); var a = d.activeElement; if (campo(a) && a.blur) a.blur(); });
    d.body.appendChild(b); E.pil = b; return b;
  }
  /* B · Píldora arriba: el encabezado se va (su alto a 0) y aparece la píldora con su título */
  function esconder(c) {
    if (E.cab === c) return;
    if (E.cab) mostrar(true);
    clearTimeout(E.t); E.cab = c;
    var r = c.getBoundingClientRect(), mov = !quieto();
    c.style.height = r.height + "px"; c.style.boxSizing = "border-box";
    if (mov) { c.style.transition = "height " + D + ",padding " + D + ",margin " + D + ",opacity 200ms ease"; void c.offsetHeight; }
    c.classList.add("sa-enc-fuera"); c.setAttribute("aria-hidden", "true");
    var p = pildora(); p.firstChild.textContent = titulo(c); p.classList.add("on");
  }
  function mostrar(ya) {
    var c = E.cab; if (!c) return; E.cab = null; clearTimeout(E.t);
    if (E.pil) E.pil.classList.remove("on");
    c.classList.remove("sa-enc-fuera"); c.removeAttribute("aria-hidden");
    var limpia = function () { if (E.cab === c) return; c.style.height = c.style.transition = c.style.boxSizing = ""; };
    if (ya || quieto()) limpia(); else E.t = setTimeout(limpia, 600);
  }
  d.addEventListener("focusin", function (e) {
    var el = e.target; if (!campo(el) || fuera(el)) return;
    clearTimeout(E.esp); var c = encabezado(el); if (c) esconder(c);
  }, true);
  /* tocar fuera o mandar (el campo pierde el foco): vuelve, salvo que el foco pase a otro campo */
  d.addEventListener("focusout", function () {
    clearTimeout(E.esp);
    E.esp = setTimeout(function () { var a = d.activeElement; if (!(campo(a) && !fuera(a))) mostrar(); }, 140);
  }, true);
  /* mandar también lo devuelve (el campo puede seguir con el foco); al volver a escribir se esconde otra vez */
  d.addEventListener("submit", function () { mostrar(); }, true);
  d.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && e.target && e.target.nodeName === "INPUT" && campo(e.target)) setTimeout(mostrar, 0); }, true);
  d.addEventListener("input", function (e) { var el = e.target; if (E.cab || !campo(el) || fuera(el)) return; var c = encabezado(el); if (c) esconder(c); }, true);
  w.SAEncabezado = { esconder: function (el) { var c = el && el.nodeType === 1 ? (el.matches("header,[data-sa-encabezado]") ? el : encabezado(el)) : null; if (c) esconder(c); return !!c; }, mostrar: function () { mostrar(); }, abierto: function () { return !E.cab; } };
})(window, document);

/* Los Temporizadores con Alma (Juan, 12-dic-2026: «Me gustaría poder pedirle temporizadores a Alma… si se lo pido en casa,
   el temporizador debería sonar en las bocinas… cuando estoy afuera… solamente en el celular. Usemos el mismo estilo de
   temporizador que estamos haciendo para cocina»; apps-script/temporizador.js, specs/2026-12-12-temporizadores).
   La lista vive en el Hub; en la app la cuida Temporizadores.swift (la notificación, la bocina) y avisa a cualquier página
   con AlmaTemporizador.evento({ lista, sonando }). Aquí, una sola cosa: el halo. Es el MISMO Halo temporizador de la Cocina
   (SANav.rocaTemporizador, ninguna copia) con el que termina primero; si el Joule cocina, gana la cocción (coccionJoule).
   Al terminar, el arco se cierra y late en coral con «¡listo!» mientras suena (40 s, lo que dura la alarma).
   Fuera de la app (la computadora): la lista se pide al Hub al abrir, al volver a la página y cuando el chat pone o quita
   uno (el evento «alma-temporizador-cambio» de js/sa-chat.js); al terminar, con la página a la vista, suena aquí.
   La voz de las web apps lo pide con herramienta(p) (js/alma-voz.js). Liviana: un reloj de 1 s solo mientras cuenta y se ve.
   #temporizador-demo en cualquier página: uno de 20 s para mirarlo, sin el Hub. */
(function temporizadorAlma(w, d) {
  "use strict";
  var app = w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma;
  var demo = /temporizador-demo/.test(String(w.location && w.location.hash || ""));
  var SUENA_S = 40, ALARMA = "https://hub.spacioam.com/assets/alma/sonidos/temporizador-fin.mp3";
  var L = [], sonando = {}, tic = 0, pedido = 0, sonados = {};
  function ahora() { return Date.now(); }
  function cuenta(t) { return { id: String(t.id || ""), nombre: String(t.nombre || ""), fin: +t.fin || 0, seg: +t.seg || 0, suena: String(t.suena || ""), dueno: String(t.dueno || "") }; }
  /* El que manda en el halo: el primero que suena o, si ninguno, el que termina primero. */
  function primero() {
    var n = ahora(), vivos = L.filter(function (t) { return t.fin > n - SUENA_S * 1000; });
    var s = vivos.filter(function (t) { return sonando[t.id] || (t.fin <= n && t.fin > n - SUENA_S * 1000); })[0];
    return s || vivos.filter(function (t) { return t.fin > n; })[0] || null;
  }
  /* La «cocción» que entiende el halo (rocaTjEstado): cocinando con su fin y su largo exacto, o terminó y late. */
  function halo() {
    var t = primero(); if (!t) return null;
    if (t.fin <= ahora()) return { activa: true, fase: "termino", alarma: true, fin_texto: "¡listo!" };
    return { activa: true, fase: "cocinando", fin: t.fin / 1000, total_s: t.seg, minutos: t.seg / 60 };
  }
  function cocinando() { try { var c = w.AlmaCoccion && w.AlmaCoccion.estado(); return !!(c && c.activa); } catch (x) { return false; } }
  function pintar() {
    if (cocinando()) return;   // la cocción del Joule tiene el halo (coccionJoule)
    try { if (w.SANav && w.SANav.rocaTemporizador) w.SANav.rocaTemporizador(null, halo()); } catch (x) {}
    try { w.dispatchEvent(new CustomEvent("alma-temporizador", { detail: { lista: L.slice(), primero: primero() } })); } catch (x) {}
    if (!app) sonarAqui();
  }
  /* Sin la app, con la página a la vista: la alarma suena aquí una vez por temporizador. */
  function sonarAqui() {
    var n = ahora();
    L.forEach(function (t) {
      if (t.fin > n || t.fin < n - 5000 || sonados[t.id] || d.visibilityState === "hidden") return;
      sonados[t.id] = 1;
      try { var a = new Audio(ALARMA); a.volume = 0.9; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (x) {}
    });
  }
  function seguir() {
    var hay = !!primero() && d.visibilityState !== "hidden";
    if (hay && !tic) tic = setInterval(function () { pintar(); if (!primero() || d.visibilityState === "hidden") { clearInterval(tic); tic = 0; pintar(); } }, 1000);
    else if (!hay && tic) { clearInterval(tic); tic = 0; }
  }
  /* Lo que cuenta la app (Temporizadores.swift) o lo que contestó el Hub: la lista entera. */
  function evento(e) {
    if (!e || typeof e !== "object") return;
    L = (Array.isArray(e.lista) ? e.lista : []).map(cuenta).filter(function (t) { return t.id && t.fin; }).sort(function (a, b) { return a.fin - b.fin; });
    sonando = {}; (Array.isArray(e.sonando) ? e.sonando : []).forEach(function (id) { sonando[String(id)] = 1; });
    pintar(); seguir();
  }
  /* El Hub con la sesión de la página (como el Modo instrucción de alma/inicio.html), sin tocar alma-client.js. */
  function hub(extra) {
    var dd = w.ALMA && w.ALMA.destino ? w.ALMA.destino() : null;
    if (!dd || !dd.url || !w.fetch) return Promise.resolve({ ok: false, error: "no_url" });
    var ses = null; try { ses = w.SAAuth && w.SAAuth.session ? w.SAAuth.session() : null; } catch (x) {}
    return fetch(dd.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: "temporizador", token: dd.token, session: ses }, extra || {})) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: "red" }; });
  }
  /* Pedir la lista otra vez: a la app (que además toma los que se pidieron por chat en esta página) o al Hub. */
  function refrescar(reclamar) {
    if (demo) return;
    if (app) { try { app.postMessage({ accion: "temporizador", que: "sincronizar", reclamar: !!reclamar }); } catch (x) {} return; }
    var yo = ++pedido;
    hub({ accion: "ver" }).then(function (r) { if (yo === pedido && r && r.ok) evento({ lista: r.lista }); });
  }
  /* La voz de las web apps (js/alma-voz.js): pone, mira o quita en el Hub y contesta la frase que dice Alma. Aquí no hay
     bocinas ni notificaciones: suena en esta página si sigue abierta (y en el iPhone, que lo toma en su próxima vuelta). */
  function texto(s) { s = Math.max(0, Math.round(s)); if (s < 60) return s + " s"; var m = Math.ceil(s / 60), h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + r + " min" : "") : m + " min"; }
  function herramienta(p) {
    p = p || {};
    var acc = String(p.accion || "ver");
    return hub({ accion: acc === "poner" || acc === "cancelar" ? acc : "ver", segundos: +p.segundos || 0, nombre: p.nombre || "", cual: p.cual || "" }).then(function (r) {
      if (!r || !r.ok) return "No pude " + (acc === "poner" ? "poner" : acc === "cancelar" ? "quitar" : "ver") + " el temporizador" + (r && r.error && r.error !== "red" && r.error !== "no_url" && r.error !== "session" ? ": " + r.error : " ahora") + ". Díselo en una frase.";
      evento({ lista: r.lista });
      var n = ahora();
      if (acc === "poner" && r.t) return "Listo: temporizador de " + texto(r.t.seg) + (r.t.nombre ? " para " + r.t.nombre : "") + ". Desde aquí suena en esta página y en tu iPhone.";
      if (acc === "cancelar") return r.quitados && r.quitados.length ? "Quitado: " + r.quitados.map(function (t) { return t.nombre || texto(t.seg); }).join(", ") + "." : "No encontré cuál quitar: pregúntale cuál.";
      var v = (r.lista || []).filter(function (t) { return t.fin > n; });
      return v.length ? v.map(function (t) { return (t.nombre || "Temporizador de " + texto(t.seg)) + ": faltan " + texto((t.fin - n) / 1000); }).join(". ") + "." : "No hay temporizadores corriendo.";
    });
  }
  function parar() { if (app) { try { app.postMessage({ accion: "temporizador", que: "parar" }); } catch (x) {} } sonando = {}; pintar(); }
  w.AlmaTemporizador = { evento: evento, halo: halo, lista: function () { return L.slice(); }, refrescar: refrescar, herramienta: herramienta, parar: parar, _primero: primero };
  if (w.addEventListener) w.addEventListener("alma-temporizador-cambio", function () { refrescar(true); });
  if (d.addEventListener) d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") refrescar(false); seguir(); });
  if (demo) setTimeout(function () { var n = ahora(); evento({ lista: [{ id: "demo", nombre: "Pasta", seg: 20, fin: n + 20000 }] }); }, 900);
  else setTimeout(function () { refrescar(false); }, app ? 1200 : 2500);   // la roca y la sesión pueden armarse después
})(window, document);

/* ── Versión nueva sin cerrar la app (Juan, 4-dic-2026: «estoy viendo una versión anterior de Pendientes, notificaciones
   y pruebas») ── La app de Alma deja la página abierta por días: tirar hacia abajo solo refresca los datos y la página
   se recargaba solo si iOS la cerraba, así que Pendientes, los avisos y Pruebas seguían con el código del día en que se
   abrió. Ahora, al volver a la página (20 s o más fuera, como mucho cada 3 min; vigía de 13-dic, abajo) y al tirar hacia abajo (sa-tirar.js),
   se pide la página al servidor y se compara con la cargada: los ?v= de sus scripts y el código que va dentro de la
   página (los <script> sin src). El tamaño no sirve: Cloudflare le agrega bytes a la página cargada y no a la pedida. Si cambió, se recarga, pero nunca en una llamada, con la voz, con un audio sonando o con algo escrito sin
   mandar: espera a que se desocupe. Si después de recargar sigue «distinta», no vuelve a intentar (nada de bucles).
   Solo en hub.spacioam.com. Una página puede decir que está ocupada con window.SAOcupada = function () { return true; }.
   Guardia 5-dic-2026 (Juan: «abro una notificación, me abre la conversación, después se sale al menú y se actualiza»):
   con decenas de publicaciones al día, casi cada vuelta recargaba la página encima de lo que Juan abría. Ahora tampoco
   recarga si tocaste la pantalla hace menos de 20 s (estás usándola), el Hub solo se deja recargar en el bento
   (index.html · SAOcupada) y la página guarda en su dirección la conversación abierta, así la recarga vuelve a ella.
   Y para no gastar memoria al volver (el Hub pesa más de 1 MB): solo se arma el documento del servidor para comparar
   cuando su huella cambió desde la última vez que se miró.
   Vigía 13-dic-2026 (Juan: «estamos haciendo muchos cambios y ninguno lo veo aplicado»; Los 4 en la barra, #1620): la caja
   negra mostró el inicio de su aparato cargado 2 min antes de que se publicara el cambio, y nada lo volvía a revisar: la
   página se queda a la vista (el iPad en casa nunca se esconde), volver antes de 60 s no contaba y entre una revisión y
   otra pasaban 10 min. Ahora: al volver tras 20 s fuera, al volver de la memoria del navegador (pageshow) y, a la vista,
   cada 4 min (un solo temporizador que no corre escondido); como mucho una pregunta cada 3 min. La recarga sigue
   esperando a que la página esté libre (lo de arriba). Lo revisa .github/version-nueva.js. */
(function (w, d) {
  if (w.SAVersion || !w.fetch || !w.DOMParser || location.hostname !== "hub.spacioam.com") return;
  var CLAVE = "sa_version_recargada", fuera = 0, ultima = 0, mirando = null, pendiente = "", reloj = 0, igual = "", toque = 0;
  function tocar() { toque = Date.now(); }
  d.addEventListener("pointerdown", tocar, true); d.addEventListener("keydown", tocar, true);
  function guardado(v) { try { if (v == null) return w.sessionStorage.getItem(CLAVE) || ""; w.sessionStorage.setItem(CLAVE, v); } catch (e) {} return ""; }
  /* Los ?v= de scripts y estilos, y el código de los <script> sin src, de un documento (el cargado o el del servidor). */
  function partes(doc) {
    var v = [], s = [];
    Array.prototype.forEach.call(doc.querySelectorAll("script[src],link[href]"), function (e) { var a = e.getAttribute("src") || e.getAttribute("href") || ""; if (/[?&]v=/.test(a)) v.push(a); });
    Array.prototype.forEach.call(doc.querySelectorAll("script:not([src])"), function (e) { var t = String(e.textContent || "").replace(/\r\n?/g, "\n").trim(); if (t) s.push(t); });
    return { v: v, s: s };
  }
  /* ¿El HTML del servidor trae algo que la página cargada no tiene? (Lo que la página agrega después no cuenta.) */
  function distinta(t) {
    var suya = partes(new w.DOMParser().parseFromString(t, "text/html")), mia = partes(d);
    return suya.v.some(function (x) { return mia.v.indexOf(x) < 0; }) || suya.s.some(function (x) { return mia.s.indexOf(x) < 0; });
  }
  function firma(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + ":" + (h >>> 0).toString(36); }
  function ocupado() {
    if (toque && Date.now() - toque < 20000) return true;   // la estás usando: espera a que la dejes quieta
    try { if (typeof w.SAOcupada === "function" && w.SAOcupada()) return true; } catch (e) {}
    try { if (typeof w.AlmaVozAqui === "function" && w.AlmaVozAqui()) return true; } catch (e) {}
    var o = d.querySelector("#sa-nav-root .san-ov"); if (o && o.classList.contains("on") && !o.classList.contains("quieta")) return true;   // la llamada de Alma (en el inicio la escena de la roca está «on» y «quieta» sin llamada)
    var m = d.querySelectorAll("audio,video"); for (var i = 0; i < m.length; i++) if (!m[i].paused && !m[i].ended) return true;
    var a = d.activeElement; if (a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.nodeName)) && String(a.isContentEditable ? a.textContent : a.value || "").trim()) return true;
    var ts = d.querySelectorAll("textarea"); for (var j = 0; j < ts.length; j++) if (ts[j].offsetParent !== null && !ts[j].readOnly && String(ts[j].value || "").trim()) return true;   // un borrador sin mandar
    return false;
  }
  function intentar() {
    clearTimeout(reloj); if (!pendiente) return;
    if (d.visibilityState !== "visible" || ocupado()) { reloj = setTimeout(intentar, 30000); return; }
    guardado(pendiente); if (w.SARecarga) w.SARecarga.recargar("version: la página cambió en el servidor");   // la única recarga (js/sa-sesion.js)
  }
  /* Pide la página al servidor; si es otra, recarga en cuanto se pueda. Devuelve una promesa con true si hay versión nueva. */
  function revisar(ya) {
    if (mirando) return mirando;
    if (!ya && Date.now() - ultima < 180000) return Promise.resolve(false);   // como mucho cada 3 min
    ultima = Date.now();
    mirando = w.fetch(location.href.split("#")[0], { cache: "no-store", credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (t) {
        mirando = null; if (!t) return false;
        var f = firma(t); if (f === igual) return false;   // el mismo HTML que la última vez que se vio igual: ni se arma
        if (!distinta(t)) { igual = f; return false; }
        if (guardado() === f) return false;   // ya se recargó por esta y sigue igual: no hay bucle
        pendiente = f; intentar(); return true;
      }, function () { mirando = null; return false; });
    return mirando;
  }
  /* a la vista, cada 4 min: un solo temporizador, que se vuelve a armar solo si la página se ve (escondida no corre) */
  var vigia = 0;
  function vigilar() { clearTimeout(vigia); vigia = setTimeout(function () { if (d.visibilityState === "visible") { revisar(); vigilar(); } }, 240000); }
  d.addEventListener("visibilitychange", function () {
    if (d.visibilityState === "hidden") { fuera = Date.now(); clearTimeout(vigia); return; }
    vigilar();
    if (fuera && Date.now() - fuera >= 20000) revisar();
    if (pendiente) intentar();
  });
  if (w.addEventListener) w.addEventListener("pageshow", function (e) { if (e && e.persisted) revisar(true); });   // volvió de la memoria del navegador (bfcache)
  vigilar();
  w.SAVersion = { revisar: revisar, ocupado: ocupado, distinta: distinta };
})(window, document);
/* EL MENÚ ÚNICO (Juan, 11-dic-2026, banco «Menú único y cielo por hora», T6 de specs/2026-12-11-menu-unico: «Creo que
   todavía no me has entendido el concepto del menú de navegación»). UNA sola pieza, SAMenu, para el menú de abajo del
   inicio, el menú del Tablero y las pestañas de arriba del Centro de mando. Una píldora: la opción elegida lleva icono y
   nombre; las demás, solo el icono. Al cambiar, la píldora viaja, crece y el nombre entra. Cada cambio sortea un
   movimiento (Salta, Se rellena, Gelatina, Gota, Se desliza; nunca el mismo dos veces seguidas), también mientras el dedo
   se desliza sobre el menú (al soltar se abre lo elegido, si la página lo quiere: abreAlRecorrer). De pie es una fila; acostado o en la columna del Tablero, una
   columna (eje «y»), y se ve igual. El vidrio es el de la fase (--vid-*, SAVidrio: Decisión 035).
   Adopta los botones que ya existen (no los copia): conservan su id, sus datos y lo que hacen al tocarlos; SAMenu solo los
   acomoda y mueve la píldora. Liviano: un solo bucle por menú, que se apaga quieto; si no caben, la fila se desliza (sin
   elegir al deslizar). Con «reducir movimiento», todo en su lugar sin resortes.
   Estirada (Juan, 12-dic-2026, banco de Ajustes): en la columna, con estira: "der" (o "izq" si el menú va a la derecha), la
   elegida no pone su nombre debajo del icono: el botón se estira hacia ese lado y muestra el nombre, como en la fila.
   Centrada (Juan, 16-dic-2026, T8 de specs/2026-12-16-moments-v3: «la opción seleccionada tiene que estar centrada justo
   en el centro del menú»): con centrada: true (solo la Barra del inicio), la fila se traslada para que la elegida quede al
   centro del marco, con el resorte calmado; lo que cae fuera se corta en la orilla del vidrio y se desvanece. En la fila, ese
   centro es el de la PANTALLA, no el del marco (Juan, 16-dic-2026: «el botón de la cámara del menú de navegación debe estar
   justo debajo del botón del obturador»): la Cámara queda en el mismo x que el obturador de Moments. Deslizar de
   lado arrastra la fila y elige la que pasa por el centro (al soltar se abre); deslizar de arriba abajo no es del menú (lo
   deja a los botones). Decisión 064 (docs/decisiones/064-camara-al-centro.md)
   SAMenu.crear(marco, { botones, eje: "x"|"y", invertido, estira, escala, sel, vidrio, nv, centrada, abreAlRecorrer }) → { elegir(i|el, {animar, aviso}),
   sel(), medir(), eje(e, invertido, estira), escala(k), estado() }. Lo revisa .github/menu-unico.js. */
(function (w, d) {
  if (w.SAMenu) return;
  var RM = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches);
  /* Las medidas del banco (el teléfono; en pantalla grande, por la escala): ranura = el lugar de un icono solo; pil = el alto
     de la píldora; pil_v = el largo de la elegida en la columna; grueso = el ancho del menú. */
  var MED = { ranura: 40, ranura_min: 32, pil: 44, pil_v: 58, ico: 22, hueco: 2, pad: 7, letra: 13, letra_v: 9.5, ico_x: 12, letra_x: 7, fin_x: 15, grueso: 58 };
  /* Los movimientos (los del banco; k: rigidez del resorte en 1/s², z: su amortiguación) */
  var EF = {
    salta: { nombre: "Salta", dur_ms: 380, alto: .34, aplasta: 2.2, k: 520, z: .3 },
    rellena: { nombre: "Se rellena", vacia_ms: 240, nace: .3, k: 300, z: .8, llena: 9 },
    gelatina: { nombre: "Gelatina", k: 230, z: .36, kw: 360, zw: .24, items_k: 300, items_z: .55, blando: .55 },
    gota: { nombre: "Gota", k_punta: 640, z_punta: .85, k_cola: 110, z_cola: .92, adelgaza: .45 },
    desliza: { nombre: "Se desliza", z: .86 }
  };
  var ETQ = { entra: 16, sale: 22, pop_k: 420, pop_z: .38 };   // el nombre: cómo aparece (1/s) y su brinquito
  var DEDO_PX = 8;                                            // lo que se mueve el dedo antes de contar como deslizar
  var RES = (function () { try { if (w.SAMov && w.SAMov.acordeon) { var a = w.SAMov.acordeon(1); if (a && a.OM) return { k: a.OM * a.OM, z: a.Z }; } } catch (e) {} return { k: 170, z: .8 }; })();   // el resorte calmado
  var CSS = ".sa-menu{position:relative;display:block;box-sizing:border-box;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;scrollbar-width:none;overscroll-behavior:contain}" +
    ".sa-menu::-webkit-scrollbar{display:none}.sa-menu[data-eje=x]{max-width:100%;overflow:visible}.sa-menu[data-eje=y]{max-height:100%;overflow:visible}" +
    ".sa-menu.sa-menu-larga[data-eje=x]{overflow-x:auto;overflow-y:hidden;touch-action:pan-x}.sa-menu.sa-menu-larga[data-eje=y]{overflow-y:auto;overflow-x:hidden;touch-action:pan-y}" +
    ".sa-menu.sa-menu-centrada{overflow:hidden}" +
    ".sa-menu.sa-menu-vidrio{border-radius:999px;background:var(--vid-barra);-webkit-backdrop-filter:var(--vid-filtro);backdrop-filter:var(--vid-filtro);box-shadow:inset 0 0 0 1px var(--vid-luz),var(--vid-sombra)}" +
    ".sa-menu>.sa-menu-op{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:transparent;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;color:var(--vid-ico,rgba(46,42,85,.78));cursor:pointer;overflow:hidden;z-index:1;transform-origin:50% 50%;flex:none;display:block;min-width:0;min-height:0;border-radius:22px;font-size:0;letter-spacing:-.01em;transition:color .3s ease}" +
    ".sa-menu>.sa-menu-op[hidden]{display:none}.sa-menu>.sa-menu-op[aria-selected=true]{color:var(--vid-nom-on,#B3553E)}.sa-menu>.sa-menu-op[aria-selected=true] svg{color:var(--vid-ico-on,#E9826A)}" +
    ".sa-menu>.sa-menu-op svg{position:absolute;left:0;top:0;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;transform-origin:50% 50%}" +
    ".sa-menu>.sa-menu-op .sa-menu-nom{position:absolute;left:0;top:0;display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;font-weight:600;line-height:1;pointer-events:none}" +
    ".sa-menu>.sa-menu-op:focus-visible{outline:2px solid #E9826A;outline-offset:-2px}" +
    ".sa-menu>.sa-menu-pil,.sa-menu>.sa-menu-fant{position:absolute;left:0;top:0;border-radius:999px;background:var(--vid-pil,#FFFFFF);box-shadow:0 2px 10px -2px rgba(0,0,0,.18),inset 0 0 0 .5px rgba(0,0,0,.04);pointer-events:none;z-index:0}" +
    ".sa-menu>.sa-menu-fant{opacity:0}";
  function hoja() { if (d.getElementById("sa-menu-css") || !d.head) return; var s = d.createElement("style"); s.id = "sa-menu-css"; s.textContent = CSS; d.head.appendChild(s); }
  function cl(x, a, b) { if (a === undefined) { a = 0; b = 1; } return Math.max(a, Math.min(b, x)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sm(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function muelle(x, v, t, k, z, h) { var a = -k * (x - t) - 2 * z * Math.sqrt(k) * v; v += a * h; return [x + v * h, v]; }
  var medidor = null;
  function anchoTexto(t, px) { try { if (!medidor) medidor = d.createElement("canvas").getContext("2d"); medidor.font = "600 " + px + "px Montserrat, -apple-system, system-ui, sans-serif"; return Math.ceil(medidor.measureText(t).width); } catch (e) { return Math.ceil(String(t).length * px * .56); } }
  var ULTIMO = null;   // el último movimiento sorteado (de todos los menús: nunca el mismo dos veces seguidas)
  function sortear() { var L = Object.keys(EF).filter(function (k) { return k !== ULTIMO; }); var k = L[Math.floor(Math.random() * L.length)]; ULTIMO = k; return k; }
  function nombreDe(b) { var s = b.querySelector(".sa-menu-nom"); return s ? s.textContent : (b.getAttribute("aria-label") || b.textContent || "").trim(); }
  /* Un botón dentro del menú: el icono (su primer svg) y el nombre en .sa-menu-nom (si era texto suelto, se envuelve) */
  function preparar(b) {
    b.classList.add("sa-menu-op"); b.setAttribute("role", "tab");
    if (!b.querySelector(".sa-menu-nom")) {
      var t = "", quita = [];
      [].forEach.call(b.childNodes, function (n) { if (n.nodeType === 3 && n.textContent.trim()) { t += n.textContent.trim(); quita.push(n); } else if (n.nodeType === 1 && n.tagName === "SPAN") { t += n.textContent.trim(); quita.push(n); } });
      quita.forEach(function (n) { b.removeChild(n); });
      var sp = d.createElement("span"); sp.className = "sa-menu-nom"; sp.textContent = t || (b.getAttribute("aria-label") || ""); sp.setAttribute("aria-hidden", "true");
      var svg = b.querySelector("svg"); if (svg && svg.nextSibling) b.insertBefore(sp, svg.nextSibling); else b.appendChild(sp);
    }
    var sv = b.querySelector("svg"); if (sv) sv.setAttribute("aria-hidden", "true");
  }

  function crear(marco, o) {
    o = o || {}; hoja();
    var M = { marco: marco, eje: o.eje === "y" ? "y" : "x", inv: !!o.invertido, est: o.estira === "izq" ? "izq" : o.estira ? "der" : "", k: +o.escala || 1, bs: [], sel: 0, w: [], vw: [], lab: [], lsc: [], vlsc: [], raf: 0, tPrev: 0, quieto: true,
      I: { a: 0, b: 0, va: 0, vb: 0, n: 0, sq: 0, vsq: 0, op: 1, ef: "desliza", t: 1, c0: 0, w0: 0, n0: 0, dir: 1, aterriza: true, fant: null }, dedo: null, largo: 0, g: null, alSoltar: o.alSoltar || null, alRec: o.abreAlRecorrer,
      cen: !!o.centrada, off: 0, voff: 0, lf: 0, mid: 0 };   // centrada: off = cuánto se traslada la fila; lf = el largo del marco; mid = dónde cae el centro de la pantalla en el marco
    marco.classList.add("sa-menu"); if (o.vidrio) marco.classList.add("sa-menu-vidrio"); if (M.cen) marco.classList.add("sa-menu-centrada"); marco.setAttribute("role", "tablist"); marco.setAttribute("data-eje", M.eje);
    var pil = d.createElement("i"), fant = d.createElement("i"); pil.className = "sa-menu-pil"; fant.className = "sa-menu-fant"; pil.setAttribute("aria-hidden", "true"); fant.setAttribute("aria-hidden", "true");
    marco.insertBefore(fant, marco.firstChild); marco.insertBefore(pil, marco.firstChild);
    M.bs = [].slice.call(o.botones || marco.querySelectorAll("button"));
    M.bs.forEach(function (b, i) {
      preparar(b); if (b.parentNode !== marco) marco.appendChild(b);
      /* tocar (o el teclado): la píldora va a esa opción; lo que hace el botón lo hacen sus propios oyentes */
      b.addEventListener("click", function () { elegir(i, { animar: true }); });
    });
    M.sel = Math.max(0, o.sel != null ? +o.sel : 0);
    function vis() { var L = []; M.bs.forEach(function (b, i) { if (!b.hidden) L.push(i); }); return L; }
    /* La geometría: el largo de cada opción (la elegida con su nombre) y la ranura de las demás */
    function geo() {
      var k = M.k, V = vis(), vert = M.eje === "y", g = { vert: vert, V: V, k: k, est: vert ? M.est : "" };
      g.ranura = MED.ranura * k; g.hueco = MED.hueco * k; g.pad = MED.pad * k; g.ico = MED.ico * k; g.cross = (vert ? MED.grueso - 10 : MED.pil) * k; g.grueso = MED.grueso * k;
      g.ancho = M.bs.map(function (b) { return (MED.ico_x + MED.ico + MED.letra_x + MED.fin_x) * k + anchoTexto(nombreDe(b), MED.letra * k); });   // la elegida en la fila (o estirada)
      g.pl = M.bs.map(function (b, i) { return vert ? (g.est ? MED.pil : MED.pil_v) * k : g.ancho[i]; });
      return g;
    }
    function objetivo(g, sel) {
      var u = g.pad, st = [], wd = [];
      M.bs.forEach(function (b, i) { var w0 = b.hidden ? 0 : i === sel ? g.pl[i] : g.ranura; st.push(u); wd.push(w0); if (!b.hidden) u += w0 + g.hueco; });
      return { st: st, wd: wd, fin: u - g.hueco + g.pad };
    }
    /* ¿cabe? si no, el menú se desliza (y deslizar ya no elige) */
    function medir() {
      M.g = geo(); var T = objetivo(M.g, M.sel); M.largo = T.fin;
      var vert = M.eje === "y";
      marco.setAttribute("data-eje", M.eje);
      marco.style[vert ? "height" : "width"] = T.fin.toFixed(1) + "px"; marco.style[vert ? "width" : "height"] = M.g.grueso.toFixed(1) + "px";
      marco.style[vert ? "maxWidth" : "maxHeight"] = "";
      var lf = vert ? marco.clientHeight : marco.clientWidth, cabe = lf >= T.fin - 1;
      /* centrada: nunca se desliza como lista; la fila se traslada dentro del marco (su largo de verdad, lf) */
      M.lf = M.cen ? (lf > 0 ? lf : T.fin) : T.fin; centroPantalla();
      marco.classList.toggle("sa-menu-larga", !cabe && !M.cen);
      asentar(); return M;
    }
    /* centrada: en la fila, la meta es el centro de la PANTALLA (justo debajo del obturador de Moments), medido en el marco;
       las demás se cortan en la orilla del vidrio, pero la elegida nunca: si el marco no llega tan lejos (pocas opciones en
       una pantalla ancha), queda lo más cerca que cabe entera (metaDe). En la columna (acostado, el obturador va a la
       derecha), el centro del marco. Decisión 064 (docs/decisiones/064-camara-al-centro.md) */
    function centroPantalla() {
      M.mid = M.lf / 2; if (!M.cen || M.eje === "y") return M.mid;
      var r = marco.getBoundingClientRect(), vw = d.documentElement.clientWidth || w.innerWidth, s = marco.offsetWidth ? r.width / marco.offsetWidth : 1;
      if (r.width > 0 && vw > 0 && s > 0) M.mid = cl((vw / 2 - r.left) / s - marco.clientLeft, 0, M.lf);
      return M.mid;
    }
    function metaDe(g, sel, T) { var m = T.wd[sel] / 2 + g.pad; return M.lf < 2 * m ? M.lf / 2 : cl(M.mid, m, M.lf - m); }
    /* centrada: el traslado que deja a la elegida en la meta (con el largo final de cada opción) */
    function offMeta(g, sel) { if (!M.cen) return 0; var T = objetivo(g, sel); return metaDe(g, sel, T) - (T.st[sel] + T.wd[sel] / 2); }
    /* y los topes al arrastrar: la primera o la última en la meta, ni un poco más (más allá cuesta: resiste) */
    function offTopes(g) { var T = objetivo(g, M.sel), V = vis(); if (!V.length) return [0, 0]; var p = V[0], u = V[V.length - 1]; return [M.mid - (T.st[u] + T.wd[u] / 2), M.mid - (T.st[p] + T.wd[p] / 2)]; }
    /* todo en su lugar, sin movimiento (al abrir, al cambiar de tamaño, con «reducir movimiento») */
    function asentar() {
      if (!M.g) M.g = geo();
      var g = M.g, T = objetivo(g, M.sel), I = M.I;
      M.w = T.wd.slice(); M.vw = T.wd.map(function () { return 0; });
      M.lab = T.wd.map(function (x, i) { return i === M.sel ? 1 : 0; }); M.lsc = T.wd.map(function () { return 1; }); M.vlsc = T.wd.map(function () { return 0; });
      I.a = T.st[M.sel]; I.b = T.st[M.sel] + T.wd[M.sel]; I.va = I.vb = 0; I.n = 0; I.sq = I.vsq = 0; I.op = 1; I.fant = null; I.t = 1; I.aterriza = true;
      if (!(M.dedo && M.dedo.lejos)) { M.off = offMeta(g, M.sel); M.voff = 0; }   // centrada: la elegida al centro (el dedo arrastrando manda)
      M.bs.forEach(function (b, i) { b.setAttribute("aria-selected", String(i === M.sel)); });
      pintar(); verSel();
    }
    /* la elegida a la vista si el menú se desliza */
    function verSel() {
      if (!marco.classList.contains("sa-menu-larga") || !M.g) return;
      var T = objetivo(M.g, M.sel), c = T.st[M.sel] + T.wd[M.sel] / 2, vert = M.eje === "y", L = vert ? marco.clientHeight : marco.clientWidth;
      var pos = vert && M.inv ? M.largo - c : c, dest = cl(pos - L / 2, 0, Math.max(0, M.largo - L));
      try { marco.scrollTo(vert ? { top: dest, behavior: RM ? "auto" : "smooth" } : { left: dest, behavior: RM ? "auto" : "smooth" }); } catch (e) { if (vert) marco.scrollTop = dest; else marco.scrollLeft = dest; }
    }
    /* Elegir: i (o el botón). o.animar: con el movimiento sorteado; sin él, en su lugar. Repetir la elegida: un brinquito. */
    function elegir(i, op) {
      op = op || {}; if (typeof i !== "number") i = M.bs.indexOf(i); if (i < 0 || i >= M.bs.length || M.bs[i].hidden) return;
      if (!M.g) M.g = geo();
      var I = M.I;
      if (i === M.sel) { if (op.animar && !RM) { M.lsc[i] = .82; I.vsq = 1.4; despertar(); } return; }
      var de = M.sel; M.sel = i;
      M.bs.forEach(function (b, k) { b.setAttribute("aria-selected", String(k === i)); });
      if (RM || !op.animar || !M.w.length) { asentar(); return; }
      var g = M.g, T = objetivo(g, i), C = T.st[i] + T.wd[i] / 2, ef = sortear();
      I.ef = ef; I.t = 0; I.c0 = (I.a + I.b) / 2; I.w0 = I.b - I.a; I.n0 = I.n; I.dir = C >= I.c0 ? 1 : -1; I.aterriza = false;
      if (ef === "rellena") { I.fant = { a: I.a, b: I.b, t: 0, op: I.op }; I.a = C - g.cross * EF.rellena.nace / 2; I.b = C + g.cross * EF.rellena.nace / 2; I.va = I.vb = 0; I.op = 0; }
      M.lab[i] = Math.min(M.lab[i], 0); M.ultimo = ef; M.de = de;
      despertar(); verSel();
    }
    /* Un paso de los resortes (h en segundos): el de cada opción y el movimiento de la píldora (el del banco, tal cual) */
    function paso(h) {
      var g = M.g, sel = M.sel, T = objetivo(g, sel), I = M.I, ef = EF[I.ef] || {}, i, r, quieto = true, n = M.bs.length;
      var gel = I.ef === "gelatina" && I.t < 1.2, kI = gel ? EF.gelatina.items_k : RES.k, zI = gel ? EF.gelatina.items_z : RES.z;
      for (i = 0; i < n; i++) { r = muelle(M.w[i], M.vw[i], T.wd[i], kI, zI, h); M.w[i] = r[0]; M.vw[i] = r[1]; if (Math.abs(r[1]) > .5 || Math.abs(r[0] - T.wd[i]) > .3) quieto = false; }
      var st = g.pad; for (i = 0; i < sel; i++) if (!M.bs[i].hidden) st += M.w[i] + g.hueco;
      var A = st, B = st + M.w[sel], C = (A + B) / 2, W = B - A, ra, rb;
      I.t += h;
      if (I.ef === "salta" && !I.aterriza) {
        var p = cl(I.t / (ef.dur_ms / 1000)), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, mid = Math.sin(Math.PI * p);
        var c = lerp(I.c0, C, e), ww = lerp(lerp(I.w0, W, e), g.cross, .6 * mid);
        I.a = c - ww / 2; I.b = c + ww / 2; I.va = I.vb = 0; I.n = I.n0 * (1 - e) + ef.alto * g.cross * mid;
        if (p >= 1) { I.aterriza = true; I.n = 0; I.vsq = ef.aplasta; M.lsc[sel] = .72; }
        quieto = false;
      } else if (I.ef === "gelatina") {
        var c0 = (I.a + I.b) / 2, vc = (I.va + I.vb) / 2, w0 = I.b - I.a, vw = I.vb - I.va;
        r = muelle(c0, vc, C, ef.k, ef.z, h); c0 = r[0]; vc = r[1];
        var q = muelle(w0, vw, W, ef.kw, ef.zw, h); w0 = q[0]; vw = q[1];
        I.a = c0 - w0 / 2; I.b = c0 + w0 / 2; I.va = vc - vw / 2; I.vb = vc + vw / 2;
      } else if (I.ef === "gota") {
        var lead = I.dir > 0 ? "b" : "a", trail = I.dir > 0 ? "a" : "b", tg = { a: A, b: B };
        ra = muelle(I[lead], I["v" + lead], tg[lead], ef.k_punta, ef.z_punta, h); I[lead] = ra[0]; I["v" + lead] = ra[1];
        rb = muelle(I[trail], I["v" + trail], tg[trail], ef.k_cola, ef.z_cola, h); I[trail] = rb[0]; I["v" + trail] = rb[1];
        if (I.b < I.a + 2) { var m = (I.a + I.b) / 2; I.a = m - 1; I.b = m + 1; }
      } else {
        var kk = I.ef === "rellena" ? ef.k : RES.k, zz = I.ef === "rellena" ? ef.z : EF.desliza.z;
        ra = muelle(I.a, I.va, A, kk, zz, h); I.a = ra[0]; I.va = ra[1];
        rb = muelle(I.b, I.vb, B, kk, zz, h); I.b = rb[0]; I.vb = rb[1];
      }
      if (I.ef === "rellena") { I.op += (1 - I.op) * Math.min(1, h * ef.llena); if (I.op < .995) quieto = false; }
      if (I.fant) { I.fant.t += h; if (I.fant.t >= EF.rellena.vacia_ms / 1000) I.fant = null; else quieto = false; }
      if (I.aterriza !== false) { var sq = muelle(I.sq, I.vsq, 0, EF.salta.k, EF.salta.z, h); I.sq = sq[0]; I.vsq = sq[1]; }
      if (Math.abs(I.a - A) > .3 || Math.abs(I.b - B) > .3 || Math.abs(I.va) > .5 || Math.abs(I.vb) > .5 || Math.abs(I.sq) > .002 || Math.abs(I.vsq) > .02) quieto = false;
      /* centrada: la fila va con el resorte calmado hasta dejar a la elegida al centro (mientras el dedo arrastra, la lleva el dedo) */
      if (M.cen && !(M.dedo && M.dedo.lejos)) { var om = muelle(M.off, M.voff, offMeta(g, sel), RES.k, EF.desliza.z, h); M.off = om[0]; M.voff = om[1]; if (Math.abs(om[0] - offMeta(g, sel)) > .3 || Math.abs(om[1]) > .5) quieto = false; }
      if (!(I.ef === "salta" && !I.aterriza) && Math.abs(I.n) > .01) { I.n *= Math.max(0, 1 - h * 14); quieto = false; }
      /* el nombre aparece cuando la píldora llega (en Salta, al caer; en Gota, cuando llega la punta; en Se rellena, al llenarse) */
      for (i = 0; i < n; i++) {
        var listo = i !== sel ? false : I.ef === "salta" ? I.aterriza : I.ef === "gota" ? Math.abs(I[I.dir > 0 ? "b" : "a"] - (I.dir > 0 ? B : A)) < 6 : I.ef === "rellena" ? I.op > .55 : true;
        var tgt = listo ? 1 : 0, rate = tgt > M.lab[i] ? ETQ.entra : ETQ.sale;
        M.lab[i] += (tgt - M.lab[i]) * Math.min(1, h * rate); if (Math.abs(tgt - M.lab[i]) > .004) quieto = false; else M.lab[i] = tgt;
        var ls = muelle(M.lsc[i], M.vlsc[i], 1, ETQ.pop_k, ETQ.pop_z, h); M.lsc[i] = ls[0]; M.vlsc[i] = ls[1];
        if (Math.abs(ls[0] - 1) > .002 || Math.abs(ls[1]) > .02) quieto = false;
      }
      M.quieto = quieto;
    }
    /* Pintar: u (a lo largo) → x o y; en la columna invertida (crece hacia arriba), u se cuenta desde abajo */
    function caja(a, b, th, nOff) {
      var g = M.g, L = Math.max(0, b - a), c = (a + b) / 2 + M.off, cx, cy;   // M.off: el traslado de la fila (0 si no es centrada)
      if (g.vert) { cy = M.inv ? (M.cen ? M.lf : M.largo) - c : c; cx = g.grueso / 2 + (nOff || 0); return { x: cx - th / 2, y: cy - L / 2, w: th, h: L }; }
      cx = c; cy = g.grueso / 2 - (nOff || 0); return { x: cx - L / 2, y: cy - th / 2, w: L, h: th };
    }
    /* Estirada: la caja de la columna crece de lado (hacia la derecha, o hacia la izquierda con "izq") hasta W */
    function estirar(r, W) { W = Math.max(r.w, W); if (M.g.est === "izq") r.x += r.w - W; r.w = W; return r; }
    function anchoEst(i, th) { var g = M.g; return (g.cross + (g.ancho[i] - g.cross) * cl(M.lab[i])) * (th ? th / g.cross : 1); }
    function poner(el, r, extra) {
      el.style.width = r.w.toFixed(2) + "px"; el.style.height = r.h.toFixed(2) + "px";
      el.style.transform = "translate(" + r.x.toFixed(2) + "px," + r.y.toFixed(2) + "px)" + (extra || "");
    }
    function interior(b, i, kSel, lab, ls, W) {
      var g = M.g, k = g.k, ic = g.ico, svg = b.querySelector("svg"), sp = b.querySelector(".sa-menu-nom"), len = M.w[i];
      if (svg) { svg.style.width = svg.style.height = ic.toFixed(1) + "px"; }
      if (g.est) {
        /* el icono se queda en su lugar; el nombre sale a su lado, hacia donde se estira el botón */
        var izq = g.est === "izq", ix = (izq ? W - g.cross : 0) + (g.cross - ic) / 2, tw = Math.max(0, g.ancho[i] - (MED.ico_x + MED.ico + MED.letra_x + MED.fin_x) * k), iy = (len - ic) / 2;
        if (svg) svg.style.transform = "translate(" + ix.toFixed(1) + "px," + iy.toFixed(1) + "px)";
        if (sp) { sp.style.fontSize = (MED.letra * k).toFixed(2) + "px"; sp.style.width = (tw + 2).toFixed(1) + "px"; sp.style.textAlign = izq ? "right" : "";
          sp.style.transformOrigin = izq ? "100% 50%" : "0 50%";
          sp.style.transform = "translate(" + (izq ? ix - MED.letra_x * k - tw - 2 : ix + ic + MED.letra_x * k).toFixed(1) + "px," + ((len - MED.letra * k) / 2).toFixed(1) + "px) scale(" + ls.toFixed(3) + ")"; }
      } else if (g.vert) {
        var ty = lerp((g.ranura - ic) / 2, 8 * k, kSel);
        if (svg) svg.style.transform = "translate(" + ((g.cross - ic) / 2).toFixed(1) + "px," + ty.toFixed(1) + "px)";
        if (sp) { sp.style.fontSize = (MED.letra_v * k).toFixed(2) + "px"; sp.style.width = g.cross.toFixed(1) + "px"; sp.style.textAlign = "center";
          sp.style.transformOrigin = "50% 0"; sp.style.transform = "translate(0px," + (ty + ic + 4 * k).toFixed(1) + "px) scale(" + ls.toFixed(3) + ")"; }
      } else {
        var tx = lerp((g.ranura - ic) / 2, MED.ico_x * k, kSel);
        if (svg) svg.style.transform = "translate(" + tx.toFixed(1) + "px," + ((g.cross - ic) / 2).toFixed(1) + "px)";
        if (sp) { sp.style.fontSize = (MED.letra * k).toFixed(2) + "px"; sp.style.width = Math.max(0, len - tx - ic - MED.letra_x * k - 6 * k).toFixed(1) + "px"; sp.style.textAlign = "";
          sp.style.transformOrigin = "0 50%"; sp.style.transform = "translate(" + (tx + ic + MED.letra_x * k).toFixed(1) + "px," + ((g.cross - MED.letra * k) / 2).toFixed(1) + "px) scale(" + ls.toFixed(3) + ")"; }
      }
      if (sp) sp.style.opacity = lab.toFixed(3);
    }
    function pintar() {
      var g = M.g; if (!g) return;
      var sel = M.sel, I = M.I, u = g.pad, i;
      for (i = 0; i < M.bs.length; i++) {
        var b = M.bs[i]; if (b.hidden) continue;
        var rb = caja(u, u + M.w[i], g.cross); if (g.est) estirar(rb, anchoEst(i));
        poner(b, rb);
        /* centrada: lo que llega a la orilla del marco se desvanece (lo de afuera ya lo corta el vidrio) */
        if (M.cen) { var pc = u + M.w[i] / 2 + M.off, orilla = Math.min(pc, M.lf - pc); b.style.opacity = i === sel ? "" : sm(orilla / g.ranura).toFixed(3); }
        interior(b, i, cl((M.w[i] - g.ranura) / Math.max(1, g.pl[i] - g.ranura)), M.lab[i], M.lsc[i], rb.w);
        u += M.w[i] + g.hueco;
      }
      var thin = 1, ancho = Math.max(1, I.b - I.a);
      if (I.ef === "gota") thin = cl(Math.sqrt(Math.max(1, M.w[sel]) / ancho), 1 - EF.gota.adelgaza, 1);
      if (I.ef === "gelatina") thin = cl(Math.pow(Math.max(1, M.w[sel]) / ancho, EF.gelatina.blando), .72, 1.22);
      var L = (I.b - I.a) * (1 + I.sq * .12), th = g.cross * thin * (1 - I.sq * .1), cc = (I.a + I.b) / 2, pa = cc - L / 2, pb = cc + L / 2;
      /* nunca se sale del menú: contra la orilla se aplasta (como la gelatina contra la pared) */
      var lo = g.pad / 2, hi = M.largo - g.pad / 2, pa2 = Math.max(lo, pa), pb2 = Math.min(hi, pb);
      if (pb2 - pa2 < L - .5) th *= 1 + .35 * (L - (pb2 - pa2)) / Math.max(1, L);
      var rp = caja(pa2, Math.max(pa2 + 4, pb2), Math.min(th, g.grueso - 4), I.n); if (g.est) estirar(rp, anchoEst(sel, rp.w));
      poner(pil, rp); pil.style.opacity = I.op < .999 ? I.op.toFixed(3) : "";
      if (I.fant) {
        var q = sm(I.fant.t / (EF.rellena.vacia_ms / 1000)), fc = (I.fant.a + I.fant.b) / 2, fw = (I.fant.b - I.fant.a) * (1 - q);
        poner(fant, caja(fc - fw / 2, fc + fw / 2, g.cross * (1 - .5 * q))); fant.style.opacity = ((1 - q) * I.fant.op).toFixed(3);
      } else fant.style.opacity = "0";
    }
    /* Un solo bucle por menú, solo mientras algo se mueve */
    function despertar() { if (M.raf || RM) { if (RM) asentar(); return; } M.tPrev = 0; M.raf = requestAnimationFrame(tic); }
    function tic(now) {
      M.raf = 0; var h = M.tPrev ? Math.min(.05, (now - M.tPrev) / 1000) : 1 / 60; M.tPrev = now;
      var sub = Math.max(1, Math.ceil(h / (1 / 120))); for (var s = 0; s < sub; s++) paso(h / sub);
      pintar();
      if (!M.quieto) M.raf = requestAnimationFrame(tic);
    }
    /* El dedo: deslizar sobre el menú (si cabe) mueve la píldora opción por opción; al soltar, se abre la última */
    function debajo(e) {
      var r = marco.getBoundingClientRect(), g = M.g; if (!g) return -1;
      var u = (g.vert ? (M.inv ? (M.cen ? M.lf : M.largo) - (e.clientY - r.top + marco.scrollTop) : e.clientY - r.top + marco.scrollTop) : e.clientX - r.left + marco.scrollLeft) - M.off;
      var T = objetivo(g, M.sel), mejor = -1, dist = 1e9;
      M.bs.forEach(function (b, i) { if (b.hidden) return; var c = T.st[i] + M.w[i] / 2, dd = Math.abs(u - c); if (dd < dist) { dist = dd; mejor = i; } });
      return mejor;
    }
    marco.addEventListener("pointerdown", function (e) { if (e.button > 0) return; M.dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, de: M.sel, lejos: false, off0: M.off }; });
    /* centrada: arrastrar lleva la fila con el dedo y elige la que pasa por el centro (con un margen, para no temblar entre dos) */
    function arrastrar(e) {
      var D = M.dedo, g = M.g, du = g.vert ? (M.inv ? D.y - e.clientY : e.clientY - D.y) : e.clientX - D.x, tp = offTopes(g), o = D.off0 + du;
      if (o < tp[0]) o = tp[0] - (tp[0] - o) * .35; else if (o > tp[1]) o = tp[1] + (o - tp[1]) * .35;
      M.off = o; M.voff = 0;
      var u = g.pad, mejor = -1, dist = 1e9, dSel = 1e9;
      M.bs.forEach(function (b, i) { if (b.hidden) return; var dd = Math.abs(u + M.w[i] / 2 + o - M.mid); if (dd < dist) { dist = dd; mejor = i; } if (i === M.sel) dSel = dd; u += M.w[i] + g.hueco; });
      if (mejor >= 0 && mejor !== M.sel && dist < dSel - 4 * g.k) elegir(mejor, { animar: true });
      if (RM) pintar(); else despertar();
    }
    marco.addEventListener("pointermove", function (e) {
      var D = M.dedo; if (!D || D.id !== e.pointerId) return;
      if (!D.lejos && Math.hypot(e.clientX - D.x, e.clientY - D.y) > DEDO_PX) {
        /* centrada: un desliz a lo ancho del menú no es del menú (deslizar hacia arriba sobre la Cámara abre Moments) */
        if (M.cen) { var dx = Math.abs(e.clientX - D.x), dy = Math.abs(e.clientY - D.y); if (M.eje === "y" ? dx > dy : dy > dx) { M.dedo = null; return; } }
        D.lejos = true; if (marco.classList.contains("sa-menu-larga")) { M.dedo = null; return; }   // si no cabe, deslizar es desplazar
        try { marco.setPointerCapture(e.pointerId); } catch (x) {}
      }
      if (D.lejos && M.cen) { arrastrar(e); return; }
      if (D.lejos) { var i = debajo(e); if (i >= 0 && i !== M.sel) elegir(i, { animar: true }); }
    });
    function suelta(e) {
      var D = M.dedo; if (!D || D.id !== e.pointerId) return; M.dedo = null;
      try { marco.releasePointerCapture(e.pointerId); } catch (x) {}
      if (D.lejos && M.cen) { if (RM) asentar(); else despertar(); }   // la fila vuelve a dejar a la elegida al centro
      if (!D.lejos || e.type === "pointercancel" || M.sel === D.de || !abreAlRecorrer()) return;
      /* deslizó y soltó en otra: se abre como si la hubiera tocado (sus propios oyentes), si la página lo quiere (abreAlRecorrer) */
      var b = M.bs[M.sel]; if (M.alSoltar) M.alSoltar(b, M.sel); else if (b) b.click();
    }
    marco.addEventListener("pointerup", suelta); marco.addEventListener("pointercancel", suelta);
    /* abreAlRecorrer (Juan, 17-dic-2026; Decisión 082 (docs/decisiones/082-abrir-con-un-toque.md)): ¿recorrer el menú con el
       dedo y soltar abre la que quedó elegida? Sin la opción, sí (como siempre); false o una función que diga false: solo se
       resalta y se abre con un toque. La pregunta se hace al soltar, así sirve el estado de ese momento (de pie o acostado). */
    function abreAlRecorrer() { var a = M.alRec; return typeof a === "function" ? !!a() : a !== false; }
    /* centrada: si cambia el marco o la pantalla, la meta se vuelve a medir (el centro de la pantalla puede caer en otro lugar del marco) */
    function recentrar() { if (!marco.isConnected) return; var lf = M.eje === "y" ? marco.clientHeight : marco.clientWidth, m0 = M.mid, l0 = M.lf; if (lf > 0) M.lf = lf; if (Math.abs(centroPantalla() - m0) > .5 || Math.abs(M.lf - l0) > .5) { if (RM) asentar(); else despertar(); } }
    if (M.cen) w.addEventListener("resize", recentrar);
    if (w.ResizeObserver) new ResizeObserver(function () { if (M.cen) { recentrar(); return; } if (marco.isConnected) { var c = (M.eje === "y" ? marco.clientHeight : marco.clientWidth) >= M.largo - 1; if (c === marco.classList.contains("sa-menu-larga")) marco.classList.toggle("sa-menu-larga", !c); } }).observe(marco);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (marco.isConnected) medir(); });
    var api = {
      el: marco,
      elegir: function (i, op) { if (typeof i === "string") { for (var k = 0; k < M.bs.length; k++) if (M.bs[k].getAttribute("data-k") === i || M.bs[k].id === i) { i = k; break; } } elegir(i, op); return api; },
      sel: function () { return M.bs[M.sel] || null; },
      medir: function () { medir(); return api; },
      eje: function (e, inv, est) { M.eje = e === "y" ? "y" : "x"; M.inv = !!inv; if (est !== undefined) M.est = est === "izq" ? "izq" : est ? "der" : ""; marco.style.width = marco.style.height = ""; medir(); return api; },
      escala: function (k) { M.k = +k || 1; medir(); return api; },
      botones: function () { return M.bs.slice(); },
      estado: function () { return { sel: M.sel, eje: M.eje, inv: M.inv, estira: M.est, ef: M.I.ef, quieto: M.quieto && !M.raf, larga: marco.classList.contains("sa-menu-larga"), largo: Math.round(M.largo), centrada: M.cen, desvio: desvio(), meta: Math.round(M.mid * 10) / 10 }; }
    };
    /* centrada: cuánto le falta a la elegida para estar en la meta (en la fila, el centro de la pantalla), en px (0 = justo ahí) */
    function desvio() { if (!M.cen || !M.g) return 0; var u = M.g.pad; for (var i = 0; i < M.sel; i++) if (!M.bs[i].hidden) u += M.w[i] + M.g.hueco; return Math.round((u + M.w[M.sel] / 2 + M.off - metaDe(M.g, M.sel, objetivo(M.g, M.sel))) * 10) / 10; }
    marco.__saMenu = api;
    medir();
    return api;
  }
  w.SAMenu = { crear: crear, EF: EF, MED: MED, nombres: function () { var o = {}; for (var k in EF) o[k] = EF[k].nombre; return o; } };
})(window, document);

/* La cocción del Joule en la píldora de la hora (Juan, 12-dic-2026: «una vez iniciado, debería empezar un timer y volver a
   la pantalla de inicio»). La app de Alma cuida la cocción aunque se cierre la página (alma-app CoccionJoule.swift) y avisa a
   cualquier página con AlmaCoccion.evento(e) en cada cambio: calentando · agua_lista · cocinando (con fin y agua) ·
   sin_senal · termino. Una sola función: guarda el estado en AlmaJoule.estado, lo cuenta con el evento «alma-coccion» (para
   el halo y quien lo quiera) y pone en la Tarjeta de la hora (#tb-hora) «Cocinando: … · faltan …». Tocarla abre la Pantalla de
   cocción (cocina.html#coccion, js/alma-coccion.js). Liviana: un temporizador de 30 s solo mientras hay cocción; fuera de la app no hace nada.
   El halo temporizador (Juan, 12-dic-2026, «C · Anillo con manecilla»): cada evento y, mientras cuenta, cada segundo (solo
   con la página a la vista), las rocas de sa-nav dicen cuánto falta (SANav.rocaTemporizador). Para probarlo sin el Joule:
   #coccion-demo en cualquier página (inicio.html#coccion-demo) simula una cocción corta, también fuera de la app. */
(function coccionJoule(w, d) {
  "use strict";
  var app = w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma;
  var demo = /coccion-demo/.test(String(w.location && w.location.hash || ""));
  if (!app && !demo) return;
  var E = null, reloj = 0, tic = 0;
  /* Sin cocción, el halo es de los Temporizadores con Alma (AlmaTemporizador, abajo): la cocción gana, nunca dos halos. */
  function halo() { try { var c = E && E.activa ? E : (w.AlmaTemporizador && w.AlmaTemporizador.halo()) || E; if (w.SANav && w.SANav.rocaTemporizador) w.SANav.rocaTemporizador(null, c); } catch (x) {} }
  function contando() { return !!(E && E.activa && (E.fase === "cocinando" || E.fase === "sin_senal") && d.visibilityState !== "hidden"); }
  function tiempo(s) {
    var m = Math.max(1, Math.ceil(s / 60)), h = Math.floor(m / 60), r = m % 60;
    return h ? h + " h" + (r ? " " + r + " min" : "") : m + " min";
  }
  function linea(e) {
    var ahora = Date.now() / 1000;
    if (e.fase === "termino") return "¡Lista! Sácala del agua";
    if (e.fase === "sin_senal") return "sin señal · reconectando";
    if (e.fase === "agua_lista") return "agua lista · mete la comida";
    if (e.fase === "cocinando" && typeof e.fin === "number") return "faltan " + tiempo(e.fin - ahora);
    return "calentando" + (typeof e.agua === "number" ? " · " + Math.round(e.agua) + " °C" : "");
  }
  function pintar() {
    var th = d.querySelector("#tb-hora .th"), p = th && th.querySelector(".th-cocina");
    if (!E || !E.activa) { if (p) p.remove(); return; }
    if (!th) return;
    if (!d.getElementById("sa-coccion-css")) {
      var st = d.createElement("style"); st.id = "sa-coccion-css";
      st.textContent = "#tb-hora .th-cocina b{color:#B5624E}#tb-hora .th-cocina .th-s{max-width:120px;overflow:hidden;text-overflow:ellipsis}";
      (d.head || d.documentElement).appendChild(st);
    }
    if (!p) {
      p = d.createElement("button"); p.type = "button"; p.className = "th-p th-pila th-cocina";
      p.appendChild(d.createElement("span")).className = "th-s"; p.appendChild(d.createElement("b"));
      p.addEventListener("click", function (ev) { ev.stopPropagation(); location.href = "https://hub.spacioam.com/alma/cocina.html#coccion" + (demo ? "-demo" : ""); });
      th.appendChild(p);
    }
    var a = "Cocinando: " + (E.receta || "Joule"), b = linea(E);
    p.firstChild.textContent = a; p.lastChild.textContent = b;
    p.setAttribute("aria-label", a + ", " + b + ". Toca para ver la cocción");
  }
  function evento(e) {
    if (!e || typeof e !== "object") return;
    E = e;
    var j = w.AlmaJoule || (w.AlmaJoule = { evento: function () {} });   // fuera de la cocina, los eventos del Joule caen aquí
    j.estado = e;
    try { w.dispatchEvent(new CustomEvent("alma-coccion", { detail: e })); } catch (x) {}
    pintar(); halo();
    if (e.activa && !reloj) reloj = setInterval(pintar, 30000);
    else if (!e.activa && reloj) { clearInterval(reloj); reloj = 0; }
    seguir();
  }
  function seguir() {
    if (contando() && !tic) tic = setInterval(function () { if (contando()) halo(); else { clearInterval(tic); tic = 0; } }, 1000);
    else if (!contando() && tic) { clearInterval(tic); tic = 0; }
  }
  w.AlmaCoccion = { evento: evento, estado: function () { return E; } };
  /* La cocción de prueba (#coccion-demo): el agua se calienta, 1 minuto de cuenta y al final la alarma 20 s (el Pan de oro
     en la Pantalla de cocción, js/alma-coccion.js). Sin la app nada más. */
  function simular() {
    var t0 = Date.now() / 1000, base = { activa: true, receta: "Hamburguesa sous vide", objetivo: 56, minutos: 3, empezo: t0 };
    var paso = function (f, extra) { evento(Object.assign({}, base, { fase: f, t: Date.now() / 1000 }, extra || {})); };
    paso("calentando", { agua: 38 });
    setTimeout(function () { paso("calentando", { agua: 50 }); }, 1500);
    setTimeout(function () { paso("cocinando", { agua: 56, fin: Date.now() / 1000 + 60 }); }, 3500);
    setTimeout(function () { paso("termino", { alarma: true }); }, 3500 + 60000);
    setTimeout(function () { paso("termino", { alarma: false }); }, 3500 + 80000);
  }
  function pedir() { if (demo) return; try { app.postMessage({ accion: "coccion", que: "estado" }); } catch (x) {} }
  if (demo) setTimeout(simular, 900); else pedir();
  d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") { pedir(); halo(); } seguir(); });
  setTimeout(function () { pintar(); halo(); }, 1500);   // la Tarjeta de la hora y la roca pueden armarse después
})(window, document);

