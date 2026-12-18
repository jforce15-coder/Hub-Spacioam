#!/usr/bin/env node
/* Antialgoritmo para las sesiones de Claude (Decisión 109 (docs/decisiones/109-antialgoritmo-ideas-fuera-de-la-caja.md)): la MISMA pieza que usa Alma (apps-script/antialgoritmo.js),
   con su historial en ~/.local/state/antialgoritmo/ (o ANTIALGORITMO_ESTADO) en vez de las Propiedades del script.
   node .claude/skills/antialgoritmo/semilla.js idea|texto|visual [--sin-guardar]   → una semilla que no repite las recientes
   node .claude/skills/antialgoritmo/semilla.js jugadas                               → las últimas jugadas
   node .claude/skills/antialgoritmo/semilla.js jugada "<la jugada en pocas palabras>" → anota la de tu respuesta */
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const DIR = process.env.ANTIALGORITMO_ESTADO || path.join(os.homedir(), '.local', 'state', 'antialgoritmo');
const ARCH = path.join(DIR, 'estado.json');
let mem = {}; try { mem = JSON.parse(fs.readFileSync(ARCH, 'utf8')); } catch (e) { mem = {}; }
const guardar = () => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(ARCH, JSON.stringify(mem)); };
const props = { getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); guardar(); } };
const ctx = { console, JSON, Math, Date, String, Array, Object, RegExp, CFG: { TZ: 'Europe/Madrid' },
  PropertiesService: { getScriptProperties: () => props }, Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10) } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'apps-script', 'antialgoritmo.js'), 'utf8'), ctx);
const [que, ...resto] = process.argv.slice(2);
if (que === 'jugadas') {
  const l = ctx.antiJugadas_(12); console.log(l.length ? l.map(j => j.f + '  ' + j.m).join('\n') : 'todavía no hay jugadas');
} else if (que === 'jugada') {
  const t = resto.join(' ').trim(); if (!t) { console.error('uso: semilla.js jugada "<la jugada en pocas palabras>"'); process.exit(1); }
  ctx.antiJugadaGuardar_(t); console.log('anotada: ' + t);
} else {
  const tipo = ['idea', 'texto', 'visual'].includes(que) ? que : 'idea';
  const s = ctx.antiSemilla_(tipo, { guardar: !resto.includes('--sin-guardar') });
  Object.keys(s).forEach(k => console.log(k + ': ' + s[k]));
}
