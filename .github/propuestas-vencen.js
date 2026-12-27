/* Prueba de «las propuestas de los agentes vencen solas y no se repiten» (apps-script/agentes.js) con dobles: sin
   internet ni Google. Juan, 12-dic-2026: 315 propuestas esperaban su sí desde el 30-oct; casi todas ya no tenían sentido
   (limpiezas de días pasados, llegadas que ya ocurrieron, la misma propuesta cada día).
   Revisa:
   1. agVenceMotivo_: con fecha, vence al pasar ese día (la de hoy y la futura siguen, aunque tengan más de 7 días); de una
      reserva cuya estadía terminó o se canceló (solo la caché), vence; las demás, a los 7 días;
   2. agVencer_: marca «vencida» con su motivo, en una sola escritura, sin ejecutar nada; seco solo mira; las ya decididas
      no se tocan; el latido de los agentes la corre aunque estén en pausa;
   3. agPropIgual_: lo mismo de un agente no se propone dos veces (misma reserva, misma limpieza, casi el mismo texto),
      aunque la pendiente sea vieja (no solo las últimas 8); lo distinto sí pasa; en la ronda el agente recibe el porqué;
   4. se ve: el informe del agente, el estado de los equipos y la esfera dicen cuántas vencieron esta semana.
   node .github/propuestas-vencen.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const H = 3600000, D = 24 * H, AHORA = Date.parse('2026-12-30T16:00:00-06:00');   // después del triaje del 12-dic (AGP_VENCE_DESDE_)

function hoja(cab, filas) {
  const v = [cab.slice()].concat((filas || []).map(o => cab.map(k => (o[k] != null ? o[k] : ''))));
  return {
    v, escrituras: 0,
    getLastRow: () => v.length, getLastColumn: () => cab.length,
    getRange(r, c, nr, nc) {
      const h = this;
      return {
        getValues: () => v.slice(r - 1, r - 1 + nr).map(f => f.slice(c - 1, c - 1 + nc).concat(Array(Math.max(0, nc - f.slice(c - 1).length)).fill(''))),
        setValues: vals => { h.escrituras++; vals.forEach((f, i) => { for (let j = 0; j < f.length; j++) v[r - 1 + i][c - 1 + j] = f[j]; }); }
      };
    },
    appendRow: f => v.push(f.slice())
  };
}
function caja(o) {
  o = o || {};
  const st = { hojas: {}, ejecutadas: 0, respuestas: (o.respuestas || []).slice(), vistos: [], props: o.props || {} };
  const lock = { tryLock: () => true, releaseLock() {}, hasLock: () => false };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp,
    CFG: { TZ: 'America/Guatemala', MODELO_REDACTOR: 'm' },
    Utilities: { formatDate: (d, tz, f) => { const g = new Date(d.getTime() - 6 * H).toISOString(); if (f === 'H') return String(+g.slice(11, 13)); if (f === 'u') return '6'; if (f === 'yyyy-MM') return g.slice(0, 7); if (/HH/.test(f)) return g.slice(0, 10) + 'T' + g.slice(11, 13); return g.slice(0, 10); } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in st.props ? st.props[k] : null), setProperty() {} }) },
    LockService: { getScriptLock: () => lock, getUserLock: () => lock },
    ahora_: () => new Date(AHORA),
    celdaSegura_: x => x, hojaCrear_: (n, cab) => (st.hojas[n] = st.hojas[n] || hoja(cab, (o.filas || {})[n])),
    vigResCache_: cod => (o.reservas || {})[cod] || {},
    adminsOp_: () => [{ email: 'juan@x', nombre: 'Juan', principal: true }], esAdminPrincipal_: () => true,
    agHerramientas_: () => ['buscar_reservas', 'enviar_a_huesped', 'agendar_en_epi', 'crear_tarea', 'escribir_a_equipo'].map(n => ({ name: n })),
    agEjecutar_: () => { st.ejecutadas++; return { ok: true }; }, epiSnap_: () => ({}),
    claudeTools_: (m, system, msgs) => { st.system = system; if (msgs.length > 1) st.vistos.push(msgs[msgs.length - 1]); return st.respuestas.shift() || { content: [{ type: 'text', text: 'Informe.' }] }; },
    EQ_EQUIPOS_: [], costoIA_: () => 0, playbookLeer_: () => '', opGuardar_() {}, pushA_() {}, eqRefrescarSuave_() {}, literalDeJuan_: () => '', literalIgual_: () => true
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(DIR, 'candado.js'), 'utf8'), ctx, { filename: 'candado.js' });
  vm.runInContext(fs.readFileSync(path.join(DIR, 'agentes.js'), 'utf8'), ctx, { filename: 'agentes.js' });
  return { ctx, st, P: () => ctx.agFilas_(st.hojas.ALMA_AG_PROPUESTAS, ctx.AGP_CAB_) };
}
const iso = ms => new Date(ms).toISOString();
const fila = (id, agente, hace, herramienta, entrada, estado) => ({ id, tarea: 't', agente, creado: iso(AHORA - hace), titulo: 'P ' + id, porque: '', herramienta, entrada: JSON.stringify(entrada), estado: estado || 'pendiente' });

/* 1 · el motivo */
(() => {
  const { ctx } = caja({ reservas: { HMFIN0001X: { checkout: '2026-12-28', status: 'accepted' }, HMCAN0002X: { status: 'cancelled' }, HMVIVA003X: { checkout: '2027-01-05', status: 'accepted' } } });
  const M = (h, e, hace) => ctx.agVenceMotivo_(fila('x', 'operaciones', hace || H, h, e), AHORA);
  ok(/2026-12-29/.test(M('agendar_en_epi', { propiedad: 'D1', fecha: '2026-12-29' })), 'una limpieza de ayer vence al pasar su día');
  ok(!M('agendar_en_epi', { propiedad: 'D1', fecha: '2026-12-30' }), 'la de hoy sigue');
  ok(!M('agendar_en_epi', { propiedad: 'D1', fecha: '2027-01-24' }, 20 * D), 'la de una fecha futura sigue aunque tenga 20 días');
  ok(!M('crear_tarea', { texto: 'x', vence: '2026-12-28' }, 2 * D) && M('crear_tarea', { texto: 'x', vence: '2026-12-28' }, 8 * D), 'el «vence» de una tarea no cuenta: sigue la regla de los 7 días');
  const revisada = fila('r', 'finanzas', 0, 'escribir_a_equipo', { persona: 'Juan', texto: 'x' }); revisada.creado = '2026-11-20T15:00:00.000Z';
  ok(!ctx.agVenceMotivo_(revisada, Date.parse('2026-12-15T12:00:00Z')) && ctx.agVenceMotivo_(revisada, Date.parse('2026-12-20T12:00:00Z')), 'lo que quedó vigente en el triaje del 12-dic cuenta sus 7 días desde esa revisión');
  ok(M('programar_mensaje', { persona: 'Selvin', texto: 'x', cuando: '2026-12-20 09:00' }), 'un mensaje programado para un día pasado vence');
  ok(/estadía terminó/.test(M('enviar_a_huesped', { codigo: 'HMFIN0001X', texto: 'x' })), 'un mensaje al huésped de una estadía que terminó vence');
  ok(/canceló/.test(M('marcar_resuelta', { codigo: 'HMCAN0002X' })), 'el de una reserva cancelada vence');
  ok(!M('enviar_a_huesped', { codigo: 'HMVIVA003X', texto: 'x' }, 2 * D), 'el de una estadía en curso sigue');
  ok(/7 días/.test(M('escribir_a_equipo', { persona: 'Recepción', texto: 'x' }, 8 * D)) && !M('escribir_a_equipo', { persona: 'Recepción', texto: 'x' }, 6 * D), 'sin fecha: a los 7 días');
})();

/* 2 · vencer */
(() => {
  const filas = [fila('a', 'operaciones', 2 * D, 'agendar_en_epi', { propiedad: 'D1', fecha: '2026-12-28' }), fila('b', 'huespedes', 9 * D, 'escribir_a_equipo', { persona: 'Recepción', texto: 'hola' }),
    fila('c', 'finanzas', 1 * D, 'crear_tarea', { texto: 'revisar', vence: '2027-01-02' }), fila('d', 'huespedes', 30 * D, 'enviar_a_huesped', { codigo: 'X', texto: 'y' }, 'rechazada')];
  const { ctx, st, P } = caja({ filas: { ALMA_AG_PROPUESTAS: filas } });
  const s = ctx.agVencer_({ seco: true, ahora: AHORA });
  ok(s.vencidas === 2 && P().filter(p => p.estado === 'pendiente').length === 3, 'seco solo mira (' + s.vencidas + ')');
  const r = ctx.agVencer_({ ahora: AHORA }), L = P(), por = id => L.filter(p => p.id === id)[0];
  ok(r.vencidas === 2 && r.por_agente.operaciones === 1 && r.por_agente.huespedes === 1, 'vence la limpieza pasada y la de 9 días');
  ok(por('a').estado === 'vencida' && /2026-12-28/.test(por('a').resultado) && por('a').decidio === 'alma' && por('a').decidido, 'queda «vencida» con su motivo, quién y cuándo');
  ok(por('c').estado === 'pendiente' && por('d').estado === 'rechazada', 'lo vigente y lo ya decidido no se tocan');
  ok(st.hojas.ALMA_AG_PROPUESTAS.escrituras === 1 && st.ejecutadas === 0, 'una sola escritura y nunca ejecuta la herramienta');
  ok(ctx.agVencidasSemana_('operaciones') === 1 && ctx.agVencidasSemana_() === 2, 'cuenta las vencidas de la semana por agente');
  const c2 = caja({ filas: { ALMA_AG_PROPUESTAS: [fila('e', 'huespedes', 10 * D, 'escribir_a_equipo', { persona: 'R', texto: 'x' })] }, props: { AGENTES_ON: '0' } });
  c2.ctx.agentesLatido_();
  ok(c2.P()[0].estado === 'vencida', 'el latido de cada hora vence lo viejo aunque los agentes estén en pausa');
  const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
  ok(/case 'agentes_vencer': return json_\(agVencer_\(\{ seco: !!body\.seco \}\)\)/.test(COD), 'el robot tiene agentes_vencer (con seco)');
})();

/* 3 · no repetir */
(() => {
  const { ctx } = caja();
  const pend = [fila('p1', 'operaciones', 3 * D, 'agendar_en_epi', { propiedad: 'Z7 - Monaco - D1', fecha: '2026-12-30', trabajo: 'Limpieza' }),
    fila('p2', 'huespedes', 6 * D, 'enviar_a_huesped', { codigo: 'HMAAAA1111', texto: 'Hola Ana, ¿pudiste entrar?' }),
    fila('p3', 'finanzas', 5 * D, 'crear_tarea', { texto: 'Pendiente financiero con la socia de Casa Sol: contestar correos, meses adeudados y recibos de luz', quien: 'Juan', vence: '2026-12-25' }),
    fila('p4', 'huespedes', 2 * D, 'escribir_a_equipo', { persona: 'Recepción Ignacio', texto: 'La huésped de 1402b (reserva HMBBBB2222) llega mañana a las 10 pm.' })];
  const I = (h, e) => ctx.agPropIgual_(h, e, pend);
  ok(I('agendar_en_epi', { propiedad: 'Z7 - Monaco - D1', fecha: '2026-12-30', trabajo: 'Limpieza', hora: '14:00' }), 'la misma limpieza otra vez → igual');
  ok(!I('agendar_en_epi', { propiedad: 'Z7 - Monaco - D4', fecha: '2026-12-30', trabajo: 'Limpieza' }), 'otra propiedad → pasa');
  ok(I('enviar_a_huesped', { codigo: 'HMAAAA1111', texto: 'Hola Ana, esperamos que todo esté bien.' }), 'otro mensaje al mismo huésped mientras uno espera → igual');
  ok(I('crear_tarea', { texto: 'URGENTE: socia de Casa Sol sigue esperando: contestar correos, meses adeudados, recibos de luz', quien: 'Juan', vence: '2026-12-30' }), 'la misma tarea con otro «vence» y otras palabras → igual');
  ok(!I('crear_tarea', { texto: 'Comprar focos para la lavandería de Brunelo', quien: 'Juan' }), 'otra tarea → pasa');
  ok(I('escribir_a_equipo', { persona: 'Recepción Ignacio', texto: 'Recordatorio: HMBBBB2222 llega hoy tarde, ¿quién la recibe?' }), 'otro aviso a la misma persona por la misma reserva → igual');
  ok(!I('escribir_a_equipo', { persona: 'Recepción Ignacio', texto: 'La huésped de 1004 (reserva HMCCCC3333) llega mañana a las 10 pm.' }), 'el mismo aviso por otra reserva → pasa');
  ok(!I('escribir_a_equipo', { persona: 'Recepción Brunelo', texto: 'La huésped de 1402b (reserva HMBBBB2222) llega mañana a las 10 pm.' }), 'a otra persona → pasa');
  /* en la ronda: la vieja (más de 8 atrás) también cuenta, y el agente recibe el porqué */
  const viejas = [fila('v0', 'operaciones', 6 * D, 'agendar_en_epi', { propiedad: 'Z10 - Ignacio - 1004', fecha: '2026-12-31', trabajo: 'Limpieza' })]
    .concat(Array.from({ length: 9 }, (_, k) => fila('v' + (k + 1), 'operaciones', 5 * D - k * H, 'crear_tarea', { texto: 'tarea distinta número ' + k + ' sobre ' + ['focos', 'toallas', 'llaves', 'agua', 'gas', 'wifi', 'puerta', 'cortina', 'basura'][k] })));
  const uso = (name, input, id) => ({ type: 'tool_use', id, name, input });
  const c = caja({ filas: { ALMA_AG_PROPUESTAS: viejas }, respuestas: [
    { content: [{ type: 'text', text: 'Falta limpieza.' }, uso('agendar_en_epi', { propiedad: 'Z10 - Ignacio - 1004', fecha: '2026-12-31', trabajo: 'Limpieza' }, 'a1'), uso('agendar_en_epi', { propiedad: 'Z7 - Monaco - D4', fecha: '2026-12-31', trabajo: 'Limpieza' }, 'a2'), uso('agendar_en_epi', { propiedad: 'Z7 - Monaco - D4', fecha: '2026-12-31', trabajo: 'Limpieza' }, 'a3')] },
    { content: [{ type: 'text', text: 'Informe final.' }] }] });
  const a = { id: 'operaciones', nombre: 'Operaciones', rol: 'r', mision: 'm', estado: 'activo', presupuesto_usd: 10, gasto_mes: 0, mes: '2026-12', herramientas: 'agendar_en_epi,crear_tarea' };
  const r = c.ctx.agenteCorrer_(a, 'a mano', 'revisa mañana');
  const res = ((c.st.vistos[0] || {}).content || []).map(x => JSON.parse(x.content));
  ok(r.propuestas.length === 1 && /D4/.test(r.propuestas[0].titulo), 'en la ronda solo queda la limpieza nueva (' + r.propuestas.length + ')');
  ok(res[0] && res[0].ok === false && /ya tienes una igual/.test(res[0].error), 'la igual a una pendiente vieja (más de 8 atrás) no se guarda y el agente sabe por qué');
  ok(res[2] && res[2].ok === false && /ya tienes una igual/.test(res[2].error), 'tampoco dos iguales en la misma ronda');
})();

/* 4 · se ve */
(() => {
  const filas = [fila('x1', 'operaciones', 3 * D, 'agendar_en_epi', {}, 'vencida'), fila('x2', 'operaciones', 20 * D, 'agendar_en_epi', {}, 'vencida')];
  filas[0].decidido = iso(AHORA - 2 * D); filas[1].decidido = iso(AHORA - 10 * D);
  const c = caja({ filas: { ALMA_AG_PROPUESTAS: filas } });
  const a = { id: 'operaciones', nombre: 'Operaciones', rol: 'r', mision: 'm', estado: 'activo', presupuesto_usd: 10, gasto_mes: 0, mes: '2026-12', herramientas: 'agendar_en_epi' };
  const r = c.ctx.agenteCorrer_(a, 'a mano', 'revisa');
  ok(/Vencieron sin decidir esta semana: 1/.test(r.informe), 'el informe del agente dice cuántas le vencieron esta semana');
  const EQ = fs.readFileSync(path.join(DIR, 'equipos.js'), 'utf8'), UI = fs.readFileSync(path.join(DIR, '..', 'js', 'alma-equipo.js'), 'utf8');
  ok(/p\.estado === 'vencida'/.test(EQ) && /' sin decidir esta semana\.'/.test(EQ), 'el estado de los equipos dice cuántas vencieron');
  ok(/o\.vencieron = P\.filter/.test(EQ) && /e\.vencieron/.test(UI) && /Vencieron: /.test(UI), 'la tarjeta de la esfera muestra cuántas vencieron');
})();

if (fallo) { console.log('::error::Las propuestas deben vencer solas (su fecha, su estadía o 7 días) y un agente no puede repetir una pendiente.'); process.exit(1); }
console.log('OK propuestas-vencen');
