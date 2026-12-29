/* ── LA BASE DE LOS 4 (Juan, 17-dic-2026: «cuando eso pase, por default, que lo regrese a una página base… una pantalla
   intermedia. Cuando se queden trabados los procesos, regresan a esa pantalla y desde ahí pueden seguir avanzando. Es como
   un reinicio»). Antes: el Buscador pidió el Safari para abrir el correo, Juan tocó «Listo, sigue», el Hub canceló la tarea
   del Safari y lo despertó con «sigue desde tu pestaña»; el agente volvió a pedir el Safari… de las 2:03 a las 2:50 p. m.
   Nada lo paraba: no había regla de paso repetido, ni plazo para quien dormía esperando el Safari, ni guardia del correo en
   las herramientas safari y pestana; y el carril quedaba tomado, así que el Coordinador no podía delegar lo siguiente.
   Ahora hay UNA regla con nombre, REGLA_TRABADO (cuatroBaseTrabado_), y UN reinicio (cuatroReiniciar_):
   · REGLA_TRABADO, en este orden: «prohibido» (su paso pide el correo o una contraseña), «repetido» (el mismo paso
     CUATRO_BASE_REPITE_ veces seguidas), «modal» (algo tapa la página 2 veces seguidas: un pop-up que no reconoce),
     «errores» (CUATRO_BASE_ERRORES_ pasos seguidos que fallan: la página no carga) y «sin_avance» (sin paso nuevo ni
     resultado en CUATRO_BASE_SIN_AVANCE_MIN_ min; trabado, en CUATRO_BASE_TRABADO_MIN_). Nunca cuando le toca a Juan
     (pantalla privada, su sí, su pago): eso no es estar trabado.
   · El reinicio guarda lo que ya tenía (su informe «reiniciado» con el paso y la nota), deja la parte del plan para
     «reintentar» (vuelve a la cola, al final: primero lo siguiente) o, la segunda vez o si pidió algo prohibido, la entrega
     parcial (la parte queda trabada con lo que había); el agente queda libre y toma lo siguiente de la cola; el Coordinador
     despierta si ya nadie trabaja en su pedido (el tic, cuatroLDespiertaCoord_).
   · Su pestaña va a la Base (alma/base-los4.html): sale lo que estaba en curso (pasos y la tarea del Safari) y entra un
     «abrir» de la Base con lo que quedó a medias, por qué, la cola y lo siguiente, en el # de la dirección (nunca llega al
     servidor). Desde ahí Juan toca «Seguir» o «Darla por hecha» (op base, la app) y el agente abre la siguiente dirección.
   Lo llaman el tic de Los 4 (cuatroBaseRevisar_), el robot cuatro_reiniciar { rol | pedido } y el botón «Reiniciar» de la
   tarjeta del agente en las Sesiones de los 4 (op reiniciar). La regla y el reinicio no llaman a la red: los prueba
   .github/cuatro-base.js con dobles.
   Decisión 083 (docs/decisiones/083-base-de-los-4.md) ── */
var CUATRO_BASE_URL_ = 'https://hub.spacioam.com/alma/base-los4.html';
var CUATRO_BASE_ROLES_ = ['buscador', 'navegador', 'revisor'];   // los que tienen pestaña (el Coordinador no navega)
var CUATRO_BASE_SIN_AVANCE_MIN_ = 8, CUATRO_BASE_TRABADO_MIN_ = 2, CUATRO_BASE_REPITE_ = 3, CUATRO_BASE_ERRORES_ = 3, CUATRO_BASE_MODAL_ = 2;
var CUATRO_BASE_REINTENTOS_ = 1;   // una vez se reintenta; la segunda, entrega parcial
var CUATRO_BASE_COLA_ = 3, CUATRO_BASE_TEXTO_ = 110;
/* Lo que Los 4 nunca abren: el correo y las contraseñas (Decisión 080: el correo lo trae Alma). */
var CUATRO_BASE_PRIVADO_RE_ = /\b(correos?|e-?mails?|mails?|gmail|outlook|hotmail|inbox|bandeja de entrada|bandeja del correo|contrase(ñ|n)as?|passwords?)\b/i;
var CUATRO_BASE_WEBMAIL_RE_ = /^https?:\/\/([a-z0-9-]+\.)*(mail\.google\.com|gmail\.com|outlook\.(live|office|office365)\.com|mail\.yahoo\.com|icloud\.com\/mail|mail\.proton\.me)(\/|$)/i;
var CUATRO_BASE_MOTIVOS_ = {
  prohibido: 'Pidió algo que Los 4 no abren (el correo o una contraseña): eso lo trae Alma.',
  repetido: 'Repitió el mismo paso ' + CUATRO_BASE_REPITE_ + ' veces sin avanzar.',
  modal: 'Una ventana tapaba la página y no supo cerrarla.',
  errores: 'La página falló ' + CUATRO_BASE_ERRORES_ + ' veces seguidas.',
  sin_avance: 'Lleva varios minutos sin avanzar.',
  limite: 'Dio muchos pasos seguidos y no terminó: Juan decide si sigue.',
  manual: 'Juan lo reinició.',
  resuelto: 'La sesión lo resolvió: ya no hace falta.',
  apagado: 'Se acabó su hora encendida antes de terminar.'
};

/* ¿Este texto o esta dirección es del correo o de una contraseña? (las herramientas safari y pestana, cuatrolanzar.js) */
function cuatroBasePrivado_(texto, url) { return CUATRO_BASE_PRIVADO_RE_.test(String(texto || '')) || CUATRO_BASE_WEBMAIL_RE_.test(String(url || '')); }

/* REGLA_TRABADO: la única regla que dice si un agente de Los 4 está trabado. a: el agente (cuatro.js); s: su pestaña
   (sesiones.js: { juan, fallos, tapado }); → '' o el motivo (una llave de CUATRO_BASE_MOTIVOS_). */
function cuatroBaseTrabado_(a, s, ahora) {
  if (!a || CUATRO_BASE_ROLES_.indexOf(a.rol) < 0 || !cuatroActivo_(a)) return '';
  s = s || {};
  if (s.juan || (Number(s.toco) > 0 && ahora - Number(s.toco) < CUATRO_BASE_SIN_AVANCE_MIN_ * CUATRO_MIN_)) return '';   // lo tocó hace poco (Decisión 217); «Te toca a ti» o «¿Le doy permiso?»: espera a Juan, no está trabado
  if (a.estado === 'durmiendo' && a.espera && CUATRO_JUAN_.indexOf(a.espera.que) >= 0) return '';   // su sí, su pago, una persona
  if (cuatroBasePrivado_(a.paso)) return 'prohibido';
  if (typeof sesNadieEspera_ === 'function' && sesNadieEspera_(a, ahora)) return '';   // sin ningún aparato: espera a que Juan abra Alma (ya lo sabe)
  if (a.rep && Number(a.rep.n) >= CUATRO_BASE_REPITE_) return 'repetido';
  var f = Number(s.fallos) || 0;
  if (s.tapado && f >= CUATRO_BASE_MODAL_) return 'modal';
  if (f >= CUATRO_BASE_ERRORES_) return 'errores';
  var quieto = ahora - Math.max(Number(a.ultimo) || 0, a.espera ? Number(a.espera.desde) || 0 : 0, Number(s.toco) || 0);
  if (a.estado === 'trabado') return quieto >= CUATRO_BASE_TRABADO_MIN_ * CUATRO_MIN_ ? 'sin_avance' : '';
  var corre = a.estado === 'trabajando' || (a.estado === 'durmiendo' && a.espera && a.espera.que === 'pagina');
  return corre && quieto >= CUATRO_BASE_SIN_AVANCE_MIN_ * CUATRO_MIN_ ? 'sin_avance' : '';
}

/* El reinicio (con el candado de cuatroCon_): guarda lo que tenía, deja la parte para reintentar o la entrega parcial,
   libera el carril y arma la dirección de la Base. motivo: una llave de CUATRO_BASE_MOTIVOS_.
   → { ok, rol, informe, ref (lo que esperaba: un paso «ps…» o una tarea del Safari), que ('reintentar' | 'parcial'),
       siguiente, url } */
function cuatroReiniciar_(e, ahora, rol, motivo) {
  var a = e.agentes[rol];
  if (CUATRO_BASE_ROLES_.indexOf(rol) < 0) return { ok: false, error: 'rol: ' + CUATRO_BASE_ROLES_.join(', ') + ' (el Coordinador no navega).' };
  if (!a || !cuatroActivo_(a)) return { ok: false, error: 'Ese agente no tiene nada a medias.' };
  motivo = CUATRO_BASE_MOTIVOS_[motivo] ? motivo : 'manual';
  var ped = cuatroPedido_(e, a.pedido), pt = cuatroPlanParte_(ped, a.parte);
  var reintentar = !!pt && motivo !== 'prohibido' && motivo !== 'resuelto' && motivo !== 'limite' && (Number(pt.reintentos) || 0) < CUATRO_BASE_REINTENTOS_;
  var tenia = [a.paso ? a.paso + ' (' + (Number(a.progreso) || 0) + ' %)' : '', a.nota || ''].filter(Boolean).join(' · ');
  var que = motivo === 'resuelto' ? 'resuelto' : reintentar ? 'reintentar' : 'parcial';
  var inf = cuatroInforme_(e, ahora, a, 'reiniciado', { hecho: tenia, pendiente: que === 'resuelto' ? '' : a.objetivo,
    motivo: CUATRO_BASE_MOTIVOS_[motivo] + (que === 'reintentar' ? ' Se reintenta.' : que === 'parcial' ? ' Entrega parcial.' : '') });
  var ref = a.espera && a.espera.ref ? String(a.espera.ref) : '', base = { rol: rol, motivo: motivo, que: que, objetivo: cuatroCorta_(a.objetivo, CUATRO_BASE_TEXTO_), paso: cuatroCorta_(a.paso, CUATRO_BASE_TEXTO_), pedido: a.pedido, parte: a.parte || '' };
  if (pt && que === 'reintentar') {
    pt.estado = 'libre'; pt.dueno = ''; pt.aparato = ''; pt.reintentos = (Number(pt.reintentos) || 0) + 1;
    var c = { pedido: a.pedido, rol: pt.rol, objetivo: a.objetivo, creado: ahora, parte: pt.id, nota: cuatroCorta_('Reintento desde la Base (' + CUATRO_BASE_MOTIVOS_[motivo] + ') Ya tenía: ' + tenia, CUATRO_NOTA_MAX_) };
    if (pt.esp) { c.esp = pt.esp; c.espn = pt.espn || pt.esp; }
    e.cola.push(c);   // al final: primero lo que esperaba turno
  } else if (pt) { pt.estado = que === 'resuelto' ? 'cerrada' : 'trabada'; if (que === 'parcial') pt.parcial = 1; }
  a.estado = 'terminado'; a.espera = null; a.paso = 'Volvió a la Base';
  var sig = cuatroDeLaCola_(e, rol);
  if (sig) cuatroEmpezar_(e, ahora, sig, rol);
  base.siguiente = sig ? cuatroCorta_(sig.objetivo, CUATRO_BASE_TEXTO_) : '';
  base.cola = e.cola.filter(function (x) { return x.rol !== 'coordinador'; }).slice(0, CUATRO_BASE_COLA_).map(function (x) { return cuatroCorta_(x.objetivo, 70); });
  return { ok: true, rol: rol, pedido: base.pedido, motivo: motivo, informe: inf, ref: ref, que: que, siguiente: base.siguiente, url: cuatroBaseUrl_(base, ahora) };
}
/* La dirección de la Base: lo que muestra va en el # (el navegador no lo manda al servidor). */
function cuatroBaseUrl_(b, ahora) {
  var d = { r: b.rol, m: b.motivo, q: b.que, o: b.objetivo, p: b.paso, s: b.siguiente || '', c: b.cola || [], pe: b.pedido || '', pa: b.parte || '', t: ahora };
  if (b.hora) d.h = b.hora;   // apagado a medias: «Se apagaron a las …»
  return CUATRO_BASE_URL_ + '?rol=' + encodeURIComponent(b.rol) + '#' + encodeURIComponent(JSON.stringify(d));
}

/* «Seguir» o «Darla por hecha» desde la Base (op base, la app). hecha: la parte que quedó a medias se da por hecha (sale
   de la cola si esperaba el reintento); seguir: si quedó trabada, vuelve una vez más a la cola. */
function cuatroBaseAccion_(e, ahora, que, pedidoId, parteId, topes, por) {
  var ped = cuatroPedido_(e, pedidoId), pt = cuatroPlanParte_(ped, parteId);
  if (que !== 'seguir' && que !== 'hecha') return { ok: false, error: 'que: seguir o hecha' };
  if (ped && (ped.estado === 'apagado' || ped.estado === 'pendiente') && cuatroApagadosDe_(e, pedidoId).length) return que === 'seguir' ? cuatroApagadoSeguir_(e, ahora, topes, por, pedidoId) : cuatroApagadoHecha_(e, ahora, pedidoId);
  if (!pt) return { ok: true, que: que === 'seguir' ? 'Sigue con lo siguiente.' : 'No había parte que dar por hecha.' };
  if (que === 'hecha') {
    if (pt.estado === 'tomada') return { ok: false, error: 'Un agente ya la está trabajando otra vez.' };
    e.cola = e.cola.filter(function (c) { return !(c.pedido === pedidoId && c.parte === parteId); });
    pt.estado = 'hecha'; delete pt.parcial;
    return { ok: true, que: 'Quedó por hecha.' };
  }
  if (pt.estado === 'trabada' && ped.estado === 'en_curso' && !e.cola.some(function (c) { return c.pedido === pedidoId && c.parte === parteId; })) {
    pt.estado = 'libre'; pt.dueno = ''; pt.pasos = 0; delete pt.parcial;
    e.cola.push({ pedido: pedidoId, rol: pt.rol, objetivo: pt.objetivo || ped.objetivo, creado: ahora, parte: pt.id });
    return { ok: true, que: 'Vuelve a la cola.' };
  }
  if (ped.estado === 'hecho' || ped.estado === 'cancelado') return { ok: false, error: 'Ese pedido ya se cerró. Si quieres que sigan, pídeselo de nuevo.' };
  return { ok: true, que: 'Sigue con lo siguiente.' };
}

/* «Seguir» de un apagado a medias: los enciende 1 h y el pedido retoma lo que tenía, con su plan (cuatroRetomar_, cuatro.js:
   los que se apagaron a medias vuelven a lo suyo; lo del correo o una contraseña queda parcial y lo trae Alma, Decisión 080).
   Decisión 104 (docs/decisiones/104-los-4-no-se-apagan-con-trabajo.md) */
function cuatroApagadoSeguir_(e, ahora, topes, por, pedidoId) {
  var ped = cuatroPedido_(e, pedidoId);
  if (!ped || !cuatroApagadosDe_(e, pedidoId).length) return { ok: false, error: 'No hay nada apagado a medias en ese pedido.' };
  var alma = cuatroApagadoRestaurar_(e, ahora, ped);
  ped.estado = 'pendiente'; cuatroRetomar_(e, ahora);   // el resto (partes sin dueño, su Coordinador) como cualquier pendiente
  if (!cuatroEncendido_(e, ahora)) e.encendido = { desde: ahora, hasta: ahora + CUATRO_H_, por: cuatroCorta_(por || 'Juan', 60) };   // 1 h (no cuatroEncender_: liberaría a los apagados de otros pedidos)
  return { ok: true, que: 'Encendidos: retoman lo que tenían.' + (alma.length ? ' Lo del correo o una contraseña (' + alma.join(', ') + ') no se retoma: lo trae Alma.' : '') };
}
/* «Darla por hecha» de un apagado a medias: el pedido se cierra como hecho y quedan libres (su informe «apagado», con lo
   pendiente, ya se escribió al apagarse). */
function cuatroApagadoHecha_(e, ahora, pedidoId) {
  var ped = cuatroPedido_(e, pedidoId);
  cuatroApagadosDe_(e, pedidoId).forEach(function (a) { e.agentes[a.rol] = cuatroLibre_(a.rol); });
  if (ped) { ped.estado = 'hecho'; if (ped.plan && ped.plan.partes) ped.plan.partes.forEach(function (x) { if (x.estado !== 'hecha') x.estado = 'cerrada'; }); }
  return { ok: true, que: 'Quedó por hecho.' };
}
/* Las pestañas de los que quedaron apagados a medias, a la Base (una vez cada uno; el tic). → [{ rol, ref, url, que, motivo }] */
function cuatroApagadoALaBase_(e, ahora, pes) {
  return cuatroApagadosDe_(e, '').filter(function (a) { return CUATRO_BASE_ROLES_.indexOf(a.rol) >= 0 && !a.apagado.base && !((pes || {})[a.rol] || {}).juan; }).map(function (a) {
    a.apagado.base = 1;
    var b = { rol: a.rol, motivo: 'apagado', que: 'apagado', objetivo: cuatroCorta_(a.objetivo, CUATRO_BASE_TEXTO_), paso: cuatroCorta_(a.apagado.paso, CUATRO_BASE_TEXTO_), pedido: a.pedido, parte: a.parte || '', siguiente: '',
      cola: [], hora: cuatroApagadoHora_(a.apagado.ts) };
    return { rol: a.rol, ref: a.apagado.ref || '', que: 'apagado', motivo: 'apagado', url: cuatroBaseUrl_(b, ahora) };
  });
}

/* ── Lo de afuera (con la red y las propiedades): el tic, el robot y la app. ── */

/* Lo que la regla necesita de cada pestaña (sesiones.js), sin el candado. juan: la tiene él (pausa, permiso o mano), y toco:
   desde cuándo la soltó. Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md) */
function cuatroBasePestanas_() {
  var s = typeof sesLeer_ === 'function' ? sesLeer_() : null, o = {};
  CUATRO_BASE_ROLES_.forEach(function (k) { var r = s && s.roles[k] || {}; o[k] = { juan: s ? sesDeJuan_(s.roles[k], Date.now()) : false, toco: s ? sesSuelto_(s.roles[k]) : 0, fallos: Number(r.fallos) || 0, tapado: !!r.tapado }; });
  return o;
}
/* El tic de Los 4 (cuatroTicCorrer_): quien cumple REGLA_TRABADO vuelve a la Base. → cuántos */
function cuatroBaseRevisar_(adm) {
  var pes = cuatroBasePestanas_();
  var r = cuatroCon_(CUATRO_PROP_, function (e, ahora) {
    var hechos = [];
    CUATRO_BASE_ROLES_.forEach(function (k) { var m = cuatroBaseTrabado_(e.agentes[k], pes[k], ahora); if (m) { var x = cuatroReiniciar_(e, ahora, k, m); if (x.ok) { x.motivo = m; hechos.push(x); } } });
    var inf = hechos.map(function (x) { return x.informe; });
    return { hechos: hechos.concat(cuatroApagadoALaBase_(e, ahora, pes)), informes: inf };   // y los apagados a medias, con «Seguir» y «Darla por hecha»
  });
  r.hechos.forEach(function (h) { cuatroBaseLlevar_(adm, h); });
  return r.hechos.length;
}
/* Reiniciar a mano: el robot cuatro_reiniciar y el botón «Reiniciar» de la app. o = { rol } o { pedido, motivo }.
   Con pedido: el pedido se cierra («resuelto», p. ej. porque la sesión ya lo resolvió) y cada pestaña suya va a la Base. */
function cuatroBaseReiniciar_(adm, o) {
  o = o || {};
  var rol = String(o.rol || ''), pedido = String(o.pedido || '');
  if (!rol && !pedido) return { ok: false, error: 'Falta rol (coordinador, buscador, navegador, revisor) o pedido.' };
  var r = cuatroCon_(CUATRO_PROP_, function (e, ahora) {
    if (rol === 'coordinador') return cuatroCoordRelanzar_(e, ahora);   // no navega: retoma con su nota (Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md))
    if (rol) { var x = cuatroReiniciar_(e, ahora, rol, 'manual'); return x.ok ? { ok: true, hechos: [x], informe: x.informe } : x; }
    var ped = cuatroPedido_(e, pedido); if (!ped) return { ok: false, error: 'Ese pedido no está.' };
    if ((ped.estado === 'apagado' || ped.estado === 'pendiente') && cuatroApagadosDe_(e, pedido).length) { cuatroApagadoHecha_(e, ahora, pedido); ped.estado = 'resuelto'; return { ok: true, hechos: [], que: 'Estaba apagado a medias: quedó resuelto (sin relanzarlo).' }; }
    if (ped.estado !== 'en_curso' && !ped.aparte) return { ok: true, ya: true, hechos: [], que: 'Ese pedido ya estaba cerrado (' + ped.estado + ').' };
    var hechos = [];
    CUATRO_BASE_ROLES_.forEach(function (k) { if (e.agentes[k].pedido === pedido && cuatroActivo_(e.agentes[k])) { var y = cuatroReiniciar_(e, ahora, k, 'resuelto'); if (y.ok) hechos.push(y); } });
    var c = cuatroCerrarPedido_(e, ahora, pedido, 'resuelto', cuatroCorta_(o.motivo || CUATRO_BASE_MOTIVOS_.resuelto, 200));
    return { ok: true, hechos: hechos, informes: hechos.map(function (x) { return x.informe; }).concat(c.informes || []), que: 'Pedido cerrado como resuelto.' };
  });
  if (r.ok === false) return { ok: false, error: r.error };
  (r.hechos || []).forEach(function (h) { cuatroBaseLlevar_(adm, h); });
  if (typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(CUATRO_L_YA_MS_);
  return { ok: true, ya: !!r.ya, que: r.que || 'Volvió a la Base.', reiniciados: (r.hechos || []).map(function (h) { return { rol: h.rol, que: h.que, siguiente: h.siguiente }; }) };
}
/* Lleva la pestaña a la Base: cancela lo que esperaba (su paso o la tarea del Safari), anota en su historia y en la
   bitácora, y encola el «abrir» de la Base en su carril. */
function cuatroBaseLlevar_(adm, h) {
  if (h.ref && !/^ps/.test(h.ref) && typeof navdepHerramienta_ === 'function') { try { navdepHerramienta_(adm, { accion: 'cancelar', id: h.ref }); } catch (x) { console.error('cuatroBaseLlevar_ safari: ' + x); } }
  if (typeof sesCon_ !== 'function') return;
  if (typeof sitioPrevio_ === 'function') sitioPrevio_({ accion: 'abrir', datos: { url: h.url } });   // Google, fuera del candado (Decisión 180)
  try {
    var sac = [], f = sesCon_(function (s, t) {
      var R = s.roles[h.rol];
      R.pasos.forEach(function (p) { sac.push({ ap: p.ap || '', id: p.id, paso: sesPasoCorto_(p) }); });
      R.pasos = []; R.fallos = 0; R.tapado = false; R.pausa = null; R.pide = null;   // lo de la tarea vieja ya no espera a Juan
      sesHist_(s, h.rol, 'Volvió a la Base: ' + (CUATRO_BASE_MOTIVOS_[h.motivo || 'manual'] || ''), t, 'base');
      var en = sesEncolar_(s, t, h.rol, { accion: 'abrir', datos: { url: h.url } }, 'base-' + h.rol + '-' + t.toString(36), R.carril || '');
      return { fila: sesFila_(t, h.rol, en.ap || '', 'base', 'abrir la Base', (h.que || '') + ' · ' + (h.motivo || ''), en.pid || '') };
    });
    sesBitacora_(sac.map(function (x) { return sesFila_(f.ahora, h.rol, x.ap, 'cancelado', x.paso, 'reinicio: a la Base', x.id); }).concat([f.fila]));
  } catch (x) { console.error('cuatroBaseLlevar_: ' + x); }
}
