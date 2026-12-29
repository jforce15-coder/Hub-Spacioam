/* ═══ PROMESAS AL HUÉSPED ═════════════════════════════════════════════════════════════════════
   Cuando ALMA le promete algo a un huésped («el equipo te escribe por WhatsApp», «lo confirmo con el equipo»), por chat,
   WhatsApp o llamada, queda una fila en ALMA_PROMESAS y el Hub la muestra en la conversación.
   Estados (docs/GLOSARIO.md, «Promesa al huésped»):
   · abierta: todavía se puede cumplir y no ha vencido.
   · cumplida: alguien la cumplió. Se cierra sola si el equipo le escribe desde el Hub, si la conversación queda resuelta
     o si la conversación (Hospitable y WhatsApp, también lo que el equipo contestó directo allí) muestra que ya se dio lo
     prometido: el código, el WiFi, la dirección, la factura, la respuesta… (promEvidencia_). Guarda la evidencia.
   · ya no aplica: dejó de tener sentido (la estadía terminó y era para la estadía, la reserva se canceló, la consulta era
     para una fecha que ya pasó, era repetida de otra, o era una conversación interna del equipo). Guarda el motivo.
     Solo la factura sigue importando después de la salida (Juan, 9-dic-2026). Una promesa sin estadía que la
     sostenga (WhatsApp, llamada, sin fechas) que no es factura deja de aplicar a los PROM_SIN_ESTADIA_DIAS_ días.
   · vencida: pasó su plazo, sigue teniendo sentido y nadie la cumplió. Solo «abierta» y «vencida» se muestran y se
     recuerdan al equipo.
   Por qué (Juan, 6-nov-2026: «se acumulan sin sentido»): del 26-oct al 4-nov, 95 de 147 vencieron sin marca porque el
   equipo contesta directo en Hospitable o WhatsApp y nada las cerraba.
   Hooks: log_ (texto), vozPostCall_ (llamadas), hubResponder_ / hubResponderWa_ (cumplir), procesarCola (repaso). */
var PROM_CAB_ = ['id', 'creada', 'conv_id', 'huesped', 'propiedad', 'canal', 'que', 'vence', 'estado', 'origen', 'texto', 'avisos', 'cerrada_por', 'cerrada_ts', 'tipo', 'motivo', 'evidencia', 'revisada', 'dueno', 'escalada'];   // dueno y escalada: promesadueno.js (12-dic-2026)
var PROM_RX_ = /(te (escrib|contact|llam|confirm|avis|envi|mand|respond|comparto|paso)|le (escrib|contact|llam|confirm|avis)|(el|nuestro|alguien del) equipo (te|le|lo|se|va)|lo (confirmo|reviso|consulto|verifico|reviso) con|lo (dejo|dejamos) anotado|te (lo )?(hago|haremos|hacemos) saber|te (escribimos|enviamos|confirmamos|avisamos|llamamos)|por (whatsapp|aquí mismo|este (chat|medio))[^.]{0,40}(te|le) |we('ll| will) (get back|contact|send|write|confirm|let you know)|someone (will|from our team)|our team will)/i;
var PROM_NO_APLICA_ = 'ya no aplica';
var PROM_REPASO_MIN_ = 30;   // cada conversación con promesas vivas se vuelve a mirar a lo mucho cada 30 min
var PROM_REPASO_MAX_ = 8;    // conversaciones por pasada (cada una puede leer su hilo de Hospitable)

/* Tipo de promesa (clasificador barato, sin IA): decide qué evidencia la cumple y si sobrevive a la salida. El orden importa
   («Enviar la factura al número…» es factura; «Validar si las llaves fueron encontradas» es un objeto olvidado). */
var PROM_TIPOS_ = [
  ['confirmacion', /pol[ií]tica de (cancel|reembols)|\bes reembolsable|no reembolsable/i],   // preguntar la política no es devolver dinero (25-nov, vigencia.js)
  ['factura', /factur|invoice|\bfel\b|proforma/i],
  ['dinero', /reembols|devoluci[oó]n|refund|dep[oó]sito|multa|garant[ií]a/i],
  ['olvidado', /olvid|encontr|apareci|perdi[oó]|biblia|objeto|bolsa con|forgot|lost|left behind/i],
  /* Algo que hay que arreglar durante la estadía (Juan, 9-dic-2026: «alguna reparación»). Antes del WiFi y del acceso: «el técnico
     revisa el internet» es una reparación. «arreglar» solo con algo de la casa: «arreglar la entrada» de la llegada no lo es. */
  ['reparacion', /repar|t[eé]cnico|plomer|electricist|fuga|goter|no (funciona|sirve|enciende|prende|calienta|enfr[ií]a)|da[ñn]ad|\brot[oa]s?\b|aire acondicionado|calentador|agua caliente|mantenimiento|arregl\w* (el|la|los|las) (aire|ducha|calentador|lavadora|refri|estufa|tele|televisi|ventilador|luz|l[aá]mpara|inodoro|lavamanos|grifo|chorro|puerta del ba)/i],
  ['wifi', /wi-?fi|router|internet|netflix/i],
  ['acceso', /c[oó]digo|cerradura|\bpin\b|acceso|ingres|entrada|informaci[oó]n de (llegada|check)/i],
  ['direccion', /direcci[oó]n|ubicaci[oó]n|c[oó]mo llegar|indicaciones|address|location/i],
  ['insumo', /toalla|s[aá]bana|edred[oó]n|duvet|almohad|secador|percha|\bbote\b|basura|papel|jab[oó]n|llevar|reponer/i]
];
/* Lo único que sigue teniendo sentido después del checkout: la factura (Juan, 9-dic-2026: «dejemos únicamente el tema de las
   facturas que tenemos pendientes de enviar… si no se cumplió esa promesa durante la estadía y ya hicieron checkout, la promesa
   se debe eliminar»). El reembolso, el depósito y el objeto olvidado dejaron de sobrevivir a la salida.
   Decisión 024 (docs/decisiones/024-promesas-solo-factura-despues.md) */
var PROM_DESPUES_ = { factura: 1 };
var PROM_SIN_ESTADIA_DIAS_ = 3;   // sin fechas de estadía (WhatsApp, llamada), lo que no es factura deja de aplicar a los 3 días
/* El tipo dicho en palabras, para repasarlas (Juan, 2-dic-2026: «saber exactamente qué tipo de promesa es»). Una sola función:
   la voz, el tablero, La lista, la tarjeta y la bandeja lo toman de aquí. Recibe la fila (usa su tipo o lo saca de «que») o el tipo. */
var PROM_TIPO_NOMBRE_ = { acceso: 'Acceso', wifi: 'WiFi', direccion: 'Dirección', factura: 'Factura', dinero: 'Dinero', olvidado: 'Objeto olvidado', reparacion: 'Reparación', insumo: 'Insumo', confirmacion: 'Confirmación' };
function promTipoNombre_(f) {
  var t = f && typeof f === 'object' ? (f.tipo || promTipo_(f.que)) : String(f || '');
  return PROM_TIPO_NOMBRE_[t] || PROM_TIPO_NOMBRE_.confirmacion;
}
/* La clase: el grupo en que Juan las ve (9-dic-2026: «clasificar las promesas para saber qué tipo de promesas hay: de facturas,
   de información…»). Factura (lo que queda después de la salida) · Estadía (lo que necesitan mientras están: una reparación,
   un insumo, algo que pidieron) · Información (acceso, WiFi, dirección, una respuesta) · Dinero (reembolso o depósito).
   Una sola función: el tablero las cuenta por clase y La lista, la tarjeta y la voz dicen «Clase · tipo» (promEtiqueta_). */
var PROM_CLASE_ = { factura: 'factura', reparacion: 'estadia', insumo: 'estadia', olvidado: 'estadia', acceso: 'informacion', wifi: 'informacion', direccion: 'informacion', confirmacion: 'informacion', dinero: 'dinero' };
var PROM_CLASE_NOMBRE_ = { factura: 'Factura', estadia: 'Estadía', informacion: 'Información', dinero: 'Dinero' };
function promClase_(f) {
  var t = f && typeof f === 'object' ? (f.tipo || promTipo_(f.que)) : String(f || '');
  return PROM_CLASE_[t] || 'informacion';
}
function promClaseNombre_(f) { return PROM_CLASE_NOMBRE_[promClase_(f)]; }
/* «Información · WiFi», «Estadía · Reparación»; si la clase y el tipo se llaman igual, una vez («Factura»). */
function promEtiqueta_(f) { var c = promClaseNombre_(f), t = promTipoNombre_(f); return c === t ? c : c + ' · ' + t; }
/* Sin estadía que la sostenga (WhatsApp, llamada o sin fechas), lo que no es factura deja de aplicar a los
   PROM_SIN_ESTADIA_DIAS_ días: antes nunca se cerraba (Juan, 9-dic-2026). → motivo o ''. La usan promNoAplica_ y vigente_. */
function promSinEstadiaVieja_(tipo, creadaMs, conv, ahora) {
  /* Solo las conversaciones que no son de una reserva o consulta: si la reserva no se pudo leer, no se adivina. */
  if (PROM_DESPUES_[tipo] || !creadaMs || (conv && !/^(wa|llamada|op|mail):/.test(String(conv)))) return '';
  return (ahora || Date.now()) - creadaMs > PROM_SIN_ESTADIA_DIAS_ * 86400000 ? 'no tiene una estadía que la sostenga y pasaron ' + PROM_SIN_ESTADIA_DIAS_ + ' días' : '';
}
/* Una consulta que no se volvió reserva (si se volvió, preContexto_ ya da la reserva): lo que no es factura deja de aplicar a
   los PROM_SIN_ESTADIA_DIAS_ días (9-dic-2026: 23 seguían vivas, algunas de hace más de una semana). → motivo o ''. */
function promConsultaVieja_(tipo, creadaMs, res, ahora) {
  if (PROM_DESPUES_[tipo] || !creadaMs || !res || res.tipo !== 'consulta') return '';
  return (ahora || Date.now()) - creadaMs > PROM_SIN_ESTADIA_DIAS_ * 86400000 ? 'la consulta no se volvió reserva en ' + PROM_SIN_ESTADIA_DIAS_ + ' días' : '';
}
function promTipo_(que) {
  var t = String(que || '');
  for (var i = 0; i < PROM_TIPOS_.length; i++) if (PROM_TIPOS_[i][1].test(t)) return PROM_TIPOS_[i][0];
  return 'confirmacion';
}

/* Palabras con contenido de lo prometido («si hay televisión en la habitación» → telev, habit), para reconocer la respuesta
   y las repetidas. Se comparan por sus 5 primeras letras (televisión / televisores). */
var PROM_VACIAS_ = ' confirmar confirma confirmo confirmacion equipo escribir escribira escribiran escribe respuesta respuestas responder huesped cliente revisar revisara revisa consultar consulta enviar envia avisar avisara plataforma cuando sobre para con mensaje tiene tienen hay puede pueden posible posibilidad detalles detalle informacion comunicar resultado resultados manana temprano hoy mismo todos todas este esta estos estas cual cuales donde como luego pasar paso solicitud tema dato datos opciones disponible disponibilidad confirme confirmen tenga tengan una uno unos unas los las del que por mas muy ver hacer queda quedara saber caso chat whatsapp llamada entre desde hasta despues antes ';
function promClaves_(t) {
  var s = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\ba\/?c\b/g, 'aire acondicionado').replace(/[^a-z0-9ñ ]/g, ' ');   // «ninguno tiene AC» contesta «si tienen aire acondicionado»
  var vis = {}, out = [];
  s.split(/\s+/).forEach(function (w) {
    if (w.length < 4 || /^\d+$/.test(w) || PROM_VACIAS_.indexOf(' ' + w + ' ') >= 0) return;
    var k = w.slice(0, 5); if (!vis[k]) { vis[k] = 1; out.push(k); }
  });
  return out;
}
function promComparten_(a, b) { return a.some(function (k) { return b.indexOf(k) >= 0; }); }

/* «Te enviamos el acceso cuando confirmes la reserva» no es una promesa: depende del huésped y sale solo por la plataforma
   (22-dic-2026: dos consultas quedaron como vencidas sin que nadie debiera nada). */
var PROM_AL_RESERVAR_RX_ = /(una vez|cuando|en cuanto|al|tras|despu[eé]s de|si)\b[^.]{0,40}(confirm|reserv)/i;
function promAlReservar_(que) { return promTipo_(que) === 'acceso' && PROM_AL_RESERVAR_RX_.test(String(que || '')); }

/* Un mensaje que solo vuelve a prometer («lo confirmo con el equipo», «queda anotado») no es la respuesta.
   Mejor dejarla abierta que cerrarla por un «queda anotado»: ante la duda, el mensaje cuenta como otra promesa. */
var PROM_REPITE_RX_ = /(lo (confirmo|reviso|consulto|verifico|comparto|dejo|paso)|los dejo|ya les aviso|queda anotado|\banoto\b|pendiente de confirm|en cuanto|apenas (tenga|tengamos|el equipo)|el equipo (revisa|ya est|est[aá] (revisando|viendo|buscando)|lo coordina|responda|te |le |se )|te (escrib|confirm|avis|contact)|esperemos|estamos (revisando|esperando|viendo)|tiene que confirmar|en revisi[oó]n|esperando (la )?respuesta|we('ll| will)|as soon as|let you know|get back to you)/i;
/* Evidencia en lo que enviamos (ALMA, el equipo o un automático de Hospitable), por tipo. */
var PROM_EVID_ = {
  acceso: /((c[oó]digo|code|clave|pin|contrase[ñn]a|cerradura|lock|acceso|access)[^\n]{0,60}\d{4,8})|(\d{4,8}[^\n]{0,20}(#|c[oó]digo|code))|(hola\.spacioam\.com[\s\S]{0,400}(acceso|ingreso|instruc|llegada|access|check.?in))|((acceso|ingreso|instruc|llegada|access|check.?in)[\s\S]{0,400}hola\.spacioam\.com)/i,
  wifi: /wi-?fi|router|internet|\bred\b|network|contrase[ñn]a|password|netflix/i,
  direccion: /maps\.|waze|goo\.gl|direcci[oó]n|address|ubicaci[oó]n|hola\.spacioam\.com/i,
  factura: /(factura|invoice|\bfel\b)[^.\n]{0,80}(adjunt|te (la )?(envi|mand)[eéoa]|enviamos|enviada|ya (est[aá]|sali|qued)|emitid|attached|sent)|(adjunt|aqu[ií] (est[aá]|va|te (dejo|env))|te (la )?(envi|mand)(é|e|amos)|enviamos|emitimos|attached|here is)[^.\n]{0,80}(factura|invoice|\bfel\b)/i,
  dinero: /(reembols|devoluci|devolv|refund|dep[oó]sit|transfer|multa)[\s\S]{0,200}(realiz|hech|envi|procesad|list[oa]|acredit|done|sent|processed|complet)|(realiz|hech|envi|procesad|list[oa]|acredit|done|sent|processed|complet)[\s\S]{0,200}(reembols|devoluci|devolv|refund|dep[oó]sit|transfer|multa)/i,
  olvidado: /encontr|apareci|guardad|found|no (lo|la|los|las) (hall|vimos|tenemos)/i
};
/* Lo que dice el huésped después: ya entró (acceso), ya le llegó / ya quedó (cumplida) o ya no hace falta (ya no aplica). */
var PROM_ENTRO_RX_ = /ya (entr|ingres|estamos (aden|den)tro|estoy (aden|den)tro|pudimos (entrar|ingresar)|abri[oó]|hicimos (el )?check)|we('re| are) (in|inside)|got in|(we|i)('ve| have) (arrived and|checked in)|ya llegamos al (apartamento|depa)/i;
var PROM_LISTO_RX_ = /ya (me|nos) (lleg[oó]|lo (mandaron|enviaron))|ya (lo|la) (tengo|tenemos|encontr|recib)|ya (funciona|qued[oó]|se resolvi[oó]|est[aá] (resuelto|listo))|all (good|set|sorted)|got it,? thanks/i;
var PROM_YA_NO_RX_ = /ya no (es necesario|hace falta|lo necesit|la necesit|importa)|no (te|se) preocupe|never ?mind|no longer need|ya no (vamos|voy) a/i;
/* Lo que era para el día de llegada (early check-in, guardar maletas, recibirlo): pasada la llegada, ya no aplica. */
var PROM_LLEGADA_RX_ = /early|antes de las 15|(tu|su) llegada|maletas|recibir (al|a la|el|la|lo|la)|cuando llegue|ingreso a las|check-?in/i;
var PROM_CANCELADA_RX_ = /cancel|declin|denied|not_accepted|expired|withdrawn|rechaz/i;

function hojaProm_() {
  var sh = hojaCrear_('ALMA_PROMESAS', PROM_CAB_);
  if (sh.getLastColumn() < PROM_CAB_.length) sh.getRange(1, 1, 1, PROM_CAB_.length).setValues([PROM_CAB_]);   // columnas nuevas de la hoja vieja
  return sh;
}

function promFilas_() {
  var sh = hojaProm_(), n = sh.getLastRow(); if (n < 2) return { sh: sh, filas: [] };
  var v = sh.getRange(2, 1, n - 1, PROM_CAB_.length).getValues();
  return { sh: sh, filas: v.map(function (r, i) { var o = { fila: i + 2 }; PROM_CAB_.forEach(function (k, j) { o[k] = r[j] instanceof Date ? r[j].toISOString() : String(r[j] == null ? '' : r[j]); }); return o; }) };
}
function promViva_(f) { return f.estado === 'abierta' || f.estado === 'vencida'; }
function promTs_(x) { var t = Date.parse(String(x || '')); return isNaN(t) ? 0 : t; }
/* La evidencia se guarda sin códigos ni números largos: basta saber cuándo y qué mensaje fue. */
function promSinNumeros_(t) { return String(t || '').replace(/\s+/g, ' ').replace(/\d{4,}/g, function (m) { return new Array(m.length + 1).join('•'); }).slice(0, 200); }

/* Cierra (o marca) una fila y guarda por qué. f se actualiza en memoria para lo que sigue en la misma pasada. */
function promCerrar_(sh, f, estado, motivo, evidencia, quien) {
  var ts = new Date().toISOString(), cierra = estado !== 'abierta' && estado !== 'vencida';
  f.estado = estado; f.tipo = f.tipo || promTipo_(f.que); f.motivo = String(motivo || '').slice(0, 200); f.evidencia = String(evidencia || '').slice(0, 300); f.revisada = ts;
  if (cierra) { f.cerrada_por = String(quien || 'Alma (repaso)').slice(0, 80); f.cerrada_ts = ts; }
  sh.getRange(f.fila, PROM_CAB_.indexOf('estado') + 1).setValue(estado);
  var i0 = PROM_CAB_.indexOf('cerrada_por'), filaV = [f.cerrada_por || '', f.cerrada_ts || '', f.tipo, f.motivo, f.evidencia, f.revisada];
  sh.getRange(f.fila, i0 + 1, 1, filaV.length).setValues(celdaSegura_([filaV], true));   // de cerrada_por a revisada (dueno y escalada van aparte)
}
/* La bandeja (ALMA_INBOX) muestra la última promesa viva de la conversación o, si no queda ninguna, cómo cerró. */
function promInboxSync_(convId, filas) {
  var mias = filas.filter(function (x) { return x.conv_id === convId; }), vivas = mias.filter(promViva_);
  var f = vivas.length ? vivas[vivas.length - 1] : mias[mias.length - 1]; if (!f) return;
  try { inboxUpsert_(convId, vivas.length ? { promesa: f.que, promesa_vence: f.vence, promesa_id: f.id, promesa_estado: f.estado } : { promesa_estado: f.estado }); } catch (e) {}
}

/* Conversación del equipo (Juan o un administrador): no es una promesa a un huésped; lo suyo va a Pendientes. */
function promEsInterna_(c) {
  c = c || {}; var id = String(c.conv_id || c.resId || '');
  if (/^equipo\b/i.test(String(c.huesped || '')) || /llamada del equipo/i.test(String(c.propiedad || ''))) return true;
  if (!/^wa:/.test(id)) return false;
  try { return typeof adminPorTel_ === 'function' && !!adminPorTel_(id.slice(3)); } catch (e) { return false; }
}

/* ¿El texto promete un contacto o acción futura del equipo? Filtro barato (regex) y luego confirmación con el modelo pequeño. */
function promesaDetectar_(texto, contexto) { return promesaDetectarDetalle_(texto, contexto).p; }
/* { p } si promete; { no: true } si el modelo dijo que no; { error } si no se pudo saber (sin respuesta o sin JSON). */
function promesaDetectarDetalle_(texto, contexto) {
  texto = String(texto || ''); if (!PROM_RX_.test(texto)) return { p: null, no: true };
  var sys = 'Analizas un mensaje que ALMA (asistente de Spacio AM, alojamientos) le dijo a un huésped o contacto. Decide si ALMA PROMETIÓ una acción futura del equipo o un contacto posterior ' +
    '(escribirle, llamarle, confirmarle algo, enviarle algo, revisar algo y avisarle). No es promesa: dar información, pedir un dato, decir que algo llega automáticamente por la plataforma, ' +
    'o recordar algo ya enviado. Devuelve SOLO JSON: {"promesa":true|false,"que":"qué se prometió, en una frase corta en español","canal":"whatsapp|plataforma|llamada|correo|sin_definir","horas":número de horas en que debería cumplirse (usa 1 si dice «en unos minutos», 2 si no dice plazo, 24 si dice «mañana»)}';
  var r = '';
  try { r = String(claude_(CFG.MODELO_CLASIFICADOR, 200, sys, (contexto ? 'CONTEXTO: ' + String(contexto).slice(0, 600) + '\n\n' : '') + 'MENSAJE DE ALMA:\n' + texto.slice(0, 2500), 0) || ''); } catch (e) { console.error('promesaDetectar_: ' + e); return { p: null, error: String(e) }; }
  var m = r.match(/\{[\s\S]*\}/); if (!m) return { p: null, error: 'sin JSON' };
  try { var j = JSON.parse(m[0]); return j && j.promesa ? { p: { que: String(j.que || '').slice(0, 300), canal: String(j.canal || 'sin_definir'), horas: Math.max(0.25, Math.min(72, Number(j.horas) || 2)) } } : { p: null, no: true }; } catch (e) { return { p: null, error: 'JSON inválido' }; }
}

/* La misma promesa ya está viva en esa conversación (mismo tipo y el mismo tema): cuenta una sola vez. */
function promRepetidaDe_(convId, tipo, que, filas, antesDe) {
  var cl = promClaves_(que);
  return filas.filter(function (q) {
    if (q.conv_id !== convId || (antesDe && promTs_(q.creada) >= antesDe) || /^repetida/.test(q.motivo || '')) return false;
    var viva = promViva_(q) || (antesDe && promTs_(q.cerrada_ts) > antesDe);   // seguía viva cuando se hizo la nueva
    if (!viva || (q.tipo || promTipo_(q.que)) !== tipo) return false;
    var cq = promClaves_(q.que);
    return !cl.length || !cq.length || promComparten_(cl, cq);
  })[0] || null;
}

/* ═══ Dueño y plazo de cada promesa (Juan, 12-dic-2026; Decisión 050 (docs/decisiones/050-promesas-con-dueno.md)) ═══════════════════════════════════════════════════
   Los pone el código, nunca el modelo: «en unos minutos» o «mañana» no cambian a quién le toca ni cuándo. Sin dueño no hay
   promesa, y sin promesa la frase no sale (promesaAsegurar_). Lo que pasa cuando vence: promesadueno.js. */
var PROMD_PLAZO_MIN_ = 30;           // minutos para cumplir una promesa (PROM_PLAZO_MIN en Propiedades del script)
var PROMD_PLAZO_URGENTE_MIN_ = 15;   // si el huésped llega hoy o es una consulta para hoy o mañana (PROM_PLAZO_URGENTE_MIN)
function promdNum_(k, def) { var x = null; try { x = PropertiesService.getScriptProperties().getProperty(k); } catch (e) {} var v = Number(x); return x === null || x === '' || isNaN(v) || v < 0 ? def : v; }
function promdDia_(ms) { try { return Utilities.formatDate(new Date(ms), CFG.TZ || 'America/Guatemala', 'yyyy-MM-dd'); } catch (e) { return new Date(ms - 6 * 3600000).toISOString().slice(0, 10); } }   // Guatemala: UTC-6
function promdDiaMas_(dia, n) { var t = Date.parse(String(dia) + 'T12:00:00Z'); return isNaN(t) ? '' : new Date(t + n * 86400000).toISOString().slice(0, 10); }
/* ── 1. Dueño y plazo ── */
/* La reserva sin ir a internet: lo que trae el contexto del mensaje o, si no, la bandeja. → { hoy, checkin, checkout, tipo } */
function promReservaRapida_(convId, c, ahora) {
  c = c || {}; convId = String(convId || '');
  var ci = String(c.checkin || '').slice(0, 10), co = String(c.checkout || '').slice(0, 10), tipo = /^inq:/.test(convId) || c.consulta ? 'consulta' : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ci)) { ci = ''; try { var b = promInboxFechas_()[convId]; if (b) { ci = b.checkin || ''; co = co || b.checkout || ''; tipo = tipo || b.tipo || ''; } } catch (e) {} }
  return { hoy: promdDia_(ahora || Date.now()), checkin: ci, checkout: co, tipo: tipo };
}
/* Minutos para cumplirla. Lo pone el código, nunca el modelo: «en unos minutos» o «mañana» no cambian a quién le toca. */
function promPlazoMin_(res, ahora) {
  res = res || {}; var hoy = res.hoy || promdDia_(ahora || Date.now());
  var urg = promdNum_('PROM_PLAZO_URGENTE_MIN', PROMD_PLAZO_URGENTE_MIN_), normal = promdNum_('PROM_PLAZO_MIN', PROMD_PLAZO_MIN_);
  if (res.checkin && res.checkin === hoy) return urg;                                                         // llega hoy
  if (res.tipo === 'consulta' && res.checkin && res.checkin <= promdDiaMas_(hoy, 1)) return urg;               // consulta para hoy o mañana: una venta
  return normal;
}
/* Quién responde por ella: quien está de turno (y puede ver esa conversación) o, si no hay nadie, el administrador
   principal. '' si no hay a nadie: entonces no hay promesa. */
function promDueno_(convId) {
  try {
    var t = (deTurno_() || []).filter(function (p) { return p && p.nombre && (typeof privadoPuedeVer_ !== 'function' || privadoPuedeVer_(p, convId)); })[0];
    if (t) return String(t.nombre).trim().slice(0, 60);
  } catch (e) { console.error('promDueno_ turno: ' + e); }
  try { var j = chatPrincipal_(); if (j) return String(j.nombre || j.email || 'Juan').trim().slice(0, 60); } catch (e) {}
  return '';
}
/* Registra la promesa (una por conversación y tema), la marca en el inbox y abre la decisión del equipo. */
function promesaRegistrar_(c, texto, origen, pYa) {
  c = c || {}; var convId = String(c.resId || c.conv_id || ''); if (!convId || /^op:/.test(convId)) return null;
  if (promEsInterna_({ conv_id: convId, huesped: c.huesped, propiedad: c.propiedad })) return null;
  var p = pYa || promesaDetectar_(texto, c.texto || c.pregunta || ''); if (!p || promAlReservar_(p.que)) return null;
  /* Dueño y plazo los pone el código, no el modelo (promesadueno.js, Decisión 050): sin dueño no hay promesa y la frase no sale. */
  var ahora = Date.now(), dueno = promDueno_(convId), plazoMin = promPlazoMin_(promReservaRapida_(convId, c, ahora), ahora);
  if (!dueno) { console.error('promesaRegistrar_: sin dueño posible · ' + convId); return null; }
  var soltar = candadoTomar_(10000) || function () {};   // dentro de la cola el candado ya es de esta ejecución: no se toma ni se suelta aquí (candado.js)
  try {
    var d = promFilas_(), tipo = promTipo_(p.que);
    /* Ya hay una abierta en esta conversación de hace menos de 30 min: esa es la del equipo (cuenta una vez). */
    var reciente = d.filas.filter(function (f) { return f.conv_id === convId && f.estado === 'abierta' && ahora - promTs_(f.creada) < 30 * 60000; })[0];
    if (reciente) return { id: reciente.id, que: reciente.que, vence: reciente.vence, repetida: true };
    var ya = promRepetidaDe_(convId, tipo, p.que, d.filas, 0);
    if (ya) return { id: ya.id, que: ya.que, vence: ya.vence, repetida: true };
    var vence = new Date(ahora + plazoMin * 60000).toISOString(), id = 'pr' + ahora + Math.floor(Math.random() * 1000);
    var nueva = { id: id, creada: new Date(ahora).toISOString(), conv_id: convId, huesped: c.huesped || '', propiedad: c.propiedad || '', canal: p.canal, que: p.que, vence: vence,
      estado: 'abierta', origen: origen || 'texto', texto: String(texto).slice(0, 1500), avisos: 1, tipo: tipo, dueno: dueno };
    d.sh.appendRow(celdaSegura_(PROM_CAB_.map(function (k) { return nueva[k] === undefined ? '' : nueva[k]; })));
    try { inboxUpsert_(convId, { promesa: p.que, promesa_vence: vence, promesa_id: id, promesa_estado: 'abierta' }); } catch (e) {}
    try { decisionCrear_(Object.assign({}, c, { resId: convId }), 'promesa', p.que); } catch (e) { console.error('decisionCrear_ promesa: ' + e); }   // opciones A/B/C para el equipo (decisiones.js)
    /* Sin aviso al crearla: si vence sin respuesta, sube sola a Juan como urgencia con una respuesta propuesta (promesadueno.js). */
    return { id: id, que: p.que, vence: vence, dueno: dueno };
  } finally { soltar(); }
}

/* ═══ Toda promesa al huésped tiene dueño (21-nov-2026) ═══════════════════════════════════════════════════════════════
   Alma escribió «el precio exacto lo confirmo con el equipo y te escribimos» y nadie quedó encargado. Antes de que salga
   un mensaje al huésped (enviarPendiente_, la consulta directa): si promete algo, la Promesa al huésped (con su decisión
   para el equipo en Pendientes) se crea ANTES de mandarlo. Si el modelo no contesta, se registra con la frase misma.
   Si no se puede crear, las frases que prometen se quitan y el resto sale; si no queda nada, no sale.
   Devuelve { texto, ok, promesa?, quitada? }. */
function promFrase_(texto) {
  var fr = String(texto || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(function (x) { return PROM_RX_.test(x); })[0] || '';
  return fr.replace(/^[^\p{L}]+/u, '').slice(0, 200);
}
function promesaQuitar_(texto) {
  return String(texto || '').split(/\n\s*\n/).map(function (par) {
    return par.split(/(?<=[.!?])\s+/).filter(function (fr) { return !PROM_RX_.test(fr); }).join(' ').trim();
  }).filter(Boolean).join('\n\n').trim();
}
function promesaAsegurar_(c, texto) {
  c = c || {}; texto = String(texto || '');
  if (!PROM_RX_.test(texto)) return { texto: texto, ok: true };
  var convId = String(c.resId || c.conv_id || '');
  if (convId && promEsInterna_({ conv_id: convId, huesped: c.huesped, propiedad: c.propiedad })) return { texto: texto, ok: true };
  /* Ya subió a Juan una promesa de esta conversación y Alma va a tomar la gestión: no repite «te escribimos» (promesadueno.js).
     Si sin esas frases no queda un mensaje, sale como estaba (mejor eso que el silencio) y la gestión contesta en minutos. */
  if (convId && typeof promdYaSubida_ === 'function' && promdYaSubida_(convId)) {
    var sinRep = promesaQuitar_(texto);
    if (sinRep.replace(/\s+/g, ' ').trim().length >= 20) return { texto: sinRep, ok: true, sin_repetir: true };
  }
  var det = promesaDetectarDetalle_(texto, c.texto || c.pregunta || '');
  if (det.no) return { texto: texto, ok: true };   // el modelo vio que no promete nada
  var p = det.p || { que: promFrase_(texto) || 'responderle lo que quedó pendiente', canal: 'plataforma', horas: 2 };
  if (promAlReservar_(p.que)) return { texto: texto, ok: true };   // sale solo al reservar: la frase es cierta y nadie queda debiendo
  var r = null; try { r = promesaRegistrar_(c, texto, 'texto', p); } catch (e) { console.error('promesaAsegurar_: ' + e); }
  if (r && r.id) return { texto: texto, ok: true, promesa: r };
  console.error('promesaAsegurar_: la promesa no quedó registrada; se quita la frase · ' + convId);
  return { texto: promesaQuitar_(texto), ok: false, quitada: true };
}
/* ═══ Lo que Alma dice del equipo deja una espera (27-dic-2026) ═════════════════════════════════════════════════════════
   «El equipo está en eso» o «el equipo te escribe» salía sin que nadie quedara esperando: el filtro (PROM_RX_) no la conocía, el
   modelo dijo que no era promesa, o se sumó a una que ya había avisado. log_ es la puerta de todo lo que Alma ya mandó: si el texto
   lo dice, queda una espera en la red de avisos (CHICO_ESPERA) que solo cierra una persona, y a los ESPERA_ROJO_SEG avisa «SIN
   ATENDER». Lo decide el código, no el modelo. Si la promesa quedó en ALMA_PROMESAS y sigue sin subir, avisa ella (Decisión 050) y
   no se duplica. Al huésped no le sale nada. Decisión 219 (docs/decisiones/219-lo-que-alma-dice-tiene-una-persona.md) */
var PROM_EQUIPO_RX_ = new RegExp([
  'equipo (ya )?(est[aá] (en eso|en ello|enterado|al tanto|vi[eé]ndolo|revis[aá]ndolo|trabajando)|lo (tiene|est[aá]|revisa|ve)|te (lo )?(escrib|contact|respond|llam|confirm|avis|atiend|ayud)|se (comunic|pondr|pone))',
  '(avis|report|pas|notific|inform)[eé][^.!?\\n]{0,25} (al|a nuestro) equipo', 'puse al equipo', '(en manos|al tanto) del equipo', 'lo (confirmo|reviso|consulto|verifico) con (el|nuestro) equipo',
  'te (escriben|escribir[aá]n|escribimos|escribiremos|contactan|contactar[aá]n|contactamos|contactaremos|responden|responder[aá]n|respondemos|llaman|llamar[aá]n|llamamos|llamaremos|avisamos|avisaremos|confirmamos|confirmaremos)(?! que)(?![\\wáéíóú])',
  'team (is (already )?(on it|aware|checking|looking|working|handling)|already has|has been (notified|alerted|informed)|(member )?(will|\'ll|’ll) (contact|reach|write|message|reply|respond|get back|call|confirm|be in touch|help))', '(the|our) team know\\b', '(alerted|notified|informed) (the|our) team', '(passed|handed) [^.!?\\n]{0,25}to (the|our) team',
  "they(['’]ll| will) (reach|reply|get back|contact|write|message|respond)", "someone (from (the|our) team )?(will|['’]ll) (contact|reach|write|message|reply|respond|get back|call|confirm|be in touch|help)", "(we|I)(['’]ll| will) (get back to you|check with (the|our) team|confirm with (the|our) team)",
  'equipe (j[aá] )?(est[aá] (cuidando|vendo|verificando|ciente)|te (escrev|respond|contat|lig|avis)|vai (te|entrar|responder|escrever|confirmar)|entrar[aá] em contato)', '(avisei|passei para) a (nossa )?equipe', 'te (escrevem|escrevemos|respondem|respondemos|retornamos)\\b'
].join('|'), 'i');
/* Una oferta no es una promesa: «si necesitas algo, el equipo te ayuda». */
var PROM_OFERTA_RX_ = /^[^\wáéíóúñ]*(si|if|cualquier|en caso|should you|whenever|se (voc[eê]|precisar|tiver|quiser)|qualquer|cuando (llegues|quieras|gustes)|for any|any)(?![\wáéíóúñ])/i;
function promEquipo_(texto) { return String(texto || '').split(/[.!?\n]+/).some(function (f) { return PROM_EQUIPO_RX_.test(f) && !PROM_OFERTA_RX_.test(f); }); }
function promesaEspera_(c, texto) {
  c = c || {}; var conv = String(c.espera || c.resId || ''); if (!conv || /^op:/.test(conv) || (c.ruta && c.ruta !== 'huesped') || !promEquipo_(texto)) return false;
  if (promEsInterna_({ conv_id: conv, huesped: c.huesped, propiedad: c.propiedad })) return false;
  var ahora = Date.now(), viva = null;
  try { viva = promFilas_().filas.filter(function (f) { return f.conv_id === conv && f.estado === 'abierta' && f.dueno && !f.escalada && promTs_(f.vence) > ahora; })[0]; } catch (e) { console.error('promesaEspera_: ' + e); }
  /* Una que no nombra tema se cierra con cualquier mensaje, también de Alma (promEvidencia_): esa además espera a una persona. */
  if (viva && promClaves_(viva.que).length) return false;
  return chicoPrometio_(conv, new Date(c.ultimoGuestAt).getTime() || ahora, viva ? promTs_(viva.vence) : 0);
}
/* El mensaje con la promesa no salió: la promesa ya no aplica (el reintento la vuelve a crear). */
function promesaAnular_(id, motivo) {
  if (!id) return false;
  var d = promFilas_(), f = d.filas.filter(function (x) { return x.id === id; })[0]; if (!f || !promViva_(f)) return false;
  promCerrar_(d.sh, f, PROM_NO_APLICA_, motivo || 'el mensaje no salió', '', 'Alma');
  promInboxSync_(f.conv_id, d.filas);
  return true;
}

/* El equipo le escribió a esa conversación desde el Hub (o la marcó resuelta): se cumplen sus promesas vivas. */
function promesasCumplir_(convId, quien, motivo) {
  convId = String(convId || ''); if (!convId) return 0;
  var d = promFilas_(), n = 0;
  d.filas.forEach(function (f) {
    if (f.conv_id !== convId || !promViva_(f)) return;
    promCerrar_(d.sh, f, 'cumplida', motivo === 'resuelta' ? 'la conversación quedó resuelta' : 'el equipo le escribió desde el Hub', '', quien || motivo || 'equipo');
    n++;
  });
  if (n) promInboxSync_(convId, d.filas);
  return n;
}

/* ── Repaso inteligente ── */
/* Lo que pasó en la conversación después de la promesa: ¿se cumplió? → {estado, motivo, evidencia} o null. */
function promEvidencia_(f, hilo, res) {
  var desde = promTs_(f.creada), propia = String(f.texto || '').replace(/\s+/g, ' ').slice(0, 60), tipo = f.tipo || promTipo_(f.que), cl = promClaves_(f.que);
  var despues = (hilo || []).filter(function (m) {
    if (promTs_(m.created) <= desde || !String(m.texto || '').trim()) return false;
    return !(m.tipo !== 'guest' && propia && String(m.texto).replace(/\s+/g, ' ').slice(0, 60) === propia);   // el propio mensaje de la promesa
  });
  var ev = function (m) { return horaParaAlma_(m.created) + ' · ' + (m.tipo === 'guest' ? 'huésped' : m.auto ? 'automático' : 'Spacio AM') + ': ' + promSinNumeros_(m.texto); };
  for (var i = 0; i < despues.length; i++) {
    var m = despues[i], t = String(m.texto);
    if (m.tipo === 'guest') {
      if (tipo === 'acceso' && PROM_ENTRO_RX_.test(t)) return { estado: 'cumplida', motivo: 'el huésped ya entró', evidencia: ev(m) };
      if (PROM_LISTO_RX_.test(t)) return { estado: 'cumplida', motivo: 'el huésped dijo que ya quedó', evidencia: ev(m) };
      if (PROM_YA_NO_RX_.test(t)) return { estado: PROM_NO_APLICA_, motivo: 'el huésped dijo que ya no hace falta', evidencia: ev(m) };
      continue;
    }
    /* Lo enviado por nosotros. Un automático de Hospitable solo cuenta para lo que entrega solo (código, WiFi, dirección). */
    if (m.auto && !/^(acceso|wifi|direccion)$/.test(tipo)) continue;
    var rx = PROM_EVID_[tipo];
    var repite = PROM_RX_.test(t) || PROM_REPITE_RX_.test(t);
    if (tipo === 'acceso' && /wi-?fi|\bred\b|network/i.test(t) && !/c[oó]digo|cerradura|puerta|door|lock/i.test(t)) continue;   // la clave del WiFi no es el acceso
    if (rx && rx.test(t) && (m.auto || !repite || tipo === 'acceso')) return { estado: 'cumplida', motivo: 'se le envió ' + ({ acceso: 'el acceso', wifi: 'el WiFi', direccion: 'la dirección', factura: 'la factura', dinero: 'lo del dinero', olvidado: 'la respuesta del objeto' })[tipo], evidencia: ev(m) };
    if (m.auto || repite) continue;
    /* Confirmaciones e insumos: una respuesta nuestra sobre el mismo tema (o cualquier respuesta, si la promesa no nombra tema). */
    if (!rx || tipo === 'olvidado') {
      var ct = promClaves_(t), iguales = cl.filter(function (k) { return ct.indexOf(k) >= 0; }).length;
      if (!cl.length || iguales >= (cl.length >= 3 ? 2 : 1)) return { estado: 'cumplida', motivo: 'se le respondió', evidencia: ev(m) };
    }
  }
  if (tipo === 'acceso' && res) {
    if (/checked.?in|in_house|hospedad/i.test(res.status || '')) return { estado: 'cumplida', motivo: 'el huésped ya entró (check-in hecho)', evidencia: 'estado de la reserva: ' + res.status };
    /* Solo si se prometió antes de llegar: un «nuevo código» a mitad de la estadía no se cumple porque ya entró. */
    if (res.checkin && res.hoy > res.checkin && String(f.creada).slice(0, 10) <= res.checkin && !PROM_CANCELADA_RX_.test(res.status || '') && res.tipo !== 'consulta') return { estado: 'cumplida', motivo: 'la estadía empezó el ' + res.checkin + ': el huésped ya entró', evidencia: 'check-in ' + res.checkin };
  }
  return null;
}
/* ¿Dejó de tener sentido? → {estado: 'ya no aplica', motivo} o null. */
function promNoAplica_(f, res) {
  if (promEsInterna_(f)) return { estado: PROM_NO_APLICA_, motivo: 'conversación interna del equipo, no es un huésped' };
  if (promAlReservar_(f.que)) return { estado: PROM_NO_APLICA_, motivo: 'el acceso sale solo cuando la reserva se confirma' };
  if (!res) return null;
  var tipo = f.tipo || promTipo_(f.que), despues = !!PROM_DESPUES_[tipo];
  if (PROM_CANCELADA_RX_.test(res.status || '') && !despues) return { estado: PROM_NO_APLICA_, motivo: res.tipo === 'consulta' ? 'la consulta no se convirtió en reserva (' + res.status + ')' : 'la reserva se canceló' };
  if (despues) return null;
  if (res.tipo === 'consulta' && res.checkin && res.hoy > res.checkin) return { estado: PROM_NO_APLICA_, motivo: 'la consulta era para el ' + res.checkin + ' y esa fecha ya pasó' };
  if (res.checkout && res.hoy > res.checkout) return { estado: PROM_NO_APLICA_, motivo: 'la estadía terminó el ' + res.checkout + ' y era para la estadía' };
  if (res.checkin && res.hoy > res.checkin && PROM_LLEGADA_RX_.test(f.que)) return { estado: PROM_NO_APLICA_, motivo: 'era para la llegada del ' + res.checkin + ', que ya pasó' };
  var sin = promSinEstadiaVieja_(tipo, promTs_(f.creada), f.conv_id, res.ahora) || promConsultaVieja_(tipo, promTs_(f.creada), res, res.ahora);
  if (sin) return { estado: PROM_NO_APLICA_, motivo: sin };
  return null;
}
/* Decide el estado de una promesa viva: evidencia → ya no aplica → repetida → vencida (real) → abierta. */
function promEvaluar_(f, filas, hilo, res, ahora) {
  f.tipo = f.tipo || promTipo_(f.que);
  var r = promNoAplica_(f, res);
  if (r && /interna/.test(r.motivo)) return r;
  r = promEvidencia_(f, hilo, res) || r; if (r) return r;
  var q = promRepetidaDe_(f.conv_id, f.tipo, f.que, filas, promTs_(f.creada));
  if (q) return { estado: PROM_NO_APLICA_, motivo: 'repetida: es la misma que ' + q.id };
  /* El acceso se manda antes de llegar (el automático sale el día anterior): antes del check-in todavía no falló. */
  if (f.tipo === 'acceso' && res && res.checkin && res.hoy < res.checkin) return { estado: 'abierta', motivo: '' };
  if (promTs_(f.vence) && promTs_(f.vence) < ahora) return { estado: 'vencida', motivo: 'pasó el plazo y nadie la cumplió' };
  return { estado: 'abierta', motivo: '' };
}
/* Fechas y estado de la reserva o consulta (preContexto_ guarda 6 h en caché). */
function promReserva_(convId, ahora) {
  var hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  if (/^(wa|llamada):/.test(convId)) return { hoy: hoy, ahora: ahora };
  var pre = {}; try { pre = preContexto_(convId) || {}; } catch (e) {}
  /* Sin fechas de Hospitable (9-dic-2026: 47 de 90 promesas vivas no las tenían y nunca se cerraban), las de la bandeja. */
  if (!pre.checkin && !pre.checkout) { var b = promInboxFechas_()[String(convId)]; if (b) pre = Object.assign({}, pre, { checkin: b.checkin, checkout: b.checkout, tipo: pre.tipo || b.tipo }); }
  return { hoy: hoy, ahora: ahora, checkin: String(pre.checkin || '').slice(0, 10), checkout: String(pre.checkout || '').slice(0, 10), status: String(pre.status || ''), tipo: pre.tipo || (/^inq:/.test(convId) ? 'consulta' : '') };
}
/* Fechas de cada conversación según la bandeja (ALMA_INBOX): { conv_id: { checkin, checkout, tipo } }, una lectura por ejecución. */
var PROM_INBOX_FECHAS_ = null;
function promInboxFechas_() {
  if (PROM_INBOX_FECHAS_) return PROM_INBOX_FECHAS_;
  var out = {}, dia = inboxDia_;   // en la zona de la hoja: con CFG.TZ salían un día antes (Código.js · inboxDia_)
  try {
    var sh = ssAlma_().getSheetByName('ALMA_INBOX');
    if (sh && sh.getLastRow() >= 2) {
      var iI = INBOX_CAB_.indexOf('checkin'), iO = INBOX_CAB_.indexOf('checkout'), iT = INBOX_CAB_.indexOf('tipo');
      sh.getRange(2, 1, sh.getLastRow() - 1, INBOX_CAB_.length).getValues().forEach(function (v) {
        var ci = dia(v[iI]), co = dia(v[iO]);
        if (v[0] && (/^\d{4}-\d{2}-\d{2}$/.test(ci) || /^\d{4}-\d{2}-\d{2}$/.test(co))) out[String(v[0])] = { checkin: /^\d{4}/.test(ci) ? ci : '', checkout: /^\d{4}/.test(co) ? co : '', tipo: /consulta|inquiry/i.test(String(v[iT])) ? 'consulta' : '' };
      });
    }
  } catch (e) { console.error('promInboxFechas_: ' + e); }
  return (PROM_INBOX_FECHAS_ = out);
}
/* El hilo de la conversación. 14-nov (ahorro del cupo, cupo.js): si la bandeja dice que no se movió desde el último repaso
   de sus promesas (con 10 min de margen), se usa la última copia de Hospitable (hiloGuardado_) sin ir a internet; las
   vencidas se repasan cada 30 min y casi nunca cambian. Con cualquier mensaje nuevo, o sin copia, se lee como siempre.
   CUPO_AHORRO = 0 lo apaga. */
function promHilo_(convId, revisadaMs, actividadMs) {
  try {
    var sinCambios = revisadaMs > 0 && actividadMs > 0 && actividadMs < revisadaMs - PROM_MARGEN_MS_;
    if (sinCambios && typeof hiloGuardado_ === 'function' && (typeof cupoAhorro_ !== 'function' || cupoAhorro_())) {
      var g = hiloGuardado_(convId); if (g && g.code === 200) return g.hilo || [];
    }
    var h = hiloConv_(convId); return h && h.code === 200 ? (h.hilo || []) : null;
  } catch (e) { console.error('promHilo_: ' + e); return null; }
}
var PROM_MARGEN_MS_ = 10 * 60000;   // Hospitable puede tardar en mostrar un mensaje por la API: la copia vale solo con margen
/* Última actividad de cada conversación según la bandeja (mensaje del huésped, nuestro o automático): { conv_id: ms }. */
function promActividad_() {
  var out = {};
  try {
    var sh = ssAlma_().getSheetByName('ALMA_INBOX'); if (!sh || sh.getLastRow() < 2) return out;
    var cols = ['ultimo_ts', 'ultimo_auto_ts', 'ultimo_guest_ts', 'ultimo_host_ts'].map(function (k) { return INBOX_CAB_.indexOf(k); });
    var ms = function (x) { return x instanceof Date ? x.getTime() : promTs_(x); };
    sh.getRange(2, 1, sh.getLastRow() - 1, INBOX_CAB_.length).getValues().forEach(function (v) {
      var t = Math.max.apply(null, cols.map(function (i) { return i >= 0 ? ms(v[i]) : 0; }));
      if (v[0]) out[String(v[0])] = t;
    });
  } catch (e) { return {}; }
  return out;
}

/* Repasa las promesas vivas: una lectura del hilo por conversación, las vencidas primero. o.todas: sin esperar los 30 min
   (la limpieza del historial); o.max: conversaciones; o.hasta: hora (ms) para soltar antes del tope de Apps Script. */
function promesasRepasar_(o) {
  o = o || {}; var ahora = o.ahora || Date.now(), d = promFilas_(), porConv = {}, cuenta = { cumplida: 0, 'ya no aplica': 0, vencida: 0, abierta: 0 };
  d.filas.filter(promViva_).forEach(function (f) { (porConv[f.conv_id] = porConv[f.conv_id] || []).push(f); });
  var convs = Object.keys(porConv).filter(function (c) {
    return o.todas || porConv[c].some(function (f) { return ahora - promTs_(f.revisada) >= PROM_REPASO_MIN_ * 60000; });
  }).sort(function (a, b) {
    var va = porConv[a].some(function (f) { return promTs_(f.vence) < ahora; }) ? 0 : 1, vb = porConv[b].some(function (f) { return promTs_(f.vence) < ahora; }) ? 0 : 1;
    var ra = Math.min.apply(null, porConv[a].map(function (f) { return promTs_(f.revisada); })), rb = Math.min.apply(null, porConv[b].map(function (f) { return promTs_(f.revisada); }));
    return va - vb || ra - rb;
  });
  var hechas = 0, act = convs.length && typeof ssAlma_ === 'function' ? promActividad_() : {};
  convs.slice(0, o.max || PROM_REPASO_MAX_).forEach(function (c) {
    if (o.hasta && Date.now() > o.hasta) return;
    var rev = Math.min.apply(null, porConv[c].map(function (f) { return promTs_(f.revisada); }));
    var hilo = promHilo_(c, rev, act[c] || 0), res = promReserva_(c, ahora); hechas++;
    porConv[c].sort(function (a, b) { return promTs_(a.creada) - promTs_(b.creada); }).forEach(function (f) {
      var r = promEvaluar_(f, d.filas, hilo || [], res, ahora);
      if (!hilo && r.estado === 'vencida' && !res.checkout) r = null;   // sin hilo ni fechas no se decide que falló: se reintenta
      if (!r) return;
      if (r.estado !== f.estado || r.motivo !== f.motivo) promCerrar_(d.sh, f, r.estado, r.motivo, r.evidencia || '');
      else { f.revisada = new Date().toISOString(); d.sh.getRange(f.fila, PROM_CAB_.indexOf('revisada') + 1).setValue(f.revisada); }
      cuenta[r.estado] = (cuenta[r.estado] || 0) + 1;
    });
    promInboxSync_(c, d.filas);
  });
  return { conversaciones: hechas, quedan: Math.max(0, convs.length - hechas), estados: cuenta };
}

/* Revisión periódica (procesarCola): repaso de las vivas y, de 7:00 a 21:00 en Guatemala, la siguiente promesa vencida
   para Juan, UNA por mensaje (promUnaSiguiente_, promesauna.js).
   La primera vez limpia el historial acumulado en tandas (PROM_LIMPIEZA_V1), sin esperar a nadie. */
function promesasRevisar_() {
  /* Cada parte con su nombre en «Uso» (cupoFuncion_): el 18-dic «promesasRevisar_» era lo que más gastaba del cupo de Google
     (2 880 llamadas al día) y no se sabía qué parte. Decisión 133 (docs/decisiones/133-reserva-de-huespedes-y-fondo-en-github.md) */
  var parte = function (n) { if (typeof cupoFuncion_ === 'function') cupoFuncion_(n); };
  /* Lo nuevo (promesadueno.js): cada promesa con dueño que venció sube a Juan como urgencia, y si nadie responde Alma resuelve
     con las reglas de la casa. Va antes de la espera de 10 min del repaso: un plazo de 15 min no puede esperar 10 más. */
  parte('promesasEscalar_');
  if (typeof promesasEscalar_ === 'function') { try { promesasEscalar_(); } catch (e) { console.error('promesasEscalar_: ' + e); } }
  parte('amenAvisosLlegada_');
  if (typeof amenAvisosLlegada_ === 'function') { try { amenAvisosLlegada_(); } catch (e) { console.error('amenAvisosLlegada_: ' + e); } }   // una vez al día (amenidades.js)
  var c = CacheService.getScriptCache(); if (c.get('prom_rev')) return; c.put('prom_rev', '1', 600);
  var P = PropertiesService.getScriptProperties(), ahora = Date.now();
  parte('promesasRepasar_');
  /* Leer los hilos va a Hospitable: con el cupo de Google en pausa de fondo (cupo.js) se espera a la siguiente pasada. */
  var leer = typeof cupoPermite_ !== 'function' || cupoPermite_('fondo');
  if (leer && !P.getProperty('PROM_LIMPIEZA_V1')) {
    var l = promesasRepasar_({ todas: true, max: 15, hasta: ahora + 40000 });
    if (!l.quedan) P.setProperty('PROM_LIMPIEZA_V1', new Date().toISOString());
  } else if (leer) promesasRepasar_({});
  /* Una vez al día, la limpieza completa con las fechas de cada reserva (sin leer hilos): el repaso de cada 30 min mira solo
     8 conversaciones y lo que terminó se quedaba vivo días (Juan, 9-dic-2026). Si no alcanza el tiempo, sigue la próxima pasada. */
  var hoyL = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  if (leer && P.getProperty('PROM_LIMPIEZA_DIA') !== hoyL) {
    try { var lim = promesasLimpiar_({ hasta: ahora + 30000 }); if (!lim.sin_tiempo) P.setProperty('PROM_LIMPIEZA_DIA', hoyL); } catch (e) { console.error('promesasLimpiar_: ' + e); }
  }
  /* A Juan le llega UNA promesa por mensaje, la más urgente, con su decisión A · B · C (promesauna.js); al resolverla llega la
     siguiente. Nunca un conteo («Hay 16 cosas que le prometimos…»; Juan, 17-dic-2026: «Esos mensajes de que hay 16 no me
     sirven de nada»). También se quitó el resumen con el número al equipo: su fallback sin nadie de turno le llegaba a Juan.
     Decisión 094 (docs/decisiones/094-una-promesa-por-mensaje.md) */
  parte('promUnaSiguiente_');
  if (typeof promUnaSiguiente_ === 'function') { try { promUnaSiguiente_({ ahora: ahora }); } catch (e) { console.error('promUnaSiguiente_: ' + e); } }
}

/* Limpieza del historial acumulado, a mano desde el editor (se puede correr las veces que haga falta: solo toca las vivas
   y aplica las mismas reglas). Devuelve cuántas había vivas antes y después. */
function promesasLimpiarHistorial() {
  var cuenta = function () { var n = { abierta: 0, vencida: 0 }; promFilas_().filas.forEach(function (f) { if (promViva_(f)) n[f.estado]++; }); return n; };
  var antes = cuenta(), r = promesasRepasar_({ todas: true, max: 1000, hasta: Date.now() + 270000 }), despues = cuenta();
  if (!r.quedan) PropertiesService.getScriptProperties().setProperty('PROM_LIMPIEZA_V1', new Date().toISOString());
  var out = { antes: antes, despues: despues, repaso: r };
  console.log('promesasLimpiarHistorial: ' + JSON.stringify(out));
  return out;
}

/* Limpieza de promesas (Juan, 9-dic-2026: «dejemos únicamente las promesas vigentes»): pasa por TODAS las vivas solo con las
   fechas de su reserva (sin leer los hilos), con las mismas reglas de promNoAplica_: lo que no es factura y cuya estadía terminó,
   la consulta de una fecha pasada, la reserva cancelada y lo que no tiene estadía y tiene más de 3 días quedan «ya no aplica»
   con su motivo. Nada se borra de la hoja: sale de todas las vistas. o.simular: solo cuenta. o.hasta: hora (ms) para soltar.
   Robot: {"action":"promesas_limpiar","simular":true|false} → cuántas por clase, antes y después (sin textos ni nombres). */
function promesasLimpiar_(o) {
  o = o || {}; var ahora = o.ahora || Date.now(), d = promFilas_(), resDe = {}, cuenta = function (l) {
    var n = { total: 0 }; l.forEach(function (f) { var k = promClaseNombre_(f); n[k] = (n[k] || 0) + 1; n.total++; }); return n;
  };
  var vivas = d.filas.filter(promViva_), antes = cuenta(vivas), cerradas = {}, sinTiempo = 0, quedan = [], porQue = {};
  vivas.forEach(function (f) {
    if (o.hasta && Date.now() > o.hasta) { sinTiempo++; quedan.push(f); return; }
    f.tipo = f.tipo || promTipo_(f.que);
    var res = resDe[f.conv_id] || (resDe[f.conv_id] = promReserva_(f.conv_id, ahora)), r = promNoAplica_(f, res);
    if (!r) { quedan.push(f); var k = promPorQueSigue_(f, res, ahora); porQue[k] = (porQue[k] || 0) + 1; return; }
    var m = r.motivo.replace(/ el \d{4}-\d{2}-\d{2}| para el \d{4}-\d{2}-\d{2}| del \d{4}-\d{2}-\d{2}|: es la misma que .*/g, '');
    cerradas[m] = (cerradas[m] || 0) + 1;
    if (!o.simular) promCerrar_(d.sh, f, r.estado, r.motivo, '', 'Alma (limpieza)');
  });
  if (!o.simular) Object.keys(resDe).forEach(function (c) { try { promInboxSync_(c, d.filas); } catch (e) {} });
  return { ok: true, simular: !!o.simular, antes: antes, despues: cuenta(quedan), cerradas: cerradas, sigue_por: porQue, sin_tiempo: sinTiempo };
}
/* Por qué sigue viva una promesa que la limpieza no cerró (diagnóstico, sin textos): «Clase · razón · edad». */
function promPorQueSigue_(f, res, ahora) {
  var dias = Math.floor((ahora - promTs_(f.creada)) / 86400000), edad = dias < 2 ? 'menos de 2 días' : dias < 7 ? '2 a 6 días' : '7 días o más';
  var r = PROM_DESPUES_[f.tipo] ? 'factura' : !res || (!res.checkin && !res.checkout) ? (/^(wa|llamada|op|mail):/.test(String(f.conv_id)) ? 'sin estadía, todavía no cumple 3 días' : 'reserva sin fechas leídas')
    : res.tipo === 'consulta' ? 'consulta de una fecha que no ha pasado' : res.checkin && res.hoy < res.checkin ? 'todavía no llegan' : 'estadía en curso';
  return promClaseNombre_(f) + ' · ' + r + ' · ' + edad;
}

/* Hub: lista de promesas (abiertas y vencidas por defecto) y cierre manual. */
function hubPromesas_(todas) {
  /* Antes de mostrarlas o decirlas, la vigencia (vigencia.js): lo que ya no tiene sentido se cierra con su motivo. */
  var d = promFilas_(), vig = typeof vigFiltrar_ === 'function' ? vigFiltrar_('promesa', d.filas, { sh: d.sh, filas: d.filas }) : d.filas;
  var f = (todas ? d.filas : vig).filter(function (x) { return todas || promViva_(x); });
  return { ok: true, promesas: f.slice(-200).reverse().map(function (x) { var tipo = x.tipo || promTipo_(x.que); return { id: x.id, creada: x.creada, conv_id: x.conv_id, huesped: x.huesped, propiedad: x.propiedad, canal: x.canal, que: x.que, vence: x.vence, estado: x.estado, origen: x.origen, motivo: x.motivo, tipo: tipo, tipo_nombre: promTipoNombre_(tipo), clase: promClase_(tipo), clase_nombre: promClaseNombre_(tipo), etiqueta: promEtiqueta_(tipo) }; }) };
}
/* La lista del Hub según quién mira: lo privado solo para el principal (privado.js). */
function hubPromesasDe_(ses, todas) {
  var r = hubPromesas_(todas);
  r.promesas = privadoFiltrar_(ses, r.promesas, function (p) { return p.conv_id; });
  return r;
}
function hubPromesaCerrar_(id, quien) {
  var d = promFilas_(), f = d.filas.filter(function (x) { return x.id === String(id); })[0]; if (!f) return { ok: false, error: 'no existe' };
  promCerrar_(d.sh, f, 'cumplida', 'marcada a mano', '', String(quien || 'equipo').slice(0, 70) + ' (a mano)');
  promInboxSync_(f.conv_id, d.filas);
  return { ok: true };
}
