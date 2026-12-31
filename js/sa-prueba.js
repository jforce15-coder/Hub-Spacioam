/* Spacio AM · La prueba (Alma › Pruebas): UN SOLO ARMAZÓN para toda prueba (Juan, 5-dic-2026: «Estos son los 2 prototipos que
   me gustaron. En todas las pruebas debemos usar este diseño; lo único que va a cambiar es el archivo a mostrar y las
   opciones» y «está demasiado pequeña la visualización del mock»). armazon() dibuja siempre lo mismo:
     · arriba: Atrás, el HUECO de la roca de Alma (ahí se pone la roca de verdad, la del inicio: viva, tocable y que se
       arrastra; ver «La roca de verdad» abajo) y «Más» (Anotar un ajuste, Qué es, Compartir…). Arriba ya NO hay micrófono
       (Juan, 10-dic-2026: «el micrófono y el iconito de texto ya no lo vamos a tener en la parte de arriba, sino que va a
       aparecer como una opción»): la voz de Juan va en la opción «Otra» de cada pregunta (Tu versión, abajo);
     · el título en serif y «Qué es y cómo probar»;
     · el ESCENARIO, GRANDE: en el teléfono al menos PROTO.telefono de la altura de la pantalla; en el iPad, a la izquierda,
       al menos PROTO.ipad del ancho, con el guion al lado. Un toque en «Pantalla completa» lo abre entero y se acerca con
       dos dedos (o con − y +); se cierra con «Listo». Lo revisa .github/armazon-prueba.js;
     · abajo, estilo CapCut: la TIRA de herramientas (mosaicos ícono + nombre que se deslizan de lado, la elegida en negro) y
       debajo las píldoras de la herramienta elegida.
     Desde el 16-dic-2026 (Juan): solo DOS pestañas, «Instrucciones» (los pasos como «Paso 1», «Paso 2», narrados por Alma)
     y «Ajustes» (todas las pestañas del banco juntas); las decisiones van pegadas debajo del prototipo (A.dec) y el panel
     ocupa PROTO.ajustes del alto; tocar el prototipo lo agranda y minimiza el panel (plegar). Lo de «Probar» de abajo
     vive ahora en Instrucciones.
   Cada prueba solo aporta: el ARCHIVO a mostrar (la prueba visual o el banco del guion, apps-script/pruebavisual.js), el
   APARATO del marco (<meta name="alma:aparato" content="telefono|ipad|kindle"> en el archivo; un banco dibuja el suyo) y sus
   HERRAMIENTAS y OPCIONES:
     · «Probar»: la prueba guiada (Paso n de N, lo que haces, «Debería…», Funcionó · No · Algo raro), con la voz LOCAL de
       Alma (en la app, el puente «prueba»: decir · escuchar · callar → AlmaPruebaGuiada.evento; fuera, la del navegador;
       nada de ElevenLabs). Lo que dice cada paso sale del Hub (apps-script/pruebaguiada.js);
     · una herramienta por cada pregunta del guion (guion.opciones: «Dónde van los botones», «Mapas»…): sus opciones son las
       píldoras. Tocar una píldora solo la MUESTRA en el prototipo; para decidir está «✓ Elegir B» y, ya elegida, «Deshacer»
       (Juan, 5-dic-2026: «no basta solo con seleccionar la opción»). Solo ese botón la manda al registro (api.elegir).
       Después de las letras va «Otra» (TU VERSIÓN, Juan, 10-dic-2026: «al presionar la opción alternativa nos deja poner o
       texto o… un mensaje… queda guardado en la prueba como que no se eligió ni A, ni B, ni C, sino… una opción
       alternativa»): abre debajo la barra píldora (pildora: «Escribe o narra tu versión», micrófono y mandar) y MANDAR ES
       ELEGIR: el texto va por api.elegir con opcion «otra»; el audio, por la cola sin pérdidas de las notas de voz (NV);
     · las herramientas del banco mismo (su .dock: pestañas y filas de botones). El banco existente se reúsa, no se redibuja:
       al abrirlo se le agrega adaptador() que esconde su cabecera y su dock, le pasa al armazón sus pestañas y botones, toca
       el botón que Juan toca abajo y hace el acercamiento con dos dedos en pantalla completa.
   «Anotar un ajuste» (en Más) abre la misma barra píldora (texto, foto o nota de voz → ajuste del proyecto,
   apps-script/pruebaguiada.js): así una prueba SIN preguntas (solo pasos) sigue teniendo su nota, con o sin proyecto (una
   prueba visual sola guarda su nota con su id). En pantalla completa el micrófono sigue junto a «Listo».
   La página va en un iframe con sandbox SIN allow-same-origin: corre sus scripts pero no ve la sesión ni las llaves.
   SAPrueba.abrir(p, { empezar(id), paso(b), terminar(b), visual(id)?, nota(b)?, elegir(b)?, dictar({ audio, mime })? }) → Promise.
   SAPrueba.ver(p, { detalle(id), visual(id), nota?, elegir?, dictar? }): lo que no se va a probar ahora (ya probado, cerrado,
   de elegir o un prototipo solo para ver; apps-script/pruebahistorial.js), en el mismo armazón, sin «Probar» de la guía. */
(function (w, d) {
  if (w.SAPrueba) return;
  /* El tamaño del prototipo: en el teléfono el escenario mide al menos PROTO.telefono de la altura de la pantalla (nunca menos
     de PROTO.minimo px); de 700 px de ancho para arriba (iPad), el guion va al lado con PROTO.lado px y el prototipo se queda
     con el resto (la mitad o más). .github/armazon-prueba.js lo mide en 390 × 844 y 820 × 1180.
     Con la piel de Pruebas v2 (Juan, 16-dic-2026): abajo van Instrucciones o Ajustes con PROTO.ajustes del alto (un poco
     menos de la mitad) y el prototipo se queda con lo que sobra; al tocarlo, los Ajustes se minimizan (PROTO.minimizado px)
     y el prototipo vuelve a medir PROTO.telefono o más. */
  var PROTO = { telefono: 0.62, ipad: 0.5, lado: 340, minimo: 340, ajustes: 0.42, minimizado: 56 };
  /* El marco del aparato: tamaño de su pantalla en puntos, bisel y esquina. Un banco (main.banco) dibuja su propio aparato. */
  var MARCO_AIRE = 9;   // px de aire alrededor del marco: el anillo (6) + el filo (1) + 2 de holgura; nada se recorta
  var APARATOS = { telefono: { w: 390, h: 844, b: 10, r: 50 }, ipad: { w: 820, h: 1180, b: 14, r: 30 }, kindle: { w: 600, h: 800, b: 24, r: 20 } };
  var CSS = [
    ".sap{position:fixed;inset:0;z-index:2147483000;background:#F4F2EF;color:#23211F;font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;display:flex;flex-direction:column;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);box-sizing:border-box;opacity:0;transform:translateY(24px);transition:opacity .4s cubic-bezier(.45,0,.55,1),transform .55s cubic-bezier(.3,1.15,.55,1)}",
    ".sap.on{opacity:1;transform:none}.sap *{box-sizing:border-box}.sap button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}.sap button:focus-visible{outline:2px solid #E9826A;outline-offset:2px}",
    /* LA GOTA (Juan eligió A, 10-dic-2026: «la herramienta de prototipos… lo único que deberíamos de cargar son las opciones… usar
       todo lo aprendido el día de hoy… del menú de navegación del tablero»). Arriba, fijo e igual en toda prueba: Atrás, la cápsula
       con la roca y el nombre y «Más» (Anotar un ajuste, Qué es y cómo probar, Compartir, Pantalla completa); el micrófono ya no
       va arriba: es la opción «Otra» de cada pregunta (Juan, 10-dic-2026). Vidrio claro con filo de luz y los íconos en coral,
       como los menús del inicio y del Tablero. */
    ".sap-top{flex:none;position:relative;display:flex;align-items:center;gap:8px;padding:10px 12px 8px}",
    /* Ya contestada (yaRevisada): una línea verde bajo la barra de arriba, sin tapar el prototipo */
    ".sap-ya{flex:none;margin:0 12px 6px;padding:7px 14px;border-radius:14px;background:rgba(47,107,71,.12);color:#2F6B47;font:600 12.5px/1.35 Montserrat,system-ui,sans-serif}",
    ".sap-asa{position:absolute;left:50%;top:3px;width:40px;height:5px;margin-left:-20px;border-radius:999px;background:rgba(35,33,31,.22);pointer-events:none}",
    ".sap-atras{flex:none;width:46px;height:46px;border-radius:50%;border:0;background:rgba(255,255,255,.82);color:#3E3F3F;display:grid;place-items:center;box-shadow:0 14px 30px -18px rgba(70,50,40,.45),0 2px 6px -3px rgba(70,50,40,.12),inset 0 1px 0 #fff}",
    ".sap-tit{flex:1;min-width:0;height:52px;display:flex;align-items:center;gap:8px;padding:0 16px 0 3px;border-radius:999px;background:rgba(255,255,255,.82);box-shadow:0 14px 30px -18px rgba(70,50,40,.45),0 2px 6px -3px rgba(70,50,40,.12),inset 0 1px 0 #fff}",
    /* El título de la píldora es la pieza del Tema insignia (.sa-titulo-pildora, js/sa-nav.js SATinta): centrado a lo alto, del
       tamaño de la escala (14 px, como la píldora del encabezado) y cortado con «…»; la línea de abajo en el suave legible. */
    ".sap-tit .sap-tx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;justify-content:center}.sap-sub{display:block;font:500 11px/1.25 Montserrat,system-ui,sans-serif;color:#5E5857;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sap-sub:empty{display:none}",
    /* El hueco de la roca: del tamaño «encajada» de ROCA.tamanos (38 px); la roca va encima. Juan, 17-dic-2026: «tenemos que
       hacer a Alma un poco más pequeña para que no toque los bordes de la barra de título»: en la cápsula de 52 px (46 por
       dentro) la de 46 px tocaba la junta; la de 38 deja 4 px de aire arriba, abajo y a la izquierda. */
    ".sap-roca{flex:none;width:38px;height:38px;margin:0 0 0 4px;position:relative}",   // dentro de la cápsula: la roca crece con la voz y nunca toca Atrás
    ".sap-acc{flex:none;display:flex;align-items:center;gap:8px}",
    ".sap-acc button{flex:none;width:46px;height:46px;border:0;border-radius:50%;background:rgba(255,255,255,.82);color:#3E3F3F;display:grid;place-items:center;box-shadow:0 14px 30px -18px rgba(70,50,40,.45),0 2px 6px -3px rgba(70,50,40,.12),inset 0 1px 0 #fff}",
    ".sap-acc button.on{background:#3E3F3F;color:#F4F2EF}",
    /* El micrófono VIVO mientras graba (Juan, 5-dic-2026): se mueve y se expande con la voz como la roca (la gelatina de
       SANav.gelatina, scale lo pone micVivo) y su ícono pasa del micrófono al cuadrado de detener, con un cambio suave.
       Nada de barras de nivel. */
    ".sap-mic{position:relative;transition:background-color .2s}.sap-mi{position:absolute;inset:0;display:grid;place-items:center;transition:opacity .22s ease,transform .34s cubic-bezier(.3,1.4,.5,1)}",
    ".sap-mi-p{opacity:.001;transform:scale(.3) rotate(-45deg)}.sap-para>.sap-mi-m{opacity:.001;transform:scale(.3)}.sap-para>.sap-mi-p{opacity:1;transform:none}",
    /* EL AVISO de lo que está pasando (Juan, 28-dic-2026: «debería de aparecer cerca del botón de grabar… un color más distintivo…
       que haga entender que se está ejecutando una acción»). Su lugar lo pone avisoLugar y su estado avisoQue: data-que = oye · va
       (naranja y con vida) · ok · nota (oscuro, quieto). Un solo bucle, y solo mientras algo pasa. */
    ".sap-aviso{position:absolute;z-index:9;box-sizing:border-box;display:flex;align-items:center;gap:9px;min-height:42px;padding:8px 14px 8px 11px;border-radius:21px;background:#2B2B2E;color:#F4F2EF;font:600 13px/1.3 Montserrat,system-ui,sans-serif;box-shadow:0 12px 26px -14px rgba(60,40,20,.7);pointer-events:none;transform-origin:100% 100%;animation:sapAviso .38s cubic-bezier(.3,1.3,.5,1)}.sap-aviso:empty{display:none}",
    ".sap-aviso[data-que=va],.sap-aviso[data-que=oye]{background:#F08A24;color:#1F1F21}.sap-aviso span{flex:1;min-width:0;overflow-wrap:anywhere}",
    ".sap-aviso i{flex:none;position:relative;width:20px;height:20px;display:grid;place-items:center;font:700 14px/1 Montserrat,system-ui,sans-serif;color:#F9A44A}.sap-aviso i svg{width:20px;height:20px}",
    ".sap-aviso[data-que=va] i::before{content:'';position:absolute;inset:0;box-sizing:border-box;border-radius:50%;border:2.5px solid rgba(31,31,33,.24);border-top-color:#1F1F21;animation:sapGira .8s linear infinite}",
    ".sap-aviso[data-que=oye] i::before{content:'';width:11px;height:11px;border-radius:50%;background:#1F1F21;animation:sapLate 1s ease-in-out infinite alternate}",
    "@keyframes sapAviso{from{opacity:0;transform:translateY(8px) scale(.94)}}@keyframes sapGira{to{transform:rotate(1turn)}}@keyframes sapLate{from{transform:scale(.6);opacity:.55}}@keyframes sapPulsa{from{opacity:.4}}",
    "@media (prefers-reduced-motion:reduce){.sap-aviso{animation:none}.sap-aviso[data-que=va] i::before,.sap-aviso[data-que=oye] i::before{animation:sapPulsa 1.2s ease-in-out infinite alternate}}",
    ".sap-menu{position:absolute;right:12px;top:66px;z-index:8;min-width:244px;padding:6px;border-radius:22px;background:rgba(255,255,255,.97);box-shadow:0 24px 50px -24px rgba(40,30,25,.45),inset 0 1px 0 #fff;transform-origin:88% 0;display:none}.sap-menu.on{display:block;animation:sapMenu .38s cubic-bezier(.3,1.3,.5,1)}",
    "@keyframes sapMenu{from{opacity:0;transform:scale(.7)}}",
    ".sap-menu button{display:flex;width:100%;min-height:46px;align-items:center;gap:12px;border:0;border-radius:14px;background:transparent;padding:0 12px;color:#3E3F3F;font:500 14px Montserrat,system-ui,sans-serif;text-align:left}.sap-menu button:active{background:#F3EFEA}.sap-menu button svg{color:#E9826A;flex:none}.sap-menu button.on{background:#F3EFEA}",
    /* El cuerpo: el título, el escenario y, abajo, la tira y sus opciones (se desliza si no cabe; nada tapa el prototipo) */
    ".sap-cuerpo{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;display:flex;flex-direction:column;padding:0 12px calc(10px + env(safe-area-inset-bottom,0px))}",
    ".sap-cab{flex:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 2px 8px}",
    ".sap-h{display:block;margin:0;min-width:0;font:600 14px/1.25 Montserrat,-apple-system,system-ui,sans-serif;color:#3E3F3F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".sap-que{flex:none;min-height:44px;border:1px solid #DDD8D2;background:#fff;color:#23211F;border-radius:999px;padding:8px 14px;font:500 13px Montserrat,system-ui,sans-serif;white-space:nowrap}.sap-que.on{background:#23211F;color:#F4F2EF;border-color:#23211F}",
    /* El escenario: el prototipo, GRANDE */
    ".sap-esc{flex:none;position:relative;height:" + Math.round(PROTO.telefono * 100) + "vh;height:" + Math.round(PROTO.telefono * 100) + "dvh;min-height:" + PROTO.minimo + "px;display:grid;place-items:center}",
    ".sap-marco{position:relative;overflow:hidden;width:100%;height:100%;border-radius:28px;background:#fff;box-shadow:0 18px 40px -26px rgba(70,50,40,.45),0 1px 3px rgba(70,50,40,.06)}",
    ".sap-marco.dev{background:#232220;box-shadow:0 26px 50px -28px rgba(40,30,25,.6)}.sap-marco.dev .sap-pant{inset:auto;background:#fff}",
    ".sap-pant{position:absolute;inset:0;overflow:hidden}.sap-pant iframe{position:absolute;left:0;top:0;width:100%;height:100%;border:0;background:#fff;transform-origin:0 0}",
    ".sap-pant .msg{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;font:500 13px/1.5 Montserrat,system-ui,sans-serif;color:#8A8580}",
    ".sap-sola{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:34px 28px;text-align:center;background:linear-gradient(#F7F5F2,#ECE6DF)}",
    ".sap-sola small{font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:#6F6867}.sap-sola p{margin:0;font:500 19px/1.45 Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".sap-grande{position:absolute;right:4px;top:4px;z-index:2;width:38px;height:38px;border-radius:50%;border:1px solid rgba(221,216,210,.95);background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#23211F;display:grid;place-items:center}",
    /* Pantalla completa: el escenario lo tapa todo; se acerca con dos dedos o con − y + */
    ".sap.full .sap-esc{position:fixed;inset:0;z-index:6;height:auto;min-height:0;background:#141312;padding:calc(60px + env(safe-area-inset-top,0px)) 6px calc(6px + env(safe-area-inset-bottom,0px))}",
    ".sap.full .sap-grande,.sap-fbar{display:none}.sap.full .sap-fbar{position:fixed;z-index:7;top:calc(8px + env(safe-area-inset-top,0px));left:8px;right:8px;display:flex;align-items:center;gap:8px}",
    ".sap-fbar button{flex:none;min-height:44px;min-width:44px;border:0;border-radius:999px;padding:0 14px;background:#FAF8F6;color:#23211F;font:600 13px Montserrat,system-ui,sans-serif;display:inline-flex;align-items:center;justify-content:center;gap:6px}",
    ".sap-fbar .sap-mic{padding:0}.sap-fbar .sap-mic:not(.sar).on{background:#E9826A;color:#fff}.sap-fbar .z{flex:none;min-width:44px;text-align:center;color:#EDEAE6;font:600 12px Montserrat,system-ui,sans-serif}.sap-fbar small{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#BDB6AF;font:500 11.5px Montserrat,system-ui,sans-serif}",
    /* Abajo, estilo CapCut: la tira de herramientas y las píldoras de la elegida */
    /* Abajo, LA GOTA: las herramientas en fichas (la elegida en tinta), la pregunta en una línea y la barra de vidrio con las
       opciones: la que se ve dice su nombre dentro de la cápsula clara que viaja (SAMov.pildora: el Motion Insignia); deslizar
       la barra de lado pasa a la siguiente; a la derecha, fijo, el círculo coral «Elegir» (como el Centro de mando). */
    ".sap-lado{flex:none;display:flex;flex-direction:column;min-width:0;margin-top:auto;padding-top:10px}",
    ".sap-tira{flex:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px;padding:0 0 4px;margin:0}",   // nada cortado: si no caben, otra fila (Juan, 5-dic-2026)
    ".sap-tira button{min-width:0;position:relative;display:flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 12px;border:0;background:rgba(255,255,255,.6);color:#77716C;border-radius:999px;font:600 12.5px/1.15 Montserrat,system-ui,sans-serif;box-shadow:inset 0 1px 0 #fff,inset 0 0 0 1px rgba(62,63,63,.06)}",
    ".sap-tira button span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sap-tira button svg{flex:none;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}",
    ".sap-tira button[aria-selected=true]{background:#3E3F3F;color:#F4F2EF}.sap-tira button i{flex:none;font-style:normal;font-weight:700;color:#E9826A}",
    ".sap-panel{min-width:0;padding:4px 0 0}",
    ".sap-ops{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:4px 0;min-height:56px}",   // las píldoras envuelven: ninguna queda cortada
    ".sap-ops b{flex:0 0 100%;font:600 9.5px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:#6F6867}.sap-ops .ok{flex:none;font:600 11px Montserrat,system-ui,sans-serif;color:#2F6B47}",
    ".sap-op{flex:0 1 auto;max-width:100%;min-height:44px;white-space:normal;text-align:left;overflow-wrap:anywhere;border:1px solid #DDD8D2;background:#fff;color:#23211F;border-radius:999px;padding:8px 16px;font:500 14px Montserrat,system-ui,sans-serif;transition:transform .12s}",
    ".sap-op small{font-size:12px;color:#8A8580;margin-left:6px}.sap-op:active{transform:scale(.96)}.sap-op.on{background:#23211F;color:#F4F2EF;border-color:#23211F}.sap-op.on small{color:#D8D2CC}.sap-op[disabled]{opacity:.5}",
    /* Elegir · Deshacer (el bloque «elige» de los bancos): tocar una píldora solo la muestra; elegir es otro botón */
    ".sap-elige{flex:none;min-height:44px;border-radius:999px;padding:7px 15px 7px 11px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;font:600 14px Montserrat,system-ui,sans-serif;animation:sapEntra .22s cubic-bezier(.3,1.2,.5,1)}",
    ".sap-elige.si{border:1.5px solid #23211F;background:#fff;color:#23211F}.sap-elige.no{border:1px dashed #C9C2BA;background:transparent;color:#6E6A65;font-weight:500}.sap-elige[disabled]{opacity:.55}",
    ".sap-op.elegida::after{content:'✓ elegida';margin-left:8px;font-size:12px;font-weight:600;opacity:.85}@keyframes sapEntra{from{opacity:0;transform:scale(.9)}}",
    ".sap-des{margin:4px 8px 8px;text-align:center;font:500 13px/1.4 Montserrat,system-ui,sans-serif;color:#3E3F3F;text-wrap:balance}.sap-des small{color:#8A8580;font-size:12px}",
    ".sap-gota{display:flex;align-items:center;gap:6px;padding:6px;border-radius:38px;background:rgba(236,231,225,.86);box-shadow:0 14px 34px -18px rgba(70,50,40,.42),0 2px 6px -3px rgba(70,50,40,.12),inset 0 1px 0 #fff;touch-action:pan-y}",
    ".sap-lente{position:relative;flex:1;min-width:0;min-height:58px;padding:0;gap:2px;flex-wrap:nowrap}.sap-lente.muchas{flex-wrap:wrap}",   // hasta 4 en una fila; con más, otra fila
    ".sap-lente .sa-pildora{position:absolute;left:0;top:0;z-index:0;border-radius:999px;pointer-events:none;background:#fff;box-shadow:0 6px 16px -8px rgba(70,50,40,.45),inset 0 1px 0 #fff}",
    ".sap-lente .sap-op,.sap-lente .sap-op.on{position:relative;z-index:1;flex:none;display:flex;align-items:center;gap:0;height:58px;min-height:58px;padding:0 7px;border:0;border-radius:999px;background:transparent;color:#3E3F3F}.sap-lente .sap-op.on{flex:0 1 auto;min-width:0}",
    ".sap-lente .sap-op.elegida::after{content:none}.sap-lente .sap-op[disabled]{opacity:.38}",
    ".sap-le{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.7);color:#3E3F3F;font:700 15px Montserrat,system-ui,sans-serif;font-style:normal;transition:box-shadow .25s,color .25s,background-color .25s}",
    ".sap-le::before{content:attr(data-l)}",
    ".sap-lente .sap-op.on .sap-le{background:#fff;color:#E9826A;box-shadow:inset 0 0 0 2px #E9826A}",
    ".sap-no{max-width:0;opacity:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:600 14px Montserrat,system-ui,sans-serif;transition:max-width .42s cubic-bezier(.3,1.2,.5,1),opacity .25s}",
    ".sap-lente .sap-op.on .sap-no{max-width:168px;min-width:0;opacity:1;padding:0 6px 0 8px}",   // el espacio va dentro del nombre: cerrado no ocupa nada
    ".sap-lente.cuatro .sap-op{padding:0 5px}",   // A · B · C y «Otra» en una fila de un iPhone de 390 px, con el nombre a la vista
    ".sap-gota .sap-elige{flex:none;align-self:center;width:58px;height:58px;min-height:58px;padding:0;border:0;border-radius:50%;justify-content:center;font-size:0}",
    ".sap-gota .sap-elige.si{background:#E9826A;color:#fff;box-shadow:0 10px 22px -10px rgba(216,110,86,.85)}.sap-gota .sap-elige.no{background:#3E3F3F;color:#fff}",
    ".sap-gota .sap-elige:active{transform:scale(.92)}.sap-gota .sap-elige[disabled]{opacity:.45}",
    ".sap-oc{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    ".sap-vacio{flex:none;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;color:#C9C2BA;box-shadow:inset 0 0 0 1.5px #E6E0D9}",
    /* «Otra» (Tu versión): el mismo círculo, con un lápiz en vez de letra; debajo de la gota, la barra píldora */
    ".sap-otra .sap-le::before{content:none}.sap-otra .sap-le svg{display:block}",
    ".sap-otra-bar{margin:8px 0 0}.sap-tuya{margin:8px 6px 0;padding:8px 12px;border-radius:16px;background:#EEF1F7;color:#3E4A66;font:500 13px/1.4 Montserrat,system-ui,sans-serif;overflow-wrap:anywhere}",
    /* Probar: el paso de la prueba guiada */
    ".sap-paso{background:#fff;border:1px solid #E6E0D9;border-radius:18px;padding:12px 14px 12px;margin-top:6px}",
    ".sap-pn-top{display:flex;align-items:center;gap:10px;margin:0 0 6px}.sap-pn-top .n{font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:#5E5857;white-space:nowrap}",
    ".sap-barra{flex:1;display:flex;gap:6px;min-width:40px}.sap-barra i{flex:1;height:4px;border-radius:3px;background:#ECE6DF}.sap-barra i.ok{background:#2F6B47}.sap-barra i.mal{background:#E9C27A}.sap-barra i.no{background:#E28C78}.sap-barra i.on{background:linear-gradient(90deg,#E9C27A,#E9826A)}",
    ".sap-ondas{display:inline-flex;gap:3px;align-items:center;height:14px;opacity:0;transition:opacity .25s}.sap-ondas i{width:3px;height:4px;border-radius:2px;background:#E9826A}.sap.habla .sap-ondas{opacity:1}",
    ".sap.habla .sap-ondas i{animation:sapOnda .9s ease-in-out infinite}.sap-ondas i:nth-child(2){animation-delay:.15s!important}.sap-ondas i:nth-child(3){animation-delay:.3s!important}.sap-ondas i:nth-child(4){animation-delay:.45s!important}",
    "@keyframes sapOnda{0%,100%{height:4px}50%{height:14px}}",
    ".sap-pn-top .deb{flex:none;border:0;border-radius:999px;min-height:32px;padding:6px 10px 6px 12px;display:inline-flex;align-items:center;gap:4px;background:#EEF1F7;color:#3E4A66;font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.08em;text-transform:uppercase}",
    ".sap-pn-top .deb svg{transition:transform .2s}.sap-pn-top .deb[aria-expanded=false] svg{transform:rotate(180deg)}",
    ".sap-paso p{margin:0;font:500 15px/1.42 Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".sap-paso .esp{margin-top:8px;padding:9px 12px;border-radius:14px;background:#EEF1F7;color:#3E4A66;font:500 13px/1.45 Montserrat,system-ui,sans-serif}.sap-paso .esp b{display:block;font:600 9.5px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:#55668A;margin-bottom:2px}.sap-paso .esp.plegado{display:none}",
    ".sap-nota{display:none;margin:10px 0 0}.sap-nota.on{display:block}.sap-nota label{display:block;margin:0 4px 6px;font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:#9A6B12}",
    ".sap-nota textarea{width:100%;min-height:48px;border:1px solid #E5DED6;border-radius:14px;padding:10px 12px;font:500 15px/1.45 Montserrat,system-ui,sans-serif;color:#3E3F3F;background:#fff;resize:none}.sap-nota textarea:focus{outline:2px solid #E9826A;outline-offset:0}",
    ".sap-nota .bt{display:flex;justify-content:flex-end;gap:8px;margin-top:6px}.sap-nota button{border:0;min-height:40px;padding:0 16px;border-radius:999px;font:600 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.1em;text-transform:uppercase;background:#3E3F3F;color:#FAF8F6}.sap-nota button.sec{background:#F3EFEA;color:#3E3F3F}",
    ".sap-resp{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px}.sap-resp button{border:0;border-radius:16px;min-height:48px;padding:12px 6px;display:flex;align-items:center;justify-content:center;gap:6px;font:600 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.06em;text-transform:uppercase;transition:transform .12s}",
    ".sap-resp button:active{transform:scale(.96)}.sap-resp .si{background:#3E3F3F;color:#FAF8F6}.sap-resp .no{background:#FBEAE6;color:#9E3F2B}.sap-resp .raro{background:#FBF3E2;color:#7E5A0E}.sap-resp button[disabled]{opacity:.5}",
    ".sap-err{margin:6px 4px 0;font:500 12px/1.4 Montserrat,system-ui,sans-serif;color:#B54D36}.sap-err:empty{display:none}",
    ".sap-fin{text-align:center;padding:18px 12px 8px}.sap-fin b{display:block;font:500 21px/1.24 var(--letra-alma,Montserrat,sans-serif);letter-spacing:-.01em;margin-bottom:8px}.sap-fin p{margin:0 0 16px;font:500 14px/1.55 Montserrat,system-ui,sans-serif;color:#6F6867}",
    ".sap-fin button{border:0;min-height:44px;padding:0 22px;border-radius:999px;font:600 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.1em;text-transform:uppercase;background:#3E3F3F;color:#FAF8F6}",
    /* La barra píldora (pildora: Tu versión y «Anotar un ajuste») y «Qué es y cómo probar»: van en el panel de abajo, nunca
       encima del prototipo. El campo en 16 px: con menos, el iPhone agranda la página al tocarlo (como en js/sa-pregunta.js). */
    ".sap-porque{margin:0 2px 8px;font:400 14px/1.45 Montserrat,system-ui,sans-serif;color:#3E3F3F}",
    ".sap-pt{display:flex;align-items:center;gap:8px;margin:4px 2px 6px}.sap-pt b{flex:1;font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:#6F6867}.sap-pt button{flex:none;min-height:36px;border:0;border-radius:999px;padding:0 12px;background:#F3EFEA;color:#3E3F3F;font:600 11px Montserrat,system-ui,sans-serif}",
    ".sap-notas{display:flex;flex-direction:column;gap:4px;max-height:120px;overflow:auto;-webkit-overflow-scrolling:touch;margin-bottom:6px}",
    ".sap-notas div{align-self:flex-end;max-width:88%;background:#EEF1F7;color:#3E4A66;border-radius:14px 14px 4px 14px;padding:6px 10px;font:500 12.5px/1.35 Montserrat,system-ui,sans-serif;word-break:break-word}",
    ".sap-notas div small{display:block;font-size:9.5px;letter-spacing:.06em;text-transform:uppercase;font-family:var(--letra-rotulo,Montserrat,sans-serif);opacity:.65;margin-bottom:1px}.sap-notas img{display:block;max-width:120px;max-height:80px;border-radius:8px;margin-top:3px}",
    ".sap-chat{display:flex;align-items:flex-end;gap:4px;background:#fff;border:1px solid #DDD8D2;border-radius:24px;padding:3px}",
    ".sap-chat textarea{flex:1;min-width:0;border:0;resize:none;font:500 16px/1.35 Montserrat,system-ui,sans-serif;padding:10px 6px 10px 12px;height:42px;max-height:96px;background:transparent;color:#3E3F3F;outline:none}.sap-chat textarea::placeholder{color:#938B8A}.sap-chat .fo+input+textarea{padding-left:4px}",
    ".sap-chat button{flex:none;width:42px;height:42px;border-radius:50%;border:0;display:grid;place-items:center;background:transparent;color:#6F6867}",
    ".sap-chat .env{background:#3E3F3F;color:#FAF8F6}.sap-chat .env[disabled]{opacity:.4}.sap-chat .sap-mic:not(.sar).on{background:#E9826A;color:#fff}",
    ".sap-info{font:500 14px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F}.sap-info p{margin:0 0 6px}.sap-info h3{margin:10px 0 4px;font:600 10px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:#6F6867}",
    ".sap-info ol{margin:4px 0 0;padding-left:20px}.sap-info li{margin:0 0 8px}.sap-info li small{display:block;color:#6F6867;font-size:12.5px}",
    /* Prueba EN LA APP (Juan, 7-dic-2026, eligió A «como Lo que pienso»): sin prototipo ni marco; velo oscuro, los pasos
       numerados, «Ir a probarlo» y, al volver, Funcionó · No · Algo raro (pintarApp). */
    /* La prueba en la app se ve como «Lo que pienso» (Juan, 7-dic-2026: «a lo que yo me refería es esta pantalla»): el inicio
       detrás, velado; la roca viva grande arriba (su hueco); el rótulo, el título en serif, la tarjeta de vidrio con los pasos
       y abajo las píldoras (como js/alma-piensa.js). */
    /* La tinta y el velo (Juan, 15-dic-2026: «casi no se leen» el título y sus líneas en blanco sobre el gris claro con el halo
       oscuro): los decide SATinta.aplicar (js/sa-nav.js) con la luz REAL de lo que hay detrás (pintarApp): sobre lo claro,
       tinta sobre velo alabastro; sobre lo oscuro (la noche), blanco sobre velo tinta; el velo, el más leve que pasa 4.5:1.
       Sin SATinta, el claro con un velo que pasa sobre cualquier fondo. Lo revisa .github/contraste.js. */
    ".sap.app{--sa-tinta:#3E3F3F;--sa-tinta-suave:#5E5857;--sa-solido:#3E3F3F;--sa-solido-tx:#FFFDFB;--sa-tenue-bg:rgba(62,63,63,.08);--sa-tenue-borde:rgba(62,63,63,.16);--sa-error:#A8432E;background:var(--sa-velo,rgba(247,245,242,.86));-webkit-backdrop-filter:blur(26px) saturate(1.25);backdrop-filter:blur(26px) saturate(1.25);color:var(--sa-tinta)}",
    ".sap.app[data-sa-sobre=oscuro]{--sa-tinta:#FFFDFB;--sa-tinta-suave:#DDD6D0;--sa-solido:rgba(250,248,246,.94);--sa-solido-tx:#3E3F3F;--sa-tenue-bg:rgba(255,255,255,.18);--sa-tenue-borde:rgba(255,255,255,.45);--sa-error:#FFC9BC}",
    /* la píldora de arriba sin el hueco de la roca (la roca va grande sobre el título): el nombre centrado, sin pegarse a la orilla */
    ".sap.app .sap-tit{padding:0 18px}.sap.app .sap-tit .sap-tx{flex:1;text-align:center}",
    ".sap.app .sap-esc,.sap.app .sap-tira,.sap.app .sap-que,.sap.app .sap-cab,.sap.app .sap-roca,.sap.app .sap-menu [data-proto]{display:none!important}",
    ".sap.app .sap-cuerpo{display:flex;flex-direction:column;padding:0 16px calc(env(safe-area-inset-bottom,0px) + 14px)}.sap.app .sap-lado{width:100%;max-width:560px;align-self:center}",
    ".sap-appv{display:none}.sap.app .sap-appv{display:flex;flex:1 0 auto;flex-direction:column;align-items:center;text-align:center;width:100%;max-width:560px;align-self:center}",
    ".sap-appv .sap-roca-app{width:140px;height:140px;margin:6px 0 18px;flex:none}",
    ".sap-appv .etq{font:600 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.24em;text-transform:uppercase;color:var(--sa-tinta-suave)}",
    ".sap-appv h2{margin:12px 0 0;color:var(--sa-tinta)}",   // .sa-titulo-pantalla: el tamaño con tope por ancho (cabe en 2 líneas a 390 px)
    ".sap-appv .meta{margin-top:10px;font:600 11px var(--letra-rotulo,Montserrat,sans-serif);letter-spacing:.16em;text-transform:uppercase;color:var(--sa-tinta-suave)}",
    ".sap-appv .res{margin:18px 0 0;max-width:340px;font:500 15px/1.55 Montserrat,system-ui,sans-serif;color:var(--sa-tinta)}",
    ".sap-appv ol{list-style:none;margin:16px 0 0;padding:4px 16px;width:100%;max-width:400px;box-sizing:border-box;text-align:left;border-radius:22px;color:#3E3F3F;background:rgba(250,248,246,.86);-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px)}",
    ".sap-appv li{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid rgba(62,63,63,.08)}.sap-appv li:first-child{border-top:0}",
    ".sap-appv li>i{flex:none;width:24px;height:24px;margin-top:1px;border-radius:50%;display:grid;place-items:center;background:#EFEAE4;color:#55524F;font:600 11px Montserrat,system-ui,sans-serif;font-style:normal}",
    ".sap-appv li.ok>i{background:#2F6B47;color:#fff}.sap-appv li.no>i{background:#B54D36;color:#fff}.sap-appv li.raro>i{background:#9A6B12;color:#fff}",
    /* Del anillo a la casilla (ds/movimiento.md, regla 14; Juan, 28-dic-2026): mientras un paso se guarda, su número es un
       anillo que da vueltas; guardado, el anillo se cierra y dibuja su palomita en el mismo círculo verde de siempre. */
    ".sap-appv li>i.sa-casilla{background:none;color:#55524F;--cas-radio:50%;--cas-llena:#2F6B47}",
    ".sap-appv li b{display:block;font:500 14.5px/1.5 Montserrat,system-ui,sans-serif;color:#3E3F3F}.sap-appv li small{display:block;margin-top:3px;font:500 12.5px/1.45 Montserrat,system-ui,sans-serif;color:#5E5857}",
    ".sap-apie{width:100%;max-width:400px;margin-top:auto;padding-top:20px;display:flex;flex-direction:column;align-items:center;gap:12px}.sap-apie>p{margin:0;font:400 20px/1.32 var(--letra-alma,Montserrat,sans-serif);color:var(--sa-tinta)}",
    ".sap-apie .dos{display:flex;gap:10px;width:100%}.sap-apie .dos>button{flex:1}",
    ".sap-apie .go,.sap-apie .ya{min-height:54px;border:0;border-radius:27px;padding:0 16px;font:600 15px Montserrat,system-ui,sans-serif;cursor:pointer}.sap-apie .go{color:var(--sa-solido-tx);background:var(--sa-solido);box-shadow:0 18px 40px -22px rgba(30,20,20,.55)}",
    ".sap-apie .ya{color:var(--sa-tinta);background:var(--sa-tenue-bg);box-shadow:inset 0 0 0 .5px var(--sa-tenue-borde)}.sap-apie .go:active,.sap-apie .ya:active{scale:.96}.sap-apie>.ya{width:100%}",
    ".sap-apie .sap-resp{width:100%;margin-top:0}.sap-apie .sap-resp button{border-radius:27px;min-height:54px;background:var(--sa-tenue-bg);color:var(--sa-tinta);box-shadow:inset 0 0 0 .5px var(--sa-tenue-borde)}.sap-apie .sap-resp .si{background:var(--sa-solido);color:var(--sa-solido-tx);box-shadow:none}.sap-apie .sap-resp button[disabled]{opacity:.5}",
    ".sap-apie .cual{width:100%;display:flex;flex-direction:column;gap:8px}.sap-apie .cual button{min-height:50px;border:0;border-radius:20px;padding:11px 16px;text-align:left;font:500 14px/1.4 Montserrat,system-ui,sans-serif;color:#3E3F3F;background:rgba(250,248,246,.86)}",
    ".sap-apie textarea{width:100%;box-sizing:border-box;min-height:70px;border:0;border-radius:20px;padding:12px 16px;background:rgba(250,248,246,.94);color:#3E3F3F;font:500 15px/1.45 Montserrat,system-ui,sans-serif;resize:none}.sap-apie textarea::placeholder{color:#938B8A}",
    ".sap-apie .bt{width:100%;display:flex;gap:10px}.sap-apie .bt button{flex:1;border:0;min-height:50px;border-radius:25px;background:rgba(250,248,246,.94);color:#3E3F3F;font:600 14px Montserrat,system-ui,sans-serif}.sap-apie .bt .sec{background:var(--sa-tenue-bg);color:var(--sa-tinta);box-shadow:inset 0 0 0 .5px var(--sa-tenue-borde)}",
    ".sap-apie .sap-err{color:var(--sa-error)}.sap.app .sap-fin p{color:var(--sa-tinta-suave)}.sap.app .sap-fin button{background:var(--sa-solido);color:var(--sa-solido-tx)}",
    /* La Muestra (Juan, 7-dic-2026): foto o video corto de lo que cambió, arriba de los pasos; sin ella, nada (ni hueco) */
    ".sap-muestra{margin:14px 0 0;max-width:min(100%,400px);min-width:150px;min-height:90px;border-radius:18px;overflow:hidden;display:grid;place-items:center;background:rgba(250,248,246,.16);box-shadow:0 18px 40px -24px rgba(30,20,20,.6),inset 0 0 0 .5px rgba(255,255,255,.4)}",
    ".sap-muestra img,.sap-muestra video{display:block;width:auto;max-width:100%;max-height:min(19vh,200px)}",
    /* iPad y pantallas anchas: el prototipo a la izquierda (la mitad o más), el guion a la derecha */
    "@media (min-width:700px){.sap-cuerpo{display:grid;grid-template-columns:minmax(0,1fr) " + PROTO.lado + "px;grid-template-rows:minmax(0,1fr);grid-template-areas:'esc lado';column-gap:18px;overflow:hidden;padding:0 16px 16px}",
    ".sap-esc{grid-area:esc;height:auto;min-height:0}.sap-lado{grid-area:lado;min-height:0;margin:0;padding:0;justify-content:flex-end;overflow-y:auto;-webkit-overflow-scrolling:touch}.sap-tira{margin:0}}",
    /* Una pantalla viva a la vez: con la prueba abierta, lo de debajo no se pinta (ver tapar()) */
    /* …salvo la roca de verdad (#sa-nav-root .san-rock): sigue visible, en su hueco y encima (la roca siempre visible) */
    "html.sap-tapa body>:not(.sap):not(#sa-nav-root),html.sap-tapa body>:not(.sap) :not(#sa-nav-root .san-rock):not(#sa-nav-root .san-rock *){visibility:hidden!important;animation-play-state:paused!important}",
    /* ══ PRUEBAS v2 · LA PIEL D (Juan, 16-dic-2026: eligió C Tarjetas y D · Después en el banco v4): plástico blanco con grano
       tipo látex (un ruido SVG estático, nunca animado: --grano), caras gris lavanda con la junta gris translúcida y su labio,
       pantalla blanco papel de tinta electrónica, bloques negro grisáceo, píldoras gris oscuro y UN botón naranja: Elegir, que
       se hunde y se queda abajo (enclavamiento) hasta que se aprieta otra vez. Las clases son las mismas del armazón: esto
       solo las viste. Paleta: blancos, negros grisáceos, naranja y grises (no coral).
       BLANCO HUESO (Juan, 17-dic-2026: «el material de la interfaz del prototipo hoy es como un gris. Me gustaría que fuera un
       poquito más blanco hueso»): las caras (--lav) y el plástico (--blanco) pasan del gris lavanda a un hueso cálido y claro;
       la junta y la sombra, a un gris tibio. El texto sigue en negro grisáceo (contraste de sobra). ══ */
    ".sap.mat{--blanco:#FBF8F2;--blanco-2:#F5F0E7;--blanco-3:#ECE5D9;--lav:#F1EBE0;--lav-2:#E7DFD1;--negro:#2B2B2E;--negro-2:#3A3A3E;--pildora:#4A4A4F;--papel:#FCFAF5;--tinta:#1F1F21;--junta:rgba(170,156,136,.42);--labio:#FFFDF9;--naranja:#F08A24;--naranja-luz:#F9A44A;--naranja-osc:#C86A14;--naranja-tx:#A34E08;--naranja-hondo:#A45510;--tx:#2B2B2E;--tx2:#46464D;--sobre-negro:#F2F2F4;--sobre-naranja:#FFF8F0;--sombra:66,56,44;--borde:inset 0 1.5px 1px rgba(255,255,255,.85),inset 0 -2px 3px rgba(96,80,58,.12);--resorte:cubic-bezier(.3,1.45,.5,1);background:var(--grano,none),linear-gradient(180deg,var(--blanco),var(--blanco-2) 55%,var(--blanco-3));color:var(--tx);font-family:-apple-system,'Helvetica Neue',Montserrat,system-ui,sans-serif}",
    ".sap.mat.app{-webkit-backdrop-filter:none;backdrop-filter:none;color:var(--tx)}",   // la piel es opaca: el desenfoque de detrás ya no se ve y solo gasta
    ".sap.mat button:focus-visible{outline-color:var(--naranja)}",
    ".sap.mat .sap-atras,.sap.mat .sap-acc button{width:50px;height:42px;border-radius:999px;background:var(--grano-n,none),linear-gradient(180deg,var(--pildora),var(--negro-2));color:var(--sobre-negro);box-shadow:inset 0 1px 1px rgba(255,255,255,.14),inset 0 -2px 3px rgba(0,0,0,.3),0 6px 12px -8px rgba(var(--sombra),.7)}",
    ".sap.mat .sap-acc button.on{background:var(--naranja);color:var(--sobre-naranja)}",
    ".sap.mat .sap-tit{border:3px solid var(--junta);background:var(--grano,none),linear-gradient(180deg,var(--lav),var(--lav-2));box-shadow:0 0 0 2px var(--labio),var(--borde),0 8px 14px -10px rgba(var(--sombra),.5)}",
    ".sap.mat .sap-sub{color:var(--tx2)}.sap.mat .sap-h{color:var(--tx);font-weight:700;letter-spacing:-.01em}",
    ".sap.mat .sap-que{border:0;background:var(--grano-n,none),linear-gradient(180deg,var(--pildora),var(--negro-2));color:var(--sobre-negro);box-shadow:inset 0 1px 1px rgba(255,255,255,.14),0 4px 10px -6px rgba(var(--sombra),.6)}.sap.mat .sap-que.on{background:var(--naranja);color:var(--sobre-naranja)}",
    /* LA PANTALLA DENTRO DE LA PANTALLA (Juan, 17-dic-2026: «el borde de la pantalla que se está mostrando en el prototipo no
       está completo, sale cortado… me gustaría que fuera un borde fino, que se viera como una curva y un espacio vacío entre
       ambas texturas… que todo el borde de la pantalla se vea»). Antes la junta (6 px) y el labio (9 px) eran sombras POR
       FUERA del marco y el escenario no tenía margen: arriba y a los lados se cortaban contra la caja. Ahora el escenario deja
       MARCO_AIRE px por los 4 lados y el marco lleva, de afuera hacia adentro: un filo apenas visible, un anillo liso de
       hueso SIN grano (el espacio vacío entre la textura del fondo y la pantalla) y una línea fina de 1 px que sigue la curva
       de las esquinas. Lo mide .github/armazon-prueba-navegador.js (las 4 esquinas dentro del escenario). */
    ".sap.mat:not(.full) .sap-esc{padding:" + MARCO_AIRE + "px}",
    ".sap.mat .sap-marco{background:var(--papel);border-radius:24px;border:1px solid rgba(96,80,58,.26);box-shadow:0 0 0 6px var(--labio),0 0 0 7px rgba(150,134,112,.22),0 18px 30px -24px rgba(var(--sombra),.5)}",
    ".sap.mat .sap-marco.dev{background:var(--negro)}.sap.mat .sap-sola{background:linear-gradient(var(--papel),#E9E9E4)}.sap.mat .sap-sola p{color:var(--tinta)}",
    ".sap.mat .sap-grande{right:" + (MARCO_AIRE + 10) + "px;top:" + (MARCO_AIRE + 10) + "px;width:34px;height:34px;border:0;background:rgba(43,43,46,.72);color:var(--sobre-negro);-webkit-backdrop-filter:none;backdrop-filter:none}",   // dentro de la pantalla, con margen: nunca encima del borde
    /* Las herramientas: teclas de plástico blanco con su junta; la puesta, negro grisáceo */
    ".sap.mat .sap-tira button{background:var(--grano,none),linear-gradient(180deg,var(--blanco),#EDEDED);color:var(--pildora);box-shadow:var(--borde),0 0 0 1.5px var(--junta),0 2px 0 rgba(var(--sombra),.12)}",
    ".sap.mat .sap-tira button[aria-selected=true]{background:var(--negro);color:var(--sobre-negro);box-shadow:inset 0 1.5px 3px rgba(0,0,0,.4)}.sap.mat .sap-tira button i{color:var(--naranja)}",
    ".sap.mat .sap-des{color:var(--tx)}.sap.mat .sap-des small{color:var(--tx2)}",
    /* LAS TARJETAS (C): cada opción es una tarjeta lavanda con su nombre siempre a la vista; tocarla la MUESTRA (sube y su
       junta se pone negro grisáceo). Debajo, la placa de Elegir. */
    ".sap.mat .sap-des{display:none}",   // la pregunta va en la pantallita del botón: sin una línea más (la prueba cabe en una pantalla)
    ".sap.mat .sap-gota{flex-direction:column;align-items:stretch;gap:7px;padding:2px 2px 0;border-radius:0;background:none;box-shadow:none}",
    ".sap.mat .sap-lente{gap:9px;min-height:0;padding:4px 2px 0;flex-wrap:nowrap}.sap.mat .sap-lente.muchas{flex-wrap:wrap}.sap.mat .sap-lente .sa-pildora{opacity:0}",
    ".sap.mat .sap-lente .sap-op,.sap.mat .sap-lente .sap-op.on{flex:1 1 0;min-width:0;height:auto;min-height:46px;flex-direction:row;align-items:center;justify-content:flex-start;gap:6px;padding:5px 8px 5px 6px;border:3px solid var(--junta);border-radius:16px;background:var(--grano,none),linear-gradient(180deg,var(--lav),var(--lav-2));color:var(--tx);box-shadow:0 0 0 2px var(--labio),var(--borde),0 3px 0 rgba(var(--sombra),.12),0 10px 16px -12px rgba(var(--sombra),.6);transition:transform .35s var(--resorte),border-color .25s,box-shadow .25s}",
    ".sap.mat .sap-lente.muchas .sap-op{flex:1 1 calc(50% - 6px)}",
    ".sap.mat .sap-lente .sap-op.on{transform:translateY(-3px);border-color:var(--negro);box-shadow:0 0 0 2px var(--labio),var(--borde),0 4px 0 rgba(var(--sombra),.14),0 14px 18px -12px rgba(var(--sombra),.6)}",
    ".sap.mat .sap-lente .sap-op:active{transform:translateY(1px)}.sap.mat .sap-lente .sap-op[disabled]{opacity:.42}",
    ".sap.mat .sap-le{width:24px;height:24px;font-size:11.5px;background:var(--junta);color:var(--negro-2);box-shadow:inset 0 1px 2px rgba(var(--sombra),.25)}",
    ".sap.mat .sap-lente .sap-op.on .sap-le{background:var(--naranja);color:var(--sobre-naranja);box-shadow:none}",
    ".sap.mat .sap-no,.sap.mat .sap-lente .sap-op.on .sap-no{max-width:100%;opacity:1;padding:0;white-space:normal;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font:650 12.5px/1.2 -apple-system,'Helvetica Neue',Montserrat,system-ui,sans-serif;text-align:left}",
    ".sap.mat .sap-lente .sap-otra,.sap.mat .sap-lente .sap-otra.on{flex:0 0 62px;flex-direction:column;justify-content:center;gap:1px;align-items:center;padding:4px 2px;border-color:transparent;background:var(--grano-n,none),linear-gradient(180deg,var(--pildora),var(--negro-2));color:var(--sobre-negro)}",
    ".sap.mat .sap-lente .sap-otra.on{border-color:var(--naranja)}.sap.mat .sap-otra .sap-le{background:none;box-shadow:none;color:inherit}.sap.mat .sap-otra .sap-no{font-size:9.5px;line-height:1.1;letter-spacing:-.01em;text-align:center;-webkit-line-clamp:1}.sap.mat .sap-otra .sap-le{width:20px;height:20px}",
    /* ELEGIR · el botón de enclavamiento (como los de Music Studio): una placa lavanda con la pantallita de papel que dice la
       opción y la perilla naranja. Apretarla la hunde (70 ms, responde al tocar); queda abajo con el ícono lleno y la pantallita
       en negro: elegida. Apretarla otra vez la suelta (Deshacer) y sube con un rebote chico. */
    ".sap.mat .sap-gota .sap-elige{--hondo:0px;width:100%;height:52px;min-height:52px;padding:3px 6px 3px 3px;display:flex;align-items:center;justify-content:space-between;gap:10px;border:3px solid var(--junta);border-radius:20px;font-size:inherit;color:var(--tx);background:var(--grano,none),linear-gradient(180deg,var(--lav),var(--lav-2));box-shadow:0 0 0 2px var(--labio),var(--borde),0 12px 18px -14px rgba(var(--sombra),.65);transform:none;animation:none}",
    ".sap.mat .sap-gota .sap-elige.no{--hondo:4px}.sap.mat .sap-gota .sap-elige.apretando{--hondo:6px}.sap.mat .sap-gota .sap-elige:active{transform:none}.sap.mat .sap-gota .sap-elige[disabled]{opacity:.6}",
    ".sap-latch .pant{flex:1;min-width:0;height:100%;border-radius:13px;padding:0 12px;display:flex;flex-direction:column;gap:2px;align-items:center;justify-content:center;overflow:hidden;background:var(--papel);color:var(--tinta);box-shadow:inset 0 1.5px 3px rgba(var(--sombra),.28),inset 0 0 0 1px rgba(0,0,0,.06);font:900 18px/1 'HelveticaNeue-CondensedBlack','Helvetica Neue Condensed Black','Avenir Next Condensed','Arial Narrow',-apple-system,sans-serif;font-stretch:condensed;letter-spacing:.01em;text-transform:uppercase;white-space:nowrap;text-overflow:ellipsis;transition:background-color .25s,color .25s}",
    ".sap-latch .pant .tit{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;font:700 9.5px/1 -apple-system,'Helvetica Neue',Montserrat,sans-serif;letter-spacing:.06em;text-transform:none;color:var(--tx2)}.sap-latch.no .pant .tit{color:rgba(243,243,239,.62)}",
    ".sap-latch .pant small{font:600 12px/1 -apple-system,'Helvetica Neue',Montserrat,sans-serif;text-transform:none;letter-spacing:0;color:var(--tx2)}",
    ".sap-latch.no .pant{background:var(--negro);color:var(--papel)}",
    ".sap-latch .perilla{position:relative;flex:none;width:50px;height:50px;margin-top:-8px;border-radius:50%;background:radial-gradient(circle at 50% 58%,rgba(30,30,40,.5),rgba(30,30,40,.2) 62%,transparent 70%)}",
    ".sap-latch .tapa{position:absolute;left:5px;top:1px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--grano,none),radial-gradient(circle at 46% 36%,var(--naranja-luz),var(--naranja) 60%,#E57E1A);box-shadow:inset 0 1.5px 1px rgba(255,230,200,.5),inset 0 -2px 3px rgba(120,50,0,.25),0 calc(7px - var(--hondo)) 0 0 var(--naranja-osc),0 calc(8px - var(--hondo)) 0 0 var(--naranja-hondo),0 calc(12px - var(--hondo)) 9px -4px rgba(60,30,0,.45);transform:translateY(var(--hondo));transition:transform .5s var(--resorte),box-shadow .5s var(--resorte)}",
    ".sap-latch.apretando .tapa{transition:transform 70ms ease-out,box-shadow 70ms ease-out}",
    ".sap-latch .ico{position:relative;width:24px;height:24px;color:rgba(110,48,0,.6)}.sap-latch .ico svg{position:absolute;inset:0;width:100%;height:100%;transition:opacity .18s ease,transform .4s var(--resorte)}",
    ".sap-latch .ico .lleno{opacity:0;transform:scale(.4) rotate(-30deg)}.sap-latch.no .ico .vacio{opacity:0;transform:scale(.4) rotate(30deg)}.sap-latch.no .ico .lleno{opacity:1;transform:none}.sap-latch.no .ico{color:var(--sobre-naranja)}",
    ".sap.mat .sap-otra-bar .sap-chat,.sap.mat .sap-chat{border:3px solid var(--junta);background:var(--blanco)}.sap.mat .sap-chat .env{background:var(--negro)}.sap.mat .sap-chat .sap-mic:not(.sar).on,.sap.mat .sap-fbar .sap-mic:not(.sar).on{background:var(--naranja)}",
    ".sap.mat .sap-tuya{background:var(--lav);color:var(--tx)}",
    /* Probar: el paso en una tarjeta de plástico blanco; «Debería» en lavanda; las respuestas en teclas */
    ".sap.mat .sap-paso{border:3px solid var(--junta);border-radius:20px;background:var(--grano,none),linear-gradient(180deg,#fff,var(--blanco-2));box-shadow:0 0 0 2px var(--labio),var(--borde)}",
    ".sap.mat .sap-paso p{color:var(--tx)}.sap.mat .sap-paso .esp,.sap.mat .sap-pn-top .deb{background:var(--lav);color:var(--tx)}.sap.mat .sap-paso .esp b{color:var(--tx2)}",
    ".sap.mat .sap-barra i{background:var(--blanco-3)}.sap.mat .sap-barra i.on{background:var(--naranja)}.sap.mat .sap-ondas i{background:var(--naranja)}",
    ".sap.mat .sap-resp .si,.sap.mat .sap-fin button,.sap.mat .sap-nota button{background:var(--negro);color:var(--sobre-negro)}",
    ".sap.mat .sap-menu button svg{color:var(--naranja)}",
    ".sap.mat .sap-lente .sap-no{overflow-wrap:normal;word-break:normal;hyphens:none}",   // nunca partir una palabra a la mitad
    "@media (max-width:389px){.sap.mat .sap-lente{gap:6px}.sap.mat .sap-lente .sap-op:not(.sap-otra){padding:5px 3px;gap:4px}}",   // en el iPhone angosto cada opción se lee entera
    "@media (min-width:700px){.sap.mat .sap-lente .sap-op:not(.sap-otra){flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;min-height:64px;padding:6px 8px}.sap.mat .sap-lente .sap-otra{align-self:stretch}}",   // en el iPad la columna es angosta y sobra alto: la letra arriba, el nombre debajo
    /* La distribución de Pruebas v2 (Juan, 16-dic-2026): arriba el prototipo; JUSTO debajo, pegadas, las decisiones (.sap-dec);
       abajo Instrucciones o Ajustes con PROTO.ajustes del alto. Tocar el prototipo lo agranda y minimiza los Ajustes (.grande);
       tocarlos los abre. Un resorte suave, una sola pantalla sin bajar (la lista de Ajustes se desliza por dentro). */
    ".sap.mat:not(.app) .sap-cuerpo{display:flex;flex-direction:column;overflow:hidden;padding:0 12px calc(8px + env(safe-area-inset-bottom,0px))}",
    ".sap.mat:not(.app) .sap-esc{flex:1 1 auto;height:auto;min-height:0}",
    ".sap.mat:not(.app) .sap-dec{flex:none;padding:8px 0 0}.sap.mat .sap-dec[hidden]{display:none}",
    ".sap.mat:not(.app) .sap-lado{flex:none;height:" + Math.round(PROTO.ajustes * 100) + "vh;height:" + Math.round(PROTO.ajustes * 100) + "dvh;margin:0;padding:8px 0 0;overflow:hidden;justify-content:flex-start;transition:height .55s cubic-bezier(.32,1.18,.5,1)}",
    ".sap.mat:not(.app) .sap-panel{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:6px 2px 4px;transition:opacity .25s ease}",
    ".sap.mat.grande:not(.app) .sap-lado{height:" + PROTO.minimizado + "px;cursor:pointer}.sap.mat.grande:not(.app) .sap-panel{opacity:0;pointer-events:none}",
    ".sap.mat.sinlado:not(.app):not(.conmodo) .sap-lado{display:none}",   // sin herramientas, el panel se esconde; «Anotar un ajuste» o «Qué es» lo traen
    ".sap.mat .sap-tira{grid-template-columns:repeat(auto-fit,minmax(104px,1fr))}",
    "@media (min-width:700px){.sap.mat:not(.app) .sap-cuerpo{display:flex;padding:0 16px calc(12px + env(safe-area-inset-bottom,0px))}.sap.mat:not(.app) .sap-lado{grid-area:auto}.sap.mat:not(.app) .sap-esc{grid-area:auto}}",
    /* Instrucciones: «Paso 1», «Paso 2»… en tarjetas blancas; la que Alma dice se resalta; el botón de la voz arriba */
    ".sap.mat .sap-ih{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 8px}.sap.mat .sap-ih b{font:700 10.5px/1 -apple-system,'Helvetica Neue',Montserrat,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--tx2)}",
    ".sap.mat .sap-voz{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 14px 0 11px;border:3px solid var(--junta);border-radius:999px;background:var(--grano,none),linear-gradient(180deg,var(--lav),var(--lav-2));color:var(--tx);font:650 13px/1 -apple-system,'Helvetica Neue',Montserrat,sans-serif;box-shadow:var(--borde)}",
    ".sap.mat .sap-voz svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.sap.mat .sap-voz.callada{background:var(--negro);color:var(--sobre-negro);border-color:var(--negro)}",
    ".sap.mat .sap-pasos{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}",
    ".sap.mat .sap-pi{display:flex;flex-direction:column;gap:3px;padding:10px 14px 11px;border:3px solid var(--junta);border-radius:18px;background:var(--blanco);box-shadow:var(--borde);transition:border-color .25s,background-color .25s,transform .4s cubic-bezier(.32,1.18,.5,1)}",
    ".sap.mat .sap-pi .n{font:800 10.5px/1 -apple-system,'Helvetica Neue',Montserrat,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--naranja-tx)}.sap.mat .sap-pi p{margin:0;font:500 15px/1.4 -apple-system,'Helvetica Neue',Montserrat,sans-serif;color:var(--tx)}",
    ".sap.mat .sap-pi.dice{border-color:var(--negro);background:var(--grano,none),linear-gradient(180deg,var(--lav),var(--lav-2));transform:translateY(-1px)}.sap.mat .sap-pi.ahora{border-left-color:var(--naranja)}.sap.mat .sap-pi.dice .n{color:var(--negro)}",
    ".sap.mat .sap-pi.ok .n::after{content:' ✓';color:var(--tx)}.sap.mat .sap-pi.mal .n::after{content:' · revisar';color:var(--tx2)}",
    ".sap.mat .sap-paso.corto{margin-top:10px}.sap.mat .sap-paso.corto>p{display:none}",
    /* Ajustes: todas las pestañas del banco juntas, cada una con su nombre */
    ".sap.mat .sap-sec{margin:0 0 10px}.sap.mat .sap-sec>b{display:block;margin:2px 2px 2px;font:700 10.5px/1 -apple-system,'Helvetica Neue',Montserrat,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--tx2)}.sap.mat p.sap-sec{font-size:13px;color:var(--tx2)}",
    ".sap.mat .sap-ajustes .sap-ops,.sap.mat .sap-instr .sap-ops{min-height:0;gap:7px}.sap.mat .sap-ajustes .sap-op,.sap.mat .sap-instr .sap-op{min-height:40px;padding:7px 14px;border:3px solid var(--junta);background:var(--blanco);color:var(--tx);font:600 13.5px/1.2 -apple-system,'Helvetica Neue',Montserrat,sans-serif}",
    ".sap.mat .sap-ajustes .sap-op.on,.sap.mat .sap-instr .sap-op.on{background:var(--negro);color:var(--sobre-negro);border-color:var(--negro)}",
    /* Con varias preguntas: sus chips encima de las tarjetas */
    ".sap.mat .sap-qs{display:flex;gap:6px;margin:0 0 6px;flex-wrap:wrap}.sap.mat .sap-q{display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:0 12px;border:2px solid var(--junta);border-radius:999px;background:var(--blanco);color:var(--tx);font:650 12px/1 -apple-system,'Helvetica Neue',Montserrat,sans-serif}",
    ".sap.mat .sap-q.on{background:var(--negro);color:var(--sobre-negro);border-color:var(--negro)}.sap.mat .sap-q i{font-style:normal;color:var(--naranja)}",
    "@media (prefers-reduced-motion:reduce){.sap.mat .sap-lado,.sap.mat .sap-pi{transition:none}}",
    "@media (prefers-reduced-motion:reduce){.sap-latch .tapa,.sap-latch .ico svg,.sap.mat .sap-lente .sap-op{transition:none}}",
    "@media (prefers-reduced-motion:reduce){.sap{transition:opacity .2s}.sap.habla .sap-ondas i{animation:none}.sap-mi{transition:opacity .2s}.sap-elige{animation:none}}",
    /* YA ELEGISTE: VUELVE (Juan, 18-dic-2026: «una vez que ya seleccionamos, debería orientarnos con algún circulito o el botón
       de regresar se empieza a iluminar»). Con todas las preguntas elegidas, Atrás se ilumina en coral con un pulso suave (un
       anillo que sale y se desvanece, solo opacidad y escala de su ::after); con «reducir movimiento», el anillo quieto. */
    ".sap-atras{position:relative}.sap-atras.invita,.sap.mat .sap-atras.invita{background:#E9826A;color:var(--sa-sobre-oscuro,#fff)}",
    ".sap-atras.invita::after{content:'';position:absolute;inset:-4px;border-radius:inherit;border:2px solid #E9826A;pointer-events:none;animation:sapInvita 1.8s cubic-bezier(.3,0,.4,1) infinite}",
    "@keyframes sapInvita{0%{opacity:.75;transform:scale(.92)}70%,100%{opacity:0;transform:scale(1.28)}}",
    "@media (prefers-reduced-motion:reduce){.sap-atras.invita::after{animation:none;opacity:.6;transform:none}}"
  ].join("");
  function svg(p, sz) { return '<svg viewBox="0 0 24 24" width="' + (sz || 22) + '" height="' + (sz || 22) + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  /* El ícono del micrófono: el micrófono y, encima, el cuadrado de detener (se ve mientras graba: .sap-para). */
  /* El Botón Record único (js/sa-record.js), Decisión 159 (docs/decisiones/159-boton-record-unico.md): el mismo ícono y el mismo cuerpo redondo con su LED en todas las
     pantallas. recCls da las clases de la pieza; sin sa-record.js en la página queda el dibujo de antes. */
  function recCls(tam) { return w.SARecord ? " " + w.SARecord.clase(tam) : ""; }
  function micIco(sz) { if (w.SARecord) return w.SARecord.icono(sz); return '<span class="sap-mi sap-mi-m">' + svg(ICO.mic, sz) + '</span><span class="sap-mi sap-mi-p">' + svg(ICO.parar, sz) + '</span>'; }
  /* El sonido de inicio: el mismo de cuando empieza una llamada de Alma (js/alma-voz.js, alma-inicio). */
  var SONIDOS = "https://hub.spacioam.com/assets/alma/sonidos/";
  function sonido(n) { try { var a = new Audio(SONIDOS + n + ".wav"); a.volume = 0.9; var pr = a.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
  /* Cuándo pasa al cuadrado: en cuanto se oye voz (nivel en unidades de la llamada) o a los cuadro_ms, lo que llegue antes. */
  var MICV = { cuadro_ms: 800, voz: 0.06 };
  /* «Debería: …» una sola vez: los guiones ya escriben «Debería…» (CLAUDE.md §7) y la pantalla lo repetía. */
  function deberiaTxt(s) { s = String(s || "").trim(); return /^deber[ií]a\b/i.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : "Debería: " + s; }
/* Deslizar hacia abajo para regresar, SOLO desde la barra de arriba (Juan, 7-dic-2026: eligió A, «desde la barra de arriba»;
     B, desde cualquier parte, cerraba la prueba sin querer al subir en el prototipo). Cómo se siente: C, «Mi mejorado» (Juan,
     7-dic-2026, banco «Deslizar para regresar, como en Mi»): la prueba sigue al dedo como el panel de avisos de Mi; si la
     sueltas pasado un cuarto de la pantalla (DESLIZA.parte) o con un tirón rápido (DESLIZA.tiron px/ms, al menos DESLIZA.min px)
     se va; si no, regresa a su lugar con un pequeño rebote. deslizaBaja decide; deslizarCierra(barra, hoja, fn, op) lo escucha
     en esa barra y mueve la hoja. op.vuelve: la hoja regresa a su lugar al cerrar (como «Listo» de pantalla completa);
     op.asoma(on): deja ver lo de debajo mientras se arrastra (la prueba lo tapa para no gastar, tapar).
     Los botones de la barra siguen siendo toques. Ninguna otra parte de la prueba cierra al deslizar. */
  var DESLIZA = { parte: 0.25, tiron: 0.6, min: 24, ms: 340 };
  function deslizaBaja(dy, dx, v, alto) { return dy > Math.abs(dx || 0) && (dy >= (alto || 800) * DESLIZA.parte || ((v || 0) >= DESLIZA.tiron && dy >= DESLIZA.min)); }
  function deslizarCierra(barra, hoja, fn, op) {
    op = op || {}; var p = null, asomo = 0, quieto = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var VA = "transform " + DESLIZA.ms + "ms cubic-bezier(.22,.61,.36,1),opacity .34s", REBOTA = "transform .5s cubic-bezier(.3,1.35,.55,1)";
    function pon(y, como) {
      hoja.style.transition = quieto || !como ? "none" : como;
      hoja.style.transform = y > 0 ? "translateY(" + Math.round(y) + "px)" : "";
      hoja.style.borderRadius = y > 0 ? "26px 26px 0 0" : "";
    }
    barra.style.touchAction = "none";
    barra.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest("button,a,input,[role=button]")) { p = null; return; }
      p = { x: e.clientX, y: e.clientY, ly: e.clientY, lt: e.timeStamp, v: 0 };
      try { barra.setPointerCapture(e.pointerId); } catch (x) {}
    });
    barra.addEventListener("pointermove", function (e) {
      if (!p) return;
      p.v = (e.clientY - p.ly) / Math.max(1, e.timeStamp - p.lt); p.ly = e.clientY; p.lt = e.timeStamp;
      var dy = Math.max(0, e.clientY - p.y);
      if (dy > 4 && !asomo && op.asoma) { asomo = 1; op.asoma(true); }
      if (!quieto) pon(dy);
    });
    function regresa() {   // de vuelta a su lugar; al terminar, la hoja recupera su propia transición (el desvanecido al salir)
      var a = asomo; asomo = 0; pon(0, REBOTA);
      setTimeout(function () { if (p) return; hoja.style.transition = ""; if (a && op.asoma) op.asoma(false); }, 520);
    }
    barra.addEventListener("pointerup", function (e) {
      var q = p; p = null; if (!q) return;
      var dy = Math.max(0, e.clientY - q.y), alto = w.innerHeight || 800;
      if (!deslizaBaja(dy, e.clientX - q.x, q.v, alto)) { regresa(); return; }
      if (op.vuelve) { fn(); regresa(); return; }
      asomo = 0; pon(alto, VA); fn();   // se va hacia abajo mientras se desvanece; la hoja se quita al cerrar
    });
    barra.addEventListener("pointercancel", function () { if (p) { p = null; regresa(); } });
  }
  function el(tag, cls, txt) { var x = d.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
  var ICO = {
    atras: '<path d="M15 5l-7 7 7 7"/>', comentar: '<path d="M4 12a8 7.5 0 1 1 3.6 6.3L4 20l1-3.6A7.3 7.3 0 0 1 4 12z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    parar: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.4" fill="currentColor" stroke="none"/>',
    compartir: '<path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19v-6.5"/>',
    mas: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
    grande: '<path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5"/>', probar: '<path d="M8 5l11 7-11 7z"/>', instr: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.5M4 12h.5M4 18h.5"/>',
    ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
    voz: '<path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>', callada: '<path d="M4 10v4h3.5L12 18V6L7.5 10z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    descartar: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>', elegir: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12.3l2.4 2.4 4.6-5"/>', opciones: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    si: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', deshacer: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    foto: '<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 6l1.5-2.5h4L15.5 6"/>', enviar: '<path d="M5 12h13M13 6l6 6-6 6"/>',
    cargar: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>', salir: '<path d="M6 6l12 12M18 6L6 18"/>',
    lapiz: '<path d="M4.5 19.5h3.8L19 8.8 15.2 5 4.5 15.7z"/><path d="M13.4 6.8l3.8 3.8"/>'
  };
  /* La clave de «Otra» (Tu versión) en una pregunta: la misma que guarda el Hub (PRUEBA_OTRA_, apps-script/pruebaguiada.js) */
  var OTRA = "otra";
  /* El grano del plástico (piel D): un ruido SVG estático de 160 px que se repite (granitos de ~1,5 px y un moteado suave,
     como goma soft-touch). Se arma una vez; nunca se anima. */
  function ruido(osc, luz, mancha) {
    var f = function (id, fr, sd, rgb, a) { return "<filter id='" + id + "' x='0' y='0'><feTurbulence type='fractalNoise' baseFrequency='" + fr + "' numOctaves='2' seed='" + sd + "' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 " + rgb[0] + "  0 0 0 0 " + rgb[1] + "  0 0 0 0 " + rgb[2] + "  " + a[0] + " 0 0 0 " + a[1] + "'/></filter>"; };
    var t = "<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'>" + f("a", ".62", 4, [.3, .24, .18], osc) + f("b", ".62", 9, [1, 1, 1], luz) + f("c", ".05", 2, [.4, .32, .24], mancha) +
      "<rect width='160' height='160' filter='url(#c)'/><rect width='160' height='160' filter='url(#a)'/><rect width='160' height='160' filter='url(#b)'/></svg>";
    return 'url("data:image/svg+xml,' + encodeURIComponent(t).replace(/'/g, "%27") + '")';
  }
  var GRANO = ruido([1.05, -0.52], [1.0, -0.5], [0.5, -0.24]), GRANO_N = ruido([1.2, -0.55], [0.55, -0.3], [0.5, -0.22]);
  /* El puente háptico (alma-tactil): en la app, el golpe del Taptic Engine que ya da la isla ({ accion: "isla", golpe },
     alma-app Puente.swift: «aviso» firme, «vuelve» suave); fuera, la vibración del navegador. Nunca toca la hora. */
  function tactil(fuerte) {
    try { if (w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma) { w.webkit.messageHandlers.alma.postMessage({ accion: "isla", golpe: fuerte ? "aviso" : "vuelve" }); return; } } catch (e) {}
    try { if (navigator.vibrate) navigator.vibrate(fuerte ? 14 : 8); } catch (e) {}
  }
  /* La vibración que pide un banco (la perilla del menú, Juan 31-dic-2026: «se tiene que sentir el tic, tic, tic»): va aislado y
     la app no acepta sus mensajes, así que se la pasa esta pantalla. Solo dentro de la app; fuera, el banco vibra por su cuenta.
     tactilFreno: como mucho una suave cada 42 ms (unas 24 por segundo) y una firme cada 120 ms; una suave no pisa a la firme. */
  function tactilApp() { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); }
  function tactilFreno() {
    var suave = -1e9, firme = -1e9;
    return function (fuerte, t) { if (t - firme < 120 || (!fuerte && t - suave < 42)) return false; if (fuerte) firme = t; else suave = t; return true; };
  }
  /* La narración Media (Juan, 16-dic-2026, «Medio»): al abrir, Alma cuenta de qué va (guion.intro), orienta en dos frases
     (cuántas opciones hay y sus nombres, día y noche si el banco los tiene) y se despide con una frase que cambia cada vez.
     Nunca lee el «Debería…» (está escrito). */
  var DESPEDIDAS = ["Aquí estoy si me necesitas.", "Te dejo explorar. Avísame cuando elijas.", "Tómate tu tiempo, no hay prisa.",
    "Juega con las opciones. Si tienes dudas, tócame y te ayudo.", "Listo, lo demás es tuyo. Me cuentas cuál te gustó.", "Me hago a un lado para que mires con calma."];
  function despedida() {
    var k = 0; try { k = (+w.localStorage.getItem("sap-despedida") || 0) % DESPEDIDAS.length; w.localStorage.setItem("sap-despedida", String(k + 1)); } catch (e) { k = Math.floor(Math.random() * DESPEDIDAS.length); }
    return DESPEDIDAS[k];
  }
  function nombreCorto(n) { n = String(n || "").split("›").pop().split(":")[0].trim(); return n.length > 60 ? n.slice(0, 60).replace(/\s+\S*$/, "") : n; }
  function listaY(L) { return L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " y " + L[L.length - 1]; }
  /* Lo que Alma dice al abrir: intro · orientación · despedida (sinDespedida cuando sigue guiando los pasos) */
  function bienvenidaTx(pr, ops, eleccion, noche, sinDespedida) {
    var intro = String((pr && pr.intro) || "").trim() || "Vamos a ver " + (nombreCorto(pr && pr.nombre) || "esta prueba") + ".", o = [];
    var g = (ops || [])[0], nom = function (x) { var t = String(x.t || "").replace(new RegExp("^\\s*" + x.k + "\\s*[·.:)–—-]\\s*"), "").trim(); return t ? "la " + x.k + ", " + t : "la " + x.k; };
    if (g) {
      var ya = eleccion && eleccion[g.grupo] && eleccion[g.grupo].k;
      if (ya) o.push("Ya elegiste " + (ya === OTRA ? "tu versión" : "la " + ya) + ". Si quieres cambiarla, aprieta el botón naranja para soltarla.");
      else o.push("Tienes " + g.opciones.length + " opciones: " + listaY(g.opciones.map(nom)) + ". Toca una tarjeta para verla y aprieta el botón naranja cuando te guste.");
      if (ops.length > 1) o.push("Son " + ops.length + " preguntas; empezamos por " + (g.titulo ? "«" + g.titulo + "»" : "la primera") + ".");
    } else if (pr && pr.pasos && pr.pasos.length) o.push("Son " + pr.pasos.length + " pasos: toca Instrucciones, abajo, y te los voy diciendo.");
    if (noche) o.push("También puedes verla de día o de noche.");
    return [intro].concat(o).concat(sinDespedida ? [] : [despedida()]).join(" ");
  }
  /* El ícono que manda un banco (de su pestaña) llega como árbol y se dibuja con una lista blanca: nada de su HTML entra aquí. */
  var SVG_NS = "http://www.w3.org/2000/svg", SVG_TAGS = { svg: 1, g: 1, path: 1, circle: 1, rect: 1, line: 1, polyline: 1, polygon: 1, ellipse: 1 };
  var SVG_ATR = ["viewBox", "d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "points", "x1", "y1", "x2", "y2", "transform"];
  function svgDe(o, prof) {
    if (!o || !SVG_TAGS[o.n] || (prof || 0) > 4) return null;
    var x = d.createElementNS(SVG_NS, o.n);
    SVG_ATR.forEach(function (k) { var v = o.a && o.a[k]; if (v != null && /^[\w\s.,\-#()%]{0,2000}$/.test(String(v))) x.setAttribute(k, String(v)); });
    (o.h || []).slice(0, 40).forEach(function (c) { var y = svgDe(c, (prof || 0) + 1); if (y) x.appendChild(y); });
    if (o.n === "svg") x.setAttribute("aria-hidden", "true");
    return x;
  }

  /* ── El adaptador (va DENTRO del iframe del archivo): un banco existente entra al armazón sin redibujarlo. Esconde su
     cabecera, su dock y su barra «Comenta» (eso lo pone el armazón), le pasa sus pestañas (con su ícono como árbol) y los
     botones de la fila visible, toca el que Juan toca abajo y, en pantalla completa, acerca con dos dedos. Habla con el
     armazón solo con postMessage { tipo: "alma-armazon" }; el armazón no lee nada más de la página. ── */
  function adaptador() {
    var w = window, P = w.parent, D = document, M = D.querySelector("main.banco");
    if (P === w) return;
    /* Liviano (Juan, 5-dic-2026: «la prueba del tablero hace crash»): will-change deja una capa de composición FIJA por
       elemento, aunque no se mueva; con decenas de tarjetas de vidrio el iPhone o el iPad se queda sin memoria y la app se
       reabre. Es solo una pista para el navegador: quitarla no cambia nada a la vista y lo que se anima sigue animándose.
       El tope de lo que una prueba puede pintar a la vez lo revisa .github/prueba-liviana.js. */
    var lv = D.createElement("style"); lv.textContent = "*,*::before,*::after{will-change:auto!important}"; (D.head || D.documentElement).appendChild(lv);
    function manda(o) { o.tipo = "alma-armazon"; try { P.postMessage(o, "*"); } catch (e) {} }
    /* Tocar el prototipo lo agranda y minimiza los Ajustes (Juan, 16-dic-2026): el armazón no ve los toques del iframe */
    D.addEventListener("pointerdown", function () { manda({ que: "toque" }); }, true);
    function txt(x) { return x ? String(x.textContent || "").replace(/\s+/g, " ").trim() : ""; }
    function visible(x) { return x && !x.hidden && w.getComputedStyle(x).display !== "none"; }
    function arbol(s, prof) {
      if (!s || prof > 4) return null;
      var o = { n: s.tagName.toLowerCase(), a: {}, h: [] };
      ["viewBox", "d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height", "points", "x1", "y1", "x2", "y2", "transform"].forEach(function (k) { var v = s.getAttribute(k); if (v != null) o.a[k] = String(v).slice(0, 2000); });
      Array.prototype.slice.call(s.children, 0, 40).forEach(function (c) { var h = arbol(c, prof + 1); if (h) o.h.push(h); });
      return o;
    }
    var dock = M && M.querySelector(".dock"), cab = M && M.querySelector(".cab");
    var tabs = dock ? Array.prototype.slice.call(dock.querySelectorAll('[role="tab"]')) : [];
    var filas = dock ? Array.prototype.slice.call(dock.querySelectorAll(".fila")) : [];
    /* El título de la fila de cada pestaña: con él el armazón junta la pestaña con su pregunta del guion */
    function filaDe(b, i) {
      var id = b.getAttribute("aria-controls"), k = b.getAttribute("data-tab"), f = id ? D.getElementById(id) : null;
      if (!f && k) f = filas.filter(function (x) { return x.getAttribute("data-grupo") === k; })[0];
      if (!f && filas.length === tabs.length) f = filas[i];
      var e = f && f.querySelector(".etq"); return e ? txt(e).slice(0, 60) : "";
    }
    var esAyuda = function (b) { return /ayuda/i.test(b.id || "") || /qu[eé] es/i.test(txt(b)); };
    var botones = [], botonesT = [];
    /* La pestaña de cada fila (para «Ajustes», que junta todas: ops(true) trae las filas de todas las pestañas con su tab) */
    function tabDeFila(f) {
      for (var i = 0; i < tabs.length; i++) { var id = tabs[i].getAttribute("aria-controls"), k = tabs[i].getAttribute("data-tab"); if ((id && id === f.id) || (k && k === f.getAttribute("data-grupo"))) return i; }
      var fs = dock ? Array.prototype.slice.call(dock.querySelectorAll(".fila")) : []; return fs.length === tabs.length ? fs.indexOf(f) : -1;
    }
    function ops(todas) {
      var lista = [], out = [];
      var pon = function (b, tb) {
        if ((!todas && !visible(b)) || b.hidden || /elige-btn|completa-btn/.test(b.className || "")) return;
        var sm = b.querySelector("small"), t = txt(b), st = sm ? txt(sm) : "";
        if (st && t.slice(-st.length) === st) t = t.slice(0, -st.length).trim();
        out.push({ i: lista.length, tab: tb, t: (t || b.getAttribute("aria-label") || "").slice(0, 80), sub: st.slice(0, 80), dis: !!b.disabled,
          on: b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-checked") === "true" || /\b(on|sel)\b/.test(b.className || "") });
        lista.push(b);
      };
      if (dock) Array.prototype.forEach.call(dock.querySelectorAll(".fila"), function (f) {
        if (!todas && !visible(f)) return;
        var tb = todas ? tabDeFila(f) : -1;
        Array.prototype.forEach.call(f.querySelectorAll("button, .etq"), function (x) { if (x.tagName === "BUTTON") pon(x, tb); else if (!x.hidden && txt(x)) out.push({ etq: txt(x).slice(0, 40), tab: tb }); });
      });
      /* lo que el banco tiene fuera de sus filas (Antes · Después, Parar, Reiniciar…) también se puede tocar */
      var extra = [];
      if (dock) Array.prototype.forEach.call(dock.querySelectorAll("button"), function (b) { if (!b.closest(".fila") && !b.closest('[role="tablist"]') && b.getAttribute("role") !== "tab") extra.push(b); });
      if (cab) Array.prototype.forEach.call(cab.querySelectorAll("button"), function (b) { if (!esAyuda(b)) extra.push(b); });
      if (extra.length && out.length) out.push({ etq: "·", tab: -1 });
      extra.forEach(function (b) { pon(b, -1); });
      if (todas) botonesT = lista; else botones = lista;
      return out;
    }
    function actual() { for (var i = 0; i < tabs.length; i++) if (tabs[i].getAttribute("aria-selected") === "true") return i; return tabs.length ? 0 : -1; }
    function informar() { manda({ que: "ops", tab: actual(), ops: ops(), todas: ops(true) }); }
    /* «Qué es y cómo probar» del banco (su <dialog>), en líneas de texto */
    function ayuda() {
      var dl = D.querySelector("dialog"); if (!dl) return [];
      var todos = Array.prototype.slice.call(dl.querySelectorAll("h1,h2,h3,h4,p,li,tr"));
      return todos.filter(function (x) { return !todos.some(function (y) { return y !== x && x.contains(y); }); }).slice(0, 60).map(function (x) {
        var t = x.tagName === "TR" ? Array.prototype.map.call(x.children, txt).filter(Boolean).join(": ") : txt(x);
        return { h: /^H\d$/.test(x.tagName), t: t.slice(0, 400) };
      }).filter(function (x) { return x.t && !/^cerrar$/i.test(x.t); });
    }
    if (M) {
      var st = D.createElement("style");
      st.textContent = "main.banco{height:100%!important;min-height:0!important;grid-template-rows:minmax(0,1fr)!important;padding:4px!important}main.banco>.cab,main.banco>.dock,main.banco.completa.hoja>.dock,main.banco>.comenta,.elige-flota,.comenta-flota,.completa-btn,.completa-salir,.completa-opc{display:none!important}main.banco>.escena{grid-row:1!important}html,body{height:100%!important;overflow:hidden!important}";
      D.head.appendChild(st);
      M.classList.remove("completa", "hoja"); D.body.classList.remove("completa");   // su «pantalla completa» propia la hace el armazón
      manda({ que: "listo", banco: true, titulo: txt(cab && cab.querySelector("h1")), ayuda: ayuda(),
        tabs: tabs.map(function (b, i) { var s = b.querySelector("span"); return { t: (s ? txt(s) : txt(b)).slice(0, 40), ico: arbol(b.querySelector("svg"), 0), k: String(b.getAttribute("data-tab") || "").slice(0, 40), etq: filaDe(b, i) }; }), tab: actual(), ops: ops(), todas: ops(true) });
      try { w.dispatchEvent(new Event("resize")); } catch (e) {}
      var t0 = 0;
      new w.MutationObserver(function () { clearTimeout(t0); t0 = setTimeout(informar, 90); }).observe(dock || M, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-pressed", "aria-selected", "class", "hidden", "disabled"] });
    } else manda({ que: "listo", banco: false, titulo: txt(D.querySelector("h1")) || D.title || "" });
    /* Pantalla completa: acercar con dos dedos (y con − y + del armazón). Un dedo sigue usando el prototipo. */
    var Z = { on: false, z: 1, x: 0, y: 0, g: null }, R = D.documentElement;
    function poner() { R.style.transformOrigin = "0 0"; R.style.transform = Z.z === 1 ? "" : "translate(" + Z.x + "px," + Z.y + "px) scale(" + Z.z + ")"; manda({ que: "zoom", z: Z.z }); }
    function limitar() { var W = w.innerWidth, H = w.innerHeight; Z.z = Math.max(1, Math.min(5, Z.z)); Z.x = Math.min(0, Math.max(W - W * Z.z, Z.x)); Z.y = Math.min(0, Math.max(H - H * Z.z, Z.y)); }
    function dos(t) { var a = t[0], b = t[1]; return { d: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)), cx: (a.clientX + b.clientX) / 2, cy: (a.clientY + b.clientY) / 2 }; }
    w.addEventListener("touchstart", function (e) { if (Z.on && e.touches.length === 2) { var g = dos(e.touches); Z.g = { d: g.d, cx: g.cx, cy: g.cy, z: Z.z, x: Z.x, y: Z.y }; } }, { passive: true });
    w.addEventListener("touchmove", function (e) {
      if (!Z.g || e.touches.length !== 2) return; e.preventDefault();
      var g = dos(e.touches), px = (Z.g.cx - Z.g.x) / Z.g.z, py = (Z.g.cy - Z.g.y) / Z.g.z;
      Z.z = Math.max(1, Math.min(5, Z.g.z * g.d / Z.g.d)); Z.x = g.cx - px * Z.z; Z.y = g.cy - py * Z.z; limitar(); poner();
    }, { passive: false });
    w.addEventListener("touchend", function (e) { if (e.touches.length < 2) Z.g = null; });
    D.addEventListener("gesturestart", function (e) { if (Z.on) e.preventDefault(); });
    w.addEventListener("message", function (ev) {
      if (ev.source !== P) return; var m = ev.data; if (!m || m.tipo !== "alma-armazon") return;
      if (m.que === "tab" && tabs[m.i]) { tabs[m.i].click(); setTimeout(informar, 40); }
      else if (m.que === "tocar" && botones[m.i]) { botones[m.i].click(); setTimeout(informar, 70); }
      else if (m.que === "tocarT" && botonesT[m.i]) {   // un botón de «Ajustes»: si es de otra pestaña, primero esa pestaña
        if (m.tab >= 0 && tabs[m.tab] && tabs[m.tab].getAttribute("aria-selected") !== "true") tabs[m.tab].click();
        botonesT[m.i].click(); setTimeout(informar, 70);
      }
      else if (m.que === "zoom") {
        if ("on" in m) { Z.on = !!m.on; if (!Z.on) { Z.z = 1; Z.x = Z.y = 0; poner(); } setTimeout(function () { try { w.dispatchEvent(new Event("resize")); } catch (e) {} }, 60); }
        if (m.z && Z.on) { var cx = w.innerWidth / 2, cy = w.innerHeight / 2, k = m.z / Z.z; Z.x = cx - (cx - Z.x) * k; Z.y = cy - (cy - Z.y) * k; Z.z = m.z; limitar(); poner(); }
      }
    });
  }
  /* El archivo con su adaptador y su aparato */
  function conAdaptador(html) {
    var s = "<script>(" + String(adaptador).replace(/<\/script/gi, "<\\/script") + ")();<\/script>";
    html = /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, s + "</body>") : html + s;
    /* El micrófono del banco (js/sa-microfono.js, SAMicrofono.dentro) va AL PRINCIPIO: un banco que guarda
       window.SpeechRecognition al cargar ya recibe el del puente. */
    if (w.SAMicrofono && w.SAMicrofono.dentro) {
      var m = "<script>(" + String(w.SAMicrofono.dentro).replace(/<\/script/gi, "<\\/script") + ")();<\/script>";
      html = /<head\b[^>]*>/i.test(html) ? html.replace(/<head\b[^>]*>/i, function (h) { return h + m; }) : m + html;
    }
    return html;
  }
  function aparatoDe(html) {
    if (/<main\b[^>]*class=["'][^"']*\bbanco\b/i.test(html)) return "banco";   // el banco dibuja su aparato
    var m = /<meta[^>]+name=["']alma:aparato["'][^>]*content=["'](\w+)["']/i.exec(html) || /<meta[^>]+content=["'](\w+)["'][^>]*name=["']alma:aparato["']/i.exec(html);
    var a = m ? m[1].toLowerCase() : "telefono";
    return APARATOS[a] || a === "ninguno" ? a : "telefono";
  }

  /* ── La voz local: la app (puente «prueba») o, fuera de la app, la del navegador ── */
  var puente = null, esperas = {}, seq = 0, puenteEmpieza = false;
  function nativo() { try { return !!(w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma); } catch (e) { return false; } }
  function mandar(o) { try { w.webkit.messageHandlers.alma.postMessage(Object.assign({ accion: "prueba" }, o)); return true; } catch (e) { return false; } }
  w.AlmaPruebaGuiada = { evento: function (e) {
    if (!e) return;
    if (e.tipo === "hola") { puente = true; puenteEmpieza = +e.version >= 2; var h = esperas.hola; delete esperas.hola; if (h) h(true); return; }
    /* «empieza» (el audio empezó a sonar) y «va» (la palabra que suena) llegan ANTES del fin: la espera sigue (Decisión 019) */
    var f = esperas[e.id]; if (!f) return; if (e.tipo !== "empieza" && e.tipo !== "va") delete esperas[e.id]; f(e);
  } };
  function saludar() {
    if (puente !== null) return Promise.resolve(puente);
    if (!nativo()) { puente = false; return Promise.resolve(false); }
    return new Promise(function (ok) { esperas.hola = ok; mandar({ que: "hola", eventos: ["empieza", "va"] }); setTimeout(function () { if (esperas.hola) { delete esperas.hola; puente = false; ok(false); } }, 900); });
  }
  /* Las voces locales (#1213): alma · claudio · maricarmen; cualquier otra cosa es alma. Nada de ElevenLabs. */
  var VOCES = ["alma", "claudio", "maricarmen"];
  function vozDe(x) { x = String(x || "").toLowerCase().trim(); return VOCES.indexOf(x) >= 0 ? x : "alma"; }
  /* Fuera de la app: Alma y Maricarmen, dos voces de mujer distintas si el navegador tiene; Claudio, una de hombre. Si no
     hay otra, la misma voz con otro tono. */
  var HOMBRE = /\b(jorge|diego|juan|carlos|pablo|ra[uú]l|[aá]lvaro|alonso|enrique|andr[eé]s|miguel|antonio|jos[eé]|manuel|francisco|gonzalo|federico|tom[aá]s)\b|\bmale\b/i;
  function vozNavegador(quien) {
    var l = []; try { l = w.speechSynthesis.getVoices() || []; } catch (e) {}
    var es = l.filter(function (v) { return /^es/i.test(v.lang); });
    var hombres = es.filter(function (v) { return HOMBRE.test(v.name); }), mujeres = es.filter(function (v) { return !HOMBRE.test(v.name); });
    if (quien === "claudio") return { v: hombres[0] || es[0] || null, tono: hombres[0] ? 1 : 0.7 };
    if (quien === "maricarmen") return { v: mujeres[1] || mujeres[0] || es[0] || null, tono: mujeres[1] ? 1.05 : 1.25 };
    return { v: mujeres[0] || es[0] || null, tono: 1 };
  }
  /* ── LA ROCA SE MUEVE CON LO QUE DICE (Juan, 7-dic-2026: «Si Alma está leyendo algo, debería reaccionar»). Mientras Alma
     dice algo, la roca de verdad (en el hueco de la prueba, js/sa-nav.js huecoDe) se mueve con su gelatina por el MISMO canal
     de la voz fuera de la llamada: SANav.vozFuera, en las unidades de la app (rms × 6). Hoy ni la voz de la app (la acción
     «prueba» de alma-app, PruebaGuiada.swift, reproduce un WAV) ni la del navegador dan su nivel: aquí se arma uno creíble
     con las sílabas del texto (un golpe por sílaba, pausas entre palabras y más largas en las comas y los puntos). Cuando la
     app mande el nivel real con AlmaVozFuera(v) (el mismo puente de los avisos), ese gana solo: vozFuera ignora el sintético
     mientras llega el real. Aquí no hay que cambiar nada. Solo con la voz de Alma (Claudio y Maricarmen, en las
     conversaciones de ejemplo, no la mueven) y nunca con «reducir movimiento». ── */
  var SILABA = { ms: 190, varia: 0.35, palabra_ms: 70, coma_ms: 260, punto_ms: 480, pico: 1.7, piso: 0.15, forma: 0.7, cada_ms: 40 };
  function silabas(t) {
    var L = [];
    String(t || "").toLowerCase().split(/(\s+|[^\sa-z0-9áéíóúüñ]+)/).forEach(function (x) {
      if (!x) return;
      if (/^\s+$/.test(x)) L.push({ ms: SILABA.palabra_ms, a: 0 });
      else if (/[.!?…]/.test(x) && !/[a-z0-9áéíóúüñ]/.test(x)) L.push({ ms: SILABA.punto_ms, a: 0 });
      else if (/[,;:]/.test(x) && !/[a-z0-9áéíóúüñ]/.test(x)) L.push({ ms: SILABA.coma_ms, a: 0 });
      else if (/[a-z0-9áéíóúüñ]/.test(x)) {
        var n = (x.match(/[aeiouáéíóúü]+/g) || []).length || 1;
        for (var i = 0; i < n; i++) L.push({ ms: SILABA.ms * (1 + (Math.random() * 2 - 1) * SILABA.varia), a: 0.55 + Math.random() * 0.45 });
      }
    });
    return L;
  }
  /* → para(): deja de moverla (solo la de este texto: si ya empezó otro, ese sigue) */
  var vozRocaPara = null;
  function vozRoca(t, quien) {
    if (vozRocaPara) vozRocaPara();
    var rm = false; try { rm = w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var L = silabas(t), tot = L.reduce(function (a, x) { return a + x.ms; }, 0);
    if (quien !== "alma" || rm || !tot || !(w.SANav && w.SANav.vozFuera)) return function () {};
    var t0 = Date.now(), it = setInterval(function () {
      var u = (Date.now() - t0) % tot, i = 0; while (i < L.length - 1 && u > L[i].ms) { u -= L[i].ms; i++; }
      var x = L[i], v = x.a ? SILABA.piso + x.a * SILABA.pico * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, u / x.ms))), SILABA.forma) : 0;
      try { w.SANav.vozFuera(v, { sintetica: true }); } catch (e) {}
    }, SILABA.cada_ms);
    var para = vozRocaPara = function () { clearInterval(it); if (vozRocaPara !== para) return; vozRocaPara = null; try { w.SANav.vozFuera(0, { sintetica: true }); } catch (e) {} };
    return para;
  }
  function vozRocaQuieta() { if (vozRocaPara) vozRocaPara(); }
  /* ── NARRAR: LA ROCA Y EL TEXTO VAN CON LA VOZ QUE SUENA (Juan, 8-dic-2026: «el botón roca empieza a tener movimiento
     antes de que empiece a salir la voz […] Siempre tiene que estar sincronizado con la voz, no con la lectura del texto. Eso
     es una regla esencial»). Decisión 019 (docs/decisiones/019-narrar-con-la-voz.md): la roca y el texto, con la voz que suena.
     Toda pantalla que narra pasa por SAPrueba.narrar(dicho, { quien, escribir(parcial, fin), texto, empieza(), entero }) → Promise({ sono }):
     la prueba guiada (hablar), el banco de prueba (el puente alma-voz: «empieza» y «listo») y Lo que pienso (js/alma-piensa.js,
     conVoz: la burbuja y la narración de los pasos, que escribe el título mientras dice otra frase: texto).
     Pide la voz y NO enciende nada hasta que el audio EMPIEZA a sonar: en el navegador, onstart; en la app, el evento
     «empieza» de PruebaGuiada.swift (al primer búfer que suena; con su duración). Desde ahí, y solo desde ahí (empezo()),
     la roca habla (vozRoca; el nivel real de la app gana) y el texto avanza con la voz: hasta la palabra que suena (onboundary
     del navegador o «va» de la voz del iPhone) o, sin eso, el tiempo desde que empezó sobre lo que dura (la duración del
     audio de la app o NARRA.voz_ms_letra). Con el fin real se apaga todo y queda la frase entera. Si la voz no empieza a
     tiempo (NARRA.sin_voz_ms; en la app, lo que espera a la voz local más eso) queda solo el texto, sin roca hablando; si al
     final no sonó, la frase se queda lo que tarda en leerse. Lo revisa .github/narrar-con-la-voz.js (una voz que tarda
     800 ms: ni la roca ni el texto antes). ── */
  var NARRA = { bienvenida_ms: 2500, sin_voz_ms: 2500, cada_ms: 50, voz_ms_letra: 62, tope_estimado: 0.92, lectura_ms_letra: 40, lectura_min_ms: 600,
    app: { base_s: 4, letras_s: 25, min_s: 5, max_s: 20 } };   // app: lo que espera la app a la voz local (PruebaGuiadaReglas.espera)
  /* La voz local, sin pantalla: → Promise al terminar de sonar (o al no poder). ev.empieza({ duracion? }) cuando el audio empieza a
     sonar, ev.va(i) con la palabra que suena (índice en t) y ev.espera(ms) cuánto esperar a que empiece. Solo la usa narrar. */
  function sonar(t, quien, ev) {
    return saludar().then(function (hay) {
      if (hay) {
        var app = NARRA.app, esp = Math.min(app.max_s, Math.max(app.min_s, app.base_s + t.length / app.letras_s)) * 1000;
        ev.espera(puenteEmpieza ? esp + NARRA.sin_voz_ms : 0);   // una app vieja no avisa cuándo suena: solo el texto
        return new Promise(function (ok) {
          var id = "d" + (++seq);
          esperas[id] = function (e) { if (e && e.tipo === "empieza") ev.empieza(e); else if (e && e.tipo === "va") ev.va(+e.i); else ok(); };
          mandar({ que: "decir", texto: t, id: id, voz: quien });
          setTimeout(function () { if (esperas[id]) { delete esperas[id]; ok(); } }, esp + NARRA.sin_voz_ms + t.length * NARRA.voz_ms_letra * 2);
        });
      }
      if (!w.speechSynthesis || !w.SpeechSynthesisUtterance) { ev.espera(0); return; }
      ev.espera(NARRA.sin_voz_ms);
      return new Promise(function (ok) {
        try {
          w.speechSynthesis.cancel(); var u = new w.SpeechSynthesisUtterance(t), nv = vozNavegador(quien); u.lang = nv.v ? nv.v.lang : "es-MX"; if (nv.v) u.voice = nv.v; u.pitch = nv.tono; u.rate = 0.95;
          u.onstart = function () { ev.empieza({}); };
          u.onboundary = function (e) { if (e && e.name !== "sentence" && e.charIndex >= 0) ev.va(e.charIndex); };
          u.onend = u.onerror = function () { ok(); }; w.speechSynthesis.speak(u);
        } catch (e) { ok(); }
        setTimeout(ok, NARRA.sin_voz_ms + t.length * NARRA.voz_ms_letra * 2);
      });
    });
  }
  /* El narrador, sin pantalla ni voz propias (las recibe: así lo prueba .github/narrar-con-la-voz.js con una voz de mentira).
     → { narrar, cortar }. cortar(): lo que suena se corta y su texto queda entero, sin esperar. */
  function narrador(sonar, rocaVoz, N, ahora) {
    var turno = 0;
    function narrar(t, o) {
      o = o || {}; t = String(t || "").trim(); var mio = ++turno, quien = o.quien;
      var escribir = typeof o.escribir === "function" ? o.escribir : null, escrito = o.texto != null ? String(o.texto) : t;   // texto: lo que se escribe, si no es lo que se dice
      var empezo = false, fin = false, paraRoca = null, reloj = null, sinVoz = null, t0 = 0, dura = 0, va = -1, puesto = -1;
      function pon(k, ultimo) {
        if (!escribir || (fin && !ultimo)) return;
        k = Math.max(0, Math.min(t.length, k)); if (k <= puesto && !ultimo) return; puesto = Math.max(puesto, k);
        var k2 = ultimo ? escrito.length : escrito === t ? puesto : Math.round(escrito.length * puesto / Math.max(1, t.length));
        if (!ultimo && escrito !== t) { var m = /^\S*/.exec(escrito.slice(k2)); k2 += m ? m[0].length : 0; }   // al paso de lo dicho, hasta el fin de la palabra
        try { escribir(escrito.slice(0, k2), !!ultimo); } catch (e) {}
      }
      function finDePalabra(i) { var m = /^\S*/.exec(t.slice(i)); return i + (m ? m[0].length : 0); }
      function avanza() {
        var dt = ahora() - t0, k = va >= 0 ? finDePalabra(va) : 0;
        if (dura) k = Math.max(k, Math.floor(t.length * Math.min(1, dt / dura)));
        else if (va < 0) k = Math.floor(t.length * Math.min(N.tope_estimado, dt / (t.length * N.voz_ms_letra)));
        pon(k);
      }
      /* EL ÚNICO lugar donde la roca habla y el texto avanza: cuando el audio empezó a sonar */
      function empezo_(e) {
        if (empezo || fin || mio !== turno) return; empezo = true; t0 = ahora();
        dura = e && +e.duracion > 0 ? +e.duracion * 1000 : 0;
        paraRoca = rocaVoz(t, quien);
        if (o.empieza) { try { o.empieza(); } catch (x) {} }
        if (o.entero) pon(t.length); else { pon(0); reloj = setInterval(avanza, N.cada_ms); }   // entero: con reducir movimiento, la frase de una vez (al sonar)
      }
      if (!t) return Promise.resolve({ sono: false });
      var ev = {
        empieza: empezo_,
        va: function (i) { if (!empezo || fin || !(i >= 0) || i <= va) return; va = Math.min(i, t.length); avanza(); },
        espera: function (ms) { clearTimeout(sinVoz); sinVoz = setTimeout(function () { if (!empezo) pon(t.length); }, ms); }   // no sonó a tiempo: solo el texto
      };
      return Promise.resolve().then(function () { return sonar(t, quien, ev); }).catch(function () {}).then(function () {
        var cortada = mio !== turno;
        fin = true; clearTimeout(sinVoz); clearInterval(reloj); if (paraRoca) paraRoca();
        pon(t.length, true);
        if (empezo || cortada || !escribir) return { sono: empezo };
        return new Promise(function (ok) { setTimeout(function () { ok({ sono: false }); }, Math.max(N.lectura_min_ms, t.length * N.lectura_ms_letra)); });   // no sonó: lo que tarda en leerse
      });
    }
    return { narrar: narrar, cortar: function () { turno++; } };
  }
  var NARRADOR = narrador(function (t, quien, ev) { return sonar(t, vozDe(quien), ev); }, function (t, quien) { return vozRoca(t, vozDe(quien)); }, NARRA, function () { return Date.now(); });
  var narrar = NARRADOR.narrar;
  var voz = {
    /* → lo que oyó ("" si nada). Fuera de la app, solo si el navegador sabe reconocer la voz. */
    escuchar: function (seg) {
      return saludar().then(function (hay) {
        if (hay) return new Promise(function (ok) { var id = "e" + (++seq); esperas[id] = function (e) { ok(e && e.texto ? String(e.texto) : ""); }; mandar({ que: "escuchar", id: id, segundos: seg || 8 });
          setTimeout(function () { if (esperas[id]) { delete esperas[id]; ok(""); } }, ((seg || 8) + 6) * 1000); });
        var SR = w.SpeechRecognition || w.webkitSpeechRecognition; if (!SR) return "";
        return new Promise(function (ok) {
          var r, hecho = false, fin = function (t) { if (hecho) return; hecho = true; try { r.stop(); } catch (e) {} ok(t || ""); };
          try { r = new SR(); r.lang = "es-MX"; r.interimResults = false; r.maxAlternatives = 1; r.onresult = function (e) { fin(e.results[0][0].transcript); }; r.onerror = r.onend = function () { fin(""); }; r.start(); } catch (e) { fin(""); }
          setTimeout(function () { fin(""); }, (seg || 8) * 1000);
        });
      });
    },
    callar: function () {
      NARRADOR.cortar(); vozRocaQuieta();
      Object.keys(esperas).forEach(function (k) { if (k !== "hola") { var f = esperas[k]; delete esperas[k]; try { f({}); } catch (e) {} } });
      if (puente) mandar({ que: "callar" }); else { try { if (w.speechSynthesis) w.speechSynthesis.cancel(); } catch (e) {} }
    }
  };


  /* UNA PANTALLA VIVA A LA VEZ (Juan, 5-dic-2026: «la prueba del tablero se cae cada vez que toco una opción»). La prueba
     se abre ENCIMA de la página que la llama (alma/inicio.html con Pendientes), en el mismo proceso que el prototipo. Sin
     esto, debajo del armazón seguían pintándose el inicio entero y Pendientes (18 vidrios y ~130 MB de capas a 2x en el
     iPad, más a 3x en el iPhone) y su física cuadro a cuadro: dos pantallas vivas a la vez, y el iPhone o el iPad mataba la
     página. Ya abierta (cuando terminó de aparecer), lo de debajo pasa a visibility: hidden (no se pinta ni ocupa capas;
     su estado y su lugar quedan igual) y se avisa «sa-tapa» para que sus bucles se detengan (js/alma-fisica.js). Al
     cerrar, vuelve tal cual. Lo revisa .github/prueba-liviana.js (capas de toda la página, a la escala del aparato). */
  /* La tapa la piden las pruebas que están EN la pantalla (Juan, 17-dic-2026: «al cerrar una prueba… se queda atascada»:
     pantalla crema con solo la roca). Antes era un contador: si una prueba se iba sin pasar por cerrar (otra la tapó, una
     notificación llevó a otro lado, la página volvió de atrás), el contador quedaba arriba y el inicio seguía escondido.
     Ahora la tapa se calcula de las pruebas vivas: una que ya no está en la página, o que se está yendo, no tapa nada; se
     vuelve a mirar cada vez que cambia el cuerpo de la página, al volver a la app y al regresar con «atrás». Y
     SAPrueba.cerrarTodas() (SADestino.inicio, js/sa-destino.js) cierra las que queden: cerrar una capa SIEMPRE deja el
     inicio completo. Decisión 090 (docs/decisiones/090-el-mensaje-de-alma-con-su-contexto.md). */
  var TAPAN = [], CIERRES = [];
  function tapaMirar() {
    TAPAN = TAPAN.filter(function (r) { return r.isConnected && r.classList.contains("on"); });
    var on = TAPAN.length > 0, antes = d.documentElement.classList.contains("sap-tapa");
    if (on === antes) return;
    d.documentElement.classList.toggle("sap-tapa", on);
    try { w.dispatchEvent(new CustomEvent("sa-tapa", { detail: { on: on } })); } catch (e) {}
  }
  function tapar(on, root) {
    if (on && root && TAPAN.indexOf(root) < 0) TAPAN.push(root);
    if (!on) TAPAN = TAPAN.filter(function (r) { return r !== root; });
    tapaMirar();
  }
  try { new MutationObserver(tapaMirar).observe(d.body || d.documentElement, { childList: true }); } catch (e) {}
  w.addEventListener("pageshow", tapaMirar);
  d.addEventListener("visibilitychange", function () { if (!d.hidden) tapaMirar(); });

  /* ── Notas de voz que todavía no llegan al Hub (Juan, 7-dic-2026: «dice que se está guardando y se guarda en teoría, no
     debería de pasar esto»). Cada grabación queda primero en el teléfono (IndexedDB «alma-notas-voz») y se borra de ahí
     solo cuando el Hub dice ok. Si la red falla, tarda o se cierra la prueba, se vuelve a mandar sola (nvAgenda, abajo); su
     cid hace que el Hub no la guarde dos veces (pruebaNota_, pruebaguiada.js).
     Reintento solo (Juan, 7-dic-2026: «Que el reintento sea automático y que se haga inclusive cuando la persona esté fuera
     de esa pantalla… los primeros 3 intentos… un poco corta. Luego se hace una pausa, tal vez de unos 5 o 10 minutos… se
     esperan otros 5 minutos y así… y automáticamente debe mandársele a Claudio»). Una sola agenda para todas: tras cada
     falla espera ESPERAS[fallas − 1] (10 s, 30 s, 1 min, luego 10 min) y después CADA (5 min), sin tope; nadie la borra sin
     el ok del Hub y ya no hay botón para reintentar. Corre con la prueba abierta o cerrada: la arranca SAPrueba.notas(api) al
     cargar el inicio y vuelve a mirar al volver la red (online) o la app (visibilitychange). Si el Hub la rechaza 4 veces, o
     tras 8 fallas de red o de tiempo, el teléfono se lo cuenta al Hub UNA vez por nota (traza «rendida») y el Hub se lo
     pasa a Claudio (pruebaNotaRendida_, pruebaguiada.js); la nota sigue reintentándose mientras Claudio lo arregla. ── */
  var NV = { mem: {}, db: null, yendo: {}, api: null, avisar: null, timer: 0, tanda: false, ESPERAS: [10e3, 30e3, 60e3, 600e3], CADA: 300e3, RINDE_RED: 8, RINDE_HUB: 4 };
  function nvEspera(fallas) { return NV.ESPERAS[fallas - 1] || NV.CADA; }
  function nvDb() {
    if (!NV.db) NV.db = new Promise(function (ok) {
      try {
        var rq = w.indexedDB.open("alma-notas-voz", 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore("n", { keyPath: "cid" }); };
        rq.onsuccess = function () { ok(rq.result); }; rq.onerror = rq.onblocked = function () { ok(null); };
      } catch (e) { ok(null); }
    });
    return NV.db;
  }
  function nvGuardar(o) {
    NV.mem[o.cid] = o;
    return nvDb().then(function (db) {
      if (db) return new Promise(function (ok) { try { var tx = db.transaction("n", "readwrite"); tx.objectStore("n").put(o); tx.oncomplete = tx.onerror = tx.onabort = function () { ok(); }; } catch (e) { ok(); } });
    }).then(function () { nvLed(); });
  }
  function nvBorrar(cid) { delete NV.mem[cid]; return nvDb().then(function (db) { if (db) { try { db.transaction("n", "readwrite").objectStore("n").delete(cid); } catch (e) {} } }).then(function () { nvLed(); }); }
  /* El LED del Botón Record (Decisión 159): ámbar fijo mientras quede una nota guardada en el teléfono sin llegar al Hub;
     se apaga cuando llega. El rojo de grabando manda (lo pone la clase on). */
  function nvLed(l) {
    /* cuenta solo las llaves (nunca lee el audio); con la lista que ya trae nvAgenda, ni eso */
    var hay = l ? Promise.resolve(l.length) : nvDb().then(function (db) {
      var mem = Object.keys(NV.mem).length;
      if (!db) return mem;
      return new Promise(function (ok) { try { var rq = db.transaction("n").objectStore("n").count(); rq.onsuccess = function () { ok(Math.max(mem, rq.result || 0)); }; rq.onerror = function () { ok(mem); }; } catch (e) { ok(mem); } });
    });
    return hay.then(function (n) { NV.hay = n > 0; nvLedPoner(d); }, function () {});
  }
  function nvLedPoner(raiz) { if (w.SARecord) Array.prototype.forEach.call(raiz.querySelectorAll("button.sap-mic.sar:not(.on)"), function (b) { w.SARecord.estado(b, NV.hay ? "pendiente" : "quieto"); }); }
  function nvTodas() {
    var mem = function () { return Object.keys(NV.mem).map(function (k) { return NV.mem[k]; }); };
    return nvDb().then(function (db) {
      if (!db) return mem();
      return new Promise(function (ok) {
        try { var rq = db.transaction("n").objectStore("n").getAll(); rq.onsuccess = function () { var l = rq.result || [], ya = {}; l.forEach(function (x) { ya[x.cid] = 1; }); ok(l.concat(mem().filter(function (x) { return !ya[x.cid]; }))); }; rq.onerror = function () { ok(mem()); }; }
        catch (e) { ok(mem()); }
      });
    });
  }
  function nvFallo(e) { return e === "timeout" ? "El Hub tardó demasiado." : e === "red" ? "Sin conexión." : /^HTTP/.test(String(e)) ? "El Hub no respondió (" + e + ")." : String(e || "No llegó al Hub."); }
  /* El rastro de lo que falla del lado del teléfono (sin audio ni texto; robot notas_voz_diag) */
  function nvRastro(api, o, etapa, error) {
    if (!api || !api.nota) return Promise.resolve(null);
    try { return Promise.resolve(api.nota({ traza: { etapa: etapa, error: String(error || "").slice(0, 160), bytes: o.audio ? o.audio.length : 0, intentos: o.intentos || 0, desde: o.creada || 0 }, prueba_id: o.prueba_id || "", proyecto_id: o.proyecto_id || "", cid: o.cid || "" })).then(null, function () { return null; }); } catch (e) { return Promise.resolve(null); }
  }
  /* Manda una nota guardada en el teléfono: ok → se borra de ahí; falla → queda, con la hora de su próximo intento */
  function nvMandar(api, o) {
    if (NV.yendo[o.cid]) return NV.yendo[o.cid];
    /* La marca de nota de voz viaja como nota_voz: «voz» sola la tomaba el Hub por la voz de ElevenLabs (Código.js) */
    var envio = Object.assign({}, o, { nota_voz: !!o.voz }); delete envio.voz;
    var pr = Promise.resolve(api.nota(envio)).then(function (r) { return r || { ok: false, error: "" }; }, function () { return { ok: false, error: "red" }; }).then(function (r) {
      delete NV.yendo[o.cid];
      if (r.ok) { nvBorrar(o.cid); return r; }
      var red = r.error === "timeout" || r.error === "red" || /^HTTP/.test(String(r.error));
      o.intentos = (o.intentos || 0) + 1; o.proximo = Date.now() + nvEspera(o.intentos); o.ultimo = String(r.error || "sin respuesta").slice(0, 160);
      o.rechazos = (o.rechazos || 0) + (red ? 0 : 1);
      if (red) nvRastro(api, o, "envio", r.error);
      return nvGuardar(o).then(function () { nvRendida(api, o); return { ok: false, error: nvFallo(r.error) }; });
    });
    NV.yendo[o.cid] = pr;
    return pr;
  }
  /* Ya no llega sola: el Hub se lo pasa a Claudio, una vez por nota (si el aviso tampoco llega, se repite en la próxima falla) */
  function nvRendida(api, o) {
    if (o.escalada || ((o.rechazos || 0) < NV.RINDE_HUB && (o.intentos || 0) < NV.RINDE_RED)) return;
    nvRastro(api, o, "rendida", o.ultimo).then(function (r) { if (r && r.ok) { o.escalada = true; nvGuardar(o); } });
  }
  /* La agenda: manda las que ya toca, una por una, y se despierta para la siguiente. Nunca dos tandas a la vez. */
  function nvAgenda() {
    clearTimeout(NV.timer);
    if (!NV.api || NV.tanda) return;
    nvTodas().then(function (l) {
      nvLed(l.filter(function (o) { return o && o.cid; }));
      if (NV.tanda) return;
      var ya = Date.now(), prox = Infinity, toca = [];
      l.forEach(function (o) { if (!o || !o.cid || NV.yendo[o.cid]) return; if ((o.proximo || 0) <= ya) toca.push(o); else prox = Math.min(prox, o.proximo); });
      if (toca.length) { nvTanda(toca); return; }
      if (prox < Infinity) { clearTimeout(NV.timer); NV.timer = setTimeout(nvAgenda, Math.max(1000, prox - ya)); }
    });
  }
  function nvTanda(l) {
    NV.tanda = true;
    var bien = 0, api = NV.api;
    l.reduce(function (cad, o) { return cad.then(function () { return nvMandar(api, o).then(function (r) { if (r.ok) bien++; }); }); }, Promise.resolve()).then(function () {
      NV.tanda = false;
      if (bien && NV.avisar) NV.avisar(bien === 1 ? "Tu nota de voz pendiente quedó guardada ✓" : "Tus " + bien + " notas de voz pendientes quedaron guardadas ✓", 5000);
      nvAgenda();
    });
  }
  /* El inicio la arranca al cargar (alma/inicio.html), sin abrir ninguna prueba */
  function notas(api) {
    if (!api || !api.nota) return;
    NV.api = api;
    if (!NV.oye) {
      NV.oye = true;
      w.addEventListener("online", function () { nvAgenda(); });
      d.addEventListener("visibilitychange", function () { if (!d.hidden) nvAgenda(); });
    }
    clearTimeout(NV.timer); NV.timer = setTimeout(nvAgenda, 4000);
  }

  function abrir(p, api, soloVer) {
    if (!d.getElementById("sap-css")) { var cs = el("style"); cs.id = "sap-css"; cs.textContent = CSS; d.head.appendChild(cs); }
    return new Promise(function (cerrarOk) {
      var S = { prueba: null, i: 0, resp: [], ocupado: false, vivo: true, turno: 0, banco: "", montado: "", pagina: null, oyendo: false,
        plegado: (w.innerHeight || 800) < 700, ops: [], lee: [], anot: { notas: [], eleccion: {} }, ver: {}, herr: "", modo: "", fin: false,
        bTabs: [], bTab: -1, bOps: [], bProbar: -1, bAyuda: [], par: {}, parTab: {}, pil: {}, aparato: "", zoom: 1, full: false, pide: null, rec: null, para: false, borrador: "", otraTx: {},
        bTodas: [], min: false, gVe: "", dice: -1, callado: callada(), previa: {}, esperaOk: {} };
      var A = armazon(p.titulo || "Prueba");
      var root = A.root;
      /* Abajo, minimizado al abrir (Juan, 17-dic-2026: «la sección de ajustes en la parte de abajo siempre tiene que estar
         minimizada. Se expande cuando el usuario hace clic en ella… no se muestran las instrucciones hasta que el usuario
         hace clic»). Las opciones para elegir (A.dec, pegadas debajo del prototipo) se ven igual. Al abrirlo, Alma narra. */
      S.min = true; root.classList.add("grande"); A.lado.setAttribute("aria-expanded", "false");
      d.body.appendChild(root); void root.offsetWidth; root.classList.add("on");
      setTimeout(function () { if (S.vivo && !S.tapa && !S.enApp) { S.tapa = true; tapar(true, root); } }, 450);   // ya cubre la pantalla: lo de debajo deja de pintarse
      if (api && api.nota) { NV.api = api; NV.avisar = function (t, ms) { if (S.vivo) aviso(t, ms); }; setTimeout(nvAgenda, 1500); }   // las notas de voz que no habían llegado (NV)
      /* despues: la promesa que hay que esperar antes de avisar que se cerró (salir a medias guarda en el Hub). La pantalla se
         va en el acto: no espera al Hub (Juan, 7-dic-2026: «el botón de regresar no funciona… especialmente cuando Alma
         empieza a hablar»: esperaba la respuesta del Hub, de 2 a 5 s, sin mostrar nada, y la voz seguía). */
      var cerrar = function (despues) {
        if (!S.vivo) return; S.vivo = false; S.turno++; if (S.colaNo) { S.colaNo(); S.colaNo = null; } if (S.muUrl) { try { URL.revokeObjectURL(S.muUrl); } catch (e) {} S.muUrl = ""; } NV.avisar = null; if (S.rec) { try { S.rec.stop(); } catch (e) {} } micQuieto(); quitarBanco(); voz.callar();
        huecoEn(null);   // la roca vuelve a su lugar mientras la prueba se desvanece
        d.removeEventListener("keydown", teclas); if (A.ro) A.ro.disconnect(); w.removeEventListener("resize", ajustarMarco); w.removeEventListener("resize", avisoLugar);
        if (S.tapa) { S.tapa = false; tapar(false, root); }   // lo de debajo vuelve a verse mientras la prueba se desvanece
        root.classList.remove("on"); setTimeout(function () { root.remove(); }, 420);
        if (despues && despues.then) { var listo = false, ok = function () { if (!listo) { listo = true; cerrarOk(); } }; despues.then(ok, ok); setTimeout(ok, 6000); }
        else cerrarOk();
      };
      CIERRES.push(function () { cerrar(); });
      /* Mientras se arrastra la barra de arriba, lo de debajo se vuelve a ver (deslizarCierra, op.asoma) */
      function asoma(on) {
        if (on && S.tapa) { S.tapa = false; tapar(false, root); }
        else if (!on && !S.tapa && S.vivo && !S.enApp) { S.tapa = true; tapar(true, root); }
      }
      function salir() {
        var aMedias = !soloVer && S.prueba && !S.fin && S.resp.filter(Boolean).length < S.prueba.pasos.length, guarda = null;
        if (aMedias) { try { guarda = Promise.resolve(api.terminar({ prueba_id: S.prueba.id, salir: true })); } catch (e) {} }
        cerrar(guarda);
      }
      function teclas(e) { if (e.key === "Escape") { if (S.full) completa(false); else if (A.menu.classList.contains("on")) A.menu.classList.remove("on"); } }
      d.addEventListener("keydown", teclas);
      pintarPanel();
      if (soloVer) {   // ver sin probar (Plataforma de pruebas): nada se empieza ni se graba
        Promise.resolve(api.detalle(String(p.id || ""))).then(function (r) {
          if (!S.vivo) return;
          if (!r || !r.ok || !r.prueba) { aviso((r && r.error) || "No pude abrir la prueba. Intenta otra vez."); return; }
          S.prueba = r.prueba; S.lee = r.prueba.pasos || []; S.prueba.pasos = []; S.resp = [];
          S.ops = r.prueba.opciones || []; S.anot = r.prueba.anotaciones || { notas: [], eleccion: {} }; S.anot.eleccion = S.anot.eleccion || {}; S.anot.notas = S.anot.notas || []; enCola();
          S.banco = r.prueba.banco && api.visual ? String(r.prueba.banco) : "";
          A.h.textContent = r.prueba.titulo || r.prueba.nombre || p.titulo || "Prueba"; encajarTitulo(); yaRevisada();
          if (esEnApp(r.prueba, S.lee)) { enApp(); return; }
          montar(S.banco); herramientas(); bienvenida("");
        }, function () { aviso("No pude abrir la prueba. Intenta otra vez."); });
      } else Promise.resolve(api.empezar(p.proyecto_id || String(p.id || "").replace(/^pr:/, ""))).then(function (r) {
        if (!S.vivo) return;
        if (!r || !r.ok) { aviso((r && r.error) || "No pude abrir la prueba. Intenta otra vez."); return; }
        S.prueba = r.prueba; S.i = r.prueba.paso || 0; S.resp = r.prueba.pasos.map(function (x) { return x.respuesta || ""; });
        S.ops = r.prueba.opciones || []; S.anot = r.prueba.anotaciones || { notas: [], eleccion: {} }; S.anot.eleccion = S.anot.eleccion || {}; S.anot.notas = S.anot.notas || []; enCola();   // Pruebas v2 (#1220)
        S.banco = r.prueba.banco && api.visual ? String(r.prueba.banco) : "";   // la prueba se hace ahí mismo, en su banco (#1213)
        A.h.textContent = r.prueba.titulo || r.prueba.nombre || p.titulo || "Prueba"; encajarTitulo(); yaRevisada();
        if (esEnApp(r.prueba, S.prueba.pasos)) { enApp(); return; }
        var x = S.prueba.pasos[S.i] || {}, quiero = x.visual || S.banco;   // un paso con su propio «visual» lo pone en el escenario
        montar(quiero); herramientas(); bienvenida(r.decir);
      }, function () { aviso("No pude abrir la prueba. Intenta otra vez."); });

      /* Al abrir, Alma da la bienvenida (narración Media): espera a que el banco cargue (para saber si tiene día y noche, como
         mucho NARRA.bienvenida_ms) y dice intro · orientación; luego, con «Instrucciones» abierta, narra los pasos uno por uno
         (Juan, 16-dic-2026) y al final se despide. En una prueba guiada no se despide: pregunta si funcionó y escucha.
         Callada (el botón de la voz), no dice nada. */
      function bienvenida(paso) {
        S.decirPaso = paso || ""; var dicha = false;
        var decir = function () {
          if (dicha || !S.vivo || S.fin) return; dicha = true; S.alCargar = null;
          if (S.callado) return;
          var guia = !soloVer && !!(S.prueba && S.prueba.pasos.length), t = bienvenidaTx(S.prueba, S.ops, S.anot.eleccion, S.noche, true);
          var mio = ++S.turno; S.dicho = t;
          narrar(t, { empieza: function () { if (mio === S.turno) root.classList.add("habla"); } }).then(function () {
            root.classList.remove("habla");
            if (S.vivo && mio === S.turno && S.herr === "instr" && !S.min) return narrarInstr(0, mio);   // minimizado: los pasos esperan a que Juan lo abra
          }).then(function () {
            if (!S.vivo || mio !== S.turno || S.callado || S.fin) return;
            if (guia) hablar("Cuando lo pruebes, dime si funcionó."); else hablarSolo(despedida());
          });
        };
        if (S.montado && !S.cargado) { S.alCargar = decir; setTimeout(decir, NARRA.bienvenida_ms); } else decir();
      }
      /* YA LA REVISASTE (Juan, 12-dic-2026: «nunca mandarme una prueba que ya revisé»): si ya elegiste o anotaste algo en esta
         prueba, arriba lo dice con la fecha y lo que elegiste, en vez de pedirte todo otra vez. Puede volver a elegir o anotar.
         Los enlaces que Claude manda salen solo del robot pruebas_para_juan (apps-script/pruebahistorial.js), que ya las quita. */
      function yaRevisada() {
        var E = (S.anot && S.anot.eleccion) || {}, ks = Object.keys(E).filter(function (k) { return E[k] && E[k].k; }), notas = (S.anot && S.anot.notas) || [], ts = 0, tit = {};
        if (!ks.length && !notas.length) return;
        ks.forEach(function (k) { ts = Math.max(ts, +E[k].ts || 0); }); notas.forEach(function (n) { ts = Math.max(ts, +n.ts || 0); });
        (S.ops || []).forEach(function (g) { tit[g.grupo] = g.titulo; });
        var partes = [];
        if (ks.length) partes.push("esto elegiste: " + ks.map(function (k) { return (ks.length > 1 && tit[k] ? tit[k] + " " : "") + (E[k].k === OTRA ? "tu versión" : E[k].k); }).join(" · "));
        if (notas.length) partes.push(notas.length === 1 ? "dejaste una nota" : "dejaste " + notas.length + " notas");
        var t = "Ya la revisaste" + (ts ? " el " + fechaYa(ts) : "") + " — " + partes.join(" y ") + ".";
        if (!A.ya) { A.ya = el("div", "sap-ya"); A.ya.setAttribute("role", "status"); A.root.insertBefore(A.ya, A.aviso); }
        A.ya.textContent = t;
      }
      function fechaYa(ts) {
        var f = new Date(ts), M = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
        var h = w.SAHora && w.SAHora.texto ? w.SAHora.texto(f) : "";   // «10:45 p. m.» (12 horas, js/sa-hora.js)
        return f.getDate() + " " + M[f.getMonth()] + (h ? ", " + h : "");
      }
      /* ══ EL ARMAZÓN: el único dibujo de una prueba (arriba, título, escenario, tira y panel). Nada más dibuja una prueba. ══ */
      function armazon(titulo) {
        var A = {}, root = el("div", "sap mat" + (soloVer ? " ver" : "")); root.style.setProperty("--grano", GRANO); root.style.setProperty("--grano-n", GRANO_N); root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Prueba: " + titulo);
        A.root = root;
        var top = el("div", "sap-top");
        var at = el("button", "sap-atras"); at.type = "button"; at.setAttribute("aria-label", "Salir de la prueba"); at.innerHTML = svg(ICO.atras, 22); at.onclick = function () { salir(); }; top.appendChild(at); A.atras = at;
        top.appendChild(el("span", "sap-asa")); deslizarCierra(top, root, function () { salir(); }, { asoma: asoma });   // C: desde la barra de arriba, la prueba sigue al dedo (deslizarCierra)
        /* LA ROCA DE VERDAD (Juan, 7-dic-2026: «Alma está como estática en esta pantalla… deberíamos de poder moverla del
           lugar, poder interactuar con ella como lo hacemos en cualquier otra pantalla»). Aquí no se dibuja otra piedra: este
           es su HUECO (data-sa-hueco) y la roca del inicio (js/sa-nav.js, huecoDe) viene a ponerse encima, viva: respira, se
           mueve con lo que dice Alma (vozRoca), se arrastra y se mantiene presionada como en el inicio, y un toque llega aquí
           como el evento «sa-roca» (rocaToque). Lo de debajo sigue sin pintarse (tapar), salvo ella. Solo si no hay roca de
           verdad montada (una página sin sa-nav) se dibuja la piedra quieta, para que nunca falte. */
        var tit = el("div", "sap-tit sa-titulo-pildora"), tx = el("div", "sap-tx sa-titulo-pildora-tx");   // la cápsula: la roca y, a su lado, el nombre de la prueba y cómo va
        var rc = el("div", "sap-roca"); rc.setAttribute("data-sa-hueco", "encajada"); rc.setAttribute("aria-hidden", "true"); tit.appendChild(rc); A.roca = rc;
        A.h = el("b", "sap-h", titulo); A.sub = el("small", "sap-sub", ""); tx.appendChild(A.h); tx.appendChild(A.sub); tit.appendChild(tx); top.appendChild(tit);
        if (!(w.SANav && w.SANav.tapada) && w.SANav && w.SANav.roca) { try { w.SANav.roca(rc, { tam: "encajada" }); } catch (e) {} }
        root.addEventListener("sa-roca", function (e) { if (e && e.detail && e.detail.que === "toque") rocaToque(); });
        var acc = el("div", "sap-acc");
        /* Arriba, solo «Más»: el micrófono y el texto ya no van aquí (Juan, 10-dic-2026: «va a aparecer como una opción»). Se
           graba desde la barra píldora: en «Otra» de cada pregunta (Tu versión) y en «Anotar un ajuste» (pildora). */
        A.mas = boton(acc, "sap-mas", ICO.mas, "Más", function () { A.menu.classList.toggle("on"); });
        top.appendChild(acc);
        var menu = el("div", "sap-menu"); menu.setAttribute("role", "menu"); A.menu = menu;
        /* «Más»: lo que no es elegir ni mirar (Comentar, Qué es, Compartir…) se guarda aquí; arriba solo queda lo de siempre */
        [["sap-com", ICO.comentar, "Anotar un ajuste", function () { modo(S.modo === "comenta" ? "" : "comenta"); }], ["sap-que", ICO.elegir, "Qué es y cómo probar", function () { modo(S.modo === "info" ? "" : "info"); }, 1],
          ["sap-desc", ICO.descartar, "Descartar la prueba", function () { modo(S.modo === "descarta" ? "" : "descarta"); }],
          ["sap-comp", ICO.compartir, "Compartir el enlace", function () { compartir(); }], ["", ICO.grande, "Pantalla completa", function () { completa(true); }, 1],
          ["", ICO.cargar, "Volver a cargar el prototipo", function () { var m = S.montado; quitarBanco(); montar(m); }, 1], ["", ICO.salir, "Salir de la prueba", function () { salir(); }]].forEach(function (o) {
          var b = el("button", o[0]); b.type = "button"; b.setAttribute("role", "menuitem"); if (o[4]) b.setAttribute("data-proto", ""); b.innerHTML = svg(o[1], 19); b.appendChild(d.createTextNode(o[2])); b.onclick = function () { menu.classList.remove("on"); o[3](); }; menu.appendChild(b);
          if (o[0] === "sap-com") A.com = b; else if (o[0] === "sap-que") A.que = b;
        });
        top.appendChild(menu); root.appendChild(top);
        A.aviso = el("div", "sap-aviso"); A.aviso.setAttribute("role", "status"); A.aviso.setAttribute("aria-live", "polite"); root.appendChild(A.aviso);
        var cu = el("div", "sap-cuerpo"); A.cuerpo = cu;
        /* El escenario: el marco del aparato y, dentro, el archivo. «Pantalla completa» en la esquina (fuera del aparato si cabe). */
        var esc = el("div", "sap-esc"); A.esc = esc;
        A.marco = el("div", "sap-marco"); A.pant = el("div", "sap-pant"); A.marco.appendChild(A.pant); esc.appendChild(A.marco);
        var gr = el("button", "sap-grande"); gr.type = "button"; gr.setAttribute("aria-label", "Pantalla completa"); gr.title = "Pantalla completa"; gr.innerHTML = svg(ICO.grande, 18); gr.onclick = function () { completa(true); }; esc.appendChild(gr);
        var fb = el("div", "sap-fbar"), li = el("button", "", "Listo"); li.type = "button"; li.setAttribute("aria-label", "Salir de pantalla completa"); li.onclick = function () { completa(false); }; fb.appendChild(li); deslizarCierra(fb, root, function () { completa(false); }, { vuelve: true, asoma: asoma });
        A.rocaFull = el("div", "sap-roca"); A.rocaFull.setAttribute("aria-hidden", "true"); fb.appendChild(A.rocaFull);   // en pantalla completa la roca va aquí, junto a Listo (completa)
        fb.appendChild(el("small", "", "Dos dedos para acercar"));
        var me = el("button", "", "−"); me.type = "button"; me.setAttribute("aria-label", "Alejar"); me.onclick = function () { zoom(S.zoom - 0.5); }; fb.appendChild(me);
        A.z = el("span", "z", "1×"); fb.appendChild(A.z);
        var ma = el("button", "", "+"); ma.type = "button"; ma.setAttribute("aria-label", "Acercar"); ma.onclick = function () { zoom(S.zoom + 0.5); }; fb.appendChild(ma);
        boton(fb, "sap-mic", ICO.mic, "Grabar una nota de voz", function () { grabar(); });   // el micrófono también en pantalla completa
        esc.appendChild(fb); cu.appendChild(esc);
        /* Los botones de decisión, pegados JUSTO debajo del prototipo (Juan, 16-dic-2026): las tarjetas y el botón naranja */
        A.dec = el("div", "sap-dec"); A.dec.hidden = true; cu.appendChild(A.dec);
        A.appv = el("div", "sap-appv"); cu.appendChild(A.appv);
        A.rocaApp = el("div", "sap-roca-app"); A.rocaApp.setAttribute("aria-hidden", "true");   // en la prueba en la app, la roca viva va aquí, grande (pintarApp)   // la prueba en la app: instrucciones en vez del escenario (pintarApp)
        var lado = el("div", "sap-lado"); A.tira = el("div", "sap-tira"); A.tira.setAttribute("role", "tablist"); A.tira.setAttribute("aria-label", "Herramientas de la prueba");
        A.panel = el("div", "sap-panel"); lado.appendChild(A.tira); lado.appendChild(A.panel); cu.appendChild(lado); A.lado = lado;
        lado.addEventListener("click", function () { if (S.min) plegar(false); });   // tocar los Ajustes minimizados los vuelve a abrir
        root.appendChild(cu);
        if (w.ResizeObserver) { A.ro = new w.ResizeObserver(function () { ajustarMarco(); }); A.ro.observe(esc); }
        w.addEventListener("resize", ajustarMarco); w.addEventListener("resize", avisoLugar);
        return A;
      }
      function boton(caja, cls, ico, et, fn) { var b = el("button", cls + (cls === "sap-mic" ? recCls("mediano") : "")); b.type = "button"; b.setAttribute("aria-label", et); b.title = et; b.innerHTML = cls === "sap-mic" ? micIco(21) : svg(ico, 21); b.onclick = fn; if (cls === "sap-mic" && NV.hay && !S.rec && w.SARecord) w.SARecord.estado(b, "pendiente"); caja.appendChild(b); return b; }
      /* Una sola función dice qué está pasando: te oye, está en eso, quedó o es una nota. Lo que termina en «…» sigue pasando. */
      function avisoQue(t) { return /^Te escucho/.test(t) ? "oye" : /…$|^Quédate/.test(t) ? "va" : /✓|^Elegiste|^Listo|^Volvieron|copiado/.test(t) ? "ok" : "nota"; }
      function aviso(t, ms) {
        var a = A.aviso, q = avisoQue(t = t || ""); clearTimeout(aviso.t); a.textContent = "";
        if (!t) return;
        if (a.dataset.que !== q) { a.dataset.que = q; a.style.animation = "none"; void a.offsetWidth; a.style.animation = ""; }   // entra otra vez solo si cambió lo que pasa
        var i = el("i"); i.setAttribute("aria-hidden", "true"); if (q === "ok") i.innerHTML = svg(ICO.elegir, 20); else if (q === "nota") i.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 6v7M12 17.6v.1"/></svg>';
        a.appendChild(i); a.appendChild(el("span", "", t)); avisoLugar(); setTimeout(avisoLugar, 60); setTimeout(avisoLugar, 620);   // las opciones se vuelven a dibujar y los Ajustes se pliegan (.55s)
        if (ms) aviso.t = setTimeout(function () { a.textContent = ""; }, ms);
      }
      /* Junto a lo que se tocó: sobre el campo de la barra píldora, pegado al micrófono (si hay algo escrito, encima de la barra
         para no taparlo); sin barra, encima de las decisiones; en pantalla completa, bajo sus botones. Nunca arriba, lejos del dedo. */
      function avisoLugar() {
        var a = A.aviso, R = root.getBoundingClientRect(); if (!a || !a.firstChild || !R.width) return;
        var ve = function (x) { var r = x && x.getBoundingClientRect(); return r && r.width && r.height && r.top < R.bottom && r.bottom > R.top ? r : null; };
        var pon = function (iz, de, ab, ar) { a.style.left = iz === null ? "auto" : iz + "px"; a.style.right = de + "px"; a.style.bottom = ab === null ? "auto" : ab + "px"; a.style.top = ar ? ar + "px" : "auto"; a.style.maxWidth = (R.width - 24) + "px"; };
        var f = root.classList.contains("full") && ve(root.querySelector(".sap-fbar")); if (f) { pon(null, 12, null, f.bottom - R.top + 8); return; }
        var b = root.querySelector(".sap-chat"), c = ve(b);
        if (c) {
          var ta = b.querySelector("textarea"), t = ta.getBoundingClientRect(), m = b.querySelector(".sap-mic").getBoundingClientRect();
          if (!ta.value) pon(t.left - R.left, R.right - m.left + 6, R.bottom - m.bottom + Math.max(0, (m.height - 42) / 2));
          else pon(null, R.right - c.right, R.bottom - c.top + 6);
          return;
        }
        var g = ve(A.dec) || ve(A.lado); pon(null, 14, g ? R.bottom - g.top + 6 : 24);
      }

      /* ── El escenario: montar el archivo, el marco de su aparato y la pantalla completa ── */
      function montar(id) {
        if (id && id === S.montado) return;
        quitarBanco(); S.montado = id || "";
        S.bTabs = []; S.bTab = -1; S.bOps = []; S.bProbar = -1; S.bAyuda = []; S.par = {}; S.parTab = {};
        if (!id) { pintarSola(); return; }
        S.aparato = "banco"; ajustarMarco();
        S.pagina = montarPagina(A.pant, id, "Abriendo el prototipo…");
      }
      /* Una prueba sin archivo (de las de antes: se hace en la app misma): el teléfono con lo que haces. Sin otra piedra
         dibujada: Alma es una sola roca y ya está arriba, viva, en su hueco. */
      function pintarSola() {
        S.aparato = "telefono"; A.pant.innerHTML = "";
        var so = el("div", "sap-sola");
        var x = S.prueba && S.prueba.pasos && S.prueba.pasos[S.i];
        so.appendChild(el("small", "", x ? "Esta prueba se hace en la app" : "Sin prototipo"));
        so.appendChild(el("p", "", x ? x.haces : "Esta prueba no trae pantalla para ver."));
        A.pant.appendChild(so); S.solaTx = so.lastChild; ajustarMarco();
      }
      /* ══ LA PRUEBA EN LA APP (diseño A de Juan, 7-dic-2026): lo ya hecho en la app no carga ningún prototipo. La pantalla
         explica los pasos; «Ir a probarlo» cierra la prueba (queda a medias) y, al volver, Juan dice cómo le fue: Funcionó
         marca todos; No o Algo raro pregunta en qué paso y qué pasó. Se reconoce por guion.en_app o, en las de antes, por no
         traer banco ni pasos con su visual. ══ */
      function esEnApp(pr, pasos) { return !!(pr && pr.en_app) || (!(pr && pr.banco) && !(pasos || []).some(function (x) { return x && x.visual; })); }
      function fuiClave() { return "sap-fui:" + String((S.prueba && S.prueba.proyecto_id) || p.proyecto_id || p.id || ""); }
      function fui(v) { try { if (v === undefined) return w.localStorage.getItem(fuiClave()) === "1"; if (v) w.localStorage.setItem(fuiClave(), "1"); else w.localStorage.removeItem(fuiClave()); } catch (e) {} return false; }
      function quedan() { var L = []; (S.prueba.pasos || []).forEach(function (x, i) { if (!S.resp[i]) L.push(i); }); return L; }
      function enApp() {
        S.enApp = true; root.classList.add("app"); A.tira.style.display = "none"; pintarPanel();   // en la app también va la piel D (Pruebas v2): plástico blanco opaco, sin velo
        if (!S.oyeTinta) { S.oyeTinta = true; d.addEventListener("sa-vidrio", function () { if (S.vivo && S.enApp) tintaApp(); }); }
        if (S.tapa) { S.tapa = false; tapar(false, root); }   // detrás se ve el inicio, velado (como «Lo que pienso»)
        var n = (S.prueba.pasos.length || S.lee.length), hechos = S.resp.filter(Boolean).length;
        S.afase = soloVer ? "ver" : hechos || fui() ? "volvi" : "leer";
        pintarApp(); huecoEn(A.rocaApp);   // la roca viva, grande, arriba del título (sin otra piedra dibujada)
        if (S.afase === "leer") hablarSolo((S.prueba.intro ? S.prueba.intro + " " : "") + "Esta prueba se hace en la app. Son " + n + " pasos: léelos, toca Ir a probarlo y, cuando vuelvas, me dices cómo te fue.");
        else if (S.afase === "volvi") hablarSolo(hechos ? "¿Y lo que sigue? Dime cómo te fue." : "¿Cómo te fue? Toca funcionó, no o algo raro.");
      }
      /* La Muestra (Juan, 7-dic-2026: «Puede ser un video corto o una foto según sea el caso o bien no colocar nada si no es
         necesario»): guion.muestra { tipo: foto | video, id | url }. El id es privado en Drive y llega por api.visual (base64 →
         un blob local); la url se pone tal cual. El video va silenciado, en línea, sin autoplay y con controles (que no se
         caiga en el iPhone). Sin muestra, o si no se pudo traer, no se pinta nada. Se arma UNA vez: repintar no la recarga. */
      function muestraEl(m) {
        if (!m || (m.tipo !== "foto" && m.tipo !== "video") || !(m.id || m.url)) return null;
        var fig = el("figure", "sap-muestra"), md;
        fig.setAttribute("data-tipo", m.tipo);
        if (m.tipo === "video") { md = d.createElement("video"); md.muted = true; md.defaultMuted = true; md.setAttribute("muted", ""); md.setAttribute("playsinline", ""); md.setAttribute("webkit-playsinline", ""); md.controls = true; md.preload = "metadata"; md.setAttribute("aria-label", "Video de cómo se ve en la app"); }
        else { md = d.createElement("img"); md.alt = "Así se ve en la app"; md.decoding = "async"; }
        var fallo = function () { fig.remove(); if (S.muEl === fig) S.muEl = null; };   // sin hueco
        md.onerror = fallo;
        fig.appendChild(md);
        var poner = function (src) { md.src = m.tipo === "video" ? src + "#t=0.1" : src; };   // #t=0.1: el iPhone pinta el primer cuadro sin reproducir
        if (m.url) poner(m.url);
        else if (api.visual) Promise.resolve(api.visual(String(m.id))).then(function (r) {
          var x = r && r.ok && r.muestra; if (!S.vivo || !x || !x.datos) { fallo(); return; }
          try { var b = atob(x.datos), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); S.muUrl = URL.createObjectURL(new Blob([u], { type: x.mime || "" })); poner(S.muUrl); } catch (e) { fallo(); }
        }, fallo);
        else return null;
        return fig;
      }
      function pintarApp() {
        var v = A.appv; v.innerHTML = "";
        var pasos = S.prueba.pasos.length ? S.prueba.pasos : S.lee, n = pasos.length, min = S.prueba.minutos || n * 2;
        if (S.muEl === undefined) S.muEl = muestraEl(S.prueba.muestra);
        v.appendChild(A.rocaApp);
        v.appendChild(el("span", "etq", soloVer ? "Ya está en la app" : "Prueba en la app"));
        v.appendChild(el("h2", "sa-titulo-pantalla", S.prueba.nombre || A.h.textContent || "Prueba"));
        v.appendChild(el("span", "meta", n + (n === 1 ? " paso" : " pasos") + " · unos " + min + " min" + (S.prueba.necesita ? " · " + S.prueba.necesita : "")));
        v.appendChild(el("p", "res", soloVer ? "Así se prueba." : S.afase === "leer" ? "Léelo, ve a la app a probarlo y vuelve a contarme." : "Dime cómo te fue."));
        if (S.muEl) v.appendChild(S.muEl);   // arriba de los pasos
        var ol = el("ol");
        S.pasoI = [];
        pasos.forEach(function (x, i) {
          var r = S.resp[i], li = el("li", r === "funciono" ? "ok" : r || ""), t = el("div");
          var ci = el("i", "", r === "funciono" ? "✓" : r === "no" ? "✕" : r === "raro" ? "!" : String(i + 1)); S.pasoI[i] = ci;
          if (r === "funciono") casillaPaso(ci, "hecho", true);   // ya estaba hecho: sin volver a dibujarlo
          li.appendChild(ci);
          t.appendChild(el("b", "", x.haces)); t.appendChild(el("small", "", deberiaTxt(x.deberia))); li.appendChild(t); ol.appendChild(li);
        });
        v.appendChild(ol);
        S.apie = el("div", "sap-apie"); v.appendChild(S.apie); pintarPie();
        tintaApp();
      }
      /* La tinta y el velo de la prueba en la app (Tema insignia): SATinta (js/sa-nav.js) mide la luz REAL de lo que queda
         detrás de los pasos (el inicio velado o la página, con el halo de la roca) y pone la pareja que se lee; vuelve a medir
         cuando cambia la fase del día (sa-vidrio). */
      function tintaApp() { try { if (w.SATinta && S.enApp && A.appv) SATinta.aplicar(root, { zona: A.appv, fuera: root }); } catch (e) {} }
      function pintarPie() {
        var pie = S.apie; if (!pie || S.fin) return; pie.innerHTML = "";
        var f = S.afase, boton2 = function (cls, tx, fn) { var b = el("button", cls, tx); b.type = "button"; b.onclick = fn; return b; };
        if (f === "ver") { pie.appendChild(el("p", "", "Así se prueba")); return; }
        if (f === "leer") {
          var dos = el("div", "dos"); pie.appendChild(dos);
          dos.appendChild(boton2("go", "Ir a probarlo", function () { fui(true); voz.callar(); salir(); }));
          dos.appendChild(boton2("ya", "Ya lo probé", function () { S.afase = "volvi"; pintarApp(); hablarSolo("¿Cómo te fue?"); }));
          return;
        }
        if (f === "volvi") {
          pie.appendChild(el("p", "", S.resp.filter(Boolean).length ? "¿Y lo que sigue?" : "¿Cómo te fue?"));
          var rs = el("div", "sap-resp");
          [["si", "funciono", '<path d="M5 12.5l4.5 4.5L19 7.5"/>', "Funcionó"], ["no", "no", '<path d="M6 6l12 12M18 6L6 18"/>', "No"], ["raro", "raro", '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>', "Algo raro"]].forEach(function (b) {
            var bt = el("button", b[0]); bt.type = "button"; bt.innerHTML = svg(b[2], 18); bt.appendChild(d.createTextNode(b[3]));
            bt.onclick = function () { voz.callar(); S.turno++; if (b[1] === "funciono") todosBien(); else { S.amal = b[1]; var q = quedan(); if (q.length === 1) elegirPaso(q[0]); else { S.afase = "cual"; pintarPie(); hablarSolo("¿En qué paso?"); } } };
            rs.appendChild(bt);
          });
          pie.appendChild(rs); S.botones = rs;
        } else if (f === "cual") {
          pie.appendChild(el("p", "", "¿En qué paso?"));
          var c = el("div", "cual");
          quedan().forEach(function (i) { c.appendChild(boton2("", (i + 1) + ". " + S.prueba.pasos[i].haces, function () { elegirPaso(i); })); });
          pie.appendChild(c); pie.appendChild(boton2("ya", "Volver", function () { S.afase = "volvi"; pintarPie(); }));
        } else if (f === "nota") {
          pie.appendChild(el("p", "", "¿Qué pasó en el paso " + (S.ak + 1) + "?"));
          var ta = el("textarea"); ta.setAttribute("aria-label", "Qué pasó"); ta.placeholder = "Dímelo en una frase"; pie.appendChild(ta);
          var bt = el("div", "bt");
          bt.appendChild(boton2("sec", "Sin nota", function () { guardarMal(""); }));
          bt.appendChild(boton2("", "Guardar", function () { guardarMal(ta.value.trim()); }));
          pie.appendChild(bt); S.botones = bt;
          hablarSolo("¿Qué pasó? Dímelo en una frase.");
        }
        S.err = el("div", "sap-err"); pie.appendChild(S.err);
      }
      /* El círculo de un paso mientras se guarda (ds/movimiento.md, regla 14): "carga" lo vuelve un anillo que da vueltas,
         "hecho" lo cierra y dibuja la palomita (solo cuando el Hub dijo que sí) y "" lo devuelve a su número (no se guardó).
         Sin SAMov en la página (prueba.html, consejo.html), no hace nada: el paso se pinta al final, como antes. */
      function casillaMov() { return w.SAMov && w.SAMov.casilla ? w.SAMov : null; }
      /* el círculo dice su estado también a quien escucha la pantalla (antes lo decía el «✓» escrito) */
      function casillaPaso(ci, estado, ya) {
        var M = casillaMov(); if (!M) return false;
        M.casilla(ci, estado, { ya: !!ya }); ci.removeAttribute("aria-hidden"); ci.setAttribute("role", "img"); ci.setAttribute("aria-label", estado === "hecho" ? "Funcionó" : "Guardando");
        return true;
      }
      function pasoCirculo(k, estado) {
        var ci = S.pasoI && S.pasoI[k]; if (!casillaMov() || !ci || !ci.isConnected) return;
        if (estado) { casillaPaso(ci, estado); if (estado === "hecho") ci.parentNode.className = "ok"; return; }
        ci.className = ""; ["data-estado", "role", "aria-label"].forEach(function (a) { ci.removeAttribute(a); }); ci.textContent = String(k + 1);
      }
      /* Los pasos se guardan uno por uno (api.paso), en orden; el último cierra la prueba (terminar). */
      function guardarPasos(L, resp, nota) {
        if (S.ocupado) return Promise.resolve(null);
        S.ocupado = true; botones(false); if (S.err) S.err.textContent = "";
        var ult = null, i = 0;
        var uno = function () {
          if (i >= L.length) return Promise.resolve(ult);
          var k = L[i++], es = typeof resp === "function" ? resp(k) : resp;
          if (es === "funciono") pasoCirculo(k, "carga");
          return Promise.resolve(api.paso({ prueba_id: S.prueba.id, i: k, respuesta: es, nota: es === "funciono" ? "" : nota || "", sin_nota: es !== "funciono" && !nota })).then(function (r) {
            if (!r || !r.ok) throw new Error((r && r.error) || "No se guardó. Intenta otra vez.");
            S.resp[k] = r.respuesta; ult = r; if (r.respuesta === "funciono") pasoCirculo(k, "hecho"); return uno();
          }).then(null, function (e) { if (S.resp[k] !== "funciono") pasoCirculo(k, ""); throw e; });   // no se guardó: vuelve su número (los ya guardados conservan su palomita)
        };
        return uno().then(function (r) { S.ocupado = false; botones(true); return r; }, function (e) { S.ocupado = false; botones(true); if (S.err) S.err.textContent = String(e && e.message || "No se guardó. Intenta otra vez."); return null; });
      }
      function alFinal(r) { if (!S.vivo || !r) return; if (!quedan().length) { fui(false); pintarApp(); terminar(); } else { S.afase = "volvi"; pintarApp(); hablarSolo("¿Y lo que sigue? Dime cómo te fue."); } }
      function todosBien() { guardarPasos(quedan(), "funciono").then(alFinal); }
      /* No o Algo raro: lo de antes de ese paso funcionó; ese paso pide su nota */
      function elegirPaso(k) {
        var antes = quedan().filter(function (i) { return i < k; });
        var sigue = function () { S.ak = k; S.afase = "nota"; pintarApp(); };
        if (!antes.length) { sigue(); return; }
        guardarPasos(antes, "funciono").then(function (r) { if (r && S.vivo) sigue(); });
      }
      function guardarMal(nota) { guardarPasos([S.ak], S.amal, nota).then(alFinal); }
      /* El título cabe en su cápsula, en una línea (Juan, 17-dic-2026: «no podemos poner títulos que no quepan»). El robot ya
         no deja guardar uno de más de TITULO_MAX_PALABRAS_ (4) palabras (apps-script/pruebaguiada.js tituloValidar_); si aun así no cabe (un
         nombre viejo, una palabra muy larga), la letra baja hasta 12 px antes de cortar con «…». */
      function encajarTitulo() {
        var h = A.h; if (!h) return; h.style.fontSize = "";
        for (var px = 14; px > 12 && h.scrollWidth > h.clientWidth + 1; px -= 0.5) h.style.fontSize = (px - 0.5) + "px";
      }
      function ajustarMarco() {
        if (!S.vivo) return;
        encajarTitulo();
        var a = APARATOS[S.aparato], m = A.marco, pt = A.pant, f = pt.querySelector("iframe");
        if (!a) { m.className = "sap-marco"; m.style.cssText = ""; pt.style.cssText = ""; if (f) f.style.cssText = ""; return; }
        var cs = w.getComputedStyle(A.esc), W = A.esc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), H = A.esc.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        var s = Math.max(0.1, Math.min((W - 2 * a.b) / a.w, (H - 2 * a.b) / a.h));
        m.className = "sap-marco dev";
        m.style.cssText = "width:" + Math.round(a.w * s + 2 * a.b) + "px;height:" + Math.round(a.h * s + 2 * a.b) + "px;border-radius:" + Math.round(a.r * s + a.b) + "px";
        pt.style.cssText = "left:" + a.b + "px;top:" + a.b + "px;width:" + Math.round(a.w * s) + "px;height:" + Math.round(a.h * s) + "px;border-radius:" + Math.round(a.r * s) + "px";
        if (f) f.style.cssText = "width:" + a.w + "px;height:" + a.h + "px;transform:scale(" + s + ")";
      }
      function completa(on) {
        S.full = !!on; root.classList.toggle("full", S.full); A.menu.classList.remove("on");
        huecoEn(huecoActual());
        if (S.pagina) S.pagina.armazon({ que: "zoom", on: S.full });
        S.zoom = 1; A.z.textContent = "1×"; setTimeout(ajustarMarco, 30);
      }
      function zoom(z) { if (!S.full || !S.pagina) return; S.pagina.armazon({ que: "zoom", z: Math.max(1, Math.min(5, z)) }); }

      /* ── Dos pestañas, nada más (Juan, 16-dic-2026): «Instrucciones» (los pasos, que Alma narra) y «Ajustes» (todas las
         pestañas del banco juntas). Las decisiones no son pestaña: van pegadas debajo del prototipo (pintarDec). ── */
      function pasosInstr() { return S.prueba ? (S.prueba.pasos && S.prueba.pasos.length ? S.prueba.pasos : S.lee || []) : []; }
      function decLetra(o) { var k = letra(o.t) || sola(o.t); return !!k && S.ops.some(function (g) { return g.opciones.some(function (x) { return x.k === k; }); }); }   // sus A · B · C ya son las tarjetas
      function ajustesOps() { return S.bTodas.filter(function (o) { return (S.bProbar < 0 || o.tab !== S.bProbar) && (o.etq || !decLetra(o)); }); }
      function lista() {
        var L = [], aj = false;
        if (pasosInstr().length) L.push({ k: "instr", t: "Instrucciones", ico: ICO.instr });
        S.bTabs.forEach(function (t, i) { if (i === S.bProbar) return; if (S.parTab[i] != null) return; aj = true; });
        if (aj || ajustesOps().some(function (o) { return !o.etq; })) L.push({ k: "ajustes", t: "Ajustes", ico: ICO.ajustes });
        return L;
      }
      function herramientas() {
        var L = lista(); A.tira.innerHTML = "";
        if (!L.some(function (x) { return x.k === S.herr; })) S.herr = L.length ? L[0].k : "";
        A.tira.style.display = L.length && !S.fin ? "" : "none"; root.classList.toggle("sinlado", !L.length && !S.fin);
        /* Debajo del nombre, arriba: cómo va (cuántas preguntas quedan, o cuántos pasos) */
        var nD = S.ops.length, nE = S.ops.filter(function (g) { return S.anot.eleccion[g.grupo] && S.anot.eleccion[g.grupo].k; }).length, nP = S.prueba && S.prueba.pasos ? S.prueba.pasos.length : 0;
        A.sub.textContent = S.enApp || !S.prueba ? "" : nD ? (nE === nD ? "Listo: elegiste " + (nD === 1 ? "la opción" : "todo") : nE ? nE + " de " + nD + " elegidas" : nD === 1 ? "Elige mirando" : nD + " preguntas · elige mirando") : nP ? nP + (nP === 1 ? " paso" : " pasos") + " para probar" : "Tócalo con el dedo";
        L.forEach(function (x) {
          var b = el("button"); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(x.k === S.herr && !S.modo)); b.dataset.k = x.k;
          b.insertAdjacentHTML("beforeend", svg(x.ico, 22)); b.appendChild(el("span", "", x.t));
          b.onclick = function (e) { e.stopPropagation(); elegirHerr(x.k); }; A.tira.appendChild(b);
        });
        pintarPanel(); pintarDec();
      }
      function elegirHerr(k) {
        var otra = k !== S.herr; S.herr = k; S.modo = ""; A.com.classList.remove("on"); A.que.classList.remove("on");
        if (S.min) plegar(false);
        var i = tabDe(k);
        if (i >= 0 && i !== S.bTab && S.pagina) { S.bOps = []; S.pagina.armazon({ que: "tab", i: i }); }
        Array.prototype.forEach.call(A.tira.children, function (b) { b.setAttribute("aria-selected", String(b.dataset.k === k)); });
        pintarPanel();
        if (k === "instr" && otra && !S.instrDicha && !S.callado) narrarInstr(0);   // la primera vez que se abre, Alma las narra
      }
      function modo(m) {
        S.modo = m; A.com.classList.toggle("on", m === "comenta"); A.que.classList.toggle("on", m === "info"); root.classList.toggle("conmodo", !!m);
        if (m && S.min) plegar(false);
        Array.prototype.forEach.call(A.tira.children, function (b) { b.setAttribute("aria-selected", String(!m && b.dataset.k === S.herr)); });
        pintarPanel();
      }
      /* Minimizar los Ajustes (tocar el prototipo) o abrirlos (tocarlos): el prototipo crece o se achica con un resorte */
      function plegar(on) {
        on = !!on && !root.classList.contains("sinlado"); if (on === S.min) return;
        S.min = on; root.classList.toggle("grande", on); A.lado.setAttribute("aria-expanded", String(!on));
        setTimeout(ajustarMarco, 560);
        if (!on && S.herr === "instr" && S.prueba && !S.modo && !S.instrDicha && !S.callado) narrarInstr(0);   // las instrucciones se dicen al abrirlas, nunca antes
      }
      /* El panel de abajo: Instrucciones, Ajustes, o Comentar, o «Qué es y cómo probar» */
      function pintarPanel() {
        if (S.fin) return;
        var pn = A.panel, arriba = pn.scrollTop; pn.innerHTML = ""; S.cajaB = null; S.nota = null; S.botones = null;
        if (S.modo === "comenta") { pn.appendChild(pintarChat()); return; }
        if (S.modo === "info") { pn.appendChild(pintarInfo()); return; }
        if (S.modo === "descarta") { pn.appendChild(pintarDescarta()); return; }
        if (!S.prueba) { pn.appendChild(el("div", "sap-err", "")); return; }
        if (S.enApp) return;   // la prueba en la app: todo está arriba (pintarApp); abajo solo Comentar
        var k = S.herr;
        if (k === "instr") pn.appendChild(pintarInstr());
        else if (k === "ajustes") { S.cajaB = el("div", "sap-ajustes"); pn.appendChild(S.cajaB); pintarBOps(); }
        else { var pt = el("div", "sap-pt"); pt.appendChild(el("b", "", (S.prueba.linea ? S.prueba.linea + " · " : "") + "Tócalo con el dedo, como en el de verdad")); pn.appendChild(pt); }
        S.err = el("div", "sap-err"); pn.appendChild(S.err);
        pn.scrollTop = arriba;
      }
      /* ── Instrucciones: «Paso 1», «Paso 2»… (lo que haces; nunca el «Debería») y Alma las narra con la voz local, paso por
         paso, resaltando el que dice. El botón de la voz calla a Alma (o la vuelve a escuchar) y se recuerda. ── */
      function callada() { try { return w.localStorage.getItem("sap-callar") === "1"; } catch (e) { return false; } }
      function botonVoz() {
        var b = el("button", "sap-voz" + (S.callado ? " callada" : "")); b.type = "button"; b.setAttribute("aria-pressed", String(S.callado));
        b.innerHTML = svg(S.callado ? ICO.callada : ICO.voz, 18); b.appendChild(el("span", "", S.callado ? "Escuchar a Alma" : "Callar a Alma"));
        b.onclick = function () {
          S.callado = !S.callado; try { if (S.callado) w.localStorage.setItem("sap-callar", "1"); else w.localStorage.removeItem("sap-callar"); } catch (e) {}
          if (S.callado) { voz.callar(); S.turno++; S.oyendo = false; root.classList.remove("habla"); marcarDice(-1); }
          var nb = botonVoz(); b.parentNode.replaceChild(nb, b);
          if (!S.callado) narrarInstr(0);
        };
        return b;
      }
      function marcarDice(k) {
        S.dice = k; Array.prototype.forEach.call(A.panel.querySelectorAll(".sap-pi"), function (li) { li.classList.toggle("dice", +li.dataset.k === k); });
        var on = A.panel.querySelector(".sap-pi.dice"); if (on) try { on.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
      }
      function pintarInstr() {
        var caja = el("div", "sap-instr"), L = pasosInstr(), guia = !soloVer && S.prueba.pasos.length;
        var h = el("div", "sap-ih"); h.appendChild(el("b", "", L.length === 1 ? "Un paso" : L.length + " pasos")); h.appendChild(botonVoz()); caja.appendChild(h);
        var ol = el("ol", "sap-pasos");
        L.forEach(function (x, k) {
          var r = guia ? S.resp[k] : "", li = el("li", "sap-pi" + (k === S.dice ? " dice" : "") + (guia && k === S.i ? " ahora" : "") + (r === "funciono" ? " ok" : r ? " mal" : "")); li.dataset.k = k;
          li.appendChild(el("span", "n", "Paso " + (k + 1))); li.appendChild(el("p", "", x.haces)); ol.appendChild(li);
        });
        caja.appendChild(ol);
        if (S.bProbar >= 0) { S.cajaB = el("div"); caja.appendChild(S.cajaB); pintarBOps(); }
        if (guia && !S.fin) { var pp = pintarPaso(); pp.classList.add("corto"); caja.appendChild(pp); }   // Funcionó · No · Algo raro del paso de ahora
        return caja;
      }
      function narrarInstr(desde, mio) {
        var L = pasosInstr(), k = desde || 0; mio = mio || ++S.turno; S.instrDicha = true;
        var uno = function () {
          if (!S.vivo || mio !== S.turno || S.callado || S.fin || k >= L.length) { if (mio === S.turno) marcarDice(-1); return Promise.resolve(); }
          marcarDice(k); var t = "Paso " + (k + 1) + ". " + String(L[k].haces || ""); S.dicho = t;
          return narrar(t, { empieza: function () { if (mio === S.turno) root.classList.add("habla"); } }).then(function () { root.classList.remove("habla"); k++; return uno(); });
        };
        return uno();
      }
      /* ── Las decisiones, pegadas debajo del prototipo: la pregunta que se ve (con varias, sus chips para cambiar) ── */
      function grupoDec() {
        var g = S.ops.filter(function (x) { return x.grupo === S.gVe; })[0];
        if (!g) { g = S.ops.filter(function (x) { return !(S.anot.eleccion[x.grupo] && S.anot.eleccion[x.grupo].k); })[0] || S.ops[0]; S.gVe = g ? g.grupo : ""; }
        return g;
      }
      function pintarDec() {
        var dc = A.dec; dc.innerHTML = "";
        if (S.fin || S.enApp || !S.prueba || !S.ops.length) { dc.hidden = true; return; }
        dc.hidden = false; var gr = grupoDec();
        if (S.ops.length > 1) {
          var qs = el("div", "sap-qs"); qs.setAttribute("role", "tablist"); qs.setAttribute("aria-label", "Preguntas");
          S.ops.forEach(function (g) {
            var b = el("button", "sap-q" + (g === gr ? " on" : "")); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(g === gr)); b.dataset.k = "d:" + g.grupo;
            b.appendChild(el("span", "", g.corto || g.titulo || "Elegir")); if (S.anot.eleccion[g.grupo] && S.anot.eleccion[g.grupo].k) b.appendChild(el("i", "", "✓"));
            b.onclick = function () { S.gVe = g.grupo; var i = S.par[g.grupo]; if (i != null && i !== S.bTab && S.pagina) S.pagina.armazon({ que: "tab", i: i }); pintarDec(); sincronizar(g.grupo); };
            qs.appendChild(b);
          });
          dc.appendChild(qs);
        }
        dc.appendChild(pintarOpciones(gr)); capsula();
      }
      /* Una pregunta del guion y la pestaña del banco que la muestra son UNA herramienta (Juan, 5-dic-2026: «no puedo tomar
         decisiones»): se juntan por la clave (data-tab = grupo) o por las palabras del título de su fila. */
      function palabras(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(function (x) { return x.length > 2 && !/^(los|las|del|con|por|para|una|uno|que|sin|mas)$/.test(x); }); }
      function parear() {
        S.par = {}; S.parTab = {};
        S.ops.forEach(function (gr) {
          var q = palabras(gr.titulo || gr.corto || ""), mejor = -1, pm = 0;
          S.bTabs.forEach(function (t, i) {
            if (i === S.bProbar || S.parTab[i] != null) return;
            var h = palabras((t.etq || "") + " " + (t.t || "")), n = q.filter(function (x) { return h.indexOf(x) >= 0; }).length, p = t.k && t.k === gr.grupo ? 2 : q.length ? n / q.length : 0;
            if (p > pm) { pm = p; mejor = i; }
          });
          if (mejor >= 0 && pm >= 0.6) { S.par[gr.grupo] = mejor; S.parTab[mejor] = gr.grupo; }
        });
        /* Sin palabras en común (Juan, 17-dic-2026: «al seleccionar una de las opciones o cambiar de opción no hace display de
           la opción seleccionada»: la pestaña se llamaba «Opciones» y la pregunta «¿Cómo quieres pasar de la Ficha…?»): se
           junta con la pestaña cuyos botones llevan las letras de la pregunta (A · …, B · …). Así tocar B siempre toca el B del
           banco aunque se vea otra pestaña (p. ej. «Probar»). */
        S.ops.forEach(function (gr) {
          if (gr.auto || S.par[gr.grupo] != null) return;
          var ks = gr.opciones.map(function (o) { return o.k; }), mejor = -1, pm = 1;
          S.bTabs.forEach(function (t, i) {
            if (S.parTab[i] != null) return;
            var n = 0, vistos = {};
            (S.bTodas || []).forEach(function (x) { var k = !x.etq && x.tab === i && (letra(x.t) || sola(x.t)); if (k && ks.indexOf(k) >= 0 && !vistos[k]) { vistos[k] = 1; n++; } });
            if (n > pm) { pm = n; mejor = i; }
          });
          if (mejor >= 0) { S.par[gr.grupo] = mejor; S.parTab[mejor] = gr.grupo; }
        });
      }
      function tabDe(k) { return /^b:(\d+)$/.test(k) ? +k.slice(2) : k === "instr" ? (S.gVe && S.par[S.gVe] != null ? S.par[S.gVe] : S.bProbar) : /^d:/.test(k) && S.par[k.slice(2)] != null ? S.par[k.slice(2)] : -1; }   // «Ajustes» no cambia la pestaña del banco
      /* Un prototipo solo (pv:, sin guion) con sus botones A · B · C a la vista también se elige (Juan, 9-dic-2026: «me
         aparecían las opciones A, B y C, pero no me dejaba seleccionar ninguna»): esos botones de una letra son la pregunta
         «¿Cuál te quedas?» (grupo «prototipo»), con su «Elegir» y su «Deshacer»; se guarda en el Hub (pvElegir_). */
      function sola(t) { var m = /^\s*([A-F])(\s*$|\s*(·|\.|:|\)|-|–|—)\s)/.exec(String(t || "")); return m ? m[1] : ""; }
      function opsDelPrototipo() {
        if (!S.prueba || !/^pv:/.test(String(S.prueba.id || "")) || S.ops.some(function (g) { return !g.auto; })) return;
        var ks = []; S.bOps.forEach(function (o) { var k = !o.etq && sola(o.t); if (k && ks.indexOf(k) < 0) ks.push(k); });
        ks.sort();
        if (ks.length < 2 || !ks.every(function (k, i) { return k === "ABCDEF".charAt(i); })) return;
        if (S.ops.length && S.ops[0].opciones.length >= ks.length) return;
        S.ops = [{ grupo: "prototipo", titulo: "¿Cuál te quedas?", corto: "Elegir", auto: true, opciones: ks.map(function (k) { return { k: k, t: "" }; }) }];
        herramientas(); sincronizar("prototipo");
      }
      function letra(t) { var m = /^\s*([A-Z0-9]{1,2})\s*(·|\.|:|\)|-|–|—)\s/.exec(String(t || "")); return m ? m[1] : ""; }
      /* El prototipo muestra la opción que se ve (o la elegida): toca su botón A · B · C dentro del banco */
      function sincronizar(g) {
        var gA = S.ops.filter(function (x) { return x.grupo === g && x.auto; })[0];
        if (gA) {   // el prototipo solo: sus botones A · B · C están fuera de las pestañas
          var kA = (S.anot.eleccion[g] && S.anot.eleccion[g].k) || S.ver[g], oA = kA && S.bOps.filter(function (x) { return !x.etq && sola(x.t) === kA; })[0];
          if (oA && !oA.on && !oA.dis && S.pagina) S.pagina.armazon({ que: "tocar", i: oA.i });
          return;
        }
        var i = S.par[g], k = (S.anot.eleccion[g] && S.anot.eleccion[g].k) || S.ver[g];
        /* Sin pestaña propia (Juan, 10-dic-2026: «al seleccionarlas no pasa nada en el prototipo… debería yo poder ver qué es
           lo que estoy eligiendo»): sus A · B · C están fuera de las filas (la barra de arriba del dock, la cabecera) y antes
           nadie las tocaba. Ahora se toca el botón del banco con esa letra, esté donde esté; con pestaña, solo si se ve. */
        if (!k || !S.pagina) return;
        if (i != null && i !== S.bTab) {   // su pestaña del banco no es la que se ve (p. ej. desde «Ajustes»): primero esa pestaña
          var oT = S.bTodas.filter(function (x) { return x.tab === i && !x.etq && (letra(x.t) || sola(x.t)) === k; })[0];
          if (oT && !oT.dis) S.pagina.armazon(oT.on ? { que: "tab", i: i } : { que: "tocarT", i: oT.i, tab: i });
          return;
        }
        var o = S.bOps.filter(function (x) { return !x.etq && (letra(x.t) || sola(x.t)) === k; })[0];   // «B · Tinta» o solo «B»
        if (o && !o.on && !o.dis) S.pagina.armazon({ que: "tocar", i: o.i });
      }
      /* Las píldoras del banco. En «Ajustes», todas sus pestañas juntas, cada una con su nombre (Juan, 16-dic-2026: «se
         juntan en UNA sola pestaña»); tocar una toca su botón (y, si es de otra pestaña, primero esa pestaña). En
         «Instrucciones», las de su pestaña «Probar». Las A · B · C de una pregunta no van aquí: son las tarjetas. */
      function pintarBOps() {
        if (!S.cajaB) return; S.cajaB.innerHTML = "";
        var instr = S.herr === "instr", L = instr ? S.bTodas.filter(function (o) { return o.tab === S.bProbar && !o.etq; }) : ajustesOps();
        if (!S.bTodas.length) { if (!instr) S.cajaB.appendChild(el("b", "sap-sec", S.pagina ? "Cargando…" : "")); return; }
        var sec = null, row = null, tab = null;
        L.forEach(function (o) {
          if (o.tab !== tab || !sec) {
            tab = o.tab; sec = el("div", "sap-sec"); var nm = tab >= 0 && S.bTabs[tab] ? S.bTabs[tab].t : "En el prototipo";
            if (!instr && (S.bTabs.length > 1 || tab < 0)) sec.appendChild(el("b", "", nm));
            row = el("div", "sap-ops"); sec.appendChild(row); S.cajaB.appendChild(sec);
          }
          if (o.etq) { if (o.etq !== "·") row.appendChild(el("b", "", o.etq)); return; }
          var b = el("button", "sap-op" + (o.on ? " on" : "")); b.type = "button"; b.disabled = !!o.dis; b.appendChild(d.createTextNode(o.t)); if (o.sub) b.appendChild(el("small", "", o.sub));
          if (o.on) b.setAttribute("aria-pressed", "true");
          b.onclick = function () { tactil(false); if (S.pagina) S.pagina.armazon({ que: "tocarT", i: o.i, tab: o.tab }); };
          row.appendChild(b);
        });
        Array.prototype.forEach.call(S.cajaB.querySelectorAll(".sap-sec"), function (x) { if (!x.querySelector("button")) x.remove(); });   // una pestaña sin botones (solo sus A · B · C) no deja su título solo
        if (!instr && !S.cajaB.children.length) S.cajaB.appendChild(el("p", "sap-sec", "Este prototipo no tiene ajustes."));
      }
      /* Lo que manda el banco (adaptador): sus pestañas, sus botones, el acercamiento */
      function delBanco(m) {
        if (m.que === "listo") {
          S.bTabs = (m.tabs || []).slice(0, 12); S.bTab = m.tab; S.bOps = (m.ops || []).slice(0, 60); S.bTodas = (m.todas || []).slice(0, 160); S.bAyuda = (m.ayuda || []).slice(0, 60);
          S.bProbar = -1; S.bTabs.forEach(function (t, i) { if (S.bProbar < 0 && /^probar$/i.test(String(t.t || "").trim())) S.bProbar = i; });
          if (!m.banco && S.aparato === "banco") { S.aparato = S.aparatoPag || "telefono"; ajustarMarco(); }
          parear(); herramientas(); opsDelPrototipo();
          S.ops.forEach(function (g) { if (!g.auto && S.par[g.grupo] == null) sincronizar(g.grupo); });   // lo ya elegido se ve al abrir
          var i = tabDe(S.herr);
          if (i >= 0 && i !== S.bTab && S.pagina) S.pagina.armazon({ que: "tab", i: i });
        } else if (m.que === "ops") {
          S.bTab = m.tab; S.bOps = (m.ops || []).slice(0, 60); if (m.todas) S.bTodas = m.todas.slice(0, 160);
          pintarBOps(); if (S.parTab[m.tab] != null) sincronizar(S.parTab[m.tab]); opsDelPrototipo();
        } else if (m.que === "toque") { if (!S.full && !S.modo && !S.fin) plegar(true);   // tocar el prototipo lo agranda (los Ajustes se minimizan)
        } else if (m.que === "zoom") { S.zoom = +m.z || 1; A.z.textContent = (Math.round(S.zoom * 10) / 10).toString().replace(".", ",") + "×"; }
      }
      /* ── Una pregunta del guion (A · B · C): tocar una píldora la MUESTRA; «Elegir» la manda; «Deshacer» la quita ── */
      /* El botón de Elegir con enclavamiento (Pruebas v2): la placa, la pantallita de papel con la opción y la perilla naranja.
         abajo = elegida (clase «no»: apretarlo la suelta); arriba = «si» (apretarlo la elige). Responde al TOCAR: se hunde en
         70 ms con su golpe háptico; el registro (confirmar) decide si se queda abajo. fn null = apagado (nada a la vista). */
      function latch(abajo, tx, oc, etq, fn, tit) {
        var b = el("button", "sap-elige sap-latch " + (abajo ? "no" : "si")); b.type = "button"; b.setAttribute("aria-pressed", String(!!abajo)); b.setAttribute("aria-label", etq);
        var pa = el("span", "pant"); if (tit) pa.appendChild(el("span", "tit", tit)); if (tx) pa.appendChild(d.createTextNode((abajo ? "✓ " : "") + tx)); else pa.appendChild(el("small", "", "Toca una tarjeta")); b.appendChild(pa);   // arriba, chiquita, la pregunta
        var pe = el("span", "perilla"), ta = el("span", "tapa"), ic = el("span", "ico");
        ic.innerHTML = '<svg class="vacio" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO.si + '</svg>' +
          '<svg class="lleno" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.4l3 3 6-6.4" fill="none" stroke="#C86A14" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        ta.appendChild(ic); pe.appendChild(ta); b.appendChild(pe); b.appendChild(el("span", "sap-oc", oc));
        if (!fn) { b.disabled = true; return b; }
        var suelta = function () { b.classList.remove("apretando"); };
        b.addEventListener("pointerdown", function () { if (b.disabled) return; b.classList.add("apretando"); tactil(true); });
        b.addEventListener("pointerup", suelta); b.addEventListener("pointercancel", suelta); b.addEventListener("pointerleave", suelta);
        b.onclick = function () { suelta(); if (!abajo) b.classList.replace("si", "no"); else b.classList.replace("no", "si"); fn(b); };   // se queda (o sube) ya; si el Hub falla, confirmar lo deja como estaba
        return b;
      }
      function pintarOpciones(gr) {
        var caja = el("div"), g = gr.grupo, eo = S.anot.eleccion[g] || {}, ya = eo.k, ve = S.ver[g] || "", cual = ya || ve, nom = function (o) { var t = String(o.t || ""); return !t ? o.k : t.indexOf(o.k) === 0 ? t : o.k + " · " + t; }, solo = function (o) { var t = nom(o), m = /^\s*[A-Z0-9]{1,2}\s*[·.:)–—-]\s*(.+)$/.exec(t); return m ? m[1] : t; };
        var des = el("p", "sap-des", gr.titulo || "Elige una opción"); des.appendChild(d.createTextNode(" "));
        des.appendChild(el("small", "", ya === OTRA ? "Elegiste tu versión. ↺ lo deshace." : ya ? "Elegiste " + ya + ". ↺ lo deshace." : ve === OTRA ? "Escríbela o nárrala y mándala: eso la elige." : ve ? "Así se ve la " + ve + "." : "Toca una para verla.")); caja.appendChild(des);
        var bar = el("div", "sap-gota"), row = el("div", "sap-ops sap-lente" + (gr.opciones.length + 1 > 4 ? " muchas" : gr.opciones.length + 1 === 4 ? " cuatro" : "")); row.setAttribute("role", "radiogroup"); row.setAttribute("aria-label", gr.titulo || "Elige una opción"); bar.appendChild(row);
        var fin = null;
        gr.opciones.forEach(function (o) {
          var on = o.k === cual, b = el("button", "sap-op" + (on ? " on" : "") + (o.k === ya ? " elegida" : ""));   // elegida: las demás quedan tenues hasta «Deshacer»
          b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(on)); b.disabled = !!ya && o.k !== ya;
          var no = el("span", "sap-no"); if (solo(o) !== nom(o)) no.appendChild(el("span", "sap-oc", nom(o).slice(0, nom(o).length - solo(o).length)));   // la letra ya está en su círculo
          no.appendChild(d.createTextNode(solo(o))); var le = el("i", "sap-le"); le.setAttribute("data-l", o.k); le.setAttribute("aria-hidden", "true"); b.appendChild(le);   // la letra va en CSS: el texto del botón empieza con «B · …» (lo buscan prueba-liviana y los bots)
           b.appendChild(no); b.setAttribute("aria-label", nom(o));
          b.onclick = function () { if (ya) return; tactil(false); S.ver[g] = o.k; if (S.pagina && !gr.auto) S.pagina.elegir(g, o.k); sincronizar(g); pintarDec(); };   // solo la muestra
          row.appendChild(b);
          if (!ya && o.k === ve) fin = latch(false, solo(o) === o.k ? o.k : o.k + " · " + solo(o), o.k.length <= 8 ? "Elegir " + o.k : "Elegir esta", "Elegir " + nom(o), function (bE) { confirmar(gr, o.k, bE); }, gr.titulo);
        });
        /* «Otra» (Tu versión), después de las letras: el mismo círculo con un lápiz. Tocarla no muestra nada en el prototipo:
           abre la barra píldora de abajo. Su nombre para los bots: «Otra · Tu versión» (el prefijo va oculto, como «B · »). */
        var onO = cual === OTRA, bO = el("button", "sap-op sap-otra" + (onO ? " on" : "") + (ya === OTRA ? " elegida" : ""));
        bO.type = "button"; bO.setAttribute("role", "radio"); bO.setAttribute("aria-checked", String(onO)); bO.disabled = !!ya && ya !== OTRA;
        var leO = el("i", "sap-le"); leO.setAttribute("data-l", ""); leO.setAttribute("aria-hidden", "true"); leO.innerHTML = svg(ICO.lapiz, 20); bO.appendChild(leO);
        var noO = el("span", "sap-no"); noO.appendChild(el("span", "sap-oc", "Otra · ")); noO.appendChild(d.createTextNode("Tu versión")); bO.appendChild(noO);
        bO.setAttribute("aria-label", "Otra · Tu versión");
        bO.onclick = function () {
          if (ya) return; S.ver[g] = OTRA; pintarDec();
          var pb = A.dec.querySelector(".sap-otra-bar"); if (pb) try { pb.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
        };
        row.appendChild(bO);
        if (ya) {   // ya elegida (una letra o tu versión): el botón queda hundido; apretarlo otra vez lo suelta («Deshacer»)
          var oy = gr.opciones.filter(function (o) { return o.k === ya; })[0];
          fin = latch(true, ya === OTRA ? "Tu versión" : oy && solo(oy) !== ya ? ya + " · " + solo(oy) : ya, "Deshacer", "Elegida " + (ya === OTRA ? "tu versión" : ya) + ". Apriétalo para soltarla y volver a ver todas las opciones", function (bD) { confirmar(gr, "", bD); }, gr.titulo);
        }
        if (!fin && !onO) fin = latch(false, "", "Elegir", "Toca una tarjeta para verla; después la eliges aquí", null, gr.titulo);   // sin nada a la vista, el botón espera (apagado)
        if (fin) bar.appendChild(fin);   // con «Otra» abierta no hay círculo: mandar ES elegir
        /* Como la Gota del Tablero: deslizar la barra de lado muestra la opción siguiente o la anterior */
        var x0 = null;
        bar.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
        bar.addEventListener("pointerup", function (e) {
          if (x0 == null || ya) { x0 = null; return; } var dx = e.clientX - x0; x0 = null; if (Math.abs(dx) < 36) return;
          var ks = gr.opciones.map(function (o) { return o.k; }), n = ks.indexOf(cual); n = n < 0 ? 0 : Math.max(0, Math.min(ks.length - 1, n + (dx < 0 ? 1 : -1)));
          if (ks[n] !== cual) row.children[n + (row.querySelector(".sa-pildora") ? 1 : 0)].click();
        });
        caja.appendChild(bar);
        if (!ya && onO) {   // Tu versión: la barra píldora debajo de la gota; mandar texto o audio ES elegir
          var pb = pildora({ ph: "Escribe o narra tu versión", etq: "Tu versión" + (gr.titulo ? " de " + gr.titulo : ""), valor: S.otraTx[g] || "",
            cambio: function (v) { S.otraTx[g] = v; },
            mandar: function (t, env) { confirmar(gr, OTRA, env, { texto: t }); },
            grabar: function () { grabar(gr); } });
          pb.classList.add("sap-otra-bar"); caja.appendChild(pb);
        }
        if (ya === OTRA && (eo.texto || eo.adjunto)) caja.appendChild(el("p", "sap-tuya", eo.texto ? "«" + eo.texto + "»" : "Tu nota de voz"));
        return caja;
      }
      /* La cápsula clara viaja a la opción que se ve (SAMov.pildora, la pieza única: el Motion Insignia de Decisión 029 cuando
         llega). El panel se vuelve a dibujar en cada toque, así que la cápsula de cada pregunta se guarda y se reusa. */
      function capsula() {
        var row = A.dec.querySelector(".sap-lente"), on = row && row.querySelector(".sap-op.on");
        if (!row || !on || !w.SAMov || !w.SAMov.pildora) return;
        var g = "d:" + S.gVe, p = S.pil[g];
        if (p) { row.insertBefore(p, row.firstChild); void p.offsetWidth; w.SAMov.pildora(row, on); return; }
        p = el("i", "sa-pildora"); p.setAttribute("aria-hidden", "true"); p.style.transition = "none"; row.insertBefore(p, row.firstChild);
        w.SAMov.pildora(row, on); void p.offsetWidth; p.style.transition = ""; S.pil[g] = row.querySelector(".sa-pildora");
      }
      /* Solo este botón guarda en el registro (api.elegir). opcion "" = deshacer; opcion OTRA con extra { texto } = tu versión
         escrita (la narrada va por la cola de notas de voz: grabar(gr)). */
      function vuelve(bt) { if (bt && bt.classList.contains("sap-latch")) { var abajo = bt.getAttribute("aria-pressed") === "true"; bt.classList.toggle("no", abajo); bt.classList.toggle("si", !abajo); } }   // el Hub no guardó: el botón vuelve a como estaba
      /* ELEGIR ES INSTANTÁNEO (Juan, 18-dic-2026: «se está tardando mucho en guardarse una opción… al seleccionar ya quisiera
         salir de esa pantalla»). Antes esperaba al Hub (de 2 a 5 s, y hasta 25 s sin red) con «Guardando…» y el botón
         apagado. Ahora la elección queda marcada en el acto, se guarda primero en el aparato y sale al Hub atrás por la cola
         sin pérdidas (ALMA.cola en js/alma-client.js: reintentos y cid; Decisión 137 (docs/decisiones/137-elegir-se-guarda-primero-en-el-aparato.md)); se puede salir enseguida. Nada de
         esperar a la respuesta del Hub aquí: lo revisa .github/elegir-instantaneo.js. */
      function confirmar(gr, k, bt, extra) {
        var g = gr.grupo, previa = S.anot.eleccion[g] ? Object.assign({}, S.anot.eleccion[g]) : null, antes = previa && previa.k;
        var pv = !!S.prueba && !S.prueba.proyecto_id && gr.auto && /^pv:/.test(String(S.prueba.id || ""));   // un prototipo solo
        if (!S.prueba || !(S.prueba.proyecto_id || pv) || !elegirGuardar(null)) { vuelve(bt); aviso("Esta prueba no guarda elecciones.", 4000); return; }
        var cuerpo = Object.assign(pv ? { prueba_id: S.prueba.id, grupo: g, opcion: k } : { proyecto_id: S.prueba.proyecto_id, grupo: g, opcion: k }, extra);
        var futuro = Object.assign({}, S.anot.eleccion); if (k) futuro[g] = { k: k }; else delete futuro[g];
        var completa = S.ops.every(function (x) { return futuro[x.grupo] && futuro[x.grupo].k; });   // la misma regla que invitarVolver: la lista la marca elegida solo así
        var r = elegirGuardar(cuerpo, (pv ? S.prueba.id : S.prueba.proyecto_id) + "|" + g, completa), cid = r.cid;
        if (cid) S.previa[cid] = previa;   // si el Hub la rechaza, vuelve lo de antes (con el texto de tu versión)
        if (cid && !r.enAparato) S.esperaOk[cid] = 1;   // el aparato no la pudo guardar: Atrás no invita hasta el ok del Hub
        if (!k) delete S.anot.eleccion[g];
        else S.anot.eleccion[g] = Object.assign({ k: k, ts: Date.now(), cid: cid }, extra && extra.texto ? { texto: extra.texto } : {});
        S.ver[g] = k ? "" : antes || ""; if (k === OTRA) S.otraTx[g] = "";
        var todas = k && S.ops.every(function (x) { return S.anot.eleccion[x.grupo] && S.anot.eleccion[x.grupo].k; });
        aviso(cid && !r.enAparato ? "Quédate un momento hasta que se guarde." : k ? (k === OTRA ? "Elegiste tu versión." : "Elegiste " + k + ".") + (todas ? " Ya puedes volver ‹" : " ↺ lo deshace.") : "Volvieron todas las opciones de " + (gr.titulo || "la pregunta") + ".", cid && !r.enAparato ? 0 : 4600);
        if (k) try { if (w.SANav && SANav.sonido) SANav.sonido("clave"); } catch (e) {}   // Elegir confirma (es instantáneo: Decisión 137): botón clave; deshacer no suena (Decisión 158 (docs/decisiones/158-sonidos-de-alma.md))
        herramientas(); invitarVolver();
      }
      /* La única salida de una elección: ALMA.cola.mandar (guarda en el aparato y reintenta). Sin ella (una página sin
         js/alma-client.js), api.elegir sin esperarlo. elegirGuardar(null) dice si hay cómo guardar. → { cid, enAparato } */
      function elegirGuardar(cuerpo, clave, completa) {
        var cola = w.ALMA && w.ALMA.cola && w.ALMA.cola.mandar ? w.ALMA.cola : null;
        if (!cuerpo) return !!(cola || api.elegir);
        if (cola) {
          var enlace = "prueba.html?id=" + encodeURIComponent(S.prueba.proyecto_id ? "pr:" + S.prueba.proyecto_id : String(S.prueba.id || ""));
          var r = cola.mandar("pruebaElegir", cuerpo, { clave: clave, titulo: (A.h && A.h.textContent) || p.titulo || "", enlace: enlace, completa: !!completa }); colaOir();
          return { cid: (r && r.cid) || "", enAparato: !r || r.en_aparato !== false };
        }
        try { Promise.resolve(api.elegir(cuerpo)).then(function (r) { if (!r || !r.ok) noLlego(cuerpo, (r && r.error) || ""); }, function () { noLlego(cuerpo, ""); }); } catch (e) {}
        return { cid: "", enAparato: true };
      }
      /* Lo que aún no llega al Hub ya cuenta como elegido al volver a abrir la prueba (en orden: vale lo último) */
      function enCola() {
        var cola = w.ALMA && w.ALMA.cola && w.ALMA.cola.pendientes ? w.ALMA.cola : null; if (!cola || !S.prueba) { invitarVolver(); return; }
        cola.pendientes("pruebaElegir").forEach(function (x) {
          var b = x.body || {}, mia = S.prueba.proyecto_id ? b.proyecto_id === S.prueba.proyecto_id : b.prueba_id === S.prueba.id; if (!mia || !b.grupo) return;
          if (!b.opcion) delete S.anot.eleccion[b.grupo]; else S.anot.eleccion[b.grupo] = Object.assign({ k: b.opcion, ts: x.creada, cid: x.cid }, b.texto ? { texto: b.texto } : {});
        });
        colaOir(); invitarVolver();
      }
      /* Lo que dice la cola: llegó (si el aparato no la pudo guardar, ahora sí invita a volver) o se soltó (se dice y vuelve lo de antes) */
      function colaOir() {
        if (S.colaNo || !(w.ALMA && w.ALMA.cola && w.ALMA.cola.oir)) return;
        S.colaNo = w.ALMA.cola.oir(function (x) {
          if (!x || x.action !== "pruebaElegir" || !S.vivo) return;
          if (x.ok) { if (S.esperaOk[x.cid]) { delete S.esperaOk[x.cid]; aviso("Listo, quedó guardada. Ya puedes volver ‹", 4000); invitarVolver(); } return; }
          delete S.esperaOk[x.cid]; noLlego(x.body || {}, x.error, x.cid);
        });
      }
      function noLlego(b, error, cid) {
        var g = b.grupo, e = S.anot.eleccion[g], previa = cid && (cid in S.previa) ? S.previa[cid] : undefined;
        var esta = cid ? (b.opcion ? e && e.cid === cid : !e) : (b.opcion ? e && e.k === b.opcion : !e);   // sigue siendo lo que se ve (nada más nuevo encima)
        if (esta) {
          if (previa && previa.k) S.anot.eleccion[g] = previa; else if (b.opcion) delete S.anot.eleccion[g];   // un Deshacer rechazado repinta lo de antes, con su texto
          herramientas(); invitarVolver();
        }
        aviso((error ? error + " " : "") + "No se guardó la elección.", 6000);
      }
      /* Ya no queda nada por elegir y todo quedó a salvo: Atrás se ilumina (.sap-atras.invita) para invitar a volver al inicio */
      function invitarVolver() {
        if (!A.atras) return;
        var todas = !!S.ops.length && S.ops.every(function (x) { return S.anot.eleccion[x.grupo] && S.anot.eleccion[x.grupo].k; }) && !Object.keys(S.esperaOk).length;
        A.atras.classList.toggle("invita", todas); A.atras.setAttribute("aria-label", todas ? "Listo: volver al inicio" : "Salir de la prueba");
      }
      /* ── Probar: el paso de la prueba guiada (Paso n de N, lo que haces, «Debería…», Funcionó · No · Algo raro) ── */
      function barra() {
        var br = el("div", "sap-barra"); S.prueba.pasos.forEach(function (q, k) { br.appendChild(el("i", S.resp[k] === "funciono" ? "ok" : S.resp[k] === "raro" ? "mal" : S.resp[k] === "no" ? "no" : k === S.i ? "on" : "")); });
        return br;
      }
      function ondas() { var on = el("span", "sap-ondas"); on.innerHTML = "<i></i><i></i><i></i><i></i>"; return on; }
      function pintarPaso() {
        var n = S.prueba.pasos.length, x = S.prueba.pasos[S.i], caja = el("div", "sap-paso");
        var top = el("div", "sap-pn-top"); top.appendChild(el("span", "n", "Paso " + (S.i + 1) + " de " + n)); top.appendChild(ondas()); top.appendChild(barra());
        var db = el("button", "deb"); db.type = "button"; db.setAttribute("aria-expanded", String(!S.plegado)); db.appendChild(d.createTextNode("Debería…")); db.insertAdjacentHTML("beforeend", svg('<path d="M6 15l6-6 6 6"/>', 12)); top.appendChild(db);
        caja.appendChild(top); caja.appendChild(el("p", "", x.haces));
        var es = el("div", "esp" + (S.plegado ? " plegado" : "")); es.appendChild(el("b", "", "Debería pasar")); es.appendChild(d.createTextNode(x.deberia)); caja.appendChild(es);
        db.onclick = function () { S.plegado = !S.plegado; es.classList.toggle("plegado", S.plegado); db.setAttribute("aria-expanded", String(!S.plegado)); };
        /* La nota de «no» o «algo raro» */
        var nt = el("div", "sap-nota" + (S.pide ? " on" : "")); nt.appendChild(el("label", "", "¿Qué pasó? Dímelo en una frase"));
        var ta = el("textarea"); ta.setAttribute("aria-label", "Qué pasó"); nt.appendChild(ta);
        var nb = el("div", "bt"), sg = el("button", "sec", "Sin nota"), gd = el("button", "", "Guardar"); sg.type = gd.type = "button"; nb.appendChild(sg); nb.appendChild(gd); nt.appendChild(nb); caja.appendChild(nt);
        S.nota = { caja: nt, ta: ta };
        sg.onclick = function () { responder(S.pide, "", true); };
        gd.onclick = function () { responder(S.pide, ta.value.trim(), !ta.value.trim()); };
        var rs = el("div", "sap-resp");
        [["si", "funciono", '<path d="M5 12.5l4.5 4.5L19 7.5"/>', "Funcionó"], ["no", "no", '<path d="M6 6l12 12M18 6L6 18"/>', "No"], ["raro", "raro", '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>', "Algo raro"]].forEach(function (b) {
          var bt = el("button", b[0]); bt.type = "button"; bt.innerHTML = svg(b[2], 18); bt.appendChild(d.createTextNode(b[3])); bt.onclick = function () { if (S.pagina) S.pagina.parar(); voz.callar(); S.turno++; responder(b[1], "", false); }; rs.appendChild(bt);
        });
        caja.appendChild(rs); S.botones = rs;
        return caja;
      }
      /* ── «Qué es y cómo probar»: lo que dice el banco, el estado y los pasos ── */
      function pintarInfo() {
        var caja = el("div", "sap-info"), pt = el("div", "sap-pt"); pt.appendChild(el("b", "", "Qué es y cómo probar"));
        var c = el("button", "", "Cerrar"); c.type = "button"; c.onclick = function () { modo(""); }; pt.appendChild(c); caja.appendChild(pt);
        if (S.prueba && S.prueba.linea) caja.appendChild(el("p", "", S.prueba.linea));
        S.bAyuda.forEach(function (x) { if (!/^qu[eé] es y c[oó]mo probar$/i.test(x.t)) caja.appendChild(el(x.h ? "h3" : "p", "", x.t)); });
        var pasos = S.prueba ? (S.prueba.pasos.length ? S.prueba.pasos : S.lee) : [];
        if (pasos.length) {
          caja.appendChild(el("h3", "", "Los pasos")); var ol = el("ol");
          pasos.forEach(function (x) { var li = el("li", "", x.haces); li.appendChild(el("small", "", deberiaTxt(x.deberia))); ol.appendChild(li); }); caja.appendChild(ol);
        }
        if (!S.bAyuda.length && !pasos.length) caja.appendChild(el("p", "", "Tócalo con el dedo, como en el de verdad. Para verlo más grande, «Pantalla completa»; con dos dedos se acerca."));
        return caja;
      }
      /* ── Comentar: la barra «Anota un ajuste» (texto, foto o nota de voz) ── */
      function burbuja(n) {
        var b = el("div", ""), cuando = n.ts ? new Date(n.ts) : null;
        b.appendChild(el("small", "", (n.voz ? "Nota de voz" : n.adjunto && /^image/.test(n.adjunto.mime || "") ? "Foto" : "Nota") + (cuando && w.SAHora ? " · " + w.SAHora.texto(cuando) : "")));
        if (n.texto && !(n.texto === "Foto" && n.adjunto)) b.appendChild(d.createTextNode(n.texto));
        if (n.vista) { var im = el("img"); im.src = n.vista; im.alt = "Foto anotada"; b.appendChild(im); }
        return b;
      }
      function pintarChat() {
        var cj = el("div", ""), pt = el("div", "sap-pt"); pt.appendChild(el("b", "", "Comenta · queda como ajuste"));
        var c = el("button", "", "Cerrar"); c.type = "button"; c.onclick = function () { modo(""); }; pt.appendChild(c); cj.appendChild(pt);
        var ls = el("div", "sap-notas"); ls.setAttribute("aria-label", "Tus notas de esta prueba"); S.lsNotas = ls;
        S.anot.notas.slice(-8).forEach(function (n) { ls.appendChild(burbuja(n)); }); cj.appendChild(ls);
        var bar = pildora({ ph: "Anota un ajuste…", etq: "Anotación de la prueba", valor: S.borrador || "", foto: true,
          cambio: function (v) { S.borrador = v; },
          mandar: function (t, env, listo) { guardarNota({ texto: t }, null, listo, function () { env.disabled = false; }); },
          conFoto: function (url, t, listo) { guardarNota({ foto: url.split(",")[1], foto_mime: "image/jpeg", texto: t }, url, listo); },
          grabar: function () { grabar(); } });
        cj.appendChild(bar);
        setTimeout(function () { try { bar.ta.focus({ preventScroll: true }); } catch (e) {} }, 60);
        return cj;
      }
      /* ── Descartar la prueba (Juan, 25-dic-2026: «el usuario debe poner un motivo vía texto o nota de voz») ──
         Decisión 208 (docs/decisiones/208-descartar-una-prueba-con-su-motivo.md): mandar el motivo ES descartar; vacío no se puede.
         Texto y voz van por la misma cola sin pérdidas (NV, con descarta: 1); el Hub la saca de la lista sin borrarla. */
      function pintarDescarta() {
        var cj = el("div", ""), pt = el("div", "sap-pt"); pt.appendChild(el("b", "", "¿Por qué la descartas?"));
        var c = el("button", "", "Cancelar"); c.type = "button"; c.onclick = function () { modo(""); }; pt.appendChild(c); cj.appendChild(pt);
        cj.appendChild(el("p", "sap-porque", "Escríbelo o dilo. Al mandarlo, la prueba sale de tu lista. No se borra."));
        var bar = pildora({ ph: "Tu motivo…", etq: "Motivo para descartar la prueba", valor: S.motivo || "",
          cambio: function (v) { S.motivo = v; },
          mandar: function (t, env) { if (!descartar(t)) env.disabled = false; },
          grabar: function () { grabar(null, true); } });
        cj.appendChild(bar);
        setTimeout(function () { try { bar.ta.focus({ preventScroll: true }); } catch (e) {} }, 60);
        return cj;
      }
      function descartar(t) {
        if (!S.prueba) { aviso("Espera a que abra la prueba.", 3000); return false; }
        if (!api.nota) { aviso("Aquí no se puede descartar.", 4000); return false; }
        var o = { proyecto_id: S.prueba.proyecto_id || "", prueba_id: String(S.prueba.id || p.id || ""), donde: contexto(), texto: t.slice(0, 1500), descarta: 1, cid: "nv" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), creada: Date.now(), intentos: 0 };
        aviso("Descartando…");
        nvGuardar(o).then(function () { return nvMandar(api, o); }).then(function (r) { descartada(r); nvAgenda(); });
        return true;
      }
      function descartada(r) {
        if (!S.vivo) return;
        aviso(r.ok ? "Descartada ✓" : "Tu motivo quedó guardado aquí. La descarto sola en cuanto haya conexión.");
        setTimeout(function () { cerrar(); }, r.ok ? 900 : 3200);
      }
      /* LA BARRA PÍLDORA (Juan, 10-dic-2026: «va a aparecer una barrita de chat en la parte de abajo y va a aparecer un
         microfonito… el cuadro de texto, que debe ser tipo píldora… escribe o narra la nueva versión»). UNA sola pieza para
         «Tu versión» (pintarOpciones) y «Anotar un ajuste» (pintarChat): el campo, la foto (si op.foto), el micrófono (graba
         una nota de voz que va por la cola sin pérdidas, NV) y mandar, apagado mientras el campo esté vacío.
         op: { ph, etq, valor, foto?, cambio(v), mandar(texto, boton, listo), conFoto?(url, texto, listo), grabar() } */
      function pildora(op) {
        var bar = el("div", "sap-chat"), inp = null, fo = null;
        if (op.foto) {
          inp = el("input"); inp.type = "file"; inp.accept = "image/*"; inp.hidden = true;
          fo = el("button", "fo"); fo.type = "button"; fo.setAttribute("aria-label", "Agregar una foto"); fo.innerHTML = svg(ICO.foto, 20);
          bar.appendChild(fo); bar.appendChild(inp);
        }
        var ta = el("textarea"); ta.rows = 1; ta.placeholder = op.ph; ta.setAttribute("aria-label", op.etq || op.ph); ta.value = op.valor || "";
        var mic = el("button", "sap-mic" + recCls("chico") + (S.rec ? " on" : "") + (S.para ? " sap-para" : "")); mic.type = "button"; mic.setAttribute("aria-label", S.para ? "Terminar la nota de voz" : "Grabar una nota de voz"); mic.innerHTML = micIco(20); mic.onclick = function () { op.grabar(); }; if (NV.hay && !S.rec && w.SARecord) w.SARecord.estado(mic, "pendiente");
        var env = el("button", "env"); env.type = "button"; env.setAttribute("aria-label", "Mandar"); env.innerHTML = svg(ICO.enviar, 18); env.disabled = !ta.value.trim();
        bar.appendChild(ta); bar.appendChild(mic); bar.appendChild(env);
        var alto = function () { ta.style.height = "42px"; ta.style.height = Math.min(96, Math.max(42, ta.scrollHeight)) + "px"; };
        var listo = function () { ta.value = ""; op.cambio(""); env.disabled = true; alto(); };
        ta.oninput = function () { op.cambio(ta.value); env.disabled = !ta.value.trim(); alto(); };
        ta.onfocus = function () { voz.callar(); S.turno++; root.classList.remove("habla"); };   // escribiendo, la guía no habla ni escucha
        env.onclick = function () { var t = ta.value.trim(); if (!t) return; env.disabled = true; op.mandar(t, env, listo); };
        if (fo) {
          fo.onclick = function () { inp.click(); };
          inp.onchange = function () {
            var fl = inp.files && inp.files[0]; inp.value = ""; if (!fl) return;
            aviso("Preparando la foto…");
            achicar(fl).then(function (url) { op.conFoto(url, ta.value.trim(), listo); }, function () { aviso("No pude leer esa foto.", 4000); });
          };
        }
        bar.ta = ta;
        return bar;
      }
      /* Lo que estaba viendo (va con la nota, para que el ajuste caiga en esa opción) */
      function contexto() {
        var t = [], tb = Array.prototype.filter.call(A.tira.children, function (b) { return b.dataset.k === S.herr; })[0];
        if (tb) t.push(tb.textContent.trim());
        if (/^d:/.test(S.herr)) { var g = S.herr.slice(2), k = (S.anot.eleccion[g] && S.anot.eleccion[g].k) || S.ver[g]; if (k) t.push(k); }
        else S.bOps.forEach(function (o) { if (o.on && o.t) t.push(o.t); });
        if (!soloVer && S.prueba && S.prueba.pasos.length) t.push("paso " + (S.i + 1));
        return t.join(" · ").slice(0, 160);
      }
      function guardarNota(o, vista, ok, mal) {
        if (!S.prueba) { aviso("Espera a que abra la prueba.", 3000); if (mal) mal(); return; }
        if (!api.nota) { aviso("Aquí no se pueden guardar notas.", 4000); if (mal) mal(); return; }
        aviso("Guardando…");
        Promise.resolve(api.nota(Object.assign({ proyecto_id: S.prueba.proyecto_id || "", prueba_id: String(S.prueba.id || p.id || ""), donde: contexto() }, o))).then(function (r) {
          if (!S.vivo) return;
          if (!r || !r.ok) { aviso((r && r.error) || "No se guardó. Intenta otra vez.", 5000); if (mal) mal(); return; }
          var n = r.nota || { ts: Date.now(), texto: o.texto || "" }; if (vista) n.vista = vista;
          S.anot.notas.push(n); if (S.modo === "comenta" && S.lsNotas) { S.lsNotas.appendChild(burbuja(n)); S.lsNotas.scrollTop = S.lsNotas.scrollHeight; }
          aviso("Quedó como ajuste ✓", 2500);
          if (ok) ok();
        }, function () { if (S.vivo) { aviso("No se guardó. Intenta otra vez.", 5000); if (mal) mal(); } });
      }
      /* El micrófono (en la barra píldora y en pantalla completa): una nota de voz → ajuste; con gr (la pregunta), TU VERSIÓN
         narrada → la elección «otra» de esa pregunta. El audio va UNA vez al Hub, que primero lo guarda en Drive y después lo
         pasa a texto (transcribir: true); antes de mandarlo queda en el teléfono (NV), así no se pierde nunca: tu versión
         viaja por esa misma cola (con otra: grupo; el Hub la guarda como elección, pruebaNota_). A dónde va se decide al
         empezar a grabar: si se cierra la prueba a media grabación, la nota igual se guarda. */
      var partes = [];
      function grabar(gr, desc) {
        if (S.rec) { try { S.rec.stop(); } catch (e) {} return; }
        if (!api.nota || !navigator.mediaDevices || !w.MediaRecorder) { if (gr) aviso("Aquí no puedo grabar; escríbela en la barra.", 4000); else { aviso("Aquí no puedo grabar; escríbelo en la barra.", 4000); if (!desc) modo("comenta"); } return; }
        if (!S.prueba) { aviso("Espera a que abra la prueba.", 3000); return; }
        if (gr && !(S.prueba.proyecto_id || (gr.auto && /^pv:/.test(String(S.prueba.id || ""))))) { aviso("Esta prueba no guarda elecciones.", 4000); return; }
        var dest = { proyecto_id: S.prueba.proyecto_id || "", prueba_id: String(S.prueba.id || p.id || ""), donde: contexto() };
        if (gr) { dest.otra = gr.grupo; if ((S.otraTx[gr.grupo] || "").trim()) dest.texto = S.otraTx[gr.grupo].trim().slice(0, 1500); }   // lo ya escrito va con el audio
        if (desc) { dest.descarta = 1; if ((S.motivo || "").trim()) dest.texto = S.motivo.trim().slice(0, 1500); }
        voz.callar(); S.turno++; root.classList.remove("habla");
        sonido("alma-inicio");   // el sound cue: ya está grabando (dentro del toque, para que el teléfono lo deje sonar)
        var ctx = null; try { var AC = w.AudioContext || w.webkitAudioContext; if (AC) ctx = new AC(); } catch (e) { ctx = null; }
        (w.SAMicrofono ? w.SAMicrofono.pedir({ audio: true }) : navigator.mediaDevices.getUserMedia({ audio: true })).then(function (flujo) {   // la sesión de audio la arregla la pieza única
          var tipo = ["audio/mp4", "audio/webm"].filter(function (t) { return w.MediaRecorder.isTypeSupported && w.MediaRecorder.isTypeSupported(t); })[0];
          partes = []; var opc = { audioBitsPerSecond: 32000 }; if (tipo) opc.mimeType = tipo;   // voz a 32 kbps: 1 min ≈ 240 KB (el iPhone graba a más de 128 kbps y una nota larga no cabía)
          var rec; try { rec = new w.MediaRecorder(flujo, opc); } catch (e) { rec = new w.MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined); }
          S.rec = rec;
          rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
          rec.onstop = function () {
            flujo.getTracks().forEach(function (t) { t.stop(); }); var mime = rec.mimeType || tipo || "audio/mp4"; S.rec = null; micQuieto(); micOn(false);
            if (!partes.length) { aviso("No se grabó nada. Intenta otra vez.", 4000); nvRastro(api, dest, "grabar", "nada grabado · " + mime); return; }
            var fr = new FileReader();
            fr.onload = function () {
              var b64 = String(fr.result || "").split(",")[1] || "";
              if (!b64) { aviso("No se grabó nada. Intenta otra vez.", 4000); nvRastro(api, dest, "grabar", "audio vacío · " + mime); return; }
              notaVoz(dest, b64, mime);
            };
            fr.onerror = function () { aviso("No pude leer la grabación. Intenta otra vez.", 5000); nvRastro(api, dest, "leer", String(fr.error && fr.error.name)); };
            fr.readAsDataURL(new Blob(partes, { type: mime }));
          };
          rec.start(); micOn(true); micVivo(flujo, ctx); aviso("Te escucho… toca el cuadrado para terminar.");
        }, function (e) { try { if (ctx) ctx.close(); } catch (x) {} aviso("Sin permiso del micrófono; escríbelo en Comentar.", 5000); nvRastro(api, dest, "permiso", (e && (e.name || e.message)) || "sin permiso"); });
      }
      function notaVoz(dest, b64, mime) {
        var o = Object.assign({}, dest, { texto: dest.texto || "", voz: true, audio: b64, audio_mime: mime, transcribir: true, cid: "nv" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), creada: Date.now(), intentos: 0 });
        if (S.vivo) aviso(o.descarta ? "Descartando…" : o.otra ? "Guardando tu versión…" : "Guardando tu nota de voz…");
        nvGuardar(o).then(function () { return nvMandar(api, o); }).then(function (r) { notaVozLista(o, r); nvAgenda(); });
      }
      function notaVozLista(o, r) {
        if (!S.vivo) return;   // se cerró la prueba: si no llegó, sigue en el teléfono y la agenda la manda sola (nvAgenda)
        if (o.descarta) { descartada(r); return; }
        if (!r.ok) { aviso((o.otra ? "Tu versión" : "Tu nota de voz") + " no llegó todavía (" + r.error + ") Sigue guardada aquí y la vuelvo a mandar sola.", 6000); return; }
        if (o.otra) {   // tu versión narrada quedó como la elección de su pregunta
          if (!S.prueba || String(S.prueba.id || p.id || "") !== o.prueba_id) return;
          S.anot = r.anotaciones || S.anot; S.anot.eleccion = S.anot.eleccion || {}; S.anot.notas = S.anot.notas || [];
          if (!(S.anot.eleccion[o.otra] && S.anot.eleccion[o.otra].k === OTRA)) S.anot.eleccion[o.otra] = { k: OTRA, adjunto: true };
          S.ver[o.otra] = ""; S.otraTx[o.otra] = "";
          aviso("Elegiste tu versión. ↺ lo deshace.", 4600); herramientas(); return;
        }
        if (!r.repetida && S.prueba && String(S.prueba.id || p.id || "") === o.prueba_id) {
          var n = r.nota || { ts: Date.now(), texto: "Nota de voz", voz: true };
          S.anot.notas.push(n); if (S.modo === "comenta" && S.lsNotas) { S.lsNotas.appendChild(burbuja(n)); S.lsNotas.scrollTop = S.lsNotas.scrollHeight; }
        }
        aviso(r.nota && r.nota.texto && r.nota.texto !== "Nota de voz" ? "Nota de voz guardada ✓" : "Nota de voz guardada ✓ (el texto no salió; quedó el audio)", 3500);
      }
      /* Mientras graba, cada .sap-mic (arriba, en pantalla completa y en Comentar) se mueve con la voz de quien habla: el nivel
         del micrófono (RMS, en las unidades de la llamada: × 6 / 2,6) entra a la misma gelatina de la roca (SANav.gelatina,
         que con reducir movimiento no mueve nada) y, al oír voz o a los MICV.cuadro_ms, el ícono pasa al cuadrado de detener. */
      var MV = null;
      function micVivo(flujo, ctx) {
        var an = null, buf = null;
        try { if (ctx) { var src = ctx.createMediaStreamSource(flujo); an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an); buf = new Float32Array(an.fftSize); if (ctx.resume) ctx.resume(); } } catch (e) { an = null; }
        var gel = w.SANav && w.SANav.gelatina ? w.SANav.gelatina() : null, t0 = Date.now(), raf = w.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
        var mv = MV = { ctx: ctx, raf: 0 };
        var paso = function (t) {
          if (MV !== mv || !S.rec) return;
          var nivel = 0;
          if (an && w.SARecord) nivel = w.SARecord.nivel(an, buf);   // la cuenta del nivel es una sola: la del Botón Record
          if (!S.para && (nivel > MICV.voz || Date.now() - t0 > MICV.cuadro_ms)) micPara(true);
          var g = gel ? gel.paso(t, nivel) : null;
          if (g) Array.prototype.forEach.call(root.querySelectorAll(".sap-mic.on"), function (b) { b.style.scale = g.sx.toFixed(4) + " " + g.sy.toFixed(4); });
          mv.raf = raf(paso);
        };
        mv.raf = raf(paso);
      }
      function micQuieto() {
        if (MV) { try { (w.cancelAnimationFrame || clearTimeout)(MV.raf); } catch (e) {} try { if (MV.ctx) MV.ctx.close(); } catch (e) {} MV = null; }
        micPara(false); Array.prototype.forEach.call(root.querySelectorAll(".sap-mic"), function (b) { b.style.scale = ""; });
      }
      function micPara(on) {
        S.para = on;
        Array.prototype.forEach.call(root.querySelectorAll(".sap-mic"), function (b) { b.classList.toggle("sap-para", on); b.setAttribute("aria-label", on ? "Terminar la nota de voz" : "Grabar una nota de voz"); b.title = b.getAttribute("aria-label"); });
      }
      function micOn(on) { Array.prototype.forEach.call(root.querySelectorAll(".sap-mic"), function (b) { b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); }
      function compartir() {
        var id = S.prueba && S.prueba.proyecto_id ? S.prueba.proyecto_id : String(p.id || "").replace(/^pr:/, "");
        var url = "https://hub.spacioam.com/alma/prueba.html?id=" + encodeURIComponent(id).replace(/%3A/gi, ":"), nom = A.h.textContent;
        if (navigator.share) { navigator.share({ title: nom, url: url }).catch(function () {}); return; }
        var ok = function () { aviso("Enlace copiado", 2500); };
        try { navigator.clipboard.writeText(url).then(ok, function () { aviso(url); }); } catch (e) { aviso(url); }
      }
      /* La foto se achica (lado mayor 1600 px, JPG) antes de subirla. */
      function achicar(fl) {
        return new Promise(function (ok, mal) {
          var fr = new FileReader();
          fr.onerror = mal;
          fr.onload = function () {
            var im = new Image(); im.onerror = mal;
            im.onload = function () {
              var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = d.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
              c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .82));
            };
            im.src = fr.result;
          };
          fr.readAsDataURL(fl);
        });
      }
      function quitarBanco() { if (S.pagina) { S.pagina.quitar(); S.pagina = null; } S.montado = ""; A.pant.innerHTML = ""; }
      /* Alma dice el paso y luego escucha «funcionó», «no» o «algo raro» (dos intentos; los botones siempre sirven). */
      function hablar(t, intentos) {
        if (S.callado) { if (t) S.dicho = t; S.turno++; return; }   // callada: no habla ni escucha (se toca Funcionó · No · Algo raro)
        var mio = ++S.turno; intentos = intentos == null ? 2 : intentos; if (t) S.dicho = t;
        narrar(t, { empieza: function () { if (mio === S.turno) root.classList.add("habla"); } }).then(function () {   // las ondas, con la voz que suena (Decisión 019)
          root.classList.remove("habla");
          if (!S.vivo || mio !== S.turno || S.ocupado || S.fin) return;
          S.oyendo = true;
          return voz.escuchar(S.pide ? 12 : 8).then(function (oido) {
            S.oyendo = false;
            if (!S.vivo || mio !== S.turno || S.ocupado || !oido) return;
            if (S.pide) { if (S.nota) S.nota.ta.value = oido; responder(S.pide, oido, false); return; }
            S.ocupado = true;
            Promise.resolve(api.paso({ prueba_id: S.prueba.id, i: S.i, dicho: oido })).then(function (r) {
              S.ocupado = false;
              if (!S.vivo || mio !== S.turno) return;
              if (r && r.ok && r.entendido === false) { if (intentos > 0) hablar(r.decir, intentos - 1); return; }
              despues(r);
            }, function () { S.ocupado = false; });
          });
        });
      }
      function botones(on) { if (S.botones) Array.prototype.forEach.call(S.botones.children, function (b) { b.disabled = !on; }); }
      function responder(resp, nota, sinNota) {
        if (S.ocupado || !S.prueba || S.fin) return;
        S.ocupado = true; if (S.err) S.err.textContent = ""; botones(false);
        Promise.resolve(api.paso({ prueba_id: S.prueba.id, i: S.i, respuesta: resp, nota: nota || "", sin_nota: !!sinNota })).then(function (r) {
          S.ocupado = false; botones(true);
          despues(r);
        }, function () { S.ocupado = false; botones(true); if (S.err) S.err.textContent = "No se guardó. Intenta otra vez."; });
      }
      function despues(r) {
        if (!S.vivo) return;
        if (!r || !r.ok) { if (S.err) S.err.textContent = (r && r.error) || "No se guardó. Intenta otra vez."; return; }
        if (S.herr !== "instr" || S.modo) { S.modo = ""; elegirHerr("instr"); }
        if (r.pide_nota) { S.pide = r.respuesta; if (S.nota) { S.nota.caja.classList.add("on"); S.nota.ta.focus(); } hablar(r.decir, 0); return; }
        S.pide = null; S.resp[r.i] = r.respuesta;
        if (r.fin) { terminar(); return; }
        S.i = r.siguiente;
        var x = S.prueba.pasos[S.i] || {}, quiero = x.visual || S.banco;   // un paso con su propio «visual» lo pone en el escenario
        if ((quiero || "") !== S.montado) montar(quiero); else if (!quiero && S.solaTx) S.solaTx.textContent = x.haces || "";
        herramientas(); marcarDice(S.i); hablar(r.decir);
      }
      function terminar() {
        if (S.min) plegar(false);   // el resumen va en el panel: que se vea
        S.fin = true; if (S.pagina) S.pagina.parar(); A.tira.style.display = "none"; root.classList.remove("sinlado");
        var pn = S.enApp && S.apie ? S.apie : A.panel; pn.innerHTML = ""; var f = el("div", "sap-fin"); f.appendChild(el("b", "", "Guardando el registro…")); pn.appendChild(f);
        Promise.resolve(api.terminar({ prueba_id: S.prueba.id })).then(function (r) {
          if (!S.vivo) return;
          pn.innerHTML = ""; f = el("div", "sap-fin");
          f.appendChild(el("b", "", r && r.ok ? (r.cerrada ? "Funcionó" : "Quedó anotado") : "No se guardó"));
          f.appendChild(el("p", "", r && r.ok ? (r.cerrada ? r.resumen + " Quedó en «Probadas hoy»." : r.resumen + " El registro va a Claudio: ves lo que concluya en la tarjeta.") : (r && r.error) || "Intenta otra vez."));
          var c = el("button", "", "Listo"); c.type = "button"; c.onclick = cerrar; f.appendChild(c); pn.appendChild(f);
          if (r && r.ok && r.decir) hablarSolo(r.decir);
        }, function () { if (S.vivo) { pn.innerHTML = ""; var g = el("div", "sap-fin"); g.appendChild(el("b", "", "No se guardó")); var c2 = el("button", "", "Cerrar"); c2.type = "button"; c2.onclick = cerrar; g.appendChild(c2); pn.appendChild(g); } });
      }
      /* La página (prueba visual o banco de prueba) va en un iframe con sandbox SIN allow-same-origin: corre sus scripts pero
         no ve la sesión de la app. La voz local en la página (Juan, 3-dic-2026: «que también se escuche»): la página aislada no
         ve la app; le pide a esta pantalla que diga una frase con postMessage y esta la dice con la voz local (en la app, el
         puente; fuera, el navegador), con la voz que pida la línea (alma · claudio · maricarmen). Solo se aceptan mensajes de
         ESE iframe: con tipo «alma-voz» solo «hola», «decir» (hasta 400 letras), «callar», «tactil» (un golpe del iPhone, con freno) y «elegir» (una opción del guion, que
         solo se MUESTRA) y «tono» (el oído del afinador, abajo); con tipo «alma-armazon», lo que manda su adaptador
         (pestañas, botones, acercamiento), que solo se pinta como texto. → { quitar(), parar(), elegir(), armazon() } */
      function montarPagina(caja, id, espera) {
        var f = null, viva = true, msg = el("div", "msg", espera || "Abriendo la prueba visual…"); caja.appendChild(msg);
        var resp = function (o) { try { f.contentWindow.postMessage(Object.assign({ tipo: "alma-voz" }, o), "*"); } catch (e) {} };
        /* El oído del afinador (Juan, 12-dic-2026: Música › Afinar «que funcione de verdad con el micrófono»): el banco va en
           un iframe aislado y ahí el navegador no deja abrir el micrófono (SecurityError). Con { que: "tono", on: true } esta
           pantalla abre el micrófono, calcula el tono por autocorrelación y le devuelve al banco SOLO dos números cada 60 ms,
           { que: "tono", hz, rms } (la nota y qué tan fuerte suena): el audio nunca sale de aquí, no se graba ni va al Hub.
           Se apaga con on: false, al cerrar la prueba, al esconder la app o a los 5 minutos (el banco lo vuelve a pedir).
           Si el sonido sigue dormido (el iPhone pide un toque), sale el botón «Toca para escuchar el instrumento». */
        /* El oído y el puente del micrófono son UNA pieza (js/sa-microfono.js, Juan 12-dic-2026): aquí solo se conectan.
           «tono» sigue igual para el banco (solo la nota y la fuerza); el resto (getUserMedia y SpeechRecognition dentro del
           banco) va por SAMicrofono.servir, más abajo, al crear el iframe. */
        var oido = null, puenteMic = null, freno = tactilFreno();
        function botonDormido(despertar) {
          if (oido && oido.boton) return;
          var bt = el("button", "sap-oido", "Toca para escuchar el instrumento"); bt.type = "button"; bt.style.cssText = "position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 96px);transform:translateX(-50%);z-index:2147483000;border:0;border-radius:999px;padding:12px 18px;background:#F3EEE7;color:#0B0A09;font:600 14px/1 Montserrat,system-ui,sans-serif";
          bt.onclick = function () { despertar(); bt.remove(); if (oido && oido.boton === bt) oido.boton = null; if (S.botonMic === bt) S.botonMic = null; };
          caja.appendChild(bt); if (oido) oido.boton = bt; else S.botonMic = bt;
        }
        function oidoApagar() {
          if (!oido) return; var o = oido; oido = null;
          clearTimeout(o.vence); d.removeEventListener("visibilitychange", o.vis); if (o.boton) o.boton.remove();
          if (o.h) o.h.parar();
        }
        function oidoPrender() {
          if (oido) { clearTimeout(oido.vence); oido.vence = setTimeout(function () { resp({ que: "tono", fin: true }); oidoApagar(); }, 300000); return; }
          if (!w.SAMicrofono) { resp({ que: "tono", error: "sin micrófono" }); return; }
          var o = oido = {};
          o.vis = function () { if (d.hidden) { resp({ que: "tono", fin: true }); oidoApagar(); } };
          d.addEventListener("visibilitychange", o.vis);
          o.vence = setTimeout(function () { resp({ que: "tono", fin: true }); oidoApagar(); }, 300000);
          o.h = w.SAMicrofono.tono(function (hz, rms, error) {
            if (oido !== o || !viva) return;
            if (error) { resp({ que: "tono", error: error }); oidoApagar(); return; }
            resp({ que: "tono", hz: hz, rms: rms });
          }, { dormido: botonDormido, despierto: function () { if (o.boton) { o.boton.remove(); o.boton = null; } } });
        }
        function oir(ev) {
          if (!f || ev.source !== f.contentWindow) return;
          var m = ev.data; if (m && m.tipo === "alma-armazon") { delBanco(m); return; }
          if (!m || m.tipo !== "alma-voz") return;
          if (m.que === "hola") resp({ que: "hola", ok: true, voces: VOCES, empieza: true, tactil: tactilApp() });   // tactil: la vibración la da la app, el banco no usa otra
          else if (m.que === "tactil") { if (tactilApp() && !d.hidden && freno(m.fuerte === true, Date.now())) tactil(m.fuerte === true); }
          else if (m.que === "callar") voz.callar();
          else if (m.que === "tono") { if (m.on === false) oidoApagar(); else oidoPrender(); }
          else if (m.que === "elegir") {   // Juan tocó una opción DENTRO del banco: se muestra y queda lista para «Elegir» (#1220)
            var gr = (S.ops || []).filter(function (x) { return x.grupo === String(m.grupo || ""); })[0];
            if (gr && gr.opciones.some(function (o) { return o.k === String(m.opcion || ""); }) && !(S.anot.eleccion[gr.grupo] && S.anot.eleccion[gr.grupo].k)) {
              S.ver[gr.grupo] = String(m.opcion); if (S.herr === "d:" + gr.grupo && !S.modo) pintarPanel();
            }
          }
          else if (m.que === "decir") {
            /* La página habla: la guía calla y deja de escuchar (que no se oiga a sí misma como respuesta) */
            S.turno++; if (S.oyendo || root.classList.contains("habla")) { S.oyendo = false; voz.callar(); } root.classList.remove("habla");
            var idf = String(m.id || "").slice(0, 40);
            narrar(String(m.texto || "").slice(0, 400), { quien: m.voz, empieza: function () { resp({ que: "empieza", id: idf }); } }).then(function () { resp({ que: "listo", id: idf }); });   // «empieza»: el banco resalta la línea cuando suena (Decisión 019)
          }
        }
        w.addEventListener("message", oir);
        Promise.resolve(api.visual(id)).then(function (r) {
          if (!viva) return;
          if (!r || !r.ok || !r.html) { msg.textContent = (r && r.error) || "No pude abrir la prueba visual."; return; }
          S.aparatoPag = aparatoDe(r.html); S.aparato = S.aparatoPag;
          f = d.createElement("iframe"); f.setAttribute("sandbox", "allow-scripts allow-forms"); f.setAttribute("title", r.nombre || "Prueba visual");
          f.setAttribute("allow", "accelerometer *; gyroscope *");   // el sensor del aparato llega al banco (el nivelador del estabilizador, 11-dic-2026); la app ya da el permiso
          f.srcdoc = conAdaptador(r.html);   // el archivo tal cual, más su adaptador al armazón
          if (w.SAMicrofono) { if (puenteMic) puenteMic.quitar(); puenteMic = w.SAMicrofono.servir(f, { dormido: botonDormido }); }   // el micrófono del banco (js/sa-microfono.js)
          f.addEventListener("load", function () {   // el prototipo abre en la opción ya elegida (#1220)
            Object.keys((S.anot && S.anot.eleccion) || {}).forEach(function (g) { if (S.anot.eleccion[g].k !== OTRA) resp({ que: "elegir", grupo: g, opcion: S.anot.eleccion[g].k }); });   // tu versión no tiene botón en el banco
            if (S.full) f.contentWindow.postMessage({ tipo: "alma-armazon", que: "zoom", on: true }, "*");
          });
          msg.remove(); caja.appendChild(f); ajustarMarco();
          S.cargado = true; S.noche = /<button[^>]*>[^<]{0,30}\b(nocturno|noche)\b/i.test(r.html);   // ¿el banco tiene día y noche? (la bienvenida lo dice)
          if (S.alCargar) { var ac = S.alCargar; S.alCargar = null; setTimeout(ac, 400); }
        }, function () { if (viva) msg.textContent = "No pude abrir la prueba visual. Intenta otra vez."; });
        return {
          parar: function () { if (f) resp({ que: "parar" }); },   // la prueba sigue: la conversación de ejemplo que sonaba se para
          elegir: function (grupo, k) { if (f) resp({ que: "elegir", grupo: grupo, opcion: k }); },   // el prototipo muestra la opción
          armazon: function (o) { if (f) try { f.contentWindow.postMessage(Object.assign({ tipo: "alma-armazon" }, o), "*"); } catch (e) {} },
          quitar: function () { viva = false; oidoApagar(); if (puenteMic) { puenteMic.quitar(); puenteMic = null; } if (S.botonMic) { S.botonMic.remove(); S.botonMic = null; } w.removeEventListener("message", oir); voz.callar(); if (f) f.remove(); f = null; }
        };
      }
      function hablarSolo(t) { if (t) S.dicho = t; if (S.callado) return; var mio = S.turno; narrar(t, { empieza: function () { if (mio === S.turno) root.classList.add("habla"); } }).then(function () { root.classList.remove("habla"); }); }
      /* El hueco de la roca: arriba junto a Atrás o, en pantalla completa, junto a Listo; null la suelta (al cerrar). */
      function huecoActual() { return S.enApp ? A.rocaApp : S.full ? A.rocaFull : A.roca; }
      function huecoEn(x) {
        [A.roca, A.rocaFull, A.rocaApp].forEach(function (h) { if (h && h !== x) h.removeAttribute("data-sa-hueco"); });
        if (x) x.setAttribute("data-sa-hueco", x === A.rocaApp ? "portal" : "encajada");
        root.classList.toggle("sap-hueco", !!x);   // un cambio de clase: la roca lo ve en la próxima revisión (js/sa-nav.js tapaCheck)
      }
      /* Un toque a la roca (evento «sa-roca» de js/sa-nav.js): si Alma está hablando, se calla; si no, repite lo último que
         dijo (el paso) y vuelve a escuchar. Mantenerla presionada o arrastrarla la mueve (eso lo hace la roca sola). */
      function rocaToque() {
        if (!S.vivo) return;
        if (root.classList.contains("habla")) { S.turno++; voz.callar(); root.classList.remove("habla"); return; }
        if (!S.dicho) return;
        if (S.oyendo) { S.oyendo = false; voz.callar(); }
        if (soloVer || S.fin || S.ocupado || S.enApp) hablarSolo(S.dicho); else hablar(S.dicho, 0);
      }
    });
  }
  /* Cierra las pruebas abiertas (SADestino.inicio, al ir a una notificación o volver al inicio) y quita la tapa. */
  function cerrarTodas() { var l = CIERRES; CIERRES = []; l.forEach(function (f) { try { f(); } catch (e) {} }); TAPAN = []; tapaMirar(); }
  /* NO LLEGÓ (Consejo de #1922; Decisión 137 (docs/decisiones/137-elegir-se-guarda-primero-en-el-aparato.md)): lo que la cola
     del aparato tuvo que soltar (el Hub lo rechazó de verdad, pasaron 7 días o no cupo) el inicio lo dice con el nombre de
     la prueba y «Elegir otra vez», que la abre. Fuera de una prueba abierta (ahí la prueba misma lo dice). Se quita al
     tocarlo; uno a la vez. El inicio llama SAPrueba.noLlego() al cargar; la cola avisa si algo se suelta después. */
  function noLlegoAvisar() {
    var c = w.ALMA && w.ALMA.cola; if (!c || !c.noLlego) return;
    if (!NL.oye && c.oir) { NL.oye = true; c.oir(function (x) { if (x && !x.ok) setTimeout(noLlegoAvisar, 400); }); }
    var l = c.noLlego(); if (!l.length || d.querySelector(".sap-nollego") || d.querySelector(".sap.on")) return;
    var x = l[l.length - 1], a = el("div", "sa-aviso sap-nollego"); a.setAttribute("role", "alert");
    a.style.cssText = "position:fixed;left:16px;right:16px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:2147482990;max-width:420px;margin:0 auto;padding:14px 16px;border-radius:18px;font:15px/1.35 Montserrat,system-ui,sans-serif;display:grid;gap:10px";
    var toque = !!x.action && x.action !== "pruebaElegir";   // un toque de otra pantalla (ALMA.toque): su nombre, sin «elegiste»
    a.appendChild(el("b", "", toque ? "No se guardó" : "No llegó tu elección"));
    a.appendChild(el("div", "", toque ? (x.titulo ? "«" + x.titulo + "» quedó como estaba." : "Algo que tocaste quedó como estaba.") + (x.error ? " " + x.error : "") : (x.titulo ? "En «" + x.titulo + "»" : "En una prueba") + (x.opcion ? " elegiste " + (x.opcion === OTRA ? "tu versión" : x.opcion) : "") + ", pero no se pudo guardar." + (x.error ? " " + x.error : "")));
    var fila = el("div"); fila.style.cssText = "display:flex;gap:8px;justify-content:flex-end";
    var ya = el("button", "", "Cerrar"), ir = el("button", "", "Elegir otra vez"); ya.type = ir.type = "button";
    ya.style.cssText = "min-height:44px;padding:0 14px;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;font:600 14px Montserrat,system-ui,sans-serif";
    ir.style.cssText = "min-height:44px;padding:0 16px;border-radius:999px;border:0;background:#E9826A;color:#fff;font:600 14px Montserrat,system-ui,sans-serif";
    var fuera = function () { c.noLlegoVisto(x.cid); a.remove(); };
    ya.onclick = function () { fuera(); setTimeout(noLlegoAvisar, 300); };
    ir.onclick = function () { fuera(); if (x.enlace) location.href = x.enlace; };
    var sinPrueba = /Ya no encuentro esa prueba/.test(x.error || "");   // la prueba ya no existe: no hay a dónde volver, solo «Cerrar»
    fila.appendChild(ya); if (x.enlace && !sinPrueba) fila.appendChild(ir); a.appendChild(fila);
    (d.body || d.documentElement).appendChild(a);
  }
  var NL = { oye: false };
  w.SAPrueba = { cerrarTodas: cerrarTodas, notas: notas, noLlego: noLlegoAvisar, abrir: abrir, ver: function (p, api) { return abrir(p, api, true); }, voz: voz, narrar: narrar, PROTO: PROTO };
})(window, document);
