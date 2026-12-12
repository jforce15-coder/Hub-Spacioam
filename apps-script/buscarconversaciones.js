/* ═══ Buscar en las conversaciones con huéspedes (Juan, 8-dic-2026, «Alma no me contestó») ═══════════════════════════
   Juan: «ayer un huésped me mandó los datos de su vuelo; averigua qué huésped es». No había cómo buscar POR LO QUE DIJO el
   huésped: Alma abría las conversaciones una por una con ver_conversacion (24 consultas en 6 min), se le acababan las
   vueltas y contestaba «Entendido.». buscar_en_conversaciones lee de una vez lo que los huéspedes escribieron en un rango
   de días (la cola de mensajes de Hospitable y el WhatsApp de huéspedes, en las hojas del Hub: sin internet ni IA) y
   devuelve los mensajes que coinciden, con su huésped, propiedad, código y conv_id. tema «vuelo» reconoce vuelos solos
   (vuelo, aerolínea, aterrizo, llegamos, flight, un número de vuelo como «AV 627»). Solo LEE, y respeta lo privado
   (privadoPuedeVer_). Check: .github/alma-no-calla.js. */
var BCONV_FILAS_ = 2500, BCONV_MAX_ = 12, BCONV_DIAS_DEF_ = 3, BCONV_DIAS_MAX_ = 31, BCONV_TEXTO_ = 400;
/* Un vuelo dicho por un huésped, en español o inglés, o un número de vuelo (dos letras o letra y número, y 2 a 4 dígitos). */
var BCONV_VUELO_ = /\b(vuelos?|aerol[ií]neas?|aeropuerto|aterriz\w*|llegamos|llego|llegaremos|despegue|escala|flights?|airlines?|airport|landing|arriv\w*|departure|boarding)\b/i;
var BCONV_NUM_VUELO_ = /\b(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])\s?-?\s?\d{2,4}\b/;
function bconvNorm_(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
/* ¿Coincide este texto? Todas las palabras (sin acentos) y, con tema vuelo, algo de vuelo. */
function bconvCoincide_(texto, palabras, tema) {
  var t = String(texto || ''); if (!t.trim()) return false;
  var n = bconvNorm_(t);
  if (palabras.some(function (w) { return n.indexOf(w) < 0; })) return false;
  if (tema === 'vuelo' && !(BCONV_VUELO_.test(n) || BCONV_NUM_VUELO_.test(t))) return false;
  return !!(palabras.length || tema);
}
function bconvPalabras_(texto) {
  var vacias = ['de', 'del', 'la', 'el', 'los', 'las', 'un', 'una', 'y', 'o', 'en', 'con', 'por', 'para', 'que', 'su', 'sus', 'mensaje', 'huesped', 'conversacion', 'conversaciones'];
  return bconvNorm_(texto).replace(/[^a-z0-9@.]+/g, ' ').split(' ').filter(function (w) { return w.length >= 2 && vacias.indexOf(w) < 0; }).slice(0, 5);
}
function bconvDia_(v) {
  var d = v instanceof Date ? v : new Date(v); if (isNaN(d)) return '';
  return Utilities.formatDate(d, CFG.TZ, 'yyyy-MM-dd');
}
/* inp: { texto?, tema?: 'vuelo', desde?, hasta? (YYYY-MM-DD) } → { ok, mensajes: [{ fecha, huesped, propiedad, codigo, conv_id, texto }] } */
function buscarEnConversaciones_(adm, inp) {
  inp = inp || {};
  var hoy = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd');
  var hasta = /^\d{4}-\d{2}-\d{2}$/.test(String(inp.hasta || '')) ? String(inp.hasta) : hoy;
  var desde = /^\d{4}-\d{2}-\d{2}$/.test(String(inp.desde || '')) ? String(inp.desde) : sumarDias_(hasta, -BCONV_DIAS_DEF_);
  if (desde > hasta) { var tmp = desde; desde = hasta; hasta = tmp; }
  if (desde < sumarDias_(hasta, -BCONV_DIAS_MAX_)) desde = sumarDias_(hasta, -BCONV_DIAS_MAX_);
  var tema = String(inp.tema || '') === 'vuelo' ? 'vuelo' : '', palabras = bconvPalabras_(inp.texto);
  if (!palabras.length && !tema) return { error: 'Dime qué buscar (palabras del mensaje) o tema «vuelo».' };
  var cands = [];
  /* La cola de mensajes de los huéspedes (Hospitable: Airbnb, Booking…): las últimas filas. */
  try {
    var sh = hoja_(CFG.TAB_COLA), n = sh.getLastRow();
    if (n >= 2) {
      var d0 = Math.max(2, n - BCONV_FILAS_ + 1);
      sh.getRange(d0, 1, n - d0 + 1, COLA_HEADERS.length).getValues().forEach(function (v) {
        var dia = bconvDia_(v[C.recibido]); if (!dia || dia < desde || dia > hasta) return;
        if (!bconvCoincide_(v[C.texto], palabras, tema)) return;
        cands.push({ ts: v[C.recibido], conv: String(v[C.reservation_id] || v[C.conversation_id] || ''), huesped: String(v[C.huesped] || ''), texto: String(v[C.texto] || '') });
      });
    }
  } catch (e) { console.error('buscarEnConversaciones_ cola: ' + e); }
  /* El WhatsApp de los huéspedes (lo que entra, sin los administradores). */
  try {
    var shW = ssAlma_().getSheetByName('ALMA_WHATSAPP'), nW = shW ? shW.getLastRow() : 0, adm8 = {};
    try { adminsOp_().forEach(function (a) { (a.tels || []).forEach(function (t) { if (fin8_(t)) adm8[fin8_(t)] = 1; }); }); } catch (e) {}
    if (nW >= 2) {
      var w0 = Math.max(2, nW - BCONV_FILAS_ + 1);
      shW.getRange(w0, 1, nW - w0 + 1, Math.min(WA_CAB_.length, shW.getLastColumn())).getValues().forEach(function (v) {
        if (v[3] !== 'in' || adm8[fin8_(v[1])] || /^op:/.test(String(v[6] || ''))) return;
        var dia = bconvDia_(v[0]); if (!dia || dia < desde || dia > hasta) return;
        if (!bconvCoincide_(v[4], palabras, tema)) return;
        cands.push({ ts: v[0], conv: String(v[6] || ('wa:' + normTel_(v[1]))), huesped: String(v[2] || ''), texto: String(v[4] || ''), wa: true });
      });
    }
  } catch (e) { console.error('buscarEnConversaciones_ whatsapp: ' + e); }
  var inbox = []; try { inbox = hubInbox_(); } catch (e) {}
  var porConv = {}; inbox.forEach(function (x) { if (x.conv_id) porConv[x.conv_id] = x; });
  var vistos = {}, out = [];
  cands.sort(function (a, b) { return new Date(b.ts) - new Date(a.ts); }).forEach(function (m) {
    if (out.length >= BCONV_MAX_) return;
    var k = m.conv + '|' + bconvNorm_(m.texto).slice(0, 80); if (vistos[k]) return; vistos[k] = 1;
    try { if (!privadoPuedeVer_(adm, m.conv)) return; } catch (e) {}
    var ib = porConv[m.conv] || {};
    out.push({ fecha: horaParaAlma_(m.ts), huesped: ib.huesped || m.huesped, propiedad: ib.propiedad || '', codigo: ib.codigo || '', conv_id: m.conv, por: m.wa ? 'WhatsApp' : 'plataforma',
      texto: m.texto.replace(/\s+/g, ' ').slice(0, BCONV_TEXTO_) });
  });
  return { ok: true, desde: desde, hasta: hasta, total: out.length, mensajes: out,
    nota: out.length ? 'Son mensajes de huéspedes. Para el hilo completo, ver_conversacion con su conv_id.' : 'Ningún huésped escribió eso entre ' + desde + ' y ' + hasta + '. Dilo así; puedes ampliar las fechas una vez.' };
}
