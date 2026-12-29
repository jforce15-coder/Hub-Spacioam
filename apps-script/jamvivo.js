/* ═══ El En vivo de Jam Studio, en el Hub (18-dic-2026) ═══
   Decisión 122 (docs/decisiones/122-en-vivo-de-jam-studio.md). Jam Studio (alma/musica-estudio.html,
   js/jam-vivo.js) abre un En vivo: el video y el audio van de aparato a aparato con PeerJS (como la Sala de Alma); aquí solo
   se guarda quién lo abrió, quién pidió unirse, que aceptó que se graba y si lo dejaron pasar. La grabación usa la reunión
   de la Sala (reunion.js: reunionAbrirApi_ / reunionGrabar / reunionGuardar) al Drive privado de alma@.
     jamVivoAbrir   { id? }                                  → { id, codigo, reunion{id, llave}, enlace }  solo el principal
     jamVivoUnirse  { codigo, acepto:true, medios, instrumento } → { ficha, nombre }   una cuenta de Alma (con sesión)
     jamVivoEstado  { id }                                   → { estado, personas[] } (sin correos)        solo el principal
     jamVivoAprobar { id, ficha, si }                        → dejar pasar o no                             solo el principal
     jamVivoCerrar  { id }                                   → terminada                                    solo el principal
   Robot (dsBotApi_): jam_vivo_lista { dias? } → id, código, fechas, estado y cuántas personas (sin nombres).
   hubApi_ deja pasar sin sesión con la llave pública del cliente: por eso cada función revisa la sesión ella misma.
   La hoja ALMA_JAM_VIVO es privada; el repo es público: aquí nunca van nombres ni textos de una sesión. */
var JAMV_HOJA_ = 'ALMA_JAM_VIVO';
var JAMV_CAB_ = ['id', 'codigo', 'reunion', 'creada', 'actualizada', 'anfitrion', 'estado', 'personas'];
var JAMV_TOPES_ = { horas: 8, personas: 30, celda: 20000, instrumento: 20, nombre: 40 };
var JAMV_MEDIOS_ = ['audio', 'audio_camara'];

function jamVivoHoja_() { return hojaCrear_(JAMV_HOJA_, JAMV_CAB_); }
function jamVivoCodigoOk_(c) { c = String(c || ''); return /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(c) ? c : ''; }
function jamVivoIdOk_(s) { s = String(s || ''); return /^jv-[a-z0-9]{6,30}$/.test(s) ? s : ''; }
function jamVivoJSON_(t, d) { try { var o = JSON.parse(String(t || '')); return o == null ? d : o; } catch (e) { return d; } }
function jamVivoTexto_(t, max) { t = String(t == null ? '' : t).replace(/[\u0000-\u001f]/g, '').trim().slice(0, max); return /^[=+\-@]/.test(t) ? "'" + t : t; }
/* El código, como el de la Sala (abc-defg-hij), con letras al azar de verdad (getUuid) */
function jamVivoCodigoNuevo_() {
  var L = 'abcdefghijkmnopqrstuvwxyz', h = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''), s = '';
  for (var i = 0; i < 10; i++) s += L[parseInt(h.substr(i * 2, 2), 16) % L.length];
  return s.slice(0, 3) + '-' + s.slice(3, 7) + '-' + s.slice(7, 10);
}

function jamVivoFilas_() {
  var sh = jamVivoHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, JAMV_CAB_.length).getValues().map(function (r, i) {
    var o = { fila: i + 2 }; JAMV_CAB_.forEach(function (k, j) { o[k] = r[j]; });
    o.creada = String(o.creada instanceof Date ? o.creada.toISOString() : o.creada || '');
    o.actualizada = String(o.actualizada instanceof Date ? o.actualizada.toISOString() : o.actualizada || '');
    o.personas = jamVivoJSON_(o.personas, []); if (!Array.isArray(o.personas)) o.personas = [];
    return o;
  });
}
function jamVivoAbierta_(r) { return r && String(r.estado) === 'abierta' && Date.now() - new Date(r.creada).getTime() < JAMV_TOPES_.horas * 3600000; }
function jamVivoEscribir_(r) {
  var ps = JSON.stringify((r.personas || []).slice(-JAMV_TOPES_.personas));
  while (ps.length > JAMV_TOPES_.celda && r.personas.length > 1) { r.personas = r.personas.slice(1); ps = JSON.stringify(r.personas); }
  jamVivoHoja_().getRange(r.fila, 1, 1, JAMV_CAB_.length).setValues(celdaSegura_([[r.id, r.codigo, r.reunion, r.creada, new Date().toISOString(), r.anfitrion, r.estado, ps]], true));
}
/* Solo el principal que lo abrió (el anfitrión) */
function jamVivoDelAnfitrion_(ses, b) {
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { error: 'Solo el administrador principal maneja el En vivo de Jam Studio.' };
  var id = jamVivoIdOk_(b && b.id); if (!id) return { error: 'En vivo no válido.' };
  var r = jamVivoFilas_().filter(function (x) { return String(x.id) === id; })[0]; if (!r) return { error: 'No encuentro ese En vivo.' };
  return { r: r, adm: adm };
}

function jamVivoAbrirApi_(ses, b) {
  b = b || {};
  var adm = paraClaudePrincipalSes_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal abre el En vivo de Jam Studio.' };
  var email = String(adm.email || ses.email || '').toLowerCase();
  var soltar = candadoTomar_(10000, { lanzar: true });
  var r;
  try {
    var pedido = jamVivoIdOk_(b.id);
    r = jamVivoFilas_().filter(function (x) { return String(x.id) === pedido && jamVivoAbierta_(x) && String(x.anfitrion) === email; })[0] || null;   // recargó: la misma sesión
    if (!r) {
      var id = 'jv-' + Utilities.formatDate(new Date(), 'Etc/UTC', 'yyMMdd') + Utilities.getUuid().replace(/-/g, '').slice(0, 10).toLowerCase();
      var ahora = new Date().toISOString();
      r = { id: id, codigo: jamVivoCodigoNuevo_(), reunion: '', creada: ahora, anfitrion: email, estado: 'abierta', personas: [] };
      jamVivoHoja_().appendRow([r.id, r.codigo, '', ahora, ahora, email, 'abierta', '[]']);
      r.fila = jamVivoHoja_().getLastRow();
    }
  } finally { soltar(); }
  /* la grabación va por la reunión de la Sala (reunion.js): su llave cambia cada vez que se abre */
  /* la sala empieza con «jam» (en reunion_lista se distingue de una reunión de la Sala) y es nueva cada vez que se abre:
     si quien lo abrió recarga, su grabación empieza en otra reunión y no pisa las partes que ya subió */
  var reu = reunionAbrirApi_(ses, { sala: 'jam' + Utilities.getUuid().replace(/[^a-f0-9]/g, '').slice(0, 6) + '-' + r.codigo });
  if (reu && reu.ok && reu.id !== r.reunion) {
    var soltar2 = candadoTomar_(10000, { lanzar: true });
    try { var r2 = jamVivoFilas_().filter(function (x) { return String(x.id) === r.id; })[0]; if (r2) { r2.reunion = reu.id; jamVivoEscribir_(r2); } } finally { soltar2(); }
  }
  return { ok: true, id: r.id, codigo: r.codigo, nombre: jamVivoTexto_(String(adm.nombre || '').split(' ')[0], JAMV_TOPES_.nombre), reunion: reu && reu.ok ? { id: reu.id, llave: reu.llave } : null,
    enlace: 'https://hub.spacioam.com/alma/musica-estudio.html?vivo=' + r.codigo };
}

function jamVivoUnirseApi_(ses, b) {
  b = b || {};
  if (!(ses && ses.email)) return { ok: false, error: 'cuenta', texto: 'El En vivo de Jam Studio es para cuentas de Alma: abre el enlace en la app de Alma.' };
  if (b.acepto !== true) return { ok: false, error: 'acepta', texto: 'Para entrar hay que aceptar que la sesión se graba.' };
  var codigo = jamVivoCodigoOk_(b.codigo); if (!codigo) return { ok: false, error: 'codigo', texto: 'Ese enlace no es de un En vivo.' };
  var medios = JAMV_MEDIOS_.indexOf(String(b.medios)) >= 0 ? String(b.medios) : 'audio';
  var instrumento = jamVivoTexto_(b.instrumento, JAMV_TOPES_.instrumento);
  var email = String(ses.email).toLowerCase(), adm = null; try { adm = adminPorEmail_(email); } catch (e) { adm = null; }
  var nombre = jamVivoTexto_((adm && adm.nombre) || ses.nombre || email.split('@')[0], JAMV_TOPES_.nombre).split(' ')[0];
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var r = jamVivoFilas_().filter(function (x) { return String(x.codigo) === codigo && jamVivoAbierta_(x); })[0];
    if (!r) return { ok: false, error: 'cerrado', texto: 'Ese En vivo ya terminó.' };
    if (r.personas.length >= JAMV_TOPES_.personas) return { ok: false, error: 'lleno', texto: 'Ese En vivo ya no recibe más pedidos.' };
    var ya = r.personas.filter(function (p) { return p.email === email && !p.salio && p.aprobado !== false; })[0];
    if (ya) { ya.medios = medios; ya.instrumento = instrumento; ya.acepto = new Date().toISOString(); jamVivoEscribir_(r); return { ok: true, ficha: ya.ficha, secreto: ya.secreto, nombre: nombre }; }   // recargó o volvió a tocar: la misma ficha
    var ficha = Utilities.getUuid().replace(/-/g, '').slice(0, 24), secreto = Utilities.getUuid().replace(/-/g, '');
    r.personas.push({ ficha: ficha, secreto: secreto, email: email, nombre: nombre, medios: medios, instrumento: instrumento, acepto: new Date().toISOString(), aprobado: null, entro: '', salio: '' });
    jamVivoEscribir_(r);
    return { ok: true, ficha: ficha, secreto: secreto, nombre: nombre };   // el secreto: con él quien abrió prueba que es él (js/jam-vivo.js, prueba)
  } finally { soltar(); }
}

function jamVivoEstadoApi_(ses, b) {
  var a = jamVivoDelAnfitrion_(ses, b); if (a.error) return { ok: false, error: a.error };
  return { ok: true, estado: String(a.r.estado), personas: a.r.personas.map(function (p) {
    return { ficha: p.ficha, secreto: p.secreto || '', nombre: String(p.nombre || '').replace(/^'/, ''), medios: p.medios, instrumento: String(p.instrumento || '').replace(/^'/, ''), aprobado: p.aprobado, acepto: p.acepto };
  }) };
}

function jamVivoAprobarApi_(ses, b) {
  b = b || {};
  var a = jamVivoDelAnfitrion_(ses, b); if (a.error) return { ok: false, error: a.error };
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var r = jamVivoFilas_().filter(function (x) { return String(x.id) === String(a.r.id); })[0];
    if (!jamVivoAbierta_(r)) return { ok: false, error: 'Ese En vivo ya terminó.' };
    var p = r.personas.filter(function (x) { return x.ficha === String(b.ficha || ''); })[0]; if (!p) return { ok: false, error: 'No encuentro ese pedido.' };
    p.aprobado = b.si === true; if (p.aprobado && !p.entro) p.entro = new Date().toISOString();
    jamVivoEscribir_(r);
    return { ok: true };
  } finally { soltar(); }
}

function jamVivoCerrarApi_(ses, b) {
  var a = jamVivoDelAnfitrion_(ses, b); if (a.error) return { ok: false, error: a.error };
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var r = jamVivoFilas_().filter(function (x) { return String(x.id) === String(a.r.id); })[0], ahora = new Date().toISOString();
    r.estado = 'terminada'; r.personas.forEach(function (p) { if (p.entro && !p.salio) p.salio = ahora; });
    jamVivoEscribir_(r);
    return { ok: true };
  } finally { soltar(); }
}

/* ── Robot: la lista (privado: solo con la llave del robot; sin nombres) ── */
function jamVivoRobot_(body) {
  var dias = Math.min(365, Math.max(1, Number(body && body.dias) || 30)), desde = Date.now() - dias * 86400000;
  var l = jamVivoFilas_().filter(function (r) { return new Date(r.creada).getTime() >= desde; }).sort(function (a, c) { return a.creada < c.creada ? 1 : -1; }).slice(0, 50);
  return { ok: true, sesiones: l.map(function (r) {
    return { id: String(r.id), codigo: String(r.codigo), reunion: String(r.reunion || ''), creada: r.creada, actualizada: r.actualizada, estado: String(r.estado),
      pedidos: r.personas.length, entraron: r.personas.filter(function (p) { return p.aprobado === true; }).length };
  }) };
}
