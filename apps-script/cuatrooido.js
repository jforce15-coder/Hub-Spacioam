/* Guardia 13-dic-2026 (#1660): Los 4 por voz.
   1) Juan dijo «dile a Los 4 Fantásticos que ya está listo» y la voz contestó «le aviso a Claudio»; al corregir «no, a los
      cuatro», el oído escribió «los 40» y la voz abrió un segundo encargo para un grupo que no existe.
   2) El «Listo, sigue» de la app no tenía camino por voz: pasaba por el bucle completo de la secretaria (~16 s) y no
      despertaba al de Los 4 que esperaba a Juan. Aquí va directo, sin la IA (~1-2 s).
   3) Lo de colgar con «estoy bien» con un encargo en espera es una regla de VOZ_ESPERA_REGLA_ (voz.js, Decisión 054).
   Lo revisa .github/cuatro-oido.js. */

/* «a los 40», «para los cuarenta», «a los cuatro» → «a Los 4» solo al final de la frase, ante puntuación, «fantásticos» o
   una palabra que sigue a un destinatario («que», «y», «no», «ya», «también»). «para los 40 apartamentos» no cambia. */
function cuatroOidoNorm_(t) {
  return String(t || '').replace(/\b(a|para)\s+los\s+(?:40|cuarenta|cuatro)(?=\s*(?:$|[.,;:!?]|fant[aá]sticos\b|(?:que|y|no|ya|tambi[eé]n)\b))/gi, '$1 Los 4');
}

/* Un destinatario para comparar: minúsculas, sin acentos, sin «fantásticos». */
function cuatroNombreClave_(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\bfantasticos\b/g, ' ').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/* «Corrige el pedido anterior: va para Los 4, no para Los 4 Fantásticos» (ya normalizado): la corrección pide lo mismo. */
function cuatroCorreccionSobra_(t) {
  var m = String(t || '').match(/corrige (?:el )?pedido anterior:?\s*(?:va|es)\s+(?:para|a)\s+(.+?)\s*,?\s+no\s+(?:para|a)\s+(.+?)[.\s]*$/i);
  if (!m) return false;
  var a = cuatroNombreClave_(m[1]), b = cuatroNombreClave_(m[2]);
  return a === b && /^los 4\b/.test(a);
}

/* «Dile a Los 4 que ya está listo / que sigan»: el «Listo, sigue» de la app dicho por voz (y nada más). */
function cuatroEsListo_(t) {
  var s = cuatroOidoNorm_(t);
  if (s.length >= 200) return false;
  if (!/\blos\s+(?:4|cuatro)\b/i.test(s)) return false;
  if (!/\b(list[oa]s?|ya\s+(?:est[aá]|qued[oó])|sig[au]n|segu[ií]r|contin[uú]en|continuar|ya\s+pueden)(?![\wáéíóúñ])/i.test(s)) return false;
  return !/\b(pon(?:los|les)?\s+a|p[ií]de(?:les)?|busca|apaga|enci[eé]nde|una hora m[aá]s|hora loca|c[oó]mo van|qu[eé] hacen|estado)\b/i.test(s);
}

/* Lo que hace el botón «Listo, sigue» (sesOp_ op listo) para cada uno de Los 4 que espera a Juan: en una pantalla
   privada o esperando el Safari. */
function cuatroListoJuan_(adm) {
  var ce = sesCuatroEstado_(), s = sesLeer_(), ahora = Date.now();
  var roles = SES_ROLES_.filter(function (rol) {
    return !!((s && s.roles && s.roles[rol]) || {}).pausa || sesEsperaSafari_(ce && ce.agentes ? ce.agentes[rol] : null, ahora, 0);
  });
  if (!roles.length) {
    var est = ''; try { est = cuatroLEstadoTexto_(); } catch (e) {}
    return { ok: true, roles: [], dice: 'Ninguno de Los 4 te estaba esperando; siguen solos.' + (est ? ' ' + est : '') };
  }
  var hechos = [], primerError = '';
  roles.forEach(function (rol) {
    var r = sesOp_(adm, { op: 'listo', rol: rol }, '');
    if (r && r.ok) hechos.push(rol); else if (!primerError) primerError = (r && r.error) || 'No pude avisarles.';
  });
  if (!hechos.length) return { ok: false, error: primerError };
  var nombres = hechos.map(function (rol) {
    var c = CUATRO_ROLES_.filter(function (x) { return x.rol === rol; })[0];
    return c ? c.nombre : rol;
  });
  return { ok: true, roles: hechos, dice: 'Les avisé a Los 4: el ' + nombres.join(' y el ') + ' ya sigue' + (nombres.length > 1 ? 'n' : '') + '.' };
}

/* El atajo de vozSecretaria_ (voz.js), antes del bucle completo. Solo Juan. null = sigue como siempre. */
function cuatroVozAtajo_(adm, pedido) {
  if (!adm || !esAdminPrincipal_(adm)) return null;
  if (cuatroCorreccionSobra_(pedido)) {
    if (typeof VOZ_MS_ === 'object' && VOZ_MS_) VOZ_MS_.via = 'los 4: corrección sobra';
    try { opGuardar_(adm, 'yo', 'llamada', pedido); opGuardar_(adm, 'alma', 'llamada', 'El encargo ya iba para Los 4.'); } catch (e) {}
    return { ok: true, resultado: 'NO HAY NADA QUE CORREGIR: el encargo anterior ya va para Los 4 Fantásticos (el oído escribió «los 40»). No abras otro encargo ni la vuelvas a llamar. Di solo, en una frase: «Sí, va para Los 4.»' };
  }
  if (!cuatroEsListo_(pedido)) return null;
  var r = cuatroListoJuan_(adm);
  if (typeof VOZ_MS_ === 'object' && VOZ_MS_) VOZ_MS_.via = 'los 4: listo directo';
  try { opGuardar_(adm, 'yo', 'llamada', pedido); opGuardar_(adm, 'alma', 'llamada', r.dice || r.error); } catch (e) {}
  try { reciboRapido_(adm, pedido, 'llamada', 'los_4_listo', r.dice || r.error); } catch (e) {}
  return r.ok ? { ok: true, resultado: 'HECHO: ' + r.dice + ' Dilo en una frase.' } : { ok: false, error: 'NO SE HIZO NADA: ' + r.error + ' Díselo en una frase y no lo reintentes.' };
}
