/* Lo programado sale en el chat de quien lo pidió (apps-script/Código.js: hubProgramar_ y enviarPropios_), 31-dic-2026.
   Con dobles de la hoja y del envío, cuida que:
   1. en un chat con Alma se programa solo en el propio (la persona sale de la sesión), y sale ahí, a su hora;
   2. al salir se comprueba otra vez de quién es;
   3. lo del equipo sigue igual: reservas, WhatsApp, Instagram y lo editado de Hospitable.
   node .github/programado-su-chat.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), COD = leer('Código.js');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const pieza = (src, n) => { const i = src.indexOf('\nfunction ' + n + '('); if (i < 0) return ''; const una = src.slice(i + 1, src.indexOf('\n', i + 1)); return /\}\s*$/.test(una) ? una : src.slice(i + 1, src.indexOf('\n}\n', i) + 2); };

function caja() {
  const filas = [['cabecera']], salio = [], hosp = [];
  const hoja = { getLastRow: () => filas.length, appendRow: (f) => filas.push(f.map((x) => (typeof x === 'string' ? x.replace(/^'/, '') : x))),   // la hoja se come el apóstrofo
    getRange: (f, c, nf, nc) => ({ getValues: () => filas.slice(f - 1, f - 1 + nf).map((x) => x.slice(c - 1, c - 1 + nc)), getValue: () => filas[f - 1][c - 1], setValue: (v) => { filas[f - 1][c - 1] = v; } }) };
  const c = { console, Date, String, Number, JSON, isNaN, CFG: { TZ: 'x' }, Utilities: { formatDate: () => 'hoy' }, ssAlma_: () => ({ getSheetByName: () => hoja }), hojaCrear_: () => hoja, celdaSegura_: (x) => x,
    adminsOp_: () => [{ email: 'ana@prueba.test', alternos: ['ana2@prueba.test'], principal: true }, { email: 'luis@prueba.test', alternos: [] }], nombreAcceso_: () => '',
    hubResponder_: (id, t) => { salio.push([id, t]); return { ok: true }; }, hosp_: (m, u) => { hosp.push(u); return { code: 200 }; } };
  vm.createContext(c);
  vm.runInContext((COD.match(/^const PROG_[A-Z]+_ = .*$/gm) || []).join('\n') + '\n' + ['hojaProg_', 'filaProp_', 'progChat_', 'enviarPropios_', 'hubProgramar_', 'hubEditarProg_', 'adminPorEmail_'].map((n) => pieza(COD, n)).join('\n') + '\n' + pieza(leer('chat.js'), 'chatSesAdm_'), c);
  return { c, filas, salio, hosp, vence: () => { filas.slice(1).forEach((f) => { f[2] = new Date(Date.now() - 1000).toISOString(); }); c.enviarPropios_(); } };
}
const ANA = { email: 'ana@prueba.test' }, LUIS = { email: 'luis@prueba.test' }, luego = () => new Date(Date.now() + 3600000).toISOString();

/* 1 · En su chat */
let k = caja(); let r = k.c.hubProgramar_('op:ana@prueba.test', 'Recuérdame el gas', luego(), 'Ana', ANA); k.c.enviarPropios_();
ok(r.ok && !k.salio.length, 'un recordatorio propio queda programado y no sale antes de su hora');
k.vence(); ok(k.salio.length === 1 && k.salio[0][0] === 'op:ana@prueba.test' && k.filas[1][4] === 'enviado', 'a su hora sale en su chat, una vez');
k = caja(); r = k.c.hubProgramar_('op:ana2@prueba.test', 'Hola', luego(), 'Ana', { email: 'ana2@prueba.test' }); k.vence(); ok(r.ok && k.salio[0][0] === 'op:ana@prueba.test', 'con su otro correo, sale en su mismo chat');
[['op:ana@prueba.test', LUIS], ['OP:Ana@prueba.test', LUIS], [' op:ana@prueba.test', LUIS], ["'op:ana@prueba.test", LUIS], ['op:luis@prueba.test', ANA], ['op:ana@prueba.test', null], ['op:desarrollo', LUIS]].forEach(([id, ses]) => {
  k = caja(); r = k.c.hubProgramar_(id, 'Hola', luego(), 'Ana', ses); k.vence(); ok(!r.ok && k.filas.length === 1 && !k.salio.length, 'solo en el chat propio: ' + JSON.stringify(id) + ' con ' + (ses ? ses.email : 'nadie')); });

/* 2 · Al salir se comprueba otra vez */
k = caja(); k.filas.push(['', 'op:ana@prueba.test', '', 'Hola', 'pendiente', 'Ana', 'equipo', 'programado desde el hub'], ['', 'op:ana@prueba.test', '', 'Hola', 'pendiente', 'Ana', 'equipo', 'en su chat · op:luis@prueba.test']); k.vence();
ok(!k.salio.length && k.filas.slice(1).every((f) => f[4] === 'error' && /otra vez/.test(f[7])), 'sin saber quién lo pidió, no sale y queda dicho');
k = caja(); k.c.hubProgramar_('op:ana@prueba.test', 'Hola', luego(), 'Ana', ANA);
ok(!k.c.hubEditarProg_('x', 'alma:2', 'Otra cosa', 'Luis', LUIS).ok && k.filas[1][3] === 'Hola' && k.c.hubEditarProg_('x', 'alma:2', 'Adiós', 'Ana', ANA).ok && k.filas[1][3] === 'Adiós', 'el texto lo cambia solo quien lo pidió');

/* 3 · Lo del equipo sigue igual */
['8f1c-reserva', 'wa:50255550000', 'ig:123'].forEach((id) => { k = caja(); r = k.c.hubProgramar_(id, 'Buen viaje', luego(), 'Luis', LUIS); const e = k.c.hubEditarProg_(id, 'alma:2', 'Feliz viaje', 'Ana', ANA); k.vence();
  ok(r.ok && e.ok && k.salio.length === 1 && k.salio[0][0] === id && k.salio[0][1] === 'Feliz viaje', 'una conversación del equipo se programa, se edita y sale: ' + id.split(':')[0]); });
k = caja(); k.filas.push(['', '8f1c-reserva', '', 'Llegada', 'pendiente', 'Luis', 'Instrucciones', 'editado desde el hub']); k.vence(); ok(k.hosp.length === 1 && k.filas[1][4] === 'enviado', 'lo editado de Hospitable sale como siempre');
ok(/case 'programar': return json_\(hubProgramar_\(body\.resId, body\.texto, body\.envio, body\.quien, ses\)\)/.test(COD) && /case 'editarProg': return json_\(hubEditarProg_\([^)]*, ses\)\)/.test(COD), 'la persona sale de la sesión');
process.exit(fallo);
