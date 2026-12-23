/* Prueba de la salida del segundo plano (apps-script/segundoplano.js; Juan, 25-nov-2026) con dobles: caché, propiedades,
   anillos y la cola de avisos inventados (nada real).
   «Me dice “estoy trabajando en eso” y se va por una eternidad, y nunca regresa: la notificación de voz nunca me dice que ya
   está listo.» Medido el 25-nov: iOS cerró la app a media llamada, al volver la app recogió los avisos sin poder hablar y
   se perdieron; «¿alguna noticia?» lanzó otro trabajo igual; la nota de la app («contesta solo lo que te piden») mandó el
   pedido al completo como «pide hacer algo».
   1. Una sola salida: vozSeguirPronto y vozSecProcesar_ terminan por spSalida_; agCerrarTurno_ le deja el texto (SP_SALIDA_)
      y pendEncolar_ ya no suelta el resultado en silencio si el candado está ocupado.
   2. El aviso no se pierde: si la tarjeta o su aviso fallan, el aviso sale igual (la red); si ya salió, no se repite.
   3. Corto y para decirlo: sin **, #, --- ni enlaces.
   4. Por decir: lo que terminó y la app recogió sin poder hablar vuelve cuando sí puede (Modo calle o conferencia).
   5. «¿Alguna noticia?» con algo por detrás contesta su estado sin IA y sin otro trabajo; el mismo pedido no se repite.
   6. La nota de la app no decide la ruta (rapidoDecide_, calle_).
   7. Cuándo se dice (Juan, 25-nov-2026): solo en el Modo calle o en conferencia, 30 s de silencio de fábrica (propiedad
      AVISO_SILENCIO_S), y en la calle sin pregunta final (no espera respuesta).
   8. Ticket (Juan, 10-dic-2026): spTicket_ da un código corto; la tarjeta lo lleva en el título y el aviso hablable no.
   node .github/segundo-plano-salida.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); if (i < 0) throw new Error('falta ' + nombre); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } return src.slice(i, j + 1); };
const SP = leer('segundoplano.js'), RET = leer('retomar.js'), VOZ = leer('voz.js'), AG = leer('agente.js'), PEND = leer('pendientes.js'), CAL = leer('calle.js'), RAP = leer('rapido.js'), FLU = leer('vozfluida.js');

function caja(o) {
  o = o || {};
  const cache = {}, props = Object.assign({}, o.props || {}), reloj = { ms: Date.parse('2026-11-25T11:30:00Z') }, cuenta = { avisos: [], tarjetas: 0 };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(reloj.ms); } static now() { return reloj.ms; } static parse(s) { return Date.parse(s); } },
    CacheService: { getScriptCache: () => ({ get: (k) => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: (k) => { delete cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: (k) => { delete props[k]; } }) },
    Utilities: { sleep() {} },
    candadoTomar_: () => () => {},
    retClave_: (adm) => 'VOZ_RET_' + String(adm.email).replace(/\W/g, '').slice(0, 16),
    orbitaLeer_: () => (o.orbita || []).slice(), ORBITA_VIVO_MS_: 15 * 60000,
    orbitaTermina_() {}, temaSumarResultado_() {}, vozTrabajando_() {}, vozSecAvisar_() { cuenta.wa = 1; },
    esAdminPrincipal_: (a) => !!a.principal,
    tituloCorto_: (t) => String(t || '').slice(0, 40), PEND_TIPOS_: ['atencion', 'aviso', 'hecho'],
    pendClasificar_: () => (o.clasif === 'falla' ? (() => { throw new Error('api'); })() : { tipo: 'aviso', area: 'proposito', titulo: 'Ingresos de anoche', resumen: '**Anoche** llegaron 3.', aviso: o.avisoIA || 'Anoche llegaron 3 huéspedes y uno no mandó el registro.', importancia: 2, acciones: [] }),
    pendCrear_: (adm, c, op) => { cuenta.tarjetas++; cuenta.titulo = c.titulo; if (o.tarjeta === 'falla') throw new Error('candado'); const f = { id: 'pd1', ret_id: '' }; if (o.tarjeta !== 'sin_aviso') { f._aviso = { id: 'pd1' }; cuenta.avisos.push({ texto: c.aviso, op }); } return f; },
    vozAvisoPoner_: (adm, texto, id, op) => { cuenta.avisos.push({ texto, id, op }); return { id: id }; },
    vozAvisoCorto_: (t) => String(t).slice(0, 200),
    vozEnvioParecido_: () => 0,
    fluidaPedido_: null, calleNorm_: null
  };
  vm.createContext(ctx);
  vm.runInContext(sacar(FLU, 'fluidaPedido_') + '\n' + sacar(CAL, 'calleNorm_') + '\n' + SP, ctx);
  return { ctx, props, cache, cuenta, reloj };
}
const JUAN = { email: 'juan@x', nombre: 'Juan', principal: true, tels: [] };

/* 1 · Una sola salida */
{
  const vsp = sacar(RET, 'vozSeguirPronto'), vsec = sacar(VOZ, 'vozSecProcesar_'), cierre = sacar(AG, 'agCerrarTurno_'), enc = sacar(PEND, 'pendEncolar_');
  ok(/SP_SALIDA_ = \{\}/.test(vsp) && /spSalida_\(adm, \{/.test(vsp) && /finally \{ SP_SALIDA_ = null; \}/.test(vsp), '1 · vozSeguirPronto termina por spSalida_');
  ok(/SP_SALIDA_ = \{\}/.test(vsec) && /spSalida_\(adm, \{/.test(vsec) && !/vozSecAvisar_\(/.test(vsec), '1 · vozSecProcesar_ termina por spSalida_ (que avisa a otro administrador por WhatsApp)');
  ok(/SP_SALIDA_\.texto = txtSp/.test(cierre) && /else pendEncolar_\(/.test(cierre), '1 · agCerrarTurno_ deja el texto a la salida; lo demás de segundo plano, por la cola');
  ok(!/candadoTomar_\(5000\); if \(!soltar\) return;/.test(enc) && /spTarjeta_\(/.test(enc), '1 · pendEncolar_ no suelta el resultado si el candado está ocupado');
  ok(/fila\._aviso = av/.test(sacar(PEND, 'pendCrear_')) && /fila\.sin_hoja = true/.test(sacar(PEND, 'pendCrear_')), '1 · pendCrear_ dice qué aviso quedó y no lo pierde si la hoja falla');
}

/* 2 · El aviso no se pierde */
{
  let c = caja(); c.ctx.SP_SALIDA_ = { texto: '**Anoche** llegaron 3.\n\n---\n\n· Uno sin registro.' };
  let tr = c.ctx.spSalida_(JUAN, { pedido: 'Revisa los ingresos de anoche', r: { respuesta: 'x', hechas: [] }, orbs: ['ob1'] });
  ok(c.cuenta.tarjetas === 1 && c.cuenta.avisos.length === 1 && tr.aviso === 'pd1' && tr.tarjeta === 'pd1', '2 · con la tarjeta y su aviso, uno solo');
  c = caja({ tarjeta: 'falla' }); tr = c.ctx.spSalida_(JUAN, { pedido: 'p', r: { respuesta: 'Anoche llegaron 3.', hechas: [] }, orbs: ['ob1'], conf: true });
  ok(c.cuenta.avisos.length === 1 && c.cuenta.avisos[0].op.resultado && c.cuenta.avisos[0].op.nivel === 1 && c.cuenta.avisos[0].op.conferencia && tr.pasos.indexOf('aviso por la red') >= 0, '2 · la tarjeta falla: el aviso sale igual (conferencia: nivel 1)');
  c = caja({ tarjeta: 'sin_aviso' }); tr = c.ctx.spSalida_(JUAN, { pedido: 'p', r: { respuesta: 'Listo.', hechas: [] } });
  ok(c.cuenta.avisos.length === 1 && c.cuenta.avisos[0].id === 'pd1', '2 · la tarjeta sin aviso: el aviso sale con el id de la tarjeta');
  c = caja({ clasif: 'falla', tarjeta: 'falla' }); tr = c.ctx.spSalida_(JUAN, { pedido: 'p', r: { respuesta: 'No pude terminar.', hechas: [], fallo: 'api' } });
  ok(c.cuenta.avisos.length === 1 && tr.tipo === 'atencion', '2 · sin clasificador y con falla: «Necesita tu sí» y el aviso sale');
  c = caja(); c.ctx.spSalida_({ email: 'otro@x', nombre: 'Ana', principal: false, tels: ['1'] }, { pedido: 'p', r: { respuesta: 'Listo.' } });
  ok(c.cuenta.wa === 1 && c.cuenta.tarjetas === 0, '2 · otro administrador: su WhatsApp, como siempre');
  c = caja(); c.ctx.spSalida_(JUAN, { pedido: 'p', r: { respuesta: 'x', avisado: true } });
  ok(c.cuenta.tarjetas === 0 && c.cuenta.avisos.length === 0, '2 · un envío que no salió ya dejó su tarjeta: no se repite');
  const tz = c.ctx.spTrazaLeer_();
  ok(tz.length && !JSON.stringify(tz).includes('ingresos'), '2 · la traza guarda pasos y tiempos, nunca el pedido');
}

/* 3 · Para decirlo */
{
  const c = caja(), h = c.ctx.spHablable_('**Hay 3 urgentes:**\n\n---\n\n· **Alexander** (1104) — sale hoy. Ver https://x.y/z\n## Fin');
  ok(!/[*#]|---|https?:/.test(h) && /Alexander/.test(h), '3 · sin markdown, separadores ni enlaces: «' + h + '»');
  ok(/spSinMarkdown_/.test(sacar(VOZ, 'vozAvisoPoner_')) && /spSinMarkdown_\(r\.respuesta\)/.test(RET) && /sin markdown/.test(sacar(RET, 'vozSeguirCanal_')), '3 · la notificación, el chat y la respuesta de segundo plano van sin markdown');
}

/* 4 · Por decir */
{
  const c = caja(), p = c.ctx.PropertiesService.getScriptProperties();
  const a = { id: 'pd1', ts: c.reloj.ms, texto: 'Ya terminé', resultado: true }, n3 = { id: 'av2', ts: c.reloj.ms, texto: 'Nota' };
  let r = c.ctx.spPorDecir_(p, JUAN, [a, n3], { ahora: false });
  ok(r.length === 2 && JSON.parse(c.props.VOZ_POR_DECIR)['juan@x'].length === 1, '4 · la app no puede hablar: lo entrega (notificación) y guarda el resultado por decir');
  r = c.ctx.spPorDecir_(p, JUAN, [], { ahora: false });
  ok(r.length === 0 && c.props.VOZ_POR_DECIR, '4 · sigue guardado mientras no puede hablar');
  r = c.ctx.spPorDecir_(p, JUAN, [], { ahora: true });
  ok(r.length === 1 && r[0].otra_vez && r[0].id === 'pd1' && !c.props.VOZ_POR_DECIR, '4 · en Modo calle o conferencia vuelve para decirlo, una vez');
  r = c.ctx.spPorDecir_(p, JUAN, [a], {});
  ok(r.length === 1 && !c.props.VOZ_POR_DECIR, '4 · una app vieja (sin ahora): como siempre');
  c.ctx.spPorDecir_(p, JUAN, [{ id: 'x', ts: c.reloj.ms, resultado: true, prueba: true }], { ahora: false });
  ok(!c.props.VOZ_POR_DECIR, '4 · la prueba de Siri no queda por decir');
  c.ctx.spPorDecir_(p, JUAN, [a], { ahora: false }); c.reloj.ms += 7 * 3600000;
  ok(c.ctx.spPorDecir_(p, JUAN, [], { ahora: true }).length === 0, '4 · vence a las 6 h');
  ok(/spPorDecir_\(p, adm, mios, b\)/.test(sacar(VOZ, 'vozAvisosTomar_')) && /vozAvisosTomar_\(adm, b\)/.test(sacar(VOZ, 'vozAvisos_')), '4 · vozAvisos lo usa con el candado de la cola');
}

/* 5 · Estado en vez de otro trabajo */
{
  const nota = '\n(Nota de la app: Modo conferencia: Juan está en una reunión; contesta solo lo que te piden, corto. Lo último que se dijo: …)';
  const curso = [{ id: 'ob1', estado: 'en_curso', fuente: 'segundo_plano', desde: Date.parse('2026-11-25T11:27:00Z'), nombre: 'Problemas de huéspedes', paso: 'Revisando', pedido: 'Revisa si hubo algún problema con algún huésped de la noche' + nota }];
  const c = caja({ orbita: curso });
  ['Alma, alguna noticia' + nota, '¿Cómo va?', '¿Ya está?', 'alguna novedad', 'Hay noticias'].forEach((t) => ok(c.ctx.spPideEstado_(t), '5 · pregunta de estado: «' + t.split('\n')[0] + '»'));
  ['Revisa cómo estuvieron los ingresos de anoche', 'Mándale a Flor la noticia', 'ya'].forEach((t) => ok(!c.ctx.spPideEstado_(t), '5 · no es pregunta de estado: «' + t + '»'));
  let e = c.ctx.spEstado_(JUAN, 'Alma, alguna noticia' + nota);
  ok(e && /^Sigo con lo de problemas de huéspedes, voy revisando desde hace 3 minutos/.test(e.hablar), '5 · contesta en qué va: «' + (e && e.hablar) + '»');
  const c2 = caja({ orbita: curso }); c2.ctx.vozEnvioParecido_ = () => 0;
  e = c2.ctx.spEstado_(JUAN, 'Revisa si hubo algún problema con algún huésped de la noche' + nota);
  ok(e && /^Ya estoy en eso/.test(e.hablar), '5 · el mismo pedido otra vez no se trabaja dos veces');
  const c3 = caja();
  ok(c3.ctx.spEstado_(JUAN, '¿Alguna noticia?') === null && c3.ctx.spEstado_(JUAN, 'Revisa los ingresos') === null, '5 · sin nada por detrás: el camino de siempre');
  c3.ctx.spUltimoGuardar_(JUAN, { nombre: 'Ingresos de anoche', aviso: 'Llegaron 3.' });
  ok(/^Ya terminé lo de ingresos de anoche: Llegaron 3\./.test((c3.ctx.spEstado_(JUAN, '¿Alguna noticia?') || {}).hablar), '5 · recién terminado: dice su aviso');
  const cal = sacar(CAL, 'calle_');
  ok(cal.indexOf('spEstado_(') > 0 && cal.indexOf('spEstado_(') < cal.indexOf('opProcesar_('), '5 · Modo calle: el estado antes de la secretaria');
  const sec = sacar(VOZ, 'vozSecretaria_');
  ok(sec.indexOf('spEstado_(') > 0 && sec.indexOf('spEstado_(') < sec.indexOf("opAgente_(adm, pedido, 'llamada'"), '5 · llamada: el estado antes de la secretaria');
  ok(/spEstado_\(/.test(sacar(FLU, 'calleRapidaNucleo_')), '5 · respuesta rápida: también');
  ok(/spMismoPedido_\(/.test(sacar(RET, 'vozSeguirGuardar_')) && /return 'ya:'/.test(sacar(RET, 'vozSeguirGuardar_')), '5 · vozSeguirGuardar_ no guarda dos veces el mismo pedido');
}

/* 6 · La nota de la app no decide la ruta */
{
  const c = caja();
  ok(c.ctx.fluidaPedido_('Revisa si hubo algún problema\n(Nota de la app: Modo conferencia: … contesta solo lo que te piden, corto.)') === 'Revisa si hubo algún problema', '6 · sin la nota queda lo que dijo');
  ok(/fluidaPedido_\(texto\)/.test(sacar(RAP, 'rapidoDecide_')), '6 · rapidoDecide_ decide sin la nota («contesta» y el largo eran de la nota)');
  const cal = sacar(CAL, 'calle_');
  ok(/calleCharla_\(dicho\)/.test(cal) && /calleClaudio_\(dicho\)/.test(cal) && /AGENTE_CONF_ = \/\\\(Nota de la app:\[\^\)\]\*Modo conferencia\/i/.test(cal), '6 · calle_: las reglas sin IA miran lo dicho y la conferencia viaja con el pedido');
}

/* 7 · Cuándo se dice */
{
  const c = caja();
  ok(c.ctx.SP_SILENCIO_S_ === 30 && c.ctx.spSilencioS_() === 30, '7 · 30 s de silencio de fábrica');
  c.props.AVISO_SILENCIO_S = '45'; ok(c.ctx.spSilencioS_() === 45, '7 · AVISO_SILENCIO_S lo cambia');
  c.props.AVISO_SILENCIO_S = '2'; ok(c.ctx.spSilencioS_() === 30, '7 · fuera de 5 a 300 s: de fábrica');
  ok(/aviso_silencio_s: /.test(sacar(VOZ, 'vozAvisos_')) && /sinPregunta: sinPreg/.test(sacar(VOZ, 'vozAvisos_')) && /b\.conf !== true/.test(sacar(VOZ, 'vozAvisos_')), '7 · vozAvisos manda el silencio y, fuera de conferencia, la frase sin pregunta');
  ok(/var cierre = sinPregunta \? '' :/.test(sacar(CAL, 'avisoHablarDe_')), '7 · en el Modo calle el aviso no pregunta (no espera respuesta)');
}

/* 8 · Ticket */
{
  const c = caja();
  ok(c.ctx.spTicket_('sgabc123') === 'T-C123' && c.ctx.spTicket_('ya:sgxyz9') === 'T-XYZ9' && c.ctx.spTicket_('') === '', '8 · spTicket_: sgabc123 → T-C123, ya:sgxyz9 → T-XYZ9, vacío → nada');
  c.ctx.spSalida_(JUAN, { pedido: 'Ingresos de anoche', id: 'sgabc123', r: { respuesta: 'Anoche llegaron 3.' }, orbs: [] });
  const av = c.cuenta.avisos[c.cuenta.avisos.length - 1] || {};
  ok(/^Ticket T-C123 listo · /.test(c.cuenta.titulo || '') && !/T-C123/.test(av.texto || ''), '8 · la tarjeta dice «' + c.cuenta.titulo + '»; el aviso que se dice no lleva el ticket');
  ok(/spTicket_\(r\.id\)/.test(VOZ) && /\(ticket ' \+ tk \+ '\)/.test(VOZ), '8 · la llamada deja el ticket en el chat al cortarse');
}

/* 9 · Lo de sus tarjetas (r.privado): ni montos ni dígitos fuera del chat (Decisiones 131 y 146) */
for (const tarjeta of ['', 'falla', 'sin_aviso']) for (const fallo_ of ['', 'api 1,111.11']) {
  const c = caja({ tarjeta }), visto = []; let clasif = 0;
  c.ctx.pendClasificar_ = () => { clasif++; return null; }; c.ctx.orbitaTermina_ = (...a) => visto.push(a); c.ctx.temaSumarResultado_ = (...a) => visto.push(a);
  const crear = c.ctx.pendCrear_; c.ctx.pendCrear_ = (a, x, op) => { visto.push([x, op]); return crear(a, x, op); };
  c.ctx.SP_SALIDA_ = { texto: 'BAC 9876: Q 3,210.45' };
  c.ctx.spSalida_(JUAN, { pedido: 'ya pagué la 9876', tema: 't1', orbs: ['ob1'], r: { privado: true, respuesta: 'Debes Q 3,210.45 en la 9876', hechas: [{ tipo: 'tarjetas', resumen: 'BAC 9876' }], fallo: fallo_ } });
  const todo = JSON.stringify([visto, c.cuenta.avisos]), a = c.cuenta.avisos[0], op = a.op.aviso || a.op;
  ok(!clasif && c.cuenta.avisos.length === 1 && !/9876|3,210|1,111/.test(todo) && op.privado === true && (fallo_ ? /No pude terminar lo de tus tarjetas/ : /^Ya tengo lo de tus tarjetas/).test(a.texto), '9 · privado' + (tarjeta ? ' (tarjeta: ' + tarjeta + ')' : '') + (fallo_ ? ', con falla' : '') + ': aviso, tarjeta, anillo y tema con el texto fijo, sin IA');
}
{ const vsp = sacar(RET, 'vozSeguirPronto'), cierre = sacar(AG, 'agCerrarTurno_');
  ok(/privado: !!ctx\.privado, app:/.test(AG) && /privado: !!o\.privado/.test(vsp) && /r\.privado = !!\(r\.privado \|\| cx\.privado\)/.test(vsp) && /privado: !!ctx\.privado \}/.test(cierre) && /ctx\.privado \? SP_PRIVADO_ :/.test(cierre) && /ctx\.privado \? SP_PRIVADO_PEDIDO_ :/.test(cierre), '9 · la marca pasa del turno cortado a la cola, a quien lo sigue y a la salida'); }

if (fallo) process.exit(1);
console.log('OK');
