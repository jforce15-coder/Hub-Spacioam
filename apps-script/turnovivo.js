/* ═══ TURNO EN VIVO: lo que Juan pregunta o contesta en la conversación se responde ahí (Juan, 25-nov-2026) ══════════════
   «Le pregunté varias veces a Alma por un mensaje que le había pedido. Me anunció que lo había mandado, pero cuando le
   pregunté no pudo responder. Me decía que estaba en eso, pero jamás me dio una respuesta.»
   Lo que pasó (25-nov, 12:28–12:33 UTC, conferencia con la voz local): los cuatro turnos («escríbele al huésped…», la
   respuesta a «¿Qué le digo?», «¿le escribiste?» y «¿Qué pasó con «…»?») pasaron a segundo plano sin una sola vuelta del
   modelo (voz_traza: vueltas 0; el plazo de 15 s menos la reserva dejaba ~7 s y lo de antes del modelo se comía 2-5 s).
   Cada uno contestó «Sigo en eso; te aviso al terminar» y su respuesta llegó 30 a 70 s después por el aviso, que la app
   no dice mientras la llamada sigue abierta. Una pregunta de estado era otro trabajo de segundo plano que respondía lo
   mismo que ya se sabía (un borrador esperando su sí).
   Ahora, antes del modelo (opProcesar_ y la respuesta rápida, calleRapida):
     · ESTADO (vivoEstado_): «¿Qué pasó con «X»?», «¿le escribiste?», «¿ya salió?», «¿cómo va…?» se contestan al instante
       con los hechos: el borrador que espera su sí (con a quién va y, en el chat, el texto), el envío que sí salió (de las
       acciones del chat: hechas, no lo que dijo el modelo) o lo que sigue en curso (el anillo). «Sigo en eso» solo si de
       verdad hay algo en curso. Si no hay un hecho que contar, sigue el camino de siempre.
     · EL SÍ (vivoSi_): «sí», «mándalo», «envíalo» justo después de que Alma preguntó «¿Lo envío?» por el ÚNICO borrador que
       espera: sale ese borrador en el mismo turno con la herramienta de siempre (enviar_a_huesped o escribir_a_equipo, con
       su guardia, envioconfirma.js), sin el modelo, y se dice si salió.
     · LA RESPUESTA A ALMA (vivoRespondeAlma_): si Alma acaba de preguntar algo («¿Qué le digo a …?»), la respuesta rápida no
       la intenta (no tiene con qué) y pasa directo a la secretaria, que con la voz local tiene su plazo largo (calle.js,
       CALLE_PLAZO_LOCAL_): así se contesta en línea y no en segundo plano.
     · LO QUE TIENE CLAUDIO (guardia 25-nov-2026, pc1795632411795): a las 15:58 UTC Juan preguntó en conferencia «Alma, te
       había pedido un documento de Mónaco, ¿lo tienes listo?» y Alma contestó «También quedó» sin mirar nada (voz_traza:
       herr 0, vueltas 1): leyó su «Listo, quedó pedido» de 7 minutos antes como si el reporte ya estuviera hecho, y el
       pedido seguía con Claudio. Ahora «¿lo tienes listo?», «¿ya está?», «¿ya lo terminaste?» también son preguntas de
       estado, y si su tema es un pedido para Claudio (los microproyectos abiertos) se contesta con su estado real
       (vivoMicro_): «listo» o «quedó» solo si de verdad terminó (unido o cerrado).
     · EL TEMA, NO UNA PALABRA (guardia 10-dic-2026, pc1796917646735): un pedido a Claudio se empata solo por
       su tema (palabra entera, sin verbos comunes como «revisa»); antes «revísalo» empataba con «Revisión de Física».
   Check con dobles: .github/turno-vivo.js. */

var VIVO_PREGUNTA_MIN_ = 15;   // el «sí» vale para el borrador si Alma lo preguntó en estos minutos
var VIVO_RESPONDE_MIN_ = 5;    // «responde a Alma»: Alma preguntó en estos minutos
var VIVO_ENVIOS_H_ = 12;       // los envíos que se cuentan como hechos: de estas horas
var VIVO_ESTADO_RE_ = /(?:^|[^a-záéíóúñ])(?:qu[eé] pas[oó]|c[oó]mo va|en qu[eé] (?:estado|qued[oó]|va)|le (?:escribiste|mandaste|enviaste|respondiste|contestaste|dijiste|avisaste)|ya (?:le )?(?:escribiste|mandaste|enviaste|respondiste|contestaste|sali[oó])|(?:se|lo|la) (?:envi[oó]|mand[oó]|enviaste|mandaste)|qu[eé] se hizo|sali[oó] el mensaje|(?:lo |la |los |las |me lo |me la )?tienes? (?:list[oa]s?|terminad[oa]s?)|(?:est[aá]n?|qued[oó]|qued[oa]ron) list[oa]s?|ya (?:lo |la |los |las )?(?:tienes|terminaste|acabaste|hiciste)|ya (?:est[aá]n?|qued[oó])(?: list[oa]s?)?\s*(?:\?|$)|(?:lo |la )terminaste|¿\s*(?:y\s+)?ya (?:est[aá]n?|qued[oó]))(?![a-záéíóúñ])/i;
var VIVO_ALMA_PIDE_SI_RE_ = /lo env[ií]o|lo mando|se lo (?:mando|env[ií]o)|espera tu s[ií]|lo mandamos|lo enviamos/i;
var VIVO_VACIAS_ = {}; ('alma que con del los las una uno para por pase paso como esta este eso esto cuentame cuenta estado quedo hizo hiciste ' +
  'escribiste mandaste enviaste respondiste mensaje mensajes huesped huespeda pendiente envio enviar salio salida pedido tema sobre ' +
  'tienes tiene listo lista listos listas habia pedi pediste encargue terminaste terminado acabaste claudio').split(' ').forEach(function (w) { VIVO_VACIAS_[w] = 1; });
var VIVO_MICRO_GENERICAS_RE_ = /^(?:revis|arregl|cambi|mejor|correg|ajust|error|falla|fallo|problem|guardi|prueb|verific|chequ|pendient|asunto|cosas?$|proces|tramit|avanc|progres|gestion|situacion|seguimient|status|estatus|prepar|preparativ|hacer$|hecho$|respuest|contest|mensaj|reserv|huesped|consult|necesit|tipo$)/;
/* Un pedido a Claudio se empata por su TEMA, nunca por un verbo común ni por las 4 primeras letras (guardia 10-dic-2026,
   conv_4301m9g13s9veqda6m6bmwppnrkn: «¿qué pasó con la mala calificación…? revísalo» se contestó con el estado de
   «Revisión de Física»). La palabra tiene que estar entera al inicio de una palabra del texto.
   Guardia 18-dic-2026 (conv_1201ma4zwbtne3qrpxmvs9fjcy6y): «¿cómo va el proceso de mi trámite?» se contestó con
   «ya quedó Preparar el proceso de onboarding»: «proceso», «trámite», «avance» y parecidas tampoco son un tema.
   Guardia 30-dic-2026 (conv_4801mb36bfgkfs48pmjes4wvfmkq, la tercera de la misma clase): «¿Qué pasó con <huésped> en
   <propiedad> y qué tipo de respuesta necesita?» se contestó con «ya quedó Respuestas interactivas». Ya no basta sumar
   palabras a la lista: el pedido tiene que cubrir al menos la MITAD de las palabras del tema (VIVO_MICRO_CUBRE_); si la
   pregunta trae un nombre (de huésped, de propiedad) que el pedido no tiene, no es ese pedido y sigue el camino de siempre. */
var VIVO_MICRO_CUBRE_ = 0.5;
function vivoMicroCoincide_(w, texto) { return (' ' + vivoNorm_(texto) + ' ').indexOf(' ' + w) >= 0; }

function vivoNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
function vivoPalabras_(t) { return vivoNorm_(t).split(' ').filter(function (w) { return w.length >= 4 && !VIVO_VACIAS_[w]; }); }
/* Una palabra del sujeto está en el texto (al inicio de una palabra) o, si es larga, sus 4 primeras letras (el dictado
   escribe «Bonavides» por «Bonadiez»). */
function vivoCoincide_(pal, texto) {
  var n = ' ' + vivoNorm_(texto) + ' ';
  return pal.some(function (w) { return n.indexOf(' ' + w) >= 0 || (w.length >= 6 && n.indexOf(' ' + w.slice(0, 4)) >= 0); });
}
/* ¿Pregunta por un mensaje (y no por otra cosa)? Solo entonces cuenta el borrador que espera o lo último que salió. */
var VIVO_SOBRE_ENVIO_RE_ = /\b(?:mensaje|mensajes|escrib\w*|mand\w*|envi\w*|borrador|respond\w*|contest\w*|dij\w*|avis\w*|whatsapp|correo)\b/;
function vivoNombre1_(para) { return String(para || '').split(/[ ,(]/)[0] || 'esa persona'; }
function vivoHace_(ts) { var m = Math.max(1, Math.round((Date.now() - Number(ts || Date.now())) / 60000)); return m < 60 ? 'hace ' + m + (m === 1 ? ' minuto' : ' minutos') : 'hace ' + Math.round(m / 60) + (m < 90 ? ' hora' : ' horas'); }

/* ¿Es una pregunta de estado (y no trae una orden)? Pura. */
function vivoPideEstado_(texto) {
  var p = typeof fluidaPedido_ === 'function' ? fluidaPedido_(texto) : String(texto || '');
  if (!p || p.split(/\s+/).length > 30 || !VIVO_ESTADO_RE_.test(p)) return false;
  return !(typeof envioTurnoConfirma_ === 'function' && envioTurnoConfirma_(p).ok);
}
/* Los borradores que esperan su sí (huésped, consulta, equipo): { tipo, para, propiedad, texto }. */
function vivoBorradores_(adm) {
  var l = [];
  try { var r = reservaBorradorPendiente_(adm); if (r && r.texto) l.push({ tipo: 'huesped', para: r.huesped || 'el huésped', propiedad: r.propiedad || '', texto: r.texto }); } catch (e) {}
  try { var q = consultaPendiente_(adm); if (q && q.texto && !(l[0] && l[0].texto === q.texto)) l.push({ tipo: 'consulta', para: 'la consulta', propiedad: '', texto: q.texto }); } catch (e) {}
  try { var e = equipoBorradorPendiente_(adm); if (e && e.texto) l.push({ tipo: 'equipo', para: (e.destinos || []).map(function (d) { return d.nombre; }).join(' y ') || 'el contacto', propiedad: e.propiedad || '', texto: e.texto }); } catch (x) {}
  return l;
}
/* Los envíos que SÍ salieron (acciones del chat, sin error), de las últimas horas: { para, resumen, ts } (envioverdad.js). */
function vivoEnvios_(filas) { return envioVerdadEnvios_(filas, Date.now() - VIVO_ENVIOS_H_ * 3600000); }
/* La pregunta de estado contestada con hechos → { hablar (voz), texto (chat), por } o null (sigue el camino de siempre).
   Los hechos salen de la función de verdad (envioVerdad_, envioverdad.js): el registro de envíos, la plataforma, el
   borrador que espera su sí y lo que sigue en curso. Sin un hecho, null: nunca «no salió» por no encontrarlo. */
function vivoEstado_(adm, texto, o) {
  o = o || {};
  if (!adm || !adm.email || !vivoPideEstado_(texto)) return null;
  var p = fluidaPedido_(texto), sujeto = (String(p).match(/«([^»]{2,120})»/) || [])[1] || (typeof temaNombreCorto_ === 'function' ? temaNombreCorto_(p, 8, 80) : p);
  var pal = vivoPalabras_(sujeto), filas = [];
  try { filas = o.filas || opFilas_(adm.email, 80); } catch (e) {}
  var sobreEnvio = VIVO_SOBRE_ENVIO_RE_.test(vivoNorm_(p.replace(/«[^»]*»/g, ' ')));
  var V = envioVerdad_(adm, pal, { filas: filas, desde: Date.now() - VIVO_ENVIOS_H_ * 3600000, borradores: true, curso: true, unico: sobreEnvio }), E = V.envios;
  if (V.estado === 'espera_si') {
    var b = V.borrador, prop = b.propiedad ? ' (' + b.propiedad + ')' : '';
    return { por: 'borrador esperando su sí', hablar: 'Todavía no salió: el mensaje para ' + vivoNombre1_(b.para) + ' espera tu sí. ¿Lo envío?',
      texto: 'Todavía no salió. El mensaje para ' + b.para + prop + ' espera tu sí:\n\n«' + String(b.texto).slice(0, 900) + '»\n\n¿Lo envío?' };
  }
  if (V.estado === 'en_espera') {   // la ventana para deshacer (envioespera.js): todavía no salió. Decisión 013 (docs/decisiones/013-ventana-para-deshacer.md)
    var w = V.espera, minW = Math.max(1, Math.ceil(((w.sale || Date.now()) - Date.now()) / 60000)), hW = 'Todavía no salió: el mensaje para ' + vivoNombre1_(w.para) + ' sale en ' + minW + ' min. Si cambias de idea, dime «no lo mandes».';
    return { por: 'en la ventana para deshacer', hablar: hW, texto: hW };
  }
  if (V.estado === 'salio') {
    var x = V.envio, porDonde = x.fuente === 'plataforma' ? ' por la plataforma' : '';
    return { por: 'envío hecho' + (porDonde ? ' (plataforma)' : ''), hablar: 'Sí, le salió a ' + vivoNombre1_(x.para) + porDonde + ' ' + vivoHace_(x.ts) + '.', texto: 'Sí, salió ' + vivoHace_(x.ts) + ': ' + x.resumen };
  }
  if (V.estado === 'en_curso') {
    var c = V.curso, paso = String(c.paso || '').toLowerCase(); if (!paso || paso === 'en fila') paso = 'empezando';
    var h = 'Sigo con ' + (spNombreCorto_(c.nombre) || 'eso') + ': voy ' + paso + '. Te aviso apenas esté.';
    return { por: 'en curso', hablar: h, texto: h };
  }
  var mc = pal.length ? vivoMicro_(adm, pal) : null;
  if (mc) return mc;
  if (!pal.length && E.length && sobreEnvio) {   // «¿le escribiste?» a secas y lo último que salió
    var u = E[E.length - 1];
    return { por: 'último envío', hablar: 'Lo último que salió fue para ' + vivoNombre1_(u.para) + ', ' + vivoHace_(u.ts) + '.', texto: 'Lo último que salió, ' + vivoHace_(u.ts) + ': ' + u.resumen };
  }
  return null;
}
/* El pedido para Claudio del que se habla (sus microproyectos abiertos) con su estado real → { hablar, texto, por } o null.
   El que más palabras comparte con la pregunta (el nombre pesa doble que el pedido original); con empate, el más reciente.
   «Listo» o «quedó» solo si terminó: unido (un cambio) o cerrado (una consulta o un reporte ya respondido). */
function vivoMicro_(adm, pal) {
  pal = (pal || []).filter(function (w) { return !VIVO_MICRO_GENERICAS_RE_.test(w); }); if (!pal.length) return null;
  var M = []; try { M = microAbiertos_(adm.email); } catch (e) { return null; }
  var mejor = null, pts = 0, cubre = 0;
  (M || []).forEach(function (m) {
    var orig = ((m.ajustes || []).filter(function (a) { return a && a.de === 'juan'; })[0] || {}).texto || '';
    var p = 0, n = 0; pal.forEach(function (w) { if (vivoMicroCoincide_(w, m.nombre || '')) { p += 2; n++; } else if (orig && vivoMicroCoincide_(w, orig)) { p += 1; n++; } });
    if (p > pts) { pts = p; mejor = m; cubre = n; }   // microAbiertos_ viene del más reciente al más viejo: el empate se queda con el reciente
  });
  if (!mejor || pts < 2 || cubre < pal.length * VIVO_MICRO_CUBRE_) return null;   // guardia 30-dic: el tema entero, no una palabra suelta
  var E = typeof MICRO_ESTADOS_ !== 'undefined' ? MICRO_ESTADOS_ : {}, nom = String(mejor.nombre || 'eso').slice(0, 60), cuando = mejor.actualizado ? vivoHace_(mejor.actualizado) : '';
  if (mejor.estado === E.unido || mejor.estado === E.cerrado) {
    var h0 = 'Sí, ya quedó «' + nom + '»' + (cuando ? ', ' + cuando : '') + '. Lo tienes en el hilo de Claudio.';
    return { por: 'pedido para Claudio terminado', hablar: h0, texto: h0 };
  }
  if (mejor.estado === E.pregunta) {
    var q = String(mejor.ultima_pregunta || '').replace(/\s+/g, ' ').trim();
    return { por: 'pedido para Claudio con pregunta', hablar: 'Todavía no está «' + nom + '»: Claudio tiene una pregunta para ti. ¿Te la leo?',
      texto: 'Todavía no está «' + nom + '». Claudio tiene una pregunta para ti' + (q ? ':\n\n' + q.slice(0, 600) : '.') };
  }
  if (mejor.estado === E.listo) {
    var h1 = 'Casi: el cambio de «' + nom + '» está hecho y se está uniendo. Te aviso cuando quede.';
    return { por: 'pedido para Claudio por unir', hablar: h1, texto: h1 };
  }
  var h2 = 'Todavía no está: Claudio sigue con «' + nom + '». Te aviso apenas quede.';
  return { por: 'pedido para Claudio en curso', hablar: h2, texto: h2 + (cuando ? ' (lo último, ' + cuando + ')' : '') };
}
/* La última pregunta de Alma en la conversación (caché de la voz rápida; si no, la hoja): { texto, ts } o null. */
function vivoUltimaAlma_(adm, filas) {
  var l = filas; if (!l) { try { l = fluidaHistoria_(adm); } catch (e) { l = []; } }
  for (var i = (l || []).length - 1; i >= 0; i--) if (l[i] && l[i].de === 'alma') return { texto: String(l[i].texto || ''), ts: new Date(l[i].ts).getTime() || 0 };
  return null;
}
/* ¿Es el sí al único borrador que Alma acaba de preguntar? → el borrador o null. */
function vivoSiBorrador_(adm, texto, filas) {
  var p = typeof fluidaPedido_ === 'function' ? fluidaPedido_(texto) : String(texto || '');
  if (!envioEsSi_(p)) return null;
  var B = vivoBorradores_(adm); if (!B.length) return null;
  var u = vivoUltimaAlma_(adm, filas);
  if (!u || Date.now() - u.ts > VIVO_PREGUNTA_MIN_ * 60000 || !VIVO_ALMA_PIDE_SI_RE_.test(u.texto)) return null;
  if (typeof compuEsPregunta_ === 'function' && compuEsPregunta_(u.texto)) return null;   // ese sí es para la computadora, aunque su plan diga «lo envío» (computadora.js)
  return B.length === 1 ? B[0] : vivoBorradorNombrado_(B, u.texto);
}
/* Con varios borradores esperando, el sí es para el que nombró la pregunta de Alma («Listo para Yinghao, 1808. ¿Lo
   envío?»). 2-dic-2026: un borrador viejo para el equipo (de hacía 11 min) quedaba esperando y el «Si» de Juan al del huésped
   iba al modelo, que no envió (voz_traza: herr 0) y luego a segundo plano: 3 min para un mensaje. Si la pregunta nombra a
   más de uno, o a ninguno, el modelo pregunta cuál. */
function vivoBorradorNombrado_(B, pregunta) {
  var por = function (f) { return (B || []).filter(function (b) { var pal = vivoPalabras_(f(b)); return pal.length && vivoCoincide_(pal, pregunta); }); };
  var m = por(function (b) { return b.para; });   // primero por la persona; si no alcanza, también por el apartamento
  if (m.length !== 1) m = por(function (b) { return b.para + ' ' + b.propiedad; });
  return m.length === 1 ? m[0] : null;
}
/* El sí: sale ESE borrador con la herramienta de siempre (y su guardia), sin el modelo. → { hablar, texto, hechas, por } */
function vivoSi_(adm, texto, canal, filas) {
  var b = vivoSiBorrador_(adm, texto, filas); if (!b) return null;
  var antes = { t: AGENTE_TEXTO_, c: AGENTE_CANAL_, e: ENVIO_TURNO_ }, ctx = { hechas: [], llamadas: [], _cfg: null, cfg: function () { if (!this._cfg) this._cfg = epiSnap_(false); return this._cfg; } }, r = null;
  AGENTE_TEXTO_ = String(texto || ''); AGENTE_CANAL_ = canal; ENVIO_TURNO_ = String(texto || '');
  try { r = agEjecutar_(adm, b.tipo === 'equipo' ? 'escribir_a_equipo' : 'enviar_a_huesped', { confirmado: true }, ctx); }
  catch (e) { console.error('vivoSi_: ' + (e.stack || e)); r = { error: String(e.message || e).slice(0, 160) }; }
  finally { AGENTE_TEXTO_ = antes.t; AGENTE_CANAL_ = antes.c; ENVIO_TURNO_ = antes.e; }
  var salio = ctx.hechas.filter(function (h) { return h && h.tipo === 'mensaje' && !h.error; }).length > 0;
  var malo = ctx.hechas.filter(function (h) { return h && h.error; })[0];
  var nom = vivoNombre1_(b.para);
  if (salio) return { por: 'sí a un borrador', hechas: ctx.hechas, hablar: 'Listo, salió a ' + nom + '.', texto: 'Listo, salió a ' + b.para + '.' };
  if (r && r.voz_id === 'cortada') return { por: 'sí a un borrador (se oyó cortado)', hechas: ctx.hechas, hablar: 'Perdona, se me cortó el audio y todavía no lo envié. ¿Me lo repites?', texto: 'Todavía no salió el mensaje para ' + b.para + ': se oyó cortado. ¿Me lo repites?' };   // Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
  /* Hoy no se activa (la conversación en vivo no es la llamada); queda lista para cuando el Modo calle mande veredictos. */
  if (r && r.voz_id === 'otra') return { por: 'sí a un borrador (Voice ID)', hechas: ctx.hechas, hablar: 'No reconocí tu voz, así que no lo envié. Escríbemelo en el chat.', texto: 'No salió el mensaje para ' + b.para + ': no reconocí tu voz (Voice ID). Quedó como borrador; confírmalo por escrito.' };   // Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
  var porque = (malo && malo.error) || (r && (r.error || r.nota)) || 'no se envió';
  return { por: 'sí a un borrador (no salió)', hechas: ctx.hechas, hablar: 'No salió el mensaje para ' + nom + '. ' + String(porque).split(/[.:]/)[0] + '.', texto: 'No salió el mensaje para ' + b.para + ': ' + String(porque).slice(0, 300) };
}
/* ¿Contesta a lo que Alma acaba de preguntar? (no es otra pregunta ni un sí a un borrador) */
var VIVO_CIERRE_RE_ = /^(?:y\s+)?(?:algo\s+m[aá]s|necesitas\s+algo(?:\s+m[aá]s)?|te\s+ayudo\s+con\s+algo(?:\s+m[aá]s)?|qu[eé]\s+m[aá]s|en\s+qu[eé]\s+(?:m[aá]s\s+)?te\s+ayudo)/i;
/* La pregunta con que termina un mensaje de Alma (sin «¿?»; '' si sus opciones no traen pregunta) o null si no pregunta.
   Una pregunta con opciones debajo (viñetas «• » o [[opciones]], chatOpciones_) también espera respuesta: un «vale» a ella
   va a la secretaria, no al modelo rápido, que volvía a preguntar (Juan, 18-dic-2026, #1948). */
function vivoPreguntaDe_(texto) {
  var t = String(texto || '').replace(/\[\[[^\]]*\]\]/g, '').trim();
  if (!/\?$/.test(t)) {
    var op = null; try { op = typeof chatOpciones_ === 'function' ? chatOpciones_(texto) : null; } catch (e) { console.error('vivoPreguntaDe_: ' + e); }
    if (!op) return null;
    t = String(op.pregunta || '').trim(); if (!/\?$/.test(t)) return '';
  }
  return (t.match(/¿([^¿]*)\?$/) || [])[1] || '';
}
function vivoRespondeAlma_(adm, texto) {
  var p = typeof fluidaPedido_ === 'function' ? fluidaPedido_(texto) : String(texto || ''); if (!p || /[¿?]/.test(p)) return false;
  var u = vivoUltimaAlma_(adm); if (!u || Date.now() - u.ts > VIVO_RESPONDE_MIN_ * 60000) return false;
  var q = vivoPreguntaDe_(u.texto); if (q === null) return false;
  return !VIVO_CIERRE_RE_.test(q.trim());   // «¿Algo más?» no es una pregunta que pida un dato
}

/* opProcesar_ (antes del modelo): el estado o el sí, guardados en el chat. → { ok, yo, alma, hablar, vivo } o null. */
function vivoTurno_(adm, yo, texto, canal) {
  if (canal !== 'calle' && canal !== 'app' && canal !== 'hub') return null;
  var filas = null; try { filas = opFilas_(adm.email, 80).filter(function (m) { return !yo || m.id !== yo.id; }); } catch (e) {}
  var v = vivoSi_(adm, texto, canal, filas) || vivoEstado_(adm, texto, { filas: filas });
  if (!v) return null;
  var alma = opGuardar_(adm, 'alma', canal, canal === 'calle' ? v.hablar : v.texto, v.hechas || [], typeof SEGUIR_TURNO_ !== 'undefined' && SEGUIR_TURNO_ && SEGUIR_TURNO_.tema ? { tema: SEGUIR_TURNO_.tema } : null);
  return { ok: true, yo: yo, alma: alma, hablar: v.hablar, vivo: v.por };
}
/* La respuesta rápida (calleRapida): el estado se dice ya; el sí y la respuesta a Alma pasan sin intentar el modelo rápido.
   → { hablar, por } · { pasar: true, por } · null */
function vivoRapida_(adm, texto) {
  try { if (vivoSiBorrador_(adm, texto)) return { pasar: true, por: 'sí a un borrador' }; } catch (e) { console.error('vivoRapida_ sí: ' + e); }
  var v = null; try { v = vivoEstado_(adm, texto); } catch (e) { console.error('vivoRapida_ estado: ' + e); }
  if (v) return { hablar: v.hablar, por: v.por };
  try { if (vivoRespondeAlma_(adm, texto)) return { pasar: true, por: 'responde a Alma' }; } catch (e) {}
  return null;
}
