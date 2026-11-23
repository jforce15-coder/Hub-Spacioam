/* Despedida única (Juan, 19-nov-2026: «solo te puedes despedir una vez, a menos que haya una interrupción del usuario
   antes de cortar la llamada… Si el usuario no responde, cuelgas. Hay que colgar la llamada porque no estás colgando»).
   1. La voz del Hub tiene la regla DESPEDIDA ÚNICA: una sola despedida y, si luego calla o solo responde otra cortesía,
      end_call sin hablar; solo una interrupción con algo nuevo abre otra despedida. Con conversación continua no se despide.
      23-nov-2026 (Juan: «Alma se despide pero nunca cuelga la llamada»; «se despide una sola vez, después silencio y debe
      desconectar», en todos los modos): la despedida va con end_call en el mismo turno, también en Modo calle y
      conferencia cuando Juan cierra; el silencio en esos modos lo sigue cerrando la app.
      La espera de unos segundos la dan el turno de ElevenLabs y, en la app de iPhone, su reloj tras la despedida.
   2. La descripción de end_call y el SILENCIO LARGO dicen lo mismo (también en la app de Alma: antes solo «fuera de la app»).
   3. La fuente única (playbooks/alma.json → almafuente.js) dice lo mismo.
   node .github/despedida-unica.js [carpeta apps-script] */
const fs = require('fs'), path = require('path');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const VOZ = fs.readFileSync(path.join(DIR, 'voz.js'), 'utf8');
const regla = n => (VOZ.match(new RegExp("'· " + n + "[^\\n]*")) || [''])[0];

const du = regla('Nunca cuelgues tú primero');
ok(/DESPEDIDA ÚNICA \(en todos los modos\): cuando la persona se despide o dice que es todo, te despides UNA sola vez, corto, con end_call en ese mismo turno/.test(du), '1 · una sola despedida, con end_call en el mismo turno, en todos los modos');
ok(/Si tras tu despedida solo responde otra cortesía, end_call sin hablar/.test(du), '1 · si tras la despedida solo responde otra cortesía, cuelga sin hablar');
ok(/\(otra solo si te interrumpe con algo nuevo\)/.test(du), '1 · solo una interrupción con algo nuevo abre otra despedida');
ok(/CONVERSACIÓN CONTINUA no te despides por tu cuenta ni cuelgas por un silencio/.test(du), '1 · con conversación continua no se despide por su cuenta ni cuelga por un silencio (Modo calle y conferencia)');

const ec = (VOZ.match(/end_call: '[^\n]*/) || [''])[0];
ok(/DESPEDIDA ÚNICA[^']*úsala sin decir nada más; nunca te despidas dos veces/.test(ec), '2 · la descripción de end_call: tras la despedida sin respuesta, cuelga sin hablar');
ok(/siempre en el mismo turno de tu despedida/.test(ec) && /\(«Listo, queda así\. Que descanses\.»\) y úsala ahí mismo/.test(ec), '2 · la descripción de end_call: se usa en el mismo turno de la despedida');
const sl = regla('SILENCIO LARGO');
ok(/aquí estoy»\) y end_call en ese mismo turno\./.test(sl) && !/fuera de la app de Alma, usa end_call/.test(sl), '2 · SILENCIO LARGO: la despedida va con end_call en el mismo turno, también en la app');

const pb = fs.readFileSync(path.join(DIR, '..', 'playbooks', 'alma.json'), 'utf8'), af = fs.readFileSync(path.join(DIR, 'almafuente.js'), 'utf8');
const vd = /Despídete una vez, corto y cálido, y cuelga ahí mismo\. Si luego solo responde otra cortesía, cuelga sin decir más/;
ok(vd.test(pb) && vd.test(af), '3 · la fuente única (v_despedida) dice lo mismo y almafuente.js está al día');
process.exit(fallo);
