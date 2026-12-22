/* NOTAS (Juan, 22-dic-2026). Decisión 148 (docs/decisiones/148-notas.md)
   apps-script/notasalma.js corrido con dobles y js/alma-notas.js:
   1. Repetir un envío no duplica; la nota queda en la hoja ANTES de llamar a la IA y, sin cerebro, se queda por ordenar.
   2. «métela en X» lo decide el código, sin IA; la instrucción sale del texto; «ponlo en marcha» no es un tema.
   3. Si la IA pierde ideas o un enlace, se guarda lo original entero en Ideas sueltas.
   4. Nadie toca notas de otra persona.
   5. Implementar pide una sola vez aunque el aparato repita, y si no salió la nota vuelve a quedar lista.
   6. Se tacha sola solo cuando su pedido quedó unido.
   7. La pantalla: el aparato guarda antes de decir «Guardada»; nada entra como HTML; Notas arriba y Navegación solo abajo.
   Con navegador (node .github/notas-alma.js --navegador [carpeta de capturas]): sin internet guarda, al volver sale y se
   ordena; una nota de voz sin transcribir no se pierde; pestañas, índice, mover, copiar, implementar y tachar.
   node .github/notas-alma.js [--navegador] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function servidor() {
  const filas = [['cab']], T = { ia: () => '', chat: [], micros: [], iaVeces: 0, chatDice: { ok: true, alma: { texto: 'Listo, quedó pedido.' }, claude: { ok: true, id: 'pc1', micro: 'pj1' } } };
  const sin = (v) => (typeof v === 'string' && v[0] === "'" ? v.slice(1) : v);
  const sh = { getLastRow: () => filas.length, getRange: (f, c, n, m) => ({ getValues: () => filas.slice(f - 1, f - 1 + n).map((r) => r.slice(c - 1, c - 1 + m)), setValues: (v) => v.forEach((r, i) => { filas[f - 1 + i] = r.map(sin); }) }) };
  const g = { console: { error() {}, log() {} }, CFG: { MODELO_CLASIFICADOR: 'x' }, MICRO_ESTADOS_: { unido: 'unido' }, hojaCrear_: () => sh, candadoTomar_: () => () => {},
    chatSesAdm_: (s) => (s && s.email ? { email: s.email } : null), chatPrincipal_: () => ({ email: 'a@x' }), regLista_: () => [{ ruta: { proyecto: 'Alma App', subproyecto: 'Clubs' } }],
    claude_: (...a) => { T.iaVeces++; T.enHoja = filas.length; return T.ia(...a); }, chatEnviar_: (s, b) => { T.chat.push(b.texto); return T.chatDice; }, microFilasTodas_: () => T.micros,
    transcribirDiag_: () => ({ texto: T.voz || '' }), Utilities: { newBlob: () => ({}), base64Decode: () => [] } };
  vm.createContext(g); vm.runInContext(leer('apps-script/notasalma.js'), g);
  return { g, T, filas, api: (b, e) => g.notasApi_({ email: e || 'a@x' }, b), subir: (n, e) => g.notasApi_({ email: e || 'a@x' }, { op: 'sincronizar', subir: [].concat(n) }) };
}
const nota = (id, texto, x) => Object.assign({ id: 'n' + id + '000000', texto, creada: 1 }, x);

{ const s = servidor(); s.T.ia = () => { throw new Error('sin saldo'); };
  let r = s.subir(nota('a', 'Un reloj para la cocina')); ok(r.ok && r.notas.length === 1 && r.notas[0].estado === 'por_ordenar' && s.T.enHoja === 2, '1 · guardada antes de llamar a la IA; sin cerebro queda por ordenar');
  s.T.ia = () => '{"ideas":[{"tema":"Cocina","texto":"Un reloj para la cocina"}]}'; r = s.subir(nota('a', 'Un reloj para la cocina'));
  ok(r.notas.length === 1 && r.notas[0].estado === 'lista' && r.notas[0].tema === 'Cocina', '1 · repetir no duplica y, al volver el cerebro, se ordena');
  ok(!s.g.notasApi_(null, {}).ok, '1 · sin sesión, nada'); }
{ const s = servidor(), p = (t, l) => JSON.parse(JSON.stringify(s.g.notasPideTema_(t, l || ['Clubs', 'IA local'])));
  const casos = [['Probar el modelo nuevo, quiero que lo metas dentro de las notas de IA local', 'IA local', 'Probar el modelo nuevo'], ['Un saludo al entrar. Métela en clubs.', 'Clubs', 'Un saludo al entrar.'], ['En las notas de Clubs: un ranking', 'Clubs', 'un ranking'], ['Pintar la sala, por favor ponla en el tema Casa nueva', 'Casa nueva', 'Pintar la sala'], ['Un botón rojo y guárdala en Diseño', 'Diseño', 'Un botón rojo'], ['Otra idea, métela en Clubs por favor', 'Clubs', 'Otra idea']];
  casos.forEach(([t, tema, tx]) => { const r = p(t); ok(r && r.tema === tema && r.texto === tx, '2 · «' + t + '» → ' + JSON.stringify(r)); });
  ['Cuando esté listo, ponlo en marcha', 'La luz se mete en la sala', 'Un reloj para la cocina'].forEach((t) => ok(p(t) === null, '2 · «' + t + '» no pide un tema'));
  const r = s.subir(nota('b', 'Un ranking, métela en Clubs')); ok(s.T.iaVeces === 0 && r.notas[0].tema === 'Clubs' && r.notas[0].texto === 'Un ranking', '2 · lo que pide la persona no pasa por la IA'); }
{ const s = servidor(), largo = 'Primero la cámara con fondo. Después el juego de cartas para niños. Y mirar esto https://x.co/abc';
  s.T.ia = () => '{"ideas":[{"tema":"Cámara","texto":"cámara"}]}'; let r = s.subir(nota('c', largo)); ok(r.notas.length === 1 && r.notas[0].texto === largo && r.notas[0].tema === 'Ideas sueltas', '3 · si la IA resume, queda lo original entero');
  s.T.ia = () => '{"ideas":[{"tema":"Cámara","texto":"Primero la cámara con fondo."},{"tema":"clubs","texto":"Después el juego de cartas para niños. Y mirar esto https://x.co/abc"}]}'; r = s.subir(nota('d', largo));
  ok(r.notas.length === 3 && r.temas.includes('Cámara'), '3 · varias ideas, cada una en su tema');
  s.T.ia = () => '{"ideas":[{"tema":"Cámara","texto":"Primero la cámara con fondo. Después el juego de cartas para niños. Y mirar esto"}]}'; r = s.subir(nota('e', largo)); ok(r.notas.find((x) => x.id.startsWith('ne')).texto === largo, '3 · un enlace perdido devuelve lo original');
  const t = 'Una frase corta. '.repeat(900), tr = s.g.notasTrozos_(t); ok(tr.length > 1 && tr.every((x) => x.length <= 7000) && tr.join(' ').replace(/\s+/g, ' ') === t.trim(), '3 · una nota muy larga se parte sin perder nada'); }
{ const s = servidor(); s.subir(nota('f', 'Mía, métela en Casa'));
  s.g.notasApi_({ email: 'b@x' }, { op: 'sincronizar', cambios: [{ id: 'nf000000', estado: 'quitada' }] }); s.api({ op: 'implementar', cid: 'i1234567', ids: ['nf000000'] }, 'b@x');
  const b = s.api({ op: 'sincronizar' }, 'b@x'), a = s.api({ op: 'sincronizar' }); ok(b.notas.length === 0 && a.notas[0].estado === 'lista' && s.T.chat.length === 0, '4 · otra persona no la ve, no la quita y no la implementa');
  s.subir(nota('f', 'Con el mismo id, métela en Casa'), 'b@x'); ok(s.api({ op: 'sincronizar' }, 'b@x').notas.length === 1, '4 · el mismo id en otra persona no se confunde'); }
{ const s = servidor(); s.subir([nota('g', 'Uno, métela en Casa'), nota('h', 'Dos, métela en Casa')]);
  const b = { op: 'implementar', cid: 'i7654321', ids: ['ng000000', 'nh000000'], ajuste: 'solo en el iPad' }; let r = s.api(b); s.api(b);
  ok(s.T.chat.length === 1 && /• Uno\n• Dos/.test(s.T.chat[0]) && /Ajuste: solo en el iPad/.test(s.T.chat[0]) && r.notas.every((x) => x.estado === 'va'), '5 · implementar va una sola vez, con las notas y el ajuste');
  s.T.micros = [{ id: 'pj1', estado: 'en trabajo', actualizado: Date.now() + 1e6 }]; ok(s.api({ op: 'sincronizar' }).notas.every((x) => x.estado === 'va'), '6 · mientras se trabaja sigue abierta');
  s.T.micros[0].estado = 'unido'; ok(s.api({ op: 'sincronizar' }).notas.every((x) => x.estado === 'hecha'), '6 · unido el cambio, se tacha sola');
  const z = servidor(); z.T.chatDice = { ok: true, claude: { ok: false }, alma: { texto: 'No salió' } }; z.subir(nota('g', 'Uno, métela en Casa')); r = z.api(b); ok(!r.ok && r.notas[0].estado === 'lista', '5 · si no salió, la nota vuelve a quedar lista'); }
{ const s = servidor(); ['=1+1', '12/3', "'hola", '2026', 'true'].forEach((t) => ok(s.g.notasCelda_(t)[0] === "'", '1 · «' + t + '» se guarda como texto')); ok(s.g.notasCelda_('hola') === 'hola', '1 · lo demás, igual'); }

const JS = leer('js/alma-notas.js'), INI = leer('alma/inicio.html'), TAB = leer('js/alma-tablero.js'), COD = leer('apps-script/Código.js');
ok(/bien = colaPoner\(c\)[^;]*; pintar\(\); avisar\(bien \? "Guardada"/.test(JS), '7 · «Guardada» solo si quedó en el aparato');
ok((JS.match(/innerHTML/g) || []).length === 1 && /s\.innerHTML = ICO\[k\]/.test(JS), '7 · solo los iconos propios usan innerHTML; las notas entran como texto');
ok(!/sa_foto:[^"]*"[^;]*COLA_K|COLA_K = "sa_foto/.test(JS), '7 · lo que no ha salido no se va al cerrar la sesión');
ok(/id="b-notas"/.test(INI) && !/id="b-nav"/.test(INI) && /AlmaTablero\.pantalla\("notas"\)/.test(INI) && /window\.AlmaNavegador = function/.test(INI), '7 · Notas arriba; el Navegador ya no tiene botón ahí');
ok(/calle: \["musica", "camara", "nav"/.test(TAB) && /casa: \["cocina", "musica", "camara", "lectura", "nav"/.test(TAB) && /data-p="notas"/.test(TAB), '7 · Navegación, fácil de encontrar en el menú de abajo de los dos aparatos');
ok(/case 'notas': return json_\(notasApi_\(ses, body\)\)/.test(COD), '7 · la acción «notas» pide sesión');

async function navegador(salida) {
  const { chromium } = require('playwright'), http = require('http'), s = servidor(); let caida = true;
  s.T.ia = (m, n, sis, u) => { const t = JSON.parse(u).nota; return JSON.stringify({ ideas: t.split('\n').map((x) => ({ tema: /jard/i.test(x) ? 'Jardín' : 'Cocina', texto: x })) }); };
  const pag = '<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;background:#ddd6cf}.tbo-pantallas{position:fixed;inset:12px 8px 80px}.tbo-pantalla{position:absolute;inset:0}</style><div class="tbo" data-pantalla="notas"><div class="tbo-pantallas"><section class="tbo-pantalla tbo-on"></section></div></div><script>window.SAAuth={session:function(){return{e:"a@x"}}};window.ALMA={notas:function(b){return fetch("/hub",{method:"POST",body:JSON.stringify(b)}).then(function(r){return r.json()})}}</script><script src="/n.js"></script><script>AlmaNotas.montar(document.querySelector("section"))</script>';
  const srv = http.createServer((q, r) => { if (q.url === '/n.js') { r.end(JS); return; } if (q.url !== '/hub') { r.setHeader('content-type', 'text/html;charset=utf-8'); r.end(pag); return; }
    let b = ''; q.on('data', (d) => b += d).on('end', () => { if (caida) { r.statusCode = 500; r.end('x'); return; } r.end(JSON.stringify(s.api(JSON.parse(b)))); }); }).listen(0);
  const u = 'http://localhost:' + srv.address().port + '/', nav = await chromium.launch(), errs = [];
  for (const [w, h] of [[390, 844], [1180, 820], [820, 1180], [844, 390]]) {
    s.filas.length = 1; caida = false; s.T.voz = ''; const cx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }), p = await cx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); const N = w + '×' + h + ' · ';
    const foto = (n) => salida ? p.screenshot({ path: path.join(salida, w + '-' + n + '.png') }) : null, txt = (q) => p.locator(q).allInnerTexts();
    const escribe = async (t) => { await p.fill('.anx-escribe textarea', t); await p.click('.anx-mic'); };
    await p.goto(u); await foto('vacia'); await cx.setOffline(true); await escribe('Un reloj para la cocina'); await escribe('Regar solo el jardín'); 
    ok((await txt('.anx-c')).length === 2 && /Sin internet/.test((await txt('.anx-estado')).join()), N + 'sin internet, guardadas y a la vista'); await foto('sin-internet');
    await cx.setOffline(false); await p.waitForFunction(() => document.querySelectorAll('.anx-tab').length === 2 && !AlmaNotas._.cola().notas.length, null, { timeout: 9000 }).catch(() => {});
    ok((await txt('.anx-tab')).sort().join() === 'Cocina,Jardín', N + 'al volver internet se ordenan solas: ' + (await txt('.anx-tab')));
    /* de voz: primero sin transcribir, después sí */
    await p.evaluate(() => new Promise((ok) => { const q = indexedDB.open('alma-notas', 1); q.onupgradeneeded = () => q.result.createObjectStore('voz'); q.onsuccess = () => { const t = q.result.transaction('voz', 'readwrite'); t.objectStore('voz').put(new Uint8Array([1, 2, 3]).buffer, 'nvoz000001'); t.oncomplete = () => { q.result.close(); const k = 'alma-notas:cola', c = AlmaNotas._.cola(); c.notas.push({ id: 'nvoz000001', texto: '', voz: 1, mime: 'audio/mp4', dur: 4, origen: 'voz', creada: Date.now(), de: 'a@x' }); localStorage.setItem(k, JSON.stringify(c)); ok(); }; }; }));
    await p.evaluate(() => AlmaNotas.sincronizar()); ok(await p.evaluate(() => AlmaNotas._.cola().notas.length === 1), N + 'una nota de voz sin transcribir se queda en el aparato');
    s.T.voz = 'Cambiar el horno'; await p.evaluate(() => AlmaNotas.sincronizar()); await p.waitForTimeout(150); ok(await p.evaluate(() => !AlmaNotas._.cola().notas.length) && s.filas.some((f) => f[3] === 'Cambiar el horno'), N + 'transcrita, sale');
    await escribe('<img src=x onerror=window.mal=1> una lámpara, métela en Iluminación de la terraza'); await p.waitForFunction(() => /Iluminación/.test(document.querySelector('.anx-tabs').innerText), null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => !window.mal && !document.querySelector('.anx img')) && (await txt('.anx-tab')).includes('Iluminación de la terraza'), N + 'va al tema que pides y el HTML es texto');
    await p.evaluate(() => AlmaNotas.recibir(['Aceite', 'Pan', 'Sal gruesa', 'Cuchillos nuevos', 'Una tabla de madera'].join('\n') + '\nPodar el jardín')); await p.waitForTimeout(500);
    await p.click('.anx-idx'); await foto('indice'); await p.fill('.anx-busca', 'cuchillos'); ok((await txt('.anx-fila')).join().includes('Cocina') && (await txt('.anx-fila')).length === 1, N + 'el índice encuentra un tema por lo que dice una nota'); await p.click('.anx-fila');
    ok(await p.evaluate(() => AlmaNotas._.N.tema === 'Cocina'), N + 'y salta a él'); await foto('tema');
    const antes = s.T.chat.length; await p.click('.anx-c .anx-b.si >> nth=0'); await p.fill('.anx-hoja textarea', 'en negro'); await foto('implementar'); await p.click('.anx-hoja .anx-b.si'); await p.waitForTimeout(500);
    ok(s.T.chat.length === antes + 1 && /Ajuste: en negro/.test(s.T.chat[antes]) && (await txt('.anx-c.va')).length === 1, N + 'implementar la manda a Alma con su ajuste'); await p.click('.anx-c.va .anx-b'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.anx-c.hecha > p')).textDecorationLine === 'line-through'), N + 'implementada: tachada y a la vista');
    await p.click('.anx-c.lista .anx-r[aria-label="Más opciones"] >> nth=0'); await p.click('.anx-fila >> nth=0'); await p.fill('.anx-busca', 'Regalos'); await p.click('.anx-fila'); await p.waitForTimeout(400); ok((await txt('.anx-tab')).includes('Regalos'), N + 'mover a un tema nuevo'); await foto('final');
    ok(await p.evaluate(() => { const s = document.querySelector('section').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.anx button')].every((b) => { const r = b.getBoundingClientRect(); return !r.width || (r.height >= 43.5 && (b.closest('.anx-tabs') || (r.left >= s.left - 1 && r.right <= s.right + 1))); }); }), N + 'nada se sale y todo botón mide 44 o más');
    await cx.close();
  }
  ok(!errs.length, 'sin errores en la página ' + errs.join(' | ')); await nav.close(); srv.close();
}
(async () => { if (process.argv.includes('--navegador')) await navegador(process.argv[process.argv.indexOf('--navegador') + 1]); process.exit(fallo); })();
