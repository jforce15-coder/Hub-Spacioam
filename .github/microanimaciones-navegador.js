/* LAS MICROANIMACIONES · la parte con navegador (Juan, 28-dic-2026: «Tenemos que implementar estos en diferentes partes del
   app de Alma. Donde corresponda»; ds/movimiento.md, reglas 9 a 14). La parte sin navegador es .github/microanimaciones.js y
   corre en cada PR; esta abre un navegador y tarda, así que no frena el PR (CLAUDE.md §6): se corre a mano.
   Arma una página chica con las piezas de verdad (ds/movimiento.css y ds/movimiento.js) y, en el iPhone (390 × 844) y el
   iPad (820 × 1180), comprueba en cada una:
   · el texto del elemento es el nuevo desde el primer momento y al terminar queda solo (sin letras ni sobras sueltas);
   · mientras se mueve, solo cambian transform y opacity (se leen los cuadros clave de cada animación que corre);
   · el interruptor apretado se estira y se aplasta sin mover su orilla; la tarjeta que se traga el botón va en arco y
     llama a listo(); la casilla termina llena y con su palomita; dentro de un padre agrandado (el iPad) las letras salen
     de donde estaban;
   · con «reducir movimiento», nada se anima y todo queda igual de hecho.
   Con --capturas <carpeta> guarda los cuadros cada 100 ms de cada pieza (el tiempo de las animaciones se pone a mano,
   así cada cuadro es exacto); con --lento <n> (p. ej. 0.5) cada cuadro avanza 100 ms × n: cámara lenta.
   Uso:  node .github/microanimaciones-navegador.js [--capturas <carpeta>] [--lento 0.5]
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const R = path.join(__dirname, '..');
const ARG = process.argv.slice(2), FOTOS = ARG.includes('--capturas') ? ARG[ARG.indexOf('--capturas') + 1] : '', LENTO = ARG.includes('--lento') ? +ARG[ARG.indexOf('--lento') + 1] || 1 : 1;
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.otf': 'font/otf', '.woff2': 'font/woff2' };
const ICO_A = '<svg class="ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>';
const ICO_B = ICO_A.replace('<path d="M16 9a4 4 0 0 1 0 6"/>', '<path d="M16 9.5l5 5M21 9.5l-5 5"/>');
const BANCO = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/ds/tokens/motion.css"><link rel="stylesheet" href="/ds/movimiento.css">
<style>body{margin:0;padding:28px 20px;font:500 15px system-ui,sans-serif;color:#3E3F3F;background:#EFE9E4}section{margin:0 0 26px;min-height:54px;display:flex;align-items:center;gap:14px;position:relative}
h2{font:600 11px system-ui;letter-spacing:.12em;text-transform:uppercase;margin:0;width:92px;flex:none;color:#6F6867}
.bt{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;border:0;border-radius:22px;background:#3E3F3F;color:#fff;font:600 14px system-ui}
.ins{min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;background:#fff;color:#B3553E;font:700 11px/20px system-ui;text-align:center;display:inline-block}
#hora{font:600 15px system-ui}#panel{position:absolute;left:92px;right:0;top:56px;height:50px;border-radius:25px;background:#fff;box-shadow:0 12px 30px -18px rgba(0,0,0,.5);transform-origin:50% 0}
#grande{transform:scale(1.25);transform-origin:0 50%}#cas{font-size:20px;color:#3E3F3F}</style></head><body>
<section><h2>Aplasta</h2><label class="sa-interruptor"><input type="checkbox" id="int" aria-label="Interruptor"><span></span></label><button class="bt" id="pop">Ya está</button></section>
<section><h2>Texto</h2><button class="bt" id="tx">Copiar</button><span id="grande"><button class="bt" id="tx2">En silencio</button></span></section>
<section><h2>Ícono</h2><button class="bt" id="ic">${ICO_A}<span>Voz</span></button></section>
<section><h2>Odómetro</h2><b class="ins" id="n">9</b><span id="hora">5:59 p. m.</span></section>
<section style="margin-bottom:84px"><h2>Se lo traga</h2><button class="bt" id="b1">Hora</button><button class="bt" id="b2" style="margin-left:auto">Clima</button><div id="panel"></div></section>
<section><h2>Casilla</h2><span id="cas"></span><span id="cas-t">Avísame</span></section>
<script src="/ds/movimiento.js"></script></body></html>`;
function servir() {
  return new Promise((listo) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (u === '/banco.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(BANCO); }
      const f = path.join(R, u);
      if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('no existe'); }
      r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' }));
  });
}
/* lo que corre ahora: cuántas animaciones y qué propiedades tocan */
const corriendo = (p) => p.evaluate(() => {
  const props = new Set(); let n = 0;
  document.getAnimations().forEach((a) => {
    if (a.playState === 'finished' || a.playState === 'idle') return; n++;
    let ks = []; try { ks = a.effect.getKeyframes(); } catch (e) {}
    ks.forEach((k) => Object.keys(k).forEach((c) => { if (!/^(offset|computedOffset|easing|composite)$/.test(c)) props.add(c); }));
  });
  return { n, props: [...props].sort() };
});
/* congela las animaciones y pone su tiempo a mano (ms): cada cuadro es exacto */
const enTiempo = (p, ms) => p.evaluate((ms) => { document.getAnimations().forEach((a) => { try { const fin = a.effect.getComputedTiming().endTime; a.pause(); a.currentTime = isFinite(fin) ? Math.min(ms, fin - 1) : ms; } catch (e) {} }); }, ms);   /* nunca más allá de su final: sigue viva hasta terminar() */
/* las termina, deja pasar un cuadro de verdad (ahí salen sus avisos de «terminó») y adelanta el reloj de los temporizadores */
const terminar = async (p) => { await p.evaluate(() => document.getAnimations().forEach((a) => { try { if (a.effect && a.effect.getComputedTiming().iterations !== Infinity) a.finish(); } catch (e) {} })); await p.waitForTimeout(80); await p.clock.runFor(1500); await p.waitForTimeout(40); };
async function cuadros(p, nombre, sel, hasta) {
  if (!FOTOS) return;
  const el = await p.$(sel), c = await el.boundingBox(), clip = { x: Math.max(0, c.x - 12), y: Math.max(0, c.y - 30), width: c.width + 24, height: c.height + 60 };
  for (let t = 0, i = 0; t <= hasta; t += 100 * LENTO, i++) { await enTiempo(p, t); await p.screenshot({ path: path.join(FOTOS, nombre + '-' + String(i).padStart(2, '0') + '-' + Math.round(t) + 'ms.png'), clip }); }
}
const SOLO = (props) => props.every((c) => c === 'transform' || c === 'opacity');

async function probar(browser, base, W, H, nombre, quieto) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, locale: 'es-GT', reducedMotion: quieto ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
  await p.clock.install();
  await p.goto(base + 'banco.html', { waitUntil: 'load' });
  const T = nombre + (quieto ? ' · reducir movimiento' : ''), foto = (n) => (quieto ? 'quieto-' : '') + nombre + '-' + n;
  const todas = new Set(); const mira = async () => { const c = await corriendo(p); c.props.forEach((x) => todas.add(x)); return c; };

  /* 9 · aplastar y estirar: el interruptor apretado */
  const perilla = () => p.evaluate(() => { const s = document.querySelector('.sa-interruptor span'), c = s.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(s, '::after').transform); return { izq: 2 + 13.5 + m.e - 13.5 * m.a, der: 2 + 13.5 + m.e + 13.5 * m.a, a: m.a, d: m.d, ancho: c.width }; });
  const caja = await (await p.$('#int')).boundingBox();
  await p.mouse.move(caja.x + 10, caja.y + 10); await p.mouse.down(); await p.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  const ap = await perilla();
  if (quieto) ok(Math.abs(ap.a - 1) < .001 && Math.abs(ap.d - 1) < .001, T + ' · el interruptor apretado no se deforma');
  else ok(ap.a > 1.1 && ap.d < .95 && Math.abs(ap.izq - 2) < .6, T + ' · el interruptor apretado se estira (' + ap.a.toFixed(2) + ') y se aplasta (' + ap.d.toFixed(2) + ') con su orilla quieta (' + ap.izq.toFixed(1) + ' px)');
  if (FOTOS) await p.screenshot({ path: path.join(FOTOS, foto('interruptor-apretado.png')), clip: { x: caja.x - 12, y: caja.y - 12, width: caja.width + 24, height: caja.height + 24 } });
  await p.mouse.up(); await p.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  const su = await perilla();
  ok(await p.$eval('#int', (e) => e.checked) && Math.abs(su.der - 49) < .6 && Math.abs(su.a - 1) < .001, T + ' · al soltar queda encendido, entero y en su orilla derecha');
  await p.evaluate(() => SAMov.pop(document.getElementById('pop'))); await mira(); await cuadros(p, foto('pop'), '#pop', 300); await terminar(p);

  /* 10 · el texto que se transforma */
  const antesTx = await p.$eval('#tx', (e) => { const r = document.createRange(); r.setStart(e.firstChild, 0); r.setEnd(e.firstChild, 1); return r.getBoundingClientRect().left; });
  const tx = await p.evaluate(() => { const e = document.getElementById('tx'); SAMov.texto(e, 'Copiado'); const l = e.querySelector('sa-l'); return { texto: e.textContent, x: l ? l.getBoundingClientRect().left : null }; });
  const cTx = await mira();
  ok(tx.texto === 'Copiado', T + ' · el texto ya dice «Copiado» desde el primer momento');
  if (quieto) ok(cTx.n === 0 && tx.x === null, T + ' · el texto cambia sin animar');
  else {
    await enTiempo(p, 0); const x0 = await p.$eval('#tx sa-l', (l) => l.getBoundingClientRect().left);
    ok(cTx.n > 0 && Math.abs(x0 - antesTx) < 1, T + ' · la «C» que se queda sale de donde estaba (' + (x0 - antesTx).toFixed(2) + ' px) y hay ' + cTx.n + ' animaciones');
    await enTiempo(p, 259);
    const junto = await p.$eval('#tx', (e) => { const l = e.querySelectorAll('sa-l'), r = document.createRange(), m = document.createElement('button'); m.className = e.className; m.textContent = 'Copiado'; m.style.cssText = 'position:absolute;visibility:hidden'; document.body.appendChild(m); r.selectNodeContents(m.firstChild); const w = r.getBoundingClientRect().width; m.remove(); return { letras: l[l.length - 1].getBoundingClientRect().right - l[0].getBoundingClientRect().left, texto: w }; });
    ok(Math.abs(junto.letras - junto.texto) < 1.5, T + ' · en un botón flex con hueco, las letras miden lo mismo que el texto solo (' + junto.letras.toFixed(1) + ' y ' + junto.texto.toFixed(1) + ' px): al terminar nada se corre');
  }
  await cuadros(p, foto('texto'), '#tx', 400); await terminar(p);
  ok(await p.$eval('#tx', (e) => e.childNodes.length === 1 && e.firstChild.nodeType === 3 && e.textContent === 'Copiado'), T + ' · al terminar queda el texto solo');
  /* dentro de un padre agrandado (--ini-k del iPad): las letras salen de donde estaban */
  const antes2 = await p.$eval('#tx2', (e) => { const r = document.createRange(), t = e.firstChild, i = t.data.indexOf('o'); r.setStart(t, i); r.setEnd(t, i + 1); return r.getBoundingClientRect().left; });
  await p.evaluate(() => SAMov.texto(document.getElementById('tx2'), 'Con voz')); await mira();
  if (!quieto) {
    await enTiempo(p, 0);
    const o = await p.$eval('#tx2', (e) => { const P = SAMov.letras('En silencio', 'Con voz'), q = P.quedan.find((x) => 'En silencio'.charAt(x[0]) === 'o'); return q ? e.querySelectorAll('sa-l')[q[1]].getBoundingClientRect().left : null; });
    ok(o !== null && Math.abs(o - antes2) < 1.5, T + ' · en un padre agrandado 1,25, la «o» sale de donde estaba (' + (o - antes2).toFixed(2) + ' px)');
  }
  await cuadros(p, foto('texto-agrandado'), '#grande', 400); await terminar(p);
  ok(await p.$eval('#tx2', (e) => e.textContent === 'Con voz' && e.children.length === 0), T + ' · «En silencio» quedó en «Con voz», sin sobras');

  /* 11 · el cambio de ícono */
  const ic = await p.evaluate((h) => { const b = document.getElementById('ic'), v = b.querySelector('svg'), n = SAMov.icono(v, h); return { hijos: b.querySelectorAll(':scope > svg').length, primero: b.firstElementChild === n, lugar: (() => { const c = (e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }; return Math.abs(c(n) - c(v)) < .5; })() }; }, ICO_B);
  const cIc = await mira();
  if (quieto) ok(ic.hijos === 1 && ic.primero && cIc.n === 0, T + ' · el ícono cambia sin animar');
  else ok(ic.hijos === 2 && ic.primero && ic.lugar && cIc.n === 2, T + ' · el ícono nuevo toma su lugar y el de antes se funde encima, sin ocupar lugar');
  await cuadros(p, foto('icono'), '#ic', 300); await terminar(p);
  const icF = await p.$eval('#ic', (b) => ({ n: b.querySelectorAll('svg').length, sobra: !!b.querySelector('.sa-ic-f'), nuevo: /M16 9\.5l5 5/.test(b.innerHTML) }));
  ok(icF.n === 1 && !icF.sobra && icF.nuevo, T + ' · al terminar queda un solo ícono, el nuevo (' + JSON.stringify(icF) + ')');

  /* 12 · el odómetro */
  const od = await p.evaluate(() => { const n = document.getElementById('n'), h = document.getElementById('hora'); SAMov.odometro(n, '10'); SAMov.odometro(h, '6:00 p. m.'); return { n: n.textContent, h: h.textContent, cols: h.querySelectorAll('sa-c').length, fijo: h.firstChild && h.firstChild.lastChild && h.firstChild.lastChild.nodeType === 3 ? h.firstChild.lastChild.data : '', hijos: h.childNodes.length }; });
  const cOd = await mira();
  ok(od.n === '10' && od.h === '6:00 p. m.', T + ' · el número y la hora ya dicen lo nuevo desde el primer momento');
  if (quieto) ok(od.cols === 0 && cOd.n === 0, T + ' · el odómetro cambia sin rodar');
  else ok(od.cols === 3 && od.hijos === 1 && od.fijo === ' p. m.' && cOd.n > 0, T + ' · en «5:59 → 6:00» ruedan solo los 3 dígitos que cambiaron; «p. m.» no se mueve');
  await cuadros(p, foto('odometro'), '#hora', 500); await terminar(p);
  await p.evaluate(() => SAMov.odometro(document.getElementById('n'), '8')); await mira(); await cuadros(p, foto('odometro-baja'), '#n', 500); await terminar(p);
  ok(await p.$eval('#n', (e) => e.textContent === '8' && e.children.length === 0) && await p.$eval('#hora', (e) => e.textContent === '6:00 p. m.' && e.children.length === 0), T + ' · al terminar quedan el número y la hora solos');

  /* 13 · se lo traga su botón, en arco */
  const tr = await p.evaluate(() => {
    const pa = document.getElementById('panel'), b = document.getElementById('b2'); window._listo = 0;
    const c = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
    const de = c(pa), a = c(b); SAMov.traga(pa, b, () => { window._listo++; pa.hidden = true; });
    return { de, a, listo: window._listo };
  });
  const cTr = await mira();
  if (quieto) ok(tr.listo === 1 && cTr.n === 0, T + ' · la tarjeta se cierra en el acto (listo() sin animar)');
  else {
    await enTiempo(p, 150);
    const m = await p.evaluate(() => { const r = document.getElementById('panel').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });
    /* qué tan lejos queda el centro de la línea recta entre la tarjeta y el botón */
    const vx = tr.a.x - tr.de.x, vy = tr.a.y - tr.de.y, lejos = Math.abs(vx * (m.y - tr.de.y) - vy * (m.x - tr.de.x)) / Math.hypot(vx, vy);
    ok(tr.listo === 0 && lejos > 6 && m.w < tr.de.w * .8, T + ' · a la mitad va en arco (a ' + lejos.toFixed(1) + ' px de la línea recta) y ya se angostó (' + Math.round(m.w) + ' de ' + Math.round(tr.de.w) + ' px)');
    await enTiempo(p, 299);
    const f = await p.evaluate(() => { const r = document.getElementById('panel').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    ok(Math.hypot(f.x - tr.a.x, f.y - tr.a.y) < 4, T + ' · termina dentro de su botón (a ' + Math.hypot(f.x - tr.a.x, f.y - tr.a.y).toFixed(1) + ' px de su centro)');
  }
  if (FOTOS && !quieto) { const s = await (await p.$('#b1')).boundingBox(); for (let t = 0, i = 0; t <= 300; t += 100 * LENTO, i++) { await enTiempo(p, Math.min(t, 299)); await p.screenshot({ path: path.join(FOTOS, foto('traga') + '-' + String(i).padStart(2, '0') + '-' + Math.round(t) + 'ms.png'), clip: { x: 0, y: s.y - 20, width: W, height: 150 } }); } }
  await terminar(p);
  ok(await p.evaluate(() => window._listo === 1 && document.getElementById('panel').hidden && !document.getElementById('panel').getAnimations().length), T + ' · al terminar, listo() se llamó una vez y no queda nada puesto');

  /* 14 · del anillo a la casilla */
  await p.evaluate(() => SAMov.casilla(document.getElementById('cas'), 'carga'));
  const cCa = await mira();
  ok(quieto ? cCa.n === 0 : cCa.n === 1, T + (quieto ? ' · cargando: el anillo quieto' : ' · cargando: solo gira el tramo del anillo'));
  if (FOTOS) { await enTiempo(p, 200); const s = await (await p.$('#cas')).boundingBox(); await p.screenshot({ path: path.join(FOTOS, foto('casilla-carga.png')), clip: { x: s.x - 12, y: s.y - 12, width: 150, height: s.height + 24 } }); }
  await p.evaluate(() => SAMov.casilla(document.getElementById('cas'), 'hecho')); await mira();
  await cuadros(p, foto('casilla'), '#cas', 500); await terminar(p);
  const ca = await p.evaluate(() => { const q = (s) => document.querySelector('#cas ' + s), r = (s) => q(s).getBoundingClientRect(); return { llena: +getComputedStyle(q('.sa-cas-llena')).opacity, p1: r('.sa-cas-p1').width, p2: r('.sa-cas-p2').width, caja: r('.sa-cas-llena').width, oculta: document.getElementById('cas').getAttribute('aria-hidden') }; });
  ok(ca.llena === 1 && ca.p1 > ca.caja * .15 && ca.p2 > ca.caja * .3 && ca.oculta === 'true', T + ' · hecho: la casilla llena y la palomita dibujada (dos trazos), fuera del lector de pantalla');

  ok(SOLO([...todas]), T + ' · todo lo que se movió cambió solo transform y opacity (' + ([...todas].join(', ') || 'nada') + ')');
  ok(!errores.length, T + ' · sin errores de la página' + (errores.length ? ': ' + errores[0] : ''));
  await ctx.close();
}

(async () => {
  if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
  const { s, base } = await servir(), browser = await chromium.launch();
  try {
    await probar(browser, base, 390, 844, 'iphone', false);
    await probar(browser, base, 820, 1180, 'ipad', false);
    await probar(browser, base, 390, 844, 'iphone', true);
  } finally { await browser.close(); s.close(); }
  console.log(fallo ? '\nLas microanimaciones fallan: revisa las líneas ::error.' : '\nOK: las microanimaciones se mueven bien en el iPhone y el iPad, y quietas con «reducir movimiento».' + (FOTOS ? ' Cuadros en ' + FOTOS : ''));
  process.exit(fallo);
})();
