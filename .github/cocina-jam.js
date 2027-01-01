/* Prueba de la Jam session en la Cocina (Decisión 123 (docs/decisiones/123-jam-session-cocina.md); js/alma-cocina-jam.js y apps-script/jamcocina.js) con dobles:
   sin Google ni navegador.
   1. Reglas de la página: código, enlace, cuándo la isla la ofrece, el temporizador, la línea de la isla y la canción de
      Jam Studio para el Moment del plato.
   2. Hub: nadie entra sin aceptar que se graba; solo el anfitrión marca el paso y el temporizador; hasta 6; ningún correo
      sale a los demás; terminar guarda una fila; una Jam vencida no existe.
   3. La Cocina carga la Jam y le pasa cada cambio del Recetario.
   node .github/cocina-jam.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

/* 1 · reglas puras */
const R = require(path.join(RAIZ, 'js', 'alma-cocina-jam.js'));
ok(R.codigoValido('ABCDEFGH') && !R.codigoValido('ABCDEFGI') && !R.codigoValido('ABCDEFG') && !R.codigoValido('abcdefgh') && !R.codigoValido('<script>'), '1 · código de 8 letras, sin I ni O');
ok(R.enlace('ABCDEFGH') === 'https://hub.spacioam.com/alma/cocina.html?jam=ABCDEFGH', '1 · el enlace abre la Cocina con ?jam=');
ok(R.sugerirJam({ abierto: true, pant: 1 }, false, false) && R.sugerirJam({ abierto: true, pant: 'portada' }, false, false), '1 · la isla la ofrece al empezar la receta (portada o paso 1)');
ok(!R.sugerirJam({ abierto: true, pant: 3 }, false, false) && !R.sugerirJam({ abierto: false, pant: 'biblioteca' }, false, false), '1 · a media receta o en la biblioteca, no');
ok(!R.sugerirJam({ abierto: true, pant: 1 }, true, false), '1 · con una Jam ya abierta, no');
ok(!R.sugerirJam({ abierto: true, pant: 1 }, false, true), '1 · tras «Ahora no» en esta receta, no');
ok(R.textoRestante(245) === '4:05' && R.textoRestante(0) === '0:00' && R.restante({ fin: 10000 }, 4100) === 6 && R.restante({ fin: 1 }, 5000) === 0, '1 · la cuenta del temporizador');
ok(R.lineaIsla({ personas: [{}, {}, {}] }) === '● Jam · Grabando · 3', '1 · la isla dice «● Jam · Grabando · 3»');
ok(R.cancionJam(JSON.stringify({ escenas: [{ nombre: 'Uno' }, { nombre: 'Lluvia lenta' }], pistas: [{ nombre: 'P' }] })) === 'Lluvia lenta', '1 · canción: la última escena con nombre');
ok(R.cancionJam({ escenas: [], pistas: [{ nombre: 'Pista 1' }, { nombre: 'Bajo' }] }) === 'Bajo', '1 · sin escenas, la última pista');
ok(R.cancionJam(null) === null && R.cancionJam('{}') === null && R.cancionJam('{roto') === null, '1 · vacío o JSON roto → null');
ok(R.contexto({ estado: 'viva', paso: 2, personas: [{}, {}] }, 6) === 'Jam session con 2 personas, paso 2 de 6' && R.contexto(null) === '', '1 · lo que Alma sabe de la Jam');

/* 2 · Hub con dobles */
function caja() {
  const cache = {}, reloj = { ms: Date.parse('2026-12-18T18:00:00Z') }, filas = [];
  const hoja = { appendRow: (f) => filas.push(f), getLastRow: () => filas.length + 1, getRange: (r, c, n) => ({ getValues: () => filas.slice(r - 2, r - 2 + n).map((f) => [f[0]]), setValues: (v) => { filas[r - 2] = v[0]; } }) };
  let uid = 0;
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isFinite, parseInt,
    Date: class extends Date { constructor(...a) { if (!a.length) super(reloj.ms); else super(...a); } static now() { return reloj.ms; } },
    CFG: { TZ: 'America/Guatemala' },
    Utilities: { base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), computeDigest: (a, s) => Array.from(crypto.createHash('md5').update(String(s)).digest()), DigestAlgorithm: { MD5: 'md5' },
      getUuid: () => crypto.createHash('md5').update('u' + (++uid)).digest('hex'), formatDate: (dt) => dt.toISOString().slice(0, 16) },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); } }) },
    conCandado_: (fn) => fn(),
    celdaSegura_: x => x, hojaCrear_: () => hoja,
    rctQuien_: (ses) => String((ses && ses.email) || '').trim().toLowerCase()
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(RAIZ, 'apps-script', 'jamcocina.js'), 'utf8'), ctx);
  return { X: ctx, reloj, filas };
}
const yo = (n) => ({ email: n + '@spacioam.com', nombre: n.charAt(0).toUpperCase() + n.slice(1) + ' Apellido' });
{
  const { X, reloj, filas } = caja(), J = yo('juan'), A = yo('ana');
  ok(X.jczAbrirApi_(null, {}).error === 'session', '2 · sin sesión, nada');
  const a = X.jczAbrirApi_(J, { receta: 'Hamburguesa sous vide', paso: 1 });
  ok(a.ok && R.codigoValido(a.jam.codigo) && a.jam.soyAnfitrion && a.jam.personas.length === 1, '2 · el anfitrión abre la Jam y ya está dentro');
  const c = a.jam.codigo;
  ok(X.jczEntrarApi_(A, { codigo: c }).error === 'acepto' && X.jczEntrarApi_(A, { codigo: c, acepto: 'si' }).error === 'acepto', '2 · sin acepto:true no entra (se graba)');
  const e = X.jczEntrarApi_(A, { codigo: c, acepto: true });
  ok(e.ok && e.jam.personas.length === 2 && !e.jam.soyAnfitrion, '2 · con acepto:true entra');
  ok(X.jczPasoApi_(A, { codigo: c, paso: 4 }).error === 'anfitrion' && X.jczTemporizadorApi_(A, { codigo: c, minutos: 3 }).error === 'anfitrion', '2 · el invitado no marca el paso ni el temporizador');
  ok(X.jczPasoApi_(J, { codigo: c, paso: 2 }).jam.paso === 2, '2 · el anfitrión marca el paso');
  const t = X.jczTemporizadorApi_(J, { codigo: c, minutos: 1 });
  ok(t.ok && t.jam.temporizador && t.jam.temporizador.fin === reloj.ms + 60000, '2 · temporizador para todos');
  ok(X.jczLatidoApi_(A, { codigo: c }).jam.paso === 2, '2 · el invitado ve el paso del anfitrión en su latido');
  const pub = JSON.stringify([a, e, t, X.jczLatidoApi_(A, { codigo: c })]);
  ok(pub.indexOf('@') < 0 && pub.indexOf('Apellido') < 0, '2 · ningún correo (ni apellido) sale a los demás');
  ok(X.jczTerminarApi_(A, { codigo: c }).error === 'anfitrion', '2 · el invitado no la termina mientras hay otros');
  ok(X.jczMomentApi_(A, { codigo: c }).ok, '2 · se anota el Moment del plato');
  const f = X.jczTerminarApi_(J, { codigo: c });
  ok(f.ok && f.jam.estado === 'fin' && filas.length === 1 && filas[0][0] === c && filas[0][6] === 1 && filas[0][7] === 1 && filas[0][8] === 1, '2 · terminar guarda UNA fila (pasos, temporizadores, Moments)');
  X.jczMomentApi_(J, { codigo: c });
  ok(filas.length === 1 && filas[0][8] === 2, '2 · un Moment después del cierre actualiza la misma fila');
  ok(X.jczLatidoApi_(A, { codigo: c }).jam.estado === 'fin', '2 · todos ven el cierre');
  ok(X.jczEntrarApi_(yo('luis'), { codigo: c, acepto: true }).error === 'no_existe', '2 · a una Jam terminada no se entra');
}
{
  const { X } = caja(), J = yo('juan');
  const c = X.jczAbrirApi_(J, { receta: 'Pan', paso: 0 }).jam.codigo;
  ['a', 'b', 'c', 'd', 'e'].forEach((n) => X.jczEntrarApi_(yo('p' + n), { codigo: c, acepto: true }));
  ok(X.jczEntrarApi_(yo('pf'), { codigo: c, acepto: true }).error === 'llena', '2 · más de 6 → llena');
  ok(X.jczAbrirApi_(J, { receta: 'Pan', paso: 0 }).jam.codigo === c, '2 · una Jam viva por anfitrión: abrir otra vez devuelve la misma');
}
{
  const { X, reloj } = caja(), J = yo('juan'), A = yo('ana');
  const c = X.jczAbrirApi_(J, { receta: 'Pan', paso: 0 }).jam.codigo;
  X.jczEntrarApi_(A, { codigo: c, acepto: true });
  reloj.ms += 90000; X.jczLatidoApi_(J, { codigo: c });
  const v = X.jczLatidoApi_(A, { codigo: c });
  ok(v.ok && v.jam.personas.length === 2, '2 · quien vuelve tras tener la página oculta sigue dentro (ya había aceptado)');
  ok(X.jczLatidoApi_(yo('luis'), { codigo: c }).error === 'fuera', '2 · quien nunca entró no late');
}
{
  const { X, reloj } = caja(), J = yo('juan');
  const c = X.jczAbrirApi_(J, { receta: 'Pan', paso: 0 }).jam.codigo;
  reloj.ms += 21 * 60000;
  ok(X.jczEntrarApi_(yo('ana'), { codigo: c, acepto: true }).error === 'no_existe', '2 · 20 min sin noticias → vencida');
  ok(X.jczEntrarApi_(yo('ana'), { codigo: 'ABC', acepto: true }).error === 'no_existe', '2 · un código que no sirve no existe');
}

/* 3 · la Cocina */
const html = fs.readFileSync(path.join(RAIZ, 'alma', 'cocina.html'), 'utf8');
ok(/<script src="\.\.\/js\/alma-cocina-jam\.js\?v=/.test(html), '3 · alma/cocina.html carga alma-cocina-jam.js');
ok(/CocinaJam\.cambio\(s\)/.test(html) && /CocinaJam\.montar\(/.test(html), '3 · la Cocina le pasa cada cambio del Recetario y la monta');
const js = fs.readFileSync(path.join(RAIZ, 'js', 'alma-cocina-jam.js'), 'utf8');
ok(!/(window\.)?\bconfirm\(/.test(js), '3 · el aviso de que se graba es propio (isla o panel), nunca window.confirm');
ok(/acepto: true/.test(js) && /visibilityState/.test(js), '3 · entra con acepto:true y el latido solo con la página a la vista');

/* 4 · el aviso no tapa el título, los botones ni a Alma chica (lugarAviso, con las medidas de la portada de una receta) */
{
  const L = R.lugarAviso, S0 = { t: 0, r: 0, b: 0, l: 0 }, toca = (p, w, h, q) => p.x < q.x + q.w && p.x + w > q.x && p.y < q.y + q.h && p.y + h > q.y;
  const libre = (W, H, s, tapa, w, h) => { const p = L(W, H, s, tapa, w, h); return !!p && p.x >= s.l && p.x + w <= W - s.r && p.y >= s.t && p.y + h <= H - s.b && !tapa.some(q => toca(p, w, h, q)); };
  const parado = [{ x: 64, y: 12, w: 44, h: 44 }, { x: 20, y: 350, w: 350, h: 470 }], acostado = [{ x: 64, y: 12, w: 44, h: 44 }, { x: 32, y: 76, w: 348, h: 296 }], alma = { x: 388, y: 21, w: 67, h: 67 };
  ok(libre(390, 844, S0, parado, 366, 153), '4 · parado, el aviso queda entre los botones de arriba y el título');
  ok(libre(844, 390, S0, acostado, 420, 153), '4 · acostado, el aviso queda a la derecha y no tapa el título');
  ok(libre(844, 390, S0, acostado.concat(alma), 420, 153), '4 · con Alma chica ahí, el aviso le deja su lugar');
  ok(libre(844, 390, { t: 0, r: 59, b: 21, l: 59 }, acostado.map(q => ({ ...q, x: q.x + 59 })), 300, 171), '4 · acostado en un teléfono con isla, no se sale de la zona segura');
  ok(L(320, 568, S0, [{ x: 0, y: 0, w: 320, h: 568 }], 296, 90) === null, '4 · si no cabe, lo dice (y el aviso se queda arriba)');
  ok(/acomodar\(x\)/.test(js) && /SANav\.tapada\(\)/.test(js), '4 · el panel se acomoda al abrirse y cuando Alma se mueve');
}
ok(/viaja && \(V\.espera/.test(js) && /data-sa-libre="h2, h3, \.cap"/.test(fs.readFileSync(path.join(RAIZ, 'js', 'alma-recetario.js'), 'utf8')), '4 · el aviso espera a que Alma llegue y la receta le dice a Alma qué texto no tapar (data-sa-libre)');
/* 5 · los botones del Recetario toman el relleno y la letra de su clase: «Mi cocina» y «Joule» tocaban el borde */
ok(/:where\(\.rc\) button \{/.test(html) && !/(^|\n)\s*\.rc button \{/.test(html), '5 · la regla general de los botones de .rc va con :where (no le gana a la clase de cada botón)');

if (fallo) process.exit(1);
console.log('OK · Jam session en la Cocina');
