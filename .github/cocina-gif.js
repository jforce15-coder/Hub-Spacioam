/* GIF de la cocina (Juan, 12-dic-2026: «cuando se esté cocinando se deberían poner GIF… con referencias a shows de cocina
   famosos, por ejemplo The Bear»). Sin navegador, con dobles:
   1. El tema «cocina» (apps-script/gif.js): búsquedas de shows de cocina (The Bear, Hell's Kitchen o Gordon Ramsay,
      MasterChef, Bake Off, Top Chef, Ratatouille) para los 4 momentos; solo GIPHY, endpoint de GIFs, rating g, sin
      stickers, solo títulos que nombran un show, 7 o más distintos y de shows distintos, con su momento, guardados (la
      segunda vez no se busca); el robot solo acepta URLs de GIPHY; la página pide ese tema primero.
   2. Un tema que GIPHY no llena descansa (no gasta los turnos de los demás).
   3. La página (js/alma-cocina-gif.js): solo durante el modo cocinando; los 4 momentos; 90 s mínimo entre GIFs; nunca tapa
      el paso, el temporizador ni los ingredientes (y si no hay lugar, no sale); elige el del momento sin repetir; nunca emojis.
   4. alma/cocina.html lo carga y lo mira en cada cambio; la broma de siempre (js/alma-gif.js) no cambia.
   node .github/cocina-gif.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const GIF = leer('apps-script/gif.js'), CG = leer('js/alma-cocina-gif.js'), CO = leer('alma/cocina.html'), AGIF = leer('js/alma-gif.js'), COD = leer('apps-script/Código.js');

/* ── 1 · el tema cocina ── */
function cajaGif(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), pedidos = [], cache = {};
  const resp = (url) => { pedidos.push(url); const q = decodeURIComponent((url.match(/[?&]q=([^&]*)/) || [])[1] || ''); return { getResponseCode: () => (o.codigo || 200), getContentText: () => JSON.stringify({ data: (o.giphy || (() => []))(q) }) }; };
  const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, encodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); } }) },
    Utilities: { base64EncodeWebSafe: (b) => Buffer.from(String(b)).toString('base64'), computeDigest: (a, s) => s, DigestAlgorithm: { MD5: 'md5' }, Charset: { UTF_8: 'utf8' } },
    uf_: (url) => resp(url), ufAll_: (l) => l.map((x) => resp(typeof x === 'string' ? x : x.url)),
    vozWebAdmin_: (s) => (s === 'admin' ? { email: 'a@x' } : null), paraClaudePrincipalSes_: () => true };
  vm.createContext(ctx); vm.runInContext(GIF, ctx);
  return { X: ctx, props, pedidos, cache };
}
const SHOWS = { 'The Bear': /the bear/i, "Hell's Kitchen o Gordon Ramsay": /hells kitchen|gordon ramsay/i, MasterChef: /masterchef/i, 'Bake Off': /bake off|paul hollywood/i, 'Top Chef': /top chef/i, Ratatouille: /ratatouille/i };
{
  const { X } = cajaGif(), C = X.GIF_TEMAS_.cocina;
  ok(C && /\b(movie|tv show)\b/.test(C.q) && Array.isArray(C.qs) && C.qs.length >= 8, '1 · el tema «cocina» existe, de series o cine, con ' + (C && C.qs ? C.qs.length : 0) + ' búsquedas');
  const qs = (C && C.qs || []).map((x) => x[1]).join(' | ');
  ok(Object.keys(SHOWS).every((k) => SHOWS[k].test(qs)), '1 · busca shows de cocina famosos: ' + Object.keys(SHOWS).join(', '));
  ok(['empezar', 'paso', 'temporizador', 'emplatar'].every((m) => (C.qs || []).some((x) => x[0] === m)) && (C.qs || []).every((x) => /^(empezar|paso|temporizador|emplatar)$/.test(x[0])), '1 · cada búsqueda es de uno de los 4 momentos y están los 4');
  ok(X.gifTemaN_('cocina') >= 7 && X.gifTemaN_('huesped') === 7, '1 · la cocina guarda 7 o más (' + X.gifTemaN_('cocina') + '); los demás temas, 7 como siempre');
  ok(C.solo && C.solo.test('Fx Cooking GIF by The Bear') && !C.solo.test('Happy Series 2 GIF by VeeFriends') && !C.solo.test('Time Travel Animation GIF by Disney Pixar') && C.solo.test('Remy Ratatouille Cooking GIF by Disney Pixar') && C.no.test('Hot Dog Fight GIF by The Bear'), '1 · solo títulos que nombran un show (de Pixar solo Ratatouille), y nada de peleas');
  const sin = X.gifTemas_('cocina');
  ok(sin.ok && sin.temas.cocina.gifs.length === 0, '1 · sin llave de GIPHY, la cocina va vacía (nunca emojis)');
}
{
  const SHOW_DE = (q) => Object.keys(SHOWS).find((k) => SHOWS[k].test(q)) || (/julia child/.test(q) ? 'Julia Child' : 'Otro');
  let n = 0;
  const g = (q, extra) => Object.assign({ id: 'c' + (++n), rating: 'g', title: 'Cooking GIF by ' + SHOW_DE(q), images: { downsized_medium: { url: 'https://media.giphy.com/media/c' + n + '/giphy.gif' } } }, extra || {});
  const giphy = (q) => [g(q, { rating: 'pg' }), g(q, { is_sticker: 1 }), g(q, { title: 'Happy Series 2 GIF by VeeFriends' }), g(q, { title: 'Fight GIF by The Bear' }), g(q), g(q), g(q)];
  const { X, props, pedidos } = cajaGif({ props: { GIPHY_KEY: 'k' }, giphy });
  const c = X.gifTemas_('cocina'), l = c.temas.cocina.gifs;
  ok(pedidos.length === X.GIF_TEMAS_.cocina.qs.length + 3 && pedidos.every((u) => /\/v1\/gifs\/search\?/.test(u) && /rating=g/.test(u)), '1 · la cocina va primero cuando la Cocina la pide: sus ' + X.GIF_TEMAS_.cocina.qs.length + ' búsquedas a la vez, al endpoint de GIFs con rating g (y 3 temas más)');
  ok(l.length >= 7 && new Set(l.map((x) => x.url)).size === l.length && l.every((x) => X.gifTemaUrlOk_(x.url)), '1 · ' + l.length + ' GIFs distintos de GIPHY');
  ok(!l.some((x) => /VeeFriends|Fight/.test(x.alt)) && l.length === X.gifTemaN_('cocina'), '1 · solo rating g, sin stickers, sin títulos sueltos ni peleas');
  const shows = new Set(l.map((x) => x.alt.replace(/^.*GIF by /, '')));
  ok(shows.size >= 5 && /The Bear/.test(l[0].alt), '1 · por turnos: shows distintos antes de repetir (' + [...shows].join(', ') + ')');
  ok(l.every((x) => /^(empezar|paso|temporizador|emplatar)$/.test(x.m)), '1 · cada GIF guarda su momento');
  const g1 = JSON.parse(props.GIF_TEMAS).cocina;
  ok(g1 && g1.length === l.length && g1.every((x) => x.m), '1 · guardados en GIF_TEMAS con su momento');
  const antes = pedidos.length; X.gifTemas_('cocina');
  ok(pedidos.filter((u, i) => i >= antes && /the%20bear/.test(u)).length === 0, '1 · la segunda vez la cocina no se busca');
  const r = X.gifTemasRobot_({ tema: 'cocina', urls: ['https://evil.example/x.gif'].concat([1, 2, 3, 4, 5, 6].map((i) => 'https://media.giphy.com/media/z' + i + '/giphy.gif')) });
  ok(!r.ok, '1 · el robot no acepta URLs que no sean de GIPHY para la cocina');
  const r2 = X.gifTemasRobot_({ tema: 'cocina', urls: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ url: 'https://media.giphy.com/media/y' + i + '/giphy.gif', alt: 'by The Bear', m: 'paso' })) });
  ok(r2.ok && JSON.parse(props.GIF_TEMAS).cocina.length === 8 && JSON.parse(props.GIF_TEMAS).cocina[0].m === 'paso', '1 · el robot cambia los de la cocina sin PR (de 7 a ' + X.gifTemaN_('cocina') + ', con su momento)');
  ok(!X.gifTemasApi_('otro').ok, '1 · gifTemas solo con sesión de administrador');
}
ok(/case 'gifTemas': return json_\(gifTemasApi_\(ses, body\.tema\)\)/.test(COD), '1 · la acción gifTemas pasa el tema que va primero');

/* ── 2 · un tema que no se llena descansa ── */
{
  const { X, pedidos } = cajaGif({ props: { GIPHY_KEY: 'k' }, giphy: () => [] });
  X.gifTemas_(); const n1 = pedidos.length; X.gifTemas_(); const n2 = pedidos.length; X.gifTemas_();
  ok(n1 === 4 && n2 === 8 && pedidos.length > n2, '2 · los temas que GIPHY no llena descansan 6 h y los siguientes sí se buscan (' + n1 + ' → ' + n2 + ' → ' + pedidos.length + ')');
}

/* ── 3 · la página ── */
function cajaPagina(o) {
  o = o || {};
  const store = {}, pintados = [];
  const el = (tag) => { const n = { tagName: tag, style: {}, children: [], classList: { add() {}, remove() {} }, setAttribute() {}, addEventListener() {}, appendChild(c) { this.children.push(c); c.parentNode = this; return c; }, removeChild() {} }; return n; };
  const oyentes = {};
  const document = { visibilityState: 'visible', documentElement: { clientWidth: 390 }, head: el('head'), body: el('body'), createElement: (t) => { const e = el(t); if (t === 'img') Object.defineProperty(e, 'src', { set(v) { pintados.push(v); if (e.onload) e.onload(); } }); return e; },
    querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
  const window = { addEventListener: (k, f) => { oyentes[k] = f; }, document, innerWidth: 390, innerHeight: 844, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    getComputedStyle: () => ({ paddingTop: '0', paddingRight: '0', paddingBottom: '0', paddingLeft: '0' }), Recetario: o.Recetario || null, AlmaCoccion: o.AlmaCoccion || null };
  let ahora = 1e12; const Reloj = class extends Date {}; Reloj.now = () => ahora;
  const ctx = { window, Date: Reloj, Math, JSON, String, Number, Object, Array, RegExp, Promise, requestAnimationFrame: (f) => f(), setTimeout: (f) => { f(); return 0; } };
  vm.createContext(ctx); vm.runInContext(CG, ctx);
  return { C: window.CocinaGif, window, store, pintados, oyentes, reloj: (s) => { ahora = 1e12 + s * 1000; } };
}
{
  const { C } = cajaPagina(), Rg = C.reglas, M = Rg.momento, N = 8;
  const s = (x) => Object.assign({ abierto: false, pant: 'biblioteca', joule: 'apagado', coccion: false, fase: '', alarma: false, N }, x);
  ok(!Rg.cocinando(s()) && !Rg.cocinando(s({ abierto: true, pant: 'portada' })) && !Rg.cocinando(s({ abierto: true, pant: 'chef' })) && Rg.cocinando(s({ abierto: true, pant: 1 })) && Rg.cocinando(s({ coccion: true })),
    '3 · cocinando: la receta abierta en un paso o una cocción en curso (la biblioteca, la portada y el chef no)');
  ok(M(s(), s({ abierto: true, pant: 'portada' })) === null && M(s({ abierto: true, pant: 2 }), s()) === null && M(s(), s({ joule: 'terminado' })) === null, '3 · fuera del modo cocinando: ningún momento (todo sigue igual)');
  ok(M(s({ abierto: true, pant: 'portada' }), s({ abierto: true, pant: 1 })) === 'empezar' && M(s(), s({ coccion: true, fase: 'calentando' })) === 'empezar', '3 · al empezar a cocinar (el primer paso o la cocción que arranca)');
  ok(M(s({ abierto: true, pant: 2 }), s({ abierto: true, pant: 3 })) === 'paso' && M(s({ abierto: true, pant: 3 }), s({ abierto: true, pant: 2 })) === null && M(s({ abierto: true, pant: 3 }), s({ abierto: true, pant: 3 })) === null, '3 · al terminar un paso (avanzar; volver atrás no)');
  ok(M(s({ coccion: true, fase: 'cocinando' }), s({ coccion: true, fase: 'termino', alarma: true })) === 'temporizador' && M(s({ abierto: true, pant: 6, joule: 'cocinando' }), s({ abierto: true, pant: 6, joule: 'terminado' })) === 'temporizador' &&
    M(s({ coccion: true, fase: 'termino', alarma: true }), s({ coccion: true, fase: 'termino', alarma: true })) === null, '3 · cuando suena el temporizador (una vez)');
  ok(Rg.cocinando(s({ tempo: true })) && M(s({ tempo: true }), s({ tempo: true, tsuena: 't1' })) === 'temporizador', '3 · un temporizador de Alma contando en la Cocina también es cocinar, y cuando suena es su momento');
  ok(M(s({ abierto: true, pant: 7 }), s({ abierto: true, pant: N })) === 'emplatar', '3 · al emplatar (el último paso, «¡Buen provecho!»)');
  ok(Rg.PAUSA_COCINA >= 90000 && Rg.puede(0, 1e12) && !Rg.puede(1e12, 1e12 + 89000) && Rg.puede(1e12, 1e12 + 90000), '3 · nunca seguidos: 90 s mínimo entre GIFs (' + Rg.PAUSA_COCINA / 1000 + ' s)');
  /* nunca tapa: con lo que se ve en el teléfono y en el iPad */
  const chip = { x: 120, y: 14, w: 150, h: 32 }, atras = { x: 12, y: 10, w: 44, h: 44 }, sub = { x: 0, y: 560, w: 390, h: 170 }, linea = { x: 0, y: 730, w: 390, h: 70 }, roca = { x: 300, y: 740, w: 70, h: 70 };
  const p = Rg.lugar(390, 844, { t: 47, r: 0, b: 34, l: 0 }, [chip, atras, sub, linea, roca].map((r) => Object.assign({}, r, { y: r.y + 47 })));
  const choca = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  ok(p && ![chip, atras, sub, linea, roca].some((r) => choca(p, Object.assign({}, r, { y: r.y + 47 }))) && p.w <= 150, '3 · en el teléfono va chico a una esquina de arriba sin tapar el paso, la línea, el chip del Joule, la flecha ni la roca (' + (p && [p.x, p.y, p.w, p.h].join(',')) + ')');
  const espera = { x: 0, y: 0, w: 390, h: 760 };
  ok(Rg.lugar(390, 844, { t: 47, r: 0, b: 34, l: 0 }, [espera, linea]) === null, '3 · si el temporizador (o el término) ocupa la pantalla, no hay lugar: el GIF no sale');
  const pi = Rg.lugar(1180, 820, { t: 24, r: 0, b: 20, l: 0 }, [{ x: 472, y: 240, w: 236, h: 236 }, { x: 0, y: 560, w: 1180, h: 160 }]);
  ok(pi && pi.w === 220 && pi.y < 240, '3 · en el iPad, un poco más grande, arriba y lejos del halo de la Pantalla de cocción');
  ok(/\.rc \.escenaC \.sub/.test(Rg.EVITAR_DOC) && /\.rc \.linea/.test(Rg.EVITAR_DOC) && /joulev \.media/.test(Rg.EVITAR_DOC) && /termino \.media/.test(Rg.EVITAR_DOC) && /ingredientes/.test(Rg.EVITAR_DOC) && /\.cc-alma/.test(Rg.EVITAR_CC) && /\.cc-txt/.test(Rg.EVITAR_CC) && /\.cc-fin/.test(Rg.EVITAR_CC),
    '3 · lo que nunca tapa: el paso, la línea de escenas, la espera del Joule, el término, los ingredientes y, en la Pantalla de cocción, Alma con su halo, el tiempo y los botones');
  const L = [{ url: 'https://media.giphy.com/media/a/giphy.gif', m: 'empezar' }, { url: 'https://media.giphy.com/media/b/giphy.gif', m: 'emplatar' }, { url: 'https://media.giphy.com/media/c/giphy.gif', m: 'emplatar' }, { url: 'https://evil.example/x.gif', m: 'paso' }];
  ok(Rg.elegir(L, 'emplatar', []).url.endsWith('/b/giphy.gif') && Rg.elegir(L, 'emplatar', [L[1].url]).url.endsWith('/c/giphy.gif') && Rg.elegir(L, 'paso', []).url.endsWith('/a/giphy.gif') && Rg.elegir([L[3]], 'paso', []) === null,
    '3 · elige uno del momento sin repetir; si no hay de ese momento, otro; nunca una URL que no sea de GIPHY');
  ok(!/notoemoji|gifb-emoji|[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(CG), "3 · nunca emojis (ni imágenes de emoji ni caracteres)");
}
{
  /* de punta a punta: el catálogo del Hub, el modo cocinando y la pausa */
  let est = { abierto: false, pant: 'biblioteca', joule: 'apagado' };
  const hubPedidos = [];
  const cat = { ok: true, temas: { cocina: { gifs: [{ url: 'https://media.giphy.com/media/e1/giphy.gif', m: 'empezar', alt: 'Fx Cooking GIF by The Bear' }, { url: 'https://media.giphy.com/media/p1/giphy.gif', m: 'paso' }, { url: 'https://media.giphy.com/media/t1/giphy.gif', m: 'temporizador' }, { url: 'https://media.giphy.com/media/t2/giphy.gif', m: 'temporizador' }, { url: 'https://media.giphy.com/media/x1/giphy.gif', m: 'emplatar' }, { url: 'https://evil.example/z.gif', m: 'paso' }] } } };
  const caja = cajaPagina({ Recetario: { estado: () => est, PASOS: new Array(9) } });
  const { C, pintados, store, reloj, oyentes } = caja;
  const espera = () => new Promise((ok) => setImmediate(ok));
  (async () => {
    C.mirar(); ok(pintados.length === 0, '3 · sin montar, no hace nada');
    C.montar({ hub: (a, b) => { hubPedidos.push([a, b]); return Promise.resolve(cat); } });
    await espera();
    ok(hubPedidos.length === 1 && hubPedidos[0][0] === 'gifTemas' && hubPedidos[0][1].tema === 'cocina' && JSON.parse(store.sa_cocina_gifs).gifs.length === 5, '3 · pide el tema «cocina» al Hub una vez y lo guarda en el aparato (sin la URL que no es de GIPHY)');
    reloj(0); C.mirar();                        // la primera vez solo mira
    est = { abierto: true, pant: 'portada' }; C.mirar(); await espera();
    ok(pintados.length === 0, '3 · en la portada de la receta todavía no se cocina: nada');
    est = { abierto: true, pant: 1 }; ok(C.mirar() === 'empezar', '3 · el primer paso: «empezar»'); await espera();
    ok(pintados.length === 1 && /e1/.test(pintados[0]) && +store.sa_cocina_gif_ult > 0, '3 · sale el GIF de empezar (The Bear) y se anota la hora');
    reloj(30); est = { abierto: true, pant: 2 }; C.mirar(); await espera();
    ok(pintados.length === 1, '3 · un paso a los 30 s: sin GIF (la pausa)');
    reloj(95); est = { abierto: true, pant: 3 }; C.mirar(); await espera();
    ok(pintados.length === 2 && /p1/.test(pintados[1]), '3 · otro paso a los 95 s: el GIF del paso');
    reloj(200); est = { abierto: false, pant: 'biblioteca' }; C.mirar(); await espera();
    oyentes['alma-temporizador']({ detail: { primero: { id: 't1', fin: 1e12 + 260 * 1000 } } }); await espera();
    ok(pintados.length === 3, '3 · Juan pone un temporizador de Alma en la Cocina (evento «alma-temporizador»): empieza a cocinar, su GIF');
    reloj(300); oyentes['alma-temporizador']({ detail: { primero: { id: 't1', fin: 1e12 + 260 * 1000 } } }); await espera();
    ok(pintados.length === 4 && /\/t\d\//.test(pintados[3]) && pintados[3] !== pintados[2], '3 · y cuando suena: un GIF del temporizador (sin repetir el anterior)');
    reloj(500); oyentes['alma-temporizador']({ detail: { primero: null } }); await espera();
    est = { abierto: false, pant: 'biblioteca' }; C.momento('temporizador'); await espera();
    ok(pintados.length === 4, '3 · fuera del modo cocinando, ni el aviso de otro temporizador pone GIF');
    process.exit(fallo);
  })().catch((e) => { ok(false, '3 · de punta a punta: ' + e.message); process.exit(1); });
}

/* ── 4 · la Cocina lo usa; lo demás no cambia ── */
ok(/<script src="\.\.\/js\/alma-cocina-gif\.js\?v=[^"]+"><\/script>/.test(CO) && /function contar\(ya\) \{[^\n]*CocinaGif\.mirar\(\)/.test(CO) && /CocinaGif\.montar\(\{ hub: hub \}\)/.test(CO), '4 · alma/cocina.html carga el GIF de la cocina, le da su sesión y lo mira en cada cambio');
ok(/PAUSA_ANCHA = 300000, PAUSA_TEL = 600000/.test(AGIF) && !/cocina/i.test(AGIF), '4 · la broma de siempre (js/alma-gif.js) no cambia: 5 min de pausa (10 en el teléfono)');
