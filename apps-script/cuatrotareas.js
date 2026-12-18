/* Tareas anteriores de Los 4 (Juan, 17-dic-2026: «en esa pantalla… una opción, un botón o una sección que nos lleve para
   ver el resultado de tareas previas. Si pusimos a ejecutar un trámite, ahí me debería aparecer cómo se ejecutó, qué
   pasó, si se quedó parado»). Lo pinta la Pregunta de Los 4 de la app (alma-app PreguntaLos4Vista, Los4ToqueReglas.tareas)
   con { action: 'cuatro', tareas: 1 } (cuatroApi_). No hay almacén nuevo: los pedidos de Los 4 (estado de cuatro.js, los
   últimos CUATRO_PEDIDOS_MAX_) y sus informes (hoja ALMA_CUATRO_INFORMES). Solo el principal (cuatroApi_ lo revisa).
   Cada tarea: qué se pidió, en qué quedó (terminada · trabajando · esperando a Juan · parada · falló), qué pasó paso a paso
   en simple y, si está parada, por qué y qué necesita. Glosario: «Tareas anteriores». */
var CUATRO_T_PASOS_ = 8, CUATRO_T_TEXTO_ = 140;
var CUATRO_T_QUEDO_ = { terminada: 'Terminada', trabajando: 'Trabajando', espera: 'Te espera', parada: 'Parada', fallo: 'Falló' };
var CUATRO_T_ESPERA_ = { aprobacion: 'tu sí', pago: 'tu sí para pagar', persona: 'algo de ti' };

function cuatroTareaNombre_(rol) { return (typeof cuatroRol_ === 'function' && cuatroRol_(rol) || { nombre: rol || 'Los 4' }).nombre; }

/* e: el estado de Los 4; infs: los informes (de la hoja, el más nuevo primero); → [tarea], la más nueva primero. */
function cuatroTareas_(e, ahora, infs) {
  infs = infs || [];
  var ag = e && e.agentes || {};
  return ((e && e.pedidos) || []).slice().reverse().map(function (p) {
    var mios = infs.filter(function (i) { return i.pedido === p.id; }).reverse();   // del más viejo al más nuevo
    var suyos = Object.keys(ag).map(function (k) { return ag[k]; }).filter(function (a) { return a && a.pedido === p.id; });
    var esperan = suyos.filter(function (a) { return typeof cuatroEsperaJuan_ === 'function' && cuatroEsperaJuan_(a); });
    var trabado = suyos.filter(function (a) { return a.estado === 'trabado' && esperan.indexOf(a) < 0; })[0];
    var motivo = (mios.filter(function (i) { return i.motivo && i.tipo !== 'terminado'; }).pop() || {}).motivo || '';
    var quedo, porque = '', necesita = '', accion = '';
    if (p.estado === 'hecho') quedo = 'terminada';
    else if (p.estado === 'en_curso' && esperan.length) {
      quedo = 'espera'; var w = esperan[0].espera || {};
      porque = cuatroTareaNombre_(esperan[0].rol) + ' espera ' + (CUATRO_T_ESPERA_[w.que] || 'algo de ti') + (w.ref ? ': ' + cuatroCorta_(w.ref, 80) : '') + '.';
      necesita = 'Tu respuesta en sus pestañas.'; accion = 'responder';
    } else if (p.estado === 'en_curso' && trabado) {
      quedo = 'parada'; porque = cuatroTareaNombre_(trabado.rol) + ' se trabó' + (trabado.nota ? ': ' + cuatroCorta_(trabado.nota, 100) : '.');
      necesita = 'Míralo en sus pestañas o pídela otra vez.'; accion = 'responder';
    } else if (p.estado === 'en_curso') quedo = 'trabajando';
    else if (p.estado === 'pendiente') {   // apagados a medias: retoma al encender, desde donde iba
      /* Decisión 104 (docs/decisiones/104-los-4-no-se-apagan-con-trabajo.md) */
      quedo = 'espera'; porque = 'Están apagados: quedó pendiente' + (p.pend && p.pend.hecho ? ' (ya tenían: ' + cuatroCorta_(p.pend.hecho, 100) + ')' : '') + '.';
      necesita = 'Toca Encender y retoman donde iban.'; accion = '';
    }
    else if (p.estado === 'trabado') {
      quedo = 'fallo'; porque = 'Se trabaron: ' + (motivo || 'no pudieron seguir') + '.';
      necesita = 'Dime cómo seguir o pídela de otra forma.'; accion = 'otra_vez';
    } else {
      quedo = 'parada';
      porque = p.estado === 'tope' ? 'Llegó a su tope de gasto' + (motivo ? ': ' + motivo : '') + '.' : p.estado === 'apagado' ? 'Se apagaron antes de terminar.' : p.estado === 'cancelado' ? 'La cancelaste.' : (motivo || 'Se detuvo antes de terminar.');
      necesita = p.estado === 'tope' ? 'Sube el tope en Ajustes › Los 4 Fantásticos o pídela otra vez.' : 'Pídela otra vez para que sigan.';
      accion = 'otra_vez';
    }
    var pasos = [];
    if (p.plan && p.plan.texto) pasos.push({ t: 'Plan: ' + cuatroCorta_(p.plan.texto, CUATRO_T_TEXTO_), ok: true });
    mios.forEach(function (i) {
      var n = cuatroTareaNombre_(i.rol);
      if (i.tipo === 'terminado' && String(i.hecho || '').trim()) pasos.push({ t: n + ': ' + cuatroCorta_(i.hecho, CUATRO_T_TEXTO_), ok: true, rol: i.rol });
      else if (i.tipo === 'mensaje') pasos.push({ t: n + ' dejó un mensaje para ' + cuatroCorta_(i.a, 40) + ' (propuesta, sin enviar)', ok: true, rol: i.rol });
      else if (i.tipo !== 'terminado') pasos.push({ t: n + ' se detuvo: ' + cuatroCorta_(i.motivo || i.pendiente || i.tipo, CUATRO_T_TEXTO_), ok: false, rol: i.rol });
    });
    (p.plan && p.plan.partes || []).forEach(function (x) {
      if (x.estado === 'libre' || x.estado === 'tomada') pasos.push({ t: (x.estado === 'tomada' ? 'Ahora, ' : 'Falta, ') + cuatroTareaNombre_(x.rol) + ': ' + cuatroCorta_(x.objetivo, CUATRO_T_TEXTO_), ok: x.estado === 'tomada', rol: x.rol, falta: x.estado === 'libre' });
    });
    if (!pasos.length) pasos.push({ t: quedo === 'trabajando' ? 'El Coordinador está pensando el plan.' : 'No dejó pasos anotados.', ok: quedo !== 'fallo' });
    return { id: p.id, que: cuatroCorta_(p.objetivo, CUATRO_T_TEXTO_ * 2), creado: Number(p.creado) || 0, quedo: quedo, quedo_texto: CUATRO_T_QUEDO_[quedo],
      pasos: pasos.slice(-CUATRO_T_PASOS_), porque: porque, necesita: necesita, accion: accion, gasto_usd: cuatroUsd_(p.gasto),
      cancelable: p.estado === 'en_curso' || p.estado === 'pendiente' };   // «Cancelar» siempre a la vista mientras corre (cuatroCancelarPedido_)
  });
}
