/* ═══ MEJORA DE NAVEGACIÓN · REPORTE DIARIO (Juan, 13-dic-2026; specs/2026-12-13-mejora-navegacion) ════════════════
   Juan: «al equipo de mejora continua tenemos que agregarle una subsección de navegación. Y así como hacemos con las
   llamadas, tenemos que hacer un análisis de las sesiones de navegación… de que se queda pausado o hay algo que nos está
   frenando». El subequipo «Mejora de navegación» (agente mejora_navegacion, cada día a las 8 h) lee la bitácora de Los 4
   (hoja ALMA_SESIONES, sesiones.js: solo sitio, paso y resultado corto; nunca texto de páginas) del día anterior:
     1. Mide lo que frena: pasos que tardan en entregarse o en volver, aparatos que dejan de latir (devuelta, vencido),
        toques tapados, errores sin motivo, permisos que se piden otra vez, reintentos del mismo paso, «Te toca».
     2. Propone mejoras con esos números (como Mejora de llamadas): lo «invisible» va a Claude en un solo pedido; lo
        «visible» (cambia lo que Juan ve o hace) espera su sí en alma/reporte-navegacion.html.
     3. Avisa solo si hubo navegación ese día (sin sesiones no gasta ni avisa).
   Playbook: playbooks/mejora-navegacion.md. Check con dobles: .github/reporte-navegacion.js. */
var RNV_CAB_ = ['id', 'dia', 'desde', 'hasta', 'creado', 'datos', 'propuestas', 'estado'];
var RNV_URL_ = 'https://hub.spacioam.com/alma/reporte-navegacion.html';
var RNV_LENTO_S_ = 60, RNV_REINTENTO_ = 3, RNV_SIGUE_MAX_S_ = 600;
function hojaRnv_() { return hojaCrear_('ALMA_REPORTES_NAV', RNV_CAB_); }
function rnvReportes_() { return agFilas_(hojaRnv_(), RNV_CAB_); }

/* ── 1 · Los números (puro: filas de la bitácora → indicadores) ── */
function rnvPct_(L, q) { if (!L.length) return null; var s = L.slice().sort(function (a, b) { return a - b; }); return Math.round(s[Math.min(s.length - 1, Math.floor(q * s.length))]); }
function rnvSuma_(o, k) { o[k] = (o[k] || 0) + 1; }
function rnvTop_(o, n) { return Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }).slice(0, n).map(function (k) { return { que: k, veces: o[k] }; }); }
function rnvAnalizar_(F) {
  F = (F || []).slice().sort(function (a, b) { return a.ts - b.ts; });
  var m = { filas: F.length, pasos: 0, resultados: 0, ok: 0, errores: 0, tapado: 0, sin_motivo: 0, necesita_permiso: 0, permiso_pide: 0, permiso_si: 0, permiso_no: 0,
    pide_otra_vez: 0, te_toca: 0, vencidos: 0, devueltas: 0, cambios_turno: 0, reintentos: 0, lentos: 0, reentregas: 0, reencolados: 0, reencola_por_reconexion: 0, cancelados: 0, cancelados_por_aparato_desconocido: 0, ttl_extendidos: 0, ttl_vencio_igual: 0, tarde: 0, sesiones_sin_trabajo: 0, por_aparato: {}, por_accion: {}, vencidos_por_motivo: {} };
  var Q = {}, sitio = {}, ultSi = {}, ultPaso = {}, racha = {}, pideDesde = {}, tocaDesde = {}, err = {}, errSitio = {}, cola = [], corre = [], humano = [], frenos = [];
  var q = function (k) { return Q[k] = Q[k] || { cola: [], corre: [] }; };
  /* Desde el 13-dic-2026 la fila trae el id del paso: se empareja por id (un paso cancelado, una re-entrega o un resultado
     tarde ya no corren la cola). Las filas sin id siguen con la cola por rol|aparato de antes. */
  var porId = {}, ext = {};
  var medir = function (f, x, t) {
    var s = (t - (x.te || x.t0)) / 1000; corre.push(s);
    if (s > RNV_LENTO_S_) { m.lentos++; frenos.push({ que: 'tardó en volver', rol: f.rol, aparato: f.aparato, paso: x.paso, segundos: Math.round(s) }); }
    if (x.te && (x.te - x.t0) / 1000 > RNV_LENTO_S_) frenos.push({ que: 'tardó en entregarse', rol: f.rol, aparato: f.aparato, paso: x.paso, segundos: Math.round((x.te - x.t0) / 1000) });
  };
  /* Del resultado al paso siguiente del mismo agente (pensar incluido): lo que se siente como «lee, piensa y vuelve a leer».
     Cuenta solo si siguió solo: si en medio esperó a Juan, su paso venció o pasaron más de 10 min (otra tarea), no; las
     pruebas del robot tampoco. */
  var sigue = [], desdeRes = {};
  var seguir = function (f) {
    if (f.tipo === 'resultado') desdeRes[f.rol] = f.ts;
    else if (f.tipo === 'paso') {
      var s = desdeRes[f.rol] == null ? -1 : (f.ts - desdeRes[f.rol]) / 1000; delete desdeRes[f.rol];
      if (s >= 0 && s <= RNV_SIGUE_MAX_S_ && f.resultado !== 'prueba del robot') sigue.push(s);
    } else if (['te_toca', 'permiso', 'permiso_si', 'permiso_no', 'listo', 'vencido', 'devuelta', 'cancelado', 'compra_si', 'compra_no'].indexOf(f.tipo) >= 0) delete desdeRes[f.rol];
  };
  F.forEach(function (f) {
    seguir(f);
    var k = f.rol + '|' + f.aparato, acc = String(f.paso || '').split(' ')[0], t = f.ts, id = String(f.id || '');
    /* 29-dic-2026: el plazo de un paso creció 60 s tras una reconexión reciente (sesiones.js); no es error ni freno. */
    if (f.tipo === 'ttl_extendido') { m.ttl_extendidos++; if (id) ext[id] = 1; return; }
    if (id && f.tipo !== 'paso') {
      if (f.tipo === 'entregado') { var xe = porId[id]; if (xe && !xe.te) { xe.te = t; cola.push((t - xe.t0) / 1000); } return; }
      if (f.tipo === 'reentregado') { m.reentregas++; return; }
      /* Reencolado (sesiones.js, 15-dic-2026): el aparato estaba dormido o al fondo; la entrega se cuenta desde aquí. */
      /* reencola_motivo (20-dic-2026): el paso iba a vencer y su aparato volvió a tiempo; se cuenta aparte de los reintentos. */
      if (f.tipo === 'reencolado' && f.reencola_motivo === 'reencola_por_reconexion') { m.reencola_por_reconexion++; var xc = porId[id]; if (xc) { xc.t0 = t; xc.te = 0; } return; }
      if (f.tipo === 'reencolado') { m.reencolados++; var xq = porId[id]; if (xq) { xq.t0 = t; xq.te = 0; } return; }
      if (f.tipo === 'cancelado') { m.cancelados++; delete porId[id]; return; }
      if (f.tipo === 'tarde') { m.tarde++; return; }
      if (f.tipo === 'resultado' || f.tipo === 'te_toca') { var xr = porId[id]; if (xr) { medir(f, xr, t); delete porId[id]; } }
      else if (f.tipo === 'vencido' || f.tipo === 'devuelta') delete porId[id];
    }
    if (f.tipo === 'paso') {
      m.pasos++; rnvSuma_(m.por_accion, acc); rnvSuma_(m.por_aparato, f.aparato || '?');
      if (id) porId[id] = { t0: t, te: 0, paso: f.paso }; else q(k).cola.push({ t: t, paso: f.paso });
      if (acc === 'abrir') sitio[f.rol] = String(f.paso).split(' ')[1] || '';
      racha[f.rol] = ultPaso[f.rol] === f.paso ? (racha[f.rol] || 1) + 1 : 1; ultPaso[f.rol] = f.paso;
      if (racha[f.rol] === RNV_REINTENTO_) m.reintentos++;
    } else if (f.tipo === 'reentregado' || f.tipo === 'cancelado' || f.tipo === 'tarde') {
      m[f.tipo === 'reentregado' ? 'reentregas' : f.tipo === 'cancelado' ? 'cancelados' : 'tarde']++;
      /* 29-dic-2026: el paso para un aparato que no es de Alma ya no se encola: sale cancelado (sesiones.js sesEncolar_). */
      if (f.tipo === 'cancelado' && f.motivo === 'aparato_desconocido') m.cancelados_por_aparato_desconocido++;
    } else if (f.tipo === 'entregado') {
      var p = q(k).cola.shift(); if (p) { cola.push((t - p.t) / 1000); q(k).corre.push({ t: t, t0: p.t, paso: p.paso }); }
    } else if (f.tipo === 'resultado' || f.tipo === 'te_toca') {
      var c = id ? null : q(k).corre.shift() || (function (x) { return x ? { t: x.t, t0: x.t, paso: x.paso } : null; })(q(k).cola.shift());
      if (c) { var s = (t - c.t) / 1000; corre.push(s); if (s > RNV_LENTO_S_) { m.lentos++; frenos.push({ que: 'tardó en volver', rol: f.rol, aparato: f.aparato, paso: c.paso, segundos: Math.round(s) }); }
        if ((c.t - c.t0) / 1000 > RNV_LENTO_S_) frenos.push({ que: 'tardó en entregarse', rol: f.rol, aparato: f.aparato, paso: c.paso, segundos: Math.round((c.t - c.t0) / 1000) }); }
      if (f.tipo === 'te_toca') { m.te_toca++; tocaDesde[f.rol] = t; return; }
      m.resultados++; var r = String(f.resultado || '');
      if (/^ok/.test(r)) m.ok++;
      else if (r === 'necesita permiso') { m.necesita_permiso++; if (ultSi[f.rol] != null && t - ultSi[f.rol] < 3 * 3600000) m.pide_otra_vez++; }
      else { m.errores++; if (/tapa/.test(r)) m.tapado++; if (/sin motivo/.test(r) || /^error:\s*$/.test(r)) m.sin_motivo++; var e = r.replace(/^error:\s*/, '').slice(0, 60) || 'sin motivo de la app'; rnvSuma_(err, acc + ' · ' + e); rnvSuma_(errSitio, sitio[f.rol] || '?'); }
    } else if (f.tipo === 'vencido' || f.tipo === 'devuelta') {
      m[f.tipo === 'vencido' ? 'vencidos' : 'devueltas']++;
      /* Desde el 23-dic-2026 la fila dice por qué venció y cuánto llevaba su aparato sin latir (sesiones.js, Hub #2115). */
      var fr = { que: f.tipo === 'vencido' ? 'el paso venció sin correr' : 'el aparato dejó de latir', rol: f.rol, aparato: f.aparato, paso: '', segundos: 0 };
      if (f.motivo) { fr.motivo = String(f.motivo); rnvSuma_(m.vencidos_por_motivo, fr.motivo); } else rnvSuma_(m.vencidos_por_motivo, 'sin_dato');
      if (f.latido_hace_s !== '' && f.latido_hace_s != null && isFinite(Number(f.latido_hace_s))) fr.latido_hace_s = Number(f.latido_hace_s);
      if (Number(f.ttl_s) > 0) fr.ttl_s = Number(f.ttl_s);
      /* 29-dic-2026: venció aunque su plazo ya había crecido 60 s por una reconexión reciente (sesiones.js). */
      if (ext[String(f.id || '')]) { fr.ttl_extendido = true; m.ttl_vencio_igual++; }
      frenos.push(fr);
      Object.keys(Q).forEach(function (x) { if (x.indexOf(f.rol + '|') === 0) Q[x] = { cola: [], corre: [] }; });
    } else if (f.tipo === 'permiso') { m.permiso_pide++; pideDesde[f.rol] = t; }
    else if (f.tipo === 'permiso_si' || f.tipo === 'permiso_no') { m[f.tipo]++; if (f.tipo === 'permiso_si') ultSi[f.rol] = t; if (pideDesde[f.rol] != null) { humano.push((t - pideDesde[f.rol]) / 1000); delete pideDesde[f.rol]; } }
    else if (f.tipo === 'listo' && tocaDesde[f.rol] != null) { humano.push((t - tocaDesde[f.rol]) / 1000); delete tocaDesde[f.rol]; }
    else if (f.tipo === 'turno') m.cambios_turno++;
    /* 31-dic-2026: una hora con cambios de turno y sin pasos en un aparato que latía (sesiones.js sesSinTrabajoRevisar_). */
    else if (f.tipo === 'sesion_sin_trabajo') m.sesiones_sin_trabajo++;
  });
  m.pct_ok = m.resultados ? Math.round(100 * m.ok / m.resultados) : null;
  m.espera_entrega_s = { mediana: rnvPct_(cola, 0.5), p90: rnvPct_(cola, 0.9) };
  m.espera_resultado_s = { mediana: rnvPct_(corre, 0.5), p90: rnvPct_(corre, 0.9) };
  m.espera_siguiente_s = { mediana: rnvPct_(sigue, 0.5), p90: rnvPct_(sigue, 0.9), veces: sigue.length };
  m.espera_juan_s = { mediana: rnvPct_(humano, 0.5), p90: rnvPct_(humano, 0.9) };
  m.errores_top = rnvTop_(err, 6); m.errores_por_sitio = rnvTop_(errSitio, 5);
  m.frenos = frenos.sort(function (a, b) { return b.segundos - a.segundos; }).slice(0, 10);
  return m;
}
/* La bitácora del rango (las últimas 6000 filas bastan para un día de Los 4). */
function rnvDatos_(desde, hasta) {
  var sh = ssAlma_().getSheetByName(SES_HOJA_), n = sh ? sh.getLastRow() : 0, F = [];
  if (n > 1) { var ini = Math.max(2, n - 5999); sh.getRange(ini, 1, n - ini + 1, SES_CAB_.length).getValues().forEach(function (v) {
    var o = {}; SES_CAB_.forEach(function (k, i) { o[k] = v[i]; }); o.ts = new Date(o.ts).getTime(); if (o.ts >= desde && o.ts < hasta) F.push(o); }); }
  return rnvAnalizar_(F);
}

/* ── 2 · Las propuestas del equipo (como rllProponer_) ── */
function rnvProponer_(m, previa) {
  var sys = 'Eres el equipo «Mejora de navegación» de Spacio AM: haces que Los 4 (agentes que navegan páginas web en pestañas de la app de Alma en el iPad y el iPhone, con Safari de respaldo) ' +
    'terminen sus tareas sin quedarse parados. Con los números de ayer y los del día anterior, propone de 2 a 5 mejoras concretas, la que más destraba primero. ' +
    'frenos son los pasos que tardaron más de 60 s en entregarse o volver, o que vencieron porque el aparato dejó de latir; tapado es un toque que algo cubría; sin_motivo, un error que la app no explicó; ' +
    'pide_otra_vez, permisos que se volvieron a pedir porque el sí venció; reintentos, el mismo paso 3 veces seguidas. ' +
    'El Hub no carga páginas ni manda headers ni código: solo encola pasos de una lista cerrada que la app corre; «tardó en entregarse» es que ningún aparato recogió el paso (app cerrada o al fondo), no la carga del sitio. ' +
    'espera_siguiente_s son los segundos entre el resultado de un paso y el paso siguiente del mismo agente (arrancar su turno y pensar). ' +
    'reentregas, reencolados (aparato dormido o al fondo), reencola_por_reconexion (iba a vencer y su aparato volvió a tiempo: no es un reintento), cancelados (cancelados_por_aparato_desconocido: el paso no se encoló), ttl_extendidos (pasos cuyo plazo creció 60 s tras una reconexión; ttl_vencio_igual: los que vencieron aun así) y tarde explican frenos falsos. sesiones_sin_trabajo son las horas en que un aparato latía con cambios de turno y sin ningún paso (nadie le dio trabajo a Los 4). Nunca propongas cambiar el User-Agent ni reintentar toques solos. Cada una: titulo (máx. 8 palabras), porque (1 frase con la cifra), ' +
    'efecto (qué indicador mueve y cuánto), tipo ("invisible" si Juan no nota nada: tiempos de espera, reintentos, cómo se lee la página, avisos que la app cierra sola; "visible" si cambia lo que Juan ve o hace: ' +
    'cuánto dura su permiso, qué se le pide, la pantalla de Los 4) y para_claude (instrucción técnica, 2 a 4 frases, diciendo el repo: Hub-Spacioam sesiones.js/cuatro.js, alma-app SesionesReglas.swift, o navegador). ' +
    'Si no hubo frenos, dilo y propone menos. Responde SOLO JSON: {"lectura":"2 frases: cómo estuvo el día","propuestas":[…]}.';
  var usr = 'AYER:\n' + JSON.stringify(m).slice(0, 7000) + '\n\nDÍA ANTERIOR:\n' + (previa ? JSON.stringify(previa).slice(0, 3000) : '(no hay)');
  try {
    var t = String(claude_(CFG.MODELO_REDACTOR, 1400, sys, usr, 0.3) || ''), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    return { lectura: String(j.lectura || '').slice(0, 400), propuestas: (j.propuestas || []).slice(0, 5).map(function (x, i) { var inv = x.tipo === 'invisible';
      return { n: i + 1, titulo: String(x.titulo || '').slice(0, 90), porque: String(x.porque || '').slice(0, 300), efecto: String(x.efecto || '').slice(0, 200),
        tipo: inv ? 'invisible' : 'visible', para_claude: String(x.para_claude || '').slice(0, 900), estado: inv ? 'con Claudio' : 'espera tu sí' }; }) };
  } catch (e) { console.error('rnvProponer_: ' + e); return { lectura: '', propuestas: [] }; }
}

/* Subequipo según el pedido (Juan, 13-dic-2026, pedido pc1797183129804): Alma pidió «el reporte de ayer de lo que frenó a Los 4 al navegar» al agente «mejora» (ahorro) y salió una ronda de ahorro en vez del reporte. Un pedido al equipo de mejora que habla de navegación va a Mejora de navegación; uno que pide el reporte de las llamadas, a Mejora de llamadas. */
function rnvSubequipo_(id, pedido) {
  if (id !== 'mejora') return id;
  var t = String(pedido || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /* Los equipos del movimiento (Juan, 14-dic-2026; playbooks/equipo-*.md): un pedido de mejora sobre la isla, el menú de
     arriba, la barra de abajo o cómo se ven y se mueven Los 4 va a su equipo; lo de navegar sigue en Mejora de navegación. */
  if (/\bisla\b/.test(t)) return 'equipo_isla';
  if (/menu de arriba|barra de arriba|tarjeta de la hora/.test(t)) return 'equipo_menu_arriba';
  if (/barra de abajo|menu de abajo|barra del inicio|barra de navegacion/.test(t)) return 'equipo_barra_abajo';
  if (!/navega/.test(t) && /(los 4\b|los cuatro|4 fantastic|cuatro fantastic)/.test(t) && /movimiento|animacion|se mueven|comportamiento|personalidad|brillo|gesto/.test(t)) return 'equipo_los4';
  if (/navega|los 4\b|los cuatro|4 fantastic|cuatro fantastic|sesiones de los 4|pestanas/.test(t)) return 'mejora_navegacion';
  if (/(reporte|informe|analisis).{0,40}llamadas|llamadas.{0,40}(reporte|informe|analisis)/.test(t)) return 'mejora_llamadas';
  return id;
}
/* ── La ronda de cada día ── */
function rnvGenerar_(adm, pedido, dA) {   // dA: qué va en público y qué en privado (escalarDeAlma_)
  var hoy = new Date(Utilities.formatDate(new Date(), CFG.TZ, "yyyy-MM-dd'T'00:00:00") + '-06:00'), desde = new Date(hoy.getTime() - 86400000);
  var id = 'rnv-' + Utilities.formatDate(desde, CFG.TZ, 'yyyy-MM-dd'), dia = Utilities.formatDate(desde, CFG.TZ, 'EEE d MMM yyyy');
  var m = rnvDatos_(desde.getTime(), hoy.getTime());
  if (!m.filas && !pedido) return { ok: true, id: id, dia: dia, propuestas: 0, lectura: 'Ayer no hubo navegación.', vacio: true, enlace: RNV_URL_ };
  var L = rnvReportes_(), previa = L.filter(function (r) { return r.id < id; }).sort(function (a, b) { return a.id < b.id ? 1 : -1; })[0], datPrevia = null;
  try { datPrevia = previa ? JSON.parse(previa.datos) : null; } catch (e) {}
  var prop = rnvProponer_(m, datPrevia); m.lectura = prop.lectura;
  var inv = prop.propuestas.filter(function (x) { return x.tipo === 'invisible'; });
  var rc = null;
  if (inv.length && adm) {
    rc = paraClaudeCrear_(adm, { titulo: 'Mejora de navegación · ' + dia, app: 'Otro', tipo: 'mejora', prioridad: 'normal',
      que_quiere: 'Eres el equipo «Mejora de navegación». Lee playbooks/mejora-navegacion.md y síguelo. Implementa en UN PR por repo estas mejoras que no cambian nada de lo que Juan ve; mide antes y después con el reporte del día siguiente:\n' +
        inv.map(function (x) { return x.n + ') ' + x.titulo + ' — ' + x.para_claude + ' (efecto esperado: ' + x.efecto + ')'; }).join('\n') + (dA ? '\n\nQUÉ PIDIÓ JUAN: ' + (dA.lit || dA.tarea) : '') + '\n\nNúmeros de ayer: ' + JSON.stringify(m).slice(0, 5000), privado: dA ? dA.privado : '' });
    inv.forEach(function (x) { x.estado = rc.ok ? 'con Claudio' : 'no se pudo enviar'; });
  }
  var ya = L.filter(function (r) { return r.id === id; })[0], row = { id: id, dia: dia, desde: desde.toISOString(), hasta: hoy.toISOString(), creado: new Date().toISOString(),
    datos: JSON.stringify(m).slice(0, 45000), propuestas: JSON.stringify(prop.propuestas), estado: 'listo' };
  if (ya) row.fila = ya.fila;
  agGuardar_(hojaRnv_(), RNV_CAB_, row);
  var vis = prop.propuestas.length - inv.length, url = RNV_URL_ + '?id=' + encodeURIComponent(id);
  if (adm && vis) { try { pendCrear_(adm, { tipo: 'atencion', area: 'proposito', proyecto: 'Mejora de navegación', titulo: 'Navegación de ayer: ' + vis + (vis === 1 ? ' propuesta' : ' propuestas'), resumen: prop.lectura || 'Lo que frenó a Los 4 ayer y lo que propone el equipo.',
    acciones: [{ texto: 'Decidir', url: url + '#propuestas' }], importancia: 2 }, { origen: 'mejora_navegacion', push: false }); } catch (e) { console.error('rnv pendiente: ' + e); } }
  return { ok: true, id: id, dia: dia, propuestas: prop.propuestas.length, lectura: prop.lectura, enlace: url, pc: rc && rc.id };
}
function agMejoraNavegacionRonda_(a, adm, origen, pedido, dA) {
  var r = rnvGenerar_(adm, pedido, dA);
  a.ultima = new Date().toISOString(); agGuardar_(hojaAg_(), AG_CAB_, a);
  if (!r.vacio) agGuardar_(hojaAgT_(), AGT_CAB_, { id: 'agt' + (String(r.pc || '').slice(2) || Date.now()), agente: a.id, creado: a.ultima, origen: origen, pedido: pedido || '', estado: r.ok ? 'listo' : 'error',
    informe: 'Navegación · ' + r.dia + ': ' + (r.lectura || '') + ' (' + r.propuestas + ' propuestas)', costo_usd: 0, terminado: new Date().toISOString() });
  return { ok: !!r.ok, agente: a.nombre, informe: (r.lectura || '') + (r.enlace ? ' Reporte: ' + r.enlace : ''), propuestas: [], costo_usd: 0, enlace: r.enlace || '' };
}

/* ── La página (alma/reporte-navegacion.html; acción reporteLlamadas con de: 'navegacion') ── */
function reporteNavegacion_(adm, b) {
  var L = rnvReportes_().sort(function (x, y) { return x.id < y.id ? 1 : -1; });
  if (b.decidir) {
    var r0 = L.filter(function (r) { return r.id === b.decidir.id; })[0]; if (!r0) return { ok: false, error: 'No encontré ese reporte.' };
    var P = []; try { P = JSON.parse(r0.propuestas || '[]'); } catch (e) {}
    var p = P.filter(function (x) { return x.n === Number(b.decidir.n); })[0]; if (!p || p.estado !== 'espera tu sí') return { ok: false, error: 'Esa propuesta ya se decidió.' };
    if (b.decidir.si) { var rc = paraClaudeCrear_(adm, { titulo: 'Mejora de navegación · ' + p.titulo, app: 'Otro', tipo: 'mejora', prioridad: 'normal',
      que_quiere: 'Juan aprobó esta propuesta del equipo «Mejora de navegación» (lee playbooks/mejora-navegacion.md): ' + p.titulo + '. ' + p.para_claude + ' Efecto esperado: ' + p.efecto + '. Mide antes y después.' });
      p.estado = rc.ok ? 'aprobada · con Claudio' : 'aprobada · no se pudo enviar'; } else p.estado = 'no';
    r0.propuestas = JSON.stringify(P); agGuardar_(hojaRnv_(), RNV_CAB_, r0);
  }
  var r = (b.id ? L.filter(function (x) { return x.id === b.id; })[0] : null) || L[0], out = { ok: true, lista: L.slice(0, 30).map(function (x) { return { id: x.id, dia: x.dia }; }) };
  if (r) { var dat = {}, pro = []; try { dat = JSON.parse(r.datos); } catch (e) {} try { pro = JSON.parse(r.propuestas || '[]'); } catch (e) {}
    out.reporte = { id: r.id, dia: r.dia, creado: r.creado, datos: dat, propuestas: pro }; }
  return out;
}
