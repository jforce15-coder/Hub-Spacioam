/* ═══ MANDADO DE TRANSPORTE: «LLÉVAME A CASA» (Juan, 12-dic-2026; registro pjmxkpqg67549, #1871) ═══════════════════
   Juan: «Si yo le pido eso, en la pantalla de inicio me deben aparecer las opciones; ella me tiene que preguntar qué
   transporte quiero. Si pongo "tráeme un Uber", lo pedimos y abrimos la pantalla donde me va diciendo en cuánto tiempo
   está el transporte.»
   · Uber no da a terceros su API para pedir carros (solo a socios aprobados): «pedir» = el Uber listo de uber.js (la app
     de Uber se abre con origen y destino puestos) y Juan toca Confirmar ahí. Alma no paga nada.
   · «Casa» es un Lugar guardado: la primera vez Alma pregunta la dirección y queda en las Propiedades del script (nunca
     en el repo). Sirve para el Uber y para la Guía de camino (guia.js guiaCamino_).
   · Con carro, caminando, bici o bus va la Guía de camino de siempre (la app la llama: guiar_camino).
   · Nunca manda WhatsApp ni le escribe a nadie.
   Decisión 110 (docs/decisiones/110-mandado-transporte.md). Lo nuevo va con el prefijo transporte: viajes.js es de vuelos. */

var TRANSPORTE_CASA_RX_ = /^\s*(a\s+|para\s+|hacia\s+)?(la\s+)?(mi\s+)?casa\s*$/i;

function transporteCasaProp_(email) {
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(email || '').toLowerCase());
  return 'TRANSPORTE_CASA_' + Utilities.base64EncodeWebSafe(h).replace(/=+$/, '').slice(0, 16);
}
/* La Casa guardada: { direccion, lat?, lng? } o null. */
function transporteCasa_(email) {
  try { var c = JSON.parse(PropertiesService.getScriptProperties().getProperty(transporteCasaProp_(email)) || 'null'); return c && c.direccion ? c : null; } catch (e) { return null; }
}
/* Guarda la dirección que dijo Juan (geocodificada con uberLugar_): { ok, direccion } o { ok: false, error }. */
function transporteCasaGuardar_(email, texto) {
  var t = String(texto || '').trim().slice(0, 200);
  if (t.length < 4) return { ok: false, error: 'No entendí la dirección de su casa. Pídesela otra vez, con la zona o la colonia.' };
  var l = uberLugar_(t), c = { direccion: l.direccion || t };
  if (l.lat != null) { c.lat = l.lat; c.lng = l.lng; }
  try { PropertiesService.getScriptProperties().setProperty(transporteCasaProp_(email), JSON.stringify(c)); } catch (e) { return { ok: false, error: 'No pude guardar la dirección: ' + e }; }
  return { ok: true, direccion: c.direccion, sin_mapa: l.lat == null || undefined };
}
/* «casa» → la Casa guardada; sin ella, { necesita_casa: true }; otro destino, tal cual. */
function transporteDestino_(adm, destino) {
  if (!TRANSPORTE_CASA_RX_.test(String(destino || ''))) return { texto: String(destino || '').trim() };
  var c = transporteCasa_(adm && adm.email);
  if (!c) return { necesita_casa: true };
  return { texto: c.direccion, lat: c.lat, lng: c.lng, nombre: 'Casa' };
}

/* transporteUber { destino, lat, lng, guardar_casa? } (robot de la app, Código.js) → { ok, destino, destino_nombre, enlace,
   enlace_app, minutos_viaje, fin: { lat, lng }, falta_destino? } o { ok: true, necesita_casa: true }. */
function transporteUber_(ses, b) {
  b = b || {};
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  if (b.guardar_casa) { var g = transporteCasaGuardar_(adm.email, b.guardar_casa); if (!g.ok) return g; }
  var dest = transporteDestino_(adm, b.destino);
  if (dest.necesita_casa) return { ok: true, necesita_casa: true, instruccion: 'Pregúntale a Juan la dirección de su casa y vuelve a llamar con guardar_casa.' };
  if (!dest.texto) return { ok: false, error: 'Falta a dónde va.' };
  var r = uberPreparar_({ origen: '', destino: dest.texto });
  if (!r.ok) return r;
  var out = { ok: true, destino: r.destino, destino_nombre: dest.nombre || String(b.destino || '').trim().split(',')[0] || r.destino.split(',')[0],
    enlace: r.enlace, enlace_app: r.enlace_app, falta_destino: r.falta_destino, aviso: r.aviso };
  var lat = Number(b.lat), lng = Number(b.lng);
  if (isFinite(lat) && isFinite(lng) && (lat || lng)) {
    try {
      var f = Maps.newDirectionFinder().setLanguage('es').setOrigin(lat, lng);
      f = dest.lat != null ? f.setDestination(dest.lat, dest.lng) : f.setDestination(dest.texto);
      var dr = f.setMode(Maps.DirectionFinder.Mode.DRIVING).getDirections(), leg = dr && dr.routes && dr.routes[0] && dr.routes[0].legs && dr.routes[0].legs[0];
      if (leg) {
        out.minutos_viaje = Math.max(1, Math.round(((leg.duration && leg.duration.value) || 0) / 60));
        out.fin = { lat: leg.end_location.lat, lng: leg.end_location.lng };
      }
    } catch (e) { console.error('transporteUber_: ' + e); }
  }
  if (!out.fin && dest.lat != null) out.fin = { lat: dest.lat, lng: dest.lng };
  return out;
}

/* La herramienta de cliente de la voz (la corre la app, TransporteEnCurso.swift; vozDefHerramientas_ en voz.js la suma).
   El prompt de voz está lleno: las reglas van solo aquí, en la descripción (como guia.js). */
function vozTransporteHerramientas_() {
  var s = function (d) { return { type: 'string', description: d }; };
  return [
    { type: 'client', name: 'pedir_transporte', expects_response: true, response_timeout_secs: 25, disable_interruptions: false,
      pre_tool_speech: 'off', force_pre_tool_speech: false,
      description: '«Llévame a…», «tráeme un Uber», «pídeme un carro a casa». Llámala con destino y SIN medio si Juan no dijo cómo va: la app muestra en pantalla las opciones (Uber, carro, caminando, bici, bus); di solo «¿Cómo te vas?». ' +
        'Con medio uber la app abre Uber con la ruta lista para que Juan confirme (no pagas nada) y abre la pantalla del viaje: di «Te dejé el Uber listo, confirma y dime en cuántos minutos llega». ' +
        'Con otro medio es la Guía de camino (mismas reglas que guiar_camino). Si responde necesita_casa, pregunta la dirección de su casa y vuelve a llamarla con guardar_casa. ' +
        'minutos: cuando Juan diga en cuánto llega el Uber. que: recogido | cancelar | estado («¿cuánto falta?»). Nunca digas «ya llegaste» por tu cuenta. ' +
        'Úsala SOLO si la FICHA DE QUIEN LLAMA dice «ESTÁS EN LA APP DE ALMA».',
      parameters: { type: 'object', required: [], properties: {
        destino: s('A dónde va, como lo dijo («casa», «Parque Central, Antigua Guatemala»).'),
        medio: { type: 'string', enum: ['uber', 'carro', 'caminando', 'bici', 'bus'], description: 'Solo si Juan dijo cómo va (taxi = uber; moto = carro).' },
        minutos: { type: 'number', description: 'En cuántos minutos llega el Uber, cuando Juan lo diga.' },
        que: { type: 'string', enum: ['recogido', 'cancelar', 'estado'], description: 'recogido: ya lo recogió · cancelar: termina el viaje · estado: cuánto falta.' },
        guardar_casa: s('La dirección de su casa, solo si la acaba de decir (después de necesita_casa).') } } }
  ];
}
