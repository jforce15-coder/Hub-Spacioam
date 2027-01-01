/* Compactar el código que se sube a Apps Script (8-dic-2026).
   Desde las 15:40Z del 8-dic el Hub contestaba a menudo, tras 120 s, con la página de Google «a server error occurred
   while reading from storage. Error code DEADLINE_EXCEEDED» (HTTP 500, sin JSON). Fallaba también un GET sin nada (que no
   lee ni una Propiedad): no era el código del Hub, era Google cargando el proyecto. Medido: un GET vacío tardaba 4-7 s en el
   Hub (6,2 MB de código) y 1 s en los otros Apps Script (Mi, Login, Voz chico); el 24-nov, con 4,1 MB, eran 3-4 s
   (vozchico.js). Cada ejecución lee el proyecto entero: a más bytes, más lenta y más expuesta a ese corte.
   Lo que se sube ya no lleva comentarios ni sangría (casi un tercio de los bytes): el repo los conserva todos. Desde el
   17-dic-2026 tampoco los espacios entre tokens que no hacen falta («a = b» sube «a=b»; ~485 KB menos).
   Desde el 22-dic-2026 el Hub además sube con los nombres de adentro de cada función acortados (acortar.js; ~540 KB menos desde el 1-ene-2027):
   solo el proyecto que lo pide en proyectos.json ("acortar": true). Un archivo que no se pueda acortar sube solo compactado.
     · Se usa el analizador de JavaScript que trae Node (acorn, con --expose-internals): nunca una expresión regular que
       confunda un «//» de una URL o de una regex con un comentario.
     · Cada salto de línea se queda donde estaba: el número de línea de un error en Apps Script es el mismo del repo.
     · Se revisa solo: los tokens de lo compactado (tipo, valor y línea) tienen que ser idénticos a los del original; si
       algo no cuadra, o no hay acorn, ese archivo sube tal cual (nunca frena una publicación).
     node traslado/compactar.js <carpeta> [acortar]     dice cuánto pesa lo que se subiría (lo usa .github/tamano-apps-script.js)
   Decisión 021 (docs/decisiones/021-codigo-compactado.md).
   Como módulo: compactarArchivos([{ name, type, source }], { acortar }) devuelve la misma lista, con source compactado en SERVER_JS. */
const cp = require('child_process'), fs = require('fs'), path = require('path');
const { acortar, cortasDe_ } = require('./acortar.js');

function acorn_() {
  try { return require('internal/deps/acorn/acorn/dist/acorn'); } catch (e) { return null; }
}

/* Tokens con su línea (para comparar original y compactado). */
function tokens_(acorn, src) {
  const out = [];
  acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: false, locations: true,
    allowHashBang: true, onToken: t => out.push(t) });
  return out;
}
function firma_(t) { return t.type.label + '\u0001' + (t.value === undefined ? '' : String(t.value)) + '\u0001' + t.loc.start.line; }

/* ¿Hace falta un espacio entre dos tokens de la misma línea? Solo si sin él se pegarían en otro token (17-dic-2026: el Hub
   llegó a 5,00 MB y el espacio entre «a = b» era ~10 % de lo que se sube): dos palabras o números («return x», «in o»),
   «+ +» y «- -» (no son «++» ni «--»), «/» junto a otra «/», a «*» o a «<», y una regex antes de una palabra (serían sus letras; 1-ene-2027), un número antes de «.»
   («1 .x» no es «1.x») y los comentarios HTML que V8 todavía entiende («<!--», «-->»). Si algo se escapara, la revisión de
   tokens de compactar() lo atrapa y ese archivo sube tal cual.
   Después de «%» siempre queda el espacio: «n%900000» viaja como «%90», que un POST con forma de formulario (curl --data) lee
   como un byte suelto y Google lo corta con 400 antes de llegar al Mudador (17-dic-2026, #1818). */
const PALABRA_ = /[\w$\\\u0080-\uffff]/;
function pegan_(a, b) {
  const x = a.slice(-1), y = b.charAt(0);
  return (PALABRA_.test(x) && PALABRA_.test(y)) || ((x === '+' || x === '-') && x === y) || (x === '/' && (/[/*<]/.test(y) || (a.length > 1 && PALABRA_.test(y)))) ||
    (y === '/' && /[/*<]/.test(x)) || (y === '.' && /\d$/.test(a)) || (x === '<' && y === '!') || (x === '-' && y === '>') || x === '%';
}

/* Rearma el archivo con sus tokens: entre dos tokens solo quedan los saltos de línea que había (o un espacio, si hace falta). */
function compactar(acorn, src) {
  const toks = tokens_(acorn, src);
  let out = '', fin = 0, antes = '';
  for (const t of toks) {
    if (t.type.label === 'eof') break;
    const hueco = src.slice(fin, t.start), saltos = (hueco.match(/\n/g) || []).length;
    const txt = src.slice(t.start, t.end);
    out += saltos ? '\n'.repeat(saltos) : (hueco && antes && pegan_(antes, txt) ? ' ' : '');
    out += txt;
    fin = t.end; antes = txt;
  }
  const resto = (src.slice(fin).match(/\n/g) || []).length;
  out += '\n'.repeat(Math.min(resto, 1));
  const a = toks.map(firma_), b = tokens_(acorn, out).map(firma_);
  if (a.length !== b.length || a.some((x, i) => x !== b[i])) throw new Error('los tokens no cuadran');
  return out;
}

/* El árbol de un archivo para acortar.js; en piezas quedan sus tokens. */
function leer_(acorn) {
  return (src, piezas) => acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true, allowHashBang: true,
    onToken: t => { if (piezas && t.type.label !== 'eof') piezas.push(t); } });
}

/* En este proceso (con --expose-internals): [{name,type,source}] → misma lista compactada, más el detalle. */
function compactarAqui_(lista, op) {
  const acorn = acorn_();
  const detalle = { compactados: 0, tal_cual: [], acortados: 0, sin_acortar: [], leen_texto: [] };
  const globales = new Set(op && op.acortar ? lista.flatMap(a => [...a.source.matchAll(/^(?:async )?function\*? ([\w$]+)/gm)].map(m => m[1])) : []);
  const cortas = cortasDe_(lista);
  const archivos = lista.map(a => {
    if (a.type !== 'SERVER_JS' || !acorn) { if (a.type === 'SERVER_JS') detalle.tal_cual.push(a.name + ' (sin acorn)'); return a; }
    if (op && op.acortar) {
      const lee = [];
      try { const s = compactar(acorn, acortar(leer_(acorn), a.source, { globales, lee, cortas })); lee.forEach(l => detalle.leen_texto.push(a.name + ':' + l)); detalle.compactados++; detalle.acortados++; return Object.assign({}, a, { source: s }); }
      catch (e) { detalle.sin_acortar.push(a.name + ' (' + String(e.message || e).slice(0, 80) + ')'); }
    }
    try { const s = compactar(acorn, a.source); detalle.compactados++; return Object.assign({}, a, { source: s }); }
    catch (e) { detalle.tal_cual.push(a.name + ' (' + String(e.message || e).slice(0, 80) + ')'); return a; }
  });
  return { archivos, detalle };
}

/* Desde cualquier proceso: lo hace un Node hijo con --expose-internals. Si falla, la lista sube tal cual. */
function compactarArchivos(lista, op) {
  try {
    const r = cp.spawnSync(process.execPath, ['--expose-internals', __filename, '--stdin'],
      { input: JSON.stringify({ lista, op: op || {} }), maxBuffer: 256 * 1024 * 1024, encoding: 'utf8' });
    if (r.status !== 0) throw new Error((r.stderr || '').slice(0, 200) || 'salida ' + r.status);
    const o = JSON.parse(r.stdout);
    if (!Array.isArray(o.archivos) || o.archivos.length !== lista.length) throw new Error('lista distinta');
    return o;
  } catch (e) {
    return { archivos: lista, detalle: { compactados: 0, acortados: 0, sin_acortar: [], leen_texto: [], tal_cual: ['todo (' + String(e.message || e).slice(0, 120) + ')'] } };
  }
}

function bytes_(lista) { return lista.reduce((s, a) => s + Buffer.byteLength(a.source, 'utf8'), 0); }

if (require.main === module) {
  if (process.argv[2] === '--stdin') {
    const o = JSON.parse(fs.readFileSync(0, 'utf8'));
    process.stdout.write(JSON.stringify(compactarAqui_(o.lista, o.op)));
  } else {
    const dir = process.argv[2] || 'apps-script';
    const lista = fs.readdirSync(dir).filter(f => /\.(js|gs)$/.test(f)).sort()
      .map(f => ({ name: path.basename(f, path.extname(f)), type: 'SERVER_JS', source: fs.readFileSync(path.join(dir, f), 'utf8') }));
    const r = compactarArchivos(lista, { acortar: process.argv[3] === 'acortar' });
    console.log(JSON.stringify({ archivos: lista.length, bytes_repo: bytes_(lista), bytes_subidos: bytes_(r.archivos), detalle: r.detalle }));
  }
}
module.exports = { compactarArchivos, compactar, bytes_ };
