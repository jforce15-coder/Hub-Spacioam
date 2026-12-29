/* A un socio siempre se le contesta (Juan, 8-dic-2026; apps-script/socioresponde.js). Con dobles, sin Google, IA ni
   WhatsApp. Decisión 017 (docs/decisiones/017-socios-siempre-respuesta.md). Revisa:
   1. el caso del 7-dic (con un ejemplo inventado): el socio pide subir precios, Alma contesta «eso lo reviso con Juan» sin
      que el router marque pedido → antes de salir ya hay un tema «espera: juan» y una tarjeta con la pregunta;
   2. la marca [[CONSULTA_JUAN: …]] del redactor sale del texto y su pregunta llega a la tarjeta; lo nuevo del mismo socio
      se suma a la tarjeta abierta (no se esconde ni se duplica);
   3. lo que Alma solo informa no abre tarjeta; nada de esto corre fuera de la ruta socio (huéspedes sin cambios);
   4. nunca sin respuesta: silencio del redactor → otro intento y, si no, frase fija; borrador retenido por el control de
      calidad → «lo consulto con Juan» y el borrador va a la pregunta;
   5. la vuelta: Juan responde la tarjeta → «espera: alma»; Alma le escribe al socio → tema y tarjeta cerrados; sin
      escribirle en 2 h → la tarjeta vuelve una vez;
   6. los caminos llaman a la única puerta (si alguien quita un enganche, falla aquí) y el camino viejo ya no existe;
   7. La lista (apps-script/lista.js; Juan, 8-dic-2026): la tarjeta del socio que espera a Juan va arriba de 40 promesas
      vencidas, es nivel 1 y no baja a las 24 h; cuando Juan la contesta, sale; la marca es el origen, no el texto; y la voz
      la dice como antes (sin «esto es urgente», sin avisos nuevos ni Urgencia).
   node .github/socios-respuesta.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const COD = leer('Código.js'), AGE = leer('agente.js'), PEN = leer('pendientes.js'), TEM = leer('temas.js'), SOC = leer('socioresponde.js');
const H = 3600000, T0 = Date.parse('2026-12-07T21:50:00Z');
const SOCIO = '50255550123', JUAN = { email: 'juan@ejemplo.com', nombre: 'Juan', principal: true };

function caja(o) {
  o = o || {};
  let ahora = T0;
  const props = {}, temas = [], tarjetas = [], avisos = [], redactor = (o.redactor || []).slice();
  const DateF = function (...a) { return a.length ? new Date(...a) : new Date(ahora); };
  DateF.now = () => ahora; DateF.parse = Date.parse; DateF.prototype = Date.prototype;
  const fin8 = x => String(x || '').replace(/\D/g, '').slice(-8);
  const ctx = {
    console: { log() {}, warn() {}, error: (...a) => { if (o.verErrores) console.log('  (error) ' + a.join(' ')); } }, JSON, Date: DateF, Math, String, Number, Object, Array, RegExp, isNaN,
    CFG: { WHATSAPP_JUAN: '50255550000' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    fin8_: fin8, normTel_: x => String(x || '').replace(/\D/g, ''), celdaSegura_: x => x, celdaTexto_: x => String(x == null ? '' : x),
    chatPrincipal_: () => JUAN,
    socioSeguro_: w => fin8(w) === fin8(SOCIO) ? { wa: SOCIO, nombre: 'Rosa', propiedad: 'Z9 - Prueba - 101' } : null,
    TEMA_MEMO_: null, TEMA_ACT_: null,
    temaApto_: a => String(a || '').replace(/^\s*z\s*\d+\s*-?\s*/i, '').replace(/\s*-\s*/g, ' ').trim(),
    temaFilas_: () => temas, temaLeer_: id => temas.find(t => t.id === id) || null,
    temaPorTel_: (tel, email, x) => { const l = temas.filter(t => t.estado === 'abierto' && (!x.tipo || t.tipo === x.tipo) && t.personas.some(p => fin8(p.t) === fin8(tel))); return l.length ? l[l.length - 1].id : ''; },
    temaCrear_: (adm, d) => { const t = Object.assign({ id: 'tm' + temas.length, estado: 'abierto', espera: '', hilo: [], personas: [], creado: ahora, actualizado: ahora, admin: adm.email }, d); temas.push(t); return t; },
    temaGuardar_: t => t, temaHilo_: t => t.hilo || [],
    temaHiloSumar_: (t, items) => { items.forEach(x => t.hilo.push({ d: x.d, t: String(x.t), ts: ahora })); },
    temaCerrar_: (t, res) => { if (!res) return { ok: false }; t.estado = 'cerrado'; t.resultado = res; t.espera = ''; return { ok: true }; },
    temaMarcarWA_: () => 1,
    pendFilas_: () => tarjetas.map((x, i) => Object.assign(x, { fila: i + 2 })),
    pendAvisar_: (adm, texto, x) => { tarjetas.push({ id: 'pd' + tarjetas.length, ts: ahora, email: adm.email, texto, detalle: texto, resumen: x.clasif.resumen, titulo: x.clasif.titulo, tipo: x.clasif.tipo, area: x.clasif.area, proyecto: x.clasif.proyecto, origen: x.origen, importancia: x.clasif.importancia, tema_id: x.tema, ret_id: '', estado: 'abierto', clasif: x.clasif }); return true; },
    PEND_CAB_: ['id', 'ts', 'email', 'tipo', 'area', 'proyecto', 'titulo', 'resumen', 'detalle', 'tarjeta', 'acciones', 'estado'],
    hojaPend_: () => ({ getRange: (fila, col) => ({ setValue: v => { const x = tarjetas[fila - 2]; x[ctx.PEND_CAB_[col - 1]] = v; } }) }),
    pendCerrarCon_: (x, estado, motivo) => { tarjetas[x.fila - 2].estado = estado; tarjetas[x.fila - 2].motivo = motivo; },
    pcSucio_() {}, notificar_: (a, b, c) => avisos.push(c),
    tituloCorto_: (t, n) => String(t).slice(0, n),
    redactar_: () => (redactor.length ? redactor.shift() : ''), verificar_: () => o.revisor || { ok: true, problema: '' },
    idiomaDe_: t => (/\b(the|thanks|please)\b/i.test(t) ? 'en' : 'es')
  };
  vm.createContext(ctx);
  vm.runInContext(leer('salidahuesped.js'), ctx, { filename: 'salidahuesped.js' });
  vm.runInContext(sacar(COD, 'textoEnviable_') + sacar(COD, 'revisado_'), ctx, { filename: 'Código.js (extracto)' });
  vm.runInContext(SOC, ctx, { filename: 'socioresponde.js' });
  return { X: ctx, temas, tarjetas, avisos, reloj: ms => { ahora += ms; } };
}
const turno = (x) => Object.assign({ ruta: 'socio', resId: 'wa:' + SOCIO, huesped: 'Rosa', texto: 'Quiero subir el precio de los apartamentos que tienen aire acondicionado.', consultaJuan: '', socioPedido: false }, x || {});

/* 1 · El caso del 7-dic: el router no marcó pedido y Alma dijo «lo reviso con Juan». */
{ const c = caja();
  const d = turno();
  const id = c.X.socioConsultaAsegurar_(d, 'Anotado también. Eso lo reviso con Juan junto con lo del mes pasado y te escribo por aquí.');
  const t = c.temas[0];
  ok(id && t && t.tipo === 'socio' && t.espera === 'juan' && t.apartamento === 'Prueba 101', '1 · «lo reviso con Juan» abre el tema del socio esperando a Juan');
  ok(c.tarjetas.length === 1 && c.tarjetas[0].tipo === 'atencion' && c.tarjetas[0].tema_id === id && /espera tu respuesta/.test(c.tarjetas[0].titulo), '1 · y una tarjeta «espera tu respuesta» en el Centro de mando, ligada al tema');
  ok(/aire acondicionado/.test(c.tarjetas[0].texto) && /Dime qué le respondo/.test(c.tarjetas[0].texto) && /consulto contigo/.test(c.tarjetas[0].texto), '1 · la tarjeta trae lo que escribió el socio, que ya se le avisó y qué necesita de Juan');
  ok(d.socioTema === id, '1 · el turno sabe que la tarjeta es la dueña de la promesa (no se crea otra Promesa al huésped)');
  ['Lo consulto con Juan y te confirmo.', 'Eso lo tiene que autorizar Juan; te escribo en cuanto me diga.', 'Juan tiene que autorizarlo.', 'Necesito el visto bueno de Juan.', 'I will check this with Juan.', 'Te confirmo en cuanto tenga el dato.']
    .forEach(f => ok(c.X.SOCIO_CONSULTA_RX_.test(f), '1 · reconoce «' + f + '»'));
  ['Tu estado de cuenta de noviembre ya está listo.', 'Juan confirmó el pago ayer.', 'Te aviso que el técnico llega mañana a las 10.', '¡Gracias por avisar!', 'El aire se revisa cada mes.']
    .forEach(f => ok(!c.X.SOCIO_CONSULTA_RX_.test(f), '1 · no confunde con información: «' + f + '»'));
}

/* 2 · La marca del redactor y lo que el socio agrega. */
{ const c = caja();
  const ex = c.X.socioConsultaExtraer_('Gracias, Rosa. Lo consulto con Juan y te escribo por aquí.\n[[CONSULTA_JUAN: ¿Subimos 10 % las noches de Prueba 101 y 102 con aire, desde enero?]]');
  ok(ex.texto === 'Gracias, Rosa. Lo consulto con Juan y te escribo por aquí.' && /Subimos 10 %/.test(ex.pregunta), '2 · la marca sale del texto del socio y queda la pregunta para Juan');
  c.X.socioConsultaAsegurar_(turno({ consultaJuan: ex.pregunta }), ex.texto);
  ok(/Mi pregunta: ¿Subimos 10 %/.test(c.tarjetas[0].texto) && /Subimos/.test(c.tarjetas[0].resumen), '2 · la pregunta clara llega a la tarjeta');
  c.X.socioConsultaAsegurar_(turno({ texto: 'Y también quiero cambiar la fecha de la limpieza profunda.', socioPedido: true }), 'Anotado, también lo veo con Juan.');
  ok(c.tarjetas.length === 1 && c.temas.length === 1 && /Después también escribió: «Y también quiero cambiar la fecha/.test(c.tarjetas[0].detalle) && /También:/.test(c.tarjetas[0].resumen), '2 · lo nuevo se suma a la tarjeta abierta (una sola tarjeta y un solo tema)');
  c.X.socioConsultaAsegurar_(turno({ texto: 'Y también quiero cambiar la fecha de la limpieza profunda.', socioPedido: true }), 'Lo veo con Juan.');
  ok((c.tarjetas[0].detalle.match(/limpieza profunda/g) || []).length === 1, '2 · el mismo mensaje otra vez (un reintento) no se repite en la tarjeta');
}

/* 3 · Lo informativo y lo que no es socio. */
{ const c = caja();
  ok(c.X.socioConsultaAsegurar_(turno({ texto: '¿Cuándo llega mi estado de cuenta?' }), 'Tu estado de cuenta sale el 5 de cada mes.') === '' && !c.tarjetas.length, '3 · lo que Alma sabe y solo informa no abre tarjeta');
  ok(c.X.socioConsultaAsegurar_(turno({ ruta: 'huesped', resId: 'HM123' }), 'Lo consulto con el equipo y te escribo.') === '' && !c.tarjetas.length, '3 · fuera de la ruta socio no hace nada (huéspedes sin cambios)');
  ok(c.X.socioConsultaAsegurar_(turno({ socioPedido: true }), 'Claro, déjame verlo.') !== '' && c.tarjetas.length === 1, '3 · un pedido del router (fechas, costos, cambios) siempre va a Juan aunque el texto no lo diga');
}

/* 4 · Nunca sin respuesta. */
{ const c = caja({ redactor: ['SIN_RESPUESTA'] });
  const ctx = turno({ texto: 'Gracias', ultimoGuestTexto: 'Gracias' });
  const r = c.X.socioNuncaSinRespuesta_(ctx, { texto: '', ok: true, silencio: true });
  ok(r.ok && !r.silencio && /^¡Gracias, Rosa!/.test(r.texto), '4 · silencio del redactor dos veces → sale una frase fija cálida (' + r.texto + ')');
  const c2 = caja({ redactor: ['¡Con gusto, Rosa! Cualquier cosa, aquí estoy.'] });
  const r2 = c2.X.socioNuncaSinRespuesta_(turno({ texto: 'Gracias' }), { texto: '', ok: true, silencio: true });
  ok(r2.ok && /Con gusto/.test(r2.texto), '4 · si el segundo intento escribe algo, sale eso');
  const cr = caja({ redactor: ['Sí, Rosa, ya quedó aprobado.'], revisor: { ok: false, sinRevision: true, problema: 'el revisor no contestó' } }), ctxr = turno({ texto: 'Gracias' });
  const rr = cr.X.socioNuncaSinRespuesta_(ctxr, { texto: '', ok: true, silencio: true });
  ok(/Lo consulto con Juan/.test(rr.texto) && /ya quedó aprobado/.test(ctxr.consultaJuan), '4 · si ese segundo intento no pasa la revisión (o el revisor no contesta), sale la frase fija y el borrador va a Juan (Decisión 177)');
  const c3 = caja();
  const ctx3 = turno();
  const r3 = c3.X.socioNuncaSinRespuesta_(ctx3, { texto: 'Claro, subimos el precio a partir de mañana.', ok: false, problema: 'confirma un cambio de precio' });
  ok(r3.ok && /Lo consulto con Juan y te escribo por aquí/.test(r3.texto) && /confirma un cambio de precio/.test(ctx3.consultaJuan) && /subimos el precio/.test(ctx3.consultaJuan), '4 · borrador retenido → «lo consulto con Juan» y el borrador va en la pregunta para Juan');
  c3.X.socioConsultaAsegurar_(ctx3, r3.texto);
  ok(c3.tarjetas.length === 1 && /no pasó el control de calidad/.test(c3.tarjetas[0].texto), '4 · y la tarjeta lo trae');
  const r4 = c3.X.socioNuncaSinRespuesta_(turno(), { texto: 'Hola, Rosa. Tu reporte sale el 5.', ok: true });
  ok(r4.texto === 'Hola, Rosa. Tu reporte sale el 5.', '4 · una respuesta buena sale tal cual');
}

/* 5 · La vuelta con la respuesta de Juan. */
{ const c = caja();
  const id = c.X.socioConsultaAsegurar_(turno(), 'Eso lo reviso con Juan.');
  ok(c.X.socioJuanRespondio_(id, 'Sí, súbelo 10 % desde enero.') && c.temas[0].espera === 'alma' && c.temas[0].hilo.some(h => h.d === 'juan'), '5 · Juan responde la tarjeta → el tema espera que Alma le conteste al socio');
  ok(c.X.socioRespuestaEntregada_('+502 5555 0999', 'Hola') === 0 && c.temas[0].estado === 'abierto', '5 · escribirle a otra persona no cierra nada');
  ok(c.X.socioRespuestaEntregada_(SOCIO, 'Rosa, Juan dice que sí: subimos 10 % desde enero.') === 1 && c.temas[0].estado === 'cerrado' && /subimos 10 %/.test(c.temas[0].resultado), '5 · Alma le escribe al socio → el tema se cierra con lo que se le dijo');
  ok(c.tarjetas.every(x => x.estado === 'resuelto'), '5 · y su tarjeta también');
  /* Sin escribirle en 2 h: la tarjeta vuelve una vez. */
  const c2 = caja();
  const id2 = c2.X.socioConsultaAsegurar_(turno(), 'Lo consulto con Juan.');
  c2.tarjetas[0].estado = 'resuelto';   // pendResponder_ la cierra al responder
  c2.X.socioJuanRespondio_(id2, 'Dile que lo vemos en enero.');
  c2.reloj(1 * H); ok(c2.X.socioDeudasRevisar_() === 0, '5 · antes de 2 h no molesta');
  c2.reloj(1.5 * H); ok(c2.X.socioDeudasRevisar_() === 1 && c2.tarjetas.length === 2 && /Falta contestarle/.test(c2.tarjetas[1].titulo) && /lo vemos en enero/.test(c2.tarjetas[1].texto) && c2.temas[0].espera === 'juan', '5 · a las 2 h sin escribirle, la tarjeta vuelve con lo que dijo Juan');
  c2.reloj(1 * H); ok(c2.X.socioDeudasRevisar_() === 0 && c2.tarjetas.length === 2, '5 · una sola vez (el tema vuelve a esperar a Juan)');
  /* Alma le preguntó a Juan «¿se lo mando así?» y él no contestó: también vuelve. Sin respuesta de Juan, no. */
  const c4 = caja();
  const id4 = c4.X.socioConsultaAsegurar_(turno(), 'Lo consulto con Juan.');
  c4.X.socioJuanRespondio_(id4, 'Dile que sí.'); c4.temas[0].espera = 'respuesta';
  c4.reloj(2.5 * H); ok(c4.X.socioDeudasRevisar_() === 1, '5 · Juan respondió, Alma le preguntó algo más y nadie siguió: la tarjeta vuelve');
  const c5 = caja();
  c5.X.socioConsultaAsegurar_(turno(), 'Lo consulto con Juan.'); c5.temas[0].espera = 'respuesta';
  c5.reloj(2.5 * H); ok(c5.X.socioDeudasRevisar_() === 0, '5 · sin respuesta de Juan no hay deuda (su tarjeta sigue abierta)');
  /* Juan contestó por el chat (sin la tarjeta): el turno es del tema del socio. */
  const c3 = caja();
  const id3 = c3.X.socioConsultaAsegurar_(turno(), 'Lo consulto con Juan.');
  c3.X.TEMA_ACT_ = { id: id3 };
  ok(c3.X.socioRespuestaEntregada_(SOCIO, 'Rosa, Juan dice que sí.') === 1 && c3.temas[0].estado === 'cerrado' && c3.tarjetas[0].estado === 'resuelto', '5 · si Juan contesta por el chat en el tema del socio, también se cierra');
}

/* 6 · Los caminos pasan por la única puerta. */
{ const cls = sacar(COD, 'clasificar_'), red = sacar(COD, 'redactar_'), pt = sacar(COD, 'procesarTurno_'), env = sacar(COD, 'enviarPendiente_'), comp = sacar(COD, 'compacto_');
  ok(/rt\.ruta === 'socio'\) \{ try \{ ctx\.instrucciones \+= '\\n\\n' \+ socioReglaTurno_\(ctx, rt\)/.test(cls), '6 · clasificar_ da la regla de Juan en toda la ruta socio (no solo con pedido)');
  ok(/ctx\.ruta === 'socio'\) \{ const cj = socioConsultaExtraer_\(r\.texto\)/.test(red) && red.indexOf('socioConsultaExtraer_') < red.indexOf('limpiarSalida_(r.texto)'), '6 · redactar_ guarda la pregunta antes de limpiar las marcas');
  ok(/if \(ctx\.ruta === 'socio'\) red = socioNuncaSinRespuesta_\(ctx, red\);/.test(pt) && pt.indexOf('socioNuncaSinRespuesta_') < pt.indexOf("marcarTodos('silencio', 'nada nuevo que agregar')") && pt.indexOf('socioNuncaSinRespuesta_') < pt.indexOf('RETENIDO por QA'), '6 · la cola pasa por socioNuncaSinRespuesta_ antes del silencio y de retener por QA');
  ok(/socioT = socioConsultaAsegurar_\(d, d\.borrador\)/.test(env) && env.indexOf('socioConsultaAsegurar_') < env.indexOf('enviarCanal_(') && /promesaAsegurar_ === 'function' && !socioT/.test(env), '6 · enviarPendiente_ asegura la tarjeta antes de enviar (y no duplica la promesa)');
  ok(/ruta: ctx\.ruta/.test(comp) && /consultaJuan: ctx\.consultaJuan/.test(comp) && /socioPedido: !!ctx\.socioPedido/.test(comp), '6 · el turno guardado lleva ruta, pregunta y pedido hasta el envío');
  ok(/socioJuanRespondio_\(String\(x\.tema_id\), texto\)/.test(sacar(PEN, 'pendResponder_')) && sacar(PEN, 'pendResponder_').indexOf('socioJuanRespondio_') < sacar(PEN, 'pendResponder_').indexOf('opProcesar_('), '6 · la respuesta de Juan queda en el tema antes del turno de Alma');
  ok(/socioRespuestaEntregada_\(p\.tel, inp\.texto\)/.test(AGE), '6 · escribir_a_equipo cierra la vuelta al socio');
  ok((sacar(AGE, 'encargoEntrante_').match(/socioConsultaJuan_\(wa,/g) || []).length >= 2, '6 · un encargo con un socio usa la misma consulta');
  ok(/socioCerradoEnTurno_\(t\.id\)/.test(sacar(TEM, 'temaCerrarTurno_')) && /debeSocio \? 'alma'/.test(sacar(TEM, 'temaCerrarTurno_')), '6 · el cierre del turno no reabre el tema del socio ya contestado ni borra la deuda');
  ok(/cupoFuncion_\('socioDeudasRevisar_'\); try \{ socioDeudasRevisar_\(\)/.test(COD), '6 · la revisión de 2 h corre en la cola');
  ok(!/function temaSocioPedido_/.test(TEM) && !/temaSocioPedido_\(/.test(COD), '6 · el camino viejo (temaSocioPedido_, solo con pedido) ya no existe');
  const apps = fs.readdirSync(DIR).filter(f => /\.js$/.test(f) && f !== 'socioresponde.js');
  const otrosPend = apps.filter(f => /socio[^\n]{0,80}espera tu respuesta/i.test(leer(f)));
  ok(!otrosPend.length, '6 · nadie más arma la tarjeta «espera tu respuesta» de un socio' + (otrosPend.length ? ': ' + otrosPend.join(', ') : ''));
}

/* 7 · La lista: el socio que espera a Juan va arriba de las promesas vencidas (solo el orden; la voz, como antes). */
function cajaLista(pends, proms, fase) {
  let ahora = T0;
  const props = {}, cache = {};
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, Boolean, Infinity,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } static parse(s) { return Date.parse(s); } },
    CFG: { TZ: 'America/Guatemala', HUB_URL: 'https://hub.prueba' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), getAll: ks => { const r = {}; ks.forEach(k => { if (k in cache) r[k] = cache[k]; }); return r; }, put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    CALLE_ORIGEN_URGENTE_: ['rojo', 'escalado', 'promesa'],
    esAdminPrincipal_: a => !!(a && a.principal), chatPrincipal_: () => JUAN, adminPorEmail_: () => JUAN,
    jornadaClave_: a => String(a.email).replace(/\W/g, ''), jornadaPila_: n => String(n || '').split(/\s+/)[0], jornadaUrgencias_: () => [], jornadaFase_: () => ({ fase: fase || 'pico' }),
    pendFilas_: () => pends, pendVivo_: x => String(x.estado) === 'abierto',
    retLeer_: () => [], decFilas_: () => ({ sh: {}, filas: [] }), decEnlace_: id => 'https://hub.prueba/?conv=' + id,
    promFilas_: () => ({ sh: {}, filas: proms }), promViva_: f => f.estado === 'abierta' || f.estado === 'vencida', promEsInterna_: () => false, promTipoNombre_: () => 'Confirmación', promEtiqueta_: () => 'Información · Confirmación',
    vigFiltrar_: (f, l) => l, vigConvDe_: () => '', vigCerradosLeer_: () => [], pcSucio_() {}, privadoPuedeVer_: () => true
  };
  vm.createContext(ctx);
  vm.runInContext(leer('lista.js'), ctx, { filename: 'lista.js' });
  return { L: ctx, reloj: ms => { ahora += ms; } };
}
{ const c = caja();
  c.X.socioConsultaAsegurar_(turno(), 'Eso lo reviso con Juan y te escribo por aquí.');
  const tj = c.tarjetas[0];
  ok(tj.origen === 'socio' && tj.importancia === 2, '7 · la tarjeta del socio sale con origen «socio» e importancia 2 (con 3 la voz la diría sola como urgente)');
  const proms = Array.from({ length: 40 }, (_, i) => ({ id: 'pm' + i, conv_id: 'cv' + i, estado: 'vencida', creada: new Date(T0 - 30 * H).toISOString(), vence: new Date(T0 - 2 * H).toISOString(), que: 'Confirmar la hora de llegada', huesped: 'Huésped ' + i, propiedad: 'Z9 ' + i }));
  const otra = Object.assign({}, tj, { id: 'pdx', origen: 'segundo_plano' });   // la misma tarjeta (mismo título y texto) sin la marca
  const pends = [Object.assign({}, tj), otra];
  const k = cajaLista(pends, proms);
  k.reloj(1 * H);
  let l = k.L.listaArmar_(JUAN, { ses: false });
  const s = l.items.find(x => x.id === 'pd:' + tj.id), o = l.items.find(x => x.id === 'pd:pdx');
  ok(l.items[0].id === 'pd:' + tj.id && l.items[0].nivel === 1 && l.items[0].socio, '7 · la tarjeta del socio queda primera, arriba de 40 promesas vencidas, con nivel 1 (antes quedaba fuera de las 40)');
  ok(/socio te está esperando/.test(s.porque), '7 · y dice por qué va arriba: «' + s.porque + '»');
  ok(!o, '7 · la marca es el origen de la tarjeta, no el texto: la misma tarjeta sin origen «socio» se queda enterrada (fuera de las 40)');
  const k2 = cajaLista([Object.assign({}, tj), otra], proms.slice(0, 3)); k2.reloj(1 * H);
  const l2 = k2.L.listaArmar_(JUAN, { ses: false }), s2 = l2.items[0], o2 = l2.items.find(x => x.id === 'pd:pdx');
  ok(s2.socio && o2 && !o2.socio && o2.nivel === 2 && l2.items.indexOf(o2) === l2.items.length - 1, '7 · con pocas promesas la misma tarjeta sin la marca queda en nivel 2, debajo de las promesas');
  ok(s2.Pvoz === o2.P && s2.Pvoz < s2.P, '7 · para la voz guarda el puntaje de antes (nivel 2): ' + s2.Pvoz + ' (en la lista, ' + s2.P + ')');
  k.reloj(25 * H);
  l = k.L.listaArmar_(JUAN, { ses: false });
  ok(l.items[0].id === 'pd:' + tj.id && l.items[0].nivel === 1 && !l.items[0].callada, '7 · a las 24 h sigue arriba en nivel 1 (no baja a nivel 2 ni se calla) mientras siga esperando');
  /* La voz, como antes: lo que dice al terminar es una promesa (nivel 1), nunca la tarjeta del socio como urgente. */
  const d = k.L.listaDecir_(JUAN, { lista: l });
  ok(d && d.id.indexOf('pr:') >= 0 && d.nivel === 1, '7 · al terminar una interacción la voz sigue diciendo lo de antes (una promesa vencida), no al socio como urgente');
  const solo = cajaLista([Object.assign({}, tj, { ts: T0 - 30 * H })], [], 'descanso');
  ok(solo.L.listaDecir_(JUAN, {}) === null, '7 · en el descanso no se dice (para la voz sigue siendo nivel 2): ningún aviso nuevo');
  const pico = cajaLista([Object.assign({}, tj, { ts: T0 - 30 * H })], [], 'pico'), lp = pico.L.listaArmar_(JUAN, { ses: false }), dp = pico.L.listaDecir_(JUAN, { lista: lp });
  ok(lp.items[0].Pvoz < 60 ? dp === null : dp && dp.nivel === 2, '7 · sola y fuera del descanso se dice solo si ya se decía (P de antes ≥ 60) y como nivel 2, sin «esto es urgente»');
  /* Juan contesta → la tarjeta se cierra (pendResponder_) y deja de estar arriba. */
  pends[0].estado = 'resuelto';
  l = k.L.listaArmar_(JUAN, { ses: false });
  ok(!l.items.some(x => x.id === 'pd:' + tj.id) && l.items[0].fuente === 'promesa', '7 · cuando Juan contesta, la tarjeta sale y La lista vuelve a su orden');
  ok(!/socio/.test(String(/CALLE_ORIGEN_URGENTE_ = \[[^\]]*\]/.exec(leer('calle.js')) || '')), '7 · el socio no entra a los orígenes urgentes de la voz (CALLE_ORIGEN_URGENTE_ sin cambios)');
  const LIS = leer('lista.js');
  ok((LIS.match(/listaSocioEspera_\(/g) || []).length === 2 && /\(\(b\.socio \? 1 : 0\) - \(a\.socio \? 1 : 0\)\) \|\| \(b\.P - a\.P\)/.test(LIS), '7 · una sola regla (listaSocioEspera_) y el orden la pone primero');
}

if (fallo) { console.log('::error::A un socio siempre se le contesta: algo se rompió. La puerta es socioConsultaJuan_ / socioConsultaAsegurar_ (apps-script/socioresponde.js); no armes otra tarjeta ni otro camino.'); process.exit(1); }
console.log('OK · socios: siempre con respuesta');
