/* Llaves desde Ajustes (apps-script/llaves.js), con dobles de Google: sin internet ni hojas reales. 13-nov-2026: la
   pantalla de Propiedades del script ya no deja agregar más (~50) y Juan eligió guardarlas desde Ajustes (opción A).
   Revisa:
   1. sin sesión (la llave vieja del Hub o un robot), con otro usuario o con un administrador que no es el principal: no;
   2. solo los nombres de la lista permitida (nunca HUB_TOKEN, GITHUB_TOKEN ni cualquier otra propiedad);
   3. guarda con setProperty y responde solo { ok, nombre, guardada_el, termina_en }: nunca el valor;
   4. llaveEstado dice si está y sus 4 últimas letras, nunca el valor; el registro tampoco lo lleva;
   5. el Hub las enruta con la sesión verificada y la pantalla borra el campo al enviar y no lo guarda en el teléfono.
   node .github/llaves.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');

/* Las funciones de verdad: llaves.js entero y, de paraclaude.js, quién es el principal con su sesión. */
const pc = leer(path.join(DIR, 'paraclaude.js'));
const fn = n => { const m = pc.match(new RegExp('function ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}|function ' + n + '\\([^)]*\\) \\{[^\\n]*\\}')); if (!m) throw new Error('no encontré ' + n + ' en paraclaude.js'); return m[0]; };

function caja(admins) {
  const mem = { HUB_TOKEN: 'viejo', OTRA: 'x' }, filas = [], puestas = [];
  const JUAN = admins.find(a => a.email === 'juan@x');
  const ctx = {
    console: { log() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp,
    CFG: { TZ: 'America/Guatemala', TAB_LOG: 'ALMA_LOG' },
    Utilities: { formatDate: d => new Date(d).toISOString().slice(0, 16).replace('T', ' ') },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { puestas.push(k); mem[k] = String(v); }, deleteProperty: k => { delete mem[k]; } }) },
    hoja_: () => ({ appendRow: r => filas.push(r) }),
    adminsOp_: () => admins,
    /* como en Código.js: un correo que no es administrador vuelve como alguien sin permiso (principal: false) */
    adminPorEmail_: e => { e = String(e || '').trim().toLowerCase(); return admins.find(a => a.email === e) || (e ? { email: e, nombre: e, tels: [], principal: false } : null); },
    /* como en voz.js: sin sesión devuelve al principal (llave antigua del Hub). Las llaves no deben aceptarlo. */
    vozWebAdmin_: ses => (!ses ? JUAN || null : admins.find(a => (a.alternos || []).indexOf(String(ses.email || '').toLowerCase()) >= 0) || null)
  };
  vm.createContext(ctx);
  vm.runInContext(fn('esAdminPrincipal_') + '\n' + fn('paraClaudePrincipalSes_') + '\n' + leer(path.join(DIR, 'llaves.js')) + '\n' + leer(path.join(DIR, 'pideclaro.js')), ctx);
  ctx.mem = mem; ctx.filas = filas; ctx.puestas = puestas;
  return ctx;
}
const JUAN = { email: 'juan@x', nombre: 'Juan', principal: true, alternos: ['juan.otro@x'], tels: ['1'] };
const ANA = { email: 'ana@x', nombre: 'Ana', principal: false, alternos: [], tels: ['2'] };
const VALOR = 'jev_PRUEBA_0123456789abcdefZ9q7';

/* 1. Quién puede */
{ const c = caja([JUAN, ANA]);
  for (const [ses, como] of [[null, 'sin sesión (llave vieja del Hub o robot)'], [undefined, 'sin sesión'], [{}, 'con una sesión sin correo'],
    [{ email: 'ana@x' }, 'con la sesión de otro administrador'], [{ email: 'nadie@x' }, 'con la sesión de alguien que no es administrador']]) {
    c.SES_ = ses;
    const g = vm.runInContext('llaveGuardarApi_(SES_, "JEV_KEY", "' + VALOR + '")', c), e = vm.runInContext('llaveEstadoApi_(SES_)', c);
    ok(g.ok === false && !c.puestas.length && !('JEV_KEY' in c.mem), 'llaveGuardar ' + como + ': la rechaza y no guarda nada');
    ok(e.ok === false && !e.llaves, 'llaveEstado ' + como + ': la rechaza');
  }
  c.SES_ = { email: 'juan.otro@x' };
  ok(vm.runInContext('llaveEstadoApi_(SES_)', c).ok === true, 'el principal también entra con su correo alterno'); }
{ // sin nadie marcado como principal, esAdminPrincipal_ deja pasar a cualquier administrador: las llaves no
  const c = caja([Object.assign({}, ANA)]); c.SES_ = { email: 'ana@x' };
  ok(vm.runInContext('llaveGuardarApi_(SES_, "JEV_KEY", "' + VALOR + '")', c).ok === false && !c.puestas.length, 'un administrador que no está marcado como principal no guarda llaves (aunque no haya principal)'); }

/* 2. Solo la lista permitida */
{ const c = caja([JUAN, ANA]); c.SES_ = { email: 'juan@x' };
  for (const n of ['HUB_TOKEN', 'GITHUB_TOKEN', 'CLAUDE_RUTINA_TOKEN', 'jev_key', '', '__proto__', 'constructor', 'LLAVES_GUARDADAS']) {
    const r = vm.runInContext('llaveGuardarApi_(SES_, ' + JSON.stringify(n) + ', "' + VALOR + '")', c);
    ok(r.ok === false && !c.puestas.length, 'un nombre fuera de la lista («' + n + '») se rechaza sin tocar nada');
  }
  ok(c.mem.HUB_TOKEN === 'viejo', 'HUB_TOKEN sigue igual');
  for (const [v, por] of [['', 'vacía'], ['   ', 'solo espacios'], ['abc def ghi jkl mno pqr', 'con espacios'], ['corta123', 'muy corta'], ['x'.repeat(513), 'muy larga'], ['llaveñandú1234567890', 'con acentos']]) {
    const r = vm.runInContext('llaveGuardarApi_(SES_, "JEV_KEY", ' + JSON.stringify(v) + ')', c);
    ok(r.ok === false && !c.puestas.length && r.error, 'una llave ' + por + ' se rechaza con un texto claro');
  }
  const lista = (leer(path.join(DIR, 'llaves.js')).match(/var LLAVES_PERMITIDAS_ = \[([\s\S]*?)\n\];/) || [])[1] || '';
  ok(/'JEV_KEY'/.test(lista), 'JEV_KEY está en la lista permitida');
  const otros = fs.readdirSync(DIR).filter(f => /\.js$/.test(f) && f !== 'llaves.js' && /LLAVES_PERMITIDAS_\s*=/.test(leer(path.join(DIR, f))));
  ok(!otros.length, 'la lista permitida vive en un solo lugar (llaves.js)' + (otros.length ? ': también en ' + otros.join(', ') : '')); }

/* 3 y 4. Guardar y ver el estado sin el valor */
{ const c = caja([JUAN, ANA]); c.SES_ = { email: 'juan@x' };
  const antes = vm.runInContext('llaveEstadoApi_(SES_)', c), j0 = (antes.llaves || []).find(l => l.nombre === 'JEV_KEY');
  ok(antes.ok && j0 && j0.guardada === false && j0.termina_en === '', 'antes de guardarla: JEV_KEY dice «falta»');
  const r = vm.runInContext('llaveGuardarApi_(SES_, " JEV_KEY ", "  ' + VALOR + '  ")', c);
  ok(r.ok === true && c.mem.JEV_KEY === VALOR, 'el principal con sesión la guarda en las Propiedades del script (sin los espacios de los lados)');
  ok(Object.keys(r).sort().join() === 'guardada_el,nombre,ok,termina_en', 'la respuesta trae solo ok, nombre, guardada_el y termina_en');
  ok(r.termina_en === VALOR.slice(-4) && r.nombre === 'JEV_KEY' && /^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(r.guardada_el), 'termina_en son las 4 últimas letras y guardada_el la fecha');
  ok(JSON.stringify(r).indexOf(VALOR.slice(0, 12)) < 0, 'la respuesta nunca trae el valor');
  ok(c.filas.length === 1 && /JEV_KEY/.test(c.filas[0].join(' ')) && /Juan/.test(c.filas[0].join(' ')), 'queda la huella en ALMA_LOG: qué llave y quién');
  ok(JSON.stringify(c.filas).indexOf(VALOR.slice(0, 12)) < 0 && JSON.stringify(c.filas).indexOf(VALOR.slice(-4)) < 0, 'el registro no lleva el valor (ni sus letras)');
  ok(String(c.mem.LLAVES_GUARDADAS || '').indexOf(VALOR.slice(0, 12)) < 0, 'la marca de cuándo se guardó no lleva el valor');
  const e = vm.runInContext('llaveEstadoApi_(SES_)', c), j = e.llaves.find(l => l.nombre === 'JEV_KEY');
  ok(e.ok && j.guardada === true && j.termina_en === VALOR.slice(-4) && j.guardada_el === r.guardada_el, 'llaveEstado: guardada, sus 4 últimas letras y cuándo');
  ok(JSON.stringify(e).indexOf(VALOR.slice(0, 12)) < 0 && Object.keys(j).sort().join() === 'conseguir,guardada,guardada_el,nombre,para,termina_en', 'llaveEstado nunca trae el valor');
  c.mem.LLAVES_GUARDADAS = '{roto';
  ok(vm.runInContext('llaveEstadoApi_(SES_)', c).ok === true, 'si la marca de fechas se dañó, el estado igual responde'); }

/* 4b. «Conseguir la llave» y los interruptores (Juan, 24-dic-2026) */
{ const c = caja([JUAN, ANA]); c.SES_ = { email: 'juan@x' };
  const K = vm.runInContext('LLAVES_CONSEGUIR_', c), I = vm.runInContext('LLAVES_INTERRUPTOR_', c), P = vm.runInContext('LLAVES_PERMITIDAS_', c), nom = P.map(l => l.nombre);
  ok(Object.keys(K).every(n => nom.includes(n) && /^https:\/\/[a-z0-9.-]+\//.test(K[n].url) && K[n].pasos && K[n].pasos.length <= 110), '«Conseguir la llave» lleva a una dirección https con un paso corto, solo para llaves de la lista');
  /* Lo que hay que buscar en esa página sale de pideClaro_ (Decisión 259 (docs/decisiones/259-los-4-guian-dentro-de-la-pagina.md)): con su nombre, dónde está y qué no es. Las de Epi son de otra app. */
  const V = vm.runInContext('llaveEstadoApi_(SES_)', c).llaves, con = n => (V.find(l => l.nombre === n) || {}).conseguir || {};
  ok(Object.keys(K).filter(n => K[n].pide).every(n => con(n).que && con(n).que.length < 60 && con(n).nombre), 'cada llave con «pide» pasa pideClaro_: una frase corta y su nombre en la página');
  ok(con('ONESIGNAL_IOS_APP_ID').que === 'Copia «App ID»' && /No es la Organization ID/.test(con('ONESIGNAL_IOS_APP_ID').detalle) && /API keys and IDs/.test(con('ONESIGNAL_IOS_APP_ID').pasos), 'OneSignal: «Copia «App ID»», dónde está y que no es la Organization ID');
  ok(con('ONESIGNAL_IOS_KEY').que === 'Toca «Add Key»' && /Create/.test(con('ONESIGNAL_IOS_KEY').detalle) && /una sola vez/.test(con('ONESIGNAL_IOS_KEY').detalle), 'OneSignal: la llave se crea con «Add Key» y sale una sola vez');
  ok(/app de Epi/.test(con('ONESIGNAL_EPI_APP_ID').pasos) && /app de Epi/.test(con('ONESIGNAL_EPI_KEY').pasos) && !/app de Epi/.test(con('ONESIGNAL_IOS_KEY').pasos), 'las de Epi dicen que son de su propia app de OneSignal');
  ok(K.ONESIGNAL_EPI_KEY.forma.test('os_v2_app_' + 'x'.repeat(40)) && !K.ONESIGNAL_EPI_KEY.forma.test('os_v2_org_' + 'x'.repeat(40)) && !K.ONESIGNAL_EPI_APP_ID.forma.test('os_v2_app_x'), 'la llave de la organización, o el dato equivocado, no se guarda');
  const unUno = P.filter(l => l.min === 1).map(l => l.nombre).sort().join();
  ok(unUno === Object.keys(I).sort().join(), 'todo lo que se enciende con 1 y se apaga con 0 está en LLAVES_INTERRUPTOR_ con su valor de fábrica');
  const est = n => vm.runInContext('llaveEstadoApi_(SES_)', c).llaves.find(l => l.nombre === n), g = (n, v) => vm.runInContext('llaveGuardarApi_(SES_, ' + JSON.stringify(n) + ', ' + JSON.stringify(v) + ')', c);
  ok(est('CHICO_RED').encendido === true && est('IA_MAC').encendido === false, 'sin tocar, un interruptor dice su estado de fábrica');
  g('CHICO_RED', '0'); g('IA_MAC', '1'); ok(est('CHICO_RED').encendido === false && est('IA_MAC').encendido === true, 'y al tocarlo, el nuevo');
  c.mem.ESCRITORIO_ENCENDIDO = 'sí'; c.mem.NUBE_IA_ENCENDIDO = 'no'; ok(est('ESCRITORIO_ENCENDIDO').encendido === true && est('NUBE_IA_ENCENDIDO').encendido === false, 'uno guardado antes con palabras dice lo mismo que lee su código');
  ok(g('IA_MAC', 'si').ok === false && c.mem.IA_MAC === '1', 'un interruptor solo guarda 1 o 0');
  c.mem.STRIPE_SECRET = 'la-buena'; ok(g('STRIPE_SECRET', 'https://otra.cosa/copiada').ok === false && c.mem.STRIPE_SECRET === 'la-buena', 'lo que no se parece a esa llave no reemplaza a la buena'); }

/* 5. El Hub y la pantalla */
{ const cod = leer(path.join(DIR, 'Código.js')), cupo = leer(path.join(DIR, 'cupo.js'));
  ok(/case 'llaveGuardar': return json_\(llaveGuardarApi_\(ses, body\.nombre, body\.valor\)\)/.test(cod), 'la acción llaveGuardar del Hub pasa la sesión verificada');
  ok(/case 'llaveEstado': return json_\(llaveEstadoApi_\(ses\)\)/.test(cod), 'la acción llaveEstado del Hub pasa la sesión verificada');
  ok(/inicio: '[^']*\bllaveEstado llaveGuardar\b/.test(cupo), 'llaveEstado y llaveGuardar están en su canal del cupo');
  const html = leer(path.join(RAIZ, 'alma', 'inicio.html'));
  const blq = (html.match(/<script>\s*\/\* ── Llaves \(apps-script\/llaves\.js[\s\S]*?<\/script>/) || [''])[0];
  ok(!!blq, 'Ajustes tiene la sección Llaves (alma/inicio.html)');
  ok(/id="i-llave"[^>]*type="password"|type="password"[^>]*id="i-llave"/.test(html), 'el campo de la llave es de tipo contraseña');
  ok(/i\.value = "";[^\n]*hub\("llaveGuardar"|i\.value = "";[\s\S]{0,80}hub\("llaveGuardar"/.test(blq), 'el campo se borra antes de mandarla al Hub');
  ok(!/localStorage|sessionStorage|indexedDB|console\.log/.test(blq), 'la pantalla no guarda ni escribe la llave en el teléfono');
  ok(/readText\(\)/.test(blq) && /if \(!l\.guardada\) \{ mandar\(/.test(blq) && (blq.match(/\bponer\(l, v\)/g) || []).length === 3 && (blq.match(/\bmandar\(/g) || []).length === 4 && /¿Cambio la que termina en /.test(blq), 'al pegar encima de una llave que ya está, pregunta antes de cambiarla');
  ok(/admin_principal/.test(blq) && /mostrar\(false\)/.test(blq), 'la sección se ve solo con el administrador principal');
  /* En Llaves solo van llaves (Juan, 24-dic-2026): lo que se enciende y se apaga vive en su sección de Ajustes, con un botón de encender */
  const c = caja([JUAN]), P = vm.runInContext('LLAVES_PERMITIDAS_', c).map(l => l.nombre), I = Object.keys(vm.runInContext('LLAVES_INTERRUPTOR_', c));
  const saca = n => vm.runInNewContext('(' + ((blq.match(new RegExp('var ' + n + ' = ([\\[{][\\s\\S]*?\\n  [\\]}]);')) || [])[1] || 'null') + ')');
  const N = [].concat(...(saca('LL_NOM') || []).map(t => Object.entries(t[1]))), T = saca('LL_INT') || {}, de = n => N.filter(x => x[0] === n).length + (T[n] ? 1 : 0);
  const mal = P.filter(n => de(n) !== 1); ok(!mal.length, 'cada llave tiene su nombre claro en LL_NOM o su interruptor en LL_INT, una sola vez' + (mal.length ? ': revisa ' + mal.join(', ') : ''));
  const sin = I.filter(n => !T[n] || !html.includes('data-int="' + T[n][0] + '"')); ok(!sin.length, 'cada interruptor vive en una sección de Ajustes que existe, nunca en Llaves' + (sin.length ? ': ' + sin.join(', ') : ''));
  ok(!html.slice(html.indexOf('data-pag="llaves"'), html.indexOf('data-pag="diagnostico"')).includes('data-int='), 'en la página Llaves no hay interruptores'); }

process.exit(fallo);
