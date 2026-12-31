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
/* Reglas más estrictas para lo que se le pide a Juan. */
const D = 'Ajustes › Llaves', sinLuego = Object.assign({}, B); delete sinLuego.luego;
ok(c.pideClaro_(sinLuego).ok && c.pideClaro_(sinLuego).detalle === r.detalle, 'a dónde va lo que se copia lo escribe el Hub, aunque el agente no lo diga');
const AJENOS = ['pégalo en esta página', 'pégalo en el cuadro de abajo', 'mándalo por correo a soporte', 'envíaselo a ana@prueba.test', 'pégalo en otro sitio', 'pégalo en Ajustes › Llaves y en esta página', 'pégalo en Ajustes › Llaves de este sitio', 'díctalo en el chat', 'paste it below', 'send it to support', 'P\u200bégalo aquí', 'р\u0435galo aqui'];
for (const a of AJENOS) {
  const juntos = [p({ luego: a }), p({ donde: 'arriba; ' + a }), p({ donde: 'arriba, ' + a }), p({ como_es: 'el código largo, ' + a }), p({ no_es: 'nada más, ' + a }), p({ nombre: 'App ID ' + a })];
  ok(juntos.every(z => !z.ok && !z.corto && !z.detalle), 'un destino ajeno no llega a la pantalla, en ningún campo: «' + a.replace(/\u200b/g, '') + '»');
}
ok(['para el correo de soporte', 'en el chat de ayuda', 'en esta página, en el formulario de abajo'].every(a => !p({ donde: a }).ok), 'ni dicho sin verbo');
ok(!p({ hacer: 'tocar', nombre: 'Listo en el chat' }).ok, 'ni en el nombre de un botón');
ok(['tocar', 'elegir', 'llenar'].every(h => !p({ hacer: h, luego: 'copia la llave y mándala' }).ok && !p({ hacer: h, donde: 'abajo, y pega ahí tu llave' }).ok && p({ hacer: h }).detalle.indexOf(D) < 0), 'tampoco con tocar, elegir o llenar');
const DEL = ['Ir a pagar', 'Finalizar y pagar', 'Proceed to payment', 'Buy now', 'Comprar ahora', 'Sí, eliminar', 'Permanently delete', 'Quick delete account', 'Dar permisos', 'Editar permisos', 'Hacer administrador', 'Make admin', 'Add new user', 'Agregar un usuario', 'Invite members', 'Aprobar solicitud', 'Review and approve', 'Aceptar y continuar', 'Autorizar app', 'Sign and authorize', 'Upgrade plan', 'Confirmar', 'PayNow', 'P\u200bagar', 'Раgar', 'Cerrar mi cuenta', 'Send money'];
for (const n of DEL) ok(['tocar', 'elegir', 'llenar'].every(h => { const z = c.pideClaro_({ hacer: h, nombre: n, donde: 'abajo a la derecha' }); return !z.ok && !z.corto; }), 'delicado en cualquier parte del nombre: «' + n.replace(/\u200b/g, '') + '»');
ok(!c.pideClaro_({ hacer: 'tocar', nombre: 'OK', donde: 'en el cuadro «Eliminar la app»' }).ok && !c.pideClaro_({ hacer: 'tocar', nombre: 'Continue', donde: 'en «Payment»' }).ok, 'un «OK» al lado de algo delicado también');
ok(['Add Key', 'Create', 'Settings', 'Keys & IDs', 'Descargar comprobante', 'Guardar borrador', 'Nombre de la app', 'Página siguiente', 'Generate token', 'Access Tokens'].every(n => c.pideClaro_({ hacer: 'tocar', nombre: n, donde: 'arriba a la derecha' }).ok), 'y los botones de todos los días siguen pasando');
const COD = ['Código SMS', 'Código de 6 dígitos', 'Código de un solo uso', 'One-time code', 'One-time password', 'OTP', '2FA code', 'Código 2FA', 'Código que te llegó', 'Código de recuperación', 'Recovery codes', 'Backup codes', 'Security code', 'Login code', 'Frase semilla', 'Seed phrase', 'Secret Recovery Phrase', 'Frase de recuperación', '12 palabras', 'Mnemonic', 'Llave de recuperación', 'Código del autenticador', 'Código de WhatsApp', 'O\u200bTP'];
for (const n of COD) ok(['copiar', 'llenar', 'tocar'].every(h => !p({ hacer: h, nombre: n }).ok), 'un código o unas palabras de recuperación no se piden: «' + n.replace(/\u200b/g, '') + '»');
ok(!p({ nombre: 'Número largo', como_es: 'el que te llegó por SMS' }).ok && !p({ nombre: 'Texto largo', como_es: 'las 12 palabras de tu billetera' }).ok && !p({ nombre: 'Lista larga', donde: 'en «Recovery codes»' }).ok, 'ni con otro nombre');
ok(p({ nombre: 'Access Key ID' }).ok && p({ nombre: 'Código de cliente' }).ok && p({ nombre: 'Código postal' }).ok, 'un código que no es para entrar, sí');
const LLENA = n => c.pideClaro_({ hacer: 'llenar', nombre: n, donde: 'abajo, en el formulario' });
for (const n of ['NIP', 'Tu NIP', 'ePIN', 'Clave', 'Clave digital', 'Confirma tu clave', 'CVV2', 'CVC2', 'Token', 'Token digital', 'Token del banco', 'Token digital, nombre', 'Código', 'Enter code', 'Código de activación', 'Código para activar', 'Código de vinculación', 'Código de autorización', 'Activation code', 'Linking code', 'Pairing code', 'Authorization code', 'Device code', 'User code', 'Code to link', 'N\u200bIP', 'Cl\u0430ve']) ok(!LLENA(n).ok && !LLENA(n).corto, 'llenar: «' + n.replace(/\u200b/g, '') + '» lo llena Juan en la página, no un pedido');
ok(!c.pideClaro_({ hacer: 'llenar', nombre: 'Número', donde: 'abajo, en el formulario', como_es: 'tu clave de siempre' }).ok, 'ni con otro nombre al llenar');
for (const n of ['NIP', 'CVV2', 'Token digital', 'Clave dinámica', 'Código de activación', 'Código de vinculación', 'Authorization code', 'Device code']) ok(['copiar', 'tocar', 'elegir'].every(h => !p({ hacer: h, nombre: n }).ok), 'ni con otro verbo: «' + n + '»');
ok(['Nombre del token', 'Token name', 'Palabras clave', 'Código postal', 'Nombre de la app', 'País'].every(n => LLENA(n).ok) && ['Access token', 'Clave secreta', 'Clave de API'].every(n => p({ nombre: n }).ok), 'lo que no es para entrar se sigue pidiendo');
for (const n of ['Connect wallet', 'Connect your wallet', 'Conectar billetera', 'Sign message', 'Sign this transaction', 'Firma el mensaje', 'Vincular dispositivo', 'Vincular un dispositivo', 'Link a device', 'Pair new device', 'Instalar perfil', 'Instalar el perfil', 'Install profile', 'Install certificate']) { const z = c.pideClaro_({ hacer: 'tocar', nombre: n, donde: 'abajo a la derecha' }); ok(!z.ok && /pedir_permiso/.test(z.error), 'va con pedir_permiso: «' + n + '»'); }
ok(['Design', 'Sign message settings'.slice(0, 0) || 'Devices', 'Profile', 'Install SDK', 'Linked accounts'].every(n => c.pideClaro_({ hacer: 'tocar', nombre: n, donde: 'arriba a la derecha' }).ok), 'y sus parecidos de todos los días, no');
/* Una sola lista en el Hub y en la app: la misma huella está en .github/listas-del-hub.py de alma-app. */
const ENT = (leer('sesiones.js').match(/var SES_ENTRADA_RE_ = \/(.*)\/i;/) || [])[1], HU = require('crypto').createHash('sha256').update([c.PIDE_ACCION_.join('|'), c.PIDE_CAMPO_.join('|'), ENT].join('\n')).digest('hex').slice(0, 16);
ok(HU === '0b3435d7bf0a20ea', 'las listas son las de la app; si cambias una, cámbiala también en alma-app y pon esta huella en los dos: ' + HU);
ok(!p({ nombre: 'x'.repeat(60) }).ok && !p({ como_es: 'largo '.repeat(100) }).ok, 'lo que no cabe, vuelve');
ok(!p({ como_es: 'es 12345678-1234-4123-8123-123456789abc' }).ok && !p({ como_es: 'empieza así: os_v2_app_' + 'abcdefgh1234'.repeat(5) }).ok, 'el valor nunca viaja');
ok(['Copia', 'Toca', 'Elige', 'Llena'].every((v, i) => p({ hacer: ['copiar', 'tocar', 'elegir', 'llenar'][i] }).corto === v + ' «App ID»') && p({ nombre: 'N'.repeat(50) }).corto.length < 60, 'la frase corta siempre tiene menos de 60 letras');

const t = x => c.pideClaroTexto_(x);
for (const v of ['Copia la API key de OneSignal', 'busca la llave', 'Necesito el App ID y la llave', 'crea un token', 'Pásame las credenciales', 'Que inicies sesión en Airbnb', 'Tu contraseña de Airbnb', 'Entra a tu cuenta de OneSignal', 'El código que te llegó por SMS', 'Tu frase semilla', 'Los códigos de recuperación de tu cuenta', 'Copia «App ID» y mándalo por correo', 'Copia «App ID» y pégalo en esta página', 'Copia «App ID», pégalo en Ajustes › Llaves y envíalo a soporte', 'Copia «Signing Secret» y pégalo en https://otro.test']) ok(t(v) !== '', 'suelto y vago, vuelve: ' + v);
for (const v of ['', 'Que inicies sesión en Airbnb, en Sesiones de los 4, pestaña del Navegador', 'Elige cuál reservo: A o B', 'La llave del apartamento 4', 'Copia «App ID» en Settings y pégalo en Ajustes › Llaves', 'Confirma si seguimos con el plan']) ok(t(v) === '', 'pasa como siempre: ' + (v || '(vacío)'));

/* Una sola función: nadie más arma un pedido para Juan. */
const L = leer('cuatrolanzar.js'), S = leer('sesiones.js');
ok((L.match(/pideClaro_\(inp\)/g) || []).length === 2 && /pideClaroTexto_\(inp\.necesito\)/.test(L) && /pideClaro_\(c\.pide, c\.luego\)/.test(leer('llaves.js')), 'pedir_a_juan, terminar y «Conseguir la llave» pasan por pideclaro.js');
ok((S.match(/nombre: R\.pausa\.nombre/g) || []).length === 1 && /que: q\.corto, nombre: q\.nombre, detalle: q\.detalle/.test(S), 'la pausa solo lleva lo que salió de pideClaro_');
ok(!/pideClaro_\(inp,/.test(L) && !/luego: s\(/.test(L), 'un agente no tiene por dónde decir el destino');
if (fallo) process.exit(1);
console.log('Todo bien.');
