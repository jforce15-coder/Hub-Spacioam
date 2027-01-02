/* ═══ LOS 4 FANTÁSTICOS: EL MOTOR (Juan, 12-dic-2026; specs/2026-12-12-cuatro-fantasticos, T1) ══════════════════════
   Un equipo de 4 agentes que el administrador principal enciende desde Alma para hacer un pedido (buscar reservas,
   hoteles o lo que haga falta, con navegador cuando se necesita). Son 4 fijos, uno por rol y con su color:
     · Coordinador (naranja, modelo mediano): recibe el pedido, lo parte y se lo da a los otros tres; junta los resultados.
     · Buscador (verde, modelo chico): web abierta, sin entrar a cuentas.
     · Navegador (azul, modelo chico): conexión directa con Hospitable si alcanza; si no, el Departamento de Navegación
       (navegacion.js: el Safari del iPad o el del iPhone, el que esté conectado, el iPad primero; dentro del aparato,
       una ventana libre; sus tareas esperan en fila).
     · Revisor (blanco, modelo chico): revisa lo hecho contra el pedido.
   Un encargo para un rol ocupado espera en la cola: nunca hay más de 4 trabajando, porque solo hay 4.
   Ceder el lugar (Juan, 13-dic-2026; specs/2026-12-13-cola-del-carril): un pedido cuyo equipo entero espera a Juan (o
   está trabado) no frena la cola: su Coordinador se guarda aparte y el siguiente pedido toma su lugar (cuatroCeder_).

   Este archivo es el MOTOR y no lanza nada: guarda la bandera, los topes, la cola, el estado de cada agente, la nota de
   descanso, el despertar, la validación de foco y el apagado. Lanzar agentes de verdad es otro archivo (T4).
   Que aquí no haya llamadas a la red ni a la IA lo revisa .github/cuatro.js.

   La tinta de Juan (12-dic-2026):
     · Topes de fábrica: 30 US$ al día y 3 US$ por tarea (equivalente a precio de lista); encendidos 1 h, con «una hora
       más» a un toque. Solo el administrador principal los cambia (Ajustes › Los 4 Fantásticos; propiedades
       CUATRO_TOPE_DIA, CUATRO_TOPE_TAREA y CUATRO_HORAS). La tarea es el pedido entero: suma lo que gastan los 4 en él.
     · Pagos: el agente llega al pago y se detiene («Aprobar pago»: qué, sitio y monto). Juan paga en su aparato con
       Apple Pay o Google Pay. El agente nunca ve ni guarda datos de tarjeta. Decisión 071 (docs/decisiones/071-tarjeta-de-alma.md) (16-dic-2026): con la Tarjeta
       de Alma, el Hub (nunca el agente) la pide a Mercury y la pestaña de la app la llena (tarjetaalma.js).
     · Modo descanso: el agente sin trabajo inmediato guarda una nota corta y se cierra; despierta con la nota, no con el
       historial, y se cuenta el ahorro.
     · Foco: cada paso dice cómo sirve al objetivo; lo que no sirve se niega; a los 3 negados seguidos queda trabado.
     · Progreso: 0 a 100 % y el paso actual de cada uno, para la barra.
     · Apagar todo de golpe: el Hub baja la bandera, cada agente la revisa antes de cada paso y lo pendiente queda
       como informe.
     · Hora loca (Juan eligió C): con Hora loca encendida, los mensajes salen sin el sí a cada texto, pero siempre por la
       guardia de envíos y anotados en el informe; fuera de ella, propuesta para su sí al texto exacto.
   Decisión 038 (docs/decisiones/038-hora-loca-los-cuatro.md)
   Decisión 039 (docs/decisiones/039-modo-descanso-los-cuatro.md)

   Dónde se guarda: el estado en la propiedad CUATRO_ESTADO (cabe en una propiedad: nota de 500 letras, objetivo de 280 y
   cola de 5; los pedidos aparte, en CUATRO_ESTADO_PEDIDOS, y los que cedieron su lugar en CUATRO_ESTADO_APARTE), el simulacro del robot en CUATRO_SECO, Hora loca en HORA_LOCA y los informes en la hoja
   ALMA_CUATRO_INFORMES (privada: ahí van los mensajes con a quién, qué y por qué). */

var CUATRO_FABRICA_ = { tope_dia_usd: 30, tope_tarea_usd: 3, horas: 1 };
var CUATRO_LIMITES_ = { tope_dia_usd: [1, 300], tope_tarea_usd: [0.25, 30], horas: [0.25, 12] };
var CUATRO_PROPS_ = { tope_dia_usd: 'CUATRO_TOPE_DIA', tope_tarea_usd: 'CUATRO_TOPE_TAREA', horas: 'CUATRO_HORAS' };
var CUATRO_ROLES_ = [
  { rol: 'coordinador', nombre: 'Coordinador', color: 'naranja', modelo: 'mediano' },
  { rol: 'buscador', nombre: 'Buscador', color: 'verde', modelo: 'chico' },
  { rol: 'navegador', nombre: 'Navegador', color: 'azul', modelo: 'chico' },
  { rol: 'revisor', nombre: 'Revisor', color: 'blanco', modelo: 'chico' }
];
var CUATRO_ESTADOS_ = ['libre', 'trabajando', 'durmiendo', 'trabado', 'terminado', 'apagado'];   // apagado: se acabó su hora sin terminar (cuatroApagadoMarcar_)
var CUATRO_ESPERAS_ = ['pagina', 'aprobacion', 'pago', 'persona', 'agente'];
/* Lo que solo Juan destraba (su sí, su pago, la pantalla que le toca) y cuántos pedidos pueden estar apartados a la vez. */
var CUATRO_JUAN_ = ['aprobacion', 'pago', 'persona'], CUATRO_APARTE_MAX_ = 2, CUATRO_APARTE_NOTA_ = 200;
/* EL TRÁMITE ESPERA A JUAN («necesito» al terminar; Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md)): el
   Coordinador duerme con la espera persona «necesito-<pedido>» (la de «Te toca a ti»), cede su lugar si alguien más espera
   (cuatroCede_), despierta con «Ya lo hice» o «Listo, sigue» (cuatroNecesitoListo_) y, sin respuesta en
   CUATRO_NECESITO_H_ horas, cierra con su tarjeta y «Qué necesito» (cuatroAlDia_). Como mucho CUATRO_NECESITO_MAX_ veces
   por pedido; el mismo «necesito» dos veces seguidas cierra. La nota es un texto fijo por tipo, nunca lo que el modelo
   escribió (cuatroNecesitoTexto_): así una «contraseña» en el texto no hace fallar la espera. */
var CUATRO_NECESITO_MAX_ = 3, CUATRO_NECESITO_H_ = 24;
var CUATRO_NECESITO_DESPIERTA_ = 'Juan dice que ya hizo lo que le tocaba: revisa si falta algo; si falta otra cosa de Juan, vuelve a terminar con necesito.';
function cuatroNecesitoEspera_(esp) { return !!esp && esp.que === 'persona' && /^necesito-/.test(String(esp.ref || '')); }
function cuatroNecesitoTexto_(t) {
  var n = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  var toca = /contrasen|usuario|tu cuenta|sesion|login|clave|codigo/.test(n) ? 'login' : typeof tramiteToca_ === 'function' ? tramiteToca_(t) : '';
  var tx = typeof TRAMITE_TOCA_TEXTO_ === 'object' ? TRAMITE_TOCA_TEXTO_ : {};
  return 'Te toca a ti: ' + (tx[toca] || 'falta algo tuyo para seguir; míralo en la tarjeta');
}
var CUATRO_COLA_MAX_ = 5, CUATRO_PEDIDOS_MAX_ = 6;
var CUATRO_OBJ_MAX_ = 280, CUATRO_NOTA_MAX_ = 500, CUATRO_PASO_MAX_ = 120, CUATRO_MSJ_MAX_ = 1500;
/* Sitios con riesgo de salida (Mejora de navegación, 20-dic-2026: airbnb.com juntó el 100 % de los errores del día por
   «la app salió de la pantalla»): los dominios con historial de sacar a la app de la pantalla. Un «abrir» hacia uno de
   ellos (o un subdominio) lleva la nota interna «sitio_riesgo_salida» (sesEncolar_, sesiones.js): la app le da 60 s de
   tope y pide tiempo a iOS mientras corre. Juan no nota nada. Se agrega un dominio cuando el reporte de navegación lo
   muestra en errores_por_sitio con «salió de la pantalla». */
var CUATRO_SITIOS_SALIDA_ = ['airbnb.com'];
function cuatroRiesgoSalida_(url) {
  var m = String(url || '').match(/^https?:\/\/(?:[^\/?#@]*@)?([^\/?#:@]+)/i), h = m ? m[1].toLowerCase().replace(/\.$/, '') : '';
  return !!h && CUATRO_SITIOS_SALIDA_.some(function (d) { return h === d || h.slice(-(d.length + 1)) === '.' + d; });
}
var CUATRO_SIN_AVANCE_MIN_ = 10, CUATRO_NEGADOS_MAX_ = 3, CUATRO_PASO_USD_MAX_ = 50;
var CUATRO_PROP_ = 'CUATRO_ESTADO', CUATRO_SECO_PROP_ = 'CUATRO_SECO', CUATRO_HORA_LOCA_PROP_ = 'HORA_LOCA', CUATRO_PROP_LETRAS_ = 8800;
var CUATRO_INF_HOJA_ = 'ALMA_CUATRO_INFORMES';
var CUATRO_INF_CAB_ = ['id', 'ts', 'pedido', 'rol', 'tipo', 'objetivo', 'hecho', 'pendiente', 'motivo', 'gasto_usd', 'ahorro_usd', 'a', 'texto', 'porque'];
var CUATRO_H_ = 3600000, CUATRO_MIN_ = 60000;

/* ── Lo puro: cada función recibe el estado (e) y la hora (ahora, en ms) y lo cambia; nada aquí lee ni escribe afuera ── */

function cuatroRol_(rol) { for (var i = 0; i < CUATRO_ROLES_.length; i++) if (CUATRO_ROLES_[i].rol === rol) return CUATRO_ROLES_[i]; return null; }
function cuatroLibre_(rol) { return { rol: rol, estado: 'libre', pedido: '', objetivo: '', progreso: 0, paso: '', gasto: 0, ahorro: 0, espera: null, nota: '', desde: 0, ultimo: 0, negados: 0, contexto: 0 }; }
function cuatroNuevo_() {
  var ag = {}; CUATRO_ROLES_.forEach(function (r) { ag[r.rol] = cuatroLibre_(r.rol); });
  return { v: 1, encendido: null, ultimo_apagado: null, dia: '', gasto_dia: 0, ahorro_dia: 0, agentes: ag, cola: [], pedidos: [], n: 0 };
}
function cuatroUsd_(x) { return Math.round((Number(x) || 0) * 10000) / 10000; }
function cuatroCorta_(t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
function cuatroEncendido_(e, ahora) { return !!(e.encendido && Number(e.encendido.hasta) > ahora); }
function cuatroPedido_(e, id) { for (var i = 0; i < e.pedidos.length; i++) if (e.pedidos[i].id === id) return e.pedidos[i]; return null; }
function cuatroActivo_(a) { return a.estado === 'trabajando' || a.estado === 'durmiendo' || a.estado === 'trabado'; }
/* ¿Espera a Juan? Duerme esperando su sí, su pago o la pantalla que le toca, o está trabado (espera a una persona). */
function cuatroEsperaJuan_(a) { return (a.estado === 'durmiendo' || a.estado === 'trabado') && !!a.espera && CUATRO_JUAN_.indexOf(a.espera.que) >= 0; }

/* Los topes: los de las propiedades si son números dentro de su rango; si no, los de fábrica. */
function cuatroTopesDe_(leer) {
  var t = {};
  Object.keys(CUATRO_FABRICA_).forEach(function (k) {
    var crudo = leer(CUATRO_PROPS_[k]), v = crudo == null || String(crudo).trim() === '' ? NaN : Number(String(crudo).replace(',', '.'));
    var lim = CUATRO_LIMITES_[k];
    t[k] = isFinite(v) && v >= lim[0] && v <= lim[1] ? v : CUATRO_FABRICA_[k];
  });
  return t;
}

/* ── T2: Ajustes › Los 4 Fantásticos (solo el principal). Lo que llega de la pantalla o del chat se valida aquí, en el
   servidor: un número dentro de su rango (CUATRO_LIMITES_: 1 a 300 US$ al día, 0,25 a 30 US$ por pedido, 0,25 a 12 h;
   las horas en cuartos de hora) y el tope por pedido nunca mayor que el del día. Lo que no viene no cambia.
   actuales: los topes de hoy (para comparar el del pedido con el del día). → { ok, valores } o { ok: false, error } ── */
var CUATRO_AJ_NOMBRE_ = { tope_dia_usd: 'El tope del día', tope_tarea_usd: 'El tope por pedido', horas: 'El tiempo encendidos' };
var CUATRO_AJ_UNIDAD_ = { tope_dia_usd: ' US$', tope_tarea_usd: ' US$', horas: ' h' };
function cuatroAjustesValidar_(b, actuales) {
  b = b || {}; actuales = actuales || CUATRO_FABRICA_;
  var out = {}, err = [];
  Object.keys(CUATRO_FABRICA_).forEach(function (k) {
    if (b[k] == null || String(b[k]).trim() === '') return;
    var v = Number(String(b[k]).replace(',', '.').trim()), lim = CUATRO_LIMITES_[k];
    if (!isFinite(v) || v < lim[0] || v > lim[1]) { err.push(CUATRO_AJ_NOMBRE_[k] + ' va de ' + lim[0] + ' a ' + lim[1] + CUATRO_AJ_UNIDAD_[k]); return; }
    out[k] = k === 'horas' ? Math.max(lim[0], Math.round(v * 4) / 4) : Math.round(v * 100) / 100;
  });
  if (err.length) return { ok: false, error: err.join('; ') + '.' };
  if (!Object.keys(out).length) return { ok: false, error: 'No hay nada que guardar.' };
  var dia = out.tope_dia_usd != null ? out.tope_dia_usd : actuales.tope_dia_usd, tarea = out.tope_tarea_usd != null ? out.tope_tarea_usd : actuales.tope_tarea_usd;
  if (tarea > dia) return { ok: false, error: 'El tope por pedido (US$' + tarea + ') no puede ser mayor que el del día (US$' + dia + ').' };
  return { ok: true, valores: out };
}

/* El VALOR de una llave o token (Juan, 17-dic-2026, pedido pc1797550473825): sk-… (DashScope, OpenAI, Anthropic), AIza…
   (Google), gh?_… (GitHub), xox?-… (Slack) y un JWT. Decisión 116 (docs/decisiones/116-los-4-bloquean-el-valor-de-una-llave.md). */
var CUATRO_LLAVE_RE_ = /\b(sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|os_v2_[a-z]{2,8}_[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|xox[abprs]-[A-Za-z0-9-]{20,}|eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})/g;
function cuatroPareceLlave_(t) { CUATRO_LLAVE_RE_.lastIndex = 0; return CUATRO_LLAVE_RE_.test(String(t || '')); }
/* Tapa cualquier valor de llave en un texto, lista u objeto (lo que vuelve de una pestaña nunca guarda una llave). */
function cuatroTaparLlaves_(v) {
  if (typeof v === 'string') return v.replace(CUATRO_LLAVE_RE_, '«llave tapada»');
  if (Array.isArray(v)) return v.map(cuatroTaparLlaves_);
  if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function (k) { o[k] = cuatroTaparLlaves_(v[k]); }); return o; }
  return v;
}
/* Datos de tarjeta, contraseñas, códigos y llaves: nunca pasan por un agente (los escribe Juan: «Te toca a ti»). */
/* 13 a 19 dígitos seguidos (con espacios o guiones): forma de tarjeta. */
function cuatroPareceTarjeta_(t) { return /(?:\d[ -]?){13,19}/.test(String(t || '').replace(/[^\d -]/g, ' ')); }
/* op.sin_tarjeta: solo la Ficha de mis datos, para un documento de menos de 15 dígitos (un DPI tiene 13); los demás
   detectores corren siempre (fichaMiaValidar_).
   Decisión 161 (docs/decisiones/161-ficha-de-mis-datos.md) */
function cuatroSecreto_(t, op) {
  t = String(t || '');
  if (!(op && op.sin_tarjeta) && cuatroPareceTarjeta_(t)) return 'Eso parece un número de tarjeta: el agente nunca ve ni guarda datos de tarjeta.';
  if (cuatroPareceLlave_(t)) return 'Eso parece una llave o un token: el agente nunca la ve ni la guarda (la copia Juan a Ajustes › Llaves).';
  var n = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/\b(cvv|cvc|tarjeta de (credito|debito)|numero de (la )?tarjeta|fecha de vencimiento de la tarjeta|contrasena|password|clave de acceso|codigo de (verificacion|seguridad|acceso|la puerta|puerta)|llave del? (robot|hub))\b/.test(n))
    return 'Contraseñas, códigos, llaves y tarjetas no pasan por un agente: los escribe Juan («Te toca a ti»).';
  /* Un código de un solo uso dicho en una frase, en los dos órdenes; uno postal, de producto o de descuento no cuenta. */
  var c = '(?<!(?:claude|vs|studio|source|status|qr|dress|building|tracking|zip|postal|area|country|product|item|promo|discount|coupon|error|order|booking|palabras?|punto|fecha) )(?:codigo|code|pin|nip|otp|clave|token|passcode)', y = '(?:verif|segur|acces|confirm|autentic|recuper|entra|ingres|inici|unic|uso|tempor|whatsapp|correo|email|telefono|celular|tarjeta|banco|google|airbnb|lleg|(?<!\\bdel? )envi|mand|recib|sent|log|sign|nuev|digit|cifra)\\w*',
    u = '(?:de|del|por|para|en|el|la|tu|su|mi|un|solo|que|te|se|me|es|is|number|numero|to|for|your|my|you|i|in|got|[4-8]|cuatro|seis|ocho)', x = '(?:envi|product|descuent|reserv|barra|area|pais|postal|trabajo|cliente|pedido|factura|articulo|rastreo|referencia|error)', d = '(?:\\d[\\s-]{0,3}){4,8}(?!\\d)';
  if (new RegExp('\\b' + c + '(?: del? (?!' + x + ')\\w+(?= es |:))?(?:[^\\w.;!?]+(?:' + u + '|' + y + ')\\b){0,9}(?<!\\b(?:de|en|para|por)(?: el| la)?)[^\\w.;!?]+(?:g-)?' + d + '|\\b' + d + '(?:es|is) (?:\\w+ ){0,3}' + c + '\\b(?! (?:postal|del? ' + x + '))').test(n))
    return 'Contraseñas, códigos, llaves y tarjetas no pasan por un agente: los escribe Juan («Te toca a ti»).';
  /* Ir a la página de las llaves y tocar «Create API Key» sí se puede; lo que nunca pasa es el valor ni pedir escribirlo,
     copiarlo, leerlo o guardarlo. Decisión 116 (docs/decisiones/116-los-4-bloquean-el-valor-de-una-llave.md). */
  if (/\b(escrib\w*|pega\w*|copi\w*|guard\w*|anot\w*|apunt\w*|dict\w*|dime|dinos|lee\w*|leer|mand\w*|envi\w*|compart\w*|memoriz\w*)\s+(\w+\s+){0,3}(api ?keys?|tokens?|la llave|una llave|las llaves|el secreto)\b/.test(n))
    return 'Contraseñas, códigos, llaves y tarjetas no pasan por un agente: los escribe Juan («Te toca a ti»).';
  return '';
}
/* Lo que nunca es un paso: pagar (se detiene en «Aprobar pago») y mandar un mensaje (va por cuatroMensaje_). */
function cuatroNoEsPaso_(t) {
  var s = cuatroSecreto_(t); if (s) return s;
  /* «sin pagar», «no pagues», «ni enviar mensajes» dicen lo que NO se hace: no frenan el paso (guardia 16-dic-2026: un
     pedido «solo leyendo, sin pagar» se trabó en 3 pasos porque el Coordinador repetía «sin pagar»). */
  var n = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(sin|no|ni|nunca|nada de)\s+(pagar|pagues|pague|paga|comprar|enviar|mandar|escribir|responder|contestar)\b/g, ' ');
  if (/\b(pagar|paga|pague|confirmar (el )?pago|completar (la )?compra|finalizar (la )?compra|comprar ya|autorizar (el )?cobro)\b/.test(n))
    return 'Un pago no es un paso: llega a la página de pago y espera con que «pago» (Aprobar pago). Juan paga en su aparato.';
  if (/\b(enviar|mandar|escribir|responder|contestar)(le|les)? (un |el |los )?(mensaje|whatsapp|correo|sms)\b/.test(n))
    return 'Un mensaje a alguien no es un paso: va por la acción mensaje (con Hora loca pasa por la guardia de envíos; sin ella, queda como propuesta).';
  return '';
}
var CUATRO_VACIAS_ = ' para como pero porque desde hasta sobre entre este esta estos estas cada todo toda todos todas donde cuando cual cuales quien hacer haga hago tiene tienen tener esto eso aqui alla solo mismo misma otro otra otros otras luego despues antes muy bien sirve objetivo paso pedido ';
/* Las palabras con peso de un texto, sin tildes y por su raíz (las primeras 5 letras): «hoteles» y «hotel» cuentan igual. */
function cuatroPalabras_(t) {
  var n = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ');
  var out = [];
  n.split(/\s+/).forEach(function (w) {
    if (w.length < 4 || CUATRO_VACIAS_.indexOf(' ' + w + ' ') >= 0) return;
    var r = w.length > 5 ? w.slice(0, 5) : w;
    if (out.indexOf(r) < 0) out.push(r);
  });
  return out;
}
/* Foco: el paso dice qué hace y por qué sirve; tiene que nombrar algo del objetivo (el del encargo o el del pedido). */
function cuatroFoco_(objetivos, paso, porque) {
  paso = String(paso || '').trim(); porque = String(porque || '').trim();
  if (paso.length < 3) return { ok: false, motivo: 'Falta el paso: qué vas a hacer.' };
  /* Sin porqué, el foco se mide con el paso solo (18-dic-2026: el Navegador del pedido de nacionalidad se trabó en 3 pasos
     por olvidar el campo porque; el modelo chico a veces lo omite). Un paso fuera del objetivo se sigue negando.
     Decisión 115 (docs/decisiones/115-los-4-retoman-lo-trabado.md) */
  if (porque.length < 8) porque = paso;
  var no = cuatroNoEsPaso_(paso + ' ' + porque); if (no) return { ok: false, motivo: no };
  var obj = cuatroPalabras_(objetivos.join(' ')), mio = cuatroPalabras_(paso + ' ' + porque);
  for (var i = 0; i < mio.length; i++) if (obj.indexOf(mio[i]) >= 0) return { ok: true };
  return { ok: false, motivo: 'Este paso no sirve al objetivo («' + cuatroCorta_(objetivos[0], 80) + '»): se niega.' };
}

/* Un informe (una fila de la hoja). tipo: terminado · apagado · tope · trabado · mensaje · cancelado. */
function cuatroInforme_(e, ahora, a, tipo, o) {
  o = o || {}; e.n = (Number(e.n) || 0) + 1;
  return { id: 'c4i' + ahora.toString(36) + '-' + e.n, ts: ahora, pedido: a ? a.pedido : (o.pedido || ''), rol: a ? a.rol : (o.rol || ''), tipo: tipo,
    objetivo: cuatroCorta_(a ? a.objetivo : o.objetivo, CUATRO_OBJ_MAX_), hecho: cuatroCorta_(o.hecho != null ? o.hecho : (a && a.paso ? a.paso + ' (' + a.progreso + ' %)' : ''), 600),
    pendiente: cuatroCorta_(o.pendiente != null ? o.pendiente : (a ? a.nota : ''), 600), motivo: cuatroCorta_(o.motivo, 200),
    gasto_usd: cuatroUsd_(a ? a.gasto : 0), ahorro_usd: cuatroUsd_(a ? a.ahorro : 0), a: cuatroCorta_(o.a, 120), texto: cuatroCorta_(o.texto, CUATRO_MSJ_MAX_), porque: cuatroCorta_(o.porque, 300) };
}

/* Al día: cambio de día (el gasto del día vuelve a 0), la bandera vencida y quien lleva 10 min sin paso nuevo (queda
   trabado y duerme). Corre antes de cada lectura y de cada cambio: la bandera vence sin disparador.
   SE QUEDAN ENCENDIDOS MIENTRAS HAYA TRABAJO (Juan, 18-dic-2026: «Los 4 no se deberían de apagar. Si yo les mandé algo,
   deberían quedarse encendidos todo el tiempo que sea necesario, a menos de que la apagada sea por algún motivo»). Antes:
   al vencer la hora, cuatroApagar_ convertía lo pendiente en informe «apagado» y el pedido moría (18-dic: 4 pedidos del
   trámite quedaron muertos, uno sin haber empezado). Ahora la hora vencida NUNCA apaga: con un pedido sin terminar
   (cuatroHayTrabajo_) la bandera sigue otra hora; sin nada pendiente, duermen solos (cuatroDormir_, sin gastar) y el
   siguiente pedido de Juan los despierta. Solo apagan un motivo real: Juan (Apagar o Cancelar), un tope de gasto (cierra
   ese pedido) o lo que necesita a Juan (su sí, su pago, una trabazón: la isla lo dice). Lo revisa .github/cuatro-pendiente.js.
   Decisión 104 (docs/decisiones/104-los-4-no-se-apagan-con-trabajo.md) */
function cuatroAlDia_(e, ahora, dia) {
  var inf = [];
  if (e.dia !== dia) { e.dia = dia; e.gasto_dia = 0; e.ahorro_dia = 0; }
  if (e.encendido && !cuatroEncendido_(e, ahora)) {
    if (cuatroHayTrabajo_(e)) { e.encendido.hasta = ahora + CUATRO_H_; e.encendido.sigue = (Number(e.encendido.sigue) || 0) + 1; }
    else cuatroDormir_(e, ahora);
  }
  if (cuatroEncendido_(e, ahora) && e.pedidos.some(function (p) { return p.estado === 'pendiente'; })) cuatroRetomar_(e, ahora);   // uno que no cupo en la cola, ahora
  CUATRO_ROLES_.forEach(function (r) {
    var a = e.agentes[r.rol];
    if (a.estado !== 'trabajando' || ahora - Number(a.ultimo || 0) < CUATRO_SIN_AVANCE_MIN_ * CUATRO_MIN_) return;
    /* Atasco técnico (nadie corrió su turno): se relanza solo una vez (la firma cambia y cuatroCon_ programa el tic); si
       vuelve a pasar, se traba con el motivo a la vista, sin pedirle nada a Juan (Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md)). */
    if (!a.reintento) { a.reintento = 1; a.ultimo = ahora; return; }
    inf.push(cuatroTrabar_(e, ahora, r.rol, 'No arrancó: ' + CUATRO_SIN_AVANCE_MIN_ + ' minutos sin un paso nuevo, aun después de relanzarlo.', '').informe);
  });
  /* El trámite que espera a Juan cierra a las CUATRO_NECESITO_H_ horas sin respuesta: su tarjeta lleva «Qué necesito» (lo
     guardó cuatroLAfuera_) y queda en los informes; «trabado» y no «pendiente», que se retoma solo (Decisión 104). */
  var co = e.agentes.coordinador;
  (e.pedidos || []).filter(function (p) {
    var esp = p.aparte ? p.aparte.espera : co.pedido === p.id && co.estado === 'durmiendo' ? co.espera : null;
    return p.estado === 'en_curso' && cuatroNecesitoEspera_(esp) && ahora - Number(esp.desde || 0) > CUATRO_NECESITO_H_ * CUATRO_H_;
  }).forEach(function (p) { inf = inf.concat(cuatroCerrarPedido_(e, ahora, p.id, 'trabado', 'Pasaron ' + CUATRO_NECESITO_H_ + ' h sin tu respuesta en el trámite.').informes); });
  return inf;
}
/* Un pedido vivo: en curso o pendiente (apagados a medias por Juan; retoma al encender). Solo «Cancelar» lo cierra. */
function cuatroVivo_(p) { return !!p && (p.estado === 'en_curso' || p.estado === 'pendiente' || !!p.aparte); }
/* ¿Queda trabajo? Un pedido vivo, alguien activo o algo en la cola: con trabajo, la hora vencida no los apaga. */
function cuatroHayTrabajo_(e) {
  return e.cola.length > 0 || e.pedidos.some(cuatroVivo_) || CUATRO_ROLES_.some(function (r) { return cuatroActivo_(e.agentes[r.rol]); });
}
/* Sin nada pendiente: duermen (la bandera abajo, sin gastar) y el siguiente pedido de Juan los despierta (cuatroLanzarPedido_). */
function cuatroDormir_(e, ahora) {
  e.encendido = null; e.ultimo_apagado = { ts: ahora, por: 'Hub', motivo: 'Sin pedidos pendientes: duermen sin gastar.', dormir: 1 };
}
/* RETOMAR (Decisión 104): al encender, cada pedido pendiente sigue desde donde iba, no de cero. Los que se apagaron a medias
   vuelven a su estado (cuatroApagadoRestaurar_); las partes del plan sin dueño vuelven a la cola; y si su Coordinador no
   está, entra uno con la nota de lo que ya se hizo. Lo que no cabe en la cola queda «pendiente» y se intenta en el
   siguiente cuatroAlDia_. → cuántos retomaron */
function cuatroRetomar_(e, ahora) {
  var n = 0;
  e.pedidos.forEach(function (p) {
    if (p.estado !== 'pendiente' && !(p.estado === 'apagado' && cuatroApagadosDe_(e, p.id).length)) return;
    if (p.plan && !Array.isArray(p.plan.partes)) { p.plan_antes = p.plan; delete p.plan; }   // un plan guardado sin sus partes: el Coordinador planea otra vez, con la nota
    cuatroApagadoRestaurar_(e, ahora, p);
    var en = function (rol) { var a = e.agentes[rol]; return a.pedido === p.id && cuatroActivo_(a); };
    var cola = function (q) { return e.cola.some(function (c) { return c.pedido === p.id && (!q || q(c)); }); };
    (p.plan && p.plan.partes || []).forEach(function (pt) {
      if (pt.estado === 'tomada' && pt.dueno && en(pt.dueno)) return;
      if ((pt.estado === 'libre' || pt.estado === 'tomada') && !cola(function (c) { return c.parte === pt.id; }) && e.cola.length < CUATRO_COLA_MAX_) {
        pt.estado = 'libre'; pt.dueno = '';
        var c = { pedido: p.id, rol: pt.rol, objetivo: pt.objetivo || p.objetivo, creado: ahora, parte: pt.id };
        if (pt.esp) { c.esp = pt.esp; c.espn = pt.espn || pt.esp; }
        e.cola.push(c);
      }
    });
    if (!en('coordinador') && !p.aparte && !cola(function (c) { return c.rol === 'coordinador'; })) {
      var ya = p.pend && p.pend.hecho ? ' Ya tenía: ' + p.pend.hecho : '';
      var antes = p.retomas && p.pend && p.pend.motivo ? ' La vez anterior se trabó: ' + p.pend.motivo + ' Esta vez: planear (repartir en el plan, no aparte) y dormir esperando al equipo.' : '';   // Decisión 115
      var r = cuatroEncargar_(e, ahora, { pedido: p.id, rol: 'coordinador', objetivo: p.objetivo, creado: ahora,
        nota: cuatroCorta_('Retoma un pedido que quedó pendiente (no empieces de cero).' + antes + ya + (p.plan ? ' El plan ya está: junta lo que entreguen.' : ''), CUATRO_NOTA_MAX_) });
      if (!r.ok) { p.estado = 'pendiente'; return; }
    }
    p.estado = 'en_curso'; delete p.pend; delete p.tj; n++;
  });
  return n;
}
/* Los que quedaron apagados a medias en un pedido (cuatroApagadoMarcar_). */
function cuatroApagadosDe_(e, pedidoId) {
  return CUATRO_ROLES_.map(function (r) { return e.agentes[r.rol]; }).filter(function (a) { return a && a.estado === 'apagado' && a.apagado && (!pedidoId || a.pedido === pedidoId); });
}
/* Cada uno vuelve a lo que tenía (estado, espera y paso). Lo que pide el correo o una contraseña no se retoma: queda
   parcial y lo trae Alma (Decisión 080). → los nombres de los que no retoman */
function cuatroApagadoRestaurar_(e, ahora, ped) {
  var alma = [];
  cuatroApagadosDe_(e, ped.id).forEach(function (a) {
    var s = a.apagado, pt = cuatroPlanParte_(ped, a.parte);
    if (a.rol !== 'coordinador' && typeof cuatroBasePrivado_ === 'function' && cuatroBasePrivado_(a.objetivo + ' ' + s.paso)) {
      if (pt) { pt.estado = 'trabada'; pt.parcial = 1; }
      alma.push(cuatroRol_(a.rol).nombre); e.agentes[a.rol] = cuatroLibre_(a.rol); return;
    }
    a.estado = s.estado || 'trabajando'; a.espera = s.espera || null; if (a.espera) a.espera.desde = ahora;
    a.paso = cuatroCorta_('Retoma: ' + (s.paso || a.objetivo), 160); a.ultimo = ahora; a.rep = null; delete a.apagado;
  });
  return alma;
}

function cuatroEncender_(e, ahora, topes, por, horas) {
  if (cuatroEncendido_(e, ahora)) return { ok: true, ya: true, hasta: e.encendido.hasta, que: 'Ya estaban encendidos.' };
  var h = Number(horas) || topes.horas;
  e.encendido = { desde: ahora, hasta: ahora + h * CUATRO_H_, por: cuatroCorta_(por, 60) };
  var ret = cuatroRetomar_(e, ahora);   // primero lo pendiente, desde donde iba (Decisión 104)
  CUATRO_ROLES_.forEach(function (r) { var x = e.agentes[r.rol].estado; if (x === 'terminado' || x === 'apagado') e.agentes[r.rol] = cuatroLibre_(r.rol); });
  return { ok: true, hasta: e.encendido.hasta, retomados: ret, que: 'Encendidos.' + (ret ? ' Retoman ' + ret + (ret === 1 ? ' pedido pendiente' : ' pedidos pendientes') + ' desde donde iban.' : '') };
}
/* «Una hora más» a un toque: suma 1 h a lo que queda; apagados, los enciende por 1 h. Nunca más del tope de horas. */
function cuatroUnaHoraMas_(e, ahora, topes, por) {
  if (!cuatroEncendido_(e, ahora)) return cuatroEncender_(e, ahora, topes, por, 1);
  e.encendido.hasta = Math.min(Number(e.encendido.hasta) + CUATRO_H_, ahora + CUATRO_LIMITES_.horas[1] * CUATRO_H_);
  return { ok: true, hasta: e.encendido.hasta, que: 'Una hora más.' };
}
/* Apagar todo de golpe (Juan: Apagar): baja la bandera; cada agente activo queda «apagado» a medias (guarda lo que hacía) y
   lo suyo queda como informe; la cola también. Los pedidos sin terminar quedan «pendiente» con su nota y retoman solos al
   encender (cuatroRetomar_); solo «Cancelar» los cierra (Decisión 104). cancelar: las tareas de afuera que esperaban (la
   del Departamento de Navegación), para cancelarlas. */
function cuatroApagar_(e, ahora, por, motivo) {
  var inf = [], cancelar = [], hecho = {};
  CUATRO_ROLES_.forEach(function (r) {
    var a = e.agentes[r.rol]; if (!cuatroActivo_(a)) return;
    if (a.espera && a.espera.que === 'pagina' && a.espera.ref) cancelar.push({ rol: a.rol, ref: a.espera.ref });
    inf.push(cuatroInforme_(e, ahora, a, 'apagado', { pendiente: a.nota || a.objetivo, motivo: motivo }));
    if (a.pedido && (a.nota || a.paso)) hecho[a.pedido] = (hecho[a.pedido] ? hecho[a.pedido] + ' · ' : '') + cuatroRol_(a.rol).nombre + ': ' + cuatroCorta_(a.nota || a.paso, 140);
    cuatroApagadoMarcar_(a, ahora);   // nunca «terminado» con su último paso a la vista
  });
  e.cola.forEach(function (c) { if (!cuatroVuelve_(e, c)) inf.push(cuatroInforme_(e, ahora, null, 'apagado', { pedido: c.pedido, rol: c.rol, objetivo: c.objetivo, hecho: 'No empezó: esperaba en la cola.', pendiente: c.objetivo, motivo: motivo })); });
  e.cola = [];
  e.pedidos.forEach(function (p) {
    var ap = p.aparte ? cuatroCorta_(p.aparte.nota, 140) : '';
    var i = cuatroAparteCierra_(e, ahora, p, 'apagado', motivo); if (i) inf.push(i);
    if (p.estado === 'en_curso') { p.estado = 'pendiente'; p.pend = { ts: ahora, motivo: cuatroCorta_(motivo, 120), hecho: cuatroCorta_([ap ? 'Coordinador: ' + ap : '', hecho[p.id] || ''].filter(Boolean).join(' · '), 300) }; }
  });
  e.encendido = null; e.ultimo_apagado = { ts: ahora, por: cuatroCorta_(por, 60), motivo: cuatroCorta_(motivo, 120) };
  var n = e.pedidos.filter(function (p) { return p.estado === 'pendiente'; }).length;
  return { ok: true, informes: inf, cancelar: cancelar, pendientes: n, que: 'Apagados.' + (n ? ' ' + n + (n === 1 ? ' pedido quedó pendiente' : ' pedidos quedaron pendientes') + ': retoman al encender, desde donde iban.' : '') };
}
/* APAGADO A MEDIAS (Juan, 17-dic-2026: entró a ver Los 4 y los encontró apagados con «Accedo al correo… en Safari» como
   último paso; lo leyó como «se quedaron trabados y nunca avanzaron»). Se acabó su hora (o los apagaron) sin terminar: el
   agente queda en su propio estado, «apagado», con el paso «Se apagaron a las 2:50 p. m. sin terminar · quedó: …», y guarda
   en a.apagado lo que hacía (estado, espera, paso) para retomarlo. Su pestaña va a la Base con «Seguir» (los enciende 1 h y
   retoma; cuatroApagadoSeguir_) y «Darla por hecha» (cuatroApagadoHecha_). Nunca «terminado» con el progreso a medias:
   lo revisa .github/cuatro-base.js. Decisión 083 (docs/decisiones/083-base-de-los-4.md) */
function cuatroApagadoMarcar_(a, ahora) {
  var esp = a.espera && a.espera.que !== 'pagina' ? a.espera : null;   // la pestaña que esperaba se cancela: al volver, trabaja
  a.apagado = { ts: ahora, estado: esp ? a.estado : (a.estado === 'durmiendo' ? 'trabajando' : a.estado), espera: esp, paso: cuatroCorta_(a.paso, 160),
    ref: a.espera && a.espera.ref ? String(a.espera.ref) : '', base: 0 };
  a.estado = 'apagado'; a.espera = null;
  a.paso = cuatroApagadoTexto_(ahora, a.nota || a.objetivo);
}
function cuatroApagadoHora_(ts) {
  if (typeof horaPantalla_ === 'function') return horaPantalla_(ts);   // 12 horas, la zona de Juan (horapantalla.js)
  var d = new Date(ts); return (d.getUTCHours() % 12 || 12) + ':' + ('0' + d.getUTCMinutes()).slice(-2) + (d.getUTCHours() < 12 ? ' a. m.' : ' p. m.');
}
function cuatroApagadoTexto_(ts, pendiente) { return 'Se apagaron a las ' + cuatroApagadoHora_(ts) + ' sin terminar · quedó: ' + (cuatroCorta_(pendiente, 90) || 'su encargo'); }
/* La cabecera de Los 4 (la vista de las Sesiones, la píldora y la isla): '' si no hay nada que decir. Apagados con pedidos
   pendientes, lo dice claro: nunca mueren en silencio (Decisión 104). */
function cuatroApagadoCabecera_(e) {
  var n = e.encendido ? 0 : (e.pedidos || []).filter(function (p) { return p.estado === 'pendiente'; }).length;
  if (n) return 'Los 4 están apagados' + (e.ultimo_apagado && e.ultimo_apagado.por ? ' (' + e.ultimo_apagado.por + ')' : '') + ' con ' + n + (n === 1 ? ' pedido pendiente' : ' pedidos pendientes') + ': toca Encender y retoman donde iban';
  var a = cuatroApagadosDe_(e, '')[0];
  return a ? 'Se apagaron a las ' + cuatroApagadoHora_(a.apagado.ts) + ' sin terminar · «Seguir» o «Darla por hecha» en su pestaña' : '';
}

function cuatroEmpezar_(e, ahora, c, quien) {
  quien = quien || c.rol;
  var ped = cuatroPedido_(e, c.pedido);
  /* Un pedido que cedió su lugar vuelve como estaba (dormido esperando a su equipo, con su nota): no empieza de cero. */
  if (ped && ped.aparte && quien === 'coordinador') { var v = e.agentes[quien] = cuatroDeAparte_(ped); delete ped.aparte; return v; }
  var a = cuatroLibre_(quien);
  a.estado = 'trabajando'; a.pedido = c.pedido; a.objetivo = c.objetivo; a.paso = 'Empezando'; a.desde = ahora; a.ultimo = ahora;
  if (c.parte) a.parte = c.parte;
  if (c.nota) a.nota = cuatroCorta_(c.nota, CUATRO_NOTA_MAX_);   // un reintento desde la Base trae lo que ya tenía (cuatrobase.js)
  if (c.esp) { a.esp = c.esp; a.espn = c.espn || c.esp; }   // el sombrero de un especialista de la Agencia para esta parte (agencia.js, Decisión 072)
  if (quien !== c.rol) a.como = c.rol;   // ayuda con la parte de otro rol (CUATRO_AYUDA_): sus pasos y herramientas son los de ese rol
  e.agentes[quien] = a;
  var pt = cuatroPlanParte_(ped, c.parte);
  if (pt) { pt.estado = 'tomada'; pt.dueno = quien; pt.desde = ahora; }
  return a;
}
/* Un encargo para un rol: si está libre (o terminó), empieza; si es una parte del plan y su rol está ocupado, la toma un rol
   que puede ayudar y está libre; si no, a la cola (máximo 5). */
function cuatroEncargar_(e, ahora, c) {
  var quien = cuatroQuien_(e, c);
  if (quien) { cuatroEmpezar_(e, ahora, c, quien); return { ok: true, empezo: true, quien: quien }; }
  if (e.cola.length >= CUATRO_COLA_MAX_) return { ok: false, error: 'La cola está llena (' + CUATRO_COLA_MAX_ + '): espera a que terminen.' };
  e.cola.push(c);
  return { ok: true, en_cola: true, posicion: e.cola.length };
}
/* ¿Quién toma este encargo ya? Su rol si está libre; si es una parte del plan, también un rol que puede ayudar
   (CUATRO_AYUDA_) y que el pedido permite. '' = nadie (a la cola). */
function cuatroQuien_(e, c) {
  if (!cuatroActivo_(e.agentes[c.rol])) return c.rol;
  if (!c.parte) return '';
  var ped = cuatroPedido_(e, c.pedido);
  return (CUATRO_AYUDA_[c.rol] || []).filter(function (r) { return !cuatroActivo_(e.agentes[r]) && !(ped && ped.roles && ped.roles.indexOf(r) < 0); })[0] || '';
}

/* ── Plan antes de ejecutar y partes del plan (Juan, 13-dic-2026: «debe haber un proceso donde alguien revise, planifique
   la mejor ruta y después ejecute» y «a todos a trabajar en lo mismo»; specs/2026-12-13-alma-orquestadora, T2 y T5).
   El Coordinador pone el plan con un solo llamado (planear, cuatrolanzar.js) después de que caminoRevisar_ (caminos.js)
   lo revisa. Cada parte tiene dueño y estado (libre, tomada, hecha, trabada, cerrada): nada se hace dos veces. Un agente
   libre toma la parte libre de su rol o la de un rol al que puede ayudar (el Buscador y el Navegador navegan los dos con su
   pestaña). Si el aparato de una parte deja de latir, la parte vuelve a la cola (cuatroDevolver_, desde sesiones.js). ── */
var CUATRO_PARTES_PLAN_MAX_ = 10, CUATRO_PARTE_OBJ_MAX_ = 160, CUATRO_PLAN_TEXTO_MAX_ = 160;
var CUATRO_AYUDA_ = { navegador: ['buscador'], buscador: ['navegador'] };
function cuatroPlanParte_(ped, id) {
  var L = id && ped && ped.plan && ped.plan.partes || [];
  for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
  return null;
}
/* Poner el plan ya revisado (caminoRevisar_ lo limpió): crea las partes y las encarga. → { ok, partes, empezaron, en_cola } */
function cuatroPlanPoner_(e, ahora, pedidoId, plan) {
  var ped = cuatroPedido_(e, pedidoId); if (!ped) return { ok: false, error: 'Ese pedido no está.' };
  if (ped.plan && !ped.plan.solo_previos) return { ok: false, error: 'El pedido ya tiene plan: para algo más, repartir.' };
  /* Los pasos previos del trámite (cuatroPreviosPoner_) ya trabajan: lo que el Coordinador planea se suma a ese plan y una
     parte que repite un previo no entra dos veces. Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) */
  var previos = (ped.previos || []).map(function (x) { return x.o; });
  var partes = (plan && plan.partes || []).filter(function (x) { return !previos.some(function (o) { return cuatroRepiteParte_(o, x && x.objetivo); }); }).slice(0, CUATRO_PARTES_PLAN_MAX_);
  if (!partes.length && !(ped.plan && ped.plan.solo_previos)) return { ok: false, error: 'Un plan sin partes no reparte nada.' };
  var libres = CUATRO_ROLES_.filter(function (r) { return r.rol !== 'coordinador' && !cuatroActivo_(e.agentes[r.rol]); }).length;
  if (e.cola.length + Math.max(0, partes.length - libres) > CUATRO_COLA_MAX_) return { ok: false, error: 'No caben tantas partes en la cola: junta partes.' };
  var antes = ped.plan && ped.plan.solo_previos ? ped.plan : null;
  ped.plan = { texto: cuatroCorta_(plan.texto, CUATRO_PLAN_TEXTO_MAX_), camino: cuatroCorta_(plan.camino, 12), ts: ahora, n: antes ? antes.n : 0, partes: antes ? antes.partes : [] };
  /* Un pedido que se retomó (cuatroAPendiente_ guardó su plan en plan_antes): sus previos sin terminar vuelven a salir. */
  if (!antes && (ped.previos || []).length) cuatroPreviosEncargar_(e, ahora, ped);
  var emp = 0, cola = 0;
  partes.forEach(function (x) { var r = cuatroPlanEncargar_(e, ahora, ped, x.rol, x.objetivo, x.aparato, x.especialista); if (r.empezo) emp++; else if (r.en_cola) cola++; });
  return { ok: true, partes: ped.plan.partes.length, empezaron: emp, en_cola: cola };
}
/* ── PASOS PREVIOS DEL TRÁMITE (Juan, 18-dic-2026: «se detecta el paso previo y se empieza a ejecutar ese paso previo de
   inmediato, sin esperar a terminar toda la investigación»; la investigación de la nacionalidad tardó días y nunca empezó
   los antecedentes). Al llegar el pedido con su Plan del trámite, cada previo (tramitePrevios_, tramiteplan.js) sale YA
   como su propia parte, antes de que el Coordinador planee lo demás: el plan nace con solo_previos y el Coordinador lo
   completa (cuatroPlanPoner_). Si el pedido se retoma sin plan, sus previos sin terminar vuelven a salir.
   Decisión 124 (docs/decisiones/124-tramites-con-paso-previo.md) ── */
function cuatroPreviosPoner_(e, ahora, pedidoId, previos) {
  var ped = cuatroPedido_(e, pedidoId); if (!ped) return { ok: false, error: 'Ese pedido no está.' };
  var L = (Array.isArray(previos) ? previos : []).filter(function (x) { return x && cuatroRol_(x.rol) && x.rol !== 'coordinador' && String(x.objetivo || '').trim().length >= 8; }).slice(0, 3);
  if (!L.length) return { ok: true, partes: 0 };
  if (ped.plan) return { ok: false, error: 'El pedido ya tiene plan.' };
  ped.previos = L.map(function (x) { return { i: Number(x.i) || 0, rol: x.rol, o: cuatroCorta_(x.objetivo, CUATRO_PARTE_OBJ_MAX_) }; });
  ped.plan = { texto: 'Primero los pasos previos', camino: 'previos', ts: ahora, n: 0, partes: [], solo_previos: 1 };
  return cuatroPreviosEncargar_(e, ahora, ped);
}
function cuatroPreviosEncargar_(e, ahora, ped) {
  var hechas = ((ped.plan_antes && ped.plan_antes.partes) || []).filter(function (x) { return x.previo != null && x.estado === 'hecha'; }).map(function (x) { return x.previo; });
  var emp = 0, n = 0;
  (ped.previos || []).forEach(function (x) {
    if (hechas.indexOf(x.i) >= 0 || ped.plan.partes.some(function (pt) { return pt.previo === x.i; })) return;
    var r = cuatroPlanEncargar_(e, ahora, ped, x.rol, x.o, '', '', x.i);
    if (r.ok !== false) { n++; if (r.empezo) emp++; }
  });
  return { ok: true, partes: n, empezaron: emp };
}
/* ¿La parte que planea el Coordinador repite un previo? (las mismas palabras, como cuatroMismoPedido_) */
function cuatroRepiteParte_(a, b) {
  var A = cuatroPalabras_(a).filter(function (w) { return ['previ', 'trami', 'reune', 'requi', 'enlac', 'ofici', 'borra', 'donde', 'juan'].indexOf(w) < 0; }), B = cuatroPalabras_(b);
  if (!A.length || !B.length) return false;
  return A.filter(function (w) { return B.indexOf(w) >= 0; }).length / Math.min(A.length, B.length) >= 0.6;
}
/* esp: el id de un especialista de la Agencia (agencia.js) que el Coordinador eligió para esta parte, o vacío. Decisión 072. */
/* { id, nombre } o el id solo → { id, n } (n: el nombre que se muestra, «con el sombrero de …»), o null. */
function cuatroEspDe_(x) { var id = String(x && x.id || x || ''); return /^[a-z0-9][a-z0-9-]{2,79}$/.test(id) ? { id: id, n: cuatroCorta_(x.nombre || id, 60) } : null; }
function cuatroPlanEncargar_(e, ahora, ped, rol, objetivo, aparato, esp, previo) {
  if (ped.plan.partes.length >= CUATRO_PARTES_PLAN_MAX_) return { ok: false, error: 'El plan ya tiene ' + CUATRO_PARTES_PLAN_MAX_ + ' partes.' };
  ped.plan.n = (Number(ped.plan.n) || 0) + 1;
  var p = { id: 'pt' + ped.plan.n, rol: rol, objetivo: cuatroCorta_(objetivo, CUATRO_PARTE_OBJ_MAX_), aparato: /^(ipad|iphone)$/.test(String(aparato || '')) ? aparato : '', estado: 'libre', dueno: '', desde: 0, devuelta: 0 };
  var es = cuatroEspDe_(esp), c = { pedido: ped.id, rol: rol, objetivo: objetivo, creado: ahora, parte: p.id };
  if (es) { p.esp = c.esp = es.id; p.espn = c.espn = es.n; }
  if (previo != null) p.previo = Number(previo) || 0;   // un paso previo del trámite (su número en el plan; Decisión 124)
  ped.plan.partes.push(p);
  var r = cuatroEncargar_(e, ahora, c);
  if (!r.ok) ped.plan.partes.pop();   // la cola llena: la parte no queda
  return r;
}
/* Nadie libre mientras haya partes sin dueño: cada agente libre toma de la cola lo de su rol o la parte a la que ayuda. */
function cuatroOcupar_(e, ahora) {
  var n = 0;
  CUATRO_ROLES_.forEach(function (r) {
    if (r.rol === 'coordinador' || cuatroActivo_(e.agentes[r.rol])) return;
    var c = cuatroDeLaCola_(e, r.rol); if (c) { cuatroEmpezar_(e, ahora, c, r.rol); n++; }
  });
  return n + (cuatroCeder_(e, ahora) ? 1 : 0);
}

/* ── CEDER EL LUGAR (Juan, 13-dic-2026: «Cuando haya una tarea que se quede trabada por algún tema, deben haber […] otros
   agentes que tengan otras tareas en cola, que estaban esperando turno»; specs/2026-12-13-cola-del-carril, T1).
   Antes: quien dormía seguía contando como ocupado; el Coordinador dormía esperando a su equipo, el equipo esperaba a
   Juan y el pedido siguiente se quedaba en la cola hasta que Juan contestara o se acabara la hora.
   Ahora UNA sola función decide quién cede (cuatroCede_): el pedido cuyo Coordinador duerme esperando a su equipo, con
   TODO su equipo esperando a Juan (su sí, su pago, la pantalla que le toca) o trabado, y con otro pedido en la cola.
   Ceder (cuatroCeder_) guarda al Coordinador en ped.aparte (la nota recortada) y el siguiente pedido toma su lugar. El
   agente que espera a Juan NO se mueve: su pestaña queda como está, con su página lista, y el pedido nuevo navega en la
   otra pestaña del mismo carril (el Buscador ayuda con las partes del Navegador y al revés, CUATRO_AYUDA_).
   Volver (cuatroVolver_, desde cuatroDespertar_): cuando Juan responde, su agente despierta en su pestaña y el pedido
   vuelve AL FRENTE: con el lugar del Coordinador libre, ya; ocupado, al frente de la cola, sin interrumpir a quien
   trabaja (cuatroEmpezar_ lo restaura como estaba, con su nota: nada se repite).
   Máximo CUATRO_APARTE_MAX_ apartados; viven en su propia propiedad (cuatroPartes_) para que el estado siempre quepa.
   Apagar y cerrar un pedido los cierran con su informe (cuatroAparteCierra_). Sin rebanadas de tiempo ni contador de
   fallos nuevo; la pausa, el permiso y los pagos no cambian. ── */
function cuatroCede_(e) {
  var co = e.agentes.coordinador, id = co.pedido, ped = cuatroPedido_(e, id);
  /* El trámite que espera a Juan («necesito») también cede: no frena la cola (Decisión 124). */
  var juan = co.estado === 'durmiendo' && cuatroNecesitoEspera_(co.espera);
  if (!ped || co.estado !== 'durmiendo' || !co.espera || (co.espera.que !== 'agente' && !juan)) return null;
  var sig = e.cola.filter(function (c) { return c.rol === 'coordinador'; })[0]; if (!sig) return null;   // nadie espera turno: no hace falta ceder
  /* Máximo 2 apartados; si el que entra es uno que vuelve, la cuenta no sube. */
  if (e.pedidos.filter(function (p) { return p.aparte; }).length - (cuatroVuelve_(e, sig) ? 1 : 0) >= CUATRO_APARTE_MAX_) return null;
  if (juan) return ped;
  var eq = CUATRO_ROLES_.map(function (r) { return e.agentes[r.rol]; }).filter(function (x) { return x.rol !== 'coordinador' && x.pedido === id && cuatroActivo_(x); });
  return eq.length && eq.every(function (x) { return cuatroEsperaJuan_(x) || x.estado === 'trabado'; }) ? ped : null;   // trabado: su espera es «tecnico» (Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md))
}
function cuatroCeder_(e, ahora) {
  var ped = cuatroCede_(e), co = e.agentes.coordinador; if (!ped) return null;
  ped.aparte = { nota: cuatroCorta_(co.nota, CUATRO_APARTE_NOTA_), paso: co.paso, progreso: co.progreso, gasto: co.gasto, ahorro: co.ahorro, contexto: co.contexto, desde: co.desde, ultimo: ahora };
  if (cuatroNecesitoEspera_(co.espera)) ped.aparte.espera = co.espera;   // vuelve esperando a Juan, como estaba
  cuatroEmpezar_(e, ahora, cuatroDeLaCola_(e, 'coordinador'));
  return ped;
}
/* El Coordinador de un pedido apartado, como estaba: dormido esperando a su equipo, con su nota y su gasto. */
function cuatroDeAparte_(ped) {
  var a = cuatroLibre_('coordinador'), x = ped.aparte;
  Object.keys(x).forEach(function (k) { a[k] = x[k]; });
  a.estado = 'durmiendo'; a.pedido = ped.id; a.objetivo = ped.objetivo; a.espera = x.espera || { que: 'agente', ref: ped.id, desde: a.ultimo };
  if (x.listo) { a.estado = 'trabajando'; a.espera = null; a.ultimo = Date.now(); a.nota = cuatroCorta_(CUATRO_NECESITO_DESPIERTA_, CUATRO_NOTA_MAX_); }   // Juan respondió mientras estaba apartado
  delete a.listo;
  return a;
}
/* «Ya lo hice» / «Listo, sigue» para el trámite que espera a Juan. → { como: 'despierta' (el que llama usa sesDespertar_ con
   ref) | 'vuelve' (apartado: vuelve al frente y sigue) | 'apagado' (sigue al tocar «Seguir») | 'nadie', ref, pedido } */
function cuatroNecesitoListo_(e, ahora) {
  var co = e.agentes.coordinador;
  if (co && co.estado === 'durmiendo' && cuatroNecesitoEspera_(co.espera)) return { como: 'despierta', ref: co.espera.ref, pedido: co.pedido };
  if (co && co.estado === 'apagado' && co.apagado && cuatroNecesitoEspera_(co.apagado.espera)) {
    co.apagado.espera = null; co.apagado.estado = 'trabajando'; co.nota = cuatroCorta_(CUATRO_NECESITO_DESPIERTA_, CUATRO_NOTA_MAX_);
    return { como: 'apagado', pedido: co.pedido };
  }
  var ped = (e.pedidos || []).filter(function (p) { return p.aparte && cuatroNecesitoEspera_(p.aparte.espera); })[0];
  if (ped) { ped.aparte.listo = ahora; cuatroVolver_(e, ahora, ped); return { como: 'vuelve', pedido: ped.id }; }
  return { como: 'nadie' };
}
/* ¿Este encargo de la cola es un pedido apartado que vuelve? (no «empieza»: se restaura) */
function cuatroVuelve_(e, c) { return c.rol === 'coordinador' && !!(cuatroPedido_(e, c.pedido) || {}).aparte; }
/* Juan respondió: el pedido apartado vuelve al frente (ver arriba). */
function cuatroVolver_(e, ahora, ped) {
  if (!ped || !ped.aparte) return;
  var c = { pedido: ped.id, rol: 'coordinador', objetivo: cuatroCorta_(ped.objetivo, 80), creado: ahora };
  if (!cuatroActivo_(e.agentes.coordinador)) cuatroEmpezar_(e, ahora, c);
  else if (!e.cola.some(function (x) { return x.pedido === ped.id && x.rol === 'coordinador'; })) e.cola.unshift(c);
}
/* Un pedido apartado que se cierra (apagar, tope, trabado): su Coordinador entrega su informe con lo pendiente. */
function cuatroAparteCierra_(e, ahora, ped, tipo, motivo) {
  if (!ped || !ped.aparte) return null;
  var a = cuatroDeAparte_(ped); delete ped.aparte;
  return cuatroInforme_(e, ahora, a, tipo, { pendiente: a.nota || a.objetivo, motivo: motivo });
}
/* Lo siguiente de la cola para un rol: lo suyo primero; si no, una parte del plan a la que puede ayudar. */
function cuatroDeLaCola_(e, rol) {
  for (var i = 0; i < e.cola.length; i++) if (e.cola[i].rol === rol) return e.cola.splice(i, 1)[0];
  for (var j = 0; j < e.cola.length; j++) {
    var c = e.cola[j], ped = cuatroPedido_(e, c.pedido);
    if (c.parte && (CUATRO_AYUDA_[c.rol] || []).indexOf(rol) >= 0 && !(ped && ped.roles && ped.roles.indexOf(rol) < 0)) return e.cola.splice(j, 1)[0];
  }
  return null;
}
/* El aparato de la parte dejó de latir (sesiones.js, sesVencidos_): el agente que dormía esperando ese paso entrega lo que
   tenía y la parte vuelve a la cola (adelante); la toma quien esté libre, en un aparato que late. */
function cuatroDevolver_(e, ahora, rol, ref, motivo) {
  var a = e.agentes[rol];
  if (!a || !a.parte || a.estado !== 'durmiendo' || !a.espera || a.espera.ref !== ref) return { ok: false };
  var t = cuatroTerminar_(e, ahora, rol, { tipo: 'devuelta', motivo: motivo, pendiente: a.objetivo, forzar: true });
  return { ok: !!t.ok, devuelta: true, informe: t.informe, siguiente: t.siguiente };
}
function cuatroObjetivo_(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if (t.length < 8) return { ok: false, error: 'Falta el objetivo: qué hay que lograr, en una frase.' };
  if (t.length > CUATRO_OBJ_MAX_) return { ok: false, error: 'El objetivo es muy largo (máximo ' + CUATRO_OBJ_MAX_ + ' letras): resúmelo.' };
  var s = cuatroSecreto_(t); if (s) return { ok: false, error: s };
  return { ok: true, texto: t };
}
/* Un pedido nuevo: lo toma el Coordinador (o espera en la cola si está ocupado). Solo con la bandera arriba.
   opc (T4): tope_usd (un tope propio, más bajo que el de la tarea: la prueba real del robot usa 0,30), roles (a quién
   puede repartir el Coordinador; la prueba real, solo al Buscador) y prueba (sin mensajes). */
function cuatroPedir_(e, ahora, objetivo, origen, opc) {
  opc = opc || {};
  if (!cuatroEncendido_(e, ahora)) return { ok: false, error: 'Los 4 Fantásticos están apagados: enciéndelos primero.' };
  var o = cuatroObjetivo_(objetivo); if (!o.ok) return o;
  e.n = (Number(e.n) || 0) + 1;
  var p = { id: 'c4p' + ahora.toString(36) + '-' + e.n, objetivo: o.texto, creado: ahora, origen: cuatroCorta_(origen, 30), estado: 'en_curso', gasto: 0, ahorro: 0, privado: 1 };   // nace privado; solo cuatroLanzarPedido_ lo pone en 0. Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md)
  if (Number(opc.tope_usd) > 0) p.tope = cuatroUsd_(Math.min(Number(opc.tope_usd), CUATRO_LIMITES_.tope_tarea_usd[1]));
  if (Array.isArray(opc.roles)) p.roles = opc.roles.filter(function (r) { return r !== 'coordinador' && !!cuatroRol_(r); });
  if (opc.prueba) p.prueba = 1;
  if (opc.tramite) p.tramite = 1;   // un trámite: se hace, no se investiga (caminoEsTramite_, caminos.js; Decisión 124)
  if (cuatroEspDe_(opc.especialista)) p.esp = opc.especialista;   // el que Alma ya eligió (agencia.js): el Coordinador lo ve primero
  var r = cuatroEncargar_(e, ahora, { pedido: p.id, rol: 'coordinador', objetivo: o.texto, creado: ahora });
  if (!r.ok) return r;
  /* Se olvidan los cerrados más viejos; uno vivo (trabajando, en la cola, apartado o pendiente) nunca. */
  e.pedidos.push(p); var sobra = e.pedidos.length - CUATRO_PEDIDOS_MAX_;
  if (sobra > 0) e.pedidos = e.pedidos.filter(function (q) { return cuatroVivo_(q) || sobra-- <= 0; });   // uno pendiente tampoco (Decisión 104)
  return { ok: true, pedido: p.id, en_cola: !!r.en_cola, posicion: r.posicion || 0 };
}
/* El Coordinador le da una parte del pedido a otro rol. La parte tiene que servir al pedido (foco). */
function cuatroAsignar_(e, ahora, rol, objetivo, esp) {
  var co = e.agentes.coordinador;
  if (co.estado !== 'trabajando') return { ok: false, error: 'Solo el Coordinador trabajando reparte el pedido.' };
  if (!cuatroRol_(rol) || rol === 'coordinador') return { ok: false, error: 'rol: buscador, navegador o revisor.' };
  var pd = cuatroPedido_(e, co.pedido);
  if (pd && pd.roles && pd.roles.indexOf(rol) < 0) return { ok: false, error: 'En este pedido solo se reparte a: ' + (pd.roles.join(', ') || 'nadie') + '.' };
  var o = cuatroObjetivo_(objetivo); if (!o.ok) return o;
  var f = cuatroFoco_([co.objetivo], o.texto, 'Parte del pedido: ' + o.texto);
  if (!f.ok) return { ok: false, error: f.motivo };
  if (pd && pd.plan) return cuatroPlanEncargar_(e, ahora, pd, rol, o.texto, '', esp);   // con plan: otra parte del plan (dueño y estado)
  return cuatroEncargar_(e, ahora, { pedido: co.pedido, rol: rol, objetivo: o.texto, creado: ahora });
}

/* Antes de cada paso: la bandera, los topes y el foco. p = { paso, porque, progreso, gasto_usd (lo gastado desde el
   último aviso), contexto_tokens }. seguir: false → el agente entrega lo que tiene y se cierra. */
function cuatroPaso_(e, ahora, topes, rol, p) {
  p = p || {};
  var a = e.agentes[rol]; if (!a) return { ok: false, seguir: false, motivo: 'rol desconocido' };
  if (a.estado !== 'trabajando') return { ok: false, seguir: false, motivo: (a.estado === 'terminado' || a.estado === 'apagado') && !cuatroEncendido_(e, ahora) ? 'Apagados: entrega lo que tienes.' : 'No está trabajando (' + a.estado + ').' };
  var g = Math.min(Math.max(0, Number(p.gasto_usd) || 0), CUATRO_PASO_USD_MAX_), ped = cuatroPedido_(e, a.pedido);
  a.gasto = cuatroUsd_(a.gasto + g); e.gasto_dia = cuatroUsd_(e.gasto_dia + g); if (ped) ped.gasto = cuatroUsd_(ped.gasto + g);
  if (Number(p.contexto_tokens) > 0) a.contexto = Math.round(Number(p.contexto_tokens));
  var gastoTarea = ped ? ped.gasto : a.gasto, topeT = cuatroTopeTarea_(ped, topes);
  if (gastoTarea >= topeT || e.gasto_dia >= topes.tope_dia_usd) {
    var porDia = e.gasto_dia >= topes.tope_dia_usd;
    var t = cuatroTerminar_(e, ahora, rol, { tipo: 'tope', motivo: porDia ? 'Llegó al tope del día (US$' + topes.tope_dia_usd + ').' : 'Llegó al tope de la tarea (US$' + topeT + ').', pendiente: a.nota || a.objetivo, forzar: true });
    return { ok: false, seguir: false, tope: porDia ? 'dia' : 'tarea', motivo: t.informe.motivo, informes: [t.informe] };
  }
  var f = cuatroFoco_([a.objetivo, ped ? ped.objetivo : '', ped && ped.foco || ''], p.paso, p.porque);
  if (!f.ok) {
    a.negados = (Number(a.negados) || 0) + 1;
    if (a.negados >= CUATRO_NEGADOS_MAX_) {
      var tr = cuatroTrabar_(e, ahora, rol, CUATRO_NEGADOS_MAX_ + ' pasos seguidos que no sirven al objetivo. Último: ' + f.motivo, '');
      return { ok: false, seguir: false, negado: true, trabado: true, motivo: f.motivo, informes: [tr.informe] };
    }
    return { ok: false, seguir: true, negado: true, motivo: f.motivo };
  }
  a.negados = 0; a.reintento = 0; a.paso = cuatroCorta_(p.paso, CUATRO_PASO_MAX_); a.ultimo = ahora;
  /* El mismo paso otra vez (REGLA_TRABADO, cuatrobase.js): cuántas veces seguidas lo dijo. Decisión 083 (docs/decisiones/083-base-de-los-4.md) */
  var k = cuatroRepiteClave_(a.paso); a.rep = a.rep && a.rep.k === k ? { k: k, n: (Number(a.rep.n) || 0) + 1 } : { k: k, n: 1 };
  if (p.faltan !== undefined) a.faltan = cuatroFaltan_(p.faltan);
  a.progreso = Math.max(Number(a.progreso) || 0, Math.min(99, Math.max(0, Math.round(Number(p.progreso) || 0))));
  return { ok: true, seguir: true, queda_tarea_usd: cuatroUsd_(topeT - gastoTarea), queda_dia_usd: cuatroUsd_(topes.tope_dia_usd - e.gasto_dia) };
}
/* Los Pasos del pedido (la app, a la derecha del navegador): lo que el agente dice que todavía falta, en orden y corto. Nada
   secreto ni repetido; sin lista, nada: nunca se completa aquí. */
var CUATRO_FALTAN_ = 5, CUATRO_FALTAN_LARGO_ = 40;
function cuatroFaltan_(l) {
  var out = [];
  (Array.isArray(l) ? l : []).forEach(function (x) {
    var t = typeof x === 'string' ? cuatroCorta_(x, CUATRO_FALTAN_LARGO_) : '';
    if (t.length >= 3 && out.length < CUATRO_FALTAN_ && out.indexOf(t) < 0 && !cuatroSecreto_(x)) out.push(t);
  });
  return out;
}
/* Cómo terminaron los últimos pedidos (id y estado): sin esto la app no distingue uno hecho de uno cortado. */
function cuatroCerrados_(e) {
  return (e.pedidos || []).filter(function (p) { return p.estado !== 'en_curso'; }).slice(-4).map(function (p) { return { id: p.id, estado: p.estado }; });
}
/* La llave corta de un paso (sin mayúsculas, acentos ni números): «Abro Safari…» dicho dos veces es el mismo paso. */
function cuatroRepiteClave_(t) {
  t = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
/* El tope de la tarea de un pedido: el de Ajustes o, si el pedido trae uno propio más bajo (la prueba real), ese. */
function cuatroTopeTarea_(ped, topes) { return ped && Number(ped.tope) > 0 ? Math.min(Number(ped.tope), topes.tope_tarea_usd) : topes.tope_tarea_usd; }
/* PASOS SEGUIDOS SIN JUAN (23-dic-2026: sin la espera de cada paso, uno que da vueltas gasta más rápido). Cada parte del plan
   (o el agente, sin parte) da como mucho CUATRO_PASOS_SEGUIDOS_ pasos sin que Juan intervenga; al pasar, a la Base con lo que
   falta (cuatroLUsar_). Por lo que costaron las últimas
   entregas, una tarea normal queda muy por debajo. Entregar, trabado y llegar al pago siempre se puede. Vuelve a 0
   cuando Juan responde, corrige, navega él o toca «Seguir». Los topes en dólares siguen aparte.
   Decisión 079 (docs/decisiones/079-mapa-del-coordinador.md) */
var CUATRO_PASOS_SEGUIDOS_ = 40, CUATRO_PASOS_LIBRES_ = ['entregar', 'trabado', 'llegue_al_pago'];
function cuatroPasosDe_(e, a) { return cuatroPlanParte_(cuatroPedido_(e, a.pedido), a.parte) || a; }
function cuatroPasosCuenta_(e, rol, nombre) {
  if (rol === 'coordinador' || CUATRO_PASOS_LIBRES_.indexOf(nombre) >= 0) return true;
  var x = cuatroPasosDe_(e, e.agentes[rol]), n = Number(x.pasos) || 0;
  if (n >= CUATRO_PASOS_SEGUIDOS_) return false;
  x.pasos = n + 1; return true;
}
/* Lo gastado de verdad (T4: costoIA_ de cada llamada al modelo) se anota SIEMPRE, también si el agente ya no trabaja
   (lo apagaron mientras el modelo contestaba): el tope del día y el del pedido cuentan cada centavo. */
function cuatroGastar_(e, rol, usd, contexto) {
  var a = e.agentes[rol]; if (!a) return 0;
  var g = Math.min(Math.max(0, Number(usd) || 0), CUATRO_PASO_USD_MAX_), ped = cuatroPedido_(e, a.pedido);
  a.gasto = cuatroUsd_(a.gasto + g); e.gasto_dia = cuatroUsd_(e.gasto_dia + g); if (ped) ped.gasto = cuatroUsd_(ped.gasto + g);
  if (Number(contexto) > 0) a.contexto = Math.round(Number(contexto));
  return g;
}
/* ¿Alcanza para la próxima llamada? estimado = lo más que puede costar (T4, cuatroLCostoMax_). Antes de llamar al modelo:
   si lo gastado más lo estimado pasa el tope del pedido o el del día, no se llama (el tope se cumple exacto). */
function cuatroAlcanza_(e, ahora, topes, rol, estimado) {
  var a = e.agentes[rol]; if (!a || a.estado !== 'trabajando') return { ok: false, motivo: 'No está trabajando.' };
  if (!cuatroEncendido_(e, ahora)) return { ok: false, motivo: 'Apagados: entrega lo que tienes.' };
  var ped = cuatroPedido_(e, a.pedido), topeT = cuatroTopeTarea_(ped, topes), g = ped ? ped.gasto : a.gasto, est = Math.max(0, Number(estimado) || 0);
  if (e.gasto_dia + est > topes.tope_dia_usd) return { ok: false, tope: 'dia', motivo: 'No alcanza el tope del día (US$' + topes.tope_dia_usd + ') para otro paso.' };
  if (g + est > topeT) return { ok: false, tope: 'tarea', motivo: 'No alcanza el tope del pedido (US$' + topeT + ') para otro paso.' };
  return { ok: true, queda_usd: cuatroUsd_(Math.min(topeT - g, topes.tope_dia_usd - e.gasto_dia)) };
}
/* Cerrar un pedido de golpe (T4: llegó al tope, el Coordinador se trabó o no cerró su turno): lo que esperaba en la cola
   para ese pedido sale como informe, cada agente activo en él entrega lo suyo y el pedido queda con su estado. */
function cuatroCerrarPedido_(e, ahora, pedidoId, tipo, motivo) {
  var inf = [], ped = cuatroPedido_(e, pedidoId);
  /* Los demás no se trabaron: se cortaron por el Coordinador (antes heredaban su motivo y parecía que ellos fallaron). */
  var deOtros = tipo === 'trabado' ? cuatroCorta_('Se cortó porque el Coordinador se trabó: ' + motivo, 200) : motivo;
  e.cola = e.cola.filter(function (c) {
    if (c.pedido !== pedidoId) return true;
    if (!cuatroVuelve_(e, c)) inf.push(cuatroInforme_(e, ahora, null, tipo, { pedido: c.pedido, rol: c.rol, objetivo: c.objetivo, hecho: 'No empezó: esperaba en la cola.', pendiente: c.objetivo, motivo: c.rol === 'coordinador' ? motivo : deOtros }));
    return false;
  });
  ['buscador', 'navegador', 'revisor', 'coordinador'].forEach(function (rol) {
    var a = e.agentes[rol]; if (a.pedido !== pedidoId || !cuatroActivo_(a)) return;
    var t = cuatroTerminar_(e, ahora, rol, { tipo: tipo, motivo: rol === 'coordinador' ? motivo : deOtros, pendiente: a.nota || a.objetivo, forzar: true });
    if (t.informe) inf.push(t.informe);
  });
  var ia = cuatroAparteCierra_(e, ahora, ped, tipo, motivo); if (ia) inf.push(ia);   // estaba apartado: su Coordinador también entrega
  if (ped) ped.estado = tipo === 'terminado' ? 'hecho' : tipo;
  return { ok: true, informes: inf };
}

/* Cancelar una tarea (Find by ALMA; Juan, 17-dic-2026: «el usuario lo puede parar o cancelar en cualquier momento, siempre
   va a tener ese control»). Cierra ese pedido como «cancelado» (los demás siguen; «Parar» a todos es apagar, que se puede
   retomar desde la Base). cancelar: los pasos de pestaña que esperaban, para sacarlos de su carril (cuatroCancelarAfuera_). */
function cuatroCancelarPedido_(e, ahora, id, por) {
  var ped = cuatroPedido_(e, String(id || ''));
  if (!ped) return { ok: false, error: 'No encontré esa tarea.' };
  if (ped.estado !== 'en_curso' && ped.estado !== 'pendiente') return { ok: false, error: 'Esa tarea ya no está en curso.' };
  var cancelar = [];
  if (ped.estado === 'pendiente') {   // pendiente (apagados): se cierra aquí; los que quedaron a medias en ella, libres
    cuatroApagadosDe_(e, ped.id).forEach(function (a) { e.agentes[a.rol] = cuatroLibre_(a.rol); });
    ped.estado = 'cancelado'; delete ped.pend;
    return { ok: true, informes: [cuatroInforme_(e, ahora, null, 'cancelado', { pedido: ped.id, rol: 'coordinador', objetivo: ped.objetivo, hecho: 'Estaba pendiente (apagados).', pendiente: '', motivo: 'La canceló ' + cuatroCorta_(por || 'Juan', 60) + '.' })], cancelar: [], que: 'Cancelé la tarea pendiente.' };
  }
  CUATRO_ROLES_.forEach(function (r) { var a = e.agentes[r.rol]; if (a.pedido === ped.id && cuatroActivo_(a) && a.espera && a.espera.que === 'pagina' && a.espera.ref) cancelar.push({ rol: a.rol, ref: a.espera.ref }); });
  var c = cuatroCerrarPedido_(e, ahora, ped.id, 'cancelado', 'La canceló ' + cuatroCorta_(por || 'Juan', 60) + '.');
  return { ok: true, informes: c.informes, cancelar: cancelar, que: 'Cancelé la tarea. Lo que alcanzaron a hacer quedó en Tareas anteriores.' };
}

/* Modo descanso: sin trabajo inmediato (esperando una página, una aprobación, un pago, a una persona u otro agente), el
   agente guarda su nota y se cierra. w = { que, ref, nota, contexto_tokens, pago: { que, sitio, monto, moneda } }.
   Decisión 039 (docs/decisiones/039-modo-descanso-los-cuatro.md) */
function cuatroEsperar_(e, ahora, rol, w) {
  w = w || {};
  var a = e.agentes[rol]; if (!a || a.estado !== 'trabajando') return { ok: false, error: 'Solo duerme un agente que está trabajando.' };
  var que = String(w.que || ''); if (CUATRO_ESPERAS_.indexOf(que) < 0) return { ok: false, error: 'que: ' + CUATRO_ESPERAS_.join(', ') + '.' };
  var nota = String(w.nota || '').replace(/\s+/g, ' ').trim();
  if (nota.length < 10) return { ok: false, error: 'Falta la nota de descanso: dónde va y qué hace al despertar (con ella despierta, no con el historial).' };
  if (nota.length > CUATRO_NOTA_MAX_) return { ok: false, error: 'La nota es muy larga (máximo ' + CUATRO_NOTA_MAX_ + ' letras): que sea corta.' };
  var s = cuatroSecreto_(nota); if (s) return { ok: false, error: s };
  var esp = { que: que, ref: cuatroCorta_(w.ref, 80), desde: ahora }, aviso = null;
  if (que === 'pago') {
    var pg = w.pago || {}, monto = Number(String(pg.monto == null ? '' : pg.monto).replace(',', '.'));
    var sitio = String(pg.sitio || '').trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (String(pg.que || '').trim().length < 3 || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(sitio) || !(monto > 0)) return { ok: false, error: 'Aprobar pago necesita qué se paga, el sitio (ej. booking.com) y el monto.' };
    var s2 = cuatroSecreto_(JSON.stringify(pg)); if (s2) return { ok: false, error: s2 };
    esp.pago = { que: cuatroCorta_(pg.que, 120), sitio: sitio, monto: Math.round(monto * 100) / 100, moneda: /^[A-Z]{3}$/.test(String(pg.moneda || '')) ? String(pg.moneda) : 'USD' };
    if (pg.tarjeta === true) esp.pago.tarjeta = true;   // «Aprobar compra»: el sí del dueño paga con la Tarjeta de Alma (Decisión 071, tarjetaalma.js)
    aviso = { tipo: 'aprobar_pago', rol: rol, que: esp.pago.que, sitio: esp.pago.sitio, monto: esp.pago.monto, moneda: esp.pago.moneda, tarjeta: !!esp.pago.tarjeta };
  }
  if (Number(w.contexto_tokens) > 0) a.contexto = Math.round(Number(w.contexto_tokens));
  a.estado = 'durmiendo'; a.espera = esp; a.nota = nota; a.ultimo = ahora;
  return { ok: true, duerme: true, aviso: aviso };
}
/* Lo que se ahorra al despertar con la nota y no con el historial: no se vuelve a cargar el contexto (se escribe en la
   caché al 125 % del precio de entrada). Estimado; precio = US$ por millón de tokens de entrada del modelo del rol. */
function cuatroAhorro_(contexto, nota, precio) {
  var notaTok = Math.ceil(String(nota || '').length / 4), tok = Math.max(0, (Number(contexto) || 0) - notaTok);
  return cuatroUsd_(tok * (Number(precio) || 0) * 1.25 / 1e6);
}
/* Despertar: llegó lo que esperaba (s = { que, ref, dato }). Vuelve con la nota, el objetivo y lo que llegó. */
function cuatroDespertar_(e, ahora, s, precio) {
  s = s || {};
  if (!cuatroEncendido_(e, ahora)) return { ok: false, error: 'Están apagados: lo que llegó queda en el informe.' };
  var que = String(s.que || ''), ref = cuatroCorta_(s.ref, 80), a = null;
  CUATRO_ROLES_.forEach(function (r) { var x = e.agentes[r.rol]; if (!a && (x.estado === 'durmiendo' || x.estado === 'trabado') && x.espera && x.espera.que === que && x.espera.ref === ref) a = x; });
  if (!a) return { ok: false, error: 'Nadie duerme esperando eso.' };
  if (que === 'pago' && typeof (s.dato || {}).pagado !== 'boolean') return { ok: false, error: 'Para despertar un pago falta saber si Juan pagó (dato.pagado).' };
  var ped = cuatroPedido_(e, a.pedido), ah = cuatroAhorro_(a.contexto, a.nota, typeof precio === 'function' ? precio(a.rol) : precio);
  a.ahorro = cuatroUsd_(a.ahorro + ah); e.ahorro_dia = cuatroUsd_(e.ahorro_dia + ah); if (ped) ped.ahorro = cuatroUsd_(ped.ahorro + ah);
  var encargo = { rol: a.rol, objetivo: a.objetivo, objetivo_del_pedido: ped ? ped.objetivo : '', nota: a.nota, llego: { que: que, ref: ref, dato: s.dato == null ? null : s.dato } };
  if (que === 'pagina' && ped) ped.privado = 1;   // una página de su pestaña o su Safari puede tener su cuenta abierta: se marca antes de entregarla (Decisión 218)
  a.estado = 'trabajando'; a.espera = null; a.negados = 0; a.ultimo = ahora;
  if (CUATRO_JUAN_.indexOf(que) >= 0 || (s.dato && s.dato.listo === true)) cuatroPasosDe_(e, a).pasos = 0;   // Juan intervino
  if (CUATRO_JUAN_.indexOf(que) >= 0) cuatroVolver_(e, ahora, ped);   // Juan respondió: si su pedido había cedido el lugar, vuelve al frente
  return { ok: true, rol: a.rol, encargo: encargo, ahorro_usd: ah };
}
/* Trabado: lo dice y espera a una persona, en descanso. */
function cuatroTrabar_(e, ahora, rol, motivo, nota) {
  var a = e.agentes[rol];
  /* Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md): un atasco técnico no es una pregunta para Juan. «persona» (Espera algo de ti) solo la pone el agente al
     dormir con su pregunta escrita (cuatroEsperar_); aquí la espera es «tecnico» y el paso dice qué pasó (la isla lo lee). */
  a.estado = 'trabado'; a.espera = { que: 'tecnico', ref: '', desde: ahora };
  a.paso = cuatroCorta_('Se trabó: ' + motivo, CUATRO_PASO_MAX_);
  a.nota = cuatroCorta_(nota || a.nota || motivo, CUATRO_NOTA_MAX_);
  return { ok: true, informe: cuatroInforme_(e, ahora, a, 'trabado', { motivo: motivo }) };
}
/* Terminar: entrega su informe y libera su lugar; el siguiente de su rol en la cola empieza. El Coordinador cierra el
   pedido solo cuando los otros ya no trabajan en él (o al llegar al tope). */
function cuatroTerminar_(e, ahora, rol, t) {
  t = t || {};
  var a = e.agentes[rol]; if (!a || !cuatroActivo_(a)) return { ok: false, error: 'Ese agente no tiene un encargo abierto.' };
  if (rol === 'coordinador' && !t.forzar) {
    var faltan = CUATRO_ROLES_.filter(function (r) { var x = e.agentes[r.rol]; return r.rol !== 'coordinador' && x.pedido === a.pedido && cuatroActivo_(x); }).map(function (r) { return r.nombre; });
    var enCola = e.cola.filter(function (c) { return c.pedido === a.pedido; }).length;
    if (faltan.length || enCola) return { ok: false, error: 'Todavía trabajan en el pedido: ' + faltan.concat(enCola ? [enCola + ' en la cola'] : []).join(', ') + '.' };
  }
  /* Un trámite NO se cierra «hecho» mientras falte algo de Juan (18-dic-2026: los antecedentes se cerraron como hechos y
     Juan nunca intervino). Con «necesito», el Coordinador duerme esperándolo (persona: la espera de «Te toca a ti», que
     tramiteVista_ muestra y tramitesRevisar_ avisa) y despierta con «Ya lo hice» o «Listo, sigue» (cuatroListoJuan_). Una
     sola vez por pedido: al volver a terminar, cierra con su tarjeta aunque falte algo. Decisión 124 */
  var necesito = String(t.necesito || '').replace(/\s+/g, ' ').trim(), pn = rol === 'coordinador' && !t.forzar && !t.tipo ? cuatroPedido_(e, a.pedido) : null;
  if (pn && pn.tramite) {
    var nn = Number(pn.necesito_n) || 0, nk = cuatroCorta_(necesito, 200);
    if (necesito && nn < CUATRO_NECESITO_MAX_ && nk !== pn.necesito_t) {
      var tx = cuatroNecesitoTexto_(necesito), w = cuatroEsperar_(e, ahora, 'coordinador', { que: 'persona', ref: 'necesito-' + pn.id, nota: tx });
      if (!w.ok) return { ok: false, error: 'El trámite no se cierra mientras falte algo de Juan y no pude dejarlo esperando (' + w.error + '): vuelve a terminar con necesito.' };
      pn.necesito_n = nn + 1; pn.necesito_t = nk; a.paso = cuatroCorta_(tx, CUATRO_PASO_MAX_);
      return { ok: true, espera_juan: true };
    }
    /* Un trámite se hace: sin un paso de pestaña o Safari del Navegador (ped.pagina, cuatrolanzar.js) no se cierra «hecho». */
    if (!necesito && !pn.pagina) return { ok: false, error: 'Es un trámite y nadie abrió la página oficial: reparte al Navegador para que la abra y avance, o termina con necesito (lo que le toca a Juan).' };
  }
  var pendiente = String(t.pendiente || '').trim();
  if (!pendiente && t.tipo !== 'tope') a.progreso = 100;
  var inf = cuatroInforme_(e, ahora, a, t.tipo || 'terminado', { hecho: t.hecho, pendiente: pendiente, motivo: t.motivo });
  a.estado = 'terminado'; a.espera = null; a.paso = t.tipo === 'tope' ? 'Se detuvo en el tope' : t.tipo === 'devuelta' ? 'Su aparato dejó de latir' : 'Terminó';
  if (rol === 'coordinador') { var ped = cuatroPedido_(e, a.pedido); if (ped && ped.estado === 'en_curso') ped.estado = t.tipo === 'tope' ? 'tope' : 'hecho'; }
  var pt = cuatroPlanParte_(cuatroPedido_(e, a.pedido), a.parte);
  if (pt && t.tipo === 'devuelta') {
    pt.estado = 'libre'; pt.dueno = ''; pt.aparato = ''; pt.devuelta = (Number(pt.devuelta) || 0) + 1;
    e.cola.unshift({ pedido: a.pedido, rol: pt.rol, objetivo: a.objetivo, creado: ahora, parte: pt.id });
    if (pt.esp) { e.cola[0].esp = pt.esp; e.cola[0].espn = pt.espn || pt.esp; }
  } else if (pt) pt.estado = !t.tipo || t.tipo === 'terminado' ? 'hecha' : t.tipo === 'trabado' ? 'trabada' : 'cerrada';
  var siguiente = cuatroDeLaCola_(e, rol);
  if (siguiente) cuatroEmpezar_(e, ahora, siguiente, rol);
  return { ok: true, informe: inf, siguiente: siguiente ? siguiente.pedido : '' };
}
/* Un mensaje a un huésped, al equipo o a un tercero. Con Hora loca: va por la guardia de envíos (envioconfirma.js y el
   juez de envíos, contra la ficha) y queda en el informe con a quién, qué y por qué. Sin Hora loca: propuesta para el
   sí de Juan al texto exacto. Contraseñas, códigos, llaves y tarjetas: nunca.
   Decisión 038 (docs/decisiones/038-hora-loca-los-cuatro.md) */
function cuatroMensaje_(e, ahora, rol, horaLoca, m) {
  m = m || {};
  var a = e.agentes[rol]; if (!a || a.estado !== 'trabajando') return { ok: false, error: 'Solo un agente trabajando prepara un mensaje.' };
  var texto = String(m.texto || '').trim(), para = String(m.a || '').trim(), porque = String(m.porque || '').trim();
  if (!para) return { ok: false, error: 'Falta a quién va el mensaje.' };
  if (texto.length < 2 || texto.length > CUATRO_MSJ_MAX_) return { ok: false, error: 'El texto va de 2 a ' + CUATRO_MSJ_MAX_ + ' letras.' };
  if (porque.length < 8) return { ok: false, error: 'Falta el porqué del mensaje (va en el informe).' };
  var s = cuatroSecreto_(texto); if (s) return { ok: false, negado: true, error: s };
  if (!(horaLoca && horaLoca.encendida)) return { ok: true, via: 'propuesta', espera: 'aprobacion', que: 'Fuera de Hora loca: queda como propuesta para el sí de Juan al texto exacto.' };
  return { ok: true, via: 'guardia', que: 'Hora loca: sale por la guardia de envíos (contra la ficha) y queda en el informe.',
    informe: cuatroInforme_(e, ahora, a, 'mensaje', { a: para, texto: texto, porque: porque, hecho: '', pendiente: '' }) };
}

/* El plan del pedido en curso más nuevo (para la píldora, la vista de las 4 y el latido: «Plan: …»). */
function cuatroPlanVivo_(e) {
  for (var i = (e.pedidos || []).length - 1; i >= 0; i--) { var p = e.pedidos[i]; if (p.estado === 'en_curso' && p.plan && !p.aparte) return p.plan; }
  return null;
}
/* El Mapa del Coordinador (Juan, 14-dic-2026: eligió «C · Carril» en la prueba pjmxmayhmb134; 17-dic: «que se mire el
   coordinador como destello, que se mire cómo le manda información a uno de los buscadores o al navegador»): el pedido que
   el Coordinador tiene en la mano, sus pasos y decisiones (leyó el pedido → el plan → a quién le dio cada parte) y cada
   parte con su estado. Lo pintan js/alma-cuatro-mapa.js (alma/los4.html) y la app (SesionesVista); los destellos salen de
   comparar una vista con la anterior (una parte nueva o tomada: el Coordinador le manda; una hecha: pasa al siguiente).
   arrancar: el pedido acaba de llegar y nadie lo está corriendo (la página que lo ve pide el primer turno ya, cuatroApi_).
   Decisión 079 (docs/decisiones/079-mapa-del-coordinador.md) */
var CUATRO_MAPA_PARTES_ = 12, CUATRO_MAPA_TEXTO_ = 90, CUATRO_MAPA_DECISIONES_ = 6, CUATRO_ARRANCAR_MS_ = 15 * 60000, CUATRO_ARRANCAR_OTRA_S_ = 5;
function cuatroMapaPedido_(e) {
  var c = e.agentes.coordinador, p = c && c.pedido ? cuatroPedido_(e, c.pedido) : null;
  if (p && p.estado === 'en_curso' && !p.aparte) return p;
  for (var i = (e.pedidos || []).length - 1; i >= 0; i--) { var q = e.pedidos[i]; if (q.estado === 'en_curso' && !q.aparte) return q; }
  return null;
}
function cuatroMapa_(e, ahora) {
  var ped = cuatroMapaPedido_(e); if (!ped) return null;
  var c = e.agentes.coordinador || {}, pl = ped.plan, nombre = {}, dec = [{ t: 'Leí el pedido', ts: Number(ped.creado) || 0, rol: '' }];
  CUATRO_ROLES_.forEach(function (r) { nombre[r.rol] = r.nombre; });
  var partes = pl ? pl.partes.slice(0, CUATRO_MAPA_PARTES_).map(function (x) {
    return { id: x.id, rol: x.rol, que: cuatroCorta_(x.objetivo, CUATRO_MAPA_TEXTO_), estado: x.estado, aparato: x.aparato || '', desde: Number(x.desde) || 0 };
  }) : [];
  if (pl) {
    dec.push({ t: 'Plan: ' + cuatroCorta_(pl.texto, CUATRO_MAPA_TEXTO_), ts: Number(pl.ts) || 0, rol: '' });
    partes.forEach(function (x) { dec.push({ t: 'Al ' + (nombre[x.rol] || x.rol) + ': ' + x.que, ts: Number(pl.ts) || 0, rol: x.rol, parte: x.id }); });
  } else if (c.pedido === ped.id && c.estado === 'trabajando') dec.push({ t: 'Pensando el plan', ts: ahora, rol: '' });
  /* lo que Alma les pasó (Decisión 080): entra como paso del Coordinador y como destello de Alma */
  var alma = typeof cuatroLAlmaDe_ === 'function' ? cuatroLAlmaDe_(ped.id).map(function (x) { return { t: cuatroCorta_(x.t, CUATRO_MAPA_TEXTO_), ts: Number(x.ts) || 0 }; }) : [];
  alma.forEach(function (x) { dec.push({ t: x.t, ts: x.ts, rol: '', de: 'alma' }); });
  dec.sort(function (a, b) { return a.ts - b.ts; });
  var nota = c.pedido === ped.id && c.estado !== 'libre' ? cuatroCorta_(c.nota || '', CUATRO_MAPA_TEXTO_) : '';
  if (nota) dec.push({ t: nota, ts: ahora, rol: '' });
  return { pedido: ped.id, objetivo: cuatroCorta_(ped.objetivo, CUATRO_MAPA_TEXTO_), creado: Number(ped.creado) || 0, plan: pl ? cuatroCorta_(pl.texto, CUATRO_MAPA_TEXTO_) : '',
    coord: { estado: c.estado || 'libre', paso: cuatroCorta_(c.paso || '', CUATRO_MAPA_TEXTO_), suyo: c.pedido === ped.id },
    decisiones: dec.slice(-CUATRO_MAPA_DECISIONES_), partes: partes, alma: alma, arrancar: cuatroArrancarToca_(e, ahora) };
}
/* ¿Corre el primer turno ya? (Juan, 17-dic-2026: «que si le hacemos un pedido se ponga a trabajar muy rápido»). El
   disparador de un solo uso (cuatroTicProgramar_ con 3 s) Apps Script lo corre ~1 min tarde; la página que ve el pedido
   (el inicio, Los 4 en Safari o la app) pide el turno con { arrancar: 1 } y el turno corre en ese mismo pedido al Hub.
   Dos casos, los dos de los últimos 15 min: el Coordinador con un pedido sin plan, y un agente que despertó con lo que le
   llegó (el resultado de su página, el «Listo» o el sí de Juan) y todavía no tuvo su turno: su nota de despertar sigue
   guardada (cuatroLDespTomar_ la toma una sola vez). Sin otro tic corriendo (cuatroLTomar_): no gasta más, solo empieza antes. */
function cuatroPorSeguir_(e, ahora) {
  if (!cuatroEncendido_(e, ahora)) return '';
  var c = e.agentes.coordinador, p = c && c.pedido ? cuatroPedido_(e, c.pedido) : null;
  if (p && !(p.plan && !p.plan.solo_previos) && p.estado === 'en_curso' && c.estado === 'trabajando' && ahora - (Number(p.creado) || 0) <= CUATRO_ARRANCAR_MS_) return 'coordinador';
  var L = CUATRO_ROLES_.filter(function (r) { var a = e.agentes[r.rol]; return a && a.estado === 'trabajando' && ahora - (Number(a.ultimo) || 0) <= CUATRO_ARRANCAR_MS_; });
  if (!L.length || typeof cuatroLTrabajo_ !== 'function') return '';
  var d = {}; try { d = cuatroLTrabajo_().desp; } catch (x) {}
  /* Lo de un encargo anterior no despierta a nadie: se borra con su caché, con el estado de ahora. */
  if (L.some(function (r) { return d[r.rol] && !cuatroLDespSuya_(d[r.rol], e.agentes[r.rol]); })) conCandado_(function () { return cuatroLDespLimpiar_(cuatroLeer_(CUATRO_PROP_)); }, { espera: 10000 });
  L = L.filter(function (r) { return cuatroLDespSuya_(d[r.rol], e.agentes[r.rol]); });
  return L.length ? L[0].rol : '';
}
function cuatroTicCorre_(ahora) {
  var tic = 0; try { tic = Number(cuatroProps_().getProperty(typeof CUATRO_L_TIC_PROP_ === 'string' ? CUATRO_L_TIC_PROP_ : 'CUATRO_TIC') || 0); } catch (x) {}
  return !!tic && ahora - tic < 6 * CUATRO_MIN_;
}
function cuatroArrancarToca_(e, ahora) { return !!cuatroPorSeguir_(e, ahora) && !cuatroTicCorre_(ahora); }
/* Lo que se lee de un agente: su paso, o la causa si nadie lo está corriendo (espera.nadie: ningún aparato, sesiones.js
   sesNadieRevisar_; e.pausa: el límite de Google, cuatroLPausa_). Antes salía su último paso, como si trabajara. */
var CUATRO_NADIE_DICE_ = 'Abre Alma en tu iPhone o iPad y sigo solo', CUATRO_PAUSA_DICE_ = 'En pausa: Google llegó a su límite de hoy. Sigo solo cuando baje';
function cuatroPasoDe_(e, a) {
  if (e && e.pausa && a.estado === 'trabajando') return CUATRO_PAUSA_DICE_;
  return a.estado === 'durmiendo' && a.espera && a.espera.nadie && !(typeof sesHayAparato_ === 'function' && sesHayAparato_()) ? CUATRO_NADIE_DICE_ : a.paso || '';
}
/* Lo que pinta la píldora: la bandera, Hora loca y, de cada uno, rol, color, estado, progreso y paso. */
function cuatroPildora_(e, ahora, topes, horaLoca) {
  var on = cuatroEncendido_(e, ahora), cuenta = {};
  CUATRO_ESTADOS_.forEach(function (k) { cuenta[k] = 0; });
  var ag = CUATRO_ROLES_.map(function (r) {
    var a = e.agentes[r.rol]; cuenta[a.estado]++;
    return { rol: r.rol, nombre: r.nombre, color: r.color, estado: a.estado, progreso: Number(a.progreso) || 0, paso: cuatroPasoDe_(e, a), espera: a.espera ? a.espera.que : '', como: cuatroActivo_(a) && a.como ? a.como : '' };
  });
  var pl = cuatroPlanVivo_(e), cuentaP = { libre: 0, tomada: 0, hecha: 0 };
  if (pl) pl.partes.forEach(function (x) { if (cuentaP[x.estado] != null) cuentaP[x.estado]++; });
  return { ok: true, encendido: on, hasta: on ? e.encendido.hasta : 0, vence_en_min: on ? Math.max(0, Math.ceil((e.encendido.hasta - ahora) / CUATRO_MIN_)) : 0,
    hora_loca: { encendida: !!(horaLoca && horaLoca.encendida), vence_en_min: horaLoca && horaLoca.encendida ? horaLoca.vence_en_min : 0 },
    agentes: ag, cuenta: cuenta, apagado: cuatroApagadoCabecera_(e), pendientes: e.pedidos.filter(function (q) { return q.estado === 'pendiente'; }).length, motivo_apagado: on ? '' : (e.ultimo_apagado && e.ultimo_apagado.motivo) || '', cola: e.cola.length, espera_juan: CUATRO_ROLES_.filter(function (r) { return cuatroEsperaJuan_(e.agentes[r.rol]); }).length, plan: pl ? pl.texto : '', partes: pl ? cuentaP : null, gasto_dia_usd: cuatroUsd_(e.gasto_dia), tope_dia_usd: topes.tope_dia_usd, tope_tarea_usd: topes.tope_tarea_usd, ahorro_dia_usd: cuatroUsd_(e.ahorro_dia) };
}
/* El panel (al tocar la píldora): además, qué hace cada uno, qué espera (con el pago a aprobar), su gasto y su ahorro. */
function cuatroPanel_(e, ahora, topes, horaLoca) {
  var p = cuatroPildora_(e, ahora, topes, horaLoca);
  p.agentes = p.agentes.map(function (x) {
    var a = e.agentes[x.rol];
    x.objetivo = a.objetivo; x.pedido = a.pedido; x.gasto_usd = cuatroUsd_(a.gasto); x.ahorro_usd = cuatroUsd_(a.ahorro); x.nota = a.estado === 'libre' ? '' : a.nota;
    x.aprobar_pago = a.espera && a.espera.pago ? a.espera.pago : null;
    return x;
  });
  p.pedidos = e.pedidos.slice().reverse().map(function (q) { return { id: q.id, objetivo: q.objetivo, estado: q.estado, aparte: !!q.aparte, gasto_usd: cuatroUsd_(q.gasto), ahorro_usd: cuatroUsd_(q.ahorro), creado: q.creado }; });
  p.cola_detalle = e.cola.map(function (c) { return { rol: c.rol, objetivo: c.objetivo, pedido: c.pedido }; });
  p.horas = topes.horas; p.ultimo_apagado = e.ultimo_apagado;
  return p;
}

/* ── Lo de afuera: propiedades, candado, hoja e identidad ── */

function cuatroProps_() { return PropertiesService.getScriptProperties(); }
function cuatroTopes_() { var p = cuatroProps_(); return cuatroTopesDe_(function (k) { return p.getProperty(k); }); }
function cuatroDia_(ahora) { return Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd'); }
function cuatroModelo_(rol) { var r = cuatroRol_(rol); return r && r.modelo === 'mediano' ? CFG.MODELO_REDACTOR : CFG.MODELO_CLASIFICADOR; }
function cuatroPrecio_(rol) { try { return precioIA_(cuatroModelo_(rol))[0]; } catch (e) { return 1; } }
/* Hora loca: la bandera del Hub (HORA_LOCA = { desde, hasta, por }); vence sola: vencida, se borra al leerla. */
function cuatroHoraLoca_(ahora) {
  var p = cuatroProps_(), h = null;
  try { h = JSON.parse(p.getProperty(CUATRO_HORA_LOCA_PROP_) || 'null'); } catch (e) { h = null; }
  if (!h || !(Number(h.hasta) > ahora)) { if (h) { try { p.deleteProperty(CUATRO_HORA_LOCA_PROP_); } catch (e2) {} } return { encendida: false, vence_en_min: 0 }; }
  return { encendida: true, hasta: Number(h.hasta), vence_en_min: Math.max(0, Math.ceil((Number(h.hasta) - ahora) / CUATRO_MIN_)) };
}
/* Guardar Ajustes › Los 4 Fantásticos (quien llama ya comprobó que es el principal). { fabrica: true } vuelve a los de
   fábrica (borra las tres propiedades). */
function cuatroAjustesGuardar_(b) {
  var p = cuatroProps_();
  if (b && b.fabrica === true) {
    Object.keys(CUATRO_PROPS_).forEach(function (k) { p.deleteProperty(CUATRO_PROPS_[k]); });
    return { ok: true, que: 'Volvieron los de fábrica: ' + CUATRO_FABRICA_.horas + ' h, US$' + CUATRO_FABRICA_.tope_dia_usd + ' al día y US$' + CUATRO_FABRICA_.tope_tarea_usd + ' por pedido.' };
  }
  var v = cuatroAjustesValidar_(b, cuatroTopes_()); if (!v.ok) return v;
  Object.keys(v.valores).forEach(function (k) { p.setProperty(CUATRO_PROPS_[k], String(v.valores[k])); });
  var t = cuatroTopes_();
  return { ok: true, que: 'Guardado: ' + t.horas + ' h, US$' + t.tope_dia_usd + ' al día y US$' + t.tope_tarea_usd + ' por pedido.' };
}
/* Encender o apagar Hora loca (solo el principal, desde la app): dura el tiempo que él configuró (CUATRO_HORAS). */
function cuatroHoraLocaPoner_(ahora, topes, encender, por) {
  var p = cuatroProps_();
  if (!encender) { p.deleteProperty(CUATRO_HORA_LOCA_PROP_); return { ok: true, que: 'Hora loca apagada.' }; }
  p.setProperty(CUATRO_HORA_LOCA_PROP_, JSON.stringify({ desde: ahora, hasta: ahora + topes.horas * CUATRO_H_, por: cuatroCorta_(por, 60) }));
  return { ok: true, que: 'Hora loca encendida por ' + topes.horas + ' h.' };
}
/* El estado va en tres propiedades (una propiedad guarda hasta 9 KB): la bandera, los 4 y la cola en una; los pedidos en
   otra (<prop>_PEDIDOS) y los que cedieron su lugar, con su plan entero, en la tercera (<prop>_APARTE: máximo
   CUATRO_APARTE_MAX_, así dos planes apartados nunca le quitan lugar al del pedido que trabaja). */
function cuatroPartes_(e) {
  var base = {}; Object.keys(e).forEach(function (k) { if (k !== 'pedidos') base[k] = e[k]; });
  /* Un pedido cerrado guarda su plan sin las partes (solo cuántas): la propiedad de los pedidos cabe en 9 KB. */
  var peds = (e.pedidos || []).map(function (p) {
    if (p.estado === 'en_curso' || p.estado === 'pendiente' || !p.plan || !p.plan.partes) return p;   // pendiente: retoma con su plan (Decisión 104)
    if (p.estado === 'apagado' && CUATRO_ROLES_.some(function (r) { var x = e.agentes[r.rol]; return x && x.estado === 'apagado' && x.pedido === p.id; })) return p;   // «Seguir» lo retoma con su plan
    var c = {}; Object.keys(p).forEach(function (k) { c[k] = p[k]; });
    c.plan = { texto: p.plan.texto, camino: p.plan.camino, ts: p.plan.ts, hechas: p.plan.partes.filter(function (x) { return x.estado === 'hecha'; }).length, total: p.plan.partes.length };
    return c;
  });
  return [JSON.stringify(base), JSON.stringify(peds.filter(function (p) { return !p.aparte; })), JSON.stringify(peds.filter(function (p) { return p.aparte; }))];
}
function cuatroLeer_(prop) {
  var p = cuatroProps_(), e = null, ped = [];
  try { e = JSON.parse(p.getProperty(prop) || 'null'); } catch (x) { e = null; }
  try { ped = JSON.parse(p.getProperty(prop + '_PEDIDOS') || '[]').concat(JSON.parse(p.getProperty(prop + '_APARTE') || '[]')); } catch (x2) { ped = []; }
  if (!e || e.v !== 1 || !e.agentes) e = cuatroNuevo_();
  e.pedidos = Array.isArray(ped) ? ped.sort(function (a, b) { return a.creado - b.creado; }) : [];
  CUATRO_ROLES_.forEach(function (r) { if (!e.agentes[r.rol]) e.agentes[r.rol] = cuatroLibre_(r.rol); });
  return e;
}
function cuatroGuardar_(prop, e) {
  var t = cuatroPartes_(e);
  if (Math.max(t[0].length, t[1].length, t[2].length) > CUATRO_PROP_LETRAS_) throw new Error('El estado de los 4 no cabe en su propiedad (' + t[0].length + ', ' + t[1].length + ' y ' + t[2].length + ' letras).');
  ['', '_PEDIDOS', '_APARTE'].forEach(function (k, i) { cuatroProps_().setProperty(prop + k, t[i]); });
}
function cuatroInformesEscribir_(filas) {
  if (!filas || !filas.length) return;
  var sh = hojaCrear_(CUATRO_INF_HOJA_, CUATRO_INF_CAB_);
  var v = filas.map(function (f) { return CUATRO_INF_CAB_.map(function (k) { return k === 'ts' ? new Date(f.ts).toISOString() : f[k] == null ? '' : f[k]; }); });
  sh.getRange(sh.getLastRow() + 1, 1, v.length, CUATRO_INF_CAB_.length).setValues(celdaSegura_(v));
}
function cuatroInformesLeer_(n) {
  var sh = hojaCrear_(CUATRO_INF_HOJA_, CUATRO_INF_CAB_), u = sh.getLastRow(); if (u < 2) return [];
  var k = Math.min(n || 10, u - 1);
  return sh.getRange(u - k + 1, 1, k, CUATRO_INF_CAB_.length).getValues().reverse().map(function (r) { var o = {}; CUATRO_INF_CAB_.forEach(function (c, j) { o[c] = r[j] instanceof Date ? r[j].toISOString() : r[j]; }); return o; });
}
/* Un cambio con el candado: lee, pone al día, aplica fn, guarda y escribe los informes (en el simulacro, los devuelve). */
/* NADIE «TRABAJANDO» SIN SU TURNO REAL (Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md); Juan, 18-dic-2026: «Los 4 fantásticos atorados nuevamente»).
   Antes: al encender, cuatroRetomar_ ponía al Coordinador «trabajando» con la nota de retomar, pero solo cuatroLanzarPedido_
   programaba el tic que corre los turnos; nadie corrió, el vigilante lo trabó a los 10 min con «Espera algo de ti» y el gasto
   no se movió. Ahora UN solo lugar: cada cambio del estado real (cuatroCon_) compara la firma de quién trabaja antes y
   después; si alguien empezó, despertó, retomó o se relanzó, programa el tic (cuatroTicProgramar_, cuatrolanzar.js). Dentro
   del tic no hace falta (CUATRO_EN_TIC_: el tic ya sigue solo). Lo revisa .github/cuatro-pendiente.js (8). */
var CUATRO_EN_TIC_ = false;
function cuatroFirmaCorre_(e) {
  return CUATRO_ROLES_.map(function (r) { var a = e.agentes[r.rol]; return a && a.estado === 'trabajando' ? r.rol + ':' + (a.pedido || '') + ':' + (Number(a.desde) || 0) + ':' + (Number(a.reintento) || 0) : ''; }).join('|');
}
/* ¿Hay que lanzar los turnos? Alguien trabaja ahora que antes no (o con otro encargo, o relanzado). */
function cuatroLanzaToca_(antes, despues) {
  var A = String(antes || '').split('|');
  return String(despues || '').split('|').some(function (x) { return !!x && A.indexOf(x) < 0; });
}
function cuatroCon_(prop, fn, seco) {
  var lanzar = false;
  var out = conCandado_(function () {
    var e = cuatroLeer_(prop), off = seco ? (Number(e.reloj_min) || 0) * CUATRO_MIN_ : 0, ahora = Date.now() + off, topes = cuatroTopes_();
    var firma = cuatroFirmaCorre_(e), vivos = prop === CUATRO_PROP_ ? e.pedidos.filter(cuatroVivo_).map(function (p) { return p.id; }) : [], prendidos = prop === CUATRO_PROP_ && !!e.encendido;
    var inf = cuatroAlDia_(e, ahora, cuatroDia_(ahora));
    var r = fn(e, ahora, topes) || {};
    inf = inf.concat(r.informes || []); if (r.informe) inf.push(r.informe);
    cuatroGuardar_(prop, e);
    if ((vivos.length || prendidos) && typeof tjaCierra_ === 'function') try { tjaCierra_(e, vivos, prendidos && !e.encendido); } catch (x) { console.error('tjaCierra_: ' + x); }   // un pedido que cerró, o apagarlos, no deja una compra autorizada (Decisión 071 (docs/decisiones/071-tarjeta-de-alma.md))
    if (seco) r.informes = inf; else { cuatroInformesEscribir_(inf); delete r.informes; delete r.informe; }
    var firma2 = cuatroFirmaCorre_(e);
    lanzar = !seco && cuatroEncendido_(e, ahora) && cuatroLanzaToca_(firma, firma2);
    if (!seco && firma !== firma2 && typeof cuatroLDespLimpiar_ === 'function') cuatroLDespLimpiar_(e);   // lo que le llegó a un encargo que ya no corre
    r.estado = e; r.ahora = ahora; r.topes = topes;
    return r;
  }, { espera: 10000 });
  if (lanzar && !CUATRO_EN_TIC_ && typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(3000);   // el turno real, ya (Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md))
  return out;
}
function cuatroPrincipal_(ses) {
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (adm && !adm.principal) { try { adm = vozWebAdmin_(ses) || adm; } catch (e) {} }
  return adm && esAdminPrincipal_(adm) ? adm : null;
}

/* MIGRACIÓN (Decisión 104, 18-dic-2026): los pedidos que la regla vieja dejó «apagado» sin terminar en los últimos `dias`
   pasan a «pendiente» y retoman al siguiente encendido. unir = { id_repetido: id_que_queda }: el repetido se une al que
   queda (sin adivinar: dos pedidos del mismo trámite pueden parecerse y no ser el mismo). Se puede correr dos veces.
   → { pendientes: [ids], unidos: [{ id, a }] } */
function cuatroPendientesMigrar_(e, ahora, dias, unir, agrega) {
  var desde = ahora - Math.max(0.1, Math.min(7, Number(dias) || 2)) * 24 * CUATRO_H_, out = { pendientes: [], unidos: [] };
  unir = unir && typeof unir === 'object' ? unir : {};
  agrega = agrega && typeof agrega === 'object' ? agrega : {};
  /* Lo que el que queda conserva de los repetidos (p. ej. «solo leer, sin pagar…»): se suma a su objetivo una vez. */
  Object.keys(agrega).forEach(function (id) {
    var q = cuatroPedido_(e, id), t = cuatroCorta_(agrega[id], 300); if (!q || !t || !cuatroVivo_(q) || String(q.objetivo).indexOf(t) >= 0) return;
    q.objetivo = cuatroCorta_(q.objetivo + ' ' + t, 900);
    e.cola.forEach(function (c) { if (c.pedido === id && c.rol === 'coordinador') c.objetivo = q.objetivo; });
    CUATRO_ROLES_.forEach(function (r) { var a = e.agentes[r.rol]; if (a.pedido === id && r.rol === 'coordinador') a.objetivo = q.objetivo; });
  });
  e.pedidos.filter(function (p) { return ((p.estado === 'apagado' || p.estado === 'pendiente') && Number(p.creado) >= desde) || (p.estado === 'en_curso' && unir[p.id]); }).forEach(function (p) {
    var queda = unir[p.id] ? cuatroPedido_(e, String(unir[p.id])) : null;
    if (queda && queda !== p) {
      p.estado = 'unido'; p.unido_a = queda.id; p.tj = 1; delete p.pend; delete p.aparte; out.unidos.push({ id: p.id, a: queda.id });
      e.cola = e.cola.filter(function (c) { return c.pedido !== p.id; });
      CUATRO_ROLES_.forEach(function (r) { var a = e.agentes[r.rol]; if (a.pedido === p.id && (cuatroActivo_(a) || a.estado === 'apagado')) e.agentes[r.rol] = cuatroLibre_(r.rol); });
      return;
    }
    if (p.estado === 'apagado') { p.estado = 'pendiente'; delete p.tj; p.pend = p.pend || { ts: ahora, motivo: 'Se apagaron con la regla vieja (la hora vencida).', hecho: '' }; }
    if (p.estado !== 'en_curso') out.pendientes.push(p.id);
  });
  /* El Coordinador que quedó libre toma el siguiente de su cola (con el tic que lanza cuatroCon_). */
  if (!cuatroActivo_(e.agentes.coordinador)) { var sig = cuatroDeLaCola_(e, 'coordinador'); if (sig) cuatroEmpezar_(e, ahora, sig, 'coordinador'); }
  return out;
}
/* El Coordinador no pudo cerrar su turno (no cerró en sus vueltas o 3 pasos negados) pero su equipo ya trabaja en el plan:
   no se mata el pedido (antes se cerraba «trabado» y el Buscador y el Navegador se cortaban en «Empezando»). Duerme
   esperando a su equipo con su nota; cuando terminan, despierta (cuatroLDespiertaCoord_) y junta. Sin equipo: null (se
   cierra como antes, con la tarjeta). Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md) */
function cuatroCoordAlEquipo_(e, ahora, motivo) {
  var a = e.agentes.coordinador, id = a.pedido;
  if (!id || !cuatroActivo_(a)) return null;
  var equipo = ['buscador', 'navegador', 'revisor'].some(function (r) { var x = e.agentes[r]; return x.pedido === id && cuatroActivo_(x); }) || e.cola.some(function (c) { return c.pedido === id && c.rol !== 'coordinador'; });
  if (!equipo) return null;
  a.estado = 'durmiendo'; a.espera = { que: 'agente', ref: id, desde: ahora }; a.ultimo = ahora; a.negados = 0;
  a.nota = cuatroCorta_('El plan ya está repartido; espero al equipo y al volver junto lo que entreguen. (' + motivo + ')', CUATRO_NOTA_MAX_);
  a.paso = 'Espera al equipo';
  return { ok: true, durmio: true };
}
/* LO TRABADO DE JUAN SE RETOMA SOLO (Decisión 115 (docs/decisiones/115-los-4-retoman-lo-trabado.md); Juan, 18-dic-2026:
   «los 4 fantásticos no han hecho nada… se están quedando atorados y ya no avanzan»). Antes: el Coordinador que no cerraba
   su turno (o que se trababa) sin equipo trabajando cerraba el pedido «trabado» y nadie lo volvía a lanzar; Juan solo veía
   «No cerró su turno en 4 vueltas». Ahora un pedido de Juan (no una prueba) vuelve a «pendiente» con el motivo en la nota y
   retoma ya, hasta CUATRO_RETOMAS_MAX_ veces (los topes de gasto del pedido y del día siguen mandando: cuatroAlcanza_).
   Agotadas las retomas se cierra trabado y la tarjeta dice el motivo real y cuántas veces se intentó.
   Orden: espera a su equipo (cuatroCoordAlEquipo_) → se retoma → se cierra. */
var CUATRO_RETOMAS_MAX_ = 2, CUATRO_REABRIR_DIAS_ = 3;
function cuatroCoordNoSigue_(e, ahora, motivo) {
  var id = e.agentes.coordinador.pedido;
  var r = cuatroCoordAlEquipo_(e, ahora, motivo) || cuatroTrabadoRetoma_(e, ahora, id, motivo);
  if (r) return r;
  var ped = cuatroPedido_(e, id), n = ped ? Number(ped.retomas) || 0 : 0;
  return cuatroCerrarPedido_(e, ahora, id, 'trabado', n ? cuatroCorta_('Se trabó ' + (n + 1) + ' veces (se retomó solo ' + n + '). La última: ' + motivo, 200) : motivo);
}
function cuatroTrabadoRetoma_(e, ahora, pedidoId, motivo) {
  var ped = cuatroPedido_(e, pedidoId), a = e.agentes.coordinador;
  if (!ped || ped.prueba || ped.estado !== 'en_curso' || ped.aparte || (Number(ped.retomas) || 0) >= CUATRO_RETOMAS_MAX_) return null;
  ped.retomas = (Number(ped.retomas) || 0) + 1;
  var inf = cuatroInforme_(e, ahora, a, 'retoma', { motivo: motivo, pendiente: 'Se retoma solo (' + ped.retomas + ' de ' + CUATRO_RETOMAS_MAX_ + ').' });
  cuatroAPendiente_(e, ahora, ped, motivo, a.pedido === pedidoId && a.paso && a.paso !== 'Empezando' ? a.paso : '');
  cuatroRetomar_(e, ahora);
  return { ok: true, retoma: ped.retomas, informe: inf };
}
/* El pedido vuelve a «pendiente» limpio: su Coordinador libre, sin lo que esperaba en la cola y sin el plan (el Coordinador
   planea otra vez con la nota y lo que el equipo ya entregó, que se guarda mientras el pedido está vivo). */
function cuatroAPendiente_(e, ahora, ped, motivo, hecho) {
  if (ped.plan) { ped.plan_antes = ped.plan; delete ped.plan; }
  e.cola = e.cola.filter(function (c) { return c.pedido !== ped.id; });
  CUATRO_ROLES_.forEach(function (r) { var x = e.agentes[r.rol]; if (x.pedido === ped.id && (cuatroActivo_(x) || x.estado === 'apagado')) e.agentes[r.rol] = cuatroLibre_(r.rol); });
  ped.estado = 'pendiente'; delete ped.tj; ped.pend = { ts: ahora, motivo: cuatroCorta_(motivo, 200), hecho: cuatroCorta_(hecho || '', 200) };
}
/* Reabrir un pedido de Juan que ya quedó «trabado» (robot cuatro_reabrir { pedido }): solo uno trabado, de Juan (no una
   prueba), de los últimos CUATRO_REABRIR_DIAS_ días. No crea pedidos ni toca otros. Retoma ya (si estaban dormidos, se
   encienden por su hora de siempre, como al llegar el pedido). */
function cuatroReabrir_(e, ahora, topes, id) {
  var ped = cuatroPedido_(e, String(id || ''));
  if (!ped) return { ok: false, error: 'No encontré ese pedido.' };
  if (ped.estado !== 'trabado') return { ok: false, error: 'Solo se reabre un pedido trabado (este está «' + ped.estado + '»).' };
  if (ped.prueba) return { ok: false, error: 'Una prueba no se reabre.' };
  if (ahora - Number(ped.creado || 0) > CUATRO_REABRIR_DIAS_ * 24 * CUATRO_H_) return { ok: false, error: 'Es de hace más de ' + CUATRO_REABRIR_DIAS_ + ' días: que Juan lo pida otra vez.' };
  ped.retomas = 0;
  cuatroAPendiente_(e, ahora, ped, 'Se había trabado y se reabrió.', '');
  var r = cuatroEncendido_(e, ahora) ? { ok: true, retomados: cuatroRetomar_(e, ahora) } : cuatroEncender_(e, ahora, topes, 'Hub (reabre un pedido de Juan)');
  return { ok: true, pedido: ped.id, quedo: ped.estado, retomados: r.retomados || 0, que: 'Reabierto: retoma desde donde iba.' };
}
/* Destrabar al Coordinador (robot cuatro_reiniciar { rol: 'coordinador' } y el botón «Reiniciar»): vuelve a trabajar con su
   nota, sin empezar de cero, y cuatroCon_ lanza su turno real. Libre con su cola esperando: toma el siguiente. Decisión 110 (docs/decisiones/110-retomar-lanza-el-turno-real.md). */
function cuatroCoordRelanzar_(e, ahora) {
  var a = e.agentes.coordinador;
  if (!cuatroActivo_(a)) {
    var sig = cuatroDeLaCola_(e, 'coordinador'); if (!sig) return { ok: true, ya: true, que: 'El Coordinador no tenía nada a medias.' };
    cuatroEmpezar_(e, ahora, sig, 'coordinador'); return { ok: true, que: 'El Coordinador tomó el siguiente pedido de su cola.' };
  }
  a.estado = 'trabajando'; a.espera = null; a.reintento = 0; a.negados = 0; a.ultimo = ahora; a.desde = ahora;
  a.paso = 'Retoma tras el reinicio';
  return { ok: true, que: 'El Coordinador retoma con su nota.' };
}

/* ── La app (acción «cuatro»): solo el administrador principal. {} → la píldora · { detalle } → el panel con los
   informes · { encender } · { una_hora_mas } · { apagar } · { hora_loca: 'encender' | 'apagar' } · { ajustes } → además
   los topes, los de fábrica y los límites (Ajustes › Los 4 Fantásticos, T2) · { guardar: { horas, tope_dia_usd,
   tope_tarea_usd } | { fabrica: true } } (validado aquí). Los pedidos llegan por el chat (cuatrolanzar.js, T4). ── */
function cuatroApi_(ses, b) {
  b = b || {};
  var adm = cuatroPrincipal_(ses);
  if (!adm) return { ok: false, error: 'Los 4 Fantásticos son solo del administrador principal.' };
  var por = adm.nombre || 'principal', r;
  if (b.guardar && typeof b.guardar === 'object') {
    r = cuatroAjustesGuardar_(b.guardar);
  } else if (b.cerebro && typeof cuatroCcFijar_ === 'function') {
    r = cuatroCcFijar_(String(b.cerebro));   // con qué piensan (cuatrocerebro.js, Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md))
  } else if (b.hora_loca === 'encender' || b.hora_loca === 'apagar') {
    var t0 = Date.now(); r = cuatroHoraLocaPoner_(t0, cuatroTopes_(), b.hora_loca === 'encender', por);
  } else if (b.pagina && typeof b.pagina === 'object' && typeof cuatroPaginaPedir_ === 'function') {
    r = cuatroPaginaPedir_(adm, b.pagina);   // Los 4 desde el navegador: la tarjeta de ayuda de la app (cuatrolanzar.js)
  } else if (b.plan_tramite && typeof tramitePlanPedir_ === 'function') {
    r = tramitePlanPedir_(adm, b.plan_tramite);   // Find by ALMA: los pasos del trámite antes de empezar (tramiteplan.js)
  } else if (b.sitios_oficiales || b.quitar_oficial) {
    /* La lista de sitios oficiales que crece (sitioseguro.js): verla o quitar uno. Decisión 180 (docs/decisiones/180-lista-de-sitios-peligrosos.md) */
    r = b.quitar_oficial ? sitioOficialQuitar_(b.quitar_oficial) : { ok: true, lista: sitioOficialesVer_(), llave: !!llave_(SITIO_LISTA_LLAVE_) };
  } else if (b.tramite_ya && typeof tramiteYaApi_ === 'function') {
    r = tramiteYaApi_(adm, b.tramite_ya);   // «Ya lo hice» de un paso de un trámite (tramitepasos.js, Decisión 124)
    if (r.ok) r.que = r.dice;
  } else if (b.cancelar_pedido) {
    r = cuatroCon_(CUATRO_PROP_, function (e, ahora) { return cuatroCancelarPedido_(e, ahora, b.cancelar_pedido, por); });
    if (r.cancelar && r.cancelar.length) cuatroCancelarAfuera_(adm, r.cancelar);
    if (r.ok && typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(3000);   // el tic saca la tarjeta y sigue con lo demás
  } else if (b.encender || b.una_hora_mas || b.apagar) {
    r = cuatroCon_(CUATRO_PROP_, function (e, ahora, topes) {
      if (b.apagar) return cuatroApagar_(e, ahora, por, 'Lo apagó ' + por + '.');
      return b.una_hora_mas ? cuatroUnaHoraMas_(e, ahora, topes, por) : cuatroEncender_(e, ahora, topes, por);
    });
    if (r.cancelar && r.cancelar.length) cuatroCancelarAfuera_(adm, r.cancelar);
    if (b.apagar && typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(3000);   // T4: el tic saca la tarjeta con lo pendiente (cuatrolanzar.js)
  }
  /* El turno ya, en este mismo pedido (cuatroArrancarToca_; Decisión 079): el primero de un pedido o el de quien despertó. La
     página no espera la respuesta. */
  if (b.arrancar && !r && typeof cuatroTicCorrer_ === 'function') {
    var ya = cuatroCon_(CUATRO_PROP_, function () { return {}; });
    var toca = cuatroArrancarToca_(ya.estado, ya.ahora) ? cuatroPorSeguir_(ya.estado, ya.ahora) : '';
    if (toca) { try { var rt = cuatroTicCorrer_(); r = { ok: !!(rt && rt.ok), que: rt && rt.ok ? (toca === 'coordinador' ? 'El Coordinador ya empezó.' : 'El ' + (cuatroRol_(toca) || { nombre: toca }).nombre + ' ya siguió.') : '' }; } catch (x3) { console.error('cuatro arrancar: ' + x3); } }
  }
  var hecho = r ? { que: r.que || '', ok: r.ok !== false, error: r.error || '' } : null;
  if (hecho && r.pedido) hecho.pedido = r.pedido;   // para «Cancelar» justo después de empezar
  if (hecho && r.plan) hecho.plan = r.plan;         // el Plan del trámite (tramiteplan.js)
  var vista = cuatroCon_(CUATRO_PROP_, function () { return {}; });
  var ahora = vista.ahora, hl = cuatroHoraLoca_(ahora);
  var out = b.detalle ? cuatroPanel_(vista.estado, ahora, vista.topes, hl) : cuatroPildora_(vista.estado, ahora, vista.topes, hl);
  out.arrancar = cuatroArrancarToca_(vista.estado, ahora);
  if ((b.detalle || b.ajustes) && typeof cuatroCcVista_ === 'function') { try { out.cerebro = cuatroCcVista_(); } catch (x4) { console.error('cuatroCcVista_: ' + x4); } }
  if (b.mapa) out.mapa = cuatroMapa_(vista.estado, ahora);
  if (b.detalle) { try { out.informes = cuatroInformesLeer_(10); } catch (x) { out.informes = []; } }
  if (b.tareas && typeof cuatroTareas_ === 'function') { try { out.tareas = cuatroTareas_(vista.estado, ahora, cuatroInformesLeer_(60)); } catch (x4) { out.tareas = []; } }   // Tareas anteriores (cuatrotareas.js)
  if (b.tramites && typeof tramitesRevisar_ === 'function') { try { out.tramites = tramitesRevisar_(); } catch (x5) { out.tramites = []; } }   // cada trámite con sus pasos (Decisión 124)
  if (hecho && r.tramite) hecho.tramite = r.tramite;   // «tr:<pedido>»: la app lo abre y lo puede fijar en la isla
  if (b.ajustes || b.guardar) out.ajustes = { topes: cuatroTopes_(), fabrica: CUATRO_FABRICA_, limites: CUATRO_LIMITES_ };
  if (b.tarjeta && typeof tjaAjustes_ === 'function') out.tarjeta = tjaAjustes_(b.tarjeta);   // Ajustes › Tarjeta de Alma (Decisión 071)
  try { if (typeof proyectoRuta_ === 'function') out.ruta = proyectoRuta_({ proyecto: 'Alma App', subproyecto: 'Los 4 Fantásticos' }); } catch (x2) {}   // «En curso» del Centro de mando
  if (b.arrancar) out.reintenta_s = cuatroPorSeguir_(vista.estado, ahora) ? CUATRO_ARRANCAR_OTRA_S_ : 0;   // corre otro turno: quien pidió prueba otra vez en esos segundos
  if (hecho) out.hecho = hecho;
  return out;
}
/* Al apagar, las tareas que esperaban en el Departamento de Navegación se cancelan (navegacion.js). */
function cuatroCancelarAfuera_(adm, lista) {
  lista.forEach(function (c) {
    try {
      if (/^ps/.test(String(c.ref)) && typeof sesCancelarRef_ === 'function') sesCancelarRef_(c.ref);   // un paso de la pestaña de agente (sesiones.js)
      else if (typeof navdepHerramienta_ === 'function') navdepHerramienta_(adm, { accion: 'cancelar', id: c.ref });
    } catch (e) {}
  });
}

/* ── El robot, en seco: nada se lanza ni se gasta. cuatro_estado lee (el estado real y el del simulacro); cuatro_seco
   da un paso en el simulacro (CUATRO_SECO, aparte del real; avanzar_min adelanta su reloj). La historia completa en
   memoria (antes cuatro_simulacro) vive en su check, .github/cuatro.js: solo la usaba él y el proyecto no tiene bytes de
   sobra (.github/tamano-apps-script.js). ── */
function cuatroRobot_(b) {
  b = b || {};
  if (b.action === 'cuatro_estado') {
    var real = cuatroCon_(CUATRO_PROP_, function () { return {}; }), hl = cuatroHoraLoca_(real.ahora);
    var sim = cuatroCon_(CUATRO_SECO_PROP_, function () { return {}; }, true);
    var infs = []; try { infs = cuatroInformesLeer_(10); } catch (x) {}   // T4: lo que dejó la prueba real (y lo de antes)
    return { ok: true, real: cuatroPanel_(real.estado, real.ahora, real.topes, hl), simulacro: cuatroPildora_(sim.estado, sim.ahora, sim.topes, { encendida: !!sim.estado.hora_loca }), topes: real.topes, fabrica: CUATRO_FABRICA_, informes: infs };
  }
  if (b.action === 'cuatro_reabrir') {   // reabrir un pedido de Juan que quedó trabado (Decisión 115): no crea ni toca otros
    var ra = cuatroCon_(CUATRO_PROP_, function (e, ahora, topes) { return cuatroReabrir_(e, ahora, topes, b.pedido); });
    return { ok: ra.ok !== false, error: ra.error || '', que: ra.que || '', pedido: ra.pedido || '', quedo: ra.quedo || '', retomados: ra.retomados || 0 };
  }
  if (b.action === 'cuatro_pendientes') {   // la migración de la Decisión 104 (no enciende nada: retoman cuando Juan los encienda)
    var mg = cuatroCon_(CUATRO_PROP_, function (e, ahora) { return { ok: true, m: cuatroPendientesMigrar_(e, ahora, b.dias, b.unir, b.agrega) }; });
    return { ok: true, pendientes: mg.m.pendientes, unidos: mg.m.unidos, apagado: cuatroApagadoCabecera_(mg.estado) };
  }
  if (b.action !== 'cuatro_seco') return { ok: false, error: 'accion' };
  var paso = String(b.paso || 'ver');
  if (paso === 'reiniciar') { ['', '_PEDIDOS', '_APARTE'].forEach(function (k) { cuatroProps_().deleteProperty(CUATRO_SECO_PROP_ + k); }); return { ok: true, que: 'Simulacro en blanco.' }; }
  var r = cuatroCon_(CUATRO_SECO_PROP_, function (e, ahora, topes) {
    if (Number(b.avanzar_min) > 0) {
      e.reloj_min = (Number(e.reloj_min) || 0) + Math.min(24 * 60, Number(b.avanzar_min));
      var adelante = ahora + Math.min(24 * 60, Number(b.avanzar_min)) * CUATRO_MIN_;
      return { ok: true, que: 'El reloj del simulacro avanzó ' + b.avanzar_min + ' min.', informes: cuatroAlDia_(e, adelante, cuatroDia_(adelante)) };
    }
    var hl = { encendida: !!e.hora_loca };
    switch (paso) {
      case 'ver': return { ok: true };
      case 'encender': return cuatroEncender_(e, ahora, topes, 'robot (simulacro)');
      case 'una_hora_mas': return cuatroUnaHoraMas_(e, ahora, topes, 'robot (simulacro)');
      case 'apagar': return cuatroApagar_(e, ahora, 'robot (simulacro)', 'Apagado en el simulacro.');
      case 'hora_loca': e.hora_loca = !!b.encendida; return { ok: true, que: 'Hora loca del simulacro: ' + (e.hora_loca ? 'encendida' : 'apagada') + '.' };
      case 'pedir': return cuatroPedir_(e, ahora, b.objetivo, 'robot');
      case 'asignar': return cuatroAsignar_(e, ahora, String(b.rol || ''), b.objetivo);
      case 'paso': return cuatroPaso_(e, ahora, topes, String(b.rol || ''), b);
      case 'esperar': return cuatroEsperar_(e, ahora, String(b.rol || ''), b);
      case 'despertar': return cuatroDespertar_(e, ahora, b, cuatroPrecio_);
      case 'trabar': return cuatroTrabar_(e, ahora, String(b.rol || ''), String(b.motivo || 'Trabado en el simulacro.'), String(b.nota || ''));
      case 'terminar': return cuatroTerminar_(e, ahora, String(b.rol || ''), b);
      case 'mensaje': return cuatroMensaje_(e, ahora, String(b.rol || ''), hl, b);
      case 'ocupar': return { ok: true, que: cuatroOcupar_(e, ahora) + ' cambios.' };   // lo que hace el tic: nadie libre con partes sin dueño y ceder el lugar
      default: return { ok: false, error: 'paso: ver, encender, una_hora_mas, apagar, hora_loca, pedir, asignar, paso, esperar, despertar, trabar, terminar, mensaje, ocupar, reiniciar (o avanzar_min).' };
    }
  }, true);
  var e2 = r.estado, ah = r.ahora, tp = r.topes; delete r.estado; delete r.ahora; delete r.topes;
  r.pildora = cuatroPildora_(e2, ah, tp, { encendida: !!e2.hora_loca });
  return r;
}
