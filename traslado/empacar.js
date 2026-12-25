/* Arma el pedido para el Mudador (lo usa .github/workflows/traslado.yml). Lee la llave de MUDADOR_LLAVE (secreto) y la
   pone en el archivo de salida; nunca la imprime.
     node traslado/empacar.js publicar <proyecto> <carpeta con el código> <sha> <salida.json> [crear]
       (con FORZAR=true el Mudador publica aunque la huella sea la misma; un proyecto con «biblioteca»: true va como
        «subir»: solo el código, sin versión; Decisión 165 (docs/decisiones/165-publicar-sin-versiones.md))
     node traslado/empacar.js mudador  <sha> <salida.json>          (el Mudador se sube a sí mismo: traslado/)
     node traslado/empacar.js estado   <salida.json>
   Al publicar, el código va compactado (compactar.js: sin comentarios ni sangría, con los saltos de línea en su lugar).
   Decisión 021 (docs/decisiones/021-codigo-compactado.md). */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { compactarArchivos } = require('./compactar.js');   // sin comentarios ni sangría: Google carga menos bytes en cada ejecución (8-dic-2026)
const { repartir, marca } = require('./aparte.js');   // el Kindle sube a su propio proyecto. Decisión 207 (docs/decisiones/207-kindle-aparte.md)

function archivos(dir) {
  const out = [];
  for (const f of fs.readdirSync(dir).sort()) {
    const ruta = path.join(dir, f);
    if (!fs.statSync(ruta).isFile()) continue;
    const ext = path.extname(f), nombre = path.basename(f, ext);
    if (f === 'appsscript.json') out.push({ name: 'appsscript', type: 'JSON', source: fs.readFileSync(ruta, 'utf8') });
    else if (ext === '.js' || ext === '.gs') out.push({ name: nombre, type: 'SERVER_JS', source: fs.readFileSync(ruta, 'utf8') });
    else if (ext === '.html') out.push({ name: nombre, type: 'HTML', source: fs.readFileSync(ruta, 'utf8') });
  }
  if (!out.some(a => a.name === 'appsscript')) throw new Error('Falta appsscript.json en ' + dir);
  return out;
}

/* La huella que compara el Mudador para no publicar dos veces lo mismo. Con «acortar», lo que se sube depende también del
   acortador: sin su marca, unir o quitar el acortado daba «sin cambios» y no se publicaba nada (22-dic-2026). La marca sale del
   código de acortar.js y compactar.js, y dice cuántos archivos no se acortaron: con lo mismo de entrada da siempre la misma
   (no publica en bucle). Un proyecto sin «acortar» manda la huella de su carpeta, tal cual. El sha va primero: el Mudador usa
   sus 7 letras en la descripción de la versión. */
function huella(sha, cfg, detalle, dir) {
  if (cfg.acortar !== true) return sha;
  const h = crypto.createHash('sha256');
  for (const f of ['acortar.js', 'compactar.js']) h.update(fs.readFileSync(path.join(dir || __dirname, f)));
  const sin = detalle.sin_acortar.length + detalle.tal_cual.length;
  return sha + '-a' + h.digest('hex').slice(0, 12) + (sin ? '-sin' + sin : '');
}

/* PARTES="kindle=<scriptId> …": las bibliotecas que ya subieron en esta corrida (traslado.yml). */
function partes(t) { return Object.fromEntries(String(t || '').split(/\s+/).filter(Boolean).map(x => x.split('='))); }

function armar(argv, env) {
  const llave = env.MUDADOR_LLAVE || '';
  if (!llave) throw new Error('Falta el secreto MUDADOR_LLAVE');
  const [accion] = argv;
  if (accion === 'estado') return { salida: argv[1], cuerpo: { llave, accion: 'estado' } };
  if (accion === 'mudador') {
    const dir = path.join(__dirname);
    const lista = archivos(dir).filter(a => a.name === 'appsscript' || a.name === 'Mudador');
    return { salida: argv[2], cuerpo: { llave, accion: 'actualizar_mudador', sha: argv[1], archivos: lista } };
  }
  if (accion === 'publicar') {
    const [, proyecto, dir, sha, salida, crear] = argv;
    const proyectos = JSON.parse(fs.readFileSync(path.join(__dirname, 'proyectos.json'), 'utf8')), cfg = proyectos[proyecto];
    if (!cfg || proyecto.startsWith('_')) throw new Error('Proyecto desconocido: ' + proyecto);
    const lista = repartir(proyecto, archivos(dir), proyectos, partes(env.PARTES));
    const c = compactarArchivos(lista, { acortar: cfg.acortar === true });
    /* biblioteca: true (el Código vivo del Hub) = «subir»: solo el código, sin versión ni app web. Decisión 165. */
    return { salida, detalle: c.detalle, cuerpo: { llave, accion: cfg.biblioteca === true ? 'subir' : 'publicar', proyecto, titulo: cfg.titulo, viejo: cfg.viejo, copiar: cfg.copiar,
      excluir: cfg.excluir, al_traer: cfg.al_traer, sha: huella(sha, cfg, c.detalle) + marca(cfg, proyectos), forzar: env.FORZAR === 'true', mensaje: env.MENSAJE || '', crear: crear === 'true', archivos: c.archivos } };
  }
  throw new Error('Acción desconocida: ' + accion);
}

if (require.main === module) {
  try {
    const { salida, cuerpo, detalle } = armar(process.argv.slice(2), process.env);
    fs.writeFileSync(salida, JSON.stringify(cuerpo), { mode: 0o600 });
    console.log('Pedido listo: ' + cuerpo.accion + (cuerpo.archivos ? ' · ' + cuerpo.archivos.length + ' archivos' : '') +
      (detalle ? ' · ' + detalle.compactados + ' compactados' + (detalle.tal_cual.length ? ' · tal cual: ' + detalle.tal_cual.join(', ') : '') +
        (detalle.sin_acortar.length ? ' · sin acortar: ' + detalle.sin_acortar.join(', ') : '') : ''));
    /* Sube igual, pero que se vea: algo no se acortó o este Node no trae acorn. */
    if (detalle && detalle.tal_cual.length) console.log('::warning::' + cuerpo.proyecto + ': suben tal cual, sin compactar: ' + detalle.tal_cual.join(', '));
    if (detalle && detalle.sin_acortar.length) console.log('::warning::' + cuerpo.proyecto + ': suben sin acortar: ' + detalle.sin_acortar.join(', '));
  } catch (e) { console.log('::error::' + e.message); process.exit(1); }
}
module.exports = { armar, archivos, huella };
