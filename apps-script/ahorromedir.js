/* ═══ AHORRO · MEDIR CON LLAMADAS REALES ══════════════════════════════════════════════════════════════════════════
   El equipo de ahorro (Pareto 80/20, gasto.js) le pide a Claudio bajar el gasto de un lugar de ElevenLabs («ElevenLabs ·
   App de Alma») y medir la línea base y el después con llamadas reales. Claudio trabaja en la nube sin la llave de
   ElevenLabs (nunca va en el repo ni en el chat), así que no podía medir nada (pedido pc1795454823046, #1000).
   Ahora la mide el Hub y Claudio la lee con el lector de su pedido (el mismo de la Biblioteca, solo lectura, 24 h):
     {mejora:1, action:'biblioteca', id, lector, medir:{canal:'App de Alma', desde:'2026-11-09', hasta:'2026-11-23',
      n:12, ids:[…], transcripcion:1}}
   Para Claude (IA_USO): {…, uso:{funcion, desde, hasta, filas}} (ahorrouso.js).
   Devuelve, por llamada y en conjunto: duración, créditos y créditos por minuto, qué parte fue el LLM, tokens por turno
   (contexto repetido), turnos de relleno y skip_turn, silencios largos entre turnos y al final, tamaño de lo que
   responden las herramientas, cómo terminó y de qué bloques está hecha la ficha (solo títulos y largos). Solo GET a ElevenLabs: no cambia nada. Los números quedan en la sesión
   privada de Claudio; al PR (repo público) van solo porcentajes. */
var AHM_MAX_ = 15;            // llamadas leídas una por una (cada una es una consulta a ElevenLabs)
var AHM_SILENCIO_S_ = 8;      // un hueco de más de 8 s entre dos turnos cuenta como silencio largo

function ahorroMedir_(m) {
  m = m || {};
  var key = PropertiesService.getScriptProperties().getProperty('ELEVENLABS_KEY');
  if (!key) return { ok: false, error: 'falta ELEVENLABS_KEY' };
  var H = { 'xi-api-key': key }, canal = String(m.canal || 'App de Alma');
  var dia = function (s, def) { var t = s ? new Date(String(s).length <= 10 ? s + 'T00:00:00-06:00' : s).getTime() : def; return isNaN(t) ? def : t; };
  var hasta = dia(m.hasta, Date.now()), desde = dia(m.desde, hasta - 14 * 86400000);
  var leer = function (u) { var r = uf_(u, { headers: H, muteHttpExceptions: true }); return r.getResponseCode() === 200 ? JSON.parse(r.getContentText() || '{}') : {}; };
  var lista = [], cursor = '';
  for (var i = 0; i < 10; i++) {
    var j = leer('https://api.elevenlabs.io/v1/convai/conversations?page_size=100&call_start_after_unix=' + Math.floor(desde / 1000) +
      '&call_start_before_unix=' + Math.floor(hasta / 1000) + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
    lista = lista.concat(j.conversations || []); if (!j.has_more || !j.next_cursor) break; cursor = j.next_cursor;
  }
  /* La lista no sabe el modo: para «Web (Hub)» incluye conferencia y app. El canal real sale del detalle (x.modo). */
  var delCanal = lista.filter(function (c) { return gastoElCanal_(c) === canal || (gastoElCanal_(c) === 'Web (Hub)'); });
  var seg = delCanal.reduce(function (s, c) { return s + (c.call_duration_secs || 0); }, 0);
  var out = { ok: true, canal: canal, desde: new Date(desde).toISOString(), hasta: new Date(hasta).toISOString(),
    todas: { llamadas: lista.length }, canal_segun_lista: { llamadas: delCanal.length, minutos: Math.round(seg / 6) / 10,
      seg_medio: delCanal.length ? Math.round(seg / delCanal.length) : 0, cortas_10s: delCanal.filter(function (c) { return (c.call_duration_secs || 0) < 10; }).length } };
  /* La muestra: las que pidió Claudio (ids, para comparar los mismos casos) o las más recientes con al menos 20 s. */
  var ids = Array.isArray(m.ids) ? m.ids.map(String) : [];
  var cand = ids.length ? ids.slice(0, AHM_MAX_).map(function (id) { return { conversation_id: id }; })
    : delCanal.filter(function (c) { return (c.call_duration_secs || 0) >= 20; }).sort(function (a, b) { return b.start_time_unix_secs - a.start_time_unix_secs; });
  var tope = Math.min(AHM_MAX_, Number(m.n) || 10), lee = function (c) { try { return ahorroMedirUna_(c.conversation_id, H, !!m.transcripcion); } catch (e) { return { id: c.conversation_id, error: String(e).slice(0, 120) }; } };
  if (ids.length) out.muestra = cand.map(lee);   // los mismos casos de antes: sin filtrar
  else {   // sin ids: se leen candidatas y se queda con las del modo real pedido (máximo 2 × AHM_MAX_ lecturas)
    out.muestra = []; out.leidas = 0; out.descartadas_por_modo = {};
    for (var k = 0; k < cand.length && out.muestra.length < tope && out.leidas < 2 * AHM_MAX_; k++) {
      var x = lee(cand[k]); out.leidas++;
      if (x.error || GASTO_EL_CANALES_[x.modo] === canal) out.muestra.push(x);
      else out.descartadas_por_modo[x.modo] = (out.descartadas_por_modo[x.modo] || 0) + 1;
    }
  }
  out.resumen = ahorroMedirSuma_(out.muestra.filter(function (x) { return !x.error; }));
  return out;
}

/* Una llamada turno por turno, con lo que la hipótesis de ahorro necesita ver. */
function ahorroMedirUna_(id, H, conTexto) {
  var r = uf_('https://api.elevenlabs.io/v1/convai/conversations/' + encodeURIComponent(id), { headers: H, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { id: id, error: 'HTTP ' + r.getResponseCode() };
  var d = JSON.parse(r.getContentText() || '{}'), md = d.metadata || {}, ch = md.charging || {};
  var dv = ((d.conversation_initiation_client_data || {}).dynamic_variables) || {};
  var seg = Number(md.call_duration_secs) || 0, T = d.transcript || [], x = { id: id, modo: rllModo_({ conversation_initiation_source: md.conversation_initiation_source || d.conversation_initiation_source }, dv),
    fecha: md.start_time_unix_secs ? new Date(md.start_time_unix_secs * 1000).toISOString() : '', seg: seg, creditos: Number(md.cost) || 0,
    llm_creditos: Number(ch.llm_charge) || 0, fin: rllFin_(md.termination_reason), turnos_agente: 0, turnos_persona: 0, relleno: 0, skip_turn: 0,
    tokens: { entrada: 0, cache: 0, salida: 0, turnos_llm: 0, entrada_max: 0 }, herramientas: {}, silencios_largos: 0, seg_silencio_largo: 0, seg_tras_ultimo: 0, texto: [] };
  var tPrev = null;
  T.forEach(function (t) {
    var msg = String(t.message || ''), ts = Number(t.time_in_call_secs);
    if (!isNaN(ts) && tPrev != null && ts - tPrev > AHM_SILENCIO_S_) { x.silencios_largos++; x.seg_silencio_largo += ts - tPrev; }
    if (!isNaN(ts)) tPrev = ts;
    var u = ((t.llm_usage || {}).model_usage) || {}, inp = 0, cache = 0, sal = 0;
    Object.keys(u).forEach(function (k) { var y = u[k] || {}; inp += Number((y.input || {}).tokens || 0) + Number((y.input_cache_write || {}).tokens || 0); cache += Number((y.input_cache_read || {}).tokens || 0); sal += Number((y.output_total || {}).tokens || 0); });
    if (inp + cache + sal) { x.tokens.turnos_llm++; x.tokens.entrada += inp; x.tokens.cache += cache; x.tokens.salida += sal; x.tokens.entrada_max = Math.max(x.tokens.entrada_max, inp + cache); }
    (t.tool_calls || []).forEach(function (c) { if (String(c.tool_name) === 'skip_turn') x.skip_turn++; });
    (t.tool_results || []).forEach(function (c) {
      var n = String(c.tool_name || '?'), h = x.herramientas[n] = x.herramientas[n] || { n: 0, chars: 0, max: 0, s: 0 };
      var len = String(c.result_value || '').length; h.n++; h.chars += len; h.max = Math.max(h.max, len); h.s += Number(c.tool_latency_secs || 0);
    });
    if (t.role === 'agent') { x.turnos_agente++; if (RLL_RELLENO_.test(msg)) x.relleno++; } else x.turnos_persona++;
    if (conTexto) x.texto.push({ r: t.role === 'agent' ? 'a' : 'p', s: isNaN(ts) ? null : ts, m: msg.slice(0, 240), h: (t.tool_calls || []).map(function (c) { return c.tool_name; }) });
  });
  x.seg_tras_ultimo = tPrev != null && seg ? Math.max(0, Math.round(seg - tPrev)) : 0;
  x.seg_silencio_largo = Math.round(x.seg_silencio_largo);
  Object.keys(x.herramientas).forEach(function (k) { var h = x.herramientas[k]; h.chars_medio = Math.round(h.chars / h.n); h.s = Math.round(10 * h.s / h.n) / 10; delete h.chars; });
  if (!conTexto) delete x.texto;
  x.ficha = ahorroFichaMedida_(dv);
  return x;
}

/* De qué está hecha la ficha de la llamada (pedido pc1797867081614, #2003): en conferencia cada turno del LLM relee unos
   27 mil tokens y la ficha ({{quien_llama}}) es la parte que arma el Hub. Para recortar sin bajar la calidad hay que saber
   qué bloque pesa: solo el título de cada bloque (lo que la ficha escribe en MAYÚSCULAS al empezarlo) y sus caracteres,
   nunca su texto. Las otras variables, solo su nombre y largo. */
var AHM_FICHA_BLOQUES_ = 25;
/* Un título solo se devuelve si TODAS sus palabras son de los títulos que el Hub y la app escriben a mano (este
   vocabulario) y no trae números: así un código, un nombre o una reserva escritos en mayúsculas nunca salen (revisor de
   seguridad, 24-dic-2026). Lo demás se suma a «(otro)», solo con su largo. */
var AHM_FICHA_VOCAB_ = ('A ACUERDOS ADAPTACION ADMINISTRADOR AGENDA ALMA ANILLO APP ARCHIVO ARCHIVOS AUTOMATICO AVISO AVISOS CALLE CAMBIO CAMINO ' +
  'CANAL CASAS CON CONTIGO CONTINUA CONFERENCIA CORTO CURSO DE DEL DIAS DIJO EL EN ENCARGO ES ESPERA ESTA ESTE FICHA FIJO FORMULARIOS ' +
  'FRANJA GUIA HABLAR HOY JORNADA JUAN LA LARGA LAS LISTA LLAMA LLAMADA LO LOS MANOS MAÑANA MEMORIA MINIMIZADA MODO MODOS NAVEGADOR ' +
  'NOTAS ORBITA PANTALLA PARA PAUSA PENDIENTE PENDIENTES PERSONALIDAD PRINCIPAL PRIVACIDAD PROXIMOS PROYECTOS QUE QUIEN RESERVAS ' +
  'RETOMAR SE SILENCIO SOLO TEMAS TEXTO TURNO ULTIMO UN VISTA VOZ WEEBO Y').split(' ');
function ahorroFichaTitulo_(t) {
  if (!t || /\d/.test(t)) return '';
  var w = t.normalize('NFD').replace(/[\u0300-\u0302\u0304-\u036f]/g, '').replace(/[^A-ZÑ\u0303 ]/g, ' ').normalize('NFC').split(/\s+/).filter(Boolean);
  return w.length && w.every(function (x) { return AHM_FICHA_VOCAB_.indexOf(x) >= 0; }) ? t : '';
}
function ahorroFichaMedida_(dv) {
  dv = dv || {};
  var q = String(dv.quien_llama || ''), bloques = [], actual = { t: '(inicio)', chars: 0 };
  q.split('\n').forEach(function (l) {
    var m = l.match(/^\s*(?:═+\s*)?([A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ0-9 ·\/()«»-]{3,48}?)\s*(?:═+|:|\(|—|$)/);
    var titulo = m && m[1].replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length >= 4 ? m[1].trim() : '';
    if (titulo) { if (actual.chars) bloques.push(actual); actual = { t: ahorroFichaTitulo_(titulo).slice(0, 40) || '(otro)', chars: 0 }; }
    actual.chars += l.length + 1;
  });
  if (actual.chars) bloques.push(actual);
  var junto = {};
  bloques.forEach(function (b) { junto[b.t] = (junto[b.t] || 0) + b.chars; });
  var otras = {};
  Object.keys(dv).forEach(function (k) { if (k !== 'quien_llama') otras[k] = String(dv[k] == null ? '' : dv[k]).length; });
  return { chars: q.length, bloques: Object.keys(junto).map(function (t) { return { t: t, chars: junto[t] }; })
    .sort(function (a, b) { return b.chars - a.chars; }).slice(0, AHM_FICHA_BLOQUES_), otras: otras };
}

/* El conjunto: lo que se compara antes y después. */
function ahorroMedirSuma_(M) {
  if (!M.length) return null;
  var s = function (f) { return M.reduce(function (a, x) { return a + (Number(f(x)) || 0); }, 0); };
  var seg = s(function (x) { return x.seg; }), cr = s(function (x) { return x.creditos; }), llm = s(function (x) { return x.llm_creditos; });
  var tl = s(function (x) { return x.tokens.turnos_llm; }), herr = {};
  M.forEach(function (x) { Object.keys(x.herramientas).forEach(function (k) { var h = x.herramientas[k], H = herr[k] = herr[k] || { n: 0, chars: 0 }; H.n += h.n; H.chars += h.chars_medio * h.n; }); });
  return { llamadas: M.length, seg_medio: Math.round(seg / M.length), creditos_min: seg ? Math.round(cr / (seg / 60)) : 0, llm_pct: cr ? Math.round(100 * llm / cr) : null,
    entrada_por_turno: tl ? Math.round(s(function (x) { return x.tokens.entrada + x.tokens.cache; }) / tl) : 0,
    cache_pct: s(function (x) { return x.tokens.entrada + x.tokens.cache; }) ? Math.round(100 * s(function (x) { return x.tokens.cache; }) / s(function (x) { return x.tokens.entrada + x.tokens.cache; })) : null,
    pct_silencio_largo: seg ? Math.round(1000 * s(function (x) { return x.seg_silencio_largo; }) / seg) / 10 : 0,
    pct_tras_ultimo: seg ? Math.round(1000 * s(function (x) { return x.seg_tras_ultimo; }) / seg) / 10 : 0,
    relleno_por_llamada: Math.round(10 * s(function (x) { return x.relleno; }) / M.length) / 10, skip_turn_por_llamada: Math.round(10 * s(function (x) { return x.skip_turn; }) / M.length) / 10,
    turnos_agente_por_llamada: Math.round(10 * s(function (x) { return x.turnos_agente; }) / M.length) / 10,
    ficha_chars_medio: Math.round(s(function (x) { return (x.ficha || {}).chars; }) / M.length),
    herramientas: Object.keys(herr).map(function (k) { return { nombre: k, n: herr[k].n, chars_medio: Math.round(herr[k].chars / herr[k].n) }; }).sort(function (a, b) { return b.n * b.chars_medio - a.n * a.chars_medio; }).slice(0, 12),
    fines: M.reduce(function (o, x) { o[x.fin] = (o[x.fin] || 0) + 1; return o; }, {}) };
}
