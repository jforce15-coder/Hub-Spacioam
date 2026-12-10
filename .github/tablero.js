/* EL TABLERO OFICIAL (docs/specs/tablero-oficial.md, T1 y T2; Juan, 5-dic-2026: el iPad «Así está perfecto» y B para el
   teléfono). Reemplaza a .github/tablero-movil.js: el Tablero del teléfono de antes y el bento del reposo se retiraron.
   Sin navegador, con dobles (corre en cada PR):
   1. Un solo tablero: alma/inicio.html carga js/alma-tablero.js; ni #tb-asoma, ni html.tbm-on, ni AlmaBento.movil o
      mostrar; js/alma-bento.js ya no arma el reposo (nunca dos tableros vivos ni un interruptor entre el viejo y el nuevo).
   2. El botón redondo del Tablero (#tb-b-tablero, sólido) va en la barra de abajo (teléfono) y a la izquierda a media altura
      (iPad y computadora); AlmaTablero lo toma al soltar el dedo. «‹ Alma», la tecla T y Esc cierran.
   3. El acomodo: ACOMODOS a, b y c como datos, A de fábrica. Corrido con dobles: en el iPad (1024 × 1366 y 1366 × 1024)
      una rejilla de 6 columnas y en el teléfono (390 × 844) 2 columnas; ningún bloque encima de otro ni fuera del ancho.
   4. La roca: se achica en su lugar y luego viaja (SANav.escena con su tamaño ya chico: 74 px en el iPad, 46 en el
      teléfono); el Tablero va dentro de la capa de la roca, debajo de ella.
   5. Toda hora en 12 horas: la hora de arriba sale de SAHora (js/sa-hora.js), sin formatos propios.
   6. La acción «tablero» (apps-script/tableroalma.js): solo administradores, con huella como «inicio», y su case en Código.js.
   7. T2 · el clima: kpClima_ (sin copiarla), solo números y textos limpios; sin clima, «Sin clima por ahora».
   Con navegador (node .github/tablero.js --navegador; necesita playwright): abre el inicio a 1024 × 1366 y a 390 × 844, sin
   bento del reposo; el botón redondo abre el Tablero, la roca queda a la vista y nada la tapa; «‹ Alma» lo cierra.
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
ok(/<nav class="tb-barra"[^>]*><button type="button" id="tb-b-tablero" data-fisica="bloque" data-material="solido"/.test(INI), '2 · el botón del Tablero va primero en la barra de abajo y es sólido');
ok(/\.tb-barra #tb-b-tablero \{[^}]*width: 76px; height: 76px;[^}]*border-radius: 50%/.test(INI) &&
  /@media \(min-width: 900px\) and \(min-height: 600px\) \{\s*\.tb-barra #tb-b-tablero \{ position: fixed; left: calc\(34px[^}]*top: calc\(72% - 64px\); width: 128px; height: 128px;/.test(INI),
  '2 · redondo: 76 px abajo a la izquierda en el teléfono; 128 px a la izquierda, a media altura, en el iPad y la computadora');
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

/* 4 · la roca */
ok(/SANav\.escena\(\{ x: \(h\.x \+ h\.w \/ 2\) \/ W, y: \(h\.y \+ h\.h \/ 2\) \/ H, s: T\.tel \? 46 : 74 \}\)/.test(TAB),
  '4 · la roca va al hueco del menú con su tamaño chico (74 px iPad · 46 px teléfono); SANav.escena la achica en su lugar y nunca cambia de tamaño al viajar');
ok(/var bg = r\.querySelector\("\.san-ov-bg"\); r\.insertBefore\(T\.el, bg \? bg\.nextSibling : r\.firstChild\)/.test(TAB) && !/\.tbo\{[^}]*z-index/.test(TAB),
  '4 · el Tablero va dentro de la capa de la roca, justo encima del fondo y debajo de la roca (sin z-index propio)');
ok(/html\.tbo-on :is\(\.ajustes, \.lado-riel, \.tb-barra, \.tb-barra button[^)]*\) \{ visibility: hidden !important; pointer-events: none !important; \}/.test(INI),
  '4 · con el Tablero abierto la barra se va con visibility (con opacity seguía recibiendo toques encima de la roca)');

/* 5 · 12 horas */
const sinHoras = /toLocaleTimeString|hour12\s*:\s*false|hourCycle|\bhour\s*:/.test(TAB);
ok(!sinHoras && /function hora\(\) \{ return w\.SAHora; \}/.test(TAB), '5 · el Tablero no arma horas propias: todo sale de SAHora (12 horas)');
{
  const txt = String(c0.hora.innerHTML || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  ok(/^\d{1,2}:\d{2}\s*[ap]\.\s?m\./.test(txt) && !/\b(1[3-9]|2[0-3]):\d{2}\b/.test(txt), '5 · la hora de arriba del inicio, en 12 horas: «' + txt.slice(0, 40) + '»');
}

/* 6 · la acción «tablero» */
ok(/case 'tablero': return json_\(tableroAlmaApi_\(ses, body\)\);/.test(COD), '6 · Código.js: la acción de sesión «tablero» (tableroalma.js)');
function cajaApi(o) {
  o = o || {};
  const ctx = { console: { log() {}, error() {} }, JSON, Math, String, Number, Object, isFinite,
    adminPorEmail_: (e) => ({ email: e }), esAdminOp_: (a) => !!(a && /admin/.test(a.email)), areasAdmin_: () => null,
    pcHuella_: (r) => 'h' + JSON.stringify(r).length, kpZonaJuan_: () => 'Europe/Madrid',
    kpClima_: () => { if (o.falla) throw new Error('x'); return o.clima; } };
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
  ok(si.clima && si.clima.temp === 17 && si.clima.icono === 'sol' && si.clima.ciudad === 'Valencia' && !('horas' in si.clima) && !('lluvia' in si.clima),
    '7 · el clima viaja limpio: números redondos y textos (sin lo que el Tablero no pinta)');
  const mal = cajaApi({ clima: { ciudad: '<b>x</b>', temp: 20, cielo: 'Sol"', icono: 'javascript:', max: 'x', min: null } }).tableroAlmaApi_({ email: 'admin@x' }, {});
  ok(mal.clima && mal.clima.icono === 'nube' && !/[<>"]/.test(mal.clima.ciudad + mal.clima.cielo) && mal.clima.max === null && mal.clima.min === null, '7 · lo raro no pasa: icono conocido, sin marcas, números o nada');
  const sin = cajaApi({ falla: true }).tableroAlmaApi_({ email: 'admin@x' }, {}), err = cajaApi({ clima: { ciudad: 'Valencia', error: true } }).tableroAlmaApi_({ email: 'admin@x' }, {});
  ok(sin.ok && sin.clima === null && err.ok && err.clima === null, '7 · sin clima (falla o error de Open-Meteo): clima null, el resto sigue');
}
ok(/kpClima_\(kpZonaJuan_\(\)\)/.test(API) && !/api\.open-meteo\.com|uf_\(/.test(API), '7 · usa kpClima_ del Kindle (no la copia)');
ok(/falta\("Sin clima por ahora\."\)/.test(TAB), '7 · sin clima, el bloque de Guatemala dice «Sin clima por ahora»');
ok(/C\.sonando\.innerHTML[^\n]*falta\(/.test(TAB) && /C\.casa\.innerHTML[^\n]*falta\(/.test(TAB) && /C\.spacio\.innerHTML[^\n]*falta\(/.test(TAB),
  '3 · lo que todavía no llega dice en una línea qué falta (nunca datos de ejemplo)');

/* 8 · La lente de la barra (Juan, 10-dic-2026): en el teléfono lo seleccionado dice su nombre y al deslizar aparecen y se
   esconden los nombres, con la gota de gelatina; arrastre propio (sin scroll) y en el único bucle */
{
  const telCss = (TAB.match(/"\.tbo-tel \.tbo-tira\{[^"]*"/) || [''])[0];
  const lente = (TAB.match(/function moverBarra\(\)[\s\S]*?\n  \}/) || [''])[0];
  ok(/class="tbo-nom"/.test(TAB) && /tbo-gota/.test(TAB) && /tbo-gotita/.test(TAB) && /id="tbo-goo"[\s\S]{0,200}feColorMatrix/.test(TAB),
    '8 · la lente: cada botón con su nombre (tbo-nom), la gota, la gotita y el filtro goo');
  ok(telCss && !/overflow-x:auto/.test(telCss) && /touch-action:none/.test(telCss), '8 · la barra del teléfono sin scroll nativo (arrastre propio)');
  ok(/tarea\(/.test(lente) && (TAB.match(/requestAnimationFrame/g) || []).length === 2, '8 · la lente corre en el único bucle del Tablero (sin requestAnimationFrame nuevo)');
  ok(/if \(RM\)/.test(lente) && /RM \? 0 : cl\(BAR\.J\.p/.test(TAB), '8 · con Reducir movimiento: sin gelatina ni gotita');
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
  for (const vp of [{ width: 1024, height: 1366 }, { width: 390, height: 844 }]) {
    const n = vp.width + ' × ' + vp.height;
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
    const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
    await ctx.addInitScript((x) => { try { localStorage.setItem('sa_auth', x); } catch (e) {} }, ses);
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
    await page.evaluate(() => { const b = document.getElementById('tb-b-tablero'); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    await page.waitForTimeout(2600);
    const ab = await page.evaluate(() => ({ abierto: AlmaTablero.abierto(), on: document.documentElement.classList.contains('tbo-on'), tel: document.documentElement.classList.contains('tbo-es-tel'), e: AlmaTablero.estado() }));
    const r1 = await roca();
    ok(ab.abierto && ab.on && ab.tel === (vp.width < 900), `${n} · el botón redondo abre el Tablero (${ab.tel ? 'barra abajo' : 'menú a la izquierda'})`);
    ok(r1.es && r1.dentro && Math.abs(r1.d - (ab.tel ? 46 : 74)) < 8, `${n} · con el Tablero abierto la roca sigue a la vista, chica (${Math.round(r1.d)} px) y nada la tapa (arriba: ${r1.arriba})`);
    const vis = Object.keys(ab.e.bloques).filter((k) => ab.e.bloques[k].visible);
    ok(vis.length >= 9, `${n} · los bloques del Inicio del tablero a la vista: ${vis.join(', ')}`);
    if (ab.tel) {
      /* 8 · La lente de la barra en el teléfono */
      await page.waitForTimeout(1200);
      const op = (p) => page.evaluate((q) => +getComputedStyle(document.querySelector('.tbo-tira [data-p=' + q + '] .tbo-nom')).opacity, p);
      const l0 = await page.evaluate(() => AlmaTablero.estado().barra.lente);
      const oi = await op('inicio'), om = await op('musica');
      ok(l0 === 'Inicio' && oi > 0.9 && om < 0.05, `${n} · 8 · la lente dice «${l0}» (Inicio ${oi.toFixed(2)} · Música ${om.toFixed(2)})`);
      const tb = await page.evaluate(() => { const r = document.querySelector('.tbo-tira').getBoundingClientRect(); return { x: r.left, y: r.top + r.height / 2, w: r.width }; });
      const x0 = Math.min(tb.x + tb.w - 10, 300);
      await page.mouse.move(x0, tb.y); await page.mouse.down(); await page.mouse.move(x0 - 4 * 52, tb.y, { steps: 8 }); await page.waitForTimeout(200); await page.mouse.up();
      await page.waitForTimeout(1500);
      const tr = await page.evaluate(() => {
        const bs = [...document.querySelectorAll('.tbo-tira button[data-p]')].map((b) => ({ l: parseFloat(b.style.left), w: parseFloat(b.style.width) }));
        return { lente: AlmaTablero.estado().barra.lente, pant: document.querySelector('.tbo').getAttribute('data-pantalla'), ok: bs.every((b, i) => i === bs.length - 1 || b.l + b.w <= bs[i + 1].l + 0.5) };
      });
      ok(tr.lente === 'Música' && tr.pant === 'otra' && tr.ok, `${n} · 8 · al deslizar 4 lugares la lente dice «${tr.lente}», abre su pantalla (${tr.pant}) y nada queda encima de otro`);
      await page.mouse.move(tb.x + 20, tb.y); await page.mouse.down(); await page.mouse.move(tb.x + 20 + 5 * 52, tb.y, { steps: 8 }); await page.waitForTimeout(200); await page.mouse.up();
      await page.waitForTimeout(1500);
      const ib = await page.evaluate(() => { const r = document.querySelector('.tbo-tira [data-p=libros]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await page.mouse.click(ib.x, ib.y); await page.waitForTimeout(1500);
      const l2 = await page.evaluate(() => AlmaTablero.estado().barra.lente);
      ok(l2 === 'Libros', `${n} · 8 · tocar un icono lo trae a la lente: «${l2}»`);
      if (process.env.CAPTURAS) {
        await page.evaluate(() => AlmaTablero.ir('inicio')); await page.waitForTimeout(1500);
        await page.screenshot({ path: process.env.CAPTURAS + '/A-inicio.png' });
        await page.mouse.move(300, tb.y); await page.mouse.down(); await page.mouse.move(300 - 78, tb.y, { steps: 3 });
        await page.screenshot({ path: process.env.CAPTURAS + '/B-arrastre.png' });
        await page.mouse.move(300 - 4 * 52, tb.y, { steps: 3 }); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(1500);
        await page.screenshot({ path: process.env.CAPTURAS + '/C-musica.png' });
      }
    } else {
      const ip = await page.evaluate(() => { const b = [...document.querySelectorAll('.tbo-tira button[data-p]')]; return { sin: b.every((x) => !x.style.width), nom: b.every((x) => x.querySelector('.tbo-nom').offsetWidth > 0) }; });
      ok(ip.sin && ip.nom, `${n} · 8 · en el iPad el menú sigue igual: con nombres y sin la lente`);
      if (process.env.CAPTURAS) await page.screenshot({ path: process.env.CAPTURAS + '/D-ipad.png' });
    }
    await page.evaluate(() => document.querySelector('.tbo-volver').click());
    await page.waitForTimeout(2200);
    const ce = await page.evaluate(() => ({ abierto: AlmaTablero.abierto(), on: document.documentElement.classList.contains('tbo-on') }));
    const r2 = await roca();
    ok(!ce.abierto && !ce.on && r2.es && r2.dentro && r2.d > 100, `${n} · «‹ Alma» lo cierra y la roca vuelve a su lugar con su tamaño (${Math.round(r2.d)} px)`);
    ok(!errores.length, `${n} · sin errores en la página` + (errores.length ? ': ' + errores[0] : ''));
    await ctx.close();
  }
  await browser.close(); s.close();
  process.exit(fallo);
})();
