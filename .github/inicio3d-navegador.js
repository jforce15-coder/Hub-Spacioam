/* EL INICIO EN 3D, CON NAVEGADOR (Decisión 242 (docs/decisiones/242-inicio-en-3d.md)): abre alma/inicio.html de verdad, con la capa prendida, y mide.
   En cada tamaño: cada botón tiene su nombre, 44 px o más, está dentro de la pantalla, no se encima con otro (tampoco su nombre) y se deja
   tocar ahí mismo, y Alma no pisa ninguno. Un toque hace lo de su botón; un estirón no, y la pieza vuelve a su lugar. Lo escrito dentro del gel
   se lee (4,5:1) y los íconos se distinguen (3:1) en las cinco fases. Alma es la de siempre: en su casa, arrastrada y en cada escena de la
   siesta, su cuerpo con volumen va en el mismo punto que su cara, lo que ella toma se ve encima y al final todo vuelve al gel. Con
   «reducir movimiento» el bucle se duerme. Apagado no baja el motor. En la app, la fecha deja el centro para Los 4.
   Tarda, así que no frena el PR: se corre a mano al tocar js/alma-inicio3d.js o js/alma-motor-cubo.js.
   Uso: node .github/inicio3d-navegador.js [--fotos=carpeta] (necesita playwright) */
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const R = path.join(__dirname, '..'), FOTOS = (process.argv.find((a) => a.startsWith('--fotos=')) || '').split('=')[1] || '';
let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); mal = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2' };
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const CUATRO = { ok: true, encendido: true, vence_en_min: 40, hasta: Date.now() + 24e5, agentes: ['coordinador', 'buscador', 'navegador', 'revisor'].map((rol) => ({ rol, estado: 'trabajando', progreso: 40 })) };
const servir = () => new Promise((listo) => { const s = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' })); });

async function abrir(b, base, o) {
  const ctx = await b.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: 1, isMobile: !!o.movil, hasTouch: !!o.movil, reducedMotion: o.calma ? 'reduce' : 'no-preference', locale: 'es-ES', timezoneId: 'Europe/Madrid', ...(o.movil ? { userAgent: IPHONE } : {}) });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript(([s, o]) => { try { localStorage.setItem('sa_auth', s); if (!o.apagado) localStorage.setItem('alma_inicio3d', '1'); } catch (e) {} if (o.app) window.webkit = { messageHandlers: { alma: { postMessage: () => {} } } }; }, [ses, o]);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url();
    if (/script\.google(usercontent)?\.com/.test(u)) { let x = {}; try { x = JSON.parse(q.postData() || '{}'); } catch (e) {} const r = x.action === 'verify' ? { ok: true, profile: PERFIL } : x.action === 'cuatro' && o.app ? CUATRO : { ok: true, prueba: true }; return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r) }); }
    if (q.method() !== 'GET' && q.method() !== 'HEAD') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    return u.startsWith(base) || /^(data|blob):/.test(u) ? route.continue() : route.abort();
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(60000); p.errores = []; p.pide = [];
  p.on('pageerror', (e) => p.errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) p.errores.push(m.text().slice(0, 300)); }); p.on('request', (r) => p.pide.push(r.url()));
  if (o.zona) { const c = await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: 0, ...o.zona } }); }
  await p.goto(base + 'alma/inicio.html' + (o.q || '?vidrio=dia'), { waitUntil: 'domcontentloaded' });
  if (!o.apagado) { await p.waitForFunction(() => window.AlmaInicio3D && AlmaInicio3D._V.D && !AlmaInicio3D._V.aparte && AlmaInicio3D._V.lista && AlmaInicio3D._V.alma && /\d/.test(AlmaInicio3D._V.tarjeta || ''));
    /* el bucle se para: la prueba lleva el tiempo (sin tarjeta gráfica cada cuadro tarda mucho) */
    if (o.suelta) await p.waitForTimeout(1500); else await p.evaluate(() => { const V = AlmaInicio3D._V; clearInterval(V.reloj); V.oido.disconnect(); cancelAnimationFrame(V.raf); V.raf = 1; AlmaInicio3D.adelanta(8); }); }
  else await p.waitForTimeout(5000);
  return p;
}
const medir = (p) => p.evaluate(() => {
  const W = innerWidth, H = innerHeight, bs = [...document.querySelectorAll('#i3d-t .i3d-b')].filter((b) => !b.hidden), rr = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, V = AlmaInicio3D._V;
  const c = bs.map((b) => { const r = rr(b), s = b.classList.contains('mudo') ? null : b.querySelector('span'), e = document.elementFromPoint(r.x + r.w / 2, r.y + r.h / 2); return { id: b.dataset.pieza, nom: b.getAttribute('aria-label'), r, s: s && rr(s), propio: !!e && b.contains(e) }; });
  /* círculos y cápsulas: la distancia entre sus ejes menos sus radios */
  const eje = (r) => { const R = Math.min(r.w, r.h) / 2; return { y: r.y + r.h / 2, a: r.x + R, b: r.x + r.w - R, R }; }, hueco = (p, q) => { const A = eje(p), B = eje(q); return Math.hypot(Math.max(0, A.a - B.b, B.a - A.b), A.y - B.y) - A.R - B.R; }, toca = (s, r) => { const E = eje(r); return Math.hypot(Math.max(0, s.x - E.b, E.a - s.x - s.w), Math.max(0, s.y - E.y, E.y - s.y - s.h)) < E.R; }, caja = (p, q) => p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
  const encima = []; c.forEach((x, i) => c.forEach((y, j) => { if (j > i && hueco(x.r, y.r) < 0) encima.push(x.id + '-' + y.id + ' ' + hueco(x.r, y.r).toFixed(1)); if (i !== j && x.s && (toca(x.s, y.r) || y.s && caja(x.s, y.s))) encima.push('nombre ' + x.id + '-' + y.id); }));
  const a = V.alma, pisa = c.filter((x) => { const E = eje(x.r); return Math.hypot(Math.max(0, E.a - a.x, a.x - E.b), E.y - a.y) < E.R + a.D / 2; }).map((x) => x.id);
  return { c, encima, chicos: c.filter((x) => x.r.w < 43.9 || x.r.h < 43.9).map((x) => x.id), fuera: c.filter((x) => [x.r, x.s].some((r) => r && (r.x < -1 || r.y < -1 || r.x + r.w > W + 1 || r.y + r.h > H + 1))).map((x) => x.id), ajenos: c.filter((x) => !x.propio).map((x) => x.id), sinNombre: c.filter((x) => !x.nom).length, pisa };
});

/* Lo de adentro del gel contra el gel que lo rodea: con el cuadro sin nada adentro y con tinta negra (y el mismo halo) se sabe dónde hay trazo entero y dónde no hay
   nada; en el cuadro de verdad, cada punto del trazo se compara con lo que tiene a 2 o 3 puntos de pantalla. */
const contraste = (p) => p.evaluate(() => {
  const V = AlmaInicio3D._V, D = V.D, gl = D.gl, esc = V.esc; V.esc = 2; const lee = () => { AlmaInicio3D.adelanta(0); const o = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4); gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, o); return o; };
  const uno = document.createElement('canvas'), N = [0, 0, 0]; uno.width = uno.height = 1; const nada = D.hoja(uno), T = V.P.map((q) => q.tinta), H0 = V.P.map((q) => q.hoja), con = lee(); V.P.forEach((q, i) => { q.tinta = { oscura: [...N, T[i] && T[i].oscura && T[i].oscura[0] > .5 ? 1 : 0], clara: [...N, 1] }; }); const negro = lee(); V.P.forEach((q) => { q.hoja = nada; }); const sin = lee(); V.P.forEach((q, i) => { q.tinta = T[i]; q.hoja = H0[i]; }); const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; V.esc = esc; AlmaInicio3D.adelanta(0);
  const lin = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, L = (a, i) => .2126 * lin(a[i]) + .7152 * lin(a[i + 1]) + .0722 * lin(a[i + 2]);
  return V.B.map((c) => { const q = c.p, s = D.aPantalla(V.vista, q.p), r = [], X = s[0] + c.x, Y = s[1] + c.y, x0 = (X - c.an) * 2, x1 = (X + c.an) * 2, y0 = H - (Y + c.al) * 2, y1 = H - (Y - c.al) * 2;
    for (let y = Math.max(8, y0 | 0); y < y1 && y < H - 8; y++) for (let x = Math.max(8, x0 | 0); x < x1 && x < W - 8; x++) { const i = (y * W + x) * 4; if (L(negro, i) > L(sin, i) * .16) continue; let f = 0, n = 0; for (let g = 0; g < 16; g++) { const R = g & 1 ? 4 : 6, j = ((y + Math.round(Math.sin(g * .3927) * R)) * W + x + Math.round(Math.cos(g * .3927) * R)) * 4; if (L(negro, j) > L(sin, j) * .85) { f += L(con, j); n++; } } if (n > 2) { const a = L(con, i), b = f / n; r.push((Math.max(a, b) + .05) / (Math.min(a, b) + .05)); } }
    r.sort((a, b) => a - b); return { id: c.id, texto: c.id === 'hora' || !!c.texto, n: r.length, c: r.length ? r[r.length >> 2] : 0 }; });
});
/* La cara tallada contra la de siempre: el SVG de la roca pintado aparte por el navegador y el lienzo que se talla, punto por punto. */
const tallada = (p) => p.evaluate(async () => {
  const V = AlmaInicio3D._V, el = SANav.expandida.piedra(), svg = [...el.querySelector('.san-st-spark').children].find((e) => e.getClientRects().length), N = 1024, an = parseFloat(getComputedStyle(svg).width) / parseFloat(el.style.width) * N * 100 / 88, vb = svg.viewBox.baseVal;
  const lee = (f) => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); f(x); return x.getImageData(0, 0, N, N).data; }, b = lee((x) => x.drawImage(AlmaInicio3D.cara(), 0, 0)), q = svg.cloneNode(true); q.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); q.setAttribute('color', '#000'); q.setAttribute('viewBox', [vb.x + vb.width / 2 - vb.width / an * N / 2, vb.y + vb.height / 2 - vb.width / an * N / 2, vb.width / an * N, vb.width / an * N].join(' ')); q.setAttribute('width', N); q.setAttribute('height', N); q.removeAttribute('class');
  const im = new Image(); await new Promise((ok, mal) => { im.onload = ok; im.onerror = mal; im.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(q)); });
  const a = lee((x) => x.drawImage(im, 0, 0)); let dif = 0, hay = 0; for (let i = 3; i < a.length; i += 4) { dif += Math.abs(a[i] - b[i]); hay += a[i]; } return { bien: V.tallada === true, dif: dif / Math.max(1, hay), hay: hay / 255 };
});

(async () => {
  const { s, base } = await servir(), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const foto = async (p, n) => { if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await p.screenshot({ path: path.join(FOTOS, n + '.png') }); } };
  const TAM = [['iphone', 390, 844, 1], ['iphone-chico', 375, 667, 1], ['iphone-320', 320, 568, 1], ['iphone-isla', 393, 852, 1, { top: 59, bottom: 34 }], ['acostado', 844, 390, 1], ['acostado-isla', 852, 393, 1, { left: 59, right: 59, bottom: 21 }], ['ipad', 820, 1180, 1], ['computadora', 1100, 720, 0], ['compu-angosta', 420, 860, 0], ['ancha', 1600, 900, 0]];
  const tam = async ([n, w, h, movil, zona]) => {
    const p = await abrir(b, base, { w, h, movil, zona }), m = await medir(p); await foto(p, n);
    ok(!p.errores.length && m.c.length >= 10 && !m.sinNombre, `${n}: ${m.c.length} botones con su nombre, sin errores ${p.errores[0] || ''}`);
    ok(!m.chicos.length, `${n}: todos miden 44 px o más ${m.chicos}`); ok(!m.fuera.length, `${n}: ninguno se sale de la pantalla ${m.fuera}`); ok(!m.encima.length, `${n}: ninguno se encima con otro ${m.encima}`);
    ok(!m.ajenos.length, `${n}: cada uno se toca en su lugar ${m.ajenos}`); ok(!m.pisa.length, `${n}: Alma no pisa ninguno ${m.pisa}`); await p.context().close();
  };
  for (let i = 0; i < TAM.length; i += 3) await Promise.all(TAM.slice(i, i + 3).map(tam));
  await Promise.all(['amanecer', 'dia', 'atardecer', 'anochecer', 'noche'].map(async (f) => {
    const p = await abrir(b, base, { w: 390, h: 844, movil: 1, q: '?vidrio=' + f }), c = await contraste(p); await foto(p, 'fase-' + f);
    const bajo = c.filter((x) => !x.n || x.c < (x.texto ? 4.5 : 3)); ok(!bajo.length, `${f}: textos a 4,5:1 e íconos a 3:1 · ` + (bajo.length ? bajo : c).map((x) => `${x.id} ${x.c.toFixed(1)}`).join(' ')); await p.context().close();
  }));
  { const p = await abrir(b, base, { w: 390, h: 844, movil: 0 });
    await p.evaluate(() => { window._hizo = []; const H = AlmaInicio3D.hace; Object.keys(H).forEach((k) => { H[k] = () => { _hizo.push(k); return false; }; }); });
    const ids = await p.evaluate(() => [...document.querySelectorAll('#i3d-t .i3d-b')].filter((x) => !x.hidden && !/^app/.test(x.dataset.pieza)).map((x) => x.dataset.pieza));
    const centro = (id) => p.evaluate((i) => { const q = document.querySelector(`#i3d-t [data-pieza="${i}"]`).getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, id);
    for (const id of ids) { await p.mouse.click(...(await centro(id))); await p.waitForTimeout(260); }
    ok((await p.evaluate(() => _hizo.join())) === ids.join(), 'un toque en cada uno hace lo de su botón: ' + ids.join());
    for (const [id, dx, dy] of [['chat', 60, -40], ['mando', -10, -70], ['hora', 0, 60], ['notas', 4, 55]]) { await p.evaluate(() => { _hizo.length = 0; }); const a = await centro(id); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(a[0] + dx, a[1] + dy, { steps: 5 }); await p.evaluate(() => AlmaInicio3D.adelanta(.5)); const m = await centro(id); await p.mouse.up(); await p.waitForTimeout(260); await p.evaluate(() => AlmaInicio3D.adelanta(6)); const z = await centro(id);
      ok(Math.hypot(m[0] - a[0], m[1] - a[1]) > 14 && Math.hypot(z[0] - a[0], z[1] - a[1]) < 7 && !(await p.evaluate(() => _hizo.length)), `${id}: un estirón lo mueve (${Math.hypot(m[0] - a[0], m[1] - a[1]).toFixed(0)} px), no lo abre, y vuelve a su lugar (${Math.hypot(z[0] - a[0], z[1] - a[1]).toFixed(1)} px)`); }
    { await p.evaluate(() => { _hizo.length = 0; }); const a = await centro('carpeta'), z = await centro('ajustes'); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...z, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(260); ok((await p.evaluate(() => _hizo.join())) === 'ajustes', 'deslizar por la barra elige lo que queda bajo el dedo: ' + (await p.evaluate(() => _hizo.join()))); }
    { await p.evaluate(() => { _hizo.length = 0; }); const a = await centro('llamar'); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(a[0] + 9, a[1] + 9); await p.mouse.up(); await p.waitForTimeout(260); ok((await p.evaluate(() => _hizo.join())) === 'llamar', 'un toque corto con el dedo corrido 13 px también abre'); }
    await p.waitForTimeout(400); await p.evaluate(() => { _hizo.length = 0; document.querySelector('#i3d-t [data-pieza="notas"]').focus(); }); await p.keyboard.press('Enter'); await p.waitForTimeout(260); ok((await p.evaluate(() => _hizo.join())) === 'notas', 'con el teclado también');
    ok(!p.errores.length, 'sin errores ' + (p.errores[0] || '')); await p.context().close(); }
  { const p = await abrir(b, base, { w: 390, h: 844, movil: 1, suelta: 1 }), click = (id) => p.evaluate((i) => document.querySelector(`#i3d-t [data-pieza="${i}"]`).click(), id), fuera = () => p.evaluate(() => document.getElementById('i3d').classList.contains('fuera'));
    const planos = () => p.evaluate(() => { const q = SANav.expandida.piedra(), v = (e) => getComputedStyle(e).visibility; return [v(q.querySelector('.san-st-body')), v(document.getElementById('b-notas')), v(q.querySelector('.san-st-spark'))].join(); });
    await p.waitForFunction(() => document.documentElement.classList.contains('i3d-cara')); ok((await planos()) === 'hidden,hidden,hidden', 'en el cuarto: el cuerpo plano, los botones de siempre y la cara plana, guardados');
    await click('ajustes'); await p.waitForTimeout(2500); { const v = await planos(); ok((await fuera()) && /^visible,.*,visible$/.test(v) && !(await p.evaluate(() => document.documentElement.matches('.i3d-on,.i3d-alma,.i3d-cara'))), 'Ajustes se abre, la capa se aparta y Alma vuelve a su cuerpo de siempre (' + v + ')'); } await p.evaluate(() => document.getElementById('velo').click()); await p.waitForTimeout(3000); ok(!(await fuera()), 'al cerrarlo, la capa vuelve');
    await click('hora'); await p.waitForTimeout(2500); ok((await fuera()) && (await p.evaluate(() => document.documentElement.classList.contains('arriba-crece'))), 'la hora abre la Tarjeta de la hora'); await p.context().close(); }
  /* Alma, la de siempre: en cada cuadro su cuerpo va donde su cara, y la siesta ni se tapa ni se para */
  const TK = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')), INV = TK.siesta.invitados, ESC = Object.keys(INV).filter((i) => INV[i].escenas).flatMap((i) => Object.keys(INV[i].escenas).map((e) => [i, e])).concat(Object.keys(TK.astro.vida.escenas).filter((e) => e[0] !== '_').map((e) => ['astro', e]));   // todas las de roca.json: una nueva entra sola
  for (let i = 0; i < ESC.length; i += 3) await Promise.all(ESC.slice(i, i + 3).map(async ([inv, esc]) => {
    const p = await abrir(b, base, { w: 390, h: 844, movil: 1, suelta: 1 }); await p.waitForFunction(() => document.documentElement.classList.contains('i3d-alma'));
    if (inv !== 'astro' && INV[inv].escenas[esc].objeto === 'satelite') { await p.evaluate(() => AlmaOrbita.probar([1, 2, 3].map((n) => ({ id: 'prueba' + n, nombre: 'Prueba ' + n, tipo: n < 3 ? 'rapido' : 'largo', estado: 'en_curso', paso: 'En curso' })))); await p.waitForTimeout(3000); }   // las que juegan con satélites necesitan pedidos en órbita
    const r = await p.evaluate(([invitado, escena]) => new Promise((listo) => {
      const V = AlmaInicio3D._V, o = { hecho: SANav.siesta({ probar: invitado === 'astro' ? { astro: escena } : { invitado, escena } }).hecho, cuadros: 0, lejos: 0, tapada: 0, viaje: 0, tomo: {} }, t0 = performance.now(); let casa = null;
      (function mira() { const s = SANav.siesta(), a = V.alma, q = SANav.expandida.piedra().getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2; if (V.aparte) o.tapada++; casa = casa || [x, y];
        if (a) { o.cuadros++; o.lejos = Math.max(o.lejos, Math.hypot(a.x - x, a.y - y)); o.viaje = Math.max(o.viaje, Math.hypot(x - casa[0], y - casa[1])); } V.sueltos.forEach((e) => { o.tomo[e.id || e.dataset.a || e.dataset.app || (e.matches('.an') ? 'satélite' : e.className)] = getComputedStyle(e).visibility; });
        const vivo = s.escena || s.astro; if ((!vivo && !V.sueltos.length && performance.now() - t0 > 2500) || performance.now() - t0 > 40000) { o.fin = !vivo && !V.sueltos.length && !V.B.some((c) => c.fuera); listo(o); } else setTimeout(mira, 60); })(); }), [inv, esc]);
    ok(r.hecho && r.fin && !r.tapada && r.cuadros > 5 && r.lejos < .6 && (r.viaje > 40 || inv === 'astro') && Object.values(r.tomo).every((v) => v === 'visible') && !p.errores.length, `siesta ${inv} · ${esc}: viajó ${r.viaje | 0} px, cuerpo y cara juntos (${r.lejos.toFixed(2)} px en ${r.cuadros} miradas), tomó ${Object.keys(r.tomo).join(' ') || 'nada'} y todo volvió ${p.errores[0] || ''}`); await p.context().close();
  }));
  /* la cara, las expresiones con sus marcas y las aperturas: las mismas, talladas */
  { const p = await abrir(b, base, { w: 390, h: 844, movil: 1, suelta: 1 }), r = {}, T = JSON.parse(fs.readFileSync(path.join(R, 'ds/tokens/roca.json'), 'utf8')).cara, que = [{ ir: 'logo' }, { ir: 'forma' }, { ir: 'm' }, { ir: 'saludo' }, { ir: 'cara' }, ...Object.keys(T.expresiones).filter((k) => T.expresiones[k].ojos).map((ex) => ({ ex, fija: true })), { ex: null, dia: 'otra', apertura: 'parpadea' }, { dia: 'otra', apertura: 'despierta' }];
    for (const o of que) { await p.evaluate((o) => SANav.cara(o), o); await p.waitForTimeout(o.ex ? 700 : 250); r[o.ex || o.ir || o.apertura] = await tallada(p); if (FOTOS && /amor|cara|m$/.test(o.ex || o.ir || '')) await foto(p, 'cara-' + (o.ex || o.ir)); }
    const mal2 = Object.keys(r).filter((k) => !r[k].bien || r[k].dif > .06); ok(!mal2.length && Object.values(r).filter((x) => x.hay > 900).length > 15, `la cara tallada es la de siempre en ${Object.keys(r).length} momentos (lo más distinto: ${(Math.max(...Object.values(r).map((x) => x.dif)) * 100).toFixed(1)} %) ${mal2.map((k) => k + ' ' + JSON.stringify(r[k]))}`); await p.context().close(); }
  /* girar el teléfono: Alma viaja a su nueva casa con su giro de siempre, y el cuarto la sigue */
  { const p = await abrir(b, base, { w: 390, h: 844, movil: 1, suelta: 1 }); await p.waitForFunction(() => document.documentElement.classList.contains('i3d-alma')); await p.setViewportSize({ width: 844, height: 390 }); let lejos = 0, n = 0; for (let i = 0; i < 25; i++) { await p.waitForTimeout(150); const q = await p.evaluate(() => { const a = AlmaInicio3D._V.alma, r = SANav.expandida.piedra().getBoundingClientRect(); return a && !AlmaInicio3D._V.aparte ? Math.hypot(a.x - r.x - r.width / 2, a.y - r.y - r.height / 2) : -1; }); if (q >= 0) { n++; lejos = Math.max(lejos, q); } } await foto(p, 'girado');
    const m = await medir(p); ok(n > 8 && lejos < .6 && !m.pisa.length && !m.encima.length && !m.fuera.length, `girar el teléfono: cuerpo y cara juntos (${lejos.toFixed(2)} px en ${n} miradas) y todo en su lugar ${m.pisa} ${m.encima} ${m.fuera}`); await p.context().close(); }
  { const p = await abrir(b, base, { w: 390, h: 844, movil: 0, suelta: 1 }), lee = () => p.evaluate(() => { const q = SANav.expandida.piedra().getBoundingClientRect(), a = AlmaInicio3D._V.alma; return { x: q.x + q.width / 2, y: q.y + q.height / 2, lejos: a ? Math.hypot(a.x - q.x - q.width / 2, a.y - q.y - q.height / 2) : -1, cuarto: !AlmaInicio3D._V.aparte }; }), a = await lee();
    await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 60, a.y + 90, { steps: 8 }); await p.waitForTimeout(300); const m = await lee(); ok(Math.hypot(m.x - a.x, m.y - a.y) > 30 && (!m.cuarto || (m.lejos >= 0 && m.lejos < .6)), `arrastrar a Alma es lo de siempre (se movió ${Math.hypot(m.x - a.x, m.y - a.y) | 0} px; ${m.cuarto ? 'en el cuarto, cuerpo y cara a ' + m.lejos.toFixed(2) + ' px' : 'la capa se apartó'})`); await p.mouse.up(); await p.context().close(); }
  { const p = await abrir(b, base, { w: 390, h: 844, movil: 1, calma: 1, suelta: 1 }); await p.waitForTimeout(6000); const q = await p.evaluate(async () => { let n = 0; const D = AlmaInicio3D._V.D, f = D.dibuja; D.dibuja = function () { n++; return f.apply(this, arguments); }; await new Promise((r) => setTimeout(r, 3500)); return n; }); await foto(p, 'calma'); ok(q <= 6, `con «reducir movimiento» el bucle se duerme (${q} cuadros en 3,5 s)`); await p.context().close(); }
  { const p = await abrir(b, base, { w: 390, h: 844, movil: 1, apagado: 1 }); ok(!p.pide.some((u) => /alma-motor|inicio3d-mundo/.test(u)) && !(await p.$('#i3d')), 'apagado no baja el motor'); await foto(p, 'apagado'); await p.context().close(); }
  { const p = await abrir(b, base, { w: 393, h: 852, movil: 1, app: 1, zona: { top: 59, bottom: 34 }, suelta: 1 }); await p.waitForTimeout(9000); await foto(p, 'app'); const r = await p.evaluate(() => ({ lugar: document.documentElement.className, hora: document.querySelector('#i3d-t [data-pieza="hora"]').getBoundingClientRect().right, son: document.getElementById('i-3d-son').closest('.fila').hidden })); ok(/arriba-lugar/.test(r.lugar) && r.hora < 393 * .46, `en la app, la fecha deja el centro para Los 4 (${Math.round(r.hora)} px)`); ok(r.son, 'en la app no se ofrece el sonido de los golpes'); await p.context().close(); }
  await b.close(); s.close(); process.exit(mal);
})();
