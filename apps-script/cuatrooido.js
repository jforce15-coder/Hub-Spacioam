/* Guardia 13-dic-2026 (#1660): Los 4 por voz.
   1) Juan dijo «dile a Los 4 Fantásticos que ya está listo» y la voz contestó «le aviso a Claudio»; al corregir «no, a los
      cuatro», el oído escribió «los 40» y la voz abrió un segundo encargo para un grupo que no existe.
   2) El «Listo, sigue» de la app no tenía camino por voz: pasaba por el bucle completo de la secretaria (~16 s) y no
      despertaba al de Los 4 que esperaba a Juan. Aquí va directo, sin la IA (~1-2 s).
   3) Lo de colgar con «estoy bien» con un encargo en espera es una regla de VOZ_ESPERA_REGLA_ (voz.js, Decisión 054).
   Lo revisa .github/cuatro-oido.js. */

/* «a los 40», «para los cuarenta», «a los cuatro» → «a Los 4» solo al final de la frase, ante puntuación, «fantásticos» o
   una palabra que sigue a un destinatario («que», «y», «no», «ya», «también»). «para los 40 apartamentos» no cambia.
   «a los 40 agentes» también es Los 4 (guardia 16-dic-2026: el pedido llegó como «40 agentes» y fue a Desarrollo). */
function cuatroOidoNorm_(t) {
  return String(t || '').replace(/\b(a|para)\s+los\s+(?:40|cuarenta|cuatro)\s+agentes\b/gi, '$1 Los 4').replace(/\b(a|para)\s+los\s+(?:40|cuarenta|cuatro)(?=\s*(?:$|[.,;:!?]|fant[aá]sticos\b|(?:que|y|no|ya|tambi[eé]n)\b))/gi, '$1 Los 4');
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
  /* Suelta una pantalla de Juan: con una negación, una espera, una condición o una pregunta no se adivina; que toque el botón. */
  if (/[¿?]|(^|[^\wáéíóúñ])(no|ni|sin|nunca|tampoco|a[uú]n|todav[ií]a|esper[a-záéíóúñ]*|si|cu[aá]ndo|qué|cómo|faltan?|casi|est[aá]n\s+list[oa]s)(?![\wáéíóúñ])/i.test(s)) return false;
  return cuatroSuenaListo_(s);
}
function cuatroSuenaListo_(t) {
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
  /* El Coordinador de un trámite que espera lo de Juan («necesito», cuatroTerminar_): despierto, apartado o apagado, sigue
     (cuatroNecesitoListo_, cuatro.js).
     Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
  var nl = typeof cuatroNecesitoListo_ === 'function' ? cuatroCon_(CUATRO_PROP_, function (e, ah) { return cuatroNecesitoListo_(e, ah); }) : { como: 'nadie' };
  if (!roles.length && nl.como === 'nadie') {
    var est = ''; try { est = cuatroLEstadoTexto_(); } catch (e) {}
    return { ok: true, roles: [], dice: 'Ninguno de Los 4 te estaba esperando: ya lo tenían; siguen solos.' + (est ? ' ' + est : '') };
  }
  if (!roles.length && nl.como === 'apagado') return { ok: true, roles: [], dice: 'Anotado: Los 4 están apagados; al tocar «Seguir», el Coordinador sigue con lo tuyo ya hecho.' };
  var hechos = [], primerError = '';
  roles.forEach(function (rol) {
    var r = sesOp_(adm, { op: 'listo', rol: rol }, '');
    if (r && r.ok) hechos.push(rol); else if (!primerError) primerError = (r && r.error) || 'No pude avisarles.';
  });
  if (nl.como === 'despierta') {
    var w = sesDespertar_('persona', nl.ref, { listo: true, nota: CUATRO_NECESITO_DESPIERTA_ });
    if (w && w.ok) hechos.push('coordinador'); else if (!primerError) primerError = (w && w.error) || 'No pude avisarle al Coordinador.';
  } else if (nl.como === 'vuelve' || nl.como === 'apagado') hechos.push('coordinador');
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
  if (cuatroPideTrabajo_(pedido)) return cuatroVozPedido_(adm, pedido);
  if (!cuatroEsListo_(pedido)) return null;
  var r = cuatroListoJuan_(adm);
  if (typeof VOZ_MS_ === 'object' && VOZ_MS_) VOZ_MS_.via = 'los 4: listo directo';
  try { opGuardar_(adm, 'yo', 'llamada', pedido); opGuardar_(adm, 'alma', 'llamada', r.dice || r.error); } catch (e) {}
  try { reciboRapido_(adm, pedido, 'llamada', 'los_4_listo', r.dice || r.error); } catch (e) {}
  return r.ok ? { ok: true, resultado: 'HECHO: ' + r.dice + ' Dilo en una frase.' } : { ok: false, error: 'NO SE HIZO NADA: ' + r.error + ' Díselo en una frase y no lo reintentes.' };
}

/* ═══ LO QUE ALMA PROMETE DE LOS 4 EXISTE (guardia 16-dic-2026; specs/2026-12-16-alma-promete-y-los4-no) ═══════════════
   Alma dijo en una llamada «me encargo de que Los 4 se pongan a trabajar» y Los 4 nunca recibieron el pedido: el oído
   escribió «los 40 agentes» y el modelo (con los_4 a demanda) lo mandó a Desarrollo. Pirámide, escalón 1: un pedido de
   trabajo para Los 4 ya no depende de que el modelo llame la herramienta. El servidor lo reconoce y lo lanza ANTES del
   modelo (la voz: cuatroVozAtajo_; el chat, WhatsApp y lo que la voz dejó en segundo plano: cuatroChatAtajo_ en
   opAgente_). Alma solo confirma lo que devuelve (con el pedido creado) o dice el error en el momento; nunca «lo hago».
   Lo revisa .github/cuatro-oido.js. */

/* ¿Pide trabajo a Los 4? Los nombra y pide una tarea; no estado, apagar, encender, una hora más, Hora loca ni listo. */
function cuatroPideTrabajo_(t) {
  var s = cuatroOidoNorm_(t);
  if (s.length < 12 || cuatroSuenaListo_(s)) return false;
  if (!/\blos\s+(?:4|cuatro)\s+(?:fant[aá]sticos|agentes)\b|\b(?:a|para)\s+Los 4\b|\b(?:a|para)\s+los\s+(?:4|cuatro)\s+(?:a|que|para)\s/i.test(s)) return false;
  if (/c[oó]mo van|qu[eé] (?:hacen|est[aá]n haciendo|son)|qui[eé]nes son|\bestado\b|\bap[aá]g|enci[eé]nde|encender|una hora m[aá]s|hora loca/i.test(s)) return false;
  return /trabaj|busc|busqu|revis|gestion|averig|investig|compar|naveg|encarg|prepar|consig|tramit|ocup|mir[ae]n|lean|hagan?\b|hacer|sac[ae]n?\b|bloque|ayud|pon(?:er|gan|les)?\b/i.test(s);
}
/* El objetivo para el Coordinador: el pedido, y si es largo, desde donde nombra a Los 4. */
function cuatroObjetivoDe_(t) {
  var s = cuatroOidoNorm_(t).replace(/\s+/g, ' ').trim(), max = typeof CUATRO_OBJ_MAX_ === 'number' ? CUATRO_OBJ_MAX_ : 280;
  if (s.length <= max) return s;
  var i = s.search(/\blos\s+(?:4|cuatro)\b/i);
  var d = Math.max(0, Math.min(i - 100, s.length - max));
  return s.slice(d, d + max).trim();
}
/* Palabras de 4 letras o más, sin acentos: para no lanzar dos veces lo mismo (la voz y la guardia al colgar). */
function cuatroPedPalabras_(t) { return cuatroNombreClave_(t).split(' ').filter(function (w) { return w.length >= 4; }); }
function cuatroMismoPedido_(a, b) {
  var A = cuatroPedPalabras_(a), B = cuatroPedPalabras_(b); if (!A.length || !B.length) return false;
  var n = A.filter(function (w) { return B.indexOf(w) >= 0; }).length;
  return n / Math.min(A.length, B.length) >= 0.6;
}
/* Lanza el pedido (o dice que ya está en curso): { ok, pedido, dice } o { ok: false, error }. Uno que ya cerró (hecho,
   trabado, tope, apagado) no frena: pedirlo otra vez lo lanza otra vez. */
function cuatroPedidoYa_(adm, texto, origen) {
  var sec = cuatroSecreto_(texto); if (sec) return { ok: false, error: sec };   // el texto entero, antes de recortarlo
  var obj = cuatroObjetivoDe_(texto), ahora = Date.now();
  var v = cuatroCon_(CUATRO_PROP_, function () { return {}; }), ped = ((v && v.estado && v.estado.pedidos) || []);
  var tram = typeof caminoEsTramite_ === 'function' && caminoEsTramite_(obj);
  /* Un trámite repetido, a cualquier hora, mientras siga vivo: no se lanza otra vez y se dice qué le toca a Juan. */
  var ya = ped.filter(function (p) { return (tram ? cuatroVivo_(p) : ahora - Number(p.creado || 0) < 30 * 60000 && p.estado === 'en_curso') && cuatroMismoPedido_(p.objetivo, obj); })[0];
  if (ya && tram) {
    var tv = null; try { var tr = typeof tramiteCargar_ === 'function' ? tramiteCargar_(ya.id) : null; tv = tr ? tramiteVista_(tr, ya, v.estado.agentes) : null; } catch (x) {}
    return { ok: true, pedido: ya.id, ya: true, dice: 'Ya lo tienen' + (tv && tv.te_toca ? '; te toca a ti: ' + tv.te_toca.t + ' · ' + tv.te_toca.porque : ': siguen con el trámite y te aviso cuando te toque') + '.' };
  }
  if (ya) return { ok: true, pedido: ya.id, ya: true, dice: 'Los 4 ya tienen ese pedido (trabajando); al terminar, el resultado sale en tu pantalla.' };
  var juan = typeof cuatroLDicho_ === 'function' ? cuatroLDicho_(texto, function () { return cuatroLTurnoJuan_(origen === 'llamada' ? texto : ''); }) : null;   // solo lo que Juan dijo de verdad abre una página o es un paso. Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md)
  var r = tram ? cuatroTramiteDicho_(adm, obj, origen, '', '', texto, juan) : cuatroLanzarPedido_(adm, obj, origen, { texto: texto, juan: juan });   // un trámite: el mismo flujo que «Empezar» (Decisión 124)
  if (!r.ok) return { ok: false, error: r.error || 'No pude darles el pedido.' };
  return { ok: true, pedido: r.pedido, dice: (r.encendio ? 'Encendí a Los 4 y ' : 'Los 4 ') + (r.ya ? 'ya tenían ese pedido: sigue desde donde iba' : r.en_cola ? 'tienen tu pedido en la cola (posición ' + r.posicion + ')' : 'ya salieron a trabajar') + (tram ? '; el Navegador abre la página oficial y, cuando te toque, te aviso con «Te toca a ti».' : '; al terminar, el resultado sale en tu pantalla.') + (r.sin_pasos ? ' ' + r.sin_pasos : '') };
}
function cuatroVozPedido_(adm, pedido) {
  var r = cuatroPedidoYa_(adm, pedido, 'llamada');
  if (typeof VOZ_MS_ === 'object' && VOZ_MS_) VOZ_MS_.via = 'los 4: pedido directo';
  try { opGuardar_(adm, 'yo', 'llamada', pedido); opGuardar_(adm, 'alma', 'llamada', r.ok ? r.dice : 'No pude darles el pedido a Los 4: ' + r.error, r.ok ? [{ tipo: 'cuatro', resumen: 'Los 4 Fantásticos · ' + r.pedido }] : []); } catch (e) {}
  return r.ok ? { ok: true, pedido: r.pedido, resultado: 'HECHO (pedido ' + r.pedido + '): ' + r.dice + ' Dilo en una frase con tus palabras; no lo vuelvas a pedir.' }
    : { ok: false, error: 'NO SE HIZO NADA: Los 4 no recibieron el pedido (' + r.error + '). Díselo tal cual en una frase; nunca digas que lo hacen.' };
}
/* El chat, WhatsApp y el segundo plano de la voz (opAgente_): solo el principal, solo en su canal (envioGuardiaAplica_:
   un texto que Alma leyó o un agente no lanza nada). null = sigue como siempre. */
function cuatroChatAtajo_(adm, texto) {
  if (!adm || !esAdminPrincipal_(adm) || !cuatroPideTrabajo_(texto)) return null;
  if (typeof envioGuardiaAplica_ === 'function' && !envioGuardiaAplica_()) return null;
  var r = cuatroPedidoYa_(adm, texto, 'chat');
  return { respuesta: r.ok ? r.dice.charAt(0).toUpperCase() + r.dice.slice(1) : 'Los 4 no recibieron el pedido: ' + r.error, hechas: r.ok ? [{ tipo: 'cuatro', resumen: 'Los 4 Fantásticos · ' + r.pedido }] : [],
    esfera: '', subcategoria: '', micro: '', nivel: '', noPudo: [], destinos: [] };
}
