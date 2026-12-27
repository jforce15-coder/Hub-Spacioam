/* Lo que el Hub guarda en Epi (index.html: tareas, ruta de Hoy, códigos, asignar y mantenimiento), con dobles, sin red:
   si Epi contesta que no, la pantalla dice por qué y no repite; si falló la red, reintenta. Corre el código de la página. */
const fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fallo = 0, bien = 0; const ok = (c, m) => { if (c) { bien++; console.log('✓ ' + m); } else { fallo = 1; console.log('::error::' + m); } };
const metodo = n => { const i = src.search(new RegExp('^  ' + n + '\\([^)]*\\) \\{', 'm')); if (i < 0) throw new Error('No está ' + n + ' en index.html'); const f = src.indexOf('\n  }\n', i), l = src.indexOf('\n', i); return /\}\s*$/.test(src.slice(i, l)) ? src.slice(i, l) : src.slice(i, f + 4); };
const NOMBRES = ['epiGuardar', 'epiNo', 'epiAviso', 'salvage', 'normPropEpi', 'hoyNorm', 'tareasNorm', 'tareasDesdeSrv', 'tareasGuardar', 'hoyAccionRuta', 'hoyAsignar'];
let relojes = []; const setT = (f, ms) => { relojes.push({ f, ms, id: relojes.length + 1 }); return relojes.length; }, clrT = id => { if (id) relojes[id - 1] = null; };
const Pantalla = new Function('setTimeout', 'clearTimeout', 'return class {\n' + NOMBRES.map(metodo).join('\n') + '\n}')(setT, clrT);
const corre = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); };
const suelta = async () => { const r = relojes; relojes = []; r.filter(Boolean).forEach(x => x.f()); await corre(); };
const HOY = '2026-12-27', LISTA = [{ id: 's1', fecha: HOY, propiedad: 'Casa 1', vendorId: 'v3' }];
function pantalla(responde) {
  relojes = []; const p = new Pantalla(); Object.assign(p, { EPI_URL: 'epi', pidio: [], avisos: [], state: { hoy: {}, tareas: [{ id: 't1', texto: 'Llamar', vence: HOY }] }, hoyISO: () => HOY, quienSoy: () => 'hub',
    aviso(t, ms) { this.avisos.push([t, ms || 0]); this.cambio(); }, setState(o) { Object.assign(this.state, typeof o === 'function' ? o(this.state) : o); this.cambio(); },
    hoySet(o) { this.setState({ hoy: Object.assign({}, this.state.hoy, typeof o === 'function' ? o(this.state.hoy) : o) }); },
    cambio() { if (this._tareasOk && this.state.tareas !== this._tareasGuardadas) { this._tareasGuardadas = this.state.tareas; this.tareasGuardar(); } },   // como componentDidUpdate
    gpost(u, a, d) { this.pidio.push([a, d]); if (a === 'getConfig') return Promise.resolve({ ok: true, data: { schedules: LISTA, vendors: [{ id: 'v4', name: 'Eva', email: 'eva@prueba.test' }], codigos: {} } }); const r = responde(d); return r === 'red' ? Promise.reject(new Error('red')) : Promise.resolve(r); } });
  p.guardo = () => p.pidio.filter(x => x[0] === 'saveConfig'); p.ultimo = () => (p.avisos[p.avisos.length - 1] || [''])[0]; return p;
}
const NO = 'Eso lo cambia un administrador de Epi. No se guardó nada.', SI = { ok: true, data: { saved: true } };
(async () => {
  ok(/this\._tareasOk && this\.state\.tareas !== this\._tareasGuardadas\) \{ this\._tareasGuardadas = this\.state\.tareas; this\.tareasGuardar\(\); \}/.test(src), 'la página guarda las tareas cuando cambian');
  ok((src.match(/"saveConfig"/g) || []).length === 1, 'todo lo que se guarda en Epi pasa por epiGuardar');

  /* Tareas */
  for (const [n, r, dice] of [['Epi dice que no', { ok: false, error: NO }, NO], ['con el nombre del error delante', { ok: false, error: 'Error: ' + NO }, NO], ['sin sesión', { ok: false, error: 'session' }, /sesión venció/], ['sin permiso', { ok: false, error: 'sin_permiso' }, /no puede cambiar eso/], ['un código raro', { ok: false, error: 'x_1' }, /no guardó/], ['contesta que no guardó', { ok: true, data: { saved: true, guardado: false } }, /no guardó/], ['no guardó y dice por qué', { ok: true, data: { saved: false, motivo: NO } }, NO]]) {
    const p = pantalla(() => r); p._tareasOk = true; p.cambio(); for (let i = 0; i < 6; i++) await suelta();
    ok(p.guardo().length === 1 && p.avisos.length === 1 && (dice instanceof RegExp ? dice.test(p.ultimo()) : p.ultimo() === dice) && p.avisos[0][1] >= 5000, 'tareas, ' + n + ': lo dice una vez y no repite → ' + p.guardo().length + ' · ' + p.ultimo());
    p.tareasDesdeSrv([]); for (let i = 0; i < 3; i++) await suelta(); ok(p.guardo().length === 1 && p.state.tareas.length === 1, 'tareas, ' + n + ': al leer Epi de nuevo tampoco, y la tarea sigue en pantalla');
    p.setState({ tareas: p.state.tareas.concat({ id: 't2', texto: 'Otra', vence: HOY }) }); await suelta(); ok(p.guardo().length === 2, 'tareas, ' + n + ': si la persona cambia algo, se intenta otra vez');
  }
  { let n = 0; const p = pantalla(() => (++n < 4 ? 'red' : SI)); p._tareasOk = true; p.cambio(); await suelta(); const e1 = relojes.filter(Boolean).map(x => x.ms); for (let i = 0; i < 6; i++) await suelta(); ok(p.guardo().length === 4 && p.avisos.length === 1 && /conexión/.test(p.ultimo()) && e1.join() === '15000', 'tareas, falla la red: avisa una vez, reintenta con calma y guarda al volver'); }
  { const T = (id, mas) => Object.assign({ id, texto: id, vence: HOY }, mas); let red = false; const p = pantalla(() => (red ? 'red' : SI)); p.state.tareas = [];
    p.tareasDesdeSrv([T('a'), T('b')]); for (let i = 0; i < 2; i++) await suelta(); red = true; const antes = p.guardo().length;
    p.setState({ tareas: [Object.assign({}, p.state.tareas[0], { hecha: true })] }); await suelta(); ok(p.guardo().length === antes + 1 && p._tareasRed === 1, 'tareas, sin red: queda un guardado en espera');
    red = false; p.tareasDesdeSrv([T('a'), T('b'), T('c')]); for (let i = 0; i < 3; i++) await suelta();
    const v = p.guardo().pop()[1].value; ok(v.map(x => x.id).join() === 'a,c' && v[0].hecha === true && !p._tareasRed, 'tareas, sin red y se relee Epi: lo hecho y lo borrado aquí se guardan, y entra lo nuevo de otra persona → ' + JSON.stringify(v.map(x => [x.id, !!x.hecha])));
    p.tareasDesdeSrv([T('a', { hecha: false }), T('c')]); ok(p.state.tareas[0].hecha === false, 'tareas, ya guardadas: vuelve a mandar lo de Epi'); }
  { const p = pantalla(() => SI); p._tareasOk = true; p.cambio(); for (let i = 0; i < 4; i++) await suelta(); ok(p.guardo().length === 1 && !p.avisos.length && !('dias' in p.guardo()[0][1].value[0]), 'tareas: guarda una vez y sin avisos'); }

  /* Ruta, códigos y asignar */
  const PASOS = [['mover', p => p.hoyAccionRuta(LISTA[0], 'mover', 'v4')], ['cancelar', p => p.hoyAccionRuta(LISTA[0], 'cancelar')], ['quitar', p => p.hoyAccionRuta(LISTA[0], 'quitar')], ['no usa código', p => p.hoyAccionRuta(LISTA[0], 'noCodigo')], ['asignar', p => p.hoyAsignar({ propertyName: 'Casa 1' }, 'v4')]];
  for (const [n, f] of PASOS) {
    for (const [r, dice] of [[{ ok: false, error: NO }, NO], [{ ok: true, data: { guardado: false } }, /no guardó/], ['red', /Intenta de nuevo/]]) { const p = pantalla(() => r); f(p); await corre(); await suelta(); const h = p.state.hoy; ok(p.guardo().length === 1 && (dice instanceof RegExp ? dice.test(p.ultimo()) : p.ultimo() === dice) && !h.cfg && !h.rutaBusy && !h.asignando, n + ', ' + (r === 'red' ? 'falla la red' : r.ok ? 'no guardó' : 'Epi dice que no') + ': lo dice, la pantalla no cambia y el botón vuelve'); }
    const p = pantalla(() => SI); f(p); await corre(); ok(p.guardo().length === 1 && !!p.state.hoy.cfg && !/No se|no guardó/.test(p.ultimo()), n + ': cuando guarda, se ve → ' + p.ultimo());
  }
  console.log(bien + ' bien'); process.exit(fallo);
})();
