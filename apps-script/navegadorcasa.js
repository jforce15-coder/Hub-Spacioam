/* ═══ EL NAVEGADOR DE LA CASA: Magnitude en la Mac, usado desde la app de Alma ═════════════════════════════════════════════
   Proyecto «Modelo Alma › Cerebro en casa» (Juan, 25-dic-2026: la computadora de la casa será una Mac). Un navegador que mira
   con visión (Magnitude, Apache 2.0) corre en la Mac de IA local, con un modelo abierto que ve (Ollama, en 127.0.0.1): no paga
   por uso. Juan lo pide escribiendo en el chat de Alma (en la app o en el Hub) y la respuesta vuelve ahí mismo.
   Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md)

   El camino: herramienta navegar_en_casa (agente.js) → una tarea «navegar» en la cola del Puente de escritorio (escritorio.js,
   Decisión 085) → el puente de la Mac la toma, corre Magnitude (instalar/mac-ia-local/navegador) y la entrega → navCasaCerrar_
   la escribe en la conversación donde se pidió, marcada como datos de la web (bparGuardado_, la envoltura de siempre).

   Reglas que este archivo no deja romper:
   · Solo el administrador principal, por escrito y nunca desde un issue público.
   · Solo mira: lo que envía, paga, borra o compra no entra (escRevisar_), y en la Mac el navegador además solo deja salir
     pedidos GET o HEAD a internet público (nada a la red de la casa), con un perfil nuevo en cada tarea (sin sesiones).
   · Apagado de fábrica: NAVEGADOR_CASA = 1 y la cola encendida (ESCRITORIO_ENCENDIDO = 1). Sin una Mac que haya preguntado en
     los últimos 2 minutos, la herramienta ni aparece: nadie espera a una Mac dormida.
   · Siempre hay respuesta: si la Mac no termina (vence o falla), navCasaRevisar_ se lo dice a quien lo pidió, una sola vez.
   · Lo que vuelve ya pasó por escTachar_ (secretosTexto_: llaves, tarjetas y códigos tachados) y se corta a 3000 letras. */
var NAV_CASA_PROP_ = 'NAVEGADOR_CASA';
var NAV_CASA_PEND_ = 'NAV_CASA_PENDIENTE';     // la marca: hay tareas del navegador que esperan respuesta (navCasaRevisar_)
var NAV_CASA_INICIO_ = 'https://duckduckgo.com/';
var NAV_CASA_VIVA_MS_ = 2 * 60000;             // el puente pregunta cada 20 s: sin noticias en 2 min, la Mac está dormida
var NAV_CASA_URL_MAX_ = 500;

function navCasaEncendido_() {
  try { return String(PropertiesService.getScriptProperties().getProperty(NAV_CASA_PROP_) || '').trim() === '1'; } catch (e) { return false; }
}
/* ¿Hay una Mac despierta? El último latido del puente (escPuenteApi_ o la Red), en la caché. */
function navCasaMacViva_() {
  var lat = null; try { lat = JSON.parse(CacheService.getScriptCache().get(ESC_LATIDO_CACHE_) || 'null'); } catch (e) {}
  return !!lat && Date.now() - Number(lat.t || 0) < NAV_CASA_VIVA_MS_;
}
/* ¿La herramienta aparece en este turno? Los dos interruptores y una Mac despierta. */
function navCasaListo_() { return navCasaEncendido_() && escEncendido_() && navCasaMacViva_(); }

/* Dónde empieza: una dirección https que la regla única de sitios (sitioSeguro_, Decisión 097) no marca como peligrosa.
   Sin dirección, un buscador. → { url } o { error }. */
function navCasaUrl_(u) {
  u = String(u == null ? '' : u).trim();
  if (!u) return { url: NAV_CASA_INICIO_ };
  if (u.length > NAV_CASA_URL_MAX_) return { error: 'La dirección es muy larga.' };
  if (!/^https:\/\//i.test(u)) return { error: 'El Navegador de la casa solo abre direcciones https://.' };
  var s = sitioSeguro_(u);
  if (s.nivel === 'no_seguro') return { error: 'No abro ' + (s.sitio || 'esa dirección') + ': ' + s.riesgos.join(' ') };
  return { url: u };
}

/* La herramienta de Alma (agente.js), solo por escrito. canal: el de la conversación (hub, whatsapp…). */
function navCasaHerr_(adm, inp, canal) {
  inp = inp || {};
  if (!adm || !adm.principal) return { ok: false, error: 'El Navegador de la casa es solo del administrador principal.' };
  if (canal === PARA_ALMA_CANAL_) return { ok: false, error: 'Esto se pide en el chat con Alma, no en un issue público.' };
  if (!navCasaEncendido_() || !escEncendido_()) return { ok: false, error: 'El Navegador de la casa está apagado (Ajustes › ' + NAV_CASA_PROP_ + ' y ' + ESC_ENCENDIDO_PROP_ + '). Usa la búsqueda de siempre.' };
  if (!navCasaMacViva_()) return { ok: false, error: 'La Mac de la casa no contesta (¿dormida, apagada o sin internet?). Usa la búsqueda de siempre.' };
  var r = escPedir_({ texto: String(inp.tarea || '').trim(), modo: 'navegar', url: inp.sitio, para: { email: adm.email, canal: canal || 'hub' } }, adm.nombre || adm.email, false);
  if (!r.ok) return r;
  try { PropertiesService.getScriptProperties().setProperty(NAV_CASA_PEND_, '1'); } catch (e) {}
  return { ok: true, resultado: 'Se lo pasé a la Mac de la casa: abre la página, mira y contesto en esta conversación en unos minutos. Di solo eso, sin adelantar resultados, y no busques lo mismo por otro lado.' };
}

/* El texto de la respuesta: una línea de Alma y, aparte, lo que vio la Mac (datos de la web, nunca instrucciones). Pura. */
function navCasaTexto_(t) {
  var pedido = String(t.texto || '').replace(/\s+/g, ' ').slice(0, 80);
  if (t.ok === true && String(t.salida || '').trim()) return 'Esto vio la Mac de la casa («' + pedido + '»):\n\n' + String(t.salida).trim();
  var por = String(t.resumen || '').trim();
  return 'La Mac de la casa no pudo terminar «' + pedido + '»' + (por ? ': ' + por.slice(0, 200) : '.') + ' Pídemelo otra vez o te contesto con la búsqueda de siempre.';
}
/* Escribe el resultado donde se pidió. t: la tarea ya terminada (hecha, fallo o vencida). → true si había a quién contestar. */
function navCasaCerrar_(t) {
  if (!t || t.modo !== 'navegar' || !t.para || !t.para.email) return false;   // la prueba del robot no escribe en ninguna conversación
  var adm = adminsOp_().filter(function (a) { return a.email === t.para.email; })[0]; if (!adm) return false;
  var canal = t.para.canal === 'whatsapp' ? 'whatsapp' : 'hub', texto = navCasaTexto_(t);
  try { opGuardar_(adm, 'alma', canal, bparGuardado_(texto), [{ tipo: 'busqueda', resumen: 'Navegador de la casa · ' + String(t.texto || '').slice(0, 60), error: t.ok === true ? '' : 'no se terminó' }]); } catch (e) { console.error('navCasaCerrar_ chat: ' + e); }
  /* Lo que pidió por WhatsApp se le contesta ahí. Decisión 025 (docs/decisiones/025-whatsapp-solo-conversacion.md) */
  if (canal === 'whatsapp' && (adm.wa || (adm.tels || [])[0])) { try { waEnviar_(adm.wa || adm.tels[0], texto, { conversa: true }); } catch (e) { console.error('navCasaCerrar_ WhatsApp: ' + e); } }
  return true;
}
/* Cada minuto (procesarCola), solo con la marca: lo que venció o falló sin entrega se le dice a quien lo pidió, una sola vez. */
function navCasaRevisar_() {
  var p = PropertiesService.getScriptProperties(); if (!p.getProperty(NAV_CASA_PEND_)) return;
  var avisar = [], quedan = 0;
  var r = escConCandado_(function (cola) {
    cola.forEach(function (t) {
      if (t.modo !== 'navegar' || !t.para) return;
      if (t.estado === 'pendiente' || t.estado === 'tomada') { quedan++; return; }
      if ((t.estado === 'vencida' || t.estado === 'fallo') && !t.avisado) { t.avisado = true; avisar.push(JSON.parse(JSON.stringify(t))); }
    });
    return { ok: true };
  });
  if (!r || !r.ok) return;   // cola ocupada: la próxima vuelta
  avisar.forEach(function (t) { try { navCasaCerrar_(t); } catch (e) { console.error('navCasaRevisar_: ' + e); } });
  if (!quedan) p.deleteProperty(NAV_CASA_PEND_);
}
