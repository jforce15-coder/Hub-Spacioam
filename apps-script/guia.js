/* ═══ GUÍA DE CAMINO (pedido pc1794926294829, issue #661) ═══════════════════════════════════════════════════════════
   Juan: «Alma debe dar direcciones por voz, preguntando el medio de transporte y recordando preferencias para guiar paso a
   paso justo a tiempo, mostrando mapa en la app».
   · Quién guía: la app de iPhone (alma-app, GuiaCamino.swift). En la llamada, Alma usa la herramienta de cliente
     guiar_camino (vozGuiaHerramientas_, abajo); la app manda su ubicación a la acción guiaCamino, abre el mapa y dice cada
     paso al oído cuando Juan llega a ese punto (justo a tiempo), con la voz de Alma, también con el teléfono bloqueado.
   · El medio de transporte: caminando, carro, bici o bus. Si Juan no lo dice, se usa el que eligió la última vez para ese
     mismo lugar y, si no, el último que usó; la primera vez Alma pregunta (necesita_modo). Lo que elige se recuerda
     (Propiedad GUIA_PREF_<huella del correo>: { modo, destinos: { lugar: modo } }, 30 lugares como mucho).
   · La ruta: Google Maps de Apps Script (Maps.newDirectionFinder, sin llave), en español, desde donde está el teléfono.
     El lugar se busca primero cerca de él (unos 50 km) y si no, donde sea.
   · Desde el Modo calle: «¿cómo llego a…?», «llévame a…» abre la llamada sin la IA (guiaPideCamino_ en calle.js) y Alma
     sigue con guiar_camino.
   · Las reglas van en la descripción de la herramienta, no en el prompt (el presupuesto de la voz ya está lleno).
   · Guardia (#946, Juan 20-nov-2026): en «guíame a casa» Alma inventó giros y dijo «ya llegaste» sin confirmarlo, y
     contestaba los turnos «...» del ruido repitiendo preguntas. Ahora pregunta a la app (donde: true → próximo paso, cuánto
     falta, llego), la app le pasa cada paso del GPS con la llamada abierta y «...» es skip_turn.
   · Guardia (#1667, 13-dic-2026): enlaces de Google Maps (se sigue la redirección y se sacan coordenadas o nombre), nombres
     de sitios (geocodificador → Places → OpenStreetMap, cerca de Juan) y «lo que te mandé por chat» (el último enlace que
     escribió Juan). */

/* maps = el valor de Maps.DirectionFinder.Mode (en minúsculas: con 'WALKING' Apps Script responde «Argumento no válido: mode»). */
var GUIA_MODOS_ = {
  caminando: { maps: 'walking', texto: 'caminando' },
  carro: { maps: 'driving', texto: 'en carro' },
  bici: { maps: 'bicycling', texto: 'en bici' },
  bus: { maps: 'transit', texto: 'en bus' }
};
var GUIA_LUGARES_ = 30;   // cuántos lugares con su medio se recuerdan
var GUIA_PASOS_ = 90;     // lo más que se manda a la app (con los avisos y los «vas bien» de los puntos de referencia)

/* «a pie», «en moto», «en Uber», «transporte público»… → caminando | carro | bici | bus | '' */
function guiaModo_(t) {
  t = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (!t.trim()) return '';
  if (/camin|a pie|andando|walk/.test(t)) return 'caminando';
  if (/bici|bicicleta|bike|cicl/.test(t)) return 'bici';
  if (/\bbus\b|camioneta|transmetro|transporte publico|publico|metro|tren|transit/.test(t)) return 'bus';
  if (/carro|auto|coche|manej|moto|uber|taxi|driv|car\b/.test(t)) return 'carro';
  return '';
}

function guiaClaveLugar_(destino) {
  return String(destino || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}
function guiaPropPref_(email) {
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(email || '').toLowerCase());
  return 'GUIA_PREF_' + Utilities.base64EncodeWebSafe(h).replace(/=+$/, '').slice(0, 16);
}
function guiaPrefLeer_(email) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(guiaPropPref_(email)) || '{}') || {}; } catch (e) { return {}; }
}
/* Recuerda el medio: el general y el de ese lugar (el más reciente al final; se borran los más viejos). */
function guiaPrefGuardar_(email, destino, modo) {
  var p = guiaPrefLeer_(email), k = guiaClaveLugar_(destino);
  p.modo = modo; p.destinos = p.destinos || {};
  if (k) { delete p.destinos[k]; p.destinos[k] = modo; }
  var ks = Object.keys(p.destinos); while (ks.length > GUIA_LUGARES_) delete p.destinos[ks.shift()];
  try { PropertiesService.getScriptProperties().setProperty(guiaPropPref_(email), JSON.stringify(p)); } catch (e) { console.error('guiaPrefGuardar_: ' + e); }
  return p;
}
/* El medio recordado: { modo, por: 'lugar' | 'ultimo' } o null. */
function guiaPrefModo_(email, destino) {
  var p = guiaPrefLeer_(email), k = guiaClaveLugar_(destino);
  if (k && p.destinos && GUIA_MODOS_[p.destinos[k]]) return { modo: p.destinos[k], por: 'lugar' };
  if (GUIA_MODOS_[p.modo]) return { modo: p.modo, por: 'ultimo' };
  return null;
}

/* Lo que Google escribe en HTML («Gira a la <b>derecha</b> en <b>5a Av</b><div>El destino está a la derecha</div>»)
   → una frase para decir al oído. */
function guiaTexto_(html) {
  var t = String(html || '').replace(/<div[^>]*>/gi, '. ').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ').replace(/\s+\./g, '.').replace(/\.\s*\./g, '.').trim();
  return t ? t.replace(/[.\s]+$/, '') + '.' : '';
}
/* Un tramo en bus: «Toma el bus 101 hacia Centro en la parada X. Bájate en Y, después de 6 paradas.» */
function guiaTextoBus_(st) {
  var d = st.transit_details || {}, l = d.line || {}, v = (l.vehicle && l.vehicle.name) || 'bus';
  var linea = l.short_name || l.name || '', n = Number(d.num_stops || 0);
  var t = 'Toma el ' + String(v).toLowerCase() + (linea ? ' ' + linea : '') + (d.headsign ? ' hacia ' + d.headsign : '') +
    (d.departure_stop && d.departure_stop.name ? ' en la parada ' + d.departure_stop.name : '') + '.';
  if (d.arrival_stop && d.arrival_stop.name) t += ' Bájate en ' + d.arrival_stop.name + (n ? ', después de ' + n + (n === 1 ? ' parada' : ' paradas') : '') + '.';
  return t;
}
/* Los pasos de Google → [{ texto, lat, lng, metros, seg, antes? }] (el punto es donde se hace la maniobra: el inicio del paso).
   En bus, los tramos a pie traen sus propios pasos: se aplanan. */
function guiaPasos_(leg) {
  var out = [];
  (leg.steps || []).forEach(function (st) {
    if (st.travel_mode === 'TRANSIT') {
      out.push({ texto: guiaTextoBus_(st), lat: st.start_location.lat, lng: st.start_location.lng, metros: st.distance ? st.distance.value : 0, seg: st.duration ? st.duration.value : 0, bus: true });
      /* Bajarse: se avisa antes (antes, en metros), porque en el bus 40 m es tarde. */
      var bajar = st.transit_details && st.transit_details.arrival_stop;
      if (st.end_location) out.push({ texto: 'Prepárate para bajarte' + (bajar && bajar.name ? ' en ' + bajar.name : '') + '.', lat: st.end_location.lat, lng: st.end_location.lng, metros: 0, seg: 0, antes: 350 });
      return;
    }
    var subs = st.steps && st.steps.length ? st.steps : [st];
    subs.forEach(function (s) {
      var t = guiaTexto_(s.html_instructions || st.html_instructions); if (!t || !s.start_location) return;
      out.push({ texto: t, lat: s.start_location.lat, lng: s.start_location.lng, metros: s.distance ? s.distance.value : 0, seg: s.duration ? s.duration.value : 0,
        maniobra: String(s.maneuver || ''), tramo: (s.polyline && s.polyline.points) || '' });
    });
  });
  return out;
}

/* ── Puntos de referencia (pedido pc1795047765857, issue #839) ──────────────────────────────────────────────────────
   Juan: «a diferencia de Google, que usáramos landmarks para guiar: nombres de tiendas cercanas, monumentos». Con la ruta
   de Google se buscan, en UNA consulta gratis a OpenStreetMap (Overpass), los lugares con nombre junto a cada cruce y a
   mitad de los tramos largos. Con ellos la guía suma, sin cambiar la app (usa `antes`, que ya entiende):
     · Aviso antes del cruce: «Sigue recto hasta la farmacia Galeno; ahí cruzas a la izquierda. Yo te aviso.»
     · En el cruce: «Ahora, en la farmacia Galeno: cruza a la izquierda hacia 5a Avenida.»
     · A mitad de un tramo largo: «Excelente, vas bien: vas a ver la tienda de tabacos La Esquina. Sigue recto.»
   Sin referencia cerca, el aviso dice los metros y el cruce queda como lo dice Google («gira» → «cruza», como en Guatemala).
   El bus no lleva referencias (lo guían sus paradas). GUIA_REFERENCIAS = 0 lo apaga; en la reserva del cupo no se busca. */
/* Anticipación (Juan, 20-nov-2026, #925): «media cuadra de anticipación caminando y en bicicleta, una cuadra en vehículo; con
   los otros, normal». Cada cruce se dice ANTES de llegar (anticipa, en metros: una cuadra son unos 100 m) y empieza con
   cuánto falta: «En media cuadra, en la farmacia Galeno, cruza a la izquierda hacia 5a Avenida». Primero la referencia;
   el nombre de la calle va después, como dato extra. En bus no cambia (anticipa 0: el paso se dice en su punto). */
var GUIA_REF_ = {   // aviso: metros antes del cruce del primer aviso · anticipa: cuándo se dice el cruce · cerca: qué tan lejos puede estar la referencia
  caminando: { aviso: 120, anticipa: 50, cerca: 35, umbral: 25 },
  bici: { aviso: 180, anticipa: 50, cerca: 40, umbral: 45 },
  carro: { aviso: 450, anticipa: 100, cerca: 60, umbral: 150 },
  bus: { aviso: 120, anticipa: 0, cerca: 35, umbral: 40 }   // los tramos a pie del viaje en bus
};
var GUIA_REF_PUNTOS_ = 40;   // lo más que se consulta a OpenStreetMap por ruta
var GUIA_REF_URL_ = 'https://overpass-api.de/api/interpreter';
/* Qué es cada lugar de OpenStreetMap → [cómo se nombra, importancia 1-3]. Lo que no está aquí no sirve de referencia
   (parqueos, bancas, basureros…), salvo cualquier tienda (shop), que es «la tienda». */
var GUIA_REF_TIPOS_ = {
  'amenity=pharmacy': ['la farmacia', 3], 'amenity=bank': ['el banco', 3], 'amenity=fuel': ['la gasolinera', 3],
  'amenity=place_of_worship': ['la iglesia', 3], 'amenity=marketplace': ['el mercado', 3], 'amenity=hospital': ['el hospital', 3],
  'amenity=townhall': ['la municipalidad', 3], 'amenity=fountain': ['la fuente', 3], 'amenity=university': ['la universidad', 3],
  'amenity=school': ['el colegio', 2], 'amenity=clinic': ['la clínica', 2], 'amenity=restaurant': ['el restaurante', 2],
  'amenity=fast_food': ['el restaurante', 2], 'amenity=cafe': ['el café', 2], 'amenity=bar': ['el bar', 1],
  'amenity=cinema': ['el cine', 2], 'amenity=theatre': ['el teatro', 2], 'amenity=police': ['la estación de policía', 2],
  'amenity=post_office': ['el correo', 2], 'amenity=library': ['la biblioteca', 2],
  'shop=supermarket': ['el supermercado', 3], 'shop=mall': ['el centro comercial', 3], 'shop=tobacco': ['la tienda de tabacos', 2],
  'shop=bakery': ['la panadería', 2], 'shop=hardware': ['la ferretería', 2], 'shop=convenience': ['la tienda', 2], 'shop=*': ['la tienda', 2],
  'tourism=museum': ['el museo', 3], 'tourism=hotel': ['el hotel', 2], 'tourism=viewpoint': ['el mirador', 2],
  'tourism=attraction': ['', 3], 'tourism=artwork': ['', 2],
  'historic=monument': ['el monumento', 3], 'historic=memorial': ['el monumento', 3], 'historic=church': ['la iglesia', 3],
  'historic=ruins': ['las ruinas', 3], 'historic=*': ['', 3],
  'leisure=park': ['el parque', 3], 'leisure=stadium': ['el estadio', 3], 'leisure=sports_centre': ['el centro deportivo', 2]
};
function guiaRefNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
/* Las etiquetas de un lugar → { texto: «la farmacia Galeno», peso } o null. */
function guiaRefNombre_(tags) {
  tags = tags || {}; var nombre = String(tags.name || '').replace(/\s+/g, ' ').trim();
  if (!nombre || nombre.length > 40) return null;
  var tipo = null;
  ['historic', 'tourism', 'leisure', 'amenity', 'shop'].some(function (k) {
    if (!tags[k]) return false;
    tipo = GUIA_REF_TIPOS_[k + '=' + tags[k]] || GUIA_REF_TIPOS_[k + '=*'] || null;
    return !!tipo;
  });
  if (!tipo) return null;
  var dicho = tipo[0]; if (!dicho) return { texto: nombre, peso: tipo[1] };
  var art = dicho.split(' ')[0], sust = dicho.split(' ').slice(1).join(' ');
  /* «Farmacia Galeno» ya dice qué es: «la Farmacia Galeno», no «la farmacia Farmacia Galeno». «La Esquina» no: «la tienda
     de tabacos La Esquina». */
  var ya = guiaRefNorm_(nombre).indexOf(guiaRefNorm_(sust.split(' ')[0])) === 0;
  return { texto: ya && !/^(el|la|los|las) /i.test(nombre) ? art + ' ' + nombre : dicho + ' ' + nombre, peso: tipo[1] };
}

/* La línea codificada de Google → [{ lat, lng }]. */
function guiaDecodificar_(s) {
  s = String(s || ''); var out = [], i = 0, lat = 0, lng = 0;
  function uno() { var r = 0, sh = 0, c; do { if (i >= s.length) return null; c = s.charCodeAt(i++) - 63; r |= (c & 31) << sh; sh += 5; } while (c >= 32); return (r & 1) ? ~(r >> 1) : (r >> 1); }
  while (i < s.length) { var a = uno(), b = uno(); if (a === null || b === null) break; lat += a; lng += b; out.push({ lat: lat / 1e5, lng: lng / 1e5 }); }
  return out;
}
function guiaMetros_(a, b) {
  var r = 6371000, k = Math.PI / 180, dLat = (b.lat - a.lat) * k, dLng = (b.lng - a.lng) * k;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * k) * Math.cos(b.lat * k) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)));
}
/* El punto que está a la mitad (en metros) de una línea, o null. */
function guiaMitad_(linea) {
  var pts = guiaDecodificar_(linea); if (pts.length < 2) return null;
  var total = 0, i; for (i = 1; i < pts.length; i++) total += guiaMetros_(pts[i - 1], pts[i]);
  var falta = total / 2;
  for (i = 1; i < pts.length; i++) {
    var d = guiaMetros_(pts[i - 1], pts[i]);
    if (d >= falta) { var t = d ? falta / d : 0; return { lat: pts[i - 1].lat + (pts[i].lat - pts[i - 1].lat) * t, lng: pts[i - 1].lng + (pts[i].lng - pts[i - 1].lng) * t }; }
    falta -= d;
  }
  return pts[pts.length - 1];
}

/* «turn-left», «Gira a la izquierda…» → «a la izquierda» | «a la derecha» | '' (seguir recto o rotonda no lleva aviso). */
function guiaGiro_(maniobra, texto) {
  var m = String(maniobra || '');
  if (/left/.test(m)) return 'a la izquierda';
  if (/right/.test(m)) return 'a la derecha';
  if (m) return '';
  var t = guiaRefNorm_(texto);
  if (/^(gira|dobla|cruza)[^.]*izquierda/.test(t)) return 'a la izquierda';
  if (/^(gira|dobla|cruza)[^.]*derecha/.test(t)) return 'a la derecha';
  return '';
}
/* En Guatemala se «cruza» a la izquierda: «Gira a la izquierda…» → «Cruza a la izquierda…». */
function guiaCruza_(texto) {
  return String(texto || '').replace(/^Gira ligeramente/, 'Cruza un poco').replace(/^Gira bruscamente/, 'Cruza bien').replace(/^Gira /, 'Cruza ');
}
function guiaMinus_(t) { t = String(t || ''); return t.charAt(0).toLowerCase() + t.slice(1); }
function guiaRedondeo_(m) { return m >= 1000 ? (Math.round(m / 100) / 10 + ' kilómetros').replace('.', ',') : Math.max(50, Math.round(m / 50) * 50) + ' metros'; }

/* Los lugares con nombre cerca de los puntos (una sola consulta a Overpass, guardada 6 h) → [{ texto, peso, lat, lng }]. */
function guiaLugaresCerca_(puntos, radio) {
  if (!puntos.length) return [];
  var q = '[out:json][timeout:6];(' + puntos.map(function (p) {
    return 'nwr(around:' + radio + ',' + p.lat.toFixed(5) + ',' + p.lng.toFixed(5) + ')[name][~"^(shop|amenity|tourism|historic|leisure)$"~"."];';
  }).join('') + ');out center tags 400;';
  var c = null, k = 'guia_ref_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, q)).slice(0, 22);
  try { c = CacheService.getScriptCache(); var v = c.get(k); if (v) return JSON.parse(v); } catch (e) {}
  var r = uf_(GUIA_REF_URL_, { method: 'post', payload: { data: q }, muteHttpExceptions: true, headers: { 'User-Agent': 'SpacioAM-Hub/1.0 (guia de camino)' } }, 'Guía');
  if (r.getResponseCode() !== 200) { console.error('guiaLugaresCerca_: Overpass ' + r.getResponseCode()); return []; }
  var out = [];
  (JSON.parse(r.getContentText()).elements || []).forEach(function (el) {
    var n = guiaRefNombre_(el.tags), lat = el.lat != null ? el.lat : el.center && el.center.lat, lng = el.lon != null ? el.lon : el.center && el.center.lon;
    if (n && lat != null && lng != null) out.push({ texto: n.texto, peso: n.peso, lat: Number(lat), lng: Number(lng) });
  });
  try { if (c) c.put(k, JSON.stringify(out).slice(0, 95000), 21600); } catch (e) {}
  return out;
}
/* La mejor referencia junto al punto (cerca, importante y que no se haya usado) → su texto o ''. */
function guiaRefJunto_(lugares, p, cerca, usados) {
  var mejor = null, nota = Infinity;
  lugares.forEach(function (l) {
    var d = guiaMetros_(p, l); if (d > cerca || usados[guiaRefNorm_(l.texto)]) return;
    var n = d - 15 * l.peso; if (n < nota) { nota = n; mejor = l; }
  });
  if (!mejor) return '';
  usados[guiaRefNorm_(mejor.texto)] = 1;
  return mejor.texto;
}

/* Los pasos de Google → los mismos con los avisos antes del cruce, el cruce con su referencia y los «vas bien» a mitad
   de los tramos largos → { pasos, referencias }. */
function guiaConReferencias_(pasos, modo) {
  var cfg = GUIA_REF_[modo] || GUIA_REF_.caminando, sinRef = { pasos: pasos, referencias: 0 };
  try { if (PropertiesService.getScriptProperties().getProperty('GUIA_REFERENCIAS') === '0') return sinRef; } catch (e) {}
  try { if (typeof cupoEnReserva_ === 'function' && cupoEnReserva_().si) return sinRef; } catch (e) {}
  var cerca = Math.max(cfg.umbral, cfg.anticipa), largo = 3 * cfg.aviso + 2 * cerca;          // un tramo así de largo lleva su «vas bien» a la mitad
  var puntos = [];
  pasos.forEach(function (p, i) {
    if (p.bus) return;
    if (i > 0) puntos.push({ lat: p.lat, lng: p.lng });
    if (p.metros >= largo && p.tramo) { p.mitad = guiaMitad_(p.tramo); if (p.mitad) puntos.push(p.mitad); }
  });
  var lugares = [];
  try { lugares = guiaLugaresCerca_(puntos.slice(0, GUIA_REF_PUNTOS_), cfg.cerca); } catch (e) { console.error('guiaLugaresCerca_: ' + e); }
  var out = [], usados = {}, refs = 0;
  pasos.forEach(function (p, i) {
    var mitad = p.mitad; delete p.mitad;
    if (p.bus || p.antes) { out.push(p); return; }
    if (i > 0) {
      var ref = guiaRefJunto_(lugares, p, cfg.cerca, usados), giro = guiaGiro_(p.maniobra, p.texto), ant = pasos[i - 1];
      if (ref) refs++;
      /* Aviso antes del cruce, si el tramo que llega es largo (si no, se diría justo después del paso anterior). */
      var avisa = giro && !ant.bus && ant.metros >= cfg.aviso + cerca + 60;
      if (avisa) out.push({ texto: ref ? 'Sigue recto hasta ' + ref + '; ahí cruzas ' + giro + '. Yo te aviso.' : 'Sigue recto; en unos ' + guiaRedondeo_(cfg.aviso) + ' cruzas ' + giro + '. Yo te aviso.',
        lat: p.lat, lng: p.lng, metros: 0, seg: 0, antes: cfg.aviso, aviso: true, giro: p.giro });
      var t = guiaCruza_(p.texto);
      /* La referencia primero y la calle después («en la tienda Polo, cruza a la izquierda hacia 6a Calle»); guiaAnticipar_
         le pone delante cuánto falta. */
      p.texto = ref ? 'En ' + ref + ', ' + guiaMinus_(t) : t;
      if (ref) p.referencia = ref;
    }
    out.push(p);
    /* A mitad de un tramo largo: «vas bien» con lo que va a ver (se dice un poco antes de llegar a eso). */
    if (mitad) {
      var r2 = guiaRefJunto_(lugares, mitad, cfg.cerca, usados);
      if (r2) { refs++; out.push({ texto: (i ? 'Excelente, vas bien' : 'Vas bien') + ': vas a ver ' + r2 + '. Sigue recto.', lat: mitad.lat, lng: mitad.lng, metros: 0, seg: 0, antes: Math.round(cfg.aviso / 2), referencia: r2, giro: 'recto' }); }
    }
  });
  return { pasos: out, referencias: refs };
}

/* Qué flecha muestra la pantalla de la guía: izquierda | derecha | vuelta | rotonda | recto | bus | bajar. */
function guiaGiroCodigo_(p) {
  if (p.bus) return 'bus';
  if (p.antes) return 'bajar';
  var m = String(p.maniobra || '');
  if (/uturn/.test(m)) return 'vuelta';
  if (/roundabout/.test(m)) return 'rotonda';
  var g = guiaGiro_(m, p.texto);
  return g === 'a la izquierda' ? 'izquierda' : g === 'a la derecha' ? 'derecha' : 'recto';
}
/* Anticipación (Juan, 20-nov-2026): el cruce se dice media cuadra antes caminando y en bici, una cuadra antes en carro,
   y la frase empieza con cuánto falta. Si el tramo de antes es corto, se dice al terminarlo (nunca encima del paso
   anterior) y empieza con «Ahora». El primer paso (lo dice Alma al empezar), los avisos, los «vas bien» y el bus no cambian. */
function guiaAnticipar_(pasos, modo) {
  var cfg = GUIA_REF_[modo] || GUIA_REF_.caminando; if (!cfg.anticipa) return pasos;
  var previo = null;   // el último paso de verdad (no aviso ni «vas bien»)
  pasos.forEach(function (p, i) {
    if (p.antes || p.aviso) return;
    if (i > 0 && !p.bus && previo && !previo.bus) {
      var m = Math.round(Math.max(25, Math.min(cfg.anticipa, (previo.metros || 0) - 20)));
      p.antes = m;
      p.texto = (m >= 90 ? 'En una cuadra, ' : m >= 40 ? 'En media cuadra, ' : 'Ahora, ') + guiaMinus_(p.texto);
    }
    previo = p;
  });
  return pasos;
}

/* Guardia 13-dic-2026 (#1667): Juan mandó un enlace corto de Google Maps (maps.app.goo.gl) y dijo «Paseo Gulliver»; el
   geocodificador no abre enlaces ni encuentra nombres de sitios. Ahora: enlace → se sigue la redirección y se sacan las
   coordenadas o el nombre; nombre → geocodificador, luego Places (si hay GOOGLE_MAPS_KEY), luego OpenStreetMap, primero
   cerca de Juan. Sin agregar «Guatemala» al texto (regla del 4-dic): el sesgo va por bounds, viewbox o locationBias. */
var GUIA_ENLACE_RX_ = /https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|g\.co\/kgs)\S*/i;
var GUIA_COORD_RX_ = /(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/;

/* Coordenadas «14.6, -90.5» sin más letras → { lat, lng } o null. */
function guiaCoordTexto_(t) {
  t = String(t || ''); var m = t.match(GUIA_COORD_RX_);
  if (!m || /[a-záéíóúñ]/i.test(t.replace(m[0], ''))) return null;
  return guiaPunto_(m[1], m[2]);
}
function guiaPunto_(a, b) {
  var la = Number(a), ln = Number(b);
  return isFinite(la) && isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180 && (la || ln) ? { lat: la, lng: ln } : null;
}

/* Lo que dice una URL de Google Maps, sin red → { lat, lng [, nombre] } | { nombre [, cerca_lat, cerca_lng] } | null.
   Orden: !3d!4d (el lugar marcado) → q/query/destination/daddr/ll → /place/ o el destino de /dir/ → @lat,lng. */
function guiaDeUrl_(u) {
  u = String(u || '');
  var dec = function (s) { s = String(s).replace(/\+/g, ' '); try { return decodeURIComponent(s).trim(); } catch (e) { return s.trim(); } };
  var lugar = u.match(/\/place\/([^\/@?#]+)/), m = u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/), c = m && guiaPunto_(m[1], m[2]);
  if (c) { if (lugar) c.nombre = dec(lugar[1]); return c; }
  var nombre = '';
  ['q', 'query', 'destination', 'daddr', 'll'].some(function (k) {
    var p = u.match(new RegExp('[?&]' + k + '=([^&#]+)')); if (!p) return false;
    var v = dec(p[1]), n = v.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/); c = n && guiaPunto_(n[1], n[2]); if (c) return true;
    if (k !== 'll' && v) nombre = v;
    return !!nombre;
  });
  if (c) return c;
  if (!nombre) { m = lugar || u.match(/\/dir\/[^\/]*\/([^\/@?#]+)/); if (m) nombre = dec(m[1]); }
  m = u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/); var at = m && guiaPunto_(m[1], m[2]);
  if (nombre) { var o = { nombre: nombre }; if (at) { o.cerca_lat = at.lat; o.cerca_lng = at.lng; } return o; }
  return at || null;
}

/* Abre el enlace (maps.app.goo.gl → google.com/maps/…): hasta 4 saltos sin seguir solo, leyendo Location. */
function guiaAbrirEnlace_(url) {
  var u = String(url || ''), d = guiaDeUrl_(u);
  try {
    for (var i = 0; i < 4 && !(d && d.lat); i++) {
      var r = uf_(u, { followRedirects: false, muteHttpExceptions: true, headers: { 'User-Agent': 'Mozilla/5.0' } }, 'Guía');
      if (!/^30[12378]$/.test(r.getResponseCode())) break;
      var h = (r.getAllHeaders ? r.getAllHeaders() : r.getHeaders()) || {}, loc = [].concat(h.Location || h.location || '')[0];
      if (!loc) break;
      u = loc.charAt(0) === '/' ? (u.match(/^https?:\/\/[^\/]+/) || [''])[0] + loc : String(loc);
      d = guiaDeUrl_(u) || d;
    }
  } catch (e) { console.error('guiaAbrirEnlace_: ' + e); }
  return d;
}

/* Places de Google (Text Search), solo si ya hay GOOGLE_MAPS_KEY. Si la API no está habilitada, null (cae a OpenStreetMap). */
function guiaPlaces_(texto, lat, lng) {
  try {
    var key = PropertiesService.getScriptProperties().getProperty('GOOGLE_MAPS_KEY'); if (!key) return null;
    var r = uf_('https://places.googleapis.com/v1/places:searchText', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location' },
      payload: JSON.stringify({ textQuery: texto, languageCode: 'es', maxResultCount: 1, locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: 50000 } } }) }, 'Guía');
    if (r.getResponseCode() !== 200) { console.error('guiaPlaces_: ' + r.getResponseCode() + ' ' + String(r.getContentText()).slice(0, 200)); return null; }
    var p = ((JSON.parse(r.getContentText() || '{}').places) || [])[0], loc = p && p.location;
    if (!loc || typeof loc.latitude !== 'number') return null;
    var n = (p.displayName && p.displayName.text) || texto, dir = String(p.formattedAddress || '').split(',')[0].trim();
    if (dir && n.indexOf(dir) < 0) n += ', ' + dir;
    return { lat: loc.latitude, lng: loc.longitude, nombre: n };
  } catch (e) { console.error('guiaPlaces_: ' + e); return null; }
}

/* OpenStreetMap (Nominatim), una sola consulta cerca de Juan (como distOSM_, sin país ni espera). */
function guiaOSM_(texto, lat, lng) {
  try {
    var d = 0.45, vb = (lng - d) + ',' + (lat + d) + ',' + (lng + d) + ',' + (lat - d);
    var r = uf_('https://nominatim.openstreetmap.org/search?format=json&limit=1&email=hola@spacioam.com&accept-language=es&bounded=1&viewbox=' + vb + '&q=' + encodeURIComponent(texto), { muteHttpExceptions: true }, 'Guía');
    var g = (JSON.parse(r.getContentText() || '[]') || [])[0];
    var p = g && guiaPunto_(g.lat, g.lon); if (!p) return null;
    p.nombre = String(g.display_name || texto).split(',').slice(0, 2).join(',');
    return p;
  } catch (e) { console.error('guiaOSM_: ' + e); return null; }
}

/* El lugar, primero cerca de donde está Juan (unos 50 km), luego donde sea → { lat, lng, nombre [, buscado] }, null o
   { error: 'enlace' }. Orden (#1667): enlace de Google Maps → coordenadas → geocodificador cerca → Places → OpenStreetMap →
   geocodificador donde sea. Se guarda 6 h en caché: al recalcular, la app vuelve a mandar el mismo destino. */
function guiaLugar_(destino, lat, lng) {
  destino = String(destino || '').trim();
  var cache = null, ck = '';
  try {
    cache = CacheService.getScriptCache();
    ck = 'guia_lugar_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, destino.toLowerCase() + '|' + lat.toFixed(2) + '|' + lng.toFixed(2))).slice(0, 22);
    var v = cache.get(ck); if (v) return JSON.parse(v);
  } catch (e) { cache = null; }
  var guarda = function (o) { if (o && cache) { try { cache.put(ck, JSON.stringify(o), 21600); } catch (e) { /* sin caché */ } } return o || null; };
  var t0 = Date.now(), buscado = destino, bl = lat, bg = lng, enlace = destino.match(GUIA_ENLACE_RX_), deEnlace = false;
  if (enlace) {
    var e = guiaAbrirEnlace_(enlace[0]);
    if (!e) return { error: 'enlace' };
    if (typeof e.lat === 'number') return guarda({ lat: e.lat, lng: e.lng, nombre: e.nombre || 'el lugar del enlace', buscado: e.nombre || 'el lugar del enlace' });
    buscado = e.nombre; deEnlace = true;
    if (typeof e.cerca_lat === 'number') { bl = e.cerca_lat; bg = e.cerca_lng; }
  }
  var cc = guiaCoordTexto_(buscado);
  if (cc) { cc.nombre = 'el punto que mandaste'; return guarda(cc); }
  var d = 0.45, cerca = function (p) { return p && Math.abs(p.lat - bl) < d && Math.abs(p.lng - bg) < d; };
  var conBuscado = function (p) { if (p && deEnlace) p.buscado = buscado; return p; };
  var geo = function (conBounds) {
    try {
      var gc = Maps.newGeocoder().setLanguage('es'); if (conBounds) gc.setBounds(bl - d, bg - d, bl + d, bg + d);
      var r = gc.geocode(buscado), g = r && r.status === 'OK' && r.results && r.results[0];
      return g && g.geometry ? { lat: g.geometry.location.lat, lng: g.geometry.location.lng, nombre: String(g.formatted_address || buscado).split(',').slice(0, 2).join(',') } : null;
    } catch (err) { console.error('guiaLugar_: ' + err); return null; }
  };
  var a = geo(true); if (cerca(a)) return guarda(conBuscado(a));
  var b = guiaPlaces_(buscado, bl, bg); if (cerca(b)) return guarda(conBuscado(b));
  var c = Date.now() - t0 > 9000 ? null : guiaOSM_(buscado, bl, bg); if (cerca(c)) return guarda(conBuscado(c));
  return guarda(conBuscado(geo(false) || a || b || c));
}

/* «La dirección que te mandé por chat» (#1667): el Hub busca lo último que Juan escribió con un enlace o coordenadas. */
var GUIA_DEL_CHAT_RX_ = /(te (lo |la )?(mand|envi|pas|compart|escrib)[eéa]|por (el )?(chat|whats|whatsapp|mensaje)|(el|ese) (enlace|link)|la (ubicaci[oó]n|direcci[oó]n) que)/i;
function guiaDelChat_(email) {
  try {
    if (typeof opFilas_ !== 'function') return '';
    var filas = opFilas_(email, 60) || [], desde = Date.now() - 12 * 3600 * 1000;
    for (var i = filas.length - 1; i >= 0; i--) {
      var f = filas[i]; if (!f || f.de !== 'yo') continue;
      var ts = new Date(f.ts).getTime(); if (isFinite(ts) && ts < desde) break;
      var t = String(f.texto || ''), m = t.match(GUIA_ENLACE_RX_); if (m) return m[0];
      var c = t.match(GUIA_COORD_RX_); if (c) return c[1] + ',' + c[2];
    }
  } catch (e) { console.error('guiaDelChat_: ' + e); }
  return '';
}

/* La ruta → { ok, ... } o { ok: false, error }. */
function guiaRuta_(destino, lat, lng, modo) {
  var lugar = guiaLugar_(destino, lat, lng);
  if (lugar && lugar.error === 'enlace') return { ok: false, error: 'No pude abrir el enlace de Google Maps. Pídele a Juan el nombre del lugar o la dirección (no le leas el enlace).' };
  if (!lugar) return { ok: false, error: (GUIA_ENLACE_RX_.test(destino) ? 'No encontré el lugar del enlace' : 'No encontré «' + destino + '»') + '. Pídele a Juan el nombre completo o la dirección.' };
  var f = Maps.newDirectionFinder().setLanguage('es').setOrigin(lat, lng).setDestination(lugar.lat, lugar.lng).setMode(GUIA_MODOS_[modo].maps);
  if (modo === 'bus') f.setDepart(new Date());
  var r = f.getDirections(), ruta = r && r.status === 'OK' && r.routes && r.routes[0], leg = ruta && ruta.legs && ruta.legs[0];
  if (!leg) return { ok: false, sin_ruta: true, error: 'Google no tiene ruta ' + GUIA_MODOS_[modo].texto + ' hasta ' + lugar.nombre + (r && r.status ? ' (' + r.status + ')' : '') + '. Ofrécele otro medio.' };
  var pasos = guiaPasos_(leg);
  if (!pasos.length) return { ok: false, error: 'La ruta vino sin pasos.' };
  var refs = 0;
  pasos.forEach(function (p) { p.giro = guiaGiroCodigo_(p); });
  try { var cr = guiaConReferencias_(pasos, modo); pasos = cr.pasos; refs = cr.referencias; } catch (e) { console.error('guiaConReferencias_: ' + (e.stack || e)); }
  pasos = guiaAnticipar_(pasos, modo);
  pasos = pasos.slice(0, GUIA_PASOS_).map(function (p) { delete p.maniobra; delete p.tramo; return p; });
  return { ok: true, destino: lugar.nombre, modo: modo, modo_texto: GUIA_MODOS_[modo].texto,
    minutos: Math.max(1, Math.round(((leg.duration && leg.duration.value) || 0) / 60)), metros: (leg.distance && leg.distance.value) || 0,
    pasos: pasos, fin: { lat: leg.end_location.lat, lng: leg.end_location.lng }, linea: (ruta.overview_polyline && ruta.overview_polyline.points) || '',
    referencias: refs, fuente: 'Google Maps' + (refs ? ' · puntos de referencia de OpenStreetMap' : ''), buscado: lugar.buscado || undefined };
}

/* guiaCamino { destino, modo?, lat, lng } → la ruta para la app, o { ok: true, necesita_modo: true } la primera vez.
   El medio que dice Juan se recuerda; si no lo dice, va el recordado (recordado: 'lugar' | 'ultimo'). */
function guiaCamino_(ses, b) {
  b = b || {};
  var adm = chatSesAdm_(ses); if (!adm) return { ok: false, error: 'session' };
  var destino = String(b.destino || '').trim().slice(0, 200), lat = Number(b.lat), lng = Number(b.lng);
  if (!destino) return { ok: false, error: 'Falta a dónde va.' };
  if (!isFinite(lat) || !isFinite(lng) || (!lat && !lng)) return { ok: false, error: 'Sin la ubicación del teléfono.' };
  /* «A casa»: la Casa guardada (transporte.js; Decisión 111 (docs/decisiones/111-mandado-transporte.md)); sin ella, Alma pregunta la dirección y vuelve con guardar_casa. */
  if (b.guardar_casa) { var gc = transporteCasaGuardar_(adm.email, b.guardar_casa); if (!gc.ok) return gc; }
  if (TRANSPORTE_CASA_RX_.test(destino)) {
    var casa = transporteCasa_(adm.email);
    if (!casa) return { ok: true, necesita_casa: true, instruccion: 'Pregúntale a Juan la dirección de su casa y vuelve a llamar con guardar_casa.' };
    destino = casa.direccion;
  }
  var delChat = false;   // #1667: «guíame a la dirección que te mandé por chat»
  if (GUIA_DEL_CHAT_RX_.test(destino) && !GUIA_ENLACE_RX_.test(destino)) {
    var del = guiaDelChat_(adm.email);
    if (!del) return { ok: false, error: 'No encontré un enlace ni una dirección en lo último que Juan mandó por chat. Pídele el nombre del lugar.' };
    destino = del; delChat = true;
  }
  var dicho = guiaModo_(b.modo), modo = dicho, recordado = '';
  if (!modo) { var p = guiaPrefModo_(adm.email, destino); if (p) { modo = p.modo; recordado = p.por; } }
  if (!modo) return { ok: true, necesita_modo: true, opciones: ['caminando', 'carro', 'bici', 'bus'] };
  var out;
  try { out = guiaRuta_(destino, lat, lng, modo); } catch (e) { console.error('guiaCamino_: ' + (e.stack || e)); out = { ok: false, error: 'Google Maps falló: ' + String(e.message || e).slice(0, 120) }; }
  /* Solo lo que Juan eligió, y solo si hubo ruta. Con un enlace o coordenadas se recuerda el nombre que salió, no la URL (#1667). */
  if (dicho && out.ok) guiaPrefGuardar_(adm.email, (GUIA_ENLACE_RX_.test(destino) || guiaCoordTexto_(destino)) && out.destino ? out.destino : destino, dicho);
  if (recordado) out.recordado = recordado;
  if (delChat && out.ok) { out.del_chat = true; if (!out.buscado) out.buscado = out.destino; }
  return out;
}

/* ═══ CÓMO LLEGAR EN EL CHAT (pedido pc1795047612596, #838) ═══
   Juan: «Siempre es desde mi ubicación actual, tómalo en cuenta». En el chat (Hub, app, WhatsApp) el Hub no sabe dónde
   está el teléfono, así que Alma no calcula la ruta: manda los enlaces de Google Maps, Apple Maps y Waze SIN origen, y el
   mapa sale desde donde esté Juan al tocarlo. Nunca le pregunta desde dónde ni pone una propiedad u oficina de salida;
   solo si él nombra otro punto («desde el aeropuerto») va como origen. El medio: el que dice, o el que eligió la última
   vez para ese lugar (GUIA_PREF_, igual que la Guía de camino); si no hay, Maps usa el suyo. */
var GUIA_AQUI_RX_ = /^\s*(desde\s+)?(mi ubicaci[oó]n( actual)?|aqu[ií]|donde estoy|ubicaci[oó]n actual|my location|current location)?\s*$/i;
var GUIA_LINK_MODO_ = { caminando: ['walking', 'w'], carro: ['driving', 'd'], bici: ['bicycling', 'w'], bus: ['transit', 'r'] };
/* El medio dicho en el pedido («en bici a la escuela», «voy caminando»), para cuando el modelo no lo pasa en modo (guardia
   4-dic-2026, pedido pc1796399207361: Juan pidió ir EN BICICLETA y el enlace salió con travelmode=walking, el recordado,
   porque calcular_distancia no tenía modo). Solo «en/a + medio» o «caminando/manejando»: «la tienda de bicis» no cuenta. */
var GUIA_MODO_DICHO_RX_ = /\b(?:en|a|por)\s+(?:la\s+|el\s+|mi\s+)?(bici|bicicleta|bicis|carro|auto|coche|moto|bus|camioneta|transmetro|metro|taxi|uber|pie)\b|\b(caminando|andando|manejando|pedaleando)\b/i;
function guiaModoDicho_(texto) {
  var m = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(GUIA_MODO_DICHO_RX_);
  if (!m) return '';
  var w = m[1] || m[2];
  return w === 'pie' ? 'caminando' : w === 'pedaleando' ? 'bici' : guiaModo_(w);
}
/* calcular_distancia sin propiedad (agente.js) → guiaComoLlegar_(adm, { destino, modo?, origen? }) → { ok, desde, destino, modo, google, apple, waze, como_usarlo } */
function guiaComoLlegar_(adm, inp) {
  inp = inp || {};
  var destino = String(inp.destino || '').trim().slice(0, 200), origen = String(inp.origen || '').trim().slice(0, 200);
  if (!destino) return { ok: false, error: 'Falta a dónde va.' };
  var aqui = GUIA_AQUI_RX_.test(origen), modo = guiaModo_(inp.modo), recordado = '';
  if (modo && adm && adm.email) { try { guiaPrefGuardar_(adm.email, destino, modo); } catch (e) { console.error('guiaComoLlegar_: ' + e); } }
  if (!modo && adm && adm.email) { var p = guiaPrefModo_(adm.email, destino); if (p) { modo = p.modo; recordado = p.por; } }
  var lm = GUIA_LINK_MODO_[modo], e = encodeURIComponent;
  var google = 'https://www.google.com/maps/dir/?api=1' + (aqui ? '' : '&origin=' + e(origen)) + '&destination=' + e(destino) + (lm ? '&travelmode=' + lm[0] : '');
  var apple = 'https://maps.apple.com/?' + (aqui ? '' : 'saddr=' + e(origen) + '&') + 'daddr=' + e(destino) + (lm ? '&dirflg=' + lm[1] : '');
  var out = { ok: true, desde: aqui ? 'tu ubicación actual' : origen, destino: destino, modo: modo ? GUIA_MODOS_[modo].texto : '', google: google, apple: apple,
    como_usarlo: 'Manda el enlace de Google Maps (y el de Apple Maps o Waze si los pide): el mapa arma la ruta ' + (aqui ? 'desde donde está Juan al tocarlo' : 'desde ' + origen) + '. No le preguntes desde dónde.' };
  if (aqui) out.waze = 'https://waze.com/ul?q=' + e(destino) + '&navigate=yes';   // Waze siempre sale desde donde está el teléfono
  if (recordado) out.recordado = recordado;
  return out;
}

/* Modo calle: «¿cómo llego a…?», «llévame a…», «guíame a…», «direcciones para…» → se abre la llamada sin la IA. También
   «activa la navegación hacia…», «navega a…», «ruta hacia…» (compuerta de la voz híbrida, 30-nov-2026: «Activar navegación
   hacia…» iba al modelo rápido y no abría la guía). «La ruta de hoy» o «la ruta de Sucely» (limpieza) no: ahí la ruta solo
   cuenta con «hacia» o «hasta». */
var GUIA_PIDE_RX_ = /(c[oó]mo (llego|me voy|se llega|puedo llegar|hago para llegar) (a|al|hasta|para)\b|ll[eé]vame (a|al|hasta|hacia)\b|gu[ií]ame (a|al|hasta|hacia)\b|(dame|necesito) (las )?(direcciones|indicaciones)|direcciones (a|al|para|hasta|hacia)\b|indicaciones para llegar|(activ|abr|inici|empiez|empez|arranc|pon|prend|encend|enciend)[a-zé]* (la |el )?(navegaci[oó]n|gps|gu[ií]a de camino)\b|\bnaveg(a|ar|ame|amos) (a|al|hasta|hacia)\b|(navegaci[oó]n|ruta|camino) (hacia|hasta)\b)/i;
function guiaPideCamino_(texto) { return GUIA_PIDE_RX_.test(String(texto || '')); }

/* La herramienta de cliente de la voz (la corre la app; vozDefHerramientas_ en voz.js la suma). */
function vozGuiaHerramientas_() {
  var s = function (d) { return { type: 'string', description: d }; };
  return [
    { type: 'client', name: 'guiar_camino', expects_response: true, response_timeout_secs: 20, disable_interruptions: false,
      pre_tool_speech: 'off', force_pre_tool_speech: false,
      description: 'Guía de camino: Juan pide cómo llegar a un lugar («¿cómo llego a…?», «llévame a…»). La app calcula la ruta desde donde está el teléfono, abre el mapa y le dice cada paso al oído justo cuando llega a ese punto, aunque cuelgues o bloquee el teléfono. ' +
        'Llámala con destino y SIN modo si Juan no dijo cómo va: si responde necesita_modo, pregúntale en una frase «¿Vas caminando, en carro, en bici o en bus?» y vuelve a llamarla con su respuesta (se recuerda para la próxima). ' +
        'Si responde error de no encontrar el lugar, pídele a Juan el nombre o la dirección y vuelve a llamarla; no lo mandes a la secretaria ni cuelgues sin guiarlo. ' +
        'Si responde recordado, dilo natural («Te llevo caminando, como la vez pasada») y ofrece cambiar solo si él lo pide. Con la ruta: di en UNA frase cuánto tarda y el primer paso (primer_paso); no leas los demás, la app los dice a tiempo, con puntos de referencia (tiendas, iglesias, monumentos) y cada cruce con anticipación (media cuadra caminando o en bici, una cuadra en carro). ' +
        'Mientras va la guía NO inventes giros ni digas «vas perfecto» o «ya llegaste» por tu cuenta: los pasos te llegan como PASO NUEVO DEL GPS y la llegada solo cuenta si el GPS la confirma (llego: true). «¿Voy bien?», «¿cuánto falta?», «¿ya llegué?» → llámala con donde: true y contesta solo con lo que responde. ' +
        'Un turno «...», ruido o silencio no es Juan hablando: skip_turn, sin repetir preguntas. ' +
        '«Casa» sin dirección guardada responde necesita_casa: pregunta la dirección de su casa y vuelve a llamarla con guardar_casa. ' +
        'detener: true termina la guía. Úsala SOLO si la FICHA DE QUIEN LLAMA dice «ESTÁS EN LA APP DE ALMA».',
      parameters: { type: 'object', required: [], properties: {
        destino: s('A dónde va, con el nombre como lo dijo y la ciudad si ayuda (p. ej. «Parque Central, Antigua Guatemala»). Si Juan mandó un enlace de Google Maps o dice «la dirección / el enlace que te mandé por chat», pasa el enlace tal cual si lo ves; si no lo ves, pasa sus palabras («lo que te mandé por chat»): el Hub busca lo último que mandó.'),
        modo: { type: 'string', enum: ['caminando', 'carro', 'bici', 'bus'], description: 'Solo si Juan dijo cómo va (moto, Uber o taxi = carro).' },
        detener: { type: 'boolean', description: 'true para terminar la guía que va.' },
        donde: { type: 'boolean', description: 'true para saber en qué paso va Juan, cuánto falta y si ya llegó (no cambia la guía).' },
        guardar_casa: s('La dirección de su casa, solo si la acaba de decir (después de necesita_casa).') } } }
  ];
}
