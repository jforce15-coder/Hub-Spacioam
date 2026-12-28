/* ═══ MEJORA DE LLAMADAS · SEMANA 21 AL 27-DIC-2026 (pedido pc1798464550843, microproyecto «Mejora de llamadas · semana», #2316) ═══
   El reporte de la semana (reporte_llamadas.js): la secretaria falló 2 de 3 veces (67 %), 2 errores en conferencia, con
   media de 4,6 s y un máximo de 13,8 s; la semana anterior, 4 de 32 con media de 10,4 s. Tres mejoras que no cambian lo que
   Juan oye ni ve (playbooks/mejora-llamadas.md: lo invisible va en un PR):

   1. REINTENTO SEGURO. Si la secretaria se cae (una excepción: la hoja o un servicio de Google que no contestó) ANTES de
      escribir nada (chat, cola, Los 4, envíos), se reintenta una vez al instante, si quedan tiempo (VOZ_SEC_REINT_MAX_MS_
      desde que llegó el pedido). Después de escribir no se reintenta: repetir duplicaría el mensaje en el chat o un envío.
      Si el segundo intento también falla, sigue lo de siempre (vozSecretariaGuardada_): va a segundo plano, que lo corre de
      nuevo a los ~45 s (el «tercer intento con espera»). No hay frase nueva de relleno: cambiaría lo que Juan oye
      (decisión de este pedido). Cada intento queda aparte en voz_traza (h «secretaria_intento»: intento 1 o 2, ok,
      transitorio y el tipo de error, sin textos), para distinguir lo pasajero de lo real.
   2. MENOS CONTEXTO EN LA LLAMADA. En canal «llamada» la secretaria manda al modelo los últimos VOZ_HIST_N_ mensajes de la
      conversación (antes 24) y cada mensaje viejo cortado a VOZ_HIST_C_ caracteres (antes 2000). El pedido de este turno va
      completo, y lo que ya se hizo (las hechas) también. Lo que llega de ElevenLabs ya era mínimo (caller_id, conv_id,
      pedido, palabras_de_juan, modo): no se toca. Cuánto se mandó queda en voz_traza (d.hist_n, d.hist_c) para medir.
   3. ALERTA SI LA SECRETARIA FALLA MÁS DEL 30 %. Al colgar (vozPostCall_), cada uso de secretaria entra a una ventana de
      1 hora (error = ElevenLabs lo marcó con error o el Hub contestó «interno»). Con 3 usos o más y más de 30 % de error,
      le llega a Juan un aviso al Centro de mando (con notificación, el canal de avisos del Hub) con la tasa, los últimos 3
      errores (solo el tipo y un trozo técnico, sin números ni correos) y el modo de llamada. Uno cada VOZ_SEC_ALERTA_CADA_H_.
   Check con dobles: .github/voz-reintento.js. Decisión 236 (docs/decisiones/236-reintento-de-la-secretaria.md) */
var VOZ_SEC_REINT_MAX_MS_ = 5000;   // el reintento solo si desde que llegó el pedido pasaron menos de esto (el plazo es de 15 s)
var VOZ_SEC_ESCRIBIO_ = false;      // vozSecretaria_ lo pone en true justo antes de su primera escritura (chat, cola, Los 4, familia)
var VOZ_SEC_VENTANA_MS_ = 3600000, VOZ_SEC_ALERTA_MIN_ = 3, VOZ_SEC_ALERTA_PCT_ = 30, VOZ_SEC_ALERTA_CADA_H_ = 6;

/* ── 1 · Reintento ─────────────────────────────────────────────────────────────────────────── */
/* El tipo de error, sin textos de nadie: tiempo, servicio de Google, cuota, red u otro. */
function vozSecErrorTipo_(e) {
  var m = String((e && e.message) || e || '');
  if (/timed? ?out|tiempo de espera|exceeded maximum execution/i.test(m)) return 'tiempo';
  if (/too many|simultaneous|cuota|quota|invoked too many|rate/i.test(m)) return 'cuota';
  if (/address unavailable|dns|connection|conexi[oó]n|socket|network/i.test(m)) return 'red';
  if (/service|servicio|unavailable|internal error|server error|try again|lock/i.test(m)) return 'servicio';
  return 'otro';
}
/* Lo pasajero (vale la pena reintentar): todo menos «otro» (un error del código se repetiría igual). */
function vozSecTransitorio_(tipo) { return tipo !== 'otro'; }
/* ¿Se puede reintentar? Solo si nada quedó escrito y si todavía hay tiempo en la llamada. */
function vozSecReintentable_(t0) {
  if (VOZ_SEC_ESCRIBIO_) return false;
  var llego = VOZ_T0_ || t0 || Date.now();
  return Date.now() - llego < VOZ_SEC_REINT_MAX_MS_;
}
/* Un intento a voz_traza, aparte del turno (sin textos). */
function vozSecIntentoTraza_(b, n, ok, tipo, t0) {
  try {
    var c = CacheService.getScriptCache(), l = []; try { l = JSON.parse(c.get('voz_traza') || '[]'); } catch (x) {}
    l.unshift({ t: new Date().toISOString(), h: 'secretaria_intento', tel: fin8_((b && b.caller_id) || '').slice(-4), ok: !!ok, intento: n,
      error: ok ? undefined : tipo, transitorio: ok ? undefined : vozSecTransitorio_(tipo), ms: Date.now() - (t0 || Date.now()) });
    c.put('voz_traza', JSON.stringify(l.slice(0, 30)), 21600);
  } catch (x) {}
}
/* vozSecretaria_ con un reintento seguro. Devuelve su resultado o lanza el error (el último) para que siga lo de siempre. */
function vozSecretariaConReintento_(b) {
  var t0 = Date.now(); VOZ_SEC_ESCRIBIO_ = false;
  try { return vozSecretaria_(b); }
  catch (e1) {
    var tipo1 = vozSecErrorTipo_(e1);
    vozSecIntentoTraza_(b, 1, false, tipo1, t0);
    if (!vozSecTransitorio_(tipo1) || !vozSecReintentable_(t0)) throw e1;
    console.error('vozSecretaria_ intento 1 (' + tipo1 + '), reintento: ' + (e1.stack || e1));
    var t1 = Date.now(); VOZ_SEC_ESCRIBIO_ = false;
    try { var r = vozSecretaria_(b); vozSecIntentoTraza_(b, 2, true, '', t1); return r; }
    catch (e2) { vozSecIntentoTraza_(b, 2, false, vozSecErrorTipo_(e2), t1); throw e2; }
  } finally { VOZ_SEC_ESCRIBIO_ = false; }
}

/* 2 · Menos contexto en la llamada: agHistLimites_ vive en agente.js, junto a opAgente_, que lo usa. */

/* ── 3 · Alerta si la secretaria falla más del 30 % ───────────────────────────────────────── */
/* Un trozo técnico del error, sin números largos (teléfonos, códigos) ni correos. */
function vozSecErrorTrozo_(v) {
  var s = typeof v === 'string' ? v : (function () { try { return JSON.stringify(v); } catch (e) { return ''; } })();
  var t = String(s || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[correo]').replace(/\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{5,}\b/g, '[código]')
    .replace(/\d[\d\s-]{2,}\d/g, '[n]').replace(/\s+/g, ' ').trim().slice(0, 60);
  return (typeof rllErrorTipo_ === 'function' ? rllErrorTipo_(s) + ': ' : '') + t;   // el tipo primero; el trozo, sin números de 4 o más ni códigos
}
/* ¿Este uso de secretaria fue un error? Lo que ElevenLabs marcó con error, o el «interno» del Hub. */
function vozSecUsoError_(tr) {
  if (!tr) return false; if (tr.is_error === true) return true;
  return /"error"\s*:\s*"interno"/.test(typeof tr.result_value === 'string' ? tr.result_value : (function () { try { return JSON.stringify(tr.result_value || ''); } catch (e) { return ''; } })());
}
/* Al colgar: los usos de secretaria de la llamada entran a la ventana; si toca, avisa. Devuelve la ventana (para el check). */
function vozSecVentanaSumar_(d, modo, ahora) {
  ahora = ahora || Date.now();
  if (Date.now() - ahora >= VOZ_SEC_VENTANA_MS_) return null;   // una llamada que llega tarde (vozRecoger_) ya no es de esta hora
  var usos = [];
  ((d && d.transcript) || []).forEach(function (t) { (t.tool_results || []).forEach(function (r) {
    if (String(r.tool_name || '') === 'secretaria') usos.push({ t: ahora, e: vozSecUsoError_(r) ? 1 : 0, m: modo || '', x: vozSecUsoError_(r) ? vozSecErrorTrozo_(r.result_value) : '' });
  }); });
  if (!usos.length) return null;
  var p = PropertiesService.getScriptProperties();
  var l = conCandado_(function () {   // candado corto, sin internet adentro (candado.js)
    var v = []; try { v = JSON.parse(p.getProperty('VOZ_SEC_VENTANA') || '[]') || []; } catch (e) {}
    v = v.concat(usos).filter(function (u) { return u && ahora - Number(u.t) < VOZ_SEC_VENTANA_MS_; }).slice(-30);   // tope: cabe en una propiedad (~9 KB)
    p.setProperty('VOZ_SEC_VENTANA', JSON.stringify(v));
    return v;
  }, { espera: 3000, ocupado: null });
  if (!l) return null;   // candado ocupado: esta llamada no entra a la ventana (no se espera más al colgar)
  vozSecAlertaSiToca_(l, ahora);
  return l;
}
/* La cuenta de la ventana: usos, errores y tasa (%). */
function vozSecVentanaCuenta_(l) {
  var n = (l || []).length, e = (l || []).filter(function (u) { return u.e; }).length;
  return { n: n, errores: e, pct: n ? Math.round(1000 * e / n) / 10 : 0 };
}
/* Avisa a Juan si en la última hora hubo 3 usos o más y más de 30 % de error, como mucho uno cada VOZ_SEC_ALERTA_CADA_H_. */
function vozSecAlertaSiToca_(l, ahora) {
  var k = vozSecVentanaCuenta_(l);
  if (k.n < VOZ_SEC_ALERTA_MIN_ || !(k.pct > VOZ_SEC_ALERTA_PCT_)) return false;
  var p = PropertiesService.getScriptProperties(), ult = Number(p.getProperty('VOZ_SEC_ALERTA_T') || 0);
  if (ult && ahora - ult < VOZ_SEC_ALERTA_CADA_H_ * 3600000) return false;
  var malos = l.filter(function (u) { return u.e; }), modos = {};
  malos.forEach(function (u) { if (u.m) modos[u.m] = (modos[u.m] || 0) + 1; });
  var ultimos = malos.slice(-3).map(function (u) { return u.x || 'sin detalle'; });
  var texto = 'La secretaria de la voz falló ' + k.errores + ' de ' + k.n + ' veces en la última hora (' + k.pct + ' %). ' +
    'Modo: ' + (Object.keys(modos).map(function (m) { return m + ' (' + modos[m] + ')'; }).join(', ') || 'sin dato') + '. ' +
    'Últimos errores: ' + ultimos.join(' · ') + '.';
  var jefe = null; try { jefe = adminsOp_().filter(function (a) { return a.principal; })[0]; } catch (e) {}
  if (!jefe || typeof pendAvisar_ !== 'function') return false;
  var ok = pendAvisar_(jefe, texto, { origen: 'monitoreo', tipo: 'atencion', fallo: 'secretaria ' + k.pct + ' %' });
  if (ok) p.setProperty('VOZ_SEC_ALERTA_T', String(ahora));
  return !!ok;
}
