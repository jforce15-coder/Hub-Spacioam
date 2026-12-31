/* Mejora de navegación (apps-script/reporte_navegacion.js), con dobles: sin hojas, sin red, sin modelo.
   rnvAnalizar_ lee la bitácora de Los 4 y dice qué frenó: pasos lentos en entregarse o en volver, el aparato que dejó de
   latir, toques tapados, permisos que se piden otra vez y reintentos del mismo paso.
   node .github/reporte-navegacion.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = { console, JSON, Math, Object, Number, String, Array, Date, isNaN };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(DIR, 'reporte_navegacion.js'), 'utf8'), ctx);
const s = n => n * 1000, F = (ts, rol, aparato, tipo, paso, resultado) => ({ ts: s(ts), rol, aparato, tipo, paso: paso || '', resultado: resultado || '' });

/* 1 · Un paso normal y uno que tardó 100 s en volver */
let m = ctx.rnvAnalizar_([
  F(0, 'navegador', 'ipad', 'paso', 'abrir airbnb.com', 'en cola'), F(3, 'navegador', 'ipad', 'entregado', 'abrir airbnb.com'), F(8, 'navegador', 'ipad', 'resultado', 'abrir airbnb.com', 'ok · 40 elementos'),
  F(10, 'navegador', 'ipad', 'paso', 'tocar #17', 'en cola'), F(12, 'navegador', 'ipad', 'entregado', 'tocar #17'), F(112, 'navegador', 'ipad', 'resultado', 'tocar #17', 'error: algo tapa el elemento')]);
ok(m.pasos === 2 && m.resultados === 2 && m.ok === 1 && m.errores === 1 && m.pct_ok === 50, '1 · cuenta pasos, resultados y % bien');
ok(m.tapado === 1 && m.lentos === 1, '1 · el toque tapado y el paso lento');
ok(m.frenos[0].segundos === 100 && m.frenos[0].que === 'tardó en volver' && m.frenos[0].paso === 'tocar #17', '1 · el freno más largo primero, con su paso');
ok(m.errores_por_sitio[0].que === 'airbnb.com', '1 · el error se cuenta en el sitio que estaba abierto');
ok(m.espera_entrega_s.mediana === 3, '1 · la espera hasta que el aparato lo recoge');

/* 2 · El aparato deja de latir: el paso se devuelve y su cola se limpia (no se empareja con lo que sigue) */
m = ctx.rnvAnalizar_([
  F(0, 'buscador', 'ipad', 'paso', 'leer', 'en cola'), F(2, 'buscador', 'ipad', 'entregado', 'leer'), F(95, 'buscador', 'ipad', 'devuelta', '', 'El iPad dejó de latir'),
  F(100, 'buscador', 'ipad', 'paso', 'abrir airbnb.com', 'en cola'), F(101, 'buscador', 'ipad', 'entregado', 'abrir airbnb.com'), F(104, 'buscador', 'ipad', 'resultado', 'abrir airbnb.com', 'ok')]);
ok(m.devueltas === 1 && m.lentos === 0, '2 · la devuelta se cuenta y el paso nuevo no hereda la espera del viejo');
ok(m.frenos.some(f => f.que === 'el aparato dejó de latir' && f.aparato === 'ipad'), '2 · el freno dice qué aparato dejó de latir');

/* 3 · Permiso: pide, sí a los 40 s, y más tarde vuelve a necesitarlo (venció a mitad) */
m = ctx.rnvAnalizar_([
  F(0, 'navegador', '', 'permiso', 'borrar 10 fotos', 'pide · airbnb.com'), F(40, 'navegador', '', 'permiso_si', 'borrar 10 fotos', 'airbnb.com'),
  F(2000, 'navegador', 'ipad', 'paso', 'tocar #17 con permiso', 'en cola'), F(2001, 'navegador', 'ipad', 'entregado', 'tocar #17 con permiso'), F(2003, 'navegador', 'ipad', 'resultado', 'tocar #17 con permiso', 'necesita permiso')]);
ok(m.permiso_pide === 1 && m.permiso_si === 1 && m.pide_otra_vez === 1, '3 · el permiso que se vuelve a necesitar después del sí');
ok(m.espera_juan_s.mediana === 40, '3 · cuánto esperó la respuesta de Juan');

/* 4 · El mismo paso 3 veces seguidas es un reintento */
m = ctx.rnvAnalizar_([0, 1, 2].map(i => F(i * 10, 'navegador', 'ipad', 'paso', 'abrir airbnb.com', 'en cola')));
ok(m.reintentos === 1, '4 · tres veces el mismo paso = 1 reintento');

/* 5 · Sin bitácora: nada que medir, sin errores */
m = ctx.rnvAnalizar_([]);
ok(m.filas === 0 && m.pct_ok === null && m.frenos.length === 0, '5 · un día sin navegación');

/* 5b · Del resultado al paso siguiente (23-dic-2026): mediana y p90; lo que esperó a Juan, otra tarea y el robot no cuentan */
{
  const L = [], par = (t, d, rol) => { L.push(F(t, rol || 'navegador', 'iphone', 'resultado', 'leer', 'ok'), F(t + d, rol || 'navegador', 'iphone', 'paso', 'tocar #1', 'en cola')); };
  [5, 6, 7, 8, 70].forEach((d, i) => par(i * 1000, d));
  L.push(F(6000, 'navegador', 'iphone', 'resultado', 'tocar #1', 'necesita permiso'), F(6005, 'navegador', '', 'permiso', 'borrar', 'pide'), F(6300, 'navegador', '', 'permiso_si', 'borrar', ''), F(6310, 'navegador', 'iphone', 'paso', 'tocar #1', 'en cola'));
  par(8000, 3000); par(12000, 1); L[L.length - 1].resultado = 'prueba del robot';
  L.push(F(20000, 'buscador', 'ipad', 'resultado', 'leer', 'ok'), F(20002, 'navegador', 'iphone', 'paso', 'leer', 'en cola'));
  const n = ctx.rnvAnalizar_(L).espera_siguiente_s;
  ok(n.veces === 5 && n.mediana === 7 && n.p90 === 70, '5b · segundos entre el resultado y el paso siguiente del mismo agente: mediana 7, p90 70 (' + JSON.stringify(n) + ')');
  ok(ctx.rnvAnalizar_([]).espera_siguiente_s.mediana === null, '5b · sin datos, no inventa');
}
/* 6 · Privacidad: lo que sale no trae textos de páginas (solo lo que la bitácora ya guarda) */
ok(!/datos_web|texto/.test(Object.keys(ctx.rnvAnalizar_([F(0, 'navegador', 'ipad', 'paso', 'leer', 'en cola')])).join(',')), '6 · sin campos de texto de páginas');
/* 7 · Un pedido va al subequipo que lo hace */
ok(ctx.rnvSubequipo_('mejora', 'Arma el reporte de ayer con lo que frenó a Los 4 Fantásticos durante la navegación') === 'mejora_navegacion', '7 · un pedido de navegación va a Mejora de navegación');
ok(ctx.rnvSubequipo_('mejora', 'Hazme el reporte de las llamadas de la semana') === 'mejora_llamadas', '7 · el reporte de llamadas va a Mejora de llamadas');
ok(ctx.rnvSubequipo_('mejora', 'Que gastemos menos en minutos de voz de las llamadas') === 'mejora', '7 · un pedido de ahorro se queda en mejora');
ok(ctx.rnvSubequipo_('operaciones', 'navegación') === 'operaciones', '7 · otros agentes no cambian');
ok(ctx.rnvSubequipo_('mejora', 'Revisa cómo crece la isla con los avisos') === 'equipo_isla', '7 · un pedido de la isla va al Equipo Isla');
ok(ctx.rnvSubequipo_('mejora', 'Mejora las animaciones de la barra de abajo') === 'equipo_barra_abajo', '7 · la barra de abajo va a su equipo');
ok(ctx.rnvSubequipo_('mejora', 'Que el menú de arriba tenga un efecto nuevo') === 'equipo_menu_arriba', '7 · el menú de arriba va a su equipo');
ok(ctx.rnvSubequipo_('mejora', 'Dales más personalidad a los movimientos de Los 4') === 'equipo_los4', '7 · el comportamiento de Los 4 va al Equipo Los 4');
ok(ctx.rnvSubequipo_('mejora', 'Mira por qué Los 4 se trabaron navegando ayer') === 'mejora_navegacion', '7 · navegar sigue en Mejora de navegación');
/* 8 · Con el id del paso (13-dic-2026): un paso cancelado no corre la cola; la re-entrega y el resultado tarde se cuentan */
const G = (ts, tipo, paso, resultado, id) => Object.assign(F(ts, 'navegador', 'iphone', tipo, paso, resultado), { id });
m = ctx.rnvAnalizar_([
  G(0, 'paso', 'abrir airbnb.com', 'en cola', 'a'), G(5, 'cancelado', 'abrir airbnb.com', 'al apagar o cancelar', 'a'),
  G(10000, 'paso', 'abrir airbnb.com', 'en cola', 'b'), G(10003, 'entregado', 'abrir airbnb.com', '', 'b'), G(10095, 'reentregado', 'abrir airbnb.com', '', 'b'),
  G(10100, 'resultado', 'abrir airbnb.com', 'ok', 'b'), G(10101, 'tarde', '', 'el paso ya no estaba', 'z')]);
ok(!m.frenos.some(f => f.segundos >= 10000), '8 · el paso cancelado no deja un freno de horas');
ok(m.reentregas === 1 && m.cancelados === 1 && m.tarde === 1, '8 · reentregas, cancelados y tarde se cuentan');
ok(m.espera_entrega_s.mediana === 3 && m.pasos === 2 && m.resultados === 1, '8 · la espera se mide por id (3 s)');
m = ctx.rnvAnalizar_([G(0, 'paso', 'tocar #4', 'en cola', 'c'), G(1, 'entregado', 'tocar #4', '', 'c'), G(3, 'resultado', 'tocar #4', 'error:', 'c')]);
ok(m.sin_motivo === 1 && m.errores_top[0].que === 'tocar · sin motivo de la app', '8 · «error:» vacío cuenta como sin motivo');
/* 9 · Reencolado (15-dic-2026): el tiempo con el aparato dormido no es un freno; la entrega se cuenta desde el reencolo */
m = ctx.rnvAnalizar_([G(0, 'paso', 'leer', 'en cola', 'd'), G(378, 'reencolado', 'leer', 'iPhone volvió a latir', 'd'), G(378, 'entregado', 'leer', '', 'd'), G(386, 'resultado', 'leer', 'ok', 'd')]);
ok(m.reencolados === 1 && !m.frenos.some(f => f.que === 'tardó en entregarse') && m.espera_entrega_s.p90 === 0, '9 · el reencolado no deja freno de entrega');
/* 10 · Reencola por reconexión (20-dic-2026): el paso iba a vencer, su aparato volvió a tiempo; se cuenta aparte de los reintentos */
m = ctx.rnvAnalizar_([G(0, 'paso', 'abrir airbnb.com', 'en cola', 'e'), Object.assign(G(305, 'reencolado', 'abrir airbnb.com', 'iPhone volvió a tiempo', 'e'), { reencola_motivo: 'reencola_por_reconexion' }),
  G(305, 'entregado', 'abrir airbnb.com', 'sitio_riesgo_salida', 'e'), G(312, 'resultado', 'abrir airbnb.com', 'ok', 'e')]);
ok(m.reencola_por_reconexion === 1 && m.reencolados === 0 && m.reintentos === 0 && m.vencidos === 0 && m.ok === 1, '10 · la reconexión se cuenta aparte (ni reencolado común, ni reintento, ni vencido)');
ok(!m.frenos.some(f => f.que === 'tardó en entregarse'), '10 · y la espera con el aparato dormido no deja freno');
/* 11 · Causa del vencimiento (23-dic-2026): la fila trae motivo, segundos sin latir y plazo; las filas viejas cuentan como sin_dato */
m = ctx.rnvAnalizar_([Object.assign(F(0, 'navegador', 'iphone', 'devuelta', '', 'x'), { motivo: 'sin_heartbeat', latido_hace_s: 97, ttl_s: 90 }), F(5, 'buscador', 'ipad', 'vencido', '', 'y')]);
ok(m.vencidos_por_motivo.sin_heartbeat === 1 && m.vencidos_por_motivo.sin_dato === 1 && m.frenos.some(f => f.motivo === 'sin_heartbeat' && f.latido_hace_s === 97 && f.ttl_s === 90), '11 · el freno dice por qué venció, cuánto llevaba sin latir y el plazo');
/* 12 · Plazo extra y aparato desconocido (29-dic-2026): el cancelado sin id se cuenta aparte; el vencido con plazo extendido se audita */
m = ctx.rnvAnalizar_([Object.assign(F(0, 'navegador', '', 'cancelado', 'tocar #3', 'aparato desconocido'), { motivo: 'aparato_desconocido' }), Object.assign(F(2, 'navegador', 'iphone', 'ttl_extendido', '', 'reconexión reciente: +60 s'), { id: 'h', ttl_s: 150 }),
  Object.assign(F(5, 'navegador', 'iphone', 'devuelta', '', 'x'), { id: 'h', motivo: 'sin_heartbeat', ttl_s: 90 }), Object.assign(F(6, 'buscador', 'ipad', 'ttl_extendido', '', 'reconexión reciente: +60 s'), { id: 'k', ttl_s: 150 })]);
ok(m.cancelados === 1 && m.cancelados_por_aparato_desconocido === 1 && m.ttl_extendidos === 2 && m.ttl_vencio_igual === 1 && m.errores === 0 && m.reencola_por_reconexion === 0 && m.frenos.filter(f => f.ttl_extendido === true).length === 1, '12 · cancelado por aparato desconocido y plazo extendido, contados aparte (no son errores)');
/* 13 · Sesión sin trabajo (31-dic-2026): la fila de sesiones.js se cuenta aparte y no cambia los pasos ni los turnos */
m = ctx.rnvAnalizar_([F(0, '', 'ipad', 'turno', 'iPhone → iPad', 'x'), F(1200, '', 'ipad', 'sesion_sin_trabajo', '1 cambios de turno', 'sin pasos en 60 min')]);
ok(m.sesiones_sin_trabajo === 1 && m.cambios_turno === 1 && m.pasos === 0 && m.errores === 0, '13 · la sesión sin trabajo se cuenta aparte (no es paso ni error)');
process.exit(fallo);
