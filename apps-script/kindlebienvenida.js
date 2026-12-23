/* ═══ KINDLE · LA CONFIGURACIÓN EN EL CELULAR (Juan, 2-dic-2026, #1170 T4) ═══════════════════════════════════════════
   Juan: «un proceso de onboarding que se pueda hacer desde el celular», «intuitivo y fácil». Un Kindle de familia muestra
   un QR (la vista «configurar» del tablero: en Ajustes del Kindle y al terminar de emparejar) que abre en el celular
   hub.spacioam.com/alma/kindle-bienvenida.html#b=<boleto>: la configuración de ESE Kindle en 5 pasos (Bienvenida,
   Lectura, Tus libros, Mi tablero, Listo).
   · El boleto: 24 hexadecimales al azar que el Hub inventa al dibujar la vista para la llave que la pide (kbBoletoDe_),
     atado a la huella de esa llave y de UN solo uso, SIN vencimiento (Juan, 2-dic-2026: «no debería tener límite de
     tiempo o vencimiento, más bien debería tener uso único»): vive en la propiedad KB_PROP_ hasta que se usa, y el
     Kindle muestra el mismo en cada repintada. Va después de «#»: ningún servidor lo ve en la dirección. La llave del
     Kindle nunca sale del Kindle.
   · Usado el primero, el Kindle queda «configurado» y la vista cambia (Juan eligió C con las etiquetas de A): a la
     izquierda «Así quedó tu Kindle» (sus temas como etiquetas, sus fuentes, su carpeta de libros y Mi tablero) y a la
     derecha un QR nuevo, también de un solo uso, para cambiarla desde el celular.
   · La página lo cambia UNA vez (accion «abrir») por una SESIÓN de la página (40 hexadecimales; el Hub guarda solo su
     huella, KB_SESION_S_). Todo lo demás va con esa sesión, que solo sirve para el Kindle del boleto.
   · Cada pedido revisa que esa pantalla siga viva (no revocada) y que su perfil permita configurarla (kpfPerfil_: solo un
     Kindle de familia aprobado por el principal de hoy). Revocarla en Ajustes → Kindle corta la página enseguida.
   · Lo que la página ve y hace (lista cerrada, kbDatos_): el nombre corto del Kindle, el catálogo de temas de SU perfil
     con sus marcados (sin elegir todavía, los de fábrica de familia ya marcados: de_fabrica) y sus fuentes propias; guarda sus marcados (lecturaFavoritosPoner_ con su pid) y agrega o quita sus
     fuentes (lecturaPerfilFuente_: se prueban antes); y Mi tablero de ESE Kindle (#1170 T6, kindlemitablero.js: la
     asesoría con Alma, la hoja y el texto para su Claude); y Tus libros (#1170 T7, kindlemislibros.js: su carpeta «Mis
     libros» y la lista de lo que ya subió). Nunca nada del negocio, ni la Lectura del principal, ni otros Kindle.
   · Topes: KB_POR_MIN_ pedidos por minuto por sesión, KB_PRUEBAS_HORA_ fuentes probadas por hora por sesión y
     KB_ABRIR_MIN_ boletos abiertos por minuto en todo el Hub.
   Nombres con kb. Check: .github/kindle-pantalla.js, sección 13. */

var KB_PAGINA_ = 'https://hub.spacioam.com/alma/kindle-bienvenida.html#b=';
var KB_SESION_S_ = 7200;   // la página dura 2 h; el boleto no vence (se gasta al usarlo)
var KB_PROP_ = 'KINDLE_BOLETOS';   // { huella: { b: el boleto sin usar o '', c: cuándo se usó el primero (ms) o 0 } }
var KB_POR_MIN_ = 40, KB_PRUEBAS_HORA_ = 20, KB_ABRIR_MIN_ = 30;
var KB_VENCIDO_ = 'Este código ya se usó. En el Kindle abre Ajustes → «Configurar desde el celular»: ahí está el código nuevo.';
var KB_SIN_KINDLE_ = 'Este Kindle ya no está aprobado. Pídele al administrador principal que lo apruebe otra vez.';

function kbCache_() { return CacheService.getScriptCache(); }
function kbLeer_(k) { var e = null; try { e = JSON.parse(kbCache_().get(k) || 'null'); } catch (x) { e = null; } return e && /^[a-f0-9]{64}$/.test(String(e.h || '')) && Number(e.ts) > 0 ? e : null; }
function kbAzar_(n) { return kpHuella_(Utilities.getUuid() + Utilities.getUuid() + Date.now()).slice(0, n); }

/* ── 1. El Kindle: el boleto y lo que dibuja la vista «configurar» ── */
/* Lo guardado por Kindle (solo los vivos: al guardar se olvidan los revocados). */
function kbEstados_() {
  var o = null; try { o = JSON.parse(PropertiesService.getScriptProperties().getProperty(KB_PROP_) || 'null'); } catch (e) { o = null; }
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}
function kbGuardarEstados_(o) {
  var vivas = {}, l = {};
  kpPantallas_().forEach(function (d) { if (d && !d.revocado) vivas[d.huella] = 1; });
  Object.keys(o).forEach(function (h) { if (vivas[h]) l[h] = { b: /^[a-f0-9]{24}$/.test(String(o[h].b || '')) ? o[h].b : '', c: Number(o[h].c) || 0 }; });
  PropertiesService.getScriptProperties().setProperty(KB_PROP_, JSON.stringify(l));
}
function kbConCandado_(fn) { return typeof conCandado_ === 'function' ? conCandado_(fn, { espera: 3000, ocupado: null }) : fn(); }
/* El boleto de esa pantalla: el mismo hasta que se use (no vence); usado, uno nuevo. null si el Hub está ocupado. */
function kbBoletoDe_(d) {
  return kbConCandado_(function () {
    var o = kbEstados_(), e = o[d.huella] || { b: '', c: 0 };
    if (/^[a-f0-9]{24}$/.test(String(e.b || ''))) return e.b;
    e.b = kbAzar_(24); o[d.huella] = e; kbGuardarEstados_(o);
    return e.b;
  });
}
/* Lo que eligió ese Kindle, para «Así quedó tu Kindle»: nombres de sus temas y fuentes, y si ya tiene carpeta y tablero. */
function kbResumen_(pf) {
  var r = { temas: [], fuentes: [], libros: false, tablero: false };
  try { var l = kbDatos_(pf).lectura; r.temas = l.temas.filter(function (t) { return t.marcado; }).map(function (t) { return t.nombre; }); r.fuentes = l.fuentes.map(function (f) { return lecturaTexto_(f.nombre || '').slice(0, 48); }); } catch (e) { console.error('kbResumen_ lectura: ' + e); }
  try { var cl = kmlCfg_(kmlPid_(pf)); r.libros = !!(cl && cl.carpeta); } catch (e) { console.error('kbResumen_ libros: ' + e); }
  try { var ct = kmtCfg_(kmtPid_(pf)); r.tablero = !!(ct && ct.hoja && ct.carpeta && ct.bloques.length); } catch (e) { console.error('kbResumen_ tablero: ' + e); }
  return r;
}
/* Lo que necesita el dibujo (kbDibujo_): con QR solo si el perfil de esa llave se configura desde el celular. */
function kbVista_(d) {
  var pf = kpfPerfil_(d), tit = kiT_(pf, 'Configurar desde el celular');   // los textos en el idioma de ESTE Kindle (kindleidioma_vistas.js)
  if (!pf.permite('configurar')) return { ok: false, titulo: tit, texto: kiT_(pf, 'Es para un Kindle de familia. Lo de este Kindle se cambia en la app de Alma: Ajustes → Kindle.') };
  if (!pf.puede('configurar')) return { ok: false, titulo: tit, texto: kiT_(pf, KB_SIN_KINDLE_) };
  var b = kbBoletoDe_(d); if (!b) return { ok: false, titulo: tit, texto: kiT_(pf, 'No pude armar el código: prueba otra vez en un momento.') };
  var e = kbEstados_()[d.huella] || {}, r = kbResumen_(pf), ya = false;
  try { var lp = lecturaPerfilLeer_(lecturaPid_(pf)); ya = !!((lp.fav && lp.fav.length) || (lp.fuentes && lp.fuentes.length)); } catch (x) {}
  // Configurado: usó un código (desde hoy) o ya había elegido algo antes de este cambio (temas, fuentes, libros o tablero).
  var configurado = !!Number(e.c) || ya || r.libros || r.tablero;
  return { ok: true, nombre: pf.nombre, matriz: kqrMatriz_(KB_PAGINA_ + b), configurado: configurado, resumen: configurado ? r : null };
}
/* La vista «configurar» (horizontal, con el menú del perfil y Ajustes marcado). Antes de usar el primer código: qué hacer en
   3 pasos y el QR grande. Ya configurado (Juan, 2-dic-2026: «C» con las etiquetas y el texto de «A»): a la izquierda «Así
   quedó tu Kindle» y a la derecha un QR nuevo para cambiarla. QR en módulos enteros (nítido en la tinta electrónica).
   Nunca escribe la dirección ni el boleto. */
function kbDibujo_(w, h, d) {
  var L = kmLienzo_(w, h, 'ajustes', d.menu, 255, d.idioma), p = L.p, v = d.configurar || { ok: false, titulo: kiT_(p, 'Configurar desde el celular'), texto: kiT_(p, 'No pude armar el código: prueba otra vez en un momento.') };
  var X = 150;
  if (!v.ok) {
    p.esp(X, 96, kiT_(p, 'CONFIGURAR'), 'semi', 14, 102, 2.5, 'ls');
    p.t(X, 190, v.titulo, 'serif', 46, 17, 'ls');
    p.partir(v.texto, 'lora', 24, 760).slice(0, 4).forEach(function (l, i) { p.t(X, 270 + i * 36, l, 'lora', 24, 51, 'ls'); });
    return L.lz;
  }
  if (v.configurado && v.resumen) { kbResumenDibujo_(p, X, v.resumen); kbQr_(L, v.matriz, 840, 300, 344, [kiT_(p, '¿Quieres cambiar algo?'), kiT_(p, 'Escanéalo con el celular. Sirve una vez.')]); }
  else {
    p.esp(X, 96, kiT_(p, 'CONFIGURAR'), 'semi', 14, 102, 2.5, 'ls');
    p.t(X, 176, kiT_(p, 'Configura tu Kindle'), 'serif', 50, 17, 'ls');
    p.t(X, 234, kiT_(p, 'desde el celular'), 'serif', 50, 17, 'ls');
    p.caja(X, 268, X + 90, 271, 0, 187);
    [['1', kiT_(p, 'Abre la cámara del celular.')], ['2', kiT_(p, 'Apunta a este código.')], ['3', kiT_(p, 'Elige tus temas y tus fuentes.')]].forEach(function (s, i) {
      var y = 340 + i * 62;
      p.circ(X + 18, y - 8, 18, 17); p.t(X + 18, y - 8, s[0], 'negra', 18, 255, 'mm');
      p.t(X + 52, y, s[1], 'lora', 24, 17, 'ls');
    });
    p.partir(kiT_(p, 'El código sirve una vez. Después, aquí verás lo que elegiste y otro código para cambiarlo.'), 'lorai', 18, 400).slice(0, 3)
      .forEach(function (l, i) { p.t(X, 560 + i * 26, l, 'lorai', 18, 68, 'ls'); });
    kbQr_(L, v.matriz, 830, 372, 368);
  }
  if (v.nombre) p.t(X, 690, kiT_(p, 'Este Kindle: {n}', { n: v.nombre }), 'medio', 16, 102, 'ls');
  return L.lz;
}
/* «Así quedó tu Kindle»: sus temas como etiquetas (hasta 3 renglones; lo que no cabe, «+N»), sus fuentes, su carpeta de
   libros y Mi tablero, con rótulos en mayúsculas y el texto en serif (como el prototipo A). Ancho: de X a X + 480. */
function kbResumenDibujo_(p, X, r) {
  var ANCHO = 480, y = 0;
  p.esp(X, 60, kiT_(p, 'AJUSTES · TU CONFIGURACIÓN'), 'semi', 13, 102, 2.5, 'ls');
  p.t(X, 118, kiT_(p, 'Así quedó tu Kindle'), 'serif', 44, 17, 'ls');
  p.caja(X, 140, X + 90, 143, 0, 187);
  var rotulo = function (t, yy) { p.esp(X, yy, t, 'semi', 12, 102, 2, 'ls'); };
  rotulo(kiT_(p, 'TUS TEMAS DE LECTURA · {n}', { n: r.temas.length }), 186);
  y = 200;
  if (!r.temas.length) { p.t(X, y + 26, kiT_(p, 'Todavía no eliges temas.'), 'lora', 20, 51, 'ls'); y += 40; }
  else {
    var x = X, fila = 0, H = 36, sep = 8, i;
    for (i = 0; i < r.temas.length; i++) {
      var t = p.corta(r.temas[i], 'medio', 17, 260), cw = p.w(t, 'medio', 17) + 30;
      if (x + cw > X + ANCHO) { fila++; x = X; }
      if (fila > 2) break;
      var yy = y + fila * (H + sep);
      p.caja(x, yy, x + cw, yy + H, 18, 17); p.caja(x + 2, yy + 2, x + cw - 2, yy + H - 2, 16, 255);
      p.t(x + cw / 2, yy + H / 2, t, 'medio', 17, 17, 'mm');
      x += cw + sep;
    }
    if (i < r.temas.length) p.t(X + ANCHO, y + 2 * (H + sep) + H + 22, kiT_(p, '+{n} más', { n: r.temas.length - i }), 'medio', 15, 102, 'rs');
    y += (Math.min(fila, 2) + 1) * (H + sep);
  }
  var linea = function (t, yy) { p.t(X, yy, p.corta(t, 'lora', 20, ANCHO), 'lora', 20, 34, 'ls'); };
  rotulo(kiT_(p, 'TUS FUENTES · {n}', { n: r.fuentes.length }), y + 26); linea(r.fuentes.length ? r.fuentes.join(' · ') : kiT_(p, 'Todavía ninguna.'), y + 56);
  rotulo(kiT_(p, 'TUS LIBROS'), y + 100); linea(r.libros ? kiT_(p, 'Carpeta «Mis libros» lista') : kiT_(p, 'Todavía no creas tu carpeta.'), y + 130);
  rotulo(kiT_(p, 'MI TABLERO'), y + 174); linea(r.tablero ? kiT_(p, 'Listo') : kiT_(p, 'Todavía no lo armas.'), y + 204);
}
/* El QR grande a la derecha (también el de Mi tablero vacío, kindlemitablero.js): en píxeles enteros (cada módulo, un
   cuadrado de m × m) con 4 módulos de margen blanco, centrado en (cx, cy) de diseño y de hasta «lado» de ancho.
   TODOS NUESTROS QR LLEVAN ARTE (Juan, 16-dic-2026): lo pinta kqaDibujar_ (kindleqrarte.js) con una obra de dominio
   público en grises, distinta cada día y con cada boleto, y lo deja LEÍDO (si con arte no se lee, sale liso). Debajo, el
   crédito de la obra (autor y año). El único que dibuja un QR en el Kindle: no armes otro con cajas.
   Decisión 066 (docs/decisiones/066-qr-con-arte.md) */
function kbQr_(L, mz, cx, cy, lado, pie) {
  var p = L.p, n = mz.length, m = Math.max(2, Math.floor(p.S(lado) / (n + 8))), tot = m * (n + 8);
  var x0 = Math.round(p.X(cx) - tot / 2), y0 = Math.round(p.Y(cy) - tot / 2);
  kpCaja_(L.lz, x0 - 2, y0 - 2, x0 + tot + 2, y0 + tot + 2, 0, 17);
  var obra = kqaDibujar_(L.lz, x0, y0, m, mz);
  var yb = cy + tot / p.U / 2;
  if (pie) { p.t(cx, yb + 40, pie[0], 'semi', 18, 17, 'ms'); p.t(cx, yb + 68, pie[1], 'lorai', 16, 68, 'ms'); }
  else p.t(cx, yb + 40, kiT_(p, 'Escanéalo con la cámara'), 'medio', 16, 68, 'ms');
  if (obra) p.t(cx, yb + (pie ? 94 : 66), obra.artista + ', ' + obra.anio, 'lorai', 14, 102, 'ms');
}

/* ── 2. La página del celular (doPost con kindleBienvenida, sin sesión del Hub: el boleto basta) ── */
/* La pantalla viva de esa huella y su perfil, si se configura desde el celular. */
function kbPantalla_(huella) {
  var d = kpPantallas_().filter(function (x) { return x && x.huella === huella && !x.revocado; })[0];
  if (!d) return { ok: false, vencido: true, error: KB_SIN_KINDLE_ };
  var pf = kpfPerfil_(d);
  if (!pf.puede('configurar')) return { ok: false, vencido: true, error: pf.permite('configurar') ? KB_SIN_KINDLE_ : 'Esta configuración es solo para un Kindle de familia.' };
  return { ok: true, d: d, pf: pf };
}
/* Lo único que la página ve: el nombre corto del Kindle, su idioma (9-dic-2026, specs/2026-12-09-kindle-ingles T5: la
   página se pone en ese idioma) y su Lectura (su catálogo con sus marcados y sus fuentes; los nombres de los temas en su
   idioma con kiT_). */
function kbDatos_(pf) {
  var pid = lecturaPid_(pf), c = lecturaCfg_(), fav = lecturaFavoritos_(c, pid), elegidos = lecturaPerfilLeer_(pid).fav;
  return { ok: true, kindle: { nombre: pf.nombre || '', idioma: kiIdioma_(pf) },
    lectura: { max: LECTURA_MAX_ACTIVOS_, max_fuentes: LECTURA_MAX_FUENTES_, de_fabrica: !(elegidos && elegidos.length),   // todavía no eligió: vienen marcados los de fábrica de familia
      temas: lecturaCatalogoDe_(c, pid).map(function (t) { return { id: String(t.id), nombre: kiT_(pf, lecturaTexto_(t.nombre)).slice(0, 48), linea: kiT_(pf, lecturaTexto_(t.linea || '')).slice(0, 70), marcado: fav.indexOf(t.id) >= 0, propio: !!t.propio }; }),
      fuentes: lecturaPerfilLeer_(pid).fuentes.map(function (f) { return { nombre: f.nombre, url: f.url }; }) } };
}
/* accion «abrir»: el boleto (una vez) → la sesión de la página y sus datos. */
function kbAbrir_(boleto) {
  if (!/^[a-f0-9]{24}$/.test(boleto)) return { ok: false, vencido: true, error: KB_VENCIDO_ };
  var c = kbCache_(), min = 'kb_abrir_' + Math.floor(Date.now() / 60000), n = Number(c.get(min) || 0);
  if (n >= KB_ABRIR_MIN_) return { ok: false, error: 'Un momento: prueba otra vez en un minuto.' };
  c.put(min, String(n + 1), 120);
  /* De un solo uso: se borra al usarlo (el Kindle mostrará uno nuevo) y su Kindle queda «configurado». */
  var tomar = function () {
    var o = kbEstados_(), h = Object.keys(o).filter(function (x) { return o[x] && o[x].b === boleto; })[0];
    if (!h) return null;
    o[h].b = ''; if (!Number(o[h].c)) o[h].c = Date.now(); kbGuardarEstados_(o);
    return { h: h };
  };
  var e = kbConCandado_(tomar);
  if (!e) return { ok: false, vencido: true, error: KB_VENCIDO_ };
  var s = kbPantalla_(e.h); if (!s.ok) return s;
  var ses = kbAzar_(40);
  c.put('kb_s_' + kpHuella_(ses), JSON.stringify({ h: e.h, ts: Date.now() }), KB_SESION_S_);
  return Object.assign(kbDatos_(s.pf), { sesion: ses, vence: KB_SESION_S_ });
}
/* La sesión de la página → { ok, pf, h } (con el tope por minuto) o el error. */
function kbSesion_(ses) {
  if (!/^[a-f0-9]{40}$/.test(ses)) return { ok: false, vencido: true, error: KB_VENCIDO_ };
  var c = kbCache_(), h = kpHuella_(ses), e = kbLeer_('kb_s_' + h);
  if (!e) return { ok: false, vencido: true, error: 'Esta página ya venció (dura 2 horas). En el Kindle abre Ajustes → «Configurar desde el celular» y escanea el código otra vez.' };
  var k = 'kb_n_' + h + '_' + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0);
  if (n >= KB_POR_MIN_) return { ok: false, error: 'Un momento: demasiados cambios seguidos.' };
  c.put(k, String(n + 1), 120);
  var s = kbPantalla_(e.h); if (!s.ok) return s;
  return { ok: true, pf: s.pf, h: h };
}
/* doPost { kindleBienvenida: 1, accion: abrir | ver | temas | fuente | libros | libros_crear | tablero | asesoria | tablero_crear, boleto | sesion, idioma, … } → JSON.
   El idioma (9-dic-2026, specs/2026-12-09-kindle-ingles T5): lo que contesta va en el idioma de ESE Kindle (kbEnSuIdioma_).
   Antes de saber de qué Kindle es (un código ya usado, inventado o una sesión vencida), en el idioma que manda la página
   (el del celular: solo «es» o «en»; no da acceso a nada). */
function kindleBienvenidaApi_(b) {
  b = b || {};
  var q = { idioma: kiIdioma_({ idioma: b.idioma }) };
  return kbEnSuIdioma_(kbAtender_(b, q), q.idioma);
}
/* Lo que contesta la página, en su idioma: en español tal cual; en inglés, el error y el aviso de libros (los arman
   lectura.js, kindlemislibros.js, kindlemitablero.js y este archivo) pasan por kbTextoEn_, y un error lleva idioma: en. */
function kbEnSuIdioma_(r, idioma) {
  var i = r && r.kindle && r.kindle.idioma ? r.kindle.idioma : idioma;
  if (!r || i !== 'en') return r;
  if (r.error) r.error = kbTextoEn_(r.error);
  if (r.libros && r.libros.aviso) r.libros.aviso = kbTextoEn_(r.libros.aviso);
  if (!r.ok) r.idioma = 'en';
  return r;
}
/* Un texto del Hub en inglés con kiT_: tal cual si está en el diccionario; si no, con sus números y direcciones como {v0},
   {v1}… («Ya tienes {v0} fuentes: quita una antes.»). Sin inglés, el español (nunca vacío). */
function kbTextoEn_(s) {
  s = String(s == null ? '' : s);
  var t = kiT_('en', s); if (t !== s) return t;
  var vars = {}, k = 0;
  var clave = s.replace(/https?:\/\/[^\s()«»]*[^\s().,;:«»]|\d+/g, function (m) { var n = 'v' + (k++); vars[n] = m; return '{' + n + '}'; });
  return kiT_('en', clave, vars);
}
function kbAtender_(b, q) {
  var acc = String(b.accion || '');
  if (acc === 'abrir') return kbAbrir_(String(b.boleto || ''));
  var s = kbSesion_(String(b.sesion || ''));
  if (!s.ok) return s;
  q.idioma = kiIdioma_(s.pf);
  var pid = lecturaPid_(s.pf);
  if (acc === 'ver') return kbDatos_(s.pf);
  /* Mi tablero (#1170 T6, kindlemitablero.js): lo de SU Kindle (kpfPerfil_ de la sesión), nunca de otro. */
  if (acc === 'tablero') return kmtVer_(s.pf, s.h);
  if (acc === 'asesoria') return kmtAsesoria_(s.pf, s.h, b);
  if (acc === 'tablero_crear') return kmtCrear_(s.pf, s.h, b);
  /* Tus libros (#1170 T7, kindlemislibros.js): la carpeta «Mis libros» de SU Kindle y lo que ya tiene. */
  if (acc === 'libros') return kmlVer_(s.pf);
  if (acc === 'libros_crear') return kmlCrear_(s.pf, s.h, b);
  if (acc === 'temas') {
    var r = lecturaFavoritosPoner_(Array.isArray(b.temas) ? b.temas.slice(0, 40).map(String) : [], null, pid);
    return r.ok ? Object.assign(kbDatos_(s.pf), { guardado: r.favoritos.length }) : { ok: false, error: r.error };
  }
  if (acc === 'fuente') {
    var c = kbCache_(), kp = 'kb_p_' + s.h + '_' + Math.floor(Date.now() / 3600000), np = Number(c.get(kp) || 0);
    if (!b.quitar) { if (np >= KB_PRUEBAS_HORA_) return { ok: false, error: kiT_(s.pf, 'Ya probaste {n} fuentes en una hora: espera un rato.', { n: KB_PRUEBAS_HORA_ }) }; c.put(kp, String(np + 1), 3700); }
    var rf = lecturaPerfilFuente_(pid, { url: String(b.url || '').slice(0, 300), nombre: String(b.nombre || '').slice(0, 80), quitar: !!b.quitar });
    if (!rf.ok) return { ok: false, error: rf.error };
    return Object.assign(kbDatos_(s.pf), { fuente: { agregada: rf.agregada || '', ya_estaba: !!rf.ya_estaba, quitada: !!rf.quitada, marcado: !!rf.marcado, recientes: Number(rf.recientes) || 0 } });
  }
  return { ok: false, error: 'Esa acción no existe.' };
}
