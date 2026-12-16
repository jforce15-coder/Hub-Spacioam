/* LA LLAVE DEL ESCENARIO DE LA SALA (16-dic-2026). Decisión 063 (docs/decisiones/063-llave-del-escenario.md)
   Antes, «yo=escenario» en la dirección era un valor fijo: cualquiera que la tuviera entraba como escenario. Ahora quien
   abre la sala crea una llave aleatoria de 128 bits (en su almacenamiento y en su propia dirección, la que se guarda en
   inicio), el faro registra la huella de la primera llave para ese ?s= y solo da el papel de escenario si coincide.
   Esta revisión cuida:
   1. Las funciones puras (bloque LLAVE de sala/index.html, corrido aquí en node): la llave nueva es de 32 hex (128 bits)
      y nunca se repite; la huella es SHA-256; el faro decide (sin huella o con otra, invitado; sin registro, la primera
      queda); un par nunca sube a nadie a escenario.
   2. El enlace que se comparte nunca lleva la llave: enlace() no la conoce y solo direccionPropia la pone en la propia
      dirección del escenario.
   3. La llave solo viaja al faro (alFaro), nunca a los lazos ni en el censo (que lleva solo la huella registrada).
   4. El faro revisa la llave antes de dar el papel, el censo del faro manda el papel y los pares no lo suben solos.
   Uso: node .github/sala-llave.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const S = fs.readFileSync(path.join(R, 'sala/index.html'), 'utf8');
const bloque = (S.match(/\/\* LLAVE-INICIO \*\/([\s\S]*?)\/\* LLAVE-FIN \*\//) || [])[1];
ok(!!bloque, '0 · sala/index.html tiene el bloque LLAVE (entre LLAVE-INICIO y LLAVE-FIN)');
if (!bloque) process.exit(1);
const caja = { crypto: globalThis.crypto, TextEncoder, Uint8Array, Promise };
vm.runInNewContext(bloque + '\nthis.LLAVE = LLAVE;', caja);
const L = caja.LLAVE;
const H = (n) => n.toString(16).padStart(64, '0');
const seccion = (nombre) => { const i = S.indexOf('function ' + nombre + '('); if (i < 0) return ''; const j = S.indexOf('\n  function ', i + 10); return S.slice(i, j < 0 ? undefined : j); };

(async () => {
  // 1. Puras
  const llaves = new Set(); for (let i = 0; i < 200; i++) llaves.add(L.nueva());
  ok([...llaves].every(L.valida) && llaves.size === 200, '1 · la llave nueva es de 32 hex (128 bits) y no se repite en 200');
  ok(!L.valida('escenario') && !L.valida('ABCDEF0123456789abcdef0123456789') && !L.valida('0'.repeat(31)) && !L.valida(null), '1 · valida() solo acepta 32 hex en minúscula');
  const k = L.nueva(), h1 = await L.huella(k), h2 = await L.huella(k), h3 = await L.huella(L.nueva());
  ok(L.huellaValida(h1) && h1 === h2 && h1 !== h3 && h1 !== k, '1 · la huella es SHA-256 (64 hex), la misma para la misma llave y distinta de la llave');
  let negada = false; await L.huella('yo=escenario').catch(() => { negada = true; });
  ok(negada, '1 · huella() se niega con algo que no es una llave');
  ok(L.decidir('escenario', '', '').rol === 'invitado' && L.decidir('escenario', 'escenario', H(1)).rol === 'invitado', '1 · pedir escenario sin huella da invitado');
  const r0 = L.decidir('escenario', H(7), '');
  ok(r0.rol === 'escenario' && r0.registrada === H(7), '1 · si nadie registró, la primera huella queda registrada y es escenario');
  ok(L.decidir('escenario', H(7), H(7)).rol === 'escenario' && L.decidir('escenario', H(8), H(7)).rol === 'invitado' && L.decidir('escenario', H(8), H(7)).registrada === H(7), '1 · con huella registrada: la misma es escenario; otra es invitado y no cambia el registro');
  ok(L.decidir('invitado', H(8), H(7)).rol === 'invitado' && L.decidir('control', '', H(7)).rol === 'control' && L.decidir('rey', '', '').rol === 'invitado', '1 · quien no pide escenario queda como pidió (invitado o control)');
  ok(L.rolDePar('escenario', undefined) === 'invitado' && L.rolDePar('escenario', 'invitado') === 'invitado' && L.rolDePar('escenario', 'control') === 'control' && L.rolDePar('escenario', 'escenario') === 'escenario' && L.rolDePar('invitado', 'escenario') === 'invitado', '1 · un par nunca sube a nadie a escenario (solo lo mantiene si el faro ya se lo dio)');

  // 2. El enlace que se comparte nunca la lleva
  const enl = (S.match(/function enlace\([^)]*\) \{[^\n]*/) || [''])[0];
  ok(enl && !/llave/.test(enl), '2 · enlace() no conoce la llave');
  const conLlave = S.match(/enlace\('&llave=[^)]*\)/g) || [];
  ok(conLlave.length === 1 && /enlace\('&llave=' \+ k\)/.test(seccion('direccionPropia')), '2 · solo direccionPropia pone la llave, en la propia dirección del escenario');
  ok(/IPHONE && mi\.rol === 'escenario' && rol !== 'control' && k &&/.test(seccion('direccionPropia')), '2 · y solo en el iPhone del escenario (desde inicio guarda sus datos aparte de Safari)');
  ok(!/yo=escenario|q\.get\('yo'\)/.test(S), '2 · ya no existe «yo=escenario»');
  ok(/LLAVE\.valida\(q\.get\('llave'\)\)\) guardado\('sala-llave-' \+ sala, q\.get\('llave'\)\)/.test(S) && /guardado\('sala-llave-' \+ sala, LLAVE\.nueva\(\)\); miSala\(\)/.test(S), '2 · la llave nace con la sala (quien la abre) y desde inicio se toma de la propia dirección');
  ok(/mi\.rol = rol === 'control' \? 'control' : miLlave\(\) \? 'escenario' : 'invitado'/.test(S) && /var soyAnfitrion = !sala \|\| !!miLlave\(\)/.test(S), '2 · soy escenario en mi aparato solo si tengo la llave de esta sala');

  // 3. La llave solo va al faro
  const alFaro = seccion('alFaro');
  ok(/m\.ll = miLlave\(\)/.test(alFaro), '3 · alFaro() lleva la llave cuando pido escenario');
  const usos = (S.match(/miLlave\(\)/g) || []).length, enviosLl = S.match(/\bll:/g) || [];
  ok(enviosLl.length === 0 && !/enviar\(alFaro\(\)/.test(S) && (S.match(/send\(alFaro\(\)\)/g) || []).length === 3, '3 · la llave solo sale por la conexión al faro (3 envíos), nunca por enviar() a los lazos');
  ok(!/miPublica\(\) \{[^\n]*(llave|ll\b)/.test(S) && /reg: regSala/.test(S) && !/reg: miLlave/.test(S) && usos > 0, '3 · el censo lleva solo la huella registrada, nunca la llave');

  // 4. El faro revisa y manda
  const faroYo = seccion('faroYo');
  ok(/p\.rol === 'escenario' && conn\._llave !== true/.test(faroYo) && /LLAVE\.huella\(m\.ll\)/.test(faroYo) && /LLAVE\.decidir\('escenario', h, regSala\)/.test(faroYo) && /p\.rol = 'invitado'/.test(faroYo), '4 · el faro revisa la llave contra la huella registrada antes de dar el papel de escenario');
  ok(/yo\.rol === 'escenario' && !miLlaveVale\(\)/.test(seccion('publicarCenso')), '4 · el faro también se revisa a sí mismo');
  const ac = seccion('aplicarCenso');
  ok(/if \(!delFaro\) p\.rol = LLAVE\.rolDePar\(p\.rol, g && g\.rol\)/.test(ac) && /if \(delFaro\) gente\[p\.dev\]\.rol = p\.rol/.test(ac), '4 · el censo del faro manda el papel; el de un par no lo sube');
  ok(/x\.rol = LLAVE\.rolDePar\(x\.rol, g && g\.rol\)/.test(seccion('recibir')), '4 · el «hola» o «yo» de un par no lo sube solo a escenario');
  ok(/m\.t === 'rol'\) \{ if \(m\.rol === 'invitado'\) perderEscenario\(\)/.test(S), '4 · si el faro me niega el papel, lo pierdo también en mi aparato');

  if (fallo) process.exit(1);
  console.log('La llave del escenario de la Sala: todo bien');
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
