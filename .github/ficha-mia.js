/* Ficha de mis datos (Juan, 20-dic-2026; apps-script/fichamia.js). Con dobles, sin red:
   1. Se arma sola desde las fuentes: gana el dato más completo y, a la par, la fuente más confiable; lo que Juan escribió manda.
   2. Sugerencias: «En tu correo tienes tu nombre incompleto… ¿Lo corregimos o lo dejamos como está?»; teléfono y correo no.
   3. «Dejarlo así» no vuelve a preguntar; «Corregir» dice dónde y calla 3 días; lo de un documento no se corrige.
   4. Nunca claves ni tarjetas; la app suma solo documento, fotos o teléfono.
   5. «Rellenar mis datos» de Los 4 lleva la ficha en el contexto; un DPI de 13 dígitos no va: «Te toca a ti».
   node .github/ficha-mia.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const props = {};
const ADM = { email: 'principal@ejemplo.test', nombre: 'Ana Pérez', tels: ['+50255550101'], principal: true };
const BANDEJA = [['1', 'cuenta@ejemplo.test', 'h', 'cuenta@ejemplo.test', 'Ana', 'Hola', '', '', 'normal'], ['2', 'cuenta@ejemplo.test', 'h', 'otro@ejemplo.test', 'Otra Persona', 'x', '', '', 'normal']];
const ctx = { console, JSON, String, Number, Object, Array, RegExp, Date, Math, isFinite, Error, encodeURIComponent, decodeURIComponent,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
  CFG: { TZ: 'America/Guatemala', MODELO_CLASIFICADOR: 'chico' },
  Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 10), base64EncodeWebSafe: x => Buffer.from(String(x)).toString('base64') },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {}, remove: () => {} }) },
  conCandado_: fn => fn(),
  cuatroPrincipal_: ses => ses && ses.email === ADM.email ? ADM : null,
  correoCuentas_: () => [{ cuenta: 'cuenta@ejemplo.test' }],
  SHEET_ACCESOS_ID: 'hoja-de-ejemplo' };
vm.createContext(ctx);
vm.runInContext(leer('cuatro.js'), ctx, { filename: 'cuatro.js' });
ctx.cuatroPrincipal_ = ses => ses && ses.email === ADM.email ? ADM : null;   // el doble, después de cuatro.js
vm.runInContext('var CORREOS_CAB_ = ' + JSON.stringify(['id', 'cuenta', 'hilo', 'de', 'de_nombre', 'asunto', 'fecha', 'fragmento', 'categoria']) + ';', ctx);
ctx.hojaCorreos_ = () => ({ getLastRow: () => BANDEJA.length + 1, getRange: () => ({ getValues: () => BANDEJA }) });
vm.runInContext(leer('fichamia.js'), ctx, { filename: 'fichamia.js' });
const c = ctx, SES = { email: ADM.email }, T = 1766000000000;
const campo = (v, id) => v.campos.filter(x => x.id === id)[0];

/* 1 · Se arma sola */
let v = c.fichaMiaApi_(SES, {});
ok(v.ok && campo(v, 'nombre').v === 'Ana Pérez' && campo(v, 'nombre').fuente === 'usuario', 'el nombre más completo gana: el del usuario («Ana Pérez») sobre el del correo («Ana»)');
ok(campo(v, 'telefono').v === '+50255550101' && campo(v, 'correo').v === 'principal@ejemplo.test', 'teléfono y correo salen de tu usuario de Alma');
ok(!campo(v, 'documento').v && !campo(v, 'nacimiento').v, 'lo que ninguna fuente sabe queda vacío');
ok(c.fichaMiaApi_({ email: 'otro@ejemplo.test' }, {}).ok === false, 'solo el administrador principal ve su ficha');

/* 2 · Sugerencias */
let s = v.sugerencias.filter(x => x.campo === 'nombre')[0];
ok(s && s.fuente === 'correo' && s.incompleto && /^En tu correo tienes tu nombre incompleto: «Ana»\. ¿Lo corregimos o lo dejamos como está\?$/.test(s.texto), 'sugiere: «En tu correo tienes tu nombre incompleto… ¿Lo corregimos o lo dejamos como está?»');
const arm = c.fichaMiaArmar_({ campos: {}, dejar: [], callar: {}, app: [] }, [{ campo: 'telefono', v: '+502 5555 0101', fuente: 'usuario' }, { campo: 'telefono', v: '+1 908 555 0101', fuente: 'telefono' }, { campo: 'correo', v: 'a@x.test', fuente: 'usuario' }, { campo: 'correo', v: 'b@x.test', fuente: 'correo' }], T);
ok(!arm.sugerencias.length, 'teléfono y correo pueden ser varios: no se sugiere cambiarlos');

/* 3 · Lo que Juan corrige manda; dejar y corregir */
v = c.fichaMiaApi_(SES, { guardar: { campo: 'nombre', v: '  Ana  María Pérez López ' } });
ok(v.ok && campo(v, 'nombre').v === 'Ana María Pérez López' && campo(v, 'nombre').confirmado && campo(v, 'nombre').fuente === 'tu', 'lo que Juan escribe queda confirmado y manda');
const sug = v.sugerencias.filter(x => x.campo === 'nombre');
ok(sug.length === 2 && sug.some(x => x.fuente === 'usuario' && x.incompleto) && sug.some(x => x.fuente === 'correo'), 'al corregir, sugiere arreglar las fuentes que quedaron incompletas (usuario y correo)');
let d = c.fichaMiaApi_(SES, { decidir: { clave: sug.filter(x => x.fuente === 'correo')[0].clave, que: 'dejar' } });
ok(d.ok && /no te lo vuelvo a preguntar/.test(d.que) && !d.sugerencias.some(x => x.fuente === 'correo'), '«Dejarlo así» no vuelve a preguntar por ese valor');
d = c.fichaMiaApi_(SES, { decidir: { clave: sug.filter(x => x.fuente === 'usuario')[0].clave, que: 'corregir' } });
ok(d.ok && /Control de usuarios/.test(d.que) && d.enlace === 'https://docs.google.com/spreadsheets/d/hoja-de-ejemplo' && !d.sugerencias.some(x => x.campo === 'nombre'), '«Corregir» dice dónde se cambia (con su enlace) y calla esa sugerencia');
const calla = JSON.parse(props.FICHA_MIA).callar, k0 = Object.keys(calla)[0];
const g4 = { campos: { nombre: { v: 'Ana María Pérez López' } }, dejar: [], callar: { [k0]: T }, app: [] }, cand = [{ campo: 'nombre', v: 'Ana Pérez', fuente: 'usuario' }];
ok(!c.fichaMiaArmar_(g4, cand, T + 1000).sugerencias.length && c.fichaMiaArmar_(g4, cand, T + 4 * 864e5).sugerencias.length === 1, '«Corregir» calla 3 días; si sigue igual, vuelve a preguntar');
ok(c.fichaMiaApi_(SES, { decidir: { clave: 'nombre|fotos|x', que: 'corregir' } }).ok === false, 'lo de tus fotos o un documento no se corrige: solo se deja');

/* 4 · Nunca claves ni tarjetas; lo de la app */
ok(c.fichaMiaApi_(SES, { guardar: { campo: 'documento', v: '4111 1111 1111 1111' } }).ok === false, 'un número de tarjeta no entra ni como documento');
ok(c.fichaMiaApi_(SES, { guardar: { campo: 'direccion', v: 'mi contraseña es hola123' } }).ok === false, 'una contraseña no entra');
ok(c.fichaMiaApi_(SES, { guardar: { campo: 'correo', v: 'no-es-correo' } }).ok === false, 'un correo mal escrito no entra');
v = c.fichaMiaApi_(SES, { guardar: { campo: 'documento', v: '1234 56789 0101' } });
ok(v.ok && campo(v, 'documento').v === '1234 56789 0101', 'un DPI de 13 dígitos sí se guarda en tu ficha');
v = c.fichaMiaApi_(SES, { sugerir: [{ campo: 'nacionalidad', v: 'Guatemalteca', fuente: 'fotos' }, { campo: 'nombre', v: 'X', fuente: 'tu' }, { campo: 'direccion', v: '4111111111111111', fuente: 'documento' }] });
ok(v.ok && campo(v, 'nacionalidad').v === 'Guatemalteca' && campo(v, 'nacionalidad').fuente === 'fotos' && /Sumé 1 dato/.test(v.que), 'la app suma solo documento, fotos o teléfono, y nada con forma de tarjeta');

/* 5 · Rellenar mis datos */
const t = c.fichaMiaContexto_(ADM);
ok(/^Ficha de mis datos/.test(t) && /Nombre completo: Ana María Pérez López \(Juan lo confirmó\)/.test(t) && /Nacionalidad: Guatemalteca \(de tus fotos\)/.test(t), 'el contexto lleva la ficha con la fuente de cada dato');
ok(!/1234/.test(t) && /Documento \(DPI o pasaporte\): lo escribe Juan \(«Te toca a ti»\)/.test(t) && !c.cuatroSecreto_(t), 'el DPI no va a Los 4 (parece tarjeta): lo escribe Juan; el contexto pasa cuatroSecreto_');
const cl = leer('cuatrolanzar.js');
ok(/pg\.modo === 'rellenar' && typeof fichaMiaContexto_ === 'function' \? fichaMiaContexto_\(adm\)/.test(cl) && /Rellena con la Ficha de mis datos/.test(cl), 'cuatroPaginaPedir_ pasa la ficha en «Rellenar mis datos» y la regla la nombra');
ok(/case 'fichaMia': return json_\(fichaMiaApi_\(ses, body\)\)/.test(leer('Código.js')), 'el Hub atiende la acción «fichaMia» con la sesión');
const pag = fs.readFileSync(path.join(DIR, '..', 'alma', 'mis-datos.html'), 'utf8');
ok(/action: "fichaMia"|pedir\(\{/.test(pag) && /Dejarlo así/.test(pag) && /Corregir/.test(pag), 'la página Mis datos pide la ficha y ofrece Corregir · Dejarlo así');

process.exit(fallo);
