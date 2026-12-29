/* Prueba de «WhatsApp solo conversación» (Decisión 025: docs/decisiones/025-whatsapp-solo-conversacion.md) con dobles: sin
   internet ni Google. Pasó el 9-dic-2026: a Juan (el administrador principal) le llegaba la plantilla «Hola qué tal, soy Alma…
   ¿Me respondes este mensaje?» una vez por aviso, y lo mismo podía pasarle a cualquiera. Revisa:
   1. al principal, un aviso (sin conversa) no sale por WhatsApp: queda en la app;
   2. al principal, lo que él pidió (conversa) sale como texto con la conversación abierta y, sin ella, no hay plantilla;
   3. a otra persona fuera de las 24 h: la primera vez sale la plantilla; la segunda en menos de 24 h queda guardada sin
      plantilla; pasadas las 24 h, vuelve a poder salir una;
   4. waEnviarAlguien_ al principal sin conversación abierta tampoco manda plantilla;
   5. el respaldo de los avisos de la app (avisowa.js) solo manda resultados, y notificar_ y los botones de decisiones se
      saltan al principal.
   Decisión 025 (docs/decisiones/025-whatsapp-solo-conversacion.md)
   node .github/whatsapp-conversa.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const JUAN = '50255550100', ANA = '50255550188';   // números de prueba, no son los reales
const COD = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const sacar = nombre => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(COD); if (!m) throw new Error('no encontré ' + nombre + ' en Código.js'); return m[0]; };

const props = {}, envios = [], registros = [], abiertas = {};
const dobles = {
  console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
  acortarEnTexto_: t => t, temaEtiquetar_: (w, t) => t, temaMsg_() {},
  fin8_: x => String(x || '').replace(/\D/g, '').slice(-8),
  normTel_: x => String(x || '').replace(/\D/g, ''),
  chatPrincipal_: () => ({ nombre: 'Juan Prueba', email: 'juan@prueba', tels: [JUAN], principal: true }),
  waVentana_: w => !!abiertas[w],
  uf_: (url, op) => { const pl = JSON.parse(op.payload); envios.push(pl); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ messages: [{ id: 'wamid.' + envios.length }] }) }; },
  contactoRegistrar_: (wa, n, t) => { registros.push({ wa, t }); },
  socioSeguro_: () => null, waCfg_: () => ({ phoneId: 'P', token: 'T' }), contactoPlantillaOk_: () => true, masUnoMarcar_() {},
  esEquipoWa_: () => false, personalDe_: () => null, personalPlantillaOk_: () => false, waErrorMeta_: (c, t) => 'meta ' + c
};
const ctx = Object.assign({}, dobles);
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'salidahuesped.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'contacto.js'), 'utf8'), ctx);
vm.runInContext(sacar('waEnviar_') + '\n' + sacar('waPrincipalEs_'), ctx);
Object.assign(ctx, dobles);   // contacto.js trae las suyas (la plantilla aprobada, el personal): mandan los dobles
ctx.PropertiesService.getScriptProperties().setProperty('WA_TOKEN', 'T'); props.WA_PHONE_ID = 'P';
const pend = w => { try { return (JSON.parse(props.WA_PEND || '{}')[ctx.fin8_(w)] || []).length; } catch (e) { return -1; } };

// 1. Aviso al principal: no sale.
let n = envios.length, r = ctx.waEnviar_(JUAN, 'Nuevo aviso de prueba');
ok(r.ok && r.modo === 'app' && envios.length === n, 'al principal, un aviso no sale por WhatsApp (queda en la app)');

// 2. Lo que él pidió: con conversación abierta sale como texto; sin ella, nada de plantilla.
abiertas[JUAN] = true; n = envios.length; r = ctx.waEnviar_(JUAN, 'Aquí está tu reporte', { conversa: true });
ok(r.ok && r.modo === 'texto' && envios.length === n + 1 && envios[n].type === 'text', 'al principal, la respuesta a lo que pidió sale como texto');
abiertas[JUAN] = false; n = envios.length; r = ctx.waEnviar_(JUAN, 'Aquí está tu reporte', { conversa: true });
ok(!r.ok && r.modo === 'app' && envios.length === n, 'al principal sin conversación abierta: ni texto ni plantilla');
ok(pend(JUAN) === 0, 'al principal no se le guarda nada para cuando responda (ya está en la app)');

// 3. Otra persona: una plantilla cada 24 h.
n = envios.length; r = ctx.waEnviar_(ANA, 'Primer aviso');
ok(r.ok && r.modo === 'plantilla' && envios.length === n + 1 && envios[n].type === 'template', 'a otra persona, la primera vez fuera de las 24 h sale la plantilla');
n = envios.length; r = ctx.waEnviar_(ANA, 'Segundo aviso');
ok(r.ok && r.modo === 'guardado' && envios.length === n, 'la segunda en menos de 24 h no manda otra plantilla');
ok(pend(ANA) === 2, 'los dos mensajes quedan guardados para cuando responda');
const ult = JSON.parse(props.WA_TPL_ULT); ult[ctx.fin8_(ANA)] = Date.now() - 25 * 3600000; props.WA_TPL_ULT = JSON.stringify(ult);
n = envios.length; r = ctx.waEnviar_(ANA, 'Tercer aviso');
ok(r.ok && r.modo === 'plantilla' && envios.length === n + 1, 'pasadas las 24 h puede salir otra plantilla');

// 4. waEnviarAlguien_ al principal sin conversación: sin plantilla.
n = envios.length; r = ctx.waEnviarAlguien_(JUAN, 'Hola');
ok(!r.ok && envios.length === n, 'waEnviarAlguien_ no le manda la plantilla al principal');

// 5. Los que avisan: respaldo, notificar_ y decisiones.
const AV = fs.readFileSync(path.join(DIR, 'avisowa.js'), 'utf8'), DEC = fs.readFileSync(path.join(DIR, 'decisiones.js'), 'utf8');
ok(/!!a\.resultado/.test(AV) && /conversa: true/.test(AV), 'el respaldo de los avisos de la app solo manda resultados, como conversación');
ok(/waPrincipalEs_\(whatsapp\)/.test(sacar('notificar_')), 'notificar_ se salta el WhatsApp del principal');
ok(/waPrincipalEs_\(p\.wa\)/.test(DEC), 'los botones de decisiones no van al WhatsApp del principal');
ok(fs.existsSync(path.join(DIR, '..', 'docs', 'decisiones', '025-whatsapp-solo-conversacion.md')), 'la Decisión 025 está escrita');

process.exit(fallo);
