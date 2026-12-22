/* ═══ LO QUE PIENSO (Juan, 4-dic-2026) ═════════════════════════════════════════════════════════════════════════════
   La pantalla «Lo que pienso» de la app de Alma (js/alma-piensa.js) se abre con la nubecita «Escucha lo que pienso» que
   asoma arriba de la roca, o tocando un pedido en órbita. Juan, 4-dic-2026: «lo primero que deberíamos de haber es todos
   los procesos que están en proceso y los que ya tienen un resultado […] que aparezca ahí fácilmente como un ítem, al
   hacer clic, aparece toda la información, sólo la información […] no quiero que pongamos audio a menos que el usuario
   selecciona que quiero escucharlo».
   Una sola acción de sesión, `pedidoPensamientos`, solo del administrador principal y solo de sus propios pedidos:
   · sin id → { ok, procesos: [{ id, nombre, quien, estado, paso, desde, fin, resultado }] }: la librería de las órbitas
     (Juan, 8-dic-2026: «las últimas 5 en proceso, las más recientes, y las últimas 3 ejecutadas»): los PIENSA_CURSO_ más
     recientes que siguen en curso y los PIENSA_HECHOS_ últimos terminados. El límite va aquí, no solo en la pantalla.
   · con id → { ok, id, quien, nombre, resumen, paso, desde, fin, en_curso, pidio, resultado, falta, prs, pensamientos }:
     todo lo que se sabe de ese pedido. `pasos`: los títulos de sus últimos PIENSA_PASOS_ pasos, en orden; el último es el
     que está en curso (Juan, 8-dic-2026: «un resumen de títulos de los background tasks … describe los últimos 5 y se
     queda en el último que está en proceso»). Los narra la pantalla (narracion en js/alma-piensa.js). `linea`: el resumen
     de sus últimos 5 pasos con a quién y a qué hora, siempre a la vista (pasosDePedido_, pasosresumen.js).
   · con id y pregunta → { ok, respuesta }: «Conversar», hablarlo ahí mismo sin salir de la pantalla. Contesta quien lo
     hace (Alma o Claudio) con el modelo redactor, solo con lo que se sabe de ese pedido; no hace nada ni promete nada.
   · con id y una orden de cerrar (piensaOrdenCerrar_: «Descartar. Ya se resolvió», «ciérralo», «cancélalo») → se hace de
     verdad (piensaCerrar_): el pedido sale de la órbita y la respuesta lo confirma { ok, cerrado: true, respuesta }. Antes
     contestaba «Gracias» y el pedido seguía abierto en desarrollo días (8-dic-2026).
   Antes (#539) el detalle de la órbita solo lo leía Alma; desde el 4-dic-2026 Juan lo ve también escrito, porque es suyo.
   Nunca los pedidos de otra persona ni de un administrador que no es el principal. */

var PIENSA_CURSO_ = 5, PIENSA_HECHOS_ = 3, PIENSA_PASOS_ = 5;

function piensaApi_(ses, b) {
  var adm = vozWebAdmin_(ses);
  if (!adm || !adm.email) return { ok: false, error: 'usuario' };
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'solo_principal' };
  var todos = piensaTodos_(adm);
  if (!b || !b.id) return { ok: true, procesos: piensaLibreria_(todos).map(piensaFila_), ahora: Date.now() };
  var x = todos.filter(function (p) { return String(p.id) === String(b.id); })[0];
  if (!x) return { ok: false, error: 'no_esta' };
  if (b.pregunta && piensaOrdenCerrar_(b.pregunta)) return piensaCerrar_(adm, x);
  var det = piensaDetalle_(adm, x);
  if (b.pregunta) return piensaResponder_(det, b.pregunta, b.antes);
  return det;
}

/* La librería de las órbitas: los más recientes en curso y los últimos terminados (con o sin falla). */
function piensaLibreria_(todos) {
  var curso = todos.filter(function (p) { return p.estado === 'en_curso'; }).sort(function (a, b) { return (b.desde || 0) - (a.desde || 0); });
  var hechos = todos.filter(function (p) { return p.estado !== 'en_curso'; }).sort(function (a, b) { return (b.fin || b.desde || 0) - (a.fin || a.desde || 0); });
  return curso.slice(0, PIENSA_CURSO_).concat(hechos.slice(0, PIENSA_HECHOS_));
}

/* ¿Juan da la orden de cerrar el pedido? Solo una orden clara: una pregunta («¿lo cerraste?») o una negación («no lo
   canceles todavía») nunca cierra; tampoco una palabra suelta que no es orden («el cierre de mes»). */
function piensaOrdenCerrar_(t) {
  var crudo = String(t || ''); if (/[?¿]/.test(crudo)) return false;
  var s = ' ' + crudo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  if (/ (no|nunca|todavia no|aun no) (lo |la |le |me )?(descart|cancel|cierr|cerr|borr|olvid)/.test(s)) return false;
  return / (descarta|descartalo|descartala|descartar|descartarlo|cancela|cancelalo|cancelala|cancelar|cancelarlo|cierra|cierralo|cierrala|cerrar|cerrarlo|cerrarla|olvidalo|borralo|borrala) /.test(s) ||
    / ya (se )?(resolvio|resolvi|lo resolvi|esta resuelto|quedo resuelto|no hace falta|no es necesario|no lo necesito) /.test(s) ||
    / dalo por (cerrado|resuelto|terminado|hecho) /.test(s);
}

/* Cerrar de verdad (solo el principal y solo lo suyo: piensaApi_ ya lo revisó y x salió de sus propios pedidos).
   · De Claudio: su escalación queda «descartada» (escalarDescartar_, el único camino: escalar.js ya no la une ni la
     entrega) y su microproyecto se cierra (microCerrar_, que también descarta su escalación); orbitaDesarrollo_ ya no
     muestra ninguno de los dos.
   · De Alma (ob…): sale de su lista de la órbita (orbitaCambiar_). */
var PIENSA_MOTIVO_ = 'Juan lo cerró en Lo que pienso';
function piensaCerrar_(adm, x) {
  var hecho = false, nombre = piensaFila_(x).nombre, quien = piensaQuien_(x);
  if (x.fuente === 'desarrollo') {
    if (/^es/.test(String(x.id))) { try { if (escalarDescartar_(String(x.id), PIENSA_MOTIVO_, true)) hecho = true; } catch (er) { console.error('piensaCerrar_ escalar: ' + er); } }
    if (x.mid) { try { var r = microCerrar_(x.mid, PIENSA_MOTIVO_); if (r && r.ok) hecho = true; } catch (er) { console.error('piensaCerrar_ micro: ' + er); } }
    try { CacheService.getScriptCache().remove(orbitaClave_(adm.email) + '_d'); } catch (er) {}
  } else {
    hecho = !!orbitaCambiar_(adm.email, function (l) {
      for (var i = l.length - 1; i >= 0; i--) if (String(l[i].id) === String(x.id)) { l.splice(i, 1); return true; }
      return false;
    });
  }
  if (!hecho) return { ok: false, error: 'No pude cerrarlo ahora. Inténtalo otra vez.' };
  return { ok: true, cerrado: true, quien: quien, respuesta: 'Listo, lo cerré: «' + nombre + '» ya no está en proceso.' };
}

var PIENSA_SYS_ = 'Eres {quien}, de Spacio AM. Juan te pregunta por un pedido que estás haciendo o que ya hiciste. Contesta en español, ' +
  'como si hablaras (lo va a oír en voz alta): 1 a 3 oraciones cortas, simples, en primera persona, sin listas, sin enlaces ni ' +
  'números de PR. Usa SOLO los datos del pedido; si algo no está ahí, di que no lo sabes todavía. No hagas nada ni prometas ' +
  'hacer nada: aquí solo se conversa. Si Juan pide un cambio, dile que lo pida por el chat o a Alma y que tú lo verás ahí.';
function piensaResponder_(det, pregunta, antes) {
  var q = String(pregunta || '').trim().slice(0, 500); if (!q) return { ok: false, error: 'pregunta' };
  var quien = det.quien === 'claudio' ? 'Claudio' : 'Alma';
  var datos = { pedido: det.nombre, lo_que_pidio: det.pidio, estado: det.estado, paso: det.paso, lo_que_hice: (det.pensamientos || []).map(function (p) { return p.texto; }),
    resultado: det.resultado, que_falta: det.falta };
  var hilo = (Array.isArray(antes) ? antes : []).slice(-6).map(function (m) { return (m && m.de === 'yo' ? 'Juan: ' : quien + ': ') + String(m && m.texto || '').slice(0, 400); }).join('\n');
  var t = '';
  try { t = claude_(CFG.MODELO_REDACTOR, 300, PIENSA_SYS_.replace('{quien}', quien), 'DATOS DEL PEDIDO:\n' + JSON.stringify(datos) + (hilo ? '\n\nLO QUE YA HABLAMOS:\n' + hilo : '') + '\n\nJUAN PREGUNTA: ' + q, 0.4); }
  catch (e) { console.error('piensaResponder_: ' + e); }
  t = String(t || '').trim();
  return t ? { ok: true, respuesta: t.slice(0, 800) } : { ok: false, error: 'No pude contestar ahora. Inténtalo otra vez.' };
}

/* Los pedidos de la órbita con la ventana larga: primero lo que sigue en curso, luego lo más nuevo. */
function piensaTodos_(adm) {
  var l = [];
  try { l = orbitaLeer_(adm.email, true).concat(orbitaDesarrollo_(adm, true)); } catch (e) { console.error('piensa: ' + e); }
  var orden = { en_curso: 0, fallo: 1, listo: 2 };
  return l.sort(function (a, b) { return ((orden[a.estado] || 0) - (orden[b.estado] || 0)) || ((b.fin || b.desde || 0) - (a.fin || a.desde || 0)); });
}

function piensaQuien_(x) { return x && x.fuente === 'desarrollo' ? 'claudio' : 'alma'; }

function piensaFila_(x) {
  var o = { id: String(x.id), nombre: orbitaLimpio_(x.nombre || '').slice(0, 60) || 'Pedido', quien: piensaQuien_(x), estado: x.estado,
    paso: orbitaLimpio_(x.paso || '').slice(0, 40), desde: Number(x.desde) || 0 };
  if (x.estado !== 'en_curso') o.fin = Number(x.fin) || 0;
  if (x.resultado) o.resultado = String(x.resultado).slice(0, 160);
  return o;
}

function piensaDetalle_(adm, x) {
  var e = (orbitaExplicar_(adm, String(x.id)).pedidos || [])[0] || {};
  var quien = piensaQuien_(x), cl = e.claude || {};
  var pasos = (e.pasos_que_dio || []).map(piensaYo_).filter(Boolean).map(function (t) { return { texto: t }; });
  (e.lo_que_hizo || []).forEach(function (h) { pasos.push({ texto: h }); });
  if (cl.claude_respondio) pasos.push({ texto: String(cl.claude_respondio) });
  if (cl.pregunta) pasos.push({ texto: 'Te pregunto: ' + cl.pregunta });
  if (e.lo_que_respondio) pasos.push({ texto: String(e.lo_que_respondio) });
  if (e.por_que_fallo) pasos.push({ texto: 'No pude terminar: ' + e.por_que_fallo });
  var resumen = e.lo_que_respondio || cl.claude_respondio || (e.paso ? 'Voy en «' + String(e.paso).toLowerCase() + '».' : '');
  return { ok: true, id: String(x.id), quien: quien, nombre: piensaFila_(x).nombre, resumen: String(resumen || '').slice(0, 400),
    paso: e.paso || x.paso || '', desde: Number(x.desde) || 0, fin: Number(x.fin) || 0, en_curso: x.estado === 'en_curso',
    estado: e.estado || '', pidio: String(e.que_pidio || '').slice(0, 600), resultado: String(e.lo_que_respondio || cl.claude_respondio || '').slice(0, 1200),
    falta: e.que_falta || '', prs: (e.prs || []).slice(0, 3), pr: cl.pr || '', pensamientos: pasos.slice(-10),
    pasos: piensaPasos_(x).map(function (t) { return { titulo: t }; }),
    linea: typeof pasosDePedido_ === 'function' ? pasosDePedido_(x) : null };   // el resumen siempre a la vista (pasosresumen.js, Decisión 147)
}

/* Los títulos de sus últimos pasos, en orden (para narrarlos). De Alma: los que guardó la órbita (orbitaPaso_). De
   Claudio: las etapas del desarrollo hasta la de ahora. Los de relleno («Actualizando», «Listo», «No se pudo») no cuentan:
   el final lo dice la pantalla. */
var PIENSA_ETAPAS_ = [['pedido', 'Leyendo lo que pediste'], ['pedido', 'Programando el cambio'], ['por_unir', 'Uniendo el cambio'],
  ['publicando', 'Publicando'], ['entregando', 'Entregándotelo']];
function piensaPasos_(x) {
  var l = [];
  if (x.fuente === 'desarrollo') {
    var d = x.det || {}, et = String(d.etapa || 'pedido'), orden = ['pedido', 'por_unir', 'publicando', 'publicado', 'entregando', 'entregada'];
    var hasta = orden.indexOf(et); if (hasta < 0) hasta = 0; if (et === 'publicado') hasta = orden.indexOf('entregando');
    PIENSA_ETAPAS_.forEach(function (k) { if (orden.indexOf(k[0]) <= hasta) l.push(k[1]); });
    if (!d.etapa && x.paso && !/^(en desarrollo|listo|unido|no se pudo)$/i.test(x.paso)) l.push(String(x.paso));
  } else {
    l = (x.pasos || []).slice();
    if (x.paso && l[l.length - 1] !== x.paso) l.push(String(x.paso));
  }
  return l.map(function (t) { return orbitaLimpio_(t).slice(0, 40); })
    .filter(function (t) { return t && !/^(listo|actualizando|no se pudo)$/i.test(t); }).slice(-PIENSA_PASOS_);
}

/* Un paso de la órbita («Buscando en el correo») dicho como pensamiento; «Listo» y los de relleno no cuentan. */
function piensaYo_(paso) {
  var p = String(paso || '').trim(); if (!p || /^(listo|actualizando|no se pudo)$/i.test(p)) return '';
  return 'Estoy ' + p.charAt(0).toLowerCase() + p.slice(1) + '…';
}
