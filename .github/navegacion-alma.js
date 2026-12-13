/* Prueba con dobles de la herramienta «safari» (apps-script/navegacion.js), sin Google ni el centro de verdad:
   Alma le pide tareas al Departamento de Navegación (el Safari de Juan). Revisa:
   1. solo Juan (administrador principal) la usa;
   2. sin NAVEGACION_URL o NAVEGACION_LLAVE lo dice y no llama; una dirección que no es de Apps Script no sirve;
   3. la llave viaja al centro pero nunca sale en la respuesta a Alma;
   4. pedir: queda en marcha (y avisa) o trae el resultado si termina a tiempo; una tarea vacía o enorme no sale;
   5. ver sin id mira la última; un id raro no se manda;
   6. los errores del centro se dicen en simple;
   7. dos aparatos: cuenta el iPad o el iPhone conectado y la tarea va con ejecutor auto (el centro elige).
   node .github/navegacion-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const props = {}, llamadas = []; let resp = null;
const ctx = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null }) },
  uf_: (url, o) => { const b = JSON.parse(o.payload); llamadas.push({ url, b }); const r = resp(b);
    return { getResponseCode: () => 200, getContentText: () => typeof r === 'string' ? r : JSON.stringify(r) }; },
  esAdminPrincipal_: a => !!(a && a.principal), console
};
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(DIR, 'navegacion.js'), 'utf8'), ctx);
const H = (a, i) => vm.runInContext('navdepHerramienta_', ctx)(a, i), J = { principal: true };
const ID = 'T261207-170000-ab12';

ok(H({ principal: false }, { tarea: 'busca algo en la web' }).ok === false && !llamadas.length, 'otro administrador no la usa');
ok(/NAVEGACION_URL/.test(H(J, { accion: 'estado' }).error) && !llamadas.length, 'sin dirección, lo dice y no llama');
props.NAVEGACION_URL = 'https://otro.example.com/exec';
ok(/no es la de su app web/.test(H(J, { accion: 'estado' }).error) && !llamadas.length, 'una dirección que no es de Apps Script no sirve');
props.NAVEGACION_URL = 'https://script.google.com/macros/s/AKfycb' + 'x'.repeat(30) + '/exec';
ok(/NAVEGACION_LLAVE/.test(H(J, { accion: 'estado' }).error) && !llamadas.length, 'sin llave, lo dice y no llama');
props.NAVEGACION_LLAVE = 'k'.repeat(24);

resp = () => ({ ok: true, ejecutores: { ipad: { conectado: true, pagina: 'https://sitio.example/' } } });
let r = H(J, { accion: 'estado' });
ok(r.ok && r.conectado && llamadas[0].b.action === 'status' && llamadas[0].b.key === props.NAVEGACION_LLAVE, 'estado: conectado, con la llave hacia el centro');
ok(!JSON.stringify(r).includes(props.NAVEGACION_LLAVE), 'la llave no sale en la respuesta');

resp = () => ({ ok: true, ejecutores: { ipad: { conectado: false }, iphone: { conectado: true, pagina: 'https://otro.example/' } } });
r = H(J, { accion: 'estado' });
ok(r.ok && r.conectado && r.aparato === 'iPhone' && r.pagina === 'https://otro.example/', 'estado: solo el iPhone conectado también cuenta (dice cuál)');
resp = () => ({ ok: true, ejecutores: { ipad: { conectado: true, pagina: 'https://a.example/' }, iphone: { conectado: true, pagina: 'https://b.example/' } } });
ok(H(J, { accion: 'estado' }).aparato === 'iPad', 'estado: con los dos, el iPad primero (como el centro)');
resp = () => ({ ok: true, ejecutores: { ipad: { conectado: false }, iphone: { conectado: false } } });
ok(H(J, { accion: 'estado' }).conectado === false, 'estado: ninguno conectado');

resp = b => ({ ok: true, id: ID, estado: 'en_cola', aviso: 'x', task: { id: ID, estado: 'en_cola', tarea: b.tarea } });
r = H(J, { tarea: 'Busca el horario de la tienda en sitio.example' });
ok(r.ok && !r.tarea.terminada && r.aviso && /no la pidas otra vez/.test(r.que), 'pedir: queda en marcha y dice que no la pida otra vez');
ok(llamadas[llamadas.length - 1].b.ejecutor === 'auto', 'pedir: la tarea va con ejecutor auto (al aparato conectado)');
resp = () => ({ ok: true, id: ID, task: { id: ID, estado: 'hecha', resultado: 'Abre a las 9.' } });
r = H(J, { accion: 'pedir', tarea: 'Busca el horario de la tienda' });
ok(r.tarea.terminada && r.tarea.resultado === 'Abre a las 9.', 'pedir: si termina a tiempo, trae el resultado');
const antes = llamadas.length;
ok(H(J, { accion: 'pedir', tarea: 'hola' }).ok === false && H(J, { accion: 'pedir', tarea: 'x'.repeat(1600) }).ok === false && llamadas.length === antes, 'una tarea vacía o enorme no sale');

resp = b => b.action === 'tasks_list' ? { ok: true, tasks: [{ id: ID, estado: 'en_curso' }] } : { ok: true, task: { id: b.id, estado: 'necesita_humano', resultado: 'Falta iniciar sesión' } };
r = H(J, { accion: 'ver' });
ok(r.ok && r.tarea.estado === 'necesita a Juan' && llamadas[llamadas.length - 1].b.id === ID, 'ver sin id: mira la última');
ok(H(J, { accion: 'ver', id: '../x' }).ok === false, 'un id raro no se manda');

resp = () => ({ ok: false, error: 'clave no válida' });
ok(/no reconoció la llave/.test(H(J, { accion: 'lista' }).error), 'llave equivocada: lo dice en simple');
resp = () => '<html>';
ok(/no contestó como se esperaba/.test(H(J, { accion: 'lista' }).error), 'si el centro no contesta JSON, lo dice');
process.exit(fallo);
