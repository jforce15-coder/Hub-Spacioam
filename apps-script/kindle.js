/* ═══ KINDLE · LAS PANTALLAS DEL HUB EN EL NAVEGADOR DEL KINDLE (Juan, 28-nov-2026, #1128 T1 y T2) ═══════════════════
   El Kindle de Juan es un Paperwhite de 2.ª generación (2013, DP75SDI): 758 × 1024, 16 grises, firmware 5.12 como mucho.
   Su navegador experimental es un WebKit de 2010: ES5, sin fetch ni promesas, y una llamada XHR a otro dominio que
   termina en una redirección (el Apps Script siempre redirige a script.googleusercontent.com) no pasa el CORS de ese
   WebKit. Tampoco sirve que el Apps Script responda una página: ContentService solo la da como texto plano (probado el
   28-nov-2026: el XML llega como text/plain) y HtmlService la mete en un marco aislado que arma JavaScript de Google.
   Por eso se usa el camino que Google documenta para páginas de otro dominio (JSONP, MimeType.JAVASCRIPT):
   · El camino de cada toque:
       1. hub.spacioam.com/kindle (kindle/index.html, ES5) inventa un BOLETO de un solo uso (32 hexadecimales) y manda un
          FORMULARIO POST a este Apps Script, hacia un marco escondido (su respuesta no se lee): kindle=1, op, llave, boleto,
          ver, p, alto, ancho. La llave va en el cuerpo del POST, nunca en la URL.
       2. doPost → kindleFormulario_: lee SOLO el cuerpo del POST (e.postData.contents; nunca e.parameter, que también
          trae lo que venga en la URL), revisa la llave, arma la pantalla (HTML sin JavaScript, con su CSS y ya repartida en
          páginas para el alto de la pantalla) y la deja 2 min en la caché bajo ese boleto.
       3. La entrada pide <script src="…/exec?kt=BOLETO"> (doGet → kindleBoleto_): devuelve kindleRecibir({…}) con la
          pantalla y BORRA el boleto. En la URL solo viaja el boleto, que no abre nada más: no es la llave, ya se usó y la
          pantalla ya estaba decidida en el paso 2. Si el POST todavía no termina, responde kindleRecibir(null) y la
          entrada vuelve a pedir (unas pocas veces).
       4. Los enlaces de la pantalla (‹ ›, Pantallas, Actualizar, cada pantalla) vuelven a hub.spacioam.com/kindle/?ver=…
          (kdlUrl_: solo esos nombres, nunca la llave) y todo empieza otra vez en el paso 1.
   · Emparejamiento (el Kindle no tiene sesión del Hub): el mismo Kindle inventa su llave (kdl_ + 64 hexadecimales) y la
     manda con op «pedir»; el Hub guarda solo su HUELLA (SHA-256) junto a un código de 6 dígitos que vale 10 min y le
     muestra el código. Juan lo escribe en la app de Alma (Ajustes → Avanzado → Kindle, alma/kindle.html) y toca
     «Aprobar»: solo el administrador principal con su sesión verificada (llavesAdmin_, llaves.js). Desde ahí esa huella
     es un dispositivo: lee, de solo lectura, hasta que vence (KDL_VENCE_DIAS_) o Juan la revoca.
     La lista de dispositivos (KINDLE_DISPOSITIVOS, Propiedades del script) guarda nombre, huella y fechas; la última
     conexión va aparte (KINDLE_ULTIMO), así una lectura nunca pisa una aprobación ni una revocación.
   · Qué sale de cada pantalla: listas cerradas de campos (KDL_CAMPOS_). Todo pasa por kdlSolo_, que copia solo esos
     campos y solo como texto o número. Hola: nombre de pila con inicial, apartamento y hora; nada de teléfonos, correos,
     códigos de puerta ni montos. Mi: solo totales del último mes cerrado (nada por socio ni por propiedad).
   · Los datos de cada pantalla quedan 60 s en la caché (después de revisar la llave, nunca antes); «Actualizar» pide
     fresco, como mucho cada 20 s. Sin internet: todo sale de las hojas y de la caché del Hub.
   · Música (kindlemusica.js): el Kindle como control remoto del Spotify de Juan. Es la única pantalla que hace algo
     (pausa, sigue, salta, cambia de dispositivo o empieza una playlist), solo con botones que el Hub armó para ese Kindle
     (boleto de botones de un solo uso) y solo si el Kindle lo aprobó el administrador principal.
   Check: .github/kindle.js y .github/kindle-musica.js. */

var KDL_CODIGO_S_ = 600;              // el código de 6 dígitos vale 10 min
var KDL_VENCE_DIAS_ = 90;             // la llave del dispositivo vence a los 90 días (se empareja otra vez)
var KDL_MAX_ = 10;                    // Kindles vivos a la vez
var KDL_PEDIDOS_MAX_ = 20;            // códigos esperando a la vez: el pedido no lleva sesión, así no se llena la caché
var KDL_RES_S_ = 60, KDL_FRESCO_S_ = 20, KDL_ULTIMO_MIN_ = 15;
var KDL_BOLETO_S_ = 120;             // la pantalla espera su boleto 2 min, y se entrega una sola vez
var KDL_PROP_ = 'KINDLE_DISPOSITIVOS', KDL_PROP_ULT_ = 'KINDLE_ULTIMO';
var KDL_PANTALLAS_ = ['alma', 'mi', 'hola', 'todo', 'musica'];
var KDL_INICIO_ = 'https://hub.spacioam.com/kindle/';
var KDL_NOMBRES_ = { menu: 'Pantallas', alma: 'Alma', mi: 'Mi', hola: 'Hola', todo: 'Todo', musica: 'Música' };
/* Las listas cerradas: lo único que puede salir de cada pantalla. */
var KDL_CAMPOS_ = {
  alma: ['pendientes', 'conversaciones', 'lista', 'conv'],
  alma_pendiente: ['t', 'esfera'],
  alma_conv: ['quien', 'donde', 'hace'],
  hola: ['dias'],
  hola_dia: ['titulo', 'llegadas', 'salidas'],
  hola_persona: ['quien', 'donde', 'hora'],
  mi: ['mes', 'propiedades', 'socios', 'noches', 'estadias', 'ocupacion', 'bruto', 'neto', 'deposito', 'antes', 'vacio'],
  mi_antes: ['mes', 'ocupacion', 'neto', 'deposito'],
  todo: ['alma', 'hola', 'mi'],
  todo_alma: ['pendientes', 'conversaciones'],
  todo_hola: ['llegan_hoy', 'salen_hoy', 'llegan_manana'],
  todo_mi: ['mes', 'ocupacion', 'neto']
};

/* ── Piezas ── */
function kdlHuella_(llave) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(llave || ''), Utilities.Charset.UTF_8);
  return b.map(function (x) { return ('0' + ((x + 256) % 256).toString(16)).slice(-2); }).join('');
}
function kdlSeisDigitos_() { return String(100000 + parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % 900000); }
function kdlLlaveValida_(l) { return typeof l === 'string' && /^kdl_[a-f0-9]{64}$/.test(l); }
function kdlEquipo_(ua) { ua = String(ua || ''); return /kindle/i.test(ua) ? 'Kindle' : /linux arm/i.test(ua) ? 'Kindle (probable)' : 'Otro navegador'; }
function kdlCache_() { return CacheService.getScriptCache(); }
function kdlLeerJson_(k, def) { try { var v = JSON.parse(PropertiesService.getScriptProperties().getProperty(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
function kdlDispositivos_() { var l = kdlLeerJson_(KDL_PROP_, []); return Array.isArray(l) ? l : []; }
function kdlGuardarDispositivos_(l) {
  var ahora = Date.now(), mes = 30 * 864e5;   // lo revocado o vencido hace más de 30 días ya no se muestra
  l = l.filter(function (d) { return !(d.revocado && ahora - d.revocado > mes) && !(d.vence && ahora - d.vence > mes); });
  PropertiesService.getScriptProperties().setProperty(KDL_PROP_, JSON.stringify(l));
}
function kdlVivo_(d, ahora) { return !!d && !d.revocado && Number(d.vence) > (ahora || Date.now()); }
function kdlFecha_(t) { return t ? Utilities.formatDate(new Date(Number(t)), CFG.TZ, 'yyyy-MM-dd HH:mm') : ''; }
function kdlZona_() { try { return typeof calendarioZonaJuan_ === 'function' ? calendarioZonaJuan_() : CFG.TZ; } catch (e) { return CFG.TZ; } }

/* Copia solo los campos de la lista cerrada, y solo texto, número o la lista que arma su propia función. */
function kdlSolo_(o, lista, hijos) {
  var out = {}; o = o || {}; hijos = hijos || {};
  KDL_CAMPOS_[lista].forEach(function (k) {
    var v = o[k]; if (v === undefined || v === null) return;
    if (hijos[k]) { out[k] = hijos[k](v); return; }
    if (typeof v === 'number') out[k] = isFinite(v) ? v : 0;
    else if (typeof v === 'string' || typeof v === 'boolean') out[k] = typeof v === 'boolean' ? v : v.slice(0, 120);
  });
  return out;
}
/* «Ana María López» → «Ana L.»: solo letras, nunca el apellido completo ni algo con números o @. */
function kdlNombreCorto_(n) {
  var p = String(n || '').replace(/\S*@\S*/g, ' ').replace(/[^A-Za-zÀ-ÿñÑ' -]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(function (x) { return x.length > 0; });
  if (!p.length) return 'Sin nombre';
  var pila = p[0].charAt(0).toUpperCase() + p[0].slice(1, 18);
  return p.length > 1 ? pila + ' ' + p[p.length - 1].charAt(0).toUpperCase() + '.' : pila;
}
/* El apartamento como lo dice el calendario («Z10 · Brunelo 1203»), corto. */
function kdlDonde_(prop) { var t = ''; try { t = tvLugar_(prop); } catch (e) { t = String(prop || ''); } return tdTxt_(t, 30); }
/* Solo una hora «3 p. m.» / «3:30 p. m.» / «15:00»; cualquier otra cosa no sale. */
function kdlHora_(h) { h = String(h || '').trim(); return /^\d{1,2}(:\d\d)?( [ap]\. m\.)?$/.test(h) ? h : ''; }
/* Un texto libre (el título de un pendiente): sin teléfonos, correos ni lo que parece un código (tdTxt_, tablero.js) y
   sin números largos sueltos. */
function kdlTexto_(t, n) { return tdTxt_(String(t || ''), n || 90).replace(/\d{5,}/g, '••••').trim(); }
function kdlHace_(ms, ahora) {
  var m = Math.max(0, Math.round(((ahora || Date.now()) - ms) / 60000));
  return m < 1 ? 'ahora' : m < 60 ? 'hace ' + m + ' min' : m < 48 * 60 ? 'hace ' + Math.round(m / 60) + ' h' : 'hace ' + Math.round(m / 1440) + ' días';
}
function kdlPrincipal_() { var l = []; try { l = adminsOp_() || []; } catch (e) {} return l.filter(function (a) { return a && a.principal; })[0] || null; }

/* ── 1. El formulario del Kindle (sin sesión) ── */
/* doPost lo llama primero. Solo un POST de formulario con kindle=1 en el CUERPO; lo de la URL (e.parameter) no cuenta.
   Responde solo «ok»: la pantalla queda en la caché bajo el boleto que inventó el Kindle (kindleBoleto_ la entrega). */
function kindleFormulario_(e) {
  var pd = e && e.postData;
  if (!pd || !/^application\/x-www-form-urlencoded/i.test(String(pd.type || '')) || !/(^|&)kindle=1(&|$)/.test(String(pd.contents || ''))) return null;
  cupoCanal_('Otros'); cupoFuncion_('kindleFormulario_');
  var c = kdlCampos_(pd.contents);
  if (!/^[a-f0-9]{32}$/.test(String(c.boleto || ''))) return ContentService.createTextOutput('falta el boleto');
  var html;
  try { html = kdlPagina_(c); } catch (x) { console.error('kindleFormulario_: ' + (x.stack || x)); html = kdlDoc_(c, { titulo: 'Pantallas', filas: [{ tipo: 'aviso', a: 'Algo falló en el Hub. Toca Actualizar en un momento.' }], pie: { volver: true } }); }
  try { kdlCache_().put('kdl_b_' + c.boleto, html, KDL_BOLETO_S_); } catch (x) { console.error('kindleFormulario_ caché: ' + x); }
  return ContentService.createTextOutput('ok');
}
/* doGet → <script src="…/exec?kt=BOLETO">: la pantalla que dejó el POST de ese boleto, una sola vez. El nombre de la
   función es fijo (nunca sale de la URL) y el texto va como JSON, con los separadores de línea escapados para un ES5. */
function kindleBoleto_(q) {
  var kt = String((q && q.kt) || '');
  if (!/^[a-f0-9]{32}$/.test(kt)) return null;
  cupoCanal_('Otros'); cupoFuncion_('kindleBoleto_');
  var c = kdlCache_(), html = null;
  try { html = c.get('kdl_b_' + kt); if (html) c.remove('kdl_b_' + kt); } catch (x) { html = null; }
  var js = 'kindleRecibir(' + JSON.stringify(html || null).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/<\//g, '<\\/') + ');';
  return ContentService.createTextOutput(js).setMimeType(ContentService.MimeType.JAVASCRIPT);
}
/* El cuerpo del formulario → solo los campos que se usan, como texto corto. */
function kdlCampos_(cuerpo) {
  var o = {}, nombres = ['op', 'llave', 'boleto', 'ver', 'p', 'fresco', 'ya', 'alto', 'ancho', 'equipo', 'm', 'i', 't'];
  String(cuerpo || '').split('&').forEach(function (par) {
    var i = par.indexOf('='), k = i < 0 ? par : par.slice(0, i), v = i < 0 ? '' : par.slice(i + 1);
    try { k = decodeURIComponent(k.replace(/\+/g, ' ')); v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (x) { return; }
    if (nombres.indexOf(k) >= 0 && !(k in o)) o[k] = v.slice(0, 300);
  });
  return o;
}
/* La página que toca: el código mientras Juan no aprueba, la pantalla cuando ya puede leer, o «sin permiso». */
function kdlPagina_(c) {
  var llave = String(c.llave || '');
  if (!kdlLlaveValida_(llave)) return kdlSinPermiso_(c, 'Este Kindle todavía no está emparejado.');
  var h = kdlHuella_(llave), todos = kdlDispositivos_(), d = todos.filter(function (x) { return x.huella === h; })[0];
  if (d && kdlVivo_(d)) { kdlMarcarUltimo_(d); return kdlVer_(c, d); }
  if (d) return kdlSinPermiso_(c, d.revocado ? 'Este Kindle ya no tiene permiso: se revocó en la app de Alma.' : 'La llave de este Kindle venció.');
  var cache = kdlCache_(), cod = cache.get('kdl_hcod_' + h), e = null;
  if (cod) { try { e = JSON.parse(cache.get('kdl_cod_' + cod) || 'null'); } catch (x) {} }
  if (e && e.huella === h) return kdlPaginaCodigo_(c, cod, e, c.ya === '1');
  if (c.op === 'pedir') {
    var n = Number(cache.get('kdl_pedidos') || 0);
    if (n >= KDL_PEDIDOS_MAX_) return kdlSinPermiso_(c, 'Hay muchos códigos esperando. Prueba otra vez en 10 minutos.');
    var nuevo = '';
    for (var i = 0; i < 8 && !nuevo; i++) { var x6 = kdlSeisDigitos_(); if (!cache.get('kdl_cod_' + x6)) nuevo = x6; }
    if (!nuevo) return kdlSinPermiso_(c, 'No pude crear el código. Intenta de nuevo.');
    e = { huella: h, ts: Date.now(), equipo: kdlEquipo_(c.equipo) };
    cache.put('kdl_cod_' + nuevo, JSON.stringify(e), KDL_CODIGO_S_);
    cache.put('kdl_hcod_' + h, nuevo, KDL_CODIGO_S_);
    cache.put('kdl_pedidos', String(n + 1), KDL_CODIGO_S_);
    return kdlPaginaCodigo_(c, nuevo, e, false);
  }
  return kdlSinPermiso_(c, 'El código venció o este Kindle no tiene permiso.');
}
/* El dispositivo de esa llave, si sigue vivo (no revocado, no vencido). */
function kdlDispositivo_(llave) {
  if (!kdlLlaveValida_(llave)) return null;
  var h = kdlHuella_(llave), ahora = Date.now();
  return kdlDispositivos_().filter(function (d) { return d.huella === h && kdlVivo_(d, ahora); })[0] || null;
}
function kdlMarcarUltimo_(d) {
  try {
    var u = kdlLeerJson_(KDL_PROP_ULT_, {}); if (!u || typeof u !== 'object') u = {};
    if (Date.now() - Number(u[d.id] || 0) < KDL_ULTIMO_MIN_ * 60000) return;
    u[d.id] = Date.now();
    PropertiesService.getScriptProperties().setProperty(KDL_PROP_ULT_, JSON.stringify(u));
  } catch (e) { console.error('kdlMarcarUltimo_: ' + e); }
}
/* Los datos de una pantalla (con su lista cerrada), 60 s en la caché; fresco como mucho cada 20 s. */
function kdlDatos_(p, fresco) {
  var c = kdlCache_(), k = 'kdl_p_' + p; fresco = !!fresco && !c.get('kdl_f_' + p);
  if (!fresco) { try { var g = JSON.parse(c.get(k) || 'null'); if (g) return g; } catch (e) {} }
  if (fresco) c.put('kdl_f_' + p, '1', KDL_FRESCO_S_);
  var datos = {}, nota = '';
  try { datos = p === 'alma' ? kdlAlma_() : p === 'hola' ? kdlHola_() : p === 'mi' ? kdlMi_() : kdlTodo_(); }
  catch (e) { console.error('kdlDatos_ ' + p + ': ' + e); nota = 'No pude leer esta pantalla ahora. Toca Actualizar en un momento.'; datos = {}; }
  var r = { pantalla: p, hecho: Utilities.formatDate(new Date(), kdlZona_(), 'H:mm'), datos: datos, nota: nota };
  if (!nota) { try { c.put(k, JSON.stringify(r), KDL_RES_S_); } catch (e) {} }
  return r;
}

/* ── 2. Las páginas, armadas en el Hub (HTML sin JavaScript, 16 grises, toques de 60 px, sin scroll) ── */
function kdlEsc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
/* La dirección de vuelta a hub.spacioam.com/kindle: solo estos nombres y valores cortos. La llave nunca puede ir aquí. */
function kdlUrl_(o) {
  var q = []; o = o || {};
  ['ver', 'p', 'fresco', 'ya', 'nuevo', 'olvidar', 'm', 'i', 't'].forEach(function (k) { var v = String(o[k] == null ? '' : o[k]); if (/^[a-z0-9]{1,8}$/.test(v)) q.push(k + '=' + v); });
  return KDL_INICIO_ + (q.length ? '?' + q.join('&') : '');
}
/* Medidas según la pantalla que mandó el Kindle (758 × 1024 en el Paperwhite 2; nunca se rompe en 10"). */
function kdlMedidas_(c) {
  var an = Math.max(300, Math.min(2000, Number(c.ancho) || 758)), al = Math.max(400, Math.min(2800, Number(c.alto) || 1024));
  var f = Math.max(16, Math.min(44, Math.round(Math.min(an / 25, al / 34))));
  var fila = Math.max(60, Math.round(f * 2.4)), cab = Math.round(f * 2.6), pie = Math.max(64, Math.round(f * 2.6));
  return { ancho: an, alto: al, f: f, fila: fila, cab: cab, pie: pie, filas: Math.max(3, Math.floor((al - cab - pie - f * 1.4) / fila)) };
}
function kdlCss_(m) {
  var f = m.f, fila = m.fila;
  return 'html,body{margin:0;padding:0;height:100%;overflow:hidden;background:#fff;color:#000}'
    + 'body{font-family:Georgia,Caecilia,Palatino,"Times New Roman",serif;font-size:' + f + 'px;line-height:1.2}'
    + 'a{color:#000;text-decoration:none}'
    + '.cab{height:' + m.cab + 'px;margin:0 ' + Math.round(f * 0.6) + 'px;border-bottom:3px solid #000;overflow:hidden}'
    + '.cab table{width:100%;height:100%;border-collapse:collapse}.cab td{vertical-align:bottom;padding:0 0 ' + Math.round(f * 0.25) + 'px 0}'
    + '.cab .t{font-size:' + Math.round(f * 1.75) + 'px;white-space:nowrap}.cab .h{text-align:right;font-size:' + Math.round(f * 0.75) + 'px;color:#555;white-space:nowrap}'
    + '.cuerpo{margin:' + Math.round(f * 0.3) + 'px ' + Math.round(f * 0.6) + 'px 0}'
    + '.f{display:block;height:' + (fila - 1) + 'px;border-bottom:1px solid #000;overflow:hidden}'
    + '.f table{width:100%;height:100%;border-collapse:collapse;table-layout:fixed}.f td{vertical-align:middle;padding:0 ' + Math.round(f * 0.15) + 'px;overflow:hidden}'
    + '.a{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:' + Math.round(f * 1.05) + 'px}'
    + '.s{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:' + Math.round(f * 0.72) + 'px;color:#555}'
    + '.b{text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:' + Math.round(f * 0.8) + 'px;color:#333}'
    + '.n{text-align:right;white-space:nowrap;font-size:' + Math.round(f * 1.45) + 'px}'
    + '.hr{font-weight:bold;font-size:' + Math.round(f * 0.9) + 'px;white-space:nowrap}'
    + '.fl{text-align:right;font-size:' + Math.round(f * 1.3) + 'px;color:#555}'
    + '.sec{display:block;height:' + (fila - 2) + 'px;line-height:' + Math.round(fila * 1.35) + 'px;border-bottom:2px solid #000;font-size:' + Math.round(f * 0.72) + 'px;letter-spacing:2px;text-transform:uppercase;color:#555;overflow:hidden;white-space:nowrap}'
    + '.vac{display:block;height:' + (fila - 1) + 'px;line-height:' + (fila - 1) + 'px;border-bottom:1px solid #ccc;color:#555;font-size:' + Math.round(f * 0.9) + 'px;overflow:hidden;white-space:nowrap}'
    + '.av{display:block;height:' + (fila - 6) + 'px;border:2px solid #000;margin:2px 0;padding:0 ' + Math.round(f * 0.4) + 'px;font-size:' + Math.round(f * 0.85) + 'px;overflow:hidden}'
    + '.codigo{font-size:' + Math.round(f * 3) + 'px;letter-spacing:' + Math.round(f * 0.3) + 'px;text-align:center;border:3px solid #000;padding:' + Math.round(f * 0.2) + 'px 0;margin:' + Math.round(f * 0.4) + 'px 0}'
    + '.par p,.par li{font-size:' + f + 'px;margin:0 0 ' + Math.round(f * 0.4) + 'px}.par ol{margin:0 0 ' + Math.round(f * 0.6) + 'px ' + Math.round(f * 1.3) + 'px;padding:0}'
    + '.btn{display:block;height:' + fila + 'px;line-height:' + (fila - 6) + 'px;border:3px solid #000;text-align:center;font-size:' + Math.round(f * 1.05) + 'px;margin:0 0 ' + Math.round(f * 0.5) + 'px}'
    + '.btn.fuerte{background:#000;color:#fff}.nota{font-size:' + Math.round(f * 0.75) + 'px;color:#555}'
    + '.pie{position:absolute;left:0;right:0;bottom:0;height:' + m.pie + 'px;border-top:3px solid #000;margin:0 ' + Math.round(f * 0.6) + 'px;background:#fff}'
    + '.pie table{width:100%;height:100%;border-collapse:collapse}.pie td{text-align:center;vertical-align:middle;padding:' + Math.round(f * 0.2) + 'px 2px 0}'
    + '.pie a{display:block;height:' + (m.pie - Math.round(f * 0.4) - 6) + 'px;line-height:' + (m.pie - Math.round(f * 0.4) - 6) + 'px;min-width:60px;border:2px solid #000;font-size:' + Math.round(f * 0.9) + 'px;white-space:nowrap;padding:0 ' + Math.round(f * 0.3) + 'px}'
    + '.pie .flecha{font-size:' + Math.round(f * 1.4) + 'px}.pie .pg{font-size:' + Math.round(f * 0.75) + 'px;color:#555;white-space:nowrap}';
}
/* Una fila: { tipo: sec | fila | vacio | aviso | html, a, s (debajo), b (a la derecha), hora, n (número grande), ir (pantalla),
   url (un enlace ya armado con kdlUrl_), html (ya escapado, con su alto en filas: lo arma kindlemusica.js) }. */
function kdlFilaHtml_(x) {
  if (x.tipo === 'html') return x.html;
  if (x.tipo === 'sec') return '<div class="sec">' + kdlEsc_(x.a) + '</div>';
  if (x.tipo === 'vacio') return '<div class="vac">' + kdlEsc_(x.a) + '</div>';
  if (x.tipo === 'aviso') return '<div class="av"><table style="width:100%;height:100%"><tr><td>' + kdlEsc_(x.a) + '</td></tr></table></div>';
  var tds = '';
  if (x.hora !== undefined) tds += '<td class="hr" style="width:22%">' + kdlEsc_(x.hora || '—') + '</td>';
  tds += '<td><div class="a">' + kdlEsc_(x.a) + '</div>' + (x.s ? '<span class="s">' + kdlEsc_(x.s) + '</span>' : '') + '</td>';
  if (x.n != null && x.n !== '') tds += '<td class="n" style="width:34%">' + kdlEsc_(x.n) + '</td>';
  else if (x.b) tds += '<td class="b" style="width:38%">' + kdlEsc_(x.b) + '</td>';
  if (x.ir || x.url) tds += '<td class="fl" style="width:8%">&#8250;</td>';
  var t = '<table><tr>' + tds + '</tr></table>', href = x.ir ? kdlUrl_({ ver: x.ir }) : x.url;
  return href ? '<a class="f" href="' + kdlEsc_(href) + '">' + t + '</a>' : '<div class="f">' + t + '</div>';
}
/* La pantalla completa (su CSS, la cabecera, las filas y el pie), lista para ponerla en la entrada. o: { titulo, hora, filas | html, pie: { volver, ver (para ‹ › y Actualizar) } }. Las filas se
   reparten en páginas que caben sin scroll; un título de sección nunca queda solo al final de una página. */
function kdlDoc_(c, o) {
  var m = kdlMedidas_(c), cuerpo = o.html || '', pg = 1, total = 1;
  if (o.filas) {
    var paginas = [], actual = [], uds = function (x) { return x.alto || 1; }, usado = 0;
    o.filas.forEach(function (x) {
      if (usado + uds(x) > m.filas && actual.length) {
        var ult = actual[actual.length - 1], pasa = [];
        if (ult.tipo === 'sec' && actual.length > 1) { pasa.push(actual.pop()); }
        paginas.push(actual); actual = pasa; usado = pasa.length;
      }
      actual.push(x); usado += uds(x);
    });
    if (actual.length || !paginas.length) paginas.push(actual);
    total = paginas.length; pg = Math.max(1, Math.min(total, Math.round(Number(c.p) || 1)));
    cuerpo = paginas[pg - 1].map(kdlFilaHtml_).join('');
  }
  var pie = o.pie || {}, celdas = '';
  if (pie.volver) celdas += '<td style="width:30%"><a href="' + kdlEsc_(kdlUrl_({ ver: 'menu' })) + '">&#8249; Pantallas</a></td>';
  if (total > 1) {
    celdas += '<td>' + (pg > 1 ? '<a class="flecha" href="' + kdlEsc_(kdlUrl_({ ver: pie.ver, p: pg - 1 })) + '">&#8249;</a>' : '') + '</td>'
      + '<td class="pg">' + pg + ' / ' + total + '</td>'
      + '<td>' + (pg < total ? '<a class="flecha" href="' + kdlEsc_(kdlUrl_({ ver: pie.ver, p: pg + 1 })) + '">&#8250;</a>' : '') + '</td>';
  } else celdas += '<td class="pg"></td>';
  if (pie.ver && pie.ver !== 'menu') celdas += '<td style="width:30%"><a id="k-actualizar" href="' + kdlEsc_(kdlUrl_({ ver: pie.ver, p: pg, fresco: 1 })) + '">Actualizar</a></td>';
  return '<style type="text/css">' + kdlCss_(m) + '</style>'
    + '<div class="cab" data-titulo="' + kdlEsc_(o.titulo) + '"><table><tr><td class="t">' + kdlEsc_(o.titulo) + '</td><td class="h">' + kdlEsc_(o.hora || '') + '</td></tr></table></div>'
    + '<div class="cuerpo" id="k-cuerpo">' + cuerpo + '</div>'
    + '<div class="pie"><table><tr>' + celdas + '</tr></table></div>';
}
function kdlPaginaCodigo_(c, codigo, e, todavia) {
  var vence = Utilities.formatDate(new Date(Number(e.ts) + KDL_CODIGO_S_ * 1000), kdlZona_(), 'H:mm');
  var html = '<div class="par" id="k-par">' + (todavia ? '<div class="av"><table style="width:100%;height:100%"><tr><td>Todavía no está aprobado. Escribe el código en la app de Alma y toca «Aprobar».</td></tr></table></div>' : '')
    + '<p>Escribe este código en la app de Alma:</p>'
    + '<div class="codigo" id="k-codigo" data-codigo="' + kdlEsc_(codigo) + '">' + kdlEsc_(codigo.slice(0, 3) + ' ' + codigo.slice(3)) + '</div>'
    + '<ol><li>Abre la app de Alma.</li><li>Ajustes → Avanzado → Kindle.</li><li>Escribe el código y toca «Aprobar».</li></ol>'
    + '<a class="btn fuerte" id="k-ya" href="' + kdlEsc_(kdlUrl_({ ver: 'menu', ya: 1 })) + '">Ya lo aprobé</a>'
    + '<a class="btn" href="' + kdlEsc_(kdlUrl_({ nuevo: 1 })) + '">Pedir otro código</a>'
    + '<p class="nota">El código vence a las ' + kdlEsc_(vence) + '.</p></div>';
  return kdlDoc_(c, { titulo: 'Emparejar', html: html, pie: {} });
}
function kdlSinPermiso_(c, por) {
  var html = '<div class="par" id="k-sin-permiso"><div class="av"><table style="width:100%;height:100%"><tr><td>' + kdlEsc_(por) + '</td></tr></table></div>'
    + '<p>Para ver tus pantallas, empareja este Kindle con la app de Alma. Solo lectura (y la música de tu Spotify); lo revocas cuando quieras en Ajustes → Avanzado → Kindle.</p>'
    + '<a class="btn fuerte" href="' + kdlEsc_(kdlUrl_({ nuevo: 1 })) + '">Emparejar este Kindle</a></div>';
  return kdlDoc_(c, { titulo: 'Pantallas', html: html, pie: {} });
}
/* Lo que se ve con la llave viva (d: ese dispositivo): el menú o una pantalla. */
function kdlVer_(c, d) {
  var v = String(c.ver || 'menu');
  if (v === 'menu' || KDL_PANTALLAS_.indexOf(v) < 0) {
    var filas = [{ tipo: 'fila', a: 'Alma', s: 'Pendientes y conversaciones', ir: 'alma' }, { tipo: 'fila', a: 'Mi', s: 'Los totales del mes', ir: 'mi' },
      { tipo: 'fila', a: 'Hola', s: 'Llegadas y salidas', ir: 'hola' }, { tipo: 'fila', a: 'Todo', s: 'Un número por app', ir: 'todo' },
      { tipo: 'fila', a: 'Música', s: 'Lo que suena en tu Spotify', ir: 'musica' }];
    var olvidar = '<div style="margin-top:' + kdlMedidas_(c).f + 'px"><a class="btn" href="' + kdlEsc_(kdlUrl_({ olvidar: 1 })) + '">Olvidar este Kindle</a></div>';
    return kdlDoc_(c, { titulo: 'Pantallas', html: filas.map(kdlFilaHtml_).join('') + olvidar, pie: {} });
  }
  if (v === 'musica') return kdlMusica_(c, d);   // kindlemusica.js
  var r = kdlDatos_(v, c.fresco === '1'), d = r.datos || {}, filasV = r.nota ? [{ tipo: 'aviso', a: r.nota }] : [];
  filasV = filasV.concat(v === 'alma' ? kdlFilasAlma_(d) : v === 'hola' ? kdlFilasHola_(d) : v === 'mi' ? kdlFilasMi_(d) : kdlFilasTodo_(d));
  return kdlDoc_(c, { titulo: KDL_NOMBRES_[v], hora: r.hecho ? 'Actualizado ' + r.hecho : '', filas: filasV, pie: { volver: true, ver: v } });
}
function kdlPlural_(n, uno, varios) { n = Number(n) || 0; return n + ' ' + (n === 1 ? uno : varios); }
function kdlFilasAlma_(d) {
  var f = [{ tipo: 'sec', a: 'Piden tu atención · ' + (d.pendientes || 0) }], l = d.lista || [], cv = d.conv || [];
  if (!l.length) f.push({ tipo: 'vacio', a: 'Nada pendiente. Todo al día.' });
  l.forEach(function (x) { f.push({ tipo: 'fila', a: x.t, s: x.esfera }); });
  if ((d.pendientes || 0) > l.length) f.push({ tipo: 'vacio', a: 'Y ' + (d.pendientes - l.length) + ' más en la app de Alma.' });
  f.push({ tipo: 'sec', a: 'Por responder · ' + (d.conversaciones || 0) });
  if (!cv.length) f.push({ tipo: 'vacio', a: 'Ningún huésped espera respuesta.' });
  cv.forEach(function (x) { f.push({ tipo: 'fila', a: x.quien, s: x.donde, b: x.hace }); });
  return f;
}
function kdlFilasHola_(d) {
  var f = [];
  (d.dias || []).forEach(function (x) {
    var ll = x.llegadas || [], sa = x.salidas || [];
    f.push({ tipo: 'sec', a: x.titulo + ' · llegan ' + ll.length });
    if (!ll.length) f.push({ tipo: 'vacio', a: 'Nadie llega.' });
    ll.forEach(function (y) { f.push({ tipo: 'fila', hora: y.hora, a: y.quien, b: y.donde }); });
    f.push({ tipo: 'sec', a: x.titulo + ' · salen ' + sa.length });
    if (!sa.length) f.push({ tipo: 'vacio', a: 'Nadie sale.' });
    sa.forEach(function (y) { f.push({ tipo: 'fila', hora: y.hora, a: y.quien, b: y.donde }); });
  });
  if (!(d.dias || []).length) f.push({ tipo: 'vacio', a: 'No pude leer las llegadas.' });
  return f;
}
function kdlFilasMi_(d) {
  if (d.vacio) return [{ tipo: 'vacio', a: d.vacio }];
  var a = d.antes || null;
  return [{ tipo: 'sec', a: 'Mi · ' + (d.mes || '') },
    { tipo: 'fila', a: 'Ocupación', s: a ? a.mes + ': ' + a.ocupacion : '', n: d.ocupacion },
    { tipo: 'fila', a: 'Ingreso neto', s: a ? a.mes + ': ' + a.neto : '', n: d.neto },
    { tipo: 'fila', a: 'A depositar', s: a ? a.mes + ': ' + a.deposito : '', n: d.deposito },
    { tipo: 'fila', a: 'Ingreso bruto', n: d.bruto },
    { tipo: 'fila', a: 'Noches', s: kdlPlural_(d.estadias, 'estadía', 'estadías'), n: String(d.noches || 0) },
    { tipo: 'fila', a: 'Propiedades', s: kdlPlural_(d.socios, 'socio', 'socios'), n: String(d.propiedades || 0) }];
}
function kdlFilasTodo_(d) {
  var a = d.alma, h = d.hola, m = d.mi;
  return [{ tipo: 'fila', a: 'Alma', s: a ? 'pendientes · ' + kdlPlural_(a.conversaciones, 'por responder', 'por responder') : 'No pude leerla', n: a ? String(a.pendientes) : '', ir: 'alma' },
    { tipo: 'fila', a: 'Hola', s: h ? 'llegan hoy · ' + kdlPlural_(h.salen_hoy, 'sale', 'salen') + ' · ' + kdlPlural_(h.llegan_manana, 'llega', 'llegan') + ' mañana' : 'No pude leerla', n: h ? String(h.llegan_hoy) : '', ir: 'hola' },
    { tipo: 'fila', a: 'Mi', s: m ? m.mes + ' · neto ' + m.neto : 'Sin mes cerrado', n: m ? m.ocupacion : '', ir: 'mi' }];
}

/* ── 3. Los datos de cada pantalla ── */
/* Alma: lo que pide tu atención (Pendientes) y las conversaciones de huéspedes por responder (sin el texto). */
function kdlAlma_() {
  var adm = kdlPrincipal_(), lista = [], n = 0;
  if (adm && typeof pendientesTodo_ === 'function') {
    var r = pendientesTodo_({ email: adm.email }) || {}, nombres = {};
    (typeof AREAS_ !== 'undefined' ? AREAS_ : []).forEach(function (a) { nombres[a.k] = a.n; });
    var at = (r.ok && r.atencion) || []; n = at.length;
    lista = at.slice(0, 40).map(function (x) { return { t: kdlTexto_(x.titulo || x.resumen, 90), esfera: nombres[x.area] || '' }; }).filter(function (x) { return x.t; });
  }
  var conv = kdlPorResponder_();
  return kdlSolo_({ pendientes: n, conversaciones: conv.length, lista: lista, conv: conv }, 'alma', {
    lista: function (l) { return l.map(function (x) { return kdlSolo_(x, 'alma_pendiente'); }); },
    conv: function (l) { return l.slice(0, 30).map(function (x) { return kdlSolo_(x, 'alma_conv'); }); }
  });
}
/* Las conversaciones de la bandeja cuyo último mensaje es del huésped, de los últimos 3 días, que Alma no marcó como
   «no necesita respuesta» (como tvPorResponder_, tarjeta.js). Solo reservas y consultas: nunca WhatsApp del equipo. */
function kdlPorResponder_() {
  var ahora = Date.now(), filas = []; try { filas = hubInbox_() || []; } catch (e) { console.error('kdlPorResponder_: ' + e); }
  return filas.filter(function (x) {
    if (!x || String(x.ultimo_de) !== 'guest' || /^(wa|mail|llamada|op|ig|fb):/.test(String(x.conv_id || '')) || String(x.tipo) === 'whatsapp') return false;
    var ug = Date.parse(x.ultimo_guest_ts || x.ultimo_ts), nr = Date.parse(x.no_requiere);
    if (!ug || ahora - ug > 3 * 864e5) return false;
    return !(nr && nr === ug);
  }).map(function (x) { var ug = Date.parse(x.ultimo_guest_ts || x.ultimo_ts); return { quien: kdlNombreCorto_(x.huesped), donde: kdlDonde_(x.propiedad), hace: kdlHace_(ug, ahora), ms: ug }; })
    .sort(function (a, b) { return b.ms - a.ms; });
}
/* Hola: llegadas y salidas de hoy y mañana (el paquete de A la mano, amanollegadas.js; si está viejo, se rehace). */
function kdlHola_() {
  var p = typeof amanoLeer_ === 'function' ? amanoLeer_(AMLS_CLAVE_) : null;
  if (!amlsUsable_(p)) { p = amlsArmar_(); try { amanoGuardar_(p); } catch (e) {} }
  var hoy = p.hoy, man = sumarDias_(hoy, 1), persona = function (x) { return kdlSolo_({ quien: kdlNombreCorto_(x.huesped || x.nombre), donde: kdlDonde_(x.propiedad), hora: kdlHora_(x.hora) }, 'hola_persona'); };
  var dias = [hoy, man].map(function (f) {
    var d = (p.dias && p.dias[f]) || {};
    return { titulo: (f === hoy ? 'Hoy' : 'Mañana') + ' · ' + tvFecha_(f), llegadas: (d.llegadas || []).map(persona), salidas: (d.salidas || []).map(persona) };
  });
  return kdlSolo_({ dias: dias }, 'hola', { dias: function (l) { return l.map(function (d) { return kdlSolo_(d, 'hola_dia', { llegadas: kdlLista_, salidas: kdlLista_ }); }); } });
}
function kdlLista_(l) { return (Array.isArray(l) ? l : []).slice(0, 40).map(function (x) { return kdlSolo_(x, 'hola_persona'); }); }
/* Mi: los totales del último mes cerrado del reporte de Mi (reportemes.js), contra el mes anterior. Nada por socio. */
function kdlMi_() {
  var filas = rmesFilas_(), hoy = Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM'), mes = '';
  filas.forEach(function (f) { if (f.mes < hoy && f.mes > mes) mes = f.mes; });
  if (!mes) return kdlSolo_({ vacio: 'Todavía no hay meses cerrados en el reporte de Mi.' }, 'mi');
  var del = filas.filter(function (f) { return f.mes === mes; }), m = rmesMes_(filas, mes), ant = rmesMes_(filas, rmesMasMeses_(mes, -1));
  var cuenta = function (k) { var s = {}; del.forEach(function (f) { if (f[k]) s[String(f[k]).toLowerCase()] = 1; }); return Object.keys(s).length; };
  var o = { mes: rmesNombreMes_(mes), propiedades: cuenta('prop'), socios: cuenta('usuario'), noches: m.noches, estadias: m.estadias, ocupacion: rmesPct_(m.ocup),
    bruto: rmesUsd_(m.bruto), neto: rmesUsd_(m.neto), deposito: rmesUsd_(m.deposito),
    antes: ant ? { mes: rmesNombreMes_(ant.clave), ocupacion: rmesPct_(ant.ocup), neto: rmesUsd_(ant.neto), deposito: rmesUsd_(ant.deposito) } : null };
  return kdlSolo_(o, 'mi', { antes: function (a) { return kdlSolo_(a, 'mi_antes'); } });
}
/* Todo: un número grande por app; cada uno sale de su pantalla (con su caché) y si una falla, las otras siguen. */
function kdlTodo_() {
  var c = kdlCache_(), de = function (p, fn) {
    try { var g = JSON.parse(c.get('kdl_p_' + p) || 'null'); if (g && g.datos && !g.nota) return g.datos; } catch (e) {}
    try { return fn(); } catch (e) { console.error('kdlTodo_ ' + p + ': ' + e); return null; }
  };
  var a = de('alma', kdlAlma_), h = de('hola', kdlHola_), m = de('mi', kdlMi_), o = {};
  if (a) o.alma = { pendientes: a.pendientes || 0, conversaciones: a.conversaciones || 0 };
  if (h && h.dias && h.dias.length) o.hola = { llegan_hoy: (h.dias[0].llegadas || []).length, salen_hoy: (h.dias[0].salidas || []).length, llegan_manana: ((h.dias[1] || {}).llegadas || []).length };
  if (m && m.mes) o.mi = { mes: m.mes, ocupacion: m.ocupacion, neto: m.neto };
  return kdlSolo_(o, 'todo', { alma: function (x) { return kdlSolo_(x, 'todo_alma'); }, hola: function (x) { return kdlSolo_(x, 'todo_hola'); }, mi: function (x) { return kdlSolo_(x, 'todo_mi'); } });
}

/* ── 4. Ajustes → Kindle (alma/kindle.html): solo el administrador principal con su sesión verificada ── */
function kdlVista_(d, ult, ahora) {
  return { id: d.id, nombre: d.nombre, equipo: d.equipo || '', creado: kdlFecha_(d.creado), vence: kdlFecha_(d.vence), ultimo: kdlFecha_(ult[d.id]),
    estado: d.revocado ? 'revocado' : Number(d.vence) <= ahora ? 'vencido' : 'activo' };
}
function kindleListaApi_(ses) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal ve los Kindle.' };
  var ahora = Date.now(), ult = kdlLeerJson_(KDL_PROP_ULT_, {}) || {};
  return { ok: true, vence_dias: KDL_VENCE_DIAS_, dispositivos: kdlDispositivos_().map(function (d) { return kdlVista_(d, ult, ahora); }).reverse() };
}
/* { codigo, nombre } → el Kindle que mostró ese código queda aprobado. */
function kindleAprobarApi_(ses, b) {
  b = b || {};
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal aprueba un Kindle.' };
  var codigo = String(b.codigo || '').replace(/\D/g, '');
  if (codigo.length !== 6) return { ok: false, error: 'El código tiene 6 dígitos: el que se ve en el Kindle.' };
  var c = kdlCache_(), e = null; try { e = JSON.parse(c.get('kdl_cod_' + codigo) || 'null'); } catch (x) {}
  if (!e || !/^[a-f0-9]{64}$/.test(String(e.huella || ''))) return { ok: false, error: 'Ese código no existe o ya venció (dura 10 minutos). En el Kindle, toca «Pedir otro código».' };
  var ahora = Date.now(), l = kdlDispositivos_();
  if (l.filter(function (d) { return kdlVivo_(d, ahora); }).length >= KDL_MAX_) return { ok: false, error: 'Ya hay ' + KDL_MAX_ + ' Kindle activos. Revoca uno antes de aprobar otro.' };
  var nombre = String(b.nombre || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Kindle';
  var d = { id: 'k' + ahora.toString(36), nombre: nombre, huella: e.huella, equipo: String(e.equipo || '').slice(0, 30), creado: ahora, vence: ahora + KDL_VENCE_DIAS_ * 864e5, revocado: 0, por: adm.email };
  l.push(d); kdlGuardarDispositivos_(l);
  c.remove('kdl_cod_' + codigo);
  try { hoja_(CFG.TAB_LOG).appendRow([Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), '', '', 'KINDLE', 'Kindle aprobado desde Ajustes', '', '', '', '', 'kindle: ' + nombre + ' · por ' + (adm.nombre || adm.email)]); } catch (x) { console.error('log kindle: ' + x); }
  return { ok: true, dispositivo: kdlVista_(d, {}, ahora) };
}
/* { id } → ese Kindle deja de leer desde ya. */
function kindleRevocarApi_(ses, b) {
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal revoca un Kindle.' };
  var id = String((b && b.id) || ''), l = kdlDispositivos_(), d = l.filter(function (x) { return x.id === id; })[0];
  if (!d) return { ok: false, error: 'Ese Kindle ya no está en la lista.' };
  if (!d.revocado) { d.revocado = Date.now(); kdlGuardarDispositivos_(l); }
  try { hoja_(CFG.TAB_LOG).appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), '', '', 'KINDLE', 'Kindle revocado desde Ajustes', '', '', '', '', 'kindle: ' + d.nombre + ' · por ' + (adm.nombre || adm.email)]); } catch (x) { console.error('log kindle: ' + x); }
  return { ok: true, dispositivo: kdlVista_(d, kdlLeerJson_(KDL_PROP_ULT_, {}) || {}, Date.now()) };
}
