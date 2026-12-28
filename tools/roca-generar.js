/* Una sola roca (Hub #1067): ds/tokens/roca.json es la única fuente de los números de la roca. sa-nav se carga suelto en
   otros dominios (no puede leer un JSON al vuelo) y Swift no lee JSON del Hub: este script escribe, tal cual, el bloque
   ROCA de js/sa-nav.js y Alma/RocaTokens.swift de la app de iPhone. Nunca los edites a mano.
     node tools/roca-generar.js                         reescribe el bloque ROCA de js/sa-nav.js
     node tools/roca-generar.js --swift <archivo>        escribe RocaTokens.swift (p. ej. ../alma-app/Alma/RocaTokens.swift)
     node tools/roca-generar.js --revisar [--swift <f>]  falla si sa-nav (o el Swift) no está al día (lo usan los checks)
   También escribe kindle/roca.svg: la misma roca quieta y en grises para el Kindle de tinta (sin animación ni color; la
   roca siempre visible, Juan 4-dic-2026), y docs/plantillas/roca-quieta(-grande).svg: la roca en color, quieta, para los bancos
   de prueba (Juan, 10-dic-2026). */
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const INI = '/* ROCA: GENERADO por tools/roca-generar.js desde ds/tokens/roca.json; no lo edites a mano. */';
const FIN = '/* fin ROCA */';

function tokens(f) { return JSON.parse(fs.readFileSync(f || path.join(raiz, 'ds', 'tokens', 'roca.json'), 'utf8')); }

/* El bloque de sa-nav: los tokens sin los comentarios ni las descripciones de los estados (eso es documentación). */
function bloqueJS(t) {
  const o = JSON.parse(JSON.stringify(t)); delete o._; delete o.estados; if (o.expandida && o.expandida.lanzar) delete o.expandida.lanzar._;
  return INI + '\n  var ROCA = ' + JSON.stringify(o) + ';\n  ' + FIN;
}
function conBloque(nav, t) {
  const a = nav.indexOf(INI), b = nav.indexOf(FIN);
  if (a < 0 || b < a) throw new Error('js/sa-nav.js no tiene el bloque ROCA (marcas ' + INI + ' … ' + FIN + ')');
  return nav.slice(0, a) + bloqueJS(t) + nav.slice(b + FIN.length);
}

/* Un trazo SVG (M L H V C c Z, absolutos o relativos) a comandos absolutos para Path de SwiftUI. */
function comandos(dd) {
  const tk = dd.match(/[MLHVCZmlhvcz]|-?\d*\.?\d+(?:e-?\d+)?/g); let i = 0, x = 0, y = 0, x0 = 0, y0 = 0, op = '';
  const out = [], n = () => +tk[i++];
  while (i < tk.length) {
    if (/[A-Za-z]/.test(tk[i])) op = tk[i++];
    const rel = op === op.toLowerCase(), O = op.toUpperCase();
    if (O === 'Z') { out.push(['z']); x = x0; y = y0; continue; }
    if (O === 'M') { const a = n(), b = n(); x = rel ? x + a : a; y = rel ? y + b : b; x0 = x; y0 = y; out.push(['m', x, y]); op = rel ? 'l' : 'L'; continue; }
    if (O === 'L') { const a = n(), b = n(); x = rel ? x + a : a; y = rel ? y + b : b; out.push(['l', x, y]); continue; }
    if (O === 'H') { const a = n(); x = rel ? x + a : a; out.push(['l', x, y]); continue; }
    if (O === 'V') { const b = n(); y = rel ? y + b : b; out.push(['l', x, y]); continue; }
    if (O === 'C') { const v = [n(), n(), n(), n(), n(), n()]; const p = rel ? v.map((q, k) => q + (k % 2 ? y : x)) : v; out.push(['c', p[0], p[1], p[2], p[3], p[4], p[5]]); x = p[4]; y = p[5]; continue; }
    throw new Error('comando SVG no soportado: ' + op);
  }
  return out;
}
const f = (v) => { const s = String(Math.round(v * 10000) / 10000); return /[.e]/.test(s) ? s : s + '.0'; };
const hex = (h) => '0x' + h.replace('#', '').toUpperCase();
function paradas(ps) { return '[' + ps.map((p) => '(' + hex(p[0]) + ', ' + f(p[1]) + ')').join(', ') + ']'; }
function glifo(g, nombre) {
  const cs = comandos(g.d).map((c) => c[0] === 'z' ? '.z' : c[0] === 'm' ? '.m(' + f(c[1]) + ', ' + f(c[2]) + ')' : c[0] === 'l' ? '.l(' + f(c[1]) + ', ' + f(c[2]) + ')' :
    '.c(' + c.slice(1).map(f).join(', ') + ')').join(', ');
  const vb = g.viewBox, rc = g.recorte;
  return '    static let ' + nombre + ' = Glifo(caja: CGRect(x: ' + f(vb[0]) + ', y: ' + f(vb[1]) + ', width: ' + f(vb[2]) + ', height: ' + f(vb[3]) + '),\n' +
    '                                    trazo: ' + f(g.trazo || 0) + ', recorte: ' + (rc ? 'CGRect(x: ' + f(rc[0]) + ', y: ' + f(rc[1]) + ', width: ' + f(rc[2]) + ', height: ' + f(rc[3]) + ')' : 'nil') +
    ', ancho: ' + f(g.ancho) + ',\n                                    comandos: [' + cs + '])\n';
}
/* UNA SOLA CARA (Juan, 17-dic-2026: «Tenemos que siempre usar el oficial. No podemos tener pantallas como esta con un alma
   distinta»): la cara de la roca en reposo son los dos ojos redondos de ROCA.cara.robot, donde los deja rocaCaraPose en
   js/sa-nav.js (cada Λ del logo, cara.ojos, llega a su lugar y se vuelve un círculo). Aquí, en fracción del RADIO de la
   piedra: x (cuánto se separa cada ojo del centro), y (negativo = arriba del centro) y r (su radio); más el parpadeo
   (cada parpadeo_s, dura parpadeo_ms y cierra parpadeo_cierra del ojo). La app (OjosAlma en RocaAlma.swift), el Kindle
   y la roca quieta de los bancos la dibujan con estos números; .github/una-roca.js (paso 10) revisa que sean los de
   rocaCaraPose. Nadie dibuja las dos Λ (el monograma) como cara: eso fue antes de la cara. */
function ojosRoca(t) {
  const L = t.logo.completo, C = t.cara, VB = L.viewBox, rc = L.recorte, R = VB[2] / L.ancho / 2, cx = VB[0] + VB[2] / 2, cy = VB[1] + VB[3] / 2;
  /* el centro de cada letra, como data-c de glifo() en sa-nav: la caja de sus puntos, con la y dentro del recorte */
  const centro = (dd) => {
    const n = dd.match(/-?\d*\.?\d+/g).map(Number), op = dd.match(/[MLHV]/g), xs = [], ys = []; let x = 0, y = 0, k = 0;
    op.forEach((o) => { if (o === 'H') x = n[k++]; else if (o === 'V') y = n[k++]; else { x = n[k++]; y = n[k++]; } xs.push(x); ys.push(Math.max(rc[1], Math.min(rc[1] + rc[3], y))); });
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  };
  const tr = L.d.split(/(?=M)/), i1 = C.letras.indexOf('a1'), i2 = C.letras.indexOf('a2'), c1 = centro(tr[i1]), c2 = centro(tr[i2]);
  const p1 = [c1[0] + C.ojos.a1.dx, c1[1] + C.ojos.a1.dy], p2 = [c2[0] + C.ojos.a2.dx, c2[1] + C.ojos.a2.dy];
  return { x: (p2[0] - p1[0]) / 2 / R, medio: ((p1[0] + p2[0]) / 2 - cx) / R, y: (p1[1] - cy) / R, r: Math.min(C.robot.w, C.robot.h) / 2 / R,
    color: t.logo.color, parpadeo_s: C.parpadeo_s, parpadeo_ms: C.parpadeo_ms, parpadeo_cierra: C.parpadeo_cierra };
}
/* Alma expandida (Decisión 227): los mismos números en la app (AlmaExpandidaReglas.swift). */
function expandidaSwift(e) {
  const n = (o, ks) => ks.map((k) => k[0] + ' = ' + f(o[k[1]])).join(', '), r = (k) => '[' + e[k].map(f).join(', ') + ']';
  return '    // Alma expandida (Decisión 227 del Hub): el zoom de dos dedos, los ojos, el Cuadrito y el brillo del borde\n' +
    '    enum Expandida {\n' +
    '        static let ' + n(e, [['umbral', 'umbral'], ['vuelve', 'vuelve'], ['cojin', 'cojin_px'], ['goma', 'goma'], ['paseo', 'paseo_px'], ['cierra', 'cierra']]) + '\n' +
    '        static let ' + n(e, [['proyecta', 'proyecta_s'], ['quietoDedo', 'quieto_dedo_s'], ['minimo', 'minimo'], ['lleno', 'lleno']]) + ', quieto = ' + f(e.quieto_ms / 1000) + '\n' +
    '        static let sigue: [Double] = ' + r('sigue') + ', abre: [Double] = ' + r('abre') + ', cierraResorte: [Double] = ' + r('cierra_r') + ', rebota: [Double] = ' + r('rebota') + '\n' +
    '        static let ' + n(e.ojos, [['ojosAncho', 'ancho'], ['ojosAlto', 'alto'], ['ojosMax', 'max'], ['ojosY', 'y'], ['ojosYCon', 'y_con'], ['ojosYBajo', 'y_bajo'], ['ojosYConBajo', 'y_con_bajo'], ['bajo', 'bajo_px']]) + '\n' +
    '        static let cuadritoAsoma = ' + f(e.cuadrito.asoma_ms / 1000) + ', cuadritoMin = ' + f(e.cuadrito.min_ms / 1000) + ', cuadritoPalabra = ' + f(e.cuadrito.palabra_ms / 1000) + ', cuadritoMax = ' + f(e.cuadrito.max_ms / 1000) + '\n' +
    '        static let ' + n(e.lanzar, [['lanzaRecorrido', 'recorrido'], ['lanzaMin', 'min_px'], ['lanzaMax', 'max_px'], ['lanzaSitio', 'sitio'], ['lanzaPiso', 'piso_px'], ['lanzaToma', 'toma_px'], ['lanzaEje', 'eje'], ['lanzaLibre', 'libre_px'], ['lanzaGoma', 'goma_px']]) + '\n' +
    '        static let suave = (luz: ' + f(e.brillo.suave.luz) + ', voz: ' + f(e.brillo.suave.voz) + ', ancho: ' + f(e.brillo.suave.ancho) + '), viva = (luz: ' + f(e.brillo.viva.luz) + ', voz: ' + f(e.brillo.viva.voz) + ', ancho: ' + f(e.brillo.viva.ancho) + ')\n' +
    '    }\n';
}
function swift(t) {
  const G = t.gelatina, P = t.pulso, H = t.halo, M = t.material, S = t.sombras, L = t.logo, R = t.resortes, O = ojosRoca(t);
  const tam = Object.keys(t.tamanos).filter((k) => typeof t.tamanos[k] === 'number').map((k) => '        static let ' + k + ': CGFloat = ' + f(t.tamanos[k])).join('\n');
  const esf = Object.keys(H.esferas).map((k) => '        "' + k + '": ' + paradas(H.esferas[k])).join(',\n');
  const res = Object.keys(R).filter((k) => Array.isArray(R[k])).map((k) => '        static let ' + k + ': [Double] = [' + R[k].map(f).join(', ') + ']').join('\n');
  return '// GENERADO por tools/roca-generar.js (Hub) desde ds/tokens/roca.json: no lo edites a mano.\n' +
    '// Una sola roca (Hub #1067): los mismos números que la roca de la web (bloque ROCA de js/sa-nav.js).\n' +
    '// Lo revisa el robot (testflight.yml): si cambias un número aquí y no en roca.json, falla.\n' +
    'import CoreGraphics\n\n' +
    'enum RocaTokens {\n' +
    '    /// Un color y dónde va en su degradado (0…1).\n' +
    '    typealias Parada = (color: UInt32, en: Double)\n\n' +
    '    // Material: el alabastro con su centro, el borde y la luz de adentro\n' +
    '    static let alabastro: [Parada] = ' + paradas(M.alabastro.paradas) + '\n' +
    '    static let alabastroCentro = CGPoint(x: ' + f(M.alabastro.centro[0]) + ', y: ' + f(M.alabastro.centro[1]) + ')\n' +
    '    static let bordeCentro = CGPoint(x: ' + f(M.borde.centro[0]) + ', y: ' + f(M.borde.centro[1]) + ')\n' +
    '    static let bordeBrillo: [(alfa: Double, en: Double)] = [' + M.borde.brillo.map((p) => '(' + f(p[0]) + ', ' + f(p[1]) + ')').join(', ') + ']\n' +
    '    static let bordeSombra: [(alfa: Double, en: Double)] = [' + M.borde.sombra.map((p) => '(' + f(p[0]) + ', ' + f(p[1]) + ')').join(', ') + ']\n' +
    '    static let luzNucleo: [UInt32] = [' + M.luz.nucleo.map(hex).join(', ') + ']\n' +
    '    static let luzTinte: [UInt32] = [' + M.luz.tinte.map(hex).join(', ') + ']\n' +
    '    static let luzReposo = ' + f(M.luz.reposo) + ', luzLlamada = ' + f(M.luz.llamada) + ', luzPortal = ' + f(M.luz.portal) + '\n' +
    '    /// El brillo interno (uno solo): su fuerza (multiplica toda su luz), cuánto toma el núcleo el color de una expresión y su fundido (s).\n' +
    '    static let luzFuerza = ' + f(M.luz.fuerza) + ', luzTineNucleo = ' + f(M.luz.tine_nucleo) + ', luzFundido = ' + f(M.luz.fundido_ms / 1000) + '\n\n' +
    '    // Halo: el degradado por estado (Alma, Claudio, cada esfera), proporcional al diámetro\n' +
    '    static let haloAlma: [Parada] = ' + paradas(H.estados.alma) + '\n' +
    '    static let haloClaudio: [Parada] = ' + paradas(H.estados.claudio) + '\n' +
    '    static let haloEsferas: [String: [Parada]] = [\n' + esf + '\n    ]\n' +
    '    /// Anillo: cuánto sale de la piedra y su banda, como fracción del diámetro (con un mínimo en px).\n' +
    '    static let anilloAfuera = ' + f(H.anillo.afuera) + ', anilloBanda = ' + f(H.anillo.banda) + ', anilloBandaMin: CGFloat = ' + f(H.anillo.banda_min_px) + '\n' +
    '    /// Brillo del halo: cuánto sale (fracción de d) y su máscara (alfa, distancia al borde de afuera en fracción de d).\n' +
    '    static let brilloAfuera = ' + f(H.brillo.afuera) + '\n' +
    '    static let brilloParadas: [(alfa: Double, desdeBorde: Double)] = [' + H.brillo.paradas.map((p) => '(' + f(p[0]) + ', ' + f(p[1]) + ')').join(', ') + ']\n' +
    '    static let haloReposo = ' + f(H.opacidad.reposo) + ', haloSuelta = ' + f(H.opacidad.suelta) + ', haloPortal = ' + f(H.opacidad.portal) + ', haloReducir = ' + f(H.opacidad.reducir) + '\n' +
    '    static let haloRespira: (min: Double, max: Double) = (' + f(H.opacidad.respira[0]) + ', ' + f(H.opacidad.respira[1]) + ')\n\n' +
    '    // Pulso: un ciclo con la curva (1 − cos) / 2; quieta se encoge, en llamada respira hacia afuera\n' +
    '    static let ciclo = ' + f(P.ciclo_s) + ', quieta = ' + f(P.quieta) + ', llamada = ' + f(P.llamada) + '\n\n' +
    '    // Gelatina de la voz (la de la web): resorte con rebote y bamboleo en cada golpe de voz\n' +
    '    enum Gelatina {\n' +
    '        static let resorte = ' + f(G.resorte_s) + ', amortiguacion = ' + f(G.amortiguacion) + ', tope = ' + f(G.tope) + ', piso = ' + f(G.piso) + '\n' +
    '        static let reboteTope = ' + f(G.rebote_tope) + ', rebotePiso = ' + f(G.rebote_piso) + '\n' +
    '        static let bamboleo = ' + f(G.bamboleo_s) + ', bamboleoAmortiguacion = ' + f(G.bamboleo_amortiguacion) + ', bamboleoMax = ' + f(G.bamboleo_max) + ', aplasta = ' + f(G.aplasta) + '\n' +
    '        static let pico = ' + f(G.pico) + ', picoMs = ' + f(G.pico_ms) + ', golpe = ' + f(G.golpe) + ', golpeBamboleo = ' + f(G.golpe_bamboleo) + ', estira = ' + f(G.estira) + '\n' +
    '        static let sube = ' + f(G.sube) + ', baja = ' + f(G.baja) + ', lenta = ' + f(G.lenta) + ', envolvente = ' + f(G.envolvente) + ', nivel = ' + f(G.nivel) + '\n' +
    '        static let haloVoz = ' + f(G.halo_voz) + ', luzVoz = ' + f(G.luz_voz) + '\n' +
    '    }\n\n' +
    '    // Resortes con nombre: [respuesta (s), amortiguación, …]\n' +
    '    enum Resortes {\n' + res + '\n        static let apretar = ' + f(R.apretar) + ', alzar = ' + f(R.alzar) + '\n    }\n\n' +
    '    // Sombras proporcionales al diámetro\n' +
    '    static let sombraColor: UInt32 = ' + hex(S.color) + '\n' +
    '    static let sombraLejos = (y: ' + f(S.lejos.y) + ', blur: ' + f(S.lejos.blur) + ', alfa: ' + f(S.lejos.alfa) + ')\n' +
    '    static let sombraCerca = (y: ' + f(S.cerca.y) + ', blur: ' + f(S.cerca.blur) + ', alfa: ' + f(S.cerca.alfa) + ')\n\n' +
    '    // Tamaños con nombre (px de la web = puntos del iPhone)\n' +
    '    enum Tam {\n' + tam + '\n        static let inicioMin: CGFloat = ' + f(t.tamanos.inicio.min) + ', inicioMax: CGFloat = ' + f(t.tamanos.inicio.max) + '\n    }\n\n' +
    '    // Logo ΛLMΛ (piedra de ' + L.grande_desde + ' o más) y monograma (solo los dos ojos Λ); el destello cuando Alma hace algo\n' +
    '    static let logoGrandeDesde: CGFloat = ' + f(L.grande_desde) + '\n' +
    '    static let logoTrazoMin: CGFloat = ' + f(L.trazo_min_px) + '\n' +
    '    static let logoColor: UInt32 = ' + hex(L.color) + ', logoColorChico: UInt32 = ' + hex(L.color_chico) + '\n' +
    '    static let monogramaChicoHasta: CGFloat = ' + f(L.monograma.chico_hasta) + ', monogramaAnchoChico = ' + f(L.monograma.ancho_chico) + '\n' +
    glifo(L.completo, 'logoCompleto') + glifo(L.monograma, 'monograma') + glifo(t.destello, 'destello') +
    '    static let destelloColor: UInt32 = ' + hex(t.destello.color) + ', destelloChico = ' + f(t.destello.ancho_chico) + '\n\n' +
    '    // Una sola cara (Juan, 17-dic-2026): los dos ojos redondos de la roca oficial en reposo (rocaCaraPose de la web), en\n' +
    '    // fracción del radio de la piedra (y negativo = arriba), con su color y su parpadeo (cada «parpadeo» s, dura «dura» s).\n' +
    '    enum Ojos {\n' +
    '        static let x: CGFloat = ' + f(O.x) + ', y: CGFloat = ' + f(O.y) + ', r: CGFloat = ' + f(O.r) + '\n' +
    '        static let color: UInt32 = ' + hex(O.color) + '\n' +
    '        static let parpadeo = ' + f(O.parpadeo_s) + ', dura = ' + f(O.parpadeo_ms / 1000) + ', cierra = ' + f(O.parpadeo_cierra) + '\n' +
    '    }\n\n' +
    expandidaSwift(t.expandida) +
    '}\n\n' +
    '/// Un glifo de la roca (logo, monograma o destello) en su caja SVG.\n' +
    'struct Glifo {\n' +
    '    enum Comando { case m(CGFloat, CGFloat), l(CGFloat, CGFloat), c(CGFloat, CGFloat, CGFloat, CGFloat, CGFloat, CGFloat), z }\n' +
    '    let caja: CGRect\n    let trazo: CGFloat\n    let recorte: CGRect?\n    /// Ancho del glifo (con su margen) como fracción del diámetro de la piedra.\n    let ancho: CGFloat\n    let comandos: [Comando]\n' +
    '}\n';
}

/* La roca del Kindle de tinta: la misma figura al tamaño botón (piedra, anillo y los dos ojos redondos de la cara, ojosRoca), quieta y en
   grises (el gris de cada color con su misma luz), sin degradados ni halo: el Paperwhite pinta 16 grises y no anima. */
function gris(hx) { const n = parseInt(String(hx).replace('#', ''), 16), y = Math.round(.299 * (n >> 16 & 255) + .587 * (n >> 8 & 255) + .114 * (n & 255)), h = y.toString(16).padStart(2, '0'); return '#' + h + h + h; }
function kindleSVG(t) {
  const a = t.halo.anillo, ps = t.material.alabastro.paradas, D = t.tamanos.boton, O = ojosRoca(t);
  const rA = 50 + (a.afuera - a.banda / 2) * 100, ext = Math.ceil(50 + a.afuera * 100 + 2), v = [-ext, -ext, 2 * ext, 2 * ext].join(' ');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + v + '" width="' + Math.round(D * ext / 50) + '" height="' + Math.round(D * ext / 50) + '">\n' +
    '<!-- GENERADO por tools/roca-generar.js desde ds/tokens/roca.json: la roca quieta del Kindle de tinta. No la edites a mano. -->\n' +
    '<circle cx="0" cy="0" r="' + rA.toFixed(2) + '" fill="none" stroke="' + gris(ps[ps.length - 1][0]) + '" stroke-width="' + (a.banda * 100).toFixed(2) + '"/>\n' +
    '<circle cx="0" cy="0" r="50" fill="' + gris(ps[1][0]) + '" stroke="' + gris(ps[ps.length - 1][0]) + '" stroke-width="1"/>\n' +
    [-1, 1].map((s) => '<circle cx="' + ((s * O.x + O.medio) * 50).toFixed(2) + '" cy="' + (O.y * 50).toFixed(2) + '" r="' + (O.r * 50).toFixed(2) + '" fill="' + gris(O.color) + '"/>').join('') + '\n</svg>\n';
}

/* La roca quieta de los bancos de prueba (Juan, 10-dic-2026: «estamos usando un Alma negro completamente fuera de lo que
   nosotros tenemos… hacer lo más parecido a la realidad posible… tal vez lo ponemos estático»): la roca oficial en color
   (alabastro, borde, anillo y brillo del halo de Alma, sombra y logo) sin animación ni scripts, para pegarla tal cual dentro
   de un banco (un banco no carga nada de fuera). Va en un <svg data-roca-quieta> del tamaño de la piedra; el halo sale
   por fuera (overflow visible). grande: con el logo ΛLMΛ (la primera apertura del día); si no, la cara de siempre: los dos
   ojos redondos (ojosRoca; Una sola cara, Juan 17-dic-2026). */
function quietaSVG(t, grande) {
  const f = x => +(+x).toFixed(4), AN = t.halo.anillo, BR = t.halo.brillo, M = t.material, SO = t.sombras, L = t.logo;
  const lejos = (c, k) => Math.hypot(Math.max(c[0], 1 - c[0]), Math.max(c[1], 1 - c[1]));   // «circle at x y»: hasta la esquina más lejana
  const radial = (id, c, stops) => '<radialGradient id="' + id + '" cx="' + c[0] + '" cy="' + c[1] + '" r="' + f(lejos(c)) + '">' + stops + '</radialGradient>';
  const stop = (o, col, a) => '<stop offset="' + f(o) + '" stop-color="' + col + '"' + (a == null || a === 1 ? '' : ' stop-opacity="' + f(a) + '"') + '/>';
  const halo = '<linearGradient id="rq-halo" x1="0" y1="0" x2="0" y2="1">' + t.halo.estados.alma.map(p => stop(p[1], p[0])).join('') + '</linearGradient>';
  const Rg = 50 + BR.afuera * 100, Rr = 50 + AN.afuera * 100;
  const brillo = '<radialGradient id="rq-bm" cx=".5" cy=".5" r=".5">' + BR.paradas.map(p => stop((Rg - p[1] * 100) / Rg, '#fff', p[0])).join('') + '</radialGradient>';
  const anillo = '<radialGradient id="rq-am" cx=".5" cy=".5" r=".5">' + [[0, Rr - (AN.afuera + AN.borde) * 100], [1, Rr - AN.afuera * 100], [1, Rr - AN.afuera * 100 + AN.banda * 100], [0, Rr]].map(p => stop(p[1] / Rr, '#fff', p[0])).join('') + '</radialGradient>';
  const alab = radial('rq-alab', M.alabastro.centro, M.alabastro.paradas.map(p => stop(p[1], p[0])).join(''));
  const borde = radial('rq-borde', M.borde.centro, M.borde.brillo.map(p => stop(p[1], '#fff', p[0])).concat(M.borde.sombra.map(p => stop(p[1], '#000', p[0]))).join(''));
  const sombra = [SO.lejos, SO.cerca].map((s, i) => '<filter id="rq-s' + i + '" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="' + f(s.blur * 50) + '"/></filter>').join('');
  const g = grande ? L.completo : L.monograma, w = (grande ? g.ancho : 1) * 100, h = w * g.viewBox[3] / g.viewBox[2], r = g.recorte;
  const trazo = (dy, col, a) => '<svg x="' + f(-w / 2) + '" y="' + f(-h / 2 + dy) + '" width="' + f(w) + '" height="' + f(h) + '" viewBox="' + g.viewBox.join(' ') + '"><svg x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" viewBox="' + r.join(' ') + '"><path d="' + g.d + '" fill="none" stroke="' + col + '"' + (a ? ' stroke-opacity="' + a + '"' : '') + ' stroke-width="' + g.trazo + '" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="12"/></svg></svg>';
  const col = grande ? L.color : L.color_chico, c = SO.color;
  /* la roca chica lleva la cara de la roca oficial: los dos ojos redondos (ojosRoca), con el mismo relieve que el logo */
  const OJ = ojosRoca(t), ojos = (dy, col2, a) => [-1, 1].map((s) => '<circle cx="' + f((s * OJ.x + OJ.medio) * 50) + '" cy="' + f(OJ.y * 50 + dy) + '" r="' + f(OJ.r * 50) + '" fill="' + col2 + '"' + (a ? ' fill-opacity="' + a + '"' : '') + '/>').join('');
  /* El mármol (MAPA) y el grano (GRAIN) de la piedra: los mismos dibujos de js/sa-nav.js (se leen de ahí, no se copian) */
  const nav = fs.readFileSync(path.join(raiz, 'js', 'sa-nav.js'), 'utf8'), uri = k => { const m = new RegExp('var ' + k + ' = "url\\(\\\\"(data:[^"\\\\]+)\\\\"\\)";').exec(nav); if (!m) throw new Error('js/sa-nav.js no tiene ' + k); return m[1].replace(/&/g, '&amp;'); };
  const gT = 120 / t.tamanos.llamada * 100;   // el grano a su tamaño en la roca de la llamada
  const tex = '<clipPath id="rq-c"><circle r="50"/></clipPath><pattern id="rq-g" patternUnits="userSpaceOnUse" width="' + f(gT) + '" height="' + f(gT) + '"><image href="' + uri('GRAIN') + '" width="' + f(gT) + '" height="' + f(gT) + '"/></pattern>';
  return '<svg data-roca-quieta xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" overflow="visible" style="overflow:visible" role="img" aria-label="Alma">\n' +
    '<!-- GENERADO por tools/roca-generar.js desde ds/tokens/roca.json: la roca quieta de los bancos de prueba. Pégala tal cual; no la edites a mano. -->\n' +
    '<defs>' + tex + halo + brillo + anillo + alab + borde + sombra +
    '<mask id="rq-mb" maskUnits="userSpaceOnUse" x="-' + Math.ceil(Rg) + '" y="-' + Math.ceil(Rg) + '" width="' + 2 * Math.ceil(Rg) + '" height="' + 2 * Math.ceil(Rg) + '"><circle r="' + f(Rg) + '" fill="url(#rq-bm)"/></mask>' +
    '<mask id="rq-ma" maskUnits="userSpaceOnUse" x="-' + Math.ceil(Rr) + '" y="-' + Math.ceil(Rr) + '" width="' + 2 * Math.ceil(Rr) + '" height="' + 2 * Math.ceil(Rr) + '"><circle r="' + f(Rr) + '" fill="url(#rq-am)"/></mask></defs>\n' +
    '<circle r="' + f(Rg) + '" fill="url(#rq-halo)" mask="url(#rq-mb)" opacity="' + t.halo.opacidad.reposo + '"/>\n' +
    '<circle r="' + f(Rr) + '" fill="url(#rq-halo)" mask="url(#rq-ma)"/>\n' +
    [SO.lejos, SO.cerca].map((s, i) => '<circle cy="' + f(s.y * 100) + '" r="' + f(50 + s.spread * 100) + '" fill="' + c + '" fill-opacity="' + s.alfa + '" filter="url(#rq-s' + i + ')"/>').join('') + '\n' +
    '<circle r="50" fill="url(#rq-alab)"/><circle r="50" fill="url(#rq-g)" opacity="' + M.grano.opacidad + '"/>' +
    '<image href="' + uri('MAPA') + '" x="-50" y="-50" width="100" height="100" preserveAspectRatio="none" clip-path="url(#rq-c)"/><circle r="50" fill="url(#rq-borde)"/>\n' +
    (grande ? trazo(0.9, '#fff', 0.85) + trazo(-0.7, '#50463C', 0.3) + trazo(0, col) : ojos(0.9, '#fff', 0.85) + ojos(-0.7, '#50463C', 0.3) + ojos(0, OJ.color)) + '\n</svg>\n';
}
const QUIETA = [['docs/plantillas/roca-quieta.svg', false], ['docs/plantillas/roca-quieta-grande.svg', true]];

if (require.main === module) {
  const t = tokens(), arg = process.argv, iS = arg.indexOf('--swift'), fsw = iS > 0 ? arg[iS + 1] : null;
  /* En la app (testflight.yml) solo están roca.json y este script: entonces revisa solo el Swift. */
  const navF = path.join(raiz, 'js', 'sa-nav.js'), hayNav = fs.existsSync(navF), nav = hayNav ? fs.readFileSync(navF, 'utf8') : '', nuevo = hayNav ? conBloque(nav, t) : '';
  if (arg.includes('--revisar')) {
    let mal = 0;
    const kF = path.join(raiz, 'kindle', 'roca.svg');
    if (hayNav && fs.existsSync(path.dirname(kF)) && (!fs.existsSync(kF) || fs.readFileSync(kF, 'utf8') !== kindleSVG(t))) { console.log('::error::kindle/roca.svg no es el que sale de roca.json: corre «node tools/roca-generar.js».'); mal = 1; }
    QUIETA.forEach(([rel, gr]) => { const qF = path.join(raiz, rel); if (hayNav && fs.existsSync(path.dirname(qF)) && (!fs.existsSync(qF) || fs.readFileSync(qF, 'utf8') !== quietaSVG(t, gr))) { console.log('::error::' + rel + ' no es el que sale de roca.json: corre «node tools/roca-generar.js».'); mal = 1; } });
    if (hayNav && nuevo !== nav) { console.log('::error::js/sa-nav.js: el bloque ROCA no es el de ds/tokens/roca.json. No cambies números de la roca a mano: cámbialos en roca.json y corre «node tools/roca-generar.js».'); mal = 1; }
    if (fsw) { const hoy = fs.existsSync(fsw) ? fs.readFileSync(fsw, 'utf8') : ''; if (hoy !== swift(t)) { console.log('::error::' + fsw + ' no es el que sale de roca.json: corre «node tools/roca-generar.js --swift ' + fsw + '».'); mal = 1; } }
    if (mal) process.exit(1);
    console.log('✓ la roca de sa-nav' + (fsw ? ' y la de Swift salen' : ' sale') + ' de ds/tokens/roca.json'); process.exit(0);
  }
  if (fsw) { fs.writeFileSync(fsw, swift(t)); console.log(fsw + ': escrito'); }
  else if (hayNav) {
    fs.writeFileSync(navF, nuevo); console.log('js/sa-nav.js: bloque ROCA al día');
    const kF = path.join(raiz, 'kindle', 'roca.svg'); if (fs.existsSync(path.dirname(kF))) { fs.writeFileSync(kF, kindleSVG(t)); console.log('kindle/roca.svg: escrito'); }
    QUIETA.forEach(([rel, gr]) => { const qF = path.join(raiz, rel); if (fs.existsSync(path.dirname(qF))) { fs.writeFileSync(qF, quietaSVG(t, gr)); console.log(rel + ': escrito'); } });
  }
}
module.exports = { tokens, bloqueJS, conBloque, swift, comandos, kindleSVG, quietaSVG, ojosRoca, INI, FIN };
