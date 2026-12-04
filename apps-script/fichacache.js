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
function fichaCacheClave_(tipo, email) { return 'fc_' + tipo + '_' + jornadaClave_({ email: email }); }
/* Algo nuevo en el chat de este administrador (opGuardar_): la Conversación del día guardada ya no sirve. */
function fichaCacheMovio_(email) {
  if (!email) return;
  try { CacheService.getScriptCache().put(fichaCacheClave_('mov', email), String(Date.now()), FICHA_CACHE_MIN_ * 60 + 60); } catch (e) {}
}
function fichaCacheLeer_(tipo, adm) {
  try {
    var c = CacheService.getScriptCache(), k = fichaCacheClave_(tipo, adm.email), km = fichaCacheClave_('mov', adm.email), g = c.getAll([k, km]) || {};
    var v = g[k] ? JSON.parse(g[k]) : null, ahora = Date.now();
    if (!v || !(v.t > ahora - FICHA_CACHE_MIN_ * 60000)) return null;
    if (tipo === 'jornada' && Number(g[km]) >= v.t) return null;
    return v;
  } catch (e) { return null; }
}
function fichaCacheGuardar_(tipo, adm, v) {
  try { var t = JSON.stringify(Object.assign({ t: Date.now() }, v)); if (t.length < 90000) CacheService.getScriptCache().put(fichaCacheClave_(tipo, adm.email), t, FICHA_CACHE_MIN_ * 60); }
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

/* Lo más alto de La lista para la ficha (vozWebInicio_). o: { armar, t0, marcas } → lo mismo que retFicha_ o null. */
function retFichaVoz_(adm, nom, o) {
  o = o || {}; if (!adm || !adm.email) return null;
  if (!o.armar) {
    var v = fichaCacheLeer_('lista', adm);
    if (v) { if (o.marcas) o.marcas.r_cache = 1; return v.ret || null; }
    if (o.t0 && Date.now() - o.t0 > VOZ_INICIO_TOPE_MS_) { if (o.marcas) o.marcas.r_tope = 1; return null; }
  }
  var ret = retFicha_(adm, nom);
  fichaCacheGuardar_('lista', adm, { ret: ret });
  return ret;
}
