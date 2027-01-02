/* Diagnóstico del anillo por Bluetooth (ticket #29 paso 1, apps-script/anillo.js) con dobles: sin hoja ni Google.
   Juan, 16-nov-2026: el anillo llega como control de música y Spotify se lo quita; antes de leerlo directo hay que saber
   qué manda. La app (DiagnosticoAnillo.swift) manda el registro con «Mandar al Hub» (action anilloBle).
   1. Solo con la sesión del administrador principal; sin ella no se guarda nada.
   2. Se guarda el último diagnóstico por usuario en ANILLO_BLE_<clave> (la clave no es el correo) y el robot lo lee con
      «anillo» (campo ble), aunque la hoja ALMA_ANILLO esté vacía.
   3. Sin datos personales: solo los campos conocidos, nombre «de …» fuera, sin correos ni teléfonos, hex y UUID limpios.
   4. El recorte: cabe en una propiedad (8500), se van los datos más viejos y las marcas se quedan.
   1b. La prueba de sensores (hub.spacioam.com/anillo/ y Health; anilloPrueba): la misma regla, y la página pide entrar.
   5. El gancho en Código.js y la fila en Ajustes (alma/inicio.html), solo con una app que lo sabe abrir y con el principal.
   6. Explorador del estabilizador (Juan, 11-dic-2026, su DJI Osmo Mobile 3; action estabilizadorBle): solo el
      administrador principal, se guarda aparte en ESTAB_BLE_<clave> sin tocar el del anillo, y el robot lo lee con
      «anillo» (campo estabilizador). La fila de Ajustes, solo con una app que lo sabe abrir y con el principal; desde el
      11-dic-2026 en Wearables (no en Diagnóstico) y abre su detalle nativo (calibrar con la roca y el explorador en Avanzado).
   7. El registro del estabilizador, fase 1b: hasta ESTAB_BLE_MAX_ guardado en partes (ESTAB_BLEP_…), hex hasta 128 (la
      actitud entera) y cuántos repetidos quitó la app; el del anillo no cambia.
   node .github/anillo-ble.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const JUAN = { email: 'juan@x.com', nombre: 'Juan', principal: true, tels: ['50200000000'] };
const ANA = { email: 'ana@x.com', nombre: 'Ana', principal: false, tels: ['50200000001'] };

function caja() {
  const props = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, isFinite, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); } }) },
    vozWebAdmin_: s => (!s || s.email === JUAN.email ? JUAN : s.email === ANA.email ? ANA : null),   // como voz.js: sin sesión (la llave del Hub), el principal
    esAdminPrincipal_: a => !!a && !!a.principal,
    retClave_: a => 'VOZ_RET_' + Buffer.from(a.email).toString('base64url').slice(0, 16),
    ssAlma_: () => ({ getSheetByName: () => null }), hojaCrear_: () => ({ appendRow() {} })
  };
  vm.createContext(ctx);
  vm.runInContext(leer('anillo.js'), ctx, { filename: 'anillo.js' });
  return { ctx, props };
}

const diag = n => ({
  v: 1, f: '2026-11-16T10:00:00Z', app: '1.0 (80)',
  dispositivo: { nombre: 'COLMI R02_1A2B', fabricante: 'COLMI', modelo: 'R02', firmware: '3.1', senal: -58, porHID: true },
  veredicto: { clave: 'propio', texto: 'Este anillo tiene servicios propios que sí se pueden leer (6E40FFF0-B5A3-F393-E0A9-E50E24DCCA9E).' },
  servicios: [{ uuid: '180F', nombre: 'Batería', propio: false, car: [{ uuid: '2A19', props: 'read,notify', valor: '5a' }] },
    { uuid: '6E40FFF0-B5A3-F393-E0A9-E50E24DCCA9E', nombre: 'Propio del fabricante', propio: true, car: [{ uuid: '6E400003-B5A3-F393-E0A9-E50E24DCCA9E', props: 'notify' }] }],
  eventos: Array.from({ length: n }, (_, i) => ({ t: i * 0.1, s: '6E40FFF0-B5A3-F393-E0A9-E50E24DCCA9E', c: '6E400003-B5A3-F393-E0A9-E50E24DCCA9E', hex: '1d0102030405060708090a0b0c0d0e0f' })),
  marcas: [{ t: 1.2, gesto: '1 toque' }, { t: 5, gesto: '2 toques' }, { t: 9, gesto: 'largo' }],
  sin_datos: 0, recortados: 0
});

/* ── 1. Solo con sesión ── */
{
  const { ctx, props } = caja();
  const manda = ses => ctx.anilloBleGuardar_(ses, { diagnostico: diag(3) });
  ok([null, undefined, {}, { email: '' }].every(s => { const r = manda(s); return r.ok === false && r.codigo === 'sin_sesion' && /sesión/.test(r.error); }) && !Object.keys(props).length, '1 · sin sesión lo dice claro y no se guarda nada');
  ok([ANA.email, 'otra@x.com'].every(e => { const r = manda({ email: e }); return r.ok === false && r.codigo === 'no_principal'; }) && !Object.keys(props).length, '1 · con la sesión de otra persona lo dice claro y no se guarda nada');
  const r2 = ctx.anilloBleGuardar_({ email: JUAN.email }, {});
  ok(!r2.ok && r2.error === 'vacio', '1 · sin diagnóstico, nada');
}

/* ── 1b. La prueba de sensores (hoja ALMA_ANILLO) ── */
{
  const { ctx } = caja(), filas = []; ctx.hojaCrear_ = () => ({ appendRow: f => filas.push(f), getLastRow: () => filas.length + 1 }); ctx.celdaSegura_ = x => x;
  const lote = { anilloPrueba: 1, sesion: 's1', equipo: 'Bluefy', eventos: [{ t: '0.1', tipo: 'acc', det: '1,2,3' }] };
  ok([[null, 'sin_sesion'], [{}, 'sin_sesion'], [{ email: ANA.email }, 'no_principal'], [{ email: 'otra@x.com' }, 'no_principal']].every(([s, cod]) => { const r = ctx.anilloGuardar_(s, lote); return r.ok === false && r.codigo === cod; }) && !filas.length, '1b · la prueba de sensores entra solo con la sesión del principal');
  ok(ctx.anilloGuardar_({ email: JUAN.email }, lote).ok && filas.length === 1 && filas[0][1] === 's1' && /1,2,3/.test(filas[0][3]), '1b · con la sesión del principal queda su fila, como siempre');
  ok(/if \(body\.anilloPrueba\) \{[^\n]*anilloGuardar_\(sesionLogin_\(body\.session\), body\)/.test(leer('Código.js')), '1b · Código.js comprueba la sesión antes de guardar');
  const pag = f => fs.readFileSync(path.join(RAIZ, f), 'utf8'), pa = pag('anillo/index.html');
  ok(/anilloPrueba: 1, session: SASesion\.leer\(\)/.test(pa) && /anilloPrueba: 1, session: SAAuth\.session\(\)/.test(pag('health/index.html')), '1b · las dos páginas mandan la sesión');
  ok(/js\/sa-sesion\.js/.test(pa) && /id="entrar" hidden/.test(pa) && /SASesion\.perfilRapido\(\)/.test(pa) && /\$\('conectar'\)\.disabled = !puede/.test(pa), '1b · la página del anillo pide entrar y Conectar espera a la cuenta');
}

/* ── 2. Guardar y leer ── */
{
  const { ctx, props } = caja();
  const r = ctx.anilloBleGuardar_({ email: JUAN.email }, { diagnostico: diag(5) });
  const k = Object.keys(props).filter(x => x.indexOf('ANILLO_BLE_') === 0);
  ok(r.ok && r.eventos === 5 && k.length === 1 && k[0].indexOf('@') < 0 && k[0].indexOf('juan') < 0, '2 · se guarda por usuario en ANILLO_BLE_<clave> (la clave no es el correo)');
  const leido = ctx.anilloLeer_(30);
  const b = leido.ble && leido.ble[k[0].slice(11)];
  ok(leido.ok && b && b.eventos.length === 5 && b.veredicto.clave === 'propio' && b.dispositivo.modelo === 'R02' && b.marcas.length === 3, '2 · el robot lo lee con «anillo» (campo ble) aunque la hoja esté vacía');
  ok(Array.isArray(leido.filas) && leido.filas.length === 0 && typeof leido.app === 'object', '2 · «anillo» sigue dando filas y app como antes');
  const otro = diag(2); otro.veredicto = { clave: 'solo_hid', texto: 'Este anillo solo habla como teclado; iOS no deja leerlo directo.' };
  ctx.anilloBleGuardar_({ email: JUAN.email }, { diagnostico: otro });
  const b2 = ctx.anilloLeer_(30).ble[k[0].slice(11)];
  ok(Object.keys(props).filter(x => x.indexOf('ANILLO_BLE_') === 0).length === 1 && b2.veredicto.clave === 'solo_hid' && b2.eventos.length === 2, '2 · solo el último diagnóstico (el nuevo reemplaza al anterior)');
}

/* ── 3. Sin datos personales ── */
{
  const { ctx, props } = caja();
  const d = diag(2);
  d.dispositivo.nombre = 'iPhone de Ana'; d.dispositivo.fabricante = 'ana@x.com'; d.dispositivo.modelo = '+502 5555 1234';
  d.huesped = 'Ana Pérez'; d.eventos[0].hex = '01<script>zz'; d.servicios[0].uuid = 'javascript:180F'; d.veredicto.clave = 'otra';
  ctx.anilloBleGuardar_({ email: JUAN.email }, { diagnostico: d });
  const g = JSON.parse(Object.values(props)[0]);
  ok(g.dispositivo.nombre === '(nombre quitado)', '3 · «iPhone de Ana»: el nombre se quita');
  ok(g.dispositivo.fabricante === '(correo)' && g.dispositivo.modelo === '(número)', '3 · sin correos ni teléfonos');
  ok(!('huesped' in g) && JSON.stringify(g).indexOf('Ana') < 0, '3 · solo los campos conocidos');
  ok(g.eventos[0].hex === '01c' && /^[0-9A-F-]+$/.test(g.servicios[0].uuid) && g.veredicto.clave === 'nada', '3 · hex, UUID y veredicto limpios');
  const r = ctx.anilloBleGuardar_({ email: JUAN.email }, { diagnostico: diag(1) });
  ok(r.ok && JSON.parse(Object.values(props)[0]).dispositivo.nombre === 'COLMI R02_1A2B', '3 · el modelo del anillo sí se queda');
}

/* ── 4. El recorte ── */
{
  const { ctx, props } = caja();
  const r = ctx.anilloBleGuardar_({ email: JUAN.email }, { diagnostico: diag(2000) });
  const txt = Object.values(props)[0], g = JSON.parse(txt);
  ok(r.ok && txt.length <= ctx.ANILLO_BLE_MAX_, '4 · cabe en una propiedad (' + txt.length + ' ≤ ' + ctx.ANILLO_BLE_MAX_ + ')');
  ok(g.recortados > 0 && r.recortados === g.recortados && g.eventos.length > 0, '4 · dice cuántos datos se quitaron');
  ok(g.eventos[g.eventos.length - 1].t === Math.round(1999 * 0.1 * 100) / 100, '4 · se quedan los más nuevos');
  ok(g.marcas.length === 3 && g.veredicto.clave === 'propio', '4 · las marcas y el veredicto se quedan siempre');
}

/* ── 5. Los ganchos ── */
{
  const cod = leer('Código.js'), cupo = leer('cupo.js');
  ok(/case 'anilloBle': return json_\(anilloBleGuardar_\(ses, body\)\)/.test(cod), '5 · Código.js: action anilloBle con la sesión');
  ok(/case 'anillo': return json_\(anilloLeer_\(body\.n\)\)/.test(cod), '5 · el robot sigue leyendo con «anillo»');
  ok(/inicio: '[^']*\banilloBle\b/.test(cupo), '5 · anilloBle cuenta en el canal «Modo inicio» del cupo');
  const ini = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8');
  ok(/id="b-anillo-ble"[^>]*hidden/.test(ini) && /diagApp = !!e\.diagBle;/.test(ini) && /\$\("b-anillo-ble"\)\.hidden = \$\("n-anillo-ble"\)\.hidden = !\(diagApp && esPrincipalYa\(\)\)/.test(ini), '5 · Ajustes: la fila sale solo con una app que sabe abrir el diagnóstico y con el principal');
  ok(/nativa\(\{ accion: "anilloBle" \}\)/.test(ini), '5 · la fila le pide a la app su pantalla');
  ok(/\*\*Diagnóstico del anillo\*\*/.test(fs.readFileSync(path.join(RAIZ, 'docs', 'GLOSARIO.md'), 'utf8')), '5 · «Diagnóstico del anillo» está en el glosario');
}

/* ── 6. Explorador del estabilizador ── */
{
  const { ctx, props } = caja();
  const osmo = diag(4);
  osmo.dispositivo = { nombre: 'OM3-1A2B', fabricante: '', modelo: '', firmware: '', senal: -50, porHID: false };
  osmo.veredicto = { clave: 'propio', texto: 'Tiene el canal de DJI (FFF0: escucha en FFF4, escribe en FFF5). Prueba los botones de giro.' };
  osmo.servicios = [{ uuid: 'FFF0', nombre: 'Propio del fabricante', propio: true, car: [{ uuid: 'FFF4', props: 'notify' }, { uuid: 'FFF5', props: 'write,writeNR' }] }];
  osmo.eventos = [{ t: 1, s: 'FFF0', c: 'FFF5', hex: '551504a90204010000040c960000000000800a07cd' }, { t: 1.2, s: 'FFF0', c: 'FFF4', hex: '5510045604020100000506' }];
  osmo.marcas = [{ t: 1.5, gesto: 'al revés' }];
  const na = ctx.estabBleGuardar_({ email: ANA.email }, { diagnostico: osmo });
  ok(!na.ok && na.codigo === 'no_principal' && !Object.keys(props).length, '6 · otro administrador (no el principal): no se guarda');
  ok(ctx.estabBleGuardar_(null, { diagnostico: osmo }).codigo === 'sin_sesion' && !Object.keys(props).length, '6 · sin sesión, nada');
  ctx.anilloBleGuardar_({ email: JUAN.email }, { diagnostico: diag(3) });
  const r = ctx.estabBleGuardar_({ email: JUAN.email }, { diagnostico: osmo });
  const ke = Object.keys(props).filter(x => x.indexOf('ESTAB_BLE_') === 0), ka = Object.keys(props).filter(x => x.indexOf('ANILLO_BLE_') === 0);
  ok(r.ok && ke.length === 1 && ka.length === 1 && ke[0].indexOf('juan') < 0, '6 · se guarda aparte en ESTAB_BLE_<clave>; el del anillo sigue');
  const leido = ctx.anilloLeer_(30), e = leido.estabilizador && leido.estabilizador[ke[0].slice(10)];
  ok(e && e.dispositivo.nombre === 'OM3-1A2B' && e.eventos.length === 2 && e.eventos[0].c === 'FFF5' && e.marcas[0].gesto === 'al revés', '6 · el robot lo lee con «anillo» (campo estabilizador)');
  ok(Object.keys(leido.ble).length === 1 && !Object.keys(leido.ble).some(k => leido.ble[k].dispositivo.nombre === 'OM3-1A2B'), '6 · el campo ble sigue siendo solo del anillo');
  const cod = leer('Código.js'), cupo = leer('cupo.js');
  ok(/case 'estabilizadorBle': return json_\(estabBleGuardar_\(ses, body\)\)/.test(cod), '6 · Código.js: action estabilizadorBle con la sesión');
  ok(/inicio: '[^']*\bestabilizadorBle\b/.test(cupo), '6 · estabilizadorBle cuenta en el canal «Modo inicio» del cupo');
  const ini = fs.readFileSync(path.join(RAIZ, 'alma', 'inicio.html'), 'utf8');
  ok(/id="b-estab"[^>]*hidden/.test(ini) && /estabApp = !!e\.estabilizador; estabWear = !!e\.estabWear; estabFila\(\)/.test(ini) && /\$\("b-estab"\)\.hidden = \$\("n-estab"\)\.hidden = \$\("g-estab"\)\.hidden = !\(estabApp && esPrincipalYa\(\) && !tarjeta\)/.test(ini), '6 · Ajustes: la fila sale solo con una app que lo sabe abrir y con el principal (y sin su tarjeta en Wearables)');
  ok(/nativa\(estabWear \? \{ accion: "dispositivos", id: "estabilizador" \} : \{ accion: "estabilizador" \}\)/.test(ini), '6 · la fila abre su detalle en Wearables (una app de antes: el explorador)');
  /* Juan, 11-dic-2026: «sacar el estabilizador del área de Diagnóstico y ponerlo en Wearables» */
  const pagWear = (ini.match(/data-pag="wearables"[\s\S]*?<\/section>/) || [''])[0], pagDiag = (ini.match(/data-pag="diagnostico"[\s\S]*?<\/section>/) || [''])[0];
  ok(/id="b-estab"/.test(pagWear) && !/b-estab|n-estab/.test(pagDiag), '6 · el estabilizador está en Wearables y ya no en Diagnóstico');
  ok(/estabilizador: '<svg/.test(ini), '6 · su tarjeta de Wearables tiene su dibujo');
  ok(/\*\*Explorador del estabilizador\*\*/.test(fs.readFileSync(path.join(RAIZ, 'docs', 'GLOSARIO.md'), 'utf8')), '6 · «Explorador del estabilizador» está en el glosario');
}

/* ── 7. El registro del estabilizador, fase 1b (Juan, 11-dic-2026: solo llegaron los últimos 69 paquetes) ── */
{
  const { ctx, props } = caja();
  const actitud = '553a04700402a4d00004052ef90000b5ff82002e0000015ed403' + '00'.repeat(32) + '5d11';   // 58 bytes = 116 en hex
  const grande = diag(1);
  grande.dispositivo = { nombre: 'OM3-1A2B', fabricante: '', modelo: '', firmware: '', senal: 0, porHID: false };
  grande.eventos = Array.from({ length: 180 }, (_, i) => ({ t: i * 0.5, s: 'FFF0', c: 'FFF4', hex: actitud }));
  grande.marcas = [{ t: 41.4, gesto: 'M ×3' }];
  grande.repetidos = 5321;
  const r = ctx.estabBleGuardar_({ email: JUAN.email }, { diagnostico: grande });
  const partes = Object.keys(props).filter(k => k.indexOf('ESTAB_BLEP_') === 0);
  ok(r.ok && r.eventos === 180 && r.recortados === 0, '7 · hasta ~30 KB: los 180 paquetes caben (' + r.eventos + ')');
  ok(partes.length >= 3 && partes.every(k => props[k].length <= ctx.BLE_PARTE_), '7 · se guarda en partes de una propiedad cada una (' + partes.length + ')');
  const clave = Object.keys(props).find(k => k.indexOf('ESTAB_BLE_') === 0).slice(10);
  const e = ctx.anilloLeer_(30).estabilizador[clave];
  ok(e && e.eventos.length === 180 && e.eventos[0].hex === actitud && e.repetidos === 5321 && e.marcas[0].gesto === 'M ×3', '7 · el robot lo lee entero: la actitud con sus 116 de hex y cuántos repetidos');
  ctx.estabBleGuardar_({ email: JUAN.email }, { diagnostico: Object.assign(diag(2), { dispositivo: grande.dispositivo }) });
  const e2 = ctx.anilloLeer_(30).estabilizador[clave];
  ok(e2 && e2.eventos.length === 2 && !Object.keys(props).some(k => k.indexOf('ESTAB_BLEP_') === 0), '7 · uno chico después: va entero y se borran las partes viejas');
  const anillo = diag(3); anillo.eventos[0].hex = actitud;
  ctx.anilloBleGuardar_({ email: JUAN.email }, { diagnostico: anillo });
  const b = Object.values(ctx.anilloLeer_(30).ble)[0];
  ok(b && b.eventos[0].hex.length === 64 && JSON.stringify(b).length <= ctx.ANILLO_BLE_MAX_, '7 · el del anillo sigue igual: hex hasta 64 y una sola propiedad');
}

process.exit(fallo);
