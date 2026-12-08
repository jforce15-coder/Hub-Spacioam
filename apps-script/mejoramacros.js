/* Mejora continua de las Macros (specs/2026-12-08-mejora-continua; Juan, 8-dic-2026: «optimizar continuamente todos los
   skills y todos los macros: menos pasos, nada de tareas innecesarias, más directo»). Es parte del Equipo de ahorro y
   mejora continua. Aquí vive lo que llega de la app de Alma:
    · T2 · macroGuardada { forma }: al guardar una Macro o una Guía de pasos, la app manda SOLO su forma (sitio, la ruta de
      la lista, filtro, toques, datos, cuidados y la lección en toques). Queda en la hoja privada ALMA_MACROS con estado
      «nueva». Si llega igual, no se toca; si cambió, vuelve a «nueva».
    · T3 · macroCorrida { recibo }: cada corrida deja su recibo de corrida (cuántas páginas, completas, incompletas, no
      abrieron, cuántas veces esperó a Juan, cuánto tardó y cómo terminó) en la hoja privada ALMA_CORRIDAS (90 días) y la
      última queda en la fila de su Macro.
   Solo el administrador principal. Nunca se guardan montos, direcciones, correos, enlaces con su consulta, lo escrito ni lo
   leído de las páginas: la app ya lo quita (MacroReglas.paraHub y reciboCorrida) y aquí se vuelve a quitar (mcLimpio_).
   Robot: macros_mejora { accion: lista } (las Macros con sus pasos, estado y última corrida). */
var MC_HOJA_ = 'ALMA_MACROS';
var MC_CAB_ = ['id', 'creada', 'nombre', 'sitio', 'tipo', 'forma', 'leccion', 'pasos_antes', 'que_logra', 'forma_directa', 'pasos_despues',
  'por_que', 'estado', 'prueba', 'corrida_original', 'corrida_directa', 'actualizado'];
var MC_CORRIDAS_ = 'ALMA_CORRIDAS';
var MC_CORR_CAB_ = ['ts', 'tipo', 'nombre', 'version', 'pasos', 'paginas', 'total', 'completas', 'incompletas', 'no_abrio', 'espero_juan', 'ms', 'fin', 'nota'];
var MC_CORR_DIAS_ = 90;
var MC_FINES_ = ['terminó', 'paró', 'falló'];

function mcLlano_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }

/* Lo que nunca sale de la app ni se guarda: correos, montos y números largos (pedidos, teléfonos, tarjetas, fechas).
   Con `nombres`, también dos o más palabras seguidas con mayúscula («Ana Prueba»): en lo que Juan tocó puede ir una persona. */
function mcLimpio_(t, max, nombres) {
  var s = String(t == null ? '' : t)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '(correo)')
    .replace(/(?:\bGTQ|\bUSD|\bQ|US\$|\$|€)\s?\.?\s?\d[\d.,]*/gi, '(monto)')
    .replace(/(?:\d[ .\/-]?){4,}\d/g, '#');
  if (nombres) s = s.replace(/(^|[^A-Za-zÀ-ÿ])[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]+(?:\s+[A-ZÁÉÍÓÚÑÜ][a-záéíóúñü]+)+(?![A-Za-zÀ-ÿ])/g, '$1(nombre)');
  return s.replace(/\s+/g, ' ').trim().slice(0, max || 120);
}
/* Un enlace → solo su ruta, sin el sitio, la consulta ni el fragmento, y sin números largos («/order-details»). */
function mcRuta_(u) {
  var s = String(u == null ? '' : u).trim();
  var m = s.match(/^[a-z][a-z0-9+.-]*:\/\/[^\/?#]*([^?#]*)/i);
  var ruta = m ? m[1] : s.split(/[?#]/)[0];
  return mcLimpio_(ruta || '/', 120);
}
/* Un paso de la lección: los enlaces que trae («abre https://…?orderId=…») quedan como su ruta. */
function mcPaso_(p) { return mcLimpio_(String(p == null ? '' : p).replace(/https?:\/\/[^\s)»]+/gi, function (u) { return mcRuta_(u); }), 140, true); }

function mcId_(nombre, sitio) { return (mcLlano_(nombre) + '·' + mcLlano_(sitio)).slice(0, 120); }

/* La forma que manda la app, recortada y limpia. Lo que no está aquí no se guarda (ni urls, ni hallazgos, ni textos). */
function mcForma_(f) {
  f = f && typeof f === 'object' ? f : {};
  var lista = function (x, n, max, nom) { return (Array.isArray(x) ? x : []).slice(0, n).map(function (v) { return mcLimpio_(v, max, nom); }).filter(Boolean); };
  var sitio = mcLlano_(f.sitio).replace(/^(www\.|m\.|mobile\.)/, '').replace(/[^a-z0-9.-]/g, '').slice(0, 80);
  var guia = f.tipo === 'guia' || f.tipo === 'guía';
  return {
    nombre: mcLimpio_(f.nombre, 60), sitio: sitio, tipo: guia ? 'guia' : 'recorrido',
    lista: f.lista ? mcRuta_(f.lista) : '', filtro: mcLimpio_(f.filtro, 60),
    tarjeta: f.tarjeta == null ? null : mcLimpio_(f.tarjeta, 60),
    toques: lista(f.toques, 3, 60, true),
    datos: (Array.isArray(f.datos) ? f.datos : []).slice(0, 8).map(function (c) { return { nombre: mcLimpio_(c && c.nombre, 30), etiqueta: mcLimpio_(c && c.etiqueta, 60) }; })
      .filter(function (c) { return c.nombre; }),
    cuidados: mcLimpio_(f.cuidados, 200, true),
    pasos: (Array.isArray(f.pasos) ? f.pasos : []).slice(0, 40).map(mcPaso_).filter(Boolean)
  };
}
/* Cuántos pasos tiene la Macro como Juan la enseñó: los de la lección o, sin lección, abrir la lista más los toques por página. */
function mcPasos_(f) { return f.pasos.length || (1 + f.toques.length); }

function mcHoja_() { return hojaCrear_(MC_HOJA_, MC_CAB_); }
function mcFilas_(sh) {
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, MC_CAB_.length).getValues();
}
function mcPrincipal_(ses) {
  var adm = chatSesAdm_(ses); if (!adm) return { error: 'session' };
  if (!esAdminPrincipal_(adm)) return { error: 'Solo el administrador principal.' };
  return { adm: adm };
}

/* T2 · La Macro guardada llega al Hub: solo su forma. */
function macroGuardada_(ses, b) {
  var q = mcPrincipal_(ses); if (q.error) return { ok: false, error: q.error };
  var f = mcForma_(b && b.forma);
  if (!f.nombre || !f.sitio) return { ok: false, error: 'La Macro no trae nombre o sitio.' };
  var id = mcId_(f.nombre, f.sitio), pasos = f.pasos, forma = {};
  Object.keys(f).forEach(function (k) { if (k !== 'pasos') forma[k] = f[k]; });
  var formaTxt = JSON.stringify(forma), leccionTxt = JSON.stringify(pasos), ahora = new Date().toISOString();
  var sh = mcHoja_(), v = mcFilas_(sh), col = {};
  MC_CAB_.forEach(function (c, i) { col[c] = i; });
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][col.id]) !== id) continue;
    if (String(v[i][col.forma]) === formaTxt && String(v[i][col.leccion]) === leccionTxt) return { ok: true, id: id, estado: String(v[i][col.estado]), nueva: false };
    var fila = v[i].slice();
    fila[col.nombre] = f.nombre; fila[col.tipo] = f.tipo; fila[col.forma] = formaTxt; fila[col.leccion] = leccionTxt; fila[col.pasos_antes] = mcPasos_(f);
    ['que_logra', 'forma_directa', 'pasos_despues', 'por_que', 'prueba', 'corrida_directa'].forEach(function (k) { fila[col[k]] = ''; });
    fila[col.estado] = 'nueva'; fila[col.actualizado] = ahora;
    sh.getRange(i + 2, 1, 1, MC_CAB_.length).setValues([fila]);
    return { ok: true, id: id, estado: 'nueva', nueva: true, pasos: mcPasos_(f) };
  }
  var nueva = MC_CAB_.map(function () { return ''; });
  nueva[col.id] = id; nueva[col.creada] = ahora; nueva[col.nombre] = f.nombre; nueva[col.sitio] = f.sitio; nueva[col.tipo] = f.tipo;
  nueva[col.forma] = formaTxt; nueva[col.leccion] = leccionTxt; nueva[col.pasos_antes] = mcPasos_(f); nueva[col.estado] = 'nueva'; nueva[col.actualizado] = ahora;
  sh.appendRow(nueva);
  return { ok: true, id: id, estado: 'nueva', nueva: true, pasos: mcPasos_(f) };
}

/* T3 · El recibo de corrida: solo conteos, el tiempo y cómo terminó. */
function mcRecibo_(r) {
  r = r && typeof r === 'object' ? r : {};
  var n = function (x, tope) { x = Math.round(Number(x)); return isFinite(x) && x > 0 ? Math.min(x, tope || 100000) : 0; };
  var fin = MC_FINES_.indexOf(String(r.fin)) >= 0 ? String(r.fin) : 'falló';
  return { nombre: mcLimpio_(r.nombre, 60), sitio: mcLlano_(r.sitio).replace(/^(www\.|m\.|mobile\.)/, '').replace(/[^a-z0-9.-]/g, '').slice(0, 80),
    version: r.version === 'directa' ? 'directa' : 'original', pasos: n(r.pasos, 200), paginas: n(r.paginas, 1000), total: n(r.total, 1000),
    completas: n(r.completas, 1000), incompletas: n(r.incompletas, 1000), no_abrio: n(r.noAbrio != null ? r.noAbrio : r.no_abrio, 1000),
    espero_juan: n(r.esperoJuan != null ? r.esperoJuan : r.espero_juan, 1000), ms: n(r.ms, 86400000), fin: fin,
    nota: r.modo === 'tarjetas' ? 'tarjetas' : r.modo === 'enlaces' ? 'enlaces' : '' };
}
/* «última corrida: 24 de 24, 0 incompletas» (y lo que no abrió, las esperas y si no terminó). */
function mcLineaCorrida_(c) {
  if (!c) return '';
  var t = 'última corrida: ' + c.paginas + ' de ' + (c.total || c.paginas) + ', ' + c.incompletas + (c.incompletas === 1 ? ' incompleta' : ' incompletas');
  if (c.no_abrio) t += ', ' + c.no_abrio + ' no abrieron';
  if (c.espero_juan) t += ', esperó a Juan ' + c.espero_juan + (c.espero_juan === 1 ? ' vez' : ' veces');
  if (c.fin !== 'terminó') t += ' · ' + c.fin;
  return t;
}
function macroCorrida_(ses, b) {
  var q = mcPrincipal_(ses); if (q.error) return { ok: false, error: q.error };
  var r = mcRecibo_(b && b.recibo);
  if (!r.nombre || !r.sitio) return { ok: false, error: 'El recibo no trae nombre o sitio.' };
  var id = mcId_(r.nombre, r.sitio), ts = new Date().toISOString();
  hojaCrear_(MC_CORRIDAS_, MC_CORR_CAB_).appendRow([ts, 'macro', id, r.version, r.pasos, r.paginas, r.total, r.completas, r.incompletas, r.no_abrio,
    r.espero_juan, r.ms, r.fin, r.nota]);
  var resumen = { ts: ts, pasos: r.pasos, paginas: r.paginas, total: r.total, completas: r.completas, incompletas: r.incompletas, no_abrio: r.no_abrio,
    espero_juan: r.espero_juan, ms: r.ms, fin: r.fin };
  var sh = mcHoja_(), v = mcFilas_(sh), cId = MC_CAB_.indexOf('id'), cCorr = MC_CAB_.indexOf(r.version === 'directa' ? 'corrida_directa' : 'corrida_original');
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][cId]) !== id) continue;
    sh.getRange(i + 2, cCorr + 1, 1, 1).setValues([[JSON.stringify(resumen)]]);
    sh.getRange(i + 2, MC_CAB_.indexOf('actualizado') + 1, 1, 1).setValues([[ts]]);
    break;
  }
  return { ok: true, id: id, linea: mcLineaCorrida_(resumen) };
}

/* Las corridas de más de 90 días se borran (en la limpieza diaria). Las filas van en orden de llegada. */
function mcCorridasPodar_() {
  var sh = ssAlma_().getSheetByName(MC_CORRIDAS_);
  if (!sh || sh.getLastRow() < 2) return 0;
  var lim = Date.now() - MC_CORR_DIAS_ * 86400000, ts = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues(), k = 0;
  while (k < ts.length) { var d = new Date(ts[k][0]); if (isNaN(d.getTime()) || d.getTime() >= lim) break; k++; }
  if (k) sh.deleteRows(2, k);
  return k;
}

/* Robot macros_mejora { accion: lista } → las Macros que llegaron, con sus pasos, su estado y su última corrida. */
function macrosMejoraRobot_(b) {
  var accion = String(b && b.accion || 'lista');
  if (accion !== 'lista') return { ok: false, error: 'accion: por ahora solo «lista» (analizar y seco llegan con la versión directa, T4 y T7).' };
  var sh = ssAlma_().getSheetByName(MC_HOJA_), v = mcFilas_(sh), col = {};
  MC_CAB_.forEach(function (c, i) { col[c] = i; });
  var json = function (x, d) { try { return x === '' || x == null ? d : JSON.parse(String(x)); } catch (e) { return d; } };
  return { ok: true, macros: v.map(function (r) {
    var corr = json(r[col.corrida_original], null), dir = json(r[col.corrida_directa], null);
    return { id: String(r[col.id]), nombre: String(r[col.nombre]), sitio: String(r[col.sitio]), tipo: String(r[col.tipo]), estado: String(r[col.estado]),
      pasos_antes: Number(r[col.pasos_antes]) || 0, pasos_despues: Number(r[col.pasos_despues]) || 0, forma: json(r[col.forma], {}), pasos: json(r[col.leccion], []),
      ultima_corrida: mcLineaCorrida_(corr), ultima_corrida_directa: mcLineaCorrida_(dir), actualizado: String(r[col.actualizado]) };
  }) };
}
