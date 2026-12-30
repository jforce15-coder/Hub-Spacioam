/* ═══ MENSAJES PROGRAMADOS POR WHATSAPP ════════════════════════════════════════════════════════════════════
   «Mándale a Gabriel mañana a las 7 a. m. …»: ALMA guarda el mensaje (hoja ALMA_WA_PROGRAMADOS) y lo envía a la hora,
   revisando cada minuto con procesarCola. Sirve para el equipo (operativo o administrativo) y para temas personales:
   · equipo   → waEnviarAlguien_ (Spacio AM; fuera de 24 h, plantilla de primer contacto y el mensaje al responder)
   · personal → personalEnviar_ («Alma, la asistente de Juan»; nunca Spacio AM)
   La hora se guarda en hora de Guatemala salvo que se indique otra zona. Si el envío falla, se le avisa a quien lo pidió. */

var WAPROG_CAB_ = ['id', 'creado', 'solicitante', 'persona', 'tel', 'texto', 'cuando', 'zona', 'tipo', 'estado', 'resultado', 'enviado', 'tema_id', 'encargo'];   // tema_id: la solicitud de la que salió (resumen de pasos, Decisión 147) · encargo: el nombre del encargo preparado (encargos.js)
function hojaWaProg_() {
  var sh = hojaCrear_('ALMA_WA_PROGRAMADOS', WAPROG_CAB_);
  if (sh.getLastColumn && sh.getLastColumn() < WAPROG_CAB_.length) sh.getRange(1, 1, 1, WAPROG_CAB_.length).setValues([WAPROG_CAB_]);   // una columna nueva en una hoja que ya existía
  return sh;
}

/* "2026-10-24 07:00" en la zona dada → Date */
function progFecha_(txt, zona) {
  var m = String(txt || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})/); if (!m) return null;
  var tz = zona || CFG.TZ, guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  // ajusta por el desfase de la zona en esa fecha (dos pasadas cubren cambios de horario)
  for (var i = 0; i < 2; i++) {
    var off = Utilities.formatDate(new Date(guess), tz, 'Z'), sg = off[0] === '-' ? -1 : 1, mins = sg * (Number(off.slice(1, 3)) * 60 + Number(off.slice(3, 5)));
    guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - mins * 60000;
  }
  return new Date(guess);
}

function progCrear_(adm, o) {
  var zona = o.zona || CFG.TZ, d = progFecha_(o.cuando, zona);
  if (!d) return { error: 'Necesito fecha y hora en formato AAAA-MM-DD HH:MM.' };
  if (d.getTime() < Date.now() - 60000) return { error: 'Esa hora ya pasó (' + Utilities.formatDate(d, zona, 'd MMM HH:mm') + ' ' + zona + ').' };
  if (d.getTime() > Date.now() + 60 * 86400000) return { error: 'Solo programo hasta 60 días adelante.' };
  var tel = normTel_(o.tel); if (!tel) return { error: 'Falta el número de WhatsApp de ' + (o.persona || 'esa persona') + '.' };
  var id = 'pg' + Date.now(), tema = ''; try { if (typeof temaActualId_ === 'function') tema = temaActualId_(adm) || ''; } catch (e) { console.error('progCrear_ tema: ' + e); }
  hojaWaProg_().appendRow(celdaSegura_([id, new Date().toISOString(), (adm && adm.email) || '', o.persona || '', tel, String(o.texto).slice(0, 3500), d.toISOString(), zona, o.tipo === 'personal' ? 'personal' : 'equipo', 'pendiente', '', '', tema, o.encargo || '']));
  if (o.extra) PropertiesService.getScriptProperties().setProperty('PROG_X_' + id, JSON.stringify(o.extra));   // qué averiguar y sus láminas (encargos.js)
  progProximo_();
  return { ok: true, id: id, para: o.persona || '+' + tel, cuando: Utilities.formatDate(d, zona, "EEEE d 'de' MMMM, HH:mm") + ' (' + (zona === CFG.TZ ? 'hora de Guatemala' : zona) + ')',
    en_espana: Utilities.formatDate(d, 'Europe/Madrid', 'd MMM HH:mm') + ' hora de España' };
}

function progLista_(adm, todos) {
  var sh = hojaWaProg_(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, WAPROG_CAB_.length).getValues().filter(function (v) { return v[9] === 'pendiente' && (todos || !adm || String(v[2]) === adm.email); })
    .map(function (v) { var d = new Date(v[6]); return { id: String(v[0]), para: v[3] || '+' + v[4], cuando: Utilities.formatDate(d, String(v[7] || CFG.TZ), 'd MMM HH:mm') + (String(v[7]) === CFG.TZ ? ' GT' : ' ' + v[7]), tipo: v[8], texto: String(v[5]).slice(0, 160) }; });
}
function progCancelar_(id) {
  var sh = hojaWaProg_(), n = sh.getLastRow(); if (n < 2) return { error: 'No hay mensajes programados.' };
  var v = sh.getRange(2, 1, n - 1, WAPROG_CAB_.length).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === String(id)) {
    if (v[i][9] !== 'pendiente') return { error: 'Ese mensaje ya está ' + v[i][9] + '.' };
    sh.getRange(i + 2, 10).setValue('cancelado'); progExtra_(id); progProximo_(); return { ok: true, cancelado: v[i][3] || v[i][4] };
  }
  return { error: 'No encontré ese mensaje programado.' };
}

/* Qué pasó con un mensaje programado, por su id o el nombre de su encargo (el más reciente). La fila no se borra. Lo que vuelve es
   público (issue «para-alma»): solo una frase de esta lista, nunca a quién, ni el tema, ni el texto, ni el error tal cual.
   Decisión 225 (docs/decisiones/225-encargo-preparado-y-laminas.md) */
var PROG_ESTADO_ = { pendiente: 'todavía no sale', enviando: 'está saliendo o se cortó a la mitad', cancelado: 'se canceló antes de salir', respondio: 'salió completo y ya respondió', espera: 'salió la plantilla; el texto espera su respuesta',
  fallo: 'salió, pero WhatsApp no lo entregó', entregado: 'salió completo y le llegó; todavía no responde', leido: 'salió completo y lo leyó; todavía no responde', salio: 'salió completo; WhatsApp todavía no confirma que llegó' };
function progEstado_(q) {
  var sh = hojaWaProg_(), n = sh.getLastRow(), r = n < 2 || !q ? null : sh.getRange(2, 1, n - 1, WAPROG_CAB_.length).getValues().filter(function (v) { return String(v[0]) === q || String(v[13]) === q; }).pop();
  if (!r) return { ok: false, error: 'no encontré ese encargo entre los mensajes programados' };
  var e = String(r[9]), m = String(r[10]), t = e === 'enviado' ? PROG_ESTADO_[waLlegada_(String(r[4]), new Date(r[11]).getTime())] : PROG_ESTADO_[e];
  if (e === 'error') t = 'falló: ' + (/plantilla/i.test(m) ? 'la plantilla no se pudo usar' : /n[uú]mero/i.test(m) ? 'el número no sirve' : /24 h/.test(m) ? 'pasaron las 24 h para escribirle' : /meta|whatsapp/i.test(m) ? 'WhatsApp lo rechazó' : 'por otra causa') + '. El detalle está en el chat de Juan';
  return t ? { ok: true, texto: t } : { ok: false, error: 'ese encargo no tiene un estado que conozca' };
}

/* Lo que acompaña a un encargo preparado { objetivo, laminas }; se lee una vez y se borra.
   Decisión 225 (docs/decisiones/225-encargo-preparado-y-laminas.md) */
function progExtra_(id) {
  var p = PropertiesService.getScriptProperties(), k = 'PROG_X_' + id, j = null;
  try { j = JSON.parse(p.getProperty(k) || 'null'); } catch (e) {}
  if (j) p.deleteProperty(k);
  return j || {};
}

/* Guarda cuándo vence el próximo, para no leer la hoja cada minuto si no hay nada. */
function progProximo_() {
  var sh = hojaWaProg_(), n = sh.getLastRow(), prox = 0;
  if (n >= 2) sh.getRange(2, 7, n - 1, 4).getValues().forEach(function (v) { if (v[3] === 'pendiente') { var t = new Date(v[0]).getTime(); if (t && (!prox || t < prox)) prox = t; } });
  PropertiesService.getScriptProperties().setProperty('PROG_PROX', String(prox));
}

/* procesarCola (cada minuto) */
function progProcesar_() {
  var prox = Number(PropertiesService.getScriptProperties().getProperty('PROG_PROX') || 0);
  if (!prox || prox > Date.now()) return;
  var soltar = candadoTomar_(5000); if (!soltar) return;
  try {
    var sh = hojaWaProg_(), n = sh.getLastRow(); if (n < 2) return;
    var v = sh.getRange(2, 1, n - 1, WAPROG_CAB_.length).getValues();
    v.forEach(function (r, i) {
      if (r[9] !== 'pendiente' || new Date(r[6]).getTime() > Date.now()) return;
      sh.getRange(i + 2, 10).setValue('enviando');
      var adm = r[2] ? adminPorEmail_(String(r[2])) : null, res;
      try {
        var x = progExtra_(String(r[0]));
        res = r[8] === 'personal' ? personalEnviar_(adm, String(r[3]), String(r[4]), String(r[5]), x.objetivo || '', '', '', x.laminas ? { laminas: x.laminas } : null)
          : waEnviarAlguien_(String(r[4]), String(r[5]), { nombre: String(r[3]), de: (adm && adm.nombre) || 'Spacio AM' });
      } catch (e) { res = { ok: false, error: String(e) }; }
      var txt = res.ok ? (/^(plantilla|guardado)$/.test(res.modo) ? 'enviado · primer contacto (el mensaje sale cuando responda)' : 'enviado') : ('error · ' + (res.error || ''));
      sh.getRange(i + 2, 10, 1, 3).setValues(celdaSegura_([[res.ok ? 'enviado' : 'error', txt.slice(0, 400), new Date().toISOString()]]));
      var quien = r[3] || ('+' + r[4]);
      if (adm) {
        var aviso = res.ok ? 'Mensaje programado enviado a ' + quien + (/^(plantilla|guardado)$/.test(res.modo) ? ' (no había escrito en 24 h: le salió el primer contacto y el mensaje sale cuando responda).' : '.') : 'No pude enviar el mensaje programado a ' + quien + ': ' + (res.error || 'error') ;
        try { opGuardar_(adm, 'alma', 'whatsapp', aviso, [{ tipo: 'programado', resumen: (res.ok ? 'Programado enviado · ' : 'Programado falló · ') + quien, error: res.ok ? '' : (res.error || 'error') }], r[12] ? { tema: String(r[12]) } : null); } catch (e) {}
        var enPend = pendAvisar_(adm, aviso, { origen: 'programado', tipo: res.ok ? 'hecho' : 'atencion', push: !res.ok });   // al principal: a Pendientes
        if (!enPend && !res.ok && adm.tels && adm.tels[0]) { try { waEnviar_(adm.tels[0], aviso); } catch (e) {} }
      }
    });
  } finally { try { progProximo_(); } catch (e) {} soltar(); }
}
