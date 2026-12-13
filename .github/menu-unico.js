/* EL MENÚ ÚNICO (Juan, 11-dic-2026, banco «Menú único y cielo por hora»; T6 y T7 de specs/2026-12-11-menu-unico: «Creo que
   todavía no me has entendido el concepto del menú de navegación»). UNA sola pieza, SAMenu (js/sa-nav.js), para el menú de
   abajo del inicio, el menú del Tablero y las pestañas de arriba del Centro de mando; y en el inicio, al girar, es Alma la que
   guarda el menú, se lo lleva y lo vuelve a sacar (Decisión 034 (docs/decisiones/034-giro-del-menu.md)). Sin navegador, en segundos:
   1. js/sa-nav.js define SAMenu una sola vez, con los cinco movimientos (Salta, Se rellena, Gelatina, Gota, Se desliza),
      sorteados sin repetir el anterior, y con «reducir movimiento» todo en su lugar.
   2. Los tres menús lo usan (SAMenu.crear): el inicio (#tb-apps), el Tablero (.tbo-tira) y el Centro de mando (pvMenu); ninguno
      arma otro (ni la Gota, ni SAMov.insignia, ni las pestañas viejas san-pv-seg).
   3. El vidrio del menú es el de la fase (--vid-barra y --vid-filtro), el mismo de la barra de arriba del inicio.
   4. El Giro del inicio mueve a Alma: biGiro() le pide el viaje a la roca (SANav.escena con giro) y el menú se guarda en ella
      (fotoBarra con biAlma); el botón Tablero ya no viaja (sin SANav.giroCamino ni titereAncla en el inicio).
   5. Una sola tabla, la misma píldora (Juan, 12-dic-2026: «el menú ya no es tipo píldora, sino un cuadrado redondeado, y
      cambió la posición de los íconos»; Decisión 047): los botones de los dos menús salen de menuBotones() (APPS y
      ORDEN_MENU); el inicio y el Tablero crean SAMenu con el mismo vidrio y la misma escala (biEscala); el riel del Tablero
      no tiene forma propia; tocar un menú no deja que el click fantasma abra otra opción (FANT).
   6. Alma primero (Juan, 12-dic-2026, banco de Ajustes: «Alma siempre tiene que estar en el menú de navegación… como el primer
      ícono… es una regla»; Decisión 048): todo menú de navegación empieza con Alma, como el Tablero (la roca en .tbo-hueco) y
      Ajustes (#aj-alma antes de #aj-menu). Cada SAMenu.crear del repo está en MENUS_NAV con cómo cumple; uno nuevo sin
      registrar falla.
   Con navegador (node .github/menu-unico.js --navegador; necesita playwright): abre el inicio a 390 × 844 y mira que los tres
   menús sean SAMenu, que dos cambios seguidos hagan movimientos distintos y que al acostar la pantalla Alma haga el Giro.
   node .github/menu-unico.js [raíz] [--prueba] [--navegador] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const PRUEBA = process.argv.includes('--prueba');
const R = process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const QUE = 'El menú único es SAMenu (js/sa-nav.js): úsalo con SAMenu.crear(marco, { eje, vidrio, sel }); no armes otro menú. T6 de specs/2026-12-11-menu-unico.';

function fn(src, nombre) {
  const m = new RegExp('\\n  function ' + nombre + '\\([^)]*\\) \\{[^\\n]*\\}\\n').exec(src) || new RegExp('\\n  function ' + nombre + '\\([^)]*\\) \\{[^\\n]*\\n[\\s\\S]*?\\n  \\}\\n').exec(src); return m ? m[0] : ''; }

function revisarPieza(nav) {
  const err = [];
  if ((nav.match(/\bw\.SAMenu = /g) || []).length !== 1) err.push('js/sa-nav.js define SAMenu una sola vez (w.SAMenu = …). ' + QUE);
  const ef = /var EF = \{([\s\S]*?)\n  \};/.exec(nav);
  const nombres = ef ? [...ef[1].matchAll(/nombre: "([^"]+)"/g)].map((m) => m[1]) : [];
  if (nombres.join(' · ') !== 'Salta · Se rellena · Gelatina · Gota · Se desliza') err.push('SAMenu: los cinco movimientos del banco (Salta, Se rellena, Gelatina, Gota, Se desliza); hoy: ' + (nombres.join(', ') || 'ninguno') + '. ' + QUE);
  const so = fn(nav, 'sortear');
  if (!/k !== ULTIMO/.test(so) || !/ULTIMO = k/.test(so)) err.push('SAMenu sortear(): nunca el mismo movimiento dos veces seguidas (ULTIMO, de todos los menús). ' + QUE);
  if (!/RM \? "auto" : "smooth"/.test(nav) || !/prefers-reduced-motion: reduce/.test(nav)) err.push('SAMenu: con «reducir movimiento» todo cambia en su lugar (RM). ' + QUE);
  return err;
}
function revisarUsos(nav, tab, ini) {
  const err = [];
  if (!/BI\.menu = SAMenu\.crear\(fr, \{[^}]*vidrio: true/.test(tab)) err.push('el inicio: el menú de abajo (#tb-apps) es SAMenu.crear(fr, { …, vidrio: true }) en biArranca de js/alma-tablero.js. ' + QUE);
  if (!/T\.menu = SAMenu\.crear\(\$\("\.tbo-tira"\)/.test(tab)) err.push('el Tablero: su menú (.tbo-tira) es SAMenu.crear. ' + QUE);
  const pm = fn(nav, 'pvMenu');
  if (!/SAMenu\.crear\(sg, \{[^}]*vidrio: true/.test(pm) || !/pvMenu\(\)/.test(fn(nav, 'pendTemas'))) err.push('el Centro de mando: sus pestañas de arriba son SAMenu (pvMenu, con vidrio) y pendTemas las usa. ' + QUE);
  if (/class="tbo-gota"|function gotaPinta\(|SAMov\.insignia\(/.test(tab)) err.push('js/alma-tablero.js: sin la Gota ni SAMov.insignia (el menú del Tablero es SAMenu). ' + QUE);
  if (/"san-seg san-pv-seg"/.test(nav)) err.push('js/sa-nav.js: sin las pestañas viejas del Centro de mando (san-pv-seg). ' + QUE);
  if (!/<div class="tb-apps" id="tb-apps"[^>]*><button type="button" id="tb-b-tablero"/.test(ini)) err.push('alma/inicio.html: el Tablero es la primera opción del menú de abajo (dentro de #tb-apps). ' + QUE);
  return err;
}
function revisarVidrio(nav, ini) {
  const err = [];
  const v = (/\.sa-menu\.sa-menu-vidrio\{([^}]*)\}/.exec(nav) || ['', ''])[1], a = (/\n {2}\.ini-arriba \{([^}]*)\}/.exec(ini) || ['', ''])[1];
  if (!/background:var\(--vid-barra\)/.test(v) || !/backdrop-filter:var\(--vid-filtro\)/.test(v)) err.push('SAMenu: el vidrio del menú es el de la fase (--vid-barra y --vid-filtro, Decisión 035). ' + QUE);
  if (a && (!/var\(--vid-barra\)/.test(a) || !/var\(--vid-filtro\)/.test(a))) err.push('alma/inicio.html: la barra de arriba (.ini-arriba) lleva el mismo vidrio que el menú (--vid-barra y --vid-filtro).');
  return err;
}
function revisarTabla(tab, ini) {
  const err = [], Q = ' Decisión 047 (docs/decisiones/047-menu-una-tabla.md): los dos menús salen de la tabla única (APPS y ORDEN_MENU de js/alma-tablero.js) con menuBotones(); no escribas otra lista.';
  if (!/\n  var APPS = \{/.test(tab) || !/\n  var ORDEN_MENU = \{/.test(tab) || !/\n  function menuBotones\(enTablero\) \{/.test(tab)) err.push('js/alma-tablero.js: falta la tabla del menú (var APPS, var ORDEN_MENU y menuBotones).' + Q);
  if (/\n  var MENU = /.test(tab) || /data-p="(?!inicio")[a-z]+"[^\n]*tbo-(?:op|rail)/.test(tab)) err.push('js/alma-tablero.js: el Tablero tiene su propia lista de botones (MENU o botones escritos en armar()).' + Q);
  if (!/'<div class="tbo-tira"><\/div>'/.test(tab) || !/menuBotones\(true\)\.forEach\(function \(b\) \{ \$\("\.tbo-tira"\)\.appendChild\(b\); \}\);/.test(tab)) err.push('js/alma-tablero.js: el menú del Tablero (.tbo-tira) nace vacío y lo llena menuBotones(true).' + Q);
  if (!/menuBotones\(false\)\.forEach\(function \(b\) \{ fr\.appendChild\(b\);/.test(tab) || /<div class="tb-apps"[^>]*>(?:(?!<\/div>)[\s\S])*data-app="/.test(ini)) err.push('el menú del inicio (#tb-apps) lo llena menuBotones(false); en alma/inicio.html solo va el botón del Tablero.' + Q);
  const op = (re) => (re.exec(tab) || ['', ''])[1];
  const oi = op(/BI\.menu = SAMenu\.crear\(fr, \{([^}]*)\}/), ot = op(/T\.menu = SAMenu\.crear\(\$\("\.tbo-tira"\), \{([^}]*)\}/);
  if (!/vidrio: true/.test(oi) || !/vidrio: true/.test(ot) || !/escala: biEscala\(\)/.test(oi) || !/escala: biEscala\(\)/.test(ot)) err.push('la misma píldora: el inicio y el Tablero crean SAMenu con vidrio: true y escala: biEscala() (hoy: «' + oi.trim() + '» y «' + ot.trim() + '»).' + Q);
  if (/border-radius:\s*(?!0|999)[0-9]/.test((/"\.tbo-rail\{([^"]*)\}"/.exec(tab) || ['', ''])[1])) err.push('.tbo-rail no tiene forma propia (era el cuadrado redondeado): solo acomoda la roca, el menú y «‹ Alma».' + Q);
  if (!/var FANT = \{/.test(tab) || !/FANT\.el = b; fn\(\);/.test(tab)) err.push('toque(): después de abrir con el dedo, el click fantasma no puede caer en otra opción (FANT).' + Q);
  return err;
}
/* 6 · Alma primero (Decisión 048). Cada lugar que crea un SAMenu, con cómo va Alma de primera (o por qué es la excepción). */
const ALMA = 'Decisión 048 (docs/decisiones/048-alma-primero-en-el-menu.md): Alma es el primer ícono de todo menú de navegación, como en el Tablero (la roca en .tbo-hueco) y en Ajustes (#aj-alma antes del menú). Pon a Alma antes del SAMenu y registra el menú en MENUS_NAV de .github/menu-unico.js.';
const MENUS_NAV = {
  'js/alma-tablero.js|$(".tbo-tira")': 'el Tablero: la roca viaja a .tbo-hueco, el primer lugar del riel',
  'alma/inicio.html|$("aj-menu")': 'Ajustes: #aj-alma (la roca) antes del menú',
  'js/alma-tablero.js|fr': 'el inicio: Alma es la pantalla entera y el menú se guarda en ella al girar (Decisión 034)',
  'js/sa-nav.js|sg': 'el Centro de mando: son las pestañas de sus vistas, dentro de un panel que se abre desde Alma',
  'js/sa-nav.js|marco': 'la definición de SAMenu (su comentario)'
};
function llamadasMenu(R) {
  const L = [], ver = (dir) => {
    for (const n of fs.readdirSync(path.join(R, dir), { withFileTypes: true })) {
      const rel = dir ? dir + '/' + n.name : n.name;
      if (n.isDirectory()) { if (!/^(\.|node_modules$|docs$|specs$|kits$|tools$)/.test(n.name)) ver(rel); continue; }
      if (!/\.(js|html)$/.test(n.name)) continue;
      const src = fs.readFileSync(path.join(R, rel), 'utf8');
      for (const m of src.matchAll(/SAMenu\.crear\(\s*(\$\([^)]*\)|[\w.$]+)/g)) L.push(rel + '|' + m[1]);
    }
  };
  ver(''); return L;
}
function revisarAlmaPrimero(tab, ini, llamadas) {
  const err = [];
  if (!/<i class="tbo-hueco"/.test(tab) || !/\.tbo-tel \.tbo-hueco\{order:0/.test(tab) || !/\.tbo\.tbo-abajo:not\(\.tbo-tel\) \.tbo-hueco\{order:0/.test(tab)) err.push('el Tablero: la roca (.tbo-hueco) va primero en el riel (order:0 en el teléfono y abajo). ' + ALMA);
  if (!/<nav class="aj-nav" id="aj-nav"[^>]*><button type="button" class="aj-alma" id="aj-alma"[^>]*><svg data-roca-quieta[\s\S]*?<\/svg><\/button><div class="aj-menu" id="aj-menu">/.test(ini)) err.push('Ajustes: el menú (#aj-nav) empieza con Alma (#aj-alma, la roca quieta) y después el Menú único (#aj-menu). ' + ALMA);
  for (const k of new Set(llamadas)) if (!MENUS_NAV[k]) err.push('un menú nuevo sin Alma registrada: SAMenu.crear en ' + k.replace('|', ' con ') + '. ' + ALMA);
  return err;
}
function revisarGiro(tab) {
  const err = [], bg = fn(tab, 'biGiro'), fb = fn(tab, 'fotoBarra');
  if (!/SANav\.escena\(\{ giro: true/.test(bg)) err.push('biGiro(): en el inicio es Alma la que viaja: SANav.escena({ giro: true, desde, espera: true, llega, vuelta: !BI.lado }). Decisión 034 (docs/decisiones/034-giro-del-menu.md)');
  if (/SANav\.giroCamino\(|titereAncla\(/.test(bg)) err.push('biGiro(): el botón Tablero ya no viaja (sin SANav.giroCamino ni titereAncla): el menú se guarda en Alma. Decisión 034 (docs/decisiones/034-giro-del-menu.md)');
  if (!/biAlma\(m\)/.test(fb)) err.push('fotoBarra(): el centro del Giro del inicio es Alma (biAlma). Decisión 034 (docs/decisiones/034-giro-del-menu.md)');
  return err;
}

if (PRUEBA) {
  const navBien = '\n  w.SAMenu = {};\n  var EF = {\n    a: { nombre: "Salta" },\n    b: { nombre: "Se rellena" },\n    c: { nombre: "Gelatina" },\n    d: { nombre: "Gota" },\n    e: { nombre: "Se desliza" }\n  };\n  function sortear() { var L = Object.keys(EF).filter(function (k) { return k !== ULTIMO; }); var k = L[0]; ULTIMO = k; return k; }\n  x(RM ? "auto" : "smooth"); "prefers-reduced-motion: reduce";\n';
  ok(!revisarPieza(navBien).length, 'prueba · la pieza con sus cinco movimientos y sin repetir pasa');
  ok(revisarPieza(navBien.replace('k !== ULTIMO', 'true')).some((e) => /dos veces seguidas/.test(e)), 'prueba · sortear sin mirar el anterior falla');
  ok(revisarPieza(navBien + 'w.SAMenu = {};').some((e) => /una sola vez/.test(e)), 'prueba · un segundo SAMenu falla');
  const tabViejo = '\n  function biGiro() {\n    yo.k = SANav.giroCamino({ vuelta: !BI.lado }, g0.c, f1.c, f1.s / 2);\n  }\n  T.menu = SAMenu.crear($(".tbo-tira"), {});\n  function gotaPinta() {}\n';
  ok(revisarGiro(tabViejo).length === 3, 'prueba · el Giro del inicio con el botón Tablero que viaja falla');
  ok(revisarUsos('', tabViejo, '').some((e) => /la Gota/.test(e)) && revisarUsos('', tabViejo, '').some((e) => /Centro de mando/.test(e)), 'prueba · la Gota del Tablero y un Centro de mando sin SAMenu fallan');
  const tabla = fs.readFileSync(path.join(R, 'js/alma-tablero.js'), 'utf8'), iniR = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
  ok(!revisarTabla(tabla, iniR).length, 'prueba · 5 · la tabla de verdad pasa');
  ok(revisarTabla(tabla.replace('vidrio: true, escala: biEscala() });\n', 'vidrio: false });\n'), iniR).some((e) => /misma píldora/.test(e)), 'prueba · 5 · el menú del Tablero con otro vidrio u otra escala falla');
  ok(revisarTabla(tabla.replace('\n  var APPS = {', '\n  var MENU = [];\n  var APPS = {'), iniR).some((e) => /propia lista/.test(e)), 'prueba · 5 · una lista propia del Tablero (MENU) falla');
  ok(revisarTabla(tabla, iniR.replace('id="tb-b-tablero"', 'id="tb-b-tablero"></button><button data-app="musica"')).some((e) => /solo va el botón/.test(e)), 'prueba · 5 · un botón de app escrito en el inicio falla');
  ok(revisarTabla(tabla.replace('FANT.el = b; fn();', 'fn();'), iniR).some((e) => /fantasma/.test(e)), 'prueba · 5 · sin la guarda del click fantasma falla');
  const llam = llamadasMenu(R);
  ok(!revisarAlmaPrimero(tabla, iniR, llam).length, 'prueba · 6 · los menús de verdad tienen a Alma primero');
  ok(revisarAlmaPrimero(tabla, iniR.replace('<button type="button" class="aj-alma" id="aj-alma"', '<button type="button" class="aj-otro" id="aj-otro"'), llam).some((e) => /Ajustes/.test(e)), 'prueba · 6 · Ajustes sin Alma de primera falla');
  ok(revisarAlmaPrimero(tabla, iniR, llam.concat(['alma/nueva.html|$("menu")'])).some((e) => /sin Alma registrada/.test(e)), 'prueba · 6 · un SAMenu nuevo sin registrar falla');
  ok(revisarAlmaPrimero(tabla.replace('.tbo-tel .tbo-hueco{order:0', '.tbo-tel .tbo-hueco{order:9'), iniR, llam).some((e) => /Tablero/.test(e)), 'prueba · 6 · el Tablero con la roca al final falla');
  if (fallo) process.exit(1); console.log('Todo bien.'); process.exit(0);
}

const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), TAB = leer('js/alma-tablero.js'), INI = leer('alma/inicio.html');
const pasos = [['1 · SAMenu: una sola pieza en js/sa-nav.js, con Salta, Se rellena, Gelatina, Gota y Se desliza al azar (nunca el mismo dos veces seguidas) y «reducir movimiento»', revisarPieza(NAV)],
  ['2 · el inicio, el Tablero y el Centro de mando usan el mismo menú (SAMenu.crear) y ninguno arma otro', revisarUsos(NAV, TAB, INI)],
  ['3 · el vidrio del menú es el de la fase, el mismo de la barra de arriba', revisarVidrio(NAV, INI)],
  ['4 · el Giro del inicio mueve a Alma: el menú se guarda en ella, ella viaja y lo vuelve a sacar', revisarGiro(TAB)],
  ['5 · una sola tabla y la misma píldora: los dos menús salen de menuBotones(), con el mismo vidrio y la misma escala, sin forma propia del riel ni click fantasma (Decisión 047)', revisarTabla(TAB, INI)],
  ['6 · Alma primero: todo menú de navegación empieza con Alma, como el Tablero y Ajustes (Decisión 048)', revisarAlmaPrimero(TAB, INI, llamadasMenu(R))]];
pasos.forEach(([m, e]) => { e.forEach((x) => console.log('::error::' + x)); ok(!e.length, m); });
if (!process.argv.includes('--navegador')) { console.log(fallo ? '' : 'Todo bien. (la parte con navegador: node .github/menu-unico.js --navegador)'); process.exit(fallo); }

/* ── Con navegador ── */
(async () => {
  const http = require('http');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('::error::falta playwright (npm i playwright)'); process.exit(1); }
  const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
  const s = http.createServer((q, r) => {
    const f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((l) => s.listen(0, '127.0.0.1', l));
  const base = 'http://127.0.0.1:' + s.address().port + '/';
  const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, locale: 'es-GT', timezoneId: 'Europe/Madrid', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((x) => { try { localStorage.setItem('sa_auth', x); } catch (e) {} }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url();
    if (/script\.google(usercontent)?\.com/.test(u)) { let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {} return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'verify' ? { ok: true, profile: PERFIL } : b.action === 'pendientes' ? { ok: true, areas: [], atencion: [], leer: [], listo: [], total: 0, proyectos: [] } : { ok: true, prueba: true }) }); }
    if (q.method() !== 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    if (!u.startsWith(base)) return route.abort(); return route.continue();
  });
  const page = await ctx.newPage(), errores = []; page.on('pageerror', (e) => errores.push(String(e.message || e)));
  await page.goto(base + 'alma/inicio.html'); await page.waitForTimeout(9000);
  const ini = await page.evaluate(() => { const m = document.getElementById('tb-apps'); return { sa: !!(m && m.__saMenu), primero: m && m.__saMenu ? m.__saMenu.botones()[0].id : '' }; });
  ok(ini.sa && ini.primero === 'tb-b-tablero', 'navegador · el menú de abajo del inicio es SAMenu, con el Tablero primero');
  const efs = [];
  for (const k of ['musica', 'spacio']) { await page.evaluate((k) => { const m = document.getElementById('tb-apps').__saMenu, b = m.botones().filter((x) => x.getAttribute('data-app') === k)[0]; m.elegir(b, { animar: true }); }, k); efs.push(await page.evaluate(() => document.getElementById('tb-apps').__saMenu.estado().ef)); await page.waitForTimeout(900); }
  ok(efs[0] && efs[1] && efs[0] !== efs[1], 'navegador · dos cambios seguidos hacen movimientos distintos (' + efs.join(' y ') + ')');
  await page.evaluate(() => document.getElementById('tb-apps').__saMenu.elegir(0, { animar: false }));
  await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(120);
  const g1 = await page.evaluate(() => AlmaTablero.estado().inicio);
  await page.waitForTimeout(2600);
  const g2 = await page.evaluate(() => AlmaTablero.estado().inicio);
  ok(g1 && g1.girando && g1.camino && g2.lado && !g2.girando, 'navegador · al acostar la pantalla, Alma hace el Giro (' + (g1 && g1.girando) + ', con «' + (g1 && g1.camino) + '») y el menú queda en la columna');
  await page.evaluate(() => AlmaTablero.abrir()); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { const t = document.querySelector('.tbo-tira'); return !!(t && t.__saMenu); }), 'navegador · el menú del Tablero es SAMenu');
  await page.evaluate(() => AlmaTablero.cerrar()); await page.waitForTimeout(1200);
  await page.evaluate(() => SANav.pendientes()); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { const t = document.querySelector('.san-pv-menu'); return !!(t && t.__saMenu); }), 'navegador · las pestañas de arriba del Centro de mando son SAMenu');
  ok(!errores.length, 'navegador · sin errores en la página' + (errores.length ? ': ' + errores.slice(0, 2).join(' | ') : ''));
  await browser.close(); s.close(); process.exit(fallo);
})();
