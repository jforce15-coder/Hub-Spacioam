/* El precio y el sí del Modo creador (T2 y T4 de specs/2026-12-31-creador-hojas-animacion; R-02 y R-05).
   Pasar un panel a still o animar el paso entre dos stills cuesta. Aquí se decide si se puede y cuánto sale; la página solo lo muestra.
     creadorPrecio { id, que: 'still'|'paso', ns } → { precio, partidas, falta, sello }   gratis: cuenta con la escena guardada
     creadorSi { sello, precio, si: true }         → el toque de Juan en el botón que dice ese precio
   El Hub no le cree a la página: vuelve a leer la escena y las hojas del Drive, exige la hoja aprobada de quienes salen, y el sí vale
   una sola vez, por 10 minutos, para esa cuenta exacta; el último precio visto es el único que vale, y lo que ya se está haciendo no se
   vuelve a pedir. Si algo cambió, se niega y hay que ver el precio otra vez.
   TODAVÍA NO GENERA: después del sí responde «apagado». Encenderlo es otro PR, con el sí de Juan y con el tope del mes que él diga
   (R-05: hoy no hay uno para imágenes y video, y aquí no se inventa).
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
var CREADOR_LAMINAS_ = 4;                             // la hoja a color: giro, caras, acciones y datos (las que caben como referencia)
var CREADOR_PASO_MODELO_ = 'wan2.2-kf2v-flash';       // empieza en un still y acaba en el otro
var CREADOR_PASO_SEG_ = 5;                            // el modelo solo hace 5 segundos; 720P, US$0,036 cada uno (página de precios de Model Studio, International)
var CREADOR_CURSO_MS_ = 30 * 60000;
function creadorDolar_(usd) { return 'US$' + (Math.round(usd * 100) / 100).toFixed(2).replace('.', ','); }

/* La cuenta, con lo que hay en el Drive ahora. falta: lo que hay que hacer antes (con algo ahí, no hay sello y no hay sí). */
function creadorCuenta_(que, id, ns) {
  var a = CREADOR_ID_RE_.test(id) ? creadorArchivo_('escena-' + id + '.json') : null; if (!a) return { error: 'No está esa escena.' };
  var e = JSON.parse(a.getBlob().getDataAsString()), H = creadorLeerHojas_(), falta = [], partidas = [], usd = 0, usa = {}, sin = {}, paneles = e.paneles || [], hechos = creadorLeerHechos_(id), curso = creadorEnCurso_(), modelo = CREADOR_PASO_MODELO_;
  function pide(t) { if (falta.indexOf(t) < 0) falta.push(t); }
  function suma(t, u) { usd += u; partidas.push({ texto: t, precio: creadorDolar_(u) }); }
  function panel(n) { return paneles.filter(function (p) { return Number(p.n) === n; })[0]; }
  /* Solo cuenta como aprobada la hoja que está en hojas.json: lo que diga la escena de sí misma no alcanza. */
  function exigeHojas(p) {
    (p.figuras || []).forEach(function (g) {
      if (!g || g.tipo !== 'persona') return;
      if (!g.personaje) return pide('Di quién sale en el panel ' + p.n + '.');
      var pj = (e.personajes || []).filter(function (x) { return x && String(x.id).toLowerCase() === String(g.personaje).toLowerCase(); })[0];
      var h = pj && pj.ref === true && pj.hoja && CREADOR_HOJA_RE_.test(String(pj.hoja.id)) ? H[pj.hoja.id] : null;
      if (h) {   // la misma hoja, la misma versión y el mismo nombre que quedaron guardados
        if (h.version === Number(pj.hoja.version) && h.firma === String(pj.hoja.firma) && h.personaje.nombre === creadorHojaLimpia_({ nombre: pj.nombre }).nombre) usa[h.id] = h;
        else pide('La hoja de ' + h.personaje.nombre + ' cambió: tráela otra vez de «Mis personajes».');
        return;
      }
      var nom = String((pj && pj.nombre) || g.personaje).slice(0, 40); sin[nom] = 1; pide('Aprueba la hoja de ' + nom + '.');
    });
  }
  /* Un still hecho por el Hub vale si su panel y las hojas de quienes salen siguen iguales. */
  function vale(n) {
    var p = panel(n), h = hechos[n]; if (!p || !h || h.firma !== creadorFirmaPanel_(p)) return false;
    return (p.figuras || []).every(function (g) { if (!g || g.tipo !== 'persona') return true; var pj = (e.personajes || []).filter(function (x) { return x && String(x.id).toLowerCase() === String(g.personaje).toLowerCase(); })[0], j = pj && pj.hoja; return !!j && !!H[j.id] && (h.hojas || {})[j.id] === H[j.id].version; });
  }
  if (e.video) pide('En un Video de artista los stills van por su propio camino.');
  if (que === 'still') {
    if (!e.fase || e.fase === 'storyboard') pide('Pasa primero a Movie still.');
    ns = ns.filter(function (n) { return !vale(n); }); if (!ns.length) pide('Esos stills ya están hechos.');   // lo hecho no se paga otra vez
    ns.forEach(function (n) { var p = panel(n); if (!p) pide('No está el panel ' + n + '.'); else exigeHojas(p); });
    modelo = creadorModeloImagen_(); var una = genPrecioImagen_(modelo, '2K', genPreciosProp_());
    if (ns.length) suma(ns.length === 1 ? 'El still ' + ns[0] : ns.length + ' stills', una * ns.length);
    /* También la de quien todavía no la tiene aprobada: el precio que se ve primero es el completo. */
    Object.keys(usa).filter(function (k) { return usa[k].color !== usa[k].version; }).map(function (k) { return usa[k].personaje.nombre; }).concat(Object.keys(sin))
      .forEach(function (n) { suma('Hoja a color de ' + n + ', una sola vez', una * CREADOR_LAMINAS_); });
  } else {
    ns.forEach(function (n) {
      [n, n + 1].forEach(function (k) {
        var p = panel(k); if (!p) return pide('El panel ' + n + ' no tiene siguiente.');
        exigeHojas(p); if (!vale(k)) pide('Haz primero el still ' + k + '.');
      });
      suma('Del ' + n + ' al ' + (n + 1) + ', ' + CREADOR_PASO_SEG_ + ' segundos', genPrecioVideo_(CREADOR_PASO_MODELO_, CREADOR_PASO_SEG_, genPreciosProp_()));
    });
  }
  var claves = ns.map(function (n) { var k = que + ':' + id + ':' + n; if (curso[k]) pide((que === 'paso' ? 'El paso del ' : 'El still ') + n + ' ya se está haciendo.'); return k; });
  /* La hoja a color se aparta también: dos stills del mismo personaje a la vez, aunque sean de otra escena, no la pagan dos veces. */
  if (que === 'still') Object.keys(usa).forEach(function (h) {
    if (usa[h].color === usa[h].version) return;
    var k = 'hoja:' + h + ':' + usa[h].version; if (curso[k]) pide('La hoja a color de ' + usa[h].personaje.nombre + ' ya se está haciendo: espera a que termine.'); claves.push(k);
  });
  var ata = JSON.stringify([que, id, ns, modelo, ns.map(panel), que === 'paso' ? ns.map(function (n) { return panel(n + 1); }) : 0, Object.keys(usa).sort().map(function (k) { return [k, usa[k].version]; }), usd]);
  return { usd: usd, precio: creadorDolar_(usd), partidas: partidas, falta: falta, ns: ns, modelo: modelo, claves: claves,
    huella: Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, ata, Utilities.Charset.UTF_8)) };
}
/* Lo que se ve en un panel: ni sus segundos ni sus notas vuelven viejo su still. */
function creadorFirmaPanel_(p) {
  var s = JSON.parse(JSON.stringify(p.still || {})); delete s.hecho;
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify([p.encuadre, p.camara, p.fondo, p.figuras, p.palabra, s]), Utilities.Charset.UTF_8));
}
/* Los stills que hizo el Hub en esa escena, por panel: { firma: creadorFirmaPanel_, hojas: { <hoja>: versión } }. Lo escribe solo el Hub al generarlos (T2); la escena que manda la página no cuenta. */
function creadorLeerHechos_(id) { var a = creadorArchivo_('stills-' + id + '.json'); return a ? JSON.parse(a.getBlob().getDataAsString()) || {} : {}; }

function creadorPrecioApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var que = b.que === 'paso' ? 'paso' : b.que === 'still' ? 'still' : '', id = String(b.id || '');
  var ns = (Array.isArray(b.ns) ? b.ns : []).map(Number).filter(function (n, i, l) { return n >= 1 && n <= 40 && n === Math.floor(n) && l.indexOf(n) === i; }).sort(function (x, y) { return x - y; });
  if (!que || !ns.length) return { ok: false, error: 'Toca primero qué quieres hacer.' };
  var c; try { c = creadorCuenta_(que, id, ns); } catch (e) { return { ok: false, error: 'No pude sacar la cuenta. Intenta otra vez en un momento.' }; }
  if (c.error) return { ok: false, error: c.error };
  var r = { ok: true, que: que, ns: c.ns, precio: c.precio, partidas: c.partidas, falta: c.falta, encendido: false };
  if (!c.falta.length) { r.sello = Utilities.getUuid(); CacheService.getScriptCache().put('creador_si', JSON.stringify({ sello: r.sello, que: que, id: id, ns: c.ns, precio: c.precio, huella: c.huella }), 600); }
  return r;
}
function creadorSiApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var sello = String(b.sello || ''), otra = ' No se hizo nada ni se cobró nada: mira el precio otra vez.';
  if (b.si !== true || !/^[a-z0-9-]{10,40}$/i.test(sello)) return { ok: false, error: 'Falta tu sí al precio.' + otra };
  /* Dentro del candado solo se revisa y se aparta (rápido); se genera afuera, para no dejar al Hub esperando. */
  var R = conCandado_(function () {
    var K = CacheService.getScriptCache(), v = null; try { v = JSON.parse(K.get('creador_si') || 'null'); } catch (e) {}
    if (!v || v.sello !== sello) return { ok: false, error: 'Ese precio ya venció.' + otra };
    K.remove('creador_si');   // un sí vale una vez, salga bien o mal
    var c; try { c = creadorCuenta_(v.que, v.id, v.ns); } catch (e) { return { ok: false, error: 'No pude revisar la cuenta.' + otra }; }
    if (c.error || c.falta.length) return { ok: false, error: (c.error || c.falta[0]) + ' No se hizo nada ni se cobró nada.' };
    if (c.huella !== v.huella || c.precio !== v.precio || String(b.precio || '') !== c.precio) return { ok: false, error: 'La escena o el precio cambió.' + otra };
    try { creadorApartar_(c.claves, true); } catch (e) { return { ok: false, error: 'No pude apartar el trabajo.' + otra }; }
    return { ok: true, que: v.que, id: v.id, ns: c.ns, modelo: c.modelo, claves: c.claves };
  }, { ocupado: { ok: false, error: 'El Hub está guardando otra cosa.' + otra } });
  if (!R.ok) return R;
  /* Si se corta a medias no se suelta: queda apartado hasta que venza, para que nadie lo pague dos veces sin saber si salió. */
  var r; try { r = creadorHacer_(R); } catch (e) { return { ok: false, error: 'No supe si terminó. Espera media hora y revisa antes de volver a intentarlo.' }; }
  conCandado_(function () { creadorApartar_(R.claves, false); }, { ocupado: null });
  return r;
}
/* Aquí va la generación cuando se encienda, SIEMPRE fuera del candado y con R.modelo fijo (T2: generarImagen_ con { modelo } y las láminas;
   si responde clase «modelo», creadorModeloFalta_ y se pide otro sí con el precio nuevo. T4: generarVideo_ con los dos cuadros; el video
   termina después, así que se suelta cuando termine su tarea). Hoy no llama a nadie. */
function creadorHacer_(R) { return { ok: false, apagado: true, error: 'Todavía no está encendido: no se hizo nada y no se cobró nada.' }; }

/* Lo que se está haciendo ahora, por panel y por hoja a color: { 'still:<escena>:<n>' | 'hoja:<hoja>:<versión>': hasta cuándo }. Lo vencido se borra solo. */
function creadorEnCurso_() {
  var m = JSON.parse(PropertiesService.getScriptProperties().getProperty('CREADOR_EN_CURSO') || '{}') || {}, ya = Date.now();
  Object.keys(m).forEach(function (k) { if (!(m[k] > ya)) delete m[k]; });
  return m;
}
function creadorApartar_(claves, si) {   // siempre dentro de conCandado_
  var m = creadorEnCurso_(); claves.forEach(function (k) { if (si) m[k] = Date.now() + CREADOR_CURSO_MS_; else delete m[k]; });
  PropertiesService.getScriptProperties().setProperty('CREADOR_EN_CURSO', JSON.stringify(m));
}
/* El modelo que se aprueba es el que se usa. Si Google dice que no existe, se anota 6 horas y el precio siguiente ya sale con el que sigue. */
function creadorModeloImagen_() {
  var no = CacheService.getScriptCache().get('creador_sin_modelo') || '', l = genImagenModelos_(PropertiesService.getScriptProperties().getProperty('GEN_IMAGEN_MODELO'));
  return l.filter(function (m) { return no.split(',').indexOf(m) < 0; })[0] || l[0];
}
function creadorModeloFalta_(modelo) {
  var K = CacheService.getScriptCache(), no = K.get('creador_sin_modelo'); K.put('creador_sin_modelo', (no ? no + ',' : '') + modelo, 21600);
  return { ok: false, otro_precio: true, error: 'Ese modelo ya no está. No se cobró nada: mira el precio nuevo y di que sí otra vez.' };
}
