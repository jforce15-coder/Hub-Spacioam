/* El precio y el sí del Modo creador (T2 y T4 de specs/2026-12-31-creador-hojas-animacion; R-02 y R-05).
   Pasar un panel a still o animar el paso entre dos stills cuesta. Aquí se decide si se puede y cuánto sale; la página solo lo muestra.
     creadorPrecio { id, que: 'still'|'paso', ns } → { precio, partidas, falta, sello }   gratis: cuenta con la escena guardada
     creadorSi { sello, precio, si: true }         → el toque de Juan en el botón que dice ese precio
   El Hub no le cree a la página: vuelve a leer la escena y las hojas del Drive, exige la hoja aprobada de quienes salen, y el sí vale
   una sola vez, por 10 minutos, para esa cuenta exacta. Si algo cambió, se niega y hay que ver el precio otra vez.
   TODAVÍA NO GENERA: después del sí responde «apagado». Encenderlo es otro PR, con el sí de Juan y con el tope del mes que él diga
   (R-05: hoy no hay uno para imágenes y video, y aquí no se inventa).
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
var CREADOR_LAMINAS_ = 4;                             // la hoja a color: giro, caras, acciones y datos (las que caben como referencia)
var CREADOR_PASO_MODELO_ = 'wan2.2-kf2v-flash';       // empieza en un still y acaba en el otro
var CREADOR_PASO_SEG_ = 5;
function creadorDolar_(usd) { return 'US$' + (Math.round(usd * 100) / 100).toFixed(2).replace('.', ','); }

/* La cuenta, con lo que hay en el Drive ahora. falta: lo que hay que hacer antes (con algo ahí, no hay sello y no hay sí). */
function creadorCuenta_(que, id, ns) {
  var a = CREADOR_ID_RE_.test(id) ? creadorArchivo_('escena-' + id + '.json') : null; if (!a) return { error: 'No está esa escena.' };
  var e = JSON.parse(a.getBlob().getDataAsString()), H = creadorLeerHojas_(), falta = [], partidas = [], usd = 0, usa = {}, sin = {}, paneles = e.paneles || [];
  function pide(t) { if (falta.indexOf(t) < 0) falta.push(t); }
  function suma(t, u) { usd += u; partidas.push({ texto: t, precio: creadorDolar_(u) }); }
  function panel(n) { return paneles.filter(function (p) { return Number(p.n) === n; })[0]; }
  /* Solo cuenta como aprobada la hoja que está en hojas.json: lo que diga la escena de sí misma no alcanza. */
  function exigeHojas(p) {
    (p.figuras || []).forEach(function (g) {
      if (!g || g.tipo !== 'persona' || !g.personaje) return;
      var pj = (e.personajes || []).filter(function (x) { return x && String(x.id).toLowerCase() === String(g.personaje).toLowerCase(); })[0];
      var h = pj && pj.ref === true && pj.hoja && CREADOR_HOJA_RE_.test(String(pj.hoja.id)) ? H[pj.hoja.id] : null;
      if (h) { usa[h.id] = h; return; }
      var nom = String((pj && pj.nombre) || g.personaje).slice(0, 40); sin[nom] = 1; pide('Aprueba la hoja de ' + nom + '.');
    });
  }
  if (e.video) pide('En un Video de artista los stills van por su propio camino.');
  if (que === 'still') {
    if (!e.fase || e.fase === 'storyboard') pide('Pasa primero a Movie still.');
    ns.forEach(function (n) { var p = panel(n); if (!p) pide('No está el panel ' + n + '.'); else exigeHojas(p); });
    var modelo = genImagenModelos_(PropertiesService.getScriptProperties().getProperty('GEN_IMAGEN_MODELO'))[0], una = genPrecioImagen_(modelo, '2K', genPreciosProp_());
    suma(ns.length === 1 ? 'El still ' + ns[0] : ns.length + ' stills', una * ns.length);
    /* También la de quien todavía no la tiene aprobada: el precio que se ve primero es el completo. */
    Object.keys(usa).filter(function (k) { return usa[k].color !== usa[k].version; }).map(function (k) { return usa[k].personaje.nombre; }).concat(Object.keys(sin))
      .forEach(function (n) { suma('Hoja a color de ' + n + ', una sola vez', una * CREADOR_LAMINAS_); });
  } else {
    var hechos = creadorLeerHechos_(id);
    ns.forEach(function (n) {
      [n, n + 1].forEach(function (k) {
        var p = panel(k), h = hechos[k]; if (!p) return pide('El panel ' + n + ' no tiene siguiente.');
        exigeHojas(p); if (!h) pide('Haz primero el still ' + k + '.');
      });
      suma('Del ' + n + ' al ' + (n + 1) + ', ' + CREADOR_PASO_SEG_ + ' segundos', genPrecioVideo_(CREADOR_PASO_MODELO_, CREADOR_PASO_SEG_, genPreciosProp_()));
    });
  }
  var ata = JSON.stringify([que, id, ns, ns.map(panel), que === 'paso' ? ns.map(function (n) { return panel(n + 1); }) : 0, Object.keys(usa).sort().map(function (k) { return [k, usa[k].version]; }), usd]);
  return { usd: usd, precio: creadorDolar_(usd), partidas: partidas, falta: falta,
    huella: Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, ata, Utilities.Charset.UTF_8)) };
}
/* Los stills que hizo el Hub en esa escena, por panel. Lo escribe solo el Hub al generarlos (T2); la escena que manda la página no cuenta. */
function creadorLeerHechos_(id) { var a = creadorArchivo_('stills-' + id + '.json'); return a ? JSON.parse(a.getBlob().getDataAsString()) || {} : {}; }

function creadorPrecioApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var que = b.que === 'paso' ? 'paso' : b.que === 'still' ? 'still' : '', id = String(b.id || '');
  var ns = (Array.isArray(b.ns) ? b.ns : []).map(Number).filter(function (n, i, l) { return n >= 1 && n <= 40 && n === Math.floor(n) && l.indexOf(n) === i; }).sort(function (x, y) { return x - y; });
  if (!que || !ns.length) return { ok: false, error: 'Toca primero qué quieres hacer.' };
  var c; try { c = creadorCuenta_(que, id, ns); } catch (e) { return { ok: false, error: 'No pude sacar la cuenta. Intenta otra vez en un momento.' }; }
  if (c.error) return { ok: false, error: c.error };
  var r = { ok: true, que: que, ns: ns, precio: c.precio, partidas: c.partidas, falta: c.falta, encendido: false };
  if (!c.falta.length) { r.sello = Utilities.getUuid(); CacheService.getScriptCache().put('creador_si_' + r.sello, JSON.stringify({ que: que, id: id, ns: ns, precio: c.precio, huella: c.huella }), 600); }
  return r;
}
function creadorSiApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var sello = String(b.sello || ''), otra = ' No se hizo nada ni se cobró nada: mira el precio otra vez.';
  if (b.si !== true || !/^[a-z0-9-]{10,40}$/i.test(sello)) return { ok: false, error: 'Falta tu sí al precio.' + otra };
  return conCandado_(function () {
    var K = CacheService.getScriptCache(), v = null; try { v = JSON.parse(K.get('creador_si_' + sello) || 'null'); } catch (e) {}
    K.remove('creador_si_' + sello);   // un sí vale una vez, salga bien o mal
    if (!v) return { ok: false, error: 'Ese precio ya venció.' + otra };
    var c; try { c = creadorCuenta_(v.que, v.id, v.ns); } catch (e) { return { ok: false, error: 'No pude revisar la cuenta.' + otra }; }
    if (c.error || c.falta.length) return { ok: false, error: (c.error || c.falta[0]) + ' No se hizo nada ni se cobró nada.' };
    if (c.huella !== v.huella || c.precio !== v.precio || String(b.precio || '') !== c.precio) return { ok: false, error: 'La escena o el precio cambió.' + otra };
    /* Aquí va la generación cuando se encienda (T2: generarImagen_ con las láminas; T4: generarVideo_ con los dos cuadros). */
    return { ok: false, apagado: true, error: 'Todavía no está encendido: no se hizo nada y no se cobró nada.' };
  }, { ocupado: { ok: false, error: 'El Hub está guardando otra cosa.' + otra } });
}
