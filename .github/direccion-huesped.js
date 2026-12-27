/* Prueba de la dirección para el huésped (apps-script/direccion.js), con dobles: sin internet, sin Hospitable ni Google.
   Corrección de Juan (28-nov-2026): un huésped con reserva no encontraba el edificio y pidió «la dirección exacta o qué
   poner en el mapa»; Alma contestó «Te leo. Ya puse al equipo al tanto…» y nadie se la dio, aunque la ficha de Hola la
   tenía con Google Maps y Waze. Datos inventados (edificio «Prueba», sin huéspedes reales).
   1. Ese mensaje se responde con la dirección y los enlaces de la ficha, nunca con la contención.
   2. Si el redactor falla, se calla o escribe la contención, sale el texto fijo con la dirección.
   3. Sin dirección en la ficha, sin reserva confirmada, o con otro problema urgente (la puerta no abre): no se toca.
   4. La ficha que ve el redactor trae «Dirección exacta», «Google Maps» y «Waze».
   5. procesarTurno_ la aplica antes de decidir ROJO y después de redactar.
   6. direccionRevisar_ marca los anuncios con el pin lejos del edificio, sin número de calle o con otro número.
   node .github/direccion-huesped.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
/* Saca una función (o una constante con llaves) del archivo por su nombre, contando llaves. */
function sacar(inicio) {
  const i = COD.indexOf(inicio); if (i < 0) throw new Error('no encontré ' + inicio + ' en Código.js');
  let j = COD.indexOf('{', i), n = 0;
  for (; j < COD.length; j++) { if (COD[j] === '{') n++; else if (COD[j] === '}' && --n === 0) break; }
  return COD.slice(i, j + 1) + (inicio.startsWith('const') ? ';' : '');
}

const FICHA = { address: '16 calle 8-28, zona 10, Edificio Prueba ', maps: 'https://maps.app.goo.gl/PruebaMapa123?g_st=ic', waze: 'https://waze.com/ul/hprueba123',
  unit: '1205', floor: '12', wifiNet: 'RedPrueba', wifiPass: 'clave-prueba', std: { es: { arrivalIntro: 'Tu espacio está en Edificio Prueba, 16 calle, zona 10.' } } };
const FILAS = [
  { property_name: 'Z10 - Prueba - 1205', info_json: JSON.stringify(FICHA) },
  { property_name: 'Z10 - Prueba - 301', info_json: JSON.stringify(Object.assign({}, FICHA, { unit: '301', floor: '3' })) },
  { property_name: 'Z10 - Prueba - 1104', info_json: JSON.stringify(Object.assign({}, FICHA, { unit: '1104', floor: '11' })) },
  { property_name: 'Z10 - SinDato - 101', info_json: JSON.stringify({ unit: '101', std: { es: { arrivalIntro: 'Edificio SinDato, zona 10.' } } }) }
];

const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date,
  CFG: { TAB_PROPIEDADES: 'PropiedadesInfo' }, leerTabla_: () => FILAS, kbParqueo_: () => '', prompt_: () => '', variantes_: () => [] };
vm.createContext(ctx);
vm.runInContext([sacar('function tokProp_('), sacar('function fichaJson_('), sacar('function parqueoFicha_('), sacar('function infoPropiedad_('), sacar('function aplanar_('),
  sacar('const CONTENCION_BANCO_ = {'), sacar('function contencionPool_('), sacar('function esContencion_(')].join('\n'), ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'direccion.js'), 'utf8'), ctx);

const CASO = 'Ya di muchas vueltas y no encuentro, me dicen que acá no es, la ubicación me marca acá\nSi me pueden enviar la dirección exacta o qué poner en el mapa';
const base = { reservaConfirmada: true, propiedad: 'Z10 - Prueba - 1205', idioma: 'es', hoy: '2026-11-27', checkin: '2026-11-26', checkout: '2026-11-30', texto: CASO };
const MAPS = 'https://maps.app.goo.gl/PruebaMapa123', WAZE = 'https://waze.com/ul/hprueba123';

/* 1. El caso real */
const d = ctx.direccionHuesped_(base);
ok(d && d.direccion === '16 calle 8-28, zona 10, Edificio Prueba', 'el caso real toma la dirección de la ficha de Hola');
ok(d && d.maps === MAPS && d.waze === WAZE, 'trae Google Maps (sin el rastreo g_st) y Waze de la ficha');
ok(d && /16 calle 8-28/.test(d.texto) && d.texto.indexOf(MAPS) >= 0 && d.texto.indexOf(WAZE) >= 0 && /1205/.test(d.texto), 'el texto fijo trae dirección, apartamento y los dos enlaces');
ok(d && !/equipo/i.test(d.texto) && !/c[oó]digo/i.test(d.texto), 'el texto fijo no pasa el caso al equipo ni menciona códigos');
ok(!!ctx.direccionHuesped_(Object.assign({}, base, { texto: 'La ubicación que tienen acá en la app no es la del edificio' })), 'el segundo mensaje («la ubicación de la app no es la del edificio») también');
['¿Cuál es la dirección?', 'What is the address?', 'Estamos perdidos, ¿qué pongo en Waze?', "We can't find the building"].forEach(t =>
  ok(!!ctx.direccionHuesped_(Object.assign({}, base, { texto: t })), 'pide la dirección: «' + t + '»'));
const en = ctx.direccionHuesped_(Object.assign({}, base, { texto: 'What is the address?', idioma: 'en' }));
ok(en && /^The exact address is/.test(en.texto), 'en inglés, el texto fijo sale en inglés');

/* 2. Lo que sale siempre trae la dirección */
const cont = 'Te leo. Ya puse al equipo al tanto y en un momento te contactan por este chat.';
ok(ctx.direccionAsegurar_(cont, d, 'es') === d.texto, 'la contención del caso real se cambia por la dirección');
ok(ctx.direccionAsegurar_('Con gusto, ya te ayudo.', d, 'es').indexOf(MAPS) >= 0, 'un borrador sin el enlace recibe la dirección y los enlaces');
const bien = 'La dirección es 16 calle 8-28, zona 10.\n\nGoogle Maps:\n' + MAPS + '\n\nWaze:\n' + WAZE;
ok(ctx.direccionAsegurar_(bien, d, 'es') === bien, 'un borrador que ya trae los dos enlaces no se repite');
const r1 = ctx.direccionRespuesta_({ direccion: d, idioma: 'es' }, { texto: 'x', ok: false, problema: 'QA' });
ok(r1.ok && r1.texto === d.texto, 'un borrador retenido por el control de calidad deja la respuesta fija (no se queda sin respuesta)');
const r2 = ctx.direccionRespuesta_({ direccion: d, idioma: 'es' }, { texto: '', ok: true, silencio: true });
ok(r2.ok && r2.texto === d.texto && !r2.silencio, 'si el redactor se calla, sale la dirección');

/* 3. Cuándo no se toca */
ok(!ctx.direccionHuesped_(Object.assign({}, base, { propiedad: 'Z10 - SinDato - 101' })), 'sin dirección ni mapa en la ficha: sigue como antes (al equipo)');
ok(!ctx.direccionHuesped_(Object.assign({}, base, { reservaConfirmada: false })), 'sin reserva confirmada: no se da');
ok(!ctx.direccionHuesped_(Object.assign({}, base, { texto: 'Ya llegué al edificio pero no puedo entrar, la puerta no abre con el código' })), 'la puerta no abre: no es pregunta de dirección');
ok(!ctx.direccionHuesped_(Object.assign({}, base, { texto: '¿Qué tan lejos está el aeropuerto? ¿Me pasas la ubicación?' })), 'distancias a otros lugares: las responde distancia.js');
ok(!ctx.direccionHuesped_(Object.assign({}, base, { texto: '¿A qué hora es el check-out?' })), 'otra pregunta: no se toca');
ok(!ctx.direccionHuesped_(Object.assign({}, base, { hoy: '2026-12-02' })), 'después del checkout: no se toca');

/* 3b. Preguntó por una cosa y no por el edificio (27-dic-2026; Decisión 219). Frases inventadas. */
const cosa = (texto, previos) => ctx.direccionHuesped_(Object.assign({}, base, { texto, previos }));
ok(!cosa('No encuentro la tarjeta de acceso\nsolo me indican dónde la puedo encontrar'), 'la tarjeta de acceso no es la dirección del edificio (antes salía la dirección)');
ok(!cosa('no la encuentro', ['Buenas, ¿dónde dejaron la tarjeta de acceso?']), '«no la encuentro» se refiere a la tarjeta de su mensaje anterior, aunque Alma haya contestado en medio');
ok(!cosa('Where is it?', ['Hi, is there a key card for the elevator?']) && !cosa('Ya estoy en la ubicación, ¿y la llave?') && !cosa('¿Cuál es la ubicación de la tarjeta?'), 'igual en inglés, con la llave y si dice «ubicación de la tarjeta»');
ok(!!cosa('no lo encuentro', ['¿Dónde está la tarjeta?', 'No encuentro el edificio']), 'cuenta lo último que nombró: el edificio');
ok(!!cosa('¿Me pasas la dirección? ¿Y dónde está la tarjeta?') && !!cosa('no encuentro el edificio', ['¿y la llave?']) && !!cosa('Ya di muchas vueltas y no encuentro'), 'si pide la dirección con su nombre, sale como siempre');
{ const blo = (texto, previos) => ctx.previosBloque_({ texto, previos: previos || [] }), una = (t, p) => /No mandes la dirección/.test(blo(t, p)), dos = (t, p) => /Contesta las dos/.test(blo(t, p));
  ok(!una('¿Dónde es? Ya tengo la llave') && !una('Ya la tengo, ¿dónde es?', ['¿Dónde está la llave?']) && !una('I have the key, where is it?') && !una('Ya tengo la llave, no encuentro'), 'si ya tiene la llave, no la busca: nadie le niega la dirección');
  ok(!!cosa('Ya tengo la llave pero no encuentro'), 'y «ya tengo la llave pero no encuentro» recibe la dirección');
  ok(dos('¿Dónde queda?', ['¿Hay toallas?']) && dos('¿Dónde es? ¿Y la tarjeta?') && !una('¿Dónde queda?', ['¿Hay toallas?']), 'ante la duda («¿dónde queda?» después de las toallas), contesta las dos');
  ok(una('¿Dónde queda la tarjeta?') && una('No tengo la llave, ¿dónde está?') && una('Ya tengo la llave pero no la tarjeta, ¿dónde la encuentro?'), 'lo que sí busca sigue sin recibir la dirección del edificio'); }
{ const t = min => new Date(Date.parse('2026-11-27T20:00:00Z') - min * 60000).toISOString(), g = (texto, min) => ({ tipo: 'guest', texto, created: t(min) }); ctx.s_ = x => (x == null ? '' : String(x));
  const p = ctx.huespedPrevios_([g('viejísimo', 600), g('¿Y la tarjeta de acceso?', 12), { tipo: 'host', texto: 'Con gusto', created: t(11) }, g('solo me indican dónde la puedo encontrar', 0)], { texto: 'solo me indican dónde la puedo encontrar', ultimoGuestAt: t(0) });
  ok(p.length === 1 && p[0] === '¿Y la tarjeta de acceso?', 'los previos: lo que escribió en las 2 h de antes, sin el turno ni lo viejo');
  ok(ctx.direccionObjeto_('solo me indican dónde la puedo encontrar', p) === 'tarjeta' && /No mandes la dirección/.test(ctx.previosBloque_({ texto: 'solo me indican dónde la puedo encontrar', previos: p })), 'la IA recibe a qué se refiere «la»');
  ok(ctx.previosBloque_({ texto: '¿A qué hora es el check-out?', previos: [] }) === '', 'sin nada antes, el pedido a la IA no cambia');
  ok(/previosBloque_\(ctx\)/.test(sacar('function clasificar_(')) && /previosBloque_\(ctx\)/.test(sacar('function redactar_(')) && /ctx\.previos = huespedPrevios_/.test(sacar('function contexto_(')), 'el clasificador y el redactor los leen'); }

/* 4. La ficha del redactor */
const info = ctx.infoPropiedad_('Z10 - Prueba - 1205', 'es');
ok(/^Dirección exacta \(para el mapa\): 16 calle 8-28/m.test(info) && /^Google Maps: https:\/\/maps\.app\.goo\.gl/m.test(info) && /^Waze: https:\/\/waze\.com/m.test(info), 'la ficha que lee el redactor trae la dirección exacta y los dos enlaces');
ok(!/Otros datos de la ficha:[\s\S]*(address|maps|waze):/.test(info), 'sin repetirlos en «Otros datos de la ficha»');

/* 5. El cableado en procesarTurno_ */
const pt = sacar('function procesarTurno_(');
const iDir = pt.indexOf('direccionHuesped_(ctx)'), iRojo = pt.indexOf("if (ctx.nivel === 'ROJO')"), iRed = pt.indexOf('redactarVerificado_(ctx)');
ok(iDir > 0 && iRojo > iDir, 'procesarTurno_ decide la dirección antes de la rama ROJO (la que mandaba la contención)');
ok(iRed > 0 && pt.indexOf('direccionRespuesta_(ctx, red)') > iRed && pt.indexOf('direccionAsegurar_(red.texto') > iRed, 'y la asegura después de redactar');

/* 6. Anuncios con la dirección mal (pines de Hospitable inventados alrededor de un edificio) */
const A = [
  { n: 'Z10 - Prueba - 1205', lat: 14.5918438, lng: -90.505282, dir: '16 Calle, Guatemala City' },
  { n: 'Z10 - Prueba - 301', lat: 14.5918438, lng: -90.505282, dir: '16 Calle, Guatemala City' },
  { n: 'Z10 - Prueba - 1105', lat: 14.5943, lng: -90.5095, dir: '16 Calle 8-28, Guatemala City' },
  { n: 'Z10 - Prueba - 904', lat: 14.59431, lng: -90.50951, dir: '16 Calle 8-60, Guatemala City' },
  { n: 'Z10 - Prueba - 1104', lat: 14.59429, lng: -90.50949, dir: '16 Calle 8-28, Guatemala City' },
  { n: 'Z13 - Sola - 101', lat: 14.58, lng: -90.52, dir: 'Sin número' }
];
const rv = ctx.direccionRevisar_(A, FILAS), por = n => rv.malas.filter(m => m.propiedad === n)[0];
ok(por('Z10 - Prueba - 1205') && por('Z10 - Prueba - 1205').motivos.indexOf('pin_lejos') >= 0 && por('Z10 - Prueba - 1205').motivos.indexOf('sin_numero') >= 0, 'marca el pin a más de 200 m y la dirección sin número');
ok(rv.fichas_sin_direccion.indexOf('Z10 - Prueba - 904') >= 0 && rv.fichas_sin_direccion.indexOf('Z10 - Prueba - 1104') < 0, 'lista aparte los apartamentos cuya ficha no tiene dirección');
ok(ctx.dirNumero_('16 Calle 818, Guatemala') === '818' && ctx.dirNumero_('16 calle 8-18') === '818' && ctx.dirNumero_('2A Avenida 07-11') === '711' && ctx.dirNumero_('16 Calle, Guatemala') === '', 'el número de calle se lee con o sin guion');
ok(!por('Z10 - Prueba - 1104'), 'el anuncio bien puesto no sale');
ok(!por('Z13 - Sola - 101'), 'un edificio de un solo anuncio no se compara');
const f301 = Object.assign({}, A[1], { lat: 14.5943, lng: -90.5095, dir: '16 Calle 8-60, Guatemala City' });
const rv2 = ctx.direccionRevisar_([A[2], A[4], f301], FILAS);
ok(rv2.malas.some(m => m.propiedad === 'Z10 - Prueba - 301' && m.motivos.indexOf('otro_numero') >= 0), 'marca el anuncio con otro número de calle que la ficha');

process.exit(fallo);
