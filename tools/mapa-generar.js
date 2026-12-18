/* El estilo clay de los mapas (Decisión 042 (docs/decisiones/042-mapas-estilo-clay.md)): ds/tokens/mapa.json es la única
   fuente de los colores y el brillo de todo mapa de navegación. Las páginas no pueden leer un JSON al vuelo y Apps Script
   no lee archivos del repo: este script escribe, tal cual, las variables --mapa-* en
     · ds/tokens/mapa.css (la hoja de tokens),
     · el bloque MAPA de docs/plantillas/banco-mapa.html, alma/inicio.html y js/alma-tudia.js,
     · apps-script/mapaclay.js (MAPA_TOKENS_: lo que prueba_visual_subir exige en un banco con mapa).
   Nunca edites esos bloques a mano.
   En la app de iPhone el clay sigue la Fase del día (cielo, niebla, tinte y luz; su fuente es Alma/EstiloMapaReglas.swift de
   alma-app). Aquí todavía es un solo tono: llevar la fase a los mapas del Hub queda pendiente.
   Decisión 116 (docs/decisiones/116-mapas-por-fase-del-dia.md)
     node tools/mapa-generar.js             los reescribe
     node tools/mapa-generar.js --revisar   falla si alguno no está al día (lo usa «Revisar estándares») */
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const INI = '/* MAPA: GENERADO por tools/mapa-generar.js desde ds/tokens/mapa.json; no lo edites a mano. */';
const FIN = '/* fin MAPA */';
const BLOQUES = ['docs/plantillas/banco-mapa.html', 'alma/inicio.html', 'js/alma-tudia.js'];

function tokens(f) { return JSON.parse(fs.readFileSync(f || path.join(raiz, 'ds', 'tokens', 'mapa.json'), 'utf8')); }

function rgb(h) { const n = parseInt(String(h).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function hex(c) { return '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase(); }
function mezcla(a, b, t) { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); }

/* Los tokens → { '--mapa-base': '#2E2D2C', … } en un orden fijo */
function variables(t) {
  const c = t.ciudad, u = t.tuyo, b = t.brillo;
  return {
    '--mapa-base': c.base.toUpperCase(),
    '--mapa-fondo': c.fondo.toUpperCase(),
    '--mapa-calle': mezcla(c.base, '#000000', c.calle_hondo),
    '--mapa-linea': mezcla(c.base, '#FFFFFF', c.linea_claro),
    '--mapa-vidrio': mezcla(c.base, c.vidrio_de, c.vidrio_mezcla),
    '--mapa-tu': u.tu.toUpperCase(),
    '--mapa-alma': u.alma.toUpperCase(),
    '--mapa-ruta': u.ruta.toUpperCase(),
    '--mapa-verde': u.verde.toUpperCase(),
    '--mapa-ambar': u.ambar.toUpperCase(),
    '--mapa-rojo': u.rojo.toUpperCase(),
    '--mapa-spec': String(b.spec),
    '--mapa-rim': String(b.rim),
    '--mapa-sombra': String(b.sombra),
    '--mapa-filtro-google': t.google.filtro
  };
}
function css(t) { const v = variables(t); return ':root { ' + Object.keys(v).map((k) => k + ': ' + v[k] + ';').join(' ') + ' }'; }

function hoja(t) {
  return '/* MAPA · el estilo clay de los mapas de navegación (Juan, 7-dic-2026; Decisión 042). GENERADO por\n' +
    '   tools/mapa-generar.js desde ds/tokens/mapa.json: no lo edites a mano. Todo mapa pinta su ciudad, su calle, su ruta y\n' +
    '   tu medio solo con estas variables (en WebGL, léelas con getComputedStyle). */\n' + css(t) + '\n';
}
function bloque(archivo, t) {
  if (/\.js$/.test(archivo)) return INI + '\n    ' + JSON.stringify(css(t)) + ',\n    ' + FIN;
  return INI + '\n' + css(t) + '\n' + FIN;
}
function conBloque(texto, archivo, t) {
  const a = texto.indexOf(INI), b = texto.indexOf(FIN);
  if (a < 0 || b < a) throw new Error(archivo + ' no tiene el bloque MAPA (marcas ' + INI + ' … ' + FIN + ')');
  return texto.slice(0, a) + bloque(archivo, t) + texto.slice(b + FIN.length);
}
function appsScript(t) {
  return '/* GENERADO por tools/mapa-generar.js desde ds/tokens/mapa.json: no lo edites a mano. El estilo clay de los mapas\n' +
    '   (Decisión 042): prueba_visual_subir (apps-script/pruebavisual.js, pvMapaSinClay_) exige estas variables, con estos\n' +
    '   valores, en todo banco de prueba que dibuja un mapa de navegación. */\n' +
    'var MAPA_TOKENS_ = ' + JSON.stringify(variables(t)) + ';\n';
}

/* { ruta: contenido esperado } */
function esperados(t) {
  const out = { 'ds/tokens/mapa.css': hoja(t), 'apps-script/mapaclay.js': appsScript(t) };
  BLOQUES.forEach((f) => { out[f] = conBloque(fs.readFileSync(path.join(raiz, f), 'utf8'), f, t); });
  return out;
}

if (require.main === module) {
  const t = tokens(), revisar = process.argv.includes('--revisar');
  let fallo = 0;
  const e = esperados(t);
  Object.keys(e).forEach((f) => {
    const p = path.join(raiz, f), hoy = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
    if (hoy === e[f]) return;
    if (revisar) { console.log('::error file=' + f + '::' + f + ' no está al día con ds/tokens/mapa.json. Qué hacer: corre node tools/mapa-generar.js (nunca edites el bloque MAPA a mano).'); fallo = 1; }
    else { fs.writeFileSync(p, e[f]); console.log('escrito ' + f); }
  });
  if (!fallo) console.log(revisar ? 'Bien: los mapas usan el estilo clay de ds/tokens/mapa.json.' : 'Listo.');
  process.exitCode = fallo;
}
module.exports = { tokens, variables, css, INI, FIN };
