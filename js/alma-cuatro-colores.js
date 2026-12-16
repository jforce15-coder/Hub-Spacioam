/* Los colores y el arcoíris de Los 4 Fantásticos: UNA sola fuente (Juan, 12-dic-2026: «el mismo [degradado] que se configuró
   en la píldora de Los 4 […] una sola fuente, no una copia»). Los usan la barra de arriba del inicio (T3, alma/inicio.html:
   la chispa de cada uno y el brillo del borde) y el organigrama vivo de Tu equipo (js/alma-organigrama.js: los 4 destellos y
   el brillo de su planeta). Nadie más escribe estos colores: se lee window.AlmaCuatroColores o las variables CSS que este
   archivo deja en :root (--cuatro-naranja, --cuatro-verde, --cuatro-azul, --cuatro-blanco, --cuatro-halo-<color>,
   --cuatro-arcoiris y --cuatro-arcoiris-aro). Lo revisa .github/organigrama.js (ningún otro archivo de alma/, js/ o ds/ los copia).
   Decisión 053 (docs/decisiones/053-organigrama-luz-de-alma.md). */
(function (w) {
  'use strict';
  /* [centro, luz, borde, punto] de cada uno: los de la chispa del banco de la píldora (pjmxkiic0g336) */
  var ROLES = {
    coordinador: ['#FFC48A', '#FF9A4A', '#FF7A2E', '#FF8A3D'], buscador: ['#AEF2C8', '#4FD889', '#2FC26C', '#3DCB78'],
    navegador: ['#B8D8FF', '#6AA8FF', '#3D7DFF', '#4C8DFF'], revisor: ['#FFFFFF', '#F6F8FF', '#E4EAFF', '#C9D2EA']
  };
  /* el color de su halo: el de su punto, salvo el blanco, que lleva un tono frío suave para verse sobre fondo claro (Juan,
     16-dic-2026: «el glow de cada uno fuera un poco más intenso»; es su mismo halo, no otro brillo).
     Decisión 062 (docs/decisiones/062-los-4-viven-en-la-isla.md) */
  var HALO = { revisor: '#9AA6CC' };
  /* el arcoíris: con los 4 trabajando (la referencia de la barra «pensando», Colores 1 del banco) */
  var ARCOIRIS = ['#4C7DFF', '#9B6BFF', '#FF5C8A', '#FFB347'];
  var COLOR = { naranja: 'coordinador', verde: 'buscador', azul: 'navegador', blanco: 'revisor' };   // CUATRO_ROLES_ (apps-script/cuatro.js)
  var C = {
    roles: ROLES, arcoiris: ARCOIRIS,
    /* el color de punto de un rol o de su color («naranja», «cuatro-naranja», «coordinador») */
    punto: function (x) { x = String(x || '').replace(/^cuatro-/, ''); var r = ROLES[x] || ROLES[COLOR[x]]; return r ? r[3] : ''; },
    /* el color del halo de un rol o de su color (el de su punto; el blanco, su tono frío) */
    halo: function (x) { x = String(x || '').replace(/^cuatro-/, ''); var r = ROLES[x] ? x : COLOR[x]; return r ? (HALO[r] || ROLES[r][3]) : ''; },
    aro: function () { return 'conic-gradient(from 0deg, ' + ARCOIRIS.concat(ARCOIRIS[0]).join(', ') + ')'; },
    /* El dibujo de cada uno: la chispa del sol de Alma (astroSvg), la estrella de 4 puntas casi punto sobre el resplandor de
       su color. Una sola fuente (14-dic-2026): la barra de arriba del inicio (y por ella la isla, js/alma-isla.js) y la isla
       liviana de Pagar a Spacio AM (pagar/index.html). id: el prefijo del degradado («c4g-» en la barra). */
    chispa: function (rol, id) {
      var c = ROLES[rol] || ROLES.coordinador, S = 4.4, pts = [];
      id = String(id || 'c4g-') + rol;
      for (var i = 0; i < 8; i++) { var an = i * Math.PI / 4, r = i % 2 ? 0.2 : 1; pts.push((r * Math.sin(an)).toFixed(3) + ',' + (-r * Math.cos(an)).toFixed(3)); }
      var luz = function (o, col, k) { return '<stop offset="' + o + '" stop-color="' + col + '" stop-opacity="' + (0.95 * k).toFixed(3) + '"/>'; };
      return '<svg viewBox="' + (-S) + ' ' + (-S) + ' ' + 2 * S + ' ' + 2 * S + '" aria-hidden="true"><defs><radialGradient id="' + id + '">' + luz(0, c[0], 1) + luz(0.14, c[1], 0.92) + luz(0.34, c[1], 0.55) + luz(0.66, c[2], 0.18) + luz(1, c[2], 0) +
        '</radialGradient></defs><circle r="' + S + '" fill="url(#' + id + ')"/>' + (rol === 'revisor' ? '<circle r="1.25" fill="#2A2652" fill-opacity=".18"/>' : '') +
        '<circle r=".62" fill="' + c[1] + '"/><polygon points="' + pts.join(' ') + '" fill="#FFFFFF"/></svg>';
    }
  };
  try {
    var s = w.document.documentElement.style;
    Object.keys(COLOR).forEach(function (k) { s.setProperty('--cuatro-' + k, ROLES[COLOR[k]][3]); s.setProperty('--cuatro-halo-' + k, C.halo(k)); });
    s.setProperty('--cuatro-arcoiris', 'linear-gradient(90deg, ' + ARCOIRIS.concat(ARCOIRIS[0]).join(', ') + ')');
    s.setProperty('--cuatro-arcoiris-aro', C.aro());
  } catch (e) {}
  w.AlmaCuatroColores = C;
})(window);
