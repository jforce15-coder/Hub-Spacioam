/* La roca y el toque (Juan, 26-nov-2026): «por error tocamos muy seguido el centro, en el estado 1 o en el 2, y eso nos
   lleva al inicio del Hub y hay que volver a hacer todo. Tiene que haber una forma de volver al Hub, pero después de
   ciertos pasos». Y luego: «el doble tap es el que debería ayudarnos a ir subiendo en la jerarquía: Hub → web app →
   las páginas dentro». Revisa, sin navegador, js/sa-nav.js:
   1. saNavToque (una función pura) con la tabla de Juan: en 1 → opciones (2), en el inicio o fuera · en 2 → 1 · sin
      opciones: fuera del inicio → inicio, en el inicio → se sacude. Ningún toque simple da «hub».
   1b. saNavDoble: en una página → inicio de la app · en el inicio de una web app → Hub · en el inicio del Hub (el bento)
      → el abanico de apps · en el inicio de una app que no es de Spacio AM → se sacude. Dos dobles toques desde una
      página de Hola → Hub. El abanico de conversaciones relevantes (#1102) SOLO donde se miran las conversaciones: la vista
      Alma del Hub, la Bandeja y Conversaciones (Juan, 27-nov-2026: «si estamos en el bento box principal […] debería de
      mostrar directamente las apps»). La lista vive en saNavDoble; onDouble y la etiqueta le pasan dondeEstoy().
   2. onSingle y las etiquetas del centro salen de saNavToque; onDouble de saNavDoble; goHub solo lo llama onDouble.
   3. Abrir la app (saNavAbre): llegar de fuera sí; recargar, «atrás» o cambiar de página dentro de la misma app, no.
      Al abrir, la roca va abajo al centro y empieza en el estado 2 (abrirAlEntrar), también si la app monta escondida.
   4. Las páginas de Alma de la lista de saNavDoble (la Bandeja y Conversaciones) montan la roca de verdad, sin piedra de
      adorno (Juan, 27-nov-2026: A).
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
  /* la tabla de Juan (27-nov-2026): inicio del Hub → apps · vista Alma del Hub, Bandeja o Conversaciones → conv ·
     página de una app → inicio · inicio de una web app → Hub */
  [
    [false, false, true, 'hola:reservas', 'inicio', 'en una página de Hola, doble toque va al inicio de Hola'],
    [true, false, true, 'hola:index', 'hub', 'en el inicio de Hola, doble toque va al Hub'],
    [false, true, true, 'hub:tareas', 'inicio', 'en una pantalla del Hub (Tareas), doble toque va al inicio del Hub'],
    [true, true, true, 'hub:hub', 'apps', 'en el inicio del Hub (el bento), doble toque abre el abanico de apps'],
    [false, true, true, 'hub:alma', 'conv', 'en la vista Alma del Hub (las conversaciones), doble toque abre el abanico de conversaciones'],
    [false, false, true, 'alma:bandeja', 'conv', 'en la Bandeja (alma/bandeja.html), doble toque abre el abanico de conversaciones'],
    [false, false, true, 'alma:conversaciones', 'conv', 'en Conversaciones (alma/conversaciones.html), doble toque abre el abanico de conversaciones'],
    [true, false, true, 'alma:inicio', 'hub', 'en el inicio de la app de Alma, doble toque va al Hub (no a las conversaciones)'],
    [false, false, true, 'alma:proyectos', 'inicio', 'en otra página de Alma (proyectos), doble toque va a su inicio'],
    [false, false, false, 'stoic:lecciones', 'inicio', 'en una página de una app que no es de Spacio AM, va a su inicio'],
    [true, false, false, 'stoic:index', 'nope', 'en el inicio de una app que no es de Spacio AM, se sacude']
  ].forEach(([ini, hub, sp, donde, quiere, txt]) => { const r = doble(ini, hub, sp, donde); ok(r === quiere, `1b · ${txt} (${r})`); });
  /* el abanico de conversaciones solo donde se miran las conversaciones: en ningún otro lugar */
  const fuera = [];
  [true, false].forEach((ini) => [true, false].forEach((hub) => [true, false].forEach((sp) =>
    ['hub:hub', 'hub:hoy', 'hub:tareas', 'hub:calendario', 'hola:index', 'alma:inicio', 'alma:alma', 'alma:proyectos', '', undefined].forEach((dn) => {
      if (doble(ini, hub, sp, dn) === 'conv') fuera.push(String(dn));
    }))));
  ok(!fuera.length, '1b · fuera de la vista Alma, la Bandeja y Conversaciones, el doble toque nunca abre el abanico de conversaciones' + (fuera.length ? ': ' + fuera.join(', ') : ''));
  /* dos dobles toques desde una página interna de Hola: inicio de Hola → Hub */
  let lugar = 'hola:pagina'; const pasos = [];
  for (let i = 0; i < 2; i++) {
    const [app, pag] = lugar.split(':'), a = doble(pag === 'inicio', app === 'hub', true, app + ':' + pag); pasos.push(a);
    lugar = a === 'inicio' ? app + ':inicio' : a === 'hub' ? 'hub:inicio' : lugar;
  }
  ok(pasos.join('>') === 'inicio>hub' && lugar === 'hub:inicio', `1b · dos dobles toques desde una página de Hola: inicio de Hola → Hub (${pasos.join(' → ')})`);
}

/* 2 · nadie se salta la tabla */
const single = (NAV.match(/function onSingle\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/saNavToque\(st\.S, onHome\(\), hayItems\(\)\)/.test(single) && !/goHub|goHome|irA\(|HUB/.test(single), '2 · onSingle hace lo que dice saNavToque y no va al Hub');
const dbl = (NAV.match(/function onDouble\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/saNavDoble\(onHome\(\), cfg\.app === "hub", spacio\(\), dondeEstoy\(\)\)/.test(dbl) && /goHub\(\)/.test(dbl), '2 · onDouble hace lo que dice saNavDoble (con dondeEstoy)');
const calls = NAV.match(/(?<!function )saNavDoble\((?!enInicio)[^\n]*/g) || [];
ok(calls.length >= 2 && calls.every((c) => /dondeEstoy\(\)/.test(c)), '2 · toda llamada a saNavDoble le pasa dondeEstoy() (la etiqueta dice lo mismo que hace el doble toque)');
ok(/cfg\.app === "hub" \? cfg\.current : pag/.test((NAV.match(/function dondeEstoy\(\) \{[\s\S]*?\n  \}/) || [''])[0]), '2 · dondeEstoy: en el Hub su vista (hub:alma), en las demás el nombre de la página (alma:bandeja)');
ok(/else if \(a === "apps" && multi\(\)\) openFan\("apps"\);/.test(dbl), '2 · en la cima del Hub el doble toque abre el abanico de apps');
/* 2b · el abanico de conversaciones (#1102 T3): lo abre solo el doble toque donde se miran las conversaciones; un toque
   o doble toque lo cierra; sin servidor (o sin permiso) vuelve el abanico de apps; y las apps siguen a un toque desde ahí. */
ok(/else if \(a === "conv"\) convAbrir\(\);/.test(dbl) && /if \(CV\.on\) \{ convCerrar\(\); return; \}/.test(dbl) && /if \(CV\.on\) \{ convCerrar\(\); return; \}/.test(single), '2b · el doble toque en las conversaciones abre su abanico; un toque o doble toque lo cierra');
ok((NAV.match(/(?<!function )convAbrir\(\)/g) || []).length === 1, '2b · convAbrir solo lo llama onDouble (lo decide saNavDoble)');
const cvA = (NAV.match(/function convAbrir\(\) \{[\s\S]*?\n  \}/) || [''])[0];
ok(/op: "relevantes"/.test(cvA) && /openFan\("apps"\)/.test(cvA) && /SACopia\.guardar\(k, "conv", r\)/.test(cvA), '2b · convAbrir pide «relevantes», guarda lo último y, sin datos ni permiso, abre las apps');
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

/* 4 · donde el doble toque abre las conversaciones, la roca es la de verdad (Juan, 27-nov-2026: A). Cada página «alma:x»
   de la lista de saNavDoble (alma/x.html) monta la roca de siempre, con su menú (SANav.pagina o SANav.mount), y no pinta
   una piedra de adorno (SANav.roca, el lugar-alma de antes): si no, el doble toque no tiene dónde hacerse. Una página
   nueva en la lista entra sola a esta revisión. */
const lista = ((NAV.match(/function saNavDoble\([^)]*\) \{\s*if \(\/\^\(([^)]*)\)\$\//) || [])[1] || '').split('|').filter((x) => /^alma:/.test(x));
ok(lista.length >= 2, '4 · saNavDoble nombra las páginas de Alma donde se miran las conversaciones (' + lista.join(', ') + ')');
lista.forEach((dn) => {
  const f = 'alma/' + dn.slice(5) + '.html', p = path.join(R, f);
  if (!fs.existsSync(p)) { ok(false, '4 · ' + f + ' existe (saNavDoble la nombra)'); return; }
  const t = fs.readFileSync(p, 'utf8');
  ok(/SANav\.(pagina|mount)\(/.test(t), '4 · ' + f + ' monta la roca de siempre con su menú (SANav.pagina): sin ella el doble toque no abre las conversaciones');
  ok(!/SANav\.roca\(|lugar-alma|lugaralma/.test(t), '4 · ' + f + ' no tiene piedra de adorno en el encabezado (quita SANav.roca; la roca va en su ranura, data-sa-slot)');
});

if (fallo) process.exit(1);
console.log('La roca: ningún toque simple lleva al Hub; el doble toque sube un nivel.');
