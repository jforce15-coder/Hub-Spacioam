/* ALMA EXPANDIDA (Juan, 28-dic-2026): Alma absorbe la pantalla y quedan solo sus ojos; el halo pasa a ser un brillo en el
   borde de adentro. Decisión 227 (docs/decisiones/227-alma-expandida.md)
   · Cómo entra: el botón Expandir en la llamada, abrir dos dedos sobre Alma, o sola en Modo calle yendo a pie o en bici
     (interruptor en Ajustes › Modo calle, apagado de fábrica).
   · Hacia abajo con un dedo, llena: la caja de escribir y adjuntar (AlmaChat.caja, js del equipo «Un solo chat»); la llamada
     sigue y los ojos suben. La caja avisa su alto con AlmaExpandida.caja(alto en px; 0 al cerrarse).
   · Cómo sale: Volver (siempre a la vista), juntar dos dedos, Escape o al terminar la llamada. Un toque suelto no cuelga.
   · En la llamada se queda llena (Juan, 28-dic-2026: «debe permanecer en esa pantalla completa, a menos que el usuario haga zoom out
     o pida mostrar más información»): quién la puede sacar lo decide R.sale y nadie más. Lo que llega solo va al Cuadrito, con Ver.
   · No hay otra piedra ni otros ojos: crece la roca de js/sa-nav.js (SANav.expandida). Aquí van el gesto, el brillo del
     borde y el Cuadrito (un dato a la vez debajo de los ojos, que se va solo). Lo que dice el Cuadrito también lo dice Alma.
   · Los números, en ds/tokens/roca.json › expandida; las reglas puras (AlmaExpandida.reglas) las prueba .github/alma-expandida.js y
     son las mismas de alma-app AlmaExpandidaReglas.swift. */
(function (w) {
  'use strict';
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function goma(x, lim) { return lim * (1 - Math.exp(-x / lim)); }

  /* ── Reglas puras ── */
  var R = {
    /* Cuánto se abrieron los dedos desde s0 (0 = igual, .5 = la mitad más), con un colchón para que dé igual empezar juntos. */
    abren: function (T, s0, s) { return (s + T.cojin_px) / (s0 + T.cojin_px) - 1; },
    /* Empieza el gesto. ve: cuántas veces su tamaño mide la piedra en ese momento; L: ln(llena / chica). */
    empieza: function (T, s0, ve, L) {
      var tope = 1 + goma(T.umbral, T.goma), llena = ve > tope + .02, x = clamp(ve - 1, 0, T.goma * .98);
      return { llena: llena, s0: s0, q0: Math.log(Math.max(.01, ve)) / L, L: L, e0: llena ? 0 : Math.min(T.umbral * .98, -T.goma * Math.log(1 - x / T.goma)), e: 0, v: 0, t: null, arm: false, q: Math.log(Math.max(.01, ve)) / L, golpe: false };
    },
    /* Los dedos van en s (t en segundos). Deja en g.q a dónde va la piedra (0 chica, 1 llena) y en g.golpe si cruzó la raya. */
    mueve: function (T, g, s, t) {
      var r = R.abren(T, g.s0, s) + 1, e = g.llena ? r : (1 + g.e0) * r - 1, a = g.arm;
      if (g.t != null && t > g.t) g.v += ((e - g.e) / Math.max(.004, t - g.t) - g.v) * .5;
      g.e = e; g.t = t;
      if (g.llena) {
        g.arm = a ? r < T.cierra + T.vuelve : r < T.cierra;                                    // arm: al soltar, vuelve a su tamaño
        g.q = clamp(r < 1 ? g.q0 + Math.log(r) / g.L * 1.25 : g.q0 + goma(r - 1, .3) * .06, 0, 1.03);
      } else {
        g.arm = a ? e > T.umbral - T.vuelve : e >= T.umbral;                                   // arm: al soltar, se expande
        g.q = g.arm ? clamp(.86 + (e - T.umbral) * .3, .8, 1) : Math.log(e >= 0 ? 1 + goma(e, T.goma) : 1 - goma(-e, .3) * .5) / g.L;
      }
      g.golpe = g.arm !== a; return g;
    },
    /* Al soltar: true queda llena, false vuelve. Un tirón corto cuenta por su velocidad; un roce, no. */
    suelta: function (T, g, t) {
      var va = g.e + (t - g.t > T.quieto_dedo_s ? 0 : g.v) * T.proyecta_s;   // el dedo se paró antes de soltar: ya no es un tirón
      if (g.llena) return !(g.arm ? va < T.cierra + T.vuelve : g.e < 1 - T.vuelve && va < T.cierra);
      return g.arm ? va > T.umbral - T.vuelve : g.e >= T.minimo && va >= T.umbral;
    },
    /* Dónde van la piedra y los ojos. b: la piedra chica { d, x, y }; q: 0 a 1; ojos: { r, y } en radios de la piedra. */
    pose: function (T, b, W, H, q, con, ojos) {
      var O = T.ojos, bajo = H < O.bajo_px, D1 = T.lleno * Math.hypot(W, H), L = Math.log(D1 / b.d), d = b.d * Math.exp(q * L), k = clamp((d - b.d) / (D1 - b.d), 0, 1.02);
      var od = Math.min(W * O.ancho, H * O.alto, O.max), y0 = bajo ? O.y_bajo : O.y, y1 = bajo ? O.y_con_bajo : O.y_con, oy = H * (y0 + (y1 - y0) * con);
      var x = b.x + (W / 2 - b.x) * k, y = b.y + (H / 2 - b.y) * k, chico = ojos.r * b.d, oj = chico * Math.exp(clamp(q, 0, 1.02) * Math.log(od / chico)), ke = oj / (ojos.r * d);
      var ye = b.y + ojos.y * b.d / 2; ye += (oy - ye) * k;
      return { d: d, x: x, y: y, k: k, ojos: ke, sube: (ye - y - ke * ojos.y * d / 2) / d, od: oj, oy: ye };   // sube: en diámetros de la piedra
    },
    /* El halo se apaga antes de que nazca el brillo del borde: nunca los dos a la vez. k: cuánto ha crecido (0 a 1). */
    suave: function (x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); },
    halo: function (k) { return 1 - R.suave(k / .5); },
    borde: function (k) { return R.suave((k - .5) / .42); },
    /* ¿Se abre sola? Solo si Juan lo encendió, con el Modo calle, a pie o en bici, a la vista y si no la cerró en este recorrido. */
    sola: function (s) { return !!(s && s.ajuste && s.calle && s.visible && s.puede && !s.cerrada && (s.contexto === 'caminando' || s.contexto === 'bici')); },
    sigueSola: function (s) { return !!(s && s.ajuste && s.calle && s.contexto !== 'ruta'); },
    /* ¿Esto saca a la persona de la pantalla llena? La única que lo decide; todo cierre pasa por aquí (cerrar).
       persona: Volver, dos dedos, Escape, Terminar · ver: pidió ver más · fin: se acabó la llamada, y pasado el margen no volvió ·
       calle: la que abrió sola el Modo calle ya no toca. Lo demás (una tarjeta, un aviso, un corte, un giro) nunca. */
    margen_ms: 3000, pide_ms: 30000, ver_ms: 10000,
    sale: function (que, s) { return que === 'persona' || que === 'ver' || (que === 'fin' && !s.llamada && !s.sola) || (que === 'calle' && !s.llamada); },
    /* ¿Pidió ver algo? 'ya': más de lo que hay («muéstrame más», «enséñamelo»); 'va': algo que Alma todavía trae («enséñame las
       fotos»); '': no. La misma en alma-app (AlmaExpandidaReglas.pideVer), con los mismos casos en su prueba. */
    pideVer: function (t) {
      t = ' ' + String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
      if (/ no (me |lo |la |los |las )*(muestres|ensenes|quiero ver|quiero mas)/.test(t)) return '';
      if (/ (muestra|ensena)(me|nos)?(lo|la|los|las) | (quiero|dejame|puedo|quisiera) ver(lo|la|los|las) | ver mas | mas (informacion|detalles?) | en (la )?pantalla | (muestra|ensena)(me|nos) (mas|todo|eso|esto|la tarjeta|el tablero) /.test(t)) return 'ya';
      return / (muestra|ensena)(me|nos) | (quiero|dejame|puedo|quisiera) ver (?!si |que |a )/.test(t) ? 'va' : '';
    },
    /* El Cuadrito: qué dice y cuánto dura. En la calle, de un mensaje solo se ve de quién es (el texto se oye). */
    cuadro: function (x, calle) {
      if (!x) return null; var c = function (t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; };
      var o = { clase: /^(giro|traduccion|mensaje)$/.test(x.clase) ? x.clase : 'dato', giro: c(x.giro, 12), grande: c(x.grande, 64), chico: c(x.chico, 44) };
      if (o.clase === 'mensaje' && calle) { o.grande = o.chico ? 'Te escribió ' + o.chico : 'Tienes un mensaje'; o.chico = ''; }
      return o.grande ? o : null;
    },
    dura: function (T, o) { var C = T.cuadrito, n = (o.grande + ' ' + o.chico).trim().split(/\s+/).length; return clamp(n * C.palabra_ms + 1600, C.min_ms, C.max_ms); },
    peso: function (o) { return o ? { giro: 3, traduccion: 2 }[o.clase] || 1 : 0; }
  };
  if (typeof document === 'undefined') { w.AlmaExpandida = { reglas: R }; return; }

  /* ── La pantalla ── */
  var d = document, RM = !!(w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), API = null, T = null, sQ, sC, sX, sY, sZ;
  var S = { on: false, quiere: false, sola: false, cerrada: false, g: null, b: null, fija: false, bv: 0, t: 0, foco: '', haloT: 0, capa: null, contexto: 'sin', calle: false, vela: null, cu: null, cuT: 0, cuFin: 0, lz: null, caja: 0, tar: '', pide: 0, alVer: null, verT: 0, colgoT: 0, ojos: { r: .0886, y: -.3094 }, bot: 0 };
  function lee(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function guarda(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function brillo() { return lee('sa_exp_brillo') === 'viva' ? 'viva' : 'suave'; }
  function ajusteSola() { return lee('sa_exp_sola') === '1'; }
  function golpe() { try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) {} try { w.webkit.messageHandlers.alma.postMessage({ accion: 'expandida', que: 'golpe' }); } catch (e) {} }
  function VW() { return d.documentElement.clientWidth || w.innerWidth; }
  function VH() { return w.innerHeight; }

  var CSS = '.san-exp{position:absolute;inset:0;z-index:30;visibility:hidden;pointer-events:none;touch-action:none;-webkit-user-select:none;user-select:none;font-family:Montserrat,system-ui,sans-serif;color:#2F2E2E}' +
    '.san-exp.ve{visibility:visible}.san-exp.manda{pointer-events:auto}' +
    '.san-ov.san-exp-on>.san-rock{z-index:29!important}.san-ov.san-exp-on>.san-rock .san-st-spark{transition:none!important}' +
    '.san-ov.san-exp-sinhalo>.san-rock{box-shadow:none!important}' +
    /* el borde: el degradado del halo oficial, enmascarado una sola vez; en cada cuadro solo cambia su opacidad */
    '.san-exp-b{position:absolute;inset:0;opacity:0;pointer-events:none;will-change:opacity;--m:linear-gradient(90deg,#000,rgba(0,0,0,.42) calc(var(--a)*.3),rgba(0,0,0,.12) calc(var(--a)*.65),transparent var(--a),transparent calc(100% - var(--a)),rgba(0,0,0,.12) calc(100% - var(--a)*.65),rgba(0,0,0,.42) calc(100% - var(--a)*.3),#000);' +
      '-webkit-mask:var(--m),linear-gradient(#000,rgba(0,0,0,.42) calc(var(--a)*.3),rgba(0,0,0,.12) calc(var(--a)*.65),transparent var(--a),transparent calc(100% - var(--a)),rgba(0,0,0,.12) calc(100% - var(--a)*.65),rgba(0,0,0,.42) calc(100% - var(--a)*.3),#000);' +
      'mask:var(--m),linear-gradient(#000,rgba(0,0,0,.42) calc(var(--a)*.3),rgba(0,0,0,.12) calc(var(--a)*.65),transparent var(--a),transparent calc(100% - var(--a)),rgba(0,0,0,.12) calc(100% - var(--a)*.65),rgba(0,0,0,.42) calc(100% - var(--a)*.3),#000)}' +
    '.san-exp-pie{position:absolute;left:0;right:0;bottom:max(26px,calc(env(safe-area-inset-bottom,0px) + 14px));display:flex;justify-content:center;gap:12px;opacity:0;padding:0 18px}' +
    '.san-exp button{min-width:132px;height:60px;padding:0 24px 0 20px;border:0;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;gap:10px;font:600 17px/1 Montserrat,system-ui,sans-serif;color:#2F2E2E;background:rgba(255,255,255,.72);box-shadow:0 0 0 1px rgba(80,70,60,.12),0 10px 22px -14px rgba(70,50,40,.5);cursor:pointer;transition:transform .16s ease}' +
    '.san-exp button:active{transform:scale(.96)}.san-exp button[hidden]{display:none}.san-exp button:focus-visible{outline:3px solid #2F2E2E;outline-offset:3px}.san-exp button.esc{min-width:60px;width:60px;padding:0;flex:none}.san-exp button.fin{background:#2E3030;color:#FFF}' +
    '.san-exp-cu{position:absolute;left:50%;width:min(calc(100% - 36px),520px);box-sizing:border-box;transform:translate(-50%,-22px) scale(.92);opacity:0;visibility:hidden;border-radius:32px;padding:22px 26px;text-align:center;background:rgba(255,255,255,.86);box-shadow:0 0 0 1px rgba(80,70,60,.08),0 22px 40px -26px rgba(70,50,40,.55);transition:opacity .28s ease,transform .5s cubic-bezier(.3,1.25,.55,1),visibility 0s linear .3s}' +
    '.san-exp-cu.si{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .32s ease,transform .5s cubic-bezier(.3,1.25,.55,1),visibility 0s}' +
    '.san-exp-cu p{margin:0;font:600 34px/1.18 Montserrat,system-ui,sans-serif;letter-spacing:-.01em;text-wrap:balance;overflow-wrap:anywhere}.san-exp-cu small{display:block;margin:0 0 6px;font:600 17px/1.3 Montserrat,system-ui,sans-serif;color:#5B5652}' +
    '.san-exp-cu.giro{display:flex;align-items:center;justify-content:center;gap:20px;text-align:left}.san-exp-cu.giro svg{flex:none;width:92px;height:92px}.san-exp-cu.giro div{display:flex;flex-direction:column-reverse;min-width:0}.san-exp-cu.giro p{font-size:58px;line-height:1;letter-spacing:-.03em}.san-exp-cu.giro small{margin:6px 0 0;font-size:26px;color:#2F2E2E}' +
    '@media (max-width:359px){.san-exp-cu{padding:18px 16px}.san-exp-cu p{font-size:28px}.san-exp-cu.giro{gap:12px}.san-exp-cu.giro svg{width:68px;height:68px}.san-exp-cu.giro p{font-size:44px}.san-exp-cu.giro small{font-size:21px}}' +
    '@media (min-width:700px) and (min-height:600px){.san-exp-cu{width:min(calc(100% - 120px),700px);padding:34px 40px}.san-exp-cu p{font-size:48px}.san-exp-cu small{font-size:22px}.san-exp-cu.giro svg{width:140px;height:140px}.san-exp-cu.giro p{font-size:92px}.san-exp-cu.giro small{font-size:38px}}' +
    '@media (max-height:499px){.san-exp-pie{justify-content:flex-end;bottom:max(16px,env(safe-area-inset-bottom,0px))}.san-exp-cu{padding:12px 22px}.san-exp-cu p{font-size:28px}.san-exp-cu.giro svg{width:72px;height:72px}.san-exp-cu.giro p{font-size:46px}.san-exp-cu.giro small{font-size:22px}}' +
    '@media (prefers-reduced-motion:reduce){.san-exp-cu,.san-exp-cu.si{transform:translate(-50%,0);transition:opacity .2s linear,visibility 0s}.san-exp button{transition:none}}' +
    /* la isla en reposo (los puntos de Los 4) se aparta: solo los ojos; si llega un aviso, sale como siempre */
    'html.san-expandida .isla4:not(.avisa):not(.lleno){opacity:0;pointer-events:none;transition:opacity .25s ease}html.san-expandida .isla4:not(.avisa):not(.lleno) *{pointer-events:none!important}' +
    '.cv-arriba .cv-der .san-exp-ab{display:grid}' +
    '.san-exp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}';
  var GIRO = { derecha: '<path d="M8 21V12a4 4 0 0 1 4-4h8M15 3l5 5-5 5"/>', izquierda: '<path d="M16 21V12a4 4 0 0 0-4-4H4M9 3L4 8l5 5"/>', recto: '<path d="M12 21V4M6 10l6-6 6 6"/>', vuelta: '<path d="M7 21V9a5 5 0 0 1 10 0v5M13 11l4 4 4-4"/>',
    rotonda: '<path d="M12 22v-6"/><circle cx="12" cy="11" r="5"/><path d="M16 7l4-4M15.5 3H20v4.5"/>', bus: '<rect x="5" y="4" width="14" height="13" rx="2.5"/><path d="M5 11h14M8 17v3M16 17v3"/>', bajar: '<path d="M12 3v14M6 11l6 6 6-6M5 21h14"/>', llegar: '<path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.5C5 14.700 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>' };
  function trazo(x) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + x + '</svg>'; }

  function listo() {
    if (S.capa) return true;
    API = w.SANav && SANav.expandida; if (!API || !API.T || !API.ov || !API.ov()) return false;
    T = API.T; sQ = API.resorte(0); sC = API.resorte(0); sX = API.resorte(0); sY = API.resorte(0); sZ = API.resorte(0);
    var st = d.createElement('style'); st.textContent = CSS + 'html.san-expandida .san-scope{--san-z:' + API.z + '}'; d.head.appendChild(st);
    var c = S.capa = d.createElement('div'); c.className = 'san-exp'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', 'Alma a pantalla completa');
    c.innerHTML = '<div class="san-exp-b" aria-hidden="true"></div><div class="san-exp-cu" aria-hidden="true"></div><div class="san-exp-sr" aria-live="polite"></div>' +
      '<div class="san-exp-pie"><button type="button" class="vol">' + trazo('<path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/>') + 'Volver</button><button type="button" class="ver" aria-label="Ver completo lo que llegó" hidden>Ver</button><button type="button" class="esc" aria-label="Escribirle a Alma o mandarle una foto" hidden>' + trazo('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>') + '</button><button type="button" class="otro" hidden></button></div>';
    API.ov().appendChild(c); S.bo = c.querySelector('.san-exp-b'); S.cuEl = c.querySelector('.san-exp-cu'); S.sr = c.querySelector('.san-exp-sr'); S.pie = c.querySelector('.san-exp-pie'); S.vol = c.querySelector('.vol'); S.otro = c.querySelector('.otro'); S.esc = c.querySelector('.esc'); S.esc.onclick = function () { otroQuita(); pideCaja(); };
    S.vol.onclick = function () { cerrar('persona'); };
    S.ver = c.querySelector('.ver'); S.ver.onclick = function () { var f = S.alVer; cerrar('ver'); if (f) f(); };
    S.otro.onclick = function () { var v = API.voz(); otroQuita(); if (v.on) { API.terminar(); cerrar('persona'); } else API.hablar(); };
    var ini = null;
    c.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('button')) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) {} ini = API.dedo('baja', e) ? null : [e.clientX, e.clientY]; if (S.lz) sZ.to(0, T.rebota[0], .8); S.lz = ini && S.quiere ? API.lanza.de(T, VH(), e.clientY) : null; });
    c.addEventListener('pointermove', function (e) {
      if (!API.dedo('mueve', e) && ini && S.lz) {
        API.lanza.mueve(T, S.lz, e.clientX - ini[0], e.clientY - ini[1], performance.now() / 1000, { arriba: false, abajo: !S.caja }); if (S.lz.golpe) golpe();
        if (S.lz.eje === 'v') { sZ.x = sZ.t = S.lz.y; sZ.v = 0; ini.fue = true; }
      } if (ini && Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 12) ini.fue = true; });
    var fin = function (e) {
      var g = S.lz, uno = !API.dedo('sube', e) && ini; S.lz = null; if (g) sZ.to(0, T.rebota[0], .8);
      if (uno && e.type === 'pointerup') { if (!ini.fue) otroPon(); else if (g && API.lanza.suelta(T, g, performance.now() / 1000) > 0) pideCaja(); } ini = null;
    };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
    /* La computadora: juntar o abrir en el trackpad (o la rueda con Ctrl) sobre Alma. */
    var rs = 0, rt = 0, sueltaRueda = function () { rs = 0; dedos('suelta'); };
    API.ov().addEventListener('wheel', function (e) {
      if (!e.ctrlKey || !(S.on || API.puede()) || !(e.target.closest && e.target.closest('.san-rock,.san-exp'))) return;
      e.preventDefault(); if (!rs) { rs = 160; dedos('empieza', [0, 0], [rs, 0]); if (!S.g) { rs = 0; return; } }
      rs = clamp(rs * Math.exp(-e.deltaY * .012), 30, 700); dedos('mueve', [0, 0], [rs, 0]); clearTimeout(rt); rt = setTimeout(sueltaRueda, 140);
    }, { passive: false });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.on && S.quiere) { e.preventDefault(); e.stopPropagation(); cerrar('persona'); } }, true);
    return true;
  }
  /* El segundo botón sale al tocar y se va solo: en la llamada, Terminar; sin llamada, Hablar. */
  function otroPon() {
    if (!S.quiere) return; verQuita(true); var v = API.voz(); S.otro.className = 'otro' + (v.on ? ' fin' : ''); S.otro.textContent = v.on ? 'Terminar' : 'Hablar'; S.otro.setAttribute('aria-label', v.on ? 'Terminar la llamada' : 'Hablar con Alma'); S.otro.hidden = false; S.esc.hidden = !!S.caja;
    clearTimeout(S.bot); S.bot = setTimeout(otroQuita, 4000);
  }
  function otroQuita() { clearTimeout(S.bot); if (S.otro && d.activeElement !== S.otro && d.activeElement !== S.esc) S.otro.hidden = S.esc.hidden = true; else if (S.otro) S.bot = setTimeout(otroQuita, 2000); }

  /* La caja de escribir y adjuntar, sin salir de aquí. Si esta página no la tiene, al chat escrito de siempre (la llamada sigue). */
  function pideCaja() {
    var C = w.AlmaChat; if (C && typeof C.caja === 'function') { try { C.caja({ pide: '', desde: 'expandida' }); return; } catch (e) { console.error(e); } }
    cerrar('persona'); var t0 = performance.now(); (function sigue() { if (S.on && performance.now() - t0 < 2500) { requestAnimationFrame(sigue); return; } API.escribir(); })();
  }
  /* La caja dice cuánto mide: los ojos suben para dejarle lugar y Volver queda encima de ella. 0: se cerró. */
  function caja(alto) {
    S.caja = Math.max(0, +alto || 0); if (!S.capa) return; S.pie.style.bottom = S.caja ? Math.round(S.caja + 14) + 'px' : ''; if (!S.on) return;
    if (S.caja) sC.to(1, .6, .86); else if (!S.cu) sC.to(0, .7, .86); if (S.cu) lugar();
  }
  /* El botón para expandir en el chat de voz (la cabeza de js/alma-chatvoz.js, donde está colgar): lo pone quien dibuja esa
     cabeza con AlmaExpandida.boton(); si no lo puso, lo pone esta pieza. */
  function boton() {
    var b = d.createElement('button'); b.type = 'button'; b.className = 'cv-redondo san-exp-ab'; b.setAttribute('aria-label', 'Expandir a Alma a pantalla completa');
    b.innerHTML = trazo('<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>'); b.onclick = function (e) { e.stopPropagation(); abrir(); }; return b;
  }
  function ponBoton() { var c = d.querySelector('html.cv-on .cv-arriba[data-lugar="voz"] .cv-der'); if (c && !c.querySelector('.san-exp-ab') && listo()) c.insertBefore(boton(), c.querySelector('.cv-colgar')); }
  if (w.MutationObserver) new MutationObserver(ponBoton).observe(d.documentElement, { attributes: true, attributeFilter: ['class'] });

  /* Los ojos de la cara que está puesta ahora, medidos una vez al empezar (en radios de la piedra). */
  function mide() {
    var p = API.piedra(), v = [].map.call(p.querySelectorAll('.san-ojo'), function (g) { return g.getBoundingClientRect(); }).filter(function (q) { return q.width > 2 && q.height > 2; });
    if (v.length !== 2) return;
    var c = p.style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/), D = parseFloat(p.style.width); if (!c || !(D > 20)) return;
    var y = ((v[0].top + v[0].bottom + v[1].top + v[1].bottom) / 4 - (+c[2] + API.ov().getBoundingClientRect().top)) / (D / 2); if (y > -.6 && y < .3) S.ojos.y = y;
  }
  function empezar() {
    if (S.on) return true; if (!listo() || !API.puede()) return false;
    mide(); S.on = true; S.fija = false; S.t = 0; S.bv = 0; sQ.x = sQ.t = sQ.v = 0; sC.x = sC.t = sC.v = 0; sX.x = sX.t = sY.x = sY.t = sZ.x = sZ.t = 0; S.haloT = 0;
    var B = T.brillo[brillo()]; S.bo.style.setProperty('--a', Math.round(B.ancho * (Math.min(VW(), VH()) > 700 ? 1.35 : 1)) + 'px');
    API.ov().classList.add('san-exp-on'); S.capa.classList.add('ve'); d.documentElement.classList.add('san-expandida');
    API.pone(cuadro); return true;
  }
  function acabar() {
    if (!S.on || S.quiere || S.g) return; S.on = false; S.b = null; cuadritoQuita(true);
    API.ov().classList.remove('san-exp-on', 'san-exp-sinhalo'); S.sh = false; API.piedra().style.removeProperty('--exp-halo'); S.capa.classList.remove('ve', 'manda'); S.capa.style.opacity = ''; d.documentElement.classList.remove('san-expandida');
    var k = API.piedra().querySelector('.san-st-spark'); if (k) k.style.transform = k.style.inset = k.style.willChange = ''; S.M = 0;
    API.pone(null);
  }
  /* Con «reducir movimiento» no crece: se funde en el tamaño nuevo. */
  function va(x, r) {
    if (!RM) { sQ.to(x, r[0], r[1]); return; }
    var p = API.piedra(), c = S.capa, m = T.quieto_ms / 2; p.style.transition = 'opacity ' + m + 'ms linear'; p.style.opacity = '0'; c.style.transition = 'opacity ' + m + 'ms linear'; c.style.opacity = '0';
    setTimeout(function () { sQ.x = sQ.t = x; sQ.v = 0; API.pone(cuadro); p.style.opacity = c.style.opacity = '1'; setTimeout(function () { p.style.transition = p.style.opacity = c.style.transition = c.style.opacity = ''; if (!S.quiere) acabar(); }, m + 30); }, m);
  }
  function abrir(o) {
    if (!empezar()) return false; if (S.quiere) return true;
    S.sola = !!(o && o.sola); poner(true); va(1, T.abre); return true;
  }
  function poner(on) {
    S.quiere = on; S.capa.classList.toggle('manda', on); otroQuita(); S.pide = 0; S.foco = '';
    var a = d.activeElement; if (on ? a && a !== d.body : a && S.capa.contains(a)) S.foco = on ? 'vol' : 'exp';
    verQuita(true); vela(on); if (!on) { S.sola = false; S.lz = null; sZ.to(0, T.rebota[0], .8); cuadritoQuita(); if (S.caja) { try { w.AlmaChat && AlmaChat.cerrarCaja && AlmaChat.cerrarCaja(); } catch (e) {} caja(0); } }
  }
  /* El único camino para salir sin los dedos: que (persona · ver · fin · calle) lo aprueba R.sale. */
  function cerrar(que) {
    if (!S.on || !S.quiere || !R.sale(que, { llamada: API.voz().on, sola: S.sola })) return false; if (S.calle && (que === 'persona' || que === 'ver')) S.cerrada = true;
    S.g = null; poner(false); va(0, T.cierra_r); return true;
  }
  /* La pantalla no se apaga mientras Alma está expandida (donde el navegador lo sabe hacer); al volver, se suelta. */
  function vela(on) {
    try {
      if (!on) { var v = S.vela; S.vela = null; if (v && v.release) v.release().catch(function () {}); return; }
      if (navigator.wakeLock && d.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (l) { if (S.quiere) S.vela = l; else l.release().catch(function () {}); }).catch(function () {});
    } catch (e) {}
    try { w.webkit.messageHandlers.alma.postMessage({ accion: 'expandida', que: on ? 'abre' : 'cierra' }); } catch (e) {}
  }

  /* ── Los dos dedos (los manda sa-nav: dosDedos) ── */
  function dedos(q, a, b) {
    if (q === 'empieza') {
      if (!empezar()) return; if (!S.b) API.pone(cuadro); if (!S.b) return;
      var L = Math.log(T.lleno * Math.hypot(VW(), VH()) / S.b.d); S.g = R.empieza(T, Math.hypot(b[0] - a[0], b[1] - a[1]), Math.exp(sQ.x * L), L); S.g.m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; S.g.antes = S.quiere; S.g.fija = false; return;
    }
    var g = S.g; if (!g) return;
    if (q === 'mueve') {
      R.mueve(T, g, Math.hypot(b[0] - a[0], b[1] - a[1]), performance.now() / 1000); if (g.golpe) golpe();
      if (RM) return;
      var gx = (a[0] + b[0]) / 2 - g.m[0], gy = (a[1] + b[1]) / 2 - g.m[1], gd = Math.hypot(gx, gy) || 1, gr = goma(gd, T.paseo_px) / gd; sX.to(gx * gr, .12, 1); sY.to(gy * gr, .12, 1);
      if (g.golpe || g.arm && !g.llena) sQ.to(g.q, .42, .9); else sQ.to(g.q, sQ.k && Math.abs(sQ.x - g.q) > .12 ? .3 : T.sigue[0], T.sigue[1]);
      return;
    }
    S.g = null; sX.to(0, T.rebota[0], .8); sY.to(0, T.rebota[0], .8);
    var on = q === 'cancela' ? g.antes : R.suelta(T, g, performance.now() / 1000), igual = on === S.quiere;
    if (!igual) { if (!on && S.calle) S.cerrada = true; poner(on); }
    if (RM) { if (!igual) va(on ? 1 : 0, T.abre); else if (!on) acabar(); return; }
    sQ.to(on ? 1 : 0, (on ? T.abre : g.llena ? T.cierra_r : T.rebota)[0], (on ? T.abre : g.llena ? T.cierra_r : T.rebota)[1]);
  }

  /* ── El cuadro: lo llama sa-nav cada vez que pinta la piedra (tamaño y lugar de la piedra chica) ── */
  function cuadro(D, x, y) {
    var ahora = performance.now(), dt = S.t ? Math.min(.05, (ahora - S.t) / 1000) : .016, W = VW(), H = VH(), q = sQ.x, v = API.voz(); S.t = ahora;
    S.b = { d: Math.max(20, D), x: x, y: y };
    var quieta = Math.abs(q - sQ.t) < .004 && Math.abs(sQ.v) < .04 && !S.g;
    if (!S.quiere && !S.g && quieta && sQ.t === 0 && !RM) setTimeout(acabar, 0);
    var p = R.pose(T, S.b, W, H, q, sC.x, S.ojos), fija = S.quiere && quieta; S.fija = fija;
    var k = API.piedra().querySelector('.san-st-spark'), late = 1 + .05 * v.env * p.k;
    /* los ojos van en su propia capa, dibujada una vez a su tamaño final y achicada al empezar: nítidos llena y sin repintar */
    var M = p.od / (S.ojos.r * S.b.d); if (k && Math.abs(M / (S.M || .01) - 1) > .01) { S.M = M; k.style.inset = (-(M - 1) * 50).toFixed(2) + '%'; k.style.willChange = 'transform'; }
    if (k) k.style.transform = 'translateY(' + ((p.sube + sZ.x * clamp(p.k, 0, 1) / p.d) / S.M * 100).toFixed(3) + '%) scale(' + (p.ojos * late / S.M).toFixed(5) + ')';
    /* el borde sigue la frase, no cada sílaba: así nunca parpadea (menos de 3 destellos por segundo) */
    S.bv += (v.env - S.bv) * (1 - Math.exp(-dt * 4.5)); var B = T.brillo[brillo()], tapa = R.borde(p.k);
    S.bo.style.opacity = (tapa * clamp(B.luz * (RM ? 1 : .84 + .32 * v.p) * (S.cu ? .85 : 1) + S.bv * B.voz * .6, 0, 1)).toFixed(3);
    if (ahora - S.haloT > 500) { S.haloT = ahora; var bg = API.halo(); if (bg && bg !== S.halo) { S.halo = bg; S.bo.style.background = bg; } }
    var hk = R.halo(p.k), sh = hk < .01; if (sh !== S.sh) { S.sh = sh; API.ov().classList.toggle('san-exp-sinhalo', sh); } if (!sh) API.piedra().style.setProperty('--exp-halo', hk.toFixed(3));
    var ve = clamp((p.k - .75) / .25, 0, 1) * (S.quiere ? 1 : .6); S.pie.style.opacity = ve.toFixed(3); S.pie.style.visibility = ve > .02 ? 'visible' : 'hidden';
    if (S.foco && (S.foco === 'vol' ? ve > .5 : p.k < .5)) { var f = S.foco === 'vol' ? S.vol : API.ov().querySelector('[data-a="expandir"]'); S.foco = ''; if (f) try { f.focus({ preventScroll: true }); } catch (e) {} }
    if (S.cu) { var et = ahora - S.cuT; API.mira(et < T.cuadrito.mira_ms && !RM ? { x: 0, y: 1, w: clamp(et / 200, 0, 1) * clamp((T.cuadrito.mira_ms - et) / 250, 0, 1) } : null); if (ahora > S.cuFin && !(v.on && v.habla && ahora < S.cuFin + 4000)) cuadritoQuita(); }
    else API.mira(null);
    var a = 1 - clamp(p.k, 0, 1); return { d: p.d, x: p.x + sX.x * a, y: p.y + sY.x * a, q: q };
  }

  /* ── El Cuadrito: AlmaExpandida.cuadrito({ clase: giro|traduccion|mensaje|dato, giro, grande, chico }). Solo expandida. ── */
  function cuadrito(x) {
    if (!S.on || !S.quiere) return false; var o = R.cuadro(x, S.calle); if (!o) return false;
    if (S.cu && R.peso(o) < R.peso(S.cu) && performance.now() < S.cuFin) return false;   // un giro no lo tapa un mensaje
    var igual = S.cu && S.cu.clase === o.clase; S.cu = o; S.cuT = performance.now(); S.cuFin = S.cuT + R.dura(T, o); if (igual) S.cuT -= T.cuadrito.mira_ms;
    sC.to(1, .6, .86); var pinta = function () {
      if (S.cu !== o) return; var c = S.cuEl, t = d.createElement('div'), g = o.clase === 'giro'; c.className = 'san-exp-cu' + (g ? ' giro' : '') + (igual ? ' si' : ''); c.textContent = '';
      if (g) c.insertAdjacentHTML('beforeend', trazo(GIRO[o.giro] || GIRO.recto)); if (o.chico) { var s = d.createElement('small'); s.textContent = o.chico; t.appendChild(s); }
      var p = d.createElement('p'); p.textContent = o.grande; t.appendChild(p); c.appendChild(t); S.sr.textContent = (o.grande + (o.chico ? '. ' + o.chico : '')); lugar(); if (!igual) { void c.offsetWidth; c.classList.add('si'); }
    };
    if (igual || RM) pinta(); else setTimeout(pinta, T.cuadrito.asoma_ms); return true;
  }
  /* Debajo de los ojos y nunca encima de Volver. */
  function lugar() {
    var H = VH(), W = VW(), p = R.pose(T, S.b || { d: 200, x: W / 2, y: H / 2 }, W, H, 1, 1, S.ojos), arriba = p.oy + p.od / 2 + (H < T.ojos.bajo_px ? 14 : 34), h = S.cuEl.offsetHeight, tope = (H < T.ojos.bajo_px ? H - 10 : S.pie.getBoundingClientRect().top - 16) - h;
    S.cuEl.style.top = Math.round(Math.max(p.oy + p.od / 2 + 8, Math.min(arriba, tope))) + 'px';
  }
  function cuadritoQuita(ya) { if (!S.cu) return; S.cu = null; S.cuEl.classList.remove('si'); S.sr.textContent = ''; if (ya) { sC.x = sC.t = 0; sC.v = 0; } else if (!S.caja) sC.to(0, .7, .86); }
  /* La tarjeta de la llamada (AlmaTarjeta). Si acabas de pedir ver algo, sale entera; si llegó sola, su título va al Cuadrito
     con Ver y el tablero queda para cuando vuelvas. La misma tarjeta no se dice dos veces. */
  function tarjeta(t) {
    if (!t || !t.titulo || t.clave === 'reposo') return false;
    var id = String(t.id || t.titulo), misma = id === S.tar; S.tar = id; if (!S.on || !S.quiere) return false;
    if (S.pide > performance.now()) { cerrar('ver'); return false; }
    if (!misma) { cuadrito({ clase: 'dato', grande: t.titulo, chico: t.subtitulo || t.sub || '' }); verPon(null); } return true;
  }
  /* Algo que iba a tapar la pantalla (js/alma-transporte.js): true si Alma está llena en una llamada y se quedó con ella. */
  function llega(x, alVer) { if (!S.on || !S.quiere || !API.voz().on) return false; cuadrito(x); verPon(alVer); return true; }
  /* Ver, al lado de Volver: sale con lo que llegó y se va solo. alVer: qué abrir; sin él, volver ya lo enseña. */
  function verPon(alVer) { S.alVer = alVer || null; otroQuita(); S.ver.hidden = !S.otro.hidden; clearTimeout(S.verT); S.verT = setTimeout(verQuita, R.ver_ms); }
  function verQuita(ya) { clearTimeout(S.verT); if (!ya && S.ver && d.activeElement === S.ver) S.verT = setTimeout(verQuita, 2000); else if (S.ver) S.ver.hidden = true; }
  /* Lo que dijo o escribió la persona (sa-nav, addMsg). */
  function oye(t) { if (!S.on || !S.quiere) return; var p = R.pideVer(t); if (p === 'ya' && S.tar) cerrar('ver'); else if (p) S.pide = performance.now() + R.pide_ms; }

  /* ── Sola en Modo calle ── */
  function mira() {
    if (!listo()) return; var s = { ajuste: ajusteSola(), calle: S.calle, contexto: S.contexto, visible: d.visibilityState === 'visible', cerrada: S.cerrada, puede: !S.on && API.puede() };
    if (S.on && S.sola && !R.sigueSola(s)) { cerrar('calle'); return; }
    if (R.sola(s)) abrir({ sola: true });
  }
  function contexto(c) { c = c && c.disponible !== false ? String(c.contexto || 'sin') : 'sin'; if (c !== 'caminando' && c !== 'bici' && c !== 'parado') S.cerrada = false; S.contexto = c; mira(); }
  function calle(on) { on = !!on; if (on === S.calle) return; S.calle = on; if (!on) S.cerrada = false; mira(); }
  /* Se acabó la llamada (sa-nav, llamadaCierra). Si no la colgó la persona pudo ser un corte: se espera el margen por si vuelve. */
  function colgo(sola) { clearTimeout(S.colgoT); S.colgoT = setTimeout(function () { if (API && API.voz().on) return; S.tar = ''; if (!S.on) return; if (S.sola) mira(); else cerrar('fin'); }, sola ? R.margen_ms : 0); }
  w.addEventListener('resize', function () { if (!S.on) return; S.fija = false; API.pone(cuadro); if (S.cu) lugar(); });
  d.addEventListener('visibilitychange', function () { if (d.visibilityState === 'visible') { if (S.quiere) vela(true); mira(); } });

  w.AlmaExpandida = { reglas: R, abrir: abrir, cerrar: function () { return cerrar('persona'); }, dedos: dedos, tarjeta: tarjeta, llega: llega, oye: oye,
    /* lo que manda la app: con ver, el botón Ver le pide que lo abra (alma-app AlmaExpandida.llega) */
    cuadrito: function (x) { var r = cuadrito(x); if (x && x.ver && S.quiere) verPon(function () { try { w.webkit.messageHandlers.alma.postMessage({ accion: 'expandida', que: 'ver' }); } catch (e) {} }); return r; }, contexto: contexto, calle: calle, colgo: colgo, caja: caja, boton: boton,
    ajuste: function (k, v) { if (k === 'brillo') { if (v != null) { guarda('sa_exp_brillo', v === 'viva' ? 'viva' : 'suave'); try { w.webkit.messageHandlers.alma.postMessage({ accion: 'expandida', que: 'brillo', brillo: brillo() }); } catch (e) {} } return brillo(); } if (v != null) { guarda('sa_exp_sola', v ? '1' : '0'); S.cerrada = false; mira(); } return ajusteSola(); },
    estado: function () { return { on: S.on, llena: S.quiere, sola: S.sola, q: sQ ? sQ.x : 0, fija: S.fija, cuadrito: S.cu ? S.cu.clase : '', caja: S.caja, baja: sZ ? sZ.x : 0, armada: !!(S.g && S.g.arm) }; } };
})(typeof window !== 'undefined' ? window : globalThis);
