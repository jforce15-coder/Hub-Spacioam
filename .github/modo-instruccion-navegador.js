/* El Modo instrucción en un navegador de verdad (Juan, 5-dic-2026: «Alma se transforma en el botón del micrófono… se le van
   los ojos, el ícono del micrófono aparece en la roca, la roca se mueve cada vez que el usuario habla, y luego de algún tiempo
   cambia al ícono del cuadrado… Tiene que ser silencio»). Sirve alma/inicio.html de este repo con el Hub simulado (nada sale a
   internet) y el micrófono falso de Chromium, y revisa:
     1. el ajuste llega del Hub (vozModo → instruccion) a la roca (SANav.modoVoz) y a Ajustes;
     2. en el navegador, despertar a Alma (SANav.alma) NO abre la llamada: suena el inicio de Alma, la roca pierde la cara y
        muestra el micrófono, pasa al cuadrado y se mueve con la voz; al terminar suena el fin, lo dicho va a «calle» con
        instruccion y sin audio, la respuesta sale en el aviso y la roca vuelve a su cara;
     3. en la app (con el puente), despertar a Alma le pide a la app que escuche (calle · ahora) y la app pinta la roca con e.instr;
     4. en Conversación todo sigue como hoy: SANav.alma abre la llamada de siempre.
   Necesita playwright. La corren los bots al unir (bots-prueba.yml) y a mano: node .github/modo-instruccion-navegador.js */
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + ' (Modo instrucción: js/sa-nav.js almaInstruccion/rocaInstruccion y AlmaInstruccion en alma/inicio.html)'); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
const WAV = fs.readFileSync(path.join(RAIZ, 'assets', 'alma', 'sonidos', 'alma-inicio.wav'));
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(l => srv.listen(0, '127.0.0.1', l)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const abrir = async (app, modo) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
    const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
    await ctx.addInitScript(([x, app]) => { try { localStorage.setItem('sa_auth', x); } catch (e) {} window.PUENTE = []; if (app) window.webkit = { messageHandlers: { alma: { postMessage: m => window.PUENTE.push(m) } } }; }, [ses, app]);
    const hub = [], sonidos = [];
    await ctx.route('**/*', route => {
      const q = route.request(), u = q.url(), m = q.method();
      if (/\/assets\/alma\/sonidos\//.test(u)) { sonidos.push(u.split('/').pop()); return route.fulfill({ status: 200, contentType: 'audio/wav', body: WAV }); }
      if (/script\.google(usercontent)?\.com/.test(u)) {
        let bd = {}; try { bd = JSON.parse(q.postData() || '{}'); } catch (e) {} hub.push(bd);
        const R = { verify: { ok: true, profile: PERFIL }, vozModo: { ok: true, modo }, vozModoGuardar: { ok: true, modo: bd.modo }, dictar: { ok: true, texto: 'anota comprar pan' },
          calle: { ok: true, hablar: 'Listo, anotado.', conversar: false, instruccion: !!bd.instruccion } };
        return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(R[bd.action] || { ok: true }) });
      }
      if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS') return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
      return u.startsWith(base) ? route.continue() : route.abort();
    });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => { if (!/serviceWorker/.test(e.message)) p.errs.push(e.message); });
    await p.goto(base + 'alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(3500);
    /* un proveedor de voz de prueba: si se abre la llamada, se nota (LLAMO) */
    await p.evaluate(() => { window.LLAMO = 0; SANav.update({ alma: { prepare: function () {}, start: function () { window.LLAMO++; return new Promise(function () {}); } } }); });
    return { ctx, p, hub, sonidos };
  };
  const cara = p => p.evaluate(() => { const r = document.documentElement, mi = document.querySelector('.san-st-spark>.san-mi'), lg = document.querySelector('.san-st-spark>.san-lg');
    return { instr: r.classList.contains('san-instr'), para: r.classList.contains('san-instr-para'), mi: mi ? +getComputedStyle(mi).opacity : -1, lg: lg ? +getComputedStyle(lg).opacity : -1 }; });

  /* 1 y 2 · En el navegador, Modo instrucción */
  let { ctx, p, hub, sonidos } = await abrir(false, 'instruccion');
  ok(await p.evaluate(() => SANav.modoVoz()) === 'instruccion' && await p.$eval('#s-modo-voz', s => s.value) === 'instruccion', '1 · el modo llega del Hub a la roca y a Ajustes');
  await p.evaluate(() => SANav.alma()); await p.waitForTimeout(1300);
  let c = await cara(p), esc = new Set();
  for (let i = 0; i < 20; i++) { esc.add(await p.evaluate(() => { const x = document.querySelector('.san-ov .san-rock'); return x ? (x.style.transform.match(/rotate\(/g) || []).length : 0; })); await p.waitForTimeout(60); }
  ok(await p.evaluate(() => window.LLAMO) === 0, '2 · despertar a Alma no abre la llamada');
  ok(sonidos.indexOf('alma-inicio.wav') >= 0, '2 · suena el inicio de Alma (' + sonidos.join(', ') + ')');
  ok(c.instr && c.para && c.mi > 0.9 && c.lg < 0.1, '2 · la roca pierde la cara y muestra el cuadrado de detener (' + JSON.stringify(c) + ')');
  ok([...esc].some(n => n >= 4), '2 · la roca se mueve con la voz: la gelatina de la llamada (bamboleo) está en su transform');
  await p.evaluate(() => SANav.alma()); await p.waitForTimeout(2500);   // tocarla otra vez = el cuadrado: termina
  const calle = hub.find(x => x.action === 'calle');
  ok(sonidos.indexOf('alma-fin.wav') >= 0, '2 · al terminar suena el fin de Alma');
  ok(hub.some(x => x.action === 'dictar') && calle && calle.instruccion === true && calle.sin_audio === true && calle.texto === 'anota comprar pan', '2 · lo dicho pasa a texto y va a «calle» como instrucción, sin audio');
  ok(await p.evaluate(() => (document.getElementById('instr-aviso') || {}).textContent) === 'Listo, anotado.', '2 · la respuesta sale en el aviso');
  c = await cara(p); ok(!c.instr && !c.para, '2 · la roca vuelve a su cara');
  ok(await p.evaluate(() => window.LLAMO) === 0 && !p.errs.length, '2 · nunca se abrió la llamada y sin errores (' + p.errs.slice(0, 2).join(' · ') + ')');
  await p.screenshot({ path: path.join(require('os').tmpdir(), 'modo-instruccion-web.png') });
  await ctx.close();

  /* 3 · En la app: la escucha la app (Modo calle de una vez) y ella pinta la roca */
  ({ ctx, p, hub } = await abrir(true, 'instruccion'));
  ok(await p.evaluate(() => PUENTE.some(m => m.accion === 'modoVoz' && m.modo === 'instruccion')), '3 · la página le pasa el modo a la app (modoVoz)');
  await p.evaluate(() => SANav.alma()); await p.waitForTimeout(300);
  ok(await p.evaluate(() => PUENTE.some(m => m.accion === 'calle' && m.que === 'ahora') && window.LLAMO === 0), '3 · despertar a Alma le pide a la app que escuche (calle · ahora), sin llamada');
  await p.evaluate(() => AlmaCalle.evento({ fase: 'oyendo', ahora: true, instr: 'microfono' })); await p.waitForTimeout(500);
  c = await cara(p); ok(c.instr && !c.para && c.mi > 0.9, '3 · la app pinta el micrófono (e.instr)');
  await p.evaluate(() => AlmaCalle.evento({ fase: 'oyendo', ahora: true, instr: 'cuadrado' })); await p.waitForTimeout(500);
  c = await cara(p); ok(c.para, '3 · y luego el cuadrado');
  await p.evaluate(() => AlmaCalle.evento({ fase: 'quieta', ahora: true })); await p.waitForTimeout(300);
  c = await cara(p); ok(!c.instr, '3 · al terminar vuelve la cara');
  await ctx.close();

  /* 4 · En Conversación, lo de siempre */
  ({ ctx, p, hub } = await abrir(false, 'conversacion'));
  await p.evaluate(() => SANav.alma()); await p.waitForTimeout(600);
  ok(await p.evaluate(() => window.LLAMO) === 1 && !(await cara(p)).instr, '4 · en Conversación, despertar a Alma abre la llamada de siempre');
  await ctx.close();

  srv.close(); await b.close();
  if (fallo) process.exit(1);
  console.log('Modo instrucción en el navegador: OK.');
})();
