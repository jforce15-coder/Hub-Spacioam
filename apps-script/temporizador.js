/* ═══ TEMPORIZADORES CON ALMA (Juan, 12-dic-2026; specs/2026-12-12-temporizadores) ═══════════════════════════════════════
   «Me gustaría poder pedirle temporizadores a Alma, y que Alma al terminar el temporizador, dependiendo dónde se lo pida, si
   se lo pido en casa, el temporizador debería sonar en las bocinas. Y si se lo pido cuando estoy afuera, entonces el
   temporizador debería ser solamente en el celular. Usemos el mismo estilo de temporizador que estamos haciendo para cocina.»
   · Se pide hablando (la herramienta de cliente «temporizador» de la voz, que atiende la app: voz.js vozTemporizador_) o
     por escrito (la herramienta «temporizador» del chat: agente.js). Las dos terminan aquí: la lista vive en el Hub, una
     por persona, para que el chat, la voz, el iPhone y el iPad vean los mismos.
   · Dónde suena lo decide la app del aparato que lo pidió (alma-app TemporizadorReglas.swift): **en casa** = el teléfono ve
     tus bocinas de Google Home en su Wi-Fi (la misma regla de las bocinas de la llamada, BocinasGoogleReglas.swift); ahí la
     bocina cuenta y suena. **Afuera** = solo el celular, con una notificación local que suena aunque la app esté cerrada.
     El Hub solo guarda lo que la app le cuenta (dueno, donde, suena) para decirlo en el chat; nunca adivina dónde estás.
   · Un temporizador pedido por chat no tiene dueño todavía: lo toma la app del aparato desde donde se pidió en cuanto la
     página se lo cuenta (reclamar «nuevos», 2 min); si se pidió desde la computadora, lo toma el iPhone en su próximo
     latido (reclamar «viejos», pasados 30 s: el latido trae la huella de la lista, vivo.js).
   · El halo es el de la Cocina (SANav.rocaTemporizador, el Halo temporizador): js/sa-nav.js, AlmaTemporizador.
   · Límites: de 5 s a 12 h, como mucho 5 a la vez. Nada de huéspedes ni datos de nadie más: es la lista de cada quien.
   Check: .github/temporizador.js (las puras con dobles y los ganchos). */

var TEMPO_MAX_ = 5, TEMPO_MIN_S_ = 5, TEMPO_MAX_S_ = 12 * 3600;
var TEMPO_GUARDA_S_ = 120;      // uno que ya sonó se queda 2 min (el halo dice «¡listo!» y «ver» dice que acaba de sonar)
var TEMPO_RECLAMAR_S_ = 120;    // un temporizador del chat sin dueño lo toma el aparato que lo pidió en estos 2 min
var TEMPO_VIEJO_S_ = 30;        // el iPhone toma los de la computadora pasados 30 s (los recién pedidos son del aparato que los pidió)
var TEMPO_APARATOS_ = ['iPhone', 'iPad'], TEMPO_DONDE_ = ['casa', 'afuera'], TEMPO_SUENA_ = ['bocina', 'celular'];

/* ── Puras (las prueba .github/temporizador.js sin Google) ── */
/* Los segundos que pidió: segundos, minutos y horas se suman (números o texto con coma). 0 si no dijo un tiempo. */
function tempoSegundos_(inp) {
  inp = inp || {};
  var n = function (x) { var v = typeof x === 'string' ? Number(x.replace(',', '.').trim()) : Number(x); return isFinite(v) && v > 0 ? v : 0; };
  return Math.round(n(inp.segundos) + n(inp.minutos) * 60 + n(inp.horas) * 3600);
}
/* Para qué es («pasta»), corto y sin marcas. */
function tempoNombre_(t) { return String(t == null ? '' : t).replace(/[<>\n\r\t|"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); }
/* «45 s», «10 min», «1 h 5 min» (redondea hacia arriba, como el halo). */
function tempoTexto_(s) {
  s = Math.max(0, Math.round(Number(s) || 0));
  if (s < 60) return s + ' s';
  var m = Math.ceil(s / 60), h = Math.floor(m / 60), r = m % 60;
  return h ? h + ' h' + (r ? ' ' + r + ' min' : '') : m + ' min';
}
/* Solo los que siguen vivos (o sonaron hace menos de TEMPO_GUARDA_S_), ordenados por el que termina primero. */
function tempoPodar_(l, ahora) {
  return (Array.isArray(l) ? l : []).filter(function (t) { return t && t.id && Number(t.fin) > ahora - TEMPO_GUARDA_S_ * 1000; })
    .sort(function (a, b) { return Number(a.fin) - Number(b.fin); });
}
function tempoVivos_(l, ahora) { return l.filter(function (t) { return Number(t.fin) > ahora; }); }
/* Uno nuevo. id lo da quien llama (para la prueba); aparato y donde solo si son de la lista cerrada. */
function tempoNuevo_(l, inp, ahora, id) {
  l = tempoPodar_(l, ahora);
  var s = tempoSegundos_(inp);
  if (!s) return { ok: false, error: '¿De cuánto tiempo? Dímelo en segundos, minutos u horas.' };
  if (s < TEMPO_MIN_S_ || s > TEMPO_MAX_S_) return { ok: false, error: 'Un temporizador va de ' + TEMPO_MIN_S_ + ' segundos a ' + (TEMPO_MAX_S_ / 3600) + ' horas.' };
  if (tempoVivos_(l, ahora).length >= TEMPO_MAX_) return { ok: false, error: 'Ya hay ' + TEMPO_MAX_ + ' temporizadores corriendo: quita uno primero.' };
  var ap = TEMPO_APARATOS_.indexOf(String(inp.aparato || '')) >= 0 ? String(inp.aparato) : '';
  var t = { id: String(id), nombre: tempoNombre_(inp.nombre), seg: s, fin: ahora + s * 1000, creado: ahora, dueno: ap,
    donde: ap && TEMPO_DONDE_.indexOf(String(inp.donde || '')) >= 0 ? String(inp.donde) : '', suena: ap && TEMPO_SUENA_.indexOf(String(inp.suena || '')) >= 0 ? String(inp.suena) : '' };
  return { ok: true, t: t, lista: tempoPodar_(l.concat([t]), ahora) };
}
/* Cuáles quita «cual»: «todos», su id o su nombre (sin acentos); sin cual, el único que corre. */
function tempoCuales_(l, cual, ahora) {
  var vivos = tempoVivos_(l, ahora), q = String(cual || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  if (/^(todos|todas|todo)$/.test(q)) return vivos;
  if (!q) return vivos.length === 1 ? vivos : [];
  var n = function (x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); };
  var exacto = vivos.filter(function (t) { return t.id === cual || n(t.nombre) === q; });
  return exacto.length ? exacto : vivos.filter(function (t) { return n(t.nombre) && (n(t.nombre).indexOf(q) >= 0 || q.indexOf(n(t.nombre)) >= 0); });
}
function tempoQuitar_(l, cual, ahora) {
  l = tempoPodar_(l, ahora);
  var q = tempoCuales_(l, cual, ahora), ids = q.map(function (t) { return t.id; });
  return { quitados: q, lista: l.filter(function (t) { return ids.indexOf(t.id) < 0; }) };
}
/* La app de un aparato toma los temporizadores sin dueño: reclamar «nuevos» = los recién pedidos (el chat de esa misma
   página, en los 2 min); «viejos» = solo el iPhone, los que nadie tomó en 30 s (pedidos desde la computadora). Y anota
   dónde suenan los suyos (marcas: [{ id, suena }]). */
function tempoReclamar_(l, b, ahora) {
  b = b || {};
  var ap = TEMPO_APARATOS_.indexOf(String(b.aparato || '')) >= 0 ? String(b.aparato) : '', donde = TEMPO_DONDE_.indexOf(String(b.donde || '')) >= 0 ? String(b.donde) : '';
  var marcas = {}; (Array.isArray(b.marcas) ? b.marcas : []).forEach(function (m) { if (m && m.id && TEMPO_SUENA_.indexOf(String(m.suena)) >= 0) marcas[String(m.id)] = String(m.suena); });
  var cambio = false;
  var out = tempoPodar_(l, ahora).map(function (t) {
    var x = Object.assign({}, t);
    var edad = ahora - Number(x.creado || 0);
    var toma = b.reclamar === 'viejos' ? ap === 'iPhone' && edad > TEMPO_VIEJO_S_ * 1000 : b.reclamar === 'nuevos' && edad <= TEMPO_RECLAMAR_S_ * 1000;
    if (ap && !x.dueno && toma && Number(x.fin) > ahora) { x.dueno = ap; x.donde = donde; cambio = true; }
    if (ap && x.dueno === ap && marcas[x.id] && x.suena !== marcas[x.id]) { x.suena = marcas[x.id]; cambio = true; }
    return x;
  });
  return { lista: out, cambio: cambio };
}
/* Dónde va a sonar, en palabras (lo que el chat le dice a Juan). */
function tempoDondeTexto_(t) {
  if (t.suena === 'bocina') return 'suena en las bocinas de casa';
  if (t.suena === 'celular' || t.donde === 'afuera') return 'suena en tu celular';
  if (t.donde === 'casa') return 'suena en las bocinas de casa';
  return 'suena en las bocinas si estás en casa, o solo en tu celular si estás afuera';
}
/* Lo que ve la herramienta: cuánto falta de cada uno. */
function tempoVista_(l, ahora) {
  return tempoPodar_(l, ahora).map(function (t) {
    var falta = (Number(t.fin) - ahora) / 1000;
    return { id: t.id, nombre: t.nombre || '', de: tempoTexto_(t.seg), falta: falta > 0 ? tempoTexto_(falta) : 'ya sonó', donde: tempoDondeTexto_(t) };
  });
}
/* La huella de la lista (la app la compara en su latido para saber si cambió algo, sin pedirla entera). */
function tempoHuella_(l) { return l.map(function (t) { return t.id + ':' + t.fin + ':' + (t.dueno || '') + ':' + (t.suena || ''); }).join('|'); }

/* ── Guardar (una lista por persona, en las propiedades del script; con el candado) ── */
function tempoClave_(email) {
  return 'TEMPO_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(email || '').toLowerCase())).slice(0, 16);
}
function tempoLeer_(email) {
  var l = []; try { l = JSON.parse(PropertiesService.getScriptProperties().getProperty(tempoClave_(email)) || '[]'); } catch (e) {}
  return tempoPodar_(l, Date.now());
}
function tempoGuardar_(email, l) {
  var p = PropertiesService.getScriptProperties(), k = tempoClave_(email);
  if (l.length) p.setProperty(k, JSON.stringify(l)); else p.deleteProperty(k);
  try { CacheService.getScriptCache().put('tempo_h_' + k, tempoHuella_(l), 21600); } catch (e) {}
}
/* Lee, cambia y guarda con el candado (dos aparatos pueden escribir a la vez). f(lista, ahora) → { lista, ... }. */
function tempoCambiar_(email, f) {
  var soltar = candadoTomar_(10000) || function () {};
  try {
    var ahora = Date.now(), r = f(tempoLeer_(email), ahora) || {};
    if (r.lista) tempoGuardar_(email, r.lista);
    return r;
  } finally { soltar(); }
}
function tempoId_() { return 't' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
/* La huella para el latido del iPhone (vivo.js): de la caché, sin leer la lista si no hace falta. */
function tempoHuellaDe_(email) {
  try { var h = CacheService.getScriptCache().get('tempo_h_' + tempoClave_(email)); if (h !== null) return h; } catch (e) {}
  return tempoHuella_(tempoLeer_(email));
}

/* ── La acción del Hub para la app y las páginas: { accion: ver | poner | cancelar, segundos, minutos, nombre, cual,
   aparato, donde, suena, reclamar, marcas } → { ok, lista, t?, quitados? } ── */
function tempoApi_(ses, b) {
  b = b || {};
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'session' };
  var acc = String(b.accion || 'ver');
  if (acc === 'poner') {
    var rp = tempoCambiar_(adm.email, function (l, ahora) { var x = tempoNuevo_(l, b, ahora, tempoId_()); return x.ok ? x : { error: x.error }; });
    return rp.t ? { ok: true, t: rp.t, lista: rp.lista } : { ok: false, error: rp.error };
  }
  if (acc === 'cancelar') {
    var rc = tempoCambiar_(adm.email, function (l, ahora) { var x = tempoQuitar_(l, b.cual, ahora); return x.quitados.length ? x : { quitados: [], sin: tempoVivos_(l, ahora) }; });
    return { ok: true, quitados: rc.quitados, lista: rc.lista || rc.sin || tempoLeer_(adm.email) };
  }
  var rv = tempoCambiar_(adm.email, function (l, ahora) { var x = tempoReclamar_(l, b, ahora); return x.cambio ? x : { igual: x.lista }; });
  return { ok: true, lista: rv.lista || rv.igual, ahora: Date.now() };
}

/* ── La herramienta del chat (agente.js) y de la voz local: poner, ver o cancelar. ── */
function tempoHerramienta_(adm, inp) {
  if (!adm || !adm.email) return { ok: false, error: 'Los temporizadores son de un administrador con sesión.' };
  inp = inp || {};
  var acc = String(inp.accion || (tempoSegundos_(inp) ? 'poner' : 'ver'));
  if (acc === 'poner') {
    var r = tempoCambiar_(adm.email, function (l, ahora) { var x = tempoNuevo_(l, inp, ahora, tempoId_()); return x.ok ? x : { error: x.error }; });
    if (!r.t) return { ok: false, error: r.error };
    return { ok: true, puesto: { nombre: r.t.nombre, de: tempoTexto_(r.t.seg), donde: tempoDondeTexto_(r.t) }, temporizadores: tempoVista_(r.lista, Date.now()),
      di: 'Confirma en una frase cuánto y para qué; di dónde suena solo si te preguntan.' };
  }
  if (acc === 'cancelar') {
    var q = tempoCambiar_(adm.email, function (l, ahora) { var x = tempoQuitar_(l, inp.cual, ahora); return x.quitados.length ? x : { quitados: [], vivos: tempoVista_(l, ahora) }; });
    if (!q.quitados.length) return { ok: false, error: q.vivos && q.vivos.length ? 'No sé cuál quitar: dime cuál (o «todos»).' : 'No hay temporizadores corriendo.', temporizadores: q.vivos || [] };
    return { ok: true, quitados: q.quitados.map(function (t) { return t.nombre || tempoTexto_(t.seg); }), temporizadores: tempoVista_(q.lista, Date.now()) };
  }
  var v = tempoVista_(tempoLeer_(adm.email), Date.now());
  return { ok: true, temporizadores: v, nota: v.length ? '' : 'No hay temporizadores corriendo.' };
}
