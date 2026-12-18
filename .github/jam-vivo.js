/* EL EN VIVO DE JAM STUDIO (Juan, 14-dic-2026; Decisión 122 (docs/decisiones/122-en-vivo-de-jam-studio.md)).
   Lo que Juan eligió y no se puede perder sin que alguien se entere:
   1. El Escenario del En vivo tiene 4 asientos como mucho, con quien abrió al centro (JamVivoReglas.asientos).
   2. La isla dice exactamente «● En vivo · Grabando» y el texto sale de UNA sola función (JamVivoReglas.textoIsla).
   3. Quien pide unirse lee que la sesión se graba ANTES del botón «Acepto y pido unirme», y el Hub no lo deja entrar sin
      haber aceptado ni sin una cuenta de Alma (jamVivoUnirseApi_).
   4. Solo el administrador principal abre y maneja el En vivo (paraClaudePrincipalSes_).
   5. El pulso (tempo y tono) que siguen los invitados se valida: fuera de rango no se aplica.
   6. El Director automático (Decisión 134): corta cada 2 compases a donde hay acción, dice por qué y se puede fijar.
   node .github/jam-vivo.js */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const R = require(path.join(RAIZ, 'js/jam-vivo-reglas.js'));
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// 1. Los asientos
for (let n = 0; n <= 6; n++) {
  const ps = []; for (let i = 0; i < n; i++) ps.push({ nombre: 'p' + i, entro: 10 - i, anfitrion: i === n - 1 });
  const a = R.asientos(ps);
  ok(a.length === 4 && a.filter((x) => !x.libre).length === Math.min(4, n), 'con ' + n + ' personas el Escenario tiene 4 asientos y ' + Math.min(4, n) + ' ocupados (nunca más de 4: JamVivoReglas.asientos)');
  if (n) ok(a[0].anfitrion === true, 'con ' + n + ' personas, quien abrió el En vivo va al centro (el primer asiento)');
}
ok(R.asientos([{ nombre: 'b', entro: 5 }, { nombre: 'a', entro: 2 }, { nombre: 'h', anfitrion: true, entro: 9 }]).map((x) => x.nombre || '').join(',') === 'h,a,b,',
  'después de quien abrió, los demás van por hora de entrada');
ok(R.puedePedir([{}, {}, {}]) && !R.puedePedir([{}, {}, {}, {}]), 'con los 4 asientos llenos ya no se deja pasar a nadie (JamVivoReglas.puedePedir)');

// 2. La isla
ok(R.textoIsla({ grabando: true }) === '● En vivo · Grabando' && R.textoIsla({ grabando: true, n: 3 }) === '● En vivo · Grabando',
  'la isla dice exactamente «● En vivo · Grabando» (la frase de Juan, sin números)');
ok(R.textoIsla({ grabando: false }) === '● En vivo · Sin grabar', 'si la grabación no arrancó, la isla no miente: «● En vivo · Sin grabar»');
const UI = sinComentarios(leer('js/jam-vivo.js'));
ok(!/En vivo · Grabando/.test(UI) && /R\.textoIsla\(/.test(UI), 'js/jam-vivo.js no escribe el texto de la isla a mano: lo pide a JamVivoReglas.textoIsla');
ok(/AlmaIsla\.estado\(\{ id: ISLA_ID/.test(UI), 'el En vivo se queda en la isla con AlmaIsla.estado (la entrada única de la isla)');

// 3. Aceptar que se graba
const iAviso = UI.indexOf('esc(R.AVISO)'), iBoton = UI.indexOf('Acepto y pido unirme');
ok(iAviso > 0 && iBoton > iAviso, 'la tarjeta Pedir unirse muestra el aviso «Esta sesión se graba…» antes del botón «Acepto y pido unirme» (no en letra chica ni después)');
ok(/se graba/.test(R.AVISO) && /aceptas/.test(R.AVISO), 'el aviso dice que se graba y que entrar es aceptar');
ok(/acepto: true/.test(UI), 'el pedido para unirse manda acepto: true');
const GS = sinComentarios(leer('apps-script/jamvivo.js'));
const unirse = GS.slice(GS.indexOf('function jamVivoUnirseApi_'), GS.indexOf('function jamVivoEstadoApi_'));
ok(/if \(!\(ses && ses\.email\)\) return \{ ok: false, error: 'cuenta'/.test(unirse), 'jamVivoUnirseApi_ pide una cuenta de Alma (sesión): sin ella, error «cuenta»');
ok(/if \(b\.acepto !== true\) return \{ ok: false, error: 'acepta'/.test(unirse), 'jamVivoUnirseApi_ exige acepto === true (que aceptó que se graba)');
ok(/acepto: new Date\(\)\.toISOString\(\)/.test(unirse), 'la hoja guarda cuándo aceptó');

// 4. Solo el principal
const abrir = GS.slice(GS.indexOf('function jamVivoAbrirApi_'), GS.indexOf('function jamVivoUnirseApi_'));
ok(/paraClaudePrincipalSes_\(ses\)/.test(abrir), 'jamVivoAbrirApi_ usa paraClaudePrincipalSes_: solo el administrador principal abre el En vivo');
ok(/function jamVivoDelAnfitrion_[\s\S]*?paraClaudePrincipalSes_\(ses\)/.test(GS) && ['Estado', 'Aprobar', 'Cerrar'].every((k) => new RegExp('function jamVivo' + k + 'Api_\\(ses, b\\) \\{[\\s\\S]{0,80}jamVivoDelAnfitrion_\\(ses, b\\)').test(GS)),
  'ver pedidos, dejar pasar y terminar son solo del principal (jamVivoDelAnfitrion_)');
const est = GS.slice(GS.indexOf('function jamVivoEstadoApi_'), GS.indexOf('function jamVivoAprobarApi_'));
ok(!/email/.test(est), 'jamVivoEstadoApi_ no devuelve correos');
const COD = leer('apps-script/Código.js');
ok(['jamVivoAbrir', 'jamVivoUnirse', 'jamVivoEstado', 'jamVivoAprobar', 'jamVivoCerrar'].every((k) => COD.includes("case '" + k + "': return json_(" + k + 'Api_(ses, body));')),
  'hubApi_ conoce las 5 acciones del En vivo (Código.js)');

// 5. El pulso
ok(JSON.stringify(R.pulso({ bpm: 96, tonica: 60, menor: false })) === '{"bpm":96,"tonica":60,"menor":false}', 'un pulso bueno pasa tal cual');
[{ bpm: 30, tonica: 60, menor: false }, { bpm: 96, tonica: 99, menor: false }, { bpm: 96.5, tonica: 60, menor: true }, { bpm: 96, tonica: 60, menor: 'no' }, null]
  .forEach((p) => ok(R.pulso(p) === null, 'un pulso fuera de rango no se aplica: ' + JSON.stringify(p)));
ok(R.codigoValido('abc-defg-hij') && !R.codigoValido('abc-defg-hi') && !R.codigoValido('ABC-defg-hij') && !R.codigoValido('<x>'), 'el código del En vivo tiene la forma de la Sala (abc-defg-hij)');

// Textos del glosario (nada de «stream», «live» ni «host» en lo que se ve)
const textos = (UI.replace(/\.on\('stream'/g, '').match(/'[^'\n]*'/g) || []).join(' ');
ok(!/\b(stream|live|host|streaming)\b/i.test(textos.replace(/MediaStream\w*|captureStream|\.stream\b|Stream\(/g, '')), 'los textos del En vivo usan el glosario: nada de «stream», «live» ni «host»');

// La isla tiene que estar en la página: Jam Studio no la carga por sí sola (el cargador del En vivo la trae, como la Sala)
const PAG = leer('alma/musica-estudio.html');
ok(/\.\.\/js\/alma-isla-reglas\.js\?v=/.test(PAG) && /\.\.\/js\/alma-isla\.js\?v=/.test(PAG) && PAG.indexOf('../js/alma-isla.js') < PAG.indexOf('../js/jam-vivo.js'),
  'el cargador del En vivo trae la isla de Alma (alma-isla-reglas.js y alma-isla.js) antes de js/jam-vivo.js: sin ella la isla nunca diría «● En vivo · Grabando»');
ok(/sala: 'jam' \+ Utilities\.getUuid\(\)/.test(GS), 'la reunión de la grabación empieza con «jam» (no se confunde con una de la Sala) y es nueva al reabrir (una recarga no pisa lo ya subido)');

// Lo técnico que cuida el iPhone y la grabación
ok(/SUBIDA = 2 \* 1024 \* 1024/.test(UI), 'la grabación sube por trozos de 2 MiB (múltiplo de 256 KiB, lo que pide Drive)');
ok((UI.match(/requestAnimationFrame\(/g) || []).length === 2, 'un solo bucle de animación en el En vivo (el de la grabación): requestAnimationFrame solo en bucle y empezarGrabacion');
ok(/function soltarMedios\(\) \{[\s\S]*?t\.stop\(\)/.test(UI), 'al salir o terminar se apagan la cámara y el micrófono (soltarMedios detiene las pistas)');
ok(/function terminar\(\) \{[\s\S]*?clearInterval\(V\.estadoT\); clearInterval\(V\.pulsoT\)/.test(UI), 'terminar limpia los relojes de pedidos y del pulso');
ok(/parte = \{ reu: V\.reunion/.test(UI) && /id: p\.reu\.id/.test(UI), 'cada parte de la grabación sube a SU reunión (abrir otro En vivo mientras sube no mezcla grabaciones)');
ok(/function ponerBpm\(b, pulso\) \{\s*if \(CANDADO && !pulso\) return false;/.test(PAG), 'con candado, nada cambia el tempo del invitado salvo el pulso de quien abrió (ni elegir un ritmo ni la voz): ponerBpm lo revisa');

// Nadie finge ser quien abrió el En vivo (el id de PeerJS sale del código del enlace)
ok(/function aceptoLlamada\(pid\) \{[^\n]*V\.rol === 'invitado' && !!V\.verificado/.test(UI), 'el invitado no contesta ninguna llamada (ni manda cámara ni micrófono) antes de un «pasa» comprobado');
ok(/m\.prueba === pr/.test(UI) && /crypto\.subtle\.digest\('SHA-256'/.test(UI), '«pasa», «no» y «fin» se creen solo con la prueba del secreto de la ficha (quien tome el id del anfitrión no la tiene)');
ok(/secreto = Utilities\.getUuid\(\)/.test(GS), 'el Hub da un secreto por ficha (lo ven solo el invitado y el principal)');

// 6. El Director automático (Juan, 14-dic-2026, banco «Varias cámaras»: B; Decisión 134 (docs/decisiones/134-director-automatico-del-en-vivo.md))
const cam = (id, nivel, video) => ({ id, nombre: id.toUpperCase() + ' Apellido', nivel, video: video !== false });
ok(R.CORTE_COMPASES === 2 && R.corteMs(120) === 4000 && R.corteMs(60) === 8000 && R.corteMs(999) === R.corteMs(96),
  'el director corta cada 2 compases de 4 tiempos del tempo de quien abrió (a 120 bpm, cada 4 s); un tempo raro cuenta como 96');
let d = R.director({ camaras: [cam('yo', 0.01), cam('ana', 0.3), cam('beto', 0.05)], actual: 'todos' });
ok(d.pantalla === 'ana' && /^ANA suena más$/.test(d.porque), 'sale en pantalla la cámara donde hay acción (la que más suena) y dice por qué: ' + JSON.stringify(d));
d = R.director({ camaras: [cam('yo', 0.21), cam('ana', 0.24), cam('beto', 0)], actual: 'yo' });
ok(d.pantalla === 'todos' && /juntos/.test(d.porque), 'si dos tocan parejo, se ven todos («Tocan juntos»)');
d = R.director({ camaras: [cam('yo', 0.18), cam('ana', 0.15), cam('beto', 0)], actual: 'ana' });
ok(d.pantalla === 'ana' && /sigue tocando/.test(d.porque), 'no le corta a quien está en pantalla y sigue tocando si el otro no suena 30 % más');
d = R.director({ camaras: [cam('yo', 0.4), cam('ana', 0.15)], actual: 'ana' });
ok(d.pantalla === 'yo', 'sí corta cuando otro suena claramente más');
d = R.director({ camaras: [cam('yo', 0.4), cam('ana', 0.3, false)], actual: 'todos' });
ok(d.pantalla === 'yo' && /única cámara/.test(d.porque), 'una cámara apagada nunca sale en pantalla');
d = R.director({ camaras: [cam('yo', 0.4, false), cam('ana', 0.3, false)] });
ok(d.pantalla === 'todos' && /cámara/.test(d.porque), 'sin cámaras prendidas se ven todos');
d = R.director({ camaras: [cam('yo', 0), cam('ana', 0.001)], actual: 'ana' });
ok(d.pantalla === 'todos' && /Silencio/.test(d.porque), 'en silencio se ven todos');
d = R.director({ camaras: [cam('yo', 0.5), cam('ana', 0), cam('beto', 0)], actual: 'yo', fija: 'beto' });
ok(d.pantalla === 'beto' && /^Fijaste a BETO$/.test(d.porque), 'una cámara fijada se queda en pantalla aunque no toque');
d = R.director({ camaras: [cam('yo', 0.5), cam('ana', 0, false)], fija: 'ana' });
ok(d.pantalla === 'yo', 'si la cámara fijada se apaga, vuelve a decidir el director');
ok(R.textoDirector({ porque: 'ANA suena más' }) === 'Director · ANA suena más', 'la línea del Escenario dice «Director · <por qué>»');
ok(/R\.director\(\{ camaras: camaras\(\)/.test(UI) && !/porque: '[^']/.test(UI.replace(/m\.porque/g, '')),
  'js/jam-vivo.js no decide ni escribe el por qué a mano: todo sale de JamVivoReglas.director');
ok(/D\.t = setInterval\(medir, 200\)/.test(UI) && /function pararDirector\(\) \{\s*clearInterval\(D\.t\)/.test(UI) &&
  (UI.match(/pararDirector\(\)/g) || []).length >= 4, 'el director mide cada 200 ms sin bucle de animación y se apaga al terminar, al salir y si falla abrir');
ok(/D\.pantalla !== 'todos'[^\n]*classList\.contains\('pantalla'\)/.test(UI), 'lo que el director tiene en pantalla es lo que se graba (dibujar)');

process.exit(fallo);
