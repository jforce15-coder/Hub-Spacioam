/* Spacio AM · Cliente del hub para ALMA (asistente nocturno de huéspedes).
   Hoja de ALMA: ALMA_CONTROL · ALMA_COLA · ALMA_LOG · ALMA_INSTRUCCIONES
   Lectura: gviz CSV directo de la hoja. Escritura y IA: el Apps Script de ALMA
   (alma-hub-api.gs) vía POST text/plain {hub:1, action, token, ...}.        */
(function (global) {
  var CFG = {
    sheetId: '1K8_MUCmJ4_Ks4DMKLSCbua1qC7X6QuilRaMvCquZ7kk',
    url: 'https://script.google.com/macros/s/AKfycbycTV0MsPWym02-ZcbpBBtwg9-WLw8dK9SAEDBslPd_9mgmizPQJS4-B_Q4uEkTWFqQ/exec',   // URL /exec del Apps Script de ALMA
    webappSheetId: '12TF-FO6vld2VkzDr9YlUnHlNjh4d1u9Ss6qWz3F3KeQ',   // hoja de hola.spacioam.com (solo lectura: Reservas)
    token: 'SpacioAM2026!'
  };
  function parseCsv(text) {
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  /* ALMA_CONTROL se lee por POSICIÓN (A = clave, B = valor): una cabecera dañada no puede "apagar" nada.
     Celdas con varias líneas (filas fusionadas) se desarman línea por línea. */
  function readControl() {
    var u = 'https://docs.google.com/spreadsheets/d/' + CFG.sheetId + '/gviz/tq?tqx=out:csv&sheet=ALMA_CONTROL&_=' + Date.now();
    return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
      var out = [], vistos = {};
      parseCsv(t).forEach(function (r, fi) {
        /* Celda fusionada: gviz entrega "CLAVE TOGGLE MODO HORARIO" / "valor ON AUTO OFF" (separado por espacios o saltos). Las claves nunca llevan espacios. */
        var ka = String(r[0] || '').trim().split(/\s+/), vb = String(r[1] || '').trim().split(/\s+/);
        ka.forEach(function (k, i) {
          var K = k.trim().toUpperCase(); if (!K || K === 'CLAVE') return;
          var v = ka.length === 1 ? String(r[1] || '').trim() : (vb[i] != null ? vb[i] : '').trim();
          if (/^VALOR$/i.test(v)) v = '';
          if (vistos[K] && !v) return;
          vistos[K] = 1; out.push({ _fila: fi + 1, clave: K, valor: v });
        });
      });
      return out;
    });
  }
  function readTab(name, sheetId) {
    var u = 'https://docs.google.com/spreadsheets/d/' + (sheetId || CFG.sheetId) + '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(name) + '&_=' + Date.now();
    return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
      var rows = parseCsv(t).filter(function (r) { return r.some(function (c) { return c && c.trim(); }); });
      if (!rows.length) return [];
      var head = rows[0].map(function (h) { return String(h || '').trim().toLowerCase(); });
      return rows.slice(1).map(function (r, i) {
        var o = { _fila: i + 2 };
        head.forEach(function (k, j) { o[k] = r[j] == null ? '' : r[j]; });
        return o;
      });
    });
  }
  /* Cada llamada tiene tiempo máximo: en iPhone una petición cortada al pasar a segundo plano nunca responde
     y dejaba el hub sin actualizar hasta cerrarlo. */
  var LENTAS = { mapasImplementar: 1, inicio: 1, pruebaTerminar: 1, pruebaNota: 1, bandeja: 1, cola: 1, redactarHub: 1, ajustarBorrador: 1, apelacionReview: 1, respuestaReview: 1, reviewHuesped: 1, guestReview: 1, enviarReview: 1, publicarRespuesta: 1, proponerMejora: 1, responder: 1, hilo: 1, reservaInfo: 1, probarPush: 1, opEnviar: 1, uiAccion: 1, opHilo: 1, opLista: 1, almaFoto: 1, almaArchivo: 1, areas: 1, fotosContacto: 1, agentes: 1, dictar: 1, mejorarCampo: 1, adjunto: 1 };
  var SALEN = { responder: 1, responderWa: 1 };
  /* Google a veces no logra leer el código del Hub y responde su página de error («reading from storage», DEADLINE_EXCEEDED)
     sin correr nada (8-dic-2026: 1 de cada 6 pedidos). Como el pedido no llegó a correr, se repite una sola vez, también si
     envía un mensaje. Cualquier otra falla no se repite: pudo haber corrido. */
  var GOOGLE_NO_CARGO = /DEADLINE_EXCEEDED|error occurred while reading from storage/;
  function call(action, payload, intento) {
    if (!CFG.url) return Promise.resolve({ ok: false, error: 'no_url' });
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    /* Rehacer un mapa entero (mapasAjustar) escribe todo el mapa de nuevo: puede pasar del minuto. Una nota de voz larga
       (pruebaNota: hasta 10 min de audio) sube, se guarda en Drive y se pasa a texto: también (Juan, 7-dic-2026). */
    var reloj = setTimeout(function () { if (ctl) ctl.abort(); }, action === 'mapasAjustar' || action === 'pruebaNota' ? 150000 : LENTAS[action] ? 60000 : 25000);
    /* Enviar un mensaje: keepalive hace que el pedido termine de salir aunque se cierre la pestaña o se cambie de app;
       el servidor lo envía igual y avisa a quien lo escribió si no salió (apps-script/envio.js). */
    var seguir = SALEN[action] === 1;
    return fetch(CFG.url, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, cache: 'no-store', keepalive: seguir, signal: ctl ? ctl.signal : undefined,
      body: JSON.stringify(Object.assign({ hub: 1, action: action, token: CFG.token, session: global.SAAuth && SAAuth.session ? SAAuth.session() : null }, payload || {}))
    }).then(function (r) {
      return r.text().then(function (t) {
        if (GOOGLE_NO_CARGO.test(t)) return { ok: false, error: 'google_no_cargo' };
        if (!r.ok) return { ok: false, error: 'HTTP ' + r.status };
        try { return JSON.parse(t); } catch (x) { return { ok: false, error: 'respuesta inválida del Apps Script' }; }
      });
    })
      .then(function (j) {
        clearTimeout(reloj);
        if (j && j.error === 'google_no_cargo' && !intento) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return call(action, payload, 1); });
        if (global.SAAuth && SAAuth.checkResponse) SAAuth.checkResponse(j); return j;
      })
      .catch(function (e) { clearTimeout(reloj); return { ok: false, error: e && e.name === 'AbortError' ? 'timeout' : 'red', detail: String(e) }; });
  }

  global.ALMA = {
    SHEET: CFG.sheetId,
    configure: function (url, token) { CFG.url = url; if (token) CFG.token = token; },
    hasApi: function () { return !!CFG.url; },
    /* Para la voz nativa de la app (Alma con el teléfono bloqueado): a dónde y con qué llave pedir la ficha. */
    destino: function () { return { url: CFG.url, token: CFG.token }; },
    /* Solo lo vivo (cola, log reciente, bandeja) desde el Apps Script: lo que cambia minuto a minuto. */
    probarPush: function (email) { return call('probarPush', { email: email }); },
    pushLog: function (horas) { return call('pushLog', { horas: horas || 48 }); },
    readLive: function (horas, hash) { return CFG.url ? call('cola', { horas: horas || 48, hash: hash || '' }) : Promise.resolve(null); },
    readAll: function () {
      /* gviz devuelve la PRIMERA pestaña si el nombre no existe: se valida una columna esperada. */
      var opc = function (t, id, col) { return readTab(t, id).then(function (rows) { return rows.length && !(col in rows[0]) ? [] : rows; }).catch(function () { return []; }); };
      return Promise.all([readControl()].concat(['ALMA_COLA', 'ALMA_LOG', 'ALMA_INSTRUCCIONES'].map(function (t) { return readTab(t); }))
        .concat([opc('Reservas', CFG.webappSheetId, 'code'), opc('ALMA_AUTOMEJORA', null, 'borrador_ia'), opc('ALMA_CONOCIMIENTO', null, 'tema'), opc('PropiedadesInfo', CFG.webappSheetId, 'property_name'), opc('ALMA_CORREOS', null, 'asunto'), opc('ALMA_RESUELTAS', null, 'res_key'), opc('ALMA_ESCALAMIENTO', null, 'email')])
        )
        /* Lo vivo (cola/log/bandeja) lo trae readLive en paralelo: el hub no espera al Apps Script para pintar. */
        .then(function (r) { return { control: r[0], cola: r[1], log: r[2], instrucciones: r[3], reservas: r[4], automejora: r[5], conocimiento: r[6], propiedades: r[7], correos: r[8], resueltas: r[9], escalamiento: r[10] }; });
    },
    setControl: function (valores) { return call('setControl', { valores: valores }); },
    /* claudio: esta voz sabe pasar a Claudio (alma-voz.js): el Hub se lo permite a Alma solo con el principal (#550). */
    vozWeb: function (ligero) { return call('vozWeb', ligero ? { ligero: 1, claudio: 1 } : { claudio: 1 }); },
    /* Hablar con Claudio: su conversación (URL firmada y ficha), solo el administrador principal (claudio.js). */
    vozClaudio: function (motivo) { return call('vozClaudio', { motivo: motivo || '' }); },
    /* Panel de Claudio: la lista de trabajos o el del que se habla en esta conversación de Claudio (claudiopanel.js). */
    vozClaudioPanel: function (convId) { return call('vozClaudioPanel', { conv_id: convId || '' }); },
    /* Solo la URL firmada de la voz (el agente pide autenticación): la app web la pide por adelantado (alma-voz.js). */
    vozFirma: function () { return call('vozFirma', {}); },
    vozWebVincular: function (convId) { return call('vozWebVincular', { conv_id: convId }); },
    setEscalamiento: function (lista) { return call('setEscalamiento', { lista: lista }); },
    setPrompt: function (clave, prompt, nota, meta) { return call('setPrompt', { clave: clave, prompt: prompt, nota: nota, meta: meta || null }); },
    mejoras: function () { return call('mejoras', {}); },
    acciones: function () { return call('acciones', {}); },
    accionHecha: function (id) { return call('accionHecha', { id: id }); },
    /* app de Alma: las 6 áreas de vida (Propósito, Relaciones…) con sus proyectos y conversaciones */
    areas: function () { return call('areas', {}); },
    /* El inicio en UNA llamada (apps-script/inicio.js): { pend, noti, areas }. o = { areas: 'resumen' | 'todo', vp, vn, va } (las huellas que ya tiene) */
    inicio: function (o) { return call('inicio', o || {}); },
    areaMover: function (clave, area) { return call('areaMover', { clave: clave, area: area }); },
    /* La foto del contacto sin reserva (#567 T4, fotoscontacto.js): { que: 'ver', claves } · { que: 'faltan' } · { que: 'subir', origen, fotos } · { que: 'quitar', tel } */
    fotosContacto: function (b) { return call('fotosContacto', b || {}); },
    /* app de Alma: el equipo de agentes detrás de Alma (agentes.js) */
    agentes: function (b) { return call('agentes', b || {}); },
    correos: function (b) { return call('correos', b || {}); },
    /* Bandeja unificada (#888, bandejaunica.js): { op: 'lista' | 'hilo' | 'responder' | 'decision' | 'unir' | 'separar' | 'carpeta' | 'posponer' | 'resolver' | 'nota', … } */
    bandeja: function (b) { return call('bandeja', b || {}); },
    usoIA: function (dias) { return call('usoIA', { dias: dias || 30 }); },
    usoMensual: function (mes) { return call('usoMensual', { mes: mes || '' }); },
    mejoraEditar: function (id, cambios, resumen) { return call('mejoraEditar', { id: id, cambios: cambios, resumen: resumen }); },
    mejoraEliminar: function (id) { return call('mejoraEliminar', { id: id }); },
    mejoraVerificar: function (id) { return call('mejoraVerificar', { id: id }); },
    prompts: function () { return call('prompts', {}); },
    programar: function (resId, texto, envio, quien) { return call('programar', { resId: resId, texto: texto, envio: envio, quien: quien }); },
    setAuto: function (resId, on, quien) { return call('setAuto', { resId: resId, on: !!on, quien: quien }); },
    setBorrador: function (fila, borrador) { return call('setBorrador', { fila: fila, borrador: borrador }); },
    enviarAhora: function (fila) { return call('enviarAhora', { fila: fila }); },
    retener: function (fila) { return call('retener', { fila: fila }); },
    resolver: function (key, estado, quien, ts) { return call('resolver', { key: key, estado: estado, quien: quien || '', ts: ts || 0 }); },
    reservaInfo: function (resId) { return call('reservaInfo', { resId: resId }); },
    programados: function (resId) { return call('programados', { resId: resId }); },
    adelantar: function (resId, id, texto) { return call('adelantar', { resId: resId, id: id, texto: texto || '' }); },
    foto: function (url) { return call('foto', { url: url }); },
    cancelarProg: function (resId, id) { return call('cancelarProg', { resId: resId, id: id }); },
    editarProg: function (resId, id, texto, quien) { return call('editarProg', { resId: resId, id: id, texto: texto, quien: quien || '' }); },
    proponerMejora: function (clave, prompt, pedido) { return call('proponerMejora', { clave: clave, prompt: prompt, pedido: pedido }); },
    guestReview: function (resId) { return call('guestReview', { resId: resId }); },
    enviarReview: function (resId, texto, recomendar, privado, delay) { return call('enviarReview', { resId: resId, texto: texto, recomendar: recomendar, privado: privado || '', delay: !!delay }); },
    reviewHuesped: function (resId, recomendar, contexto, ajuste, previo) { return call('reviewHuesped', { resId: resId, recomendar: recomendar, contexto: contexto || '', ajuste: ajuste || '', previo: previo || '' }); },
    respuestaReview: function (review, contexto, ajuste, previo) { return call('respuestaReview', { review: review, contexto: contexto || '', ajuste: ajuste || '', previo: previo || '' }); },
    publicarRespuesta: function (uuid, texto) { return call('publicarRespuesta', { uuid: uuid, texto: texto }); },
    apelacion: function (review, contexto, ajuste, previo) { return call('apelacionReview', { review: review, contexto: contexto || '', ajuste: ajuste || '', previo: previo || '' }); },
    ajustarBorrador: function (borrador, ajuste, contexto) { return call('ajustarBorrador', { borrador: borrador, ajuste: ajuste, contexto: contexto }); },
    automejora: function (fila, estado, cambios, nota, fecha) { return call('automejora', { fila: fila, estado: estado, cambios: cambios, nota: nota, fecha: fecha }); },
    setConocimiento: function (fila, tema, contenido, aplica, activo, meta) { return call('setConocimiento', { fila: fila, tema: tema, contenido: contenido, aplica: aplica, activo: activo, meta: meta || null }); },
    setPropiedadDato: function (propiedad, campo, valor, meta) { return call('setPropiedadDato', { propiedad: propiedad, campo: campo, valor: valor, meta: meta || null }); },
    hilo: function (resId) { return call('hilo', { resId: resId }); },
    redactarHub: function (resId, texto, hilo) { return call('redactarHub', { resId: resId, texto: texto, hilo: hilo || [] }); },
    responder: function (resId, texto, quien, canal, adj) { return call('responder', { resId: resId, texto: texto, quien: quien || '', canal: canal || '', adj: adj || [] }); },
    responderWa: function (resId, texto, quien, wa, adj) { return call('responderWa', { resId: resId, texto: texto, quien: quien || '', wa: wa || '', adj: adj || [] }); },
    /* El «+» del nuevo chat: sube una foto o un PDF para el huésped → { ok, id, nombre, mime, tipo } (adjuntos.js). */
    adjunto: function (o) { return call('adjunto', { data: o.data, mime: o.mime, nombre: o.nombre || '' }); },
    waNumeros: function (resId) { return call('waNumeros', { resId: resId }); },
    limpiezas: function (codigo) { return call('limpiezas', { codigo: codigo }); },
    pasos: function (ids) { return call('pasos', { ids: ids }); },
    promesas: function (todas) { return call('promesas', { todas: !!todas }); },
    promesaCerrar: function (id, quien) { return call('promesaCerrar', { id: id, quien: quien || '' }); },
    votar: function (fila, voto) { return call('votar', { fila: fila, voto: voto }); },
    /* Chat único con Alma (#334): la persona sale de la sesión; nunca se manda el correo.
       opHilo({ antes?, n?, esfera?, subcategoria?, tema?, temas?, de? }) → { ok, mensajes, conteo, hayMas, antes, temas? }
       (tema: solo el hilo de ese tema; temas: 1 trae los temas por esfera, #1102 T2). La forma vieja
       opHilo(correo, de) del Hub sigue sirviendo (solo pasa «de», que el servidor respeta solo para el principal). */
    opHilo: function (a, de) {
      var o = a && typeof a === 'object' ? a : { de: de || '' }, b = {};
      ['de', 'antes', 'n', 'esfera', 'subcategoria', 'tema', 'temas'].forEach(function (k) { if (o[k] != null && o[k] !== '') b[k] = o[k]; });
      return call('opHilo', b);
    },
    /* Buscador de Alma (escritorio): reservas, propiedades y contactos que coinciden con q (apps-script/buscador.js). */
    buscar: function (q) { return call('buscarEscritorio', { q: String(q || '').slice(0, 80) }); },
    /* El Dock del escritorio de esta persona, guardado en el Hub (apps-script/dock.js): igual en todas sus computadoras. */
    dockLeer: function () { return call('dockLeer', {}); },
    dockGuardar: function (lista) { return call('dockGuardar', { lista: lista }); },
    /* foto del chat de Alma: el Hub la describe (IA con visión) para que Alma sepa qué se ve */
    almaFoto: function (dataUrl, captura) { return call('almaFoto', { foto: dataUrl, captura: !!captura }); },
    /* Un archivo para Alma (PDF, Word, Excel, CSV, audio): el Hub lo guarda privado y le pasa lo que dice (adjuntos.js, #544). */
    almaArchivo: function (o) { return call('almaArchivo', { data: o.data, mime: o.mime, nombre: o.nombre || '' }); },
    /* app de Alma: lo que Claude dejó pendiente para el admin principal (botón «Pendientes») */
    pendientesClaude: function () { return call('pendientesClaude', {}); },
    pendienteHecho: function (id) { return call('pendienteHecho', { id: id }); },
    unirPr: function (ref) { return call('unirPr', { ref: ref }); },
    /* v: la huella de lo último que llegó; si nada cambió, el Hub contesta { ok, igual: true, v } (apps-script/pendcache.js) */
    pendientes: function (v) { return call('pendientes', v ? { v: String(v) } : {}); },
    notificaciones: function (v) { return call('notificaciones', v ? { v: String(v) } : {}); },
    pendienteResolver: function (id) { return call('pendienteResolver', { id: id }); },
    reporteLlamadas: function (b) { return call('reporteLlamadas', b || {}); },
    pendienteResponder: function (id, texto) { return call('pendienteResponder', { id: id, texto: texto }); },
    pendienteNota: function (o) { return call('pendienteNota', { audio: o.audio, mime: o.mime }); },
    /* Pruebas guiadas (#1063, apps-script/pruebaguiada.js): «Probar» en la pestaña Pruebas de Pendientes (js/sa-prueba.js). */
    pruebaEmpezar: function (id) { return call('pruebaEmpezar', { id: id, aparato: /iPad/.test(navigator.userAgent) ? 'iPad' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'computadora' }); },
    pruebaPaso: function (b) { return call('pruebaPaso', b || {}); },
    pruebaTerminar: function (b) { return call('pruebaTerminar', b || {}); },
    pruebaVisual: function (id) { return call('pruebaVisual', { id: id }); },
    /* Pruebas v2 (#1220): la barra de chat de la prueba (texto, foto o nota de voz) y elegir A · B · C ahí mismo → ajustes del proyecto */
    pruebaNota: function (b) { return call('pruebaNota', b || {}); },
    pruebaElegir: function (b) { return call('pruebaElegir', b || {}); },
    /* Plataforma de pruebas (4-dic-2026, apps-script/pruebahistorial.js): el historial (nada se borra) y abrir sin probar */
    pruebasHistorial: function (o) { return call('pruebasHistorial', o && o.primeros ? { primeros: o.primeros } : {}); },   // { primeros: 10 }: solo lo de arriba (rápido, 7-dic-2026)
    pruebaDetalle: function (id) { return call('pruebaDetalle', { id: id }); },
    /* Mapas en Alma (6-dic-2026, apps-script/mapas.js · alma/mapas.html): los borradores, rehacer el mapa e Implementar */
    mapasBorradores: function () { return call('mapasBorradores', {}); },
    /* Centro de mando › Reportes (7-dic-2026, apps-script/reportes.js): la lista por proyecto › tema y hacer recurrente uno único */
    reportes: function () { return call('reportes', {}); },
    reporteRecurrente: function (o) { return call('reporteRecurrente', { id: o.id, frecuencia: o.frecuencia || '' }); },
    mapasGuardar: function (o) { return call('mapasGuardar', { id: o.id, borrador: o.borrador }); },
    mapasAjustar: function (o) { return call('mapasAjustar', { pedido: o.pedido }); },
    mapasImplementar: function (o) { return call('mapasImplementar', { id: o.id, texto: o.texto }); },
    /* Revisado, como Gmail: lo que ya abriste (pruebas, pendientes, avisos), por administrador y por id */
    revisados: function () { return call('revisados', {}); },
    revisadoMarcar: function (ids) { return call('revisadoMarcar', { ids: ids }); },   // la prueba visual de un paso (apps-script/pruebavisual.js)
    /* El nuevo chat (js/sa-compositor.js): el micrófono dicta al cuadro y las plantillas personales del «+». */
    dictar: function (o) { return call('dictar', { audio: o.audio, mime: o.mime }); },
    plantillas: function (o) { return call('plantillas', o || {}); },
    /* Mejorar cualquier texto (la roca del nuevo chat y los formularios): devuelve { ok, texto }. Es la misma acción del navegador de la app (campo.js). */
    mejorarTexto: function (texto, donde) { donde = donde || {}; return call('mejorarCampo', { texto: texto, pagina: donde.pagina || '', etiqueta: donde.etiqueta || '', url: donde.url || '' }); },
    /* opEnviar({ texto, canal: 'app' | 'hub', orbita?, bento? }) → { ok, yo, alma, claude?, paraJuan?, tarjeta? }. Forma vieja: opEnviar(correo, texto) = canal hub.
       orbita (#583): el id del anillo o de la notificación que se tocó; el Hub lo lleva a su tema con su estado. */
    opEnviar: function (a, texto) {
      var o = a && typeof a === 'object' ? a : { texto: texto }, q = { texto: o.texto, canal: o.canal === 'app' ? 'app' : 'hub' };
      if (o.orbita) q.orbita = String(o.orbita).slice(0, 90);
      if (o.bento) q.bento = 1;   // Bento vivo (#810): la respuesta trae la tarjeta del tema (tvDelChat_)
      return call('opEnviar', q);
    },
    /* uiAccion(accion, { canal: 'app' | 'hub' }): la respuesta a una Tarjeta de acción, a una Decisión del equipo o a un
       Pendiente, como action de A2UI v1.0 { name, surfaceId, sourceComponentId, timestamp, context, userMessage } (ui.js, #1113).
       Devuelve lo mismo que opEnviar (chat y decisión) o que pendienteResponder (Pendientes). */
    uiAccion: function (accion, o) { return call('uiAccion', { accion: accion, canal: o && o.canal === 'app' ? 'app' : 'hub' }); },
    opLista: function () { return call('opLista', {}); }
  };
})(window);
