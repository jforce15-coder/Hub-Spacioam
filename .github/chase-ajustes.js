/* Prueba de los ajustes del mapa «Una conversación con Alma» (Juan, 10-dic-2026, lo que adaptamos de Chase AI), con dobles:
   Decisión 028 (docs/decisiones/028-segunda-mirada.md).
   a. segundaMirada_ (segundamirada.js): frena con categoría 1-4; deja pasar con ok, con otra categoría y sin JSON;
      con SEGUNDA_MIRADA=0 no llama a Claude.
   b. envioEsperaProcesar_ (envioespera.js): si la segunda mirada frena, no sale, la fila queda «retenido» y Juan recibe
      el aviso (envioEsperaFallo_); si pasa, sale.
   c. consejeroPedir_ (consejero.js): usa claude-fable-5-2; la 2.ª vez en el mismo pedido se niega; CONSEJERO_MODELO=0 lo apaga.
   d. consejo e indice existen y son solo por escrito; el camino rápido no los ve.
   e. skillEstado_ (catalogoskills.js): los 5 estados; catalogoSkills_ junta fijas, instantáneas y recetas sin correos.
   f. MEMORIA_INDICE_ (memoriaindice.js): 9 lugares; el texto cabe en 1500 caracteres.
   g. alma/mapas.json «alma-conversacion»: versión 2026-12-10.1, sin «propuesto» ni «propuesta», con los 7 pasos nuevos y su «donde».
   node .github/chase-ajustes.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

function caja(archivos, props, respuesta) {
  const llamadas = [];
  const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date, parseInt,
    CFG: { MODELO_CLASIFICADOR: 'claude-haiku-5-5' }, RECIBO_: null,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (props && k in props ? props[k] : null) }) },
    claude_: (modelo, max, sys, user, temp) => { llamadas.push({ modelo, sys, user, temp }); return typeof respuesta === 'function' ? respuesta() : respuesta; } };
  vm.createContext(ctx);
  archivos.forEach(f => vm.runInContext(leer(f), ctx));
  return { ctx, llamadas };
}

/* a · segunda mirada */
{
  const msg = { pedido: 'mándale a Recepción que la limpieza llega el lunes a las 10', para: 'Recepción', texto: 'La limpieza llega el lunes a las 10.', canal: 'whatsapp' };
  let c = caja(['segundamirada.js'], {}, '{"ok":false,"categoria":2,"problema":"El mensaje es para otra persona."}');
  let r = c.ctx.segundaMirada_(msg);
  ok(r.ok === false && r.categoria === 2 && /otra persona/.test(r.problema) && c.llamadas[0].modelo === 'claude-haiku-5-5' && c.llamadas[0].temp === 0, 'a · frena con categoría 2');
  ok(/A QUIÉN VA: Recepción/.test(c.llamadas[0].user) && /LO QUE PIDIÓ JUAN: mándale/.test(c.llamadas[0].user), 'a · solo ve lo que pidió Juan, a quién va y el mensaje');
  c = caja(['segundamirada.js'], {}, '{"ok":true}'); ok(c.ctx.segundaMirada_(msg).ok === true, 'a · con ok, sale');
  c = caja(['segundamirada.js'], {}, '{"ok":false,"categoria":7,"problema":"tono"}'); ok(c.ctx.segundaMirada_(msg).ok === true, 'a · otra categoría (estilo, tono) no frena');
  c = caja(['segundamirada.js'], {}, 'no sé'); r = c.ctx.segundaMirada_(msg); ok(r.ok === true && r.sin_respuesta, 'a · sin JSON: ante la duda sale');
  c = caja(['segundamirada.js'], { SEGUNDA_MIRADA: '0' }, '{"ok":false,"categoria":1}'); r = c.ctx.segundaMirada_(msg);
  ok(r.ok === true && !c.llamadas.length, 'a · SEGUNDA_MIRADA=0: no llama a Claude');
}

/* b · envioEsperaProcesar_ */
function procesar(respuesta) {
  const c = caja(['envioespera.js', 'segundamirada.js'], {}, respuesta), X = c.ctx, out = { enviados: [], fallos: [], marcas: [] };
  const fila = { id: 'e1', email: 'juan@prueba.test', estado: 'espera', fn: 'waEnviarAlguien_', args: JSON.stringify(['50200000000', 'La limpieza llega el lunes a las 10.', { nombre: 'Recepción' }]),
    para: 'Recepción', meta: JSON.stringify({ juan: 'que la limpieza llega el lunes a las 10' }), sale_ms: 0 };
  X.candadoTomar_ = () => () => {};
  X.envioEsperaFilas_ = () => ({ sh: {}, filas: [fila] });
  X.envioEsperaProximo_ = () => 0; X.envioEsperaHay_ = () => false;
  X.envioEsperaMarcar_ = (sh, f, cam) => { out.marcas.push(cam); Object.assign(f, cam); };
  X.envioEsperaMandar_ = (fn, args) => { out.enviados.push(args[1]); return { ok: true }; };
  X.envioEsperaFallo_ = (f, args, error) => out.fallos.push(error);
  out.r = X.envioEsperaProcesar_(['e1']); out.fila = fila; out.llamadas = c.llamadas;
  return out;
}
{
  let o = procesar('{"ok":false,"categoria":1,"problema":"La hora no es la que pediste."}');
  ok(!o.enviados.length && o.fila.estado === 'retenido' && /^segunda mirada · La hora/.test(o.fila.resultado) && /^La segunda mirada lo detuvo: La hora/.test(o.fallos[0] || '') && o.r[0].error === 'retenido',
    'b · si frena: no sale, queda «retenido» y Juan recibe el aviso');
  ok(/LO QUE PIDIÓ JUAN: que la limpieza llega el lunes/.test((o.llamadas[0] || {}).user || ''), 'b · las palabras de Juan viajan en meta.juan');
  o = procesar('{"ok":true}');
  ok(o.enviados.length === 1 && o.fila.estado === 'salio' && !o.fallos.length, 'b · si pasa, sale una vez');
  const EE = leer('envioespera.js');
  ok(/t\.meta\.juan = String\(envioPalabrasTurno_\(\)/.test(EE) && /¿Lo mando así o lo corrijo\?/.test(EE), 'b · el envío guarda las palabras de Juan y el aviso pregunta si lo manda así');
}

/* c · consejero */
{
  let c = caja(['consejero.js'], {}, '1) Lo difícil…'), ctxT = {};
  c.ctx.RECIBO_ = { nivel: 3 };
  let r = c.ctx.consejeroPedir_({}, { problema: 'cuadrar dos pagos', contexto: 'falló dos veces' }, ctxT);
  ok(r.ok && r.plan && c.llamadas[0].modelo === 'claude-fable-5-2' && c.llamadas[0].temp === null && c.ctx.RECIBO_.consejero === 1, 'c · usa claude-fable-5-2 (sin temperatura) y lo anota en el recibo');
  r = c.ctx.consejeroPedir_({}, { problema: 'otra vez' }, ctxT);
  ok(r.ok === false && /Ya pediste consejo/.test(r.error) && c.llamadas.length === 1, 'c · una vez por pedido');
  c = caja(['consejero.js'], { CONSEJERO_MODELO: '0' }, 'x'); r = c.ctx.consejeroPedir_({}, { problema: 'p' }, {});
  ok(r.ok === false && /apagado/.test(r.error) && !c.llamadas.length, 'c · CONSEJERO_MODELO=0 lo apaga sin llamar');
  c = caja(['consejero.js'], {}, ''); r = c.ctx.consejeroPedir_({}, { problema: 'p' }, {});
  ok(r.ok === false && /no contestó/.test(r.error), 'c · sin respuesta: sigue con su mejor plan');
  const COD = leer('Código.js');
  ok(/if \(\/\(fable\|mythos\)-5-2\/\.test\(m\)\) return \[8, 40\]/.test(COD) && /consejeroPedir_: 'Consejero'/.test(COD) && /segundaMirada_: 'Segunda mirada'/.test(COD), 'c · precio del consejero y nombres en IA_USO');
}

/* d · herramientas */
{
  const AG = leer('agente.js'), RAP = leer('rapido.js');
  const solo = (AG.match(/var AG_SOLO_ESCRITO_ = \[([^\]]*)\]/) || [])[1] || '', nucleo = (AG.match(/var AG_NUCLEO_ = \[([^\]]*)\]/) || [])[1] || '', rap = (RAP.match(/var VOZ_RAPIDO_HERR_ = \[([^\]]*)\]/) || [])[1] || '';
  ['consejo', 'indice'].forEach(h => {
    ok(solo.indexOf("'" + h + "'") >= 0 && AG.indexOf("T('" + h + "'") > 0 && AG.indexOf("case '" + h + "'") > 0, 'd · ' + h + ' existe y es solo por escrito');
    ok(nucleo.indexOf("'" + h + "'") < 0 && rap.indexOf("'" + h + "'") < 0, 'd · ' + h + ' no está en el núcleo ni en el camino rápido');
  });
  ok(/case 'catalogo_skills': return json_\(catalogoSkills_\(\)\)/.test(leer('Código.js')), 'd · robot catalogo_skills');
}

/* e · catálogo de skills */
{
  const c = caja(['catalogoskills.js'], {}, ''), E = c.ctx.skillEstado_;
  ok(E({ automatica: true, envia: true }) === 'automatizada' && E({ gasta: true, usos: 9 }) === 'manual a propósito' && E({ usos: 5 }) === 'probada 5 veces' && E({ usos: 2 }) === 'skill' && E({ usos: 1 }) === 'a mano',
    'e · los 5 estados (automatizada, manual a propósito, probada 5 veces, skill, a mano)');
  c.ctx.INST_CALENTAR_ = ['ruta', 'tareas'];
  c.ctx.recFilas_ = () => [{ clave: 'k1', pedido: 'Escribe a ana@x.com por la reserva 1234567', usos: 6, mia: false }];
  const r = c.ctx.catalogoSkills_(), rec = r.skills.find(s => s.area === 'Recetas');
  ok(r.ok && r.skills.length === 8 && rec.estado === 'probada 5 veces' && !/@|1234567/.test(rec.nombre), 'e · fijas + instantáneas + recetas, sin correos ni números largos («' + rec.nombre + '»)');
}

/* f · índice */
{
  const c = caja(['memoriaindice.js'], {}, ''), t = c.ctx.memoriaIndiceTexto_();
  ok(c.ctx.MEMORIA_INDICE_.length === 9 && c.ctx.MEMORIA_INDICE_.every(l => l.que && l.donde && l.cuando_buscar), 'f · 9 lugares, cada uno con qué, dónde y cuándo buscar');
  ok(t.length <= 1500 && /ALMA_OPERATIVO/.test(t) && /alma_cerebro/.test(t), 'f · el texto cabe (' + t.length + ' caracteres)');
}

/* g · el mapa */
{
  const J = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'alma', 'mapas.json'), 'utf8')), m = J.mapas.find(x => x.id === 'alma-conversacion');
  const nuevos = ['preparadas', 'consejero', 'verificador', 'ticket', 'catalogo', 'recibos', 'indice'];
  ok(m && m.version === '2026-12-10.1' && !m.propuesta && !JSON.stringify(m).includes('"propuesto"'), 'g · «alma-conversacion» 2026-12-10.1, sin «propuesto» ni «propuesta»');
  ok(nuevos.every(id => { const n = m.nodos.find(x => x.id === id); return n && String(n.donde || '').trim(); }), 'g · los 7 pasos nuevos con su «donde»');
  const ids = new Set(m.nodos.map(n => n.id));
  ok(m.flechas.every(f => ids.has(f.de) && ids.has(f.a)), 'g · cada flecha une pasos que existen (' + m.flechas.length + ')');
}

if (fallo) { console.log('\nLos ajustes del mapa no pasan.'); process.exit(1); }
console.log('OK · ajustes del mapa (Chase AI)');
