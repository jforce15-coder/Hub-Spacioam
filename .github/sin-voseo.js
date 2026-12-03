/* Prueba con dobles de sinVoseo_ (apps-script/sinvoseo.js; Juan, 3-dic-2026): Alma habla de tú. El texto del agente
   (agCerrarTurno_) y el que va a un huésped (limpiarSalida_) pasan por sinVoseo_, que cambia solo palabras de voseo.
   node .github/sin-voseo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'sinvoseo.js'), 'utf8'), ctx);
const f = ctx.sinVoseo_;
const casos = [
  ['¿Te referís a Jesús mi primo o a Jesús de Nazaret?', '¿Te refieres a Jesús mi primo o a Jesús de Nazaret?'],
  ['Y tú, ¿qué creés? ¿Tenés fe en algo?', 'Y tú, ¿qué crees? ¿Tienes fe en algo?'],
  ['Pero me interesa más saber qué pensás vos.', 'Pero me interesa más saber qué piensas tú.'],
  ['Vos sabés que estoy con vos y para vos.', 'Tú sabes que estoy contigo y para ti.'],
  ['Contame qué necesitás y avisame.', 'Cuéntame qué necesitas y avísame.'],
  ['Mirá, si querés lo hago.', 'Mira, si quieres lo hago.'],
  ['Sos lo máximo.', 'Eres lo máximo.']
];
casos.forEach(([a, b]) => { const r = f(a); ok(r === b, 'voseo a tú: «' + a + '» → «' + r + '»'); });
const iguales = ['Además, después del inglés vamos al país.', '¿Tienes fe? ¿Qué crees tú?', 'Mándale un SOS al equipo.', 'Nosotros y vosotros.', 'Bonjour ! Vos réservations sont confirmées, merci.', 'Olá! Você pode ver vos detalhes, obrigado.', 'Está en el estás bien, mira y espera.', ''];
iguales.forEach(t => ok(f(t) === t, 'no toca lo que ya es de tú ni palabras normales: «' + t + '»'));
ok(f(null) === '' && f(undefined) === '', 'nulo o vacío no truena');
/* Las dos salidas lo usan */
const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8'), cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/function agCerrarTurno_[\s\S]{0,2500}sinVoseo_\(respFinal\)/.test(ag), 'agCerrarTurno_ pasa la respuesta por sinVoseo_');
ok(/function limpiarSalida_[\s\S]{0,600}sinVoseo_\(s\)/.test(cod), 'limpiarSalida_ (huéspedes) pasa el texto por sinVoseo_');
process.exit(fallo);
