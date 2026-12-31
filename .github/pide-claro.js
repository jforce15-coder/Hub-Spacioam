/* Pedido específico (apps-script/pideclaro.js; Decisión 259 (docs/decisiones/259-los-4-guian-dentro-de-la-pagina.md)): lo que Los 4 le piden a Juan dentro de una
   página dice qué hacer, su nombre, dónde está y qué no es. Un pedido vago vuelve al agente. Sin red.
   node .github/pide-claro.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const c = { console }; vm.createContext(c); vm.runInContext(leer('cuatro.js') + '\n' + leer('pideclaro.js'), c);
const B = { hacer: 'copiar', nombre: 'App ID', donde: 'arriba, en «API keys and IDs»', como_es: 'el código largo con guiones', no_es: 'la Organization ID', luego: 'pégalo en Ajustes › Llaves' };
const p = x => c.pideClaro_(Object.assign({}, B, x));

const r = p({});
ok(r.ok && r.corto === 'Copia «App ID»' && r.detalle === 'Está arriba, en «API keys and IDs». Es el código largo con guiones. No es la Organization ID. Pégalo en Ajustes › Llaves.', 'uno claro: «' + r.corto + '» y su detalle completo');
for (const v of ['la llave', 'La API… no', 'llave', 'API', 'key', 'Token', 'el ID', 'el botón', 'esa', 'el código', 'la clave correcta', 'the key', '', '   ']) if (!/API/.test(v)) ok(!p({ nombre: v }).ok, 'vago, vuelve: «' + v + '»');
ok(!p({ nombre: 'App ID y API Key' }).ok && !p({ nombre: 'App ID, Org ID' }).ok && !p({ nombre: 'API keys and IDs' }).ok, 'dos cosas a la vez: vuelve');
ok(c.pideClaro_({ hacer: 'tocar', nombre: 'Guardar y continuar', donde: 'abajo a la derecha' }).ok, 'pero un botón que se llama «Guardar y continuar», sí');
ok(!p({ donde: '' }).ok && !p({ donde: 'en la página' }).ok && !p({ donde: 'ahí' }).ok, 'sin decir dónde: vuelve');
ok(!p({ como_es: '' }).ok && !p({ no_es: '' }).ok && !p({ luego: '' }).ok, 'para copiar: cómo es, qué no es y qué hacer con eso');
ok(!p({ hacer: 'buscar' }).ok && !p({ hacer: 'constructor' }).ok && !c.pideClaro_().ok && !c.pideClaro_('busca la llave').ok, 'solo las acciones de la lista');
ok(!p({ nombre: 'Contraseña' }).ok && !p({ nombre: 'Código de verificación' }).ok && !p({ nombre: 'Número de tarjeta' }).ok, 'entrar, un código o la tarjeta no se piden por aquí');
ok(['Eliminar cuenta', 'Pagar ahora', 'Transferir', 'Allow access', 'Revoke key'].every(n => { const z = c.pideClaro_({ hacer: 'tocar', nombre: n, donde: 'abajo a la derecha' }); return !z.ok && /pedir_permiso/.test(z.error); }), 'borrar, pagar o dar acceso van con pedir_permiso, no como «toca este botón»');
ok(!p({ luego: 'pégalo en https://otro.test/llaves' }).ok && !p({ luego: 'mándalo a otro-sitio.com' }).ok, 'ningún enlace: una página no puede mandar a Juan a pegar una llave en otro lado');
ok(!p({ nombre: 'x'.repeat(60) }).ok && !p({ como_es: 'largo '.repeat(100) }).ok, 'lo que no cabe, vuelve');
ok(!p({ como_es: 'es 12345678-1234-4123-8123-123456789abc' }).ok && !p({ como_es: 'empieza así: os_v2_app_' + 'abcdefgh1234'.repeat(5) }).ok, 'el valor nunca viaja');
ok(['Copia', 'Toca', 'Elige', 'Llena'].every((v, i) => p({ hacer: ['copiar', 'tocar', 'elegir', 'llenar'][i] }).corto === v + ' «App ID»') && p({ nombre: 'N'.repeat(50) }).corto.length < 60, 'la frase corta siempre tiene menos de 60 letras');

const t = x => c.pideClaroTexto_(x);
for (const v of ['Copia la API key de OneSignal', 'busca la llave', 'Necesito el App ID y la llave', 'crea un token', 'Pásame las credenciales', 'Que inicies sesión en Airbnb', 'Tu contraseña de Airbnb', 'Entra a tu cuenta de OneSignal']) ok(t(v) !== '', 'suelto y vago, vuelve: ' + v);
for (const v of ['', 'Que inicies sesión en Airbnb, en Sesiones de los 4, pestaña del Navegador', 'Elige cuál reservo: A o B', 'La llave del apartamento 4', 'Copia «App ID» en Settings y pégalo en Ajustes › Llaves', 'Confirma si seguimos con el plan']) ok(t(v) === '', 'pasa como siempre: ' + (v || '(vacío)'));

/* Una sola función: nadie más arma un pedido para Juan. */
const L = leer('cuatrolanzar.js'), S = leer('sesiones.js');
ok((L.match(/pideClaro_\(inp\)/g) || []).length === 2 && /pideClaroTexto_\(inp\.necesito\)/.test(L) && /pideClaro_\(c\.pide\)/.test(leer('llaves.js')), 'pedir_a_juan, terminar y «Conseguir la llave» pasan por pideclaro.js');
ok((S.match(/nombre: R\.pausa\.nombre/g) || []).length === 1 && /que: q\.corto, nombre: q\.nombre, detalle: q\.detalle/.test(S), 'la pausa solo lleva lo que salió de pideClaro_');
if (fallo) process.exit(1);
console.log('Todo bien.');
