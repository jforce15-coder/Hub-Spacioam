/* ═══ EL LÍMITE DE CRÉDITO Y EL USO DE CADA TARJETA ════════════════════════════════════════════════════════════════════
   La franja de «Tus tarjetas» (Juan eligió la A · Por banco, 18-dic-2026): cuánto de su límite debía cada tarjeta al corte y
   hasta dónde es buen uso (30 % del límite; de 30 a 70 % va en ámbar; más, en rojo), con sus últimos 3 estados de cuenta.
   · El límite sale del estado de cuenta si el banco lo trae (tarjLimiteTexto_, tarjetas.js; hoy Promerica). Donde no (BAC),
     Juan lo escribe una vez en la tarjeta o se lo dice a Alma, y queda en su propiedad privada: nunca en una hoja ni en el repo.
   · Manda el más nuevo: lo escrito vale hasta que llegue un estado de cuenta posterior que traiga el límite.
   · Sin límite no hay franja: nada se inventa. Aquí no se paga ni se mueve dinero.
   Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md). Revisión: .github/tus-tarjetas.js. */
var TARJ_LIMITES_ = 'TARJETAS_LIMITES';   // { 'bac:9876': { q, d, ts } }
var TARJ_USO_ = { bueno: 30, alto: 70 };
var TARJ_LIMITE_RANGO_ = [100, 10000000];

function tarjLimitesLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(TARJ_LIMITES_) || '{}') || {}; } catch (e) { return {}; } }
/* El límite que vale para una tarjeta: { qtz, usd, mano } (0 = no se sabe en esa moneda; mano: lo escribió Juan), o null. Pura. */
function tarjLimiteDe_(c, escritos) {
  var w = tarjTiene_(escritos, c.clave) ? escritos[c.clave] : null, b = c.credito || null;
  if (b && !(w && w.ts > (b.ts || c.recibido || 0))) return { qtz: Number(b.qtz) || 0, usd: Number(b.usd) || 0 };
  return w && (w.q || w.d) ? { qtz: Number(w.q) || 0, usd: Number(w.d) || 0, mano: true } : null;
}
/* «Q 99,000», sin los .00 */
function tarjRedondo_(signo, n) { return signo + ' ' + tarjMonto_(n).replace(/\.00$/, ''); }
/* La franja: { pct, nivel, texto, detalle, hecho, meses }, o null sin límite. Pura.
   Con los dos límites: si uno es el otro al cambio (de 6.5 a 9 quetzales por dólar) es UNA línea en dos monedas y lo usado se
   suma; si no, son dos líneas y manda la más usada: el texto, el límite y el buen uso van en esa moneda. Si se debe en una
   moneda sin límite, también dice de cuál es. hecho: lo que se lee cuando todo quedó «Pagado» (el uso sigue siendo el del corte). */
function tarjUso_(c, lim, meses) {
  if (!lim || !(lim.qtz || lim.usd)) return null;
  var debe = function (m) { return Math.max(0, Number(c[m] && c[m].contado) || 0); }, parte = function (m) { return lim[m] ? debe(m) / lim[m] : 0; };
  var dos = lim.qtz && lim.usd, cambio = dos ? lim.qtz / lim.usd : 0, una = cambio >= 6.5 && cambio <= 9, x = una ? parte('qtz') + parte('usd') : Math.max(parte('qtz'), parte('usd'));
  var pct = Math.min(999, Math.round(x * 100)), nivel = pct <= TARJ_USO_.bueno ? 'bien' : pct <= TARJ_USO_.alto ? 'medio' : 'alto';
  var m = !lim.qtz || (dos && !una && parte('usd') > parte('qtz')) ? TARJ_MONEDAS_[1] : TARJ_MONEDAS_[0], cual = (dos && !una) || TARJ_MONEDAS_.some(function (y) { return !lim[y.id] && debe(y.id) > 0; });
  var tope = tarjRedondo_(m.signo, lim[m.id]), buen = tarjRedondo_(m.signo, Math.floor(lim[m.id] * TARJ_USO_.bueno / 100));
  var o = { pct: pct, nivel: nivel, texto: 'Uso ' + (cual ? 'en ' + m.signo + ' ' : '') + pct + ' % al corte', hecho: 'Pago anotado: este era el uso al corte',
    detalle: { bien: 'Límite ' + tope + ' · buen uso: hasta ' + buen, medio: 'Pasa del buen uso (' + buen + ') · límite ' + tope, alto: 'Muy usada: lo ideal es hasta ' + buen + ' · límite ' + tope }[nivel] };
  if (meses && meses.length) o.meses = meses;
  return o;
}
/* Cómo se pagaron los 3 estados de cuenta anteriores al de ahora (el récord), del más viejo al más nuevo: «bien» (todo de
   contado y a tiempo, con la fecha de Guatemala), «tarde» o «sin» (quedó algo sin marcar). Pura. */
function tarjMeses_(c, rec) {
  var p = tarjPeriodo_(c), l = Object.keys(rec || {}).filter(function (k) { var i = k.lastIndexOf('|'); return k.slice(0, i) === c.clave && k.slice(i + 1) < p; });
  return l.map(function (k) { return rec[k]; }).sort(function (a, b) { return a.l < b.l ? -1 : a.l > b.l ? 1 : 0; }).slice(-3).map(function (x) {
    var debe = [x.q, x.d].filter(function (v) { return v && v[0] > 0; });
    if (debe.some(function (v) { return !v[2]; })) return 'sin';
    return debe.every(function (v) { return Utilities.formatDate(new Date(v[2]), TARJ_TZ_, 'yyyy-MM-dd') <= x.l; }) ? 'bien' : 'tarde';
  });
}
/* Lo que lleva el grupo de una tarjeta: { uso, pide }. pide: el campo para escribir el límite cuando nadie lo sabe, o
   para cambiar el que Juan escribió («0» borra esa moneda). A un banco
   que sí lo trae no se le pide mientras falte leerlo (tarjLeerCorreo_ vuelve a leer una vez los guardados de antes). */
function tarjGrupoUso_(c, escritos, rec) {
  var lim = tarjLimiteDe_(c, escritos), u = tarjUso_(c, lim, tarjMeses_(c, rec)), cero = u ? ' (0 lo borra)' : '';
  var pide = function (texto) { return { texto: texto, boton: 'Guardar', fuente: 'tarjetas', grupo: c.clave, nombre: tarjNombre_(c), campos: [{ id: 'q', etiqueta: 'Límite en Q' + cero }, { id: 'd', etiqueta: 'Límite en US$' + cero }] }; };
  if (u) return { uso: u, pide: lim.mano ? pide('Cambiar límite') : null };
  var b = TARJ_BANCOS_.filter(function (x) { return x.id === c.banco; })[0];
  if (b && b.credito && c.credito === undefined) return { uso: null, pide: null };
  return { uso: null, pide: pide('Escribe su límite y ves cuánto usas') };
}
/* «50,000», «Q 50,000.00», «50.000», 50000 → 50000; vacío → undefined (no se toca); 0 → 0 (borra); lo que no es un límite → null. Pura. */
function tarjLimiteNum_(v) {
  var t = String(v == null ? '' : v).replace(/US\$|USD|GTQ|[Q$\s]/gi, ''); if (!t) return undefined;
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, ''); else if (/^\d{1,3}(,\d{3})*\.\d{1,2}$/.test(t)) t = t.replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  var n = Number(t); return n === 0 ? 0 : n >= TARJ_LIMITE_RANGO_[0] && n <= TARJ_LIMITE_RANGO_[1] ? n : null;
}
/* Guarda el límite de una tarjeta. Lo que viene vacío deja lo que ya había en esa moneda; un 0 lo borra. → { ok, grupo: { uso, pide },
   respuesta | error }. La respuesta va sin montos (Decisión 131 (docs/decisiones/131-tarjetas-sin-ia.md)). */
function tarjLimitePoner_(adm, clave, q, d) {
  if (!tarjEsPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal guarda sus límites.' };
  var nq = tarjLimiteNum_(q), nd = tarjLimiteNum_(d);
  if (nq === null || nd === null) return { ok: false, error: 'Escribe solo el monto, por ejemplo 10,000.' };
  if (nq === undefined && nd === undefined) return { ok: false, error: 'Escribe el límite en quetzales, en dólares o en los dos.' };
  var soltar = candadoTomar_(10000); if (!soltar) return { ok: false, error: 'Estoy guardando otra cosa; tócalo otra vez en un momento.' };
  try {
    var T = tarjEstado_().tarjetas || {}, c = tarjTiene_(T, clave) ? T[clave] : null; if (!c) return { ok: false, error: 'No conozco esa tarjeta.' };
    var L = tarjLimitesLeer_(), antes = tarjLimiteDe_(c, L) || { qtz: 0, usd: 0 };
    var w = { q: nq === undefined ? antes.qtz : nq, d: nd === undefined ? antes.usd : nd, ts: Date.now() }, queda = w.q || w.d;
    if (queda) L[clave] = w; else delete L[clave];   // sin ninguno, vuelve a valer el del banco, si lo trae
    PropertiesService.getScriptProperties().setProperty(TARJ_LIMITES_, JSON.stringify(L));
    return { ok: true, grupo: tarjGrupoUso_(c, L, tarjRecordLeer_()), respuesta: 'Listo, ' + (queda ? 'guardé' : 'borré') + ' el límite de ' + tarjNombre_(c) + '.' };
  } finally { soltar(); }
}
/* Desde el campo de la tarjeta (datoEscribir_, tarjetadatos.js). */
function tarjEscribir_(adm, x) { return tarjLimitePoner_(adm, String(x.grupo || ''), x.q, x.d); }
/* Dicho a Alma: { tarjeta, quetzales, dolares } (mis_tarjetas). Si no se sabe cuál tarjeta es, pregunta: también si dice un
   número que no es de ninguna, o un banco y los dígitos de otra. «BAC Visa» sí se entiende. */
function tarjLimiteDicho_(adm, x) {
  var T = tarjEstado_().tarjetas || {}, e = tarjEntiende_(x.tarjeta, T), ks = e.cards.length ? e.cards : Object.keys(T).filter(function (k) { return e.bancos.indexOf(T[k].nombre) >= 0; });
  var otra = (String(x.tarjeta || '').match(/\d{4,}/g) || []).some(function (n) { return !Object.keys(T).some(function (k) { return T[k].ultimos === n; }); });
  if (otra || ks.length !== 1 || (e.cards.length && e.bancos.length)) return { ok: false, error: '¿De cuál tarjeta es ese límite? ' + Object.keys(T).map(function (k) { return tarjNombre_(T[k]); }).join(', ') + '.' };
  /* Con un monto en una moneda, el 0 de la otra es relleno de la herramienta, no un pedido de borrarla. */
  var mas = Number(x.quetzales) > 0 || Number(x.dolares) > 0, dicho = function (n) { return mas && Number(n) === 0 ? '' : n; };
  return tarjLimitePoner_(adm, ks[0], dicho(x.quetzales), dicho(x.dolares));
}
