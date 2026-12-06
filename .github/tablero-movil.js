/* El Tablero del teléfono (Juan, 4-dic-2026: «Esta pantalla debe cambiarse. Nosotros ya tenemos un dashboard del iPad…
   exactamente lo mismo, solo que la versión móvil. Mismo diseño, mismo concepto»). Sin navegador, con dobles:
   1. La hoja de ejemplo no vuelve: alma/inicio.html no tiene «Vista de ejemplo», ni #tb-hoja, ni tarjetas fijas (.tb-b).
      El botón Tablero abre el bento del iPad (AlmaBento.movil); en el iPad vuelve a entrar el del reposo (AlmaBento.mostrar).
   2. El mismo código: js/alma-bento.js arma el teléfono con las piezas del reposo del iPad (piezasReposo), no con una copia.
      Corrido con dobles a 390×844 salen las mismas tarjetas que el iPad (1024×1366), con la imagen primero, en 2 columnas
      (lo corto en 1, lo largo en las 2), y tocar «Necesita tu sí», «Avisos» o «Tus áreas» abre lo mismo que en el iPad.
   3. El botón roca siempre a la vista (ley de Juan, 4-dic-2026: «en cualquier pantalla… siempre tiene que estar el botón
      roca de Alma presente y visible»): el Tablero va DENTRO de la capa de la roca (sa-nav .san-ov), debajo de ella, sin
      z-index ni position: fixed; la roca baja a la esquina con su tamaño de botón (74 px) y, con el Tablero abierto, la
      barra (que va encima de la capa de Alma) se va con visibility, no solo con opacity (seguía tapando los toques).
   4. Tocar Tablero en el iPad siempre deja un tablero a la vista (Juan, 5-dic-2026: «Intenté abrir el tablero en el iPad y aún
      no me aparece»): en los tamaños del iPad (vertical y horizontal), con datos de administrador y sin datos, el botón deja
      tarjetas a la vista: en horizontal el bento de la roca vuelve a entrar con «● Tablero» arriba; en vertical, el de 2
      columnas. Sin datos, la imagen del día con «Todo al día» (nunca nada). Antes, en horizontal sin datos no pasaba nada y
      con datos el bento ya estaba: tocar no cambiaba lo que se veía.
   node .github/tablero-movil.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const BENTO = leer('js/alma-bento.js'), INI = leer('alma/inicio.html');

/* 1 · la hoja de ejemplo no vuelve */
ok(!/Vista de ejemplo/i.test(INI) && !/id="tb-hoja"|id="tb-rej"|class="tb-b\b|\.tb-b\s*\{|class="tb-cerrar/.test(INI),
  '1 · sin la hoja de ejemplo: ni «Vista de ejemplo», ni #tb-hoja, ni las tarjetas fijas (usa el bento del iPad: AlmaBento.movil)');
const TB = INI.slice(INI.indexOf('/* El botón del Tablero y la física'));
const abrir = (TB.match(/function abrir\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/if \(AlmaBento\.ancho\(\) && AlmaBento\.mostrar\(\)\) return;/.test(abrir) && /AlmaBento\.movil\(true, \{ cerrar: cerrar \}\)/.test(abrir) && /toque\(\$\("tb-b-tablero"\), abrir\)/.test(INI),
  '1 · el botón Tablero: en el teléfono abre el bento del iPad en 2 columnas; en el iPad vuelve a entrar el bento de la roca');

/* 2 · el mismo código del iPad */
ok(/function movilPiezas\(\) \{ return piezasTablero\(\); \}/.test(BENTO) && /function piezasTablero\(\) \{ return piezasReposo\(\) \|\|/.test(BENTO) && !/function piezasTablero[^\n]*(lista\("|piezaFamilia\()/.test(BENTO),
  '2 · el teléfono usa las piezas del reposo del iPad (piezasReposo), sin armar las suyas');

function nodo(tag) {
  const n = { tagName: String(tag).toUpperCase(), children: [], style: { setProperty(k, v) { this[k] = v; } }, attrs: {}, textContent: '', hidden: false, offsetHeight: 0, offsetTop: 0, parentNode: null,
    classList: { _s: new Set(), add(...c) { c.forEach((x) => this._s.add(x)); }, remove(...c) { c.forEach((x) => this._s.delete(x)); }, contains(c) { return this._s.has(c); }, toggle(c, on) { if (on === undefined ? !this._s.has(c) : on) this._s.add(c); else this._s.delete(c); } },
    appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.children.push(c); c.parentNode = this; return c; }, insertBefore(c) { return this.appendChild(c); },
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; }, remove() { if (this.parentNode) this.parentNode.removeChild(this); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null }, addEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }), getClientRects: () => [],
    querySelectorAll(sel) { return buscar(this, sel); }, querySelector(sel) { return buscar(this, sel)[0] || null; } };
  Object.defineProperty(n, 'className', { get() { return [...n.classList._s].join(' '); }, set(v) { n.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); } });
  Object.defineProperty(n, 'innerHTML', { get() { return ''; }, set(v) { n.children.forEach((c) => { c.parentNode = null; }); n.children = []; } });
  return n;
}
function todos(n, out) { out = out || []; (n.children || []).forEach((c) => { out.push(c); todos(c, out); }); return out; }
/* selectores simples: la última clase de cada alternativa (".a .b.on" → .b con .on) */
function buscar(raiz, sel) {
  const alts = String(sel).split(',').map((s) => s.trim().split(/\s+/).pop()).map((u) => (u.match(/\.[\w-]+/g) || []).map((c) => c.slice(1)));
  return todos(raiz).filter((e) => e.classList && alts.some((cs) => cs.length && cs.every((c) => e.classList.contains(c))));
}
function caja(W, H, datos) {
  const body = nodo('body'), raiz = nodo('html'), ov = nodo('div'); ov.className = 'san-ov escena on quieta'; body.appendChild(ov); raiz.clientWidth = W;
  const document = { body, documentElement: raiz, createElement: nodo, createTextNode: (t) => ({ textContent: t, parentNode: null }), visibilityState: 'visible',
    querySelector: (s) => (/san-ov$/.test(s) ? ov : buscar(body, s)[0] || null), querySelectorAll: (s) => buscar(body, s), getElementById: () => null };
  const window = { innerWidth: W, innerHeight: H, matchMedia: () => ({ matches: false }), addEventListener() {}, getComputedStyle: () => ({ paddingTop: '0', paddingRight: '0', paddingBottom: '0', paddingLeft: '0', opacity: '1' }),
    SANav: { datos: () => datos }, ALMA: null, SAAuth: null };
  const store = {}, ctx = { window, document, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, getComputedStyle: window.getComputedStyle,
    requestAnimationFrame: (f) => f(), setTimeout: (f) => f(), clearTimeout() {}, setInterval() {}, Date, Math, JSON, String, Number, Object, Array, RegExp, fetch: () => Promise.reject(new Error('sin red')) };
  vm.createContext(ctx); vm.runInContext(BENTO, ctx);
  return { B: window.AlmaBento, ov, raiz };
}
const DATOS = { pend: { atencion: [{ id: 'p1', titulo: 'Aprobar la limpieza extra', area: 'proposito' }] }, noti: { items: [{ titulo: 'Llegada confirmada' }] } };
const AREAS = { ok: true, areas: [{ k: 'proposito', n: 'Propósito', proyectos: [1] }, { k: 'finanzas', n: 'Finanzas', proyectos: [] }],
  vida: { agenda: { eventos: [{ t: 'Llamada con el equipo', dia: 'hoy', h: '10:00', fin: new Date(Date.now() + 3600e3).toISOString() }] }, familia: { lleva: 'Papá', casa: 'Mamá', frase: 'Con calma.' } } };
const etiqueta = (c) => { const k = buscar(c, '.tvb-k')[0] || buscar(c, '.bv-pie')[0]; return k ? (k.textContent || (k.children[0] || {}).textContent || '') : ''; };
/* el iPad: el bento del reposo alrededor de la roca */
const ipad = caja(1366, 1024, DATOS), abiertoIpad = [];
ipad.B.iniciar({ abrir: (q) => abiertoIpad.push(q) }); ipad.B.areas(AREAS);
const enIpad = [...new Set(buscar(ipad.ov, '.bv-c').map(etiqueta).filter(Boolean))].sort();
/* el teléfono: el Tablero */
const tel = caja(390, 844, DATOS), abiertoTel = [];
tel.B.iniciar({ abrir: (q) => abiertoTel.push(q) }); tel.B.areas(AREAS);
ok(!tel.B.ancho() && buscar(tel.ov, '.bv-c').length === 0, '2 · en el teléfono no hay bento alrededor de la roca hasta tocar Tablero');
ok(tel.B.movil(true, { cerrar() {} }) === true && tel.B.movilAbierto(), '2 · AlmaBento.movil(true) abre el Tablero del teléfono');
const m = buscar(tel.ov, '.bvm')[0], celdas = m ? buscar(m, '.bv-c') : [], enTel = celdas.map(etiqueta).filter(Boolean);
const acomodo = tel.B.movilAcomodo();
ok(enIpad.length >= 4 && enIpad.every((x) => enTel.includes(x)) && new Set(enTel).size === enTel.length && acomodo.every((a) => /^(imagen|pend|agenda|familia|noti|areas)$/.test(a.k)),
  `2 · las mismas tarjetas que el iPad, sin repetir ni agregar otras (iPad: ${enIpad.join(', ')} · teléfono: ${enTel.join(', ')})`);
ok(acomodo[0] && acomodo[0].k === 'imagen' && /bv-marca|tvb-foto/.test((celdas[0] && celdas[0].children[0] || {}).className || ''), '2 · la imagen del día va primero, como en el iPad (siempre 1 imagen)');
ok(acomodo.every((a) => a.col === 1 || a.col === 2) && acomodo.some((a) => a.col === 1) && acomodo.some((a) => a.col === 2) && celdas.every((c) => /^[12]$/.test(c.getAttribute('data-col') || '')),
  '2 · en 2 columnas: lo corto en 1, lo largo en las 2 (' + acomodo.map((a) => a.k + ':' + a.col).join(' ') + ')');
ok(buscar(m || nodo('x'), '.tvb-gif').length === 1, '2 · la ventana del GIF es un cuadro más del Tablero (1 columna)');
for (const [k, q] of [['pend', 'pend'], ['noti', 'noti'], ['areas', 'areas']]) {
  const c = celdas.find((x) => x.getAttribute('data-k') === k), t = c && c.children[0];
  if (t && typeof t.onclick === 'function') t.onclick({ stopPropagation() {} });
  ok(abiertoTel.includes(q), `2 · tocar «${k}» en el teléfono abre lo mismo que en el iPad (cfg.abrir("${q}"))`);
}
/* 3 · el botón roca siempre a la vista */
const bv = buscar(tel.ov, '.bv')[0];
ok(m && m.parentNode === bv && bv && bv.parentNode === tel.ov, '3 · el Tablero va dentro de la capa de la roca (sa-nav .san-ov), debajo de ella');
const css = (INI.match(/\n  \.bvm \{[^}]*\}/) || [''])[0];
ok(css && !/z-index|position:\s*fixed/.test(css), '3 · el Tablero no se pone encima de la roca (sin z-index ni position: fixed)');
ok(/SANav\.escena\(\{ x: e\.x, y: e\.y, s: 74 \}\)/.test(INI) && /function roca\(on\)/.test(INI), '3 · con el Tablero abierto la roca baja a la esquina con su tamaño de botón (74 px), a la vista y tocable');
ok(/html\.tbm-on :is\([^)]*\.tb-barra, \.tb-barra button[^)]*\) \{ visibility: hidden !important; pointer-events: none !important; \}/.test(INI),
  '3 · la barra Tablero/Pendientes (encima de la capa de Alma) se va con visibility: nada recibe los toques encima de la roca');
tel.B.movil(false);
ok(!tel.B.movilAbierto(), '3 · AlmaBento.movil(false) lo cierra');

/* 4 · tocar Tablero en el iPad siempre deja un tablero a la vista (lo mismo que abrir() de alma/inicio.html) */
const tocarTablero = (c) => (c.B.ancho() && c.B.mostrar() ? 'bento' : c.B.movil(true, { cerrar() {} }) ? 'movil' : '');
const textos = (n) => [n.textContent || ''].concat((n.children || []).map(textos)).join(' ');
for (const [W, H] of [[834, 1194], [1194, 834], [820, 1180], [1180, 820], [744, 1133], [1133, 744], [1024, 1366], [1366, 1024]]) {
  for (const con of [true, false]) {
    const c = caja(W, H, con ? DATOS : null); c.B.iniciar({ abrir() {} }); if (con) c.B.areas(AREAS);
    const modo = tocarTablero(c), nom = `4 · ${W}×${H} ${con ? 'con datos' : 'sin datos'}`;
    const zona = modo === 'bento' ? buscar(c.ov, '.bv-capa').filter((x) => !x.classList.contains('sale')).pop() : modo === 'movil' ? buscar(c.ov, '.bvm')[0] : null;
    const celdas = zona ? buscar(zona, '.bv-c') : [], img = celdas.find((x) => /bv-marca/.test((x.children[0] || {}).className || ''));
    ok(modo && celdas.length >= (con ? 4 : 1) && img && (con || /Todo al día/.test(textos(img))),
      `${nom}: tocar Tablero deja un tablero a la vista (${modo || 'nada'}, ${celdas.length} tarjetas${con ? '' : ', la imagen del día con «Todo al día»'})`);
    if (modo === 'bento') {
      const tp = buscar(zona, '.bv-tema')[0];
      ok(tp && !tp.hidden && tp.classList.contains('tb') && /Tablero/.test(textos(tp)), `${nom}: con el bento ya alrededor de la roca, se nota que abrió («● Tablero» arriba)`);
    }
    ok(W >= 900 && H >= 600 ? modo === 'bento' : modo === 'movil', `${nom}: ${W >= 900 && H >= 600 ? 'el bento de la roca' : 'el Tablero de 2 columnas'}`);
  }
}
process.exit(fallo);
