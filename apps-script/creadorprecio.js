/* El precio y el sí del Modo creador (T2 y T4 de specs/2026-12-31-creador-hojas-animacion; R-02 y R-05).
   Pasar un panel a still o animar el paso entre dos stills cuesta. Aquí se decide si se puede y cuánto sale; la página solo lo muestra.
     creadorPrecio { id, que: 'still'|'paso', ns, laminas } → { precio, partidas, falta, sello, encendido }   gratis: cuenta con la escena guardada ({ uno: true }: cuánto vale un still con 0, 1, 2, 3 o 4 personajes)
     creadorSi { sello, precio, si: true, firmas } → el toque de Juan en el botón que dice ese precio
   El Hub no le cree a la página: vuelve a leer la escena y las hojas del Drive, exige la hoja aprobada de quienes salen, y el sí vale
   una sola vez, por 10 minutos, para esa cuenta exacta; el último precio visto es el único que vale, y lo que ya se está haciendo no se
   vuelve a pedir. Si algo cambió, se niega y hay que ver el precio otra vez.
   APAGADO DE FÁBRICA: después del sí responde «apagado» y no aparta ni cobra. Se enciende con dos propiedades del script que solo pone
   Juan: CREADOR_TOPE_MES (cuántos US$ al mes; uno solo para todo el Modo creador) y CREADOR_ENCENDIDO = si. Sin tope no enciende, y el
   código no escribe ninguna de las dos. Un still solo empieza si en el tope cabe su precio y un margen (genMargen_), porque Google no deja
   poner un máximo a lo que piensa. Precio y margen se apartan juntos y solo bajan a lo que costó dentro del candado: si el cierre no alcanza, sobra, no falta. Animar el paso (T4) sigue apagado aunque estén. Quien genera es creadorstill.js.
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
var CREADOR_PASO_MODELO_ = 'wan2.2-kf2v-flash';       // empieza en un still y acaba en el otro
var CREADOR_PASO_SEG_ = 5;                            // el modelo solo hace 5 segundos; 720P, US$0,036 cada uno (página de precios de Model Studio, International)
var CREADOR_CURSO_MS_ = 30 * 60000;
function creadorDolar_(usd) { return 'US$' + (Math.round(usd * 100) / 100).toFixed(2).replace('.', ','); }

/* El interruptor y el tope del mes. Lo gastado vive en una sola propiedad ({ mes, usd }) y cuenta desde que se aparta; en otro mes empieza en cero. */
function creadorTope_() { var t = Number(PropertiesService.getScriptProperties().getProperty('CREADOR_TOPE_MES')); return t > 0 && isFinite(t) ? t : 0; }
function creadorEncendido_(que) { return que === 'still' && creadorTope_() > 0 && PropertiesService.getScriptProperties().getProperty('CREADOR_ENCENDIDO') === 'si'; }
function creadorMes_() { return Utilities.formatDate(new Date(), 'America/Guatemala', 'yyyy-MM'); }
function creadorGastado_() { var g = JSON.parse(PropertiesService.getScriptProperties().getProperty('CREADOR_GASTO') || '{}') || {}; return g.mes === creadorMes_() ? Number(g.usd) || 0 : 0; }
function creadorGasto_(usd, mes) {   // siempre dentro de conCandado_; lo que se devuelve de otro mes no baja el de este
  if (mes === creadorMes_()) PropertiesService.getScriptProperties().setProperty('CREADOR_GASTO', JSON.stringify({ mes: mes, usd: Math.max(0, Math.round((creadorGastado_() + usd) * 1e6) / 1e6) }));
}

/* El precio de un still, hacia arriba: la imagen y lo que Google cobra por leer (texto y láminas) y pensar. n: cuántos personajes salen. */
function creadorUno_(modelo, n) { return genEstimaImagen_(modelo, '2K', n ? n * creadorPartesPara_(n).length : 0, genPreciosProp_()) || 0; }
function creadorArriba_(usd) { return Math.ceil(usd * 100 - 1e-6) / 100; }   // al centavo de arriba: lo que dice el botón alcanza

/* La cuenta, con lo que hay en el Drive ahora. falta: lo que hay que hacer antes (con algo ahí, no hay sello y no hay sí). */
function creadorCuenta_(que, id, ns, mandadas) {
  var a = CREADOR_ID_RE_.test(id) ? creadorArchivo_('escena-' + id + '.json') : null; if (!a) return { error: 'No está esa escena.' };
  var e = JSON.parse(a.getBlob().getDataAsString()), H = creadorLeerHojas_(), falta = [], partidas = [], usd = 0, copia = {}, ya = [], paneles = e.paneles || [], hechos = creadorLeerHechos_(id), curso = creadorEnCurso_(), modelo = CREADOR_PASO_MODELO_;
  function pide(t) { if (falta.indexOf(t) < 0) falta.push(t); }
  function suma(t, u) { usd += u; partidas.push({ texto: t, precio: creadorDolar_(u) }); }
  function panel(n) { return paneles.filter(function (p) { return Number(p.n) === n; })[0]; }
  /* Quién sale en un panel y con qué hoja. Solo cuenta como aprobada la que está en hojas.json: lo que diga la escena de sí misma no alcanza. */
  function gente(p, avisa) {
    var l = [], van = {};
    (p.figuras || []).forEach(function (g) {
      if (!g || g.tipo !== 'persona') return;
      if (!g.personaje) return avisa('Di quién sale en el panel ' + p.n + '.');
      var q = String(g.personaje).toLowerCase(); if (van[q]) return; van[q] = 1;
      var pj = (e.personajes || []).filter(function (x) { return x && String(x.id).toLowerCase() === q; })[0];
      var h = pj && pj.ref === true && pj.hoja && CREADOR_HOJA_RE_.test(String(pj.hoja.id)) ? H[pj.hoja.id] : null;
      if (!h) return avisa('Aprueba la hoja de ' + String((pj && pj.nombre) || g.personaje).slice(0, 40) + '.');
      /* la misma hoja, la misma versión y el mismo nombre que quedaron guardados */
      if (h.version !== Number(pj.hoja.version) || h.firma !== String(pj.hoja.firma) || h.personaje.nombre !== creadorHojaLimpia_({ nombre: pj.nombre }).nombre) return avisa('La hoja de ' + h.personaje.nombre + ' cambió: tráela otra vez de «Mis personajes».');
      l.push({ quien: q, hoja: h.id, version: h.version, firma: h.firma, personaje: h.personaje });
    });
    return l;
  }
  /* El still que hizo el Hub para ese panel, si el panel y la hoja de CADA personaje siguen iguales. */
  function vale(n) {
    var p = panel(n), mal = false, quien = p && creadorConQue_(gente(p, function () { mal = true; })), f = p && creadorFirmaPanel_(p);
    return !p || mal ? '' : Object.keys(hechos).filter(function (k) { return creadorEsSuyo_(p, k, hechos[k]) && hechos[k].firma === f && JSON.stringify(hechos[k].quien) === JSON.stringify(quien); })[0] || '';
  }
  function anota(n) { var p = panel(n); copia[n] = { n: n, panel: p, gente: gente(p, pide), still: vale(n) }; if (copia[n].gente.length > 4) pide('En el panel ' + n + ' salen más de 4 personajes: deja 4.'); }
  if (e.video) pide('En un Video de artista los stills van por su propio camino.');
  if (que === 'still') {
    if (!e.fase || e.fase === 'storyboard') pide('Pasa primero a Movie still.');
    ns = ns.filter(function (n) { var k = vale(n); if (k) ya.push({ n: n, hecho: creadorHechoVe_(k, hechos[k]) }); return !k; }); if (!ns.length) pide('Esos stills ya están hechos.');   // lo hecho no se paga otra vez
    ns.forEach(function (n) { var p = panel(n); if (!p) pide('No está el panel ' + n + '.'); else anota(n); });
    modelo = creadorModeloImagen_(); if (!modelo) pide('No sé cuánto cuesta el modelo de imagen que está puesto.');
    var todos = 0; ns.forEach(function (n) {
      var van = {}, p = panel(n); ((p && p.figuras) || []).forEach(function (g) { if (g && g.tipo === 'persona' && g.personaje) van[String(g.personaje).toLowerCase()] = 1; });
      var u = creadorUno_(modelo, Math.min(4, Object.keys(van).length)); todos += u; if (copia[n]) copia[n].usd = u;   // también quien no tiene su hoja aprobada: el primer precio ya es el completo
    });
    if (ns.length) suma(ns.length === 1 ? 'El still ' + ns[0] : ns.length + ' stills', creadorArriba_(todos));
  } else {
    ns.forEach(function (n) {
      [n, n + 1].forEach(function (k) {
        var p = panel(k); if (!p) return pide('El panel ' + n + ' no tiene siguiente.');
        anota(k); if (!copia[k].still) pide('Haz primero el still ' + k + '.');
      });
      suma('Del ' + n + ' al ' + (n + 1) + ', ' + CREADOR_PASO_SEG_ + ' segundos', genPrecioVideo_(CREADOR_PASO_MODELO_, CREADOR_PASO_SEG_, genPreciosProp_()));
    });
  }
  var claves = ns.map(function (n) { var k = que + ':' + id + ':' + n; if (curso[k]) pide((que === 'paso' ? 'El paso del ' : 'El still ') + n + ' ya se está haciendo.'); return k; });
  var margen = que === 'still' ? genMargen_(modelo) : 0;
  if (creadorEncendido_(que) && creadorGastado_() + usd + margen > creadorTope_() + 1e-9) pide('No cabe en el tope del mes: llevas ' + creadorDolar_(creadorGastado_()) + ' de ' + creadorDolar_(creadorTope_()) + ', y hay que dejar ' + creadorDolar_(creadorArriba_(margen)) + ' libres por si Google cobra de más.');
  copia = Object.keys(copia).map(function (k) { return copia[k]; });
  /* Encendido, las láminas de la hoja aprobada tienen que estar ya en el Hub: lo que se manda a generar es parte de la cuenta. */
  var sinLaminas = creadorEncendido_(que) && !falta.length ? creadorPonerLaminas_(copia, mandadas) : [];
  if (sinLaminas.length) pide('Falta el dibujo de la hoja de ' + sinLaminas.map(function (x) { return x.nombre; }).join(' y ') + '. Toca el botón otra vez.');
  var ata = JSON.stringify([que, id, ns, modelo, usd, copia]);   // cada panel con su contenido, sus personajes, la hoja de cada uno y sus láminas
  return { usd: usd, margen: margen, copia: copia, ya: ya, sinLaminas: sinLaminas, precio: creadorDolar_(usd), partidas: partidas, falta: falta, ns: ns, modelo: modelo, claves: claves,
    huella: Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, ata, Utilities.Charset.UTF_8)) };
}
function creadorConQue_(l) { return l.map(function (x) { return [x.quien, x.hoja, x.version]; }); }
/* Lo que se ve en un panel: ni sus segundos ni sus notas vuelven viejo su still. */
function creadorFirmaPanel_(p) {
  var s = JSON.parse(JSON.stringify(p.still || {})); delete s.hecho;
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify([p.encuadre, p.camara, p.fondo, p.figuras, p.palabra, s]), Utilities.Charset.UTF_8));
}
/* Los stills que hizo el Hub en esa escena: { <still>: { n, firma: creadorFirmaPanel_, quien: [[personaje, hoja, versión]], lapiz, archivo, usd, modelo, ts } }.
   Lo escribe solo creadorstill.js al generarlos; la escena que manda la página no cuenta. Un still es de su panel si el panel lo nombra (así puede cambiar de número) o si se hizo en ese número. */
function creadorEsSuyo_(p, k, h) { return k === String((p.still && p.still.hecho && p.still.hecho.id) || '') || Number(h.n) === Number(p.n); }
function creadorLeerHechos_(id) { var a = creadorArchivo_('stills-' + id + '.json'); return a ? JSON.parse(a.getBlob().getDataAsString()) || {} : {}; }

function creadorCorreo_(ses) { return String((ses && ses.email) || '').trim().toLowerCase(); }   // de quién es el precio: vive solo en el sello, nunca en una respuesta ni en un registro
function creadorPrecioApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var que = b.que === 'paso' ? 'paso' : b.que === 'still' ? 'still' : '', id = String(b.id || '');
  var ns = (Array.isArray(b.ns) ? b.ns : []).map(Number).filter(function (n, i, l) { return n >= 1 && n <= 40 && n === Math.floor(n) && l.indexOf(n) === i; }).sort(function (x, y) { return x - y; });
  if (b.uno === true) return { ok: true, precios: [0, 1, 2, 3, 4].map(function (n) { return creadorDolar_(creadorArriba_(creadorUno_(creadorModeloImagen_(), n))); }), encendido: creadorEncendido_('still') };   // lo que dice el botón de cada panel, según cuántos personajes salen
  if (!que || !ns.length) return { ok: false, error: 'Toca primero qué quieres hacer.' };
  var c; try { c = creadorCuenta_(que, id, ns, b.laminas); } catch (e) { return { ok: false, error: 'No pude sacar la cuenta. Intenta otra vez en un momento.' }; }
  if (c.error) return { ok: false, error: c.error };
  var r = { ok: true, que: que, ns: c.ns, precio: c.precio, partidas: c.partidas, falta: c.falta, hechos: c.ya, encendido: creadorEncendido_(que) };   // hechos: los que ya estaban, por si la página no alcanzó a saberlo
  if (c.sinLaminas.length) r.laminas = c.sinLaminas.map(function (x) { return x.hoja; });   // la página las dibuja y pide el precio otra vez
  if (r.encendido) { r.llevas = creadorDolar_(creadorGastado_()); r.tope = creadorDolar_(creadorTope_()); }
  if (!c.falta.length) { r.sello = Utilities.getUuid(); CacheService.getScriptCache().put('creador_si', JSON.stringify({ sello: r.sello, de: creadorCorreo_(ses), que: que, id: id, ns: c.ns, precio: c.precio, huella: c.huella }), 600); }
  return r;
}
function creadorSiApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  var sello = String(b.sello || ''), otra = ' No se hizo nada ni se cobró nada: mira el precio otra vez.';
  if (b.si !== true || !/^[a-z0-9-]{10,40}$/i.test(sello)) return { ok: false, error: 'Falta tu sí al precio.' + otra };
  /* Dentro del candado solo se revisa y se aparta (rápido); se genera afuera, para no dejar al Hub esperando. */
  var R = conCandado_(function () {
    var K = CacheService.getScriptCache(), v = null; try { v = JSON.parse(K.get('creador_si') || 'null'); } catch (e) {}
    if (!v || v.sello !== sello || !v.de || v.de !== creadorCorreo_(ses)) return { ok: false, error: 'Ese precio ya venció.' + otra };
    K.remove('creador_si');   // un sí vale una vez, salga bien o mal
    var c; try { c = creadorCuenta_(v.que, v.id, v.ns); } catch (e) { return { ok: false, error: 'No pude revisar la cuenta.' + otra }; }
    if (c.error || c.falta.length) return { ok: false, error: (c.error || c.falta[0]) + ' No se hizo nada ni se cobró nada.' };
    if (c.huella !== v.huella || c.precio !== v.precio || String(b.precio || '') !== c.precio) return { ok: false, error: 'La escena o el precio cambió.' + otra };
    if (!creadorEncendido_(v.que)) return { ok: false, apagado: true, error: 'Todavía no está encendido: no se hizo nada y no se cobró nada.' };
    var mes = creadorMes_(); try { creadorApartar_(c.claves, true); creadorGasto_(c.usd + c.margen, mes); } catch (e) { return { ok: false, error: 'No pude apartar el trabajo.' + otra }; }
    return JSON.parse(JSON.stringify({ ok: true, que: v.que, id: v.id, ns: c.ns, modelo: c.modelo, claves: c.claves, copia: c.copia, usd: c.usd, margen: c.margen, mes: mes }));   // la copia exacta de lo aprobado: quien genera no vuelve a leer la escena ni las hojas
  }, { ocupado: { ok: false, error: 'El Hub está guardando otra cosa.' + otra } });
  if (!R.ok) return R;
  /* Si se corta a medias no se suelta ni se devuelve: queda apartado hasta que venza, para que nadie lo pague dos veces sin saber si salió. */
  var r; try { r = creadorHacer_(R, b); } catch (e) { return { ok: false, error: 'No supe si terminó. Espera media hora y revisa antes de volver a intentarlo.' }; }
  conCandado_(function () {
    var duda = r.dudosos || [];
    creadorApartar_(R.claves.filter(function (k, i) { return duda.indexOf(R.ns[i]) < 0; }), false);
    if (r.costo != null) creadorGasto_(r.costo + (r.margen || 0) - R.usd - R.margen - (r.sumado || 0), R.mes);   // de lo apartado queda lo que costó de verdad; lo demás vuelve. sumado: lo que ya se ajustó al anotar cada still
  }, { espera: 20000, ocupado: null });
  return r;
}

/* Lo que se está haciendo ahora: { 'still:<escena>:<n>' | 'paso:<escena>:<n>': hasta cuándo }. Lo vencido se borra solo. */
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
  var no = (CacheService.getScriptCache().get('creador_sin_modelo') || '').split(',');
  return genImagenModelos_(PropertiesService.getScriptProperties().getProperty('GEN_IMAGEN_MODELO')).filter(function (m) { return no.indexOf(m) < 0 && genTarifa_(m); })[0] || '';   // solo uno con tarifa conocida
}
function creadorModeloFalta_(modelo) {
  var K = CacheService.getScriptCache(), no = K.get('creador_sin_modelo'); K.put('creador_sin_modelo', (no ? no + ',' : '') + modelo, 21600);
  return { ok: false, otro_precio: true, error: 'Ese modelo ya no está. No se cobró nada: mira el precio nuevo y di que sí otra vez.' };
}
