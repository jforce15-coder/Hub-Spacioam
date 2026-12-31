/* ═══ VENTANA PARA DESHACER (Juan, 6-dic-2026: «poner algún tiempo de espera antes de enviar en caso el usuario quiera
   revertir el envío. Quizás 2 o 3 min») ══════════════════════════════════════════════════════════════════════════════
   Lo que Alma envía por orden de Juan (huésped por la plataforma o WhatsApp, equipo, socios, contactos personales y
   correos) no sale en el momento: sale a los ENVIO_ESPERA_MIN_ minutos. Mientras tanto Juan puede deshacerlo:
     · diciendo o escribiendo «no lo mandes», «espera» o «cancela» (chat, Modo calle, WhatsApp o la llamada): el atajo de
       abajo (envioEsperaAtajo_) si el mensaje es solo eso; si dice más, Alma lo razona con la nota del turno
       (envioEsperaBloque_) y la herramienta envio_en_espera;
     · con el botón «No lo mandes» del chat (el bloque [[opciones]] que agrega envioEsperaCierre_).
   Al deshacerlo el texto queda como borrador (el de la reserva, el del equipo o el de la respuesta de correo) para editarlo.
   Si Juan pide que salga ya («mándalo ya mismo», «es urgente»), sale en el momento: lo decide el razonamiento del
   entregable (criterio «prisa», campo ya, entregable.js), no una lista. El botón «Mándalo ya» hace lo mismo.
   Cómo: agEjecutar_ envuelve las herramientas que envían (envioEsperaEnvolver_) y, mientras corren, las funciones que de
   verdad mandan (hubResponder_, hubResponderWa_, waEnviarAlguien_, adjEnviarWa_, personalEnviar_, correoSimple_,
   correoResponderEnviar_) no mandan: guardan sus mismos argumentos en la hoja ALMA_ENVIOS_ESPERA (envioEsperaRetener_). A
   los 2 minutos un disparador corto (y procesarCola, cada minuto, de respaldo) llama esa misma función con esos mismos
   argumentos (envioEsperaProcesar_): sale exactamente lo que Juan aprobó, una sola vez (la marca «enviando» se toma con
   el candado). Al salir no se anuncia nada; si falla, el aviso llega a su chat y a Pendientes.
   No esperan: las respuestas automáticas a huéspedes (contención, CONTENCION_BANCO_), los envíos de los agentes sin orden
   de Juan, los programados, el «envío con deshacer» de las decisiones (ya tiene el suyo) y los de la familia.
   Propiedad ENVIO_ESPERA = 0 la apaga (todo sale en el momento, como antes).
   Decisión 013 (docs/decisiones/013-ventana-para-deshacer.md).
   Check con dobles: .github/envio-espera.js. */

var ENVIO_ESPERA_MIN_ = 2;   // Decisión 013 (ventana para deshacer): lo que Alma envía por orden de Juan sale a los 2 minutos
var ENVIO_ESPERA_HERR_ = ['enviar_a_huesped', 'escribir_a_equipo', 'mensaje_personal', 'responder_correo', 'enviar_correo', 'oferta_enviar'];
var ENVIO_ESPERA_CAB_ = ['id', 'creado', 'email', 'sale', 'estado', 'fn', 'args', 'para', 'resumen', 'canal', 'resultado', 'meta', 'terminado'];
var ENVIO_ESPERA_FRASE_ = 'Sale en ' + ENVIO_ESPERA_MIN_ + ' minutos; si cambias de idea, dime «no lo mandes».';
var ENVIO_ESPERA_NO_ = 'No lo mandes', ENVIO_ESPERA_YA_ = 'Mándalo ya';   // los botones del chat
var ENVIO_ESPERA_ACTIVA_ = false;   // true solo mientras corre una herramienta envuelta: ahí las funciones que mandan, guardan
var ENVIO_ESPERA_TOMADOS_ = [];     // lo guardado en esta herramienta (envioEsperaEnvolver_ lo pasa a la hoja)
var ENVIO_ESPERA_DISPARADOR_ = 'envioEsperaSalirPronto';

/* Las funciones que de verdad mandan, con cómo vuelven a llamarse con los argumentos guardados. Un mapa explícito: de la
   hoja nunca sale el nombre de una función cualquiera. */
var ENVIO_ESPERA_SALIDA_ = {
  hubResponder_: function (a) { return hubResponder_(a[0], a[1], a[2], a[3], a[4]); },
  hubResponderWa_: function (a) { return hubResponderWa_(a[0], a[1], a[2], a[3], a[4]); },
  waEnviarAlguien_: function (a) { return waEnviarAlguien_(a[0], a[1], a[2]); },
  adjEnviarWa_: function (a) { var it = adjLeer_(a[2]); if (!it.ok) return { ok: false, error: it.error }; return adjEnviarWa_(a[0], a[1], it.items, a[3], a[4]); },
  personalEnviar_: function (a) { var adm = a[0] && a[0].email ? adminPorEmail_(a[0].email) : null; return personalEnviar_(adm, a[1], a[2], a[3], a[4], a[5], a[6], a[7]); },
  correoSimple_: function (a) { return correoSimple_(a[0], a[1], a[2]); },
  correoResponderEnviar_: function (a) { return correoResponderEnviar_(a[0]); }
};

function envioEsperaEncendida_() {
  try { return String(PropertiesService.getScriptProperties().getProperty('ENVIO_ESPERA') || '') !== '0'; } catch (e) { return true; }
}
/* ¿Esta herramienta espera? Solo las que envían, pedidas por un administrador en un canal donde manda su palabra (la
   guardia de envíos, envioconfirma.js) o aprobadas por él en Pendientes. La familia (herramientas limitadas) no. */
function envioEsperaAplica_(nombre) {
  if (ENVIO_ESPERA_HERR_.indexOf(nombre) < 0) return false;
  if (typeof AGENTE_PERMITIDAS_ !== 'undefined' && AGENTE_PERMITIDAS_) return false;
  var aprobada = typeof CONSULTA_APROBADA_ !== 'undefined' && !!CONSULTA_APROBADA_;
  if (!aprobada && !(typeof envioGuardiaAplica_ === 'function' && envioGuardiaAplica_())) return false;
  return envioEsperaEncendida_();
}

/* ── Lo que hacen las funciones que mandan, al empezar: var h = envioEsperaRetener_('<fn>', arguments); if (h) return h;
   null = manda como siempre (fuera de una herramienta envuelta, urgente, o si no se puede guardar). */
function envioEsperaRetener_(fn, a) {
  if (!ENVIO_ESPERA_ACTIVA_ || !ENVIO_ESPERA_SALIDA_[fn]) return null;
  if (envioEsperaPrisa_()) return null;   // Juan pidió que salga ya (entregable.js)
  var args = envioEsperaArgs_(fn, a); if (!args) return null;
  var id = 'ee' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
  ENVIO_ESPERA_TOMADOS_.push({ id: id, fn: fn, args: args, sale: Date.now() + ENVIO_ESPERA_MIN_ * 60000, para: envioEsperaPara_(fn, args), texto: envioEsperaTexto_(fn, args), canal: envioEsperaCanal_(fn), meta: {} });
  var r = { ok: true, en_espera: true, espera_id: id, sale_en_min: ENVIO_ESPERA_MIN_ };
  if (fn === 'correoResponderEnviar_') { r.enviado = true; r.enviado_a = args[0].para; r.asunto = args[0].asunto; }   // correoResponder_ anota el hecho con esto
  return r;
}
/* ¿Juan pidió que salga ya? Lo dice el juicio de esta herramienta; si la herramienta no lo pidió (enviar_correo en el chat),
   se le pregunta al mismo juez (misma conversación: la caché del entregable). Aprobada en Pendientes: espera. */
function envioEsperaPrisa_() {
  if (typeof ENVIO_ULTIMO_JUICIO_ === 'undefined') return false;
  if (!ENVIO_ULTIMO_JUICIO_ && !(typeof CONSULTA_APROBADA_ !== 'undefined' && CONSULTA_APROBADA_) && typeof envioJuzgar_ === 'function' && typeof envioGuardiaAplica_ === 'function' && envioGuardiaAplica_()) {
    try { var t = envioTurnoTexto_(); envioJuzgar_(t, '', envioConversacionTurno_(t)); } catch (e) { console.error('envioEsperaPrisa_: ' + e); }
  }
  return !!(ENVIO_ULTIMO_JUICIO_ && ENVIO_ULTIMO_JUICIO_.ya);
}
/* Los argumentos, guardables en una celda: el administrador por su correo y los archivos por su id. null si no se puede. */
function envioEsperaArgs_(fn, a) {
  try {
    var x = Array.prototype.slice.call(a || []);
    if (fn === 'personalEnviar_') x[0] = { email: String((x[0] && x[0].email) || '') };
    if (fn === 'adjEnviarWa_') x[2] = (x[2] || []).map(function (i) { return String((i && i.id) || i || ''); });
    var j = JSON.stringify(x);
    return j && j.length < 40000 ? JSON.parse(j) : null;
  } catch (e) { console.error('envioEsperaArgs_: ' + e); return null; }
}
function envioEsperaTexto_(fn, a) {
  var t = fn === 'personalEnviar_' ? a[3] : fn === 'correoSimple_' ? a[2] : fn === 'correoResponderEnviar_' ? (a[0] || {}).texto : a[1];
  return String(t || '');
}
function envioEsperaPara_(fn, a) {
  if (fn === 'waEnviarAlguien_') return String((a[2] && a[2].nombre) || a[0] || '');
  if (fn === 'personalEnviar_') return String(a[1] || a[2] || '');
  if (fn === 'correoSimple_') return String(a[0] || '');
  if (fn === 'correoResponderEnviar_') return String((a[0] || {}).para || '');
  return String(a[0] || '');
}
function envioEsperaCanal_(fn) { return fn === 'hubResponder_' ? 'plataforma' : /^correo/.test(fn) ? 'correo' : 'whatsapp'; }
/* La herramienta anota lo que hay que olvidar si se deshace (las claves de su freno de duplicado). */
/* Justo antes de mandar algo que esperaba, si es de una Oferta (oferta.js): '' = sigue; si no, por qué no sale. */
function ofertaParada_(m) {
  var id = m && (m.oferta || m.oferta_enc); if (!id) return '';
  try { var v = ofertaViva_(String(id)); return v === true ? '' : v === false ? 'cancelada' : 'no pude revisar su oferta'; } catch (e) { console.error('ofertaParada_: ' + e); return 'no pude revisar su oferta'; }
}
function envioEsperaSoltar_(ids) { ENVIO_ESPERA_TOMADOS_ = ENVIO_ESPERA_TOMADOS_.filter(function (t) { return ids.indexOf(t.id) < 0; }); }   // lo guardado que ya no va (oferta.js)
function envioEsperaMeta_(id, m) {
  ENVIO_ESPERA_TOMADOS_.forEach(function (t) { if (t.id === id) Object.keys(m || {}).forEach(function (k) { t.meta[k] = m[k]; }); });
}

/* ── La herramienta envuelta (agEjecutar_): corre igual, lo que iba a salir queda guardado y el resultado lo dice. ── */
function envioEsperaEnvolver_(adm, nombre, inp, ctx) {
  ENVIO_ESPERA_ACTIVA_ = true; ENVIO_ESPERA_TOMADOS_ = [];
  if (typeof ENVIO_ULTIMO_JUICIO_ !== 'undefined') ENVIO_ULTIMO_JUICIO_ = null;   // el juicio de ESTA herramienta (envioFreno_ → envioJuzgar_)
  var antes = ((ctx && ctx.hechas) || []).length, r;
  try { r = agEjecutar_(adm, nombre, inp, ctx); } finally { ENVIO_ESPERA_ACTIVA_ = false; }
  var tom = ENVIO_ESPERA_TOMADOS_; ENVIO_ESPERA_TOMADOS_ = [];
  if (!tom.length) return r;
  var nuevas = ((ctx && ctx.hechas) || []).slice(antes).filter(function (h) { return h && (h.tipo === 'mensaje' || h.tipo === 'correo') && !h.error; });
  tom.forEach(function (t, i) {
    var h = nuevas.length === tom.length ? nuevas[i] : nuevas[0];
    if (h) { t.para = h.huesped || h.nombre || t.para; t.resumen = h.resumen || ''; }
  });
  /* Las palabras de Juan del turno viajan con el envío: la segunda mirada (segundamirada.js) las compara justo antes de salir. */
  tom.forEach(function (t) { try { if (typeof envioPalabrasTurno_ === 'function') t.meta.juan = String(envioPalabrasTurno_() || '').slice(0, 400); } catch (e) {} });
  if (!envioEsperaGuardar_(adm, tom)) {
    /* Sin la hoja no hay cómo deshacer ni cómo mandarlo después: sale ya, como antes. */
    console.error('envioEsperaEnvolver_: no se pudo guardar; sale en el momento');
    var fallo = tom.map(function (t) { var x = ofertaParada_(t.meta) ? null : envioEsperaMandar_(t.fn, t.args); return x && x.ok ? '' : (t.para + ': ' + ((x && x.error) || 'no salió')); }).filter(Boolean);
    if (r && typeof r === 'object' && fallo.length) { r.ok = false; r.error = 'NO SE ENVIÓ: ' + fallo.join('; '); }
    return r;
  }
  nuevas.forEach(function (h) { h.en_espera = true; h.resumen = '⏳ Sale en ' + ENVIO_ESPERA_MIN_ + ' min · ' + String(h.resumen || ''); });
  if (ctx) ctx.enEspera = (ctx.enEspera || []).concat(tom.map(function (t) { return { id: t.id, para: t.para }; }));
  if (r && typeof r === 'object') {
    delete r.enviado;
    r.en_espera = { sale_en_min: ENVIO_ESPERA_MIN_, ids: tom.map(function (t) { return t.id; }) };
    r.nota = 'TODAVÍA NO SALIÓ: sale en ' + ENVIO_ESPERA_MIN_ + ' minutos para que Juan pueda deshacerlo. Dile solo «' + ENVIO_ESPERA_FRASE_ + '» (nunca «enviado», «listo» ni «le llegó»). Si Juan dice que no lo mandes, que espere o lo cambia, llama envio_en_espera con accion = deshacer; si quiere que salga ya, accion = ya.';
  }
  return r;
}
/* Lo guardado pasa a la hoja (con el candado) y se arma el disparador corto. true si quedó guardado. */
function envioEsperaGuardar_(adm, tom) {
  var soltar = candadoTomar_(8000); if (!soltar) return false;
  try {
    var sh = hojaCrear_('ALMA_ENVIOS_ESPERA', ENVIO_ESPERA_CAB_), ahora = new Date().toISOString();
    tom.forEach(function (t) {
      sh.appendRow(celdaSegura_([t.id, ahora, String((adm && adm.email) || ''), new Date(t.sale).toISOString(), 'espera', t.fn, JSON.stringify(t.args), String(t.para || '').slice(0, 200),
        String(t.resumen || '').slice(0, 300), t.canal, '', JSON.stringify(t.meta || {}), '']));
    });
    envioEsperaProximo_(sh);
    PropertiesService.getScriptProperties().setProperty('ENVIO_ESPERA_ULT', String(Date.now()));
  } catch (e) { console.error('envioEsperaGuardar_: ' + e); return false; } finally { soltar(); }
  envioEsperaAgendar_(tom[0].sale - Date.now() + 2000);
  return true;
}
/* Un disparador corto para que salga a sus 2 minutos (procesarCola, cada minuto, es el respaldo). Si ya hay uno, se queda:
   al correr, vuelve a armar el siguiente. */
function envioEsperaAgendar_(ms) {
  try {
    if (ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === ENVIO_ESPERA_DISPARADOR_; })) return;
    ScriptApp.newTrigger(ENVIO_ESPERA_DISPARADOR_).timeBased().after(Math.max(1000, Math.round(ms))).create();
  } catch (e) { console.error('envioEsperaAgendar_: ' + e); }
}
function envioEsperaSalirPronto() {
  cupoCanal_('Huéspedes');   // es lo que Juan ya ordenó: nunca se pausa por cupo
  try { ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === ENVIO_ESPERA_DISPARADOR_; }).forEach(function (t) { ScriptApp.deleteTrigger(t); }); } catch (e) {}
  if (typeof trasladoApagado_ === 'function' && trasladoApagado_()) return;
  envioEsperaProcesar_();
}

/* ── La hoja ── */
function envioEsperaFilas_(sh) {
  sh = sh || hojaCrear_('ALMA_ENVIOS_ESPERA', ENVIO_ESPERA_CAB_);
  var n = sh.getLastRow(); if (n < 2) return { sh: sh, filas: [] };
  var desde = Math.max(2, n - 199), v = sh.getRange(desde, 1, n - desde + 1, ENVIO_ESPERA_CAB_.length).getValues();
  return { sh: sh, filas: v.map(function (r, i) {
    var o = { fila: desde + i }; ENVIO_ESPERA_CAB_.forEach(function (k, j) { o[k] = r[j]; });
    o.sale_ms = new Date(o.sale).getTime() || 0; o.creado_ms = new Date(o.creado).getTime() || 0; o.terminado_ms = new Date(o.terminado).getTime() || 0;
    return o;
  }) };
}
function envioEsperaMarcar_(sh, f, cambios) {
  Object.keys(cambios).forEach(function (k) { var j = ENVIO_ESPERA_CAB_.indexOf(k); if (j >= 0) { sh.getRange(f.fila, j + 1).setValue(celdaSegura_(cambios[k])); f[k] = cambios[k]; } });
}
/* Cuándo vence el próximo (propiedad ENVIO_ESPERA_PROX): sin nada pendiente, procesarCola no lee la hoja. */
function envioEsperaProximo_(sh, filas) {
  filas = filas || envioEsperaFilas_(sh).filas;
  var prox = 0; filas.forEach(function (f) { if (f.estado === 'espera' && f.sale_ms && (!prox || f.sale_ms < prox)) prox = f.sale_ms; });
  var P = PropertiesService.getScriptProperties();
  if (prox) P.setProperty('ENVIO_ESPERA_PROX', String(prox)); else P.deleteProperty('ENVIO_ESPERA_PROX');
  return prox;
}
function envioEsperaHay_() { try { return Number(PropertiesService.getScriptProperties().getProperty('ENVIO_ESPERA_PROX') || 0) > 0; } catch (e) { return false; } }

/* ── La salida (procesarCola y el disparador corto): lo que ya cumplió sus 2 minutos, una sola vez. ── */
function envioEsperaMandar_(fn, args) {
  var f = ENVIO_ESPERA_SALIDA_[fn]; if (!f) return { ok: false, error: 'función desconocida' };
  try { return f(args) || { ok: false, error: 'sin respuesta' }; } catch (e) { return { ok: false, error: String((e && e.message) || e).slice(0, 200) }; }
}
function envioEsperaProcesar_(soloIds) {
  if (!soloIds) { var prox = Number(PropertiesService.getScriptProperties().getProperty('ENVIO_ESPERA_PROX') || 0); if (!prox || prox > Date.now()) return 0; }
  var soltar = candadoTomar_(8000); if (!soltar) return 0;
  var tomadas = [], d;
  try {
    d = envioEsperaFilas_();
    d.filas.forEach(function (f) {
      if (f.estado !== 'espera') return;
      if (soloIds ? soloIds.indexOf(String(f.id)) < 0 : f.sale_ms > Date.now()) return;
      envioEsperaMarcar_(d.sh, f, { estado: 'enviando' });   // con el candado: ninguna otra ejecución la toma
      tomadas.push(f);
    });
    envioEsperaProximo_(d.sh, d.filas);
  } finally { soltar(); }
  var hechas = [];
  tomadas.forEach(function (f) {
    var args = []; try { args = JSON.parse(f.args || '[]'); } catch (e) {}
    var mo = {}; try { mo = JSON.parse(f.meta || '{}') || {}; } catch (e) {}
    var pa = ofertaParada_(mo);   // la Oferta se canceló mientras esperaba: no sale. Decisión 257 (docs/decisiones/257-oferta-con-si-de-juan.md)
    if (pa) { envioEsperaMarcar_(d.sh, f, { estado: pa === 'cancelada' ? 'deshecho' : 'retenido', resultado: 'oferta ' + pa, terminado: new Date().toISOString() }); if (pa !== 'cancelada') envioEsperaFallo_(f, args, pa); return; }
    /* Segunda mirada limpia. Decisión 028 (docs/decisiones/028-segunda-mirada.md). Si frena, no sale; vuelve a borrador con aviso. */
    var sm = { ok: true };
    try {
      if (typeof segundaMirada_ === 'function') {
        var meta = {}; try { meta = JSON.parse(f.meta || '{}') || {}; } catch (e) {}
        sm = segundaMirada_({ pedido: meta.juan || '', para: f.para, texto: envioEsperaTexto_(String(f.fn), args), canal: envioEsperaCanal_(String(f.fn)) }) || { ok: true };
      }
    } catch (e) { console.error('segundaMirada_: ' + e); sm = { ok: true }; }
    if (sm.ok === false) {
      envioEsperaMarcar_(d.sh, f, { estado: 'retenido', resultado: ('segunda mirada · ' + String(sm.problema || '')).slice(0, 300), terminado: new Date().toISOString() });
      hechas.push({ id: f.id, para: f.para, ok: false, error: 'retenido' });
      envioEsperaFallo_(f, args, 'La segunda mirada lo detuvo: ' + String(sm.problema || ''));
      return;
    }
    var r = envioEsperaMandar_(String(f.fn), args), ok = !!(r && (r.ok || r.enviado));
    envioEsperaMarcar_(d.sh, f, { estado: ok ? 'salio' : 'error', resultado: ok ? (r.modo === 'plantilla' ? 'enviado · primer contacto' : 'enviado') : ('error · ' + String((r && r.error) || 'no salió')).slice(0, 300), terminado: new Date().toISOString() });
    hechas.push({ id: f.id, para: f.para, ok: ok, error: ok ? '' : String((r && r.error) || 'no salió') });
    if (!ok) envioEsperaFallo_(f, args, (r && r.error) || 'no salió');
  });
  if (envioEsperaHay_()) envioEsperaAgendar_(Number(PropertiesService.getScriptProperties().getProperty('ENVIO_ESPERA_PROX')) - Date.now() + 2000);
  return hechas.length ? hechas : 0;
}
/* Si falla al salir: el texto vuelve a ser borrador y Juan recibe el aviso (chat y Pendientes). Si sale bien, nada. */
function envioEsperaFallo_(f, args, error) {
  var adm = f.email ? adminPorEmail_(String(f.email)) : null; if (!adm) return;
  try { envioEsperaOlvidar_(f); } catch (e) { console.error('envioEsperaOlvidar_: ' + e); }
  var b = ''; try { b = envioEsperaBorrador_(adm, f, args); } catch (e) { console.error('envioEsperaBorrador_: ' + e); }
  var sm = /^La segunda mirada/.test(String(error));
  var aviso = sm ? 'Detuve el mensaje para ' + (f.para || 'esa persona') + ' antes de salir: ' + String(error).replace(/^La segunda mirada lo detuvo:\s*/, '').slice(0, 200) + '. Quedó como borrador' + (b ? ':\n\n«' + b.slice(0, 900) + '»' : '') + '\n\n¿Lo mando así o lo corrijo?'
    : 'No salió el mensaje para ' + (f.para || 'esa persona') + ': ' + String(error).slice(0, 200) + '. Quedó como borrador' + (b ? ':\n\n«' + b.slice(0, 900) + '»' : '') + '\n\n¿Lo intento otra vez?';
  try { opGuardar_(adm, 'alma', 'hub', aviso, [{ tipo: 'mensaje', resumen: 'No salió · ' + (f.para || ''), error: String(error).slice(0, 200) }]); } catch (e) { console.error('envioEsperaFallo_ chat: ' + e); }
  try { pendAvisar_(adm, aviso, { origen: 'envio_espera', tipo: 'atencion', push: true, fallo: String(error).slice(0, 200) }); } catch (e) { console.error('envioEsperaFallo_ pendientes: ' + e); }
}

/* ── Deshacer y mandar ya ── */
/* Lo pendiente de este administrador, del más viejo al más nuevo: [{ id, para, resumen, texto, sale, min }]. */
function envioEsperaPendientes_(adm, filas) {
  if (!filas && !envioEsperaHay_()) return [];
  var em = String((adm && adm.email) || ''), F = filas || envioEsperaFilas_().filas;
  return F.filter(function (f) { return f.estado === 'espera' && String(f.email) === em; }).map(function (f) {
    var args = []; try { args = JSON.parse(f.args || '[]'); } catch (e) {}
    return { id: String(f.id), para: String(f.para || ''), resumen: String(f.resumen || ''), texto: envioEsperaTexto_(String(f.fn), args), sale: f.sale_ms, min: Math.max(1, Math.ceil((f.sale_ms - Date.now()) / 60000)) };
  });
}
/* Deshace lo que espera (todo, o solo id). → { deshechos: [{ para, texto }], ya_salio: [{ para }] }. */
function envioEsperaDeshacer_(adm, id) {
  var em = String((adm && adm.email) || ''), soltar = candadoTomar_(8000); if (!soltar) return { error: 'ocupado' };
  var out = { deshechos: [], ya_salio: [] }, toc = [], d;
  try {
    d = envioEsperaFilas_();
    d.filas.forEach(function (f) {
      if (String(f.email) !== em || (id && String(f.id) !== String(id))) return;
      if (f.estado === 'espera') { envioEsperaMarcar_(d.sh, f, { estado: 'deshecho', terminado: new Date().toISOString() }); toc.push(f); }
      else if ((f.estado === 'salio' || f.estado === 'enviando') && (id || Date.now() - (f.terminado_ms || f.sale_ms) < 10 * 60000)) out.ya_salio.push({ para: String(f.para || '') });
    });
    envioEsperaProximo_(d.sh, d.filas);
  } finally { soltar(); }
  toc.forEach(function (f) {
    var args = []; try { args = JSON.parse(f.args || '[]'); } catch (e) {}
    try { envioEsperaOlvidar_(f); } catch (e) { console.error('envioEsperaOlvidar_: ' + e); }
    var t = ''; try { t = envioEsperaBorrador_(adm, f, args, toc); } catch (e) { console.error('envioEsperaBorrador_: ' + e); t = envioEsperaTexto_(String(f.fn), args); }
    out.deshechos.push({ para: String(f.para || ''), texto: t });
  });
  return out;
}
/* Sale ya lo que espera (todo, o solo id). → lo de envioEsperaProcesar_. */
function envioEsperaYa_(adm, id) {
  var ids = envioEsperaPendientes_(adm).filter(function (p) { return !id || p.id === String(id); }).map(function (p) { return p.id; });
  return ids.length ? envioEsperaProcesar_(ids) || [] : [];
}
/* Lo que el envío ya había anotado como enviado (freno de duplicado) se olvida: si Juan lo pide otra vez, sale. */
function envioEsperaOlvidar_(f) {
  var m = {}; try { m = JSON.parse(f.meta || '{}') || {}; } catch (e) {}
  var c = CacheService.getScriptCache();
  (m.cache || []).forEach(function (k) { try { c.remove(String(k)); } catch (e) {} });
  if (m.oferta) ofertaAlDeshacer_(String(m.oferta), String(f.estado));   // la Oferta se para con su mensaje (oferta.js). Decisión 257 (docs/decisiones/257-oferta-con-si-de-juan.md)
  if (m.dup_rid && typeof huespedEnviadosLeer_ === 'function') {
    var l = huespedEnviadosLeer_(), k = huespedEnvioClave_(m.dup_rid, m.dup_txt || '');
    if (l[k]) { delete l[k]; PropertiesService.getScriptProperties().setProperty(HUESPED_DUP_PROP_, JSON.stringify(l)); }
  }
}
/* El texto vuelve a ser borrador (el que espera su sí, para editarlo): huésped → borrador de la reserva; equipo → borrador
   del equipo (todos los destinos del mismo texto); respuesta de correo → la respuesta pendiente. Devuelve el texto. */
function envioEsperaBorrador_(adm, f, args, todos) {
  var fn = String(f.fn), texto = envioEsperaTexto_(fn, args);
  if (fn === 'hubResponder_' || fn === 'hubResponderWa_') {
    var rid = String(args[0] || '');
    reservaBorradorGuardar_(adm, reservaFichaDeConv_(rid, ''), texto, fn === 'hubResponderWa_' ? 'whatsapp' : 'plataforma');
  } else if (fn === 'waEnviarAlguien_' || fn === 'adjEnviarWa_') {
    var mismos = (todos || [f]).filter(function (g) { return (g.fn === 'waEnviarAlguien_' || g.fn === 'adjEnviarWa_'); }).map(function (g) { var a = []; try { a = JSON.parse(g.args || '[]'); } catch (e) {} return { g: g, a: a }; })
      .filter(function (x) { return envioEsperaTexto_(String(x.g.fn), x.a) === texto; });
    if (!mismos.length) mismos = [{ g: f, a: args }];
    var dest = mismos.map(function (x) { var o = x.g.fn === 'waEnviarAlguien_' ? (x.a[2] || {}) : {}; return { tel: String(x.a[0] || ''), nombre: o.nombre || String(x.g.para || ''), propiedad: o.propiedad || '' }; });
    equipoBorradorGuardar_(adm, dest, texto, { propiedad: dest[0].propiedad || '' });
  } else if (fn === 'correoResponderEnviar_') {
    var b = Object.assign({}, args[0] || {}, { turno: '' });
    CacheService.getScriptCache().put('CORREO_RESP_' + String((adm && adm.email) || '').toLowerCase(), JSON.stringify(b), 3600);
  }
  return texto;
}

/* ── En el turno ── */
/* La nota del turno para Alma: lo que todavía puede deshacerse. '' si no hay nada. */
function envioEsperaBloque_(adm) {
  var P = envioEsperaPendientes_(adm); if (!P.length) return '';
  return '\nVENTANA PARA DESHACER (todavía NO salió): ' + P.map(function (p) { return (P.length > 1 ? '[id ' + p.id + '] ' : '') + (p.resumen || ('para ' + p.para)).replace(/^⏳[^·]*·\s*/, '') + ' · sale en ' + p.min + ' min'; }).join(' | ') +
    '. Si Juan dice que no lo mandes, que espere, que lo cancela o que cambia algo de ese mensaje, llama envio_en_espera con accion = deshacer (con el id si hay varios) antes de cualquier otra cosa; si pide que salga ya, accion = ya. Nunca digas que salió.';
}
/* Atajo sin modelo: si el mensaje de Juan es solo «no lo mandes», «espera», «cancela» (o un botón) y algo espera. */
var ENVIO_ESPERA_NO_RE_ = /^(no (lo|la|los|las|le|les) (mandes|envies)( todavia| aun)?|no (lo|la) mandes|espera|esperate|cancela|cancelalo|cancelala|cancelar|deshacer|deshazlo|deshaz|mejor no)$/;
var ENVIO_ESPERA_YA_RE_ = /^(mandalo ya|envialo ya|mandalo ya mismo|envialo ya mismo|mandalo ahora|envialo ahora)$/;
function envioEsperaNorm_(t) { var s = String(t || '').toLowerCase(); try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) {} return s.replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
function envioEsperaAtajo_(adm, texto, canal) {
  var t = envioEsperaNorm_(texto), no = ENVIO_ESPERA_NO_RE_.test(t), ya = !no && ENVIO_ESPERA_YA_RE_.test(t);
  if (!no && !ya) return null;
  if (!envioEsperaPendientes_(adm).length) return null;   // nada en la ventana: sigue el camino de siempre
  var r = envioEsperaHerramienta_(adm, { accion: no ? 'deshacer' : 'ya' }, canal);
  return { respuesta: r.decir, hechas: r.hechas, esfera: '', subcategoria: '', micro: '', nivel: '', noPudo: [], destinos: [] };
}
/* La herramienta envio_en_espera (y el atajo). → { ...resultado, decir, hechas }. */
function envioEsperaHerramienta_(adm, inp, canal) {
  var acc = String((inp && inp.accion) || 'ver'), id = inp && inp.id ? String(inp.id) : '', voz = canal === 'llamada' || canal === 'calle';
  if (acc === 'deshacer') {
    var d = envioEsperaDeshacer_(adm, id); if (d.error) return { error: 'No pude deshacerlo ahora (' + d.error + '). Inténtalo otra vez en unos segundos.', hechas: [] };
    if (!d.deshechos.length) {
      var s = d.ya_salio.length ? 'Ya había salido' + (d.ya_salio[0].para ? ' para ' + d.ya_salio[0].para : '') + ': no alcancé a detenerlo.' : 'No hay ningún envío esperando.';
      return { ok: false, deshechos: 0, decir: s, hechas: [] };
    }
    var u = d.deshechos[d.deshechos.length - 1], nombres = d.deshechos.map(function (x) { return x.para; }).filter(Boolean).join(' y ');
    var decir = voz ? 'Listo, no lo mandé; quedó como borrador.' : 'Listo, no lo mandé. Quedó como borrador' + (nombres ? ' para ' + nombres : '') + ':\n\n«' + String(u.texto).slice(0, 900) + '»\n\nSi quieres cambiar algo, dime qué.';
    return { ok: true, deshechos: d.deshechos.length, borrador: u.texto, decir: decir, nota: 'NO salió y quedó como borrador. Dile a Juan solo: «' + decir.split('\n')[0] + '». Si lo quiere cambiar, usa el borrador.',
      hechas: d.deshechos.map(function (x) { return { tipo: 'deshecho', resumen: 'No salió (lo deshiciste) · ' + x.para }; }) };
  }
  if (acc === 'ya') {
    var R = envioEsperaYa_(adm, id); if (!R.length) return { ok: false, decir: 'No hay ningún envío esperando.', hechas: [] };
    var mal = R.filter(function (x) { return !x.ok; });
    return { ok: !mal.length, enviados: R.length - mal.length, decir: mal.length ? 'No salió para ' + mal.map(function (x) { return x.para; }).join(' y ') + ': ' + mal[0].error + '. Quedó como borrador.' : 'Listo, ya salió.',
      hechas: R.map(function (x) { return { tipo: 'mensaje', resumen: (x.ok ? 'Salió ya · ' : 'No salió · ') + x.para, error: x.ok ? '' : x.error }; }) };
  }
  var P = envioEsperaPendientes_(adm);
  return { ok: true, pendientes: P.map(function (p) { return { id: p.id, para: p.para, sale_en_min: p.min, texto: p.texto.slice(0, 300) }; }), decir: P.length ? 'Todavía no salió: sale en ' + P[0].min + ' min.' : 'No hay ningún envío esperando.', hechas: [] };
}
/* El cierre del turno (agCerrarTurno_): con algo en la ventana, nunca «enviado»; siempre la frase y, en el chat, los botones. */
var ENVIO_ESPERA_DICHO_RE_ = /\b(ya )?(le |se )?(lleg[óo]|sali[óo])\b(?! en)|\b(enviad[oa]|mandad[oa])\b|\bya (se )?(lo |la |le |les )?(envi[ée]|mand[ée])\b/i;
function envioEsperaCierre_(texto, ctx, canal) {
  if (!ctx || !ctx.enEspera || !ctx.enEspera.length) return texto;
  var t = String(texto || '');
  var frases = t.match(/[^.!?…]+[.!?…]*\s*/g) || [], quedan = frases.filter(function (f) { return !ENVIO_ESPERA_DICHO_RE_.test(f) || /no sali|todav[ií]a no|sale en/i.test(f); });
  t = quedan.join('').replace(/^\W*(listo|hecho|perfecto)\b[,.:!]?\s*/i, '').trim();
  if (!/sale en \d+ min/i.test(t)) t = (ENVIO_ESPERA_FRASE_ + (t ? ' ' + t : '')).trim();
  if ((canal === 'app' || canal === 'hub') && !(typeof chatOpciones_ === 'function' && chatOpciones_(t))) t += '\n[[opciones]]' + ENVIO_ESPERA_NO_ + '|' + ENVIO_ESPERA_YA_ + '[[/opciones]]';
  return t;
}

/* ── La verdad de envíos (envioverdad.js): lo que espera es «en camino»; lo que ya salió de la ventana cuenta como salió. ── */
function envioEsperaVerdad_(adm, desde) {
  var out = { pendientes: [], salidos: [] };
  try {
    var ult = Number(PropertiesService.getScriptProperties().getProperty('ENVIO_ESPERA_ULT') || 0);
    if (!ult || ult < desde) return out;
    var em = String((adm && adm.email) || '');
    envioEsperaFilas_().filas.forEach(function (f) {
      if (String(f.email) !== em || f.creado_ms < desde) return;
      if (f.estado === 'espera' || (f.estado === 'enviando' && Date.now() - f.sale_ms < 5 * 60000)) out.pendientes.push({ para: String(f.para || ''), resumen: String(f.resumen || '').replace(/^⏳[^·]*·\s*/, ''), ts: f.creado_ms, sale: f.sale_ms, fuente: 'ventana' });
      else if (f.estado === 'salio') out.salidos.push({ para: String(f.para || ''), resumen: String(f.resumen || '').replace(/^⏳[^·]*·\s*/, ''), ts: f.terminado_ms || f.sale_ms, fuente: 'registro' });
    });
  } catch (e) { console.error('envioEsperaVerdad_: ' + e); }
  return out;
}
