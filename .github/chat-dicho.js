/* Prueba con dobles: lo que se ve en el chat es 100 % conversacional (apps-script/chatdicho.js; Juan, 18-dic-2026). Sin Google.
   Juan leía en el chat el acta de ElevenLabs de cada llamada («El usuario solicitó al agente… El agente inició una llamada
   a la herramienta secretaria…») y el pedido interno de Claude («Claude me pidió (de tu parte): «…con Los 4…»»). Revisa que:
   1. la tarjeta 📞 de una llamada se ve solo con su primera línea (y la línea de la tarjeta, tvConLinea_, se sigue sumando);
      un mensaje normal de Alma que empieza con 📞 (no es de una llamada) no se recorta;
   2. el pedido de Claude de las filas viejas no se ve: queda la respuesta; una acción «interno» no se ve;
   3. un preámbulo interno no se ve: <thinking>…</thinking>, <thinking> abierto hasta el final, «[Hecho con herramienta…]»;
   4. el texto de la superficie (m.ui) pasa por el mismo filtro;
   5. lo que dice Juan y las respuestas normales de Alma salen sin tocar ni un carácter; lo guardado no cambia;
   6. TODOS los caminos a la pantalla pasan por el filtro: chatPagina_ (antes de tvConLinea_), chatTemasDe_, chatLista_,
      opHiloHub_, la respuesta en vivo (chatConZona_ → chatEnviar_, chatResponderOp_ y el «responder» op: de Código.js);
   7. sin copias: chatdicho.js usa razonamientoSinBloques_ (salidahuesped.js) y agSinNotaImitada_ (agente.js),
      tiene una sola constante para las filas viejas (PARA_ALMA_INICIO_VIEJO_), y paraalma.js ya no escribe «Claude me pidió» en el texto ni por WhatsApp.
   node .github/chat-dicho.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const DICHO = leer('chatdicho.js'), CHAT = leer('chat.js'), TAR = leer('tarjeta.js'), SAL = leer('salidahuesped.js'), AG = leer('agente.js'), PA = leer('paraalma.js'), COD = leer('Código.js');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const sacarVar = (src, nombre) => { const m = new RegExp('\\nvar ' + nombre + ' = [^\\n]*').exec(src); if (!m) throw new Error('no encontré var ' + nombre); return m[0]; };

const ctx = { console, JSON, String, Object, Array, RegExp, Number, Math, Date,
  USOM_ESFERAS_: ['Propósito'], chatEsfera_: x => x || '', chatNorm_: x => String(x || ''), chatZona_: () => 'America/Guatemala',
  tvLineaChat_: t => t ? 'Tarjeta de la llamada · ' + t : '', proyectoRuta_: () => '' };
vm.createContext(ctx);
vm.runInContext([sacarVar(SAL, 'RAZONAMIENTO_BLOQUE_RX_'), sacar(SAL, 'razonamientoSinBloques_'), sacar(AG, 'agSinNotaImitada_'),
  DICHO, sacar(TAR, 'tvConLinea_'), sacar(CHAT, 'chatPagina_'), sacar(CHAT, 'chatTemasDe_'), sacar(CHAT, 'chatConZona_')].join('\n'), ctx);

const ACTA = '📞 Llamada por teléfono · 0:36 · Pagos de tarjetas\nEl usuario solicitó al agente que confirmara unos montos. El agente inició una llamada a la herramienta `secretaria` para verificar esta información.';
const PEDIDO = 'Claude me pidió (de tu parte): «Arma el plan del trámite con Los 4: qué se necesita y dónde se pide.»\n\nListo: Los 4 ya están en eso y te aviso al terminar.';
const PREAMB = '<thinking>El usuario me pidió el código. Tengo que buscar en la ficha y pasárselo a Los 4.</thinking>\nEl código de la puerta es el de siempre.';
const ABIERTO = 'Ya revisé la reserva.\n<thinking>El usuario me pidió esto, tengo que buscar y pasárselo a Los 4';
const NOTA = 'Ya le escribí a Recepción. [Hecho con herramienta en ese turno: enviar_equipo]';
const NORMAL = 'Del reporte de Claudio:\n\n· Quetzales: Q1,952.21\n· Dólares: US$2,700.01\n\n¿Algo más?';
const TEL = '📞 Te llamo a las 5 para repasar los pagos.\nSi prefieres otra hora, dime.';
const UI = { createSurface: { surfaceId: 'chat:u', dataModel: { texto: PREAMB }, components: [] } };
const filas = [
  { id: 'a', de: 'yo', texto: '¿Cuánto pago de contado?', tema: 't1' },
  { id: 'b', de: 'alma', canal: 'llamada', texto: ACTA, tarjeta: 'datos', tema: 't1' },
  { id: 'c', de: 'alma', canal: 'instruccion', texto: PEDIDO },
  { id: 'd', de: 'alma', canal: 'instruccion', texto: 'Claude me pidió (de tu parte): «Revisa el dato.»\n\n' },
  { id: 'e', de: 'alma', canal: 'app', texto: PREAMB },
  { id: 'f', de: 'alma', canal: 'app', texto: NOTA },
  { id: 'g', de: 'alma', canal: 'app', texto: NORMAL },
  { id: 'h', de: 'yo', texto: '<thinking> lo escribí yo </thinking> Claude me pidió (de tu parte): «x»' },
  { id: 'i', de: 'alma', canal: 'app', texto: ABIERTO },
  { id: 'j', de: 'alma', canal: 'hub', texto: TEL },
  { id: 'k', de: 'alma', canal: 'hub', texto: 'Listo.', ui: UI },
  { id: 'l', de: 'alma', canal: 'instruccion', texto: 'Ya quedó.', acciones: [{ tipo: 'programado', resumen: 'Programado a Recepción' }, { tipo: 'pedido_claude', interno: true, instruccion: 'Arma el plan con Los 4' }] }
];
const copia = JSON.stringify(filas);
const p = ctx.chatPagina_(filas, { n: 40 }), por = {}, msg = {}; p.mensajes.forEach(m => { por[m.id] = m.texto; msg[m.id] = m; });

// 1
ok(por.b.split('\n')[0] === '📞 Llamada por teléfono · 0:36 · Pagos de tarjetas', 'la tarjeta 📞 conserva su título');
ok(!/usuario|agente|herramienta|secretaria/i.test(por.b), 'el acta de ElevenLabs (tercera persona, herramienta) no se ve');
ok(/Tarjeta de la llamada · datos$/.test(por.b), 'la línea de la tarjeta de la llamada se sigue sumando (tvConLinea_ después)');
ok(por.j === TEL, 'un mensaje de Alma que empieza con 📞 pero no es de una llamada no se recorta');
// 2
ok(por.c === 'Listo: Los 4 ya están en eso y te aviso al terminar.', 'el pedido de Claude (fila vieja) no se ve; queda la respuesta');
ok(por.d === 'Listo.', 'un pedido de Claude sin respuesta queda en «Listo.»');
ok(msg.l.acciones.length === 1 && msg.l.acciones[0].tipo === 'programado', 'la acción interna (pedido_claude) no se ve; las demás sí');
// 3
ok(por.e === 'El código de la puerta es el de siempre.', 'el preámbulo interno (<thinking>…</thinking>) no se ve');
ok(por.i === 'Ya revisé la reserva.', 'un <thinking> abierto sin cierre se quita hasta el final');
ok(por.f === 'Ya le escribí a Recepción.', 'la nota interna [Hecho con herramienta…] no se ve');
// 4
ok(msg.k.ui.createSurface.dataModel.texto === 'El código de la puerta es el de siempre.', 'el texto de la superficie (ui) pasa por el mismo filtro');
// 5
ok(por.g === NORMAL, 'una respuesta normal de Alma sale sin tocar ni un carácter');
ok(por.a === filas[0].texto && por.h === filas[7].texto, 'lo que escribe Juan no se toca');
ok(JSON.stringify(filas) === copia, 'lo guardado no cambia (la memoria de Alma lo sigue leyendo)');
const temas = ctx.chatTemasDe_(filas.slice(0, 2), { t1: 'Pagos' });
ok(temas.length === 1 && !/usuario|agente|herramienta/i.test(temas[0].texto), 'la lista de temas tampoco muestra el acta');
// 6 · la respuesta en vivo (chatConZona_) y el cableado de cada camino
const vivo = ctx.chatConZona_({ ok: true, yo: {}, alma: { de: 'alma', canal: 'app', texto: PREAMB } }, {});
ok(vivo.alma.texto === 'El código de la puerta es el de siempre.' && vivo.zona, 'la respuesta en vivo (chatConZona_) sale ya filtrada');
ok(/\.map\(chatDicho_\)\.map\(tvConLinea_\)/.test(sacar(CHAT, 'chatPagina_')), 'chatPagina_ pasa por chatDicho_ antes de tvConLinea_');
ok(/chatDichoTexto_\(f\.texto, f\.de, f\.canal\)/.test(sacar(CHAT, 'chatTemasDe_')), 'chatTemasDe_ usa chatDichoTexto_ con el canal');
ok(/ult\[e\] = chatDicho_\(ult\[e\]\)/.test(sacar(CHAT, 'chatLista_')), 'chatLista_ muestra el último mensaje ya filtrado');
ok(/filas = filas\.map\(chatDicho_\)/.test(sacar(COD, 'opHiloHub_')) && sacar(COD, 'opHiloHub_').indexOf('map(chatDicho_)') < sacar(COD, 'opHiloHub_').indexOf('const out ='), 'opHiloHub_ (hilo op: del Hub) filtra antes de armar el hilo');
const env = sacar(CHAT, 'chatEnviar_'), rets = env.match(/return [^;]*opProcesar_|return chatConZona_|return out\b/g) || [];
ok(rets.length && rets.every(r => /chatConZona_/.test(r)) && !/return\s+opProcesar_/.test(env), 'chatEnviar_ devuelve todo por chatConZona_');
ok(/return r\.ok \? chatRespVista_\(\{ ok: true, alma: r\.alma \}\)/.test(sacar(CHAT, 'chatResponderOp_')), 'chatResponderOp_ pasa la respuesta por chatRespVista_');
const codOp = COD.match(/opProcesar_\(adm, texto, 'hub', \[\]\); return r\.ok \? [^;]*;/g) || [];
ok(codOp.length >= 1 && codOp.every(x => /chatRespVista_/.test(x)), 'el «responder» op: de Código.js pasa por chatRespVista_');
// 7 · sin copias, y paraalma.js no escribe el pedido en el texto
ok(/razonamientoSinBloques_\(/.test(DICHO) && /agSinNotaImitada_\(/.test(DICHO) && /PARA_ALMA_INICIO_VIEJO_/.test(DICHO) && !/<\(thinking\|/.test(DICHO.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/<\(\?:thinking[^/]*\/i\.test/g, '')), 'chatdicho.js reutiliza la regla de salidahuesped.js y agente.js (sin copias)');
ok(/razonamientoSinBloques_\(t\)/.test(sacar(SAL, 'salidaHuesped_')), 'la salida al huésped usa la misma regla de bloques');
const sinComent = PA.replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/'Claude me pidió/.test(sinComent), 'paraalma.js ya no escribe «Claude me pidió» en el chat ni por WhatsApp');

process.exit(fallo);
