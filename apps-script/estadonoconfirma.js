/* Una pregunta de estado no es un «sí» (guardia 25-nov-2026, microproyecto «Guardia: Alma dijo Listo», parte 2).
   Pasó: Alma dejó un borrador para un huésped y preguntó «¿Lo mando ahora?». Juan no contestó; tocó la notificación del
   borrador y la app mandó sola «¿Qué pasó con «…»? Cuéntame qué se hizo y en qué estado quedó.» (NotifPush.swift). El agente
   lo leyó como un sí, llamó a enviar_a_huesped y el mensaje le salió al huésped («Listo, le llegó»).
   Ahora, en un turno que es una pregunta de estado (la nota PREGUNTA DE ESTADO o TOCÓ EL ANILLO de orbita.js, el texto que
   arma la notificación o «¿cómo va X?» sin nada que hacer), ninguna herramienta que manda algo a otra persona sale y ningún
   «confirmado» vale: vuelve el borrador que espera y la nota para contar el estado y preguntar otra vez «¿Lo envío?».
   agEjecutar_ (agente.js) lo revisa antes de cada herramienta. Prueba con dobles: .github/prometer.js (parte 5). */
var ESTADO_ENVIOS_ = ['enviar_a_huesped', 'escribir_a_equipo', 'responder_correo', 'enviar_correo', 'mensaje_personal', 'enviar_archivo', 'programar_mensaje', 'encargar_conversacion', 'preparar_uber'];
/* El texto que arma la app al tocar una notificación o un anillo (NotifPush.pregunta y SANav.chat de orbita). */
var ESTADO_NOTIF_RE_ = /cu[eé]ntame qu[eé] se hizo y en qu[eé] estado qued[oó]/i;
var ESTADO_NOTA_RE_ = /(^|\n)(PREGUNTA DE ESTADO|TOCÓ EL ANILLO)\b/;

/* ¿El turno en curso (AGENTE_TEXTO_, con la nota que le puso opProcesar_) es solo una pregunta de estado? */
function estadoTurnoEs_(adm) {
  var t = String(typeof AGENTE_TEXTO_ === 'undefined' ? '' : AGENTE_TEXTO_ || ''); if (!t.trim()) return false;
  if (ESTADO_NOTA_RE_.test(t) || ESTADO_NOTIF_RE_.test(t)) return true;
  /* Sin nota (la voz, otro camino): lo que escribió va en el último párrafo, después de las notas. */
  var crudo = t.split(/\n\s*\n/).pop();
  try { return typeof orbitaEstadoPregunta_ === 'function' && !!orbitaEstadoPregunta_(adm, crudo, { sinBuscar: true }); } catch (e) { return false; }
}

/* Antes de cada herramienta (agEjecutar_): null si sigue normal; si no, lo que devuelve en su lugar (no sale nada). */
function estadoFrenoEnvio_(adm, nombre, inp, ctx) {
  inp = inp || {};
  var envia = ESTADO_ENVIOS_.indexOf(nombre) >= 0;
  if (!envia && inp.confirmado !== true) return null;
  if (envia && inp.borrador === true && inp.confirmado !== true) return null;   // guardar un borrador no manda nada
  if (!estadoTurnoEs_(adm)) return null;
  var b = null;
  try {
    var pr = typeof reservaBorradorPendiente_ === 'function' ? reservaBorradorPendiente_(adm) : null;
    var pe = typeof equipoBorradorPendiente_ === 'function' ? equipoBorradorPendiente_(adm) : null;
    if (nombre === 'escribir_a_equipo' && pe) b = { para: (pe.destinos || []).map(function (c) { return c.nombre; }).join(' y '), texto: pe.texto };
    else if (pr) b = { para: pr.huesped, propiedad: pr.propiedad, codigo: pr.codigo, texto: pr.texto };
    else if (pe) b = { para: (pe.destinos || []).map(function (c) { return c.nombre; }).join(' y '), texto: pe.texto };
  } catch (e) { console.error('estadoFrenoEnvio_: ' + e); }
  if (b && ctx) ctx.borrador = { para: b.para, texto: b.texto };   // «Listo» sobre esto → «Todavía no salió» (prometer.js)
  var out = { ok: true, falta_confirmar: true, no_salio: true,
    nota: 'NO SALIÓ NADA: el mensaje de Juan es una pregunta de estado (o el texto automático de una notificación), no un sí. ' +
      (b ? 'Cuéntale que el borrador para ' + (b.para || 'esa persona') + ' sigue sin salir, muéstraselo tal cual' : 'Cuéntale en qué estado está con tus herramientas de leer') +
      ' y pregúntale «¿Lo envío?». Solo sale con su sí en un mensaje nuevo. No digas «listo», «enviado» ni «le llegó».' };
  if (b) out.borrador = b;
  return out;
}
