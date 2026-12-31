/* Prueba A/B de skills contra agentes (apps-script/pruebaab.js, Juan, 5-dic-2026), con dobles y sin red:
   · los scripts de las skills dan lo esperado en cada caso de prueba (si no, el camino B partiría con ventaja falsa o en contra);
   · las reglas son las mismas en el prompt del agente (A) y en el SKILL.md (B), y el agente general (B) solo ve nombres y
     descripciones hasta que lee una skill;
   · ningún camino puede mandar nada (A sin herramientas; B solo leer_skill y correr_script) y los casos no traen teléfonos ni correos;
   · el juez es ciego: no ve las palabras que delatan el camino y su nota vuelve al camino correcto aunque el orden se sortee;
   · el tope: con el gasto cerca de PAB_TOPE_USD_ no corre otro par y se cierra con el comparativo; a las 72 h también;
   · camino C, skill ejecutada (Juan, 8-dic-2026: «le quitamos el razonamiento para que solo sea ejecución»): el script corre
     ANTES del modelo, a lo más 1 llamada y sin herramientas, el system es el SKILL.md fijo (sin nada del pedido) y lleva
     cache_control (claudeSystem_ de agente.js); si el script ya da la respuesta, solo la llamada corta final que calienta su
     texto (caminoc.js, la misma función de las rutas reales) y sin cambiar ningún dato.
   node .github/prueba-ab.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const props = {}, hojas = {}, disparadores = [], llamadas = [];
let azar = 0.3, guion = null;
const hoja = nombre => hojas[nombre] || (hojas[nombre] = { filas: [], appendRow(f) { this.filas.push(f); }, clearContents() { this.filas = []; },
  getDataRange() { const t = this; return { getValues: () => t.filas.map(f => f.slice()) }; },
  getRange(r, c, n, m) { const t = this; return { setValues: v => { t.filas = v.map(f => f.slice()); } }; } });
const ctx = { console, JSON, Object, Array, String, Number, Date, RegExp, isNaN, Boolean,
  Math: Object.assign(Object.create(Math), { random: () => azar }),
  CFG: { MODELO_REDACTOR: 'modelo-prueba' },
  costoIA_: (m, u) => ((u.input_tokens || 0) * 3 + (u.output_tokens || 0) * 15) / 1e6,
  claudeTools_: (modelo, system, msgs, tools, max, opc) => { llamadas.push({ system, msgs: JSON.parse(JSON.stringify(msgs)), tools, opc }); return guion(system, msgs, tools, opc); },
  celdaSegura_: x => x, hojaCrear_: (n, cab) => { const h = hoja(n); if (!h.filas.length) h.filas.push(cab.slice()); return h; },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); } }) },
  ScriptApp: { getProjectTriggers: () => disparadores.slice(), deleteTrigger: t => disparadores.splice(disparadores.indexOf(t), 1),
    newTrigger: h => ({ timeBased: () => ({ everyHours: () => ({ create: () => disparadores.push({ getHandlerFunction: () => h }) }) }) }) },
  cupoPermite_: () => true };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'pruebaab.js'), 'utf8'), ctx, { filename: 'pruebaab.js' });
vm.runInContext(fs.readFileSync(path.join(DIR, 'pruebaspuerta.js'), 'utf8'), ctx, { filename: 'pruebaspuerta.js' });   // el activador y su disparador viven en la puerta (Decisión 258)
vm.runInContext(fs.readFileSync(path.join(DIR, 'vara.js'), 'utf8'), ctx, { filename: 'vara.js' });   // el veredicto lo da la vara (Decisión 020)
vm.runInContext(fs.readFileSync(path.join(DIR, 'caminoc.js'), 'utf8'), ctx, { filename: 'caminoc.js' });   // el camino C de las rutas reales (Decisión 022)
const CALENTAR = vm.runInContext('CAMINOC_CALENTAR_SYSTEM_', ctx), calienta = s => s === CALENTAR;
const tibio = msgs => ({ usage: { input_tokens: 300, output_tokens: 60 }, content: [{ type: 'text', text: 'Mira: ' + JSON.parse(msgs[0].content).texto }] });
const T = vm.runInContext('PAB_TAREAS_', ctx);

/* 1 · Los scripts dan lo esperado. */
T.filter(t => t.objetivo).forEach(t => t.casos.forEach(c => {
  const r = t.script(c.entrada), o = Object.assign({}, r, { choques: r.choques && r.choques.map(x => x.unidad) });
  ok(t.objetivo(o, c.esperado) === 1, t.id + ' ' + c.id + ': el script da lo esperado (' + JSON.stringify(r).slice(0, 120) + ')');
}));
const d = T.find(t => t.id === 'borrador_respuesta').script(T.find(t => t.id === 'borrador_respuesta').casos[2].entrada);
ok(d.temas_sin_dato.indexOf('gimnasio') >= 0 && d.datos_relevantes.agua && d.idioma === 'es', 'borrador: el script trae el dato del agua y marca el gimnasio como sin dato');
ok(T.find(t => t.id === 'borrador_respuesta').script(T.find(t => t.id === 'borrador_respuesta').casos[0].entrada).idioma === 'en', 'borrador: reconoce un mensaje en inglés');

/* 2 · Mismas reglas en los dos caminos; B solo ve descripciones. */
const B = ctx.pabPromptB_();
T.forEach(t => {
  const a = ctx.pabPromptA_(t), md = ctx.pabSkillMd_(t);
  ok(t.reglas.every(r => a.indexOf(JSON.stringify(r).slice(1, -1)) >= 0 && md.indexOf(r) >= 0), t.id + ': las reglas son las mismas en el prompt del agente y en su SKILL.md');
  ok(JSON.parse(a).rol && JSON.parse(a).formato_de_respuesta && JSON.parse(a).restricciones, t.id + ': el prompt del agente es JSON (rol, tarea, contexto, pasos, restricciones, formato)');
  ok(B.indexOf(t.descripcion) >= 0 && !t.reglas.some(r => B.indexOf(JSON.stringify(r).slice(1, -1)) >= 0), t.id + ': el agente general ve la descripción, no las reglas');
  ok(/^---\nname: /.test(md), t.id + ': el SKILL.md tiene su cabecera name y description');
});

/* 3 · Nada se puede mandar; casos sin datos personales. */
const herr = vm.runInContext('PAB_HERR_', ctx).map(h => h.name).sort().join();
ok(herr === 'correr_script,leer_skill', 'el camino B solo tiene leer_skill y correr_script');
const casos = JSON.stringify(T.map(t => t.casos));
ok(!/\+\d{3}|\b\d{4}[\s-]?\d{4}\b|\b\d{10}\b|[\w.-]+@(?!anthropic)[\w-]+\.[a-z]{2,}/.test(casos), 'los casos de prueba no traen teléfonos ni correos');

/* 4 · Un par con dobles: A contesta directo, B lee la skill y corre el script; el juez es ciego. */
props.PRUEBA_AB = JSON.stringify({ inicio: new Date().toISOString(), fin: new Date(Date.now() + 3600e3).toISOString(), gasto_usd: 0, pares: 0, siguiente: 0, terminado: '' });
const uso = { input_tokens: 1000, output_tokens: 200 };
guion = (system, msgs, tools) => {
  if (/Juez de calidad/.test(system)) {
    const u = JSON.parse(msgs[0].content);
    ok(!/skill|script|SKILL\.md/i.test(u.respuesta_X + u.respuesta_Y), 'el juez no ve las palabras que delatan el camino');
    return { usage: uso, content: [{ type: 'text', text: '{"X":{"correcto":5,"completo":5,"claro":4,"listo":5,"corregir":false},"Y":{"correcto":2,"completo":3,"claro":3,"listo":2,"corregir":true},"mejor":"X","porque":"X acierta"}' }] };
  }
  if (!tools.length) return { usage: uso, content: [{ type: 'text', text: '{"tipo":"busqueda","urgente":false,"razon":"x"}' }] };
  const n = msgs.length;
  if (n === 1) return { usage: uso, content: [{ type: 'tool_use', id: 't1', name: 'leer_skill', input: { nombre: 'clasificar_solicitud' } }] };
  if (n === 3) return { usage: uso, content: [{ type: 'tool_use', id: 't2', name: 'correr_script', input: { nombre: 'clasificar_solicitud' } }] };
  const res = JSON.parse(msgs[n - 1].content[0].content);
  return { usage: uso, content: [{ type: 'text', text: 'Según la skill y su script: ' + JSON.stringify({ tipo: res.resultado.tipo, urgente: res.resultado.urgente, razon: 'y' }) }] };
};
azar = 0.3;   // A va primero para el juez (X = A)
let r = ctx.pabRobot_({ accion: 'correr' });
const filas = hojas.PRUEBA_AB.filas, cab = filas[0], fa = filas[1], fb = filas[2], col = k => cab.indexOf(k);
ok(r.ok && filas.length === 3 && fa[col('camino')] === 'A' && fb[col('camino')] === 'B', 'un par deja dos filas, una por camino');
ok(fa[col('resultado')] === 'ganó' && fb[col('resultado')] === 'perdió' && fa[col('juez_total')] === 19 && fb[col('juez_total')] === 10, 'la nota del juez vuelve a su camino (X = A)');
ok(fb[col('leyo_skill')] === 'sí' && fb[col('uso_script')] === 'sí' && fb[col('turnos')] === 3 && fa[col('turnos')] === 1, 'B anota que leyó la skill y usó el script; A contesta en un turno');
ok(fb[col('objetivo')] === 1 && fa[col('objetivo')] === 0, 'el objetivo compara con lo esperado (caso c1: compuesta y urgente)');
ok(JSON.parse(props.PRUEBA_AB).pares === 1 && JSON.parse(props.PRUEBA_AB).gasto_usd > 0, 'el par suma su gasto al estado');
const crearHoja = ctx.hojaCrear_; ctx.hojaCrear_ = () => { throw new Error('Spreadsheets timed out'); };
try { ctx.pabRobot_({ accion: 'correr' }); } catch (err) {}
ctx.hojaCrear_ = crearHoja;
ok(JSON.parse(props.PRUEBA_AB).pares === 2, 'si la hoja falla después de las llamadas, el gasto del par igual queda contado');
ok(llamadas.every(l => /^Prueba A\/B · (agente|skill|skill ejecutada|skill ejecutada · calentar|juez)$/.test(l.opc.funcion)), 'cada llamada queda en el gasto como «Prueba A/B · …»');
azar = 0.7; filas.length = 1;
ctx.pabRobot_({ accion: 'correr' });
ok(hojas.PRUEBA_AB.filas[1][col('resultado')] === 'perdió' && hojas.PRUEBA_AB.filas[2][col('resultado')] === 'ganó', 'con el orden al revés (X = B), la nota también vuelve a su camino');
const b2 = hojas.PRUEBA_AB.filas[2][col('salida')];
ok(/skill/i.test(b2), 'la hoja guarda la salida tal cual (solo el juez la ve tachada)');

/* 5 · El tope y las 72 h. */
let e = JSON.parse(props.PRUEBA_AB); e.gasto_usd = vm.runInContext('PAB_TOPE_USD_ - PAB_PAR_MAX_USD_', ctx) + 0.01; props.PRUEBA_AB = JSON.stringify(e);
ctx.pabDisparador_(true);
const antes = llamadas.length; ctx.pruebaAbHora();
e = JSON.parse(props.PRUEBA_AB);
ok(llamadas.length === antes && e.terminado && /tope/.test(e.motivo) && !disparadores.length, 'cerca del tope no corre otro par: se cierra y se apaga el disparador');
ok(hojas.PRUEBA_AB_COMPARATIVO && hojas.PRUEBA_AB_COMPARATIVO.filas.length >= 13, 'al cerrar deja el comparativo en su hoja');
ok(vm.runInContext('PAB_TOPE_USD_', ctx) <= 10, 'el tope total no pasa de US$10');
r = ctx.pabRobot_({ accion: 'iniciar' });
ok(r.ok && disparadores.length === 1 && /ya corre/.test(ctx.pabRobot_({ accion: 'iniciar' }).error), 'iniciar crea un solo disparador y no inicia dos veces');
e = JSON.parse(props.PRUEBA_AB); e.fin = new Date(Date.now() - 1000).toISOString(); props.PRUEBA_AB = JSON.stringify(e);
ctx.pruebaAbHora();
ok(/72 h/.test(JSON.parse(props.PRUEBA_AB).motivo) && !disparadores.length, 'a las 72 h se cierra sola');

/* 6 · El veredicto: la vara con puntaje (Decisión 020). */
const base = { n: 10, errores_pct: 0, ms_mediana: 10000, costo_prom: 0.02, objetivo_prom: 0.9, juez_prom: 16, corregir_pct: 10 };
const v = (a, b, el) => ctx.pabVeredicto_(Object.assign({}, base, a), Object.assign({}, base, b), el);
ok(/^skill \(mejor resultado/.test(v({}, { juez_prom: 17.5 })), 'veredicto: mejor resultado con skill');
ok(/^agente \(mejor/.test(v({}, { objetivo_prom: 0.7 })), 'veredicto: mejor calidad con agente');
ok(/^skill \(resultado parejo/.test(v({}, { costo_prom: 0.012 })), 'veredicto: calidad pareja, skill más barata');
ok(/^agente \(resultado parejo/.test(v({}, { costo_prom: 0.03, ms_mediana: 15000 })), 'veredicto: calidad pareja, agente más barato y rápido');
/* resumir_dia con los promedios del comparativo de 112 corridas (el costo, relativo al del agente): muy parejas y la skill cuesta 2,6 veces → cerrada. */
const RA = { n: 23, errores_pct: 4, ms_mediana: 3898, costo_prom: 1, objetivo_prom: 0.75, juez_prom: 18.2, corregir_pct: 17 };
const RB = { n: 23, errores_pct: 0, ms_mediana: 5610, costo_prom: 2.608, objetivo_prom: 1, juez_prom: 18.7, corregir_pct: 13 };
ok(/^cerrada: ¿A o B\? · 86 contra 90,7$/.test(ctx.pabVeredicto_(RA, RB)), 'veredicto: resumir_dia queda cerrada (86 contra 90,7) y se pregunta A o B');
ok(/^skill \(elegida por Juan\)/.test(ctx.pabVeredicto_(RA, RB, 'B')) && /^agente \(elegido por Juan\)/.test(ctx.pabVeredicto_(RA, RB, 'A')), 'veredicto: con la respuesta del principal, manda su elección');
ok(v({ n: 2 }, {}) === 'faltan datos', 'veredicto: con menos de 3 corridas, faltan datos');

/* 7 · La hoja sin su fila de títulos (8-dic-2026: la creación se cortó y las 112 corridas quedaron sin títulos): el
   comparativo igual las cuenta, leyéndolas con los nombres de PAB_CAB_. */
const conTit = hojas.PRUEBA_AB.filas.slice(), datos = conTit.filter(f => /^par\d/.test(String(f[0])));
ok(datos.length >= 2, 'hay corridas guardadas para probar la lectura');
const nA = datos.filter(f => f[5] === 'A').length, nB = datos.filter(f => f[5] === 'B').length;
let cmp = ctx.pabComparativo_(false);
ok(cmp.total.A.n === nA && cmp.total.B.n === nB, 'con títulos, el comparativo cuenta todas las corridas');
hojas.PRUEBA_AB.filas = datos.map(f => f.slice());
cmp = ctx.pabComparativo_(false);
ok(cmp.total.A.n === nA && cmp.total.B.n === nB, 'sin la fila de títulos, el comparativo igual cuenta todas las corridas');
hojas.PRUEBA_AB.filas = conTit;

/* 8 · Camino C · skill ejecutada. */
const orden = [];
T.forEach(t => {
  const sc = t.script; t.script = x => { orden.push('script'); return sc(x); };
  t.casos.forEach(c => {
    orden.length = 0;
    const antesC = llamadas.length;
    const g = guion;
    guion = (system, msgs) => { orden.push('modelo'); return calienta(system) ? tibio(msgs) : { usage: uso, content: [{ type: 'text', text: JSON.stringify({ idioma: 'es', borrador: 'x', temas_sin_dato: [] }) }] }; };
    const r = ctx.pabCamino_('C', t, c), mias = llamadas.slice(antesC);
    guion = g;
    ok(mias.length <= 1 && r.turnos === mias.length, t.id + ' ' + c.id + ': C hace a lo más 1 llamada (' + mias.length + ')');
    ok(orden[0] === 'script', t.id + ' ' + c.id + ': en C el script corre antes del modelo');
    if (t.completa) {
      ok(mias.length === 1 && calienta(mias[0].system) && mias[0].opc.funcion === 'Prueba A/B · skill ejecutada · calentar' && r.json && (!t.objetivo || t.objetivo(r.json, c.esperado) === 1),
        t.id + ' ' + c.id + ': el script da la respuesta completa y solo la llamada corta final la calienta');
      ok(r.calentado && /^Mira: /.test(r.json[t.campo]) && JSON.parse(mias[0].msgs[0].content).texto === t.completa(t.script(c.entrada), c.entrada)[t.campo],
        t.id + ' ' + c.id + ': la llamada corta final recibe el texto de la plantilla (' + t.campo + ') y su versión cálida queda en la respuesta');
      return;
    }
    mias.forEach(l => {
      ok(!l.tools.length, t.id + ' ' + c.id + ': C no lleva herramientas (no hay nada que descubrir)');
      ok(l.system === ctx.pabSkillMd_(t, true) && l.system.indexOf(JSON.stringify(c.entrada).slice(1, 40)) < 0, t.id + ' ' + c.id + ': el system de C es el SKILL.md fijo, sin nada del pedido');
      ok(l.msgs.length === 1 && JSON.parse(l.msgs[0].content).resultado_script, t.id + ' ' + c.id + ': el resultado del script va en el mensaje');
    });
  });
  t.script = sc;
});
/* El bloque fijo va con cache_control: se usa el claudeSystem_ real de agente.js. */
const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), iS = ag.indexOf('function claudeSystem_('), fS = ag.indexOf('\n}\n', iS);
const cs = new vm.Script('var AG_CORTE_CACHE_ = "\\n\\n═══ ESTE TURNO ═══";' + ag.slice(iS, fS + 3) + ';claudeSystem_');
const claudeSystem = cs.runInNewContext({});
const bloques = claudeSystem(ctx.pabSkillMd_(T[4], true));
ok(iS > 0 && bloques.length === 1 && bloques[0].cache_control && bloques[0].cache_control.type === 'ephemeral' && bloques[0].text === ctx.pabSkillMd_(T[4], true), 'el SKILL.md de C llega al modelo como un bloque con cache_control');
ok(T.every(t => ctx.pabSkillMd_(t, true) === ctx.pabSkillMd_(t, true) && !/correr_script/.test(ctx.pabSkillMd_(t, true)) && t.reglas.every(r => ctx.pabSkillMd_(t, true).indexOf(r) >= 0)), 'el SKILL.md de C tiene las mismas reglas y no manda a correr el script');
/* Una tanda A contra C: filas con camino C, la nota del juez vuelve a C, el gasto suma y respeta el tope. */
hojas.PRUEBA_AB.filas = [hojas.PRUEBA_AB.filas[0]];
guion = (system, msgs, tools) => {
  if (calienta(system)) return tibio(msgs);
  if (/Juez de calidad/.test(system)) return { usage: uso, content: [{ type: 'text', text: '{"X":{"correcto":5,"completo":5,"claro":5,"listo":5,"corregir":false},"Y":{"correcto":3,"completo":3,"claro":3,"listo":3,"corregir":true},"mejor":"Y","porque":"y"}' }] };
  return { usage: uso, content: [{ type: 'text', text: '{"tipo":"busqueda","urgente":false,"razon":"x"}' }] };
};
azar = 0.3;   // X = A
let gas0 = JSON.parse(props.PRUEBA_AB).gasto_usd;
r = ctx.pabRobot_({ accion: 'tanda', tarea: 'clasificar_solicitud', caminos: ['A', 'C'], casos: 2 });
const fz = hojas.PRUEBA_AB.filas.slice(1);
ok(r.ok && r.pares.length === 2 && fz.length === 4 && fz.filter(f => f[col('camino')] === 'C').length === 2, 'tanda: deja filas del camino C');
ok(fz.filter(f => f[col('camino')] === 'C').every(f => f[col('resultado')] === 'ganó' && f[col('juez_total')] === 12 && f[col('objetivo')] === 1 && f[col('turnos')] === 1),
  'tanda: la nota del juez vuelve a C y C acierta con solo la llamada corta final');
ok(r.pares.every(p => p.C && p.C.llamadas === 1 && p.C.calentado && p.C.por_turno.length === 1 && p.A.por_turno.length === 1), 'tanda: devuelve las llamadas y los tokens por llamada de cada camino');
ok(JSON.parse(props.PRUEBA_AB).gasto_usd > gas0, 'tanda: su gasto suma al de la prueba');
cmp = ctx.pabComparativo_(false);
ok(cmp.total.C.n === 2 && cmp.por_tarea[0].C.n === 2, 'el comparativo cuenta el camino C aparte');
e = JSON.parse(props.PRUEBA_AB); e.gasto_usd = vm.runInContext('PAB_TOPE_USD_', ctx); props.PRUEBA_AB = JSON.stringify(e);
const antesT = llamadas.length; r = ctx.pabRobot_({ accion: 'tanda', tarea: 'borrador_respuesta', caminos: ['A', 'C'], casos: 3 });
ok(r.tope && !r.pares.length && llamadas.length === antesT, 'tanda: en el tope no llama a nadie');
ok(/^llegó|^tarea/.test(ctx.pabRobot_({ accion: 'tanda', tarea: 'no_existe' }).error), 'tanda: una tarea que no existe se rechaza');

process.exit(fallo);
