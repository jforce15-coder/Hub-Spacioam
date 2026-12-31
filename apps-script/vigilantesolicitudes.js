/* ═══ VIGILANTE DE SOLICITUDES (Juan, 5-dic-2026) ══════════════════════════════════════════════════════════════════
   «Los demás estilos hay que irlos descubriendo: un vigilante que revise cómo se comportaron las últimas solicitudes, o
   todo el historial (las 3 000 y pico del mes), y las clasifique: búsqueda, compuesta, solicitud de información,
   funcionalidad, etc.»
   · Lee las solicitudes del administrador principal en todos sus canales (ALMA_OPERATIVO: chat del Hub y de la app,
     WhatsApp, llamadas y voz local; no Claudio ni lo que escriben las sesiones de Claude) de los últimos VIGSOL_DIAS_ días
     y el tiempo hasta la respuesta de Alma (la fila siguiente de Alma, hasta VIGSOL_TIEMPO_MAX_S_).
   · Las clasifica con el modelo barato (CFG.MODELO_CLASIFICADOR) en lotes de VIGSOL_LOTE_, con los mismos tipos de
     solicitudTipo_ (SOLICITUD_TIPOS_) más «otro» con un nombre propuesto. Es una medición del historial, no decide rutas:
     la ruta de cada solicitud la decide solo solicitudTipo_ (solicitudtipo.js).
   · Cabe en los 6 minutos de Apps Script: corre hasta su tope (VIGSOL_TOPE_MS_; con el robot, VIGSOL_TOPE_ROBOT_MS_),
     guarda por dónde iba (propiedad VIGSOL_ESTADO) y la próxima pasada de aprender() (cada hora) sigue.
   · Al terminar deja la hoja privada ALMA_TIPOS: por tipo, cuántas, %, tiempo promedio, tiempo total (dónde se pierde
     más tiempo), canales y ejemplos SIN datos personales (el modelo los escribe genéricos y aquí se tapan cifras, correos
     y nombres: vigSolLimpiar_). Si muchas no encajan (VIGSOL_NUEVO_MIN_ o más con el mismo nombre, o «otro» pasa de
     VIGSOL_OTRO_PCT_), la propuesta llega a Juan en Pendientes como del equipo de mejora continua (origen «mejora»).
   · Cuándo: solo cada domingo desde las 22 h (Guatemala), los últimos 7 días (vigSolSiToca_, desde aprender()); y al
     pedirlo por el robot (acción solicitudes_tipos { correr, dias, reiniciar }), que también cuenta las llamadas a Jev
     del mes (IA_USO). VIGSOL = 0 en las Propiedades lo apaga.
   · Check: .github/solicitud-tipo.js. */
var VIGSOL_HOJA_ = 'ALMA_TIPOS';
var VIGSOL_CAB_ = ['actualizado', 'desde', 'hasta', 'tipo', 'solicitudes', 'pct', 'tiempo_prom_s', 'tiempo_total_min', 'mas_lento', 'canales', 'ejemplos'];
var VIGSOL_LOTE_ = 40, VIGSOL_DIAS_ = 30, VIGSOL_DIAS_SEMANA_ = 7, VIGSOL_TIEMPO_MAX_S_ = 600, VIGSOL_LARGO_ = 220;
var VIGSOL_TOPE_MS_ = 90000, VIGSOL_TOPE_ROBOT_MS_ = 270000, VIGSOL_LOTE_MS_ = 15000;
var VIGSOL_NUEVO_MIN_ = 10, VIGSOL_OTRO_PCT_ = 10;
var VIGSOL_SIN_CANALES_ = ['claudio', 'claude', 'segundo_plano'];
var VIGSOL_SISTEMA_ = JSON.stringify({
  rol: 'Clasificador de solicitudes de un administrador de apartamentos de renta corta a su asistente Alma.',
  tarea: 'Pon a cada solicitud UNO de estos tipos o «otro» con un nombre corto para un tipo nuevo.',
  tipos: {
    busqueda: 'Encontrar o consultar datos en los sistemas sin cambiar nada (reservas, huéspedes, fechas, mensajes, códigos, tareas, pagos, agenda).',
    compuesta: 'Hacer algo (enviar, avisar, programar, cambiar, cancelar) con alguien o algo que primero hay que ubicar (el huésped de un apartamento, una reserva, una fecha).',
    accion: 'Hacer algo que no necesita buscar antes (enviar a alguien conocido, crear, guardar, anotar, unir, llamar, música).',
    informacion: 'Una explicación, un consejo, una opinión o cómo funciona algo, sin buscar en los sistemas.',
    charla: 'Saludo, agradecimiento, despedida, broma, respuesta corta a lo que Alma preguntó, o no es claro.'
  },
  restricciones: ['Usa «otro» solo si ninguno encaja de verdad; su nombre en 1 a 3 palabras en español (p. ej. «funcionalidad», «reporte»).',
    'Los ejemplos son genéricos: sin nombres de personas, apartamentos, números, teléfonos ni correos (p. ej. «busca la reserva de un huésped por su nombre»).'],
  formato_de_respuesta: 'Solo JSON: {"r":[{"i":1,"t":"busqueda"},{"i":2,"t":"otro","n":"reporte"}],"ejemplos":{"busqueda":"…","otro:reporte":"…"}}'
});

/* ── La pasada: sigue donde iba hasta su tope; al terminar escribe la hoja y propone. o: { tope, dias, reiniciar } ── */
function vigSolCorrer_(o) {
  o = o || {};
  var t0 = Date.now(), tope = Math.min(Number(o.tope) || VIGSOL_TOPE_MS_, 330000), P = PropertiesService.getScriptProperties();
  var e = vigSolEstado_();
  if (!e || o.reiniciar || e.listo) e = vigSolNuevo_(Number(o.dias) || VIGSOL_DIAS_);
  var adm = (adminsOp_() || []).filter(function (a) { return a.principal; })[0]; if (!adm) return { ok: false, error: 'sin principal' };
  var lista = vigSolLeer_(adm.email, e.desde, e.hasta, e.cursor), hechos = 0, error = '';
  for (var i = 0; i < lista.length; i += VIGSOL_LOTE_) {
    if (Date.now() - t0 + VIGSOL_LOTE_MS_ > tope) break;
    var lote = lista.slice(i, i + VIGSOL_LOTE_), r = vigSolClasificar_(lote);
    if (!r) { error = 'el modelo no contestó'; break; }   // no avanza: la próxima pasada lo repite
    vigSolSumar_(e, lote, r);
    e.cursor = lote[lote.length - 1].ts; hechos += lote.length;
    P.setProperty('VIGSOL_ESTADO', JSON.stringify(e).slice(0, 8800));
  }
  var falta = lista.length - hechos;
  if (!falta && !error) { e.listo = true; e.fin = new Date().toISOString(); P.setProperty('VIGSOL_ESTADO', JSON.stringify(e).slice(0, 8800)); vigSolCerrar_(adm, e); }
  return { ok: !error, error: error || undefined, clasificadas: hechos, faltan: falta, listo: !!e.listo, resumen: vigSolResumen_(e) };
}
function vigSolEstado_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('VIGSOL_ESTADO') || 'null'); } catch (e) { return null; } }
function vigSolNuevo_(dias) {
  dias = Math.max(1, Math.min(45, dias || VIGSOL_DIAS_));   // ALMA_OPERATIVO guarda 45 días (archivo.js)
  var hasta = Date.now();
  return { desde: new Date(hasta - dias * 86400000).toISOString(), hasta: new Date(hasta).toISOString(), cursor: '', n: 0, tipos: {}, nuevos: {}, inicio: new Date().toISOString(), listo: false };
}

/* Las solicitudes del principal en la ventana, después del cursor → [{ ts, canal, texto, s }] (s: segundos hasta la
   respuesta de Alma, o null). Pura sobre las filas (vigSolDeFilas_) para que el check la pruebe sin hojas. */
function vigSolLeer_(email, desde, hasta, cursor) {
  var sh = hojaOp_(), n = sh.getLastRow(); if (n < 2) return [];
  var v = sh.getRange(2, 1, n - 1, 7).getValues();   // ts, usuario, nombre, de, canal, texto, acciones
  return vigSolDeFilas_(telbSinHallado_(v.map(function (r) { return { ts: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), usuario: String(r[1]), de: String(r[3]), canal: String(r[4]), texto: String(r[5] || ''), acciones: String(r[6] || '') }; })), email, desde, hasta, cursor);   // Decisión 260 (docs/decisiones/260-alma-busca-en-tu-telefono.md)
}
function vigSolDeFilas_(filas, email, desde, hasta, cursor) {
  var d = Date.parse(desde), h = Date.parse(hasta), c = cursor ? Date.parse(cursor) : 0, out = [], abierta = null;
  filas.filter(function (f) { return f.usuario === email; }).sort(function (a, b) { return Date.parse(a.ts) - Date.parse(b.ts); }).forEach(function (f) {
    var t = Date.parse(f.ts); if (!(t >= d && t <= h)) return;
    if (f.de === 'yo') {
      abierta = null;
      if (VIGSOL_SIN_CANALES_.indexOf(f.canal) >= 0 || t <= c || rapidoNorm_(f.texto).length < 2) return;
      abierta = { ts: new Date(t).toISOString(), canal: f.canal || 'hub', texto: f.texto.replace(/\s+/g, ' ').trim().slice(0, VIGSOL_LARGO_), s: null };
      out.push(abierta);
    } else if (abierta && abierta.s === null) {
      var s = Math.round((t - Date.parse(abierta.ts)) / 1000);
      if (s >= 0 && s <= VIGSOL_TIEMPO_MAX_S_) abierta.s = s;
      abierta = null;
    }
  });
  return out;
}

/* Un lote al modelo barato → { r: [{ i, t, n? }], ejemplos } o null. */
function vigSolClasificar_(lote) {
  var user = lote.map(function (x, i) { return (i + 1) + '. [' + x.canal + '] ' + jevLimpiar_(x.texto); }).join('\n');
  var txt = '';
  try { txt = claude_(CFG.MODELO_CLASIFICADOR, 1800, VIGSOL_SISTEMA_, 'SOLICITUDES:\n' + user, 0); } catch (e) { console.error('vigSolClasificar_: ' + e); return null; }
  return vigSolLeerRespuesta_(txt, lote.length);
}
function vigSolLeerRespuesta_(txt, n) {
  var j = null; try { j = JSON.parse(String(txt || '').match(/\{[\s\S]*\}/)[0]); } catch (e) { return null; }
  if (!j || !Array.isArray(j.r)) return null;
  var r = j.r.filter(function (x) { return x && Number(x.i) >= 1 && Number(x.i) <= n; }).map(function (x) {
    var t = String(x.t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return SOLICITUD_TIPOS_.indexOf(t) >= 0 ? { i: Number(x.i), t: t } : { i: Number(x.i), t: 'otro', n: vigSolNombre_(x.n || (t !== 'otro' ? x.t : '')) };   // un nombre fuera de la lista también es un tipo nuevo
  });
  return { r: r, ejemplos: j.ejemplos && typeof j.ejemplos === 'object' ? j.ejemplos : {} };
}
function vigSolNombre_(n) { return rapidoNorm_(n).replace(/[?\d]/g, '').trim().split(' ').slice(0, 3).join(' ') || 'sin nombre'; }
/* Un ejemplo sin datos personales: sin cifras, correos, teléfonos ni nombres propios (palabras con mayúscula que no
   empiezan la frase), corto. */
function vigSolLimpiar_(t) {
  return String(t || '').replace(/[^\s@]+@[^\s@]+/g, '[correo]').replace(/\d+/g, '#').replace(/([^.!?¿¡]\s+)[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+/g, '$1[nombre]')
    .replace(/\s+/g, ' ').trim().slice(0, 120);
}
function vigSolSumar_(e, lote, r) {
  r.r.forEach(function (x) {
    var s = lote[x.i - 1]; if (!s) return;
    var k = x.t === 'otro' ? 'otro' : x.t, T = e.tipos[k] = e.tipos[k] || { n: 0, s: 0, sn: 0, c: {}, ej: [] };
    T.n++; e.n++; if (s.s != null) { T.s += s.s; T.sn++; }
    T.c[s.canal] = (T.c[s.canal] || 0) + 1;
    if (x.t === 'otro') { var N = e.nuevos[x.n] = e.nuevos[x.n] || { n: 0, ej: '' }; N.n++; }
  });
  Object.keys(r.ejemplos || {}).forEach(function (k) {
    var m = /^otro:(.+)$/.exec(k), ej = vigSolLimpiar_(r.ejemplos[k]); if (!ej) return;
    if (m) { var N = e.nuevos[vigSolNombre_(m[1])]; if (N && !N.ej) N.ej = ej; return; }
    var T = e.tipos[k]; if (T && T.ej.length < 2 && T.ej.indexOf(ej) < 0) T.ej.push(ej);
  });
  /* Que el estado quepa en una propiedad: los 12 nombres nuevos más usados. */
  var ks = Object.keys(e.nuevos).sort(function (a, b) { return e.nuevos[b].n - e.nuevos[a].n; });
  ks.slice(12).forEach(function (k) { delete e.nuevos[k]; });
}

/* → [{ tipo, solicitudes, pct, tiempo_prom_s, tiempo_total_min, canales, ejemplos }] ordenado por cantidad, y cuál pierde
   más tiempo (el que más minutos suma esperando respuesta). */
function vigSolResumen_(e) {
  var tot = e.n || 0;
  var l = Object.keys(e.tipos || {}).map(function (k) {
    var T = e.tipos[k], prom = T.sn ? Math.round(T.s / T.sn) : null;
    return { tipo: k, solicitudes: T.n, pct: tot ? Math.round(1000 * T.n / tot) / 10 : 0, tiempo_prom_s: prom, tiempo_total_min: T.sn ? Math.round(T.s / 60) : 0, canales: T.c, ejemplos: T.ej };
  }).sort(function (a, b) { return b.solicitudes - a.solicitudes; });
  var lento = l.slice().sort(function (a, b) { return b.tiempo_total_min - a.tiempo_total_min; })[0];
  var nuevos = Object.keys(e.nuevos || {}).map(function (k) { return { nombre: k, solicitudes: e.nuevos[k].n, ejemplo: e.nuevos[k].ej }; }).sort(function (a, b) { return b.solicitudes - a.solicitudes; });
  return { desde: e.desde, hasta: e.hasta, total: tot, tipos: l, mas_tiempo: lento ? lento.tipo : '', nuevos: nuevos };
}
/* Los tipos nuevos que merecen propuesta: muchos con el mismo nombre, o «otro» pasa de VIGSOL_OTRO_PCT_. */
function vigSolPropuestas_(res) {
  var otro = (res.tipos || []).filter(function (t) { return t.tipo === 'otro'; })[0], mucho = otro && otro.pct >= VIGSOL_OTRO_PCT_;
  return (res.nuevos || []).filter(function (x) { return x.solicitudes >= VIGSOL_NUEVO_MIN_ || (mucho && x.solicitudes >= 3); }).slice(0, 5);
}
function vigSolCerrar_(adm, e) {
  var res = vigSolResumen_(e), ahora = new Date().toISOString();
  try {
    var sh = hojaCrear_(VIGSOL_HOJA_, VIGSOL_CAB_);
    var filas = res.tipos.map(function (t) { return [ahora, e.desde, e.hasta, t.tipo, t.solicitudes, t.pct, t.tiempo_prom_s == null ? '' : t.tiempo_prom_s, t.tiempo_total_min, t.tipo === res.mas_tiempo ? 'sí' : '', JSON.stringify(t.canales), t.ejemplos.join(' · ')]; });
    res.nuevos.forEach(function (x) { filas.push([ahora, e.desde, e.hasta, 'nuevo: ' + x.nombre, x.solicitudes, res.total ? Math.round(1000 * x.solicitudes / res.total) / 10 : 0, '', '', '', '', x.ejemplo || '']); });
    if (filas.length) sh.getRange(sh.getLastRow() + 1, 1, filas.length, VIGSOL_CAB_.length).setValues(celdaSegura_(filas));
  } catch (err) { console.error('vigSolCerrar_ hoja: ' + err); }
  var prop = vigSolPropuestas_(res), P = PropertiesService.getScriptProperties(), ya = {};
  try { ya = JSON.parse(P.getProperty('VIGSOL_PROPUESTOS') || '{}') || {}; } catch (err) { ya = {}; }
  prop = prop.filter(function (x) { return !(ya[x.nombre] && Date.now() - ya[x.nombre] < 30 * 86400000); });   // la misma propuesta, una vez al mes
  if (!prop.length) return;
  var url = ''; try { var hs = ssAlma_().getSheetByName(VIGSOL_HOJA_); url = ssAlma_().getUrl() + '#gid=' + hs.getSheetId(); } catch (err) {}
  try {
    pendCrear_(adm, { tipo: 'atencion', area: 'proposito', proyecto: 'Mejora continua', titulo: 'Tipos de solicitud nuevos',
      resumen: 'El vigilante de solicitudes vio ' + res.total + ' solicitudes y propone ' + (prop.length === 1 ? 'un tipo nuevo' : prop.length + ' tipos nuevos') + ' con su propio comportamiento: ' +
        prop.map(function (x) { return '«' + x.nombre + '» (' + x.solicitudes + (x.ejemplo ? ', p. ej. ' + x.ejemplo : '') + ')'; }).join(' · ') + '. Más tiempo se pierde en: ' + (res.mas_tiempo || '—') + '.',
      acciones: url ? [{ texto: 'Ver ALMA_TIPOS', url: url }] : [], importancia: 2 }, { origen: 'mejora', push: false });
    prop.forEach(function (x) { ya[x.nombre] = Date.now(); });
    P.setProperty('VIGSOL_PROPUESTOS', JSON.stringify(ya).slice(0, 4000));
  } catch (err) { console.error('vigSolCerrar_ propuesta: ' + err); }
}

/* Desde aprender() (cada hora): si hay una pasada a medias, la sigue; los domingos desde las 22 h empieza la de la semana. */
function vigSolSiToca_() {
  var P = PropertiesService.getScriptProperties(); if (P.getProperty('VIGSOL') === '0') return;
  var e = vigSolEstado_();
  if (e && !e.listo) { vigSolCorrer_({ tope: VIGSOL_TOPE_MS_ }); return; }
  var ahora = new Date();
  if (Utilities.formatDate(ahora, CFG.TZ, 'u') !== '7' || +Utilities.formatDate(ahora, CFG.TZ, 'H') < 22) return;
  var hoy = Utilities.formatDate(ahora, CFG.TZ, 'yyyy-MM-dd'); if (P.getProperty('VIGSOL_DIA') === hoy) return;
  P.setProperty('VIGSOL_DIA', hoy);
  vigSolCorrer_({ tope: VIGSOL_TOPE_MS_, dias: VIGSOL_DIAS_SEMANA_, reiniciar: true });
}

/* Robot solicitudes_tipos { correr?, dias?, reiniciar? }: el resumen (y la pasada si correr) y las llamadas a Jev del mes
   por función (IA_USO), solo números y ejemplos sin datos personales. */
function vigSolRobot_(b) {
  b = b || {};
  var out = b.correr ? vigSolCorrer_({ tope: VIGSOL_TOPE_ROBOT_MS_, dias: b.dias, reiniciar: !!b.reiniciar }) : { ok: true, resumen: vigSolEstado_() ? vigSolResumen_(vigSolEstado_()) : null };
  var e = vigSolEstado_(); out.estado = e ? { listo: !!e.listo, inicio: e.inicio, fin: e.fin || '', cursor: e.cursor, clasificadas: e.n } : null;
  try { out.jev = vigSolJevUso_(); } catch (err) { out.jev = { error: String(err).slice(0, 120) }; }
  out.jev_llave = !!jevKey_();   // solo sí o no; la llave nunca sale
  return out;
}
/* Las llamadas a Jev del mes en IA_USO, por función: { mes, total, funciones: { nombre: { n, ok, ultima } } }. */
function vigSolJevUso_() {
  var mes = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM'), o = { mes: mes, total: 0, funciones: {} };
  var sh = ssAlma_().getSheetByName('IA_USO'); if (!sh || sh.getLastRow() < 2) return o;
  var n = sh.getLastRow(), ini = Math.max(2, n - 60000);
  sh.getRange(ini, 1, n - ini + 1, USO_CAB_.length).getValues().forEach(function (v) {
    if (!/^jev/i.test(String(v[5] || ''))) return;
    var t = v[0] instanceof Date ? v[0] : new Date(v[0]); if (Utilities.formatDate(t, CFG.TZ, 'yyyy-MM') !== mes) return;
    var f = String(v[2] || 'Otro'), F = o.funciones[f] = o.funciones[f] || { n: 0, ok: 0, ultima: '' };
    F.n++; o.total++; if (String(v[12]) !== 'no') F.ok++; F.ultima = t.toISOString();
  });
  return o;
}
