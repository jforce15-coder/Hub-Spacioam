/* Spacio AM — Movimiento con sentido (ds/movimiento.md): las piezas que necesitan medir. Va con ds/movimiento.css.
   Regla 7 · Motion Insignia (Juan, 10-dic-2026; Decisión 028 (docs/decisiones/028-motion-insignia.md)): SAMov.insignia (la gota entre selecciones) y SAMov.pantalla
   (la entrada de pantalla). Todo menú, pestañas, cambio de selección y paso entre pantallas usa estas dos; nadie hace la suya. */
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
    /* 3 · sale de donde tocaste: pone --origen en el panel según dónde está el botón que lo abrió */
    desde: function (panel, boton) {
      if (!panel || !boton) return; var a = boton.getBoundingClientRect(), b = panel.getBoundingClientRect();
      panel.style.setProperty("--origen", Math.round(a.left + a.width / 2 - b.left) + "px " + Math.round(a.top + a.height / 2 - b.top) + "px");
      if (!quieto()) repite(panel, "sa-desde");
    }
  };
})(window, document);
