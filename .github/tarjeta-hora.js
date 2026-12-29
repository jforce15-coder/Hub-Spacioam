/* LA TARJETA DE LA HORA (Juan, 11-dic-2026, banco «Tarjeta de la hora»: «la versión día durante el día y durante la noche
   la versión noche… todo lo demás como B, una fila, píldora delgada con todo. Todo lo que está ahí debería ser cliqueable y
   cuando se seleccione alguno, nos muestre información sobre el clima o la hora»). Arriba al centro del inicio (#tb-hora);
   la arma y la llena js/alma-tablero.js («La Tarjeta de la hora»); su CSS vive en alma/inicio.html.
   Sin navegador (corre en cada PR):
   1. Una fila de botones: cuatro <button type="button"> (valencia · fecha · guate · clima) dentro de .th, que es flex sin
      saltar de renglón (flex-wrap: nowrap y white-space: nowrap). Cada botón abre su detalle (thAbrir) y thDetalle sabe
      pintar los cuatro; el detalle es otra píldora delgada de una fila (no llega a la roca).
   4. La barra de arriba (T8 del Menú único): ver el paso 4 abajo.
   2. Día y noche sin depender del ancho: el vidrio es el de la barra de abajo (--vid-*, la fase del día: Decisión 035) y la
      letra, los tokens del Tablero (--tbo-*), que cambian con
      html[data-tbo-estilo] (estiloAhora: la hora, nunca el ancho); la tarjeta pone la hoja del Tablero antes de pintarse
      (hoja() en thArmar). Ninguna regla de #tb-hora va dentro de un @media de ancho o alto; el código de la tarjeta no mide
      la pantalla (ni innerWidth, el ancho de la página, visualViewport, matchMedia, cabe() ni T.tel). En pantalla grande solo la escala (--ini-k).
      Con dobles: a las 12:00 y a las 21:30 de Valencia, en 390 y en 1024 de ancho, el estilo es «b» de día y «a» de noche.
   3. Se aparta y no recibe el dedo con html.san-ocupada (visibility: hidden), como la barra; va encima de la capa de Alma
      (z-index 892).
   Con navegador (node .github/tarjeta-hora.js --navegador; necesita playwright): el inicio a 390 × 844 y a 1024 × 1366, de
   día y de noche, con el clima de la acción «tablero» (doble): los cuatro botones a la misma altura; el iPad igual al
   teléfono por 1,25; el vidrio de la tarjeta igual al de la barra de abajo y distinto de día y de noche (Decisión 035); tocar el clima abre el Pronóstico debajo, sin tocar la
   roca; tocar fuera lo cierra; con html.san-ocupada la tarjeta no se ve.
   node .github/tarjeta-hora.js [--navegador] */
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const INI = leer('alma/inicio.html'), TAB = leer('js/alma-tablero.js'), HORA = leer('js/sa-hora.js');
const CSS = INI.replace(/\/\*[\s\S]*?\*\//g, '');
const regla = (sel) => { const i = CSS.indexOf('\n  ' + sel + ' {'); return i < 0 ? '' : CSS.slice(i, CSS.indexOf('}', i)); };
const SEC = (() => { const a = TAB.indexOf('/* ── La Tarjeta de la hora'), b = TAB.indexOf('/* ── Los datos:', a); return a > 0 && b > a ? TAB.slice(a, b) : ''; })();

/* 1 · una fila de botones */
ok(!!SEC, '1 · js/alma-tablero.js tiene su sección «La Tarjeta de la hora»');
const ks = [...SEC.matchAll(/<button type="button" class="th-p[^"]*" data-th="([a-z]+)"/g)].map((m) => m[1]);
ok(ks.join() === 'valencia,fecha,guate,clima' && /<div class="th" role="group"/.test(SEC), '1 · cuatro botones en la píldora .th: ' + ks.join(' · '));
const th = regla('#tb-hora .th');
ok(/display: flex;/.test(th) && /flex-wrap: nowrap;/.test(th) && /white-space: nowrap;/.test(th), '1 · .th es una sola fila (flex, nowrap)');
ok(/querySelectorAll\("\[data-th\]"\)[\s\S]{0,200}addEventListener\("click"[\s\S]{0,400}thAbrir\(/.test(SEC), '1 · cada pieza es un botón que abre su detalle (thAbrir)');
ok(['valencia', 'guate', 'fecha', 'clima'].every((k) => new RegExp('k === "' + k + '"').test(SEC)), '1 · thDetalle pinta el detalle de las cuatro piezas');
const det = regla('#tb-hora .th-det'), dl = regla('#tb-hora .th-dl');
ok(/height: 50px;/.test(det) && /flex-wrap: nowrap;/.test(dl) && /overflow-x: auto;/.test(dl), '1 · el detalle es otra píldora delgada de una fila (50 px; si no cabe, se desliza de lado)');
ok(/d\.addEventListener\("pointerdown"[^\n]*thAbrir\(""\); thCrecer\(false\)/.test(SEC) && /e\.key === "Escape"\) \{ thAbrir\(""\); thCrecer\(false\)/.test(SEC), '1 · tocar fuera o Esc cierra el detalle y achica la barra');

/* 2 · día y noche, nunca el ancho */
ok(/function thArmar\(\) \{[\s\S]{0,200}hoja\(\);/.test(SEC) && /:root\[data-tbo-estilo=a\]\{--tbo-tx:[^}]*--tbo-card:rgba\(30,27,27/.test(TAB),
  '2 · la tarjeta pone la hoja del Tablero (hoja()) y sus tokens --tbo-* cambian con html[data-tbo-estilo] (noche: vidrio oscuro)');
/* 4 · la barra de arriba (T8 del Menú único, Juan 11-dic-2026): UNA barra de vidrio con los botones redondos dentro y la hora
   al centro, sin vidrio propio en la tarjeta (vidrio solo en lo que se ve una vez); compacta o en una línea por el papel del
   aparato y la orientación (arribaForma), nunca por el ancho; el saludo dura arribaSaludoMs() y se vuelve la hora. */
const arr = regla('.ini-arriba');
ok(/background: var\(--vid-barra\)/.test(arr) && /backdrop-filter: var\(--vid-filtro\)/.test(arr) && /var\(--vid-luz\), var\(--vid-sombra\)/.test(arr),
  '2 · la barra de arriba (.ini-arriba) lleva el vidrio de la barra de abajo (--vid-barra, --vid-filtro, --vid-luz, --vid-sombra: Decisión 035)');
ok(/background: none;/.test(th) && /backdrop-filter: none;/.test(th) && /color: var\(--tbo-tx/.test(th), '2 · la tarjeta va dentro de la barra sin vidrio propio (background: none) y su letra es la del Tablero (--tbo-tx)');
ok(/<div class="ini-arriba" id="ini-arriba"[^>]*><\/div>\n<div class="hola" id="hola"[^>]*><\/div>\n<div id="tb-hora"/.test(INI), '4 · el vidrio de la barra va antes que el saludo, la hora y los botones (los botones quedan encima)');
ok(/:is\(#b-arch, #b-notas, #b-ajustes\) \{ background: var\(--vid-tono\); -webkit-backdrop-filter: none; backdrop-filter: none;/.test(CSS), '4 · Archivos, Notas y Ajustes van dentro del vidrio sin vidrio propio');
const forma = (/\n  function arribaForma\(papel, W, H\) \{[^\n]*\}/.exec(INI) || [''])[0];
let fo = null; try { fo = vm.runInNewContext(forma + '; arribaForma'); } catch (e) {}
ok(!!fo && fo('calle', 390, 844) === 'compacta' && fo('calle', 844, 390) === 'linea' && fo('casa', 820, 1180) === 'linea' && fo('casa', 1180, 820) === 'linea' && !/userAgent|matchMedia|>=\s*\d/.test(forma),
  '4 · arribaForma(papel, W, H): el teléfono de pie compacta; acostado o en casa (el iPad y la computadora), en una línea; nunca por el ancho');
ok(/html\[data-arriba="compacta"\]:not\(\.arriba-crece\) #tb-hora :is\(\[data-th="guate"\], \[data-th="clima"\]/.test(CSS) && /function thCrecer\(si\)/.test(SEC),
  '4 · compacta: la hora y la fecha; al tocar crece (thCrecer, html.arriba-crece) y muestra Guatemala y el clima');
ok(/function arribaSaludoMs\(\) \{ return \d+; \}/.test(INI) && /holaT = setTimeout\(holaSale, arribaSaludoMs\(\)\)/.test(INI) && /\$\("hola"\)\.addEventListener\("click", holaSale\)/.test(INI),
  '4 · el saludo dura arribaSaludoMs() (una función: se iza, conVoz la usa antes) y tocarlo lo salta');
ok(/\.hola\.on ~ #tb-hora \.th \{ transform: scale\(/.test(CSS) && /prefers-reduced-motion: reduce\) \{ html \.hola, html \.hola\.sale, #tb-hora \.th, \.ini-arriba \{ transition: opacity/.test(CSS),
  '4 · el saludo se vuelve la hora con el resorte; con «reducir movimiento», solo un fundido');
const medias = [...CSS.matchAll(/@media([^{]*)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g)].filter((m) => /(width|height)/.test(m[1]) && /#tb-hora/.test(m[2]));
ok(!medias.length, '2 · ninguna regla de #tb-hora va dentro de un @media de ancho o alto' + (medias.length ? ': @media' + medias[0][1] : ''));
ok(!/innerWidth|innerHeight|documentElement\.clientWidth|visualViewport|matchMedia|cabe\(\)|T\.tel\b/.test(SEC), '2 · el código de la tarjeta no mide la pantalla (ni innerWidth, el ancho de la página, visualViewport, matchMedia, cabe() ni T.tel)');
ok(/transform: scale\(var\(--ini-k\)\)/.test(regla('#tb-hora .th-caja')), '2 · en pantalla grande solo la escala (--ini-k)');
function caja(W, ms) {
  const attrs = {};
  const nodo = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute(k, v) { this.attrs && (this.attrs[k] = v); }, getAttribute: () => null,
    removeAttribute() {}, addEventListener() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], innerHTML: '', textContent: '' });
  const html = nodo(); html.attrs = attrs; html.getAttribute = (k) => attrs[k] || null; html.clientWidth = W;
  const hora = nodo();
  const document = { documentElement: html, readyState: 'complete', currentScript: { src: 'https://hub.spacioam.com/js/alma-tablero.js?v=x' }, hidden: false,
    getElementById: (i) => (i === 'tb-hora' ? hora : null), querySelector: () => null, querySelectorAll: () => [], createElement: nodo, head: nodo(), body: nodo(), addEventListener() {} };
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(ms); } static now() { return ms; } }
  const dia = (h, m) => new D(Date.UTC(2026, 11, 11, h, m));   // Valencia en diciembre: UTC+1
  const window = { document, innerWidth: W, innerHeight: 844, matchMedia: () => ({ matches: false }), addEventListener() {}, requestAnimationFrame: () => 1,
    AlmaFondo: { amanecer: () => dia(7, 11), puesta: () => dia(16, 44) } };
  const ctx = { window, document, localStorage: { getItem: () => null, setItem() {} }, setTimeout: (f, t) => { if (!t) f(); return 0; }, clearTimeout() {}, setInterval() { return 0; },
    requestAnimationFrame: () => 1, getComputedStyle: () => ({ opacity: '1', getPropertyValue: () => '' }), console, Intl, Date: D, Math, JSON, String, Number, Object, Array, RegExp, Promise, isFinite, parseInt };
  window.window = window; vm.createContext(ctx);
  vm.runInContext(HORA, ctx); window.SAHora = ctx.window.SAHora || ctx.SAHora;
  vm.runInContext(TAB, ctx);
  return { estilo: attrs['data-tbo-estilo'], hora };
}
for (const W of [390, 1024]) {
  const d = caja(W, Date.UTC(2026, 11, 11, 11, 0)), n = caja(W, Date.UTC(2026, 11, 11, 20, 30));
  ok(d.estilo === 'b' && n.estilo === 'a', `2 · ${W} de ancho: de día vidrio claro (b), de noche oscuro (a): ${d.estilo} · ${n.estilo}`);
}

/* 3 · se aparta con la roca ocupada */
const oculta = (/\.hola\.on ~ #tb-hora,[\s\S]*?\{([^}]*)\}/.exec(CSS) || ['', ''])[1], listaOc = (/\.hola\.on ~ #tb-hora,[\s\S]*?\{/.exec(CSS) || [''])[0];
ok(/html\.san-ocupada #tb-hora/.test(listaOc) && /\.tbo-on/.test(listaOc) && /visibility: hidden/.test(oculta) && /opacity: 0/.test(oculta),
  '3 · con html.san-ocupada (y el Tablero abierto) la tarjeta se va y no recibe el dedo (visibility: hidden)');
ok(/z-index: 892;/.test(regla('#tb-hora')) && /pointer-events: none;/.test(regla('#tb-hora')) && /pointer-events: auto;/.test(th), '3 · encima de la capa de Alma (892, como la barra); solo la píldora recibe el dedo');

if (!process.argv.includes('--navegador')) { console.log('(la parte con navegador: node .github/tarjeta-hora.js --navegador)'); process.exit(fallo); }

/* ── Con navegador ── */
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('::error::falta playwright (npm i playwright; npx playwright install chromium)'); process.exit(1); }
  const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
  const s = http.createServer((q, r) => {
    const f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((l) => s.listen(0, '127.0.0.1', l));
  const base = 'http://127.0.0.1:' + s.address().port + '/';
  const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
  const browser = await chromium.launch(), medidas = {};
  for (const vp of [{ width: 390, height: 844 }, { width: 1024, height: 1366 }]) for (const [luz, t] of [['día', '2026-12-11T12:00:00+01:00'], ['noche', '2026-12-11T21:30:00+01:00']]) {
    const n = vp.width + ' × ' + vp.height + ', ' + luz;
    const ipad = vp.width > 700, ua = ipad ? 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined;   // el iPad: papel casa
    const ctx = await browser.newContext({ viewport: vp, hasTouch: true, locale: 'es-GT', timezoneId: 'Europe/Madrid', serviceWorkers: 'block', userAgent: ua });
    const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.parse(t) + 864e5 })).toString('base64url') + '.firma-de-prueba';
    await ctx.addInitScript((x) => { try { localStorage.setItem('sa_auth', x); } catch (e) {} }, ses);
    const CLIMA = { ciudad: 'Valencia', temp: 17, cielo: 'Despejado', icono: 'sol', dia: luz === 'día' ? 1 : 0, max: 19, min: 9, lluvia: 10, horas: [[15, 18], [18, 16], [21, 13]], amanece: 490, anochece: 1043 };
    await ctx.route('**/*', (route) => {
      const q = route.request(), u = q.url();
      if (/script\.google(usercontent)?\.com/.test(u)) {
        let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
        const r = b.action === 'verify' ? { ok: true, profile: PERFIL } : b.action === 'tablero' ? { ok: true, v: 'x', principal: true, clima: CLIMA, spacio: null, casa: null, musica: null } : { ok: true, prueba: true };
        return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(r) });
      }
      if (q.method() !== 'GET' && q.method() !== 'HEAD') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      if (!u.startsWith(base) && !/fonts\.(googleapis|gstatic)\.com/.test(u)) return route.abort();
      return route.continue();
    });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.clock.install({ time: new Date(t) });
    await p.goto(base + 'alma/inicio.html'); await p.clock.runFor(12000);
    const m = await p.evaluate(() => {
      const bs = [...document.querySelectorAll('#tb-hora [data-th]')].filter((b) => !b.hidden && b.getBoundingClientRect().width > 0).map((b) => { const r = b.getBoundingClientRect(); return { k: b.getAttribute('data-th'), cy: r.top + r.height / 2, w: r.width }; });
      const th = document.querySelector('#tb-hora .th'), r = th ? th.getBoundingClientRect() : null;
      const ar = document.getElementById('ini-arriba');
      return { bs, w: r ? r.width : 0, top: r ? r.top : 0, fondo: ar ? getComputedStyle(ar).backgroundColor : '', forma: document.documentElement.getAttribute('data-arriba'), barra: (document.getElementById('tb-apps') ? getComputedStyle(document.getElementById('tb-apps')).backgroundColor : ''), op: getComputedStyle(document.getElementById('tb-hora')).opacity, estilo: document.documentElement.getAttribute('data-tbo-estilo') };
    });
    medidas[n] = m;
    /* el teléfono de pie: compacta (la hora y la fecha; tocarla la hace crecer); el iPad (papel casa) en una línea */
    if (m.forma === 'compacta') {
      ok(m.bs.length === 2 && Math.abs(m.bs[0].cy - m.bs[1].cy) < 1 && +m.op > .9, `${n} · compacta: la hora y la fecha en una fila (${m.bs.map((b) => b.k).join(' · ')})`);
      await p.click('#tb-hora [data-th="valencia"]'); await p.clock.runFor(700); await p.waitForTimeout(700);
      const cr = await p.evaluate(() => ({ crece: document.documentElement.classList.contains('arriba-crece'), ks: [...document.querySelectorAll('#tb-hora [data-th]')].filter((b) => !b.hidden && b.getBoundingClientRect().width > 0).map((b) => b.getAttribute('data-th')), alto: document.getElementById('ini-arriba').getBoundingClientRect().height }));
      ok(cr.crece && cr.ks.length === 4 && cr.alto > 80, `${n} · tocar la hora hace crecer la barra (${Math.round(cr.alto)} px) y muestra Guatemala y el clima (${cr.ks.join(' · ')})`);
    } else {
      const fila = m.bs.length === 4 && m.bs.every((b) => Math.abs(b.cy - m.bs[0].cy) < 1);
      ok(fila && +m.op > .9, `${n} · en una línea: la tarjeta con sus 4 botones en una fila (${m.bs.map((b) => b.k).join(' · ')})`);
    }
    ok(m.estilo === (luz === 'día' ? 'b' : 'a'), `${n} · el estilo del momento: ${m.estilo}`);
    await p.click('#tb-hora [data-th="clima"]'); await p.clock.runFor(600);
    const ab = await p.evaluate(() => {
      const d = document.querySelector('#tb-hora .th-det'), r = d.getBoundingClientRect(), roca = document.elementsFromPoint(innerWidth / 2, r.bottom + 2).some((e) => e.closest && e.closest('#sa-nav-root'));
      return { ve: !d.hidden && getComputedStyle(d).opacity > .9, txt: d.textContent, alto: r.height, abajo: r.bottom, exp: document.querySelector('#tb-hora [data-th="clima"]').getAttribute('aria-expanded') };
    });
    ok(ab.ve && ab.exp === 'true' && /17°/.test(ab.txt) && /máx\. 19°/.test(ab.txt) && ab.alto <= 51 * (vp.width > 700 ? 1.25 : 1), `${n} · tocar el clima abre el Pronóstico debajo, en una píldora delgada (${Math.round(ab.alto)} px): «${ab.txt.slice(0, 50)}»`);
    await p.mouse.click(vp.width / 2, vp.height - 200); await p.clock.runFor(400);
    let cerrado = false; // al detalle se lo traga su pieza (SAMov.traga, ds/movimiento.md regla 13): esa animación corre con el reloj real y se espera hasta 3 s
    for (let i = 0; i < 30 && !cerrado; i++) { cerrado = await p.evaluate(() => document.querySelector('#tb-hora .th-det').hidden); if (!cerrado) await p.waitForTimeout(100); }
    ok(cerrado && await p.evaluate(() => !document.querySelector('#tb-hora .th-det').getAnimations().length), `${n} · tocar fuera lo cierra (se lo traga su pieza y no queda nada puesto)`);
    await p.evaluate(() => document.documentElement.classList.add('san-ocupada')); await p.clock.runFor(1200);
    let oculta = false; // la transición de CSS corre con el reloj real: se espera hasta 3 s
    for (let k = 0; k < 15 && !oculta; k++) { oculta = await p.evaluate(() => getComputedStyle(document.getElementById('tb-hora')).visibility === 'hidden'); if (!oculta) await new Promise((r) => setTimeout(r, 200)); }
    ok(oculta, `${n} · con html.san-ocupada la tarjeta no se ve ni recibe el dedo`);
    ok(!errs.length, `${n} · sin errores de la página` + (errs.length ? ': ' + errs[0] : ''));
    await ctx.close();
  }
  const t = medidas['390 × 844, día'], i = medidas['1024 × 1366, día'];
  ok(t && i && i.w > t.w * 1.25, `la tarjeta del iPad (en una línea) es la del teléfono más grande y con Guatemala y el clima (${Math.round(t.w)} → ${Math.round(i.w)} px)`);
  const luzDe = (c) => { const v = (c.match(/[\d.]+/g) || []).map(Number); return v.length >= 3 ? (v[0] + v[1] + v[2]) / 3 : 0; };
  /* Decisión 035: el vidrio es claro en todas las fases (lo oscuro de la noche es el cielo) y es el mismo arriba y abajo */
  const nn = medidas['390 × 844, noche'];
  ok(t.fondo === t.barra && nn.fondo === nn.barra, `arriba y abajo el mismo vidrio, de día (${t.fondo}) y de noche (${nn.fondo})`);
  ok(t.fondo !== nn.fondo, `el vidrio cambia con la fase: de día ${t.fondo}, de noche ${nn.fondo}`);
  await browser.close(); s.close(); process.exit(fallo);
})();
