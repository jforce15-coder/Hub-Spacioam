/* UN SOLO CHAT CON ALMA (Juan, 28-dic-2026; Decisión 230 (docs/decisiones/230-un-solo-chat.md)). Sin navegador:
   1. Lo que Alma pide: pideDe reconoce cuando te pide a TI una foto, un video, un documento o que escribas, y no se confunde
      cuando ella ofrece mandar algo, habla de otra persona o dice que no hace falta.
   2. Lo que nunca se pide: contraseñas, claves, códigos ni tarjetas de banco (ni hablado, ni por escrito, ni en la caja).
   3. Lo que se manda: qué archivo sirve y por qué no, en claro; el video en 9 momentos con su minuto; soltar la caja.
   4. Una sola puerta: AlmaChat.abrir, caja y cerrarCaja; el archivo va por el camino de siempre (sa-nav) y no por otro; el
      borrador es de cada persona y de cada tema; un tema de la lista de Chats usa la misma pantalla.
   Que voz y texto se vean iguales, y la caja con cada tipo, lo mide .github/chat-unico-navegador.js.
   node .github/chat-unico.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/alma-chat.js::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const AC = leer('js/alma-chat.js'), AT = leer('js/alma-chat-tema.js'), INICIO = leer('alma/inicio.html'), NAV = leer('js/sa-nav.js');
const ctx = { document: { querySelector: () => null }, console, setTimeout, clearTimeout }; ctx.window = ctx; ctx.navigator = {}; vm.createContext(ctx); vm.runInContext(AC, ctx);
const A = ctx.AlmaChat, G = A && A.reglas; ok(!!G, '0 · js/alma-chat.js carga y da AlmaChat.reglas'); if (!G) process.exit(1);

/* 1 */
const pide = (t) => { const x = G.pideDe(t); return x ? x.pide : ''; };
const SI = { foto: ['Mándame una foto de la puerta.', '¿Me mandas la foto del recibo?', 'Para seguir, necesito que me envíes una foto del contador.', '¿Puedes tomarle una foto a la llave?', 'Tómale una foto, por favor.', 'Súbeme una captura de lo que ves.', '¿Podrías enviarme una imagen?', 'Listo. Ahora pásame la foto del baño.'],
  video: ['Mándame un video de la fuga.', '¿Me puedes mandar un video corto?'], documento: ['Pásame el contrato en PDF.', '¿Me compartes la factura?', 'Necesito el documento firmado.', 'Adjunta el archivo de Excel.'],
  texto: ['Escríbeme aquí el nombre completo.', '¿Puedes escribirme la dirección?', 'Mejor me lo escribes, para no equivocarme.'] };
Object.keys(SI).forEach((k) => { const mal = SI[k].filter((t) => pide(t) !== k); ok(!mal.length, '1 · reconoce que te pide ' + k + (mal.length ? ' (falla: ' + mal.map((t) => t + ' → ' + (pide(t) || 'nada')).join(' | ') + ')' : ' (' + SI[k].length + ' frases)')); });
const NO = ['Te mando una foto de la terraza.', 'Le mandé el documento a Recepción.', '¿Quieres que le mande un video al huésped?', 'No me mandes la foto, ya la tengo.', 'No necesito el documento.', 'Ya vi la foto. Todo está bien.', 'Puedes mandar una foto al huésped cuando quieras.', 'La foto quedó en el Drive.',
  'El huésped escribió que llega tarde.', 'Mándame el pedido por WhatsApp con la foto.', 'Hoy tienes dos llegadas y una limpieza.', '¿Te enseño la foto?', 'Escribe Rosa que ya terminó.', ''];
const malNo = NO.filter((t) => pide(t)); ok(!malNo.length, '1 · no se confunde cuando no te pide nada' + (malNo.length ? ' (falla: ' + malNo.map((t) => t + ' → ' + pide(t)).join(' | ') + ')' : ' (' + NO.length + ' frases)'));
ok(G.pideDe('Ya casi. Mándame una foto de la puerta. Con eso termino.').pregunta === 'Mándame una foto de la puerta.', '1 · la caja lleva solo la frase donde lo pide');

/* 2 */
const MALAS = ['Mándame una foto de tu tarjeta de crédito.', 'Escríbeme aquí tu contraseña.', '¿Me mandas una foto del código de verificación?', 'Escríbeme la clave del banco.', 'Necesito una foto de la tarjeta, con el CVV.', 'Escríbeme tu PIN.', 'Escríbeme aquí tu número de cuenta.'];
ok(MALAS.every((t) => !G.pideDe(t) && G.prohibido(t)), '2 · nunca pide contraseñas, claves, códigos ni tarjetas de banco');
ok(!G.prohibido('Mándame una foto de la puerta.') && !G.prohibido('Mándame la tarjeta de embarque.'), '2 · lo demás sí se puede pedir');
ok(/o\.pregunta && R\.prohibido\(o\.pregunta\)\)\) return false/.test(AC), '2 · la caja misma se niega a subir con una pregunta así, la pida quien la pida');

/* 3 */
const ar = (name, type, size) => ({ name, type, size: size == null ? 1000 : size }), EXT = ['.pdf', '.docx', '.xlsx', '.csv', '.txt'];
ok(!G.sirve('foto', ar('a.jpg', 'image/jpeg')) && !G.sirve('foto', ar('a.HEIC', '')) && /no es una foto/.test(G.sirve('foto', ar('a.pdf', 'application/pdf'))), '3 · foto: solo fotos');
ok(!G.sirve('video', ar('a.mov', 'video/quicktime', 90e6)) && /no es un video/.test(G.sirve('video', ar('a.jpg', 'image/jpeg'))), '3 · video: de cualquier peso (viajan 9 momentos, no el video)');
ok(!G.sirve('documento', ar('a.PDF', '')  , EXT) && /no lo puedo abrir/.test(G.sirve('documento', ar('a.zip', ''), EXT)) && /8 MB/.test(G.sirve('documento', ar('a.pdf', '', 9e6), EXT)) && /9 MB/.test(G.sirve('documento', ar('a.pdf', '', 9e6), EXT)), '3 · documento: los que lee el Hub, hasta 8 MB, y dice cuánto pesa');
ok(/vacío/.test(G.sirve('foto', ar('a.jpg', 'image/jpeg', 0))), '3 · un archivo vacío se dice');
const M = G.momentos(90, 9); ok(M.length === 9 && M[0] === 5 && M[8] === 85 && G.minuto(M[8]) === '1:25' && G.minuto(0) === '0:00', '3 · los 9 momentos van repartidos de principio a fin, con su minuto');
ok(G.suelta(140, 300, 0) && !G.suelta(60, 300, .1) && G.suelta(40, 300, .9) && !G.suelta(10, 300, 2), '3 · la caja se cierra pasado un tercio o con un tirón; un roce no');

/* 4 */
ok(['abrir', 'caja', 'cerrarCaja', 'oye', 'campo', 'borrador'].every((k) => typeof A[k] === 'function'), '4 · AlmaChat da abrir, caja y cerrarCaja');
ok(!/fetch\(|XMLHttpRequest|ALMA\.(almaFoto|almaArchivo|call)\(/.test(AC) && /\.san-file/.test(AC) && /\.san-doc/.test(AC) && /san-file[\s\S]*san-doc/.test(NAV), '4 · la caja no sube por su cuenta: usa el camino de adjuntos del chat (sa-nav)');
ok(!/fetch\(|XMLHttpRequest|innerHTML = [^"';]*(texto|titulo|respuesta)/.test(AT) && /SAChats\.tema\(t\.id\)/.test(AT) && /V\.hilo\(h,/.test(AT), '4 · un tema de Chats se dibuja en la misma pantalla y sus datos salen solo de SAChats.tema');
ok(/"sa_borradores:chat:" \+ String\(\(p && p\.email\)/.test(AC) && /temaB \? ":" \+ temaB/.test(AC), '4 · el borrador es de cada persona y de cada tema');
const o = ['js/alma-piensa.js', 'js/alma-chatvoz.js', 'js/alma-chat.js', 'js/alma-chat-tema.js'].map((f) => INICIO.indexOf(f)); ok(o.every((x, i) => x > 0 && (!i || x > o[i - 1])), '4 · el inicio carga la pantalla, la caja y los temas en orden');
process.exit(fallo);
