/* ═══ VOZ HÍBRIDA (Juan eligió «Híbrida B», 24-nov-2026; #1012) ═══════════════════════════════════════════════════════
   «Oír lo hacemos nosotros, pensar lo hace el Hub (todas las herramientas siguen) y ElevenLabs solo pone la VOZ de Alma.»
   Medido antes (llamadas reales del agente de Alma, 19 al 23-nov, app): ~990 créditos por minuto; ~53 % es el LLM del
   agente (relee ~24 000 tokens por turno) y ~47 % la voz y el oído (por minuto). Alma habla ~40 % de la llamada: ~340
   letras por minuto. Con el modelo rápido de voz (0,5 créditos por letra) eso es ~170 créditos por minuto: ~80 % menos.
   Cómo va (la app de Alma: alma-app VozHibridaReglas.swift y ClaudioLocal en modo híbrido):
     1. Oír: el dictado del iPhone (gratis), como la Voz local fluida (vozfluida.js).
     2. Pensar: el Hub, igual que la voz local: calleRapida (respuesta rápida) y, si hace falta, la acción calle (la secretaria
        completa con todas sus herramientas).
     3. Hablar: con voz_hibrida en el pedido, el Hub agrega a la respuesta su audio con la voz de Alma de ElevenLabs (PCM 24 kHz,
        la misma salida que la voz local de la app; caché de 6 h en calleAudio_). Las frases fijas (de espera y puentes) se
        piden una vez con la acción vozHibrida y la app las guarda: cuestan una sola vez.
     4. Respaldo: si ElevenLabs no da el audio (sin créditos, caída, tarda), esa frase la dice la voz local (Respaldo de voz
        local). Sin créditos, la ficha ya no la enciende.
   INTERRUPTOR (apagado de fábrica hasta pasar la compuerta de calidad, T3): Propiedad VOZ_HIBRIDA_ON = principal (solo
   el administrador principal) · todos (todos los administradores) · nunca (apagada para todos, también a mano) · vacío o 0
   (apagada; cada quien puede encenderla a mano en la app: Ajustes → Voz y modos → Voz híbrida). La ficha de la voz dice
   si va (voz_hibrida.on) y la app decide con su ajuste (auto · encendida · apagada).
   MEDIR (T1 y el reporte del 7-dic): VOZ_MED guarda por día lo de la híbrida (letras de voz, llamadas, minutos, primera
   palabra, interrupciones, despedidas, tarjetas); cada día (aprender, la primera hora) se cierra en la hoja VOZ_POR_DIA
   junto con el agente completo medido en ElevenLabs (solo lectura, por llamada: créditos, LLM, voz, letras, primera
   palabra, interrupciones, despedidas), por canal (app y teléfono). Robots: voz_creditos (línea base y estimado),
   voz_comparar {desde, hasta} (listo para graficar), voz_reporte (la página con gráficas) y voz_compuerta (T3, con el
   tope de créditos que fijó Juan). El 7-dic, Alma le deja a Juan en Pendientes el reporte visual de la primera semana.
   Check con dobles: .github/voz-hibrida.js. */
var VH_DESDE_ = '2026-11-30';          // el día del cambio (se renuevan los créditos); VOZ_HIBRIDA_DESDE lo mueve
var VH_REPORTE_ = '2026-12-07';        // una semana después: Alma comparte el reporte visual (VOZ_HIBRIDA_REPORTE lo mueve)
var VH_HZ_ = 24000;                    // PCM 16 bits a 24 kHz: lo mismo que la voz local de la app (ClaudioLocalReglas.hzIphone)
var VH_CRED_LETRA_ = 0.5;              // créditos por letra del modelo rápido de voz (eleven_flash_v2_5 / turbo)
var VH_USD_CREDITO_ = 0.000165;        // dólares por crédito: cost_fiat / cost de llamadas reales del plan (24-nov-2026)
var VH_COMPUERTA_TOPE_ = 25000;        // Juan, 24-nov-2026: la compuerta del 30-nov gasta como mucho 25 000 créditos
var VH_COMPUERTA_HISTORIA_ = 8;        // los turnos de antes que ve la cascada en la compuerta (como FLUIDA_HISTORIA_ en una llamada)
var VH_FRASES_MAX_ = 24, VH_FRASE_LARGO_ = 400, VH_PRIMERAS_MAX_ = 200;
/* Guardia 3-dic-2026 (#1069, parte 5): con 20 s aquí, más la llegada (3-4,4 s) y el arranque, la respuesta llegaba después de
   los 25 s que espera la app y no se guardaba ninguna frase de espera con la voz de Alma (la llamada quedaba sin frase).
   Con 12 s llega a tiempo lo que alcanzó y la app pide lo que falte en otra ronda (alma-app ClaudioLocal.cargarFijas). */
var VH_FRASES_TOPE_MS_ = 12000;
var VH_HOJA_ = 'VOZ_POR_DIA';
var VH_CAB_ = ['dia', 'modelo', 'canal', 'llamadas', 'minutos', 'creditos', 'creditos_llm', 'creditos_voz', 'letras_voz', 'usd', 'usd_hub',
  'primera_palabra_s', 'interrupciones', 'despedidas', 'despedida_unica_pct', 'turnos', 'tarjetas_pct', 'actualizado'];
/* Una despedida de Alma (para contar la Despedida única en las llamadas del agente; en la app la cuenta DespedidaUnica.swift). */
var VH_DESPEDIDA_RE_ = /(que (tengas|pases|disfrutes) (un |una )?(muy )?(buen|buena|excelente|lindo|linda|bonito|bonita|feliz)|hasta (luego|pronto|ma[nñ]ana|la pr[oó]xima)|que descanses|te dejo|nos vemos|cu[ií]date|adi[oó]s|si me necesitas,? aqu[ií] estoy|gracias por tu tiempo)/i;

function vhProp_(k) { try { return String(PropertiesService.getScriptProperties().getProperty(k) || '').trim(); } catch (e) { return ''; } }
function vhDia_(ms) { return Utilities.formatDate(new Date(ms || Date.now()), CFG.TZ, 'yyyy-MM-dd'); }
function vhDesde_() { var v = vhProp_('VOZ_HIBRIDA_DESDE'); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : VH_DESDE_; }
function vhUsdCredito_() { var n = Number(vhProp_('ELEVENLABS_USD_CREDITO')); return n > 0 && n < 0.01 ? n : VH_USD_CREDITO_; }

// ── El interruptor ──────────────────────────────────────────────────────────────────────────────────────────────────

/* VOZ_HIBRIDA_ON → 'todos' · 'principal' · 'nunca' · 'no'. */
function vozHibridaGlobal_(v) {
  v = String(v == null ? vhProp_('VOZ_HIBRIDA_ON') : v).trim().toLowerCase();
  if (/^(1|todos|on|si|sí)$/.test(v)) return 'todos';
  if (v === 'principal' || v === 'juan') return 'principal';
  if (v === 'nunca' || v === 'off') return 'nunca';
  return 'no';
}
/* El interruptor por el robot (voz_hibrida_on): solo los cuatro valores de vozHibridaGlobal_; sin valor, solo dice cómo está.
   Lo usa la rutina del lanzamiento (30-nov) después de pasar la compuerta. */
function vozHibridaInterruptor_(b) {
  b = b || {}; var p = PropertiesService.getScriptProperties();
  if (b.valor != null) {
    var v = String(b.valor).trim().toLowerCase();
    if (!/^(principal|todos|no|nunca)$/.test(v)) return { ok: false, error: 'valor: principal, todos, no o nunca' };
    if (v === 'no') p.deleteProperty('VOZ_HIBRIDA_ON'); else p.setProperty('VOZ_HIBRIDA_ON', v);
    try { hoja_(CFG.TAB_LOG).appendRow([Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), '', '', 'VOZ', 'Voz híbrida: interruptor', '', '', '', '', 'VOZ_HIBRIDA_ON → ' + v + ' (robot)']); } catch (e) { console.error('log voz híbrida: ' + e); }
  }
  return { ok: true, interruptor: vozHibridaGlobal_(), desde: vhDesde_() };
}
/* La decisión, pura (la prueba el check y la repite la app): o { global, admin, principal, eleven (false: sin créditos),
   usuario: auto | on | off } → { on, por }. */
function vozHibridaDecide_(o) {
  o = o || {};
  var g = o.global || 'no', u = String(o.usuario || 'auto');
  if (!o.admin) return { on: false, por: 'solo administradores' };
  if (g === 'nunca') return { on: false, por: 'apagada para todos (VOZ_HIBRIDA_ON = nunca)' };
  if (o.eleven === false) return { on: false, por: 'sin créditos de ElevenLabs: habla la voz local' };
  if (u === 'off') return { on: false, por: 'apagada en Ajustes' };
  if (u === 'on') return { on: true, por: 'encendida a mano en Ajustes' };
  if (g === 'todos') return { on: true, por: 'encendida para todos (VOZ_HIBRIDA_ON)' };
  if (g === 'principal' && o.principal) return { on: true, por: 'encendida para el principal (VOZ_HIBRIDA_ON)' };
  return { on: false, por: 'apagada (VOZ_HIBRIDA_ON)' };
}
function vhEsPrincipal_(adm) { try { return !!(adm && (adm.principal || esAdminPrincipal_(adm))); } catch (e) { return !!(adm && adm.principal); } }
/* Lo que va en la ficha de la voz (vozWebInicio_): si va con el ajuste «auto» y si se puede encender a mano. */
function vozHibridaFicha_(adm, eleven) {
  var g = vozHibridaGlobal_(), base = { global: g, admin: !!adm, principal: vhEsPrincipal_(adm), eleven: eleven };
  var d = vozHibridaDecide_(Object.assign({ usuario: 'auto' }, base)), a_mano = vozHibridaDecide_(Object.assign({ usuario: 'on' }, base));
  return { on: d.on, por: d.por, permitida: a_mano.on, global: g, hz: VH_HZ_, desde: vhDesde_() };
}
/* ¿El Hub da la voz de Alma a esta app? (cada pedido con voz_hibrida). Sin créditos o apagada para todos: no. */
function vozHibridaPuede_(adm) {
  var sin = false; try { sin = typeof vozLocalSinEleven_ === 'function' && vozLocalSinEleven_(); } catch (e) {}
  return vozHibridaDecide_({ global: vozHibridaGlobal_(), admin: !!adm, principal: vhEsPrincipal_(adm), eleven: !sin, usuario: 'on' }).on;
}

// ── La voz de Alma por frases ───────────────────────────────────────────────────────────────────────────────────────

/* Una frase con la voz de Alma (calleAudio_: caché de 6 h, el modelo rápido, sin créditos no pregunta). Cuenta las letras. */
function vozHibridaAudio_(texto, t0, donde) {
  var a = calleAudio_(texto, t0, { donde: donde || 'híbrida', pcm: VH_HZ_ });
  if (a) vhContar_('hibrida', CALLE_VOZ_CACHE_ ? { frases: 1, cache: 1 } : { frases: 1, letras: String(texto || '').trim().length });
  else vhContar_('hibrida', { fallas: 1 });
  return a;
}
/* A la respuesta del Hub (calleRapida o calle) le pone su audio: o.audio + o.hz, o el motivo y si la app debe dejar de pedirla. */
function vozHibridaPoner_(adm, o, t0) {
  if (!o || !String(o.hablar || '').trim()) return o;
  if (!vozHibridaPuede_(adm)) { o.vozMotivo = 'voz híbrida apagada o sin créditos'; o.vozPausa = true; return o; }
  var a = vozHibridaAudio_(o.hablar, t0, 'híbrida');
  if (a) { o.audio = a; o.hz = VH_HZ_; }
  else { o.vozMotivo = CALLE_VOZ_MOTIVO_ || 'ElevenLabs no mandó audio'; if (CALLE_VOZ_PAUSA_) o.vozPausa = true; }
  return o;
}
/* Acción vozHibrida (app de Alma, con la sesión): { frases: [...] } o { texto } → { ok, hz, frases: [{ texto, audio }] }.
   Para el saludo y las frases fijas (espera, puentes), que la app guarda y no vuelve a pedir. */
function vozHibridaApi_(ses, b) {
  b = b || {};
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'session' };
  if (!vozHibridaPuede_(adm)) return { ok: false, error: 'apagada', pausa: true, motivo: 'voz híbrida apagada o sin créditos' };
  var l = (Array.isArray(b.frases) ? b.frases : [b.texto]).map(function (x) { return String(x || '').trim().slice(0, VH_FRASE_LARGO_); })
    .filter(Boolean).slice(0, VH_FRASES_MAX_);
  if (!l.length) return { ok: false, error: 'falta el texto' };
  var t0 = Date.now(), out = [];
  for (var i = 0; i < l.length; i++) {
    if (Date.now() - t0 > VH_FRASES_TOPE_MS_) break;   // la app espera 25 s: lo que falte lo pide después
    var a = vozHibridaAudio_(l[i], 0, 'híbrida · frases');
    if (!a && CALLE_VOZ_PAUSA_) return { ok: false, error: 'sin audio', pausa: true, motivo: CALLE_VOZ_MOTIVO_ };
    out.push({ texto: l[i], audio: a || '' });
  }
  return { ok: out.some(function (x) { return x.audio; }), hz: VH_HZ_, frases: out, motivo: CALLE_VOZ_MOTIVO_ || '' };
}

// ── Medir por día ───────────────────────────────────────────────────────────────────────────────────────────────────

/* VOZ_MED: { 'yyyy-MM-dd': { hibrida: {...}, local: {...}, agente: {...} } } (los días abiertos; se cierran en aprender). */
function vhMedLeer_() { try { return JSON.parse(vhProp_('VOZ_MED') || '{}') || {}; } catch (e) { return {}; } }
/* Suma a lo del día. inc: números que se suman; primera: la primera palabra de un turno (s). Pura sobre m (el check). */
function vhSumar_(m, dia, modelo, inc, primera) {
  var d = m[dia] = m[dia] || {}, x = d[modelo] = d[modelo] || {};
  Object.keys(inc || {}).forEach(function (k) { var n = Number(inc[k]); if (isFinite(n) && n) x[k] = Math.round(((x[k] || 0) + n) * 10) / 10; });
  if (typeof primera === 'number' && isFinite(primera) && primera >= 0 && primera < 60) {
    x.primeras = (x.primeras || []).concat([Math.round(primera * 10) / 10]).slice(-VH_PRIMERAS_MAX_);
  }
  Object.keys(m).sort().slice(0, -5).forEach(function (k) { delete m[k]; });   // a lo mucho 5 días abiertos
  return m;
}
function vhContar_(modelo, inc, primera) {
  var guardar = function () { var m = vhSumar_(vhMedLeer_(), vhDia_(), modelo, inc, primera); PropertiesService.getScriptProperties().setProperty('VOZ_MED', JSON.stringify(m)); };
  /* Dentro de calleRapida no se espera el candado (FLUIDA_SIN_CANDADO_, vozfluida.js): si está ocupado, esta cuenta se pierde. */
  try { if (typeof conCandado_ === 'function') conCandado_(guardar, { espera: typeof FLUIDA_SIN_CANDADO_ !== 'undefined' && FLUIDA_SIN_CANDADO_ ? 0 : 1500, ocupado: null }); else guardar(); }
  catch (e) { console.error('vhContar_: ' + e); }
}
/* De la app (vozLocal): el fin de una llamada local o híbrida { hibrida, seg, despedidas }. */
function vozHibridaLlamada_(b) {
  b = b || {};
  var seg = Math.max(0, Math.min(4 * 3600, Number(b.seg) || 0)), n = Math.max(0, Math.min(20, Math.round(Number(b.despedidas) || 0)));
  vhContar_(b.hibrida ? 'hibrida' : 'local', { llamadas: 1, seg: seg, despedidas: n, con_despedida: n > 0 ? 1 : 0, unicas: n === 1 ? 1 : 0 });
  return { ok: true };
}
/* De vozTurno (tarjetaturno.js): ¿la respuesta tuvo tarjeta? Por modelo. */
function vozHibridaTarjeta_(b, conv, tuvo) {
  var modelo = b && b.hibrida ? 'hibrida' : /^conv_(respaldo|maricarmen|local)_/.test(String(conv || '')) ? 'local' : 'agente';
  vhContar_(modelo, { turnos_tt: 1, tarjetas: tuvo ? 1 : 0 });
}
function vhMediana_(l) { l = (l || []).filter(function (x) { return typeof x === 'number' && isFinite(x); }).sort(function (a, b) { return a - b; }); return l.length ? l[Math.floor(l.length / 2)] : null; }
function vhR_(n, d) { var k = Math.pow(10, d || 0); return Math.round((Number(n) || 0) * k) / k; }

/* Lo medido de la app → la fila del día (híbrida o local). Pura. */
function vhFilaMedida_(dia, modelo, x, usdCredito, usdHub) {
  x = x || {};
  var cred = Math.round((x.letras || 0) * VH_CRED_LETRA_);
  return { dia: dia, modelo: modelo, canal: 'app', llamadas: x.llamadas || 0, minutos: vhR_((x.seg || 0) / 60, 1), creditos: modelo === 'hibrida' ? cred : 0,
    creditos_llm: 0, creditos_voz: modelo === 'hibrida' ? cred : 0, letras_voz: x.letras || 0, usd: modelo === 'hibrida' ? vhR_(cred * usdCredito, 4) : 0, usd_hub: vhR_(usdHub || 0, 4),
    primera_palabra_s: vhMediana_(x.primeras), interrupciones: x.interrupciones || 0, despedidas: x.despedidas || 0,
    despedida_unica_pct: x.con_despedida ? Math.round(100 * (x.unicas || 0) / x.con_despedida) : null, turnos: x.turnos || 0,
    tarjetas_pct: x.turnos_tt ? Math.round(100 * (x.tarjetas || 0) / x.turnos_tt) : null };
}

/* Una llamada del agente de ElevenLabs (el detalle de /v1/convai/conversations/{id}) → lo que se compara. Pura. */
function vhConvMedir_(d) {
  d = d || {};
  var md = d.metadata || {}, ch = md.charging || {}, T = d.transcript || [];
  var x = { seg: Number(md.call_duration_secs) || 0, creditos: Number(md.cost) || 0, llm: Number(ch.llm_charge) || 0, voz: Number(ch.call_charge) || 0,
    letras: Number((ch.tts_usage || {}).total_characters) || 0, usd: Number(md.cost_fiat) || 0, primeras: [], interrupciones: 0, despedidas: 0, turnos: 0 };
  T.forEach(function (t, i) {
    if (t.role !== 'agent') return;
    var msg = String(t.message || '').trim();
    if (msg) { x.turnos++; if (VH_DESPEDIDA_RE_.test(msg) && !/\?\s*$/.test(msg)) x.despedidas++; }
    if (t.interrupted) x.interrupciones++;
    var met = ((t.conversation_turn_metrics || {}).metrics || {}).convai_ttf_audio_since_silence;
    var prev = T[i - 1];
    if (msg && met && typeof met.elapsed_time === 'number' && prev && prev.role === 'user') x.primeras.push(Math.round(met.elapsed_time * 100) / 100);
  });
  return x;
}
/* Varias llamadas → la fila del día (agente, por canal). Pura. */
function vhFilaAgente_(dia, canal, L, usdHub) {
  var s = function (f) { return L.reduce(function (a, x) { return a + (Number(f(x)) || 0); }, 0); };
  var con = L.filter(function (x) { return x.despedidas > 0; }), prim = [];
  L.forEach(function (x) { prim = prim.concat(x.primeras || []); });
  return { dia: dia, modelo: 'agente', canal: canal, llamadas: L.length, minutos: vhR_(s(function (x) { return x.seg; }) / 60, 1), creditos: s(function (x) { return x.creditos; }),
    creditos_llm: s(function (x) { return x.llm; }), creditos_voz: s(function (x) { return x.voz; }), letras_voz: s(function (x) { return x.letras; }),
    usd: vhR_(s(function (x) { return x.usd; }), 4), usd_hub: vhR_(usdHub || 0, 4), primera_palabra_s: vhMediana_(prim), interrupciones: s(function (x) { return x.interrupciones; }),
    despedidas: s(function (x) { return x.despedidas; }), despedida_unica_pct: con.length ? Math.round(100 * con.filter(function (x) { return x.despedidas === 1; }).length / con.length) : null,
    turnos: s(function (x) { return x.turnos; }), tarjetas_pct: null };
}
/* El canal de una llamada del agente: la app (llamada, conferencia, web) o el teléfono (WhatsApp y número). */
function vhCanal_(c) { var g = ''; try { g = gastoElCanal_(c); } catch (e) {} return g === 'Teléfono y WhatsApp' ? 'telefono' : g === 'Otro' ? 'otro' : 'app'; }

/* Las llamadas del agente de Alma en un día (hora de Guatemala), medidas en ElevenLabs (solo GET; no gasta créditos). */
function vhAgenteDia_(dia, tope) {
  var p = PropertiesService.getScriptProperties(), key = p.getProperty('ELEVENLABS_KEY'), agente = p.getProperty('ELEVENLABS_AGENT_ID');
  if (!key || !agente) return { ok: false, error: 'falta ELEVENLABS_KEY o ELEVENLABS_AGENT_ID' };
  var H = { 'xi-api-key': key }, ini = Math.floor(Date.parse(dia + 'T00:00:00-06:00') / 1000), lista = [], cursor = '';
  for (var i = 0; i < 5; i++) {
    var r = uf_('https://api.elevenlabs.io/v1/convai/conversations?page_size=100&agent_id=' + encodeURIComponent(agente) + '&call_start_after_unix=' + ini +
      '&call_start_before_unix=' + (ini + 86400) + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''), { headers: H, muteHttpExceptions: true }, 'Voz');
    if (r.getResponseCode() !== 200) return { ok: false, error: 'ElevenLabs ' + r.getResponseCode() };
    var j = JSON.parse(r.getContentText() || '{}'); lista = lista.concat(j.conversations || []);
    if (!j.has_more || !j.next_cursor) break; cursor = j.next_cursor;
  }
  lista = lista.filter(function (c) { return (Number(c.call_duration_secs) || 0) > 0; }).slice(0, tope || 120);
  var G = { app: [], telefono: [] };
  for (var k = 0; k < lista.length; k += 20) {
    var lote = lista.slice(k, k + 20), rs = ufAll_(lote.map(function (c) { return { url: 'https://api.elevenlabs.io/v1/convai/conversations/' + encodeURIComponent(c.conversation_id), headers: H, muteHttpExceptions: true }; }), 'Voz');
    rs.forEach(function (rr, n) {
      if (rr.getResponseCode() !== 200) return;
      var canal = vhCanal_(lote[n]); if (!G[canal]) return;
      try { G[canal].push(vhConvMedir_(JSON.parse(rr.getContentText() || '{}'))); } catch (e) {}
    });
  }
  return { ok: true, llamadas: lista.length, app: G.app, telefono: G.telefono };
}
/* Lo que gastó el Hub en IA para la voz ese día (IA_USO): «Voz local…» (la híbrida y la local) y «Voz ·…» (las herramientas
   del agente). La secretaria completa («Chat operativo») la usan los dos y no entra. */
function vhIaDia_(dia) {
  var o = { hibrida: 0, agente: 0 };
  try {
    var sh = ssAlma_().getSheetByName('IA_USO'); if (!sh || sh.getLastRow() < 2) return o;
    var n = sh.getLastRow(), ini = Math.max(2, n - 15000);
    sh.getRange(ini, 1, n - ini + 1, 11).getValues().forEach(function (v) {
      var t = v[0] instanceof Date ? v[0].getTime() : Date.parse(v[0]); if (!t || vhDia_(t) !== dia) return;
      var f = String(v[2] || ''), usd = Number(v[10]) || 0;
      if (/^Voz local/i.test(f)) o.hibrida += usd; else if (/^Voz ·/i.test(f)) o.agente += usd;
    });
  } catch (e) { console.error('vhIaDia_: ' + e); }
  return o;
}

/* La hoja VOZ_POR_DIA: una fila por día, modelo y canal (se reemplaza si ya estaba). */
function vhHoja_() { return hojaCrear_(VH_HOJA_, VH_CAB_); }
function vhFilas_() {
  var sh = vhHoja_(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, VH_CAB_.length).getValues().map(function (v, i) {
    var o = { _fila: i + 2 }; VH_CAB_.forEach(function (k, j) { o[k] = v[j] instanceof Date ? vhDia_(v[j].getTime()) : v[j]; });
    o.dia = String(o.dia).slice(0, 10); return o;
  });
}
function vhGuardar_(f) {
  var sh = vhHoja_(), ya = vhFilas_().filter(function (x) { return x.dia === f.dia && x.modelo === f.modelo && x.canal === f.canal; })[0];
  f.actualizado = new Date().toISOString();
  var fila = VH_CAB_.map(function (k) { return k === 'dia' ? "'" + f.dia : (f[k] == null ? '' : f[k]); });
  if (ya) sh.getRange(ya._fila, 1, 1, VH_CAB_.length).setValues(celdaSegura_([fila], true)); else sh.appendRow(celdaSegura_(fila));
}
/* Mide el agente de un día y lo guarda (app y teléfono). */
function vhCerrarAgente_(dia) {
  var a = vhAgenteDia_(dia); if (!a.ok) return a;
  var ia = vhIaDia_(dia);
  vhGuardar_(vhFilaAgente_(dia, 'app', a.app, ia.agente));
  if (a.telefono.length) vhGuardar_(vhFilaAgente_(dia, 'telefono', a.telefono, 0));
  return { ok: true, dia: dia, app: a.app.length, telefono: a.telefono.length };
}
/* Lo medido de la app de los días ya cerrados → la hoja; quita esos días de VOZ_MED. */
function vhCerrarMedido_(hoy) {
  var m = vhMedLeer_(), hechos = [];
  Object.keys(m).sort().forEach(function (dia) {
    if (dia >= hoy) return;
    var ia = null, usd = vhUsdCredito_();
    ['hibrida', 'local'].forEach(function (mod) {
      var x = m[dia][mod]; if (!x || !(x.llamadas || x.turnos || x.letras)) return;
      if (!ia) ia = vhIaDia_(dia);
      vhGuardar_(vhFilaMedida_(dia, mod, x, usd, mod === 'hibrida' ? ia.hibrida : 0));
    });
    var ag = m[dia].agente;   // las tarjetas del agente van a su fila de la app
    if (ag && ag.turnos_tt) { var f = vhFilas_().filter(function (r) { return r.dia === dia && r.modelo === 'agente' && r.canal === 'app'; })[0];
      if (f) vhHoja_().getRange(f._fila, VH_CAB_.indexOf('tarjetas_pct') + 1).setValue(Math.round(100 * (ag.tarjetas || 0) / ag.turnos_tt)); }
    hechos.push(dia);
  });
  if (hechos.length) {
    var m2 = vhMedLeer_(); hechos.forEach(function (d) { delete m2[d]; });
    PropertiesService.getScriptProperties().setProperty('VOZ_MED', JSON.stringify(m2));
  }
  return hechos;
}
function vhSumarDia_(dia, n) { var t = Date.parse(dia + 'T12:00:00Z') + n * 86400000; return new Date(t).toISOString().slice(0, 10); }

/* Cada hora (aprender): una vez al día cierra ayer (el agente y lo de la app) y, desde el 7-dic, deja el reporte a Juan. */
function vozCreditosSiToca_() {
  var p = PropertiesService.getScriptProperties(), hoy = vhDia_(), ayer = vhSumarDia_(hoy, -1);
  if (p.getProperty('VOZ_MED_CERRADO') !== hoy) {
    /* El agente primero (su fila de la app recibe las tarjetas del día); hasta 3 días atrasados por vuelta. */
    var ult = p.getProperty('VOZ_MED_AGENTE') || vhSumarDia_(ayer, -1), listo = true;
    for (var i = 0; i < 3 && ult < ayer; i++) {
      var dia = vhSumarDia_(ult, 1), r = vhCerrarAgente_(dia);
      if (!r.ok) { console.error('vozCreditosSiToca_: ' + r.error); listo = false; break; }
      p.setProperty('VOZ_MED_AGENTE', dia); ult = dia;
    }
    try { vhCerrarMedido_(hoy); } catch (e) { console.error('vhCerrarMedido_: ' + e); }
    if (listo && ult >= ayer) p.setProperty('VOZ_MED_CERRADO', hoy);
  }
  try { vozReporteSiToca_(hoy); } catch (e) { console.error('vozReporteSiToca_: ' + e); }
}

// ── Comparar (robot voz_comparar) ───────────────────────────────────────────────────────────────────────────────────

/* filas de VOZ_POR_DIA → lo listo para graficar. Pura (el check la prueba con filas de ejemplo). */
function vozCompararFilas_(filas, desde, hasta, cambio, usdCredito) {
  cambio = cambio || VH_DESDE_; usdCredito = usdCredito || VH_USD_CREDITO_;
  var F = (filas || []).filter(function (f) { return f.dia >= desde && f.dia <= hasta; });
  var clave = function (f) { return f.modelo === 'agente' ? (f.canal === 'telefono' ? 'telefono' : 'agente') : f.modelo; };
  var dias = {}, tot = {};
  F.forEach(function (f) {
    var k = clave(f), d = dias[f.dia] = dias[f.dia] || { dia: f.dia };
    d[k] = { llamadas: +f.llamadas || 0, minutos: +f.minutos || 0, creditos: +f.creditos || 0, cred_min: +f.minutos ? Math.round((+f.creditos || 0) / +f.minutos) : null,
      usd: vhR_((+f.usd || 0) + (+f.usd_hub || 0), 3), primera_s: f.primera_palabra_s === '' || f.primera_palabra_s == null ? null : +f.primera_palabra_s,
      interrupciones: +f.interrupciones || 0, despedida_unica_pct: f.despedida_unica_pct === '' || f.despedida_unica_pct == null ? null : +f.despedida_unica_pct,
      tarjetas_pct: f.tarjetas_pct === '' || f.tarjetas_pct == null ? null : +f.tarjetas_pct, letras: +f.letras_voz || 0, llm: +f.creditos_llm || 0 };
    var t = tot[k] = tot[k] || { llamadas: 0, minutos: 0, creditos: 0, usd: 0, letras: 0, llm: 0, interrupciones: 0, _p: [], _u: [], _t: [] };
    var x = d[k]; t.llamadas += x.llamadas; t.minutos += x.minutos; t.creditos += x.creditos; t.usd += x.usd; t.letras += x.letras; t.llm += x.llm; t.interrupciones += x.interrupciones;
    if (x.primera_s != null) t._p.push(x.primera_s); if (x.despedida_unica_pct != null) t._u.push(x.despedida_unica_pct); if (x.tarjetas_pct != null) t._t.push(x.tarjetas_pct);
  });
  var prom = function (l) { return l.length ? Math.round(l.reduce(function (a, b) { return a + b; }, 0) / l.length) : null; };
  Object.keys(tot).forEach(function (k) {
    var t = tot[k]; t.minutos = vhR_(t.minutos, 1); t.usd = vhR_(t.usd, 2);
    t.cred_min = t.minutos ? Math.round(t.creditos / t.minutos) : null; t.usd_min = t.minutos ? vhR_(t.usd / t.minutos, 4) : null;
    t.llm_pct = t.creditos ? Math.round(100 * t.llm / t.creditos) : null; t.letras_min = t.minutos ? Math.round(t.letras / t.minutos) : null;
    t.primera_s = vhMediana_(t._p); t.despedida_unica_pct = prom(t._u); t.tarjetas_pct = prom(t._t);
    t.interrupciones_llamada = t.llamadas ? vhR_(t.interrupciones / t.llamadas, 1) : null;
    delete t._p; delete t._u; delete t._t;
  });
  /* La base: el agente en la app ANTES del cambio (créditos por minuto). El ahorro de cada día con híbrida: sus minutos al
     precio del agente menos lo que costó (créditos), y en dólares también menos la IA del Hub que usó. */
  var antes = F.filter(function (f) { return f.modelo === 'agente' && f.canal !== 'telefono' && f.dia < cambio; });
  var am = antes.reduce(function (a, f) { return a + (+f.minutos || 0); }, 0), ac = antes.reduce(function (a, f) { return a + (+f.creditos || 0); }, 0);
  var base = am ? Math.round(ac / am) : (tot.agente && tot.agente.cred_min) || null;
  var acum = 0, acumCred = 0, serie = [];
  var lista = Object.keys(dias).sort().map(function (k) { return dias[k]; });
  lista.forEach(function (d) {
    var h = d.hibrida;
    if (h && base && d.dia >= cambio && h.minutos) {
      var cr = h.minutos * base - h.creditos; acumCred += cr;
      acum += cr * usdCredito - Math.max(0, h.usd - h.creditos * usdCredito);   // lo del Hub (IA) se resta
    }
    if (d.dia >= cambio) serie.push({ dia: d.dia, usd: vhR_(acum, 2), creditos: Math.round(acumCred) });
  });
  var est = tot.agente && tot.agente.letras_min ? Math.round(tot.agente.letras_min * VH_CRED_LETRA_) : null;
  return { ok: true, desde: desde, hasta: hasta, cambio: cambio, usd_por_credito: usdCredito, base_cred_min: base, estimado_hibrida_cred_min: est,
    dias: lista, totales: tot, ahorro: { creditos: Math.round(acumCred), usd: vhR_(acum, 2), serie: serie } };
}
function vozComparar_(b) {
  b = b || {};
  var hoy = vhDia_(), cambio = vhDesde_();
  var desde = /^\d{4}-\d{2}-\d{2}$/.test(String(b.desde || '')) ? b.desde : vhSumarDia_(cambio, -14);
  var hasta = /^\d{4}-\d{2}-\d{2}$/.test(String(b.hasta || '')) ? b.hasta : hoy;
  var usd = vhUsdCredito_(), filas = vhFilas_();
  var ag = filas.filter(function (f) { return f.modelo === 'agente' && +f.creditos > 0 && +f.usd > 0; });   // dólares por crédito, medido
  var sc = ag.reduce(function (a, f) { return a + +f.creditos; }, 0), su = ag.reduce(function (a, f) { return a + +f.usd; }, 0);
  if (sc > 20000) usd = su / sc;
  var o = vozCompararFilas_(filas, desde, hasta, cambio, usd);
  o.hoy = vhMedLeer_()[hoy] || null;   // lo de hoy, todavía abierto
  return o;
}

// ── Línea base (robot voz_creditos) ─────────────────────────────────────────────────────────────────────────────────

/* { dias: 7 } la línea base del agente medida en vivo (sin hoja) y el estimado de la híbrida; { rellenar: true, desde,
   hasta } mide y guarda el agente día por día (hasta 2 días por vuelta: repetir con el siguiente desde); { cerrar: true }
   corre el cierre del día ahora. Solo lectura en ElevenLabs. */
function vozCreditos_(b) {
  b = b || {};
  if (b.cerrar) { PropertiesService.getScriptProperties().deleteProperty('VOZ_MED_CERRADO'); vozCreditosSiToca_(); return { ok: true, cerrado: vhDia_() }; }
  if (b.rellenar) {
    var d = String(b.desde || ''), h = String(b.hasta || vhSumarDia_(vhDia_(), -1)), hechos = [], t0 = Date.now();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { ok: false, error: 'falta desde (yyyy-MM-dd)' };
    for (var i = 0; i < 2 && d <= h && Date.now() - t0 < 90000; i++) { var r = vhCerrarAgente_(d); hechos.push(r); if (!r.ok) break; d = vhSumarDia_(d, 1); }
    return { ok: true, hechos: hechos, siguiente: d <= h ? d : '' };
  }
  var n = Math.max(1, Math.min(14, Number(b.dias) || 7)), L = [], T = [], hoy = vhDia_();
  for (var k = 1; k <= n && L.length < 40; k++) { var a = vhAgenteDia_(vhSumarDia_(hoy, -k), 40); if (a.ok) { L = L.concat(a.app); T = T.concat(a.telefono); } }
  var base = function (X) {
    if (!X.length) return null;
    var f = vhFilaAgente_('', '', X, 0), m = f.minutos || 1;
    return { llamadas: f.llamadas, minutos: f.minutos, creditos_min: Math.round(f.creditos / m), llm_pct: f.creditos ? Math.round(100 * f.creditos_llm / f.creditos) : null,
      voz_y_oido_pct: f.creditos ? Math.round(100 * f.creditos_voz / f.creditos) : null, letras_min: Math.round(f.letras_voz / m),
      usd_min: vhR_(f.usd / m, 4), primera_palabra_s: f.primera_palabra_s, interrupciones_llamada: vhR_(f.interrupciones / f.llamadas, 1), despedida_unica_pct: f.despedida_unica_pct,
      hibrida_estimada_min: Math.round(f.letras_voz / m * VH_CRED_LETRA_), ahorro_estimado_pct: f.creditos ? Math.round(100 * (1 - f.letras_voz * VH_CRED_LETRA_ / f.creditos)) : null };
  };
  return { ok: true, dias: n, nota: 'El agente cobra por minuto la voz y el oído (no por letra) y aparte el LLM; la híbrida solo paga las letras que dice Alma (0,5 créditos por letra).',
    agente_app: base(L), agente_telefono: base(T), hibrida_hoy: (vhMedLeer_()[hoy] || {}).hibrida || null, interruptor: vozHibridaGlobal_(), desde: vhDesde_() };
}

// ── El reporte visual (robot voz_reporte; el 7-dic, Alma se lo deja a Juan en Pendientes) ──────────────────────────────

function vhEsc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function vhFecha_(dia) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dia || '')); return m ? Number(m[3]) + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][Number(m[2]) - 1] : vhEsc_(dia); }
function vhNum_(n, d) { if (n == null || !isFinite(n)) return '—'; var s = vhR_(n, d || 0).toFixed(d || 0).replace('.', ','); return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
/* Una gráfica de líneas en SVG: series [{ nombre, color, puntos: [{ x: 'yyyy-MM-dd', y }] }], marca (el día del cambio). */
function vhSvgLineas_(dias, series, marca, unidad) {
  var W = 340, H = 180, iz = 40, de = 8, ar = 12, ab = 26, max = 1;
  if (!dias.length) return '<p>Todavía no hay días con la voz híbrida: aparece desde el primero.</p>';
  series.forEach(function (s) { s.puntos.forEach(function (p) { if (p.y != null) max = Math.max(max, p.y); }); });
  max = max * 1.1;
  var X = function (i) { return vhR_(iz + (dias.length > 1 ? i * (W - iz - de) / (dias.length - 1) : (W - iz - de) / 2), 1); }, Y = function (v) { return vhR_(ar + (H - ar - ab) * (1 - v / max), 1); };
  var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + vhEsc_(unidad) + ' por día">';
  [0, 0.5, 1].forEach(function (f) { var y = Y(max * f); g += '<line x1="' + iz + '" x2="' + (W - de) + '" y1="' + y + '" y2="' + y + '" class="eje"/><text x="' + (iz - 4) + '" y="' + (y + 3) + '" class="et" text-anchor="end">' + vhNum_(max * f, max < 10 ? 1 : 0) + '</text>'; });
  var im = dias.indexOf(marca); if (im < 0 && marca) { im = dias.filter(function (d) { return d < marca; }).length - 0.5; }
  if (im >= 0 && marca && dias.length) g += '<line x1="' + X(im) + '" x2="' + X(im) + '" y1="' + ar + '" y2="' + (H - ab) + '" class="marca"/><text x="' + (X(im) + 3) + '" y="' + (ar + 9) + '" class="et">cambio</text>';
  series.forEach(function (s) {
    var pts = []; dias.forEach(function (d, i) { var p = s.puntos.filter(function (q) { return q.x === d; })[0]; if (p && p.y != null) pts.push(X(i).toFixed(1) + ',' + Y(p.y).toFixed(1)); });
    if (pts.length) g += '<polyline fill="none" stroke="' + s.color + '" stroke-width="2.5" stroke-linejoin="round" points="' + pts.join(' ') + '"/>';
    pts.forEach(function (q) { var c = q.split(','); g += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="2.5" fill="' + s.color + '"/>'; });
  });
  [0, Math.floor((dias.length - 1) / 2), dias.length - 1].filter(function (v, i, a) { return v >= 0 && a.indexOf(v) === i; }).forEach(function (i) {
    g += '<text x="' + X(i) + '" y="' + (H - 8) + '" class="et" text-anchor="' + (i === dias.length - 1 && i > 0 ? 'end' : i === 0 && dias.length > 1 ? 'start' : 'middle') + '">' + vhEsc_(String(dias[i]).slice(5).split('-').reverse().join('/')) + '</text>'; });
  return g + '</svg>';
}
/* Barras horizontales: [{ nombre, valor, color, texto }]. */
function vhSvgBarras_(l, unidad) {
  var W = 340, fila = 34, H = l.length * fila + 6, iz = 112, max = 1;
  l.forEach(function (b) { if (b.valor != null) max = Math.max(max, b.valor); });
  var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + vhEsc_(unidad) + '">';
  l.forEach(function (b, i) {
    var y = i * fila + 6, w = b.valor != null ? Math.max(2, (W - iz - 70) * b.valor / max) : 0;
    g += '<text x="0" y="' + (y + 16) + '" class="nb">' + vhEsc_(b.nombre) + '</text><rect x="' + iz + '" y="' + (y + 4) + '" width="' + w.toFixed(1) + '" height="16" rx="4" fill="' + b.color + '"/>' +
      '<text x="' + vhR_(iz + w + 6, 1) + '" y="' + (y + 16) + '" class="nb">' + vhEsc_(b.texto != null ? b.texto : vhNum_(b.valor)) + '</text>';
  });
  return g + '</svg>';
}
/* El HTML del reporte (autocontenido, sin red): pura, con lo de vozCompararFilas_. */
function vhReporteHtml_(c) {
  c = c || {}; var t = c.totales || {}, A = t.agente || {}, Hb = t.hibrida || {}, Tl = t.telefono || {};
  var dias = (c.dias || []).map(function (d) { return d.dia; });
  var serie = function (k, campo) { return (c.dias || []).map(function (d) { return { x: d.dia, y: d[k] ? d[k][campo] : null }; }); };
  var GRIS = '#6F6867', DUR = '#E9826A', CLARO = '#C9C2BB';
  var ahorro = c.ahorro || {}, pct = A.cred_min && Hb.cred_min != null ? Math.round(100 * (1 - Hb.cred_min / A.cred_min)) : null;
  var tarjeta = function (tit, val, sub) { return '<div class="k"><div class="kt">' + vhEsc_(tit) + '</div><div class="kv">' + vhEsc_(val) + '</div><div class="ks">' + vhEsc_(sub || '') + '</div></div>'; };
  var h = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voz híbrida · reporte</title>' +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600&display=swap"><style>' +
    'body{margin:0;background:#FAFAFA;color:#3E3F3F;font:15px/1.45 Montserrat,system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:20px 16px 40px}' +
    'h1{font:600 24px Georgia,serif;margin:0 0 4px}h2{font:600 18px Georgia,serif;margin:26px 0 8px}p{margin:6px 0;color:#6F6867}' +
    '.ks,.kt,.et,.nb{color:#6F6867}.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:14px}' +
    '.k{background:#fff;border:1px solid #D8D4CE;border-radius:14px;padding:12px}.kt{font-size:12px}.kv{font-size:24px;font-weight:600;color:#3E3F3F}.ks{font-size:12px}' +
    '.c{background:#fff;border:1px solid #D8D4CE;border-radius:14px;padding:12px;margin-top:8px}svg{width:100%;height:auto;display:block}' +
    '.eje{stroke:#EEEAE5}.marca{stroke:#3E3F3F;stroke-dasharray:4 3}.et{font-size:10px;fill:#6F6867}.nb{font-size:12px;fill:#3E3F3F}' +
    '.ley{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:#6F6867;margin-top:6px}.ley i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}' +
    'table{width:100%;border-collapse:collapse;font-size:13px}td,th{padding:6px 4px;border-bottom:1px solid #EEEAE5;text-align:right}td:first-child,th:first-child{text-align:left}' +
    '</style></head><body><main>';
  h += '<h1>Voz híbrida contra el agente completo</h1><p>Del ' + vhFecha_(c.desde) + ' al ' + vhFecha_(c.hasta) + '. El cambio fue el ' + vhFecha_(c.cambio) + ': Alma oye con el iPhone, piensa en el Hub y ElevenLabs solo pone su voz.</p>';
  h += '<div class="g">' + tarjeta('Ahorro acumulado', '$' + vhNum_(ahorro.usd, 2), vhNum_(ahorro.creditos) + ' créditos') +
    tarjeta('Créditos por minuto', vhNum_(Hb.cred_min) + ' vs ' + vhNum_(A.cred_min), pct != null ? pct + ' % menos con la híbrida' : 'híbrida vs agente') +
    tarjeta('Primera palabra', vhNum_(Hb.primera_s, 1) + ' s vs ' + vhNum_(A.primera_s, 1) + ' s', 'mediana, híbrida vs agente') +
    tarjeta('Despedida única', (Hb.despedida_unica_pct != null ? Hb.despedida_unica_pct + ' %' : '—') + ' vs ' + (A.despedida_unica_pct != null ? A.despedida_unica_pct + ' %' : '—'), 'llamadas con una sola despedida') + '</div>';
  h += '<h2>Créditos por día</h2><div class="c">' + vhSvgLineas_(dias, [{ nombre: 'Agente (app)', color: GRIS, puntos: serie('agente', 'creditos') },
    { nombre: 'Híbrida', color: DUR, puntos: serie('hibrida', 'creditos') }, { nombre: 'Teléfono (agente)', color: CLARO, puntos: serie('telefono', 'creditos') }], c.cambio, 'Créditos') +
    '<div class="ley"><span><i style="background:' + GRIS + '"></i>Agente en la app</span><span><i style="background:' + DUR + '"></i>Híbrida</span><span><i style="background:' + CLARO + '"></i>Teléfono (sigue con el agente)</span></div></div>';
  h += '<h2>Créditos por minuto</h2><div class="c">' + vhSvgBarras_([{ nombre: 'Agente (antes)', valor: c.base_cred_min, color: GRIS },
    { nombre: 'Híbrida', valor: Hb.cred_min, color: DUR }, { nombre: 'Teléfono', valor: Tl.cred_min, color: CLARO }], 'Créditos por minuto') + '</div>';
  h += '<h2>Ahorro acumulado (USD)</h2><div class="c">' + vhSvgLineas_((ahorro.serie || []).map(function (s) { return s.dia; }), [{ nombre: 'Ahorro', color: DUR,
    puntos: (ahorro.serie || []).map(function (s) { return { x: s.dia, y: s.usd }; }) }], '', 'Dólares') + '<p>Los minutos de la híbrida al precio del agente, menos lo que costó su voz y la IA del Hub.</p></div>';
  h += '<h2>Calidad</h2><div class="c">' + vhSvgBarras_([{ nombre: 'Agente', valor: A.primera_s, color: GRIS, texto: vhNum_(A.primera_s, 1) + ' s' },
    { nombre: 'Híbrida', valor: Hb.primera_s, color: DUR, texto: vhNum_(Hb.primera_s, 1) + ' s' }], 'Primera palabra (segundos)') +
    '<p>Primera palabra: segundos desde que callas hasta que Alma empieza (mediana). Meta: 2 s en lo simple, 4 s con herramientas.</p>' +
    '<table><tr><th></th><th>Agente</th><th>Híbrida</th></tr>' +
    '<tr><td>Llamadas</td><td>' + vhNum_(A.llamadas) + '</td><td>' + vhNum_(Hb.llamadas) + '</td></tr>' +
    '<tr><td>Minutos</td><td>' + vhNum_(A.minutos, 1) + '</td><td>' + vhNum_(Hb.minutos, 1) + '</td></tr>' +
    '<tr><td>Dólares por minuto</td><td>$' + vhNum_(A.usd_min, 3) + '</td><td>$' + vhNum_(Hb.usd_min, 3) + '</td></tr>' +
    '<tr><td>Interrupciones por llamada</td><td>' + vhNum_(A.interrupciones_llamada, 1) + '</td><td>' + vhNum_(Hb.interrupciones_llamada, 1) + '</td></tr>' +
    '<tr><td>Despedida única</td><td>' + (A.despedida_unica_pct != null ? A.despedida_unica_pct + ' %' : '—') + '</td><td>' + (Hb.despedida_unica_pct != null ? Hb.despedida_unica_pct + ' %' : '—') + '</td></tr>' +
    '<tr><td>Turnos con tarjeta</td><td>' + (A.tarjetas_pct != null ? A.tarjetas_pct + ' %' : '—') + '</td><td>' + (Hb.tarjetas_pct != null ? Hb.tarjetas_pct + ' %' : '—') + '</td></tr></table></div>';
  h += '<p style="margin-top:18px">Datos medidos: el agente, en ElevenLabs por llamada; la híbrida, en la app y el Hub. Un crédito ≈ $' + vhNum_(c.usd_por_credito * 1000, 3) + ' por mil.</p></main></body></html>';
  return h;
}
/* La página del reporte (Página explicativa: la misma hoja, enlace y vencimiento de 7 días), armada en código, sin IA. */
function vozReportePagina_(adm, b) {
  b = b || {};
  var c = vozComparar_(b), html = vhReporteHtml_(c), seg = pagHtmlSeguro_(html);
  var id = 'pg' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), ahora = Date.now();
  pagHoja_().appendRow(celdaSegura_([id, new Date(ahora).toISOString(), new Date(ahora + PAG_DIAS_ * 86400000).toISOString(), String((adm && adm.email) || ''), 'voz híbrida',
    'Voz híbrida contra el agente completo', '', 'lista', pagHuella_(token), '', '', 'código', 0, celdaTrozo_(seg.html.slice(0, PAG_TROZO_)), celdaTrozo_(seg.html.slice(PAG_TROZO_))]));
  return { ok: true, id: id, enlace: CFG.HUB_URL + PAG_RUTA_ + '?id=' + id + '&t=' + token, comparar: c };
}
/* El reporte de la voz híbrida en Centro de mando › Reportes (reportes.js): Alma app › Voz, una entrega por página, para
   siempre. Solo lo que Alma deja (el 7-dic y cuando se lo piden como reporte); el robot voz_reporte (pruebas) no entra. */
function vozReporteGuardar_(pagId) {
  if (typeof repEntregar_ !== 'function') return null;
  try { return repEntregar_({ id: 'voz-hibrida', titulo: 'Voz híbrida contra el agente completo', proyecto: 'Alma app', tema: 'Voz', pedido: 'Reporte de la voz híbrida contra el agente completo', origen: 'alma' }, pagId); }
  catch (e) { console.error('vozReporteGuardar_: ' + e); return null; }
}
/* Alma arma el reporte cuando se lo piden con explicar_en_pagina (paginaexplicativa.js). */
function vozReporteTema_(tema) { return /voz h[ií]brida|cr[eé]ditos de (la )?voz|agente completo/i.test(String(tema || '')); }
/* El 7-dic (o después, una vez): el reporte de la primera semana a Juan, en Pendientes, con el enlace. */
function vozReporteSiToca_(hoy) {
  var p = PropertiesService.getScriptProperties(), dia = vhProp_('VOZ_HIBRIDA_REPORTE') || VH_REPORTE_;
  if (hoy < dia || p.getProperty('VOZ_REPORTE_ENVIADO') === dia) return false;
  var jefe = chatPrincipal_(); if (!jefe) return false;
  var r = vozReportePagina_(jefe, { desde: vhSumarDia_(vhDesde_(), -7), hasta: vhSumarDia_(hoy, -1) });
  vozReporteGuardar_(r.id);   // y queda en Centro de mando › Reportes
  var t = r.comparar.totales || {}, A = t.agente || {}, Hb = t.hibrida || {};
  avisoPoner_(jefe, 'voz_hibrida_reporte', { enlace: r.enlace, usd: vhNum_(r.comparar.ahorro.usd, 2), agente: vhNum_(r.comparar.base_cred_min), hibrida: vhNum_(Hb.cred_min),
    llamadas: Hb.llamadas || 0 }, 'vh:reporte:' + dia, { nivel: 2 });
  p.setProperty('VOZ_REPORTE_ENVIADO', dia);
  return true;
}

// ── La compuerta de calidad (T3; robot voz_compuerta) ───────────────────────────────────────────────────────────────

/* El gasto de la compuerta de hoy (créditos), con el tope que fijó Juan. Pura sobre el registro. */
function vhCompuertaPuede_(gastado, pide, tope) { tope = Math.min(VH_COMPUERTA_TOPE_, Number(tope) > 0 ? Number(tope) : VH_COMPUERTA_TOPE_); return (Number(gastado) || 0) + (Number(pide) || 0) <= tope; }
/* La pregunta y la respuesta del agente en una llamada real (el texto vive en ElevenLabs, nunca en el repo). historia: lo
   que se dijo antes en esa llamada (los últimos turnos con texto), lo que la cascada tendría en una llamada real. */
function vhCompuertaOriginal_(conv, turno, H) {
  var r = uf_('https://api.elevenlabs.io/v1/convai/conversations/' + encodeURIComponent(conv), { headers: H, muteHttpExceptions: true }, 'Voz');
  if (r.getResponseCode() !== 200) return null;
  return vhCompuertaTurno_(JSON.parse(r.getContentText() || '{}').transcript || [], turno);
}
/* El transcript de ElevenLabs y el turno → { pregunta, agente, agente_s, historia }. Pura (el check la prueba). */
function vhCompuertaTurno_(T, turno) {
  var u = (T || [])[turno]; if (!u || u.role !== 'user') return null;
  var historia = [];
  for (var h = 0; h < turno; h++) { var m = String(T[h].message || '').trim(); if (m && m !== '...' && (T[h].role === 'user' || T[h].role === 'agent')) historia.push({ de: T[h].role === 'user' ? 'yo' : 'alma', texto: m.slice(0, 600) }); }
  var resp = [], seg = null;
  for (var i = turno + 1; i < T.length && T[i].role !== 'user'; i++) {
    if (T[i].message) resp.push(String(T[i].message));
    var met = ((T[i].conversation_turn_metrics || {}).metrics || {}).convai_ttf_audio_since_silence;
    if (seg == null && met && typeof met.elapsed_time === 'number') seg = met.elapsed_time;
  }
  return { pregunta: String(u.message || ''), agente: resp.join(' ').slice(0, 600), agente_s: seg, historia: historia.slice(-VH_COMPUERTA_HISTORIA_) };
}
/* { preguntas: [{ id, conv, turno, tipo }], voz: true|false, tope, prueba } → por pregunta: la de la cascada (solo lee: la
   respuesta rápida en especulativo; lo que pide hacer solo se enruta, nunca se ejecuta), el agente de entonces y el juez.
   Gasta créditos solo con voz (las letras de la cascada); se corta sola al tope (25 000, VH_COMPUERTA_TOPE_). Antes del
   30-nov solo con prueba (sin voz). */
function vozCompuerta_(b) {
  b = b || {};
  var p = PropertiesService.getScriptProperties(), hoy = vhDia_(), voz = !!b.voz && !b.prueba;
  if (voz && hoy < vhDesde_()) return { ok: false, error: 'La compuerta con voz se corre desde el ' + vhDesde_() + ' (créditos renovados). Hoy solo con prueba: true.' };
  var key = p.getProperty('ELEVENLABS_KEY'); if (!key) return { ok: false, error: 'falta ELEVENLABS_KEY' };
  var g = {}; try { g = JSON.parse(p.getProperty('VOZ_COMPUERTA_GASTO') || '{}') || {}; } catch (e) {}
  if (g.dia !== hoy) g = { dia: hoy, creditos: 0 };
  var adm = agPrincipal_(), H = { 'xi-api-key': key }, out = [], t0 = Date.now(), corte = '';
  /* Como al empezar una llamada (vozWebInicio_ arma La lista y vozInicio_ la Ficha de la llamada), fuera del reloj de cada
     pregunta: si no, la primera que la necesita paga armarla (p05 tardó 8,3 s). */
  try { if (typeof fluidaFichaBloque_ === 'function') fluidaFichaBloque_(adm, true); if (typeof listaParaVoz_ === 'function') listaParaVoz_(adm); } catch (e) { console.error('vozCompuerta_ inicio: ' + e); }
  (b.preguntas || []).slice(0, 12).forEach(function (q) {
    if (corte || Date.now() - t0 > 270000) { corte = corte || 'tiempo'; return; }
    var o = vhCompuertaOriginal_(String(q.conv || ''), Number(q.turno), H);
    if (!o) { out.push({ id: q.id, error: 'no encontré la pregunta' }); return; }
    var x = { id: q.id, tipo: q.tipo, camino: fluidaDecide_(o.pregunta), agente_s: o.agente_s };
    var r0 = Date.now(), r = null;
    /* Como en la llamada real (compuerta 30-nov-2026: antes iba sin nada y casi todo «pasaba a la secretaria»): con lo que se
       dijo antes en ESA llamada (no el chat de hoy) y la Ficha de la llamada; en especulativo y con compuerta no guarda nada
       ni mueve La lista. */
    /* El reloj de la respuesta rápida empieza con ESTA pregunta, como en una llamada (compuerta 30-nov, segunda ronda: contaba
       desde el inicio del lote, con la pregunta anterior, su juez y la lectura de ElevenLabs, y todo lo que pedía leer salía
       «pasa: tiempo»). */
    if (x.camino === 'rapida') { try { PETICION_T0_ = Date.now(); r = calleRapida_({ email: adm.email }, { texto: o.pregunta, especulativo: true, compuerta: true, historia: o.historia }); } catch (e) { r = { ok: false, error: String(e) }; } }
    x.cascada_s = vhR_((Date.now() - r0) / 1000, 1);
    x.cascada = r && r.hablar ? r.hablar : r && r.pasar ? '(pasa a la secretaria con el puente: «' + r.puente + '»)' : '(pasa a la secretaria: ' + x.camino + ')';
    x.via = r && r.ms ? r.ms.via : x.camino;
    x.contesta = !!(r && r.hablar);
    if (r && r.ms && r.ms.p) x.pasos = r.ms.p;   // ms por paso (sin textos): dónde se va el tiempo
    if (voz && r && r.hablar) {
      var pide = Math.ceil(r.hablar.length * VH_CRED_LETRA_);
      if (!vhCompuertaPuede_(g.creditos, pide, b.tope)) { corte = 'tope de ' + Math.min(VH_COMPUERTA_TOPE_, Number(b.tope) || VH_COMPUERTA_TOPE_) + ' créditos'; }
      else { var a = vozHibridaAudio_(r.hablar, 0, 'compuerta'); if (a && !CALLE_VOZ_CACHE_) g.creditos += pide; x.audio = a ? 'ok' : (CALLE_VOZ_MOTIVO_ || 'sin audio'); }
    }
    if (!b.sin_juez) x.juez = vhJuez_(o.pregunta, o.agente, x.cascada, q.tipo);
    out.push(x);
  });
  p.setProperty('VOZ_COMPUERTA_GASTO', JSON.stringify(g));
  var peores = out.filter(function (x) { return x.juez && x.juez.veredicto === 'peor'; }).length;
  /* Lo que Juan pidió (30-nov-2026, «A»): que conteste ella misma lo simple. Cuántas de leer y charla contestó sin pasar. */
  var simples = out.filter(function (x) { return x.tipo === 'leer' || x.tipo === 'charla'; }), contesto = simples.filter(function (x) { return x.contesta; }).length;
  var sinJuez = b.sin_juez ? 0 : out.filter(function (x) { return x.error || !x.juez || !/^(mejor|igual)$/.test(x.juez.veredicto) && x.juez.veredicto !== 'peor'; }).length;
  var divididos = out.filter(function (x) { return x.juez && x.juez.dividido; }).length;   // el juez no votó igual las 3 veces
  return { ok: true, prueba: !!b.prueba, voz: voz, creditos_hoy: g.creditos, tope: VH_COMPUERTA_TOPE_, corte: corte, resultados: out, peores: peores, sin_juez: sinJuez, divididos: divididos,
    simples: simples.length, contesto: contesto,
    pasa: !corte && out.length > 0 && peores === 0 && sinJuez === 0 };
}
/* El juez (modelo rápido, barato): ¿la respuesta de la cascada es peor que la del agente? Lo que pasa a la secretaria se
   juzga por el camino (hacer → secretaria es lo correcto).
   JUEZ ESTABLE (compuerta del 30-nov, tercera ronda; Juan eligió «A»): una sola opinión del juez cambiaba de una corrida a
   otra (p12 y p13 salieron «igual» en la 3ª y «peor» en la 4ª con la misma respuesta; p11 «sin juez» y al re-juzgar
   «peor»). Ahora cada pregunta se juzga VH_JUEZ_VOTOS_ veces y gana la mayoría (vhJuezMayoria_); si no coinciden todos,
   se reporta «dividido» con los votos. Si una vez no contesta, se pide otra (hasta VH_JUEZ_INTENTOS_); sin mayoría
   queda «sin juez» y la compuerta NO pasa. El criterio es el mismo de antes (no se ablanda para que pase). El modelo
   rápido (familia 5.5) no acepta temperature: va sin ella y con esfuerzo bajo (claude_ con temp null). */
var VH_JUEZ_VOTOS_ = 3, VH_JUEZ_INTENTOS_ = 6;
var VH_JUEZ_ORDEN_ = { peor: 0, igual: 1, mejor: 2 };
var VH_JUEZ_SISTEMA_ = JSON.stringify({ rol: 'Juez de calidad de la voz de Alma (asistente de Spacio AM).',
  tarea: 'Compara dos respuestas habladas a la misma pregunta: A (el agente de antes) y B (la nueva). Di si B es mejor, igual o peor para Juan.',
  pasos: ['Mira si responde lo que pidió, si es corta y natural para el oído y si no inventa nada.', 'Si B dice que pasa a la secretaria y la pregunta pide hacer algo o buscar a fondo, cuenta como igual.',
    'Los datos pueden haber cambiado desde entonces: no castigues un dato distinto, solo la forma y si responde.'],
  restricciones: ['Nada de datos personales en la razón.'], formato_de_respuesta: 'Solo JSON: {"veredicto":"mejor|igual|peor","razon":"una frase corta"}' });
function vhJuez_(pregunta, agente, cascada, tipo) {
  var user = 'Tipo: ' + tipo + '\nPregunta: ' + pregunta + '\nA: ' + agente + '\nB: ' + cascada, votos = [], ult = '';
  for (var i = 0; i < VH_JUEZ_INTENTOS_ && votos.length < VH_JUEZ_VOTOS_; i++) {
    try {
      var t = String(claude_(rapidoModelo_(), 500, VH_JUEZ_SISTEMA_, user, null, undefined, undefined, 'revisar') || '');
      var v = vhJuezLeer_(t); if (v) votos.push(v); else ult = t.slice(0, 80);
    } catch (e) { ult = String(e).slice(0, 80); }
  }
  return vhJuezMayoria_(votos, ult);
}
/* Los votos del juez [{ veredicto, razon }] → { veredicto, razon, votos, dividido }. Pura (el check la prueba). Gana la
   mayoría; con empate (los 3 distintos), el más estricto de los empatados: un juez que no se pone de acuerdo no hace
   pasar la compuerta. Con menos de 2 votos, o solo 2 que no coinciden, «sin juez» (y la compuerta no pasa). */
function vhJuezMayoria_(votos, ult) {
  votos = (votos || []).filter(function (v) { return v && VH_JUEZ_ORDEN_.hasOwnProperty(v.veredicto); });
  var n = {}; votos.forEach(function (v) { n[v.veredicto] = (n[v.veredicto] || 0) + 1; });
  var ks = Object.keys(n), max = 0; ks.forEach(function (k) { if (n[k] > max) max = n[k]; });
  var lista = votos.map(function (v) { return v.veredicto; });
  if (votos.length < 2 || (votos.length === 2 && ks.length === 2)) return { veredicto: 'sin juez', razon: 'el juez no contestó' + (votos.length ? ' (' + votos.length + ' de ' + VH_JUEZ_VOTOS_ + ' votos)' : '') + (ult ? ' (' + ult + ')' : ''), votos: lista, dividido: ks.length > 1 };
  var gana = ks.filter(function (k) { return n[k] === max; }).sort(function (a, b) { return VH_JUEZ_ORDEN_[a] - VH_JUEZ_ORDEN_[b]; })[0];
  var razon = (votos.filter(function (v) { return v.veredicto === gana; })[0] || {}).razon || '';
  return { veredicto: gana, razon: razon, votos: lista, dividido: ks.length > 1 };
}
/* Lo que dijo el juez → { veredicto, razon } o null. Pura: acepta mayúsculas, acentos y el JSON entre comillas de código. */
function vhJuezLeer_(t) {
  var m = /\{[\s\S]*?\}/.exec(String(t || '')), j = null;
  try { j = m ? JSON.parse(m[0]) : null; } catch (e) { j = null; }
  var v = String((j && j.veredicto) || (/\b(mejor|igual|peor)\b/i.exec(String(t || '')) || [])[1] || '').toLowerCase().trim();
  return /^(mejor|igual|peor)$/.test(v) ? { veredicto: v, razon: String((j && j.razon) || '').slice(0, 160) } : null;
}
