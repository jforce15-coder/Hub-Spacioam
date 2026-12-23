/* ═══ A UN SOCIO SIEMPRE SE LE CONTESTA (Juan, 8-dic-2026) ═══════════════════════════════════════════════════════════
   «Siempre le contestamos a los socios. Si hay algo que no esté claro, que no sepas o que necesite autorización, infórmale
   al socio. Pregúntame a mí y luego vuelves con el socio con la respuesta.»
   Por qué: el 7-dic un socio pidió por WhatsApp subir el precio de sus apartamentos. Alma le contestó «eso lo reviso con
   Juan», pero que Juan lo viera dependía de que el router marcara «pedido» y de una tarjeta que, si ya había otra abierta,
   no sumaba lo nuevo. Y nada aseguraba la vuelta al socio después de la respuesta de Juan. Ahora todo pasa por aquí:
   (a) Siempre hay respuesta: si el redactor no escribe nada o el control de calidad retiene el borrador, sale una frase
       fija (socioRespuestaMinima_). Con un socio nunca queda «sin respuesta: nada nuevo que agregar».
   (b) Lo que Alma no sabe, no está claro o necesita autorización se lo dice al socio: «lo consulto con Juan y te escribo
       por aquí» (la regla del turno, socioReglaTurno_, y la frase fija si hace falta).
   (c) La pregunta llega a Juan en UNA sola función, socioConsultaJuan_: el tema del socio (temas.js) en «espera: juan» y
       una tarjeta en el Centro de mando con lo que escribió el socio y la pregunta clara. Si la tarjeta ya está abierta,
       lo nuevo se le suma. socioConsultaAsegurar_ la llama ANTES de que salga la respuesta al socio: si el texto dice que
       lo consulta con Juan (SOCIO_CONSULTA_RX_), si el redactor dejó [[CONSULTA_JUAN: …]] o si el router vio un pedido
       que compromete fechas, costos o cambios. Así ningún «lo reviso con Juan» sale sin su tarjeta.
   (d) La vuelta: Juan responde la tarjeta → socioJuanRespondio_ deja el tema en «espera: alma» con lo que dijo. Cuando
       Alma le escribe al socio (escribir_a_equipo), socioRespuestaEntregada_ cierra el tema y sus tarjetas. Si en
       SOCIO_DEUDA_H_ horas nadie le escribió, socioDeudasRevisar_ le vuelve a poner la tarjeta a Juan.
   Decisión 017 (docs/decisiones/017-socios-siempre-respuesta.md). */

/* El texto le dice al socio que algo depende de Juan (o del equipo): consultarlo, revisarlo, su autorización, o «te
   confirmo en cuanto…». Lo que Alma solo informa («Juan confirmó el pago», «te aviso que el técnico llega») no cuenta. */
var SOCIO_CONSULTA_RX_ = new RegExp([
  '\\b(consult|revis|confirm|valid|pregunt|coment|platic|habl|ve[oa]|vemos|defin|coordin)[a-záéíóúñ]*\\s+(esto\\s+|eso\\s+|lo\\s+|todo\\s+)?(con|a)\\s+(juan|el equipo|nuestro equipo)\\b',
  '\\bjuan\\s+(lo |la |los |las |te |le |nos )?(tiene que |debe |necesita |va a |tendr[aá] que )?(autoriz|aprob|aprueb|decid|confirm|revis|defin)(a|e|an|en|ar|arlo|arla|ará|arán|ir|irlo|irá)?(?=[\\s.,;:!?)]|$)',
  '\\b(autoriz|aprob|decid|defin)[a-z]*\\s+juan\\b',
  '\\b(autorizaci[oó]n|aprobaci[oó]n|visto bueno|el ok)\\s+de\\s+(juan|el equipo)\\b',
  '\\b(check|confirm|review)\\w*\\s+(it\\s+|this\\s+|that\\s+)?with\\s+(juan|the team)\\b',
  '\\bte\\s+(confirmo|aviso|respondo)\\b(?!\\s+que)[^.!?\\n]{0,40}(en cuanto|apenas|cuando (sepa|tenga|me confirme))'
].join('|'), 'i');
var SOCIO_DEUDA_H_ = 2;          // Juan ya respondió y nadie le escribió al socio en 2 h: la tarjeta vuelve
var SOCIO_DEUDA_MIN_ = 30;       // la revisión corre a lo mucho cada 30 min (sin IA, solo la hoja de temas)
var SOCIO_CERRADOS_ = {};        // temas de socio cerrados en esta ejecución al contestarle: el cierre del turno no los reabre
function socioCerradoEnTurno_(id) { return !!SOCIO_CERRADOS_[String(id || '')]; }

/* La regla del turno para el redactor con un socio (clasificar_, ruta socio). rt.pedido: el router vio que compromete
   fechas, costos o cambios; entonces la consulta a Juan va sí o sí (socioConsultaAsegurar_ lo lee de ctx.socioPedido). */
function socioReglaTurno_(ctx, rt) {
  ctx.socioPedido = !!(rt && rt.pedido);
  return 'REGLA DE JUAN CON LOS SOCIOS (8-dic-2026; prevalece sobre todo lo anterior): a un socio SIEMPRE se le contesta; con un socio nunca devuelvas SIN_RESPUESTA. ' +
    'Si algo no está claro, no lo sabes o necesita la autorización de Juan (precios, fechas, costos, cambios, contrato, dinero), no lo inventes ni lo confirmes: ' +
    'dile al socio, con calma, que lo consultas con Juan y que le vuelves a escribir por aquí con su respuesta. En ese caso agrega al final, en una línea aparte, ' +
    '[[CONSULTA_JUAN: la pregunta para Juan, clara y completa: qué pide el socio, de qué apartamento y qué tiene que decidir Juan]] (el sistema la quita y se la ' +
    'deja a Juan en el Centro de mando; el socio no la ve). Lo que sí sabes (información), contéstalo.' +
    (ctx.socioPedido ? '\nPEDIDO DEL SOCIO: lo que pide compromete fechas, costos o cambios. No lo confirmes ni prometas: consúltalo con Juan como dice la regla.' : '');
}

/* Quita la marca [[CONSULTA_JUAN: …]] del borrador y devuelve la pregunta para Juan ('' si no la hay). */
function socioConsultaExtraer_(texto) {
  var s = String(texto || ''), m = /\[\[\s*CONSULTA_JUAN\s*:\s*([\s\S]*?)\]\]/i.exec(s);
  return { texto: s.replace(/\n?\s*\[\[\s*CONSULTA_JUAN\s*:[\s\S]*?\]\]\s*/ig, '\n').replace(/\n{3,}/g, '\n\n').trim(), pregunta: m ? m[1].replace(/\s+/g, ' ').trim().slice(0, 600) : '' };
}

/* El número del socio de una conversación de WhatsApp («wa:502…») o de su campo wa. */
function socioWaDe_(c) {
  var id = String((c && (c.resId || c.conv_id)) || '');
  return id.indexOf('wa:') === 0 ? normTel_(id.slice(3)) : normTel_((c && c.wa) || '');
}

/* (c) La ÚNICA función que le pregunta algo a Juan de parte de un socio.
   o: { texto: lo que escribió el socio, pregunta: la pregunta clara (opcional), nombre, apto, detalle } → id del tema ('' si
   no hay principal). Un solo tema «socio» vivo por número y una sola tarjeta abierta por tema: lo nuevo se le suma. */
function socioConsultaJuan_(wa, o) {
  o = o || {}; wa = normTel_(wa); if (!wa) return '';
  var jefe = chatPrincipal_(); if (!jefe) return '';
  var s = null; try { s = socioSeguro_(wa); } catch (e) {}
  var apto = temaApto_((s && s.propiedad) || o.apto || ''), nombre = String((s && s.nombre) || o.nombre || '').trim();
  if (/^[+\d]/.test(nombre)) nombre = '';
  var texto = String(o.texto || '').replace(/\s+/g, ' ').trim(), pregunta = String(o.pregunta || '').replace(/\s+/g, ' ').trim();
  if (!texto && !pregunta) return '';
  TEMA_MEMO_ = null;
  var id = temaPorTel_(wa, jefe.email, { tipo: 'socio', vivos: true }), t = id ? temaLeer_(id) : null;
  if (!t) t = temaCrear_(jefe, { tipo: 'socio', titulo: apto ? apto + ' · socio' : 'Pedido de socio', apartamento: apto, personas: [{ n: nombre, t: wa }], origen: 'socio', origen_id: wa });
  var items = []; if (texto) items.push({ d: 'socio', t: texto }); if (pregunta) items.push({ d: 'alma', t: 'Pregunta para Juan: ' + pregunta });
  temaHiloSumar_(t, items);
  t.ultimo_paso = (pregunta ? 'Pregunta para Juan: ' + pregunta : 'El socio pidió: ' + texto).slice(0, 200); t.espera = 'juan'; t.actualizado = Date.now();
  temaGuardar_(t);
  try { temaMarcarWA_({ wa: wa }, t.id); } catch (e) { console.error('temaMarcarWA_: ' + e); }
  var abierta = null; try { abierta = pendFilas_().filter(function (x) { return String(x.tema_id) === t.id && String(x.estado) === 'abierto'; }).pop() || null; } catch (e) {}
  if (abierta) { try { socioTarjetaSumar_(abierta, texto, pregunta); } catch (e) { console.error('socioTarjetaSumar_: ' + e); } return t.id; }
  var quien = (nombre || 'Un socio') + (apto ? ' (socio de ' + apto + ')' : ''), de = apto ? 'El socio de ' + apto : 'Un socio';
  var cuerpo = quien + ' escribió:\n«' + (texto || '(sin texto)').slice(0, 800) + '»' + (pregunta ? '\n\nMi pregunta: ' + pregunta : '') + (o.detalle ? '\n\n' + String(o.detalle).slice(0, 600) : '') +
    '\n\nYa le dije que lo consulto contigo y que le vuelvo a escribir por aquí. Dime qué le respondo.';
  var hecho = false;
  try {
    hecho = pendAvisar_(jefe, cuerpo, { origen: 'socio', tema: t.id, push: true,
      clasif: { tipo: 'atencion', area: 'proposito', proyecto: 'Socios', titulo: tituloCorto_(de + ' espera tu respuesta', 100), resumen: (pregunta || texto).slice(0, 200),
        aviso: de + ' espera una respuesta que depende de ti: ' + (pregunta || texto).slice(0, 160), importancia: 2, acciones: [] } });
  } catch (e) { console.error('socioConsultaJuan_ tarjeta: ' + e); }
  /* Sin la tarjeta (la hoja no se pudo escribir), la pregunta igual llega a Juan. */
  if (!hecho) { try { notificar_(CFG.WHATSAPP_JUAN, 'ALMA · un socio espera tu respuesta', cuerpo, 'wa:' + wa); } catch (e) { console.error('socioConsultaJuan_ aviso: ' + e); } }
  return t.id;
}
/* La tarjeta ya abierta de ese socio: lo nuevo se le suma (antes se quedaba solo en el tema y Juan no lo veía). */
function socioTarjetaSumar_(x, texto, pregunta) {
  var det = String(x.detalle || ''), clave = String(texto || pregunta || '').slice(0, 80);
  if (clave && det.indexOf(clave) >= 0) return false;
  var mas = '\n\nDespués también escribió: «' + String(texto || '').slice(0, 600) + '»' + (pregunta ? '\nMi pregunta: ' + pregunta : '');
  var sh = hojaPend_();
  sh.getRange(x.fila, PEND_CAB_.indexOf('detalle') + 1).setValue(celdaTexto_(det.slice(0, Math.max(0, 4000 - mas.length)) + mas));
  sh.getRange(x.fila, PEND_CAB_.indexOf('resumen') + 1).setValue(celdaTexto_((String(x.resumen || '') + ' · También: ' + (pregunta || texto)).slice(0, 300)));
  try { pcSucio_(); } catch (e) {}
  return true;
}

/* (c) Antes de que salga la respuesta al socio (enviarPendiente_): si depende de Juan, su tarjeta existe primero.
   d: el turno compacto (ruta, resId, texto, huesped, consultaJuan, socioPedido). Devuelve el id del tema o ''. */
function socioConsultaAsegurar_(d, texto) {
  d = d || {}; if (d.ruta !== 'socio') return '';
  var wa = socioWaDe_(d); if (!wa) return '';
  if (!d.consultaJuan && !d.socioPedido && !SOCIO_CONSULTA_RX_.test(String(texto || ''))) return '';
  var id = socioConsultaJuan_(wa, { texto: d.texto, pregunta: d.consultaJuan || '', nombre: d.huesped });
  d.socioTema = id;
  return id;
}

/* (a) La frase fija cuando no hay un borrador que pueda salir. consulta: true → «lo consulto con Juan» (la tarjeta la pone
   socioConsultaAsegurar_); si no, un acuse cálido. Sin datos inventados: no dice nada que no sepa. */
function socioRespuestaMinima_(c, consulta) {
  c = c || {};
  var n = String(c.huesped || '').replace(/\(.*?\)/g, '').trim().split(/\s+/)[0], nom = /^[+\d]/.test(n) ? '' : n;
  var en = idiomaDe_(String(c.ultimoGuestTexto || c.texto || '')) === 'en';
  if (consulta) return en ? 'Thank you' + (nom ? ', ' + nom : '') + '. I will check this with Juan and get back to you here with his answer.'
    : 'Gracias' + (nom ? ', ' + nom : '') + '. Lo consulto con Juan y te escribo por aquí con su respuesta.';
  return en ? 'Thank you' + (nom ? ', ' + nom : '') + '! I am here for anything you need.' : '¡Gracias' + (nom ? ', ' + nom : '') + '! Aquí estoy para lo que necesites.';
}
/* (a) En la cola (procesarTurno_), con la ruta socio: nunca silencio ni borrador retenido sin respuesta.
   red: lo que dejó redactarVerificado_ ({ texto, ok, silencio, problema }). Devuelve el red que sale. */
function socioNuncaSinRespuesta_(ctx, red) {
  red = red || {};
  if (red.silencio || !String(red.texto || '').trim()) {
    var t2 = ''; try { t2 = redactar_(ctx, 'Es un SOCIO: a un socio siempre se le contesta (regla de Juan, 8-dic-2026). Está PROHIBIDO devolver SIN_RESPUESTA: escribe una respuesta breve y cálida a lo que dijo, lista para enviar.'); } catch (e) { console.error('socioNuncaSinRespuesta_: ' + e); }
    if (textoEnviable_(t2) && !ctx.pidioSilencio) {   // pasa por la misma revisión; si no la pasa, sigue abajo. Decisión 177 (docs/decisiones/177-sin-revision-no-sale.md)
      var rv = revisado_(ctx, t2);
      return rv.ok ? { texto: t2, ok: true, problema: 'socio: no se queda sin respuesta' } : socioNuncaSinRespuesta_(ctx, rv);
    }
    ctx.pidioSilencio = false;
    return { texto: socioRespuestaMinima_(ctx, !!(ctx.consultaJuan || ctx.socioPedido)), ok: true, problema: 'socio: frase fija (el redactor no dejó respuesta)' };
  }
  if (!red.ok) {
    /* El revisor no contestó y quedan intentos: vuelve a la cola, como con un huésped (sinRevision_, Código.js). La frase fija, solo
       en el último; y a un simple «gracias», el acuse, sin molestar a Juan. Decisión 177 (docs/decisiones/177-sin-revision-no-sale.md). */
    if (red.sinRevision && ctx.modo === 'AUTO' && !ctx.ultimoIntento) return red;
    if (!ctx.consultaJuan && !ctx.socioPedido && !(ctx.fotos || []).length && typeof chicoInocente_ === 'function' && chicoInocente_(String(ctx.texto || '').split('\n').filter(function (x) { return x.trim(); })))
      return { texto: socioRespuestaMinima_(ctx, false), ok: true, problema: 'socio: acuse fijo (QA: ' + String(red.problema || '').slice(0, 120) + ')' };
    /* El borrador no pasó el control de calidad: sale la frase fija y la pregunta va a Juan con el borrador. */
    ctx.consultaJuan = (ctx.consultaJuan ? ctx.consultaJuan + ' · ' : '') + '¿Qué le respondo? Mi borrador no pasó el control de calidad (' + String(red.problema || 'revisar').slice(0, 160) + '): «' + String(red.texto || '').replace(/\s+/g, ' ').slice(0, 400) + '»';
    return { texto: socioRespuestaMinima_(ctx, true), ok: true, problema: 'socio: frase fija y consulta a Juan (QA: ' + String(red.problema || '').slice(0, 120) + ')' };
  }
  return red;
}

/* (d) Juan respondió la tarjeta de un socio (pendResponder_): el tema queda esperando que Alma le conteste al socio. */
function socioJuanRespondio_(temaId, texto) {
  TEMA_MEMO_ = null;
  var t = temaLeer_(temaId); if (!t || t.tipo !== 'socio' || t.estado !== 'abierto') return false;
  temaHiloSumar_(t, [{ d: 'juan', t: String(texto || '') }]);
  t.espera = 'alma'; t.ultimo_paso = ('Juan respondió: ' + String(texto || '').replace(/\s+/g, ' ').slice(0, 150) + ' · falta contestarle al socio').slice(0, 200); t.actualizado = Date.now();
  temaGuardar_(t);
  return true;
}
/* (d) Alma le escribió al socio (escribir_a_equipo): si era la vuelta con la respuesta de Juan (el tema espera a Alma, o
   el turno es de ese tema), el tema se cierra con lo que se le dijo y sus tarjetas abiertas también. Devuelve cuántos. */
function socioRespuestaEntregada_(tel, texto) {
  var k = fin8_(tel); if (!k) return 0;
  TEMA_MEMO_ = null;
  var act = (typeof TEMA_ACT_ !== 'undefined' && TEMA_ACT_ && TEMA_ACT_.id) || '', n = 0;
  temaFilas_().forEach(function (t) {
    if (t.tipo !== 'socio' || t.estado !== 'abierto' || !(t.personas || []).some(function (p) { return fin8_(p.t) === k; })) return;
    if (t.espera !== 'alma' && t.id !== act) return;
    var dicho = String(texto || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    temaHiloSumar_(t, [{ d: 'alma', t: 'Le escribí al socio: ' + dicho }]);
    temaCerrar_(t, 'Le respondí al socio: ' + dicho);
    SOCIO_CERRADOS_[t.id] = 1;
    try { pendFilas_().forEach(function (x) { if (String(x.tema_id) === t.id && String(x.estado) === 'abierto') pendCerrarCon_(x, 'resuelto', 'Alma le respondió al socio'); }); } catch (e) { console.error('socioRespuestaEntregada_ tarjetas: ' + e); }
    try { pcSucio_(); } catch (e) {}
    n++;
  });
  return n;
}
/* (d) Juan ya respondió y en SOCIO_DEUDA_H_ horas nadie le escribió al socio: la tarjeta vuelve con lo que pidió el socio y
   lo que dijo Juan (una vez; el tema queda otra vez esperando a Juan). Sin IA: solo la hoja de temas. */
function socioDeudasRevisar_() {
  var P = PropertiesService.getScriptProperties(), ahora = Date.now();
  if (ahora - Number(P.getProperty('SOCIO_DEUDAS_TS') || 0) < SOCIO_DEUDA_MIN_ * 60000) return 0;
  P.setProperty('SOCIO_DEUDAS_TS', String(ahora));
  var jefe = chatPrincipal_(); if (!jefe) return 0;
  TEMA_MEMO_ = null;
  var n = 0;
  temaFilas_().forEach(function (t) {
    /* «respuesta»: Alma le preguntó a Juan algo más («¿se lo mando así?») y él no contestó. */
    if (t.tipo !== 'socio' || t.estado !== 'abierto' || (t.espera !== 'alma' && t.espera !== 'respuesta')) return;
    var edad = ahora - Number(t.actualizado || 0); if (edad < SOCIO_DEUDA_H_ * 3600000 || edad > 7 * 86400000) return;
    var h = temaHilo_(t); if (t.espera === 'respuesta' && !h.some(function (x) { return x.d === 'juan'; })) return;
    var juan = h.filter(function (x) { return x.d === 'juan'; }).pop(), socio = h.filter(function (x) { return x.d === 'socio'; }).pop();
    var a = temaApto_(t.apartamento), de = a ? 'El socio de ' + a : 'Un socio';
    pendAvisar_(jefe, de + ' sigue esperando: me respondiste, pero todavía no le he escrito.' + (socio ? '\n\nLo que pidió: «' + socio.t + '»' : '') + (juan ? '\nLo que me dijiste: «' + juan.t + '»' : '') +
      '\n\nDime «mándaselo» (o cámbialo) y se lo escribo.', { origen: 'socio', tema: t.id, push: true,
      clasif: { tipo: 'atencion', area: 'proposito', proyecto: 'Socios', titulo: tituloCorto_('Falta contestarle al ' + (a ? 'socio de ' + a : 'socio'), 100), resumen: 'Ya respondiste; falta escribirle al socio.',
        aviso: de + ' todavía no tiene tu respuesta: me la diste, pero no le he escrito.', importancia: 2, acciones: [] } });
    t.espera = 'juan'; t.ultimo_paso = 'Le recordé a Juan: falta contestarle al socio'; t.actualizado = ahora;
    temaGuardar_(t); n++;
  });
  return n;
}
