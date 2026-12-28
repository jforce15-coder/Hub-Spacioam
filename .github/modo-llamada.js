/* De qué modo fue una llamada (apps-script/reporte_llamadas.js, rllModo_): lo usan Gasto, el reporte de llamadas, el
   reporte del día y las mediciones del equipo de ahorro.
   Pedido pc1798471758275 (#2324): la regla REUNIONES de la ficha de Juan (vozficha.js) nombra «MODO CONFERENCIA» en medio
   de una frase, y con la palabra suelta casi toda llamada de Juan contaba como conferencia (la línea «ElevenLabs · Modo
   conferencia» de Gasto salía inflada).
   1 · la ficha de Juan, sin el bloque de la app, no es conferencia
   2 · con el bloque que pone la app (VozNativa.swift: «\n\nMODO CONFERENCIA: Juan está en una reunión…»), sí
   3 · los otros modos siguen igual (teléfono, app, Hub)
   node .github/modo-llamada.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = { JSON, Math, String, Number, Object, Array, Date, isNaN, CLAUDE_DERIVAR_REGLA_: 'DERIVAR A CLAUDIO.' };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'reporte_llamadas.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'vozficha.js'), 'utf8'), ctx);
const web = { conversation_initiation_source: 'websocket_api' }, juan = 'LLAMADA DESDE LA APP DEL HUB DE SPACIO AM.' + ctx.vozFichaJuan_();
ok(ctx.rllModo_(web, { quien_llama: 'REUNIONES: si tu ficha dice MODO CONFERENCIA, ya la estás escuchando.' }) === 'llamada_hub', '1 · nombrar «MODO CONFERENCIA» en una frase no la vuelve conferencia');
ok(ctx.rllModo_(web, { quien_llama: juan }) === 'llamada_hub', '1 · la ficha de Juan sola no cuenta como conferencia: ' + ctx.rllModo_(web, { quien_llama: juan }));
const conf = juan + '\n\nMODO CONFERENCIA: Juan está en una reunión y tú la escuchas en silencio. LO ÚLTIMO QUE SE DIJO:\nalgo';
ok(ctx.rllModo_(web, { quien_llama: conf }) === 'conferencia', '2 · con el bloque de la app sí es conferencia');
ok(ctx.rllModo_(web, { quien_llama: 'MODO CONFERENCIA: escucha.' }) === 'conferencia', '2 · también si el bloque abre la ficha');
ok(ctx.rllModo_({ conversation_initiation_source: 'sip_trunk' }, { quien_llama: juan }) === 'llamada_whatsapp', '3 · teléfono');
ok(ctx.rllModo_(web, { quien_llama: juan + '\nESTÁS EN LA APP DE ALMA (iPhone): x' }) === 'llamada_app', '3 · app de Alma');
ok(ctx.rllModo_(web, {}) === 'llamada_hub', '3 · Hub sin ficha');
ok(ctx.rllModo_(web, { quien_llama: juan + '\n\nMODO ANILLO: Juan te habla desde su anillo.' }) === 'llamada_app', '3 · el anillo sin conferencia es app');
process.exit(fallo);
