/* ── Chat de voz (Juan, 17-dic-2026; prueba pjmxs2ugpw668: eligió «C · Píldora y burbujas») ───────────────────────────
   La llamada con Alma en el inicio se vuelve un chat de voz con el diseño de Escucha lo que pienso:
   · El fondo es el del inicio, velado (el velo y las nubes de js/alma-piensa.js); las burbujas son las suyas: vidrio claro
     las de Alma, oscuras las tuyas. Una sola fuente: AlmaPiensa.piel (nadie copia los colores).
   · Alma (la roca de siempre, la de SANav: una sola roca) baja a la esquina de abajo a la derecha con SANav.escena y, a su
     lado, la píldora del chat: cámara, Mensaje…, emoji, imagen y, junto a Enviar, micrófono y Mejorar (Decisión 162). Lo que escribes entra a la
     misma llamada (sa-alma-decir → la voz de la app o de la página) y Alma contesta ahí mismo, sin colgar.
   · Un solo hilo con scroll. Cada pedido (lo que dices o escribes) empieza un turno; el último ocupa la pantalla, así lo
     viejo sube y se esconde debajo del encabezado. Con el dedo vuelves a verlo; «Lo nuevo» te regresa.
   · Freno por pedido (el scroll de Shorts que pidió Juan con su reel): scroll-snap-type y mandatory, cada turno con
     scroll-snap-align start y scroll-snap-stop always. Dentro de un turno largo se desliza libre (sigue pegado abajo
     mientras Alma habla). Con «reducir movimiento», sin freno ni animaciones.
   · Arriba, el encabezado C: una píldora chica («En llamada», «Te escucho», «Alma habla» o el tema) que crece al cambiar
     de tema con su título y su línea, y se vuelve a encoger; tocarla la vuelve a abrir. A la derecha, colgar.
   · El bento de la llamada se vuelve burbujas ricas: los cuadros de la tarjeta del tema (apps-script/tarjeta.js), con las
     piezas de js/alma-bento.js (AlmaBento.piezas: la imagen y la información, en orden), entran una por una al turno.
     Mientras el chat de voz manda, el tablero de la llamada y el bento vivo no se pintan (alma/inicio.html, AlmaTarjeta).
   · Se ve solo con la llamada a la vista (la .san-ov encendida, sin chat escrito, minimizada ni hojas). Con Alma
     minimizada, en el chat escrito o en una hoja, se esconde y vuelve igual al regresar.
   · Apagarlo (el tablero de antes): localStorage sa_chatvoz = "0".
   Decisión 106 (docs/decisiones/106-chat-de-voz.md)
   · EL CHAT ESCRITO ES SU RÉPLICA (Juan, 18-dic-2026: «el chat normal lo cambiamos adaptado al chat de voz, que sea una
     réplica: uno tiene voz y el otro no; en el chat de voz podemos colgar y regresar al chat normal»). Las piezas de esta
     pantalla viven UNA vez, en AlmaChatVoz.piezas: fondo (velo y nubes), cabeza(modo) («texto» o «llamada»), hilo,
     burbuja (el dibujo y su CSS, una sola regla para las dos pantallas) y pildora(modo) (la única fuente de Enviar y del
     micrófono: en texto es Nota de voz, en llamada silencia; Decisión 162). El chat escrito de la roca (js/sa-nav.js) se viste con ellas
     (vestir): sus controles llaman a SANav.chatAccion y su estado llega por el aviso «sa-chat-estado». Llamar desde el chat
     cambia la cabeza a modo llamada en la misma pantalla; colgar (aquí o allá) vuelve al chat escrito con el hilo intacto;
     «atrás» es el que vuelve al inicio. Nada de capas con !important encima del chat.
     Decisión 135 (docs/decisiones/135-el-chat-escrito-es-replica-del-chat-de-voz.md)
   API: AlmaChatVoz.iniciar(cfg) (cfg se suma: { texto(t) → bool, mudo(on), cuadro(c, t), claudio(t) }) · envolver(h)
        (los avisos de la llamada: status, message, ended, error) · evento(e) (AlmaVoz.evento de la app) · tarjeta(t) → bool
        (true: el chat de voz la pinta) · manda() · activo() · reglas (las puras, para .github/chat-voz.js) · estilos()
        · piezas { fondo(), cabeza(modo, lugar), hilo(), burbuja(yo, cab), pildora(modo, campo), modo(nodo, modo) } */
(function (w, d) {
  "use strict";
  if (w.AlmaChatVoz) return;
  var RM = false; try { RM = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}
  var NOMBRE = { reserva: "Reserva", conversacion: "Conversación", apartamento: "Apartamento", consulta: "Consulta", edificio: "Edificio", claudio: "Claudio",
    socio: "Socio", recepcion: "Recepción", proyecto: "Proyecto", datos: "Datos", limpieza: "Limpieza" };

  /* ── Las reglas (puras: las prueba .github/chat-voz.js sin navegador) ── */
  var REGLAS = {
    /* lo que llega de la llamada, limpio: sin las marcas [risa] del agente ni la señal de silencio «…» */
    limpio: function (x) {
      x = String(x == null ? "" : x).replace(/\[(?!\[)[^\[\]\n]{1,40}\](?!\])/g, "").replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
      return /^[\s.…]*$/.test(x) ? "" : x;
    },
    /* el tema de una tarjeta, para el encabezado: título, línea y la versión corta de la píldora */
    tema: function (t) {
      if (!t) return null;
      var tit = String(t.titulo || t.cabeza || "").trim(), sub = String(t.sub || t.chip || "").trim(), n = NOMBRE[t.tipo] || "";
      if (!tit && !n) return null;
      return { titulo: tit || n, sub: sub, corto: n && tit ? n + " · " + tit : tit || n };
    },
    /* la píldora chica: conectando o en pausa mandan; si no, el tema; sin tema, lo que pasa («Te escucho», «Alma habla») */
    pildora: function (estado, tema) {
      estado = String(estado || "");
      if (/^Conectando|^En pausa|^Llamada terminada|^No pude/.test(estado)) return estado;
      if (tema && tema.corto) return tema.corto;
      return estado || "En llamada";
    },
    /* ¿el pulso late? cuando Alma (o Claudio) habla o se conecta */
    late: function (estado) { return /habla|^Conectando/.test(String(estado || "")); },
    /* lo que escribiste vuelve de la llamada como «lo que dijiste»: ese eco no se pinta otra vez (20 s) */
    eco: function (escritos, texto, ahora) {
      var n = function (s) { return String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); }, t = n(texto);
      if (!t) return -1;
      for (var i = 0; i < (escritos || []).length; i++) if (ahora - escritos[i].ts < 20000 && n(escritos[i].texto) === t) return i;
      return -1;
    },
    /* el alto mínimo del último turno: la pantalla del hilo menos un respiro (así lo viejo sube y se esconde) */
    alto: function (hiloH) { return Math.max(200, Math.round((+hiloH || 0) - 64)); },
    /* cuánto tarda en escribirse lo que dice Alma (al ritmo de su voz, como el banco): 62 ms por letra, entre 1,4 y 12 s */
    duracion: function (txt) { return Math.min(12000, Math.max(1400, String(txt || "").length * 62)); },
    /* dónde va la roca: abajo a la derecha, con su borde a «margen» px del borde y encima del teclado si está abierto */
    roca: function (W, H, s, abajo, margen) {
      W = +W || 390; H = +H || 844; s = +s || 74; margen = margen == null ? 12 : +margen;
      return { x: (W - margen - s / 2) / W, y: (H - (+abajo || 0) - margen - s / 2) / H, s: s };
    },
    /* ¿se ve el chat de voz? con la llamada en curso y su pantalla a la vista (sin chat escrito, minimizada ni hojas) */
    /* ¿la página colgó? la roca quedó quieta en su escena (o la llamada se apagó), pasado el arranque (1,5 s) */
    colgo: function (clase, ms) {
      clase = " " + String(clase || "") + " ";
      return ms > 1500 && (clase.indexOf(" quieta ") >= 0 || clase.indexOf(" on ") < 0);
    },
    /* ¿El chat escrito está a la vista? la .san-ov en el chat, sin hojas encima (Pendientes, Notificaciones) */
    chatEscrito: function (clase) {
      clase = " " + String(clase || "") + " ";
      return clase.indexOf(" chat ") >= 0 && !/ (pend|noti) /.test(clase);
    },
    /* La cabeza del chat escrito (la misma pieza en sus dos modos): en llamada, lo que pasa en la llamada; en texto, Alma y
       si escribe. e = { llamada, estado, escribe } (el aviso «sa-chat-estado» de js/sa-nav.js) */
    cabezaChat: function (e) {
      e = e || {};
      if (e.llamada) return { modo: "llamada", texto: String(e.estado || "") || "En llamada", late: /habla|^Conectando/.test(String(e.estado || "")) };
      return { modo: "texto", texto: "Alma · " + (e.escribe ? "Escribiendo…" : "En línea"), late: !!e.escribe };
    },
    aLaVista: function (clase, llamada) {
      clase = " " + String(clase || "") + " ";
      if (!llamada || clase.indexOf(" on ") < 0) return false;
      return !/ (chat|min|pend|noti|ending|quieta) /.test(clase);
    }
  };

  var P = { velo: "", burbuja: "", claro: "", claroLiviano: "", yo: "", cabeza: "", punto: "", texto: "", cursor: "", nube: "" };
  function piel() {
    var x = w.AlmaPiensa && w.AlmaPiensa.piel;
    if (x) for (var k in P) if (x[k]) P[k] = x[k];
    return P;
  }
  /* Los tonos de las piezas (un solo lugar): el durazno de la marca (ds/tokens/colors.css, --color-peach) y su versión clara
     para lo activo sobre vidrio oscuro (el silencio encendido, «Escribiendo»). */
  var TONO = { acento: "var(--color-peach,#E9826A)", acentoClaro: "var(--color-peach-claro,#F3B4A2)", resorte: "cubic-bezier(.3,1.4,.5,1)" };
  /* La burbuja es UNA: la de la llamada (.cv-b) y la del hilo del chat escrito (SAChat) comparten la misma regla. */
  var B = { alma: "#sa-nav-root .san-chat.cvt .sa-chat-burbuja", yo: "#sa-nav-root .san-chat.cvt .sa-chat-burbuja--mia", cab: "#sa-nav-root .san-chat.cvt .sa-chat-burbuja::before" };
  function estilos() {
    var p = piel();
    return [
      /* la capa: entre el fondo de la llamada y la roca (sin z-index propio: la roca, que va después, queda encima) */
      ".cv{position:absolute;inset:0;isolation:isolate;color:#FFFDFB;font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .45s ease,visibility 0s linear .45s;--cv-tecl:0px;--cv-r:74px}",
      ".cv.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .45s ease,visibility 0s}",
      /* LAS PIEZAS (AlmaChatVoz.piezas): una sola regla para cada una, en las dos pantallas */
      ".cv-fondo{position:absolute;inset:0;overflow:hidden;pointer-events:none}",
      ".cv-velo{position:absolute;inset:0;" + p.velo + "}",
      ".cv-nubes{position:absolute;inset:-12%;pointer-events:none;overflow:hidden}",
      ".cv-nube{" + p.nube + ";opacity:.42;animation:cv-deriva var(--t) ease-in-out infinite}",
      "@keyframes cv-deriva{50%{transform:translate3d(var(--dx),var(--dy),0) scale(1.06)}}",
      /* la cabeza: a la izquierda atrás (en el chat), al centro la píldora, a la derecha llamar y «⋯» (texto) o silencio y
         colgar (llamada). Las dos orillas miden lo mismo: la píldora queda al centro. */
      ".cv-arriba{position:absolute;left:0;right:0;top:0;z-index:5;display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 0;box-sizing:border-box}",
      ".cv-izq,.cv-der{display:flex;gap:8px;min-width:0}.cv-izq{justify-self:start}.cv-der{justify-self:end}",
      ".cv-cab{min-width:0;display:flex;justify-content:center}",
      ".cv-pt{position:relative;max-width:210px;min-height:36px;border:0;border-radius:18px;display:flex;align-items:center;gap:9px;padding:0 15px;overflow:hidden;cursor:pointer;color:#FFFDFB;background:rgba(40,42,42,.86);box-shadow:0 16px 34px -20px rgba(30,20,20,.6);font:inherit;" +
        "transition:max-width .6s cubic-bezier(.3,1.15,.5,1),min-height .6s cubic-bezier(.3,1.15,.5,1),border-radius .6s ease,padding .6s ease}",
      ".cv-pulso{flex:none;width:9px;height:9px;border-radius:50%;background:" + TONO.acento + "}",
      ".cv-pt.cv-late .cv-pulso{animation:cv-ahora 1.6s ease-out infinite}",
      "@keyframes cv-ahora{0%{box-shadow:0 0 0 0 rgba(233,130,106,.6)}100%{box-shadow:0 0 0 9px rgba(233,130,106,0)}}",
      ".cv-c{min-width:0;font:600 12.5px Montserrat,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-g{display:none;min-width:0;text-align:left}",
      ".cv-g b{display:block;font:400 19px/1.15 Valky,Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-g small{display:block;margin-top:3px;font:500 11.5px Montserrat,system-ui,sans-serif;color:rgba(255,253,251,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-pt.cv-crece{max-width:330px;min-height:70px;border-radius:28px;padding:0 20px}",
      ".cv-pt.cv-crece .cv-c{display:none}.cv-pt.cv-crece .cv-g{display:block;animation:cv-linea .5s ease both .15s}",
      "@keyframes cv-linea{from{opacity:0;transform:translateY(9px)}}",
      ".cv-redondo{flex:none;width:44px;height:44px;transition:transform .35s " + TONO.resorte + ";border:0;padding:0;border-radius:50%;display:none;place-items:center;cursor:pointer;color:#FFFDFB;background:rgba(46,48,48,.8);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.18)}",
      ".cv-redondo:active{transform:scale(.92);transition-duration:.08s}.cv-redondo svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}",
      ".cv-colgar{color:" + TONO.acento + "}.cv-colgar svg{width:19px;height:19px;fill:currentColor;stroke:none;transform:rotate(135deg)}.cv-llamar svg{fill:currentColor;stroke:none}",
      ".cv-silencio[aria-pressed='true']{color:" + TONO.acentoClaro + "}",
      /* qué se ve en cada modo (texto o llamada) y en cada lugar (la llamada del inicio o el chat) */
      ".cv-arriba[data-lugar='chat'] .cv-atras,.cv-arriba[data-modo='texto'] .cv-llamar,.cv-arriba[data-modo='texto'] .cv-mas3,.cv-arriba[data-modo='llamada'] .cv-colgar,.cv-arriba[data-lugar='chat'][data-modo='llamada'] .cv-silencio{display:grid}",
      /* el hilo: un solo scroll; lo viejo sube y se esconde debajo del encabezado */
      ".cv-hilo{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 60px);bottom:calc(env(safe-area-inset-bottom,0px) + var(--cv-tecl) + 78px);z-index:3;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;" +
        "scroll-snap-type:y mandatory;scroll-padding-top:48px;-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 40px,#000 calc(100% - 12px),transparent);mask-image:linear-gradient(180deg,transparent 0,#000 40px,#000 calc(100% - 12px),transparent)}",
      ".cv-in{max-width:640px;margin:0 auto;padding:34px 14px 16px;box-sizing:border-box}",
      ".cv-vacio{margin:30% auto 0;text-align:center;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,253,251,.8)}",
      /* el freno por pedido (Shorts): cada turno se detiene al volver atrás */
      ".cv-turno{display:flex;flex-direction:column;gap:10px;padding-bottom:10px;scroll-snap-align:start;scroll-snap-stop:always}",
      ".cv-turno.ultimo{min-height:var(--cv-alto,400px)}",
      /* las burbujas de Escucha lo que pienso */
      ".cv-b," + B.alma + "{" + p.burbuja + ";" + p.claroLiviano + "}",
      ".cv-b.cv-yo," + B.yo + "{" + p.yo + "}",
      ".cv-bh," + B.cab + "{" + p.cabeza + "}",
      ".cv-b{position:relative;transform-origin:50% 100%}",
      ".cv-bh i{" + p.punto + ";background:var(--cv-halo,#E9826A)}",
      ".cv-bt{" + p.texto + ";white-space:pre-wrap;overflow-wrap:anywhere}",
      ".cv-bt .cv-cur{" + p.cursor + ";animation:cv-cur 1s steps(2) infinite}",
      "@keyframes cv-cur{50%{opacity:0}}",
      ".cv-b.cv-yo{margin-left:18%}.cv-b.cv-yo .cv-bt{color:#FFFDFB}.cv-b.cv-yo .cv-bh{color:rgba(255,253,251,.7);justify-content:flex-end}.cv-b.cv-yo .cv-bh i{display:none}",
      ".cv-entra{animation:cv-entra .75s cubic-bezier(.3,1.2,.5,1) both}",
      "@keyframes cv-entra{from{opacity:0;transform:translateY(46px) scale(.94)}}",
      /* las burbujas ricas (el bento de antes): cada pieza de la tarjeta, una por una */
      ".cv-in .tvb-t{position:relative;inset:auto;width:auto;height:auto;margin:0;border-radius:22px;flex:none;box-sizing:border-box;box-shadow:0 24px 50px -28px rgba(50,30,30,.55),inset 0 0 0 .5px rgba(255,255,255,.7)}",
      ".cv-in .tvb-t.tvb-foto,.cv-in .tvb-t.tvb-galeria,.cv-in .tvb-t.tvb-mapa,.cv-in .tvb-t.bv-marca{aspect-ratio:16/9;min-height:150px}",
      ".cv-in .cv-rica{color:#3E3F3F}",
      ".cv-in .bv-pie b{font-size:22px}.cv-in .bv-pie{padding:34px 14px 12px}.cv-in .bv-pie.con-av{padding-left:84px}",
      /* abajo: la píldora del chat, con lugar para Alma a su derecha */
      ".cv-pie{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + var(--cv-tecl));z-index:5;display:flex;justify-content:flex-end;padding:0 calc(var(--cv-r) + 22px) 12px 14px;margin:0;pointer-events:none}",
      ".cv-pil{position:relative;flex:1;min-width:0;max-width:600px;display:flex;align-items:flex-end;min-height:52px;padding:4px 5px;box-sizing:border-box;border-radius:26px;pointer-events:auto;background:rgba(250,248,246,.94);box-shadow:0 18px 40px -22px rgba(40,25,25,.5),inset 0 0 0 .5px rgba(255,255,255,.8)}",
      ".cv-pil .cv-campo,#sa-nav-root .cv-pil .cv-campo{flex:1;min-width:0;height:42px;min-height:42px;margin:0;border:0;outline:0;box-shadow:none;border-radius:0;background:none;padding:11px 6px;box-sizing:border-box;resize:none;font:500 16px/20px Montserrat,system-ui,sans-serif;color:#3E3F3F;-webkit-appearance:none;appearance:none}",
      ".cv-pil .cv-campo::placeholder{color:#8D8784}",
      ".cv-pb{position:relative;flex:none;width:38px;height:42px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;background:none;color:#4A4746;cursor:pointer}",
      ".cv-pb svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
      /* la zona de toque llega a 44 px sin cambiar el dibujo */
      ".cv-pb::after{content:'';position:absolute;inset:-1px -3px}",
      ".cv-pb:active{transform:scale(.9)}.cv-pb.cv-mic{color:" + TONO.acento + "}.cv-pb.cv-mic.cv-mudo{color:#B8B2AD}",
      /* en llamada el micrófono es otro: relleno (está abierto) y tachado en silencio */
      ".cv-mic .cv-tacha{display:none}.cv-pil[data-modo='llamada'] .cv-mic rect{fill:currentColor}.cv-pb.cv-mic.cv-mudo .cv-tacha{display:inline}.cv-pb.cv-mic.cv-mudo rect{fill:none}",
      /* Enviar es la pieza única (SAPiezas.enviar de js/sa-nav.js, Decisión 136 parte 2): aquí solo cuándo se ve. */
      ".cv-env{display:none}",
      /* con texto, Enviar se enciende y la imagen se va para hacer lugar (en el chat lo marca el formulario de sa-nav: form.lleno).
         El micrófono (Nota de voz) y Mejorar se quedan SIEMPRE junto a Enviar; Mejorar, vacío, apagado.
         Decisión 162 (docs/decisiones/162-trio-junto-a-enviar.md) */
      ".cv-pil.cv-lleno .cv-env,form.lleno>.cv-pil .cv-env{display:grid}.cv-pil.cv-lleno .cv-img,form.lleno>.cv-pil .cv-img{display:none}",
      ".cv-pb.cv-mejorar[aria-disabled='true']{opacity:.35;pointer-events:none}.cv-pb.cv-mejorar[aria-busy='true']{opacity:.6;pointer-events:none}",
      ".cv-nuevo{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + var(--cv-tecl) + 84px);z-index:6;transform:translate(-50%,10px);opacity:0;visibility:hidden;border:0;border-radius:18px;padding:8px 14px;cursor:pointer;font:600 12px Montserrat,system-ui,sans-serif;color:#FFFDFB;background:rgba(40,42,42,.86);" +
        "transition:opacity .3s ease,transform .4s cubic-bezier(.3,1.2,.5,1),visibility 0s linear .3s}",
      ".cv-nuevo.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .3s ease,transform .4s cubic-bezier(.3,1.2,.5,1),visibility 0s}",
      "@media (min-width:700px){.cv-in{padding-left:20px;padding-right:20px}.cv-arriba{padding:calc(env(safe-area-inset-top,0px) + 16px) 22px 0}.cv-pie{padding-right:calc(var(--cv-r) + 30px);padding-left:20px;padding-bottom:16px}}",
      /* mientras el chat de voz manda, lo de la llamada de siempre (estado, subtítulos, botones) no se ve */
      "html.cv-on #sa-nav-root .san-ov .san-ov-ui,html.cv-on #sa-nav-root .san-mcap{opacity:0!important;pointer-events:none!important}",
      "html.cv-on .tv-pest{visibility:hidden!important}",
      /* Ajustes del inicio va donde está colgar (arriba a la derecha): en el chat de voz no se ve */
      "html.cv-on .ajustes{opacity:0!important;visibility:hidden!important;pointer-events:none!important}",
      /* ── EL CHAT ESCRITO, VESTIDO CON LAS PIEZAS (Decisión 135; antes era una piel con !important encima, Decisión 127).
         El chat de la roca (js/sa-nav.js, .san-chat) guarda su motor: el hilo de SAChat (Cargar historial, «Visto»,
         Escribiendo con tiempo límite, tarjetas), lo fijado, los adjuntos y la roca a 74 px. Lo que se ve arriba y abajo son
         las piezas de aquí: su cabecera y su píldora vieja se esconden y las nuevas toman su lugar. Se enciende con .cvt.
         Decisión 127 (docs/decisiones/127-la-roca-no-tapa-la-caja-del-chat.md) ── */
      "#sa-nav-root .san-chat.cvt{background:transparent;color:#FFFDFB}",
      "#sa-nav-root .san-chat.cvt>:not(.cv-fondo){position:relative;z-index:1}",
      "#sa-nav-root .san-chat.cvt>.cv-fondo{position:absolute;z-index:0}",
      "#sa-nav-root .san-chat.cvt>header,#sa-nav-root .san-chat.cvt>form.san-pie>.san-pil{display:none}",
      "#sa-nav-root .san-chat.cvt>.cv-arriba{position:relative;z-index:6;flex:none;padding:10px 12px 8px}",
      "#sa-nav-root .san-chat.cvt>form.san-pie{background:transparent;border:0;padding:6px 12px 12px 14px;align-items:flex-end}",
      "#sa-nav-root .san-chat.cvt .san-send{width:var(--cv-r,74px);height:var(--cv-r,74px)}",
      /* Enviar siempre a la vista al final de la píldora del chat escrito (Juan, 18-dic-2026: «Alma tapa el botón de Send»): con
         el cuadro vacío, apagado y sin tocar (a propósito: tocarlo no hace nada); con texto se enciende y la imagen se va (el
         micrófono, ahora Nota de voz, y Mejorar se quedan junto a Enviar: Decisión 162). La píldora sigue siendo la C (cámara · Mensaje… · micrófono · emoji · imagen, Decisión 106): para
         que Enviar quepa, en el teléfono sus botones se angostan un poco (la zona de toque sigue en 44 px con ::after) y
         «Mensaje…» va siempre en un renglón (si no cabe entero, se corta con «…», nunca baja de renglón). La roca queda en su
         lugar junto al cuadro, nunca encima. Decisión 145 (docs/decisiones/145-enviar-siempre-a-la-vista-y-la-roca-en-su-lugar.md) */
      "#sa-nav-root .san-chat.cvt>form>.cv-pil .cv-env{display:grid}#sa-nav-root .san-chat.cvt>form:not(.lleno)>.cv-pil .cv-env{opacity:.35;pointer-events:none}",
      "#sa-nav-root .san-chat.cvt>form:not(.lleno)>.cv-pil .cv-campo{white-space:nowrap;overflow:hidden}#sa-nav-root .san-chat.cvt>form:not(.lleno)>.cv-pil .cv-campo::placeholder{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      /* con Mejorar junto a Enviar (Decisión 162) hay un botón más: en el teléfono van a 28 px (toque de 44 con ::after) y, en
         el más angosto (hasta 340 px), la cámara se aparta: la foto sigue en la imagen (su menú trae Foto, y el iPhone ofrece la cámara) */
      "@media (max-width:430px){#sa-nav-root .san-chat.cvt>form>.cv-pil .cv-pb{width:28px}#sa-nav-root .san-chat.cvt>form>.cv-pil .cv-pb::after{inset:-1px -8px}#sa-nav-root .san-chat.cvt>form>.cv-pil .cv-env{width:36px;height:36px;margin:2px 0}}",
      "@media (max-width:340px){#sa-nav-root .san-chat.cvt>form>.cv-pil .cv-cam{display:none}}",
      /* con texto, en el teléfono, la cámara y el emoji también se apartan (como la imagen): el cuadro tiene lugar para escribir y el trío y Enviar siguen a la vista */
      "@media (max-width:430px){#sa-nav-root .san-chat.cvt>form.lleno>.cv-pil .cv-cam,#sa-nav-root .san-chat.cvt>form.lleno>.cv-pil .cv-emo{display:none}}",
      "@media (max-width:430px){#sa-nav-root .san-chat.cvt>form>.cv-pil .cv-campo{padding-left:4px;padding-right:4px}}",
      /* sin .cvt (Notificaciones o Pendientes encima, o el chat cerrado) las piezas no se ven ni se animan: no salen dobles */
      "#sa-nav-root .san-chat:not(.cvt)>.cv-fondo,#sa-nav-root .san-chat:not(.cvt)>.cv-arriba,#sa-nav-root .san-chat:not(.cvt)>form>.cv-pil{display:none}",
      "#sa-nav-root .san-chat.cvt .san-fijado{width:auto;margin:2px 14px 6px;border:0;border-radius:22px;color:#3E3F3F;" + p.claroLiviano + ";box-shadow:0 18px 40px -26px rgba(40,25,25,.55)}",
      "#sa-nav-root .san-chat.cvt .sa-chat-esferas{background:transparent;border:0}",
      "#sa-nav-root .san-chat.cvt .san-msgs{-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 18px,#000 calc(100% - 12px),transparent);mask-image:linear-gradient(180deg,transparent 0,#000 18px,#000 calc(100% - 12px),transparent)}",
      /* la burbuja del hilo es la de la llamada (la regla de arriba, B); aquí solo su letra y su cabeza: «Alma · 9:05» y «Tú · 9:05» */
      "#sa-nav-root .san-chat.cvt .sa-chat-burbuja{font:500 15px/1.5 Montserrat,system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}",
      "#sa-nav-root .san-chat.cvt .sa-chat-burbuja[data-hora]::after{display:none}",
      B.cab + "{content:'Alma';margin-bottom:6px}",
      "#sa-nav-root .san-chat.cvt .sa-chat-burbuja--otro[data-hora]::before{content:'Alma · ' attr(data-hora)}",
      "#sa-nav-root .san-chat.cvt .sa-chat-burbuja--mia::before{content:'Tú';color:rgba(255,253,251,.7);justify-content:flex-end}",
      "#sa-nav-root .san-chat.cvt .sa-chat-burbuja--mia[data-hora]::before{content:'Tú · ' attr(data-hora)}",
      "#sa-nav-root .san-chat.cvt .sa-chat-sep,#sa-nav-root .san-chat.cvt .sa-chat-visto,#sa-nav-root .san-chat.cvt .sa-chat-hora{color:rgba(255,253,251,.82)}",
      "#sa-nav-root .san-chat.cvt .sa-chat-puntos{" + p.claroLiviano + "}",
      "#sa-nav-root .san-chat.cvt .sa-chat-pildora{color:#FFFDFB;background:rgba(40,42,42,.86)}",
      "#sa-nav-root .san-chat.cvt .san-vacio h3{color:#FFFDFB}#sa-nav-root .san-chat.cvt .san-vacio p{color:rgba(255,253,251,.82)}",
      /* el menú «⋯» y los emojis de sa-nav viven dentro de las piezas (los mueve vestir) */
      "#sa-nav-root .san-chat.cvt .cv-arriba .san-menu3{top:calc(100% - 2px);right:12px}",
      "#sa-nav-root .san-chat.cvt .cv-pil .san-emojis{right:0;bottom:calc(100% + 10px)}",
      /* reducir movimiento: sin nubes, entradas ni pulsos; el freno por pedido se apaga */
      "@media (prefers-reduced-motion:reduce){.cv-nube,.cv-entra,.cv-pt.cv-late .cv-pulso,.cv-bt .cv-cur{animation:none!important}.cv-pt,.cv-nuevo,.cv{transition-duration:.01s!important}.cv-hilo{scroll-snap-type:none}}"
    ].join("\n");
  }

  var IC = {
    colgar: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/></svg>',
    mejorar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4.5l1.6 4.4 4.4 1.6-4.4 1.6L10 16.5l-1.6-4.4-4.4-1.6 4.4-1.6z"/><path d="M17.5 3v4M15.5 5h4M18 15.5v3M16.5 17h3"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/><path class="cv-tacha" d="M4 4l16 16"/></svg>',
    emo: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0"/><circle cx="9.3" cy="10" r=".9" fill="currentColor"/><circle cx="14.7" cy="10" r=".9" fill="currentColor"/></svg>',
    img: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 15.5l-5-5-9 9"/></svg>',
    env: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    atras: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    llamar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    mas: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/></svg>',
    voz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    callada: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
  };

  var S = { cfg: {}, root: null, hilo: null, inn: null, ov: null, mo: null, on: false, llamada: false, estado: "", quien: "alma", tema: null, temaNuevo: false,
    turno: null, manual: false, toca: 0, escritos: [], tarjetaId: "", escribe: null, mudo: false, tecl: 0, rocaPuesta: false, creceT: 0, desde: 0 };
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function apagado() { try { return w.localStorage && w.localStorage.getItem("sa_chatvoz") === "0"; } catch (e) { return false; } }
  function ov() { return d.querySelector("#sa-nav-root .san-ov") || d.querySelector(".san-ov"); }
  function halo() { try { return w.SANav && w.SANav.halo ? w.SANav.halo(S.quien === "claudio" ? "claudio" : "alma") : ""; } catch (e) { return ""; } }
  function tamRoca() { try { var t = w.SANav && w.SANav.tokens && w.SANav.tokens(); return (t && t.tamanos && +t.tamanos.boton) || 74; } catch (e) { return 74; } }

  /* ── LAS PIEZAS (una vez cada una; las usan la llamada del inicio y el chat escrito) ── */
  var NUBES = [["-8%", "16%", 420, 250, "40px", "-16px", 26, 0], ["62%", "44%", 360, 220, "-46px", "18px", 31, -9], ["18%", "76%", 480, 280, "34px", "-22px", 36, -4]];
  function css() { if (!d.getElementById("cv-css")) { var st = el("style"); st.id = "cv-css"; st.textContent = estilos(); (d.head || d.documentElement).appendChild(st); } }
  /* el fondo: el velo y las nubes de Escucha lo que pienso */
  function fondo() {
    css(); var f = el("div", "cv-fondo"); f.setAttribute("aria-hidden", "true");
    f.innerHTML = '<div class="cv-velo"></div><div class="cv-nubes"></div>';
    var nb = f.querySelector(".cv-nubes");
    NUBES.forEach(function (n) {
      var c = el("i", "cv-nube"); c.style.cssText = "left:" + n[0] + ";top:" + n[1] + ";width:" + n[2] + "px;height:" + n[3] + "px;--dx:" + n[4] + ";--dy:" + n[5] + ";--t:" + n[6] + "s;animation-delay:" + n[7] + "s"; nb.appendChild(c);
    });
    return f;
  }
  /* la cabeza: modo «texto» (atrás · Alma y su estado · llamar · «⋯») o «llamada» (la píldora del tema · colgar);
     lugar «voz» (la llamada del inicio) o «chat» (el chat escrito, que en llamada suma el silencio) */
  function cabeza(modo, lugar) {
    css(); var c = el("div", "cv-arriba"); c.setAttribute("data-lugar", lugar || "voz");
    c.innerHTML = '<div class="cv-izq"><button type="button" class="cv-redondo cv-atras" aria-label="Volver al inicio">' + IC.atras + '</button></div>' +
      '<div class="cv-cab"><button type="button" class="cv-pt" aria-label="De qué estamos hablando"><i class="cv-pulso"></i><span class="cv-c"></span><span class="cv-g"><b></b><small></small></span></button></div>' +
      '<div class="cv-der"><button type="button" class="cv-redondo cv-silencio" aria-pressed="false" aria-label="En silencio: Alma te oye y contesta escrito">' + IC.voz + '</button>' +
      '<button type="button" class="cv-redondo cv-llamar" aria-label="Llamar a Alma">' + IC.llamar + '</button>' +
      '<button type="button" class="cv-redondo cv-mas3" aria-label="Más opciones del chat" aria-haspopup="menu">' + IC.mas + '</button>' +
      '<button type="button" class="cv-redondo cv-colgar" aria-label="Colgar">' + IC.colgar + '</button></div>';
    ponModo(c, modo); return c;
  }
  /* el hilo: un solo scroll */
  function hilo() { css(); var h = el("div", "cv-hilo"); h.setAttribute("role", "log"); h.setAttribute("aria-live", "polite"); h.appendChild(el("div", "cv-in")); return h; }
  /* la burbuja: vidrio claro la de Alma, oscura la tuya; su cabeza («Alma · ahora», «Tú · escrito») y su texto */
  function burbujaPieza(yo, cab) {
    css(); var b = el("div", "cv-b" + (yo ? " cv-yo" : "")), h = el("div", "cv-bh");
    if (!yo) { var i = el("i"), hl = halo(); if (hl) i.style.background = hl; h.appendChild(i); }
    h.appendChild(el("span", "", cab)); b.appendChild(h);
    var p = el("p", "cv-bt"); b.appendChild(p);
    return { b: b, p: p };
  }
  /* la píldora: cámara, el campo, emoji, imagen y, junto a Enviar, el micrófono (Nota de voz) y Mejorar (Decisión 162; la
     única fuente de Enviar y del micrófono del chat).
     campo: el de la página si ya tiene uno (el cuadro de sa-nav, con su dictado y su alto); si no, uno propio. */
  function pildora(modo, campo) {
    css(); var p = el("div", "cv-pil");
    p.innerHTML = '<button type="button" class="cv-pb cv-cam" aria-label="Mandarle una foto a Alma">' + IC.cam + '</button>' +
      '<button type="button" class="cv-pb cv-emo" aria-label="Emoji">' + IC.emo + '</button>' +
      '<button type="button" class="cv-pb cv-img" aria-label="Foto o archivo para Alma">' + IC.img + '</button>' +
      '<button type="button" class="cv-pb cv-mic" aria-pressed="true">' + IC.mic + '</button>' +
      '<button type="button" class="cv-pb cv-mejorar" aria-label="Mejorar tu texto" title="Mejorar" aria-disabled="true">' + IC.mejorar + '</button>' +
      (w.SAPiezas && w.SAPiezas.enviarHTML ? w.SAPiezas.enviarHTML("cv-env", false) : '<button type="submit" class="sa-env cv-env" aria-label="Enviar" aria-disabled="true">' + IC.env + '</button>');
    if (!campo) { campo = el("input"); campo.type = "text"; campo.placeholder = "Mensaje…"; campo.setAttribute("aria-label", "Mensaje para Alma"); campo.setAttribute("enterkeyhint", "send"); }
    campo.classList.add("cv-campo"); p.insertBefore(campo, p.querySelector(".cv-emo"));
    ponModo(p, modo); return p;
  }
  /* el modo de una pieza (cabeza o píldora): «texto» o «llamada» */
  function ponModo(n, modo) {
    if (!n) return; modo = modo === "llamada" ? "llamada" : "texto";
    if (n.getAttribute("data-modo") === modo) return;
    n.setAttribute("data-modo", modo);
    var m = n.querySelector(".cv-mic"); if (m) m.setAttribute("aria-label", modo === "llamada" ? "Micrófono de la llamada" : "Nota de voz");
    var c = n.querySelector(".cv-pt .cv-c"); if (c && !c.textContent) c.textContent = modo === "llamada" ? "En llamada" : "Alma · En línea";
  }
  var PIEZAS = { fondo: fondo, cabeza: cabeza, hilo: hilo, burbuja: burbujaPieza, pildora: pildora, modo: ponModo };

  /* ── La capa (la llamada del inicio): las piezas en modo llamada ── */
  function construir() {
    if (S.root) return S.root;
    var r = S.root = el("div", "cv"); r.setAttribute("aria-label", "Chat de voz con Alma");
    r.appendChild(fondo()); r.appendChild(cabeza("llamada", "voz")); r.appendChild(hilo());
    var nuevo = el("button", "cv-nuevo", "Lo nuevo ↓"); nuevo.type = "button"; r.appendChild(nuevo);
    var f = el("form", "cv-pie"); f.setAttribute("autocomplete", "off"); f.appendChild(pildora("llamada")); r.appendChild(f);
    var a = el("input", "cv-arch"); a.type = "file"; a.accept = "image/*,application/pdf"; a.hidden = true; r.appendChild(a);
    S.hilo = r.querySelector(".cv-hilo"); S.inn = r.querySelector(".cv-in");
    r.style.setProperty("--cv-r", tamRoca() + "px");
    enlazar(r); vacio();
    return r;
  }
  function vacio() { S.inn.innerHTML = ""; S.turno = null; S.inn.appendChild(el("p", "cv-vacio", "En llamada con Alma")); }

  function enlazar(r) {
    var pil = r.querySelector(".cv-pil"), campo = pil.querySelector(".cv-campo"), arch = r.querySelector(".cv-arch"), hilo = S.hilo;
    var mej = pil.querySelector(".cv-mejorar"), env = pil.querySelector(".cv-env"), lleno = function () { var y = !!campo.value.trim(); pil.classList.toggle("cv-lleno", y); mej.setAttribute("aria-disabled", y ? "false" : "true"); if (env) env.setAttribute("aria-disabled", y ? "false" : "true"); };
    campo.addEventListener("input", lleno);
    /* Mejorar en la llamada: lo escrito se mejora con Alma y queda en el campo, sin enviarse (SAComp.mejorar, Decisión 162) */
    mej.addEventListener("click", function () {
      comp(function () { w.SAComp.mejorar({ campo: campo, caja: pil, donde: { pagina: "Llamada con Alma", etiqueta: "Mensaje para Alma" }, poner: function (t) { campo.value = t; lleno(); },
        marca: function (on) { mej.setAttribute("aria-busy", on ? "true" : "false"); } }); });
    });
    r.querySelector(".cv-pie").addEventListener("submit", function (e) {
      e.preventDefault(); var t = campo.value.trim(); if (!t) return;
      campo.value = ""; lleno(); escrito(t);
    });
    pil.querySelector(".cv-emo").addEventListener("click", function () { campo.value = (campo.value ? campo.value + " " : "") + "🙂"; lleno(); try { campo.focus(); } catch (e) {} });
    pil.querySelector(".cv-mic").addEventListener("click", function () {
      if (typeof S.cfg.mudo !== "function") return;
      S.mudo = !S.mudo; try { S.cfg.mudo(S.mudo); } catch (e) {}
      var m = pil.querySelector(".cv-mic"); m.classList.toggle("cv-mudo", S.mudo); m.setAttribute("aria-pressed", String(!S.mudo));
      campo.placeholder = S.mudo ? "Micrófono en silencio · Mensaje…" : "Mensaje…";
    });
    /* la cámara y la imagen: el archivo va a Alma por el camino de siempre (SANav.adjuntar) */
    var abrir = function (cam) { if (cam) arch.setAttribute("capture", "environment"); else arch.removeAttribute("capture"); arch.accept = cam ? "image/*" : "image/*,application/pdf"; try { arch.click(); } catch (e) {} };
    pil.querySelector(".cv-cam").addEventListener("click", function () { abrir(true); });
    pil.querySelector(".cv-img").addEventListener("click", function () { abrir(false); });
    arch.addEventListener("change", function () { var f = arch.files && arch.files[0]; arch.value = ""; if (f && w.SANav && w.SANav.adjuntar) w.SANav.adjuntar(f); });
    /* Colgar vuelve al chat escrito con la conversación (Decisión 135; antes, al inicio): SANav.chatAccion("colgar")
       termina la llamada y abre el chat; el hilo de SAChat ya tiene lo que se dijo. Sin esa pieza (sa-nav viejo), el
       Terminar de siempre (almaEnd). */
    r.querySelector(".cv-colgar").addEventListener("click", function () {
      var ya = false; try { ya = !!(w.SANav && w.SANav.chatAccion && w.SANav.chatAccion("colgar")); } catch (e) {}
      if (!ya) { var b = d.querySelector('#sa-nav-root .san-ov [data-a="end"]'); if (b) b.click(); return; }
      termina(); S.rocaPuesta = false;   // la roca ya la llevó sa-nav a su lugar del chat (colgarAlChat suelta el de la llamada)
    });
    r.querySelector(".cv-pt").addEventListener("click", function () { if (S.tema) crecer(S.tema, 2600); });
    r.querySelector(".cv-nuevo").addEventListener("click", function () { S.manual = false; r.querySelector(".cv-nuevo").classList.remove("on"); seguir(); });
    ["touchstart", "wheel", "pointerdown"].forEach(function (n) { hilo.addEventListener(n, function () { S.toca = Date.now(); }, { passive: true }); });
    hilo.addEventListener("scroll", function () {
      var abajo = hilo.scrollHeight - hilo.scrollTop - hilo.clientHeight < 48;
      if (abajo) { S.manual = false; r.querySelector(".cv-nuevo").classList.remove("on"); }
      else if (S.toca && Date.now() - S.toca < 1500) S.manual = true;
    }, { passive: true });
    w.addEventListener("resize", function () { ajustaAlto(); if (S.on) roca(true); });
    if (w.visualViewport) w.visualViewport.addEventListener("resize", teclado);
  }
  /* el teclado: la píldora y el hilo suben con él, y Alma también */
  function teclado() {
    var vv = w.visualViewport; if (!vv || !S.root) return;
    var t = Math.max(0, Math.round(w.innerHeight - vv.height - (vv.offsetTop || 0)));
    if (Math.abs(t - S.tecl) < 4) return;
    S.tecl = t; S.root.style.setProperty("--cv-tecl", t + "px"); ajustaAlto(); if (S.on) { roca(true); seguir(true); }
  }

  /* ── La roca: abajo a la derecha mientras el chat de voz se ve; al colgar vuelve a su lugar con su viaje ── */
  function roca(on) {
    if (!w.SANav || !w.SANav.escena) return;
    if (on) {
      var W = d.documentElement.clientWidth || w.innerWidth || 390, H = w.innerHeight || 844, abajo = seguro() + S.tecl;
      var g = REGLAS.roca(W, H, tamRoca(), abajo, W >= 700 ? 16 : 12);
      try { w.SANav.escena({ x: g.x, y: g.y, s: g.s, libres: ["br"], tema: S.tarjetaId || "" }); S.rocaPuesta = true; } catch (e) {}
    } else if (S.rocaPuesta) { S.rocaPuesta = false; try { w.SANav.escena(null); } catch (e) {} }
  }
  var SEG = -1;
  function seguro() {
    if (SEG >= 0) return SEG;
    var p = el("div"); p.style.cssText = "position:fixed;visibility:hidden;bottom:0;height:0;padding-bottom:env(safe-area-inset-bottom,0px)";
    d.body.appendChild(p); SEG = p.offsetHeight || 0; d.body.removeChild(p); return SEG;
  }

  /* ── ¿Se ve? (la pantalla de la llamada, a la vista) ── */
  var espera = 0;
  function vigilar() {
    var o = ov();
    if (!o) { if (!espera && !S.ov) espera = setTimeout(function () { espera = 0; evaluar(); }, 800); return o; }   // sa-nav aún no armó la pantalla de Alma
    if (o === S.ov) return o;
    if (S.mo) S.mo.disconnect();
    S.ov = o; S.mo = new MutationObserver(evaluar); S.mo.observe(o, { attributes: true, attributeFilter: ["class"] });
    return o;
  }
  function evaluar() {
    var o = vigilar();
    /* Colgó la página (el botón de colgar, tocar la roca o deslizar: sa-nav almaEnd) sin aviso de la llamada: la roca quedó
       quieta en su escena. Pasado el arranque, eso es el fin de la llamada para el chat de voz. */
    if (S.llamada && o && REGLAS.colgo(o.className, Date.now() - S.desde)) { S.llamada = false; terminarEscribe(); }
    var vis = !apagado() && !!o && REGLAS.aLaVista(o.className, S.llamada);
    if (vis && !S.on) mostrar(o); else if (!vis && S.on) esconder();
    texto(o);
  }
  /* ── El chat escrito, vestido con las piezas (Decisión 135) ──
     Encendido mientras la .san-ov está en el chat (y el chat de voz no está apagado). La primera vez arma las piezas dentro
     del .san-chat de sa-nav: el fondo, la cabeza (texto) con el menú «⋯» de sa-nav adentro y la píldora (texto) con el
     cuadro de sa-nav adentro (su dictado, su alto y su envío siguen siendo los de sa-nav). Los botones de las piezas piden
     a sa-nav lo suyo (SANav.chatAccion) y el estado vuelve con el aviso «sa-chat-estado». */
  var CH = { c: null, cab: null, pil: null, e: {} };
  function accion(n, ancla) { try { return !!(w.SANav && w.SANav.chatAccion && w.SANav.chatAccion(n, ancla)); } catch (e) { return false; } }
  /* el compositor compartido (js/sa-compositor.js): lo carga sa-nav la primera vez (SANav.comp) */
  function comp(cb) { if (w.SAComp) { cb(); return; } try { if (w.SANav && w.SANav.comp) w.SANav.comp(cb); } catch (e) {} }
  function vestir(c) {
    if (c.querySelector(":scope>.cv-arriba")) return;
    var hd = c.querySelector(":scope>header"), f = c.querySelector(":scope>form"), campo = f && f.querySelector(".san-in"), send = f && f.querySelector(".san-send");
    if (!hd || !f || !campo) return;
    c.insertBefore(fondo(), c.firstChild);
    var cab = CH.cab = cabeza("texto", "chat"); hd.parentNode.insertBefore(cab, hd);
    var m3 = hd.querySelector(".san-menu3"); if (m3) cab.appendChild(m3);
    var pil = CH.pil = pildora("texto", campo); f.insertBefore(pil, send || f.firstChild);
    var emo = f.querySelector(".san-emojis"); if (emo) pil.appendChild(emo);
    var en = pil.querySelector(".cv-env"); if (en) en.setAttribute("aria-disabled", f.classList.contains("lleno") ? "false" : "true");   // Enviar siempre se ve; sin texto, apagado (Decisión 145)
    var mj = pil.querySelector(".cv-mejorar"); if (mj) mj.setAttribute("aria-disabled", f.classList.contains("lleno") ? "false" : "true");   // Mejorar también (Decisión 162)
    var b = function (sel, n) { var x = cab.querySelector(sel) || pil.querySelector(sel); if (x) x.addEventListener("click", function (e) { e.stopPropagation(); accion(n, x); }); };
    b(".cv-atras", "atras"); b(".cv-llamar", "llamar"); b(".cv-colgar", "colgar"); b(".cv-silencio", "silencio"); b(".cv-mas3", "menu");
    b(".cv-cam", "cam"); b(".cv-mic", "mic"); b(".cv-mejorar", "mejorar"); b(".cv-emo", "emo"); b(".cv-img", "mas");
    try { chatEstado(w.SANav && w.SANav.chatEstado ? w.SANav.chatEstado() : {}); } catch (e) { chatEstado({}); }
  }
  /* el estado del chat (sa-nav, «sa-chat-estado»): la cabeza cambia de modo en la misma pantalla y la píldora con ella */
  function chatEstado(e) {
    CH.e = e || {}; if (!CH.cab) return;
    var k = REGLAS.cabezaChat(CH.e), pt = CH.cab.querySelector(".cv-pt");
    ponModo(CH.cab, k.modo); ponModo(CH.pil, k.modo);
    pt.querySelector(".cv-c").textContent = k.texto; pt.classList.toggle("cv-late", k.late);
    var s = CH.cab.querySelector(".cv-silencio"), mu = !!CH.e.silencio;
    if (s.getAttribute("aria-pressed") !== String(mu)) { s.setAttribute("aria-pressed", String(mu)); s.innerHTML = mu ? IC.callada : IC.voz; s.setAttribute("aria-label", mu ? "Con voz: Alma vuelve a hablar" : "En silencio: Alma te oye y contesta escrito"); }
    var m = CH.pil.querySelector(".cv-mic"), mudo = !!(CH.e.llamada && CH.e.mudo);
    m.classList.toggle("cv-mudo", mudo); m.setAttribute("aria-pressed", String(!mudo));
  }
  w.addEventListener("sa-chat-estado", function (e) { chatEstado((e && e.detail) || {}); });
  function texto(o) {
    var on = !apagado() && !!o && REGLAS.chatEscrito(o.className), h = d.documentElement;
    if (on === h.classList.contains("cvt-on")) return;
    var c = o && o.querySelector(".san-chat");
    if (on && c) { css(); vestir(c); c.style.setProperty("--cv-r", tamRoca() + "px"); }
    if (c) c.classList.toggle("cvt", on && !!CH.cab);
    h.classList.toggle("cvt-on", on && !!CH.cab);
  }
  /* LAS BARRAS QUE NO SE VAN (Juan eligió A en el banco «Inicio con widgets», #1970). Decisión 167 (docs/decisiones/167-pantalla-de-alma.md): al entrar al chat de
     voz, la barra de arriba del inicio (.ini-arriba) se vuelve el encabezado C (.cv-pt) y la de abajo (.tb-barra) la píldora
     del chat (.cv-pil) en su mismo sitio: cada pieza nueva nace con la caja de la vieja y viaja a la suya (FLIP, 420 ms, Web Animations);
     al colgar, el viaje inverso. Con reducir movimiento, solo el fundido de siempre. Sin las barras (otra página), nada. */
  function caja(sel, raiz) { var e = (raiz || d).querySelector(sel), b = e && e.getBoundingClientRect(); return b && b.width && b.height ? { e: e, b: b } : null; }
  /* Con la Web Animations API: no toca style.transition (las barras guardan su fundido de CSS y la física su «none») y un
     viaje nuevo cancela el anterior solo. Primero se mide todo, después se anima (un solo cálculo de página). */
  function viaja(pares) {
    if (RM) return;
    var L = pares.filter(function (p) { return p[0] && p[1] && p[0].animate; }).map(function (p) { return [p[0], p[1], p[0].getBoundingClientRect()]; });
    L.forEach(function (x) {
      var e = x[0], de = x[1], a = x[2]; if (!a.width || !a.height) return;
      var dx = (de.left + de.width / 2) - (a.left + a.width / 2), dy = (de.top + de.height / 2) - (a.top + a.height / 2);
      if (e._viaje) e._viaje.cancel();
      e._viaje = e.animate([{ transform: "translate(" + Math.round(dx) + "px," + Math.round(dy) + "px) scale(" + (de.width / a.width).toFixed(3) + "," + (de.height / a.height).toFixed(3) + ")" }, { transform: "none" }],
        { duration: 420, easing: "cubic-bezier(.22,1,.36,1)", composite: "add" });
    });
  }
  function mostrar(o) {
    var r = construir(), bg = o.querySelector(".san-ov-bg");
    var de = S.on ? null : { a: caja(".ini-arriba"), b: caja(".tb-barra") };   // las barras del inicio, antes de apartarse
    if (r.parentNode !== o) o.insertBefore(r, bg ? bg.nextSibling : o.firstChild);
    S.on = true; d.documentElement.classList.add("cv-on");
    requestAnimationFrame(function () {
      if (!S.on) return;
      r.classList.add("on");
      if (de) viaja([[r.querySelector(".cv-pt"), de.a && de.a.b], [r.querySelector(".cv-pil"), de.b && de.b.b]]);
    });
    roca(true); ajustaAlto(); pintaCab(false); seguir(true);
  }
  function esconder() {
    var de = S.on && S.root ? { a: caja(".cv-pt", S.root), b: caja(".cv-pil", S.root) } : null;   // el encabezado y la píldora, antes de irse
    S.on = false; d.documentElement.classList.remove("cv-on");
    if (de) requestAnimationFrame(function () { if (!S.on) viaja([[d.querySelector(".ini-arriba"), de.a && de.a.b], [d.querySelector(".tb-barra"), de.b && de.b.b]]); });
    if (S.root) S.root.classList.remove("on");
    if (!S.llamada) roca(false);   // con Alma minimizada o en el chat escrito, la roca la pone sa-nav; al colgar, vuelve con su viaje
  }

  /* ── El encabezado C ── */
  function pintaCab(anim) {
    if (!S.root) return;
    var pt = S.root.querySelector(".cv-pt");
    pt.querySelector(".cv-c").textContent = REGLAS.pildora(S.estado, S.tema);
    pt.classList.toggle("cv-late", REGLAS.late(S.estado));
    if (S.temaNuevo && S.tema) { S.temaNuevo = false; if (anim) crecer(S.tema, RM ? 1800 : 3200); }
  }
  function crecer(t, ms) {
    var pt = S.root && S.root.querySelector(".cv-pt"); if (!pt) return;
    pt.querySelector(".cv-g b").textContent = t.titulo; pt.querySelector(".cv-g small").textContent = t.sub || "";
    pt.classList.add("cv-crece"); clearTimeout(S.creceT); S.creceT = setTimeout(function () { pt.classList.remove("cv-crece"); }, ms);
  }

  /* ── El hilo ── */
  function ajustaAlto() { if (S.hilo) S.inn.style.setProperty("--cv-alto", REGLAS.alto(S.hilo.clientHeight) + "px"); }
  function seguir(ya) {
    if (!S.hilo) return;
    if (S.manual) { S.root.querySelector(".cv-nuevo").classList.add("on"); return; }
    try { S.hilo.scrollTo({ top: S.hilo.scrollHeight, behavior: ya || RM ? "auto" : "smooth" }); } catch (e) { S.hilo.scrollTop = S.hilo.scrollHeight; }
  }
  function nuevoTurno() {
    construir(); var v = S.inn.querySelector(".cv-vacio"); if (v) v.remove();
    if (S.turno) S.turno.classList.remove("ultimo");
    var t = el("div", "cv-turno ultimo"); S.inn.appendChild(t); S.turno = t; S.manual = false;
    if (S.root) S.root.querySelector(".cv-nuevo").classList.remove("on");
    ajustaAlto(); return t;
  }
  function entra(b) { if (!RM) b.classList.add("cv-entra"); }
  function burbuja(yo, cab) {
    var x = burbujaPieza(yo, cab); (S.turno || nuevoTurno()).appendChild(x.b); entra(x.b);
    return x;
  }
  /* Alma escribe lo que dice MIENTRAS suena (Decisión 019: lo escrito va con la voz), al ritmo de su voz */
  function terminarEscribe() { var e = S.escribe; S.escribe = null; if (e) { clearTimeout(e.t); e.p.textContent = e.txt; } }
  function escribir(p, txt) {
    terminarEscribe();
    if (RM) { p.textContent = txt; seguir(); return; }
    var nodo = d.createTextNode(""), cur = el("span", "cv-cur"), t0 = Date.now(), dur = REGLAS.duracion(txt), ult = 0;
    p.textContent = ""; p.appendChild(nodo); p.appendChild(cur);
    var e = S.escribe = { p: p, txt: txt, t: 0 };
    (function paso() {
      if (S.escribe !== e) return;
      var n = Math.min(txt.length, Math.round((Date.now() - t0) / dur * txt.length)); nodo.nodeValue = txt.slice(0, n);
      if (n - ult >= 26) { ult = n; seguir(); }
      if (n < txt.length) e.t = setTimeout(paso, 50); else { S.escribe = null; p.textContent = txt; seguir(); }
    })();
  }
  function quienDice() { return S.quien === "claudio" ? "Claudio" : "Alma"; }

  /* lo que dijiste (o escribiste) y lo que dijo Alma */
  function dicho(de, x) {
    x = REGLAS.limpio(x); if (!x) return;
    construir();
    if (de === "yo") {
      var k = REGLAS.eco(S.escritos, x, Date.now()); if (k >= 0) { S.escritos.splice(k, 1); return; }
      terminarEscribe(); nuevoTurno(); var y = burbuja(true, "Tú · dijiste"); y.p.textContent = x; seguir();
      return;
    }
    if (!S.turno) nuevoTurno();
    var a = burbuja(false, quienDice() + " · ahora"); escribir(a.p, x); seguir();
  }
  function escrito(t) {
    construir(); terminarEscribe(); nuevoTurno();
    var y = burbuja(true, "Tú · escrito"); y.p.textContent = t; seguir();
    S.escritos.push({ texto: t, ts: Date.now() }); S.escritos = S.escritos.slice(-6);
    var fue = false; try { fue = typeof S.cfg.texto === "function" ? !!S.cfg.texto(t) : false; } catch (e) {}
    if (!fue) try { w.dispatchEvent(new CustomEvent("sa-alma-decir", { detail: { texto: t } })); } catch (e) {}
  }

  /* las burbujas ricas: las piezas de la tarjeta del tema, una por una (C) */
  function piezas(t) {
    var r = { cuadro: function (c) { try { return S.cfg.cuadro ? S.cfg.cuadro(c, t) : null; } catch (e) { return null; } } };
    try { if (S.cfg.claudio) r.claudio = S.cfg.claudio(t) || null; } catch (e) {}
    var x = null; try { x = w.AlmaBento && w.AlmaBento.piezas ? w.AlmaBento.piezas(t, r) : null; } catch (e) {}
    var L = x ? [x.img].concat((x.info || []).map(function (i) { return i && i.el; })) : [];
    L = L.filter(function (n) { return n && n.nodeType === 1; });
    if (!L.length) {   // sin las piezas (otra página): una burbuja con el título, la línea y los datos
      var b = el("div", "cv-b"), h = el("div", "cv-bh"); h.appendChild(el("i")); h.appendChild(el("span", "", "Alma · " + (NOMBRE[t.tipo] || "Tema"))); b.appendChild(h);
      var tm = REGLAS.tema(t); if (tm) { var p = el("p", "cv-bt"); p.textContent = tm.titulo + (tm.sub ? " · " + tm.sub : ""); b.appendChild(p); }
      (t.datos || []).slice(0, 4).forEach(function (s) { b.appendChild(el("p", "cv-bt", String(s))); });
      L = [b];
    }
    return L;
  }
  function tarjeta(t) {
    if (apagado() || !t || !t.id) return false;
    if (t.clave === "reposo") return true;   // la tarjeta de reposo no es un tema: en el chat de voz no se pinta nada
    if (String(t.id) === S.tarjetaId) return true;
    S.tarjetaId = String(t.id); construir();
    var turno = S.turno || nuevoTurno(), L = piezas(t), i = 0;
    S.tema = REGLAS.tema(t); S.temaNuevo = !!S.tema; pintaCab(true);
    (function sig() {
      if (i >= L.length || S.turno !== turno) return;
      var n = L[i++]; n.classList.add("cv-rica"); turno.appendChild(n); entra(n); seguir();
      if (i < L.length) setTimeout(sig, RM ? 0 : 420);
    })();
    if (S.on) roca(true);   // otro tema: la roca se queda en su esquina (libres ["br"])
    return true;
  }

  /* ── La llamada ── */
  function empieza() {
    if (S.llamada) return;
    S.llamada = true; S.desde = Date.now(); S.tema = null; S.temaNuevo = false; S.tarjetaId = ""; S.escritos = []; S.manual = false; S.mudo = false;
    /* Un solo hilo (Decisión 135, la presidencia del Consejo): la llamada empieza con los últimos turnos del chat (SAChat,
       SANav.chatUltimos), no con un hilo propio que se separa; lo que se diga entra a los dos con los mismos avisos. */
    terminarEscribe(); construir(); vacio(); sembrar();
    var m = S.root.querySelector(".cv-mic"); m.classList.remove("cv-mudo"); m.setAttribute("aria-pressed", "true"); S.root.querySelector(".cv-pil .cv-campo").placeholder = "Mensaje…";
  }
  function sembrar() {
    var L = []; try { L = w.SANav && w.SANav.chatUltimos ? w.SANav.chatUltimos(6) || [] : []; } catch (e) { L = []; }
    L.forEach(function (m) {
      var t = REGLAS.limpio(m && m.texto); if (!t) return;
      if (m.de === "yo" || !S.turno) nuevoTurno();
      var x = burbujaPieza(m.de === "yo", (m.de === "yo" ? "Tú" : "Alma") + (m.hora ? " · " + m.hora : "")); x.p.textContent = t; S.turno.appendChild(x.b);
    });
    if (S.turno) { var v = S.inn.querySelector(".cv-vacio"); if (v) v.remove(); }
  }
  function termina() { if (!S.llamada) return; S.llamada = false; terminarEscribe(); evaluar(); }
  function status(x) {
    x = String(x || "");
    if (/^Conectando/.test(x)) S.quien = /Claudio/.test(x) ? "claudio" : "alma";
    if (/Claudio habla/.test(x)) S.quien = "claudio"; else if (/Alma habla/.test(x)) S.quien = "alma";
    if (/^Llamada terminada$/.test(x)) { S.estado = x; pintaCab(false); return; }
    empieza(); S.estado = x; pintaCab(true); evaluar();
  }
  /* Envuelve los avisos de la llamada (alma/inicio.html, vozNativa().start): sa-nav los recibe igual y el chat de voz los ve */
  function envolver(h) {
    if (!h || h._cv) return h;
    var x = {
      _cv: true,
      status: function (s) { try { h.status(s); } finally { try { status(s); } catch (e) {} } },
      message: function (src, t, op) { try { h.message(src, t, op); } finally { try { if (S.llamada || src !== "ai") { empieza(); dicho(src === "ai" ? "alma" : "yo", t); evaluar(); } } catch (e) {} } },
      karaoke: function (e) { if (h.karaoke) h.karaoke(e); },
      ended: function () { try { h.ended(); } finally { try { termina(); } catch (e) {} } },
      error: function (m) { try { h.error(m); } finally { try { termina(); } catch (e) {} } }
    };
    vigilar();
    return x;
  }

  w.AlmaChatVoz = {
    iniciar: function (cfg) { S.cfg = Object.assign(S.cfg, cfg || {}); vigilar(); evaluar(); return w.AlmaChatVoz; },
    envolver: envolver,
    /* lo de la app (AlmaVoz.evento): la tarjeta del tema llega por aquí; lo demás ya viene por envolver */
    evento: function (e) { if (e && e.tipo === "tarjeta" && e.tarjeta && S.llamada) tarjeta(e.tarjeta); },
    tarjeta: function (t) { return S.llamada ? tarjeta(t) : false; },
    /* ¿el chat de voz se encarga de la llamada? (entonces el tablero y el bento vivo no se pintan) */
    manda: function () { return S.llamada && !apagado(); },
    activo: function () { return S.on; },
    reglas: REGLAS,
    estilos: estilos,
    /* las piezas (Decisión 135): una vez cada una; las usan la llamada y el chat escrito */
    piezas: PIEZAS,
    /* para las pruebas y las capturas: el estado */
    estado: function () { return { on: S.on, llamada: S.llamada, estado: S.estado, tema: S.tema, turnos: S.inn ? S.inn.querySelectorAll(".cv-turno").length : 0 }; }
  };
  w.addEventListener("sa-voz-tarjeta", function (e) { var x = (e && e.detail) || {}; if (x.tarjeta && S.llamada) tarjeta(x.tarjeta); });
})(window, document);
