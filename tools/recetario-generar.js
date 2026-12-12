/* Chef del día (specs/2026-12-12-recetario, H7 · H8): Apps Script no lee archivos JSON del repo (el Mudador solo sube .js y
   .html), así que este script copia, tal cual, a un bloque de apps-script/recetariochef.js:
     · la rotación de docs/recetario-chefs.json (orden, id, nombre, restaurante, ciudad), y
     · los puntos de la revisión de fotogramas de tools/recetario-clip.js (para que el Hub no acepte un clip sin su lista).
   Una sola fuente para cada cosa (como tools/roca-generar.js). Nunca edites el bloque a mano.
     node tools/recetario-generar.js            reescribe el bloque
     node tools/recetario-generar.js --revisar  falla si el bloque no está al día (lo usa .github/recetario-clip.js) */
'use strict';
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const INI = '/* CHEF: GENERADO por tools/recetario-generar.js desde docs/recetario-chefs.json y tools/recetario-clip.js; no lo edites a mano. */';
const FIN = '/* fin CHEF */';
const ARCH = path.join(RAIZ, 'apps-script', 'recetariochef.js');

function bloque() {
  const chefs = JSON.parse(fs.readFileSync(path.join(RAIZ, 'docs', 'recetario-chefs.json'), 'utf8')).chefs;
  const C = require('./recetario-clip.js');
  const vistos = {};
  chefs.forEach((c, i) => {
    if (c.orden !== i + 1) throw new Error('docs/recetario-chefs.json: el chef ' + (i + 1) + ' tiene orden ' + c.orden + ' (van seguidos desde 1)');
    if (!/^[a-z][a-z0-9]{1,23}$/.test(c.id) || vistos[c.id]) throw new Error('docs/recetario-chefs.json: id raro o repetido: ' + c.id);
    ['nombre', 'restaurante', 'ciudad'].forEach(k => { if (!String(c[k] || '').trim()) throw new Error('docs/recetario-chefs.json: a ' + c.id + ' le falta ' + k); });
    vistos[c.id] = 1;
  });
  const filas = chefs.map(c => '  ' + JSON.stringify({ orden: c.orden, id: c.id, nombre: c.nombre, restaurante: c.restaurante, ciudad: c.ciudad }));
  return INI + '\nvar RCT_CHEFS_ = [\n' + filas.join(',\n') + '\n];\nvar RCT_REVISION_ = ' +
    JSON.stringify({ ids: C.REVISION.map(r => r.id), siempre: C.REVISION_SIEMPRE }) + ';\n' + FIN;
}
function conBloque(txt) {
  const a = txt.indexOf(INI), b = txt.indexOf(FIN);
  if (a < 0 || b < a) throw new Error('apps-script/recetariochef.js no tiene el bloque CHEF (marcas ' + INI + ' … ' + FIN + ')');
  return txt.slice(0, a) + bloque() + txt.slice(b + FIN.length);
}

module.exports = { bloque, conBloque, INI, FIN };

if (require.main === module) {
  const txt = fs.readFileSync(ARCH, 'utf8'), nuevo = conBloque(txt);
  if (process.argv.includes('--revisar')) {
    if (nuevo !== txt) { console.log('::error::apps-script/recetariochef.js no está al día con docs/recetario-chefs.json o tools/recetario-clip.js → corre node tools/recetario-generar.js'); process.exit(1); }
    console.log('Bloque CHEF al día');
  } else { fs.writeFileSync(ARCH, nuevo); console.log('apps-script/recetariochef.js: bloque CHEF reescrito'); }
}
