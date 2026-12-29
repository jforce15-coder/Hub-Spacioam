/* Spacio AM · Las reglas del Modo director: UNA SOLA PIEZA decide (Juan, 24-dic-2026; registro pjmy1i0g8g95).
   El Modo director es un mundo 3D donde se dirige como en un set de verdad (alma/director.html). Juan probó tres formas en el
   banco «Modo director 3D» y le gustaron las tres: la voz con sugerencias, la entrada que dice que puedes caminar y cambiar la
   luz del mundo, y la maqueta para planear las tomas. Pidió unirlas con el orden de un director de verdad: primero se planea,
   después se ve y se ensaya, después se graba y al final se revisa. Por eso son cuatro pasos y no se salta uno:
     1 Maqueta   · el mundo desde arriba: tocas el suelo y pones una toma (cámara, hacia dónde mira, plano y segundos).
     2 Ensayo    · entras al mundo: caminas, miras por cada toma y cambias la luz (mañana, mediodía, atardecer, noche).
     3 Rodaje    · toma por toma: «Acción» graba lo que ve la cámara y «Corte» (o el tiempo de la toma) la termina.
     4 Revisión  · las tomas grabadas: las ves, marcas la buena y la guardas en el teléfono.
   La voz entiende frases cortas en cualquier paso, y abajo siempre hay sugerencias que se tocan (lo mismo que decirlas).
   Todo es local: nada sale del aparato ni gasta servicios. La página no decide nada por su cuenta: pregunta aquí. Lo revisa
   .github/director-reglas.js (cada frase que debe entender y las que NO, los topes y el orden de los pasos).

   API (navegador: window.DirectorReglas; node: require):
     PASOS, LUCES, PLANOS, MUNDO, TOPE_TOMAS, SEG_MIN, SEG_MAX
     nuevo()                         → plan vacío { v, luz, tomas: [] }
     normalizar(x)                   → plan válido (lo guardado en el aparato puede venir viejo o roto)
     agregarToma(plan, {x,z,rumbo,plano,seg}) → { plan, toma } | { plan, error }
     cambiarToma(plan, n, cambios)   → plan (la toma n con sus cambios, dentro de los topes)
     quitarToma(plan, n)             → plan (las demás se renumeran)
     puedePaso(plan, paso, grabadas) → { ok, falta }
     entender(texto, ctx)            → { que, … } | null (ctx: { paso, toma })
     sugerencias(paso, ctx)          → hasta 4 frases para tocar
     rumboHacia(x, z, ax, az)        → el rumbo (radianes) para mirar desde (x, z) hacia (ax, az)
     duracion(plan)                  → segundos de todas las tomas
     tiempo(seg)                     → «0:05» */
(function (raiz) {
  "use strict";

  var PASOS = ["maqueta", "ensayo", "rodaje", "revision"];
  var NOMBRE_PASO = { maqueta: "Maqueta", ensayo: "Ensayo", rodaje: "Rodaje", revision: "Revisión" };
  var MUNDO = 36;            // el set va de -36 a 36 m en x y en z
  var TOPE_TOMAS = 12;
  var SEG_MIN = 3, SEG_MAX = 8, SEG_FABRICA = 5;

  /* La luz del mundo: el sol (altura y lado, en grados), su color y fuerza, el cielo y la niebla. */
  var LUCES = {
    manana:    { nombre: "Mañana",    sol: { alto: 18, lado: 70 },  color: "#ffd9a8", fuerza: 1.6, ambiente: 0.55, cielo: ["#9cc6ec", "#f6dcc0"], niebla: "#e9dccb" },
    mediodia:  { nombre: "Mediodía",  sol: { alto: 70, lado: 160 }, color: "#ffffff", fuerza: 2.4, ambiente: 0.8,  cielo: ["#5b9be0", "#cfe4f6"], niebla: "#d6e6f3" },
    atardecer: { nombre: "Atardecer", sol: { alto: 8,  lado: 250 }, color: "#ff9a5a", fuerza: 1.5, ambiente: 0.45, cielo: ["#4b4f86", "#f39a6a"], niebla: "#d9906e" },
    noche:     { nombre: "Noche",     sol: { alto: 40, lado: 300 }, color: "#9fb4ff", fuerza: 0.45, ambiente: 0.22, cielo: ["#070b1c", "#1d2748"], niebla: "#141a30", farolas: true }
  };
  var ORDEN_LUZ = ["manana", "mediodia", "atardecer", "noche"];

  /* El plano dice qué tan cerca se ve: el ángulo de la cámara (fov) y a qué altura va. */
  var PLANOS = {
    general: { nombre: "General", fov: 62, alto: 2.4 },
    medio:   { nombre: "Medio",   fov: 38, alto: 1.6 },
    cerca:   { nombre: "Cerca",   fov: 22, alto: 1.5 }
  };
  var ORDEN_PLANO = ["general", "medio", "cerca"];

  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function topar(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function redondo(v, d) { var k = Math.pow(10, d || 0); return Math.round(v * k) / k; }
  function angulo(r) { r = num(r, 0) % (2 * Math.PI); return r < 0 ? r + 2 * Math.PI : r; }

  function nuevo() { return { v: 1, luz: "atardecer", tomas: [] }; }

  function tomaLimpia(t, n) {
    t = t || {};
    return {
      n: n,
      x: redondo(topar(num(t.x, 0), -MUNDO, MUNDO), 2),
      z: redondo(topar(num(t.z, 0), -MUNDO, MUNDO), 2),
      rumbo: redondo(angulo(t.rumbo), 4),
      plano: PLANOS[t.plano] ? t.plano : "medio",
      seg: Math.round(topar(num(t.seg, SEG_FABRICA), SEG_MIN, SEG_MAX))
    };
  }

  function normalizar(x) {
    var p = nuevo();
    if (!x || typeof x !== "object") return p;
    if (LUCES[x.luz]) p.luz = x.luz;
    var lista = Array.isArray(x.tomas) ? x.tomas.slice(0, TOPE_TOMAS) : [];
    p.tomas = lista.map(function (t, i) { return tomaLimpia(t, i + 1); });
    return p;
  }

  function copia(plan) { return normalizar(JSON.parse(JSON.stringify(plan || nuevo()))); }

  function agregarToma(plan, t) {
    var p = copia(plan);
    if (p.tomas.length >= TOPE_TOMAS) return { plan: p, error: "Ya hay " + TOPE_TOMAS + " tomas: quita una para poner otra." };
    var toma = tomaLimpia(t, p.tomas.length + 1);
    p.tomas.push(toma);
    return { plan: p, toma: toma };
  }

  function cambiarToma(plan, n, cambios) {
    var p = copia(plan), i = n - 1;
    if (!p.tomas[i]) return p;
    var c = Object.assign({}, p.tomas[i], cambios || {});
    p.tomas[i] = tomaLimpia(c, n);
    return p;
  }

  function quitarToma(plan, n) {
    var p = copia(plan);
    p.tomas = p.tomas.filter(function (t) { return t.n !== n; }).map(function (t, i) { return tomaLimpia(t, i + 1); });
    return p;
  }

  /* No se salta un paso: sin tomas no hay qué ensayar ni grabar; sin grabar no hay qué revisar. */
  function puedePaso(plan, paso, grabadas) {
    var p = normalizar(plan);
    if (PASOS.indexOf(paso) < 0) return { ok: false, falta: "Ese paso no existe." };
    if (paso === "maqueta") return { ok: true, falta: "" };
    if (!p.tomas.length) return { ok: false, falta: "Primero pon una toma en la Maqueta: toca el suelo donde va la cámara." };
    if (paso === "revision" && !(grabadas > 0)) return { ok: false, falta: "Todavía no hay tomas grabadas: graba una en el Rodaje." };
    return { ok: true, falta: "" };
  }

  /* ── La voz: frases cortas, sin IA. Se busca la palabra clave como palabra entera, sin acentos. ── */
  var NUMEROS = { uno: 1, una: 1, primera: 1, primer: 1, dos: 2, segunda: 2, tres: 3, tercera: 3, cuatro: 4, cuarta: 4, cinco: 5, quinta: 5,
    seis: 6, sexta: 6, siete: 7, septima: 7, ocho: 8, octava: 8, nueve: 9, novena: 9, diez: 10, decima: 10, once: 11, doce: 12 };

  function plano_(t) { return " " + String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim() + " "; }
  function tiene(t, palabras) { return palabras.some(function (w) { return t.indexOf(" " + w + " ") >= 0; }); }
  function numeroEn(t) {
    var m = t.match(/ (\d{1,2}) /); if (m) return Number(m[1]);
    var ws = t.trim().split(" ");
    for (var i = 0; i < ws.length; i++) if (NUMEROS[ws[i]]) return NUMEROS[ws[i]];
    return 0;
  }

  function entender(texto, ctx) {
    ctx = ctx || {};
    var t = plano_(texto);
    if (t.trim().length < 2) return null;
    // Una pregunta no es una orden («¿cómo va la toma?»): no se mueve nada.
    if (/[?¿]/.test(String(texto)) || tiene(t, ["como", "cuantas", "cuantos", "que tal", "por que"])) return null;
    var neg = tiene(t, ["no", "nunca", "sin"]);

    // La luz del mundo
    if (tiene(t, ["noche", "anochece", "oscuro", "oscurece"])) return neg ? null : { que: "luz", luz: "noche" };
    if (tiene(t, ["atardecer", "atardece", "tarde", "ocaso", "dorada"])) return neg ? null : { que: "luz", luz: "atardecer" };
    if (tiene(t, ["mediodia", "medio dia", "pleno sol"])) return neg ? null : { que: "luz", luz: "mediodia" };
    if (tiene(t, ["manana", "amanecer", "amanece", "madrugada"]) && !tiene(t, ["toma"])) return neg ? null : { que: "luz", luz: "manana" };

    if (neg) return null;

    // Grabar y cortar (solo en el Rodaje tiene sentido «acción»)
    if (tiene(t, ["corte", "corten", "cortar", "corta"])) return { que: "corte" };
    if (tiene(t, ["accion", "graba", "grabar", "grabando", "rodando"])) return { que: "accion" };

    // Ir a un paso
    if (tiene(t, ["maqueta", "planear", "planificar", "plano de planta"])) return { que: "paso", paso: "maqueta" };
    if (tiene(t, ["ensayo", "ensayar", "ensayemos", "recorrer", "caminar"])) return { que: "paso", paso: "ensayo" };
    if (tiene(t, ["rodaje", "rodar", "rodemos", "filmar", "filmemos"])) return { que: "paso", paso: "rodaje" };
    if (tiene(t, ["revision", "revisar", "revisemos", "ver tomas", "las tomas grabadas"])) return { que: "paso", paso: "revision" };

    // La toma: nueva, ir a una, quitarla, buena
    if (tiene(t, ["buena", "esa es", "me gusta", "la buena"])) return { que: "buena" };
    if (tiene(t, ["quita", "quitar", "borra", "borrar", "elimina"]) && tiene(t, ["toma"])) return { que: "quitar", n: numeroEn(t) || ctx.toma || 0 };
    if (tiene(t, ["nueva toma", "otra toma", "pon una toma", "agrega una toma", "camara aqui", "toma aqui", "aqui va"])) return { que: "toma_nueva" };
    if (tiene(t, ["siguiente", "proxima"])) return { que: "ir", n: (ctx.toma || 0) + 1 };
    if (tiene(t, ["anterior"])) return { que: "ir", n: Math.max(1, (ctx.toma || 1) - 1) };
    if (tiene(t, ["toma"]) && numeroEn(t)) return { que: "ir", n: numeroEn(t) };

    // El plano y el tiempo
    if (tiene(t, ["primer plano", "plano cerrado", "mas cerca", "acercate", "acerca", "cerca", "zoom"])) return { que: "plano", plano: tiene(t, ["mas cerca", "acercate", "acerca"]) ? (ctx.plano === "general" ? "medio" : "cerca") : "cerca" };
    if (tiene(t, ["plano general", "mas lejos", "alejate", "aleja", "abierto", "general"])) return { que: "plano", plano: tiene(t, ["mas lejos", "alejate", "aleja"]) ? (ctx.plano === "cerca" ? "medio" : "general") : "general" };
    if (tiene(t, ["plano medio", "medio"])) return { que: "plano", plano: "medio" };
    var s = t.match(/ (\d{1,2}) segundos? /) || null;
    if (s) return { que: "seg", seg: Math.round(topar(Number(s[1]), SEG_MIN, SEG_MAX)) };
    var sw = t.match(/ ([a-z]+) segundos? /);
    if (sw && NUMEROS[sw[1]]) return { que: "seg", seg: Math.round(topar(NUMEROS[sw[1]], SEG_MIN, SEG_MAX)) };
    if (tiene(t, ["gira", "girala", "voltea", "mira a la derecha", "derecha"])) return { que: "girar", lado: tiene(t, ["izquierda"]) ? -1 : 1 };
    if (tiene(t, ["izquierda"])) return { que: "girar", lado: -1 };
    return null;
  }

  /* Las sugerencias de abajo: lo que tiene sentido decir en ese paso (se tocan o se dicen). */
  function sugerencias(paso, ctx) {
    ctx = ctx || {};
    var luzOtra = ctx.luz === "atardecer" ? "Luz de noche" : "Luz de atardecer";
    if (paso === "maqueta") return ctx.tomas ? ["Nueva toma", "Más cerca", "Ocho segundos", "Ensayemos"] : ["Toca el suelo para la toma 1", luzOtra];
    if (paso === "ensayo") return ctx.tomas > 1 ? ["Siguiente toma", luzOtra, "Más cerca", "Rodemos"] : [luzOtra, "Luz de mañana", "Más cerca", "Rodemos"];
    if (paso === "rodaje") return ctx.grabando ? ["Corte"] : ["Acción", "Siguiente toma", luzOtra, "Revisemos"];
    if (paso === "revision") return ["Esa es la buena", "Rodemos otra vez", "Maqueta"];
    return [];
  }

  function rumboHacia(x, z, ax, az) { return redondo(angulo(Math.atan2(ax - x, az - z)), 4); }
  function duracion(plan) { return normalizar(plan).tomas.reduce(function (s, t) { return s + t.seg; }, 0); }
  function tiempo(seg) { seg = Math.max(0, Math.round(num(seg, 0))); return Math.floor(seg / 60) + ":" + String(seg % 60).padStart(2, "0"); }

  var api = { PASOS: PASOS, NOMBRE_PASO: NOMBRE_PASO, LUCES: LUCES, ORDEN_LUZ: ORDEN_LUZ, PLANOS: PLANOS, ORDEN_PLANO: ORDEN_PLANO, MUNDO: MUNDO,
    TOPE_TOMAS: TOPE_TOMAS, SEG_MIN: SEG_MIN, SEG_MAX: SEG_MAX, nuevo: nuevo, normalizar: normalizar, agregarToma: agregarToma,
    cambiarToma: cambiarToma, quitarToma: quitarToma, puedePaso: puedePaso, entender: entender, sugerencias: sugerencias,
    rumboHacia: rumboHacia, duracion: duracion, tiempo: tiempo };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.DirectorReglas = api;
})(typeof window !== "undefined" ? window : this);
