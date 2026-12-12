/* ═══ KINDLE · LA CONFIGURACIÓN EN EL CELULAR EN INGLÉS (Juan, 9-dic-2026, specs/2026-12-09-kindle-ingles T5) ═══════════
   El inglés de lo que el Hub manda a la página del QR (alma/kindle-bienvenida.html) de un Kindle en inglés: los errores y
   avisos de la página (kindlebienvenida.js los pasa por kbTextoEn_, también los que arman lectura.js y kindlemislibros.js),
   los nombres de los temas de la Lectura que la página muestra, la asesoría de Mi tablero (saludos de Alma, tipos de
   bloque, la hoja y la carpeta nuevas) y el texto para su Claude (kmtPromptClaude_). kiDic_ (kindleidioma.js) lo junta con
   los demás. La clave es el texto en español, igual al del código; {v0}, {v1}… son los números y las direcciones que
   cambian (kbTextoEn_). Los textos fijos de la página van en el diccionario de la propia página. */
var KI_EN_CELULAR_ = {
  /* kindlebienvenida.js: el código, la sesión y los topes */
  'Este código ya se usó. En el Kindle abre Ajustes → «Configurar desde el celular»: ahí está el código nuevo.': 'This code was already used. On the Kindle, open Settings → «Set up from your phone»: the new code is there.',
  'Esta configuración es solo para un Kindle de familia.': 'This setup is only for a family Kindle.',
  'Un momento: prueba otra vez en un minuto.': 'One moment: try again in a minute.',
  'Esta página ya venció (dura 2 horas). En el Kindle abre Ajustes → «Configurar desde el celular» y escanea el código otra vez.': 'This page has expired (it lasts 2 hours). On the Kindle, open Settings → «Set up from your phone» and scan the code again.',
  'Un momento: demasiados cambios seguidos.': 'One moment: too many changes in a row.',
  'Ya probaste {n} fuentes en una hora: espera un rato.': 'You already tried {n} sources in one hour: wait a little.',

  /* lectura.js: los temas y las fuentes propias (errores con números o direcciones como {v0}) */
  'Son {v0} temas: el máximo es {v1} por semana (cada tema es un resumen más del modelo). Desmarca alguno.': 'That is {v0} topics: the most is {v1} per week. Unpick one.',
  'No encontré esa fuente.': 'I could not find that source.',
  'Escribe la dirección del sitio o de su RSS (por ejemplo, https://blog.com).': 'Type the address of the site or its RSS (for example, https://blog.com).',
  'Ya tienes {v0} fuentes: quita una antes.': 'You already have {v0} sources: remove one first.',
  'Falta la dirección (https://…) del sitio o de su RSS.': 'The address (https://…) of the site or its RSS is missing.',
  'No pude abrir {v0}.': 'I could not open {v0}.',
  'Ese RSS no trae piezas.': 'That RSS has no articles.',
  'Esa página no tiene RSS ni Atom. Busca la dirección de su feed.': 'That page has no RSS or Atom. Look for the address of its feed.',
  'El RSS que anuncia esa página no es una dirección válida.': 'The RSS that page points to is not a valid address.',
  'La página anuncia un RSS ({v0}) pero no responde con piezas.': 'The page points to an RSS ({v0}) but it does not answer with articles.',
  'Las fuentes del administrador principal se cambian con Alma.': 'The main administrator changes their sources with Alma.',

  /* lectura.js: el catálogo de temas que ve un Kindle de familia (nombre y línea) */

  /* kindlemislibros.js: Tus libros */
  'Tus libros son para un Kindle de familia.': 'Your books are for a family Kindle.',
  'Ya lo intentaste varias veces: vuelve a escanear el código más tarde.': 'You already tried several times: scan the code again later.',
  'Hoy ya se armaron muchas carpetas. Prueba mañana, por favor.': 'Many folders were already made today. Please try tomorrow.',

  /* kindlemitablero.js y kindlemislibros.js: el correo, Google y los topes */
  'Escribe tu correo de Google (el de tu cuenta de Gmail o de Google).': 'Type your Google email (the one of your Gmail or Google account).',
  'Google no me dejó armar tu carpeta ahora. Prueba otra vez en un momento.': 'Google did not let me make your folder right now. Try again in a moment.',
  'No pude compartir tu carpeta con ese correo. Revisa que sea tu cuenta de Google.': 'I could not share your folder with that email. Check that it is your Google account.',
  'Un momento: prueba otra vez.': 'One moment: try again.',

  /* kindlemitablero.js: la asesoría de Mi tablero */
  'Mi tablero es solo para un Kindle de familia.': 'My dashboard is only for a family Kindle.',
  '¡Hola{n}! Vamos a armar tu tablero: una pantalla de tu Kindle con lo que a ti te importa ver cada día. Para empezar, ¿qué te gustaría cuidar o ver avanzar esta temporada?': "Hi{n}! Let's build your dashboard: a screen on your Kindle with what matters to you every day. To start, what would you like to take care of or see grow this season?",
  'Perdón, me perdí un momento. ¿Me lo cuentas otra vez con otras palabras?': 'Sorry, I got lost for a moment. Could you tell me again in other words?',
  'Propón mi tablero con lo que ya sabes.': 'Propose my dashboard with what you already know.',
  'Escribe tu respuesta.': 'Type your answer.',
  'Ya sé bastante: toca «Propón mi tablero».': 'I know enough now: tap «Propose my dashboard».',
  'Llegamos al tope de esta asesoría: confirma la propuesta o vuelve a escanear el código más tarde.': 'We reached the limit of this session: confirm the proposal or scan the code again later.',
  'Llegamos al tope de esta asesoría por hoy. Vuelve a escanear el código más tarde.': 'We reached the limit of this session for today. Scan the code again later.',
  'Primero arma la propuesta con Alma.': 'First build the proposal with Alma.',
  'Ya armaste el tablero varias veces: vuelve a escanear el código más tarde.': 'You already built the dashboard several times: scan the code again later.',
  'Hoy ya se armaron muchos tableros. Prueba mañana, por favor.': 'Many dashboards were already made today. Please try tomorrow.',
  'Google no me dejó armar la hoja ahora. Prueba otra vez en un momento.': 'Google did not let me make the sheet right now. Try again in a moment.',
  'No pude compartir la hoja con ese correo. Revisa que sea tu cuenta de Google.': 'I could not share the sheet with that email. Check that it is your Google account.',
  'número': 'number',
  'progreso': 'progress',
  'lista': 'list',
  'texto': 'text',
  'racha': 'streak',

  /* kindlemitablero.js: la hoja y la carpeta nuevas de un Kindle en inglés (las pestañas «Datos» y «Bloques» se llaman igual) */
  'Mi tablero · anotaciones': 'My dashboard · notes',
  'fecha': 'date',
  'bloque': 'block',
  'valor': 'value',
  'nota': 'note',
  'título': 'title',
  'tipo': 'type',
  'unidad': 'unit',
  'meta': 'goal',
  'orden': 'order',
  'cómo se mide': 'how it is measured',
  'Solo el Hub cambia los bloques de Mi tablero': 'Only the Hub changes the blocks of My dashboard',

  /* kindlemitablero.js: el texto para su Claude (kmtPromptClaude_) */
  'Instrucciones para «Mi tablero»': 'Instructions for «My dashboard»',
  'Mi Kindle muestra «Mi tablero» con lo que anoto en mis bloques (abajo). Tú me ayudas a anotar con tu conexión a Google Drive: por cada dato que te cuente, crea UNA nota nueva (un archivo de texto) en mi carpeta «{carpeta}». En unos 10 minutos aparece en mi Kindle.': 'My Kindle shows «My dashboard» with what I log in my blocks (below). You help me log it with your Google Drive connection: for each piece of data I tell you, create ONE new note (a text file) in my notes folder (its id is right below). It shows up on my Kindle in about 10 minutes.',
  'Cómo crear cada nota (con la herramienta de Google Drive que crea archivos):': 'How to create each note (with the Google Drive tool that creates files):',
  '- carpeta (parentId): {id}': '- folder (parentId): {id}',
  '- título (title): AAAA-MM-DD · id-del-bloque, por ejemplo: 2026-12-02 · {id}': '- title: YYYY-MM-DD · block-id, for example: 2026-12-02 · {id}',
  '- contenido (textContent): valor | nota, por ejemplo: {ej} | después de cenar (la nota es opcional y muy corta; sin nota, solo el valor)': '- content (textContent): value | note, for example: {ej} | after dinner (the note is optional and very short; without a note, just the value)',
  '- tipo (contentMimeType): text/plain, con disableConversionToGoogleType: true': '- type (contentMimeType): text/plain, with disableConversionToGoogleType: true',
  'Mis bloques:': 'My blocks:',
  '- [{id}] {titulo} · {tipo}{como}. Valor: {valor}.': '- [{id}] {titulo} · {tipo}{como}. Value: {valor}.',
  'solo el número (en {u}) de ese día': 'just the number (in {u}) for that day',
  'solo el número de ese día': 'just the number for that day',
  'el total hasta ahora, solo el número (si no lo sabes, mira el último valor de este bloque en la pestaña «Datos» de mi hoja y súmale lo nuevo)': 'the total so far, just the number (if you do not know it, look at the last value of this block in the «Datos» tab of my sheet and add the new amount)',
  'sí, el día que lo hice': 'yes, on the day I did it',
  'una frase corta': 'a short sentence',
  'progreso hacia {m} {u}': 'progress toward {m} {u}',
  'progreso hacia {m}': 'progress toward {m}',
  'número ({u})': 'number ({u})',
  'Un buen día': 'A good day',
  'Reglas:': 'Rules:',
  '- Una nota por dato. Solo creas notas nuevas: nunca borres, cambies ni muevas archivos de la carpeta.': '- One note per piece of data. You only create new notes: never delete, change or move files in the folder.',
  '- La fecha es el día del dato (si te digo «ayer», usa la fecha de ayer).': '- The date is the day of the data (if I say «yesterday», use yesterday\'s date).',
  '- Usa solo esos ids, escritos igual. Si algo no encaja en ningún bloque, no lo anotes.': '- Use only those ids, written exactly the same. If something does not fit any block, do not log it.',
  '- Si no sé bien el valor o el día, pregúntame antes de anotar.': '- If I am not sure about the value or the day, ask me before logging.',
  '- Después de anotar, dime en una línea qué anotaste (por ejemplo: «Anoté {ej} en {titulo} para hoy»).': '- After logging, tell me in one line what you logged (for example: «Logged {ej} in {titulo} for today»).',
  '- No anotes nombres, teléfonos ni correos de otras personas.': '- Do not log names, phone numbers or emails of other people.',
  '- Si no puedes crear la nota, dime que conecte Google Drive en Ajustes → Conectores.': '- If you cannot create the note, tell me to connect Google Drive in Settings → Connectors.',
  'Mi hoja, solo para mirar lo anotado (no la edites):': 'My sheet, just to look at what was logged (do not edit it):'
};
