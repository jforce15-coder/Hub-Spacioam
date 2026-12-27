/* ═══ LA ESFERA DE ENCARGO: UN PEDIDO A LOS 4 QUE NACE DE ALMA EN EL INICIO (Juan, 13-dic-2026; specs/2026-12-13-esfera-pestana) ═══
   Juan: «si presionamos a alma y hacemos swipe hacia alguno de los lados, debería salir de alma una nueva esfera […] cuando
   suelto el dedo, se ponen a trabajar los 4 fantásticos. Y ya solo me dice a mí si necesita algo».
   La pantalla (js/sa-esfera.js) hace nacer la esfera, oye el encargo con el dedo abajo y, al soltar, lo manda aquí (acción
   «esfera»). Este archivo lo vuelve un pedido de Los 4 (cuatroLanzarPedido_, origen «esfera») y le dice a la pantalla en qué
   va cada esfera, con las palabras de la esfera: escucha (solo en la pantalla) · trabaja · fila · toca · decide · lista.

   La tinta de Juan (13-dic-2026):
     · B · Imán, borde y mesa: la esfera se estaciona en el borde de su lado como pestaña; la decisión se abre como hoja
       desde ese borde (eso es de la pantalla; aquí van los datos).
     · Hasta 3 esferas a la vez (ESFERA_MAX_): la primera trabaja y las otras esperan en fila con su número (la fila es la
       cola del Coordinador, que hace un pedido a la vez). Con 3 vivas, no nace otra: Alma dice que primero termina una.
     · Soltar sin hablar: no llega nada aquí (la esfera vuelve a Alma en la pantalla y no se gasta).
     · Gasto: cada esfera es UN pedido con el tope por pedido de hoy (cuatroTopes_().tope_tarea_usd, de fábrica US$3) y suma
       al tope del día (US$30). Si el encargo necesita más, el motor lo detiene en su tope (cuatroAlcanza_ nunca deja
       pasarlo) y la esfera pregunta antes de seguir («Te toca a ti»: ¿sigo con hasta US$3 más?). Solo con el sí de Juan
       sale un pedido nuevo con lo que faltaba: nunca se pasa de US$3 sin preguntar.
     · Decidir: si el resultado es elegir (en cuál tienda comprar), el Coordinador cierra con opciones (terminar › opciones,
       cuatrolanzar.js) y la esfera las muestra; al elegir, Los 4 siguen con esa hasta el pago y ahí esperan a Juan
       (pagar, enviar o confirmar sigue pidiendo su sí: Decisión 038).
   Solo el administrador principal (cuatroPrincipal_, como cuatroApi_). Lo guardado (propiedad ESFERA_ESTADO) es lo mínimo
   para pintar: el título de 2 o 3 palabras, el lado, las opciones y lo que hizo; nunca páginas, contraseñas ni datos de
   tarjeta. El simulacro (ESFERA_SECO junto a CUATRO_SECO) no lanza nada ni gasta: lo usan el robot y las pruebas.
   Check con dobles: .github/esfera.js. */

var ESFERA_PROP_ = 'ESFERA_ESTADO', ESFERA_SECO_PROP_ = 'ESFERA_SECO';
var ESFERA_MAX_ = 3, ESFERA_GUARDA_ = 8, ESFERA_OPC_MAX_ = 4, ESFERA_LISTA_MS_ = 2 * 3600000;
var ESFERA_LADOS_ = ['izq', 'der'];
var ESFERA_TOCA_ = { persona: 'Te toca a ti: entra a la cuenta y toca «Listo, sigue»', pago: 'Aprobar pago', aprobacion: 'Necesita tu sí', pagina: '' };
/* Las palabras que no dicen de qué es el encargo (el título las salta): verbos de pedir, artículos y relleno. */
var ESFERA_RELLENO_ = ' necesito quiero que me te nos busca buscame busques encuentra encuentrame encuentres consigue consigueme consigas dime dame '
  + 'revisa revisame revises mira mirame mires haz hazme hagas pon ponme pide pideme reserva reservame reserves compra comprame compres averigua averiguame '
  + 'por favor porfa ayudame ayuda puedes podrias podras alma los las el la un una unos unas de del en con para a al y o que cual cuales donde como cuanto '
  + 'mi mis tu tus su sus este esta estos estas ese esa eso lo le les se hay todas todos tiendas opciones lugares ';

/* ── Lo puro (lo prueba .github/esfera.js sin red) ── */

function esferaCorta_(t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
/* El título de la pestaña: 2 o 3 palabras que dicen de qué es el encargo, ya limpio (sin enlaces, números largos ni
   correos), como los Pedidos en órbita (ESTANDARES «Lo que va a la app es un título de 2 o 3 palabras»). */
function esferaTitulo_(texto) {
  var t = String(texto || '').replace(/https?:\/\/\S+/g, ' ').replace(/\S+@\S+/g, ' ').replace(/\+?\d[\d\s().-]{5,}\d/g, ' ');
  var pal = t.replace(/[«»"“”¿?¡!.,;:()]/g, ' ').split(/\s+/).filter(Boolean), out = [];
  for (var i = 0; i < pal.length && out.length < 3; i++) {
    var w = pal[i], k = w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (ESFERA_RELLENO_.indexOf(' ' + k + ' ') >= 0 || k.length < 2) { if (out.length && (k === 'de' || k === 'en') && out.length < 2) out.push(w.toLowerCase()); continue; }
    out.push(out.length ? w : w.charAt(0).toUpperCase() + w.slice(1));
  }
  while (out.length && /^(de|en)$/.test(out[out.length - 1])) out.pop();
  return esferaCorta_(out.join(' ') || 'Encargo', 32);
}
/* Las opciones del Coordinador (terminar › opciones): de 2 a 4, cada una con nombre y, si hay, detalle, precio y enlace
   https. Lo que viene de una página no lleva marcado: texto corto. Menos de 2 no es una decisión. */
function esferaOpciones_(raw) {
  if (!Array.isArray(raw)) return [];
  var L = raw.map(function (o) {
    o = o && typeof o === 'object' ? o : { nombre: o };
    var enl = String(o.enlace || '').trim();
    return { nombre: esferaCorta_(o.nombre, 60), detalle: esferaCorta_(o.detalle, 90), precio: esferaCorta_(o.precio, 30), enlace: /^https:\/\/[^\s<>"]{3,300}$/.test(enl) ? enl : '' };
  }).filter(function (o) { return o.nombre.length >= 2; }).slice(0, ESFERA_OPC_MAX_);
  return L.length >= 2 ? L : [];
}
function esferaNueva_(ahora, pedido, texto, lado) {
  return { id: 'esf' + ahora.toString(36) + Math.floor(Math.random() * 1296).toString(36), pedido: pedido, objetivo: esferaCorta_(texto, 280), titulo: esferaTitulo_(texto), lado: ESFERA_LADOS_.indexOf(lado) >= 0 ? lado : 'der',
    creado: ahora, opciones: [], hecho: '', necesito: '', elegida: -1, gasto: '', cerrada: 0 };
}
/* En qué va una esfera, mirando el estado de Los 4 (e = cuatroLeer_). → { estado, tipo?, toca?, progreso, gasto_usd } */
function esferaDe_(esf, e) {
  var p = null; (e && e.pedidos || []).forEach(function (x) { if (x.id === esf.pedido) p = x; });
  var decideElegir = esf.opciones && esf.opciones.length && esf.elegida < 0;
  if (!p) return decideElegir ? { estado: 'decide', tipo: 'elegir', progreso: 100, gasto_usd: 0 } : { estado: 'lista', progreso: 100, gasto_usd: 0 };
  var g = Number(p.gasto) || 0;
  if (p.estado === 'en_curso') {
    if (!p.aparte && (e.cola || []).some(function (c) { return c.pedido === p.id && c.rol === 'coordinador'; })) return { estado: 'fila', progreso: 0, gasto_usd: g };
    var toca = '', prog = 0;
    Object.keys(e.agentes || {}).forEach(function (k) {
      var a = e.agentes[k]; if (!a || a.pedido !== p.id) return;
      if (k === 'coordinador') prog = Number(a.progreso) || 0;
      if (!toca && (a.estado === 'durmiendo' || a.estado === 'trabado') && a.espera && /^(persona|pago|aprobacion)$/.test(a.espera.que)) toca = a.estado === 'trabado' ? 'trabado' : a.espera.que;
    });
    if (toca) return { estado: 'toca', toca: toca, progreso: prog, gasto_usd: g };
    return { estado: 'trabaja', progreso: prog, gasto_usd: g };
  }
  if (p.estado === 'tope' && esf.gasto !== 'no') return { estado: 'decide', tipo: 'gasto', progreso: Number(p.progreso) || 0, gasto_usd: g };
  if (decideElegir && p.estado === 'hecho') return { estado: 'decide', tipo: 'elegir', progreso: 100, gasto_usd: g };
  return { estado: 'lista', progreso: 100, gasto_usd: g, detenida: p.estado !== 'hecho' };
}
/* Las vivas: las que no terminaron (trabajan, esperan en fila, piden algo o esperan tu decisión). */
function esferaVivas_(lista, e) { return (lista || []).filter(function (s) { return esferaDe_(s, e).estado !== 'lista'; }); }
/* Lo que ve la pantalla: cada esfera con su estado, su número en la fila y la pregunta si decide. */
function esferaVista_(lista, e, topes, ahora) {
  var fila = 0, tope = topes ? topes.tope_tarea_usd : 3;
  return (lista || []).slice().sort(function (a, b) { return a.creado - b.creado; }).map(function (s) {
    var d = esferaDe_(s, e), v = { id: s.id, titulo: s.titulo, lado: s.lado, estado: d.estado, progreso: d.progreso, gasto_usd: Math.round(d.gasto_usd * 100) / 100, tope_usd: tope };
    if (d.estado === 'fila') v.posicion = ++fila;
    if (d.estado === 'toca') v.toca = ESFERA_TOCA_[d.toca] || 'Se trabó: tócala para ver qué necesita';
    if (d.estado === 'decide') {
      v.tipo = d.tipo;
      if (d.tipo === 'elegir') { v.pregunta = s.necesito || '¿Con cuál sigo?'; v.opciones = s.opciones; }
      else v.pregunta = 'Llegué a US$' + v.gasto_usd.toFixed(2) + ', el tope de este encargo. ¿Sigo con hasta US$' + tope + ' más?';
    }
    if (d.estado === 'lista') { v.hecho = s.hecho || (d.detenida ? 'Se detuvo: el resultado está en el Centro de mando.' : 'Listo: el resultado está en el Centro de mando.'); if (s.elegida_nombre) v.elegida = s.elegida_nombre; }
    return v;
  });
}
/* Lo que se guarda: se van las listas viejas (2 h después de cerrar) y las quitadas; nunca más de ESFERA_GUARDA_. */
function esferaPodar_(lista, e, ahora) {
  return (lista || []).filter(function (s) {
    if (s.quitada) return false;
    if (esferaDe_(s, e).estado !== 'lista') { s.cerrada = 0; return true; }
    if (!s.cerrada) s.cerrada = ahora;
    return ahora - s.cerrada < ESFERA_LISTA_MS_;
  }).slice(-ESFERA_GUARDA_);
}
/* El pedido que sigue tras elegir: con esa opción, hasta el pago, y ahí espera a Juan. Cabe en el objetivo (280 letras). */
function esferaObjetivoElegida_(s, o) {
  var t = 'Juan eligió «' + esferaCorta_(o.nombre, 60) + '»' + (o.enlace ? ' (' + esferaCorta_(o.enlace, 90) + ')' : '') + ' para «' + esferaCorta_(s.objetivo, 90) + '». Sigue con esa hasta el pago o la confirmación y ahí espera a Juan.';
  return esferaCorta_(t, 280);
}
function esferaObjetivoSeguir_(s) {
  return esferaCorta_('Sigue lo que faltó de «' + esferaCorta_(s.objetivo, 150) + '»' + (s.hecho ? '. Ya tenías: ' + esferaCorta_(s.hecho, 90) : '') + '.', 280);
}
/* Una nota de voz de la mesa de trabajo: ¿a qué pedido le toca? El que tiene más palabras en común (cuatroPalabras_); si
   ninguno, la ventana que Juan tiene enfrente (foco); si no, el más reciente. pedidos: [{ id, objetivo }] en curso. */
function esferaNotaDestino_(nota, pedidos, foco) {
  if (!pedidos || !pedidos.length) return null;
  var mias = cuatroPalabras_(nota), mejor = null, n = 0;
  pedidos.forEach(function (p) { var k = cuatroPalabras_(p.objetivo).filter(function (w) { return mias.indexOf(w) >= 0; }).length; if (k > n) { n = k; mejor = p; } });
  if (mejor) return mejor;
  return pedidos.filter(function (p) { return p.id === foco; })[0] || pedidos[pedidos.length - 1];
}

/* ── Lo de afuera: la propiedad, el candado y Los 4 ── */

function esferaLeer_(prop) { var L = null; try { L = JSON.parse(PropertiesService.getScriptProperties().getProperty(prop) || '[]'); } catch (e) {} return Array.isArray(L) ? L : []; }
function esferaGuardar_(prop, L) { PropertiesService.getScriptProperties().setProperty(prop, JSON.stringify(L || [])); }
/* Dónde vive cada cosa: lo real o el simulacro (seco: nada se lanza ni se gasta). */
function esferaCtx_(seco) { return { seco: !!seco, prop: seco ? ESFERA_SECO_PROP_ : ESFERA_PROP_, cuatro: seco ? CUATRO_SECO_PROP_ : CUATRO_PROP_ }; }
/* Lanzar un pedido: lo real por la vía de Los 4 (cuatroLanzarPedido_: los enciende y programa el tic); en seco, solo el motor. */
/* suyo: el texto lo escribió Juan (true, o tal cual, con sus líneas). Al elegir o seguir lleva palabras de un agente o un enlace de una web: sin él, nada se abre
   solo ni hay «pasos de Juan». Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md) */
/* sigue: el pedido del que viene: hereda si es privado (cuatroLanzarPedido_). Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md) */
function esferaLanzar_(adm, c, texto, suyo, sigue) {
  var opc = { tope_usd: cuatroTopes_().tope_tarea_usd }; if (sigue) opc.hereda = sigue; if (suyo && typeof cuatroLDicho_ === 'function') opc.juan = cuatroLDicho_(suyo === true ? texto : suyo);
  if (!c.seco) return cuatroLanzarPedido_(adm, texto, 'esfera', opc);
  var o = cuatroObjetivo_(texto); if (!o.ok) return o;
  var r = cuatroCon_(c.cuatro, function (e, ahora, topes) {
    if (!cuatroEncendido_(e, ahora)) cuatroEncender_(e, ahora, topes, 'esfera (simulacro)');
    return cuatroPedir_(e, ahora, o.texto, 'esfera', opc);
  }, true);
  return r.ok ? { ok: true, pedido: r.pedido, en_cola: !!r.en_cola, posicion: r.posicion || 0 } : { ok: false, error: r.error };
}
function esferaEstadoCuatro_(c) { return cuatroCon_(c.cuatro, function () { return {}; }, c.seco); }
/* El cambio con el candado: lee las esferas y Los 4, aplica fn, poda y guarda. fn(L, e, ahora, topes) → respuesta. */
function esferaCon_(c, fn) {
  return conCandado_(function () {
    var v = esferaEstadoCuatro_(c), L = esferaLeer_(c.prop), r = fn(L, v.estado, v.ahora, v.topes) || {};
    var v2 = r.relee ? esferaEstadoCuatro_(c) : v;
    var L2 = esferaPodar_(r.lista || L, v2.estado, v2.ahora);
    esferaGuardar_(c.prop, L2);
    delete r.lista; delete r.relee;
    r.esferas = esferaVista_(L2, v2.estado, v2.topes, v2.ahora);
    return r;
  }, { espera: 10000 });
}

/* ── La app (acción «esfera»): { op: estado } · { op: lanzar, texto, lado } · { op: elegir, id, i } · { op: seguir, id,
   si } · { op: quitar, id } · { op: nota, texto, foco? } · simulacro: true para todas (no lanza ni gasta). Solo el principal. ── */
function esferaApi_(ses, b) {
  b = b || {};
  var adm = cuatroPrincipal_(ses);
  if (!adm) return { ok: false, error: 'Las esferas de encargo son solo del administrador principal.' };
  return esferaOp_(adm, esferaCtx_(b.simulacro === true), b);
}
function esferaOp_(adm, c, b) {
  var op = String(b.op || 'estado');
  if (op === 'estado') return esferaCon_(c, function () { return { ok: true }; });
  if (op === 'lanzar') {
    var texto = String(b.texto || '').replace(/\s+/g, ' ').trim();
    return esferaCon_(c, function (L, e, ahora) {
      if (esferaVivas_(L, e).length >= ESFERA_MAX_) return { ok: false, tres: true, error: 'Ya tengo tres encargos. Cuando termine uno, me das otro.' };
      var r = esferaLanzar_(adm, c, texto, String(b.texto || ''));
      if (!r.ok) return { ok: false, error: r.error };
      var s = esferaNueva_(ahora, r.pedido, texto, String(b.lado || '')); L.push(s);
      return { ok: true, id: s.id, titulo: s.titulo, en_cola: !!r.en_cola, posicion: r.posicion || 0, lista: L, relee: true,
        dice: r.en_cola ? 'Anotado. Los 4 terminan primero lo otro y siguen con esto.' : 'Listo. Los 4 ya están en eso; te aviso solo si te necesito.' };
    });
  }
  if (op === 'elegir' || op === 'seguir' || op === 'quitar') {
    return esferaCon_(c, function (L, e) {
      var s = L.filter(function (x) { return x.id === String(b.id || ''); })[0];
      if (!s) return { ok: false, error: 'Esa esfera ya no está.' };
      if (op === 'quitar') { s.quitada = true; return { ok: true, lista: L }; }
      var d = esferaDe_(s, e);
      if (op === 'elegir') {
        var i = Math.floor(Number(b.i)), o = s.opciones[i];
        if (d.estado !== 'decide' || d.tipo !== 'elegir' || !o) return { ok: false, error: 'Esa decisión ya no está abierta.' };
        var r = esferaLanzar_(adm, c, esferaObjetivoElegida_(s, o), '', s.pedido);
        if (!r.ok) return { ok: false, error: r.error };
        s.elegida = i; s.pedido = r.pedido; s.opciones = []; s.necesito = ''; s.hecho = ''; s.elegida_nombre = o.nombre; s.gasto = '';
        return { ok: true, lista: L, relee: true, dice: 'Perfecto: vamos con ' + o.nombre + '. Para pagar te aviso.' };
      }
      if (d.estado !== 'decide' || d.tipo !== 'gasto') return { ok: false, error: 'Esa pregunta ya no está abierta.' };
      if (b.si !== true) { s.gasto = 'no'; return { ok: true, lista: L, dice: 'Claro, me quedo con lo que tengo. El resultado está en el Centro de mando.' }; }
      var r2 = esferaLanzar_(adm, c, esferaObjetivoSeguir_(s), '', s.pedido);
      if (!r2.ok) return { ok: false, error: r2.error };
      s.pedido = r2.pedido; s.gasto = 'si';
      return { ok: true, lista: L, relee: true, dice: 'Sigo con hasta US$' + cuatroTopes_().tope_tarea_usd + ' más.' };
    });
  }
  if (op === 'nota') return esferaNota_(c, b);
  return { ok: false, error: 'op: estado, lanzar, elegir, seguir, quitar o nota.' };
}
/* La nota de voz de la mesa: va como contexto de Juan al pedido que le toca (cuatroLContextoPoner_, que los agentes leen en
   su próximo turno). Sin pedidos en curso no va a nadie: la pantalla la lleva al chat con Alma. Nada sale a terceros. */
function esferaNota_(c, b) {
  var t = String(b.texto || '').replace(/\s+/g, ' ').trim();
  if (t.length < 2) return { ok: false, error: 'No entendí la nota: grábala otra vez.' };
  var v = esferaEstadoCuatro_(c), e = v.estado, vivos = (e.pedidos || []).filter(function (p) { return p.estado === 'en_curso'; });
  var L = esferaLeer_(c.prop), deEsfera = {}; L.forEach(function (s) { deEsfera[s.pedido] = s; });
  var foco = String(b.foco || ''); L.forEach(function (s) { if (s.id === foco) foco = s.pedido; });
  var p = esferaNotaDestino_(t, vivos, foco);
  if (!p) return { ok: true, a: null, dice: '' };
  var rol = null; Object.keys(e.agentes || {}).forEach(function (k) { var a = e.agentes[k]; if (!rol && k !== 'coordinador' && a.pedido === p.id && cuatroActivo_(a)) rol = k; });
  var nombre = (cuatroRol_(rol || 'coordinador') || { nombre: 'Coordinador' }).nombre, s = deEsfera[p.id];
  var donde = s ? 'la esfera «' + s.titulo + '»' : 'el pedido «' + esferaCorta_(p.objetivo, 40) + '»';
  if (!c.seco) {
    var antes = cuatroLContexto_(p.id), linea = 'Nota de voz de Juan: ' + t;
    var r = cuatroLContextoPoner_({ pedido: p.id, texto: esferaCorta_((antes ? antes + '\n' : '') + linea, CUATRO_L_CTX_MAX_) });
    if (!r.ok) return { ok: false, error: r.error };
  }
  return { ok: true, a: { pedido: p.id, esfera: s ? s.id : '', rol: rol || 'coordinador' }, dice: 'Anotado. Se lo paso al ' + nombre + ', en ' + donde + '.' };
}
/* Lo llama cuatroLAfuera_ (cuatrolanzar.js) cuando el Coordinador cierra un pedido: si es de una esfera, guarda lo que hizo
   y las opciones para decidir. seco: el simulacro (el robot). */
function esferaCierre_(pedidoId, c, seco) {
  c = c || {};
  var prop = seco ? ESFERA_SECO_PROP_ : ESFERA_PROP_;
  try {
    conCandado_(function () {
      var L = esferaLeer_(prop), s = L.filter(function (x) { return x.pedido === pedidoId; })[0]; if (!s) return;
      s.hecho = esferaCorta_(c.hecho, 300); s.necesito = esferaCorta_(c.necesito, 200); s.opciones = esferaOpciones_(c.opciones); s.elegida = -1;
      esferaGuardar_(prop, L);
    }, { espera: 10000 });
  } catch (e) { console.error('esferaCierre_: ' + e); }
}

/* ── El robot, en seco (nada se lanza ni se gasta): esfera_estado (lo real y el simulacro, solo leer) y esfera_seco
   { op: lanzar | estado | elegir | seguir | quitar | nota | cierre (id, hecho, necesito, opciones: lo que dejaría el
   Coordinador) | tope (id) | toca (id) | reiniciar }. ── */
function esferaRobot_(b) {
  b = b || {};
  if (b.action === 'esfera_estado') {
    var real = esferaEstadoCuatro_(esferaCtx_(false)), sim = esferaEstadoCuatro_(esferaCtx_(true));
    return { ok: true, real: esferaVista_(esferaLeer_(ESFERA_PROP_), real.estado, real.topes, real.ahora), simulacro: esferaVista_(esferaLeer_(ESFERA_SECO_PROP_), sim.estado, sim.topes, sim.ahora), max: ESFERA_MAX_ };
  }
  if (b.action !== 'esfera_seco') return { ok: false, error: 'accion' };
  var c = esferaCtx_(true), adm = agPrincipal_(), op = String(b.op || 'estado');
  if (op === 'reiniciar') { esferaGuardar_(ESFERA_SECO_PROP_, []); return cuatroRobot_({ action: 'cuatro_seco', paso: 'reiniciar' }); }
  if (op === 'cierre' || op === 'tope' || op === 'toca') {
    var s = esferaLeer_(ESFERA_SECO_PROP_).filter(function (x) { return x.id === String(b.id || ''); })[0];
    if (!s) return { ok: false, error: 'Esa esfera no está en el simulacro.' };
    var r = cuatroCon_(CUATRO_SECO_PROP_, function (e, ahora) {
      if (op === 'toca') { var co = e.agentes.coordinador; if (co.pedido !== s.pedido || co.estado !== 'trabajando') return { ok: false, error: 'El Coordinador no trabaja en esa esfera.' }; return cuatroEsperar_(e, ahora, 'coordinador', { que: 'persona', ref: 'listo-esfera', nota: 'Espero a que Juan entre a su cuenta para seguir (simulacro).' }); }
      return cuatroCerrarPedido_(e, ahora, s.pedido, op === 'tope' ? 'tope' : 'terminado', op === 'tope' ? 'Llegó a su tope (simulacro).' : 'Terminó (simulacro).');
    }, true);
    if (r.ok === false) return { ok: false, error: r.error };
    if (op === 'cierre') esferaCierre_(s.pedido, { hecho: b.hecho, necesito: b.necesito, opciones: b.opciones }, true);
    return esferaOp_(adm, c, { op: 'estado' });
  }
  return esferaOp_(adm, c, b);
}
