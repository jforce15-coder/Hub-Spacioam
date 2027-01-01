/* Lo que trajimos de OpenUltron. Decisión 081 (docs/decisiones/081-lo-de-ultron.md), specs/2026-12-17-ultron. Con dobles: nada sale a la red.
   1. Secretos tachados (secretos.js): llaves, Bearer, JWT, tarjetas que pasan Luhn y códigos de verificación se tachan;
      lo de la operación NO (códigos de puerta, cuentas bancarias, teléfonos, números de reserva, montos, fechas).
   2. Una sola puerta: iaMensajes_ (ia.js) tacha antes de mandar a Claude (directo y Vertex), vozApi_ (voz.js) antes de
      devolverle datos a la IA de ElevenLabs y opGuardar_ antes de guardar la conversación. Nadie más arma su propio tachado de tarjetas ni llaves fuera de secretos.js.
   3. Respuestas al instante (instantaneo.js): «¿qué hora es?» y «¿qué día es hoy?» solos, sin la IA y en 12 horas; con
      la zona de la persona y la de Guatemala si es otra. Lo que pregunta otra cosa («qué hora es la salida») va a la IA.
   4. opAgente_ llama el atajo antes del modelo.
   node .github/ultron.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

/* ── 1. Secretos ── */
const S = { console, JSON, String, Number, Object, Array, RegExp };
vm.createContext(S); vm.runInContext(leer('secretos.js'), S);
const t = x => S.secretosTachar_(x);
const tachaA = (x, tipo, m) => { const r = t(x); ok(r.n > 0 && r.tipos.indexOf(tipo) >= 0 && r.texto !== x, m + ' → ' + r.texto); };
const intacto = (x, m) => { const r = t(x); ok(r.n === 0 && r.texto === x, m + (r.n ? ' (tachó: ' + r.texto + ')' : '')); };
/* Valores de prueba armados aquí, no son llaves reales. */
const fake = (p, n) => p + 'A1b2C3d4E5f6G7h8J9k0L1m2N3p4Q5r6S7t8'.slice(0, n);
tachaA('mi llave es ' + fake('sk-ant-api03-', 30) + ' guárdala', 'llave', 'llave de Anthropic');
tachaA('NVIDIA: ' + fake('nvapi-', 28), 'llave', 'llave de NVIDIA');
tachaA('token ' + fake('ghp_', 36), 'llave', 'token de GitHub');
tachaA('Authorization: Bearer ' + fake('', 32), 'llave', 'encabezado Bearer');
tachaA('jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijKLMNOP', 'llave', 'JWT');
tachaA('la tarjeta 4111 1111 1111 1111 vence 12/28', 'tarjeta', 'tarjeta Visa de prueba con espacios');
tachaA('pago con 5555-5555-5555-4444', 'tarjeta', 'tarjeta Mastercard de prueba con guiones');
tachaA('amex 378282246310005', 'tarjeta', 'Amex de prueba seguida');
tachaA('Tu código de verificación es 482913', 'codigo', 'código de verificación');
tachaA('Your verification code: 1234', 'codigo', 'verification code en inglés');
tachaA('OTP 99887766', 'codigo', 'OTP');
intacto('El código de la puerta es 4821 y el de la caja 1234.', 'código de puerta y de caja NO se tachan (operación)');
/* Ronda 2: casos difíciles. */
intacto('El código de seguridad de la caja es 5821', '«código de seguridad» de una caja NO se tacha');
intacto('Passcode de la cerradura: 246810', 'passcode de la cerradura NO se tacha');
intacto('Tu código de acceso para el apartamento es 7788', 'código de acceso del apartamento NO se tacha');
tachaA('4111 1111 1111 1111 12/28', 'tarjeta', 'tarjeta seguida de la fecha de vencimiento');
ok(t('4111 1111 1111 1111 12/28').texto === '[tarjeta quitada] 12/28', 'deja la fecha que sigue: ' + t('4111 1111 1111 1111 12/28').texto);
tachaA('pagué con 4111111111111111 2026', 'tarjeta', 'tarjeta seguida de un año');
intacto('Teléfonos 5555 1234 y 5555 5678 y 4444 9999', 'varios teléfonos seguidos NO forman una tarjeta');
tachaA('dos: 4111 1111 1111 1111 y 5555 5555 5555 4444', 'tarjeta', 'dos tarjetas en el mismo texto');
ok(t('dos: 4111 1111 1111 1111 y 5555 5555 5555 4444').n === 2, 'cuenta las dos tarjetas');
tachaA('Tu código de verificación de Airbnb es 482913. No lo compartas.', 'codigo', 'código de verificación con palabras en medio');
intacto('La clave del wifi es Bonadiez2026', 'clave del wifi NO se tacha');
intacto('Cuenta ES70 0182 0507 9702 0215 6493 a nombre de la Tesorería', 'IBAN NO se tacha (página Pagar)');
intacto('4111 1111 1111 1112', 'número que no pasa Luhn NO se tacha');
intacto('Reserva HM4XK2PQ9 del 14 al 21 de enero, US$36 por noche', 'reserva, fechas y montos NO se tachan');
intacto('Llámale al +502 5555 1234', 'teléfono NO se tacha');
intacto('1234567890123', '13 dígitos que no empiezan como tarjeta NO se tachan');
intacto('sk-corto', 'texto corto con sk- NO se tacha');
tachaA('voz ' + fake('sk_', 36) + ' guárdala', 'llave', 'llave sk_ de 32 o más'); tachaA('robot ' + fake('dsbot-', 12), 'llave', 'llave dsbot-');
ok(t('a ' + fake('sk_', 36) + ', b').texto === 'a [llave quitada], b' && t('(' + fake('dsBot-', 20) + ')').texto === '([llave quitada])', 'tacha la llave entera y deja lo de al lado');
intacto('usa sk_' + 'nombre_largo_de_una_funcion_del_codigo_sin_numeros', 'un nombre largo de código con sk_ NO se tacha');
intacto('sk_abc123, task_' + 'a1b2'.repeat(10) + ' y el dsBot:1 o dsbot-corto', 'sk_ corto, una palabra que solo termina en sk_ y dsBot suelto NO se tachan');
intacto('', 'vacío');
const mismo = 'hola, ¿qué tal?'; ok(t(mismo).texto === mismo, 'sin secretos devuelve el mismo texto');
const bloques = [{ type: 'text', text: 'código de verificación 123456' }, { type: 'image', source: { data: 'x' } }, { type: 'tool_result', tool_use_id: 'a', content: [{ type: 'text', text: 'tarjeta 4111111111111111' }] }, { type: 'tool_use', id: 'b', input: { q: '4111111111111111' } }];
const msgs = [{ role: 'user', content: bloques }], ms = S.secretosMensajes_(msgs);
ok(ms !== msgs && /\[código quitado\]/.test(ms[0].content[0].text), 'bloque de texto tachado');
ok(ms[0].content[1] === bloques[1], 'la imagen no se toca');
ok(/\[tarjeta quitada\]/.test(ms[0].content[2].content[0].text), 'resultado de herramienta tachado');
ok(ms[0].content[3] === bloques[3], 'lo que pidió el modelo (tool_use) no se toca');
ok(/código de verificación 123456/.test(bloques[0].text), 'el original no se cambia (copia)');
const limpios = [{ role: 'user', content: 'hola' }]; ok(S.secretosMensajes_(limpios) === limpios, 'sin secretos: el mismo arreglo (no rompe el caché del prompt)');
const sys = [{ type: 'text', text: 'Eres Alma', cache_control: { type: 'ephemeral' } }]; ok(S.secretosContenido_(sys) === sys, 'system en bloques sin secretos: el mismo');
const acc = [{ tipo: 'x', resumen: 'Guardé ' + fake('sk-ant-api03-', 30) }]; const accT = S.secretosDatos_(acc);
ok(/\[llave quitada\]/.test(accT[0].resumen) && acc[0].resumen.indexOf('sk-ant') >= 0, 'acciones tachadas en copia');
const datos = { ok: true, wifi: 'Clave del wifi: Casa2024!', puerta: '4821', n: 4111111111111111, lista: [{ nota: 'Tu código de verificación es 553201' }], f: new Date(0) };
const datosT = S.secretosDatos_(datos);
ok(datosT !== datos && datosT.lista[0].nota === 'Tu código de verificación es [código quitado]' && datos.lista[0].nota.indexOf('553201') > 0, 'datos de la voz: tacha lo hondo, en copia');
ok(datosT.wifi === datos.wifi && datosT.puerta === '4821' && datosT.n === datos.n && datosT.f === datos.f, 'datos de la voz: wifi, puerta, números y fechas quedan igual');
const limpio = { ok: true, found: true, property: 'Zona 1 – A', guests: '2' }; ok(S.secretosDatos_(limpio) === limpio, 'datos sin secretos: el mismo objeto');

/* ── 2. Una sola puerta ── */
const IA = leer('ia.js'), COD = leer('Código.js');
const iaM = (IA.match(/function iaMensajes_\([\s\S]*?\n}\n/) || [''])[0];
const iaL = (IA.match(/function iaCuerpoLimpio_\([\s\S]*?\n}\n/) || [''])[0], iaV = (IA.match(/function iaMensajesVarios_\([\s\S]*?\n}\n/) || [''])[0];   // la limpieza vive en iaCuerpoLimpio_ (Decisión 114)
ok(/secretosMensajes_\(cuerpo\.messages\)/.test(iaL) && /iaCuerpoLimpio_\(cuerpo\)/.test(iaM) && iaM.indexOf('iaCuerpoLimpio_') < iaM.indexOf('iaDirecto_('), 'iaMensajes_ tacha antes de mandar a Claude (directo y respaldo)');
ok(/secretosContenido_\(cuerpo\.system\)/.test(iaL), 'iaMensajes_ tacha también el system');
ok(/\.map\(iaCuerpoLimpio_\)/.test(iaV) && iaV.indexOf('iaCuerpoLimpio_') < iaV.indexOf('ufAll_('), 'iaMensajesVarios_ (el Consejo, en paralelo) tacha igual antes de mandar');
const opG = (COD.match(/function opGuardar_\([\s\S]*?\n}\n/) || [''])[0];
ok(/secretosTexto_\(/.test(opG) && /secretosDatos_\(acciones\)/.test(opG) && opG.indexOf('secretosTexto_') < opG.indexOf('appendRow'), 'opGuardar_ tacha antes de guardar la conversación');
const VOZ = leer('voz.js'), vozA = (VOZ.match(/function vozApi_\([\s\S]*?\n}\n/) || [''])[0];
ok((vozA.match(/return json_\(typeof secretosDatos_ === 'function' \? secretosDatos_\(out\) : out\)/g) || []).length === 2 && !/return json_\(out\)/.test(vozA), 'vozApi_ tacha lo que devuelve a ElevenLabs (sus dos salidas con datos)');
const otros = fs.readdirSync(DIR).filter(f => /\.js$/.test(f) && f !== 'secretos.js').filter(f => /function\s+\w*[Ll]uhn\w*\s*\(|\[(?:tarjeta|llave) quitada\]/.test(leer(f)));
ok(!otros.length, 'nadie más arma su propio tachado (Luhn o «[… quitada]») fuera de secretos.js' + (otros.length ? ': ' + otros.join(', ') : ''));

/* ── 3. Respuestas al instante ── */
const zonas = { 'Europe/Madrid': 'España' };
const I = { console, JSON, String, Number, Object, Array, RegExp, CFG: { TZ: 'America/Guatemala' },
  jornadaZonaNombre_: z => zonas[z] || (z === 'America/Guatemala' ? 'Guatemala' : z),
  Utilities: { formatDate: (d, tz, f) => {
    const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23', minute: '2-digit', day: 'numeric', month: 'numeric', weekday: 'short' }).formatToParts(d).reduce((o, x) => (o[x.type] = x.value, o), {});
    const dias = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
    return { H: String(Number(p.hour)), mm: p.minute, u: String(dias[p.weekday]), M: p.month, d: p.day }[f];
  } } };
vm.createContext(I); vm.runInContext(leer('instantaneo.js'), I);
const tipo = x => I.instantaneoTipo_(x);
['¿Qué hora es?', 'que hora es', 'Alma, ¿qué hora es?', 'qué hora es, Alma', 'Oye Alma qué hora es ahora', 'dime qué hora es'].forEach(x => ok(tipo(x) === 'hora', 'hora: «' + x + '»'));
['¿Qué día es hoy?', 'qué fecha es hoy', 'a cuántos estamos', '¿Qué día es?'].forEach(x => ok(tipo(x) === 'dia', 'día: «' + x + '»'));
['¿Qué hora es la salida de Bonadiez?', 'qué hora es en Tokio', 'qué día llega María', '¿a qué hora es el check-in?', 'qué hora es buena para limpiar', 'hora', 'qué día es mejor para la limpieza'].forEach(x => ok(tipo(x) === '', 'a la IA: «' + x + '»'));
const d = new Date('2026-12-17T14:40:00Z');   // 3:40 p. m. en Madrid, 8:40 a. m. en Guatemala
ok(I.instantaneoDecir_('hora', 'Europe/Madrid', d) === 'Son las 3:40 p. m. en España; en Guatemala, las 8:40 a. m.', 'hora con dos zonas: ' + I.instantaneoDecir_('hora', 'Europe/Madrid', d));
ok(I.instantaneoDecir_('hora', 'America/Guatemala', d) === 'Son las 8:40 a. m.', 'hora en Guatemala sola');
const una = new Date('2026-12-17T19:05:00Z');   // 1:05 p. m. en Guatemala
ok(I.instantaneoDecir_('hora', 'America/Guatemala', una) === 'Es la 1:05 p. m.', '«Es la 1:05»: ' + I.instantaneoDecir_('hora', 'America/Guatemala', una));
const media = new Date('2026-12-18T06:00:00Z');   // 12:00 a. m. del 18 en Guatemala; 7:00 a. m. del 18 en Madrid
ok(/^Son las 12:00 a\. m\./.test(I.instantaneoDecir_('hora', 'America/Guatemala', media)), 'medianoche en 12 horas');
const cruce = new Date('2026-12-18T02:00:00Z');   // 3:00 a. m. del viernes 18 en Madrid; 8:00 p. m. del jueves 17 en Guatemala
ok(I.instantaneoDecir_('dia', 'Europe/Madrid', cruce) === 'Hoy es viernes 18 de diciembre en España; en Guatemala es jueves 17 de diciembre.', 'día que cambia entre zonas: ' + I.instantaneoDecir_('dia', 'Europe/Madrid', cruce));
ok(I.instantaneoDecir_('dia', 'Europe/Madrid', d) === 'Hoy es jueves 17 de diciembre.', 'mismo día: una sola fecha');
ok(I.instantaneoAtajo_(null, '¿qué hora es?') === null, 'sin persona: a la IA');

/* ── 4. El atajo va antes del modelo ── */
const AG = leer('agente.js'), opA = (AG.match(/function opAgente_\([\s\S]*?\n}\n/) || [''])[0];
ok(/instantaneoAtajo_\(adm, texto\)/.test(opA) && opA.indexOf('instantaneoAtajo_') < opA.indexOf('opAgenteBucle_'), 'opAgente_ contesta al instante antes del bucle del modelo');

process.exit(fallo);
