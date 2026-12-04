/* La física de los botones y los bloques (Juan, 4-dic-2026: «las mismas propiedades que le acabamos de poner a los bloques
   del dashboard tienen que tener los botones de la pantalla de inicio. Exactamente los mismos»). Un solo archivo para el
   inicio del teléfono, el tablero del iPad y el escritorio. Cada elemento con data-fisica («bloque» o «pieza»; las piezas
   se mueven menos) es un cuerpo:
     · material (data-material, Juan, 4-dic-2026): «solido» (chat, llamada, Tablero, Pendientes: blancos) pesa, cae más
       rápido, rebota poco y en reposo no levita; «vidrio» (los semitransparentes, y lo que no lo dice) es liviano, cae
       más suave (el aire lo frena) y en reposo levita apenas (MATERIAL, abajo);
     · flotar: el vidrio sube y baja muy poco (~1 px), cada uno a su ritmo (su fase, que avanza sola: nunca salta);
     · peso: al apretarlo se hunde un poco y rebota;
     · levitar: si lo dejas apretado se eleva; al soltarlo cae con gravedad y rebota hasta quedarse quieto;
     · gravedad: AlmaFisica.gravedad() los deja caer desde arriba de la pantalla (encima del borde de arriba, nunca desde
       su lugar ni desde la roca), uno tras otro, y rebotan (la entrada);
     · reposo: sin toques por reposo_s, flotan un poco más y más despacio; un toque los despierta;
     · empujar: si la roca pasa cerca (o.obstaculo() → { x, y, r, fuera }), se apartan con un empujón suave y vuelven con
       resorte. Nunca uno encima de otro: si al apartarse dos se tocarían, se separan entre ellos.
   Usa las propiedades translate, rotate y scale (no transform): se suma a lo que ya mueve la página sin pisarlo.
   Con «reducir movimiento» no corre. AlmaFisica.iniciar({ selector, obstaculo, reposo_s, gravedad }) una vez;
   AlmaFisica.estado() → { cuerpos, empujados, reposo }. Lo que entra por el selector sin data-fisica (p. ej. los
   satélites de la órbita) es una pieza. AlmaFisica.caja(el) → dónde está en su lugar, sin lo que le suma la física
   (para ubicar un botón junto a otro: medir el que flota con getBoundingClientRect lo haría saltar cada vez).
   Para que la roca agarre cosas (las escenas de la siesta):
     · AlmaFisica.cuerpos() → [{ el, id, rect, casa: { x, y } (su centro sin lo que le sumamos), agarrado }];
     · AlmaFisica.agarrar(el) lo suelta de su resorte: sigue al punto que le digas, sin rebote;
     · AlmaFisica.llevar(el, x, y, { ms, arco }) → Promise: lo lleva (agarrado) a ese punto de la pantalla en ms, con
       un arco de arco px hacia arriba;
     · AlmaFisica.mover(el, x, y) lo lleva ya a ese punto (agarrado; cuadro por cuadro, como la mano de la roca);
     · AlmaFisica.sacudir(px) un golpe en el piso: todos saltan px y caen con rebote (los agarrados no);
     · AlmaFisica.soltar(el, { volver: true, ms }) lo suelta: con volver, regresa a su lugar levitando (ms) con el mismo
       resorte y al llegar cae y rebota; con volver: false se queda donde lo dejaron (su nueva casa, hasta recargar).
   Mientras uno va agarrado los demás le abren paso: nunca se enciman dos cuerpos. */
(function (w, d) {
  "use strict";
  if (w.AlmaFisica) return;
  var RM = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches);
  /* Los números de la caída y de la órbita (Juan, 4-dic-2026: «al caer y llegar a su posición, un pequeño rebote, no
     demasiado porque no es un material demasiado elástico […] y la suficiente compresión […] Luego todos se quedan
     orbitando levemente, sutilmente, con movimiento estilo Weebo»). Más rígido que la gelatina de la roca (ROCA.gelatina).
     Lo común a todos (CAE):
     · margen: cuántos px arriba del borde de arriba de la pantalla empieza cada uno (todo su alto afuera); escalon: px
       más alto cada uno; espera: su desfase (s) (mientras espera no se ve: nunca queda colgado en el aire ni se pinta en
       su lugar antes de caer); tarde_ms: lo que aparece hasta ese tiempo después de la entrada también entra cayendo;
     · golpe: vuelve el aplastón un empujón del resorte; aplasta_k / aplasta_c: el resorte que lo devuelve (se apaga en
       2 oscilaciones); ancho: cuánto se ensancha por lo que se aplasta.
     Lo de cada material (MATERIAL; Juan, 4-dic-2026: «los que son sólidos deben tener peso y ser afectados más por la
     gravedad […] los semitransparentes […] flotan; ligeramente nada más»):
     · g: gravedad (px/s²); aire: la velocidad más alta (px/s) a la que cae (el aire frena al liviano; 0 = sin freno);
     · rebote: lo que devuelve el piso, hasta rebote_max px/s (caiga de donde caiga, 1 rebote corto); v_min: por debajo
       se queda; aplasta: cuánto se aplasta por cada px/s del golpe, hasta aplasta_max;
     · levita: px que sube y baja en reposo (0 = quieto: solo la gravedad lo mueve).
     ORBITA, lo común del levitar: reposo (cuánto más, sin toques), lento (cuánto más despacio, sin toques), x (lo ancho
     del óvalo frente a lo alto), T / T_mas (segundos de cada vuelta: cada uno el suyo, lento). */
  var CAE = { margen: 24, escalon: 6, espera: .02, tarde_ms: 5000, golpe: 50, aplasta_k: 900, aplasta_c: 30, ancho: .55 };
  var MATERIAL = {
    solido: { g: 3600, aire: 0, rebote: .2, rebote_max: 220, v_min: 230, aplasta: .00012, aplasta_max: .07, levita: 0 },
    vidrio: { g: 2200, aire: 1300, rebote: .3, rebote_max: 300, v_min: 140, aplasta: .00016, aplasta_max: .1, levita: 1 }
  };
  var ORBITA = { reposo: 1.3, lento: .7, x: .75, T: 7, T_mas: 4 };
  var F = { sel: "[data-fisica]", obst: null, reposo_s: 45, els: [], corre: false, amp: 1, lento: 1, reposo: false, quieto: false, ultimo: Date.now(), t0: 0, prev: 0, escaneo: 0, empujados: 0 };
  function material(el) { return el.getAttribute("data-material") === "solido" ? MATERIAL.solido : MATERIAL.vidrio; }
  /* Desde dónde cae: todo su alto arriba del borde de arriba de la pantalla (y un poco más cada uno), nunca desde su lugar. */
  function arriba(el, f, i) { var r = el.getBoundingClientRect(), fondo = r.bottom - (el._fiTxt ? f.py + f.y + (f.fy || 0) : 0); return -(Math.max(0, fondo) + CAE.margen + i * CAE.escalon); }
  function fis(el) {
    if (!el._fi) {
      var a = el.getAttribute("data-fisica"), p = a === "pieza" || a == null;
      var ph = Math.random() * 6.28;
      el._fi = { y: 0, v: 0, s: 1, vs: 0, q: 0, vq: 0, px: 0, py: 0, vx: 0, vy: 0, caida: false, espera: 0, apr: false, lev: false, pieza: p, ag: null, lleva: null, fijo: null,
        ph: ph, fase: ph, T: ORBITA.T + Math.random() * ORBITA.T_mas, R: (p ? .3 : 1) * (.12 + Math.random() * .2) * (Math.random() < .5 ? -1 : 1) };
      tocable(el, el._fi);
    }
    return el._fi;
  }
  function tocable(el, f) {
    var tm = null;
    el.addEventListener("pointerdown", function (e) {
      if (!f.pieza && e._fiPieza) return;   // apretaste una pieza: se hunde ella, no todo el bloque
      if (f.pieza) e._fiPieza = true;
      f.apr = true; clearTimeout(tm); tm = setTimeout(function () { if (f.apr) f.lev = true; }, 380);
    });
    var suelta = function () { f.apr = false; clearTimeout(tm); if (f.lev) { f.lev = false; f.caida = true; f.v = 0; } };
    el.addEventListener("pointerup", suelta); el.addEventListener("pointercancel", suelta); el.addEventListener("pointerleave", suelta);
  }
  function escanear() {
    var L = Array.prototype.slice.call(d.querySelectorAll(F.sel));
    L.forEach(fis);
    F.els.forEach(function (el) { if (L.indexOf(el) < 0) limpiar(el); });
    F.els = L;
  }
  function limpiar(el) { el.style.translate = el.style.rotate = el.style.scale = ""; el._fiTxt = ""; if (el._fiVelo) { el._fiVelo = false; el.style.opacity = ""; } }
  function visible(el) { return !!(el.isConnected && el.getClientRects().length && !el.closest("[hidden],[data-fisica-off]")); }   // data-fisica-off: una hoja cerrada, un panel escondido
  /* El paso de un cuerpo: resorte hacia su altura (o caída con gravedad y rebote), peso al apretar y el empujón (px, py). */
  function paso(f, dt, ox, oy, M) {
    var obj = f.lev ? (f.pieza ? -6 : -14) : 0, sObj = f.lev ? (f.pieza ? 1.04 : 1.025) : (f.apr ? (f.pieza ? .94 : .965) : 1), n = Math.ceil(dt * 240), h = dt / n;
    for (var k = 0; k < n; k++) {   // pasos chicos: estable a cualquier ritmo de pantalla
      if (f.espera > 0) { f.espera -= h; continue; }
      if (f.caida) {
        f.v += M.g * h; if (M.aire && f.v > M.aire) f.v = M.aire; f.y += f.v * h;   // el liviano: el aire lo frena
        if (f.y >= obj) {   // tocó el piso: se aplasta según el golpe y rebota poco (material poco elástico)
          f.y = obj; f.vq += Math.min(M.aplasta_max, f.v * M.aplasta) * CAE.golpe;
          if (f.v > M.v_min) f.v = -Math.min(M.rebote_max, f.v * M.rebote); else { f.v = 0; f.caida = false; }
        }
      }
      else { var a = 420 * (obj - f.y) - 22 * f.v; f.v += a * h; f.y += f.v * h; }
      var as = 700 * (sObj - f.s) - 26 * f.vs; f.vs += as * h; f.s += f.vs * h;
      var aq = -CAE.aplasta_k * f.q - CAE.aplasta_c * f.vq; f.vq += aq * h; f.q += f.vq * h;   // el aplastón vuelve con resorte
      var kk = f.ag ? 900 : 260, cc = f.ag ? 60 : 17;   // agarrado: lo sigue de cerca, sin rebote
      var ax = kk * (ox - f.px) - cc * f.vx, ay = kk * (oy - f.py) - cc * f.vy;   // el empujón: resorte con un rebote chico
      f.vx += ax * h; f.px += f.vx * h; f.vy += ay * h; f.py += f.vy * h;
    }
  }
  /* A dónde se apartan: lejos de la roca lo que haga falta para no tocarla (con aire), y entre ellos sin encimarse. */
  function apartar(B, o) {
    var i, j, q;
    B.forEach(function (b) {
      var f = b.f; b.ox = f.fijo ? f.fijo.x : 0; b.oy = f.fijo ? f.fijo.y : 0; b.ag = !!f.ag;
      if (f.ag) { b.ox = f.ag.x - b.cx; b.oy = f.ag.y - b.cy; return; }   // agarrado: va a donde lo llevan
      if (!o || !o.fuera || (o.ignora && o.ignora.indexOf(b.el) >= 0)) return;   // lo que la escena tiene en la mano no huye de ella
      var dx = b.cx - o.x, dy = b.cy - o.y, dist = Math.hypot(dx, dy) || .01, rr = o.r + b.r + 10;
      if (dist < rr) { var m = Math.min(140, rr - dist); b.ox += dx / dist * m; b.oy += dy / dist * m; }
    });
    for (q = 0; q < 3; q++) for (i = 0; i < B.length; i++) for (j = i + 1; j < B.length; j++) {
      var a = B[i], b = B[j]; if (!a.ox && !a.oy && !b.ox && !b.oy) continue; if (a.ag && b.ag) continue;
      var d0 = Math.hypot(a.cx - b.cx, a.cy - b.cy), min = Math.min(a.r + b.r + 4, d0);   // si ya estaban más juntos, no se separan más de lo que estaban
      var ex = (a.cx + a.ox) - (b.cx + b.ox), ey = (a.cy + a.oy) - (b.cy + b.oy), dd = Math.hypot(ex, ey) || .01;
      if (dd < min) { var e = min - dd, ka = a.ag ? 0 : b.ag ? 1 : .5, kb = 1 - ka; a.ox += ex / dd * e * ka; a.oy += ey / dd * e * ka; b.ox -= ex / dd * e * kb; b.oy -= ey / dd * e * kb; }   // el agarrado no se mueve: los demás le abren paso
    }
  }
  function bucle(now) {
    if (!F.corre) return;
    var dt = Math.min(.05, (now - F.prev) / 1000); F.prev = now;
    if (now - F.escaneo > 1000) { F.escaneo = now; escanear(); }
    if (!F.reposo && Date.now() - F.ultimo > F.reposo_s * 1000) F.reposo = true;
    /* cuánto levitan y a qué ritmo: los dos cambian suave (al entrar en reposo o con un toque nada salta) */
    var objA = F.quieto ? 0 : F.reposo ? ORBITA.reposo : 1, objL = F.reposo ? ORBITA.lento : 1;
    F.amp += (objA - F.amp) * Math.min(1, dt * 1.2); F.lento += (objL - F.lento) * Math.min(1, dt * 1.2);
    var o = null; try { o = F.obst ? F.obst() : null; } catch (x) {}
    /* primero leer (dónde está cada uno sin lo que le sumamos), después escribir: sin forzar el diseño a cada paso */
    var B = [];
    F.els.forEach(function (el) {
      if (!visible(el)) { if (el._fiTxt) limpiar(el); return; }
      var f = fis(el);
      /* lo que aparece en los primeros segundos de la entrada (un botón que la app nativa muestra después) también cae */
      if (!f.visto) { f.visto = true; if (F.entra && now - F.entra < CAE.tarde_ms && !f.caida) { f.y = arriba(el, f, 0); f.v = 0; f.caida = true; } }
      var r = el.getBoundingClientRect(), lx = f.px + (f.fx || 0), ly = f.py + f.y + (f.fy || 0);
      el._fiCasa = { x: r.left + r.width / 2 - lx, y: r.top + r.height / 2 - ly };
      B.push({ el: el, f: f, cx: r.left + r.width / 2 - lx, cy: r.top + r.height / 2 - ly, r: Math.max(r.width, r.height) / 2 });
    });
    B.forEach(function (b) {   // lo que va de viaje (llevar): el punto avanza con su curva y un arco
      var L = b.f.lleva; if (!L) return;
      var u = Math.min(1, (now - L.t0) / L.ms), e = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      b.f.ag = { x: L.x0 + (L.x1 - L.x0) * e, y: L.y0 + (L.y1 - L.y0) * e - L.arco * Math.sin(Math.PI * u) };
      if (u >= 1) { b.f.lleva = null; L.listo(); }
    });
    apartar(B, o);
    var emp = 0;
    B.forEach(function (b) {
      var f = b.f, M = material(b.el); paso(f, dt, b.ox, b.oy, M); if (Math.hypot(f.px, f.py) > 2) emp++;
      /* levitar: la fase avanza sola (nunca t × ritmo: al cambiar el ritmo con el reposo o un toque, todos saltaban) */
      var A = F.amp * M.levita * (f.pieza ? .55 : 1), th = f.fase = (f.fase + dt * 6.2832 / f.T * F.lento) % 6.2832;
      f.fx = A * ORBITA.x * Math.cos(th); f.fy = A * (Math.sin(th) + .35 * Math.sin(1.9 * th + f.ph)) / 1.35;   // un óvalo chico, cada uno a su ritmo
      var rk = Math.min(1, 80 / Math.max(40, b.r * 2));   // lo ancho (una tarjeta) se ladea menos que un botón
      var rot = rk * (A * f.R * Math.sin(.77 * th + f.ph) + Math.max(-8, Math.min(8, f.vx * .02)));   // al empujarlo se ladea un poco
      var q = Math.max(-M.aplasta_max, Math.min(M.aplasta_max, f.q)), sx = f.s * (1 + q * CAE.ancho), sy = f.s * (1 - q);
      var tx = (f.px + f.fx).toFixed(2) + "px " + (f.y + f.py + f.fy).toFixed(2) + "px|" + rot.toFixed(3) + "|" + sx.toFixed(4) + " " + sy.toFixed(4);
      var velo = f.espera > 0; if (velo !== !!b.el._fiVelo) { b.el._fiVelo = velo; b.el.style.opacity = velo ? "0" : ""; }   // aún no cae: no se ve
      if (b.el._fiTxt !== tx) { b.el._fiTxt = tx; var p = tx.split("|"); b.el.style.translate = p[0]; b.el.style.rotate = p[1] + "deg"; b.el.style.scale = p[2]; }
    });
    F.empujados = emp;
    w.requestAnimationFrame(bucle);
  }
  function despierta() { F.ultimo = Date.now(); F.reposo = false; }
  w.AlmaFisica = {
    iniciar: function (o) {
      o = o || {}; if (o.selector) F.sel = o.selector; if (o.obstaculo) F.obst = o.obstaculo; if (o.reposo_s > 0) F.reposo_s = +o.reposo_s;
      if (RM || F.corre) return !RM;
      d.addEventListener("pointerdown", despierta, true); d.addEventListener("keydown", despierta, true);
      F.corre = true; F.t0 = F.prev = performance.now(); escanear();
      if (o.gravedad) setTimeout(w.AlmaFisica.gravedad, +o.gravedad || 0);
      w.requestAnimationFrame(bucle); return true;
    },
    /* La entrada: caen desde arriba, uno tras otro, y rebotan. */
    gravedad: function () {
      if (!F.corre) return false; escanear(); F.entra = performance.now();
      F.els.filter(visible).forEach(function (el, i) { var f = fis(el); f.y = arriba(el, f, i); f.v = 0; f.q = f.vq = 0; f.caida = true; f.espera = i * CAE.espera; f.visto = true; });
      return true;
    },
    caja: function (el) {
      var r = el && el.getBoundingClientRect(); if (!r) return null;
      var f = el._fiTxt ? el._fi : null, w0 = el.offsetWidth || r.width, h0 = el.offsetHeight || r.height;
      var cx = r.left + r.width / 2 - (f ? f.px + (f.fx || 0) : 0), cy = r.top + r.height / 2 - (f ? f.py + f.y + (f.fy || 0) : 0);
      return { left: cx - w0 / 2, top: cy - h0 / 2, right: cx + w0 / 2, bottom: cy + h0 / 2, width: r.width ? w0 : 0, height: r.height ? h0 : 0, x: cx, y: cy };
    },
    reposo: function (s) { F.reposo = !!s; F.ultimo = s ? 0 : Date.now(); return F.reposo; },
    quieto: function (s) { F.quieto = !!s; return F.quieto; },
    levitar: function (el, ms) { if (!el || !F.corre) return; var f = fis(el); f.lev = true; setTimeout(function () { f.lev = false; f.caida = true; f.v = 0; }, ms || 1600); },
    cuerpos: function () {
      if (!F.corre) escanear();
      return F.els.filter(visible).map(function (el) {
        var f = fis(el), r = el.getBoundingClientRect();
        return { el: el, id: el.id || el.getAttribute("data-a") || el.getAttribute("data-fisica-id") || el.className.toString().split(" ")[0], rect: r,
          casa: el._fiCasa || { x: r.left + r.width / 2, y: r.top + r.height / 2 }, agarrado: !!f.ag };
      });
    },
    agarrar: function (el) {
      if (!el || !F.corre) return false; var f = fis(el), r = el.getBoundingClientRect();
      f.ag = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; f.lev = false; f.caida = false; f.lleva = null; return true;
    },
    llevar: function (el, x, y, op) {
      op = op || {}; if (!el || !F.corre) return Promise.resolve(false);
      var f = fis(el); if (!f.ag) w.AlmaFisica.agarrar(el);
      if (f.lleva) f.lleva.listo();
      return new Promise(function (ok) {
        f.lleva = { x0: f.ag.x, y0: f.ag.y, x1: +x, y1: +y, t0: performance.now(), ms: Math.max(60, op.ms || 900), arco: op.arco == null ? 30 : +op.arco, listo: function () { ok(true); } };
      });
    },
    mover: function (el, x, y) {
      if (!el || !F.corre || !(isFinite(x) && isFinite(y))) return false; var f = fis(el);
      if (!f.ag) w.AlmaFisica.agarrar(el);
      if (f.lleva) { f.lleva.listo(); f.lleva = null; }
      f.ag = { x: +x, y: +y }; return true;
    },
    sacudir: function (px) {
      if (!F.corre) return false; px = +px || 6;
      F.els.filter(visible).forEach(function (el) { var f = fis(el); if (f.ag) return; f.y = Math.min(f.y, -px * (f.pieza ? .6 : 1)); f.v = 0; f.caida = true; });
      return true;
    },
    soltar: function (el, op) {
      op = op || {}; if (!el || !el._fi) return false; var f = el._fi, c = el._fiCasa;
      if (f.lleva) { f.lleva.listo(); f.lleva = null; }
      if (op.volver === false && f.ag && c) f.fijo = { x: f.ag.x - c.x, y: f.ag.y - c.y };   // su nueva casa
      else if (op.volver !== false) f.fijo = null;
      f.ag = null;
      if (op.volver !== false) { f.lev = true; setTimeout(function () { f.lev = false; f.caida = true; f.v = 0; }, op.ms || 900); }   // vuelve levitando y al llegar cae
      return true;
    },
    estado: function () { return { corre: F.corre, cuerpos: F.els.length, empujados: F.empujados, reposo: F.reposo, rm: RM, cae: CAE, material: MATERIAL, orbita: ORBITA }; }
  };
})(window, document);
