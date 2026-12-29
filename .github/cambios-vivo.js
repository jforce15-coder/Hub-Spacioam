/* Cambios en vivo (alma/progreso.html?cambios=1, js/cambios-vivo.js). Decisión 143 (docs/decisiones/143-progreso-por-secciones.md). Sin red, con un GitHub y un Hub de mentira, corre
   las funciones de verdad:
   1. unido = Listo, abierto = En proceso, cerrado sin unir = Cerrado; lo que no es un cambio nuestro en GitHub no entra;
   2. los 10 días con hoy salen en la hora del aparato (también al cambiar de horario);
   3. «Te espera» y «Frenado» solo si lo dice el Hub; con varios cambios abiertos no se acusa a ninguno;
   4. el lector: todo la primera vez, después solo lo movido; si GitHub corta o contesta a medias, la hora no se mueve, no se
      pierde nada, espera lo que GitHub pide y sigue donde quedó; nunca más de 9 búsquedas por minuto;
   5. la copia del teléfono guarda solo lo público, y la página carga este archivo solo en ?cambios=1.
   node .github/cambios-vivo.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
if (process.env.TZ !== 'Europe/Madrid') process.exit(require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { TZ: 'Europe/Madrid' }), stdio: 'inherit' }).status);
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::Cambios en vivo · ' + m); fallo = 1; } };
const MIN = 60000, H = 60 * MIN, T0 = new Date(2026, 11, 29, 21, 30).getTime();
let AHORA = T0;
class Reloj extends Date { constructor(...a) { if (a.length) super(...a); else super(AHORA); } static now() { return AHORA; } }
const LS = {}, w = { Date: Reloj, setTimeout: () => 0, clearTimeout() {}, AbortController, console, localStorage: { getItem: (k) => (k in LS ? LS[k] : null), setItem: (k, v) => { LS[k] = v; } } }; w.window = w;
vm.createContext(w); ['js/sa-copia.js', 'js/cambios-vivo.js'].forEach((f) => vm.runInContext(leer(f), w, { filename: f }));
const { deGitHub, dias, vista, esperaHasta, enlace, app } = w.SACambios.puro, iso = (t) => new Date(t).toISOString();
const G = (n, o) => Object.assign({ html_url: 'https://github.com/jforce15-coder/Hub-Spacioam/pull/' + n, title: 'Cambio de ejemplo ' + n, state: 'open', updated_at: iso(T0 - n * MIN), closed_at: null, pull_request: { merged_at: null } }, o || {});

/* 1 */
const u = deGitHub(G(1, { state: 'closed', closed_at: iso(T0 - H), pull_request: { merged_at: iso(T0 - H) } })), c = deGitHub(G(2, { state: 'closed', closed_at: iso(T0 - 2 * H) }));
ok(u.e === 'l' && u.f === T0 - H && deGitHub(G(3)).e === 't' && c.e === 'd' && c.f === T0 - 2 * H, '1 · unido es Listo con la hora en que se unió, abierto es En proceso y cerrado sin unir es Cerrado');
ok([G(4, { html_url: 'https://github.com.malo.test/jforce15-coder/x/pull/4' }), G(4, { html_url: 'javascript:alert(1)' }), G(4, { html_url: 'https://github.com/otro/x/pull/4' }), G(4, { state: 'raro' }), G(4, { updated_at: '' }), null].every((x) => deGitHub(x) === null), '1 · otra página, otro dueño, un estado raro o sin fecha: no entra');
ok(enlace({ a: '../../x"', n: '7' }).startsWith('https://github.com/jforce15-coder/..%2F..%2Fx%22/pull/7'), '1 · el enlace se arma aquí y solo puede ir a GitHub');
ok(app('Epi-spacioam') === 'Epi' && app('hola-spacioam') === 'Hola' && app('Hub-Spacioam') === 'Hub' && app('repo-nuevo') === 'repo-nuevo', '1 · cada app con su nombre, y una nueva sale con el de su repo');
/* 2 */
const D = dias(T0), O = dias(new Date(2026, 9, 27, 0, 5).getTime());
ok(D.length === 10 && D[9].k === '2026-12-29' && D[0].k === '2026-12-20' && new Date(D[0].desde).getHours() === 0, '2 · diez días con hoy, desde la medianoche del aparato');
ok(new Set(O.map((d) => d.k)).size === 10 && O[9].k === '2026-10-27' && O[0].k === '2026-10-18', '2 · con el cambio de horario no se repite ni se salta un día');
/* 3 */
const url = (n) => 'https://github.com/jforce15-coder/Hub-Spacioam/pull/' + n, L3 = [1, 2, 3, 4, 5].map((n) => deGitHub(G(n))).concat(deGitHub(G(6, { state: 'closed', closed_at: iso(T0), pull_request: { merged_at: iso(T0) } })));
const P3 = [{ id: 'a', grupo: 'decision', accion: { pregunta: '¿A o B?' }, etapa: {}, prs: [url(1), url(6)] }, { id: 'b', grupo: 'frenada', motivo: 'Falta un dato', etapa: {}, prs: [url(2), url(6)] }, { id: 'c', grupo: 'frenada', motivo: 'Pausa', etapa: {}, prs: [url(3), url(4)] }, { id: 'd', grupo: 'trabajando', etapa: { t: 'Chocó con otro cambio', frase: 'Se arregla' }, prs: [url(5)] }];
const v = vista(L3, P3), e3 = (n) => v.find((x) => x.n === n);
ok(e3(1).e === 'j' && e3(1).p === '¿A o B?' && e3(1).id === 'a' && e3(2).e === 'f' && e3(2).p === 'Falta un dato', '3 · te espera y frenado salen del Hub, con su pregunta y su motivo');
ok(e3(3).e === 't' && e3(4).e === 't' && /Su pedido está frenado: Pausa/.test(e3(3).p), '3 · con dos cambios abiertos se dice del pedido, no de uno');
ok(e3(5).e === 't' && /Chocó/.test(e3(5).p) && e3(6).e === 'l' && !e3(6).p, '3 · un choque se dice sin inventar un estado, y lo unido es Listo aunque su pedido espere');
ok(vista(L3, null).every((x) => !'jf'.includes(x.e)), '3 · sin el Hub nadie espera ni está frenado');
/* 4 */
ok(esperaHasta(403, (h) => (h === 'x-ratelimit-reset' ? String((T0 + 40000) / 1000) : null), T0) === T0 + 41000 && esperaHasta(429, (h) => (h === 'retry-after' ? '90' : null), T0) === T0 + 90000 && esperaHasta(403, () => null, T0) === T0 + MIN && esperaHasta(500, () => null, T0) === 0, '4 · espera lo que dice GitHub, o un minuto');
(async () => {
  let base = Array.from({ length: 230 }, (_, i) => G(i + 1, { updated_at: iso(T0 - (230 - i) * 30 * MIN) })), pedidas = [], modo = () => null;
  w.fetch = async (dir, op) => {
    const q = new URL(dir), m = /updated:>=(\S+)/.exec(q.searchParams.get('q'))[1]; pedidas.push(m);
    if (!dir.startsWith('https://api.github.com/search/issues?') || op.headers || op.credentials !== 'omit') throw new Error('pedido raro');
    const x = modo(pedidas.length); if (x) return x;
    const l = base.filter((g) => Date.parse(g.updated_at) >= Date.parse(m)).sort((a, b) => Date.parse(a.updated_at) - Date.parse(b.updated_at));
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ total_count: l.length, items: l.slice(0, 100) }) };
  };
  const no = (status, h) => ({ ok: false, status, headers: { get: (k) => (h || {})[k] || null } });
  let g = null; const nuevo = (copia) => w.SACambios.lector({ copia, guardar: (d) => { g = w.SACopia.guardar('sa_foto:alma:2:cambios:bot@x', 'cambios', d); } });
  let l = nuevo(); await Promise.all([l.leer(), l.leer()]);
  ok(l.lista.length === 230 && pedidas.length === 3 && l.hora === T0 && !l.falla, '4 · la primera vez trae todo (230 en 3 páginas) y dos lecturas a la vez son una');
  pedidas = []; AHORA += MIN; base[0] = G(1, { state: 'closed', updated_at: iso(AHORA), closed_at: iso(AHORA), pull_request: { merged_at: iso(AHORA) } });
  await l.leer(); ok(pedidas.length === 1 && Date.parse(pedidas[0]) > T0 - H && l.lista.find((x) => x.n === 1).e === 'l' && l.lista.length === 230 && l.hora === AHORA, '4 · un minuto después, una sola búsqueda con lo que se movió');
  const h0 = l.hora; pedidas = []; AHORA += MIN; modo = () => no(403, { 'x-ratelimit-reset': String((AHORA + 5 * MIN) / 1000) });
  await l.leer(); AHORA += MIN; await l.leer(); ok(pedidas.length === 1 && l.falla === 'tope' && l.hora === h0 && l.lista.length === 230, '4 · si pide esperar: no insiste, la hora no se mueve y queda lo último');
  AHORA += 6 * MIN; modo = () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ incomplete_results: true, items: [] }) });
  await l.leer(); ok(l.falla === 'medias' && l.hora === h0, '4 · una respuesta a medias no cuenta como al día');
  modo = () => null; await l.leer(); ok(!l.falla && l.hora === AHORA, '4 · al volver GitHub, se pone al día');
  AHORA += 2 * MIN; pedidas = []; modo = (n) => (n === 2 ? no(500) : null); l = nuevo(); await l.leer();
  ok(l.falla === 'red' && !l.hora && l.lista.length === 100, '4 · si se corta a media primera lectura, lo que llegó queda y no dice «al día»');
  modo = () => null; const desde = l.tope; await l.leer(); ok(l.lista.length === 230 && Date.parse(pedidas[2]) === desde - 5 * MIN, '4 · y la siguiente sigue donde se quedó, sin saltarse nada');
  AHORA += 2 * MIN; base = base.slice(20); await l.leer(); const antes = l.lista.length; AHORA += 61 * MIN; await l.leer();
  ok(antes === 230 && l.lista.length === 210, '4 · cada hora lee todo otra vez y quita lo que GitHub ya no enseña');
  AHORA += 2 * MIN; pedidas = []; for (let i = 0; i < 20; i++) { l.espera = 0; await l.leer(); } ok(pedidas.length === 9, '4 · nunca más de 9 búsquedas por minuto');
  /* 5 */
  const sucio = w.SACopia.cambios({ hora: T0, tope: T0, todo: T0, pedidos: ['secreto'], lista: [Object.assign(deGitHub(G(1)), { p: 'secreto', id: 'secreto' }), { e: 'j', a: 'x', n: 1, f: 1, m: 1 }, { e: 'l', a: '../x', n: 1, f: 1, m: 1 }] });
  ok(sucio.lista.length === 1 && !/secreto/.test(JSON.stringify(sucio)) && w.SACopia.cambios({ lista: [] }) === null, '5 · la copia guarda solo lo público de GitHub, nada de lo que dice el Hub');
  const f = w.SACopia.leer('sa_foto:alma:2:cambios:bot@x'); pedidas = []; const l2 = nuevo(f.datos); AHORA += MIN;
  ok(l2.lista.length === 210 && l2.hora === f.datos.hora, '5 · al volver, sale al instante lo último con su hora'); await l2.leer(); ok(pedidas.length === 1, '5 · y solo pide lo nuevo');
  AHORA = T0 + 12 * 24 * H; await l2.leer(); ok(!l2.lista.length && l2.hora, '5 · lo de hace más de 10 días sale de la lista');
  const js = leer('js/cambios-vivo.js'), pag = leer('alma/progreso.html');
  ok(!/innerHTML|insertAdjacentHTML|document\.write|token|authorization/i.test(js.replace(/\/\*[\s\S]*?\*\//g, '')), '5 · los títulos nunca entran como HTML y no hay ninguna llave');
  ok(!/<script[^>]*cambios-vivo/.test(pag) && /if \(CAMBIOS\) pintarCambios\(\);/.test(pag) && /href="progreso\.html\?cambios=1"/.test(pag) && /href="progreso\.html\?cambios=1"/.test(leer('alma/proyectos.html')), '5 · solo se carga en ?cambios=1, y se entra desde Progreso y desde Proyectos');
  process.exit(fallo);
})().catch((e) => { console.log('::error::Cambios en vivo · ' + e.stack); process.exit(1); });
