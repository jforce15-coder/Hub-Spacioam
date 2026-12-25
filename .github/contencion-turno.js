/* Lo que el huésped escribe mientras Alma avisa de una urgencia (apps-script/Código.js, turnoPendiente_), con dobles,
   sin Google ni internet.
   23-dic-2026: la contención (el aviso de urgencia que Alma manda enseguida, esContencion_) se arma con el hilo de antes.
   Lo que el huésped escribía en esos segundos quedaba ANTES de ella en el hilo; al procesarlo, turnoPendiente_ veía la
   contención al final, creía que «el equipo ya respondió» y el mensaje se cerraba solo, sin que nadie lo leyera.
   Revisa:
   1. un mensaje que quedó antes de la contención sigue pendiente (y su turno lo trae);
   2. la contención al final, sola, no cierra el turno; lo automático sigue igual;
   3. una persona que contesta (también después de la contención) sí cierra el turno;
   4. la contención no cuenta como un automático que «entrega lo que pidió»;
   5. por la plataforma y por WhatsApp, el clasificador sabe que ya salió (contencionReciente_, una sola cuenta).
   node .github/contencion-turno.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const src = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const sacar = n => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };

const CONT = 'Gracias por avisarnos. Ya le pasé tu mensaje al equipo y te escriben por aquí en unos minutos.';
const ctx = { Date, String, esContencion_: t => t === CONT || /hola\.spacioam\.com.*equipo de recepción/.test(t) };
vm.createContext(ctx);
vm.runInContext(sacar('autoResuelve_') + sacar('turnoPendiente_'), ctx);
const t0 = Date.parse('2026-12-23T18:00:00Z'), en = s => new Date(t0 + s * 1000).toISOString();
const G = (s, texto) => ({ tipo: 'guest', created: en(s), texto });
const H = (s, texto, extra) => Object.assign({ tipo: 'host', created: en(s), texto }, extra || {});

/* 1 */
const h1 = [G(0, 'No puedo entrar, el código no abre'), G(20, 'Estoy afuera con mi bebé y empieza a llover'), H(25, CONT, { fuente: 'public_api' })];
const r1 = ctx.turnoPendiente_(h1);
ok(r1.pendiente === true, '1 · lo que escribió mientras Alma mandaba el aviso de urgencia sigue pendiente (no «el equipo ya respondió»)');
ok(r1.turno.length === 2 && r1.turno[1].texto === h1[1].texto, '1 · su turno trae lo que escribió en esos segundos');

/* 2 */
ok(ctx.turnoPendiente_([G(0, 'No hay agua'), H(10, CONT)]).pendiente === true, '2 · la contención sola al final no cierra el turno');
ok(ctx.turnoPendiente_([G(0, 'Hola'), H(10, 'Recordatorio de tu salida', { auto: true })]).pendiente === true, '2 · un automático que no entrega lo pedido sigue sin cerrar el turno (igual que antes)');
ok(ctx.turnoPendiente_([G(0, 'Hola'), H(10, 'Tu WiFi es Casa / 1234')]).pendiente === false, '2 · una respuesta de verdad sigue cerrando el turno (igual que antes)');

/* 3 */
const r3 = ctx.turnoPendiente_([G(0, 'No puedo entrar'), G(20, 'Sigo afuera'), H(25, CONT), H(90, 'Ya te mando el código: 4455')]);
ok(r3.pendiente === false && r3.turno.length === 0, '3 · una persona que contesta después de la contención cierra el turno');

/* 4 */
const ACC = 'Para entrar, llena tu registro en hola.spacioam.com con tu código; al enviarlo, el equipo de recepción lo recibe en minutos.';
const r4 = ctx.turnoPendiente_([G(0, '¿Cuál es el código de acceso?'), G(15, 'Ya estoy en la puerta'), H(20, ACC)]);
ok(r4.pendiente === true && r4.autos.length === 0, '4 · la contención de acceso (con el enlace de Hola) no cuenta como un automático que ya lo resolvió');

/* 5 */
const c5 = { Date, String, esContencion_: ctx.esContencion_, cfg_: k => ({ CONTENCION_HORAS: 6 })[k] };
vm.createContext(c5); vm.runInContext(sacar('contencionReciente_'), c5);
const ya = new Date().toISOString(), viejo = new Date(Date.now() - 8 * 3600000).toISOString();
ok(c5.contencionReciente_([{ tipo: 'guest', texto: 'Sin agua', created: ya }, { tipo: 'host', texto: CONT, created: ya }]) === true, '5 · con la contención de hace un momento: CONTENCION_YA_ENVIADA');
ok(c5.contencionReciente_([{ tipo: 'host', texto: CONT, created: viejo }]) === false && c5.contencionReciente_([{ tipo: 'guest', texto: CONT, created: ya }]) === false, '5 · una de hace horas, o el mismo texto escrito por el huésped, no cuentan');
const pl = sacar('contextoHosp_'), wa = sacar('contextoWA_');
ok(/contencionReciente: contencionReciente_\(hilo\)/.test(pl) && /contencionReciente: contencionReciente_\(hilo\)/.test(wa) && !/contencionReciente: false/.test(wa), '5 · la plataforma y WhatsApp usan la misma cuenta (antes WhatsApp decía siempre «no»: pedía una segunda contención)');

if (fallo) { console.log('::error::Lo que llega mientras Alma avisa de una urgencia se cerraría solo (apps-script/Código.js, turnoPendiente_)'); process.exit(1); }
console.log('OK contención y turno');
