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

/* La tabla de bancos: sumar otro es una fila más y su lector (puro, con su prueba). fuente: 'cuerpo' o 'pdf'. */
var TARJ_BANCOS_ = [
  { id: 'bac', nombre: 'BAC', de: 'estadosdecuenta@baccredomatic.gt', asunto: /estado de cuenta/i, fuente: 'cuerpo', leer: 'tarjLeerBac_' },
  { id: 'promerica', nombre: 'Promerica', de: 'estado.decuenta@no-responder.bancopromerica.com.gt', asunto: /estado de cuenta/i, fuente: 'pdf', leer: 'tarjLeerPromerica_' }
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
/* Promerica: el texto del PDF adjunto («FECHA DE CORTE 02/01/2027 FECHA DE PAGO 25/01/2027 … Pago al Contado 1,111.11
   22.22 Pago Mínimo * 150.00 15.00», en quetzales y luego en dólares). Las dos fechas pueden salir juntas después de sus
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
/* ¿Hay algo que pagar? Contado 0 o negativo en las dos monedas (saldo a favor) = nada. */
function tarjDebe_(c) { return !!c && ((Number(c.qtz && c.qtz.contado) || 0) > 0 || (Number(c.usd && c.usd.contado) || 0) > 0); }
/* El recordatorio que le toca a una tarjeta hoy, o ''. llego: el estado de cuenta es nuevo; d3, d1 y d0: 3 días antes, 1
   día antes y el mismo día; vencio: una vez, el día después o más tarde. Pagada (Ya pagué) o sin nada que pagar → nada.
   Cada uno sale una sola vez por estado de cuenta. */
function tarjToca_(c, hoy) {
  if (!c || c.pagada || !tarjDebe_(c)) return '';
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
        if (!ya[v.clave] && g && g.correo === id) { ya[v.clave] = 1; out.tarjetas.push(g); }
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

/* ── Estado guardado y aviso ───────────────────────────────────────────────────────────────────────────────────── */
function tarjEstado_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(TARJ_PROP_) || '{}') || {}; } catch (e) { return {}; } }
function tarjGuardar_(s) {
  /* los 20 avisos guardados más nuevos (por la hora en que se guardaron, no por su nombre) */
  var av = s.avisos || {}, ks = Object.keys(av);
  if (ks.length > 20) ks.sort(function (x, y) { return ((av[x] && av[x].ts) || 0) - ((av[y] && av[y].ts) || 0); }).slice(0, ks.length - 20).forEach(function (k) { delete av[k]; });
  PropertiesService.getScriptProperties().setProperty(TARJ_PROP_, JSON.stringify(s));
}
/* Junta lo leído con lo guardado: solo un estado de cuenta MÁS NUEVO (corte posterior; sin corte, fecha límite posterior)
   reemplaza al anterior y empieza sin avisos ni «Ya pagué»; el mismo se queda como estaba; uno más viejo no entra. */
function tarjMezclar_(s, leidas, vistos, hoy) {
  s.tarjetas = s.tarjetas || {}; if (vistos) s.vistos = vistos;
  /* la que ya no tiene estado de cuenta reciente (vence hace más de 40 días) sale */
  if (hoy) Object.keys(s.tarjetas).forEach(function (k) { if (tarjDias_(s.tarjetas[k].limite, hoy) < -40) delete s.tarjetas[k]; });
  leidas.forEach(function (t) {
    var prev = s.tarjetas[t.clave], orden = function (x) { return (x.corte || '') + '|' + (x.limite || ''); };
    if (!prev) { s.tarjetas[t.clave] = Object.assign({}, t, { avisos: {}, pagada: 0 }); return; }
    if (orden(t) === orden(prev)) { s.tarjetas[t.clave] = Object.assign({}, t, { avisos: prev.avisos || {}, pagada: prev.pagada || 0 }); return; }
    if (orden(t) > orden(prev)) s.tarjetas[t.clave] = Object.assign({}, t, { avisos: {}, pagada: 0 });
  });
  return s;
}
/* «28-ene» */
function tarjDia_(f) { var m = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']; return +f.slice(8, 10) + '-' + m[+f.slice(5, 7) - 1]; }
/* «1,234.56»; '' si es 0 o menos (no hay que pagar en esa moneda). */
function tarjMonto_(n) { n = Number(n) || 0; if (n <= 0) return ''; var s = n.toFixed(2).split('.'); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + s[1]; }
/* Lo que el aviso necesita de cada tarjeta (avisotexto.js, tarjetas_pago): el más urgente primero. */
function tarjParaAviso_(lista, hoy) {
  return lista.filter(tarjDebe_).map(function (c) {
    return { nombre: c.nombre + (c.ultimos ? ' ' + c.ultimos : ''), q: tarjMonto_(c.qtz.contado), usd: tarjMonto_(c.usd.contado),
      minq: tarjMonto_(c.qtz.minimo), minusd: tarjMonto_(c.usd.minimo), dia: tarjDia_(c.limite), dias: tarjDias_(c.limite, hoy) };
  }).sort(function (a, b) { return a.dias - b.dias; });
}
function tarjEsPrincipal_(adm) { return !!adm && !!(adm.principal || (typeof esAdminPrincipal_ === 'function' && esAdminPrincipal_(adm))); }
/* Pone el aviso con TODAS las que faltan por pagar (aunque solo a una le toque hoy): Juan ve el total en un lugar. Las
   respuestas rápidas (Decisión 117): «Ver el estado de cuenta» (abre el correo, la recomendada) · «Ya pagué <banco> <4>»
   por tarjeta (con 3 o más, «Ya pagué todas») · «Más tarde». Solo al administrador principal. → texto del aviso o ''. */
function tarjAvisar_(adm, s, hoy, motivo) {
  var faltan = Object.keys(s.tarjetas || {}).map(function (k) { return s.tarjetas[k]; }).filter(function (c) { return !c.pagada && tarjDebe_(c); });
  if (!faltan.length || !tarjEsPrincipal_(adm)) return '';
  /* el id lleva las tarjetas que avisa (cortito, sin sus dígitos): una que llega más tarde el mismo día tiene su aviso */
  var d = { tarjetas: tarjParaAviso_(faltan, hoy) }, id = 'tj:' + hoy.replace(/-/g, '') + ':' + (motivo || 'x') + ':' + tarjCorto_(faltan.map(function (c) { return c.clave; }).sort().join('|'));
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
    s.errores = { ts: ms, lista: l.errores.slice(0, 6), espera: l.espera };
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

/* «Ya pagué BAC 9876», «Ya pagué BAC», «Ya pagué 9876», «Ya pagué todas» o «ya pagué» suelto. avisoId: el aviso que
   respondió. Por 4 dígitos; si no, por banco (si hay una sola de ese banco); todas solo con «todas» o si el aviso trae una
   sola. Si no se sabe cuál, pregunta. Si quedan otras por pagar, pone otro aviso solo con esas (el que respondió se cierra);
   si ese no quedó, sigue: true y el que respondió queda abierto (mensajeResponder_).
   → { ok, respuesta, sigue? } o { ok: false, error: la pregunta } */
function tarjYaPague_(texto, avisoId, adm) {
  var soltar = candadoTomar_(10000); if (!soltar) return { ok: false, error: 'Estoy guardando otra cosa; dímelo otra vez en un momento.' };
  try {
    var s = tarjEstado_(), av = (s.avisos || {})[String(avisoId || '')];
    var claves = (av && (av.claves || (Array.isArray(av) ? av : null))) || Object.keys(s.tarjetas || {});
    claves = claves.filter(function (k) { return s.tarjetas && s.tarjetas[k] && !s.tarjetas[k].pagada; });
    if (!claves.length) return { ok: true, respuesta: 'Esa ya estaba marcada como pagada.' };
    var t = ' ' + String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') + ' ';
    var marcar = null;
    if (/\btodas\b|\blas dos\b|\bambas\b/.test(t)) marcar = claves;
    if (!marcar) { var p4 = claves.filter(function (k) { var u = s.tarjetas[k].ultimos; return u && t.indexOf(u) >= 0; }); if (p4.length === 1) marcar = p4; }
    if (!marcar) {
      var pb = claves.filter(function (k) { return new RegExp('\\b' + s.tarjetas[k].nombre.toLowerCase() + '\\b').test(t); });
      if (pb.length === 1) marcar = pb;
      else if (pb.length > 1) return { ok: false, error: '¿Cuál de las ' + s.tarjetas[pb[0]].nombre + ' pagaste? ' + pb.map(function (k) { return s.tarjetas[k].ultimos || '?'; }).join(' o ') + '.' };
    }
    if (!marcar && claves.length === 1) marcar = claves;
    if (!marcar) return { ok: false, error: '¿Cuál pagaste? ' + claves.map(function (k) { return s.tarjetas[k].nombre + (s.tarjetas[k].ultimos ? ' ' + s.tarjetas[k].ultimos : ''); }).join(', ') + ' o todas.' };
    var nombres = [];
    marcar.forEach(function (k) { var c = s.tarjetas[k]; c.pagada = Date.now(); nombres.push(c.nombre + (c.ultimos ? ' ' + c.ultimos : '')); });
    var resp = 'Listo, ya no te recuerdo ' + nombres.join(' ni ') + ' hasta el próximo estado de cuenta.', sigue = false;
    if (claves.some(function (k) { return marcar.indexOf(k) < 0; })) {   // quedan otras: su aviso, solo con esas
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
    return { ok: true, ensayo: true, hoy: hoy, tarjetas: l.tarjetas.map(function (t) { return { banco: t.nombre, ultimos: t.ultimos, qtz: t.qtz, usd: t.usd, corte: t.corte, limite: t.limite, dias: tarjDias_(t.limite, hoy), pagada: !!(s.tarjetas && s.tarjetas[t.clave] && s.tarjetas[t.clave].pagada) }; }),
      aviso: l.tarjetas.length ? avisoTexto_('tarjetas_pago', { tarjetas: tarjParaAviso_(l.tarjetas, hoy) }) : null, errores: l.errores, espera: l.espera, ultima_vuelta: s.errores || null };
  }
  var r = tarjetasRutina_({ forzar: !!b.avisar });
  return Object.assign({ ok: true }, r);
}
