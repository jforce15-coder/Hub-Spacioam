/* Prueba con dobles del cierre automático de proyectos (apps-script/registrocierre.js, Decisión 074), sin Google, GitHub ni IA.
   Juan, 17-dic-2026: «El cierre de proyectos debería ser automático… No debería de quedar abierto como lo está haciendo ahora.»
   Revisa:
   1. lo que se cierra solo: una prueba de producto con su cambio unido (también la de Claudio de la app), lo que Juan eligió
      con un «unido» después, lo que tiene sus PR unidos sin nada pendiente, lo listo que no espera a nadie, lo reemplazado
      y lo que Juan dijo «Ya lo probé»;
   2. lo que nunca se cierra solo: lo que espera a Juan con su pregunta, una prueba de elegir sin elegir, lo que una sesión
      tocó hoy, lo recién tocado, en pausa, lo elegido sin construir, lo reabierto;
   3. lo dudoso (quieto 3 días sin señal) va a la IA, no se cierra;
   4. cerrar y Reabrir: queda «cerrado» con su motivo y lo de antes, y Reabrir lo deja como estaba y no se vuelve a cerrar.
   node .github/cierre-proyectos.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const H = 3600000, D = 24 * H, AHORA = Date.parse('2026-12-17T18:00:00Z');   // 12:00 en Guatemala

const props = {}, guardados = [];
const ctx = {
  console, JSON, Math, Date, Object, Array, String, Number, RegExp,
  CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'barato' },
  Utilities: { formatDate: (d, tz, f) => new Date(d.getTime() - 6 * H).toISOString().slice(0, 10) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
  MICRO_ESTADOS_: { trabajo: 'en trabajo', pregunta: 'Claude pregunta', listo: 'listo para unir', unido: 'unido', cerrado: 'cerrado' },
  MICRO_LEIDAS_: null, FILAS: [],
  microFilasTodas_: () => ctx.FILAS, microGuardar_: m => { guardados.push(m.id); }, candadoTomar_: () => () => {},
  chatPrincipal_: () => null, pendAvisar_: () => true, cupoPermite_: () => true, paraClaudeGh_: () => null, claude_: () => '{}',
  pruebaSoloProbar_: () => false, claudioPanelTexto_: t => t
};
vm.createContext(ctx);
const pg = leer('pruebaguiada.js'), ph = leer('pruebahistorial.js');
vm.runInContext([leer('proyectoruta.js'), leer('registro.js'), 'var PRUEBA_OTRA_ = "otra";', sacar(pg, 'pruebaAnotaciones_'),
  sacar(ph, 'pruebaTipo_'), sacar(ph, 'phGuion_'), leer('registrocierre.js')].join('\n'), ctx);

let n = 0;
const fila = (o) => Object.assign({ id: 'pj' + (++n), nombre: 'Proyecto ' + n, estado: 'en trabajo', creado: AHORA - 10 * D, actualizado: AHORA - 5 * D, quien: '', issue: '', pr: '',
  ajustes: [{ ts: AHORA - 5 * D, de: 'sesion', texto: 'Creado.' }], origen: 'sesion_claude_code', area: 'Alma App › Voz', que_falta: '', quien_espera: 'sesión', donde: '' }, o);
const PASOS = [{ haces: 'Abre', deberia: 'Se ve' }, { haces: 'Toca', deberia: 'Cambia' }];
const GUION_APP = { pasos: PASOS, en_app: true }, GUION_ABC = { pasos: PASOS, banco: 'b1', opciones: [{ grupo: 'g', titulo: 'Forma', opciones: [{ k: 'A' }, { k: 'B' }] }] };
const motivo = (m, c) => ctx.regCierreMotivo_(ctx.regVista_(m), m, Object.assign({ ahora: AHORA, hoy: '2026-12-17', gh: {}, no: {}, nuevos: [] }, c || {}));
const cierra = (m, c) => { const r = motivo(m, c); return !!(r && r.cerrar); };
const duda = (m, c) => { const r = motivo(m, c); return !!(r && r.duda); };
const nada = (m, c) => motivo(m, c) === null;

/* 1. Se cierra solo */
ok(cierra(fila({ origen: 'app_claudio', estado: 'unido', pr: 'https://github.com/x/Hub-Spacioam/pull/9', guion: GUION_APP, quien: 'j@x' })), 'una prueba de producto de Claudio de la app con su PR unido se cierra');
ok(cierra(fila({ estado: 'por probar', quien_espera: 'Juan', guion: GUION_APP, ajustes: [{ ts: AHORA - 3 * D, de: 'sesion', texto: 'Hub #1730 unido (39958e3) y publicado.' }] })), 'una prueba de producto de una sesión con «unido» en su historial se cierra');
ok(cierra(fila({ estado: 'por probar', quien_espera: 'Juan', guion: GUION_APP, ajustes: [{ ts: AHORA - 3 * D, de: 'sesion', texto: 'guion: 2 pasos' }], donde: 'https://github.com/x/Hub-Spacioam/issues/5' }, ), { gh: { 'https://github.com/x/Hub-Spacioam/issues/5': 'unido' } }), 'una prueba de producto con su PR de «dónde» unido se cierra');
ok(cierra(fila({ estado: 'por probar', quien_espera: 'sesión', guion: GUION_ABC, ajustes: [{ ts: AHORA - 4 * D, de: 'juan', tipo: 'eleccion', grupo: 'g', opcion: 'B', texto: 'Eligió B' }, { ts: AHORA - 2 * D, de: 'sesion', texto: 'B construido: Hub #1761 unido.' }] })), 'lo que Juan eligió y después quedó unido se cierra');
ok(cierra(fila({ donde: 'https://github.com/x/Hub-Spacioam/issues/7' }), { gh: { 'https://github.com/x/Hub-Spacioam/issues/7': 'unido' } }), 'en trabajo con su PR unido y nada pendiente se cierra');
ok(cierra(fila({ estado: 'listo', quien_espera: '' })), 'listo que no espera a nadie se cierra');
ok(cierra(fila({ estado: 'en trabajo', quien_espera: 'sesión', que_falta: 'Juan dijo «Ya lo probé»: confirmar y cerrar', ajustes: [{ ts: AHORA - 2 * D, de: 'juan', texto: 'Ya lo probé.' }] })), 'lo que Juan dijo «Ya lo probé» se cierra');
const viejo = fila({ nombre: 'Moments: obturador de goma y marcador', creado: AHORA - 9 * D });
ok(cierra(viejo, { nuevos: [{ id: 'pjX', nombre: 'Moments: obturador de goma con marcador', ruta: 'Alma App › Voz', creado: AHORA - 2 * D }] }), 'lo reemplazado por uno más nuevo del mismo tema se cierra');

/* 2. Nunca solo */
ok(nada(fila({ estado: 'espera a Juan', quien_espera: 'Juan', accion: { preguntas: [{ k: 'q1', p: '¿Cuál va?', o: ['A', 'B'], r: 0 }], pasos: [], revisar: '' }, ajustes: [{ ts: AHORA - 20 * D, de: 'sesion', texto: 'unido' }] })), 'lo que espera a Juan con su pregunta nunca se cierra solo');
ok(nada(fila({ estado: 'por probar', quien_espera: 'Juan', guion: GUION_ABC, ajustes: [{ ts: AHORA - 20 * D, de: 'sesion', texto: 'Hub #1 unido' }] })), 'una prueba de elegir (A · B · C) sin elegir nunca se cierra sola, aunque esté unida');
ok(nada(fila({ estado: 'por probar', quien_espera: 'sesión', guion: GUION_ABC, ajustes: [{ ts: AHORA - 2 * D, de: 'sesion', texto: 'Hub #1 unido' }, { ts: AHORA - 1 * D, de: 'juan', tipo: 'eleccion', grupo: 'g', opcion: 'A', texto: 'Eligió A' }] })), 'lo elegido sin construir después no se cierra (lo hace la sesión)');
ok(nada(fila({ ajustes: [{ ts: AHORA - 5 * H, de: 'sesion', texto: 'Hub #3 unido' }], donde: 'https://github.com/x/Hub-Spacioam/issues/3' }), { gh: { 'https://github.com/x/Hub-Spacioam/issues/3': 'unido' } }), 'lo que una sesión tocó hoy no se cierra');
ok(nada(fila({ estado: 'por probar', guion: GUION_APP, quien_espera: 'Juan', ajustes: [{ ts: AHORA - 30 * 60000, de: 'sesion', texto: 'Hub #9 unido' }] })), 'lo recién tocado (menos de 2 h) no se cierra');
ok(nada(fila({ estado: 'en pausa', quien_espera: '' })), 'en pausa no se cierra');
ok(nada(fila({ estado: 'listo', quien_espera: '', id: 'pjNO' }), { no: { pjNO: AHORA - D } }), 'lo que Juan reabrió no se vuelve a cerrar solo');
ok(nada(fila({ que_falta: 'T2 ficha y T3 deshacer', donde: 'https://github.com/x/Hub-Spacioam/issues/8', ajustes: [{ ts: AHORA - 2 * D, de: 'sesion', texto: 'T1 unido' }] }), { gh: { 'https://github.com/x/Hub-Spacioam/issues/8': 'unido' } }), 'unido pero con rebanadas pendientes no se cierra (2 días: espera)');

ok(!cierra(fila({ estado: 'listo', quien_espera: '', que_falta: 'Propuesta sin construir: llevarlo a los caminos reales' })), 'listo con una propuesta sin construir no se cierra solo (a lo mucho, dudoso)');
ok(nada(fila({ estado: 'listo', quien_espera: 'Juan', que_falta: '1) El sí de Juan para borrar las fotos viejas', donde: 'https://github.com/x/Hub-Spacioam/issues/4' }), { gh: { 'https://github.com/x/Hub-Spacioam/issues/4': 'unido' } }), 'lo que espera a Juan sin pregunta clara no se cierra, aunque esté unido');
ok(duda(fila({ estado: 'por probar', quien_espera: 'Juan', guion: GUION_APP, que_falta: 'Juan: probar el organigrama. Pendiente: mapas propios', ajustes: [{ ts: AHORA - 4 * D, de: 'sesion', texto: 'Unido y publicado (#1629)' }] })), 'una prueba unida pero con algo pendiente aparte de probar: dudosa, no se cierra sola');
ok(nada(fila({ ajustes: [{ ts: AHORA - 4 * D, de: 'sesion', texto: 'Unido #1530. Quedan 15 prototipos por arreglar.' }] }), { }) || duda(fila({ ajustes: [{ ts: AHORA - 4 * D, de: 'sesion', texto: 'Unido #1530. Quedan 15 prototipos por arreglar.' }] })), '«unido» con «quedan…» en la misma línea no cuenta como terminado');
ok(cierra(fila({ estado: 'por probar', quien_espera: 'Juan', guion: GUION_APP, que_falta: 'Probarlo (5 pasos) en el TestFlight', ajustes: [{ ts: AHORA - 3 * D, de: 'sesion', texto: 'guion: 5 pasos · falta: Probarlo (5 pasos). Unido y publicado: Hub #1638.' }] })), '«falta: Probarlo…» junto a «Unido» sí cuenta (probar no es lo pendiente)');

ok(cierra(fila({ estado: 'por probar', quien_espera: 'sesión', guion: GUION_ABC, ajustes: [{ ts: AHORA - 4 * D, de: 'juan', tipo: 'eleccion', grupo: 'g', opcion: 'A', texto: 'Eligió A' }, { ts: AHORA - 2 * D, de: 'sesion', texto: 'Tinta de Juan: A. Ya era el de fábrica; queda anotado y unido (#1779).' }] })), '«queda anotado» no es algo pendiente («quedan…» sí)');

/* 3. Lo dudoso va a la IA */
ok(duda(fila({ que_falta: 'T2 ficha y T3 deshacer', ajustes: [{ ts: AHORA - 5 * D, de: 'sesion', texto: 'T1 unido' }] })), 'con algo pendiente y 5 días quieto: dudoso (lo mira la IA)');
ok(duda(fila({ estado: 'por probar', quien_espera: 'Juan', guion: GUION_APP, ajustes: [{ ts: AHORA - 4 * D, de: 'sesion', texto: 'guion: 2 pasos' }] })), 'una prueba de producto sin señal de unido, 4 días quieta: dudosa');
ok(ctx.regCierreUnido_('Unido y publicado') && !ctx.regCierreUnido_('Todavía no está unido') && !ctx.regCierreUnido_('Falta unir el PR'), '«unido» cuenta; «no está unido» y «falta unir» no');

/* 4. Cerrar y Reabrir */
const a = fila({ id: 'pjA', estado: 'por probar', quien_espera: 'Juan', guion: GUION_APP }), b = fila({ id: 'mpB', origen: 'app_claudio', estado: 'unido', guion: GUION_APP, quien: 'j@x' });
ctx.FILAS = [a, b];
const hechos = ctx.regCierreAplicar_([{ id: 'pjA', motivo: 'su cambio ya está unido' }, { id: 'mpB', motivo: 'su cambio ya está unido' }], 'cprueba', ctx.PropertiesService.getScriptProperties());
ok(hechos === 2 && a.estado === 'cerrado' && a.quien_espera === '' && b.estado === 'cerrado', 'cerrar: la sesión queda «cerrado» y lo de Claudio, su microproyecto cerrado');
ok(/^Alma lo cerró sola \(tanda cprueba\): su cambio ya está unido · antes: por probar\/Juan$/.test(a.ajustes.slice(-1)[0].texto), 'cerrar: deja el porqué y lo de antes en su historial');
ok(JSON.parse(props.RCZ_TANDAS).cprueba.ids.length === 2, 'cerrar: la tanda queda para Reabrir');
ok(ctx.regCierreReabrir_('cprueba') === 2 && a.estado === 'por probar' && a.quien_espera === 'Juan' && b.estado === 'unido', 'Reabrir: cada uno vuelve a como estaba');
ok(JSON.parse(props.RCZ_NO).pjA > 0 && nada(a, { no: JSON.parse(props.RCZ_NO) }), 'Reabrir: no se vuelve a cerrar solo');
ok(ctx.regCierreReabrir_('cprueba') === 0, 'Reabrir dos veces no cambia nada');

/* El cierre corre en la rutina de cada hora, sin disparador nuevo, y nadie le pide a Juan cerrar a mano. */
ok(/regCierreAuto_\(/.test(leer('rutinahora.js')), 'la Rutina de cada hora llama al cierre automático');
ok(!/ScriptApp\.newTrigger/.test(leer('registrocierre.js')), 'el cierre no crea un disparador nuevo');
process.exit(fallo);
