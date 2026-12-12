/* Spacio AM · Recibos de Alma (Juan, 7-dic-2026: lo que adaptamos de Chase AI, «1 y 2 ahora»).
   Cada pedido a la secretaria (opAgente_, agente.js) deja un RECIBO: una fila en la hoja ALMA_RECIBOS con qué se pidió, por
   qué canal, en qué NIVEL se contestó y qué hizo. Sirve para ver de un vistazo cuánto se contesta sin IA y dónde se va el
   tiempo, sin leer la traza de la voz.
   · Nivel 1: sin IA (un atajo: Maricarmen, la ventana para deshacer, una receta o una respuesta instantánea).
   · Nivel 2: el modelo rápido lo contestó solo (rapido.js, modo búsqueda).
   · Nivel 3: el modelo de siempre, con sus herramientas (opAgenteBucle_); también la fase 2 de una solicitud compuesta.
   No cambia a qué cerebro va nada: solo anota.
   Para no frenar el turno (abrir la hoja cuesta 0,2-0,9 s), el recibo se deja en la caché, en un lugar libre del minuto, y
   procesarCola lo pasa a la hoja cada minuto (recibosVolcar_), igual que el uso de la IA (usoLuegoVolcar_, vozfluida.js).
   Si no hay lugar en la caché, ese recibo se pierde: el turno nunca se cae por un recibo.
   Juan, 10-dic-2026 (ajustes del mapa «Una conversación con Alma»): el recibo dice también QUÉ CEREBRO contestó y CUÁNTO
   COSTÓ (registrarUso_ suma cada llamada con reciboUso_), y los atajos de la llamada que no pasan por opAgente_ (A la mano,
   el estado de lo que sigue en segundo plano, el estado del envío, la música) dejan su recibo de nivel 1 (reciboRapido_).
   Las dos columnas nuevas van AL FINAL para no mover las de la hoja. */

var RECIBO_ = null;
var RECIBOS_HOJA_ = 'ALMA_RECIBOS';
var RECIBOS_CAB_ = ['ts', 'canal', 'quien', 'nivel', 'paso', 'pedido', 'resultado', 'acciones', 'n_acciones', 'ms', 'respuesta', 'cerebro', 'usd'];
var RECIBOS_LUGARES_ = 30, RECIBOS_MIN_ = 10;

/* Al empezar un pedido. Un pedido dentro de otro (segundo plano desde una llamada) guarda el de afuera y lo devuelve al cerrar. */
function reciboEmpezar_(adm, texto, canal) {
  var r = { t0: Date.now(), canal: String(canal || ''), quien: String((adm && adm.nombre) || ''), pedido: String(texto || ''), nivel: 0, paso: '', salida: null, usd: 0, modelos: {}, antes: RECIBO_ };
  RECIBO_ = r;
  return r;
}
/* agPrepFin_ con una salida: un atajo contestó sin IA. paso = el último paso de prep que corrió. */
function reciboAtajo_(det, salida) {
  var r = RECIBO_; if (!r || r.nivel) return;
  var k = Object.keys(det || {}), ult = k[k.length - 1] || '';
  r.nivel = 1; r.salida = salida;
  r.paso = ult === 'inst' ? 'instantanea' : ult === 'receta' ? 'receta' : 'atajo';
}
/* registrarUso_ (Código.js): cada llamada a un modelo suma su costo y su cerebro al recibo abierto. */
function reciboUso_(modelo, usd) {
  var r = RECIBO_; if (!r) return;
  r.usd = (Number(r.usd) || 0) + (Number(usd) || 0);
  if (modelo) (r.modelos = r.modelos || {})[String(modelo)] = 1;
}
/* Un atajo de la llamada (voz.js) que contesta sin pasar por opAgente_: recibo de nivel 1 con su paso. */
function reciboRapido_(adm, texto, canal, paso, respuesta) {
  var r = reciboEmpezar_(adm, texto, canal);
  r.nivel = 1; r.paso = String(paso || 'atajo'); r.salida = { respuesta: respuesta };
  reciboCerrar_(r, false);
}
function reciboCerebro_(r) {
  var c = r.nivel === 1 ? 'sin IA' : Object.keys(r.modelos || {}).join(' + ');
  if (r.consejero) c = (c ? c + ' + ' : '') + 'consejero';
  return c.slice(0, 80);
}
function reciboCerrar_(r, error) {
  if (!r) return;
  RECIBO_ = r.antes || null;
  try {
    var s = r.salida || {}, hechas = Array.isArray(s.hechas) ? s.hechas : [];
    var herr = hechas.map(function (h) { return String((h && h.tipo) || '') + (h && h.error ? ' (falló)' : ''); }).filter(Boolean);   // lo que quedó hecho (ctx.hechas)
    var resultado = error ? 'error' : s.seguira ? 'sigue en segundo plano' : String(s.respuesta || '').trim() ? 'contestó' : 'sin respuesta';
    var fila = [new Date(r.t0).toISOString(), r.canal, r.quien.slice(0, 40), r.nivel || (error ? '' : 3), r.paso || (r.nivel === 2 ? 'rapido' : r.nivel === 1 ? 'atajo' : 'completo'),
      reciboLimpio_(r.pedido, 300), resultado, herr.slice(0, 8).join(', '), herr.length, Date.now() - r.t0, reciboLimpio_(s.respuesta, 200),
      reciboCerebro_(r), Math.round((Number(r.usd) || 0) * 1e6) / 1e6];
    reciboGuardar_(fila);
  } catch (e) { console.error('reciboCerrar_: ' + e); }
}
/* Sin teléfonos ni correos en el recibo: solo lo que hace falta para reconocer el pedido. */
function reciboLimpio_(t, max) {
  return String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[correo]').replace(/\+?\d[\d\s-]{7,}\d/g, '[número]').replace(/\s+/g, ' ').trim().slice(0, max);
}
function reciboClave_(min, i) { return 'recq_' + min + '_' + i; }
function reciboGuardar_(fila) {
  var c = CacheService.getScriptCache(), min = Math.floor(Date.now() / 60000), i0 = Math.floor(Math.random() * RECIBOS_LUGARES_), claves = [];
  for (var k = 0; k < 4; k++) claves.push(reciboClave_(min, (i0 + k) % RECIBOS_LUGARES_));
  var hay = c.getAll(claves) || {}, libre = claves.filter(function (x) { return !hay[x]; })[0];
  if (libre) c.put(libre, JSON.stringify(fila), 21600);
}
/* Cada minuto (procesarCola): los recibos de la caché, a la hoja, en orden. */
function recibosVolcar_() {
  var c = CacheService.getScriptCache(); if (c.get('recq_volcando')) return 0;
  var ahora = Math.floor(Date.now() / 60000), claves = [];
  for (var m = ahora - RECIBOS_MIN_; m <= ahora; m++) for (var i = 0; i < RECIBOS_LUGARES_; i++) claves.push(reciboClave_(m, i));
  var hay = c.getAll(claves) || {}, ks = Object.keys(hay); if (!ks.length) return 0;
  c.put('recq_volcando', '1', 50);
  try {
    c.removeAll(ks);   // primero se quitan: si otra pasada llega a la vez, no se anota dos veces
    var filas = ks.map(function (k) { try { return JSON.parse(hay[k]); } catch (e) { return null; } })
      .filter(function (f) { return Array.isArray(f) && f.length === RECIBOS_CAB_.length; })
      .sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
    if (!filas.length) return 0;
    var sh = hojaCrear_(RECIBOS_HOJA_, RECIBOS_CAB_);
    try { if (sh.getLastRow() >= 1 && !sh.getRange(1, RECIBOS_CAB_.length).getValue()) sh.getRange(1, 1, 1, RECIBOS_CAB_.length).setValues([RECIBOS_CAB_]); } catch (e) {}   // la hoja vieja recibe los títulos cerebro y usd
    sh.getRange(sh.getLastRow() + 1, 1, filas.length, RECIBOS_CAB_.length).setValues(filas);
    return filas.length;
  } finally { c.remove('recq_volcando'); }
}
/* Resumen de los últimos días: cuántos pedidos por nivel y cuánto tardaron (mediana). Para Uso o para preguntarle a Alma. */
function recibosResumen_(dias) {
  dias = Math.max(1, Math.min(60, Number(dias) || 7));
  var sh = ssAlma_().getSheetByName(RECIBOS_HOJA_); if (!sh || sh.getLastRow() < 2) return { ok: true, dias: dias, total: 0, niveles: {} };
  var n = Math.min(sh.getLastRow() - 1, 5000), filas = sh.getRange(sh.getLastRow() - n + 1, 1, n, RECIBOS_CAB_.length).getValues();
  var corte = Date.now() - dias * 86400000, por = {}, total = 0;
  filas.forEach(function (f) {
    if (new Date(f[0]).getTime() < corte) return;
    var k = String(f[3] || '?'); (por[k] = por[k] || { n: 0, ms: [], pasos: {} }).n++; total++;
    por[k].ms.push(Number(f[9]) || 0); por[k].pasos[f[4]] = (por[k].pasos[f[4]] || 0) + 1;
  });
  Object.keys(por).forEach(function (k) {
    var ms = por[k].ms.sort(function (a, b) { return a - b; });
    por[k] = { n: por[k].n, pct: Math.round(por[k].n * 100 / total), mediana_ms: ms[Math.floor(ms.length / 2)] || 0, pasos: por[k].pasos };
  });
  return { ok: true, dias: dias, total: total, niveles: por };
}
