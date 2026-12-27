/* Prueba con dobles de la mejora continua de las Macros (apps-script/mejoramacros.js; specs/2026-12-08-mejora-continua).
   T2 · La Macro guardada llega al Hub, solo su forma:
   1. Solo el administrador principal, con sesión: sin eso no se escribe nada.
   2. De la forma se quitan montos, números largos, correos, el sitio y la consulta de los enlaces; lo que no es forma
      (urls, hallazgos, textos de la página) no se guarda.
   3. La misma Macro dos veces no se duplica ni pierde su estado; si cambió, vuelve a «nueva». El robot macros_mejora lista
      la muestra con sus pasos y su estado.
   T3 · Cada corrida deja su recibo:
   4. El recibo va a ALMA_CORRIDAS con solo conteos, el tiempo y cómo terminó, y la última queda en la fila de la Macro:
      la lista dice «última corrida: 24 de 24, 0 incompletas».
   5. Los recibos de más de 90 días se borran en la limpieza diaria; las acciones están conectadas en Código.js.
   T4 · La versión directa (el turno al grabar):
   6. El agente quita las idas y vueltas: la guía queda «a prueba» con menos pasos y abre su prueba en la app; el prompt
      va en JSON y sin nada personal.
   7. Nunca agrega un toque que paga, envía o publica: queda «espera a Juan» y no va a la app (lo decide la regla, no el agente).
   8. No cambia el ritmo, el tope, la pausa de privacidad, el sitio, los cuidados ni los datos: se descarta.
   9. Sin mejora no hay nada que probar; si la IA falla, la Macro vuelve a la fila con su intento; la vuelta de cada minuto
      solo lee una propiedad sin Macro nueva, analiza una por vuelta y MEJORA_CONTINUA = 0 la apaga.
   10. Con corridas de las dos versiones, la vara dice cuál gana; el robot analizar y la vuelta están conectados.
   T5 · La directa se prueba en la app y reemplaza a la original (R-04):
   11. mcReemplazo_ solo aplica con la prueba en «Funcionó» Y una corrida de la directa igual o mejor (completas ≥, pasos ≤,
       la vara sin «pierde»); sin prueba o sin corrida espera; con «No» o una corrida peor, descartada. Una guía de pasos
       (no deja corrida) se reemplaza solo con «Funcionó» y con «No» se descarta (Juan, 8-dic-2026).
   12. macroMejoras_ (solo el principal) da las directas a prueba como candidatas con su forma; con las dos condiciones la
       Macro queda aplicada y la decisión trae la forma directa; con «No» queda descartada y su prueba se cierra.
   13. Deshacer: macroMejoras { deshacer } anota que Juan volvió a la original; las decisiones se repiten 30 días y no más;
       la acción está conectada en Código.js.
   Datos inventados. node .github/mejora-macros.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

function hojaFalsa(cab) {
  const rows = [cab.slice()];
  return { rows, getLastRow: () => rows.length, getLastColumn: () => Math.max(...rows.map(r => r.length)),
    getRange: (r, c, nr, nc) => { nr = nr || 1; nc = nc || 1; return {
      getValues: () => { const o = []; for (let i = 0; i < nr; i++) { const row = rows[r - 1 + i] || []; o.push(Array.from({ length: nc }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return o; },
      setValues: v => v.forEach((vr, i) => { rows[r - 1 + i] = rows[r - 1 + i] || []; vr.forEach((x, j) => { rows[r - 1 + i][c - 1 + j] = x; }); }) }; },
    appendRow: v => rows.push(v.slice()), deleteRows: (a, n) => rows.splice(a - 1, n) };
}
const hojas = {};
const ctx = { console,
  chatSesAdm_: s => s && s.adm || null, esAdminPrincipal_: a => !!a && a.principal,
  celdaSegura_: x => x, hojaCrear_: (n, cab) => hojas[n] || (hojas[n] = hojaFalsa(cab)),
  ssAlma_: () => ({ getSheetByName: n => hojas[n] || null }) };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'mejoramacros.js'), 'utf8'), ctx);
const j = x => JSON.parse(JSON.stringify(x));
const P = { adm: { principal: true } }, OTRO = { adm: { principal: false } };

/* Una Guía de pasos de ejemplo de 9 toques, con cosas que nunca deben llegar. */
const GUIA = { nombre: 'Transferencia de prueba', sitio: 'www.banco.example', tipo: 'guia', lista: 'https://www.banco.example/inicio?sesion=abc123#arriba',
  pasos: ['tocó «Transferir»', 'tocó «Terceros»', 'tocó «Cuenta 1234567890»', 'tocó «Ana Prueba ana@correo.example»', 'tocó «Monto Q 1,250.00»',
    'tocó «Continuar» (abre https://www.banco.example/transferir/paso2?token=zzz&cuenta=9876543210)', 'tocó «Revisar»', 'tocó «Atrás»', 'tocó «Revisar»'],
  urls: ['https://www.banco.example/x?orderId=1000000001'], hallazgos: [{ texto: 'TEXTO DE LA PÁGINA' }], texto: 'LO ESCRITO' };

// 1. Solo el principal
ok(j(ctx.macroGuardada_(null, { forma: GUIA })).error === 'session' && /principal/.test(j(ctx.macroGuardada_(OTRO, { forma: GUIA })).error)
  && !hojas.ALMA_MACROS, '1 · sin sesión o sin ser el principal: no se escribe nada');
ok(j(ctx.macroGuardada_(P, { forma: { nombre: '', sitio: 'x.example' } })).ok === false, '1 · sin nombre no se guarda');

// 2. Solo la forma, limpia
const r1 = j(ctx.macroGuardada_(P, { forma: GUIA }));
const H = hojas.ALMA_MACROS, cab = H.rows[0], fila = H.rows[1], col = k => fila[cab.indexOf(k)];
ok(r1.ok && r1.estado === 'nueva' && H.rows.length === 2 && col('estado') === 'nueva' && col('id') === 'transferencia de prueba·banco.example', '2 · la guía queda en ALMA_MACROS con su id y estado «nueva»');
const todo = JSON.stringify(H.rows);
ok(!/1234567890|9876543210|1000000001|1,250|ana@correo|Ana Prueba|token=|sesion=|abc123|#arriba|TEXTO DE LA PÁGINA|LO ESCRITO|orderId|hallazgos|urls/.test(todo),
  '2 · no llegan números largos, montos, correos, nombres de personas, consultas de enlaces, urls, hallazgos ni lo escrito');
ok(ctx.mcLimpio_('tocó «María José Prueba» y «Ver detalle»', 120, true) === 'tocó «(nombre)» y «Ver detalle»' && ctx.mcLimpio_('Ana Prueba', 60) === 'Ana Prueba', '2 · en lo que Juan tocó, dos palabras con mayúscula seguidas son un nombre y no llegan (el nombre de la Macro sí)');
const leccion = JSON.parse(col('leccion')), forma = JSON.parse(col('forma'));
ok(leccion.length === 9 && col('pasos_antes') === 9 && leccion[5] === 'tocó «Continuar» (abre /transferir/paso2)', '2 · el Hub tiene sus 9 pasos y los enlaces quedan como su ruta');
ok(forma.lista === '/inicio' && forma.sitio === 'banco.example' && forma.tipo === 'guia' && !('pasos' in forma), '2 · la lista va sin sitio, consulta ni fragmento');
ok(ctx.mcLimpio_('Pedido 12 · Q83.80 · GTQ 216,30 · 5555 1234 · x@y.example') === 'Pedido 12 · (monto) · (monto) · # · (correo)', '2 · mcLimpio_ quita montos, teléfonos y correos y deja los números cortos');

// 3. Sin duplicar; si cambia, vuelve a «nueva»
H.rows[1][cab.indexOf('estado')] = 'a prueba';
const r2 = j(ctx.macroGuardada_(P, { forma: GUIA }));
ok(r2.nueva === false && H.rows.length === 2 && H.rows[1][cab.indexOf('estado')] === 'a prueba', '3 · la misma Macro otra vez: ni se duplica ni pierde su estado');
const r3 = j(ctx.macroGuardada_(P, { forma: Object.assign({}, GUIA, { pasos: GUIA.pasos.slice(0, 4) }) }));
ok(r3.nueva === true && H.rows.length === 2 && H.rows[1][cab.indexOf('estado')] === 'nueva' && H.rows[1][cab.indexOf('pasos_antes')] === 4, '3 · si cambió, se actualiza y vuelve a «nueva»');
const REC = { nombre: 'Pedidos de noviembre', sitio: 'www.tienda.example', tipo: 'recorrido', lista: 'https://www.tienda.example/my-orders?page=2', filtro: 'order-details',
  toques: ['Dirección de entrega'], datos: [{ nombre: 'monto', etiqueta: 'Total' }], cuidados: 'No toques Repetir pedido; el total de Q 99.50 es de ejemplo', pasos: ['tocó «Pedido 1» (abre https://www.tienda.example/order-details?orderId=2000000001)'] };
j(ctx.macroGuardada_(P, { forma: REC }));
const l1 = j(ctx.macrosMejoraRobot_({ accion: 'lista' }));
const m1 = l1.macros.find(m => m.nombre === 'Pedidos de noviembre');
ok(l1.ok && l1.macros.length === 2 && m1 && m1.estado === 'nueva' && m1.pasos.length === 1 && m1.forma.filtro === 'order-details' && m1.forma.cuidados.indexOf('(monto)') > 0,
  '3 · macros_mejora lista: cada Macro con sus pasos y su estado «nueva», sin montos');
ok(j(ctx.macrosMejoraRobot_({ accion: 'analizar' })).ok === false, '3 · lo que todavía no existe (analizar) lo dice y no hace nada');

// 4. El recibo de corrida
ok(j(ctx.macroCorrida_(OTRO, { recibo: { nombre: 'Pedidos de noviembre', sitio: 'tienda.example' } })).ok === false && !hojas.ALMA_CORRIDAS, '4 · sin ser el principal no se anota la corrida');
const rc = j(ctx.macroCorrida_(P, { recibo: { nombre: 'Pedidos de noviembre', sitio: 'tienda.example', version: 'original', modo: 'enlaces', pasos: 1, paginas: 24, total: 24,
  completas: 24, incompletas: 0, noAbrio: 0, esperoJuan: 0, ms: 600000, fin: 'terminó', url: 'https://www.tienda.example/order-details?orderId=2000000001', monto: '99.50', texto: 'Calle 1 2-03' } }));
const C = hojas.ALMA_CORRIDAS;
ok(rc.ok && rc.linea === 'última corrida: 24 de 24, 0 incompletas' && C && C.rows.length === 2 && C.rows[1][1] === 'macro' && C.rows[1][2] === 'pedidos de noviembre·tienda.example',
  '4 · el recibo queda en ALMA_CORRIDAS y dice «última corrida: 24 de 24, 0 incompletas»');
ok(!/orderId|99\.50|Calle|https?:/.test(JSON.stringify(C.rows)), '4 · el recibo no lleva enlaces, montos ni textos');
ok(j(ctx.macrosMejoraRobot_({ accion: 'lista' })).macros.find(m => m.nombre === 'Pedidos de noviembre').ultima_corrida === 'última corrida: 24 de 24, 0 incompletas', '4 · la lista muestra la última corrida de la Macro');
const rp = j(ctx.macroCorrida_(P, { recibo: { nombre: 'Pedidos de noviembre', sitio: 'tienda.example', paginas: 10, total: 30, completas: 7, incompletas: 2, noAbrio: 1, esperoJuan: 1, fin: 'paró' } }));
ok(rp.linea === 'última corrida: 10 de 30, 2 incompletas, 1 no abrieron, esperó a Juan 1 vez · paró', '4 · una corrida parada dice lo que no abrió, las esperas y que paró');
ok(ctx.mcRecibo_({ fin: 'otra cosa', paginas: -3, ms: 'x' }).fin === 'falló' && ctx.mcRecibo_({ paginas: -3 }).paginas === 0, '4 · un recibo raro no rompe nada: fin desconocido = falló, números malos = 0');

// 5. Poda de 90 días y conexiones
C.rows.splice(1, 0, [new Date(Date.now() - 100 * 86400000).toISOString(), 'macro', 'vieja', 'original'], [new Date(Date.now() - 95 * 86400000).toISOString(), 'macro', 'vieja2', 'original']);
ok(ctx.mcCorridasPodar_() === 2 && C.rows.length === 3 && C.rows[1][2] === 'pedidos de noviembre·tienda.example', '5 · los recibos de más de 90 días se borran y los nuevos quedan');
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/case 'macroGuardada': return json_\(macroGuardada_\(ses, body\)\)/.test(cod) && /case 'macroCorrida': return json_\(macroCorrida_\(ses, body\)\)/.test(cod), '5 · macroGuardada y macroCorrida están conectadas en Código.js');
ok(/case 'macros_mejora': return json_\(macrosMejoraRobot_\(body\)\)/.test(cod), '5 · el robot macros_mejora está conectado');
ok(/function limpiezaDiaria_\(\) \{[\s\S]{0,400}mcCorridasPodar_\(\)/.test(cod), '5 · la limpieza diaria poda los recibos');

/* ── T4 · La versión directa ── */
vm.runInContext(fs.readFileSync(path.join(DIR, 'vara.js'), 'utf8'), ctx);
const props = {}, pruebas = [], prompts = [];
let respuesta = null;
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) };
ctx.CFG = { MODELO_REDACTOR: 'modelo-prueba' };
ctx.claude_ = (modelo, max, system, user) => { prompts.push(user); return typeof respuesta === 'function' ? respuesta(JSON.parse(user)) : respuesta; };
ctx.regUpsert_ = b => { pruebas.push(JSON.parse(JSON.stringify(b))); return { ok: true, id: 'pjprueba' + pruebas.length }; };
const filaDe = id => { const h = hojas.ALMA_MACROS, cb = h.rows[0], r = h.rows.find(x => x[0] === id); const o = {}; cb.forEach((k, i) => { o[k] = r[i]; }); return o; };
/* Una guía de ejemplo con idas y vueltas: abre el menú dos veces, Atrás y vuelve, revisa dos veces. */
const IDA = { nombre: 'Estado de cuenta de prueba', sitio: 'www.banco.example', tipo: 'guia', lista: 'https://www.banco.example/inicio',
  pasos: ['tocó «Menú»', 'tocó «Cuentas»', 'tocó «Atrás»', 'tocó «Menú»', 'tocó «Cuentas»', 'tocó «Monetaria»', 'tocó «Estado de cuenta»', 'tocó «Revisar»', 'tocó «Revisar»'] };
const DIRECTA = { nombre: IDA.nombre, sitio: 'banco.example', tipo: 'guia', lista: '/inicio', filtro: '', tarjeta: null, toques: [], datos: [], cuidados: '',
  pasos: ['tocó «Menú»', 'tocó «Cuentas»', 'tocó «Monetaria»', 'tocó «Estado de cuenta»'] };
const conDirecta = (forma, extra) => JSON.stringify(Object.assign({ que_logra: 'Ver el estado de cuenta del mes', forma, por_que: [{ paso: 'tocó «Atrás»', por_que: 'abría el menú dos veces' }, { paso: 'tocó «Revisar»', por_que: 'revisaba dos veces' }] }, extra || {}));
delete props.MC_DIRECTA_PENDIENTE;
const rIda = j(ctx.macroGuardada_(P, { forma: IDA })), idIda = rIda.id;
ok(props.MC_DIRECTA_PENDIENTE === '1', '6 · al guardar una Macro nueva queda el aviso para la vuelta de cada minuto');

// 6. Quitar idas y vueltas
respuesta = conDirecta(DIRECTA);
let an = j(ctx.macrosMejoraRobot_({ accion: 'analizar', id: idIda }));
ok(an.ok && an.estado === 'a prueba' && an.pasos_antes === 9 && an.pasos_despues === 4 && filaDe(idIda).estado === 'a prueba' && filaDe(idIda).pasos_despues === 4,
  '6 · la guía con idas y vueltas queda «a prueba»: 9 pasos → 4');
const pr = pruebas[pruebas.length - 1];
ok(pr && pr.nombre === 'Macro directa · Estado de cuenta de prueba' && pr.estado === 'por probar' && pr.guion.en_app === true && !pr.guion.banco && pr.guion.pasos.length === 2
  && pr.guion.pasos.every(p => p.donde === 'app' && /^Debería/.test(p.deberia)) && filaDe(idIda).prueba === 'pjprueba' + pruebas.length,
  '6 · abre «Macro directa · <nombre>» por probar con su guion en la app (2 pasos, sin banco) y la fila guarda su id');
ok(/Ver el estado de cuenta del mes/.test(pr.guion.pasos[0].haces) && /4 pasos en vez de 9/.test(pr.guion.pasos[0].deberia) && /abría el menú dos veces/.test(pr.nota),
  '6 · la prueba dice qué quiere lograr, los pasos de antes y de ahora y por qué sobraba cada uno');
const pj = JSON.parse(prompts[prompts.length - 1]);
ok(['rol', 'tarea', 'contexto', 'pasos', 'restricciones', 'formato_de_respuesta'].every(k => k in pj) && pj.contexto.macro.pasos.length === 9, '6 · el prompt del agente va en JSON con sus seis partes y la lección');
const l6 = j(ctx.macrosMejoraRobot_({ accion: 'lista' })).macros.find(m => m.id === idIda);
ok(l6.que_logra === 'Ver el estado de cuenta del mes' && l6.forma_directa.pasos.length === 4 && l6.por_que.length === 2 && l6.pasos_despues === 4, '6 · la lista trae qué quiere lograr, la forma directa y el por qué');
ctx.macroGuardada_(P, { forma: GUIA });
respuesta = q => conDirecta(Object.assign({}, q.contexto.macro, { pasos: q.contexto.macro.pasos.slice(0, 7) }));
ctx.macrosMejoraRobot_({ accion: 'analizar', id: 'transferencia de prueba·banco.example' });
ok(!/1234567890|ana@correo|Ana Prueba|1,250|token=/.test(prompts[prompts.length - 1]), '6 · al agente no le llega nada personal (solo la forma limpia)');

// 7. Nunca agrega lo que paga, envía o publica
const n7 = pruebas.length;
respuesta = conDirecta(Object.assign({}, DIRECTA, { pasos: ['tocó «Menú»', 'tocó «Pagar ahora»'] }));
an = j(ctx.macrosMejoraRobot_({ accion: 'analizar', id: idIda }));
ok(an.estado === 'espera a Juan' && /lo decide Juan/.test(an.motivo) && pruebas.length === n7 && filaDe(idIda).estado === 'espera a Juan', '7 · un paso nuevo que paga: espera a Juan y no va a la app');
const ORIG = ctx.mcForma_(Object.assign({}, REC, { pasos: ['abrió la lista', 'tocó «Pedido 1»', 'tocó «Dirección de entrega»', 'tocó «Atrás»'] }));
const F = x => Object.assign({}, JSON.parse(JSON.stringify(ORIG)), x);
[['un toque nuevo que confirma', { toques: ['Dirección de entrega', 'Confirmar'] }], ['un toque que envía', { pasos: ['abrió la lista', 'tocó «Enviar»'] }],
 ['una lista que publica', { lista: '/publicar' }], ['una tarjeta que compra', { tarjeta: 'Comprar otra vez', pasos: ['abrió la lista'] }], ['en inglés', { pasos: ['tapped «Place order»'] }]]
  .forEach(([m, x]) => ok(ctx.mcDirectaValida_(ORIG, F(x)).estado === 'espera a Juan', '7 · ' + m + ': espera a Juan'));
const GL = j(ctx.mcForma_(GUIA));
ok(ctx.mcDirectaValida_(GL, Object.assign({}, GL, { pasos: GL.pasos.slice(0, 7) })).estado === 'a prueba' && ctx.mcDirectaValida_(GL, GUIA).estado === 'descartada', '7 · lo que la original ya tenía (Transferir, Continuar) no cuenta como agregado: se puede quitar lo demás; lo que no es forma (urls, textos) se descarta');

// 8. No toca el ritmo, el tope ni la pausa de privacidad; ni el sitio, los cuidados o los datos
[['el ritmo', { ritmo: 'rápido' }], ['las pausas', { pausaEntre: 1 }], ['el tope', { topeTarjetas: 500 }], ['la pausa de privacidad', { privacidad: false }]]
  .forEach(([m, x]) => { const r = ctx.mcDirectaValida_(ORIG, F(x)); ok(r.estado === 'descartada' && /ritmo/.test(r.motivo), '8 · cambia ' + m + ': se descarta'); });
ok(ctx.mcDirectaValida_(ORIG, F({ sitio: 'otro.example' })).estado === 'descartada', '8 · cambia el sitio: se descarta');
ok(ctx.mcDirectaValida_(ORIG, F({ cuidados: 'sin cuidados' })).estado === 'descartada', '8 · cambia los cuidados de Juan: se descarta');
ok(/datos/.test(ctx.mcDirectaValida_(ORIG, F({ datos: [] })).motivo), '8 · deja de leer un dato que Juan enseñó: se descarta');
ok(/toque nuevo/.test(ctx.mcDirectaValida_(ORIG, F({ toques: ['Ver mapa'] })).motivo), '8 · un toque nuevo (aunque no pague): se descarta, solo quita, junta o reordena');
ok(/más pasos/.test(ctx.mcDirectaValida_(ORIG, F({ pasos: ORIG.pasos.concat(['tocó «Dirección de entrega»']) })).motivo), '8 · más pasos que la original: se descarta');
ok(ctx.mcDirectaValida_(ORIG, F({ tarjeta: null, pasos: ['abrió la lista', 'tocó «Dirección de entrega»'] })).estado === 'a prueba', '8 · pasar de tarjetas a enlaces con su filtro y menos pasos: a prueba');
ok(ctx.mcDirectaValida_(ORIG, null).estado === 'descartada' && ctx.mcDirectaValida_(ORIG, F({ datos: [{ nombre: 'monto', etiqueta: 'Total' }, { nombre: 'fecha', etiqueta: 'Fecha' }], pasos: ['abrió la lista'] })).estado === 'a prueba',
  '8 · sin forma se descarta; leer un dato más sí se puede');

// 9. Sin mejora, fallas y la vuelta de cada minuto
ok(ctx.mcDirectaValida_(ORIG, F({})).estado === 'aplicada', '9 · la misma cantidad de pasos: «aplicada», nada que probar');
const n9 = pruebas.length; respuesta = 'no sé';
an = j(ctx.macrosMejoraRobot_({ accion: 'analizar', id: idIda }));
ok(an.ok === false && an.intentos === 1 && filaDe(idIda).estado === 'nueva' && pruebas.length === n9, '9 · si la IA no contesta en su forma, la Macro vuelve a «nueva» con su intento y sin prueba');
const H9 = hojas.ALMA_MACROS, cEst = H9.rows[0].indexOf('estado');
H9.rows.slice(1).forEach(r => { if (r[0] !== idIda) r[cEst] = 'a prueba'; });
let leidas = 0; const ss = ctx.ssAlma_; ctx.ssAlma_ = () => { leidas++; return ss(); };
delete props.MC_DIRECTA_PENDIENTE;
ok(ctx.mcDirectaSiToca_() === null && leidas === 0, '9 · sin Macro nueva, la vuelta de cada minuto solo lee una propiedad');
props.MC_DIRECTA_PENDIENTE = '1'; props.MEJORA_CONTINUA = '0';
ok(ctx.mcDirectaSiToca_() === null && leidas === 0, '9 · MEJORA_CONTINUA = 0 la apaga');
delete props.MEJORA_CONTINUA; respuesta = conDirecta(DIRECTA); const np = prompts.length;
an = j(ctx.mcDirectaSiToca_());
ok(an && an.estado === 'a prueba' && prompts.length === np + 1, '9 · con una Macro nueva, la vuelta analiza una sola');
ok(ctx.mcDirectaSiToca_() === null && !('MC_DIRECTA_PENDIENTE' in props) && prompts.length === np + 1, '9 · sin más nuevas, apaga el aviso y no llama a la IA');
H9.rows.find(r => r[0] === idIda)[cEst] = 'nueva'; H9.rows.find(r => r[0] === idIda)[H9.rows[0].indexOf('por_que')] = JSON.stringify({ intentos: 3 });
props.MC_DIRECTA_PENDIENTE = '1';
ok(ctx.mcDirectaSiToca_() === null && prompts.length === np + 1, '9 · tras 3 intentos fallidos no gasta más: espera al robot analizar');
ctx.ssAlma_ = ss;

// 10. La vara con las corridas, y las conexiones
const c = (x) => Object.assign({ pasos: 9, paginas: 24, total: 24, completas: 24, incompletas: 0, ms: 240000, fin: 'terminó' }, x);
ok(ctx.mcVara_(c(), c({ pasos: 4 })).veredicto === 'gana' && ctx.mcVara_(c(), c({ pasos: 4, completas: 18 })).veredicto === 'pierde' && ctx.mcVara_(c(), null) === null,
  '10 · con corridas de las dos, la vara decide: menos pasos y mismas completas gana; menos completas pierde aunque sea más corta; sin corrida de la directa, nada');
ok(/function mcVara_[\s\S]{0,300}vara_\(a, b\)/.test(fs.readFileSync(path.join(DIR, 'mejoramacros.js'), 'utf8')), '10 · la Macro se juzga con la vara única (vara_), sin regla propia');
ok(j(ctx.macrosMejoraRobot_({ accion: 'analizar' })).ok === false && /id/.test(j(ctx.macrosMejoraRobot_({ accion: 'analizar' })).error), '10 · analizar sin id lo dice y no hace nada');
ok(/cupoPermite_\('fondo'\)[\s\S]*mcDirectaSiToca_\(\)[\s\S]*cupoCanal_\('Epi'\)/.test(cod.slice(cod.indexOf('function procesarCola()'))), '10 · la vuelta de cada minuto la corre con lo de fondo (se pausa con el cupo)');

/* ── T5 · La directa reemplaza a la original ── */
const micros = [];
ctx.microFilasTodas_ = () => JSON.parse(JSON.stringify(micros));
const cr = x => Object.assign({ pasos: 3, paginas: 20, total: 20, completas: 20, incompletas: 0, ms: 200000, fin: 'terminó' }, x);
const FUN = { estado: 'funciono' }, NO = { estado: 'fallo' };

// 11. La regla sin red
const R = (t, p, o, d) => ctx.mcReemplazo_(t, p, o, d).decision;
ok(R('recorrido', FUN, cr(), cr({ pasos: 2 })) === 'aplicar' && R('recorrido', FUN, cr(), cr()) === 'aplicar', '11 · «Funcionó» y una corrida igual o mejor (mismas completas, menos o igual de pasos): reemplaza');
ok(R('recorrido', null, cr(), cr({ pasos: 2 })) === 'esperar' && R('recorrido', { estado: 'a medias' }, cr(), cr({ pasos: 2 })) === 'esperar', '11 · sin «Funcionó» no reemplaza aunque la corrida sea mejor: espera la prueba');
ok(R('recorrido', FUN, cr(), null) === 'esperar' && R('recorrido', FUN, null, cr()) === 'esperar', '11 · con «Funcionó» pero sin corrida de la directa (o de la original): espera');
ok(R('recorrido', NO, cr(), cr({ pasos: 2 })) === 'descartar', '11 · con «No»: descartada, la original sigue');
ok(R('recorrido', FUN, cr(), cr({ completas: 19, incompletas: 1 })) === 'descartar' && /peor/.test(ctx.mcReemplazo_('recorrido', FUN, cr(), cr({ completas: 19 })).motivo), '11 · menos completas que la original: descartada');
ok(R('recorrido', FUN, cr(), cr({ pasos: 4 })) === 'descartar' && R('recorrido', FUN, cr(), cr({ fin: 'falló' })) === 'descartar', '11 · más pasos por página o una corrida que falló: descartada');
ok(R('recorrido', FUN, cr(), cr({ total: 40, paginas: 40, completas: 20, incompletas: 20 })) === 'descartar', '11 · la vara: mismas completas de muchas más páginas (logra menos el objetivo) pierde');
ok(R('recorrido', FUN, cr({ ms: 100000 }), cr({ pasos: 2, ms: 300000 })) === 'aplicar', '11 · el tiempo no cuenta: lo pone la pausa al azar del ritmo, que la directa no toca');
ok(R('guia', FUN, null, null) === 'aplicar', '11 · Guía de pasos + «Funcionó»: reemplaza (no deja corrida, basta el Funcionó; Juan, 8-dic-2026)');
ok(R('guia', NO, null, null) === 'descartar' && R('guia', null, null, null) === 'esperar' && R('guia', { estado: 'a medias' }, null, null) === 'esperar',
  '11 · Guía de pasos + «No»: descartada; sin respuesta (o a medias), espera la prueba');
ok(R('recorrido', FUN, null, null) === 'esperar' && R('recorrido', FUN, cr(), null) === 'esperar', '11 · Macro que corre sola + «Funcionó» sin corrida: no reemplaza (su regla no cambia)');
ok(/function mcReemplazo_[\s\S]{0,2000}vara_\(a, b\)/.test(fs.readFileSync(path.join(DIR, 'mejoramacros.js'), 'utf8')), '11 · la comparación usa la vara única (vara_)');

// 12. macroMejoras_ al abrir el navegador
const DIC = { nombre: 'Pedidos de diciembre', sitio: 'www.tienda.example', tipo: 'recorrido', lista: 'https://www.tienda.example/my-orders', filtro: 'order-details', tarjeta: 'de dic',
  toques: ['Dirección de entrega', 'Ver detalle'], datos: [{ nombre: 'monto', etiqueta: 'Total' }], cuidados: '',
  pasos: ['abrió la lista', 'tocó «Pedido 1»', 'tocó «Ver detalle»', 'tocó «Dirección de entrega»'] };
const idDic = j(ctx.macroGuardada_(P, { forma: DIC })).id;
respuesta = q => JSON.stringify({ que_logra: 'Leer los pedidos del mes', forma: Object.assign({}, q.contexto.macro, { tarjeta: null, toques: ['Dirección de entrega'],
  pasos: ['abrió la lista', 'tocó «Dirección de entrega»'] }), por_que: [{ paso: 'tocó «Ver detalle»', por_que: 'no traía datos' }] });
an = j(ctx.macrosMejoraRobot_({ accion: 'analizar', id: idDic }));
const pDic = filaDe(idDic).prueba;
ok(an.estado === 'a prueba' && pDic, '12 · (la Macro de ejemplo queda a prueba con su proyecto)');
ok(j(ctx.macroMejoras_(null, {})).error === 'session' && /principal/.test(j(ctx.macroMejoras_(OTRO, {})).error), '12 · sin sesión o sin ser el principal: nada');
let mm = j(ctx.macroMejoras_(P, {}));
const cand = mm.candidatas.find(x => x.id === idDic);
ok(mm.ok && cand && cand.forma && cand.forma.tarjeta === null && cand.forma.toques.length === 1 && cand.pasos_antes === 4 && cand.pasos_despues === 2 && /pruebes/.test(cand.motivo)
  && filaDe(idDic).estado === 'a prueba', '12 · sin la prueba, la directa llega como candidata con su forma y sigue «a prueba»');
ok(!/1234567890|ana@correo|orderId|token=/.test(JSON.stringify(mm)), '12 · a la app no le llega nada personal');
ctx.macroCorrida_(P, { recibo: { nombre: DIC.nombre, sitio: DIC.sitio, version: 'original', pasos: 3, paginas: 20, total: 20, completas: 20, fin: 'terminó', ms: 300000 } });
ctx.macroCorrida_(P, { recibo: { nombre: DIC.nombre, sitio: DIC.sitio, version: 'directa', pasos: 2, paginas: 20, total: 20, completas: 20, fin: 'terminó', ms: 280000 } });
mm = j(ctx.macroMejoras_(P, {}));
ok(mm.candidatas.some(x => x.id === idDic) && filaDe(idDic).estado === 'a prueba', '12 · con la corrida pero sin «Funcionó»: sigue a prueba (nunca reemplaza sin las dos)');
micros.push({ id: pDic, prueba: { estado: 'funciono' } });
mm = j(ctx.macroMejoras_(P, {}));
const dAp = mm.decisiones.find(x => x.id === idDic);
ok(filaDe(idDic).estado === 'aplicada' && !mm.candidatas.some(x => x.id === idDic) && dAp && dAp.decision === 'aplicar' && dAp.forma && dAp.forma.toques.length === 1
  && dAp.prueba === 'funciono' && dAp.original.completas === 20 && dAp.directa.pasos === 2, '12 · con «Funcionó» y la corrida igual o mejor: aplicada, y la decisión lleva la forma directa y la evidencia');
ok(j(ctx.macroMejoras_(P, {})).decisiones.filter(x => x.id === idDic).length === 1, '12 · la decisión se repite a la app (por si no la oyó), una sola vez por Macro');
ok(j(ctx.macrosMejoraRobot_({ accion: 'lista' })).macros.find(m => m.id === idDic).reemplazo.decision === 'aplicar', '12 · macros_mejora lista dice la decisión');
// Con «No»: descartada y su prueba se cierra
const NOV = Object.assign({}, DIC, { nombre: 'Pedidos de octubre' });
const idOct = j(ctx.macroGuardada_(P, { forma: NOV })).id;
ctx.macrosMejoraRobot_({ accion: 'analizar', id: idOct });
const pOct = filaDe(idOct).prueba, nCerr = pruebas.length;
micros.push({ id: pOct, prueba: { estado: 'fallo' } });
mm = j(ctx.macroMejoras_(P, {}));
const cierre = pruebas.slice(nCerr).find(x => x.id === pOct);
ok(filaDe(idOct).estado === 'descartada' && mm.decisiones.find(x => x.id === idOct).decision === 'descartar' && !mm.decisiones.find(x => x.id === idOct).forma
  && cierre && cierre.estado === 'cerrado', '12 · con «No»: descartada (sin forma que aplicar) y su prueba se cierra');
// Una Guía de pasos (no deja corrida): con «Funcionó» basta y queda aplicada (Juan, 8-dic-2026)
const GDIC = Object.assign({}, IDA, { nombre: 'Estado de cuenta de diciembre' });
const idGdic = j(ctx.macroGuardada_(P, { forma: GDIC })).id;
respuesta = q => conDirecta(Object.assign({}, q.contexto.macro, { pasos: DIRECTA.pasos }));
ctx.macrosMejoraRobot_({ accion: 'analizar', id: idGdic });
const pGdic = filaDe(idGdic).prueba, gGuion = pruebas.find(x => x.id === undefined && x.nombre === 'Macro directa · Estado de cuenta de diciembre');
ok(filaDe(idGdic).estado === 'a prueba' && pGdic && gGuion && /no lo corre sola/.test(gGuion.guion.pasos[1].haces) && /^Debería/.test(gGuion.guion.pasos[1].deberia),
  '12 · (la Guía de ejemplo queda a prueba; su guion dice que se hace siguiendo los pasos, sin corrida)');
mm = j(ctx.macroMejoras_(P, {}));
ok(mm.candidatas.some(x => x.id === idGdic) && filaDe(idGdic).estado === 'a prueba', '12 · la Guía sin «Funcionó» sigue a prueba');
micros.push({ id: pGdic, prueba: { estado: 'funciono' } });
mm = j(ctx.macroMejoras_(P, {}));
const dG = mm.decisiones.find(x => x.id === idGdic);
ok(filaDe(idGdic).estado === 'aplicada' && dG && dG.decision === 'aplicar' && dG.prueba === 'funciono' && dG.forma && dG.forma.pasos.length === 4 && dG.original === null && dG.directa === null,
  '12 · Guía de pasos + «Funcionó»: aplicada sin corrida, y la decisión lleva sus pasos de ahora');

// 13. Deshacer y los 30 días
const nd = j(ctx.macroMejoras_(P, { deshacer: idOct }));
ok(nd.deshecha === false && filaDe(idOct).estado === 'descartada', '13 · deshacer algo que no se aplicó no cambia nada');
mm = j(ctx.macroMejoras_(P, { deshacer: idDic }));
ok(mm.deshecha === true && filaDe(idDic).estado === 'descartada' && mm.decisiones.find(x => x.id === idDic).decision === 'deshacer', '13 · Deshacer: Juan volvió a la original, la Macro queda descartada y la decisión pasa a «deshacer»');
const Hm = hojas.ALMA_MACROS, cPq = Hm.rows[0].indexOf('por_que'), rOct = Hm.rows.find(r => r[0] === idOct), pqOct = JSON.parse(rOct[cPq]);
pqOct.reemplazo.ts = Date.now() - 31 * 86400000; rOct[cPq] = JSON.stringify(pqOct);
ok(!j(ctx.macroMejoras_(P, {})).decisiones.some(x => x.id === idOct), '13 · una decisión de hace más de 30 días ya no se repite');
ok(/case 'macroMejoras': return json_\(macroMejoras_\(ses, body\)\)/.test(cod), '13 · macroMejoras está conectada en Código.js (ruta de sesión)');
process.exit(fallo);
