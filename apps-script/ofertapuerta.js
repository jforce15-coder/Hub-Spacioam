/* La puerta de la Oferta: lo único suyo que vive en el Hub. El resto (oferta.js) va en su propio proyecto (Decisión 251) y nace «fuera».
   Decisión 257 (docs/decisiones/257-oferta-con-si-de-juan.md)
   Lo que cuida: sin ninguna Oferta viva no se toca la biblioteca (solo se lee una Propiedad), y «fuera», cuando cada función de la
   Oferta responde { ok: false, apagado: true }, las respuestas a huéspedes y las demás propuestas siguen como siempre. */
var OFE_PROP_VIVAS_ = 'OFERTA_VIVAS';   // cuántas hay por cuidar y el final de sus conversaciones
function ofeVivas_() { try { return String(PropertiesService.getScriptProperties().getProperty(OFE_PROP_VIVAS_) || '0').split(' '); } catch (e) { return ['0']; } }
function ofeHay_() { return Number(ofeVivas_()[0]) > 0; }
function ofeCola_(conv) { return String(conv || '').replace(/^.*:/, '').replace(/\s/g, '').slice(-6); }
/* ¿A esta conversación le toca una Oferta? A los demás huéspedes no los frena nada de aquí. */
function ofeToca_(conv) { var V = ofeVivas_(); return !!conv && Number(V[0]) > 0 && V.indexOf(ofeCola_(conv), 1) > 0; }
function ofertaTexto_(r) { return typeof r === 'string' ? r : ''; }
/* Lo que sabe quien le contesta al huésped, y por qué no puede salir una respuesta ('' = sigue). */
function ofertaAviso_(conv) { try { return ofeToca_(conv) ? ofertaTexto_(ofertaNota_(conv)) : ''; } catch (e) { console.error('ofertaAviso_: ' + e); return ''; } }
function ofertaNoSale_(conv, texto, x) {
  try { return ofeToca_(conv) ? ofertaTexto_(ofertaFreno_(conv, texto, x)) : ''; } catch (e) {
    console.error('ofertaNoSale_: ' + e);
    try { var c = CacheService.getScriptCache(); if (!c.get('oferta_fallo')) { c.put('oferta_fallo', '1', 3600); pendAvisar_(chatPrincipal_(), 'No pude revisar la oferta de un huésped antes de contestarle: su respuesta espera a una persona.', { origen: 'oferta', tipo: 'atencion', push: true }); } } catch (e2) { console.error('ofertaNoSale_ aviso: ' + e2); }
    return 'no pude revisar la oferta de este huésped';
  }
}
/* El Hub muestra la Oferta entera al final de la respuesta: con eso el sí queda atado a ella (oferta.js). */
function ofertaMostrar_(resp, hechas) {
  try { var a = (hechas || []).filter(function (h) { return h && h.oferta; }).pop(), b = a ? ofertaTexto_(ofertaMostrada_(a.oferta)) : ''; return b ? resp + '\n\n' + b : resp; } catch (e) { console.error('ofertaMostrar_: ' + e); return resp; }
}
/* Decidir por chat: solo si lo que se aprueba es una Oferta («todas» no la incluye, agDecidir_). null = sigue. */
function ofertaDecidir_(ids, ctx, si) {
  return ids !== 'todas' && ids.length === 1 && agFilas_(hojaAgP_(), AGP_CAB_).some(function (p) { return p.id === ids[0] && p.herramienta === 'oferta_enviar' && p.estado === 'pendiente'; }) ? ofertaDecidirFreno_(ids, ctx, si) : null;
}
function ofertaCadaHora_() { try { if (ofeHay_()) ofertaRevisar_(); } catch (e) { console.error('ofertaCadaHora_: ' + e); } }
