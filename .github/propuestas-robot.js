/* Prueba del robot que revisa las propuestas de los agentes (apps-script/agentes.js) con dobles: sin internet ni Google.
   Juan, 12-dic-2026: «Tenemos 300 y pico de casos que se quedaron frenados […] si hay casos que ya están descontinuados
   […] hay que dejarlos descartados. Y tenemos que dejar esa lista de los 300 en 0.»
   Revisa:
   1. agentes_propuestas lista las pendientes con su herramienta y su entrada, con filtros por agente y fecha;
   2. agentes_descartar marca «descartada» con el motivo solo las pendientes nombradas, sin tocar las demás, pide motivo,
      se niega a «todas» y NUNCA ejecuta la herramienta (agEjecutar_ ni agDecidir_);
   3. el robot (dsBotApi_) no tiene ningún camino para aprobar: ninguna de sus líneas llama a agDecidir_ ni agEjecutar_.
   node .github/propuestas-robot.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function hoja(cab, filas) {
  const v = [cab.slice()].concat((filas || []).map(o => cab.map(k => (o[k] != null ? o[k] : ''))));
  return {
    v, escrituras: 0,
    getLastRow: () => v.length, getLastColumn: () => cab.length,
    getRange(r, c, nr, nc) {
      const h = this;
      return {
        getValues: () => v.slice(r - 1, r - 1 + nr).map(f => f.slice(c - 1, c - 1 + nc)),
        setValues: vals => { h.escrituras++; vals.forEach((f, i) => { for (let j = 0; j < f.length; j++) v[r - 1 + i][c - 1 + j] = f[j]; }); }
      };
    },
    appendRow: f => v.push(f.slice())
  };
}

function caja(filas, op) {
  op = op || {};
  const st = { hojas: {}, ejecutadas: 0, refrescos: 0 };
  const lock = { tryLock: () => !op.ocupado, releaseLock() {}, hasLock: () => false };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp,
    CFG: { TZ: 'America/Guatemala' },
    LockService: { getScriptLock: () => lock, getUserLock: () => lock },
    celdaSegura_: x => x, hojaCrear_: (n, cab) => (st.hojas[n] = st.hojas[n] || hoja(cab, n === 'ALMA_AG_PROPUESTAS' ? filas : [])),
    agEjecutar_: () => { st.ejecutadas++; return { ok: true }; },
    epiSnap_: () => ({}), adminsOp_: () => [{ email: 'juan@x', principal: true }], esAdminPrincipal_: () => true,
    eqRefrescarSuave_: () => { st.refrescos++; }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'candado.js'), 'utf8'), ctx, { filename: 'candado.js' });
  vm.runInContext(fs.readFileSync(path.join(DIR, 'agentes.js'), 'utf8'), ctx, { filename: 'agentes.js' });
  return { ctx, st, sh: () => st.hojas.ALMA_AG_PROPUESTAS };
}

const FILAS = [
  { id: 'p1', tarea: 't1', agente: 'huespedes', creado: '2026-10-30T15:00:00.000Z', titulo: 'Escribirle al huésped (X1)', porque: 'a', herramienta: 'enviar_a_huesped', entrada: '{"codigo":"X1","texto":"hola"}', estado: 'pendiente' },
  { id: 'p2', tarea: 't2', agente: 'finanzas', creado: '2026-11-20T15:00:00.000Z', titulo: 'Crear tarea', porque: 'b', herramienta: 'crear_tarea', entrada: '{"texto":"revisar"}', estado: 'pendiente' },
  { id: 'p3', tarea: 't3', agente: 'operaciones', creado: '2026-12-12T13:00:00.000Z', titulo: 'Agendar en Epi', porque: 'c', herramienta: 'agendar_en_epi', entrada: '{"fecha":"2026-12-12"}', estado: 'pendiente' },
  { id: 'p4', tarea: 't4', agente: 'finanzas', creado: '2026-11-21T15:00:00.000Z', titulo: 'Ya hecha', porque: 'd', herramienta: 'crear_tarea', entrada: '{}', estado: 'hecha', resultado: '{"ok":true}', decidio: 'juan@x', decidido: '2026-11-22' }
];

/* 1 · la lista */
(() => {
  const { ctx } = caja(FILAS);
  const r = ctx.agRobotPropuestas_({});
  ok(r.ok && r.total === 3 && r.propuestas.map(p => p.id).join() === 'p1,p2,p3', 'lista solo las pendientes (' + r.total + ')');
  ok(r.propuestas[0].herramienta === 'enviar_a_huesped' && r.propuestas[0].entrada.codigo === 'X1', 'trae la herramienta y la entrada ya leída');
  ok(ctx.agRobotPropuestas_({ agente: 'Finanzas' }).total === 1, 'filtra por agente (sin importar mayúsculas)');
  ok(ctx.agRobotPropuestas_({ desde: '2026-11-01', hasta: '2026-11-30' }).propuestas.map(p => p.id).join() === 'p2', 'filtra por fecha (desde y hasta)');
  ok(ctx.agRobotPropuestas_({ estado: 'todas' }).total === 4, 'estado «todas» trae también las decididas');
  ok(ctx.agRobotPropuestas_({ limite: 1 }).propuestas.length === 1 && ctx.agRobotPropuestas_({ limite: 1 }).total === 3, 'el límite recorta la lista pero el total dice cuántas hay');
})();

/* 2 · descartar */
(() => {
  const { ctx, st, sh } = caja(FILAS);
  ok(!ctx.agRobotDescartar_({ ids: ['p1'] }).ok, 'sin motivo, no descarta');
  ok(!ctx.agRobotDescartar_({ ids: 'todas', motivo: 'x' }).ok && !ctx.agRobotDescartar_({ ids: [], motivo: 'x' }).ok, 'sin ids, o con «todas», no descarta');
  const r = ctx.agRobotDescartar_({ ids: ['p1', 'p3', 'p4', 'p9'], motivo: 'Venció: la llegada ya ocurrió.', aprobar: true });
  ok(r.ok && r.descartadas === 2 && r.ids.join() === 'p1,p3', 'descarta solo las pendientes nombradas (' + r.descartadas + ')');
  ok(r.no_estaban.join() === 'p4,p9', 'dice cuáles no estaban pendientes o no existen');
  const L = ctx.agFilas_(sh(), ctx.AGP_CAB_), por = id => L.filter(p => p.id === id)[0];
  ok(por('p1').estado === 'descartada' && por('p1').resultado === 'Venció: la llegada ya ocurrió.' && por('p1').decidio === 'claude' && por('p1').decidido, 'queda «descartada» con su motivo, quién y cuándo');
  ok(por('p2').estado === 'pendiente' && por('p4').estado === 'hecha' && por('p4').resultado === '{"ok":true}' && por('p4').decidio === 'juan@x', 'las demás no se tocan');
  ok(por('p1').entrada === '{"codigo":"X1","texto":"hola"}' && por('p1').titulo === 'Escribirle al huésped (X1)', 'la propuesta en sí queda igual');
  ok(st.ejecutadas === 0, 'nunca ejecuta la herramienta, aunque le pasen «aprobar»');
  ok(sh().escrituras === 1, 'una sola escritura a la hoja para todas');
  ok(st.refrescos === 1, 'refresca el estado de los equipos');
  ok(ctx.agRobotDescartar_({ ids: ['p1'], motivo: 'otra vez' }).descartadas === 0, 'una ya descartada no se vuelve a tocar');
  const o = caja(FILAS, { ocupado: true }).ctx.agRobotDescartar_({ ids: ['p1'], motivo: 'x' });
  ok(!o.ok && /Candado ocupado/.test(o.error), 'con el candado ocupado responde «Candado ocupado» sin escribir');
})();

/* 3 · el robot no aprueba */
(() => {
  const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'), AG = fs.readFileSync(path.join(DIR, 'agentes.js'), 'utf8');
  const i = COD.indexOf('function dsBotApi_('), cuerpo = COD.slice(i, COD.indexOf('\nfunction ', i + 10));
  ok(i > 0 && /case 'agentes_propuestas': return json_\(agRobotPropuestas_\(body\)\)/.test(cuerpo) && /case 'agentes_descartar': return json_\(agRobotDescartar_\(body\)\)/.test(cuerpo), 'el robot tiene agentes_propuestas y agentes_descartar');
  ok(!/agDecidir_|agEjecutar_|agAccion_/.test(cuerpo), 'ninguna acción del robot llama a agDecidir_, agEjecutar_ ni agAccion_ (aprobar es solo de Juan)');
  const fn = n => { const a = AG.indexOf('function ' + n + '('); return AG.slice(a, AG.indexOf('\nfunction ', a + 10)); };
  ok(!/agDecidir_|agEjecutar_/.test(fn('agRobotPropuestas_') + fn('agRobotDescartar_')), 'agRobotPropuestas_ y agRobotDescartar_ no llaman a agDecidir_ ni agEjecutar_');
})();

if (fallo) { console.log('::error::El robot de propuestas falló: descartar nunca ejecuta y aprobar es solo de Juan.'); process.exit(1); }
console.log('OK propuestas-robot');
