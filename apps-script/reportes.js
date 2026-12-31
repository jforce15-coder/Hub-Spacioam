/* ═══ REPORTES (Juan, 7-dic-2026: «una nueva pestaña que se llame reportes […] todos los reportes que hayamos pedido. Hay
   reportes recurrentes y hay reportes únicos que se pueden hacer recurrentes […] clasificados por proyecto y su tema») ═══
   La pestaña Centro de mando › Reportes (js/sa-nav.js, pvReportes) junta todos los reportes, agrupados por proyecto › tema
   (p. ej. Alma app › Voz). Spec: specs/2026-12-07-pestana-reportes/.
   · Los de siempre (REP_FIJOS_): Gasto de Alma, Cupos de Google e IA y Calidad de las llamadas (cada lunes; sus semanas
     salen de ALMA_REPORTES, reporte_llamadas.js). Antes se abrían desde Ajustes → Gasto de Alma; Juan (7-dic-2026):
     «Tenemos varios reportes en el área de settings que yo creo que podríamos moverlos de ahí y pasarlos para esta nueva
     sección». En Ajustes queda solo la fila que dice que ahora están aquí.
   · El Reporte de la operación (Spacio AM › Operación: el de ayer cada día y el del mes el día 1; reporteoperacion.js) también
     es de siempre, pero sus entregas viven en su fila de la hoja (hoja: true) porque lo arma el Hub con código.
   · Los demás viven en la hoja ALMA_REPORTES_LISTA del libro privado (nunca en el repo): cada uno con su proyecto, tema, si
     es recurrente y cada cuánto, el pedido con que Alma lo vuelve a armar y sus entregas. Cada entrega es una página de
     ALMA_PAGINAS (paginaexplicativa.js) que NO vence (REP_NUNCA_): los reportes se guardan para siempre (Juan, 7-dic-2026).
   · Cómo entra uno: Alma, con explicar_en_pagina y su campo reporte («Proyecto › Tema», agente.js); una sesión de Claude,
     con el robot reporte_guardar (el HTML ya armado); la voz híbrida (vozhibrida.js) cuando deja su reporte.
   · Volverlo recurrente: «Hacerlo recurrente» (acción reporteRecurrente) con diaria, semanal o mensual. Los arma Alma (Juan,
     7-dic-2026): cada hora (aprender) el que toca va a la cola de segundo plano (iaColaPoner_, ia.js) con su mismo pedido; Alma
     lo arma con los datos de ese día (explicar_en_pagina con el id del reporte) y su tarjeta llega al Centro de mando.
   · Solo el administrador principal (tienen cifras del negocio), como Mapas y el reporte del mes.
   Check con dobles: .github/reportes.js. */
var REP_CAB_ = ['id', 'creado', 'titulo', 'proyecto', 'tema', 'tipo', 'frecuencia', 'proxima', 'pedido', 'origen', 'entregas', 'estado'];
var REP_HOJA_ = 'ALMA_REPORTES_LISTA';
var REP_NUNCA_ = '9999-12-31T00:00:00.000Z';   // el «vence» de una página que es un reporte: no vence
var REP_HORA_ = 7;                              // a qué hora (Guatemala) Alma arma los recurrentes del día
var REP_FRECUENCIAS_ = { diaria: { n: 'cada día', dias: 1 }, semanal: { n: 'cada semana', dias: 7 }, mensual: { n: 'cada mes', meses: 1 } };
var REP_FIJOS_ = [
  /* Alma en vivo (Juan, 27-dic-2026: «dashboards dinámicos […] el usuario tiene que tener un componente gráfico»): un Reporte vivo
     (js/reporte-vivo.js), y con él Pendientes, Pruebas y Proyectos juntos. Decisión 228 (docs/decisiones/228-reporte-vivo.md) */
  { id: 'vivo', titulo: 'Alma en vivo', proyecto: 'Alma app', tema: 'General', cada: 'al momento', abrir: 'vivo.html', linea: 'Mueve el tiempo con el dedo: gasto, respuesta, fallas, cambios y lo pendiente' },
  { id: 'gasto', titulo: 'Gasto de Alma', proyecto: 'Alma app', tema: 'Gasto', cada: 'al día; el del mes, el día 1', abrir: 'gasto.html', linea: 'Cuánto cuesta Alma al mes y en qué se va' },
  { id: 'cupos', titulo: 'Cupos de Google e IA', proyecto: 'Alma app', tema: 'Gasto', cada: 'al momento, por hora', abrir: 'uso.html', linea: 'Cuánto queda del cupo de hoy y qué lo gasta' },
  { id: 'llamadas', titulo: 'Calidad de las llamadas', proyecto: 'Alma app', tema: 'Voz', cada: 'cada lunes', abrir: 'reporte.html', linea: 'Cómo salieron las llamadas de la semana y qué mejorar' },
  { id: 'navegacion', titulo: 'Navegación de Los 4', proyecto: 'Alma app', tema: 'Navegación', cada: 'cada día a las 8', abrir: 'reporte-navegacion.html', linea: 'Qué frenó a Los 4 ayer en sus pestañas y qué mejorar' },
  /* Cambios en vivo (Juan, 29-dic-2026: «un status en vivo de todos los cambios de los últimos 10 días»; antes, 18-dic-2026: «quitar la parte de ver la unión de GitHub y el número… es un registro interno…
     pongámoslo en alguna parte para que se pueda revisar, como algún reporte»): la misma página de Progreso en su vista
     interna (js/cambios-vivo.js), con los cambios que lee de GitHub y lo que el Hub sabe de cada pedido (progreso_lista con cambios). Decisión 143 (docs/decisiones/143-progreso-por-secciones.md) */
  { id: 'cambios', titulo: 'Cambios en vivo', proyecto: 'Alma app', tema: 'Desarrollo', cada: 'al momento', abrir: 'progreso.html?cambios=1', linea: 'Todos los cambios de los últimos 10 días: lo listo, lo que sigue en proceso y lo que te espera' },
  /* Reporte de la operación (Juan, 7-dic-2026; reporteoperacion.js): lo arma el Hub con código. hoja: sus entregas salen de su
     fila en ALMA_REPORTES_LISTA (mismo id); no sale hasta su primera entrega y no se vuelve recurrente (ya llega solo). */
  { id: 'operacion-dia', titulo: 'Operación de ayer', proyecto: 'Spacio AM', tema: 'Operación', cada: 'cada día a las 7', hoja: true, linea: 'Cancelaciones, huéspedes sin respuesta, promesas, entradas, limpieza, daños y consultas' },
  { id: 'operacion-mes', titulo: 'Operación del mes', proyecto: 'Spacio AM', tema: 'Operación', cada: 'el día 1 de cada mes', hoja: true, linea: 'Los mismos indicadores del mes que cerró, comparados con el anterior' },
  /* Reporte del día (Juan, 12-dic-2026; reportedia.js, A · Cifra grande): lo arma el Hub con código cada mañana; hoja como la Operación. */
  { id: 'gasto-dia', titulo: 'Gasto y llamadas de ayer', proyecto: 'Alma app', tema: 'Gasto', cada: 'cada día a las 7', hoja: true, linea: 'Cuánto costó todo ayer, en grande, el mes con su proyección y las llamadas' },
  /* Precios del día (preciosdia.js; Decisión 248): un Reporte vivo que pinta lo que dejó la corrida de la madrugada. */
  { id: 'precios-dia', titulo: 'Precios del día', proyecto: 'Spacio AM', tema: 'Precios', cada: 'cada día a las 5', abrir: 'precios.html', linea: 'Ensayo: qué precio cambiaría en cada noche y por qué, sin escribir en Hospitable' }
];
function repFijo_(id) { return REP_FIJOS_.filter(function (f) { return f.id === id; })[0] || null; }

function repHoja_() { return hojaCrear_(REP_HOJA_, REP_CAB_); }
function repFilas_() { return agFilas_(repHoja_(), REP_CAB_); }
function repFila_(id) { id = String(id || ''); return id ? repFilas_().filter(function (r) { return r.id === id; })[0] || null : null; }
function repGuardar_(r) { return agGuardar_(repHoja_(), REP_CAB_, r); }
function repEntregas_(r) { var e = []; try { e = JSON.parse((r && r.entregas) || '[]'); } catch (x) {} return Array.isArray(e) ? e : []; }
function repLimpio_(t, n) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, n || 80); }

/* «Alma app › Voz» (también con >, / o ·) → { proyecto, tema }. Sin tema, «General». Pura. */
function repProyectoTema_(txt) {
  var p = String(txt || '').split(/\s*(?:›|>|\/|·)\s*/).map(function (x) { return repLimpio_(x, 40); }).filter(Boolean);
  return { proyecto: p[0] || 'Otro', tema: p[1] || 'General' };
}

/* La próxima vez que toca, a las REP_HORA_ de Guatemala: mañana, en una semana o en un mes (el día 28 como mucho, para que
   febrero no se salte). '' si la frecuencia no existe. */
function repProxima_(frec, desde) {
  var f = REP_FRECUENCIAS_[frec]; if (!f) return '';
  var d = String(Utilities.formatDate(new Date(desde || Date.now()), CFG.TZ, 'yyyy-MM-dd')).split('-').map(Number);
  var dia = f.meses ? Math.min(d[2], 28) : d[2] + (f.dias || 0);
  var t = new Date(Date.UTC(d[0], d[1] - 1 + (f.meses || 0), dia)).toISOString().slice(0, 10);
  var h = progFecha_(t + ' ' + ('0' + REP_HORA_).slice(-2) + ':00', CFG.TZ);
  return h ? h.toISOString() : '';
}

/* Una página de ALMA_PAGINAS que es un reporte ya no vence. */
function repPaginaFija_(pagId) {
  var f = typeof pagFila_ === 'function' ? pagFila_(pagId) : null;
  if (f && String(f.vence) !== REP_NUNCA_) pagPoner_(f, { vence: REP_NUNCA_ });
  return !!f;
}
function repEsFija_(vence) { return String(vence || '').indexOf('9999-') === 0 || (Object.prototype.toString.call(vence) === '[object Date]' && vence.getUTCFullYear() === 9999); }

/* Agrega una entrega (la página pag) a un reporte; si no existe, lo crea como único. o: { id?, titulo, proyecto, tema,
   pedido, origen, nombre? (el de la entrega; otra con el mismo nombre se reemplaza), periodo? (el día o mes que cubre: ordena) }. La página queda para siempre. → la fila. */
function repEntregar_(o, pag) {
  o = o || {};
  var r = (o.id && repFila_(o.id)) || null, ahora = new Date().toISOString();
  if (!r) {
    r = { id: o.id || 'rp' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), creado: ahora, titulo: repLimpio_(o.titulo, 90) || 'Reporte',
      proyecto: repLimpio_(o.proyecto, 40) || 'Otro', tema: repLimpio_(o.tema, 40) || 'General', tipo: 'unico', frecuencia: '', proxima: '',
      pedido: String(o.pedido || o.titulo || '').trim().slice(0, 1200), origen: o.origen || 'alma', entregas: '[]', estado: 'activo' };
  }
  var E = repEntregas_(r);
  if (o.nombre) E = E.filter(function (x) { return x.nombre !== o.nombre; });   // el mismo día armado otra vez: reemplaza su entrega
  if (pag && !E.some(function (x) { return x.pag === pag; })) E.push(o.nombre ? { ts: ahora, pag: String(pag), nombre: String(o.nombre).slice(0, 60), periodo: String(o.periodo || '').slice(0, 10) } : { ts: ahora, pag: String(pag) });
  r.entregas = JSON.stringify(E); r.estado = 'activo';
  repGuardar_(r);
  if (pag) repPaginaFija_(pag);
  return r;
}

/* explicar_en_pagina con reporte (agente.js → pagExplicar_): «Proyecto › Tema» o el id rp… de un reporte que Alma vuelve a
   armar. El título es el tema de la página (lo que Juan pidió). */
function repDesdePagina_(adm, inp, pagId, origen) {
  var ref = String((inp && inp.reporte) || '').trim(), tema = repLimpio_(inp && inp.tema, 90);
  var ya = ref && !/[›>\/·]/.test(ref) ? repFila_(ref) : null;   // el id de uno que ya existe (rp…, voz-hibrida)
  if (ya) return repEntregar_({ id: ya.id }, pagId);
  var pt = repProyectoTema_(ref);
  return repEntregar_({ titulo: tema, proyecto: pt.proyecto, tema: pt.tema, pedido: String((inp && inp.tema) || ''), origen: origen || 'alma' }, pagId);
}

/* Lo que ve la pestaña (pura sobre las filas): los de siempre, las semanas de llamadas y los de la hoja, con su clasificación,
   si son recurrentes, la última entrega y las de antes (la más nueva primero). */
function repListaDe_(filas, semanas, dias) {
  var ts = function (x) { var n = Date.parse(x); return isNaN(n) ? 0 : n; };
  var deHoja = function (id) { return (filas || []).filter(function (r) { return r.id === id && r.estado !== 'borrado'; })[0]; };
  var L = REP_FIJOS_.map(function (f) {
    var o = { id: f.id, titulo: f.titulo, proyecto: f.proyecto, tema: f.tema, tipo: 'recurrente', cada: f.cada, linea: f.linea, abrir: f.abrir, fijo: true, entregas: [], ultima: 0 };
    if (f.hoja) {   // sus entregas viven en su fila de la hoja; «nuevo» se marca como en los demás (fijo: false), sin botón de recurrente
      o.entregas = repEntregas_(deHoja(f.id)).map(function (e, i) { return { ts: ts(e.ts), abrir: 'pagina.html?id=' + encodeURIComponent(e.pag), nombre: e.nombre || '', periodo: e.periodo || '', i: i }; })
        .sort(function (a, b) { return String(b.periodo).localeCompare(String(a.periodo)) || b.ts - a.ts || b.i - a.i; })   // el día (o mes) más nuevo primero, aunque se haya vuelto a armar uno viejo
        .map(function (e) { return { ts: e.ts, abrir: e.abrir, nombre: e.nombre }; });
      o.fijo = false; o.abrir = o.entregas.length ? o.entregas[0].abrir : ''; o.ultima = o.entregas.length ? o.entregas[0].ts : 0;
    }
    if (f.id === 'navegacion') {   // sus días salen de ALMA_REPORTES_NAV (reporte_navegacion.js)
      o.entregas = (dias || []).map(function (d) { return { ts: ts(d.creado), abrir: 'reporte-navegacion.html?id=' + encodeURIComponent(d.id), nombre: String(d.dia || '') }; }).sort(function (a, b) { return b.ts - a.ts; });
      o.ultima = o.entregas.length ? o.entregas[0].ts : 0;
    }
    if (f.id === 'llamadas') {
      o.entregas = (semanas || []).map(function (s) { return { ts: ts(s.creado), abrir: 'reporte.html?id=' + encodeURIComponent(s.id), nombre: 'Semana del ' + String(s.semana || '') }; })
        .sort(function (a, b) { return b.ts - a.ts; });
      o.ultima = o.entregas.length ? o.entregas[0].ts : 0;
    }
    return o;
  }).filter(function (o) { return o.abrir; });   // uno de hoja sin entregas todavía no sale
  (filas || []).forEach(function (r) {
    if (r.estado === 'borrado' || repFijo_(r.id)) return;
    var E = repEntregas_(r).map(function (e) { return { ts: ts(e.ts), abrir: 'pagina.html?id=' + encodeURIComponent(e.pag) }; }).sort(function (a, b) { return b.ts - a.ts; });
    if (!E.length) return;
    var rec = r.tipo === 'recurrente' && REP_FRECUENCIAS_[r.frecuencia];
    L.push({ id: r.id, titulo: r.titulo, proyecto: r.proyecto || 'Otro', tema: r.tema || 'General', tipo: rec ? 'recurrente' : 'unico', cada: rec ? rec.n : '',
      frecuencia: rec ? r.frecuencia : '', proxima: rec ? ts(r.proxima) : 0, abrir: E[0].abrir, ultima: E[0].ts, entregas: E, puede: true });
  });
  return L.sort(function (a, b) { return b.ultima - a.ultima; });
}
function repLista_() {
  var sem = []; try { sem = typeof rllReportes_ === 'function' ? rllReportes_() : []; } catch (e) { console.error('reportes llamadas: ' + e); }
  var dias = []; try { dias = typeof rnvReportes_ === 'function' ? rnvReportes_() : []; } catch (e) { console.error('reportes navegación: ' + e); }
  return repListaDe_(repFilas_(), sem, dias);
}

/* Hacerlo recurrente (o volverlo único con frecuencia ''): solo los de la hoja; los de siempre ya lo son. */
function repRecurrente_(id, frec) {
  if (repFijo_(id)) return { ok: false, error: 'Ese reporte ya llega solo.' };
  var r = repFila_(id); if (!r) return { ok: false, error: REP_FIJOS_.some(function (f) { return f.id === id; }) ? 'Ese reporte ya llega solo.' : 'No encontré ese reporte.' };
  frec = String(frec || '');
  if (frec && !REP_FRECUENCIAS_[frec]) return { ok: false, error: 'Cada cuánto: diaria, semanal o mensual.' };
  r.tipo = frec ? 'recurrente' : 'unico'; r.frecuencia = frec; r.proxima = frec ? repProxima_(frec) : '';
  repGuardar_(r);
  return { ok: true, id: r.id, tipo: r.tipo, cada: frec ? REP_FRECUENCIAS_[frec].n : '', proxima: r.proxima };
}

/* App de Alma (acciones reportes y reporteRecurrente): solo el administrador principal. */
function reportesApi_(ses, que, b) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal.' };
  b = b || {};
  if (que === 'recurrente') return repRecurrente_(b.id, b.frecuencia);
  return { ok: true, reportes: repLista_(), frecuencias: Object.keys(REP_FRECUENCIAS_).map(function (k) { return { k: k, n: REP_FRECUENCIAS_[k].n }; }) };
}

/* El pedido con que Alma vuelve a armar un recurrente (va a la cola de segundo plano, ia.js). Pura. */
function repPedido_(r) {
  return 'Arma otra vez el reporte «' + r.titulo + '» (' + r.proyecto + ' › ' + r.tema + ') con los datos de hoy. Lo que pidió Juan: ' + String(r.pedido || r.titulo).slice(0, 900) +
    '. Usa explicar_en_pagina con reporte = «' + r.id + '», para que quede en Centro de mando › Reportes. Solo arma el reporte: no le escribas a nadie.';
}
/* Cada hora (aprender, Código.js): el primer recurrente que ya tocaba va a la cola; su próxima vez se corre antes de encolar,
   para que un fallo no lo repita cada hora. Uno por vuelta. */
function repRecurrentesSiToca_(ahora) {
  ahora = ahora || Date.now();
  var r = repFilas_().filter(function (x) { return x.tipo === 'recurrente' && !repFijo_(x.id) && REP_FRECUENCIAS_[x.frecuencia] && x.estado !== 'borrado' && x.proxima && Date.parse(x.proxima) <= ahora; })[0];
  if (!r) return null;
  var jefe = chatPrincipal_(); if (!jefe) return null;
  r.proxima = repProxima_(r.frecuencia, ahora); repGuardar_(r);
  return iaColaPoner_(jefe, repPedido_(r), 'reportes') ? r.id : null;
}

/* Robot reporte_guardar (una sesión de Claude deja un reporte ya armado): { titulo, reporte: «Proyecto › Tema» (o proyecto
   y tema), html, pedido?, frecuencia?, id? (otra entrega de uno que ya existe) }. { lista: true } la lista; { borrar: id }
   lo quita de la pestaña (para las pruebas). Nada de datos de huéspedes: el HTML vive en la hoja privada. */
function reportesRobot_(b) {
  b = b || {};
  if (b.lista) return { ok: true, reportes: repLista_() };
  if (b.borrar) { var rb = repFila_(b.borrar); if (!rb) return { ok: false, error: 'no existe' }; rb.estado = 'borrado'; repGuardar_(rb); return { ok: true, borrado: rb.id }; }
  var html = String(b.html || ''); if (!/<html[\s>]/i.test(html)) return { ok: false, error: 'Falta el html (una página completa, desde <!doctype html>).' };
  var ya = b.id ? repFila_(b.id) : null; if (b.id && !ya) return { ok: false, error: 'No existe el reporte ' + b.id };
  var pt = b.reporte ? repProyectoTema_(b.reporte) : { proyecto: repLimpio_(b.proyecto, 40) || 'Otro', tema: repLimpio_(b.tema, 40) || 'General' };
  var titulo = repLimpio_(b.titulo || (ya && ya.titulo), 90); if (!titulo) return { ok: false, error: 'Falta el título.' };
  var pag = repPaginaGuardar_(agPrincipal_(), titulo, html, 'sesion');
  var r = repEntregar_(ya ? { id: ya.id } : { titulo: titulo, proyecto: pt.proyecto, tema: pt.tema, pedido: b.pedido || titulo, origen: 'sesion' }, pag);
  if (b.frecuencia) repRecurrente_(r.id, b.frecuencia);
  return { ok: true, id: r.id, pagina: pag, abrir: CFG.HUB_URL + '/alma/pagina.html?id=' + pag };
}
/* Una página ya armada (HTML de una sesión de Claude) en ALMA_PAGINAS, lista y sin vencer. */
function repPaginaGuardar_(adm, tema, html, canal) {
  var seg = pagHtmlSeguro_(html), id = 'pg' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  pagHoja_().appendRow(celdaSegura_([id, new Date().toISOString(), REP_NUNCA_, String((adm && adm.email) || ''), canal || 'sesion', celdaTexto_(tema), '', 'lista', pagHuella_(token), '', '', 'sesión', 0,
    celdaTrozo_(seg.html.slice(0, PAG_TROZO_)), celdaTrozo_(seg.html.slice(PAG_TROZO_, PAG_TROZO_ * 2))]));
  return id;
}
