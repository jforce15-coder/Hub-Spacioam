/* Una pieza por cosa. Decisión 136 (docs/decisiones/136-una-pieza-por-cosa.md). ds/tokens/piezas.json es la única fuente de
   las piezas compartidas (Los 4, la escala común, los estados de la pieza de Los 4, la escala de la roca y el Botón Record).
   El Botón Record vive en js/sa-record.js: Decisión 159 (docs/decisiones/159-boton-record-unico.md). La pieza de Los 4
   vive en js/alma-cuatro-colores.js (liviano: lo cargan también Pagar y la Base de Los 4, que no cargan sa-nav) y la de la
   roca y Enviar en js/sa-nav.js, y Grabar (el pedal) en js/sa-pedal.js; ninguno puede leer un JSON al vuelo y Swift no lee JSON del Hub: este script escribe, tal cual, el
   bloque PIEZAS de los dos archivos y Alma/Piezas/PiezasTokens.swift de la app (el patrón de tools/roca-generar.js).
   Nunca los edites a mano.
     node tools/piezas-generar.js                         reescribe el bloque PIEZAS de los tres archivos
     node tools/piezas-generar.js --swift <archivo>        escribe PiezasTokens.swift (p. ej. ../alma-app/Alma/Piezas/PiezasTokens.swift)
     node tools/piezas-generar.js --revisar [--swift <f>]  falla si un bloque (o el Swift) no está al día (lo usan los checks) */
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const INI = '/* PIEZAS: GENERADO por tools/piezas-generar.js desde ds/tokens/piezas.json; no lo edites a mano. */';
const FIN = '/* fin PIEZAS */';
const ARCHIVOS = ['js/alma-cuatro-colores.js', 'js/sa-nav.js', 'js/sa-pedal.js', 'js/sa-record.js'];

function tokens(f) { return JSON.parse(fs.readFileSync(f || path.join(raiz, 'ds', 'tokens', 'piezas.json'), 'utf8')); }

/* sin los comentarios («_»): eso es documentación */
function limpio(o) {
  if (Array.isArray(o)) return o.map(limpio);
  if (o && typeof o === 'object') { const r = {}; Object.keys(o).forEach((k) => { if (k !== '_') r[k] = limpio(o[k]); }); return r; }
  return o;
}
/* sa-nav lleva la escala, la roca y Enviar (los colores de Los 4 viven en un solo archivo de la web: los revisan
   .github/los4-isla.js y .github/organigrama.js); sa-pedal.js lleva solo Grabar (el pedal); alma-cuatro-colores.js lleva todo. */
function parte(t, nombre) {
  const o = limpio(t), n = String(nombre || '');
  if (/sa-pedal\.js$/.test(n)) return { version: o.version, grabar: o.grabar };
  /* sa-record.js (el Botón Record único, Decisión 159) lleva solo lo suyo: es liviano; los demás no lo llevan. */
  if (/sa-record\.js$/.test(n)) return { record: o.record };
  delete o.record;
  if (/sa-nav\.js$/.test(n)) { delete o.los4; delete o.grabar; }
  return o;
}
function bloqueJS(t, nombre) { return INI + '\n  var PIEZAS = ' + JSON.stringify(parte(t, nombre)) + ';\n  ' + FIN; }
function conBloque(src, t, nombre) {
  const a = src.indexOf(INI), b = src.indexOf(FIN);
  if (a < 0 || b < a) throw new Error((nombre || 'el archivo') + ' no tiene el bloque PIEZAS (marcas ' + INI + ' … ' + FIN + ')');
  return src.slice(0, a) + bloqueJS(t, nombre) + src.slice(b + FIN.length);
}

const f = (v) => { const s = String(Math.round(v * 10000) / 10000); return /[.e]/.test(s) ? s : s + '.0'; };
const hex = (h) => '0x' + h.replace('#', '').toUpperCase();
const nombreSwift = (k) => k.replace(/_([a-z])/g, (m, c) => c.toUpperCase());

function swift(t) {
  const L = t.los4, E = t.escala, ES = t.estados, RO = t.roca.escala, EN = t.enviar, G = t.grabar;
  const roles = L.orden.map((r) => '        [' + L.roles[r].map(hex).join(', ') + ']').join(',\n');
  const estado = (k) => {
    const e = ES[k];
    return '        static let ' + nombreSwift(k) + ' = Estado(escala: ' + f(e.escala) + ', opacidad: ' + f(e.opacidad) + ', borde: ' + e.borde +
      ', aro: ' + (e.aro === null ? '.ninguno' : e.aro === 'propio' ? '.propio' : '.color(' + hex(e.aro) + ')') + ', punteado: ' + e.punteado + ', late: ' + f(e.late) + ')';
  };
  const nombres = Object.keys(ES).filter((k) => k !== '_' && k !== 'aro');
  const roca = Object.keys(RO).map((k) => '        static let ' + nombreSwift(k) + ': [(uso: String, lado: CGFloat)] = [' + Object.keys(RO[k]).map((u) => '("' + u + '", ' + f(RO[k][u]) + ')').join(', ') + ']').join('\n');
  return '// GENERADO por tools/piezas-generar.js (Hub) desde ds/tokens/piezas.json: no lo edites a mano.\n' +
    '// Una pieza por cosa (Hub Decisión 136): los mismos números que las piezas de la web (bloque PIEZAS de js/alma-cuatro-colores.js\n' +
    '// y js/sa-nav.js). Lo revisa el robot (testflight.yml): si cambias un número aquí y no en piezas.json, falla.\n' +
    'import CoreGraphics\n\n' +
    'enum PiezasTokens {\n' +
    '    /// Los 4 en su orden (0 Coordinador · 1 Buscador · 2 Navegador · 3 Revisor).\n' +
    '    static let orden: [String] = [' + L.orden.map((r) => '"' + r + '"').join(', ') + ']\n' +
    '    /// [centro (núcleo), luz, borde (halo), punto] de cada uno, en neón (los de SesionesReglas.Rol).\n' +
    '    static let roles: [[UInt32]] = [\n' + roles + '\n    ]\n' +
    '    /// Su borde en claro (SesionesReglas.Rol.claroHex).\n' +
    '    static let claros: [UInt32] = [' + L.orden.map((r) => hex(L.claro[r])).join(', ') + ']\n\n' +
    '    /// La escala común: el lado de la caja de una pieza (su resplandor la llena), el alto de la píldora y el toque mínimo.\n' +
    '    enum Escala {\n' +
    '        static let pequeno: CGFloat = ' + f(E.pequeno) + ', mediano: CGFloat = ' + f(E.mediano) + ', grande: CGFloat = ' + f(E.grande) + '\n' +
    '        static let pildoraAlto: CGFloat = ' + f(E.pildora_alto) + ', toque: CGFloat = ' + f(E.toque) + '\n' +
    '    }\n\n' +
    '    /// Cómo se ve la pieza de Los 4 en cada estado (el aro: diámetro y ancho en fracción de la caja, con un mínimo en pt).\n' +
    '    struct Estado: Equatable {\n' +
    '        enum Aro: Equatable { case ninguno, propio, color(UInt32) }\n' +
    '        let escala: Double, opacidad: Double, borde: Bool, aro: Aro, punteado: Bool, late: Double\n' +
    '    }\n' +
    '    enum Estados {\n' +
    '        static let aroDiametro: CGFloat = ' + f(ES.aro.diametro) + ', aroAncho: CGFloat = ' + f(ES.aro.ancho) + ', aroAnchoMin: CGFloat = ' + f(ES.aro.ancho_min) + ', aroCrece = ' + f(ES.aro.crece) + '\n' +
    nombres.map(estado).join('\n') + '\n' +
    '        static let todos: [String: Estado] = [' + nombres.map((k) => '"' + k + '": ' + nombreSwift(k)).join(', ') + ']\n' +
    '    }\n\n' +
    '    /// La roca en la escala común: cada tamaño nombra sus usos y cada uso es un tamaño de RocaTokens.Tam (roca.json).\n' +
    '    enum Roca {\n' + roca + '\n    }\n\n' +
    '    /// Enviar: el círculo gris con la flecha clara; apagado (sin texto) baja a esa opacidad y no se esconde (Hub Decisión 145).\n' +
    '    enum Enviar {\n' +
    '        static let lado: CGFloat = ' + f(EN.lado) + ', toque: CGFloat = ' + f(EN.toque) + '\n' +
    '        static let fondo: UInt32 = ' + hex(EN.fondo) + ', flecha: UInt32 = ' + hex(EN.flecha) + '\n' +
    '        static let apagado = ' + f(EN.apagado) + '\n' +
    '    }\n\n' +
    '    /// Grabar (Record): el pedal Consola del Estudio. El lado de cada tamaño y el color de cada estado.\n' +
    '    enum Grabar {\n' +
    '        static let pequeno: CGFloat = ' + f(G.escala.pequeno) + ', mediano: CGFloat = ' + f(G.escala.mediano) + ', grande: CGFloat = ' + f(G.escala.grande) + '\n' +
    '        static let rojo: UInt32 = ' + hex(G.colores.rojo) + ', verde: UInt32 = ' + hex(G.colores.verde) + ', ambar: UInt32 = ' + hex(G.colores.ambar) + ', gris: UInt32 = ' + hex(G.colores.gris) + '\n' +
    '    }\n' +
    (t.record ? '\n    /// El Botón Record único (Hub Decisión 159): círculos chico, mediano y grande; la píldora completa con «Record»; su LED.\n' +
    '    enum Record {\n' +
    '        static let chico: CGFloat = ' + f(t.record.chico) + ', mediano: CGFloat = ' + f(t.record.mediano) + ', grande: CGFloat = ' + f(t.record.grande) + '\n' +
    '        static let pildoraAlto: CGFloat = ' + f(t.record.pildora_alto) + ', toque: CGFloat = ' + f(t.record.toque) + ', led: CGFloat = ' + f(t.record.led) + ', bajaPx: CGFloat = ' + f(t.record.baja_px) + '\n' +
    Object.keys(t.record.colores).map((k) => '        static let ' + nombreSwift(k) + ': UInt32 = ' + hex(t.record.colores[k])).join('\n') + '\n' +
    '    }\n' : '') +
    '}\n';
}

if (require.main === module) {
  const t = tokens(), arg = process.argv, iS = arg.indexOf('--swift'), fsw = iS > 0 ? arg[iS + 1] : null;
  /* En la app (testflight.yml) solo están piezas.json y este script: entonces revisa solo el Swift. */
  const hay = ARCHIVOS.map((rel) => path.join(raiz, rel)).filter((x) => fs.existsSync(x));
  if (arg.includes('--revisar')) {
    let mal = 0;
    hay.forEach((x) => {
      const rel = path.relative(raiz, x).split(path.sep).join('/'), src = fs.readFileSync(x, 'utf8');
      let nuevo; try { nuevo = conBloque(src, t, rel); } catch (e) { console.log('::error::' + e.message); mal = 1; return; }
      if (nuevo !== src) { console.log('::error::' + rel + ': el bloque PIEZAS no es el de ds/tokens/piezas.json. No cambies números de las piezas a mano: cámbialos en piezas.json y corre «node tools/piezas-generar.js».'); mal = 1; }
    });
    if (fsw) { const hoy = fs.existsSync(fsw) ? fs.readFileSync(fsw, 'utf8') : ''; if (hoy !== swift(t)) { console.log('::error::' + fsw + ' no es el que sale de piezas.json: corre «node tools/piezas-generar.js --swift ' + fsw + '».'); mal = 1; } }
    if (mal) process.exit(1);
    console.log('✓ las piezas' + (hay.length ? ' de la web' : '') + (fsw ? (hay.length ? ' y' : '') + ' de Swift' : '') + ' salen de ds/tokens/piezas.json'); process.exit(0);
  }
  if (fsw) { fs.mkdirSync(path.dirname(fsw), { recursive: true }); fs.writeFileSync(fsw, swift(t)); console.log(fsw + ': escrito'); }
  else hay.forEach((x) => { fs.writeFileSync(x, conBloque(fs.readFileSync(x, 'utf8'), t, x)); console.log(path.relative(raiz, x) + ': bloque PIEZAS al día'); });
}
module.exports = { tokens, bloqueJS, conBloque, swift, INI, FIN, ARCHIVOS };
