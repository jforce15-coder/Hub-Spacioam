/* ═══ PUENTE DE ESCRITORIO Decisión 085 (docs/decisiones/085-kit-mac-ia-local.md) ═══════════════════════════════════════════════════════
   La cola mínima entre Alma y la Mac de IA local. La Mac no abre puertos: su agente (alma-puente.py) le pregunta al Hub
   cada pocos segundos si hay una tarea, la corre con Freefall y devuelve el resultado.

   Quién hace qué:
   · Crear una tarea: solo el administrador principal (acción del Hub escritorioPedir, con su sesión verificada) o el robot
     de Claude (escritorio_pedir), que solo puede crear tareas «prueba» (Dry-run: Freefall piensa, no toca nada).
   · Tomar y entregar: solo la Mac, con su llave propia (ESCRITORIO_LLAVE, Ajustes › Llaves; la crea el pack 03 en el
     Llavero de la Mac). doPost { escritorioPuente: 1, llave, mac, op: tomar | entregar }. Nunca con la llave del robot.
   · Encender: ESCRITORIO_ENCENDIDO = 1 en Ajustes › Diagnóstico (de fábrica, apagada: la Mac todavía no existe).

   Reglas que la cola no deja romper:
   · Contraseñas, códigos, llaves y tarjetas nunca van en una tarea (cuatroSecreto_, la misma regla de Los 4).
   · Lo que envía, paga, borra o compra necesita el sí de Juan para ESE texto (aprobada: true desde su sesión), y ese sí
     vence a los 10 min. Además Freefall pide su propio sí en la Mac (60 s; sin respuesta es «no»).
   · Una tarea «actuar» nunca se repite sola: si la Mac no avisa, queda en «fallo» para revisar (nada se manda dos veces).
   · Dos Macs nunca toman la misma tarea (candado), y solo la Mac que la tomó puede entregarla.
   · Lo que vuelve de la Mac se corta a 3000 letras y pasa por secretosTexto_ (llaves, tarjetas y códigos tachados).
   · «navegar» es el Navegador de la casa (navegadorcasa.js): Magnitude en la Mac solo mira páginas públicas. Nunca lleva lo que
     envía, paga, borra o compra (ni con el sí de Juan) y su resultado vuelve a la conversación donde se pidió.
     Decisión 210 (docs/decisiones/210-navegador-de-la-casa.md)
   · Una computadora con Windows usa la misma cola con otra llave (ESCRITORIO_LLAVE_WIN): la llave dice qué es, no lo que ella diga.
     Juan lo pide en el chat (computadora.js). Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md) */
var ESC_LLAVE_PROP_ = 'ESCRITORIO_LLAVE';
var ESC_LLAVE_WIN_PROP_ = 'ESCRITORIO_LLAVE_WIN';
var ESC_WIN_ = 'Windows · ';                       // así empieza el nombre de una Windows; el «·» se quita del nombre que manda el equipo: nadie lo finge
var ESC_ENCENDIDO_PROP_ = 'ESCRITORIO_ENCENDIDO';
var ESC_COLA_PROP_ = 'ESC_COLA';                  // solo la lista de ids; cada tarea en su propia propiedad ESC_T_<id> (tope de 9 kB por valor)
var ESC_TAREA_PROP_ = 'ESC_T_';
var ESC_LATIDO_CACHE_ = 'esc_latido';            // el último latido de la Mac va a la caché (6 h): cada 20 s no gasta Propiedades
var ESC_LATIDO_WIN_ = 'esc_latido_win';          // el de la Windows, aparte: con dos equipos, uno no tapa al otro
var ESC_MODOS_ = ['prueba', 'actuar', 'navegar'];  // prueba = Dry-run · actuar = Background · navegar = Magnitude, solo mira (Decisión 210). Nunca «drive».
var ESC_VENCE_PENDIENTE_MS_ = 30 * 60000;          // nadie la tomó en 30 min (Mac dormida o apagada): vencida
var ESC_VENCE_SI_MS_ = 10 * 60000;                 // el sí de Juan vale 10 min
var ESC_VENCE_TOMADA_MS_ = 15 * 60000;             // la Mac la corre 10 min como mucho; a los 15 sin noticias, se da por perdida
var ESC_MAX_PENDIENTES_ = 5;
var ESC_MAX_GUARDADAS_ = 10;
var ESC_GUARDAR_DIAS_ = 7;
var ESC_TEXTO_MAX_ = 600;
var ESC_SALIDA_MAX_ = 3000;
var ESC_BYTES_MAX_ = 8500;                         // una tarea guardada nunca pasa de esto (Propiedades: 9 kB por valor)

/* ¿Encendida? Solo con ESCRITORIO_ENCENDIDO = 1 (o sí/true). Sin la propiedad, apagada. */
function escEncendido_() {
  var v = ''; try { v = String(PropertiesService.getScriptProperties().getProperty(ESC_ENCENDIDO_PROP_) || '').trim(); } catch (e) {}
  return /^(1|si|sí|true)$/i.test(v);
}

/* El texto de una tarea: '' si puede ir; si no, por qué. riesgo = necesita el sí de Juan. Pura (la prueba la corre). */
function escRevisar_(texto, modo, aprobada) {
  texto = String(texto || '').trim();
  if (!texto) return { error: 'Escribe qué tiene que hacer la computadora.' };
  if (texto.length > ESC_TEXTO_MAX_) return { error: 'La tarea es muy larga (máximo ' + ESC_TEXTO_MAX_ + ' letras).' };
  if (ESC_MODOS_.indexOf(modo) < 0) return { error: 'El modo es «prueba» (no toca nada) o «actuar».' };
  var s = cuatroSecreto_(texto); if (s) return { error: s };
  var riesgo = escRiesgo_(texto);
  if (riesgo && modo === 'navegar') return { error: 'La Mac solo mira: no ' + riesgo + '.' };   // ni con el sí de Juan (Decisión 210)
  if (riesgo && modo === 'actuar' && aprobada !== true) return { error: 'Esta tarea ' + riesgo + ': necesita el sí de Juan para este texto.', necesita_si: true, riesgo: riesgo };
  return { error: '', riesgo: riesgo };
}
/* Lo que envía, paga, borra o compra. «sin pagar», «no borres» dicen lo que NO se hace (como cuatroNoEsPaso_). */
function escRiesgo_(texto) {
  var n = String(texto || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\b(sin|no|ni|nunca|nada de)\s+(pagar|pagues|pague|paga|comprar|compres|enviar|envies|mandar|mandes|borrar|borres|eliminar|elimines|reservar|reserves|publicar|publiques)\b/g, ' ');
  if (/\b(pag(ar|a|ue|o)|transferir|transferencia|cobrar|cobro)\b/.test(n)) return 'paga';
  if (/\b(compr(ar|a|e)|reserv(ar|a|e)|suscrib(ir|ete|e))\b/.test(n)) return 'compra';
  if (/\b(borr(ar|a|e)|elimin(ar|a|e)|vaciar|vacia|desinstal(ar|a|e)|format(ear|ea))\b/.test(n)) return 'borra';
  if (/\b(envi(ar|a|e)|mand(ar|a|e)|respond(er|e|a)|contest(ar|a|e)|publicar|publica|compartir|comparte)\b/.test(n)) return 'envía';
  return '';
}

/* Lo que vuelve de la Mac: tachado con la función única (secretosTexto_, secretos.js: llaves, tarjetas, códigos) y cortado. */
function escTachar_(t) { return secretosTexto_(String(t || '')).slice(0, ESC_SALIDA_MAX_); }

/* Aplica los vencimientos a la cola (pura: recibe la hora). Devuelve la cola nueva, sin lo viejo. */
function escOrdenar_(cola, ahora) {
  cola = Array.isArray(cola) ? cola : [];
  cola.forEach(function (t) {
    if (t.estado === 'pendiente') {
      if (t.aprobada_t && ahora - t.aprobada_t > ESC_VENCE_SI_MS_) { t.estado = 'vencida'; t.resumen = 'El sí de Juan venció (10 min) antes de que la computadora la tomara.'; t.fin_t = ahora; }
      else if (ahora - t.creada > ESC_VENCE_PENDIENTE_MS_) { t.estado = 'vencida'; t.resumen = 'Ninguna computadora la tomó en 30 min (¿dormida, apagada o sin red?).'; t.fin_t = ahora; }
    } else if (t.estado === 'tomada' && ahora - t.tomada_t > ESC_VENCE_TOMADA_MS_) {
      if (t.modo !== 'actuar' && (t.intentos || 0) < 2 && ahora - t.creada < 2 * ESC_VENCE_PENDIENTE_MS_) { t.estado = 'pendiente'; t.mac = ''; }
      else { t.estado = 'fallo'; t.resumen = 'La computadora la tomó y no avisó cómo terminó. Revisa ahí si se hizo (no se repite sola).'; t.fin_t = ahora; }
    }
  });
  var vivas = cola.filter(function (t) { return t.estado === 'pendiente' || t.estado === 'tomada'; });
  var hechas = cola.filter(function (t) { return vivas.indexOf(t) < 0 && ahora - (t.fin_t || t.creada) < ESC_GUARDAR_DIAS_ * 86400000; })
    .sort(function (a, b) { return (b.fin_t || 0) - (a.fin_t || 0); }).slice(0, ESC_MAX_GUARDADAS_);
  return vivas.concat(hechas);
}

/* La cola: la lista de ids en ESC_COLA y cada tarea en ESC_T_<id>. Guardar solo escribe lo que cambió y borra lo que salió. */
function escCola_() {
  var p = PropertiesService.getScriptProperties(), ids = [];
  try { ids = JSON.parse(p.getProperty(ESC_COLA_PROP_) || '[]') || []; } catch (e) {}
  var cola = [];
  ids.forEach(function (id) {
    var s = p.getProperty(ESC_TAREA_PROP_ + id); if (!s) return;
    try { var t = JSON.parse(s); Object.defineProperty(t, '_g', { value: s, enumerable: false }); cola.push(t); } catch (e) {}
  });
  Object.defineProperty(cola, '_ids', { value: ids, enumerable: false });
  return cola;
}
function escBytes_(s) { return unescape(encodeURIComponent(String(s))).length; }
function escGuardar_(cola, antes) {
  var p = PropertiesService.getScriptProperties(), ids = cola.map(function (t) { return t.id; });
  cola.forEach(function (t) {
    var s = JSON.stringify(t);
    while (escBytes_(s) > ESC_BYTES_MAX_ && t.salida) { t.salida = t.salida.slice(0, Math.floor(t.salida.length * 0.7)); s = JSON.stringify(t); }
    if (s !== t._g) p.setProperty(ESC_TAREA_PROP_ + t.id, s);
  });
  ((antes && antes._ids) || []).forEach(function (id) { if (ids.indexOf(id) < 0) p.deleteProperty(ESC_TAREA_PROP_ + id); });
  if (JSON.stringify(ids) !== JSON.stringify((antes && antes._ids) || [])) p.setProperty(ESC_COLA_PROP_, JSON.stringify(ids));
}
/* Todo cambio a la cola, con candado: dos Macs (o una Mac y Juan) nunca la pisan a la vez. */
function escConCandado_(fn) {
  return conCandado_(function () { var antes = escCola_(), cola = escOrdenar_(antes, Date.now()); var r = fn(cola); escGuardar_(cola, antes); return r; },
    { espera: 10000, ocupado: { ok: false, error: 'La cola está ocupada; prueba de nuevo en unos segundos.' } });
}

/* Crear una tarea. por = quién la pide (para el registro); soloPrueba = el robot; para = el correo de a quién contestar (solo ncHerr_ y compuHerr_). */
function escPedir_(b, por, soloPrueba, para, plan) {   // plan: la «prueba» que Juan aprobó en el chat (compuHerr_); se gasta aquí, con candado
  b = b || {};
  var modo = String(b.modo || 'prueba');
  if (soloPrueba && modo !== 'prueba') return { ok: false, error: 'Desde aquí solo se piden tareas «prueba» (Dry-run). «actuar» la pide Juan desde su app.' };   // «navegar» tampoco: es solo del principal (Decisión 210)
  var rev = escRevisar_(b.texto, modo, b.aprobada === true && !soloPrueba);
  if (rev.error) return { ok: false, error: rev.error, necesita_si: !!rev.necesita_si, riesgo: rev.riesgo || '' };
  var url = modo === 'navegar' && ncUrl_(b.url); if (url === '') return { error: 'No abro esa dirección.' };   // solo https seguro (navegadorcasa.js)
  var apagada = !escEncendido_();
  return escConCandado_(function (cola) {
    if (cola.filter(function (t) { return t.estado === 'pendiente'; }).length >= ESC_MAX_PENDIENTES_) return { ok: false, error: 'Ya hay ' + ESC_MAX_PENDIENTES_ + ' tareas esperando.' };
    var ahora = Date.now(), pl = plan && cola.filter(function (t) { return t.id === plan; })[0];
    if (plan && (!pl || pl.usada)) return { ok: false, error: 'Ese plan ya se usó o venció: pídelo otra vez.' };
    if (pl) pl.usada = 1;
    else if (para && modo === 'prueba') cola.forEach(function (x) { if (x.para === para && x.modo === 'prueba') x.usada = 1; });   // un solo plan vivo: el nuevo reemplaza a los de antes
    var t = { id: 'e' + ahora.toString(36) + Math.floor(Math.random() * 1296).toString(36), texto: String(b.texto).trim(), modo: modo, estado: 'pendiente', creada: ahora, por: String(por || '').slice(0, 60), intentos: 0 };
    if (rev.riesgo) t.riesgo = rev.riesgo;
    if (modo === 'actuar' && (rev.riesgo || pl)) t.aprobada_t = ahora;
    if (pl) t.en = pl.mac;   // lo hace el mismo equipo que hizo el plan
    else if (para && b.equipo) t.so = b.equipo;
    if (url) t.url = url;
    if (para) t.para = para;   // a quién se le contesta (ncCerrar_, compuCerrar_): nunca sale del cuerpo del pedido
    cola.unshift(t);
    return { ok: true, tarea: escPublica_(t), aviso: apagada ? 'La cola está apagada (ESCRITORIO_ENCENDIDO): la tarea espera hasta que la enciendas o vence en 30 min.' : '' };
  });
}

/* Lo que se muestra de una tarea (sin nada de la Mac que no haga falta). */
function escPublica_(t) {
  var o = { id: t.id, texto: t.texto, modo: t.modo, estado: t.estado, creada: t.creada, por: t.por };
  ['riesgo', 'mac', 'so', 'resumen', 'salida', 'ok', 'fin_t'].forEach(function (k) { if (t[k] != null && t[k] !== '') o[k] = t[k]; });
  return o;
}

/* El último latido de un equipo: { nombre, version, hace_min, listo } o null. listo = preguntó en los últimos 2 min. */
function escLatido_(clave) {
  var l = null; try { l = JSON.parse(CacheService.getScriptCache().get(clave) || 'null'); } catch (e) {}
  return l && { nombre: l.mac, version: l.version, hace_min: Math.round((Date.now() - l.t) / 60000), listo: Date.now() - l.t < 12e4 };
}
/* El estado: encendida, si hay llave, el último latido de la Mac y la cola. */
function escEstado_() {
  var p = PropertiesService.getScriptProperties();
  return {
    ok: true, encendida: escEncendido_(), llave_guardada: String(p.getProperty(ESC_LLAVE_PROP_) || '').trim().length >= 32,
    mac: escLatido_(ESC_LATIDO_CACHE_), windows: escLatido_(ESC_LATIDO_WIN_), cola: escOrdenar_(escCola_(), Date.now()).map(escPublica_)
  };
}

/* doPost { escritorioPuente: 1, llave, mac, op, … }: la Mac. Sin la llave no hace nada y nunca la devuelve. */
function escPuenteApi_(b) {
  b = b || {};
  var llave = llave_(ESC_LLAVE_PROP_), lw = llave_(ESC_LLAVE_WIN_PROP_), win = lw.length >= 32 && sesLlaveIgual_(String(b.llave || ''), lw);
  if (!win && llave.length < 32) return { ok: false, error: 'Falta la llave del puente: guárdala en Ajustes › Llaves (' + ESC_LLAVE_PROP_ + ').' };
  if (!win && !sesLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  var mac = String(b.mac || '').replace(/[^\w .\-áéíóúñÁÉÍÓÚÑ]/g, '').slice(0, 40) || 'Mac';
  if (win) mac = ESC_WIN_ + mac;
  try { CacheService.getScriptCache().put(win ? ESC_LATIDO_WIN_ : ESC_LATIDO_CACHE_, JSON.stringify({ mac: mac, t: Date.now(), version: String(b.version || '').slice(0, 10) }), 21600); } catch (e) {}
  if (b.op === 'tomar') return escTomar_(mac);
  if (b.op === 'entregar') return escEntregar_(mac, b);
  if (b.op === 'sigue') return escSigue_(mac, b.id);
  if (win) return { ok: false, error: 'op: tomar, entregar o sigue' };   // el modelo de texto (192) es solo de la Mac
  /* Las consultas de texto para el modelo de la Mac (maclocal.js). Decisión 192 (docs/decisiones/192-peldano-de-la-mac.md) */
  if (b.op === 'texto_tomar') return macTxTomar_(mac);
  if (b.op === 'texto_entregar') return macTxEntregar_(mac, b);
  return { ok: false, error: 'op: tomar, entregar, sigue, texto_tomar o texto_entregar' };
}
/* ¿Esta tarea la puede tomar este equipo? El navegador (210) es solo de la Mac; «en» es el que hizo el plan; «so», el que Juan nombró.
   ajeno: un equipo de la Red que no es de Juan (reddispositivos.js); lo pedido en su chat nunca va ahí. */
function escLeToca_(t, mac, ajeno) {
  var win = String(mac).indexOf(ESC_WIN_) === 0;
  return !(ajeno && t.para) && !(win && t.modo === 'navegar') && (!t.en || t.en === mac) && (!t.so || (t.so === 'windows') === win);
}
/* A mitad de una tarea el equipo pregunta si sigue: no, si Juan la paró en el chat, apagó la cola o ya venció. */
function escSigue_(mac, id) {
  return { ok: true, sigue: escEncendido_() && escCola_().some(function (t) { return t.id === String(id || '') && t.estado === 'tomada' && t.mac === mac; }) };
}
/* «Para»: todo lo que espera o corre se cierra, lo haya pedido quien lo haya pedido; el equipo lo ve en su próxima pregunta. → cuántas */
function escParar_() {
  return escConCandado_(function (cola) {
    var l = cola.filter(function (t) { return t.estado === 'pendiente' || t.estado === 'tomada'; });
    l.forEach(function (t) { t.estado = 'parada'; t.resumen = 'La paraste.'; t.fin_t = Date.now(); });
    return { ok: true, paradas: l.length };
  });
}
function escTomar_(mac, ajeno) {
  if (!escEncendido_()) return { ok: false, apagado: true, error: 'La cola de escritorio está apagada (' + ESC_ENCENDIDO_PROP_ + ').' };
  /* Sin nada que hacer no se toma el candado (es el de todo el Hub y la Mac pregunta cada 20 s). */
  var hay = escCola_().some(function (t) { return (t.estado === 'pendiente' && escLeToca_(t, mac, ajeno)) || (t.estado === 'tomada' && Date.now() - t.tomada_t > ESC_VENCE_TOMADA_MS_); });
  if (!hay) return { ok: true, tarea: null, espera: 20 };
  return escConCandado_(function (cola) {
    var libres = cola.filter(function (t) { return t.estado === 'pendiente' && escLeToca_(t, mac, ajeno); }).sort(function (a, b) { return a.creada - b.creada; });
    if (!libres.length) return { ok: true, tarea: null, espera: 20 };
    var t = libres[0];
    t.estado = 'tomada'; t.mac = mac; t.tomada_t = Date.now(); t.intentos = (t.intentos || 0) + 1;
    return { ok: true, tarea: { id: t.id, texto: t.texto, modo: t.modo, url: t.url } };   // url solo en «navegar» (sin ella, JSON la quita)
  });
}
function escEntregar_(mac, b) {
  var h, r = escConCandado_(function (cola) {
    var t = cola.filter(function (x) { return x.id === String(b.id || ''); })[0];
    if (!t) return { ok: false, error: 'Esa tarea ya no está en la cola (venció o se borró).' };
    if (t.estado !== 'tomada' || t.mac !== mac) return { ok: false, error: 'Esa tarea no es de esta Mac ahora (la tomó otra o ya venció).' };
    t.estado = b.ok === true ? 'hecha' : 'fallo'; t.ok = b.ok === true; t.fin_t = Date.now();
    t.resumen = escTachar_(String(b.resumen || '')).slice(0, 300);
    t.salida = escTachar_(b.salida);
    if (t.para) h = t;
    return { ok: true };
  });
  /* Fuera del candado: lo que se pidió en el chat vuelve a esa conversación (navegadorcasa.js y computadora.js) */
  if (h) try { (h.modo === 'navegar' ? ncCerrar_ : compuCerrar_)(h); } catch (e) { console.error('escEntregar_ al chat: ' + e); }
  return r;
}

/* Hub (app de Juan): escritorioPedir { texto, modo, aprobada } y escritorioEstado. Solo el principal con sesión verificada. */
function escHubApi_(ses, b) {
  var adm = typeof llavesAdmin_ === 'function' ? llavesAdmin_(ses) : null;
  if (!adm) return { ok: false, error: 'El Puente de escritorio es solo del administrador principal.' };
  var modo = String((b && b.modo) || 'prueba');
  if (b && b.action === 'escritorioPedir' && modo !== 'prueba' && modo !== 'navegar') return { ok: false, error: '«actuar» se pide en el chat de Alma: primero el plan y después tu sí.' };
  if (b && b.action === 'escritorioPedir') return escPedir_({ texto: b.texto, url: b.url, modo: modo }, adm.nombre || adm.email, false);
  return escEstado_();
}
/* Robot de Claude: escritorio_estado y escritorio_pedir (solo «prueba»). */
function escRobot_(b) {
  if (b && b.action === 'escritorio_pedir') return escPedir_(b, 'Claude (robot)', true);
  return escEstado_();
}
