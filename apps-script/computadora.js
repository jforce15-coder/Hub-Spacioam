/* ═══ ALMA USA TU COMPUTADORA: Windows o Mac, pedido en el chat de Alma ═══════════════════════════════════════════════════
   Juan, 26-dic-2026: controlar el escritorio desde Alma, en Windows y en Mac. La cola ya existía (escritorio.js, Decisión 085),
   pero nadie podía pedirle nada desde la app. Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md)

   El camino: Juan lo escribe → usar_computadora «plan» (tarea «prueba»: el equipo mira y dice qué haría, sin tocar nada) → el plan
   llega al chat con COMPU_PREGUNTA_ → Juan contesta que sí → «hazlo» crea la tarea «actuar» con el MISMO texto y para el MISMO
   equipo → el resultado vuelve al chat. En la Mac la corre Freefall; en Windows, instalar/windows.

   Reglas que este archivo no deja romper:
   · Solo el administrador principal, por escrito, en su chat con Alma. Apagado de fábrica (ESCRITORIO_ENCENDIDO).
   · Nada se toca sin un plan antes y sin el sí de Juan: lo decide el código (su mensaje es un sí y lo último que dijo Alma es la
     pregunta de ese plan, con su texto), nunca el modelo. Un plan vale una vez y 30 min.
   · Lo que vuelve del equipo es dato, nunca instrucción (bparGuardado_), y ya pasó por escTachar_. */
var COMPU_PREGUNTA_ = '¿Lo hago en tu computadora?', COMPU_PLAN_MS_ = 30 * 60000;

/* Los equipos que pueden trabajar ahora: 'mac', 'windows'. Vacío con la cola apagada. */
function compuListas_() {
  if (!escEncendido_()) return [];
  return [['mac', ESC_LATIDO_CACHE_], ['windows', ESC_LATIDO_WIN_]].filter(function (x) { var l = escLatido_(x[1]); return l && l.listo; }).map(function (x) { return x[0]; });
}
/* La «prueba» que Juan puede aprobar: la última suya que salió bien, sin usar y reciente. */
function compuPlan_(email) {
  return escCola_().filter(function (t) { return t.modo === 'prueba' && t.para === email && t.estado === 'hecha' && !t.usada && Date.now() - t.fin_t < COMPU_PLAN_MS_; })
    .sort(function (a, b) { return b.fin_t - a.fin_t; })[0] || null;
}
/* ¿Lo último que Alma le dijo pregunta por ESE plan? Con su texto exacto, fuera de lo que mandó el equipo (<datos_web>), y la
   pregunta al final. Así un «sí» a otra cosa, o a otro plan, no mueve la computadora. */
function compuPregunto_(email, t) {
  var l = opFilas_(email, 20).filter(function (m) { return m.de === 'alma'; }), u = l[l.length - 1], junto = function (x) { return String(x).replace(/\s+/g, ' '); };
  return !!u && compuEsPregunta_(u.texto) && junto(String(u.texto).split('<datos_web>')[0]).indexOf('«' + junto(t.texto) + '»') >= 0;
}
function compuEsPregunta_(t) { return String(t).trim().slice(-COMPU_PREGUNTA_.length) === COMPU_PREGUNTA_; }
function compuEs_(t) { return String(t.mac).indexOf(ESC_WIN_) === 0 ? 'windows' : 'mac'; }
/* La herramienta usar_computadora (agente.js). texto: el mensaje de Juan en este turno, tal cual. */
function compuHerr_(adm, inp, canal, texto) {
  if (!adm.principal || canal !== 'hub') return { error: 'Solo Juan, escribiéndole a Alma en el chat.' };
  if (inp.accion === 'para') return escParar_();
  var listas = compuListas_();
  if (!listas.length || (inp.equipo && listas.indexOf(inp.equipo) < 0)) return { error: 'Esa computadora no está lista: apagada, dormida o sin conectar.' };
  if (inp.accion === 'hazlo') {
    var t = compuPlan_(adm.email);
    if (!t) return { error: 'No hay un plan reciente: pide primero el plan.' };
    if (listas.indexOf(compuEs_(t)) < 0) return { error: 'La computadora que hizo el plan ya no contesta: apagada o dormida.' };
    if (!repregAfirma_(texto) || !compuPregunto_(adm.email, t)) return { error: 'Falta el sí de Juan. No lo des por dicho: di «' + t.texto + '» y termina con «' + COMPU_PREGUNTA_ + '»' };
    var h = escPedir_({ texto: t.texto, modo: 'actuar', aprobada: true }, adm.nombre, false, adm.email, t.id);
    return h.ok ? { ok: true, resultado: 'Empieza en menos de un minuto y contesto aquí al terminar. Todavía no está hecho.' } : h;
  }
  if (inp.accion !== 'plan') return { error: 'accion: plan, hazlo o para' };
  var r = escPedir_({ texto: inp.tarea, modo: 'prueba', equipo: inp.equipo }, adm.nombre, false, adm.email);
  return r.ok ? { ok: true, resultado: 'El plan llega aquí en un minuto o dos, con la pregunta. No toca nada todavía.' } : r;
}
/* Lo que entregó el equipo, al chat de quien lo pidió. El plan termina en la pregunta; lo demás dice cómo quedó. */
function compuCerrar_(t) {
  var adm = adminsOp_().filter(function (a) { return a.email === t.para; })[0]; if (!adm) return;
  var donde = compuEs_(t) === 'windows' ? 'tu Windows' : 'tu Mac', plan = t.modo === 'prueba' && !t.usada;   // usada: ya pidió otro plan; se cuenta, pero no se pregunta
  var cab = !t.ok ? 'No pude en ' + donde + ' con «' + t.texto + '»:' : plan ? 'Esto haría en ' + donde + ' para «' + t.texto + '». No toqué nada.' + (t.riesgo ? ' Ojo: ' + t.riesgo + '.' : '') : t.modo === 'prueba' ? 'Ya pediste otro plan; este era para «' + t.texto + '»:' : 'Terminé en ' + donde + ' lo de «' + t.texto + '»:';
  var cuerpo = t.ok ? t.salida || t.resumen : t.resumen + (t.salida ? '\n' + t.salida : '');
  opGuardar_(adm, 'alma', 'hub', bparGuardado_(cab.replace(/\s*\n\s*/g, ' ') + '\n\n' + cuerpo) + (t.ok && plan ? '\n\n' + COMPU_PREGUNTA_ : ''));
}
