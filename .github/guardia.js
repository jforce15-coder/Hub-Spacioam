/* Prueba de la guardia del «me encargo» (apps-script/guardia.js y su enganche en voz.js, #879) con dobles: sin internet, sin
   Google y sin IA. Repite lo que pasó el 19-nov: Juan dictó unos 3 min para el manifiesto y pidió buscar un anuncio; la voz
   dijo cuatro veces «Me encargo / Voy a buscar ese anuncio… y te mando opciones» y nunca llamó a su sistema.
   Revisa:
   1. esa llamada (sin ninguna secretaria) → se pide en segundo plano con las palabras de Juan, TODAS y tal cual (no el
      resumen de la voz), y le llega a Pendientes «Esto no había salido…, ya lo mandé» con su dictado;
   2. con la secretaria llamada y con resultado en ese tramo → nada (ni pedido ni aviso);
   3. la secretaria contestó con error (ok: false) → cuenta como no pedido;
   4. lo que ya salió antes por la secretaria no se repite: solo van las palabras de después;
   5. frases de espera («Déjame revisar…») y una charla sin compromisos → nada; sin administrador → nada;
   6. si no se pudo encolar → el aviso pide su atención y trae sus palabras;
   8. (parte 2, 19-nov 20:29) «Listo, se lo paso a Claudio» sin secretaria y después una secretaria de OTRO tema → sí se
      pide, solo con las palabras de ese turno (lo del otro tema ya salió); si Juan solo asiente («ok») el tramo sigue
      abierto, y una secretaria más tarde con sus palabras lo respalda;
   9. (guardia 20-nov-2026) en una Guía de camino (guiar_camino) «Sigue guiándome», «dónde queda», «te aviso» no cuentan:
      la cumple la app; otro tema en la misma llamada sí se revisa;
   11. (29-nov) el «me encargo» repetido tras «Sí, porfa.» y turnos «...» queda respaldado por el primero; uno nuevo no;
   14. (11-dic, #1543) «Te lo paso» con hablar_con_claudio o pasar_a_maricarmen que corrió sin error → respaldado (lo
      cumple la app); con error o sin la herramienta, se sigue revisando;
   15. (13-dic, #1543 parte 2) tras el resultado de la secretaria y «¿Necesitas algo más?», «No, solo eso.» + «me encargo»
      → respaldado; con un pedido dentro, se sigue revisando;
   7. vozPostCall_ llama a la guardia con un administrador, y un pedido largo pasa completo por la caché (vozSecEncolar_ →
      vozSecProcesar_).
   node .github/guardia.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const CANDADO_ = fs.readFileSync(path.join(DIR, 'candado.js'), 'utf8') + '\n';   // el candado único (apps-script/candado.js)
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const ADM = { email: 'juan@prueba', nombre: 'Juan Prueba', tels: ['50255550100'], principal: true };
function caja(o) {
  o = o || {};
  const cola = [], pend = [];
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date,
    vozSecEncolar_: (tel, pedido, conf, envio, juan) => { if (o.encolarFalla) throw new Error('sin cola'); cola.push({ tel, pedido, conf, juan }); return { ok: true, en_proceso: true }; },
    pendAvisar_: (adm, t, x) => { pend.push({ t, x }); return true; }
  };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx);
  vm.runInContext(CANDADO_ + leer('guardia.js'), ctx, { filename: 'guardia.js' });
  if (!o.sinJuez) { vm.runInContext(leer('enviodirecto.js'), ctx, { filename: 'enviodirecto.js' }); vm.runInContext(leer('envioconfirma.js'), ctx, { filename: 'envioconfirma.js' }); }   // el juez de envíos
  if (o.leer) ctx.envioLlamadaLeer_ = o.leer;
  return { X: ctx, cola, pend };
}
const U = (s, m) => ({ role: 'user', time_in_call_secs: s, message: m });
const A = (s, m, extra) => Object.assign({ role: 'agent', time_in_call_secs: s, message: m }, extra || {});
const SEC = (ok, extra) => ({ tool_results: [{ tool_name: 'secretaria', is_error: false, result_value: JSON.stringify(Object.assign({ ok, resultado: ok ? 'Recibido.' : undefined, error: ok ? undefined : 'NO SE HIZO NADA' }, extra || {})) }] });

/* El dictado de prueba (inventado; largo como el de 79 s del 19-nov). */
const DICTADO = 'Para el manifiesto: creemos que cada casa cuenta una historia y que quien llega debe sentirse esperado. '.repeat(30).trim();
const LLAMADA = [
  A(0, '¡Hola Juan! ¿En qué te ayudo?'),
  U(5, 'Alma, te voy a dictar el texto del manifiesto, apúntalo completo.'),
  A(12, 'Claro, dime.'),
  U(20, DICTADO),
  A(94, 'Me encargo, lo guardo completo para el manifiesto.'),
  U(110, 'Y busca el anuncio Think Different de Apple para usarlo de referencia.'),
  A(274, 'Voy a buscar ese anuncio y te mando opciones.'),
  A(287, 'Voy a buscar ese anuncio y te mando opciones.'),
  U(300, 'Perfecto, gracias.'),
  A(309, 'Me encargo.'),
  A(329, 'Me encargo, te aviso.')
];

/* 1 · La llamada del 19-nov */
{ const { X, cola, pend } = caja();
  ok(X.guardiaAlColgar_(ADM, '50255550100', LLAMADA, 'conv_prueba1') === true, 'la llamada del 19-nov (cuatro «me encargo», ninguna secretaria) → se pide');
  ok(cola.length === 1 && cola[0].tel === '50255550100' && cola[0].conf === false, 'un solo pedido en segundo plano, al número de Juan');
  const p = (cola[0] || {}).pedido || '';
  ok(p.indexOf(DICTADO) >= 0 && /Think Different/.test(p) && /apúntalo completo/.test(p), 'el pedido lleva TODAS sus palabras, tal cual (el dictado completo y el anuncio)');
  ok(!/Voy a buscar ese anuncio y te mando opciones\.\n/.test(p) && p.split('Me encargo').length <= 2, 'el pedido no usa lo que dijo la voz como si fueran sus palabras');
  ok(pend.length === 1 && /^Esto no había salido de la llamada/.test(pend[0].t) && /Ya lo mandé/.test(pend[0].t) && pend[0].t.indexOf(DICTADO) >= 0, 'a Pendientes: «Esto no había salido…, ya lo mandé» con su dictado');
  ok(pend[0] && pend[0].x.tipo === 'aviso' && /conv_prueba1/.test(pend[0].x.pedido), 'el aviso es informativo y dice de qué llamada');
}

/* 2 · Con la secretaria llamada y con resultado en ese tramo: nada */
{ const { X, cola, pend } = caja();
  const t = [U(5, 'Busca el anuncio Think Different de Apple.'), A(8, '', SEC(true)), A(10, 'Listo, me encargo y te mando opciones.')];
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c2') === false && !cola.length && !pend.length, 'con la secretaria y su resultado → nada');
  const t2 = [U(5, 'Busca el anuncio.'), A(8, 'Me encargo.'), A(9, '', SEC(true))];
  ok(caja().X.guardiaSinPedir_(t2) === null, '«me encargo» dicho justo antes de que vuelva la secretaria (mismo tramo) → respaldado');
  const t3 = [U(5, 'Busca el anuncio.'), A(8, '', { tool_results: [{ tool_name: 'enviar_confirmado', result_value: '{"ok":true,"en_camino":true}' }] }), A(9, 'Lo estoy enviando, te aviso.')];
  ok(caja().X.guardiaSinPedir_(t3) === null, 'enviar_confirmado con resultado también respalda');
}

/* 3 · La secretaria contestó con error: no quedó pedido */
{ const { X, cola } = caja();
  const t = [U(5, 'Busca el anuncio Think Different.'), A(8, '', SEC(false)), A(10, 'Me encargo.')];
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c3') === true && cola.length === 1, 'la secretaria con ok:false no respalda → se pide');
  const t2 = [U(5, 'Busca el anuncio.'), A(8, '', { tool_results: [{ tool_name: 'lookup_reservation', result_value: '{"ok":true}' }] }), A(10, 'Me encargo.')];
  ok(caja().X.guardiaSinPedir_(t2) !== null, 'otra herramienta (buscar una reserva) no cuenta como pedirlo');
}

/* 3b · Se oyó cortado o con otra voz (vozid.js): Alma ya dijo que no se hizo; al colgar no se vuelve a pedir. Decisión 151 (docs/decisiones/151-voice-id-solo-para-lo-que-actua.md) */
{ const FR = v => ({ tool_calls: [{ request_id: 'f1', tool_name: 'enviar_confirmado', params_as_json: '{"pedido":"Mándale a Pedro el horario de la piscina"}' }], tool_results: [{ request_id: 'f1', tool_name: 'enviar_confirmado', result_value: JSON.stringify({ ok: false, voz_id: v, error: 'NO SE HIZO' }) }] });
  for (const v of ['cortada', 'otra']) {
    const t = [U(5, 'Mándale a Pedro el horario de la piscina.'), A(8, 'Me encargo de mandárselo.'), A(9, '', FR(v)), A(10, 'Todavía no lo envié. ¿Me lo repites?'), U(14, 'Déjalo, luego hablamos.')];
    const c = caja(); ok(c.X.guardiaAlColgar_(ADM, '50255550100', t, 'f') === false && !c.cola.length, 'lo que Voice ID frenó (' + v + ') no se vuelve a pedir al colgar');
  }
  const f3 = FR('cortada'), t3 = [U(5, 'Dile a Ana que ya vamos.'), A(8, 'Me encargo.', { tool_calls: f3.tool_calls }), U(9, 'Qué bonito está el día hoy.'), A(10, '', { tool_results: f3.tool_results }), U(14, 'Déjalo.')];
  const c3 = caja(); ok(c3.X.guardiaAlColgar_(ADM, '50255550100', t3, 'f3') === false && !c3.cola.length, 'tampoco si Juan habló antes de que volviera el resultado');
  const t2 = [U(5, 'Mándale a Pedro el horario de la piscina.'), A(8, 'Me encargo de mandárselo.'), A(9, '', FR('cortada')), A(10, '¿Me lo repites?'), U(14, 'Que le mandes a Pedro el horario de la piscina.'), A(16, 'Me encargo de mandárselo.')];
  const c2 = caja(); ok(c2.X.guardiaAlColgar_(ADM, '50255550100', t2, 'f2') === true && c2.cola.length === 1 && /Que le mandes a Pedro/.test(c2.cola[0].pedido), 'si lo repitió y Alma no lo pidió, sí se pide');
}

/* 4 · Lo que ya salió no se repite */
{ const { X } = caja();
  const t = [U(5, 'Mándale a recepción que llego tarde.'), A(8, '', SEC(true)), A(9, 'Listo, quedó.'), U(20, 'Y busca el anuncio Think Different.'), A(25, 'Voy a buscar ese anuncio y te mando opciones.')];
  const g = X.guardiaSinPedir_(t);
  ok(g && /Think Different/.test(g.palabras) && !/recepción/.test(g.palabras), 'solo van las palabras de después de lo que ya salió');
  ok(g && g.dichos.length === 1 && g.dichos[0].seg === 25, 'cuenta el compromiso y su segundo');
}

/* 5 · Frases de espera, charla y sin administrador */
{ const { X, cola, pend } = caja();
  ok(X.guardiaSinPedir_([U(5, '¿Cuántas llegadas hay hoy?'), A(6, 'Déjame revisar…'), A(7, 'Dame un segundo.')]) === null, 'frases de espera («Déjame revisar…») → nada');
  ok(X.guardiaSinPedir_([U(5, 'Hola Alma, ¿cómo estás?'), A(6, '¡Muy bien! ¿Y tú?'), U(8, 'Bien, gracias, adiós.'), A(9, 'Que te vaya bien.')]) === null, 'charla sin compromisos → nada');
  ok(X.guardiaAlColgar_(null, '50255550100', LLAMADA, 'c5') === false && X.guardiaAlColgar_(ADM, '', LLAMADA, 'c5') === false && !cola.length && !pend.length, 'sin administrador o sin número → nada');
  ok(X.guardiaSinPedir_([A(0, 'Hola, me encargo de todo.')]) === null, 'sin nada dicho por Juan no hay pedido que mandar');
}

/* 6 · No se pudo encolar */
{ const { X, pend } = caja({ encolarFalla: true });
  ok(X.guardiaAlColgar_(ADM, '50255550100', LLAMADA, 'c6') === false && pend.length === 1 && pend[0].x.tipo === 'atencion' && /Tampoco pude mandarlo/.test(pend[0].t) && pend[0].t.indexOf(DICTADO) >= 0, 'sin cola → aviso de atención con sus palabras para pedirlo otra vez');
}

/* 8 · Parte 2: el respaldo es por tema (llamada del 19-nov 20:29) */
{ const SECP = (ok, args) => ({ tool_calls: [{ request_id: 'r' + args.length, tool_name: 'secretaria', params_as_json: JSON.stringify({ pedido: args }) }], tool_results: [{ request_id: 'r' + args.length, tool_name: 'secretaria', is_error: false, result_value: JSON.stringify({ ok }) }] });
  const GROW = 'Oye, ese problema de la app de Grow que no carga las fotos, necesito que se lo pases a Claudio.';
  const t = [A(0, '¡Hola Juan!'), U(6, GROW), A(11, 'Listo, se lo paso a Claudio para que lo revise.'),
    U(40, 'Otra cosa: el candado de Narama 1012 no abre, el código no funciona.'), U(70, 'Pide que lo revisen hoy.'),
    A(82, '', SECP(true, 'El candado de Narama 1012 no abre, el código no funciona; que lo revisen hoy.')), A(95, 'Listo, ya quedó pedido lo del candado.')];
  const { X, cola } = caja();
  const g = X.guardiaSinPedir_(t);
  ok(g && g.dichos.length === 1 && g.dichos[0].seg === 11, 'una secretaria de OTRO tema más tarde no respalda «se lo paso a Claudio» (dichos=1, seg 11)');
  ok(g && g.palabras === GROW, 'van solo las palabras del seg 6 (lo del candado ya salió y no se repite)');
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'conv_grow') === true && cola.length === 1 && cola[0].pedido.indexOf(GROW) >= 0 && !/Narama/.test(cola[0].pedido), 'al colgar se pide lo de Grow, sin lo del candado');
  const t2 = [U(6, GROW), A(11, 'Listo, se lo paso a Claudio.'), U(14, 'Ok, gracias.'), A(16, '', SECP(true, 'Para Claudio: la app de Grow no carga las fotos.'))];
  ok(X.guardiaSinPedir_(t2) === null, 'si Juan solo asiente («Ok, gracias») y la secretaria vuelve después, sigue en su tramo → respaldado');
  const t3 = [U(6, GROW), A(11, 'Listo, se lo paso a Claudio.'), U(30, '¿Cuántas llegadas hay hoy?'), A(35, 'Hoy hay tres llegadas.'), A(50, '', SECP(true, 'Claudio: revisa por qué la app de Grow no carga las fotos.'))];
  ok(X.guardiaSinPedir_(t3) === null, 'si lo pidió más tarde con sus palabras (Grow, fotos) → respaldado');
  const t4 = [U(6, GROW), A(11, 'Listo, se lo paso a Claudio.'), U(30, 'Y el candado.'), A(50, '', SECP(false, 'Claudio: la app de Grow no carga las fotos.'))];
  ok(X.guardiaSinPedir_(t4) !== null, 'si esa secretaria volvió con error → no respalda');
}

/* 9 · Guardia 20-nov-2026: la Guía de camino la cumple la app (guiar_camino), no la secretaria */
{ const GUIA = (extra) => Object.assign({ tool_calls: [{ request_id: 'g1', tool_name: 'guiar_camino', params_as_json: '{"destino":"Parque Central"}' }], tool_results: [{ request_id: 'g1', tool_name: 'guiar_camino', result_value: '{"ok":true,"primer_paso":"Sal a la 5a Avenida"}' }] }, extra || {});
  const t = [U(3, '¿Cómo llego al Parque Central?'), A(6, '', GUIA()), A(8, 'Te llevo caminando, son 12 minutos. Sal a la 5a Avenida y yo te aviso dónde cruzar.'),
    U(200, 'Sigue guiándome, ¿dónde queda la tienda?'), A(204, 'Sigue recto media cuadra; en la esquina te aviso.'), U(260, 'Ok.'), A(262, 'Voy a buscar la siguiente referencia y te aviso.')];
  const { X, cola, pend } = caja();
  ok(X.guardiaSinPedir_(t) === null && X.guardiaAlColgar_(ADM, '50255550100', t, 'c9') === false && !cola.length && !pend.length, 'Guía de camino («Sigue guiándome», «dónde queda», «te aviso») → nada: la cumple la app');
  const t2 = t.concat([U(300, 'Y mándale a recepción el reporte de limpieza.'), A(303, 'Te mando el reporte en un rato.')]);
  const g2 = X.guardiaSinPedir_(t2);
  ok(g2 && g2.dichos.length === 1 && g2.dichos[0].seg === 303 && /reporte de limpieza/.test(g2.palabras), 'en la misma llamada, un compromiso de otro tema sí se revisa');
  const t3 = [U(3, 'Sigue guiándome, ¿dónde queda la tienda?'), A(6, 'Sigue recto, yo te aviso.')];
  ok(X.guardiaSinPedir_(t3) !== null, 'sin guiar_camino en la llamada, la guardia sigue igual');
  const t4 = [U(3, '¿Cómo llego al Parque Central?'), A(6, '', GUIA()), U(50, 'Pásame la ruta del día de Sucely.'), A(54, 'Te la mando ahorita.')];
  ok(X.guardiaSinPedir_(t4) !== null, '«la ruta del día» (la del equipo) no es la guía: se revisa');
}

/* 7 · El enganche en voz.js */
{ const VOZ = leer('voz.js');
  const pc = (/\nfunction vozPostCall_\([^)]*\) \{[\s\S]*?\n\}/.exec(VOZ) || [''])[0];
  ok(/if \(admC\) \{ try \{ guardiaAlColgar_\(admC, tel, d\.transcript, convEL\)/.test(pc), 'vozPostCall_ corre la guardia con un administrador');
  const enc = (/\nfunction vozSecEncolar_\([^)]*\) \{[\s\S]*?\n\}/.exec(VOZ) || [''])[0], pro = (/\nfunction vozSecProcesar_\([^)]*\) \{[\s\S]*?\n\}/.exec(VOZ) || [''])[0] + '\n' + (/\nfunction vozSecDeVoz_\([^\n]*/.exec(VOZ) || [''])[0] + '\n' + (/\nvar VOZ_SEC_WA_RX_[\s\S]*?\nfunction vozSecParaMiWhatsApp_[\s\S]*?\n\}/.exec(VOZ) || [''])[0];
  /* Encolar y procesar un pedido largo con dobles: la propiedad lleva 3000 caracteres y la caché el pedido completo. */
  const props = {}, cache = {}, hechos = [];
  const ctx = { console: { log() {}, error() {} }, JSON, Math, String, Number, Object, Array, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = String(v); } }) },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ after: () => ({ create() {} }) }) }) },
    vozColaLock_: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }), adminPorTel_: () => ADM, orbitaEmpieza_: () => '', vozTrabajando_() {},
    opFilas_: () => [], opGuardar_: () => ({ id: 1 }), opAgente_: (adm, pedido) => { hechos.push(pedido); return { respuesta: 'ok', hechas: [] }; },
    chatTurnoCerrar_: () => ({}), orbitaTermina_() {}, vozEnvioFallo_() {}, vozSecAvisar_() {}, AGENTE_CONF_: false, ORBITA_ACTUAL_: null,
    envioFondoPoner_: () => true, envioFondoCerrar_: r => r, spSalida_() {} };
  ctx.celdaSegura_ = x => x; vm.createContext(ctx); vm.runInContext(CANDADO_ + enc + pro, ctx);
  const largo = 'Pedido de una llamada: ' + DICTADO + DICTADO;
  ctx.vozSecEncolar_('50255550100', largo, false);
  const enCola = JSON.parse(props.VOZ_SEC_COLA || '[]');
  ok(largo.length > 3000 && enCola.length === 1 && enCola[0].pedido.length === 3000 && enCola[0].largo && cache[enCola[0].largo] === largo, 'un pedido largo: 3000 en la cola y completo en la caché');
  enCola[0].t -= 60000; props.VOZ_SEC_COLA = JSON.stringify(enCola);
  ctx.vozSecProcesar_();
  ok(hechos.length === 1 && hechos[0] === largo, 'la secretaria recibe el pedido completo, no el recorte');
}

/* 10 · Guardia de envíos (25-nov-2026): lo que se pide al colgar sale a terceros solo con el sí de Juan justo antes del
   «me encargo» (el juez de envioconfirma.js sobre la transcripción); sin sí, va igual pero solo con borrador. */
{ const juezDe = t => { const { X } = caja(); const g = X.guardiaSinPedir_(t); return g ? X.guardiaJuez_(t, g) : null; };
  { const { X, cola, pend } = caja();
    ok(X.guardiaAlColgar_(ADM, '50255550100', LLAMADA, 'c10') === true && cola.length === 1, '10 · la llamada del 19-nov (un dictado, sin orden de enviar) se pide igual');
    const c0 = cola[0] || {};
    ok(!X.envioTurnoConfirma_(c0.juan).ok && /No le escribas a nadie/.test(c0.pedido) && /¿Lo envío\?/.test(c0.pedido), '10 · sin su sí: el pedido lleva sus palabras para el juez (no confirman) y «déjalo como borrador»');
    ok(pend.length === 1 && /no sale nada sin tu sí/.test(pend[0].t), '10 · su aviso dice que lo que haya que mandar queda como borrador');
  }
  { const { X, cola } = caja();
    const t = [U(3, 'Mándale a recepción de Brunelo que llego tarde.'), A(6, 'Me encargo, te aviso cuando salga.')];
    ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c10b') === true && cola[0].juan === 'Mándale a recepción de Brunelo que llego tarde.' && X.envioTurnoConfirma_(cola[0].juan).ok && !/No le escribas/.test(cola[0].pedido), '10 · la orden de enviar justo antes del «me encargo»: va con su sí');
  }
  ok(juezDe([A(1, 'Este es el borrador para Rosa. ¿Lo envío?'), U(4, 'Sí, mándalo'), A(6, 'Listo, me encargo.')]).ok, '10 · «Sí, mándalo» justo antes del «me encargo»: sí');
  ok(!juezDe([U(3, 'Busca el anuncio de Apple.'), A(5, 'Te mando opciones en un rato.'), U(8, 'Perfecto, gracias.'), A(10, 'Me encargo.')]).ok, '10 · «Perfecto, gracias» a un «te mando opciones» es asentir, no su sí a un envío');
  { const { X, cola } = caja(); X.guardiaAlColgar_(ADM, '50255550100', [U(3, 'Busca el anuncio de Apple.'), A(5, 'Ya está.'), U(8, 'Perfecto, gracias.'), A(10, 'Me encargo.')], 'c10p');
    ok(cola.length === 1 && cola[0].juan === '' && /No le escribas a nadie/.test(cola[0].pedido), '10 · y al encolar no viaja ese «Perfecto» (el juez de después lo tomaría por sí): vacío, no hay sí'); }
  ok(juezDe([A(1, 'Le escribo a Flor que ya está el pago, ¿se lo mando?'), U(4, 'Ok'), A(6, 'Me encargo.')]).ok, '10 · «Ok» a «¿se lo mando?»: sí');
  ok(!juezDe([U(3, '¿Le escribiste a Rosa?'), A(6, 'Todavía no, me encargo de escribirle.')]).ok, '10 · una pregunta de estado antes del «me encargo»: no hay sí (el caso del 25-nov)');
  /* La orden sigue viva (Juan, 6-dic-2026, entregable.js): una pregunta de Alma sin contestar no borra la orden; un «sí» suelto, sí. */
  ok(juezDe([U(3, 'Escríbele a Rosa que devuelva la tarjeta.'), A(5, '¿Le digo también lo del depósito?'), A(7, 'Me encargo.')]).ok, '10 · Juan dio la orden y Alma preguntó algo sin respuesta: la orden sigue viva');
  ok(!juezDe([U(3, 'Sí.'), A(5, '¿Le digo también lo del depósito?'), A(7, 'Me encargo.')]).ok, '10 · un «sí» suelto y una pregunta sin contestar: no hay sí');
  ok(juezDe([U(3, 'Hay que explicarle a Rosa que la ducha ya quedó.'), A(5, 'Te aviso en cuanto lo tenga.'), U(8, 'Vale. Hazlo así.'), A(9, 'Me encargo.')]).ok, '10 · la orden al principio, «Vale» sin «¿Lo envío?» antes: la orden sigue viva (6-dic)');
  ok(!juezDe([U(3, 'Hay que explicarle a Rosa que la ducha ya quedó.'), A(5, 'Te aviso.'), U(8, 'No, espera, mejor mañana.'), A(9, 'Me encargo.')]).ok, '10 · la orden y después «No, espera»: no hay sí');
  ok(!juezDe([U(3, 'Mándale a recepción que llego tarde.'), A(6, 'Me encargo.'), U(20, '¿Y lo de Rosa, le escribiste?'), A(24, 'Te lo mando en un rato.')]).ok, '10 · dos compromisos y uno sin sí: el grupo no sale (el sí de uno no vale para el otro)');
  { const { X, cola, pend } = caja({ leer: () => null });
    ok(X.guardiaAlColgar_(ADM, '50255550100', [], 'conv_x') === false && !cola.length && !pend.length, '10 · sin transcripción (ni en el aviso ni al pedirla): no se pide nada (falla cerrado)');
  }
  { let leida = ''; const { X, cola } = caja({ leer: c => { leida = c; return [U(3, 'Dile a Flor que ya está el pago.'), A(5, 'Me encargo.')]; } });
    ok(X.guardiaAlColgar_(ADM, '50255550100', null, 'conv_y') === true && leida === 'conv_y' && X.envioTurnoConfirma_(cola[0].juan).ok, '10 · si el aviso de ElevenLabs no trae la transcripción, se lee (envioLlamadaLeer_) y se juzga igual');
  }
  { const { X } = caja({ sinJuez: true }); const g = X.guardiaSinPedir_([U(3, 'Dile a Flor que ya está el pago.'), A(5, 'Me encargo.')]);
    ok(!X.guardiaJuez_([U(3, 'Dile a Flor que ya está el pago.'), A(5, 'Me encargo.')], g).ok, '10 · sin el juez de envíos cargado: no hay sí (falla cerrado)');
  }
  ok(/function guardiaJuez_/.test(leer('guardia.js')) && /hasta = tr\.slice\(0, g\.dichos\[k\]\.i\), j = envioJuzgarTr_\(hasta/.test(leer('guardia.js')), '10 · el juez lee la llamada hasta cada compromiso (envioJuzgarTr_, el mismo de enviar_confirmado)');
}

/* 11 · Guardia 29-nov-2026 (pc1795913257124): el «me encargo» repetido tras «Sí, porfa.» y turnos vacíos («...») no se
   vuelve a pedir ni avisa algo falso; un pedido NUEVO tras «Sí, porfa» a otra oferta sin secretaria se sigue pidiendo. */
{ const SECP = (args) => ({ tool_calls: [{ request_id: 'q1', tool_name: 'secretaria', params_as_json: JSON.stringify({ modo: 'segundo_plano', pedido: args }) }], tool_results: [{ request_id: 'q1', tool_name: 'secretaria', is_error: false, result_value: JSON.stringify({ ok: true, en_proceso: true }) }] });
  const t = [U(26, '¿Ya terminaron su formulario de limpieza?'), A(77, '¿Quieres que le escriba a las dos para que suban sus formularios?'),
    U(83, 'Sí, por favor.'), A(84, 'Voy a escribirles a las dos para que suban sus formularios.'),
    A(87, '', SECP('Escribirle a las dos para pedirles que suban sus formularios de limpieza de hoy.')),
    A(95, 'Me encargo de enviarles el mensaje a ambas y te cuento en cuanto respondan.'), U(106, '...'),
    A(107, '¿Quieres que te avise en cuanto reciba la confirmación?'), U(118, '...'), A(119, '¿Qu...'), U(119, 'Sí, porfa.'),
    A(120, 'Me encargo de enviarles el mensaje a ambas y te cuento en cuanto quede listo.'), U(131, '...'),
    A(132, '¿Quieres que te avise en cuanto reciba la confirmación?'), U(144, '...'), A(144, 'Me encargo de enviarles el mensaje a...')];
  const { X, cola, pend } = caja();
  ok(X.guardiaSinPedir_(t) === null, '11 · secretaria ok + «Me encargo de enviarles el mensaje a ambas» + «Sí, porfa.» + «...» + el mismo «me encargo» → respaldado (null)');
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c11') === false && !cola.length && !pend.length, '11 · al colgar: ni pedido doble ni aviso falso');
  ok(!X.guardiaEsJuan_(U(1, '...')) && !X.guardiaEsJuan_(U(1, '…')) && X.guardiaEsJuan_(U(1, 'Sí')), '11 · un turno sin letras («...») no es un turno de Juan');
  ok(X.GUARDIA_ASIENTE_RE_.test('Sí, porfa.') && X.GUARDIA_ASIENTE_RE_.test('Sí, por favor.') && !X.GUARDIA_ASIENTE_RE_.test('Sí, porfa, y busca el anuncio de Apple.'), '11 · «Sí, porfa» y «por favor» son asentir; con un pedido dentro, no');
  const t2 = t.concat([A(150, '¿Quieres que te busque el anuncio de Apple para el manifiesto?'), U(152, 'Sí, porfa.'), A(154, 'Me encargo de buscar el anuncio de Apple y te mando opciones.')]);
  const g2 = X.guardiaSinPedir_(t2);
  ok(g2 && g2.dichos.length === 1 && g2.dichos[0].seg === 154, '11 · un pedido NUEVO tras «Sí, porfa» a otra oferta, sin secretaria → se sigue pidiendo (solo ese)');
  const t3 = t.slice(0, 11).concat([U(125, 'Y además pídele a recepción las toallas.'), A(126, 'Me encargo de enviarles el mensaje a ambas.')]);
  ok(X.guardiaSinPedir_(t3) !== null, '11 · si entre los dos Juan dijo algo nuevo, el repetido no queda respaldado por el anterior');
  const t4 = [U(3, 'Busca el anuncio de Apple.'), A(6, 'Me encargo de buscar el anuncio y te cuento en cuanto lo tenga.'), U(8, 'Ok.'), A(10, 'Me encargo de enviarles el mensaje a ambas y te cuento en cuanto lo tenga.')];
  ok((X.guardiaSinPedir_(t4) || { dichos: [] }).dichos.length === 2, '11 · dos compromisos sin respaldo de temas distintos (solo comparten «encargo», «cuento») siguen sin respaldo');
}

/* ── 12. (9-dic) Lo ya pedido antes en la llamada y lo que no es un pedido. Decisión 026 (docs/decisiones/026-resuelto-dicho-por-juan.md)
   Juan pidió escribirle a Javier (la secretaria volvió ok); después «con lo de Maribel ya se resolvió», «De momento, sería solo
   eso» y «Lo de Javier lo tienes que mandar tú, no yo»; la voz: «lo envío ahora mismo… me encargo». Antes se volvía a pedir
   todo: segundo mensaje a Javier y avisos de Maribel. */
{ const SECP = (args) => ({ tool_calls: [{ request_id: 'j1', tool_name: 'secretaria', params_as_json: JSON.stringify({ modo: 'segundo_plano', pedido: args }) }], tool_results: [{ request_id: 'j1', tool_name: 'secretaria', is_error: false, result_value: JSON.stringify({ ok: true, en_proceso: true }) }] });
  const base = [U(7, 'Hay una solicitud de Javier que pregunta si puede hacer una reunión de cinco personas. Dile que el apartamento es para hospedaje y no para eventos.'),
    A(68, 'Claro, le escribo a Javier con esa respuesta.'), U(86, 'Mándaselo de una vez.'),
    A(96, '', SECP('Enviar de inmediato a Javier (Z2 - Prueba - 1010): El apartamento está diseñado para hospedaje y no para eventos.')),
    A(110, 'Lo dejé en tu chat para que salga de inmediato. ¿Seguimos con lo de Maribel?')];
  const t = base.concat([U(117, 'Este, con lo de Maribel ya se resolvió.'), A(126, 'Perfecto. ¿Algo más?'), U(131, 'De momento, sería solo eso.'),
    A(133, '¿Ves lo de Javier o seguimos con lo de Maribel?'), U(138, 'Lo de Javier lo tienes que mandar tú, no yo.'),
    A(141, 'Claro, lo envío ahora mismo. Ya quedó en segundo plano. Despreocúpate, me encargo.'), U(151, 'Gracias.')]);
  const { X, cola, pend } = caja();
  ok(X.guardiaSinPedir_(t) === null, '12 · «Lo de Javier lo tienes que mandar tú» con un pedido a Javier antes en la llamada → respaldado (null)');
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c12') === false && !cola.length && !pend.length, '12 · al colgar: ni segundo mensaje a Javier ni avisos');
  const t2 = base.concat([U(117, 'Este, con lo de Maribel ya se resolvió.'), U(131, 'De momento, sería solo eso.'),
    U(138, 'Y a Javier mándale también la dirección del parqueo y el código del portón.'), A(141, 'Claro, me encargo.')]);
  const g2 = X.guardiaSinPedir_(t2);
  ok(g2 && /parqueo/.test(g2.palabras), '12 · algo NUEVO para la misma persona (más de 2 palabras de tema) sí se pide');
  ok(g2 && !/Maribel|solo eso/.test(g2.palabras), '12 · «ya se resolvió» y «sería solo eso» no van en lo que se vuelve a pedir');
  ok(X.guardiaNoPide_('con lo de Maribel ya se resolvió') && X.guardiaNoPide_('De momento, sería solo eso.') && !X.guardiaNoPide_('Mándale el código a Maribel'), '12 · qué frases cierran y cuáles piden');
}

/* ── 13. (10-dic) Guardia, conv de las 11:27 UTC: la secretaria contestó (s97), Juan solo dijo «Está bien.» y Alma dijo
   «Me encargo… Listo, quedó pedido». Antes salía un rescate con «Está bien.» como si fuera el pedido. f) asentir no es pedir. */
{ const SECP = (args) => ({ tool_calls: [{ request_id: 'n1', tool_name: 'secretaria', params_as_json: JSON.stringify({ modo: 'segundo_plano', pedido: args }) }], tool_results: [{ request_id: 'n1', tool_name: 'secretaria', is_error: false, result_value: JSON.stringify({ ok: true, en_proceso: true }) }] });
  const t = [U(80, 'Revisa por qué se ve mal la pantalla de navegación'), A(90, '', SECP('Revisar la pantalla de navegación: se ve mal el diseño.')),
    U(100, 'Está bien.'), A(105, 'Me encargo de que lo revise y te aviso. Listo, quedó pedido.')];
  const { X, cola, pend } = caja();
  ok(X.guardiaSinPedir_(t) === null, '13 · resultado de la secretaria + «Está bien.» + «me encargo» → respaldado (null)');
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c13') === false && !cola.length && !pend.length, '13 · al colgar: ni rescate ni aviso');
  ok(X.GUARDIA_ASIENTE_RE_.test('Está bien.') && X.GUARDIA_ASIENTE_RE_.test('Eh, sí') && !X.GUARDIA_ASIENTE_RE_.test('Está bien, y mándale el código a recepción.'), '13 · «Está bien.» y «Eh, sí» son asentir; con un pedido dentro, no');
  const t2 = t.slice(0, 3).concat([U(102, 'Y pídele a recepción las toallas del 1010.'), A(105, 'Me encargo.')]);
  ok(X.guardiaSinPedir_(t2) !== null, '13 · si después del resultado Juan pidió algo nuevo, se sigue revisando');
}

/* ── 14. (11-dic, #1543) Pasar con Claudio: Juan dijo «pregúntale a Claudio», la voz usó hablar_con_claudio (ok) y dijo
   «Te lo paso». Antes, al colgar, llegaba «Pedido de una llamada que no había salido». g) el pase lo cumple la app. */
{ const PASE = (err, herr) => ({ tool_calls: [{ request_id: 'p1', tool_name: herr || 'hablar_con_claudio', params_as_json: JSON.stringify({ motivo: 'ubicar el taller' }) }], tool_results: [{ request_id: 'p1', tool_name: herr || 'hablar_con_claudio', is_error: !!err, result_value: err ? 'error' : 'Tool called successfully' }] });
  const ini = [A(0, '¡Hola Juan! ¿En qué te ayudo?'), U(4, 'Llévame al taller donde arreglan la batería del teléfono.'), A(9, '¿Cuál taller? No lo tengo guardado.'), U(14, 'Pregúntale a Claudio, él sabe dónde es.')];
  const t = ini.concat([A(17, 'Te lo paso.', PASE(false))]);
  const { X, cola, pend } = caja();
  ok(X.guardiaSinPedir_(t) === null, '14 · hablar_con_claudio con resultado ok + «Te lo paso.» → respaldado (null)');
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c14') === false && !cola.length && !pend.length, '14 · al colgar: ni pedido ni aviso «no había salido»');
  ok(X.guardiaSinPedir_(ini.concat([A(17, 'Te paso con Claudio.'), A(17, '', PASE(false))])) === null, '14 · la herramienta en otro mensaje del mismo tramo también respalda');
  ok(X.guardiaSinPedir_(ini.concat([A(17, 'Te paso con Claudio.', PASE(true))])) !== null, '14 · si el pase volvió con error, se sigue revisando');
  ok(X.guardiaSinPedir_(ini.concat([A(17, 'Te paso con Claudio.')])) !== null, '14 · sin la herramienta, «Te paso con Claudio» se sigue revisando');
  ok(X.guardiaSinPedir_(ini.concat([A(17, 'Te lo paso.', PASE(false, 'pasar_a_maricarmen'))])) === null, '14 · pasar_a_maricarmen ok también respalda');
}

/* ── 15. (13-dic, #1543 parte 2) La secretaria pidió escribirle a una huésped (ok), Alma preguntó «¿Necesitas algo más?»,
   Juan dijo «No, solo eso.» y Alma cerró con «Me encargo de que le llegue el mensaje… Te aviso». Antes, al colgar, salía
   «Pedido de una llamada que no había salido» con «No, solo eso.». e) cerrar no es pedir. */
{ const SECP = (args) => ({ tool_calls: [{ request_id: 'h1', tool_name: 'secretaria', params_as_json: JSON.stringify({ modo: 'segundo_plano', pedido: args }) }], tool_results: [{ request_id: 'h1', tool_name: 'secretaria', is_error: false, result_value: JSON.stringify({ ok: true, en_proceso: true }) }] });
  const ini = [A(0, '¡Hola Juan! ¿En qué te ayudo?'), U(5, 'Escríbele a la huésped del 1010 que el check-in es a las tres.'), A(12, 'Va, se lo pido.', SECP('Escribirle a la huésped del 1010: el check-in es a las tres.')), A(20, 'Listo, ya va el borrador. ¿Necesitas algo más?')];
  const t = ini.concat([U(26, 'No, solo eso.'), A(30, 'Me encargo de que le llegue el mensaje. Te aviso.')]);
  const { X, cola, pend } = caja();
  ok(X.guardiaSinPedir_(t) === null, '15 · resultado de la secretaria + «No, solo eso.» + «me encargo» → respaldado (null)');
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c15') === false && !cola.length && !pend.length, '15 · al colgar: ni segundo pedido ni aviso «no había salido»');
  ok(['No, solo eso.', 'Solo eso, gracias.', 'No, gracias, sólo eso.', 'Nada más.', 'No, nada más, gracias!'].every(f => X.guardiaNoPide_(f)), '15 · «No, solo eso», «Nada más» y sus variantes con «gracias» no son pedido');
  ok(!X.guardiaNoPide_('No, solo eso no: mándale también el código a recepción.') && !X.guardiaNoPide_('Nada más mándale el código a recepción.'), '15 · con un pedido dentro, sí cuenta');
  ok(X.guardiaSinPedir_(ini.concat([U(26, 'No, solo eso. Y pídele a recepción las toallas del 1010.'), A(30, 'Me encargo.')])) !== null, '15 · si junto al cierre pidió algo nuevo, se sigue revisando');
}

/* ── 16. (17-dic, #1802) ElevenLabs manda params_as_json con las letras con tilde escapadas («espa\u00f1ola»). Antes se partían
   en «espa» y «u00f1ola», la regla b (lo pidió más tarde) no veía el mismo tema y, al colgar, el pedido a Los 4 que sí había
   salido se volvía a pedir con «Pedido de una llamada que no había salido». Lo mismo con un nombre con tilde en la regla d. */
{ const ASCII = o => JSON.stringify(o).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));   // como lo manda ElevenLabs
  const SECX = (id, args) => ({ tool_calls: [{ request_id: id, tool_name: 'secretaria', params_as_json: ASCII({ modo: 'segundo_plano', pedido: args }) }], tool_results: [{ request_id: id, tool_name: 'secretaria', is_error: false, result_value: JSON.stringify({ ok: true, en_proceso: true }) }] });
  ok(/espa\\u00f1ola/.test(SECX('x', 'nacionalidad española').tool_calls[0].params_as_json), '16 · el doble trae la tilde escapada, igual que la llamada');
  const t = [A(0, '¡Hola Juan! ¿En qué te ayudo?'), U(5, 'Ponles a Los 4 lo de la nacionalidad española: que revisen el trámite y los requisitos.'),
    A(12, 'Me encargo de avisar a los Cuatro Fantásticos.'), U(20, 'Que empiecen por los requisitos, por favor.'),
    A(26, '', SECX('e1', 'Los 4: revisar lo de la nacionalidad española, el trámite y los requisitos; empezar por los requisitos.')),
    A(34, 'Listo, ya lo tienen. ¿Algo más?'), U(40, 'No, solo eso.')];
  const { X, cola, pend } = caja();
  ok(X.guardiaArgs_('{"pedido":"espa\\u00f1ola tr\\u00e1mite"}') === '{"pedido":"española trámite"}', '16 · guardiaArgs_ quita los escapes de las tildes');
  ok(X.guardiaArgs_('no es json espa\\u00f1ola') === 'no es json española' && X.guardiaArgs_('') === '', '16 · si no es JSON, quita los escapes igual y no se cae');
  ok(X.guardiaSinPedir_(t) === null, '16 · pedido a Los 4 con tildes escapadas, pedido más tarde → respaldado (null)');
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c16') === false && !cola.length && !pend.length, '16 · al colgar: ni segundo pedido a Los 4 ni aviso «no había salido»');
  const t2 = [A(0, '¡Hola Juan!'), U(5, 'Pídele a recepción que le avise a Martín del 1010 que la llave está lista.'),
    A(10, '', SECX('e2', 'Recepción: avisarle a Martín del 1010 que la llave está lista.')), A(16, 'Listo. ¿Algo más?'),
    U(22, 'Ah, y a Martín también.'), A(26, 'Me encargo.')];
  ok(X.guardiaSinPedir_(t2) === null, '16 · regla d: un nombre con tilde ya pedido (escapado) → respaldado');
}

/* 17 · Guardia 18-dic-2026 (#1941): prometer escuchar una reunión en vivo no se pide al colgar (ya pasó); se avisa que no se hizo */
{ const { X, cola, pend } = caja();
  const t = [A(0, 'Dime, Juan.'), U(3, 'Alma, toma nota de esta reunión, escucha en silencio y al final me haces un resumen.'),
    A(4, 'Copiado. Me pongo en modo conferencia y te aviso al terminar.'), U(12, 'Hola, ¿cómo están todos?'), A(13, 'Bien, gracias. Quedo en espera.')];
  ok(X.guardiaAlColgar_(ADM, '50255550100', t, 'c17') === false && !cola.length, '17 · prometió tomar notas de la reunión → no se pide en segundo plano');
  ok(pend.length === 1 && /^No tomé las notas de tu reunión/.test(pend[0].t) && /modo conferencia/.test(pend[0].t) && /Centro de mando/.test(pend[0].t) && pend[0].x.tipo === 'atencion', '17 · al Centro de mando: que NO se hizo y cómo hacerlo con el modo conferencia');
  const s = caja(); s.X.guardiaAlColgar_(ADM, '50255550100', [U(3, 'Estoy en una junta, apunta lo que digan.'), A(4, 'Copiado. Me pongo en modo conferencia.')], 'c17s');
  ok(!s.cola.length && s.pend.length === 1, '17 · «Me pongo en modo conferencia.» solo también cuenta como compromiso en vivo');
  for (const f of ['Anota que mañana compro leche.', 'Apunta que mañana tengo reunión con el banco a las 10.', 'Escúchame, agenda la junta con Lucky el martes.',
    'Toma nota: la clase de Sofía es el martes.', 'Manda las notas de la reunión de ayer a Pedro.', 'Hazme un resumen de esta llamada y mándalo a Lucky.',
    'Apunta al final de la lista comprar leche.', 'Mándame las notas de ventas al final del día.', 'Al terminar el mes mándame el resumen de gastos.',
    'Resume esta junta de ayer para Pedro.', 'Graba un recordatorio para cuando termine la clase.', 'Al final del día mándale las notas a Pedro.']) {
    const n = caja();
    ok(n.X.guardiaAlColgar_(ADM, '50255550100', [U(3, f), A(4, 'Me encargo, te aviso.')], 'c17n') === true && n.cola.length === 1 && !/No tomé/.test((n.pend[0] || {}).t || ''), '17 · «' + f + '» no es en vivo → se pide como siempre');
  }
  for (const v of ['Listo, te mando el resumen al final del día.', 'Va, anoto notas y te las paso.']) {
    const n = caja(); n.X.guardiaAlColgar_(ADM, '50255550100', [U(3, 'Mándame lo de ventas.'), A(4, v)], 'c17v');
    ok(n.cola.length === 1 && !n.pend.some(p => /^No tomé/.test(p.t)), '17 · la voz dijo «' + v + '» → no es en vivo, se pide');
  }
  const r = caja(); r.X.guardiaAlColgar_(ADM, '50255550100', [U(3, 'Estoy en una reunión, al final me das el resumen.'), A(4, 'Claro, te hago el resumen al terminar.')], 'c17r');
  ok(!r.cola.length && r.pend.length === 1, '17 · «te hago el resumen al terminar» (sin «me encargo») también cuenta como compromiso en vivo');
  const m = caja(), tm = [U(3, 'Mándale el PDF del contrato a Lucky.'), A(4, 'Me encargo.'), U(10, 'Y ahora estoy en una reunión: escucha en silencio y al final me das los acuerdos.'), A(11, 'Copiado, te aviso al terminar.')];
  ok(m.X.guardiaAlColgar_(ADM, '50255550100', tm, 'c17m') === true && m.cola.length === 1 && /contrato a Lucky/.test(m.cola[0].pedido) && !/escucha en silencio/.test(m.cola[0].pedido), '17 · con otro pedido en la llamada: lo otro se pide y lo de la reunión no');
  ok(m.pend.some(p => /^No tomé las notas/.test(p.t)), '17 · y llega el aviso de la reunión');
  const c = caja(); c.X.vozEsConferencia_ = () => true;
  c.X.guardiaAlColgar_(ADM, '50255550100', t, 'c17c');
  ok(!c.pend.some(p => /^No tomé las notas/.test(p.t)), '17 · llamada abierta desde el modo conferencia: las notas sí se toman, no se avisa que no');
  const n = caja(); n.X.confTomando_ = (e) => e === ADM.email;
  n.X.guardiaAlColgar_(ADM, '50255550100', t, 'c17n');
  ok(!n.pend.some(p => /^No tomé las notas/.test(p.t)), '17 · «toma notas de esta reunión» y la app las está tomando (specs/2026-12-27-notas-de-reunion): no se avisa que no');
}

/* Notas de una reunión (specs/2026-12-27-notas-de-reunion): sus revisiones completas viven aparte y corren con esta. */
if (require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'notas-reunion.js'), DIR], { stdio: 'inherit' }).status) fallo = 1;
if (require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'conf-audio-liviano.js'), DIR], { stdio: 'inherit' }).status) fallo = 1;   // la cola del audio de reuniones lee liviano

if (fallo) { console.log('::error::La guardia del «me encargo» no pasa (apps-script/guardia.js)'); process.exit(1); }
console.log('OK guardia del «me encargo»');
