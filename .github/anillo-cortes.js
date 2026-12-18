/* El cierre de una llamada no se pierde (guardia 19-nov-2026, apps-script/anillo.js) con dobles: sin hoja ni Google.
   La llamada con Alma se cortó (1006) y no se vio por qué: las «Voz enviada: 10 s en 10 s» llenaban los 30 pasos del
   registro y el cierre se borró con la llamada siguiente.
   1. Las «Voz enviada» normales (9 s o más de 10) no se guardan; las raras (el micrófono mandó poco) sí.
   2. Cada cierre (socket caído, la app se cerró, llamada terminada…) queda aparte con los pasos que lo antecedieron, y la
      llamada siguiente no lo borra. Los cierres seguidos de una misma llamada se juntan en uno.
   3. Solo los últimos 5 cierres (antes 3; guardia 13-dic-2026), por usuario, y la propiedad cabe (~9 KB). El robot los lee con «anillo» (campo cortes).
   4. (guardia 17-dic-2026, #1526) La app vuelve a mandar pasos que ya llegaron: no se guardan otra vez, la misma llamada no
      ocupa tres cierres y los cortes de antes no se borran.
   5. (guardia 18-dic-2026, #1877) La llamada web del Hub (vozWebPasos) guarda sus pasos con origen «web» y su cierre queda en los cortes.
   node .github/anillo-cortes.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };

const JUAN = { email: 'juan@x.com' };
const props = {};
const ctx = {
  console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, isNaN, isFinite, Date,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => Object.assign({}, props) }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
  retClave_: a => 'VOZ_RET_' + Buffer.from(a.email).toString('base64url').slice(0, 16),
  ssAlma_: () => ({ getSheetByName: () => null })
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'anillo.js'), 'utf8'), ctx);
const clave = ctx.retClave_(JUAN).slice(8), app = () => JSON.parse(props['ANILLO_APP_' + clave] || '[]'), cortes = () => JSON.parse(props['ANILLO_CORTE_' + clave] || '[]');

// 1. «Voz enviada» normal fuera, rara dentro
const llamada = [];
for (let i = 0; i < 20; i++) llamada.push('10:40:' + String(i).padStart(2, '0') + ' Voz enviada: 10.0 s en 10 s');
llamada.push('10:40:21 Voz enviada: 9.4 s en 10 s', '10:40:22 Voz enviada: 2.3 s en 10 s', '10:40:23 Alma usa secretaria');
ctx.anilloPasosGuardar_(JUAN, llamada, false);
ok(!app().some(x => /Voz enviada: (10\.0|9\.4) s/.test(x.paso)), 'las «Voz enviada» normales (10 y 9,4 s de 10) no llenan el registro');
ok(app().some(x => /Voz enviada: 2\.3 s/.test(x.paso)), 'la rara (2,3 s de 10: el micrófono mandó poco) sí se guarda');
ok(app().length === 2, 'quedan solo los pasos que dicen algo');

// 2. El cierre queda aparte con lo que lo antecedió
ctx.anilloPasosGuardar_(JUAN, ['10:40:30 Socket caído: NSPOSIXErrorDomain 57 · herramienta secretaria en curso hace 7 s · salida Speaker · app en segundo plano'], false);
ctx.anilloPasosGuardar_(JUAN, ['10:40:31 Llamada terminada · se cortó'], false);
let c = cortes();
ok(c.length === 1, 'el corte y su «Llamada terminada» son un solo cierre (no dos)');
ok(c[0] && /Llamada terminada/.test(c[0].cierre) && c[0].pasos.some(p => /Socket caído/.test(p)) && c[0].pasos.some(p => /Alma usa secretaria/.test(p)), 'el cierre guarda los pasos de antes: la herramienta en curso y el socket caído');

// La llamada siguiente llena el registro y no borra el cierre
const otra = [];
for (let i = 0; i < 40; i++) otra.push('10:45:' + String(i).padStart(2, '0') + ' Alma está hablando ' + i);
ctx.anilloPasosGuardar_(JUAN, otra.slice(0, 30), false); ctx.anilloPasosGuardar_(JUAN, otra.slice(30), false);
ok(!app().some(x => /Socket caído/.test(x.paso)), '(el registro de 30 ya no tiene el corte: así se perdía)');
ok(cortes().length === 1 && /Llamada terminada/.test(cortes()[0].cierre), 'el cierre sigue guardado aparte después de la llamada siguiente');
ok(ctx.anilloLeer_(30).cortes && ctx.anilloLeer_(30).cortes[clave].length === 1, 'el robot lo lee con «anillo» (campo cortes)');

// La app se cerró a media llamada (el paso que manda al volver a abrir)
ctx.anilloPasosGuardar_(JUAN, ['11:02:00 La app se cerró a media llamada (iOS la terminó o falló), sin que tocaras Terminar · última señal: 10:59:50'], false);
ok(cortes().length === 2 && /La app se cerró/.test(cortes()[1].cierre), 'la app cerrada a media llamada también es un cierre');

// 3. Solo los últimos 5 y siempre caben
for (let n = 0; n < 7; n++) {
  const larga = []; for (let i = 0; i < 29; i++) larga.push('12:0' + n + ':' + String(i).padStart(2, '0') + ' ' + 'x'.repeat(150));
  larga.push('12:0' + n + ':59 Cierre del socket: 1006');
  ctx.anilloPasosGuardar_(JUAN, larga, false);
}
ok(cortes().length <= 5, 'como mucho los últimos 5 cierres');
ok(cortes().length === 5, 'con pasos largos caben los 5 (guardia 13-dic-2026: con 3 se borró el corte de las 21:03): ' + cortes().length);
ok(props['ANILLO_CORTE_' + clave].length <= 8500, 'la propiedad cabe (~9 KB): ' + props['ANILLO_CORTE_' + clave].length);
ok(/12:06:59 Cierre del socket/.test(cortes()[cortes().length - 1].cierre), 'el más nuevo siempre se queda');
ok(!ctx.anilloEsCierre_('Otra app tomó el audio: el anillo espera') && !ctx.anilloEsCierre_('Alma está hablando'), 'los pasos del anillo y los normales no son cierres');
ok(ctx.anilloPasosGuardar_(null, ['x'], false) === 0, 'sin usuario no se guarda nada');

// 4. La app manda otra vez la misma llamada (17-dic: la de las 13:59 quedó tres veces y borró los cortes de antes)
{ const tanda = ['13:58:40 Llamada con Alma: empieza', '13:58:52 Turno de Juan: 9 palabras (llegó a ElevenLabs)', '13:58:55 Alma usa secretaria', '13:59:00 Alma contestó en 3.6 s', '13:59:10 ElevenLabs cortó a Alma (oyó voz): 9.5 s de su voz no sonaron (corte 1)',
    '13:59:27 Turno vacío de Juan: 8 s de micrófono a Alma', '13:59:27 Turno de Juan sin palabras (silencio de ElevenLabs): no cuenta como pedido',
    '13:59:32 Turno de Juan: 6 palabras (llegó a ElevenLabs)', '13:59:34 Alma se despidió: cuelga si no dices nada en 1.5 s', '13:59:34 Alma contestó en 2.2 s',
    '13:59:37 Cierre del socket: 1000 · salida BluetoothHFP · app en segundo plano', '13:59:37 Alma colgó', '13:59:37 Llamada terminada · colgó Alma'];
  const antes = cortes().map(x => x.cierre);
  ctx.anilloPasosGuardar_(JUAN, tanda, false);
  const una = cortes();
  ok(una.filter(x => /13:59:37 Llamada terminada/.test(x.cierre)).length === 1, '4 · la llamada entra como un cierre');
  const n = app().length;
  ok(ctx.anilloPasosGuardar_(JUAN, tanda, false) === 0 && ctx.anilloPasosGuardar_(JUAN, tanda, false) === 0, '4 · la misma tanda otra vez (dos veces) no guarda nada');
  ok(app().length === n, '4 · el registro de 30 no se llena con copias');
  ok(JSON.stringify(cortes()) === JSON.stringify(una), '4 · los cierres quedan igual: la llamada no ocupa tres lugares');
  ok(antes.slice(-4).every(c => cortes().some(x => x.cierre === c)), '4 · los cortes de antes siguen guardados');
  // Otra vuelta que trae lo ya mandado y un paso nuevo: solo entra lo nuevo, y el cierre guarda pasos que no son copias.
  ctx.anilloPasosGuardar_(JUAN, tanda.slice(-3).concat(['13:59:40 Voces locales soltadas (colgaste)']), false);
  ok(app().filter(x => x.paso === '13:59:37 Alma colgó').length === 1 && app().some(x => /Voces locales soltadas/.test(x.paso)), '4 · lo ya mandado no se repite; lo nuevo sí entra');
  const c4 = cortes().find(x => /13:59:37 Llamada terminada/.test(x.cierre));
  ok(c4 && new Set(c4.pasos).size === c4.pasos.length, '4 · los pasos del cierre no tienen copias');
  ok(ctx.anilloPasosGuardar_(JUAN, ['Paso sin hora', 'Paso sin hora'], false) === 2 && ctx.anilloPasosGuardar_(JUAN, ['Paso sin hora'], false) === 1, '4 · un paso sin hora no se toma por copia');
}

// 5. Pasos de la llamada web (#1877): origen «web» y su cierre queda en cortes
{ ctx.anilloPasosGuardar_(JUAN, ['20:54:57 Llamada web conectada', '20:55:57 Llamada terminada (web): colgó ElevenLabs (1002 No user message) · 60 s · micrófono: sin audio (máx 0.00) · oculta 45 s'], false, 'web');
  ok(app().some(x => x.origen === 'web' && /Llamada web conectada/.test(x.paso)), '5 · la llamada web guarda sus pasos con origen «web»');
  ok(cortes().some(c => /Llamada terminada \(web\)/.test(c.cierre)), '5 · el cierre de la llamada web queda en los cortes');
  ok(ctx.anilloPasosGuardar_(JUAN, ['10:00:00 x'], false) >= 0 && app().slice(-1)[0].origen === 'app', '5 · sin origen sigue siendo «app»');
}

process.exit(fallo);
