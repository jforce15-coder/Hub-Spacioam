/* ═══ VOZ LOCAL FLUIDA (Juan, 24-nov-2026) ═══════════════════════════════════════════════════════════════════════════
   «La voz local de Alma funciona bien, pero con todas las voces locales hay un problema: después de que hablo se escucha
   el typing y tardan muchísimo en responder. No funciona como una conversación fluida y es molesto.»
   Medido en llamadas reales (22 al 24-nov, canal calle, el que usa la voz local): cada turno pasaba por la secretaria
   completa y tardaba de 10 a 22 s; las 7 terminaron en «Esto toma un rato…» (el plazo de 15 s), hasta un «Perdón, me
   repites». Con el agente de prueba, una charla simple tarda 19-20 s. Apps Script no puede mandar la respuesta en partes
   (streaming), así que la app hace dos pasos y Alma habla en cuanto tiene la primera frase:
     1. calleRapida (esta acción, ~1-3 s): la charla de prueba sin IA (calleCharla_), las 5 preguntas instantáneas sin IA
        (instantaneas.js), y lo demás con el modelo rápido (VOZ_RAPIDO_MODELO_), un prompt corto, A la mano, la conversación
        reciente y SOLO herramientas de leer (las del camino rápido: rapidoSoloLeer_) más pasar_al_completo.
        Si contesta: { hablar } y la app lo dice (queda en el Chat con Alma como todo lo de la calle).
        Si pide hacer algo (enviar, programar, cambiar…: rapidoPideHacer_), fotos, a Claudio o la Guía de camino, o si el
        modelo rápido no puede: { pasar: true, puente } sin guardar nada. La app dice el puente («Claro, ya lo hago.»)
        con su voz local mientras pide la acción calle de siempre (la secretaria completa, con su plazo de 15 s).
     2. La app de Alma (alma-app VozFluidaReglas.swift): sin tecleo; si la respuesta tarda más de 1,5 s, una frase de espera
        corta con la misma voz local (variada, nunca la misma seguida); el fin del turno de Juan más rápido.
   El tiempo de cada tramo de cada turno queda en VOZ_LOCAL_TIEMPOS (vozlocal.js, evento «turno»; robot voz_local).
   Check con dobles: .github/voz-fluida.js. FLUIDA_ON = 0 en las Propiedades lo apaga (todo va a la acción calle).
   SIN ESPERAS (Juan, 24-nov-2026, build 443: «Alma saluda y luego nunca responde»; la respuesta rápida tardaba 9-10 s y la
   app lo tomaba como «sin internet»): calleRapida no espera ningún candado (la sesión se comprueba aquí sin el candado del
   usuario: sesionRapida_; la cuenta de la voz híbrida no espera), lee la conversación reciente de la caché (fluidaHistoria_,
   al día con cada opGuardar_) y, si la app lo pide (guardar_aparte), no escribe en la hoja: la app manda { guardar } después.
   ms.p trae el tiempo de cada paso (robot voz_rapida_medir). Check: .github/voz-rapida-sin-candado.js. */
var FLUIDA_MS_ = 6000;          // tope del modelo rápido aquí: pasado esto, pasa a la secretaria completa (la app ya dijo su puente)
var FLUIDA_VUELTAS_ = 2;        // vueltas del modelo rápido (leer y contestar)
var FLUIDA_PALABRAS_ = 40;      // lo más largo que se dice (dos frases cortas)
var FLUIDA_HISTORIA_ = 8;       // mensajes recientes del Chat con Alma que ve el modelo rápido (de las últimas 6 h)
var FLUIDA_VUELTA2_MS_ = 4000;  // la segunda vuelta (leer y contestar) solo si desde que llegó van menos de esto
var FLUIDA_HIST_TTL_ = 600;     // la conversación reciente en la caché (s); cada opGuardar_ la deja al día
var FLUIDA_SIN_CANDADO_ = false; // true mientras corre calleRapida: lo que cuenta algo de paso no espera el candado (vhContar_)
var FLUIDA_SES_MS_ = null;      // lo que tardó la sesión de esta petición (sesionRapida_), para ms.p
/* El prompt corto (el de siempre tiene ~40 000 caracteres y con él una charla tarda lo de una vuelta completa). */
var FLUIDA_SISTEMA_ = 'Ahora hablas por voz con un administrador. ' +
  'Habla en español simple, cálida y directa, como en una plática: 1 o 2 frases cortas (25 palabras como mucho), sin listas, sin markdown, sin enlaces ni emojis. ' +
  'Para datos del negocio usa tus herramientas de leer y di solo lo que leíste; si el dato tiene hora, di de cuándo es. ' +
  'Si te pide HACER algo (enviar, escribir, programar, crear, cambiar, cancelar, guardar, avisar, llamar), si necesitas otra herramienta o si no estás segura, llama pasar_al_completo y no respondas. ' +
  'Nunca digas que hiciste algo. No te presentes ni saludes en cada turno.';
/* Lo que la app dice mientras la secretaria trabaja (el puente): corto, natural, distinto cada vez. */
var FLUIDA_PUENTES_ = {
  hacer: ['Claro, ya lo hago.', 'Perfecto, déjame hacerlo.', 'Claro, en eso estoy.', 'Dame un momento y lo hago.'],
  leer: ['Déjame revisar.', 'A ver, déjame ver.', 'Dame un segundo, lo busco.', 'Ya lo reviso.']
};

function fluidaOn_() { try { return String(PropertiesService.getScriptProperties().getProperty('FLUIDA_ON') || '1') !== '0'; } catch (e) { return true; } }
/* Sin la nota que agrega la app («(Nota de la app: …)», p. ej. en conferencia): decide solo lo que dijo Juan. */
function fluidaPedido_(texto) { return String(texto || '').replace(/\n?\(Nota de la app:[\s\S]*$/, '').trim(); }

/* ¿Por dónde va? → 'rapida' (el modelo rápido) · 'hacer' (la secretaria completa) · 'completo' (fotos, Claudio, la Guía).
   Pura: la prueba el check. */
function fluidaDecide_(texto) {
  var p = fluidaPedido_(texto); if (!p) return 'completo';
  if (typeof calleClaudio_ === 'function' && calleClaudio_(p)) return 'completo';
  if (typeof guiaPideCamino_ === 'function' && guiaPideCamino_(p)) return 'completo';
  if (rapidoPideHacer_(p)) return 'hacer';
  if (VOZ_RAPIDO_COMPLETO_RE_.test(rapidoNorm_(p))) return 'completo';
  return 'rapida';
}
/* El puente para lo que va a la secretaria: el de su tipo, distinto del anterior (semilla = la hora o la prueba). */
function fluidaPuente_(tipo, semilla, anterior) {
  var l = FLUIDA_PUENTES_[tipo === 'hacer' ? 'hacer' : 'leer'], i = Math.abs(Number(semilla) || 0) % l.length;
  if (l[i] === anterior) i = (i + 1) % l.length;
  return l[i];
}
/* Lo que dijo el modelo rápido → la frase para decir, o '' si no sirve (pasa a la secretaria). */
function fluidaRespuesta_(txt) {
  var t = String(txt || '').trim(); if (!t) return '';
  var n = rapidoNorm_(t);
  if (VOZ_RAPIDO_HECHO_RE_.test(n) || VOZ_RAPIDO_NO_SABE_RE_.test(n)) return '';
  if (typeof escalarNoPudo_ === 'function') { try { if (escalarNoPudo_(t, null)) return ''; } catch (e) {} }
  return calleCorto_(calleUnaVez_(calleLimpiar_(t)), FLUIDA_PALABRAS_);
}

/* calleRapida { texto, alter?, especulativo?, puente_anterior? } → { ok, hablar } o { ok, pasar: true, puente, por } · siempre
   ms { total, ia, via }. PENSAR ANTES (Duplex A, Juan 24-nov-2026): con especulativo la app la pide con el texto parcial del
   dictado, antes de que Juan termine; aquí nada se guarda (solo lee: el modelo rápido no tiene herramientas que escriban).
   Si el texto final coincide, la app usa esa respuesta y manda { guardar: { texto, hablar } } para dejarla en el chat. */
function calleRapida_(ses, b) {
  var antes = FLUIDA_SIN_CANDADO_, antesUso = USO_LUEGO_;
  FLUIDA_SIN_CANDADO_ = true;   // nada de aquí espera un candado (Juan, 24-nov-2026)
  USO_LUEGO_ = true;            // el uso de la IA se anota después (usoLuegoVolcar_), no abre la hoja en el turno
  try {
    var o = calleRapidaNucleo_(ses, b);
    if (b && b.turno) { try { calleParMarcarDe_(ses, b, o); } catch (e) { console.error('calleParMarcarDe_: ' + e); } }   // la secretaria en paralelo espera esto (vozparalelo.js)
    if (o && typeof calleParOn_ === 'function') o.paralelo = calleParOn_() ? 1 : 0;   // la app pide la secretaria a la vez solo si el Hub lo dice (vozparalelo.js)
    if (o && typeof vozChicoUrlApp_ === 'function') o.chico = vozChicoUrlApp_();   // la app pide primero al Hub chico de la voz ('' = aquí) (vozchico.js)
    return o;
  } finally { FLUIDA_SIN_CANDADO_ = antes; USO_LUEGO_ = antesUso; }
}
function calleRapidaNucleo_(ses, b) {
  b = b || {};
  var t0 = PETICION_T0_ && Date.now() - PETICION_T0_ < 60000 ? PETICION_T0_ : Date.now();
  var ms = { ia: 0, n: 0, p: {} }, tP = Date.now(), paso = function (k) { var n = Date.now(); ms.p[k] = (ms.p[k] || 0) + n - tP; tP = n; };
  if (FLUIDA_SES_MS_ != null) ms.p.ses = FLUIDA_SES_MS_;
  var llega = b.especulativo ? null : calleLlegadaMedir_(b.t_envio); if (llega != null) ms.llega = llega;   // red + arranque del Hub (y se aprende para el plazo de la secretaria, vozsecretaria.js)
  var adm = chatSesAdm_(ses); paso('adm'); if (!adm) return { ok: false, error: 'session' };
  if (b.guardar && typeof b.guardar === 'object') {
    var gt = String(b.guardar.texto || '').trim().slice(0, 2000), gh = String(b.guardar.hablar || '').trim().slice(0, 600);
    if (b.turno) calleParMarcar_(adm, b.turno, 'contesto', '');   // la rápida (Hub chico o pensada antes) ya contestó: la secretaria en paralelo se va (vozparalelo.js)
    if (gt && gh) calleGuardarCharla_(adm, gt, gh);
    return { ok: true, guardado: !!(gt && gh) };
  }
  if (b.senal && typeof b.senal === 'object') return calleParSenal_(adm, b.senal);   // la app avisa el veredicto de una rápida que no fue de este Hub (vozparalelo.js)
  /* En especulativo no se guarda nada; con guardar_aparte (la app nueva) tampoco aquí: la app manda { guardar } en cuanto
     tiene la respuesta, en otra petición, y así esta no espera a la hoja. */
  var porGuardar = false;
  var guardar = b.especulativo ? function () {} : b.guardar_aparte ? function () { porGuardar = true; } : function (a, t, h) { var tG = Date.now(); calleGuardarCharla_(a, t, h); ms.p.guardar = Date.now() - tG; tP = Date.now(); };
  var texto = String(b.texto || '').trim().slice(0, 2000), pedido = fluidaPedido_(texto);
  var fin = function (o, via) {
    if (o.hablar && b.voz_hibrida && !b.especulativo && typeof vozHibridaPoner_ === 'function') { var tH = Date.now(); vozHibridaPoner_(adm, o, t0); ms.voz = Date.now() - tH; }   // voz híbrida (#1012)
    if (porGuardar && o.hablar) o.por_guardar = true;
    ms.via = via; ms.total = Date.now() - t0; o.ms = ms; try { console.log('calleRapida ms ' + JSON.stringify(ms)); } catch (e) {}
    if (!b.especulativo) calleTraza_('calle_rapida', ms, o.ok !== false);   // en voz_traza (vozsecretaria.js); lo especulativo no
    return o; };
  var pasar = function (tipo, por, marcar) { if (marcar) calleYaRapidaMarcar_(adm, texto, por); return fin({ ok: true, pasar: true, puente: fluidaPuente_(tipo, Date.now() / 1000 | 0, b.puente_anterior), por: por }, 'pasa: ' + por); };
  if (!pedido) return { ok: false, error: 'falta el texto', hablar: 'No te escuché bien. ¿Me lo repites?' };
  if (!fluidaOn_()) return pasar('leer', 'apagado (FLUIDA_ON = 0)');
  if (b.alter && maricarmenAlter_({ alter: b.alter }, esAdminPrincipal_(adm))) return pasar('leer', 'Maricarmen');   // su Weebo 3 y su nombre: la secretaria
  /* La charla de prueba, sin IA (como la acción calle). */
  var ch = calleCharla_(pedido); paso('charla');
  if (ch) { guardar(adm, texto, ch); return fin({ ok: true, hablar: ch }, 'sin IA'); }
  /* «¿Alguna noticia?» con algo por detrás (o el mismo pedido otra vez): su estado, sin IA y sin otro trabajo (segundoplano.js). */
  var spE = null; if (!b.especulativo) { try { spE = spEstado_(adm, texto); } catch (e) { console.error('spEstado_: ' + e); } } paso('estado');
  if (spE) { guardar(adm, texto, spE.hablar); return fin({ ok: true, hablar: spE.hablar }, 'estado de segundo plano'); }
  /* En vivo (turnovivo.js): el estado de un envío o un tema con hechos, ya; el «sí» a un borrador y la respuesta a lo que Alma
     acaba de preguntar pasan directo a la secretaria (el modelo rápido no tiene con qué y se comía hasta 16 s). */
  var vq = null; if (!b.especulativo) { try { vq = vivoRapida_(adm, texto); } catch (e) { console.error('vivoRapida_: ' + e); } } paso('vivo');
  if (vq && vq.pasar) return pasar('hacer', vq.por, true);
  if (vq && vq.hablar) { guardar(adm, texto, vq.hablar); return fin({ ok: true, hablar: vq.hablar }, 'en vivo: ' + vq.por); }
  var camino = fluidaDecide_(texto); paso('decide');
  if (camino !== 'rapida') return pasar(camino === 'hacer' ? 'hacer' : 'leer', camino);
  /* Las preguntas instantáneas (ruta, operación, una reserva, un código, tareas), sin IA. */
  try {
    var inst = instResponder_(adm, pedido, 'calle'); paso('inst');
    if (inst && inst.texto) { var hi = calleCorto_(calleLimpiar_(inst.texto), FLUIDA_PALABRAS_); if (hi) { guardar(adm, texto, hi); instUsada_(inst.tipo); return fin({ ok: true, hablar: hi }, 'instantánea'); } }
  } catch (e) { console.error('calleRapida inst: ' + (e.stack || e)); }
  paso('inst');
  /* El modelo rápido, con lo reciente del chat y A la mano. */
  var res = '', por = '';
  try {
    AG_MS_ = ms;
    var r = fluidaModelo_(adm, texto, pedido, t0, !!(b.especulativo && b.sin_historia), ms.p);   // sin_historia: la compuerta de la voz híbrida (vozhibrida.js)
    res = r.hablar; por = r.por;
  } catch (e) { console.error('calleRapida_: ' + (e.stack || e)); por = 'error'; }
  finally { AG_MS_ = null; tP = Date.now(); }
  if (!res) return pasar('leer', por || 'no pudo', true);   // ya probó instantáneas y el modelo rápido: la secretaria no lo repite (vozsecretaria.js)
  guardar(adm, texto, res);
  return fin({ ok: true, hablar: res }, 'rapida');
}

/* Una o dos vueltas del modelo rápido → { hablar } o { hablar: '', por }. p: el tiempo de cada paso (ms.p). */
function fluidaModelo_(adm, texto, pedido, t0, sinHistoria, p) {
  p = p || {}; var tP = Date.now(), paso = function (k) { var n = Date.now(); p[k] = (p[k] || 0) + n - tP; tP = n; };
  var hoy = Utilities.formatDate(ahora_(), CFG.TZ, 'EEEE d MMM yyyy, HH:mm');
  var quien = ''; try { quien = almaIdentidad_() + '\n'; } catch (e) {}   // la identidad, de la fuente única (playbooks/alma.json)
  var sys = quien + FLUIDA_SISTEMA_ + '\nADMINISTRADOR: ' + adm.nombre + (adm.principal ? ' (administrador principal)' : '') + '\nHOY: ' + hoy + ' (hora de Guatemala).';
  paso('sistema');
  if (typeof amanoBloque_ === 'function') { try { sys += amanoBloque_(adm, pedido) || ''; } catch (e) {} }
  paso('amano');
  /* La conversación reciente (Chat con Alma, últimas 6 h): así «¿me repites?» o «¿y mañana?» tienen sentido. */
  var corte = Date.now() - 6 * 3600000, msgs = [];
  (sinHistoria ? [] : fluidaHistoria_(adm)).filter(function (m) { return new Date(m.ts).getTime() >= corte; }).slice(-FLUIDA_HISTORIA_).forEach(function (m) {
    var rol = m.de === 'yo' ? 'user' : 'assistant', t = String(m.texto || '').slice(0, 600) || '…';
    if (msgs.length && msgs[msgs.length - 1].role === rol) msgs[msgs.length - 1].content += '\n\n' + t; else msgs.push({ role: rol, content: t });
  });
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (msgs.length && msgs[msgs.length - 1].role === 'user') msgs.push({ role: 'assistant', content: '(continúo)' });
  msgs.push({ role: 'user', content: texto });
  paso('historia');
  var herr = rapidoSoloLeer_(agHerramientas_()), nombres = herr.map(function (t) { return t.name; });
  herr = herr.concat([RAPIDO_PASAR_]);
  var ctx = { adm: adm, hechas: [], llamadas: [], _cfg: null, cfg: function () { if (!this._cfg) this._cfg = epiSnap_(false); return this._cfg; } };
  var limite = t0 + FLUIDA_MS_;
  paso('herramientas');
  for (var v = 0; v < FLUIDA_VUELTAS_; v++) {
    if (v && (Date.now() > limite || Date.now() - t0 > FLUIDA_VUELTA2_MS_)) return { hablar: '', por: 'tiempo' };
    var j = claudeTools_(rapidoModelo_(), sys, msgs, herr, 600, { sinTemperatura: true, esfuerzo: 'low', funcion: 'Voz local · rápida' });
    paso('modelo' + (v + 1));
    if (!j || j.stop_reason === 'refusal' || j.stop_reason === 'max_tokens') return { hablar: '', por: !j ? 'falló la API' : j.stop_reason };
    var bloques = j.content || [], usos = bloques.filter(function (x) { return x.type === 'tool_use'; });
    msgs.push({ role: 'assistant', content: bloques });
    if (!usos.length) {
      var h = fluidaRespuesta_(bloques.filter(function (x) { return x.type === 'text'; }).map(function (x) { return x.text; }).join(' '));
      return h ? { hablar: h } : { hablar: '', por: 'no supo' };
    }
    if (usos.some(function (u) { return u.name === RAPIDO_PASAR_.name; })) return { hablar: '', por: 'pidió el completo' };
    if (usos.some(function (u) { return nombres.indexOf(u.name) < 0; })) return { hablar: '', por: 'otra herramienta' };
    if (v + 1 >= FLUIDA_VUELTAS_ || Date.now() > limite || Date.now() - t0 > FLUIDA_VUELTA2_MS_) return { hablar: '', por: 'tiempo' };
    /* Una herramienta lenta (buscar_reservas lee la hoja: 4-10 s, robot voz_rapida_medir 24-nov-2026) no se corre aquí:
       después se pasaba igual a la secretaria y se perdían esos segundos. Pasa ya, con su puente. */
    var lenta = usos.filter(function (u) { return Date.now() - t0 + fluidaHerrTarda_(u.name) > FLUIDA_VUELTA2_MS_; })[0];
    if (lenta) return { hablar: '', por: 'lenta: ' + lenta.name };
    msgs.push({ role: 'user', content: usos.map(function (u) {
      var x, tH = Date.now(); try { x = agEjecutar_(adm, u.name, u.input, ctx); } catch (e) { x = { error: String(e.message || e).slice(0, 200) }; }
      var tardo = Date.now() - tH; p['h_' + u.name] = (p['h_' + u.name] || 0) + tardo;   // qué herramienta corrió y cuánto tardó (voz_traza p.h_<nombre>)
      if (typeof agHerrAprender_ === 'function') agHerrAprender_(u.name, tardo);   // lo que tardó, para la próxima
      if (x && x._imgs) delete x._imgs;
      return { type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(x).slice(0, 8000), is_error: !!(x && x.error) };
    }) });
    paso('leer');
  }
  return { hablar: '', por: 'muchas vueltas' };
}

/* El uso de la IA de la voz rápida se anota después (Juan, 24-nov-2026): abrir la hoja IA_USO costaba 0,2-0,9 s por turno
   (robot voz_rapida_medir, ms.uso). registrarUso_ deja la fila en la caché (un lugar libre del minuto, sin candado) y
   procesarCola la pasa a la hoja cada minuto (usoLuegoVolcar_). Si no hay lugar, se anota como siempre. */
var USO_LUEGO_ = false, USO_LUEGO_LUGARES_ = 30, USO_LUEGO_MIN_ = 10;
function usoLuegoClave_(min, i) { return 'usoq_' + min + '_' + i; }
function usoLuegoGuardar_(fila) {
  try {
    var c = CacheService.getScriptCache(), min = Math.floor(Date.now() / 60000), i0 = Math.floor(Math.random() * USO_LUEGO_LUGARES_);
    for (var k = 0; k < 4; k++) {
      var clave = usoLuegoClave_(min, (i0 + k) % USO_LUEGO_LUGARES_);
      if (!c.get(clave)) { c.put(clave, JSON.stringify(fila), 21600); return true; }
    }
  } catch (e) {}
  return false;
}
function usoLuegoVolcar_() {
  var c = CacheService.getScriptCache(); if (c.get('usoq_volcando')) return 0;
  var ahora = Math.floor(Date.now() / 60000), claves = [];
  for (var m = ahora - USO_LUEGO_MIN_; m <= ahora; m++) for (var i = 0; i < USO_LUEGO_LUGARES_; i++) claves.push(usoLuegoClave_(m, i));
  var hay = c.getAll(claves) || {}, ks = Object.keys(hay); if (!ks.length) return 0;
  c.put('usoq_volcando', '1', 50);
  try {
    c.removeAll(ks);   // primero se quitan: si otra pasada llega a la vez, no se anota dos veces
    var filas = ks.map(function (k) { try { return JSON.parse(hay[k]); } catch (e) { return null; } }).filter(function (f) { return Array.isArray(f) && f.length; });
    if (!filas.length) return 0;
    var sh = hojaCrear_('IA_USO', USO_CAB_), ancho = Math.max.apply(null, filas.map(function (f) { return f.length; }));
    filas = filas.map(function (f) { while (f.length < ancho) f.push(''); return f; }).sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
    sh.getRange(sh.getLastRow() + 1, 1, filas.length, ancho).setValues(filas);
    return filas.length;
  } finally { c.remove('usoq_volcando'); }
}

/* Cuánto suele tardar una herramienta (ms): lo aprendido (agHerrAprender_, caché de 6 h), lo conocido (AG_HERR_TARDA_) o, si
   no se sabe, FLUIDA_HERR_NUEVA_MS_ (antes 800: guardia 25-nov-2026, una herramienta sin tiempo aprendido tardó 10,3 s y la
   app esperó 19 s; con 3 s y FLUIDA_VUELTA2_MS_ de 4 s, una desconocida solo empieza si el turno va en menos de 1 s). */
var FLUIDA_HERR_NUEVA_MS_ = 3000;
function fluidaHerrMs_(nombre) {
  var n = 0; try { n = Number(CacheService.getScriptCache().get('herr_ms_' + nombre)) || 0; } catch (e) {}
  if (!n && typeof AG_HERR_TARDA_ === 'object' && AG_HERR_TARDA_) n = Number(AG_HERR_TARDA_[nombre]) || 0;
  return n;
}
function fluidaHerrTarda_(nombre) { return fluidaHerrMs_(nombre) || FLUIDA_HERR_NUEVA_MS_; }

/* La conversación reciente para el modelo rápido: de la caché (al día con cada opGuardar_: fluidaHistoriaSumar_) y, si no
   está, de la hoja una vez (luego queda FLUIDA_HIST_TTL_ s). Así cada turno no abre la hoja del chat. */
function fluidaHistoriaClave_(email) { return 'fh_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(email || '').toLowerCase())).slice(0, 22); }
function fluidaHistoriaFila_(m) { return { ts: String(m.ts || ''), de: m.de === 'yo' ? 'yo' : 'alma', texto: String(m.texto || '').slice(0, 600) }; }
function fluidaHistoria_(adm) {
  var c = null, k = ''; try { c = CacheService.getScriptCache(); k = fluidaHistoriaClave_(adm.email); var h = c.get(k); if (h) return JSON.parse(h); } catch (e) {}
  var filas = (opFilas_(adm.email, FLUIDA_HISTORIA_ * 2) || []).slice(-FLUIDA_HISTORIA_ * 2).map(fluidaHistoriaFila_);
  try { if (c && k) c.put(k, JSON.stringify(filas), FLUIDA_HIST_TTL_); } catch (e) {}
  return filas;
}
/* opGuardar_ la llama con cada fila nueva: si la caché de esa persona existe, la suma (si no, la próxima vez se lee la hoja). */
function fluidaHistoriaSumar_(email, fila) {
  try {
    var c = CacheService.getScriptCache(), k = fluidaHistoriaClave_(email), h = c.get(k); if (!h) return;
    var l = JSON.parse(h) || []; l.push(fluidaHistoriaFila_(fila));
    c.put(k, JSON.stringify(l.slice(-FLUIDA_HISTORIA_ * 2)), FLUIDA_HIST_TTL_);
  } catch (e) {}
}

/* La sesión de calleRapida, sin candado: la caché del login; si no está, la firma aquí (sesionLocal_, sin red) y, si no se
   puede, el login (sin el candado del usuario, que es el mismo de la cola de la voz y podía hacerla esperar hasta 15 s). */
function sesionRapida_(session) {
  var t = Date.now();
  try {
    session = String(session || ''); if (session.indexOf('.') < 1 || session.length > 4000) return null;
    var cache = CacheService.getScriptCache();
    var k = 'ses_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, session)).slice(0, 40);
    var hit = cache.get(k);
    if (hit) { try { return hit === '-' ? null : JSON.parse(hit); } catch (e) {} }
    var loc = typeof sesionLocal_ === 'function' ? sesionLocal_(session) : null;
    if (loc) { try { cache.put(k, JSON.stringify(loc), 600); } catch (e) {} return loc; }
    return sesionLoginRemota_(session, k);
  } finally { FLUIDA_SES_MS_ = Date.now() - t; }
}

/* Robot voz_rapida_medir { textos?, t_envio? }: corre calleRapida como el principal, en especulativo (no guarda nada) y
   devuelve solo los tiempos de cada paso, sin lo que contestó (el repo es público; la respuesta puede traer datos). */
function fluidaMedir_(b) {
  b = b || {};
  var adm = (adminsOp_() || []).filter(function (a) { return a.principal; })[0]; if (!adm) return { ok: false, error: 'sin principal' };
  var textos = (Array.isArray(b.textos) && b.textos.length ? b.textos : ['probando', '¿Cómo va todo?']).slice(0, 4);
  var out = textos.map(function (t, i) {
    if (i) PETICION_T0_ = Date.now();   // cada vuelta mide desde su inicio
    /* vivo (turnovivo.js): como un turno real pero sin guardar (guardar_aparte): mide el estado con hechos y lo que pasa
       directo a la secretaria. Nada se envía desde aquí (el sí solo «pasa»). */
    var r = calleRapida_({ email: adm.email }, b.vivo ? { texto: String(t).slice(0, 300), guardar_aparte: true } : { texto: String(t).slice(0, 300), especulativo: true, t_envio: i ? 0 : b.t_envio });
    return { texto_largo: String(t).length, via: r.ms && r.ms.via, pasar: !!r.pasar, hablo: !!r.hablar, ms: r.ms };
  });
  return { ok: true, medidas: out };
}
