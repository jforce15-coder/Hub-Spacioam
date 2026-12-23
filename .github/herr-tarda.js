/* Una herramienta lenta no empieza sin tiempo (guardia 10-dic-2026, «el Hub tarda más» parte 5): en una llamada, la
   secretaria llamó a pedir_a_agente con 3,3 s de plazo restante (no estaba en AG_HERR_TARDA_ y se le calculaban 2,5 s),
   tardó 7,7 s y contestó a los 18,9 s. Revisa que:
   1. agHerrTarda_ da a pedir_a_agente al menos 8 s, y una corrida rápida aprendida no baja el piso de la tabla;
   2. con 3,3 s de plazo, opAgenteBucle_ no ejecuta pedir_a_agente: pasa a segundo plano (seguira) y anota el corte;
   3. pasar a segundo plano no rehace el disparador si ya hay uno (vsp_disp) y deja medidas (corte_det, tras_corte);
   4. la voz fluida usa el mismo piso (fluidaHerrMs_).
   node .github/herr-tarda.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const varDe = (src, nombre) => { const m = new RegExp('\\nvar ' + nombre + ' = [^\\n]*').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };

const AGE = leer('agente.js');
const contexto = cache => {
  const c = { String, Number, Math, Object, Date, JSON, Array, console: { log() {}, warn() {}, error() {} },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null) }) } };
  vm.createContext(c);
  vm.runInContext([varDe(AGE, 'AGENTE_MARGEN_VUELTA_'), varDe(AGE, 'AG_HERR_TARDA_'), sacar(AGE, 'agHerrTarda_')].join('\n'), c);
  return c;
};

/* 1 · cuánto se le calcula a cada herramienta */
ok(contexto({}).agHerrTarda_('pedir_a_agente') >= 8000, '1 · pedir_a_agente sin medida: ' + contexto({}).agHerrTarda_('pedir_a_agente') + ' ms (antes 2500)');
ok(contexto({ herr_ms_pedir_a_agente: '1200' }).agHerrTarda_('pedir_a_agente') >= 8000, '1 · una corrida rápida (1,2 s) no baja el piso de la tabla');
ok(contexto({ herr_ms_pedir_a_agente: '12000' }).agHerrTarda_('pedir_a_agente') === 12000, '1 · si lo aprendido es mayor (12 s), vale lo aprendido');
ok(contexto({ herr_ms_pedir_a_agente: '30000' }).agHerrTarda_('pedir_a_agente') === 15000, '1 · el tope sigue en 15 s');
ok(contexto({ herr_ms_buscar_reservas: '900' }).agHerrTarda_('buscar_reservas') === 6000, '1 · buscar_reservas tampoco baja de su tabla');
ok(contexto({ herr_ms_ver_nota: '900' }).agHerrTarda_('ver_nota') === 2500, '1 · fuera de la tabla, una rápida sigue en el margen (2,5 s)');
ok(contexto({ herr_ms_ver_nota: '4000' }).agHerrTarda_('ver_nota') === 4000, '1 · fuera de la tabla, sigue lo aprendido (sin cambio)');

/* 2 · el caso de la guardia: 3,3 s de plazo y pedir_a_agente */
const c2 = contexto({});
let guardado = null, ejecutadas = [], ia = 0;
Object.assign(c2, {
  AGENTE_PLAZO_: Date.now() + 3300, AG_MS_: {}, AGENTE_APP_: true, AGENTE_PEDIDO_: 'por qué sigue el diseño anterior', AGENTE_CONF_: false, AGENTE_CONV_: '',
  vozSeguirGuardar_: o => { guardado = o; return 'sgX'; },
  agEjecutar_: n => { ejecutadas.push(n); return { ok: true }; }, agMsHerr_: () => {}, claudeTools_: () => { ia++; return null; }
});
vm.runInContext(sacar(AGE, 'opAgenteBucle_'), c2);
const msgs = [{ role: 'user', content: 'pregunta' }, { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'pedir_a_agente', input: {} }] }];
const r = c2.opAgenteBucle_({ email: 'admin@ejemplo' }, 'sys', msgs, [], { hechas: [] }, 0, false, false);
ok(r && r.seguira === true && r.id === 'sgX', '2 · con 3,3 s de plazo pasa a segundo plano (seguira)');
ok(!ejecutadas.length && !ia, '2 · pedir_a_agente no se ejecuta dentro de la llamada');
ok(guardado && guardado.msgs === msgs && c2.AG_MS_.corte > 0, '2 · lo deja guardado con su conversación y anota la hora del corte');
const bucle = sacar(AGE, 'opAgenteBucle_');
ok(bucle.indexOf('vencido(agHerrTarda_(u.name))') > 0 && bucle.indexOf('vencido(agHerrTarda_(u.name))') < bucle.indexOf('agEjecutar_(adm, u.name'), '2 · el plazo se mira antes de ejecutar cada herramienta');

/* 3 · pasar a segundo plano rápido y medido */
const RET = leer('retomar.js'), sg = sacar(RET, 'vozSeguirGuardar_'), enc = sacar(RET, 'seguirEncolar_'), pronto = sacar(RET, 'vozSeguirPronto');
ok(/seguirEncolar_\(id, o\.email, paso\)/.test(sg) && !/ScriptApp/.test(sg) && /c\.get\('vsp_disp'\)/.test(enc) && /c\.put\('vsp_disp', '1', 60\)/.test(enc) && enc.indexOf("c.get('vsp_disp')") < enc.indexOf('ScriptApp.newTrigger'), '3 · si ya hay un disparador reciente (vsp_disp), no lo borra ni lo crea otra vez');
ok(/remove\('vsp_disp'\)/.test(pronto) && pronto.indexOf("remove('vsp_disp')") < pronto.indexOf('for (var n = 0'), '3 · vozSeguirPronto quita la marca al empezar (el próximo corte programa otro)');
ok(/AG_MS_\.corte_det = det/.test(sg), '3 · vozSeguirGuardar_ deja cuánto tardó cada parte (corte_det)');
const VOZ = leer('voz.js'), sec = sacar(VOZ, 'vozSecretaria_');
ok(/VOZ_MS_\.tras_corte = /.test(sec) && /VOZ_MS_\.sg_guardar = /.test(sec), '3 · la secretaria anota tras_corte y sg_guardar en voz_traza');

/* 4 · la voz fluida, con el mismo piso */
const FL = leer('vozfluida.js'), c4 = contexto({ herr_ms_pedir_a_agente: '1000' });
vm.runInContext(sacar(FL, 'fluidaHerrMs_'), c4);
ok(c4.fluidaHerrMs_('pedir_a_agente') === 8000, '4 · fluidaHerrMs_ no baja de la tabla (1 s aprendido → ' + c4.fluidaHerrMs_('pedir_a_agente') + ' ms)');

process.exit(fallo);
