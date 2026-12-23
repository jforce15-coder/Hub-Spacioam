/* Los colores y el arcoíris de Los 4 Fantásticos: UNA sola fuente (Juan, 12-dic-2026: «el mismo [degradado] que se configuró
   en la píldora de Los 4 […] una sola fuente, no una copia»). Los usan la barra de arriba del inicio (T3, alma/inicio.html:
   la chispa de cada uno y el brillo del borde) y el organigrama vivo de Tu equipo (js/alma-organigrama.js: los 4 destellos y
   el brillo de su planeta). Nadie más escribe estos colores: se lee window.AlmaCuatroColores o las variables CSS que este
   archivo deja en :root (--cuatro-naranja, --cuatro-verde, --cuatro-azul, --cuatro-amarillo, --cuatro-halo-<color>, --cuatro-claro-<color>,
   --cuatro-arcoiris y --cuatro-arcoiris-aro). Lo revisa .github/organigrama.js (ningún otro archivo de alma/, js/ o ds/ los copia).
   Decisión 053 (docs/decisiones/053-organigrama-luz-de-alma.md). */
(function (w) {
  'use strict';
  /* [centro, luz, borde, punto] de cada uno, en neón (Juan, 16-dic-2026: «El color del centro del círculo, más intenso, casi
     neón: los mismos colores, pero neón. El naranja no es naranja: es un peach orange. Uno de Los 4 no se nota, sobre todo
     en claro (el blanco): en su lugar va el amarillo»). Como un tubo de neón: centro casi blanco (el núcleo), luz y punto
     saturados y luminosos (el tubo) y borde, el mismo tono más hondo (el resplandor alrededor, que lo hace legible en claro).
     Coordinador peach orange, Buscador verde, Navegador azul y Revisor amarillo (antes blanco, que no se veía en claro).
     Los mismos en alma-app (SesionesReglas.Rol: colorHex, nucleoHex, haloHex). Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
  /* Los números salen de ds/tokens/piezas.json (Una pieza por cosa, Decisión 136): tools/piezas-generar.js escribe este
     bloque; no los cambies aquí a mano. */
  /* PIEZAS: GENERADO por tools/piezas-generar.js desde ds/tokens/piezas.json; no lo edites a mano. */
  var PIEZAS = {"version":2,"los4":{"orden":["coordinador","buscador","navegador","revisor"],"roles":{"coordinador":["#FFF2EA","#FFA675","#FF7A45","#FF9A62"],"buscador":["#EDFFF4","#4DF59A","#0FBF5C","#22DD77"],"navegador":["#EEF5FF","#5EA4FF","#1F6BFF","#3D8BFF"],"revisor":["#FFFBE3","#FFDD3C","#EA9600","#FFC800"]},"claro":{"coordinador":"#D54E00","buscador":"#008C40","navegador":"#1271FF","revisor":"#A87000"},"universo":{"lado":4.4,"R":2.1,"semilla":20261216,"nube":32,"nucleo":0.9,"punta":0.42,"valle":0.2,"aro":0.78,"aroAncho":0.44,"grupos":[{"k":0.45,"phi":28,"s":11,"dir":1},{"k":0.8,"phi":-52,"s":8,"dir":1},{"k":0.3,"phi":109,"s":15,"dir":-1}],"titila":[1.6,2.2,2.9,1.9,2.5,3.3],"borde":{"n":14,"s":50}}},"escala":{"pequeno":16,"mediano":24,"grande":44,"pildora_alto":36,"toque":44},"estados":{"aro":{"diametro":0.82,"ancho":0.1,"ancho_min":1.2,"crece":1.25},"descansa":{"escala":0.85,"opacidad":1,"borde":false,"aro":null,"punteado":false,"late":0},"en_cola":{"escala":0.7,"opacidad":0.55,"borde":false,"aro":"propio","punteado":true,"late":0},"trabaja":{"escala":1,"opacidad":1,"borde":true,"aro":"propio","punteado":false,"late":0},"te_toca":{"escala":1,"opacidad":1,"borde":false,"aro":"#E9826A","punteado":false,"late":1.4},"listo":{"escala":0.85,"opacidad":1,"borde":false,"aro":"#3F9E6E","punteado":false,"late":0},"trabado":{"escala":0.85,"opacidad":1,"borde":false,"aro":"#E3A008","punteado":false,"late":0}},"roca":{"escala":{"pequeno":{"chat":38},"mediano":{"bandeja":46,"boton":74},"grande":{"llamada":180}}},"enviar":{"lado":40,"toque":44,"fondo":"#3E3F3F","flecha":"#FFFDFB","apagado":0.35,"oscuro":{"fondo":"#EFEAE5","flecha":"#3E3F3F"}},"grabar":{"escala":{"pequeno":40,"mediano":88,"grande":132},"colores":{"rojo":"#FF4D3D","verde":"#7FD6A2","ambar":"#F0A64A","gris":"#8E8983"}}};
  /* fin PIEZAS */
  var ROLES = PIEZAS.los4.roles;
  /* Su borde en claro (Juan, 16-dic-2026: lo que pedía era que se vieran en claro, y el neón tiene que leerse en los dos
     temas): el mismo tono, más saturado y hondo, para el contorno del punto cuando lo de atrás es claro (la oreja con el
     tema claro, la barra de día). Llega a 3:1 contra la barra de día (#E2DAD9) y contra el blanco; el oscuro no cambia.
     Los mismos en alma-app (SesionesReglas.Rol.claroHex). Decisión 062 */
  var CLARO = PIEZAS.los4.claro;
  /* El mini universo B (Juan, 16-dic-2026), en unidades de su caja (de -lado a lado, la de la chispa): R, el radio de su nube;
     tres órbitas inclinadas (k: cuánto se aplasta; phi: hacia dónde se inclina, en grados; s: segundos por vuelta; dir:
     sentido); titila: los segundos de ida de cada titileo (de 1 a 0,35 y vuelta: menos de 1 vez por segundo); su borde
     (grande: 14 partículas, una vuelta en 50 s); núcleo, punta y valle de la estrella y su aro en claro (en R y en la punta).
     Los mismos en alma-app (LosCuatroIslaReglas.Chispa; lo revisan .github/los4-isla.js y Pruebas/LosCuatroIsla). */
  var ROLE_ORDEN = PIEZAS.los4.orden;
  var UNI = PIEZAS.los4.universo;
  /* el azar con semilla (mulberry32, el mismo de la app: LosCuatroIslaReglas.Azar) */
  function azar(s) { var a = s >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* las partículas de uno (k: 0 Coordinador … 3 Revisor): su nube (órbita g, radio r, ángulo th, tamaño rad, titileo ti) y su borde */
  function particulas(k) {
    var z = azar(UNI.semilla + 97 * k), R = UNI.R, nube = [], borde = [], i;
    for (i = 0; i < UNI.nube; i++) nube.push({ g: i % 3, r: (0.15 + 0.85 * Math.pow(z(), 0.7)) * R, th: z() * 2 * Math.PI, rad: (0.1 + 0.1 * z()) * R, ti: i % 6 });
    for (i = 0; i < UNI.borde.n; i++) borde.push({ r: (0.9 + 0.1 * z()) * R, th: i / UNI.borde.n * 2 * Math.PI + (z() - 0.5) * 0.3, rad: (0.07 + 0.05 * z()) * R * 0.6, ti: i % 2 });
    return { nube: nube, borde: borde };
  }
  /* el arcoíris: con los 4 trabajando (la referencia de la barra «pensando», Colores 1 del banco) */
  var ARCOIRIS = ['#4C7DFF', '#9B6BFF', '#FF5C8A', '#FFB347'];
  /* el nombre de su color. El Hub (CUATRO_ROLES_ de apps-script/cuatro.js) todavía le dice «blanco» al Revisor: se lee como
     su amarillo, pero las variables y los textos dicen amarillo. */
  var COLOR = { naranja: 'coordinador', verde: 'buscador', azul: 'navegador', amarillo: 'revisor' }, ANTES = { blanco: 'amarillo' };
  function rolDe(x) { x = String(x || '').replace(/^cuatro-/, ''); x = ANTES[x] || x; return ROLES[x] ? x : COLOR[x] || ''; }
  var C = {
    roles: ROLES, claros: CLARO, arcoiris: ARCOIRIS,
    /* el color de punto de un rol o de su color («naranja», «cuatro-naranja», «coordinador») */
    punto: function (x) { var r = rolDe(x); return r ? ROLES[r][3] : ''; },
    /* el color de su halo (su borde: el resplandor del neón, el mismo halo de siempre) y el de su núcleo (casi blanco) */
    halo: function (x) { var r = rolDe(x); return r ? ROLES[r][2] : ''; },
    nucleo: function (x) { var r = rolDe(x); return r ? ROLES[r][0] : ''; },
    /* el borde de su punto en claro (CLARO) */
    claro: function (x) { var r = rolDe(x); return r ? CLARO[r] : ''; },
    aro: function () { return 'conic-gradient(from 0deg, ' + ARCOIRIS.concat(ARCOIRIS[0]).join(', ') + ')'; },
    /* El dibujo de cada uno: el MINI UNIVERSO CON LA CHISPA (B; Juan, 16-dic-2026, banco «Los 4 como mini universos»: «Se
       miran como que si fueran mini universos», y eligió B). Una nube de partículas finas que giran en tres órbitas
       inclinadas y titilan despacio alrededor de un núcleo brillante, con su resplandor de siempre (el glow no se bajó) y la
       estrella de 4 puntas de la chispa en el centro. Grande (trabajando, la isla llena) enciende su borde de partículas
       (.c4-rim). Una sola fuente: la barra de arriba del inicio (y por ella la isla, js/alma-isla.js) y la isla liviana de
       Pagar (pagar/index.html); la app dibuja lo mismo con los mismos números (LosCuatroIslaReglas.Chispa). Liviano: un SVG
       sin filtros, las partículas con un degradado, y lo mueven animaciones del navegador (c4-gira, c4-titila), sin bucles
       propios; con reducir movimiento quedan quietas. En claro (.c4-bo, .c4-pt con --c4-ptc) el núcleo, las partículas y el
       aro van en su tono hondo (CLARO, 3:1): lo enciende quien la pone sobre algo claro (la oreja con el tema claro, la barra
       de día). id: el prefijo de sus degradados («c4g-» en la barra). Decisión 062 */
    universo: UNI,
    particulas: particulas,
    chispa: function (rol, id) {
      var c = ROLES[rol] || ROLES.coordinador, hondo = CLARO[rol] || CLARO.coordinador, S = UNI.lado, R = UNI.R, k = Math.max(0, ROLE_ORDEN.indexOf(rol));
      var f = function (x) { return (Math.round(x * 1000) / 1000).toString(); };
      id = String(id || 'c4g-') + rol;
      var tip = UNI.punta * R, pts = [];
      for (var i = 0; i < 8; i++) { var an = i * Math.PI / 4, r = i % 2 ? UNI.valle * tip : tip; pts.push(f(r * Math.sin(an)) + ',' + f(-r * Math.cos(an))); }
      var stop = function (o, col, a) { return '<stop offset="' + o + '" stop-color="' + col + '" stop-opacity="' + f(a) + '"/>'; };
      var grad = function (gid, paradas) { return '<radialGradient id="' + gid + '">' + paradas.map(function (q) { return stop(q[0], q[1], q[2]); }).join('') + '</radialGradient>'; };
      var P = particulas(k), pt = function (q) { return '<circle class="c4-pt" cx="' + f(q.r * Math.cos(q.th)) + '" cy="' + f(q.r * Math.sin(q.th)) + '" r="' + f(q.rad) + '" fill="url(#' + id + '-p)"/>'; };
      var titila = function (lista, ti) { var h = lista.filter(function (q) { return q.ti === ti; }).map(pt).join(''); return h ? '<g class="c4-ti" style="animation-duration:' + UNI.titila[ti] + 's">' + h + '</g>' : ''; };
      var nube = UNI.grupos.map(function (g, gi) {
        var lista = P.nube.filter(function (q) { return q.g === gi; });
        return '<g transform="rotate(' + g.phi + ') scale(1 ' + g.k + ')"><g class="c4-gi' + (g.dir < 0 ? ' iz' : '') + '" style="animation-duration:' + g.s + 's">' + UNI.titila.map(function (x, ti) { return titila(lista, ti); }).join('') + '</g></g>';
      }).join('');
      var borde = '<g class="c4-rim" opacity="0"><circle r="' + f(R) + '" fill="url(#' + id + '-b)"/><g class="c4-gi" style="animation-duration:' + UNI.borde.s + 's">' + titila(P.borde, 0) + titila(P.borde, 1) + '</g></g>';
      var nr = UNI.nucleo * R;
      return '<svg viewBox="' + (-S) + ' ' + (-S) + ' ' + 2 * S + ' ' + 2 * S + '" aria-hidden="true" style="--c4-ptc:url(#' + id + '-pc)"><defs>' +
        grad(id, [[0, c[0], 0.95], [0.14, c[1], 0.95 * 0.92], [0.34, c[1], 0.95 * 0.55], [0.66, c[2], 0.95 * 0.18], [1, c[2], 0]]) +
        grad(id + '-p', [[0, '#FFFFFF', 1], [0.35, c[1], 0.9], [1, c[1], 0]]) + grad(id + '-pc', [[0, hondo, 1], [0.45, hondo, 0.85], [1, hondo, 0]]) +
        grad(id + '-n', [[0, c[0], 1], [0.18, c[0], 0.95], [0.45, c[1], 0.7], [1, c[1], 0]]) + grad(id + '-nc', [[0, c[0], 1], [0.22, c[3], 0.9], [0.45, hondo, 0.55], [1, hondo, 0]]) +
        grad(id + '-b', [[0, c[1], 0.08], [0.82, c[1], 0.16], [0.95, c[1], 0.55], [1, c[1], 0]]) +
        '</defs><circle r="' + S + '" fill="url(#' + id + ')"/>' + borde + nube +
        '<circle r="' + f(nr) + '" fill="url(#' + id + '-n)"/><circle class="c4-bo" r="' + f(nr) + '" fill="url(#' + id + '-nc)" opacity="0"/>' +
        '<circle class="c4-bo" r="' + f(UNI.aro * tip) + '" fill="none" stroke="' + hondo + '" stroke-width="' + f(UNI.aroAncho * tip) + '" opacity="0"/>' +
        '<polygon points="' + pts.join(' ') + '" fill="#FFFFFF"/></svg>';
    }
  };
  try {
    var s = w.document.documentElement.style;
    Object.keys(COLOR).forEach(function (k) { s.setProperty('--cuatro-' + k, ROLES[COLOR[k]][3]); s.setProperty('--cuatro-halo-' + k, C.halo(k)); s.setProperty('--cuatro-nucleo-' + k, C.nucleo(k)); s.setProperty('--cuatro-claro-' + k, C.claro(k)); });
    s.setProperty('--cuatro-arcoiris', 'linear-gradient(90deg, ' + ARCOIRIS.concat(ARCOIRIS[0]).join(', ') + ')');
    s.setProperty('--cuatro-arcoiris-aro', C.aro());
    /* las animaciones del mini universo (una sola vez por página): giran sus órbitas y titilan; con reducir movimiento, quietas */
    if (!w.document.getElementById('c4-universo')) {
      var st = w.document.createElement('style'); st.id = 'c4-universo';
      st.textContent = '.c4-gi{animation:c4-gira 10s linear infinite}.c4-gi.iz{animation-direction:reverse}.c4-ti{animation:c4-titila 2s ease-in-out infinite alternate}' +
        '@keyframes c4-gira{to{transform:rotate(360deg)}}@keyframes c4-titila{to{opacity:.35}}@media (prefers-reduced-motion: reduce){.c4-gi,.c4-ti{animation:none}}';
      (w.document.head || w.document.documentElement).appendChild(st);
    }
  } catch (e) {}

  /* LA PIEZA DE LOS 4 (Una pieza por cosa, Decisión 136; Juan, 18-dic-2026: «Los mismos Cuatro Fantásticos que vemos en el
     navegador, en el área de fotos, en la isla, en el Centro de mando: exactamente los mismos en todas las pantallas. Cada uno con su
     personalidad, características y color, pero unificar diseño»). SAPiezas.los4(rol, { tam, estado, claro }) → un <span>
     con SU dibujo de siempre (la chispa de arriba, el mini universo B) del tamaño de la escala común (tam: «pequeno» 16,
     «mediano» 24, «grande» 44 o un número) y su estado (descansa, en_cola, trabaja, te_toca, listo, trabado: cómo se ve cada
     uno sale de PIEZAS.estados). claro: lo de atrás es claro (su borde en su tono hondo). SAPiezas.los4.estado(el, e) cambia
     el estado sin volver a dibujarlo. Ninguna pantalla pinta a Los 4 con un punto propio: lo revisa .github/piezas.js. Se
     mueve solo con las animaciones del navegador (sin relojes propios) y con reducir movimiento queda quieta.
     Decisión 136 (docs/decisiones/136-una-pieza-por-cosa.md) */
  var nPieza = 0;
  var ALIAS = { trabajando: 'trabaja', toca: 'te_toca', teToca: 'te_toca', permiso: 'te_toca', pide: 'te_toca', cola: 'en_cola', espera: 'en_cola', quieto: 'descansa', libre: 'descansa', trabada: 'trabado', apagado: 'trabado', hecho: 'listo' };
  function estadoDe(e) { e = String(e || 'descansa').replace(/-/g, '_'); e = ALIAS[e] || e; return PIEZAS.estados[e] && e !== 'aro' ? e : 'descansa'; }
  function tamDe(t) { var E = PIEZAS.escala; return typeof t === 'number' && t > 0 ? t : E[t] || E.pequeno; }
  function ponEstado(el, e) {
    var rol = el.getAttribute('data-rol'), est = estadoDe(e), E = PIEZAS.estados[est], A = PIEZAS.estados.aro, t = +el.getAttribute('data-tam') || PIEZAS.escala.pequeno;
    var aro = E.aro === 'propio' ? (el.classList.contains('claro') ? CLARO[rol] : ROLES[rol][3]) : E.aro;
    el.setAttribute('data-estado', est);
    var s = el.style; s.setProperty('--sap-k', E.escala); s.setProperty('--sap-o', E.opacidad); s.setProperty('--sap-aro', aro || 'transparent');
    s.setProperty('--sap-late', (E.late || 0) + 's'); s.setProperty('--sap-crece', A.crece);
    var b = el.querySelector('.sap-aro'); if (b) b.className = 'sap-aro' + (aro ? '' : ' no') + (E.punteado ? ' pt' : '') + (E.late ? ' late' : '');
    return el;
  }
  var CSS_PIEZA = '.sap-los4{position:relative;display:inline-block;flex:none;width:var(--sap-t);height:var(--sap-t);vertical-align:middle;line-height:0}' +
    '.sap-los4 .sap-u{display:block;width:100%;height:100%;transform:scale(var(--sap-k,1));opacity:var(--sap-o,1);transition:transform .35s cubic-bezier(.23,1,.32,1),opacity .35s}' +
    '.sap-los4 svg{display:block;width:100%;height:100%;overflow:visible}.sap-los4 :is(.c4-gi,.c4-ti),.sap-los4 .sap-aro.late{animation-delay:var(--sap-fase,0s)}.sap-los4[data-estado=trabaja] .c4-rim{opacity:1}' +
    '.sap-los4.claro .c4-bo{opacity:1}.sap-los4.claro .c4-pt{fill:var(--c4-ptc)}' +
    '.sap-los4 .sap-aro{position:absolute;left:50%;top:50%;width:var(--sap-aro-d);height:var(--sap-aro-d);margin:calc(var(--sap-aro-d) / -2) 0 0 calc(var(--sap-aro-d) / -2);box-sizing:border-box;border-radius:50%;border:var(--sap-aro-w) solid var(--sap-aro);pointer-events:none}' +
    '.sap-los4 .sap-aro.no{display:none}.sap-los4 .sap-aro.pt{border-style:dashed}.sap-los4 .sap-aro.late{animation:sap-late var(--sap-late) ease-out infinite}' +
    '@keyframes sap-late{from{transform:scale(1);opacity:1}to{transform:scale(var(--sap-crece));opacity:0}}' +
    '@media (prefers-reduced-motion: reduce){.sap-los4 .sap-aro.late{animation:none}.sap-los4 .sap-u{transition:none}}';
  function los4(x, o) {
    o = o || {};
    var doc = w.document, rol = rolDe(x) || 'coordinador', t = tamDe(o.tam), A = PIEZAS.estados.aro;
    if (doc.getElementById && !doc.getElementById('sap-los4-css') && doc.createElement) { var st = doc.createElement('style'); st.id = 'sap-los4-css'; st.textContent = CSS_PIEZA; (doc.head || doc.documentElement).appendChild(st); }
    var el = doc.createElement('span');
    el.className = 'sap-los4' + (o.claro ? ' claro' : '');
    el.setAttribute('data-rol', rol); el.setAttribute('data-tam', t); el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--sap-t', t + 'px'); el.style.setProperty('--sap-aro-d', Math.round(A.diametro * t * 10) / 10 + 'px'); el.style.setProperty('--sap-aro-w', Math.max(A.ancho_min, Math.round(A.ancho * t * 10) / 10) + 'px');
    /* la fase sale del reloj de pared: una pantalla que se vuelve a pintar no hace saltar su giro ni su latido */
    el.style.setProperty('--sap-fase', '-' + (Date.now() % 3600000) + 'ms');
    el.innerHTML = '<i class="sap-u">' + C.chispa(rol, 'sap' + (++nPieza) + '-') + '</i><b class="sap-aro no"></b>';
    return ponEstado(el, o.estado);
  }
  los4.estado = ponEstado;
  los4.estados = function () { return Object.keys(PIEZAS.estados).filter(function (k) { return k !== '_' && k !== 'aro'; }); };
  var P = w.SAPiezas = w.SAPiezas || {};
  P.tokens = PIEZAS; P.escala = PIEZAS.escala; P.los4 = los4; P.colores = C;
  /* AlmaCuatroColores es el mismo objeto de siempre (alias de SAPiezas.colores): las pantallas que ya lo leen no cambian. */
  w.AlmaCuatroColores = C;
})(window);
