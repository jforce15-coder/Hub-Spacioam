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
   con las 4 fuentes y el cierre por vigencia, sin tope). La parte 1 (#1447) la armó con plazo; no bastó.
   Guardia 7-dic-2026, parte 2 (pc1796669343488): r_arma llegó a 13,7 s porque el plazo contaba desde el inicio más el tope
   del inicio (12 s), listaFuentes_ solo lo revisa entre fuentes y listaArmar_ llamaba jornadaUrgencias_ al final, fuera del
   plazo y ya sin JORNADA_RAPIDA_ (bandeja y tarjetas en vivo). Ahora la ficha de voz solo lee la copia de La lista (hasta
   FICHA_LISTA_VIEJA_MIN_); si tiene más de FICHA_LISTA_FRESCA_MIN_ o no hay, la pide y la pasada de cada minuto la arma
   fuera de la ficha (fichaListaRenovar_). Marcas: r_cache, r_vieja, r_pide, r_sin. */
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

/* Lo más alto de La lista para la ficha (vozWebInicio_). o: { armar (la de antemano), t0, marcas } → lo mismo que retFicha_
   o null. Nunca la arma (parte 2 de la guardia 7-dic-2026): solo lee su copia. Marcas: r_cache (salió de la copia),
   r_vieja (la llamada con copia de más de FICHA_CACHE_MIN_), r_pide (pidió renovarla), r_sin (no había copia). */
function retFichaVoz_(adm, nom, o) {
  o = o || {}; if (!adm || !adm.email) return null;
  var m = o.marcas || {}, v = fichaCacheLeer_('lista', adm, FICHA_LISTA_VIEJA_MIN_);
  if (v) {
    m.r_cache = 1; var edad = Date.now() - v.t;
    if (!o.armar && edad > FICHA_CACHE_MIN_ * 60000) m.r_vieja = 1;
    if (edad > FICHA_LISTA_FRESCA_MIN_ * 60000) { fichaListaPedir_(adm); m.r_pide = 1; }
    return v.ret || null;
  }
  m.r_sin = 1; fichaListaPedir_(adm); m.r_pide = 1;
  return null;
}
/* La ficha pidió La lista: la pasada la arma (la lista de quiénes, sin correos: solo su clave). */
function fichaListaPedir_(adm) {
  try {
    var c = CacheService.getScriptCache(), l = JSON.parse(c.get('fc_lista_pide') || '[]') || [], k = jornadaClave_(adm);
    if (l.indexOf(k) < 0) l.push(k); c.put('fc_lista_pide', JSON.stringify(l.slice(-10)), FICHA_LISTA_VIEJA_MIN_ * 60);
  } catch (e) {}
}
/* La pasada (procesarCola): arma La lista de cada administrador que la ficha pidió, fuera de la ficha, hasta el plazo
   (ms de época). Sin pendientes también se guarda (ret null): así la ficha sabe que no hay. → cuántas guardó */
function fichaListaRenovar_(hasta) {
  var c = CacheService.getScriptCache(), l = []; try { l = JSON.parse(c.get('fc_lista_pide') || '[]') || []; } catch (e) {}
  if (!l.length) return 0;
  c.remove('fc_lista_pide');
  var n = 0;
  (adminsOp_() || []).forEach(function (a) {
    if (!a || !a.email || l.indexOf(jornadaClave_(a)) < 0) return;
    if (Date.now() >= hasta) { fichaListaPedir_(a); return; }   // sin tiempo: queda para la próxima pasada
    try {
      var nom = String(a.nombre || '').trim().split(/\s+/)[0];
      var ret = retFicha_(a, nom, { hasta: Math.min(hasta, Date.now() + 20000) });
      if (ret && ret.cortada) { fichaListaPedir_(a); return; }
      fichaCacheGuardar_('lista', a, { ret: ret }); n++;
    } catch (e) { console.error('fichaListaRenovar_: ' + e); }
  });
  return n;
}
