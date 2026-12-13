/* Gestos en la pantalla, las reglas (Juan, 12-dic-2026: «vamos a poner a seguir una mano o un dedo, el dedo índice
   señalando, y con eso controlemos la pantalla»). Lógica pura, sin cámara ni página: la usan la computadora (la mano la ve
   MediaPipe en el navegador, js/sa-gestos.js) y el iPhone en modo gimbal (la mano la ve Vision en la app y la pasa tal
   cual a la página: alma-app GestosReglas.swift, paraPagina). Una sola fuente para los dos: un gesto se decide aquí.
   La prueba corre en Node: node .github/gestos-pantalla.js.

   Cómo se navega (Juan, 12-dic-2026; Decisión 051 (docs/decisiones/051-gestos-niveles.md)):
     · Señalar con el índice (solo el índice estirado) = el cursor; lo que está debajo se resalta.
     · Apertura de manos (de señalar a la mano abierta) = zoom hacia lo que se señalaba: entra un nivel. El zoom es
       continuo: mientras la mano se abre, la pantalla se acerca; si vuelve a señalar antes de abrirse del todo, se
       cancela.
     · Cerrar la mano (puño) = sube un nivel. También continuo desde la mano abierta.
   La mano se mide en palmas (muñeca → base del dedo medio): lejos o cerca da lo mismo. Coordenadas 0…1 con el origen
   arriba a la izquierda, como la pantalla; `espejo` voltea x (la cámara de la computadora no viene en espejo). */
(function (raiz, fabrica) {
  "use strict";
  var R = fabrica();
  if (typeof module === "object" && module.exports) module.exports = R;
  else raiz.SAGestosReglas = R;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* Los mismos 15 puntos que alma-app (Gestos.Punto), en este orden: así la app los manda como una lista de números. */
  var PUNTOS = ["muneca", "pulgarPunta", "pulgarIP", "indicePunta", "indicePIP", "indiceBase", "medioPunta", "medioPIP", "medioBase",
    "anularPunta", "anularPIP", "anularBase", "meniquePunta", "meniquePIP", "meniqueBase"];
  /* Su número en los 21 puntos de MediaPipe Hands. */
  var MEDIAPIPE = { muneca: 0, pulgarPunta: 4, pulgarIP: 3, indicePunta: 8, indicePIP: 6, indiceBase: 5, medioPunta: 12, medioPIP: 10, medioBase: 9,
    anularPunta: 16, anularPIP: 14, anularBase: 13, meniquePunta: 20, meniquePIP: 18, meniqueBase: 17 };

  var N = {
    palmaMin: 0.05,        // la palma en altos de imagen: más chica, la mano está muy lejos
    palmaMax: 0.9,         // más grande: pegada a la cámara
    estirado: 1.45,        // punta a muñeca, en palmas: el dedo está estirado (índice, medio, anular)…
    meniqueEstirado: 1.1,  // …el meñique es más corto
    doblado: 1.2,          // punta a muñeca menor que esto: el dedo está doblado
    meniqueDoblado: 1.0,
    punoMax: 1.1,          // el puño: el índice también doblado (punta a muñeca) por debajo de esto
    pellizco: 0.3,         // punta del índice a punta del pulgar, en palmas: un pellizco (es de la voz, no de la pantalla)…
    indiceLejos: 0.85,     // …con el índice lejos de la muñeca (si no, es un puño)
    aperturaCero: 1.0,     // medio, anular y meñique: promedio punta→muñeca en palmas que vale 0 (doblados)…
    aperturaUno: 1.6,      // …y que vale 1 (abiertos)
    senalarTras: 0.12,     // segundos señalando para que el cursor aparezca
    abrirEmpieza: 0.22,    // apertura que empieza el zoom (desde señalar)
    abrirCancela: 0.12,    // si vuelve por debajo de esto, se cancela
    abiertaTras: 0.15,     // segundos de mano abierta para entrar
    abriendoMax: 1.6,      // segundos para abrirse del todo; más, se cancela
    punoTras: 0.3,         // segundos de puño para subir
    objetivoDura: 0.6,     // lo último señalado vale este tiempo aunque el cursor ya se haya ido de encima
    sinMano: 0.6,          // segundos sin ver la mano: se olvida todo
    hueco: 1.0,            // sin cuadros este tiempo (cámara en pausa): lo de antes ya no vale
    caja: { x0: 0.18, x1: 0.82, y0: 0.12, y1: 0.72 },   // la zona de la imagen que cubre toda la pantalla (no hay que estirarse)
    suaveLento: 0.25,      // suavizado del cursor: lento (quieto, sin temblor)…
    suaveRapido: 0.75,     // …y rápido (se mueve, sin retraso)
    rapidez: 0.04          // un salto de esto (en pantallas) entre cuadros ya es «rápido»
  };

  function num(v) { return typeof v === "number" && isFinite(v); }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(a, b, k) { var dx = (a[0] - b[0]) * k, dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }

  /* Una mano: { p: { nombre: [x, y] }, aspecto } (aspecto = ancho / alto de la imagen). */
  function deMediaPipe(lm, aspecto, espejo) {
    if (!lm || lm.length < 21) return null;
    var p = {};
    for (var i = 0; i < PUNTOS.length; i++) {
      var q = lm[MEDIAPIPE[PUNTOS[i]]];
      if (!q || !num(q.x) || !num(q.y)) return null;
      p[PUNTOS[i]] = [espejo ? 1 - q.x : q.x, q.y];
    }
    return { p: p, aspecto: num(aspecto) && aspecto > 0 ? aspecto : 4 / 3 };
  }
  /* Lo que manda la app: [x0, y0, x1, y1, …] (los 15 puntos en orden, ya con el origen arriba y en espejo de selfie). */
  function deApp(lista, aspecto) {
    if (!lista || lista.length !== PUNTOS.length * 2) return null;
    var p = {};
    for (var i = 0; i < PUNTOS.length; i++) {
      var x = lista[2 * i], y = lista[2 * i + 1];
      if (!num(x) || !num(y)) return null;
      p[PUNTOS[i]] = [x, y];
    }
    return { p: p, aspecto: num(aspecto) && aspecto > 0 ? aspecto : 0.75 };
  }

  function palma(m) { var a = m.p.muneca, b = m.p.medioBase; if (!a || !b) return 0; return dist(a, b, m.aspecto); }
  function enPalmas(m, a, b, l) { return dist(m.p[a], m.p[b], m.aspecto) / l; }

  /* Qué hace la mano y cuánto está abierta (0 = medio, anular y meñique doblados; 1 = abiertos).
     forma: senala · abierta · puno · pellizco (de la voz: la pantalla no lo usa) · otra · nada (no se ve bien) */
  function forma(m) {
    if (!m || !m.p) return { forma: "nada", apertura: 0 };
    var l = palma(m);
    if (!(l >= N.palmaMin && l <= N.palmaMax)) return { forma: "nada", apertura: 0 };
    var i = enPalmas(m, "indicePunta", "muneca", l), ip = enPalmas(m, "indicePIP", "muneca", l);
    var me = enPalmas(m, "medioPunta", "muneca", l), mp = enPalmas(m, "medioPIP", "muneca", l);
    var a = enPalmas(m, "anularPunta", "muneca", l), ap = enPalmas(m, "anularPIP", "muneca", l);
    var q = enPalmas(m, "meniquePunta", "muneca", l), qp = enPalmas(m, "meniquePIP", "muneca", l);
    var pz = enPalmas(m, "pulgarPunta", "indicePunta", l);
    var apertura = lim(((me + a + q * 1.3) / 3 - N.aperturaCero) / (N.aperturaUno - N.aperturaCero), 0, 1);
    var indice = i >= N.estirado && i > ip;
    var tres = me >= N.estirado && me > mp && a >= N.estirado && a > ap && q >= N.meniqueEstirado && q > qp;
    var tresDoblados = me < N.doblado && a < N.doblado && q < N.meniqueDoblado;
    var f = "otra";
    if (tresDoblados && i < N.punoMax) f = "puno";
    else if (pz < N.pellizco && i >= N.indiceLejos) f = "pellizco";
    else if (indice && tres) f = "abierta";
    else if (indice && tresDoblados) f = "senala";
    return { forma: f, apertura: apertura, indice: indice };
  }

  /* El cursor: la punta del índice, de la caja de la imagen a toda la pantalla (0…1), suavizado: quieto no tiembla y
     rápido no se atrasa. */
  function cursor(m, antes) {
    var t = m.p.indicePunta, c = N.caja;
    var x = lim((t[0] - c.x0) / (c.x1 - c.x0), 0, 1), y = lim((t[1] - c.y0) / (c.y1 - c.y0), 0, 1);
    if (!antes) return { x: x, y: y };
    var v = Math.sqrt((x - antes.x) * (x - antes.x) + (y - antes.y) * (y - antes.y));
    var k = N.suaveLento + (N.suaveRapido - N.suaveLento) * lim(v / N.rapidez, 0, 1);
    return { x: antes.x + (x - antes.x) * k, y: antes.y + (y - antes.y) * k };
  }

  /* Cuadro a cuadro: de la mano a lo que pasa en la pantalla.
       paso(mano, t, objetivo) → lista de eventos; `objetivo(x, y)` dice qué hay debajo del cursor (un id o null).
     Eventos:
       { tipo: "cursor", x, y, id }    señalando: dónde está y qué resalta (id puede ser null)
       { tipo: "suelta" }              ya no hay cursor (la mano se fue o dejó de señalar)
       { tipo: "zoom", valor, id }     zoom continuo: 0…1 acercándose a id; de 0 a −1 alejándose (subir); 0 = se canceló
       { tipo: "entrar", id }          entra un nivel en id
       { tipo: "salir" }               sube un nivel */
  function Detector() {
    this.estado = "libre";       // libre · senalando · abriendo · abierta · cerrando
    this.desde = null;           // desde cuándo se ve la forma que lleva al siguiente estado
    this.cur = null;             // el cursor (pantalla 0…1)
    this.id = null; this.idT = 0;  // lo último señalado y cuándo
    this.fijo = null;            // abriendo: el id al que va el zoom
    this.abiertoDesde = null; this.abrioEn = 0;   // abriendo: desde cuándo
    this.punoDesde = null; this.punoArmado = true;
    this.ultimo = null; this.vista = null;
  }
  Detector.prototype.reiniciar = function () {
    var ev = [];
    if (this.cur) ev.push({ tipo: "suelta" });
    if (this.estado === "abriendo" || this.estado === "cerrando") ev.push({ tipo: "zoom", valor: 0, id: this.fijo });
    Detector.call(this);
    return ev;
  };
  Detector.prototype.paso = function (m, t, objetivo) {
    var ev = [], s = this;
    if (!num(t)) return ev;
    if (s.ultimo != null && (t - s.ultimo > N.hueco || t < s.ultimo)) ev = ev.concat(s.reiniciar());
    s.ultimo = t;
    var f = forma(m);
    if (f.forma === "nada" || f.forma === "pellizco") {
      if (s.vista == null) s.vista = t;
      if (t - s.vista >= N.sinMano && (s.estado !== "libre" || s.cur)) ev = ev.concat(s.reiniciar());
      return ev;
    }
    s.vista = null;
    var g = f.forma;

    // Puño: sube un nivel (una vez por puño; para otra, la mano se abre o señala).
    if (g === "puno") {
      if (s.cur) { ev.push({ tipo: "suelta" }); s.cur = null; }
      if (s.estado === "abriendo") { ev.push({ tipo: "zoom", valor: 0, id: s.fijo }); s.fijo = null; }
      if (s.punoArmado) {
        if (s.punoDesde == null) s.punoDesde = t;
        if (s.estado === "abierta" || s.estado === "cerrando") { s.estado = "cerrando"; ev.push({ tipo: "zoom", valor: -1 }); }
        if (t - s.punoDesde >= N.punoTras) {
          s.punoArmado = false; s.punoDesde = null; s.estado = "libre";
          ev.push({ tipo: "salir" });
        }
      }
      return ev;
    }
    s.punoDesde = null; s.punoArmado = true;

    if (g === "senala") {
      if (s.estado === "abriendo") { ev.push({ tipo: "zoom", valor: 0, id: s.fijo }); s.fijo = null; s.estado = "senalando"; }
      if (s.estado === "cerrando") { ev.push({ tipo: "zoom", valor: 0 }); s.estado = "libre"; }
      if (s.estado !== "senalando") {
        if (s.desde == null) s.desde = t;
        if (t - s.desde < N.senalarTras) return ev;
        s.estado = "senalando"; s.desde = null;
      }
      s.cur = cursor(m, s.cur);
      var id = objetivo ? objetivo(s.cur.x, s.cur.y) : null;
      if (id) { s.id = id; s.idT = t; }
      ev.push({ tipo: "cursor", x: s.cur.x, y: s.cur.y, id: id || null });
      return ev;
    }
    s.desde = null;

    // Abriéndose desde señalar: el zoom va hacia lo último señalado (el índice se mueve al abrir: no se vuelve a mirar).
    if (s.estado === "senalando" && f.apertura >= N.abrirEmpieza) {
      var obj = s.id && t - s.idT <= N.objetivoDura ? s.id : null;
      if (s.cur) { ev.push({ tipo: "suelta" }); s.cur = null; }
      if (!obj) { s.estado = g === "abierta" ? "abierta" : "libre"; return ev; }
      s.estado = "abriendo"; s.fijo = obj; s.abiertoDesde = null; s.abrioEn = t;
    }
    if (s.estado === "abriendo") {
      if (f.apertura < N.abrirCancela || t - s.abrioEn > N.abriendoMax) {
        ev.push({ tipo: "zoom", valor: 0, id: s.fijo }); s.fijo = null; s.estado = "libre"; return ev;
      }
      ev.push({ tipo: "zoom", valor: Math.round(f.apertura * 100) / 100, id: s.fijo });
      if (g === "abierta") {
        if (s.abiertoDesde == null) s.abiertoDesde = t;
        if (t - s.abiertoDesde >= N.abiertaTras) {
          ev.push({ tipo: "entrar", id: s.fijo });
          s.fijo = null; s.estado = "abierta"; s.abiertoDesde = null;
        }
      } else s.abiertoDesde = null;
      return ev;
    }
    if (g === "abierta") {
      if (s.cur) { ev.push({ tipo: "suelta" }); s.cur = null; }
      if (s.estado === "cerrando") ev.push({ tipo: "zoom", valor: 0 });
      s.estado = "abierta";
      return ev;
    }
    // «otra»: la mano a medio camino. Desde abierta, cerrándose: el zoom de subir se adelanta (continuo).
    if (s.estado === "abierta" || s.estado === "cerrando") {
      if (!f.indice) {
        s.estado = "cerrando";
        ev.push({ tipo: "zoom", valor: -Math.round((1 - f.apertura) * 100) / 100 });
      }
      return ev;
    }
    if (s.cur) { ev.push({ tipo: "suelta" }); s.cur = null; }
    s.estado = "libre";
    return ev;
  };

  return { PUNTOS: PUNTOS, MEDIAPIPE: MEDIAPIPE, N: N, deMediaPipe: deMediaPipe, deApp: deApp, forma: forma, cursor: cursor, Detector: Detector };
});
