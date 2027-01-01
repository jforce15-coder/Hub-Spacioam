/* ALMA EXPANDIDA · la parte con navegador (Decisión 227 (docs/decisiones/227-alma-expandida.md)). Abre el inicio de Alma de verdad, con una llamada simulada (la voz
   nativa se finge: nada sale a internet) y dos dedos de verdad (CDP). La parte sin navegador es .github/alma-expandida.js.
   Tarda (~1 min por tamaño): se corre a mano y la repiten los bots después de unir.
   1. En la llamada sale Expandir; al tocarlo Alma llena la pantalla, hay un solo halo y Volver se ve (60 px).
   2. Dos dedos: un zoom corto rebota y NO cuelga; uno largo expande; juntar los dedos la regresa a su lugar.
   3. Interrumpir a media animación no da saltos. Un toque suelto llena no cuelga: enseña Terminar.
   4. El Cuadrito sale debajo de los ojos, no tapa Volver y se va solo.
   5. Modo calle a pie: apagado de fábrica no se abre; encendido se abre sola; en carro se cierra; si la cierras, no insiste.
   6. Con «reducir movimiento» cambia con un fundido, sin tamaños de en medio.
   8. En la llamada se queda llena: una tarjeta, un mensaje, un corte de 2 s, girar e ir a segundo plano no la sacan; Ver y «muéstrame más», sí.
   Uso:  node .github/alma-expandida-navegador.js [iphone|acostado|ipad|chico|quieto]   FOTOS=<carpeta> guarda capturas.
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8'));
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
async function pagina(browser, base, W, H, quieto, chatvoz) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', reducedMotion: quieto ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript(([s, cv]) => {
    try { localStorage.setItem('sa_auth', s); } catch (e) {}
    try { if (!cv) localStorage.setItem('sa_chatvoz', '0'); } catch (e) {}   // el tablero y la roca de antes (el chat de voz lo mide .github/chat-voz-navegador.js)
    window.__nativa = []; window.webkit = { messageHandlers: { alma: { postMessage: (m) => { try { window.__nativa.push(typeof m === 'string' ? JSON.parse(m) : m); } catch (e) {} } } } };   // la app de iPhone: la voz nativa la simulamos aquí (y anotamos lo que la página le pide)
  }, [ses, !!chatvoz]);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) });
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
  const p = await ctx.newPage(); p._errores = []; p.on('pageerror', (e) => p._errores.push(e.message));
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' });
  await p.waitForTimeout(4000);
  return { p, ctx };
}
const FOTOS = process.env.FOTOS, TAM = { iphone: [390, 844], acostado: [844, 390], ipad: [820, 1180], chico: [320, 568], quieto: [390, 844, 1] };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
/* Hasta que Alma llegue (llena y quieta, o chica del todo): por estado, no por milisegundos, que aquí no hay tarjeta gráfica. */
const llega = (p, llena) => p.waitForFunction((l) => { const e = AlmaExpandida.estado(); return l ? e.llena && e.fija : !e.on; }, llena, { timeout: 30000 }).then(() => espera(120)).catch(() => {});
const est = (p) => p.evaluate(() => { const r = document.querySelector('#sa-nav-root .san-ov>.san-rock').getBoundingClientRect(), e = AlmaExpandida.estado(); return { ...e, x: r.left + r.width / 2, y: r.top + r.height / 2, d: r.width, colgar: window.__nativa.filter((m) => m && m.accion === 'voz' && m.que === 'colgar').length, W: innerWidth, H: innerHeight }; });
/* 7 · LANZAR A ALMA con un dedo de verdad: cada gesto corto y largo, sin llamada, en la llamada, en el chat de voz y llena; y un
   dedo que cambia de idea. Lo que se le pide a la pantalla del chat (AlmaChat) se anota con un doble. */
async function gestos(b, base, nom, W, H) {
  const bien = (c, m) => ok(c, nom + ' · 7 · ' + m), llama = (p) => p.evaluate(() => { AlmaVoz.evento({ tipo: 'estado', estado: 'conectando', pausada: false, karaoke: true }); setTimeout(() => AlmaVoz.evento({ tipo: 'estado', estado: 'hablando', pausada: false, karaoke: true }), 300); });
  const colgo = () => window.__nativa.filter((m) => m && m.accion === 'voz' && m.que === 'colgar').length;
  const abre = async (cv) => { const { p, ctx } = await pagina(b, base, W, H, 0, cv), cdp = await ctx.newCDPSession(p);
    if (W < 700) { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, topMax: 59, bottomMax: 34 } }); await p.evaluate(() => window.dispatchEvent(new Event('resize'))); await espera(500); }   // la muesca y la raya de abajo de un iPhone de verdad
    await p.evaluate(() => { window.__chat = []; window.AlmaChat = { abrir: (o) => __chat.push('abrir ' + o.modo), caja: () => { __chat.push('caja'); AlmaExpandida.caja(180); }, cerrarCaja: () => __chat.push('cierra') }; });
    const toca = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y, id: 1 }] });
    /* puntos: corrimientos desde el toque; espera al final para que no cuente como tirón */
    const dedo = async (puntos, x0, y0) => { const a = await est(p), x = x0 == null ? a.x : x0, y = y0 == null ? a.y : y0; let u = [0, Math.sign(puntos[0][1]) * 20]; await Promise.all([toca('touchStart', x, y), toca('touchMove', x, y + u[1])]);   // arranca de una vez, sin esperar: un dedo quieto es la rueda
      for (const q of puntos) { for (let i = 1; i <= 10; i++) { await toca('touchMove', x + u[0] + (q[0] - u[0]) * i / 10, Math.max(2, Math.min(H - 2, y + u[1] + (q[1] - u[1]) * i / 10))); await espera(14); } u = q; }
      await espera(160); await toca('touchEnd'); await espera(700); return { c: (await p.evaluate(() => window.__chat.splice(0))).join(', '), n: await p.evaluate(colgo) }; };
    return { p, ctx, dedo }; };
  { const { p, ctx, dedo } = await abre(false), casa = await est(p); let a;
    a = await dedo([[0, -45]]); const v = await est(p); bien(!a.c && Math.hypot(v.x - casa.x, v.y - casa.y) < 14, 'sin llamada, corto hacia arriba rebota a su lugar'); bien(!(await dedo([[0, 45]])).c, 'sin llamada, corto hacia abajo rebota');
    a = await dedo([[0, -170]]); bien(a.c === 'abrir voz', 'sin llamada, hacia arriba: voz (' + a.c + ')'); a = await dedo([[0, 170]]); bien(a.c === 'abrir texto', 'sin llamada, hacia abajo: texto (' + a.c + ')');
    a = await dedo([[0, -170], [0, 0]]); bien(!a.c, 'se arrepiente y vuelve: nada ' + a.c); a = await dedo([[0, -170], [0, 170]]); bien(a.c === 'abrir texto', 'cambia de arriba a abajo: texto (' + a.c + ')'); a = await dedo([[0, 150], [W * .45, 150]]); bien(!a.c, 'se va de lado: nada ' + a.c);
    await llama(p); await p.waitForFunction(() => { const x = document.querySelector('#sa-nav-root [data-a="expandir"]'); return x && x.offsetWidth > 0; }, null, { timeout: 8000 }).catch(() => {}); await espera(1500);
    a = await dedo([[0, 45]]); bien(!a.c && !a.n, 'en la llamada, corto hacia abajo rebota y no cuelga'); a = await dedo([[0, 220]]); bien(a.c === 'abrir texto' && !a.n, 'en la llamada, largo hacia abajo escribe y no cuelga (' + a.c + ')'); a = await dedo([[0, -170]]); bien(!a.c && !a.n, 'en la llamada, hacia arriba rebota');
    await p.evaluate(() => { AlmaExpandida.abrir(); }); await llega(p, true); const ojo = () => p.evaluate(() => Math.max(...[...document.querySelectorAll('#sa-nav-root .san-rock .san-ojo')].map((g) => g.getBoundingClientRect().top))), y0 = await ojo();
    a = await dedo([[0, 45]], W / 2, H * .35); bien(!a.c, 'llena, corto hacia abajo rebota'); a = await dedo([[0, -200]], W / 2, H * .6); bien(!a.c, 'llena, hacia arriba no hace nada');
    a = await dedo([[0, 200]], W / 2, H * .3); await espera(1500); const y1 = await ojo(), vol = await p.locator('.san-exp .vol').boundingBox(), e = await est(p);
    bien(a.c === 'caja' && !a.n && e.llena && y1 < y0 - 20 && vol.y + vol.height <= H - 180, 'llena, hacia abajo: la caja (' + a.c + '); la llamada sigue, los ojos suben (' + Math.round(y0) + ' a ' + Math.round(y1) + ') y Volver queda encima');
    if (FOTOS) await p.screenshot({ path: path.join(FOTOS, nom + '-7-caja.png') });
    await p.evaluate(() => { AlmaExpandida.caja(0); delete window.AlmaChat; }); await espera(1500); await p.evaluate(() => { window.__chat = []; }); await dedo([[0, 200]], W / 2, H * .3); await p.waitForFunction(() => document.querySelector('#sa-nav-root .san-ov').classList.contains('chat'), null, { timeout: 9000 }).catch(() => {});
    bien(await p.evaluate(() => document.querySelector('#sa-nav-root .san-ov').classList.contains('chat')) && !(await p.evaluate(colgo)), 'sin la pantalla nueva, hacia abajo abre el chat escrito de siempre y la llamada sigue');
    bien(!p._errores.length, 'sin errores ' + p._errores.slice(0, 2).join(' | ')); await ctx.close(); }
  { const { p, ctx, dedo } = await abre(true); await llama(p); await p.waitForFunction(([W, H]) => { const r = document.querySelector('#sa-nav-root .san-ov>.san-rock').getBoundingClientRect(); return r.left + r.width / 2 > W - 70 && r.top + r.height / 2 > H - 110; }, [W, H], { timeout: 9000 }).catch(() => {}); await espera(600);
    if (FOTOS) await p.screenshot({ path: path.join(FOTOS, nom + '-7-chatvoz.png') });
    const bt = p.locator('.cv-arriba[data-modo="llamada"] .cv-expande'), c = (await bt.count()) ? await bt.boundingBox() : null, cg = await p.locator('.cv-arriba[data-modo="llamada"] .cv-colgar').boundingBox(); const tapa = c ? await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.closest('.cv-expande') ? '' : e ? e.className : 'nada'; }, [c.x + c.width / 2, c.y + c.height / 2]) : ''; bien(!tapa && c && c.width >= 40 && c.x > 0 && cg && c.x + c.width <= cg.x + 1 && cg.x + cg.width <= W, 'en el chat de voz también sale Expandir, junto a colgar y sin salirse ' + JSON.stringify([c, cg]) + tapa);
    const sitio = await p.evaluate((H) => { const r = document.querySelector('#sa-nav-root .san-ov>.san-rock').getBoundingClientRect(); return Math.round(H - r.top - r.height / 2 - 6); }, H);   // en la esquina queda poco lugar: hasta donde el dedo de verdad alcanza
    const a = await dedo([[0, sitio]]); bien(!a.n && a.c === 'abrir texto', 'en el chat de voz, hacia abajo (' + sitio + ' px) escribe y nunca cuelga (' + a.c + ')');
    if (c && !tapa) { await bt.click(); await llega(p, true); const e = await est(p); bien(e.llena && !e.colgar, 'en el chat de voz, Expandir llena la pantalla'); if (FOTOS) await p.screenshot({ path: path.join(FOTOS, nom + '-7-chatvoz-llena.png') });
      await p.locator('.san-exp .vol').click(); await llega(p, false); await espera(600); const v = await est(p); bien(!v.on && !v.colgar && v.x > W - 90, 'y Volver la deja en su esquina con la llamada viva'); }
    bien(!p._errores.length, 'chat de voz sin errores ' + p._errores.slice(0, 2).join(' | ')); await ctx.close(); }
}
(async () => {
  const { s, base } = await servir(), b = await chromium.launch(); const lista = process.argv[2] ? [process.argv[2]] : Object.keys(TAM).concat('gestos', 'gestos-ipad');
  try { for (const nom of lista) {
    if (/^gestos/.test(nom)) { const [W, H] = TAM[nom === 'gestos' ? 'iphone' : 'ipad']; await gestos(b, base, nom, W, H); continue; }
    const [W, H, rm] = TAM[nom], { p, ctx } = await pagina(b, base, W, H, rm), cdp = await ctx.newCDPSession(p), foto = async (n) => { if (FOTOS) await p.screenshot({ path: path.join(FOTOS, nom + '-' + n + '.png') }); }, bien = (c, m) => ok(c, nom + ' · ' + m);
    const toca = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })) });
    const par = (x, y, s) => { const a = -.7, dx = Math.cos(a) * s / 2, dy = Math.sin(a) * s / 2; return [[x - dx, y - dy], [x + dx, y + dy]]; };
    const dedos = async (x, y, s0, s1, ms, pausa) => { await toca('touchStart', [par(x, y, s0)[0]]); await toca('touchStart', par(x, y, s0)); const n = Math.max(3, Math.round(ms / 22)); for (let i = 1; i <= n; i++) { await toca('touchMove', par(x, y, s0 + (s1 - s0) * i / n)); await espera(12); } if (pausa) await espera(pausa); await toca('touchEnd', []); };
    await p.evaluate(() => { AlmaVoz.evento({ tipo: 'estado', estado: 'conectando', pausada: false, karaoke: true, contexto: true }); setTimeout(() => AlmaVoz.evento({ tipo: 'estado', estado: 'hablando', pausada: false, karaoke: true, contexto: true }), 300); }); await espera(2600);
    const bt = p.locator('#sa-nav-root [data-a="expandir"]'), caja = await bt.boundingBox(); bien(caja && caja.width >= 44 && caja.x >= 0 && caja.x + caja.width <= W, '1 · en la llamada sale Expandir'); await foto('1-llamada');
    let a = await est(p); const casa = a, r0 = Math.min(100, a.d * .5);
    if (!rm) { await dedos(a.x, a.y, r0, r0 + 45, 300, 120); let mn = 9; for (let i = 0; i < 20; i++) { const e = await est(p); if (e.on) mn = Math.min(mn, e.q); await espera(25); } await espera(600); a = await est(p);
      bien(!a.on && !a.llena && a.colgar === 0 && Math.abs(a.d - casa.d) < casa.d * .1, '2 · un zoom corto vuelve a su tamaño y no cuelga (rebota hasta ' + mn.toFixed(3) + ')');
      await dedos(a.x, a.y, r0, r0 + 150, 260); await llega(p, true); a = await est(p); bien(a.llena && a.fija && a.colgar === 0, '2 · un zoom largo la expande'); await foto('2-llena');
      await dedos(W / 2, H / 2, Math.min(280, H * .8), 90, 300); await llega(p, false); await espera(600); a = await est(p); bien(!a.on && a.colgar === 0 && Math.hypot(a.x - casa.x, a.y - casa.y) < 14, '2 · juntar los dedos la regresa a su lugar (abierta: ' + a.on + ' · a ' + Math.round(Math.hypot(a.x - casa.x, a.y - casa.y)) + ' px de su casa)'); }
    await p.evaluate(() => { window.__q = []; (function g() { const e = AlmaExpandida.estado(); __q.push([performance.now(), e.on ? e.q : null]); if (__q.length < 260) requestAnimationFrame(g); })(); });
    await bt.click(); await espera(rm ? 700 : 190);
    if (!rm) { await toca('touchStart', par(W / 2, H / 2, 120)); await espera(120); await toca('touchMove', par(W / 2, H / 2, 112)); await espera(50); await toca('touchEnd', []); await espera(60); await p.evaluate(() => AlmaExpandida.cerrar()); await espera(130); await p.evaluate(() => AlmaExpandida.abrir()); } await llega(p, true);
    const q = (await p.evaluate(() => __q)).filter((x) => x[1] != null); let sal = 0; for (let i = 1; i < q.length; i++) sal = Math.max(sal, Math.abs(q[i][1] - q[i - 1][1]) / Math.max(1, (q[i][0] - q[i - 1][0]) / 16.7));
    if (rm) bien(q.every((x) => x[1] < .001 || x[1] > .999), '6 · con reducir movimiento no hay tamaños de en medio'); else bien(sal < .16, '3 · interrumpir a media animación no salta (lo peor, ' + (sal * 100).toFixed(1) + ' % por cuadro)');
    const v = await p.evaluate(() => { const g = (x) => document.querySelector(x), c = (e) => getComputedStyle(e), r = g('.san-exp .vol').getBoundingClientRect(), piedra = g('#sa-nav-root .san-ov>.san-rock'), m = [[4, 4], [innerWidth / 2, 8], [innerWidth - 4, 4], [innerWidth / 2, innerHeight / 2], [4, innerHeight - 4], [innerWidth / 2, 60]].map(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.closest('.san-exp') ? true : (e ? e.tagName + '.' + (e.className.baseVal || e.className) + '#' + e.id : 'nada'); });
      return { alto: r.height, ancho: r.width, dentro: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, ve: +c(g('.san-exp-pie')).opacity, borde: +c(g('.san-exp-b')).opacity, halo: c(piedra.querySelector('.san-st-glow')).opacity, encima: m, rocas: [...document.querySelectorAll('.san-rock')].filter((x) => c(x).visibility === 'visible' && x.getBoundingClientRect().width > 100).length }; });
    bien(v.alto >= 60 && v.dentro && v.ve > .98, '1 · Volver se ve entero (' + Math.round(v.ancho) + ' × ' + Math.round(v.alto) + ')'); bien(v.borde > .3 && +v.halo < .02 && v.rocas === 1, '1 · un solo halo (el borde, ' + v.borde + ') y una sola piedra'); bien(v.encima.every((x) => x === true), '1 · nada queda encima de Alma ' + v.encima.join(' '));
    await foto('3-llena');
    await p.touchscreen.tap(W / 2, H / 2); await espera(250); a = await est(p); bien(a.llena && a.colgar === 0 && await p.locator('.san-exp .otro').isVisible() && (await p.locator('.san-exp .otro').textContent()) === 'Terminar', '3 · un toque suelto no cuelga: enseña Terminar'); await espera(4300); bien(!(await p.locator('.san-exp .otro').isVisible()), '3 · y Terminar se va solo');
    for (const [k, x] of [['giro', { clase: 'giro', giro: 'derecha', grande: '100 m', chico: 'a la derecha' }], ['texto', { clase: 'traduccion', grande: '¿Me puede decir dónde queda la parada más cercana, por favor?', chico: 'Te dice' }]]) {
      await p.evaluate((x) => AlmaExpandida.cuadrito(x), x); await p.waitForFunction(() => +getComputedStyle(document.querySelector('.san-exp-cu')).opacity > .98, null, { timeout: 15000 }).catch(() => {}); await p.waitForFunction(() => document.querySelector('.san-exp-cu').getBoundingClientRect().top >= Math.max(...[...document.querySelectorAll('#sa-nav-root .san-ov>.san-rock .san-ojo')].map((g) => g.getBoundingClientRect().bottom)), null, { timeout: 4000 }).catch(() => {}); await espera(300); await foto('4-' + k);
      const c = await p.evaluate(() => { const r = document.querySelector('.san-exp-cu').getBoundingClientRect(), b = document.querySelector('.san-exp .vol').getBoundingClientRect(), o = [...document.querySelectorAll('#sa-nav-root .san-ov>.san-rock .san-ojo')].map((g) => g.getBoundingClientRect()); return { r: [r.left, r.top, r.right, r.bottom], cruza: !(r.right <= b.left || r.left >= b.right || r.bottom <= b.top || r.top >= b.bottom), ojos: Math.max(...o.map((q) => q.bottom)), n: o.length, corta: document.querySelector('.san-exp-cu').scrollWidth > document.querySelector('.san-exp-cu').clientWidth + 1 }; });
      bien(c.r[0] >= 0 && c.r[2] <= W && c.r[3] <= H && !c.cruza && !c.corta && c.n >= 2 && c.r[1] >= c.ojos - 1, '4 · el Cuadrito (' + k + ') cabe debajo de los ojos y no tapa Volver (' + c.r.map(Math.round) + ' · ojos hasta ' + Math.round(c.ojos) + ')'); await p.waitForFunction(() => !AlmaExpandida.estado().cuadrito, null, { timeout: 15000 }).catch(() => {}); await espera(500); }
    bien((await est(p)).cuadrito === '', '4 · el Cuadrito se va solo');
    await p.locator('.san-exp .vol').click(); await llega(p, false); await espera(600); a = await est(p); bien(!a.on && a.colgar === 0 && Math.hypot(a.x - casa.x, a.y - casa.y) < 14, '1 · Volver la regresa y la llamada sigue');
    if (!rm) { const c = await p.evaluate(async () => {   // cuántos cuadros por segundo salen al abrir y al volver, en la misma máquina
        const mide = async (f, fin) => { const t0 = performance.now(); let n = 0; f(); while (!fin() && performance.now() - t0 < 12000) { await new Promise(requestAnimationFrame); n++; } return (performance.now() - t0) / n; };
        const A = await mide(() => AlmaExpandida.abrir(), () => AlmaExpandida.estado().fija); await new Promise((r) => setTimeout(r, 400)); return [A, await mide(() => AlmaExpandida.cerrar(), () => !AlmaExpandida.estado().on)]; });
      bien(c[1] < c[0] * 3 + 30, '3 · volver pesa lo mismo que abrir (' + c.map(Math.round).join(' y ') + ' ms por cuadro)'); await espera(300); }
    await bt.focus(); await p.keyboard.press('Enter'); await llega(p, true); await p.waitForFunction(() => document.activeElement.className === 'vol', null, { timeout: 5000 }).catch(() => {}); const foco = await p.evaluate(() => document.activeElement.className); await p.keyboard.press('Escape'); await llega(p, false); { const on = (await est(p)).on; bien(foco === 'vol' && !on, '1 · con teclado: el foco va a Volver y Escape la cierra' + (foco === 'vol' && !on ? '' : ' (foco: ' + foco + ' · sigue abierta: ' + on + ')')); };
    { const ev = (e) => p.evaluate((e) => AlmaVoz.evento(e), e), vive = async () => { await ev({ tipo: 'estado', estado: 'conectando', pausada: false }); await ev({ tipo: 'estado', estado: 'hablando', pausada: false }); }, tar = (id) => ev({ tipo: 'tarjeta', vista: 'abierta', tarjeta: { id, tipo: 'datos', clave: id, titulo: 'Tarjeta ' + id, datos: ['uno'] } }), queda = async (m, ms) => { await espera(ms || 1200); a = await est(p); bien(a.llena && a.colgar === 0, '8 · ' + m + ' no la saca'); };
      await bt.click(); await llega(p, true); await ev({ tipo: 'yo', texto: 'Hola' }); await ev({ tipo: 'alma', texto: 'Hola, te cuento' }); await queda('un mensaje'); await tar('a'); await queda('una tarjeta que llega sola'); bien(a.cuadrito === 'dato' && await p.locator('.san-exp .ver').isVisible(), '8 · su título va al Cuadrito, con Ver');
      await ev({ tipo: 'estado', estado: 'apagada', pausada: false }); await espera(2000); await vive(); await queda('un corte de 2 s', 3500); await p.setViewportSize({ width: H, height: W }); await espera(700); await p.setViewportSize({ width: W, height: H }); await queda('girar');
      await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }); await queda('ir a segundo plano y volver');
      await tar('b'); await espera(500); await p.locator('.san-exp .ver').click(); await llega(p, false); a = await est(p); bien(!a.on && a.colgar === 0, '8 · Ver la saca y la llamada sigue');
      await p.evaluate(() => AlmaExpandida.abrir()); await llega(p, true); await ev({ tipo: 'yo', texto: 'Muéstrame más información' }); await llega(p, false); a = await est(p); bien(!a.on && a.colgar === 0, '8 · «muéstrame más información» la saca y la llamada sigue');
      await ev({ tipo: 'tarjeta', vista: 'nada' }); await espera(3600); }
    await p.evaluate(() => AlmaExpandida.abrir()); await llega(p, true); await p.evaluate(() => AlmaVoz.evento({ tipo: 'estado', estado: 'lista', pausada: false })); await llega(p, false); await espera(900); bien(!(await est(p)).on, '1 · al terminar la llamada vuelve sola');
    const calle = (on) => p.evaluate((on) => AlmaCalle.evento({ activa: on, fase: on ? 'esperando' : 'quieta' }), on), ctx2 = (c) => p.evaluate((c) => AlmaGuia.contexto({ contexto: c, disponible: true }), c);
    await calle(true); await ctx2('caminando'); await espera(1000); bien(!(await est(p)).on, '5 · apagado de fábrica: en Modo calle caminando no se abre'); await ctx2('sin');
    await p.evaluate(() => AlmaExpandida.ajuste('sola', true)); await ctx2('caminando'); await llega(p, true); a = await est(p); bien(a.llena && a.sola, '5 · con el interruptor, a pie en Modo calle se abre sola'); await foto('5-calle');
    await ctx2('ruta'); await llega(p, false); bien(!(await est(p)).on, '5 · en carro se cierra'); await ctx2('bici'); await llega(p, true); bien((await est(p)).llena, '5 · en bici vuelve a abrirse');
    await p.locator('.san-exp .vol').click(); await llega(p, false); await ctx2('caminando'); await espera(900); bien(!(await est(p)).on, '5 · si la cierras, no insiste en ese recorrido'); await calle(false);
    bien(!p._errores.length, 'sin errores en la página' + (p._errores.length ? ': ' + p._errores.slice(0, 3).join(' | ') : '')); await ctx.close();
  } } catch (e) { ok(false, String(e && e.stack || e).slice(0, 600)); } finally { await b.close(); s.close(); }
  process.exit(fallo);
})();
