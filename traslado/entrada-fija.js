/* Arma la Entrada fija del Hub (entrada-fija/hub/) a partir del Código vivo (apps-script/).
   Decisión 165 (docs/decisiones/165-publicar-sin-versiones.md): la Entrada fija es el proyecto «hub» de siempre (su dirección /exec, su app web y
   sus activadores), publicado UNA vez. Solo reenvía al Código vivo, una biblioteca que usa en modo desarrollo
   (developmentMode: true): lo que se sube con «subir» queda vivo sin versión nueva. Por eso la Entrada fija necesita una
   función por cada cosa que Google llama por nombre:
     · doGet y doPost;
     · cada handler de activador: newTrigger('literal'), newTrigger(CONSTANTE) con «CONSTANTE = 'x'» en algún archivo, y
       newTrigger(x[0]) dentro de LISTA.forEach(function (x) …) con «LISTA = [['nombre', …], …]» en ese archivo.
   Lo que no se puede resolver, un handler que termina en «_» (privado: la Entrada fija no lo ve en la biblioteca) o uno que
   no existe como function de primer nivel, falla con qué hacer. Sin dependencias.
     node traslado/entrada-fija.js            escribe entrada-fija/hub/entrada.js y entrada-fija/hub/appsscript.json
     node traslado/entrada-fija.js --revisar  no escribe: falla si lo guardado no es lo que saldría (el check de estandares.yml)
   La Entrada fija solo se vuelve a publicar cuando cambia esta lista (rara vez): el check lo avisa en el PR. */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const SIMBOLO = 'Vivo';

/* archivos: { nombre: código }. Devuelve { funciones: [...], errores: [...] }. */
function handlers(archivos) {
  const errores = [], usados = new Map();   // handler → archivo donde se pidió
  const constantes = {}, primerNivel = new Set();
  for (const [f, src] of Object.entries(archivos)) {
    for (const m of src.matchAll(/\b([A-Z][A-Z0-9_]*)\s*=\s*(['"])([A-Za-z_$][\w$]*)\2/g)) constantes[m[1]] = m[3];
    for (const m of src.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)) primerNivel.add(m[1]);
  }
  const pedir = (h, f) => { if (!usados.has(h)) usados.set(h, f); };
  pedir('doGet', '(app web)'); pedir('doPost', '(app web)');
  for (const [f, src] of Object.entries(archivos)) {
    for (const m of src.matchAll(/\bnewTrigger\(\s*([^)]*?)\s*\)/g)) {
      const arg = m[1];
      let lit = /^(['"])([A-Za-z_$][\w$]*)\1$/.exec(arg), k;
      if (lit) { pedir(lit[2], f); continue; }
      if (/^[A-Z][A-Z0-9_]*$/.test(arg)) {
        if (constantes[arg]) pedir(constantes[arg], f);
        else errores.push(f + ': newTrigger(' + arg + ') sin «' + arg + " = 'nombre'» en ningún archivo. Escribe la constante con un texto fijo.");
        continue;
      }
      if ((k = /^([A-Za-z_$][\w$]*)\[0\]$/.exec(arg))) {
        /* LISTA.forEach(function (x) …) en el mismo archivo, con LISTA = [['nombre', …], …] */
        const lista = new RegExp('\\b([A-Z][A-Z0-9_]*)\\.forEach\\(\\s*function\\s*\\(\\s*' + k[1] + '\\s*\\)').exec(src);
        const decl = lista && new RegExp('\\b' + lista[1] + '\\s*=\\s*(\\[\\s*\\[[\\s\\S]*?\\]\\s*\\])\\s*[;,]').exec(src);
        const nombres = decl ? [...decl[1].matchAll(/\[\s*(['"])([A-Za-z_$][\w$]*)\1/g)].map(x => x[2]) : [];
        if (nombres.length) nombres.forEach(n => pedir(n, f));
        else errores.push(f + ': newTrigger(' + arg + ') sin una lista «LISTA = [[\'nombre\', …]]» recorrida con LISTA.forEach(function (' + k[1] + ') …). Usa un texto fijo o una constante.');
        continue;
      }
      errores.push(f + ': newTrigger(' + arg + ') no se puede resolver. Usa un texto fijo, una CONSTANTE con texto fijo o una lista LISTA.forEach.');
    }
  }
  for (const [h, f] of usados) {
    if (/_$/.test(h)) errores.push(f + ': el activador «' + h + '» termina en «_» (privado): la Entrada fija no lo ve en el Código vivo. Quítale el «_».');
    else if (!primerNivel.has(h)) errores.push(f + ': el activador «' + h + '» no existe como function de primer nivel en apps-script/. Créala o corrige el nombre.');
  }
  return { funciones: [...usados.keys()].sort((a, b) => (/^do(Get|Post)$/.test(b) - /^do(Get|Post)$/.test(a)) || a.localeCompare(b)), errores };
}

function entradaJs(funciones) {
  return ['/* Entrada fija del Hub: la arma traslado/entrada-fija.js (no la edites a mano). Decisión 165 (Publicar sin versiones).',
    '   Se publica una vez; cada función solo reenvía al Código vivo (' + SIMBOLO + ', la biblioteca en modo desarrollo). */',
    ...funciones.map(f => 'function ' + f + '(e) { return ' + SIMBOLO + '.' + f + '(e); }'), ''].join('\n');
}

function manifiesto(base, libreriaId) {
  const m = JSON.parse(JSON.stringify(base));
  m.dependencies = m.dependencies || {};
  m.dependencies.libraries = [{ userSymbol: SIMBOLO, libraryId: libreriaId || 'PENDIENTE', version: '0', developmentMode: true }];
  return JSON.stringify(m, null, 2) + '\n';
}

function leerCarpeta(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir).sort()) if (/\.(js|gs)$/.test(f)) out[f] = fs.readFileSync(path.join(dir, f), 'utf8');
  return out;
}

function armarEntrada(raiz) {
  const dir = path.join(raiz, 'apps-script');
  const { funciones, errores } = handlers(leerCarpeta(dir));
  const cfg = JSON.parse(fs.readFileSync(path.join(raiz, 'traslado', 'proyectos.json'), 'utf8'))['hub-vivo'] || {};
  const base = JSON.parse(fs.readFileSync(path.join(dir, 'appsscript.json'), 'utf8'));
  return { funciones, errores, archivos: { 'entrada.js': entradaJs(funciones), 'appsscript.json': manifiesto(base, cfg.biblioteca_id) } };
}

if (require.main === module) {
  const revisar = process.argv.includes('--revisar');
  const r = armarEntrada(RAIZ), salida = path.join(RAIZ, 'entrada-fija', 'hub');
  if (r.errores.length) { r.errores.forEach(e => console.log('::error::Entrada fija: ' + e)); process.exit(1); }
  if (revisar) {
    const distintos = Object.keys(r.archivos).filter(f => {
      try { return fs.readFileSync(path.join(salida, f), 'utf8') !== r.archivos[f]; } catch (e) { return true; }
    });
    if (distintos.length) {
      console.log('::error::La Entrada fija del Hub no está al día (' + distintos.join(', ') + '): corre node traslado/entrada-fija.js y sube entrada-fija/hub. ' +
        'Después del corte, la Entrada fija se vuelve a publicar con esta lista (Decisión 165).');
      process.exit(1);
    }
    console.log('OK: Entrada fija del Hub al día, ' + r.funciones.length + ' funciones.');
  } else {
    fs.mkdirSync(salida, { recursive: true });
    for (const [f, t] of Object.entries(r.archivos)) fs.writeFileSync(path.join(salida, f), t);
    console.log('Entrada fija escrita en entrada-fija/hub: ' + r.funciones.length + ' funciones (' + r.funciones.join(', ') + ').');
  }
}
module.exports = { handlers, entradaJs, manifiesto, armarEntrada, SIMBOLO };
