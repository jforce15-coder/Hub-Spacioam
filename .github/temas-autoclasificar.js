/* Prueba con dobles: Alma clasifica sola los temas y nunca pregunta «¿Esto es para A o para B?» (apps-script/temas.js),
   sin Google, IA ni WhatsApp. 28-nov-2026, Juan: «en lugar de autoclasificar las conversaciones por WhatsApp, está
   constantemente preguntando si lo que se le está solicitando pertenece a un tema anterior… siempre que hablamos de algún
   apartamento se menciona en el mensaje… si no lleva algo de algún apartamento, seguramente es un tema administrativo».
   Ese día mandó el nombre de una huésped, su código de reserva y su código de ingreso para enviarle el mensaje de check-in:
   Alma preguntó «¿Esto es para <A> o para <B> o para <C>?», Juan contestó «Es un tema nuevo», el tema salió con el 📍 de otro
   apartamento, y al final: «Es <el apartamento>. Hubieses podido identificarla con el código de reserva». Luego el WhatsApp
   no salió por la ventana de 24 h y Alma ofreció «Plataforma (Airbnb)» para una reserva manual. Revisa:
   1. el caso completo: el código de reserva lleva a SU apartamento (hoja Reservas o, si no está, la bandeja), sin preguntar,
      sin Jev y con el 📍 correcto; «huésped» no nombra a la vez a todos los temas con huéspedes;
   2. sin la reserva: sin pregunta y sin heredar otro apartamento; la respuesta «Es <apartamento>» corrige el tema y su 📍,
      también si el tema era fijo (una cita);
   3. un pedido sin apartamento → tema nuevo (con Jev dudoso, sin Jev y en la voz), nunca el más reciente;
   4. un apartamento nombrado → su tema, o uno nuevo con ese apartamento;
   5. un acuse corto («mándalo») → el tema que espera ese sí;
   6. ningún canal pregunta: no existe la función que arma «¿Esto es para…?»;
   7. una reserva manual no ofrece la plataforma (ni Airbnb), y a un huésped fuera de las 24 h sin plantilla para retomar le
      sale la plantilla aprobada de primer contacto.
   Nombres, códigos y números de ejemplo, sin datos reales. node .github/temas-autoclasificar.js [carpeta apps-script] */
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
const PROPS = ['Z10 - Ignacio - 1105', 'Z10 - Ignacio - 1205', 'Z11 - Centro vivo - 1106'];
const RESERVAS = { 'HOST-EJ12AB': { code: 'HOST-EJ12AB', property_name: 'Z10 - Ignacio - 1205', platform: 'manual', guest_first_name: 'Ana', guest_last_name: 'Ejemplo' },
  'HMEJEMPLO1': { code: 'HMEJEMPLO1', property_name: 'Z11 - Centro vivo - 1106', platform: 'airbnb', guest_first_name: 'Luis', guest_last_name: 'Prueba' } };
const BANDEJA = [{ conv_id: 'conv-ejemplo-2', codigo: 'HOST-EJ34CD', propiedad: 'Z10 - Ignacio - 1205', canal: 'directa' }];
/* Los tres temas abiertos de ese día (nombres de ejemplo): cada uno guardó a «la huésped» sin su nombre. */
const armar = (x) => {
  x = x || {};
  const c = caja({ jev: x.jev || [{ choice: cu => pref(cu, 'Ignacio'), confianza: 0.55 }, { choice: cu => pref(cu, 'Ignacio'), confianza: 0.55 }], props: x.sinJev ? {} : { JEV_KEY: 'llave-jev' } }), X = c.X;
  c.cache.socmi_setup = JSON.stringify(PROPS.map(p => ({ propiedad: p, emails: [] })));   // los apartamentos que Mi ya dejó en caché
  c.temaViejo('tmi', 'Ignacio 1105', { apartamento: 'Ignacio 1105', hace: H / 2, paso: 'Listo, quedó la limpieza del jueves.' });
  c.temaViejo('tmc', 'Centro vivo 1106', { apartamento: 'Centro vivo 1106', hace: H / 3, paso: 'Le escribí a la huésped por la llave.' });
  c.temaViejo('tmh', 'Mensaje a huésped sobre internet', { hace: H / 4, paso: 'Le mandé la clave del internet.' });
  [['tmi', 'Huésped'], ['tmc', 'huésped del 1106'], ['tmh', 'Huésped']].forEach(([id, n], i) => { X.TEMA_MEMO_ = null; const t = X.temaLeer_(id); t.personas = [{ n, t: '3460011122' + i }]; X.temaGuardar_(t); });
  X.TEMA_MEMO_ = null;
  X.adminPorTel_ = () => JUAN;   // el WhatsApp va al administrador: lleva 📍
  X.reservaFila_ = cod => RESERVAS[String(cod).toUpperCase()] || null;
  X.hubInbox_ = () => BANDEJA.slice();
  return c;
};
const pin = (c, id) => c.X.temaEtiquetar_('50255550000', 'Listo', id);
const CHECKIN = cod => 'Ana Ejemplo\nReserva ' + cod + '\nCódigo de ingreso 4821\nEnvíale el mensaje de check-in a la huésped';

/* 1 · El caso del 28-nov, con la reserva en la hoja. */
{ const c = armar(), X = c.X;
  ok(X.temaNombrados_(CHECKIN('HOST-EJ12AB'), X.temaFilas_()).length === 0, '1 · «la huésped» ya no nombra a la vez los tres temas que guardaron a «Huésped» (de ahí salía la pregunta con tres opciones)');
  ok(JSON.stringify(X.temaCodigosReserva_('HMEJEMPLO1, HOST-EJ12AB y la reserva 4012345678; llámala al +502 5555 0101 o al 4012345679')) === '["HMEJEMPLO1","HOST-EJ12AB","4012345678"]',
    '1 · los códigos: Airbnb, Hospitable y el número de Booking solo con «reserva» (un número suelto es un teléfono)');
  const r = c.turno(CHECKIN('HOST-EJ12AB'), 'Borrador del check-in para Ana (Ignacio 1205). ¿Lo envío? [[tema: tmi]]', { canal: 'whatsapp' });
  const t = c.tema(r.tema);
  ok(!r.pregunta && r.sel.por === 'reserva' && c.jevs.length === 0, '1 · sin «¿Esto es para…?» y sin Jev: va por su código de reserva (' + (r.pregunta || r.sel.por) + ')');
  ok(t && !['tmi', 'tmc', 'tmh'].includes(t.id) && t.apartamento === 'Ignacio 1205', '1 · tema nuevo con el apartamento de ESA reserva («' + (t && t.apartamento) + '»), aunque la etiqueta de Alma diga [[tema: tmi]]');
  ok(pin(c, r.tema) === '📍 Ignacio 1205: Listo', '1 · el 📍 dice el apartamento correcto: «' + pin(c, r.tema) + '»');
  ok(/HILO DE ESE TEMA|ESTE MENSAJE: tema nuevo/.test(r.bloque) && /por su código de reserva|tema nuevo/.test(r.bloque), '1 · Alma ve por qué va ahí');
  const r2 = c.turno('Revisa también la reserva HOST-EJ12AB: ¿ya llenó el registro?', 'Todavía no.');
  ok(r2.sel.id === r.tema && r2.sel.por === 'reserva', '1 · el mismo código otra vez va al tema abierto de ese apartamento');
}
{ const c = armar();
  const r = c.turno(CHECKIN('HOST-EJ34CD'), 'Borrador listo. ¿Lo envío?');
  ok(!r.pregunta && r.sel.por === 'reserva' && c.tema(r.tema).apartamento === 'Ignacio 1205', '1 · la hoja Reservas no la tiene: la bandeja sí, y de ahí su apartamento');
}

/* 2 · Sin la reserva: no pregunta, no hereda; «Es <apartamento>» corrige. */
{ const c = armar(), X = c.X;
  const r = c.turno(CHECKIN('HOST-EJ99ZZ'), 'Tengo el borrador del check-in. ¿En qué apartamento está? [[tema: tmi]]', { canal: 'whatsapp' });
  const t = c.tema(r.tema);
  ok(!r.pregunta && r.sel.por === 'nuevo' && t && !['tmi', 'tmc', 'tmh'].includes(t.id) && t.apartamento === '' && !/Ignacio 1105/.test(pin(c, r.tema)),
    '2 · código que no está en ningún lado: tema nuevo sin apartamento ni 📍 de otro (' + pin(c, r.tema) + ')');
  const r2 = c.turno('Es ignacio 1205. Hubieses podido identificarla con el código de reserva', 'Perdón. Borrador para Ignacio 1205. ¿Lo envío?', { canal: 'whatsapp' });
  ok(r2.sel.id === r.tema && r2.sel.por === 'respuesta' && c.tema(r.tema).apartamento === 'Ignacio 1205' && pin(c, r.tema) === '📍 Ignacio 1205: Listo',
    '2 · «Es ignacio 1205» contesta lo que Alma preguntó: ese tema, con su apartamento y su 📍 corregidos (' + r2.sel.por + ' · ' + pin(c, r.tema) + ')');
}
{ const c = armar({ jev: [{ choice: 'nuevo', confianza: 0.95 }] }), X = c.X;
  const r = c.turno('Envíale el mensaje de check-in a Ana Ejemplo', 'Borrador para Ignacio 1105. ¿Lo envío?', { hechas: [{ tipo: 'nota', propiedad: 'Ignacio 1105' }] });
  ok(c.tema(r.tema).apartamento === 'Ignacio 1105', '2 · (control) una herramienta adivinó «Ignacio 1105»');
  const r2 = c.turno('Es Ignacio 1205', 'Corregido: Ignacio 1205.', { pista: { tema: r.tema, por: 'cita' } });
  const t = c.tema(r.tema);
  ok(r2.sel.por === 'cita' && t.apartamento === 'Ignacio 1205' && pin(c, r.tema) === '📍 Ignacio 1205: Listo', '2 · aunque el tema sea fijo (una cita), el apartamento que Juan dice lo corrige: ' + pin(c, r.tema));
  const r3 = c.turno('Ya quedó, gracias. Por cierto, mañana hay que revisar la regadera de Centro vivo 1106 y la llave del lavamanos que gotea', 'Anotado.', { pista: { tema: r.tema, por: 'cita' } });
  ok(c.tema(r.tema).apartamento === 'Ignacio 1205', '2 · un mensaje largo que solo menciona otro apartamento no le cambia el suyo');
}

/* 3 · Un pedido sin apartamento es un tema nuevo, nunca el más reciente. */
[['Jev dudoso', {}], ['sin Jev', { sinJev: true }], ['en la voz', { voz: true }]].forEach(([como, x]) => {
  const c = armar(x); if (x.voz) c.X.vcTemaSinJev_ = () => true;
  const r = c.turno('Prepara el reporte de gastos de noviembre para el contador', 'Listo, te lo mando en un rato. ¿Lo quieres en PDF?', { canal: x.voz ? 'llamada' : 'whatsapp' });
  ok(!r.pregunta && r.sel.por === 'nuevo' && r.tema && !['tmi', 'tmc', 'tmh'].includes(r.tema) && c.tema(r.tema).apartamento === '', '3 · ' + como + ': tema nuevo «' + (c.tema(r.tema) || {}).titulo + '» (' + (r.pregunta || r.sel.por) + ')');
});
{ const c = armar({ jev: [{ choice: cu => pref(cu, 'internet'), confianza: 0.93 }] });
  const r = c.turno('Cambia la clave del internet y avísale a la huésped', 'Listo.');
  ok(r.sel.id === 'tmh' && r.sel.por === 'jev', '3 · con Jev seguro («retomamos temas anteriores») sí va a ese tema');
}

/* 4 · Un apartamento nombrado. */
{ const c = armar();
  const r = c.turno('Revisa si ya limpiaron Centro vivo 1106', 'Sí, a las 11.');
  ok(r.sel.id === 'tmc' && r.sel.por === 'nombre' && c.jevs.length === 0, '4 · nombra el apartamento de un tema abierto: ese (' + r.sel.por + ')');
  const rf = c.turno('Otro favor: mándale a la huésped de Centro vivo 1106 la clave de la caja', 'Listo.');
  ok(rf.sel.id === 'tmc' && rf.sel.por === 'nombre', '4 · «Otro favor: …» no es «es un tema nuevo»: va al tema del apartamento que nombra (' + rf.sel.por + ')');
  c.turno('Escríbele a Lucía Prueba', 'Claro. ¿Qué le digo?');   // el tema más reciente espera una respuesta…
  const r2 = c.turno('Agenda la limpieza de Ignacio 1205 para mañana', 'Agendada.');
  const t = c.tema(r2.tema);
  ok(r2.sel.por === 'apto' && t && t.apartamento === 'Ignacio 1205' && !['tmi', 'tmc', 'tmh'].includes(t.id), '4 · …pero un pedido con un apartamento que ningún tema tiene abre el suyo, con ese apartamento (' + r2.sel.por + ')');
}

/* 5 · Un acuse corto va al tema que espera ese sí. */
{ const c = armar(), X = c.X;
  X.TEMA_MEMO_ = null; const t = X.temaLeer_('tmi'); t.espera = 'respuesta'; t.ultimo_paso = 'Borrador listo para la huésped. ¿Lo envío por WhatsApp?'; X.temaGuardar_(t);
  c.turno('Revisa si ya limpiaron Centro vivo 1106', 'Sí, a las 11.');   // otro tema se movió después
  ['mándalo', 'sí', 'ok'].forEach(a => { X.TEMA_MEMO_ = null; const tt = X.temaLeer_('tmi'); tt.espera = 'respuesta'; tt.ultimo_paso = 'Borrador listo para la huésped. ¿Lo envío por WhatsApp?'; X.temaGuardar_(tt);
    const r = c.turno(a, 'Enviado.'); ok(r.sel.id === 'tmi' && r.sel.por === 'acuse', '5 · «' + a + '» → el tema que esperaba ese sí (' + r.sel.por + ')'); });
}

/* 6 · Ningún canal pregunta. */
{ const TEM = leer('temas.js');
  ok(!/¿Esto es para '|TEMA_CANALES_PREGUNTA_|function temaPregunta_|function temaPreguntaSalida_|function temaSePuedePreguntar_|function temaDudaResolver_/.test(TEM), '6 · no existe la función que arma «¿Esto es para A o para B?»');
  ok(!/temaPregunta/.test(leer('agente.js') + leer('chat.js') + leer('Código.js') + leer('vozcierre.js')), '6 · nadie la espera (agente.js, chat.js, Código.js, vozcierre.js)');
  const textos = ['dile que sí, que puede ir el martes', '¿Y lo del 1106?', 'Revisa lo de Ignacio', 'Es un tema nuevo', 'el martes', CHECKIN('HOST-EJ99ZZ')];
  const preg = [];
  ['whatsapp', 'hub', 'app', 'llamada', 'calle'].forEach(canal => textos.forEach(tx => { const c = armar(); const r = c.turno(tx, 'Listo.', { canal }); if (r.pregunta || r.sel.pregunta) preg.push(canal + ': ' + tx); }));
  ok(!preg.length, '6 · en WhatsApp, el Hub, la app, la llamada y el Modo calle, ninguna pregunta (' + (preg[0] || 'ninguna') + ')');
}

/* 7 · Una reserva manual no ofrece la plataforma; fuera de las 24 h sale la plantilla de primer contacto. */
{ const ENV = leer('enviohuesped.js'), AGE = leer('agente.js'), CON = leer('contacto.js');
  const k = {}; vm.createContext(k);
  vm.runInContext(['reservaCodigoNorm_', 'reservaCanales_', 'reservaCanalesNota_'].map(n => sacar(ENV, n)).join('\n'), k);
  k.reservaFila_ = cod => RESERVAS[cod] || null; k.hubInbox_ = () => BANDEJA.concat([{ conv_id: 'conv-ejemplo-3', codigo: 'HOST-EJ56EF', propiedad: 'Z10 - Ignacio - 1105', canal: '' }]);
  const man = k.reservaCanales_('conv-ejemplo-1', 'HOST-EJ12AB'), air = k.reservaCanales_('conv-ejemplo-4', 'HMEJEMPLO1'), sinHoja = k.reservaCanales_('conv-ejemplo-3', '');
  ok(man.plataforma === 'manual' && !man.conPlataforma && air.plataforma === 'Airbnb' && air.conPlataforma && sinHoja.codigo === 'HOST-EJ56EF' && !sinHoja.conPlataforma,
    '7 · los canales de la reserva: manual (hoja o código HOST-… sin plataforma) sin plataforma; Airbnb con la suya');
  const nm = k.reservaCanalesNota_(man, 'whatsapp'), na = k.reservaCanalesNota_(air, 'whatsapp');
  ok(/no la ofrezcas/.test(nm) && !/plataforma \(Airbnb\)/.test(nm) && /la plataforma \(Airbnb\)/.test(na), '7 · si el WhatsApp no sale: a la manual no se le ofrece la plataforma («' + nm.trim() + '»); a la de Airbnb sí');
  ok(/canalesH && !canalesH\.conPlataforma && inp\.canal !== 'whatsapp'\) return \{ error: 'NO SE ENVIÓ: la reserva ' \+ canalesH\.codigo \+ ' es manual/.test(AGE) && AGE.indexOf('canalesH') < AGE.indexOf("if (inp.borrador === true && !/^inq:/.test(rid2))"),
    '7 · enviar_a_huesped se niega a mandar (o a guardar el borrador) por la plataforma de una reserva manual, antes del borrador');
  ok(/reservaCanalesNota_\(canalesH, /.test(AGE), '7 · el error del envío dice solo los canales que la reserva tiene');
  const w = sacar(COD, 'waResponder_');
  ok(/if \(!W\.plantilla\) return waHuespedPrimerContacto_\(wa, texto, nombre\)/.test(w) && /code >= 300 && !abierta && !soc\) \{ const pc = waHuespedPrimerContacto_/.test(w) && !/no hay plantilla configurada/.test(w),
    '7 · a un huésped fuera de las 24 h sin la plantilla para retomar (o si Meta la rechaza): la de primer contacto');
  const q = { llamadas: [] }; vm.createContext(q);
  vm.runInContext(sacar(CON, 'waHuespedPrimerContacto_'), q);
  q.waEnviarAlguien_ = (wa, tx, o) => { q.llamadas.push(o); return { ok: true, modo: 'plantilla', plantilla: 'plantilla de primer contacto' }; };
  const rp = q.waHuespedPrimerContacto_('50255550123', 'Hola Ana, tu check-in…', 'Ana Ejemplo');
  ok(rp.ok && rp.plantilla && q.llamadas[0].forzarPlantilla === true && q.llamadas[0].de === 'Spacio AM' && q.llamadas[0].nombre === 'Ana Ejemplo', '7 · usa waEnviarAlguien_ (plantilla aprobada y el mensaje guardado para cuando responda)');
}

if (fallo) process.exit(1);
console.log('OK: Alma clasifica sola los temas, nunca pregunta «¿A o B?» y usa el apartamento de la reserva');
