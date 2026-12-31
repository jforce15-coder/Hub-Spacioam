/* ═══ LLAVES (Ajustes → Llaves, app de Alma) ═════════════════════════════════════════════════════════════════
   La pantalla de Propiedades del script ya no deja agregar más (tope de ~50). Juan eligió (13-nov-2026, opción A) guardarlas
   desde Ajustes: el administrador principal, con su sesión verificada, pega la llave y el Hub la guarda con setProperty.
   - Solo los nombres de LLAVES_PERMITIDAS_ (este es el único lugar): nada de guardar cualquier propiedad por su nombre.
   - Nunca con la llave vieja del Hub (HUB_TOKEN) ni con un robot: sin sesión verificada, no.
   - El valor nunca se devuelve ni se registra: solo si está, cuándo se guardó y sus 4 últimas letras.
   - Queda la huella en ALMA_LOG (quién y cuándo, sin el valor), como los cambios de ALMA_CONTROL. */
var LLAVES_PERMITIDAS_ = [
  { nombre: 'JEV_KEY', para: 'Jev (TypeSafe): el camino rápido de la voz' },   // #498 T5
  { nombre: 'PARA_ALMA_AVISO_KEY', para: 'Aviso de GitHub: las instrucciones para Alma llegan al instante' },   // #526 T5 (el mismo valor va en el secreto de GitHub)
  { nombre: 'ONESIGNAL_IOS_APP_ID', para: 'Notificaciones push de la app de Alma: el App ID de su app de OneSignal (iPhone)' },   // Ticket #28 (pushapp.js)
  { nombre: 'ONESIGNAL_IOS_KEY', para: 'Notificaciones push de la app de Alma: la App API key de esa misma app de OneSignal' },   // Ticket #28 (pushapp.js)
  { nombre: 'ONESIGNAL_EPI_APP_ID', para: 'Avisos de la app Epi: el App ID de su propia app de OneSignal, aparte de la de Alma' },
  { nombre: 'ONESIGNAL_EPI_KEY', para: 'Avisos de la app Epi: la App API key de esa misma app de OneSignal, la de Epi' },
  { nombre: 'GIPHY_KEY', para: 'GIFs de las bromas de Alma en la pantalla (GIPHY, solo aptos para todo público); sin ella, emojis animados' },   // 16-nov-2026 (gif.js)
  { nombre: 'WA_VERIFY_TOKEN', para: 'WhatsApp (Meta): el «Verify token» del webhook; pon el mismo texto en Meta → WhatsApp → Configuración' },
  { nombre: 'META_PAGE_TOKEN', para: 'Messenger (y el Instagram ligado a la Página): el token de acceso de la Página de Facebook de Spacio AM, de la misma app de Meta del WhatsApp' },   // #888 T5 (redesmeta.js)
  { nombre: 'META_APP_SECRET', min: 32, para: 'Puerta de los mensajes de Meta: el «Secreto de la app» de la misma app de Meta del WhatsApp (Configuración → Básica); con él solo entran los mensajes que Meta firmó' },   // 23-dic-2026 (metapuerta.js). Decisión 186 (docs/decisiones/186-puerta-de-los-mensajes-de-meta.md)
  { nombre: 'IG_TOKEN', para: 'Instagram con inicio de sesión de Instagram: el token de la cuenta profesional (si está, Instagram sale por aquí y no por la Página)' },   // #888 T5 (redesmeta.js)
  { nombre: 'CASA_PUENTE_URL', para: 'Casa: la dirección del puente de la casa (Cloud Run puente-casa, termina en .run.app)' },   // #1132 (casa.js)
  { nombre: 'CASA_PUENTE_TOKEN', para: 'Casa: la llave del puente de la casa (la misma que casa-puente-token en Secret Manager)' },   // #1132 (casa.js)
  { nombre: 'NAVEGACION_URL', para: 'Departamento de Navegación: la dirección de su app web (empieza con https://script.google.com/macros/s/ y termina en /exec)' },   // 7-dic-2026 (navegacion.js)
  { nombre: 'NAVEGACION_LLAVE', para: 'Departamento de Navegación: la clave «alma» de su centro (la muestra verClaves() en ese proyecto)' },   // 7-dic-2026 (navegacion.js)
  { nombre: 'SESIONES_SAFARI_LLAVE', para: 'Los 4 en Safari: una llave larga que tú inventas (mínimo 16 letras); pégala también una vez en el userscript del Safari (pestaña «Los 4»)' },   // 12-dic-2026 (sesiones.js R3)
  { nombre: 'CLOUDFLARE_KV_TOKEN', para: 'Publicar páginas: un token de API de Cloudflare con permiso «Workers KV Storage: Edit»; con él, lo que se une en GitHub sale solo en hub.spacioam.com' },   // 6-dic-2026 (publicarkv.js)
  { nombre: 'MERCURY_TOKEN', para: 'Tarjeta de Alma: token de la API de Mercury de solo lectura (Custom token) con acceso a la Vault API para revelar la tarjeta de agente (GET vault-api.mercury.com/api/v1/cards/{id}/reveal; solo tarjetas de agente). Sin él, la tarjeta queda en modo seco' },   // 16-dic-2026 (tarjetaalma.js; Decisión 071 (docs/decisiones/071-tarjeta-de-alma.md))
  { nombre: 'STRIPE_SECRET', para: 'Pagar a Spacio AM con tarjeta: la llave secreta de Stripe (empieza con sk_live_ o rk_live_); sin ella la página ofrece solo transferencia' },   // 14-dic-2026 (pagar.js)
  { nombre: 'LOGIN_TOKEN', min: 8, para: 'Entrar al Hub: la llave compartida de las apps con el login (la misma que AUTH_TOKEN en las Propiedades del script del login); sin ella el Hub no le pregunta al login y solo revisa la firma de la sesión' },   // 16-dic-2026 (sesionLoginRemota_)
  { nombre: 'ESCRITORIO_LLAVE', min: 32, para: 'Puente de escritorio (Mac de IA local): la llave que copia el pack 03 del kit al instalar; pégala tal cual (64 letras)' },   // 17-dic-2026 (escritorio.js). Decisión 085 (docs/decisiones/085-kit-mac-ia-local.md)
  { nombre: 'ESCRITORIO_LLAVE_WIN', min: 32, para: 'Puente de escritorio (Windows): la llave que copia el instalador; pégala tal cual (64 letras)' },   // escritorio.js. Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md)
  { nombre: 'ESCRITORIO_ENCENDIDO', min: 1, para: 'Puente de escritorio: la cola de trabajos de tus computadoras, Mac o Windows (de fábrica, apagada)' },   // 17-dic-2026 (escritorio.js)
  { nombre: 'RED_DISPOSITIVOS_ENCENDIDA', min: 1, para: 'Red de dispositivos: acepta equipos propios, con alta y tareas cifradas (de fábrica, apagada)' },   // 22-dic-2026 (reddispositivos.js). Decisión 164 (docs/decisiones/164-red-de-dispositivos.md)
  { nombre: 'RED_DISPOSITIVOS_ETAPA', min: 6, para: 'Red de dispositivos: hasta qué etapa del despliegue se aceptan equipos: propios (de fábrica), equipo o asociados; «publico» se abre solo con un PR' },   // 22-dic-2026 (reddispositivos.js)
  { nombre: 'CHICO_RED', min: 1, para: 'Si la IA no contesta: avisa a una persona de todo mensaje de huésped que Alma no pudo leer, e insiste si nadie contesta (de fábrica, encendido)' },   // agentechico.js; Decisión 172 (docs/decisiones/172-una-queja-avisa-sin-ia.md)
  { nombre: 'CHICO_AVISO', min: 1, para: 'Con la IA sana: seguridad y «no puedo entrar» avisan a quien está de turno al llegar el mensaje, sin esperar a la IA (de fábrica, apagado)' },   // agentechico.js; Decisión 172 (docs/decisiones/172-una-queja-avisa-sin-ia.md)
  { nombre: 'CHICO_SOMBRA', min: 1, para: 'Agente chico en sombra: anota qué habría contestado, sin mandar nada ni guardar textos (de fábrica, apagado)' },   // agentechico.js; Decisión 172 (docs/decisiones/172-una-queja-avisa-sin-ia.md)
  { nombre: 'CHICO_SOMBRA_IA', min: 1, para: 'Cerebro chico en la nube, en sombra: un modelo abierto en Google Cloud también dice qué habría contestado, sin mandar nada ni guardar textos. Necesita CHICO_SOMBRA encendido (de fábrica, apagado)' },   // chiconube.js; Decisión 178 (docs/decisiones/178-cerebro-chico-en-la-nube.md)
  { nombre: 'IA_ABIERTO', min: 1, para: 'Modelos abiertos en Google Cloud: si las rutas de siempre no contestan, uno responde tus consultas del reporte del mes, el gasto y los procesos, revisado por supervisores y sin nada de huéspedes (de fábrica, apagado)' },   // 23-dic-2026 (cerebroabierto.js). Decisión 185 (docs/decisiones/185-rutas-de-la-ia-y-supervisores.md)
  { nombre: 'MODELO_ALMA_EXAMEN', min: 1, para: 'Examen propio del Modelo Alma: Claudio puede examinar a los modelos conectados con casos inventados de Spacio AM, con tope fijo de US$5 en total; no cambia qué modelo contesta (de fábrica, apagado)' },   // 24-dic-2026 (examenpropio.js). Decisión 193 (docs/decisiones/193-examen-propio.md)
  { nombre: 'IA_MAC', min: 1, para: 'El modelo de la Mac de IA local: si las rutas de siempre no contestan, la Mac responde tus consultas del reporte del mes, el gasto y los procesos, revisada por supervisores y sin nada de huéspedes. Necesita la Mac encendida con el pack 90 del kit (de fábrica, apagado)' },   // 24-dic-2026 (maclocal.js). Decisión 192 (docs/decisiones/192-peldano-de-la-mac.md)
  { nombre: 'BUSCADOR_PARALELO', min: 1, para: 'Buscador en paralelo: Alma abre hasta 15 páginas públicas a la vez al comparar precios, buscar opciones o listar posibles clientes (de fábrica, apagado)' },   // 23-dic-2026 (buscarparalelo.js). Decisión 188 (docs/decisiones/188-buscador-en-paralelo.md)
  { nombre: 'CONECTAR', min: 1, para: 'Conectar en el chat: Alma te abre la pantalla (de fábrica, apagado)' },   // conectar.js. Decisión 233 (docs/decisiones/233-conectar.md)
  { nombre: 'COLA_SESION_ENCENDIDA', min: 1, para: 'Cola de sesión: Alma le pasa a Claude, cada 3 horas, los 3 proyectos más viejos que esperan a una sesión (de fábrica, encendida)' },   // 17-dic-2026 (colasesion.js)
  /* Decisión 173 (docs/decisiones/173-lo-de-hoy-en-el-telefono.md): apagados de fábrica y por separado. */
  { nombre: 'HOJITA_SIN_INTERNET', min: 1, para: 'Lo de hoy en el teléfono: la app guarda cifrado lo de hoy y Alma contesta sin internet (de fábrica, apagado)' },   // 23-dic-2026 (hojita.js)
  { nombre: 'HOJITA_RESUMEN', min: 1, para: 'Lo de hoy en el teléfono: la pasada de cada hora guarda también una frase corta por conversación, sin llamadas nuevas a la IA (de fábrica, apagado)' },   // 23-dic-2026 (momentos.js · hojita.js)
  { nombre: 'HOJITA_ACCESOS', min: 1, para: 'Accesos en el teléfono: tu iPhone y tu iPad guardan, con Face ID, el wifi y los códigos permanentes y del equipo de limpieza (de fábrica, apagado)' },   // 23-dic-2026 (hojitaaccesos.js)
  { nombre: 'GOOGLE_WEB_RISK_KEY', min: 20, para: 'Find by ALMA: Los 4 no abren sin tu sí los sitios que Google marca como peligrosos, y la lista de sitios oficiales crece sola. Web Risk de Google: gratis hasta 100,000 consultas al mes (casi nunca cobra: al crearla, ponle un tope a su cuota en Google Cloud); sin ella quedan las reglas de siempre' },   // 28-dic-2026 (sitioseguro.js). Decisión 180 (docs/decisiones/180-lista-de-sitios-peligrosos.md)
  { nombre: 'TMDB_TOKEN', min: 20, para: 'Buscador de Entretenimiento: el «Token de acceso de lectura de la API» de tu cuenta gratis de TMDB (themoviedb.org → Ajustes → API); con él Alma dice en cuál de Netflix o Disney+ está cada película' },   // 17-dic-2026 (entretenimiento.js)
  { nombre: 'NUBE_IA_LLAVE', min: 32, para: 'IA local en la nube: la llave que muestra UNA vez docs/infra/nube-ia-setup.sh en Cloud Shell; pégala tal cual (64 letras)' },   // 18-dic-2026 (nubeia.js). Decisión 120 (docs/decisiones/120-ia-local-en-la-nube.md)
  { nombre: 'NUBE_IA_ENCENDIDO', min: 1, para: 'IA local en la nube: el Hub puede prenderla en cuanto está su llave; el tope de US$30 al mes siempre manda (de fábrica, encendida)' },   // 18-dic-2026 (nubeia.js)
  { nombre: 'DASHSCOPE_API_KEY', min: 20, para: 'Videos simples con Wan · Alibaba Model Studio' },   // 17-dic-2026 (generador.js)
  { nombre: 'ARTIFICIAL_ANALYSIS_KEY', para: 'Modelo Alma: la llave gratis de Artificial Analysis (artificialanalysis.ai → API); sin ella el puntaje sale de las otras 3 fuentes' },   // 23-dic-2026 (modeloalma.js)
  /* Los 4 con Claude Code: apagado hasta que estén las tres. Decisión 218 (docs/decisiones/218-los-4-con-dos-cerebros.md) */
  { nombre: 'CUATRO_RUTINA_PUERTA', min: 20, para: 'Los 4 con Claude Code: la dirección de su puerta (empieza con https://los4-puerta.). Va primero: sin ella, la llave y el ID no hacen nada' },
  { nombre: 'CUATRO_RUTINA_TOKEN', min: 40, para: 'Los 4 con Claude Code: la llave de su rutina propia (empieza con sk-ant-oat01-). Sin ella y su ID, Los 4 piensan por la API' },
  { nombre: 'CUATRO_RUTINA_ID', min: 10, para: 'Los 4 con Claude Code: el ID de esa misma rutina (empieza con trig_)' },
  { nombre: 'KINDLE_EMAIL', para: 'Lectura de la semana por correo a Amazon (solo con LECTURA_CORREO = si; de fábrica no va): el correo de Send-to-Kindle de tu Kindle (termina en @kindle.com)' }   // T6 (lectura.js)
];
/* Las dos llaves de una app de OneSignal: su App ID y su App API key. Decisión 259 (docs/decisiones/259-los-4-guian-dentro-de-la-pagina.md) */
function llaveOneSignal_(app, cual) {
  var id = cual === 'App ID';
  return { url: 'https://dashboard.onesignal.com/apps', pasos: 'Abre ' + app + ', «Settings» (engranaje, abajo a la izquierda) y «API keys and IDs».',
    pide: id ? { hacer: 'copiar', nombre: 'App ID', donde: 'arriba, en «API keys and IDs»', como_es: 'el código largo con guiones', no_es: 'la Organization ID', luego: 'pégalo en Ajustes › Llaves' }
      : { hacer: 'tocar', nombre: 'Add Key', donde: 'en «API keys and IDs», en las llaves de esa app', luego: 'Ponle un nombre, toca «Create» y copia la llave que sale: empieza con os_v2_app_ y se ve una sola vez. No es la Organization API key. Pégala en Ajustes › Llaves' },
    forma: id ? /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i : /^os_v2_app_[a-z0-9_]{20,}$/i };
}
/* «Conseguir la llave» (Juan, 24-dic-2026): la página del propio servicio donde se crea y qué tocar ahí. Solo direcciones https de
   ese servicio; la persona entra, la crea y la copia: Alma nunca toca la llave en esa página (Decisión 116).
   «forma»: cómo empieza de verdad esa llave; una que no se parece no reemplaza a la buena. Solo formas seguras. */
var LLAVES_CONSEGUIR_ = {
  CUATRO_RUTINA_PUERTA: { url: 'https://dash.cloudflare.com/', pasos: 'Abre «Workers», «los4-puerta», y copia su dirección workers.dev.', forma: /^https:\/\/los4-puerta\.[a-z0-9-]+\.workers\.dev\/?$/ },
  CUATRO_RUTINA_TOKEN: { url: 'https://claude.ai/code/routines', pasos: 'Abre la rutina «Los 4», «API», «Generate token» y cópialo: sale una sola vez.', forma: /^sk-ant-oat01-[\w-]{20,}$/ },
  CUATRO_RUTINA_ID: { url: 'https://claude.ai/code/routines', pasos: 'Abre la rutina «Los 4», «API», y copia lo que empieza con trig_ en la dirección.', forma: /^trig_[A-Za-z0-9]{6,}$/ },
  JEV_KEY: { url: 'https://console.typesafe.ai/', pasos: 'Entra y abre «API Keys». Crea una y cópiala.' },
  /* OneSignal, según su documentación (31-dic-2026): «Settings» (el engranaje, abajo a la izquierda) › «API keys and IDs». La llave de
     una app empieza con os_v2_app_ y sale una sola vez; la de la organización (os_v2_org_) no sirve. La de Epi es otra app. */
  ONESIGNAL_IOS_APP_ID: llaveOneSignal_('la app de Alma', 'App ID'),
  ONESIGNAL_IOS_KEY: llaveOneSignal_('la app de Alma', 'Add Key'),
  ONESIGNAL_EPI_APP_ID: llaveOneSignal_('la app de Epi (aparte de la de Alma)', 'App ID'),
  ONESIGNAL_EPI_KEY: llaveOneSignal_('la app de Epi (aparte de la de Alma)', 'Add Key'),
  GIPHY_KEY: { url: 'https://developers.giphy.com/dashboard/', pasos: 'Entra, abre tu app y copia su «API Key».' },
  META_PAGE_TOKEN: { url: 'https://developers.facebook.com/apps/', pasos: 'Abre la app del WhatsApp y su Messenger. Genera el token de la Página y cópialo.' },
  META_APP_SECRET: { url: 'https://developers.facebook.com/apps/', pasos: 'Abre la app del WhatsApp, «Configuración» y «Básica». Muestra la clave secreta y cópiala.', forma: /^[0-9a-f]{32}$/i },
  IG_TOKEN: { url: 'https://developers.facebook.com/apps/', pasos: 'Abre la app del WhatsApp y su Instagram. Genera el token de la cuenta y cópialo.' },
  CLOUDFLARE_KV_TOKEN: { url: 'https://dash.cloudflare.com/profile/api-tokens', pasos: 'Toca «Create Token» con el permiso «Workers KV Storage: Edit» y cópialo.' },
  MERCURY_TOKEN: { url: 'https://app.mercury.com/settings/tokens', pasos: 'Crea un «Custom token» de solo lectura con acceso a la Vault y cópialo.' },
  STRIPE_SECRET: { url: 'https://dashboard.stripe.com/apikeys', pasos: 'Revela la llave secreta y cópiala.', forma: /^(sk|rk)_(live|test)_/ },
  GOOGLE_WEB_RISK_KEY: { url: 'https://console.cloud.google.com/apis/library/webrisk.googleapis.com', pasos: '«Habilitar» · en «Credenciales», una «Clave de API» solo para Web Risk · en «Cuotas», ponle un tope.' },
  TMDB_TOKEN: { url: 'https://www.themoviedb.org/settings/api', pasos: 'Copia el «Token de acceso de lectura de la API», el largo.', forma: /^eyJ/ },
  DASHSCOPE_API_KEY: { url: 'https://modelstudio.console.alibabacloud.com/', pasos: 'Arriba a la derecha elige Singapur. Abre «API Key», crea una y cópiala.', forma: /^sk-/ },
  ARTIFICIAL_ANALYSIS_KEY: { url: 'https://artificialanalysis.ai/data-api', pasos: 'Entra con tu cuenta gratis, crea una llave y cópiala.' }
};
/* Los que son un interruptor y no una llave: con 1 está encendido y con 0 apagado. El valor es el de fábrica (el que usa el código
   de cada uno cuando nadie lo ha tocado), para que Ajustes diga la verdad y no «falta». */
var LLAVES_INTERRUPTOR_ = { ESCRITORIO_ENCENDIDO: 0, RED_DISPOSITIVOS_ENCENDIDA: 0, CHICO_RED: 1, CHICO_AVISO: 0, CHICO_SOMBRA: 0, CHICO_SOMBRA_IA: 0,
  IA_ABIERTO: 0, MODELO_ALMA_EXAMEN: 0, IA_MAC: 0, BUSCADOR_PARALELO: 0, CONECTAR: 0, COLA_SESION_ENCENDIDA: 1, HOJITA_SIN_INTERNET: 0, HOJITA_RESUMEN: 0, HOJITA_ACCESOS: 0, NUBE_IA_ENCENDIDO: 1 };
var LLAVES_META_ = 'LLAVES_GUARDADAS';   // { NOMBRE: { t, por } }: cuándo y quién, nunca el valor

/* El administrador principal con sesión verificada (sesionLogin_ en hubApi_). Sin sesión no hay nadie: la llave vieja
   del Hub llega con ses = null y vozWebAdmin_(null) devolvería al principal, por eso no se usa aquí sin correo. */
function llavesAdmin_(ses) {
  if (!ses || typeof ses !== 'object' || !String(ses.email || '').trim()) return null;
  var adm = paraClaudePrincipalSes_(ses);   // paraclaude.js: también con su correo alterno
  return adm && adm.principal ? adm : null;
}
function llavePermitida_(nombre) {
  nombre = String(nombre || '').trim();
  return LLAVES_PERMITIDAS_.filter(function (l) { return l.nombre === nombre; })[0] || null;
}
function llavesMeta_(p) { try { return JSON.parse(p.getProperty(LLAVES_META_) || '{}') || {}; } catch (e) { return {}; } }
function llaveFecha_(t) { return t ? Utilities.formatDate(new Date(Number(t)), CFG.TZ, 'yyyy-MM-dd HH:mm') : ''; }
/* Lo mismo que lee el código de cada interruptor. Tres aceptan también palabras: se guardaron así antes de que hubiera botón. */
function llaveEncendida_(nombre, v) {
  v = String(v || '').trim();
  if (nombre === 'ESCRITORIO_ENCENDIDO' || nombre === 'RED_DISPOSITIVOS_ENCENDIDA') return /^(1|s[ií]|true)$/i.test(v);
  if (nombre === 'NUBE_IA_ENCENDIDO') return !/^(0|no|false)$/i.test(v);
  return LLAVES_INTERRUPTOR_[nombre] ? v !== '0' : v === '1';
}
/* Lo único que sale de una llave: si está, cuándo se guardó y sus 4 últimas letras. */
function llaveResumen_(p, meta, l) {
  var v = String(p.getProperty(l.nombre) || ''), m = meta[l.nombre] || {};
  var r = { nombre: l.nombre, para: l.para, guardada: !!v, termina_en: v ? v.slice(-4) : '', guardada_el: v ? llaveFecha_(m.t) : '' };
  var c = LLAVES_CONSEGUIR_[l.nombre];
  /* Con «pide», lo que se busca en esa página lo dice pideClaro_ (pideclaro.js): la app de Alma lo muestra arriba de ella y lo señala. */
  var q = c && c.pide ? pideClaro_(c.pide) : null;
  if (c) r.conseguir = q && q.ok ? { url: c.url, pasos: c.pasos + ' ' + q.corto + '. ' + q.detalle, que: q.corto, nombre: q.nombre, detalle: c.pasos + ' ' + q.detalle } : { url: c.url, pasos: c.pasos };
  if (l.nombre in LLAVES_INTERRUPTOR_) { r.interruptor = true; r.encendido = llaveEncendida_(l.nombre, v); r.termina_en = ''; }
  return r;
}

/* Leer una llave: siempre con llave_ y nunca con un valor de respaldo escrito en el código (16-dic-2026: el repo es público,
   y un «getProperty(…) || '…'» deja la llave a la vista de todos). Si falta, devuelve '' y quien la pide se cierra; el
   registro dice cuál falta (una vez cada 6 h) y Ajustes → Llaves la muestra como «falta» si está en la lista. Lo revisa
   la regla «llave-de-respaldo» de .github/correcciones.js. */
function llave_(nombre) {
  var v = String(PropertiesService.getScriptProperties().getProperty(nombre) || '').trim();
  if (!v) {
    var c = CacheService.getScriptCache();
    if (!c.get('llf_' + nombre)) { c.put('llf_' + nombre, '1', 21600); console.error('Falta la llave ' + nombre + ': guárdala en Ajustes → Llaves o en las Propiedades del script.'); }
  }
  return v;
}

/* Acción llaveEstado: por cada nombre permitido, si está guardada y sus 4 últimas letras. */
function llaveEstadoApi_(ses) {
  if (!llavesAdmin_(ses)) return { ok: false, error: 'Solo el administrador principal ve las llaves.' };
  var p = PropertiesService.getScriptProperties(), meta = llavesMeta_(p);
  var r = { ok: true, llaves: LLAVES_PERMITIDAS_.map(function (l) { return llaveResumen_(p, meta, l); }) };
  if (typeof sombraAjustes_ === 'function') r.permisos = sombraAjustes_();   // la línea de Diagnóstico (sombrapermisos.js, temporal)
  return r;
}

/* Acción llaveGuardar { nombre, valor }: guarda y responde solo { ok, nombre, guardada_el, termina_en }. */
function llaveGuardarApi_(ses, nombre, valor) {
  var adm = llavesAdmin_(ses);
  if (!adm) return { ok: false, error: 'Solo el administrador principal guarda llaves.' };
  var l = llavePermitida_(nombre);
  if (!l) return { ok: false, error: 'Esa llave no se guarda desde aquí.' };
  var v = String(valor == null ? '' : valor).trim();
  if (!v) return { ok: false, error: 'Pega la llave.' };
  if (/\s/.test(v)) return { ok: false, error: 'La llave va sin espacios.' };
  var min = l.min || 16;
  if (v.length < min || v.length > 512) return { ok: false, error: 'Esa no parece una llave: tiene entre ' + min + ' y 512 letras.' };
  if (!/^[\x21-\x7E]+$/.test(v)) return { ok: false, error: 'Esa no parece una llave: solo letras, números y signos, sin acentos.' };
  if (l.nombre in LLAVES_INTERRUPTOR_ && v !== '0' && v !== '1') return { ok: false, error: 'Aquí va 1 para encender o 0 para apagar.' };
  var forma = (LLAVES_CONSEGUIR_[l.nombre] || {}).forma;
  if (forma && !forma.test(v)) return { ok: false, error: 'Lo que pegaste no se parece a esa llave. La de antes sigue igual.' };
  var p = PropertiesService.getScriptProperties(), meta = llavesMeta_(p), t = Date.now();
  p.setProperty(l.nombre, v);
  meta[l.nombre] = { t: t, por: adm.nombre || adm.email };
  p.setProperty(LLAVES_META_, JSON.stringify(meta));
  try {
    hoja_(CFG.TAB_LOG).appendRow([Utilities.formatDate(new Date(t), CFG.TZ, 'yyyy-MM-dd HH:mm:ss'), '', '', 'LLAVE', 'Llave guardada desde Ajustes', '', '', '', '',
      'llave: ' + l.nombre + ' · por ' + (adm.nombre || adm.email)]);
  } catch (e) { console.error('log llave: ' + e); }
  return { ok: true, nombre: l.nombre, guardada_el: llaveFecha_(t), termina_en: v.slice(-4) };
}
