/* Prueba de la espera de Alma y del envío de fondo (Juan, 17-nov-2026). Con dobles, sin Google ni ElevenLabs.
   «El typing es el sonido mientras se procesa la solicitud; el eco (coro) es el sonido de espera.» «Después de confirmado
   un envío, ya no typing: escuchar la continuación de la conversación; lo pendiente se queda en el background.»
   1. Tecleo o coro (js/alma-voz.js, coroReglas): el tecleo se queda; el coro entra solo si la herramienta pasa de 2,5 s;
      las de fondo y las que no esperan respuesta nunca lo tocan; −10 dB con Alma, −6 dB con Juan; rampas.
   2. Herramientas (voz.js, claudio.js): las de trabajo siguen con tecleo; enviar_confirmado y claudio_pedido, sin tecleo,
      async y sin frase antes.
   3. enviar_confirmado (vozEnviarConfirmado_): va a la cola marcado como envío, con disparador corto, y contesta al
      instante «en camino» (nunca «enviado»); su texto vale como sí del borrador y como orden de envío directo.
   4. La cola no hace esperar 40 s a un envío; si el envío no salió, aviso a Juan (Pendientes) una sola vez; si salió, nada.
   node .github/espera-coro.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

/* ── 1. Tecleo o coro (la web; la app usa los mismos números: alma-app CoroTrabajoReglas.swift) ── */
{
  const store = {};
  const w = { location: { href: 'https://hub.spacioam.com/' }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } } };
  const ctx = { window: w, document: { currentScript: { src: 'https://hub.spacioam.com/js/alma-voz.js' }, addEventListener() {}, visibilityState: 'visible', documentElement: { style: { setProperty() {} } } },
    localStorage: w.localStorage, URL, console, setTimeout, clearTimeout, setInterval, clearInterval, CustomEvent: function () {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(RAIZ, 'js', 'alma-voz.js'), 'utf8'), ctx, { filename: 'alma-voz.js' });
  const R = w.SAAlmaVoz && w.SAAlmaVoz.coroReglas;
  ok(!!R, 'alma-voz.js expone sus reglas de espera');
  if (R) {
    ok(R.cuenta('secretaria') && R.cuenta('lookup_reservation') && R.cuenta('claudio_estado') && R.cuenta('anillo_medir_ahora'), 'las herramientas de trabajo cuentan para la espera');
    ['enviar_confirmado', 'claudio_pedido', 'nivel_weebo', 'mostrar_gif', 'hablar_con_claudio', 'mostrar_en_chat', ''].forEach(n => ok(!R.cuenta(n), 'nunca suena el coro con «' + n + '» (de fondo o sin espera)'));
    const t0 = 1e12;
    ok(!R.debe({ a: t0 }, t0 + 1000), 'a 1 s: solo tecleo (búsqueda corta)');
    ok(!R.debe({ a: t0 }, t0 + 2400), 'a 2,4 s: todavía tecleo');
    ok(R.debe({ a: t0 }, t0 + 2500), 'a 2,5 s: entra el coro de espera');
    ok(!R.debe({}, t0 + 9000), 'sin herramientas: nada');
    ok(R.debe({ a: t0, b: t0 + 2000 }, t0 + 2600), 'con dos herramientas, cuenta desde la primera que sigue');
    ok(Math.abs(R.objetivo(false, false) - 1) < 1e-9, 'nadie habla: coro completo');
    ok(Math.abs(R.objetivo(true, false) - Math.pow(10, -0.5)) < 1e-9, 'Alma habla: −10 dB');
    ok(Math.abs(R.objetivo(false, true) - Math.pow(10, -0.3)) < 1e-9, 'Juan habla: −6 dB');
    ok(Math.abs(R.objetivo(true, true) - Math.pow(10, -0.5)) < 1e-9, 'los dos: manda Alma');
    ok(R.rampa(0, 1) === 1.2 && R.rampa(1, 0) === 1.2 && R.rampa(1, 0.3) === 0.25 && R.rampa(0.3, 1) === 0.6, 'rampas suaves: entra 1,2 · sale 1,2 · baja 250 ms · sube 600 ms (los mismos que la app)');
    /* Juan, 19-nov-2026: «fade in y fade out (ease in y ease out) más suave, que no entre ni se corte de golpe» */
    ok(R.curva(0) === 0 && Math.abs(R.curva(1) - 1) < 1e-12 && Math.abs(R.curva(0.5) - 0.5) < 1e-12, 'la curva va de 0 a 1 y pasa por la mitad');
    const ini = R.curva(0.1), med = R.curva(0.55) - R.curva(0.45), fin = 1 - R.curva(0.9);
    ok(ini < med / 5 && fin < med / 5, 'ease in y ease out: arranca y termina despacio (sin escalón)');
    const pe = R.puntos(0, 1, 64), ps = R.puntos(1, 0, 64);
    ok(pe[0] === 0 && Math.abs(pe[63] - 1) < 1e-6 && pe[1] < 0.002 && ps[62] < 0.002 && ps[63] === 0, 'la entrada empieza en silencio y la salida termina en silencio, con el primer y último paso casi mudos');
    let mayor = 0; for (let i = 1; i < 64; i++) mayor = Math.max(mayor, pe[i] - pe[i - 1]);
    ok(mayor < 0.03, 'ningún tramo de la entrada sube de golpe');
    const src2 = fs.readFileSync(path.join(RAIZ, 'js', 'alma-voz.js'), 'utf8');
    ok(/setValueCurveAtTime/.test(src2) && !/linearRampToValueAtTime/.test(src2), 'el volumen del coro sigue la curva, no la rampa lineal');
    ok(/poner\(0, CORO\.corte\)/.test(src2) && !/poner\(0, 0\.05\)/.test(src2), 'interrupción o colgar: baja en 0,35 s, no en seco');
  }
  /* Música de espera (Juan, 4-dic-2026): lo-fi en lugar del coro, una canción por llamada, otro momento cada vez, y entra
     solo cuando Alma terminó de hablar y pasó la pausa (antes el coro se le encimaba con las últimas palabras). */
  if (R) {
    ok(R.cancion && R.tramo && R.puede && R.duraTexto, 'alma-voz.js expone las reglas de la música de espera');
    const n = 4, vistas = new Set(); let repite = false, fuera = false;
    for (const ant of [null, 0, 1, 2, 3]) for (let i = 0; i < 50; i++) { const c = R.cancion(ant, n, i / 50); vistas.add(c); if (c === ant) repite = true; if (c < 0 || c >= n) fuera = true; }
    ok(vistas.size === n && !repite && !fuera, 'todas las canciones pueden tocar y nunca la misma de la llamada anterior');
    ok(R.cancion(99, n, 0.5) < n && R.cancion(null, n, 0.9999999) < n, 'con un número raro guardado igual elige una que existe');
    const tramos = new Set(); let tRep = false;
    for (let ant = 0; ant < 8; ant++) for (let i = 0; i < 40; i++) { const t = R.tramo(ant, i / 40); tramos.add(t); if (t === ant) tRep = true; }
    ok(tramos.size === 8 && !tRep, 'cada vez entra desde otro momento de la canción (8 tramos, nunca el mismo seguido)');
    const fin = 1e12;
    ok(!R.puede(fin - 1000, fin), 'Alma todavía dice sus últimas palabras: la música no entra');
    ok(!R.puede(fin + 500, fin), 'medio segundo después: todavía la pausa');
    ok(R.puede(fin + 1000, fin), 'terminó la voz y pasó 1 s: entra con su fade in');
    ok(R.duraTexto('') < R.duraTexto('Déjame revisar eso y te digo.') && R.duraTexto('x'.repeat(5000)) <= 20000, 'lo que dura una frase crece con el texto, con tope');
  }
  const src = fs.readFileSync(path.join(RAIZ, 'js', 'alma-voz.js'), 'utf8');
  ok(/musica: true/.test(src), 'por ahora suena la música lo-fi, no el coro (CORO.musica)');
  for (let i = 1; i <= 4; i++) ok(fs.existsSync(path.join(RAIZ, 'assets', 'alma', 'sonidos', 'musica-espera-' + i + '.m4a')), 'la canción ' + i + ' está publicada');
  ok(/src\.start\(0, desde\)/.test(src), 'la música entra desde el tramo elegido, no siempre desde el principio');
  ok(/que: "coro", v: v, t: t, c: cancion/.test(src), 'dentro de la app va la canción de la llamada por el puente');
  ok(/coroReglas\.puede\(ahora, fin\)/.test(src), 'la música espera a que termine la voz y la pausa antes de entrar');
  ok(!/tool_ids/.test(src), 'la web no cambia la lista de herramientas (el tecleo se queda)');
}

/* ── 2 a 4. Hub: herramientas, envío de fondo y cola ── */
function caja() {
  const props = {}, cache = {}, triggers = [], avisos = [], agentes = [];
  const ctx = { console: { log() {}, error() {}, warn() {} }, JSON, String, Number, Object, Array, RegExp, Date, Math, Boolean, encodeURIComponent,
    props, triggers, avisos, agentes,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) },
    ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: h => ({ timeBased: () => ({ after: ms => ({ create: () => triggers.push({ h, ms }) }) }) }) },
    Utilities: { computeDigest: () => [], DigestAlgorithm: {}, Charset: {}, base64Encode: () => '', formatDate: () => '' },
    CFG: { TZ: 'America/Guatemala' }
  };
  vm.createContext(ctx);
  ['candado.js', 'prometer.js', 'enviodirecto.js', 'envioconfirma.js', 'envioalcolgar.js', 'voz.js', 'claudio.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  /* dobles de lo que vive en otros archivos */
  Object.assign(ctx, {
    normTel_: t => String(t || '').replace(/\D/g, ''), adminPorTel_: t => (t === '50255550000' ? { email: 'juan@x.test', nombre: 'Juan', principal: true } : null),
    vozEsConferencia_: () => false, vozColaLock_: () => ctx.LockService.getScriptLock(), orbitaEmpieza_: () => 'orb1', orbitaTermina_() {}, vozTrabajando_() {},
    esAdminPrincipal_: a => !!(a && a.principal), pendAvisar_: (adm, texto, o) => { ctx.avisos.push({ texto, o }); return true; },
    opFilas_: () => [], opGuardar_: () => ({ id: 'f1' }), chatTurnoCerrar_: (a, b, c, r) => ({ texto: r.respuesta }), cupoCanal_() {}, pendProcesar_() {},
    retClasificar_: () => ({ requiere: false }), waEnviarAlguien_: () => ({ ok: true }),
    vozMostrarEnChat_: () => ({ type: 'client', name: 'mostrar_en_chat' }), vozNivelWeebo_: () => ({ type: 'client', name: 'nivel_weebo' }),
    vozMostrarGif_: () => ({ type: 'client', name: 'mostrar_gif' }), vozMostrarTarjetaClub_: () => ({ type: 'client', name: 'mostrar_tarjeta_club' }),
    vozHablarConClaudio_: () => ({ type: 'client', name: 'hablar_con_claudio' }), vozPasarAMaricarmen_: () => ({ type: 'client', name: 'pasar_a_maricarmen' }),
    /* La guardia de envíos lee la llamada (envioconfirma.js): aquí Juan acaba de decir que sí. */
    envioLlamadaLeer_: () => [{ role: 'agent', message: '¿Lo envío?' }, { role: 'user', message: 'Sí, mándalo' }],
    vozManosHerramientas_: () => [], vozAnilloHerramientas_: () => [], guiaHerramienta_: () => [], vozGuiaHerramientas_: () => [], vozTransporteHerramientas_: () => []
  });
  return ctx;
}
{
  const c = caja();
  let defs = []; try { defs = c.vozDefHerramientas_('BASE'); } catch (e) { ok(false, 'vozDefHerramientas_ corre con dobles: ' + e.message); }
  const de = n => defs.filter(d => d.name === n)[0] || {};
  ['secretaria', 'lookup_reservation', 'property_info'].forEach(n => ok(de(n).tool_call_sound === 'typing' && de(n).tool_call_sound_behavior === 'always', n + ': con tecleo (el trabajo corto suena a tecleo)'));
  const e = de('enviar_confirmado');
  ok(e.type === 'webhook' && /h=enviar_confirmado/.test(e.api_schema && e.api_schema.url), 'enviar_confirmado existe y va al Hub');
  ok(e.tool_call_sound === null && e.execution_mode === 'async' && e.pre_tool_speech === 'off', 'enviar_confirmado: sin tecleo, async y sin frase antes');
  ok(/«Lo estoy enviando»/.test(e.description) && /nunca «enviado»/.test(e.description), 'su descripción: «Lo estoy enviando», nunca «enviado»');
  ok(/enviar_confirmado/.test(c.VOZ_SECRETARIA_DESC_), 'secretaria remite a enviar_confirmado cuando el envío ya está confirmado');
  const cl = c.claudioDefHerramientas_('BASE'), cd = n => cl.filter(d => d.name === n)[0] || {};
  ok(cd('claudio_pedido').tool_call_sound === null && cd('claudio_pedido').execution_mode === 'async', 'claudio_pedido (manda el pedido a Claude): sin tecleo y async');
  ['claudio_estado', 'claudio_unir', 'claudio_codigo', 'claudio_responder'].forEach(n => ok(cd(n).tool_call_sound === 'typing', n + ': Claudio sigue con tecleo'));
}
{
  const c = caja();
  const r = c.vozEnviarConfirmado_({ caller_id: '+502 5555 0000', pedido: 'A Gabriel de Narama 633: mañana llego tarde', conv_id: 'cv1' });
  const cola = JSON.parse(c.props.VOZ_SEC_COLA || '[]');
  ok(r.ok && r.en_camino && cola.length === 1 && cola[0].envio === 1, 'el envío confirmado va a la cola de fondo, marcado como envío');
  ok(c.triggers.length === 1 && c.triggers[0].ms <= 10000, 'sale enseguida (disparador de ' + (c.triggers[0] || {}).ms + ' ms, no 45 s)');
  ok(/Lo estoy enviando/.test(r.resultado) && /No digas «enviado»/.test(r.resultado) && /todavía no salió/.test(r.resultado), 'contesta al instante «en camino»: Alma dice «Lo estoy enviando», nunca «enviado»');
  ok(c.envioDirectoOrden_(cola[0].pedido), 'el pedido de la cola vale como orden de envío directo');
  ok(c.EQUIPO_SI_RE_.test(cola[0].pedido), 'y como el sí de un borrador pendiente');
  const n = c.vozEnviarConfirmado_({ caller_id: '+1 000', pedido: 'x' });
  ok(n.ok === false && /NO SE ENVIÓ NADA/.test(n.error), 'sin un administrador: no se encola nada y Alma lo dice');
  ok(c.vozEnviarConfirmado_({ caller_id: '50255550000', pedido: ' ' }).ok === false, 'sin qué enviar: no se encola nada');
}
{
  const c = caja();
  c.vozEnviarConfirmado_({ caller_id: '50255550000', pedido: 'A Gabriel: llego tarde' });
  let pedidoAgente = '';
  c.opAgente_ = (adm, p) => { pedidoAgente = p; return { respuesta: 'Listo.', hechas: [{ tipo: Object.keys(c.PROMETER_ENVIO_TIPOS_)[0], resumen: 'WhatsApp a Gabriel' }] }; };
  c.vozSecProcesar_();
  ok(/^Envíaselo/.test(pedidoAgente), 'la cola no hace esperar 40 s a un envío confirmado: sale en la primera pasada');
  ok(c.avisos.length === 0, 'si salió, a Juan no se le interrumpe');
}
{
  const c = caja();
  c.vozEnviarConfirmado_({ caller_id: '50255550000', pedido: 'A Gabriel: llego tarde' });
  c.opAgente_ = () => ({ respuesta: 'No pude.', hechas: [{ tipo: Object.keys(c.PROMETER_ENVIO_TIPOS_)[0], resumen: 'WhatsApp a Gabriel', error: 'número inválido' }] });
  c.vozSecProcesar_();
  ok(c.avisos.length === 1 && /No salió el mensaje/.test(c.avisos[0].texto) && /número inválido/.test(c.avisos[0].texto), 'si el envío falló: aviso a Juan con el porqué');
  const c2 = caja();
  c2.vozEnviarConfirmado_({ caller_id: '50255550000', pedido: 'A Gabriel: llego tarde' });
  c2.opAgente_ = () => { throw new Error('se cayó'); };
  c2.vozSecProcesar_();
  ok(c2.avisos.length === 1, 'si el agente se cayó: un solo aviso (no dos)');
  const c3 = caja();
  c3.vozEnviarConfirmado_({ caller_id: '50255550000', pedido: 'A Gabriel: llego tarde' });
  c3.opAgente_ = () => ({ respuesta: 'Es un borrador para Gabriel. ¿Lo mando?', hechas: [] });
  c3.vozSecProcesar_();
  ok(c3.avisos.length === 1, 'si no se hizo ningún envío (quedó en borrador): aviso a Juan');
}
{
  /* #979: el mismo envío pedido otra vez en 10 min (otra llamada) no sale dos veces; uno distinto o con «otra vez», sí. */
  const c = caja(), J = '50255550000', cola = () => JSON.parse(c.props.VOZ_SEC_COLA || '[]');
  c.vozEnviarConfirmado_({ caller_id: J, pedido: 'A la huésped del 1104: el check-in es a las 3 de la tarde y el código llega por la mañana' });
  const d = c.vozEnviarConfirmado_({ caller_id: J, pedido: 'Mándale a la huésped del 1104 que el check-in es a las 3 de la tarde y el código le llega en la mañana' });
  ok(d.ok && d.duplicado && cola().length === 1, 'freno de duplicado: el mismo envío en 10 min no se encola otra vez');
  ok(/ya va en camino/i.test(d.resultado) && /nunca «enviado» ni «listo»/.test(d.resultado), 'y Alma dice «Ese ya va en camino», nunca «enviado»');
  const o = c.vozEnviarConfirmado_({ caller_id: J, pedido: 'A la huésped del 1104: hay parqueo en el sótano 2, lado izquierdo' });
  ok(o.ok && !o.duplicado && cola().length === 2, 'otro mensaje al mismo huésped sí sale');
  const r = c.vozEnviarConfirmado_({ caller_id: J, pedido: 'Otra vez: a la huésped del 1104, el check-in es a las 3 de la tarde y el código llega por la mañana' });
  ok(r.ok && !r.duplicado && cola().length === 3, 'con «otra vez» sale de nuevo');
  const g = c.vozEnviarConfirmado_({ caller_id: J, pedido: 'A Gabriel de Narama 633: el check-in es a las 3 de la tarde' });
  ok(!g.duplicado, 'el mismo texto a otra persona no es duplicado');
  ok(c.vozEnvioParecido_('A Jorge: ya voy', 'A Jorge: ya voy') === 0, 'pedidos muy cortos (menos de 3 palabras en común) no se frenan por parecido');
  const t1 = 'el check-in es a las 3 de la tarde y el código llega por la mañana';
  ok(c.vozEnvioParecido_('A Gabriel: ' + t1, 'A Santiago: ' + t1) === 0, 'el mismo texto largo a otra persona (otro nombre) no se frena');
  ok(c.vozEnvioParecido_('A la huésped del 1104: ' + t1, 'A la huésped del 1106: ' + t1) === 0, 'ni a otro apartamento');
}
{
  /* Guardia de envíos en la llamada (envioconfirma.js): sin el sí de Juan en la transcripción no se encola nada, y el sí
     siguiente sí sale (el intento frenado no cuenta como duplicado). */
  const c = caja(), J = '50255550000', cola = () => JSON.parse(c.props.VOZ_SEC_COLA || '[]'), P = 'A la huésped del 1104: el check-in es a las 3 de la tarde';
  c.envioLlamadaLeer_ = () => [{ role: 'agent', message: 'Borrador listo. ¿Lo envío?' }, { role: 'user', message: '¿Qué pasó con el mensaje de la huésped?' }];
  const no = c.vozEnviarConfirmado_({ caller_id: J, conv_id: 'conv_x', pedido: P });
  ok(no.ok === false && no.sin_si && /falta el sí de Juan/.test(no.error) && cola().length === 0 && c.triggers.length === 0, 'una pregunta de Juan: no se encola nada y la voz oye «no se envió: falta el sí de Juan»');
  c.envioLlamadaLeer_ = () => null;
  ok(c.vozEnviarConfirmado_({ caller_id: J, conv_id: 'conv_x', pedido: P }).ok === false && cola().length === 0 && !c.props.VOZ_ALCOLGAR, 'sin poder leer la llamada (404, sin llave): no se encola nada ni espera al colgar (falla cerrado)');
  c.envioLlamadaLeer_ = () => [{ role: 'agent', message: 'Hola, Juan.' }];
  const tarde = c.vozEnviarConfirmado_({ caller_id: J, conv_id: 'conv_x', pedido: P });
  ok(tarde.al_colgar && !tarde.en_camino && /en cuanto colguemos/.test(tarde.resultado) && cola().length === 0 && JSON.parse(c.props.VOZ_ALCOLGAR).length === 1, 'la llamada se leyó pero todavía sin sus palabras: no se encola nada; queda para al colgar (29-nov, Juan «A»)');
  ok(c.vozEnviarConfirmado_({ caller_id: J, pedido: P }).ok === false && cola().length === 0, 'sin conversación: no se encola nada (falla cerrado)');
  c.props.VOZ_ALCOLGAR = '[]';
  c.envioLlamadaLeer_ = () => [{ role: 'agent', message: '¿Lo envío?' }, { role: 'user', message: 'Sí, envíalo' }];
  const si = c.vozEnviarConfirmado_({ caller_id: J, conv_id: 'conv_x', pedido: P });
  ok(si.ok && si.en_camino && !si.duplicado && cola().length === 1, 'con su sí, el mismo envío sale (el intento frenado no era duplicado)');
}
process.exit(fallo);
