/* TOCAR UN AVISO LO ENSEÑA YA · la parte con navegador (Juan, 22-dic-2026: «si hacemos tap en esa notificación, realmente nada
   pasa… se tarda demasiado en cargar»). Abre el inicio de verdad en el iPhone (390×844) con un Hub lento (4 s por respuesta) y mide:
   1. inicio.html?ver=noti:av… (la push de la web): la ventanita sale antes de que conteste el Hub y luego trae el aviso entero.
   2. SADestino.abrir(…, previo) (la app): sale en menos de 150 ms con el texto de la notificación.
   3. Lo informativo se lee ahí (no una lista), con «Listo»; al cerrarlo no queda en el número de la isla.
   4. La app recibe «revisando» al tocar y su fin al cerrar.
   5. Sin red: dice que no pudo y ofrece intentar de nuevo; con el texto de la notificación, el texto se queda.
   6. Se VE antes de que termine la apertura del inicio (body.abriendo esconde todo lo demás).
   7. Una decisión cerrada mientras carga no se marca leída: queda en el número.
   8. Dos toques seguidos: los dos avisos terminan de cargar.
   9. Un texto largo: «Listo» siempre a la vista, en un teléfono chico y acostado.
   10. «Ver todo» y volver de otra app: la voz sigue callada mientras lee.
   Tarda ~40 s: se corre a mano y la repiten los bots (docs/mapa-funciones.json).
   Decisión 150 (docs/decisiones/150-el-aviso-dice-lo-que-paso.md)
   Uso:  node .github/aviso-al-tocar-navegador.js [carpeta-de-cuadros] */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const CUADROS = process.argv[2] || '';
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
function servir() {
  return new Promise((listo) => {
    const s = http.createServer((q, r) => {
      let f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(R)) { r.writeHead(403); return r.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { r.writeHead(404); return r.end('no existe'); }
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' }));
  });
}
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
/* Al administrador principal el aviso le abre el chat de su tema (Decisión 226; lo prueba .github/aviso-en-su-chat-navegador.js).
   La ventanita que se mide aquí es la de los demás administradores: por eso el perfil de prueba es uno de ellos. */
PERFIL.apps = { hub: 'admin', alma: 'admin' }; PERFIL.rol = 'admin';
/* Un aviso de ejemplo que no pide nada (nada real). */
const AVISO = { id: 'av:ejemplo1:1766400000000', ts: 1766400000000, titulo: 'Ascensor', texto: 'El técnico terminó: el ascensor del edificio de ejemplo ya funciona.', datos: ['Edificio: de ejemplo', 'Revisión: mañana'],
  decide: false, isla: '', orbita: 'mpejemplo1', contexto: { pasaba: 'El técnico terminó: el ascensor del edificio de ejemplo ya funciona.' }, cara: { de: 'Alma', titulo: 'Ascensor', linea: 'El técnico terminó: el ascensor del edificio de ejemplo ya funciona.' } };
const DECISION = { id: 'av:ejemplo2:1766400000000', ts: 1766400000001, titulo: 'Pintura', texto: 'El pintor de ejemplo pregunta el color.', datos: [], decide: true, isla: 'accion', orbita: '',
  contexto: { pasaba: 'El pintor de ejemplo pregunta el color.', opciones: [{ texto: 'Blanco', recomendada: true }, { texto: 'Gris' }] }, cara: { de: 'Decisión', titulo: '¿Qué color?', linea: 'El pintor espera.' } };
async function contexto(browser, W, H, o) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); localStorage.removeItem('sad_vistos'); localStorage.removeItem('sad_callado'); } catch (e) {}
    window.webkit = { messageHandlers: { alma: { postMessage: (m) => { (window.__app = window.__app || []).push(m); } } } };   // como la app de iPhone
  }, ses);
  await ctx.route('**/*', async (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      if (b.action === 'mensaje_ver') { await new Promise((s) => setTimeout(s, o.lento || 0)); if (o.sinRed) return route.abort(); }
      (ctx._acciones = ctx._acciones || []).push(b.action + ' ' + (b.id || ''));
      const r = b.action === 'mensaje_ver' ? { ok: true, estado: 'ok', mensaje: b.id === DECISION.id ? DECISION : o.largo ? { ...AVISO, texto: ('Texto de ejemplo que sigue. ').repeat(26) } : AVISO } : b.action === 'verify' ? { ok: true, profile: PERFIL } : b.action === 'mensajes_sin_leer' ? { ok: true, mensajes: ctx._dar || [] } : { ok: true, prueba: true };
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r) });
    }
    if (/^https:\/\/hub\.spacioam\.com\//.test(u)) {
      let f = path.join(R, decodeURIComponent(new URL(u).pathname));
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!f.startsWith(R) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: 'no existe' });
      return route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    }
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"prueba":true}' });
    if (/onesignal|firebase|googletagmanager|google-analytics|elevenlabs/.test(u)) return route.abort();
    return route.continue();
  });
  return ctx;
}
const VE = () => { const e = document.querySelector('.sa-destino-mensaje'); return e ? e.innerText : ''; };
(async () => {
  const { s, base } = await servir(), br = await chromium.launch();
  const foto = async (p, n) => { if (CUADROS) { fs.mkdirSync(CUADROS, { recursive: true }); await p.screenshot({ path: path.join(CUADROS, n + '.png') }); } };
  const web = async () => {
    const ctx = await contexto(br, 390, 844, { lento: 4000 }), p = await ctx.newPage(), err = []; p.on('pageerror', (e) => err.push(e.message));
    const t0 = Date.now();
    await p.goto(base + 'alma/inicio.html?ver=' + encodeURIComponent('noti:' + AVISO.id), { waitUntil: 'commit' });
    await p.waitForSelector('.sa-destino-mensaje', { state: 'visible', timeout: 15000 }); const t1 = Date.now() - t0;
    const ap = await p.evaluate(() => ({ abre: document.body.classList.contains('abriendo'), v: getComputedStyle(document.querySelector('.sa-destino-mensaje')).visibility, hueso: !!document.querySelector('.sa-destino-mensaje .hueso') }));
    ok(ap.v === 'visible' && ap.hueso, '6 · se ve ' + (ap.abre ? 'con el inicio todavía abriendo' : '(el inicio ya había abierto)') + ', con el lugar del texto dibujado');
    ok(/Abriendo tu aviso/.test(await p.evaluate(VE)), '1 · web: la ventanita sale antes de que conteste el Hub (' + t1 + ' ms desde el toque)');
    await foto(p, 'web-1');
    await p.waitForFunction(() => /ascensor/.test((document.querySelector('.sa-destino-mensaje') || {}).innerText || ''), null, { timeout: 15000 });
    ok(!/[?&]ver=/.test(p.url()), '1 · y la dirección queda limpia');
    await p.waitForTimeout(3000); ok(/ascensor/.test(await p.evaluate(VE)), '1 · el aviso entero sigue ahí con la página ya cargada'); await foto(p, 'web-2');
    ok(!err.length, '1 · sin errores de la página: ' + err.join(' | ')); await ctx.close();
  };
  const app = async () => {
    const ctx = await contexto(br, 390, 844, { lento: 4000 }), p = await ctx.newPage();
    await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(6000);
    const r = await p.evaluate((a) => { window.__app = []; const t = performance.now(); SADestino.abrir('noti', a.id, { titulo: a.titulo, texto: a.texto, lineas: a.datos }); const e = document.querySelector('.sa-destino-mensaje'); return { ms: performance.now() - t, texto: e ? e.innerText : '', app: window.__app }; }, AVISO);
    ok(r.ms < 150 && /ascensor/.test(r.texto) && /Edificio/.test(r.texto), '2 · app: sale en el mismo toque, con su texto y sus datos (' + r.ms.toFixed(0) + ' ms)');
    ok(r.app.some((m) => m.accion === 'aviso' && m.que === 'revisando' && m.on === true), '4 · la app sabe que Juan está revisando');
    await p.waitForTimeout(600); await foto(p, 'app-1');
    await p.waitForTimeout(4500); const t = await p.evaluate(VE);
    ok(/ascensor/.test(t) && /Listo/.test(t), '3 · lo informativo se lee ahí mismo, con «Listo»'); await foto(p, 'app-2');
    await p.evaluate(() => { [...document.querySelectorAll('.sa-destino-mensaje button')].find((b) => b.textContent === 'Listo').click(); });
    await p.waitForTimeout(3800);   // la voz vuelve 2,5 s después de cerrar (el salto a «Ver todo» no cuenta)
    const f = await p.evaluate(() => ({ v: !!document.querySelector('.sa-destino-mensaje'), chip: !!document.querySelector('.sa-destino-chip'), fin: (window.__app || []).filter((m) => m.que === 'revisando').pop() }));
    ok(!f.v && !f.chip, '3 · al cerrarlo no queda en el número'); ok(f.fin && f.fin.on === false, '4 · y al cerrarlo, la voz puede seguir'); await ctx.close();
  };
  const sinRed = async () => {
    const ctx = await contexto(br, 390, 844, { sinRed: true }), p = await ctx.newPage();
    await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(3000);
    await p.evaluate((a) => SADestino.abrir('noti', a.id), AVISO); await p.waitForTimeout(1500);
    ok(/Sin conexión/.test(await p.evaluate(VE)) && /Intentar de nuevo/.test(await p.evaluate(VE)), '5 · sin red lo dice y deja intentar de nuevo'); await p.waitForTimeout(2500); await foto(p, 'sin-red');
    await p.evaluate((a) => SADestino.abrir('noti', a.id, { titulo: a.titulo, texto: a.texto, lineas: [] }), AVISO); await p.waitForTimeout(1500); const t = await p.evaluate(VE);
    ok(/ascensor/.test(t) && /Intentar de nuevo/.test(t), '5 · con el texto de la notificación, el texto se queda'); await ctx.close();
  };
  const boton = (p, t) => p.evaluate((x) => { const b = [...document.querySelectorAll('.sa-destino-mensaje button')].find((e) => e.textContent === x); if (b) b.click(); return !!b; }, t);
  const cierra = async () => {   // 7 y 8
    const ctx = await contexto(br, 390, 844, { lento: 2000 }), p = await ctx.newPage();
    await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(4000);
    await p.evaluate((d) => SADestino.abrir('noti', d.id), DECISION); await p.waitForTimeout(500); await boton(p, 'Listo'); await p.waitForTimeout(3000);
    const r = await p.evaluate(() => { return { v: !!document.querySelector('.sa-destino-mensaje'), n: !!document.querySelector('.sa-destino-chip') || enNumero() };
      /* Decisión 198 (docs/decisiones/198-los-4-primero.md): en la isla ya no queda el texto «1 decisión»; queda el número junto a Los 4 (.i4-num): dice 1, se ve y recibe el toque */
      function enNumero() { const e = document.querySelector('.isla4 .i4-num'); if (!e || e.hidden || e.textContent !== '1' || +getComputedStyle(e).opacity < .9) return false; const c = e.getBoundingClientRect(), t = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2); return !!t && e.contains(t); } });
    ok(!(ctx._acciones || []).some((a) => a === 'mensaje_leido ' + DECISION.id), '7 · una decisión cerrada mientras carga no se marca leída');
    ok(!r.v && r.n, '7 · y queda en el número de la isla');
    await p.evaluate((a) => SADestino.abrir('noti', a.id), AVISO); await p.waitForTimeout(500); await boton(p, 'Listo'); await p.waitForTimeout(3000);
    ok(!(ctx._acciones || []).some((a) => a === 'mensaje_leido ' + AVISO.id), '7 · cerrado sin haber visto el texto no se marca leído');
    await p.evaluate(([a, d]) => { SADestino.abrir('noti', a.id); SADestino.abrir('noti', d.id); }, [AVISO, DECISION]); await p.waitForTimeout(3200);
    ok(/Qué color/.test(await p.evaluate(VE)) && /Blanco/.test(await p.evaluate(VE)), '8 · dos toques seguidos: el segundo sale completo'); await foto(p, 'dos-1');
    await p.evaluate(() => document.querySelector('.sa-destino-mensaje .pag').click()); await p.waitForTimeout(400);
    const u = await p.evaluate(VE); ok(/ascensor/.test(u) && !/Abriendo tu aviso/.test(u), '8 · y el primero también terminó de cargar'); await ctx.close();
  };
  const largo = async (W, H) => {   // 9
    const ctx = await contexto(br, W, H, { largo: true }), p = await ctx.newPage();
    await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(4000);
    await p.evaluate((a) => SADestino.abrir('noti', a.id), AVISO); await p.waitForTimeout(2000);
    const r = await p.evaluate(() => { const b = [...document.querySelectorAll('.sa-destino-mensaje button')].find((e) => e.textContent === 'Listo').getBoundingClientRect(), a = document.querySelector('.sa-destino-mensaje').getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { dentro: b.bottom <= a.bottom + 1 && b.top >= a.top && a.bottom <= innerHeight, toca: !!e && e.textContent === 'Listo', a: Math.round(a.height) }; });
    ok(r.dentro && r.toca, '9 · texto largo en ' + W + '×' + H + ': «Listo» a la vista y se puede tocar (alto ' + r.a + ')'); await foto(p, 'largo-' + W); await ctx.close();
  };
  const callada = async () => {   // 10
    const ctx = await contexto(br, 390, 844, {}), p = await ctx.newPage(), fines = () => p.evaluate(() => (window.__app || []).filter((m) => m.que === 'revisando' && m.on === false).length);
    await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(4000);
    await p.evaluate((a) => { window.__app = []; SADestino.abrir('noti', a.id); }, AVISO); await p.waitForTimeout(1500);
    ok(await boton(p, 'Ver todo'), '10 · trae «Ver todo»'); await p.waitForTimeout(5000);
    ok(await p.evaluate(() => document.body.classList.contains('san-hoja')) && !(await fines()), '10 · «Ver todo» abre lo demás sin que la voz vuelva en medio'); await foto(p, 'ver-todo');
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); }); await p.waitForTimeout(3500);
    const f1 = await fines(); await p.evaluate(() => { window.__app = []; Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok(f1 > 0 && await p.evaluate(() => (window.__app || []).some((m) => m.que === 'revisando' && m.on)), '10 · al volver de otra app a lo que leía, la voz se calla otra vez'); await ctx.close();
  };
  await Promise.all([web(), app(), sinRed(), cierra(), largo(375, 667), largo(844, 390), callada()].map((x) => x.catch((e) => ok(false, e.message))));
  await br.close(); s.close(); process.exit(fallo);
})();
