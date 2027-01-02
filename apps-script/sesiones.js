/* ═══ SESIONES DE LOS 4: LAS PESTAÑAS DE AGENTE DENTRO DE LA APP (Juan, 12-dic-2026; specs/2026-12-12-sesiones-de-los-4) ═══
   Juan, 12-dic-2026: «ni siquiera tengamos que usar Safari, sino que adentro de Alma App tengamos las cuatro pestañas de
   navegación». Cada uno de Los 4 tiene su pestaña de agente en la app (con su propio almacén de sitio, en el aparato) y el
   Hub la maneja con PASOS, nunca con código:
     abrir (url https) · leer · tocar (número) · escribir (número, texto) · bajar · esperar (lista o un texto) · atras ·
     enlaces (filtro) · descargar (url https: el archivo va a la bandeja del aparato) · adjuntar (número del campo de
     archivo, ids de la bandeja) · bandeja (la lista de lo bajado: nombre y tamaño, nunca los bytes).
   El Hub nunca manda JavaScript: manda el nombre del paso y sus datos; la app solo conoce esa lista (SesionesReglas.swift).

   Cómo viaja un paso:
     1. El agente usa la herramienta «pestana» (cuatrolanzar.js). cuatroPaso_ (bandera, topes y foco) ya pasó ANTES.
     2. sesValidarPaso_ revisa el paso; sesEncolar_ lo deja en la propiedad SESIONES_ESTADO (uno por rol: el agente duerme
        con espera «pagina» y la ref del paso, Modo descanso).
     3. La app del CARRIL del paso (su aparato) lo recoge con su latido (acción «sesiones», op latido, cada ~3 s con Los 4
        activos) y lo corre en la pestaña de ese rol.
     4. La app devuelve el resultado (op resultado): el Hub anota la bitácora (hoja ALMA_SESIONES, sin contenido de páginas),
        guarda url, título y las últimas 5 cosas del agente, y despierta al agente con lo que llegó (entre <datos_web>).
   Carriles por aparato (Juan, 13-dic-2026: «Ponga iPad, an iPhone, a los Cuatro Fantásticos, a todos a trabajar en lo
   mismo»; antes había un solo turno y el iPhone esperaba mientras el iPad trabajaba). Cada aparato vivo es un CARRIL: recibe
   y corre sus pasos sin esperar al otro. Un paso lleva su aparato (p.ap) y un rol puede tener un paso por aparato. El carril
   de un rol se queda donde está su página (sesCarril_): la misma parte del plan sigue en su aparato; una parte nueva va al
   aparato con menos trabajo (el iPad si empatan), y un rol solo deja un aparato vivo en un PASO SEGURO (sin campo enfocado,
   sin pantalla privada, sin un paso en curso y sin archivos de la bandeja en uso). Si un aparato deja de latir
   SES_DEVUELVE_S_, su paso sale y su parte vuelve a la cola (cuatroDevolver_, cuatro.js) para que la siga un aparato que
   late. Sin ninguna app latiendo, el carril es el Safari (el respaldo).
   Pantalla privada («Te toca a ti»): la app manda solo { motivo, sitio } y nada de la página; el agente duerme esperando
   «persona» y Juan la usa solo; «Listo» (op listo) lo despierta.
   Lo destructivo (borrar fotos de un anuncio, enviar, confirmar): la app no lo toca sin permiso (necesita_permiso) y dice
   qué botón es; el agente pide permiso (pedir_permiso: qué anuncio, cuántas se borran y cuántas nuevas ya quedaron) y duerme
   esperando «aprobacion». Solo el «Sí» de Juan en la app (op permiso) lo abre, para ese botón y ese anuncio y por
   SES_PERMISO_MIN_ minutos; el confirmado lo pone el Hub, nunca el agente. Los pagos se detienen en «Aprobar pago», salvo la Tarjeta de Alma
   (Decisión 071 (docs/decisiones/071-tarjeta-de-alma.md), tarjetaalma.js): el paso «tarjeta» lleva solo en su entrega la compra autorizada y, si el aparato no tiene la suya, la tarjeta de Mercury.
   Seguridad (revisor-seguridad): solo el administrador principal (cuatroPrincipal_); ninguna cookie, contraseña ni código
   pasa por aquí, y la tarjeta nunca se guarda; la bitácora guarda el sitio (no la dirección completa) y nunca texto de páginas ni lo escrito.
   Check con dobles: .github/sesiones.js.

   El respaldo en Safari (R3, spec T8; Juan, 12-dic-2026: «el Safari es el respaldo y tiene que hacer exactamente lo mismo
   que la app»). Con ninguna app latiendo, el turno pasa al aparato «safari»: cada pestaña de Safari que maneja el userscript
   del Departamento de Navegación (repo navegador, modo «Los 4») late con SU rol y recibe solo los pasos de ese rol (la misma
   lista cerrada). Habla con el Hub con la llave de «Sesiones en Safari» (Ajustes › Llaves, SESIONES_SAFARI_LLAVE), nunca con
   la sesión de Juan. La vista para Safari es alma/los4.html (la misma de la app, con el estado en vez de la página en vivo:
   la web no deja meter Airbnb ni Google en un iframe ni manejar otra página de otro sitio). Límite de iOS: Safari duerme las
   pestañas de atrás; trabaja la pestaña del agente que está al frente y las otras esperan (la vista lo dice).
   Bitácora con el id del paso (Mejora de navegación, 13-dic-2026): el reporte empareja por id; pasos de más de 10 min sin
   entregar no corren (paso viejo).
   Reencolo (Mejora de navegación, 15-dic-2026; el P90 de entrega llegó a 378 s y 10 238 s con la app al fondo):
     · un aparato que no late en SES_INACTIVO_S_ (45 s) queda inactivo: no recibe pasos nuevos hasta que vuelva a latir;
     · un «abrir» que nadie recogió y cuyo aparato no late en SES_DEVUELVE_S_ + SES_REENCOLA_S_ (90 + 30 s) pasa al otro
       aparato vivo (sesReencolar_); los demás pasos dependen de la página de su pestaña y siguen con la devuelta de siempre;
     · la app al fondo no corre el paso: lo devuelve con no_disponible (alma-app SesionesReglas.alFrente) y el Hub lo reencola
       sin contarlo como error ni despertar al agente;
     · cada reencolo, y el paso que vuelve a su aparato después de más de 90 s sin latir, deja su fila «reencolado»: el
       reporte cuenta la entrega desde ahí (el tiempo con el aparato dormido no es un freno de la página).
     El paso es UNO solo y conserva su id: solo el aparato que lo tiene (p.a) puede devolver su resultado, así que nunca
     corre dos veces.
   Reconexión, app al fondo y sitios que sacan a la app (Mejora de navegación, 20-dic-2026; un paso venció porque el iPhone
   no lo recogió y airbnb.com juntó todos los errores del día anterior):
     · un paso que iba a vencer espera SES_RECONEXION_S_ (30 s) más: si su aparato vuelve a latir en ese rato, sale otra vez,
       primero que los demás, con su fila «reencolado» y reencola_motivo «reencola_por_reconexion» (el reporte lo cuenta
       aparte de los reintentos); si no vuelve, vence como siempre;
     · cada latido de la app dice su estado («activa» o «al_fondo»; al irse al fondo manda uno último): con «al_fondo» más
       de SES_FONDO_S_ (20 s) el aparato no recibe partes nuevas y su «abrir» pasa al otro aparato vivo; a los
       SES_FONDO_SUELTA_S_ (30 s) sin otro latido queda inactivo (no disponible hasta que vuelva);
     · un «abrir» a un sitio con historial de sacar a la app de la pantalla (cuatroRiesgoSalida_, cuatro.js) lleva la nota
       interna «sitio_riesgo_salida»: la app le da 60 s de tope y pide tiempo a iOS (beginBackgroundTask) mientras corre.
   Despertar, plazo y causa (Mejora de navegación, 23-dic-2026; Hub #2115):
     · al repartir una parte nueva, gana el aparato que latió en los últimos SES_FRESCO_S_ (30 s): uno que lleva más sin
       latir suele estar al fondo. El latido ES el ping: el paso espera en la cola y la app lo recoge en cuanto late, así
       que no hace falta un paso «ping» aparte (iOS no deja que una notificación traiga la app al frente);
     · el plazo para dar por perdido el aparato de un paso (TTL) es max(SES_DEVUELVE_S_, 45 s × aparatos vivos, 60 s)
       (sesTtl_), se guarda en el paso al encolarlo y va en su fila (ttl_s);
     · cada «vencido» o «devuelta» dice por qué (motivo: sin_heartbeat | ttl_expirado | aparato_desconocido), cuánto
       llevaba su aparato sin latir (latido_hace_s, del último latido que se guarda 6 h en la caché, aunque la app se
       haya cerrado) y el plazo usado (ttl_s). Las columnas nuevas van al final: las filas viejas siguen leyéndose.
   Aparato válido antes de encolar (Mejora de navegación, 28-dic-2026): si ningún aparato late, el paso que sale al recibir
   el pedido queda sin aparato (esperando uno) y lo toma el primero que vuelva a latir; ya no hereda el carril de un aparato
   que dejó de latir (sesEncolar_ con suelto). Solo lo que no depende de la página de una pestaña («abrir»): un «tocar» o un
   «escribir» siguen en su carril (sus números son de esa página), y un paso suelto nunca lleva el sí de Juan.
   Plazo extra y aparato desconocido (Mejora de navegación, 29-dic-2026):
     · un aparato que tuvo un reencola_por_reconexion en los últimos SES_RECON_RECIENTE_S_ (10 min) late tarde pero vuelve:
       antes de devolver su paso por sin_heartbeat, el plazo (TTL) del paso crece UNA vez SES_TTL_EXTRA_S_ (60 s). Queda su
       fila «ttl_extendido» (con el id del paso y el plazo nuevo en ttl_s; sin columnas nuevas): se audita aparte de
       reencola_por_reconexion, y el reporte marca ttl_extendido en el freno si aun así venció;
     · sesEncolar_ no escribe un paso para un aparato fuera de SES_APARATOS_: lo devuelve cancelado con motivo
       aparato_desconocido y deja su fila «cancelado» (el reporte lo cuenta en cancelados_por_aparato_desconocido);
     · una prueba del robot sin tarea ya no borra el paso de un agente de Los 4 en esa pestaña (solo uno de prueba): ese paso
       desaparecía sin despertar al agente y vencía después como aparato_desconocido. */

var SES_PROP_ = 'SESIONES_ESTADO', SES_HOJA_ = 'ALMA_SESIONES';
var SES_CAB_ = ['ts', 'rol', 'aparato', 'tipo', 'paso', 'resultado', 'id', 'reencola_motivo', 'motivo', 'latido_hace_s', 'ttl_s'];   // lo nuevo al final: las filas viejas siguen leyéndose
var SES_APARATOS_ = ['ipad', 'iphone', 'safari'], SES_APPS_ = ['ipad', 'iphone'];
var SES_NOMBRE_AP_ = { ipad: 'iPad', iphone: 'iPhone', safari: 'Safari' };
var SES_SAFARI_PROP_ = 'SESIONES_SAFARI_LLAVE';   // la llave de las pestañas de Safari (Ajustes › Llaves; nunca en el repo)
var SES_PASOS_ = ['abrir', 'leer', 'tocar', 'escribir', 'bajar', 'esperar', 'atras', 'enlaces', 'descargar', 'adjuntar', 'bandeja', 'tarjeta'];
var SES_LEE_ = ['abrir', 'leer', 'bajar', 'esperar', 'atras', 'enlaces', 'bandeja'];   // lo que solo mira
/* Quién tiene pestaña y qué puede hacer en ella. El Coordinador reparte (no navega); el Revisor solo mira. */
/* «tarjeta» (Decisión 071): solo el Navegador, con una compra autorizada; la tarjeta la pone el Hub al entregar (tarjetaalma.js). */
var SES_ROL_PASOS_ = { coordinador: [], buscador: SES_PASOS_.slice(0, -1), navegador: SES_PASOS_, revisor: SES_LEE_ };
var SES_LATE_S_ = 15, SES_SUELTA_S_ = 20, SES_DEVUELVE_S_ = 90, SES_ENTREGADO_S_ = 90, SES_SIN_APARATO_S_ = 300, SES_PERMISO_MIN_ = 30;
/* Paso viejo: el que nadie recogió en 10 min no corre (el aparato lo corría horas después, al volver a abrirse). */
var SES_VIEJO_S_ = 600;
/* Reencolo (arriba): inactivo sin latir 45 s; 30 s más de gracia antes de pasar un «abrir» al otro aparato; lo que se
   puede mover de aparato (no depende de la página abierta en esa pestaña); una pausa tras no_disponible. */
var SES_INACTIVO_S_ = 45, SES_REENCOLA_S_ = 30, SES_MOVIBLES_ = ['abrir'], SES_NO_DISP_S_ = 20;
/* Reconexión y app al fondo (arriba): gracia antes de vencer; al fondo, cuándo deja de recibir y cuándo queda inactiva. */
var SES_RECONEXION_S_ = 30, SES_FONDO_S_ = 20, SES_FONDO_SUELTA_S_ = 30, SES_ESTADOS_APP_ = ['activa', 'al_fondo'];
var SES_REENCOLA_MOTIVOS_ = ['reencola_por_reconexion'], SES_NOTA_SALIDA_ = 'sitio_riesgo_salida';
/* Despertar, plazo y causa (arriba): fresco = latió en 30 s; el plazo crece 45 s por aparato vivo, nunca menos de 60 s;
   el último latido se guarda 6 h en la caché (lo más que deja Apps Script) para saber cuánto llevaba sin latir. */
var SES_FRESCO_S_ = 30, SES_TTL_POR_AP_S_ = 45, SES_TTL_MIN_S_ = 60, SES_ULT_CACHE_S_ = 21600;
var SES_MOTIVOS_VENCE_ = ['sin_heartbeat', 'ttl_expirado', 'aparato_desconocido'];
/* Plazo extra tras una reconexión reciente (arriba): una sola vez por paso. */
var SES_RECON_RECIENTE_S_ = 600, SES_TTL_EXTRA_S_ = 60;
var SES_HIST_ = 5, SES_HIST_LARGO_ = 90, SES_TEXTO_MAX_ = 500, SES_URL_MAX_ = 2000, SES_ARCHIVOS_MAX_ = 20;
var SES_CADA_ACTIVO_S_ = 3, SES_CADA_QUIETO_S_ = 20;
/* Navegación sin saltos ni esperas (Juan, 13-dic-2026: «nos estamos demorando mucho en navegación»). Con la app abierta en
   el iPad y el iPhone y nada en marcha, cada uno latía cada 20 s y se daba por muerto a los 15 o 20 s: el turno saltaba de
   uno a otro sin parar y cada paso esperaba hasta 20 s. Ahora un aparato vive SES_TOLERA_ veces su propio ritmo (el que el
   Hub le dio en su último latido) y el ritmo sigue rápido SES_CALIENTE_S_ después del último paso. */
var SES_TOLERA_ = 2.5, SES_CALIENTE_S_ = 120, SES_FIJO_MIN_ = 10, SES_PRUEBA_CACHE_ = 'ses_prueba';
/* «Te toca a ti» con el Navegador esperando el Safari (Juan, 13-dic-2026: se quedó dormido esperando el respaldo y Juan no
   sabía qué hacer): pasado este tiempo la app muestra el aviso con «Listo, sigue». */
var SES_SAFARI_AVISO_MS_ = 90000;
var SES_MOTIVOS_ = { clave: 'Inicia sesión en', codigo: 'Escribe el código de', tarjeta: 'Escribe la tarjeta en', captcha: 'Demuestra que eres humano en', pago: 'Aprueba el pago en', acceso: 'Da el permiso en', llave: 'Guarda tu llave nueva de', boton: 'Toca tú el botón en' };   // las frases del modo enfoque (alma-app EnfoqueReglas)
/* Lo que le toca a Juan. En «boton» (lo delicado de su pestaña, Decisión 189), cuál es: «Eliminar · Ana».
   «pago» con puesta (solo la pone sesResultado_ con el paso tarjeta, Decisión 071): la tarjeta del teléfono quedó puesta y falta
   su toque; con medias, la página no tomó todo o no contestó. Un «pago» de cualquier otro paso no habla de la tarjeta. */
function sesPausaDice_(z) {
  var donde = z.sitio || 'la página';
  return z.que || (!z.puesta ? SES_MOTIVOS_[z.motivo] + ' ' + donde : z.medias ? 'Revisa tu tarjeta en ' + donde + ': faltó algún dato' : 'Tu tarjeta ya está puesta: mira el total y toca Pagar en ' + donde);
}
var SES_ROLES_ = ['coordinador', 'buscador', 'navegador', 'revisor'];
/* La cola del carril para las sesiones de Claude Code (sesiones_probar con tarea): cuántas tareas caben y cuánto se
   guarda el lugar de una tarea que no pide paso. */
var SES_COLA_MAX_ = 5, SES_COLA_SUELTA_S_ = 120;

/* ── Lo puro (lo prueba .github/sesiones.js sin red) ── */

function sesCorta_(t, n) { t = String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
function sesRolVacio_() { return { pasos: [], carril: '', parte: '', url: '', urls: {}, titulo: '', aparato: '', ultimo: null, hist: [], pausa: null, permiso: null }; }
/* La dirección abierta en la pestaña de un rol en un aparato (cada aparato tiene su propia pestaña). */
function sesUrlDe_(R, ap) { return (ap && R.urls && R.urls[ap]) || R.url || ''; }
function sesNuevo_() {
  var r = {}; SES_ROLES_.forEach(function (k) { r[k] = sesRolVacio_(); });
  return { v: 1, n: 0, turno: { aparato: '', desde: 0, pendiente: '', porque: '' }, roles: r };
}
/* El sitio de una dirección (para la bitácora y el aviso): nunca la dirección completa (puede llevar datos en la consulta). */
function sesSitio_(url) { var m = String(url || '').match(/^https?:\/\/([^\/?#:@]+)/i); return m ? m[1].toLowerCase().replace(/^www\./, '') : ''; }
/* Una dirección que se puede abrir: solo https, con sitio, sin usuario ni contraseña adentro, sin espacios. */
function sesUrlOk_(u) {
  u = String(u || '').trim();
  if (!u || u.length > SES_URL_MAX_ || /\s/.test(u)) return false;
  return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(:\d+)?([\/?#]|$)/i.test(u) && !/^https:\/\/[^\/?#]*@/i.test(u);
}
/* El alcance de un permiso: el sitio y el número del anuncio (el primer número largo de la ruta). «Sí» a borrar en el
   anuncio 123 no vale para el 456 (Juan confirma antes del primer borrado de cada apartamento). */
function sesAlcance_(url) {
  var s = sesSitio_(url), m = String(url || '').replace(/^https?:\/\/[^\/]+/i, '').match(/\d{5,}/);
  return s ? s + (m ? '#' + m[0] : '') : '';
}

/* Un paso que el agente quiere dar. rol: quién; accion: el paso; d: sus datos. → { ok, paso: { accion, datos } } o
   { ok: false, error } en simple (la herramienta se niega a lo demás). pedido: el de Los 4 que lo pide (lo pone el Hub, nunca d). */
function sesValidarPaso_(rol, accion, d, pedido) {
  d = d || {}; accion = String(accion || '').trim().toLowerCase();
  if (SES_PASOS_.indexOf(accion) < 0) return { ok: false, error: 'accion: ' + SES_PASOS_.join(', ') + '. La pestaña no conoce otra cosa.' };
  var permitidos = SES_ROL_PASOS_[rol] || [];
  if (permitidos.indexOf(accion) < 0) return { ok: false, error: permitidos.length ? 'Tu pestaña solo mira: ' + permitidos.join(', ') + '.' : 'Tú no tienes pestaña: reparte a quien navega.' };
  var datos = {}, num = function () { var n = String(d.numero == null ? '' : d.numero).replace(/[^0-9]/g, ''); return n && n.length <= 6 ? n : ''; };
  if (accion === 'abrir' || accion === 'descargar') {
    if (!sesUrlOk_(d.url)) return { ok: false, error: 'Solo direcciones https completas (nada de javascript:, file:, data: ni http:).' };
    datos.url = String(d.url).trim();
  }
  if (accion === 'tocar' || accion === 'escribir') { datos.numero = num(); if (!datos.numero) return { ok: false, error: 'Falta el número del elemento (el de leer).' }; }
  if (accion === 'escribir') {
    var t = String(d.texto == null ? '' : d.texto);
    if (!t.trim() || t.length > SES_TEXTO_MAX_) return { ok: false, error: 'El texto va de 1 a ' + SES_TEXTO_MAX_ + ' letras.' };
    var s = typeof cuatroSecreto_ === 'function' ? cuatroSecreto_(t) : ''; if (s) return { ok: false, error: s };
    datos.texto = t; if (d.enter === true) datos.enter = true;
  }
  if (accion === 'tarjeta') {
    if (typeof tjaGasto_ !== 'function' || !tjaAutDe_(tjaGasto_(Date.now()), rol, pedido)) return { ok: false, error: 'No hay una compra autorizada: primero llegue_al_pago (o el sí de Juan a «Aprobar compra»).' };
    if (d.pagar === true) datos.pagar = true;
  }
  if (accion === 'leer' && d.para) datos.para = sesCorta_(d.para, 120);
  if (accion === 'bajar' && d.cuanto) datos.cuanto = /^(arriba|abajo|pantalla|mitad)$/.test(String(d.cuanto)) ? String(d.cuanto) : 'pantalla';
  if (accion === 'esperar' && d.texto) datos.texto = sesCorta_(d.texto, 80);
  if ((accion === 'enlaces' || accion === 'bandeja') && d.filtro) datos.filtro = sesCorta_(d.filtro, 60);
  if (accion === 'adjuntar') {
    var ids = [].concat(d.archivos || []).map(function (x) { return String(x || '').trim(); }).filter(function (x) { return /^[a-z0-9-]{4,40}$/i.test(x); });
    if (!ids.length) return { ok: false, error: 'Faltan los archivos de la bandeja (sus id, de bandeja o descargar).' };
    if (ids.length > SES_ARCHIVOS_MAX_) return { ok: false, error: 'Máximo ' + SES_ARCHIVOS_MAX_ + ' archivos por paso.' };
    datos.archivos = ids; var n2 = num(); if (n2) datos.numero = n2;
  }
  return { ok: true, paso: { accion: accion, datos: datos } };
}

/* Encolar: un paso por rol en cada carril (el agente duerme hasta su resultado). ap: el aparato del paso (sesCarril_). Si
   el permiso de Juan vale para ese botón del anuncio abierto en esa pestaña, el Hub (nunca el agente) le pone confirmado a
   «tocar». Un sí para abrir una dirección va con ese «abrir» y con nada más. Con el sí va también el paso que lo pidió.
   pedido: de qué pedido de Los 4 es el paso ('' = de ninguno: una prueba del robot o la Base). Viaja con el paso y decide
   si vale el sí de Juan. Decisión 189 (docs/decisiones/189-el-paso-dice-su-pedido.md)
   → { ok, id, ap } */
/* suelto: ningún aparato late (sesCarril_ dio ''): el paso queda sin aparato y lo toma el primero que vuelva a latir, en vez
   de quedar atado al carril viejo de un aparato que ya no late (Mejora de navegación, 28-dic-2026: un paso venció con
   aparato_desconocido; validar el aparato antes de encolar). */
function sesEncolar_(s, ahora, rol, paso, ref, ap, pedido, suelto) {
  var r = s.roles[rol]; if (!r) return { ok: false, error: 'rol desconocido' };
  ap = ap || (suelto ? '' : r.carril) || '';
  /* Aparato desconocido: no ocupa la cola ni vence después; sale cancelado enseguida (Mejora de navegación, 29-dic-2026). */
  if (ap && SES_APARATOS_.indexOf(ap) < 0) return { ok: false, cancelado: true, motivo: 'aparato_desconocido', error: 'Ese aparato no es de Alma: el paso no se encoló. Pídelo otra vez sin aparato.' };
  if (r.pasos.some(function (p) { return !ap || !p.ap || p.ap === ap; })) return { ok: false, error: 'Tu pestaña' + (ap ? ' del ' + SES_NOMBRE_AP_[ap] : '') + ' todavía corre otro paso: espera su resultado.' };
  if (r.pausa && (!ap || !r.pausa.ap || r.pausa.ap === ap)) return { ok: false, error: 'Tu pestaña está en una pantalla privada («Te toca a ti»): espera a que Juan diga «Listo».' };
  /* Sitio seguro: un sitio no seguro no se abre sin el sí de Juan para ese sitio (pedir_permiso con sitio).
     Decisión 097 (docs/decisiones/097-sitio-no-seguro-pide-permiso.md) */
  if ((paso.accion === 'abrir' || paso.accion === 'descargar') && typeof sitioSeguro_ === 'function') {
    var sg = sitioSeguroRed_((paso.datos || {}).url, true);   // sin internet: sitioPrevio_ preguntó antes del candado; con la lista de sitios peligrosos de Google. Decisión 180 (docs/decisiones/180-lista-de-sitios-peligrosos.md)
    if (sg.nivel === 'no_seguro' && !(r.permiso && Number(r.permiso.hasta) > ahora && r.permiso.alcance === 'sitio:' + sg.sitio))
      return { ok: false, inseguro: true, error: 'Ese sitio no es seguro (' + (sg.riesgos[0] || 'tiene señales de riesgo') + ') y no se abre. Busca la página oficial; si de verdad no hay otra, pedir_permiso con sitio (la dirección): Juan ve los riesgos y decide.' };
  }
  s.n = (Number(s.n) || 0) + 1;
  var id = 'ps' + ahora.toString(36) + '-' + s.n, datos = JSON.parse(JSON.stringify(paso.datos || {}));
  var pm = r.permiso && r.permiso.de && Number(r.permiso.hasta) > ahora && r.permiso.pedido === String(pedido || '') ? r.permiso : null;
  if (suelto && !ap) pm = null;   // sin aparato no hay página que comparar: el sí de Juan no viaja en un paso suelto
  if (pm && paso.accion === 'tocar' && pm.tipo === 'tocar' && pm.numero === String(datos.numero) && pm.alcance && pm.alcance === sesAlcance_(sesUrlDe_(r, ap))) datos.confirmado = true;
  var si = !!datos.confirmado || !!(pm && paso.accion === 'abrir' && pm.tipo === 'abrir' && pm.huella === sesHuella_(datos.url));
  var p = { id: id, ref: ref || id, accion: paso.accion, datos: datos, ts: ahora, ap: ap, a: '', te: 0 };
  if (pedido) p.pedido = String(pedido);
  if (si) { p.permiso = pm.id; p.permiso_de = pm.de; }   // qué sí es y a qué pregunta contestó: la app lo gasta una vez, solo en eso
  if (paso.accion === 'abrir' && typeof cuatroRiesgoSalida_ === 'function' && cuatroRiesgoSalida_(datos.url)) p.nota = SES_NOTA_SALIDA_;
  r.pasos.push(p); if (ap) r.carril = ap; s.ult = ahora;
  return { ok: true, id: p.ref, pid: id, ap: ap };
}
/* sacados (opcional): junta { rol, ap, id, paso } de lo que sale, para su fila «cancelado» en la bitácora. */
function sesCancelar_(s, ref, sacados) {
  var hecho = false;
  SES_ROLES_.forEach(function (k) {
    var r = s.roles[k], n = r.pasos.length;
    r.pasos = r.pasos.filter(function (p) { if (p.ref !== ref) return true; if (sacados) sacados.push({ rol: k, ap: p.ap || '', id: p.id, paso: sesPasoCorto_(p) }); return false; });
    if (r.pasos.length !== n) hecho = true;
  });
  return hecho;
}

/* ¿Quién late? lat = { ipad: { ts, seguro, bandeja }, iphone: … } (la caché del script). */
function sesLate_(lat, ap, ahora, s) { var x = lat && lat[ap]; return !!(x && ahora - Number(x.ts || 0) < Math.max(s || SES_LATE_S_, (Number(x.cada) || 0) * SES_TOLERA_) * 1000); }
/* Cada cuánto late la app: rápido con algo en marcha o recién hecho (el siguiente paso suele venir enseguida). */
function sesCada_(s, activos, ahora) { return activos || sesOcupado_(s, ahora) || ahora - Number(s.ult || 0) < SES_CALIENTE_S_ * 1000 ? SES_CADA_ACTIVO_S_ : SES_CADA_QUIETO_S_; }
/* ¿Algo de Los 4 en marcha en este turno? (un paso en la cola o una pantalla privada). Con ahora, un paso viejo sin
   entregar no cuenta: la app no late cada 3 s ni deja la pantalla despierta por él. */
function sesOcupado_(s, ahora) {
  return SES_ROLES_.some(function (k) { var r = s.roles[k]; return !!(r.pausa || r.pasos.some(function (p) { return !ahora || p.a || ahora - Number(p.ts || 0) < SES_VIEJO_S_ * 1000; })); });
}

/* Los carriles vivos: las apps que laten (el iPad primero). */
function sesVivos_(lat, ahora) { return SES_APPS_.filter(function (a) { return sesLate_(lat, a, ahora, SES_SUELTA_S_) && !sesInactivo_(lat, a, ahora) && !sesFondo_(lat, a, ahora); }); }
/* Inactivo: sin latido en SES_INACTIVO_S_ (aunque su ritmo dijera más), o SES_FONDO_SUELTA_S_ si su último latido dijo
   «al_fondo»: no recibe pasos nuevos hasta volver a latir. */
function sesInactivo_(lat, ap, ahora) {
  var x = lat && lat[ap]; if (!x) return true;
  var hace = ahora - Number(x.ts || 0);
  return hace >= SES_INACTIVO_S_ * 1000 || (x.estado === 'al_fondo' && hace >= SES_FONDO_SUELTA_S_ * 1000);
}
/* Al fondo: la app dijo «al_fondo» hace SES_FONDO_S_ o más (y no volvió a decir «activa»): sus pasos se posponen. */
function sesFondo_(lat, ap, ahora) { var x = lat && lat[ap]; return !!(x && x.estado === 'al_fondo' && ahora - Number(x.fondo || x.ts || 0) >= SES_FONDO_S_ * 1000); }
/* El latido que se guarda de una app: el estado que dijo y desde cuándo está al fondo (prev: el latido anterior). */
function sesLatidoApp_(prev, b, ahora, cada) {
  var estado = SES_ESTADOS_APP_.indexOf(String(b.estado || '')) >= 0 ? String(b.estado) : 'activa';
  var o = { ts: ahora, v: sesCorta_(b.version, 20), seguro: b.seguro === true && estado === 'activa', bandeja: Math.max(0, Math.round(Number(b.bandeja) || 0)), cada: cada, estado: estado };
  if (estado === 'al_fondo') o.fondo = prev && prev.estado === 'al_fondo' && Number(prev.fondo) ? Number(prev.fondo) : ahora;
  return o;
}
/* El plazo (TTL) de un paso: max(SES_DEVUELVE_S_, 45 s × aparatos vivos, 60 s). n: cuántas apps laten. */
function sesTtl_(n) { return Math.max(SES_DEVUELVE_S_, SES_TTL_POR_AP_S_ * Math.max(0, Number(n) || 0), SES_TTL_MIN_S_); }
/* ¿Latió en los últimos SES_FRESCO_S_? */
function sesFresco_(lat, ap, ahora) { var x = lat && lat[ap]; return !!(x && ahora - Number(x.ts || 0) < SES_FRESCO_S_ * 1000); }
/* Cuántos segundos lleva un aparato sin latir: del latido vivo y, si ya salió de la caché, del último guardado (ult: { ap: ts }).
   '' si nunca latió (o no se sabe). */
function sesHace_(lat, ult, ap, ahora) {
  var ts = Number((lat && lat[ap] || {}).ts || 0) || Number(ult && ult[ap] || 0);
  return ts ? Math.max(0, Math.round((ahora - ts) / 1000)) : '';
}
function sesCarrilesNombre_(L) { return L.length ? L.map(function (a) { return SES_NOMBRE_AP_[a]; }).join(' y ') : 'ninguno'; }
/* Los carriles de trabajo (antes un solo turno). Anota en s.turno el aparato principal (el primero vivo, para la vista) y
   la lista de carriles; devuelve la fila de la bitácora si cambió. Ya no frena a nadie: cada carril recibe lo suyo. */
function sesTurno_(s, lat, ahora) {
  var t = s.turno, vivos = sesVivos_(lat, ahora), safari = sesLate_(lat, 'safari', ahora, SES_SUELTA_S_);
  var lista = vivos.length ? vivos : safari ? ['safari'] : [], clave = lista.join('+'), antes = String(t.carriles == null ? t.aparato || '' : t.carriles);
  t.pendiente = '';
  if (clave === antes) return null;
  var de = antes ? antes.split('+') : [];
  t.aparato = lista[0] || ''; t.carriles = clave; t.desde = ahora;
  var ido = de.filter(function (a) { return lista.indexOf(a) < 0; });
  t.porque = !lista.length ? 'Ningún aparato late.' : lista.length === 2 ? 'Trabajan a la vez el iPad y el iPhone.' : ido.length ? 'El ' + SES_NOMBRE_AP_[ido[0]] + ' dejó de latir: sigue el ' + SES_NOMBRE_AP_[lista[0]] + '.' : 'Empieza en el ' + SES_NOMBRE_AP_[lista[0]] + '.';
  return lista.length ? { de: sesCarrilesNombre_(de), a: sesCarrilesNombre_(lista), ap: lista[0], porque: t.porque } : null;
}
/* Donde a Juan le tocó entrar queda su sesión: las demás partes de ese pedido siguen en ese aparato mientras lata.
   Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md) */
function sesCuenta_(R, ap, pedido) { if (pedido && SES_APPS_.indexOf(ap) >= 0) R.cuenta = { ap: ap, ped: String(pedido) }; }
/* El carril de un paso. ctx = { parte, aparato } (la parte del plan que hace el agente y su aparato, si el plan lo fijó);
   ocupados: los roles de Los 4 que trabajan o duermen (cuentan como carga de su carril). → 'ipad' | 'iphone' | 'safari' | '' */
function sesCarril_(s, lat, ahora, rol, ctx, ocupados) {
  ctx = ctx || {}; ocupados = ocupados || [];
  var R = s.roles[rol], vivos = sesVivos_(lat, ahora), safari = sesLate_(lat, 'safari', ahora, SES_SUELTA_S_);
  var todos = vivos.concat(safari ? ['safari'] : []);
  if (!todos.length) return '';
  /* Una prueba del robot puede fijar el aparato unos minutos (sesiones_probar con aparato): cada aparato tiene su propia
     pestaña y su propio login, y un «tocar» pensado para una página no debe caer en la del otro. */
  var t = s.turno; if (t.fijo && Number(t.fijo.hasta) > ahora && vivos.indexOf(t.fijo.a) >= 0) return t.fijo.a;
  if (ctx.aparato && vivos.indexOf(ctx.aparato) >= 0) return ctx.aparato;
  /* Solo una parte nueva: la que ya tiene página sigue en el aparato que la leyó (sus números son de ahí). */
  if (R.cuenta && ctx.pedido && (R.parte || '') !== (ctx.parte || '') && R.cuenta.ped === String(ctx.pedido) && vivos.indexOf(R.cuenta.ap) >= 0) return R.cuenta.ap;
  var aqui = R.carril && todos.indexOf(R.carril) >= 0 ? R.carril : '';
  if (aqui) {
    /* La página vive en la pestaña de ese aparato: se queda, salvo en un paso seguro (una parte nueva, o el Safari cuando
       vuelve una app: la app siempre gana). */
    var x = lat[aqui] || {}, seguro = x.seguro === true && !sesDeJuan_(R, ahora) && !R.pasos.length && !(Number(x.bandeja) > 0 && ocupados.length);
    var misma = (R.parte || '') === (ctx.parte || '');
    if (!seguro || (misma && (aqui !== 'safari' || !vivos.length))) return aqui;
  }
  if (!vivos.length) return 'safari';
  /* Despertar (23-dic-2026): una parte nueva va a un aparato que latió hace poco, si hay uno; el otro puede estar al fondo. */
  var frescos = vivos.filter(function (a) { return sesFresco_(lat, a, ahora); }); if (frescos.length) vivos = frescos;
  var carga = {}; vivos.forEach(function (a) { carga[a] = 0; });
  SES_ROLES_.forEach(function (k) { var o = s.roles[k]; if (k !== rol && carga[o.carril] != null && (o.pasos.length || ocupados.indexOf(k) >= 0)) carga[o.carril]++; });
  var mejor = vivos[0]; vivos.forEach(function (a) { if (carga[a] < carga[mejor]) mejor = a; });
  return mejor;
}

/* Los pasos de este aparato (su carril): se marcan entregados. Lo entregado sin resultado en SES_ENTREGADO_S_ se vuelve a
   dar (la app pudo cerrarse a la mitad). Un paso sin carril (de antes de los carriles) lo toma el primero que late.
   Un paso viejo (SES_VIEJO_S_ sin entregar) ya no se da: sesVencidos_ lo saca y despierta al agente. */
/* La ventana de re-entrega va con los topes de la app (alma-app SesionesReglas.topePaso: descargar 190, adjuntar 75 + leer
   después): re-entregar antes solo duplicaba la fila. */
function sesEntregadoS_(acc) { return acc === 'descargar' ? 220 : acc === 'adjuntar' ? 120 : SES_ENTREGADO_S_; }
/* volvio: el aparato vuelve a latir después de estar inactivo; lo que esperó más de SES_DEVUELVE_S_ sale con reencolado
   (su fila «reencolado» antes de «entregado»: el tiempo dormido no cuenta como freno). */
/* Dos acciones nuevas en el mismo sitio salen con al menos SES_PAUSA_SITIO_MS_ entre una y otra, también si son de dos
   agentes: la segunda sale en el latido siguiente. Un agente solo no lo nota (ejecutar y pensar tarda más). Leer no cuenta.
   El ritmo de la app sigue aparte. */
var SES_PAUSA_SITIO_MS_ = 2000, SES_PAUSA_ACC_ = ['abrir', 'atras', 'tocar', 'escribir', 'adjuntar'];
function sesPausaSitio_(s, R, p, ap, ahora) {
  if (p.a || SES_PAUSA_ACC_.indexOf(p.accion) < 0) return false;
  var h = sesSitio_(p.accion === 'abrir' ? (p.datos || {}).url : sesUrlDe_(R, ap)), sit = {}; if (!h) return false;
  Object.keys(s.sit || {}).forEach(function (k) { var d = ahora - s.sit[k]; if (d >= 0 && d < SES_PAUSA_SITIO_MS_) sit[k] = s.sit[k]; });
  s.sit = sit; if (sit[h]) return true;
  sit[h] = ahora; return false;
}
function sesEntregar_(s, ap, ahora, roles, volvio) {
  var out = [];
  SES_ROLES_.forEach(function (k) {
    if (roles && roles.indexOf(k) < 0) return;   // una pestaña de Safari recibe solo los pasos de su rol
    var R = s.roles[k];
    if (sesDeJuan_(R, ahora, ap)) return;   // la pestaña es de Juan: su agente espera
    R.pasos.forEach(function (p) {
      if (p.ap && p.ap !== ap) return;
      sesSoloMira_(s, R, p, ahora);
      /* Iba a vencer: si su aparato volvió a latir dentro de SES_RECONEXION_S_, sale otra vez (reencola_por_reconexion). */
      var recon = !!p.vence; if (sesNdVencio_(R, p, ahora)) return;
      if (recon && ahora - Number(p.vence) >= SES_RECONEXION_S_ * 1000) return;
      if (!recon && !p.a && ahora - Number(p.ts || 0) >= SES_VIEJO_S_ * 1000) return;
      if (!p.ap) { if (R.pasos.some(function (q) { return q !== p && q.ap === ap; })) return; p.ap = ap; R.carril = ap; }
      if (!recon && p.a === ap && ahora - Number(p.te || 0) < sesEntregadoS_(p.accion) * 1000) return;
      if (!recon && !p.a && p.nd && ahora - Number(p.nd) < SES_NO_DISP_S_ * 1000) return;   // la app lo devolvió al fondo hace poco
      if (sesPausaSitio_(s, R, p, ap, ahora)) return;
      var otra = !recon && p.a === ap, dormido = !recon && !p.a && !!volvio && ahora - Number(p.ts || 0) >= SES_DEVUELVE_S_ * 1000;
      p.a = ap; p.te = ahora;
      var o = { id: p.id, rol: k, accion: p.accion, datos: p.datos }; if (otra) o.reentrega = true; if (dormido) o.reencolado = true;
      if (recon) { o.reencola = SES_REENCOLA_MOTIVOS_[0]; p.vence = 0; p.ts = ahora; s.recon = s.recon || {}; s.recon[ap] = ahora; }   // su espera empieza de nuevo: no vuelve a vencer enseguida
      if (p.nota) o.nota = p.nota;
      if (p.pedido) o.pedido = p.pedido;
      if (p.permiso) { o.permiso = p.permiso; o.permiso_de = p.permiso_de; }
      out.push(o);
    });
  });
  /* Prioridad alta: lo que vuelve por reconexión sale primero. */
  return out.filter(function (o) { return o.reencola; }).concat(out.filter(function (o) { return !o.reencola; }));
}
/* ¿Se puede pasar este paso a otro aparato? Solo lo que no depende de la página abierta en su pestaña, sin entregar. */
function sesMovible_(p) { return !p.a && SES_MOVIBLES_.indexOf(p.accion) >= 0; }
/* El otro aparato vivo para el paso de un rol (sin otro paso de ese rol ni pantalla privada ahí). '' si no hay. */
function sesOtroVivo_(R, p, vivos) {
  return vivos.filter(function (a) { return a !== p.ap && !R.pasos.some(function (q) { return q !== p && q.ap === a; }) && !(R.pausa && R.pausa.ap === a); })[0] || '';
}
/* Reencolo: un «abrir» sin recoger cuyo aparato no late en SES_DEVUELVE_S_ + SES_REENCOLA_S_ pasa al otro aparato vivo (el
   mismo paso y el mismo id: no corre dos veces). → [{ rol, id, de, a, paso }] para sus filas «reencolado». */
function sesReencolar_(s, lat, ahora) {
  var vivos = sesVivos_(lat, ahora), out = [];
  if (!vivos.length) return out;
  SES_ROLES_.forEach(function (k) {
    var R = s.roles[k];
    R.pasos.forEach(function (p) {
      if (!sesMovible_(p) || sesDeJuan_(R, ahora, p.ap) || Number(R.toco) > Number(p.ts) || !p.ap || p.ap === 'safari' || vivos.indexOf(p.ap) >= 0 || p.vence) return;
      var edad = ahora - Number(p.ts || 0);
      if (edad >= SES_VIEJO_S_ * 1000) return;
      /* Su app dijo «al_fondo» hace 20 s o más: el «abrir» no espera los 120 s, pasa ya al otro aparato vivo. */
      if (!sesFondo_(lat, p.ap, ahora) && (edad < (SES_DEVUELVE_S_ + SES_REENCOLA_S_) * 1000 || sesLate_(lat, p.ap, ahora, SES_DEVUELVE_S_))) return;
      var a = sesOtroVivo_(R, p, vivos); if (!a) return;
      out.push({ rol: k, id: p.id, de: p.ap, a: a, paso: sesPasoCorto_(p) });
      if (R.carril === p.ap) R.carril = a;
      p.ap = a; p.te = 0; p.nd = 0;
    });
  });
  return out;
}
function sesFilasReencolo_(ahora, L) { return (L || []).map(function (x) { return sesFila_(ahora, x.rol, x.a, 'reencolado', x.paso, (SES_NOMBRE_AP_[x.de] || x.de) + ' sin latir → ' + SES_NOMBRE_AP_[x.a], x.id); }); }

/* Pasos que nadie va a correr:
     · sin ningún aparato que lata en SES_SIN_APARATO_S_: salen y el agente despierta con el error (y usa el respaldo);
     · en Safari, con la pestaña de ese agente atrás (iOS la duerme) SES_SIN_APARATO_S_;
     · su aparato dejó de latir SES_DEVUELVE_S_ y otro sí late: salen con devuelta (su parte vuelve a la cola). */
/* Gracia de reconexión: un paso de app (no del Safari) que iba a vencer espera SES_RECONEXION_S_ más (p.vence) por si su
   aparato vuelve a latir (sesEntregar_ lo da otra vez); pasada la gracia, vence. → true si sigue esperando. */
function sesGracia_(p, ahora) {
  if (p.ap === 'safari') return false;
  if (!p.vence) { p.vence = ahora; return true; }
  return ahora - Number(p.vence) < SES_RECONEXION_S_ * 1000;
}
/* Un paso que la app devolvió (no_disponible) vence a los 10 min de la primera devolución (p.nd0), o de que Juan suelte la
   pestaña: la reconexión y el otro aparato empiezan su espera de nuevo, pero no esta; si no, daría vueltas sin fin. */
function sesNdVencio_(R, p, ahora) {
  return !!p.nd0 && ahora - Math.max(Number(p.nd0), sesSuelto_(R)) >= SES_VIEJO_S_ * 1000 && (!p.a || ahora - Number(p.te || 0) >= sesEntregadoS_(p.accion) * 1000);
}
/* ¿Este aparato volvió por reconexión (reencola_por_reconexion) en los últimos SES_RECON_RECIENTE_S_? */
function sesReconReciente_(s, ap, ahora) { var t = Number((s.recon || {})[ap]) || 0; return t > 0 && ahora - t < SES_RECON_RECIENTE_S_ * 1000; }
/* ext (opcional): junta { rol, ap, id, ttl } de los pasos cuyo plazo creció, para su fila «ttl_extendido». */
function sesVencidos_(s, lat, ahora, ext) {
  var nadie = !SES_APARATOS_.some(function (a) { return sesLate_(lat, a, ahora, SES_SUELTA_S_); }), out = [];
  var ttlHoy = sesTtl_(sesVivos_(lat, ahora).length);
  var alFrente = sesSafariRoles_(lat, ahora);
  SES_ROLES_.forEach(function (k) {
    var R = s.roles[k];
    R.pasos = R.pasos.filter(function (p) {
      if (sesDeJuan_(R, ahora, p.ap)) return true;   // Juan la está usando: su espera se cuenta desde que la suelte
      var edad = ahora - sesDesde_(R, p), ttl = Number(p.ttl) || ttlHoy;
      if (sesNdVencio_(R, p, ahora)) {
        out.push({ rol: k, ref: p.ref, ap: p.ap, id: p.id, motivo: 'ttl_expirado', ttl: SES_VIEJO_S_, ttl_extendido: !!p.ext, error: 'La app devolvió tu paso y en 10 min no pudo correrlo. Si todavía hace falta, pídelo otra vez.' });
        return false;
      }
      if (p.vence && ahora - Number(p.vence) < SES_RECONEXION_S_ * 1000) return true;   // en su gracia de reconexión
      /* En Safari, la pestaña de ese agente tiene que estar al frente (iOS duerme las de atrás). */
      var sinPestana = p.ap === 'safari' && alFrente.indexOf(k) < 0;
      var venc = !p.a && edad >= SES_VIEJO_S_ * 1000 ? 'Tu paso esperó más de 10 min sin que un aparato lo recogiera y no corrió. Si todavía hace falta, pídelo otra vez.'
        : (nadie || sinPestana) && edad >= SES_SIN_APARATO_S_ * 1000 ? (nadie ? 'Ninguna app de Alma ni pestaña de Safari estuvo abierta en ' + Math.round(SES_SIN_APARATO_S_ / 60) + ' min: el paso no corrió. Usa el respaldo o duerme hasta que Juan abra la app.'
          : 'Tu pestaña de Safari no estuvo al frente en ' + Math.round(SES_SIN_APARATO_S_ / 60) + ' min (iOS duerme las de atrás): el paso no corrió. Entrega lo que tienes o duerme hasta que Juan la abra en Los 4 en Safari.')
        : p.vence ? 'Tu aparato no volvió a tiempo y el paso no corrió. Si todavía hace falta, pídelo otra vez.' : '';
      if (venc) {
        if (sesGracia_(p, ahora)) return true;
        out.push({ rol: k, ref: p.ref, ap: p.ap, id: p.id, error: venc, motivo: !p.a && edad >= SES_VIEJO_S_ * 1000 ? 'ttl_expirado' : 'sin_heartbeat', ttl: !p.a && edad >= SES_VIEJO_S_ * 1000 ? SES_VIEJO_S_ : SES_SIN_APARATO_S_, ttl_extendido: !!p.ext });
        return false;
      }
      /* Un «abrir» sin recoger espera 30 s más: sesReencolar_ lo pasa al otro aparato sin que el agente empiece de cero. */
      var gracia = sesMovible_(p) && edad < (SES_DEVUELVE_S_ + SES_REENCOLA_S_) * 1000;
      if (!nadie && !gracia && p.ap && p.ap !== 'safari' && edad >= ttl * 1000 && !sesLate_(lat, p.ap, ahora, ttl)) {
        /* Late tarde pero vuelve (reconexión en los últimos 10 min): una sola vez, 60 s más antes de darlo por perdido. */
        if (!p.ext && sesReconReciente_(s, p.ap, ahora)) { p.ext = true; p.ttl = ttl + SES_TTL_EXTRA_S_; if (ext) ext.push({ rol: k, ap: p.ap, id: p.id, ttl: p.ttl }); return true; }
        out.push({ rol: k, ref: p.ref, ap: p.ap, id: p.id, devuelta: true, motivo: SES_APPS_.indexOf(p.ap) >= 0 ? 'sin_heartbeat' : 'aparato_desconocido', ttl: ttl, ttl_extendido: !!p.ext, error: 'El ' + SES_NOMBRE_AP_[p.ap] + ' dejó de latir: el paso no corrió y tu parte vuelve a la cola para que la siga un aparato que late (su pestaña empieza de cero: abre la página otra vez).' });
        if (R.carril === p.ap) R.carril = '';
        if (R.pausa && R.pausa.ap === p.ap) R.pausa = null;
        return false;
      }
      return true;
    });
  });
  return out;
}

/* Las últimas 5 cosas que hizo un agente (Juan, 12-dic-2026: «un historial con las últimas 5 cosas que hizo ese agente,
   el proceso, no solo la página»). */
function sesHist_(s, rol, que, ahora, tipo) {
  var r = s.roles[rol]; if (!r || !String(que || '').trim()) return;
  r.hist.push({ ts: ahora, que: sesCorta_(que, SES_HIST_LARGO_), tipo: sesCorta_(tipo || '', 16) });
  if (r.hist.length > SES_HIST_) r.hist = r.hist.slice(-SES_HIST_);
}
/* Cómo se dice un paso (para la bitácora: sin texto escrito ni dirección completa). */
function sesPasoCorto_(p) {
  var d = p.datos || {};
  return p.accion + (d.url ? ' ' + sesSitio_(d.url) : '') + (d.numero ? ' #' + d.numero : '') + (d.texto && p.accion === 'escribir' ? ' (' + String(d.texto).length + ' letras)' : '') +
    (d.archivos ? ' (' + d.archivos.length + ' archivos)' : '') + (d.confirmado ? ' con permiso' : '');
}
/* extra (opcional): un texto = por qué se reencoló, solo de la lista cerrada SES_REENCOLA_MOTIVOS_ (columna reencola_motivo); o { motivo, hace, ttl } para un «vencido» o «devuelta», o { hace, ttl } para un «paso» (solo números y la
   palabra de la lista cerrada SES_MOTIVOS_VENCE_: nada de texto de páginas). */
function sesFila_(ahora, rol, ap, tipo, paso, res, id, extra) {
  var f = { ts: ahora, rol: rol || '', aparato: ap || '', tipo: tipo, paso: sesCorta_(paso, 120), resultado: sesCorta_(res, 120), id: sesCorta_(id || '', 40) };
  if (SES_REENCOLA_MOTIVOS_.indexOf(extra) >= 0) f.reencola_motivo = extra;
  else if (extra) {
    if (SES_MOTIVOS_VENCE_.indexOf(extra.motivo) >= 0) f.motivo = extra.motivo;
    if (extra.hace !== '' && extra.hace != null && isFinite(Number(extra.hace))) f.latido_hace_s = Math.max(0, Math.round(Number(extra.hace)));
    if (Number(extra.ttl) > 0) f.ttl_s = Math.round(Number(extra.ttl));
  }
  return f;
}

/* El resultado de un paso que manda la app. r = { id, ok, titulo, url, texto, elementos, cambio, error, te_toca: { motivo,
   sitio }, necesita_permiso, que, fila, archivo: { id, nombre, bytes }, archivos, enlaces }. → { ok, rol, ref, dato (lo que le
   llega al agente), privada, permiso, fila } o { ok: false, error }. */
/* vivos (opcional): los aparatos que laten, para reencolar un paso que la app devolvió con no_disponible. */
/* Lo que se ve en una página se tacha antes de guardarlo o de dárselo al agente: las llaves (cuatroTaparLlaves_) y las
   tarjetas, con la única función que las tacha (secretosDatos_, secretos.js). En una dirección web solo se mira lo que va
   después de «?» o «#»: el camino lleva el número del anuncio y con él se abre la página y vale el permiso. */
function sesTapar_(v) {
  v = typeof cuatroTaparLlaves_ === 'function' ? cuatroTaparLlaves_(v || {}) : (v || {});
  if (typeof secretosDatos_ !== 'function') return v;
  return (function ver(x) {
    if (typeof x === 'string' && /^https?:\/\/\S+$/i.test(x)) { var c = x.search(/[?#]/); return c < 0 ? x : x.slice(0, c) + secretosDatos_(x.slice(c)); }
    if (Array.isArray(x)) return x.map(ver);
    if (x && typeof x === 'object') { var o = {}; Object.keys(x).forEach(function (k) { o[k] = ver(x[k]); }); return o; }
    return secretosDatos_(x);
  })(v);
}
/* De un paso «tarjeta» no entra nada de la página: solo si salió, el motivo de la app y a quién le toca (Decisión 071). */
function sesSoloTarjeta_(r) {
  var o = {}; ['id', 'ok', 'error', 'te_toca', 'no_disponible', 'juan', 'url'].forEach(function (k) { if (r[k] !== undefined) o[k] = r[k]; });
  return o;
}
function sesResultado_(s, ap, r, ahora, vivos) {
  r = sesTapar_(r);   // una llave a la vista nunca se guarda ni llega al modelo (Decisión 116 (docs/decisiones/116-los-4-bloquean-el-valor-de-una-llave.md))
  var rol = null, p = null;
  SES_ROLES_.forEach(function (k) { s.roles[k].pasos.forEach(function (q) { if (q.id === String(r.id || '')) { rol = k; p = q; } }); });
  if (!rol) return { ok: false, error: 'Ese paso ya no está (se canceló o venció).' };
  var R = s.roles[rol];
  if (p.a !== ap) return { ok: false, error: 'Ese paso es de otro aparato.' };
  if (p.accion === 'tarjeta') r = sesSoloTarjeta_(r);
  /* La app estaba al fondo y no lo intentó (no_disponible): el paso sigue en la cola, sin error y sin despertar al agente.
     Un «abrir» pasa al otro aparato vivo; lo demás espera a que esta app vuelva a la pantalla. La app contesta lo mismo si
     Juan acaba de tocar esa pestaña (la app nueva lo dice con juan: true): entonces no pasa a ninguno, espera a que la suelte.
     Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md) */
  if (r.no_disponible === true) {
    if (!p.nd0) p.nd0 = ahora;
    var suya = r.juan === true || sesManoViva_(R, ahora) || Number(R.toco) > Number(p.ts) || ahora - (Number(R.toco) || 0) < SES_NO_DISP_S_ * 1000;
    var pc = sesPasoCorto_(p), otro = !suya && SES_MOVIBLES_.indexOf(p.accion) >= 0 ? sesOtroVivo_(R, p, (vivos || []).filter(function (a) { return a !== ap; })) : '';
    p.a = ''; p.te = 0; p.nd = otro ? 0 : ahora;
    if (otro) { p.ap = otro; if (R.carril === ap) R.carril = otro; }
    return { ok: true, rol: rol, ref: p.ref, accion: p.accion, no_disponible: true,
      fila: sesFila_(ahora, rol, otro || ap, 'reencolado', pc, suya ? 'Juan está en la pestaña: espera' : 'app al fondo' + (otro ? ' → ' + SES_NOMBRE_AP_[otro] : ': espera que vuelva'), p.id) };
  }
  R.pasos = R.pasos.filter(function (q) { return q !== p; }); R.aparato = ap; s.ult = ahora;
  var pasoC = sesPasoCorto_(p), out = { ok: true, rol: rol, ref: p.ref, accion: p.accion };
  if (r.te_toca && typeof r.te_toca === 'object') {
    var motivo = SES_MOTIVOS_[r.te_toca.motivo] ? r.te_toca.motivo : 'clave', sitio = sesSitio_('https://' + String(r.te_toca.sitio || '').replace(/^https?:\/\//, '')) || sesSitio_(sesUrlDe_(R, ap));
    R.pausa = { motivo: motivo, sitio: sitio, desde: ahora, ap: ap, pag: sesPagina_(sesUrlOk_(r.url) ? r.url : '') }; if (motivo === 'pago' && p.accion === 'tarjeta' && ap !== 'safari' && typeof tjaGasto_ === 'function' && tjaGasto_(ahora).ent[p.id]) { R.pausa.puesta = true; if (r.te_toca.medias === true) R.pausa.medias = true; }   // nada de la página: solo qué y dónde
    if (/^(clave|codigo|captcha)$/.test(motivo)) sesCuenta_(R, ap, p.pedido);
    if (motivo === 'boton') { R.visto = null; if (r.te_toca.que) R.pausa.que = sesCorta_(r.te_toca.que, 120); }   // y cuál botón: lo toca Juan, no hay sí que pedir
    sesHist_(s, rol, 'Te toca a ti: ' + (R.pausa.que || sesPausaDice_(R.pausa).toLowerCase()), ahora, 'te_toca');
    out.privada = { motivo: motivo, sitio: sitio, aviso: sesPausaDice_(R.pausa) };
    out.fila = sesFila_(ahora, rol, ap, 'te_toca', pasoC, motivo + ' · ' + sitio, p.id);
    return out;
  }
  /* La página pide entrar y no lo dijo la app: le toca a Juan ya, sin gastar un turno del agente ni guardar nada de ella. */
  var entra = (rol === 'navegador' || (R.abrio && R.abrio.ped === p.pedido)) && r.ok !== false && !r.error && !r.tapado && !r.necesita_permiso && !/^(prueba|base)-/.test(p.ref) && (!R.libre || R.libre !== sesPagina_(r.url)) ? sesPideEntrar_(r.url, r.elementos) : '';
  if (entra === 'quizas' && !p.otra) {   // puede ir de paso a otra página: se mira una vez más, sin despertar al agente
    s.n = (Number(s.n) || 0) + 1;
    R.pasos.push({ id: 'ps' + ahora.toString(36) + '-' + s.n, ref: p.ref, accion: 'leer', datos: {}, ts: ahora, ap: ap, a: '', te: 0, pedido: p.pedido, otra: 1, tras: p.tras });
    out.espera = true; out.fila = sesFila_(ahora, rol, ap, 'resultado', pasoC, 'parece una entrada: mira otra vez', p.id);
    return out;
  }
  if (entra) {
    R.pausa = { motivo: 'clave', sitio: sesSitio_(r.url), desde: ahora, ap: ap, pag: sesPagina_(r.url) };
    R.fallos = 0; R.tapado = false; sesCuenta_(R, ap, p.pedido);
    sesHist_(s, rol, 'Te toca a ti: ' + sesPausaDice_(R.pausa).toLowerCase(), ahora, 'te_toca');
    out.privada = { motivo: 'clave', sitio: R.pausa.sitio, aviso: sesPausaDice_(R.pausa) };
    out.fila = sesFila_(ahora, rol, ap, 'te_toca', pasoC, 'clave · ' + R.pausa.sitio, p.id);
    return out;
  }
  if (sesUrlOk_(r.url)) { R.url = sesCorta_(r.url, 300); R.urls = R.urls || {}; R.urls[ap] = R.url; }
  if (r.titulo != null) R.titulo = sesCorta_(r.titulo, 100);
  /* Un error de solo espacios es un error sin motivo (Mejora de navegación, 13-dic-2026: llegaba «error: » vacío). */
  var errTxt = r.error ? sesCorta_(r.error, 300) : '';
  var bien = (p.accion === 'tarjeta' ? r.ok === true : r.ok !== false) && !errTxt && !r.tapado;   // con «tarjeta», el sí se dice
  R.ultimo = { paso: pasoC, ts: ahora, ok: bien };
  if (!bien && p.accion === 'abrir') R.abrio = null;   // no cargó: el agente sí puede abrirla otra vez
  R.fallos = bien ? 0 : (Number(R.fallos) || 0) + 1; R.tapado = !bien && !!r.tapado;   // REGLA_TRABADO (cuatrobase.js): errores y lo que tapa la página
  var dato = p.accion === 'tarjeta' ? { ok: bien } : { ok: bien, url: sesUrlDe_(R, ap), titulo: R.titulo };   // con «tarjeta», solo ok, error y el cambio de tjaResultado_
  /* Un error siempre se puede leer (Juan, 13-dic-2026: «tocar» tapado por un aviso llegaba como ok:false sin motivo). */
  var err = errTxt || (!bien ? sesErrorLegible_(p, r) : '');
  if (err) dato.error = err;
  if (p.tras) { dato.nota = 'Juan ya terminó y así quedó la página: sigue con lo que falta, sin volver a abrirla.'; out.entro = bien && sesUrlOk_(r.url) && !r.necesita_permiso && sesPagina_(r.url) !== R.libre && !sesSigueEntrada_(r.url) ? sesSitio_(r.url) : ''; }
  if (p.antes) dato.nota = 'Juan usó tu pestaña: «' + p.antes + '» no se hizo y así quedó la página. Sigue desde aquí, sin volver a abrirla.';
  if (r.texto) dato.texto = sesCorta_(r.texto, 1800);
  if (Array.isArray(r.elementos)) dato.elementos = r.elementos.slice(0, 60).map(function (x) { return sesCorta_(x, 110); });
  if (r.cambio) dato.cambio = sesCorta_(r.cambio, 400);
  if (Array.isArray(r.enlaces)) dato.enlaces = r.enlaces.slice(0, 60).map(function (x) { return { texto: sesCorta_((x || {}).texto, 80), url: sesUrlOk_((x || {}).url) ? String(x.url).slice(0, 400) : '' }; });
  var limpioArch = function (a) { a = a || {}; return { id: sesCorta_(a.id, 40), nombre: sesCorta_(a.nombre, 120), bytes: Math.max(0, Math.round(Number(a.bytes) || 0)), de: sesCorta_(a.de, 16) }; };
  if (r.archivo) dato.archivo = limpioArch(r.archivo);
  if (Array.isArray(r.archivos)) dato.archivos = r.archivos.slice(0, 100).map(limpioArch);
  /* Lo que la app vio queda guardado para la pregunta de Juan (sesPedirPermiso_): el botón y su fila, o la ruta. Otro paso que
     cambia la página lo borra. Decisión 189 (docs/decisiones/189-el-paso-dice-su-pedido.md) */
  if (r.necesita_permiso) {
    dato.necesita_permiso = true; dato.que = sesCorta_(r.que, 160); if (r.fila) dato.fila = sesCorta_(r.fila, 120);
    R.visto = { tipo: p.accion === 'abrir' ? 'abrir' : 'tocar', que: dato.que, fila: dato.fila || '', numero: String((p.datos || {}).numero || ''), de: p.id, ped: String(p.pedido || ''), ap: ap, ts: ahora };
    if (p.accion === 'abrir') R.visto.huella = sesHuella_((p.datos || {}).url);
    dato.instruccion = p.accion === 'abrir' ? 'Abrir esa dirección hace algo con la cuenta: no se abrió. Si de verdad hace falta, usa pedir_permiso (para qué, en qué página): Juan ve la dirección, y con su sí la abres otra vez.'
      : 'Eso borra, envía, cancela o confirma: no se tocó. Si de verdad hace falta, usa pedir_permiso (qué anuncio, cuántas se borran y, si reemplazas fotos, cuántas nuevas ya quedaron) y duermes hasta el sí de Juan, que vale para ese botón. Nunca borres fotos que reemplazas antes de comprobar que las nuevas quedaron.';
  } else if (['abrir', 'tocar', 'atras'].indexOf(p.accion) >= 0) R.visto = null;
  var resC = r.necesita_permiso ? 'necesita permiso' : !bien ? 'error: ' + (r.tapado ? 'algo tapa el elemento' : errTxt ? sesCorta_(errTxt, 80) : 'sin motivo de la app') : 'ok' + (dato.elementos ? ' · ' + dato.elementos.length + ' elementos' : '') +
    (dato.archivo ? ' · archivo ' + Math.round(dato.archivo.bytes / 1024) + ' KB' : '') + (dato.archivos ? ' · ' + dato.archivos.length + ' archivos' : '');
  var dijo = p.accion === 'abrir' ? 'Abrió ' + (R.titulo ? '«' + R.titulo + '»' : sesSitio_(R.url)) : p.accion === 'descargar' && dato.archivo ? 'Bajó ' + dato.archivo.nombre
    : p.accion === 'adjuntar' ? 'Adjuntó ' + (p.datos.archivos || []).length + ' archivos' : r.necesita_permiso ? 'Se detuvo antes de «' + sesCorta_(r.que, 50) + '»' : '';
  if (dijo && bien) sesHist_(s, rol, dijo, ahora, 'pestana');
  out.dato = dato; out.fila = sesFila_(ahora, rol, ap, 'resultado', pasoC, resC, p.id);
  return out;
}

/* El error de un paso que no salió y no dijo por qué (la bitácora no lo guarda: puede traer texto de la página). */
function sesErrorLegible_(p, r) {
  if (r.tapado) return 'Algo tapa el elemento' + (r.tapado_por ? ' (' + sesCorta_(r.tapado_por, 80) + ')' : '') + ': no se tocó. Lee la página, cierra el aviso o la ventana que lo tapa (su botón de cerrar) y vuelve a ' + (p.accion === 'escribir' ? 'escribir.' : 'tocar.');
  return 'La pestaña no pudo hacer «' + sesPasoCorto_(p) + '» y no dijo por qué. Lee la página para ver qué pasó antes de repetirlo.';
}
/* ¿El agente duerme esperando una tarea del Safari (el respaldo, ref del Departamento de Navegación, nunca «ps…» de la
   pestaña de la app) desde hace más de minimo ms? */
function sesEsperaSafari_(a, ahora, minimo) {
  return !!(a && a.estado === 'durmiendo' && a.espera && a.espera.que === 'pagina' && a.espera.ref && !/^ps/.test(String(a.espera.ref)) &&
    ahora - Number(a.espera.desde || 0) >= (minimo || 0));
}
/* «Listo» de Juan en la pantalla privada. */
/* Lo que un agente le pide a Juan dentro de la página donde ya está (herramienta pedir_a_juan): q viene de pideClaro_. Usa la misma
   pausa «boton» de «Te toca a ti»: Juan la hace con su dedo y dice «Listo». Una a la vez, y nunca en la página de entrar (eso lo
   pide la página). Decisión 259 (docs/decisiones/259-los-4-guian-dentro-de-la-pagina.md) */
function sesPideJuan_(s, rol, ahora, q) {
  var R = s.roles[rol], ap = R ? R.carril || R.aparato || '' : '', url = R ? sesUrlDe_(R, R.carril) : '';
  if (!R) return { ok: false, error: 'rol desconocido' };
  if (R.pausa || R.pide) return { ok: false, error: 'Juan ya tiene algo tuyo por hacer: espera a que termine.' };
  if (!ap || !sesUrlOk_(url)) return { ok: false, error: 'Primero deja abierta en tu pestaña la página exacta donde está eso.' };
  if (sesSigueEntrada_(url)) return { ok: false, error: 'Esa es la página de entrar: abre la página exacta donde está eso; si pide entrar, la app se lo muestra a Juan y después te despierta.' };
  R.pausa = { motivo: 'boton', que: q.corto, nombre: q.nombre, detalle: q.detalle, sitio: sesSitio_(url), desde: ahora, ap: ap, pag: sesPagina_(url) };
  R.visto = null; R.toco = ahora;
  sesHist_(s, rol, 'Te toca a ti: ' + q.corto, ahora, 'te_toca');
  return { ok: true, sitio: R.pausa.sitio, fila: sesFila_(ahora, rol, ap, 'te_toca', 'le pide algo a Juan', 'boton · ' + R.pausa.sitio) };
}
function sesListo_(s, rol, ahora) {
  var R = s.roles[rol]; if (!R || !R.pausa) return { ok: false, error: 'Esa pestaña no estaba en una pantalla privada.' };
  var pz = R.pausa; R.pausa = null; delete R.mano; R.toco = ahora; R.libre = pz.pag || '';   // si Juan dice «Listo» y la página sigue igual, no se le vuelve a pedir
  sesHist_(s, rol, pz.motivo === 'boton' ? 'Juan terminó su parte en la página' : 'Juan terminó la pantalla privada', ahora, 'listo');
  return { ok: true, motivo: pz.motivo, pausa: pz, fila: sesFila_(ahora, rol, '', 'listo', 'te toca', pz.motivo + ' · ' + pz.sitio) };
}
/* Lo que nunca se pide con un sí: pagar, contratar y firmar. Y lo que borra, con sus reglas. Sobre texto llano. */
var SES_PROHIBIDO_ = /\b(pagar|paga|pay|checkout\w*|comprar|compra|buy|purchase|place ?order|(realizar|hacer|confirmar|enviar) (el )?(pago|pedido)|order (new|create|confirm|place|pay)|cobrar|contratar|contrata|hire|firmar|firma|e ?sign|sign (the |this |your |my )?(contract|lease|agreement|document))\b/;
var SES_BORRA_ = /\b(borr|elimin|quit|delet|remov|erase|supprim|excluir)/;
var SES_FOTOS_ = /\b(foto|imagen|galeria|photo|image|picture|gallery)/;
function sesLlano_(t) { return String(t || '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
/* Una dirección para comparar, sin guardarla (puede llevar datos después de «?»). */
function sesHuella_(u) { var h = 5381, g = 52711, t = String(u || ''); for (var i = 0; i < t.length; i++) { h = (h * 33 ^ t.charCodeAt(i)) >>> 0; g = (g * 31 + t.charCodeAt(i)) >>> 0; } return t.length + '-' + h.toString(36) + g.toString(36); }
/* El agente pide permiso para algo que borra, envía o confirma, o para abrir una dirección que hace algo con solo abrirla.
   Juan lee lo que la app vio (el botón y su fila, o la ruta) y, aparte, lo que dice el agente. → { ok, pedido }
   ped: el pedido de Los 4 que lo pide (lo pone el Hub, nunca p); el sí vale solo para él. */
function sesPedirPermiso_(s, rol, ahora, p, ped) {
  p = p || {};
  var R = s.roles[rol]; if (!R) return { ok: false, error: 'rol desconocido' };
  /* Abrir un sitio no seguro (Decisión 097): el permiso vale para ese sitio; Juan ve sus riesgos en la pregunta. */
  if (p.sitio && typeof sitioSeguro_ === 'function') {
    if (!sesUrlOk_(p.sitio)) return { ok: false, error: 'Solo direcciones https completas.' };
    var sg = sitioSeguroRed_(p.sitio, true);   // guardado: sitioPrevio_ preguntó antes del candado
    if (sg.nivel !== 'no_seguro') return { ok: false, error: 'Ese sitio es seguro: ábrelo sin pedir permiso.' };
    R.pide = { que: 'Abrir ' + sg.sitio + ', que no es seguro', anuncio: sesCorta_(sg.riesgos.join(' '), 160), borrar: 0, nuevas: 0, alcance: 'sitio:' + sg.sitio, ts: ahora, sitio: 1 };
    sesHist_(s, rol, 'Pide tu sí: abrir ' + sg.sitio + ' (no es seguro)', ahora, 'permiso');
    return { ok: true, pedido: R.pide, aviso: sitioPermisoTexto_(sg) + ' ¿Sigo?', fila: sesFila_(ahora, rol, '', 'permiso', sesCorta_('abrir ' + sg.sitio, 60), 'pide · sitio:' + sg.sitio) };
  }
  /* La pregunta es sobre lo que la app vio, no sobre lo que el agente cuenta: sin un paso detenido no hay pregunta. */
  var v = R.visto; if (!v || v.ped !== String(ped || '') || ahora - Number(v.ts) > SES_PERMISO_MIN_ * 60000) return { ok: false, error: 'Primero da el paso (tocar ese botón o abrir esa dirección): la app no lo hace, dice qué es, y con eso le preguntas a Juan.' };
  var abre = v.tipo === 'abrir', dice = sesCorta_(p.que, 160), anuncio = sesCorta_(p.anuncio, 120), borrar = Math.round(Number(p.borrar) || 0), nuevas = Math.round(Number(p.nuevas) || 0);
  if (dice.length < 5 || anuncio.length < 3) return { ok: false, error: 'Falta qué vas a hacer y en qué anuncio o página.' };
  /* Pagar, contratar y firmar, nunca: por lo que dice el botón o la ruta, y en un botón también por lo que dice el agente. */
  if (SES_PROHIBIDO_.test(sesLlano_(v.que)) || (!abre && /\b(pag|compr|cobr|contrat|firm)/i.test(dice))) return { ok: false, error: 'Pagar, contratar o firmar no es un permiso: para pagar, llegue_al_pago (Aprobar pago); lo demás lo hace Juan.' };
  var borra = SES_BORRA_.test(sesLlano_(v.que)) || (!abre && SES_BORRA_.test(sesLlano_(dice)));
  /* Reemplazo de fotos: por lo que vio la app, por lo que dice el agente o por la página. Lo demás se borra sin reemplazo, y la
     pregunta lo dice. */
  var fotos = borra && SES_FOTOS_.test(sesLlano_([v.que, v.fila, dice, anuncio, sesUrlDe_(R, v.ap)].join(' ')));
  if (fotos && !(nuevas > 0)) return { ok: false, error: 'Antes de borrar, comprueba que las nuevas quedaron subidas (cuántas nuevas hay ya en el anuncio).' };
  /* Reemplazo uno por uno (Juan, 12-dic-2026): cada vieja se borra solo cuando su corregida ya está publicada; nunca más
     viejas que nuevas. */
  if (fotos && borrar > nuevas) return { ok: false, error: 'Cada foto vieja se borra solo cuando su nueva ya está publicada: hay ' + nuevas + ' nuevas y quieres borrar ' + borrar + '. Sube y comprueba las que faltan, o borra solo las que ya tienen su nueva.' };
  var alcance = sesAlcance_(sesUrlDe_(R, v.ap)); if (!alcance) return { ok: false, error: 'Tu pestaña no tiene una página abierta: abre el anuncio primero.' };
  var nom = (typeof cuatroRol_ === 'function' && cuatroRol_(rol) || {}).nombre || rol, que = v.que + (v.fila ? ' en «' + v.fila + '»' : '');
  R.pide = { que: que, anuncio: 'El ' + nom + ' dice: ' + dice + ', en ' + anuncio, dice: dice, borrar: borrar, nuevas: nuevas, alcance: alcance, ts: ahora, ped: v.ped, tipo: v.tipo, de: v.de, numero: v.numero };
  if (abre) R.pide.huella = v.huella;
  R.visto = null;
  var sola = borra && !fotos, cuenta = sola ? 'se borra' + (borrar > 1 ? 'n ' + borrar : '') + ' sin reemplazo' : [borrar ? 'se borran ' + borrar : '', nuevas ? 'ya quedaron ' + nuevas + ' nuevas' : ''].filter(Boolean).join(' y ');
  if (sola) { R.pide.anuncio += ': ' + cuenta; R.pide.borrar = R.pide.nuevas = 0; }   // la app cuenta viejas y nuevas solo en un reemplazo
  var aviso = que + '. El ' + nom + ' dice: ' + dice + ' en ' + anuncio + (cuenta ? ': ' + cuenta : '') + '. ¿Sigo?';
  sesHist_(s, rol, 'Pide tu sí: ' + que, ahora, 'permiso');
  return { ok: true, pedido: R.pide, aviso: aviso, fila: sesFila_(ahora, rol, '', 'permiso', sesCorta_(dice, 60), 'pide · ' + alcance) };
}
/* El sí (o el no) de Juan: vale para ese pedido, ese botón o esa dirección, ese anuncio y por SES_PERMISO_MIN_ minutos. */
function sesPermiso_(s, rol, ahora, si, de) {
  var R = s.roles[rol]; if (!R || !R.pide) return { ok: false, error: 'Esa pestaña no pidió permiso.' };
  if (de && de !== R.pide.de) return { ok: false, error: 'La pregunta cambió: léela otra vez antes de decir que sí.' };
  var pd = R.pide; R.pide = null;
  R.permiso = si ? { alcance: pd.alcance, hasta: ahora + SES_PERMISO_MIN_ * 60000, pedido: String(pd.ped || ''), id: 'pm' + ahora.toString(36), tipo: pd.tipo || '', de: pd.de || '', numero: pd.numero || '', huella: pd.huella || '' } : null;
  sesHist_(s, rol, si ? 'Juan dijo sí: ' + pd.que : 'Juan dijo que no', ahora, 'permiso');
  return { ok: true, si: !!si, pedido: pd, fila: sesFila_(ahora, rol, '', si ? 'permiso_si' : 'permiso_no', sesCorta_(pd.dice || pd.que, 60), pd.alcance) };
}

/* ── Juan en la pestaña de un agente (Juan, 17-dic-2026: «el usuario humano debería poder escribir en la barra de URL y
   navegar él… y ahí mismo podemos darle instrucción a Los 4 para hacer correcciones: no quiero que lo compres en esta
   tienda, quiero que te metas a esta otra»). Glosario: «Navegar a mano» y «Corrección de Juan».
   · sesMano_: Juan toma la pestaña (escribe en su barra de direcciones): el Hub no le entrega pasos a ese rol mientras la
     tenga (sesEntregar_), como mucho SES_MANO_S_ (antes de que un paso en espera venza a los 10 min). Al soltarla, queda
     en «Lo que hizo» dónde la dejó y el agente lo sabe por el contexto del pedido.
   · sesCorregir_: lo que Juan le dice a un agente (escrito o con la voz) llega como instrucción suya al contexto del pedido
     (contexto_de_juan, cuatroLContextoSumar_), queda en «Lo que hizo» y, si el agente estaba trabado esperando a una
     persona, lo despierta con ella. Nada con claves ni tarjetas (cuatroSecreto_). ── */
var SES_MANO_S_ = 480, SES_CORREGIR_MIN_ = 3, SES_CORREGIR_MAX_ = 300;
/* LA PESTAÑA ES DE JUAN (26-dic-2026: «estaba poniendo un símbolo y ¡pum!, se reinició la página otra vez»). Mientras le toca
   (pausa), se le pregunta (pide) o la tiene en la mano, nada llega a su página: ni pasos, ni reencolo, ni vencimiento, ni la
   Base. R.toco: la última vez que la tocó o la soltó. Lo que el agente pidió antes de eso ya no se corre: sale como «leer»
   (sesSoloMira_), así la página no se recarga ni al vencer SES_MANO_S_, que se cuenta desde su último toque.
   Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md) */
var SES_MIRA_ = ['leer', 'esperar', 'enlaces', 'bandeja', 'descargar'];
/* ap: el aparato (cada uno tiene su pestaña: la pantalla privada de uno no frena al otro); sin ap, cualquiera. */
function sesDeJuan_(R, ahora, ap) { return !!(R && (R.pide || (R.pausa && (!ap || !R.pausa.ap || R.pausa.ap === ap)))) || sesManoViva_(R, ahora); }
/* Hasta cuándo fue suya: desde ahí se cuentan las esperas. */
function sesSuelto_(R) { return R && R.mano ? Number(R.mano) + SES_MANO_S_ * 1000 : Number(R && R.toco) || 0; }
function sesDesde_(R, p) { return Math.max(Number(p.ts) || 0, sesSuelto_(R)); }
function sesSoloMira_(s, R, p, ahora) {
  if (!R.toco || Number(p.ts) >= Number(R.toco) || SES_MIRA_.indexOf(p.accion) >= 0) return;
  s.n = (Number(s.n) || 0) + 1;
  p.antes = sesPasoCorto_(p); p.id = 'ps' + ahora.toString(36) + '-' + s.n; p.accion = 'leer'; p.datos = {}; p.a = ''; p.te = 0; p.ts = ahora; p.vence = 0;
  delete p.nota; delete p.permiso; delete p.permiso_de;
}
/* ¿Esta página pide entrar? La app reconoce una contraseña a la vista; un login que empieza solo con el correo, o en un
   recuadro de otro sitio, no lo ve y el agente seguía dando pasos encima de Juan. 'si': dirección de entrada con su campo o
   su botón; 'quizas': dirección de entrada sin nada que leer (se mira otra vez antes de llamar a Juan); '' si no. */
var SES_ENTRAR_RUTA_ = /^(log-?in|log-?on|sign-?in|iniciar-?sesion|inicio-?sesion|acceder|ingresar|sso)(\.[a-z]{2,5})?$/i;
var SES_ENTRAR_SITIO_ = ['accounts.google.com', 'login.microsoftonline.com', 'login.live.com', 'idmsa.apple.com', 'appleid.apple.com'];
var SES_ENTRAR_CAMPO_ = /campo.*(correo|e-?mail|usuario|user ?name|tel[eé]fono|phone|apple|cuenta|account|contrase|password)|(continuar|continue|sign in|log in|iniciar sesi[oó]n|entrar|acceder|ingresar) (con|with) |passkey|llave de acceso/i;
function sesPideEntrar_(url, elementos) {
  var ruta = String(url || '').replace(/^https?:\/\/[^\/?#]+/i, '').split(/[?#]/)[0].split('/').filter(Boolean).pop() || '';
  if (!SES_ENTRAR_RUTA_.test(ruta) && SES_ENTRAR_SITIO_.indexOf(sesSitio_(url)) < 0) return '';
  var L = Array.isArray(elementos) ? elementos.map(String) : [];
  return L.some(function (x) { return SES_ENTRAR_CAMPO_.test(x); }) ? 'si' : L.length <= 12 ? 'quizas' : '';
}
/* ¿Podría seguir en la entrada? Para soltar la pestaña: mira toda la ruta (contraseña, código, verificación, recuperar). Ante la duda, sí. */
var SES_ENTRADA_RE_ = /(^|[-_.])(log-?in|log-?on|sign-?in|iniciar|inicio-?sesion|acceder|acceso|ingres|entrar|password|passwd|passkey|contrase|clave|mfa|2fa|two-?(factor|step)|2-?step|dos-?pasos|otp|totp|challenge|checkpoint|captcha|verif|forgot|recover|recuper|reset|codigo|security-?code|sso(?![a-z])|oauth|auth(?!or)|identifier|approve(?![a-z])|authori[sz](?:e(?!d)|ation)|device(?=$|[-_.](?:auth|code|login|activat|confirm|link|verif)))/i;
function sesSigueEntrada_(url) {
  var x = String(url || '').replace(/^https?:\/\//i, ''), ruta = x.split('?')[0] + (x.indexOf('#') >= 0 ? '/' + x.slice(x.indexOf('#') + 1).split('?')[0] : '');
  try { ruta = decodeURIComponent(ruta); } catch (e) { return true; }
  return !!sesPideEntrar_(url, []) || /^(auth|login|signin|sso|accounts)\d?\./i.test(x) || ruta.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[\/#]/).slice(1).some(function (p) { return SES_ENTRADA_RE_.test(p); });
}
/* La página, sin lo que va después de «?» o «#», en huella: para saber si Juan ya salió de la entrada. */
function sesPagina_(url) { return url ? sesHuella_(String(url).split(/[?#]/)[0].replace(/\/$/, '')) : ''; }
function sesManoViva_(R, ahora) { return !!(R && R.mano && (ahora || Date.now()) - Number(R.mano) < SES_MANO_S_ * 1000); }
function sesMano_(s, rol, si, url, ahora) {
  var R = s.roles[rol]; if (!R || !(SES_ROL_PASOS_[rol] || []).length) return { ok: false, error: 'Ese agente no tiene pestaña.' };
  if (si) { if (!sesManoViva_(R, ahora)) sesHist_(s, rol, 'Juan toma la pestaña: navega él', ahora, 'juan'); R.mano = R.toco = ahora; return { ok: true, si: true }; }
  if (!R.mano) return { ok: true, si: false, sitio: '' };
  delete R.mano; R.toco = ahora;
  var sitio = sesSitio_(url), z = R.pausa;
  sesHist_(s, rol, sitio ? 'Juan la soltó en ' + sitio : 'Juan soltó la pestaña', ahora, 'juan');
  /* Soltó ya fuera de la entrada (sin saber cuál era, no se supone): es su «Listo». Si sigue en ella (pide el código, otra clave), se le sigue esperando.
     La tarjeta, un pago, un permiso, su llave o un botón solo se dan por hechos con su «Listo». */
  var listo = !!(z && /^(clave|codigo|captcha)$/.test(z.motivo) && sitio && z.pag && sesPagina_(url) !== z.pag && !sesSigueEntrada_(url));
  if (listo) { R.pausa = null; R.entro = ahora; }
  return { ok: true, si: false, sitio: sitio, listo: listo, pausa: z };
}
/* El pedido en curso del agente (el del Coordinador puede ser el del mapa). */
function sesPedidoDe_(ce, rol) {
  var a = ce && ce.agentes ? ce.agentes[rol] : null, p = a && a.pedido && typeof cuatroPedido_ === 'function' ? cuatroPedido_(ce, a.pedido) : null;
  if (p && p.estado === 'en_curso') return p;
  return rol === 'coordinador' && ce && typeof cuatroMapaPedido_ === 'function' ? cuatroMapaPedido_(ce) : null;
}
function sesNombre_(rol) { var r = typeof cuatroRol_ === 'function' ? cuatroRol_(rol) : null; return r && r.nombre || rol; }
function sesCorregir_(rol, texto) {
  var t = String(texto == null ? '' : texto).replace(/datos_web/gi, 'datos web').replace(/\s+/g, ' ').trim(), nombre = sesNombre_(rol);
  if (SES_ROLES_.indexOf(rol) < 0) return { ok: false, error: 'rol: ' + SES_ROLES_.join(', ') };
  if (t.length < SES_CORREGIR_MIN_) return { ok: false, error: 'Dime qué quieres que cambie.' };
  if (t.length > SES_CORREGIR_MAX_) return { ok: false, error: 'Es muy largo: dilo en una o dos frases.' };
  var sec = typeof cuatroSecreto_ === 'function' ? cuatroSecreto_(t) : ''; if (sec) return { ok: false, error: sec };
  var ped = sesPedidoDe_(sesCuatroEstado_(), rol);
  if (!ped || typeof cuatroLContextoSumar_ !== 'function') return { ok: false, error: 'El ' + nombre + ' no tiene una tarea ahora: pídesela a Los 4 desde su pregunta.' };
  cuatroLContextoSumar_(ped.id, 'Juan corrigió al ' + nombre, 'Corrección de Juan para el ' + nombre + ' (manda sobre el plan y sobre lo que venías haciendo): «' + t + '»', true);
  sesAnotar_(rol, 'Juan corrigió: «' + sesCorta_(t, 70) + '»', 'juan');
  sesJuanEntro_(rol);
  var desperto = sesDespertarPersona_(rol, { correccion: t, nota: 'Juan te corrigió: «' + t + '». Cambia el rumbo con eso y sigue.' });
  if (typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(CUATRO_L_YA_MS_);
  return { ok: true, desperto: desperto, que: 'Se lo dije al ' + nombre + ': cambia el rumbo en su próximo paso.' };
}
/* Al soltar la pestaña en otra página: el agente lo sabe por el contexto del pedido. */
function sesManoContexto_(rol, sitio) {
  var ped = sitio ? sesPedidoDe_(sesCuatroEstado_(), rol) : null;
  if (ped && typeof cuatroLContextoSumar_ === 'function') cuatroLContextoSumar_(ped.id, 'Juan navegó en la pestaña del ' + sesNombre_(rol), 'Juan tomó tu pestaña y la dejó en ' + sitio + ': vuelve a leer la página y sigue desde ahí.');
}
/* Un agente trabado (o dormido esperando a una persona) despierta con la corrección. Solo si es el primero que espera eso
   (cuatroDespertar_ toma al primero con la misma espera). */
function sesDespertarPersona_(rol, dato) {
  if (typeof cuatroCon_ !== 'function') return false;
  try {
    var w = cuatroCon_(CUATRO_PROP_, function (e, ahora) {
      var a = e.agentes[rol], esp = a && (a.estado === 'trabado' || a.estado === 'durmiendo') && a.espera && a.espera.que === 'persona' ? a.espera : null;
      if (!esp) return { ok: false };
      var primero = CUATRO_ROLES_.map(function (r) { return e.agentes[r.rol]; }).filter(function (x) { return (x.estado === 'trabado' || x.estado === 'durmiendo') && x.espera && x.espera.que === 'persona' && x.espera.ref === esp.ref; })[0];
      if (!primero || primero.rol !== rol) return { ok: false };
      return cuatroDespertar_(e, ahora, { que: 'persona', ref: esp.ref, dato: dato }, cuatroPrecio_);
    });
    return !!(w && w.ok);
  } catch (x) { console.error('sesDespertarPersona_: ' + x); return false; }
}

/* ── LA COLA DEL CARRIL PARA LAS SESIONES DE CLAUDE CODE (Juan, 13-dic-2026: «luego entra la cola de otros agentes que
   están esperando para usar el navegador»; specs/2026-12-13-cola-del-carril, T3).
   Antes: sesiones_probar mandaba un paso suelto y borraba el paso que hubiera en esa pestaña: dos sesiones se pisaban.
   Ahora una sesión que manda su tarea ({ id, que }) espera su lugar en s.cola (máximo SES_COLA_MAX_). UNA sola función
   (sesColaPedir_) decide quién tiene el lugar: la primera tarea que no espera a Juan. Solo ella corre pasos; las demás
   reciben «En cola, posición n» y su paso no se guarda. Cede el lugar quien:
     · espera a Juan: la pestaña de su último paso está en una pantalla privada («Te toca a ti») o pidió permiso. Esa
       pestaña no se toca (sesEncolar_ ya se niega); la tarea que sigue usa la pestaña de otro rol en el mismo carril;
     · lleva SES_COLA_SUELTA_S_ sin pedir paso (sale de la cola; si vuelve, entra al final);
     · avisa que terminó (tarea.fin).
   Cuando Juan responde («Listo» o su sí), la tarea que cedió vuelve AL FRENTE. En el estado solo van el id, la frase
   corta de la tarea, el rol y el aparato: nunca texto de páginas. Una llamada SIN tarea sigue igual que antes (un paso
   suelto), para no romper a quien ya la usa. ── */
function sesTarea_(t) {
  t = t && typeof t === 'object' ? t : { id: t };
  var id = String(t.id || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16), que = sesCorta_(t.que || id, 60);
  if (id.length < 2) return { ok: false, error: 'tarea: { id (de 2 a 16 letras o números), que (una frase corta) }.' };
  var sec = typeof cuatroSecreto_ === 'function' ? cuatroSecreto_(t.que || id) : ''; if (sec) return { ok: false, error: sec };
  return { ok: true, id: id, que: que, fin: t.fin === true };
}
/* ¿La pestaña del último paso de esta tarea espera a Juan? (pantalla privada en su aparato o permiso pedido) */
function sesColaJuan_(s, x) { var R = s.roles[x.rol]; return !!(R && (R.pide || (R.pausa && (!R.pausa.ap || !x.ap || R.pausa.ap === x.ap)))); }
/* Las tareas vivas: las que esperan a Juan y las que pidieron paso hace menos de SES_COLA_SUELTA_S_. */
function sesColaViva_(s, ahora) { return (s.cola || []).filter(function (x) { return x.esp || sesColaJuan_(s, x) || ahora - x.u < SES_COLA_SUELTA_S_ * 1000; }); }
/* Pedir el lugar. → { ok, yo } si lo tiene; si no, { ok: false, en_cola, posicion, error } o { ok: false, espera_juan, error }. */
function sesColaPedir_(s, ahora, tarea) {
  var L = sesColaViva_(s, ahora), yo = L.filter(function (x) { return x.id === tarea.id; })[0], frente = [];
  if (!yo) {
    if (L.length >= SES_COLA_MAX_) return { ok: false, error: 'La cola del carril está llena (' + SES_COLA_MAX_ + ' tareas): espera a que una termine.' };
    L.push(yo = { id: tarea.id, que: tarea.que, rol: '', ap: '', u: ahora, esp: 0 });
  }
  yo.u = ahora; yo.que = tarea.que;
  L = L.filter(function (x) {
    var juan = sesColaJuan_(s, x), vuelve = !!x.esp && !juan;
    x.esp = juan ? 1 : 0;
    if (vuelve) { x.u = ahora; frente.push(x); }   // Juan respondió: vuelve al frente y su lugar se guarda otra vez
    return !vuelve;
  });
  s.cola = L = frente.concat(L);
  var libres = L.filter(function (x) { return !x.esp; }), pos = libres.indexOf(yo) + 1;
  if (yo.esp) return { ok: false, espera_juan: true, error: 'Tu tarea espera a Juan en la pestaña del ' + yo.rol + ': vuelve al frente cuando él responda.' };
  if (pos > 1) return { ok: false, en_cola: true, posicion: pos, error: 'En cola, posición ' + pos + ': trabaja «' + libres[0].que + '». Vuelve a pedir tu paso (tu lugar se guarda ' + SES_COLA_SUELTA_S_ + ' s).' };
  return { ok: true, yo: yo };
}

/* Lo que pinta la vista de las 4 (iPad mosaico 2 × 2; iPhone tarjetas). ce: el estado de Los 4 (cuatro.js). */
function sesVista_(s, ce, lat, ahora) {
  var vivos = sesVivos_(lat, ahora), safari = sesLate_(lat, 'safari', ahora, SES_SUELTA_S_);
  var trabajando = vivos.length === 2 ? 'Trabajando en el iPad y el iPhone a la vez' : vivos.length ? 'Trabajando en el ' + SES_NOMBRE_AP_[vivos[0]] : safari ? 'Trabajando en Safari (respaldo)' : 'Ningún aparato con la app abierta';
  var alFrente = sesSafariRoles_(lat, ahora);   // R3: las pestañas de Safari que laten (las de atrás duermen)
  /* La cola del carril, dicha con texto en lo que la app ya pinta: cuántas tareas esperan turno (encargos de Los 4 y
     tareas de sesiones) y cuántas esperan a Juan. Cómo se ve (T4): B, un renglón bajo cada pestaña (sigue de cada agente). */
  var viva = sesColaViva_(s, ahora), vJuan = viva.filter(function (x) { return sesColaJuan_(s, x); }).length;
  var nJuan = vJuan + (ce && ce.agentes && typeof cuatroEsperaJuan_ === 'function' ? SES_ROLES_.filter(function (k) { return cuatroEsperaJuan_(ce.agentes[k] || {}); }).length : 0);
  var nCola = (ce && ce.cola ? ce.cola.length : 0) + Math.max(0, viva.length - vJuan - 1);
  var pend = [nCola ? nCola + ' en cola' : '', nJuan ? nJuan + (nJuan === 1 ? ' te espera' : ' te esperan') : ''].filter(Boolean).join(' · ');
  var ag = SES_ROLES_.map(function (k) {
    var R = s.roles[k], a = ce && ce.agentes ? ce.agentes[k] || {} : {}, rr = typeof cuatroRol_ === 'function' ? cuatroRol_(k) || {} : {};
    return { rol: k, nombre: rr.nombre || k, color: rr.color || '', estado: a.estado || 'libre', progreso: Number(a.progreso) || 0, paso: typeof cuatroPasoDe_ === 'function' ? cuatroPasoDe_(ce, a) : a.paso || '', faltan: typeof cuatroActivo_ === 'function' && cuatroActivo_(a) ? a.faltan || [] : [], espera: a.espera ? a.espera.que : '', sombrero: a.estado && a.estado !== 'libre' && a.espn ? a.espn : '',
      url: sesUrlDe_(R, R.carril), sitio: sesSitio_(sesUrlDe_(R, R.carril)), titulo: R.titulo, aparato: R.carril || R.aparato, como: a.como || '', hist: R.hist.slice().reverse(), pausa: R.pausa ? { motivo: R.pausa.motivo, sitio: R.pausa.sitio, que: R.pausa.que, aviso: sesPausaDice_(R.pausa), puesta: R.pausa.puesta === true, medias: R.pausa.medias === true, nombre: R.pausa.nombre || '', detalle: R.pausa.detalle || '' } : null,
      pide: R.pide ? { id: R.pide.de || '', que: R.pide.que, anuncio: R.pide.anuncio, borrar: R.pide.borrar, nuevas: R.pide.nuevas } : null, compra: a.espera && a.espera.pago || null, corriendo: R.pasos.length > 0, carriles: R.pasos.map(function (p) { return p.ap; }), pestana: (SES_ROL_PASOS_[k] || []).length > 0,
      ultimo: R.ultimo ? { paso: R.ultimo.paso, ok: R.ultimo.ok, ts: R.ultimo.ts } : null, safari: alFrente.indexOf(k) >= 0, mano: sesManoViva_(R, ahora),
      espera_safari: sesEsperaSafari_(a, ahora, SES_SAFARI_AVISO_MS_), sigue: sesSigueEn_(s, ce, k, viva) };
  });
  /* Apagados a medias (cuatro.js): la cabecera lo dice en lugar de «Trabajando…»; nunca su último paso como si siguiera. */
  var apag = ce && ce.agentes && typeof cuatroApagadoCabecera_ === 'function' ? cuatroApagadoCabecera_(ce) : '';
  return { turno: vivos[0] || (safari ? 'safari' : ''), carriles: vivos, pendiente: pend, en_cola: nCola, espera_juan: nJuan, trabajando: apag || trabajando + (pend ? ' · ' + pend : ''), apagado: apag, apagado_de: apag ? sesApagadoDe_(ce) : null, plan: sesPlan_(ce), ipad: sesLate_(lat, 'ipad', ahora), iphone: sesLate_(lat, 'iphone', ahora, SES_SUELTA_S_), safari: sesLate_(lat, 'safari', ahora, SES_SUELTA_S_), agentes: ag,
    cerrados: ce && typeof cuatroCerrados_ === 'function' ? cuatroCerrados_(ce) : [],
    mapa: ce && typeof cuatroMapa_ === 'function' ? cuatroMapa_(ce, ahora) : null };   // el Mapa del Coordinador (cuatro.js; Decisión 079 (docs/decisiones/079-mapa-del-coordinador.md))
}

/* Lo que sigue en la pestaña de un rol (T4 de la cola del carril, Juan eligió B · «Un renglón bajo cada pestaña»): los
   encargos de Los 4 en cola para ese rol y las tareas de sesiones que esperan turno en esa pestaña (no la que tiene el
   lugar ni las que esperan a Juan), en orden y con su frase corta. Solo frases cortas: nunca texto de páginas. */
function sesSigueEn_(s, ce, k, viva) {
  var c = (ce && ce.cola || []).filter(function (x) { return x.rol === k; }).map(function (x) { return sesCorta_(x.objetivo || x.parte || 'Un encargo', 60); });
  var libres = viva.filter(function (x) { return !x.esp && !sesColaJuan_(s, x); }).slice(1);
  return c.concat(libres.filter(function (x) { return x.rol === k; }).map(function (x) { return x.que; })).slice(0, 5);
}

/* El agente apagado a medias que lleva los botones «Seguir» y «Darla por hecha» de la cabecera (op base). */
function sesApagadoDe_(ce) {
  var k = SES_ROLES_.filter(function (r) { var a = ce.agentes[r] || {}; return a.estado === 'apagado' && typeof CUATRO_BASE_ROLES_ === 'object' && CUATRO_BASE_ROLES_.indexOf(r) >= 0; })[0];
  return k ? { rol: k, pedido: ce.agentes[k].pedido || '', parte: ce.agentes[k].parte || '' } : null;
}
/* El plan del pedido en curso (cuatro.js): sale en la vista, en el latido y en la píldora del Safari («Plan: …»). */
function sesPlan_(ce) { var p = ce && typeof cuatroPlanVivo_ === 'function' ? cuatroPlanVivo_(ce) : null; return p ? p.texto : ''; }

/* ── Lo de afuera: propiedad, caché, hoja ── */

function sesProps_() { return PropertiesService.getScriptProperties(); }
function sesLeer_() {
  var s = null; try { s = JSON.parse(sesProps_().getProperty(SES_PROP_) || 'null'); } catch (e) { s = null; }
  if (!s || s.v !== 1 || !s.roles) s = sesNuevo_();
  SES_ROLES_.forEach(function (k) {
    var r = s.roles[k] = s.roles[k] || sesRolVacio_();
    /* De antes de los carriles: un paso por rol (r.paso) en el aparato del turno. */
    if (!Array.isArray(r.pasos)) { r.pasos = r.paso ? [r.paso] : []; r.pasos.forEach(function (p) { p.ap = p.ap || p.a || s.turno.aparato || ''; }); delete r.paso; }
    if (!r.urls) r.urls = {};
    if (r.carril == null) r.carril = r.pasos.length ? r.pasos[0].ap : '';
  });
  return s;
}
function sesGuardar_(s) {
  var j = JSON.stringify(s);
  if (j.length > 8800) { SES_ROLES_.forEach(function (k) { s.roles[k].hist = s.roles[k].hist.slice(-3); }); j = JSON.stringify(s); }
  sesProps_().setProperty(SES_PROP_, j);
}
/* Un cambio con el candado único (candado.js). */
function sesCon_(fn) {
  return conCandado_(function () { var s = sesLeer_(), ahora = Date.now(), r = fn(s, ahora) || {}; sesGuardar_(s); r.s = s; r.ahora = ahora; return r; }, { espera: 10000 });
}
function sesLatidos_() {
  var c = CacheService.getScriptCache(), o = {};
  SES_APARATOS_.forEach(function (a) { try { o[a] = JSON.parse(c.get('ses_lat_' + a) || 'null'); } catch (e) { o[a] = null; } });
  return o;
}
/* El último latido de cada app, guardado 6 h (sobrevive a la caché de 120 s del latido vivo). → { ipad: ts, iphone: ts } */
function sesUltimos_() {
  var c = CacheService.getScriptCache(), o = {};
  SES_APPS_.forEach(function (a) { o[a] = Number(c.get('ses_ult_' + a) || 0) || 0; });
  return o;
}
function sesBitacora_(filas) {
  filas = (filas || []).filter(Boolean); if (!filas.length) return;
  try {
    var sh = hojaCrear_(SES_HOJA_, SES_CAB_);
    for (var cc = sh.getLastColumn() + 1; cc <= SES_CAB_.length; cc++) sh.getRange(1, cc).setValue(SES_CAB_[cc - 1]);   // hojaCrear_ no agrega columnas a una hoja que ya existe
    var v = filas.map(function (f) { return SES_CAB_.map(function (k) { return k === 'ts' ? new Date(f.ts).toISOString() : f[k] == null ? '' : f[k]; }); });
    sh.getRange(sh.getLastRow() + 1, 1, v.length, SES_CAB_.length).setValues(celdaSegura_(v));
  } catch (e) { console.error('sesBitacora_: ' + e); }
}
/* ¿Algún agente de Los 4 trabaja o duerme? (sin el candado: solo lee) */
function sesCuatroEstado_() { try { return cuatroLeer_(CUATRO_PROP_); } catch (e) { return null; } }
function sesActivos_(ce) { return !!(ce && ce.agentes && SES_ROLES_.some(function (k) { var a = ce.agentes[k]; return a && (a.estado === 'trabajando' || a.estado === 'durmiendo'); })); }

/* Juan intervino en lo de ese agente: su cuenta de pasos seguidos vuelve a 0 (cuatroPasosCuenta_). */
function sesJuanEntro_(rol) { cuatroCon_(CUATRO_PROP_, function (e) { var a = e.agentes[rol]; if (a) cuatroPasosDe_(e, a).pasos = 0; return {}; }); }
/* Despertar a un agente que dormía esperando (pagina, persona o aprobacion) con lo que llegó. */
function sesDespertar_(que, ref, dato) {
  if (typeof cuatroCon_ !== 'function' || !ref || /^prueba-/.test(ref)) return { ok: false };
  /* cuatroCon_ deja el disparador de respaldo; la app pide el turno ya (turno: true → cuatro { arrancar: 1 }). */
  return cuatroCon_(CUATRO_PROP_, function (e, ahora) { return cuatroLDespertarCon_(e, ahora, { que: que, ref: ref, dato: dato }); });
}
/* Juan ya terminó de entrar (z: la pausa que se soltó): el Hub mira la página enseguida, en el aparato donde entró y sin
   gastar antes un turno del modelo; el agente despierta con la página. Si no se puede, sigue despierto, como siempre.
   Decisión 217 (docs/decisiones/217-la-pagina-primero-y-es-de-juan.md) */
function sesListoYa_(rol, dato, z) {
  return conCandado_(function () {
    var w = sesDespertar_('persona', 'listo-' + rol, dato), a = w.ok ? w.estado.agentes[rol] : null;
    try {
      if (a && a.estado === 'trabajando' && z && /^(clave|codigo|captcha)$/.test(z.motivo) && sesVivos_(sesLatidos_(), Date.now()).indexOf(z.ap) >= 0)
        sesHerramienta_(rol, { accion: 'leer', paso: 'Miro cómo quedó la página' }, { parte: a.parte || '', aparato: z.ap, pedido: a.pedido, tras: true, dormir: function (q) {
          return cuatroCon_(CUATRO_PROP_, function (e, t) { return cuatroEsperar_(e, t, rol, { que: 'pagina', ref: q.id, nota: a.nota }); });
        } });
    } catch (x) { console.error('sesListoYa_: ' + x); }
    return w;
  }, { espera: 10000 });
}
/* El agente que dormía esperando su página pasa a esperar a Juan (pantalla privada o permiso). */
/* entra: le toca entrar a Juan. Detrás de esa página todo es suyo: el pedido queda marcado y sigue solo por la API.
   Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md) */
function sesDormirEn_(ref, que, nuevaRef, entra) {
  if (typeof cuatroCon_ !== 'function' || !ref) return null;
  return cuatroCon_(CUATRO_PROP_, function (e, ahora) {
    var hecho = false;
    SES_ROLES_.forEach(function (k) { var a = e.agentes[k]; if (!hecho && a && a.estado === 'durmiendo' && a.espera && a.espera.ref === ref) { a.espera = { que: que, ref: nuevaRef, desde: ahora }; a.ultimo = ahora; hecho = true; var p = entra ? cuatroPedido_(e, a.pedido) : null; if (p) p.privado = 1; } });
    return { ok: hecho };
  });
}
/* El aviso para Juan (Centro de mando y push al aparato que trabaja): «Inicia sesión en …», «¿Borro las fotos viejas?». */
/* A dónde lleva «Te toca a ti»: la pestaña de ese agente a pantalla completa (alma-app NotifPush.teToca). Un solo lugar: el aviso
   local y el push lo llevan (avisoAbrir_, voz.js). Las páginas no tienen esa pestaña: ahí abre su tarjeta (mensajeVestir_, mensajes.js). */
var SES_ABRE_T_ = 'tetoca';
function sesAbre_(rol) { return SES_ABRE_T_ && SES_ROLES_.indexOf(rol) >= 0 ? { t: SES_ABRE_T_, id: rol } : null; }
function sesAvisar_(adm, rol, titulo, aviso) {
  if (!adm || typeof pendCrear_ !== 'function') return;
  var nom = (typeof cuatroRol_ === 'function' && cuatroRol_(rol) || {}).nombre || rol;
  try {
    pendCrear_(adm, { tipo: 'atencion', area: 'proposito', proyecto: 'Alma App › Los 4 Fantásticos', titulo: 'Los 4 · ' + nom + ': ' + titulo, resumen: aviso,
      aviso: 'Te toca a ti: ' + aviso + ' (Sesiones de los 4).', importancia: 2, acciones: [] }, { origen: 'segundo_plano', detalle: nom + ' — ' + aviso + '\nÁbrelo en la app de Alma › Sesiones de los 4.', push: true, aviso: { toca: rol } });
  } catch (e) { console.error('sesAvisar_: ' + e); }
}

/* La herramienta «pestana» del agente (cuatrolanzar.js): cuatroPaso_ ya pasó. Encola y el agente duerme con su nota.
   Sin ningún aparato con la app abierta, se niega y dice el respaldo. */
function sesHerramienta_(rol, inp, ctx) {
  inp = inp || {}; ctx = ctx || {};
  var v = sesValidarPaso_(rol, inp.accion, inp, (ctx || {}).pedido); if (!v.ok) return v;
  var lat = sesLatidos_(), ahora = Date.now();
  /* ctx.ya: el «abrir» que sale al recibir el pedido espera en la cola aunque ningún aparato lata: el primero lo toma. */
  if (!ctx.ya && !SES_APARATOS_.some(function (a) { return sesLate_(lat, a, ahora, SES_SUELTA_S_); }))
    return { ok: false, sin_aparato: true, error: 'Ninguna app de Alma ni pestaña de Safari está abierta ahora: ' + (rol === 'navegador' ? 'usa safari (respaldo).' : rol === 'buscador' ? 'usa web_search.' : 'entrega lo que tienes.') };
  if (typeof sitioPrevio_ === 'function') sitioPrevio_(v.paso);   // Google, fuera del candado (Decisión 180)
  var ce = sesCuatroEstado_(), ocupados = ce && ce.agentes ? SES_ROLES_.filter(function (k) { var a = ce.agentes[k]; return a && (a.estado === 'trabajando' || a.estado === 'durmiendo'); }) : [];
  /* ctx.dormir corre en el mismo candado: si el agente no puede dormir, su paso no queda en la cola. La bitácora (la hoja,
     lenta) va después de soltarlo. */
  var r = conCandado_(function () {
    var q = sesCon_(function (s, t) {
      var R = s.roles[rol], abre = v.paso.accion === 'abrir', h = abre ? sesHuella_(v.paso.datos.url) : '', paso = v.paso;
      if (ctx.ya && sesDeJuan_(R, t)) return { ok: false, error: 'Juan tiene esa pestaña.' };
      /* El Hub ya abrió esa página al recibir el pedido: el primer «abrir» de lo mismo solo la mira. */
      if (!ctx.ya && abre && R.abrio && R.abrio.h === h && R.abrio.ped === String(ctx.pedido || '')) paso = { accion: 'leer', datos: {} };
      var ap = sesCarril_(s, lat, t, rol, ctx, ocupados), e = sesEncolar_(s, t, rol, paso, null, ap, ctx.pedido, !ap && (!!ctx.ya || SES_MOVIBLES_.indexOf(paso.accion) >= 0));   // suelto solo lo que no depende de la página de una pestaña
      if (e.ok && abre) R.abrio = ctx.ya ? { h: h, ped: String(ctx.pedido || '') } : null;
      if (e.ok) {
        s.roles[rol].parte = ctx.parte || ''; sesHist_(s, rol, inp.paso || sesPasoCorto_(v.paso), t, 'pestana');
        /* El plazo de este paso queda fijo desde ahora (sesVencidos_ lo usa y la fila lo dice). */
        e.ttl = sesTtl_(sesVivos_(lat, t).length); s.roles[rol].pasos.forEach(function (p) { if (p.id === e.pid) p.ttl = e.ttl; if (p.id === e.pid && ctx.tras) p.tras = ctx.tras; });
      }
      return e;
    });
    var w = q.ok && ctx.dormir ? ctx.dormir(q) : { ok: true };
    if (w.ok) return q;
    sesCon_(function (s) { return { ok: sesCancelar_(s, q.id) }; });
    return { ok: false, error: w.error };
  }, { espera: 10000 });
  if (r.ok) sesBitacora_([sesFila_(r.ahora, rol, r.ap, 'paso', sesPasoCorto_(v.paso), 'en cola', r.pid, { hace: r.ap === 'safari' ? '' : sesHace_(lat, null, r.ap, r.ahora), ttl: r.ttl })]);
  else if (r.cancelado) sesBitacora_([sesFila_(r.ahora || Date.now(), rol, '', 'cancelado', sesPasoCorto_(v.paso), 'aparato desconocido', '', { motivo: r.motivo })]);
  return { ok: r.ok, id: r.id, ap: r.ap, error: r.error };
}
/* Lo que hizo un agente (cada herramienta que el motor aceptó): a su historial. */
function sesAnotar_(rol, que, tipo) {
  if (!SES_ROLES_.some(function (k) { return k === rol; }) || !String(que || '').trim()) return;
  try { sesCon_(function (s, t) { sesHist_(s, rol, que, t, tipo); return {}; }); } catch (e) { console.error('sesAnotar_: ' + e); }
}
/* Al apagar a los 4: el paso que esperaba sale de la cola (con su fila «cancelado», para que el reporte no lo empareje). */
function sesCancelarRef_(ref) {
  try {
    var sac = [], r = sesCon_(function (s) { return { ok: sesCancelar_(s, ref, sac) }; });
    sesBitacora_(sac.map(function (x) { return sesFila_(r.ahora, x.rol, x.ap, 'cancelado', x.paso, 'al apagar o cancelar', x.id); }));
  } catch (e) {}
}
/* NADIE LO CORRE (26-dic-2026: Los 4 «trabajando» y Juan sin ver que pasara nada). Un agente espera su página y ningún
   aparato la abre: el paso en la cola sin la app abierta, o la tarea del Safari sin un Safari que la tome. Antes todo eso era
   callado: seguía su último paso en la isla y a los minutos se daba por trabado. Ahora, a los SES_NADIE_MS_, dice la causa
   (cuatroPasoDe_) y Juan recibe UN aviso por pedido (otro solo si pasan SES_NADIE_OTRA_MS_); el agente espera sin gastar ni
   contar como trabado, y sigue solo en cuanto la app vuelve a latir (sesNadieVolvio_). Lo revisa .github/cuatro-nadie.js. */
var SES_NADIE_MS_ = 90000, SES_NADIE_OTRA_MS_ = 6 * 3600000;
function sesHayAparato_() { var l = sesLatidos_(), t = Date.now(); return sesVivos_(l, t).length > 0 || sesLate_(l, 'safari', t, SES_SUELTA_S_); }
/* ¿Este agente espera a que haya un aparato? (dentro de las CUATRO_NECESITO_H_ horas; después vuelve a contar como trabado) */
function sesNadieEspera_(a, ahora) { return !!(a && a.estado === 'durmiendo' && a.espera && a.espera.nadie && ahora - Number(a.espera.nadie) < CUATRO_NECESITO_H_ * 3600000); }
/* El agente que duerme esperando ref y nadie lo corre. → true si ahora lo sabe Juan */
function sesNadie_(adm, rol, ref) {
  var r = cuatroCon_(CUATRO_PROP_, function (e, ahora) {
    var a = e.agentes[rol], x = a.espera, p = cuatroPedido_(e, a.pedido);
    if (a.estado !== 'durmiendo' || !x || x.ref !== ref || ahora - Number(x.desde || 0) < SES_NADIE_MS_) return {};
    if (!x.nadie) x.nadie = ahora;
    if (!p || p.prueba || ahora - (Number(p.nadie) || 0) < SES_NADIE_OTRA_MS_) return {};
    p.nadie = ahora; return { avisa: p.objetivo, id: p.id };
  });
  if (!r.avisa) return false;
  var ok = false;
  try { ok = avisoPonerPuesto_(adm, 'cuatro_sin_aparato', { titulo: r.avisa }, 'c4n:' + r.id + ':' + r.ahora, { nivel: 2, origen: 'los4' }).puesto; } catch (e) { console.error('sesNadie_: ' + e); }
  if (!ok) cuatroCon_(CUATRO_PROP_, function (e) { var p = cuatroPedido_(e, r.id); if (p) p.nadie = 0; return {}; });   // el próximo tic lo intenta otra vez
  return ok;
}
/* En cada tic: los que esperan su pestaña sin ningún aparato (los del Safari, en cuatroLPaginas_); si ya hay uno, siguen. */
function sesNadieRevisar_(adm) {
  var ce = sesCuatroEstado_(); if (!ce) return;
  if (sesHayAparato_()) return sesNadieVolvio_(adm, ce);
  SES_ROLES_.forEach(function (k) { var a = ce.agentes[k]; if (a && a.estado === 'durmiendo' && a.espera && a.espera.que === 'pagina' && /^ps/.test(String(a.espera.ref || ''))) sesNadie_(adm, k, a.espera.ref); });
}
/* La app volvió a latir: quien esperaba sin aparato sigue ya, desde su pestaña (la tarea del Safari se cancela). El paso que
   todavía está en la cola no se toca: la app lo recoge en este mismo latido. */
function sesNadieVolvio_(adm, ce) {
  var s = null;
  SES_ROLES_.forEach(function (k) {
    var a = ce && ce.agentes ? ce.agentes[k] : null; if (!a || a.estado !== 'durmiendo' || !a.espera || !a.espera.nadie) return;
    var ref = String(a.espera.ref); s = s || sesLeer_();
    if (s.roles[k].pasos.some(function (p) { return p.ref === ref; })) return;
    if (!/^ps/.test(ref)) {   // el Safari ya la tomó (o terminó) desde la última revisión: no se cancela, y el tic trae su resultado
      var v = null; try { v = navdepHerramienta_(adm, { accion: 'ver', id: ref }); } catch (e) { console.error('sesNadieVolvio_ ver: ' + e); }
      if (v && v.ok && v.tarea && [NAVDEP_ESTADOS_.en_cola, NAVDEP_ESTADOS_.caducada, NAVDEP_ESTADOS_.cancelada].indexOf(v.tarea.estado) < 0) {
        cuatroCon_(CUATRO_PROP_, function (e, ahora) { var y = e.agentes[k].espera; if (y && y.ref === ref) { y.nadie = 0; y.desde = ahora; } return {}; });
        return;
      }
    }
    if (!/^ps/.test(ref)) { try { navdepHerramienta_(adm, { accion: 'cancelar', id: ref }); } catch (e) { console.error('sesNadieVolvio_: ' + e); } }
    sesDespertar_('pagina', ref, { ok: false, error: 'Tu paso no corrió porque no había ningún aparato. Juan ya abrió Alma: pídelo ahora con pestana.' });
  });
}
/* El tic de Los 4: los pasos que nadie va a correr despiertan a su agente con el error (y los que se perdieron). */
function sesVencer_(ce) {
  var lat = sesLatidos_(), vencidos = [], movidos = [], ext = [];
  var r = sesCon_(function (s, ahora) {
    movidos = sesReencolar_(s, lat, ahora);
    vencidos = sesVencidos_(s, lat, ahora, ext);
    if (ce && ce.agentes) SES_ROLES_.forEach(function (k) {   // duerme esperando un paso que ya no está
      var a = ce.agentes[k];
      if (a && a.estado === 'durmiendo' && a.espera && a.espera.que === 'pagina' && /^ps/.test(String(a.espera.ref || '')) && !s.roles[k].pasos.some(function (p) { return p.ref === a.espera.ref; }) && ahora - Number(a.espera.desde || 0) > 60000)
        vencidos.push({ rol: k, ref: a.espera.ref, motivo: 'aparato_desconocido', error: 'El paso de tu pestaña se perdió. Vuelve a pedirlo o usa el respaldo.' });
    });
    return {};
  });
  /* El Navegador sin ningún aparato no despierta para volver a chocar con lo mismo: ya avisó y espera (sesNadie_). */
  var espera = !sesHayAparato_() && sesNadieEspera_(ce && ce.agentes && ce.agentes.navegador, r.ahora);
  vencidos = vencidos.filter(function (v) { return !espera || v.rol !== 'navegador' || v.id; });   // el que acaba de vencer sí va a la bitácora
  vencidos.forEach(function (v) {
    if (espera && v.rol === 'navegador') return;
    /* Su aparato dejó de latir: la parte del plan vuelve a la cola (la toma quien esté libre, en un aparato que late). */
    if (v.devuelta && typeof cuatroCon_ === 'function') {
      var d = null; try { d = cuatroCon_(CUATRO_PROP_, function (e, ahora) { return cuatroDevolver_(e, ahora, v.rol, v.ref, v.error); }); } catch (x) { console.error('sesVencer_ devolver: ' + x); }
      if (d && d.ok) { if (typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(CUATRO_L_YA_MS_); return; }
    }
    sesDespertar_('pagina', v.ref, { ok: false, error: v.error });
  });
  if (movidos.length) sesBitacora_(sesFilasReencolo_(r.ahora, movidos));
  if (ext.length) sesBitacora_(ext.map(function (x) { return sesFila_(r.ahora, x.rol, x.ap, 'ttl_extendido', '', 'reconexión reciente: +' + SES_TTL_EXTRA_S_ + ' s', x.id, { ttl: x.ttl }); }));
  var ult = vencidos.length ? sesUltimos_() : {};
  if (vencidos.length) sesBitacora_(vencidos.map(function (v) { return sesFila_(r.ahora, v.rol, v.ap || '', v.devuelta ? 'devuelta' : 'vencido', '', v.error, v.id || '', { motivo: v.motivo, hace: v.ap && v.ap !== 'safari' ? sesHace_(lat, ult, v.ap, r.ahora) : '', ttl: v.ttl }); }));
  return vencidos.length;
}

/* ── La app (acción «sesiones»): solo el administrador principal.
   { op: 'latido', aparato, version, seguro, bandeja, estado: activa | al_fondo } → { turno, tuyo, pasos, cada, vista } · { op: 'resultado', aparato,
   …resultado } · { op: 'listo', rol } · { op: 'permiso', rol, si, de } · { op: 'compra', rol, si } · { op: 'reiniciar', rol } ·
   { op: 'base', rol, que: seguir | hecha, pedido, parte } · { op: 'mano', rol, si, url } · { op: 'corregir', rol, texto } ·
   { op: 'ver' }.
   turno: true en la respuesta = un agente despertó con eso: la app pide su turno ya, en otra petición y sin esperar la
   respuesta: { action: 'cuatro', arrancar: 1 } (cuatroApi_; el contrato, en la Decisión 079). ── */
function sesionesApi_(ses, b) {
  b = b || {};
  var adm = typeof cuatroPrincipal_ === 'function' ? cuatroPrincipal_(ses) : null;
  if (!adm) return { ok: false, error: 'Las sesiones de los 4 son solo del administrador principal.' };
  if (String(b.aparato || '') === 'safari') return { ok: false, error: 'El Safari habla con su llave (sesionesSafari).' };
  return sesOp_(adm, b, '');
}

/* Las pestañas de Safari (R3): doPost { sesionesSafari: 1, llave, rol, op: latido | resultado | listo, … }. Sin la llave
   de «Sesiones en Safari» (SESIONES_SAFARI_LLAVE) no hace nada; nunca la devuelve. Cada pestaña dice de qué rol es y solo
   recibe los pasos de ese rol. El permiso para borrar no se da desde aquí: solo Juan, con su sesión (app o los4.html). */
function sesSafariApi_(b) {
  b = b || {};
  var llave = ''; try { llave = String(PropertiesService.getScriptProperties().getProperty(SES_SAFARI_PROP_) || '').trim(); } catch (e) {}
  if (llave.length < 16) return { ok: false, error: 'Falta la llave de Sesiones en Safari: guárdala en Ajustes › Llaves (' + SES_SAFARI_PROP_ + ').' };
  if (!sesLlaveIgual_(String(b.llave || ''), llave)) return { ok: false, error: 'llave incorrecta' };
  var rol = String(b.rol || '');
  if (SES_ROLES_.indexOf(rol) < 0 || !(SES_ROL_PASOS_[rol] || []).length) return { ok: false, error: 'rol: buscador, navegador o revisor' };
  var op = String(b.op || 'ver');
  if (['latido', 'resultado', 'listo', 'ver'].indexOf(op) < 0) return { ok: false, error: 'op: latido, resultado, listo o ver' };
  var adm = typeof agPrincipal_ === 'function' ? agPrincipal_() : null;
  var c = {}; Object.keys(b).forEach(function (k) { if (k !== 'llave') c[k] = b[k]; });
  c.aparato = 'safari';
  return sesOp_(adm, c, rol);
}
/* Compara sin cortar en la primera letra distinta (no deja adivinar la llave por el tiempo). */
function sesLlaveIgual_(a, b) {
  a = String(a || ''); b = String(b || ''); var d = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i % (a.length || 1)) || 0) ^ (b.charCodeAt(i % (b.length || 1)) || 0);
  return d === 0 && a.length > 0;
}
/* El latido de una pestaña de Safari: un solo latido «safari» con la hora de cada rol (la caché, 120 s). */
function sesLatidoSafari_(c, rol, ahora, b) {
  var x = null; try { x = JSON.parse(c.get('ses_lat_safari') || 'null'); } catch (e) {}
  x = x && typeof x === 'object' ? x : { roles: {} }; x.roles = x.roles || {};
  x.roles[rol] = ahora; x.ts = ahora; x.v = sesCorta_(b.version, 20); x.seguro = b.seguro === true; x.bandeja = Math.max(0, Math.round(Number(b.bandeja) || 0));
  return x;
}
/* Los roles de Safari con su pestaña al frente (latió hace poco): iOS duerme las pestañas de atrás. */
function sesSafariRoles_(lat, ahora) {
  var x = lat && lat.safari, out = [];
  if (!x || !x.roles) return out;
  Object.keys(x.roles).forEach(function (k) { if (ahora - Number(x.roles[k] || 0) < SES_SUELTA_S_ * 1000) out.push(k); });
  return out;
}

/* Lo que hacen la app y las pestañas de Safari. adm: el principal (para los avisos); rolSafari: el rol de la pestaña de
   Safari que llama ('' si es la app). */
function sesOp_(adm, b, rolSafari) {
  var op = String(b.op || 'ver'), ap = SES_APARATOS_.indexOf(String(b.aparato || '')) >= 0 ? String(b.aparato) : '';
  var ce = sesCuatroEstado_(), activos = sesActivos_(ce), filas = [];
  if (op === 'latido') {
    if (!ap) return { ok: false, error: 'aparato: ipad o iphone' };
    var c = CacheService.getScriptCache(), ahora0 = Date.now(), s0 = sesLeer_(), volvio = false;
    /* ¿Vuelve a latir después de estar inactivo? (para la fila «reencolado» del paso que lo esperaba) */
    var prev = null;
    if (!rolSafari) { try { prev = JSON.parse(c.get('ses_lat_' + ap) || 'null'); } catch (e) {} volvio = sesInactivo_({ x: prev }, 'x', ahora0); }
    if (!rolSafari) try { c.put('ses_ult_' + ap, String(ahora0), SES_ULT_CACHE_S_); } catch (e) {}   // el último latido, 6 h (sesUltimos_)
    var latApp = rolSafari ? null : sesLatidoApp_(prev, b, ahora0, sesCada_(s0, activos, ahora0));
    try { c.put('ses_lat_' + ap, JSON.stringify(rolSafari ? sesLatidoSafari_(c, rolSafari, ahora0, b) : latApp), 120); } catch (e) {}
    /* La app se va al fondo (su último latido antes de que iOS la congele): no recibe pasos; los suyos esperan o se mueven. */
    if (latApp && latApp.estado === 'al_fondo') return { ok: true, al_fondo: true, pasos: [] };
    var lat = sesLatidos_(), copia = JSON.parse(JSON.stringify(s0)), solo = rolSafari ? [rolSafari] : null;
    /* Sin el candado si no hay nada que hacer (late cada pocos segundos): solo se toma si cambia el turno o hay pasos. */
    var mueve = sesReencolar_(copia, lat, ahora0).length > 0;
    var cambia = sesTurno_(copia, lat, ahora0), hay = sesEntregar_(copia, ap, ahora0, solo, volvio).length > 0;
    var s = s0, pasos = [], cambio = null, movidos = [];
    if (mueve || cambia || hay || JSON.stringify(copia.turno) !== JSON.stringify(s0.turno)) {
      var rr = sesCon_(function (x, t) { movidos = sesReencolar_(x, lat, t); cambio = sesTurno_(x, lat, t); pasos = sesEntregar_(x, ap, t, solo, volvio); return {}; });
      s = rr.s;
      if (cambio) filas.push(sesFila_(rr.ahora, '', cambio.ap, 'turno', cambio.de + ' → ' + cambio.a, cambio.porque));
      filas = filas.concat(sesFilasReencolo_(rr.ahora, movidos));
      pasos.forEach(function (p) {
        if (p.reencola) filas.push(sesFila_(rr.ahora, p.rol, ap, 'reencolado', sesPasoCorto_(p), SES_NOMBRE_AP_[ap] + ' volvió a tiempo', p.id, p.reencola));
        if (p.reencolado) filas.push(sesFila_(rr.ahora, p.rol, ap, 'reencolado', sesPasoCorto_(p), SES_NOMBRE_AP_[ap] + ' volvió a latir', p.id));
        filas.push(sesFila_(rr.ahora, p.rol, ap, p.reentrega ? 'reentregado' : 'entregado', sesPasoCorto_(p), p.nota || '', p.id));
      });
    }
    if (volvio) { try { sesNadieVolvio_(adm, ce); } catch (e) { console.error('sesNadieVolvio_: ' + e); } }
    sesBitacora_(filas);
    /* La Tarjeta de Alma va solo en esta entrega (nunca en el estado ni en la bitácora; Decisión 071, tarjetaalma.js). */
    if (typeof tjaEntrega_ === 'function') pasos = pasos.map(function (p) { return p.accion === 'tarjeta' ? tjaEntrega_(p, sesUrlDe_(s.roles[p.rol], ap), !!rolSafari, !rolSafari && b.tarjeta_local === true) : p; });
    /* Carriles: cada app viva trabaja lo suyo (tuyo: la app no deja dormir la pantalla mientras hay pedido, alma-app #316);
       el Safari, solo sin ninguna app o con pasos que ya eran suyos. con_parte: los roles que trabajan en este aparato. */
    var vivos = sesVivos_(lat, Date.now()), tuyo = ap === 'safari' ? !vivos.length || pasos.length > 0 : vivos.indexOf(ap) >= 0;
    var conParte = SES_ROLES_.filter(function (k) { var R = s.roles[k], a = ce && ce.agentes ? ce.agentes[k] : null; return R.carril === ap && (R.pasos.length > 0 || !!(a && (a.estado === 'trabajando' || a.estado === 'durmiendo'))); });
    return { ok: true, turno: s.turno.aparato, tuyo: tuyo, con_parte: conParte, carriles: vivos, pendiente: '', pasos: pasos, cada: sesCada_(s, activos, Date.now()), activos: activos, plan: sesPlan_(ce), vista: sesVista_(s, ce, lat, Date.now()) };
  }
  if (op === 'resultado') {
    if (!ap) return { ok: false, error: 'aparato: ipad o iphone' };
    var vivosR = rolSafari ? [] : sesVivos_(sesLatidos_(), Date.now());
    var res = sesCon_(function (x, t) { return sesResultado_(x, ap, b, t, vivosR); });
    /* Un resultado que llegó con el paso ya fuera: su fila «tarde» explica una espera que no era de la página. */
    if (!res.ok && b.juan_no === true && typeof tjaResultado_ === 'function') tjaResultado_(b, null);   // el no de Juan cuenta aunque llegue tarde
    if (!res.ok && /ya no está/.test(res.error || '')) sesBitacora_([sesFila_(res.ahora, '', ap, 'tarde', '', 'el paso ya no estaba', String(b.id || '').slice(0, 40))]);
    if (!res.ok) return { ok: false, error: res.error };
    sesBitacora_([res.fila]);
    /* La app al fondo: queda inactiva hasta su próximo latido (no recibe pasos nuevos) y el agente sigue durmiendo.
       Con juan: true está al frente, en sus manos: su latido se queda, o el reencolo pasaría el «abrir» al otro aparato. */
    if (res.accion === 'tarjeta' && typeof tjaResultado_ === 'function') tjaResultado_(b, res.dato);   // se contó al entregar; vuelve solo si la app no escribió nada
    if (res.espera) return { ok: true, privada: false, turno: false };
    if (res.no_disponible) { if (b.juan !== true) try { CacheService.getScriptCache().remove('ses_lat_' + ap); } catch (e) {} return { ok: true, no_disponible: true }; }
    if (/^prueba-/.test(res.ref || '')) sesPruebaGuardar_(res, ap, sesTapar_(b));
    var wr = null;
    if (res.privada) {
      sesDormirEn_(res.ref, 'persona', 'listo-' + res.rol, res.privada.motivo !== 'boton');
      sesAvisar_(adm, res.rol, res.privada.aviso, res.privada.aviso);
      if (activos && typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(CUATRO_L_YA_MS_);   // ceder el lugar ya (cuatroCeder_), sin esperar al tic de 2 min
    } else if (!(res.entro && cuatroLYaEntro_(adm, res.ref, res.entro))) wr = sesDespertar_('pagina', res.ref, res.dato);
    return { ok: true, privada: !!res.privada, turno: !!(wr && wr.ok) };
  }
  if (op === 'listo' || (op === 'permiso' && !rolSafari)) {
    var rol = rolSafari || (SES_ROLES_.indexOf(String(b.rol || '')) >= 0 ? String(b.rol) : '');
    if (!rol) return { ok: false, error: 'rol: ' + SES_ROLES_.join(', ') };
    /* «Listo, sigue» con el agente esperando el Safari (sin pantalla privada en su pestaña): se cancela esa tarea del Safari
       y el agente despierta para seguir desde su pestaña de la app (donde Juan ya pudo iniciar sesión). */
    var aSaf = ce && ce.agentes ? ce.agentes[rol] : null;
    if (op === 'listo' && !rolSafari && sesEsperaSafari_(aSaf, Date.now(), 0) && !(sesLeer_().roles[rol] || {}).pausa) {
      var refSaf = String(aSaf.espera.ref);
      try { navdepHerramienta_(adm, { accion: 'cancelar', id: refSaf }); } catch (e) { console.error('listo safari: ' + e); }
      var xs = sesCon_(function (x, t) { sesHist_(x, rol, 'Juan dijo «Listo, sigue»: sigue en su pestaña de la app', t, 'listo'); return { ok: true, fila: sesFila_(t, rol, '', 'listo', 'safari', 'cancelado: sigue en la app') }; });
      sesBitacora_([xs.fila]);
      var ws = sesDespertar_('pagina', refSaf, { listo: true, safari_cancelado: true, nota: 'Juan tocó «Listo, sigue» en la app: la tarea del Safari quedó cancelada. Sigue desde tu pestaña de agente (herramienta pestana); si Juan inició sesión ahí, ya quedó guardada.' });
      return { ok: true, despierto: !!(ws && ws.ok), turno: !!(ws && ws.ok), vista: sesVista_(xs.s, sesCuatroEstado_(), sesLatidos_(), Date.now()) };
    }
    var x2 = sesCon_(function (x, t) { return op === 'listo' ? sesListo_(x, rol, t) : sesPermiso_(x, rol, t, b.si === true, String(b.de || '')); });
    /* La app suelta la pestaña y enseguida manda su «Listo»: si al soltarla ya siguió, no es un error. */
    if (!x2.ok && op === 'listo' && Date.now() - Number(x2.s.roles[rol].entro || 0) < SES_RECONEXION_S_ * 1000) return { ok: true, turno: true, vista: sesVista_(x2.s, sesCuatroEstado_(), sesLatidos_(), Date.now()) };
    if (!x2.ok) return { ok: false, error: x2.error };
    sesBitacora_([x2.fila]);
    var wl = null;
    if (op === 'listo') wl = sesListoYa_(rol, { listo: true, nota: x2.motivo === 'boton' ? 'Juan terminó su parte: lee la página para ver cómo quedó antes de seguir. No repitas ese paso; si no se hizo, cuéntalo.' : x2.pausa.puesta ? 'Juan tocó «Listo» después de ver la tarjeta puesta. Lee la página (si no puedes leerla, abre sus pedidos): solo si dice que la compra se confirmó la das por pagada; si no, dilo así.' : 'Juan terminó la pantalla privada: vuelve a leer la página (el login queda guardado en tu pestaña).' }, x2.pausa);
    else wl = sesDespertar_('aprobacion', 'permiso-' + rol, { permiso: x2.si, que: x2.pedido.dice || x2.pedido.que, nota: x2.si ? 'Juan dijo sí por ' + SES_PERMISO_MIN_ + ' min: vuelve a ' + (x2.pedido.tipo === 'abrir' ? 'abrir esa misma dirección' : x2.pedido.sitio ? 'abrir ese sitio' : 'tocar eso mismo') + ' (el Hub pone el permiso). Su sí vale para eso y una sola vez.' : 'Juan dijo que no: no lo hagas y entrega lo que tienes.' });
    return { ok: true, turno: !!(wl && wl.ok), vista: sesVista_(x2.s, sesCuatroEstado_(), sesLatidos_(), Date.now()) };
  }
  /* La Base de Los 4 (cuatrobase.js; Decisión 083 (docs/decisiones/083-base-de-los-4.md)): «Reiniciar» en la tarjeta del agente y «Seguir» o «Darla por hecha»
     desde la Base. Solo la app, con la sesión de Juan (nunca la pestaña de Safari). */
  if ((op === 'reiniciar' || op === 'base') && !rolSafari && typeof cuatroBaseReiniciar_ === 'function') {
    var rb = String(b.rol || '');
    if (CUATRO_BASE_ROLES_.indexOf(rb) < 0) return { ok: false, error: 'rol: ' + CUATRO_BASE_ROLES_.join(', ') };
    var xb;
    if (op === 'reiniciar') xb = cuatroBaseReiniciar_(adm, { rol: rb });
    else {
      xb = cuatroCon_(CUATRO_PROP_, function (e, ahora, topes) { return cuatroBaseAccion_(e, ahora, String(b.que || ''), String(b.pedido || ''), String(b.parte || ''), topes, adm && adm.nombre || 'Juan'); });
      if (xb.ok) { sesAnotar_(rb, b.que === 'hecha' ? 'Juan la dio por hecha desde la Base' : 'Juan dijo «Seguir» desde la Base', 'base'); if (typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(CUATRO_L_YA_MS_); }
    }
    if (!xb.ok) return { ok: false, error: xb.error };
    return { ok: true, que: xb.que, vista: sesVista_(sesLeer_(), sesCuatroEstado_(), sesLatidos_(), Date.now()) };
  }
  /* Navegar a mano y la corrección de Juan: solo la app, con su sesión (nunca la pestaña de Safari). */
  if (op === 'mano' && !rolSafari) {
    var rm = String(b.rol || ''), xm = sesCon_(function (x, t) { return sesMano_(x, rm, b.si === true, String(b.url || ''), t); });
    if (xm.ok) sesJuanEntro_(rm);
    if (!xm.ok) return { ok: false, error: xm.error };
    var wm = xm.listo ? sesListoYa_(rm, { listo: true, nota: 'Juan terminó y soltó tu pestaña en ' + xm.sitio + ': lee la página y sigue con lo que falta, sin volver a abrirla.' }, xm.pausa) : null;
    if (!xm.si) { sesManoContexto_(rm, xm.sitio); if (typeof cuatroTicProgramar_ === 'function') cuatroTicProgramar_(CUATRO_L_YA_MS_); }
    return { ok: true, si: xm.si, turno: !!(wm && wm.ok), vista: sesVista_(xm.s, sesCuatroEstado_(), sesLatidos_(), Date.now()) };
  }
  if (op === 'corregir' && !rolSafari) {
    var xc = sesCorregir_(String(b.rol || ''), b.texto);
    if (!xc.ok) return xc;
    return { ok: true, que: xc.que, desperto: xc.desperto, vista: sesVista_(sesLeer_(), sesCuatroEstado_(), sesLatidos_(), Date.now()) };
  }
  if (op === 'mano' || op === 'corregir') return { ok: false, error: 'Eso lo hace Juan desde la app.' };
  if (op === 'permiso') return { ok: false, error: 'El permiso lo da Juan con su sesión (la app o Los 4 en Safari).' };
  if (op === 'compra') {   // el sí del dueño a «Aprobar compra» (Decisión 071): solo con su sesión, nunca desde el Safari
    var rc = String(b.rol || ''); if (rolSafari || SES_ROLES_.indexOf(rc) < 0 || typeof tjaCompra_ !== 'function') return { ok: false, error: 'La compra la aprueba Juan desde la app.' };
    var tc = tjaCompra_(rc, b.si === true); if (tc.ok) sesBitacora_([sesFila_(Date.now(), rc, '', tc.si ? 'compra_si' : 'compra_no', 'Aprobar compra', '')]);
    if (tc.despierto) tc.turno = true;
    return tc;
  }
  return { ok: true, vista: sesVista_(sesLeer_(), ce, sesLatidos_(), Date.now()) };
}

/* ── El robot: sesiones_estado (lo real y la bitácora) y sesiones_probar (un paso de verdad en la pestaña de un rol, sin
   agente: la prueba de T1). La historia completa en memoria con dos aparatos de mentira (antes sesiones_seco) vive en su
   check, .github/sesiones.js. ── */
/* Lo que vio un paso de prueba del robot: 15 min en la caché (nunca en la hoja ni en el estado) para que quien lo mandó lo
   lea con sesiones_estado. De una pantalla privada («Te toca a ti») no se guarda nada de la página. */
function sesPruebaGuardar_(res, ap, b) {
  var d = res.privada ? { privada: res.privada } : JSON.parse(JSON.stringify(res.dato || {}));
  if (!res.privada) {
    if (b.texto) d.texto = sesCorta_(b.texto, 9000);
    if (Array.isArray(b.elementos)) d.elementos = b.elementos.slice(0, 250).map(function (x) { return sesCorta_(x, 200); });
  }
  /* Una copia por ref además de la última: con varias pestañas trabajando a la vez (Juan, 13-dic-2026: «4 sesiones, cada
     una con su tarea»), el resultado de una no pisa el de otra; quien mandó el paso lo pide con sesiones_estado + ref. */
  var j = JSON.stringify({ ref: res.ref, rol: res.rol, accion: res.accion, aparato: ap, ts: Date.now(), dato: d });
  try { var c = CacheService.getScriptCache(); c.put(SES_PRUEBA_CACHE_, j, 900); if (j.length < 95000) c.put(SES_PRUEBA_CACHE_ + ':' + res.ref, j, 900); } catch (e) {}
}
function sesionesRobot_(b) {
  b = b || {};
  if (b.action === 'sesiones_estado') {
    var s = sesLeer_(), filas = [];
    try { var sh = hojaCrear_(SES_HOJA_, SES_CAB_), u = sh.getLastRow(); if (u > 1) { var k = Math.min(15, u - 1); filas = sh.getRange(u - k + 1, 1, k, SES_CAB_.length).getValues().reverse(); } } catch (e) {}
    var pr = null, cref = b.ref ? SES_PRUEBA_CACHE_ + ':' + String(b.ref).slice(0, 120) : SES_PRUEBA_CACHE_;
    try { pr = JSON.parse(CacheService.getScriptCache().get(cref) || 'null'); } catch (e) {}
    if (b.ref && !pr) { try { var ul = JSON.parse(CacheService.getScriptCache().get(SES_PRUEBA_CACHE_) || 'null'); if (ul && ul.ref === b.ref) pr = ul; } catch (e) {} }
    return { ok: true, prueba: pr, cola: sesColaViva_(s, Date.now()).map(function (x) { return { id: x.id, que: x.que, espera_juan: sesColaJuan_(s, x) }; }), fijo: s.turno.fijo && Number(s.turno.fijo.hasta) > Date.now() ? s.turno.fijo.a : '', vista: sesVista_(s, sesCuatroEstado_(), sesLatidos_(), Date.now()), ultimos: SES_ROLES_.map(function (k) { return { rol: k, ultimo: s.roles[k].ultimo, corriendo: s.roles[k].pasos.length > 0, carril: s.roles[k].carril }; }), bitacora: filas };
  }
  if (b.action === 'sesiones_probar') {
    /* Con tarea, la sesión espera su lugar en la cola del carril (sesColaPedir_); sin tarea, igual que antes. */
    var tar = b.tarea == null ? null : sesTarea_(b.tarea); if (tar && !tar.ok) return tar;
    if (tar && tar.fin) { sesCon_(function (x) { x.cola = (x.cola || []).filter(function (q) { return q.id !== tar.id; }); return {}; }); return { ok: true, que: 'Tu tarea salió de la cola del carril.' }; }
    var rol = SES_ROLES_.indexOf(String(b.rol || '')) >= 0 ? String(b.rol) : 'navegador';
    /* La sesión también pide permiso (pedir no es dar: el sí sigue siendo solo de Juan, en la app, op permiso). */
    if (b.accion === 'pedir_permiso') { if (typeof sitioPrevio_ === 'function') sitioPrevio_(b); var pp = sesCon_(function (x, t) { return sesPedirPermiso_(x, rol, t, b); }); if (pp.ok) sesBitacora_([pp.fila]); return { ok: pp.ok, error: pp.error, que: pp.aviso }; }
    if (String(b.accion || '') === 'tarjeta') return { ok: false, error: 'La tarjeta solo la usa el Navegador de Los 4 con una compra autorizada (Decisión 071).' };
    var v = sesValidarPaso_(rol, b.accion, b); if (!v.ok) return v;
    var fija = ['ipad', 'iphone'].indexOf(String(b.aparato || '')) >= 0 ? String(b.aparato) : '';
    var latP = sesLatidos_();
    if (typeof sitioPrevio_ === 'function') sitioPrevio_(v.paso);   // Google, fuera del candado (Decisión 180)
    var r = sesCon_(function (x, t) {
      var q = tar ? sesColaPedir_(x, t, tar) : null; if (q && !q.ok) return q;   // en cola o esperando a Juan: no corre ni cambia nada
      if (fija) x.turno.fijo = { a: fija, hasta: t + SES_FIJO_MIN_ * 60000 }; else if (b.suelta === true) delete x.turno.fijo;
      var ap = fija || sesCarril_(x, latP, t, rol, {}, []) || x.roles[rol].carril || 'ipad';
      if (!q) {
        x.roles[rol].pasos = x.roles[rol].pasos.filter(function (p) { return (p.ap !== ap && p.ap) || !/^prueba-/.test(p.ref); });   // el paso de un agente de Los 4 no se borra: sesEncolar_ dice que espere
        return sesEncolar_(x, t, rol, v.paso, 'prueba-' + t.toString(36), ap);
      }
      /* Con el lugar: su paso reemplaza solo a un paso de prueba suyo o viejo de esa pestaña; nunca al de un agente de
         Los 4 ni al que otra tarea acaba de mandar (ahí sesEncolar_ dice que espere su resultado). */
      var mio = 'prueba-' + tar.id + '-';
      x.roles[rol].pasos = x.roles[rol].pasos.filter(function (p) { return (p.ap !== ap && p.ap) || !/^prueba-/.test(p.ref) || (p.ref.indexOf(mio) !== 0 && t - p.ts < SES_COLA_SUELTA_S_ * 1000); });
      var en = sesEncolar_(x, t, rol, v.paso, mio + t.toString(36), ap);
      if (en.ok) { q.yo.rol = rol; q.yo.ap = ap; }
      return en;
    });
    if (r.ok) sesBitacora_([sesFila_(r.ahora, rol, r.ap, 'paso', sesPasoCorto_(v.paso), 'prueba del robot', r.pid)]);
    var out = { ok: r.ok, id: r.id, error: r.error, que: 'En cola para la pestaña del ' + rol + '. Con la app abierta, pide sesiones_estado en unos segundos: «ultimos» dice si corrió.' };
    if (tar) { out.posicion = r.ok ? 1 : r.posicion || 0; out.en_cola = !!r.en_cola; out.espera_juan = !!r.espera_juan; if (!r.ok) out.que = r.error; }   // con el lugar (posicion 1), el mismo texto de siempre
    return out;
  }
  return { ok: false, error: 'accion' };
}

/* ═══ Sesión sin trabajo (Mejora de navegación, 31-dic-2026; pedido de Alma pc1798727453262) ═══
   El reporte del día siguiente mostró dos días con cambios de turno y cero pasos: Los 4 tenían pestañas abiertas y nadie
   les mandó trabajo, y se supo hasta el otro día. Cada 20 min (desde procesarCola, Código.js) se mira la bitácora de la
   última hora: un aparato que late ahora, con cambios de turno y sin ningún paso en 60 min, deja UNA fila
   «sesion_sin_trabajo» en ALMA_SESIONES (la misma bitácora que lee reporte_navegacion.js) y una línea en el registro.
   Solo mira y anota: no toca la cola, ni los turnos, ni avisa a Juan (invisible). Un aparato se anota como mucho una vez
   por hora. Los pasos sin aparato todavía (aparato vacío) cuentan para todos: podían ir a cualquiera. */
var SES_SIN_TRABAJO_PROP_ = 'SESIONES_SIN_TRABAJO', SES_SIN_TRABAJO_CADA_MS_ = 20 * 60000, SES_SIN_TRABAJO_VENTANA_MS_ = 60 * 60000, SES_SIN_TRABAJO_FILAS_ = 1500;
/* Puro: filas { ts, aparato, tipo } de la última hora, aparatos que laten → [{ ap, turnos }] de los que están sin trabajo. */
function sesSinTrabajo_(filas, ahora, vivos) {
  var desde = ahora - SES_SIN_TRABAJO_VENTANA_MS_, turnos = {}, pasos = {}, sinAp = 0;
  (filas || []).forEach(function (f) {
    var t = Number(f.ts) || 0; if (t < desde || t > ahora) return;
    var ap = String(f.aparato || '');
    if (f.tipo === 'turno' && ap) turnos[ap] = (turnos[ap] || 0) + 1;
    else if (f.tipo === 'paso' || f.tipo === 'entregado') { if (ap) pasos[ap] = (pasos[ap] || 0) + 1; else sinAp++; }
  });
  return (vivos || []).filter(function (ap) { return turnos[ap] > 0 && !pasos[ap] && !sinAp; }).map(function (ap) { return { ap: ap, turnos: turnos[ap] }; });
}
/* 1-ene-2027 (pedido de Alma pc1798813824656): el 31-dic hubo 2 cambios de turno y el reporte marcó 0 sesiones sin trabajo,
   porque solo contaba el aparato que latía JUSTO al revisar (cada 20 min): uno que tomó el turno y se cerró antes no salía.
   Ahora cuenta el que latió en algún momento de la hora (su último latido, guardado 6 h en ses_ult_; Safari, solo si late ahora).
   Puro: latidos vivos, últimos latidos { ipad: ts, iphone: ts } → aparatos activos en la ventana. */
function sesSinTrabajoVivos_(lat, ult, ahora) {
  var desde = ahora - SES_SIN_TRABAJO_VENTANA_MS_;
  return SES_APARATOS_.filter(function (a) { return sesLate_(lat, a, ahora, SES_SUELTA_S_) || (Number((ult || {})[a]) || 0) >= desde; });
}
function sesSinTrabajoRevisar_() {
  var sp = sesProps_(), ahora = Date.now(), m = {};
  try { m = JSON.parse(sp.getProperty(SES_SIN_TRABAJO_PROP_) || '{}') || {}; } catch (e) { m = {}; }
  if (ahora - (Number(m.ult) || 0) < SES_SIN_TRABAJO_CADA_MS_) return null;   // fuera de turno: solo leyó una propiedad
  m.ult = ahora; m.ap = m.ap || {};
  var vivos = sesSinTrabajoVivos_(sesLatidos_(), sesUltimos_(), ahora), out = [];
  if (vivos.length) {
    var sh = hojaCrear_(SES_HOJA_, SES_CAB_), u = sh.getLastRow(), F = [];
    if (u > 1) { var k = Math.min(SES_SIN_TRABAJO_FILAS_, u - 1); F = sh.getRange(u - k + 1, 1, k, 4).getValues().map(function (v) { return { ts: new Date(v[0]).getTime(), aparato: v[2], tipo: v[3] }; }); }
    out = sesSinTrabajo_(F, ahora, vivos).filter(function (x) { return ahora - (Number(m.ap[x.ap]) || 0) >= SES_SIN_TRABAJO_VENTANA_MS_; });
    var ventana = new Date(ahora - SES_SIN_TRABAJO_VENTANA_MS_).toISOString() + ' a ' + new Date(ahora).toISOString();   // el intervalo sin trabajo, para el registro
    out.forEach(function (x) { m.ap[x.ap] = ahora; console.warn('sesion_sin_trabajo: ' + SES_NOMBRE_AP_[x.ap] + ' con ' + x.turnos + ' cambios de turno y 0 pasos en 60 min (' + ventana + ') · aparatos activos: ' + vivos.length); });
    sesBitacora_(out.map(function (x) { return sesFila_(ahora, '', x.ap, 'sesion_sin_trabajo', x.turnos + ' cambios de turno', 'sin pasos en 60 min'); }));
  }
  sp.setProperty(SES_SIN_TRABAJO_PROP_, JSON.stringify(m));
  return out;
}
