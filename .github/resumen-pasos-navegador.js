/* RESUMEN DE PASOS CON EL TECLADO ABIERTO · la parte con navegador (Juan, 18-dic-2026: «siempre a la vista»).
   La parte sin navegador es .github/resumen-pasos.js y corre en cada PR; esta abre el inicio de Alma de verdad y tarda
   (~40 s): se corre a mano y la repiten los bots después de unir (docs/mapa-funciones.json, «resumen-de-pasos»).
   En un iPhone de 390 × 844, con datos inventados y sin nada a internet, toca «Seguir» en el chat y en Lo que pienso y sube
   el teclado de las dos maneras en que pasa:
   · app: la ventana se achica a 508 (WKWebView con el teclado, como en chat-voz-navegador.js);
   · Safari: la ventana queda igual y solo se achica lo que se ve (visualViewport 508), y después Safari corre la página.
   En cada una: el campo y «Enviar» quedan enteros dentro de lo que se ve, nada los tapa (ni la roca), al menos un paso sigue
   a la vista, y al ampliar la lista con el teclado abierto el campo no se pierde. Al cerrar el teclado todo vuelve a su lugar.
   Decisión 147 (docs/decisiones/147-el-resumen-de-pasos.md)
   Uso:  node .github/resumen-pasos-navegador.js [--capturas <carpeta>]
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
const R = path.join(__dirname, '..'), ARG = process.argv.slice(2), FOTOS = ARG.includes('--capturas') ? ARG[ARG.indexOf('--capturas') + 1] : '';
const W = 390, H = 844, TEC = 508;
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const archivo = (u) => { let f = path.join(R, decodeURIComponent(u.split('?')[0])); if (!f.startsWith(R + path.sep)) return null; if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); return fs.existsSync(f) ? f : null; };
const servir = () => new Promise((listo) => { const s = http.createServer((q, r) => { const f = archivo(q.url); if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' })); });
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };

/* Un hilo inventado: conversación larga y, al final, una solicitud con sus 5 pasos. */
const ahora = Date.now(), min = 60000, paso = (t, a, k, x) => Object.assign({ t, a, ts: ahora - k * min }, x || {});
const PASOS = [paso('Le escribí por WhatsApp', 'Limpieza', 94), paso('Quedé esperando su respuesta', 'Limpieza', 93), paso('Me respondió', 'Limpieza', 6), paso('Creé una tarea', 'Mantenimiento', 6, { d: 'Cambiar un foco' }), paso('Le escribí por WhatsApp', 'Recepción', 5, { d: 'El apartamento ya está listo' })];
const HILO = [];
for (let i = 0; i < 6; i++) HILO.push({ id: 'op' + (100 + i * 2), de: 'yo', texto: 'Pedido de ejemplo número ' + (i + 1), ts: ahora - (200 - i * 5) * min }, { id: 'op' + (101 + i * 2), de: 'alma', texto: 'Respuesta de ejemplo, con un par de renglones para que el hilo sea largo y se pueda deslizar.', ts: ahora - (199 - i * 5) * min });
HILO.push({ id: 'op200', de: 'yo', texto: 'Pídele a Limpieza que deje listo el apartamento de ejemplo', ts: ahora - 95 * min, tema: 'tm1' },
  { id: 'op201', de: 'alma', texto: 'Limpieza ya terminó y Recepción lo sabe.', ts: ahora - 5 * min, tema: 'tm1', pasos: { de: 'alma', estado: 'cerrado', seguir: 'tm1', pasos: PASOS } });
const PIENSA = { ok: true, id: 'mpx', quien: 'claudio', nombre: 'Botón del menú', resumen: '', paso: 'En desarrollo', desde: ahora - 52 * min, en_curso: true, estado: 'en curso', pidio: 'Que el botón se vea arriba', falta: 'Nada', pensamientos: [], linea: { de: 'claudio', estado: 'en_curso', seguir: 'mpx', pasos: PASOS } };

/* Una Tarjeta de datos al final del hilo, con su campo para escribir (js/sa-ui.js, pide; Decisión 146): el mismo teclado. */
const DATOS = { version: '1.0', createSurface: { surfaceId: 'chat:op201', catalogId: require(path.join(R, 'js', 'sa-ui.js')).CATALOGO, dataModel: { texto: 'Aquí están.' }, components: [
  { id: 'root', component: 'TarjetaDatos', titulo: 'Tarjeta de ejemplo', children: ['g1'] },
  { id: 'g1', component: 'GrupoDatos', titulo: 'Grupo', children: ['f1', 'f2'], pide: { texto: 'Escribe el dato que falta', boton: 'Guardar', fuente: 'x', grupo: 'g', campos: [{ id: 'q', etiqueta: 'Uno' }, { id: 'd', etiqueta: 'Dos' }] } },
  { id: 'f1', component: 'FilaDato', etiqueta: 'A', valor: '1' }, { id: 'f2', component: 'FilaDato', etiqueta: 'B', valor: '2' }] } };
const HILO_DATOS = HILO.slice(0, -1).concat({ id: 'op201', de: 'alma', texto: 'Aquí están.', ts: ahora - 5 * min, ui: DATOS });

async function pagina(browser, base, hilo) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); } catch (e) {}
    window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } };
    /* El visor de Safari: con __tec, lo que se ve mide eso (y se corre __corre) aunque la ventana siga igual. */
    const v = window.visualViewport, P = Object.getPrototypeOf(v), dh = Object.getOwnPropertyDescriptor(P, 'height'), dt = Object.getOwnPropertyDescriptor(P, 'offsetTop');
    Object.defineProperty(v, 'height', { configurable: true, get: () => window.__tec || dh.get.call(v) });
    Object.defineProperty(v, 'offsetTop', { configurable: true, get: () => window.__corre || dt.get.call(v) });
    window.__visor = (alto, corre) => { const h = window.__tec, o = window.__corre; window.__tec = alto; window.__corre = corre; if (h !== alto) v.dispatchEvent(new Event('resize')); if (o !== corre) v.dispatchEvent(new Event('scroll')); };
  }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), json = (o) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(o) });
    if (u.startsWith(base) && q.method() === 'GET') return route.continue();
    let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
    if (b.action === 'verify') return json({ ok: true, profile: PERFIL });
    if (b.action === 'opHilo') return json({ ok: true, hayMas: false, conteo: {}, mensajes: hilo || HILO });
    if (b.action) return json(/piensa|pensam/i.test(b.action) ? PIENSA : { ok: true, prueba: true });
    if (/^https:\/\/hub\.spacioam\.com\//.test(u)) { const f = archivo(new URL(u).pathname); return f ? route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : route.fulfill({ status: 404, body: '' }); }
    return route.abort();   // nada sale a internet
  });
  const p = await ctx.newPage(); p._errores = []; p.on('pageerror', (e) => p._errores.push(e.message));
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(4000);
  return { p, ctx };
}
/* Lo que se ve de verdad: el campo, «Enviar» y los pasos dentro del visor, y qué hay encima de cada uno. */
const ver = (p, caja) => p.evaluate((caja) => {
  const c = document.querySelector(caja), v = window.visualViewport, a = v.offsetTop, z = v.offsetTop + v.height, tj = [...c.querySelectorAll('.sa-pasos')].pop();
  const mira = (e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y);
    return { dentro: r.height > 0 && r.top >= a - .5 && r.bottom <= z + .5, libre: !!t && (t === e || e.contains(t)), y: Math.round(r.top - a), fin: Math.round(z - r.bottom) }; };
  const roca = [...document.querySelectorAll('#sa-nav-root .san-rock, #sa-nav-root .san-rk, .ap-roca')].map((e) => ({ e, r: e.getBoundingClientRect(), o: +getComputedStyle(e).opacity })).filter((x) => x.o > .05 && x.r.width > 20);
  const env = tj.querySelector('.sa-pasos-env').getBoundingClientRect();
  return { campo: mira(tj.querySelector('.sa-pasos-f input')), enviar: mira(tj.querySelector('.sa-pasos-env')), foco: document.activeElement === tj.querySelector('.sa-pasos-f input'),
    pasos: [...tj.querySelectorAll('.sa-pasos-pt i, .sa-pasos-l li')].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= a - .5 && r.bottom <= z + .5; }).length,
    detalle: [...tj.querySelectorAll('.sa-pasos-det, .sa-pasos-l li')].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= a - .5 && r.bottom <= z + .5; }).length,
    roca: roca.some(({ r }) => { const x = r.left + r.width / 2, y = r.top + r.height / 2, R0 = r.width / 2, nx = Math.max(env.left, Math.min(x, env.right)), ny = Math.max(env.top, Math.min(y, env.bottom)); return Math.hypot(x - nx, y - ny) < R0; }),
    lado: document.documentElement.scrollWidth - document.documentElement.clientWidth };
}, caja);
const bien = (v) => v.campo.dentro && v.enviar.dentro && v.campo.libre && v.enviar.libre && !v.roca && v.pasos > 0 && v.foco && v.lado <= 0;

(async () => {
  if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
  const { s, base } = await servir(), browser = await chromium.launch();
  const abrir = {
    chat: async (p) => { await p.locator('#sa-nav-root [data-a=chat]').first().click({ timeout: 8000 }); await p.locator('.sa-chat-ya').first().click({ timeout: 8000 }); await p.waitForSelector('.san-msgs .sa-pasos-seg', { timeout: 15000 }); await p.waitForTimeout(1200); },
    piensa: async (p) => { await p.evaluate(() => AlmaPiensa.abrir({ id: 'mpx', quien: 'claudio', nombre: 'Botón del menú', estado: 'en_curso' })); await p.waitForSelector('.ap-linea .sa-pasos-seg', { timeout: 15000 }); await p.waitForTimeout(2600); }
  };
  for (const [lugar, caja, nombre] of [['chat', '.san-msgs', 'Chat'], ['piensa', '.ap-linea', 'Lo que pienso']]) for (const modo of ['app', 'Safari']) {
    const { p, ctx } = await pagina(browser, base), n = nombre + ', ' + modo, foto = async (k) => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, lugar + '-' + modo + '-' + k + '.png') }); };
    const tec = async (on, corre) => { if (modo === 'app') await p.setViewportSize({ width: W, height: on ? TEC : H }); else await p.evaluate(([a, c]) => window.__visor(a, c), [on ? TEC : 0, corre || 0]); await p.waitForTimeout(700); };
    try {
      await abrir[lugar](p); await foto('0-antes');
      const t = p.locator(caja + ' .sa-pasos').last(); await t.locator('.sa-pasos-seg').click(); await tec(true); await foto('1-teclado');
      let v = await ver(p, caja); ok(bien(v), n + ': con el teclado, el campo, «Enviar» y los pasos quedan a la vista' + (bien(v) ? '' : ' ' + JSON.stringify(v)));
      if (modo === 'Safari') { await tec(true, 120); v = await ver(p, caja); await foto('2-corrida'); ok(bien(v), n + ': y si Safari corre la página, siguen a la vista' + (bien(v) ? '' : ' ' + JSON.stringify(v))); await tec(true, 0); }
      await p.keyboard.type('Dile a Recepción que gracias');
      await t.locator('.sa-pasos-ver').evaluate((b) => b.click()); await p.waitForTimeout(700); await foto('3-ampliada');
      v = await ver(p, caja); ok(bien(v) && v.detalle > 0, n + ': al ampliar la lista con el teclado, el campo sigue a la vista con sus últimos pasos' + (bien(v) && v.detalle ? '' : ' ' + JSON.stringify(v)));
      await p.evaluate(() => document.activeElement.blur()); await tec(false); await foto('4-cerrado');
      ok(await p.evaluate(() => !document.documentElement.style.getPropertyValue('--sa-teclado')) && await t.locator('.sa-pasos-f input').inputValue() === 'Dile a Recepción que gracias', n + ': al cerrar el teclado, todo vuelve y no se pierde lo escrito');
      await t.locator('.sa-pasos-f input').press('Escape'); await p.waitForTimeout(200);
      ok(!(await t.locator('.sa-pasos-f').isVisible()) && await t.locator('.sa-pasos-seg').isVisible(), n + ': al cerrarlo, el campo se va y vuelve «Seguir»');
      ok(!p._errores.length, n + ': sin errores en la página' + (p._errores.length ? ': ' + p._errores.join(' | ') : ''));
    } catch (e) { await foto('error').catch(() => {}); ok(false, n + ': ' + String(e.message || e).split('\n')[0]); }
    await ctx.close();
  }
  for (const modo of ['app', 'Safari']) {
    const { p, ctx } = await pagina(browser, base, HILO_DATOS), n = 'Tarjeta de datos, ' + modo;
    try {
      await p.locator('#sa-nav-root [data-a=chat]').first().click({ timeout: 8000 }); await p.locator('.sa-chat-ya').first().click({ timeout: 8000 }); await p.waitForSelector('.san-msgs .sa-ui-pide-abre', { timeout: 15000 }); await p.waitForTimeout(1500);
      await p.locator('.sa-ui-pide-abre').click(); if (modo === 'app') await p.setViewportSize({ width: W, height: TEC }); else await p.evaluate((a) => window.__visor(a, 0), TEC); await p.waitForTimeout(700);
      await p.keyboard.type('123'); if (FOTOS) await p.screenshot({ path: path.join(FOTOS, 'datos-' + modo + '.png') });
      const v = await p.evaluate(() => { const vv = window.visualViewport, a = vv.offsetTop, z = a + vv.height, mira = (e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height > 0 && r.top >= a - .5 && r.bottom <= z + .5 && !!t && (t === e || e.contains(t)); };
        const c = document.querySelector('.sa-ui-pide'), i = c.querySelector('input'); return { campo: mira(i), guardar: mira(c.querySelector('.sa-ui-btn')), foco: document.activeElement === i, texto: i.value }; });
      ok(v.campo && v.guardar && v.foco && v.texto === '123', n + ': con el teclado, el campo y «Guardar» quedan a la vista ' + JSON.stringify(v));
      ok(!p._errores.length, n + ': sin errores en la página ' + p._errores.join(' | '));
    } catch (e) { ok(false, n + ': ' + String(e.message || e).split('\n')[0]); }
    await ctx.close();
  }
  await browser.close(); s.close();
  if (fallo) process.exit(1); console.log('OK resumen de pasos con el teclado');
})().catch((e) => { console.log('::error::' + (e.stack || e)); process.exit(1); });
