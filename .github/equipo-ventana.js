/* La ventana del equipo (apps-script/Código.js, equipoActivo_ y procesarTurno_), con dobles, sin Google ni internet.
   28-nov-2026 (pc1795919901891): Juan le contestó a un huésped y lo que el huésped escribió 3 min después («¿Verdad?») quedó
   en «silencio» para siempre: la ventana del equipo (MIN_EQUIPO_ACTIVO, 30 min) terminó y nadie volvió a mirarlo.
   Revisa:
   1. equipoActivo_ devuelve cuándo termina la ventana (ms) mientras está abierta, y 0 sin equipo o ya cerrada; lo
      automático, lo de Alma y la contención no abren ventana;
   2. procesarTurno_, con la ventana abierta, deja el turno «pendiente» con su próximo intento al cerrarse la ventana
      (no lo cierra en «silencio»).
   node .github/equipo-ventana.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const sacar = n => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };

/* 1 · equipoActivo_ */
const ctx = { Date, Number, String, cfg_: k => ({ MIN_EQUIPO_ACTIVO: 30 })[k], textosAlma_: () => ['Texto que mandó Alma.'], esContencion_: t => /^Ya lo vi\./.test(t) };
vm.createContext(ctx); vm.runInContext(sacar('equipoActivo_'), ctx);
const hace = min => new Date(Date.now() - min * 60000).toISOString();
const G = (min, texto) => ({ tipo: 'guest', created: hace(min), texto });
const E = (min, texto, extra) => Object.assign({ tipo: 'host', created: hace(min), texto }, extra || {});
const v1 = ctx.equipoActivo_([G(5, '¿Cuál es el código?'), E(3, 'Tu código es: 1234'), G(1, '¿Verdad?')], 'X');
ok(v1 > Date.now() + 26 * 60000 && v1 < Date.now() + 28 * 60000, '1 · el equipo escribió hace 3 min: la ventana termina en unos 27 min (devuelve cuándo)');
ok(ctx.equipoActivo_([G(50, 'Hola'), E(40, 'Tu código es: 1234'), G(38, '¿Verdad?')], 'X') === 0, '1 · el equipo escribió hace 40 min: la ventana ya cerró (0)');
ok(ctx.equipoActivo_([G(5, 'Hola'), E(3, 'Bienvenido', { auto: true }), E(2, 'Ya lo vi. Le avisé al equipo.'), E(1, 'Texto que mandó Alma.')], 'X') === 0, '1 · lo automático, la contención y lo que mandó Alma no abren ventana');

/* 2 · procesarTurno_: con la ventana abierta el turno espera y se revisa otra vez (no queda en «silencio») */
const pt = sacar('procesarTurno_');
const rama = (/\n  if \(ctx\.equipoActivo && Number\(ctx\.equipoActivo\) > Date\.now\(\)\) \{[\s\S]*?\n  \}/.exec(pt) || [''])[0];
const silencio = pt.indexOf("marcarTodos('silencio', 'equipo gestionando')");
ok(rama && /return set_\(sh, lider, \{ proximo: new Date\(Number\(ctx\.equipoActivo\) \+ 60000\)/.test(rama) && !/marcarTodos/.test(rama), '2 · con la ventana abierta: el turno sigue pendiente, con su próximo intento al cerrarse la ventana');
ok(silencio > 0 && pt.indexOf(rama) < silencio, '2 · la espera va antes del «silencio» de siempre');
ok(pt.indexOf('turnoPendiente_(hilo)') > 0 && pt.indexOf('turnoPendiente_(hilo)') < pt.indexOf(rama), '2 · al revisarlo otra vez, si el equipo ya contestó queda «omitido» (turnoPendiente_ va antes)');

if (fallo) { console.log('::error::La ventana del equipo no pasa (apps-script/Código.js, equipoActivo_ / procesarTurno_)'); process.exit(1); }
console.log('OK ventana del equipo');
