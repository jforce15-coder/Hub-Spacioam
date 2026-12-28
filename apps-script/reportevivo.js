/* ═══ REPORTE VIVO · LOS DATOS DE ALMA (Juan, 27-dic-2026: «un dashboard dinámico de Alma. Que pudiéramos ver cómo fue el gasto,
   cómo fue el performance, […] todos los temas de desarrollo») ═══
   Centro de mando › Reportes → Alma en vivo (alma/vivo.html). Decisión 228 (docs/decisiones/228-reporte-vivo.md).
   Aquí solo se junta y se suma; no se guarda nada nuevo ni se llama a un modelo. Sale de lo que ya existe:
     · GASTO_DIAS (reportedia.js): el gasto de cada día por clase y por proveedor, y las llamadas de ese día.
     · IA_USO (registrarUso_): cada llamada a la IA con su costo, su tiempo y si falló, por Proyecto › Subproyecto
       (proyectoRuta_, la función única) y, los últimos 3 días, por hora.
     · ALMA_RECIBOS (recibos.js): cuánto tardó Alma en contestar y cuántas veces falló, por canal.
     · GitHub: los cambios unidos (solo título y hora). Que esté unido no dice que se vea: eso lo dice Progreso (progreso.js).
   Un día que no se pudo leer va como null («sin dato»), nunca como cero. Hoy todavía no tiene su fila en GASTO_DIAS: solo lo medido.
   Solo el administrador principal, comprobado aquí con su sesión. Check con dobles: .github/reporte-vivo.js. */
var RV_DIAS_ = 35, RV_HORAS_DIAS_ = 3, RV_CACHE_S_ = 1200, RV_USO_MAX_ = 60000, RV_RECIBOS_MAX_ = 20000, RV_CAMBIOS_PAG_ = 3;

/* Pura. filas de IA_USO → { subs: ['Alma App › Voz', …], uso: [[día, hora | -1, sub, usd, llamadas, ms, con_ms, fallas]], desde }.
   desde: el primer día leído entero (antes, sin dato). ruta(clave) dice el Proyecto › Subproyecto. */
function rvUso_(filas, dias, truncado, ruta) {
  var pos = {}, subs = [], iSub = {}, cel = {}, min = 0, clave = {};
  dias.forEach(function (d, i) { pos[d] = i; });
  (filas || []).forEach(function (v) {
    var t = ropTs_(v[0]); if (!t) return; if (!min || t < min) min = t;
    var d = pos[ropDiaDe_(t)]; if (d == null) return;
    var c = String(v[1] || 'ALMA') + ' · ' + String(v[2] || 'Otro'), s = clave[c] || (clave[c] = String(ruta(c) || 'Otro'));
    if (iSub[s] == null) { iSub[s] = subs.length; subs.push(s); }
    var h = d >= dias.length - RV_HORAS_DIAS_ ? Math.floor(ropHoraDe_(t)) : -1, k = d + '|' + h + '|' + iSub[s];
    var x = cel[k] || (cel[k] = [d, h, iSub[s], 0, 0, 0, 0, 0]), ms = Number(v[11]) || 0;
    x[3] += Number(v[10]) || 0; x[4]++; if (ms) { x[5] += ms; x[6]++; } if (String(v[12]) === 'no') x[7]++;
  });
  return { subs: subs, desde: truncado ? (min ? ropMasDias_(ropDiaDe_(min), 1) : null) : dias[0],
    uso: Object.keys(cel).map(function (k) { var x = cel[k]; x[3] = Math.round(x[3] * 1e4) / 1e4; x[5] = Math.round(x[5]); return x; }) };
}
/* Pura. ALMA_RECIBOS → [[día, hora | -1, canal, pedidos, ms, fallas]]. Nunca sale de aquí el pedido ni la respuesta. */
function rvRecibos_(filas, dias) {
  var pos = {}, cel = {}; dias.forEach(function (d, i) { pos[d] = i; });
  (filas || []).forEach(function (v) {
    var t = ropTs_(v[0]), d = t ? pos[ropDiaDe_(t)] : null; if (d == null) return;
    var c = String(v[1] || 'otro').slice(0, 30), h = d >= dias.length - RV_HORAS_DIAS_ ? Math.floor(ropHoraDe_(t)) : -1, k = d + '|' + h + '|' + c, x = cel[k] || (cel[k] = [d, h, c, 0, 0, 0]);
    x[3]++; x[4] += Number(v[9]) || 0; if (String(v[6]) === 'error') x[5]++;
  });
  return Object.keys(cel).map(function (k) { return cel[k]; });
}
/* Pura. Los días de GASTO_DIAS en corto; el que no está, null. ia: lo medido en IA_USO ese día (para no contarlo dos veces). */
function rvDias_(reps, dias) {
  var por = {}; (reps || []).forEach(function (r) { if (r && r.dia) por[r.dia] = r; });
  return dias.map(function (d) {
    var r = por[d]; if (!r || !r.gasto) return null;
    var L = r.llamadas || {}, ia = null;
    /* Lo medido llamada por llamada (los tokens y la Ruta propia): si los tokens de ese día no se leyeron, no se sabe. */
    var A = r.gasto.proveedores.filter(function (p) { return p.id === 'anthropic'; })[0], leido = !!A && A.lineas.some(function (l) { return l.como === 'medido'; });
    if (leido) { ia = 0; r.gasto.proveedores.forEach(function (p) { if (p.clase === 'alma') p.lineas.forEach(function (l) { if (l.como === 'medido') ia += l.usd || 0; }); }); }
    return { alma: r.gasto.clases.alma.usd, desarrollo: r.gasto.clases.desarrollo.usd, operacion: r.gasto.clases.operacion.usd, ia: ia, faltan: r.gasto.clases.alma.faltan || [],
      prov: r.gasto.proveedores.filter(function (p) { return p.usd > 0; }).map(function (p) { return [p.nombre, p.clase, p.usd]; }),
      llamadas: L.n == null ? null : [L.n, L.minutos || 0, L.cortes || 0] };
  });
}
/* Pura. Lo que contestó la búsqueda de GitHub → [[ms, título, repo, número, subproyecto]] y desde cuándo está completo. */
function rvCambios_(items, total, ruta) {
  var L = (items || []).map(function (x) {
    var m = /repos\/[^\/]+\/([^\/]+)$/.exec(x.repository_url || ''), t = Date.parse((x.pull_request && x.pull_request.merged_at) || x.closed_at || '');
    return t ? [t, String(x.title || '').replace(/\s+/g, ' ').slice(0, 110), m ? m[1] : '', Number(x.number) || 0, ruta(String(x.title || ''))] : null;
  }).filter(Boolean).sort(function (a, b) { return a[0] - b[0]; });
  return { lista: L, desde: total > (items || []).length ? (L.length ? L[0][0] : null) : 0 };
}

function rvHojaCola_(nombre, columnas, max) {
  var sh = ssAlma_().getSheetByName(nombre); if (!sh || sh.getLastRow() < 2) return { filas: [], truncado: false };
  var n = sh.getLastRow(), ini = Math.max(2, n - max + 1);
  return { filas: sh.getRange(ini, 1, n - ini + 1, columnas).getValues(), truncado: ini > 2 };
}
function rvTraerCambios_(desde) {
  var dueno = PropertiesService.getScriptProperties().getProperty('GITHUB_DUENO') || UNIR_DUENO_, L = [], total = 0;
  for (var p = 1; p <= RV_CAMBIOS_PAG_; p++) {
    var j = paraClaudeGh_('/search/issues?sort=updated&order=desc&per_page=100&page=' + p + '&q=' + encodeURIComponent('is:pr is:merged user:' + dueno + ' merged:>=' + desde));
    if (!j) { if (p === 1) return null; break; }
    total = Number(j.total_count) || 0; L = L.concat(j.items || []); if (L.length >= total || !(j.items || []).length) break;
  }
  return { items: L, total: total };
}
function rvAlma_() {
  var ahora = Date.now(), hoy = ropDiaDe_(ahora), dias = rddDias_(ropMasDias_(hoy, -(RV_DIAS_ - 1)), hoy), ini = ropDiaIni_(dias[0]), sin = [];
  var intenta = function (que, fn) { try { return fn(); } catch (e) { sin.push(que); console.error('reporteVivo ' + que + ': ' + e); return null; } };
  var texto = {}, ruta = function (t) { return texto[t] || (texto[t] = proyectoRuta_({ titulo: t }).texto); };
  var del = function (h) { return h.filas.filter(function (v) { return ropTs_(v[0]) >= ini; }); };
  var out = { ok: true, ahora: ahora, dias: dias, dueno: PropertiesService.getScriptProperties().getProperty('GITHUB_DUENO') || UNIR_DUENO_ };
  out.gasto = intenta('gasto', function () { return rvDias_(rddFilas_().map(rddDeFila_), dias); });
  out.ia = intenta('ia', function () { var h = rvHojaCola_('IA_USO', USO_CAB_.length, RV_USO_MAX_); return rvUso_(del(h), dias, h.truncado && ropTs_(h.filas[0][0]) > ini, ruta); });
  out.recibos = intenta('recibos', function () { return rvRecibos_(del(rvHojaCola_(RECIBOS_HOJA_, RECIBOS_CAB_.length, RV_RECIBOS_MAX_)), dias); });
  out.cambios = intenta('cambios', function () { var g = rvTraerCambios_(dias[0]); if (!g) throw new Error('GitHub no contestó'); return rvCambios_(g.items, g.total, ruta); });
  /* Comprobado: lo que alguien vio funcionar en una prueba guiada (la única evidencia de un aparato real, pruebaguiada.js). */
  out.comprobados = intenta('pruebas', function () { return microFilasTodas_().filter(function (m) { return m.prueba && m.prueba.estado === 'funciono' && Number(m.prueba.ts) >= ini; }).map(function (m) { return { id: m.id, nombre: String(m.nombre || '').slice(0, 90), ts: Number(m.prueba.ts), sub: regVista_(m).ruta.texto }; }); });
  out.sin = sin;
  return out;
}
/* { fresco? } → lo de Alma de los últimos RV_DIAS_ días. Solo el administrador principal. */
function reporteVivoApi_(ses, b) {
  if (!paraClaudePrincipalSes_(ses)) return { ok: false, error: 'Solo el administrador principal ve este reporte.' };
  var c = CacheService.getScriptCache(), k = 'rv_alma_1', h = b && b.fresco ? null : c.get(k);
  if (h) try { return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(h), 'application/x-gzip')).getDataAsString('UTF-8')); } catch (e) { console.warn('reporteVivo copia: ' + e); }
  var r = rvAlma_();
  /* Comprimida: entera puede pasar los 100 KB que guarda la caché. A medias (sin alguna fuente) no se guarda. */
  try { if (!r.sin.length) c.put(k, Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(r), 'application/json')).getBytes()), RV_CACHE_S_); } catch (e) { console.warn('reporteVivo caché: ' + e); }
  return r;
}
