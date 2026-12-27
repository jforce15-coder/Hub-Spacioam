/* ═══ MODELOS 3D DE UN PROYECTO ═════════════════════════════════════════════════════════════════════════════
   Juan (24-dic-2026, «Hub › Proyectos: modelos 3D»): de las fotos de referencia de un proyecto a su lista de piezas,
   sus builds y la vista 3D dentro del proyecto (alma/modelo3d.html). Parte 1 (specs/2026-12-24-modelos-3d):
   - Un **Modelo 3D** es una lista de piezas del modelo: cajas con nombre, cantidad, medidas en mm (ancho, alto, fondo),
     dónde va (x, y, z en mm, desde la esquina de abajo a la izquierda y al frente), material y color. Nada más: así
     cualquier cerebro lo puede armar a partir de fotos y la página lo dibuja sin librerías.
   - Cada vez que se guarda uno para el mismo proyecto nace un **Build** nuevo (1, 2, 3…): nunca se pisa el anterior.
   - De las fotos a la lista de piezas lo arma Claudio (la sesión o la rutina, que mira las fotos) y lo guarda con el
     robot `modelo3d_guardar`: no gasta la API del Hub (su tope de diciembre ya se llenó; memoria privada).
   - Solo el administrador principal lo ve (`modelo3dVer`). Hoja ALMA_MODELOS_3D. Una sola función valida (m3dValidar_)
     y una sola arma la lista de piezas agrupada (m3dLista_): la página solo dibuja. */

var M3D_CAB_ = ['proyecto', 'build', 'creado', 'titulo', 'fuente', 'referencias', 'modelo', 'nota'];
var M3D_MAX_PIEZAS_ = 200, M3D_MAX_MM_ = 20000, M3D_MAX_JSON_ = 45000;   // una celda de Sheets aguanta 50 000 caracteres
function m3dHoja_() { return hojaCrear_('ALMA_MODELOS_3D', M3D_CAB_); }

function m3dTexto_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max); }
function m3dCelda_(t) { return /^[=+\-@]/.test(t) ? "'" + t : t; }   // que Sheets no lo lea como fórmula
function m3dNum_(v) { var n = Number(v); return isFinite(n) ? Math.round(n * 10) / 10 : NaN; }

/* Revisa y limpia un modelo. Devuelve { ok, modelo } o { ok:false, error } con lo que hay que arreglar. */
function m3dValidar_(m) {
  if (!m || typeof m !== 'object') return { ok: false, error: 'Falta el modelo: { titulo, piezas: [{ nombre, medidas:[ancho,alto,fondo], pos:[x,y,z] }] } en mm.' };
  var P = Array.isArray(m.piezas) ? m.piezas : [];
  if (!P.length) return { ok: false, error: 'El modelo no trae piezas.' };
  if (P.length > M3D_MAX_PIEZAS_) return { ok: false, error: 'Son ' + P.length + ' piezas; el máximo es ' + M3D_MAX_PIEZAS_ + '. Junta las iguales con «cant».' };
  var out = [], err = '';
  P.some(function (p, i) {
    var q = 'La pieza ' + (i + 1);
    if (!p || typeof p !== 'object') { err = q + ' no es un objeto.'; return true; }
    var nombre = m3dTexto_(p.nombre, 60); if (!nombre) { err = q + ' no tiene nombre.'; return true; }
    var med = Array.isArray(p.medidas) ? p.medidas.map(m3dNum_) : [];
    if (med.length !== 3 || med.some(function (x) { return !(x > 0 && x <= M3D_MAX_MM_); })) { err = q + ' («' + nombre + '»): medidas van como [ancho, alto, fondo] en mm, mayores que 0 y hasta ' + M3D_MAX_MM_ + '.'; return true; }
    var pos = p.pos == null ? [0, 0, 0] : Array.isArray(p.pos) ? p.pos.map(m3dNum_) : [];
    if (pos.length !== 3 || pos.some(function (x) { return !(Math.abs(x) <= M3D_MAX_MM_); })) { err = q + ' («' + nombre + '»): pos va como [x, y, z] en mm, entre -' + M3D_MAX_MM_ + ' y ' + M3D_MAX_MM_ + '.'; return true; }
    var cant = p.cant == null ? 1 : Number(p.cant);
    if (!(cant >= 1 && cant <= 999 && Math.floor(cant) === cant)) { err = q + ' («' + nombre + '»): cant es un entero de 1 a 999.'; return true; }
    var color = /^#[0-9a-fA-F]{6}$/.test(String(p.color || '')) ? String(p.color).toUpperCase() : '';
    out.push({ nombre: nombre, cant: cant, medidas: med, pos: pos, material: m3dTexto_(p.material, 40), color: color, nota: m3dTexto_(p.nota, 120) });
    return false;
  });
  if (err) return { ok: false, error: err };
  var modelo = { titulo: m3dTexto_(m.titulo, 60), unidad: 'mm', piezas: out };
  if (JSON.stringify(modelo).length > M3D_MAX_JSON_) return { ok: false, error: 'El modelo es muy grande para guardarse; junta piezas iguales con «cant» o acorta las notas.' };
  return { ok: true, modelo: modelo };
}

/* La lista de piezas: las iguales (nombre, medidas y material) se juntan; con el total y el tamaño de todo el modelo.
   Las piezas que se repiten con «cant» se dibujan una vez (cant es para la lista y la compra, no para la vista). */
function m3dLista_(modelo) {
  var por = {}, orden = [], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  (modelo.piezas || []).forEach(function (p) {
    var k = [p.nombre.toLowerCase(), p.medidas.join('x'), p.material.toLowerCase()].join('|');
    if (!por[k]) { por[k] = { nombre: p.nombre, medidas: p.medidas.slice(), material: p.material, cant: 0 }; orden.push(k); }
    por[k].cant += p.cant;
    for (var e = 0; e < 3; e++) { min[e] = Math.min(min[e], p.pos[e]); max[e] = Math.max(max[e], p.pos[e] + p.medidas[e]); }
  });
  var filas = orden.map(function (k) { return por[k]; });
  return { filas: filas, total: filas.reduce(function (s, f) { return s + f.cant; }, 0), tamano: min[0] === Infinity ? [0, 0, 0] : [0, 1, 2].map(function (e) { return Math.round(max[e] - min[e]); }) };
}

function m3dFilas_(proyecto) {
  var sh = m3dHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  var clave = proyecto == null ? null : m3dTexto_(proyecto, 80).toLowerCase();
  return sh.getRange(2, 1, n - 1, M3D_CAB_.length).getValues()
    .filter(function (v) { return clave === null || String(v[0]).toLowerCase() === clave; })
    .map(function (v) { return { proyecto: String(v[0]), build: Number(v[1]) || 0, creado: v[2] instanceof Date ? v[2].toISOString() : String(v[2]), titulo: String(v[3]), fuente: String(v[4]), referencias: String(v[5]), modelo: String(v[6]), nota: String(v[7]) }; });
}

/* Robot (Claudio): { proyecto, modelo, fuente?, referencias?: [ids o descripciones de las fotos], nota? } → un Build nuevo. */
function m3dGuardarRobot_(b) {
  var proyecto = m3dTexto_(b && b.proyecto, 80); if (!proyecto) return { ok: false, error: 'Falta «proyecto» (el nombre del proyecto).' };
  var v = m3dValidar_(b.modelo); if (!v.ok) return v;
  var refs = (Array.isArray(b.referencias) ? b.referencias : []).slice(0, 20).map(function (r) { return m3dTexto_(r, 200); }).filter(String);
  var build = conCandado_(function () {   // dos guardados a la vez no sacan el mismo número de build (candado.js)
    var n = m3dFilas_(proyecto).reduce(function (s, f) { return Math.max(s, f.build); }, 0) + 1;
    m3dHoja_().appendRow([m3dCelda_(proyecto), n, new Date().toISOString(), m3dCelda_(v.modelo.titulo), m3dCelda_(m3dTexto_(b.fuente || 'Claudio', 40)), JSON.stringify(refs), JSON.stringify(v.modelo), m3dCelda_(m3dTexto_(b.nota, 300))]);
    return n;
  }, { espera: 10000 });
  var L = m3dLista_(v.modelo);
  return { ok: true, proyecto: proyecto, build: build, piezas: L.total, tamano_mm: L.tamano, url: m3dUrl_(proyecto, build) };
}
function m3dUrl_(proyecto, build) { return 'https://hub.spacioam.com/alma/modelo3d.html?p=' + encodeURIComponent(proyecto) + (build ? '&b=' + build : ''); }

/* Lo que ve la página: sin proyecto, los proyectos con modelo; con proyecto, sus builds y el elegido (o el último). */
function m3dVer_(b) {
  var proyecto = m3dTexto_(b && b.proyecto, 80);
  if (!proyecto) {
    var por = {}, orden = [];
    m3dFilas_(null).forEach(function (f) { var k = f.proyecto.toLowerCase(); if (!por[k]) { por[k] = { proyecto: f.proyecto, builds: 0, ultimo: '' }; orden.push(k); } por[k].builds++; if (f.creado > por[k].ultimo) por[k].ultimo = f.creado; });
    return { ok: true, proyectos: orden.map(function (k) { return por[k]; }).sort(function (x, y) { return x.ultimo < y.ultimo ? 1 : -1; }) };
  }
  var F = m3dFilas_(proyecto).sort(function (x, y) { return x.build - y.build; });
  if (!F.length) return { ok: true, proyecto: proyecto, builds: [], modelo: null };
  var pedido = Number(b.build) || 0, f = F.filter(function (x) { return x.build === pedido; })[0] || F[F.length - 1], modelo = null;
  try { modelo = JSON.parse(f.modelo); } catch (e) { return { ok: false, error: 'El build ' + f.build + ' de «' + f.proyecto + '» no se pudo leer.' }; }
  var refs = []; try { refs = JSON.parse(f.referencias || '[]'); } catch (e) {}
  return { ok: true, proyecto: f.proyecto, build: f.build, builds: F.map(function (x) { return { build: x.build, creado: x.creado, titulo: x.titulo, fuente: x.fuente }; }),
    modelo: modelo, lista: m3dLista_(modelo), fuente: f.fuente, nota: f.nota, referencias: refs.length, creado: f.creado };
}
function m3dVerApi_(ses, b) {
  if (!ses) return { ok: false, error: VOZ_SIN_SESION_ };
  var adm = vozWebAdmin_(ses);
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'Los modelos 3D son solo para el administrador principal.' };
  return m3dVer_(b);
}

/* Para el resumen de un proyecto personal (proyVer_): si tiene modelo, su enlace. */
function m3dDeProyecto_(proyecto) {
  try { var F = m3dFilas_(proyecto); return F.length ? { builds: F.length, url: m3dUrl_(F[0].proyecto, 0) } : null; } catch (e) { return null; }
}
