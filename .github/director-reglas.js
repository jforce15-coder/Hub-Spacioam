/* Modo director: mundo 3D (Juan, 24-dic-2026; registro pjmy1i0g8g95). Una sola pieza decide: js/director-reglas.js.
   Esta revisión, sin red ni navegador, corre la pieza y compara:
   - el orden de un director de verdad: Maqueta → Ensayo → Rodaje → Revisión, sin saltarse un paso;
   - los topes de una toma (dentro del set, de 3 a 8 s, 12 tomas como mucho) y que lo guardado roto se arregla solo;
   - la voz: las frases que debe entender Y las que NO (una pregunta no mueve nada, «no» no cambia la luz), en igual número;
   - la página no decide por su cuenta: alma/director.html usa la pieza y no tiene su propia lista de palabras.
   Uso: node .github/director-reglas.js */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
let fallas = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { fallas++; console.log('::error::✗ ' + m); } };
const D = require(path.join(RAIZ, 'js/director-reglas.js'));

// 1) El orden de los pasos
let p = D.nuevo();
ok(D.PASOS.join(',') === 'maqueta,ensayo,rodaje,revision', 'los pasos van Maqueta, Ensayo, Rodaje, Revisión');
ok(D.puedePaso(p, 'maqueta').ok, 'la Maqueta abre siempre');
ok(!D.puedePaso(p, 'ensayo').ok && /Maqueta/.test(D.puedePaso(p, 'ensayo').falta), 'sin tomas no se ensaya, y dice qué hacer');
ok(!D.puedePaso(p, 'rodaje').ok, 'sin tomas no se rueda');
let r = D.agregarToma(p, { x: 3, z: -4, rumbo: 1, plano: 'general', seg: 6 });
p = r.plan;
ok(r.toma && r.toma.n === 1 && p.tomas.length === 1, 'agregar una toma le pone el número 1');
ok(D.puedePaso(p, 'ensayo').ok && D.puedePaso(p, 'rodaje').ok, 'con una toma se ensaya y se rueda');
ok(!D.puedePaso(p, 'revision', 0).ok && D.puedePaso(p, 'revision', 1).ok, 'la Revisión abre solo con una toma grabada');
ok(!D.puedePaso(p, 'otro').ok, 'un paso que no existe no abre');

// 2) Topes y lo guardado roto
r = D.agregarToma(p, { x: 999, z: -999, rumbo: -1, plano: 'gigante', seg: 40 });
const t2 = r.toma;
ok(t2.x === D.MUNDO && t2.z === -D.MUNDO, 'una toma fuera del set queda en su borde');
ok(t2.seg === D.SEG_MAX && t2.plano === 'medio' && t2.rumbo >= 0 && t2.rumbo < 2 * Math.PI, 'segundos con tope, plano desconocido es medio, rumbo entre 0 y 2π');
p = r.plan;
ok(D.cambiarToma(p, 1, { seg: 1 }).tomas[0].seg === D.SEG_MIN, 'una toma no dura menos de 3 s');
ok(D.cambiarToma(p, 9, { seg: 4 }).tomas.length === 2, 'cambiar una toma que no existe no inventa otra');
let lleno = D.nuevo();
for (let i = 0; i < D.TOPE_TOMAS; i++) lleno = D.agregarToma(lleno, { x: i, z: 0 }).plan;
const extra = D.agregarToma(lleno, { x: 0, z: 0 });
ok(extra.error && extra.plan.tomas.length === D.TOPE_TOMAS, 'no pasa de ' + D.TOPE_TOMAS + ' tomas y dice qué hacer');
const q = D.quitarToma(lleno, 3);
ok(q.tomas.length === D.TOPE_TOMAS - 1 && q.tomas.map(t => t.n).join(',') === Array.from({ length: D.TOPE_TOMAS - 1 }, (_, i) => i + 1).join(','), 'quitar una toma renumera las demás');
const roto = D.normalizar({ luz: 'verde', tomas: [{ x: 'a', z: null, seg: 'x' }, null] });
ok(roto.luz === 'atardecer' && roto.tomas.length === 2 && roto.tomas[0].x === 0 && roto.tomas[0].seg === 5, 'lo guardado roto vuelve a un plan válido');
ok(D.normalizar(null).tomas.length === 0 && D.normalizar('basura').tomas.length === 0, 'nada guardado es un plan vacío');
ok(D.duracion(p) === 6 + 8 && D.tiempo(65) === '1:05' && D.tiempo(-3) === '0:00', 'duración y reloj');
ok(Math.abs(D.rumboHacia(0, 0, 0, 10)) < 1e-6 && Math.abs(D.rumboHacia(0, 0, 10, 0) - Math.PI / 2) < 1e-3, 'el rumbo mira hacia el punto');

// 3) La voz: lo que SÍ entiende…
const si = [
  ['luz de atardecer', { que: 'luz', luz: 'atardecer' }],
  ['que se haga de noche', { que: 'luz', luz: 'noche' }],
  ['pon la luz de mañana', { que: 'luz', luz: 'manana' }],
  ['Mediodía', { que: 'luz', luz: 'mediodia' }],
  ['acción', { que: 'accion' }],
  ['¡Corte!', { que: 'corte' }],
  ['nueva toma', { que: 'toma_nueva' }],
  ['ve a la toma 3', { que: 'ir', n: 3 }],
  ['toma dos', { que: 'ir', n: 2 }],
  ['siguiente toma', { que: 'ir', n: 2 }, { toma: 1 }],
  ['más cerca', { que: 'plano', plano: 'cerca' }, { plano: 'medio' }],
  ['más lejos', { que: 'plano', plano: 'medio' }, { plano: 'cerca' }],
  ['plano general', { que: 'plano', plano: 'general' }],
  ['ocho segundos', { que: 'seg', seg: 8 }],
  ['que dure 20 segundos', { que: 'seg', seg: 8 }],
  ['ensayemos', { que: 'paso', paso: 'ensayo' }],
  ['rodemos', { que: 'paso', paso: 'rodaje' }],
  ['esa es la buena', { que: 'buena' }],
  ['quita la toma 2', { que: 'quitar', n: 2 }],
  ['gira a la izquierda', { que: 'girar', lado: -1 }]
];
// …y lo que NO debe entender (igual número de casos).
const no = [
  '¿cómo va la toma?',
  'no quiero de noche',
  'cuántas tomas llevo',
  'hola alma',
  'gracias',
  'que tal se ve',
  'sin atardecer por favor',
  'el actor camina',
  '',
  'mmm',
  'pon música',
  '¿por qué se ve oscuro?',
  'está bonito',
  'nunca de noche',
  'llama a recepción',
  'apaga todo',
  'luz para la foto',
  'después vemos',
  'ok',
  'qué hora es'
];
ok(si.length === no.length, 'igual número de frases que sí (' + si.length + ') y que no (' + no.length + ')');
si.forEach(([f, esp, ctx]) => {
  const got = D.entender(f, ctx);
  ok(got && Object.keys(esp).every(k => got[k] === esp[k]), '«' + f + '» → ' + JSON.stringify(esp) + (got ? '' : ' (no lo entendió)'));
});
no.forEach(f => ok(D.entender(f, {}) === null, '«' + f + '» no mueve nada' + (D.entender(f, {}) ? ' (dio ' + JSON.stringify(D.entender(f, {})) + ')' : '')));

// 4) Las sugerencias se entienden (tocar una es lo mismo que decirla)
['maqueta', 'ensayo', 'rodaje', 'revision'].forEach(paso => {
  const ctx = { tomas: 2, toma: 1, luz: 'atardecer', grabando: paso === 'rodaje' && false };
  const lista = D.sugerencias(paso, ctx);
  ok(lista.length >= 1 && lista.length <= 4, 'el paso ' + paso + ' tiene de 1 a 4 sugerencias');
  lista.forEach(s => ok(D.entender(s, ctx), 'la sugerencia «' + s + '» de ' + paso + ' se entiende'));
});
ok(D.sugerencias('rodaje', { grabando: true }).join() === 'Corte', 'grabando, la única sugerencia es «Corte»');

// 5) La página usa la pieza y no decide sola
const html = fs.readFileSync(path.join(RAIZ, 'alma/director.html'), 'utf8');
ok(/<script src="\.\.\/js\/director-reglas\.js\?v=[^"]+"><\/script>/.test(html), 'alma/director.html carga js/director-reglas.js con su ?v=');
ok(/D\.entender\(/.test(html) && /D\.puedePaso\(/.test(html), 'la página pregunta a la pieza qué entiende y si puede pasar');
ok(!/fetch\(/.test(html), 'el Modo director no manda nada fuera del aparato (sin fetch)');
ok(/data-una-pantalla/.test(html) && /viewport-fit=cover/.test(html), 'una sola pantalla en el teléfono');

if (fallas) { console.log('::error::' + fallas + ' revisión(es) del Modo director fallaron'); process.exit(1); }
console.log('Modo director: todo bien');
