/* ═══ CIERRE DE LA SECRETARIA, SIN PASARSE DEL PLAZO (guardia 22-nov-2026, pc1795362462984, microproyecto parte 3) ═══
   22-nov 15:24 UTC: la secretaria contestó en 19,3 s por el camino rápido (rapido 5950 ms con tope 5000, agente 12356 ms,
   despues 5471 ms, plazo_fin 11500) y Juan colgó antes de oírla. El #973 y el #981 cortan el camino completo a los 15 s,
   pero cuando el rápido SÍ contesta, lo de después (esfera y tema del turno, tarjeta de la llamada, guardar en el chat)
   corría entero aunque el plazo ya hubiera pasado.
   Ahora vozSecretariaCerrar_ (lo llama vozSecretaria_, voz.js) mira el reloj al volver del agente:
   · Si lo de después ya no cabe en los 15 s desde que llegó el pedido (VOZ_PLAZO_DURO_; cuánto suele tardar se aprende de
     las llamadas, vozDespuesEstima_), contesta ya: guarda la respuesta en el chat (para que el siguiente turno la vea) y
     deja para después la esfera, el tema y el «no pude → Claudio» del turno (chatTurnoCerrar_), en una propiedad
     VOZCIERRE_<t> que corre un disparador de un segundo (vozCierrePronto; respaldo: procesarCola cada minuto). La tarjeta
     de la llamada no se arma: llegaría tarde (queda la que ya estaba en pantalla).
   · Un pedido para Claudio (esfera Propósito · Desarrollo o borrador_claude) nunca se difiere: lo que Alma dice
     («quedó pedido») sale de ese cierre.
   · Si no se pudo guardar para después, se cierra aquí como antes (nada se pierde).
   · voz_traza: d.desp con lo que tardó cada parte (turno, tv, variar, guardar, cola, amano) y d.diferido = 1 cuando
     contestó sin esperar; en agente.js, d.prep (lo de antes del modelo), d.cierre (agCerrarTurno_) y d.receta.
   No toca el modelo, la voz, los turnos ni end_call. */
var VOZ_CIERRE_PREF_ = 'VOZCIERRE_', VOZ_CIERRE_CORRE_ = 'vozcierre_corre';
var VOZ_DESPUES_MIN_ = 3000, VOZ_DESPUES_MAX_ = 10000, VOZ_CIERRE_RESERVA_ = 1000;

/* Cuánto suele tardar lo de después en una llamada (lo medido la última vez, entre 3 y 10 s). */
function vozDespuesEstima_() {
  var n = 0; try { n = Number(CacheService.getScriptCache().get('voz_despues_ms') || 0); } catch (e) {}
  return Math.min(VOZ_DESPUES_MAX_, Math.max(VOZ_DESPUES_MIN_, n || 0));
}
function vozDespuesAprende_(ms) { try { CacheService.getScriptCache().put('voz_despues_ms', String(Math.round(ms)), 21600); } catch (e) {} }
/* ¿Lo de después ya no cabe en los 15 s desde que llegó el pedido (llego)? */
function vozCierreTarde_(llego) { return Date.now() + vozDespuesEstima_() > llego + VOZ_PLAZO_DURO_ - VOZ_CIERRE_RESERVA_; }

/* s: { adm, b, tel, pedido, r (lo que devolvió opAgente_), yoF (la fila del pedido), previos, esApp, conf, t0, llego }.
   Devuelve lo que contesta la secretaria. */
function vozSecretariaCerrar_(s) {
  var adm = s.adm, r = s.r, b = s.b, esApp = s.esApp, conf = s.conf, tD = Date.now(), ms = VOZ_MS_ || {}, dp = ms.desp = {}, t;
  var paso = function (k, t1) { dp[k] = Date.now() - t1; };
  var hechas = r.hechas || [];
  var paraClaudio = chatEsDesarrollo_({ esfera: r.esfera || '', subcategoria: r.subcategoria || '' }) || hechas.some(function (h) { return h && h.tipo === 'borrador_claude'; });
  var tarde = !paraClaudio && vozCierreTarde_(s.llego), tv = null;
  if (tarde) {
    ms.diferido = 1;
    TV_CANDIDATA_ = null; TV_TOCADA_ = false;   // la tarjeta llegaría tarde: queda la que ya estaba
    t = Date.now(); try { r.respuesta = variarVoz_(r.respuesta, variarRecientes_(s.previos)); } catch (e) { console.error('variarVoz_: ' + e); } paso('variar', t);
    t = Date.now(); var almaF = null; try { almaF = opGuardar_(adm, 'alma', 'llamada', r.respuesta, r.hechas, null, '', r.ui || null); } catch (e) { console.error('vozSecretariaCerrar_ guardar: ' + e); } paso('guardar', t);
    t = Date.now(); var guardado = vozCierreEncolar_(adm, s, r, almaF); paso('cola', t);
    if (guardado) TEMA_ACT_ = null;
    else {   // no se pudo dejar para después: se cierra aquí, como antes
      t = Date.now();
      try { var tn = chatTurnoCerrar_(adm, [s.yoF.id], s.pedido, r, { canal: 'llamada', diferir: true }); if (almaF) chatMarcarLuego_([almaF.id], tn.clas); } catch (e) { console.error('chatTurnoCerrar_: ' + (e.stack || e)); }
      paso('turno', t);
    }
  } else {
    /* Chat único (chat.js): la esfera del turno y, si es Propósito · Desarrollo, el borrador para Claude con su pregunta (o a Juan).
       diferir siempre (#498 T1): la esfera de la fila de su pedido se marca en la próxima pasada de procesarCola (un minuto) y la
       llamada no espera a leer y escribir la hoja; la respuesta de Alma ya se guarda con su esfera (opGuardar_ de abajo). */
    t = Date.now(); var turno = chatTurnoCerrar_(adm, [s.yoF.id], s.pedido, r, { canal: 'llamada', diferir: true }); r.respuesta = turno.texto || r.respuesta; paso('turno', t);
    /* Tarjeta de la llamada (tarjeta.js): solo en la app; con la pantalla a la vista, «EN PANTALLA» y la voz no lee los datos. */
    t = Date.now(); try { tv = tvCerrar_(b.conv_id, esApp, conf); } catch (e) { console.error('tvCerrar_: ' + (e.stack || e)); } paso('tv', t);
    /* Sin frases repetidas en lo que dirá la voz (Juan, 19-nov-2026, pc1795089818616; variar.js, variarVoz_): ni dentro de la
       respuesta, ni lo ya dicho en las dos anteriores, ni la misma muletilla seguida. */
    t = Date.now(); try { r.respuesta = variarVoz_(r.respuesta, variarRecientes_(s.previos)); } catch (e) { console.error('variarVoz_: ' + e); } paso('variar', t);
    t = Date.now(); opGuardar_(adm, 'alma', 'llamada', r.respuesta, r.hechas, turno.clas, tv ? tv.celda : '', r.ui || null); paso('guardar', t);
  }
  /* Si tardó tanto que la llamada ya dejó de esperar (ElevenLabs corta a los VOZ_SECRETARIA_TIMEOUT_S_), el resultado también va por WhatsApp. */
  if (Date.now() - s.t0 > (VOZ_SECRETARIA_TIMEOUT_S_ - 5) * 1000) { try { vozSecAvisar_(s.tel, adm, r, s.pedido); } catch (e) { console.error('vozSecAvisar_: ' + e); } }
  var out = { ok: true, resultado: variarSinRepetidas_((tv && tv.voz ? tv.voz + '\n\n' : '') + r.respuesta), acciones: hechas.map(function (h) { return (h.resumen || h.tipo) + (h.error ? ' (falló: ' + h.error + ')' : ' (hecho)'); }) };
  /* #583: el nombre y el apartamento tal como los dio el resolvedor (destino.js), para que la voz no diga los suyos («Narama
     seis veintitrés» por 633), y si de verdad salió algo (la auditoría al colgar lo compara: prometer.js). */
  if (r.destinos && r.destinos.length) out.decir = 'Nombre y apartamento tal cual, sin cambiarlos: ' + r.destinos.join(' · ');
  try { out.envio_hecho = prometerEnvioHecho_(r.hechas); } catch (e) {}
  t = Date.now();
  try { var am = typeof amanoParaSecretaria_ === 'function' ? amanoParaSecretaria_(adm, s.pedido) : ''; if (am) out.a_mano = am; } catch (e) {}   // lo del mismo tema, para lo que siga (amano.js)
  paso('amano', t);
  ms.despues = Date.now() - tD;
  if (!tarde) vozDespuesAprende_(ms.despues);
  return out;
}

/* Deja el cierre del turno para después. true si quedó guardado. */
function vozCierreEncolar_(adm, s, r, almaF) {
  try {
    var corta = function (v, n) { return v == null ? '' : String(v).slice(0, n); };
    var x = { email: adm.email, yo: s.yoF && s.yoF.id || '', alma: almaF && almaF.id || '', pedido: corta(s.pedido, 2500), t: Date.now(),
      r: { respuesta: corta(r.respuesta, 2500), esfera: r.esfera || '', subcategoria: r.subcategoria || '', micro: r.micro || '', nivel: r.nivel || '',
        noPudo: r.noPudo || [], tema: r.tema || null,
        hechas: (r.hechas || []).slice(0, 12).map(function (h) { return { tipo: h && h.tipo || '', resumen: corta(h && h.resumen, 200), error: h && h.error ? corta(h.error, 200) : '', tel: h && h.tel || '', nombre: corta(h && h.nombre, 80), propiedad: corta(h && h.propiedad, 80) }; }) },
      tema: typeof TEMA_ACT_ !== 'undefined' ? TEMA_ACT_ : null };
    PropertiesService.getScriptProperties().setProperty(VOZ_CIERRE_PREF_ + x.t + '_' + Math.floor(Math.random() * 1e6), JSON.stringify(x));
    vozCierreDisparador_(1000);
    return true;
  } catch (e) { console.error('vozCierreEncolar_: ' + e); return false; }
}
function vozCierreDisparador_(ms) {
  try {
    if (ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'vozCierrePronto'; })) return;
    ScriptApp.newTrigger('vozCierrePronto').timeBased().after(ms).create();
  } catch (e) { console.error('vozCierreDisparador_: ' + e); }   // el respaldo es procesarCola (cada minuto)
}
function vozCierrePronto() {
  cupoCanal_('Voz');
  try { ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'vozCierrePronto'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); }); } catch (e) {}
  vozCierreProcesar_();
}
/* Cierra los turnos guardados, del más viejo al más nuevo. Cada uno se saca antes de cerrarlo (nunca se repite). */
function vozCierreProcesar_() {
  var p = PropertiesService.getScriptProperties(), claves = function () { return p.getKeys().filter(function (k) { return k.indexOf(VOZ_CIERRE_PREF_) === 0; }).sort(); };
  if (!claves().length) return 0;
  var c = CacheService.getScriptCache(); if (c.get(VOZ_CIERRE_CORRE_)) return 0;
  c.put(VOZ_CIERRE_CORRE_, '1', 300);
  var ini = Date.now(), n = 0;
  try {
    while (Date.now() - ini < 240000) {
      var ks = claves(); if (!ks.length) break;
      var raw = p.getProperty(ks[0]); p.deleteProperty(ks[0]);
      var x = null; try { x = JSON.parse(raw || 'null'); } catch (e) {}
      if (!x || !x.email) continue;
      try { vozCierreHacer_(x); n++; } catch (e) { console.error('vozCierreHacer_: ' + (e.stack || e)); }
    }
  } finally { c.remove(VOZ_CIERRE_CORRE_); }
  return n;
}
/* El cierre de siempre (chatTurnoCerrar_), con el tema que tenía el turno. Si el cierre cambia lo que Alma dijo (escaló a
   Claudio lo que no pudo), eso queda en el chat como otro mensaje. */
function vozCierreHacer_(x) {
  var adm = adminPorEmail_(x.email); if (!adm) return;
  TEMA_ACT_ = x.tema || null;
  try {
    var turno = chatTurnoCerrar_(adm, [x.yo].filter(Boolean), x.pedido, x.r, { canal: 'llamada' });
    if (x.alma) { try { opMarcar_([x.alma], turno.clas); } catch (e) { console.error('vozCierreHacer_ marcar: ' + e); } }
    if (turno.texto && turno.texto !== x.r.respuesta) opGuardar_(adm, 'alma', 'llamada', turno.texto, [], turno.clas);
  } finally { TEMA_ACT_ = null; }
}
