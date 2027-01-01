/* UN SOLO CHAT CON ALMA · la parte con navegador (Decisión 230 (docs/decisiones/230-un-solo-chat.md)). La parte sin navegador
   es .github/chat-unico.js y corre en cada PR; esta abre el inicio de Alma de verdad y no frena el PR: se corre a mano y la
   repiten los bots después de unir. Nada sale a internet y nadie real recibe nada. En un iPhone de 390×844 y un iPad de 820×1180:
   1. «Que se vean exactamente igual» (Juan, 28-dic-2026): los estilos YA CALCULADOS y el lugar de cada parte (fondo, cabeza,
      píldora, hilo, burbujas y sus dos adornos, cuadro, botones, la roca) son los mismos en voz y en texto. Solo se
      permite lo escrito en PUEDE. Y son los mismos nodos: no hay dos pantallas.
   2. El micrófono en texto empieza la voz ahí mismo; escribir en voz no cuelga ni cambia de pantalla.
   3. La caja con cada tipo: todo, texto, foto, video y documento; vista previa, quitar, mandar, y el error en claro.
   4. Alma lo pide hablando: sube la caja con su pregunta y solo eso; una contraseña, nunca.
   5. El teclado no tapa la caja; el borrador sigue tras recargar; reducir movimiento.
   6. Un tema de la lista de Chats se abre en esta misma pantalla y al cerrar vuelve el hilo de siempre.
   Uso:  node .github/chat-unico-navegador.js [iphone|ipad]
   Necesita playwright (npm i playwright; npx playwright install chromium). */
const fs = require('fs'), path = require('path'), http = require('http');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { try { ({ chromium } = require(path.join(__dirname, '..', 'pruebas', 'node_modules', 'playwright'))); } catch (e2) { console.log('::error::Falta playwright: npm i playwright && npx playwright install chromium'); process.exit(1); } }
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.otf': 'font/otf', '.woff2': 'font/woff2' };
const VIDEO = 'data:video/webm;base64,' + fs.readFileSync(path.join(__dirname, 'datos', 'video-de-prueba.webm')).toString('base64');   // 3 s de barras de color
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
const archivo = (u) => { let f = path.join(R, decodeURIComponent(u.split('?')[0])); if (!f.startsWith(R)) return ''; if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); return fs.existsSync(f) ? f : ''; };
const servir = () => new Promise((listo) => { const s = http.createServer((q, r) => { const f = archivo(q.url); if (!f) { r.writeHead(404); return r.end('no existe'); } r.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => listo({ s, base: 'http://127.0.0.1:' + s.address().port + '/' })); });
async function pagina(b, base, W, H, rm) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block', reducedMotion: rm ? 'reduce' : 'no-preference' });
  ctx.setDefaultTimeout(60000);
  const ses = Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + 864e5 })).toString('base64url') + '.firma-de-prueba';
  await ctx.addInitScript((s) => { try { localStorage.setItem('sa_auth', s); } catch (e) {} window.__nativa = []; window.webkit = { messageHandlers: { alma: { postMessage: (m) => { try { window.__nativa.push(typeof m === 'string' ? JSON.parse(m) : m); } catch (e) {} } } } }; }, ses);
  await ctx.route('**/*', (route) => {
    const q = route.request(), u = q.url();
    if (/script\.google(usercontent)?\.com/.test(u)) { let d = {}; try { d = JSON.parse(q.postData() || '{}'); } catch (e) {} return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(d.action === 'verify' ? { ok: true, profile: PERFIL } : { ok: true, prueba: true }) }); }
    if (/^https:\/\/hub\.spacioam\.com\//.test(u)) { const f = archivo(new URL(u).pathname); return f ? route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : route.fulfill({ status: 404, body: 'no' }); }
    return u.startsWith(base) ? route.continue() : route.abort();
  });
  const p = await ctx.newPage(); p._errores = []; p.on('pageerror', (e) => p._errores.push(e.message)); await entra(p, base); return { p, ctx };
}
async function entra(p, base) {
  await p.goto(base + 'alma/inicio.html', { waitUntil: 'load', timeout: 120000 });
  await p.waitForFunction(() => window.AlmaChat && window.AlmaChatVoz && window.SANav && document.querySelector('#sa-nav-root .san-chat .san-in') && document.querySelector('#sa-nav-root .san-ov>.san-rock'));
  await p.waitForTimeout(4000);
  /* lo que sube, de mentira: una foto «mal» falla como falla el Hub */
  await p.evaluate(() => { window.__sube = []; window.__falla = false; const r = (x) => new Promise((k) => setTimeout(() => { window.__sube.push(x); k(window.__falla ? { ok: false } : { ok: true, drive_id: 'prueba', nombre: 'prueba.pdf', texto: 'algo de prueba' }); }, 300)); ALMA.almaFoto = (d) => r({ foto: d.length }); ALMA.almaArchivo = (d) => r({ doc: d.nombre }); });
}
const ev = (p, e) => p.evaluate((e) => AlmaVoz.evento(e), e);
const llamar = async (p) => { await ev(p, { tipo: 'estado', estado: 'conectando', pausada: false, karaoke: true }); await p.waitForTimeout(300); await ev(p, { tipo: 'estado', estado: 'hablando', pausada: false, karaoke: true }); };
const modo = (p, m) => p.waitForFunction((m) => AlmaChatVoz.estado().modo === m, m, { timeout: 30000 }).then(() => true, () => false);
const quieta = (p) => p.waitForFunction(() => { const r = document.querySelector('#sa-nav-root .san-ov>.san-rock').getBoundingClientRect(), k = r.left.toFixed(1) + r.top.toFixed(1), i = window.__q === k; window.__q = k; return i && r.left > innerWidth - 130; }, null, { polling: 400, timeout: 30000 }).catch(() => {});

/* ── 1 · las partes, y todo lo que el navegador calculó de cada una ── */
const PARTES = { pantalla: '.san-chat', velo: '.cv-velo', nube: '.cv-nube', cabeza: '.cv-arriba', atras: '.cv-atras', pildora_de_arriba: '.cv-pt', pulso: '.cv-pulso', letra_de_arriba: '.cv-c', tema_fijo: '.cv-fijo', hilo: '.san-msgs', tuya: '.sa-chat-burbuja--mia', 'tuya::before': 1, 'tuya::after': 1, de_alma: '.sa-chat-burbuja--otro', 'de_alma::before': 1, 'de_alma::after': 1, pie: 'form.san-pie', cuadro: '.cv-pil', campo: '.cv-campo', camara: '.cv-cam', emoji: '.cv-emo', imagen: '.cv-img', microfono: '.cv-mic', mejorar: '.cv-mejorar', enviar: '.cv-env', lugar_de_alma: '.san-send', circulo1: ['.cv-silencio', '.cv-llamar'], circulo2: ['.cv-colgar', '.cv-mas3'] };
/* lo único que puede cambiar, y por qué */
const PUEDE = {
  cabeza: /^grid-template-columns$/,   // las orillas se reparten lo que deja la píldora de arriba
  pildora_de_arriba: /^(width|inline-size|left|right|transform-origin|perspective-origin|rect)/, letra_de_arriba: /^(width|inline-size|transform-origin|perspective-origin|rect)/, pulso: /^(animation|box-shadow|rect)/,   // dice otra cosa («Te escucho», «Alma · En línea») y late cuando alguien habla
  circulo2: /^(color|-webkit-text|caret-color|outline-color|text-decoration|text-emphasis|column-rule-color|border.*color|fill|stroke|.*-color$)/,   // colgar es del color de acento
  nube: /^(transform|translate|rect)/   // siguen caminando
};
const mide = (p, i) => p.evaluate(([PARTES, i]) => {
  const c = document.querySelector('#sa-nav-root .san-chat'), out = {}, ult = (s) => { const L = c.matches(s) ? [c] : c.querySelectorAll(s); return L[L.length - 1]; };
  const lee = (n, ps) => { const s = getComputedStyle(n, ps || null), o = {}; for (const k of s) if (!/^(--|transition)/.test(k)) o[k] = s.getPropertyValue(k); if (!ps) { const b = n.getBoundingClientRect(); o.rect = [b.left, b.top, b.width, b.height].map((x) => Math.round(x)).join(' '); } return o; };
  for (const k in PARTES) { const [a, ps] = k.split('::'), sel = ps ? PARTES[a] : PARTES[k], n = ult(Array.isArray(sel) ? sel[i] : sel); out[k] = n ? lee(n, ps && '::' + ps) : null; }
  const r = document.querySelector('#sa-nav-root .san-ov>.san-rock').getBoundingClientRect(); out.roca = { x: r.left + r.width / 2, y: r.top + r.height / 2, d: r.width };
  return out;
}, [PARTES, i]);
function distintas(a, b) {
  const L = []; for (const k in PARTES) { if (!a[k] || !b[k]) { L.push(k + ': falta en ' + (a[k] ? 'texto' : 'voz')); continue; } for (const q in a[k]) if (a[k][q] !== b[k][q] && !(PUEDE[k] && PUEDE[k].test(q))) L.push(`${k} › ${q}: ${String(a[k][q]).slice(0, 40)} ≠ ${String(b[k][q]).slice(0, 40)}`); }
  return L;
}
const cajaDe = (p) => p.evaluate(() => { const r = document.querySelector('.acj'), c = r && r.querySelector('.acj-c').getBoundingClientRect(), e = r && r.querySelector('.acj-env').getBoundingClientRect(), v = r && r.querySelector('.acj-v'), vis = (n) => !!n && n.getClientRects().length > 0;
  return Object.assign(AlmaChat.estado(), { pregunta: r ? r.querySelector('.acj-q').textContent : '', fichas: r ? [...r.querySelectorAll('.acj-t button')].filter(vis).map((b) => b.dataset.t).join() : '', chica: r ? [...r.querySelectorAll('.acj-t button')].filter(vis).filter((x) => { const g = x.getBoundingClientRect(), t = x.querySelector('span'); return g.width < 72 || g.height < 44 || t.getBoundingClientRect().height > 20 || t.scrollWidth > t.clientWidth + 1; }).map((x) => x.dataset.t + ' ' + Math.round(x.getBoundingClientRect().width)).join() : '', abajo: c ? Math.round(c.bottom) : 0, arriba: c ? Math.round(c.top) : 0, alto: innerHeight, env: e ? Math.round(e.bottom) : 0,
    ve: vis(v), nombre: r ? r.querySelector('.acj-d b').textContent : '', dice: r ? r.querySelector('.acj-d small').textContent : '', img: r ? /url\(/.test(r.querySelector('.acj-m').style.backgroundImage) : false, puede: r ? r.querySelector('.acj-env').getAttribute('aria-disabled') === 'false' : false, foco: document.activeElement ? document.activeElement.tagName : '', llamada: AlmaChatVoz.estado().llamada }); });
const pon = (p, tipo, f) => p.evaluate(async ([tipo, f]) => {
  const i = document.querySelector('.acj input[type=file]'); i.click = () => {}; document.querySelector('.acj-t [data-t=' + tipo + ']').click();
  let b; if (f.png) { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#c96'; g.fillRect(0, 0, 60, 40); b = await new Promise((k) => c.toBlob(k, 'image/png')); } else if (f.url) b = await (await fetch(f.url)).blob(); else b = new Blob([new Uint8Array(f.n || 900)]);
  const x = new DataTransfer(); x.items.add(new File([b], f.nombre, { type: f.type || b.type })); i.files = x.files; i.dispatchEvent(new Event('change')); return i.accept;
}, [tipo, f]);
const listo = (p, e) => p.waitForFunction((e) => { const a = AlmaChat.estado().archivo; return a && a.estado === e; }, e, { timeout: 40000 }).then(() => true, () => false);
const envia = (p) => p.evaluate(() => document.querySelector('.acj-env').click());
const nativos = (p, que) => p.evaluate((q) => window.__nativa.filter((m) => m && m.accion === 'voz' && m.que === q), que);
const pide = (p, o) => p.evaluate((o) => { window.__listo = undefined; return AlmaChat.caja(Object.assign({}, o, { listo: (r) => { window.__listo = r; } })); }, o);

(async () => {
  const { s, base } = await servir(), b = await chromium.launch(), solo = process.argv[2];
  try {
    for (const [W, H, TEC, n] of [[390, 844, 508, 'iPhone'], [820, 1180, 700, 'iPad']]) {
      if (solo && solo.toLowerCase() !== n.toLowerCase()) continue;
      let { p, ctx } = await pagina(b, base, W, H);
      /* 1 */
      await llamar(p); ok(await modo(p, 'voz'), `${n} 1 · la llamada del inicio abre el chat en voz`);
      await ev(p, { tipo: 'yo', texto: '¿Qué tengo hoy?' }); await p.waitForTimeout(300); await ev(p, { tipo: 'alma', texto: 'Hoy tienes dos llegadas.' }); await p.waitForTimeout(2600);
      await ev(p, { tipo: 'yo', texto: 'Dame la primera.' }); await p.waitForTimeout(300); await ev(p, { tipo: 'alma', texto: 'Llega a las tres.' }); await p.waitForTimeout(3200); await quieta(p);
      await p.evaluate(() => { window.__nodos = ['.san-chat', '.san-msgs', '.cv-pil', '.cv-campo', '.cv-arriba', '.sa-chat-burbuja--otro'].map((q) => document.querySelector('#sa-nav-root ' + q)); window.__alto = document.querySelector('.san-msgs').scrollTop; });
      const voz = await mide(p, 0);
      await p.evaluate(() => document.querySelector('.cv-colgar').click()); await ev(p, { tipo: 'estado', estado: 'lista', pausada: false }); ok(await modo(p, 'texto'), `${n} 1 · colgar deja la misma pantalla en texto`);
      await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(2500); await quieta(p);
      const tex = await mide(p, 1), dif = distintas(voz, tex);
      ok(!dif.length, `${n} 1 · voz y texto se ven igual: ${Object.keys(PARTES).length} partes con todos sus estilos calculados y su lugar` + (dif.length ? ` (${dif.length} distintas: ${dif.slice(0, 12).join(' · ')})` : ''));
      ok(voz.roca.d > 50 && Math.hypot(voz.roca.x - tex.roca.x, voz.roca.y - tex.roca.y) <= 3 && Math.abs(voz.roca.d - tex.roca.d) <= 3, `${n} 1 · Alma queda en el mismo lugar y del mismo tamaño (${[voz.roca, tex.roca].map((r) => [r.x, r.y, r.d].map(Math.round).join(',')).join(' y ')})`);
      const mismo = await p.evaluate(() => ({ n: ['.san-chat', '.san-msgs', '.cv-pil', '.cv-campo', '.cv-arriba', '.sa-chat-burbuja--otro'].every((q, i) => document.querySelector('#sa-nav-root ' + q) === window.__nodos[i]), una: document.querySelectorAll('.cv-pil').length === 1 && document.querySelectorAll('.cv-arriba').length === 1 && !document.querySelector('.cv,.cv-hilo'), y: Math.abs(document.querySelector('.san-msgs').scrollTop - window.__alto) }));
      ok(mismo.n && mismo.una && mismo.y <= 2, `${n} 1 · son los mismos nodos, una sola pantalla, y el hilo no se movió`);
      /* 2 */
      const c0 = (await nativos(p, 'colgar')).length;
      await p.fill('#sa-nav-root .san-chat .cv-campo', 'Esto lo empecé en texto'); await p.evaluate(() => document.querySelector('.cv-pil .cv-mic').click()); await p.waitForTimeout(300); await llamar(p);
      ok(await modo(p, 'voz') && await p.evaluate(() => document.querySelector('#sa-nav-root .san-chat') === window.__nodos[0] && document.querySelector('.cv-campo').value === 'Esto lo empecé en texto'), `${n} 2 · el micrófono en texto empieza la voz ahí mismo y lo que escribías sigue en el cuadro`);
      await p.waitForTimeout(1200); await p.evaluate(() => document.querySelector('.cv-pil .cv-env').click()); await p.waitForTimeout(500);
      ok((await nativos(p, 'texto')).some((m) => m.texto === 'Esto lo empecé en texto') && (await nativos(p, 'colgar')).length === c0 && await modo(p, 'voz'), `${n} 2 · escribir en voz va a la misma llamada: no cuelga ni cambia de pantalla`);
      ok(await p.evaluate(() => AlmaChat.abrir({ modo: 'texto', desde: 'lanzar' }) && AlmaChatVoz.estado().modo === 'voz' && document.activeElement === document.querySelector('.cv-campo')) && (await nativos(p, 'colgar')).length === c0, `${n} 2 · pedir texto en plena llamada deja el cursor en el cuadro y la llamada sigue`);
      await p.evaluate(() => document.activeElement.blur());
      /* 3 · con la llamada en curso */
      ok(await pide(p, { pide: '' }), `${n} 3 · la caja sube`); await p.waitForTimeout(700); let c = await cajaDe(p);
      ok(c.caja && c.fichas === 'foto,video,documento,plantilla' && c.abajo <= H && !c.puede && c.llamada, `${n} 3 · sin pedido: texto, foto, video y documento (${c.fichas}); vacía no se manda; la llamada sigue`);
      ok(!c.chica, `${n} 3 · cada botón de la caja se toca bien y su nombre va en un renglón` + (c.chica ? ' (' + c.chica + ')' : ''));
      const ac = await pon(p, 'foto', { png: 1, nombre: 'puerta.png' }); ok(ac === 'image/*' && await listo(p, 'listo'), `${n} 3 · una foto carga`); c = await cajaDe(p);
      ok(c.ve && c.img && c.nombre === 'puerta.png' && c.puede && !c.fichas, `${n} 3 · se ve antes de mandarla (${c.nombre} · ${c.dice})`);
      await p.evaluate(() => document.querySelector('.acj-quitar').click()); c = await cajaDe(p);
      ok(!c.ve && c.fichas && !c.puede && await p.evaluate(() => document.querySelector('.san-adj').hidden), `${n} 3 · quitarla la quita de verdad`);
      await p.evaluate(() => { window.__falla = true; }); await pon(p, 'foto', { png: 1, nombre: 'puerta.png' }); await listo(p, 'mal'); c = await cajaDe(p);
      ok(/No lo pude subir/.test(c.dice) && !c.puede && await p.evaluate(() => !document.querySelector('.acj-otra').hidden), `${n} 3 · si no sube, lo dice y ofrece otra vez («${c.dice}»)`);
      await p.evaluate(() => { window.__falla = false; document.querySelector('.acj-otra').click(); }); ok(await listo(p, 'listo'), `${n} 3 · «Intentar otra vez» la sube`);
      await p.fill('.acj textarea', 'Así quedó'); const t0 = (await nativos(p, 'texto')).length; await envia(p); await p.waitForTimeout(600);
      const nt = await nativos(p, 'texto'); ok(nt.length === t0 + 1 && /Así quedó/.test(nt[nt.length - 1].texto) && /foto/.test(nt[nt.length - 1].texto) && !(await cajaDe(p)).caja && (await nativos(p, 'colgar')).length === c0, `${n} 3 · se manda a la llamada, con tu texto, y la caja baja sin colgar`);
      const res = await p.evaluate(() => window.__listo); ok(res && res.tipo === 'foto' && res.texto === 'Así quedó', `${n} 3 · avisa lo que se mandó (listo)`);
      for (const [q, f, d] of [['documento', { nombre: 'contrato.pdf' }, 'doc'], ['video', { url: VIDEO, nombre: 'fuga.webm' }, 'foto']]) {
        await pide(p, { pide: q, pregunta: 'Mándame eso, por favor.' }); await p.waitForTimeout(400); c = await cajaDe(p); ok(c.fichas === q && c.pregunta === 'Mándame eso, por favor.', `${n} 3 · si pide ${q}, solo sale ${q} y su pregunta`);
        const n0 = await p.evaluate(() => window.__sube.length); await pon(p, q, f); await envia(p); await p.waitForFunction((k) => window.__sube.length > k, n0, { timeout: 40000 }).catch(() => {}); await p.waitForFunction(() => !AlmaChat.estado().caja, null, { timeout: 40000 }).catch(() => {});
        const su = await p.evaluate(() => window.__sube[window.__sube.length - 1]), rl = await p.evaluate(() => window.__listo); ok(su && su[d] && rl && rl.tipo === q, `${n} 3 · ${q}: enviar antes de que termine espera y sale solo (${JSON.stringify(su)})`);
      }
      await pide(p, { pide: 'documento' }); await pon(p, 'documento', { nombre: 'cosas.zip' }); await p.waitForTimeout(200); c = await cajaDe(p); ok(/no lo puedo abrir/.test(c.dice) && !c.puede, `${n} 3 · un archivo que no sirve se dice en claro («${c.dice}»)`); await p.evaluate(() => AlmaChat.cerrarCaja());
      ok(await p.evaluate(() => window.__listo) === null, `${n} 3 · cerrarla sin mandar avisa con null`);
      /* 4 */
      await ev(p, { tipo: 'alma', texto: 'Ya casi. Mándame una foto de la puerta.' }); await p.waitForTimeout(900); c = await cajaDe(p);
      ok(c.caja && c.pide === 'foto' && c.fichas === 'foto' && c.pregunta === 'Mándame una foto de la puerta.' && c.llamada, `${n} 4 · Alma la pide hablando: sube la caja con su pregunta y solo eso`); await p.evaluate(() => AlmaChat.cerrarCaja()); await p.waitForTimeout(300);
      await ev(p, { tipo: 'alma', texto: 'Escríbeme aquí el nombre completo.' }); await p.waitForTimeout(900); c = await cajaDe(p); ok(c.caja && c.pide === 'texto' && !c.fichas && c.foco === 'TEXTAREA', `${n} 4 · si pide texto, el cursor ya está en el cuadro`);
      /* 5 */
      await p.setViewportSize({ width: W, height: TEC }); await p.waitForTimeout(700); c = await cajaDe(p); ok(c.abajo <= TEC && c.env <= TEC && c.arriba >= 0, `${n} 5 · con el teclado abierto la caja y su Enviar se ven enteros (${c.arriba} a ${c.abajo} de ${TEC})`);
      await p.setViewportSize({ width: W, height: H }); await p.evaluate(() => AlmaChat.cerrarCaja()); await p.waitForTimeout(300);
      ok(!(await pide(p, { pide: 'texto', pregunta: 'Escríbeme aquí tu contraseña' })) && !(await cajaDe(p)).caja, `${n} 4 · una contraseña no se pide: la caja se niega`);
      await ev(p, { tipo: 'alma', texto: 'Mándame una foto de tu tarjeta de crédito.' }); await p.waitForTimeout(700); ok(!(await cajaDe(p)).caja, `${n} 4 · ni una tarjeta, aunque lo diga hablando`);
      await p.evaluate(() => document.querySelector('.cv-colgar').click()); await ev(p, { tipo: 'estado', estado: 'lista', pausada: false }); await modo(p, 'texto'); await p.waitForTimeout(1800);
      /* 6 */
      await p.fill('#sa-nav-root .san-chat .cv-campo', 'Borrador de siempre');
      await p.evaluate(() => { const env = window.__env = []; const M = [{ id: 'm1', de: 'yo', texto: 'Arregla la prueba', ts: Date.now() - 9e5 }, { id: 'm2', de: 'claudio', texto: 'Listo: https://hub.spacioam.com/alma/prueba.html.', ts: Date.now() - 6e5 }];
        const real = window.SAChats; window.__real = real; window.SAChats = { reglas: { partes: (t) => { const x = /https:\/\/[^\s]+[^\s.]/.exec(t); return x ? [{ t: t.slice(0, x.index) }, { t: x[0], url: x[0] }, { t: t.slice(x.index + x[0].length) }] : [{ t }]; } }, tema: () => ({ item: null, d: null, traer() { this.d = { mensajes: M, hayMas: false }; return Promise.resolve({ ok: true, tema: { quien: 'claudio', titulo: 'La prueba', escribir: 'si' } }); }, enviar: (t) => { env.push(t); return Promise.resolve({ ok: true, respuesta: 'Ya lo veo.' }); }, sigue: () => null }) };
        window.__cerro = 0; AlmaChat.abrir({ modo: 'texto', tema: { id: 't1', quien: 'claudio', titulo: 'La prueba' }, desde: 'chats', alCerrar: () => { window.__cerro++; } }); });
      await p.waitForTimeout(1200);
      const tm = await p.evaluate(() => { const h = document.querySelector('.cv-hilo-tema'), g = getComputedStyle(h.querySelector('.sa-chat-burbuja--otro')); return { b: h.querySelectorAll('.sa-chat-burbuja').length, a: (h.querySelector('a') || {}).href, quien: getComputedStyle(h.querySelector('.sa-chat-burbuja--otro'), '::before').content, cab: document.querySelector('.cv-pt .cv-g').textContent, pat: g.borderRadius + g.fontSize + g.backgroundColor + g.boxShadow, otro: getComputedStyle(window.__nodos[1]).display, campo: document.querySelector('.cv-campo').value, chat: document.querySelector('#sa-nav-root .san-chat') === window.__nodos[0] }; });
      ok(tm.chat && tm.b === 2 && /prueba\.html$/.test(tm.a || '') && /Claudio/.test(tm.quien) && tm.cab === 'ClaudioLa prueba' && tm.otro === 'none' && tm.campo === '', `${n} 6 · un tema se abre en la misma pantalla: su hilo, quién habla, su título y sus enlaces` + (tm.b === 2 ? '' : ' ') + (tm.cab === 'ClaudioLa prueba' && tm.campo === '' && tm.otro === 'none' ? '' : ' ' + JSON.stringify(tm)));
      ok(tm.pat === ['border-radius', 'font-size', 'background-color', 'box-shadow'].map((k) => tex.de_alma[k] != null ? tex.de_alma[k] : tex.de_alma['border-top-left-radius']).join(''), `${n} 6 · con la misma burbuja`);
      await p.fill('#sa-nav-root .san-chat .cv-campo', 'Gracias'); await p.evaluate(() => document.querySelector('.cv-pil .cv-env').click()); await p.waitForTimeout(600);
      ok(await p.evaluate(() => window.__env.join() === 'Gracias' && /Ya lo veo\./.test(document.querySelector('.cv-hilo-tema').textContent)), `${n} 6 · lo que escribes va a ese tema y su respuesta entra ahí`);
      await p.evaluate(() => document.querySelector('.cv-atras').click()); await p.waitForTimeout(1500);
      ok(await p.evaluate(() => window.__cerro === 1 && !document.querySelector('.cv-hilo-tema') && !AlmaChatVoz.estado().on && document.querySelector('.cv-campo').value === 'Borrador de siempre'), `${n} 6 · atrás lo cierra, avisa a la lista y tu borrador de siempre sigue`);
      /* 5 · el borrador */
      await entra(p, base); await p.evaluate(() => AlmaChat.abrir({ modo: 'texto' })); await modo(p, 'texto');
      ok(await p.evaluate(() => document.querySelector('.cv-campo').value) === 'Borrador de siempre', `${n} 5 · lo que no mandaste sigue ahí al volver a abrir la app`);
      ok(!p._errores.length, `${n} · sin errores en la página` + (p._errores.length ? ': ' + p._errores[0] : '')); await ctx.close();
      if (n === 'iPhone') {
        ({ p, ctx } = await pagina(b, base, W, H, true));
        /* el tema como lo primero que se abre (tocar un aviso): el pintor del chat todavía no está cargado */
        const frio = await p.evaluate(() => { const antes = !window.SAChat; window.SAChats = { reglas: {}, tema: () => ({ item: null, traer() { this.d = { mensajes: [{ id: 'm1', de: 'alma', texto: 'Desde el aviso', ts: Date.now() }], hayMas: false }; return Promise.resolve({ ok: true }); } }) }; return { antes, ok: AlmaChat.abrir({ modo: 'texto', tema: { id: 't2', quien: 'alma', titulo: 'Aviso' }, desde: 'aviso' }) }; });
        ok(frio.ok && await p.waitForFunction(() => /Desde el aviso/.test((document.querySelector('.cv-hilo-tema') || {}).textContent || ''), null, { timeout: 30000 }).then(() => true, () => false), `${n} 6 · un tema se abre aunque sea lo primero que se toca (pintor ${frio.antes ? 'sin cargar' : 'ya cargado'})`);
        await p.evaluate(() => AlmaChatTema.cerrar()); await p.waitForTimeout(600); await p.evaluate(() => AlmaChat.abrir({ modo: 'texto' })); await modo(p, 'texto'); await pide(p, {}); await p.waitForTimeout(400);
        const q = await p.evaluate(() => ({ snap: getComputedStyle(document.querySelector('.san-msgs')).scrollSnapType, nube: getComputedStyle(document.querySelector('.cv-nube')).animationName, c: getComputedStyle(document.querySelector('.acj-c')).transform, f: [...document.querySelectorAll('.acj-t button')].map((b) => b.dataset.t).join() })), q5 = await cajaDe(p);
        ok(/none/.test(q.snap) && q.nube === 'none' && q.c === 'none', `${n} 5 · con reducir movimiento: sin freno, sin nubes que caminan y la caja aparece sin subir`);
        ok(q.f === 'foto,video,documento,nota,plantilla' && !q5.chica, `${n} 3 · en texto la caja trae también la nota de voz`); await ctx.close();
      }
    }
  } finally { await b.close(); s.close(); }
  process.exit(fallo);
})().catch((e) => { console.log('::error::' + (e && e.message || e)); process.exit(1); });
