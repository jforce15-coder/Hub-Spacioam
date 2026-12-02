/* ═══ KINDLE · LA CONFIGURACIÓN EN EL CELULAR (Juan, 2-dic-2026, #1170 T4) ═══════════════════════════════════════════
   Juan: «un proceso de onboarding que se pueda hacer desde el celular», «intuitivo y fácil». Un Kindle de familia muestra
   un QR (la vista «configurar» del tablero: en Ajustes del Kindle y al terminar de emparejar) que abre en el celular
   hub.spacioam.com/alma/kindle-bienvenida.html#b=<boleto>: la configuración de ESE Kindle en 5 pasos (Bienvenida,
   Lectura, Tus libros, Mi tablero, Listo).
   · El boleto: 24 hexadecimales al azar que el Hub inventa al dibujar la vista para la llave que la pide (kbBoletoDe_),
     atado a la huella de esa llave, de UN solo uso y que vence a los KB_BOLETO_S_. Mientras no se usa y le quede más de
     KB_REUSAR_S_, el Kindle muestra el mismo (no se gasta uno por repintada). Va después de «#»: ningún servidor lo ve
     en la dirección. La llave del Kindle nunca sale del Kindle.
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
var KB_BOLETO_S_ = 1800, KB_REUSAR_S_ = 600, KB_SESION_S_ = 7200;   // el boleto vale 30 min; se repite si le quedan más de 10; la página, 2 h
var KB_POR_MIN_ = 40, KB_PRUEBAS_HORA_ = 20, KB_ABRIR_MIN_ = 30;
var KB_VENCIDO_ = 'Este código ya se usó o venció. En el Kindle abre Ajustes → «Configurar desde el celular» y escanea el nuevo.';
var KB_SIN_KINDLE_ = 'Este Kindle ya no está aprobado. Pídele al administrador principal que lo apruebe otra vez.';

function kbCache_() { return CacheService.getScriptCache(); }
function kbLeer_(k) { var e = null; try { e = JSON.parse(kbCache_().get(k) || 'null'); } catch (x) { e = null; } return e && /^[a-f0-9]{64}$/.test(String(e.h || '')) && Number(e.ts) > 0 ? e : null; }
function kbAzar_(n) { return kpHuella_(Utilities.getUuid() + Utilities.getUuid() + Date.now()).slice(0, n); }

/* ── 1. El Kindle: el boleto y lo que dibuja la vista «configurar» ── */
/* El boleto de esa pantalla: el mismo mientras no se use y le quede más de KB_REUSAR_S_; si no, uno nuevo. */
function kbBoletoDe_(d) {
  var c = kbCache_(), k = 'kb_ult_' + d.huella, ya = String(c.get(k) || ''), ahora = Date.now();
  var e = /^[a-f0-9]{24}$/.test(ya) ? kbLeer_('kb_b_' + ya) : null;
  if (e && e.h === d.huella && ahora - Number(e.ts) < (KB_BOLETO_S_ - KB_REUSAR_S_) * 1000) return ya;
  var b = kbAzar_(24);
  c.put('kb_b_' + b, JSON.stringify({ h: d.huella, ts: ahora }), KB_BOLETO_S_);
  c.put(k, b, KB_BOLETO_S_);
  return b;
}
/* Lo que necesita el dibujo (kbDibujo_): con QR solo si el perfil de esa llave se configura desde el celular. */
function kbVista_(d) {
  var pf = kpfPerfil_(d);
  if (!pf.permite('configurar')) return { ok: false, titulo: 'Configurar desde el celular', texto: 'Es para un Kindle de familia. Lo de este Kindle se cambia en la app de Alma: Ajustes → Kindle.' };
  if (!pf.puede('configurar')) return { ok: false, titulo: 'Configurar desde el celular', texto: KB_SIN_KINDLE_ };
  return { ok: true, nombre: pf.nombre, matriz: kqrMatriz_(KB_PAGINA_ + kbBoletoDe_(d)), minutos: Math.round(KB_BOLETO_S_ / 60) };
}
/* La vista «configurar» (horizontal, con el menú del perfil y Ajustes marcado): a la izquierda qué hacer en 3 pasos, a la
   derecha el QR grande sobre blanco (módulos enteros en píxeles: nítido en la tinta electrónica). Nunca escribe la
   dirección ni el boleto. */
function kbDibujo_(w, h, d) {
  var L = kmLienzo_(w, h, 'ajustes', d.menu, 255), p = L.p, v = d.configurar || { ok: false, titulo: 'Configurar desde el celular', texto: 'No pude armar el código: prueba otra vez en un momento.' };
  var X = 150;
  p.esp(X, 96, 'CONFIGURAR', 'semi', 14, 102, 2.5, 'ls');
  if (!v.ok) {
    p.t(X, 190, v.titulo, 'serif', 46, 17, 'ls');
    p.partir(v.texto, 'lora', 24, 760).slice(0, 4).forEach(function (l, i) { p.t(X, 270 + i * 36, l, 'lora', 24, 51, 'ls'); });
    return L.lz;
  }
  p.t(X, 176, 'Configura tu Kindle', 'serif', 50, 17, 'ls');
  p.t(X, 234, 'desde el celular', 'serif', 50, 17, 'ls');
  p.caja(X, 268, X + 90, 271, 0, 187);
  [['1', 'Abre la cámara del celular.'], ['2', 'Apunta a este código.'], ['3', 'Elige tus temas y tus fuentes.']].forEach(function (s, i) {
    var y = 340 + i * 62;
    p.circ(X + 18, y - 8, 18, 17); p.t(X + 18, y - 8, s[0], 'negra', 18, 255, 'mm');
    p.t(X + 52, y, s[1], 'lora', 24, 17, 'ls');
  });
  p.partir('El código sirve una vez y vence en ' + v.minutos + ' minutos. Si venció, vuelve a abrir esta pantalla.', 'lorai', 18, 400).slice(0, 3)
    .forEach(function (l, i) { p.t(X, 560 + i * 26, l, 'lorai', 18, 68, 'ls'); });
  if (v.nombre) p.t(X, 690, 'Este Kindle: ' + v.nombre, 'medio', 16, 102, 'ls');
  kbQr_(L, v.matriz, 830, 372, 360);
  return L.lz;
}
/* El QR grande a la derecha (también el de Mi tablero vacío, kindlemitablero.js): en píxeles enteros (cada módulo, un
   cuadrado de m × m) con 4 módulos de margen blanco, centrado en (cx, cy) de diseño y de hasta «lado» de ancho. */
function kbQr_(L, mz, cx, cy, lado) {
  var p = L.p, n = mz.length, m = Math.max(2, Math.floor(p.S(lado) / (n + 8))), tot = m * (n + 8);
  var x0 = Math.round(p.X(cx) - tot / 2), y0 = Math.round(p.Y(cy) - tot / 2);
  kpCaja_(L.lz, x0 - 2, y0 - 2, x0 + tot + 2, y0 + tot + 2, 0, 17);
  kpCaja_(L.lz, x0, y0, x0 + tot, y0 + tot, 0, 255);
  for (var y = 0; y < n; y++) {
    for (var x = 0; x < n; x++) {
      if (!mz[y][x]) continue;
      var x1 = x; while (x1 + 1 < n && mz[y][x1 + 1]) x1++;   // una racha de oscuros, una sola caja
      kpCaja_(L.lz, x0 + (x + 4) * m, y0 + (y + 4) * m, x0 + (x1 + 5) * m, y0 + (y + 5) * m, 0, 0);
      x = x1;
    }
  }
  p.t(cx, cy + tot / p.U / 2 + 40, 'Escanéalo con la cámara', 'medio', 16, 68, 'ms');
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
/* Lo único que la página ve: el nombre corto del Kindle y su Lectura (su catálogo con sus marcados y sus fuentes). */
function kbDatos_(pf) {
  var pid = lecturaPid_(pf), c = lecturaCfg_(), fav = lecturaFavoritos_(c, pid), elegidos = lecturaPerfilLeer_(pid).fav;
  return { ok: true, kindle: { nombre: pf.nombre || '' },
    lectura: { max: LECTURA_MAX_ACTIVOS_, max_fuentes: LECTURA_MAX_FUENTES_, de_fabrica: !(elegidos && elegidos.length),   // todavía no eligió: vienen marcados los de fábrica de familia
      temas: lecturaCatalogoDe_(c, pid).map(function (t) { return { id: String(t.id), nombre: lecturaTexto_(t.nombre).slice(0, 48), linea: lecturaTexto_(t.linea || '').slice(0, 70), marcado: fav.indexOf(t.id) >= 0, propio: !!t.propio }; }),
      fuentes: lecturaPerfilLeer_(pid).fuentes.map(function (f) { return { nombre: f.nombre, url: f.url }; }) } };
}
/* accion «abrir»: el boleto (una vez) → la sesión de la página y sus datos. */
function kbAbrir_(boleto) {
  if (!/^[a-f0-9]{24}$/.test(boleto)) return { ok: false, vencido: true, error: KB_VENCIDO_ };
  var c = kbCache_(), min = 'kb_abrir_' + Math.floor(Date.now() / 60000), n = Number(c.get(min) || 0);
  if (n >= KB_ABRIR_MIN_) return { ok: false, error: 'Un momento: prueba otra vez en un minuto.' };
  c.put(min, String(n + 1), 120);
  var tomar = function () { var e = kbLeer_('kb_b_' + boleto); c.remove('kb_b_' + boleto); return e; };   // de un solo uso
  var e = typeof conCandado_ === 'function' ? conCandado_(tomar, { espera: 3000, ocupado: null }) : tomar();
  if (!e || Date.now() - Number(e.ts) > KB_BOLETO_S_ * 1000) return { ok: false, vencido: true, error: KB_VENCIDO_ };
  if (c.get('kb_ult_' + e.h) === boleto) c.remove('kb_ult_' + e.h);   // el Kindle mostrará uno nuevo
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
/* doPost { kindleBienvenida: 1, accion: abrir | ver | temas | fuente | libros | libros_crear | tablero | asesoria | tablero_crear, boleto | sesion, … } → JSON. */
function kindleBienvenidaApi_(b) {
  b = b || {};
  var acc = String(b.accion || '');
  if (acc === 'abrir') return kbAbrir_(String(b.boleto || ''));
  var s = kbSesion_(String(b.sesion || ''));
  if (!s.ok) return s;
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
    if (!b.quitar) { if (np >= KB_PRUEBAS_HORA_) return { ok: false, error: 'Ya probaste ' + KB_PRUEBAS_HORA_ + ' fuentes en una hora: espera un rato.' }; c.put(kp, String(np + 1), 3700); }
    var rf = lecturaPerfilFuente_(pid, { url: String(b.url || '').slice(0, 300), nombre: String(b.nombre || '').slice(0, 80), quitar: !!b.quitar });
    if (!rf.ok) return { ok: false, error: rf.error };
    return Object.assign(kbDatos_(s.pf), { fuente: { agregada: rf.agregada || '', ya_estaba: !!rf.ya_estaba, quitada: !!rf.quitada, marcado: !!rf.marcado, recientes: Number(rf.recientes) || 0 } });
  }
  return { ok: false, error: 'Esa acción no existe.' };
}
