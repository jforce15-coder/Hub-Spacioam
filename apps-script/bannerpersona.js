/* ═══ BANNER DE LOS 4: PARA QUIÉN ES (Juan, 24-dic-2026: «los banners tienen que adaptarse al usuario, ubicación… gustos,
   intereses, proyectos. Siempre van a ser los mismos ejemplos, pero va a cambiar dependiendo del usuario») ═══════════
   Qué temas le importan a esta persona, contados con palabras de lo suyo: sus notas, sus proyectos y lo que le ha pedido a
   Los 4. Sin IA y sin gasto. Sale solo { zona, ciudad, temas: { musica: 9, … } }: ningún texto suyo viaja en esta respuesta,
   y nada va a otro servicio. La foto y el ejemplo los elige la página con js/alma-banner.js, de la colección de Alma.
   Va dentro de progreso_lista (progreso.js) y se guarda 6 h por persona. Revisión: .github/banner-los-4.js.
   Decisión 201 (docs/decisiones/201-fotos-y-banner-de-alma.md) */
var BANNER_TEMAS_ = {
  deporte: /\b(deportes?|correr|gimnasio|entrenar|entrenamiento|bicicletas?|bici|futbol|tenis|padel|maraton|yoga|ejercicios?|zapatillas|skydive|paracaidismo)\b/,
  mar: /\b(surf|playas?|mar|buceo|costa|velero|kayak)\b/,
  cafe: /\b(cafe|cafes|cafeteria|cafetera|espresso|barista)\b/,
  cocina: /\b(cocina|cocinar|recetas?|recetario|restaurantes?|cenas?|chef|horno)\b/,
  musica: /\b(musica|canciones|cancion|jam|guitarra|piano|jazz|conciertos?|spotify|audifonos|sintetizador)\b/,
  familia: /\b(familia|familiar|hijos?|hijas?|ninos|ninas|colegio|escuela|montessori|crianza|parent)\b/,
  arte: /\b(arte|museos?|ceramica|pintura|ilustracion|fotos?|fotografia|camara|cine|video|storyboard)\b/,
  casa: /\b(reformas?|remodelar|remodelacion|muebles?|lamparas?|decoracion|arquitectura|maquetas?|obra)\b/,
  negocio: /\b(negocios?|empresa|clientes?|facturas?|permisos?|marca|local|tienda|socios?)\b/,
  viaje: /\b(viajes?|viajar|vuelos?|hotel|hoteles|aeropuerto|trenes|boletos?)\b/ };
var BANNER_TEXTOS_MAX_ = 400, BANNER_SEG_ = 21600;

function bannerNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
/* Cuántos textos tocan cada tema (uno por texto, aunque lo repita). Pura. */
function bannerTemas_(textos) {
  var r = {};
  (textos || []).slice(0, BANNER_TEXTOS_MAX_).forEach(function (t) {
    t = bannerNorm_(t); Object.keys(BANNER_TEMAS_).forEach(function (k) { if (BANNER_TEMAS_[k].test(t)) r[k] = (r[k] || 0) + 1; });
  });
  return r;
}
/* nombres: los de sus proyectos, que progresoLista_ ya leyó. Si algo falla, va sin temas y la página usa el de todos. */
function bannerPersona_(adm, nombres) {
  var email = String(adm && adm.email || '').toLowerCase(); if (!email) return null;
  var zona = jornadaZona_(adm), c = CacheService.getScriptCache(), k = 'banner1_' + vivoClave_(email), v = c.get(k), temas = null;
  if (v) { try { temas = JSON.parse(v); } catch (e) { temas = null; } }
  if (!temas) {
    var textos = [], entero = true;
    try { notasMias_(email).forEach(function (n) { if (n.estado !== 'quitada') textos.push(n.tema + ' ' + n.texto); }); } catch (e) { entero = false; console.error('banner notas: ' + e); }
    try { if (adm.principal) cuatroInformesLeer_(80).forEach(function (i) { textos.push(i.objetivo); }); } catch (e) { entero = false; console.error('banner Los 4: ' + e); }
    temas = bannerTemas_(textos.slice(0, 250).concat(nombres || []));
    if (entero) c.put(k, JSON.stringify(temas), BANNER_SEG_);
  }
  return { zona: zona, ciudad: (KP_CIUDADES_[zona] || {}).n || '', temas: temas };
}
