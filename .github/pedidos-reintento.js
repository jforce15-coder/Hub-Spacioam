/* Pedidos a Claudio que no salieron (apps-script/paraclaude.js, 17-nov-2026): con dobles, sin Google ni internet.
   1. Sin cupo de Google, la nota dice la causa real (no «falta CLAUDE_RUTINA_TOKEN»).
   2. paraClaudeReintentar_ manda los «pendiente» de los últimos 10 días sin sesión; deja los viejos y los que ya salieron.
   3. Si Google sigue sin cupo, para en el primero y no cuenta el intento; otro error cuenta y a los 6 se deja.
   4. (28-nov) Sin acceso a GitHub (400 «repository access check failed»): igual que sin cupo, y la nota dice qué hacer.
   5. (22-dic) paraClaudeRelanzar_ devuelve a la espera los que quedaron en «fallo»; nunca lo respondido ni lo que está en marcha.
   6. (22-dic, #2061) Las tandas de relanzar: 5 cada 3 h, errores primero; esperan si la anterior no salió y terminan solas.
   node .github/pedidos-reintento.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const CANDADO_ = fs.readFileSync(path.join(DIR, 'candado.js'), 'utf8') + '\n';   // el candado único (apps-script/candado.js)
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(DIR, 'paraclaude.js'), 'utf8');
const sacar = n => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const varDe = n => { const m = new RegExp('\\nvar ' + n + '[^\\n]*').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const CAB = ['id', 'fecha', 'quien', 'app', 'tipo', 'prioridad', 'titulo', 'detalle', 'estado', 'issue', 'sesion', 'respuesta', 'llave', 'simple', 'chat', 'micro', 'nivel', 'lector', 'fecha_lector'];

function caja(filas, disparo, props, mas) {
  props = Object.assign({ CLAUDE_RUTINA_TOKEN: 't', GITHUB_TOKEN: 'g' }, props || {});
  const disparos = [], celdas = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Date, Number, String, Object, Math,
    PARA_CLAUDE_CAB_: CAB, HUB_EXEC_DEF_: 'https://hub', MICRO_RESPONDER_: 'responde', MICRO_ESTADOS_: { trabajo: 'en trabajo', pregunta: 'Claude pregunta', listo: 'listo para unir', unido: 'unido', cerrado: 'cerrado' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    Utilities: { getUuid: () => 'a-b' },
    paraClaudeHoja_: () => ({ getLastRow: () => filas.length + 1, getRange: (f, c, nf, nc) => nf ? { getValues: () => filas.map(r => CAB.map(k => r[k] || '')) } : { setValue: v => { celdas[f + ':' + CAB[c - 1]] = v; } } }),
    paraClaudeHuella_: x => 'h' + x.length, paraClaudeIssue_: () => 'https://github.com/x/y/issues/9', claudeNivel_: x => x || 'complejo',
    microLeer_: () => null, bibliotecaParaClaude_: () => '', claudioEnEspera_: e => /^en espera:/.test(String(e || '')),   // apps-script/claudiodonde.js
    paraClaudeDisparar_: (p) => { disparos.push(p); return disparo(disparos.length); }
  };
  Object.assign(ctx, { claudioPlanEnDuda_: () => false, microGuardar_: m => { celdas['micro:' + m.id] = m.estado; }, microFilasTodas_: () => [], REG_ORIGEN_SESION_: 'reg',
    microHistorialTexto_: () => '', microParaClaude_: () => ({}), microComoSeguir_: () => '', escalarPrivadoDeFila_: () => '' }, mas || {});
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  vm.runInContext(CANDADO_ + [varDe('PC_REINTENTO_H_'), sacar('paraClaudeSinCupo_'), sacar('paraClaudeNotaFallo_'), sacar('paraClaudeReintentar_'), sacar('paraClaudeAEspera_'), sacar('paraClaudeMicroEnEspera_'), sacar('paraClaudePrivado_'), sacar('paraClaudeArmarFila_'), sacar('paraClaudeRelanzar_'), sacar('paraClaudeSirveRelanzar_'), varDe('PC_TANDAS_FABRICA_'), sacar('paraClaudeTandasEstado_'), sacar('paraClaudeTandasGuardar_'),
    sacar('paraClaudeTandaFilas_'), sacar('paraClaudeTandaCandidatos_'), sacar('paraClaudePendientesSinSalir_'), sacar('paraClaudeTandaSiToca_'), sacar('paraClaudeTandaCorrer_'), sacar('paraClaudeTandas_')].join('\n'), ctx);
  return { ctx, disparos, celdas, props };
}
const ahora = Date.now(), h = x => 'pc' + (ahora - x * 3600000);
const filas = () => [
  { id: h(300), estado: 'pendiente', detalle: 'viejo' },
  { id: h(3), estado: 'pendiente', detalle: 'A' },
  { id: h(2), estado: 'con Claude', sesion: 'https://s', llave: 'x', detalle: 'ya salió' },
  { id: h(1), estado: 'pendiente', detalle: 'B' }
];
const SIN = 'Exception: Service invoked too many times for one day: urlfetch.';

let c = caja(filas(), () => ({ ok: true, url: 'https://sesion', nivel: 'complejo' }));
ok(/sin cupo/.test(c.ctx.paraClaudeNotaFallo_({ error: SIN }, '')) && !/CLAUDE_RUTINA_TOKEN/.test(c.ctx.paraClaudeNotaFallo_({ error: SIN }, '')), 'sin cupo: la nota dice la causa real');
ok(/falta CLAUDE_RUTINA_TOKEN/.test(c.ctx.paraClaudeNotaFallo_({ error: 'falta CLAUDE_RUTINA_TOKEN' }, '')), 'sin llave: lo dice como antes');
ok(/Sale solo/.test(c.ctx.paraClaudeNotaFallo_({ error: 'en espera: el plan está lleno' }, '')) && !/falló/.test(c.ctx.paraClaudeNotaFallo_({ error: 'en espera: el plan está lleno' }, '')), 'en espera: la nota no dice «falló» (Decisión 129)');
let r = c.ctx.paraClaudeReintentar_();
ok(r.enviados.length === 2 && c.disparos.map(d => d.instruccion.slice(0, 1)).join('') === 'AB', 'manda los dos recientes, del más viejo al más nuevo; no el de 300 h ni el que ya salió');
ok(c.celdas['3:estado'] === 'con Claude' && c.celdas['3:sesion'] === 'https://sesion' && c.celdas['3:issue'], 'la fila queda «con Claude», con su sesión y su issue');

c = caja(filas(), () => ({ ok: false, error: SIN }));
r = c.ctx.paraClaudeReintentar_();
ok(r.sin_cupo && c.disparos.length === 1 && !JSON.parse(c.props.PC_REINTENTOS)[h(3)], 'sin cupo: para en el primero y no cuenta el intento');

c = caja(filas(), () => ({ ok: false, error: 'Claudio respondió 500' }));
for (let i = 0; i < 7; i++) r = c.ctx.paraClaudeReintentar_();
ok(c.disparos.length === 12 && r.dejados.length === 2, 'otro error: cuenta y a los 6 intentos se deja');

const ACC = 'Claudio respondió 400 (GitHub repository access check failed. Either you don\'t have access to this repository, it isn\'t included in the Claude )';
c = caja(filas(), () => ({ ok: false, error: ACC }));
for (let i = 0; i < 7; i++) r = c.ctx.paraClaudeReintentar_();
ok(r.sin_acceso && c.disparos.length === 7 && !r.dejados.length && !JSON.parse(c.props.PC_REINTENTOS)[h(3)], 'sin acceso a GitHub: uno por hora, para en el primero, no cuenta el intento ni deja el pedido');
ok(/perdió el acceso/.test(c.ctx.paraClaudeNotaFallo_({ error: ACC }, '')) && /connect-github/.test(c.ctx.paraClaudeNotaFallo_({ error: ACC }, '')), 'sin acceso a GitHub: la nota dice la causa y qué hacer');
c = caja(filas(), () => ({ ok: false, error: 'en espera: el plan de Claude Code está lleno y el tope del mes de la API también' }));
for (let i = 0; i < 7; i++) r = c.ctx.paraClaudeReintentar_();
ok(r.en_espera && c.disparos.length === 7 && !JSON.parse(c.props.PC_REINTENTOS || '{}')[h(3)], 'en espera (ni el plan ni la API, Decisión 129): para en el primero y no gasta intentos');
c = caja(filas(), () => ({ ok: true }), { CLAUDE_RUTINA_TOKEN: null });
ok(c.ctx.paraClaudeReintentar_().enviados.length === 0 && c.disparos.length === 0, 'sin la llave de Claudio no intenta nada');
/* 5. Los que quedaron en «fallo» vuelven a la espera y salen; lo respondido y lo que está en marcha no se toca. */
const caidas = () => [
  { id: h(90), estado: 'fallo', sesion: 'https://s', llave: 'x', respuesta: 'No se pudo', detalle: 'C' },
  { id: h(80), estado: 'PR listo', sesion: 'https://s', respuesta: 'Listo', detalle: 'D' },
  { id: h(30), estado: 'con Claude', sesion: 'https://s', llave: 'x', detalle: 'E' },
  { id: h(2), estado: 'con Claude', sesion: 'https://s', llave: 'x', detalle: 'F' }
];
const ids = caidas().map(f => f.id);
c = caja(caidas(), () => ({ ok: true }));
r = c.ctx.paraClaudeRelanzar_({ ids });
ok(r.ensayo && r.en_espera.length === 2 && !Object.keys(c.celdas).length, 'relanzar: el ensayo dice cuáles y no escribe nada');
r = c.ctx.paraClaudeRelanzar_({ ids, ensayo: false });
ok(r.en_espera.join() === [ids[0], ids[2]].join() && r.dejados.join() === [ids[1], ids[3]].join(), 'relanzar: el caído y el mudo de más de 24 h; nunca lo respondido ni lo que está en marcha');
ok(c.celdas['2:estado'] === 'pendiente' && c.celdas['2:sesion'] === '' && c.celdas['2:llave'] === '' && c.celdas['2:respuesta'] === '' && !c.celdas['3:estado'] && !c.celdas['5:estado'], 'relanzar: queda «pendiente», sin sesión ni llave vieja');
c = caja([{ id: h(90), estado: 'pendiente', detalle: 'C' }], () => ({ ok: true }));
ok(c.ctx.paraClaudeReintentar_().enviados.length === 1, 'un pedido de hace casi 4 días que esperó el límite semanal sale solo');
c = caja([{ id: h(300), estado: 'fallo', detalle: 'V' }], () => ({ ok: true }));
r = c.ctx.paraClaudeRelanzar_({ ids: [h(300), 'pc1234567'], ensayo: false });
ok(r.dejados.length === 1 && r.no_encontrados[0] === 'pc1234567' && !Object.keys(c.celdas).length, 'relanzar: el de más de 10 días se deja y el que no está se dice');
const micros = { a: { id: 'a', estado: 'Claude pregunta', ultima_pregunta: 'Claudio no pudo: lleno', ajustes: [] }, b: { id: 'b', estado: 'unido', ajustes: [] }, c: { id: 'c', estado: 'en trabajo', ajustes: [] } };
const conMicro = [{ id: h(50), estado: 'fallo', micro: 'a' }, { id: h(49), estado: 'fallo', micro: 'b' }, { id: h(48), estado: 'fallo', micro: 'c' }, { id: h(1), estado: 'con Claude', sesion: 's', llave: 'x', micro: 'c' }];
c = caja(conMicro, () => ({ ok: true }), {}, { microLeer_: id => micros[id] || null });
r = c.ctx.paraClaudeRelanzar_({ ids: conMicro.map(f => f.id), ensayo: false });
ok(r.en_espera.join() === conMicro[0].id && c.celdas['micro:a'] === 'en trabajo', 'relanzar: el micro deja de preguntar; ni el ya unido ni el que tiene un pedido más nuevo vivo');
r = caja(caidas(), () => ({ ok: true })); const q = r.ctx.paraClaudeAEspera_(caidas().map(f => f.id));
ok(q.en_espera.length === 2 && q.dejados.length === 2 && !r.celdas['3:estado'], 'a la espera, de fábrica: solo «con Claude»; una respuesta que llegó en medio no se borra');
c = caja([1, 2, 3, 4].map(x => ({ id: h(x), estado: 'pendiente', detalle: 'x' })), () => ({ ok: true }), {}, { claudioPlanEnDuda_: () => true });
ok(c.ctx.paraClaudeReintentar_().enviados.length === 1, 'tras el plan lleno sale uno de prueba, no la tanda');
const reg = { origen: 'reg', sesion: 'mp:z', que_falta: 'Lo tiene Claudio' };
c = caja([{ id: h(1), estado: 'pendiente', micro: 'z', detalle: 'Proyecto del Registro que esperaba a una sesión: «X». Lo que falta: pintar el botón. Constrúyelo con el método de CLAUDE.md' }], () => ({ ok: true }), {},
  { microFilasTodas_: () => [reg], colaSesionPedido_: m => ({ privado: 'PRIVADO ' + m.que_falta }) });
c.ctx.paraClaudeReintentar_();
ok(/PRIVADO pintar el botón/.test(c.disparos[0].instruccion), 'al reenviar vuelve lo que Juan eligió (solo en la instrucción)');
ok(c.ctx.paraClaudeRelanzar_({}).ok === false, 'relanzar sin ids se niega');
c = caja([{ id: h(1), estado: 'pendiente', detalle: 'X' }], () => ({ ok: true }), {}, { escalarPrivadoDeFila_: id => 'ENTENDIÓ ' + id });
c.ctx.paraClaudeReintentar_();
ok(c.disparos[0].instruccion.includes('ENTENDIÓ ' + h(1)) && !/ENTENDIÓ/.test(JSON.stringify(Object.keys(c.celdas).map(k => c.celdas[k]))), 'al reenviar vuelve lo que Alma redactó (solo en la instrucción)');
/* 6. Tandas de relanzar (#2061): solas, 5 cada 3 h, errores primero. */
const yaEmpezo = () => ({ PC_RELANZAR_TANDAS: JSON.stringify({ desde: ahora - 3600000 }) });
c = caja(caidas(), () => ({ ok: true }));
r = c.ctx.paraClaudeTandaSiToca_(Date.UTC(2026, 11, 22, 23, 0));
ok(r.nada === 'todavía no' && r.proxima === '2026-12-23T00:10:00.000Z' && !Object.keys(c.celdas).length, 'tandas: antes del 23-dic 00:10 UTC no hace nada');
const siete = [
  { id: h(70), estado: 'fallo', tipo: 'mejora' }, { id: h(60), estado: 'fallo', tipo: 'mejora' }, { id: h(50), estado: 'fallo', tipo: 'error' },
  { id: h(40), estado: 'fallo', tipo: 'mejora', prioridad: 'alta' }, { id: h(30), estado: 'fallo', tipo: 'mejora' }, { id: h(20), estado: 'fallo', tipo: 'error' },
  { id: h(10), estado: 'fallo', tipo: 'mejora' }, { id: h(5), estado: 'PR listo', respuesta: 'Listo', tipo: 'error' }, { id: h(3), estado: 'con Claude', sesion: 's', llave: 'x', tipo: 'error' }
];
c = caja(siete, () => ({ ok: true }), yaEmpezo());
ok(c.ctx.paraClaudeTandas_({}).candidatos.join() === [siete[2].id, siete[5].id, siete[3].id, siete[0].id, siete[1].id].join() && !Object.keys(c.celdas).length, 'tandas: el robot muestra los 5 que salen primero (errores, alta, el más viejo) sin escribir');
r = c.ctx.paraClaudeTandaSiToca_();
const est = () => JSON.parse(c.props.PC_RELANZAR_TANDAS);
ok(r.tanda === 1 && r.en_espera.length === 5 && [2, 5, 3].every(i => r.en_espera.includes(siete[i].id)) && est().hechas === 1, 'tandas: salen exactamente 5, los errores y el de prioridad alta entre ellos');
ok(Object.keys(c.celdas).filter(k => /:estado$/.test(k)).length === 5 && !c.celdas['9:estado'] && !c.celdas['10:estado'], 'tandas: nunca toca «PR listo» ni lo que está «con Claude» hace menos de 24 h');
ok(c.ctx.paraClaudeTandaSiToca_().nada === 'todavía no' && est().hechas === 1, 'tandas: la siguiente espera 3 h');
const cinco = [1, 2, 3, 4, 5].map(x => ({ id: h(x), estado: 'pendiente' })).concat([{ id: h(50), estado: 'fallo', tipo: 'error' }]);
c = caja(cinco, () => ({ ok: true }), yaEmpezo());
r = c.ctx.paraClaudeTandaSiToca_();
ok(r.nada === 'quedan pendientes de la anterior' && !JSON.parse(c.props.PC_RELANZAR_TANDAS).hechas && !Object.keys(c.celdas).length, 'tandas: si la anterior no salió, espera sin contar');
c = caja([{ id: h(5), estado: 'PR listo', respuesta: 'Listo' }], () => ({ ok: true }), yaEmpezo());
r = c.ctx.paraClaudeTandaSiToca_();
ok(r.terminado && JSON.parse(c.props.PC_RELANZAR_TANDAS).terminado && c.ctx.paraClaudeTandaSiToca_().nada === 'terminado', 'tandas: sin trabados, el programa termina');
c = caja(siete, () => ({ ok: true }), { PC_RELANZAR_TANDAS: JSON.stringify({ desde: ahora - 100 * 3600000, hechas: 10 }) });
ok(c.ctx.paraClaudeTandaSiToca_().nada === 'terminado' && !Object.keys(c.celdas).length, 'tandas: después de las 10 no hace nada');
c = caja(siete, () => ({ ok: true }), yaEmpezo());
c.ctx.paraClaudeTandas_({ pausar: true });
ok(c.ctx.paraClaudeTandaSiToca_().nada === 'pausado' && !Object.keys(c.celdas).length, 'tandas: en pausa no hace nada');
ok(c.ctx.paraClaudeTandas_({ seguir: true }).pausado === false && c.ctx.paraClaudeTandaSiToca_().tanda === 1, 'tandas: al seguir, sale la tanda');
c = caja(siete, () => ({ ok: true }), yaEmpezo(), { paraClaudeHoja_: () => { throw new Error('sin hoja'); } });
r = c.ctx.paraClaudeTandaSiToca_();
ok(r.ok === false && /sin hoja/.test(r.error), 'tandas: un error no tumba aprender(); lo dice y sigue');
process.exit(fallo);
