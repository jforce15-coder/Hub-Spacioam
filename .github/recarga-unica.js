/* Una sola Recarga y la Caja negra (Juan, 5-dic-2026: «crashes» del Hub; abre una notificación, se cierra la conversación,
   se actualiza y vuelve al inicio). Nadie sabía qué recargaba la página: había location.reload sueltos en seis archivos.
   1) Ninguna página ni archivo llama location.reload / location.replace(location.href) / history.go(0) directo: se usa
      SARecarga.recargar(motivo) o SARecarga.ir(url, motivo) (js/sa-sesion.js), que dejan el motivo en la caja negra.
   2) Con dobles del navegador: la caja negra distingue una navegación, una recarga con su dueño, la página que murió sin
      cerrarse (a la vista o en segundo plano) y la app que iOS cerró; y no guarda ids ni textos.
   node .github/recarga-unica.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

/* ── 1 · Nadie más recarga ── */
const SALTA = /^(\.git|\.github|node_modules|apps-script|vendor|kindle|traslado|tools|infra|correo-puente|vigia-correo|specs|playbooks|docs)$/;
const MAL = [/\blocation\.reload\s*\(/, /\blocation\s*\[\s*["']reload["']\s*\]/, /\blocation\.(replace|assign)\s*\(\s*(window\.|w\.|self\.)?location\.href\s*\)/, /\bhistory\.go\s*\(\s*0?\s*\)/, /\blocation\.href\s*=\s*(window\.|w\.)?location\.href\b/];
const malos = [];
(function recorrer(dir) {
  for (const n of fs.readdirSync(dir)) {
    if (SALTA.test(n)) continue;
    const f = path.join(dir, n), st = fs.statSync(f);
    if (st.isDirectory()) { recorrer(f); continue; }
    if (!/\.(js|html|jsx|mjs)$/.test(n)) continue;
    const rel = path.relative(RAIZ, f);
    fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      if (!MAL.some(r => r.test(l)) || /^\s*(\*|\/\/|\/\*|<!--)/.test(l)) return;   // los comentarios no recargan
      if (rel === 'js/sa-sesion.js' && /function (recargar|ir)\((url, )?motivo\)/.test(l)) return;   // la única
      malos.push(rel + ':' + (i + 1) + ' → ' + l.trim().slice(0, 120));
    });
  }
})(RAIZ);
ok(!malos.length, 'nadie recarga la página por su cuenta' + (malos.length ? ':\n  ' + malos.join('\n  ') +
  '\n  En su lugar: SARecarga.recargar("quién y por qué") o SARecarga.ir(url, "quién y por qué") (js/sa-sesion.js), así la caja negra sabe quién recargó.' : ''));

/* ── 2 · La caja negra, con dobles ── */
const SES = fs.readFileSync(path.join(RAIZ, 'js', 'sa-sesion.js'), 'utf8');
function almacen(o) { const d = Object.assign({}, o || {}); return { getItem: k => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: k => { delete d[k]; }, _d: d }; }
function pagina(o) {
  o = o || {};
  const ls = o.ls || almacen(), ss = o.ss || almacen(), oy = {}, enviados = [], st = { recargas: 0, reemplazos: [] };
  const doc = { cookie: '', visibilityState: o.vis || 'visible', addEventListener: (k, f) => { (oy['d:' + k] = oy['d:' + k] || []).push(f); },
    querySelector: () => null, getElementsByTagName: () => ({ length: 1234 }), getElementById: () => null, createElement: () => ({}), head: { appendChild: () => {} } };
  const loc = { host: o.host || 'hub.spacioam.com', hostname: o.host || 'hub.spacioam.com', pathname: o.ruta || '/', search: o.search || '', href: 'https://hub.spacioam.com' + (o.ruta || '/') + (o.search || ''),
    reload: () => { st.recargas++; }, replace: u => { st.reemplazos.push(u); } };
  const win = { localStorage: ls, sessionStorage: ss, addEventListener: (k, f) => { (oy['w:' + k] = oy['w:' + k] || []).push(f); },
    matchMedia: () => ({ matches: !!o.app }), setInterval: () => 1, clearInterval: () => {}, navigator: {},
    fetch: (u, i) => { enviados.push(JSON.parse(i.body)); return Promise.resolve({ json: () => Promise.resolve({ ok: true }) }); } };
  win.window = win;
  const ctx = Object.assign(win, { document: doc, location: loc, navigator: { standalone: !!o.app }, Date, Math, JSON, String, Number, Array, Object, RegExp, Promise, Error, console,
    performance: { getEntriesByType: () => [{ type: o.nav || 'navigate' }] }, setTimeout: f => { (st.timers = st.timers || []).push(f); return 1; }, clearTimeout: () => {},
    URLSearchParams, history: { state: null, replaceState: (a, b, u) => { st.direccion = u; } },
    atob: s => Buffer.from(s, 'base64').toString('binary'), escape, decodeURIComponent, encodeURIComponent, Event: function () {}, Response: function () {}, Blob: function () {} });
  vm.createContext(ctx); vm.runInContext(SES, ctx);
  const caja = () => JSON.parse(ls.getItem('sa_caja') || '[]');
  return { win, st, ls, ss, oy, caja, enviados, fin: () => (oy['w:pagehide'] || []).forEach(f => f({})) };
}
(async () => {
  let p = pagina({ ruta: '/' });
  ok(p.caja()[0].c === 'arranque', 'abrir la página de cero: «arranque»');
  p.fin();
  let q = pagina({ ls: p.ls, ss: p.ss, ruta: '/alma/inicio.html', search: '?conv=12345678' });
  ok(q.caja()[1].c === 'navegacion' && q.caja()[1].a === 'hub/alma/inicio.html', 'tocar un enlace: «navegacion», y la ruta va sin ?conv= ni ids');
  /* La app de iPhone cambió por la vista liviana una página que iOS mató (alma-app ProcesoMuertoReglas): muerto=1&desde=… */
  const m = pagina({ ruta: '/alma/inicio.html', search: '?conv=HM00000000&muerto=1&desde=hub/' });
  const mc = m.caja()[0];
  ok(mc.c === 'proceso_muerto' && mc.d.desde === 'hub/' && mc.d.app === 1, 'la vista liviana tras la muerte de la raíz: «proceso_muerto» desde hub/');
  ok(m.st.direccion === '/alma/inicio.html?conv=HM00000000', 'la marca se borra de la dirección y la conversación se queda');
  const m2 = pagina({ ruta: '/alma/inicio.html', search: '?muerto=1&desde=hub/<x>"y' });
  ok(m2.caja()[0].d.desde === 'hub/xy', 'la ruta que llega se limpia (solo letras, números y / . _ - :)');
  q.win.SARecarga.recargar('version: la página cambió');
  ok(q.st.recargas === 1, 'SARecarga.recargar recarga');
  let r = pagina({ ls: q.ls, ss: q.ss, ruta: '/alma/inicio.html', nav: 'reload' });
  const ur = r.caja().pop();
  ok(ur.c === 'recarga' && /^version/.test(ur.d.quien), 'la carga siguiente dice «recarga» y quién la pidió (version)');
  /* Murió sin pagehide estando a la vista: la próxima carga de la misma pestaña lo ve. */
  let s = pagina({ ls: r.ls, ss: r.ss, ruta: '/', nav: 'reload' });
  const us = s.caja().pop();
  ok(us.c === 'proceso_muerto' && us.d.primer_plano === true, 'la página anterior no se cerró y estaba a la vista: «proceso_muerto» en primer plano (un crash)');
  /* Otra vista viva de la app (la roca en su propia vista) late hace menos de 15 s: no es la app reabierta. */
  let t0 = pagina({ ls: almacen(Object.assign({}, s.ls._d)), ss: almacen(), ruta: '/alma/roca.html', app: true });
  ok(t0.caja().pop().c === 'arranque', 'otra vista de la app que sigue viva (latió hace poco) no cuenta como «app_reabierta»');
  /* La app de la pantalla de inicio se abrió de cero y la vez anterior no se cerró (calló hace 1 min). */
  const vv = JSON.parse(s.ls.getItem('sa_caja_viva')); Object.keys(vv).forEach(k => { vv[k].b -= 60000; }); s.ls.setItem('sa_caja_viva', JSON.stringify(vv));
  let t = pagina({ ls: s.ls, ss: almacen(), ruta: '/', app: true });
  ok(t.caja().pop().c === 'app_reabierta', 'la app se abrió de cero y la vez anterior no cerró: «app_reabierta»');
  let u = pagina({ ls: t.ls, ss: almacen(), ruta: '/', nav: 'reload' });
  ok(u.caja().pop().c === 'recarga_sin_dueno', 'el navegador recargó sin que el código lo pidiera: «recarga_sin_dueno»');
  /* Envío: solo con sesión, en lote, y lo raro sale. */
  ok(!u.enviados.length, 'sin sesión no se manda nada');
  const conSes = almacen({ sa_auth: 'abc.def' });
  let v = pagina({ ls: conSes, ss: almacen(), ruta: '/', nav: 'reload' });
  (v.st.timers || []).forEach(f => f()); await new Promise(r0 => setImmediate(r0)); await new Promise(r0 => setImmediate(r0));
  const e0 = v.enviados[0] || {};
  ok(e0.action === 'cajaNegra' && e0.hub === 1 && Array.isArray(e0.eventos) && e0.eventos.length, 'con sesión manda el lote al Hub (cajaNegra)');
  ok(!/12345678|conv=/.test(JSON.stringify(v.enviados)), 'lo que se manda no lleva ids ni ?conv=');
  process.exit(fallo);
})().catch(e => { console.log('::error::' + (e.stack || e)); process.exit(1); });
