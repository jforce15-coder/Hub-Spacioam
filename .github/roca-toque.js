/* La roca y el toque (Juan, 26-nov-2026): «por error tocamos muy seguido el centro, en el estado 1 o en el 2, y eso nos
   lleva al inicio del Hub y hay que volver a hacer todo. Tiene que haber una forma de volver al Hub, pero después de
   ciertos pasos». Y luego: «el doble tap es el que debería ayudarnos a ir subiendo en la jerarquía: Hub → web app →
   las páginas dentro». Revisa, sin navegador, js/sa-nav.js:
   1. saNavToque (una función pura) con la tabla de Juan: en 1 → opciones (2), en el inicio o fuera · en 2 → 1 · sin
      opciones: fuera del inicio → inicio, en el inicio → se sacude. Ningún toque simple da «hub».
   1b. saNavDoble: en una página → inicio de la app · en el inicio de una web app → Hub · en el inicio del Hub → el abanico
      de conversaciones relevantes (Juan, 27-nov-2026, #1102 R = A; las apps quedan en su botón «Apps» del abanico) ·
      en el inicio de una app que no es de Spacio AM → se sacude. Dos dobles toques desde una página de Hola → Hub.
   2. onSingle y las etiquetas del centro salen de saNavToque; onDouble de saNavDoble; goHub solo lo llama onDouble.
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
    [1, false, true, 's2', 'en 1, fuera del inicio, un toque abre las opciones'],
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

/* 1b · el doble toque sube un nivel */
const doble = fn('saNavDoble');
ok(typeof doble === 'function', '1b · sa-nav.js tiene saNavDoble (lo que hace un doble toque)');
if (doble) {
  [
    [false, false, true, 'inicio', 'en una página de Hola, doble toque va al inicio de Hola'],
    [true, false, true, 'hub', 'en el inicio de Hola, doble toque va al Hub'],
    [false, true, true, 'inicio', 'en una pantalla del Hub, doble toque va al inicio del Hub'],
    [true, true, true, 'conv', 'en el inicio del Hub (la cima), doble toque abre el abanico de conversaciones relevantes (#1102 R = A)'],
    [false, false, false, 'inicio', 'en una página de una app que no es de Spacio AM, va a su inicio'],
    [true, false, false, 'nope', 'en el inicio de una app que no es de Spacio AM, se sacude']
  ].forEach(([ini, hub, sp, quiere, txt]) => { const r = doble(ini, hub, sp); ok(r === quiere, `1b · ${txt} (${r})`); });
  /* dos dobles toques desde una página interna de Hola: inicio de Hola → Hub */
  let lugar = 'hola:pagina'; const pasos = [];
  for (let i = 0; i < 2; i++) {
    const [app, pag] = lugar.split(':'), a = doble(pag === 'inicio', app === 'hub', true); pasos.push(a);
    lugar = a === 'inicio' ? app + ':inicio' : a === 'hub' ? 'hub:inicio' : lugar;
  }
  ok(pasos.join('>') === 'inicio>hub' && lugar === 'hub:inicio', `1b · dos dobles toques desde una página de Hola: inicio de Hola → Hub (${pasos.join(' → ')})`);
}

/* 2 · nadie se salta la tabla */
const single = (NAV.match(/function onSingle\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/saNavToque\(st\.S, onHome\(\), hayItems\(\)\)/.test(single) && !/goHub|goHome|irA\(|HUB/.test(single), '2 · onSingle hace lo que dice saNavToque y no va al Hub');
const dbl = (NAV.match(/function onDouble\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/saNavDoble\(onHome\(\), cfg\.app === "hub", spacio\(\)\)/.test(dbl) && /goHub\(\)/.test(dbl), '2 · onDouble hace lo que dice saNavDoble');
/* 2b · el abanico de conversaciones (#1102 T3): lo abre solo el doble toque en la cima; un toque o doble toque lo cierra;
   sin servidor (o sin permiso) vuelve el abanico de apps; y las apps siguen a un toque desde ahí. */
ok(/else if \(a === "conv"\) convAbrir\(\);/.test(dbl) && /if \(CV\.on\) \{ convCerrar\(\); return; \}/.test(dbl) && /if \(CV\.on\) \{ convCerrar\(\); return; \}/.test(single), '2b · el doble toque en la cima abre el abanico de conversaciones; un toque o doble toque lo cierra');
const cvA = (NAV.match(/function convAbrir\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/op: "relevantes"/.test(cvA) && /openFan\("apps"\)/.test(cvA) && /sa_conv_relev/.test(cvA), '2b · convAbrir pide «relevantes», guarda lo último y, sin datos ni permiso, abre las apps');
ok(/cv-apps[\s\S]{0,120}openFan\("apps"\)/.test(NAV) && /Todas las conversaciones →/.test(NAV) && /conversaciones\.html\?vista=todas/.test(NAV), '2b · el abanico trae «Todas las conversaciones →» (vista B) y «Apps»');
ok((NAV.match(/(?<!function )goHub\(\)/g) || []).length === 1 && !/function goHome\(/.test(NAV), '2 · goHub solo lo llama onDouble (ningún otro camino al Hub)');
ok(/function setCoreLbl\(\) \{[\s\S]{0,200}saNavToque\(/.test(NAV), '2 · las etiquetas del centro salen de saNavToque (dicen lo que va a pasar)');
ok(/E\.face\.dataset\.mode = fan \|\| open \? "close" : "idle"/.test(NAV), '2 · en el estado 2 el centro dice «Cerrar»');
ok(/<b>Toca<\/b> · opciones<\/span><span><b>Doble toque<\/b> · atrás \(inicio → Hub\)<\/span><span><b>Mantén<\/b> · mover/.test(NAV), '2 · la pista dice: Toca · opciones · Doble toque · atrás (inicio → Hub) · Mantén · mover');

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
console.log('La roca: ningún toque simple lleva al Hub; el doble toque sube un nivel.');
