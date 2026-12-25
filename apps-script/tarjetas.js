/* ═══ PAGO DE TARJETAS (Juan, 18-dic-2026) ═══════════════════════════════════════════════════════════════════════
   «Tengo que pagar la tarjeta de Promérica y la tarjeta BAC. Necesito que Alma me entregue una notificación con cada una de
   las tarjetas, cuánto debo pagar en dólares y en quetzales. Eso se obtiene del correo: ahí están los estados de cuenta. Lo
   básico primero, lo más rápido posible.»
   Qué hace (docs/GLOSARIO.md, «Pago de tarjetas» y «Estado de cuenta (de tarjeta)»):
     · Cada hora, desde aprender() y ANTES de la compuerta del cupo de fondo (buscar en Gmail no gasta llamadas a internet),
       busca en el correo de Juan el último **estado de cuenta** de cada banco de TARJ_BANCOS_ (el Hub corre como la cuenta
       de Juan) y lo lee con el lector fijo de ese banco: sin IA. BAC trae todo en el cuerpo; Promerica, en un PDF que Drive
       pasa a texto un momento (un documento temporal que se borra en seguida): 1 PDF por vuelta y solo con el cupo de
       «pedido» libre; si no, a la vuelta siguiente.
     · Por tarjeta guarda: el pago de contado en Q y en US$, el pago mínimo, la fecha de corte y la fecha límite. Solo los
       últimos 4 dígitos de la tarjeta; nunca el número entero ni el nombre del titular.
     · Pone UN aviso «tarjetas_pago» (avisotexto.js) con las que faltan por pagar: al llegar el estado de cuenta, 3 días
       antes, 1 día antes, la mañana del día límite y una vez si venció; nunca en el Descanso de Juan (jornadaFase_, en su
       zona). Se calla con «Ya pagué» (mensajeResponder_, mensajes.js) o con el estado de cuenta siguiente.
     · Si el correo más nuevo de un banco no se puede leer, no usa los anteriores; a la segunda vez seguida, avisa a Juan
       («tarjetas_error») con el enlace al correo.
     · Nunca paga ni manda nada: solo lee y le avisa a Juan.
   Robot: { action: "tarjetas_pago", ensayo: true } (lo que leyó, sin guardar ni avisar) · { avisar: true } (pone el aviso ya).
   Prueba con textos inventados: .github/tarjetas-pago.js.
   Decisión 131 (docs/decisiones/131-tarjetas-sin-ia.md) */
var TARJ_PROP_ = 'TARJETAS_PAGO';
var TARJ_DIAS_BUSCA_ = 45;            // un estado de cuenta es mensual: lo de más de 45 días ya no es el último
var TARJ_TZ_ = 'America/Guatemala';   // solo para el día de la fecha límite (los bancos son de Guatemala)
var TARJ_CANAL_ = 'Mejoras y fondo';  // canal del cupo (cupo.js, CUPO_CANALES_)
var TARJ_REINTENTO_H_ = [1, 24];      // un correo que falló se vuelve a intentar a la hora; desde la segunda vez, al día
var TARJ_MESES_ = { ENE: 1, JAN: 1, FEB: 2, MAR: 3, ABR: 4, APR: 4, MAY: 5, JUN: 6, JUL: 7, AGO: 8, AUG: 8, SEP: 9, SET: 9, OCT: 10, NOV: 11, DIC: 12, DEC: 12 };

/* La tabla de bancos: sumar otro es una fila más y su lector (puro, con su prueba). fuente: 'cuerpo' o 'pdf'.
   credito: su estado de cuenta trae el límite de crédito (el que no lo trae, Juan lo escribe: tarjetalimite.js). */
var TARJ_BANCOS_ = [
  { id: 'bac', nombre: 'BAC', de: 'estadosdecuenta@baccredomatic.gt', asunto: /estado de cuenta/i, fuente: 'cuerpo', leer: 'tarjLeerBac_' },
  { id: 'promerica', nombre: 'Promerica', de: 'estado.decuenta@no-responder.bancopromerica.com.gt', asunto: /estado de cuenta/i, fuente: 'pdf', leer: 'tarjLeerPromerica_', credito: true }
];

/* ── Lectores puros ─────────────────────────────────────────────────────────────────────────────────────────────── */
/* «Q.3,210.45», «$120.00», «1,234.56» → 3210.45; «-5.00» → -5 (saldo a favor). null si no es un monto o si es dudoso: con
   «-» al final, entre paréntesis o con «CR» (crédito): mejor no avisar que avisar mal. */
function tarjNumero_(s) {
  s = String(s == null ? '' : s);
  var m = /-?\d{1,3}(?:,\d{3})*\.\d{2}(?!\d)|-?\d+\.\d{2}(?!\d)/.exec(s);
  if (!m) return null;
  var antes = s.slice(0, m.index), despues = s.slice(m.index + m[0].length);
  if (/\(\s*[A-Za-z$.]*\s*$/.test(antes) || /^\s*(-|\)|CR\b)/i.test(despues)) return null;
  return Number(m[0].replace(/,/g, ''));
}
/* «28-ENE-2027», «28 de enero de 2027», «28-JAN-2027», «30/01/2027» → '2027-01-28'. '' si no es una fecha. */
function tarjFecha_(s) {
  s = String(s == null ? '' : s).trim();
  var m = /(\d{1,2})[-\/ .]+(?:de\s+)?([A-Za-z]{3})[A-Za-z]*\.?[-\/ .]+(?:de(?:l)?\s+)?(\d{4})/i.exec(s), d, mes, a;
  if (m && TARJ_MESES_[m[2].toUpperCase()]) { d = +m[1]; mes = TARJ_MESES_[m[2].toUpperCase()]; a = +m[3]; }
  else { m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (!m) return ''; d = +m[1]; mes = +m[2]; a = +m[3]; }
  if (d < 1 || d > 31 || mes < 1 || mes > 12) return '';
  return a + '-' + (mes < 10 ? '0' : '') + mes + '-' + (d < 10 ? '0' : '') + d;
}
function tarjLimpio_(t) { return String(t == null ? '' : t).replace(/[*_|]+/g, ' ').replace(/\s+/g, ' ').trim(); }
/* El monto que sigue a una etiqueta: «Pago de contado dólares: $1,234.56». */
function tarjTras_(t, re) { var m = re.exec(t); return m ? tarjNumero_(t.slice(m.index + m[0].length, m.index + m[0].length + 30)) : null; }
/* La fecha que sigue a una etiqueta («Fecha límite de pago: 28 de enero de 2027»). */
function tarjFechaTras_(t, re) { var m = re.exec(t); return m ? tarjFecha_(t.slice(m.index + m[0].length, m.index + m[0].length + 32)) : ''; }
/* Solo los últimos 4 dígitos («IN************9876», «XXXX XXXX XXXX 4321»). */
function tarjUltimos_(t) {
  var m = /[*Xx]{4}[\s*Xx]{4,}(\d{4})\b/.exec(t);
  return m ? m[1] : '';
}
/* Lo que debe traer todo lector: los dos pagos de contado y la fecha límite; si falta algo, no se avisa con medias.
   Un contado negativo es saldo a favor (cuenta como 0: nada que pagar). Un mínimo negativo o mayor que su contado no
   cuadra: mejor nada que un aviso equivocado. */
function tarjCompleta_(r) {
  if (!r || r.qtz.contado == null || r.usd.contado == null || !r.limite) return null;
  var mal = ['qtz', 'usd'].some(function (k) {
    var c = r[k]; if (c.contado < 0) c.contado = 0;
    return c.minimo != null && (c.minimo < 0 || c.minimo > c.contado);
  });
  return mal ? null : r;
}

/* BAC: el cuerpo del correo («RESUMEN DE ESTADO DE CUENTA Pago mínimo quetzales: Q.… Fecha límite de pago: 28-ENE-2027»). */
function tarjLeerBac_(texto) {
  var t = tarjLimpio_(texto);
  return tarjCompleta_({
    qtz: { contado: tarjTras_(t, /pago de contado quetzales\s*:?/i), minimo: tarjTras_(t, /pago m[ií]nimo quetzales\s*:?/i) },
    usd: { contado: tarjTras_(t, /pago de contado d[oó]lares\s*:?/i), minimo: tarjTras_(t, /pago m[ií]nimo d[oó]lares\s*:?/i) },
    corte: tarjFechaTras_(t, /fecha de corte\s*:?/i),
    limite: tarjFechaTras_(t, /fecha l[ií]mite de pago\s*:?/i),
    ultimos: tarjUltimos_(String(texto || ''))
  });
}

/* Los dos montos (Q y US$) de una fila del PDF. El texto que sale de un PDF no siempre conserva el orden de la página:
   la etiqueta puede quedar antes de sus números («Pago al Contado Qtz.(Q) 1,111.11 Dls.($) 22.22») o después («1,111.11
   22.22 Pago al Contado»). Primero se miran los que siguen (hasta la etiqueta «hasta»); si no hay dos, los dos de antes. */
var TARJ_MONTO_RE_ = /-?\d{1,3}(?:,\d{3})*\.\d{2}/g;
function tarjPar_(t, re, hasta) {
  var m = re.exec(t); if (!m) return null;
  var tras = t.slice(m.index + m[0].length, m.index + m[0].length + 90), h = hasta ? hasta.exec(tras) : null;
  if (h) tras = tras.slice(0, h.index);
  var n = tras.match(TARJ_MONTO_RE_) || [];
  if (n.length >= 2) return [tarjNumero_(n[0]), tarjNumero_(n[1])];
  /* los de antes solo si van pegados a la etiqueta (el final de su misma fila): nunca montos de otra fila */
  var antes = /(-?\d{1,3}(?:,\d{3})*\.\d{2})\s+(-?\d{1,3}(?:,\d{3})*\.\d{2})[\s:]*$/.exec(t.slice(Math.max(0, m.index - 60), m.index));
  return antes ? [tarjNumero_(antes[1]), tarjNumero_(antes[2])] : null;
}
/* El límite de crédito, en Q y en US$ («Límite de crédito 99,000.00 9,000.00»), o null. La misma frase es también el título de
   su cuadro, y ahí el texto del PDF puede dejar pegados los montos de otra fila (el mínimo): se miran todas, de la última a la
   primera, solo con los dos montos justo después, y nunca vale el par del contado ni el del mínimo, ni un límite que no llega a
   lo que se debe. Con dudas, null: Juan lo escribe. */
function tarjLimiteTexto_(t, contado, minimo) {
  var signo = '(?:Qtz\\.?\\s*\\(Q\\)|Dls\\.?\\s*\\(\\$\\)|US\\$|[Q$.:*\\s])*', monto = '(\\d{1,3}(?:,\\d{3})*\\.\\d{2})', re = /l[ií]mite de cr[eé]dito/gi, m, l = [];
  while ((m = re.exec(t))) { var x = new RegExp('^' + signo + monto + signo + monto + '(?!\\d)').exec(t.slice(m.index + m[0].length, m.index + m[0].length + 90)); if (x) l.unshift([tarjNumero_(x[1]), tarjNumero_(x[2])]); }
  return tarjLimiteBueno_(l, contado, minimo);
}
/* El primero de los pares candidatos que puede ser un límite, o null. Pura. */
function tarjLimiteBueno_(l, contado, minimo) {
  var igual = function (a, b) { return !!b && a[0] === b[0] && a[1] === b[1]; };
  l = l.filter(function (p) { return p[0] >= 500 && !igual(p, contado) && !igual(p, minimo) && !(contado && (contado[0] > p[0] * 1.5 || (p[1] > 0 && contado[1] > p[1] * 1.5))); });
  return l.length ? { qtz: l[0][0], usd: l[0][1] } : null;
}
/* El cuadro de pago de Promerica por columnas: el orden en que su PDF guarda el texto (comprobado con un estado de cuenta real,
   23-dic-2026, issue #1999): primero los tres montos en Q (contado, mínimo, límite) y luego los tres en US$
   («Pago al Contado Qtz.(Q) 1,111.11 Pago Mínimo * LÍMITE DE CRÉDITO 150.00 … 99,000.00 Dls.($) 22.22 15.00 Dls.($) 9,000.00»).
   Solo con las etiquetas en orden, un solo monto antes de «Pago Mínimo», exactamente seis hasta «Tasa de interés» y «Dls.($)»
   entre el 3.º y el 4.º; si no,
   null y se lee por filas. Así el contado no se toma de la fila de otra columna (el disponible al corte). Pura. */
function tarjPromColumnas_(t) {
  var i = t.search(/pago al contado/i); if (i < 0) return null;
  var r = t.slice(i), j = r.search(/tasa de inter/i); if (j < 0) return null;
  r = r.slice(0, j);
  var mi = r.search(/pago m[ií]nimo/i), li = r.search(/l[ií]mite de cr[eé]dito/i);
  if (mi < 0 || li < mi || (r.slice(0, mi).match(TARJ_MONTO_RE_) || []).length !== 1) return null;
  var re = new RegExp(TARJ_MONTO_RE_.source, 'g'), m, n = [], fin = [];
  while ((m = re.exec(r))) { n.push(tarjNumero_(m[0])); fin.push([m.index, m.index + m[0].length]); }
  if (n.length !== 6 || n.some(function (x) { return x == null; })) return null;
  /* la columna en US$ empieza en el 4.º monto: «Dls.($)» va entre el 3.º y el 4.º */
  if (!/dls|us\$|d[oó]lares/i.test(r.slice(fin[2][1], fin[3][0]))) return null;
  return { contado: [n[0], n[3]], minimo: [n[1], n[4]], limite: [n[2], n[5]] };
}
/* Promerica: el texto del PDF adjunto («FECHA DE CORTE 02/01/2027 FECHA DE PAGO 25/01/2027 … Pago al Contado 1,111.11
   22.22 Pago Mínimo * 150.00 15.00», en quetzales y luego en dólares). Las dos fechas pueden salir juntas después de sus
   etiquetas: la más vieja es el corte y la otra la fecha de pago. */
function tarjLeerPromerica_(texto) {
  var t = tarjLimpio_(texto), col = tarjPromColumnas_(t);
  var contado = col ? col.contado : tarjPar_(t, /pago al contado/i, /pago m[ií]nimo/i) || tarjPar_(t, /saldo al corte/i, /disponible/i);
  var minimo = col ? col.minimo : tarjPar_(t, /pago m[ií]nimo/i, /tasa de inter/i);
  var i = t.search(/fecha de corte/i), fechas = [];
  if (i >= 0) (t.slice(i, i + 160).match(/\d{1,2}\/\d{1,2}\/\d{4}/g) || []).forEach(function (f) { f = tarjFecha_(f); if (f && fechas.indexOf(f) < 0) fechas.push(f); });
  fechas = fechas.slice(0, 2).sort();
  var j = t.search(/fecha de pago/i);
  if (fechas.length < 2 && j >= 0) { var f2 = tarjFecha_((t.slice(j).match(/\d{1,2}\/\d{1,2}\/\d{4}/) || [])[0]); if (f2) fechas = [fechas[0] || '', f2]; }
  return tarjCompleta_({
    credito: col ? tarjLimiteBueno_([col.limite], contado, minimo) : tarjLimiteTexto_(t, contado, minimo),   // null: no se pudo leer (el aviso sale igual)
    qtz: { contado: contado ? contado[0] : null, minimo: minimo ? minimo[0] : null },
    usd: { contado: contado ? contado[1] : null, minimo: minimo ? minimo[1] : null },
    corte: fechas.length === 2 ? fechas[0] : '', limite: fechas.length === 2 ? fechas[1] : (fechas[0] || ''),
    ultimos: tarjUltimos_(String(texto || ''))
  });
}
function tarjLector_(banco) { return { tarjLeerBac_: tarjLeerBac_, tarjLeerPromerica_: tarjLeerPromerica_ }[banco.leer]; }

/* ── Cuándo avisar (puro) ───────────────────────────────────────────────────────────────────────────────────────── */
/* Días de hoy a la fecha límite ('yyyy-mm-dd'): 0 = hoy vence, negativo = venció. */
function tarjDias_(limite, hoy) {
  var a = Date.UTC(+limite.slice(0, 4), +limite.slice(5, 7) - 1, +limite.slice(8, 10)), b = Date.UTC(+hoy.slice(0, 4), +hoy.slice(5, 7) - 1, +hoy.slice(8, 10));
  return Math.round((a - b) / 86400000);
}
/* ¿Hay algo que pagar? Contado 0 o negativo en las dos monedas (saldo a favor) = nada. */
function tarjDebe_(c) { return !!c && ((Number(c.qtz && c.qtz.contado) || 0) > 0 || (Number(c.usd && c.usd.contado) || 0) > 0); }
/* «Pagado» va por moneda (Juan, 18-dic-2026: Q y US$ se pagan aparte): c.pagadas = { qtz: cuándo, usd: cuándo }. c.pagada
   (cuándo) queda puesta solo con todo pagado; en un estado guardado antes de esto es la única marca y vale para las dos.
   Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md). */
var TARJ_MONEDAS_ = [{ id: 'qtz', signo: 'Q', nombre: 'quetzales' }, { id: 'usd', signo: 'US$', nombre: 'dólares' }];
function tarjPagada_(c, m) { return Number((c.pagadas && c.pagadas[m]) || c.pagada) || 0; }
/* Las monedas que se deben y siguen sin marcar. */
function tarjFaltan_(c) { return !c ? [] : ['qtz', 'usd'].filter(function (m) { return (Number(c[m] && c[m].contado) || 0) > 0 && !tarjPagada_(c, m); }); }
/* Marca (ts) o desmarca (0) una moneda. Marcar dos veces deja la hora de la primera. */
function tarjPagar_(c, m, ts) {
  c.pagadas = { qtz: tarjPagada_(c, 'qtz'), usd: tarjPagada_(c, 'usd') };
  c.pagadas[m] = ts ? c.pagadas[m] || ts : 0; c.pagada = 0;
  if (tarjDebe_(c) && !tarjFaltan_(c).length) c.pagada = Math.max(c.pagadas.qtz, c.pagadas.usd);
}
/* Desmarcó una tarjeta que estaba pagada: el recordatorio de la ventana de hoy vuelve a salir (su aviso ya se había cerrado).
   Con más de 3 días por delante, sale el de 3 días antes, como siempre. */
function tarjDespagar_(c, m, hoy) {
  var toda = !tarjFaltan_(c).length; tarjPagar_(c, m, 0); if (!toda || !tarjFaltan_(c).length) return;
  var av = c.avisos = c.avisos || {}, dias = tarjDias_(c.limite, hoy); av.otra = (av.otra || 0) + 1;
  if (dias < 0) { delete av.vencio; if (av.llego_dias < 0) av.llego_dias = 0; } else if (dias === 0) delete av.d0; else if (dias === 1) delete av.d1; else if (dias <= 3) delete av.d3;
}
/* El recordatorio que le toca a una tarjeta hoy, o ''. llego: el estado de cuenta es nuevo; d3, d1 y d0: 3 días antes, 1
   día antes y el mismo día; vencio: una vez, el día después o más tarde. Pagada (Ya pagué) o sin nada que pagar → nada.
   Cada uno sale una sola vez por estado de cuenta. */
function tarjToca_(c, hoy) {
  if (!tarjFaltan_(c).length) return '';
  var av = c.avisos || {}, dias = tarjDias_(c.limite, hoy);
  if (dias < 0) return av.vencio || (av.llego && av.llego_dias < 0) ? '' : (av.llego ? 'vencio' : 'llego');
  if (!av.llego) return 'llego';
  if (dias === 0) return av.d0 ? '' : 'd0';
  if (dias <= 1) return av.d1 ? '' : 'd1';
  if (dias <= 3) return av.d3 ? '' : 'd3';
  return '';
}
/* Lo que queda marcado después de avisar: el aviso «llego» ya cubre los recordatorios cuya ventana ya empezó. */
function tarjMarcar_(c, toca, hoy, ts) {
  var dias = tarjDias_(c.limite, hoy), av = c.avisos = c.avisos || {};
  av[toca] = ts;
  if (toca === 'llego') { av.llego_dias = dias; if (dias <= 3) av.d3 = ts; if (dias <= 1) av.d1 = ts; if (dias === 0) av.d0 = ts; }
  if (toca === 'd1' && dias <= 3) av.d3 = av.d3 || ts;
  if (toca === 'd0') { av.d1 = av.d1 || ts; av.d3 = av.d3 || ts; }
}
/* ¿Puede salir un aviso ahora? Nunca en el Descanso de Juan (La jornada de Alma, en su zona). */
function tarjPuedeAvisar_(adm, ms) {
  if (typeof jornadaFase_ !== 'function') return true;
  try { return jornadaFase_(adm, ms).fase !== 'descanso'; } catch (e) { return true; }
}

/* ── Leer el correo ─────────────────────────────────────────────────────────────────────────────────────────────── */
/* El PDF a texto sin IA: Drive lo convierte a un documento temporal, se exporta en texto y se borra de verdad (no a la
   papelera: el estado de cuenta no se queda 30 días en el Drive). Los que una vuelta cortada dejó los borra
   tarjBorrarTemporal_ al empezar cada vuelta (tarjetasRutina_). */
function tarjPdfTexto_(blob) {
  var tok = ScriptApp.getOAuthToken(), lim = '-------tarj' + Date.now(), meta = JSON.stringify({ name: 'estado-temporal-' + Date.now(), mimeType: 'application/vnd.google-apps.document' });
  var cuerpo = Utilities.newBlob('--' + lim + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + lim + '\r\nContent-Type: application/pdf\r\n\r\n').getBytes()
    .concat(blob.getBytes()).concat(Utilities.newBlob('\r\n--' + lim + '--').getBytes());
  var r = uf_('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&ocrLanguage=es&fields=id', { method: 'post', contentType: 'multipart/related; boundary=' + lim, payload: cuerpo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok } }, TARJ_CANAL_);
  if (r.getResponseCode() >= 300) throw new Error('Drive no convirtió el PDF (' + r.getResponseCode() + ')');
  var id = JSON.parse(r.getContentText()).id, texto = '';
  try {
    var e = uf_('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '/export?mimeType=text%2Fplain', { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok } }, TARJ_CANAL_);
    if (e.getResponseCode() >= 300) throw new Error('Drive no devolvió el texto (' + e.getResponseCode() + ')');
    texto = e.getContentText();
  } finally { tarjBorrarTemporal_(id); }
  return texto;
}
/* Borra de verdad (DELETE de Drive, esencial: ni la reserva del cupo lo frena) un documento temporal y los que quedaron
   pendientes; con id '' también busca los «estado-temporal-*» de más de 1 h que una vuelta cortada dejó. Lo que no se pudo
   borrar queda en TARJ_PENDIENTES_BORRAR y se reintenta en la vuelta siguiente. */
var TARJ_BORRAR_PROP_ = 'TARJ_PENDIENTES_BORRAR';
function tarjBorrarTemporal_(id) {
  var P = PropertiesService.getScriptProperties(), l = [];
  try { l = JSON.parse(P.getProperty(TARJ_BORRAR_PROP_) || '[]') || []; } catch (e) {}
  if (id && l.indexOf(id) < 0) l.push(id);
  if (!id) try {
    var lim0 = new Date(Date.now() - 3600000).toISOString().slice(0, 19), it = DriveApp.searchFiles("title contains 'estado-temporal-' and modifiedDate < '" + lim0 + "' and trashed = false");
    while (it.hasNext() && l.length < 20) { var x0 = it.next().getId(); if (l.indexOf(x0) < 0) l.push(x0); }
  } catch (e) { console.error('tarjBorrarTemporal_ buscar: ' + e); }
  if (!l.length) return;
  var tok = ScriptApp.getOAuthToken();
  var quedan = l.filter(function (x) {
    try {
      var c = uf_('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(x), { method: 'delete', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok } }, TARJ_CANAL_, true).getResponseCode();
      return !(c < 300 || c === 404);   // 404: ya no existe = bien
    } catch (e) { return true; }
  }).slice(-20);
  if (quedan.length) P.setProperty(TARJ_BORRAR_PROP_, JSON.stringify(quedan)); else P.deleteProperty(TARJ_BORRAR_PROP_);
}
/* ¿El fallo es solo que el cupo de Google no deja (reserva o agotado)? Entonces es «espera», no un fallo del correo. */
function tarjEsCupo_(e) {
  var m = String((e && e.message) || e || '');
  return (typeof iaErrorCupo_ === 'function' && iaErrorCupo_(e)) || (typeof cupoSinGoogle_ === 'function' && cupoSinGoogle_(e))
    || (typeof CUPO_RESERVA_ERROR_ !== 'undefined' && m === CUPO_RESERVA_ERROR_) || /^Cupo de Google/i.test(m);
}
/* ¿Se vuelve a intentar un correo que falló? A la hora la primera vez; después, al día. */
function tarjReintenta_(v, ahora) {
  if (!v || !v.fallo) return true;
  return ahora - (v.ts || 0) >= TARJ_REINTENTO_H_[(v.veces || 1) > 1 ? 1 : 0] * 3600000;
}
/* El último estado de cuenta de cada tarjeta de cada banco. s: el estado guardado (sus tarjetas y vistos: { idDelCorreo:
   { ts, clave } leído · { ts, fallo, veces } no se pudo }; sin montos: los montos viven en s.tarjetas). Si el correo más nuevo
   de un banco no se puede leer, los anteriores de ese banco no se usan. Como mucho 1 PDF por vuelta y solo con el cupo de
   «pedido» libre (cupo.js); si no, o si el cupo lo frenó a medias, «espera» (no es un error). o.sinPdf: no convierte (ensayo).
   → { tarjetas: [ { clave, banco, nombre, ultimos, …, correo, hilo } ], errores: [], fallos: { banco: { error, hilo, correo } }, vistos } */
function tarjLeerCorreo_(s, o) {
  s = s || {}; o = o || {};
  var vistos = s.vistos || {}, guardadas = s.tarjetas || {}, ahora = o.ahora || Date.now(), pdfs = 0;
  var out = { tarjetas: [], errores: [], fallos: {}, espera: [], vistos: {} }, ya = {};
  Object.keys(vistos).forEach(function (k) { if (ahora - (vistos[k].ts || 0) < 60 * 86400000) out.vistos[k] = vistos[k]; });
  TARJ_BANCOS_.forEach(function (b) {
    var hilos = [];
    try { hilos = GmailApp.search('from:' + b.de + ' newer_than:' + TARJ_DIAS_BUSCA_ + 'd', 0, 6) || []; } catch (e) { out.errores.push(b.nombre + ': no pude buscar en el correo'); return; }
    var msjs = [];
    hilos.forEach(function (h) { h.getMessages().forEach(function (m) { if (b.asunto.test(m.getSubject() || '')) msjs.push(m); }); });
    msjs.sort(function (x, y) { return y.getDate().getTime() - x.getDate().getTime(); });   // el más nuevo primero
    var parar = false;
    msjs.slice(0, 4).forEach(function (m) {
      if (parar) return;
      var id = m.getId(), v = out.vistos[id], hilo = m.getThread().getId(), r = null, fallo = '';
      if (v && v.clave) {   // ya leído: sus datos están en la tarjeta guardada si es su correo
        var g = guardadas[v.clave];
        if (!ya[v.clave] && g && g.correo === id) { ya[v.clave] = 1; out.tarjetas.push(tarjConLimite_(b, m, g, v, o, function () { return pdfs++ < 1; })); }
        return;
      }
      if (v && v.fallo && !tarjReintenta_(v, ahora)) fallo = v.fallo;
      else if (b.fuente === 'pdf' && (o.sinPdf || pdfs >= 1 || (typeof cupoPermite_ === 'function' && !cupoPermite_('pedido')))) { out.espera.push(b.nombre); parar = true; return; }
      else {
        try {
          var texto = '';
          if (b.fuente === 'pdf') {
            var pdf = (m.getAttachments() || []).filter(function (a) { return /pdf/i.test(a.getContentType() || '') || /\.pdf$/i.test(a.getName() || ''); })[0];
            if (!pdf) throw new Error('el correo no trae el PDF');
            pdfs++; texto = tarjPdfTexto_(pdf);
          } else texto = m.getPlainBody() || '';
          r = tarjLector_(b)(texto);
          if (!r) fallo = 'no encontré los montos en el estado de cuenta';
        } catch (e) {
          if (tarjEsCupo_(e)) { out.espera.push(b.nombre); parar = true; return; }   // el cupo, no el correo: ni fallo ni aviso
          fallo = String(e && e.message || e).slice(0, 120);
        }
        if (fallo) out.vistos[id] = { ts: ahora, fallo: fallo, veces: ((v && v.veces) || 0) + 1 };
      }
      if (fallo) {   // el más nuevo no se pudo: no se usan los anteriores de este banco
        out.errores.push(b.nombre + ': ' + fallo);
        out.fallos[b.id] = { error: fallo, hilo: hilo, correo: id, veces: (out.vistos[id] && out.vistos[id].veces) || 1 };
        parar = true; return;
      }
      var clave = b.id + ':' + (r.ultimos || '');
      out.vistos[id] = { ts: ahora, clave: clave };
      if (ya[clave]) return;   // de esa tarjeta ya está el más nuevo
      ya[clave] = 1;
      out.tarjetas.push(Object.assign({ clave: clave, banco: b.id, nombre: b.nombre, correo: id, hilo: hilo, recibido: m.getDate().getTime() }, r));
    });
  });
  return out;
}

/* Una tarjeta leída antes de que el lector sacara el límite de crédito: se vuelve a leer su PDF solo para eso, con el mismo
   cupo, hasta 3 veces (v.lim). Lo demás queda como estaba: ni sus montos ni su «Pagado» cambian, y si no se pudo no es un fallo. */
function tarjConLimite_(b, m, g, v, o, puedePdf) {
  if (!b.credito || g.credito !== undefined || o.sinPdf || (v.lim || 0) >= 3 || (typeof cupoPermite_ === 'function' && !cupoPermite_('pedido')) || !puedePdf()) return g;
  try {
    var pdf = (m.getAttachments() || []).filter(function (a) { return /pdf/i.test(a.getContentType() || '') || /\.pdf$/i.test(a.getName() || ''); })[0], r = pdf ? tarjLector_(b)(tarjPdfTexto_(pdf)) : null;
    return Object.assign({}, g, { credito: (r && r.credito) || null });
  } catch (e) { if (!tarjEsCupo_(e)) { v.lim = (v.lim || 0) + 1; if (v.lim >= 3) return Object.assign({}, g, { credito: null }); } return g; }
}

/* ── Estado guardado y aviso ───────────────────────────────────────────────────────────────────────────────────── */
function tarjEstado_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(TARJ_PROP_) || '{}') || {}; } catch (e) { return {}; } }
function tarjGuardar_(s) {
  /* los 20 avisos guardados más nuevos (por la hora en que se guardaron, no por su nombre) */
  var av = s.avisos || {}, ks = Object.keys(av);
  if (ks.length > 20) ks.sort(function (x, y) { return ((av[x] && av[x].ts) || 0) - ((av[y] && av[y].ts) || 0); }).slice(0, ks.length - 20).forEach(function (k) { delete av[k]; });
  try { tarjRecordar_(s); }   // el récord primero: si no se guarda, queda dicho en los errores y tarjMezclar_ no suelta lo que falta
  catch (e) {
    console.error('tarjRecordar_: ' + e); s.errores = s.errores || {}; s.errores.lista = (s.errores.lista || []).filter(function (x) { return x !== TARJ_SIN_RECORD_; }).concat(TARJ_SIN_RECORD_);
  }
  PropertiesService.getScriptProperties().setProperty(TARJ_PROP_, JSON.stringify(s));
}
/* Junta lo leído con lo guardado: solo un estado de cuenta MÁS NUEVO (corte posterior; sin corte, fecha límite posterior)
   reemplaza al anterior y empieza sin avisos ni «Ya pagué»; el mismo se queda como estaba; uno más viejo no entra. */
var TARJ_SIN_RECORD_ = 'récord: no se pudo guardar';
/* ¿El estado de cuenta de c ya está en el récord? Si no, lo guarda ahora. false: no se pudo, y entonces no se reemplaza. */
function tarjEnRecord_(k, c) {
  if (!tarjPeriodo_(c)) return true;
  try { var uno = {}; uno[k] = c; tarjRecordar_({ tarjetas: uno }); return true; } catch (e) { console.error('tarjEnRecord_: ' + e); return false; }
}
/* Si este mes el PDF no dejó leer el límite, sigue el último leído, con su fecha (ts): así no le gana a uno que Juan escribió
   después (tarjLimiteDe_, tarjetalimite.js). Pura. */
function tarjCreditoSigue_(t, prev) { return t.credito === null && prev.credito ? { credito: Object.assign({}, prev.credito, { ts: prev.credito.ts || prev.recibido || 0 }) } : {}; }
function tarjMezclar_(s, leidas, vistos, hoy) {
  s.tarjetas = s.tarjetas || {}; if (vistos) s.vistos = vistos;
  /* la que ya no tiene estado de cuenta reciente (vence hace más de 40 días) sale */
  if (hoy) Object.keys(s.tarjetas).forEach(function (k) { if (tarjDias_(s.tarjetas[k].limite, hoy) < -40 && tarjEnRecord_(k, s.tarjetas[k])) delete s.tarjetas[k]; });
  leidas.forEach(function (t) {
    var prev = s.tarjetas[t.clave], orden = function (x) { return (x.corte || '') + '|' + (x.limite || ''); };
    if (!prev) { s.tarjetas[t.clave] = Object.assign({}, t, { avisos: {}, pagada: 0 }); return; }
    if (orden(t) === orden(prev)) { s.tarjetas[t.clave] = Object.assign({}, t, { avisos: prev.avisos || {}, pagada: prev.pagada || 0 }, prev.pagadas ? { pagadas: prev.pagadas } : {}, tarjCreditoSigue_(t, prev)); return; }
    if (orden(t) > orden(prev) && !tarjEnRecord_(t.clave, prev)) { if (s.vistos) delete s.vistos[t.correo]; s.sinRecord = 1; return; }   // se vuelve a leer en la próxima vuelta
    if (orden(t) > orden(prev)) s.tarjetas[t.clave] = Object.assign({}, t, { avisos: {}, pagada: 0 }, tarjCreditoSigue_(t, prev));
  });
  return s;
}
/* «28-ene» */
function tarjDia_(f) { var m = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']; return +f.slice(8, 10) + '-' + m[+f.slice(5, 7) - 1]; }
/* «1,234.56»; '' si es 0 o menos (no hay que pagar en esa moneda). */
function tarjMonto_(n) { n = Number(n) || 0; if (n <= 0) return ''; var s = n.toFixed(2).split('.'); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + s[1]; }
/* Lo que el aviso necesita de cada tarjeta (avisotexto.js, tarjetas_pago): el más urgente primero. */
function tarjParaAviso_(lista, hoy) {
  return lista.filter(function (c) { return tarjFaltan_(c).length; }).map(function (c) {
    var va = function (m, k) { return tarjPagada_(c, m) ? '' : tarjMonto_(c[m][k]); };   // la moneda ya pagada no se vuelve a cobrar
    return { nombre: tarjNombre_(c), q: va('qtz', 'contado'), usd: va('usd', 'contado'),
      minq: va('qtz', 'minimo'), minusd: va('usd', 'minimo'), dia: tarjDia_(c.limite), dias: tarjDias_(c.limite, hoy) };
  }).sort(function (a, b) { return a.dias - b.dias; });
}
function tarjNombre_(c) { return c.nombre + (c.ultimos ? ' ' + c.ultimos : ''); }
function tarjEsPrincipal_(adm) { return !!adm && !!(adm.principal || (typeof esAdminPrincipal_ === 'function' && esAdminPrincipal_(adm))); }
/* Pone el aviso con TODAS las que faltan por pagar (aunque solo a una le toque hoy): Juan ve el total en un lugar. Las
   respuestas rápidas (Decisión 117): «Ver el estado de cuenta» (abre el correo, la recomendada) · «Ya pagué <banco> <4>»
   por tarjeta (con 3 o más, «Ya pagué todas») · «Más tarde». Solo al administrador principal. → texto del aviso o ''. */
function tarjAvisar_(adm, s, hoy, motivo) {
  var faltan = Object.keys(s.tarjetas || {}).map(function (k) { return s.tarjetas[k]; }).filter(function (c) { return tarjFaltan_(c).length; });
  if (!faltan.length || !tarjEsPrincipal_(adm)) return '';
  /* el id lleva las tarjetas que avisa (cortito, sin sus dígitos): una que llega más tarde el mismo día tiene su aviso */
  var d = { tarjetas: tarjParaAviso_(faltan, hoy) }, id = 'tj:' + hoy.replace(/-/g, '') + ':' + (motivo || 'x') + ':' + tarjCorto_(faltan.map(function (c) { return c.clave + (((c.avisos || {}).otra) ? '#' + c.avisos.otra : ''); }).sort().join('|'));   // «otra»: la desmarcó y su aviso de ese día ya se había cerrado
  var pagos = d.tarjetas.length > 2 ? [{ texto: 'Ya pagué todas' }] : d.tarjetas.map(function (x) { return { texto: 'Ya pagué ' + x.nombre }; });
  var ops = [{ texto: 'Ver el estado de cuenta', ir: true, recomendada: true }].concat(pagos, [{ texto: 'Más tarde', despues: true }]);
  var urg = faltan.slice().sort(function (a, b) { return tarjDias_(a.limite, hoy) - tarjDias_(b.limite, hoy); })[0];
  var r = avisoPonerPuesto_(adm, 'tarjetas_pago', d, id, { nivel: 2, contexto: {
    pasaba: avisoTexto_('tarjetas_pago', d).texto,
    necesito: 'Que pagues a tiempo; cuando lo hagas, dime «Ya pagué» para dejar de recordártelo. Yo no pago nada.',
    opciones: ops } });
  if (!r.puesto) return '';   // no quedó: no se marca como avisado y vuelve a intentarlo
  s.avisos = s.avisos || {}; s.avisos[id] = { ts: Date.now(), claves: faltan.map(function (c) { return c.clave; }), hilo: urg.hilo || '' };
  return r.texto;
}
/* Un nombre corto y fijo para un texto (6 letras en base 36). */
function tarjCorto_(t) { var h = 5381; t = String(t || ''); for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return ('00000' + h.toString(36)).slice(-6); }
/* Un banco cuyo estado de cuenta más nuevo falló 2 veces seguidas: una vez por correo, con el enlace a ese correo. */
function tarjAvisarFallo_(adm, s, banco, f, hoy) {
  if (!tarjEsPrincipal_(adm) || !f || f.veces < 2) return '';
  s.fallos_avisados = s.fallos_avisados || {};
  if (s.fallos_avisados[f.correo]) return '';
  var b = TARJ_BANCOS_.filter(function (x) { return x.id === banco; })[0] || { nombre: banco }, id = 'tje:' + hoy.replace(/-/g, '') + ':' + banco;
  var r = avisoPonerPuesto_(adm, 'tarjetas_error', { banco: b.nombre, error: f.error }, id, { nivel: 2, contexto: {
    pasaba: avisoTexto_('tarjetas_error', { banco: b.nombre, error: f.error }).texto,
    opciones: [{ texto: 'Ver el estado de cuenta', ir: true, recomendada: true }, { texto: 'Más tarde', despues: true }] } });
  if (!r.puesto) return '';
  var texto = r.texto;
  s.fallos_avisados[f.correo] = Date.now();
  s.avisos = s.avisos || {}; s.avisos[id] = { ts: Date.now(), claves: [], hilo: f.hilo || '' };
  return texto;
}
/* A dónde lleva «Ver el estado de cuenta» de un aviso: el correo del banco (js/sa-destino.js, irDonde 'correo'). */
function tarjDonde_(avisoId) {
  var a = (tarjEstado_().avisos || {})[String(avisoId || '')], h = a && a.hilo;
  return h && /^[A-Za-z0-9]{6,40}$/.test(h) ? { t: 'correo', id: h } : null;
}

/* Lo que corre cada hora (aprender, Código.js, antes de la compuerta del cupo): lee el correo, guarda y avisa si a alguna
   tarjeta le toca hoy. o.forzar: avisa ya (robot avisar). La lectura va sin candado (puede tardar); mezclar, avisar y
   guardar, con el candado y sobre el estado recién leído (un «Ya pagué» de en medio no se pierde).
   → { tarjetas, avisado, errores, espera } */
function tarjetasRutina_(o) {
  o = o || {};
  var ms = o.ahora || Date.now(), ahora = new Date(ms), hoy = Utilities.formatDate(ahora, TARJ_TZ_, 'yyyy-MM-dd');
  try { tarjBorrarTemporal_(''); } catch (e) { console.error('tarjBorrarTemporal_: ' + e); }   // lo que una vuelta cortada dejó
  var l = tarjLeerCorreo_(tarjEstado_(), { ahora: ms });
  var soltar = candadoTomar_(10000); if (!soltar) return { tarjetas: 0, avisado: false, errores: ['candado ocupado: a la vuelta siguiente'], espera: l.espera };
  var avisado = '';
  try {
    var s = tarjMezclar_(tarjEstado_(), l.tarjetas, l.vistos, hoy);
    s.errores = { ts: ms, lista: l.errores.slice(0, 6).concat(s.sinRecord ? [TARJ_SIN_RECORD_] : []), espera: l.espera }; delete s.sinRecord;
    var adm = typeof agPrincipal_ === 'function' ? agPrincipal_() : null, puede = o.forzar || tarjPuedeAvisar_(adm, ms);
    var toca = {}; Object.keys(s.tarjetas).forEach(function (k) { var t = tarjToca_(s.tarjetas[k], hoy); if (t) toca[k] = t; });
    if ((Object.keys(toca).length && puede) || o.forzar) {
      var motivo = o.forzar ? 'robot' : Object.keys(toca).map(function (k) { return toca[k]; }).sort()[0];
      try { avisado = tarjAvisar_(adm, s, hoy, motivo); } catch (e) { s.errores.lista.push('aviso: ' + String(e && e.message || e).slice(0, 120)); }
      if (avisado) Object.keys(toca).forEach(function (k) { tarjMarcar_(s.tarjetas[k], toca[k], hoy, Date.now()); });
    }
    if (puede) Object.keys(l.fallos).forEach(function (bk) { try { tarjAvisarFallo_(adm, s, bk, l.fallos[bk], hoy); } catch (e) { console.error('tarjAvisarFallo_: ' + e); } });
    tarjGuardar_(s);
    return { tarjetas: Object.keys(s.tarjetas).length, avisado: !!avisado, errores: s.errores.lista, espera: l.espera };
  } finally { soltar(); }
}

/* ── «Ya pagué …» (respondiendo un aviso, en el chat o por voz) ──
   Lo que se nombra se busca entre TODAS las tarjetas, pagadas o no: repetir una ya pagada nunca marca otra. Se marca solo lo
   que se entiende sin duda; con lo demás, pregunta. avisoId: el aviso que respondió. o.chat: lo dijo en el chat o por voz
   (mis_tarjetas): no pone otro aviso, solo cierra los que ya no piden nada. Respondiendo un aviso, si quedan otras por
   pagar pone uno solo con esas; si ese no quedó, sigue: true y el que respondió queda abierto (mensajeResponder_). */
var TARJ_PARTE_PREG_ = '¿Lo dejo como pagado o te sigo recordando el resto?';
var TARJ_SOBRAN_RE_ = /\b(ya|si|he|pague|pagado|pagada|pagadas|pagados|pago|pagar|un|una|la|las|el|lo|los|mi|mis|a|en|de|del|y|por|con|que|es|esta|esa|ese|eso|este|esto|tarjeta|tarjetas|credito|cuenta|estado|banco|completo|completa|contado|total|todo|toda|todas|todos|dos|ambas|hoy|ayer|ahora|recien|listo|gracias|favor|alma|marcala|marcalo|quetzal|quetzales|dolar|dolares|usd|us|q)\b/g;
/* Lo que dice el texto: { todas, no, parte, monedas, montos, cards (claves nombradas), bancos (nombrados sin sus 4 dígitos),
   raro (nombra algo que no es una tarjeta que conozco) }. Pura. */
function tarjEntiende_(texto, tarjetas) {
  var t = ' ' + String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + ' ', ks = Object.keys(tarjetas || {});
  var enQ = /\bquetzal|\bq(?=[\s\d.])/.test(t), enD = /\bdolar|\busd\b|\$/.test(t), out = { monedas: enQ === enD ? ['qtz', 'usd'] : enQ ? ['qtz'] : ['usd'], montos: [], cards: [], bancos: [], raro: false, moneda: enQ || enD, dosMonedas: enQ && enD };
  out.no = /\b(menos|excepto|salvo|no|falta|faltan|todavia)\b/.test(t); out.todas = /\b(todas|todo|ambas|las dos)\b/.test(t);
  out.parte = /\b(minimo|parte|parcial|mitad|cuotas?|abon\w*)\b/.test(t);
  t = t.replace(/(\bq\.?\s*|\bus\s*\$\s*|\$\s*|\busd\s*)?(\d[\d,]*(?:\.\d+)?)(\s*(?:quetzal\w*|dolar\w*|usd\b|q\b))?/g, function (x, antes, n, des) {
    var suya = /^\d{4}$/.test(n) && !antes ? ks.filter(function (k) { return tarjetas[k].ultimos === n; }) : [];
    if (suya.length) out.cards = out.cards.concat(suya);
    else if (antes || des || /[.,]\d/.test(n) || (/^\d{3,}$/.test(n) && n.length !== 4)) out.montos.push(Number(n.replace(/,/g, '')));
    else if (n.length >= 4) out.raro = true;   // 4 dígitos de una tarjeta que no conozco
    return ' ' + (des || '') + ' ';
  });
  TARJ_BANCOS_.forEach(function (b) {
    var re = new RegExp('\\b' + b.nombre.toLowerCase() + '\\b', 'g'); if (!re.test(t)) return; t = t.replace(re, ' ');
    if (!out.cards.some(function (k) { return tarjetas[k].nombre === b.nombre; })) out.bancos.push(b.nombre);
  });
  if (/[a-z]/.test(t.replace(TARJ_SOBRAN_RE_, ' ').replace(/\b(minimo|parte|parcial|mitad|cuotas?|abon\w*)\b/g, ' '))) out.raro = true;
  return out;
}
function tarjYaPague_(texto, avisoId, adm, o) {
  var soltar = candadoTomar_(10000); if (!soltar) return { ok: false, error: 'Estoy guardando otra cosa; dímelo otra vez en un momento.' };
  try {
    var s = tarjEstado_(), T = s.tarjetas = s.tarjetas || {}, av = (s.avisos || {})[String(avisoId || '')], d = tarjEntiende_(texto, T);
    var falta = function (k) { return !!T[k] && tarjFaltan_(T[k]).length > 0; }, suyas = ((av && (av.claves || (Array.isArray(av) ? av : null))) || Object.keys(T)).filter(falta);
    var cual = function (ks) { return { ok: false, error: '¿Cuál pagaste? ' + (ks.length ? ks.map(function (k) { return tarjNombre_(T[k]); }).join(', ') + (ks.length > 1 ? ' o todas.' : '.') : '') }; }, abiertas = Object.keys(T).filter(falta);
    /* sigue: el aviso que respondió todavía pide algo */
    var yaEsta = function () { return { ok: true, respuesta: 'Esa ya estaba marcada como pagada.', sigue: !!av && suyas.length > 0 }; };
    if (d.no) return cual(abiertas);
    var marcar = d.cards.slice();
    for (var i = 0; i < d.bancos.length; i++) {
      var b = d.bancos[i], suyos = Object.keys(T).filter(function (k) { return T[k].nombre === b && tarjDebe_(T[k]); }), por = suyos.filter(falta);
      if (!suyos.length) return { ok: false, error: 'No tengo un estado de cuenta de ' + b + ' por pagar.' };
      if (suyos.length > 1 && por.length && !d.todas) return { ok: false, error: '¿Cuál de las ' + b + ' pagaste? ' + por.map(function (k) { return T[k].ultimos || '?'; }).join(' o ') + '.' };
      marcar = marcar.concat(suyos);
    }
    if (d.raro) return abiertas.length ? cual(abiertas) : { ok: false, error: 'No conozco esa tarjeta: solo leo los estados de cuenta de ' + TARJ_BANCOS_.map(function (x) { return x.nombre; }).join(' y ') + '.' };
    /* «BAC en quetzales y Promerica en dólares»: la moneda es de cada una y no se adivina cuál va con cuál. */
    if (marcar.length > 1 && d.moneda && (d.dosMonedas || !d.todas)) return { ok: false, error: 'Dímelas de una en una, para no equivocarme de moneda. ¿Qué pagaste primero?' };
    if (!marcar.length) {
      if (!suyas.length) return yaEsta();
      if (!d.todas && suyas.length > 1) return cual(suyas);
      marcar = suyas;
    }
    marcar = marcar.filter(falta); if (!marcar.length) return yaEsta();
    /* Un monto dicho vale si es el de contado de una moneda; el mínimo, una parte u otro monto no son «pagado». */
    var monedas = d.monedas, de = function (n) { return monedas.filter(function (m) { return marcar.length === 1 && Math.round((Number(T[marcar[0]][m].contado) || 0) * 100) === Math.round(n * 100); }); };
    if (d.parte || d.montos.some(function (n) { return !de(n).length; })) return { ok: false, parte: true, error: TARJ_PARTE_PREG_ };
    if (d.montos.length) monedas = monedas.filter(function (m) { return d.montos.some(function (n) { return de(n).indexOf(m) >= 0; }); });
    var nombres = [], ts = Date.now();
    marcar.forEach(function (k) { var c = T[k], l = tarjFaltan_(c).filter(function (m) { return monedas.indexOf(m) >= 0; }); if (!l.length) return; l.forEach(function (m) { tarjPagar_(c, m, ts); }); nombres.push(tarjNombre_(c)); });
    var enSolo = monedas.length === 1 ? TARJ_MONEDAS_[monedas[0] === 'qtz' ? 0 : 1].nombre : '';
    if (!nombres.length) return { ok: true, respuesta: 'Los ' + enSolo + ' ya estaban marcados o no debes nada en esa moneda.', sigue: !!av };
    var resp = 'Listo, ya no te recuerdo ' + (enSolo ? 'los ' + enSolo + ' de ' : '') + nombres.join(' ni ') + ' hasta el próximo estado de cuenta.', sigue = false;
    if (o && o.chat) tarjCerrarAvisos_(adm, s);
    else if (suyas.some(falta)) {   // quedan otras: su aviso, solo con esas
      var hoy = Utilities.formatDate(new Date(), TARJ_TZ_, 'yyyy-MM-dd'), quien = adm || (typeof agPrincipal_ === 'function' ? agPrincipal_() : null), puesto = '';
      try { puesto = tarjAvisar_(quien, s, hoy, 'resto'); } catch (e) { console.error('tarjYaPague_ resto: ' + e); }
      if (puesto) resp += ' Te dejé otro aviso con la que falta.'; else sigue = true;
    }
    tarjGuardar_(s);
    return { ok: true, respuesta: resp, sigue: sigue };
  } finally { soltar(); }
}

/* Robot { action: "tarjetas_pago", ensayo?, avisar? }. ensayo: lee con lo ya guardado y devuelve, sin guardar ni avisar ni
   convertir un PDF nuevo (ese banco sale en «espera»); trae también los errores de la última vuelta. */
function tarjRobot_(b) {
  b = b || {};
  if (b.ensayo) {
    var s = tarjEstado_(), l = tarjLeerCorreo_(s, { sinPdf: true }), hoy = Utilities.formatDate(new Date(), TARJ_TZ_, 'yyyy-MM-dd');
    return { ok: true, ensayo: true, hoy: hoy, tarjetas: l.tarjetas.map(function (t) { return { banco: t.nombre, ultimos: t.ultimos, qtz: t.qtz, usd: t.usd, credito: t.credito === undefined ? 'por leer' : t.credito, corte: t.corte, limite: t.limite, dias: tarjDias_(t.limite, hoy), pagada: !!(s.tarjetas && s.tarjetas[t.clave] && s.tarjetas[t.clave].pagada), pagadas: (s.tarjetas && s.tarjetas[t.clave] && s.tarjetas[t.clave].pagadas) || null }; }),
      aviso: l.tarjetas.length ? avisoTexto_('tarjetas_pago', { tarjetas: tarjParaAviso_(l.tarjetas, hoy) }) : null, errores: l.errores, espera: l.espera, ultima_vuelta: s.errores || null };
  }
  var r = tarjetasRutina_({ forzar: !!b.avisar });
  return Object.assign({ ok: true }, r);
}

/* ═══ TUS TARJETAS EN EL CHAT (T1) Y SU RÉCORD (T2) ════════════════════════════════════════════════════════════════════
   Juan (18-dic-2026): «mis tarjetas divididas por banco, con el monto en quetzales y en dólares… poner Pagado en cada una y
   que guarde el récord». La herramienta mis_tarjetas (agente.js) arma la Tarjeta de datos (tarjetadatos.js): un bloque por
   banco, una fila por moneda con «Pagado» y «Pagué todo». Es el mismo dato del aviso: marcar aquí calla el recordatorio.
   Decisión 146 (docs/decisiones/146-tarjeta-de-datos.md). Alma solo marca lo que Juan dice que pagó; nunca paga. */
/* El récord: una entrada por tarjeta y estado de cuenta, { n: banco, u: 4 dígitos, c: corte, l: límite, q y d: [contado,
   mínimo, cuándo se marcó] }. Vive en su propia propiedad (los montos no salen de las Propiedades del script, Decisión 131) y
   se actualiza en cada guardado, así que un estado de cuenta nuevo ya no borra lo del anterior. Los 40 más nuevos. */
var TARJ_RECORD_ = 'TARJETAS_RECORD', TARJ_RECORD_MAX_ = 40;
function tarjPeriodo_(c) { return c.corte || c.limite || ''; }
function tarjRecordLeer_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(TARJ_RECORD_) || '{}') || {}; } catch (e) { return {}; } }
function tarjRecordar_(s) {
  var r = tarjRecordLeer_(), antes = JSON.stringify(r);
  Object.keys(s.tarjetas || {}).forEach(function (k) {
    var c = s.tarjetas[k], de = function (m) { var x = c[m] || {}; return [Number(x.contado) || 0, Number(x.minimo) || 0, (Number(x.contado) || 0) > 0 ? tarjPagada_(c, m) : 0]; };
    if (tarjPeriodo_(c)) r[k + '|' + tarjPeriodo_(c)] = { n: c.nombre || '', u: c.ultimos || '', c: c.corte || '', l: c.limite || '', q: de('qtz'), d: de('usd') };
  });
  var ks = Object.keys(r).sort(function (a, b) { return r[a].l < r[b].l ? -1 : r[a].l > r[b].l ? 1 : 0; });
  while (ks.length > TARJ_RECORD_MAX_) delete r[ks.shift()];
  var txt = JSON.stringify(r); while (txt.length > 8500 && ks.length > 1) { delete r[ks.shift()]; txt = JSON.stringify(r); }
  if (txt !== antes) PropertiesService.getScriptProperties().setProperty(TARJ_RECORD_, txt);
}

/* La fila de una moneda de un estado de cuenta: «bac:9876|2027-01-05|qtz». El periodo va en el id: una tarjeta vieja del chat
   nunca marca el estado de cuenta siguiente. */
function tarjFilaId_(c, m) { return c.clave + '|' + tarjPeriodo_(c) + '|' + m; }
/* Cuándo se marcó, para la pantalla: la hora si fue hoy («10:42 a. m.»), si no el día («22 dic»). */
function tarjCuando_(ts, zona) {
  if (!ts) return '';
  var z = zona || TARJ_TZ_, dia = function (ms) { return Utilities.formatDate(new Date(ms), z, 'yyyy-MM-dd'); };
  return dia(ts) === dia(Date.now()) ? horaPantalla_(new Date(ts), z) : tarjDiaTxt_(dia(ts));
}
function tarjDiaTxt_(f) { return tarjDia_(f).replace('-', ' '); }
function tarjMes_(f) { return ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][+f.slice(5, 7) - 1]; }
function tarjZona_(adm) { try { return (adm && typeof chatZona_ === 'function' && chatZona_(adm)) || TARJ_TZ_; } catch (e) { return TARJ_TZ_; } }
/* La fila de un id: { k, p, m, c (la tarjeta si es su estado de cuenta actual) }, o null si el id no es de una tarjeta. */
function tarjTiene_(o, k) { return Object.prototype.hasOwnProperty.call(o || {}, k); }
function tarjDeFila_(id, s) {
  var p = String(id).split('|'); if (p.length !== 3 || !p[0] || !p[1] || !/^(qtz|usd)$/.test(p[2])) return null;
  var c = tarjTiene_(s.tarjetas, p[0]) ? s.tarjetas[p[0]] : null;
  return { k: p[0], p: p[1], m: p[2], c: c && tarjPeriodo_(c) === p[1] ? c : null };
}
/* Cómo están estas filas ahora (datosAlDia_): del estado vivo o, si ya llegó otro estado de cuenta, del récord y fija.
   detalle y urgente son los de su grupo: «Vence mañana» de un mensaje de ayer hoy dice «Vence hoy». */
function tarjEstadoFilas_(filas, s, zona) {
  s = s || tarjEstado_(); zona = zona || tarjZona_(typeof agPrincipal_ === 'function' ? agPrincipal_() : null);
  var rec = null, out = {}, hoy = Utilities.formatDate(new Date(), TARJ_TZ_, 'yyyy-MM-dd'), cerca = tarjCerca_(s), usos = {}, lims = null;
  var usoDe = function (c) { if (!usos[c.clave]) { lims = lims || tarjLimitesLeer_(); rec = rec || tarjRecordLeer_(); usos[c.clave] = tarjGrupoUso_(c, lims, rec); } return usos[c.clave]; };
  (filas || []).forEach(function (id) {
    var x = tarjDeFila_(id, s); if (!x) { out[id] = { hecho: '', fija: true, pide: null }; return; }
    if (x.c) { out[id] = { hecho: tarjCuando_(tarjPagada_(x.c, x.m), zona), fija: false, detalle: tarjVence_(x.c, hoy), urgente: tarjUrge_(x.c, cerca, hoy) }; Object.assign(out[id], usoDe(x.c)); return; }
    rec = rec || tarjRecordLeer_(); var k = x.k + '|' + x.p, r = tarjTiene_(rec, k) ? rec[k] : null;
    out[id] = { hecho: r ? tarjCuando_((r[x.m === 'usd' ? 'd' : 'q'] || [])[2], zona) : '', fija: true, pide: null };
    if (r && r.l) { out[id].detalle = tarjVence_({ limite: r.l }, hoy); out[id].urgente = false; }
  });
  return out;
}
/* La fecha límite más cercana de lo que falta, y si una tarjeta va resaltada (esa fecha, hoy o vencida). */
function tarjCerca_(s) { return Object.keys(s.tarjetas || {}).map(function (k) { return s.tarjetas[k]; }).filter(function (c) { return tarjFaltan_(c).length; }).map(function (c) { return c.limite; }).sort()[0] || ''; }
function tarjUrge_(c, cerca, hoy) { return c.limite === cerca || tarjDias_(c.limite, hoy) <= 0; }
/* «Pagado» de una fila, o «Pagué todo» con las que faltan (datoMarcar_). si = false: se equivocó, la desmarca y los
   recordatorios vuelven. Todo o nada: si una fila ya no es del estado de cuenta actual, no marca ninguna. */
function tarjMarcarFilas_(adm, filas, si) {
  if (!tarjEsPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal marca sus tarjetas.' };
  var soltar = candadoTomar_(10000); if (!soltar) return { ok: false, error: 'Estoy guardando otra cosa; tócalo otra vez en un momento.' };
  try {
    var s = tarjEstado_(), ts = Date.now(), zona = tarjZona_(adm), hoy = Utilities.formatDate(new Date(ts), TARJ_TZ_, 'yyyy-MM-dd');
    var l = filas.map(function (id) { return tarjDeFila_(id, s); });
    if (l.some(function (x) { return !x; })) return { ok: false, error: 'Ese dato ya no se puede marcar.' };
    if (l.some(function (x) { return !x.c; })) return { ok: false, error: 'Ya llegó un estado de cuenta más nuevo. Pídeme tus tarjetas otra vez.', estado: tarjEstadoFilas_(filas, s, zona) };
    l.forEach(function (x) { if (si) tarjPagar_(x.c, x.m, ts); else tarjDespagar_(x.c, x.m, hoy); });
    if (si) tarjCerrarAvisos_(adm, s);
    tarjGuardar_(s);
    return { ok: true, estado: tarjEstadoFilas_(filas, s, zona), respuesta: si ? 'Listo, ya no te lo recuerdo hasta el próximo estado de cuenta.' : 'Listo, te lo sigo recordando.' };
  } finally { soltar(); }
}
/* ¿A este aviso de tarjetas ya no le falta nada por pagar? (vigencia.js: entonces no se dice). */
function tarjAvisoPagado_(id, s) {
  s = s || tarjEstado_(); var a = (s.avisos || {})[String(id || '')], ks = (a && a.claves) || [];
  return ks.length > 0 && ks.every(function (k) { return !tarjFaltan_((s.tarjetas || {})[k]).length; });
}
/* Los avisos que ya no piden nada quedan leídos (mensajes.js). */
function tarjCerrarAvisos_(adm, s) {
  Object.keys(s.avisos || {}).forEach(function (id) { if (tarjAvisoPagado_(id, s)) { try { mensajeLeidoPoner_(adm, id); } catch (e) { console.error('tarjCerrarAvisos_: ' + e); } } });
}

/* Los bancos cuyo último estado de cuenta no se pudo leer (o espera su vuelta): la tarjeta lo dice y nunca queda «Todo pagado». */
function tarjSinLeer_(s) {
  var e = s.errores || {}; return TARJ_BANCOS_.map(function (b) { return b.nombre; }).filter(function (n) { return (e.lista || []).some(function (x) { return String(x).indexOf(n + ':') === 0; }) || (e.espera || []).indexOf(n) >= 0; });
}
/* Lo que se pinta: { titulo, detalle, totales, grupos, todo } para datosPoner_, o null sin nada que mostrar. Los bancos y sus
   tarjetas, por fecha límite. Cada tarjeta con su franja de uso, o el campo para escribir su límite (tarjGrupoUso_, tarjetalimite.js). */
function tarjDatos_(s, hoy, zona) {
  var cs = Object.keys(s.tarjetas || {}).map(function (k) { return s.tarjetas[k]; }).filter(tarjDebe_).sort(function (a, b) { return a.limite < b.limite ? -1 : a.limite > b.limite ? 1 : 0; });
  if (!cs.length) return null;
  var bancos = []; cs.forEach(function (c) { if (bancos.indexOf(c.nombre) < 0) bancos.push(c.nombre); });
  var cerca = tarjCerca_(s), sin = tarjSinLeer_(s), lims = tarjLimitesLeer_(), rec = tarjRecordLeer_();
  var meses = {}; cs.forEach(function (c) { meses[tarjPeriodo_(c).slice(0, 7)] = tarjMes_(tarjPeriodo_(c)); });
  var ms = Object.keys(meses), monedas = TARJ_MONEDAS_.filter(function (m) { return cs.some(function (c) { return tarjMonto_(c[m.id].contado); }); });
  return { titulo: 'Tus tarjetas', detalle: ms.length === 1 ? (cs.length > 1 ? 'Estados de cuenta de ' : 'Estado de cuenta de ') + meses[ms[0]] : 'Últimos estados de cuenta',
    totales: monedas.map(function (m) { return { etiqueta: 'Falta en ' + m.nombre, unidad: m.signo }; }), todo: sin.length ? 'Pagué estas' : 'Pagué todo', todoHecho: sin.length ? 'Estas, pagadas' : 'Todo pagado',
    nota: sin.length ? sin.join(' y ') + ': aún no pude leer su estado de cuenta' : '', mas: { texto: 'Ver récord', pide: 'Muéstrame el récord de mis tarjetas' },
    grupos: [].concat.apply([], bancos.map(function (b) { return cs.filter(function (c) { return c.nombre === b; }).map(function (c) {
      var gu = tarjGrupoUso_(c, lims, rec);
      return { seccion: b, titulo: 'Tarjeta' + (c.ultimos ? ' ···' + c.ultimos : ''), detalle: tarjVence_(c, hoy), urgente: tarjUrge_(c, cerca, hoy), uso: gu.uso, pide: gu.pide,
        filas: monedas.filter(function (m) { return tarjMonto_(c[m.id].contado); }).map(function (m) { var min = tarjMonto_(c[m.id].minimo);
          return { etiqueta: m.signo, valor: tarjMonto_(c[m.id].contado), detalle: 'Contado' + (min ? ' · mínimo ' + min : ''), unidad: m.signo, cantidad: c[m.id].contado,
            marca: { boton: 'Pagado', fuente: 'tarjetas', fila: tarjFilaId_(c, m.id), nombre: tarjNombre_(c) + ' en ' + m.nombre }, hecho: tarjCuando_(tarjPagada_(c, m.id), zona) }; }) };
    }); })) };
}
function tarjVence_(c, hoy) { var d = tarjDias_(c.limite, hoy); return d === 0 ? 'Vence hoy' : d === 1 ? 'Vence mañana' : (d < 0 ? 'Venció' : 'Vence') + ' el ' + tarjDiaTxt_(c.limite); }
/* El récord como Tarjeta de datos que solo se lee: por tarjeta, cada estado de cuenta (el más nuevo primero), lo que se debió
   y cuándo lo marcó. Los 4 más nuevos de cada una. */
function tarjDatosRecord_(r) {
  var por = {}; Object.keys(r).forEach(function (k) { var x = r[k], t = x.n + '|' + x.u; (por[t] = por[t] || []).push(x); });
  /* el día se cuenta en Guatemala, como la fecha límite del banco: marcado allá el 28 a las 11 p. m. es «a tiempo» aunque Juan esté en Madrid */
  var pago = function (x, v) { if (!v[2]) return 'Sin marcar'; var dia = Utilities.formatDate(new Date(v[2]), TARJ_TZ_, 'yyyy-MM-dd'); return 'Pagado el ' + tarjDiaTxt_(dia) + (dia <= x.l ? ' · a tiempo' : ''); };
  return { titulo: 'Récord de tus tarjetas', detalle: 'Por estado de cuenta', grupos: Object.keys(por).sort().slice(0, 4).map(function (t) { var l = por[t].sort(function (a, b) { return a.l < b.l ? 1 : -1; }).slice(0, 4), n = l[0].n;
    return { seccion: n, titulo: 'Tarjeta' + (l[0].u ? ' ···' + l[0].u : ''), filas: [].concat.apply([], l.map(function (x) { return [['q', 'Q'], ['d', 'US$']].filter(function (m) { return tarjMonto_(x[m[0]][0]); }).map(function (m) {
      return { etiqueta: tarjDia_(x.c || x.l).split('-')[1] + ' ' + (x.c || x.l).slice(0, 4), valor: m[1] + ' ' + tarjMonto_(x[m[0]][0]), detalle: pago(x, x[m[0]]) }; }); })) }; }).filter(function (g) { return g.filas.length; }) };
}
/* La herramienta mis_tarjetas { pagado?, limite?, record? } (chat, WhatsApp, llamada y Modo calle). Pone la tarjeta en el turno y le da
   a Alma los datos para contestar en una frase. */
function tarjHerramienta_(adm, inp, ctx) {
  if (!tarjEsPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal ve sus tarjetas.' };
  if (typeof PARA_ALMA_CANAL_ !== 'undefined' && typeof AGENTE_CANAL_ !== 'undefined' && AGENTE_CANAL_ === PARA_ALMA_CANAL_) return { ok: false, error: 'Las tarjetas de Juan no salen en un issue público. Que las pida en su chat.' };
  ctx.privado = true;   // montos y dígitos: si el turno sigue en segundo plano, su aviso sale sin ellos (spSalida_; Decisión 131)
  inp = inp || {}; var hoy = Utilities.formatDate(new Date(), TARJ_TZ_, 'yyyy-MM-dd'), zona = tarjZona_(adm), dice = '', mal = '';
  if (inp.record === true || inp.record === 'true') {
    var dr = tarjDatosRecord_(tarjRecordLeer_()), hay = dr.grupos.length > 0, enT = hay && datosPoner_(ctx, dr);
    return { ok: true, en_tarjeta: enT, record: dr.grupos.map(function (g) { return { tarjeta: g.seccion + ' ' + g.titulo, estados: g.filas.map(function (f) { return f.etiqueta + ': ' + f.valor + ' · ' + f.detalle; }) }; }),
      nota: hay ? tarjNota_(enT) : 'Todavía no hay récord: empieza con el próximo estado de cuenta.' };
  }
  if (inp.pagado) {
    var r = tarjYaPague_('ya pagué ' + inp.pagado, '', adm, { chat: true }); if (!r.ok) return r.parte ? { ok: false, error: r.error, nota: 'Pregúntaselo así. Si dice que lo dejes como pagado, llama otra vez solo con el banco; si no, no marques nada.' } : r;
    dice = r.respuesta; ctx.hechas = ctx.hechas || []; ctx.hechas.push({ tipo: 'tarjetas', resumen: dice });
  }
  if (inp.limite && typeof inp.limite === 'object') {
    var rl = tarjLimiteDicho_(adm, inp.limite); if (!rl.ok && !dice) return rl;
    if (!rl.ok) mal = rl.error;   // el pago ya quedó anotado: se dice junto con lo que faltó
    else { dice = [dice, rl.respuesta].filter(Boolean).join(' '); ctx.hechas = ctx.hechas || []; ctx.hechas.push({ tipo: 'tarjetas', resumen: rl.respuesta }); }
  }
  var s = tarjEstado_(), d = tarjDatos_(s, hoy, zona), err = (s.errores && s.errores.lista) || [], espera = (s.errores && s.errores.espera) || [];
  var falto = mal ? { limite_sin_guardar: mal } : {}, notaMal = mal ? 'El pago sí quedó anotado; el límite no se guardó: ' + mal + ' Dile las dos cosas. ' : '';
  if (!d) return Object.assign(falto, { ok: true, tarjetas: [], hecho: dice, nota: notaMal + (Object.keys(s.tarjetas || {}).length ? 'No debe nada en el último estado de cuenta de sus tarjetas.' : 'Aún no hay un estado de cuenta leído de su correo (BAC y Promerica).'), errores: err, por_leer: espera });
  var puesta = datosPoner_(ctx, d), enChat = puesta && typeof AGENTE_CANAL_ !== 'undefined' && ['app', 'hub'].indexOf(AGENTE_CANAL_) >= 0, lims = tarjLimitesLeer_(), rec = tarjRecordLeer_();
  return Object.assign(falto, { ok: true, en_tarjeta: puesta, hecho: dice, tarjetas: Object.keys(s.tarjetas).map(function (k) { return s.tarjetas[k]; }).filter(tarjDebe_).map(function (c) {
    var de = function (m) { return tarjMonto_(c[m].contado) ? { contado: tarjMonto_(c[m].contado), minimo: tarjMonto_(c[m].minimo), pagado: tarjCuando_(tarjPagada_(c, m), zona) || 'no' } : 'nada'; };
    return { tarjeta: tarjNombre_(c), quetzales: de('qtz'), dolares: de('usd'), vence: tarjVence_(c, hoy), uso_del_limite: tarjUsoDicho_(tarjGrupoUso_(c, lims, rec), enChat) }; }), errores: err, por_leer: espera, nota: notaMal + tarjNota_(puesta) });
}
/* enChat: solo ahí la tarjeta tiene el campo para escribirlo (no por WhatsApp ni en una llamada). */
function tarjUsoDicho_(g, enChat) { return g.uso ? g.uso.texto + ' · ' + g.uso.detalle : g.pide ? 'No sé su límite de crédito: puede decírtelo' + (enChat ? ' o escribirlo en la tarjeta.' : '.') : 'Aún no leo su límite de crédito.'; }
function tarjNota_(puesta) { return puesta ? 'La tarjeta con todo ya va debajo de tu respuesta: di UNA frase (la fecha más cercana o lo que preguntó), sin repetir la lista. Tú no pagas nada.' : 'Tú no pagas nada.'; }
