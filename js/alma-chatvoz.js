/* ── El chat con Alma: UNA pantalla, dos estados, voz y texto (Decisión 230) ───────────────────────────────────────────────
   Nació como el Chat de voz (Juan, 17-dic-2026; prueba pjmxs2ugpw668: «C · Píldora y burbujas»; Decisión 106), el escrito fue su
   réplica (Decisión 135) y desde el 28-dic-2026 son la misma: «que el chat de voz y el chat de texto se vean exactamente igual».
   · La pantalla es el .san-chat de sa-nav, vestido una vez con las piezas (vestir). El hilo, el cuadro, los adjuntos y el borrador
     son los de ese chat (SAChat, op:<correo>) en los dos estados. Lo único que cambia es el modo de la cabeza y la píldora
     (pintaEstado): en texto, llamar y «⋯»; en voz, silencio y colgar. No le des a la voz otra capa, otro hilo ni otra burbuja.
   · El fondo es el del inicio, velado, y las burbujas son las de Escucha lo que pienso: vidrio claro las de Alma, oscuras las
     tuyas. Una sola fuente: AlmaPiensa.piel (nadie copia los colores).
   · Alma (la roca de siempre, la de SANav: una sola) va abajo a la derecha, junto al cuadro, en el mismo lugar en los dos.
   · El micrófono: en texto, un toque empieza la voz aquí mismo y mantenerlo graba una Nota de voz (Decisión 162); en voz,
     silencia tu micrófono. Colgar deja la pantalla en texto con el hilo intacto; «atrás» vuelve al inicio.
   · Freno por pedido (el scroll de Shorts que pidió Juan con su reel): cada pedido y sus respuestas son un tramo; el último
     llena la pantalla, así lo viejo sube y se esconde. Los tramos se miden (medir, REGLAS.tramos) en áreas aparte y no tocan los
     mensajes. Dentro de un tramo largo se desliza libre. Con «reducir movimiento», sin freno ni animaciones.
   · Arriba, el encabezado C: una píldora chica («Te escucho», «Alma habla», el tema o «Alma · En línea») que crece al cambiar de
     tema y se vuelve a encoger; tocarla la vuelve a abrir.
   · Lo que Alma dice en voz se escribe a su ritmo. El bento de la llamada entra como burbujas ricas (AlmaBento.piezas), una por
     una; mientras tanto, el tablero y el bento vivo no se pintan (alma/inicio.html, AlmaTarjeta).
   · Un tema de la lista de Chats se ve aquí mismo con su propio hilo (ponHilo; js/alma-chat-tema.js).
   · Se ve con la llamada a la vista o con el chat abierto; con Alma minimizada o una hoja encima, se esconde y vuelve igual.
     Apagarlo (el tablero y el chat de antes): localStorage sa_chatvoz = "0".
   Decisión 106 (docs/decisiones/106-chat-de-voz.md)
   Decisión 135 (docs/decisiones/135-el-chat-escrito-es-replica-del-chat-de-voz.md)
   Decisión 230 (docs/decisiones/230-un-solo-chat.md)
   API: AlmaChatVoz.iniciar(cfg) (cfg se suma: { mudo(on), cuadro(c, t), claudio(t) }) · envolver(h) (los avisos de la llamada:
        status, message, ended, error) · evento(e) (AlmaVoz.evento de la app) · tarjeta(t) → bool (true: se pinta aquí) · manda()
        · activo() · aVoz() · colgar() · notaDeVoz() · hilo(nodo, cab, alSoltar) · cabeza(cab) · estado() · reglas (las puras, para
        .github/chat-voz.js) · estilos() · piezas { fondo(), cabeza(modo), pildora(modo, campo), modo(nodo, modo) } */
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
    /* la píldora chica: conectando, en pausa o en silencio mandan; si no, el tema; sin tema, lo que pasa («Te escucho», «Alma habla») */
    pildora: function (estado, tema) {
      estado = String(estado || "");
      if (/^Conectando|^En pausa|en silencio$|^Llamada terminada|^No pude/.test(estado)) return estado;
      if (tema && tema.corto) return tema.corto;
      return estado || "En llamada";
    },
    /* lo que pasa en la llamada, igual si empezó en el inicio o desde el chat: el silencio que dice sa-nav, tu micrófono o lo último de la llamada */
    dice: function (e, estado, mudo) {
      e = e || {}; if (/en silencio$/.test(String(e.estado || ""))) return e.estado;
      if (e.silencio) return "En llamada · en silencio";
      return mudo ? "Micrófono en silencio" : String(estado || e.estado || "");
    },
    /* ¿estamos en voz? la llamada que vimos empezar o la que dice sa-nav dentro del chat */
    hablando: function (llamada, e) { return !!(llamada || (e && e.llamada)); },
    /* los tramos del freno: L = los mensajes del hilo { yo, y, a }, H = el alto a la vista. Un tramo por pedido (los tuyos seguidos
       son uno) y lo de antes del primero; hueco: lo que le falta al último para llenar la pantalla. */
    tramos: function (L, H) {
      var T = [], fin = 0;
      L.forEach(function (m, i) { if (m.yo && !(i && L[i - 1].yo)) T.push({ y: m.y }); fin = Math.max(fin, m.y + m.a); });
      var hay = T.length; if (L.length && (!T.length || T[0].y > L[0].y)) T.unshift({ y: L[0].y });
      var hueco = hay ? Math.max(0, REGLAS.alto(H) - (fin - T[T.length - 1].y)) : 0;
      T.forEach(function (t, i) { t.a = (i + 1 < T.length ? T[i + 1].y : fin + hueco) - t.y; });
      return { tramos: T, hueco: hueco };
    },
    /* ¿el pulso late? cuando Alma (o Claudio) habla o se conecta */
    late: function (estado) { return /habla|^Conectando/.test(String(estado || "")); },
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
      if (e.llamada) return { modo: "llamada", texto: String(e.estado || "") || "En llamada", late: REGLAS.late(e.estado) };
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
  /* El hilo es UNO y la burbuja es UNA: los de SAChat, en voz y en texto (Decisión 230). */
  var H = "#sa-nav-root .san-chat.cvt .san-msgs", B = H + " .sa-chat-burbuja";
  function estilos() {
    var p = piel();
    return [
      /* UNA PANTALLA, DOS ESTADOS (Decisión 230): la pantalla es el .san-chat de sa-nav, vestido una vez (.cvt) y a la vista con
         .cv-ve, en voz y en texto. No hay otra capa ni otro hilo: lo que cambia entre los dos es data-modo de las piezas. */
      "#sa-nav-root .san-chat.cvt{--cv-tecl:0px;--cv-r:74px;background:transparent;color:#FFFDFB;font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;isolation:isolate;transform:none;opacity:0;visibility:hidden;pointer-events:none;" +
        "padding-bottom:calc(env(safe-area-inset-bottom,0px) + var(--cv-tecl));transition:opacity .45s ease,visibility 0s linear .45s}",
      "#sa-nav-root .san-chat.cvt.cv-ve{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .45s ease,visibility 0s}",
      "#sa-nav-root .san-chat.cvt:not(.cv-ve) .cv-nube{animation:none}",
      /* LAS PIEZAS (AlmaChatVoz.piezas): una sola regla para cada una, en las dos pantallas */
      ".cv-fondo{position:absolute;inset:0;overflow:hidden;pointer-events:none}",
      ".cv-velo{position:absolute;inset:0;" + p.velo + "}",
      ".cv-nubes{position:absolute;inset:-12%;pointer-events:none;overflow:hidden}",
      ".cv-nube{" + p.nube + ";opacity:.42;animation:cv-deriva var(--t) ease-in-out infinite}",
      "@keyframes cv-deriva{50%{transform:translate3d(var(--dx),var(--dy),0) scale(1.06)}}",
      /* la cabeza: a la izquierda atrás (en el chat), al centro la píldora, a la derecha llamar y «⋯» (texto) o silencio y
         colgar (llamada). Las dos orillas miden lo mismo: la píldora queda al centro. */
      ".cv-arriba{position:relative;z-index:6;flex:none;display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:10px;padding:12px 14px 4px;box-sizing:border-box}",
      /* con el botón de Expandir son tres círculos: la píldora se queda con lo que sobra, sin apretarse */
      ".cv-arriba[data-modo='llamada']:has(.cv-expande){grid-template-columns:auto 1fr auto}",
      ".cv-izq,.cv-der{display:flex;gap:8px;min-width:0}.cv-izq{justify-self:start}.cv-der{justify-self:end}",
      ".cv-cab{min-width:0;display:flex;justify-content:center}",
      ".cv-pt{position:relative;max-width:210px;min-height:36px;border:0;border-radius:18px;display:flex;align-items:center;gap:9px;padding:0 15px;overflow:hidden;cursor:pointer;color:#FFFDFB;background:rgba(40,42,42,.86);box-shadow:0 16px 34px -20px rgba(30,20,20,.6);font:inherit;" +
        "transition:max-width .6s cubic-bezier(.3,1.15,.5,1),min-height .6s cubic-bezier(.3,1.15,.5,1),border-radius .6s ease,padding .6s ease}",
      ".cv-pulso{flex:none;width:9px;height:9px;border-radius:50%;background:" + TONO.acento + "}",
      ".cv-pt.cv-late .cv-pulso{animation:cv-ahora 1.6s ease-out infinite}",
      "@keyframes cv-ahora{0%{box-shadow:0 0 0 0 rgba(233,130,106,.6)}100%{box-shadow:0 0 0 9px rgba(233,130,106,0)}}",
      ".cv-c{min-width:0;font:600 12.5px Montserrat,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-g{display:none;min-width:0;text-align:left}",
      ".cv-g b{display:block;font:500 17px/1.25 var(--letra-alma,Montserrat,sans-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-g small{display:block;margin-top:3px;font:500 11.5px Montserrat,system-ui,sans-serif;color:rgba(255,253,251,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-pt.cv-crece{max-width:330px;min-height:70px;border-radius:28px;padding:0 20px}",
      ".cv-pt.cv-crece .cv-c{display:none}.cv-pt.cv-crece .cv-g{display:block;animation:cv-linea .5s ease both .15s}",
      ".cv-pt.cv-tm{min-height:44px;border-radius:22px;max-width:240px}.cv-pt.cv-tm .cv-g{display:block}.cv-pt.cv-tm .cv-c{display:none}.cv-pt.cv-tm .cv-g b{font:600 13px/1.2 Montserrat,system-ui,sans-serif}.cv-pt.cv-tm .cv-g small:empty{display:none}",
      /* el hilo de un tema: el mismo sitio y la misma piel; lo del chat de siempre espera debajo, y ahí solo se escribe */
      "#sa-nav-root .san-chat.cvt.con-tema>.san-msgs:not(.cv-hilo-tema),#sa-nav-root .san-chat.cvt.con-tema>.san-esferas,#sa-nav-root .san-chat.cvt.con-tema>.san-fijado,#sa-nav-root .san-chat.cvt.con-tema>.san-vacio,#sa-nav-root .san-chat.cvt.con-tema>.san-adj,#sa-nav-root .san-chat.cvt.con-tema .cv-mas3,#sa-nav-root .san-chat.cvt.con-tema .cv-cam,#sa-nav-root .san-chat.cvt.con-tema .cv-img{display:none!important}",
      "#sa-nav-root .san-chat.cvt.sin-caja>form.san-pie .cv-pil{visibility:hidden}",
      B + "--otro[data-quien][data-hora]::before{content:attr(data-quien) ' · ' attr(data-hora)}",
      "@keyframes cv-linea{from{opacity:0;transform:translateY(9px)}}",
      ".cv-redondo{flex:none;width:44px;height:44px;transition:transform .35s " + TONO.resorte + ";border:0;padding:0;border-radius:50%;display:none;place-items:center;cursor:pointer;color:#FFFDFB;background:rgba(46,48,48,.8);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.18)}",
      ".cv-redondo:active{transform:scale(.92);transition-duration:.08s}.cv-redondo svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}",
      ".cv-colgar{color:" + TONO.acento + "}.cv-colgar svg{width:19px;height:19px;fill:currentColor;stroke:none;transform:rotate(135deg)}.cv-llamar svg{fill:currentColor;stroke:none}",
      ".cv-silencio[aria-pressed='true']{color:" + TONO.acentoClaro + "}",
      /* los dos círculos de la derecha son los mismos en los dos estados: en texto, llamar y «⋯»; en voz, silencio y colgar */
      ".cv-atras,.cv-arriba[data-modo='texto'] .cv-llamar,.cv-arriba[data-modo='texto'] .cv-mas3,.cv-arriba[data-modo='llamada'] .cv-colgar,.cv-arriba[data-modo='llamada'] .cv-silencio,.cv-arriba[data-modo='llamada'] .cv-expande{display:grid}",
      ".cv-arriba[data-modo='texto'] .cv-expande{display:none!important}",
      /* el hilo (.san-msgs, el de SAChat): un solo scroll; lo viejo sube y se esconde debajo del encabezado */
      H + "{position:relative;flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;gap:10px;padding:34px max(14px,calc((100% - 612px)/2)) 16px;box-sizing:border-box;" +
        "scroll-snap-type:y mandatory;scroll-padding-top:48px;-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 40px,#000 calc(100% - 12px),transparent);mask-image:linear-gradient(180deg,transparent 0,#000 40px,#000 calc(100% - 12px),transparent)}",
      /* el freno por pedido (Shorts): cada pedido y sus respuestas son un tramo que se detiene al volver atrás. Los tramos se
         miden (frenos) y no tocan los mensajes de SAChat; el último llena la pantalla (--cv-hueco) */
      ".cv-frenos{position:absolute;left:0;top:0;width:1px;height:0;pointer-events:none}",
      ".cv-freno{position:absolute;left:0;width:1px;scroll-snap-align:start;scroll-snap-stop:always}",
      H + "::after{content:'';flex:none;height:var(--cv-hueco,0px);margin-top:-10px}",
      /* las burbujas de Escucha lo que pienso, a todo lo ancho del hilo; las tuyas, un poco a la derecha */
      B + "{" + p.texto + ";" + p.burbuja + ";" + p.claroLiviano + ";margin:0;min-height:0;position:relative;display:block;width:100%;max-width:none;white-space:pre-wrap;overflow-wrap:anywhere}",
      B + "--mia{" + p.yo + "}",
      B + "::before{" + p.cabeza + ";content:'Alma';margin-bottom:6px;min-height:14px;line-height:14px;padding-left:22px}",
      B + "--otro::after," + B + "--otro[data-hora]::after{" + p.punto + ";content:'';position:absolute;float:none;margin:0;left:16px;top:14px;background:var(--cv-halo,#E9826A)}",
      B + "--otro[data-hora]::before{content:'Alma · ' attr(data-hora)}",
      B + "--mia::before{content:'Tú';padding-left:0;color:rgba(255,253,251,.7);justify-content:flex-end}",
      B + "--mia[data-hora]::before{content:'Tú · ' attr(data-hora)}",
      B + "--mia::after," + B + "--mia[data-hora]::after{display:none}",
      H + " .sa-chat-msg--mia{padding-left:18%}",
      H + " .sa-chat-msg,"+ H + " .sa-chat-fila," + H + " .sa-chat-cuerpo{width:100%;max-width:none;box-sizing:border-box}" + H + " .sa-chat-msg--sigue{margin-top:0}",
      /* lo que Alma dice se escribe mientras suena: el resto espera sin ocupar lugar */
      B + " .cv-falta{display:none}" + B + " .cv-cur{" + p.cursor + ";animation:cv-cur 1s steps(2) infinite}",
      "@keyframes cv-cur{50%{opacity:0}}",
      H + ">.sa-chat-msg,.cv-entra{animation:cv-entra .75s cubic-bezier(.3,1.2,.5,1) both}" + H + ">.sa-chat-ya{animation:none}",
      "@keyframes cv-entra{from{opacity:0;transform:translateY(46px) scale(.94)}}",
      /* las burbujas ricas (el bento de antes): cada pieza de la tarjeta, una por una */
      ".cv-ricas .tvb-t{position:relative;inset:auto;width:auto;height:auto;margin:0;border-radius:22px;flex:none;box-sizing:border-box;box-shadow:0 24px 50px -28px rgba(50,30,30,.55),inset 0 0 0 .5px rgba(255,255,255,.7)}",
      ".cv-ricas .tvb-t.tvb-foto,.cv-ricas .tvb-t.tvb-galeria,.cv-ricas .tvb-t.tvb-mapa,.cv-ricas .tvb-t.bv-marca{aspect-ratio:16/9;min-height:150px}",
      ".cv-ricas{display:flex;flex-direction:column;gap:10px;width:100%}.cv-ricas .cv-rica{color:#3E3F3F}",
      ".cv-ricas .bv-pie b{font-size:19px}.cv-ricas .bv-pie{padding:34px 14px 12px}.cv-ricas .bv-pie.con-av{padding-left:84px}",
      /* abajo: la píldora del chat, con lugar para Alma a su derecha (.san-send: su lugar y su zona de toque en texto) */
      "#sa-nav-root .san-chat.cvt>form.san-pie{flex:none;display:flex;justify-content:flex-end;align-items:flex-end;gap:10px;background:transparent;border:0;padding:0 12px 12px 14px;margin:0}",
      "#sa-nav-root .san-chat.cvt .san-send{flex:none;width:var(--cv-r);height:var(--cv-r)}",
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
      "#sa-nav-root .san-chat.cvt>.cv-nuevo{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + var(--cv-tecl) + 96px);z-index:6;transform:translate(-50%,10px);opacity:0;visibility:hidden;border:0;border-radius:18px;padding:8px 14px;cursor:pointer;font:600 12px Montserrat,system-ui,sans-serif;color:#FFFDFB;background:rgba(40,42,42,.86);" +
        "transition:opacity .3s ease,transform .4s cubic-bezier(.3,1.2,.5,1),visibility 0s linear .3s}",
      "#sa-nav-root .san-chat.cvt>.cv-nuevo.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .3s ease,transform .4s cubic-bezier(.3,1.2,.5,1),visibility 0s}",
      /* escribiendo dentro de una tarjeta del hilo, «Lo nuevo» se aparta: tapaba el campo y su botón */
      "#sa-nav-root .san-chat.cvt:has(.san-msgs :is(input,textarea,select):focus)>.cv-nuevo.on{opacity:0;visibility:hidden}",
      "@media (min-width:700px){" + H + "{padding-left:max(20px,calc((100% - 600px)/2));padding-right:max(20px,calc((100% - 600px)/2))}.cv-arriba{padding:16px 22px 4px}#sa-nav-root .san-chat.cvt>form.san-pie{gap:14px;padding:0 16px 16px 20px}}",
      /* mientras el chat de voz manda, lo de la llamada de siempre (estado, subtítulos, botones) no se ve */
      "html.cv-on #sa-nav-root .san-ov .san-ov-ui,html.cv-on #sa-nav-root .san-mcap{opacity:0!important;pointer-events:none!important}",
      "html.cv-on .tv-pest{visibility:hidden!important}",
      /* en voz la roca se toca y se arrastra (sus gestos son de sa-nav): va encima de la pantalla */
      "html.cv-on #sa-nav-root .san-ov .san-rock{z-index:3}",
      /* Ajustes del inicio va donde está colgar (arriba a la derecha): en el chat de voz no se ve */
      "html.cv-on .ajustes{opacity:0!important;visibility:hidden!important;pointer-events:none!important}",
      /* ── LO DE SA-NAV DENTRO DE LA PANTALLA ── El motor sigue siendo el suyo (SAChat: Cargar historial, Escribiendo con tiempo
         límite, tarjetas; lo fijado, los adjuntos y la roca a 74 px); su cabecera y su píldora de antes no se ven aquí.
         Decisión 135 y Decisión 127 (docs/decisiones/127-la-roca-no-tapa-la-caja-del-chat.md) ── */
      "#sa-nav-root .san-chat.cvt>:not(.cv-fondo):not(.cv-nuevo){position:relative;z-index:1}#sa-nav-root .san-chat.cvt>.cv-arriba{z-index:6}",
      "#sa-nav-root .san-chat.cvt>.cv-fondo{position:absolute;z-index:0}",
      "#sa-nav-root .san-chat.cvt>header,#sa-nav-root .san-chat.cvt>form.san-pie>.san-pil{display:none}",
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
      "#sa-nav-root .san-chat.cvt .san-fijado{width:auto;margin:2px 14px 6px;border:0;border-radius:22px;color:#3E3F3F;" + p.claroLiviano + ";box-shadow:0 18px 40px -26px rgba(40,25,25,.55)}",
      "#sa-nav-root .san-chat.cvt .sa-chat-esferas{background:transparent;border:0}",
      /* como en el Chat de voz: sin «Visto», y el día solo cuando cargas el historial (ahí sí hace falta) */
      H + " .sa-chat-visto," + H + ":not(.sa-chat-hilo--historial) .sa-chat-sep{display:none}",
      H + " .sa-chat-sep," + H + " .sa-chat-hora{color:rgba(255,253,251,.82)}",
      "#sa-nav-root .san-chat.cvt .sa-chat-puntos{" + p.claroLiviano + "}",
      "#sa-nav-root .san-chat.cvt .sa-chat-pildora{color:#FFFDFB;background:rgba(40,42,42,.86)}",
      "#sa-nav-root .san-chat.cvt .san-vacio h3{color:#FFFDFB}#sa-nav-root .san-chat.cvt .san-vacio p{color:rgba(255,253,251,.82)}",
      /* el menú «⋯» y los emojis de sa-nav viven dentro de las piezas (los mueve vestir) */
      "#sa-nav-root .san-chat.cvt .cv-arriba .san-menu3{top:calc(100% - 2px);right:12px}",
      "#sa-nav-root .san-chat.cvt .cv-pil .san-emojis{right:0;bottom:calc(100% + 10px)}",
      /* reducir movimiento: sin nubes, entradas ni pulsos; el freno por pedido se apaga */
      "@media (prefers-reduced-motion:reduce){.cv-nube,.cv-entra," + H + ">.sa-chat-msg,.cv-pt.cv-late .cv-pulso,.cv-cur{animation:none!important}.cv-pt,.cv-nuevo,#sa-nav-root .san-chat.cvt{transition-duration:.01s!important}" + H + "{scroll-snap-type:none}}"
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

  var S = { cfg: {}, c: null, msgs: null, base: null, cabTema: null, soltar: null, cab: null, pil: null, ov: null, mo: null, on: false, voz: false, llamada: false, estado: "", quien: "alma", e: {}, tema: null, temaNuevo: false,
    manual: false, toca: 0, tarjetaId: "", ricas: [], dice: "", escribe: null, mudo: false, tecl: 0, rocaPuesta: false, creceT: 0, desde: 0, frenos: "", raf: 0 };
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function apagado() { try { return w.localStorage && w.localStorage.getItem("sa_chatvoz") === "0"; } catch (e) { return false; } }
  function ov() { return d.querySelector("#sa-nav-root .san-ov") || d.querySelector(".san-ov"); }
  function halo() { try { return w.SANav && w.SANav.halo ? w.SANav.halo(S.quien === "claudio" ? "claudio" : "alma") : ""; } catch (e) { return ""; } }
  function tamRoca() { try { var t = w.SANav && w.SANav.tokens && w.SANav.tokens(); return (t && t.tamanos && +t.tamanos.boton) || 74; } catch (e) { return 74; } }

  /* ── LAS PIEZAS (una vez cada una: la pantalla es una) ── */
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
  /* la cabeza: modo «texto» (atrás · Alma y su estado · llamar · «⋯») o «llamada» (atrás · la píldora del tema · silencio ·
     colgar). Los mismos lugares en los dos: solo cambia el dibujo de los dos círculos de la derecha */
  function cabeza(modo) {
    css(); var c = el("div", "cv-arriba");
    c.innerHTML = '<div class="cv-izq"><button type="button" class="cv-redondo cv-atras" aria-label="Volver al inicio">' + IC.atras + '</button></div>' +
      '<div class="cv-cab"><button type="button" class="cv-pt" aria-label="De qué estamos hablando"><i class="cv-pulso"></i><span class="cv-c"></span><span class="cv-g"><b></b><small></small></span></button></div>' +
      '<div class="cv-der"><button type="button" class="cv-redondo cv-silencio" aria-pressed="false" aria-label="En silencio: Alma te oye y contesta escrito">' + IC.voz + '</button>' +
      '<button type="button" class="cv-redondo cv-llamar" aria-label="Llamar a Alma">' + IC.llamar + '</button>' +
      '<button type="button" class="cv-redondo cv-mas3" aria-label="Más opciones del chat" aria-haspopup="menu">' + IC.mas + '</button>' +
      '<button type="button" class="cv-redondo cv-colgar" aria-label="Colgar">' + IC.colgar + '</button></div>';
    ponModo(c, modo); return c;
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
    var m = n.querySelector(".cv-mic"); if (m) m.setAttribute("aria-label", modo === "llamada" ? "Micrófono de la llamada" : "Hablar con Alma aquí mismo. Mantén presionado para una nota de voz");
    var a = n.querySelector(".cv-atras"); if (a) a.setAttribute("aria-label", modo === "llamada" ? "Colgar y volver al inicio" : "Volver al inicio");
    var c = n.querySelector(".cv-pt .cv-c"); if (c && !c.textContent) c.textContent = modo === "llamada" ? "En llamada" : "Alma · En línea";
  }
  var PIEZAS = { fondo: fondo, cabeza: cabeza, pildora: pildora, modo: ponModo };

  /* ── LA PANTALLA (Decisión 230): el .san-chat de sa-nav, vestido UNA vez con las piezas y para siempre ──
     Voz y texto son dos estados de esta misma pantalla: el mismo fondo, el mismo hilo (el de SAChat, op:<correo>), el mismo
     cuadro (.san-in: el borrador sigue al pasar de uno a otro), la misma píldora y Alma en el mismo lugar. Los botones piden
     a sa-nav lo suyo (SANav.chatAccion) y el estado vuelve con el aviso «sa-chat-estado». */
  function accion(n, ancla) { try { return !!(w.SANav && w.SANav.chatAccion && w.SANav.chatAccion(n, ancla)); } catch (e) { return false; } }
  function enChat() { return !!S.ov && REGLAS.chatEscrito(S.ov.className); }
  function hablando() { return REGLAS.hablando(S.llamada, S.e); }
  function vestir(o) {
    var c = o && o.querySelector(".san-chat"); if (!c) return false;
    if (S.c === c) return true;
    var hd = c.querySelector(":scope>header"), f = c.querySelector(":scope>form"), campo = f && f.querySelector(".san-in"), send = f && f.querySelector(".san-send"), msgs = c.querySelector(".san-msgs");
    if (!hd || !f || !campo || !msgs) return false;
    css(); S.c = c; S.msgs = S.base = msgs;
    c.insertBefore(fondo(), c.firstChild);
    var cab = S.cab = cabeza("texto"); hd.parentNode.insertBefore(cab, hd);
    var m3 = hd.querySelector(".san-menu3"); if (m3) cab.appendChild(m3);
    /* Expandir a Alma (Decisión 227): su botón lo da js/alma-expandida.js; aquí solo va su lugar, antes de colgar y solo en voz */
    try { if (w.AlmaExpandida && w.AlmaExpandida.boton) { var ex = w.AlmaExpandida.boton(); ex.classList.add("cv-expande"); cab.querySelector(".cv-der").insertBefore(ex, cab.querySelector(".cv-silencio")); } } catch (e) { console.error(e); }
    var pil = S.pil = pildora("texto", campo); f.insertBefore(pil, send || f.firstChild);
    var emo = f.querySelector(".san-emojis"); if (emo) pil.appendChild(emo);
    /* Enviar y Mejorar siempre se ven; sin texto, apagados (Decisión 145 y Decisión 162) */
    [".cv-env", ".cv-mejorar"].forEach(function (q) { var x = pil.querySelector(q); if (x) x.setAttribute("aria-disabled", f.classList.contains("lleno") ? "false" : "true"); });
    var nuevo = el("button", "cv-nuevo", "Lo nuevo ↓"); nuevo.type = "button"; c.appendChild(nuevo);
    msgs.setAttribute("role", "log"); msgs.setAttribute("aria-live", "polite"); msgs.setAttribute("aria-relevant", "additions");
    c.style.setProperty("--cv-r", tamRoca() + "px"); var hl = halo(); if (hl) c.style.setProperty("--cv-halo", hl);
    c.classList.add("cvt");
    enlazar(c, cab, pil, msgs, nuevo);
    if (w.AlmaChat && w.AlmaChat.campo) w.AlmaChat.campo(campo, f);   // el borrador que no se pierde
    estado({}, false); medir();
    return true;
  }
  function enlazar(c, cab, pil, msgs, nuevo) {
    var b = function (sel, fn) { var x = cab.querySelector(sel) || pil.querySelector(sel); if (x) x.addEventListener("click", function (e) { e.stopPropagation(); fn(x); }); };
    b(".cv-atras", function () { accion("atras"); });
    b(".cv-llamar", aVoz); b(".cv-colgar", colgar);
    b(".cv-silencio", function () { accion("silencio"); }); b(".cv-mas3", function () { accion("menu"); });
    b(".cv-cam", function () { accion("cam"); }); b(".cv-emo", function () { accion("emo"); }); b(".cv-mejorar", function () { accion("mejorar"); });
    b(".cv-img", function (x) { if (!(w.AlmaChat && w.AlmaChat.caja && w.AlmaChat.caja({}))) accion("mas", x); });
    microfono(pil.querySelector(".cv-mic"));
    cab.querySelector(".cv-pt").addEventListener("click", function () { if (S.tema && hablando()) crecer(S.tema, 2600); });
    nuevo.addEventListener("click", function () { S.manual = false; nuevo.classList.remove("on"); seguir(); });
    escucha(msgs);
    w.addEventListener("resize", function () { medirYa(); if (S.voz) roca(true); });
    if (w.visualViewport) { w.visualViewport.addEventListener("resize", teclado); w.visualViewport.addEventListener("scroll", teclado); }
  }
  /* Un hilo: el de siempre (op:<correo>) o el de un tema de la lista de Chats (js/alma-chat-tema.js). Los dos con el mismo scroll. */
  function escucha(msgs) {
    ["touchstart", "wheel", "pointerdown"].forEach(function (n) { msgs.addEventListener(n, function () { S.toca = Date.now(); }, { passive: true }); });
    msgs.addEventListener("scroll", function () {
      if (S.msgs !== msgs) return;
      if (msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 48) { S.manual = false; S.c.querySelector(".cv-nuevo").classList.remove("on"); }
      else if (S.toca && Date.now() - S.toca < 1500) S.manual = true;
    }, { passive: true });
    /* lo que SAChat pinta: se miden los tramos otra vez, vuelven las burbujas ricas si repintó, y lo que Alma acaba de decir
       en voz se escribe a su ritmo */
    new MutationObserver(function (L) {
      var suyo = L.filter(function (m) { return !(m.target.closest && m.target.closest(".cv-frenos,.cv-escribe")); });
      if (!suyo.length) return;
      suyo.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1 && n.parentNode === msgs) llega(n); }); });
      if (msgs === S.base) ricasVuelven(); medirYa();
    }).observe(msgs, { childList: true, subtree: true });
    if (w.ResizeObserver) new ResizeObserver(medirYa).observe(msgs);
  }
  /* La pantalla enseña otro hilo (n) con su cabeza { quien, titulo }; sin nada, vuelve el de siempre. */
  function ponHilo(n, cab) {
    if (!S.c) return false; var tema = !!(n && n !== S.base);
    terminarEscribe(); S.msgs = n || S.base; S.cabTema = tema ? cab || {} : null; S.frenos = ""; S.manual = false; S.c.querySelector(".cv-nuevo").classList.remove("on");
    if (tema && !n._cv) { n._cv = true; escucha(n); }
    S.c.classList.toggle("con-tema", tema); pintaEstado(false); medirYa(); return true;
  }
  /* El micrófono: en texto, un toque empieza la voz aquí mismo y mantenerlo graba una nota de voz (Decisión 162); en voz,
     silencia el micrófono de la llamada. */
  function microfono(m) {
    var t = 0, largo = false, suelta = function () { clearTimeout(t); t = 0; };
    m.addEventListener("pointerdown", function () { largo = false; suelta(); if (hablando()) return; t = setTimeout(function () { t = 0; largo = true; notaDeVoz(); }, 450); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { m.addEventListener(n, suelta); });
    m.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    m.addEventListener("click", function (e) {
      e.stopPropagation(); if (largo) { largo = false; return; }
      if (!hablando()) { aVoz(); return; }
      if (enChat() && S.e.llamada) { accion("mic"); return; }
      if (typeof S.cfg.mudo !== "function") return;
      S.mudo = !S.mudo; try { S.cfg.mudo(S.mudo); } catch (x) {}
      pintaEstado(false);
    });
  }
  function notaDeVoz() { return !hablando() && accion("mic"); }
  /* De texto a voz, sin salir de la pantalla: la llamada empieza aquí (sa-nav chatLlamada). Si ya hay una, no hace nada. */
  function aVoz() { if (hablando()) return true; deTema(); return accion("llamar"); }
  /* La voz y colgar son del chat de siempre: el tema que estaba abierto se cierra primero. */
  function deTema() { var f = S.soltar; S.soltar = null; if (f) try { f(); } catch (e) { console.error(e); } }
  /* Colgar deja la misma pantalla en texto (Decisión 135). Sin el chat único (sa-nav viejo), el Terminar de siempre. */
  function colgar() {
    if (!accion("colgar")) { var x = d.querySelector('#sa-nav-root .san-ov [data-a="end"]'); if (x) x.click(); return false; }
    S.rocaPuesta = false;   // la roca ya la llevó sa-nav a su lugar del chat, que es el mismo
    termina(); return true;
  }
  /* el teclado: la píldora y el hilo suben con él, y Alma también */
  function teclado() {
    var vv = w.visualViewport; if (!vv || !S.c) return;
    var t = Math.max(0, Math.round(w.innerHeight - vv.height - (vv.offsetTop || 0)));
    if (Math.abs(t - S.tecl) < 4) return;
    S.tecl = t; S.c.style.setProperty("--cv-tecl", t + "px"); medirYa(); if (S.voz) roca(true);
    /* escribiendo la acomoda sa-nav (onResize): si Safari solo corrió la página, no se enteraba y la roca tapaba «Enviar» */
    else requestAnimationFrame(function () { try { w.dispatchEvent(new Event("resize")); } catch (e) {} });
  }

  /* ── La roca: abajo a la derecha mientras el chat de voz se ve; al colgar vuelve a su lugar con su viaje ── */
  function roca(on) {
    if (!w.SANav || !w.SANav.escena) return;
    if (on) {
      /* el mismo lugar que en texto: el de .san-send, junto al cuadro */
      var W = d.documentElement.clientWidth || w.innerWidth || 390, H0 = w.innerHeight || 844, s = S.c && S.c.querySelector(".san-send"), b = s && s.getBoundingClientRect();
      var g = b && b.width ? { x: (b.left + b.width / 2) / W, y: (b.top + b.height / 2) / H0, s: tamRoca() } : REGLAS.roca(W, H0, tamRoca(), S.tecl, W >= 700 ? 16 : 12);
      try { w.SANav.escena({ x: g.x, y: g.y, s: g.s, libres: ["br"], tema: S.tarjetaId || "" }); S.rocaPuesta = true; } catch (e) {}
    } else if (S.rocaPuesta) { S.rocaPuesta = false; try { w.SANav.escena(null); } catch (e) {} }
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
    var enc = !apagado() && !!o, voz = enc && REGLAS.aLaVista(o.className, S.llamada), txt = enc && REGLAS.chatEscrito(o.className);
    if (voz || txt) mostrar(o, voz); else if (S.on) esconder();
  }
  w.addEventListener("sa-chat-estado", function (e) { estado((e && e.detail) || {}, true); });
  /* El estado (sa-nav): si la llamada del chat terminó, la pantalla queda en texto. */
  function estado(e, aviso) {
    S.e = e || {};
    if (aviso && S.llamada && enChat() && !S.e.llamada && Date.now() - S.desde > 1500) { termina(); return; }
    pintaEstado(false);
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
  function mostrar(o, voz) {
    if (!vestir(o)) return;
    var h = d.documentElement, antes = S.on, eraVoz = S.voz;
    S.on = true; S.voz = voz; h.classList.toggle("cv-on", voz); h.classList.add("cvt-on");
    if (!antes) {
      var de = { a: caja(".ini-arriba"), b: caja(".tb-barra") }, r = S.c;   // las barras del inicio, antes de apartarse
      r.classList.add("cv-ve");
      requestAnimationFrame(function () { if (S.on) viaja([[r.querySelector(".cv-pt"), de.a && de.a.b], [r.querySelector(".cv-pil"), de.b && de.b.b]]); });
      S.manual = false; medirYa();
    }
    if (voz && !(antes && eraVoz)) roca(true);
    pintaEstado(false);
  }
  function esconder() {
    deTema();
    var de = { a: caja(".cv-pt", S.c), b: caja(".cv-pil", S.c) };   // el encabezado y la píldora, antes de irse
    S.on = S.voz = false; d.documentElement.classList.remove("cv-on", "cvt-on"); S.c.classList.remove("cv-ve");
    requestAnimationFrame(function () { if (!S.on) viaja([[d.querySelector(".ini-arriba"), de.a && de.a.b], [d.querySelector(".tb-barra"), de.b && de.b.b]]); });
    if (!S.llamada) roca(false);   // con Alma minimizada, la roca la pone sa-nav; al colgar, vuelve con su viaje
  }

  /* ── El encabezado C y el estado de las piezas: una sola función para voz y texto ── */
  function pintaEstado(anim) {
    if (!S.cab) return;
    var ll = hablando(), k = REGLAS.cabezaChat({ llamada: ll, escribe: S.e.escribe, estado: REGLAS.pildora(REGLAS.dice(S.e, S.estado, S.mudo), S.tema) }), pt = S.cab.querySelector(".cv-pt");
    ponModo(S.cab, k.modo); ponModo(S.pil, k.modo);
    var ct = !ll && S.cabTema;   // un tema: quién y, debajo, su título
    pt.classList.toggle("cv-tm", !!ct); pt.querySelector(".cv-c").textContent = ct ? ct.quien + (S.e.escribe || ct.escribe ? " · Escribiendo…" : "") : k.texto;
    if (ct) { pt.querySelector(".cv-g b").textContent = ct.quien; pt.querySelector(".cv-g small").textContent = ct.titulo || ""; pt.setAttribute("aria-label", ct.quien + (ct.titulo ? ". " + ct.titulo : "")); } else pt.setAttribute("aria-label", "De qué estamos hablando");
    pt.classList.toggle("cv-late", ll ? REGLAS.late(S.estado) : k.late);
    var s = S.cab.querySelector(".cv-silencio"), mu = !!S.e.silencio;
    if (s.getAttribute("aria-pressed") !== String(mu)) { s.setAttribute("aria-pressed", String(mu)); s.innerHTML = mu ? IC.callada : IC.voz; s.setAttribute("aria-label", mu ? "Con voz: Alma vuelve a hablar" : "En silencio: Alma te oye y contesta escrito"); }
    var m = S.pil.querySelector(".cv-mic"), mudo = ll && !!(S.e.mudo || S.mudo);
    m.classList.toggle("cv-mudo", mudo); if (ll) m.setAttribute("aria-pressed", String(!mudo)); else m.removeAttribute("aria-pressed");
    if (S.temaNuevo && S.tema) { S.temaNuevo = false; if (anim) crecer(S.tema, RM ? 1800 : 3200); }
  }
  function crecer(t, ms) {
    var pt = S.cab && S.cab.querySelector(".cv-pt"); if (!pt) return;
    pt.querySelector(".cv-g b").textContent = t.titulo; pt.querySelector(".cv-g small").textContent = t.sub || "";
    pt.classList.add("cv-crece"); clearTimeout(S.creceT); S.creceT = setTimeout(function () { pt.classList.remove("cv-crece"); }, ms);
  }

  /* ── El hilo (el de SAChat) ── */
  function seguir(ya) {
    var h = S.msgs; if (!h) return;
    if (S.manual) { S.c.querySelector(".cv-nuevo").classList.add("on"); return; }
    try { h.scrollTo({ top: h.scrollHeight, behavior: ya || RM ? "auto" : "smooth" }); } catch (e) { h.scrollTop = h.scrollHeight; }
  }
  function medirYa() { if (!S.raf) S.raf = requestAnimationFrame(function () { S.raf = 0; medir(); }); }
  /* Los tramos del freno: cada pedido tuyo empieza uno; el último llena la pantalla, así lo viejo sube y se esconde. */
  function medir() {
    var h = S.msgs; if (!h || !h.clientHeight) return;
    var L = Array.prototype.filter.call(h.children, function (n) { return !n.classList.contains("cv-frenos") && n.offsetHeight; });
    if (!L.length) { h.style.removeProperty("--cv-hueco"); return; }
    var T = REGLAS.tramos(L.map(function (n) { return { yo: n.classList.contains("sa-chat-msg--mia"), y: n.offsetTop, a: n.offsetHeight }; }), h.clientHeight), k = JSON.stringify(T);
    if (k === S.frenos && h.querySelector(":scope>.cv-frenos")) return;
    S.frenos = k; h.style.setProperty("--cv-hueco", T.hueco + "px");
    var c = h.querySelector(":scope>.cv-frenos"); if (!c) { c = el("div", "cv-frenos"); c.setAttribute("aria-hidden", "true"); h.insertBefore(c, h.firstChild); }
    c.innerHTML = ""; T.tramos.forEach(function (t) { var i = el("i", "cv-freno"); i.style.cssText = "top:" + t.y + "px;height:" + t.a + "px"; c.appendChild(i); });
    if (S.on) seguir();
  }
  /* Llegó un mensaje al hilo: si es lo que Alma está diciendo en voz, se escribe a su ritmo (Decisión 019) */
  function llega(n) {
    if (n.classList.contains("sa-chat-msg--mia") && !n.classList.contains("sa-chat-ya")) { terminarEscribe(); S.manual = false; S.c.querySelector(".cv-nuevo").classList.remove("on"); return; }
    if (!n.classList.contains("sa-chat-msg--otro") || n.classList.contains("sa-chat-ya")) return;
    var b = n.querySelector(".sa-chat-burbuja"); if (!b) return;
    if (msgsTema()) return;   // en un tema, la pregunta viene con su tarjeta
    if (!hablando() && S.on && w.AlmaChat && w.AlmaChat.oye) { var t = b.textContent; setTimeout(function () { w.AlmaChat.oye(t); }, 600); }   // por escrito, si Alma te pide algo, sube la caja
    if (!S.dice || b.childNodes.length !== 1 || b.firstChild.nodeType !== 3) return;
    S.dice = ""; escribir(b, b.textContent);
  }
  function msgsTema() { return S.msgs !== S.base; }
  function terminarEscribe() { var e = S.escribe; S.escribe = null; if (!e) return; clearTimeout(e.t); e.b.classList.remove("cv-escribe"); if (e.b.isConnected) e.b.textContent = e.txt; }
  /* El texto entero vive en la burbuja desde el principio (copiar y el lector de pantalla lo tienen); lo que falta por sonar no se ve. */
  function escribir(b, txt) {
    terminarEscribe(); if (RM || !txt) return;
    var si = d.createTextNode(""), cur = el("span", "cv-cur"), no = el("span", "cv-falta"), t0 = Date.now(), dur = REGLAS.duracion(txt), ult = 0;
    b.classList.add("cv-escribe"); b.textContent = ""; b.appendChild(si); b.appendChild(cur); b.appendChild(no); no.textContent = txt;
    var e = S.escribe = { b: b, txt: txt, t: 0 };
    (function paso() {
      if (S.escribe !== e) return; if (!b.isConnected) { S.escribe = null; return; }
      var n = Math.min(txt.length, Math.round((Date.now() - t0) / dur * txt.length)); si.nodeValue = txt.slice(0, n); no.textContent = txt.slice(n);
      if (n - ult >= 26) { ult = n; medirYa(); seguir(); }
      if (n < txt.length) e.t = setTimeout(paso, 50); else { terminarEscribe(); medirYa(); }
    })();
  }
  /* las burbujas ricas: las piezas de la tarjeta del tema, una por una (C) */
  function piezas(t) {
    var r = { cuadro: function (c) { try { return S.cfg.cuadro ? S.cfg.cuadro(c, t) : null; } catch (e) { return null; } } };
    try { if (S.cfg.claudio) r.claudio = S.cfg.claudio(t) || null; } catch (e) {}
    var x = null; try { x = w.AlmaBento && w.AlmaBento.piezas ? w.AlmaBento.piezas(t, r) : null; } catch (e) {}
    var L = x ? [x.img].concat((x.info || []).map(function (i) { return i && i.el; })) : [];
    L = L.filter(function (n) { return n && n.nodeType === 1; });
    if (!L.length) {   // sin las piezas (otra página): una burbuja con el título, la línea y los datos
      var b = el("div", "sa-chat-burbuja sa-chat-burbuja--otro"); b.setAttribute("data-hora", NOMBRE[t.tipo] || "Tema");
      var tm = REGLAS.tema(t); if (tm) { b.textContent = tm.titulo + (tm.sub ? " · " + tm.sub : ""); }
      (t.datos || []).slice(0, 4).forEach(function (s) { b.appendChild(el("div", "", String(s))); });
      L = [b];
    }
    return L;
  }
  function tarjeta(t) {
    if (apagado() || !t || !t.id) return false;
    if (t.clave === "reposo") return true;   // la tarjeta de reposo no es un tema: en el chat de voz no se pinta nada
    if (String(t.id) === S.tarjetaId) return true;
    if (!vestir(vigilar())) return false;
    S.tarjetaId = String(t.id);
    var L = piezas(t), i = 0, g = el("div", "sa-chat-msg cv-ricas"), M = S.base.querySelectorAll(":scope>[data-mid]");
    S.ricas.push({ g: g, tras: M.length ? M[M.length - 1].getAttribute("data-mid") : "" }); S.ricas = S.ricas.slice(-12);
    S.tema = REGLAS.tema(t); S.temaNuevo = !!S.tema; pintaEstado(true); ricasVuelven();
    (function sig() {
      if (i >= L.length) return;
      var n = L[i++]; n.classList.add("cv-rica"); if (!RM) n.classList.add("cv-entra"); g.appendChild(n); medirYa(); seguir();
      if (i < L.length) setTimeout(sig, RM ? 0 : 420);
    })();
    if (S.voz) roca(true);   // otro tema: la roca se queda en su esquina (libres ["br"])
    return true;
  }
  /* Las burbujas ricas viven en el hilo de SAChat, detrás del mensaje con el que llegaron; si SAChat repinta, vuelven ahí. */
  function ricasVuelven() {
    S.ricas.forEach(function (r) {
      if (!S.base || r.g.parentNode === S.base) return;
      var t = r.tras ? S.base.querySelector(':scope>[data-mid="' + r.tras.replace(/["\\]/g, "") + '"]') : null;
      if (r.tras && !t) return;   // con un filtro de esfera puesto, ese mensaje no está
      while (t && t.nextElementSibling && t.nextElementSibling.classList.contains("cv-ricas")) t = t.nextElementSibling;
      if (r.puesta) r.g.classList.add("sa-chat-ya"); r.puesta = true;
      if (t) S.base.insertBefore(r.g, t.nextSibling); else S.base.appendChild(r.g);
    });
  }

  /* ── La llamada ── */
  function empieza() {
    if (S.llamada) return;
    S.llamada = true; S.desde = Date.now(); S.tema = null; S.temaNuevo = false; S.tarjetaId = ""; S.manual = false; S.mudo = false; S.dice = "";
    terminarEscribe();   // el hilo sigue: es el mismo (Decisión 230)
  }
  function termina() { if (!S.llamada) return; S.llamada = false; S.tema = null; S.dice = ""; terminarEscribe(); evaluar(); pintaEstado(false); }
  function status(x) {
    x = String(x || "");
    if (/^Conectando/.test(x)) S.quien = /Claudio/.test(x) ? "claudio" : "alma";
    if (/Claudio habla/.test(x)) S.quien = "claudio"; else if (/Alma habla/.test(x)) S.quien = "alma";
    if (/^Llamada terminada$/.test(x)) { S.estado = x; pintaEstado(false); return; }
    empieza(); S.estado = x; pintaEstado(true); evaluar();
  }
  /* Envuelve los avisos de la llamada (alma/inicio.html, vozNativa().start): sa-nav los recibe igual y el chat de voz los ve */
  function envolver(h) {
    if (!h || h._cv) return h;
    var x = {
      _cv: true,
      status: function (s) { try { h.status(s); } finally { try { status(s); } catch (e) {} } },
      message: function (src, t, op) {
        /* el mensaje lo pinta SAChat (sa-nav, addMsg) en el hilo de siempre; aquí solo se anota para escribirlo al ritmo de la voz */
        try { var m = REGLAS.limpio(t); if (S.llamada || src !== "ai") empieza(); if (src === "ai" && S.llamada && !S.e.silencio) S.dice = m; h.message(src, t, op); }
        finally { try { evaluar(); if (src === "ai" && w.AlmaChat && w.AlmaChat.oye) w.AlmaChat.oye(m); } catch (e) {} }
      },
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
    /* pasar de un estado al otro sin salir de la pantalla (js/alma-chat.js) */
    aVoz: aVoz, colgar: colgar, notaDeVoz: notaDeVoz,
    /* el hilo de un tema (js/alma-chat-tema.js): hilo(nodo, { quien, titulo, escribe }, alSoltar) · hilo() vuelve al de siempre */
    hilo: function (n, cab, alSoltar) { var o = d.querySelector("#sa-nav-root .san-ov"); if (!vestir(o)) return null; S.soltar = n ? alSoltar || null : null; return ponHilo(n, cab) ? S.c : null; },
    cabeza: function (cab) { if (S.cabTema) { S.cabTema = Object.assign(S.cabTema, cab); pintaEstado(false); } }, bajar: seguir,
    reglas: REGLAS,
    estilos: estilos,
    /* las piezas (Decisión 135): una vez cada una */
    piezas: PIEZAS,
    /* el estado: on (se ve) · modo («voz», «texto» o "") · llamada · tema · turnos (los tramos del hilo) */
    estado: function () { return { on: S.on, modo: S.on ? (hablando() ? "voz" : "texto") : "", llamada: hablando(), estado: S.estado, tema: S.tema, turnos: S.msgs ? S.msgs.querySelectorAll(":scope>.sa-chat-msg--mia").length : 0 }; }
  };
  w.addEventListener("sa-voz-tarjeta", function (e) { var x = (e && e.detail) || {}; if (x.tarjeta && S.llamada) tarjeta(x.tarjeta); });
})(window, document);
