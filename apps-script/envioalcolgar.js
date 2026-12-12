/* ═══ ENVÍO AL COLGAR (Juan, 29-nov-2026: «A») ═══════════════════════════════════════════════════════════════════════
   Lo que pasó (28/29-nov): 5 de 5 envíos por voz (Jhonnatan del A4 304, Evelyn de Baldone 1103) no salieron. enviar_confirmado
   lee la transcripción de ElevenLabs para ver el sí de Juan, pero MIENTRAS la llamada sigue abierta esa transcripción no trae
   sus palabras («no encontré lo que dijo Juan en la llamada»). Después de colgar sí las trae y el mismo juez confirma.
   Ahora, si en la llamada no se pudo confirmar, el pedido no se pierde: queda guardado con su conversación y, al colgar
   (vozPostCall_ trae la transcripción completa), el MISMO juez de envíos (envioJuzgarTr_, envioconfirma.js) decide:
     · con su sí o su orden justo antes de esa herramienta → sale por la cola de envíos de siempre (vozSecEncolar_), con el
       freno de duplicados (vozEnvioRepetido_);
     · sin su sí → borrador en su chat con «¿Lo envío?» (vozEnvioSinSi_), como antes.
   Si Juan corrigió y Alma volvió a pedir el envío, cuenta solo el ÚLTIMO pedido para esa persona en esa llamada (parecido
   ≥ 0,5 con los mismos nombres y números: vozEnvioParecido_). Si el aviso de fin de llamada no llega, un activador lo revisa
   (vozAlColgarRevisar) leyendo la conversación ya terminada; a las 3 h sin conversación terminada, queda como borrador.
   Revisión de seguridad (29-nov), lo que además se exige:
     · que después de esa herramienta Juan no haya dicho «no», «espera», «cámbialo»… (hasta el siguiente pedido de envío):
       ahora hay tiempo para arrepentirse y cuenta. Un «No, gracias» a «¿Necesitas algo más?» no frena;
     · la transcripción se lee de ElevenLabs con la llave de la cuenta (nunca la del aviso recibido), de una conversación
       terminada y de nuestro agente; queda en espera solo si la conversación se pudo leer (no con un 404 ni sin llave);
     · si sale en vivo, se quita de la lista lo parecido de esa llamada (no sale dos veces).
     · (9-dic, #1140) «mándalo tú, no yo» o «no esperes» no frenan: son la orden (vozAlColgarSinNoDeOrden_); «no», «no lo mandes»,
       «espera», «cámbialo» siguen frenando.
   Check: .github/envio-confirma.js (sección 6). */
var VOZ_ALCOLGAR_PROP_ = 'VOZ_ALCOLGAR', VOZ_ALCOLGAR_PARECIDO_ = 0.5, VOZ_ALCOLGAR_VENCE_MS_ = 3 * 3600000, VOZ_ALCOLGAR_REVISAR_MS_ = 8 * 60000;

/* Pura: ¿el juez dijo que no solo porque la transcripción en vivo todavía no trae lo último? Si lo que leyó es una pregunta,
   un «no» o un «pero…» de Juan, se le pregunta en la llamada como antes. */
function vozAlColgarEspera_(por) {
  return /no encontr[eé] lo que dijo Juan|Alma le pregunt[oó] algo despu[eé]s y Juan todav[ií]a no contest[oó]/.test(String(por || ''));
}
/* Pura: la lista con el pedido nuevo; quita los anteriores de la misma llamada para la misma persona y los vencidos. */
function vozAlColgarSumar_(lista, x, ahora) {
  var l = (lista || []).filter(function (y) {
    if (!y || ahora - y.t > VOZ_ALCOLGAR_VENCE_MS_ + 3600000) return false;
    return !(y.conv === x.conv && vozEnvioParecido_(y.pedido, x.pedido) >= VOZ_ALCOLGAR_PARECIDO_);
  });
  l.push(x);
  return l.slice(-20);
}
function vozAlColgarLeer_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(VOZ_ALCOLGAR_PROP_) || '[]') || []; } catch (e) { return []; }
}
/* envio: el texto que sale (el borrador guardado si la voz solo dijo «el borrador», vozPedidoBorrador_); pedido es lo que la
   voz pasó a la herramienta y con eso el juez la encuentra en la transcripción. */
function vozAlColgarGuardar_(conv, tel, pedido, envio) {
  /* 4 s, no 10: la herramienta de voz corta a los 20 s (504, 9-dic-2026 #1140); sin candado sigue a vozEnvioSinSi_. */
  var soltar = candadoTomar_(4000, { usuario: true }); if (!soltar) return false;
  try {
    var x = { conv: String(conv), tel: tel, pedido: String(pedido).slice(0, 3000), t: Date.now() };
    if (envio && envio !== pedido) x.envio = String(envio).slice(0, 3000);
    var l = vozAlColgarSumar_(vozAlColgarLeer_(), x, Date.now());
    PropertiesService.getScriptProperties().setProperty(VOZ_ALCOLGAR_PROP_, JSON.stringify(l));
  } finally { soltar(); }
  try {
    ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'vozAlColgarRevisar'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('vozAlColgarRevisar').timeBased().after(VOZ_ALCOLGAR_REVISAR_MS_).create();
  } catch (e) { console.error('vozAlColgarGuardar_ activador: ' + e); }
  return true;
}
/* Saca de la lista los pedidos de esa conversación (nunca se procesan dos veces) y los devuelve. */
function vozAlColgarSacar_(conv) {
  var soltar = candadoTomar_(10000, { usuario: true }); if (!soltar) return [];
  try {
    var l = vozAlColgarLeer_(), suyos = l.filter(function (y) { return y.conv === conv; });
    if (suyos.length) PropertiesService.getScriptProperties().setProperty(VOZ_ALCOLGAR_PROP_, JSON.stringify(l.filter(function (y) { return y.conv !== conv; })));
    return suyos;
  } finally { soltar(); }
}
var VOZ_ALCOLGAR_NO_RE_ = /(?:^|[^a-záéíóúñ])(?:no|nop|espera|esp[eé]rate|todav[ií]a no|a[uú]n no|mejor no|cancela(?:lo)?|c[aá]mbia(?:le|lo)?|corrige|corr[ií]gelo|qu[ií]tale|agr[eé]gale|equivocad[oa]|det[eé]nte|alto)(?![a-záéíóúñ])/i;
/* #1507, 9-dic-2026: si después de ese pedido viene otro envío distinto, lo que Juan dijo en medio es casi siempre el dictado
   del otro; ahí un «no» suelto del texto («no pudo», «no nos avisó») no frena el primero, solo las palabras claras sobre el
   envío anterior o un «no» al empezar. */
var VOZ_ALCOLGAR_FRENO_CLARO_RE_ = /(?:^|[^a-záéíóúñ])(?:espera|esp[eé]rate|todav[ií]a no|a[uú]n no|mejor no|ya no|cancela(?:lo)?|c[aá]mbia(?:le|lo)|corrige|corr[ií]gelo|qu[ií]tale|agr[eé]gale|equivocad[oa]|det[eé]nte|alto|olv[ií]dalo|en (?:vez|lugar) de|no (?:se )?(?:lo|la|los|las) (?:mandes|env[ií]es)|no le (?:mandes|env[ií]es)|para otr[oa]|otra persona)(?![a-záéíóúñ])/i;
var VOZ_ALCOLGAR_NO_PARA_RE_ = /(?:^|[^a-záéíóúñ])no\s+(?:es\s+)?(?:para|a)\s/i;
var VOZ_ALCOLGAR_NO_AL_INICIO_RE_ = /^[\s,.;:¡¿…-]*(?:(?:eh|este|mmm|ah|bueno|pues|oye)[\s,.;:…]+)*(?:no|nop)(?![a-záéíóúñ])/i;
/* Pura: ¿ese turno de Juan frena el envío? Con otro envío distinto después (otroLuego), solo los frenos claros (#1507). */
function vozAlColgarFrena_(t, otroLuego) {
  var s = vozAlColgarSinNoDeOrden_(t);
  return otroLuego ? (VOZ_ALCOLGAR_FRENO_CLARO_RE_.test(s) || VOZ_ALCOLGAR_NO_PARA_RE_.test(s) || VOZ_ALCOLGAR_NO_AL_INICIO_RE_.test(s)) : VOZ_ALCOLGAR_NO_RE_.test(s);
}
/* Juan, 9-dic-2026, #1140: «lo tienes que mandar tú, no yo» es la ORDEN de enviar, no un freno. */
var VOZ_ALCOLGAR_ORDEN_RE_ = /(?:^|[^a-záéíóúñ])(?:m[aá]nd|env[ií]|escr[ií]b|resp[oó]nd|contest)[a-záéíóúñ]*/i;
var VOZ_ALCOLGAR_TU_RE_ = /(?:^|[^a-záéíóúñ])t[uú](?![a-záéíóúñ])/i;
var VOZ_ALCOLGAR_NO_YO_RE_ = /(?:^|[\s,])(?:no,?\s+yo|yo\s+no)(?=\s*(?:[,.;:!?…]|$))/gi;
var VOZ_ALCOLGAR_NO_PRISA_RE_ = /(?:^|[^a-záéíóúñ])no\s+(?:esperes|te\s+(?:tardes|demores)|lo\s+dejes\s+(?:para\s+despu[eé]s|pendiente))(?![a-záéíóúñ])/gi;
/* Pura: el texto de Juan sin los «no» que no frenan el envío: «no yo» / «yo no» al final de una frase que trae la orden de
   enviar dicha a Alma (mandar/enviar/escribir/responder/contestar + «tú»), y «no esperes» / «no te tardes». */
function vozAlColgarSinNoDeOrden_(t) {
  return String(t || '').split(/(?<=[.;!?…])\s+/).map(function (f) {
    if (VOZ_ALCOLGAR_ORDEN_RE_.test(f) && VOZ_ALCOLGAR_TU_RE_.test(f)) f = f.replace(VOZ_ALCOLGAR_NO_YO_RE_, ' ');
    return f.replace(VOZ_ALCOLGAR_NO_PRISA_RE_, ' ');
  }).join(' ');
}
/* Un «no» con una palabra de tiempo delante («Por hoy no.») a «¿Necesitas algo más?» también es cierre (Juan, 4-dic-2026,
   #979: 5-dic 01:03 UTC el envío quedó como borrador porque el cierre tenía que empezar con «no»). Antes puede ir
   «gracias», «bueno» u «ok». */
var VOZ_ALCOLGAR_CIERRE_RE_ = /^(?:(?:(?:muchas )?gracias|bueno|pues|ok|okey|est[aá] bien|perfecto)[\s,.;:]+)?(?:(?:de momento|por (?:ahora|el momento|hoy|lo pronto|ahorita)|ahorita|ahora)[\s,]+no|no|nada|nop|eso es todo|es todo|eso ser[ií]a todo|ser[ií]a todo)(?![a-záéíóúñ])/i, VOZ_ALCOLGAR_DEL_ENVIO_RE_ = /mand|env[ií]|escrib|dile|dig|c[aá]mbi|corrig|cancel|equivoc|esper|qu[ií]t|agreg|agr[eé]g/i;
/* Pura: ¿Juan dijo «no», «espera», «cámbialo»… DESPUÉS de esa herramienta (hasta el siguiente pedido de envío distinto)?
   '' si no; si sí, por qué. Un «No, gracias» corto a «¿Necesitas algo más?» es cierre de la llamada, no un no al envío.
   Si después viene otro envío distinto, lo de en medio es su dictado: solo frenan las palabras claras (vozAlColgarFrena_, #1507). */
function vozAlColgarDespues_(tr, pedido) {
  tr = tr || []; var pn = envioLlamadaNorm_(pedido), fin = -1;
  var esEnvio = function (m, mismo) {
    return m && m.role === 'agent' && (m.tool_calls || []).some(function (c) {
      return c && String(c.tool_name || '') === 'enviar_confirmado' && (envioLlamadaNorm_(envioLlamadaPedidoDe_(c)) === pn) === mismo;
    });
  };
  for (var i = tr.length - 1; i >= 0 && fin < 0; i--) if (esEnvio(tr[i], true)) fin = i;
  if (fin < 0) return '';
  var otroLuego = false;
  for (var q = fin + 1; q < tr.length; q++) if (esEnvio(tr[q], false)) { otroLuego = true; break; }
  var ultAlma = '';
  for (var k = fin + 1; k < tr.length; k++) {
    var m = tr[k]; if (!m) continue;
    if (esEnvio(m, false)) break;
    if (m.role === 'agent') { if (String(m.message || '').trim()) ultAlma = String(m.message); continue; }
    var t = String(m.message || '').trim(); if (m.role !== 'user' || /^[\s.…]*$/.test(t)) continue;
    ENVIO_PREGUNTA_NEUTRA_RE_.lastIndex = 0;
    var cierre = ENVIO_PREGUNTA_NEUTRA_RE_.test(ultAlma) && t.split(/\s+/).length <= 6 && VOZ_ALCOLGAR_CIERRE_RE_.test(t) && !VOZ_ALCOLGAR_DEL_ENVIO_RE_.test(t);
    ENVIO_PREGUNTA_NEUTRA_RE_.lastIndex = 0;
    if (!cierre && vozAlColgarFrena_(t, otroLuego)) return 'después de pedirlo Juan dijo «' + t.slice(0, 60) + '»';
  }
  return '';
}
/* Pura: qué hacer con cada pedido según la transcripción completa → [{ x, juez }]. */
function vozAlColgarJuzgar_(suyos, tr) {
  /* Al colgar la herramienta ya está en la transcripción: si no aparece ese pedido, no hay a qué anclar su sí. */
  return (suyos || []).map(function (x) {
    var j = envioJuzgarTr_(tr || [], 'enviar_confirmado', x.pedido);
    if (j.ok && !j.anclado) j = { ok: false, por: 'no encontré ese pedido en la llamada', texto: '', anclado: false };
    var luego = j.ok ? vozAlColgarDespues_(tr, x.pedido) : '';
    if (luego) j = { ok: false, por: luego, texto: '', anclado: true };
    return { x: x, juez: j };
  });
}
/* Salió en vivo: lo parecido de esa misma llamada ya no espera al colgar (no sale dos veces). */
function vozAlColgarQuitar_(conv, pedido) {
  conv = String(conv || ''); if (!conv) return;
  var l = vozAlColgarLeer_(); if (!l.some(function (y) { return y.conv === conv; })) return;
  var soltar = candadoTomar_(10000, { usuario: true }); if (!soltar) return;
  try {
    l = vozAlColgarLeer_().filter(function (y) { return !(y.conv === conv && vozEnvioParecido_(y.pedido, pedido) >= VOZ_ALCOLGAR_PARECIDO_); });
    PropertiesService.getScriptProperties().setProperty(VOZ_ALCOLGAR_PROP_, JSON.stringify(l));
  } finally { soltar(); }
}
/* Al colgar (vozPostCall_) o desde el activador: lee la conversación de ElevenLabs (nunca la del aviso recibido) y, si ya
   terminó y es de nuestro agente, juzga y envía o deja borrador. Si todavía no terminó, la deja para el activador. */
function vozAlColgarDesdeApi_(conv) {
  conv = String(conv || ''); if (!vozAlColgarLeer_().some(function (y) { return y.conv === conv; })) return 0;
  var c = vozAlColgarConversacion_(conv);
  if (c && c.terminada) return vozAlColgarProcesar_(conv, c.nuestro ? c.transcript : []);
  try { ScriptApp.newTrigger('vozAlColgarRevisar').timeBased().after(VOZ_ALCOLGAR_REVISAR_MS_).create(); } catch (e) { console.error('vozAlColgarDesdeApi_: ' + e); }
  return 0;
}
function vozAlColgarProcesar_(conv, tr) {
  conv = String(conv || ''); if (!conv || !Array.isArray(tr)) return 0;
  var suyos = vozAlColgarSacar_(conv); if (!suyos.length) return 0;
  var dijo = vozAlColgarDijoSalio_(tr);
  vozAlColgarJuzgar_(suyos, tr).forEach(function (r) {
    var x = r.x, envio = x.envio || x.pedido, adm = null; try { adm = adminPorTel_(x.tel); } catch (e) {}
    if (!adm) return;
    try { vozTraza_('enviar_al_colgar', { caller_id: x.tel }, { ok: r.juez.ok, error: r.juez.ok ? '' : r.juez.por }); } catch (e) {}
    if (!r.juez.ok) { vozAlColgarAvisar_(adm, envio, r.juez, dijo, conv); return; }
    if (vozEnvioRepetido_(x.tel, envio, true)) return;   // ya salió uno igual en estos 10 min
    vozEnvioRepetido_(x.tel, envio);
    vozSecEncolar_(x.tel, VOZ_ENVIO_PREFIJO_ + envio, false, true);
  });
  return suyos.length;
}
/* ═══ AL COLGAR, SI QUEDÓ BORRADOR, JUAN SE ENTERA (Juan, 4-dic-2026, #979) ═══════════════════════════════════════════
   5-dic 01:03 UTC: en la llamada Alma dijo «Lo estoy enviando», al colgar el envío quedó como borrador y solo se anotó en
   su chat: Juan creyó que había salido. Ahora, además del borrador, le llega un aviso a Pendientes con notificación
   (pendAvisar_, el mismo canal de vozEnvioFallo_): a quién iba, por qué no salió y que con su «sí» sale.
   6-dic 17:37 UTC (segunda parte): en el segundo 1, antes de cualquier herramienta, la voz dijo «ya quedó enviado»; al
   colgar se frenó y Juan siguió creyendo que salió. Ahora el MISMO texto va a su chat (no solo «Borrador sin enviar») y,
   si la voz dijo que salió (prometerSinRespaldo_, prometer.js), empieza diciéndolo: «En la llamada te dije que había
   salido, pero NO salió». Con ese aviso, la auditoría de la llamada (prometerAuditarLlamada_) no abre otro igual. */
var VOZ_ALCOLGAR_AVISADOS_ = {};   // conv → true en esta ejecución: el aviso del envío frenado ya contó lo que dijo la voz
/* Lo que la voz dijo que ya salió sin un envío hecho antes (la primera frase), o ''. */
function vozAlColgarDijoSalio_(tr) {
  if (typeof prometerSinRespaldo_ !== 'function') return '';
  try { var sin = prometerSinRespaldo_(tr || []); return sin.length ? String(sin[0].dicho || '') : ''; } catch (e) { return ''; }
}
function vozAlColgarAvisoTexto_(pedido, juez, dijo) {
  return (dijo ? 'Ojo: en la llamada te dije «' + String(dijo).slice(0, 120) + '», pero NO salió. ' : 'No salió el mensaje que pediste en la llamada. ') +
    'Quedó como borrador (' + String(pedido || '').slice(0, 600) + ') porque ' + String((juez && juez.por) || 'faltó tu sí') + '. Dime «sí» aquí y lo envío.';
}
function vozAlColgarAvisar_(adm, pedido, juez, dijo, conv) {
  var txt = vozAlColgarAvisoTexto_(pedido, juez, dijo);
  console.log('vozAlColgar: frenado (' + String((juez && juez.por) || '') + ')' + (dijo ? ' · la voz dijo que salió' : ''));
  try { opGuardar_(adm, 'alma', 'llamada', txt); } catch (e) { console.error('vozAlColgarAvisar_ chat: ' + e); }   // en su chat, con el texto que de verdad iba a salir
  if (dijo && conv) VOZ_ALCOLGAR_AVISADOS_[String(conv)] = true;
  try { return pendAvisar_(adm, txt, { origen: 'segundo_plano', pedido: pedido, tipo: 'atencion', fallo: String((juez && juez.por) || '') }); }
  catch (e) { console.error('vozAlColgarAvisar_: ' + e); return false; }
}
/* Respaldo si no llega el aviso de fin de llamada: lee las conversaciones ya terminadas. */
function vozAlColgarRevisar() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'vozAlColgarRevisar'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  var l = vozAlColgarLeer_(), ahora = Date.now(), convs = {};
  l.forEach(function (y) { if (ahora - y.t > 120000) convs[y.conv] = Math.min(convs[y.conv] || y.t, y.t); });
  Object.keys(convs).forEach(function (conv) {
    var c = vozAlColgarConversacion_(conv);
    if (c && c.terminada) { vozAlColgarProcesar_(conv, c.nuestro ? c.transcript : []); return; }
    if (ahora - convs[conv] > VOZ_ALCOLGAR_VENCE_MS_) vozAlColgarProcesar_(conv, []);   // sin transcripción: el juez dice que no, queda borrador
  });
  if (vozAlColgarLeer_().length) {
    try { ScriptApp.newTrigger('vozAlColgarRevisar').timeBased().after(VOZ_ALCOLGAR_REVISAR_MS_).create(); } catch (e) { console.error('vozAlColgarRevisar: ' + e); }
  }
}
/* { terminada, transcript } de una conversación de ElevenLabs (solo lectura), o null. */
function vozAlColgarConversacion_(conv) {
  if (!/^conv_/.test(conv) || /^conv_local_/.test(conv)) return null;
  try {
    var key = PropertiesService.getScriptProperties().getProperty('ELEVENLABS_KEY'); if (!key) return null;
    var r = uf_('https://api.elevenlabs.io/v1/convai/conversations/' + encodeURIComponent(conv), { headers: { 'xi-api-key': key }, muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return null;
    var d = JSON.parse(r.getContentText() || '{}');
    var agente = PropertiesService.getScriptProperties().getProperty('ELEVENLABS_AGENT_ID') || '';
    return { terminada: d.status === 'done' || d.status === 'failed', nuestro: !!agente && String(d.agent_id || '') === agente,
      transcript: Array.isArray(d.transcript) ? d.transcript : [] };
  } catch (e) { console.error('vozAlColgarConversacion_: ' + e); return null; }
}
