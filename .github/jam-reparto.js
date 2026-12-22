/* EL REPARTO DE JAM STUDIO (Juan, 14-dic-2026; Decisión 152 (docs/decisiones/152-reparto-de-jam-studio.md)).
   Lo que Juan eligió y no se puede perder sin que alguien se entere:
   1. Alma se queda el 20 % de lo neto; el 80 % va a quienes tocaron.
   2. Entran al reparto quienes tocaron 5 min o más (también quien abrió; si tocó sola o solo, se lleva todo).
   3. Quien abrió (el anfitrión) tiene 25 % fijo del 80 % y siempre se lleva lo más.
   4. El resto por puntos: 40 % tiempo + 60 % reacciones en sus momentos; sin reacciones propias ni de bots.
   5. Piso de 5 % para quien entra; las partes suman 100 % y todos aceptan las mismas partes antes de publicar.
   6. Con cuenta propia, las vistas son de quien publica: el 20 % solo por la canción.
   7. Todo en enteros; los céntimos del redondeo van a la parte más grande.
   node .github/jam-reparto.js */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const R = require(path.join(RAIZ, 'js/jam-reparto-reglas.js'));
const suma = (p) => p.reduce((s, x) => s + x.bp, 0);
const de = (p, id) => p.find((x) => x.id === id) || { bp: -1 };

// Las constantes que Juan eligió
ok(R.ALMA === 2000 && R.TOTAL === 10000, 'Alma se queda el 20 % (2000 de 10 000 puntos básicos)');
ok(R.ANFITRION === 2500 && R.PISO === 500 && R.MIN_SEGUNDOS === 300, 'quien abrió 25 % fijo, piso 5 %, 5 min para entrar');
ok(R.PESO_TIEMPO === 40 && R.PESO_REACCION === 60, 'los puntos son 40 % tiempo + 60 % reacciones');

// Solo
let r = R.propuesta([{ id: 'h', anfitrion: true, segundos: 120 }], []);
ok(r.ok && r.partes.length === 1 && r.partes[0].bp === 10000, 'quien toca sola o solo se lleva todo el 80 %');

// Sin anfitrión o con dos: no hay propuesta
ok(!R.propuesta([{ id: 'a', segundos: 900 }]).ok && !R.propuesta([{ id: 'a', anfitrion: true, segundos: 900 }, { id: 'b', anfitrion: true, segundos: 900 }]).ok,
  'sin quien abrió, o con dos, no hay propuesta (error «anfitrion»)');

// Menos de 5 min: fuera
r = R.propuesta([{ id: 'h', anfitrion: true, segundos: 1200 }, { id: 'a', segundos: 299 }, { id: 'b', segundos: 600 }], []);
ok(r.ok && r.fuera.join() === 'a' && !r.partes.some((p) => p.id === 'a'), 'quien tocó menos de 5 min no entra al reparto');

// Dos iguales sin reacciones: quien abrió 25 % + la mitad del 75 %
r = R.propuesta([{ id: 'h', anfitrion: true, segundos: 600 }, { id: 'a', segundos: 600 }], []);
ok(de(r.partes, 'h').bp === 6250 && de(r.partes, 'a').bp === 3750, 'dos que tocan lo mismo: quien abrió 62,5 % (25 + 37,5) y el otro 37,5 %');

// Quien abrió siempre es el que más se lleva, aunque otro toque más y tenga todas las reacciones
const ev = []; for (let i = 0; i < 50; i++) ev.push({ a: 'a', de: 'fan' + i, tipo: 'vista', bot: false }, { a: 'a', de: 'fan' + i, tipo: 'reaccion', bot: false });
r = R.propuesta([{ id: 'h', anfitrion: true, segundos: 300 }, { id: 'a', segundos: 3600 }], ev);
ok(r.ok && de(r.partes, 'h').bp >= de(r.partes, 'a').bp && suma(r.partes) === 10000, 'quien abrió siempre se lleva lo más, aunque otro toque 12 veces más y tenga todas las reacciones');

// Reacciones propias y de bots no cuentan
const tramposo = [];
for (let i = 0; i < 99; i++) tramposo.push({ a: 'b', de: 'b', tipo: 'reaccion', bot: false }, { a: 'b', de: 'x' + i, tipo: 'vista', bot: true }, { a: 'b', de: 'y' + i, tipo: 'comentario' });
const v = R.reaccionesValidas(tramposo, [{ id: 'b' }]);
ok(v.b.reaccion === 0 && v.b.vista === 0 && v.b.comentario === 0, 'no cuentan las reacciones propias, las de bots ni las que no dicen que no son de un bot');
const tres = [{ id: 'h', anfitrion: true, segundos: 900 }, { id: 'a', segundos: 900 }, { id: 'b', segundos: 900 }];
ok(JSON.stringify(R.propuesta(tres, tramposo).partes) === JSON.stringify(R.propuesta(tres, []).partes), 'las reacciones que no cuentan no mueven el reparto');

// Las reacciones sí mueven: 60 % por reacción
r = R.propuesta(tres, [{ a: 'b', de: 'f1', tipo: 'comentario', bot: false }]);
ok(de(r.partes, 'b').bp > de(r.partes, 'a').bp, 'con el mismo tiempo, quien tuvo reacciones en su momento se lleva más');

// Piso de 5 %
r = R.propuesta([{ id: 'h', anfitrion: true, segundos: 36000 }, { id: 'a', segundos: 300 }, { id: 'b', segundos: 36000 }, { id: 'c', segundos: 36000 }], []);
ok(r.partes.every((p) => p.bp >= 500) && suma(r.partes) === 10000, 'nadie que entró baja de 5 % y todo suma 100 %');

// Muchas combinaciones al azar (con semilla): siempre suma 100 %, piso, quien abrió primero, y pasa la validación
let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
let bien = true;
for (let k = 0; k < 400; k++) {
  const n = 1 + Math.floor(rnd() * 30), ps = [];
  for (let i = 0; i < n; i++) ps.push({ id: 'p' + i, anfitrion: i === 0, segundos: i === 0 ? 300 + Math.floor(rnd() * 4000) : Math.floor(rnd() * 4000) });
  const evs = []; const m = Math.floor(rnd() * 60);
  for (let j = 0; j < m; j++) evs.push({ a: 'p' + Math.floor(rnd() * n), de: 'f' + j, tipo: R.TIPOS[Math.floor(rnd() * 3)], bot: rnd() < 0.2 });
  const x = R.propuesta(ps, evs);
  const acep = {}; x.partes.forEach((p) => { acep[p.id] = R.huella(x.partes); });
  const val = R.validarPartes(x.partes, acep);
  const h = x.partes.find((p) => p.anfitrion) || { bp: 0 };
  if (!x.ok || suma(x.partes) !== 10000 || !val.ok || x.partes.some((p) => p.bp > h.bp) || (x.partes.length > 1 && h.bp < 2500)) { bien = false; console.log(JSON.stringify({ ps, x, val })); break; }
}
ok(bien, '400 sesiones al azar de 1 a 30 personas: siempre suma 100 %, con piso, quien abrió primero y con su 25 % entero, y la propuesta pasa su propia validación');

// Más tiempo o más reacciones nunca dan menos parte (aunque pase a quien abrió: entonces empatan)
let mono = true, antes = -1;
for (let sb = 300; sb <= 20000; sb += 300) {
  const x = R.propuesta([{ id: 'h', anfitrion: true, segundos: 600 }, { id: 'b', segundos: sb }, { id: 'c', segundos: 900 }], []);
  const b = de(x.partes, 'b').bp; if (b < antes) mono = false; antes = b;
}
antes = -1;
for (let k = 0; k <= 40; k++) {
  const evs = []; for (let j = 0; j < k; j++) evs.push({ a: 'b', de: 'f' + j, tipo: 'reaccion', bot: false });
  evs.push({ a: 'c', de: 'g', tipo: 'reaccion', bot: false });
  const x = R.propuesta([{ id: 'h', anfitrion: true, segundos: 600 }, { id: 'b', segundos: 600 }, { id: 'c', segundos: 600 }], evs);
  const b = de(x.partes, 'b').bp; if (b < antes) mono = false; antes = b;
}
ok(mono, 'más tiempo o más reacciones nunca dan menos parte (si alguien pasa a quien abrió, quedan empatados)');
r = R.propuesta([{ id: 'h', anfitrion: true, segundos: 600 }, { id: 'b', segundos: 7200 }], ev);
ok(de(r.partes, 'h').bp === de(r.partes, 'b').bp, 'quien toca mucho más que quien abrió queda empatado con él, no por debajo');

// Con mucha gente el 25 % de quien abrió no se toca: el piso baja
for (const n of [16, 17, 26]) {
  const ps = [{ id: 'h', anfitrion: true, segundos: 300 }]; for (let i = 1; i < n; i++) ps.push({ id: 'p' + i, segundos: 300 });
  const x = R.propuesta(ps, []);
  ok(x.ok && de(x.partes, 'h').bp >= 2500 && x.partes.every((p) => p.bp >= R.pisoPara(n)) && suma(x.partes) === 10000,
    'con ' + n + ' personas quien abrió conserva su 25 % y los demás tienen el piso que cabe (' + R.textoParte(R.pisoPara(n)) + ')');
}

// Datos malos: error claro, nunca en silencio
ok(R.propuesta([], []).error === 'vacio', 'sin nadie: error «vacio»');
ok(R.propuesta([{ id: 'h', anfitrion: true, segundos: 900 }, null], []).error === 'ids', 'algo que no es una persona en la lista: error «ids», no se descarta en silencio');
const mil = [{ id: 'h', anfitrion: true, segundos: 900 }]; for (let i = 0; i < 7600; i++) mil.push({ id: 'm' + i, segundos: 900 });
ok(R.propuesta(mil, []).error === 'muchos', 'con tanta gente que no cabe un punto básico para cada una: error «muchos»');
ok(R.propuesta([{ id: 1, anfitrion: true, segundos: 900 }, { id: '1', segundos: 900 }], []).error === 'ids', 'ids repetidos (1 y «1»): error «ids», nadie desaparece');
ok(R.propuesta([{ id: 'h', anfitrion: true, segundos: 900 }, { id: 'b', segundos: Infinity }], []).error === 'segundos' &&
  R.propuesta([{ id: 'h', anfitrion: true, segundos: 900 }, { id: 'b', segundos: '600' }], []).error === 'segundos', 'segundos que no son un entero: error «segundos»');
ok(R.propuesta([{ id: 'h', anfitrion: true, segundos: 10 }, { id: 'b', segundos: 3600 }], []).error === 'anfitrion_corto', 'los 5 min valen también para quien abrió: con menos, error «anfitrion_corto»');

// Una persona cuenta una vez; quienes tocaron no se reaccionan entre ellos
const inflar = []; for (let i = 0; i < 1000; i++) inflar.push({ a: 'b', de: 'fan', tipo: 'comentario', bot: false });
ok(R.reaccionesValidas(inflar, [{ id: 'b' }]).b.comentario === 1, 'mil comentarios de la misma persona cuentan como uno');
ok(R.reaccionesValidas([{ a: 'b', de: 'c', tipo: 'reaccion', bot: false }], [{ id: 'b' }, { id: 'c' }]).b.reaccion === 0, 'quienes tocaron en la sesión no suman reacciones entre ellos');

const corto = [{ id: 'h', anfitrion: true, segundos: 600 }, { id: 'a', segundos: 600 }, { id: 'c', segundos: 600 }, { id: 'x', segundos: 200 }];
ok(JSON.stringify(R.propuesta(corto, [{ a: 'a', de: 'x', tipo: 'comentario', bot: false }]).partes) === JSON.stringify(R.propuesta(corto, []).partes),
  'quien tocó menos de 5 min tampoco suma reacciones a los demás');

// Aceptar antes de publicar; si cambian, todos de nuevo
const partes = [{ id: 'h', anfitrion: true, bp: 6000 }, { id: 'a', bp: 4000 }];
ok(R.validarPartes(partes, { h: R.huella(partes) }).error === 'aceptar', 'sin la aceptación de todos no se publica');
const cambio = [{ id: 'h', anfitrion: true, bp: 5000 }, { id: 'a', bp: 5000 }];
ok(R.validarPartes(cambio, { h: R.huella(partes), a: R.huella(partes) }).error === 'aceptar', 'si las partes cambian, la aceptación vieja ya no vale');
ok(R.validarPartes(cambio, { h: R.huella(cambio), a: R.huella(cambio) }).ok, 'de común acuerdo se puede ajustar (empate con quien abrió vale)');
ok(R.validarPartes([{ id: 'h', anfitrion: true, bp: 4000 }, { id: 'a', bp: 6000 }], null).error === 'anfitrion_mayor', 'ni de común acuerdo alguien pasa a quien abrió');
ok(R.validarPartes([{ id: 'h', anfitrion: true, bp: 9700 }, { id: 'a', bp: 300 }], null).error === 'piso', 'ni de común acuerdo alguien baja del piso de 5 %');
ok(R.validarPartes([{ id: 'h', anfitrion: true, bp: 6000 }, { id: 'a', bp: 3999 }], null).error === 'suma', 'las partes tienen que sumar 100 %');

// El dinero
let d = R.repartir(10001, [{ id: 'h', anfitrion: true, bp: 6250 }, { id: 'a', bp: 3750 }]);
ok(d.ok && d.alma === 2000 && d.participantes[0].centavos + d.participantes[1].centavos === 8001, 'Alma 20 % hacia abajo (2000 de 10 001 céntimos) y el resto completo a quienes tocaron');
ok(d.participantes[1].centavos === 3000 && d.participantes[0].centavos === 5001, 'el céntimo que sobra del redondeo va a la parte más grande');
ok([10.5, -1, null, '100', 1e20].every((n) => !R.repartir(n, partes).ok), 'el neto va en céntimos enteros, nunca negativo, vacío, en texto ni fuera de los enteros seguros');
ok(!R.repartir(100, [{ id: 'h', anfitrion: true, bp: 9000 }]).ok, 'no se reparte con partes que no suman 100 %');

// La cuenta
ok(R.aplicaVeinte('cancion', 'propia') && R.aplicaVeinte('cancion', 'alma'), 'la canción siempre paga el 20 % (la registra Alma con el distribuidor)');
ok(R.aplicaVeinte('redes', 'alma') && !R.aplicaVeinte('redes', 'propia') && !R.aplicaVeinte('streaming', 'propia'), 'con su propia cuenta, las vistas son de quien publica');
ok(R.aplicaVeinte('otra', 'alma') === null, 'una vía que no existe no dice «no cobra»: devuelve null');
ok(R.REDES_PRIMERO.join() === 'youtube,tiktok', 'las redes primero: YouTube y TikTok');

// Nadie más hace la cuenta: el 20 % y el 80 % solo viven en js/jam-reparto-reglas.js
const otros = ['js/jam-vivo.js', 'js/jam-vivo-reglas.js', 'apps-script/jamvivo.js'].filter((f) => fs.existsSync(path.join(RAIZ, f)));
ok(otros.every((f) => !/\b0\.8\b|\b0\.2\b\s*\*|\*\s*0\.2\b|80\s*\/\s*100|20\s*\/\s*100/.test(fs.readFileSync(path.join(RAIZ, f), 'utf8'))),
  'el En vivo no calcula el reparto por su cuenta: lo pide a JamRepartoReglas');

ok(R.textoParte(2500) === '25 %' && R.textoParte(1234) === '12,34 %' && R.textoParte(505) === '5,05 %', 'la parte se lee en español: «12,34 %»');
process.exit(fallo);
