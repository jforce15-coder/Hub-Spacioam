/* La roca y el toque (Juan, 26-nov-2026): «por error tocamos muy seguido el centro, en el estado 1 o en el 2, y eso nos
   lleva al inicio del Hub y hay que volver a hacer todo. Tiene que haber una forma de volver al Hub, pero después de
   ciertos pasos». Revisa, sin navegador, js/sa-nav.js:
   1. saNavToque (una función pura) con la tabla de Juan: en 2 → 1 · en 1 fuera del inicio → inicio · en 1 en el inicio →
      opciones (2) · sin opciones en el inicio → se sacude. Ningún toque simple da «hub».
   2. onSingle y las etiquetas del centro salen de saNavToque; no queda ningún camino de un toque al Hub (goHub/goHome).
   3. Abrir la app (saNavAbre): llegar de fuera sí; recargar, «atrás» o cambiar de página dentro de la misma app, no.
      Al abrir, la roca va abajo al centro y empieza en el estado 2 (abrirAlEntrar), también si la app monta escondida.
   node .github/roca-toque.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-nav.js::' + m); fallo = 1; } };
const NAV = fs.readFileSync(path.join(R, 'js/sa-nav.js'), 'utf8');
function fn(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0) return null;
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return new Function(NAV.slice(i, k + 1) + '; return ' + nombre + ';')();
}

/* 1 · la tabla de Juan */
const toque = fn('saNavToque');
ok(typeof toque === 'function', '1 · sa-nav.js tiene saNavToque (lo que hace un toque simple)');
if (toque) {
  const TABLA = [
    [2, false, true, 's1', 'en 2, fuera del inicio, un toque vuelve a 1'],
    [2, true, true, 's1', 'en 2, en el inicio, un toque vuelve a 1'],
    [1, false, true, 'inicio', 'en 1, fuera del inicio, un toque va al inicio de la app'],
    [1, true, true, 's2', 'en 1, en el inicio, un toque abre las opciones'],
    [1, false, false, 'inicio', 'en 1 sin opciones, fuera del inicio, va al inicio'],
    [1, true, false, 'nope', 'en 1 sin opciones, en el inicio, se sacude (no va al Hub)'],
    [3, true, true, 's1', 'con el abanico de apps, un toque lo cierra'],
    [4, true, true, 's2', 'con la barra y el abanico, un toque cierra el abanico']
  ];
  TABLA.forEach(([S, ini, items, quiere, txt]) => { const r = toque(S, ini, items); ok(r === quiere, `1 · ${txt} (${r})`); });
  let hub = 0;
  [1, 2, 3, 4].forEach((S) => [true, false].forEach((a) => [true, false].forEach((b) => { if (!/^(s1|s2|inicio|nope)$/.test(toque(S, a, b))) hub++; })));
  ok(!hub, '1 · ningún toque simple lleva al Hub');
  /* dos y tres toques sueltos seguidos, desde cualquier lugar, tampoco: */
  let llega = 0;
  [1, 2].forEach((S0) => [true, false].forEach((ini0) => {
    let S = S0, ini = ini0;
    for (let i = 0; i < 6; i++) { const a = toque(S, ini, true); if (a === 'inicio') ini = true; else if (a === 's1') S = 1; else if (a === 's2') S = 2; else if (a !== 'nope') llega++; }
  }));
  ok(!llega, '1 · seis toques sueltos seguidos se quedan en la app');
}

/* 2 · nadie se salta la tabla */
const single = (NAV.match(/function onSingle\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/saNavToque\(st\.S, onHome\(\), hayItems\(\)\)/.test(single) && !/goHub|goHome|irA\(|HUB/.test(single), '2 · onSingle hace lo que dice saNavToque y no va al Hub');
ok(!/function goHub\(|function goHome\(/.test(NAV), '2 · no queda goHub/goHome (el viejo camino de dos toques al Hub)');
ok(/function setCoreLbl\(\) \{[\s\S]{0,200}saNavToque\(/.test(NAV), '2 · las etiquetas del centro salen de saNavToque (dicen lo que va a pasar)');
ok(/E\.face\.dataset\.mode = fan \|\| open \? "close" : "idle"/.test(NAV), '2 · en el estado 2 el centro dice «Cerrar»');
ok(/<b>Doble toque<\/b> · apps y Hub/.test(NAV), '2 · la pista dice que al Hub se va con doble toque');

/* 3 · abrir la app */
const abre = fn('saNavAbre');
ok(typeof abre === 'function', '3 · sa-nav.js tiene saNavAbre (¿esta carga es abrir la app?)');
if (abre) {
  const O = 'https://docs.spacioam.com';
  [
    ['navigate', '', O, null, 'docs', true, 'primera vez en la pestaña, sin referencia'],
    ['navigate', 'https://hub.spacioam.com/', O, 'docs', 'docs', true, 'desde el Hub (otro dominio)'],
    ['navigate', O + '/firmar.html', O, 'docs', 'docs', false, 'otra página de la misma app'],
    ['navigate', 'https://hub.spacioam.com/alma/inicio.html', 'https://hub.spacioam.com', 'alma', 'hub', true, 'de la app de Alma al Hub (mismo dominio, otra app)'],
    ['reload', '', O, 'docs', 'docs', false, 'recargar'],
    ['back_forward', 'https://hub.spacioam.com/', O, 'docs', 'docs', false, 'volver con «atrás»']
  ].forEach(([t, ref, o, prev, app, quiere, txt]) => ok(abre(t, ref, o, prev, app) === quiere, `3 · ${txt}: ${quiere ? 'abre' : 'no abre'}`));
}
const mount = (NAV.match(/mount: function \(c\) \{[\s\S]*?\n    \},/) || [''])[0];
ok(/entrada = spacio\(\) && saNavAbre\(/.test(mount) && /if \(entrada && !\(cfg\.posFija[^\n]*st\.anchor = "bc"/.test(mount), '3 · al abrir, la roca va abajo al centro (salvo un lugar propio)');
ok(/abrirAlEntrar\(\);/.test(mount) && /update: function \(c\) \{[\s\S]*?abrirAlEntrar\(\);[\s\S]*?\n    \},/.test(NAV), '3 · empieza en el estado 2 al montarse o la primera vez que se ve');
const entrar = (NAV.match(/function abrirAlEntrar\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/root\.hidden\) return; entrada = false;/.test(entrar) && /dock\.on \|\| AL\.esc \|\| cfg\.alToques \|\| !hayItems\(\)/.test(entrar) && /setS\(2\)/.test(entrar), '3 · abrirAlEntrar: una vez, solo visible y con opciones; no en el editor, la escena de Alma ni las páginas que cuentan toques');

if (fallo) process.exit(1);
console.log('La roca: ningún toque simple lleva al Hub.');
