/* ═══ PAGO DE TARJETAS (Juan, 18-dic-2026) ═══════════════════════════════════════════════════════════════════════
   «Tengo que pagar la tarjeta de Promérica y la tarjeta BAC. Necesito que Alma me entregue una notificación con cada una de
   las tarjetas, cuánto debo pagar en dólares y en quetzales. Eso se obtiene del correo: ahí están los estados de cuenta. Lo
   básico primero, lo más rápido posible.»
   Qué hace (docs/GLOSARIO.md, «Pago de tarjetas»):
     · Cada hora (rutinaHora_, rutinahora.js) busca en el correo de Juan el último **estado de cuenta** de cada banco de
       TARJ_BANCOS_ (el Hub corre como la cuenta de Juan) y lo lee con el lector fijo de ese banco: sin IA. BAC trae todo en
       el cuerpo; Promerica, en un PDF que Drive pasa a texto un momento (un documento temporal que se borra en seguida).
     · Por tarjeta guarda: el pago de contado en Q y en US$, el pago mínimo, la fecha de corte y la fecha límite. Solo los
       últimos 4 dígitos de la tarjeta; nunca el número entero ni el nombre del titular.
     · Pone UN aviso «tarjetas_pago» (avisotexto.js) con las que faltan por pagar: al llegar el estado de cuenta, 3 días
       antes y 1 día antes de la fecha límite, y una vez el día después si venció. Se calla con «Ya pagué» (mensajeResponder_,
       mensajes.js) o con el estado de cuenta siguiente.
     · Nunca paga ni manda nada: solo lee y le avisa a Juan.
   Robot: { action: "tarjetas_pago", ensayo: true } (lo que leyó, sin guardar ni avisar) · { avisar: true } (pone el aviso ya).
   Prueba con textos inventados: .github/tarjetas-pago.js.
   Decisión 130 (docs/decisiones/130-tarjetas-sin-ia.md) */
var TARJ_PROP_ = 'TARJETAS_PAGO';
var TARJ_DIAS_BUSCA_ = 45;            // un estado de cuenta es mensual: lo de más de 45 días ya no es el último
var TARJ_HORAS_ = [7, 21];            // avisa de 7:00 a 21:59 (hora de Guatemala)
var TARJ_TZ_ = 'America/Guatemala';
var TARJ_MESES_ = { ENE: 1, FEB: 2, MAR: 3, ABR: 4, MAY: 5, JUN: 6, JUL: 7, AGO: 8, SEP: 9, SET: 9, OCT: 10, NOV: 11, DIC: 12 };

/* La tabla de bancos: sumar otro es una fila más y su lector (puro, con su prueba). fuente: 'cuerpo' o 'pdf'. */
var TARJ_BANCOS_ = [
  { id: 'bac', nombre: 'BAC', de: 'estadosdecuenta@baccredomatic.gt', asunto: /estado de cuenta/i, fuente: 'cuerpo', leer: 'tarjLeerBac_' },
  { id: 'promerica', nombre: 'Promerica', de: 'estado.decuenta@no-responder.bancopromerica.com.gt', asunto: /estado de cuenta/i, fuente: 'pdf', leer: 'tarjLeerPromerica_' }
];

/* ── Lectores puros ─────────────────────────────────────────────────────────────────────────────────────────────── */
/* «Q.3,210.45», «$120.00», «1,234.56» → 3210.45. null si no es un monto. */
function tarjNumero_(s) {
  var m = /-?\d{1,3}(?:,\d{3})*\.\d{2}|-?\d+\.\d{2}/.exec(String(s == null ? '' : s));
  return m ? Number(m[0].replace(/,/g, '')) : null;
}
/* «28-ENE-2027», «30/01/2027» → '2027-01-28'. '' si no es una fecha. */
function tarjFecha_(s) {
  s = String(s == null ? '' : s).trim();
  var m = /(\d{1,2})[-\/ ]([A-Za-z]{3})[A-Za-z]*[-\/ ](\d{4})/.exec(s), d, mes, a;
  if (m && TARJ_MESES_[m[2].toUpperCase()]) { d = +m[1]; mes = TARJ_MESES_[m[2].toUpperCase()]; a = +m[3]; }
  else { m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (!m) return ''; d = +m[1]; mes = +m[2]; a = +m[3]; }
  if (d < 1 || d > 31 || mes < 1 || mes > 12) return '';
  return a + '-' + (mes < 10 ? '0' : '') + mes + '-' + (d < 10 ? '0' : '') + d;
}
function tarjLimpio_(t) { return String(t == null ? '' : t).replace(/[*_|]+/g, ' ').replace(/\s+/g, ' ').trim(); }
/* El monto que sigue a una etiqueta: «Pago de contado dólares: $1,905.20». */
function tarjTras_(t, re) { var m = re.exec(t); return m ? tarjNumero_(t.slice(m.index + m[0].length, m.index + m[0].length + 30)) : null; }
/* Solo los últimos 4 dígitos («IN************9876», «XXXX XXXX XXXX 4321»). */
function tarjUltimos_(t) {
  var m = /[*Xx]{4}[\s*Xx]{4,}(\d{4})\b/.exec(t);
  return m ? m[1] : '';
}
/* Lo que debe traer todo lector: los dos pagos de contado y la fecha límite; si falta algo, no se avisa con medias. */
function tarjCompleta_(r) {
  return r && r.qtz.contado != null && r.usd.contado != null && !!r.limite ? r : null;
}

/* BAC: el cuerpo del correo («RESUMEN DE ESTADO DE CUENTA Pago mínimo quetzales: Q.… Fecha límite de pago: 28-ENE-2027»). */
function tarjLeerBac_(texto) {
  var t = tarjLimpio_(texto);
  return tarjCompleta_({
    qtz: { contado: tarjTras_(t, /pago de contado quetzales\s*:?/i), minimo: tarjTras_(t, /pago m[ií]nimo quetzales\s*:?/i) },
    usd: { contado: tarjTras_(t, /pago de contado d[oó]lares\s*:?/i), minimo: tarjTras_(t, /pago m[ií]nimo d[oó]lares\s*:?/i) },
    corte: tarjFecha_((/fecha de corte\s*:?\s*([^\s]+)/i.exec(t) || [])[1]),
    limite: tarjFecha_((/fecha l[ií]mite de pago\s*:?\s*([^\s]+)/i.exec(t) || [])[1]),
    ultimos: tarjUltimos_(String(texto || ''))
  });
}

/* Los dos montos (Q y US$) de una fila del PDF. El texto que sale de un PDF no siempre conserva el orden de la página:
   la etiqueta puede quedar antes de sus números («Pago al Contado Qtz.(Q) 1,234.56 Dls.($) 45.10») o después («1,234.56
   45.10 Pago al Contado»). Primero se miran los que siguen (hasta la etiqueta «hasta»); si no hay dos, los dos de antes. */
var TARJ_MONTO_RE_ = /-?\d{1,3}(?:,\d{3})*\.\d{2}/g;
function tarjPar_(t, re, hasta) {
  var m = re.exec(t); if (!m) return null;
  var tras = t.slice(m.index + m[0].length, m.index + m[0].length + 90), h = hasta ? hasta.exec(tras) : null;
  if (h) tras = tras.slice(0, h.index);
  var n = tras.match(TARJ_MONTO_RE_) || [];
  if (n.length >= 2) return [tarjNumero_(n[0]), tarjNumero_(n[1])];
  var antes = (t.slice(Math.max(0, m.index - 60), m.index).match(TARJ_MONTO_RE_) || []).slice(-2);
  return antes.length === 2 ? [tarjNumero_(antes[0]), tarjNumero_(antes[1])] : null;
}
/* Promerica: el texto del PDF adjunto («FECHA DE CORTE 05/01/2027 FECHA DE PAGO 30/01/2027 … Pago al Contado 1,234.56
   45.10 Pago Mínimo * 150.00 20.00», en quetzales y luego en dólares). Las dos fechas pueden salir juntas después de sus
   etiquetas: la más vieja es el corte y la otra la fecha de pago. */
function tarjLeerPromerica_(texto) {
  var t = tarjLimpio_(texto);
  var contado = tarjPar_(t, /pago al contado/i, /pago m[ií]nimo/i) || tarjPar_(t, /saldo al corte/i, /disponible/i);
  var minimo = tarjPar_(t, /pago m[ií]nimo/i, /tasa de inter/i);
  var i = t.search(/fecha de corte/i), fechas = [];
  if (i >= 0) (t.slice(i, i + 160).match(/\d{1,2}\/\d{1,2}\/\d{4}/g) || []).forEach(function (f) { f = tarjFecha_(f); if (f && fechas.indexOf(f) < 0) fechas.push(f); });
  fechas = fechas.slice(0, 2).sort();
  var j = t.search(/fecha de pago/i);
  if (fechas.length < 2 && j >= 0) { var f2 = tarjFecha_((t.slice(j).match(/\d{1,2}\/\d{1,2}\/\d{4}/) || [])[0]); if (f2) fechas = [fechas[0] || '', f2]; }
  return tarjCompleta_({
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
/* El recordatorio que le toca a una tarjeta hoy, o ''. llego: el estado de cuenta es nuevo; d3 y d1: 3 y 1 día antes;
   vencio: una vez, el día después o más tarde. Pagada (Ya pagué) → nada. Cada uno sale una sola vez por estado de cuenta. */
function tarjToca_(c, hoy) {
  if (!c || c.pagada) return '';
  var av = c.avisos || {}, dias = tarjDias_(c.limite, hoy);
  if (dias < 0) return av.vencio || (av.llego && av.llego_dias < 0) ? '' : (av.llego ? 'vencio' : 'llego');
  if (!av.llego) return 'llego';
  if (dias <= 1) return av.d1 ? '' : 'd1';
  if (dias <= 3) return av.d3 ? '' : 'd3';
  return '';
}

/* ── Leer el correo ─────────────────────────────────────────────────────────────────────────────────────────────── */
/* El PDF a texto sin IA: Drive lo convierte a un documento temporal, se exporta en texto y se borra. Por uf_ (cupo.js):
   si el cupo de Google está justo, espera a la vuelta siguiente. */
function tarjPdfTexto_(blob) {
  var tok = ScriptApp.getOAuthToken(), lim = '-------tarj' + Date.now(), meta = JSON.stringify({ name: 'estado-temporal-' + Date.now(), mimeType: 'application/vnd.google-apps.document' });
  var cuerpo = Utilities.newBlob('--' + lim + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + lim + '\r\nContent-Type: application/pdf\r\n\r\n').getBytes()
    .concat(blob.getBytes()).concat(Utilities.newBlob('\r\n--' + lim + '--').getBytes());
  var r = uf_('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&ocrLanguage=es&fields=id', { method: 'post', contentType: 'multipart/related; boundary=' + lim, payload: cuerpo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok } }, 'Tarjetas');
  if (r.getResponseCode() >= 300) throw new Error('Drive no convirtió el PDF (' + r.getResponseCode() + ')');
  var id = JSON.parse(r.getContentText()).id, texto = '';
  try {
    var e = uf_('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '/export?mimeType=text%2Fplain', { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok } }, 'Tarjetas');
    if (e.getResponseCode() >= 300) throw new Error('Drive no devolvió el texto (' + e.getResponseCode() + ')');
    texto = e.getContentText();
  } finally {
    try { uf_('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id), { method: 'delete', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tok } }, 'Tarjetas'); } catch (x) { console.error('tarjPdfTexto_ borrar: ' + x); }
  }
  return texto;
}
/* El último estado de cuenta de cada tarjeta de cada banco. vistos: { idDelCorreo: { r: lo leído } } para no volver a leer (ni a
   convertir) el mismo PDF cada hora. → { tarjetas: [ { clave, banco, nombre, ultimos, …, correo, hilo } ], errores: [] } */
function tarjLeerCorreo_(vistos) {
  vistos = vistos || {};
  var out = { tarjetas: [], errores: [], vistos: {} }, ya = {};
  TARJ_BANCOS_.forEach(function (b) {
    var hilos = [];
    try { hilos = GmailApp.search('from:' + b.de + ' newer_than:' + TARJ_DIAS_BUSCA_ + 'd', 0, 6) || []; } catch (e) { out.errores.push(b.nombre + ': no pude buscar en el correo'); return; }
    var msjs = [];
    hilos.forEach(function (h) { h.getMessages().forEach(function (m) { if (b.asunto.test(m.getSubject() || '')) msjs.push(m); }); });
    msjs.sort(function (x, y) { return y.getDate().getTime() - x.getDate().getTime(); });   // el más nuevo primero
    msjs.slice(0, 4).forEach(function (m) {
      var id = m.getId(), r = null;
      if (vistos[id] && vistos[id].r) r = vistos[id].r;
      else {
        try {
          var texto = '';
          if (b.fuente === 'pdf') {
            var pdf = (m.getAttachments() || []).filter(function (a) { return /pdf/i.test(a.getContentType() || '') || /\.pdf$/i.test(a.getName() || ''); })[0];
            if (!pdf) { out.errores.push(b.nombre + ': el correo no trae el PDF'); return; }
            texto = tarjPdfTexto_(pdf);
          } else texto = m.getPlainBody() || '';
          r = tarjLector_(b)(texto);
        } catch (e) { out.errores.push(b.nombre + ': ' + String(e && e.message || e).slice(0, 120)); return; }
        if (!r) { out.errores.push(b.nombre + ': no encontré los montos en el estado de cuenta'); return; }
      }
      out.vistos[id] = { r: r };
      var clave = b.id + ':' + (r.ultimos || '');
      if (ya[clave]) return;   // de esa tarjeta ya está el más nuevo
      ya[clave] = 1;
      out.tarjetas.push(Object.assign({ clave: clave, banco: b.id, nombre: b.nombre, correo: id, hilo: m.getThread().getId(), recibido: m.getDate().getTime() }, r));
    });
  });
  return out;
}

/* ── Estado guardado y aviso ───────────────────────────────────────────────────────────────────────────────────── */
function tarjEstado_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(TARJ_PROP_) || '{}') || {}; } catch (e) { return {}; } }
function tarjGuardar_(s) {
  var ks = Object.keys(s.avisos || {}); if (ks.length > 20) ks.sort().slice(0, ks.length - 20).forEach(function (k) { delete s.avisos[k]; });
  PropertiesService.getScriptProperties().setProperty(TARJ_PROP_, JSON.stringify(s));
}
/* Junta lo leído con lo guardado: un estado de cuenta nuevo (otro corte o fecha límite) reemplaza al anterior y empieza sin
   avisos ni «Ya pagué»; el mismo se queda como estaba. */
function tarjMezclar_(s, leidas, vistos, hoy) {
  s.tarjetas = s.tarjetas || {}; s.vistos = vistos || {};
  /* la que ya no tiene estado de cuenta reciente (vence hace más de 40 días) sale */
  if (hoy) Object.keys(s.tarjetas).forEach(function (k) { if (tarjDias_(s.tarjetas[k].limite, hoy) < -40) delete s.tarjetas[k]; });
  leidas.forEach(function (t) {
    var prev = s.tarjetas[t.clave], mismo = prev && prev.limite === t.limite && prev.corte === t.corte;
    s.tarjetas[t.clave] = Object.assign({}, t, mismo ? { avisos: prev.avisos || {}, pagada: prev.pagada || 0 } : { avisos: {}, pagada: 0 });
  });
  return s;
}
/* «28-ene» */
function tarjDia_(f) { var m = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']; return +f.slice(8, 10) + '-' + m[+f.slice(5, 7) - 1]; }
/* «1,234.56» */
function tarjMonto_(n) { n = Number(n) || 0; var s = Math.abs(n).toFixed(2).split('.'); return (n < 0 ? '-' : '') + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + s[1]; }
/* Lo que el aviso necesita de cada tarjeta (avisotexto.js, tarjetas_pago): el más urgente primero. */
function tarjParaAviso_(lista, hoy) {
  return lista.map(function (c) {
    return { nombre: c.nombre + (c.ultimos ? ' ' + c.ultimos : ''), q: tarjMonto_(c.qtz.contado), usd: tarjMonto_(c.usd.contado),
      minq: c.qtz.minimo != null ? tarjMonto_(c.qtz.minimo) : '', minusd: c.usd.minimo != null ? tarjMonto_(c.usd.minimo) : '',
      dia: tarjDia_(c.limite), dias: tarjDias_(c.limite, hoy) };
  }).sort(function (a, b) { return a.dias - b.dias; });
}
/* Pone el aviso con TODAS las que faltan por pagar (aunque solo a una le toque hoy): Juan ve el total en un lugar. Las
   opciones son «Ya pagué <banco>» por tarjeta (y «Ya pagué todas» si son varias). → texto del aviso o ''. */
function tarjAvisar_(adm, s, hoy, motivo) {
  var faltan = Object.keys(s.tarjetas || {}).map(function (k) { return s.tarjetas[k]; }).filter(function (c) { return !c.pagada; });
  if (!faltan.length || !adm) return '';
  var d = { tarjetas: tarjParaAviso_(faltan, hoy) }, id = 'tj:' + hoy.replace(/-/g, '') + ':' + (motivo || 'x');
  var ops = d.tarjetas.map(function (x) { return { texto: 'Ya pagué ' + x.nombre }; });
  if (ops.length > 1) ops.unshift({ texto: 'Ya pagué todas' });
  var texto = avisoPoner_(adm, 'tarjetas_pago', d, id, { nivel: 2, contexto: {
    pasaba: avisoTexto_('tarjetas_pago', d).texto,
    necesito: 'Que pagues a tiempo; cuando lo hagas, dime «Ya pagué» para dejar de recordártelo. Yo no pago nada.',
    opciones: ops.slice(0, 4) } });
  s.avisos = s.avisos || {}; s.avisos[id] = faltan.map(function (c) { return c.clave; });
  return texto;
}

/* Lo que corre cada hora (rutinaHora_): lee el correo, guarda y avisa si a alguna tarjeta le toca hoy. o.forzar: avisa ya
   (robot avisar). → { tarjetas, avisado, errores } */
function tarjetasRutina_(o) {
  o = o || {};
  var ahora = new Date(o.ahora || Date.now()), hoy = Utilities.formatDate(ahora, TARJ_TZ_, 'yyyy-MM-dd'), h = +Utilities.formatDate(ahora, TARJ_TZ_, 'H');
  var s = tarjEstado_(), l = tarjLeerCorreo_(s.vistos);
  s = tarjMezclar_(s, l.tarjetas, l.vistos, hoy);
  var toca = {}; Object.keys(s.tarjetas).forEach(function (k) { var t = tarjToca_(s.tarjetas[k], hoy); if (t) toca[k] = t; });
  var avisado = '';
  if ((Object.keys(toca).length && h >= TARJ_HORAS_[0] && h <= TARJ_HORAS_[1]) || o.forzar) {
    var adm = typeof agPrincipal_ === 'function' ? agPrincipal_() : null;
    var motivo = o.forzar ? 'robot' : Object.keys(toca).map(function (k) { return toca[k]; }).sort()[0];
    try { avisado = tarjAvisar_(adm, s, hoy, motivo); } catch (e) { l.errores.push('aviso: ' + String(e && e.message || e).slice(0, 120)); }
    if (avisado) Object.keys(toca).forEach(function (k) { var c = s.tarjetas[k]; c.avisos[toca[k]] = Date.now(); if (toca[k] === 'llego') c.avisos.llego_dias = tarjDias_(c.limite, hoy); });
  }
  tarjGuardar_(s);
  return { tarjetas: Object.keys(s.tarjetas).length, avisado: !!avisado, errores: l.errores };
}

/* «Ya pagué BAC 9876», «Ya pagué todas» (o «ya pagué» suelto: todas las del aviso). avisoId: el aviso que respondió.
   → { ok, respuesta } */
function tarjYaPague_(texto, avisoId) {
  var s = tarjEstado_(), claves = (s.avisos || {})[String(avisoId || '')] || Object.keys(s.tarjetas || {});
  var t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  var una = claves.filter(function (k) { var c = s.tarjetas[k]; if (!c) return false; var n = (c.nombre + (c.ultimos ? ' ' + c.ultimos : '')).toLowerCase(); return t.indexOf(n) >= 0; });
  var marcar = /\btodas\b/.test(t) || !una.length ? claves : una.slice(0, 1), nombres = [];
  marcar.forEach(function (k) { var c = s.tarjetas[k]; if (c && !c.pagada) { c.pagada = Date.now(); nombres.push(c.nombre); } });
  tarjGuardar_(s);
  return { ok: true, respuesta: nombres.length ? 'Listo, ya no te recuerdo ' + nombres.join(' ni ') + ' hasta el próximo estado de cuenta.' : 'Esa ya estaba marcada como pagada.' };
}

/* Robot { action: "tarjetas_pago", ensayo?, avisar? }. ensayo: solo lee y devuelve (no guarda ni avisa). */
function tarjRobot_(b) {
  b = b || {};
  if (b.ensayo) {
    var l = tarjLeerCorreo_({}), hoy = Utilities.formatDate(new Date(), TARJ_TZ_, 'yyyy-MM-dd');
    return { ok: true, ensayo: true, hoy: hoy, tarjetas: l.tarjetas.map(function (t) { return { banco: t.nombre, ultimos: t.ultimos, qtz: t.qtz, usd: t.usd, corte: t.corte, limite: t.limite, dias: tarjDias_(t.limite, hoy) }; }),
      aviso: l.tarjetas.length ? avisoTexto_('tarjetas_pago', { tarjetas: tarjParaAviso_(l.tarjetas, hoy) }) : null, errores: l.errores };
  }
  var r = tarjetasRutina_({ forzar: !!b.avisar });
  return Object.assign({ ok: true }, r);
}
