/* ═══ PAGAR A SPACIO AM (Juan, 14-dic-2026) ═══════════════════════════════════════════════════════════════════════
   Juan: «Me gustaría que aquí hubiera opción también para pagar con tarjeta y que lo conectemos a nuestro Stripe. La
   persona debería poder elegir. Como son socios, podemos crear un link ya con el monto, o la persona puede elegir el monto.»
   La página pública hub.spacioam.com/pagar/ (pagar/index.html, sin sesión: la abre quien paga) habla con esta parte por
   doPost con { pagar: 1, accion } y sin llave del Hub:
   · datos        → el cobro (concepto, monto, moneda) y las cuentas de depósito de Grow (hoja 41_CUENTAS, op cuentas;
                    nunca en el repo, que es público) y si hay tarjeta (solo con la llave STRIPE_SECRET).
   · tarjeta      → crea un Stripe Checkout con la llave secreta (Ajustes → Llaves) y devuelve su dirección.
   · confirmar    → al volver de Stripe (?pagado=<id de sesión>) el Hub le pregunta a Stripe si está pagado (Apps Script
                    no lee el encabezado Stripe-Signature: nada de webhooks), lo anota UNA vez en la hoja privada
                    PAGOS_SPACIO (sin datos de tarjeta ni correo) y avisa a Juan en el Centro de mando.
   · comprobante  → la foto o el PDF de una transferencia va a una carpeta privada de Drive, se anota y avisa a Juan.
   El Enlace de pago (herramienta de Alma y acción del robot pago_enlace): con monto, el concepto, el monto y la moneda van
   firmados (HMAC-SHA256 con la propiedad PAGO_FIRMA, que el Hub inventa la primera vez): cambiar una letra de la dirección
   invalida el enlace. Sin monto, quien paga lo escribe dentro de los mínimos y máximos de PAGAR_LIM_.
   Sin la llave de Stripe, el botón Tarjeta no aparece y la página dice solo transferencia. Check: .github/pagar.js */

var PAGAR_PAGINA_ = 'https://hub.spacioam.com/pagar/';
var PAGAR_TAB_ = 'PAGOS_SPACIO';
var PAGAR_CAB_ = ['fecha', 'via', 'concepto', 'monto', 'moneda', 'estado', 'sesion', 'enlace', 'quien', 'archivo'];
var PAGAR_FIRMA_K_ = 'PAGO_FIRMA';
var PAGAR_LIM_ = { GTQ: { min: 50, max: 150000, maxFirmado: 750000 }, USD: { min: 10, max: 20000, maxFirmado: 100000 } };
var PAGAR_TOPES_ = { min: [60, 60], tarjeta: [30, 3600], comprobante: [20, 3600] };   // [cuántos, en cuántos segundos], en todo el Hub
var PAGAR_TIPOS_ = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/heic': '.heic', 'image/webp': '.webp', 'application/pdf': '.pdf' };
var PAGAR_ARCHIVO_MAX_ = 6 * 1024 * 1024;
var PAGAR_INVALIDO_ = 'Este enlace de pago no es válido o fue cambiado. Pide uno nuevo a Spacio AM.';

/* ── Lo que llega de afuera ── */
function pagarTexto_(s, n) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 120);
}
function pagarMoneda_(d) { d = String(d || '').trim().toUpperCase(); return d === 'Q' || d === 'GTQ' ? 'GTQ' : d === 'US$' || d === 'USD' || d === '$' ? 'USD' : ''; }
/* «3000», «3,000.50» o 3000 → centavos (300000); lo que no es un monto, null. */
function pagarCentavos_(m) {
  if (m == null || m === '') return null;
  var t = typeof m === 'number' ? String(m) : String(m).replace(/[,\s]/g, '');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}
function pagarMontoTexto_(c) { var n = (c / 100).toFixed(2).split('.'); return n[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + n[1]; }
function pagarMontoBonito_(c, moneda) { return (moneda === 'USD' ? 'US$ ' : 'Q ') + pagarMontoTexto_(c); }

/* ── La firma del enlace ── */
function pagarClave_() {
  var p = PropertiesService.getScriptProperties(), k = p.getProperty(PAGAR_FIRMA_K_);
  if (k && k.length >= 32) return k;
  k = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Date.now())
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
  p.setProperty(PAGAR_FIRMA_K_, k);
  return k;
}
function pagarFirma_(concepto, centavos, moneda) {
  var sig = Utilities.computeHmacSha256Signature('pagar1\n' + concepto + '\n' + (centavos == null ? '' : centavos) + '\n' + moneda, pagarClave_());
  return sig.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').slice(0, 32);
}
function pagarIgual_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (a.length !== b.length || !a.length) return false;
  var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/* El cobro que pide la página: del enlace firmado (c, m, d, f) o, en un enlace abierto, de lo que escribe quien paga
   (concepto, monto, moneda). → { ok, concepto, centavos|null, moneda, firmado, fijo } o { ok: false, error }. */
function pagarCobro_(b, conMonto) {
  b = b || {};
  var f = String(b.f || '').trim().toLowerCase(), firmado = !!f, concepto, centavos = null, moneda, fijo = false;
  if (firmado) {
    if (!/^[0-9a-f]{32}$/.test(f)) return { ok: false, error: PAGAR_INVALIDO_ };
    concepto = pagarTexto_(b.c); moneda = pagarMoneda_(b.d) || '';
    var mUrl = b.m == null || b.m === '' ? null : pagarCentavos_(b.m);
    if (b.m != null && b.m !== '' && mUrl == null) return { ok: false, error: PAGAR_INVALIDO_ };
    if (!pagarIgual_(f, pagarFirma_(concepto, mUrl, moneda))) return { ok: false, error: PAGAR_INVALIDO_ };
    if (mUrl != null) { centavos = mUrl; fijo = true; if (!moneda) return { ok: false, error: PAGAR_INVALIDO_ }; }
  } else {
    concepto = pagarTexto_(b.concepto || b.c); moneda = '';
  }
  if (!moneda) moneda = pagarMoneda_(b.moneda) || 'GTQ';
  if (!concepto) concepto = 'Pago a Spacio AM';
  var lim = PAGAR_LIM_[moneda];
  if (!fijo && conMonto) {
    centavos = pagarCentavos_(b.monto);
    if (centavos == null) return { ok: false, error: 'Escribe el monto con números (por ejemplo 1500 o 1500.50).' };
    if (centavos < lim.min * 100) return { ok: false, error: 'El monto mínimo es ' + pagarMontoBonito_(lim.min * 100, moneda) + '.' };
    if (centavos > lim.max * 100) return { ok: false, error: 'El monto máximo es ' + pagarMontoBonito_(lim.max * 100, moneda) + '. Para más, pide a Spacio AM un enlace con el monto.' };
  }
  if (fijo && (centavos < 100 || centavos > lim.maxFirmado * 100)) return { ok: false, error: PAGAR_INVALIDO_ };
  return { ok: true, concepto: concepto, centavos: centavos, moneda: moneda, firmado: firmado, fijo: fijo };
}

/* La dirección de la página para ese enlace (solo con lo que ya pasó la firma). */
function pagarQuery_(c) {
  if (!c || !c.firmado) return '';
  var q = 'c=' + encodeURIComponent(c.concepto);
  if (c.fijo) q += '&m=' + (c.centavos / 100).toFixed(2).replace(/\.00$/, '');
  if (c.fijo || c.monedaFija) q += '&d=' + c.moneda;
  return '?' + q + '&f=' + pagarFirma_(c.concepto, c.fijo ? c.centavos : null, c.fijo || c.monedaFija ? c.moneda : '');
}

/* ── Topes (en todo el Hub: Apps Script no sabe quién llama) ── */
function pagarTope_(tipo) {
  var t = PAGAR_TOPES_[tipo], cache = CacheService.getScriptCache(), k = 'pagar_tope_' + tipo + '_' + Math.floor(Date.now() / 1000 / t[1]);
  var n = Number(cache.get(k) || 0) + 1;
  cache.put(k, String(n), t[1] + 5);
  return n <= t[0];
}

/* ── Stripe ── */
function pagarStripeLlave_() {
  var k = String(PropertiesService.getScriptProperties().getProperty('STRIPE_SECRET') || '').trim();
  return /^(sk|rk)_(live|test)_[A-Za-z0-9]{10,}$/.test(k) ? k : '';
}
function pagarStripe_(metodo, ruta, datos) {
  var k = pagarStripeLlave_();
  if (!k) return { ok: false, error: 'sin llave' };
  var op = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + k } };
  if (datos) op.payload = datos;   // objeto plano: UrlFetch lo manda como formulario, como lo pide Stripe
  var r = uf_('https://api.stripe.com/v1/' + ruta, op, 'Otros'), j = {};
  try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (r.getResponseCode() !== 200) {
    console.error('Stripe ' + ruta.split('/')[0] + ': ' + r.getResponseCode() + ' ' + String((j.error && j.error.type) || ''));   // nunca el cuerpo: puede traer datos
    return { ok: false, error: 'Stripe no respondió bien.' };
  }
  return { ok: true, json: j };
}

/* ── Las cuentas de depósito (Grow, hoja 41_CUENTAS); 10 min en la caché ── */
function pagarCuentas_() {
  var cache = CacheService.getScriptCache(), c = cache.get('pagar_cuentas');
  if (c) { try { return JSON.parse(c); } catch (e) {} }
  var r = null; try { r = growApi_('cuentas', {}); } catch (e) { r = null; }
  if (!r || !r.ok || !Array.isArray(r.cuentas)) return [];
  var l = r.cuentas.map(function (x) {
    return { banco: pagarTexto_(x.banco, 60), tipo: pagarTexto_(x.tipo, 60), numero: pagarTexto_(x.numero, 40), nombre: pagarTexto_(x.nombre, 80) };
  }).filter(function (x) { return x.banco && x.numero; });
  try { cache.put('pagar_cuentas', JSON.stringify(l), 600); } catch (e) {}
  return l;
}

/* ── La API pública ── */
function pagarApi_(b) {
  b = b || {};
  if (!pagarTope_('min')) return { ok: false, error: 'Hay muchos intentos en este momento. Espera un minuto y vuelve a intentar.' };
  try {
    switch (String(b.accion || '')) {
      case 'datos': return pagarDatos_(b);
      case 'tarjeta': return pagarTarjeta_(b);
      case 'confirmar': return pagarConfirmar_(b);
      case 'comprobante': return pagarComprobante_(b);
    }
    return { ok: false, error: 'accion' };
  } catch (e) { console.error('pagarApi_ ' + String(b.accion || '') + ': ' + e); return { ok: false, error: 'Algo falló. Intenta de nuevo en un momento.' }; }
}

function pagarDatos_(b) {
  var c = pagarCobro_(b, false);
  if (!c.ok) return c;
  var lim = {}; Object.keys(PAGAR_LIM_).forEach(function (m) { lim[m] = { min: PAGAR_LIM_[m].min, max: PAGAR_LIM_[m].max }; });
  return { ok: true, concepto: c.concepto, monto: c.fijo ? c.centavos / 100 : null, moneda: c.moneda, fijo: c.fijo, firmado: c.firmado,
    moneda_fija: c.firmado && !!pagarMoneda_(b.d), cuentas: pagarCuentas_(), tarjeta: !!pagarStripeLlave_(), limites: lim };
}

function pagarTarjeta_(b) {
  if (!pagarStripeLlave_()) return { ok: false, error: 'Por ahora el pago es solo por transferencia.' };
  var c = pagarCobro_(b, true);
  if (!c.ok) return c;
  if (!pagarTope_('tarjeta')) return { ok: false, error: 'Hay muchos pagos abriéndose ahora. Espera unos minutos.' };
  c.monedaFija = c.firmado && !!pagarMoneda_(b.d);
  var volver = PAGAR_PAGINA_ + (pagarQuery_(c) || '');
  var r = pagarStripe_('post', 'checkout/sessions', {
    mode: 'payment', locale: 'es', submit_type: 'pay',
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': c.moneda.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(c.centavos),
    'line_items[0][price_data][product_data][name]': c.concepto,
    'payment_intent_data[description]': 'Spacio AM · ' + c.concepto,
    'metadata[origen]': 'pagar_spacio_am', 'metadata[concepto]': c.concepto, 'metadata[enlace]': c.fijo ? 'firmado' : 'abierto',
    success_url: PAGAR_PAGINA_ + '?pagado={CHECKOUT_SESSION_ID}',
    cancel_url: volver
  });
  if (!r.ok || !r.json || !/^https:\/\/checkout\.stripe\.com\//.test(String(r.json.url || ''))) return { ok: false, error: 'No pude abrir el pago con tarjeta. Intenta de nuevo o paga por transferencia.' };
  return { ok: true, url: r.json.url };
}

function pagarHoja_() { return hojaCrear_(PAGAR_TAB_, PAGAR_CAB_); }
function pagarPrincipal_() { var l = []; try { l = adminsOp_() || []; } catch (e) {} return l.filter(function (a) { return a && a.principal; })[0] || null; }
function pagarAvisar_(texto, o) {
  var adm = pagarPrincipal_();
  if (!adm) return;
  try {
    pendAvisar_(adm, texto, { origen: 'pagar', push: true, clasif: { tipo: o.tipo, area: 'finanzas', proyecto: 'Spacio AM › Pagos', titulo: o.titulo,
      resumen: o.resumen, aviso: o.aviso, importancia: 2, tarjeta: null, acciones: o.acciones || [] } });
  } catch (e) { console.error('pagarAvisar_: ' + e); }
}

function pagarConfirmar_(b) {
  var id = String(b.sesion || '').trim();
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)) return { ok: false, error: 'No encontré ese pago.' };
  var cache = CacheService.getScriptCache(), ya = cache.get('pagar_ok_' + id);
  if (ya) { try { return JSON.parse(ya); } catch (e) {} }
  var r = pagarStripe_('get', 'checkout/sessions/' + encodeURIComponent(id));
  if (!r.ok) return { ok: false, error: 'No pude confirmar el pago todavía. Recarga en un momento.' };
  var s = r.json || {}, meta = s.metadata || {};
  if (meta.origen !== 'pagar_spacio_am') return { ok: false, error: 'No encontré ese pago.' };
  var moneda = pagarMoneda_(s.currency), centavos = Number(s.amount_total) || 0, concepto = pagarTexto_(meta.concepto) || 'Pago a Spacio AM';
  var res = { ok: true, pagado: s.payment_status === 'paid', concepto: concepto, monto: centavos / 100, moneda: moneda };
  if (!res.pagado) return res;
  var soltar = candadoTomar_(8000, { usuario: true });
  if (!soltar) return { ok: false, error: 'Estoy anotando tu pago. Recarga en un momento.' };
  try {
    var sh = pagarHoja_(), col = PAGAR_CAB_.indexOf('sesion') + 1, n = sh.getLastRow(), visto = false;
    if (n > 1) visto = sh.getRange(2, col, n - 1, 1).getValues().some(function (f) { return String(f[0]) === id; });
    if (!visto) {
      sh.appendRow(celdaSegura_([new Date(), 'tarjeta', concepto, centavos / 100, moneda, 'pagado', id, meta.enlace === 'firmado' ? 'firmado' : 'abierto', '', '']));
      var bonito = pagarMontoBonito_(centavos, moneda);
      pagarAvisar_('Pago con tarjeta recibido (Stripe): ' + bonito + '\nConcepto: ' + concepto + '\nQuedó anotado en la hoja ' + PAGAR_TAB_ + '.', {
        tipo: 'aviso', titulo: 'Pago con tarjeta recibido', resumen: bonito + ' · ' + concepto, aviso: 'Entró un pago con tarjeta de ' + bonito + ' por ' + concepto + '.' });
    }
  } finally { soltar(); }
  try { cache.put('pagar_ok_' + id, JSON.stringify(res), 21600); } catch (e) {}
  return res;
}

function pagarCarpeta_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('PAGAR_CARPETA');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('Spacio AM · Comprobantes de pago (privado)'); p.setProperty('PAGAR_CARPETA', f.getId()); return f;   // privada: solo la cuenta del Hub
}

function pagarComprobante_(b) {
  var c = pagarCobro_(b, true);
  if (!c.ok) return c;
  var a = b.archivo || {}, tipo = String(a.tipo || '').toLowerCase(), ext = PAGAR_TIPOS_[tipo];
  if (!ext) return { ok: false, error: 'Sube una foto (JPG, PNG, HEIC) o un PDF.' };
  var b64 = String(a.b64 || '');
  if (!b64 || b64.length > PAGAR_ARCHIVO_MAX_ * 1.4) return { ok: false, error: 'El archivo es muy grande (máximo 6 MB).' };
  if (!pagarTope_('comprobante')) return { ok: false, error: 'Hay muchos comprobantes subiéndose ahora. Intenta en un rato o mándalo por WhatsApp.' };
  var bytes; try { bytes = Utilities.base64Decode(b64); } catch (e) { return { ok: false, error: 'No pude leer el archivo.' }; }
  if (!bytes.length || bytes.length > PAGAR_ARCHIVO_MAX_) return { ok: false, error: 'El archivo es muy grande (máximo 6 MB).' };
  var quien = pagarTexto_(b.quien, 80), fecha = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH.mm'), bonito = pagarMontoBonito_(c.centavos, c.moneda);
  var arch = pagarCarpeta_().createFile(Utilities.newBlob(bytes, tipo, fecha + ' · ' + c.concepto.slice(0, 60) + ' · ' + bonito + ext));
  var url = arch.getUrl();
  pagarHoja_().appendRow(celdaSegura_([new Date(), 'transferencia', c.concepto, c.centavos / 100, c.moneda, 'comprobante', '', c.fijo ? 'firmado' : 'abierto', quien, url]));
  pagarAvisar_('Comprobante de transferencia recibido: ' + bonito + (quien ? ' de ' + quien : '') + '\nConcepto: ' + c.concepto + '\nRevisa en el banco que el depósito entró.\n\nComprobante: ' + url, {
    tipo: 'atencion', titulo: 'Comprobante de transferencia', resumen: bonito + ' · ' + c.concepto + ' · revisa el banco',
    aviso: 'Te mandaron un comprobante de transferencia de ' + bonito + ' por ' + c.concepto + '. Revisa en el banco que entró.', acciones: [{ texto: 'Ver comprobante', url: url }] });
  return { ok: true, recibido: true };
}

/* ── Enlace de pago: herramienta de Alma y acción del robot pago_enlace { concepto, monto?, moneda? } ── */
function pagoEnlaceCrear_(inp) {
  inp = inp || {};
  var concepto = pagarTexto_(inp.concepto);
  if (!concepto) return { ok: false, error: 'Falta el concepto (qué se paga).' };
  var moneda = pagarMoneda_(inp.moneda);
  if (inp.moneda && !moneda) return { ok: false, error: 'La moneda es GTQ (quetzales) o USD (dólares).' };
  var c = { concepto: concepto, firmado: true, fijo: false, centavos: null, moneda: moneda || 'GTQ', monedaFija: !!moneda };
  if (inp.monto != null && inp.monto !== '') {
    var ct = pagarCentavos_(inp.monto), lim = PAGAR_LIM_[c.moneda];
    if (ct == null || ct < 100) return { ok: false, error: 'El monto va con números (por ejemplo 3000 o 3000.50).' };
    if (ct > lim.maxFirmado * 100) return { ok: false, error: 'El máximo de un enlace es ' + pagarMontoBonito_(lim.maxFirmado * 100, c.moneda) + '.' };
    c.centavos = ct; c.fijo = true; c.monedaFija = true;
  }
  var url = PAGAR_PAGINA_ + pagarQuery_(c), corto = url;
  try { corto = acortar_(url, 'pago_enlace'); } catch (e) {}
  return { ok: true, url: corto, url_largo: url, concepto: concepto, monto: c.fijo ? c.centavos / 100 : null, moneda: c.moneda,
    tarjeta: !!pagarStripeLlave_(), nota: (c.fijo ? 'Monto fijo y firmado: no se puede cambiar en la dirección.' : 'Sin monto: quien paga lo escribe.') +
      (pagarStripeLlave_() ? '' : ' Sin la llave de Stripe todavía: la página ofrece solo transferencia.') };
}
