/* ═══ LOS PASOS DE CADA TRÁMITE, CON SU ESTADO (Juan, 18-dic-2026) ═══════════════════════════════════════════════════
   «El usuario pide el trámite y puede ver el proceso. Luego Alma lo lleva a la pantalla donde el usuario tiene que hacer
   la acción; esa pantalla se puede minimizar, la puede cerrar y seguir trabajando en otra cosa, y se le avisa cuando le
   toque. Si la app está cerrada, avisarle por la isla.» Y: «poder fijar el estado de un trámite que inicié para que se
   quede fijo en la isla».
   · Al tocar «Empezar» (cuatroPaginaPedir_, cuatrolanzar.js) el trámite guarda sus pasos ya validados (tramitePasos_, con
     los previos primero) en su propia propiedad (TRAMITEP_<pedido>): el estado de Los 4 no crece.
   · tramiteVista_ es la ÚNICA que decide el estado de cada paso, solo con el trámite, su pedido de Los 4 y los agentes:
       los4     · Los 4 lo trabajan o viene después.
       te_toca  · le toca a Juan: un agente de ese pedido lo espera (su sí, su pago, la pantalla que le toca) o Los 4 ya
                  dejaron listo un paso que es suyo (entrar, pagar, firmar, la cita). Lleva el sitio y el porqué.
       listo    · Juan dijo «Ya lo hice», o Los 4 terminaron ese paso.
       atorado  · su parte se trabó, o el pedido se cerró sin terminar (trabado, apagado, tope).
     Un paso previo (Decisión 124) sigue a su propia parte del plan; los demás van en orden.
   · tramitesRevisar_ (en cada tic de Los 4 y al pedir la lista) guarda cuándo se movió cada trámite y, cuando aparece un
     «te toca» nuevo (también «Abre Alma» cuando ninguna app está abierta: toca «app», Decisión 180), deja UN aviso «tramite_te_toca» con sus respuestas rápidas (Abrir · Más tarde · Ya lo hice): con la
     app abierta sale en la isla y con la app cerrada en el push con isla «accion» (Decisión 117). «Ya lo hice» pasa por
     tramiteYaLoHice_ (mensajeResponder_, mensajes.js).
   · El avance va a la isla como cualquier solicitud (progreso.js): cada trámite es un pedido «tr:<pedido>» de
     progreso_lista, su etapa la dice progresoEtapa_ con el trámite y se FIJA con el mismo botón (progreso_fijar); fijo, se
     queda en la isla del Hub y en la Actividad en vivo de la app, y cambia a «Te toca a ti» cuando le toca a Juan.
   Nada aquí paga, envía, firma ni guarda claves: solo lee el estado y lo cuenta.
   Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
var TRAMITE_PROP_ = 'TRAMITEP_', TRAMITE_GUARDA_DIAS_ = 14, TRAMITE_LISTA_MAX_ = 6, TRAMITE_TEXTO_MAX_ = 110;
var TRAMITE_ESTADOS_ = ['los4', 'te_toca', 'listo', 'atorado'];
/* «Abrir» nunca va vacío: el sitio del paso; si no tiene, el que abrió el Navegador de ese pedido (ped.sitio,
   cuatroTramitePagina_); si tampoco, Los 4, donde está la pestaña del Navegador. Decisión 124 */
var TRAMITE_ABRIR_LOS4_ = 'https://hub.spacioam.com/alma/los4.html';
var TRAMITE_TOCA_TEXTO_ = { login: 'Entra con tu cuenta', pago: 'Paga tú: Los 4 nunca pagan', firma: 'Firma tú', cita: 'Ve en persona' };
/* Un paso atorado siempre dice por qué (la línea del trámite lo pinta en rojo con su motivo). Decisión 124 */
var TRAMITE_ATORADO_TEXTO_ = 'Se detuvo: Los 4 lo retoman';

/* ── Lo puro ── */

/* El trámite como se guarda: solo lo que hace falta para la vista. */
function tramiteCompacto_(tr) {
  tr = tr || {};
  return { id: String(tr.id || ''), que: String(tr.que || '').slice(0, 280), creado: Number(tr.creado) || Date.now(),
    hechos: tr.hechos && typeof tr.hechos === 'object' ? tr.hechos : {}, avisado: tr.avisado && typeof tr.avisado === 'object' ? tr.avisado : {},
    firma: String(tr.firma || ''), mov: Number(tr.mov) || Number(tr.creado) || 0,
    pasos: (tr.pasos || []).slice(0, 10).map(function (p) {
      var x = { t: String(p.t || '').slice(0, TRAMITE_TEXTO_MAX_), sitio: String(p.sitio || '').slice(0, 80), toca: String(p.toca || '') };
      if (p.previo) x.previo = true;
      if (p.nivel) x.nivel = String(p.nivel);
      return x;
    }) };
}
/* LA FUNCIÓN ÚNICA. tr: el trámite guardado; ped: su pedido de Los 4 (o null si ya no está); ag: los agentes de Los 4.
   → { id, pedido, que, pasos: [{ i, t, sitio, toca, previo, estado, rol, ag, porque }]
   (rol: el de Los 4 que hace el paso, tramitePasoRol_; ag: el del agente que lo espera, o ''), estado, ahora, hechos, total, te_toca } */
function tramiteVista_(tr, ped, ag) {
  tr = tr || {}; ag = ag || {};
  var hechos = tr.hechos || {}, pid = String(tr.id || '');
  var partes = (ped && ped.plan && ped.plan.partes) || [], antes = (ped && ped.plan_antes && ped.plan_antes.partes) || [];
  var est = ped ? String(ped.estado || 'en_curso') : 'hecho';   // un pedido que ya no está, terminó hace rato
  var termino = est === 'hecho', atoradoPed = !termino && est !== 'en_curso' && est !== 'pendiente';
  var agentes = Object.keys(ag).map(function (k) { return ag[k]; }).filter(function (a) { return a && a.pedido === pid; });
  var espera = function (a) { return (a.estado === 'durmiendo' || a.estado === 'trabado') && a.espera && ['aprobacion', 'pago', 'persona'].indexOf(a.espera.que) >= 0; };
  var porque = function (a) { return String((a.espera && a.espera.pago && ('Aprobar pago: ' + a.espera.pago.que)) || (a.espera && a.espera.aviso) || a.nota || a.paso || '').replace(/\s+/g, ' ').trim().slice(0, 140); };
  var pasos = (tr.pasos || []).map(function (p, i) { return { i: i, t: p.t, sitio: p.sitio || '', toca: p.toca || '', previo: !!p.previo, nivel: p.nivel || '', estado: 'los4', rol: '', ag: '', porque: '' }; });
  /* 1 · los previos: cada uno sigue a su parte del plan */
  pasos.forEach(function (p) {
    if (!p.previo) return;
    if (hechos[p.i]) { p.estado = 'listo'; return; }
    var pt = partes.filter(function (x) { return x.previo === p.i; })[0] || null;
    var a = pt ? agentes.filter(function (x) { return x.parte === pt.id; })[0] : null;
    var hecha = (pt && pt.estado === 'hecha') || antes.some(function (x) { return x.previo === p.i && x.estado === 'hecha'; });
    if (a && espera(a)) { p.estado = 'te_toca'; p.ag = a.rol; p.porque = porque(a); }
    else if (hecha) p.estado = p.toca ? 'te_toca' : 'listo';
    else if ((pt && pt.estado === 'trabada') || (a && a.estado === 'trabado') || atoradoPed) { p.estado = 'atorado'; if (a) p.porque = porque(a); }
  });
  var previosListos = pasos.every(function (p) { return !p.previo || p.estado === 'listo'; });
  /* 2 · los demás, en orden: lo de Los 4 hasta el siguiente paso de Juan */
  var main = pasos.filter(function (p) { return !p.previo; });
  var aMain = agentes.filter(function (a) { return espera(a) && !partes.some(function (x) { return x.id === a.parte && x.previo != null; }); })[0] || null;
  var cursor = main.filter(function (p) { return !hechos[p.i] && p.toca; })[0] || null;
  main.forEach(function (p) {
    if (hechos[p.i]) p.estado = 'listo';
    else if (termino && !p.toca && (!cursor || p.i < cursor.i)) p.estado = 'listo';
  });
  var pend = main.filter(function (p) { return p.estado !== 'listo'; });
  var toca = aMain ? (cursor || pend[0] || null) : (cursor && termino && previosListos ? cursor : null);
  if (toca) { toca.estado = 'te_toca'; if (aMain) { toca.ag = aMain.rol; toca.porque = porque(aMain); } }
  else {
    var trabado = agentes.filter(function (a) { return a.estado === 'trabado' && !espera(a) && !partes.some(function (x) { return x.id === a.parte && x.previo != null; }); })[0] || null;
    if (pend.length && (atoradoPed || trabado)) { pend[0].estado = 'atorado'; if (trabado) pend[0].porque = porque(trabado); }
  }
  pasos.forEach(function (p) {
    if (p.estado === 'te_toca' && !p.porque) p.porque = TRAMITE_TOCA_TEXTO_[p.toca] || 'Los 4 lo dejaron listo: falta lo tuyo';
    if (p.estado === 'atorado' && !p.porque) p.porque = TRAMITE_ATORADO_TEXTO_;
  });
  var tt = pasos.filter(function (p) { return p.estado === 'te_toca'; })[0] || null, at = pasos.filter(function (p) { return p.estado === 'atorado'; })[0] || null;
  /* El rol del agente que espera va en te_toca (y en la clave del aviso: tramiteAvisoToca_); los pasos llevan todos su rol de
     Los 4 para dibujar la línea del trámite. */
  var rolAg = tt ? tt.ag : '';
  /* Ninguna app de Alma abierta (sesSinAppEsperar_): lo que le toca a Juan es abrir Alma, no ir al sitio.
     Decisión 180 (docs/decisiones/180-sin-app-sigue-por-alma.md) */
  var sinApp = !!(tt && tt.ag && typeof sesSinAppEspera_ === 'function' && sesSinAppEspera_(ag[tt.ag]));
  pasos.forEach(function (p) { p.rol = tramitePasoRol_(p, ped); });
  var sigue = pasos.filter(function (p) { return p.estado === 'los4'; })[0] || null, listos = pasos.filter(function (p) { return p.estado === 'listo'; }).length;
  var estado = tt ? 'te_toca' : at ? 'atorado' : listos === pasos.length && pasos.length ? 'listo' : 'los4';
  var ahora = (tt || at || sigue || pasos[pasos.length - 1] || { i: 0 }).i;
  return { id: 'tr:' + pid, pedido: pid, que: String(tr.que || ''), pasos: pasos, estado: estado, ahora: ahora, hechos: listos, total: pasos.length,
    cancelado: est === 'cancelado',
    te_toca: tt ? { i: tt.i, t: tt.t, toca: sinApp ? 'app' : tt.toca, rol: rolAg, porque: tt.porque, app: sinApp, abrir: sinApp ? TRAMITE_ABRIR_LOS4_ : tt.sitio && tt.nivel !== 'no_seguro' ? 'https://' + tt.sitio : ped && ped.sitio ? 'https://' + ped.sitio : TRAMITE_ABRIR_LOS4_ } : null };
}
/* LA LÍNEA DEL TRÁMITE (Juan, 18-dic-2026, banco «Trámite en la isla»: la píldora A y, al tocarla, los pasos con el mismo
   estilo de la línea de Progreso, para ver dónde va y cuál se quedó atorado). Cada punto es el mini universo del de Los 4
   que hace ese paso: ÚNICA función que lo decide. Orden: el agente que lo espera (p.ag) · la parte del plan que lo hace
   (previo) · un paso en una página oficial (sitio) o que es de Juan (toca) → Navegador · un previo sin página → Buscador ·
   lo demás → Coordinador. Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
function tramitePasoRol_(p, ped) {
  p = p || {};
  var roles = ['coordinador', 'buscador', 'navegador', 'revisor'], ok = function (r) { return roles.indexOf(String(r || '')) >= 0; };
  if (ok(p.ag)) return p.ag;
  if (p.previo) {
    var pt = ((ped && ped.plan && ped.plan.partes) || []).filter(function (x) { return x && x.previo === p.i; })[0];
    if (pt && ok(pt.rol)) return pt.rol;
  }
  if (p.sitio || p.toca) return 'navegador';
  return p.previo ? 'buscador' : 'coordinador';
}
/* La firma de una vista (si cambió, el trámite se movió) y el aviso que toca: el «te toca» que todavía no se avisó. */
function tramiteFirma_(v) { return v.estado + ':' + v.ahora + ':' + v.hechos + ':' + v.pasos.map(function (p) { return p.estado.charAt(0); }).join(''); }
function tramiteAvisoToca_(tr, v) {
  if (!v || !v.te_toca || v.cancelado) return null;
  var k = v.te_toca.i + ':' + (v.te_toca.rol || 'j') + (v.te_toca.app ? ':app' : '');   // «Abre Alma» es otro aviso (Decisión 180)
  return (tr.avisado || {})[k] ? null : { clave: k, i: v.te_toca.i };
}

/* ── Lo de afuera: propiedades, Los 4 y el aviso ── */

/* El índice (TRAMITEP_IDX): los ids guardados, para no leer todas las propiedades del script en cada vuelta. */
function tramiteIndice_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(TRAMITE_PROP_ + 'IDX') || '[]') || []; } catch (e) { return []; } }
function tramiteGuardar_(tr) {
  var c = tramiteCompacto_(tr); if (!/^[\w-]{3,60}$/.test(c.id) || c.id === 'IDX') throw new Error('tramiteGuardar_: id');
  var p = PropertiesService.getScriptProperties(), idx = tramiteIndice_();
  p.setProperty(TRAMITE_PROP_ + c.id, JSON.stringify(c));
  if (idx.indexOf(c.id) < 0) { idx.push(c.id); p.setProperty(TRAMITE_PROP_ + 'IDX', JSON.stringify(idx.slice(-40))); }
  return c;
}
function tramiteCargar_(id) { try { var x = JSON.parse(PropertiesService.getScriptProperties().getProperty(TRAMITE_PROP_ + id) || 'null'); return x ? tramiteCompacto_(x) : null; } catch (e) { return null; } }
/* Los trámites guardados, los más nuevos primero; los de más de TRAMITE_GUARDA_DIAS_ días se borran. */
function tramitesTodos_() {
  var p = PropertiesService.getScriptProperties(), idx = tramiteIndice_(), lim = Date.now() - TRAMITE_GUARDA_DIAS_ * 86400000, out = [], quedan = [];
  idx.forEach(function (id) {
    var x = tramiteCargar_(id);
    if (!x || x.creado < lim) { p.deleteProperty(TRAMITE_PROP_ + id); return; }
    quedan.push(id); out.push(x);
  });
  if (quedan.length !== idx.length) p.setProperty(TRAMITE_PROP_ + 'IDX', JSON.stringify(quedan));
  return out.sort(function (a, b) { return b.creado - a.creado; }).slice(0, TRAMITE_LISTA_MAX_);
}
/* Revisa cada trámite contra Los 4: guarda cuándo se movió y deja el aviso de un «te toca» nuevo. → [vista + mov] */
function tramitesRevisar_() {
  var l = tramitesTodos_(); if (!l.length) return [];
  var v = cuatroCon_(CUATRO_PROP_, function () { return {}; }), e = v.estado, ahora = v.ahora, adm = null, out = [];
  l.forEach(function (tr) {
    var vista = tramiteVista_(tr, cuatroPedido_(e, tr.id), e.agentes);
    if (vista.cancelado) return;
    var f = tramiteFirma_(vista), cambio = f !== tr.firma, av = tramiteAvisoToca_(tr, vista);
    if (cambio) { tr.firma = f; tr.mov = ahora; }
    if (av) {
      if (!adm) adm = typeof agPrincipal_ === 'function' ? agPrincipal_() : null;
      var p = vista.pasos[av.i] || {};
      try {
        if (adm) avisoPoner_(adm, 'tramite_te_toca', { titulo: vista.que, paso: p.t, que: p.porque, app: !!vista.te_toca.app, sitio: vista.te_toca.abrir !== TRAMITE_ABRIR_LOS4_ ? vista.te_toca.abrir.replace(/^https:\/\//, '') : '' }, 'tr:' + tr.id + ':' + av.i, { nivel: 2, origen: 'los4' });
        tr.avisado[av.clave] = ahora; cambio = true;
      } catch (x) { console.error('tramite aviso: ' + x); }
    }
    if (cambio) { try { tramiteGuardar_(tr); } catch (x2) { console.error('tramiteGuardar_: ' + x2); } }
    vista.mov = tr.mov; out.push(vista);
  });
  return out;
}
/* «Ya lo hice» (la respuesta rápida de la isla o el botón de la app). Si un agente de ese pedido espera a Juan, sigue
   («Listo, sigue»); un paso de Juan del plan queda listo. → { ok, dice } */
function tramiteYaLoHice_(adm, pedido, i) {
  pedido = String(pedido || ''); i = Number(i);
  var tr = tramiteCargar_(pedido); if (!tr || !(i >= 0 && i < tr.pasos.length)) return { ok: false, error: 'Ese paso del trámite ya no está.' };
  var v = cuatroCon_(CUATRO_PROP_, function () { return {}; }), vista = tramiteVista_(tr, cuatroPedido_(v.estado, pedido), v.estado.agentes), p = vista.pasos[i];
  var dice = [];
  /* Esperaba una app de Alma abierta (Decisión 180): despierta y pide su página otra vez; el paso no queda hecho. */
  if (vista.te_toca && vista.te_toca.app && vista.te_toca.i === i) {
    var n = typeof sesSinAppDespertar_ === 'function' ? sesSinAppDespertar_(v.estado, { pedido: pedido }) : 0;
    return { ok: true, dice: n ? 'Listo: Los 4 siguen con la página en la app de Alma.' : 'Los 4 ya siguen solos.' };
  }
  if (p.ag && typeof cuatroListoJuan_ === 'function') { var r = cuatroListoJuan_(adm); if (r && r.dice) dice.push(r.dice); }
  if (!p.ag || (p.toca && !p.previo)) { tr.hechos[i] = Date.now(); tramiteGuardar_(tr); dice.push('Anoté «' + String(p.t).slice(0, 60) + '» como hecho.'); }
  return { ok: true, dice: dice.join(' ') };
}
/* Para cuatroApi_: { tramite_ya: { pedido, paso } } y { tramites: 1 } (la lista con sus pasos, para la pantalla de la app). */
function tramiteYaApi_(adm, b) { b = b || {}; return tramiteYaLoHice_(adm, String(b.pedido || '').replace(/^tr:/, ''), b.paso); }
/* El id de un aviso «tramite_te_toca» (tr:<pedido>:<paso>) → { pedido, paso } o null. */
function tramiteDeAviso_(id) { var m = /^tr:([\w-]{3,60}):(\d{1,2})$/.exec(String(id || '')); return m ? { pedido: m[1], paso: Number(m[2]) } : null; }
