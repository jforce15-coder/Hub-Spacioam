/* Spacio AM — Movimiento con sentido (ds/movimiento.md): las piezas que necesitan medir. Va con ds/movimiento.css.
   Regla 7 · Motion Insignia (Juan, 10-dic-2026; Decisión 029 (docs/decisiones/029-motion-insignia.md)): SAMov.insignia (la gota entre selecciones), SAMov.pantalla
   (la entrada de pantalla) y SAMov.crece (la pantalla que sale de un botón). Todo menú, pestañas, cambio de selección y paso entre pantallas usa estas; nadie hace la suya. */
(function (w, d) {
  var quieto = function () { try { return w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  function repite(el, cls, ms) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, ms || 500); }
  function token(n, def) { try { var v = parseFloat(getComputedStyle(d.documentElement).getPropertyValue(n)); return isFinite(v) && v > 0 ? v : def; } catch (e) { return def; } }
  function tr(x, y, extra) { return "translate(" + x + "px," + y + "px)" + (extra ? " " + extra : ""); }
  /* ¿está en la página y ocupa lugar? Lo que no se ve no se mueve ni se mide. */
  function seVe(el) { try { return !!(el && el.isConnected && el.getClientRects().length); } catch (e) { return false; } }
  /* cuánto agranda la pantalla a el (un padre con scale, como --ini-k en el iPad): lo medido se pasa a sus propios px */
  function escalaDe(el, caja) { var a = el.offsetWidth, k = a ? caja.width / a : 1; return k > 0 && isFinite(k) ? k : 1; }
  var EASE = "cubic-bezier(.22,.61,.36,1)", PAR = /[\uD800-\uDFFF]/;
  /* ── El reloj de los efectos: uno solo para los que necesitan cuadro a cuadro (SAMov.puntos y SAMov.cadena). Corre mientras algo
     se mueve y se apaga solo; con la página escondida no corre. f(segundos) → true si quiere otro cuadro. ── */
  var vivos = [], raf = 0, ult = 0;
  function tic(t) {
    raf = 0; var dt = ult ? Math.min(.034, (t - ult) / 1000) : 1 / 60; ult = t;
    var L = vivos; vivos = []; var sigue = L.filter(function (f) { try { return f(dt); } catch (e) { return false; } });
    vivos = sigue.concat(vivos.filter(function (f) { return sigue.indexOf(f) < 0; })); if (vivos.length) anda(); else ult = 0;
  }
  function anda() { if (!raf && !d.hidden && w.requestAnimationFrame) raf = w.requestAnimationFrame(tic); }
  function late(f) { if (vivos.indexOf(f) < 0) vivos.push(f); anda(); }
  if (d.addEventListener) d.addEventListener("visibilitychange", function () { if (!d.hidden && vivos.length) { ult = 0; anda(); } });
  /* la luz de Alma: los colores de su halo (ds/tokens/roca.json); nunca otro juego */
  var HALO = [[143, 165, 200], [184, 182, 200], [233, 130, 106], [227, 164, 127], [169, 140, 147]];
  function luzEn(u) { u = ((u % 1) + 1) % 1 * HALO.length; var i = Math.floor(u), f = u - i, a = HALO[i], b = HALO[(i + 1) % HALO.length]; return a.map(function (x, j) { return Math.round(x + (b[j] - x) * f); }).join(","); }

  w.SAMov = {
    /* 4 · error: sacude (si se puede) y deja el borde rojo hasta que la persona vuelva a escribir */
    sacudir: function (el) {
      if (!el) return; el.classList.add("sa-mal"); if (!quieto()) repite(el, "sa-sacude");
      var f = function () { el.classList.remove("sa-mal"); el.removeEventListener("input", f); }; el.addEventListener("input", f);
    },
    /* 2 · el toque se siente */
    pop: function (el) { if (el && !quieto()) repite(el, "sa-pop"); },
    /* 6 · nada salta: el alto baja a 0 y lo de abajo sube; listo() se llama al terminar (ahí se quita del todo) */
    quitar: function (el, listo) {
      if (!el || quieto() || !el.offsetHeight) { if (listo) listo(); return; }
      el.style.height = el.offsetHeight + "px"; el.classList.add("sa-se-va"); void el.offsetWidth;
      el.style.height = "0px"; el.style.opacity = "0"; el.style.marginTop = el.style.marginBottom = "0px"; el.style.paddingTop = el.style.paddingBottom = "0px";
      var hecho = false, fin = function () { if (hecho) return; hecho = true; if (listo) listo(); else el.remove(); };
      el.addEventListener("transitionend", function (e) { if (e.propertyName === "height") fin(); }); setTimeout(fin, 320);
    },
    /* 5 · la píldora viaja: barra con position: relative y un hijo .sa-pildora; activo = el botón elegido. Viaja con el Motion Insignia. */
    pildora: function (barra, activo) { return w.SAMov.insignia(barra, activo); },
    /* 7 · Motion Insignia: la píldora se estira como gota hacia la nueva selección, se adelgaza, llega con un rebote corto y se
       asienta. opts: eje "x" | "y" (si no, el que más cambia) · destino {x,y,w,h} (si el botón todavía está creciendo) ·
       quieto: true (ponerla sin animar). La primera vez se pone directo. */
    insignia: function (barra, activo, opts) {
      if (!barra || !activo) return null; opts = opts || {};
      var p = barra.querySelector(".sa-pildora");
      if (!p) { p = d.createElement("i"); p.className = "sa-pildora"; p.setAttribute("aria-hidden", "true"); barra.insertBefore(p, barra.firstChild); }
      var D = opts.destino || {}, x1 = D.x != null ? D.x : activo.offsetLeft, y1 = D.y != null ? D.y : activo.offsetTop,
        w1 = D.w || activo.offsetWidth, h1 = D.h || activo.offsetHeight;
      var x0 = p._x, y0 = p._y, w0 = p._w, h0 = p._h;
      if (p._anim) { try { p._anim.cancel(); } catch (e) {} p._anim = null; }
      var poner = function () { p.style.width = w1 + "px"; p.style.height = h1 + "px"; p.style.transform = tr(x1, y1); };
      p._x = x1; p._y = y1; p._w = w1; p._h = h1;
      var igual = x0 === x1 && y0 === y1 && w0 === w1 && h0 === h1;
      if (w0 == null || opts.quieto || igual || quieto() || !p.animate) {
        /* sin Web Animations (navegador viejo): la transición de .sa-pildora hace el viaje */
        p.style.transition = (w0 == null || opts.quieto || quieto() || p.animate) ? "none" : ""; poner(); return p;
      }
      var eje = opts.eje || (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? "y" : "x"), dur = token("--insignia-d", 520),
        e = token("--insignia-estira", .8), reb = token("--insignia-rebote", 1.06), k;
      if (eje === "y") {
        var abajo = y1 >= y0, s = abajo ? 1 : -1;
        k = [
          { transform: tr(x1, y0), width: w1 + "px", height: h0 + "px" },
          { offset: .42, easing: "cubic-bezier(.5,0,.6,1)", transform: tr(x1, abajo ? y0 : y1, "scaleX(" + e + ")"), width: w1 + "px", height: (abajo ? y1 + h1 - y0 : y0 + h0 - y1) + "px" },
          { offset: .78, easing: "cubic-bezier(.3,1.4,.5,1)", transform: tr(x1, y1 + s * 2, "scaleX(" + (1 + (1 - e) * .5) + ")"), width: w1 + "px", height: h1 * reb + "px" },
          { transform: tr(x1, y1, "scale(1)"), width: w1 + "px", height: h1 + "px" }];
        p.style.transformOrigin = "50% 0";
      } else {
        var der = x1 >= x0, sx = der ? 1 : -1;
        k = [
          { transform: tr(x0, y1), width: w0 + "px", height: h1 + "px" },
          { offset: .42, easing: "cubic-bezier(.5,0,.6,1)", transform: tr(der ? x0 : x1, y1, "scaleY(" + e + ")"), width: (der ? x1 + w1 - x0 : x0 + w0 - x1) + "px", height: h1 + "px" },
          { offset: .78, easing: "cubic-bezier(.3,1.4,.5,1)", transform: tr(x1 + sx * 2, y1, "scaleY(" + (1 + (1 - e) * .5) + ")"), width: w1 * reb + "px", height: h1 + "px" },
          { transform: tr(x1, y1, "scale(1)"), width: w1 + "px", height: h1 + "px" }];
        p.style.transformOrigin = "0 50%";
      }
      k[0].easing = "cubic-bezier(.5,0,.6,1)";
      p.style.transition = "none"; poner();   // el final queda puesto: la animación solo dibuja el viaje
      var a = p._anim = p.animate(k, { duration: dur });
      a.onfinish = a.oncancel = function () { if (p._anim === a) p._anim = null; };
      return p;
    },
    /* 7 · Motion Insignia entre pantallas: la nueva entra de lado con la misma gelatina suave; dir 1 adelante, -1 atrás */
    pantalla: function (sale, entra, dir) {
      if (quieto()) return; var v = dir < 0 ? -1 : 1;
      if (entra) { entra.style.setProperty("--insignia-dir", v); repite(entra, "sa-insignia-entra", 600); }
      if (sale && sale !== entra) { sale.style.setProperty("--insignia-dir", v); repite(sale, "sa-insignia-sale", 250); }
    },
    /* 7 · Motion Insignia desde un botón (Juan, 10-dic-2026, #1514; Decisión 029 (docs/decisiones/029-motion-insignia.md)): una pantalla
       sale del botón que la abre y llena la pantalla. Es la misma gota: se estira hacia donde más tiene que crecer, se adelgaza,
       llega y lo de adentro asienta con un rebote corto (≤ 6 %, ≤ 520 ms); al cerrar se encoge de vuelta al botón.
       capa: dónde va la gota (opts.despues: detrás de qué hijo) · opts: abre (true) · color (opaco) · nombre (texto bajo el
       icono) · contenido [elementos que asientan] · llega() (al llenar, antes de asentar) · listo() (al terminar).
       Liviano: solo clip-path y opacity, sin backdrop-filter ni will-change. Devuelve { fin } para terminar ya. */
    crece: function (boton, capa, opts) {
      opts = opts || {};
      var abre = opts.abre !== false, hecho = false, div = null, anims = [], timers = [];
      var fin = function () {
        if (hecho) return; hecho = true;
        timers.forEach(clearTimeout); anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
        if (abre && opts.llega && !fin.llego) opts.llega();
        if (opts.listo) opts.listo();
        if (div && div.parentNode) div.parentNode.removeChild(div);
      };
      var B = boton && boton.getBoundingClientRect();
      if (!B || !B.width || !capa || quieto() || !d.body.animate) { fin(); return { fin: fin }; }
      var C = capa.getBoundingClientRect(), W = w.innerWidth, H = (w.visualViewport && w.visualViewport.height) || w.innerHeight;
      var t = B.top, r = W - B.right, b = H - B.bottom, l = B.left, R0 = B.width / 2, dur = token("--insignia-d", 520);
      var ejeY = t + b >= l + r;   // el lado que más tiene que crecer manda (teléfono: hacia arriba)
      var clip = function (fy, fx, rad) {
        return "inset(" + [t * (1 - fy), r * (1 - fx), b * (1 - fy), l * (1 - fx)].map(function (v) { return Math.max(0, v).toFixed(1) + "px"; }).join(" ") + " round " + rad + "px)";
      };
      var k = [
        { offset: 0, clipPath: clip(0, 0, R0), easing: "cubic-bezier(.5,0,.6,1)" },
        { offset: .42, clipPath: ejeY ? clip(.8, .4, R0) : clip(.4, .8, R0), easing: "cubic-bezier(.3,1.4,.5,1)" },
        { offset: .78, clipPath: clip(1, 1, 34), easing: "ease-out" },
        { offset: 1, clipPath: clip(1, 1, 0) }];
      if (!abre) k = k.slice().reverse().map(function (f) { return { offset: 1 - f.offset, clipPath: f.clipPath, easing: "cubic-bezier(.5,0,.6,1)" }; });
      div = d.createElement("div"); div.className = "sa-crece"; div.setAttribute("aria-hidden", "true");
      div.style.cssText = "position:absolute;left:" + (-C.left) + "px;top:" + (-C.top) + "px;width:" + W + "px;height:" + H + "px;z-index:" + (opts.z || 3) +
        ";pointer-events:none;overflow:hidden;background:" + (opts.color || "#EFE9E4") + ";clip-path:" + k[abre ? 0 : 3].clipPath;
      /* el icono y el nombre del botón, en su lugar: se van al abrir y vuelven al final del cierre */
      var ic = d.createElement("span"), sv = boton.querySelector("svg"), cb = getComputedStyle(boton), grande = B.width > 100;
      ic.style.cssText = "position:absolute;left:" + (B.left + B.width / 2) + "px;top:" + (B.top + B.height / 2) + "px;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:" +
        (grande ? 6 : 3) + "px;white-space:nowrap;color:" + cb.color + ";font:600 " + (grande ? 15 : 11) + "px Montserrat,system-ui,sans-serif";
      if (sv) { var c = sv.cloneNode(true), sb = sv.getBoundingClientRect(); c.setAttribute("width", sb.width); c.setAttribute("height", sb.height); c.style.color = getComputedStyle(sv).color; ic.appendChild(c); }
      if (opts.nombre) ic.appendChild(d.createTextNode(opts.nombre));
      div.appendChild(ic);
      capa.insertBefore(div, opts.despues ? opts.despues.nextSibling : null);
      if (abre) {
        anims.push(ic.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }));
        anims.push(div.animate(k, { duration: dur, fill: "forwards" }));
        timers.push(setTimeout(function () {
          fin.llego = true; if (opts.llega) opts.llega();
          (opts.contenido || []).forEach(function (el) {
            if (!el) return; var e = el.getBoundingClientRect();
            el.style.setProperty("--origen", Math.round(B.left + B.width / 2 - e.left) + "px " + Math.round(B.top + B.height / 2 - e.top) + "px");
            repite(el, "sa-crece-asienta", 600);
          });
          var a = div.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" }); anims.push(a); a.onfinish = fin;
        }, dur * .78));
      } else {
        anims.push(ic.animate([{ opacity: 0 }, { opacity: 0, offset: (dur - 120) / (dur + 120) }, { opacity: 1 }], { duration: dur + 120, fill: "both" }));
        anims.push(div.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: "forwards" }));
        var a = div.animate(k, { duration: dur, delay: 120, fill: "both" }); anims.push(a); a.onfinish = fin;
      }
      return { fin: fin };
    },
    /* 3 · la hoja nace de su botón (Juan, 31-dic-2026: «casi que todas estas me gustan, deberíamos implementarlo»): el menú
       del «+» no aparece encima, el botón mismo se estira hasta ser el menú, y su ícono gira y se apaga. Con
       opts.vuelve hace el viaje al revés: la hoja se recoge hasta ser el botón otra vez (no se aplasta: el texto nunca se
       deforma) y opts.listo() la quita. La hoja ya está puesta, en su lugar y tapando al botón: aquí solo se recorta (clip-path) desde donde está
       el botón, así que se puede tocar desde el primer momento. Sin rebote propio: la curva es --ease y cuánto tarda,
       --nace-d. Con «reducir movimiento», sin verse o sin tapar al botón, no hace nada: la hoja ya está
       (o listo() en el acto, una sola vez). → { fin } */
    nace: function (hoja, boton, opts) {
      opts = opts || {}; var vuelve = !!opts.vuelve, anims = [], ic = null, hecho = false, fin = function () {
        if (hecho) return; hecho = true; if (opts.listo) opts.listo();
        anims.forEach(function (a) { a.onfinish = null; try { a.cancel(); } catch (e) {} });
        if (ic && ic.parentNode) ic.parentNode.removeChild(ic);
      };
      if (!hoja || !boton || quieto() || !hoja.animate) { fin(); return { fin: fin }; }
      var H = hoja.getBoundingClientRect(), B = boton.getBoundingClientRect(), t = B.top - H.top, r = H.right - B.right, b = H.bottom - B.bottom, l = B.left - H.left;
      if (!B.width || !H.width || Math.min(t, r, b, l) < -2) { fin(); return { fin: fin }; }
      var en = getComputedStyle(hoja), curva = "cubic-bezier(.22,.61,.36,1)", dur = token("--nace-d", 320) * (vuelve ? .75 : 1), gira = vuelve ? "reverse" : "normal", px = function (v) { return Math.max(0, v).toFixed(1) + "px"; };
      var sv = boton.querySelector("svg"), S = sv && sv.getBoundingClientRect();
      if (S && S.width) {
        ic = d.createElement("span"); ic.setAttribute("aria-hidden", "true");
        ic.style.cssText = "position:fixed;left:" + S.left + "px;top:" + S.top + "px;width:" + S.width + "px;height:" + S.height + "px;pointer-events:none;color:" + getComputedStyle(sv).color + ";z-index:" + ((parseInt(en.zIndex, 10) || 1) + 1);
        var c = sv.cloneNode(true); c.setAttribute("width", S.width); c.setAttribute("height", S.height); ic.appendChild(c); d.body.appendChild(ic);
        anims.push(ic.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "rotate(90deg) scale(.7)" }], { duration: dur * .5, delay: vuelve ? dur * .5 : 0, direction: gira, easing: curva, fill: "both" }));
      }
      /* en cadena: los renglones llegan uno tras otro, el más cercano al botón primero, con un retroceso de 1 px */
      var hs = [].slice.call(hoja.children), n = hs.length, esc = Math.min(token("--micro-escalon", 28), 110 / Math.max(1, n));
      hs.forEach(function (h, i) {
        anims.push(h.animate(vuelve ? [{ opacity: 1 }, { opacity: 0, offset: .6 }, { opacity: 0 }]
          : [{ opacity: 0, transform: "translateY(9px)" }, { opacity: 0, transform: "translateY(9px)", offset: .2 }, { opacity: 1, transform: "translateY(-1px)", offset: .78 }, { opacity: 1, transform: "none" }],
        { duration: dur * .8, delay: vuelve ? 0 : (n - 1 - i) * esc, easing: vuelve ? "linear" : curva, fill: vuelve ? "forwards" : "backwards" }));
      });
      var a = hoja.animate([{ clipPath: "inset(" + [t, r, b, l].map(px).join(" ") + " round " + px(B.width / 2) + ")" }, { clipPath: "inset(0px 0px 0px 0px round " + (en.borderTopLeftRadius || "16px") + ")" }][vuelve ? "reverse" : "slice"](), { duration: dur, easing: curva, fill: vuelve ? "forwards" : "none" });
      anims.push(a);
      a.onfinish = function () { fin(); if (!vuelve && en.boxShadow !== "none") hoja.animate([{ boxShadow: "0 0 0 rgba(62,63,63,0)" }, { boxShadow: en.boxShadow }], { duration: token("--micro-d", 260), easing: curva }); };
      return { fin: fin };
    },
    /* ── Efectos de Alma (Juan, 1-ene-2027, banco «Ocho movimientos nuevos para Alma»: **A · Sutil**; Decisión 270
       (docs/decisiones/270-efectos-sutiles.md); ds/movimiento.md, reglas 15 a 19). «Every movement should have a chain effect and a
       recoil. Very subtle but present»: lo que se mueve arrastra a lo de al lado y retrocede una vez, apenas. ── */

    /* 15 · la luz que recorre: mientras Alma prepara su respuesta, una luz con los colores de su halo da vueltas por la orilla
       del cuadro de escribir, a paso parejo. on: true la prende (dos veces no la repite); false la apaga suave y la quita. Una cadena de manchas que
       se siguen (--luz-cola de la orilla), movidas con Web Animations; si el cuadro cambia de tamaño, el camino se vuelve a
       medir. caja: con position y border-radius en píldora. Con «reducir movimiento», la orilla se tiñe y no se mueve. */
    luz: function (caja, on) {
      if (!caja) return; var L = caja._saLuz;
      if (!on) {
        if (!L) return; caja._saLuz = null; if (L.ro) L.ro.disconnect(); L.el.classList.remove("on");
        setTimeout(function () { L.an.forEach(function (a) { try { a.cancel(); } catch (e) {} }); if (L.el.parentNode) L.el.parentNode.removeChild(L.el); }, quieto() ? 0 : 420);
        return;
      }
      if (L) return;
      var el = d.createElement("sa-luz"), N = 9, g = [], i; el.setAttribute("aria-hidden", "true"); L = caja._saLuz = { el: el, an: [], ro: null };
      caja.appendChild(el);
      if (quieto() || !el.animate) { el.classList.add("quieta", "on"); return; }
      for (i = 0; i < N; i++) { var m = d.createElement("sa-i"), q = (i + .5) / N, f = Math.sin(Math.PI * Math.pow(q, .62)).toFixed(3), c = luzEn(.42 + q * .5); m.style.background = "radial-gradient(closest-side,rgba(" + c + "," + f + "),rgba(" + c + "," + (f * .5).toFixed(3) + ") 52%,rgba(" + c + ",0))"; el.appendChild(m); g.push(m); }
      var W0 = 0, H0 = 0, camino = function () {
        var W = el.offsetWidth, H = el.offsetHeight; if (!W || !H || (W === W0 && H === H0)) return; W0 = W; H0 = H;
        var r = Math.min(H / 2, 26, W / 2), LX = W - 2 * r, LY = H - 2 * r, A = Math.PI * r / 2, T = 2 * (LX + LY) + 4 * A, K = 56, ks = [], D = token("--luz-d", 3400), cola = token("--luz-cola", .34);
        var punto = function (s) {   // la orilla del cuadro redondeado, desde arriba a la izquierda y en el sentido del reloj
          var t = [[LX, r, 0, 1, 0], [A, W - r, r, -90], [LY, W, r, 0, 1], [A, W - r, H - r, 0], [LX, W - r, H, -1, 0], [A, r, H - r, 90], [LY, 0, H - r, 0, -1], [A, r, r, 180]];
          for (var k = 0; k < 8; k++) { var z = t[k]; if (s <= z[0] || k === 7) { if (k % 2) { var a = (z[3] + 90 * (z[0] ? s / z[0] : 0)) * Math.PI / 180; return [z[1] + Math.cos(a) * r, z[2] + Math.sin(a) * r]; } return [z[1] + z[3] * s, z[2] + z[4] * s]; } s -= z[0]; }
        };
        for (var k = 0; k <= K; k++) { var p = punto(T * k / K % T); ks.push({ transform: tr(p[0].toFixed(1), p[1].toFixed(1)) }); }
        var t0 = L.an[0] && L.an[0].currentTime; L.an.forEach(function (a) { a.cancel(); });
        L.an = g.map(function (x, j) { var a = x.animate(ks, { duration: D, iterations: Infinity, easing: "linear" }); a.currentTime = (t0 || D * 4.4) - D * cola * j / N; return a; });
      };
      camino(); if (w.ResizeObserver) { L.ro = new w.ResizeObserver(camino); L.ro.observe(el); }
      w.requestAnimationFrame(function () { el.classList.add("on"); });
    },
    /* 16 · los puntos vivos: en vez de los tres puntos, una nube de puntos del color de la letra que se acomoda según lo que
       Alma hace: "escribe" (tres renglones que se escriben),
       "escucha" (aros que laten) y "trabaja" (dos ruedas que giran al revés). Planos y grises: nunca se confunden con Los 4.
       el: un elemento vacío; que: el estado. Llamarla otra vez con otro estado los lleva de una forma a la otra. Se apaga sola al
       quitar el elemento. Con «reducir movimiento», la forma queda dibujada y quieta. → false si no se pudo (queda lo de antes). */
    puntos: function (el, que) {
      if (!el || !d.createElement("canvas").getContext) return false; que = /^(escucha|trabaja)$/.test(que) ? que : "escribe";
      var S = el._saPuntos; if (S) { S.que = que; if (S.quieta) S.pinta(.9); return true; }
      var M = 36, l = token("--puntos-lado", 34), cv = d.createElement("canvas"), g = cv.getContext("2d"), k = Math.min(2, w.devicePixelRatio || 1), p = [], i;
      if (!g) return false;
      cv.width = cv.height = Math.round(l * k); cv.style.width = cv.style.height = l + "px"; cv.setAttribute("aria-hidden", "true"); g.setTransform(k, 0, 0, k, 0, 0);
      el.textContent = ""; el.appendChild(cv);
      for (i = 0; i < M; i++) p.push({ x: 0, y: 0, a: 0, s: 1 });
      var suave = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
      var meta = function (i, t) {   // → [x, y, cuánto se ve, tamaño]
        var a, v;
        if (S.que === "trabaja") { var de = i % 2, m = Math.floor(i / 2) / (M / 2) * 6.283; a = m + t * (de ? -.9 : 1.2); var ra = (de ? .4 : .78) + (de ? .12 : .16) * Math.sin(m * (de ? 2 : 3) + t * 3.1); return [Math.cos(a) * ra, Math.sin(a) * ra, .38 + .55 * (.5 + .5 * Math.sin(m - t * 2.4)), .95]; }
        if (S.que === "escucha") { var n = Math.floor(i / M * 4), q = M / 4; a = (i - n * q) / q * 6.283 + n * .4; v = .5 + .5 * Math.sin(t * 5.2 - n * 1.25) * (.6 + .4 * Math.sin(t * 1.7)); var ro = .16 + n * .235 + .07 * v; return [Math.cos(a) * ro, Math.sin(a) * ro, .3 + .65 * v, .75 + .4 * v]; }
        var fi = i % 3, c = Math.floor(i / 3) / (M / 3), av = ((t * .75) % 1.5) * 1.2; return [-.92 + c * 1.84 * (fi === 2 ? .62 : 1), -.5 + fi * .5 + .09 * Math.sin(t * 5 - c * 7), .22 + .75 * suave((av - (c + fi * .25)) / .12 + .5), .85];
      };
      var pinta = function () { var c = l / 2, R = l * .46; g.clearRect(0, 0, l, l); p.forEach(function (o) { g.fillStyle = "rgba(62,63,63," + Math.max(0, Math.min(1, o.a)).toFixed(3) + ")"; g.beginPath(); g.arc(c + o.x * R, c + o.y * R, Math.max(.3, o.s * l / 34), 0, 7); g.fill(); }); };
      S = el._saPuntos = { que: que, t: 0, quieta: quieto(), pinta: function (t) { p.forEach(function (o, i) { var m = meta(i, t); o.x = m[0]; o.y = m[1]; o.a = m[2]; o.s = m[3]; }); pinta(); } };
      if (S.quieta) { S.pinta(.9); return true; }
      var antes = false; late(function (dt) {
        if (!el.isConnected) { if (antes || S.t > 2) return false; } else antes = true;   // recién armado puede entrar a la página un momento después
        S.t += dt; if (!antes || !el.getClientRects().length) return true;
        var e = 1 - Math.exp(-dt * 9); p.forEach(function (o, i) { var m = meta(i, S.t); o.x += (m[0] - o.x) * e; o.y += (m[1] - o.y) * e; o.a += (m[2] - o.a) * e; o.s += (m[3] - o.s) * e; }); pinta(); return true;
      });
      return true;
    },
    /* 17 · llega después: al deslizar una fila de tarjetas, la que toca el dedo va con él y las de al lado la siguen en
       cadena, cada una un momento después, y se asientan con un retroceso. zona: donde viven las filas (se escucha una vez; las
       filas se pueden repintar) · cual: el selector de la fila. Entre una y otra nunca más de --cadena-px: no se enciman. Solo la
       propiedad translate (no pisa el transform de nadie) y nada al asentarse. Una fila con freno (scroll-snap) no lo lleva: el
       navegador frenaría contra la tarjeta corrida. Con «reducir movimiento», nada. */
    cadena: function (zona, cual) {
      if (!zona || zona._saCadena) return; zona._saCadena = true; var dedo = null;
      zona.addEventListener("pointerdown", function (e) { dedo = e.clientX; }, { capture: true, passive: true });
      zona.addEventListener("scroll", function (e) {
        var f = e.target; if (!f || !f.matches || !f.matches(cual) || quieto()) return;
        var S = f._saCad, x = f.scrollLeft;
        if (!S) {
          if ((getComputedStyle(f).scrollSnapType || "none") !== "none") return;
          S = f._saCad = { x: f._saCadX != null ? f._saCadX : x, L: [].map.call(f.children, function (c) { return { el: c, x: 0, v: 0, l: c.offsetLeft, w: c.offsetWidth }; }) };
          var F = f.getBoundingClientRect(), px = (dedo == null ? F.width / 2 : dedo - F.left) + x - (S.L[0] ? S.L[0].l - f.clientLeft - (parseFloat(getComputedStyle(f).paddingLeft) || 0) : 0);
          S.g = 0; S.L.forEach(function (c, i) { if (c.l - S.L[0].l + (parseFloat(getComputedStyle(f).paddingLeft) || 0) <= px) S.g = i; });
          late(function (dt) { return paso(f, S, dt); });
        }
        var dx = x - S.x; S.x = x; if (Math.abs(dx) < 200) S.L.forEach(function (c, i) { if (i !== S.g) c.x += dx; });
      }, { capture: true, passive: true });
      zona.addEventListener("scroll", function (e) { var f = e.target; if (f && f.matches && f.matches(cual) && !f._saCad) f._saCadX = f.scrollLeft; }, { capture: true, passive: true });
      function paso(f, S, dt) {
        var K = 816, C = 42, tope = token("--cadena-px", 4), n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, mov = false, g = S.g, L = S.L;
        var uno = function (i, j) { var c = L[i], t = L[j].x; c.v += (K * (t - c.x) - C * c.v) * h; c.x += c.v * h; var z = c.x - t; if (Math.abs(z) > tope) { c.x = t + (z > 0 ? tope : -tope); c.v *= .7; } };
        while (n--) { for (var i = g + 1; i < L.length; i++) uno(i, i - 1); for (i = g - 1; i >= 0; i--) uno(i, i + 1); }
        L.forEach(function (c) { if (Math.abs(c.x) > .05 || Math.abs(c.v) > .6) mov = true; });
        if (!mov || !f.isConnected) { L.forEach(function (c) { c.el.style.translate = ""; }); f._saCad = null; f._saCadX = S.x; return false; }
        L.forEach(function (c) { c.el.style.translate = c.x.toFixed(2) + "px 0"; }); return true;
      }
    },
    /* 18 · la foto que se abre: al elegir una tarjeta con foto, se ensancha y las de al lado le hacen lugar; la que estaba
       abierta se cierra al mismo tiempo. Las dos ya están puestas con su ancho final (el CSS de la página): aquí solo se dibuja el
       viaje, con el resorte calmado del acordeón. cierra puede faltar. Con «reducir movimiento», ya están. */
    lugar: function (abre, cierra) {
      if (!abre || quieto() || !abre.animate || !seVe(abre)) return;
      var A = w.SAMov.acordeon(1), D = Math.max(1, A.asienta), N = 20, a = abre.offsetWidth, c = cierra && cierra !== abre && seVe(cierra) ? cierra.offsetWidth : 0, chica = c || Math.round(a * .8);
      var viaje = function (el, de, va) { if (!va || Math.abs(de - va) < 1) return; var ks = []; for (var i = 0; i <= N; i++) { var v = A.en("despliega", i / N * D).p[0], x = (de + (va - de) * v).toFixed(2) + "px"; ks.push({ width: x, flexBasis: x }); } try { el.animate(ks, { duration: D, easing: "linear" }); } catch (e) {} };
      viaje(abre, chica, a); viaje(cierra, a, c);
      var f = abre.querySelector("img"); if (f) f.animate([{ transform: "scale(1.08)" }, { transform: "none" }], { duration: D, easing: EASE });
    },
    /* 19 · la onda del Sí: cuando el Hub ya recibió tu «Sí», una onda con la luz de Alma sale del botón y cruza la tarjeta; cada
       renglón se corre al pasar y retrocede a su lugar. tarjeta: con position y border-radius; boton: de dónde sale. Nunca frena nada: es solo el
       dibujo. Con «reducir movimiento», nada. */
    onda: function (tarjeta, boton) {
      if (!tarjeta || !boton || quieto() || !tarjeta.animate || !seVe(tarjeta) || !seVe(boton)) return;
      var T = tarjeta.getBoundingClientRect(), B = boton.getBoundingClientRect(), k = escalaDe(tarjeta, T), x = (B.left + B.width / 2 - T.left) / k, y = (B.top + B.height / 2 - T.top) / k, W = T.width / k, H = T.height / k;
      var R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 90, D = token("--onda-d", 950), mueve = token("--onda-px", 5), cresta = token("--onda-cresta", .34);
      var capa = d.createElement("sa-onda"), o = d.createElement("sa-i"), u = function (px) { return Math.max(0, 100 - px / R * 100).toFixed(1) + "%"; }; capa.setAttribute("aria-hidden", "true");
      o.style.cssText = "left:" + (x - R).toFixed(1) + "px;top:" + (y - R).toFixed(1) + "px;width:" + (2 * R).toFixed(1) + "px;height:" + (2 * R).toFixed(1) + "px;background:radial-gradient(closest-side,rgba(184,182,200,0) " + u(92) + ",rgba(184,182,200,.16) " + u(62) + ",rgba(240,196,170,.42) " + u(35) + ",rgba(233,130,106,.9) " + u(17) + ",rgba(255,232,214,.7) " + u(9) + ",rgba(255,244,228,0) 100%)";
      capa.appendChild(o); tarjeta.appendChild(capa);
      var quita = function () { if (capa.parentNode) capa.parentNode.removeChild(capa); };
      var a = o.animate([{ transform: "scale(.06)", opacity: 0 }, { opacity: cresta, offset: .12 }, { opacity: cresta, offset: .7 }, { transform: "scale(1)", opacity: 0 }], { duration: D, easing: "linear", fill: "both" }); a.onfinish = a.oncancel = quita;
      /* los renglones: los que se ven y solo llevan texto (ninguno dentro de otro), 40 como mucho */
      [].slice.call(tarjeta.querySelectorAll("h2,p,b,small,span,li,dt,dd,button")).filter(function (e) { return !capa.contains(e) && e.firstChild && !e.parentNode.closest("h2,p,b,small,span,li,dt,dd,button") && e.getClientRects().length; }).slice(0, 40).forEach(function (e) {
        var r = e.getBoundingClientRect(), dx = (r.left + r.width / 2 - T.left) / k - x, dy = (r.top + r.height / 2 - T.top) / k - y, q = Math.hypot(dx, dy); if (q < 24) return;
        var en = function (m) { return (dx / q * m).toFixed(2) + "px " + (dy / q * m).toFixed(2) + "px"; };
        e.animate([{ translate: "0px 0px" }, { translate: en(mueve), offset: .34, easing: "ease-in-out" }, { translate: en(-mueve * .24), offset: .7, easing: "ease-out" }, { translate: "0px 0px" }], { duration: 420, delay: Math.max(0, q / R * D - 90), easing: EASE });
      });
    },
    /* 7 · Motion Insignia en acordeón (el Giro, Juan 11-dic-2026: «la roca guarda el menú, se lo lleva y lo despliega»;
       Decisión 034 (docs/decisiones/034-giro-del-menu.md)): un menú se guarda en su botón uno tras otro, el más cercano
       primero, y se despliega al revés, la punta primero, como cuando se jala. Cada uno con el resorte calmado (--resorte-d y
       --resorte-rebote: llega, se pasa un poco y se asienta), separados por --acordeon-escalon; del pase solo se ve
       --acordeon-pasa (lo demás se vuelve gelatina: el menú nunca se estira contra la orilla). Pura, sin tocar la página:
       acordeon(n) → { en(modo "guarda" | "despliega", ms) → { p: [cuánto salió cada uno, 0…1, del más cercano al más
       lejano], fin: ms desde que arrancó el último }, asienta: ms (desde ahí ya no se nota) }. Quien dibuja decide dónde va. */
    acordeon: function (n) {
      var D = token("--resorte-d", 420) / 1000, reb = token("--resorte-rebote", 1.04), esc = token("--acordeon-escalon", 32), pasa = token("--acordeon-pasa", .3);
      var l = Math.log(Math.max(1.001, reb) - 1), Z = -l / Math.sqrt(Math.PI * Math.PI + l * l), OM = 4 / (Z * D), Q = Math.sqrt(1 - Z * Z), WD = OM * Q;
      var S = function (t) { if (t <= 0) return 0; var e = Math.exp(-Z * OM * t); return 1 - e * (Math.cos(WD * t) + Z / Q * Math.sin(WD * t)); };
      var blando = function (x) { return x <= 1 ? x : 1 + (x - 1) * pasa; };
      n = Math.max(0, n | 0);
      return { asienta: -Math.log(.002 * Q) / (Z * OM) * 1000, escalon: esc,
        en: function (modo, ms) {
          var gu = modo === "guarda", p = [], fin = Infinity;
          for (var k = 0; k < n; k++) { var tk = ms - (gu ? k : n - 1 - k) * esc, P = blando(S(tk / 1000)); p.push(gu ? 1 - P : P); fin = Math.min(fin, tk); }
          return { p: p, fin: fin };
        } };
    },
    /* 7 · Motion Insignia en el Giro de los contenidos (Juan, 11-dic-2026, «Giro sin cortes»: «lo que se ve en pantalla se
       quita y se corta… los contenidos se tienen que mover con físicas»; Decisión 037 (docs/decisiones/037-giro-sin-cortes.md)).
       FLIP con el mismo resorte calmado del acordeón (SAMov.acordeon(1): llega, se pasa un poco y se asienta): cada bloque
       sale de donde estaba de verdad en el vidrio y viaja a su lugar nuevo, uno tras otro (--acordeon-escalon) con algo de
       azar, nunca todos a la vez. Nada desaparece ni aparece: solo translate, rotate y scale (las propiedades sueltas, que no
       pisan el transform de la física ni de nadie), con Web Animations (corren solas, sin bucle propio).
       foto(els) → [{ el, x, y, w, h }] (centro y tamaño de ahora) · flip(foto, { mapa(p) → { x, y } (dónde quedó su centro
       viejo en la pantalla de ahora), gira (grados con que estaba girado), orden(a, b) }) → cuántos se mueven. Con «reducir
       movimiento» no mueve nada (cada uno ya está en su lugar). */
    foto: function (els) {
      var out = []; (els || []).forEach(function (el) {
        if (!el || !el.getBoundingClientRect) return; var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        out.push({ el: el, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height });
      });
      return out;
    },
    flip: function (foto, opts) {
      opts = opts || {}; if (!foto || !foto.length || quieto() || !d.body.animate) return 0;
      foto.forEach(function (p) { if (p.el && p.el._saFlip) { try { p.el._saFlip.cancel(); } catch (e) {} p.el._saFlip = null; } });   // otro giro encima: se mide sin el viaje que iba
      var A = w.SAMov.acordeon(1), D = Math.max(1, A.asienta), N = 24, esc = token("--acordeon-escalon", 32), gira = +opts.gira || 0, n = 0;
      var L = foto.map(function (p) {
        var r = p.el.isConnected ? p.el.getBoundingClientRect() : null; if (!r || !r.width || !r.height) return null;
        var q = opts.mapa ? opts.mapa(p) : { x: p.x, y: p.y }, s = Math.sqrt((p.w * p.h) / (r.width * r.height));
        return { p: p, dx: q.x - (r.left + r.width / 2), dy: q.y - (r.top + r.height / 2), s: Math.max(.6, Math.min(1.6, s || 1)) };
      }).filter(function (x) { return x && (Math.abs(x.dx) > .5 || Math.abs(x.dy) > .5 || gira || Math.abs(x.s - 1) > .01); });
      if (opts.orden) L.sort(function (a, b) { return opts.orden(a.p, b.p); });
      L.forEach(function (x, k) {
        var el = x.p.el, ks = [];
        for (var i = 0; i <= N; i++) {
          var u = i / N, v = 1 - A.en("despliega", u * D).p[0];   // lo que le falta (1 → 0, con el pase del resorte)
          ks.push({ offset: u, translate: (x.dx * v).toFixed(2) + "px " + (x.dy * v).toFixed(2) + "px", rotate: (gira * v).toFixed(3) + "deg", scale: (1 + (x.s - 1) * v).toFixed(4) });
        }
        try { var a = el._saFlip = el.animate(ks, { duration: D, delay: Math.round(k * esc + Math.random() * esc * .5), fill: "backwards", easing: "linear" }); a.onfinish = a.oncancel = function () { if (el._saFlip === a) el._saFlip = null; }; n++; } catch (e) {}
      });
      return n;
    },
    /* 7 · Motion Insignia entre formas: «la píldora se vuelve…» (Juan, 12-dic-2026: «que la pantalla de inicio se transforme
       en modo Alice… como un morphism»; banco «Inicio se vuelve Modo Alice», A). Cada pieza es una gota (píldora o círculo:
       border-radius 999px, así un círculo que se estira ya es píldora) que va de su caja de antes a la nueva con el mismo
       resorte calmado del acordeón (llega, se pasa un poco y se asienta), una tras otra (--acordeon-escalon) con algo de azar
       y su peso (lo pesado sale después); su color viaja con ella y lo de adentro se cambia a mitad: lo viejo se apaga en el
       primer 40 % y lo nuevo se enciende en el último 40 %. Solo translate, el ancho y el alto de la gota, su color y opacity,
       con Web Animations (corren solas, sin bucle propio). El final queda puesto: la animación solo dibuja el viaje.
       piezas: [{ el (position:absolute; left:0; top:0), de: {x,y,w,h}, a: {x,y,w,h} (en la caja de su padre), deColor,
       aColor, sale (lo de adentro que se apaga), entra (lo que se enciende), aparece (sin caja de antes: nace en su lugar),
       se_va (se apaga pronto; «tarde»: viaja entera y se funde al llegar con lo que la espera), peso: "pesado" | "ligero" }] · opts: { lento (multiplica la duración: el ritmo de la
       roca), quieto (ponerlas sin animar) } → Promise que se cumple cuando todas llegan. Con «reducir movimiento», sin animar. */
    morph: function (piezas, opts) {
      opts = opts || {}; piezas = (piezas || []).filter(function (p) { return p && p.el; });
      var A = w.SAMov.acordeon(1), lento = Math.max(.25, +opts.lento || 1), D = Math.max(1, A.asienta) * lento, N = 24,
        esc = Math.min(token("--acordeon-escalon", 32) * lento, D * .3 / Math.max(1, piezas.length - 1)), anims = [], sinMover = opts.quieto || quieto() || !d.body.animate;   // muchas piezas: el escalón se achica (nunca todas a la vez, nunca una cola larga)
      var px = function (v) { return Math.max(0, v).toFixed(1) + "px"; };
      var caja = function (el, c) { el.style.transform = tr(c.x, c.y); el.style.width = px(c.w); el.style.height = px(c.h); };
      piezas.forEach(function (p, k) {
        var el = p.el, de = p.de || p.a, a = p.a || p.de;
        caja(el, a); if (p.aColor) el.style.backgroundColor = p.aColor;
        if (p.sale) p.sale.style.opacity = 0; if (p.entra) p.entra.style.opacity = 1;
        el.style.opacity = p.se_va ? 0 : 1;
        if (sinMover) return;
        var retraso = Math.round((k * esc + Math.random() * esc * .5) * (p.peso === "pesado" ? 1.6 : p.peso === "ligero" ? .7 : 1)), ks = [];
        for (var i = 0; i <= N; i++) {
          var u = i / N, v = A.en("despliega", u * D / lento).p[0], f = { offset: u };   // v: lo que ya avanzó (0 → 1, con el pase del resorte)
          f.transform = tr(de.x + (a.x - de.x) * v, de.y + (a.y - de.y) * v);
          f.width = px(de.w + (a.w - de.w) * v); f.height = px(de.h + (a.h - de.h) * v);
          ks.push(f);
        }
        if (p.deColor && p.aColor) { ks[0].backgroundColor = p.deColor; ks[N].backgroundColor = p.aColor; }   // el color viaja parejo (sin el pase)
        var t = { duration: D, delay: retraso, fill: "backwards", easing: "linear" }, ve = function (x) { try { anims.push(x); } catch (e) {} };
        try { ve(el.animate(ks, t)); } catch (e) {}
        if (p.aparece || p.se_va) try { ve(el.animate(p.aparece ? [{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1 }] : p.se_va === "tarde" ? [{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: 0, offset: .45 }, { opacity: 0 }], t)); } catch (e) {}
        if (p.sale) try { ve(p.sale.animate([{ opacity: 1 }, { opacity: 0, offset: .4 }, { opacity: 0 }], t)); } catch (e) {}
        if (p.entra) try { ve(p.entra.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], t)); } catch (e) {}
      });
      return Promise.all(anims.map(function (x) { return x.finished ? x.finished.catch(function () {}) : null; }));
    },
    /* 3 · sale de donde tocaste: pone --origen en el panel según dónde está el botón que lo abrió */
    desde: function (panel, boton) {
      if (!panel || !boton) return; var a = boton.getBoundingClientRect(), b = panel.getBoundingClientRect();
      panel.style.setProperty("--origen", Math.round(a.left + a.width / 2 - b.left) + "px " + Math.round(a.top + a.height / 2 - b.top) + "px");
      if (!quieto()) repite(panel, "sa-desde");
    },

    /* ── Microanimaciones (Juan, 28-dic-2026: «Tenemos que implementar estos en diferentes partes del app de Alma. Donde
       corresponda»; ds/movimiento.md, reglas 9 a 14). Lo chico que contesta un toque o un cambio. Todas: solo transform y
       opacity, con Web Animations o una clase (corren solas, sin bucle propio), los números de ds/tokens/motion.css y, con
       «reducir movimiento», el cambio se hace igual pero sin viaje. El texto del elemento es siempre el nuevo desde el
       primer momento: quien lo lee (una revisión, un lector de pantalla, otro código) nunca ve uno a medias. ── */

    /* 10 · qué letras se quedan (pura, sin tocar la página): la subsecuencia común más larga entre el texto de antes y el
       nuevo. → { quedan: [[i en antes, j en nuevo]…], salen: [i…], entran: [j…] } */
    letras: function (a, b) {
      a = String(a == null ? "" : a); b = String(b == null ? "" : b);
      var n = a.length, m = b.length, i, j, L = [];
      for (i = 0; i <= n; i++) { L.push([]); for (j = 0; j <= m; j++) L[i].push(0); }
      for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = a.charAt(i) === b.charAt(j) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
      var quedan = [], salen = [], entran = []; i = 0; j = 0;
      while (i < n && j < m) {
        if (a.charAt(i) === b.charAt(j)) { quedan.push([i, j]); i++; j++; }
        else if (L[i + 1][j] >= L[i][j + 1]) salen.push(i++);
        else entran.push(j++);
      }
      while (i < n) salen.push(i++);
      while (j < m) entran.push(j++);
      return { quedan: quedan, salen: salen, entran: entran };
    },
    /* 10 · el texto que se transforma: al cambiar una palabra por otra, las letras que coinciden se deslizan a su lugar
       nuevo, las que sobran se apagan donde estaban y las nuevas aparecen. el: un elemento que solo lleva texto, en un
       renglón (un botón, una etiqueta, un estado). Si no se puede (dos renglones, muy largo, no se ve), pone el texto y ya.
       Al terminar queda el texto solo, como si nada. */
    texto: function (el, nuevo) {
      if (!el) return; nuevo = String(nuevo == null ? "" : nuevo);
      if (el._saTxFin) el._saTxFin();
      var antes = el.textContent, nodo = el.firstChild;
      if (antes === nuevo) return;
      var MAX = 60, directo = function () { el.textContent = nuevo; };
      if (quieto() || !el.animate || !d.createRange || !antes || !nuevo || el.childNodes.length !== 1 || nodo.nodeType !== 3 ||
        antes.length > MAX || nuevo.length > MAX || PAR.test(antes + nuevo) || !seVe(el)) { directo(); return; }
      var unRenglon = function (cajas) { var t = null; return cajas.every(function (c) { if (!c.width) return true; if (t === null) t = c.top; return Math.abs(c.top - t) < c.height * .5; }); };
      var rg = d.createRange(), de = [], i;
      for (i = 0; i < antes.length; i++) { rg.setStart(nodo, i); rg.setEnd(nodo, i + 1); de.push(rg.getBoundingClientRect()); }
      if (!unRenglon(de)) { directo(); return; }
      /* las letras van juntas en una sola caja (<sa-tx>): si el es flex o grid, sigue teniendo un solo hijo, como con su
         texto. Las etiquetas son propias (<sa-tx>, <sa-l>, <sa-f>) y no span ni i: así ninguna regla de la página que diga
         «.boton span { … }» les cae encima. */
      var sp = [], cj = d.createElement("sa-tx");
      for (i = 0; i < nuevo.length; i++) { var s = d.createElement("sa-l"); s.textContent = nuevo.charAt(i); cj.appendChild(s); sp.push(s); }
      el.textContent = ""; el.appendChild(cj);
      var a = sp.map(function (x) { return x.getBoundingClientRect(); });
      if (!unRenglon(a)) { directo(); return; }
      var E = cj.getBoundingClientRect(), k = escalaDe(cj, E), P = w.SAMov.letras(antes, nuevo), D = token("--micro-d", 260), esc = token("--micro-escalon", 28), anims = [];
      var ve = function (x, ks, op) { try { anims.push(x.animate(ks, op)); } catch (e) {} };
      P.quedan.forEach(function (q) {
        var dx = (de[q[0]].left - a[q[1]].left) / k, dy = (de[q[0]].top - a[q[1]].top) / k;
        if (Math.abs(dx) > .5 || Math.abs(dy) > .5) ve(sp[q[1]], [{ transform: tr(dx.toFixed(2), dy.toFixed(2)) }, { transform: "none" }], { duration: D, easing: EASE });
      });
      P.entran.forEach(function (j, n) {
        ve(sp[j], [{ opacity: 0, transform: "translateY(.35em) scale(.8)" }, { opacity: 1, transform: "none" }], { duration: D * .7, delay: D * .3 + Math.min(n * esc, D * .5), fill: "backwards", easing: EASE });
      });
      P.salen.forEach(function (i0) {
        var f = d.createElement("sa-f"), c = de[i0]; f.setAttribute("aria-hidden", "true"); f.setAttribute("data-l", antes.charAt(i0));
        f.style.left = ((c.left - E.left) / k).toFixed(2) + "px"; f.style.top = ((c.top - E.top) / k).toFixed(2) + "px";
        cj.appendChild(f); ve(f, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-.35em) scale(.8)" }], { duration: D * .6, fill: "forwards", easing: EASE });
      });
      var hecho = false, t = 0, fin = function () {
        if (hecho) return; hecho = true; clearTimeout(t); el._saTxFin = null;
        anims.forEach(function (x) { try { x.cancel(); } catch (e) {} });
        if (cj.parentNode === el) el.textContent = nuevo;   /* si alguien puso otro texto mientras tanto, ese se queda */
      };
      el._saTxFin = fin; t = setTimeout(fin, D * 1.5 + 60);
    },
    /* 11 · el cambio de ícono: uno se funde en el otro. viejo: el ícono que se ve (un svg, un i, un span); html: el
       nuevo. El nuevo toma su lugar en el acto (mismo padre, mismo sitio: las reglas de CSS le siguen llegando) y el de antes
       se queda encima, sin ocupar lugar, mientras se achica y se apaga. → el ícono nuevo. */
    icono: function (viejo, html) {
      if (!viejo || !viejo.parentNode) return null;
      var padre = viejo.parentNode, caja = d.createElement(padre.nodeName === "svg" ? "g" : "span"); caja.innerHTML = html;
      var nuevo = caja.firstElementChild; if (!nuevo) return null;
      if (viejo._saIcFin) viejo._saIcFin();
      var c = viejo.getBoundingClientRect();
      if (quieto() || !nuevo.animate || !seVe(viejo) || !c.width) { padre.replaceChild(nuevo, viejo); return nuevo; }
      /* dónde queda el de antes dentro de quien lo contiene (su padre, si ya está posicionado; si no, el de su padre) */
      var cont = getComputedStyle(padre).position !== "static" ? padre : (padre.offsetParent || d.body), C = cont.getBoundingClientRect(), k = escalaDe(cont, C);
      padre.insertBefore(nuevo, viejo);
      viejo.classList.add("sa-ic-f"); viejo.setAttribute("aria-hidden", "true");
      viejo.style.left = ((c.left - C.left) / k - cont.clientLeft).toFixed(2) + "px"; viejo.style.top = ((c.top - C.top) / k - cont.clientTop).toFixed(2) + "px";
      viejo.style.width = (c.width / k).toFixed(2) + "px"; viejo.style.height = (c.height / k).toFixed(2) + "px";
      var D = token("--micro-d", 260), anims = [], hecho = false, fin = function () {
        if (hecho) return; hecho = true; nuevo._saIcFin = null;
        anims.forEach(function (x) { try { x.cancel(); } catch (e) {} });
        if (viejo.parentNode) viejo.parentNode.removeChild(viejo);
      };
      try {
        anims.push(viejo.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.5) rotate(-18deg)" }], { duration: D * .7, fill: "forwards", easing: EASE }));
        anims.push(nuevo.animate([{ opacity: 0, transform: "scale(.5) rotate(18deg)" }, { opacity: 1, transform: "none" }], { duration: D, fill: "backwards", easing: EASE }));
        anims[1].onfinish = fin; anims[1].oncancel = fin;
      } catch (e) { fin(); }
      nuevo._saIcFin = fin;
      return nuevo;
    },
    /* 12 · el odómetro: al cambiar un número, solo ruedan los dígitos que cambiaron, uno tras otro desde las unidades; el
       que sale y el que entra se estiran y se aclaran al pasar. Sube si el número crece y baja si baja. el: un elemento que
       solo lleva el número (o una hora: «5:30 p. m.»); texto: lo nuevo. La primera vez, vacío o sin verse, lo pone y ya. */
    odometro: function (el, texto) {
      if (!el) return; texto = String(texto == null ? "" : texto);
      if (el._saOdoFin) el._saOdoFin();
      var antes = el.textContent;
      if (antes === texto) return;
      if (quieto() || !antes || !texto || el.children.length || texto.length > 24 || PAR.test(antes + texto) || !seVe(el)) { el.textContent = texto; return; }
      var num = function (t) { return +(t.replace(/\D/g, "") || 0); }, dir = num(texto) < num(antes) ? -1 : 1;
      /* todo va en una sola caja (<sa-odo>, con sus columnas <sa-c> y su dígito <sa-n>: etiquetas propias, como en SAMov.texto):
         si el es flex o grid, sigue teniendo un solo hijo, como con su texto */
      var n = texto.length, corre = antes.length - n, frag = d.createElement("sa-odo"), fijo = "", cols = [], i;
      for (i = 0; i < n; i++) {
        var c = texto.charAt(i), v = i + corre >= 0 ? antes.charAt(i + corre) : "";
        if (c === v) { fijo += c; continue; }
        if (fijo) { frag.appendChild(d.createTextNode(fijo)); fijo = ""; }
        var col = d.createElement("sa-c"), cara = d.createElement("sa-n"); col.setAttribute("data-antes", v);
        col.style.setProperty("--dir", dir); cara.textContent = c; col.appendChild(cara); frag.appendChild(col); cols.push(col);
      }
      if (fijo) frag.appendChild(d.createTextNode(fijo));
      cols.forEach(function (col, j) { col.style.setProperty("--i", cols.length - 1 - j); });   /* las unidades primero */
      el.textContent = ""; el.appendChild(frag);
      var hecho = false, t = 0, fin = function () {
        if (hecho) return; hecho = true; clearTimeout(t); el._saOdoFin = null;
        if (frag.parentNode === el) el.textContent = texto;
      };
      el._saOdoFin = fin; t = setTimeout(fin, token("--odometro-d", 420) + cols.length * token("--micro-escalon", 28) + 60);
    },
    /* 13 · se lo traga su botón: al cerrar una tarjeta, vuelve al botón que la abrió. Viaja en arco (no en línea recta:
       --traga-arco), se angosta primero por donde entra y al final se apaga dentro del botón. listo() se llama al
       terminar: ahí se esconde de verdad (la animación no deja nada puesto). opts.desde: la caja donde se veía la tarjeta
       (getBoundingClientRect), si la página cambió de forma en el mismo toque y la tarjeta ya no está ahí: el viaje sale
       de donde se veía, sin brinco. → { fin } para terminarla ya (p. ej. si se vuelve a abrir). Con «reducir movimiento»
       o sin verse, listo() en el acto. */
    traga: function (panel, boton, listo, opts) {
      var hecho = false, a = null, fin = function () {
        if (hecho) return; hecho = true;
        if (listo) listo();
        if (a) { a.onfinish = a.oncancel = null; try { a.cancel(); } catch (e) {} }
      };
      if (!panel || !boton || quieto() || !panel.animate || !seVe(panel) || !seVe(boton)) { fin(); return { fin: fin }; }
      var P = panel.getBoundingClientRect(), B = boton.getBoundingClientRect(), V = (opts && opts.desde) || P, k = escalaDe(panel, P);
      if (!P.width || !P.height || !B.width || !V.width) { fin(); return { fin: fin }; }
      var x0 = (V.left + V.width / 2 - P.left - P.width / 2) / k, y0 = (V.top + V.height / 2 - P.top - P.height / 2) / k,
        x1 = (B.left + B.width / 2 - P.left - P.width / 2) / k, y1 = (B.top + B.height / 2 - P.top - P.height / 2) / k,
        sx = Math.max(.04, Math.min(1, B.width / P.width)), sy = Math.max(.04, Math.min(1, B.height / P.height)),
        arco = Math.max(0, Math.min(1, token("--traga-arco", .6))), N = 12, ks = [];
      /* el botón queda arriba o abajo de la tarjeta: primero se pone bajo él y al final sube (o baja) hacia él; si queda a
         un lado, al revés. El punto de control del arco es esa esquina, tanto como diga --traga-arco. */
      var vertical = V.top >= B.bottom - 1 || V.bottom <= B.top + 1;
      var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, cx = mx + ((vertical ? x1 : x0) - mx) * arco, cy = my + ((vertical ? y0 : y1) - my) * arco;
      /* el transform escala desde el transform-origin de la tarjeta: se descuenta para que su centro siga el arco */
      var og = String(getComputedStyle(panel).transformOrigin || "").split(" "), ox = parseFloat(og[0]), oy = parseFloat(og[1]);
      var qx = (isFinite(ox) ? P.width / k / 2 - ox : 0), qy = (isFinite(oy) ? P.height / k / 2 - oy : 0);
      for (var i = 0; i <= N; i++) {
        var u = i / N, e = Math.pow(u, 1.7), r = 1 - e, pronto = 1 - Math.pow(1 - Math.min(1, u * 1.4), 2);
        var fx = 1 - (1 - sx) * (vertical ? pronto : e), fy = 1 - (1 - sy) * (vertical ? e : pronto);
        var x = r * r * x0 + 2 * r * e * cx + e * e * x1 + qx * (1 - fx), y = r * r * y0 + 2 * r * e * cy + e * e * y1 + qy * (1 - fy);
        ks.push({ offset: u, opacity: u < .6 ? 1 : Math.max(0, 1 - (u - .6) / .4), transform: tr(x.toFixed(2), y.toFixed(2), "scale(" + fx.toFixed(4) + "," + fy.toFixed(4) + ")") });
      }
      try { a = panel.animate(ks, { duration: token("--traga-d", 300), easing: "linear", fill: "forwards" }); a.onfinish = a.oncancel = fin; } catch (e) { fin(); }
      return { fin: fin };
    },
    /* 14 · del anillo a la casilla: mientras algo se guarda, un anillo da vueltas; cuando el Hub dice que sí, el anillo se
       cierra, se vuelve casilla y dibuja su palomita. el: un <span> vacío (se vuelve .sa-casilla la primera vez);
       estado: "espera" | "carga" | "hecho"; opts.ya: pintarla ya hecha, sin el dibujo (lo que ya estaba hecho al abrir).
       «Hecho» solo cuando de verdad se guardó: si falla, vuelve a "espera" y el error lo dice su texto. → el */
    casilla: function (el, estado, opts) {
      if (!el) return null;
      if (!el.classList.contains("sa-casilla")) {
        el.classList.add("sa-casilla"); el.setAttribute("aria-hidden", "true"); el.textContent = "";
        ["sa-cas-aro", "sa-cas-tramo", "sa-cas-llena", "sa-cas-p sa-cas-p1", "sa-cas-p sa-cas-p2"].forEach(function (c) { var i = d.createElement("sa-i"); i.className = c; el.appendChild(i); });
      }
      el.classList.toggle("sa-cas-ya", !!(opts && opts.ya));
      el.setAttribute("data-estado", estado === "carga" || estado === "hecho" ? estado : "espera");
      return el;
    }
  };
})(window, document);
