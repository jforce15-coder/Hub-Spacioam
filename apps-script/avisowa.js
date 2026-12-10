/* ═══ RESPALDO POR WHATSAPP DE LAS NOTIFICACIONES (issue #501; Juan, 12-nov-2026: «Sí») ══════════════════════════════
   Las notificaciones de la app de iPhone se quedan en la cola VOZ_AVISOS (voz.js) hasta que la app las recoge; la app
   pregunta cada 45 s, pero solo mientras está abierta. Con la app cerrada o dormida nadie las recogía y a las 6 h se
   borraban: Juan nunca se enteraba de que algo de segundo plano terminó.
   Ahora, si una notificación del administrador principal sigue en la cola AVISO_WA_MIN_ minutos después de creada, le
   llega por WhatsApp en una línea. Solo lo que sirve: lo que pide algo de él (nivel 1 o 2: preguntas, listo para unir,
   fallos, urgencias) y lo que terminó en segundo plano (aviso con `resultado`); lo de nivel 3 suelto, no.
   Una sola vez por notificación (marca `wa` en la cola, con el candado), varias juntas en un solo mensaje. Si la app la
   recoge después, igual la muestra. Corre en cada pasada de procesarCola (solo lee una propiedad; sin IA).
   AVISO_WA = 0 en las Propiedades del script lo apaga. Con una llamada de Alma abierta no sale: espera a que cuelgue.
   Juan, 17-nov-2026 (pedido pc1794935556577): «desactivar el envío de mensajes de unir por WhatsApp». Los avisos de unir
   (listo para unir, unido, no se pudo unir, falló la publicación, unido y entregado) ya no salen por WhatsApp: se quedan
   en la app de iPhone y en Pendientes. */
var AVISO_WA_MIN_ = 10, AVISO_WA_MAX_ = 5;
var AVISO_WA_SIN_UNIR_ = /^(claude_listo|claude_unido|escalar_entregado|escalar_no_unido|escalar_no_publico)$/;
function avisoEsDeUnir_(a) { return AVISO_WA_SIN_UNIR_.test(String((a && a.tipo) || '')); }
function avisoWaRespaldo_() {
  var p = PropertiesService.getScriptProperties();
  if (String(p.getProperty('AVISO_WA') || '') === '0') return;
  var jefe = chatPrincipal_(); if (!jefe || !jefe.email) return;
  var num = jefe.wa || (jefe.tels || [])[0]; if (!num) return;
  var ahora = Date.now(), corte = ahora - AVISO_WA_MIN_ * 60000;
  var leer = function () { var t = {}; try { t = JSON.parse(p.getProperty('VOZ_AVISOS') || '{}'); } catch (e) {} return t; };
  var viejos = (leer()[jefe.email] || []).filter(function (a) { return a && !a.wa && a.ts <= corte && ahora - a.ts < 6 * 3600000; });
  if (!viejos.length) return;   // lo normal: nada que mandar, sin tocar hojas
  /* En una llamada con Alma, nada por WhatsApp (Juan, 3-dic-2026): el sonido del mensaje caía encima de la llamada. Se queda
     en la cola sin marca y se mira en la siguiente vuelta; al colgar la app lo toma y lo dice ella (pushAppEnLlamada_, pushapp.js). */
  if (typeof pushAppEnLlamada_ === 'function' && pushAppEnLlamada_(jefe)) return;
  var rets = [], pends = [];
  try { rets = retLeer_(jefe); } catch (e) {}
  try { pends = pendFilas_(); } catch (e) {}
  /* Lo que ya salió como notificación push (pushapp.js) llegó al teléfono aunque la app dormía: no se repite por WhatsApp. */
  /* Juan, 9-dic-2026 (Decisión 025): WhatsApp es solo conversación. Del respaldo solo sale lo que él pidió y terminó en segundo
     plano (un resultado, un reporte); las preguntas, urgencias y avisos de nivel 1 y 2 se quedan en la app y en el Centro de mando.
     Decisión 025 (docs/decisiones/025-whatsapp-solo-conversacion.md) */
  var toca = viejos.filter(function (a) { return !a.push && !avisoEsDeUnir_(a) && !!a.resultado; });
  if (toca.length && typeof vigFiltrar_ === 'function') toca = vigFiltrar_('aviso', toca, { rets: rets, pends: pends });   // vigencia.js: lo ya resuelto no sale por WhatsApp
  /* Lo que no toca también se marca: así no se vuelve a calcular su nivel en cada pasada. */
  var ids = {}; viejos.forEach(function (a) { ids[String(a.id)] = true; });
  var soltar = candadoTomar_(10000, { lanzar: true });
  try {
    var t = leer(), l = t[jefe.email] || [], sigue = {};
    l.forEach(function (a) { if (a && ids[String(a.id)] && !a.wa) { a.wa = ahora; sigue[String(a.id)] = true; } });
    if (!Object.keys(sigue).length) return;   // la app la recogió en medio: no se manda
    t[jefe.email] = l; p.setProperty('VOZ_AVISOS', JSON.stringify(t));
    toca = toca.filter(function (a) { return sigue[String(a.id)]; });
  } finally { soltar(); }
  if (!toca.length) return;
  var texto = avisoWaTexto_(toca); if (!texto) return;
  try {
    var r = waEnviar_(num, texto, { conversa: true });   // lo que pidió; sin ventana de 24 h no sale (ni plantilla): queda en la app
    if (r && r.ok === false) console.error('avisoWaRespaldo_: ' + r.error);
  } catch (e) { console.error('avisoWaRespaldo_: ' + e); }
}
/* Una línea por notificación (sin enlaces), la más vieja primero; el resto, contado. */
function avisoWaTexto_(lista) {
  var linea = function (a) { return String(a.texto || '').replace(/https?:\/\/\S+/g, '').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 200); };
  lista = lista.slice().sort(function (a, b) { return a.ts - b.ts; });
  var ls = lista.slice(0, AVISO_WA_MAX_).map(linea).filter(Boolean);
  if (!ls.length) return '';
  var extra = lista.length - ls.length;
  /* Una sola: la entrada y, debajo, sus datos ordenados (notificaciones humanas, avisotexto.js, #509 T2). */
  if (ls.length === 1 && !extra) return 'Alma · ' + ls[0] + ((lista[0].datos || []).length ? '\n' + lista[0].datos.slice(0, 3).map(function (d) { return '· ' + String(d).replace(/https?:\/\/\S+/g, '').trim(); }).join('\n') : '');
  return 'Alma · tienes ' + lista.length + ' avisos:\n' + ls.map(function (l) { return '· ' + l; }).join('\n') +
    (extra > 0 ? '\n· y ' + extra + ' más en la app' : '');
}
