/* ═══ KINDLE · LAS PANTALLAS DEL HUB EN EL NAVEGADOR DEL KINDLE (Juan, 28-nov-2026, #1128 T1 y T2) ═══════════════════
   El Kindle de Juan es un Paperwhite de 2.ª generación (2013, DP75SDI): 758 × 1024, 16 grises, firmware 5.12 como mucho.
   Su navegador experimental es un WebKit de 2010: ES5, sin fetch ni promesas, y una llamada XHR a otro dominio que
   termina en una redirección (el Apps Script siempre redirige a script.googleusercontent.com) no pasa el CORS de ese
   WebKit. Tampoco sirve que el Apps Script responda una página: ContentService solo la da como texto plano (probado el
   28-nov-2026: el XML llega como text/plain) y HtmlService la mete en un marco aislado que arma JavaScript de Google.
   Por eso se usa el camino que Google documenta para páginas de otro dominio (JSONP, MimeType.JAVASCRIPT):
   · El camino de cada toque:
       1. hub.spacioam.com/kindle (kindle/index.html, ES5) arma un BOLETO de un solo uso (32 hexadecimales: la huella de
          la llave, un contador y la hora; nunca del azar de la llave) y manda un FORMULARIO POST a este Apps Script, hacia
          un marco escondido (su respuesta no se lee): kindle=1, op, llave (o parte y azar al pedir), boleto, ver, p, alto,
          ancho. La llave va en el cuerpo del POST, nunca en la URL.
       2. doPost → kindleFormulario_: primero el tope de pedidos por minuto (KDL_POR_MIN_, antes de armar nada); lee SOLO
          el cuerpo del POST (e.postData.contents; nunca e.parameter, que también trae lo que venga en la URL), revisa la
          llave y deja 2 min en la caché, bajo ese boleto, la pantalla (HTML sin JavaScript, con su CSS y ya repartida en
          páginas) SOLO si la llave está viva; si no, una MARCA corta (kdlMarca_: el código o la clave de un aviso) y la
          entrada pinta su aviso con sus propios textos. Así un pedido sin llave no llena la caché con HTML.
       3. La entrada pide <script src="…/exec?kt=BOLETO"> (doGet → kindleBoleto_): devuelve kindleRecibir(…) con la
          pantalla o la marca y BORRA el boleto. En la URL solo viaja el boleto, que no abre nada más: no es la llave, ya se
          usó y la pantalla ya estaba decidida en el paso 2. Si el POST todavía no termina, responde kindleRecibir(null) y la
          entrada vuelve a pedir (unas pocas veces).
       4. Los enlaces de la pantalla (‹ ›, Pantallas, Actualizar, cada pantalla) vuelven a hub.spacioam.com/kindle/?ver=…
          (kdlUrl_: solo esos nombres, nunca la llave) y todo empieza otra vez en el paso 1.
   · Emparejamiento (el Kindle no tiene sesión del Hub; revisión de seguridad de #1129 y #1130): el Kindle manda con op «pedir» su
     PARTE (32 hexadecimales) y si su azar es «crypto» o «debil» (sin crypto.getRandomValues sale de Math.random). El Hub
     le suma una SAL de 128 bits (kdlSal_: dos Utilities.getUuid) que entrega UNA sola vez, en la marca del código; la
     llave es kdl_ + parte + sal y el Hub guarda solo la HUELLA (SHA-256) de esa llave completa junto a un código de 6
     dígitos que vale 10 min. Aprobar va en dos pasos (alma/kindle.html): «Consultar» el código (kindleConsultarApi_:
     «Lo pidió: Kindle · 15:02 · hace 1 min»; si fue «Otro navegador», en rojo y con una segunda confirmación) y luego
     «Aprobar» (kindleAprobarApi_ se niega sin la consulta): solo el administrador principal con su sesión verificada
     (llavesAdmin_, llaves.js). Desde ahí esa huella es un dispositivo: lee, de solo lectura, las pantallas que Juan le
     deja (kindlePantallasApi_; por defecto todas) hasta que vence (KDL_VENCE_DIAS_) o Juan la revoca. La primera vez que
     un Kindle nuevo lee, a Juan le llega un aviso (kdlAvisoPrimera_).
     La lista de dispositivos (KINDLE_DISPOSITIVOS, Propiedades del script) guarda nombre, huella y fechas; la última
     conexión va aparte (KINDLE_ULTIMO), así una lectura nunca pisa una aprobación ni una revocación.
   · Qué sale de cada pantalla: listas cerradas de campos (KDL_CAMPOS_). Todo pasa por kdlSolo_, que copia solo esos
     campos y solo como texto o número. Hola: nombre de pila con inicial, apartamento y hora; nada de teléfonos, correos,
     códigos de puerta ni montos. Alma: el título de cada pendiente pasa por kdlTexto_ (sin montos, sin números de 3
     cifras o más que no sean un apartamento, nombres completos acortados) y nunca salen Health ni Relaciones. Mi: solo
     totales del último mes cerrado (nada por socio ni por propiedad).
   · Los datos de cada pantalla quedan 60 s en la caché (después de revisar la llave, nunca antes); «Actualizar» pide
     fresco, como mucho cada 20 s. Sin internet: todo sale de las hojas y de la caché del Hub.
   · Música (kindlemusica.js): el Kindle como control remoto del Spotify de Juan. Es la única pantalla que hace algo
     (pausa, sigue, salta, cambia de dispositivo o empieza una playlist), solo con botones que el Hub armó para ese Kindle
     (boleto de botones de un solo uso) y solo si el Kindle lo aprobó el administrador principal.
   · Casa (casa.js, #1132): botones grandes por sala para prender y apagar cosas de la casa por el puente de la casa, con
     el mismo boleto de botones; el Kindle solo manda el número del botón, nunca la frase. Un Kindle aprobado antes de
     Casa no la ve hasta que Juan se la deja en Ajustes → Kindle.
   Check: .github/kindle.js, .github/kindle-musica.js y .github/casa.js. */

var KDL_CODIGO_S_ = 600;              // el código de 6 dígitos vale 10 min
var KDL_VENCE_DIAS_ = 90;             // la llave del dispositivo vence a los 90 días (se empareja otra vez)
var KDL_MAX_ = 10;                    // Kindles vivos a la vez
var KDL_PEDIDOS_MAX_ = 20;            // códigos esperando a la vez: el pedido no lleva sesión, así no se llena la caché
var KDL_RES_S_ = 60, KDL_FRESCO_S_ = 20, KDL_ULTIMO_MIN_ = 15;
var KDL_BOLETO_S_ = 120;             // la pantalla espera su boleto 2 min, y se entrega una sola vez
var KDL_POR_MIN_ = 60;                // formularios por minuto (todos los Kindle juntos); los de más no arman nada
var KDL_PROP_ = 'KINDLE_DISPOSITIVOS', KDL_PROP_ULT_ = 'KINDLE_ULTIMO';
var KDL_PANTALLAS_ = ['alma', 'mi', 'hola', 'todo', 'musica', 'casa'];
var KDL_INICIO_ = 'https://hub.spacioam.com/kindle/';
var KDL_NOMBRES_ = { menu: 'Pantallas', alma: 'Alma', mi: 'Mi', hola: 'Hola', todo: 'Todo', musica: 'Música', casa: 'Casa' };
var KDL_AVISOS_ = ['no', 'revocado', 'vencido', 'codigo', 'muchos', 'fallo', 'error'];   // los textos están en kindle/kindle.js
var KDL_ESFERAS_FUERA_ = ['health', 'relaciones'];   // nunca en la pantalla Alma (quedan solo en la app)
/* Montos en un texto libre: «$350», «US$ 20», «Q 1,200», «Q.500», «USD 80», «1.200 quetzales». */
var KDL_MONTOS_ = [/(?:US)?[$€£]\s?\d[\d.,]*/g, /\bQ\.?\s?\d[\d.,]*/g, /\b(?:USD|GTQ|EUR|MXN)\.?\s?\d[\d.,]*/gi,
  /\d[\d.,]*\s?(?:USD|GTQ|EUR|MXN|d[oó]lares|quetzales|euros|pesos)(?![A-Za-zÀ-ÿ])/gi];
/* Palabras con mayúscula que no son nombres de persona (para no acortar «Spacio», «Airbnb» ni las esferas). */
var KDL_NO_NOMBRE_ = /^(Alma|Spacio|Airbnb|Booking|Hospitable|Hub|WhatsApp|Kindle|Google|Drive|Gmail|Propósito|Health|Relaciones|Finanzas|Comunidad|Esencia|Hoy|Mañana|Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo|Zona|Torre|Edificio|Apartamento)$/;
var KDL_NOMBRE_RUN_ = /[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+(?:\s+(?:(?:de|del|la|las|los|y)\s+)*[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+)+/g;
/* Las listas cerradas: lo único que puede salir de cada pantalla. */
var KDL_CAMPOS_ = {
  alma: ['pendientes', 'conversaciones', 'lista', 'conv'],   // pendientes: los que se ven (sin Health ni Relaciones)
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
/* La sal del Hub: 128 bits de dos Utilities.getUuid (sin el dígito de versión ni el de variante, que no son azar). */
function kdlSal_() {
  var u = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase();
  return (u.slice(0, 12) + u.slice(13, 16) + u.slice(17, 32) + u.slice(32, 44) + u.slice(45, 48) + u.slice(49, 64)).slice(0, 32);
}
function kdlSeisDigitos_() { return String(100000 + parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 8), 16) % 900000); }
/* Un código de 6 dígitos vale para un solo camino (2-dic-2026): libre en los dos, el del navegador (kdl_cod_) y el del
   tablero (kpe_cod_, kindleemparejar.js). Así Ajustes → Kindle sabe de quién es solo con el número (kindleCodigoDe_). */
function kdlCodigoLibre_(cache, x6) { return !cache.get('kdl_cod_' + x6) && !cache.get('kpe_cod_' + x6); }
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
/* Los apartamentos y edificios que el Hub conoce (nombres de Hospitable, nombresPropiedades_): sus números de 3 cifras o
   más sí pueden salir en un texto libre («Rue 301») y sus nombres no se toman por apellidos («Brunelo»). */
var kdlApartsMemo_ = null;
function kdlAparts_() {
  if (kdlApartsMemo_) return kdlApartsMemo_;
  var o = { numeros: {}, lugares: {} }, nombres = {};
  try { nombres = (typeof nombresPropiedades_ === 'function' && nombresPropiedades_()) || {}; } catch (e) { console.error('kdlAparts_: ' + e); }
  Object.keys(nombres).forEach(function (k) {
    String(nombres[k] || '').split(/[\s·\/,()-]+/).forEach(function (w) {
      if (/^\d{3,}$/.test(w)) o.numeros[w] = 1;
      else if (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]{2,}$/.test(w)) o.lugares[w] = 1;
    });
  });
  kdlApartsMemo_ = o;
  return o;
}
/* Un nombre completo dentro de un texto («Llamar a Ana María López») → «Ana L.» (kdlNombreCorto_). Una palabra suelta con
   mayúscula no se toca; un verbo al principio («Revisar…»), un apartamento o una de KDL_NO_NOMBRE_ tampoco. */
function kdlSinNombres_(s, ap) {
  var noEs = function (w) { return !!ap.lugares[w] || KDL_NO_NOMBRE_.test(w); };
  return s.replace(KDL_NOMBRE_RUN_, function (run, pos) {
    var w = run.split(/\s+/), pre = [], post = [];
    if (pos === 0 && /(ar|er|ir)$/.test(w[0])) pre.push(w.shift());
    while (w.length && noEs(w[0])) pre.push(w.shift());
    while (w.length && noEs(w[w.length - 1])) post.unshift(w.pop());
    if (w.filter(function (x) { return /^[A-ZÁÉÍÓÚÑ]/.test(x); }).length < 2) return run;
    return pre.concat([kdlNombreCorto_(w.join(' '))], post).join(' ');
  });
}
/* Un texto libre (el título de un pendiente) para la pantalla Alma: sin teléfonos, correos ni lo que parece un código
   (tdTxt_, tablero.js), sin montos (KDL_MONTOS_), sin números de 3 cifras o más que no sean un apartamento conocido (un
   código de puerta «4821#», una clave, un año) y con los nombres completos acortados. */
function kdlTexto_(t, n) {
  var ap = kdlAparts_(), s = tdTxt_(String(t || ''), 240), max = n || 90;
  KDL_MONTOS_.forEach(function (re) { s = s.replace(re, '••••'); });
  s = s.replace(/\d+(?:[.,]\d+)*/g, function (x) { var d = x.replace(/\D/g, ''); return d.length >= 3 && !ap.numeros[d] ? '••••' : x; });
  s = s.replace(/••••[#*]+/g, '••••').replace(/••••(?:\s*••••)+/g, '••••');
  s = kdlSinNombres_(s, ap).replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : s;
}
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
  if (!kdlDentroDelTope_()) return ContentService.createTextOutput('tope');   // antes de leer o armar nada
  var c = kdlCampos_(pd.contents);
  if (!/^[a-f0-9]{32}$/.test(String(c.boleto || ''))) return ContentService.createTextOutput('falta el boleto');
  var r;
  try { r = kdlPagina_(c); } catch (x) { console.error('kindleFormulario_: ' + (x.stack || x)); r = { aviso: 'error' }; }
  try { kdlCache_().put('kdl_b_' + c.boleto, kdlEmpacar_(r), KDL_BOLETO_S_); } catch (x) { console.error('kindleFormulario_ caché: ' + x); }
  return ContentService.createTextOutput('ok');
}
/* El tope de formularios por minuto (todos los Kindle juntos): el pedido no lleva sesión, así nadie llena la caché ni
   gasta la cuota del Hub. Lo que pasa del tope no escribe nada más. */
function kdlDentroDelTope_() {
  var c = kdlCache_(), k = 'kdl_min_' + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0);
  if (n >= KDL_POR_MIN_) return false;
  c.put(k, String(n + 1), 120);
  return true;
}
/* Lo que se guarda bajo el boleto: «h:» + la pantalla (solo con la llave viva) o «m:» + la marca corta. */
function kdlEmpacar_(r) { return typeof r === 'string' ? 'h:' + r : 'm:' + JSON.stringify(kdlMarca_(r)); }
/* Una marca: lo único que sale sin llave viva. Solo estas claves, cortas: el código (codigo, vence, todavia y, una sola
   vez, la sal) o la clave de un aviso (KDL_AVISOS_). La entrada pinta su propio texto. */
function kdlMarca_(r) {
  r = r || {};
  if (/^\d{6}$/.test(String(r.codigo || ''))) {
    var m = { codigo: String(r.codigo), vence: /^\d{1,2}:\d\d$/.test(String(r.vence || '')) ? String(r.vence) : '', todavia: r.todavia ? 1 : 0 };
    if (/^[a-f0-9]{32}$/.test(String(r.sal || ''))) m.sal = String(r.sal);
    return m;
  }
  return { aviso: KDL_AVISOS_.indexOf(r.aviso) >= 0 ? r.aviso : 'error' };
}
/* doGet → <script src="…/exec?kt=BOLETO">: la pantalla que dejó el POST de ese boleto, una sola vez. El nombre de la
   función es fijo (nunca sale de la URL) y el texto va como JSON, con los separadores de línea escapados para un ES5. */
function kindleBoleto_(q) {
  var kt = String((q && q.kt) || '');
  if (!/^[a-f0-9]{32}$/.test(kt)) return null;
  cupoCanal_('Otros'); cupoFuncion_('kindleBoleto_');
  var c = kdlCache_(), v = null, dato = null;
  try { v = c.get('kdl_b_' + kt); if (v) c.remove('kdl_b_' + kt); } catch (x) { v = null; }
  v = String(v || '');
  if (v.slice(0, 2) === 'h:') dato = v.slice(2);
  else if (v.slice(0, 2) === 'm:') { try { dato = kdlMarca_(JSON.parse(v.slice(2))); } catch (x) { dato = null; } }
  var js = 'kindleRecibir(' + JSON.stringify(dato).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/<\//g, '<\\/') + ');';
  return ContentService.createTextOutput(js).setMimeType(ContentService.MimeType.JAVASCRIPT);
}
/* El cuerpo del formulario → solo los campos que se usan, como texto corto. */
function kdlCampos_(cuerpo) {
  var o = {}, nombres = ['op', 'llave', 'parte', 'azar', 'boleto', 'ver', 'p', 'fresco', 'ya', 'alto', 'ancho', 'equipo', 'm', 'i', 't'];
  String(cuerpo || '').split('&').forEach(function (par) {
    var i = par.indexOf('='), k = i < 0 ? par : par.slice(0, i), v = i < 0 ? '' : par.slice(i + 1);
    try { k = decodeURIComponent(k.replace(/\+/g, ' ')); v = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (x) { return; }
    if (nombres.indexOf(k) >= 0 && !(k in o)) o[k] = v.slice(0, 300);
  });
  return o;
}
/* Lo que toca: la pantalla (HTML) cuando la llave está viva; si no, una marca (kdlMarca_): el código mientras Juan no
   aprueba o la clave del aviso. */
function kdlPagina_(c) {
  if (c.op === 'pedir') return kdlPedir_(c);
  var llave = String(c.llave || '');
  if (!kdlLlaveValida_(llave)) return { aviso: 'no' };
  var h = kdlHuella_(llave), todos = kdlDispositivos_(), d = todos.filter(function (x) { return x.huella === h; })[0];
  if (d && kdlVivo_(d)) { kdlMarcarUltimo_(d); return kdlVer_(c, d); }
  if (d) return { aviso: d.revocado ? 'revocado' : 'vencido' };
  var cache = kdlCache_(), cod = cache.get('kdl_hcod_' + h), e = null;
  if (cod) { try { e = JSON.parse(cache.get('kdl_cod_' + cod) || 'null'); } catch (x) {} }
  if (e && e.huella === h) return kdlMarcaCodigo_(cod, e, c.ya === '1');
  return { aviso: 'codigo' };
}
/* op «pedir»: la parte del Kindle + la sal del Hub = la llave; se guarda solo su huella y la sal sale UNA vez, aquí. La
   llave que venga en el formulario no cuenta: nadie elige la llave completa. */
function kdlPedir_(c) {
  var parte = String(c.parte || '');
  if (!/^[a-f0-9]{32}$/.test(parte)) return { aviso: 'no' };
  var cache = kdlCache_(), n = Number(cache.get('kdl_pedidos') || 0);
  if (n >= KDL_PEDIDOS_MAX_) return { aviso: 'muchos' };
  var nuevo = '';
  for (var i = 0; i < 8 && !nuevo; i++) { var x6 = kdlSeisDigitos_(); if (kdlCodigoLibre_(cache, x6)) nuevo = x6; }
  if (!nuevo) return { aviso: 'fallo' };
  var sal = kdlSal_(), h = kdlHuella_('kdl_' + parte + sal);
  var e = { huella: h, ts: Date.now(), equipo: kdlEquipo_(c.equipo), azar: c.azar === 'crypto' ? 'crypto' : 'debil' };
  cache.put('kdl_cod_' + nuevo, JSON.stringify(e), KDL_CODIGO_S_);
  cache.put('kdl_hcod_' + h, nuevo, KDL_CODIGO_S_);
  cache.put('kdl_pedidos', String(n + 1), KDL_CODIGO_S_);
  var m = kdlMarcaCodigo_(nuevo, e, false); m.sal = sal;
  return m;
}
function kdlMarcaCodigo_(codigo, e, todavia) {
  return { codigo: codigo, vence: Utilities.formatDate(new Date(Number(e.ts) + KDL_CODIGO_S_ * 1000), kdlZona_(), 'H:mm'), todavia: todavia ? 1 : 0 };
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
    var primera = !u[d.id];
    if (!primera && Date.now() - Number(u[d.id] || 0) < KDL_ULTIMO_MIN_ * 60000) return;
    u[d.id] = Date.now();
    PropertiesService.getScriptProperties().setProperty(KDL_PROP_ULT_, JSON.stringify(u));
    if (primera) kdlAvisoPrimera_(d);
  } catch (e) { console.error('kdlMarcarUltimo_: ' + e); }
}
/* La primera vez que un Kindle nuevo lee: un aviso a Juan (avisotexto.js, «kindle_nuevo»), una sola vez. */
function kdlAvisoPrimera_(d) {
  var c = kdlCache_(); if (c.get('kdl_av_' + d.id)) return;
  c.put('kdl_av_' + d.id, '1', 21600);
  var adm = kdlPrincipal_(); if (!adm || typeof avisoPoner_ !== 'function') return;
  try { avisoPoner_(adm, 'kindle_nuevo', { nombre: d.nombre, equipo: d.equipo || 'Kindle', hora: Utilities.formatDate(new Date(), kdlZona_(), 'H:mm') }, 'kindle_' + d.id, { nivel: 2 }); }
  catch (e) { console.error('kdlAvisoPrimera_: ' + e); }
}
/* Las pantallas que ve ese Kindle (Ajustes → Kindle); sin elegir, todas. */
function kdlSusPantallas_(d) {
  var p = d && Array.isArray(d.pantallas) ? KDL_PANTALLAS_.filter(function (x) { return d.pantallas.indexOf(x) >= 0; }) : [];
  return p.length ? p : KDL_PANTALLAS_.slice();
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
/* Lo que se ve con la llave viva: el menú o una pantalla, solo de las que ese Kindle tiene (kdlSusPantallas_). */
var KDL_MENU_ = { alma: 'Pendientes y conversaciones', mi: 'Los totales del mes', hola: 'Llegadas y salidas', todo: 'Un número por app', musica: 'Lo que suena en tu Spotify', casa: 'Luces, enchufes, la tele y el aire' };
function kdlVer_(c, disp) {
  var v = String(c.ver || 'menu'), ve = kdlSusPantallas_(disp);
  if (v === 'menu' || ve.indexOf(v) < 0) {
    var filas = ve.map(function (p) { return { tipo: 'fila', a: KDL_NOMBRES_[p], s: KDL_MENU_[p], ir: p }; });
    var olvidar = '<div style="margin-top:' + kdlMedidas_(c).f + 'px"><a class="btn" href="' + kdlEsc_(kdlUrl_({ olvidar: 1 })) + '">Olvidar este Kindle</a></div>';
    return kdlDoc_(c, { titulo: 'Pantallas', html: filas.map(kdlFilaHtml_).join('') + olvidar, pie: {} });
  }
  if (v === 'musica') return kdlMusica_(c, disp);   // kindlemusica.js
  if (v === 'casa') return kdlCasa_(c, disp);   // casa.js
  var r = kdlDatos_(v, c.fresco === '1'), d = r.datos || {}, filasV = r.nota ? [{ tipo: 'aviso', a: r.nota }] : [];
  filasV = filasV.concat(v === 'alma' ? kdlFilasAlma_(d) : v === 'hola' ? kdlFilasHola_(d) : v === 'mi' ? kdlFilasMi_(d) : kdlFilasTodo_(d, ve));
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
/* Todo: solo las apps que ese Kindle tiene (sin Mi, Todo tampoco dice el neto). */
function kdlFilasTodo_(d, ve) {
  var a = d.alma, h = d.hola, m = d.mi; ve = ve || KDL_PANTALLAS_;
  var f = [{ tipo: 'fila', a: 'Alma', s: a ? 'pendientes · ' + kdlPlural_(a.conversaciones, 'por responder', 'por responder') : 'No pude leerla', n: a ? String(a.pendientes) : '', ir: 'alma' },
    { tipo: 'fila', a: 'Hola', s: h ? 'llegan hoy · ' + kdlPlural_(h.salen_hoy, 'sale', 'salen') + ' · ' + kdlPlural_(h.llegan_manana, 'llega', 'llegan') + ' mañana' : 'No pude leerla', n: h ? String(h.llegan_hoy) : '', ir: 'hola' },
    { tipo: 'fila', a: 'Mi', s: m ? m.mes + ' · neto ' + m.neto : 'Sin mes cerrado', n: m ? m.ocupacion : '', ir: 'mi' }]
    .filter(function (x) { return ve.indexOf(x.ir) >= 0; });
  return f.length ? f : [{ tipo: 'vacio', a: 'Este Kindle no tiene otras pantallas.' }];
}

/* ── 3. Los datos de cada pantalla ── */
/* Alma: lo que pide tu atención (Pendientes) y las conversaciones de huéspedes por responder (sin el texto). */
function kdlAlma_() {
  var adm = kdlPrincipal_(), lista = [], n = 0;
  if (adm && typeof pendientesTodo_ === 'function') {
    var r = pendientesTodo_({ email: adm.email }) || {}, nombres = {};
    (typeof AREAS_ !== 'undefined' ? AREAS_ : []).forEach(function (a) { nombres[a.k] = a.n; });
    var at = ((r.ok && r.atencion) || []).filter(function (x) { return x && KDL_ESFERAS_FUERA_.indexOf(String(x.area || '').toLowerCase()) < 0; });
    n = at.length;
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
    estado: d.revocado ? 'revocado' : Number(d.vence) <= ahora ? 'vencido' : 'activo', azar: d.azar === 'debil' ? 'debil' : d.azar === 'crypto' ? 'crypto' : '',
    pantallas: kdlSusPantallas_(d) };
}
/* El código que escribió Juan → lo que guardó el Kindle al pedirlo (o null). */
function kdlCodigoLeer_(codigo) {
  var e = null; try { e = JSON.parse(kdlCache_().get('kdl_cod_' + codigo) || 'null'); } catch (x) {}
  return e && /^[a-f0-9]{64}$/.test(String(e.huella || '')) ? e : null;
}
function kdlOtroNavegador_(e) { return !/^Kindle/.test(String((e && e.equipo) || '')); }
/* Paso 1 de aprobar: { codigo } → quién lo pidió y cuándo, sin aprobar nada. Deja anotado que el principal lo consultó
   (kindleAprobarApi_ no aprueba sin esto). */
function kindleConsultarApi_(ses, b) {
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal aprueba un Kindle.' };
  var codigo = String((b && b.codigo) || '').replace(/\D/g, '');
  if (codigo.length !== 6) return { ok: false, error: 'El código tiene 6 dígitos: el que se ve en el Kindle.' };
  var e = kdlCodigoLeer_(codigo);
  if (!e) return { ok: false, error: 'Ese código no existe o ya venció (dura 10 minutos). En el Kindle, toca «Pedir otro código».' };
  var ahora = Date.now(), resta = Math.max(1, KDL_CODIGO_S_ - Math.round((ahora - Number(e.ts)) / 1000));
  e.consultado = ahora; e.consulto = adm.email;
  kdlCache_().put('kdl_cod_' + codigo, JSON.stringify(e), resta);
  return { ok: true, codigo: codigo, equipo: kdlOtroNavegador_(e) ? 'Otro navegador' : e.equipo, pidio: Utilities.formatDate(new Date(Number(e.ts)), kdlZona_(), 'H:mm'),
    hace: kdlHace_(Number(e.ts), ahora), otro: kdlOtroNavegador_(e), azar: e.azar === 'crypto' ? 'crypto' : 'debil' };
}
function kindleListaApi_(ses) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal ve los Kindle.' };
  var ahora = Date.now(), ult = kdlLeerJson_(KDL_PROP_ULT_, {}) || {};
  return { ok: true, vence_dias: KDL_VENCE_DIAS_, dispositivos: kdlDispositivos_().map(function (d) { return kdlVista_(d, ult, ahora); }).reverse() };
}
/* Paso 2: { codigo, nombre, otro_navegador } → el Kindle que mostró ese código queda aprobado. Sin la consulta del paso 1
   (del mismo administrador) no aprueba; si lo pidió otro navegador, necesita otro_navegador: true (la segunda
   confirmación de la app). Al aprobar, el código deja libre su lugar en el tope de KDL_PEDIDOS_MAX_. */
function kindleAprobarApi_(ses, b) {
  b = b || {};
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal aprueba un Kindle.' };
  var codigo = String(b.codigo || '').replace(/\D/g, '');
  if (codigo.length !== 6) return { ok: false, error: 'El código tiene 6 dígitos: el que se ve en el Kindle.' };
  var c = kdlCache_(), e = kdlCodigoLeer_(codigo);
  if (!e) return { ok: false, error: 'Ese código no existe o ya venció (dura 10 minutos). En el Kindle, toca «Pedir otro código».' };
  if (!e.consultado || e.consulto !== adm.email) return { ok: false, consultar: true, error: 'Primero toca «Consultar» para ver quién pidió ese código.' };
  if (kdlOtroNavegador_(e) && b.otro_navegador !== true) return { ok: false, otro: true, error: 'Lo pidió otro navegador, no un Kindle. Confírmalo antes de aprobar.' };
  var ahora = Date.now(), l = kdlDispositivos_();
  if (l.filter(function (d) { return kdlVivo_(d, ahora); }).length >= KDL_MAX_) return { ok: false, error: 'Ya hay ' + KDL_MAX_ + ' Kindle activos. Revoca uno antes de aprobar otro.' };
  var nombre = String(b.nombre || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Kindle';
  var d = { id: 'k' + ahora.toString(36), nombre: nombre, huella: e.huella, equipo: String(e.equipo || '').slice(0, 30), creado: ahora, vence: ahora + KDL_VENCE_DIAS_ * 864e5, revocado: 0, por: adm.email,
    azar: e.azar === 'crypto' ? 'crypto' : 'debil', pantallas: KDL_PANTALLAS_.slice() };
  l.push(d); kdlGuardarDispositivos_(l);
  c.remove('kdl_cod_' + codigo); c.remove('kdl_hcod_' + e.huella);
  var pend = Number(c.get('kdl_pedidos') || 0); if (pend > 0) c.put('kdl_pedidos', String(pend - 1), KDL_CODIGO_S_);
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
/* { id, pantallas: ['alma', 'hola', …] } → las pantallas que ve ese Kindle (por ejemplo, sin Mi si queda en una sala). */
function kindlePantallasApi_(ses, b) {
  var adm = llavesAdmin_(ses); if (!adm) return { ok: false, error: 'Solo el administrador principal elige las pantallas de un Kindle.' };
  b = b || {};
  var id = String(b.id || ''), l = kdlDispositivos_(), d = l.filter(function (x) { return x.id === id; })[0];
  if (!d) return { ok: false, error: 'Ese Kindle ya no está en la lista.' };
  var pedidas = Array.isArray(b.pantallas) ? b.pantallas.map(String) : [], p = KDL_PANTALLAS_.filter(function (x) { return pedidas.indexOf(x) >= 0; });
  if (!p.length) return { ok: false, error: 'Deja al menos una pantalla en este Kindle.' };
  d.pantallas = p; kdlGuardarDispositivos_(l);
  try { hoja_(CFG.TAB_LOG).appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), '', '', 'KINDLE', 'Pantallas del Kindle cambiadas desde Ajustes', '', '', '', '', 'kindle: ' + d.nombre + ' · ' + p.join(', ') + ' · por ' + (adm.nombre || adm.email)]); } catch (x) { console.error('log kindle: ' + x); }
  return { ok: true, dispositivo: kdlVista_(d, kdlLeerJson_(KDL_PROP_ULT_, {}) || {}, Date.now()) };
}
