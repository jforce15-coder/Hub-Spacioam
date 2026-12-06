#!/usr/bin/env node
/* Ningún <script> escrito dentro de una página tiene un error de sintaxis (Hub #1264, 6-dic-2026).
   alma/gasto.html llegó a main con un paréntesis de más («Unexpected token ')'») y la página entera dejó de funcionar:
   node --check solo mira los .js sueltos, no lo que va dentro del HTML. Aquí se lee cada <script> en línea de cada .html
   del repositorio (menos los de tipo JSON, plantilla o módulo) y se compila sin correrlo.
   Uso: node .github/scripts-en-linea.js [--prueba] */
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const FUERA = /(^|\/)(node_modules|vendor|\.git|pruebas\/salida)(\/|$)/;

function errores(html) {
  const out = [], re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const tipo = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1];
    if (tipo && !/^(text|application)\/(javascript|ecmascript)$/i.test(tipo)) continue;   // json, plantillas, módulos
    try { new Function(m[2]); }   // compila, no corre
    catch (e) { out.push({ linea: html.slice(0, m.index).split('\n').length, error: e.message }); }
  }
  return out;
}

function paginas(dir, lista) {
  for (const n of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, n.name), rel = path.relative(RAIZ, p);
    if (FUERA.test(rel)) continue;
    if (n.isDirectory()) paginas(p, lista);
    else if (n.name.endsWith('.html')) lista.push(rel);
  }
  return lista;
}

if (process.argv.includes('--prueba')) {
  const mal = errores('<script>var a = el("p", x ? "a" : "b" + (y ? "c" : ".")) + "d");</script>');
  const bien = errores('<script>var a = 1;</script><script type="application/json">{"a":</script><script src="x.js"></script>');
  if (mal.length !== 1 || bien.length) { console.error('✗ scripts-en-linea: la prueba propia falló'); process.exit(1); }
  console.log('✓ scripts-en-linea: la prueba propia pasa');
  process.exit(0);
}

let fallas = 0;
for (const f of paginas(RAIZ, [])) {
  for (const e of errores(fs.readFileSync(path.join(RAIZ, f), 'utf8'))) {
    fallas++;
    console.error('✗ ' + f + ' (el <script> de la línea ' + e.linea + '): ' + e.error + ' — arregla la sintaxis; así la página no funciona.');
  }
}
if (fallas) process.exit(1);
console.log('✓ Los <script> en línea de todas las páginas compilan.');
