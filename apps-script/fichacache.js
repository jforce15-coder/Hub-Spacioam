/* ═══ Ficha por adelantado (guardia 2-dic-2026, pedido pc1796248233843, #1193) ═══
   La ficha de la llamada de la app tardaba 16-18 s: la Conversación del día (jornadaFicha_) se comía 4-9 s y, como el tope
   de vozInicio_ (VOZ_INICIO_TOPE_MS_) solo se revisa entre pasos, memoria se saltaba; La lista (retFicha_ → listaFicha_)
   sumaba 2-7 s más, sin tope. Ahora la ficha que la app pide de antemano (ligero, cada 8 min mientras está abierta) arma
   las dos y las deja en la caché; la llamada las usa si tienen menos de FICHA_CACHE_MIN_ minutos:
   · Conversación del día: solo si nada nuevo se guardó en su chat desde entonces (opGuardar_ → fichaCacheMovio_), si sigue
     la misma fase del día y si no traía «CONTEXTO RECIENTE» (volvió a hablar enseguida: eso se arma fresco). La hora se pone
     al día al usarla. Si no sirve, se arma como siempre.
   · La lista: sin mirar si cambió (pc_sucio): en la llamada solo está para cuando él pregunta, y entonces Alma la pide con
     secretaria, que la lee fresca. Sin copia y con el tope del inicio ya gastado, la llamada no la arma (marca r_tope).
   Prueba con dobles: .github/ficha-adelantado.js. */
var FICHA_CACHE_MIN_ = 10;
/* Guardia 7-dic-2026 (pc1796658549005, #1444): «retomar» tardaba 9-25 s en la ficha de antemano (armaba La lista fresca,
   con las 4 fuentes y el cierre por vigencia, sin tope). Ahora la arma con un plazo de FICHA_LISTA_TOPE_MS_ después del
   tope del inicio, sin escribir ni tomar candado (seco); si no alcanza, usa la copia de hasta FICHA_LISTA_VIEJA_MIN_. */
var FICHA_LISTA_TOPE_MS_ = 4000;
var FICHA_LISTA_VIEJA_MIN_ = 30;
var FICHA_LISTA_FRESCA_MIN_ = 3;   // la de antemano no la vuelve a armar si la copia tiene menos de esto
function fichaCacheClave_(tipo, email) { return 'fc_' + tipo + '_' + jornadaClave_({ email: email }); }
/* Algo nuevo en el chat de este administrador (opGuardar_): la Conversación del día guardada ya no sirve. */
function fichaCacheMovio_(email) {
  if (!email) return;
  try { CacheService.getScriptCache().put(fichaCacheClave_('mov', email), String(Date.now()), FICHA_CACHE_MIN_ * 60 + 60); } catch (e) {}
}
function fichaCacheLeer_(tipo, adm, maxMin) {
  maxMin = maxMin || FICHA_CACHE_MIN_;
  try {
    var c = CacheService.getScriptCache(), k = fichaCacheClave_(tipo, adm.email), km = fichaCacheClave_('mov', adm.email), g = c.getAll([k, km]) || {};
    var v = g[k] ? JSON.parse(g[k]) : null, ahora = Date.now();
    if (!v || !(v.t > ahora - maxMin * 60000)) return null;
    if (tipo === 'jornada' && Number(g[km]) >= v.t) return null;
    return v;
  } catch (e) { return null; }
}
function fichaCacheGuardar_(tipo, adm, v) {
  try { var t = JSON.stringify(Object.assign({ t: Date.now() }, v)); if (t.length < 90000) CacheService.getScriptCache().put(fichaCacheClave_(tipo, adm.email), t, (tipo === 'lista' ? FICHA_LISTA_VIEJA_MIN_ : FICHA_CACHE_MIN_) * 60); }
  catch (e) { console.error('fichaCacheGuardar_: ' + e); }
}

/* La Conversación del día para la llamada (vozInicio_). o: { armar (la ficha de antemano: siempre fresca y la guarda),
   pasos (marca jornada_cache = 1 si salió de la caché) } → lo mismo que jornadaFicha_ o null. */
function jornadaFichaVoz_(adm, o) {
  o = o || {}; if (!adm || !adm.email) return null;
  if (!o.armar) {
    var v = fichaCacheLeer_('jornada', adm), f = v ? jornadaFase_(adm) : null;
    if (v && v.fase && f.dia === v.fase.dia && f.fase === v.fase.fase && !(v.partes && v.partes.reciente)) {
      if (o.pasos) o.pasos.jornada_cache = 1;
      var texto = String(v.texto || '').replace(/\nHORA: [^\n]*/, '\n' + jornadaHoraLinea_(f, v.partes && v.partes.primero));
      return { texto: texto, ahora: v.ahora || {}, fase: f, partes: v.partes || {}, cache: true };
    }
  }
  var jf = jornadaFicha_(adm, { canal: 'llamada', pasos: o.pasos || null });   // cada parte en i_j_* (jornada.js, parte 5 de la guardia)
  if (jf) fichaCacheGuardar_('jornada', adm, { texto: jf.texto, partes: jf.partes, fase: { dia: jf.fase.dia, fase: jf.fase.fase }, ahora: { mood: jf.ahora && jf.ahora.mood } });
  return jf;
}

/* Lo más alto de La lista para la ficha (vozWebInicio_). o: { armar, t0, marcas } → lo mismo que retFicha_ o null.
   Marcas: r_cache (copia), r_arma (ms que tardó en armarla), r_tope (no alcanzó), r_vieja (usó la copia de hasta 30 min). */
function retFichaVoz_(adm, nom, o) {
  o = o || {}; if (!adm || !adm.email) return null;
  var m = o.marcas || {}, vieja = function () { var w = fichaCacheLeer_('lista', adm, FICHA_LISTA_VIEJA_MIN_); if (w) { m.r_vieja = 1; return w.ret || null; } return null; };
  if (!o.armar) {
    var v = fichaCacheLeer_('lista', adm);
    if (v) { m.r_cache = 1; return v.ret || null; }
    if (o.t0 && Date.now() - o.t0 > VOZ_INICIO_TOPE_MS_) { m.r_tope = 1; return vieja(); }
  } else {
    var f = fichaCacheLeer_('lista', adm, FICHA_LISTA_FRESCA_MIN_);
    if (f) { m.r_cache = 1; return f.ret || null; }
  }
  var t = Date.now(), hasta = (o.t0 || t) + VOZ_INICIO_TOPE_MS_ + FICHA_LISTA_TOPE_MS_;
  var ret = retFicha_(adm, nom, { hasta: hasta, pasos: o.marcas || null });
  if (ret && ret.cortada) { m.r_tope = 1; return vieja(); }   // no alcanzó: no se guarda una a medias
  m.r_arma = Date.now() - t;
  fichaCacheGuardar_('lista', adm, { ret: ret });
  return ret;
}
