/* La puerta de la Oferta: lo único suyo que vive en el Hub. El resto (oferta.js) va en su propio proyecto porque el Hub está a pocos KB
   de su tope de 5 MB: nace «fuera» y se enciende como el Kindle (traslado/aparte/oferta.json; Decisión 251).
   Decisión 257 (docs/decisiones/257-oferta-con-si-de-juan.md)
   Lo que cuida: sin ninguna Oferta viva no se toca la biblioteca (solo se lee una Propiedad), y «fuera», cuando cada función de la
   Oferta responde { ok: false, apagado: true }, las respuestas a huéspedes y las demás propuestas siguen como siempre. */
var OFE_PROP_VIVAS_ = 'OFERTA_VIVAS';   // cuántas hay por cuidar; solo un número
function ofeHay_() { try { return Number(PropertiesService.getScriptProperties().getProperty(OFE_PROP_VIVAS_) || 0) > 0; } catch (e) { return false; } }
function ofertaTexto_(r) { return typeof r === 'string' ? r : ''; }
/* Lo que sabe quien le contesta al huésped, y por qué no puede salir una respuesta ('' = sigue). */
function ofertaAviso_(conv, x) { try { return ofeHay_() ? ofertaTexto_(ofertaNota_(conv, x)) : ''; } catch (e) { console.error('ofertaAviso_: ' + e); return ''; } }
function ofertaNoSale_(conv, texto, x) { try { return ofeHay_() ? ofertaTexto_(ofertaFreno_(conv, texto, x)) : ''; } catch (e) { console.error('ofertaNoSale_: ' + e); return 'no pude revisar la oferta de este huésped'; } }
/* Decidir por chat: solo si entre lo que se aprueba hay una Oferta. null = sigue. */
function ofertaDecidir_(ids, ctx) {
  return agFilas_(hojaAgP_(), AGP_CAB_).some(function (p) { return p.herramienta === 'oferta_enviar' && p.estado === 'pendiente' && (ids === 'todas' || [].concat(ids).indexOf(p.id) >= 0); }) ? ofertaDecidirFreno_(ids, ctx) : null;
}
function ofertaCadaHora_() { try { if (ofeHay_()) ofertaRevisar_(); } catch (e) { console.error('ofertaCadaHora_: ' + e); } }
