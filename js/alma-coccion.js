/* La Pantalla de cocción (Juan, 12-dic-2026: halo «C · Anillo con manecilla», registro pjmxkrcn58814) y el Fin de la
   cocción «B · Pan de oro» (pjmxkvmu3u757). Una capa de la Cocina, casi negra: el platillo terminado muy de cerca con un
   zoom lentísimo (la foto final de la receta, Decisión 043), Alma al centro con su halo temporizador (el de siempre:
   SANav.roca + SANav.rocaTemporizador; nunca dos rocas: mientras está abierta, la del botón se esconde), el tiempo grande
   y fino y «Receta · 56 °C». Tocarla muestra Parar y Volver unos segundos.
   Cuando la cocción termina (fase «termino» con la alarma sonando) viene el Pan de oro, una vez por cocción: el anillo
   se cierra en coral, Alma salta de alegría, caen hojas de oro con su peso por detrás de ella, una luz cálida llena la
   pantalla y dice «¡Lista! Quedó en su punto.»; luego Alma se encoge y viaja a su esquina (abajo a la izquierda) y el
   platillo queda en grande, moviéndose despacio, con «Parar alarma». Con «reducir movimiento»: sin hojas, sin saltos,
   sin viaje (cambia de lugar) y la foto quieta. Los números salen de ds/tokens/roca.json (halo.temporizador).
   Se abre: en el iPad sola mientras hay cocción (una vez por cocción; «Volver» la cierra), en cualquier aparato al
   terminar, con cocina.html#coccion (la píldora de la hora lleva aquí) y, sin el Joule, cocina.html#coccion-demo.
   La alimenta AlmaCoccion (js/sa-nav.js, coccionJoule) con el evento «alma-coccion». Un bucle de cuadros solo mientras
   dura el Pan de oro; el resto es CSS y un reloj de 1 s mientras cuenta y está abierta.
   PantallaCoccion.abrir() · cerrar() · abierta() · estado() */
(function (w) {
  'use strict';
  var d = w.document;
  var app = w.webkit && w.webkit.messageHandlers && w.webkit.messageHandlers.alma;
  var V = { el: null, on: false, roca: null, piedra: null, E: null, tic: 0, ctl: 0, raf: 0, fin: null, cerrada: '', celebrada: '' };
  var T = null;
  function tok() {
    if (!T && w.SANav && w.SANav.tokens) { try { T = w.SANav.tokens().halo.temporizador; } catch (e) { T = null; } }
    return T || { coccion: { controles_ms: 4000 }, fin_oro: { celebra_ms: 2900, encoge_ms: 380, pasa_ms: 1150, hojas: 44, masa: 1, arrastre: .08, vaiven: 9, vaiven_hz: .9, giro: 260, solidas: .3, g: 3400, ref: 844, margen: 24, escalon_s: 1.1, azar_s: .08, chico: { frac: .13, min: 44, max: 72, margen: 16 }, frase: '¡Lista! Quedó en su punto.' } };
  }
  function reducido() { return !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function ipad() { return Math.min(w.innerWidth, w.innerHeight) >= 700; }
  function demo() { return /coccion-demo/.test(String(w.location.hash || '')); }
  function clave(e) { return e ? String(e.empezo || e.receta || 'x') : ''; }
  function $(s) { return V.el ? V.el.querySelector(s) : null; }
  function foto() {
    var R = w.Recetario, k = R && R.fotoFinal ? R.fotoFinal(R.RECETA) : '';
    return k ? '../assets/recetario/' + k + '.jpg' : '';
  }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  /* El tiempo grande: «1:12:05» o «12:05»; calentando, la temperatura del agua. */
  function tiempo(e) {
    var s = Date.now() / 1000;
    if (!e || !e.activa) return '';
    if (e.fase === 'termino') return '¡Lista!';
    if (e.fase === 'calentando') return (typeof e.agua === 'number' ? Math.round(e.agua) : '—') + ' °C';
    if (e.fase === 'agua_lista') return 'Agua lista';
    var r = typeof e.fin === 'number' ? Math.max(0, Math.round(e.fin - s)) : 0, h = Math.floor(r / 3600), m = Math.floor(r % 3600 / 60);
    return (h ? h + ':' + dos(m) : String(m)) + ':' + dos(r % 60);
  }
  function linea(e) {
    if (!e || !e.activa) return 'No hay nada cocinándose ahora';
    var r = (e && e.receta) || 'Cocción libre', t = e && e.objetivo ? ' · ' + String(e.objetivo).replace('.', ',') + ' °C' : '';
    if (e && e.fase === 'calentando') return 'Calentando el agua a ' + (e.objetivo || '') + ' °C · ' + r;
    if (e && e.fase === 'agua_lista') return 'Mete la bolsa al agua · ' + r + t;
    return r + t;
  }
  function aviso(e) { return e && e.fase === 'sin_senal' ? 'Perdí al Joule, sigo contando' : ''; }
  function mandar(m) { if (app) { try { app.postMessage(m); } catch (x) {} return true; } return false; }

  function armar() {
    if (V.el) return;
    var el = d.createElement('div');
    el.className = 'cc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pantalla de cocción'); el.hidden = true;
    el.innerHTML = '<div class="cc-foto"><img alt=""></div><div class="cc-velo"></div><div class="cc-calor"></div><canvas class="cc-hojas" aria-hidden="true"></canvas>' +
      '<div class="cc-alma"><div class="cc-salto"></div></div>' +
      '<div class="cc-txt" aria-live="polite"><b class="cc-t"></b><span class="cc-s"></span><span class="cc-aviso"></span></div>' +
      '<p class="cc-lista"></p><i class="cc-sb"></i>' +
      '<div class="cc-ctl"><button type="button" data-cc="parar">Parar</button><button type="button" data-cc="volver">Volver</button></div>' +
      '<div class="cc-fin"><button type="button" class="cc-alarma" data-cc="alarma">Parar alarma</button><button type="button" class="cc-cerrar" data-cc="volver">Volver</button></div>';
    d.body.appendChild(el);
    V.el = el;
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-cc]');
      if (!b) { controles(); return; }
      var a = b.getAttribute('data-cc');
      if (a === 'volver') { V.cerrada = clave(V.E); cerrar(); }
      else if (a === 'parar') parar();
      else if (a === 'alarma') callar();
    });
    d.addEventListener('keydown', function (e) { if (V.on && e.key === 'Escape') { V.cerrada = clave(V.E); cerrar(); } });
  }
  function controles() {
    if (!V.on || V.el.classList.contains('cc-termino')) return;
    V.el.classList.add('cc-ctl-on'); clearTimeout(V.ctl);
    V.ctl = setTimeout(function () { V.el.classList.remove('cc-ctl-on'); }, tok().coccion.controles_ms || 4000);
  }
  function parar() {
    if (!mandar({ accion: 'joule', que: 'parar' }) && w.AlmaCoccion) w.AlmaCoccion.evento({ activa: false, fase: '', t: Date.now() / 1000 });
    cerrar();
  }
  function callar() {
    sonar(false);
    if (!mandar({ accion: 'coccion', que: 'parar' }) && w.AlmaCoccion && V.E) w.AlmaCoccion.evento(Object.assign({}, V.E, { alarma: false }));
  }
  /* La alarma de la página: solo fuera de la app (en la app suena la suya, CoccionJoule.swift). Tres notas que suben. */
  var AU = { ctx: null, iv: 0 };
  function sonar(si) {
    clearInterval(AU.iv); AU.iv = 0;
    if (!si || app) return;
    var C = w.AudioContext || w.webkitAudioContext; if (!C) return;
    try { AU.ctx = AU.ctx || new C(); } catch (e) { return; }
    var una = function () {
      var t0 = AU.ctx.currentTime + .05;
      [659.25, 783.99, 987.77].forEach(function (f, i) {
        var os = AU.ctx.createOscillator(), g = AU.ctx.createGain(), t = t0 + i * .28;
        os.type = 'sine'; os.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.0005, t + 1.1);
        os.connect(g); g.connect(AU.ctx.destination); os.start(t); os.stop(t + 1.2);
      });
    };
    una(); AU.iv = setInterval(una, 2200);
  }

  /* ── Pintar el estado ── */
  function pintar() {
    if (!V.on) return;
    var e = V.E || {};
    $('.cc-t').textContent = tiempo(e) || '—';
    $('.cc-s').textContent = linea(e);
    $('.cc-aviso').textContent = aviso(e);
    V.el.classList.toggle('cc-sin', e.fase === 'sin_senal');
    if (V.piedra && w.SANav && w.SANav.rocaTemporizador) w.SANav.rocaTemporizador(V.piedra, e.activa ? e : null);
    var termino = e.activa && e.fase === 'termino';
    V.el.classList.toggle('cc-alarma-on', !!(termino && e.alarma));
    if (termino && !V.el.classList.contains('cc-termino') && !V.raf) {
      if (e.alarma && V.celebrada !== clave(e)) panDeOro(); else quieto();
    }
    if (!termino && V.el.classList.contains('cc-termino')) reiniciar();
    if (termino && !e.alarma) sonar(false);
  }
  function seguir() {
    var cuenta = V.on && V.E && V.E.activa && (V.E.fase === 'cocinando' || V.E.fase === 'sin_senal') && d.visibilityState !== 'hidden';
    if (cuenta && !V.tic) V.tic = setInterval(function () { if (V.on) pintar(); }, 1000);
    else if (!cuenta && V.tic) { clearInterval(V.tic); V.tic = 0; }
  }
  function evento(e) {
    V.E = e || null;
    var c = clave(e);
    if (e && e.activa && !V.on && V.cerrada !== c && w.location.pathname.indexOf('cocina') >= 0) {
      if (e.fase === 'termino' ? e.alarma && V.celebrada !== c : ipad()) abrir();
    }
    if (V.on && (!e || !e.activa)) { cerrar(); return; }
    pintar(); seguir();
  }

  /* ── Abrir y cerrar (la roca: una sola) ── */
  function abrir() {
    if (!w.SANav || !w.SANav.roca) { setTimeout(abrir, 200); return; }
    armar();
    if (V.on) return;
    V.on = true;
    var f = foto(), img = $('.cc-foto img'); if (f && img.getAttribute('src') !== f) img.src = f;
    V.el.hidden = false; V.el.classList.toggle('cc-ipad', ipad());
    d.documentElement.classList.add('cc-abierta');
    try { w.SANav.hide(true); } catch (x) {}   // nunca dos rocas: la del botón se esconde mientras esta está
    V.roca = $('.cc-salto');
    V.piedra = w.SAPiezas.roca(V.roca, { tam: ipad() ? 'alice' : 'grande' });   // la roca en la escala común (Decisión 136): grande = la de la llamada
    reiniciar();
    pintar(); seguir();
    if (w.CocinaCambio) w.CocinaCambio();
  }
  function cerrar() {
    if (!V.on) return;
    V.on = false; cancelAnimationFrame(V.raf); V.raf = 0; sonar(false);
    clearInterval(V.tic); V.tic = 0; clearTimeout(V.ctl);
    V.el.hidden = true; V.el.className = 'cc';
    if (V.roca) V.roca.innerHTML = '';
    V.piedra = null;
    d.documentElement.classList.remove('cc-abierta');
    try { w.SANav.hide(false); } catch (x) {}
    if (w.CocinaCambio) w.CocinaCambio();
  }
  function reiniciar() {
    cancelAnimationFrame(V.raf); V.raf = 0;
    V.el.classList.remove('cc-termino', 'cc-celebra', 'cc-pasa', 'cc-platillo');
    var a = $('.cc-alma'); if (a) a.style.transform = '';
    if (V.roca) V.roca.style.transform = '';
    $('.cc-lista').textContent = '';
    var cv = $('.cc-hojas'); if (cv) { var g = cv.getContext('2d'); if (g) g.clearRect(0, 0, cv.width, cv.height); }
  }
  /* Terminó sin fiesta (ya se vio o se abrió después): el platillo y Alma en su esquina, de una vez. */
  function quieto() {
    V.el.classList.add('cc-termino', 'cc-platillo');
    $('.cc-lista').textContent = tok().fin_oro.frase;
    if (V.piedra) w.SANav.rocaTemporizador(V.piedra, V.E);
    esquina(1, true);
  }
  /* Alma en su esquina: k = 0 (centro) … 1 (abajo a la izquierda, chica). */
  var PS = { x: 0, y: 0, s: 1, vx: 0, vy: 0, vs: 0, tx: 0, ty: 0, ts: 1 };
  function destino() {
    /* sin la transformación de ahora (offset*): el destino no se mueve mientras Alma viaja */
    var F = tok().fin_oro.chico, a = $('.cc-alma'), D = a.offsetWidth || 180, sb = ($('.cc-sb') || {}).offsetHeight || 0;
    var dc = Math.max(F.min, Math.min(F.max, Math.min(w.innerWidth, w.innerHeight) * F.frac)), m = F.margen + dc / 2;
    return { x: m - (a.offsetLeft + D / 2), y: (V.el.clientHeight - m - sb) - (a.offsetTop + a.offsetHeight / 2), s: dc / D };
  }
  function esquina(k, ya) {
    var p = destino(), a = $('.cc-alma');
    PS.tx = p.x * k; PS.ty = p.y * k; PS.ts = 1 + (p.s - 1) * k;
    if (ya) { PS.x = PS.tx; PS.y = PS.ty; PS.s = PS.ts; PS.vx = PS.vy = PS.vs = 0; }
    a.style.transform = 'translate(' + PS.x.toFixed(1) + 'px,' + PS.y.toFixed(1) + 'px) scale(' + PS.s.toFixed(3) + ')';
  }

  /* ── El Pan de oro ── */
  /* La lluvia de hojas, compartida (Mandado de transporte, Decisión 111: js/alma-transporte.js la usa al llegar; ninguna
     copia; Decisión 111 (docs/decisiones/111-mandado-transporte.md)). AlmaOro.hojas(canvas, { hojas: n, … lo de fin_oro }) → { caer(cx, dt) → quedan hojas cayendo }. */
  function azar(a, b) { return a + Math.random() * (b - a); }
  function oro(cv, op) {
    var F = Object.assign({}, tok().fin_oro, op || {}), n = F.hojas, lista = [], P, L = { dpr: Math.min(2, w.devicePixelRatio || 1), w: w.innerWidth, h: w.innerHeight };
    L.cx = L.w / 2; cv.width = L.w * L.dpr; cv.height = L.h * L.dpr;
    for (var i = 0; i < n; i++) lista.push(azar(-.04, 1.04) * L.w);
    lista.sort(function (a, b) { return Math.abs(a - L.cx) - Math.abs(b - L.cx); });
    P = lista.map(function (x, i) {
      var sol = Math.random() < F.solidas;
      return { sol: sol, x0: x, y: -F.margen - azar(0, 160), vy: azar(0, 40), sale: i / n * F.escalon_s + azar(-F.azar_s, F.azar_s), t: 0,
        masa: sol ? 3 : F.masa, arr: sol ? .058 : F.arrastre, vai: sol ? 0 : F.vaiven, hz: F.vaiven_hz, tam: sol ? azar(1.6, 2.8) : azar(3, 6.5),
        ang: azar(0, 360), gira: (sol ? 70 : F.giro) * azar(.5, 1) * (Math.random() < .5 ? -1 : 1), flip: azar(0, 6.28), fase: azar(0, 1), forma: Math.floor(azar(0, 3)) };
    });
    /* a = g − (arrastre / masa) · v · |v| (la cuenta de AlmaFisica), en px de la pantalla de referencia. */
    function caer(cx, dt) {
      var s = dt / 1000, u = L.h / F.ref, g = F.g * u, vivas = 0;
      cx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0); cx.clearRect(0, 0, L.w, L.h);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.t += s; if (p.t < p.sale) { vivas++; continue; }
        if (p.y > L.h + 20) continue; vivas++;
        var tt = p.t - p.sale, a = g - (p.arr / p.masa) * p.vy * Math.abs(p.vy) / u;
        p.vy += a * s; p.y += p.vy * s; p.ang += p.gira * s;
        var x = p.x0 + p.vai * u * 2.2 * Math.sin(2 * Math.PI * (p.hz * tt + p.fase)), fl = Math.cos(p.flip + tt * (p.sol ? 3 : 5.5)), luz = .55 + .45 * Math.abs(fl);
        var al = Math.min(1, tt / .25) * (p.y > L.h * .8 ? Math.max(0, 1 - (p.y - L.h * .8) / (L.h * .2)) : 1), T2 = p.tam * Math.max(1, L.h / 700);
        cx.save(); cx.translate(x, p.y); cx.rotate(p.ang * Math.PI / 180); cx.scale(Math.max(.18, Math.abs(fl)), 1);
        cx.fillStyle = 'rgba(' + Math.round(200 + 50 * luz) + ',' + Math.round(150 + 60 * luz) + ',' + Math.round(70 + 40 * luz) + ',' + (al * .92).toFixed(3) + ')';
        cx.beginPath();
        if (p.sol) cx.rect(-T2 / 2, -T2 / 2, T2, T2);
        else if (p.forma === 0) { cx.moveTo(-T2, -T2 * .35); cx.lineTo(T2 * .7, -T2 * .6); cx.lineTo(T2, T2 * .4); cx.lineTo(-T2 * .5, T2 * .55); }
        else if (p.forma === 1) { cx.moveTo(-T2 * .8, 0); cx.lineTo(0, -T2 * .7); cx.lineTo(T2 * .9, -T2 * .1); cx.lineTo(T2 * .2, T2 * .6); }
        else { cx.moveTo(-T2, -T2 * .2); cx.lineTo(T2 * .3, -T2 * .5); cx.lineTo(T2 * .8, T2 * .3); cx.lineTo(-T2 * .4, T2 * .45); }
        cx.closePath(); cx.fill(); cx.restore();
      }
      return vivas > 0;
    }
    return { caer: caer, n: P.length };
  }
  w.AlmaOro = { hojas: oro };
  function resorte(dt) {
    var h = Math.min(.032, dt / 1000), n = Math.max(1, Math.ceil(dt / 1000 / h)), k = 30, c = 9.5;
    for (var i = 0; i < n; i++) {
      PS.vx += (k * (PS.tx - PS.x) - c * PS.vx) * h; PS.x += PS.vx * h;
      PS.vy += (k * (PS.ty - PS.y) - c * PS.vy) * h; PS.y += PS.vy * h;
      PS.vs += (k * 1.4 * (PS.ts - PS.s) - c * 1.1 * PS.vs) * h; PS.s += PS.vs * h;
    }
  }
  function panDeOro() {
    var F = tok().fin_oro, rm = reducido(), cv = $('.cc-hojas'), cx = cv.getContext && cv.getContext('2d');
    V.celebrada = clave(V.E);
    V.el.classList.remove('cc-ctl-on'); clearTimeout(V.ctl);
    V.el.classList.add('cc-termino', 'cc-celebra');
    if (V.piedra) w.SANav.rocaTemporizador(V.piedra, V.E);   // el anillo se cierra en coral y late
    sonar(true);
    setTimeout(function () { if (V.on) $('.cc-lista').textContent = F.frase; }, 650);
    var lluvia = !rm && cx ? oro(cv) : null;
    PS.x = PS.y = PS.vx = PS.vy = PS.vs = 0; PS.s = 1; PS.tx = PS.ty = 0; PS.ts = 1;
    var t0 = 0, prev = 0, ce = F.celebra_ms, pasa = false, salto = V.roca, a = $('.cc-alma');
    function cuadro(ahora) {
      V.raf = 0; if (!V.on) return;
      if (!t0) t0 = prev = ahora;
      var dt = Math.min(100, ahora - prev), t = ahora - t0; prev = ahora;
      var hay = lluvia ? lluvia.caer(cx, dt) : false;
      /* tres saltitos con aplastón mientras celebra */
      if (!rm && t < ce) {
        var per = 620, q = (t - 200) / per, k = q - Math.floor(q), alto = Math.min(w.innerHeight * .06, 46);
        var y = q > 0 && q < 3 ? -alto * 4 * k * (1 - k) : 0, sq = q > 0 && q < 3 && (k < .1 || k > .92) ? .08 : 0;
        salto.style.transform = 'translateY(' + y.toFixed(1) + 'px) scale(' + (1 + sq).toFixed(3) + ',' + (1 - sq).toFixed(3) + ')';
      } else salto.style.transform = '';
      if (t >= ce && !pasa) {
        pasa = true; V.el.classList.remove('cc-celebra'); V.el.classList.add('cc-pasa', 'cc-platillo');
        if (rm) esquina(1, true); else { var p = destino(); PS.ts = p.s; PS.tx = PS.ty = 0; }
      }
      if (pasa && !rm) {
        if (t >= ce + F.encoge_ms) { var p2 = destino(); PS.tx = p2.x; PS.ty = p2.y; PS.ts = p2.s; }   // primero se encoge, luego viaja
        resorte(dt);
        a.style.transform = 'translate(' + PS.x.toFixed(1) + 'px,' + PS.y.toFixed(1) + 'px) scale(' + PS.s.toFixed(3) + ')';
      }
      if (t < ce + F.pasa_ms + 600 || hay) V.raf = requestAnimationFrame(cuadro);
      else { V.el.classList.remove('cc-pasa'); if (!rm) esquina(1, true); }
    }
    V.raf = requestAnimationFrame(cuadro);
  }

  w.addEventListener('alma-coccion', function (ev) { evento(ev.detail); });
  d.addEventListener('visibilitychange', function () { seguir(); if (d.visibilityState === 'visible') pintar(); });
  w.addEventListener('resize', function () { if (V.on && V.el.classList.contains('cc-platillo') && !V.raf) esquina(1, true); });
  function desdeHash() {
    if (!/^#coccion/.test(w.location.hash)) return;
    V.E = w.AlmaCoccion && w.AlmaCoccion.estado ? w.AlmaCoccion.estado() : V.E;
    abrir();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', desdeHash); else desdeHash();
  w.PantallaCoccion = { abrir: abrir, cerrar: cerrar, abierta: function () { return V.on; }, estado: function () { return V.E; }, panDeOro: function () { if (V.on) { reiniciar(); panDeOro(); } } };
})(window);
