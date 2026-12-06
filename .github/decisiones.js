/* REGISTROS DE DECISIÓN (Juan, 1-dic-2026, el video del prompt de Matt Pocock; docs/decisiones/README.md): las decisiones
   grandes viven en docs/decisiones/NNN-nombre.md y el código guarda su comentario y una línea que apunta ahí
   («Decisión 001 (docs/decisiones/001-….md)»). Esto revisa, sin red, que nada se quede viejo en silencio:
   1. cada registro tiene su título «# NNN · …», Estado (vigente o «reemplazada por NNN» que existe), Fecha y las partes
      Contexto, Decisión, Por qué, Lo que no se toca y Dónde vive; los números no se repiten;
   2. cada archivo de «Dónde vive» existe y lleva su línea «Decisión NNN (docs/decisiones/…)»;
   3. cada línea «Decisión NNN (…)» del código apunta a un registro que existe, con su número, y que sigue vigente;
   4. la tabla de docs/decisiones/README.md nombra cada registro.
   node .github/decisiones.js [raíz]          revisa el repo
   node .github/decisiones.js --prueba        sus propios casos (dobles) */
const fs = require('fs'), path = require('path');
const PUNTERO = /Decisi[oó]n (\d{3}) \((docs\/decisiones\/(\d{3})-[a-z0-9-]+\.md)\)/g;
const PARTES = ['Contexto', 'Decisión', 'Por qué', 'Lo que no se toca', 'Dónde vive'];
const CODIGO = /\.(js|mjs|gs|html|css|lua|sh|py|swift|ya?ml)$/;

/* registros: { 'docs/decisiones/001-x.md': texto }, codigo: { ruta: texto } → lista de errores (vacía = bien). */
function revisar(registros, codigo, indice) {
  const err = [], porN = {};
  for (const [ruta, t] of Object.entries(registros)) {
    const nom = path.posix.basename(ruta), m = /^(\d{3})-[a-z0-9-]+\.md$/.exec(nom);
    if (!m) { err.push(ruta + ': el nombre va como NNN-nombre-corto.md (minúsculas y guiones)'); continue; }
    const n = m[1];
    if (porN[n]) err.push(ruta + ': el número ' + n + ' ya lo usa ' + porN[n] + '; toma el siguiente libre');
    porN[n] = ruta;
  }
  for (const [ruta, t] of Object.entries(registros)) {
    const m = /^(\d{3})-/.exec(path.posix.basename(ruta)); if (!m) continue;
    const n = m[1];
    if (!new RegExp('^# ' + n + ' · \\S').test(t)) err.push(ruta + ': la primera línea es «# ' + n + ' · título en una frase»');
    const est = /^\*\*Estado:\*\* (vigente|reemplazada por (\d{3}))\s*$/m.exec(t);
    if (!est) err.push(ruta + ': falta «**Estado:** vigente» (o «reemplazada por NNN»)');
    else if (est[2] && !porN[est[2]]) err.push(ruta + ': dice «reemplazada por ' + est[2] + '» y ese registro no existe');
    if (!/^\*\*Fecha:\*\* \S/m.test(t)) err.push(ruta + ': falta «**Fecha:** …»');
    for (const p of PARTES) if (!new RegExp('^## ' + p + '\\s*$', 'm').test(t)) err.push(ruta + ': falta la parte «## ' + p + '»');
    const donde = (t.split(/^## Dónde vive\s*$/m)[1] || '').split(/^## /m)[0];
    const archivos = [...donde.matchAll(/`([^`\s]+)`/g)].map((x) => x[1]);
    if (!archivos.length) err.push(ruta + ': «Dónde vive» nombra al menos un archivo entre comillas invertidas');
    /* Una decisión reemplazada ya no se cuida en el código: sus archivos apuntan a la nueva (regla 3). */
    if (!(est && est[2])) for (const f of archivos) {
      if (!(f in codigo)) { err.push(ruta + ': «Dónde vive» nombra ' + f + ' y no existe (¿se movió? corrige el registro)'); continue; }
      const p = [...codigo[f].matchAll(PUNTERO)];
      if (!p.some((x) => x[1] === n && x[2] === ruta)) err.push(f + ': le falta su línea «Decisión ' + n + ' (' + ruta + ')» junto al código que la decisión cuida (no borres el comentario que explica el rodeo)');
    }
    if (indice !== undefined && indice.indexOf('(' + path.posix.basename(ruta) + ')') < 0) err.push('docs/decisiones/README.md: la tabla no nombra ' + path.posix.basename(ruta));
  }
  for (const [f, t] of Object.entries(codigo)) {
    for (const x of t.matchAll(PUNTERO)) {
      if (x[1] !== x[3]) err.push(f + ': «Decisión ' + x[1] + '» apunta a ' + x[2] + ' (otro número)');
      else if (!(x[2] in registros)) err.push(f + ': «Decisión ' + x[1] + '» apunta a ' + x[2] + ', que no existe');
      else { const r = /\*\*Estado:\*\* reemplazada por (\d{3})/.exec(registros[x[2]]); if (r) err.push(f + ': la decisión ' + x[1] + ' fue reemplazada por la ' + r[1] + ': apunta a la nueva'); }
    }
  }
  return err;
}

function archivosDe(raiz) {
  const out = {};
  const ir = (d) => {
    for (const e of fs.readdirSync(path.join(raiz, d), { withFileTypes: true })) {
      const r = d ? path.posix.join(d, e.name) : e.name;
      if (/^(\.git|node_modules|vendor)$/.test(e.name) || r === 'docs/decisiones' || r === '.github/decisiones.js') continue;
      if (e.isDirectory()) ir(r);
      else if (CODIGO.test(e.name) && !/instalar-[a-z-]+\.sh$/.test(e.name)) { try { out[r] = fs.readFileSync(path.join(raiz, r), 'utf8'); } catch (x) {} }
    }
  };
  ir('');
  return out;
}

let fallo = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
if (process.argv[2] === '--prueba') {
  const R = (n, extra) => '# ' + n + ' · Algo\n**Estado:** ' + (extra || 'vigente') + '\n**Fecha:** 1-dic-2026\n\n## Contexto\nx\n## Decisión\nx\n## Por qué\nx\n## Lo que no se toca\nx\n## Dónde vive\n- `a.js`\n';
  const bien = { 'docs/decisiones/001-algo.md': R('001') }, idx = '[x](001-algo.md)';
  const linea = '// Decisión 001 (docs/decisiones/001-algo.md)\nx();';
  ok(!revisar(bien, { 'a.js': linea }, idx).length, 'prueba · un registro completo con su línea en el código pasa');
  ok(revisar(bien, { 'a.js': 'x();' }, idx).some((e) => /le falta su línea/.test(e)), 'prueba · si borran la línea del código, falla y dice qué poner');
  ok(revisar(bien, {}, idx).some((e) => /no existe \(¿se movió/.test(e)), 'prueba · si el archivo se movió, el registro viejo falla');
  ok(revisar(bien, { 'a.js': linea, 'b.js': '/* Decisión 002 (docs/decisiones/002-otra.md) */' }, idx).some((e) => /que no existe/.test(e)), 'prueba · una línea que apunta a un registro que no existe falla');
  ok(revisar(bien, { 'a.js': '// Decisión 003 (docs/decisiones/001-algo.md)' }, idx).some((e) => /otro número/.test(e)), 'prueba · el número de la línea y el del archivo tienen que coincidir');
  const viejo = { 'docs/decisiones/001-algo.md': R('001', 'reemplazada por 002'), 'docs/decisiones/002-nueva.md': R('002').replace('`a.js`', '`b.js`') };
  ok(revisar(viejo, { 'a.js': linea, 'b.js': '// Decisión 002 (docs/decisiones/002-nueva.md)' }, idx + '(002-nueva.md)').some((e) => /reemplazada por la 002/.test(e)), 'prueba · el código que apunta a una decisión reemplazada falla y dice cuál es la nueva');
  ok(!revisar(viejo, { 'a.js': '// Decisión 002 (docs/decisiones/002-nueva.md)', 'b.js': '// Decisión 002 (docs/decisiones/002-nueva.md)' }, idx + '(002-nueva.md)').some((e) => /001/.test(e)), 'prueba · la decisión reemplazada no pide su línea vieja en el código');
  ok(revisar({ 'docs/decisiones/001-algo.md': R('001').replace('## Lo que no se toca\nx\n', '') }, { 'a.js': linea }, idx).some((e) => /Lo que no se toca/.test(e)), 'prueba · un registro sin «Lo que no se toca» falla');
  ok(revisar({ 'docs/decisiones/001-algo.md': R('001'), 'docs/decisiones/001-otra.md': R('001') }, { 'a.js': linea }, idx + '(001-otra.md)').some((e) => /ya lo usa/.test(e)), 'prueba · dos registros con el mismo número fallan');
  ok(revisar(bien, { 'a.js': linea }, '').some((e) => /la tabla no nombra/.test(e)), 'prueba · un registro que no está en la tabla del README falla');
} else {
  const raiz = process.argv[2] || path.join(__dirname, '..'), dir = path.join(raiz, 'docs', 'decisiones');
  const registros = {};
  for (const f of fs.readdirSync(dir)) if (f !== 'README.md' && f.endsWith('.md')) registros['docs/decisiones/' + f] = fs.readFileSync(path.join(dir, f), 'utf8');
  const errores = revisar(registros, archivosDe(raiz), fs.readFileSync(path.join(dir, 'README.md'), 'utf8'));
  errores.forEach((e) => console.log('::error::' + e));
  ok(!errores.length, Object.keys(registros).length + ' registros de decisión: completos, con su línea en el código y sin punteros rotos (docs/decisiones/README.md)');
}
process.exit(fallo);
