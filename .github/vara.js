/* Prueba de la vara con puntaje (apps-script/vara.js; Juan, 8-dic-2026). Sin red, datos inventados salvo los promedios
   del comparativo de la prueba A/B (sin nada personal).
   1. Los casos de Juan: misma calidad y resultado pero el doble → la barata; mejor y 30 % más cara → la cara; más barata
      con peor resultado → la cara; ligeramente mejor y 3 veces más cara → cerrada (se pregunta A o B); eficacia menor
      que 0,5 → pierde.
   2. El caso real de resumir_dia: A ≈ 86, B ≈ 91, B cuesta 2,6 veces → cerrada.
   3. El puntaje: pesos, partes sin medir, falta medir, el desglose.
   4. La pregunta A/B: una sola tarjeta por clave, la respuesta vuelve a quien preguntó.
   5. El stop: dos revisiones seguidas sin ninguna que gane.
   6. Una sola vara: la prueba A/B, la compuerta del equipo de ahorro y el reemplazo de Macros llaman a vara_.
   Decisión 020 (docs/decisiones/020-la-vara-con-puntaje.md)
   node .github/vara.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const props = {}, filas = [], avisos = [], resueltas = [];
const ctx = { console, JSON, Math, Object, Array, String, Number, Date, isNaN,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
  pendFilas_: () => filas.map(x => Object.assign({}, x)), chatPrincipal_: () => ({ email: 'juan@x.com', principal: true }),
  tituloCorto_: (t, n) => String(t).slice(0, n),
  pendAvisar_: (adm, cuerpo, o) => { avisos.push({ cuerpo, o }); filas.push({ id: 'pd' + avisos.length, origen: o.origen, estado: 'abierto', tarjeta: JSON.stringify(o.clasif.tarjeta) }); return true; },
  pendResolver_: (ses, id) => { resueltas.push(id); filas.find(x => x.id === id).estado = 'resuelto'; return { ok: true }; } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'vara.js'), 'utf8'), ctx);
const v = (a, b) => JSON.parse(JSON.stringify(ctx.vara_(a, b)));
const BASE = { calidad: 85, eficacia: 0.9, errores: 0.05, corregir: 0.1, costo: 0.01, ms: 4000 };
const con = x => Object.assign({}, BASE, x);

/* 1 · Los casos de Juan */
let r = v(BASE, con({ costo: 0.02 }));
ok(r.veredicto === 'pierde' && /barata/.test(r.por) && v(con({ costo: 0.02 }), BASE).veredicto === 'gana',
  '1 · misma calidad y resultado pero cuesta el doble: gana la más barata');
r = v(BASE, con({ calidad: 92, costo: 0.013 }));
ok(r.veredicto === 'gana' && r.puntajeB > r.puntajeA, '1 · mejor y 30 % más cara: gana la cara (' + r.puntajeA + ' → ' + r.puntajeB + ')');
r = v(con({ calidad: 78, eficacia: 0.7 }), con({ costo: 0.013 }));
ok(r.veredicto === 'gana', '1 · la más barata da un resultado menos bueno: gana la cara (' + r.puntajeA + ' → ' + r.puntajeB + ')');
r = v(con({ calidad: 88 }), con({ calidad: 93, eficacia: 1, costo: 0.03 }));
ok(r.veredicto === 'cerrada' && !r.efectiva && r.pregunta && /^A: /.test(r.pregunta.a) && /^B: /.test(r.pregunta.b) && /3 veces más/.test(r.pregunta.b) && /barata/.test(r.pregunta.a),
  '1 · ligeramente mejor pero 3 veces más cara: cerrada, se pregunta A o B (' + r.puntajeA + ' → ' + r.puntajeB + ')');
r = v(BASE, con({ eficacia: 0.4, calidad: 100, errores: 0, corregir: 0, costo: 0.001, ms: 500 }));
ok(r.veredicto === 'pierde' && r.puntajeB > r.puntajeA - 5 && /objetivo/.test(r.por), '1 · eficacia menor que 0,5: pierde aunque sea más barata y su puntaje alto');
ok(v(BASE, con({ calidad: 70, costo: 0.001 })).veredicto === 'pierde' && v(con({ calidad: 70 }), con({ costo: 0.05 })).veredicto === 'gana',
  '1 · la calidad más de 10 puntos abajo pierde, sea la barata o la cara');
r = v(BASE, con({ calidad: 100, eficacia: 1, errores: 0, corregir: 0, costo: 0.03 }));
ok(r.veredicto === 'gana' && r.puntajeB - r.puntajeA >= 5, '1 · 5 puntos o más: gana la de más puntaje aunque cueste el triple');

/* 2 · El caso real: el comparativo de resumir_dia (promedios de 23 corridas por camino; el costo, relativo al de A) */
const A = { nombre: 'Agente', calidad: 18.2 * 5, eficacia: 0.75, errores: 0.04, corregir: 0.17, costo: 1, ms: 3898 };
const B = { nombre: 'Skill', calidad: 18.7 * 5, eficacia: 1, errores: 0, corregir: 0.13, costo: 2.608, ms: 5610 };
r = v(A, B);
ok(r.veredicto === 'cerrada' && Math.round(r.puntajeA) === 86 && Math.round(r.puntajeB) === 91 && /2,6 veces/.test(r.por),
  '2 · resumir_dia: A ' + r.puntajeA + ' y B ' + r.puntajeB + ', diferencia menor que 5 y B cuesta 2,6 veces: cerrada');
ok(/^A: Agente — /.test(r.pregunta.a) && /^B: Skill — logra más el objetivo/.test(r.pregunta.b), '2 · la pregunta: «A: Agente — … » / «B: Skill — logra más el objetivo … »');

/* 3 · El puntaje */
r = v(BASE, BASE);
ok(r.veredicto === 'empata' && r.puntajeA === r.puntajeB && r.desglose.calidad.peso === 40 && r.desglose.eficiencia.peso === 15, '3 · iguales: empata; pesos 40 · 25 · 20 · 15');
r = v({ calidad: 80, costo: 1 }, { calidad: 80, costo: 2 });
ok(!r.desglose.eficacia && r.desglose.calidad.peso === 73 && r.desglose.eficiencia.peso === 27, '3 · lo que no se mide en las dos no cuenta y su peso se reparte');
ok(Math.round(v({ costo: 1 }, { costo: 2 }).puntajeB) === 71 && Math.round(v({ costo: 1 }, { costo: 1.3 }).puntajeB) === 88 && Math.round(v({ costo: 1 }, { costo: 3 }).puntajeB) === 58,
  '3 · eficiencia relativa: 1,3 veces ≈ 88, el doble ≈ 71, el triple ≈ 58');
ok(v(BASE, con({ calidad: null, costo: 0.001 })).veredicto === 'empata' && v(BASE, con({ eficacia: null, costo: 0.001 })).veredicto === 'empata',
  '3 · sin medir la calidad o el objetivo de la nueva, no gana');
ok(v({ pasos: 9 }, { pasos: 4 }).veredicto === 'gana' && v({ eficacia: 1, pasos: 9 }, { eficacia: 0.75, pasos: 4 }).veredicto === 'pierde',
  '3 · sin costo cuentan los pasos; menos pasos no compra menos objetivo');
ok(v({}, {}).veredicto === 'empata', '3 · sin nada medido: empata');

/* 4 · La pregunta A/B */
const cer = ctx.vara_(A, B);
let p = JSON.parse(JSON.stringify(ctx.varaPreguntar_({ clave: 'pab:resumir_dia', quien: 'la prueba A/B', titulo: 'Resumir el día', v: cer })));
const tj = avisos[0] && avisos[0].o.clasif.tarjeta;
ok(p.ok && avisos.length === 1 && avisos[0].o.origen === 'vara' && avisos[0].o.clasif.tipo === 'atencion' && tj.tipo === 'pregunta' && tj.opciones.length === 2 && tj.vara === 'pab:resumir_dia',
  '4 · cerrada: UNA tarjeta para el principal con dos opciones (A y B)');
p = JSON.parse(JSON.stringify(ctx.varaPreguntar_({ clave: 'pab:resumir_dia', v: cer })));
ok(p.ya === 'abierta' && avisos.length === 1, '4 · con la tarjeta abierta no se repite');
ok(ctx.varaPreguntar_({ clave: 'x', v: ctx.vara_(BASE, con({ costo: 0.02 })) }).ok === false && avisos.length === 1, '4 · solo se pregunta una decisión cerrada');
const x = filas[0];
ok(ctx.varaRespondida_('s', x, 'me gusta', null).ok === false && !resueltas.length, '4 · una respuesta que no es A ni B no cierra la tarjeta');
r = JSON.parse(JSON.stringify(ctx.varaRespondida_('s', x, tj.opciones[1], { name: 'pendiente.responder', context: { id: x.id, opcion: 2 } })));
ok(r.ok && /la B/.test(r.respuesta) && resueltas[0] === x.id && ctx.varaRespuesta_('pab:resumir_dia') === 'B', '4 · el toque en B: se guarda, se cierra la tarjeta y vuelve a quien preguntó');
ok(JSON.parse(JSON.stringify(ctx.varaPreguntar_({ clave: 'pab:resumir_dia', v: cer }))).eleccion === 'B' && avisos.length === 1, '4 · ya respondida: no se vuelve a preguntar');
filas.push({ id: 'pd9', origen: 'vara', estado: 'abierto', tarjeta: JSON.stringify({ vara: 'macro:m1' }) });
ok(ctx.varaRespondida_('s', filas[1], 'la A', null).ok && ctx.varaRespuesta_('macro:m1') === 'A', '4 · escrita o dicha («la A») también vale');
ok(/x\.origen === 'vara'[^\n]*varaRespondida_\(/.test(fs.readFileSync(path.join(DIR, 'pendientes.js'), 'utf8')), '4 · «Responder» en el Centro de mando la manda a la vara (pendResponder_)');

/* 5 · El stop */
ok(ctx.varaParar_([{ gano: true }, { gano: false }, { gano: false }]) === true && ctx.varaParar_([{ gano: false }, { gano: true }]) === false && ctx.varaParar_([{ gano: false }]) === false,
  '5 · se para con dos revisiones seguidas sin ganadora, no con una');

/* 6 · Una sola vara: las compuertas la llaman en vez de su regla propia; «cerrada» no se aplica sola y pregunta. */
const fuente = f => fs.readFileSync(path.join(DIR, f), 'utf8');
ok(/function gastoCompuertaPasa_[\s\S]{0,300}gastoVara_\(v\)\.veredicto/.test(fuente('gasto.js')) && /function gastoVara_[\s\S]{0,400}return vara_\(/.test(fuente('gasto.js')) &&
  /veredicto === 'cerrada' \? \{ v: vc, elegida: varaRespuesta_\(clave\) \}/.test(fuente('gasto.js')) && /function gastoAhorroDecidir_[\s\S]{0,1500}cerr && cerr\.elegida !== 'B'\) return r\('espera a Juan'/.test(fuente('gasto.js')) && /varaPreguntar_\(\{ clave: clave/.test(fuente('gasto.js')),
  '6 · la compuerta del equipo de ahorro pasa con la vara; cerrada espera a Juan y le pregunta');
ok(/function mcVara_[\s\S]{0,300}vara_\(a, b\)/.test(fuente('mejoramacros.js')) && /'cerrada' && elegida !== 'B'\) return r\('esperar'/.test(fuente('mejoramacros.js')) && /varaPreguntar_\(\{ clave: 'macro:'/.test(fuente('mejoramacros.js')),
  '6 · el reemplazo de Macros se juzga con la vara; cerrada no se aplica sola y pregunta');
ok(/function pabVeredicto_[\s\S]{0,300}pabVara_\(a, b\)/.test(fuente('pruebaab.js')) && /function pabVara_[^\n]*vara_\(/.test(fuente('pruebaab.js')) && /varaPreguntar_\(\{ clave: 'pab:'/.test(fuente('pruebaab.js')),
  '6 · la prueba A/B da su veredicto con la vara y pregunta las cerradas');
process.exit(fallo);
