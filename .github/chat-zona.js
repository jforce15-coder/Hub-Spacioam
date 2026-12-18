/* Prueba de la zona del Chat con Alma (apps-script/chat.js; 2-dic-2026): la página pinta la hora de cada burbuja en la zona
   que manda el Hub. opHilo (chatHilo_) y opEnviar (chatEnviar_) traen zona: la de quien mira, la misma de La jornada
   (jornadaZona_, jornada.js: la guardada, la del calendario de Juan o Guatemala). Con dobles, sin Google.
   node .github/chat-zona.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const JUAN = { email: 'juan@x.test', nombre: 'Juan Prueba', principal: true, tels: [] }, INES = { email: 'ines@x.test', nombre: 'Inés Prueba', principal: false, tels: [] };
function caja(o) {
  o = o || {};
  const props = { JORNADA_ZONAS: JSON.stringify(o.zonas || {}) };
  const ctx = { console: { log() {}, error() {} }, JSON, String, Number, Object, Array, RegExp, Date, Math, isNaN,
    CFG: { TZ: 'America/Guatemala' }, USOM_ESFERAS_: ['Propósito', 'Relaciones', 'Finanzas', 'Health', 'Comunidad', 'Esencia'],
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null }) },
    Utilities: { DigestAlgorithm: { MD5: 'md5' }, computeDigest: (a, s) => Array.from(require('crypto').createHash('md5').update(String(s)).digest()), base64Encode: b => Buffer.from(b).toString('base64') },
    opFilas_: () => [{ id: 'op1', ts: '2026-12-02T14:28:52.000Z', de: 'yo', texto: 'Hola', esfera: 'Propósito' }],
    decChatSinOpciones_: m => m, uiConSuperficie_: m => m, chatTemaNombres_: () => ({}), torPorMensaje_: () => ({}), tvConLinea_: m => m, temaParaChat_: () => null,
    calendarioZonaJuan_: () => o.cal || 'Europe/Madrid', opProcesar_: () => ({ ok: true, yo: { id: 'op2' }, alma: { id: 'op3' } }) };
  vm.createContext(ctx);
  vm.runInContext(leer('chatdicho.js'), ctx, { filename: 'chatdicho.js' });   // lo que se ve en el chat (chatPagina_)
  vm.runInContext(leer('chat.js'), ctx, { filename: 'chat.js' });
  Object.assign(ctx, { chatSesAdm_: () => o.adm || JUAN, esAdminPrincipal_: a => !!(a && a.principal), adminPorEmail_: () => null, chatMigrarDesarrollo_() {} });   // después de chat.js: estos son dobles
  vm.runInContext((leer('jornada.js').match(/^function jornadaClave_[\s\S]*?\n\}\n[\s\S]*?^function jornadaZona_\(adm\) \{[\s\S]*?\n\}/m) || [''])[0], ctx, { filename: 'jornada.js' });
  return ctx;
}
{
  const c = caja();
  const h = c.chatHilo_({}, {});
  ok(h.ok && h.zona === 'Europe/Madrid' && h.mensajes.length === 1, 'opHilo trae zona: la de Juan (su calendario)');
  const e = c.chatEnviar_({}, { texto: 'Hola', canal: 'app' });
  ok(e.ok && e.zona === 'Europe/Madrid', 'opEnviar trae zona también');
  ok(c.chatEnviar_({}, { texto: 'Hola', canal: 'calle' }).zona === 'Europe/Madrid', 'en el Modo calle, igual');
}
{
  const c = caja({ adm: INES });
  ok(c.chatHilo_({}, {}).zona === 'America/Guatemala', 'otro administrador sin zona guardada: Guatemala');
  const clave = c.jornadaClave_(INES), c2 = caja({ adm: INES, zonas: { [clave]: 'America/Bogota' } });
  ok(c2.chatHilo_({}, {}).zona === 'America/Bogota' && c2.chatEnviar_({}, { texto: 'x' }).zona === 'America/Bogota', 'con su zona guardada (robot jornada_zona): esa');
}
{
  const c = caja(); c.opProcesar_ = () => ({ ok: false, error: 'faltan datos' });
  ok(!('zona' in c.chatEnviar_({}, { texto: '' })), 'un error no lleva zona (sale igual que antes)');
  c.jornadaZona_ = () => { throw new Error('x'); };
  ok(c.chatZona_(JUAN) === 'America/Guatemala', 'si la zona falla, Guatemala (el chat no se cae)');
}
process.exit(fallo);
