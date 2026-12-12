/* Spacio AM — Movimiento con sentido (ds/movimiento.md): las piezas que necesitan medir. Va con ds/movimiento.css.
   Regla 7 · Motion Insignia (Juan, 10-dic-2026; Decisión 029 (docs/decisiones/029-motion-insignia.md)): SAMov.insignia (la gota entre selecciones), SAMov.pantalla
   (la entrada de pantalla) y SAMov.crece (la pantalla que sale de un botón). Todo menú, pestañas, cambio de selección y paso entre pantallas usa estas; nadie hace la suya. */
(function (w, d) {
  var quieto = function () { try { return w.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  function repite(el, cls, ms) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, ms || 500); }
  function token(n, def) { try { var v = parseFloat(getComputedStyle(d.documentElement).getPropertyValue(n)); return isFinite(v) && v > 0 ? v : def; } catch (e) { return def; } }
  function tr(x, y, extra) { return "translate(" + x + "px," + y + "px)" + (extra ? " " + extra : ""); }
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
    }
  };
})(window, document);
