/* Prueba de «ya llené el registro» con Hola sin registro (apps-script/registrodicho.js), con dobles: sin internet, sin
   Hospitable, sin Hola ni Google. Corrección del 11-dic-2026: un huésped dijo «ya llené la form», Hola no tenía su
   registro (había llenado el formulario viejo de Google) y Alma le confirmó «qué bueno que ya lo tienes listo…».
   Recepción no lo dejó pasar. Textos inventados ({nombre}, sin huéspedes reales).
   1. registroDiceLleno_: detecta cuando el huésped afirma que ya lo llenó (español e inglés) y no cuando pregunta,
      niega o habla de otra cosa.
   2. registroConfirmado_: detecta el borrador que confirma el registro; la instrucción condicional de la sección 9
      («una vez lo envíes…») y la negación no cuentan.
   3. registroDichoAplica_: solo con FORM_STATUS=pendiente, con reserva, sin ROJO; si Hola ya lo tiene (lectura nueva),
      sigue como siempre.
   4. Al equipo: AMARILLO con la nota, como decisión (decisionCrear_), sin nada al huésped; en SOMBRA no se crea la decisión.
   5. El cableado en procesarTurno_ y la línea en las reglas fijas del redactor (solo el chat escrito: la sección 9 de
      PROMPT_REDACTOR también llega a la voz, que no se toca).
   node .github/registro-dicho.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0, n = 0; const ok = (c, m) => { n++; if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
function sacar(inicio) {
  const i = COD.indexOf(inicio); if (i < 0) throw new Error('no encontré ' + inicio + ' en Código.js');
  let j = COD.indexOf('{', i), k = 0;
  for (; j < COD.length; j++) { if (COD[j] === '{') k++; else if (COD[j] === '}' && --k === 0) break; }
  return COD.slice(i, j + 1);
}

let HOLA = [], DECISIONES = [], ENVIADOS = [], LOGS = [], PASOS = [];
const ctxVm = { console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date,
  C: { message_id: 3 },
  CacheService: { getScriptCache: () => ({ remove() {}, get() { return null; }, put() {} }) },
  formsOk_: () => HOLA.slice(),
  decisionCrear_: (c, origen, motivo) => { DECISIONES.push({ c, origen, motivo }); return { id: 'dc1', ya: false }; },
  enviarCanal_: (c, t) => { ENVIADOS.push(t); return { code: 200 }; },
  log_: (c, r, a) => { LOGS.push({ nivel: c.nivel, razon: c.razon, respuesta: r, accion: a }); },
  paso_: (k, t) => { PASOS.push(t); } };
vm.createContext(ctxVm);
vm.runInContext(fs.readFileSync(path.join(DIR, 'registrodicho.js'), 'utf8'), ctxVm);
const F = ctxVm;

/* 1. Lo que dice el huésped */
['ya llené la form', 'Ya llene el formulario', 'Hola, ya lo llené', 'ya lo llene', 'Ya completé el registro, gracias',
  'ya envié el formulario', 'Ya hicimos el registro de llegada', 'El formulario ya lo llené ayer', 'el formulario, ya lo llené',
  'Ya me registré', 'ya nos registramos', 'He completado el formulario de check in', 'ya está lleno el formulario',
  'Ya llené la form pero no me llegó nada', 'Buenas tardes. Ya mandamos el registro. ¿A qué hora podemos llegar?',
  'I filled the form', 'I filled it out this morning', 'I already completed the registration', 'We have submitted the check-in form', 'The form is done',
  "I've filled out the form already", 'Just sent the registration', 'I already registered'
].forEach(t => ok(F.registroDiceLleno_(t), 'afirma que ya lo llenó: «' + t + '»'));
['¿Dónde lleno el formulario?', 'Todavía no he llenado el registro', 'No pude llenar el formulario', 'Mañana lleno el formulario',
  '¿Quieren que llene el formulario hoy?', '¿Ya está listo mi registro?', 'Ya llegamos al edificio', 'Ya envié mi pasaporte',
  'Ya hice el pago', '¿Quieres que lo llene yo?', '¿Necesito llenar algo antes de llegar?', 'Voy a completar el registro esta noche',
  "I haven't filled the form yet", 'Where do I fill the form?', 'Can you send me the registration link?', 'We are done for today',
  'Is the form done?', 'Hola, a qué hora es el check in?'
].forEach(t => ok(!F.registroDiceLleno_(t), 'no afirma nada: «' + t + '»'));

/* 2. Lo que no puede salir */
const CASO = 'Hola {nombre}, qué bueno que ya lo tienes listo. El equipo recibe el registro y con eso el edificio queda notificado de tu llegada.';
ok(F.registroConfirmado_(CASO), 'el borrador del caso real se detecta');
['Recibimos tu registro, todo en orden.', 'Tu registro ya está completo.', 'Ya avisamos al edificio de tu llegada.', 'El edificio ya quedó notificado.',
  'Gracias por llenar el formulario.', 'Ya estás registrado, nos vemos mañana.', 'Your registration is complete.', 'We received your form, thanks!',
  'Thanks for filling out the form.', 'The building has been notified.', "You're all registered."
].forEach(t => ok(F.registroConfirmado_(t), 'confirma el registro: «' + t + '»'));
['Para avisar al edificio, llena el registro en hola.spacioam.com con el código de tu reserva.',
  'Una vez lo envíes, el equipo de recepción lo recibe en unos minutos y el edificio queda notificado.',
  'Cuando completes el registro, el edificio queda notificado.', 'Todavía no recibimos tu registro: llénalo en hola.spacioam.com.',
  'En Hola no aparece tu registro, ¿lo puedes llenar ahí?', 'Once you complete the form, the building is notified.',
  "We haven't received your registration yet.", 'El check-in es a partir de las 15:00.', 'Con gusto, el WiFi es RedPrueba.'
].forEach(t => ok(!F.registroConfirmado_(t), 'no confirma: «' + t + '»'));

/* 3. Cuándo se aplica */
const base = () => ({ formStatus: 'pendiente', codigo: 'HMPRUEBA1', texto: 'ya llené la form', nivel: 'VERDE', razon: 'acuse', modo: 'AUTO', resId: 'r1', huesped: '{nombre}' });
HOLA = [];
let r = F.registroDichoAplica_(base());
ok(r && r.motivo === 'dice' && r.nota === F.REG_DICHO_NOTA_, 'pendiente + «ya llené la form»: va al equipo con la nota');
ok(/hola\.spacioam\.com/.test(F.REG_DICHO_NOTA_) && /viejo de Google/.test(F.REG_DICHO_NOTA_), 'la nota dice qué revisar y dónde pedirle que lo llene');
ok(!F.registroDichoAplica_(Object.assign(base(), { formStatus: 'completo' })), 'con el registro completo: sigue como siempre');
ok(!F.registroDichoAplica_(Object.assign(base(), { sinReserva: true, esWA: true })), 'WhatsApp sin reserva: no se toca');
ok(!F.registroDichoAplica_(Object.assign(base(), { nivel: 'ROJO' })), 'ROJO (no puede entrar): manda manejarRojo_, no esto');
ok(!F.registroDichoAplica_(Object.assign(base(), { texto: '¿A qué hora es el check in?' })), 'otra pregunta: sigue como siempre');
HOLA = ['HMPRUEBA1'];
const cFresco = base();
ok(!F.registroDichoAplica_(cFresco) && cFresco.formStatus === 'completo', 'si Hola ya lo tiene al leerlo otra vez (lo acaba de enviar): sigue como siempre');
HOLA = [];
r = F.registroDichoAplica_(Object.assign(base(), { texto: '¿Cómo llego al edificio?' }), CASO);
ok(r && r.motivo === 'confirma', 'red de seguridad: el borrador que confirma no sale aunque el huésped no lo haya dicho así');
ok(!F.registroDichoAplica_(base(), 'Para avisar al edificio, llena el registro en hola.spacioam.com con el código de tu reserva.'), 'un borrador que pide llenarlo en Hola sí sale');

/* 4. Al equipo, nada al huésped */
DECISIONES = []; ENVIADOS = []; LOGS = []; PASOS = [];
let marcado = null; const marcar = (estado, nota) => { marcado = { estado, nota }; };
const c4 = base();
F.registroDichoCerrar_(c4, { v: [0, 0, 0, 'msg1'] }, marcar, 'r1', '');
ok(c4.nivel === 'AMARILLO' && c4.razon.indexOf(F.REG_DICHO_NOTA_) === 0, 'queda AMARILLO con la nota interna');
ok(DECISIONES.length === 1 && DECISIONES[0].motivo === F.REG_DICHO_NOTA_ && DECISIONES[0].origen === 'registro' && DECISIONES[0].c.msgId === 'msg1', 'va al equipo como decisión (decisionCrear_) con la nota');
ok(ENVIADOS.length === 0, 'no se envía nada al huésped');
ok(marcado && marcado.estado === 'borrador' && LOGS.length === 1 && LOGS[0].respuesta === '' && !/^ENVIADO/.test(LOGS[0].accion), 'la fila queda en borrador y el registro dice que no se respondió');
DECISIONES = []; LOGS = [];
F.registroDichoCerrar_(Object.assign(base(), { modo: 'SOMBRA' }), { v: [0, 0, 0, 'msg2'] }, marcar, 'r1', CASO);
ok(DECISIONES.length === 0 && marcado.estado === 'sombra' && /^RETENIDO/.test(LOGS[0].accion), 'en SOMBRA solo se anota (sin decisión) y el borrador queda retenido');

/* 5. El cableado */
const pt = sacar('function procesarTurno_(');
const iPre = pt.indexOf('registroDichoAplica_(ctx)'), iSil = pt.indexOf("marcarTodos('silencio', cls.razon)"), iRojo = pt.indexOf("if (ctx.nivel === 'ROJO')"), iRed = pt.indexOf('redactarVerificado_(ctx)');
ok(iPre > 0 && iPre < iSil && iPre < iRojo && iPre < iRed, 'procesarTurno_ mira lo que dice el huésped antes de callar, de ROJO y de redactar');
const iPost = pt.indexOf('registroDichoAplica_(ctx, borrador)'), iBor = pt.indexOf('const borrador = red.texto'), iEnvio = pt.indexOf("estado: 'esperando_envio'");
ok(iPost > iBor && iPost < iEnvio && pt.indexOf("ctx.modo === 'AUTO' && !red.ok") > iPost, 'y revisa el borrador antes de que AUTO lo deje listo para enviar');
ok((pt.match(/return registroDichoCerrar_\(/g) || []).length === 2, 'las dos salidas cierran el turno con registroDichoCerrar_');
const fijas = (COD.match(/const REGLAS_FIJAS_REDACTOR = '([\s\S]*?)';\n/) || [])[1] || '';
ok(/REGISTRO PENDIENTE: con FORM_STATUS=pendiente nunca confirmes que el registro está listo/.test(fijas), 'las reglas fijas del redactor dicen que con FORM_STATUS=pendiente nunca confirma el registro');
const s9 = COD.slice(COD.indexOf('9. LLEGADA Y REGISTRO'), COD.indexOf('10. PORTAL'));
ok(!/nunca confirmes que el registro/.test(s9), 'la regla no va en la sección 9: esa base también llega al prompt de voz (no se toca)');

console.log(fallo ? 'Falla' : 'OK registro-dicho (' + n + ' casos)');
process.exit(fallo);
