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
  var ROLES = {
    coordinador: ['#FFF2EA', '#FFA675', '#FF7A45', '#FF9A62'], buscador: ['#EDFFF4', '#4DF59A', '#0FBF5C', '#22DD77'],
    navegador: ['#EEF5FF', '#5EA4FF', '#1F6BFF', '#3D8BFF'], revisor: ['#FFFBE3', '#FFDD3C', '#EA9600', '#FFC800']
  };
  /* Su borde en claro (Juan, 16-dic-2026: lo que pedía era que se vieran en claro, y el neón tiene que leerse en los dos
     temas): el mismo tono, más saturado y hondo, para el contorno del punto cuando lo de atrás es claro (la oreja con el
     tema claro, la barra de día). Llega a 3:1 contra la barra de día (#E2DAD9) y contra el blanco; el oscuro no cambia.
     Los mismos en alma-app (SesionesReglas.Rol.claroHex). Decisión 062 */
  var CLARO = { coordinador: '#D54E00', buscador: '#008C40', navegador: '#1271FF', revisor: '#A87000' };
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
    /* El dibujo de cada uno: la chispa del sol de Alma (astroSvg), la estrella de 4 puntas casi punto sobre el resplandor de
       su color. Una sola fuente (14-dic-2026): la barra de arriba del inicio (y por ella la isla, js/alma-isla.js) y la isla
       liviana de Pagar a Spacio AM (pagar/index.html). id: el prefijo del degradado («c4g-» en la barra). Lleva su borde en
       claro (.c4-bo, un aro de su tono hondo por dentro de las puntas de la estrella: no la agranda), apagado: lo enciende
       quien la pone sobre algo claro (la oreja con el tema claro, la barra de día). */
    chispa: function (rol, id) {
      var c = ROLES[rol] || ROLES.coordinador, S = 4.4, pts = [];
      id = String(id || 'c4g-') + rol;
      for (var i = 0; i < 8; i++) { var an = i * Math.PI / 4, r = i % 2 ? 0.2 : 1; pts.push((r * Math.sin(an)).toFixed(3) + ',' + (-r * Math.cos(an)).toFixed(3)); }
      var luz = function (o, col, k) { return '<stop offset="' + o + '" stop-color="' + col + '" stop-opacity="' + (0.95 * k).toFixed(3) + '"/>'; };
      return '<svg viewBox="' + (-S) + ' ' + (-S) + ' ' + 2 * S + ' ' + 2 * S + '" aria-hidden="true"><defs><radialGradient id="' + id + '">' + luz(0, c[0], 1) + luz(0.14, c[1], 0.92) + luz(0.34, c[1], 0.55) + luz(0.66, c[2], 0.18) + luz(1, c[2], 0) +
        '</radialGradient></defs><circle r="' + S + '" fill="url(#' + id + ')"/>' +
        '<circle class="c4-bo" r=".78" fill="none" stroke="' + (CLARO[rol] || CLARO.coordinador) + '" stroke-width=".44" opacity="0"/>' +
        '<circle r=".62" fill="' + c[1] + '"/><polygon points="' + pts.join(' ') + '" fill="#FFFFFF"/></svg>';
    }
  };
  try {
    var s = w.document.documentElement.style;
    Object.keys(COLOR).forEach(function (k) { s.setProperty('--cuatro-' + k, ROLES[COLOR[k]][3]); s.setProperty('--cuatro-halo-' + k, C.halo(k)); s.setProperty('--cuatro-nucleo-' + k, C.nucleo(k)); s.setProperty('--cuatro-claro-' + k, C.claro(k)); });
    s.setProperty('--cuatro-arcoiris', 'linear-gradient(90deg, ' + ARCOIRIS.concat(ARCOIRIS[0]).join(', ') + ')');
    s.setProperty('--cuatro-arcoiris-aro', C.aro());
  } catch (e) {}
  w.AlmaCuatroColores = C;
})(window);
