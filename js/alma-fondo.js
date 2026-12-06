/* El fondo de Alma: un solo lugar (inicio, claudio y google lo cargan). Solo el fondo: el halo no lo sigue (Juan, 4-dic-2026:
   el fondo, el halo y el globo de la roca abren juntos como un paquete; luego el fondo va con la hora o el clima y el halo
   cambia solo con la conversación).
   Juan, 4-dic-2026: «la pantalla de Alma al inicio siempre debe ser el fondo y el halo que teníamos seleccionado, y poco a
   poco, mientras Alma esté abierta, hace la transición hacia el fondo que se adecúe al momento». Y sus dos fotos de atardecer
   son para el atardecer (unos 40 minutos), no para todo el día.
   · Al abrir: siempre el fondo base (atardecer-difuso.jpg) y el halo de siempre (ROCA.halo.estados.alma). Sin parpadeos.
   · Con la página abierta: a los pocos segundos pasa despacio (fundido) al fondo del momento, y vuelve igual cuando el
     momento termina. Se revisa cada minuto.
   · Momento de hoy: la puesta de sol en Valencia, de 20 minutos antes a 20 minutos después, con una de las dos fotos de
     Juan (una cada día).
   · El fondo por clima y por hora del día (registro pjmx7weiwh728, Juan elige A · B · C) entra aquí como otro momento. */
(function (w, d) {
  "use strict";
  var LAT = 39.47, LON = -0.376;          // Valencia (donde está Juan; el tablero también usa Valencia)
  var MARGEN_MIN = 20;                    // minutos antes y después de la puesta: unos 40 en total
  var ESPERA_MS = 4000, FUNDIDO_MS = 9000;
  var BASE = "atardecer-difuso.jpg";
  var src = (d.currentScript && d.currentScript.src) || "";
  var RAIZ = src ? src.replace(/js\/alma-fondo\.js.*$/, "assets/alma/") : "../assets/alma/";

  /* La hora de la puesta de sol (fórmula de la NOAA, con un minuto de error): Date del día de «f». sale = true: el
     amanecer (el estilo Automático del Tablero, js/alma-tablero.js: de la puesta al amanecer, vidrio oscuro). */
  function puesta(f) { return sol(f, false); }
  function amanecer(f) { return sol(f, true); }
  function sol(f, sale) {
    var y = f.getUTCFullYear(), m = f.getUTCMonth(), di = f.getUTCDate();
    var n = Math.round((Date.UTC(y, m, di) - Date.UTC(y, 0, 1)) / 864e5) + 1, r = Math.PI / 180;
    var g = 2 * Math.PI / 365 * (n - 1 + 0.5);
    var eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    var de = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    var c = Math.cos(90.833 * r) / (Math.cos(LAT * r) * Math.cos(de)) - Math.tan(LAT * r) * Math.tan(de);
    var ha = Math.acos(Math.max(-1, Math.min(1, c))) / r;
    return new Date(Date.UTC(y, m, di) + (720 - 4 * (LON + (sale ? ha : -ha)) - eq) * 6e4);
  }

  /* El fondo que toca a la hora «t» (ms; por defecto ahora): { clave: "base" | "a" | "b", foto }. */
  function momento(t) {
    var ahora = new Date(t == null ? Date.now() : t), p = puesta(ahora), min = (ahora - p) / 6e4;
    if (Math.abs(min) <= MARGEN_MIN) { var k = Math.floor(ahora / 864e5) % 2 ? "b" : "a"; return { clave: k, foto: "atardecer-" + k + ".jpg" }; }
    return { clave: "base", foto: BASE };
  }

  var actual = "base", capa = null, prueba = null;
  function capaHacer() {
    if (capa || !d.body) return capa;
    capa = d.createElement("div"); capa.className = "alma-fondo"; capa.setAttribute("aria-hidden", "true");
    capa.style.cssText = "position:fixed;inset:0;z-index:-1;pointer-events:none;background:#B9ABAE center / cover no-repeat;opacity:0;transition:opacity " + FUNDIDO_MS + "ms ease";
    d.body.insertBefore(capa, d.body.firstChild);
    return capa;
  }
  /* Pasa al fondo «m» con un fundido. */
  function poner(m) {
    if (!m || m.clave === actual || !capaHacer()) return;
    actual = m.clave;
    if (m.clave !== "base") capa.style.backgroundImage = 'url("' + RAIZ + m.foto + '")';
    void capa.offsetWidth;
    capa.style.opacity = m.clave === "base" ? "0" : "1";
  }
  function revisar() { poner(prueba ? momento(prueba) : momento()); }

  function arrancar() { setTimeout(function () { revisar(); setInterval(revisar, 60000); }, ESPERA_MS); }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", arrancar); else arrancar();

  /* probar(t): ver el fondo de la hora «t» (banco de prueba); probar(null) vuelve a la hora real. */
  w.AlmaFondo = { momento: momento, puesta: puesta, amanecer: amanecer, base: RAIZ + BASE, actual: function () { return actual; },
    probar: function (t) { prueba = t == null ? null : +t; revisar(); } };
})(window, document);
