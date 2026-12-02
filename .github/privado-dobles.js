/* Dobles de la puerta de lo privado (apps-script/privado.js) para las pruebas de otros módulos: por omisión nada es
   privado (cada prueba sigue probando lo suyo, como antes). o.privada(conv) → true marca qué conversaciones lo son, y
   entonces se comporta como la puerta de verdad: solo el principal las ve y solo a él le llegan sus avisos.
   La puerta de verdad se prueba en .github/privado.js. Uso: require('./privado-dobles')(ctx, { privada }) tras createContext. */
module.exports = function (ctx, o) {
  o = o || {};
  const privada = c => !!(c && !/^op:/.test(String(c)) && o.privada && o.privada(String(c)));
  const esPpal = q => !!(q && (q.principal === true || (q.adm && q.adm.principal === true)));
  const JEFE = o.jefe || 'jefe@prueba';
  Object.assign(ctx, {
    privadoEs_: c => privada(c),
    privadoQuien_: q => ({ principal: esPpal(q), email: String((q && (q.email || (q.adm && q.adm.email))) || q || '').toLowerCase() }),
    privadoPuedeVer_: (q, c) => esPpal(q) || !privada(c),
    privadoFiltrar_: (q, l, convDe) => esPpal(q) ? (l || []) : (l || []).filter(x => !privada(convDe(x))),
    privadoDestinos_: (c, e) => privada(c) ? (e && e.length ? e.filter(x => x === JEFE) : [JEFE]) : e,
    privadoWa_: (c) => !privada(c),
    privadoAbierto_: (c) => !privada(c),
    privadoEsHuesped_: (m, c) => !privada(c),
    privadoCorreo_: (c, e) => privada(c) ? JEFE : e,
    hubApiPrivado_: () => null,
    privadoMarcarAuto_: () => false
  });
  return ctx;
};
