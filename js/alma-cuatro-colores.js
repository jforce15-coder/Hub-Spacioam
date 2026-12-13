/* Los colores y el arcoíris de Los 4 Fantásticos: UNA sola fuente (Juan, 12-dic-2026: «el mismo [degradado] que se configuró
   en la píldora de Los 4 […] una sola fuente, no una copia»). Los usan la barra de arriba del inicio (T3, alma/inicio.html:
   la chispa de cada uno y el brillo del borde) y el organigrama vivo de Tu equipo (js/alma-organigrama.js: los 4 destellos y
   el brillo de su planeta). Nadie más escribe estos colores: se lee window.AlmaCuatroColores o las variables CSS que este
   archivo deja en :root (--cuatro-naranja, --cuatro-verde, --cuatro-azul, --cuatro-blanco, --cuatro-arcoiris y
   --cuatro-arcoiris-aro). Lo revisa .github/organigrama.js (ningún otro archivo de alma/, js/ o ds/ los copia).
   Decisión 053 (docs/decisiones/053-organigrama-luz-de-alma.md). */
(function (w) {
  'use strict';
  /* [centro, luz, borde, punto] de cada uno: los de la chispa del banco de la píldora (pjmxkiic0g336) */
  var ROLES = {
    coordinador: ['#FFC48A', '#FF9A4A', '#FF7A2E', '#FF8A3D'], buscador: ['#AEF2C8', '#4FD889', '#2FC26C', '#3DCB78'],
    navegador: ['#B8D8FF', '#6AA8FF', '#3D7DFF', '#4C8DFF'], revisor: ['#FFFFFF', '#F6F8FF', '#E4EAFF', '#C9D2EA']
  };
  /* el arcoíris: con los 4 trabajando (la referencia de la barra «pensando», Colores 1 del banco) */
  var ARCOIRIS = ['#4C7DFF', '#9B6BFF', '#FF5C8A', '#FFB347'];
  var COLOR = { naranja: 'coordinador', verde: 'buscador', azul: 'navegador', blanco: 'revisor' };   // CUATRO_ROLES_ (apps-script/cuatro.js)
  var C = {
    roles: ROLES, arcoiris: ARCOIRIS,
    /* el color de punto de un rol o de su color («naranja», «cuatro-naranja», «coordinador») */
    punto: function (x) { x = String(x || '').replace(/^cuatro-/, ''); var r = ROLES[x] || ROLES[COLOR[x]]; return r ? r[3] : ''; },
    aro: function () { return 'conic-gradient(from 0deg, ' + ARCOIRIS.concat(ARCOIRIS[0]).join(', ') + ')'; }
  };
  try {
    var s = w.document.documentElement.style;
    Object.keys(COLOR).forEach(function (k) { s.setProperty('--cuatro-' + k, ROLES[COLOR[k]][3]); });
    s.setProperty('--cuatro-arcoiris', 'linear-gradient(90deg, ' + ARCOIRIS.concat(ARCOIRIS[0]).join(', ') + ')');
    s.setProperty('--cuatro-arcoiris-aro', C.aro());
  } catch (e) {}
  w.AlmaCuatroColores = C;
})(window);
