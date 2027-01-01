/* CHAT DE VOZ · la parte con navegador (Juan eligió C · Píldora y burbujas, 17-dic-2026; prueba pjmxs2ugpw668). La parte
   sin navegador es .github/chat-voz.js y corre en cada PR; esta abre el inicio de Alma de verdad y tarda (~1 min), así que
   no frena el PR (CLAUDE.md §6): se corre a mano y la repiten los bots después de unir (docs/mapa-funciones.json,
   «chat-de-voz»). En un iPhone de 390×844 y un iPad de 820×1180 empieza una llamada como la de la app (AlmaVoz.evento, la
   voz nativa simulada: nada sale a internet) y revisa:
   1. Se ve el chat de voz: el velo, la píldora del tema arriba, la píldora del chat abajo y Alma (la roca de siempre)
      abajo a la derecha; el estado, los subtítulos y los botones de la llamada de siempre no se ven.
   2. Lo que dices empieza un turno (burbuja oscura); Alma contesta en su burbuja clara; la tarjeta del tema entra como
      burbujas ricas, una por pieza, y el tablero de la llamada no se pinta.
   2b. La isla dice lo que Alma hace (Juan, 26-dic-2026): con la secretaria, «Trabajando en eso…» y luego lo que diga el Hub; al
      terminar vuelve a lo de siempre. El Tema fijo sigue a la vista, la isla no lleva su nombre y nada se encima.
   3. El hilo frena por pedido (scroll-snap-type y mandatory) y lo viejo sube: el último pedido queda arriba del hilo.
   4. Lo que escribes en la píldora va a la misma llamada (la app recibe «texto») y su eco no se pinta dos veces.
   5. El botón de colgar cuelga (la app recibe «colgar») y la misma pantalla queda en texto (Decisión 230): la cabeza en modo
      texto, la misma píldora y el hilo con lo que se dijo en la llamada; la roca va a su lugar del chat sin saltos (ROCA.viajes.colgar.max_px_cuadro).
   6. En el chat, llamar cambia la cabeza a modo llamada en la misma pantalla; colgar la vuelve a texto y el hilo sigue igual.
   7. Atrás vuelve al inicio, y una llamada nueva sigue en el mismo hilo.
   8. Enviar nunca queda bajo la roca (Juan, 18-dic-2026: «Alma tapa el botón de Send»; Decisión 145): en el chat escrito, con
      el cuadro vacío y con texto, sin teclado y con el teclado abierto (la ventana baja como en la app), en el iPhone de
      390×844 (teclado: 508) y el iPad de 820×1180 (teclado: 700), Enviar se ve dentro del cuadro (apagado si está vacío),
      lo de arriba en su centro es Enviar (o su píldora, si está apagado) y ni el borde visible de la roca (anillo incluido)
      lo toca, ni a ningún otro botón de la barra; «Mensaje…» va en un renglón. También acostado (844×390), y en voz en 2c.
   Decisión 230 (docs/decisiones/230-un-solo-chat.md)
   Uso:  node .github/chat-voz-navegador.js
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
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
/* la zona segura de verdad de cada aparato: sin ella la cabeza sale pegada arriba, debajo de la isla negra, y eso no pasa en la calle */
const zona = (W, H) => W > H ? { top: 0, left: 59, right: 59, bottom: 21 } : W >= 700 ? { top: 24, bottom: 20 } : H >= 800 ? { top: 59, bottom: 34 } : { top: 20 };
/* la roca (con su anillo) nunca queda encima de un botón de la barra: los que toca, por su nombre */
const ANILLO = 1 + T.halo.anillo.afuera + T.halo.anillo.banda;
const roza = (p) => p.evaluate((ANILLO) => {
  const s = document.querySelector('#sa-nav-root .san-ov>.san-rock'), L = [...document.querySelectorAll('#sa-nav-root .san-chat form .cv-pil button')].filter((x) => x.getBoundingClientRect().width && getComputedStyle(x).visibility !== 'hidden');
  if (!s || !L.length) return ['sin roca o sin botones'];
  const q = s.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
  return L.filter((e) => { const r = e.getBoundingClientRect(); return Math.hypot(x - Math.max(r.left, Math.min(x, r.right)), y - Math.max(r.top, Math.min(y, r.bottom))) < q.width / 2 * ANILLO; }).map((e) => e.getAttribute('aria-label') || e.className);
}, ANILLO);
async function pagina(browser, base, W, H) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, screen: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => {
    try { localStorage.setItem('sa_auth', s); } catch (e) {}
    window.__nativa = []; window.webkit = { messageHandlers: { alma: { postMessage: (m) => { try { window.__nativa.push(typeof m === 'string' ? JSON.parse(m) : m); } catch (e) {} } } } };   // la app de iPhone: la voz nativa la simulamos aquí (y anotamos lo que la página le pide)
  }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url(), m = q.method();
    if (/script\.google(usercontent)?\.com/.test(u)) {
      let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(b.action === 'verify' ? { ok: true, profile: PERFIL } : b.action === 'vozTarjeta' ? { ok: true, tarjeta: null, hace: ctx._hace || null } : { ok: true, prueba: true }) });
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
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: Object.assign({ top: 0, left: 0, right: 0, bottom: 0 }, zona(W, H)) }); p._errores = []; p.on('pageerror', (e) => p._errores.push(e.message));
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' });
  await p.waitForTimeout(4000);
  return { p, ctx };
}
/* la cabeza en voz: qué dice cada parte, y si algo se corta o se encima */
const cabeza = (p) => p.evaluate(() => { const q = (s) => document.querySelector('.cv-arriba ' + s), c = (s) => q(s).getBoundingClientRect(), vis = [...document.querySelectorAll('.cv-arriba .cv-redondo')].filter((x) => x.getBoundingClientRect().width).map((x) => x.getBoundingClientRect());
  const pt = c('.cv-pt'), f = c('.cv-fijo'), t = q('.cv-c'), h = document.querySelector('#sa-nav-root .san-msgs').getBoundingClientRect(), choca = (a, b) => a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5;
  /* lo negro de arriba: la isla de la página o, en el iPhone que la trae, la del aparato (126 × 37 a 11 del borde) */
  const f4 = document.querySelector('.isla4:not([hidden]) .i4-f'), i4 = f4 && f4.getBoundingClientRect(), negro = i4 && i4.width ? i4 : innerWidth === 402 ? { left: 138, right: 264, top: 11, bottom: 48 } : null;
  const rg = document.createRange(); rg.selectNodeContents(t); const vac = document.querySelector('#sa-nav-root .san-vacio');
  return { tapa: !!negro && [pt, f, ...vis].some((r) => choca(r, negro)), una: rg.getClientRects().length === 1, saluda: !!(vac && vac.getClientRects().length), negro: !!negro, arriba: vis[0] && Math.round(vis[0].top),
    isla: t.textContent, dicho: q('.cv-di').textContent, titulo: q('.cv-fijo b').textContent, reloj: q('.cv-ll').textContent, sub: q('.cv-fijo small').textContent, fijo: f.height > 0, corta: t.scrollWidth > t.clientWidth + 1 || t.getBoundingClientRect().height > pt.height, choca: vis.some((r) => choca(r, pt) || choca(r, f)) || choca(pt, f) || f.bottom > h.top + 1 || pt.left < 0 || pt.right > innerWidth, letra: getComputedStyle(q('.cv-fijo b')).fontFamily }; });
const MAX = T.viajes.colgar.max_px_cuadro;
const llamar = (p) => p.evaluate(() => { AlmaVoz.evento({ tipo: 'estado', estado: 'conectando', pausada: false, karaoke: true }); setTimeout(() => AlmaVoz.evento({ tipo: 'estado', estado: 'hablando', pausada: false, karaoke: true }), 300); });
const ev = (p, e) => p.evaluate((e) => AlmaVoz.evento(e), e);
const TARJETA = { id: 'prueba-1', tipo: 'reserva', titulo: 'Huésped de Prueba', sub: 'Apartamento de prueba · jue 18 a dom 21', cuadros: [
  { id: 'foto', tipo: 'foto', tam: 'm', prioridad: 1, iniciales: 'HP' },
  { id: 'llega', tipo: 'dato', tam: 's', prioridad: 2, k: 'Llega', v: 'Jue 18', d: '15:00' },
  { id: 'sale', tipo: 'dato', tam: 's', prioridad: 3, k: 'Sale', v: 'Dom 21', d: '11:00' },
  { id: 'pend', tipo: 'lista', prioridad: 5, k: 'Lo que pidió', items: [{ t: 'Cuna', v: 'Lista en la bodega' }] }
] };
const grabar = (p, ms) => p.evaluate((ms) => new Promise((fin) => { const r = document.querySelector('#sa-nav-root .san-ov>.san-rock'), out = [], t0 = performance.now();
  (function paso() { const b = r.getBoundingClientRect(); out.push([performance.now() - t0, b.left + b.width / 2, b.top + b.height / 2]); if (performance.now() - t0 < ms) requestAnimationFrame(paso); else fin(out); })(); }), ms);
function salto(f) {
  let peor = 0;
  for (let i = 0, j = 1; j < f.length; i++) { while (j < f.length && f[j][0] - f[i][0] < 33) j++; if (j >= f.length) break; peor = Math.max(peor, Math.hypot(f[j][1] - f[i][1], f[j][2] - f[i][2]) * 16.7 / (f[j][0] - f[i][0])); }
  return { peor: Math.round(peor * 10) / 10, total: Math.round(Math.hypot(f[f.length - 1][1] - f[0][1], f[f.length - 1][2] - f[0][2])) };
}
(async () => {
  const { s, base } = await servir(); const b = await chromium.launch();
  try {
    for (const [W, H, n] of [[390, 844, 'iPhone'], [820, 1180, 'iPad']]) {
      const { p, ctx } = await pagina(b, base, W, H);
      await llamar(p); await p.waitForTimeout(1500);
      /* la roca baja a su esquina con su viaje (sin saltos): se espera a que llegue */
      await p.waitForFunction(([W, H]) => { const r = document.querySelector('#sa-nav-root .san-ov>.san-rock').getBoundingClientRect(); return r.left + r.width / 2 > W - 70 && r.top + r.height / 2 > H - 110; }, [W, H], { timeout: 8000 }).catch(() => {});
      /* 1 */
      const v = await p.evaluate(() => { const r = document.querySelector('#sa-nav-root .san-ov>.san-rock').getBoundingClientRect(), cv = document.querySelector('#sa-nav-root .san-chat'), ui = document.querySelector('#sa-nav-root .san-ov-ui');
        return { on: !!(cv && cv.classList.contains('cv-ve') && getComputedStyle(cv).visibility === 'visible' && AlmaChatVoz.estado().modo === 'voz'), x: r.left + r.width / 2, y: r.top + r.height / 2, d: r.width, ui: ui ? +getComputedStyle(ui).opacity : 1, pil: !!document.querySelector('.cv-pil .cv-campo'), cab: !!document.querySelector('.cv-pt') }; });
      ok(v.on && v.pil && v.cab, `${n} 1 · en la llamada se ve el chat de voz: la píldora del tema arriba y la del chat abajo`);
      ok(v.x > W - 70 && v.y > H - 110 && v.x + v.d / 2 <= W && v.y + v.d / 2 <= H, `${n} 1 · Alma (la roca de siempre) está abajo a la derecha y entera (${Math.round(v.x)}, ${Math.round(v.y)})`);
      ok(v.ui < .05, `${n} 1 · el estado, los subtítulos y los botones de la llamada de siempre no se ven`);
      /* 2 */
      await ev(p, { tipo: 'alma', texto: 'Hola. Te escucho: ¿en qué te ayudo?' }); await p.waitForTimeout(400);
      await ev(p, { tipo: 'yo', texto: 'Dame la reserva de mañana.' }); await p.waitForTimeout(300);
      await ev(p, { tipo: 'alma', texto: 'Claro. Aquí tienes todo.' });
      await ev(p, { tipo: 'tarjeta', tarjeta: TARJETA, vista: 'abierta' }); await p.waitForTimeout(2500);
      const h = await p.evaluate(() => { const L = [...document.querySelectorAll('#sa-nav-root .san-msgs>.sa-chat-msg')], k = L.map((x) => x.classList.contains('sa-chat-msg--mia')).lastIndexOf(true), ult = L.slice(k);
        return { turnos: AlmaChatVoz.estado().turnos + (k > 0 ? 1 : 0), yo: ult.filter((x) => x.classList.contains('sa-chat-msg--mia')).length, alma: ult.filter((x) => x.classList.contains('sa-chat-msg--otro')).length, ricas: ult.reduce((a, x) => a + x.querySelectorAll('.cv-rica').length, 0),
          tablero: /(^|\s)(tv-on|tvb-on|bv-on)(\s|$)/.test(document.documentElement.className), pt: document.querySelector('.cv-pt .cv-c').textContent }; });
      ok(h.turnos === 2 && h.yo === 1 && h.alma >= 1, `${n} 2 · lo que dices empieza un turno y Alma contesta en él (${h.turnos} turnos)`);
      ok(h.ricas >= 3 && !h.tablero, `${n} 2 · la tarjeta entra como burbujas ricas (${h.ricas}) y el tablero de la llamada no se pinta`);
      const c0 = await cabeza(p);
      ok(c0.fijo && c0.titulo === 'Reserva · Huésped de Prueba' && /^En llamada · 0:\d\d$/.test(c0.reloj) && /Apartamento de prueba/.test(c0.sub) && !/Huésped|Reserva/.test(c0.isla), `${n} 2 · el Tema fijo dice de qué hablan y la isla no lleva el nombre (${c0.isla})`);
      /* 2b */
      const her = (on, id, nombre) => ev(p, { tipo: 'herramienta', id, nombre, on, conv: 'conv-prueba' });
      await her(true, 'h1', 'secretaria'); await p.waitForTimeout(200); const c1 = await cabeza(p);
      ctx._hace = { n: 'ver_conversacion', ms: 100 }; await p.waitForTimeout(1600); const c2 = await cabeza(p); if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, n + '-leyendo.png') });
      ctx._hace = { n: 'buscar_reservas', ms: 100 }; await p.waitForTimeout(2200); const c3 = await cabeza(p); if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, n + '-buscando.png') });
      await her(false, 'h1', 'secretaria'); await p.waitForTimeout(1200); const c4 = await cabeza(p); ctx._hace = null; if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, n + '-escucho.png') });
      ok(c1.isla === 'Trabajando en eso…' && c2.isla === 'Leyendo mensajes…' && c3.isla === 'Buscando la reserva…' && c3.dicho === c3.isla, `${n} 2b · la isla dice lo que Alma hace: ${[c1, c2, c3].map((x) => x.isla).join(' → ')}`);
      ok(/^(Te escucho|Alma habla)$/.test(c4.isla) && !c4.dicho, `${n} 2b · al terminar vuelve a lo de siempre (${c4.isla})`);
      ok([c1, c2, c3, c4].every((x) => x.negro && !x.tapa && x.una), `${n} 2b · la isla del chat nunca queda bajo la isla negra y su texto va en un renglón` + JSON.stringify([c1, c2, c3, c4].filter((x) => x.tapa || !x.una || !x.negro)));
      ok(![c1, c2, c3, c4].some((x) => x.saluda), `${n} 2b · con la conversación empezada ya no sale «¿En qué te ayudo?»`);
      ok([c1, c2, c3, c4].every((x) => x.fijo && x.titulo === 'Reserva · Huésped de Prueba' && !x.corta && !x.choca), `${n} 2b · el Tema fijo sigue y nada se corta ni se encima` + ([c1, c2, c3, c4].some((x) => x.corta || x.choca) ? ' ' + JSON.stringify([c1, c2, c3, c4]) : ''));
      await her(true, 'h2', 'property_info'); await p.waitForTimeout(100); const c5 = await cabeza(p); await ev(p, { tipo: 'herramienta', on: false }); await p.waitForTimeout(100); const c6 = await cabeza(p);
      ok(c5.isla === 'Viendo la propiedad…' && !/…$/.test(c6.isla), `${n} 2b · si la interrumpes, deja de decirlo enseguida (${c5.isla} → ${c6.isla})`);
      /* 3 */
      await ev(p, { tipo: 'yo', texto: '¿Qué necesita la huésped?' }); await p.waitForTimeout(300);
      await ev(p, { tipo: 'alma', texto: 'Una cuna. Ya está lista.' }); await p.waitForTimeout(2600);
      const sc = await p.evaluate(() => { const hi = document.querySelector('#sa-nav-root .san-msgs'), ts = hi.querySelectorAll('.sa-chat-msg--mia'), u = ts[ts.length - 1], fr = hi.querySelectorAll('.cv-freno');
        return { snap: getComputedStyle(hi).scrollSnapType, stop: fr.length >= 3 ? getComputedStyle(fr[fr.length - 1]).scrollSnapStop : 'faltan tramos: ' + fr.length, top: Math.round(u.getBoundingClientRect().top - hi.getBoundingClientRect().top), arriba: hi.scrollTop > 0 }; });
      ok(/y mandatory/.test(sc.snap) && sc.stop === 'always', `${n} 3 · el hilo frena por pedido (${sc.snap}; cada turno: ${sc.stop})`);
      ok(sc.arriba && sc.top < 120, `${n} 3 · lo viejo sube y se esconde: el último pedido queda arriba del hilo (${sc.top} px)`);
      /* 4 */
      await p.fill('.cv-pil .cv-campo', 'Escrito de prueba.'); await p.click('.cv-env'); await p.waitForTimeout(500);
      await ev(p, { tipo: 'yo', texto: 'Escrito de prueba.' }); await p.waitForTimeout(300);
      const es = await p.evaluate(() => ({ texto: window.__nativa.filter((m) => m && m.accion === 'voz' && m.que === 'texto' && m.texto === 'Escrito de prueba.').length, burbujas: [...document.querySelectorAll('#sa-nav-root .san-msgs .sa-chat-burbuja--mia')].filter((x) => x.textContent === 'Escrito de prueba.').length }));
      ok(es.texto === 1 && es.burbujas === 1, `${n} 4 · lo escrito va a la misma llamada (la app recibe «texto»: ${es.texto}) y su eco no se repite (${es.burbujas} burbuja)`);
      /* 5 */
      const g = grabar(p, 4000); await p.waitForTimeout(50);
      await p.click('.cv-colgar'); await p.waitForTimeout(150);
      const colgo = await p.evaluate(() => window.__nativa.filter((m) => m && m.accion === 'voz' && m.que === 'colgar').length);
      ok(colgo === 1, `${n} 5 · el botón de colgar cuelga la llamada (la app recibe «colgar»: ${colgo})`);
      await ev(p, { tipo: 'estado', estado: 'lista', pausada: false });
      const r = salto(await g);
      const fin = await p.evaluate(() => { const c = document.querySelector('#sa-nav-root .san-chat'), cab = c && c.querySelector('.cv-arriba');
        return { on: AlmaChatVoz.estado().modo === 'voz', cvon: document.documentElement.classList.contains('cv-on'), chat: document.querySelector('#sa-nav-root .san-ov').classList.contains('chat'),
          vestido: !!(c && c.classList.contains('cvt')), modo: cab ? cab.getAttribute('data-modo') : '', pil: !!(c && c.querySelector('form .cv-pil .san-in.cv-campo')),
          hilo: /Una cuna\. Ya está lista\./.test(c ? c.querySelector('.san-msgs').textContent : '') }; });
      ok(!fin.on && !fin.cvon && fin.chat, `${n} 5 · al colgar, la misma pantalla queda en texto`);
      ok(fin.vestido && fin.modo === 'texto' && fin.pil, `${n} 5 · con la cabeza en modo texto y la misma píldora`);
      ok(fin.hilo, `${n} 5 · y su hilo tiene lo que se dijo en la llamada (una sola conversación)`);
      ok(r.peor <= MAX, `${n} 5 · la roca va a su lugar del chat sin saltos (el peor cuadro ${r.peor} px, máximo ${MAX})`);
      /* 6 */
      const n0 = await p.evaluate(() => document.querySelectorAll('#sa-nav-root .san-msgs .sa-chat-burbuja').length);
      await p.evaluate(() => document.querySelector('#sa-nav-root .san-chat .cv-llamar').click()); await p.waitForTimeout(400); await llamar(p); await p.waitForTimeout(1200);
      const ll = await p.evaluate(() => ({ modo: document.querySelector('#sa-nav-root .san-chat .cv-arriba').getAttribute('data-modo'), chat: document.querySelector('#sa-nav-root .san-ov').classList.contains('chat'), cv: AlmaChatVoz.estado().modo === 'voz' }));
      ok(ll.modo === 'llamada' && ll.chat && ll.cv, `${n} 6 · llamar desde el chat cambia la cabeza a modo llamada en la misma pantalla`);
      await p.evaluate(() => document.querySelector('#sa-nav-root .san-chat .cv-colgar').click()); await p.waitForTimeout(600);
      const tx = await p.evaluate(() => ({ modo: document.querySelector('#sa-nav-root .san-chat .cv-arriba').getAttribute('data-modo'), chat: document.querySelector('#sa-nav-root .san-ov').classList.contains('chat'), n: document.querySelectorAll('#sa-nav-root .san-msgs .sa-chat-burbuja').length }));
      ok(tx.modo === 'texto' && tx.chat && tx.n >= n0, `${n} 6 · colgar vuelve la cabeza a texto y el hilo sigue (${tx.n} burbujas)`);
      /* 7 */
      await p.evaluate(() => document.querySelector('#sa-nav-root .san-chat .cv-atras').click()); await p.waitForTimeout(900);
      const ini = await p.evaluate(() => !document.querySelector('#sa-nav-root .san-ov').classList.contains('chat'));
      ok(ini, `${n} 7 · atrás vuelve al inicio`);
      await p.waitForTimeout(1500); await p.evaluate(() => SANav.alma()); await llamar(p); await p.waitForTimeout(1500);
      const sem = await p.evaluate(() => ({ on: AlmaChatVoz.estado().modo === 'voz', cuna: /Una cuna\. Ya está lista\./.test(document.querySelector('#sa-nav-root .san-msgs').textContent) }));
      ok(sem.on && sem.cuna, `${n} 7 · un solo hilo: la llamada nueva sigue en el mismo hilo`);
      ok(!p._errores.length, `${n} · sin errores en la página` + (p._errores.length ? ': ' + p._errores[0] : ''));
      await ctx.close();
    }
    /* 2c · en las pantallas chicas y acostadas, la frase más larga cabe y la cabeza no se encima */
    for (const [W, H, n] of [[320, 568, '320'], [375, 667, 'iPhone SE'], [402, 874, 'iPhone con isla'], [844, 390, 'iPhone acostado']]) {
      const { p, ctx } = await pagina(b, base, W, H);
      await llamar(p); await p.waitForTimeout(1500); const a = await cabeza(p);
      await ev(p, { tipo: 'alma', texto: 'Hola. Te escucho.' }); await ev(p, { tipo: 'tarjeta', tarjeta: Object.assign({}, TARJETA, { titulo: 'Un huésped de prueba con un nombre muy largo' }), vista: 'abierta' }); await p.waitForTimeout(1200);
      const malas = []; for (const h of ['ver_proyecto', 'crear_evento', 'ver_conversacion']) { await ev(p, { tipo: 'herramienta', id: h, nombre: h, on: true }); await p.waitForTimeout(150); const x = await cabeza(p); if (x.corta || x.choca || !x.fijo || x.tapa || !x.una || x.saluda) malas.push(x); }
      if (process.env.CAPTURAS && W === 402) await p.evaluate(() => { const i = document.createElement('i'); i.style.cssText = 'position:fixed;z-index:99999;left:138px;top:11px;width:126px;height:37px;border-radius:19px;background:#000'; document.body.appendChild(i); });   // la isla del aparato, para la captura
      if (process.env.CAPTURAS) await p.screenshot({ path: path.join(process.env.CAPTURAS, 'chica-' + W + '.png') });
      const rz = await roza(p); ok(!rz.length, `${n} 2c · la roca nunca queda encima de un botón de la barra` + (rz.length ? ': ' + rz.join(', ') : ''));
      ok(a.titulo === 'Llamada con Alma' && !a.choca && !malas.length, `${n} 2c · antes del tema dice con quién hablas, y nada se corta, se encima ni queda bajo la isla negra` + (malas.length || a.choca ? ' ' + JSON.stringify([a].concat(malas)) : ''));
      await ctx.close();
    }
    /* 8 · Enviar nunca bajo la roca. Decisión 145 (docs/decisiones/145-enviar-siempre-a-la-vista-y-la-roca-en-su-lugar.md) */
    for (const [W, H, TEC, n] of [[390, 844, 508, 'iPhone'], [820, 1180, 700, 'iPad'], [844, 390, 0, 'iPhone acostado']]) {
      const { p, ctx } = await pagina(b, base, W, H);
      await p.locator('#sa-nav-root [data-a=chat]').first().click({ timeout: 4000 }); await p.waitForTimeout(1500);
      const enviar = () => p.evaluate((ANILLO) => {
        const e = [...document.querySelectorAll('#sa-nav-root .san-chat form .cv-env, #sa-nav-root .san-chat form .san-env')].find((x) => x.getBoundingClientRect().width), s = document.querySelector('#sa-nav-root .san-ov>.san-rock');
        if (!e || !s) return { sin: !e ? 'Enviar' : 'roca' };
        const r = e.getBoundingClientRect(), q = s.getBoundingClientRect(), c = { x: q.left + q.width / 2, y: q.top + q.height / 2 }, R = q.width / 2 * ANILLO;
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), nx = Math.max(r.left, Math.min(c.x, r.right)), ny = Math.max(r.top, Math.min(c.y, r.bottom));
        const cp = document.querySelector('#sa-nav-root .san-chat form .san-in'), lh = cp ? parseFloat(getComputedStyle(cp).lineHeight) || 20 : 20;
        return { arriba: !!(top && !top.closest('.san-rock, .san-send') && (top === e || e.contains(top) || (e.getAttribute('aria-disabled') === 'true' && top.closest('.cv-pil, .san-pil')))),
          toca: Math.hypot(c.x - nx, c.y - ny) < R, apagado: e.getAttribute('aria-disabled') === 'true', renglon: !cp || cp.value || cp.scrollHeight <= lh * 1.5 + 24, top: top ? top.tagName + '.' + top.className : '' };
      }, ANILLO);
      const campo = p.locator('#sa-nav-root .san-chat form .san-in');
      for (const [teclado, alto] of [['sin teclado', H], ['con teclado', TEC]].filter((x) => x[1])) {
        await p.setViewportSize({ width: W, height: alto }); await p.waitForTimeout(900);
        for (const [cn, t] of [['vacío', ''], ['con texto', 'Hola Alma, ¿qué hay hoy?']]) {
          await campo.fill(t); await campo.dispatchEvent('input'); await p.waitForTimeout(900);
          const v = await enviar(), bien = !v.sin && v.arriba && !v.toca && v.apagado === !t && v.renglon && !(v.roza = await roza(p)).length;
          ok(bien, `${n} 8 · cuadro ${cn}, ${teclado}: Enviar se ve${t ? '' : ' (apagado)'}, la roca no lo tapa${t ? '' : ' y «Mensaje…» va en un renglón'}` + (bien ? '' : ' (' + JSON.stringify(v) + ')'));
        }
      }
      ok(!p._errores.length, `${n} 8 · sin errores en la página` + (p._errores.length ? ': ' + p._errores[0] : ''));
      await ctx.close();
    }
  } finally { await b.close(); s.close(); }
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + (e && e.message || e)); process.exit(1); });
