/* ═══ PROYECTO › SUBPROYECTO (Juan, 8-dic-2026) ════════════════════════════════════════════════════════════════════
   «Cuando me pongas las conversaciones, no me pongas las esferas. Las esferas es una clasificación más que todo para el
   tema de archivos […] cuando nos refiramos a algo tenemos que hablar en función de proyectos y de proyectos dentro del
   proyecto. Por ejemplo, si estamos hablando de un tema de voz, sería Alma App › Voz. Si estamos hablando de UI/UX en
   alguna de las web apps, podría ser proyecto Spacio AM › Web app Hola.»
   Decisión 018 (docs/decisiones/018-proyecto-subproyecto.md). UNA sola función dice dónde va cualquier cosa:
     proyectoRuta_(x) → { k, proyecto, subproyecto, texto: «Alma App › Voz» }
   x puede ser un pedido o un pendiente ({ titulo, resumen, proyecto, area: clave de esfera, fuente }), una prueba, un
   proyecto del registro ({ nombre, area: «Alma App › Voz», esfera, origen }), un tema del chat ({ nombre, esfera,
   subcategoria }) o un reporte ({ proyecto, tema }). Si ya trae su ruta (proyecto y subproyecto del catálogo, o
   «Proyecto › Subproyecto» en area) manda esa; si no, se deduce por palabras y, al final, por su esfera (la esfera solo
   sirve aquí de pista y para los archivos: nunca se le muestra a Juan como grupo).
   La usan: el registro de proyectos (registro.js, alma/proyectos.html), el Centro de mando (pendientes.js, js/sa-nav.js),
   Pruebas (pruebaguiada.js), el tablero (tablero.js), el correo (correotriage.js) y el formato con Juan de la voz, el
   chat y Claudio (PROYECTO_FORMATO_JUAN_). La revisa .github/proyecto-ruta.js. */

/* El catálogo. tono: la clave del halo de la roca que le da su color (ds/tokens/roca.json · halo.esferas; ningún color
   nuevo). subs: los subproyectos conocidos, cada uno con sus palabras (sin acentos, en minúsculas). El orden importa: gana
   la primera regla que calza. Un subproyecto nuevo nace solo cuando una sesión o Claudio lo anotan con proyecto_upsert. */
var PROYECTOS_ = [
  { k: 'spacio', n: 'Spacio AM', tono: 'proposito', alias: ['spacio am', 'spacio', 'spacioam', 'datos'], defecto: 'Operación', subs: [
    { n: 'Web app Hola', p: /\bhola\b|ficha de (la )?propiedad|parqueo|hola\.spacioam/ },
    { n: 'Web app Epi', p: /\bepi\b|epi\.spacioam/ },
    { n: 'Web app Grow', p: /\bgrow\b|grow\.spacioam/ },
    { n: 'Web app Mi', p: /(^|[^a-z])mi( abre| ·| \(|\.spacioam| conta)|\bconta\b/ },
    { n: 'Web app Docs', p: /\bdocs\b|docs\.spacioam|contrato/ },
    { n: 'Web app Hub', p: /\bhub\b|bandeja|cloudflare|web apps?\b/ },
    { n: 'Socios', p: /\bsocios?\b|propietari/ },
    { n: 'Huéspedes', p: /huesped|reserva|check-?in|check-?out|airbnb|booking|hospitable|recepcion|compensacion|resena/ },
    { n: 'Equipo', p: /\bequipo\b|limpieza|mantenimiento|mac mini|personal de/ },
    { n: 'Finanzas', p: /factura|cobro|\bpagos?\b|precio|tarifa|impuesto/ },
    { n: 'Operación', p: /operacion|apartamento|\bunidad\b|proveedor|pedidosya|uber|apartamentos/ }
  ] },
  { k: 'alma', n: 'Alma App', tono: 'health', alias: ['alma app', 'app de alma', 'alma', 'alma voz', 'alma whatsapp', 'alma creadores', 'claudio', 'desarrollo'], defecto: 'Desarrollo', subs: [
    { n: 'Kindle', p: /kindle|koreader/ },
    { n: 'Voz', p: /\bvoz\b|llamada|elevenlabs|nota(s)? de voz|microfono|interrump|saludos? grabad|karaoke|subtitulo|pausas?\b|habla\b|conferencia|modo calle|audifonos|airpods/ },
    { n: 'Centro de mando', p: /centro de mando|pendientes|\bpruebas?\b|prototipo|banco de prueba|\bmapas\b|reportes|avisos|notificacion/ },
    { n: 'Inicio y roca', p: /\broca\b|\binicio\b|apertura|\bhalo\b|cara de alma|\blogo\b|expresion|\bnube\b|accesorio|bento|dormida|siesta|\bfondo\b|tablero|tu dia|atardecer/ },
    { n: 'Navegador', p: /navegador|safari|enlaces universales|doble toque/ },
    { n: 'Chat y temas', p: /\bchat\b|\btemas?\b|conversaciones|a2ui/ },
    { n: 'Mensajes y envíos', p: /whatsapp|\benvios?\b|archivos por|manda archivos/ },
    { n: 'Correo', p: /correo|gmail/ },
    { n: 'Cerebro', p: /cerebro|modelo|piensa|gasto|consumo|ahorro|\bvara\b|cupos?/ },
    { n: 'Creadores', p: /creadores|microproyectos|vitrina/ },
    { n: 'Desarrollo', p: /claudio|claude|\bkits?\b|skills?|macro|agentes|dialecto|decision|unir|une sola|github|registro de proyectos|desarrollo|seguridad|copias?\b|respaldo|mejora continua|\bapp\b|repos?\b|licencia/ }
  ] },
  { k: 'gsp', n: 'The Gentle Stoic Parent', tono: 'comunidad', alias: ['the gentle stoic parent', 'gentle stoic parent', 'gsp'], defecto: 'General', subs: [
    { n: 'General', p: /gentle stoic/ }
  ] },
  /* Provisional hasta que Juan decida dónde va lo suyo (pregunta 2 de spec 2026-12-08-proyecto-subproyecto). */
  { k: 'personal', n: 'Personal', tono: 'relaciones', alias: ['personal', 'vida personal'], defecto: 'General', subs: [
    { n: 'Casa', p: /google home|\bcasa\b/ },
    { n: 'Lectura', p: /lectura|\blibros?\b|revista/ },
    { n: 'Familia', p: /familia|esposa|\bpareja\b|\bhij[oa]s?\b|\bboda\b|\bamig[oa]s?\b/ },
    { n: 'Salud', p: /\bsalud\b|\bhealth\b|ejercicio|\bsueno\b|medic|\bcomida\b/ },
    { n: 'Dinero', p: /dinero|inversion|deuda|\bbanco\b|\bpagos?\b|impuesto|\biva\b|factura/ },
    { n: 'Fe y calma', p: /\bfe\b|oracion|meditacion|calma|gratitud/ },
    { n: 'Comunidad', p: /voluntari|vecinos|comunidad|ayudar/ }
  ] }
];
/* La esfera solo como pista, cuando nada más dice dónde va (lo personal → Personal › su subproyecto). */
var PROYECTO_POR_ESFERA_ = { relaciones: ['personal', 'Familia'], finanzas: ['personal', 'Dinero'], health: ['personal', 'Salud'], salud: ['personal', 'Salud'],
  comunidad: ['personal', 'Comunidad'], espiritualidad: ['personal', 'Fe y calma'], esencia: ['personal', 'Fe y calma'] };
/* Subproyectos que no dicen nada (vienen del registro viejo): no cuentan como ruta escrita. */
var PROYECTO_SUB_VAGO_ = /^(desarrollo|alma|app|general|sin area|proyectos|ecosistema|pruebas del robot|otro)$/;
/* Los subproyectos con nombre propio: ganan antes que la esfera y que las palabras comunes. */
var PROYECTO_FUERTES_ = /^(Web app |Kindle$|Navegador$|Centro de mando$|Casa$)/;
var PROYECTO_SEP_ = /\s*(?:›|>|\/|·)\s*/;

function proyectoNorm_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
/* «Alma app», «alma», «spacio» → el proyecto del catálogo; null si no es ninguno. */
function proyectoDe_(x) {
  var n = proyectoNorm_(x); if (!n) return null;
  return PROYECTOS_.filter(function (p) { return p.k === n || proyectoNorm_(p.n) === n || p.alias.indexOf(n) >= 0; })[0] || null;
}
function proyectoPorK_(k) { return PROYECTOS_.filter(function (p) { return p.k === k; })[0] || null; }
/* El subproyecto del catálogo con ese nombre (sin acentos ni mayúsculas), o null. */
function proyectoSubDe_(P, s) {
  var n = proyectoNorm_(s); if (!P || !n) return null;
  return P.subs.filter(function (z) { return proyectoNorm_(z.n) === n || proyectoNorm_(z.n).replace(/^web app /, '') === n; })[0] || null;
}
function proyectoArmar_(P, sub) { return { k: P.k, proyecto: P.n, subproyecto: sub, texto: P.n + ' › ' + sub, tono: P.tono }; }

/* La función única. */
function proyectoRuta_(x) {
  x = x || {};
  /* 1 · La ruta escrita: proyecto + subproyecto, o «Proyecto › Subproyecto» en area o en proyecto. Un subproyecto de una sola
     palabra que es otro nombre de uno del catálogo («Pruebas», «Inicio») va a ese; uno nuevo se respeta tal cual. */
  var escrito = [[x.proyecto, x.subproyecto], String(x.area || '').split(PROYECTO_SEP_), String(x.proyecto || '').split(PROYECTO_SEP_), [x.proyecto, x.tema]];
  var P0 = null;
  for (var i = 0; i < escrito.length; i++) {
    var par = escrito[i]; if (proyectoDe_(par[1])) par = par.slice(1);   // el registro viejo: «Spacio AM › Alma» es de Alma App
    var P = proyectoDe_(par[0]), s = String(par[1] || '').trim(); if (!P) continue;
    var z = proyectoSubDe_(P, s) || (/^\S+$/.test(s) ? P.subs.filter(function (y) { return y.p.test(proyectoNorm_(s)); })[0] : null); if (z) return proyectoArmar_(P, z.n);
    if (s && !PROYECTO_SUB_VAGO_.test(proyectoNorm_(s))) return proyectoArmar_(P, s.charAt(0).toUpperCase() + s.slice(1, 60));   // un subproyecto nuevo, escrito
    if (!P0) P0 = P;
  }
  /* Un proyecto con nombre que Juan le dio y que no está en el catálogo (p. ej. la cuenta de correo «Empresa matriz»;
     x.libre = true): ese es el proyecto, con su subproyecto o «General». */
  var libre = String(x.proyecto || '').split(PROYECTO_SEP_);
  if (x.libre && !P0 && libre[0].trim()) return { k: 'libre:' + proyectoNorm_(libre[0]), proyecto: libre[0].trim().slice(0, 60), subproyecto: String(x.subproyecto || libre[1] || 'General').trim().slice(0, 60), texto: libre[0].trim().slice(0, 60) + ' › ' + String(x.subproyecto || libre[1] || 'General').trim().slice(0, 60), tono: 'proposito' };
  /* 2 · Por palabras, en tres pasadas: (a) los nombres propios (una web app, el Kindle, el Navegador, el Centro de mando,
     Google Home); (b) si Alma le puso una esfera personal (Relaciones, Health, Comunidad o Esencia; Finanzas no, porque
     también es la del negocio) y nada escrito dice otro proyecto, lo de Personal; (c) las palabras comunes. En el registro
     la esfera la ponían las sesiones a mano: ahí no cuenta para (b).
     En cada pasada, proyecto por proyecto en el orden del catálogo (si ya sabemos el proyecto, primero el suyo). */
  var texto = proyectoNorm_([x.nombre, x.titulo, x.area, x.proyecto, x.subproyecto, x.tema, x.subcategoria, x.resumen].filter(Boolean).join(' · '));
  var orden = P0 ? [P0].concat(PROYECTOS_.filter(function (p) { return p !== P0; })) : PROYECTOS_;
  var pe = PROYECTO_POR_ESFERA_[proyectoNorm_(x.esfera || x.area || '')] || null;
  var buscar = function (lista, fuertes) {
    for (var j = 0; j < lista.length; j++) {
      var hit = lista[j].subs.filter(function (z) { return (fuertes ? PROYECTO_FUERTES_.test(z.n) : true) && z.p.test(texto); })[0];
      if (hit) return proyectoArmar_(lista[j], hit.n);
    }
    return null;
  };
  /* Con el proyecto escrito (no del registro viejo, que usaba «Spacio AM» para todo), se busca solo dentro de él. */
  if (P0 && !x.origen) return buscar([P0], false) || proyectoArmar_(P0, pe && pe[0] === P0.k ? pe[1] : P0.defecto);
  var r = buscar(orden, true); if (r) return r;
  if (pe && !P0 && !x.origen && pe[1] !== 'Dinero') { var P2 = proyectoPorK_(pe[0]); return buscar([P2], false) || proyectoArmar_(P2, pe[1]); }
  r = buscar(orden, false); if (r) return r;
  /* Un proyecto del registro viejo que nombra a Alma (sin más pista) es de Alma App. */
  if (x.origen && /\balma\b/.test(proyectoNorm_(x.nombre || x.titulo)) && (!P0 || P0.k === 'spacio')) return proyectoArmar_(proyectoPorK_('alma'), 'Desarrollo');
  /* 3 · El proyecto escrito sin subproyecto: el de siempre (o el de su esfera, si es Personal). */
  if (P0) return proyectoArmar_(P0, pe && pe[0] === P0.k ? pe[1] : P0.defecto);
  /* 4 · Solo la esfera como pista: lo personal a Personal; lo de trabajo, a Alma App › Desarrollo si viene de Claude o de
     una sesión, y si no a Spacio AM › Operación. */
  if (pe) return proyectoArmar_(proyectoPorK_(pe[0]), pe[1]);
  var dev = /claude|sesion|pr\b|proyecto/.test(proyectoNorm_(x.fuente || x.origen || '')) || proyectoNorm_(x.subcategoria) === 'desarrollo';
  return dev ? proyectoArmar_(proyectoPorK_('alma'), 'Desarrollo') : proyectoArmar_(proyectoPorK_('spacio'), 'Operación');
}
/* Pone x.ruta a cada uno (y devuelve la lista). */
function proyectoRutaPoner_(l) { (l || []).forEach(function (x) { if (x && typeof x === 'object') x.ruta = proyectoRuta_(x); }); return l || []; }
/* Los proyectos que aparecen en la lista, en el orden del catálogo: [{ k, n, tono, total }]. Para las pantallas. */
function proyectoGrupos_(l) {
  var c = {}; (l || []).forEach(function (x) { var r = x && (x.ruta || proyectoRuta_(x)); if (r) c[r.k] = (c[r.k] || 0) + 1; });
  return PROYECTOS_.filter(function (p) { return c[p.k]; }).map(function (p) { return { k: p.k, n: p.n, tono: p.tono, total: c[p.k] }; });
}
/* Agrupa por Proyecto › Subproyecto: [{ k, proyecto, tono, subs: [{ subproyecto, items }] }], en el orden del catálogo
   y los subproyectos por nombre. */
function proyectoAgrupar_(l) {
  var G = {};
  (l || []).forEach(function (x) {
    var r = x.ruta || proyectoRuta_(x), g = G[r.k] || (G[r.k] = { k: r.k, proyecto: r.proyecto, tono: r.tono, subs: [], porS: {} });
    var s = g.porS[r.subproyecto] || (g.porS[r.subproyecto] = { subproyecto: r.subproyecto, items: [] }); if (!s.items.length) g.subs.push(s); s.items.push(x);
  });
  return PROYECTOS_.filter(function (p) { return G[p.k]; }).map(function (p) {
    var g = G[p.k]; delete g.porS; g.subs.sort(function (a, b) { return a.subproyecto.localeCompare(b.subproyecto, 'es'); }); return g;
  });
}

/* El formato con Juan (voz, chat, Claudio y el correo): por Proyecto › Subproyecto, nunca por esfera. */
var PROYECTO_FORMATO_JUAN_ = 'organiza por proyecto › subproyecto (p. ej. «Alma App › Voz», «Spacio AM › Web app Hola»), nunca por esfera';
