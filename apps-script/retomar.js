/* ═══ TEMAS POR RETOMAR ════════════════════════════════════════════════════════════════════════════════════
   Lo que Alma terminó en segundo plano y NECESITA algo de ti (una decisión, una respuesta, información que pediste) queda
   como «tema por retomar»: la app de iPhone te avisa con una notificación y, la próxima vez que hablas con Alma, ella
   empieza por el más importante. Si le dices «no te preocupes» y cambias de tema, el aviso no se borra: queda acumulado y
   en otra llamada se menciona otro (rota). Se cierra solo cuando en una llamada lo resuelven (lo revisa Alma al colgar) o a
   los 7 días. Lo que no necesita nada de ti (una confirmación de algo hecho) no avisa: queda en el chat.
   Guardado por administrador en la propiedad VOZ_RET_<hash>. */
var RET_MAX_ = 15, RET_DIAS_ = 7;

function retClave_(adm) {
  return 'VOZ_RET_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(adm.email).toLowerCase())).slice(0, 16);
}
function retLeer_(adm) {
  if (!adm || !adm.email) return [];
  var l = []; try { l = JSON.parse(PropertiesService.getScriptProperties().getProperty(retClave_(adm)) || '[]'); } catch (e) {}
  var corte = Date.now() - RET_DIAS_ * 86400000;
  return l.filter(function (x) { return x && x.ts >= corte; });
}
function retGuardar_(adm, l) {
  var p = PropertiesService.getScriptProperties();
  if (!l.length) p.deleteProperty(retClave_(adm)); else p.setProperty(retClave_(adm), JSON.stringify(l.slice(-RET_MAX_)));
}
function retCambiar_(adm, fn) {
  var soltar = candadoTomar_(10000, { lanzar: true });
  try { var l = retLeer_(adm), r = fn(l); retGuardar_(adm, l); return r; } finally { soltar(); }
}
/* o: { texto (lo que Alma dirá, 1 o 2 frases), tema (3 a 6 palabras, para invitar a verlo), detalle, importancia 1 a 3, origen } */
function retPoner_(adm, o) {
  if (!adm || !adm.email || !String(o.texto || '').trim()) return null;
  var it = { id: 'rt' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), ts: Date.now(), texto: String(o.texto).replace(/\s+/g, ' ').trim().slice(0, 300), tema: String(o.tema || '').replace(/\s+/g, ' ').trim().slice(0, 60),
    detalle: String(o.detalle || '').replace(/\s+/g, ' ').trim().slice(0, 600), imp: Math.max(1, Math.min(3, Number(o.importancia) || 2)), veces: 0, ult: 0, origen: o.origen || '', ref: String(o.ref || '') };
  retCambiar_(adm, function (l) { l.push(it); });
  return it;
}
/* El orden en que se mencionan: primero el más importante; entre iguales, el que menos se ha mencionado y luego el más
   viejo. Así, si lo dejas pasar, la próxima vez sube otro y no se repite siempre el mismo. */
function retOrden_(l) {
  return l.slice().sort(function (a, b) { return (b.imp - a.imp) || (a.veces - b.veces) || (a.ts - b.ts); });
}
function retMencionado_(adm, id) {
  if (!id) return;
  retCambiar_(adm, function (l) { l.forEach(function (x) { if (x.id === id) { x.veces++; x.ult = Date.now(); } }); });
}
function retResolver_(adm, ids) {
  if (!ids || !ids.length) return;
  retCambiar_(adm, function (l) { for (var i = l.length - 1; i >= 0; i--) if (ids.indexOf(l[i].id) >= 0) l.splice(i, 1); });
  try { pendResolverRet_(ids); } catch (e) {}   // su tarjeta en Pendientes también (pendientes.js)
}

/* ¿Esto necesita algo de él? Lo decide el modelo rápido; ante la duda, sí (mejor avisar que perder algo). */
function retClasificar_(pedido, respuesta, fallo) {
  var out = { requiere: true, importancia: fallo ? 3 : 2, aviso: '' };
  try {
    var t = String(claude_(CFG.MODELO_CLASIFICADOR, 220,
      'Alma, la asistente de un administrador, terminó en segundo plano algo que él pidió en una llamada. Decide si el resultado NECESITA algo de él.\n' +
      'requiere = true si: tiene que decidir, elegir, aprobar, responder o hacer algo; le falta información o algo salió mal; o pidió información (opciones, datos, un resumen) que todavía no escuchó.\n' +
      'requiere = false si solo confirma algo que ya quedó hecho y no hay nada que decidir (p. ej. «listo, ya creé la tarea»).\n' +
      'importancia: 3 = urgente o con dinero, huéspedes o fechas cercanas en juego · 2 = normal · 1 = puede esperar.\n' +
      'aviso: cómo Alma se lo cuenta en una conversación, 1 o 2 frases simples (máx. 30 palabras): primero qué quedó y luego qué necesitas de él, con el dato clave (nombre, cifra o fecha); sin enlaces, teléfonos, correos ni códigos.\n' +
      'tema: de qué se trata en 3 a 6 palabras, sin números (p. ej. «el vuelo a Lima», «la incidencia del 1104»).\n' +
      'Responde SOLO JSON: {"requiere":true|false,"importancia":1|2|3,"aviso":"…","tema":"…"}',
      'PEDIDO: ' + String(pedido || '').slice(0, 1500) + '\n\nRESULTADO: ' + String(respuesta || '').slice(0, 3000) + (fallo ? '\n\nOJO, FALLÓ: ' + fallo : ''), 0) || '');
    var j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    out.requiere = j.requiere !== false || !!fallo;
    out.importancia = Math.max(1, Math.min(3, Number(j.importancia) || out.importancia));
    out.aviso = String(j.aviso || '').trim(); out.tema = String(j.tema || '').trim();
  } catch (e) { console.error('retClasificar_: ' + e); }
  if (!out.aviso) out.aviso = vozAvisoCorto_(respuesta);
  return out;
}

/* ── Para la ficha de la llamada: solo lo que importa (#607; Juan, 16-nov-2026: «Alma me está preguntando siempre por los
   pendientes, demasiado insistentemente, y muchas veces me está dando pendientes que ya no tienen ninguna relevancia»).
   Medido el 15 y 16-nov: 13 de 44 llamadas empezaron con «Cuando quieras vemos tus pendientes…», casi nunca con algo
   urgente (errores viejos, cambios ya unidos, un «no entregado» repetido, algo ya descartado).
   · Alma NO ofrece pendientes en el saludo ni insiste: el saludo es el normal. Desde #1036 (Juan, 25-nov-2026) tampoco el
     urgente: nunca abre con un pendiente y lo de La lista lo dice la app al terminar, en el Modo calle o en conferencia.
   · URGENTE (retUrgente_): importancia 3 (urgente, dinero, huéspedes o fechas cercanas: retClasificar_), de las últimas
     RET_URGENTE_H_ horas, nunca de desarrollo y ofrecido en menos de RET_VOZ_VECES_ llamadas. Solo ese se menciona, UNA vez
     en la llamada; si lo deja pasar en RET_VOZ_VECES_ llamadas, ya no es urgente (sigue en Pendientes).
   · Lo demás, solo si él pregunta. Antes de llegar a la ficha se quita lo que ya no aplica (retVigente_, sin IA): lo de
     desarrollo cuyo cambio ya se unió o se cerró (lo quita microGuardar_ con retQuitarRef_) o de hace más de RET_CLAUDE_H_,
     el repetido del mismo cambio (vale el más nuevo) y lo que no es urgente de hace más de RET_VOZ_DIAS_ días.
     Lo que se cierra en Pendientes ya sale solo (pendCerrarCon_, pendResolver_). Check: .github/pendientes-voz.js. */
var RET_URGENTE_H_ = 24, RET_VOZ_VECES_ = 2, RET_VOZ_DIAS_ = 3, RET_CLAUDE_H_ = 48, RET_FICHA_MAX_ = 3;
function retTema_(x) {
  var t = String(x.tema || '').trim();
  if (!t) { t = String(x.texto || '').split(/[:.;!?]|—| - /)[0].trim(); if (t.split(/\s+/).length > 8) t = t.split(/\s+/).slice(0, 8).join(' ') + '…'; }
  return t.charAt(0).toLowerCase() + t.slice(1);
}
function retUrgente_(x, ahora) {
  return Number(x.imp) >= 3 && x.origen !== 'claude' && ahora - Number(x.ts || 0) < RET_URGENTE_H_ * 3600000 && (Number(x.veces) || 0) < RET_VOZ_VECES_;
}
/* '' = sigue vigente para la voz; si no, por qué no llega a la ficha. vistos: refs de desarrollo ya vistas (el más nuevo gana). */
function retVigente_(x, ahora, vistos) {
  var h = (ahora - Number(x.ts || 0)) / 3600000;
  if (x.origen === 'claude') {
    if (h >= RET_CLAUDE_H_) return 'de desarrollo, de hace más de ' + RET_CLAUDE_H_ + ' h (está en el Centro de mando)';
    if (x.ref && vistos[x.ref]) return 'repetido: hay uno más nuevo del mismo cambio';
    if (x.ref) vistos[x.ref] = 1;
  }
  if (Number(x.imp) < 3 && h >= RET_VOZ_DIAS_ * 24) return 'de hace más de ' + RET_VOZ_DIAS_ + ' días y no es urgente';
  return '';
}
/* l: la lista guardada. → { urgente, lista (vigentes; el urgente primero), fuera: [{ id, motivo }] } */
function retVoz_(l, ahora) {
  var vistos = {}, fuera = [], vig = (l || []).slice().sort(function (a, b) { return b.ts - a.ts; }).filter(function (x) {
    var m = retVigente_(x, ahora, vistos); if (m) fuera.push({ id: x.id, motivo: m }); return !m;
  });
  vig = retOrden_(vig);
  var urg = vig.filter(function (x) { return retUrgente_(x, ahora); })[0] || null;
  if (urg) vig = [urg].concat(vig.filter(function (x) { return x !== urg; }));
  return { urgente: urg, lista: vig, fuera: fuera };
}
function retFicha_(adm, nom, o) {
  /* La lista de Alma (lista.js, #1036): la voz la lee en lugar de VOZ_RET (ya trae los temas por retomar, ligados por ret_id). */
  if (typeof listaFicha_ === 'function') { var lf = null; try { lf = listaFicha_(adm, o); } catch (e) { console.error('listaFicha_: ' + e); } if (lf) return lf; }
  var l0 = retLeer_(adm); if (typeof vigFiltrar_ === 'function') l0 = vigFiltrar_('retomar', l0, { adm: adm, seco: !!(o && o.hasta) });   // vigencia.js: lo que ya no aplica no llega a la voz
  var v = retVoz_(l0, Date.now()), l = v.lista; if (!l.length) return null;
  /* Juan, 25-nov-2026 (#1036, cambia #607): Alma nunca abre con un pendiente, ni con el urgente. Primero escucha y atiende;
     al terminar, lo dice la app en el Modo calle o en conferencia. En la llamada, solo si él pregunta. */
  var bloque = '\n\nPENDIENTES: NUNCA abras con uno ni lo saques tú (ni el urgente): primero escucha y atiende lo que pida; al terminar, la app lo dice si toca. ' +
    'SOLO si él pregunta por pendientes: nombra uno (su tema) y pregunta si lo ven; nunca leas la lista ni cuántos hay.\n' +
    l.slice(0, RET_FICHA_MAX_).map(function (x, i) { return (i + 1) + ') ' + retTema_(x) + ': ' + String(x.texto || '').replace(/\s+/g, ' ').slice(0, 140) + ' (hace ' + retHace_(x.ts) + ')'; }).join('\n') +
    (l.length > RET_FICHA_MAX_ ? '\n(y ' + (l.length - RET_FICHA_MAX_) + ' más en el Centro de mando)' : '');
  return { id: '', total: l.length, saludo: '', bloque: bloque };
}
/* Un cambio de desarrollo se unió o se cerró (microGuardar_): su tema por retomar ya no hace falta. Sin el candado si no hay. */
function retQuitarRef_(ref) {
  ref = String(ref || ''); if (!ref) return 0;
  var jefe = adminsOp_().filter(function (a) { return a.principal; })[0]; if (!jefe) return 0;
  if (!retLeer_(jefe).some(function (x) { return String(x.ref || '') === ref; })) return 0;
  return retCambiar_(jefe, function (l) { var n = 0; for (var i = l.length - 1; i >= 0; i--) if (String(l[i].ref || '') === ref) { l.splice(i, 1); n++; } return n; });
}
function retHace_(ts) {
  var m = Math.max(1, Math.round((Date.now() - ts) / 60000));
  return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' días';
}

/* Al colgar: ¿qué temas quedaron resueltos en la llamada? Solo los que de verdad atendió (decidió, respondió, lo vio).
   «No te preocupes» o cambiar de tema NO lo resuelve: queda acumulado. */
function retDespuesLlamada_(adm, transcript) {
  var l = retLeer_(adm); if (!l.length) return;
  var txt = (transcript || []).map(function (m) { return (m.role === 'agent' ? 'Alma' : 'Él') + ': ' + vozSinNotas_(s_(m.message)); }).filter(function (x) { return x.length > 6; }).join('\n').slice(-6000);
  if (!txt) return;
  try {
    var t = String(claude_(CFG.MODELO_CLASIFICADOR, 200,
      'Tienes una lista de temas pendientes y la transcripción de una llamada. Devuelve los id de los temas que quedaron RESUELTOS en la llamada: él decidió, respondió, eligió, dio lo que faltaba, o dijo que ya no hace falta para nada. ' +
      'NO cuentan como resueltos: «no te preocupes», «luego lo vemos», «después» o simplemente cambiar de tema. Responde SOLO JSON: {"resueltos":["id",…]}',
      'TEMAS:\n' + l.map(function (x) { return x.id + ': ' + x.texto; }).join('\n') + '\n\nLLAMADA:\n' + txt, 0, undefined, undefined, 'clasificar') || '');
    var j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    var ids = (j.resueltos || []).map(String).filter(function (id) { return l.some(function (x) { return x.id === id; }); });
    retResolver_(adm, ids);
  } catch (e) { console.error('retDespuesLlamada_: ' + e); }
}

/* ═══ TOLERANCIA EN LA LLAMADA ═════════════════════════════════════════════════════════════════════════════
   Si un pedido por voz tarda más de VOZ_TOLERANCIA_S segundos (por defecto 20), la llamada deja de esperar: la secretaria
   guarda dónde iba (conversación completa con sus herramientas, en caché) y lo termina en segundo plano. Alma te dice que
   lo trabaja por detrás y cuelga; el resultado llega como tema por retomar (y notificación) si necesita algo de ti. */
function vozTolerancia_() { var n = Number(PropertiesService.getScriptProperties().getProperty('VOZ_TOLERANCIA_S')); return (n >= 8 && n <= 50 ? n : 20) * 1000; }

/* El candado de las colas de la llamada (VOZ_SEGUIR aquí y VOZ_SEC_COLA en voz.js): el del usuario, no el del script.
   El del script lo tiene procesarCola durante toda su pasada (las respuestas a huéspedes con Claude y hasta 40 s de espera
   para un envío). El 2-nov a las 18:39 la llamada no lo consiguió en 5 s, la secretaria se cayó («error interno») y el
   mensaje a la huésped no salió al primer intento. Todo corre como Juan (webapp USER_DEPLOYING y disparadores), así que
   el del usuario protege lo mismo sin esperar a los huéspedes. */
function vozColaLock_() { try { var l = LockService.getUserLock(); if (l) return l; } catch (e) {} return LockService.getScriptLock(); }
/* Las dos mitades de guardar un turno a medias (la llamada que se corta y la IA que se cae, iaRetomaGuardar_ en ia.js):
   seguirEstadoGuardar_ deja el turno en la caché (6 h) y da su id; seguirEncolar_ lo pone en VOZ_SEGUIR con su disparador
   («ya»: hay uno programado, «disp»: lo programó, '': no se pudo) y lanza si el candado está ocupado.
   Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md) */
function seguirEstadoGuardar_(o) {
  var id = 'sg' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), s = JSON.stringify(o), partes = {}, n = 0;
  for (var i = 0; i < s.length; i += 90000) partes[id + '_' + (n++)] = s.slice(i, i + 90000);
  partes[id] = String(n);
  CacheService.getScriptCache().putAll(partes, 21600);
  return id;
}
function seguirEstadoHay_(id) { return !!id && Number(CacheService.getScriptCache().get(id) || 0) > 0; }
function seguirEncolar_(id, email, paso) {
  var soltar = candadoTomar_(10000, { usuario: true, lanzar: true }), c = CacheService.getScriptCache(), como = 'ya';
  try {
    var p = PropertiesService.getScriptProperties(), cola = []; try { cola = JSON.parse(p.getProperty('VOZ_SEGUIR') || '[]'); } catch (e) {}
    cola = cola.filter(function (x) { return x && x.id !== id; });   // el mismo turno, una sola vez
    cola.push({ id: id, email: email, t: Date.now() }); p.setProperty('VOZ_SEGUIR', JSON.stringify(cola.slice(-10)));
  } finally { soltar(); }
  if (paso) paso('cola');
  /* Guardia 10-dic-2026 (parte 5): borrar y crear el disparador tardaba ~1-1,5 s dentro de la llamada; si ya hay uno
     programado hace menos de 60 s (marca vsp_disp), ese mismo recoge este pedido de la cola (vozSeguirPronto saca hasta 4).
     Guardia 18-dic-2026: aquí ya no se listan ni se borran los viejos (vozSeguirPronto los borra todos al empezar). */
  if (!c.get('vsp_disp')) {
    c.put('vsp_disp', '1', 60); como = 'disp';
    try { ScriptApp.newTrigger('vozSeguirPronto').timeBased().after(5000).create(); } catch (e) { como = ''; try { c.remove('vsp_disp'); } catch (x) {} console.error('trigger vozSeguirPronto: ' + e); }   // si falla, el próximo corte lo intenta
  }
  if (paso) paso('disp');
  return como;
}
function vozSeguirGuardar_(o) {
  var tg = Date.now(), det = {}, paso = function (k) { var a = Date.now(); det[k] = a - tg; tg = a; };   // cuánto tarda cada parte (parte 5, 10-dic-2026)
  /* El mismo pedido ya sigue por detrás (Juan lo repitió, 25-nov-2026): no se trabaja dos veces (segundoplano.js). */
  try { var ya = spEnCurso_({ email: o.email }).filter(function (x) { return spMismoPedido_(x.pedido || x.texto || '', o.pedido); })[0]; var nv = ya && typeof complNuevo_ === 'function' ? complNuevo_(ya.pedido || ya.texto, o.pedido) : ''; if (ya && (!nv || complSumar_(adminsOp_().filter(function (a) { return a.email === o.email; })[0], ya.id, nv, { palabras: o.juan, voz: !o.app }).ok)) return 'ya:' + ya.id; } catch (e) { console.error('vozSeguirGuardar_ repetido: ' + e); }
  paso('ya');
  o.t_guardado = Date.now();   // cuánto tarda el disparador en empezarlo (la traza de spSalida_)
  if (typeof SEGUIR_TURNO_ !== 'undefined' && SEGUIR_TURNO_) o.seguir = SEGUIR_TURNO_;   // viene de «Seguir»: también por detrás, su «sí» es solo de esa solicitud (pasosresumen.js, Decisión 147)
  try { o.orb = orbitaId_(); } catch (e) {}   // su anillo en el inicio (orbita.js): se anota cuando ya quedó en la cola
  /* Su tema (#583 T2.4): el del turno que se corta. Al terminar se le suma lo que salió. Un tema que el turno abría
     (TEMA_ACT_.nuevo, sin id) se crea en vozSeguirPronto, ya fuera de la llamada: crearlo aquí costaba ~0,8 s de los 15
     (guardia 16-dic-2026). Uno que ya existe se toma aquí (no escribe). Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
  if (!o.tema) {
    try {
      var ta = TEMA_ACT_;
      if (ta && ta.email === o.email && !ta.id && ta.nuevo) { o.tema_nuevo = { titulo: ta.titulo, apartamento: ta.apartamento, tipo: ta.tipo }; ta.nuevo = false; }   // el cierre del turno (chat, calle) ya no lo crea: lo crea vozSeguirPronto, uno solo
      else o.tema = temaActualId_({ email: o.email }) || '';
    } catch (e) { console.error('temaActualId_: ' + e); }
  }
  paso('tema');
  /* Guardia 18-dic-2026 (conv del 18-dic 04:23 UTC, 17,2 s): el anillo (orb 1,1 s) se crea en vozSeguirPronto, fuera de la
     llamada, y el disparador ya no lista ni borra los otros (disp 1,3 s). Mientras tanto el pedido queda «en fila»
     (spFilaClave_, 10 min) y spEnCurso_ lo ve: «¿alguna noticia?» y el repetido siguen funcionando.
     Decisión 070 (docs/decisiones/070-reserva-del-corte-aprende.md) */
  if (o.orb) o.orb_pend = 1;
  o.canal = AGENTE_CANAL_;   // de dónde lo pidió (complementos.js)
  if (o.canal === 'llamada' && typeof vozIdCortada_ === 'function' && vozIdCortada_(adminPorEmail_(o.email))) o.vid = 1;   // se oyó cortado: lo que actúe queda en borrador. Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
  var id = seguirEstadoGuardar_(o), c = CacheService.getScriptCache();
  if (o.orb) {
    try {
      var ped = String(o.pedido || '').slice(0, 1500), kf = spFilaClave_(o.email), fila = []; try { fila = JSON.parse(c.get(kf) || '[]') || []; } catch (e) {}
      fila = (Array.isArray(fila) ? fila : []).filter(function (x) { return x && Date.now() - Number(x.desde || 0) < 600000; }).slice(-4);   // dos cortes seguidos: los dos en fila
      fila.push({ id: o.orb, pedido: ped, texto: ped, nombre: orbitaNombre_(o.pedido), estado: 'en_curso', fuente: 'segundo_plano', paso: 'En fila', desde: Date.now(), canal: o.canal });
      c.put(kf, JSON.stringify(fila), 600);
    } catch (e) { console.error('sp_fila: ' + e); }
  }
  paso('cache');
  if (seguirEncolar_(id, o.email, paso) === 'ya') det.disp_ya = 1;
  if (typeof AG_MS_ !== 'undefined' && AG_MS_) AG_MS_.corte_det = det;
  return id;
}
function vozSeguirLeer_(id) {
  var c = CacheService.getScriptCache(), n = Number(c.get(id) || 0); if (!n) return null;
  var ks = []; for (var i = 0; i < n; i++) ks.push(id + '_' + i);
  var v = c.getAll(ks), s = ks.map(function (k) { return v[k] || ''; }).join('');
  c.removeAll(ks.concat([id]));
  try { return JSON.parse(s); } catch (e) { return null; }
}
/* Pedidos que la llamada dejó a medias: se terminan aquí, uno por uno (nunca se repiten: se sacan antes de seguir). */
/* Ahorro · Chat operativo (pedido pc1797266492505, #1701): lo que sigue por detrás usa EXACTAMENTE las herramientas del
   turno que se cortó (o.herr, en su orden y con las de a demanda). La caché de Claude va herramientas → system → mensajes:
   con otra lista el prefijo que la llamada dejó en la caché segundos antes no servía y se reescribía entero (29 000 a
   37 000 tokens por pedido, el 47 % del gasto del chat en una semana). El system ya decía esas mismas herramientas
   («TUS HERRAMIENTAS HOY»). Un pedido guardado antes de este cambio, o si falta alguna herramienta, sigue como antes. */
function vozSeguirHerr_(o) {
  var todas = agHerramientas_(), antes = todas.filter(function (t) { return AGENTE_APP_ || AG_SOLO_APP_.indexOf(t.name) < 0; });
  var nombres = o && Array.isArray(o.herr) ? o.herr : [];
  if (!nombres.length) return antes;
  var por = {}; todas.forEach(function (t) { if (t && t.name) por[t.name] = t; });
  var busca = AG_BUSCA_HERR_.name, demanda = nombres.indexOf(busca) >= 0;
  var out = nombres.map(function (n) { return n === busca ? AG_BUSCA_HERR_ : por[n]; }).filter(Boolean);
  if (out.length !== nombres.length) return antes;
  return !demanda ? out : out.map(function (t) { return t.name && !t.type && AG_NUCLEO_.indexOf(t.name) < 0 ? Object.assign({}, t, { defer_loading: true }) : t; });
}
var SEGUIR_T0_ = 0;   // cuándo empezó la ejecución, si vozSeguirPronto corre dentro de otra (iaColaRetomar)
function vozSeguirPronto() {
  cupoCanal_('Voz');
  try { CacheService.getScriptCache().remove('vsp_disp'); } catch (e) {}   // ya corre: el próximo corte programa otro (parte 5)
  corteReservaGuardar_();   // los últimos cortes a la propiedad: la reserva no se olvida cuando vence la caché (calle.js, Decisión 070)
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'vozSeguirPronto'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  var p = PropertiesService.getScriptProperties(), t0 = SEGUIR_T0_ || Date.now();
  for (var n = 0; n < 4 && Date.now() - t0 < IA_COLA_TOPE_MS_; n++) {   // pasados 3 min no se empieza otro: la ejecución dura como mucho 6
    var it = null;
    var soltar = candadoTomar_(5000, { usuario: true }); if (!soltar) return;
    try {
      var cola = []; try { cola = JSON.parse(p.getProperty('VOZ_SEGUIR') || '[]'); } catch (e) {}
      it = cola.shift(); p.setProperty('VOZ_SEGUIR', JSON.stringify(cola));
    } finally { soltar(); }
    if (!it) return;
    var sigue = iaSigueLeer_().some(function (x) { return x.id === it.id; }); if (sigue) iaSigueEmpieza_(it.id);   // si esta ejecución se corta, se avisa una vez (ia.js). Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md)
    var o = vozSeguirLeer_(it.id), adm = o && adminsOp_().filter(function (a) { return a.email === o.email; })[0];
    if (!adm) continue;
    if (o.orb_pend && o.orb) {   // el anillo que el corte ya no crea dentro de la llamada (guardia 18-dic-2026, Decisión 070)
      try { orbitaEmpieza_(adm.email, o.pedido, 'segundo_plano', '', o.orb, o.tema || '', o.canal || ''); } catch (e) { console.error('orbitaEmpieza_ (pronto): ' + e); }
      try {   // sale de la fila solo este pedido (otro corte puede seguir esperando su turno)
        var cf = CacheService.getScriptCache(), kf = spFilaClave_(adm.email), fl = JSON.parse(cf.get(kf) || '[]') || [];
        fl = (Array.isArray(fl) ? fl : []).filter(function (x) { return x && x.id !== o.orb; });
        if (fl.length) cf.put(kf, JSON.stringify(fl), 600); else cf.remove(kf);
      } catch (e) {}
    }
    if (o.tema_nuevo && !o.tema) {   // el tema que el turno cortado abría (vozSeguirGuardar_, Decisión 070)
      try {
        var tn = temaCrear_(adm, o.tema_nuevo); o.tema = (tn && tn.id) || '';
        if (o.tema && o.orb) orbitaCambiar_(adm.email, function (l) { var x = l.filter(function (y) { return y.id === o.orb; })[0]; if (!x) return false; x.tema = String(o.tema); return true; });
      } catch (e) { console.error('vozSeguirPronto tema: ' + e); }
    }
    var r, tIni = Date.now(), nUsos = 0, cx = { hechas: o.hechas || [], ui: o.ui || null, privado: !!o.privado, parcial: o.parcial || null, retoma: o.retoma ? { desde: o.retoma, tema: o.tema || '', orb: o.orb, visto: tIni } : null, _cfg: null, cfg: function () { if (!this._cfg) this._cfg = epiSnap_(false); return this._cfg; } };
    SP_SALIDA_ = {};   // el resultado sale por spSalida_ (segundoplano.js), no por la cola de Pendientes
    /* Esta ejecución es nueva (un disparador): sin AGENTE_CANAL_ = 'segundo_plano' el bucle no dejaba el resultado en
       Pendientes, y al principal vozSecAvisar_ no le avisa por otro lado: lo que la llamada pasó a segundo plano terminaba
       sin tarjeta, sin notificación y sin la notificación hablada del modo conferencia (Juan, 3-nov-2026). */
    AGENTE_CANAL_ = 'segundo_plano'; AGENTE_TEXTO_ = String(o.pedido || ''); AGENTE_PEDIDO_ = String(o.pedido || ''); AGENTE_CONF_ = !!o.conf;
    SEGUIR_TURNO_ = o.seguir || null;
    ORBITA_ACTUAL_ = o.orb ? { email: adm.email, ids: [o.orb] } : null;   // el paso de cada herramienta va a su anillo (orbita.js)
    /* La guardia de envíos (envioconfirma.js): con las palabras de Juan del turno que se cortó (guardadas al cortar). Un
       pedido guardado antes de este cambio: el de la app con su texto (como antes); el de la llamada, sin sí. */
    envioFondoPoner_([o.juan !== undefined ? o.juan : o.app ? String(o.pedido || '') : '']);
    VOZID_FONDO_VOZ_ = !o.app;   // el turno cortado de la llamada (no el de la app): Voice ID mira (vozid.js). Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md)
    if (o.retoma) {   // se cayó la IA a media tarea (iaRetomaGuardar_, ia.js): los mismos frenos que tenía ese turno. Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md)
      VOZID_FONDO_VOZ_ = !!o.voz;
      var dijo = seguirDijoOtra_(adm, o);
      ENVIO_TARDE_ = o.tarde || (Date.now() - o.retoma > IA_COLA_HORAS_ * 3600000 ? ENVIO_POR_TARDE_ : dijo ? ENVIO_POR_DIJO_ : envioConError_(o.msgs) ? ENVIO_POR_ERROR_ : '');   // su sí era para ese momento
      ENVIO_FONDO_FRENOS_ = o.frenos || [];   // lo que quedó por preguntar en una caída anterior
      seguirRetomaMsgs_(o, dijo); SEGUIR_MIRA_ = { adm: adm, o: o };
    }
    if (o.vid || o.voz === 'cortada') VOZID_FONDO_VOZ_ = 'cortada';
    var callada = false;   // otra caída del mismo turno: ya se le dijo que se sigue
    try {
      AGENTE_APP_ = !!o.app;
      var tools = vozSeguirHerr_(o);   // las mismas del turno cortado: la caché de la llamada sirve (ahorro, #1701)
      var n0 = (o.msgs || []).length;
      r = opAgenteBucle_(adm, o.system + (o.retoma && String(o.system).indexOf(SEGUIR_CANAL_MARCA_) >= 0 ? '' : vozSeguirCanal_(!!o.retoma)), o.msgs, tools, cx, 0, !o.retoma);   // otra caída: la marca ya va una vez
      AGENTE_APP_ = false;
      envioFondoCerrar_(r);   // sin su sí: «¿Lo envío?» en su chat y en su aviso (r.sin_si)
      try { nUsos = (o.msgs || []).slice(n0).reduce(function (n, m) { return n + (m && m.role === 'assistant' && Array.isArray(m.content) ? m.content.filter(function (b) { return b.type === 'tool_use'; }).length : 0); }, 0); } catch (e) {}
      if (typeof spSinMarkdown_ === 'function') r.respuesta = spSinMarkdown_(r.respuesta);   // el chat y la tarjeta sin ** ni --- (25-nov-2026)
      callada = !!(o.retoma && r.sin_cerebro === 'cola');
      if (!callada) opGuardar_(adm, 'alma', o.retoma && !o.voz ? 'hub' : 'llamada', r.respuesta, r.hechas, { esfera: r.esfera, subcategoria: r.subcategoria, tema: o.tema || '' }, '', r.ui || null);   // la esfera del turno (chat.js) y su tema
    } catch (e) { AGENTE_APP_ = false; r = { respuesta: 'No pude terminar lo que me pediste' + (o.retoma ? '' : ' en la llamada') + ': ' + String(e).slice(0, 150) + '. ¿Lo intentamos de nuevo?', hechas: [], fallo: String(e).slice(0, 150) }; }
    finally { AGENTE_CANAL_ = ''; AGENTE_TEXTO_ = ''; AGENTE_PEDIDO_ = ''; AGENTE_CONF_ = false; ORBITA_ACTUAL_ = null; SEGUIR_MIRA_ = null; if (ENVIO_FONDO_ || ENVIO_TARDE_) envioFondoCerrar_(r); }
    r.privado = !!(r.privado || cx.privado);   // lo de sus tarjetas: el aviso sale sin montos ni dígitos (spSalida_), también si falló
    if (callada) {   // el anillo se quita: mientras espera, el pedido en curso lo da la cola (iaColaEsperan_, ia.js)
      orbitaCambiar_(adm.email, function (l) { for (var i = l.length - 1; i >= 0; i--) if (l[i].id === o.orb) l.splice(i, 1); });
      SP_SALIDA_ = null; iaSigueQuitar_(it.id); continue;
    }
    /* Una sola salida (segundoplano.js): anillo, tema, la tarjeta y su notificación, que no se pierde; con su traza. */
    try { spSalida_(adm, { pedido: o.pedido, r: r, conf: !!o.conf, conv: o.conv || '', orbs: [o.orb], tema: o.tema || '', tel: (adm.tels || [])[0] ? normTel_(adm.tels[0]) : '', id: r && r.sin_cerebro === 'cola' ? '' : it.id, t_guardado: o.t_guardado || it.t, t_inicio: tIni, herramientas: nUsos, sin_si: r && r.sin_si }); if (sigue) iaSigueQuitar_(it.id); }
    catch (e) { console.error('spSalida_: ' + (e.stack || e)); }
    finally { SP_SALIDA_ = null; }
  }
  try { if (JSON.parse(p.getProperty('VOZ_SEGUIR') || '[]').length) ScriptApp.newTrigger('vozSeguirPronto').timeBased().after(5000).create(); } catch (e) { console.error('vozSeguirPronto sigue: ' + e); }   // lo que falta, en otra ejecución
}
/* Lo que la persona escribió en su chat después de este pedido (o de la última vez que se miró), por cualquier canal: ['…'], o null si
   nada. Si no se puede leer, cuenta como que sí dijo algo. Decisión 183 (docs/decisiones/183-retoma-donde-quedo.md) */
var SEGUIR_MIRA_ = null;   // { adm, o } mientras corre algo que esperó a la IA: complAntes_ (complementos.js) vuelve a mirar antes de cada acción
function seguirDijoOtra_(adm, o) {
  try {
    var ped = String(o.pedido || '').trim(), es = function (x) { var t = String(x.texto || '').replace(/ \(en segundo plano\)$/, '').trim(); return !!t && ped.slice(-t.length) === t; };
    var yo = opFilas_(adm.email, 60).filter(function (x) { return x.de === 'yo'; }), t = function (x) { return new Date(x.ts).getTime(); }, i = -1;
    if (!o.visto) yo.forEach(function (x, n) { if (es(x) && t(x) <= o.t_guardado) i = n; });
    var l = (i >= 0 ? yo.slice(i + 1) : yo.filter(function (x) { return t(x) > (o.visto || o.t_guardado); })).filter(function (x) { return !es(x); });
    return l.length ? l.slice(-3).map(function (x) { return String(x.texto).slice(0, 300); }) : null;
  } catch (e) { console.error('seguirDijoOtra_: ' + e); return []; }
}
/* El turno que se retoma tras una caída de la IA: sin el razonamiento guardado (atado al system de antes: por Google daría un 400
   que la escalera no deja ver) y con la hora de ahora, que la del system es la de cuando se cayó. */
function seguirRetomaMsgs_(o, dijo) {
  o.msgs = sinRazonar_(o.msgs) || o.msgs;
  var ul = o.msgs[o.msgs.length - 1];
  if (ul && ul.role === 'user' && Array.isArray(ul.content)) ul.content.push({ type: 'text', text: '(Sistema: tu inteligencia se cayó a media tarea el ' + iaLimiteFecha_(o.retoma) + ' y ya volvió; ahora es el ' + iaLimiteFecha_(Date.now()) + ', hora de Guatemala. Todo lo que tiene resultado arriba YA se hizo: no lo repitas, tampoco si salió con error y no es seguro que no se hizo. Haz solo lo que falta. Si ya pasó su momento, no lo hagas: dilo y pregunta.)' +
    (dijo && dijo.length ? '\n(Mientras tanto, la misma persona escribió esto en su chat; si cambia o cancela este pedido, hazle caso: «' + dijo.join('» · «') + '».)' : '') });
}
var SEGUIR_CANAL_MARCA_ = '\n\nCAMBIO DE CANAL: ';
/* chat: lo que se cayó con la IA (Decisión 183), no una llamada que tardaba. */
function vozSeguirCanal_(chat) {
  return SEGUIR_CANAL_MARCA_ + (chat ? 'sigues por detrás algo que dejaste a medias (tu inteligencia dejó de responder y le dijiste que lo seguías al volver). ' : 'la llamada ya terminó (tardaba demasiado y le dijiste que lo seguías por detrás). ') + 'Termina el pedido y escribe tu respuesta final completa y ordenada (líneas con ·, sin markdown: nada de **, # ni ---): le llega tal cual a él por escrito y su primera frase se le dice al oído. ' +
    'Si te pidió que le mandes información, tu respuesta ES ese envío: no uses herramientas para escribirle. Si algo no se pudo, dilo claro.';
}
