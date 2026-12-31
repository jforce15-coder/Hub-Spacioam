/* Prueba con dobles: un pedido a alguien que ningún tema conoce abre su tema, y «es un tema nuevo» se respeta
   (apps-script/temas.js), sin Google, IA ni WhatsApp.
   27-nov-2026: Juan escribió «Escríbele a <nombre> al <número nuevo>: «…»» con dos temas abiertos (Ignacio 1105 y Centro vivo
   1106) que no tenían ni ese nombre ni ese número. Alma preguntó «¿Esto es para Ignacio 1105 o para Centro vivo 1106?», Juan
   contestó «Es un tema nuevo» y el borrador salió etiquetado «📍 Ignacio 1105». Revisa:
   1. un pedido con un nombre o un número que no aparece en ningún tema abierto va a un tema nuevo «Mensaje a <nombre>»,
      sin preguntar y sin Jev; la etiqueta [[tema: …]] de Alma no lo pega a otro tema y el 📍 sale de ese tema nuevo;
   2. (28-nov-2026) Alma ya no pregunta «¿A o B?»; «es un tema nuevo», «nuevo», «ninguno», «no es de ninguno» llevan el pedido
      anterior a un tema nuevo (su título y su hilo), sin el apartamento ni el 📍 del tema donde había caído;
   3. lo que sí es de un tema sigue yendo ahí: un apartamento nombrado, una persona o un número que el tema ya conoce;
   4. el robot tema_separar mueve un hilo a su tema propio (y sin «aplicar» solo muestra el plan).
   Nombres y números de ejemplo, sin datos reales. node .github/temas-nuevo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const COD = leer('Código.js'), MICRO = leer('microproyectos.js');
const AHORA0 = Date.parse('2026-11-16T18:00:00Z'), H = 3600000;
const JUAN = { email: 'juan@ejemplo.com', nombre: 'Juan', principal: true, tels: ['50255550000'], wa: '50255550000' };

function hoja(cab) {
  const filas = [cab.slice()];
  return {
    filas, getLastRow: () => filas.length, getLastColumn: () => cab.length, getMaxColumns: () => cab.length, insertColumnsAfter() {},
    appendRow: r => { filas.push(r.slice()); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => { const out = []; for (let i = 0; i < (nr || 1); i++) { const row = filas[r - 1 + i] || []; out.push(Array.from({ length: nc || 1 }, (_, j) => row[c - 1 + j] === undefined ? '' : row[c - 1 + j])); } return out; },
      getValue: () => { const row = filas[r - 1] || []; return row[c - 1] === undefined ? '' : row[c - 1]; },
      setValue: v => { filas[r - 1] = filas[r - 1] || []; filas[r - 1][c - 1] = v; },
      setValues: vs => vs.forEach((row, i) => { filas[r - 1 + i] = filas[r - 1 + i] || []; row.forEach((v, j) => { filas[r - 1 + i][c - 1 + j] = v; }); })
    })
  };
}
function caja(o) {
  o = o || {};
  const props = Object.assign({}, o.props || {}), cache = {}, hojas = {}, jevs = [], guion = (o.jev || []).slice();
  let ahora = AHORA0;
  const DateF = function (...a) { return a.length ? new Date(...a) : new Date(ahora); };
  DateF.now = () => ahora; DateF.parse = Date.parse; DateF.UTC = Date.UTC; DateF.prototype = Date.prototype;
  const ctx = {
    console: { log() {}, warn() {}, error: (...a) => { if (o.ver) console.log('  (error) ' + a.join(' ')); } }, JSON, Date: DateF, Math, String, Number, Object, Array, RegExp, Error, isNaN, encodeURIComponent,
    CFG: { TZ: 'America/Guatemala' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    hojaCrear_: (n, cab) => (hojas[n] = hojas[n] || hoja(cab)),
    uf_: (url, op) => {
      if (!/typesafe\.ai/.test(url)) throw new Error('internet inesperado: ' + url);
      const cuerpo = JSON.parse(op.payload); jevs.push(cuerpo);
      const x = guion.length ? guion.shift() : { choice: 'nuevo', confianza: 0.95 };
      const ch = typeof x.choice === 'function' ? x.choice(cuerpo) : x.choice;
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ model: 'jev', answers: { tema: { type: 'choice', choice: ch, confidence: x.confianza } }, usage: {} }) };
    },
    registrarUso_: () => {}, adminsOp_: () => [JUAN], adminPorTel_: () => null, adminPorEmail_: e => (e === JUAN.email ? JUAN : null),
    chatPrincipal_: () => JUAN, esAdminPrincipal_: a => !!(a && a.principal), relevoCitado_: () => null, socioSeguro_: () => null,
    propNombre_: p => String(p || ''), claudeNivel_: x => x || 'complejo'
  };
  vm.createContext(ctx);
  vm.runInContext(['s_', 'celdaTexto_', 'celdaSegura_', 'normTel_', 'telsEnTexto_'].map(n => sacar(COD, n)).join('\n') + '\nvar fin8_ = x => String(x || "").replace(/\\D/g, "").slice(-8);\n' +
    sacar(leer('contacto.js'), 'esAcuseCorto_') + '\n' + /var MICRO_CAB_ = [^\n]*/.exec(MICRO)[0] + '\n' + /var MICRO_ESTADOS_ = [^\n]*/.exec(MICRO)[0] + '\n' +
    ['microHoja_', 'microDe_', 'microFilas_', 'microNombre_'].map(n => sacar(MICRO, n)).join('\n'), ctx, { filename: 'extractos' });
  ['telefonobusca.js', 'sociosmi.js', 'rapido.js', 'solicitudtipo.js', 'orbita.js', 'episnap.js', 'temas.js'].forEach(f => vm.runInContext(leer(f), ctx, { filename: f }));
  const reloj = ms => { ahora += ms; };
  /* Un turno como opAgente_ + chatTurnoCerrar_, sin IA: elige el tema, «Alma» responde y se cierra el turno. */
  const turno = (texto, resp, x) => {
    x = x || {}; ctx.TEMA_PISTA_ = x.pista || null;
    const sel = ctx.temaTurno_(JUAN, texto, x.canal || 'app');
    const bloque = ctx.temaBloque_(JUAN, sel);
    if (sel.pregunta) { reloj(60000); return { sel, bloque, pregunta: sel.pregunta, tema: '' }; }
    const tg = ctx.temaSacarEtiqueta_(resp || 'Listo.');
    const tema = ctx.temaCerrarTurno_(JUAN, texto, tg.texto, { respuesta: tg.texto, hechas: x.hechas || [], tema: tg.tag });
    ctx.TEMA_ACT_ = null; reloj(x.paso || 60000);
    return { sel, bloque, tema, texto: tg.texto };
  };
  /* Una fila como las de antes (el título viejo, tal cual quedó en la hoja). */
  const temaViejo = (id, titulo, x) => { x = x || {}; const t = Object.assign({ id, creado: ahora - (x.hace || H), actualizado: ahora - (x.hace || H), admin: JUAN.email, titulo, tipo: x.tipo || 'pedido', apartamento: x.apartamento || '', personas: [], estado: 'abierto', ultimo_paso: x.paso || '', espera: x.espera || '', origen: x.origen || 'chat', origen_id: x.origen_id || '', resultado: '', cerrado: '', msgs: '', hilo: x.hilo || [], fila: 0 }); ctx.TEMA_MEMO_ = null; ctx.temaGuardar_(t); ctx.TEMA_MEMO_ = null; return id; };
  return { X: ctx, props, cache, hojas, jevs, reloj, turno, temaViejo, tema: id => { ctx.TEMA_MEMO_ = null; return ctx.temaLeer_(id); }, temas: () => { ctx.TEMA_MEMO_ = null; return ctx.temaFilas_(); } };
}


const pref = (cu, n) => Object.keys(cu.questions.tema.criteria).find(k => cu.questions.tema.criteria[k].indexOf(n) >= 0);
/* Los dos temas abiertos del 27-nov y un Jev que duda entre ellos (lo que antes llevaba a la pregunta). */
const armar = (x) => {
  x = x || {};
  const c = caja({ jev: x.jev || [{ choice: cu => pref(cu, 'Ignacio'), confianza: 0.55 }, { choice: cu => pref(cu, 'Ignacio'), confianza: 0.55 }], props: { JEV_KEY: 'llave-jev' } });
  c.temaViejo('tmi', 'Ignacio 1105', { apartamento: 'Ignacio 1105', hace: H / 2, paso: 'Listo, quedó la limpieza del jueves.' });
  c.temaViejo('tmc', 'Centro vivo 1106', { apartamento: 'Centro vivo 1106', hace: H / 3, paso: 'Le escribí a la huésped por la llave.' });
  c.X.adminPorTel_ = () => JUAN;   // el WhatsApp va al administrador: lleva 📍
  return c;
};
const PEDIDO = 'Escríbele a Persona al +34 600 00 00 00: «Hola, Persona, soy Alma, la asistente de Spacio AM. Juan me pidió responder tus dudas.»';
const BORRADOR = 'Borrador listo para Persona (+34 600 000 000):\n\nHola, Persona, soy Alma…\n\n¿Lo envío? [[tema: tmi]]';

/* 1 · Nadie la conoce: su tema, sin preguntar. */
{ const c = armar(), X = c.X;
  ok(X.temaTitulo_(PEDIDO) === 'Mensaje a Persona' && X.temaTitulo_('Llama a Persona Dos mañana') === 'Llamar a Persona Dos' && X.temaTitulo_('Escríbele a Recepción Ejemplo que llego tarde') === 'Mensaje a Ejemplo',
    '1 · el título de un mensaje a alguien: «' + X.temaTitulo_(PEDIDO) + '» (lo dictado entre «…» no cuenta)');
  ok(X.temaTitulo_('Escríbele al socio de Narama 633 que el lunes entra el técnico') === 'Escríbele al socio de Narama 633' && X.temaDestinatario_('Escríbele a la huésped de Monaco D4 que el check-in es a las 3') === null,
    '1 · «al socio de…», «a la huésped de…» no son un nombre: el título de siempre');
  const r = c.turno(PEDIDO, BORRADOR, { canal: 'whatsapp' });
  ok(!r.pregunta && r.sel.por === 'desconocido' && c.jevs.length === 0, '1 · el 27-nov: sin «¿Esto es para Ignacio 1105 o para Centro vivo 1106?» y sin Jev (' + (r.pregunta || r.sel.por) + ')');
  const t = c.tema(r.tema);
  ok(t && t.id !== 'tmi' && t.id !== 'tmc' && t.titulo === 'Mensaje a Persona', '1 · va a un tema nuevo «' + (t && t.titulo) + '», aunque la etiqueta de Alma diga [[tema: tmi]]');
  const eti = X.temaEtiquetar_('50255550000', 'Borrador listo', r.tema);
  ok(eti === '📍 Mensaje a Persona: Borrador listo', '1 · el 📍 sale del tema elegido: «' + eti + '»');
  ok(c.tema('tmi').ultimo_paso === 'Listo, quedó la limpieza del jueves.' && X.temaHilo_(c.tema('tmi')).length === 0, '1 · Ignacio 1105 no se toca');
  ok(/waEnviar_\(adm\.wa \|\| adm\.tels\[0\], resp, \{ tema: turno\.clas\.tema \|\| '', conversa: true \}\)/.test(COD) && /if \(tm\) clas\.tema = tm;/.test(leer('chat.js')),
    '1 · el WhatsApp a Juan lleva el tema que cerró el turno (temaCerrarTurno_ → clas.tema → waEnviar_)');
}
{ const c = armar();
  const r = c.turno('Mándale este texto al +34 600 11 22 33: «Hola, mañana paso por las llaves.»', 'Borrador listo. ¿Lo envío?');
  ok(!r.pregunta && r.sel.por === 'desconocido' && c.jevs.length === 0 && r.tema && r.tema !== 'tmi' && r.tema !== 'tmc', '1 · solo un número nuevo, sin nombre: también su tema, sin preguntar');
}
{ const c = armar();
  c.X.TEMA_MEMO_ = null; const t = c.X.temaLeer_('tmc'); t.espera = 'numero'; t.ultimo_paso = '¿Cuál es el número de la huésped Lucía?'; c.X.temaGuardar_(t);
  const r = c.turno('Escríbele a Persona al +34 600 00 00 00 que mañana hablamos', 'Borrador listo. ¿Lo envío?');
  ok(r.sel.por === 'desconocido' && r.tema !== 'tmc', '1 · un tema que espera un número espera el de otra persona: el de alguien nuevo no cae ahí');
  const r2 = c.turno('Es el +34 600 22 33 44, es para Lucía', 'Listo, ya tengo el número de Lucía.');
  ok(r2.sel.id === 'tmc', '1 · y el número de la persona que ese tema espera sí va ahí (' + r2.sel.por + ')');
}

/* 2 · «Es un tema nuevo» sin pregunta (28-nov-2026): Alma ya no pregunta «¿A o B?»; si eligió mal, Juan la corrige. */
['Es un tema nuevo', 'nuevo', 'ninguno', 'no es de ninguno', 'Ninguno de los dos', 'No, es otro tema', 'no es Ignacio, es nuevo'].forEach(resp => {
  const c = armar({ jev: [{ choice: cu => pref(cu, 'Ignacio'), confianza: 0.9 }] }), X = c.X;
  const r0 = c.turno('dile que sí, que puede ir el martes', 'Listo el borrador. ¿Lo envío?', { canal: 'whatsapp' });
  const r = c.turno(resp, 'Entendido, va aparte. ¿Lo envío? [[tema: tmi]]', { canal: 'whatsapp' });
  const t = c.tema(r.tema), hilo = t ? X.temaHilo_(t) : [], vi = c.tema('tmi');
  ok(r0.sel.id === 'tmi' && !r.pregunta && r.sel.por === 'aclaracion' && t && t.id !== 'tmi' && t.id !== 'tmc' && t.apartamento === '',
    '2 · «' + resp + '» → tema nuevo «' + (t && t.titulo) + '», sin el apartamento de Ignacio 1105 (y la etiqueta de Alma no lo regresa)');
  ok(hilo[0] && hilo[0].d === 'yo' && /^dile que sí/.test(hilo[0].t) && X.temaEtiquetar_('50255550000', 'Listo', r.tema) === '📍 ' + t.titulo + ': Listo',
    '2 · «' + resp + '»: el pedido queda en el hilo del tema nuevo y el 📍 dice su nombre, no «Ignacio 1105»');
  ok(!X.temaHilo_(vi).some(h => /dile que sí/.test(h.t)) && vi.espera === '' && !/Lo envío/.test(vi.ultimo_paso), '2 · «' + resp + '»: Ignacio 1105 suelta ese pedido y ya no espera su sí');
});
{ /* El tema nació con ese pedido, pero con un apartamento que Juan no dijo (la herramienta adivinó): se queda, sin ese apartamento. */
  const c = armar({ jev: [{ choice: 'nuevo', confianza: 0.95 }] }), X = c.X;
  const r0 = c.turno('Envíale el mensaje de check-in a la huésped', 'Listo el borrador. ¿En qué apartamento está?', { hechas: [{ tipo: 'consulta', propiedad: 'Ignacio 1105' }, { tipo: 'nota', propiedad: 'Ignacio 1105' }] });
  ok(c.tema(r0.tema).apartamento === 'Ignacio 1105', '2 · (control) la herramienta del turno le puso «Ignacio 1105»');
  const r = c.turno('Es un tema nuevo', 'Entendido.', { hechas: [{ tipo: 'nota', propiedad: 'Ignacio 1105' }] });
  const t = c.tema(r.tema);
  ok(r.tema === r0.tema && t.apartamento === '' && !/Ignacio 1105/.test(X.temaEtiquetar_('50255550000', 'Listo', r.tema)), '2 · «Es un tema nuevo» le quita ese apartamento y su 📍 (' + X.temaEtiquetar_('50255550000', 'Listo', r.tema) + ')');
}
{ const c = armar({ jev: [{ choice: cu => pref(cu, 'Ignacio'), confianza: 0.55 }] });
  const r = c.turno('dile que sí, que puede ir el martes', 'Listo el borrador. ¿Lo envío?');
  ok(!r.pregunta && r.sel.por === 'nuevo' && r.tema && r.tema !== 'tmi' && r.tema !== 'tmc', '2 · sin nombre ni número nuevos y con duda, Alma ya no pregunta: tema nuevo (' + (r.pregunta || r.sel.por) + ')');
}
{ const c = armar();
  const r = c.turno('Otra cosa: ¿quién llega hoy?', 'Llegan dos.');
  ok(r.sel.por !== 'aclaracion', '2 · «otra cosa: …» no es «es un tema nuevo» (no mueve el pedido anterior)');
  const r2 = c.turno('Es otro tema: revisa la factura de la luz de la oficina', 'Listo, la reviso. ¿Te aviso al terminar?');
  ok(r2.sel.por === 'aclaracion' && c.tema(r2.tema) && /factura/i.test(c.tema(r2.tema).titulo), '2 · «Es otro tema: <pedido>» abre el tema de ese pedido («' + (c.tema(r2.tema) || {}).titulo + '»)');
}

/* 3 · Lo que es de un tema sigue yendo ahí. */
{ const c = armar();
  const r = c.turno('Escríbele a Persona de Ignacio 1105 que la limpieza es el jueves', 'Listo.');
  ok(r.sel.id === 'tmi' && r.sel.por === 'nombre' && r.tema === 'tmi' && c.jevs.length === 0, '3 · nombra el apartamento de un tema abierto: va a ese tema (' + r.sel.por + ')');
}
{ const c = armar();
  const r = c.turno('Dile a la huésped de Centro vivo 1106 que la llave está en recepción', 'Listo.');
  ok(r.sel.id === 'tmc' && r.tema === 'tmc', '3 · «la huésped de Centro vivo 1106» va a Centro vivo 1106');
}
{ const c = armar(), X = c.X;
  X.TEMA_MEMO_ = null; const t = X.temaLeer_('tmc'); t.personas = [{ n: 'Ana', t: '34600998877' }]; X.temaGuardar_(t);
  const r = c.turno('Escríbele a Ana que ya está lista la llave', 'Borrador listo. ¿Lo envío?');
  ok(r.sel.por !== 'desconocido' && !(r.sel.nuevo && r.sel.por === 'desconocido'), '3 · una persona que un tema ya tiene no abre otro tema (' + (r.sel.por || r.pregunta) + ')');
  const r2 = c.turno('Mándale esto al +34 600 99 88 77: «La llave está lista»', 'Borrador listo. ¿Lo envío?');
  ok(r2.sel.id === 'tmc', '3 · su número tampoco: va a su tema (' + r2.sel.por + ')');
  const r3 = c.turno('Escríbele a Ana al +34 611 11 11 11, su número nuevo, que ya está la llave', 'Borrador listo. ¿Lo envío?');
  ok(r3.sel.por !== 'desconocido', '3 · un número nuevo de alguien que el tema ya conoce no abre otro tema (' + (r3.sel.por || r3.pregunta) + ')');
}

/* 4 · El robot tema_separar: el hilo del 27-nov que cayó en Ignacio 1105 pasa a su tema. */
{ const c = armar(), X = c.X;
  const op = X.hojaCrear_('ALMA_OPERATIVO', ['ts', 'usuario', 'nombre', 'de', 'canal', 'texto', 'acciones', 'id', 'esfera', 'subcategoria', 'tarjeta', 'tema_id']);
  const wa = X.hojaCrear_('ALMA_WHATSAPP', ['ts', 'wa', 'nombre', 'dir', 'texto', 'msg_id', 'conv_id', 'tipo', 'autor', 'media', 'tema_id']);
  X.hojaOp_ = () => op; X.hojaWA_ = () => wa;
  X.OP_CAB_ = op.filas[0]; X.WA_CAB_ = wa.filas[0];
  const iso = ms => new Date(ms).toISOString(), t0 = AHORA0 - 20 * 60000;
  op.appendRow([iso(AHORA0 - 3 * H), JUAN.email, 'Juan', 'yo', 'whatsapp', 'La limpieza del jueves', '', 'op1', '', '', '', 'tmi']);
  op.appendRow([iso(t0 - 30000), JUAN.email, 'Juan', 'yo', 'whatsapp', PEDIDO, '', 'op1b', '', '', '', '']);   // el pedido y la pregunta no llevan tema
  op.appendRow([iso(t0 - 20000), 'otra@ejemplo.com', 'Otra', 'yo', 'whatsapp', 'Otra persona, otro asunto', '', 'op1c', '', '', '', '']);
  op.appendRow([iso(t0), JUAN.email, 'Juan', 'alma', 'whatsapp', '¿Esto es para Ignacio 1105 o para Centro vivo 1106?', '', 'op2', '', '', '', '']);
  op.appendRow([iso(t0 + 60000), JUAN.email, 'Juan', 'yo', 'whatsapp', 'Es un tema nuevo', '', 'op3', '', '', '', 'tmi']);
  op.appendRow([iso(t0 + 90000), JUAN.email, 'Juan', 'alma', 'whatsapp', 'Borrador listo para Persona', '', 'op4', '', '', '', 'tmi']);
  wa.appendRow([iso(t0 + 60000), '50255550000', 'Juan', 'in', 'Es un tema nuevo', 'wamid.J1', '', '', '', '', 'tmi']);
  wa.appendRow([iso(t0 + 95000), '50255550000', 'Juan', 'out', '📍 Ignacio 1105: Borrador listo para Persona', 'wamid.X1', '', '', '', '', '']);   // lo que Alma manda no lleva tema en su fila
  X.TEMA_MEMO_ = null; const t = X.temaLeer_('tmi');
  t.hilo = [{ d: 'yo', t: 'La limpieza del jueves', ts: AHORA0 - 3 * H }, { d: 'alma', t: 'Listo, quedó la limpieza del jueves.', ts: AHORA0 - 3 * H }, { d: 'yo', t: 'Es un tema nuevo', ts: t0 + 90000 }, { d: 'alma', t: 'Borrador listo para Persona. ¿Lo envío?', ts: t0 + 90000 }];
  t.personas = [{ n: 'Persona', t: '34600000000' }]; t.msgs = 'wamid.X0 wamid.X1'; t.ultimo_paso = 'Borrador listo para Persona. ¿Lo envío?'; X.temaGuardar_(t);
  const b = { de: 'tmi', titulo: 'Mensaje a Persona', desde: iso(t0 - 60000), hasta: iso(AHORA0), buscar: ['Persona'] };
  const plan = X.temaSepararRobot_(b);
  ok(plan.ok && !plan.aplicado && plan.plan.hilo.length === 2 && plan.plan.operativo.length === 2 && plan.plan.whatsapp.length === 2 && plan.plan.msgs === 1 && c.tema('tmi').msgs === 'wamid.X0 wamid.X1', '4 · sin «aplicar» solo muestra el plan y no cambia nada (' + JSON.stringify(plan.plan.operativo.length) + ')');
  ok(X.temaSepararRobot_(Object.assign({ sin_tema: true }, b)).plan.operativo.length === 4, '4 · con «sin_tema» también el pedido y la pregunta del principal (no lo de otra persona)');
  const r = X.temaSepararRobot_(Object.assign({ aplicar: true, sin_tema: true }, b));
  const nt = r.nuevo && c.tema(r.nuevo.id), vi = c.tema('tmi');
  ok(r.ok && r.aplicado && nt && nt.titulo === 'Mensaje a Persona' && X.temaHilo_(nt).length === 2 && nt.personas.length === 1 && nt.msgs === 'wamid.X1', '4 · el tema nuevo tiene su hilo, la persona y su mensaje de Meta');
  ok(X.temaHilo_(vi).length === 2 && vi.personas.length === 0 && vi.msgs === 'wamid.X0' && vi.ultimo_paso === 'Listo, quedó la limpieza del jueves.' && vi.espera === '', '4 · Ignacio 1105 vuelve a su último paso, sin esa persona ni ese mensaje');
  ok(op.filas[1][11] === 'tmi' && op.filas[3][11] === '' && op.filas.filter((f, i) => i > 1 && i !== 3).every(f => f[11] === nt.id) && wa.filas.slice(1).every(f => f[10] === nt.id), '4 · las filas del turno (ALMA_OPERATIVO y ALMA_WHATSAPP) pasan al tema nuevo; la de antes y la de otra persona no');
  ok(!X.temaSepararRobot_({ de: 'tmi', titulo: 'Mensaje a Persona', desde: iso(AHORA0 - 30 * 86400000), aplicar: true }).ok && !X.temaSepararRobot_({ de: 'tmi', titulo: 'Pedido', desde: iso(t0), aplicar: true }).ok,
    '4 · se niega sin una ventana corta y reciente o sin un título legible');
  ok(/case 'tema_separar': return json_\(temaSepararRobot_\(body\)\)/.test(COD) && /case 'temas_ver': return json_\(temasVerRobot_\(body\)\)/.test(COD), '4 · el robot tiene temas_ver y tema_separar');
}

process.exit(fallo);
