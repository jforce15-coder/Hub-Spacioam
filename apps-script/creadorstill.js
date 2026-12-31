/* El still de cada panel, con la hoja aprobada de quienes salen (T2 de specs/2026-12-31-creador-hojas-animacion; R-02 y R-05).
   Aquí solo se llega desde creadorSiApi_ (creadorprecio.js, la única puerta de precio y sí), con el gasto ya apartado, fuera del candado
   y con la copia exacta de lo que se aprobó (R.copia): no se vuelve a leer la escena ni las hojas. Apagado de fábrica.
   Las láminas a lápiz de esa versión de la hoja van de referencia (entre todos, 4). Se guardan una vez como
   lamina-<hoja>-v<versión>-<parte>.jpg y desde ahí mandan las guardadas.
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
var CREADOR_PARTES_ = ['giro', 'caras', 'acciones'], CREADOR_LAMINA_MAX_ = 400000;   // base64 de una lámina JPEG
var CREADOR_STILL_MS_ = 200000;                       // después de esto no empieza otro: Apps Script corta a los 6 minutos
function creadorPartesPara_(n) { return CREADOR_PARTES_.slice(0, Math.max(1, Math.min(3, Math.floor(4 / Math.max(1, n))))); }   // = laminasDe en alma/creador.html

/* → { ok, hechos: [{ n, hecho }], libres: [paneles que no se hicieron: se devuelven], dudosos: [no se sabe: ni se devuelven ni se sueltan], error } */
function creadorHacer_(R, b) {
  if (!creadorEncendido_(R.que)) return { ok: false, apagado: true, libres: R.ns, error: 'Todavía no está encendido: no se hizo nada y no se cobró nada.' };
  var t0 = Date.now(), firmas = (b && b.firmas) || {}, S = { ok: false, hechos: [], libres: [], dudosos: [], error: '' }, para = false;
  R.copia.forEach(function (c) {
    if (para || Date.now() - t0 > CREADOR_STILL_MS_) { S.libres.push(c.n); S.error = S.error || 'No me alcanzó el tiempo para todos.'; return; }
    var img = null; try { img = creadorLaminas_(c.gente, b && b.laminas); } catch (e) { console.error('creadorLaminas_: ' + e); }
    if (!img) { S.libres.push(c.n); S.error = 'Faltan las láminas de la hoja en el panel ' + c.n + '. Toca el botón otra vez.'; return; }
    var r = null; try {
      r = generarImagen_({ ruta: 'google', modelo: R.modelo, texto: creadorPromptStill_(c.panel, c.gente), aspecto: '16:9', tamano: '2K', para: 'creador · still', imagenes: img });
      if (r && r.ok) {
        var h = { n: c.n, firma: creadorFirmaPanel_(c.panel), quien: creadorConQue_(c.gente), lapiz: /^[a-z0-9]{4,16}$/.test(String(firmas[c.n] || '')) ? String(firmas[c.n]) : '', archivo: r.archivo.id, usd: r.usd, modelo: r.modelo, ts: new Date().toISOString() };
        S.hechos.push({ n: c.n, hecho: creadorHechoVe_(creadorAnotarHecho_(R.id, h), h) }); return;
      }
    } catch (e) { console.error('creador · still: ' + e); r = null; }
    /* Sin respuesta de Google, o hecho y sin poder anotarlo: no se sabe si se cobró. */
    if (!r || r.ok || (r.intentos || []).some(function (x) { return !x.codigo; })) { para = true; S.dudosos.push(c.n); S.error = 'No supe si el still ' + c.n + ' salió. Espera media hora y revisa antes de volver a intentarlo.'; return; }
    S.libres.push(c.n); S.error = r.error || 'No salió el still ' + c.n + '.';
    if (r.clase) para = true;                           // la llave, la cuota o el modelo: los demás tampoco saldrían
    if (r.clase === 'modelo') { var m = creadorModeloFalta_(R.modelo); S.otro_precio = true; S.error = m.error; }
  });
  S.ok = !!S.hechos.length;
  var n = S.hechos.length;
  if (n) S.resumen = (n === 1 ? 'Listo el still ' + S.hechos[0].n : 'Listos ' + n + ' stills') + ' · ' + creadorDolar_(R.una * n) + '.' + (S.libres.length ? ' Lo demás no se cobró.' : '');
  else if (S.libres.length && !S.dudosos.length && !S.otro_precio) S.error += ' No se cobró nada.';
  return S;
}
/* Las láminas de cada personaje, o null si falta alguna: sin ellas no se genera. */
function creadorLaminas_(gente, mandadas) {
  var fuera = [], falta = false;
  gente.forEach(function (x) {
    creadorPartesPara_(gente.length).forEach(function (parte) {
      var nombre = 'lamina-' + x.hoja + '-v' + x.version + '-' + parte + '.jpg', a = creadorArchivo_(nombre), d;
      if (a) d = Utilities.base64Encode(a.getBlob().getBytes());
      else {
        d = String((((mandadas || {})[x.hoja]) || {})[parte] || '');
        if (d.length > CREADOR_LAMINA_MAX_ || !/^\/9j\/[A-Za-z0-9+/]+=*$/.test(d)) { falta = true; return; }   // un JPEG de verdad empieza así
        creadorCarpeta_().createFile(Utilities.newBlob(Utilities.base64Decode(d), 'image/jpeg', nombre));
      }
      fuera.push({ mime: 'image/jpeg', base64: d });
    });
  });
  return falta ? null : fuera;
}
/* El prompt: el del movie still (estilo único, storyboardestilo.js), el encuadre y quién es cada personaje según su hoja. */
function creadorPromptStill_(p, gente) {
  var base = storyboardPromptStill_(p.still || {}), enc = { general: 'wide shot', conjunto: 'full shot', medio: 'medium shot', primer_plano: 'close-up', detalle: 'extreme close-up' }[p.encuadre] || 'full shot';
  var quienes = gente.map(function (x) {
    var q = x.personaje, col = (q.colores || []).map(function (c) { return c.que + ' ' + c.hex; }).join(', ');
    return q.nombre + ': ' + [q.edad, q.complexion, 'hair ' + q.pelo, q.bigote ? 'mustache' : '', q.barba ? 'beard' : '', (q.accesorios || []).join(' '), 'wears ' + q.atuendo, col ? 'colors ' + col : '', (q.notas || []).join('; ')].filter(Boolean).join(', ');
  });
  return ('Framing: ' + enc + '. Avoid: ' + base.negativo + (quienes.length ? ' The attached pencil sheets are the approved character designs, in this order: ' + quienes.join(' | ') + '. Keep each face, hair, outfit, colors and accessories exactly as in their sheet; the sheets are only for design, never draw pencil lines or the sheet itself.' : '')).replace(/^/, base.prompt + ' ').slice(0, 4000);
}
/* Queda anotado en el Drive en cuanto sale: si la página se cierra, lo pagado no se pierde. Si no se puede anotar, se dice. */
function creadorAnotarHecho_(id, h) {
  return conCandado_(function () {
    var st = 'st' + Utilities.getUuid().replace(/-/g, '').slice(0, 12).toLowerCase(), M = creadorLeerHechos_(id); M[st] = h;
    creadorEscribir_('stills-' + id + '.json', JSON.stringify(M), 'application/json'); return st;
  }, { espera: 30000 });
}
/* Lo que la página necesita saber de un still (normHecho del lápiz): con qué hoja y versión de cada personaje y con qué dibujo se hizo. */
function creadorHechoVe_(st, h) { var v = {}, q = {}; h.quien.forEach(function (x) { v[x[1]] = x[2]; q[x[0]] = x[1]; }); return { id: st, hojas: v, quien: q, firma: h.lapiz }; }
/* Al abrir la escena manda lo que anotó el Hub: un still que la escena dice tener y no está aquí se quita; uno pagado que la página no
   alcanzó a guardar vuelve a su panel. */
function creadorPonerHechos_(e, id) {
  if (!e.fase || e.fase === 'storyboard' || e.video) return e;
  var M = creadorLeerHechos_(id);
  (e.paneles || []).forEach(function (p) {
    var f = creadorFirmaPanel_(p), k = Object.keys(M).filter(function (x) { return M[x].firma === f && creadorEsSuyo_(p, x, M[x]); }).pop() || String((p.still && p.still.hecho && p.still.hecho.id) || '');
    if (Object.prototype.hasOwnProperty.call(M, k)) { p.still = p.still || {}; p.still.hecho = creadorHechoVe_(k, M[k]); } else if (p.still) delete p.still.hecho;
  });
  return e;
}
/* creadorStillVer { id, still } → { ok, base64, mime }. El archivo sale de lo que anotó el Hub, nunca de un id que mande la página. */
function creadorStillVerApi_(ses, b) {
  if (!creadorQuien_(ses)) return { ok: false, error: 'El Modo creador es solo para el administrador principal.' };
  try {
    var h = CREADOR_ID_RE_.test(String(b.id || '')) && creadorLeerHechos_(b.id), k = String(b.still || ''); h = h && Object.prototype.hasOwnProperty.call(h, k) ? h[k] : null;
    if (!h) return { ok: false, error: 'Ese panel todavía no tiene still.' };
    var a = DriveApp.getFileById(h.archivo).getBlob(); return { ok: true, base64: Utilities.base64Encode(a.getBytes()), mime: a.getContentType() };
  } catch (e) { return { ok: false, error: 'No pude traer la imagen de ese still.' }; }
}
