/* ── El organigrama vivo de Tu equipo (Alma App › Tu equipo; Juan, 12-dic-2026; specs/2026-12-12-organigrama-equipo) ──
   Lo que dibuja js/alma-organigrama.js arriba de alma/agentes.html: los planetas (Juan, Los 4, las áreas del Equipo de
   agentes y Claudio) con lo que hay debajo de cada uno (subdepartamentos, roles, proyectos y subproyectos) y un destello por
   tarea, con su estado (curso · pendiente · atorada · terminada), por qué se atoró y por dónde viajó (viaje: de qué planeta
   salió y por cuáles pasó hasta el suyo). Solo lee: ALMA_AG_TAREAS, ALMA_AG_PROPUESTAS, la hoja de agentes, el estado de
   Los 4 Fantásticos y el registro de proyectos (microproyectos de Claudio y proyectos de las sesiones).
   Va dentro de agTablero_ (agentes.js), solo para el administrador principal.
   Decisión 053 (docs/decisiones/053-organigrama-luz-de-alma.md). */
var ORG_HORAS_CAIDA_ = 2;            // en_curso de más de 2 h: se cayó a la mitad (agenteCorrer_ no deja más rastro)
var ORG_HORAS_SI_VIEJO_ = 48;        // esperando el sí de Juan más de 2 días: atorada
var ORG_DIAS_PROYECTOS_ = 10;        // del registro, lo que se movió en los últimos 10 días
var ORG_AREA_COLOR_ = { operaciones: '#E9826A', huespedes: '#D99AA0', finanzas: '#8FB38C', crecimiento: '#A9A4CC', marketing: '#F2B08F',
  mantenimiento: '#E3A47F', mejora: '#8FA5C8', desarrollo: '#BCC6E8' };
var ORG_AREA_ICO_ = { operaciones: 'casa', huespedes: 'maleta', finanzas: 'barras', crecimiento: 'sube', marketing: 'voz', mantenimiento: 'llave', mejora: 'vuelta', desarrollo: 'pantalla' };
/* Los colores de Los 4 no viven aquí: el nodo lleva «cuatro-<color>» y la página lo lee de ds/cuatro.css (una sola fuente). */

function orgCorta_(t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
function orgMs_(x) { var n = typeof x === 'number' ? x : Date.parse(x); return isFinite(n) ? n : 0; }
function orgHace_(ms, ahora) {
  var h = (ahora - ms) / 3600000;
  if (h < 1) return 'hace ' + Math.max(1, Math.round(h * 60)) + ' min';
  if (h < 48) return 'hace ' + Math.round(h) + ' h';
  return 'hace ' + Math.round(h / 24) + ' días';
}
/* Quién lo pidió, en palabras: la corrida guarda su origen (rutina, a mano o pedido de Juan por Alma). */
function orgPidio_(origen, agente) {
  if (origen === 'pedido') return 'Juan, por Alma';
  if (origen === 'a mano') return 'Juan, con «Revisar ahora»';
  if (origen === 'rutina') return 'su horario' + (agente && agente.horas ? ' (' + String(agente.horas).split(/[,\s]+/).filter(String).map(function (h) { return isNaN(+h) ? h : h + ':00'; }).join(' · ') + ')' : '');
  var m = /^agente:(\w+)/.exec(String(origen || ''));
  return m ? 'otra área (' + m[1] + ')' : String(origen || 'Alma');
}

/* El sistema: { ts, nodos: [{ k, n, padre, c, ico, tipo, pr, pausado }], tareas: [{ id, en, e, n, pidio, porque, destraba,
   viaje, desde, pr }], hechas_hoy }. Un nodo sin padre es un planeta alrededor de Alma; Juan va arriba. */
function orgSistema_(T, PV, A) {
  var ahora = Date.now(), hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd');
  var esHoy = function (ms) { return ms && Utilities.formatDate(new Date(ms), CFG.TZ, 'yyyy-MM-dd') === hoy; };
  var nodos = [], tareas = [], N = {}, hechas = 0;
  function nodo(o) { if (N[o.k]) return N[o.k]; o.padre = o.padre || ''; nodos.push(o); N[o.k] = o; return o; }
  function tarea(o) { o.desde = o.desde || ahora; tareas.push(o); return o; }

  nodo({ k: 'juan', n: 'Juan', tipo: 'persona', c: '#E8ECF9', pr: 'Lo que pide Juan y lo que espera su sí' });
  nodo({ k: 'cuatro', n: 'Los 4', tipo: 'cuatro', c: '#9EABD9', ico: 'cuatro', pr: 'Los 4 Fantásticos' });
  EQS_.forEach(function (x) { nodo({ k: x.k, n: x.n, tipo: 'area', c: ORG_AREA_COLOR_[x.k] || '#BCC6E8', ico: ORG_AREA_ICO_[x.k] || 'vuelta', pr: 'Equipo de agentes › ' + x.n }); });
  nodo({ k: 'claudio', n: 'Claudio', tipo: 'claudio', c: '#FF9A3C', ico: 'codigo', pr: 'Desarrollo (Claudio)' });

  /* Los agentes: en un área con varios (Desarrollo, Mejora) cada uno es su planeta de abajo; en un área de uno solo, sus
     tareas se agrupan por quién las pidió (su horario o Juan). */
  var porArea = {}, AG = {};
  (A || []).forEach(function (a) { AG[a.id] = a; var k = eqAreaDe_(a.id); if (k) (porArea[k] = porArea[k] || []).push(a); });
  function lugarDe(agId, origen) {
    var k = eqAreaDe_(agId); if (!k) return 'claudio';
    var L = porArea[k] || [];
    if (L.length > 1) {
      if (L.filter(function (a) { return a.id === agId; })[0] && agId !== k) {
        var a = AG[agId]; return nodo({ k: 'ag:' + agId, padre: k, n: String(a.nombre || agId).replace(/^Desarrollo · /, ''), tipo: 'agente', c: N[k].c, ico: N[k].ico, pr: N[k].n + ' › ' + a.nombre, pausado: a.estado === 'pausado' }).k;
      }
      return k;
    }
    var g = origen === 'rutina' ? 'horario' : 'pedidos';
    return nodo({ k: 'g:' + k + ':' + g, padre: k, n: g === 'horario' ? 'Su horario' : 'Pedidos', tipo: 'grupo', c: N[k].c, ico: N[k].ico, pr: N[k].n + ' › ' + (g === 'horario' ? 'su horario' : 'lo que pidió Juan') }).k;
  }
  /* De dónde sale un destello que deja su área: el agente (área de varios) o el área (de uno solo). */
  function origenDe(agId) { var k = eqAreaDe_(agId); return !k ? 'claudio' : (porArea[k] || []).length > 1 ? lugarDe(agId, '') : k; }
  Object.keys(porArea).forEach(function (k) {
    var L = porArea[k]; if (N[k]) N[k].ags = L.map(function (a) { return a.id; });
    if (L.length > 1) L.forEach(function (a) { if (a.id !== k) lugarDe(a.id, ''); });
    if (L.every(function (a) { return a.estado === 'pausado'; })) N[k].pausado = true;
  });

  /* 1 · Las corridas de los agentes */
  (T || []).forEach(function (t) {
    var a = AG[t.agente] || { id: t.agente, nombre: t.agente }, ini = orgMs_(t.creado), fin = orgMs_(t.terminado);
    var sirve = t.estado === 'en_curso' ? ahora - ini < 7 * 86400000 : t.estado === 'error' ? ahora - (fin || ini) < 86400000 : t.estado === 'con Claudio' ? ahora - ini < 30 * 60000 : esHoy(fin || ini);
    if (!sirve) return;   // lo viejo no crea planetas vacíos
    var en = lugarDe(t.agente, t.origen), base = { id: 'agt:' + t.id, n: orgCorta_(t.pedido && t.pedido !== 'retro' ? t.pedido : 'Ronda de ' + a.nombre, 90), pidio: orgPidio_(t.origen, a), pr: N[en].pr, desde: ini };
    var viaje = t.origen === 'pedido' || t.origen === 'a mano' ? ['juan', 'alma', en] : /^agente:/.test(String(t.origen)) ? [origenDe(String(t.origen).slice(7)), en] : ['alma', en];
    if (t.estado === 'en_curso') {
      if (ahora - ini < ORG_HORAS_CAIDA_ * 3600000) tarea(Object.assign(base, { en: en, e: 'curso', viaje: viaje }));
      else if (ahora - ini < 7 * 86400000) tarea(Object.assign(base, { en: en, e: 'atorada', porque: 'Se cayó a la mitad: lleva ' + orgHace_(ini, ahora).replace('hace ', '') + ' «en curso» sin terminar.', destraba: 'Córrela otra vez con «Revisar ahora» en su tarjeta, aquí abajo.' }));
      return;
    }
    if (t.estado === 'error') {
      if (ahora - (fin || ini) < 86400000) tarea(Object.assign(base, { en: en, e: 'atorada', porque: 'Terminó con error: ' + orgCorta_(String(t.informe || '').replace(/^No se pudo[^:]*:\s*/, ''), 110), destraba: 'Mira su informe en su tarjeta y córrela otra vez.' }));
      return;
    }
    if (t.estado === 'con Claudio') {   // la entrega a Claudio se ve viajar; después la sigue su microproyecto
      if (ahora - ini < 30 * 60000) tarea(Object.assign(base, { en: 'claudio', e: 'curso', viaje: [origenDe(t.agente), 'claudio'], pr: 'Desarrollo (Claudio)' }));
      return;
    }
    if (esHoy(fin || ini)) { hechas++; tarea(Object.assign(base, { en: en, e: 'terminada', desde: fin || ini })); }
  });

  /* 2 · Lo que espera el sí de Juan: el destello viaja del área a Juan y lo orbita */
  (PV || []).forEach(function (p) {
    if (p.estado !== 'pendiente') return;
    var a = AG[p.agente] || { nombre: p.agente }, de = origenDe(p.agente), c = orgMs_(p.creado);
    var g = nodo({ k: 'juan:si', padre: 'juan', n: 'Esperan tu sí', tipo: 'grupo', c: '#E8ECF9', ico: 'si', pr: 'Juan › Esperan tu sí' }).k;
    var viejo = ahora - c > ORG_HORAS_SI_VIEJO_ * 3600000;
    tarea({ id: 'agp:' + p.id, en: g, e: viejo ? 'atorada' : 'pendiente', n: orgCorta_(p.titulo, 90), pidio: a.nombre + ' lo propone', pr: N[de].pr, desde: c, viaje: [de, g],
      porque: viejo ? 'Espera tu sí desde ' + orgHace_(c, ahora) + '.' : '', destraba: viejo ? 'Decide en «Esperan tu sí», aquí abajo (Sí o No).' : '' });
  });

  /* 3 · Presupuesto agotado: el agente no corre y no deja fila (agenteCorrer_); se ve como atorado */
  var mes = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM');
  (A || []).forEach(function (a) {
    var tope = Number(a.presupuesto_usd || 0), gasto = a.mes === mes ? Number(a.gasto_mes || 0) : 0;
    if (a.estado === 'pausado' || !(tope > 0) || gasto < tope) return;
    var en = lugarDe(a.id, 'rutina');
    tarea({ id: 'pres:' + a.id, en: en, e: 'atorada', n: 'Su próxima revisión', pidio: orgPidio_('rutina', a), pr: N[en].pr,
      porque: 'Se acabó su presupuesto del mes: usó US$' + gasto.toFixed(2) + ' de ' + tope + '.', destraba: 'Súbele el presupuesto en la hoja de agentes o espera al mes que viene.' });
  });

  /* 4 · Los 4 Fantásticos: siempre su planeta con sus 4 destellos, uno por agente (Juan, 12-dic-2026); cada rol es un
     planeta de abajo. Libres, siguen orbitando y se tranquilizan; entonces el planeta da pistas (CUATRO_PISTAS_). */
  var cuatro = { encendido: false, pistas: [] };
  try {
    var e4 = cuatroLeer_(CUATRO_PROP_);
    cuatro.encendido = cuatroEncendido_(e4, ahora);
    cuatro.pistas = (typeof CUATRO_PISTAS_ !== 'undefined' ? CUATRO_PISTAS_ : []).map(function (p) { return p.t; });
    CUATRO_ROLES_.forEach(function (r) {
      var a = e4.agentes[r.rol] || {}, pasos = (typeof CUATRO_L_PASOS_ !== 'undefined' && CUATRO_L_PASOS_[r.rol]) || [];
      var k = nodo({ k: 'c4:' + r.rol, padre: 'cuatro', n: r.nombre, tipo: 'rol', c: 'cuatro-' + r.color, ico: 'punto', pr: 'Los 4 Fantásticos › ' + r.nombre, pasos: pasos.slice(0, 3).map(function (x) { return orgCorta_(x, 150); }) }).k;
      var ped = a.pedido ? cuatroPedido_(e4, a.pedido) : null, n = orgCorta_(a.paso || a.objetivo || (ped && ped.objetivo) || '', 90);
      var base = { id: 'c4:' + r.rol, en: k, n: n || r.nombre + ' descansa', pidio: a.pedido ? 'Juan, por Alma' : '', pr: N[k].pr, desde: Number(a.desde) || ahora, c: 'cuatro-' + r.color };
      if (a.pedido) base.viaje = ['juan', 'alma', k];
      if (a.estado === 'trabajando') tarea(Object.assign(base, { e: 'curso' }));
      else if (a.estado === 'durmiendo') tarea(Object.assign(base, { e: 'pendiente', porque: 'Espera ' + ({ pagina: 'una página', aprobacion: 'tu aprobación', pago: 'que apruebes un pago', persona: 'a una persona', agente: 'a otro agente' }[a.espera && a.espera.que] || 'su turno') + '.' }));
      else if (a.estado === 'trabado') tarea(Object.assign(base, { e: 'atorada', porque: orgCorta_(a.nota || 'Se trabó: lleva rato sin un paso nuevo.', 140), destraba: 'Ábrelo en Los 4 Fantásticos (Ajustes) y dile cómo seguir, o apágalos.' }));
      else {   // libre (o terminó): sigue en su órbita, tranquilo
        if (a.estado === 'terminado' && esHoy(Number(a.ultimo) || 0)) hechas++;
        delete base.viaje; tarea(Object.assign(base, { e: 'libre', n: r.nombre + ' descansa', porque: cuatro.encendido ? 'Encendido: espera un pedido.' : 'Apagados: se encienden en Ajustes › Los 4 Fantásticos.' }));
      }
    });
  } catch (x) { console.error('orgSistema_ los 4: ' + x); }

  /* 5 · Claudio: el registro de proyectos (sus microproyectos y los de las sesiones) por Proyecto › Subproyecto */
  try {
    var desde = ahora - ORG_DIAS_PROYECTOS_ * 86400000;
    microFilasTodas_().filter(function (m) { return (Number(m.actualizado) || 0) >= desde && m.estado !== MICRO_ESTADOS_.cerrado; }).map(regVista_).forEach(function (p) {
      if (p.estado === 'cerrado' || (p.estado === 'unido' && !esHoy(p.actualizado))) return;
      var pro = orgCorta_(p.proyecto || 'Sin proyecto', 40), sub = orgCorta_(p.subproyecto || '', 40);
      var kp = nodo({ k: 'p:' + pro, padre: 'claudio', n: pro, tipo: 'proyecto', c: '#FF9A3C', pr: pro }).k;
      var en = sub ? nodo({ k: 's:' + pro + '›' + sub, padre: kp, n: sub, tipo: 'proyecto', c: '#FFB25E', pr: pro + ' › ' + sub }).k : kp;
      var base = { id: 'mp:' + p.id, n: orgCorta_(p.nombre, 90), pidio: p.origen === 'sesion_claude_code' ? 'una sesión de Claude Code' : 'Juan, a Claudio', pr: N[en].pr, desde: p.actualizado || ahora };
      if (p.estado === 'unido') { hechas++; tarea(Object.assign(base, { en: en, e: 'terminada' })); return; }
      if (p.estado === 'espera a Juan' || p.estado === 'por probar') {
        var pruebe = p.estado === 'por probar', g = nodo({ k: pruebe ? 'juan:probar' : 'juan:claudio', padre: 'juan', n: pruebe ? 'Por probar' : 'Claudio pregunta', tipo: 'grupo', c: '#E8ECF9', ico: pruebe ? 'probar' : 'pregunta', pr: 'Juan › ' + (pruebe ? 'por probar' : 'Claudio pregunta') }).k;
        var viejo = ahora - base.desde > ORG_HORAS_SI_VIEJO_ * 3600000;
        tarea(Object.assign(base, { en: g, e: viejo ? 'atorada' : 'pendiente', viaje: [en, g], porque: viejo ? (pruebe ? 'Espera que lo pruebes desde ' : 'Claudio espera tu respuesta desde ') + orgHace_(base.desde, ahora) + '.' : orgCorta_(p.que_falta, 120), destraba: viejo ? (pruebe ? 'Pruébalo en el Centro de mando › Pruebas.' : 'Contéstale en el Centro de mando.') : '' }));
        return;
      }
      if (p.estado === 'bloqueado') { tarea(Object.assign(base, { en: en, e: 'atorada', porque: orgCorta_(p.que_falta || 'Se bloqueó.', 140), destraba: 'Míralo en el Centro de mando.' })); return; }
      if (p.estado === 'en trabajo') { tarea(Object.assign(base, { en: en, e: 'curso', viaje: ['alma', 'claudio', en] })); return; }
      tarea(Object.assign(base, { en: en, e: 'pendiente', porque: { 'listo': 'Listo: falta unirlo y publicarlo.', 'espera a Claudio': 'Espera a Claudio.', 'espera externa': 'Espera algo de afuera.', 'en pausa': 'En pausa.' }[p.estado] || orgCorta_(p.que_falta, 120) }));
    });
  } catch (x2) { console.error('orgSistema_ proyectos: ' + x2); }

  return { ts: new Date(ahora).toISOString(), nodos: nodos, tareas: tareas, hechas_hoy: hechas, cuatro: cuatro };
}
/* Para agTablero_: nunca tumba Tu equipo (sin sistema, la página muestra las tarjetas como siempre). */
function orgSistemaSeguro_(T, PV, A) {
  try { return orgSistema_(T, PV, A); } catch (e) { console.error('orgSistema_: ' + e); return null; }
}
