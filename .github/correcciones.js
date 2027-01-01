/* CORRECCIONES QUE SE VUELVEN REVISIÓN (Juan, 20-nov-2026, charla «All code is slop except mine»): cuando Juan corrige
   algo, una frase en CLAUDE.md pesa menos que el código que ya existe; el agente repite el error. Por eso cada corrección
   que una máquina puede ver vive aquí como una regla que falla, y su mensaje le dice al agente QUÉ HACER EN SU LUGAR.
   Orden para cada corrección (docs/PIRAMIDE.md): diseño → revisión automática (aquí) → verificación corriendo la app
   (docs/mapa-funciones.json y los bots) → prosa (ESTANDARES.md, CLAUDE.md) → revisión de Juan.

   Mira solo lo que AGREGA este cambio (git diff origin/$BASE...HEAD), así lo viejo no frena a nadie; las copias viejas de
   cada mal patrón se limpiaron en el PR que creó la regla o quedaron anotadas en docs/PIRAMIDE.md.
     node .github/correcciones.js            las líneas agregadas y los mensajes de commit del cambio
     node .github/correcciones.js --pr       el título y el cuerpo del PR (TITULO y CUERPO; solo en GitHub)
     node .github/correcciones.js --todo     cuenta las copias que ya existen en todo el repo (inventario, no falla)
     node .github/correcciones.js --prueba   sus propios casos (dobles), sin git
     node .github/correcciones.js --privado [carpeta]   solo llaves y datos personales en lo agregado de esa carpeta: lo
                                             corre «Guardar lo alcanzado» (.github/claudio/claudio.py) antes de subir un
                                             trabajo cortado a GitHub, que es público. Decisión 191 (docs/decisiones/191-lo-alcanzado-no-se-pierde.md) */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const RAIZ = path.join(__dirname, '..');
const YO = '.github/correcciones.js';

/* ── Patrones ── */
const MODELO = /\b(claude-(?:opus|sonnet|haiku|instant|\d)[\w.-]*|gpt-(?:\d|4o)[\w.-]*|gemini-\d[\w.-]*|o[134]-(?:mini|preview|pro)\b)/i;
const LLAVES = [
  /\bsk_[0-9a-f]{48}\b/,                                  // ElevenLabs
  /\bsk-(?:proj-)?[A-Za-z0-9]{32,}/,                       // OpenAI
  /\bAKIA[0-9A-Z]{16}\b/,                                  // AWS
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bya29\.[0-9A-Za-z_-]{20,}/, /\bGOCSPX-[A-Za-z0-9_-]{20,}/,   // Google OAuth
  /hooks\.slack\.com\/services\/T[0-9A-Z]+\/B[0-9A-Z]+\/[0-9A-Za-z]+/,
  /\b(?:sk|rk)_live_[0-9A-Za-z]{20,}/,                     // Stripe
  /\b\d{9,10}:AA[0-9A-Za-z_-]{33}\b/,                      // Telegram
  /\bsk-ant-[A-Za-z0-9_-]{20,}/,                          // Anthropic
  /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/,   // GitHub
  /\b(?:token|secret|secreto|api_?key|apikey|password|contrase(?:ñ|n)a|llave|clave)["']?\s*[:=]\s*["'](?![^"']*(?:prueba|test|fake|falsa|falso|ejemplo|dummy|xxxx|0000|\.\.\.|<|\$\{))(?=[^"']*\d)(?=[^"']*[A-Za-z])[A-Za-z0-9+/_=.-]{28,}["']/i
];
/* Llave con valor de respaldo (16-dic-2026): «getProperty('ALGO_TOKEN') || '…'» o «setProperty('ALGO_TOKEN', '…')» deja la
   llave en el repo público aunque viva en las Propiedades. Se lee con llave_ (apps-script/llaves.js), que no tiene respaldo. */
const NOMBRE_LLAVE = "['\"`][A-Za-z0-9_]*(?:KEY|TOKEN|SECRET|SECRETO|LLAVE|CLAVE|PASS|PASSWORD|PIN|AUTH|HMAC)[A-Za-z0-9_]*['\"`]";
const RESPALDO = [
  new RegExp('getProperty\\(\\s*' + NOMBRE_LLAVE + '\\s*\\)\\s*\\|\\|\\s*([\'"`])(?!\\1)(?!(?:\\{\\}|\\[\\]|\\d+)\\1)'),   // || '' (vacío), '{}', '[]' o un número sí valen
  new RegExp('setProperty\\(\\s*' + NOMBRE_LLAVE + '\\s*,\\s*[\'"`]'),
  /getProperty\(\s*['"`]\w+['"`]\s*\)\s*\|\|\s*['"`](?=[^'"`]*\d)(?=[^'"`]*[a-z])(?=[^'"`]*[A-Z])[^'"`\s]{12,}['"`]/   // forma de secreto
];
const EXCUSA = /\b(hack|hacky|workaround|kludge|chapuza)\b|\bpor ahora\b|\bde momento\b|\bsoluci[oó]n real\b|\bquitar (cuando|despu[eé]s|luego|m[aá]s adelante)\b|\bparche (temporal|r[aá]pido)\b/i;
const PENDIENTE = /\bTODO\b\s*[:(]|\bTODO\s*(\*\/)?\s*$|\bFIXME\b|\bXXX\b/;   // en mayúsculas: «TODO el ancho» no cuenta
const PARPADEO = /parpade|flicker|brinc|\bsalt(o|a|aba)\b|para que (no )?se vea|dar(le)? tiempo|esperar a que (pinte|cargue|se dibuje|exista|aparezca)|por si acaso|a veces no/i;
/* QR con arte (Decisión 066): las librerías y servicios de QR, y las piezas de adentro de SAQR y del Kindle usadas por fuera */
const QR_PROPIOS = ['js/sa-qr.js', 'apps-script/kindleqr.js', 'apps-script/kindleqrarte.js'];
const QR_AJENO = /qrcode(?:js)?(?:\.min)?\.js|\bqrcodejs\b|\bqrious\b|\bkjua\b|qr-code-styling|qrcode-generator|\bnew\s+(?:window\.)?QRCode\b|\bwindow\.QRCode\b|\bQRCode\.(?:toCanvas|toDataURL|toString|CorrectLevel)\b|\bnew\s+QRious\b|api\.qrserver\.com|chart\?[^"'\s]*cht=qr|quickchart\.io\/qr|CIQRCodeGenerator/i;
/* Cierre automático de proyectos (Decisión 074): ningún texto le pide a Juan cerrar o pausar proyectos a mano */
const CIERRE_A_MANO = /\b(di|dime|decir|dile)\s+[«"']?(cierra|pausa)\b|\bcierra o pausa\b|\b(ci[eé]rralos?|arch[ií]valos?|p[aá]usalos?)\s+(t[uú]|a mano)(?![\wáéíóúñ])|\b(cerrar|archivar|pausar)\s+(los\s+)?proyectos\s+a\s+mano\b/i;
/* Conteo de promesas en un mensaje a Juan (promesa-conteo, Decisión 094): el aviso con n, o un envío con «N promesas». */
const PROMESA_CONTEO_AVISO = /'promesa_vencida'\s*,\s*\{[^}]*\bn\s*:/;
const ENVIO_A_JUAN = /\b(avisoPoner_|vozAvisoPoner_|escalar_|pushA_|pendCrear_|notificar_|retPoner_|waEnviar_|correo_)\(/;
/* Un aviso de avance a Juan (isla-solo-pide, Decisión 117): «quedó pedido», «ya está en proceso», «se publica solo»… */
const AVISO_AVANCE = /qued[oó] pedido|est[aá] en proceso|ya se est[aá] (implementando|haciendo)|se publica solo|ya qued[oó] (el cambio|listo)|lo recib[ií] y/i;
const PROMESA_CONTEO = [/(promesas?|cosas que le prometimos)[^'"]*['"]\s*\+\s*[\w.]+\.length/i, /[\w.]+\.length\s*\+\s*['"][^'"]*(promesas|cosas que le prometimos)/i];
const QR_A_MANO = /\bSAQR\.(?:matriz|pintar|componer)\s*\(|\bkqaPintar_\s*\(/;
/* Columna «Evitar» de docs/GLOSARIO.md: solo los términos que nunca son correctos en un texto de la app (la prueba exige
   que sigan en el glosario). Lo genérico («sistema», «menú») no se puede revisar sin falsos rojos: queda en prosa. */
const GLOSARIO_EVITAR = ['popup', 'sidebar', 'screensaver', 'salvapantallas', 'fallback', 'attachment', 'snippet', 'widgets',
  'glassmorphism', 'spinner', 'inbox', 'staff', 'auto-merge', 'mergear', 'staging', 'sandbox', 'to-do', 'webhook', 'polling',
  'crash log', 'throttling', 'deep link', 'Alma offline', 'Claudio offline', 'voz offline', 'TTS local', 'Alma 2', 'burbuja',
  'modo debug', 'pull-to-refresh', 'scroll infinito', 'inbox unificado', 'check azul', 'URL corta', 'guardrail', 'gadgets',
  'modo sleep', 'botones rápidos', 'caja de chat', 'drill-down', 'huddle', 'companion',
  'Estudio de música', 'Music Studio',   // Jam Studio (Juan, 14-dic-2026)
  'Navegador de Alma'];   // Find by ALMA (Juan, 20-dic-2026: «Sí, todo de una vez»). Decisión 202 (docs/decisiones/202-find-by-alma-unico-nombre.md)
/* Personajes y películas (Juan, 3-dic-2026: «no quisiera meterme en problemas» con los derechos de autor): los movimientos
   y textos de la roca usan nombres neutros; la inspiración vive solo en la cartera privada. «Weebo» queda fuera mientras
   Juan decide el nombre visible del Modo Weebo (es la palabra de weebo.js y de nivel_weebo). */
const PERSONAJE = /\b(wall[- ]?e|m-o|baymax|big hero|wild robot|roz|hail mary|rocky|chappie|iron giant|gigante de hierro|i,? robot|flubber|pixar|disney(?!\s*(\+|plus))|grinch|rudolph|frosty)\b/i;
const CODIGO = /\.(js|mjs|html|css|yml|yaml|gs|swift|sh)$/;
/* Hora UTC cruda en un texto (hora-cruda): el ISO recortado a minutos, el campo de hora recortado o pegado tal cual. */
const HORA_CRUDA = [
  /\.slice\(\s*0\s*,\s*1[3-9]\s*\)\s*\.replace\(\s*['"]T['"]/,
  /\b(created(_at)?|creado|creada|ultimo_(guest_|host_|auto_)?ts)\b[^;]{0,60}?\.slice\(\s*0\s*,\s*1[3-9]\s*\)/,
  /['"]\s*\+\s*[\w.]+\.(created|created_at)\s*\+/,
  /\(\s*[\w.]+\.(created|created_at)\s*\|\|\s*['"]{2}\s*\)\s*\+\s*['"]\s*[·:\]-]/
];

/* Hora de 24 en pantalla (hora-24, Juan, 5-dic-2026: «siempre formato de 12 horas»). Lo que pinta una hora va por
   SAHora (js/sa-hora.js), horaPantalla_/horaReloj_ (apps-script/horapantalla.js) o Comun.hora (Kindle). */
const HORA_24 = [
  /\bhour12\s*:\s*false\b/, /\bhourCycle\s*:\s*["']h2[34]["']/, /\.toLocaleTimeString\(/,
  /\.toLocale(?:Date)?String\([^)]*\bhour\s*:/, /\bfechaFmt\([^)]*\bhour\s*:/, /\bIntl\.DateTimeFormat\([^)]*\bhour\s*:/,
  /\.getHours\(\)\s*\)?\s*(?:\.slice\([^)]*\)\s*)?\+\s*["']:/, /\bformatDate\([^;]*["']H{1,2}:mm["']/, /\bos\.date\(\s*["']%H:%M["']/
];
/* Un enlace blob: puesto donde sale del navegador (blob-en-mensaje): mailto:, la hoja de compartir con url/text o un texto. */
const BLOB_EN_MENSAJE = [
  /mailto:[^\n]*(?:createObjectURL|blob:)/i,
  /\bshare\(\s*\{[^}]*\b(?:url|text)\s*:\s*[^,}]*(?:createObjectURL|blob:|\b\w*[Uu]rlBlob\b)/,
  /\b(?:body|cuerpo|texto|htmlBody)\s*[:=+]+[^;]*URL\.createObjectURL\(/
];
/* Un enlace a la raíz del Hub con una conversación armado a mano: "/?conv=", "../?conv=" o "https://…/?conv=" en una cadena. */
const CONV_RAIZ = /["'`](?:https?:\/\/[^"'`\s]*)?(?:\.\.)?\/\?conv=/;
/* Mapas en estilo clay (mapa-clay, Juan 7-dic-2026; Decisión 042): los colores de un mapa salen de var(--mapa-…); las
   variables se declaran solo en los bloques que escribe tools/mapa-generar.js desde ds/tokens/mapa.json. */
const MAPA_GENERADOS = ['ds/tokens/mapa.css', 'docs/plantillas/banco-mapa.html', 'alma/inicio.html', 'js/alma-tudia.js'];
/* Tema insignia: los grises que no pasan 4.5:1 como texto, y un fondo que cambia con su tinta escrita a mano (en la misma regla) */
/* push-sin-destino (Juan, 17-dic-2026; Decisión 089 (docs/decisiones/089-toda-notificacion-lleva-a-su-decision.md)): los argumentos de una llamada a pushA_ en una línea, separados en el nivel de arriba
   (ni los paréntesis, ni las llaves ni los textos parten). null si la llamada no cierra en la línea. */
function pushArgs(l) {
  const i = l.search(/\bpushA_\(/); if (i < 0) return null;
  const out = []; let nivel = 0, cita = '', cur = '';
  for (let k = l.indexOf('(', i) + 1; k < l.length; k++) {
    const ch = l[k];
    if (cita) { cur += ch; if (ch === cita && l[k - 1] !== '\\') cita = ''; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { cita = ch; cur += ch; continue; }
    if ('([{'.includes(ch)) nivel++;
    if (')]}'.includes(ch)) { if (!nivel) { out.push(cur.trim()); return out; } nivel--; }
    if (ch === ',' && !nivel) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  return null;
}
const PUSH_SIN_DESTINO = (l) => {
  if (/function pushA_/.test(l)) return false;
  const a = pushArgs(l); if (!a) return false;
  const url = a[3] || '', de = a[4] || '';
  return (!url || /^(['"`])\1$/.test(url)) && !/\b(conv|pend|noti|prueba|ver)\s*:/.test(de);
};
const TEMA_ARCHIVOS = (f) => /^(alma\/.*\.html|js\/.*\.js|[^/]+\.html|ds\/.*\.css|health\/.*\.html|anillo\/.*\.html)$/.test(f) && !/vendor\//.test(f);
const GRIS_ILEGIBLE = /(?<![-\w])color\s*:\s*(?:#8A8A8A|#8A847F|#8A8580|#8F8883|#938B8A|#A39B93|#999999|#999|#AAAAAA|#AAA)\b/i;
const FONDO_VARIABLE = /backdrop-filter\s*:\s*(?!none)|(?<![-\w])background(?:-image)?\s*:[^;}"]*(?:url\(|gradient\(|rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0?\.[0-5]\d*\s*\))/i;
const TINTA_LITERAL = /(?<![-\w])color\s*:\s*(?!var\(|inherit|currentcolor|transparent)(?:#[0-9a-f]{3,8}\b|rgba?\(|white\b|black\b)/i;
const COLOR_LITERAL = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|\b0x[0-9a-f]{6}\b|\b(?:beige|white|black|gray|grey|wheat|tan|linen)\b/i;
/* Un campo donde se escribe con letra de menos de 16 px, en su style o en su regla de CSS. En CSS cuenta solo si el campo es lo último
   del selector (en «.x input + label» la letra es del label); en HTML se lee la etiqueta entera, porque type puede ir después de style. */
function CAMPO_CHICO(x) {
  const chico = s => { const m = [...String(s).matchAll(/(?<![-\w])font(?:-size)?\s*:\s*(?:[^;}"']*?\s)?(\d+(?:\.\d+)?)px/g)].pop(); return !!m && +m[1] < 16; };   // manda la última
  const NO_ESCRIBE = /type\s*=\s*\\?["']?(?:checkbox|radio|range|button|submit|reset|file|hidden|color|image)\b/i;
  for (const m of x.matchAll(/<(?:input|textarea|select)\b(?:"[^"]*"|'[^']*'|[^>"'])*>?/gi)) {
    const st = /\sstyle\s*=\s*\\?(?:"([^"]*)"?|'([^']*)'?)/i.exec(m[0]);
    if (st && chico(st[1] || st[2]) && !NO_ESCRIBE.test(m[0])) return true;
  }
  for (const m of x.matchAll(/([^{}<>`]*)\{([^{}]*)/g)) {
    if (!chico(m[2])) continue;
    const ultimos = m[1].replace(/\([^()]*\)/g, p => p.replace(/[\s,>+~]/g, '_')).split(',').map(s => s.trim().replace(/\[[^\]]*\]/g, a => a.replace(/[\s>+~]/g, '')).split(/[\s>+~]+/).pop());
    if (ultimos.some(u => /^["']?(?:input|textarea|select)(?![-\w])/.test(u) && !/::/.test(u) && !NO_ESCRIBE.test(u))) return true;
  }
  return false;
}
/* Movimiento de los equipos de mejora continua (Juan, 14-dic-2026: «todas las animaciones de la isla y los menús en sintonía
   con el movimiento de Alma»): en los archivos de la isla, toda espera y toda transición pasa por el reloj de Alma
   (ms() → SANav.rocaMs, var(--i4-t), calc(… * var(--c4-r))); nada de milisegundos sueltos ni bucles propios. La lista
   crece cuando un equipo (playbooks/equipo-*.md) adopta un archivo que nadie más está cambiando. */
const MOV_EQUIPOS = ['js/alma-isla.js', 'js/alma-isla-reglas.js'];
function movSuelto(codigo) {
  if (/prefers-reduced-motion|!important/.test(codigo)) return false;   // «reducir movimiento» apaga, no anima
  if (/\b(?:setTimeout|setInterval|despues)\s*\(/.test(codigo) && /(?:\}|\(\s*[\w.]+)\s*,\s*\d{2,}(?:\.\d+)?\s*\)/.test(codigo)) return true;
  if (/\.animate\s*\(/.test(codigo) && /\bduration\s*:\s*\d/.test(codigo)) return true;
  if (/\brequestAnimationFrame\s*\(/.test(codigo)) return true;
  if (/\b(?:transition|animation)(?:-duration|-delay)?\s*:/.test(codigo)) {
    const sinReloj = codigo.replace(/calc\([^;"]*?var\(--[\w-]+[^;"]*?\)\s*\)/g, '');
    return /(?:^|[\s:,(])(?:\d*\.\d*[1-9]\d*|[1-9]\d*(?:\.\d+)?)m?s\b/.test(sinReloj);
  }
  return false;
}
const PANTALLA_HORA = (f) => (/^(js|alma|health|anillo|kindle)\/.+\.(js|jsx|html|lua)$|^[^/]+\.html$/.test(f) && !/vendor\//.test(f) && f !== 'js/sa-hora.js')
  || /^apps-script\/(kindle\w*|vidahoy|tudia)\.js$/.test(f);

/* La parte de comentario de una línea de código (lo que sigue a //, /*, *, # o <!--). URLs («https://») no cuentan. */
function comentario(linea, archivo) {
  const t = linea.trim();
  if (/\.lua$/.test(archivo)) { const i = linea.indexOf('--'); return i < 0 ? '' : linea.slice(i); }
  if (/^(\*|\/\*|\/\/|<!--)/.test(t)) return t;
  if (/\.(ya?ml|sh)$/.test(archivo) && /^#/.test(t)) return t;
  const m = linea.match(/(?:^|[^:\\"'])\/\/(.*)$|\/\*(.*)$|<!--(.*)$/);
  return m ? (m[1] || m[2] || m[3] || '') : '';
}
const ficticio = (ocho) => /(\d)\1{3}/.test(ocho);   // 5555 0101, 2222 0000: números de mentira de las pruebas
const NUMEROS_PUBLICOS = ['31280966'];   // la línea de Alma (WhatsApp y llamadas): es del negocio y sale en los anuncios
const CORREO_FALSO = /^(tu|dueno|due[nñ]o|otra|otro|juan|ana|ejemplo|prueba|test|nadie|alguien|correo|usuario|x|a)$/i;

/* ── Las reglas sobre líneas agregadas: { id, aplica(archivo), mira(linea, previa, archivo) → true si falla, mensaje } ── */
/* Opción borrada (Juan, 18-dic-2026): frases que nombran lo que se quitó de un prompt. */
const OPCION_BORRADA = /\bya no (usamos|se usan?|uses|se manda)\b|\bdejamos de usar\b|\bno longer used\b|\breplaces? (the )?earlier\b|\breemplaza (a )?(lo|la|el)\b.{0,20}\banterior\b|\bel viejo [`«]/i;
/* La regla que lo prohíbe puede citarlo, solo así: «nunca «ya no usamos X»». */
const OPCION_CITADA = /\bnunca\s+«[^»]*»(\s+ni\s+«[^»]*»)*/gi;

/* La letra de Alma (Juan, 31-dic-2026; Decisión 266 (docs/decisiones/266-la-letra-de-alma.md)): Valky y Cormorant son de Spacio AM. */
const LETRA_ARCHIVOS = (f) => /^(?:alma|health|sala|anillo)\/.*\.html$|^js\/(?!hub-|sa-tutoriales|sa-registro-pdf|vendor\/)[\w-]+\.js$|^ds\/(?:publico|reporte-vivo)\.css$|^docs\/plantillas\/banco-[\w-]+\.html$|^apps-script\/(?:perfiloficio|creator)\.js$/.test(f);
const ROTULO_FUERA = /^anillo\/|^js\/(?:support|sa-novedades|sa-compositor)\.js$/;   // no cargan la letra o también son del Hub
const LETRA_AJENA = /\bValky\b|\bCormorant\b|--font-serif\b|\bIowan Old Style\b|\bfont(?:-family)?\s*[:=][^;}]*\b(?:Georgia|Times New Roman)\b/;

const REGLAS = [
  { id: 'llave', regla: 'Ninguna llave ni token en el repo (es público)',
    aplica: (f) => f !== YO,
    mira: (l) => LLAVES.some((r) => r.test(l)),
    mensaje: 'Esto parece una llave o un token. Bórralo del cambio y guárdalo en Ajustes → Llaves, en las Propiedades del script o en los secretos de GitHub; en el código léelo de ahí (PropertiesService, secrets). Si ya se subió a GitHub, cámbialo: el repo es público. En las pruebas usa un valor que diga «prueba».' },
  { id: 'llave-de-respaldo', regla: 'Ninguna llave con valor de respaldo escrito en el código (getProperty(…) || \'…\')',
    aplica: (f) => CODIGO.test(f) && !/^\.github\//.test(f),
    mira: (l) => RESPALDO.some((r) => r.test(l)),
    mensaje: 'Una llave no lleva valor de respaldo escrito: el repo es público y ese texto queda a la vista de todos. Léela con llave_(\'NOMBRE\') (apps-script/llaves.js): si falta devuelve \'\' y lo anota en el registro; quien la usa se cierra (no entra, no manda). Agrégala a LLAVES_PERMITIDAS_ para que Juan la guarde en Ajustes → Llaves. Si ya se subió un valor, hay que cambiarlo.' },
  { id: 'dato-personal', regla: 'Nada de teléfonos, correos personales ni DPI reales en el repo público',
    aplica: (f) => f !== YO,
    mira: (l) => {
      for (const m of l.matchAll(/(?<![\w])\+?\(?502\)?[\s.-]?([2-7]\d{3})[\s.-]?(\d{4})(?!\d)/g)) if (!ficticio(m[1] + m[2]) && NUMEROS_PUBLICOS.indexOf(m[1] + m[2]) < 0) return true;
      for (const m of l.matchAll(/\b([A-Za-z0-9._%+-]+)@(gmail|hotmail|yahoo|outlook|icloud|live)\.[a-z.]+/gi)) if (!CORREO_FALSO.test(m[1])) return true;
      for (const m of l.matchAll(/\b(\d{4})\s(\d{5})\s(\d{4})\b/g)) if (!ficticio(m[1] + m[2] + m[3])) return true;   // DPI
      return false;
    },
    mensaje: 'El repo es público: aquí no van teléfonos, correos personales ni DPI de personas reales. En pruebas y ejemplos usa datos de mentira (+502 5555 01xx, ana@prueba.test); los reales viven en las hojas, en Mi o en las Propiedades del script y el código los lee de ahí.' },
  { id: 'comentario-excusa', regla: 'Ningún comentario que justifique un parche («hack», «por ahora», «TODO», «la solución real sería…»)',
    aplica: (f) => CODIGO.test(f) && f !== YO,
    mira: (l, p, f) => { const c = comentario(l, f); return EXCUSA.test(c) || PENDIENTE.test(c); },
    mensaje: 'Este comentario justifica un parche y el siguiente agente lo lee como permiso para repetirlo. Arregla la causa. Si de verdad hay una razón, escríbela como un hecho (qué pasa y por qué se hace así), sin «hack», «por ahora», «de momento» ni «TODO»; lo que falta por hacer va a un issue, no a un comentario. Si es una decisión que otro agente podría deshacer, escríbela en docs/decisiones/ y deja aquí la línea «Decisión NNN (docs/decisiones/NNN-….md)». No borres el comentario que explica un rodeo: reescríbelo.' },
  { id: 'codigo-tras-comentario', regla: 'Nada de código después de un // en la misma línea: el comentario se lo traga (18-dic-2026, #1921: un setAttribute de aria-label quedó dentro de un comentario)',
    aplica: (f) => /\.(js|mjs|html)$/.test(f) && !/vendor\//.test(f) && f !== YO,
    mira: (l, p, f) => { const m = l.match(/(?:^|[^:\\"'])\/\/(.*)$/); if (!m) return false; const q = m[1].match(/(?:^|[\s;])([A-Za-z_$][\w$]*(?:\.[\w$]+)+)\s*\([^()]*(?:\([^()]*\)[^()]*)*\)\s*;/); return !!q && !/\.(js|gs|html|md|json|swift|py|ya?ml|css)$/.test(q[1]); },
    mensaje: 'Esta línea tiene código después de un comentario «//»: no corre. Pon el comentario al final de la línea (después del último «;») o el código en su propia línea.' },
  { id: 'settimeout-parpadeo', regla: 'Un parpadeo o una carrera no se tapa con setTimeout',
    aplica: (f) => /\.(js|mjs|html)$/.test(f) && !/^(apps-script|\.github)\//.test(f) && !/vendor\//.test(f),
    mira: (l, p, f) => /\bsetTimeout\s*\(/.test(l) && (PARPADEO.test(comentario(l, f)) || PARPADEO.test(comentario(p || '', f))),
    mensaje: 'No escondas un parpadeo, un salto o una carrera esperando unos milisegundos con setTimeout: falla en el teléfono lento. Pinta cuando los datos ya están (esqueleto con la forma de lo que viene, ds/velocidad.md), espera el evento real (load, transitionend, la promesa) o mide dentro de requestAnimationFrame.' },
  { id: 'glosario', regla: 'Los textos de la app usan las palabras del glosario, nunca su columna «Evitar»',
    aplica: (f) => /\.html$/.test(f) && !/^(ds|pruebas|tools)\//.test(f) && f !== 'privacidad.html',
    mira: (l) => {
      const visible = [...l.matchAll(/>([^<>{}]{2,})</g)].map((m) => m[1])
        .concat([...l.matchAll(/\b(?:placeholder|aria-label|title|alt)="([^"]+)"/g)].map((m) => m[1])).join(' | ');
      return !!visible && GLOSARIO_EVITAR.some((t) => new RegExp('(^|[^\\wáéíóúñ-])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\wáéíóúñ-])', 'i').test(visible));
    },
    mensaje: 'Este texto usa una palabra de la columna «Evitar» de docs/GLOSARIO.md. Cámbiala por la palabra del glosario (p. ej. «la roca», no «burbuja»; «La lista», no «inbox»); si el concepto es nuevo, agrégalo al glosario en este mismo PR.' },
  { id: 'centro-de-mando', regla: 'El lugar de lo que decides, pruebas y lees se llama «Centro de mando», no «Pendientes» (Juan, 7-dic-2026)',
    aplica: (f) => /^(js\/.*\.js|alma\/.*\.(html|json)|[^/]+\.html|apps-script\/.*\.js|playbooks\/.*\.(md|json)|ds\/ui\/.*\.json)$/.test(f) && !/vendor\//.test(f),
    mira: (l, p, f) => { const c = /\.json$/.test(f) ? '' : comentario(l, f); const codigo = c ? l.replace(c, '') : l;
      return /(?:^|[^\wáéíóúñ])(?:[Ee]n|[Aa]l?|[Dd]el?|[Dd]esde|[Aa]bre|[Aa]brir|[Vv]er en)\s+Pendientes\b|aria-label="Pendientes"|>Pendientes</.test(codigo); },
    mensaje: 'Ese lugar ahora se llama «Centro de mando» (Juan, 7-dic-2026): «en el Centro de mando», «al Centro de mando», «abre el Centro de mando». «Un pendiente» (la cosa por hacer) sigue igual; los nombres internos (pend, pendientes, cfg.pendientes) no cambian. Alma entiende también «pendientes» y «centro de control» (instantaneas.js, tarjetaturno.js).' },
  { id: 'personaje-de-cine', regla: 'Ningún nombre de personaje ni película en la roca, las páginas, la app ni sus specs (derechos de autor y marcas)',
    aplica: (f) => /^(js\/|alma\/|ds\/|docs\/specs\/|docs\/GLOSARIO\.md$|[^/]+\.html$)|\.swift$/.test(f) && !/vendor\//.test(f),
    mira: (l) => PERSONAJE.test(l),
    mensaje: 'Usa el nombre neutro del movimiento (Flotar, Revoloteo, Carril, Oruga, Globo, Zancada, Correteo; invitados del mes: Brinco, Chatarra, Esquive, Gigante; de temporada: Noel, Duende, Gruñón) o describe cómo se mueve. Nada de nombres, clips, sonidos ni dibujos de personajes o películas: la inspiración se anota solo en la cartera privada de Juan (docs/specs/microproyectos.md, 8 bis).' },
  { id: 'eres-alma-a-mano', regla: 'Nadie escribe a mano «Eres Alma, …»: la identidad sale de la fuente única',
    aplica: (f) => /^apps-script\/.*\.js$/.test(f) && f !== 'apps-script/almafuente.js',
    mira: (l) => /Eres Alma\b/.test(l),
    mensaje: 'No escribas la identidad de Alma a mano: usa almaPrompt_(canal, audiencia) o almaIdentidad_() (fuente única: playbooks/alma.json). Así un cambio de cómo es Alma llega a todos los canales.' },
  { id: 'modismo', regla: 'Alma no dice «dale» ni «ahorita» (Juan lo corrigió; «va» ya tiene su revisión)',
    aplica: (f) => /^(apps-script\/.*\.js|playbooks\/.*\.(md|json))$/.test(f) && f !== 'apps-script/almafuente.js',
    mira: (l) => /(['"«]\s*(Dale|Ahorita)\b)/.test(l),
    mensaje: 'Alma no dice «dale» ni «ahorita»: usa «Listo», «Claro» o «Perfecto» (ESTANDARES.md, «Alma habla como persona»).' },
  { id: 'opciones-a-mano', regla: 'Nadie vuelve a leer [[opciones]] ni viñetas de opciones fuera de apps-script/ui.js (un solo conversor, #1113)',
    aplica: (f) => CODIGO.test(f) && !/^(apps-script\/ui\.js|js\/sa-ui\.js|js\/sa-chat\.js|\.github\/)/.test(f) && f !== YO,
    mira: (l, p, f) => { const c = comentario(l, f); const codigo = c ? l.replace(c, '') : l;
      return /\\\[\\\[\s*(?:\\s\*)?opciones/.test(codigo) || /\bSAChat\.opciones\(/.test(codigo) || /\(\?:\[•\\-\*–\]\|\\d\{1,2\}\[\.\)\]\)/.test(codigo); },
    mensaje: 'Las opciones se leen una sola vez, en el Hub: uiDeTexto_ (apps-script/ui.js) las vuelve una superficie A2UI que se guarda con el mensaje (columna «ui»). Para pintarlas usa SAUi.pintar(superficie) (js/sa-ui.js); para saber qué eligió alguien, la action que llega a uiAccion_; para la voz, uiAVoz_/uiDeVoz_; para WhatsApp, uiAWhatsApp_. Si de verdad necesitas el texto, llama chatOpciones_ (ui.js), nunca otro lector.' },
  { id: 'tema-pregunta', regla: 'Alma nunca pregunta a qué tema va un mensaje («¿Esto es para A o para B?»): lo elige temaElegir_ (Juan, 28-nov-2026)',
    aplica: (f) => /^(apps-script\/.*\.js|playbooks\/.*\.(md|json))$/.test(f),
    mira: (l, p, f) => { const c = comentario(l, f); const codigo = c ? l.replace(c, '') : l; return /['"`]\s*¿Esto es para\b/.test(codigo) || /\b(temaPregunta_|temaPreguntaSalida_|TEMA_CANALES_PREGUNTA_|temaSePuedePreguntar_|temaDudaResolver_)\b/.test(codigo); },
    mensaje: 'No vuelvas a preguntar a qué tema va un mensaje: Juan lo pidió el 28-nov-2026 («en lugar de autoclasificar está constantemente preguntando»). Agrega la señal que falta a temaElegir_ (apps-script/temas.js): un código de reserva, un apartamento, una persona o un número; sin señal, un pedido es un tema nuevo. Si eligió mal, «es un tema nuevo» lo corrige (temaNuevoAparte_) y el apartamento se corrige solo (temaAptoCorregir_).' },
  { id: 'fondo-un-lugar', regla: 'El fondo de Alma lo decide solo js/alma-fondo.js: al abrir, el fondo base; las fotos de atardecer solo en la puesta de sol (Juan, 4-dic-2026)',
    aplica: (f) => /^(alma\/.*\.html|js\/.*\.js|index\.html)$/.test(f) && f !== 'js/alma-fondo.js',
    mira: (l, p, f) => { const c = comentario(l, f); const codigo = c ? l.replace(c, '') : l; return /atardecer-["'`]\s*\+|atardecer-[ab]\.jpg/.test(codigo); },
    mensaje: 'No elijas la foto del fondo en cada página: al abrir va siempre atardecer-difuso.jpg (el fondo base) y js/alma-fondo.js pasa despacio al fondo del momento (la puesta de sol con atardecer-a o -b, y el clima cuando Juan elija). Carga ../js/alma-fondo.js. El halo no sigue al fondo: cambia solo con la conversación.' },
  { id: 'halo-no-fondo', regla: 'El halo de la roca sigue las emociones que Alma narra (gestos), los avisos y el agente con el que hablas; nunca el fondo, la hora ni el clima (Juan, 4-dic-2026)',
    aplica: (f) => f === 'js/alma-fondo.js' || /clima/i.test(f),
    mira: (l, p, f) => { const c = comentario(l, f); const codigo = c ? l.replace(c, '') : l; return /--san-halo|SANav\.halo|SANav\.rocaAviso|data-voz-agente|\bhalo\s*[:=(]/i.test(codigo); },
    mensaje: 'El fondo y el clima no tocan el halo. El halo cambia solo con lo que Alma va diciendo (los gestos: rocaGesto en js/sa-nav.js), con los avisos (SANav.rocaAviso) y con el agente con el que se habla (data-voz-agente en js/alma-voz.js). Aquí cambia solo el fondo.' },
  { id: 'hora-cruda', regla: 'Ninguna hora UTC cruda en un texto para el modelo: sale de horaParaAlma_ con su zona (4-dic-2026, Modo calle dijo «5:50 p.m.» por las 11:50 de Guatemala)',
    aplica: (f) => /^apps-script\/.*\.js$/.test(f) && f !== 'apps-script/horaalma.js',
    mira: (l, p, f) => { const c = comentario(l, f); const codigo = c ? l.replace(c, '') : l; return HORA_CRUDA.some((r) => r.test(codigo)); },
    mensaje: 'Las horas de Hospitable, de la bandeja y de las hojas están en UTC: recortadas («2026-12-04 17:50») o crudas («…T17:50:00Z») el modelo las lee como hora local y le dice a Juan una hora equivocada. Usa horaParaAlma_(valor) (apps-script/horaalma.js): devuelve «vie 4 dic, 11:50 a.m. hora de Guatemala»; si conoces otra zona, pásala como segundo argumento. Para comparar horas usa Date.parse, no el texto.' },
  { id: 'hora-24', regla: 'Toda hora que se ve va en 12 horas («5:30 p. m.»; los relojes «05:30» con la palabra del momento): Juan, 5-dic-2026',
    aplica: PANTALLA_HORA,
    mira: (l, p, f) => { const c = comentario(l, f); if (/hora interna/.test(c)) return false; const codigo = c ? l.replace(c, '') : l; return HORA_24.some((r) => r.test(codigo)); },
    mensaje: 'En pantalla las horas van en 12 horas. En una página usa SAHora.texto(fecha, zona) («5:30 p. m.»), SAHora.reloj(fecha, zona) para un reloj de paletas («05:30» y su palabra del momento) o SAHora.deTexto(«17:30») para una hora que llega escrita (js/sa-hora.js, cargado en <head>); para la lógica (comparar horas, fases del día) SAHora.partes(fecha, zona).h. En Apps Script lo que se ve sale de horaPantalla_(fecha, zona), horaPantallaHm_(h, m), horaReloj_(h, m) y horaMomento_(h) (apps-script/horapantalla.js); en el Kindle, Comun.hora(). Si la hora es un dato que nunca se ve (ordenar, un encabezado para el Worker), pon al final de la línea el comentario «hora interna: …».' },
  { id: 'conv-enlace', regla: 'El enlace a una conversación sale solo de SANav.convUrl (js/sa-nav.js): en el teléfono y la app va a la vista liviana (Juan, 6-dic-2026)',
    aplica: (f) => /^(js|alma|health|anillo)\/.+\.(js|html)$|^[^/]+\.html$/.test(f) && !/vendor\//.test(f),
    mira: (l, p, f) => CONV_RAIZ.test(l) && !(f === 'js/sa-nav.js' && /^\s*return HUB \+ "\/\?conv="/.test(l)),
    mensaje: 'No armes «/?conv=» a mano: usa SANav.convUrl(id) (o SANav.convUrl(id, { raiz: true, esfera }) para el Chat con Alma). En el teléfono o la app lleva a la vista liviana (alma/inicio.html?conv=<id>); la raíz del Hub con una conversación hace que iOS mate la página una y otra vez («A problem repeatedly occurred»).' },
  { id: 'fecha-render', regla: 'En el render del Hub las fechas salen de this.fechaFmt, no de toLocale…String con opciones',
    aplica: (f) => f === 'index.html',
    mira: (l) => /\.toLocale(Date|Time)?String\(\s*["'][a-z]{2}-[A-Z]{2}["']\s*,\s*\{/.test(l),
    mensaje: 'En index.html usa this.fechaFmt(idioma, opciones)(fecha) (o self.fechaFmt): reutiliza el formateador. Cada toLocaleDateString/TimeString con opciones arma uno nuevo y con 150 conversaciones el iPhone se traba segundos.' },
  { id: 'mapa-clay', regla: 'Todo mapa del Hub va en el estilo clay: sus colores salen solo de var(--mapa-…) (Juan, 7-dic-2026; Decisión 042)',
    aplica: (f) => /^(alma\/.*\.html|js\/.*\.js|[^/]+\.html|docs\/plantillas\/.*\.html|ds\/.*\.css)$/.test(f) && !/vendor\//.test(f),
    mira: (l, p, f) => {
      const c = comentario(l, f); const codigo = c ? l.replace(c, '') : l;
      if (/--mapa-[\w-]+\s*:/.test(codigo)) return MAPA_GENERADOS.indexOf(f) < 0;
      if (f === 'js/sa-nav.js' && /^\s*var ROCA = \{/.test(codigo)) return false;   // el bloque que escribe tools/roca-generar.js (su «minimapa» es un tamaño de la roca, no un mapa)
      const resto = codigo.replace(/var\(\s*--mapa-[\w-]+\s*\)/g, '');   // lo que ya usa los tokens no cuenta
      if (!/mapa(?!s)/i.test(resto)) return false;                        // «Mapas» (los mapas de procesos) es otra cosa
      return COLOR_LITERAL.test(resto.replace(/rgba\(\s*(?:0\s*,\s*0\s*,\s*0|255\s*,\s*255\s*,\s*255)\s*,[^)]*\)/g, ''));   // sombra y brillo, sí
    },
    mensaje: 'Un mapa no lleva colores escritos a mano: la ciudad, la calle, las líneas, tu ruta y tu medio van con var(--mapa-base), var(--mapa-calle), var(--mapa-linea), var(--mapa-ruta), var(--mapa-tu) y var(--mapa-alma); un mapa de Google incrustado, con filter: var(--mapa-filtro-google). Las variables vienen de ds/tokens/mapa.json: en una página nueva pega el bloque MAPA (marcas «MAPA: GENERADO» y «fin MAPA»), agrégala a BLOQUES en tools/mapa-generar.js y corre node tools/mapa-generar.js. Para un banco de prueba, parte de docs/plantillas/banco-mapa.html.' },
  { id: 'movimiento-equipos', regla: 'Toda animación nueva de la isla pasa por las piezas únicas de Physics and Motion: el reloj de Alma, sin milisegundos sueltos ni bucles propios (Juan, 14-dic-2026)',
    aplica: (f) => MOV_EQUIPOS.indexOf(f) >= 0,
    mira: (l, p, f) => { const c = comentario(l, f); return movSuelto(c ? l.replace(c, '') : l); },
    mensaje: 'Los tiempos de la isla salen del reloj de Alma: una espera es despues(fn, ms(300)) (ms() pasa por SANav.rocaMs); una transición CSS usa var(--i4-t) o calc(1.2s * var(--c4-r)); un efecto de carácter reutiliza las animaciones c4-* o se lo pides a Physics and Motion (playbooks/physics-motion.md: rocaRitmo, CAE/MATERIAL, rocaBrillo, rocaHalo). Nada de requestAnimationFrame propio ni element.animate con duración fija. Así la isla y los menús se mueven en sintonía con el movimiento de Alma y con el invitado del mes.' },
  { id: 'actividad-una-entrada', regla: 'Las Actividades en vivo (la isla con la app cerrada) se piden solo por AlmaActividad (js/alma-actividad.js): nunca una sugerencia ni un anuncio (Juan, 14-dic-2026; Apple, App Review 4.5.3)',
    aplica: (f) => /^(js|alma|health|anillo)\/.+\.(js|html)$|^[^/]+\.html$/.test(f) && f !== 'js/alma-actividad.js' && !/vendor\//.test(f),
    mira: (l, p, f) => { const c = comentario(l, f); return /\baccion\s*:\s*["']actividad["']/.test(c ? l.replace(c, '') : l); },
    mensaje: 'No le mandes a la app { accion: "actividad" } a mano: usa AlmaActividad.poner(tipo, datos), AlmaActividad.quitar(tipo) o AlmaActividad.estado() (js/alma-actividad.js, carga su <script> en la página). Ahí están los únicos tipos que una página puede poner (musica, jam, moment, limpieza), la ruta del toque (/alma/…) y que lo mismo no se repita antes de 4 s. Una sugerencia («¿Pongo música?») nunca es Actividad en vivo: va como aviso dentro de la app.' },
  /* Tema insignia (Juan, 15-dic-2026: el título y sus líneas en blanco sobre el gris claro con un halo oscuro «casi no se
     leen»; avisos negros con texto negro). Lo que se ve en la pantalla lo mide .github/contraste.js en un navegador; aquí,
     lo que se puede ver en la línea misma. */
  { id: 'gris-ilegible', regla: 'Ningún texto en los grises que no pasan 4.5:1 (#8A8A8A, #8A847F, #8A8580, #8F8883, #938B8A…): Tema insignia (Juan, 15-dic-2026)',
    aplica: (f) => TEMA_ARCHIVOS(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return !/::?placeholder/.test(x) && GRIS_ILEGIBLE.test(x); },
    mensaje: 'Ese gris da 3.3 a 3.6:1 como texto. Sobre una superficie fija usa var(--fg-muted) (graphite #6F6867, 5.2:1) o var(--sa-sobre-claro-suave) (#5E5857, 6.7:1); sobre un fondo que cambia, var(--sa-tinta-suave) con SATinta.aplicar(el) (js/sa-nav.js). El earth (#938B8A) solo en texto de 18 px o más, o decorativo (ds/readme.md).' },
  { id: 'tinta-fija-fondo-variable', regla: 'Un texto sobre un fondo que cambia (vidrio, velo, foto, degradado) no lleva su color escrito a mano: Tema insignia (Juan, 15-dic-2026)',
    aplica: (f) => TEMA_ARCHIVOS(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return FONDO_VARIABLE.test(x) && TINTA_LITERAL.test(x); },
    mensaje: 'El color de un texto sobre vidrio, velo, foto o degradado depende de lo que hay detrás: no lo escribas a mano. Llama SATinta.aplicar(el, { zona }) (js/sa-nav.js) y usa color: var(--sa-tinta) / var(--sa-tinta-suave) y background: var(--sa-velo); si el fondo de verdad es fijo, ponlo sólido y usa la pareja var(--sa-sobre-claro) o var(--sa-sobre-oscuro); un aviso, la clase .sa-aviso. Lo mide .github/contraste.js.' },
  /* Todos nuestros QR llevan arte (Juan, 16-dic-2026; Decisión 066): un QR nuestro solo lo dibujan SAQR.dibujar (web) y
     kbQr_ (Kindle), que lo dejan leído. Ni librerías ni servicios de QR, ni la matriz pintada a mano. */
  { id: 'qr-sin-arte', regla: 'Todos nuestros QR llevan arte y salen leídos: solo SAQR.dibujar (js/sa-qr.js) y kbQr_ (Kindle) dibujan un QR nuestro (Juan, 16-dic-2026; Decisión 066)',
    aplica: (f) => /\.(html|js|gs|mjs|swift)$/.test(f) && !/^(\.github|docs|specs|kits|pruebas|traslado|node_modules)\//.test(f) && !/vendor\//.test(f) && QR_PROPIOS.indexOf(f) < 0,
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return QR_AJENO.test(x) || QR_A_MANO.test(x); },
    mensaje: 'Un QR nuestro no se dibuja con una librería (qrcodejs, qrcode, qrious, kjua…), ni con un servicio (api.qrserver.com, chart?cht=qr), ni pintando la matriz a mano. En una página: carga js/sa-qr.js y llama SAQR.dibujar(elemento, texto, { lado: 280 }): elige una obra de dominio público distinta cada vez, lee lo que pintó y pone el crédito debajo. En el Kindle: kbQr_(L, kqrMatriz_(texto), cx, cy, lado) (apps-script/kindlebienvenida.js). Un código que NO es nuestro (un boleto, un pase de abordar, una tarjeta) no se vuelve a dibujar: se muestra su imagen exacta.' },
  { id: 'push-sin-destino', regla: 'Toda notificación lleva a su contexto: nadie llama a pushA_ sin url ni destino (Juan, 17-dic-2026: «me abre la aplicación pero no me muestra nada»)',
    aplica: (f) => /^apps-script\/.+\.js$/.test(f),
    mira: (l) => PUSH_SIN_DESTINO(l),
    mensaje: 'Pásale a pushA_ a dónde lleva al tocarla: en su quinto argumento { conv } (la conversación), { pend } (la tarjeta de su decisión en el Centro de mando), { noti } (su renglón en Notificaciones), { prueba } o, si es un resumen, { ver: \'pend\' } o { ver: \'noti\' }; o una url https en el cuarto. El destino lo arma pushDestino_ (apps-script/pushdestino.js) y la página lo abre con SADestino (js/sa-destino.js).' },
  { id: 'mensaje-sin-contexto', regla: 'Todo mensaje de Alma lleva su contexto: qué pasó, por qué te llega y las opciones (Juan, 17-dic-2026; Decisión 090 (docs/decisiones/090-el-mensaje-de-alma-con-su-contexto.md))',
    aplica: (f) => /^apps-script\/.+\.js$/.test(f),
    mira: (l) => /\bvozAvisoPoner_\(/.test(l) && !/function vozAvisoPoner_/.test(l) && !/\b(contexto|datos)\s*:/.test(l),
    mensaje: 'Un aviso nuevo pasa su contexto en el cuarto argumento de vozAvisoPoner_: { contexto: { pasaba: \'qué pasó y por qué\', porque: \'por qué te llega a ti\', opciones: [{ texto, recomendada: true }, …], necesito } } o, si solo informa, { datos: [\'renglón\', …] }. La ventanita del mensaje (js/sa-destino.js) lo muestra antes de las opciones; lo arma mensajeContexto_ (apps-script/mensajes.js). En la pantalla bloqueada nada de esto: el contexto completo va dentro de la app.' },
  { id: 'decision-sin-contexto', regla: 'Toda tarjeta que pide una decisión lleva qué pasó, el problema, qué necesito, las opciones y UNA recomendada con su porqué (Juan, 17-dic-2026; Decisión 091 (docs/decisiones/091-la-decision-con-su-recomendada.md))',
    aplica: (f) => /^apps-script\/.+\.js$/.test(f),
    mira: (l) => /\bpendCrear_\(/.test(l) && !/function pendCrear_/.test(l) && /tipo:\s*'atencion'/.test(l) && !/\bcontexto\s*:/.test(l),
    mensaje: 'Pásale a pendCrear_ el contexto de la decisión: { contexto: { pasaba, problema, necesito, opciones: [...], recomendada: { texto, porque } } } (la recomendada es una de las opciones). Lo valida decisionContexto_ (apps-script/mensajes.js): si falta algo, la tarjeta no se crea. La tarjeta y su mensaje lo muestran igual.' },
  { id: 'promesa-conteo', regla: 'A Juan le llega UNA promesa por mensaje, la más urgente y con su decisión, nunca un conteo («Hay 16 cosas que le prometimos…») (Juan, 17-dic-2026; Decisión 094 (docs/decisiones/094-una-promesa-por-mensaje.md))',
    aplica: (f) => /^apps-script\/.+\.js$/.test(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return PROMESA_CONTEO_AVISO.test(x) || (ENVIO_A_JUAN.test(x) && PROMESA_CONTEO.some((r) => r.test(x))); },
    mensaje: 'No le mandes a Juan cuántas promesas hay: la siguiente la pone promUnaSiguiente_ (apps-script/promesauna.js), una sola, la más urgente, con qué le prometimos, cuándo, de quién era, por qué sigue viva y A · B · C. El aviso «promesa_vencida» lleva { huesped, propiedad, que, cuando, hace, porque, quedan } y se niega con n. «Quedan N» va solo en la cabecera.' },
  { id: 'promesa-sin-contexto-completo', regla: 'La decisión de una promesa trae lo que pidió el huésped, lo que le prometimos, la regla que aplica, si es viable y lo que siempre debe traer su tipo (Juan, 17-dic-2026; Decisión 095 (docs/decisiones/095-el-contexto-que-aprende.md))',
    aplica: (f) => /^apps-script\/.+\.js$/.test(f) && f !== 'apps-script/contextoaprende.js',
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return /\b(decisionContexto_\(\s*|contexto\s*:\s*)prom\w*Contexto_\(/.test(x) && !/promContextoCompleto_\(/.test(x); },
    mensaje: 'Envuelve el contexto de la promesa con promContextoCompleto_(base, { f, conv, propiedad, ahora }) (apps-script/contextoaprende.js): agrega lo que pidió (con el fragmento exacto), lo que prometimos, la regla citada, ¿es viable? con los números y la revisión contra «Lo que siempre debe traer». Sin eso decisionContexto_ y pendCrear_ se niegan.' },
  { id: 'cierre-a-mano', regla: 'Nadie le pide a Juan cerrar, pausar ni archivar proyectos a mano: Alma los cierra sola cada hora (Juan, 17-dic-2026; Decisión 074)',
    aplica: (f) => /\.(js|html|md|json)$/.test(f) && /^(apps-script|js|alma|playbooks)\//.test(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return CIERRE_A_MANO.test(x) && !/\b(nunca|nadie|no le pidas)\b/i.test(x); },
    mensaje: 'El cierre de proyectos es automático (apps-script/registrocierre.js, regCierreAuto_ en la Rutina de cada hora): no le pidas a Juan «di cierra o pausa a uno viejo» ni que archive a mano. Si algo no se cierra solo y debería, agrega su señal en regCierreMotivo_ (con su caso en .github/cierre-proyectos.js); si se cerró mal, Juan toca «Reabrir» en el aviso.' },
  { id: 'aviso-video-visto', regla: 'A Juan no le llega «Ya vi el video» como notificación: el resumen es de quien pidió el video (Juan, 18-dic-2026: «No me mandes ese tipo de notificaciones»)',
    aplica: (f) => /^(apps-script|js|alma)\/.+\.(js|html)$/.test(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return /['"`]video_visto['"`]/.test(x) && !/AVISO_TIPOS_FUERA_\s*=/.test(x); },
    mensaje: 'No pongas un aviso «video_visto»: vozAvisoPoner_ lo niega (AVISO_TIPOS_FUERA_, apps-script/voz.js). Si lo pidió una sesión de Claude, ella lee el resumen con ver_video_estado; si lo pidió Juan desde Alma, va en esa conversación (vvContar_, apps-script/vervideo.js, con opGuardar_ al hilo de Claudio). Solo «video_fallo» avisa, y solo si el pedido vino de Juan.' },
  { id: 'isla-solo-pide', regla: 'La isla solo muestra lo que pide algo a Juan (con sus respuestas rápidas) o el avance de una solicitud en su línea de tiempo; nunca un aviso de «quedó pedido», «en proceso» o «cambio listo» ni un «Entendido» solo (Juan, 18-dic-2026; Decisión 117 (docs/decisiones/117-la-isla-solo-pide-o-muestra-el-avance.md))',
    aplica: (f) => /^(apps-script|js|alma)\/.+\.(js|html)$/.test(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l;
      if (/^js\/(sa-destino|alma-isla|alma-isla-reglas|progreso-isla)\.js$/.test(f) && /["'`]Entendido["'`]/.test(x)) return true;
      return ENVIO_A_JUAN.test(x) && AVISO_AVANCE.test(x); },
    mensaje: 'A la isla solo llega lo que pide algo: una decisión con sus opciones o un tipo de MENSAJE_ACCION_ con sus respuestas rápidas (apps-script/mensajes.js, mensajeIsla_). El avance de una solicitud no es un aviso: va en su línea de tiempo (apps-script/progreso.js) y la isla la muestra sola (progresoAuto_). Si tu aviso es un avance, ponle un tipo de MENSAJE_PROGRESO_; si solo se lee, uno de MENSAJE_SOLO_LEER_. Nada de «Entendido» solo en la isla: lo que no pide nada va a Notificaciones.' },
  { id: 'blob-en-mensaje', regla: 'Un enlace blob: nunca sale en un correo, un mensaje ni la hoja de compartir: se manda el ARCHIVO (18-dic-2026: a una recepción le llegó un correo con solo «blob:https://hub.spacioam.com/…»)',
    aplica: (f) => /\.(js|html|gs)$/.test(f) && !/^(\.github|docs|specs|kits|pruebas|node_modules)\//.test(f) && !/vendor\//.test(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return BLOB_EN_MENSAJE.some((r) => r.test(x)); },
    mensaje: 'Un enlace blob: (URL.createObjectURL) solo vive dentro del navegador que lo creó: en un correo, un WhatsApp o «Compartir» no abre nada. Para que la persona mande el PDF, compártelo como archivo: navigator.share({ files: [new File([blob], nombre, { type: \'application/pdf\' })] }) (como SARegistroPDF en js/sa-registro-pdf.js, con su botón si el toque ya pasó). Si lo manda Alma, que lo adjunte el servidor (GmailApp con attachments, o el documento por WhatsApp como recepcionEnviar_ en apps-script/recepcion.js).' },
  { id: 'campo-16px', regla: 'Todo campo de texto va en 16 px o más (22-dic-2026, auditoría de los hallazgos del Consejo: #1935, #2044)',
    aplica: (f) => TEMA_ARCHIVOS(f) && !/^(ds|kindle)\//.test(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return CAMPO_CHICO(x); },
    mensaje: 'Con menos de 16 px, el iPhone agranda la página al tocar el campo. Pon font-size: 16px en ese input, textarea o select (si se ve grande, baja el alto o el relleno, no la letra) o usa la barra Pregúntame (js/sa-pregunta.js).' },
  { id: 'ruta-raiz-infra', regla: 'Una página de infra/cloudflare/ pide sus archivos con ruta relativa: el Hub también la publica en una subcarpeta (Hub #1856)',
    aplica: (f) => /^infra\/cloudflare\/[^/]+\/.+\.html$/.test(f),
    mira: (l) => /\b(?:src|srcset|href)=["']\/(?![\/#])|\bsrcset=["'][^"']*,\s*\/(?!\/)/.test(l),
    mensaje: 'En hub.spacioam.com esta página vive en /infra/cloudflare/<nombre>/ y «/f/foto.webp» pide la raíz del Hub (404, los bots la marcan rota). Escribe la ruta sin la barra del principio («f/foto.webp»): en su dominio la página se sirve en «/», así que resuelve igual.' },
  { id: 'letra-de-alma', regla: 'Los títulos y números grandes de Alma van en la letra de su logo, nunca en Valky ni otra con serifas (Juan, 31-dic-2026; Decisión 266)',
    aplica: (f) => LETRA_ARCHIVOS(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return LETRA_AJENA.test(x); },
    mensaje: 'Valky y Cormorant son de Spacio AM. En una página de Alma escribe font: 500 24px/1.16 var(--letra-alma) para un título y font: 400 24px/1 var(--letra-alma) para un número grande, sin itálica, y carga ds/tokens/fonts.css; en un js/, var(--letra-alma,Montserrat,sans-serif). La letra se cambia solo en ds/tokens/fonts.css.' },
  { id: 'rotulo-de-alma', regla: 'Un rótulo en mayúsculas de Alma va en la letra de su logo, que le pone la Λ (Juan, 31-dic-2026: «Deja la Λ solo en los rótulos»; Decisión 266)',
    aplica: (f) => LETRA_ARCHIVOS(f) && !ROTULO_FUERA.test(f),
    mira: (l, p, f) => { const c = comentario(l, f), x = c ? l.replace(c, '') : l; return (x.match(/[^{}]*text-transform:\s*uppercase[^{}]*/g) || []).some((b) => /\bfont(?:-family)?:[^;}]*(?:\bMontserrat\b|--letra-alma\b)/.test(b) && !/--letra-rotulo|-apple-system,'Helvetica Neue'/.test(b)); },
    mensaje: 'Montserrat y --letra-alma ponen la A con puente, la de los títulos. Un rótulo (text-transform: uppercase) de Alma se escribe font: 600 10px var(--letra-rotulo), y en un js/, var(--letra-rotulo,Montserrat,sans-serif): la fuente cambia sola la A por la Λ.' },
  { id: 'prueba-con-anio-fijo', regla: 'Una prueba no compara el año del reloj de la máquina con un año escrito: caduca sola (31-dic-2026)',
    aplica: (f) => /^\.github\/[^/]+\.js$/.test(f) && f !== '.github/correcciones.js',
    mira: (l) => /\bget(UTC)?FullYear\(\)\s*[!=]==?\s*20\d\d\b/.test(l),
    mensaje: 'En Madrid el año cambia antes que en la máquina de GitHub, y esta prueba se pondría en rojo sin que nada esté roto. Fija el reloj del doble, o mira el año en la zona del caso (toLocaleDateString con timeZone), como en .github/hora-alma.js.' },
  { id: 'roca-viva', regla: 'La roca viva se busca con «.san-ov>.san-rock»: adentro de .san-ov puede haber otras, quietas y guardadas (1-ene-2027)',
    aplica: (f) => /\.(js|html)$/.test(f) && f !== YO,
    mira: (l) => /(querySelector(All)?|closest|matches|caja|locator)\(\s*["'`][^"'`]*\.san-ov \.san-rock/.test(l),
    mensaje: 'Con «.san-ov .san-rock» sale la primera: después de abrir el Tablero es la roquita escondida del buscador de Entretenimiento, arriba a la izquierda. Usa «#sa-nav-root .san-ov>.san-rock» o pregunta su lugar con SANav.tapada().roca.' },
  { id: 'opcion-borrada', regla: 'Un prompt no nombra lo que se quitó («ya no usamos X», «reemplaza lo anterior»): se borra (Juan, 18-dic-2026; ESTANDARES.md, Cómo se escribe un prompt)',
    aplica: (f) => /(^|\/)(CLAUDE|AGENTS|ESTANDARES)\.md$|^\.claude\/(agents|skills\/(?!mercadeo\/biblioteca\/))[^]*\.md$|^kits\/.+\.md$/.test(f),
    mira: (l) => OPCION_BORRADA.test(l.replace(OPCION_CITADA, '')),
    mensaje: 'Borra la opción vieja en vez de escribir que ya no se usa: nombrarla la vuelve a poner delante del agente. Escribe solo la regla de hoy; el porqué del cambio va en docs/decisiones/ o en el mensaje del commit.' },
];

/* ── Mensajes de commit ── */
function revisarCommit(cuerpo) {
  const malos = [], avisos = [];
  const sinFirma = cuerpo.split('\n').filter((l) => !/^(Co-Authored-By|Claude-Session):/i.test(l.trim())).join('\n');
  if (/`/.test(sinFirma)) malos.push('tiene acentos graves (`): escribe los nombres tal cual, sin backticks');
  const mm = sinFirma.match(MODELO); if (mm) malos.push('nombra un identificador de modelo («' + mm[0] + '»): di «el modelo rápido» o «el modelo de siempre»');
  if (!/^Co-Authored-By:/im.test(cuerpo) || !/^Claude-Session:/im.test(cuerpo)) avisos.push('no termina con las líneas Co-Authored-By y Claude-Session que da la sesión');
  return { malos, avisos };
}

/* ── git ── */
let GIT_RAIZ = RAIZ;   // --privado mira otra carpeta (otro repo clonado al lado)
function git(args) { return cp.execFileSync('git', args, { cwd: GIT_RAIZ, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }); }
function agregadas(base) {
  const diff = git(['-c', 'core.quotepath=off', 'diff', '--unified=0', '--no-color', '--no-ext-diff', base + '...HEAD']);
  const out = []; let f = null, n = 0, previa = '';
  for (const l of diff.split('\n')) {
    if (l.startsWith('+++ ')) { f = l.slice(4).replace(/^b\//, ''); if (f === '/dev/null') f = null; continue; }
    const h = l.match(/^@@ -\S+ \+(\d+)/); if (h) { n = +h[1]; previa = ''; continue; }
    if (f && l.startsWith('+')) { out.push({ f, n, l: l.slice(1), previa }); previa = l.slice(1); n++; }
  }
  return out;
}
function revisarLineas(lineas) {
  const fallos = [];
  for (const x of lineas) for (const r of REGLAS) if (r.aplica(x.f) && r.mira(x.l, x.previa, x.f)) fallos.push({ r, x });
  return fallos;
}
function imprimir(fallos) {
  const porRegla = {};
  fallos.forEach(({ r, x }) => (porRegla[r.id] = porRegla[r.id] || { r, xs: [] }).xs.push(x));
  Object.values(porRegla).forEach(({ r, xs }) => {
    xs.slice(0, 12).forEach((x) => console.log('::error file=' + x.f + ',line=' + x.n + '::[' + r.id + '] ' + x.f + ':' + x.n + ' · ' + x.l.trim().slice(0, 140)));
    console.log('::error::[' + r.id + '] ' + r.regla + '. Qué hacer: ' + r.mensaje);
  });
}

/* ── Modos ── */
function principal() {
  const BASE = 'origin/' + (process.env.BASE || 'main');
  try { git(['rev-parse', '--verify', BASE]); } catch (e) { console.log('Sin ' + BASE + ': no hay con qué comparar.'); return 0; }
  let fallo = 0;
  const f = revisarLineas(agregadas(BASE));
  if (f.length) { imprimir(f); fallo = 1; }
  const log = git(['log', '--no-merges', '--format=%h%x1f%B%x1e', BASE + '..HEAD']);
  for (const c of log.split('\x1e').map((s) => s.trim()).filter(Boolean)) {
    const [h, cuerpo] = c.split('\x1f'); const { malos, avisos } = revisarCommit(cuerpo || '');
    malos.forEach((m) => { console.log('::error::[commit] ' + h + ' ' + m + '. Qué hacer: corrige el mensaje con git commit --amend (o git rebase) antes de subir.'); fallo = 1; });
    avisos.forEach((m) => console.log('::warning::[commit] ' + h + ' ' + m + '.'));
  }
  if (!fallo) console.log('Bien: ' + REGLAS.length + ' reglas sobre lo agregado y los mensajes de commit.');
  return fallo;
}
/* Solo lo que no puede quedar a la vista en un repo público. Las demás reglas (estilo, glosario) las mira el PR después. */
const REGLAS_PRIVADO = ['llave', 'llave-de-respaldo', 'dato-personal'];
function privado(carpeta) {
  if (carpeta) GIT_RAIZ = path.resolve(carpeta);
  const BASE = 'origin/' + (process.env.BASE || 'main');
  try { git(['rev-parse', '--verify', BASE]); } catch (e) { console.log('::error::Sin ' + BASE + ': no hay con qué comparar, no se sube.'); return 1; }
  const reglas = REGLAS.filter((r) => REGLAS_PRIVADO.indexOf(r.id) >= 0);
  const fallos = [];
  for (const x of agregadas(BASE)) for (const r of reglas) if (r.aplica(x.f) && r.mira(x.l, x.previa, x.f)) fallos.push({ r, x });
  /* Ni el archivo ni la línea: lo que cae puede ser justo el dato privado, y el registro del workflow es público. */
  /* Los mensajes de los commits que no se habían subido también quedan a la vista. */
  for (const c of git(['log', '--no-merges', '--format=%B%x1e', BASE + '..HEAD']).split('\x1e')) for (const l of c.split('\n'))
    for (const r of reglas) if (r.id !== 'llave-de-respaldo' && r.mira(l, '', 'commit')) fallos.push({ r, x: null });
  if (fallos.length) { [...new Set(fallos.map((y) => y.r.id))].forEach((id) => console.log('::error::[' + id + '] lo agregado trae algo así: no se sube.')); return 1; }
  console.log('Bien: sin llaves ni datos personales en lo agregado.');
  return 0;
}
function pr() {
  const texto = (process.env.TITULO || '') + '\n' + (process.env.CUERPO || '');
  const m = texto.match(MODELO);
  if (m) { console.log('::error::[pr] El título o el cuerpo del PR nombra un identificador de modelo («' + m[0] + '»). Qué hacer: edítalo y di «el modelo rápido» o «el modelo de siempre».'); return 1; }
  console.log('Bien: el PR no nombra modelos.'); return 0;
}
function todo() {
  const archivos = git(['ls-files', '-z']).split('\0').filter((f) => f && !/\.(png|jpe?g|gif|webp|wav|mp3|mp4|woff2?|ttf|otf|ico|pdf|zip)$/i.test(f) && !/(^|\/)vendor\/|\.min\.js$|^ds\/bundle\.js$/.test(f));
  const lineas = [];
  for (const f of archivos) { let t; try { t = fs.readFileSync(path.join(RAIZ, f), 'utf8'); } catch (e) { continue; } let previa = ''; t.split('\n').forEach((l, i) => { lineas.push({ f, n: i + 1, l, previa }); previa = l; }); }
  const fallos = revisarLineas(lineas), cuenta = {};
  fallos.forEach(({ r, x }) => (cuenta[r.id] = cuenta[r.id] || []).push(x.f + ':' + x.n));
  REGLAS.forEach((r) => console.log(r.id + ': ' + (cuenta[r.id] || []).length + (cuenta[r.id] ? '  ' + cuenta[r.id].slice(0, 8).join(' · ') : '')));
  return 0;
}
function prueba() {
  let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
  const cae = (id, f, l, previa) => revisarLineas([{ f, n: 1, l, previa: previa || '' }]).some((x) => x.r.id === id);
  ok(cae('llave', 'apps-script/x.js', "const k = 'sk_" + 'a1'.repeat(24) + "';"), 'llave · una llave de ElevenLabs cae');
  ok(cae('llave', 'apps-script/x.js', "token: '" + 'Ab9'.repeat(12) + "'"), 'llave · un token largo asignado cae');
  ok(!cae('llave', '.github/x.js', "token: 'firma-de-prueba-" + 'a'.repeat(30) + "'"), 'llave · un token que dice «prueba» pasa');
  ok(cae('llave-de-respaldo', 'apps-script/x.js', "const t = P.getProperty('LOGIN_TOKEN') || 'Valor" + "Fijo!';"), 'llave-de-respaldo · una llave con texto de respaldo cae');
  ok(cae('llave-de-respaldo', 'login/apps-script/x.js', 'var k = p.getProperty("API_KEY") || "abc";'), 'llave-de-respaldo · también en el login y con comillas dobles');
  ok(cae('llave-de-respaldo', 'apps-script/x.js', "p.setProperty('HUB_TOKEN', 'otro');"), 'llave-de-respaldo · guardar una llave con un texto fijo cae');
  ok(cae('llave-de-respaldo', 'apps-script/x.js', "const u = p.getProperty('CUALQUIERA') || 'Ab9" + "cd8EF7gh6';"), 'llave-de-respaldo · un respaldo con forma de secreto cae aunque el nombre no lo diga');
  ok(!cae('llave-de-respaldo', 'apps-script/x.js', "const t = p.getProperty('GIPHY_KEY') || '';"), 'llave-de-respaldo · el respaldo vacío pasa (se cierra)');
  ok(!cae('llave-de-respaldo', 'apps-script/x.js', "const t = llave_('LOGIN_TOKEN');"), 'llave-de-respaldo · llave_ pasa');
  ok(!cae('llave-de-respaldo', 'apps-script/x.js', "g = JSON.parse(p.getProperty('GOOGLE_LLAVES') || '{}');"), 'llave-de-respaldo · un JSON vacío de respaldo pasa');
  ok(!cae('llave-de-respaldo', 'apps-script/x.js', "const m = p.getProperty('VOZ_TTS_MODELO') || 'eleven_multilingual_v2';"), 'llave-de-respaldo · un modelo de fábrica no es llave');
  ok(!cae('llave-de-respaldo', '.github/x.js', "props.setProperty('WA_TOKEN', 'T');"), 'llave-de-respaldo · los dobles de las pruebas pasan');
  ok(cae('ruta-raiz-infra', 'infra/cloudflare/ontai/index.html', '<img src="/f/pan-1200.webp">') && cae('ruta-raiz-infra', 'infra/cloudflare/ontai/index.html', '<img srcset="f/a.webp 720w, /f/b.webp 1200w">'), 'ruta-raiz-infra · una ruta desde la raíz en una página de infra cae');
  ok(!cae('ruta-raiz-infra', 'infra/cloudflare/ontai/index.html', '<img src="f/pan.webp" srcset="f/a.webp 720w, f/b.webp 1200w"><a href="#inicio"></a><a href="https://ontai.app/">') && !cae('ruta-raiz-infra', 'alma/x.html', '<img src="/f/x.webp">'), 'ruta-raiz-infra · lo relativo, un ancla, una dirección completa y otras carpetas pasan');
  ok(cae('campo-16px', 'alma/x.html', '.caja textarea { width: 100%; font: 500 14px var(--f); }') && cae('campo-16px', 'js/x.js', '<input type="text" style="font-size:13.5px">'), 'campo-16px · un campo de texto de menos de 16 px cae');
  ok(['.caja input + label { font-size: 13px }', 'textarea ~ .nota { font: 500 12px var(--f); }', '.x select > option { font-size: 13px }', '<input style="font-size:12px" type="checkbox">', "<input style='font-size:12px' type=range>"].every(l => !cae('campo-16px', 'alma/x.html', l)), 'campo-16px · si el campo no es lo último del selector, o el type va después del style, no cae');
  ok(['.nota, .caja input { font-size: 13px }', '.x > input[type=text]:focus { font-size: 14px }', '<input style="font-size:12px" type="text">', 'label + textarea.grande { font: 500 15px var(--f) }'].every(l => cae('campo-16px', 'alma/x.html', l)), 'campo-16px · el campo al final del selector, o con el type de texto después, cae');
  ok(!cae('campo-16px', 'alma/x.html', '.caja textarea { font: 500 16px var(--f); }') && !cae('campo-16px', 'alma/x.html', '<input type="range" style="font-size:12px">') && !cae('campo-16px', 'alma/x.html', '.caja input::placeholder { font-size: 13px }') && !cae('campo-16px', 'alma/x.html', '.input-nota { font-size: 13px }'), 'campo-16px · 16 px, una barra, el texto de ejemplo y otra clase pasan');
  ok(['h1 { font: 400 30px/1.1 Valky, Georgia, serif; }', 'h1 { font-family: var(--font-serif); }', "c.font = '28px Georgia, serif';"].every((l) => cae('letra-de-alma', 'alma/x.html', l)) && cae('letra-de-alma', 'js/sa-nav.js', "'.x{font:500 21px \"Cormorant Garamond\",serif}'"), 'letra-de-alma · Valky, Cormorant, --font-serif o Georgia en Alma cae');
  ok(!cae('letra-de-alma', 'alma/x.html', 'h1 { font: 500 26px/1.16 var(--letra-alma); }') && !cae('letra-de-alma', 'index.html', 'h1 { font: 400 30px Valky, serif; }') && !cae('letra-de-alma', 'js/sa-tutoriales.js', '.sat-h1{font-family:Valky}') && !cae('letra-de-alma', 'alma/x.html', '/* Valky es de Spacio AM */'), 'letra-de-alma · --letra-alma, lo de Spacio AM y un comentario pasan');
  ok(cae('rotulo-de-alma', 'alma/x.html', '.et { font: 600 10px Montserrat, sans-serif; letter-spacing: .1em; text-transform: uppercase; }') && cae('rotulo-de-alma', 'alma/x.html', '.et { font: 600 10px var(--letra-alma); text-transform: uppercase; }') && !cae('rotulo-de-alma', 'alma/x.html', '.et { font: 600 10px var(--letra-rotulo); text-transform: uppercase; } p { font: 400 14px Montserrat; }') && !cae('rotulo-de-alma', 'index.html', '.et { font: 600 10px Montserrat; text-transform: uppercase; }'), 'rotulo-de-alma · un rótulo en Montserrat o en --letra-alma cae; con --letra-rotulo, un texto normal y lo de Spacio AM pasan');
  const conOtra = ['alma', 'health', 'sala', 'anillo', 'js', 'ds', 'docs/plantillas', 'apps-script'].flatMap((d) => fs.readdirSync(path.join(RAIZ, d)).map((n) => d + '/' + n)).filter(LETRA_ARCHIVOS)
    .flatMap((f) => fs.readFileSync(path.join(RAIZ, f), 'utf8').split('\n').map((l, i) => (cae('letra-de-alma', f, l) ? f + ':' + (i + 1) : '')).filter(Boolean));
  ok(!conOtra.length, 'letra-de-alma · ningún archivo de Alma tiene otra letra' + (conOtra.length ? ': ' + conOtra.slice(0, 8).join(' · ') : ''));
  ok(cae('push-sin-destino', 'apps-script/x.js', "try { pushA_(null, 'Hola', txt, '', { origen: 'huesped' }); } catch (x) {}"), 'push-sin-destino · url vacía y sin destino cae');
  ok(cae('push-sin-destino', 'apps-script/x.js', "return pushA_([email], 'Prueba', 'Si ves esto, funciona.') || {};"), 'push-sin-destino · sin url ni destino cae');
  ok(!cae('push-sin-destino', 'apps-script/x.js', "pushA_(null, t, b, '', { origen: 'huesped', conv: e.resId, pend: e.pend });"), 'push-sin-destino · con la conversación o la tarjeta pasa');
  ok(!cae('push-sin-destino', 'apps-script/x.js', "pushA_([adm.email], 'Cupo', texto, CFG.HUB_URL + '/alma/uso.html', { origen: 'cupo' });"), 'push-sin-destino · con su url pasa');
  ok(!cae('push-sin-destino', 'apps-script/x.js', "function pushA_(emails, titulo, cuerpo, url, de) {"), 'push-sin-destino · la función misma pasa');
  ok(cae('decision-sin-contexto', 'apps-script/x.js', "var f = pendCrear_(adm, { tipo: 'atencion', titulo: t, resumen: r }, { origen: 'x' });"), 'decision-sin-contexto · una decisión sin contexto cae');
  ok(!cae('decision-sin-contexto', 'apps-script/x.js', "var f = pendCrear_(adm, { tipo: 'atencion', titulo: t, contexto: ctx }, { origen: 'x' });"), 'decision-sin-contexto · con contexto pasa');
  ok(!cae('decision-sin-contexto', 'apps-script/x.js', "pendCrear_(adm, { tipo: 'aviso', titulo: t }, {});"), 'decision-sin-contexto · un aviso para leer pasa');
  ok(cae('promesa-sin-contexto-completo', 'apps-script/x.js', "var ctx = decisionContexto_(promUnaContexto_(f, huesped, r, ahora, quedan));"), 'promesa-sin-contexto-completo · el contexto de una promesa sin lo completo cae');
  ok(cae('promesa-sin-contexto-completo', 'apps-script/x.js', "pendCrear_(adm, { tipo: 'atencion', contexto: promdContexto_(h, p, q, v, m, pr, l, o) }, { origen: 'promesa' });"), 'promesa-sin-contexto-completo · el contexto directo en pendCrear_ cae');
  ok(!cae('promesa-sin-contexto-completo', 'apps-script/x.js', "var ctx = decisionContexto_(promContextoCompleto_(promUnaContexto_(f, h, r, a, q), { f: f, conv: conv }));"), 'promesa-sin-contexto-completo · con promContextoCompleto_ pasa');
  ok(cae('promesa-conteo', 'apps-script/x.js', "avisoPoner_(jefe, 'promesa_vencida', { n: venc.length, que: venc[0].que }, '', { nivel: 1 });"), 'promesa-conteo · el aviso con el número cae');
  ok(cae('promesa-conteo', 'apps-script/x.js', "escalar_('Promesas pendientes · ' + venc.length, lineas.join('\\n'), { sinWa: true });"), 'promesa-conteo · un resumen «Promesas pendientes · N» cae');
  ok(cae('promesa-conteo', 'apps-script/x.js', "vozAvisoPoner_(adm, 'Hay ' + venc.length + ' promesas sin cumplir', id, { datos: d });"), 'promesa-conteo · «Hay N promesas» en un aviso cae');
  ok(!cae('promesa-conteo', 'apps-script/x.js', "avisoPoner_(adm, 'promesa_vencida', { huesped: h, que: f.que, quedan: quedan }, fila.id, { nivel: 1 });"), 'promesa-conteo · una promesa con sus datos pasa');
  ok(!cae('promesa-conteo', 'apps-script/x.js', "return tdTablero_('promesas', { titulo: l.length + ' promesas abiertas' });"), 'promesa-conteo · el título de un tablero (no es un envío) pasa');
  ok(cae('mensaje-sin-contexto', 'apps-script/x.js', "vozAvisoPoner_(adm, txt, null, { nivel: 2 });"), 'mensaje-sin-contexto · un aviso sin contexto cae');
  ok(!cae('mensaje-sin-contexto', 'apps-script/x.js', "vozAvisoPoner_(adm, txt, id, { nivel: 2, contexto: { pasaba: p, opciones: ops } });"), 'mensaje-sin-contexto · con contexto pasa');
  ok(!cae('mensaje-sin-contexto', 'apps-script/x.js', "vozAvisoPoner_(adm, a.texto, retId, { datos: a.datos, titulo: a.titulo });"), 'mensaje-sin-contexto · con sus datos pasa');
  ok(!cae('mensaje-sin-contexto', 'apps-script/x.js', "function vozAvisoPoner_(adm, texto, retId, o) {"), 'mensaje-sin-contexto · la función misma pasa');
  ok(cae('dato-personal', 'index.html', "telefono: '+50241234567'"), 'dato-personal · un móvil real cae');
  ok(!cae('dato-personal', '.github/x.js', "tel: '50255550101', otro: '+502 2222 0000'"), 'dato-personal · los números de mentira (5555, 2222) pasan');
  ok(cae('dato-personal', 'docs/x.md', 'escríbele a maria.lopez@gmail.com'), 'dato-personal · un correo personal cae');
  ok(!cae('dato-personal', 'apps-script/correo.js', "'tu@gmail.com'"), 'dato-personal · tu@gmail.com (ejemplo) pasa');
  ok(cae('comentario-excusa', 'js/a.js', 'x(); // hack: así no truena'), 'excusa · «hack» en un comentario cae');
  ok(cae('comentario-excusa', 'index.html', '  /* TODO: GET /hola/checkins */'), 'excusa · «TODO:» cae');
  ok(cae('comentario-excusa', 'js/a.js', '/* solo el administrador, por ahora */'), 'excusa · «por ahora» cae');
  ok(!cae('comentario-excusa', 'js/a.js', '/* Ver todo: el último mensaje */'), 'excusa · «todo:» en minúsculas pasa');
  ok(!cae('comentario-excusa', 'js/a.js', '/* Primero se mira TODO lo que pidió */'), 'excusa · «TODO» como «todo» en mayúsculas pasa');
  ok(!cae('comentario-excusa', 'js/a.js', 'var u = "https://x.com/hack"; // la ruta del proveedor'), 'excusa · una URL con «hack» no es comentario');
  ok(cae('codigo-tras-comentario', 'alma/inicio.html', 'b.className = "x";   // la isla (Decisión 132) b.setAttribute("aria-label", texto + (t ? " a" : ""));'), 'código tras comentario · un setAttribute tragado cae');
  ok(!cae('codigo-tras-comentario', 'js/a.js', 'f(x);   // lo empuja (Decisión 040; usa SANav.rocaMs)'), 'código tras comentario · un comentario que nombra una función pasa');
  ok(!cae('codigo-tras-comentario', 'apps-script/a.js', "case 'x': {   // fichasocio.js (#522); al verla"), 'código tras comentario · un archivo nombrado en el comentario pasa');
  ok(!cae('codigo-tras-comentario', 'js/a.js', 'var u = "https://x.y/z"; g(u);'), 'código tras comentario · una URL no es comentario');
  ok(cae('settimeout-parpadeo', 'js/a.js', 'setTimeout(pintar, 50); // para que no parpadee'), 'parpadeo · setTimeout con «parpadee» cae');
  ok(cae('settimeout-parpadeo', 'alma/inicio.html', 'setTimeout(mostrar, 30);', '/* esperar a que pinte el panel */'), 'parpadeo · el comentario de la línea anterior cuenta');
  ok(!cae('settimeout-parpadeo', 'js/a.js', 'setTimeout(cerrar, 8000);   // tope de espera del servidor'), 'parpadeo · un tope de espera pasa');
  ok(!cae('settimeout-parpadeo', 'alma/inicio.html', 'b.classList.add("salto"); setTimeout(quitar, 400);'), 'parpadeo · una clase que se llama «salto» no es comentario');
  ok(!cae('llave', '.github/x.js', "const SECRETO = 'valor-secreto-que-no-debe-salir';"), 'llave · un texto sin números no es llave');
  ok(!cae('dato-personal', 'playbooks/x.md', 'línea de Alma: +502 3128 0966'), 'dato-personal · la línea pública de Alma pasa');
  ok(cae('glosario', 'alma/x.html', '<button>Abrir el sidebar</button>'), 'glosario · «sidebar» en un botón cae');
  ok(cae('glosario', 'alma/x.html', '<input placeholder="Busca en tu inbox">'), 'glosario · en un placeholder cae');
  ok(cae('glosario', 'alma/x.html', '<p class="tit-g">Navegador de Alma</p>'), 'glosario · «Navegador de Alma» cae: es Find by ALMA (Decisión 202)');
  ok(!cae('glosario', 'alma/x.html', '<div class="sidebar">Pendientes</div>'), 'glosario · una clase de estilo no es texto');
  ok(cae('centro-de-mando', 'apps-script/x.js', "aviso: 'Te lo dejé en Pendientes.'"), 'centro-de-mando · «en Pendientes» en un texto cae');
  ok(cae('centro-de-mando', 'alma/x.html', '<button aria-label="Pendientes">'), 'centro-de-mando · el nombre del botón cae');
  ok(!cae('centro-de-mando', 'apps-script/x.js', "var t = n + ' pendientes';   // lo que espera en Pendientes"), 'centro-de-mando · «pendientes» (las cosas) y un comentario pasan');
  ok(!cae('centro-de-mando', 'js/x.js', 'tvPendientes_(cl); abrirPendientes();'), 'centro-de-mando · los nombres internos pasan');
  ok(cae('eres-alma-a-mano', 'apps-script/nuevo.js', "var sys = 'Eres Alma, de Spacio AM.';"), 'eres-alma · a mano cae');
  ok(!cae('eres-alma-a-mano', 'apps-script/almafuente.js', '"quien": "Eres Alma, la asistente"'), 'eres-alma · la fuente única pasa');
  ok(cae('modismo', 'apps-script/x.js', "return 'Dale, ya quedó';"), 'modismo · «Dale,» cae');
  ok(cae('fondo-un-lugar', 'alma/x.html', 'var f = "../assets/alma/atardecer-" + (dia % 2 ? "b" : "a") + ".jpg";'), 'fondo · elegir la foto del día en una página cae');
  ok(cae('fondo-un-lugar', 'js/x.js', 'body.style.background = "url(atardecer-a.jpg)";'), 'fondo · fijar atardecer-a en una página cae');
  ok(!cae('fondo-un-lugar', 'js/alma-fondo.js', 'return { clave: k, foto: "atardecer-" + k + ".jpg" };'), 'fondo · js/alma-fondo.js (el único lugar) pasa');
  ok(!cae('fondo-un-lugar', 'alma/x.html', 'background: url("../assets/alma/atardecer-difuso.jpg")'), 'fondo · el fondo base pasa');
  ok(cae('halo-no-fondo', 'js/alma-fondo.js', 'root.style.setProperty("--san-halo", nube ? gris : azul);'), 'halo · teñir el halo desde el fondo cae');
  ok(cae('halo-no-fondo', 'js/clima-ahora.js', 'var h = SANav.halo("lluvia");'), 'halo · pedir un halo por el clima cae');
  ok(!cae('halo-no-fondo', 'js/alma-fondo.js', '/* el halo no lo sigue */ capa.style.opacity = 1;'), 'halo · decirlo en un comentario pasa');
  ok(!cae('halo-no-fondo', 'js/alma-voz.js', 'r.style.setProperty("--san-halo", SANav.halo("claudio"));'), 'halo · el halo por agente en alma-voz pasa');
  ok(!cae('modismo', 'apps-script/avisorespuesta.js', 'var RE = /^(sí|dale|claro)/;'), 'modismo · reconocer «dale» de Juan pasa');
  ok(cae('opciones-a-mano', 'apps-script/nuevo.js', "var m = t.match(/\\[\\[opciones\\]\\]([\\s\\S]*?)\\[\\[\\/opciones\\]\\]/);"), 'opciones · leer [[opciones]] con una regex fuera de ui.js cae');
  ok(cae('opciones-a-mano', 'alma/x.html', 'var op = SAChat.opciones(texto);'), 'opciones · SAChat.opciones en una página cae');
  ok(cae('opciones-a-mano', 'apps-script/x.js', 'var V = /^\\s*(?:[•\\-*–]|\\d{1,2}[.)])\\s+(.+?)\\s*$/;'), 'opciones · copiar la regex de viñetas cae');
  ok(!cae('opciones-a-mano', 'apps-script/ui.js', "var b = texto.match(/\\[\\[opciones\\]\\]/);"), 'opciones · ui.js (el conversor) pasa');
  ok(!cae('opciones-a-mano', 'apps-script/x.js', "var op = chatOpciones_(texto); // el lector único"), 'opciones · llamar al lector único pasa');
  ok(!cae('opciones-a-mano', 'apps-script/almafuente.js', '"texto": "OPCIONES: escribe [[opciones]] a | b [[/opciones]]"'), 'opciones · pedirle a Alma que escriba [[opciones]] pasa (es escribir, no leer)');
  ok(cae('tema-pregunta', 'apps-script/temas.js', "return '¿Esto es para ' + ops.map(temaNombre_).join(' o para ') + '?';"), 'tema-pregunta · armar «¿Esto es para A o para B?» cae');
  ok(cae('tema-pregunta', 'apps-script/agente.js', 'if (tsel && tsel.pregunta) return agPrepFin_(temaPreguntaSalida_(tsel));'), 'tema-pregunta · devolver la pregunta del tema cae');
  ok(!cae('tema-pregunta', 'apps-script/temas.js', '/* 27-nov: Alma preguntó «¿Esto es para Ignacio o para Centro?» */ var x = 1;'), 'tema-pregunta · contarlo en un comentario pasa');
  ok(!cae('tema-pregunta', 'apps-script/temas.js', '   Alma preguntó «¿Esto es para <tema> o para <tema>?», luego le puso otro apartamento'), 'tema-pregunta · contarlo dentro de un comentario largo pasa');
  ok(cae('hora-cruda', 'apps-script/agente.js', "return 'HUÉSPED · ' + String(m.created || '').slice(0, 16).replace('T', ' ') + ': ' + m.texto;"), 'hora-cruda · la hora ISO recortada a minutos cae');
  ok(cae('hora-cruda', 'apps-script/x.js', "recibido: String(x.ultimo_guest_ts || '').slice(0, 16),"), 'hora-cruda · un campo de hora recortado cae');
  ok(cae('hora-cruda', 'apps-script/x.js', "var t = (m.tipo === 'guest' ? 'HUÉSPED' : 'NOSOTROS') + ' · ' + m.created + ': ' + m.texto;"), 'hora-cruda · m.created pegado tal cual cae');
  ok(cae('hora-cruda', 'apps-script/x.js', "return (m.created || '') + ' · ' + m.texto;"), 'hora-cruda · (m.created || \'\') pegado cae');
  ok(!cae('hora-cruda', 'apps-script/x.js', "return 'HUÉSPED · ' + horaParaAlma_(m.created) + ': ' + m.texto;"), 'hora-cruda · horaParaAlma_ pasa');
  ok(!cae('hora-cruda', 'apps-script/x.js', "if (Date.parse(m.created) > desde) n++;"), 'hora-cruda · comparar con Date.parse pasa');
  ok(!cae('hora-cruda', 'apps-script/x.js', "var dia = String(f.creada).slice(0, 10);"), 'hora-cruda · el día (slice 0, 10) para comparar pasa');
  ok(!cae('hora-cruda', 'apps-script/horaalma.js', "/* antes: String(x.created).slice(0, 16).replace('T', ' ') */"), 'hora-cruda · horaalma.js (la fuente) pasa');
  ok(cae('hora-24', 'alma/x.html', 'var t = d.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });'), 'hora-24 · toLocaleTimeString en una página cae');
  ok(cae('hora-24', 'js/x.js', 'var f = new Intl.DateTimeFormat("es-GT", { hour: "2-digit", minute: "2-digit", hour12: false });'), 'hora-24 · hour12: false cae');
  ok(cae('hora-24', 'index.html', 'var fH = self.fechaFmt("es-GT", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });'), 'hora-24 · hourCycle h23 en fechaFmt cae');
  ok(cae('hora-24', 'js/x.js', 'return ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);'), 'hora-24 · getHours() armado a mano cae');
  ok(cae('hora-24', 'apps-script/kindlemenu.js', "var hora = Utilities.formatDate(new Date(), kdlZona_(), 'H:mm');"), 'hora-24 · formatDate H:mm en el Kindle cae');
  ok(cae('hora-24', 'kindle/koreader/tablero.koplugin/tablero_x.lua', '    self:poner(self:texto(os.date("%H:%M"), self.f.nav, SUAVE), x0, y)'), 'hora-24 · os.date("%H:%M") en el Kindle cae');
  ok(!cae('hora-24', 'js/sa-hora.js', 'var o = { hour: "numeric", hourCycle: "h23" };'), 'hora-24 · js/sa-hora.js (la fuente) pasa');
  ok(!cae('hora-24', 'alma/x.html', 'function hora(ts) { return SAHora.texto(ts); }'), 'hora-24 · SAHora.texto pasa');
  ok(!cae('hora-24', 'apps-script/kindle.js', "function kdlFecha_(t) { return Utilities.formatDate(new Date(t), CFG.TZ, 'yyyy-MM-dd HH:mm'); }   // hora interna: la página la muestra con SAHora.deTexto"), 'hora-24 · un dato marcado «hora interna» pasa');
  ok(!cae('hora-24', 'apps-script/jornada.js', "hora: Utilities.formatDate(d, zona, 'HH:mm'),"), 'hora-24 · lo que lee el modelo (fuera de las pantallas) no se revisa aquí');
  ok(!cae('hora-24', 'kindle/koreader/tablero.koplugin/tablero_x.lua', '-- antes: os.date("%H:%M")'), 'hora-24 · un comentario de Lua pasa');
  ok(cae('fecha-render', 'index.html', 'var f = d.toLocaleDateString("es-GT", { day: "numeric" });'), 'fecha · toLocaleDateString con opciones en index.html cae');
  ok(!cae('fecha-render', 'index.html', 'var f = self.fechaFmt("es-GT", { day: "numeric" })(d);'), 'fecha · fechaFmt pasa');
  ok(cae('conv-enlace', 'js/x.js', 'window.open("https://hub.spacioam.com/?conv=" + encodeURIComponent(id));'), 'conv-enlace · el enlace a la raíz armado a mano cae');
  ok(cae('conv-enlace', 'alma/bandeja.html', 'a.href = "../?conv=" + encodeURIComponent(c.conv_id);'), 'conv-enlace · ../?conv= en una página cae');
  ok(cae('conv-enlace', 'js/x.js', 'var u = HUB + "/?conv=" + encodeURIComponent(f.codigo);'), 'conv-enlace · HUB + "/?conv=" fuera de convUrl cae');
  ok(!cae('conv-enlace', 'js/sa-nav.js', '    return HUB + "/?conv=" + encodeURIComponent(id) + (o.esfera ? "&esfera=" : "");'), 'conv-enlace · convUrl (la única) pasa');
  ok(!cae('conv-enlace', 'js/x.js', 'window.open(SANav.convUrl(f.codigo), "_blank", "noopener");'), 'conv-enlace · SANav.convUrl pasa');
  ok(!cae('conv-enlace', 'js/x.js', '     del Hub se recargó y WebKit mostró «A problem repeatedly occurred on …/?conv=…»).'), 'conv-enlace · un comentario que lo nombra pasa');
  ok(!cae('conv-enlace', 'apps-script/x.js', "pushA_(null, t, b, CFG.HUB_URL + '/?conv=' + id);"), 'conv-enlace · el Hub (apps-script) no se revisa aquí: la raíz se va sola a la vista liviana');
  ok(cae('personaje-de-cine', 'js/sa-nav.js', "var estilo = 'walle';  // como Wall-E"), 'personaje · un nombre de película en la roca cae');
  ok(cae('personaje-de-cine', 'docs/specs/roca.md', '| 1 | **M-O** | sigue la línea |'), 'personaje · en un spec cae');
  ok(!cae('personaje-de-cine', 'js/alma-tablero.js', '["disneyplus", "Disney+", "Abre su app"]'), 'personaje · el servicio Disney+ (Entretenimiento) pasa');
  ok(!cae('personaje-de-cine', 'js/alma-tablero.js', '/* buscar en Disney Plus */'), 'personaje · el servicio escrito «Disney Plus» pasa');
  ok(cae('personaje-de-cine', 'js/sa-nav.js', 'como en Disney'), 'personaje · el estudio de cine sin el + cae');
  ok(!cae('personaje-de-cine', 'js/sa-nav.js', "var estilo = 'carril';  // por la línea, frena en cada punto"), 'personaje · el nombre neutro pasa');
  ok(cae('personaje-de-cine', 'docs/specs/roca-lenguaje-corporal.md', '- **Grinch**: avanza de mala gana'), 'personaje · un personaje de temporada cae');
  ok(!cae('personaje-de-cine', 'docs/specs/roca-lenguaje-corporal.md', '- **Gruñón**: avanza de mala gana'), 'personaje · el invitado de temporada con nombre neutro pasa');
  ok(!cae('personaje-de-cine', 'apps-script/weebo.js', 'como Weebo en Flubber'), 'personaje · el prompt de Alma (apps-script) no se revisa');
  ok(cae('mapa-clay', 'alma/nueva.html', '  .mi-mapa { background: #EFE8DF; }'), 'mapa-clay · un mapa beige escrito a mano cae');
  ok(cae('prueba-con-anio-fijo', '.github/x.js', "const a = new Date().getFullYear() === 2026 ? '' : ' 2026';"), 'prueba-con-anio-fijo · comparar el año de la máquina con uno escrito cae');
  ok(!cae('prueba-con-anio-fijo', '.github/x.js', "const a = d.toLocaleDateString('en-US', { timeZone: z, year: 'numeric' }) === '2026';") && !cae('prueba-con-anio-fijo', 'js/x.js', 'if (d.getFullYear() === 2026) x();'), 'prueba-con-anio-fijo · el año en la zona del caso y lo que no es una prueba pasan');
  ok(cae('mapa-clay', 'js/x.js', '    mk("rect", { id: "mapa", fill: "#F1EBE3" });'), 'mapa-clay · un color a mano en el SVG del mapa cae');
  ok(cae('mapa-clay', 'alma/nueva.html', ':root { --mapa-base: #EFE8DF; }'), 'mapa-clay · declarar --mapa-* fuera de los bloques generados cae');
  ok(!cae('mapa-clay', 'alma/inicio.html', ':root { --mapa-base: #2E2D2C; --mapa-fondo: #F2F1EF; }'), 'mapa-clay · el bloque MAPA generado pasa');
  ok(!cae('mapa-clay', 'alma/nueva.html', '  .mi-mapa { background: var(--mapa-base); border-radius: 16px; }'), 'mapa-clay · con var(--mapa-…) pasa');
  ok(!cae('mapa-clay', 'alma/nueva.html', '  .tarjeta { background: #fff; }'), 'mapa-clay · lo que no es un mapa no se revisa');
  ok(cae('gris-ilegible', 'alma/nueva.html', '  .tit small { font-size: 12px; color: #8A8A8A; }'), 'gris-ilegible · el gris de 3.4:1 cae');
  ok(cae('gris-ilegible', 'js/nuevo.js', '".x .n{font:600 10px Montserrat;color:#938B8A}",'), 'gris-ilegible · el earth en texto chico cae');
  ok(!cae('gris-ilegible', 'alma/nueva.html', '  .tit small { color: var(--fg-muted); background-color: #8A8A8A; }'), 'gris-ilegible · el token y un fondo gris pasan');
  ok(!cae('gris-ilegible', 'alma/nueva.html', '  textarea::placeholder { color: #8A8A8A; }'), 'gris-ilegible · el placeholder no se revisa');
  ok(cae('tinta-fija-fondo-variable', 'js/sa-prueba.js', '".sap.app{background:linear-gradient(180deg,rgba(60,42,44,.28),rgba(60,42,44,.12));backdrop-filter:blur(26px);color:#FFFDFB}",'), 'tinta-fija-fondo-variable · blanco escrito sobre un velo cae (la Prueba guiada del 15-dic)');
  ok(cae('tinta-fija-fondo-variable', 'alma/nueva.html', '  .pil { background: rgba(255,255,255,.2); color: #FFFDFB; }'), 'tinta-fija-fondo-variable · blanco sobre un vidrio al 20 % cae');
  ok(!cae('tinta-fija-fondo-variable', 'js/sa-prueba.js', '".sap.app{background:var(--sa-velo,rgba(247,245,242,.86));backdrop-filter:blur(26px);color:var(--sa-tinta)}",'), 'tinta-fija-fondo-variable · con SATinta (var(--sa-tinta)) pasa');
  ok(!cae('tinta-fija-fondo-variable', 'alma/nueva.html', '  .btn { background: #3E3F3F; color: #FFFDFB; }'), 'tinta-fija-fondo-variable · un fondo sólido con su tinta pasa');
  ok(!cae('mapa-clay', 'alma/inicio.html', '  .tvb-pin { background: var(--mapa-alma); box-shadow: 0 2px 6px rgba(0,0,0,.3); border: 2px solid var(--mapa-tu); }'), 'mapa-clay · la sombra (negro translúcido) junto a var(--mapa-…) pasa');
  ok(cae('movimiento-equipos', 'js/alma-isla.js', '      despues(function () { recoger(a); }, 3200);'), 'movimiento · una espera en milisegundos sueltos en la isla cae');
  ok(cae('movimiento-equipos', 'js/alma-isla.js', '    ".isla4 .i4-nuevo { transition: transform .35s ease; }",'), 'movimiento · una transición CSS con segundos sueltos cae');
  ok(cae('movimiento-equipos', 'js/alma-isla.js', '  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });'), 'movimiento · element.animate con duración fija cae');
  ok(cae('movimiento-equipos', 'js/alma-isla.js', '  var raf = requestAnimationFrame(latir);'), 'movimiento · un bucle propio en la isla cae');
  ok(!cae('movimiento-equipos', 'js/alma-isla.js', '      if (!a.fijo && !S.abierta) despues(function () { recoger(a); }, ms(3200));'), 'movimiento · despues con ms() pasa');
  ok(cae('actividad-una-entrada', 'alma/musica-estudio.html', "  nativa({ accion: 'actividad', que: 'poner', tipo: 'jam' });"), 'actividad · mandar la Actividad a mano desde una página cae');
  ok(cae('actividad-una-entrada', 'js/alma-tablero.js', '    webkit.messageHandlers.alma.postMessage({ accion: "actividad", que: "quitar", tipo: "musica" });'), 'actividad · postMessage directo con accion actividad cae');
  ok(!cae('actividad-una-entrada', 'js/alma-actividad.js', '    var o = datos || {}, m = { accion: "actividad", que: "poner", tipo: tipo };'), 'actividad · js/alma-actividad.js (la única entrada) pasa');
  ok(!cae('actividad-una-entrada', 'alma/musica-estudio.html', "    AA.poner('jam', { linea: '● En vivo', pagina: '/alma/musica-estudio.html' });"), 'actividad · AlmaActividad.poner pasa');
  ok(!cae('movimiento-equipos', 'js/alma-isla.js', '    "  transition: transform calc(var(--i4-t) * 1.2) var(--i4-sale), opacity calc(var(--i4-t) * .8) ease; }",'), 'movimiento · var(--i4-t) pasa');
  ok(!cae('movimiento-equipos', 'js/alma-isla.js', '    ".a { animation-name: c4-carrito; animation-duration: calc(2.6s * var(--c4-r, 1.6667)); }",'), 'movimiento · calc con var(--c4-r) pasa');
  ok(!cae('movimiento-equipos', 'js/alma-isla.js', '    "@media (prefers-reduced-motion: reduce) { .isla4 .i4-f { transition: none !important; } }",'), 'movimiento · reducir movimiento pasa');
  ok(!cae('movimiento-equipos', 'js/alma-isla.js', '  despues(siguiente, 0);   // en el siguiente turno'), 'movimiento · una espera de 0 pasa');
  ok(!cae('movimiento-equipos', 'js/alma-tablero.js', '    setTimeout(traer, 2500);'), 'movimiento · fuera de los archivos del equipo no se revisa');
  ok(cae('qr-sin-arte', 'sala/index.html', "  var QRJS = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';"), 'qr-sin-arte · cargar qrcodejs cae (la Sala de antes)');
  ok(cae('qr-sin-arte', 'alma/nueva.html', "      new window.QRCode(box, { text: enlace, width: 200, height: 200 });"), 'qr-sin-arte · new QRCode cae');
  ok(cae('qr-sin-arte', 'js/x.js', "  img.src = 'https://api.qrserver.com/v1/create-qr-code/?data=' + encodeURIComponent(u);"), 'qr-sin-arte · un servicio de QR cae');
  ok(cae('qr-sin-arte', 'alma/nueva.html', "    var M = SAQR.matriz(texto); M.m.forEach(function (fila, y) { fila.forEach(function (v, x) { if (v) ctx.fillRect(x * 4, y * 4, 4, 4); }); });"), 'qr-sin-arte · la matriz pintada a mano en una página cae');
  ok(cae('qr-sin-arte', 'apps-script/kindlenuevo.js', '  kqaPintar_(L.lz, x0, y0, m, mz, kqaTipos_(mz.length), null, null);'), 'qr-sin-arte · en el Kindle, pintar sin leer (kqaPintar_ por fuera) cae');
  ok(!cae('qr-sin-arte', 'sala/index.html', "    SAQR.dibujar(box, enlace('&rol=control'), { lado: 280 }).catch(function () { box.textContent = 'No pude dibujar el QR'; });"), 'qr-sin-arte · SAQR.dibujar pasa');
  ok(!cae('qr-sin-arte', 'apps-script/kindlemitablero.js', '  kbQr_(L, v.matriz, 830, 372, 368);'), 'qr-sin-arte · kbQr_ pasa');
  ok(!cae('qr-sin-arte', 'js/sa-qr.js', '        var img = pintar(arte, M, lado, o2), lec = saLeer_(img, M);'), 'qr-sin-arte · js/sa-qr.js (la única de la web) no se revisa');
  ok(!cae('qr-sin-arte', 'alma/nueva.html', '  <!-- antes: qrcode.min.js de cdnjs -->'), 'qr-sin-arte · un comentario que la nombra pasa');
  ok(cae('cierre-a-mano', 'apps-script/consejos.js', "  t.push('Antes de pedir uno nuevo, di cierra o pausa a uno viejo.');"), 'cierre-a-mano · pedirle a Juan «di cierra o pausa» cae');
  ok(cae('cierre-a-mano', 'alma/proyectos.html', '    <p>Ciérralos tú cuando terminen.</p>'), 'cierre-a-mano · «ciérralos tú» cae');
  ok(!cae('cierre-a-mano', 'apps-script/registrocierre.js', "  var titulo = 'Cerré sola ' + n + ' proyectos terminados';"), 'cierre-a-mano · contar lo que Alma cerró sola pasa');
  ok(!cae('cierre-a-mano', 'apps-script/claudio.js', "  out.x = 'nunca le pidas a Juan cerrar ni pausar proyectos a mano.';"), 'cierre-a-mano · la regla que lo prohíbe pasa');
  ok(cae('blob-en-mensaje', 'index.html', "      location.href = 'mailto:' + to + '?subject=' + n + '&body=' + encodeURIComponent(URL.createObjectURL(blob));"), 'blob-en-mensaje · un correo con el enlace blob: cae (el registro del 18-dic)');
  ok(cae('blob-en-mensaje', 'js/x.js', "  navigator.share({ title: nombre, url: URL.createObjectURL(blob) });"), 'blob-en-mensaje · compartir el enlace blob: cae');
  ok(cae('blob-en-mensaje', 'js/x.js', "  var cuerpo = 'Adjunto el registro: ' + URL.createObjectURL(blob);"), 'blob-en-mensaje · un texto con el enlace blob: cae');
  ok(!cae('blob-en-mensaje', 'js/sa-registro-pdf.js', "    return navigator.share({ files: [file], title: file.name });"), 'blob-en-mensaje · compartir el ARCHIVO pasa');
  ok(!cae('blob-en-mensaje', 'js/sa-registro-pdf.js', "    var url = URL.createObjectURL(blob);"), 'blob-en-mensaje · descargar con un blob: en la página pasa');
  ok(cae('opcion-borrada', 'CLAUDE.md', '- Ya no usamos el inicio viejo: ahora es prueba.html.'), 'opcion-borrada · «ya no usamos» en CLAUDE.md cae');
  ok(cae('opcion-borrada', '.claude/skills/kit/SKILL.md', 'Esta forma reemplaza la regla anterior.'), 'opcion-borrada · «reemplaza la regla anterior» en una skill cae');
  ok(!cae('opcion-borrada', '.claude/skills/kit/SKILL.md', 'Lee la regla y aplícala.'), 'opcion-borrada · una regla de hoy pasa');
  ok(!cae('opcion-borrada', '.claude/skills/kit/SKILL.md', 'Si el archivo ya no existe, créalo.'), 'opcion-borrada · «si ya no existe» (instrucción de hoy) pasa');
  ok(cae('opcion-borrada', 'CLAUDE.md', 'Ya no usamos el inicio viejo; nunca lo abras.'), 'opcion-borrada · un «nunca» suelto no salva la línea');
  ok(!cae('opcion-borrada', 'ESTANDARES.md', 'Se borra: nunca «ya no usamos X» ni «reemplaza lo anterior».'), 'opcion-borrada · la regla que lo cita entre comillas pasa');
  ok(!cae('opcion-borrada', 'CLAUDE.md', 'Si el huésped ya no va a venir, avisa a Recepción.'), 'opcion-borrada · «ya no va a venir» (conducta de hoy) pasa');
  ok(cae('opcion-borrada', 'CLAUDE.md', 'Dejamos de usar las tarjetas.'), 'opcion-borrada · «dejamos de usar» cae');
  ok(cae('opcion-borrada', 'CLAUDE.md', 'La regla nueva reemplaza la anterior.'), 'opcion-borrada · «reemplaza la anterior» cae');
  ok(cae('opcion-borrada', 'CLAUDE.md', 'Reply format (replaces earlier).'), 'opcion-borrada · «replaces earlier» cae');
  ok(cae('opcion-borrada', 'CLAUDE.md', 'El viejo «Pendientes» lleva aquí.'), 'opcion-borrada · «el viejo «…»» cae');
  ok(!cae('opcion-borrada', 'apps-script/x.js', '// ya no usamos el Hub viejo'), 'opcion-borrada · el código (comentario de rodeo) no se revisa aquí');
  ok(!cae('opcion-borrada', '.claude/skills/mercadeo/biblioteca/x.md', 'Ya no se usa.'), 'opcion-borrada · la biblioteca de terceros pasa');
  ok(cae('aviso-video-visto', 'apps-script/vervideo.js', "  avisoPoner_(adm, 'video_visto', d, null, { nivel: 3 });"), 'aviso-video-visto · volver a poner «Ya vi el video» como aviso cae');
  ok(!cae('aviso-video-visto', 'apps-script/voz.js', "var AVISO_TIPOS_FUERA_ = ['video_visto'];"), 'aviso-video-visto · la lista que lo niega pasa');
  ok(!cae('aviso-video-visto', 'apps-script/vervideo.js', "  if (d && d.fallo) avisoPoner_(adm, 'video_fallo', d, null, { nivel: 3 });"), 'aviso-video-visto · «no pude verlo» pasa');
  ok(cae('roca-viva', 'js/x.js', '    var r = d.querySelector("#sa-nav-root .san-ov .san-rock");') && !cae('roca-viva', 'js/x.js', '    var r = d.querySelector("#sa-nav-root .san-ov>.san-rock");'), 'roca-viva · buscar cualquier roca de la escena cae; su hija directa pasa');
  ok(cae('isla-solo-pide', 'apps-script/x.js', "  vozAvisoPoner_(adm, 'Tu pedido quedó pedido y ya está en proceso.', null, { nivel: 3 });"), 'isla-solo-pide · un aviso de «quedó pedido / en proceso» cae');
  ok(cae('isla-solo-pide', 'js/sa-destino.js', '    zr.appendChild(boton("Entendido", "listo", function () { leido(m); }));'), 'isla-solo-pide · un «Entendido» solo en la isla cae');
  ok(!cae('isla-solo-pide', 'apps-script/x.js', "  avisoPoner_(jefe, 'huesped_espera', { propiedad: p }, '', { nivel: 1, conv: c });"), 'isla-solo-pide · un aviso que pide algo pasa');
  ok(!cae('isla-solo-pide', 'alma/x.html', '    <button>Entendido</button>'), 'isla-solo-pide · un «Entendido» fuera de la isla pasa');
  const c1 = revisarCommit('Alma · algo con `voz.js`\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://x');
  ok(c1.malos.length === 1 && /graves/.test(c1.malos[0]), 'commit · backticks caen');
  const c2 = revisarCommit('Usa claude-sonnet-4-5 para leer\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://x');
  ok(c2.malos.length === 1 && /modelo/.test(c2.malos[0]), 'commit · un id de modelo cae');
  const c3 = revisarCommit('Alma · todo bien\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\nClaude-Session: https://x');
  ok(!c3.malos.length && !c3.avisos.length, 'commit · el pie de atribución (con «Opus 5.5») no cuenta como modelo');
  ok(revisarCommit('Arreglo sin pie').avisos.length === 1, 'commit · sin pie de atribución es aviso, no error');
  const glos = fs.readFileSync(path.join(RAIZ, 'docs/GLOSARIO.md'), 'utf8').toLowerCase();
  const fuera = GLOSARIO_EVITAR.filter((t) => glos.indexOf(t.toLowerCase()) < 0);
  ok(cae('llave', 'x.js', "const k = '" + 'sk-' + 'ant-' + 'Ab9_'.repeat(8) + "';"), 'llave · una llave de Anthropic cae');
  ok(cae('llave', 'x.js', 'tok=' + 'gh' + 'p_' + 'A1b2'.repeat(9)), 'llave · un token de GitHub cae');
  ok(REGLAS_PRIVADO.every((id) => REGLAS.some((r) => r.id === id)), 'privado · las reglas que mira «Guardar lo alcanzado» siguen existiendo');
  ok(!fuera.length, 'glosario · cada término revisado sigue en docs/GLOSARIO.md' + (fuera.length ? ' (faltan: ' + fuera.join(', ') + ')' : ''));
  return fallo;
}

const a = process.argv.slice(2);
process.exitCode = a.includes('--privado') ? privado(a[a.indexOf('--privado') + 1]) : a.includes('--prueba') ? prueba() : a.includes('--pr') ? pr() : a.includes('--todo') ? todo() : principal();
