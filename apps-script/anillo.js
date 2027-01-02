/* ═══ 21 · PRUEBA DEL ANILLO (QRing / Colmi) ═══════════════════════════════════════════════════════════════
   La página hub.spacioam.com/anillo/ (abierta en Bluefy, que sí deja usar Bluetooth en el iPhone) se conecta al anillo
   de Juan, lee su acelerómetro y lo que manda al tocarlo o girarlo, y guarda aquí lo que pasó para que Claude lo lea
   sin capturas. Solo es diagnóstico: entra con la sesión del administrador principal (anilloSoloPrincipal_), se limita el
   tamaño y la frecuencia, y se guarda en la hoja ALMA_ANILLO. Claude lo lee con el robot (dsBot · action «anillo»). */

var ANILLO_CAB_ = ['fecha', 'sesion', 'equipo', 'eventos'];
function anilloGuardar_(ses, body) {
  var no = anilloSoloPrincipal_(ses); if (no) return no;
  var c = CacheService.getScriptCache(), k = 'anillo_rate_' + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0);
  if (n > 40) return { ok: false, error: 'demasiados' };
  c.put(k, String(n + 1), 120);
  var ev = body.eventos; if (!Array.isArray(ev) || !ev.length) return { ok: true, vacio: true };
  var txt = JSON.stringify(ev.slice(0, 400)); if (txt.length > 45000) txt = txt.slice(0, 45000);
  try {
    var shA = hojaCrear_('ALMA_ANILLO', ANILLO_CAB_);
    shA.appendRow(celdaSegura_([new Date().toISOString(), String(body.sesion || '').slice(0, 40), String(body.equipo || '').slice(0, 160), txt]));
    if (shA.getLastRow() > 1200) shA.deleteRows(2, 200);   // anilloLeer_ lee como mucho 200: lo viejo sobra y llena el tope de celdas del libro
  } catch (e) { return { ok: false, error: String(e) }; }
  return { ok: true };
}
/* Robot: las últimas filas (por defecto 30) para leer una prueba completa, los pasos de la voz de la app (y aparte los
   últimos cierres de llamada: cortes), el último
   Diagnóstico del anillo por Bluetooth de cada usuario (ble, abajo), el último del Explorador del estabilizador
   (estabilizador, abajo) y la última Lectura del anillo (resumen, abajo). */
function anilloLeer_(n) {
  var app = {}, ble = {}, res = {}, cortes = {}, estab = {}; try { app = anilloPasosLeer_(); } catch (e) {} try { ble = anilloBleLeer_(); } catch (e) {}
  try { estab = anilloBleLeer_('ESTAB_BLE_'); } catch (e) {}   // el Explorador del estabilizador (abajo)
  try { cortes = anilloCortesLeer_(); } catch (e) {}
  try { var tp = PropertiesService.getScriptProperties().getProperties(); Object.keys(tp).filter(function (k) { return k.indexOf('ANILLO_RES_') === 0; }).forEach(function (k) { try { res[k.slice(11)] = JSON.parse(tp[k]); } catch (e) {} }); } catch (e) {}
  var sh = ssAlma_().getSheetByName('ALMA_ANILLO'); if (!sh || sh.getLastRow() < 2) return { ok: true, filas: [], app: app, cortes: cortes, ble: ble, estabilizador: estab, resumen: res };
  n = Math.min(200, Number(n) || 30);
  var desde = Math.max(2, sh.getLastRow() - n + 1);
  var v = sh.getRange(desde, 1, sh.getLastRow() - desde + 1, 4).getValues();
  return { ok: true, app: app, cortes: cortes, ble: ble, estabilizador: estab, resumen: res, filas: v.map(function (r) { var e = []; try { e = JSON.parse(r[3]); } catch (x) {} return { fecha: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), sesion: String(r[1]), equipo: String(r[2]), eventos: e }; }) };
}

/* ── Los pasos de la voz de la app de Alma (Juan, 16-nov-2026: el anillo deja de responder y nadie sabía por qué) ──
   La app manda con vozAvisos (voz.js) los pasos nuevos de su voz («El anillo encendió el modo conferencia», «Otra app tomó
   el audio…»), ya sin datos personales (PasosAnillo.swift). Aquí se limpian otra vez y se guardan los últimos
   ANILLO_PASOS_MAX_ por usuario, con origen «app», en la propiedad ANILLO_APP_<clave> (la clave no es el correo). El robot
   los lee junto con las filas de ALMA_ANILLO (anilloLeer_, dsBot · action «anillo»). */
var ANILLO_PASOS_MAX_ = 30;
function anilloPasoLimpio_(t) {
  return String(t == null ? '' : t).replace(/«[^»]*»/g, '«…»').replace(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi, '(correo)')
    .replace(/https?:\/\/\S+/g, '(enlace)').replace(/\s+/g, ' ').trim().slice(0, 160);
}
/* Guardia 19-nov-2026: la llamada se cortó (1006) y no se pudo ver por qué: las líneas «Voz enviada: 10 s en 10 s» (una cada
   10 s) llenaban los 30 pasos y el cierre se borró con la llamada siguiente. Ahora (1) las «Voz enviada» normales (9 s o más
   de 10) no se guardan, solo las raras (el micrófono mandó poco), y (2) cada cierre de llamada (corte, socket caído, la app
   se cerró, llamada terminada…) se guarda aparte con los pasos que lo antecedieron, en ANILLO_CORTE_<clave>: los últimos
   ANILLO_CORTES_MAX_ cierres, así la llamada siguiente no lo borra. El robot los lee con «anillo» (campo cortes). Guardia 13-dic-2026 (ronda 21:45 UTC): con 3 se borró el corte 1006 de
   las 21:03 antes de leerlo; ahora 5 cierres con 9 pasos cada uno (caben en los 8 500 caracteres de la propiedad; si no
   caben, el bucle de abajo quita los más viejos). */
var ANILLO_CORTES_MAX_ = 5, ANILLO_CORTE_PASOS_ = 9, ANILLO_CORTE_LARGO_ = 8500;
var ANILLO_CIERRE_RE_ = /socket ca[ií]do|cierre del socket|llamada terminada|la app se cerr[oó]|se cort[oó]|ios interrumpi[oó]|^(\d\d:\d\d:\d\d )?error:/i;
function anilloVozNormal_(t) {
  var m = /^(\d\d:\d\d:\d\d )?Voz enviada: (\d+(?:[.,]\d+)?) s en 10 s$/.exec(t);
  return !!m && Number(m[2].replace(',', '.')) >= 9;
}
function anilloEsCierre_(t) { return ANILLO_CIERRE_RE_.test(String(t || '')); }
/* Guardia 17-dic-2026 (#1526, no quedó rastro del corte): la app vuelve a mandar pasos que ya llegaron (si no encuentra el
   último enviado, o si el Hub tardó en contestar, manda todo otra vez). Cada vuelta entraba como nueva: la misma llamada
   quedaba tres veces en los cierres y sacaba a los cortes de antes, y los 9 pasos de un cierre eran copias. Un paso con su
   hora («13:59:37 …») que ya está en el registro no se guarda otra vez. */
var ANILLO_HORA_RE_ = /^\d\d:\d\d:\d\d /;
/* Desde el 18-dic-2026 (#1877) también la llamada web del Hub (js/alma-voz.js, acción vozWebPasos) con origen «web». */
function anilloPasosGuardar_(adm, pasos, anillo, origen) {
  if (!adm || !adm.email || !Array.isArray(pasos)) return 0;
  var nuevos = pasos.slice(-30).map(anilloPasoLimpio_).filter(function (t) { return t && !anilloVozNormal_(t); }); if (!nuevos.length) return 0;
  var p = PropertiesService.getScriptProperties(), clave = retClave_(adm).slice(8), k = 'ANILLO_APP_' + clave, l = [];
  try { l = JSON.parse(p.getProperty(k) || '[]') || []; } catch (e) {}
  var ya = {}; l.forEach(function (x) { if (x && ANILLO_HORA_RE_.test(String(x.paso))) ya[x.paso] = 1; });
  nuevos = nuevos.filter(function (t) { return !ya[t]; }); if (!nuevos.length) return 0;
  var f = new Date().toISOString(), antes = l.length;
  nuevos.forEach(function (t) { l.push({ f: f, origen: (origen === 'web' ? 'web' : 'app'), anillo: anillo === true, paso: t }); });
  // Cada cierre, con los pasos que lo antecedieron (de esta tanda y de las anteriores), en su propia propiedad.
  var cierres = [];
  for (var i = antes; i < l.length; i++) if (anilloEsCierre_(l[i].paso)) cierres.push({ f: f, cierre: l[i].paso, pasos: l.slice(Math.max(0, i - ANILLO_CORTE_PASOS_), i + 1).map(function (x) { return x.paso; }) });
  if (cierres.length) anilloCortesGuardar_(p, 'ANILLO_CORTE_' + clave, cierres);
  p.setProperty(k, JSON.stringify(l.slice(-ANILLO_PASOS_MAX_)));
  return nuevos.length;
}
/* Pasos de la llamada web (guardia 18-dic-2026, #1877): la página del Hub cuenta cómo terminó su llamada con Alma (motivo,
   si llegó audio del micrófono, si la página quedó oculta). Sin texto de la conversación ni datos personales. */
function vozWebAnillo_(ses, b) {
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'usuario' };
  var pasos = Array.isArray(b && b.pasos) ? b.pasos.slice(-20).map(function (t) { return String(t || '').slice(0, 160); }) : [];
  if (!pasos.length) return { ok: true, n: 0 };
  return { ok: true, n: anilloPasosGuardar_(adm, pasos, false, 'web') };
}
/* Los cierres de una misma llamada seguidos (corte → «Llamada terminada») se juntan en uno: el último, con sus pasos.
   Un cierre que ya está (mismo texto, con su hora) no entra otra vez (guardia 17-dic-2026, #1526). */
function anilloCortesGuardar_(p, k, cierres) {
  var l = [];
  try { l = JSON.parse(p.getProperty(k) || '[]') || []; } catch (e) {}
  cierres.forEach(function (c) {
    if (l.some(function (x) { return x && x.cierre === c.cierre; })) return;   // el mismo cierre otra vez (la app lo volvió a mandar): se queda el primero
    var u = l[l.length - 1];
    if (u && u.pasos && c.pasos.indexOf(u.cierre) >= 0) l[l.length - 1] = c; else l.push(c);
  });
  l = l.slice(-ANILLO_CORTES_MAX_);
  while (l.length > 1 && JSON.stringify(l).length > ANILLO_CORTE_LARGO_) l.shift();
  while (JSON.stringify(l).length > ANILLO_CORTE_LARGO_ && l[0].pasos.length > 1) l[0].pasos.shift();
  p.setProperty(k, JSON.stringify(l));
}
function anilloPasosLeer_() {
  var t = PropertiesService.getScriptProperties().getProperties(), r = {};
  Object.keys(t).filter(function (k) { return k.indexOf('ANILLO_APP_') === 0; }).forEach(function (k) { try { r[k.slice(11)] = JSON.parse(t[k]); } catch (e) {} });
  return r;
}
function anilloCortesLeer_() {
  var t = PropertiesService.getScriptProperties().getProperties(), r = {};
  Object.keys(t).filter(function (k) { return k.indexOf('ANILLO_CORTE_') === 0; }).forEach(function (k) { try { r[k.slice(13)] = JSON.parse(t[k]); } catch (e) {} });
  return r;
}

/* ── Diagnóstico del anillo (Bluetooth) (Juan, 16-nov-2026, ticket #29 paso 1) ────────────────────────────────────────
   Hoy el anillo llega a la app como control de música y otra app de audio (Spotify) se lo quita. Juan aprobó leerlo directo
   por Bluetooth; antes hay que saber qué manda. En la app, Ajustes → Alma con el anillo → «Diagnóstico del anillo
   (Bluetooth)» (DiagnosticoAnillo.swift) se conecta, se suscribe a todo y anota lo que llega con las marcas de Juan
   («1 toque», «2 toques», «largo»). «Mandar al Hub» llega aquí (action anilloBle, con la sesión del administrador
   principal) y se guarda SOLO el último diagnóstico por usuario en la propiedad ANILLO_BLE_<clave> (la clave no es el correo), recortado para que quepa (una
   propiedad aguanta ~9 KB). El robot lo lee con «anillo» (anilloLeer_, campo ble) para mapear los toques (paso 2).
   Sin datos personales: solo los campos conocidos, sin correos, enlaces ni teléfonos, y el nombre del aparato se quita si
   lleva «de …» o «'s» (la app ya quita los que parecen de persona). */
var ANILLO_BLE_MAX_ = 8500;
/* Lo que la app manda del anillo y del estabilizador entra solo con la sesión del administrador principal. Devuelve null si
   puede, o lo que se contesta. Sin sesión se contesta antes de vozWebAdmin_, que con la llave del Hub toma al principal. */
function anilloSoloPrincipal_(ses) {
  if (!ses || !ses.email) return { ok: false, error: 'Entra a Alma con tu sesión y vuelve a intentar.', codigo: 'sin_sesion' };
  return esAdminPrincipal_(vozWebAdmin_(ses)) ? null : { ok: false, error: 'Solo el administrador principal.', codigo: 'no_principal' };
}
function anilloBleTexto_(t, n) {
  return String(t == null ? '' : t).replace(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi, '(correo)').replace(/https?:\/\/\S+/g, '(enlace)')
    .replace(/\+?\d[\d \-]{6,}\d/g, '(número)').replace(/\s+/g, ' ').trim().slice(0, n || 60);
}
function anilloBleUuid_(t) { return String(t == null ? '' : t).toUpperCase().replace(/[^0-9A-F-]/g, '').slice(0, 36); }
function anilloBleHex_(t, n) { return String(t == null ? '' : t).toLowerCase().replace(/[^0-9a-f]/g, '').slice(0, n || 64); }
function anilloBleNum_(t) { var n = Number(t); return isFinite(n) ? Math.round(n * 100) / 100 : 0; }
/* Solo los campos conocidos del registro (DiagAnillo.registro en la app), cada uno limpio y con tope. hexMax: 64 (el anillo)
   o 128 (el estabilizador: su actitud mide 58 bytes). repetidos: los paquetes iguales que la app no mandó (Estab.Filtro). */
function anilloBleOrdenar_(d, hexMax) {
  var dp = d.dispositivo || {}, vd = d.veredicto || {}, nombre = anilloBleTexto_(dp.nombre, 40);
  if (/\sdel?\s|['’]s\b/i.test(' ' + nombre + ' ')) nombre = '(nombre quitado)';
  var claves = ['solo_hid', 'propio', 'estandar', 'nada'];
  return {
    v: 1, f: new Date().toISOString(), f_app: anilloBleTexto_(d.f, 30), app: anilloBleTexto_(d.app, 20),
    dispositivo: { nombre: nombre, fabricante: anilloBleTexto_(dp.fabricante, 40), modelo: anilloBleTexto_(dp.modelo, 40),
      firmware: anilloBleTexto_(dp.firmware, 40), senal: anilloBleNum_(dp.senal), porHID: dp.porHID === true },
    veredicto: { clave: claves.indexOf(vd.clave) >= 0 ? vd.clave : 'nada', texto: anilloBleTexto_(vd.texto, 240) },
    servicios: (Array.isArray(d.servicios) ? d.servicios : []).slice(0, 20).map(function (s) {
      return { uuid: anilloBleUuid_(s && s.uuid), nombre: anilloBleTexto_(s && s.nombre, 40), propio: !!(s && s.propio),
        car: (Array.isArray(s && s.car) ? s.car : []).slice(0, 20).map(function (c) {
          var o = { uuid: anilloBleUuid_(c && c.uuid), props: String((c && c.props) || '').replace(/[^a-zA-Z,]/g, '').slice(0, 40) };
          if (c && c.valor != null) o.valor = anilloBleHex_(c.valor);
          return o;
        }) };
    }),
    eventos: (Array.isArray(d.eventos) ? d.eventos : []).slice(-600).map(function (e) {
      return { t: anilloBleNum_(e && e.t), s: anilloBleUuid_(e && e.s), c: anilloBleUuid_(e && e.c), hex: anilloBleHex_(e && e.hex, hexMax) };
    }),
    marcas: (Array.isArray(d.marcas) ? d.marcas : []).slice(-40).map(function (m) { return { t: anilloBleNum_(m && m.t), gesto: anilloBleTexto_(m && m.gesto, 20) }; }),
    sin_datos: Math.max(0, Math.round(Number(d.sin_datos) || 0)), recortados: Math.max(0, Math.round(Number(d.recortados) || 0)),
    repetidos: Math.max(0, Math.round(Number(d.repetidos) || 0))
  };
}
/* Que quepa: primero se van los datos más viejos (de a 10 %), luego los valores leídos, luego servicios. Las marcas y el
   veredicto se quedan. null si aun así no cabe. */
function anilloBleRecortar_(r, max) {
  max = max || ANILLO_BLE_MAX_;
  var largo = function () { return JSON.stringify(r).length; };
  while (largo() > max && r.eventos.length) { var n = Math.max(1, Math.floor(r.eventos.length / 10)); r.eventos = r.eventos.slice(n); r.recortados += n; }
  if (largo() > max) r.servicios.forEach(function (s) { s.car.forEach(function (c) { delete c.valor; }); });
  while (largo() > max && r.servicios.length) r.servicios.pop();
  return largo() > max ? null : r;
}
function anilloBleGuardar_(ses, body) { return bleDiagGuardar_(ses, body, 'ANILLO_BLE_'); }
/* Guarda un diagnóstico por Bluetooth (el del anillo o el del estabilizador: el mismo formato) bajo <prefijo><clave>.
   Los dos son solo del administrador principal (anilloSoloPrincipal_). */
function bleDiagGuardar_(ses, body, prefijo, tope) {
  tope = tope || { hex: 64, max: ANILLO_BLE_MAX_ };
  var no = anilloSoloPrincipal_(ses); if (no) return no;
  var adm = vozWebAdmin_(ses), d = body && body.diagnostico; if (!d || typeof d !== 'object' || Array.isArray(d)) return { ok: false, error: 'vacio' };
  var c = CacheService.getScriptCache(), k = prefijo.toLowerCase() + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0);
  if (n > 10) return { ok: false, error: 'demasiados' };
  c.put(k, String(n + 1), 120);
  var r = anilloBleRecortar_(anilloBleOrdenar_(d, tope.hex), tope.max); if (!r) return { ok: false, error: 'grande' };
  bleDiagEscribir_(prefijo, retClave_(adm).slice(8), JSON.stringify(r));
  return { ok: true, eventos: r.eventos.length, recortados: r.recortados };
}
/* Una propiedad aguanta ~9 KB: lo que no cabe va en partes de BLE_PARTE_ caracteres. <prefijo><clave> = {"partes":n} y cada
   parte en <prefijo sin el _ final>P_<clave>_<i> (ESTAB_BLEP_…, que no empieza con ESTAB_BLE_ y no se confunde al leer).
   Las partes que sobran del registro anterior se borran. */
var BLE_PARTE_ = 8000;
function bleDiagPartes_(prefijo) { return prefijo.replace(/_$/, '') + 'P_'; }
function bleDiagEscribir_(prefijo, clave, txt) {
  var P = PropertiesService.getScriptProperties(), pp = bleDiagPartes_(prefijo) + clave + '_', antes = 0;
  try { antes = Number(JSON.parse(P.getProperty(prefijo + clave) || '{}').partes) || 0; } catch (e) {}
  var n = txt.length <= BLE_PARTE_ ? 0 : Math.ceil(txt.length / BLE_PARTE_);
  for (var i = 0; i < n; i++) P.setProperty(pp + i, txt.slice(i * BLE_PARTE_, (i + 1) * BLE_PARTE_));
  P.setProperty(prefijo + clave, n ? JSON.stringify({ partes: n }) : txt);
  for (var j = n; j < antes; j++) P.deleteProperty(pp + j);
}
function anilloBleLeer_(prefijo) {
  prefijo = prefijo || 'ANILLO_BLE_';
  var t = PropertiesService.getScriptProperties().getProperties(), r = {};
  Object.keys(t).filter(function (k) { return k.indexOf(prefijo) === 0; }).forEach(function (k) {
    try {
      var v = JSON.parse(t[k]), clave = k.slice(prefijo.length), pp = bleDiagPartes_(prefijo) + clave + '_', txt = '';
      if (v && typeof v.partes === 'number') { for (var i = 0; i < v.partes; i++) txt += t[pp + i] || ''; v = JSON.parse(txt); }
      r[clave] = v;
    } catch (e) {}
  });
  return r;
}

/* ── Explorador del estabilizador (Juan, 11-dic-2026: opción B, usar SU DJI Osmo Mobile 3 en vez de uno con DockKit) ──
   Antes de girar el teléfono hacia quien habla hay que saber si el motor del OM3 obedece a la app. En la app, Ajustes →
   Diagnóstico → «Explorador del estabilizador» (alma-app Estabilizador.swift; solo el administrador principal) se conecta al
   canal de DJI (FFF0: escucha FFF4, escribe FFF5), muestra lo que llega y manda los giros públicos de om-research. «Mandar
   al Hub» llega aquí (action estabilizadorBle, con la sesión) en el mismo formato que el del anillo y se guarda SOLO el
   último por usuario en ESTAB_BLE_<clave>. El robot lo lee con «anillo» (campo estabilizador).
   Fase 1b (Juan, 11-dic-2026: en la primera prueba solo llegaron los últimos 69 paquetes y se perdieron los botones): la app
   ya manda sin repetidos y con ±3 s alrededor de cada marca (EstabilizadorReglas.swift, Estab.registro); aquí cabe hasta
   ESTAB_BLE_MAX_ (en partes) con el hex hasta 128 (la actitud entera). */
var ESTAB_BLE_MAX_ = 30500;
function estabBleGuardar_(ses, body) { return bleDiagGuardar_(ses, body, 'ESTAB_BLE_', { hex: 128, max: ESTAB_BLE_MAX_ }); }

/* ── Lectura del anillo (Juan, 16-nov-2026, rebanada 2 del anillo) ──────────────────────────────────────────────────────
   La app de iPhone lee el anillo QRing por Bluetooth (AnilloAlma.swift: batería, pasos, ritmo, oxígeno, ajustes) y, como
   mucho cada 10 min, manda aquí lo último que leyó con su hora (action anilloResumen). Entra solo con la sesión del
   administrador principal, el mismo que la lee (anilloSoloPrincipal_); lo demás se contesta claro y la app conserva lo leído
   en el teléfono. Se guarda SOLO lo
   último por usuario en ANILLO_RES_<clave> (la clave no es el correo): números con su hora, sin nombres ni aparatos.
   Así Alma lo dice también por WhatsApp, en el chat o por teléfono cuando el iPhone no está (herramienta «anillo» del chat,
   agente.js): «80 % de batería, leída hace 2 h». En la app, la voz lo lee en vivo con sus herramientas de cliente
   (anillo_estado, anillo_medidas, anillo_medir_ahora, anillo_ajustes, anillo_buscar: vozAnilloHerramientas_). */
var ANILLO_RES_RANGOS_ = { bateria: [0, 100], ritmo: [25, 250], oxigeno: [70, 100], pasos: [0, 100000], kcal: [0, 20000], metros: [0, 200000] };
var ANILLO_RES_ZONA_S_ = -6 * 3600;   // Guatemala, sin horario de verano: para decir «hoy» o «ayer»
function anilloResNum_(x, r) { var n = Math.round(Number(x)); return isFinite(n) && n >= r[0] && n <= r[1] ? n : null; }
/* Una hora válida (segundos): ni del futuro ni de hace más de 30 días. */
function anilloResT_(t, ahora) { var n = Number(t); return isFinite(n) && n <= ahora + 300 && n >= ahora - 30 * 86400 ? Math.round(n) : null; }
/* Solo los campos conocidos, cada uno limpio. Lo que no viene se queda como estaba (base). */
function anilloResOrdenar_(r, base, ahora) {
  var o = JSON.parse(JSON.stringify(base || {})); o.v = 1; r = r || {};
  Object.keys(ANILLO_RES_RANGOS_).forEach(function (k) {
    var x = r[k]; if (!x || typeof x !== 'object') return;
    var v = anilloResNum_(x.v, ANILLO_RES_RANGOS_[k]), t = anilloResT_(x.t, ahora);
    if (v != null && t != null) o[k] = { v: v, t: t };
  });
  if (o.bateria && r.bateria && typeof r.bateria.cargando === 'boolean') o.bateria.cargando = r.bateria.cargando;
  var d = r.ritmo_dia, td = d && anilloResT_(d.t, ahora);
  if (d && td != null) {
    var rd = { t: td }, rr = ANILLO_RES_RANGOS_.ritmo;
    ['min', 'max', 'prom', 'ultimo'].forEach(function (k) { var n = anilloResNum_(d[k], rr); if (n != null) rd[k] = n; });
    var um = anilloResNum_(d.ultimo_min, [0, 1439]); if (um != null) rd.ultimo_min = um;
    var cu = anilloResNum_(d.lecturas, [0, 1440]); if (cu != null) rd.lecturas = cu;
    if (rd.min != null || rd.ultimo != null) o.ritmo_dia = rd;
  }
  var a = r.ajustes, ta = a && anilloResT_(a.t, ahora);
  if (a && ta != null && typeof a.activo === 'boolean') o.ajustes = { activo: a.activo, minutos: anilloResNum_(a.minutos, [1, 120]) || 0, t: ta };
  if (typeof r.firmware === 'string') { var fw = r.firmware.replace(/[^0-9A-Za-z._-]/g, '').slice(0, 20); if (fw) o.firmware = fw; }
  var ts = anilloResT_(r.sync, ahora); if (ts != null) o.sync = ts;
  if (typeof r.conectado === 'boolean') o.conectado = { v: r.conectado, t: Math.round(ahora) };
  o.f = Math.round(ahora);
  return o;
}
function anilloResClave_(adm) { return 'ANILLO_RES_' + retClave_(adm).slice(8); }
function anilloResumenGuardar_(ses, body) {
  var no = anilloSoloPrincipal_(ses); if (no) return no;
  var adm = vozWebAdmin_(ses), r = body && body.resumen; if (!r || typeof r !== 'object' || Array.isArray(r)) return { ok: false, error: 'vacio' };
  var c = CacheService.getScriptCache(), k = 'anillo_res_' + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0);
  if (n > 10) return { ok: false, error: 'demasiados' };
  c.put(k, String(n + 1), 120);
  var p = PropertiesService.getScriptProperties(), clave = anilloResClave_(adm), base = {};
  try { base = JSON.parse(p.getProperty(clave) || '{}') || {}; } catch (e) {}
  var o = anilloResOrdenar_(r, base, Date.now() / 1000), txt = JSON.stringify(o);
  if (txt.length > 4000) return { ok: false, error: 'grande' };
  p.setProperty(clave, txt);
  return { ok: true };
}
function anilloResumenDe_(adm) {
  if (!adm || !adm.email) return null;
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(anilloResClave_(adm)) || 'null'); } catch (e) { return null; }
}
/* «hace 5 min», «hace 2 h», «ayer a las 18:40», «el 14-nov». */
function anilloHace_(t, ahora) {
  var s = Math.max(0, ahora - t);
  if (s < 120) return 'hace un momento';
  if (s < 3600) return 'hace ' + Math.round(s / 60) + ' min';
  var dia = function (x) { return Math.floor((x + ANILLO_RES_ZONA_S_) / 86400); }, dd = dia(ahora) - dia(t);
  if (dd === 0) return 'hace ' + Math.round(s / 3600) + ' h';
  var l = new Date((t + ANILLO_RES_ZONA_S_) * 1000), hm = ('0' + l.getUTCHours()).slice(-2) + ':' + ('0' + l.getUTCMinutes()).slice(-2);
  if (dd === 1) return 'ayer a las ' + hm;
  return 'el ' + l.getUTCDate() + '-' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][l.getUTCMonth()] + ' a las ' + hm;
}
/* La herramienta «anillo» del chat (agente.js): lo último que mandó la app, en frases cortas con su hora. */
function anilloHerramienta_(adm, ahora) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal ve su anillo.' };
  ahora = ahora || Date.now() / 1000;
  var r = anilloResumenDe_(adm);
  if (!r || !r.f) return { ok: false, error: 'La app de Alma todavía no ha mandado lecturas del anillo. Dile que abra la app con el anillo cerca.' };
  var h = function (x) { return anilloHace_(x.t, ahora); }, o = { ok: true, fuente: 'Lo último que la app de Alma leyó del anillo; no es en vivo. Di siempre de cuándo es.' };
  var ult = Math.max(r.sync || 0, r.bateria ? r.bateria.t : 0, r.pasos ? r.pasos.t : 0, r.ritmo ? r.ritmo.t : 0);
  if (ult) o.ultima_lectura = anilloHace_(ult, ahora);
  if (r.bateria) o.bateria = r.bateria.v + ' %' + (r.bateria.cargando ? ', cargando' : '') + ' (' + h(r.bateria) + ')';
  if (r.pasos) o.actividad = r.pasos.v + ' pasos' + (r.kcal ? ' · ' + r.kcal.v + ' kcal' : '') + (r.metros ? ' · ' + (r.metros.v / 1000).toFixed(1) + ' km' : '') + ' (contados hasta ' + h(r.pasos) + ')';
  if (r.ritmo) o.ritmo = r.ritmo.v + ' lpm, medido ' + h(r.ritmo);
  if (r.ritmo_dia) {
    var d = r.ritmo_dia, p = [];
    if (d.min != null) p.push('mín ' + d.min); if (d.max != null) p.push('máx ' + d.max); if (d.prom != null) p.push('promedio ' + d.prom);
    o.ritmo_del_dia = p.join(' · ') + (d.lecturas ? ' (' + d.lecturas + ' lecturas)' : '') + ', leído ' + anilloHace_(d.t, ahora);
  }
  if (r.oxigeno) o.oxigeno = r.oxigeno.v + ' %, medido ' + h(r.oxigeno);
  if (r.ajustes) o.monitoreo_ritmo = r.ajustes.activo ? 'encendido, cada ' + r.ajustes.minutos + ' min' : 'apagado';
  if (r.firmware) o.firmware = r.firmware;
  if (ult && ahora - ult > 24 * 3600) o.nota = 'La última lectura tiene más de un día: dilo así y sugiere abrir la app con el anillo cerca.';
  return o;
}

/* Las herramientas de CLIENTE de la voz para el anillo (las ejecuta la app de iPhone, AnilloAlma.swift; sin URL ni llave).
   vozDefHerramientas_ (voz.js) las suma a las del agente. Solo cuando la ficha trae «ANILLO DE JUAN» (la pone la app si
   hay un anillo guardado): fuera de la app, Alma usa secretaria (herramienta «anillo» del chat, lo último guardado). */
function vozAnilloHerramientas_() {
  var cliente = function (nombre, segundos, descripcion, props, requeridos) {
    return { type: 'client', name: nombre, expects_response: true, response_timeout_secs: segundos, description: descripcion,
      parameters: { type: 'object', required: requeridos || [], properties: props || {} }, disable_interruptions: false,
      pre_tool_speech: 'off', force_pre_tool_speech: false };
  };
  var solo = ' Úsala SOLO si la FICHA DE QUIEN LLAMA dice «ANILLO DE JUAN». Si responde conectado: false, dilo claro y no inventes datos (lo que traiga es lo último leído, con su hora).';
  var dia = { type: 'integer', description: '0 = hoy (por defecto), 1 = ayer… hasta 6.' };
  return [
    cliente('anillo_estado', 8, 'Estado del anillo QRing de Juan: si está conectado, batería y si carga, firmware y cuándo se sincronizó. Con mostrar: true abre en la app la pantalla Wearables (el anillo, los lentes y los audífonos, con su batería y sus ajustes) si Juan la pide o quiere verlo.' + solo,
      { mostrar: { type: 'boolean', description: 'true para abrir la pantalla Wearables en la app.' } }),
    cliente('anillo_medidas', 20, 'Lo que el anillo midió en un día: pasos, kcal y km, el ritmo cardíaco del día (mín., máx., promedio y la última lectura con su hora) y el último ritmo y oxígeno medidos en vivo.' + solo,
      { dia: dia }),
    cliente('anillo_medir_ahora', 40, 'Mide AHORA el ritmo cardíaco o el oxígeno con el anillo (tarda de 15 a 30 s). Antes di una frase corta («Te mido; quédate quieto unos segundos»). Si Juan dice que ya no, llámala con cancelar: true.' + solo,
      { tipo: { type: 'string', enum: ['ritmo', 'oxigeno'], description: 'ritmo (por defecto) u oxigeno.' }, cancelar: { type: 'boolean', description: 'true para detener una medición en curso.' } }),
    cliente('anillo_ajustes', 10, 'Lee o cambia el monitoreo automático del ritmo cardíaco del anillo (encendido y cada cuántos minutos). Cambia solo lo que Juan pidió y di cómo quedó.' + solo,
      { accion: { type: 'string', enum: ['ver', 'cambiar'], description: 'ver (por defecto) o cambiar.' }, activo: { type: 'boolean', description: 'cambiar: encendido o apagado.' }, minutos: { type: 'integer', description: 'cambiar: cada cuántos minutos (5 a 60).' } }),
    cliente('anillo_buscar', 6, 'Hace parpadear el anillo para que Juan lo encuentre.' + solo)
  ];
}
