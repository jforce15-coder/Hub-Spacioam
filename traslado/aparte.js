/* Separa del Hub una parte (el Kindle, Precios) al publicar: el código sigue en apps-script/ y aquí se reparte en dos proyectos de
   Apps Script. Decisión 207 (docs/decisiones/207-kindle-aparte.md).
     · La PARTE sube a su propio proyecto (una biblioteca del Mudador, como el Código vivo): sus archivos y un «puente».
     · El HUB sube sin esos archivos, con el mismo puente del otro lado y la biblioteca en su manifiesto. Sigue recibiendo
       todo en su dirección de siempre; lo del Kindle se lo pasa a la biblioteca en la misma ejecución.
   La FRONTERA (traslado/aparte/<parte>.json) es la lista cerrada de lo que cada lado usa del otro. Se compara con el código
   leído con acorn: si alguien usa algo que no está en la lista, o si nace un archivo de Kindle sin sitio, aquí falla.
   Cómo cruza cada cosa:
     · una función: del otro lado hay una con el mismo nombre que la llama (typeof y el nombre en el stack siguen igual);
     · un valor (CFG, listas): se lee por el puente en cada uso, así nunca queda una copia vieja;
     · Propiedades, caché, candado, ScriptApp y Session: los da el Hub (la biblioteca tendría los suyos, vacíos).
   Encender o apagar: "aparte": { "kindle": true | false } en el proyecto hub de traslado/proyectos.json.
   Una parte que ya no cabe en el Hub (Precios) nace «fuera»: "aparte": { "precios": "fuera" }. Sus archivos no suben al Hub ni a
   ningún lado, y en el Hub queda el puente con cada función suya respondiendo { ok: false, apagado: true }: unir no crea nada
   en Google y el Hub mide lo que de verdad sube. Se enciende igual que el Kindle (true, con su biblioteca creada).
   Decisión 251 (docs/decisiones/251-precios-aparte.md).
     node traslado/aparte.js kindle --revisar            la frontera está al día (y cuánto mide cada lado)
     node traslado/aparte.js kindle --escribir           reescribe del_hub, al_hub y servicios con lo que usa el código
     node traslado/aparte.js kindle --exportar <carpeta> deja ahí el proyecto de la parte, para mirarlo o llevarlo a su repo */
const cp = require('child_process'), fs = require('fs'), path = require('path');
const { ligar_ } = require('./acortar.js');
const RAIZ = path.join(__dirname, '..');
/* Lo que Google le da a cada script por separado: siempre el del Hub, y corre en el Hub. */
const SERVICIOS_ = ['PropertiesService', 'CacheService', 'LockService', 'ScriptApp', 'Session'];

function config(parte) { return JSON.parse(fs.readFileSync(path.join(__dirname, 'aparte', parte + '.json'), 'utf8')); }

function analizar_(acorn, src) {
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
  const { usos } = ligar_(ast);   // sin dueño (null) = global: de este archivo, del otro lado o de Google
  const funciones = new Set(ast.body.filter(s => s.type === 'FunctionDeclaration').map(s => s.id.name));
  const nombres = new Set(funciones);
  ast.body.forEach(s => {
    if (s.type === 'ClassDeclaration') nombres.add(s.id.name);
    if (s.type === 'VariableDeclaration') s.declarations.forEach(d => { if (d.id.type !== 'Identifier') throw new Error('línea ' + d.loc.start.line + ': declara un nombre por línea arriba del archivo, sin desarmar listas'); nombres.add(d.id.name); });
  });
  const cortas = new Set(), metodos = {}, asignadas = new Set(), alCargar = new Set();
  (function ir(n, dentro) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(x => ir(x, dentro)); return; }
    if (n.type === 'Property' && n.shorthand) cortas.add(n.value.type === 'AssignmentPattern' ? n.value.left : n.value);
    if (n.type === 'MemberExpression' && n.object.type === 'Identifier') metodos[n.object.start] = n.computed ? '[…]' : n.property.name;
    if (n.type === 'AssignmentExpression') asignadas.add(n.left);
    if (n.type === 'UpdateExpression') asignadas.add(n.argument);
    if (n.type === 'Identifier' && !dentro) alCargar.add(n);
    const d = dentro || /Function/.test(n.type);
    for (const k in n) if (k !== 'loc' && k !== '_ambito' && n[k] && typeof n[k] === 'object') ir(n[k], d);
  })(ast.body, false);
  const libres = [];
  usos.forEach((v, id) => { if (!v) libres.push({ nombre: id.name, a: id.start, b: id.end, linea: id.loc.start.line, corta: cortas.has(id), metodo: metodos[id.start] || '', asigna: asignadas.has(id), carga: alCargar.has(id) }); });
  return { funciones, nombres, libres };
}

/* lista = [{name,type,source}] de apps-script. Devuelve { del_hub, al_hub, servicios, errores, hub, parte }. */
function separarAqui_(acorn, lista, cfg, op) {
  const errores = [], dela = new Set(cfg.archivos), quedan = new Set(Object.keys(cfg.se_quedan || {}));
  const js = lista.filter(a => a.type === 'SERVER_JS'), prefijo = new RegExp(cfg.prefijo);
  cfg.archivos.forEach(n => { if (!js.some(a => a.name === n)) errores.push(n + '.js está en la frontera y ya no existe: quítalo de «archivos»'); });
  js.forEach(a => { if (prefijo.test(a.name) && !dela.has(a.name) && !quedan.has(a.name)) errores.push(a.name + '.js es nuevo: ponlo en «archivos» (va con ' + cfg.nombre + '). Solo si lo usa también el Hub va en «se_quedan», con su tope'); });
  const inf = {}, dueno = {};
  js.forEach(a => { inf[a.name] = analizar_(acorn, a.source); inf[a.name].nombres.forEach(n => { dueno[n] = a.name; }); });
  const esFn = n => inf[dueno[n]].funciones.has(n), del = {}, al = {}, serv = {};
  const cambios = {};
  js.forEach(a => {
    const enParte = dela.has(a.name); cambios[a.name] = [];
    inf[a.name].libres.forEach(r => {
      const donde = a.name + '.js:' + r.linea;
      if (enParte && SERVICIOS_.includes(r.nombre)) {
        if (!r.metodo || r.metodo === '[…]') { errores.push(donde + ': «' + r.nombre + '» solo se usa como ' + r.nombre + '.metodo()'); return; }
        serv[r.nombre + '.' + r.metodo] = 1; cambios[a.name].push([r, 'APARTE_.' + r.nombre]); return;
      }
      const d = Object.prototype.hasOwnProperty.call(dueno, r.nombre) ? dueno[r.nombre] : null;
      if (!d || d === a.name || dela.has(d) === enParte) return;
      if (r.asigna) errores.push(donde + ': cambia «' + r.nombre + '», que es del otro lado. Hazlo con una función de ' + d + '.js');
      if (r.carga) errores.push(donde + ': usa «' + r.nombre + '» (de ' + d + '.js) al cargar el archivo, cuando el puente todavía no existe. Úsalo dentro de una función');
      (enParte ? del : al)[r.nombre] = 1;
      if (!esFn(r.nombre)) cambios[a.name].push([r, (enParte ? 'APARTE_.' : 'aparte' + cfg.simbolo + '_().') + r.nombre]);
    });
  });
  const r = { del_hub: Object.keys(del).sort(), al_hub: Object.keys(al).sort(), servicios: Object.keys(serv).sort(), errores };
  if (!(op && op.escribir)) for (const k of ['del_hub', 'al_hub', 'servicios']) {
    const ya = cfg[k] || [], mas = r[k].filter(x => !ya.includes(x)), menos = ya.filter(x => !r[k].includes(x));
    if (mas.length) errores.push('la frontera creció (' + k + '): ' + mas.join(', ') + '. Mira si de verdad hace falta cruzarla; si sí, node traslado/aparte.js ' + cfg.id + ' --escribir');
    if (menos.length) errores.push('la frontera se achicó (' + k + '): ' + menos.join(', ') + '. Corre node traslado/aparte.js ' + cfg.id + ' --escribir');
  }
  const poner = a => {
    let s = a.source;
    cambios[a.name].sort((x, y) => y[0].a - x[0].a).forEach(([u, t]) => { s = s.slice(0, u.a) + (u.corta ? u.nombre + ': ' : '') + t + s.slice(u.b); });
    return Object.assign({}, a, { source: s });
  };
  const fn = l => l.filter(esFn), val = l => l.filter(n => !esFn(n)), lee = l => val(l).map(n => '  get ' + n + '() { return ' + n + '; }');
  const porServ = {}; r.servicios.forEach(x => { const [o, m] = x.split('.'); (porServ[o] = porServ[o] || []).push(m); });
  const hub = 'aparte' + cfg.simbolo + '_';
  /* El lado del Hub: la biblioteca se conecta una vez por ejecución, solo si algo del Kindle se usa. */
  const puenteHub = 'var APARTE_' + cfg.simbolo + '_ = null;\nfunction ' + hub + '() {\n  if (!APARTE_' + cfg.simbolo + '_) APARTE_' + cfg.simbolo + '_ = ' + cfg.simbolo + '.conectar({\n' +
    fn(r.del_hub).map(n => '  ' + n + ': ' + n).concat(lee(r.del_hub), Object.keys(porServ).map(o => '  ' + o + ': { ' + porServ[o].map(m => m + ': function (a) { return arguments.length ? ' + o + '.' + m + '(a) : ' + o + '.' + m + '(); }').join(', ') + ' }')).join(',\n') +
    '\n  });\n  return APARTE_' + cfg.simbolo + '_;\n}\n' + fn(r.al_hub).map(n => 'function ' + n + '() { return ' + hub + '().' + n + '.apply(undefined, arguments); }').join('\n') + '\n';
  const puenteParte = 'var APARTE_ = null;\nfunction conectar(hub) {\n  APARTE_ = hub;\n  return {\n' + fn(r.al_hub).map(n => '  ' + n + ': ' + n).concat(lee(r.al_hub)).join(',\n') + '\n  };\n}\n' +
    fn(r.del_hub).map(n => 'function ' + n + '() { return APARTE_.' + n + '.apply(undefined, arguments); }').join('\n') + '\n';
  /* «fuera»: todavía no hay biblioteca. Cada función de la parte existe en el Hub y responde que no está encendida; nunca tira. */
  const fueraTxt = JSON.stringify({ ok: false, apagado: true, error: cfg.nombre + ' todavía no está encendido.' });
  const puenteFuera = 'function ' + hub + '() { return ' + fueraTxt + '; }\n' + fn(r.al_hub).map(n => 'function ' + n + '() { return ' + hub + '(); }').join('\n') + '\n';
  if (op && op.fuera && val(r.al_hub).length) errores.push('«fuera»: el Hub lee valores de ' + cfg.nombre + ' (' + val(r.al_hub).join(', ') + ') y sin biblioteca no existen. Pásalos por una función');
  const man = lista.find(a => a.name === 'appsscript'), base = man ? JSON.parse(man.source) : {};
  const manHub = JSON.parse(JSON.stringify(base)); manHub.dependencies = manHub.dependencies || {};
  manHub.dependencies.libraries = (manHub.dependencies.libraries || []).concat([{ userSymbol: cfg.simbolo, libraryId: (op && op.id) || 'PENDIENTE', version: '0', developmentMode: true }]);
  const manParte = { timeZone: base.timeZone, dependencies: {}, exceptionLogging: base.exceptionLogging, runtimeVersion: 'V8' };
  const json = o => ({ name: 'appsscript', type: 'JSON', source: JSON.stringify(o, null, 2) });
  r.hub = lista.filter(a => a.name !== 'appsscript' && !dela.has(a.name)).map(a => a.type === 'SERVER_JS' ? poner(a) : a)
    .concat([{ name: 'aparte_' + cfg.id, type: 'SERVER_JS', source: op && op.fuera ? puenteFuera : puenteHub }, json(op && op.fuera ? base : manHub)]);
  r.parte = js.filter(a => dela.has(a.name)).map(poner).concat([{ name: 'aparte_puente', type: 'SERVER_JS', source: puenteParte }, json(manParte)]);
  return r;
}

/* Desde cualquier proceso (acorn necesita --expose-internals). A diferencia de compactar, si algo no cuadra NO se publica. */
function separar(lista, parte, op) {
  const cfg = (op && op.cfg) || config(parte);
  const r = cp.spawnSync(process.execPath, ['--expose-internals', __filename, '--stdin'], { input: JSON.stringify({ lista, cfg, op: op || {} }), maxBuffer: 256 * 1024 * 1024, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('No pude separar ' + parte + ': ' + (r.stderr || '').slice(0, 300));
  return JSON.parse(r.stdout);
}

/* Lo que sube cada proyecto. «proyectos» es traslado/proyectos.json; un proyecto sin parte ni aparte sube su carpeta tal cual. */
/* «subidas» = { kindle: scriptId }: las bibliotecas que el Mudador confirmó en ESTA corrida. Con ella (así publica empacar.js), el Hub
   solo sale si la suya subió y es la misma que dice proyectos.json: cualquier fallo de antes, el que sea, lo frena. */
function repartir(proyecto, lista, proyectos, subidas) {
  const cfg = proyectos[proyecto], limpio = r => { if (r.errores.length) throw new Error(r.errores.join(' · ')); return r; };
  if (cfg.parte) return limpio(separar(lista, cfg.parte)).parte;
  for (const p of encendidas(cfg)) {
    const id = String((proyectos[p] || {}).biblioteca_id || '');
    if (!/^[\w-]{30,}$/.test(id)) throw new Error('«aparte.' + p + '» está encendido y falta su biblioteca_id en traslado/proyectos.json: el Hub no puede subir sin ella');
    if (!proyectos[p].sincronizar) throw new Error('«aparte.' + p + '» está encendido y el proyecto ' + p + ' tiene sincronizar: false: la biblioteca se quedaría vieja');
    if (subidas && !subidas[p]) throw new Error('la biblioteca de ' + p + ' no subió en esta corrida: el Hub no se publica con una vieja');
    if (subidas && subidas[p] !== id) throw new Error('el biblioteca_id de ' + p + ' en traslado/proyectos.json no es el del proyecto que publica el Mudador: el Hub usaría el código de otro');
    lista = limpio(separar(lista, p, { id })).hub;
  }
  for (const p of fuera(cfg)) {
    if (!proyectos[p] || proyectos[p].parte !== p) throw new Error('«aparte.' + p + '» está «fuera» y no hay un proyecto ' + p + ' con esa parte en traslado/proyectos.json');
    lista = limpio(separar(lista, p, { fuera: true })).hub;
  }
  return lista;
}
function encendidas(cfg) { return Object.keys(cfg.aparte || {}).filter(p => cfg.aparte[p] === true); }
/* Las partes que todavía no tienen biblioteca: ni en el Hub ni en su proyecto. Solo vale el texto exacto «fuera». */
function fuera(cfg) { return Object.keys(cfg.aparte || {}).filter(p => cfg.aparte[p] === 'fuera'); }
/* Una parte encendida, y el Hub que la usa, salen solo de main: la biblioteca queda viva al instante. */
function soloMain(proyecto, proyectos) {
  const c = proyectos[proyecto] || {}, enUso = p => Object.keys(proyectos).some(k => k[0] !== '_' && encendidas(proyectos[k]).includes(p));
  return encendidas(c).length > 0 || (!!c.parte && enUso(c.parte));
}
/* Va en la huella: encender, apagar o cambiar el reparto publica aunque apps-script/ no cambie. */
function marca(cfg, proyectos) {
  const ps = cfg.parte ? [cfg.parte] : encendidas(cfg), fu = cfg.parte ? [] : fuera(cfg); if (!ps.length && !fu.length) return '';
  const h = require('crypto').createHash('sha256').update(fs.readFileSync(__filename));
  ps.forEach(p => h.update(fs.readFileSync(path.join(__dirname, 'aparte', p + '.json'))).update(String((proyectos[p] || {}).biblioteca_id || '')));
  fu.forEach(p => h.update('fuera:' + p).update(fs.readFileSync(path.join(__dirname, 'aparte', p + '.json'))));
  return '-p' + h.digest('hex').slice(0, 12);
}

module.exports = { separar, repartir, encendidas, fuera, soloMain, marca, config, SERVICIOS_ };

if (require.main === module) {
  if (process.argv[2] === '--stdin') {
    const o = JSON.parse(fs.readFileSync(0, 'utf8'));
    process.stdout.write(JSON.stringify(separarAqui_(require('internal/deps/acorn/acorn/dist/acorn'), o.lista, o.cfg, o.op)));
  } else {
    const [parte, que, dir] = process.argv.slice(2), { archivos } = require('./empacar.js'), cfg = config(parte);
    const r = separar(archivos(path.join(RAIZ, 'apps-script')), parte, { escribir: que === '--escribir' });
    if (r.errores.length) { r.errores.forEach(e => console.log('::error::' + cfg.nombre + ' aparte: ' + e)); process.exit(1); }
    if (que === '--escribir') { ['del_hub', 'al_hub', 'servicios'].forEach(k => { cfg[k] = r[k]; }); fs.writeFileSync(path.join(__dirname, 'aparte', parte + '.json'), JSON.stringify(cfg, null, 2) + '\n'); }
    if (que === '--exportar') { fs.mkdirSync(dir, { recursive: true }); r.parte.forEach(a => fs.writeFileSync(path.join(dir, a.name + (a.type === 'JSON' ? '.json' : '.js')), a.source)); }
    console.log(cfg.nombre + ' aparte: ' + cfg.archivos.length + ' archivos · usa ' + r.del_hub.length + ' cosas del Hub y el Hub usa ' + r.al_hub.length + ' suyas');
  }
}
