/* ═══ TECLADO DE ALMA (Juan, 17-dic-2026, camino A; specs/2026-12-17-alma-teclado, ticket T1) ═══════════════════════
   La Barrita de Alma vive en una extensión de teclado de alma-app (TecladoAlma): en cualquier app del iPad, con un toque a
   «Mejora», manda lo escrito y recibe el mismo texto corregido, en el tono de Juan, para cambiarlo ahí mismo.

   Dos llamadas:
     · La app (con la sesión del principal, hub · tecladoFicha { renovar?, medida? }) pide la FICHA DEL TECLADO: una llave
       que solo sirve para tecladoAlma. El teclado nunca tiene la sesión del Hub (con ella se podría hacer todo lo del
       principal); si la ficha se filtra, solo deja mejorar textos, con tope por hora. Se guarda solo su huella (SHA-256)
       en TECLADO_FICHA, una a la vez: pedir otra deja muerta la anterior. Vence a los 30 días; la app la renueva antes.
       La app también trae la medida del teclado (cuántas veces salió la barrita, con o sin teclado físico, y su alto),
       que el teclado anota en el llavero compartido sin mandar nada él solo: la guarda TECLADO_MEDIDA.
     · El teclado ({ tecladoAlma: 1, ficha, comando: 'mejora', texto, fisico?, ipad?, alto? }, sin hub:1) solo cuando Juan
       toca un botón de la barrita. → { ok, texto } o { ok: false, error, codigo }.

   Reglas (spec): solo el administrador principal; el modelo rápido (rapidoModelo_); tope de TECLADO_POR_HORA_; si el texto
   trae una clave, una tarjeta o un código (secretosTachar_, Decisión 081) NO se manda a la IA: se le dice a Juan que lo
   quite (si se mandara tachado, el texto mejorado volvería sin su clave y la borraría del campo). El texto no se guarda en
   hojas, caché ni trazas: la traza solo lleva comando, largo, tiempo y si había teclado físico.
   ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
var TECLADO_POR_HORA_ = 60;                      // pedidos por hora como mucho (todos los comandos)
var TECLADO_LETRAS_ = 4000;                      // lo mismo que TecladoAlmaReglas.tope en la app
var TECLADO_FICHA_DIAS_ = 30;
var TECLADO_FICHA_RX_ = /^tk_[a-f0-9]{48}$/;
var TECLADO_COMANDOS_ = { mejora: 1 };           // T2 suma responde; T3 dicta (specs/2026-12-17-alma-teclado/tareas.md)
var TECLADO_MEJORA_REGLAS_ = [
  'Ahora corriges lo que Juan escribió en su iPad, en cualquier app (un mensaje, un correo, una nota, una búsqueda).',
  'Devuelve el MISMO texto mejorado en el tono de Juan (no en el tuyo: lo firma él): directo, cálido y sencillo, frases cortas, sin formalidades de más.',
  'Corrige ortografía, acentos, puntuación y gramática; aclara lo confuso. Mismo idioma del texto (si está en inglés, en inglés).',
  'Conserva el sentido, los nombres, los números, las fechas, los enlaces y los emojis tal cual. No inventes datos.',
  'No lo alargues: igual de largo o más corto. Sin saludos, firmas ni despedidas que no estaban.',
  'Si ya está bien, devuélvelo igual. Si es una búsqueda o un asunto corto, responde igual de corto.',
  'Responde SOLO con el texto final: sin comillas, sin explicaciones, sin «Aquí está».'
].join('\n');

function tecladoHuella_(f) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(f || ''), Utilities.Charset.UTF_8)); }
function tecladoFichaLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('TECLADO_FICHA') || 'null'); } catch (e) { return null; } }

/* La app con la sesión del principal: la ficha nueva (si renovar o si no hay una viva) y la medida del teclado. */
function tecladoFichaApi_(ses, b) {
  b = b || {};
  if (!ses) return { ok: false, error: VOZ_SIN_SESION_ };
  var adm = vozWebAdmin_(ses);
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'El Teclado de Alma es solo para el administrador principal.', codigo: 'no_principal' };
  if (b.medida && typeof b.medida === 'object') tecladoMedidaGuardar_(b.medida, 'app');
  var viva = tecladoFichaLeer_();
  if (!b.renovar && viva && viva.e === adm.email && viva.exp > Date.now()) return { ok: true, renovada: false, vence: viva.exp };
  var ficha = 'tk_' + (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').toLowerCase().slice(0, 48);
  var exp = Date.now() + TECLADO_FICHA_DIAS_ * 86400000;
  PropertiesService.getScriptProperties().setProperty('TECLADO_FICHA', JSON.stringify({ h: tecladoHuella_(ficha), e: adm.email, exp: exp, desde: Date.now() }));
  return { ok: true, renovada: true, ficha: ficha, vence: exp };
}

/* La medida: solo números y la hora (nunca texto). quien: 'app' (lo que anotó el teclado y trajo la app) o 'mejora'. */
function tecladoMedidaGuardar_(m, quien) {
  var n = function (x) { x = Math.round(Number(x)); return isFinite(x) && x >= 0 ? Math.min(x, 1e7) : 0; };
  var p = PropertiesService.getScriptProperties(), o = {};
  try { o = JSON.parse(p.getProperty('TECLADO_MEDIDA') || '{}') || {}; } catch (e) { o = {}; }
  if (quien === 'app') {
    o.barrita = { veces: n(m.veces), con_fisico: n(m.conFisico), sin_fisico: n(m.sinFisico), alto: n(m.alto), mejoras: n(m.mejoras),
      ultima: m.ultima ? new Date(n(m.ultima) * 1000).toISOString() : '', recibida: new Date().toISOString() };
  } else {
    o.ultima_mejora = { fisico: m.fisico === true ? 'si' : m.fisico === false ? 'no' : '?', ipad: !!m.ipad, alto: n(m.alto), hora: new Date().toISOString() };
  }
  p.setProperty('TECLADO_MEDIDA', JSON.stringify(o));
  return o;
}

/* El robot (teclado_medida): ¿la barrita salió en el iPad de Juan con el Magic Keyboard puesto? */
function tecladoMedidaRobot_() {
  var o = {}; try { o = JSON.parse(PropertiesService.getScriptProperties().getProperty('TECLADO_MEDIDA') || '{}') || {}; } catch (e) {}
  var f = tecladoFichaLeer_();
  return { ok: true, medida: o, ficha: f ? { viva: f.exp > Date.now(), vence: new Date(f.exp).toISOString(), desde: f.desde ? new Date(f.desde).toISOString() : '' } : null };
}

/* El teclado: sin sesión, con su ficha. */
function tecladoAlmaApi_(b) {
  b = b || {};
  var t0 = Date.now(), out;
  try { out = tecladoAlmaTurno_(b); } catch (e) { console.error('tecladoAlma_: ' + e); out = { ok: false, error: 'No pude ahora. Intenta otra vez.', codigo: 'error' }; }
  try {
    if (typeof calleTraza_ === 'function') calleTraza_('teclado_alma', { via: 'teclado', comando: String(b.comando || '').slice(0, 12), largo: String(b.texto || '').length,
      fisico: b.fisico === true ? 1 : b.fisico === false ? 0 : undefined, ms: Date.now() - t0, codigo: out.ok ? undefined : out.codigo }, out.ok !== false);
  } catch (e) {}
  return out;
}
function tecladoAlmaTurno_(b) {
  var ficha = String(b.ficha || '');
  if (!TECLADO_FICHA_RX_.test(ficha)) return { ok: false, error: 'Abre Alma una vez para activar el teclado.', codigo: 'ficha' };
  var viva = tecladoFichaLeer_();
  if (!viva || viva.h !== tecladoHuella_(ficha) || !(viva.exp > Date.now())) return { ok: false, error: 'Abre Alma una vez para activar el teclado.', codigo: 'ficha' };
  var adm = adminPorEmail_(viva.e);
  if (!adm || !adm.tels || !adm.tels.length || !esAdminPrincipal_(adm)) return { ok: false, error: 'El Teclado de Alma es solo para el administrador principal.', codigo: 'no_principal' };
  var comando = String(b.comando || '');
  if (!TECLADO_COMANDOS_[comando]) return { ok: false, error: 'Ese botón todavía no está.', codigo: 'comando' };
  if (typeof cupoPermite_ === 'function' && !cupoPermite_('alma')) return { ok: false, error: CUPO_PAUSA_ALMA_, codigo: 'cupo' };
  var texto = String(b.texto || '');
  if (!texto.trim()) return { ok: false, error: 'Escribe algo primero.', codigo: 'vacio' };
  if (texto.length > TECLADO_LETRAS_) return { ok: false, error: 'Es mucho texto: selecciona un pedazo más corto.', codigo: 'largo' };
  if (secretosTachar_(texto).n) return { ok: false, error: 'Veo una clave o un código: no lo mando. Quítalo o selecciona solo lo demás.', codigo: 'secreto' };
  var c = CacheService.getScriptCache(), k = 'teclado_' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMddHH'), n = Number(c.get(k) || 0);
  if (n >= TECLADO_POR_HORA_) return { ok: false, error: 'Ya van ' + TECLADO_POR_HORA_ + ' en una hora. Prueba en un rato.', codigo: 'tope' };
  c.put(k, String(n + 1), 3700);
  if (b.fisico != null || b.alto != null) { try { tecladoMedidaGuardar_(b, 'mejora'); } catch (e) {} }
  var nuevo = tecladoMejorar_(texto);
  if (!nuevo) return { ok: false, error: 'No pude mejorarlo ahora. Intenta otra vez.', codigo: 'ia' };
  return { ok: true, texto: nuevo };
}

/* El modelo rápido, sin temperatura (la familia 5.5 no la acepta). Lo que vuelve: el texto solo, sin comillas de más. */
function tecladoMejorar_(texto) {
  var max = Math.min(1600, Math.max(200, Math.ceil(texto.length / 2) + 120));
  var sistema = almaIdentidad_() + '\n\n' + TECLADO_MEJORA_REGLAS_;   // quién es Alma sale de la fuente única (playbooks/alma.json)
  var r = String(claude_(rapidoModelo_(), max, sistema, 'Texto de Juan:\n' + texto, null) || '').trim();
  r = r.replace(/^(aquí (está|tienes)[^:\n]*:\s*)/i, '').replace(/^["«“](.*)["»”]$/s, '$1').trim();
  return r.slice(0, TECLADO_LETRAS_ + 400);
}
