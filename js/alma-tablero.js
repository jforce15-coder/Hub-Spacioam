/* El Tablero oficial de la app de Alma (docs/specs/tablero-oficial.md, T1 y T2). Juan aprobó el diseño del iPad el 5-dic-2026
   («Así está perfecto», prototipo v9 del «Tablero para iPad», prueba pr:pjmx8u88lr943) y eligió B para el teléfono (la barra
   abajo): este archivo copia los prototipos, no los reinventa (medidas, colores, resortes y acomodos salen de ahí). Es el
   único tablero de la app: reemplaza al reposo del Bento vivo y al Tablero del teléfono (nunca dos tableros vivos).
   · iPad y computadora (toda pantalla de 900 × 600 o más: cabe()): el botón redondo del inicio (#tb-b-tablero), a la
     izquierda a media altura, se estira con resortes hasta ser el menú de la izquierda (el del Kindle) y la roca, ya chica
     (74 px), baja a su lugar abajo del menú. La tecla T lo abre y lo cierra.
   · Teléfono (lo demás; P3 = B, Juan 5-dic-2026): el mismo botón, redondo y abajo a la izquierda, se estira de lado y se
     vuelve una barra abajo, donde llega el pulgar: la roca chica (46 px) al principio y la lente: lo seleccionado dice su nombre; al
     deslizar la barra, el nombre aparece en el que llega y se esconde en el que pasó, con una gota de gelatina; «‹ Alma»
     al final. Los mismos bloques, en el mismo orden, en 2 columnas que se deslizan hacia abajo.
   · La roca: SANav.escena la achica en su lugar y luego viaja (nunca cambia de tamaño al viajar); al cerrar vuelve al
     revés. Sigue siendo la roca: tocarla es hablar con Alma. «‹ Alma», la tecla T o Esc cierran. Pendientes y las hojas
     van encima del Tablero; la conversación y las esferas lo cierran.
   · El Inicio del tablero: el Acomodo del Tablero (ACOMODOS: A · Mezcla, ajustada, de fábrica; B · Dos pisos; C · Páginas;
     se elige en Ajustes del Tablero y se guarda en el aparato). En A, Guatemala y el clima van dentro de Valencia, más
     chicos y más tenues (Juan, 5-dic-2026); en el teléfono, debajo de Valencia, en el mismo bloque.
   · Datos de verdad, nunca de ejemplo: Pendientes, Notificaciones y las áreas con la vida personal (lo que ya trae la
     acción «inicio»; sin conexión, la Copia de la última vez) y la acción «tablero» (apps-script/tableroalma.js: el clima).
     Lo que todavía no llega dice en una línea qué falta.
   · Las horas en 12 horas (Juan, 5-dic-2026): paletas «05:30» con la palabra del momento y textos «5:30 p. m.». Todas salen
     de la función compartida de las horas (SAHora, js/sa-hora.js, que la página carga en <head>).
   · Estilo Automático: de día vidrio claro (B), de la puesta al amanecer en Valencia vidrio oscuro (A), con fundido lento
     (js/alma-fondo.js: puesta y amanecer). Detrás se ve el fondo de la página (el atardecer de Alma).
   · Liviano (Hub #1367): sombras con tope, sin will-change, lo que no se ve no se pinta (visibility) y un solo bucle de
     animación, que corre solo mientras algo se mueve (bucle(), más abajo).
   API: AlmaTablero.iniciar({ raiz, datos, hub, abrir, imagen }) · abrir() · cerrar(sinRoca) · abierto() · cabe() ·
        acomodo(k) · ir(p) · pagina(n) · datos() · areas(r) · estado() (pruebas) */
(function (w, d) {
  "use strict";
  if (w.AlmaTablero && w.AlmaTablero.oficial) return;
  var ZV = "Europe/Madrid", ZG = "America/Guatemala", GAP = 14, COLS = 6;
  var RM = false; try { RM = w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var src = (d.currentScript && d.currentScript.src) || "";
  var T = { cfg: {}, tel: false, raiz: null, el: null, abierto: false, cierra: false, aco: "a", pag: 0, p: "inicio", areas: null,
    clima: null, climaV: "", climaT: 0, cards: {}, digV: [], digG: [], morf: null, timers: [] };
  try { var a0 = localStorage.getItem("alma_tablero_acomodo"); if (/^[abc]$/.test(a0 || "")) T.aco = a0; } catch (e) {}

  /* ── Las horas (Juan, 5-dic-2026: «siempre formato de 12 horas»): la función compartida, SAHora (js/sa-hora.js) ── */
  function hora() { return w.SAHora; }
  /* «5:30 p. m.» con «p. m.» más chico (como el prototipo) */
  function horaHtml(t) { var m = /^(.*?)(\s| )([ap]\.\s?m\.)$/.exec(String(t || "").replace(/ /g, " ")); return m ? esc(m[1]) + '<small class="tbo-am"> ' + esc(m[3]).replace(" ", "&nbsp;") + "</small>" : esc(t); }
  /* «Domingo 6 de diciembre» (sin hora: SAHora.fecha) */
  function fecha(zona) { var f = String(hora().fecha(Date.now(), zona, { weekday: "long", day: "numeric", month: "long" }) || "").replace(",", ""); return f.charAt(0).toUpperCase() + f.slice(1); }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel, r) { return (r || T.el).querySelector(sel); }
  function $$(sel, r) { return [].slice.call((r || T.el).querySelectorAll(sel)); }
  function cabe() { var W = d.documentElement.clientWidth || w.innerWidth, H = (w.visualViewport && w.visualViewport.height) || w.innerHeight; return W >= 900 && H >= 600; }
  function ov() { return d.querySelector("#sa-nav-root .san-ov"); }
  function despierta() { try { if (w.SANav && SANav.siesta) SANav.siesta({ despertar: true }); } catch (e) {} }

  /* ── Un solo bucle de animación para todo el Tablero: corre solo mientras hay algo moviéndose (el botón que se vuelve
     menú, los números que cuentan) y se apaga solo. Cada tarea devuelve true mientras sigue. ── */
  var TAREAS = [], RAF = 0;
  function tarea(fn) { TAREAS.push(fn); if (!RAF) RAF = requestAnimationFrame(bucle); }
  function bucle(t) { RAF = 0; TAREAS = TAREAS.filter(function (f) { try { return f(t) === true; } catch (e) { return false; } }); if (TAREAS.length) RAF = requestAnimationFrame(bucle); }

  /* ── El menú (el del Kindle) ── */
  var ICO = {
    inicio: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    libros: '<path d="M4 19V5M8 19V5M12 19V7M15 7l4 12"/>',
    spacio: '<rect x="6" y="3" width="12" height="18" rx="1.5"/><path d="M9.5 7h1M13.5 7h1M9.5 11h1M13.5 11h1M9.5 15h1M13.5 15h1"/>',
    casa: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
    musica: '<path d="M9 18V5l10-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="15" r="3"/>',
    lectura: '<path d="M3 6c3-1.5 6-1.5 9 0v13c-3-1.5-6-1.5-9 0zM21 6c-3-1.5-6-1.5-9 0v13c3-1.5 6-1.5 9 0z"/>',
    familia: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3 2.2-5 5-5s5 2 5 5M14 20c0-2.4 1.4-4 3-4s3 1.6 3 4"/>',
    enfoque: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    ciudades: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/><circle cx="12" cy="12" r="3.5"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'
  };
  var MENU = [["inicio", "Inicio"], ["libros", "Libros"], ["spacio", "Spacio"], ["casa", "Casa"], ["musica", "Música"], ["lectura", "Lectura"], ["familia", "Familia"], ["enfoque", "Enfoque"], ["ciudades", "Ciudades"], ["ajustes", "Ajustes"]];
  var HECHAS = { inicio: 1, ajustes: 1 };
  /* Lo que cada pantalla que todavía no llega va a tener (spec, sección 4) */
  var FALTA_P = { libros: "Tus libros, como en el Kindle.", spacio: "Llegadas, salidas, limpiezas y el mes de Spacio.", casa: "Tus luces, aparatos y escenas.",
    musica: "Lo que suena, dónde y lo que sigue.", lectura: "La Lectura de la semana.", familia: "Nuestro ritmo y el día de la familia.",
    enfoque: "La Prioridad de hoy.", ciudades: "La hora, el clima, el amanecer y el anochecer de Valencia y Guatemala." };

  /* ── El acomodo (prototipo v9): cada grupo es una rejilla de 6 columnas; cada bloque mide [ancho, alto] en celdas (2 × 1 si
     no se dice otra cosa) y va en el primer lugar libre de arriba a la izquierda, nunca uno encima de otro.
     En el teléfono (prueba del menú del teléfono, B): los mismos grupos y el mismo orden en 2 columnas; tel: [columnas, alto
     en px] (lo que no se dice ocupa las 2 columnas con su ALTO). El Inicio del tablero se desliza hacia abajo. ── */
  var ACOMODOS = {
    a: { gua: "dentro", grupos: [{ filas: 4, orden: ["valencia", "imagen", "agenda", "necesita", "avisos", "areas", "familia", "sonando", "casa", "spacio"], tam: { valencia: [4, 1], imagen: [2, 2] } }],
      tel: { valencia: [2, 236], casa: [1, 150], spacio: [1, 150] } },
    b: { piso: 30, pisoTel: 40, grupos: [
      { filas: 2, orden: ["valencia", "guate", "familia", "sonando", "casa"], tam: { valencia: [4, 1] } },
      { filas: 2, orden: ["agenda", "necesita", "avisos", "areas", "spacio"], tam: { agenda: [2, 2] } }],
      tel: { familia: [2, 226], casa: [2, 120], spacio: [2, 120] } },
    c: { paginas: true, grupos: [
      { filas: 3, orden: ["valencia", "guate", "casa", "familia", "sonando", "spacio"], tam: { valencia: [4, 2] } },
      { filas: 3, orden: ["imagen", "agenda", "necesita", "avisos", "areas"], tam: { imagen: [2, 3], agenda: [2, 2], areas: [4, 1] } }],
      tel: { familia: [2, 226], casa: [1, 150], spacio: [1, 150] } }
  };
  var ALTO = { valencia: 140, guate: 160, imagen: 260, agenda: 236, necesita: 180, avisos: 156, areas: 170, familia: 160, sonando: 158, casa: 150, spacio: 150 }, GAP_T = 10;
  var BLOQUES = ["valencia", "guate", "imagen", "agenda", "necesita", "avisos", "areas", "familia", "sonando", "casa", "spacio"];
  function region(i, W, H) {
    var a = ACOMODOS[T.aco];
    if (a.paginas) return { x: i * (W + 40), y: 0, w: W, h: H - 28 };
    if (a.piso) { var h = (H - a.piso) / 2; return { x: 0, y: i ? h + a.piso : 0, w: W, h: h }; }
    return { x: 0, y: 0, w: W, h: H };
  }
  function empacar(i, W, H) {
    var g = ACOMODOS[T.aco].grupos[i], R = region(i, W, H), F = g.filas, cw = (R.w - GAP * (COLS - 1)) / COLS, rh = (R.h - GAP * (F - 1)) / F, occ = [], res = {};
    g.orden.forEach(function (k) {
      var t = g.tam[k] || [2, 1], bw = t[0], bh = t[1];
      for (var r = 0; r < 12; r++) for (var c = 0; c <= COLS - bw; c++) {
        var libre = true;
        for (var y = r; y < r + bh && libre; y++) { occ[y] = occ[y] || [0, 0, 0, 0, 0, 0]; for (var x = c; x < c + bw; x++) if (occ[y][x]) { libre = false; break; } }
        if (!libre) continue;
        for (y = r; y < r + bh; y++) for (x = c; x < c + bw; x++) occ[y][x] = 1;
        res[k] = { x: R.x + c * (cw + GAP), y: R.y + r * (rh + GAP), w: bw * cw + (bw - 1) * GAP, h: bh * rh + (bh - 1) * GAP, tam: bw + "x" + bh, g: i };
        return;
      }
    });
    return res;
  }
  /* El teléfono: lo largo ocupa las 2 columnas; lo corto, una, y llena el hueco que deje otro (nunca uno encima de otro).
     En C, la página que no se ve queda a un lado (x); en B, el segundo piso empieza debajo del primero. */
  function empacarTel(i, W, y0) {
    var a = ACOMODOS[T.aco], g = a.grupos[i], x0 = a.paginas ? (i - T.pag) * (W + 40) : 0, cw = (W - GAP_T) / 2, col = [0, 0], huecos = [], res = {};
    g.orden.forEach(function (k) {
      var t = a.tel[k] || [2, ALTO[k] || 150], hh = t[1], c, y;
      if (t[0] === 2) {
        y = Math.max(col[0], col[1]); c = col[0] < col[1] ? 0 : 1;
        if (col[c] < y) huecos.push({ c: c, y: col[c], h: y - col[c] - GAP_T });
        col[0] = col[1] = y + hh + GAP_T; res[k] = { x: x0, y: y0 + y, w: W, h: hh, tam: "tf", g: i }; return;
      }
      var hu = huecos.filter(function (u) { return u.h >= hh - .5; })[0];
      if (hu) { huecos.splice(huecos.indexOf(hu), 1); c = hu.c; y = hu.y; }
      else { c = col[0] <= col[1] ? 0 : 1; y = col[c]; col[c] += hh + GAP_T; }
      res[k] = { x: x0 + c * (cw + GAP_T), y: y0 + y, w: cw, h: hh, tam: "th", g: i };
    });
    res._alto = Math.max(col[0], col[1]) - GAP_T; return res;
  }

  /* ── El estilo Automático: vidrio claro (B) de día, oscuro (A) de la puesta al amanecer en Valencia ── */
  function estiloAhora(ms) {
    var F = w.AlmaFondo; if (!F || !F.puesta || !F.amanecer) return "b";
    var f = new Date(ms), pu = +F.puesta(f), am = +F.amanecer(f);
    return ms < am || ms >= pu ? "a" : "b";
  }
  function estilo(lento) {
    var k = estiloAhora(Date.now()), h = d.documentElement;
    h.style.setProperty("--tbo-fundido", lento ? "9s" : "0s");
    if (h.getAttribute("data-tbo-estilo") !== k) h.setAttribute("data-tbo-estilo", k);
  }

  /* ── La hoja de estilo (la del prototipo v9; las clases llevan «tbo-» para no chocar con las de la página) ── */
  var CSS = [
    "@property --tbo-tx{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-sub{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-card{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-card2{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-borde{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-velo{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-rail{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-activo{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-activo-tx{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-flip{syntax:'<color>';inherits:true;initial-value:transparent}",
    "@property --tbo-flip-tx{syntax:'<color>';inherits:true;initial-value:transparent}@property --tbo-linea{syntax:'<color>';inherits:true;initial-value:transparent}",
    ":root{--tbo-c1:#9CC9A4;--tbo-c2:#EBC97C;--tbo-c3:#E9826A;--tbo-c4:#9DB2D6;--tbo-tinta:#1E1C1C;--tbo-blur:26px;",
    "--tbo-tx:#2F2E2E;--tbo-sub:rgba(47,46,46,.6);--tbo-card:rgba(255,252,249,.58);--tbo-card2:rgba(52,50,50,.78);--tbo-borde:rgba(255,255,255,.55);--tbo-velo:rgba(255,250,246,.08);--tbo-rail:rgba(255,252,249,.45);--tbo-activo:rgba(47,46,46,.88);--tbo-activo-tx:#FFFDFB;--tbo-flip:#3E3D3D;--tbo-flip-tx:#FFFDFB;--tbo-linea:rgba(47,46,46,.12);",
    "transition:--tbo-tx var(--tbo-fundido,0s) ease,--tbo-sub var(--tbo-fundido,0s) ease,--tbo-card var(--tbo-fundido,0s) ease,--tbo-card2 var(--tbo-fundido,0s) ease,--tbo-borde var(--tbo-fundido,0s) ease,--tbo-velo var(--tbo-fundido,0s) ease,--tbo-rail var(--tbo-fundido,0s) ease,--tbo-activo var(--tbo-fundido,0s) ease,--tbo-activo-tx var(--tbo-fundido,0s) ease,--tbo-flip var(--tbo-fundido,0s) ease,--tbo-flip-tx var(--tbo-fundido,0s) ease,--tbo-linea var(--tbo-fundido,0s) ease}",
    ":root[data-tbo-estilo=a]{--tbo-tx:#F5F0EB;--tbo-sub:rgba(245,240,235,.62);--tbo-card:rgba(30,27,27,.55);--tbo-card2:rgba(12,11,11,.72);--tbo-borde:rgba(255,255,255,.1);--tbo-velo:rgba(18,14,14,.52);--tbo-rail:rgba(14,13,13,.55);--tbo-activo:rgba(255,255,255,.92);--tbo-activo-tx:#1E1C1C;--tbo-flip:#2B2928;--tbo-flip-tx:#F5F0EB;--tbo-linea:rgba(255,255,255,.14)}",
    /* la capa: dentro de la de la roca, debajo de ella; escondida (sin pintarse) mientras no está abierta */
    ".tbo{position:absolute;inset:0;color:var(--tbo-tx);font-family:Montserrat,system-ui,sans-serif;-webkit-font-smoothing:antialiased;text-align:left;user-select:none;-webkit-user-select:none;visibility:hidden;opacity:0;pointer-events:none;transition:opacity .6s ease,visibility 0s linear .7s}",
    "html.tbo-on .tbo{visibility:visible;opacity:1;pointer-events:auto;transition:opacity .6s ease,visibility 0s}",
    ".tbo-velo{position:absolute;inset:0;background:var(--tbo-velo)}",
    ".tbo button{font-family:inherit;-webkit-tap-highlight-color:transparent}",
    /* el menú de la izquierda */
    ".tbo-rail{position:absolute;left:calc(14px + env(safe-area-inset-left,0px));top:calc(14px + env(safe-area-inset-top,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));width:92px;box-sizing:border-box;border-radius:26px;background:var(--tbo-rail);backdrop-filter:blur(var(--tbo-blur)) saturate(1.3);-webkit-backdrop-filter:blur(var(--tbo-blur)) saturate(1.3);box-shadow:inset 0 0 0 1px var(--tbo-borde);display:flex;flex-direction:column;align-items:center;padding:12px 0;gap:2px;transition:opacity .22s ease}",
    ".tbo-rail button{flex:0 1 58px;min-height:40px;width:74px;border:0;border-radius:18px;background:transparent;color:inherit;display:grid;justify-items:center;align-content:center;gap:3px;padding:0;font:500 11px Montserrat,sans-serif;cursor:pointer;transition:background .3s,color .3s,transform .2s}",
    ".tbo-rail button svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    ".tbo-rail button.tbo-on{background:var(--tbo-activo);color:var(--tbo-activo-tx);font-weight:600}",
    ".tbo-rail button:active{transform:scale(.94)}",
    ".tbo-rail .tbo-volver{flex:none;height:46px;margin-bottom:8px;grid-auto-flow:column;gap:3px;font-weight:600;background:rgba(127,127,127,.18)}",
    ".tbo-rail .tbo-volver svg{width:17px;height:17px}",
    ".tbo-hueco{flex:none;height:88px;width:100%;margin-top:auto}",
    ".tbo-tira{display:contents}",
    ".tbo-nom{display:block}.tbo-goo{display:none}.tbo-svgf{position:absolute;width:0;height:0}",
    "html.tbo-morf .tbo-rail{opacity:0;transition:none}",
    ".tbo-rail.tbo-llega button{animation:tbo-izq .5s cubic-bezier(.2,.85,.25,1) both;animation-delay:calc(var(--i,0) * 32ms)}",
    "@keyframes tbo-izq{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}",
    /* el botón que se vuelve menú */
    ".tbo-funde{position:absolute;z-index:3;pointer-events:none;overflow:hidden;box-sizing:border-box;background:var(--tbo-rail);backdrop-filter:blur(var(--tbo-blur)) saturate(1.3);-webkit-backdrop-filter:blur(var(--tbo-blur)) saturate(1.3);box-shadow:inset 0 0 0 1px var(--tbo-borde),0 20px 40px -28px rgba(0,0,0,.45)}",
    ".tbo-funde .tbo-tinte{position:absolute;inset:0;background:var(--tbo-activo)}",
    ".tbo-funde .tbo-ico{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:4px;color:var(--tbo-activo-tx);font:600 15px Montserrat,sans-serif;white-space:nowrap}",
    ".tbo-funde .tbo-ico svg{width:40px;height:40px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}",
    /* las pantallas */
    ".tbo-pantallas{position:absolute;left:calc(120px + env(safe-area-inset-left,0px));top:calc(14px + env(safe-area-inset-top,0px));right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px))}",
    ".tbo-pantalla{position:absolute;inset:0;opacity:0;pointer-events:none;transform:translateX(26px);visibility:hidden;transition:opacity .45s ease,transform .55s cubic-bezier(.2,.8,.2,1),visibility 0s linear .55s}",
    ".tbo-pantalla.tbo-on{opacity:1;pointer-events:auto;transform:none;visibility:visible;transition-delay:0s}",
    "html.tbo-morf .tbo-pantallas{opacity:0}.tbo-pantallas{transition:opacity .5s ease}",
    /* el bloque: vidrio con sombra de tope fijo (nunca crece: Hub #1367) */
    ".tbo-c{position:absolute;box-sizing:border-box;border-radius:26px;background:var(--tbo-card);backdrop-filter:blur(var(--tbo-blur)) saturate(1.35);-webkit-backdrop-filter:blur(var(--tbo-blur)) saturate(1.35);box-shadow:inset 0 0 0 1px var(--tbo-borde),0 20px 40px -28px rgba(0,0,0,.45);padding:20px 22px;overflow:hidden;min-width:0;min-height:0;container-type:size;cursor:pointer}",
    ".tbo-c.tbo-fuera{visibility:hidden}",
    ".tbo-c.tbo-sin{display:none}",
    ".tbo-t{font:600 11.5px Montserrat,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:var(--tbo-sub)}",
    ".tbo-s{font:500 13px Montserrat,sans-serif;color:var(--tbo-sub)}",
    ".tbo-fila2{display:flex;align-items:center;justify-content:space-between;gap:10px}",
    ".tbo-pill{font:700 10px Montserrat,sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:5px 9px;border-radius:999px;background:var(--tbo-c1);color:var(--tbo-tinta);white-space:nowrap}",
    ".tbo-falta{margin-top:12px;font:500 14px/1.35 Montserrat,sans-serif;color:var(--tbo-sub)}",
    ".tbo-am{font-size:.72em;font-weight:inherit;letter-spacing:0;opacity:.8}b:has(>.tbo-am){white-space:nowrap}",
    ".tbo-entra .tbo-c{animation:tbo-cae .9s cubic-bezier(.2,.85,.25,1) both;animation-delay:calc(var(--i,0) * 75ms + 120ms)}",
    "@keyframes tbo-cae{0%{opacity:0;transform:translateY(-46px) scale(.97)}55%{opacity:1;transform:translateY(6px)}78%{transform:translateY(-2px)}100%{opacity:1;transform:none}}",
    /* el reloj de paletas */
    ".tbo-flip{display:flex;gap:10px;align-items:center}",
    ".tbo-dig{position:relative;width:var(--w,98px);height:var(--h,132px);border-radius:12px;background:var(--tbo-flip);color:var(--tbo-flip-tx);font:600 var(--f,104px)/1 Montserrat,sans-serif;perspective:400px;box-shadow:0 10px 18px -10px rgba(0,0,0,.5);font-variant-numeric:tabular-nums}",
    ".tbo-mitad{position:absolute;left:0;right:0;height:50%;overflow:hidden;background:inherit;display:flex;justify-content:center}",
    ".tbo-mitad span{display:block;line-height:var(--h,132px);height:var(--h,132px)}",
    ".tbo-arr{top:0;border-radius:12px 12px 0 0}.tbo-aba{bottom:0;border-radius:0 0 12px 12px}.tbo-aba span{margin-top:calc(var(--h,132px) / -2)}",
    ".tbo-dig::after{content:'';position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:rgba(0,0,0,.45);z-index:3}",
    ".tbo-gira-a{z-index:2;transform-origin:bottom;backface-visibility:hidden;animation:tbo-giraA .32s ease-in both}",
    ".tbo-gira-b{z-index:2;transform-origin:top;backface-visibility:hidden;animation:tbo-giraB .32s .32s ease-out both}",
    "@keyframes tbo-giraA{to{transform:rotateX(-90deg)}}@keyframes tbo-giraB{from{transform:rotateX(90deg)}to{transform:none}}",
    ".tbo-dos{font:600 60px Montserrat,sans-serif;opacity:.55;margin:0 2px}",
    ".tbo-flip.tbo-chico{gap:5px;--w:40px;--h:54px;--f:40px}.tbo-chico .tbo-dig{border-radius:7px}.tbo-chico .tbo-dos{font-size:26px}",
    ".tbo-fecha{font:600 20px Montserrat,sans-serif}",
    /* Valencia según su tamaño */
    ".tbo-val .tbo-flip{margin-top:22px;--w:112px;--h:142px;--f:114px;gap:12px}",
    ".tbo-val[data-tam='2x1'] .tbo-flip{margin-top:12px;--w:56px;--h:76px;--f:60px;gap:6px}.tbo-val[data-tam='2x1'] .tbo-dos{font-size:32px;margin:0}.tbo-val[data-tam='2x1'] .tbo-fecha{font-size:13px}",
    ".tbo-val[data-tam='4x1'] .tbo-flip{margin-top:10px;--w:80px;--h:104px;--f:86px}.tbo-val[data-tam='4x1'] .tbo-dos{font-size:48px}",
    ".tbo-val[data-tam='4x2']{display:flex;flex-direction:column}.tbo-val[data-tam='4x2'] .tbo-flip{margin:auto 0;padding-bottom:20px;--w:128px;--h:168px;--f:136px;gap:14px}.tbo-val[data-tam='4x2'] .tbo-dos{font-size:76px}.tbo-val[data-tam='4x2'] .tbo-fecha{font-size:24px}",
    /* A ajustada (Juan, 5-dic-2026): Guatemala y el clima, secundarios dentro de Valencia */
    ".tbo-val.tbo-conGua{display:flex;flex-direction:column}",
    ".tbo-val.tbo-conGua .tbo-fila2,.tbo-val.tbo-conGua>.tbo-flip{width:66%}.tbo-val.tbo-conGua .tbo-fila2{padding-right:18px;box-sizing:border-box}",
    ".tbo-val.tbo-conGua[data-tam]>.tbo-flip{margin:auto 0 4px;--w:78px;--h:100px;--f:88px;gap:8px}.tbo-val.tbo-conGua[data-tam]>.tbo-flip .tbo-dos{font-size:44px;margin:0}.tbo-val.tbo-conGua[data-tam] .tbo-fecha{font-size:15px}",
    ".tbo-val>.tbo-gua.tbo-dentro{position:absolute;left:auto;right:0;top:0;bottom:0;width:31%;height:auto;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;box-shadow:none;border-radius:0;border-left:1px solid var(--tbo-linea);padding:20px 20px 16px 18px;display:flex;flex-direction:column;opacity:.82;animation:none;transform:none}",
    ".tbo-gua .tbo-fila2{margin-top:12px;justify-content:flex-start;gap:12px}",
    ".tbo-gua.tbo-dentro .tbo-fila2{margin-top:10px;gap:4px 8px;flex-wrap:wrap}",
    ".tbo-gua.tbo-dentro .tbo-chico{--w:24px;--h:33px;--f:25px;gap:3px}.tbo-gua.tbo-dentro .tbo-chico .tbo-dig{border-radius:5px}.tbo-gua.tbo-dentro .tbo-chico .tbo-dos{font-size:16px}.tbo-gua.tbo-dentro .tbo-fila2 .tbo-s{font-size:12px}",
    ".tbo-clima{display:flex;align-items:center;gap:10px;margin-top:14px}.tbo-clima .tbo-g{font:300 38px Montserrat,sans-serif;letter-spacing:-.02em}.tbo-sol{width:44px;height:44px;flex:none}",
    ".tbo-gua.tbo-dentro .tbo-clima{margin-top:auto;gap:8px}.tbo-gua.tbo-dentro .tbo-clima .tbo-g{font-size:24px}.tbo-gua.tbo-dentro .tbo-sol{width:26px;height:26px}.tbo-gua.tbo-dentro .tbo-clima .tbo-s{font-size:11px;line-height:1.25}",
    ".tbo-gua.tbo-dentro .tbo-falta{margin-top:auto;font-size:12px}",
    /* las listas de los bloques de antes */
    ".tbo-lv{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:7px}",
    ".tbo-lv li{display:flex;align-items:center;gap:10px;min-width:0;font:500 14px/1.3 Montserrat,sans-serif}",
    ".tbo-lv li>b{flex:none;font:700 10.5px Montserrat,sans-serif;padding:4px 9px;border-radius:999px;background:rgba(127,127,127,.18);font-variant-numeric:tabular-nums}",
    ".tbo-lv li>span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tbo-av li>b{background:color-mix(in srgb,var(--tbo-c4) 60%,transparent)}",
    ".tbo-prox{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center;margin-top:10px}.tbo-prox>span{min-width:0}",
    ".tbo-prox>b{font:400 38px/1 Valky,Georgia,serif;font-variant-numeric:tabular-nums}",
    ".tbo-prox em{display:block;font:400 21px/1.1 Valky,Georgia,serif;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tbo-prox small{display:block;margin-top:3px;font:500 12px Montserrat,sans-serif;color:var(--tbo-sub)}",
    "@container (max-height:170px){.tbo-agl li:nth-child(n+2){display:none}.tbo-agl{margin-top:8px}.tbo-prox{margin-top:8px}.tbo-fam .tbo-ev{padding:6px 0;font-size:13.5px}}",
    "@container (min-height:300px){.tbo-prox>b{font-size:54px}.tbo-prox em{font-size:26px;white-space:normal}.tbo-prox{margin-top:18px}.tbo-agl{margin-top:18px;gap:10px}}",
    ".tbo-ns{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px}",
    ".tbo-ns li{display:flex;align-items:center;gap:7px;min-width:0;transition:opacity .5s}.tbo-ns li>span{flex:1;min-width:0}",
    ".tbo-ns em{display:block;font:500 13.5px/1.2 Montserrat,sans-serif;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".tbo-ns small{display:block;font:600 9.5px Montserrat,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--tbo-sub)}",
    ".tbo-ns button{flex:none;height:30px;min-width:40px;padding:0 11px;border-radius:999px;font:700 12px Montserrat,sans-serif;cursor:pointer}",
    ".tbo-si{border:0;background:var(--tbo-tx);color:var(--tbo-card2)}:root:not([data-tbo-estilo=a]) .tbo-si{color:#FFFDFB}",
    ".tbo-ver{border:1px solid rgba(127,127,127,.45);background:transparent;color:inherit}",
    ".tbo-ns li.tbo-hecho{opacity:.45}.tbo-ns li.tbo-hecho button{visibility:hidden}",
    "@container (min-height:190px){.tbo-ns em{white-space:normal}.tbo-ns{gap:10px;margin-top:14px}}",
    "@container (min-height:300px){.tbo-ns{gap:12px;margin-top:16px}.tbo-ns em{font-size:15px}}",
    ".tbo-ar{list-style:none;margin:10px 0 0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:2px 16px}",
    ".tbo-ar li{display:grid;grid-template-columns:9px 1fr auto;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid rgba(127,127,127,.16);font:500 13px Montserrat,sans-serif;min-width:0}",
    ".tbo-ar li i{width:9px;height:9px;border-radius:50%;background:var(--e);box-shadow:0 0 0 3px color-mix(in srgb,var(--e) 28%,transparent)}",
    ".tbo-ar li span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tbo-ar li b{font:400 20px/1 Valky,Georgia,serif}",
    "@container (min-width:520px) and (min-height:190px){.tbo-ar{grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px}.tbo-ar li{grid-template-columns:auto 1fr;gap:12px;padding:12px 14px;border:0;border-radius:18px;background:color-mix(in srgb,var(--e) 55%,transparent);color:var(--tbo-tinta)}.tbo-ar li i{display:none}.tbo-ar li b{font-size:34px;order:-1}.tbo-ar li span{font-size:13px;font-weight:600}}",
    ".tbo-fam .tbo-ev{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;padding:9px 0;border-top:1px solid rgba(127,127,127,.18);font:500 14px Montserrat,sans-serif}.tbo-fam .tbo-ev:first-of-type{border-top:0}.tbo-fam .tbo-ev b{font-weight:600}",
    ".tbo-frase{display:none;quotes:none;margin-top:10px;font:300 19px/1.25 Valky,Georgia,serif;color:var(--tbo-tx)}@container (min-height:190px){.tbo-frase{display:block}}",
    /* la Imagen del día: su nombre sobre un velo, nunca directo sobre la foto */
    ".tbo-c.tbo-imagen{padding:0}",
    ".tbo-foto,.tbo-fondoDia{background:radial-gradient(circle at 50% 57%,#FFE7C2 0 6.5%,rgba(255,231,194,0) 6.8%),radial-gradient(ellipse 60% 40% at 50% 58%,rgba(255,186,140,.7),transparent 70%),linear-gradient(180deg,#F2D4BC 0%,#EBAE8E 36%,#C97C72 58%,#6E5468 59.5%,#4A4258 76%,#2F2C3C 100%);background-size:cover;background-position:center}",
    ".tbo-foto{position:absolute;inset:0}",
    ".tbo-pieFoto{position:absolute;left:0;right:0;bottom:0;padding:48px 20px 18px;color:#FFFDFB;background:linear-gradient(to top,rgba(30,22,20,.74),rgba(30,22,20,0))}",
    ".tbo-pieFoto span{display:block;font:600 10.5px Montserrat,sans-serif;letter-spacing:.2em;text-transform:uppercase;opacity:.85}",
    ".tbo-pieFoto b{display:block;margin-top:4px;font:400 30px/1.05 Valky,Georgia,serif}",
    ".tbo-pieFoto small{display:block;margin-top:4px;font:500 12.5px Montserrat,sans-serif;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    /* B · Dos pisos: la Imagen del día de fondo, difuminada, y su nombre entre los pisos */
    ".tbo-fondoDia{position:absolute;inset:-40px;filter:blur(22px) saturate(1.1);opacity:0;visibility:hidden;transition:opacity 1.2s ease,visibility 0s linear 1.2s}",
    ".tbo[data-acomodo=b][data-pantalla=inicio] .tbo-fondoDia{opacity:1;visibility:visible;transition-delay:0s}",
    ".tbo-pieDia{position:absolute;right:6px;display:none;padding:4px 12px;border-radius:999px;background:rgba(20,18,18,.42);color:#F5F0EB;font:500 11.5px Montserrat,sans-serif}",
    ".tbo[data-acomodo=b] .tbo-pieDia{display:block}",
    /* C · Páginas: la pista se desliza y los puntitos abajo */
    ".tbo-pista{position:absolute;inset:0;transition:transform .6s cubic-bezier(.2,.8,.2,1)}",
    ".tbo-ini{overflow:visible}.tbo[data-acomodo=c] .tbo-ini{clip-path:inset(-400px 0 -80px 0)}",
    ".tbo-puntos{position:absolute;left:50%;bottom:0;transform:translateX(-50%);display:none;gap:4px}.tbo[data-acomodo=c] .tbo-puntos{display:flex}",
    ".tbo-puntos button{width:22px;height:22px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}",
    ".tbo-puntos button::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--tbo-tx);opacity:.32;transition:opacity .3s,width .3s}",
    ".tbo-puntos button[aria-selected=true]::before{opacity:.9;width:20px;border-radius:4px}",
    /* Ajustes del Tablero y las pantallas que todavía no llegan */
    ".tbo-pan{position:absolute;inset:0;display:grid;align-content:start;gap:14px}",
    ".tbo-pan .tbo-c{position:relative;cursor:default}",
    ".tbo-pan h2{margin:6px 0 4px;font:300 34px/1.1 Valky,Georgia,serif}",
    ".tbo-aco{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:14px}",
    ".tbo-aco button{border:0;border-radius:18px;padding:16px;text-align:left;background:rgba(127,127,127,.16);color:inherit;cursor:pointer;display:grid;gap:4px;transition:background .3s,color .3s,transform .15s}",
    ".tbo-aco button b{font:600 16px Montserrat,sans-serif}.tbo-aco button small{font:500 12.5px/1.35 Montserrat,sans-serif;opacity:.75}",
    ".tbo-aco button[aria-pressed=true]{background:var(--tbo-activo);color:var(--tbo-activo-tx)}.tbo-aco button:active{transform:scale(.97)}",
    ".tbo-otra{display:grid;place-content:center;text-align:center;min-height:260px;color:var(--tbo-sub)}.tbo-otra b{font:300 34px Valky,Georgia,serif;color:var(--tbo-tx);margin-bottom:6px}",
    /* ── El teléfono (Juan, 5-dic-2026: B): la barra abajo, donde llega el pulgar; la roca chica al principio, los iconos que
       se deslizan de lado y «‹ Alma» al final; los bloques en 2 columnas que se deslizan hacia abajo ── */
    ".tbo-tel .tbo-rail{left:calc(8px + env(safe-area-inset-left,0px));right:calc(8px + env(safe-area-inset-right,0px));top:auto;bottom:calc(8px + env(safe-area-inset-bottom,0px));width:auto;height:64px;flex-direction:row;padding:0 8px;border-radius:32px;gap:6px}",
    ".tbo-tel .tbo-tira{order:1;display:flex;flex:1 1 auto;min-width:0;height:100%;align-items:center;gap:2px;padding:0 4px;position:relative;overflow:hidden;touch-action:none;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 4px,#000 calc(100% - 24px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 4px,#000 calc(100% - 24px),transparent 100%)}",
    /* la lente de la barra (pintarBarra): cada botón va en su lugar; el fondo de lo seleccionado lo pone la gota */
    ".tbo-tel .tbo-tira button{position:absolute;top:8px;left:0;width:50px;height:48px;min-height:0;border-radius:16px;font-size:0;display:flex;align-items:center;justify-content:flex-start;gap:0;padding:0 0 0 13.5px;overflow:hidden;background:transparent;z-index:1;transition:transform .2s}",
    ".tbo-tel .tbo-tira button.tbo-on{background:transparent;color:var(--tbo-activo-tx)}.tbo-tel .tbo-tira button.tbo-luz{color:var(--tbo-activo-tx)}",
    ".tbo-tel .tbo-tira button svg{flex:none;width:23px;height:23px}",
    ".tbo-tel .tbo-tira .tbo-nom{font:600 12px Montserrat,sans-serif;white-space:nowrap;margin-left:7px;opacity:0;color:var(--tbo-activo-tx)}",
    ".tbo-tel .tbo-goo{display:block;position:absolute;inset:0;filter:url(#tbo-goo);pointer-events:none;z-index:0}.tbo-tel.tbo-quieta .tbo-goo{filter:none}",
    ".tbo-tel .tbo-gota,.tbo-tel .tbo-gotita{position:absolute;display:block;left:4px;top:8px;width:50px;height:48px;background:var(--tbo-activo);border-radius:16px}",
    ".tbo-tel .tbo-gotita{width:14px;height:14px;top:25px;border-radius:50%;opacity:0}",
    ".tbo-tel .tbo-rail button{flex:none;width:50px;height:48px;min-height:0;border-radius:16px;font-size:0;gap:0}.tbo-tel .tbo-rail button svg{width:23px;height:23px}",
    ".tbo-tel .tbo-rail .tbo-volver{order:2;width:50px;height:44px;margin:0;font-size:9px;grid-auto-flow:row;gap:1px}.tbo-tel .tbo-rail .tbo-volver svg{width:16px;height:16px}",
    ".tbo-tel .tbo-hueco{order:0;width:46px;height:46px;margin:0}",
    ".tbo-tel .tbo-rail.tbo-llega button{animation-name:tbo-arr}@keyframes tbo-arr{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}",
    ".tbo-tel .tbo-funde .tbo-ico{font-size:11px;gap:2px}.tbo-tel .tbo-funde .tbo-ico svg{width:26px;height:26px}",
    ".tbo-tel .tbo-pantallas{left:calc(8px + env(safe-area-inset-left,0px));right:calc(8px + env(safe-area-inset-right,0px));top:calc(12px + env(safe-area-inset-top,0px));bottom:calc(80px + env(safe-area-inset-bottom,0px))}",
    ".tbo-tel .tbo-pista{overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-y;padding-top:6px}.tbo-tel .tbo-pista::-webkit-scrollbar{display:none}",
    ".tbo-tel[data-acomodo=c] .tbo-pista{bottom:28px}.tbo-tel[data-acomodo=c] .tbo-c{transition:left .6s cubic-bezier(.2,.8,.2,1)}",
    ".tbo-relleno{position:absolute;left:0;width:1px;height:1px}",
    ".tbo-tel .tbo-c{border-radius:22px}.tbo-tel .tbo-c:not(.tbo-imagen){padding:15px 16px}",
    ".tbo-tel .tbo-val>.tbo-flip{margin-top:10px;--w:52px;--h:72px;--f:56px;gap:6px}.tbo-tel .tbo-val>.tbo-flip .tbo-dos{font-size:30px;margin:0}.tbo-tel .tbo-fecha{font-size:12.5px}",
    ".tbo-tel .tbo-fila2{flex-wrap:wrap;row-gap:2px}",
    /* A en el teléfono: Guatemala y el clima debajo de Valencia, en el mismo bloque, más chicos y más tenues */
    ".tbo-tel .tbo-val.tbo-conGua .tbo-fila2,.tbo-tel .tbo-val.tbo-conGua>.tbo-flip{width:auto;padding-right:0}",
    ".tbo-tel .tbo-val.tbo-conGua[data-tam]>.tbo-flip{margin:10px 0 0;--w:52px;--h:72px;--f:56px;gap:6px}.tbo-tel .tbo-val.tbo-conGua[data-tam]>.tbo-flip .tbo-dos{font-size:30px}.tbo-tel .tbo-val.tbo-conGua[data-tam] .tbo-fecha{font-size:12.5px}",
    ".tbo-tel .tbo-val>.tbo-gua.tbo-dentro{left:0;right:0;top:auto;bottom:0;width:auto;height:92px;border-left:0;border-top:1px solid var(--tbo-linea);padding:12px 16px;display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto 1fr;column-gap:12px;align-items:center}",
    ".tbo-tel .tbo-gua.tbo-dentro>.tbo-t{grid-column:1}.tbo-tel .tbo-gua.tbo-dentro>.tbo-fila2{grid-column:1;margin-top:6px}",
    ".tbo-tel .tbo-gua.tbo-dentro>.tbo-climaL{grid-column:2;grid-row:1 / 3;justify-self:end;min-width:0}.tbo-tel .tbo-gua.tbo-dentro .tbo-clima{margin-top:0}.tbo-tel .tbo-gua.tbo-dentro .tbo-falta{margin-top:0;text-align:right}",
    ".tbo-tel .tbo-pan h2{font-size:28px}.tbo-tel .tbo-aco{grid-template-columns:1fr}.tbo-tel .tbo-pan{overflow-y:auto}",
    "@media (prefers-reduced-motion:reduce){.tbo *,.tbo *::before,.tbo *::after{animation-duration:.01ms!important;animation-delay:0ms!important;transition-duration:.01ms!important}}"
  ].join("\n");

  /* ── Armar la capa (una vez, al abrir por primera vez) ── */
  function svg(path, extra) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (extra || "") + ">" + path + "</svg>"; }
  function armar() {
    if (T.el) return T.el;
    if (!d.getElementById("tbo-css")) { var st = d.createElement("style"); st.id = "tbo-css"; st.textContent = CSS; d.head.appendChild(st); }
    var r = d.createElement("div"); r.className = "tbo"; r.setAttribute("role", "region"); r.setAttribute("aria-label", "Tablero");
    var rail = '<nav class="tbo-rail" aria-label="Menú del Tablero"><button type="button" class="tbo-volver" aria-label="Volver con Alma">' +
      svg('<path d="M15 5l-7 7 7 7"/>') + "Alma</button>" +
      '<div class="tbo-tira"><div class="tbo-goo" aria-hidden="true"><i class="tbo-gota"></i><i class="tbo-gotita"></i></div>' +
      MENU.map(function (m, i) { return '<button type="button" data-p="' + m[0] + '" style="--i:' + i + '" aria-label="' + m[1] + '">' + svg(ICO[m[0]]) + '<span class="tbo-nom">' + m[1] + "</span></button>"; }).join("") + "</div>" +
      '<i class="tbo-hueco" aria-hidden="true"></i></nav>';
    var blq = BLOQUES.map(function (k, i) { return '<div class="tbo-c tbo-' + k + (k === "valencia" ? " tbo-val" : k === "guate" ? " tbo-gua" : k === "imagen" ? " tbo-imagen" : k === "familia" ? " tbo-fam" : "") + '" data-k="' + k + '" style="--i:' + i + '"></div>'; }).join("");
    r.innerHTML = '<div class="tbo-velo"></div><div class="tbo-fondoDia"></div>' + rail +
      '<div class="tbo-pantallas">' +
        '<section class="tbo-pantalla tbo-ini tbo-on" data-p="inicio" aria-label="Inicio"><div class="tbo-pista">' + blq +
          '<div class="tbo-pieDia" aria-hidden="true">Imagen del día · <b>Spacio AM</b></div><i class="tbo-relleno" aria-hidden="true"></i></div>' +
          '<div class="tbo-puntos" role="tablist" aria-label="Páginas del Tablero"><button type="button" data-pg="0" aria-label="Página 1"></button><button type="button" data-pg="1" aria-label="Página 2"></button></div></section>' +
        '<section class="tbo-pantalla" data-p="ajustes" aria-label="Ajustes del Tablero"><div class="tbo-pan"><div class="tbo-c"><span class="tbo-t">Ajustes del Tablero</span><h2>Acomodo</h2>' +
          '<div class="tbo-s">Cómo se reparten los bloques del Inicio. Se guarda en este aparato.</div><div class="tbo-aco">' +
          '<button type="button" data-aco="a"><b>A · Mezcla</b><small>Valencia arriba con Guatemala y el clima; todo en una rejilla.</small></button>' +
          '<button type="button" data-aco="b"><b>B · Dos pisos</b><small>Arriba los del Kindle, abajo los de antes; la Imagen del día de fondo.</small></button>' +
          '<button type="button" data-aco="c"><b>C · Páginas</b><small>Página 1 la del Kindle, página 2 la de antes; se pasan de lado.</small></button>' +
          "</div></div></div></section>" +
        '<section class="tbo-pantalla" data-p="otra"><div class="tbo-pan"><div class="tbo-c tbo-otra"><b></b><span></span></div></div></section>' +
      "</div>" +
      '<svg class="tbo-svgf" width="0" height="0" aria-hidden="true" focusable="false"><filter id="tbo-goo" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="5"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"/></filter></svg>';
    T.el = r;
    BLOQUES.forEach(function (k) { T.cards[k] = $('.tbo-c[data-k="' + k + '"]'); });
    /* Valencia y Guatemala: las paletas se arman una vez y solo giran */
    T.cards.valencia.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Valencia</span><span class="tbo-fecha"></span></div><div class="tbo-flip"></div>';
    T.cards.guate.innerHTML = '<span class="tbo-t">Guatemala</span><div class="tbo-fila2"><div class="tbo-flip tbo-chico"></div><span class="tbo-s tbo-mom"></span></div><div class="tbo-climaL"></div>';
    T.digV = paletas($(".tbo-flip", T.cards.valencia)); T.digG = paletas($(".tbo-flip", T.cards.guate));
    var img = T.cfg.imagen != null ? T.cfg.imagen : src ? src.replace(/js\/alma-tablero\.js.*$/, "assets/hub-hoy-v2.jpg") : "";
    T.img = /^(https?:|\.\.\/|\/)[^\s"'()<>]+$/.test(img) ? img : "";
    if (T.img) $(".tbo-fondoDia").style.backgroundImage = "url(" + T.img + ")";
    /* toques */
    $(".tbo-volver").addEventListener("click", function () { cerrar(); });
    /* en el teléfono el toque lo maneja la lente (arrastre()); aquí solo llega el teclado */
    $$(".tbo-rail [data-p]").forEach(function (b, k) { b.addEventListener("click", function () { if (!T.tel) return ir(b.getAttribute("data-p")); if (Date.now() - BAR.tragar > 400) irA(k); }); });
    arrastre($(".tbo-tira"));
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { medir(); pintarBarra(); });
    $$(".tbo-aco button").forEach(function (b) { b.addEventListener("click", function () { acomodo(b.getAttribute("data-aco")); ir("inicio"); }); });
    $$(".tbo-puntos button").forEach(function (b) { b.addEventListener("click", function (e) { e.stopPropagation(); pagina(+b.getAttribute("data-pg")); }); });
    var LLEVA = { valencia: "ciudades", guate: "ciudades", agenda: "enfoque", sonando: "musica", casa: "casa", spacio: "spacio", familia: "familia" };
    BLOQUES.forEach(function (k) {
      T.cards[k].addEventListener("click", function (e) {
        if (e.target.closest("button") || T.deslizo) return;
        if (k === "guate" && e.target.closest(".tbo-dentro") !== T.cards.guate && T.cards.guate.classList.contains("tbo-dentro")) return;
        e.stopPropagation();
        if (k === "necesita") return pendientes("");
        if (k === "avisos") return pendientes("noti");
        if (k === "areas") return T.cfg.abrir ? T.cfg.abrir("areas") : null;
        if (LLEVA[k]) ir(LLEVA[k]);
      });
    });
    /* C · Páginas: deslizar de lado pasa la página */
    var ini = $(".tbo-ini"), x0 = null;
    ini.addEventListener("pointerdown", function (e) { x0 = { x: e.clientX, y: e.clientY }; T.deslizo = false; });
    ini.addEventListener("pointerup", function (e) {
      var p = x0; x0 = null; if (!p || T.aco !== "c") return;
      var dx = e.clientX - p.x; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - p.y) * 1.5) { T.deslizo = true; pagina(dx < 0 ? 1 : 0); setTimeout(function () { T.deslizo = false; }, 60); }
    });
    return r;
  }
  function raiz() {
    var r = T.cfg.raiz ? (typeof T.cfg.raiz === "function" ? T.cfg.raiz() : T.cfg.raiz) : ov();
    if (!r) return null;
    armar();
    if (T.el.parentNode !== r) { var bg = r.querySelector(".san-ov-bg"); r.insertBefore(T.el, bg ? bg.nextSibling : r.firstChild); }
    return r;
  }
  function pendientes(tab) { try { if (w.SANav && SANav.pendientes) SANav.pendientes(tab || ""); else if (T.cfg.abrir) T.cfg.abrir(tab === "noti" ? "noti" : "pend"); } catch (e) {} }

  /* ── El reloj de paletas (prototipo v9) ── */
  function Digito(cont) {
    var el = d.createElement("div"); el.className = "tbo-dig"; var v = "0";
    el.innerHTML = '<div class="tbo-mitad tbo-arr"><span>0</span></div><div class="tbo-mitad tbo-aba"><span>0</span></div>'; cont.appendChild(el);
    var arr = el.querySelector(".tbo-arr span"), aba = el.querySelector(".tbo-aba span");
    return {
      forzar: function (n) { v = n; arr.textContent = aba.textContent = n; },
      poner: function (n) {
        if (n === v) return; var viejo = v; v = n;
        if (RM || !T.abierto) { arr.textContent = aba.textContent = n; return; }
        var fa = d.createElement("div"); fa.className = "tbo-mitad tbo-arr tbo-gira-a"; fa.innerHTML = "<span>" + viejo + "</span>";
        var fb = d.createElement("div"); fb.className = "tbo-mitad tbo-aba tbo-gira-b"; fb.innerHTML = "<span>" + n + "</span>";
        arr.textContent = n; el.appendChild(fa); el.appendChild(fb);
        setTimeout(function () { aba.textContent = n; fa.remove(); fb.remove(); }, 680);
      }
    };
  }
  function paletas(c) { var ds = []; for (var i = 0; i < 4; i++) { if (i === 2) { var s = d.createElement("span"); s.className = "tbo-dos"; s.textContent = ":"; c.appendChild(s); } ds.push(Digito(c)); } return ds; }
  function relojes(forzar) {
    var H = hora(), ahora = Date.now(), v = H.reloj(ahora, ZV), g = H.reloj(ahora, ZG), fV = fecha(ZV);
    /* el inicio (antes de abrir): la hora de Valencia y la fecha arriba, en 12 horas */
    var ar = d.getElementById("tb-hora");
    if (ar && v) { var t = H.texto(ahora, ZV), html = "<b>" + horaHtml(t) + "</b><span>" + esc(fV) + "</span>"; if (ar._h !== html) { ar._h = html; ar.innerHTML = html; } }
    if (!T.el || !v || !g) return;
    var dv = v.hhmm.replace(":", ""), dg = g.hhmm.replace(":", "");
    dv.split("").forEach(function (c, i) { if (forzar) T.digV[i].forzar(c); else setTimeout(function () { T.digV[i].poner(c); }, i * 110); });
    dg.split("").forEach(function (c, i) { if (forzar) T.digG[i].forzar(c); else T.digG[i].poner(c); });
    var fe = $(".tbo-fecha", T.cards.valencia), txt = fV + " · " + v.momento; if (fe.textContent !== txt) fe.textContent = txt;
    var mo = $(".tbo-mom", T.cards.guate); if (mo.textContent !== g.momento) mo.textContent = g.momento;
  }

  /* ── Los datos: lo que ya trae «inicio» (SANav.datos y las áreas) ── */
  function datosHoy() {
    if (T.cfg.datos) { try { return T.cfg.datos() || {}; } catch (e) { return {}; } }
    var s = null; try { s = w.SANav && SANav.datos ? SANav.datos() : null; } catch (e) {}
    return { pend: s && s.pend, noti: s && s.noti, areas: T.areas };
  }
  var COLOR_AREA = {};
  function colorArea(k) {
    if (COLOR_AREA[k]) return COLOR_AREA[k];
    var c = ""; try { var i = d.createElement("i"); i.className = "esf " + k; i.style.display = "none"; d.body.appendChild(i); c = getComputedStyle(i).getPropertyValue("--c").trim(); i.remove(); } catch (e) {}
    return (COLOR_AREA[k] = /^#[0-9a-f]{3,8}$|^rgb/i.test(c) ? c : "#9DB2D6");
  }
  function falta(t) { return '<div class="tbo-falta">' + esc(t) + "</div>"; }
  function cuenta(n) { return '<b data-cuenta="' + n + '">' + n + "</b>"; }
  /* ¿Se contesta con un «Sí» sin más? Solo si se puede responder y no trae opciones (esas se eligen en Pendientes). */
  function siSimple(p) { var ops = p && p.tarjeta && p.tarjeta.tipo === "pregunta" ? (p.tarjeta.opciones || []) : []; return !!(p && p.responder && p.id && !p.ui && ops.length < 2 && w.ALMA && ALMA.pendienteResponder); }
  /* «en 45 min» si lo próximo es hoy y falta poco (la hora llega en la zona de Juan, la de Valencia) */
  function enCuanto(e) {
    if (e.dia === "mañana") return "mañana"; var x = /(\d{1,2}):(\d{2})\s*([ap])?/i.exec(String(e.h || "")); if (!x) return "hoy";
    var h = +x[1], m = +x[2]; if (x[3]) { if (/p/i.test(x[3]) && h < 12) h += 12; if (/a/i.test(x[3]) && h === 12) h = 0; }
    var p = hora().partes(Date.now(), ZV), dif = h * 60 + m - (p.h * 60 + p.m);
    return dif > 0 && dif < 60 ? "en " + dif + " min" : dif >= 60 && dif < 180 ? "en " + Math.floor(dif / 60) + " h" + (dif % 60 ? " " + dif % 60 + " min" : "") : "hoy";
  }
  function pintar() {
    if (!T.el) return;
    var x = datosHoy(), C = T.cards, H = hora(), area = {};
    ((x.areas && x.areas.areas) || []).forEach(function (a) { area[a.k] = a.n; });
    var vida = (x.areas && x.areas.vida) || null;
    /* Necesita tu sí */
    var at = x.pend ? [].concat(x.pend.atencion || []) : null;
    C.necesita.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Necesita tu sí</span>' + (at ? '<span class="tbo-pill tbo-nsCnt" style="background:var(--tbo-c3)"></span>' : "") + "</div>" +
      (!at ? falta("El Centro de mando todavía no llega.") : !at.length ? falta("Nada espera tu sí.") :
        '<ul class="tbo-ns">' + at.slice(0, 4).map(function (p, i) { return '<li data-i="' + i + '"><span><em>' + esc(p.titulo || p.resumen || "Sin título") + "</em><small>" + esc(area[p.area] || "") + "</small></span>" +
          (siSimple(p) ? '<button type="button" class="tbo-si">Sí</button>' : "") + '<button type="button" class="tbo-ver">Ver</button></li>'; }).join("") + "</ul>");
    nsContar();
    if (at) $$(".tbo-ns li", C.necesita).forEach(function (li) {
      var p = at[+li.getAttribute("data-i")], si = li.querySelector(".tbo-si");
      li.querySelector(".tbo-ver").addEventListener("click", function (e) { e.stopPropagation(); pendientes(""); });
      if (si) si.addEventListener("click", function (e) {
        e.stopPropagation(); li.classList.add("tbo-hecho"); nsContar();
        Promise.resolve(ALMA.pendienteResponder(p.id, "Sí")).then(function (r) { if (!r || r.ok === false) { li.classList.remove("tbo-hecho"); nsContar(); } }, function () { li.classList.remove("tbo-hecho"); nsContar(); });
      });
    });
    /* Avisos */
    var it = x.noti ? [].concat(x.noti.items || x.noti.lista || []) : null, nb = d.querySelector('#sa-nav-root [data-a="noti"] .san-badge'), nuevos = nb ? parseInt(nb.textContent, 10) || 0 : 0;
    C.avisos.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Avisos</span>' + (nuevos ? '<span class="tbo-pill" style="background:var(--tbo-c4)">' + nuevos + (nuevos === 1 ? " nuevo" : " nuevos") + "</span>" : "") + "</div>" +
      (!it ? falta("Los avisos todavía no llegan.") : !it.length ? falta("Sin avisos nuevos.") :
        '<ul class="tbo-lv tbo-av">' + it.slice(0, 3).map(function (n) { var h = n.ts ? H.texto(typeof n.ts === "number" || /^\d+$/.test(n.ts) ? +n.ts : n.ts) : ""; return "<li>" + (h ? "<b>" + horaHtml(h) + "</b>" : "") + "<span>" + esc(n.titulo || n.texto || "") + "</span></li>"; }).join("") + "</ul>");
    /* Tus áreas */
    var ars = x.areas && x.areas.areas;
    C.areas.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Tus áreas</span><span class="tbo-s">proyectos</span></div>' +
      (!ars || !ars.length ? falta("Tus áreas todavía no llegan.") :
        '<ul class="tbo-ar">' + ars.slice(0, 6).map(function (a) { var n = Array.isArray(a.proyectos) ? a.proyectos.length : +a.proyectos || 0; return '<li style="--e:' + colorArea(a.k) + '"><i></i><span>' + esc(a.n || a.k) + "</span>" + cuenta(n) + "</li>"; }).join("") + "</ul>");
    /* Agenda: lo próximo en grande y lo que sigue hoy */
    var ag = vida && vida.agenda && vida.agenda.eventos, ahora = Date.now();
    var ev = ag ? ag.filter(function (e) { var f = Date.parse(e.fin || ""); return !f || f > ahora; }) : null;
    C.agenda.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Agenda</span><span class="tbo-s">lo que sigue hoy</span></div>' +
      (!ev ? falta("La agenda todavía no llega.") : !ev.length ? falta("Agenda libre.") :
        '<div class="tbo-prox"><b>' + horaHtml(ev[0].h ? H.deTexto(ev[0].h) : "") + "</b><span><em>" + esc(ev[0].t || "") + "</em><small>" + esc(enCuanto(ev[0])) + "</small></span></div>" +
        '<ul class="tbo-lv tbo-agl">' + ev.slice(1, 4).map(function (e) { return "<li><b>" + (e.dia === "mañana" ? "mañana " : "") + horaHtml(e.h ? H.deTexto(e.h) : "") + "</b><span>" + esc(e.t || "") + "</span></li>"; }).join("") + "</ul>");
    /* Familia: el día de The Gentle Stoic Parent y la frase del día (Nuestro ritmo llega en T4) */
    var fa = vida && vida.familia;
    C.familia.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Familia</span><span class="tbo-s">hoy</span></div>' +
      (!fa || !(fa.lleva || fa.casa || fa.frase || fa.finde) ? falta("El día de la familia todavía no llega.") :
        '<div style="margin-top:8px">' + (fa.lleva ? '<div class="tbo-ev"><b>Lleva</b><span>' + esc(fa.lleva) + "</span></div>" : "") +
        (fa.casa ? '<div class="tbo-ev"><b>En casa</b><span>' + esc(fa.casa) + "</span></div>" : "") +
        (fa.finde ? '<div class="tbo-ev"><b>Finde</b><span>' + esc(fa.finde) + "</span></div>" : "") + "</div>" +
        (fa.frase ? '<q class="tbo-frase">' + esc(fa.frase) + "</q>" : ""));
    /* Lo que todavía no llega al Tablero: una línea, nunca un dato de ejemplo */
    C.sonando.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Sonando</span></div>' + falta("Pronto: lo que suena y sus botones.");
    C.casa.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Casa</span></div>' + falta("Pronto: tus luces y aparatos.");
    C.spacio.innerHTML = '<div class="tbo-fila2"><span class="tbo-t">Hoy en Spacio</span><span class="tbo-s">›</span></div>' + falta("Pronto: llegadas, salidas y limpiezas.");
    /* La Imagen del día: la de la marca con la fecha (la obra del día llega en T9) */
    C.imagen.innerHTML = '<div class="tbo-foto"' + (T.img ? ' style="background-image:url(' + T.img + ')"' : "") + '></div><div class="tbo-pieFoto"><span>Imagen del día</span><b>' + esc(fecha(ZV)) + "</b><small>Spacio AM</small></div>";
    pintarClima();
  }
  function nsContar() {
    var c = T.el && $(".tbo-nsCnt"); if (!c) return;
    var n = $$(".tbo-ns li:not(.tbo-hecho)", T.cards.necesita).length; c.textContent = n ? n + (n === 1 ? " espera" : " esperan") : "todo al día";
  }
  /* ── T2 · El clima (acción «tablero»): el del lugar de Juan, con el nombre de la ciudad ── */
  var CIELO = {
    sol: '<g stroke="#EBC97C" stroke-width="3" stroke-linecap="round"><path d="M26 3v6M26 43v6M3 26h6M43 26h6M9.7 9.7l4.2 4.2M38.1 38.1l4.2 4.2M9.7 42.3l4.2-4.2M38.1 13.9l4.2-4.2"/></g><circle cx="26" cy="26" r="10" fill="#EBC97C"/>',
    solnube: '<circle cx="20" cy="20" r="9" fill="#EBC97C"/><path d="M16 40h22a8 8 0 0 0 0-16 11 11 0 0 0-21 3 7 7 0 0 0-1 13z" fill="#C9D3E3"/>',
    nube: '<path d="M12 40h26a9 9 0 0 0 0-18 12 12 0 0 0-23 3 8 8 0 0 0-3 15z" fill="#C9D3E3"/>',
    lluvia: '<path d="M12 32h26a9 9 0 0 0 0-18 12 12 0 0 0-23 3 8 8 0 0 0-3 15z" fill="#C9D3E3"/><path d="M18 38l-2 6M26 38l-2 6M34 38l-2 6" stroke="#9DB2D6" stroke-width="3" stroke-linecap="round"/>',
    luna: '<path d="M32 8a18 18 0 1 0 12 30A15 15 0 0 1 32 8z" fill="#E8E1D6"/>'
  };
  function pintarClima() {
    if (!T.el) return;
    var c = T.clima, l = $(".tbo-climaL", T.cards.guate);
    var html = !c ? falta("Sin clima por ahora.") :
      '<div class="tbo-clima"><svg class="tbo-sol" viewBox="0 0 52 52" aria-hidden="true">' + (CIELO[c.icono === "sol" && c.dia === 0 ? "luna" : c.icono] || CIELO.nube) + "</svg>" +
      '<span class="tbo-g">' + cuenta(Math.round(c.temp)) + "°</span>" +
      '<span class="tbo-s">' + esc(c.cielo || "") + (c.ciudad ? " · " + esc(c.ciudad) : "") + (typeof c.max === "number" && typeof c.min === "number" ? "<br>" + c.max + "° / " + c.min + "°" : "") + "</span></div>";
    if (l._h !== html) { l._h = html; l.innerHTML = html; }
  }
  function hub(action, body) {
    if (T.cfg.hub) return Promise.resolve(T.cfg.hub(action, body));
    var dst = w.ALMA && ALMA.destino ? ALMA.destino() : null, ses = w.SAAuth && SAAuth.session ? SAAuth.session() : null;
    if (!dst || !dst.url || !ses) return Promise.resolve(null);
    return fetch(dst.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, cache: "no-store",
      body: JSON.stringify(Object.assign({ hub: 1, action: action, token: dst.token, session: ses }, body || {})) }).then(function (r) { return r.json(); });
  }
  /* una sola llamada al abrir (y como mucho cada 10 min mientras está abierto); con la huella, si nada cambió, nada viaja */
  function traer() {
    if (T.trae || Date.now() - T.climaT < 600000) return;
    T.trae = true;
    hub("tablero", { v: T.climaV }).then(function (r) {
      T.trae = false; if (!r || !r.ok) return; T.climaT = Date.now();
      if (r.igual) return; T.climaV = r.v || ""; T.clima = r.clima || null; pintarClima(); contar(T.cards.guate);
    }, function () { T.trae = false; });
  }

  /* ── Acomodar los bloques ── */
  /* Dónde va cada bloque en un Inicio del tablero de W × H (sin tocar la página: también lo usan las pruebas) */
  function plano(W, H, tel) {
    var a = ACOMODOS[T.aco], hs = {}, alto = 0, piso2 = 0;
    if (tel) a.grupos.forEach(function (g, i) { var y0 = a.pisoTel && i ? alto + a.pisoTel : 0, e = empacarTel(i, W, y0); if (i) piso2 = y0; alto = Math.max(alto, y0 + e._alto); for (var k in e) if (k !== "_alto") hs[k] = e[k]; });
    else a.grupos.forEach(function (g, i) { var e = empacar(i, W, H); for (var k in e) hs[k] = e[k]; });
    return { hs: hs, alto: alto, piso2: piso2, gua: a.gua || "" };
  }
  function colocar() {
    if (!T.el) return;
    var ini = $(".tbo-ini"), W = ini.clientWidth, H = ini.clientHeight; if (!W || !H) return;
    if (T.tel) W = $(".tbo-pista").clientWidth || W;
    var a = ACOMODOS[T.aco], P = plano(W, H, T.tel), hs = P.hs, alto = P.alto, piso2 = P.piso2;
    T.el.setAttribute("data-acomodo", T.aco);
    var V = T.cards.valencia, G = T.cards.guate, dentro = a.gua === "dentro", pista = $(".tbo-pista");
    if (dentro && G.parentNode !== V) V.appendChild(G);
    if (!dentro && G.parentNode === V) pista.insertBefore(G, V.nextSibling);
    G.classList.toggle("tbo-dentro", dentro); V.classList.toggle("tbo-conGua", dentro);
    BLOQUES.forEach(function (k) {
      var el = T.cards[k], h = hs[k];
      if (k === "guate" && dentro) { el.removeAttribute("style"); el.style.setProperty("--i", "1"); el.classList.remove("tbo-sin", "tbo-fuera"); return; }
      el.classList.toggle("tbo-sin", !h);   // B no lleva el bloque de la imagen: va de fondo
      if (!h) return;
      el.style.left = h.x + "px"; el.style.top = h.y + "px"; el.style.width = h.w + "px"; el.style.height = h.h + "px";
      if (el.getAttribute("data-tam") !== h.tam) el.setAttribute("data-tam", h.tam);
      el._g = h.g;
    });
    if (a.piso) $(".tbo-pieDia").style.top = (T.tel ? piso2 - a.pisoTel / 2 - 12 : (H - a.piso) / 2 + (a.piso - 22) / 2) + "px";
    $(".tbo-relleno").style.top = T.tel ? (alto + 24) + "px" : "0";
    /* en el iPad la pista se desliza entera; en el teléfono cada bloque ya trae su página en x (empacarTel) */
    pista.style.transform = !T.tel && a.paginas && T.pag ? "translateX(" + (-T.pag * (W + 40)) + "px)" : "";
    paginaVisible();
  }
  /* En C, la página que no se ve no se pinta (después de deslizarse) */
  function paginaVisible() {
    clearTimeout(T.pv); var a = ACOMODOS[T.aco];
    BLOQUES.forEach(function (k) { var el = T.cards[k]; if (!a.paginas || el._g === T.pag) el.classList.remove("tbo-fuera"); });
    if (a.paginas) T.pv = setTimeout(function () { BLOQUES.forEach(function (k) { var el = T.cards[k]; if (el._g !== T.pag && !el.classList.contains("tbo-dentro")) el.classList.add("tbo-fuera"); }); }, 650);
    $$(".tbo-puntos button").forEach(function (b, i) { b.setAttribute("aria-selected", i === T.pag ? "true" : "false"); });
  }
  function pagina(n) { if (T.aco !== "c") return; n = n ? 1 : 0; if (n === T.pag) return; T.pag = n; colocar(); }
  function acomodo(k) {
    if (!ACOMODOS[k]) return T.aco;
    var cambia = k !== T.aco; T.aco = k; T.pag = 0;
    try { localStorage.setItem("alma_tablero_acomodo", k); } catch (e) {}
    if (T.el) { $$(".tbo-aco button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-aco") === k ? "true" : "false"); }); colocar(); if (cambia && T.abierto) entrar(); }
    return k;
  }
  function ir(p) {
    if (!T.el) return;
    var id = HECHAS[p] ? p : "otra"; T.p = p;
    if (id === "otra") { var nm = MENU.filter(function (m) { return m[0] === p; })[0]; $(".tbo-otra b").textContent = nm ? nm[1] : p; $(".tbo-otra span").textContent = (FALTA_P[p] || "") + " Llega pronto al Tablero."; }
    T.el.setAttribute("data-pantalla", id);
    $$(".tbo-rail [data-p]").forEach(function (b) { b.classList.toggle("tbo-on", b.getAttribute("data-p") === p); });
    $$(".tbo-pantalla").forEach(function (s) { s.classList.toggle("tbo-on", s.getAttribute("data-p") === id); });
    if (id === "inicio" && T.abierto) entrar();
    var k = MENU.map(function (m) { return m[0]; }).indexOf(p);
    if (T.tel && k >= 0 && BAR.meta !== k) {
      BAR.meta = k;
      if (RM || !d.documentElement.classList.contains("tbo-on")) { BAR.s = k; BAR.v = 0; pintarBarra(); } else moverBarra();
    }
  }

  /* ── La lente de la barra (Juan, 10-dic-2026: «que el seleccionado diga la palabra y al deslizar vayan apareciendo los
     nombres», con gelatina líquida). Solo el teléfono: el lugar de la izquierda de la barra, junto a la roca chica, es la
     lente; lo que está ahí es lo seleccionado y dice icono + nombre sobre la gota oscura. Al deslizar (arrastre propio,
     sin scroll: anchos que cambian + scroll = saltos), el nombre se abre en el que llega y se cierra en el que pasó; al
     soltar se acomoda con resorte en el más cercano y abre su pantalla. La gota se estira hacia donde va y se aplasta de
     alto (conserva volumen), rebota al parar y una gotita se desprende hacia el que llega y se funde (filtro «goo»).
     Todo corre en el único bucle del Tablero (tarea()). Con «Reducir movimiento»: sin gelatina ni gotita. ── */
  var GEL = { s: 0.34, a: 0.36 };   // los de ROCA.gelatina, ds/tokens/roca.json (resorte_s, amortiguacion); se leen de SANav si está
  var BAR = { s: 0, v: 0, meta: 0, arr: null, J: { p: 0, v: 0 }, anchos: [], ext: [], corre: false, tragar: 0, gel: false };
  function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function botonesTira() { return T.el ? $$(".tbo-tira button[data-p]") : []; }
  function medir() {
    if (!T.el || !T.tel) return;
    if (!BAR.gel) { BAR.gel = true; try { var g = w.SANav && SANav.tokens && SANav.tokens().gelatina; if (g) GEL = { s: g.resorte_s || GEL.s, a: g.amortiguacion || GEL.a }; } catch (e) {} }
    botonesTira().forEach(function (b, k) { var nm = $(".tbo-nom", b), a = Math.ceil(nm.scrollWidth); BAR.ext[k] = (a || nm.textContent.length * 7.5) + 7 + 14; });
  }
  function pintarBarra() {
    if (!T.el) return;
    var bs = botonesTira(), n = bs.length, gota = $(".tbo-gota"), gt = $(".tbo-gotita");
    if (!T.tel) {
      bs.forEach(function (b) { b.style.left = b.style.width = ""; b.removeAttribute("aria-current"); var nm = $(".tbo-nom", b); nm.style.opacity = nm.style.transform = ""; });
      gota.removeAttribute("style"); gt.removeAttribute("style"); return;
    }
    if (!n) return;
    if (BAR.ext.length !== n) medir();
    var s = BAR.s, sel = cl(Math.round(s), 0, n - 1), an = [], C = [], x = 0, k;
    for (k = 0; k < n; k++) { an[k] = 50 + BAR.ext[k] * Math.max(0, 1 - Math.abs(k - s)); C[k] = x; x += an[k] + 2; }
    var i0 = cl(Math.floor(s), 0, n - 1), f = s - i0, P = C[i0] + f * (an[i0] + 2);
    for (k = 0; k < n; k++) {
      var b = bs[k], dk = k - s, nm = $(".tbo-nom", b);
      b.style.left = (4 + C[k] - P).toFixed(2) + "px"; b.style.width = an[k].toFixed(2) + "px";
      nm.style.opacity = RM ? (sel === k ? 1 : 0) : Math.max(0, 1 - Math.abs(dk) * 1.7).toFixed(3);
      nm.style.transform = RM ? "" : "translateX(" + (dk * 10).toFixed(2) + "px)";
      b.classList.toggle("tbo-on", sel === k); b.classList.toggle("tbo-luz", Math.abs(dk) < 0.6);   // sobre la gota, en claro
      if (sel === k) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    }
    BAR.anchos = an;
    /* la gota: del ancho de lo que pasa por la lente (mezcla del que se va y el que llega) */
    var fc = cl(f, 0, 1), base = Math.max(50, an[i0] * (1 - fc) + an[Math.min(i0 + 1, n - 1)] * fc);
    var e = RM ? 0 : cl(BAR.J.p, -0.3, 0.45), ae = Math.abs(e), alto = 48 * (1 - ae * 0.45);
    gota.style.width = (base * (1 + ae)).toFixed(2) + "px"; gota.style.height = alto.toFixed(2) + "px";
    gota.style.left = (4 - (e < 0 ? base * ae : 0)).toFixed(2) + "px"; gota.style.top = (8 + (48 - alto) / 2).toFixed(2) + "px";
    gota.style.borderRadius = Math.min(alto / 2, 16 + ae * 30).toFixed(2) + "px";
    var v = BAR.v, av = Math.abs(v);
    if (RM || av < 0.4) gt.style.opacity = "0";
    else { gt.style.opacity = Math.min(1, av / 3).toFixed(3); gt.style.left = (v > 0 ? 4 + base + 6 + Math.min(26, av * 6) : 4 - 20 - Math.min(26, av * 6)).toFixed(2) + "px"; }
  }
  /* El paso de la lente en el bucle: resorte de la posición hacia la meta y gelatina de la gota; se apaga al quedar quieta */
  function moverBarra() {
    if (BAR.corre) return; BAR.corre = true; var t0 = 0;
    tarea(function (t) {
      var dt = t0 ? Math.min(1 / 30, Math.max(0, (t - t0) / 1000)) : 1 / 60; t0 = t;
      if (!T.el || !T.tel) { BAR.corre = false; return false; }
      if (RM) { if (!BAR.arr) BAR.s = BAR.meta; BAR.v = 0; BAR.J.p = BAR.J.v = 0; pintarBarra(); BAR.corre = !!BAR.arr; return BAR.corre; }
      var A = BAR.arr;
      if (A) { if (performance.now() - A.tm > 60) { BAR.v *= 0.8; A.mj = cl(BAR.v / 9, -0.3, 0.45); } }
      else { var w0 = 2 * Math.PI / 0.34; BAR.v += (-w0 * w0 * (BAR.s - BAR.meta) - 2 * 0.6 * w0 * BAR.v) * dt; BAR.s += BAR.v * dt; }
      var mj = A ? A.mj : cl(BAR.v / 9, -0.3, 0.45), wj = 2 * Math.PI / GEL.s;
      BAR.J.v += (-wj * wj * (BAR.J.p - mj) - 2 * GEL.a * wj * BAR.J.v) * dt; BAR.J.p += BAR.J.v * dt;
      var fin = !A && Math.abs(BAR.s - BAR.meta) < 0.002 && Math.abs(BAR.v) < 0.01 && Math.abs(BAR.J.p) < 0.002 && Math.abs(BAR.J.v) < 0.01;
      if (fin) { BAR.s = BAR.meta; BAR.v = 0; BAR.J.p = BAR.J.v = 0; BAR.corre = false; }
      pintarBarra();
      return !fin;
    });
  }
  /* Llevar el botón k a la lente: la pantalla cambia ya y la lente llega con su resorte */
  function irA(k) { var n = botonesTira().length; if (!n) return; k = cl(k, 0, n - 1); BAR.meta = k; ir(MENU[k][0]); moverBarra(); }
  /* El dedo sobre la barra: sigue al dedo; tocar sin mover trae ese botón; al soltar, el más cercano (con su impulso) */
  function arrastre(tira) {
    if (!tira) return;
    tira.addEventListener("pointerdown", function (e) {
      if (!T.tel || (e.button && e.button !== 0)) return;
      BAR.arr = { x: e.clientX, s0: BAR.s, id: e.pointerId, movio: false, tm: performance.now(), mj: BAR.J.p, b: e.target.closest("button[data-p]") };
      moverBarra();
    });
    tira.addEventListener("pointermove", function (e) {
      var A = BAR.arr; if (!A || A.id !== e.pointerId) return;
      var dx = e.clientX - A.x, n = botonesTira().length, now = performance.now();
      if (!A.movio && Math.abs(dx) > 8) { A.movio = true; try { tira.setPointerCapture(e.pointerId); } catch (x) {} }
      if (!A.movio) return;
      var s = A.s0 - dx / 52; if (s < 0) s *= 0.35; else if (s > n - 1) s = n - 1 + (s - n + 1) * 0.35;
      var inst = (s - BAR.s) / Math.max(8, now - A.tm) * 1000;
      BAR.v = BAR.v * 0.6 + inst * 0.4; BAR.s = s; A.tm = now; A.mj = cl(BAR.v / 9, -0.3, 0.45);
      moverBarra();
    });
    function suelta(e) {
      var A = BAR.arr; if (!A || A.id !== e.pointerId) return; BAR.arr = null;
      var bs = botonesTira();
      if (!A.movio) { if (e.type === "pointerup" && A.b) { BAR.tragar = Date.now(); irA(bs.indexOf(A.b)); } else moverBarra(); return; }
      BAR.tragar = Date.now();
      BAR.v = performance.now() - A.tm > 80 ? 0 : cl(BAR.v, -8, 8);   // el impulso del dedo, con tope: a lo más uno más
      irA(Math.round(BAR.s + BAR.v * 0.12));
    }
    tira.addEventListener("pointerup", suelta);
    tira.addEventListener("pointercancel", suelta);
  }
  /* La entrada: los bloques caen en su lugar uno tras otro y los números cuentan */
  function entrar() {
    var ini = $(".tbo-ini"); if (RM) return;
    ini.classList.remove("tbo-entra"); void ini.offsetWidth; ini.classList.add("tbo-entra");
    clearTimeout(T.te); T.te = setTimeout(function () { ini.classList.remove("tbo-entra"); }, 2600);
    contar(ini);
  }
  function contar(cont) {
    if (RM || !cont) return;
    var els = $$("[data-cuenta]", cont); if (!els.length) return;
    var t0 = null, dur = 1300, esp = 450;
    els.forEach(function (el) { el.textContent = "0"; });
    tarea(function (t) {
      if (t0 === null) t0 = t; var k = Math.min(1, Math.max(0, (t - t0 - esp) / dur)), e = 1 - Math.pow(1 - k, 3);
      els.forEach(function (el) { el.textContent = String(Math.round(+el.getAttribute("data-cuenta") * e)); });
      return k < 1;
    });
  }

  /* ── El botón redondo ↔ el menú (prototipo v5 a v9): un solo movimiento con resortes ── */
  function muelle(k, c) { return { p: 0, v: 0, k: k, c: c, quieto: false }; }
  function muellePaso(m, dt) {
    if (m.quieto) return true;
    for (var i = 0; i < 4; i++) { var h = dt / 4, a = -m.k * (m.p - 1) - m.c * m.v; m.v += a * h; m.p += m.v * h; }
    if (Math.abs(1 - m.p) < .0015 && Math.abs(m.v) < .012) { m.p = 1; m.v = 0; m.quieto = true; }
    return m.quieto;
  }
  function mezcla(a, b, t) { return a + (b - a) * t; }
  function rect(el) { var b = el && el.getBoundingClientRect(); return b && b.width ? { x: b.left, y: b.top, w: b.width, h: b.height } : null; }
  function boton() { return d.getElementById("tb-b-tablero"); }
  function morf(abre, listo) {
    if (T.morf) T.morf.fin();
    var html = d.documentElement, rail = $(".tbo-rail"), B = rect(boton()), R = rect(rail), base = rect(T.el) || { x: 0, y: 0 };
    if (RM || !B || !R) { html.classList.remove("tbo-morf"); if (listo) listo(); return; }
    var D = abre ? B : R, Hh = abre ? R : B, RR = T.tel ? 32 : 26, rD = abre ? B.w / 2 : RR, rH = abre ? RR : B.w / 2;
    var f = d.createElement("div"); f.className = "tbo-funde";
    var b0 = boton(), ic = b0 && b0.querySelector("svg");
    f.innerHTML = '<i class="tbo-tinte"></i><span class="tbo-ico">' + (ic ? ic.outerHTML : "") + "Tablero</span>";
    var tinte = f.firstChild, ico = f.lastChild; T.el.appendChild(f);
    html.classList.add("tbo-morf");
    var mX = muelle(150, 19), mY = muelle(210, 21), t0 = null, hecho = false;
    function pinta() {
      var x = mezcla(D.x, Hh.x, mX.p) - base.x, wv = Math.max(20, mezcla(D.w, Hh.w, mX.p)), y = mezcla(D.y, Hh.y, mY.p) - base.y, hv = Math.max(20, mezcla(D.h, Hh.h, mY.p));
      var q = Math.max(0, Math.min(1, (mX.p + mY.p) / 2)), r = Math.min(mezcla(rD, rH, q), wv / 2, hv / 2);
      f.style.left = x + "px"; f.style.top = y + "px"; f.style.width = wv + "px"; f.style.height = hv + "px"; f.style.borderRadius = r + "px";
      tinte.style.opacity = abre ? 1 - q : q;
      ico.style.opacity = abre ? Math.max(0, 1 - q * 2.4) : Math.max(0, (q - .55) / .45);
    }
    function fin() {
      if (hecho) return; hecho = true; T.morf = null; mX.p = mY.p = 1; pinta();
      html.classList.remove("tbo-morf"); f.remove();
      if (abre) { rail.classList.remove("tbo-llega"); void rail.offsetWidth; rail.classList.add("tbo-llega"); setTimeout(function () { rail.classList.remove("tbo-llega"); }, 1100); }
      if (listo) listo();
    }
    T.morf = { fin: fin };
    pinta();
    tarea(function (t) {
      if (hecho) return false;
      if (t0 === null) t0 = t; var dt = Math.min(1 / 30, (t - t0) / 1000); t0 = t;
      var a = muellePaso(mX, dt), b = muellePaso(mY, dt); pinta();
      if (a && b) { fin(); return false; }
      return true;
    });
  }
  /* ── La roca: se achica en su lugar y baja a su lugar abajo del menú (SANav.escena, que nunca la cambia de tamaño mientras
     viaja); al cerrar, vuelve a su lugar de siempre. Sigue siendo la roca: tocarla es hablar con Alma. ── */
  function rocaAbajo() {
    if (T.cfg.roca && T.cfg.roca.bajar) return T.cfg.roca.bajar(rect($(".tbo-hueco")));
    if (!w.SANav || !SANav.escena) return;
    var h = rect($(".tbo-hueco")), W = d.documentElement.clientWidth || w.innerWidth, H = (w.visualViewport && w.visualViewport.height) || w.innerHeight;
    if (!h) return;
    SANav.escena({ x: (h.x + h.w / 2) / W, y: (h.y + h.h / 2) / H, s: T.tel ? 46 : 74 });   // ds/tokens/roca.json: «bandeja» 46 · «boton» 74
  }
  function rocaVuelve() {
    if (T.cfg.roca && T.cfg.roca.volver) return T.cfg.roca.volver();
    if (w.SANav && SANav.escena && !d.body.classList.contains("orbita-on")) SANav.escena(null);
  }

  /* ── Abrir y cerrar ── */
  function quieta() { var o = T.cfg.raiz ? null : ov(); return !o || (o.classList.contains("quieta") && !/(^|\s)(chat|pend|noti)(\s|$)/.test(o.className)); }
  function abrir() {
    if (T.abierto || !quieta() || !raiz()) return;
    T.abierto = true; T.cierra = false; modo();
    var html = d.documentElement;
    estilo(false); acomodo(T.aco); relojes(true); pintar(); ir("inicio");
    html.classList.add("tbo-morf", "tbo-on"); T.el.setAttribute("aria-hidden", "false");
    colocar(); entrar(); relojes(false);
    morf(true);
    rocaAbajo(); despierta(); traer();
  }
  /* cerrar(true): otra cosa ya se llevó la roca (las esferas): el Tablero se va sin moverla */
  function cerrar(sinRoca) {
    if (!T.abierto) return;
    T.abierto = false; var html = d.documentElement;
    html.classList.add("tbo-cierra");
    var fuera = function () { html.classList.remove("tbo-on", "tbo-cierra"); if (T.el) T.el.setAttribute("aria-hidden", "true"); };
    if (sinRoca === true) { if (T.morf) T.morf.fin(); fuera(); return; }
    rocaVuelve();
    /* el menú se encoge hasta ser el botón: mientras, los bloques se desvanecen; el botón vuelve al llegar */
    html.classList.add("tbo-morf");
    morf(false, fuera);
  }
  function abierto() { return T.abierto; }
  /* iPad y computadora: el menú a la izquierda; teléfono: la barra abajo */
  function modo() {
    var t = !cabe(), c = t !== T.tel; T.tel = t; if (T.el) { T.el.classList.toggle("tbo-tel", t); T.el.classList.toggle("tbo-quieta", RM); }
    d.documentElement.classList.toggle("tbo-es-tel", t);
    if (c && T.el) { BAR.ext = []; medir(); pintarBarra(); }
    return c;
  }

  /* ── Vigilar: la conversación o las esferas lo cierran; un cambio de tamaño lo reacomoda ── */
  function vigilar() {
    var o = ov(); if (!o || !w.MutationObserver) return setTimeout(vigilar, 400);
    new MutationObserver(function () { if (T.abierto && o.classList.contains("on") && !o.classList.contains("quieta") && !/(^|\s)(pend|noti)(\s|$)/.test(o.className)) cerrar(); })
      .observe(o, { attributes: true, attributeFilter: ["class"] });
    new MutationObserver(function () { if (T.abierto && d.body.classList.contains("orbita-on")) cerrar(true); })
      .observe(d.body, { attributes: true, attributeFilter: ["class"] });
  }
  w.addEventListener("resize", function () {
    clearTimeout(T.rs); T.rs = setTimeout(function () {
      if (!T.abierto) return;
      modo(); colocar(); pintarBarra(); rocaAbajo();
    }, 160);
  });
  d.addEventListener("keydown", function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target, ed = t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName || ""));
    if (ed) return;
    if (e.key === "t" || e.key === "T") { e.preventDefault(); if (T.abierto) cerrar(); else abrir(); }
    else if (e.key === "Escape" && T.abierto) cerrar();
  });
  /* Tocar el botón que flota: se abre al soltar el dedo (en el iPhone el click puede no llegar); el click queda para el teclado */
  function toque(b, fn) {
    if (!b || b._tbo) return; b._tbo = true;
    var p0 = null, ya = 0;
    b.addEventListener("pointerdown", function (e) { p0 = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
    b.addEventListener("pointercancel", function () { p0 = null; });
    b.addEventListener("pointerup", function (e) { var p = p0; p0 = null; if (!p || p.id !== e.pointerId || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 14) return; ya = Date.now(); fn(); });
    b.addEventListener("click", function () { if (Date.now() - ya > 700) fn(); });
  }
  function arrancar() {
    toque(boton(), abrir); relojes(true); estilo(false); vigilar();
    /* Un solo latido con el inicio de Alma (AlmaLatido, #aligerar-inicio): sin él, un setInterval de siempre. */
    var cada = w.AlmaLatido || function (f, ms) { return setInterval(f, ms); };
    cada(function () { relojes(false); }, 15000);
    cada(function () { estilo(true); if (T.abierto) { despierta(); traer(); } }, 60000);
    cada(function () { if (T.abierto) despierta(); }, 10000);   // con el Tablero abierto, Alma no se va de siesta
    d.addEventListener("visibilitychange", function () { if (d.visibilityState === "visible") { relojes(false); estilo(false); } });
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", arrancar); else setTimeout(arrancar, 0);

  w.AlmaTablero = {
    oficial: true,
    iniciar: function (o) { T.cfg = Object.assign(T.cfg, o || {}); toque(boton(), abrir); return w.AlmaTablero; },
    abrir: abrir, cerrar: cerrar, abierto: abierto, cabe: cabe,
    acomodo: function (k) { return k ? acomodo(k) : T.aco; },
    ir: ir, pagina: pagina,
    datos: function () { if (T.abierto) pintar(); },
    areas: function (r) { if (r && r.ok && r.areas) { T.areas = r; if (T.abierto) pintar(); } },
    hora: { texto: function (v, z) { return hora().texto(v, z); }, reloj: function (v, z) { return hora().reloj(v, z); }, deTexto: function (t) { return hora().deTexto(t); } },
    /* Para las pruebas: dónde iría cada bloque en W × H (tel: el teléfono) con el acomodo k, sin tocar la página */
    plano: function (W, H, tel, k) { var a0 = T.aco, p0 = T.pag; if (ACOMODOS[k]) { T.aco = k; T.pag = 0; } try { return plano(W, H, !!tel); } finally { T.aco = a0; T.pag = p0; } },
    acomodos: function () { return Object.keys(ACOMODOS); },
    /* Para las pruebas: dónde quedó cada bloque y qué dice */
    estado: function () {
      var b = {}; BLOQUES.forEach(function (k) { var el = T.cards[k]; if (!el) return; var r = el.getBoundingClientRect();
        b[k] = { x: r.left, y: r.top, w: r.width, h: r.height, tam: el.getAttribute("data-tam") || "", dentro: el.classList.contains("tbo-dentro"), visible: !!(r.width && getComputedStyle(el).visibility !== "hidden" && !el.classList.contains("tbo-sin")), texto: (el.textContent || "").replace(/\s+/g, " ").trim() }; });
      return { abierto: T.abierto, acomodo: T.aco, pagina: T.pag, pantalla: T.p, barra: { s: BAR.s, meta: BAR.meta, lente: MENU[cl(Math.round(BAR.s), 0, MENU.length - 1)][1], anchos: BAR.anchos.slice() }, estilo: d.documentElement.getAttribute("data-tbo-estilo") || "", clima: T.clima, bloques: b };
    }
  };
})(window, document);
