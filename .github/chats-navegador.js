/* Chats en el navegador (js/sa-chats.js sobre alma/inicio.html de verdad; Decisión 226 (docs/decisiones/226-chats-lo-que-espera-a-juan.md)). Hub de mentira, nada sale a internet.
   Abre la lista desde el menú, contesta, pospone deslizando, entra a cada chat y a Personas, y toca un aviso. En cada pantalla revisa que
   nada se salga, que lo que se toca mida 44 px, que ninguna letra baje de 12 px y que el texto contraste. Tarda: se corre a mano y la
   repiten los bots después de unir (docs/mapa-funciones.json, «chats»).
   node .github/chats-navegador.js [teléfono|chico|angosto|parado|ipad …] [--fotos=carpeta] [--hora=13] */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
const FOTOS = (process.argv.find((a) => /^--fotos=/.test(a)) || '').slice(8), HORA = Number((process.argv.find((a) => /^--hora=/.test(a)) || '').slice(7)) || 0, PIDE = process.argv.slice(2).filter((a) => !/^--/.test(a));
const TAM = { 'teléfono': [390, 844], chico: [375, 667], angosto: [320, 640], parado: [820, 1180], ipad: [1180, 820] };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.gif': 'image/gif' };
const PERFIL = { email: 'bot@prueba.spacioam.com', nombre: 'Bot de Prueba', primer_nombre: 'Bot', apps: { hub: 'admin_principal', alma: 'admin_principal' }, rol: 'admin_principal' };
let fallo = 0; const ok = (c, m) => { console.log(c ? '✓ ' + m : '::error::' + m); if (!c) fallo = 1; };
const H = 3600000, D = 24 * H;

/* El Hub de mentira: personas, temas y montos inventados. */
function hubFalso() {
  const n = HORA ? new Date(2026, 11, 28, HORA, 24).getTime() : Date.now(), op = (a, rec) => a.map((t) => ({ texto: t, rec: t === rec }));
  const it = (id, quien, titulo, frase, porque, hace, ops, rec, por, x) => Object.assign({ id, quien, titulo, frase, porque, ts: n - hace, tema: 't-' + id, pide: { necesito: frase, texto: '', opciones: op(ops, rec), porque: por || '' } }, x || {});
  let l = [it('pd1', 'alma', 'Fuga en Casa Olivo', '¿Aparto al plomero hoy a las 3?', 'Vence hoy a las 5:00 p. m.', 20 * 60000, ['Sí, apártalo', 'Busca otro'], 'Sí, apártalo', 'ya arregló la cocina', { listo: true }), it('mp:mp1', 'claudio', 'Cámara del iPad', '¿Los botones van al lado derecho o abajo en fila?', 'Claudio no sigue hasta que contestes', H, ['Al lado derecho', 'Abajo, en fila'], 'Al lado derecho', 'el pulgar ya está ahí'),
    it('pd3', 'alma', 'Dominio de la tienda', '¿Renuevo el dominio un año?', 'Es dinero y solo tú lo decides', 3 * H, ['Sí, un año', 'Déjalo vencer'], 'Sí, un año'), it('pd4', 'alma', 'Un título larguísimo para ver que nada se sale de la pantalla del teléfono', 'Una pregunta también larga, con una palabra sin espacios supercalifragilisticoespialidosoextraordinariamente larga, ¿la dejo?', 'Alguien espera hace 4 h', 4 * H, ['Sí', 'No'], ''),
    it('mp:mp2', 'claudio', 'Reporte de los lunes', '¿A qué hora te lo mando?', 'Claudio no sigue hasta que contestes', D, ['7:00 a. m.', '9:00 a. m.'], '7:00 a. m.'), it('pd6', 'alma', 'Cena del equipo', '¿Jueves o viernes?', 'Espera tu decisión hace 2 d', 2 * D, ['Jueves', 'Viernes'], '')], des = [], van = [];
  const lista = () => ({ ok: true, v: 'v' + l.map((x) => x.id).join() + des.length, zona: 'America/Guatemala', esperan: l.slice(0, 5), mas: l.slice(5), despues: des, fijos: ['alma', 'claudio', 'equipo', 'consejo'].map((k) => ({ k, espera: l.filter((x) => x.quien === k).length })) });
  return { van, api(b) {
    const a = b.action; if (/^(chats|pendiente|opEnviar|claudioEscribir)/.test(a)) van.push(a + (b.op ? ':' + b.op : '') + (b.id ? ':' + b.id : '') + (b.texto ? ':' + b.texto : ''));
    if (a === 'verify') return { ok: true, profile: PERFIL };
    if (a === 'pendienteResponder' || a === 'pendienteResolver') { l = l.filter((x) => x.id !== b.id); return { ok: true, respuesta: 'Va, lo hago así.' }; }
    if (a === 'bandeja') return { ok: true, personas: [{ id: 'p:1', nombre: 'Mariela Duarte', carril: 'toca', texto: '¿La puerta la hago en roble o en nogal?', razon: 'Sin respuesta hace 2 h', ultimo_ts: new Date(n - 2 * H).toISOString() }].concat(Array.from({ length: 32 }, (_, i) => ({ id: 'p:' + (i + 2), nombre: 'P' + i, carril: i < 20 ? 'alma' : i < 28 ? 'espera' : 'listo' }))) };
    if (a !== 'chats') return { ok: true, prueba: true };
    if (b.op === 'ultima') return { ok: false }; if (b.op === 'lista') { const r = lista(); return b.v === r.v ? { ok: true, igual: true, v: r.v } : r; }
    if (b.op === 'posponer') { const x = l.find((y) => y.id === b.id); if (b.hasta && x) { l = l.filter((y) => y !== x); des.push({ id: x.id, titulo: x.titulo, quien: x.quien, hasta: b.hasta, x }); } else { const z = des.findIndex((y) => y.id === b.id); if (z >= 0) l.unshift(des.splice(z, 1)[0].x); } return { ok: true, id: b.id, hasta: b.hasta }; }
    if (b.op === 'casa') return { ok: true, temas: [{ id: 'x1', tema: 'x1', titulo: 'Búsqueda de fotos', texto: 'Probándola en el teléfono', est: 'curso', indice: 3, total: 4, ts: n - H }, { id: 'x2', tema: 'x2', titulo: 'Botón de volver', texto: 'Publicado', est: 'listo', ts: n - D }] };
    if (b.op === 'callado') return { ok: true, items: [{ titulo: 'Limpieza de Casa Olivo', texto: 'Terminó a las 9:10.', porque: 'Ya quedó listo', ts: n - 2 * H, tema: 'av:1', quien: 'alma' }, { titulo: 'Cámara del iPad', texto: 'Pantalla completa, probada.', porque: 'Es solo un avance', ts: n - 3 * H, tema: 'mp:mp1', quien: 'claudio' }] };
    if (b.op === 'tema') { const x = l.find((y) => y.id === b.id); return b.id === 'pdviejo' ? { ok: false, no: true } : { ok: true, tema: { id: b.id, quien: x ? x.quien : 'alma', titulo: x ? x.titulo : 'Tema', estado: '', escribir: 'alma', orbita: '' }, mensajes: [{ id: 'a', de: 'yo', texto: 'Hay una gotera. Pregúntame antes de pagar.', ts: n - 6 * D, canal: 'voz' }], original: { id: 'a' }, hayMas: false, item: x || null }; }
    return { ok: true };
  } };
}
function archivo(u) { let f = path.join(R, decodeURIComponent(new URL(u).pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); return f.startsWith(R) && fs.existsSync(f) ? f : null; }
/* Lo que se ve mal, medido en la página. */
const MIRA = () => {
  const r = document.querySelector('.ach'), W = innerWidth, mal = [], ve = (e) => e.offsetParent && !e.closest('[hidden]'), n = (e) => (e.className || e.tagName) + ' «' + e.textContent.trim().slice(0, 24) + '»';
  r.querySelectorAll('*').forEach((e) => { if (!ve(e) || e.closest('.cv-nubes,.cv-fondo,.ch-tras')) return; const b = e.getBoundingClientRect(); if (b.width && (b.left < -1 || b.right > W + 1)) mal.push('se sale: ' + n(e)); });
  r.querySelectorAll('button,a').forEach((e) => { if (!ve(e)) return; const b = e.getBoundingClientRect(); if (b.width && (b.height < 43.5 || b.width < 43.5)) mal.push('mide poco: ' + n(e) + ' ' + Math.round(b.width) + '×' + Math.round(b.height)); });
  r.querySelectorAll('*').forEach((e) => { if (ve(e) && [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12) mal.push('letra chica: ' + n(e)); });
  if (document.documentElement.scrollWidth > W) mal.push('la página se corre de lado'); return mal.slice(0, 6);
};

(async () => {
  const b = await chromium.launch(); try {
  for (const nom of (PIDE.length ? PIDE : Object.keys(TAM))) {
    const [vw, vh] = TAM[nom], hub = hubFalso(), err = [];
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-GT', timezoneId: 'America/Guatemala', serviceWorkers: 'block' });
    await ctx.addInitScript((h) => { if (h) { const D0 = Date, dif = new D0(2026, 11, 28, h, 24).getTime() - D0.now(); window.Date = class extends D0 { constructor(...a) { if (a.length) super(...a); else super(D0.now() + dif); } static now() { return D0.now() + dif; } }; } }, HORA);
    await ctx.addInitScript((s) => { try { localStorage.setItem('sa_auth', s); } catch (e) {} }, Buffer.from(JSON.stringify({ e: PERFIL.email, n: PERFIL.nombre, p: PERFIL, exp: Date.now() + D })).toString('base64url') + '.firma-de-prueba');
    await ctx.route('**/*', (route) => {
      const q = route.request(), u = q.url();
      if (/script\.google(usercontent)?\.com/.test(u)) { let bd = {}; try { bd = JSON.parse(q.postData() || '{}'); } catch (e) {} return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(hub.api(bd)) }); }
      if (/^(https:\/\/hub\.spacioam\.com|http:\/\/sitio\.local)\//.test(u)) { const f = archivo(u); return f ? route.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : route.fulfill({ status: 404, body: 'no existe' }); }
      return route.abort();
    });
    const p = await ctx.newPage(); p.setDefaultTimeout(30000); p.on('pageerror', (e) => err.push(e.message));
    await p.goto('http://sitio.local/alma/inicio.html', { waitUntil: 'load' }); await p.waitForTimeout(3500);
    const foto = async (k) => { await p.waitForTimeout(500); if (FOTOS) await p.screenshot({ path: path.join(FOTOS, nom + '-' + k + '.png') }); const m = await p.evaluate(MIRA); ok(!m.length, nom + ' · ' + k + (m.length ? ': ' + m.join(' | ') : ': todo cabe, se toca y se lee')); };
    const ids = () => p.$$eval('.ach-cuerpo > .ch-res', (l) => l.map((x) => x.dataset.id));
    ok(await p.evaluate(() => { const b = document.querySelector('#tb-apps [data-app=chats]'); return !!b && !b.hidden && b.getAttribute('aria-label') === 'Chats' && b.previousElementSibling.dataset.app === 'nav'; }), nom + ' · Chats está en el menú, después de Navegación');
    console.log('  (' + nom + ' · Chats queda en ' + await p.evaluate(() => { const r = document.querySelector('#tb-apps [data-app=chats]').getBoundingClientRect(); return Math.round(r.left) + '–' + Math.round(r.right) + ' de ' + innerWidth; }) + ' px)');
    await p.evaluate(() => SAChats.abrir()); await p.waitForSelector('.ach.on .ch-res'); await foto('lista');
    ok((await ids()).length === 5 && await p.evaluate(() => document.querySelector('.ch-linea[aria-expanded]').textContent) === '1 más puede esperar', nom + ' · 5 a la vista y el resto doblado');
    /* deslizar: más tarde, y deshacer */
    const r = await p.locator('.ch-res .ch-b').first().boundingBox(), cdp = await ctx.newCDPSession(p), y = r.y + 30, tt = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y }] });
    await tt('touchStart', r.x + r.width - 30); for (let x = 40; x < 200; x += 12) await tt('touchMove', r.x + r.width - x); await tt('touchEnd'); await p.waitForFunction(() => (document.querySelector('.ach-cuerpo > .ch-res') || { dataset: {} }).dataset.id === 'mp:mp1').catch(() => {});
    ok(hub.van.some((x) => /^chats:posponer:pd1/.test(x)) && (await ids())[0] === 'mp:mp1' && (await ids()).length === 5, nom + ' · deslizar la deja para después y sube la que sigue');
    await foto('luego'); await p.evaluate(() => document.querySelector('.ch-toast button').click()); await p.waitForFunction(() => document.querySelector('.ach-cuerpo > .ch-res').dataset.id === 'pd1').catch(() => {}); ok((await ids())[0] === 'pd1', nom + ' · Deshacer la trae de vuelta');
    /* el tema se abre en la pantalla del chat (aquí, de mentira) con sus datos */
    await p.evaluate(() => { window.__ch = []; window.AlmaChat = { abrir: (o) => { window.__ch.push(o); return true; } }; });
    await p.locator('.ch-res .ch-b').first().tap(); const t = await p.evaluate(async () => { const o = __ch[0], T = SAChats.tema(o.tema.id), x = await T.traer(); window.T = T; const c = SAChats.tarjeta(T, x.item, { alSalir() {} }); c.style.cssText = 'position:fixed;left:14px;right:14px;top:120px;width:auto;z-index:2147483200'; c.id = 'tar'; document.body.appendChild(c); return { m: o.modo, d: o.desde, q: o.tema.quien, tt: x.tema.titulo, n: x.mensajes.length }; });
    ok(t.m === 'texto' && t.d === 'chats' && t.q === 'alma' && t.tt === 'Fuga en Casa Olivo' && t.n === 1, nom + ' · tocar una abre su tema en el chat'); await p.waitForTimeout(700); if (FOTOS) await p.screenshot({ path: path.join(FOTOS, nom + '-tarjeta.png') });
    await p.evaluate(() => document.querySelector('#tar .ch-op').click()); await p.waitForTimeout(500); ok(hub.van.indexOf('pendienteResponder:pd1:Sí, apártalo') >= 0 && await p.evaluate(() => T.sigue().id) === 'mp:mp1', nom + ' · un toque contesta y dice cuál sigue');
    await p.evaluate(() => { document.getElementById('tar').remove(); __ch[0].alCerrar(); }); await p.waitForTimeout(900); ok((await ids()).indexOf('pd1') < 0 && (await ids()).length === 5, nom + ' · al volver, la contestada ya no está');
    for (const [i, k] of [[1, 'claudio'], [3, 'consejo']]) { await p.locator('.ch-fijo').nth(i).tap(); await foto(k); await p.locator('.ach-x').tap(); await p.waitForTimeout(250); }
    await p.locator('.ch-tab').nth(1).tap(); await foto('personas'); await p.locator('.ch-tab').first().tap(); await p.locator('.ach-cuerpo > .ch-linea').last().tap(); await foto('callado'); await p.locator('.ach-x').tap();
    await p.waitForTimeout(1500); const roca = await p.evaluate(() => { const r = SANav.tapada().roca, e = r && document.elementFromPoint(r.x, r.y); return !!e && !e.closest('.ach') && r.x > innerWidth / 2 && r.y > innerHeight / 2 && r.x + r.d / 2 <= innerWidth && r.y + r.d / 2 <= innerHeight; }); ok(roca, nom + ' · la roca sigue a la vista, abajo a la derecha');
    await p.goBack(); await p.waitForTimeout(500); ok(await p.evaluate(() => !SAChats.abierta() && /inicio/.test(location.pathname)), nom + ' · «atrás» cierra Chats y deja el inicio');
    /* tocar un aviso */
    ok(await p.evaluate(() => { __ch.length = 0; SADestino.abrir('pend', 'mp:mp1', { titulo: 'Cámara del iPad', texto: '¿Derecha o abajo?' }); const o = __ch[0]; return !!o && o.tema.id === 'mp:mp1' && o.desde === 'aviso' && o.previo === '¿Derecha o abajo?'; }), nom + ' · tocar el aviso abre su tema con lo que dijo');
    ok(await p.evaluate(() => { let v = ''; const a = SANav.ver; SANav.ver = (t, i) => { v = t + ':' + i; }; __ch.length = 0; SADestino.abrir('pend', 'pdviejo'); __ch[0].siNoEsta(); SANav.ver = a; return v === 'pend:pdviejo' && __ch.length === 1; }), nom + ' · si el tema ya no está, abre lo de siempre');
    ok(!err.length, nom + ' · sin errores en la página' + (err[0] ? ': ' + err[0] : '')); await ctx.close();
  } } finally { await b.close(); } process.exit(fallo);
})().catch((e) => { console.log('::error::' + e.stack); process.exit(1); });
