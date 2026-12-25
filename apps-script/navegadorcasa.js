/* ═══ EL NAVEGADOR DE LA CASA: Magnitude en la Mac, usado desde la app de Alma ═════════════════════════════════════════════
   Proyecto «Modelo Alma › Cerebro en casa» (Juan, 25-dic-2026: la computadora de la casa será una Mac). Un navegador que mira
   con visión (Magnitude, Apache 2.0) corre en la Mac de IA local, con un modelo abierto que ve (Ollama, en 127.0.0.1): no paga
   por uso. Juan lo pide escribiendo en el chat de Alma (en la app o en el Hub) y la respuesta vuelve ahí mismo.
   Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md)

   El camino: herramienta navegar_en_casa (agente.js, ncHerr_) → una tarea «navegar» en la cola del Puente de escritorio (escritorio.js,
   Decisión 085) → el puente de la Mac la toma, corre Magnitude (instalar/mac-ia-local/navegador) y la entrega → ncCerrar_
   la escribe en el chat donde se pidió, marcada como datos de la web (bparGuardado_, la envoltura de siempre).

   Reglas que este archivo no deja romper:
   · Solo el administrador principal, por escrito, en su chat con Alma (la app o el Hub).
   · Solo mira: lo que envía, paga, borra o compra no entra (escRevisar_), y en la Mac el navegador además solo deja salir
     pedidos GET o HEAD a internet público (nada a la red de la casa), con un perfil nuevo en cada tarea (sin sesiones).
   · Apagado de fábrica: aparece solo con la cola encendida (ESCRITORIO_ENCENDIDO = 1) y una Mac con el pack 91 (su puente
     manda la versión con «n») que preguntó en los últimos 2 minutos: nadie espera a una Mac dormida ni sin el navegador.
     Sin un interruptor aparte: el pack 91 es el sí de instalarlo y ESCRITORIO_ENCENDIDO = 0 lo apaga con la cola.
   · Lo que vuelve ya pasó por escTachar_ (secretosTexto_: llaves, tarjetas y códigos tachados) y se corta a 3000 letras.
   El Hub está en su tope de 5 MB (.github/tamano-apps-script.js): por eso los textos son cortos y lo que no termina a tiempo
   no tiene un aviso aparte (la herramienta le dice a Alma que avise que a los 10 min sin respuesta la Mac no pudo). */

/* ¿La herramienta aparece en este turno? La cola encendida y una Mac con el navegador que preguntó hace menos de 2 min (su latido). */
function ncListo_() {
  var lat = null; try { lat = JSON.parse(CacheService.getScriptCache().get(ESC_LATIDO_CACHE_) || 'null'); } catch (e) {}
  return escEncendido_() && !!lat && /n/.test(lat.version) && Date.now() - lat.t < 12e4;
}

/* Dónde empieza: una dirección https que la regla única de sitios (sitioSeguro_, Decisión 097) no marca. Sin dirección, un buscador.
   → la dirección, o '' si no se abre. */
function ncUrl_(u) {
  return !u ? 'https://duckduckgo.com/' : /^https:\/\//.test(u) && u.length < 500 && !cuatroSecreto_(u) && sitioSeguro_(u).nivel !== 'no_seguro' ? u : '';   // ni llaves ni códigos escondidos en la dirección
}

/* La herramienta de Alma (agente.js): solo el principal y solo en su chat con Alma (canal «hub»: la app y el Hub). Ni la voz, ni
   WhatsApp, ni un issue público (PARA_ALMA_CANAL_): la respuesta vuelve a ese chat. */
function ncHerr_(adm, inp, canal) {
  if (!adm.principal || canal !== 'hub' || !ncListo_()) return { error: 'La Mac no está lista.' };
  var r = escPedir_({ texto: inp.tarea, modo: 'navegar', url: inp.sitio }, adm.nombre, false, adm.email);
  return r.ok ? { ok: true, resultado: 'Contesto aquí al terminar; si en 10 min no llega, la Mac no pudo.' } : r;
}

/* Escribe lo que vio la Mac en el chat de quien lo pidió, marcado como datos de la web. t: la tarea entregada; t.para: su correo. */
function ncCerrar_(t) {
  var adm = adminsOp_().filter(function (a) { return a.email === t.para; })[0];
  if (adm) opGuardar_(adm, 'alma', 'hub', bparGuardado_(t.ok ? 'Esto vio la Mac:\n\n' + t.salida : 'La Mac no pudo:\n\n' + t.resumen));
}
