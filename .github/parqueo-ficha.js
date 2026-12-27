/* Prueba del parqueo en la ficha que ve Alma (apps-script/Código.js: parqueoFicha_, infoPropiedad_, aplicarSinConfirmar_).
   Corrección de Juan (7-dic-2026): un huésped preguntó qué número de parqueo tenía y Alma contestó «el número de espacio
   no lo tengo en la ficha», pero hola.spacioam.com se lo mostraba («Parqueo 13, sótano 1»). El Hub buscaba parkNum y Hola
   escribe parkNumber. Datos inventados (edificio «Prueba», sin huéspedes reales).
   1. Con parkNumber, la línea «Parqueo» empieza con «Espacio asignado: …» aunque no haya texto de llegada.
   2. El número no se repite si ya viene igual; las instrucciones (parkNote) y lo de afuera (parkExtInfo, parkLink) siguen.
   3. Sin nada escrito en la ficha, manda la base de conocimiento del edificio (precio, dónde se paga).
   4. «Otros datos de la ficha» ya no repite los campos park* ni hasParking.
   5. Sin reserva confirmada, el número de espacio no sale; el resto del parqueo sí.
   node .github/parqueo-ficha.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
function sacar(inicio) {
  const i = COD.indexOf(inicio); if (i < 0) throw new Error('no encontré ' + inicio + ' en Código.js');
  let j = COD.indexOf('{', i), n = 0;
  for (; j < COD.length; j++) { if (COD[j] === '{') n++; else if (COD[j] === '}' && --n === 0) break; }
  return COD.slice(i, j + 1);
}
const NOTA = 'Junto con la tarjeta encontrarás un control remoto; presiona el botón 2.';
const FICHAS = {
  'Z10 - Prueba - 1105': { unit: '1105', floor: '11', hasParking: 'yes', parkNumber: 'Parqueo 13 sótano 1', parkNote: NOTA },
  'Z10 - Prueba - 1206': { unit: '1206', hasParking: 'yes', parkNumber: 'Sótano 2, #71', std: { es: { parking: 'Sótano 2, #71' } } },
  'Z1 - Afuera - 1102': { unit: '1102', hasParking: 'no', parkOption: 'yes', parkOwnership: 'third', parkExtInfo: 'Hay parqueo de un tercero en el edificio.', parkLink: 'https://ejemplo.test/parqueo' },
  'Z1 - SinDato - 1104': { unit: '1104', hasParking: 'no', parkOption: 'no' }
};
const FILAS = Object.keys(FICHAS).map(k => ({ property_name: k, info_json: JSON.stringify(FICHAS[k]) }));
const KB = 'No incluye parqueo. En el edificio hay parqueo de pago, Q100 por noche.';
const ctx = { console, JSON, Math, String, Number, Object, Array, RegExp, Date,
  CFG: { TAB_PROPIEDADES: 'PropiedadesInfo' }, leerTabla_: () => FILAS, kbParqueo_: () => KB, fugaSinConfirmar_: () => false };
vm.createContext(ctx);
vm.runInContext(['function tokProp_(', 'function fichaJson_(', 'function parqueoFicha_(', 'function infoPropiedad_(', 'function aplanar_(',
  'var RX_CLAVE_KB_', 'var RX_ACCESO_KB_', 'function clavesFicha_(', 'function tokensPrivados_(', 'function conocimientoPublico_(', 'function aplicarSinConfirmar_(', 'function propiedadPublica_(', 'function fichaSinConfirmar_('].map(sacar).join('\n'), ctx);
const linea = nombre => (ctx.infoPropiedad_(nombre, 'es').match(/^Parqueo: (.*)$/m) || [])[1] || '';

/* 1. El caso real: número sin texto de llegada */
const l1 = linea('Z10 - Prueba - 1105');
ok(/^Espacio asignado: Parqueo 13 sótano 1/.test(l1), 'con parkNumber, la línea Parqueo empieza con el número de espacio (' + l1.slice(0, 60) + ')');
ok(l1.indexOf(NOTA) > 0, 'las instrucciones del parqueo (parkNote) siguen en la línea');
ok(!/sin dato/.test(l1), 'ya no dice «sin dato» cuando Hola tiene el número');
/* 2. Sin repetir */
const l2 = linea('Z10 - Prueba - 1206');
ok(l2.split('Sótano 2, #71').length === 3 || l2.split('Sótano 2, #71').length === 2, 'el número no aparece más de dos veces');
const l3 = linea('Z1 - Afuera - 1102');
ok(/tercero/.test(l3) && /https:\/\/ejemplo\.test\/parqueo/.test(l3), 'sin parqueo propio: lo de afuera (parkExtInfo) y el enlace para pagar');
/* 3. Sin nada escrito: la base */
ok(linea('Z1 - SinDato - 1104') === KB, 'sin nada escrito en la ficha, manda la base de conocimiento del edificio');
/* 4. Otros datos */
const otros = (ctx.infoPropiedad_('Z10 - Prueba - 1105', 'es').split('Otros datos de la ficha:')[1] || '');
ok(!/park|hasParking/i.test(otros), '«Otros datos» ya no repite los campos del parqueo');
/* 5. Sin reserva confirmada */
const c = { propiedad: 'Z10 - Prueba - 1105', propiedadInfo: ctx.infoPropiedad_('Z10 - Prueba - 1105', 'es') };
ctx.aplicarSinConfirmar_(c);
ok(!/13 sótano|Espacio asignado/.test(c.propiedadInfo), 'sin reserva confirmada, el número de espacio no sale');
ok(c.propiedadInfo.indexOf(NOTA) > 0, 'sin reserva confirmada, el resto del parqueo sí');
process.exit(fallo);
