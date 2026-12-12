/* ═══ RESPALDO DE VOZ LOCAL (Juan, 23-nov-2026) ═════════════════════════════════════════════════════════════════════
   «ElevenLabs se renueva el 30 de noviembre. Ya excedimos nuestro límite de créditos. Pero esto no debería ser un
   limitante: cuando los créditos de ElevenLabs llegan a su límite, deberíamos pasar inmediatamente a voz local. No la del
   iPhone, sino la local que estuvimos desarrollando.»
   La app de Alma (alma-app RespaldoReglas.swift) cambia sola a la voz local en el teléfono (la voz gratis, Kokoro detrás y
   la del iPhone solo como último recurso) y piensa por el Hub (acción calle, el mismo Chat con Alma). Aquí:
     · elevenlabs_disponible en la ficha de la voz (vozWeb) y en voz_estado: falso si la última conexión de la app falló por
       créditos (la app lo avisa con la acción vozLocal) y el plan todavía no se renueva, o si el uso del mes llegó al tope
       ELEVENLABS_TOPE_CREDITOS (sin tope: el límite del plan). Con falso la app empieza directo en local y no pierde segundos.
     · elevenlabs_probar: mientras está en falso por un fallo (no por el tope), una prueba ligera de inicio cada 6 h: la app
       intenta ElevenLabs una vez (un inicio que falla no gasta créditos). Si conecta, avisa (eleven_ok) y vuelve a verdadero.
       Al renovarse el plan (reinicio de /v1/user/subscription) también vuelve solo. Nada de sondeos frecuentes.
     · El uso sale de /v1/user/subscription (no gasta créditos), en caché 15 min.
     · Sin créditos, calleAudio_ ya no pide la voz a ElevenLabs (calle.js): la frase la dice la voz local de la app.
   Alertas a Juan, en Pendientes (sin WhatsApp a terceros): una vez por periodo al pasar el 80 % del tope y una vez por
   periodo cuando Alma pasa a voz local por créditos. Registro: VOZ_LOCAL_REGISTRO (las últimas 60 entradas y salidas).
   Check con dobles: .github/respaldo-voz-local.js. */
var VOZ_LOCAL_PRUEBA_H_ = 6;          // cada cuánto se deja probar ElevenLabs mientras está sin créditos
var VOZ_LOCAL_CACHE_MIN_ = 15;        // el plan de ElevenLabs (uso del mes) en caché
var VOZ_LOCAL_ALERTA_PCT_ = 80;       // alerta a Juan al pasar este porcentaje del tope
var VOZ_LOCAL_FALLO_H_ = 24;          // un fallo por créditos sin fecha de renovación conocida vale esto
var VOZ_LOCAL_REGISTRO_MAX_ = 60;

/* La decisión, sin Google ni ElevenLabs (la prueba el check). o: { usados, limite, tope, reinicio (ms), fallo (ms),
   prueba (ms, la última prueba ligera), ahora } → { disponible, probar, motivo, pct, por }. */
function vozLocalDecidir_(o) {
  o = o || {};
  var ahora = Number(o.ahora) || Date.now(), usados = Number(o.usados) || 0, limite = Number(o.limite) || 0;
  var tope = Number(o.tope) > 0 ? Number(o.tope) : limite, reinicio = Number(o.reinicio) || 0, fallo = Number(o.fallo) || 0;
  var pct = tope > 0 ? Math.round(1000 * usados / tope) / 10 : null;
  /* El fallo vale hasta que se renueva el plan. Ojo: el reinicio que se lee DESPUÉS de renovar ya es el del mes que viene;
     por eso el fallo vence si pasó la fecha de renovación o si es de antes del periodo actual (reinicio - 1 mes). */
  var vigente = false;
  if (fallo) {
    if (reinicio) vigente = ahora < reinicio && fallo >= reinicio - 31 * 86400000;
    else vigente = ahora - fallo < VOZ_LOCAL_FALLO_H_ * 3600000;
  }
  var porTope = tope > 0 && usados >= tope;
  var out = { disponible: !vigente && !porTope, probar: false, motivo: '', pct: pct, por: porTope ? 'tope' : vigente ? 'fallo' : '', fallo_vigente: vigente };
  if (porTope) out.motivo = 'El uso de ElevenLabs del mes llegó al tope (' + usados + ' de ' + tope + ' créditos).';
  else if (vigente) {
    out.motivo = 'La última llamada no conectó por los créditos de ElevenLabs' + (reinicio ? '; se renuevan el ' + vozLocalFecha_(reinicio) : '') + '.';
    var ultima = Math.max(fallo, Number(o.prueba) || 0);
    out.probar = ahora - ultima >= VOZ_LOCAL_PRUEBA_H_ * 3600000;
  }
  return out;
}
/* En miles («882 mil»): un número largo en un aviso parece un teléfono y el filtro de datos personales lo quitaría. */
function vozLocalMil_(n) { n = Number(n) || 0; return n >= 10000 ? Math.round(n / 1000) + ' mil' : String(n); }
function vozLocalFecha_(ms) {
  var d = new Date(ms), m = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  return d.getUTCDate() + ' de ' + m[d.getUTCMonth()];
}

/* El plan de ElevenLabs: créditos usados, límite y renovación. En caché; sin llave o con error, lo último que se supo.
   sinRed: solo lo guardado (para calleAudio_, que corre en cada frase: nunca otra llamada a ElevenLabs). */
function vozLocalPlan_(fresco, sinRed) {
  var c = CacheService.getScriptCache(), p = PropertiesService.getScriptProperties();
  if (!fresco) { try { var h = JSON.parse(c.get('voz_local_plan') || 'null'); if (h) return h; } catch (e) {} }
  var key = sinRed ? '' : p.getProperty('ELEVENLABS_KEY'), out = null;
  if (key) {
    try {
      var r = uf_('https://api.elevenlabs.io/v1/user/subscription', { headers: { 'xi-api-key': key }, muteHttpExceptions: true }, 'Voz');
      if (r.getResponseCode() === 200) {
        var s = JSON.parse(r.getContentText() || '{}');
        out = { ok: true, usados: Number(s.character_count) || 0, limite: Number(s.character_limit) || 0,
          reinicio: s.next_character_count_reset_unix ? Number(s.next_character_count_reset_unix) * 1000 : 0, t: Date.now() };
      }
    } catch (e) { console.error('vozLocalPlan_: ' + e); }
  }
  if (!out) { try { out = JSON.parse(p.getProperty('VOZ_LOCAL_PLAN') || 'null'); } catch (e) {} if (out) out.viejo = true; }
  out = out || { ok: false, usados: 0, limite: 0, reinicio: 0 };
  if (sinRed) return out;
  if (out.ok && !out.viejo) { try { p.setProperty('VOZ_LOCAL_PLAN', JSON.stringify(out)); } catch (e) {} }
  try { c.put('voz_local_plan', JSON.stringify(out), VOZ_LOCAL_CACHE_MIN_ * 60); } catch (e) {}
  return out;
}

/* ¿ElevenLabs está disponible? Para la ficha de la voz, voz_estado y calleAudio_. Avisa a Juan al pasar el 80 %. */
function vozLocalEstado_(fresco, sinRed) {
  var p = PropertiesService.getScriptProperties(), plan = vozLocalPlan_(fresco, sinRed), ahora = Date.now();
  var fallo = 0; try { fallo = (JSON.parse(p.getProperty('ELEVENLABS_FALLO_CUOTA') || 'null') || {}).t || 0; } catch (e) {}
  var d = vozLocalDecidir_({ usados: plan.usados, limite: plan.limite, tope: Number(p.getProperty('ELEVENLABS_TOPE_CREDITOS')) || 0,
    reinicio: plan.reinicio, fallo: fallo, prueba: Number(p.getProperty('ELEVENLABS_PRUEBA')) || 0, ahora: ahora });
  /* El fallo ya venció (se renovó el plan): se borra, y Alma vuelve sola a ElevenLabs. */
  if (fallo && !d.fallo_vigente && !sinRed) { try { p.deleteProperty('ELEVENLABS_FALLO_CUOTA'); vozLocalAnotar_({ evento: 'vuelve', causa: 'renovado', modo: 'hub' }); } catch (e) {} }
  d.usados = plan.usados; d.limite = plan.limite; d.reinicio = plan.reinicio ? new Date(plan.reinicio).toISOString() : '';
  if (!sinRed && d.pct != null && d.pct >= VOZ_LOCAL_ALERTA_PCT_) vozLocalAlerta_('voz_uso_80', plan, { pct: Math.round(d.pct), usados: vozLocalMil_(plan.usados), tope: vozLocalMil_(Number(p.getProperty('ELEVENLABS_TOPE_CREDITOS')) || plan.limite), renueva: plan.reinicio ? vozLocalFecha_(plan.reinicio) : '' });
  return d;
}
/* Solo lo que pide calleAudio_: ¿no hay ElevenLabs? Con lo guardado (nunca lee ElevenLabs en cada frase). */
function vozLocalSinEleven_() {
  try { return !vozLocalEstado_(false, true).disponible; } catch (e) { return false; }
}

/* Una alerta por periodo del plan (no una por llamada): en Pendientes, como «Pendientes de Alma». */
function vozLocalAlerta_(tipo, plan, d) {
  var p = PropertiesService.getScriptProperties(), clave = 'VOZ_LOCAL_ALERTA_' + tipo.toUpperCase(), periodo = String((plan && plan.reinicio) || new Date().toISOString().slice(0, 7));
  if (p.getProperty(clave) === periodo) return false;
  p.setProperty(clave, periodo);
  try { var jefe = chatPrincipal_(); if (jefe) avisoPoner_(jefe, tipo, d, 'vl:' + tipo + ':' + periodo, { nivel: 2 }); } catch (e) { console.error('vozLocalAlerta_: ' + e); }
  return true;
}

/* El registro de la voz local: cuándo entró, por qué, en qué modo y cuándo volvió ElevenLabs. Sin textos de la plática. */
function vozLocalAnotar_(e) {
  var p = PropertiesService.getScriptProperties(), l = []; try { l = JSON.parse(p.getProperty('VOZ_LOCAL_REGISTRO') || '[]'); } catch (x) {}
  l.push({ t: new Date().toISOString(), evento: String(e.evento || '').slice(0, 20), causa: String(e.causa || '').slice(0, 20),
    modo: String(e.modo || '').slice(0, 20), voz: String(e.voz || '').slice(0, 60), detalle: String(e.detalle || '').slice(0, 120) });
  p.setProperty('VOZ_LOCAL_REGISTRO', JSON.stringify(l.slice(-VOZ_LOCAL_REGISTRO_MAX_)));
}

/* VOZ LOCAL FLUIDA (vozfluida.js, Juan 24-nov-2026): cuánto tardó cada tramo de cada turno de la voz local, para medir en
   llamadas reales. La app manda evento «turno» con tramos (segundos): dictado (Juan calló → su frase escrita), rapida
   (calleRapida), completo (la acción calle, si pasó), sintesis (la frase → su primer audio), total (Juan calló → la primera
   palabra de la respuesta), espera (cuándo sonó la frase de espera, si sonó), especulativo (si se usó lo pensado antes),
   interrumpida y via. Sin textos. Las últimas VOZ_LOCAL_TIEMPOS_MAX_, en VOZ_LOCAL_TIEMPOS (robot voz_local). */
var VOZ_LOCAL_TIEMPOS_MAX_ = 60, VOZ_LOCAL_TRAMOS_ = ['dictado', 'rapida', 'completo', 'sintesis', 'total', 'espera'];
/* La llegada y lo de dentro del Hub de cada pedido (ms.llega y ms.total que devolvió el Hub; vozparalelo.js, 26-nov-2026). */
var VOZ_LOCAL_TRAMOS_HUB_ = ['rapida_llega', 'rapida_hub', 'completo_llega', 'completo_hub'];
function vozLocalTramos_(t) {
  t = t || {}; var o = {};
  VOZ_LOCAL_TRAMOS_.concat(VOZ_LOCAL_TRAMOS_HUB_).forEach(function (k) { var n = Number(t[k]); if (t[k] != null && isFinite(n) && n >= 0 && n < 120) o[k] = Math.round(n * 10) / 10; });
  if (t.via) o.via = String(t.via).slice(0, 30);
  if (t.paralelo) o.paralelo = true;
  if (t.especulativo) o.especulativo = true;
  if (t.interrumpida) o.interrumpida = true;
  return o;
}
function vozLocalTurno_(b) {
  var p = PropertiesService.getScriptProperties(), l = []; try { l = JSON.parse(p.getProperty('VOZ_LOCAL_TIEMPOS') || '[]'); } catch (x) {}
  var o = vozLocalTramos_(b.tramos); o.t = new Date().toISOString(); o.modo = String(b.modo || '').slice(0, 20);
  if (b.hibrida) o.hibrida = true;
  l.push(o); p.setProperty('VOZ_LOCAL_TIEMPOS', JSON.stringify(l.slice(-VOZ_LOCAL_TIEMPOS_MAX_)));
  /* Por día y por modelo (vozhibrida.js, #1012): la primera palabra y las interrupciones de la híbrida y de la local. */
  if (typeof vhContar_ === 'function') vhContar_(b.hibrida ? 'hibrida' : 'local', { turnos: 1, interrupciones: o.interrumpida ? 1 : 0 }, o.total);
  return { ok: true };
}
/* Para el robot: la mediana de cada tramo y cuántos turnos cumplieron la meta (primera palabra ≤ 2 s sin la secretaria,
   ≤ 4 s con ella). */
function vozLocalTiemposResumen_(l) {
  l = l || []; var med = function (k) { var v = l.map(function (x) { return x[k]; }).filter(function (x) { return typeof x === 'number'; }).sort(function (a, b) { return a - b; }); return v.length ? v[Math.floor(v.length / 2)] : null; };
  var o = { turnos: l.length }; VOZ_LOCAL_TRAMOS_.concat(VOZ_LOCAL_TRAMOS_HUB_).forEach(function (k) { o[k] = med(k); });
  o.en_meta = l.filter(function (x) { return typeof x.total === 'number' && x.total <= (x.completo != null ? 4 : 2); }).length;
  return o;
}

/* VOZ LOCAL CONVERSACIONAL (Juan, 24-nov-2026: «con la voz local estamos usando la voz del iPhone y por eso se escucha
   completamente robótica»). La app habla siempre con su voz neural (la voz gratis y Kokoro, alma-app VozNeuralReglas.swift);
   la del iPhone solo si las neurales fallan de verdad, y entonces avisa con el evento «iphone» y el motivo (nunca la frase).
   Si pasa más de una vez en 7 días, un aviso a Juan en Pendientes (uno por día como mucho): algo está mal en el teléfono. */
var VOZ_LOCAL_IPHONE_DIAS_ = 7, VOZ_LOCAL_IPHONE_VECES_ = 2;
function vozLocalIphoneAviso_(registro, ahora) {
  var desde = (Number(ahora) || Date.now()) - VOZ_LOCAL_IPHONE_DIAS_ * 86400000;
  var l = (registro || []).filter(function (x) { return x && x.evento === 'iphone' && Date.parse(x.t) >= desde; });
  return { avisar: l.length >= VOZ_LOCAL_IPHONE_VECES_, veces: l.length, motivo: l.length ? String(l[l.length - 1].detalle || '') : '' };
}

/* Acción vozLocal (app de Alma, con la sesión): { evento: entra | sale | eleven_ok | eleven_fallo | iphone | turno | claudio_fin, causa:
   creditos | red | otra, modo: llamada | calle | conferencia | claudio | maricarmen, voz, detalle, tramos } → { ok,
   elevenlabs_disponible }. */
var VOZ_LOCAL_EVENTOS_ = ['entra', 'sale', 'eleven_ok', 'eleven_fallo', 'iphone'];
function vozLocalApi_(ses, b) {
  b = b || {};
  var adm = vozWebAdmin_(ses); if (!adm) return { ok: false, error: 'session' };
  if (String(b.evento || '') === 'turno') return typeof vozChicoTrasTurno_ === 'function' ? vozChicoTrasTurno_(vozLocalTurno_(b)) : vozLocalTurno_(b);   // cada turno: sin ElevenLabs ni alertas; la app no espera: el Hub chico recibe lo nuevo y la app su URL (vozchico.js)
  if (String(b.evento || '') === 'llamada') return vozHibridaLlamada_(b);   // fin de una llamada local o híbrida: minutos y despedidas (vozhibrida.js)
  if (String(b.evento || '') === 'claudio_fin') {   // fin de la conversación con Claudio local (#1543): sin textos
    if (typeof calleTraza_ === 'function') calleTraza_('claudio_fin', { via: 'claudio', seg: Math.max(0, Math.min(14400, Number(b.seg) || 0)), turnos: Math.max(0, Math.min(500, Number(b.turnos) || 0)), motivo: String(b.motivo || '').slice(0, 60) || undefined }, true);
    return { ok: true };
  }
  var ev = String(b.evento || ''); if (VOZ_LOCAL_EVENTOS_.indexOf(ev) < 0) return { ok: false, error: 'evento' };
  var causa = /^(creditos|red|otra)$/.test(String(b.causa || '')) ? String(b.causa) : 'otra';
  var p = PropertiesService.getScriptProperties(), c = CacheService.getScriptCache();
  vozLocalAnotar_({ evento: ev, causa: causa, modo: b.modo, voz: b.voz, detalle: b.detalle });
  if (ev === 'iphone') {   // Voz local conversacional: la voz del iPhone habló (solo el motivo); más de una vez en 7 días → Pendientes
    var ai = vozLocalIphoneAviso_(JSON.parse(p.getProperty('VOZ_LOCAL_REGISTRO') || '[]'), Date.now());
    if (ai.avisar) vozLocalAlerta_('voz_iphone', { reinicio: new Date().toISOString().slice(0, 10) }, { veces: ai.veces, motivo: ai.motivo.slice(0, 100) });
    return { ok: true };
  }
  if (ev === 'eleven_fallo' && causa === 'creditos') { p.setProperty('ELEVENLABS_FALLO_CUOTA', JSON.stringify({ t: Date.now(), detalle: String(b.detalle || '').slice(0, 120) })); p.setProperty('ELEVENLABS_PRUEBA', String(Date.now())); }
  if (ev === 'eleven_ok') { p.deleteProperty('ELEVENLABS_FALLO_CUOTA'); p.deleteProperty('ELEVENLABS_PRUEBA'); }
  try { c.remove('voz_local_plan'); } catch (e) {}
  var d = vozLocalEstado_(ev === 'eleven_fallo' || ev === 'eleven_ok');
  if (ev === 'entra' && causa === 'creditos') { var pl = vozLocalPlan_(false); vozLocalAlerta_('voz_local', pl, { renueva: pl.reinicio ? vozLocalFecha_(pl.reinicio) : '', voz: String(b.voz || '').slice(0, 60) }); }
  return { ok: true, elevenlabs_disponible: d.disponible };
}

/* Lo que va en la ficha de la voz (vozWebInicio_) y en voz_estado. */
function vozLocalFicha_() {
  var d = vozLocalEstado_(false), o = { elevenlabs_disponible: d.disponible };
  if (d.probar) o.elevenlabs_probar = true;
  if (!d.disponible) o.elevenlabs_motivo = d.motivo;
  return o;
}
