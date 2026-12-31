/* ═══ SECRETOS TACHADOS ANTES DE LA IA (idea de OpenUltron, 17-dic-2026). Decisión 081 (docs/decisiones/081-lo-de-ultron.md) ═════════════════════════════════
   Juan (17-dic-2026): «todas las funcionalidades que ellos hacen, me gustaría que las pudiéramos hacer nosotros». OpenUltron
   (github.com/codeWithNitish01/OpenUltron, Apache 2.0, ver su NOTICE; derivado de OpenJarvis de Stanford) limpia todo texto
   que va a un modelo en la nube (server/ultron_safety.py): llaves, JWT, códigos de un solo uso y tarjetas. Aquí la idea se
   escribe de nuevo, en una sola función (secretosTachar_), sin copiar su código.
   Dónde corre (diseño, escalón 1 de la pirámide): en sesResultado_ (sesiones.js), antes de guardar lo que se ve en una página;
   en iaMensajes_ (ia.js), por donde pasan TODAS las llamadas a Claude
   (directo y Vertex); y al guardar cada fila del chat (texto y acciones), para que tampoco lleguen a las sesiones de Claude
   que leen el historial (op_rango, op_ultimos). Nadie más arma su propio tachado: .github/secretos-tachar.js lo revisa.
   Qué se tacha (y qué NO, a propósito):
     · llaves con prefijo conocido (sk-ant-, sk-, nvapi-, ghp_/gho_/github_pat_, AIza, xox?-, AKIA, rk_/pk_live_, whsec_,
       dsbot-, y sk_ con 32 o más, si trae algún número: un nombre largo de código no es una llave);
     · encabezados «Bearer …» y JWT (tres trozos base64url que empiezan con eyJ);
     · tarjetas: 13 a 19 dígitos (con espacios o guiones) que pasan Luhn y empiezan como una tarjeta (3, 4, 5, 6 o, con 16, 2221 a 2720);
     · códigos de verificación: 4 a 8 dígitos SOLO junto a «código de verificación», «verification code», «OTP», «código de
       un solo uso», «one-time»… Los códigos de puerta, de caja, de la cerradura o de wifi NO se tachan: Alma los necesita para la operación
       («el código de la puerta es 4821» pasa igual).
     · NO se tachan cuentas bancarias, teléfonos ni correos: son datos de la operación (la página Pagar, los huéspedes).
   Lo tachado queda como «[llave quitada]», «[tarjeta quitada]», «[código quitado]» para que el modelo sepa que había algo. */

var SECRETOS_LLAVE_RE_ = /\b(?:sk-ant-[A-Za-z0-9_\-]{16,}|sk-(?:proj-)?[A-Za-z0-9_\-]{20,}|nvapi-[A-Za-z0-9_\-]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_\-]{30,}|xox[abpsr]-[A-Za-z0-9\-]{10,}|AKIA[0-9A-Z]{16}|(?:rk|sk|pk)_live_[A-Za-z0-9]{16,}|whsec_[A-Za-z0-9]{16,}|sk_(?=[A-Za-z0-9_\-]*\d)[A-Za-z0-9_\-]{32,}|ds[bB]ot-[A-Za-z0-9_\-]{8,})/g;
var SECRETOS_BEARER_RE_ = /\b(Bearer)\s+[A-Za-z0-9._~+\/=\-]{20,}/g;
var SECRETOS_JWT_RE_ = /\beyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}/g;
var SECRETOS_TARJETA_RE_ = /(?:^|[^\d])((?:2[2-7]|[3-6]\d)\d\d(?:[ \u00a0\-]?\d){9,15})(?!\d)/g;
/* Sin «código de seguridad», «security code» ni «passcode» a propósito: así llaman a veces al de una caja o una
   cerradura inteligente, y esos son de la operación (ronda 2 de revisión, specs/2026-12-17-ultron/rondas.md). */
var SECRETOS_OTP_RE_ = /((?:c[oó]digo(?: de)? (?:verificaci[oó]n|un solo uso|confirmaci[oó]n de (?:inicio|acceso))|verification code|one[- ]time (?:code|password|passcode)|\bOTP\b|\b2FA\b)[^\d\n]{0,25})(\d{4,8})(?!\d)/gi;

/* ¿Pasa Luhn? (el dígito de control de las tarjetas) */
function secretosLuhn_(digitos) {
  var s = 0, par = false;
  for (var i = digitos.length - 1; i >= 0; i--) {
    var d = digitos.charCodeAt(i) - 48;
    if (par) { d *= 2; if (d > 9) d -= 9; }
    s += d; par = !par;
  }
  return s % 10 === 0;
}

/* Las que empiezan en 2 son solo las Mastercard: 16 dígitos, de 2221 a 2720. Un DPI (13 dígitos, muchos empiezan en 22 a 27) o dos
   teléfonos seguidos no son una tarjeta. */
function secretosDeTarjeta_(d) { var p = +d.slice(0, 4); return d.charAt(0) !== '2' || (d.length === 16 && p >= 2221 && p <= 2720); }

/* Cuántos caracteres del comienzo de «num» son una tarjeta (0 = ninguna). La regla de arriba se come también un grupo
   corto que venga después («4111 1111 1111 1111 12/28» → «… 1111 12»): si el total no pasa Luhn, se prueba quitando
   grupos del final, uno por uno, mientras queden 13 dígitos o más (ronda 2 de revisión). */
function secretosTarjetaLargo_(num) {
  var cortes = [num.length], re = /[ \u00a0\-]/g, x;
  while ((x = re.exec(num))) cortes.push(x.index);
  cortes.sort(function (a, b) { return b - a; });
  for (var i = 0; i < cortes.length; i++) {
    var d = num.slice(0, cortes[i]).replace(/[ \u00a0\-]/g, '');
    if (d.length < 13) break;
    if (d.length <= 19 && secretosDeTarjeta_(d) && secretosLuhn_(d)) return cortes[i];
  }
  return 0;
}

/* → { texto, n, tipos } con lo secreto tachado. Un texto sin nada que tachar vuelve igual (mismo string, n = 0). */
function secretosTachar_(texto) {
  if (typeof texto !== 'string' || texto.length < 4) return { texto: texto, n: 0, tipos: [] };
  var n = 0, tipos = {}, t = texto;
  var marca = function (tipo) { n++; tipos[tipo] = 1; };
  t = t.replace(SECRETOS_LLAVE_RE_, function () { marca('llave'); return '[llave quitada]'; });
  t = t.replace(SECRETOS_BEARER_RE_, function (m, b) { marca('llave'); return b + ' [llave quitada]'; });
  t = t.replace(SECRETOS_JWT_RE_, function () { marca('llave'); return '[llave quitada]'; });
  t = t.replace(SECRETOS_TARJETA_RE_, function (m, num) {
    var largo = secretosTarjetaLargo_(num);
    if (!largo) return m;
    marca('tarjeta'); return m.slice(0, m.length - num.length) + '[tarjeta quitada]' + num.slice(largo);
  });
  t = t.replace(SECRETOS_OTP_RE_, function (m, antes) { marca('codigo'); return antes + '[código quitado]'; });
  return { texto: n ? t : texto, n: n, tipos: Object.keys(tipos) };
}
function secretosTexto_(texto) { return secretosTachar_(texto).texto; }

/* El contenido de un mensaje de la API de Claude (texto o bloques): tacha texto y resultados de herramientas.
   No toca imágenes ni lo que el propio modelo pidió (tool_use). → el mismo objeto si no cambió nada. */
function secretosContenido_(c) {
  if (typeof c === 'string') return secretosTexto_(c);
  if (!Array.isArray(c)) return c;
  var cambio = false, out = c.map(function (b) {
    if (!b || typeof b !== 'object') return b;
    if (b.type === 'text' && typeof b.text === 'string') { var rt = secretosTachar_(b.text); if (rt.n) { cambio = true; return Object.assign({}, b, { text: rt.texto }); } return b; }
    if (b.type === 'tool_result' && b.content != null) { var cc = secretosContenido_(b.content); if (cc !== b.content) { cambio = true; return Object.assign({}, b, { content: cc }); } return b; }
    return b;
  });
  return cambio ? out : c;
}
/* Todos los mensajes de una llamada. → el mismo arreglo si no cambió nada. */
function secretosMensajes_(messages) {
  if (!Array.isArray(messages)) return messages;
  var cambio = false, res = messages.map(function (m) {
    if (!m || m.content == null) return m;
    var c = secretosContenido_(m.content);
    if (c === m.content) return m;
    cambio = true; return Object.assign({}, m, { content: c });
  });
  if (cambio) console.warn('secretosMensajes_: taché algo secreto antes de mandarlo a la IA');
  return cambio ? res : messages;
}
/* Cualquier dato hecho de textos, listas y objetos (las acciones de una fila del chat, lo que una herramienta de la voz
   le devuelve a ElevenLabs): tacha cada texto. Números, fechas y lo demás quedan igual. → el mismo valor si no cambió
   nada; si cambió, una copia (nunca toca el original). Hasta 8 niveles: más hondo no hay datos nuestros. */
function secretosDatos_(x, nivel) {
  nivel = nivel || 0;
  if (typeof x === 'string') return secretosTexto_(x);
  if (!x || typeof x !== 'object' || nivel > 8 || x instanceof Date) return x;
  var cambio = false;
  if (Array.isArray(x)) {
    var arr = x.map(function (v) { var w = secretosDatos_(v, nivel + 1); if (w !== v) cambio = true; return w; });
    return cambio ? arr : x;
  }
  var obj = {};
  Object.keys(x).forEach(function (k) { var v = x[k], w = secretosDatos_(v, nivel + 1); if (w !== v) cambio = true; obj[k] = w; });
  return cambio ? obj : x;
}
