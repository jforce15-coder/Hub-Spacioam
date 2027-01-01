/* EL TABLERO OFICIAL (docs/specs/tablero-oficial.md, T1 y T2; Juan, 5-dic-2026: el iPad «Así está perfecto» y B para el
   teléfono). Reemplaza a .github/tablero-movil.js: el Tablero del teléfono de antes y el bento del reposo se retiraron.
   Sin navegador, con dobles (corre en cada PR):
   1. Un solo tablero: alma/inicio.html carga js/alma-tablero.js; ni #tb-asoma, ni html.tbm-on, ni AlmaBento.movil o
      mostrar; js/alma-bento.js ya no arma el reposo (nunca dos tableros vivos ni un interruptor entre el viejo y el nuevo).
   2. El botón redondo del Tablero (#tb-b-tablero, sólido) va primero en la barra de abajo, en el teléfono, el iPad y la
      computadora (una sola disposición del inicio, Juan 11-dic-2026; .github/una-disposicion.js); AlmaTablero lo toma al
      soltar el dedo. «‹ Alma», la tecla T y Esc cierran.
   3. El acomodo: ACOMODOS a, b y c como datos, A de fábrica. Corrido con dobles: en el iPad (1024 × 1366 y 1366 × 1024)
      una rejilla de 6 columnas y en el teléfono (390 × 844) 2 columnas; ningún bloque encima de otro ni fuera del ancho.
   4. La roca: se achica en su lugar y luego viaja (SANav.escena con su tamaño ya chico: 74 px en el iPad, 46 en el
      teléfono); el Tablero va dentro de la capa de la roca, debajo de ella.
   5. Toda hora en 12 horas: la hora de arriba sale de SAHora (js/sa-hora.js), sin formatos propios.
   6. La acción «tablero» (apps-script/tableroalma.js): solo administradores, con huella como «inicio», y su case en Código.js.
   7. T2 · el clima: kpClima_ (sin copiarla), solo números y textos limpios; sin clima, «Sin clima por ahora».
   8. La barra del teléfono dice su nombre (Juan, 10-dic-2026): carrusel con lente y la Gota del Tablero (filtro «goo» solo
      sobre la gota, sin backdrop-filter ni will-change), en el único bucle; el iPad igual; ir() marca aria-current.
   9. Música (#1499; Juan, 12-dic-2026: «me aparece un pop-up… me debería aparecer toda la pantalla completa»): abre siempre
      la pantalla Música del Tablero, a pantalla completa con Alma abajo a la izquierda; va en el menú (Decisión 047).
   Con navegador (node .github/tablero.js --navegador; necesita playwright): abre el inicio a 1024 × 1366 y a 390 × 844, sin
   bento del reposo; el botón redondo abre el Tablero, la roca queda a la vista y nada la tapa; «‹ Alma» lo cierra. En el
   teléfono la píldora dice «Tablero» (la primera opción, como en el inicio); al tocar Música dice «Música» y «Tablero» se escondió.
   9. El Tablero sale de su botón con el Motion Insignia (Juan, 10-dic-2026, #1514): a los 200 ms hay una .sa-crece a medio
   crecer, a los 900 ms ya se fue; al cerrar se encoge al botón y el botón vuelve. Con «reducir movimiento», sin gota.
   10. El inicio libre (Juan, 11-dic-2026, en el iPad: después de hablar con Alma «toca Tablero y no pasa nada»): una
   llamada (con una sesión de prueba), minimizarla con el anillo (deslizar arriba), y ahí la barra se aparta (no recibe el
   dedo) y la tecla T no abre en silencio: lo dice; al colgar, la roca vuelve a su reposo, a la vista, la barra vuelve y
   tocar el Tablero lo abre. También: con la roca sin su reposo y sin llamada, tocar el Tablero la devuelve y abre.
   11. La franja por papel del aparato: el iPad (se presenta como Mac con pantalla táctil) pone Música primero y Navegación
   al final; el teléfono, Traducción y Navegación primero (data-aparato casa o calle).
   12. Lectura (Juan, 12-dic-2026: «sí» a su pantalla): la tabla del menú la abre como pantalla del Tablero (solo el
   principal); la acción «tablero_lectura» sale de la Lectura del Kindle (lecturaDoc_ y lecturaVista_, nunca otra fuente),
   corrida con dobles: el que no es principal no ve nada, sin edición dice vacía, la misma versión no viaja, solo fotos
   https y «Leer completo» trae el texto limpio de esa pieza.
   node .github/tablero.js [--navegador] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const INI = leer('alma/inicio.html'), TAB = leer('js/alma-tablero.js'), BEN = leer('js/alma-bento.js'), HORA = leer('js/sa-hora.js');
const API = leer('apps-script/tableroalma.js'), COD = leer('apps-script/Código.js');

/* 1 · un solo tablero */
ok(/<script src="\.\.\/js\/alma-tablero\.js\?v=[^"]+"><\/script>/.test(INI), '1 · alma/inicio.html carga el Tablero oficial (js/alma-tablero.js)');
ok(!/id="tb-asoma"|tbm-on|AlmaBento\.(movil|mostrar|datos|areas)\(|\.bvm\b|data-tb="a"|data-tb="c"/.test(INI),
  '1 · sin el Tablero de antes: ni la tarjeta que asoma, ni html.tbm-on, ni AlmaBento.movil/mostrar, ni las maneras a y c');
ok(!/function (piezasReposo|piezasTablero|movil|movilPintar|datosReposo)\b/.test(BEN) && !/\b(movil|mostrar|movilAbierto|movilAcomodo):/.test(BEN),
  '1 · js/alma-bento.js ya no arma el bento del reposo ni el Tablero del teléfono');
ok(!/window\.AlmaTablero\s*=/.test(INI) && /if \(w\.AlmaTablero && w\.AlmaTablero\.oficial\) return;/.test(TAB), '1 · un solo AlmaTablero: el de js/alma-tablero.js (la página no arma otro)');

/* 2 · el botón redondo */
ok(/<nav class="tb-barra"[^>]*><div class="tb-apps" id="tb-apps"[^>]*><button type="button" id="tb-b-tablero" data-fisica="bloque" data-material="solido"/.test(INI), '2 · el botón del Tablero va primero en el menú de abajo y es sólido');
ok(/BI\.menu = SAMenu\.crear\(fr, \{/.test(TAB) && !/#tb-b-tablero \{[^}]*(position: fixed|width:)/.test(INI),
  '2 · el Tablero es la primera opción del menú único del inicio (SAMenu), sin un tamaño propio ni suelto (T6 de specs/2026-12-11-menu-unico)');
ok(/function boton\(\) \{ return d\.getElementById\("tb-b-tablero"\); \}/.test(TAB) && /toque\(boton\(\), abrir\)/.test(TAB) && /function toque\(b, fn\)[\s\S]{0,700}"pointerup"/.test(TAB),
  '2 · AlmaTablero abre con el botón al soltar el dedo (pointerup)');
ok(/\.tbo-volver"\)\.addEventListener\("click", function \(\) \{ cerrar\(\); \}\)/.test(TAB) && /e\.key === "t" \|\| e\.key === "T"/.test(TAB) && /e\.key === "Escape" && T\.abierto\) cerrar\(\)/.test(TAB),
  '2 · «‹ Alma», la tecla T y Esc cierran el Tablero');

/* 3 · el acomodo, con dobles */
function nodo() {
  return { style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null,
    addEventListener() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], innerHTML: '', textContent: '' };
}
function caja(W, H, o) {
  o = o || {};
  const html = nodo(), hora = nodo(), escenas = [], store = {}, porId = { 'tb-hora': hora };
  html.clientWidth = W;
  const document = { documentElement: html, readyState: 'complete', currentScript: { src: 'https://hub.spacioam.com/js/alma-tablero.js?v=x' },
    getElementById: (i) => porId[i] || null, querySelector: () => null, querySelectorAll: () => [], createElement: nodo, head: nodo(), body: nodo(), addEventListener() {} };
  const window = { document, innerWidth: W, innerHeight: H, matchMedia: () => ({ matches: false }), addEventListener() {}, requestAnimationFrame: () => 1,
    SANav: { escena: (e) => escenas.push(e), datos: () => o.datos || null } };
  const ctx = { window, document, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    setTimeout: (f, ms) => { if (!ms) f(); return 0; }, clearTimeout() {}, setInterval() { return 0; }, requestAnimationFrame: () => 1, getComputedStyle: () => ({ getPropertyValue: () => '' }),
    console, Intl, Date, Math, JSON, String, Number, Object, Array, RegExp, Promise, isFinite, parseInt };
  window.window = window; window.localStorage = ctx.localStorage;
  vm.createContext(ctx);
  vm.runInContext(HORA, ctx); window.SAHora = ctx.window.SAHora || ctx.SAHora;
  vm.runInContext(TAB, ctx);
  return { T: window.AlmaTablero, hora, escenas, window };
}
const c0 = caja(1024, 1366);
ok(c0.T && typeof c0.T.abrir === 'function' && typeof c0.T.cerrar === 'function' && typeof c0.T.abierto === 'function', '3 · AlmaTablero.abrir, cerrar y abierto');
ok(c0.T && c0.T.acomodo() === 'a' && JSON.stringify(c0.T.acomodos()) === '["a","b","c"]', '3 · los acomodos A, B y C son datos (ACOMODOS) y A es el de fábrica');
function encima(hs) {
  const ks = Object.keys(hs).filter((k) => hs[k] && typeof hs[k] === 'object');
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const a = hs[ks[i]], b = hs[ks[j]];
    if (a.g !== b.g) continue;
    if (a.x < b.x + b.w - .5 && b.x < a.x + a.w - .5 && a.y < b.y + b.h - .5 && b.y < a.y + a.h - .5) return ks[i] + ' y ' + ks[j];
  }
  return '';
}
for (const [W, H] of [[1024 - 134, 1366 - 28], [1366 - 134, 1024 - 28]]) {
  for (const k of ['a', 'b', 'c']) {
    const p = c0.T.plano(W, H, false, k), hs = p.hs, ks = Object.keys(hs);
    const cw = (W - 14 * 5) / 6, cols = ks.every((x) => { const c = (hs[x].x - (k === 'c' ? hs[x].g * (W + 40) : 0)) / (cw + 14); return Math.abs(c - Math.round(c)) < .01 && Math.round(c) + Math.round((hs[x].w + 14) / (cw + 14)) <= 6; });
    const o = encima(hs), dentro = ks.every((x) => hs[x].y >= -.5 && hs[x].y + hs[x].h <= H + .5);
    ok(ks.length >= 9 && cols && !o && dentro, `3 · iPad ${W + 134} × ${H + 28}, acomodo ${k.toUpperCase()}: rejilla de 6 columnas, ${ks.length} bloques, ninguno encima de otro${o ? ' (chocan ' + o + ')' : ''}`);
  }
}
for (const k of ['a', 'b', 'c']) {
  const W = 390 - 16, p = c0.T.plano(W, 844, true, k), hs = p.hs, ks = Object.keys(hs);
  const half = (W - 10) / 2, cols = ks.every((x) => { const b = hs[x], x0 = b.x - (k === 'c' ? b.g * (W + 40) : 0); return (Math.abs(b.w - W) < .5 && Math.abs(x0) < .5) || (Math.abs(b.w - half) < .5 && (Math.abs(x0) < .5 || Math.abs(x0 - half - 10) < .5)); });
  const o = encima(hs);
  ok(ks.length >= 9 && cols && !o && (k !== 'a' || (!hs.guate && p.gua === 'dentro')), `3 · teléfono 390 × 844, acomodo ${k.toUpperCase()}: 2 columnas (lo largo en las 2, lo corto en 1), ninguno encima de otro${o ? ' (chocan ' + o + ')' : ''}`);
}
{
  const a = c0.T.plano(890, 1338, false, 'a').hs, t = c0.T.plano(374, 844, true, 'a').hs;
  ok(a.valencia.tam === '4x1' && a.valencia.y === 0 && t.valencia.y === 0 && t.valencia.w === 374, '3 · A: Valencia arriba en 4 columnas (iPad) y en las 2 (teléfono), con Guatemala y el clima dentro');
}

/* 2b · la barra del inicio (Juan, 10-dic-2026; Hub #1513): Tablero fijo a la izquierda, en medio la franja de apps con
   scroll de lado y el Centro de mando fijo a la derecha. Las apps y su orden salen de la tabla única (APPS y ORDEN_MENU de
   js/alma-tablero.js, Decisión 047; el orden lo revisa .github/una-disposicion.js) */
{
  const nav = (/<nav class="tb-barra"[\s\S]*?<\/nav>/.exec(INI) || [''])[0];
  const iT = nav.indexOf('id="tb-b-tablero"'), iF = nav.indexOf('<div class="tb-apps"'), iP = nav.indexOf('id="tb-b-pend"');
  ok(iF >= 0 && iT > iF && iP > iT && nav.lastIndexOf('</div>', iP) > iT, '2b · la barra: el menú (Tablero primero y luego las apps) · Centro de mando aparte, en ese orden');
  ok(!/data-app="/.test(nav) && /menuBotones\(false\)\.forEach\(function \(b\) \{ fr\.appendChild\(b\);/.test(TAB),
    '2b · la franja no trae botones escritos en el HTML: los arma menuBotones() desde la tabla única (los mismos que el menú del Tablero)');
  ok(/\.tb-apps \{ display: none; \}/.test(INI) && /\n  html\[data-tb="b"\] \.tb-apps \{ display: block; \}/.test(INI) && !/\.tb-barra \.tb-apps button \{/.test(INI),
    '2b · el menú en todos los tamaños; los botones los acomoda SAMenu (si no caben, el menú se desliza), sin reglas propias');
  ok(/\.tb-barra #tb-b-pend \{ flex: none; margin-left: auto; width: calc\(52px \* var\(--ini-k\)\); height: calc\(52px \* var\(--ini-k\)\);/.test(INI),
    '2b · el Centro de mando es un círculo de 52 px (× --ini-k) fijo en su esquina, fuera del menú');
  ok(/html\.tbo-on :is\([^)]*\.tb-apps[^)]*\) \{ visibility: hidden !important;/.test(INI), '2b · con el Tablero abierto la franja también se va');
  ok(/menuBotones\(false\)\.forEach\(function \(b\) \{ fr\.appendChild\(b\); toque\(b, /.test(TAB), '2b · los botones de la franja abren con toque(): deslizar no abre nada');
}

/* 4 · la roca */
ok(/SANav\.escena\(\{ x: \(h\.x \+ h\.w \/ 2\) \/ W, y: \(h\.y \+ h\.h \/ 2\) \/ H, s: T\.tel \? 46 : 74 \}\)/.test(TAB),
  '4 · la roca va al hueco del menú con su tamaño chico (74 px iPad · 46 px teléfono); SANav.escena la achica en su lugar y nunca cambia de tamaño al viajar');
ok(/var bg = r\.querySelector\("\.san-ov-bg"\); r\.insertBefore\(T\.el, bg \? bg\.nextSibling : r\.firstChild\)/.test(TAB) && !/\.tbo\{[^}]*z-index/.test(TAB),
  '4 · el Tablero va dentro de la capa de la roca, justo encima del fondo y debajo de la roca (sin z-index propio)');
ok(/html\.tbo-on :is\(\.ajustes, \.tb-barra, \.tb-barra button[^)]*\) \{ visibility: hidden !important; pointer-events: none !important; \}/.test(INI),
  '4 · con el Tablero abierto la barra se va con visibility (con opacity seguía recibiendo toques encima de la roca)');

/* 5 · 12 horas */
const sinHoras = /toLocaleTimeString|hour12\s*:\s*false|hourCycle|\bhour\s*:/.test(TAB);
ok(!sinHoras && /function hora\(\) \{ return w\.SAHora; \}/.test(TAB), '5 · el Tablero no arma horas propias: todo sale de SAHora (12 horas)');
{
  /* la hora de arriba del inicio es la Tarjeta de la hora (.github/tarjeta-hora.js): sus horas salen de SAHora */
  const ks = [...String(c0.hora.innerHTML || '').matchAll(/<button type="button" class="th-p[^"]*" data-th="([a-z]+)"/g)].map((m) => m[1]);
  ok(ks.join() === 'valencia,fecha,guate,clima' && /thPintar\(ahora, v, g, forzar\)/.test(TAB) && /H\.texto\(ahora, ZG\)/.test(TAB),
    '5 · la hora de arriba del inicio (la Tarjeta de la hora: ' + ks.join(' · ') + ') sale de SAHora, en 12 horas');
}

/* 6 · la acción «tablero» */
ok(/case 'tablero': return json_\(tableroAlmaApi_\(ses, body\)\);/.test(COD), '6 · Código.js: la acción de sesión «tablero» (tableroalma.js)');
function cajaApi(o) {
  o = o || {};
  const ctx = { console: { log() {}, error() {} }, JSON, Math, String, Number, Object, isFinite,
    adminPorEmail_: (e) => ({ email: e }), esAdminOp_: (a) => !!(a && /admin/.test(a.email)), areasAdmin_: () => null,
    pcHuella_: (r) => 'h' + JSON.stringify(r).length, kpZonaJuan_: () => 'Europe/Madrid',
    kpClima_: () => { if (o.falla) throw new Error('x'); return o.clima; },
    llavesAdmin_: (ses) => (ses && /ppal/.test(ses.email) ? { principal: true } : null),
    kmSpacio_: () => { if (o.fallaSp) throw new Error('x'); return o.spacio || { llegadas: null, salidas: null, limpiezas: null, filas: [] }; },
    kmCasa_: () => o.casa || { lista: [], listo: false }, kmMusica_: () => o.musica || { conectado: false, error: true, motivo: 'sin_conectar', aviso: 'Conecta Spotify.' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k === 'CASA_VIDA' && o.vida ? JSON.stringify(o.vida) : null) }) } };
  vm.createContext(ctx); vm.runInContext(API, ctx);
  return ctx;
}
{
  const X = cajaApi({ clima: { ciudad: 'Valencia', temp: 17.4, cielo: 'Despejado', icono: 'sol', dia: 1, max: 19, min: 9, lluvia: 10, horas: [[18, 16]], amanece: 482, anochece: 1052 } });
  const no = X.tableroAlmaApi_({ email: 'otro@x' }, {}), si = X.tableroAlmaApi_({ email: 'admin@x' }, {});
  ok(no.ok === false && si.ok === true && !!si.v, '6 · solo administradores; con su huella (v)');
  const igual = X.tableroAlmaApi_({ email: 'admin@x' }, { v: si.v });
  ok(igual.ok && igual.igual === true && !igual.clima, '6 · con la misma huella no viaja nada ({ ok, igual: true, v })');
  /* 7 · el clima limpio */
  ok(si.clima && si.clima.temp === 17 && si.clima.icono === 'sol' && si.clima.ciudad === 'Valencia' && si.clima.lluvia === 10 && JSON.stringify(si.clima.horas) === '[[18,16]]',
    '7 · el clima viaja limpio: números redondos y textos (la lluvia y las próximas horas, para el Pronóstico de la Tarjeta de la hora)');
  const hr = cajaApi({ clima: { ciudad: 'Valencia', temp: 15, lluvia: 140, horas: [['x', 3], [25, 4], [5, 'y'], [6, 7.6], [9, 8], [12, 9], [15, 10]] } }).tableroAlmaApi_({ email: 'admin@x' }, {}).clima;
  ok(hr && hr.lluvia === 100 && JSON.stringify(hr.horas) === '[[6,8],[9,8],[12,9]]', '7 · la lluvia de 0 a 100 y a lo más 3 horas [hora 0–23, grados], solo números');
  const mal = cajaApi({ clima: { ciudad: '<b>x</b>', temp: 20, cielo: 'Sol"', icono: 'javascript:', max: 'x', min: null } }).tableroAlmaApi_({ email: 'admin@x' }, {});
  ok(mal.clima && mal.clima.icono === 'nube' && !/[<>"]/.test(mal.clima.ciudad + mal.clima.cielo) && mal.clima.max === null && mal.clima.min === null, '7 · lo raro no pasa: icono conocido, sin marcas, números o nada');
  const sin = cajaApi({ falla: true }).tableroAlmaApi_({ email: 'admin@x' }, {}), err = cajaApi({ clima: { ciudad: 'Valencia', error: true } }).tableroAlmaApi_({ email: 'admin@x' }, {});
  ok(sin.ok && sin.clima === null && err.ok && err.clima === null, '7 · sin clima (falla o error de Open-Meteo): clima null, el resto sigue');
}
/* 10 · Hoy en Spacio, Casa y Sonando con datos de verdad (Juan, 11-dic-2026: «no sale información ni en casa ni en nada») */
{
  const datos = { clima: { ciudad: 'Valencia', temp: 15 },
    spacio: { llegadas: 3, salidas: 2, limpiezas: 4, filas: [{ hora: '15:00', apto: 'Torre <b>', tipo: 'llegada', tecnico: '' }, { hora: '10:00', apto: 'B7', tipo: 'limpieza', tecnico: 'Ana' }, { hora: 'x', apto: 'C', tipo: 'otra' }] },
    casa: { listo: true, lista: [{ etiqueta: 'Luz sala', sala: 'Sala', tipo: 'luz', on: true }, { etiqueta: 'Aire', sala: 'Cuarto', tipo: 'aire', on: false }, { etiqueta: 'Toda la casa', sala: 'Casa', tipo: 'musica', on: true }] },
    musica: { conectado: true, hay: true, suena: true, titulo: 'Canción', artista: 'Alguien', donde: 'Sala', avance: 0.42, ultimo: '' },
    vida: { t: 1, ok: false, error: 'La llave de la casa dejó de servir: vuelve a autorizar en Ajustes → Casa.' } };
  const P = cajaApi(datos).tableroAlmaApi_({ email: 'ppal-admin@x' }, {}), A = cajaApi(datos).tableroAlmaApi_({ email: 'admin@x' }, {});
  ok(P.spacio && P.spacio.llegadas === 3 && P.spacio.limpiezas === 4 && P.spacio.filas.length === 2 && !/[<>]/.test(P.spacio.filas[0].apto) && P.spacio.filas[1].tecnico === 'Ana',
    '10 · Hoy en Spacio: los números de hoy y las filas limpias (sin marcas ni tipos raros) de kmSpacio_');
  ok(P.casa && P.casa.total === 2 && P.casa.prendidos === 1 && P.casa.sabidos === 2 && P.casa.lista.every((x) => x.tipo !== 'musica') && /autorizar/.test(P.casa.aviso),
    '10 · Casa: los aparatos con su estado recordado (sin la música) y qué hacer si la llave de la casa falló');
  ok(P.musica && P.musica.suena === true && P.musica.titulo === 'Canción' && !('avance' in P.musica) && P.principal === true,
    '10 · Sonando: lo que suena, sin el avance (cambia a cada segundo y movería la huella)');
  ok(A.ok && A.principal === false && A.casa === null && A.musica === null && A.spacio && A.spacio.llegadas === 3,
    '10 · Casa y Sonando solo para el administrador principal; Hoy en Spacio para todos los administradores');
  const sp = cajaApi({ fallaSp: true }).tableroAlmaApi_({ email: 'ppal-admin@x' }, {});
  ok(sp.ok && sp.spacio === null && sp.musica && sp.musica.error === true, '10 · una parte que falla vuelve null y las otras siguen (Spotify sin conectar dice qué falta)');
}
ok(/kmSpacio_\(\)/.test(API) && /kmCasa_\(/.test(API) && /kmMusica_\(\)/.test(API), '10 · usa kmSpacio_, kmCasa_ y kmMusica_ del Kindle (no copias)');
ok(!/Pronto:/.test(TAB) && /hub\("musica_control"/.test(TAB) && /function pintarTablero\(/.test(TAB), '10 · ningún «Pronto:» en el Tablero; ⏮ ⏯ ⏭ usan musica_control');
ok(/kpClima_\(kpZonaJuan_\(\)\)/.test(API) && !/api\.open-meteo\.com|uf_\(/.test(API), '7 · usa kpClima_ del Kindle (no la copia)');
ok(/falta\("Sin clima por ahora\."\)/.test(TAB), '7 · sin clima, el bloque de Guatemala dice «Sin clima por ahora»');
ok(/C\.sonando\.innerHTML[^\n]*falta\(/.test(TAB) && /C\.casa\.innerHTML[^\n]*falta\(/.test(TAB) && /C\.spacio\.innerHTML[^\n]*falta\(/.test(TAB),
  '3 · lo que todavía no llega dice en una línea qué falta (nunca datos de ejemplo)');

/* 8 · la barra del teléfono dice su nombre */
ok(/T\.menu = SAMenu\.crear\(\$\("\.tbo-tira"\)/.test(TAB) && !/class="tbo-gota"|filter id="tbo-goo"|function gotaPinta\(|tbo-insignia/.test(TAB),
  '8 · el menú del Tablero es el menú único (SAMenu, el mismo del inicio y del Centro de mando): sin la Gota ni la píldora de antes');
ok((TAB.match(/requestAnimationFrame\(/g) || []).length === 2, '8 · ningún requestAnimationFrame nuevo en el Tablero (el menú lleva su propio bucle en SAMenu)');
ok(/function ir\(p, desdeBarra\)[\s\S]{0,900}aria-current/.test(TAB), '8 · ir() marca lo elegido con aria-current');

/* 10 · el inicio libre: UNA sola verdad (Juan, 11-dic-2026: después de una llamada minimizada la barra se veía y tocar
   Tablero no hacía nada; el CSS de la barra miraba unas clases y el Tablero otras) */
{
  const NAV = leer('js/sa-nav.js');
  ok(/\n  function libre\(\) \{/.test(NAV) && /function libreMarca\(\) \{[^\n]*"san-ocupada"/.test(NAV) && /new MutationObserver\(libreMarca\)\.observe\(ov,/.test(NAV)
    && /libre: function \(\) \{ return libre\(\); \}/.test(NAV) && /liberar: function \(p\) \{ return liberar\(p\); \}/.test(NAV),
    '10 · js/sa-nav.js decide si el inicio está libre en una sola función (libre) y la marca en html.san-ocupada; SANav.libre() y SANav.liberar()');
  const reglas = (INI.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]*\{[^{}]*\}/g) || []).filter((r) => /\.tb-barra|\.tb-apps|#tb-hora/.test(r.split('{')[0]));
  const leeRoca = reglas.filter((r) => /\.san-ov(?![\w-])/.test(r.split('{')[0]));
  ok(!leeRoca.length && /html\[data-tb="b"\]\.san-ocupada \.tb-barra,/.test(INI) && /html\[data-tb="b"\]\.san-ocupada \.tb-apps,/.test(INI),
    '10 · la barra, la franja y la hora se apartan con html.san-ocupada, sin leer las clases de la roca (.san-ov)' + (leeRoca.length ? ': ' + leeRoca[0].trim().slice(0, 120) + ' — usa html.san-ocupada (libre() de js/sa-nav.js)' : ''));
  const q = (/function quieta\(\) \{[^\n]*/.exec(TAB) || [''])[0];
  ok(/SANav\.libre\(\)/.test(q) && !/contains\("quieta"\)|\(chat\|pend/.test(q) && /if \(!quieta\(\)\) \{[^\n]*SANav\.liberar\(/.test(TAB),
    '10 · el Tablero pregunta SANav.libre() (no lee las clases de la roca) y, si no puede abrir, SANav.liberar() lo dice o devuelve a Alma a su reposo');
}

/* 9 · Música (#1499) en la barra del inicio (Hub #1513) */
{
  const apps = (/\n  var APPS = \{[\s\S]*?\n  \};/.exec(TAB) || [''])[0], ab = (/\n  function abrirApp\(k, desdeMenu\) \{[\s\S]*?\n  \}\n/.exec(TAB) || [''])[0];
  ok(/musica: \{ nombre: "Música", abre: \{ pantalla: "musica" \} \}/.test(apps) && !/spotify/i.test(ab) && /if \(x\.pantalla\) \{[^\n]*abrir\(\);[^\n]*ir\(x\.pantalla/.test(ab) && !/tb-b-musica/.test(INI),
    '9 · Música abre su pantalla completa del Tablero desde los dos menús (nunca la hoja de Spotify; sin botón suelto en el iPad)');
}

/* 12 · Lectura en el Tablero: la Lectura de la semana del Kindle */
{
  const apps = (/\n  var APPS = \{[\s\S]*?\n  \};/.exec(TAB) || [''])[0], api = (/\nfunction tableroAlmaLecturaApi_\(ses, body\) \{[\s\S]*?\n\}\n/.exec(API) || [''])[0];
  ok(/lectura: \{ nombre: "Lectura", abre: \{ pantalla: "lectura" \}, solo: "principal" \}/.test(apps) && /var HECHAS = \{[^}]*lectura: 1/.test(TAB) && /data-p="lectura"/.test(TAB)
    && /hub\("tablero_lectura"/.test(TAB) && /case 'tablero_lectura': return json_\(tableroAlmaLecturaApi_\(ses, body\)\);/.test(COD),
    '12 · Lectura abre su pantalla del Tablero desde la tabla del menú (solo el principal) y pide «tablero_lectura»');
  ok(/lecturaVista_\(lecturaDoc_\(\), LECTURA_PRINCIPAL_\)/.test(api) && !/UrlFetchApp|DriveApp|SpreadsheetApp/.test(api),
    '12 · «tablero_lectura» lee la misma Lectura del Kindle (lecturaDoc_ y lecturaVista_), sin otra fuente');
  const pieza = (foto, completo) => ({ titulo: 'Título', bajada: 'Bajada', resumen: 'Resumen', fuente: 'Fuente', fecha: 1, completo: completo, foto: foto, fw: foto ? 800 : 0, fh: foto ? 500 : 0 });
  const doc = { version: '20261212060000', n: 12, temas: [{ nombre: 'Tema', piezas: [pieza('https://f.example/1.jpg', 900), pieza('http://f.example/2.jpg', 0)] }, { nombre: 'Vacío', piezas: [] }] };
  const caja = (d) => { const X = cajaApi({}); Object.assign(X, { LECTURA_PRINCIPAL_: 'principal', lecturaDoc_: () => d, lecturaVista_: (x) => x, lecturaIndice_: () => [],
    kmLecturaEdicion_: (x) => ({ n: x.n, rango: '6 – 12 dic', rangoLargo: '6 – 12 de diciembre', piezas: 2, temas: x.temas.map((t, i) => ({ nombre: t.nombre, piezas: t.piezas, i: i })) }),
    kmLecturaPieza_: (q, i, j) => ({ t: i, p: j, titulo: q.titulo, completo: Number(q.completo) > 0, fw: q.fw, fh: q.fh }),
    lecturaFotoOk_: (u) => /^https?:/.test(u || ''), lecturaTextoDe_: (x, t, p) => 'Texto <b>completo</b> ' + t + '.' + p, kmLecturaParrafos_: (t) => t.replace(/<[^>]*>/g, '') }); return X; };
  const X = caja(doc), no = X.tableroAlmaLecturaApi_({ email: 'admin@x' }, {}), si = X.tableroAlmaLecturaApi_({ email: 'admin-ppal@x' }, {});
  ok(no.ok && no.principal === false && !no.temas && X.tableroAlmaLecturaApi_({ email: 'otro@x' }, {}).ok === false, '12 · solo administradores, y la Lectura solo para el principal');
  ok(si.ok && si.n === 12 && si.temas.length === 1 && si.temas[0].piezas.length === 2 && si.temas[0].piezas[0].foto === 'https://f.example/1.jpg' && !('foto' in si.temas[0].piezas[1]) && !('fw' in si.temas[0].piezas[0]),
    '12 · la edición viaja con sus temas (sin los vacíos) y solo fotos https');
  ok(X.tableroAlmaLecturaApi_({ email: 'admin-ppal@x' }, { v: si.version }).igual === true, '12 · con la misma versión no viaja nada');
  const tx = X.tableroAlmaLecturaApi_({ email: 'admin-ppal@x' }, { v: si.version, t: 0, p: 0 }), sin = X.tableroAlmaLecturaApi_({ email: 'admin-ppal@x' }, { t: 0, p: 1 });
  ok(tx.ok && tx.texto === 'Texto completo 0.0' && sin.ok && sin.texto === '' && X.tableroAlmaLecturaApi_({ email: 'admin-ppal@x' }, { t: 5, p: 0 }).ok === false, '12 · «Leer completo» trae el texto limpio de esa pieza (vacío si no se guardó; una pieza que no existe, no)');
  ok(caja(null).tableroAlmaLecturaApi_({ email: 'admin-ppal@x' }, {}).vacia === true, '12 · sin Lectura guardada dice que está vacía');
}

/* 13 · Tus servicios de Entretenimiento: solo https y solo el sitio (en la ruta y después de «?» viajan usuarios y contraseñas), 8 como mucho,
   cada quien los suyos, y el código no trae ninguno puesto. */
{
  const props = {}, src = fs.readFileSync(path.join(R, 'apps-script/entretenimiento.js'), 'utf8');
  const c = vm.createContext({ PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
    dockQuien_: (x) => (x && x.email) || '', adminPorEmail_: (e) => (/^admin/.test(e) ? { email: e } : null), esAdminOp_: (x) => !!x, areasAdmin_: () => false });
  vm.runInContext(src, c);
  const A = { email: 'admin-a@x' }, B = { email: 'admin-b@x' }, g = (x) => JSON.stringify(x);
  const r = c.entMiosApi_(A, { lista: [{ nombre: ' Mi  <b>tele ', url: 'https://Tele.Ejemplo.com/ver?usuario=yo&clave=1234#x' }, { nombre: 'm3u', url: 'https://srv.ejemplo.com/live/yo/clave123/5.m3u8' }, { nombre: 'a', url: 'http://ejemplo.com' }, { nombre: 'b', url: 'javascript:alert(1)' }, { nombre: 'c', url: 'https://yo:clave@ejemplo.com/' }, { nombre: '', url: 'https://ejemplo.com' }] });
  ok(g(r.lista) === g([{ nombre: 'Mi b tele', url: 'https://tele.ejemplo.com/' }, { nombre: 'm3u', url: 'https://srv.ejemplo.com/' }]) && !/1234|clave/.test(g(props)), '13 · Tus servicios: solo https y sin usuario ni contraseña en el enlace (' + g(r.lista) + ')');
  ok(g(c.entMiosApi_(A, {}).lista) === g(r.lista) && c.entMiosApi_(B, {}).lista.length === 0, '13 · cada quien ve solo los suyos y nadie empieza con uno puesto');
  ok(c.entMiosApi_(A, { lista: Array.from({ length: 12 }, (_, i) => ({ nombre: 's' + i, url: 'https://ejemplo.com/' + i })) }).lista.length === 8 && c.entMiosApi_(A, { lista: [] }).lista.length === 0, '13 · 8 como mucho y se pueden quitar todos');
  ok(c.entMiosApi_({ email: 'huesped@x' }, { lista: [] }).ok === false && c.entMiosApi_(null, {}).ok === false, '13 · solo los administradores, como el Tablero');
}

/* 14 · Las imágenes de Entretenimiento: solo el programa de ese nombre y ese año, solo de TMDB o Apple, y solo para administradores. */
{
  const caja = (props, resp) => { const c = vm.createContext({ CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null }) },
    adminPorEmail_: (e) => (/^admin/.test(e) ? { email: e } : null), esAdminOp_: (x) => !!x, areasAdmin_: () => false,
    ufAll_: (l) => l.map((p) => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ results: resp(decodeURIComponent(p.url)) }) })) });
    vm.runInContext(fs.readFileSync(path.join(R, 'apps-script/entretenimiento.js'), 'utf8'), c); return c; };
  const A = { email: 'admin@x' }, tv = (name, y, p) => ({ name, original_name: name, first_air_date: y + '-01-01', poster_path: p, backdrop_path: '/b.jpg' });
  const c = caja({ TMDB_TOKEN: 'x' }, (u) => /query=Bluey/.test(u) ? [tv('Bluey', 1976, '/viejo.jpg'), tv('Bluey', 2018, '/bien.jpg')] : /query=Friends/.test(u) ? [tv('Friends with Benefits', 1994, '/otro.jpg')] :
    /query=ALF/.test(u) ? [tv('ALF', 1986, '/../x.jpg')] : /Yoto/.test(u) ? [{ collectionName: 'Yoto Daily', artworkUrl600: 'https://malo.example/a.jpg' }] : []);
  const f = c.entPortadasApi_(A).fotos;
  ok(f.bluey && f.bluey.v === 'https://image.tmdb.org/t/p/w500/bien.jpg' && !f.friends && !f.yotod && !(f.alf && f.alf.v), '14 · la portada es del programa con ese nombre y ese año, y solo de TMDB o Apple');
  ok(c.entPortadasApi_({ email: 'huesped@x' }).ok === false && c.entPortadasApi_(null).ok === false && Object.keys(caja({}, () => []).entPortadasApi_(A).fotos).length === 0, '14 · solo administradores; sin llave no falla, queda el dibujo');
}

if (!process.argv.includes('--navegador')) { console.log('(la parte con navegador: node .github/tablero.js --navegador)'); process.exit(fallo); }

/* ── Con navegador ── */
(async () => {
  const http = require('http');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('::error::falta playwright (npm i playwright)'); process.exit(1); }
  const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.otf': 'font/otf' };
  const s = http.createServer((q, r) => {
    let f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((l) => s.listen(0, '127.0.0.1', l));
  const base = 'http://127.0.0.1:' + s.address().port + '/';
  const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
  const browser = await chromium.launch();
  /* El iPad de la app se presenta como Mac con pantalla táctil (WKWebView); el teléfono, como iPhone */
  const UA_IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
  const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  for (const vp of [{ width: 1024, height: 1366, ipad: true }, { width: 390, height: 844 }, { width: 390, height: 844, rm: true }]) {
    const n = vp.width + ' × ' + vp.height + (vp.rm ? ' (reducir movimiento)' : '');
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: vp.rm ? 'reduce' : 'no-preference', deviceScaleFactor: 1, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block', userAgent: vp.ipad ? UA_IPAD : UA_IPHONE });
    const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
    await ctx.addInitScript((x) => { try { localStorage.setItem('sa_auth', x); } catch (e) {} try { Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5 }); } catch (e) {} }, ses);
    await ctx.route('**/*', (route) => {
      const q = route.request(), u = q.url(), m = q.method();
      if (/script\.google(usercontent)?\.com/.test(u)) {
        let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
        return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) });
      }
      if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      if (!u.startsWith(base) && !/fonts\.(googleapis|gstatic)\.com|cdnjs|jsdelivr|unpkg/.test(u)) return route.abort();
      return route.continue();
    });
    const page = await ctx.newPage(), errores = [];
    page.on('pageerror', (e) => errores.push(String(e.message || e)));
    await page.goto(base + 'alma/inicio.html', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.SANav && SANav.tapada && SANav.tapada().roca && window.AlmaTablero && AlmaTablero.oficial, null, { timeout: 20000 });
    await page.waitForTimeout(4500);
    const roca = () => page.evaluate(() => {
      const t = SANav.tapada(); if (!t.roca) return { no: true };
      const W = innerWidth, H = innerHeight, r = t.roca, e = document.elementFromPoint(r.x, r.y);
      return { es: !!(e && e.closest('#sa-nav-root .san-rock, #sa-nav-root .san-face')), x: r.x, y: r.y, d: r.tam, dentro: r.x > 0 && r.y > 0 && r.x < W && r.y < H, arriba: e ? (e.id || e.className || e.tagName) : '' };
    });
    const r0 = await roca();
    const bento = await page.evaluate(() => document.querySelectorAll('.bv-capa .bv-c, .bvm').length);
    ok(r0.es && r0.dentro && bento === 0, `${n} · el inicio: la roca a la vista y sin bento del reposo (${bento} tarjetas)`);
    const hora = await page.evaluate(() => (document.getElementById('tb-hora') || {}).textContent || '');
    ok(/\d{1,2}:\d{2}\s*[ap]\.\s?m\./.test(hora) && !/\b(1[3-9]|2[0-3]):\d{2}\b/.test(hora), `${n} · la hora de arriba en 12 horas: «${hora.replace(/\s+/g, ' ').trim()}»`);
    {
      const m = await page.evaluate(() => { const f = document.getElementById('tb-apps'), mu = document.getElementById('tb-b-musica');
        return { f: f ? Math.round(f.getBoundingClientRect().width) : 0, mu: mu ? mu.getClientRects().length : -1 }; });
      ok(m.f > 100 && m.mu === -1, `${n} · 9 · la franja de apps se ve (${m.f} px) y Música va dentro de ella, no suelta (una sola disposición)`);
    }
    await page.evaluate(() => { const b = document.getElementById('tb-b-tablero'); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    /* 9 · el Tablero sale del botón con el Motion Insignia (SAMov.crece, Juan 10-dic-2026, #1514): la gota está a medio crecer */
    await page.waitForTimeout(200);
    const cr = await page.evaluate(() => { const c = document.querySelector('.sa-crece'); return c ? getComputedStyle(c).clipPath : ''; });
    if (vp.rm) ok(!cr, `${n} · 9 · con «reducir movimiento» no crece nada: abre directo`);
    else ok(/^inset\(/.test(cr) && !/^inset\(0px( 0px)*( round 0px)?\)$/.test(cr), `${n} · 9 · a los 200 ms la pantalla sale del botón (clip-path ${cr.slice(0, 60)})`);
    await page.waitForTimeout(700);
    ok(!(await page.evaluate(() => !!document.querySelector('.sa-crece'))), `${n} · 9 · a los 900 ms la gota ya se fue y queda el Tablero`);
    await page.waitForTimeout(1700);
    const ab = await page.evaluate(() => ({ abierto: AlmaTablero.abierto(), on: document.documentElement.classList.contains('tbo-on'), tel: document.documentElement.classList.contains('tbo-es-tel'), e: AlmaTablero.estado() }));
    const r1 = await roca();
    ok(ab.abierto && ab.on && ab.tel === (vp.width < 900), `${n} · el botón redondo abre el Tablero (${ab.tel ? 'barra abajo' : 'menú a la izquierda'})`);
    ok(r1.es && r1.dentro && Math.abs(r1.d - (ab.tel ? 46 : 74)) < 8, `${n} · con el Tablero abierto la roca sigue a la vista, chica (${Math.round(r1.d)} px) y nada la tapa (arriba: ${r1.arriba})`);
    const lejos = () => page.evaluate(() => { const r = SANav.tapada().roca, h = document.querySelector('.tbo-hueco').getBoundingClientRect(); return r ? Math.round(Math.hypot(r.x - h.left - h.width / 2, r.y - h.top - h.height / 2)) : 999; });
    let le = await lejos(); for (let i = 0; i < 25 && le >= 14; i++) { await page.waitForTimeout(200); le = await lejos(); }   // ya llegó de su viaje
    ok(le < 14, `${n} · Alma queda en su lugar del menú, no encima de las opciones (a ${le} px)`);
    const vis = Object.keys(ab.e.bloques).filter((k) => ab.e.bloques[k].visible);
    ok(vis.length >= 9, `${n} · los bloques del Inicio del tablero a la vista: ${vis.join(', ')}`);
    if (ab.tel) {
      ok(ab.e.barra && ab.e.barra.palabra === 'Tablero', `${n} · 8 · la píldora del menú dice «${ab.e.barra && ab.e.barra.palabra}»`);
      await page.evaluate(() => { document.querySelector('.tbo-tira [data-p="musica"]').click(); });
      await page.waitForTimeout(900);
      const g = await page.evaluate(() => ({ b: AlmaTablero.estado().barra, p: AlmaTablero.estado().pantalla, o: +getComputedStyle(document.querySelector('.tbo-tira [data-p="inicio"] .sa-menu-nom')).opacity }));
      ok(g.b.elegida === 'musica' && g.b.palabra === 'Música' && g.o < .2 && g.p === 'musica', `${n} · 8 · al tocar Música, la píldora dice «${g.b.palabra}», abre ${g.p} y el nombre de «Tablero» se fue (opacidad ${g.o})`);
    }
    await page.evaluate(() => document.querySelector('.tbo-volver').click());
    await page.waitForTimeout(250);
    const cc = await page.evaluate(() => !!document.querySelector('.sa-crece'));
    ok(vp.rm ? !cc : cc, `${n} · 9 · «‹ Alma»: ${vp.rm ? 'cierra sin animar' : 'la pantalla se encoge de vuelta al botón'}`);
    await page.waitForTimeout(1950);
    const bv = await page.evaluate(() => getComputedStyle(document.getElementById('tb-b-tablero')).visibility);
    ok(bv === 'visible' && !(await page.evaluate(() => !!document.querySelector('.sa-crece'))), `${n} · 9 · al terminar de cerrar el botón del Tablero vuelve (${bv}) y no queda gota`);
    const ce = await page.evaluate(() => ({ abierto: AlmaTablero.abierto(), on: document.documentElement.classList.contains('tbo-on') }));
    const r2 = await roca();
    ok(!ce.abierto && !ce.on && r2.es && r2.dentro && r2.d > 100, `${n} · «‹ Alma» lo cierra y la roca vuelve a su lugar con su tamaño (${Math.round(r2.d)} px)`);
    /* 11 · la franja por papel del aparato */
    if (!vp.rm) {
      const fr = await page.evaluate(() => ({ papel: document.documentElement.getAttribute('data-aparato'), orden: [...document.querySelectorAll('#tb-apps button[data-app]')].map((b) => b.getAttribute('data-app')) }));
      const ord = vp.ipad ? ['cocina', 'musica', 'camara', 'lectura', 'nav', 'entretenimiento', 'finanzas', 'spacio', 'libros', 'casa', 'familia', 'enfoque', 'ciudades', 'alice', 'clubs'] : ['musica', 'camara', 'nav', 'clubs', 'entretenimiento', 'alice', 'cocina', 'finanzas', 'spacio', 'casa', 'libros', 'lectura', 'familia', 'enfoque', 'ciudades'];
      const esp = ord.filter((k) => fr.orden.includes(k));
      ok((vp.ipad ? fr.papel === 'casa' : fr.papel === 'calle') && fr.orden.includes('musica') && fr.orden.join() === esp.join(),
        `${n} · 11 · el menú del ${vp.ipad ? 'iPad (casa): Cocina, Música, Lectura y lo demás' : 'teléfono (calle): Música y Navegación primero'} (${fr.papel}: ${fr.orden.join(', ')})`);
    }
    /* 10 · el inicio libre: llamada → minimizar (anillo) → colgar → tocar el Tablero */
    if (!vp.rm) {
      await page.evaluate(() => SANav.update({ alma: { start: function (h) { window.__llamada = h; return Promise.resolve({ end() {}, chat() {}, mute() {}, sendText() {} }); } } }));
      await page.evaluate(() => SANav.alma()); await page.waitForTimeout(1200);
      const anillo = (y0, y1) => page.evaluate(([a, b]) => { const o = { bubbles: true, cancelable: true, pointerId: 77, pointerType: 'touch', width: 93, height: 93, clientX: 200, isPrimary: true };
        dispatchEvent(new PointerEvent('pointerdown', Object.assign({ clientY: a }, o))); dispatchEvent(new PointerEvent('pointerup', Object.assign({ clientY: b }, o))); }, [y0, y1]);
      await anillo(600, 440); await page.waitForTimeout(1500);   // deslizar arriba con el anillo: Alma se minimiza y sigue la llamada
      const tb = await (await page.$('#tb-b-tablero')).boundingBox();
      const enMin = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), b = document.getElementById('tb-b-tablero');
        return { libre: SANav.libre ? SANav.libre() : 'falta', toca: !!(e && b.contains(e)) && getComputedStyle(b).pointerEvents !== 'none', ov: document.querySelector('#sa-nav-root .san-ov').className }; }, [tb.x + tb.width / 2, tb.y + tb.height / 2]);
      ok(!enMin.libre && !enMin.toca, `${n} · 10 · con la llamada minimizada el inicio no está libre y la barra se aparta: no recibe el dedo (${enMin.ov})`);
      await page.keyboard.press('t'); await page.waitForTimeout(300);
      const dice = await page.evaluate(() => { const p = document.querySelector('#sa-nav-root .san-ph'); return { abierto: AlmaTablero.abierto(), txt: p && p.classList.contains('on') ? p.textContent : '' }; });
      ok(!dice.abierto && /llamada/.test(dice.txt), `${n} · 10 · la tecla T con la llamada minimizada no abre en silencio: «${dice.txt}»`);
      await page.evaluate(() => window.__llamada.ended()); await page.waitForTimeout(5000);   // sale del botón y viaja a su lugar; después crece
      const tras = await page.evaluate(() => ({ libre: SANav.libre ? SANav.libre() : 'falta', ocupada: document.documentElement.classList.contains('san-ocupada'), ov: document.querySelector('#sa-nav-root .san-ov').className }));
      const r3 = await roca();
      ok(tras.libre && !tras.ocupada && /\bon\b/.test(tras.ov) && /\bquieta\b/.test(tras.ov) && r3.es && r3.dentro && r3.d > 100,
        `${n} · 10 · al colgar la llamada minimizada, Alma vuelve a su reposo en el inicio, a la vista (${Math.round(r3.d || 0)} px, ${tras.ov})`);
      await page.touchscreen.tap(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.waitForTimeout(1600);
      ok(await page.evaluate(() => AlmaTablero.abierto()), `${n} · 10 · llamada → minimizar → colgar → tocar el Tablero: abre`);
      await page.evaluate(() => AlmaTablero.cerrar()); await page.waitForTimeout(1600);
      /* sin llamada, con la roca fuera de su reposo (la .san-ov sin «on» ni «quieta»): un toque la devuelve y abre */
      await page.evaluate(() => { const o = document.querySelector('#sa-nav-root .san-ov'); o.classList.remove('quieta'); });
      await page.waitForTimeout(100);
      const raro = await page.evaluate(() => ({ libre: SANav.libre ? SANav.libre() : 'falta', ocupada: document.documentElement.classList.contains('san-ocupada') }));
      ok(!raro.libre && raro.ocupada, `${n} · 10 · la barra y el Tablero dicen lo mismo (libre ${raro.libre}, html.san-ocupada ${raro.ocupada})`);
      await page.evaluate(() => AlmaTablero.abrir()); await page.waitForTimeout(1600);
      ok(await page.evaluate(() => AlmaTablero.abierto() && !!SANav.liberar), `${n} · 10 · sin llamada, abrir el Tablero devuelve a Alma a su reposo y abre (nunca se niega en silencio)`);
      await page.evaluate(() => AlmaTablero.cerrar()); await page.waitForTimeout(1600);
    }
    ok(!errores.length, `${n} · sin errores en la página` + (errores.length ? ': ' + errores[0] : ''));
    await ctx.close();
  }
  await browser.close(); s.close();
  process.exit(fallo);
})();
