/* ── Chat de voz (Juan, 17-dic-2026; prueba pjmxs2ugpw668: eligió «C · Píldora y burbujas») ───────────────────────────
   La llamada con Alma en el inicio se vuelve un chat de voz con el diseño de Escucha lo que pienso:
   · El fondo es el del inicio, velado (el velo y las nubes de js/alma-piensa.js); las burbujas son las suyas: vidrio claro
     las de Alma, oscuras las tuyas. Una sola fuente: AlmaPiensa.piel (nadie copia los colores).
   · Alma (la roca de siempre, la de SANav: una sola roca) baja a la esquina de abajo a la derecha con SANav.escena y, a su
     lado, la píldora del chat: cámara, Mensaje…, micrófono, emoji e imagen; con texto, Enviar. Lo que escribes entra a la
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
   API: AlmaChatVoz.iniciar(cfg) (cfg se suma: { texto(t) → bool, mudo(on), cuadro(c, t), claudio(t) }) · envolver(h)
        (los avisos de la llamada: status, message, ended, error) · evento(e) (AlmaVoz.evento de la app) · tarjeta(t) → bool
        (true: el chat de voz la pinta) · manda() · activo() · reglas (las puras, para .github/chat-voz.js) · estilos() */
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
  function estilos() {
    var p = piel();
    return [
      /* la capa: entre el fondo de la llamada y la roca (sin z-index propio: la roca, que va después, queda encima) */
      ".cv{position:absolute;inset:0;isolation:isolate;color:#FFFDFB;font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .45s ease,visibility 0s linear .45s;--cv-tecl:0px;--cv-r:74px}",
      ".cv.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .45s ease,visibility 0s}",
      ".cv-velo{position:absolute;inset:0;" + p.velo + "}",
      ".cv-nubes{position:absolute;inset:-12%;pointer-events:none;overflow:hidden}",
      ".cv-nube{" + p.nube + ";opacity:.42;animation:cv-deriva var(--t) ease-in-out infinite}",
      "@keyframes cv-deriva{50%{transform:translate3d(var(--dx),var(--dy),0) scale(1.06)}}",
      /* arriba: la píldora del tema (C) y colgar */
      ".cv-arriba{position:absolute;left:0;right:0;top:0;z-index:5;display:flex;align-items:flex-start;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 12px) 14px 0}",
      ".cv-cab{flex:1;min-width:0;display:flex;justify-content:center;padding-left:50px}",
      ".cv-pt{position:relative;max-width:210px;min-height:36px;border:0;border-radius:18px;display:flex;align-items:center;gap:9px;padding:0 15px;overflow:hidden;cursor:pointer;color:#FFFDFB;background:rgba(40,42,42,.86);box-shadow:0 16px 34px -20px rgba(30,20,20,.6);font:inherit;" +
        "transition:max-width .6s cubic-bezier(.3,1.15,.5,1),min-height .6s cubic-bezier(.3,1.15,.5,1),border-radius .6s ease,padding .6s ease}",
      ".cv-pulso{flex:none;width:9px;height:9px;border-radius:50%;background:#E9826A}",
      ".cv-pt.cv-late .cv-pulso{animation:cv-ahora 1.6s ease-out infinite}",
      "@keyframes cv-ahora{0%{box-shadow:0 0 0 0 rgba(233,130,106,.6)}100%{box-shadow:0 0 0 9px rgba(233,130,106,0)}}",
      ".cv-c{min-width:0;font:600 12.5px Montserrat,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-g{display:none;min-width:0;text-align:left}",
      ".cv-g b{display:block;font:400 19px/1.15 Valky,Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-g small{display:block;margin-top:3px;font:500 11.5px Montserrat,system-ui,sans-serif;color:rgba(255,253,251,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cv-pt.cv-crece{max-width:330px;min-height:70px;border-radius:28px;padding:0 20px}",
      ".cv-pt.cv-crece .cv-c{display:none}.cv-pt.cv-crece .cv-g{display:block;animation:cv-linea .5s ease both .15s}",
      "@keyframes cv-linea{from{opacity:0;transform:translateY(9px)}}",
      ".cv-colgar{flex:none;width:40px;height:40px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#E9826A;background:rgba(46,48,48,.8);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.18)}",
      ".cv-colgar svg{width:19px;height:19px;transform:rotate(135deg)}",
      /* el hilo: un solo scroll; lo viejo sube y se esconde debajo del encabezado */
      ".cv-hilo{position:absolute;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 60px);bottom:calc(env(safe-area-inset-bottom,0px) + var(--cv-tecl) + 78px);z-index:3;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;" +
        "scroll-snap-type:y mandatory;scroll-padding-top:48px;-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 40px,#000 calc(100% - 12px),transparent);mask-image:linear-gradient(180deg,transparent 0,#000 40px,#000 calc(100% - 12px),transparent)}",
      ".cv-in{max-width:640px;margin:0 auto;padding:34px 14px 16px;box-sizing:border-box}",
      ".cv-vacio{margin:30% auto 0;text-align:center;font:600 10px Montserrat,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,253,251,.8)}",
      /* el freno por pedido (Shorts): cada turno se detiene al volver atrás */
      ".cv-turno{display:flex;flex-direction:column;gap:10px;padding-bottom:10px;scroll-snap-align:start;scroll-snap-stop:always}",
      ".cv-turno.ultimo{min-height:var(--cv-alto,400px)}",
      /* las burbujas de Escucha lo que pienso */
      ".cv-b{position:relative;" + p.burbuja + ";" + p.claroLiviano + ";transform-origin:50% 100%}",
      ".cv-bh{" + p.cabeza + "}",
      ".cv-bh i{" + p.punto + ";background:var(--cv-halo,#E9826A)}",
      ".cv-bt{" + p.texto + ";white-space:pre-wrap;overflow-wrap:anywhere}",
      ".cv-bt .cv-cur{" + p.cursor + ";animation:cv-cur 1s steps(2) infinite}",
      "@keyframes cv-cur{50%{opacity:0}}",
      ".cv-b.cv-yo{margin-left:18%;" + p.yo + "}.cv-b.cv-yo .cv-bt{color:#FFFDFB}.cv-b.cv-yo .cv-bh{color:rgba(255,253,251,.7);justify-content:flex-end}.cv-b.cv-yo .cv-bh i{display:none}",
      ".cv-entra{animation:cv-entra .75s cubic-bezier(.3,1.2,.5,1) both}",
      "@keyframes cv-entra{from{opacity:0;transform:translateY(46px) scale(.94)}}",
      /* las burbujas ricas (el bento de antes): cada pieza de la tarjeta, una por una */
      ".cv-in .tvb-t{position:relative;inset:auto;width:auto;height:auto;margin:0;border-radius:22px;flex:none;box-sizing:border-box;box-shadow:0 24px 50px -28px rgba(50,30,30,.55),inset 0 0 0 .5px rgba(255,255,255,.7)}",
      ".cv-in .tvb-t.tvb-foto,.cv-in .tvb-t.tvb-galeria,.cv-in .tvb-t.tvb-mapa,.cv-in .tvb-t.bv-marca{aspect-ratio:16/9;min-height:150px}",
      ".cv-in .cv-rica{color:#3E3F3F}",
      ".cv-in .bv-pie b{font-size:22px}.cv-in .bv-pie{padding:34px 14px 12px}.cv-in .bv-pie.con-av{padding-left:84px}",
      /* abajo: la píldora del chat, con lugar para Alma a su derecha */
      ".cv-pie{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + var(--cv-tecl));z-index:5;display:flex;justify-content:flex-end;padding:0 calc(var(--cv-r) + 22px) 12px 14px;margin:0;pointer-events:none}",
      ".cv-pil{position:relative;flex:1;min-width:0;max-width:600px;display:flex;align-items:center;min-height:52px;padding:4px 5px;box-sizing:border-box;border-radius:26px;pointer-events:auto;background:rgba(250,248,246,.94);box-shadow:0 18px 40px -22px rgba(40,25,25,.5),inset 0 0 0 .5px rgba(255,255,255,.8)}",
      ".cv-pil input{flex:1;min-width:0;height:42px;border:0;outline:0;background:none;padding:0 6px;font:500 16px Montserrat,system-ui,sans-serif;color:#3E3F3F;-webkit-appearance:none;appearance:none}",
      ".cv-pil input::placeholder{color:#8D8784}",
      ".cv-pb{flex:none;width:38px;height:42px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;background:none;color:#4A4746;cursor:pointer}",
      ".cv-pb svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
      ".cv-pb:active{transform:scale(.9)}.cv-pb.cv-mic{color:#E9826A}.cv-pb.cv-mic.cv-mudo{color:#B8B2AD}",
      ".cv-env{display:none;flex:none;width:40px;height:40px;border:0;padding:0;border-radius:50%;place-items:center;cursor:pointer;background:#3E3F3F;color:#FFFDFB}",
      ".cv-env svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}",
      ".cv-pil.cv-lleno .cv-env{display:grid}.cv-pil.cv-lleno .cv-mic,.cv-pil.cv-lleno .cv-img{display:none}",
      ".cv-nuevo{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + var(--cv-tecl) + 84px);z-index:6;transform:translate(-50%,10px);opacity:0;visibility:hidden;border:0;border-radius:18px;padding:8px 14px;cursor:pointer;font:600 12px Montserrat,system-ui,sans-serif;color:#FFFDFB;background:rgba(40,42,42,.86);" +
        "transition:opacity .3s ease,transform .4s cubic-bezier(.3,1.2,.5,1),visibility 0s linear .3s}",
      ".cv-nuevo.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .3s ease,transform .4s cubic-bezier(.3,1.2,.5,1),visibility 0s}",
      "@media (min-width:700px){.cv-in{padding-left:20px;padding-right:20px}.cv-arriba{padding:calc(env(safe-area-inset-top,0px) + 16px) 22px 0}.cv-pie{padding-right:calc(var(--cv-r) + 30px);padding-left:20px;padding-bottom:16px}}",
      /* mientras el chat de voz manda, lo de la llamada de siempre (estado, subtítulos, botones) no se ve */
      "html.cv-on #sa-nav-root .san-ov .san-ov-ui,html.cv-on #sa-nav-root .san-mcap{opacity:0!important;pointer-events:none!important}",
      "html.cv-on .tv-pest{visibility:hidden!important}",
      /* Ajustes del inicio va donde está colgar (arriba a la derecha): en el chat de voz no se ve */
      "html.cv-on .ajustes{opacity:0!important;visibility:hidden!important;pointer-events:none!important}",
      /* ── EL CHAT ESCRITO CON LA PIEL C (Juan, 18-dic-2026: «Vamos a cambiar este chat por el nuevo que tenemos del chat de
         voz… el nuevo diseño me gusta más»). El chat de la roca (js/sa-nav.js, .san-chat) se queda con sus piezas (Cargar
         historial, cámara, llamar, «Visto», Escribiendo con tiempo límite, lo fijado) y toma la piel del chat de voz: el velo y
         las nubes, las burbujas de Escucha lo que pienso, el encabezado en píldora y la píldora del chat con Alma a su
         derecha (74 px, como en la llamada). El encabezado (data-pieza="chat-cabecera") y la caja (data-pieza="chat-caja")
         son piezas separadas: las barras del inicio se pueden volver ellas. Se enciende con html.cvt-on (evaluar).
         Decisión 127 (docs/decisiones/127-la-roca-no-tapa-la-caja-del-chat.md) ── */
      "html.cvt-on #sa-nav-root .san-chat{background:transparent!important;color:#FFFDFB}",
      "html.cvt-on #sa-nav-root .san-chat>:not(.cvt-fondo){position:relative;z-index:1}",
      "html.cvt-on #sa-nav-root .san-chat>.san-menu3{z-index:6}",
      ".cvt-fondo{position:absolute!important;inset:0;z-index:0!important;overflow:hidden;pointer-events:none}",
      "#sa-nav-root .san-chat:not(.cvt) .cvt-fondo{display:none}",
      /* el encabezado: atrás, la píldora de Alma (nombre y estado) al centro, llamar y «⋯» a la derecha, en vidrio oscuro */
      "html.cvt-on #sa-nav-root .san-chat header{background:transparent!important;border:0!important;min-height:64px;padding:calc(10px) 10px 8px 10px!important;gap:8px!important;justify-content:center!important}",
      "html.cvt-on #sa-nav-root .san-chat header .asa{display:none}",
      "html.cvt-on #sa-nav-root .san-chat header .san-atras{position:static;margin:0;flex:none}",
      "html.cvt-on #sa-nav-root .san-chat header .san-atras,html.cvt-on #sa-nav-root .san-chat .san-cb{width:40px;height:40px;color:#FFFDFB;background:rgba(46,48,48,.8);box-shadow:inset 0 0 0 .5px rgba(255,255,255,.18)}",
      "html.cvt-on #sa-nav-root .san-chat.en-llamada .san-llamar{background:#E5484D;color:#fff}",
      "html.cvt-on #sa-nav-root .san-chat header .t{flex:0 1 auto;max-width:230px;min-height:40px;margin:0 auto;padding:4px 16px;border-radius:20px;justify-content:center;background:rgba(40,42,42,.86);box-shadow:0 16px 34px -20px rgba(30,20,20,.6)}",
      "html.cvt-on #sa-nav-root .san-chat header b{color:#FFFDFB;font-size:14px}",
      "html.cvt-on #sa-nav-root .san-chat .san-estado{color:rgba(255,253,251,.78);font-size:11.5px}",
      "html.cvt-on #sa-nav-root .san-chat.escribe .san-estado{color:#F3B4A2}",
      /* lo fijado: una tarjeta de vidrio claro debajo del encabezado */
      "html.cvt-on #sa-nav-root .san-fijado{width:auto;margin:2px 14px 6px;border:0;border-radius:22px;color:#3E3F3F;" + p.claroLiviano + ";box-shadow:0 18px 40px -26px rgba(40,25,25,.55)}",
      "html.cvt-on #sa-nav-root .san-chat .sa-chat-esferas{background:transparent;border:0}",
      /* el hilo: las burbujas de Escucha lo que pienso (vidrio claro las de Alma, oscuras las tuyas) */
      "html.cvt-on #sa-nav-root .san-msgs{-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 18px,#000 calc(100% - 12px),transparent);mask-image:linear-gradient(180deg,transparent 0,#000 18px,#000 calc(100% - 12px),transparent)}",
      "html.cvt-on #sa-nav-root .sa-chat-hilo--msn .sa-chat-burbuja--otro{" + p.claroLiviano + ";color:#3E3F3F;box-shadow:0 24px 50px -28px rgba(50,30,30,.55),inset 0 0 0 .5px rgba(255,255,255,.7)}",
      "html.cvt-on #sa-nav-root .sa-chat-hilo--msn .sa-chat-burbuja--mia{" + p.yo + "}",
      "html.cvt-on #sa-nav-root .sa-chat-sep,html.cvt-on #sa-nav-root .sa-chat-visto,html.cvt-on #sa-nav-root .sa-chat-hora{color:rgba(255,253,251,.82)}",
      "html.cvt-on #sa-nav-root .sa-chat-puntos{" + p.claroLiviano + "}",
      "html.cvt-on #sa-nav-root .sa-chat-pildora{color:#FFFDFB;background:rgba(40,42,42,.86)}",
      "html.cvt-on #sa-nav-root .san-vacio h3{color:#FFFDFB}html.cvt-on #sa-nav-root .san-vacio p{color:rgba(255,253,251,.82)}",
      /* abajo: la píldora del chat y, a su derecha, el lugar de Alma (la roca de siempre, a 74 px: SANav, rocaChatLugar) */
      "html.cvt-on #sa-nav-root .san-chat form.san-pie{background:transparent!important;border:0;padding:6px 12px 12px 14px;align-items:center}",
      "html.cvt-on #sa-nav-root .san-pil{border:0;background:rgba(250,248,246,.94);box-shadow:0 18px 40px -22px rgba(40,25,25,.5),inset 0 0 0 .5px rgba(255,255,255,.8)}",
      "html.cvt-on #sa-nav-root .san-pil:focus-within{background:#FFFDFB}",
      "html.cvt-on #sa-nav-root .san-chat form .san-env{background:#3E3F3F}",
      "html.cvt-on #sa-nav-root .san-chat .san-send{width:var(--cv-r,74px);height:var(--cv-r,74px)}",
      "@media (prefers-reduced-motion:reduce){.cvt-fondo .cv-nube{animation:none!important}}",
      /* reducir movimiento: sin nubes, entradas ni pulsos; el freno por pedido se apaga */
      "@media (prefers-reduced-motion:reduce){.cv-nube,.cv-entra,.cv-pt.cv-late .cv-pulso,.cv-bt .cv-cur{animation:none!important}.cv-pt,.cv-nuevo,.cv{transition-duration:.01s!important}.cv-hilo{scroll-snap-type:none}}"
    ].join("\n");
  }

  var IC = {
    colgar: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    emo: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0"/><circle cx="9.3" cy="10" r=".9" fill="currentColor"/><circle cx="14.7" cy="10" r=".9" fill="currentColor"/></svg>',
    img: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 15.5l-5-5-9 9"/></svg>',
    env: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'
  };

  var S = { cfg: {}, root: null, hilo: null, inn: null, ov: null, mo: null, on: false, llamada: false, estado: "", quien: "alma", tema: null, temaNuevo: false,
    turno: null, manual: false, toca: 0, escritos: [], tarjetaId: "", escribe: null, mudo: false, tecl: 0, rocaPuesta: false, creceT: 0, desde: 0 };
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function apagado() { try { return w.localStorage && w.localStorage.getItem("sa_chatvoz") === "0"; } catch (e) { return false; } }
  function ov() { return d.querySelector("#sa-nav-root .san-ov") || d.querySelector(".san-ov"); }
  function halo() { try { return w.SANav && w.SANav.halo ? w.SANav.halo(S.quien === "claudio" ? "claudio" : "alma") : ""; } catch (e) { return ""; } }
  function tamRoca() { try { var t = w.SANav && w.SANav.tokens && w.SANav.tokens(); return (t && t.tamanos && +t.tamanos.boton) || 74; } catch (e) { return 74; } }

  /* ── La capa ── */
  function construir() {
    if (S.root) return S.root;
    if (!d.getElementById("cv-css")) { var st = el("style"); st.id = "cv-css"; st.textContent = estilos(); (d.head || d.documentElement).appendChild(st); }
    var r = S.root = el("div", "cv"); r.setAttribute("aria-label", "Chat de voz con Alma");
    r.innerHTML = '<div class="cv-velo"></div><div class="cv-nubes" aria-hidden="true"></div>' +
      '<div class="cv-arriba"><div class="cv-cab"><button type="button" class="cv-pt" aria-label="De qué estamos hablando"><i class="cv-pulso"></i><span class="cv-c">En llamada</span><span class="cv-g"><b></b><small></small></span></button></div>' +
      '<button type="button" class="cv-colgar" aria-label="Colgar">' + IC.colgar + '</button></div>' +
      '<div class="cv-hilo" role="log" aria-live="polite"><div class="cv-in"></div></div>' +
      '<button type="button" class="cv-nuevo">Lo nuevo ↓</button>' +
      '<form class="cv-pie" autocomplete="off"><div class="cv-pil">' +
        '<button type="button" class="cv-pb cv-cam" aria-label="Mandarle una foto a Alma">' + IC.cam + '</button>' +
        '<input type="text" placeholder="Mensaje…" aria-label="Mensaje para Alma" enterkeyhint="send">' +
        '<button type="button" class="cv-pb cv-mic" aria-label="Micrófono de la llamada" aria-pressed="true">' + IC.mic + '</button>' +
        '<button type="button" class="cv-pb cv-emo" aria-label="Emoji">' + IC.emo + '</button>' +
        '<button type="button" class="cv-pb cv-img" aria-label="Foto o archivo para Alma">' + IC.img + '</button>' +
        '<button type="submit" class="cv-env" aria-label="Enviar">' + IC.env + '</button>' +
      '</div></form><input type="file" class="cv-arch" accept="image/*,application/pdf" hidden>';
    var nb = r.querySelector(".cv-nubes");
    [["-8%", "16%", 420, 250, "40px", "-16px", 26, 0], ["62%", "44%", 360, 220, "-46px", "18px", 31, -9], ["18%", "76%", 480, 280, "34px", "-22px", 36, -4]].forEach(function (n) {
      var c = el("i", "cv-nube"); c.style.cssText = "left:" + n[0] + ";top:" + n[1] + ";width:" + n[2] + "px;height:" + n[3] + "px;--dx:" + n[4] + ";--dy:" + n[5] + ";--t:" + n[6] + "s;animation-delay:" + n[7] + "s"; nb.appendChild(c);
    });
    S.hilo = r.querySelector(".cv-hilo"); S.inn = r.querySelector(".cv-in");
    r.style.setProperty("--cv-r", tamRoca() + "px");
    enlazar(r); vacio();
    return r;
  }
  function vacio() { S.inn.innerHTML = ""; S.turno = null; S.inn.appendChild(el("p", "cv-vacio", "En llamada con Alma")); }

  function enlazar(r) {
    var pil = r.querySelector(".cv-pil"), campo = pil.querySelector("input"), arch = r.querySelector(".cv-arch"), hilo = S.hilo;
    campo.addEventListener("input", function () { pil.classList.toggle("cv-lleno", !!campo.value.trim()); });
    r.querySelector(".cv-pie").addEventListener("submit", function (e) {
      e.preventDefault(); var t = campo.value.trim(); if (!t) return;
      campo.value = ""; pil.classList.remove("cv-lleno"); escrito(t);
    });
    pil.querySelector(".cv-emo").addEventListener("click", function () { campo.value = (campo.value ? campo.value + " " : "") + "🙂"; pil.classList.add("cv-lleno"); try { campo.focus(); } catch (e) {} });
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
    /* colgar: el mismo Terminar de la llamada (sa-nav: almaEnd) */
    r.querySelector(".cv-colgar").addEventListener("click", function () { var b = d.querySelector('#sa-nav-root .san-ov [data-a="end"]'); if (b) b.click(); });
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
  /* El chat escrito con la piel C: encendido mientras la .san-ov está en el chat (y el chat de voz no está apagado). */
  function texto(o) {
    var on = !apagado() && !!o && REGLAS.chatEscrito(o.className), h = d.documentElement;
    if (on === h.classList.contains("cvt-on")) return;
    var c = o && o.querySelector(".san-chat");
    if (on && c) {
      if (!d.getElementById("cv-css")) { var st = el("style"); st.id = "cv-css"; st.textContent = estilos(); (d.head || d.documentElement).appendChild(st); }
      if (!c.querySelector(".cvt-fondo")) {
        var f = el("div", "cvt-fondo"); f.setAttribute("aria-hidden", "true"); f.innerHTML = '<div class="cv-velo"></div><div class="cv-nubes"></div>';
        var nb = f.querySelector(".cv-nubes");
        [["-10%", "10%", 380, 230, "36px", "-14px", 28, 0], ["58%", "52%", 340, 210, "-40px", "16px", 33, -8]].forEach(function (n) {
          var x = el("i", "cv-nube"); x.style.cssText = "left:" + n[0] + ";top:" + n[1] + ";width:" + n[2] + "px;height:" + n[3] + "px;--dx:" + n[4] + ";--dy:" + n[5] + ";--t:" + n[6] + "s;animation-delay:" + n[7] + "s"; nb.appendChild(x);
        });
        c.insertBefore(f, c.firstChild);
      }
      c.style.setProperty("--cv-r", tamRoca() + "px");
    }
    if (c) c.classList.toggle("cvt", on);
    h.classList.toggle("cvt-on", on);
  }
  function mostrar(o) {
    var r = construir(), bg = o.querySelector(".san-ov-bg");
    if (r.parentNode !== o) o.insertBefore(r, bg ? bg.nextSibling : o.firstChild);
    S.on = true; d.documentElement.classList.add("cv-on");
    requestAnimationFrame(function () { if (S.on) r.classList.add("on"); });
    roca(true); ajustaAlto(); pintaCab(false); seguir(true);
  }
  function esconder() {
    S.on = false; d.documentElement.classList.remove("cv-on");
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
    var b = el("div", "cv-b" + (yo ? " cv-yo" : "")), h = el("div", "cv-bh");
    if (!yo) { var i = el("i"), hl = halo(); if (hl) i.style.background = hl; h.appendChild(i); }
    h.appendChild(el("span", "", cab)); b.appendChild(h);
    var p = el("p", "cv-bt"); b.appendChild(p); (S.turno || nuevoTurno()).appendChild(b); entra(b);
    return { b: b, p: p };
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
    terminarEscribe(); construir(); vacio();
    var m = S.root.querySelector(".cv-mic"); m.classList.remove("cv-mudo"); m.setAttribute("aria-pressed", "true"); S.root.querySelector(".cv-pil input").placeholder = "Mensaje…";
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
    /* para las pruebas y las capturas: el estado */
    estado: function () { return { on: S.on, llamada: S.llamada, estado: S.estado, tema: S.tema, turnos: S.inn ? S.inn.querySelectorAll(".cv-turno").length : 0 }; }
  };
  w.addEventListener("sa-voz-tarjeta", function (e) { var x = (e && e.detail) || {}; if (x.tarjeta && S.llamada) tarjeta(x.tarjeta); });
})(window, document);
