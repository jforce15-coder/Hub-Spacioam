/* Reporte de llamadas (apps-script/reporte_llamadas.js), con dobles: sin ElevenLabs, sin hojas, sin red.
   Mejora de llamadas (#1428): el reporte separa el silencio real del que ya cubren el tecleo y la Música de espera
   (pct_muerto_sin_espera), dice si un corte se reabrió solo (cortes_diagnostico) y qué herramienta tarda (herramientas).
   El WhatsApp del administrador espera lo que falta de los 20 s en la misma ejecución (opWaEsperaViva_), sin el retraso
   del disparador de Apps Script.
   node .github/reporte-llamadas.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(DIR, 'reporte_llamadas.js'), 'utf8');

let detalle = {};
const ctx = {
  console, JSON, Math, Object, Number, String, Array, Date, isNaN,
  uf_: () => ({ getContentText: () => JSON.stringify(detalle) }),
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
  rllModo_: () => 'llamada_app'
};
vm.createContext(ctx); vm.runInContext(src, ctx);
ctx.rllModo_ = () => 'llamada_app';   // el de verdad mira las variables de la llamada; aquí da igual

/* 1 · rllUna_: 60 s, dos turnos, una herramienta de 6 s */
detalle = { metadata: {}, transcript: [
  { role: 'user', message: 'hola, cuántas limpiezas hay', time_in_call_secs: 2 },
  { role: 'agent', message: 'Déjame ver.', time_in_call_secs: 40, tool_results: [{ tool_name: 'secretaria', tool_latency_secs: 6 }] }] };
const u = ctx.rllUna_({ conversation_id: 'x', call_duration_secs: 60, termination_reason: '', conversation_initiation_source: 'websocket_api', start_time_unix_secs: 1000 }, {});
ok(u.pct_muerto_sin_espera < u.pct_muerto, '1 · pct_muerto_sin_espera (' + u.pct_muerto_sin_espera + ') resta la espera de herramientas a pct_muerto (' + u.pct_muerto + ')');
ok(u.seg_tras_ultimo === 20, '1 · seg_tras_ultimo cuenta desde el último turno (20 s)');
ok(u.ultima_herramienta === 'secretaria' && u.seg_herramientas === 6, '1 · ultima_herramienta y seg_herramientas');
ok(u.fuente === 'websocket_api' && u.inicio === 1000, '1 · fuente e inicio');
ok(ctx.rllAgrupar_([u]).llamada_app.pct_muerto_sin_espera === u.pct_muerto_sin_espera, '1 · rllAgrupar_ promedia pct_muerto_sin_espera por modo');

/* 2 · rllCortes_: un corte reabierto a los 10 s y otro sin siguiente */
const corte = 'websocket 1006 abnormal closure';
ok(ctx.rllFin_(corte) === 'Se cortó la conexión', '2 · el doble de corte se lee como «Se cortó la conexión»');
const lista = [
  { start_time_unix_secs: 1000, call_duration_secs: 50, termination_reason: corte },
  { start_time_unix_secs: 1060, call_duration_secs: 30, termination_reason: '' },
  { start_time_unix_secs: 5000, call_duration_secs: 40, termination_reason: corte }];
const M = [
  { modo: 'llamada_app', fuente: 'websocket_api', seg: 50, fin: 'Se cortó la conexión', ultima_herramienta: 'a_mano', seg_tras_ultimo: 3, inicio: 1000 },
  { modo: 'conferencia', fuente: 'websocket_api', seg: 40, fin: 'Se cortó la conexión', ultima_herramienta: '', seg_tras_ultimo: 1, inicio: 5000 },
  { modo: 'conferencia', fuente: 'websocket_api', seg: 30, fin: 'Alma colgó al terminar', inicio: 1060 }];
const c = ctx.rllCortes_(lista, M);
ok(c.reabiertos === 1 && c.sin_reabrir === 1, '2 · reabiertos 1 y sin_reabrir 1');
ok(c.detalle.length === 2 && c.detalle[0].reabierta === true && c.detalle[1].reabierta === false, '2 · el detalle marca cuál se reabrió');
ok(c.por_modo.llamada_app === 1 && c.por_modo.conferencia === 1, '2 · por_modo cuenta solo los cortes');
ok(!JSON.stringify(c).match(/conversation_id|texto|message/), '2 · sin ids ni textos');

/* 3 · rllHerramientas_: la lenta primero, mas_de_8s */
const h = ctx.rllHerramientas_([{ herramientas: [{ n: 'a_mano', s: 1, error: false }, { n: 'secretaria', s: 9, error: false }] },
  { herramientas: [{ n: 'secretaria', s: 12, error: true }, { n: 'a_mano', s: 1.2, error: false }] }]);
const k = Object.keys(h);
ok(k[0] === 'secretaria' && k[1] === 'a_mano', '3 · la herramienta más lenta va primero');
ok(h.secretaria.mas_de_8s === 2 && h.secretaria.errores === 1 && h.secretaria.media_s === 10.5 && h.secretaria.max_s === 12, '3 · media, máximo, más de 8 s y errores');

/* 4 · opWaEsperaViva_: espera lo que falta si es poco */
ok(ctx.opWaEsperaViva_(0) === 0 && ctx.opWaEsperaViva_(12000) === 12500 && ctx.opWaEsperaViva_(40000) === 0, '4 · opWaEsperaViva_ 0→0, 12000→12500, 40000→0');
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/function opWaProcesar_\(\)[\s\S]*?\n  return falta;\n\}/.test(cod), '4 · opWaProcesar_ devuelve lo que falta');
ok(/opWaEsperaViva_\(f \|\| 0\)/.test(cod), '4 · opWaPronto usa opWaEsperaViva_');

process.exit(fallo);
