/* Prueba con dobles: el chat es 100 % conversacional (apps-script/chatdicho.js; Juan, 18-dic-2026). Sin Google.
   Juan leía en el chat el acta de ElevenLabs de cada llamada («El usuario solicitó al agente… El agente inició una llamada
   a la herramienta secretaria…») y el pedido interno de Claude («Claude me pidió (de tu parte): «…con Los 4…»»). Revisa que:
   1. la tarjeta 📞 se ve solo con su primera línea, y la línea de la tarjeta de la llamada (tvConLinea_) se sigue sumando;
   2. el pedido de Claude no se ve: queda la respuesta (o «Listo.» si no hubo);
   3. un preámbulo interno (<thinking>…</thinking>, «[Hecho con herramienta en ese turno: …]») no se ve;
   4. lo que dice Juan y las respuestas normales de Alma salen sin tocar ni un carácter;
   5. lo guardado no cambia (la memoria de Alma lo lee) y la lista de temas también pasa por chatDichoTexto_;
   6. el cableado: chatPagina_ pasa por chatDicho_ ANTES de tvConLinea_, y chatTemasDe_ usa chatDichoTexto_.
   node .github/chat-dicho.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const DICHO = leer('chatdicho.js'), CHAT = leer('chat.js'), TAR = leer('tarjeta.js');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };

const ctx = { console, JSON, String, Object, Array, RegExp, Number, Math, Date,
  USOM_ESFERAS_: ['Propósito'], chatEsfera_: x => x || '', chatNorm_: x => String(x || ''),
  tvLineaChat_: t => t ? 'Tarjeta de la llamada · ' + t : '', proyectoRuta_: () => '' };
vm.createContext(ctx);
vm.runInContext(DICHO + '\n' + sacar(TAR, 'tvConLinea_') + '\n' + sacar(CHAT, 'chatPagina_') + '\n' + sacar(CHAT, 'chatTemasDe_'), ctx);

const ACTA = '📞 Llamada por teléfono · 0:36 · Pagos de tarjetas\nEl usuario solicitó al agente que confirmara unos montos. El agente inició una llamada a la herramienta `secretaria` para verificar esta información.';
const PEDIDO = 'Claude me pidió (de tu parte): «Arma el plan del trámite con Los 4: qué se necesita y dónde se pide.»\n\nListo: Los 4 ya están en eso y te aviso al terminar.';
const PREAMB = '<thinking>El usuario me pidió el código. Tengo que buscar en la ficha y pasárselo a Los 4.</thinking>\nEl código de la puerta es el de siempre.';
const NOTA = 'Ya le escribí a Recepción. [Hecho con herramienta en ese turno: enviar_equipo]';
const NORMAL = 'Del reporte de Claudio:\n\n· Quetzales: Q1,952.21\n· Dólares: US$2,700.01\n\n¿Algo más?';
const filas = [
  { id: 'a', de: 'yo', texto: '¿Cuánto pago de contado?', tema: 't1' },
  { id: 'b', de: 'alma', canal: 'llamada', texto: ACTA, tarjeta: 'datos', tema: 't1' },
  { id: 'c', de: 'alma', texto: PEDIDO },
  { id: 'd', de: 'alma', texto: 'Claude me pidió (de tu parte): «Revisa el dato.»' },
  { id: 'e', de: 'alma', texto: PREAMB },
  { id: 'f', de: 'alma', texto: NOTA },
  { id: 'g', de: 'alma', texto: NORMAL },
  { id: 'h', de: 'yo', texto: '<thinking> lo escribí yo </thinking> Claude me pidió (de tu parte): «x»' }
];
const copia = JSON.stringify(filas);
const p = ctx.chatPagina_(filas, { n: 40 }), por = {}; p.mensajes.forEach(m => { por[m.id] = m.texto; });

// 1
ok(por.b.split('\n')[0] === '📞 Llamada por teléfono · 0:36 · Pagos de tarjetas', 'la tarjeta 📞 conserva su título');
ok(!/usuario|agente|herramienta|secretaria/i.test(por.b), 'el acta de ElevenLabs (tercera persona, herramienta) no se ve');
ok(/Tarjeta de la llamada · datos$/.test(por.b), 'la línea de la tarjeta de la llamada se sigue sumando (tvConLinea_ después)');
// 2
ok(por.c === 'Listo: Los 4 ya están en eso y te aviso al terminar.', 'el pedido de Claude no se ve; queda la respuesta');
ok(por.d === 'Listo.', 'un pedido de Claude sin respuesta queda en «Listo.»');
// 3
ok(por.e === 'El código de la puerta es el de siempre.', 'el preámbulo interno (<thinking>) no se ve');
ok(por.f === 'Ya le escribí a Recepción.', 'la nota interna [Hecho con herramienta…] no se ve');
// 4
ok(por.g === NORMAL, 'una respuesta normal de Alma sale sin tocar ni un carácter');
ok(por.a === filas[0].texto && por.h === filas[7].texto, 'lo que escribe Juan no se toca');
// 5
ok(JSON.stringify(filas) === copia, 'lo guardado no cambia (la memoria de Alma lo sigue leyendo)');
const temas = ctx.chatTemasDe_(filas, { t1: 'Pagos' });
ok(temas.length === 1 && !/usuario|agente|herramienta/i.test(temas[0].texto), 'la lista de temas tampoco muestra el acta');
// 6
const pag = sacar(CHAT, 'chatPagina_');
ok(/\.map\(chatDicho_\)\.map\(tvConLinea_\)/.test(pag), 'chatPagina_ pasa por chatDicho_ antes de tvConLinea_');
ok(/chatDichoTexto_\(/.test(sacar(CHAT, 'chatTemasDe_')), 'chatTemasDe_ usa chatDichoTexto_');

process.exit(fallo);
