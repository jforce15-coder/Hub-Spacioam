/* Prueba: el aviso que la app le pasa a Alma dentro de la llamada no cuenta como palabras de Juan (apps-script/literal.js;
   Juan, 4-dic-2026: el aviso «(Aviso de la app, no lo dije yo: …)» se coló en las palabras de un pedido a Claudio).
   node .github/literal-aviso.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
let transcript = [];
const ctx = {
  console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date,
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'llave' }) },
  uf_: () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ metadata: { start_time_unix_secs: 0 }, transcript }) })
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'literal.js'), 'utf8'), ctx);

const aviso = '(Aviso de la app, no lo dije yo: dímelo ahora en una o dos frases, sin preguntarme si quiero oírlo: «Tengo un borrador listo. ¿Lo envío?». Luego sigue escuchando.)';
const juan = 'Las notificaciones y las llamadas deben ir en un solo canal.';
const pegado = ctx.literalCortar_(juan + '\n' + aviso + '\nY que muevan a Alma.');
ok(!/Aviso de la app/i.test(pegado), 'el aviso pegado al texto de Juan se quita (' + pegado + ')');
ok(pegado.indexOf(juan) === 0 && /Y que muevan a Alma\.$/.test(pegado), 'lo de Juan, antes y después del aviso, queda tal cual');
ok(ctx.literalCortar_(juan) === juan, 'sin aviso, el texto no cambia');

transcript = [{ role: 'user', message: juan, time_in_call_secs: 1 }, { role: 'agent', message: 'Te escucho.', time_in_call_secs: 2 },
  { role: 'user', message: aviso, time_in_call_secs: 20 }, { role: 'user', message: 'Pensé que ya se había enviado.', time_in_call_secs: 30 }];
const lit = ctx.literalDeLlamada_('conv_abc', 0);
ok(!/Aviso de la app/i.test(lit), 'en la transcripción de la llamada, el turno del aviso no cuenta');
ok(lit === juan + '\nPensé que ya se había enviado.', 'los turnos de Juan quedan en orden (' + JSON.stringify(lit) + ')');

process.exit(fallo);
