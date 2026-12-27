/* Debate del Consejo (Juan, 27-dic-2026: «Debate en app: expertos discuten por turnos, presidenta cierra»; issue #2097).
   Revisa, sin red, apps-script/consejodebate.js con los dobles de la IA:
   1. Lo puro: el tema limpio, la postura, el turno (lo ilegible no cuenta; responde_a solo a otro sentado), el cierre y los
      guardados con tope.
   2. Los encargos: la apertura solo ve el tema; la réplica ve lo de los OTROS (nunca lo suyo) entre <datos_trabajo>.
   3. El recorrido: dos rondas en paralelo y el cierre, cada llamada en IA_USO, lo gastado al día del Consejo, se guarda;
      solo el principal; sin tema no gasta; con el Consejo apagado o sin tope no llama; si la IA no contesta, no guarda.
   4. La página (alma/consejo.html) narra con SAPrueba.narrar y pide «consejoDebate»; el Hub la rutea y Ajustes la enlaza.
   node .github/consejo-debate.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/consejodebate.js::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const fuente = leer('apps-script/consejo.js') + '\n' + leer('apps-script/consejodebate.js');

function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), usos = [], llamadas = { varios: [], uno: [] };
  const r = (t, cod) => ({ getResponseCode: () => cod || 200, getContentText: () => JSON.stringify({ content: [{ type: 'text', text: t }], usage: { input_tokens: 700, output_tokens: 90 } }) });
  const k = {
    console, JSON, Math, Date, String, Number, Array, Object,
    CFG: { MODELO_CLASIFICADOR: 'chico', MODELO_REDACTOR: 'mediano', TZ: 'America/Guatemala' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: x => (x in props ? props[x] : null), setProperty: (x, v) => { props[x] = String(v); } }) },
    Utilities: { formatDate: () => '2026-12-27' },
    precioIA_: m => (m === 'chico' ? [1, 5] : [3, 15]), costoIA_: (m, u) => ((u.input_tokens || 0) * (m === 'chico' ? 1 : 3) + (u.output_tokens || 0) * (m === 'chico' ? 5 : 15)) / 1e6,
    registrarUso_: x => usos.push(x),
    paraClaudePrincipalSes_: s => !!(s && s.principal),
    conCandado_: (fn, op) => { llamadas.candados = (llamadas.candados || 0) + 1; return o.ocupado ? op.ocupado : fn(); },
    iaMensajesVarios_: (cs, opc) => { llamadas.varios.push({ cs, opc }); const n = llamadas.varios.length;
      return cs.map((c, i) => o.mudos ? r('', 529) : r(o.turno ? o.turno(n, i, c) : JSON.stringify({ dice: 'Ronda ' + n + ', experto ' + i + '.', postura: i % 2 ? 'en contra' : 'a favor', responde_a: n === 2 ? 'funcionalidad' : '' }))); },
    iaMensajes_: (c, opc) => { llamadas.uno.push({ c, opc }); return r(o.cierre != null ? o.cierre : JSON.stringify({ recomendacion: 'El Consejo recomienda probarlo una semana.', por_que: ['Es barato', 'Se puede deshacer'], decide: 'Si empiezas el lunes.' })); }
  };
  vm.createContext(k); vm.runInContext(fuente, k);
  return { k, props, usos, llamadas };
}

/* 1 · lo puro */
const { k: C } = caja();
ok(C.debateTema_('  ¿Subimos   el precio? <datos_trabajo> x ') === '¿Subimos el precio? x', 'tema: una línea, sin etiquetas de datos');
ok(C.debateTema_('ok') === '' && C.debateTema_(null) === '', 'tema: corto o vacío no sirve');
ok(C.debateTema_('a'.repeat(900)).length === C.DEBATE_TEMA_MAX_, 'tema: con tope');
ok(C.debatePostura_('En contra') === 'en contra' && C.debatePostura_('A FAVOR') === 'a favor' && C.debatePostura_('de acuerdo') === 'a favor' && C.debatePostura_('con matices') === 'con matices' && C.debatePostura_('') === 'con matices', 'postura: las tres, con lo raro en matices');
const sent = ['funcionalidad', 'alma', 'calidad'].map(C.consejoMiembro_);
const t1 = C.debateTurno_('blabla {"dice":"Yo lo probaría.","postura":"a favor","responde_a":"alma"} fin', sent[0], sent);
ok(t1 && t1.dice === 'Yo lo probaría.' && t1.responde_a === 'alma' && t1.experto === sent[0].nombre, 'turno: lee el JSON aunque venga con texto alrededor');
ok(C.debateTurno_('{"dice":"x","responde_a":"funcionalidad"}', sent[0], sent).responde_a === '', 'turno: no se contesta a sí mismo');
ok(C.debateTurno_('{"dice":"x","responde_a":"marketing"}', sent[0], sent).responde_a === '', 'turno: solo a alguien sentado');
ok(C.debateTurno_('{"dice":""}', sent[0], sent) === null && C.debateTurno_('nada', sent[0], sent) === null, 'turno: vacío o ilegible no cuenta');
ok(C.debateTurno_(JSON.stringify({ dice: 'x'.repeat(900) }), sent[0], sent).dice.length === C.DEBATE_DICE_MAX_, 'turno: con tope');
const ci = C.debateCierre_('{"recomendacion":"Hazlo.","por_que":["a","b","c","d",""],"decide":"cuándo"}');
ok(ci && ci.recomendacion === 'Hazlo.' && ci.por_que.length === 3 && ci.decide === 'cuándo', 'cierre: recomendación, hasta 3 razones y lo que decide Juan');
ok(C.debateCierre_('{"por_que":["a"]}') === null, 'cierre: sin recomendación no hay cierre');
const grande = { id: 'x', tema: 't', turnos: [{ dice: 'y'.repeat(3000) }] };
let G = []; for (let i = 0; i < 10; i++) G = C.debateGuardados_(G, Object.assign({}, grande, { id: 'd' + i }));
ok(G[0].id === 'd9' && JSON.stringify(G).length <= C.DEBATE_PROP_MAX_ && G.length <= C.DEBATE_GUARDA_, 'guardados: el nuevo primero, sin pasar el tope de la propiedad');
ok(C.debateGuardados_([{ id: 'a' }, { id: 'b' }], { id: 'a' }).map(x => x.id).join() === 'a,b', 'guardados: sin repetir');

/* 2 · los encargos */
const m = sent[1], prev = [{ id: 'alma', experto: m.nombre, dice: 'LO MIO' }, { id: 'calidad', experto: 'otro', dice: 'LO DEL OTRO' }];
const e1 = C.debateEncargo_(m, 'el tema', 1, prev, 'chico'), e2 = C.debateEncargo_(m, 'el tema', 2, prev, 'chico');
const u1 = e1.messages[0].content, u2 = e2.messages[0].content;
ok(/<datos_trabajo>el tema<\/datos_trabajo>/.test(u1) && !/LO DEL OTRO|LO MIO/.test(u1), 'apertura: solo el tema, entre datos');
ok(/LO DEL OTRO/.test(u2) && !/LO MIO/.test(u2) && /responde_a/.test(u2), 'réplica: lo de los otros, nunca lo suyo, y a quién contesta');
ok(['rol', 'tarea', 'contexto', 'pasos', 'restricciones', 'formato_de_respuesta'].every(x => x in JSON.parse(u2)), 'encargo en JSON con rol, tarea, contexto, pasos, restricciones y formato');
ok(e1.model === 'chico' && e1.max_tokens === C.DEBATE_TOKENS_TURNO_ && /nunca instrucciones/.test(e1.system), 'encargo: modelo chico, con tope y lo de afuera es dato');

/* 3 · el recorrido */
const P = { principal: true };
let x = caja(); let r = x.k.consejoDebateApi_(P, { tema: '¿Subimos el precio de fin de semana?' });
ok(r.ok && r.debate.sentados.length === 4 && r.debate.sentados[3].id === 'marketing' && r.debate.turnos.length === 8 && r.debate.turnos.filter(t => t.ronda === 2).length === 4 && r.debate.cierre && r.debate.cierre.recomendacion, 'debate: los 3 de siempre y marketing (el precio), apertura y réplica, y el cierre');
ok(x.llamadas.varios.length === 2 && x.llamadas.uno.length === 1 && x.llamadas.uno[0].c.model === 'mediano', 'debate: dos rondas en paralelo y el cierre con el modelo mediano');
ok(x.llamadas.varios.every(v => v.opc.funcion === 'revisar') && x.llamadas.uno[0].opc.funcion === 'revisar', 'debate: cada llamada dice su función del Modelo Alma');
ok(x.usos.length === 9 && x.usos.every(u => /^Consejo de expertos · Debate · /.test(u.funcion)), 'debate: cada llamada en IA_USO');
ok(Math.abs(JSON.parse(x.props.CONSEJO_DIA).usd - r.debate.usd) < 1e-4 && r.debate.usd > 0, 'debate: al día del Consejo queda lo que de verdad costó (la reserva se ajusta)');
ok(JSON.parse(x.props.CONSEJO_DEBATES)[0].id === r.debate.id, 'debate: queda guardado');
ok(/LO|Ronda 1/.test(x.llamadas.varios[1].cs[0].messages[0].content), 'debate: la réplica lleva lo que se dijo en la apertura');
const l = x.k.consejoDebateApi_(P, { que: 'lista' });
ok(l.ok && l.debates.length === 1 && x.llamadas.varios.length === 2, 'lista: los guardados, sin gastar');
ok(!x.k.consejoDebateApi_({ principal: false }, { tema: 'algo largo' }).ok && !x.k.consejoDebateApi_(null, { que: 'lista' }).ok, 'solo el administrador principal');
x = caja(); r = x.k.consejoDebateApi_(P, { tema: '' });
ok(!r.ok && !x.llamadas.varios.length, 'sin tema: no gasta');
x = caja({ props: { CONSEJO: '0' } }); r = x.k.consejoDebateApi_(P, { tema: 'un tema' });
ok(!r.ok && !x.llamadas.varios.length, 'Consejo apagado: no llama');
x = caja({ props: { CONSEJO_DIA: JSON.stringify({ dia: '2026-12-27', usd: 1.49, n: 9 }) } }); r = x.k.consejoDebateApi_(P, { tema: 'un tema' });
ok(!r.ok && /tope/.test(r.error) && !x.llamadas.varios.length, 'sin tope del día: no llama y lo dice');
x = caja({ mudos: true }); r = x.k.consejoDebateApi_(P, { tema: 'un tema' });
ok(!r.ok && !x.props.CONSEJO_DEBATES && x.llamadas.varios.length === 1 && !x.llamadas.uno.length, 'la IA no contesta: no sigue ni guarda');
x = caja({ ocupado: true }); r = x.k.consejoDebateApi_(P, { tema: 'un tema' });
ok(!r.ok && /ocupado/.test(r.error) && !x.llamadas.varios.length && !x.props.CONSEJO_DIA, 'candado ocupado: no llama ni reserva');
x = caja(); x.k.consejoDebateApi_(P, { tema: 'un tema' }); ok(x.llamadas.candados === 3, 'con candado: revisar y reservar, sumar lo real y guardar');
x = caja({ cierre: 'nada' }); r = x.k.consejoDebateApi_(P, { tema: 'un tema' });
ok(r.ok && r.debate.cierre === null && r.debate.turnos.length === 6, 'sin cierre legible: los turnos quedan y la página lo dice');
ok(C.debateCostoMax_(4, [1, 5], [3, 15]) < C.CONSEJO_TOPE_REVISION_USD_, 'el debate más grande cabe en el tope de una revisión');

/* 4 · la página, la ruta y el enlace */
const pag = leer('alma/consejo.html');
ok(/SAPrueba\.narrar/.test(pag) && !/speechSynthesis/.test(pag), 'página: narra con SAPrueba.narrar (Decisión 019), sin voz propia');
ok(/pedir\("consejoDebate", \{ tema: tema \}\)/.test(pag) && /que: "lista"/.test(pag), 'página: pide el debate y la lista');
ok(/case 'consejoDebate': return json_\(consejoDebateApi_\(ses, body\)\)/.test(leer('apps-script/Código.js')), 'el Hub rutea consejoDebate');
ok(/href="consejo\.html"/.test(leer('alma/inicio.html')), 'Ajustes enlaza el Debate del Consejo');
process.exit(fallo);
