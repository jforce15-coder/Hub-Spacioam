/* ═══ KINDLE · LOS BOTONES DE CASA Y MÚSICA DESDE KOREADER (Juan, 29-nov-2026, Ronda 5) ═══════════════════════════════
   Las pantallas Casa y Música del tablero (kindlemenu.js) tienen botones. El complemento de KOReader manda un toque por
   el Worker (POST /accion, la llave de la pantalla solo en X-Kindle-Llave) y llega aquí por kpResponder_ (op «accion»)
   con la pantalla ya revisada. Reglas:
   · Quién puede: lo dice el perfil de la llave (kpfPerfil_ de kindleperfil.js, 2-dic-2026): Casa, Música y Mis temas,
     el principal y la familia (Mis temas guarda en la Lectura de ESE perfil: la de un Kindle de familia nunca cambia la
     del principal, #1170 T5). Y siempre una pantalla que creó el administrador principal de HOY (su campo «por»): si
     cambia el principal, no hace nada.
   · Casa (Ronda 6 · Casa C, por dispositivo): el Kindle no manda un id, un nombre de Google ni una frase: manda la zona
     tocada («d3e» = el dispositivo 3 de su boleto, encender; e/a prender y apagar, m/s − y +, r/z seguir y pausar la música,
     x parar toda la casa; «d3c4» = el color 4 de la paleta fija CASA_COLORES_, Ronda 7) y el BOLETO que el Hub le dio con esa imagen (8 hexadecimales, 10 min, de un solo uso, atado a
     la huella de la llave de esa pantalla). El Hub busca el dispositivo en lo que mostró y lo pasa por casaDispEjecutar_
     (casadispositivos.js: la lista cerrada de la hoja CASA_DISPOSITIVOS, sus plantillas fijas, el freno de 1 s y el tope
     por hora). «revisar» y «actualizar» solo le preguntan a Google cómo están los de la pestaña que se ve (sin boleto: no
     mandan nada a la casa). La pestaña, la vista y la página no pasan por aquí (kindlepantalla.js, campo nav).
   · Música: solo anterior, play, pausa y siguiente (musicaControl_, sin dispositivos ni playlists) y como mucho 20
     toques por minuto.
   Arreglos del Kindle (Juan, 29-nov: «Ese botón ya no vale» confundía):
   · El boleto guarda también la huella corta de cada dispositivo (kmFirma_ de kindlewidgets.js). Si la lista de Casa
     cambió desde que se dibujó la pantalla, el Hub manda igual la orden si el dispositivo sigue en la lista (mismo id); si
     ya no está, no manda nada y pide refrescar (refrescar: true) sin culpar a nadie.
   · Un boleto vencido, usado o de otra pantalla nunca manda nada: responde refrescar: true y el Kindle baja Casa otra vez
     y repite el toque solo si el botón sigue ahí (tablero_pantalla.lua).
   · Cada toque gasta su boleto y la respuesta trae uno NUEVO para los mismos botones (10 min, un uso, la misma llave):
     se puede tocar otro botón enseguida sin volver a bajar la pantalla.
   · Los textos son cortos y dicen lo que pasó: «Listo: …», «No se pudo: …», «Un momento: …».
   · Lectura · Mis temas (Ronda 10): «Listo» manda { accion: lectura_temas, z: la máscara en hexadecimal } y aquí se
     guardan los temas marcados de ese perfil (lecturaFavoritosMascara_ con pf.lectura: solo temas de su catálogo, de 1
     a LECTURA_MAX_ACTIVOS_). Sin boleto: no manda nada a la casa ni a nadie.
   Check: .github/kindle-pantalla.js (sección 9). Nombres con kx. */
var KX_BOLETO_S_ = 600, KX_MUSICA_MIN_ = 20;
var KX_CONTROLES_ = { anterior: 'previous', play: 'play', pausa: 'pause', siguiente: 'next' };
var KX_ACCIONES_ = ['casa', 'musica', 'lectura_temas', 'idioma'];
var KX_LLAVE_VIEJA_ = 'No se pudo: esta llave no la creó el administrador principal de hoy. Crea otra en la app de Alma: Ajustes → Kindle.';
var KX_NO_PERFIL_ = {};
var KX_REFRESCAR_ = 'Actualizando Casa…';
var KX_MUSICA_HECHO_ = { play: 'Listo: sonando.', pause: 'Listo: en pausa.', next: 'Listo: siguiente canción.', previous: 'Listo: canción anterior.' };

/* El boleto de los dispositivos de Casa de esa imagen (sus id y sus huellas cortas; los id nunca salen del Hub). */
function kxCasaBoleto_(d, ids, firmas) {
  var t = Utilities.getUuid().replace(/-/g, '').slice(0, 8).toLowerCase();
  CacheService.getScriptCache().put('kx_cb_' + t, JSON.stringify({ h: d.huella, c: ids, e: Array.isArray(firmas) ? firmas : [] }), KX_BOLETO_S_);
  return t;
}
function kxMinuscula_(t) { t = String(t || '').trim(); return t.charAt(0).toLowerCase() + t.slice(1); }
/* Lo que hizo un toque, en simple («prendido», «brillo 60 %», «22°», «volumen 40»…). i: el idioma de la llave (kiT_). */
var KX_HECHO_ = { encender: 'prendido', apagar: 'apagado', reanudar: 'sonando', pausa: 'en pausa', parar: 'música parada en toda la casa' };
function kxCasaHecho_(r, i) {
  if (r.control === 'menos' || r.control === 'mas') return r.tipo === 'aire' ? r.valor + '°' : r.tipo === 'musica' ? kiT_(i, 'volumen {n}', { n: r.valor }) : kiT_(i, 'brillo {n} %', { n: r.valor });
  if (r.control === 'color') return kiT_(i, 'color {c}', { c: kxMinuscula_(r.color ? kiT_(i, r.color) : kiT_(i, 'cambiado')) });
  return KX_HECHO_[r.control] ? kiT_(i, KX_HECHO_[r.control]) : kiT_(i, 'hecho');
}
/* Lo que respondió casaDispEjecutar_ → { ok, texto | error } corto y en simple, en el idioma de la llave (i). */
function kxCasaRespuesta_(r, i) {
  var n = String(r.etiqueta || kiT_(i, 'Casa'));
  if (r.ok && r.resultado === 'no_cumplido') return { ok: false, error: kiT_(i, 'No se pudo: el Asistente dijo que no pudo con {n}.', { n: n }) };
  if (r.ok && r.resultado === 'sin_confirmar') return { ok: true, texto: kiT_(i, 'Mandado: {n}, {hecho}. La casa no lo confirmó.', { n: n, hecho: kxCasaHecho_(r, i) }) };
  if (r.ok) return { ok: true, texto: kiT_(i, 'Listo: {n}, {hecho}.', { n: n, hecho: kxCasaHecho_(r, i) }) };
  var e = String(r.error || '');
  if (/un segundo/i.test(e)) return { ok: false, error: kiT_(i, 'Un momento: un botón por segundo.') };
  if (/no respondi|no pude hablar|el puente respondi|intenta de nuevo/i.test(e)) return { ok: false, error: kiT_(i, 'No se pudo: la casa no respondió, prueba otra vez.') };
  return { ok: false, error: kiT_(i, 'No se pudo: {e}', { e: kxMinuscula_(kivO_(i, e || 'la casa no respondió, prueba otra vez.', 'la casa no respondió, prueba otra vez.')) }) };
}

/* op «accion»: { accion: casa, z (zona «d3e»: el dispositivo 3 del boleto y la letra del control, o «d3c4»: el color 4; o «revisar» y
   «actualizar»: preguntarle a Google el estado), t (boleto) } | { accion: musica, control } →
   { ok, texto, boleto, cambio } o { ok:false, error, refrescar, boleto }. */
function kxAccion_(d, c) {
  var accion = String(c.accion || ''), pf = kpfPerfil_(d);
  if (KX_ACCIONES_.indexOf(accion) < 0) return { ok: false, estado: 400, error: kiT_(pf, 'Esa acción no existe.') };
  if (!pf.permite(accion)) return { ok: false, estado: 403, error: KX_NO_PERFIL_[accion] || kiT_(pf, 'No se pudo: este Kindle no hace eso.') };
  if (!pf.puede(accion)) return { ok: false, estado: 403, error: kiT_(pf, KX_LLAVE_VIEJA_) };
  if (accion === 'casa') {
    var z = String(c.z || '');
    if (z === 'revisar' || z === 'actualizar') {
      /* Corregir el estado de lo que se ve (la pestaña elegida en esta pantalla): solo preguntas de plantilla al puente. */
      var vis = kmCasa_({ huella: d.huella }).visibles, rv = casaDispRevisar_(vis, z === 'actualizar');
      return rv.ok ? { ok: true, texto: kivO_(pf, String(rv.texto || 'Listo.'), 'Listo.'), cambio: !!rv.cambio } : { ok: false, estado: 200, error: kiT_(pf, 'No se pudo: {e}', { e: kxMinuscula_(kivO_(pf, rv.error || 'la casa no respondió.', 'la casa no respondió.')) }) };
    }
    var t = String(c.t || ''), m = /^d(\d{1,2})([eamsrzx]|c[0-7])$/.exec(z);
    if (!/^[a-f0-9]{8}$/.test(t) || !m) return { ok: false, estado: 409, refrescar: true, error: kiT_(pf, KX_REFRESCAR_) };
    var i = Number(m[1]), cache = CacheService.getScriptCache(), k = 'kx_cb_' + t, b = null;
    try { b = JSON.parse(cache.get(k) || 'null'); } catch (e) {}
    try { cache.remove(k); } catch (e) {}
    if (!b || b.h !== d.huella || !Array.isArray(b.c) || i >= b.c.length) return { ok: false, estado: 409, refrescar: true, error: kiT_(pf, KX_REFRESCAR_) };
    /* El dispositivo que se vio, en la lista de AHORA: el mismo id (su huella corta lo confirma). */
    var ahora = kmCasa_({ huella: d.huella }), j = ahora.ids.indexOf(String(b.c[i] || '')), f = String((b.e || [])[i] || '');
    if (j < 0 && f) j = ahora.firmas.indexOf(f);
    var id = j >= 0 ? String(ahora.ids[j] || '') : '';
    if (!id || !CASA_DISP_ID_RX_.test(id)) return { ok: false, estado: 409, refrescar: true, error: kiT_(pf, 'Casa cambió: ya están los dispositivos nuevos.') };
    var r = casaDispEjecutar_('Kindle (KOReader) · ' + d.nombre, 'kindle', id, m[2]), o = kxCasaRespuesta_(r, pf.idioma);
    o.boleto = kxCasaBoleto_(d, b.c, b.e);   // los mismos dispositivos de la pantalla, para el próximo toque
    if (!o.ok) o.estado = 200;
    return o;
  }
  if (accion === 'musica') {
    var ctl = KX_CONTROLES_[String(c.control || '')];
    if (!ctl) return { ok: false, estado: 400, error: kiT_(pf, 'Ese control no existe: solo anterior, play, pausa y siguiente.') };
    var cm = CacheService.getScriptCache(), km = 'kx_mus_' + Math.floor(Date.now() / 60000), n = Number(cm.get(km) || 0);
    if (n >= KX_MUSICA_MIN_) return { ok: false, estado: 429, error: kiT_(pf, 'Un momento: demasiados toques seguidos.') };
    cm.put(km, String(n + 1), 120);
    var m = musicaControl_({ control: ctl });
    if (m.ok) return { ok: true, texto: /ya estaba/i.test(String(m.hecho || '')) ? kivO_(pf, String(m.hecho), KX_MUSICA_HECHO_[ctl]) : kiT_(pf, KX_MUSICA_HECHO_[ctl]) };
    var sinDisp = typeof MUSICA_SIN_DISPOSITIVO_ !== 'undefined' && m.error === MUSICA_SIN_DISPOSITIVO_;
    return { ok: false, estado: 200, error: sinDisp ? kiT_(pf, 'No se pudo: no hay ningún Spotify despierto. Ábrelo en el teléfono y prueba otra vez.') : kiT_(pf, 'No se pudo: {e}', { e: kxMinuscula_(kivO_(pf, m.error || 'Spotify no respondió, prueba otra vez.', 'Spotify no respondió, prueba otra vez.')) }) };
  }
  if (accion === 'idioma') {   // 9-dic-2026 (kindleidioma.js): Ajustes del tablero → Idioma · Language
    var di = kiCambiar_(d.id, String(c.i || ''));
    if (!di) return { ok: false, estado: 400, error: kiT_(d, 'Ese idioma no existe: español o inglés.') };
    return { ok: true, texto: kiT_(di, 'Listo: el tablero queda en español.'), idioma: kiIdioma_(di) };
  }
  if (accion === 'lectura_temas') {   // Ronda 10 · Mis temas: «Listo» guarda los temas marcados (z = la máscara; lectura.js valida contra el catálogo)
    var rt = lecturaFavoritosMascara_(String(c.z || ''), pf);   // #1170 T5: en la Lectura de ESE perfil
    if (!rt.ok) return { ok: false, estado: 200, error: kiT_(pf, 'No se pudo: {e}', { e: kxMinuscula_(kivO_(pf, rt.error, 'vuelve a abrir Mis temas.')) }) };
    return { ok: true, texto: rt.favoritos.length === 1 ? kiT_(pf, 'Listo: {n} tema para la Lectura del sábado.', { n: 1 }) : kiT_(pf, 'Listo: {n} temas para la Lectura del sábado.', { n: rt.favoritos.length }) };
  }
  return { ok: false, estado: 400, error: kiT_(pf, 'Esa acción no existe.') };
}
