/* ═══ ESTADO DE LOS EQUIPOS, PRECARGADO (Juan, 17-nov-2026) ══════════════════════════════════════════════════════════
   «Mantener precargado e inmediato el estado y resumen de los equipos de operaciones, finanzas y desarrollo (tareas,
   limitaciones y problemas) para poder darlo al instante sin demoras.»

   Antes, «¿cómo van los equipos?» hacía que Alma corriera a cada agente (pedir_a_agente: una revisión con IA de 20 s a
   1 min cada uno) o leyera varias hojas en el turno. Ahora el resumen ya está armado y guardado:
     · eqRefrescar_ lo arma SIN IA, solo leyendo hojas, y lo guarda en la propiedad EQ_RESUMEN (≤ 9 KB):
         Operaciones · su agente (última revisión e informe, propuestas que esperan el sí) + las tareas abiertas de Epi.
         Finanzas    · su agente (igual).
         Desarrollo  · los microproyectos con Claudio (en trabajo, Claudio pregunta, listos para unir, unidos hoy) y los
                       pedidos que fallaron en los últimos 3 días.
       De cada equipo: tareas (lo que tiene entre manos), limitaciones (lo que hoy no puede: en pausa, sin presupuesto,
       el cupo de Google en pausa, solo propone) y problemas (revisión fallida, sin revisar hace más de lo normal,
       propuestas que no salieron, tareas vencidas, Claudio esperando tu respuesta).
     · Se refresca solo: cada hora (aprender, aunque el cupo esté en pausa: solo lee hojas), al terminar la revisión de un
       agente, al aprobar o rechazar propuestas, y Desarrollo también al pedirle algo a Claudio y cuando responde.
     · Se da al instante: la respuesta instantánea «equipos» (instantaneas.js, sin IA: «¿cómo van los equipos?», «estado
       de operaciones y finanzas») y la herramienta de lectura estado_equipos (también en el camino rápido de la voz).
       Si el guardado no existe todavía, se arma en ese momento (una sola vez).
   Solo el administrador principal. EQ_ON = 0 apaga la respuesta instantánea (la herramienta sigue). */

var EQ_EQUIPOS_ = ['operaciones', 'finanzas', 'desarrollo'];
var EQ_NOMBRES_ = { operaciones: 'Operaciones', finanzas: 'Finanzas', desarrollo: 'Desarrollo' };
var EQ_PROP_ = 'EQ_RESUMEN', EQ_MAX_ = 8800, EQ_VIEJO_MIN_ = 180;

function eqOn_() { return String(PropertiesService.getScriptProperties().getProperty('EQ_ON') || '1') !== '0'; }
function eqLinea_(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); n = n || 160; return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; }
function eqHace_(iso, ahora) {
  var t = new Date(iso).getTime(); if (!t) return '';
  var m = Math.round(((ahora || Date.now()) - t) / 60000);
  if (m < 2) return 'hace un momento'; if (m < 60) return 'hace ' + m + ' min';
  var h = Math.round(m / 60); if (h < 24) return 'hace ' + h + (h === 1 ? ' hora' : ' horas');
  var d = Math.round(h / 24); return 'hace ' + d + (d === 1 ? ' día' : ' días');
}
/* El informe del agente en una frase (sin el «Listo: ✓ …» de su prueba). */
function eqInforme_(t) {
  var s = String(t || '').split('\n').map(function (x) { return x.replace(/^[\s·•\-*#]+/, '').trim(); })
    .filter(function (x) { return x && !/^(listo|falta)\s*:/i.test(x) && !/^informe\b/i.test(x); });
  return eqLinea_(s.slice(0, 2).join(' '), 220);
}
/* Cada cuántas horas revisa (sus horas y días): para saber si ya se atrasó. */
function eqEsperaH_(a) {
  var horas = String(a.horas || '').split(/[,\s]+/).filter(String).length || 1, dias = String(a.dias || '1,2,3,4,5,6,7').split(/[,\s]+/).filter(String).length || 7;
  return Math.ceil((24 / horas) * (7 / dias)) + 3;
}

/* ── Un equipo con agente (Operaciones, Finanzas) ── */
function eqAgente_(id, T, P, ahora, cupoPausa, epi) {
  var a = agente_(id), nom = EQ_NOMBRES_[id], o = { id: id, nombre: nom, estado: 'activo', tareas: [], limitaciones: [], problemas: [], informe: '', ultima: '' };
  if (!a) { o.estado = 'sin agente'; o.problemas.push('No encontré al agente de ' + nom + ' en la hoja ALMA_AGENTES.'); return o; }
  o.estado = a.estado || 'activo'; o.ultima = a.ultima ? String(a.ultima) : '';
  var mias = T.filter(function (t) { return t.agente === id; }), ult = mias.slice(-1)[0] || null;
  o.informe = ult ? eqInforme_(ult.informe) : '';
  if (o.ultima) o.tareas.push('Última revisión ' + eqHace_(o.ultima, ahora) + (o.informe ? ': ' + o.informe : '.'));
  else o.tareas.push('Todavía no ha hecho su primera revisión.');
  var pend = P.filter(function (p) { return p.agente === id && eqPropVigente_(p); });
  if (pend.length) o.tareas.push(pend.length + (pend.length === 1 ? ' propuesta espera tu sí' : ' propuestas esperan tu sí') + ': ' + pend.slice(0, 3).map(function (p) { return eqLinea_(p.titulo, 70); }).join(' · ') + (pend.length > 3 ? ' · y ' + (pend.length - 3) + ' más' : '') + '.');
  if (id === 'operaciones' && epi) {
    if (epi.error) o.problemas.push('No pude leer las tareas de Epi (' + eqLinea_(epi.error, 60) + ').');
    else {
      o.tareas.push(epi.abiertas + (epi.abiertas === 1 ? ' tarea abierta' : ' tareas abiertas') + ' en Epi' + (epi.hoy ? ' (' + epi.hoy + ' vence' + (epi.hoy === 1 ? '' : 'n') + ' hoy)' : '') + '.');
      if (epi.vencidas) o.problemas.push(epi.vencidas + (epi.vencidas === 1 ? ' tarea vencida' : ' tareas vencidas') + ' en Epi' + (epi.ejemplos.length ? ': ' + epi.ejemplos.join(' · ') : '') + '.');
    }
  }
  /* Limitaciones: lo que hoy no puede. */
  if (o.estado !== 'activo') o.limitaciones.push('Está en pausa: no revisa solo hasta que lo actives en Agentes.');
  var mes = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM'), gasto = a.mes === mes ? Number(a.gasto_mes || 0) : 0, tope = Number(a.presupuesto_usd || 0);
  if (tope > 0 && gasto >= tope) o.limitaciones.push('Ya usó su presupuesto del mes (US$' + tope + '): no revisa hasta el próximo mes.');
  else if (tope > 0 && gasto >= tope * 0.8) o.limitaciones.push('Lleva US$' + gasto.toFixed(2) + ' de US$' + tope + ' del mes.');
  if (cupoPausa && id !== 'operaciones') o.limitaciones.push('El cupo de Google está alto: sus revisiones de fondo están en pausa.');
  o.limitaciones.push(id === 'finanzas' ? 'Solo propone: nunca mueve dinero.' : 'Solo propone: lo que cambia algo afuera espera tu sí.');
  o.limitaciones.push('Revisa ' + eqHorario_(a) + '.');
  /* Problemas: lo que salió mal o se atrasó. */
  if (ult && /no pude terminar|sin respuesta del modelo/i.test(String(ult.informe || ''))) o.problemas.push('Su última revisión no terminó (sin respuesta del modelo).');
  if (ult && ult.estado === 'en_curso' && ahora - new Date(ult.creado).getTime() > 30 * 60000) o.problemas.push('Una revisión quedó a medias desde ' + eqHace_(ult.creado, ahora) + '.');
  if (o.estado === 'activo' && o.ultima && ahora - new Date(o.ultima).getTime() > eqEsperaH_(a) * 3600000) o.problemas.push('No revisa desde ' + eqHace_(o.ultima, ahora) + ' (más de lo normal en su horario).');
  var venc = P.filter(function (p) { return p.agente === id && p.estado === 'vencida' && ahora - (Date.parse(p.decidido) || 0) < 7 * 86400000; }).length;   // pasó su fecha o 7 días sin decidirse (agVencer_, agentes.js)
  if (venc) o.problemas.push(venc + (venc === 1 ? ' propuesta venció' : ' propuestas vencieron') + ' sin decidir esta semana.');
  var errores = P.filter(function (p) { return p.agente === id && p.estado === 'error' && ahora - new Date(p.decidido || p.creado).getTime() < 7 * 86400000; });
  if (errores.length) o.problemas.push(errores.length + (errores.length === 1 ? ' propuesta aprobada no salió' : ' propuestas aprobadas no salieron') + ' esta semana: ' + errores.slice(-2).map(function (p) { return eqLinea_(p.titulo, 60); }).join(' · ') + '.');
  return o;
}
function eqHorario_(a) {
  var h = String(a.horas || '').split(/[,\s]+/).filter(String).map(function (x) { return x + ':00'; }), d = String(a.dias || '').split(/[,\s]+/).filter(String);
  var dias = d.length >= 7 || !d.length ? 'todos los días' : d.join(',') === '1,2,3,4,5' ? 'de lunes a viernes' : d.join(',') === '1,2,3,4,5,6' ? 'de lunes a sábado' :
    d.map(function (k) { return ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'][Number(k)] || k; }).join(', ');
  return dias + (h.length ? ' a las ' + (h.length > 1 ? h.slice(0, -1).join(', ') + ' y ' + h[h.length - 1] : h[0]) : '');
}

/* ── Desarrollo (Claudio): microproyectos y pedidos ── */
function eqDesarrollo_(ahora) {
  var o = { id: 'desarrollo', nombre: 'Desarrollo', estado: 'activo', tareas: [], limitaciones: [], problemas: [], informe: '', ultima: '' };
  var M = []; try { M = microFilas_(); } catch (e) { o.problemas.push('No pude leer los microproyectos (' + eqLinea_(String(e), 60) + ').'); }
  var hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  var por = function (est) { return M.filter(function (m) { return m.estado === est; }).sort(function (a, b) { return b.actualizado - a.actualizado; }); };
  var trabajo = por(MICRO_ESTADOS_.trabajo).filter(function (m) { return ahora - m.actualizado < 7 * 86400000; });
  var pregunta = por(MICRO_ESTADOS_.pregunta), listo = por(MICRO_ESTADOS_.listo);
  var unidosHoy = por(MICRO_ESTADOS_.unido).filter(function (m) { return m.actualizado && Utilities.formatDate(new Date(m.actualizado), CFG.TZ, 'yyyy-MM-dd') === hoy; });
  var nombres = function (L) { return L.slice(0, 3).map(function (m) { return '«' + eqLinea_(m.nombre, 45) + '»'; }).join(', ') + (L.length > 3 ? ' y ' + (L.length - 3) + ' más' : ''); };
  if (trabajo.length) o.tareas.push(trabajo.length + (trabajo.length === 1 ? ' pedido en trabajo con Claudio' : ' pedidos en trabajo con Claudio') + ': ' + nombres(trabajo) + '.');
  if (listo.length) o.tareas.push(listo.length + (listo.length === 1 ? ' cambio listo para unir' : ' cambios listos para unir') + ': ' + nombres(listo) + '.');
  if (unidosHoy.length) o.tareas.push(unidosHoy.length + (unidosHoy.length === 1 ? ' cambio unido hoy' : ' cambios unidos hoy') + ': ' + nombres(unidosHoy) + '.');
  if (!trabajo.length && !listo.length && !unidosHoy.length) o.tareas.push('Sin pedidos en trabajo ahora.');
  if (M.length) o.ultima = new Date(Math.max.apply(null, M.map(function (m) { return m.actualizado || 0; }))).toISOString();
  /* Problemas: Claudio espera tu respuesta, se trabó o falló. */
  if (pregunta.length) o.problemas.push('Claudio espera tu respuesta en ' + pregunta.length + (pregunta.length === 1 ? ' pedido' : ' pedidos') + ': ' + nombres(pregunta) + '.');
  var trabados = trabajo.filter(function (m) { return ahora - m.actualizado > 3 * 3600000; });
  if (trabados.length) o.problemas.push(trabados.length + (trabados.length === 1 ? ' pedido lleva' : ' pedidos llevan') + ' más de 3 horas sin respuesta de Claudio: ' + nombres(trabados) + '.');
  try {
    var fallos = (paraClaudeLista_(true).pedidos || []).filter(function (p) { return /^fallo/i.test(p.estado) && ahora - new Date(p.fecha).getTime() < 3 * 86400000; });
    if (fallos.length) o.problemas.push(fallos.length + (fallos.length === 1 ? ' pedido falló' : ' pedidos fallaron') + ' en los últimos 3 días: ' + fallos.slice(-2).map(function (p) { return '«' + eqLinea_(p.titulo, 45) + '»'; }).join(', ') + '.');
  } catch (e) {}
  o.limitaciones.push('Trabaja por pedidos: Claudio programa cada uno en su PR y se publica al unirlo.');
  o.limitaciones.push('La ronda de revisión de las apps es los viernes a las 16:00.');
  return o;
}

/* ── Armar y guardar (sin IA; solo lee hojas) ── */
function eqArmar_() {
  var ahora = Date.now(), T = [], P = [], epi = null, cupoPausa = false;
  try { T = agFilas_(hojaAgT_(), AGT_CAB_); } catch (e) {}
  try { P = agFilas_(hojaAgP_(), AGP_CAB_); } catch (e) {}
  try { cupoPausa = !cupoPermite_('fondo'); } catch (e) {}
  try {
    var cfg = epiSnap_(false), hoy = recHoy_();
    if (!cfg || !cfg.tareas) epi = { error: 'Epi sin respuesta' };
    else if (cfg.tareasRota) epi = { error: 'la lista llegó dañada' };
    else {
      var ab = cfg.tareas.filter(function (t) { return t && t.id && !t.hecha; });
      var venc = ab.filter(function (t) { return t.vence && String(t.vence).slice(0, 10) < hoy; });
      epi = { abiertas: ab.length, vencidas: venc.length, hoy: ab.filter(function (t) { return String(t.vence || '').slice(0, 10) === hoy; }).length,
        ejemplos: venc.slice(0, 2).map(function (t) { return eqLinea_(t.texto, 50); }) };
    }
  } catch (e) { epi = { error: String(e) }; }
  var equipos = EQ_EQUIPOS_.map(function (id) {
    try { return id === 'desarrollo' ? eqDesarrollo_(ahora) : eqAgente_(id, T, P, ahora, cupoPausa, epi); }
    catch (e) { return { id: id, nombre: EQ_NOMBRES_[id], estado: 'error', tareas: [], limitaciones: [], problemas: ['No pude armar su resumen (' + eqLinea_(String(e), 60) + ').'] }; }
  });
  return { ts: new Date(ahora).toISOString(), equipos: equipos };
}
function eqRefrescar_() {
  var r = eqArmar_(), s = JSON.stringify(r);
  /* Una propiedad guarda 9 KB: se acortan los informes y luego las listas largas, nunca se pierde un equipo. */
  r.equipos.forEach(function (e) { if (s.length > EQ_MAX_) { e.informe = eqLinea_(e.informe, 100); e.tareas = e.tareas.map(function (t) { return eqLinea_(t, 140); }); s = JSON.stringify(r); } });
  r.equipos.forEach(function (e) { if (s.length > EQ_MAX_) { e.tareas = e.tareas.slice(0, 3); e.problemas = e.problemas.slice(0, 3); e.limitaciones = e.limitaciones.slice(0, 2); s = JSON.stringify(r); } });
  try { PropertiesService.getScriptProperties().setProperty(EQ_PROP_, s); } catch (e) { console.error('eqRefrescar_: ' + e); }
  return r;
}
/* Refrescar sin romper a quien llama (al final de una revisión, de una decisión o de una respuesta de Claudio). */
function eqRefrescarSuave_() { try { eqRefrescar_(); } catch (e) { console.error('eqRefrescarSuave_: ' + e); } }
/* Solo Desarrollo (dos hojas, rápido): al pedirle algo a Claudio y cuando responde. */
function eqDesarrolloSuave_() {
  try {
    var p = PropertiesService.getScriptProperties(), r = JSON.parse(p.getProperty(EQ_PROP_) || 'null');
    if (!r || !Array.isArray(r.equipos)) return;
    var d = eqDesarrollo_(Date.now()), i = r.equipos.map(function (e) { return e.id; }).indexOf('desarrollo');
    if (i < 0) return; r.equipos[i] = d;
    var s = JSON.stringify(r); if (s.length <= EQ_MAX_) p.setProperty(EQ_PROP_, s);
  } catch (e) { console.error('eqDesarrolloSuave_: ' + e); }
}
/* Lo guardado (al instante); si no hay nada todavía, se arma una vez. */
function eqResumen_() {
  var r = null; try { r = JSON.parse(PropertiesService.getScriptProperties().getProperty(EQ_PROP_) || 'null'); } catch (e) { r = null; }
  if (!r || !Array.isArray(r.equipos) || !r.equipos.length) r = eqRefrescar_();
  return r;
}

/* ── Qué equipos pidió («operaciones y finanzas», «desarrollo»); vacío = los tres ── */
function eqCuales_(texto) {
  var s = String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  var L = EQ_EQUIPOS_.filter(function (id) { return new RegExp('\\b' + { operaciones: 'operacion(?:es)?|ops', finanzas: 'finanzas?|dinero|contab', desarrollo: 'desarrollo|claudio|dev' }[id]).test(s); });
  return L.length ? L : EQ_EQUIPOS_.slice();
}

/* ── El texto para Juan ── voz: una línea por equipo, corta · chat: completo (tareas, limitaciones y problemas) */
function eqTexto_(r, cuales, voz) {
  var L = (r.equipos || []).filter(function (e) { return cuales.indexOf(e.id) >= 0; });
  if (!L.length) return '';
  var edad = eqHace_(r.ts), viejo = Date.now() - new Date(r.ts).getTime() > EQ_VIEJO_MIN_ * 60000;
  if (voz) {
    return L.map(function (e) {
      var t = (e.tareas || []).filter(function (x) { return !/^Última revisión|^Todavía no/.test(x); }).map(function (x) { return x.replace(/:.*$/, ''); }).slice(0, 2);
      var p = (e.problemas || []).map(function (x) { return x.replace(/:.*$/, '').replace(/\.$/, ''); }).slice(0, 2);
      return e.nombre + ': ' + (t.length ? t.join(', ').replace(/\.$/, '') : 'al día') + (p.length ? '; ojo: ' + p.join(', ') : '; sin problemas') + '.';
    }).join(' ');
  }
  var bloque = function (titulo, xs) { return xs && xs.length ? titulo + '\n' + xs.map(function (x) { return '· ' + x; }).join('\n') : ''; };
  return L.map(function (e) {
    return [e.nombre + (e.estado && e.estado !== 'activo' ? ' (' + e.estado + ')' : ''),
      bloque('Tareas', e.tareas), bloque('Problemas', e.problemas.length ? e.problemas : ['Ninguno.']), bloque('Limitaciones', e.limitaciones)].filter(Boolean).join('\n');
  }).join('\n\n') + '\n\n(Actualizado ' + edad + (viejo ? '; lo refresco en la próxima hora' : '') + '.)';
}

/* ── Herramienta estado_equipos (agente.js) y respuesta instantánea (instantaneas.js) ── */
function eqHerramienta_(adm, inp) {
  if (!esAdminPrincipal_(adm)) return { ok: false, error: 'El estado de los equipos es solo del administrador principal.' };
  var r = eqResumen_(), cuales = inp && inp.equipos ? eqCuales_(inp.equipos) : EQ_EQUIPOS_.slice();
  var out = { ok: true, actualizado: r.ts, hace: eqHace_(r.ts), equipos: (r.equipos || []).filter(function (e) { return cuales.indexOf(e.id) >= 0; }),
    nota: 'Ya está precargado: dalo tal cual, sin pedir_a_agente. Si Juan quiere una revisión nueva de un equipo, entonces sí pedir_a_agente.' };
  /* Tu equipo en esferas (#990): la pantalla muestra las esferas con el área nombrada al frente; la voz la recorre. */
  try {
    var foco = eqFoco_(inp && inp.equipos), d = eqEsferasDatos_(), p = eqPrimera_(d, foco), sig = p ? eqSiguiente_(d, p.k) : null;
    eqMostrar_(p ? p.k : '', d);
    out.esperan_tu_si = d.esperan;
    if (p) out.area = { nombre: p.n, quien: p.quien, hizo: p.hizo, cuando: p.cuando, trabaja: p.trabaja, espera_tu_si: p.items.map(function (it) {
      return { numero: it.n || '', tipo: it.tipo, titulo: it.titulo, porque: it.porque, opciones: it.opciones || [] }; }) };
    out.recorrido = 'Juan ve en la pantalla las esferas de su equipo' + (p ? ' con ' + p.n + ' al frente' : '') + '. Di de esa área qué hizo y lo primero que espera su sí, y pregunta «¿lo apruebas?». ' +
      'Sí o no de una propuesta: decidir_propuestas con su número. Claudio pregunta o algo para unir: dile qué es y que lo responda o lo una tocando la esfera de Desarrollo. ' +
      (sig && sig.k !== (p && p.k) ? 'Con «siguiente», estado_equipos con equipos «' + sig.n + '». ' : '') + 'Si pide otra área, estado_equipos con esa área.';
  } catch (e) { console.error('eqHerramienta_ esferas: ' + e); }
  return out;
}
function instEquipos_(adm, r, canal) {
  if (!eqOn_() || !esAdminPrincipal_(adm)) return null;
  /* «¿En qué está trabajando el equipo?» (#990): todas las áreas, lo que hizo cada una y lo que espera tu sí, en esferas. */
  if (r.extra && r.extra.recorrido) {
    var d = eqEsferasDatos_(), foco = eqFoco_(r.norm), p = eqPrimera_(d, foco);
    eqMostrar_(p ? p.k : '', d);
    return eqRecorridoTexto_(d, foco, instEsVoz_(canal));
  }
  var res = eqResumen_(); if (!res || !res.equipos) return null;
  var t = eqTexto_(res, eqCuales_(r.eq || r.norm), instEsVoz_(canal)) || null;
  if (t) { try { eqMostrar_(eqFoco_(r.norm)); } catch (e) {} }   // la pantalla también muestra las esferas del equipo
  return t;
}

/* ═══ TU EQUIPO EN ESFERAS (Juan, 23-nov-2026, #990) ══════════════════════════════════════════════════════════════════
   «Cuando yo pregunte en qué está trabajando el equipo, deberían de aparecer esferas alrededor del botón roca de Alma […]
   todo el equipo, incluido Claudio, como desarrollo. […] Finanzas tomó esa decisión, hizo esto, pero están esperando tu
   decisión para esto. ¿Lo apruebas? Sí, no. Bueno, siguiente.»
   eqEsferasDatos_ arma, SIN IA (solo hojas), una esfera por área del equipo: lo último que hizo (el informe de su última
   revisión) y lo que espera el sí de Juan, una cosa a la vez:
     · propuesta  lo que propuso un agente (ALMA_AG_PROPUESTAS): Sí / No (agDecidir_). Lleva n, su número en
                  propuestas_agentes, para que la voz la decida con decidir_propuestas.
     · pregunta   Claudio pregunta en un microproyecto: sus opciones (pendResponder_ con «mp:<id>»).
     · unir       un cambio de Claudio listo para unir: «Unir» (unirPr).
   Dónde se ve: alma/inicio.html (js/alma-equipo.js) pinta las esferas alrededor de la roca. Se abren al preguntar:
     · en una llamada, con la tarjeta de la llamada tipo «datos» clase «equipo» (tdEquipo_; lleva `equipo` con las esferas
       y `foco`, el área de la que se habla); LlamadaVista la pinta como un tablero de datos.
     · en el chat de la app, la respuesta trae `equipo: { foco }` (Código.js, opProcesar_) y la página las abre.
   «Ahora quiero ver marketing»: estado_equipos con esa área pone el foco ahí (eqFoco_). Solo el administrador principal. */
var EQS_ = [
  { k: 'operaciones', n: 'Operaciones', ids: ['operaciones'], re: 'operacion(?:es)?|ops' },
  { k: 'huespedes', n: 'Huéspedes', ids: ['huespedes'], re: 'huesped(?:es)?|resenas?' },
  { k: 'finanzas', n: 'Finanzas', ids: ['finanzas'], re: 'finanzas?|dinero|contab\\w*' },
  { k: 'crecimiento', n: 'Crecimiento', ids: ['crecimiento'], re: 'crecimiento|anuncios' },
  { k: 'marketing', n: 'Marketing', ids: ['marketing'], re: 'marketing|mercadeo|marca' },
  { k: 'mantenimiento', n: 'Mantenimiento', ids: ['mantenimiento'], re: 'mantenimiento' },
  { k: 'mejora', n: 'Mejora', ids: ['mejora', 'mejora_llamadas', 'mejora_navegacion', 'equipo_isla', 'equipo_menu_arriba', 'equipo_los4', 'equipo_barra_abajo', 'equipo_velocidad', 'auditoria_consejo', 'archivo'], re: 'mejora(?: continua)?|ahorro|archivo' },
  { k: 'desarrollo', n: 'Desarrollo', quien: 'Claudio', ids: ['desarrollo'], dev: true, re: 'desarrollo|claudio|dev|programacion' }
];
var EQ_MOSTRAR_ = null;   // este turno habló del equipo: { foco } (la respuesta del chat lo lleva a la página)

function eqNorm_(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
/* El área que nombró Juan («ahora marketing», «desarrollo»); '' si ninguna. */
function eqFoco_(texto) {
  var s = eqNorm_(texto); if (!s) return '';
  var e = EQS_.filter(function (x) { return new RegExp('\\b(?:' + x.re + ')\\b').test(s); })[0];
  return e ? e.k : '';
}
/* A qué área va un agente (los subdepartamentos dev_* son Desarrollo). */
function eqAreaDe_(agId) {
  agId = String(agId || '');
  if (/^dev_/.test(agId)) return 'desarrollo';
  var e = EQS_.filter(function (x) { return x.ids.indexOf(agId) >= 0; })[0];
  return e ? e.k : '';
}

/* La misma regla que agPropuestas_ (agentes.js): sin las de contactar socios.
   Decisión 160 (docs/decisiones/160-socios-sin-contacto-operativo.md). */
function eqPropVigente_(p) { return typeof agPropVigente_ === 'function' ? agPropVigente_(p) : p.estado === 'pendiente'; }
function eqEsferasDatos_() {
  var ahora = Date.now(), T = [], P = [], M = [];
  try { T = agFilas_(hojaAgT_(), AGT_CAB_); } catch (e) {}
  try { P = agFilas_(hojaAgP_(), AGP_CAB_); } catch (e) {}
  try { M = microFilas_(); } catch (e) {}
  var pend = P.filter(eqPropVigente_);   // el mismo filtro y orden que agPropuestas_: n es su número
  var esf = EQS_.map(function (x) {
    var o = { k: x.k, n: x.n, quien: x.quien || '', hizo: '', cuando: '', trabaja: '', items: [] };
    var mias = T.filter(function (t) { return eqAreaDe_(t.agente) === x.k && t.estado !== 'en_curso'; }), ult = mias.slice(-1)[0];
    if (ult) { o.hizo = eqInforme_(ult.informe); o.cuando = eqHace_(ult.terminado || ult.creado, ahora); }
    pend.forEach(function (p, i) {
      if (eqAreaDe_(p.agente) !== x.k) return;
      o.items.push({ id: String(p.id), tipo: 'propuesta', n: i + 1, titulo: eqLinea_(p.titulo, 140), porque: eqLinea_(p.porque, 240) });
    });
    o.vencieron = P.filter(function (p) { return p.estado === 'vencida' && eqAreaDe_(p.agente) === x.k && ahora - (Date.parse(p.decidido) || 0) < 7 * 86400000; }).length;   // se ve en la tarjeta del área
    if (x.dev) eqDesarrolloEsfera_(o, M, ahora);
    return o;
  });
  return { ok: true, ts: new Date(ahora).toISOString(), esperan: esf.reduce(function (s, e) { return s + e.items.length; }, 0), equipos: esf };
}
/* Desarrollo (Claudio): lo que pregunta, lo listo para unir, lo que unió hoy y en qué trabaja. */
function eqDesarrolloEsfera_(o, M, ahora) {
  var hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  var por = function (est) { return M.filter(function (m) { return m.estado === est; }).sort(function (a, b) { return b.actualizado - a.actualizado; }); };
  var nombres = function (L) { return L.slice(0, 2).map(function (m) { return '«' + eqLinea_(m.nombre, 45) + '»'; }).join(' y ') + (L.length > 2 ? ' y ' + (L.length - 2) + ' más' : ''); };
  por(MICRO_ESTADOS_.pregunta).slice(0, 6).forEach(function (m) {
    o.items.push({ id: 'mp:' + m.id, tipo: 'pregunta', titulo: eqLinea_(m.nombre, 140), porque: eqLinea_(m.ultima_pregunta || 'Claudio espera tu respuesta.', 240),
      opciones: (m.opciones || []).map(function (t) { return eqLinea_(t, 48); }).filter(Boolean).slice(0, 4) });
  });
  por(MICRO_ESTADOS_.listo).filter(function (m) { return m.pr; }).slice(0, 6).forEach(function (m) {
    o.items.push({ id: 'mp:' + m.id, tipo: 'unir', titulo: eqLinea_(m.nombre, 140), porque: 'Claudio lo terminó y sus revisiones pasaron: falta que lo unas.', pr: String(m.pr) });
  });
  var unidos = por(MICRO_ESTADOS_.unido).filter(function (m) { return m.actualizado && Utilities.formatDate(new Date(m.actualizado), CFG.TZ, 'yyyy-MM-dd') === hoy; });
  var trabajo = por(MICRO_ESTADOS_.trabajo).filter(function (m) { return ahora - m.actualizado < 7 * 86400000; });
  if (unidos.length) { o.hizo = 'Unió hoy ' + nombres(unidos) + '.'; o.cuando = eqHace_(new Date(unidos[0].actualizado).toISOString(), ahora); }
  else if (!o.hizo && M.length) { var u = M.slice().sort(function (a, b) { return b.actualizado - a.actualizado; })[0]; o.hizo = 'Lo último: «' + eqLinea_(u.nombre, 60) + '».'; o.cuando = eqHace_(new Date(u.actualizado).toISOString(), ahora); }
  if (trabajo.length) o.trabaja = 'Trabaja en ' + nombres(trabajo) + '.';
}
/* Acción del Hub (agentes { equipo: 1 }, la página del inicio): solo el administrador principal. */
function eqEsferas_(adm) {
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'Tu equipo es solo del administrador principal.' };
  return eqEsferasDatos_();
}
/* El área por donde empezar: la que nombró Juan, o la primera que espera algo de él. */
function eqPrimera_(d, foco) {
  var L = (d && d.equipos) || [];
  return L.filter(function (e) { return e.k === foco; })[0] || L.filter(function (e) { return e.items.length; })[0] || null;
}
function eqSiguiente_(d, k) {
  var L = ((d && d.equipos) || []).filter(function (e) { return e.items.length; }), i = L.map(function (e) { return e.k; }).indexOf(k);
  return L.length ? L[(i + 1) % L.length] : null;
}
/* Lo que la voz dice de un área: qué hizo y lo primero que espera tu sí (con el número para decidir_propuestas). */
function eqAreaTexto_(e) {
  if (!e) return '';
  var it = e.items[0], s = e.n + (e.quien ? ' (' + e.quien + ')' : '') + ': ' + (e.hizo ? e.hizo.replace(/\.$/, '') + (e.cuando ? ', ' + e.cuando : '') + '.' : 'sin revisión reciente.');
  if (!it) return s + ' Nada espera tu sí.';
  var sin = function (t) { return String(t || '').replace(/[.\s]+$/, ''); };
  var que = it.tipo === 'unir' ? 'tiene listo para unir «' + sin(it.titulo) + '»' : it.tipo === 'pregunta' ? 'te pregunta en «' + sin(it.titulo) + '»: ' + sin(it.porque) : 'espera tu sí para: ' + sin(it.titulo);
  return s + ' ' + (e.items.length > 1 ? 'Son ' + e.items.length + '. La primera: ' + que : que.charAt(0).toUpperCase() + que.slice(1)) + '.';
}
/* Al preguntar en qué trabaja el equipo: cuántas cosas esperan, de qué áreas, y la primera. */
function eqRecorridoTexto_(d, foco, voz) {
  var L = d.equipos.filter(function (e) { return e.items.length; }), p = eqPrimera_(d, foco);
  if (voz) {
    var cab = !d.esperan ? 'Tu equipo está al día: nada espera tu sí.' : 'Te abro las esferas del equipo: ' + d.esperan + (d.esperan === 1 ? ' cosa espera' : ' cosas esperan') + ' tu sí (' + L.map(function (e) { return e.n + ' ' + e.items.length; }).join(', ') + ').';
    return cab + (p ? ' Empiezo por ' + eqAreaTexto_(p) + (p.items.length ? ' ¿Lo apruebas?' : '') : '');
  }
  var lin = d.equipos.map(function (e) {
    return '· ' + e.n + (e.quien ? ' (' + e.quien + ')' : '') + ': ' + (e.hizo || 'sin revisión reciente.') + (e.trabaja ? ' ' + e.trabaja : '') +
      (e.items.length ? '\n   Espera tu sí: ' + e.items.slice(0, 3).map(function (it) { return '«' + eqLinea_(it.titulo, 70) + '»'; }).join(', ') + (e.items.length > 3 ? ' y ' + (e.items.length - 3) + ' más' : '') : '');
  });
  return (d.esperan ? 'Tu equipo: ' + d.esperan + (d.esperan === 1 ? ' cosa espera' : ' cosas esperan') + ' tu sí.' : 'Tu equipo está al día: nada espera tu sí.') + '\n\n' + lin.join('\n') +
    '\n\nTe lo muestro en esferas alrededor de Alma: toca un área para ver qué hizo y decidir una por una.';
}
/* La tarjeta de la llamada (tarjeta.js / tablero.js): tablero de datos con las esferas dentro para la página del inicio. */
function tdEquipo_(foco, d) {
  d = d || eqEsferasDatos_();
  var p = eqPrimera_(d, foco), L = d.equipos.filter(function (e) { return e.items.length; });
  var cuadros = [tdNumero_('n', 'Esperan tu sí', d.esperan, '', d.esperan ? 'aviso' : '', 1),
    tdBarras_('por_area', 'Por área', L.map(function (e) { return { t: e.n, n: e.items.length }; }), true, 3),
    p ? tdLista_('area', p.n + (p.hizo ? ' · ' + eqLinea_(p.hizo, 60) : ''), p.items.map(function (it) { return { t: '', v: tdTxt_(it.titulo, 70), d: it.tipo === 'unir' ? 'para unir' : it.tipo === 'pregunta' ? 'Claudio pregunta' : 'propuesta' }; }), '', 2) : null];
  var t = tdTablero_('equipo', { titulo: p ? 'Tu equipo · ' + p.n : 'Tu equipo', etiqueta: 'Tu equipo', cuadros: cuadros,
    datos: [d.esperan + ' esperan tu sí'], detalle: L.map(function (e) { return e.n + ': ' + e.items.length; }), resumen: 'las esferas de tu equipo' + (p ? ' con ' + p.n + ' al frente' : '') });
  if (!t) return null;
  t.equipo = { foco: p ? p.k : '', ts: d.ts, esperan: d.esperan, equipos: d.equipos };
  t.clave = 'datos:equipo:' + (p ? p.k : '') + ':' + tdHash_({ e: d.equipos.map(function (e) { return e.items.map(function (it) { return it.id; }); }) });
  return t;
}
/* Este turno habló del equipo: la tarjeta de la llamada y la marca para el chat. */
function eqMostrar_(foco, d) {
  EQ_MOSTRAR_ = { foco: foco || '' };
  try { if (typeof tvCandidata_ === 'function') tvCandidata_('datos', function () { return tdEquipo_(foco, d); }); } catch (e) { console.error('eqMostrar_: ' + e); }
}
