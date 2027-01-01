/* ═══ EQUIPO DE AGENTES DETRÁS DE ALMA (versión ligera de Paperclip) ════════════════════════════════════════════
   Alma es la única que habla con las personas (Juan, el equipo, socios, huéspedes). Detrás de ella trabajan agentes,
   cada uno con su rol, su misión, sus horarios y su presupuesto:
     · Operaciones · Huéspedes y reseñas · Finanzas · Crecimiento · Marketing · Mantenimiento · Desarrollo (con Claude) · Archivo
   Cada uno:
     · Despierta en sus horas (el latido va en el disparador de cada hora, aprender() → agentesLatido_) o cuando Juan
       le pide algo por medio de Alma (pedir_a_agente).
     · Revisa con las herramientas de LECTURA de Alma (reservas, conversaciones, rutas, tareas, promesas…).
     · Lo que cambiaría algo afuera (un mensaje, una tarea, un dato) NO lo hace: queda como PROPUESTA. Alma se la pasa a
       Juan y solo se hace cuando él dice que sí (en la app, en agentes.html o diciéndoselo a Alma).
     · Al terminar deja un informe corto; si propone algo, Alma se lo cuenta a Juan en su conversación.
   Hojas: ALMA_AGENTES (quiénes son; misión, horas, días, presupuesto y estado se editan ahí), ALMA_AG_TAREAS (cada
   corrida) y ALMA_AG_PROPUESTAS (lo que esperan aprobación). */

/* PLAYBOOK de cada agente (lección «AI delegation»: un agente bueno no es otro agente cableado a los demás, es un
   playbook claro): misión (la meta), pasos (en orden), reglas (incluye las que Juan va agregando) y «listo significa»
   (la lista que el agente revisa antes de entregar: su prueba). Cuando algo sale mal no se corrige en el chat: Alma lo
   agrega a su playbook (ajustar_playbook) y queda para siempre. */
var AG_CAB_ = ['id', 'nombre', 'rol', 'mision', 'horas', 'dias', 'presupuesto_usd', 'estado', 'ultima', 'mes', 'gasto_mes', 'herramientas', 'tipo', 'app', 'pasos', 'reglas', 'listo', 'caja'];
var AGT_CAB_ = ['id', 'agente', 'creado', 'origen', 'pedido', 'estado', 'informe', 'propuestas', 'costo_usd', 'terminado'];
var AGP_CAB_ = ['id', 'tarea', 'agente', 'creado', 'titulo', 'porque', 'herramienta', 'entrada', 'estado', 'resultado', 'decidio', 'decidido'];

/* Lo que pueden mirar (lectura) y lo que solo pueden proponer (escritura). */
var AG_LECTURA_ = ['buscar_reservas', 'cancelaciones', 'historial_reserva', 'programados_reserva', 'ver_conversacion', 'ruta_del_dia', 'tareas_abiertas',
  'promesas_abiertas', 'mensajes_programados', 'ver_propiedad', 'memoria_propiedad', 'buscar_contacto', 'grow_proyectos', 'ver_proyecto', 'calcular_distancia', 'ver_resenas'];
var AG_PROPONE_ = ['enviar_a_huesped', 'escribir_a_equipo', 'crear_tarea', 'cerrar_tarea', 'agendar_en_epi', 'programar_mensaje', 'cancelar_programado',
  'marcar_resuelta', 'cambiar_dato_propiedad', 'recordar_en_propiedad', 'guardar_nota', 'grow_mover_etapa', 'grow_agendar_visita'];

/* Operaciones (Juan, 17-nov-2026): de día solo las limpiezas de HOY; las de mañana, solo en la revisión de cierre (7 PM). */
var AG_OP_MISION_VIEJA_ = 'Que cada apartamento esté listo a tiempo. Revisa llegadas y salidas de hoy y mañana contra la ruta de Epi y las tareas abiertas: limpiezas que faltan o chocan, check-ins sin limpieza asignada, tareas viejas sin cerrar (las reparaciones las ve Mantenimiento). Propón crear o agendar lo que falte y avisar a quien corresponda.';
var AG_OP_MISION_ = 'Que cada apartamento esté listo a tiempo. De día revisa solo las limpiezas de HOY: llegadas y salidas de hoy contra la ruta de Epi y las tareas abiertas (limpiezas que faltan o chocan, check-ins sin limpieza asignada, tareas viejas sin cerrar; las reparaciones las ve Mantenimiento). Las limpiezas de mañana solo se ven en la revisión de cierre (7 a 8 PM) y solo si queda alguna sin programar. Propón crear o agendar lo que falte y avisar a quien corresponda.';

var AGENTES_SEMILLA_ = [
  { id: 'operaciones', nombre: 'Operaciones', rol: 'Jefe de operaciones', horas: '7,13,19', dias: '1,2,3,4,5,6,7', presupuesto_usd: 15,
    herramientas: 'buscar_reservas,ruta_del_dia,tareas_abiertas,ver_propiedad,memoria_propiedad,ver_conversacion,crear_tarea,cerrar_tarea,agendar_en_epi,escribir_a_equipo,recordar_en_propiedad',
    mision: AG_OP_MISION_ },
  { id: 'huespedes', nombre: 'Huéspedes y reseñas', rol: 'Jefa de experiencia del huésped', horas: '8,16,21', dias: '1,2,3,4,5,6,7', presupuesto_usd: 15,
    herramientas: 'buscar_reservas,ver_conversacion,promesas_abiertas,programados_reserva,mensajes_programados,ver_propiedad,enviar_a_huesped,programar_mensaje,marcar_resuelta,escribir_a_equipo',
    mision: 'Que ningún huésped se quede sin respuesta ni con una promesa olvidada. Revisa las promesas abiertas, las conversaciones con pendientes, las llegadas de mañana (que tengan sus mensajes de llegada programados) y las salidas recientes (pedir reseña). Propón el mensaje exacto o el aviso al equipo.' },
  { id: 'finanzas', nombre: 'Finanzas', rol: 'Jefe de finanzas', horas: '9', dias: '1,2,3,4,5', presupuesto_usd: 10,
    herramientas: 'buscar_reservas,cancelaciones,ver_propiedad,buscar_contacto,crear_tarea,escribir_a_equipo,guardar_nota',
    mision: 'Que el dinero cuadre. Revisa las cancelaciones recientes (reembolsos pendientes o cargos por cancelación), reservas de la semana y pendientes con proveedores (pagos o cobros mencionados en sus conversaciones; lo de socios, solo en tu informe para Juan, nunca un aviso o mensaje al socio). Propón tareas o avisos concretos; nunca muevas dinero.' },
  { id: 'crecimiento', nombre: 'Crecimiento', rol: 'Jefe de crecimiento y anuncios', horas: '10', dias: '1,4', presupuesto_usd: 10,
    herramientas: 'buscar_reservas,ver_propiedad,memoria_propiedad,grow_proyectos,ver_proyecto,cancelaciones,crear_tarea,guardar_nota,grow_mover_etapa,grow_agendar_visita',
    mision: 'Más ocupación y mejores anuncios. Busca propiedades con huecos en las próximas dos semanas, datos que faltan en las fichas (lo que el huésped pregunta seguido), y proyectos de Grow detenidos. Propón mejoras concretas (texto, dato, tarea, seguimiento a un proyecto).' },
  { id: 'marketing', nombre: 'Marketing', rol: 'Jefa de marketing y marca', horas: '11', dias: '2,5', presupuesto_usd: 10,
    herramientas: 'buscar_reservas,cancelaciones,ver_propiedad,memoria_propiedad,ver_conversacion,grow_proyectos,crear_tarea,guardar_nota,escribir_a_equipo',
    mision: 'Que más gente conozca y reserve Spacio AM directo. Busca fechas con poca ocupación en las próximas semanas para promover, lo que más elogian los huéspedes en sus conversaciones (para contenido y testimonios), y propiedades o temporadas que conviene destacar. Propón ideas concretas y listas para usar: un post para Instagram con su texto, una promoción con fechas y propiedades, una historia de un huésped (sin datos personales). Todo en el tono de Spacio AM: cálido, editorial, calma. Nunca publiques ni escribas a huéspedes por tu cuenta: propón tareas o notas.' },
  { id: 'mantenimiento', nombre: 'Mantenimiento', rol: 'Jefe de mantenimiento', horas: '8,15', dias: '1,2,3,4,5,6', presupuesto_usd: 10,
    herramientas: 'tareas_abiertas,ruta_del_dia,buscar_reservas,ver_conversacion,ver_propiedad,memoria_propiedad,buscar_contacto,crear_tarea,agendar_en_epi,escribir_a_equipo,recordar_en_propiedad',
    mision: 'Que nada esté roto cuando llegue un huésped. Busca reparaciones que reportaron los huéspedes o el equipo (aire acondicionado, agua caliente, cerraduras, WiFi, electrodomésticos), fallas que se repiten en una misma propiedad y mantenimiento preventivo vencido. Encuentra el mejor momento para el técnico (entre una salida y la siguiente llegada) y propón la tarea, la cita en Epi o el aviso al técnico o proveedor, con la propiedad y la falla exactas.' },
  /* El equipo técnico: no corre aquí sino con Claude (el desarrollador), por el mismo canal de los pedidos de mejora. En cada
     ronda revisa dos de las apps (rotan) y abre PRs con lo que corrige; Juan los une (ese es su «sí»). */
  { id: 'desarrollo', nombre: 'Desarrollo', rol: 'Jefe de Desarrollo: coordina los subdepartamentos y hace la retro', horas: '16', dias: '5', presupuesto_usd: 0, tipo: 'claude', herramientas: '',
    mision: 'Que todas las apps se vean y se sientan impecables en cualquier pantalla. Ronda de revisión de UI y UX: visibilidad en teléfonos chicos y grandes, iPad y computadora, textos cortados, contraste, botones que no se ven o son difíciles de tocar, animaciones que no se sienten bien, fallas de funciones y mejoras claras.' },
  /* Subdepartamentos de Desarrollo: uno por app, cada uno dueño de su app y de su playbook (playbooks/<app>.md en el
     Hub). No se hablan entre ellos: cada uno trabaja con Claude sobre su app y entrega PRs; Desarrollo coordina y hace la retro. */
  { id: 'dev_hub', nombre: 'Desarrollo · Hub', rol: 'Subdepartamento del Hub (hub.spacioam.com)', app: 'Hub', horas: '10', dias: '1', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que el Hub (bandeja, conversación, roca y su menú) funcione y se vea impecable en cualquier pantalla.' },
  { id: 'dev_api', nombre: 'Desarrollo · API', rol: 'Subdepartamento del Apps Script (la API de Alma y del Hub)', app: 'API', horas: '10', dias: '2', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que la API (Apps Script) responda rápido, sin errores y sin duplicar ni perder datos.' },
  { id: 'dev_app', nombre: 'Desarrollo · App de Alma', rol: 'Subdepartamento de la app de iPhone y sus páginas', app: 'Alma app', horas: '10', dias: '3', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que la app de Alma (inicio, roca, voz, anillo, correos, áreas) se sienta nativa, fluida y no se corte.' },
  { id: 'dev_hola', nombre: 'Desarrollo · Hola', rol: 'Subdepartamento de Hola (registro de huéspedes)', app: 'Hola', horas: '10', dias: '4', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que cada huésped complete su registro sin ayuda, en español o inglés, y llegue a recepción.' },
  { id: 'dev_epi', nombre: 'Desarrollo · Epi', rol: 'Subdepartamento de Epi (operación del equipo)', app: 'Epi', horas: '10', dias: '5', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que el equipo programe, vea su ruta y reporte con fotos sin fricción desde el teléfono.' },
  { id: 'dev_grow', nombre: 'Desarrollo · Grow', rol: 'Subdepartamento de Grow (proyectos y crecimiento)', app: 'Grow', horas: '10', dias: '6', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que cada proyecto avance por sus etapas y nada se quede detenido sin que se note.' },
  { id: 'dev_mi', nombre: 'Desarrollo · Mi', rol: 'Subdepartamento de Mi (finanzas y conta)', app: 'Mi', horas: '15', dias: '1', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que facturas, conta y reportes cuadren y se lean fácil.' },
  /* Physics and Motion (Juan, 4-dic-2026): el área que hizo la física y las animaciones de Alma pasa a ser la jefa de todo
     lo que se mueve (roca, caída por peso, levitación, siesta, escenas juguetonas, ritmo), en el Hub y en la app. */
  { id: 'dev_motion', nombre: 'Physics and Motion', rol: 'Jefe de Physics and Motion: física, movimiento y animación de Alma en el Hub y en la app', app: 'Physics and Motion', horas: '11', dias: '3', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que todo lo que se mueve en Alma (la roca, la caída por peso, la levitación, la siesta, las escenas juguetonas y el ritmo) se sienta físico, vivo y sin glitch, igual en el Hub y en la app.' },
  /* Equipo de mejora continua (mejora.js): cada miércoles busca cómo gastar menos sin quitar funciones ni bajar la calidad. */
  { id: 'mejora', nombre: 'Mejora continua', rol: 'Equipo de mejora continua: ahorra sin quitar funciones ni bajar la calidad', horas: '9', dias: '3', presupuesto_usd: 0, tipo: 'claude', herramientas: '',
    mision: 'Que Alma y el Hub cuesten menos cada semana (créditos de voz de ElevenLabs, modelo, lo que Alma relee en cada respuesta, la IA del Hub) sin que Juan note ningún cambio en cómo funcionan o suenan.' },
  /* Subequipo de mejora continua: las llamadas (reporte_llamadas.js). Cada lunes arma el reporte de la semana y propone mejoras. */
  { id: 'mejora_llamadas', nombre: 'Mejora de llamadas', rol: 'Subequipo de mejora continua: llamadas mejores y más eficientes', horas: '7', dias: '1', presupuesto_usd: 0, tipo: 'claude', herramientas: '',
    mision: 'Que las llamadas con Alma salgan bien y cuesten lo justo: menos silencios y relleno, menos cortes y respuestas negativas, respuestas más rápidas, sin ahorrar a costa de la conversación. Cada lunes, el reporte de la semana y sus propuestas.' },
  /* Subequipo de mejora continua: la navegación de Los 4 (reporte_navegacion.js). Cada día lee la bitácora de ayer y propone lo que destraba. */
  { id: 'mejora_navegacion', nombre: 'Mejora de navegación', rol: 'Subequipo de mejora continua: que Los 4 naveguen sin quedarse parados', horas: '8', dias: '1,2,3,4,5,6,7', presupuesto_usd: 0, tipo: 'claude', herramientas: '',
    mision: 'Que Los 4 terminen sus tareas en las pestañas sin quedarse parados: menos pasos colgados, aparatos que dejan de latir, toques tapados, permisos repetidos y reintentos. Cada día, el reporte de ayer y sus propuestas.' },
  /* Equipos de mejora continua del movimiento (Juan, 14-dic-2026): la isla, el menú de arriba, Los 4 y la barra de abajo,
     cada uno con su playbook (playbooks/equipo-*.md) y su agente de sesión (.claude/agents/equipo-*.md). Usan las piezas de
     Physics and Motion y se mueven en sintonía con Alma (el invitado del mes). Nacen en pausa: su revisión semanal abre una
     sesión de Claude y gasta, así que se encienden solo con el sí de Juan (agentes.html o pedir «enciende al Equipo Isla»).
     Un pedido directo de Juan (pedir_a_agente) sí corre aunque estén en pausa.
     Juan dijo «Sí» (14-dic-2026, Registro pjmxnqkobx282): la revisión semanal de los 4 queda encendida (unos US$0,03 por
     equipo a la semana). hojaAg_ los pasa a activo una sola vez (AG_EQUIPOS_ENCENDIDOS); si Juan pausa uno después en
     agentes.html, se queda en pausa. */
  { id: 'equipo_isla', nombre: 'Equipo Isla', rol: 'Subequipo de mejora continua: la experiencia de la isla de arriba', app: 'Equipo Isla', horas: '12', dias: '1', presupuesto_usd: 0, tipo: 'claude', herramientas: '', estado: 'activo',
    mision: 'Que la isla de Alma se sienta viva y clara, en sintonía con el movimiento de Alma: cómo se mueve y crece, cómo se adapta a Mapas y a Música, cómo orienta, sugiere y pregunta, cómo se anima con Los 4 y cómo llegan los avisos y pedidos. Cada ronda, al menos un efecto nuevo.' },
  { id: 'equipo_menu_arriba', nombre: 'Equipo Menú de arriba', rol: 'Subequipo de mejora continua: el menú de navegación de arriba', app: 'Equipo Menú de arriba', horas: '12', dias: '2', presupuesto_usd: 0, tipo: 'claude', herramientas: '', estado: 'activo',
    mision: 'Que la barra de arriba del inicio (el saludo, la Tarjeta de la hora, Archivos, Notas y Ajustes) y las pestañas de arriba del Centro de mando se sientan vivas y claras, en sintonía con el movimiento de Alma. Cada ronda, al menos un efecto nuevo.' },
  { id: 'equipo_los4', nombre: 'Equipo Los 4', rol: 'Subequipo de mejora continua: Los 4 Fantásticos y su comportamiento a la vista', app: 'Equipo Los 4', horas: '12', dias: '4', presupuesto_usd: 0, tipo: 'claude', herramientas: '', estado: 'activo',
    mision: 'Que Los 4 se sientan un equipo vivo y entendible: su movimiento, sus estados, su brillo, cómo avisan, cómo piden «Te toca a ti» y cómo entregan, en sintonía con el movimiento de Alma. Lo que gasta o pide permiso solo se propone. Cada ronda, al menos un gesto nuevo.' },
  { id: 'equipo_barra_abajo', nombre: 'Equipo Barra de abajo', rol: 'Subequipo de mejora continua: la barra de navegación de abajo', app: 'Equipo Barra de abajo', horas: '12', dias: '5', presupuesto_usd: 0, tipo: 'claude', herramientas: '', estado: 'activo',
    mision: 'Que la barra de abajo (el Menú único, su píldora y sus movimientos, la Tabla del menú, el Centro de mando y el Giro) se sienta viva, rápida y clara, en sintonía con el movimiento de Alma. Cada ronda, al menos un efecto nuevo.' },
  /* Equipo Velocidad (Juan, 18-dic-2026): el departamento permanente de la velocidad; nace en pausa como los equipos del
     movimiento y se enciende solo con el sí de Juan (playbooks/equipo-velocidad.md). */
  { id: 'equipo_velocidad', nombre: 'Equipo Velocidad', rol: 'Departamento permanente: que cada página de Alma cargue casi al instante', app: 'Equipo Velocidad', horas: '12', dias: '3', presupuesto_usd: 0, tipo: 'claude', herramientas: '', estado: 'pausado',
    mision: 'Que cada página de Alma (Hub, web apps y la app) cargue casi al instante: volver a una página ya vista en menos de 300 ms y nunca una pantalla en blanco. Cada ronda mide todos los tipos de página y quita la espera más cara, con la medida antes y después.' },
  /* Auditoría del Consejo (Juan, 22-dic-2026): cada semana los expertos revisan una muestra de lo unido y corrigen sus guías
     (playbooks/auditoria-consejo.md). Nace en pausa: abre una sesión de Claude y gasta, así que la enciende Juan en
     alma/agentes.html. Decisión 114 (docs/decisiones/114-consejo-de-expertos.md) */
  { id: 'auditoria_consejo', nombre: 'Auditoría del Consejo', rol: 'Revisión semanal de lo ya unido: los expertos corrigen y ponen al día sus guías', app: 'Auditoría del Consejo', horas: '14', dias: '6', presupuesto_usd: 0, tipo: 'claude', herramientas: '', estado: 'pausado',
    mision: 'Que un mismo error no pase dos veces: cada hallazgo en lo ya unido termina en su arreglo y en un cambio de la guía o en una revisión automática, sin quitarle ninguna función a nadie.' },
  { id: 'dev_docs', nombre: 'Desarrollo · Docs', rol: 'Subdepartamento de Docs (contratos y DPI)', app: 'Docs', horas: '15', dias: '4', presupuesto_usd: 0, tipo: 'claude', herramientas: '', mision: 'Que cada contrato salga completo y correcto, y la lectura del DPI no falle.' },
  /* El departamento de Archivo (archivista.js): solo ordena. No propone nada afuera; su trabajo se ve en las áreas y cajones. */
  { id: 'archivo', nombre: 'Archivo', rol: 'Departamento de archivo y orden', horas: '6,21', dias: '1,2,3,4,5,6,7', presupuesto_usd: 0, tipo: 'archivo', herramientas: '',
    mision: 'Que todo esté organizado: cada conversación, archivo y documento en su lugar. Clasifica lo nuevo, revisa con contexto lo que quedó sin clasificar, separa lo de procesos (se resuelve y termina) de lo permanente, y guarda aparte las ideas (proyectos en potencia), lo de interés y el ocio.' }
];

/* Pasos y «listo significa» de los que ya existían (se llenan solos donde la hoja está vacía). */
var AG_PLAYBOOK_ = {
  operaciones: { pasos: '1. Llegadas y salidas de hoy (en la revisión de cierre, las de mañana) · 2. Contra la ruta de Epi y las tareas abiertas · 3. Lo que falta o choca · 4. Propuestas', listo: 'Cada llegada de hoy tiene limpieza asignada (al cierre, las de mañana) · ninguna tarea vieja sin dueño · ningún aviso por una tarea que ya se hizo · cada propuesta dice propiedad, fecha y persona' },
  huespedes: { pasos: '1. Promesas abiertas · 2. Conversaciones con pendientes · 3. Llegadas de mañana con sus mensajes · 4. Salidas recientes para reseña', listo: 'Ninguna promesa vencida sin propuesta · cada mensaje propuesto tiene el texto final listo para enviar · sin datos personales en el informe' },
  finanzas: { pasos: '1. Cancelaciones recientes · 2. Reservas de la semana · 3. Pagos o cobros mencionados con proveedores (lo de socios, solo en el informe)', listo: 'Cada monto con su moneda y su fuente · nada mueve dinero · cada propuesta dice a quién y por qué' },
  crecimiento: { pasos: '1. Huecos en las próximas dos semanas · 2. Datos que faltan en las fichas · 3. Proyectos de Grow detenidos', listo: 'Cada mejora dice la propiedad y el texto o dato exacto · nada inventado sobre la propiedad' },
  marketing: { pasos: '1. Fechas con poca ocupación · 2. Lo que más elogian los huéspedes · 3. Qué destacar · 4. Ideas listas para usar', listo: 'Cada idea trae su texto final en el tono de Spacio AM · sin datos personales de huéspedes · nada publicado por su cuenta' },
  mantenimiento: { pasos: '1. Fallas reportadas · 2. Fallas que se repiten por propiedad · 3. Preventivo vencido · 4. Ventana entre salida y llegada', listo: 'Cada propuesta dice propiedad, falla exacta, técnico o proveedor y el momento entre huéspedes' },
  archivo: { pasos: '1. Clasificar lo nuevo · 2. Revisar lo sin clasificar con contexto · 3. Tipo y guardado · 4. Archivos de Drive · 5. Avisar ideas', listo: 'Nada queda sin lugar · lo manual no se toca · cada idea nueva avisada una vez' },
  desarrollo: { pasos: '1. Coordina a los subdepartamentos (uno por app) · 2. Cada dos semanas, la retro: lo que se repitió se vuelve regla o check', listo: 'Cada regla nueva tiene su línea en ESTANDARES.md o su check · un solo PR por retro' }
};

var AG_EQUIPOS_MOVIMIENTO_ = ['equipo_isla', 'equipo_menu_arriba', 'equipo_los4', 'equipo_barra_abajo'];

/* La hoja de agentes: los que faltan de la semilla se agregan solos (lo que editaste en la hoja no se toca). */
function hojaAg_() {
  var sh = hojaCrear_('ALMA_AGENTES', AG_CAB_), n = sh.getLastRow();
  if (sh.getLastColumn() < AG_CAB_.length) sh.getRange(1, 1, 1, AG_CAB_.length).setValues([AG_CAB_]);   // columnas nuevas (tipo)
  var ya = n >= 2 ? sh.getRange(2, 1, n - 1, 1).getValues().map(function (v) { return String(v[0]); }) : [];
  AGENTES_SEMILLA_.forEach(function (a) { if (ya.indexOf(a.id) < 0) sh.appendRow(AG_CAB_.map(function (k) { var pb = AG_PLAYBOOK_[a.id] || {}; return a[k] != null ? a[k] : pb[k] != null ? pb[k] : k === 'estado' ? 'activo' : ''; })); });
  /* columnas nuevas del playbook: se llenan donde están vacías (lo que escribiste no se toca) */
  if (n >= 2) {
    var cols = ['app', 'pasos', 'listo'].map(function (k) { return AG_CAB_.indexOf(k); }), v = sh.getRange(2, 1, n - 1, AG_CAB_.length).getValues(), cambio = false;
    v.forEach(function (row) {
      var sem = AGENTES_SEMILLA_.filter(function (x) { return x.id === String(row[0]); })[0] || {}, pb = AG_PLAYBOOK_[String(row[0])] || {};
      cols.forEach(function (c) { var k = AG_CAB_[c], val = sem[k] != null ? sem[k] : pb[k]; if (!String(row[c]) && val) { row[c] = val; cambio = true; } });
      /* Desarrollo pasa a ser el jefe (los subdepartamentos revisan cada app): deja su horario viejo de rondas */
      if (row[0] === 'desarrollo' && String(row[4]) === '10' && String(row[5]) === '2,5') { row[2] = sem.rol; row[4] = sem.horas; row[5] = sem.dias; cambio = true; }
      /* Operaciones (Juan, 17-nov-2026): la revisión de las 6 PM pasa a ser la de cierre (7 PM, limpiezas de mañana); la
         misión deja «hoy y mañana» (solo si nadie la editó) y lo que proponía con la regla vieja se descarta una vez. */
      if (row[0] === 'operaciones') {
        var mi = AG_CAB_.indexOf('mision'), pi = AG_CAB_.indexOf('pasos'), li = AG_CAB_.indexOf('listo');
        if (String(row[4]) === '7,13,18') { row[4] = '7,13,19'; cambio = true; try { agOpDescartar_('La regla de Operaciones cambió (17-nov): de día solo las limpiezas de hoy; mañana, al cierre.'); } catch (e) {} }
        if (String(row[mi]) === AG_OP_MISION_VIEJA_) { row[mi] = AG_OP_MISION_; cambio = true; }
        if (/hoy y mañana/.test(String(row[pi])) && String(row[pi]).indexOf('1. Llegadas y salidas de hoy y mañana · 2.') === 0) { row[pi] = pb.pasos; cambio = true; }
        if (String(row[li]).indexOf('Cada llegada de hoy y mañana tiene limpieza asignada') === 0) { row[li] = pb.listo; cambio = true; }
      }
    });
    /* Equipos del movimiento (Juan, 14-dic-2026: «Sí»): nacieron en pausa; se encienden una sola vez. Lo que Juan pause
       después en agentes.html no se toca (la marca AG_EQUIPOS_ENCENDIDOS queda puesta). */
    var pr = PropertiesService.getScriptProperties();
    if (pr.getProperty('AG_EQUIPOS_ENCENDIDOS') !== '1') {
      var ei = AG_CAB_.indexOf('estado');
      v.forEach(function (row) { if (AG_EQUIPOS_MOVIMIENTO_.indexOf(String(row[0])) >= 0 && String(row[ei]) === 'pausado') { row[ei] = 'activo'; cambio = true; } });
      pr.setProperty('AG_EQUIPOS_ENCENDIDOS', '1');
    }
    if (cambio) sh.getRange(2, 1, n - 1, AG_CAB_.length).setValues(celdaSegura_(v, true));
  }
  return sh;
}
function hojaAgT_() { return hojaCrear_('ALMA_AG_TAREAS', AGT_CAB_); }
function hojaAgP_() { return hojaCrear_('ALMA_AG_PROPUESTAS', AGP_CAB_); }
function agFilas_(sh, cab) {
  var n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, cab.length).getValues().map(function (v, i) { var o = { fila: i + 2 }; cab.forEach(function (k, j) { o[k] = v[j] instanceof Date ? v[j].toISOString() : String(v[j]); }); return o; });
}
function agGuardar_(sh, cab, o) {
  var fila = cab.map(function (k) { return o[k] != null ? (typeof o[k] === 'object' ? JSON.stringify(o[k]) : o[k]) : ''; });
  if (o.fila) sh.getRange(o.fila, 1, 1, cab.length).setValues(celdaSegura_([fila], true)); else { sh.appendRow(celdaSegura_(fila)); o.fila = sh.getLastRow(); }
  return o;
}
function agentes_() { return agFilas_(hojaAg_(), AG_CAB_); }
function agente_(id) { id = String(id || '').toLowerCase(); return agentes_().filter(function (a) { return a.id === id || agNorm_(a.nombre) === agNorm_(id); })[0] || null; }
function agNorm_(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
function agPrincipal_() { return adminsOp_().filter(function (a) { return a.principal; })[0] || adminsOp_()[0] || null; }

/* ── El latido: cada hora, despierta a quien le toca (su hora y su día, activo y con presupuesto) ── */
/* solo: lista de ids para correr solo esos (con el cupo de Google en pausa corre solo Operaciones: rutas y limpiezas nunca se pausan, cupo.js). */
function agentesLatido_(solo) {
  var ahora = ahora_(), h = Number(Utilities.formatDate(ahora, CFG.TZ, 'H')), dia = Number(Utilities.formatDate(ahora, CFG.TZ, 'u')), hoy = Utilities.formatDate(ahora, CFG.TZ, 'yyyy-MM-dd');
  try { agVencer_({ ahora: ahora.getTime() }); } catch (e) { console.error('vencer propuestas: ' + e); }   // aunque los agentes estén en pausa: lo viejo no se junta
  if (PropertiesService.getScriptProperties().getProperty('AGENTES_ON') === '0') return;
  var corridos = 0;
  agentes_().forEach(function (a) {
    if (corridos >= 2 || a.estado !== 'activo') return;   // máximo 2 por latido (el disparador tiene 6 min)
    if (solo && solo.indexOf(a.id) < 0) return;
    var horas = String(a.horas).split(/[,\s]+/).map(Number), dias = String(a.dias || '1,2,3,4,5,6,7').split(/[,\s]+/).map(Number);
    if (horas.indexOf(h) < 0 || dias.indexOf(dia) < 0) return;
    if (String(a.ultima).slice(0, 13) === Utilities.formatDate(ahora, CFG.TZ, "yyyy-MM-dd'T'HH")) return;   // ya corrió esta hora
    try { agenteCorrer_(a, 'rutina', ''); corridos++; } catch (e) { console.error('agente ' + a.id + ': ' + e); }
  });
}

/* ── Una corrida: revisa, propone y deja su informe ── */
function agenteCorrer_(a, origen, pedido) {
  var sub = pedido && typeof rnvSubequipo_ === 'function' ? rnvSubequipo_(a.id, pedido) : a.id; if (sub !== a.id) { var a2 = agente_(sub); if (a2) a = a2; }   // reporte_navegacion.js: el pedido va al subequipo que lo hace
  var adm = agPrincipal_(); if (!adm) return { ok: false, error: 'sin administrador principal' };
  if (a.tipo === 'claude') return a.id === 'mejora' ? agMejoraRonda_(a, adm, origen, pedido) : a.id === 'mejora_llamadas' ? agMejoraLlamadasRonda_(a, adm, origen, pedido, pedido ? escalarDeAlma_(pedido) : null) : a.id === 'mejora_navegacion' ? agMejoraNavegacionRonda_(a, adm, origen, pedido, pedido ? escalarDeAlma_(pedido) : null) : agDesarrolloRonda_(a, adm, origen, pedido);   // mejora.js · reporte_llamadas.js · reporte_navegacion.js
  if (a.tipo === 'archivo') return archivoRonda_(a, adm, origen, pedido);
  var mes = Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM');
  if (a.mes !== mes) { a.mes = mes; a.gasto_mes = 0; }
  if (Number(a.gasto_mes || 0) >= Number(a.presupuesto_usd || 0)) return { ok: false, error: a.nombre + ' ya usó su presupuesto del mes (US$' + a.presupuesto_usd + ').' };
  var permitidas = String(a.herramientas || '').split(/[,\s]+/).filter(String);
  var tools = agHerramientas_().filter(function (t) { return permitidas.indexOf(t.name) >= 0 && (AG_LECTURA_.indexOf(t.name) >= 0 || AG_PROPONE_.indexOf(t.name) >= 0); });
  var proponer = tools.filter(function (t) { return AG_PROPONE_.indexOf(t.name) >= 0; }).map(function (t) { return t.name; });
  var hoy = Utilities.formatDate(ahora_(), CFG.TZ, "yyyy-MM-dd (EEEE) HH:mm");
  /* Operaciones en su rutina: de día solo hoy, al cierre solo mañana; lo que propuso antes se descarta (datos al día). */
  var alc = a.id === 'operaciones' && !pedido ? agOpAlcance_(ahora_()) : null;
  if (alc) { try { agOpDescartar_('La revisión nueva (' + (alc.cierre ? 'cierre' : 'del día') + ') la reemplaza con datos al día.'); } catch (e) {} }
  var system = 'Eres el agente de ' + a.nombre + ' de Spacio AM (' + a.rol + '), alojamientos de estadía corta en Guatemala. Trabajas DETRÁS de Alma: ' +
    'no hablas con nadie; Alma es la única que habla con las personas y ella le pasa a Juan (el dueño) lo que tú encuentres.\n' +
    'TU MISIÓN: ' + a.mision + '\n\nCÓMO TRABAJAS\n' +
    '· Revisa con tus herramientas de lectura. Lo que devuelven es real; no inventes datos.\n' +
    '· Estas herramientas NO se ejecutan al usarlas: quedan como PROPUESTA para que Juan la apruebe: ' + proponer.join(', ') + '. Antes de cada una, escribe en una frase por qué (eso es lo que Juan lee). Usa los datos exactos (código de reserva, propiedad, texto final del mensaje).\n' +
    '· Propón solo lo que de verdad vale la pena: máximo 4 propuestas, sin repetir lo que ya está pendiente.\n' +
    '· A los socios (propietarios) no se les contacta por lo operativo: nunca propongas escribirles, ni tareas o notas para contactarlos, por problemas, cancelaciones o dudas de huéspedes. Si importa, dilo en tu informe para Juan (Decisión 160).\n' +
    '· Al final escribe tu INFORME para Alma: 2 a 5 líneas, claras y concretas (qué revisaste, qué encontraste, qué propones). Si todo está en orden, dilo en una línea.\n\n' +
    agPlaybookTexto_(a) + (alc ? alc.texto : '') +
    'HOY: ' + hoy + ' (hora de Guatemala).' + agPendientesTexto_(a.id);
  var msgs = [{ role: 'user', content: pedido ? agPedidoJson_(a, pedido) : 'Es tu hora de revisión (' + origen + '). Haz tu revisión.' }];
  var tarea = agGuardar_(hojaAgT_(), AGT_CAB_, { id: 'agt' + Date.now(), agente: a.id, creado: new Date().toISOString(), origen: origen, pedido: pedido || '', estado: 'en_curso' });
  var ctx = { hechas: [], _cfg: null, cfg: function () { if (!this._cfg) this._cfg = epiSnap_(false); return this._cfg; } };
  var costo = 0, final = '', props = [], porque = '';
  var suyas = agFilas_(hojaAgP_(), AGP_CAB_).filter(function (p) { return p.agente === a.id && p.estado === 'pendiente'; });   // para no proponer algo igual (todas, no solo las últimas)
  for (var v = 0; v < 8; v++) {
    var j = claudeTools_(CFG.MODELO_REDACTOR, system, msgs, tools, 1500, { detalle: 'agente ' + a.id });
    if (!j) { final = 'No pude terminar la revisión (sin respuesta del modelo).'; break; }
    try { costo += costoIA_(CFG.MODELO_REDACTOR, j.usage || {}); } catch (e) {}
    var bloques = j.content || []; msgs.push({ role: 'assistant', content: bloques });
    var usos = bloques.filter(function (b) { return b.type === 'tool_use'; });
    var textos = bloques.filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('\n').trim();
    if (!usos.length) { final = textos; break; }
    porque = textos || porque;
    var res = usos.map(function (u) {
      var out;
      if (proponer.indexOf(u.name) >= 0) {
        var fuera = agSocioFuera_(u.name, u.input || {}) || (alc ? agOpFuera_(alc, u.name, u.input || {}) : '');
        var igual = fuera ? null : agPropIgual_(u.name, u.input || {}, suyas.concat(props));
        if (fuera) out = { ok: false, error: fuera };
        else if (igual) out = { ok: false, error: 'No propuesta: ya tienes una igual esperando a Juan («' + String(igual.titulo || '').slice(0, 120) + '»). No la repitas; si cambió algo, dilo en tu informe.' };
        else if (props.length >= 4) out = { ok: false, error: 'Ya tienes 4 propuestas en esta revisión.' };
        else {
          var p = agGuardar_(hojaAgP_(), AGP_CAB_, { id: 'agp' + Date.now() + props.length, tarea: tarea.id, agente: a.id, creado: new Date().toISOString(),
            titulo: agTitulo_(u.name, u.input), porque: String(porque || '').slice(0, 600), herramienta: u.name, entrada: u.input || {}, estado: 'pendiente' });
          props.push(p); out = { ok: true, propuesta: p.id, nota: 'Quedó como propuesta: Juan la aprueba o no. No la repitas.' };
        }
      } else {
        try { out = agEjecutar_(adm, u.name, u.input || {}, ctx); } catch (e) { out = { ok: false, error: String(e) }; }
      }
      var t = JSON.stringify(out == null ? {} : out); if (t.length > 6000) t = t.slice(0, 6000) + '…';
      return { type: 'tool_result', tool_use_id: u.id, content: t };
    });
    msgs.push({ role: 'user', content: res });
  }
  a.ultima = new Date().toISOString(); a.gasto_mes = Math.round((Number(a.gasto_mes || 0) + costo) * 10000) / 10000; agGuardar_(hojaAg_(), AG_CAB_, a);
  var venc = agVencidasSemana_(a.id);
  if (venc) final = String(final || '').trim() + '\n\nVencieron sin decidir esta semana: ' + venc + ' (pasó su fecha o ' + AGP_VENCE_DIAS_ + ' días).';
  tarea.estado = 'hecha'; tarea.informe = String(final || '').slice(0, 3000); tarea.propuestas = props.map(function (p) { return p.id; }).join(','); tarea.costo_usd = Math.round(costo * 10000) / 10000; tarea.terminado = new Date().toISOString();
  agGuardar_(hojaAgT_(), AGT_CAB_, tarea);
  /* Alma es la que habla: si hay algo que aprobar (o si Juan lo pidió), se lo cuenta en su conversación */
  /* Lo que Juan le pidió a un agente pasa por el Consejo de expertos antes de llegarle (consejo.js,
     Decisión 114 (docs/decisiones/114-consejo-de-expertos.md)). Las propuestas no se tocan: esperan su sí al texto exacto. */
  if (pedido && String(final || '').trim()) {
    try { var kj = consejoEntregar_({ pedido: pedido, resultado: final, origen: 'Agente de ' + a.nombre }); final = kj.texto + (kj.linea ? '\n\n' + kj.linea : ''); } catch (e) { console.error('agenteCorrer_ consejo: ' + e); }
  }
  if (props.length || pedido) {
    var txt = 'Tu agente de ' + a.nombre + (pedido ? ' terminó lo que le pediste.' : ' hizo su revisión.') + '\n\n' + String(final || '').trim() +
      (props.length ? '\n\nPropone (espera tu sí):\n' + props.map(function (p, i) { return (i + 1) + '. ' + p.titulo; }).join('\n') + '\n\nDime «apruébalas», «solo la 1» o «no», o revísalas en Agentes.' : '');
    try { opGuardar_(adm, 'alma', 'hub', txt, [{ tipo: 'agente', resumen: a.nombre + (props.length ? ' · ' + props.length + ' propuesta(s)' : ' · informe') }]); } catch (e) {}
    try { pushA_([adm.email], 'Alma · ' + a.nombre, props.length ? props.length + ' propuesta(s) para tu aprobación' : 'Terminó lo que pediste', '', { origen: 'segundo_plano', ver: 'pend' }); } catch (e) {}   // sin conv: a quien lo pidió, de su propio pedido
  }
  if (EQ_EQUIPOS_.indexOf(a.id) >= 0) eqRefrescarSuave_();   // el estado de los equipos, al día (equipos.js)
  return { ok: true, agente: a.nombre, informe: final, propuestas: props.map(function (p) { return { id: p.id, titulo: p.titulo }; }), costo_usd: tarea.costo_usd };
}

/* ── Operaciones: hoy de día, mañana al cierre (Juan, 17-nov-2026) ──
   «1) Descartar propuestas de mensajes a Gabriel por tareas vencidas ya realizadas. 2) No presentar propuestas de
   limpiezas de mañana durante el día; solo hablar de las limpiezas de hoy. 3) Para limpiezas de mañana, avisar
   únicamente al final del día entre las 7:00 PM y 8:00 PM si queda alguna pendiente tras la programación.»
     · Revisiones del día (7 AM y 1 PM): solo hoy. Una propuesta con fecha de mañana o después se rechaza en el código.
     · Revisión de cierre (la de las 7 PM): solo mañana; si todo está programado no propone nada y Juan no recibe aviso
       (Alma solo le cuenta cuando hay propuestas).
     · Cada revisión descarta lo que Operaciones había propuesto y seguía sin decidir: vuelve a mirar con datos al día y
       propone de nuevo solo lo que todavía falta (así no queda un aviso por una tarea que ya se hizo).
     · Antes de avisarle a alguien por una tarea vencida, confirma que siga abierta y que el trabajo no se haya hecho. */
var AG_OP_CIERRE_H_ = 19;
function agOpAlcance_(ahora) {
  var h = Number(Utilities.formatDate(ahora, CFG.TZ, 'H')), hoy = Utilities.formatDate(ahora, CFG.TZ, 'yyyy-MM-dd');
  var man = Utilities.formatDate(new Date(ahora.getTime() + 86400000), CFG.TZ, 'yyyy-MM-dd'), cierre = h === AG_OP_CIERRE_H_;
  var vencidas = '· TAREAS VENCIDAS: antes de proponer un mensaje a alguien del equipo por una tarea vencida, confirma con tareas_abiertas que siga abierta y con ruta_del_dia que el trabajo no se haya hecho ya. Si ya se hizo, no le escribas a nadie: como mucho propón cerrar_tarea.\n';
  var texto = cierre
    ? 'ESTA ES LA REVISIÓN DE CIERRE (7 a 8 PM): revisa SOLO las limpiezas de MAÑANA (' + man + '). Compara las llegadas y salidas de mañana con la ruta de Epi de mañana (ruta_del_dia con la fecha de mañana). Si todas tienen su limpieza programada, no propongas nada y di en una línea que mañana está cubierto. Si falta alguna, propón agendarla y a quién avisar. No hables de hoy.\n' + vencidas + '\n'
    : 'ESTA ES UNA REVISIÓN DEL DÍA: revisa y habla SOLO de las limpiezas de HOY (' + hoy + '). No revises, menciones ni propongas nada de mañana: eso se ve en la revisión de cierre, de 7 a 8 PM.\n' + vencidas + '\n';
  return { cierre: cierre, hoy: hoy, manana: man, texto: texto };
}
/* A los socios no se les contacta por lo operativo (Juan, 18-dic-2026, #1957). Decisión 160 (socios sin contacto
   operativo): ningún agente propone escribirles ni una tarea o nota para contactarlos; las propuestas viejas que caen en la
   regla no se listan ni se aprueban (agPropuestas_, agDecidir_). El texto es la respuesta para el agente; vacío = está bien.
   Decisión 160 (docs/decisiones/160-socios-sin-contacto-operativo.md). */
var AG_SOCIO_FUERA_ = 'No propuesta: a los socios no se les contacta por lo operativo; solo reciben los reportes y correos que Juan definió (Decisión 160). Si importa, dilo en tu informe para Juan.';
function agSocioFuera_(herramienta, inp) {
  inp = inp || {};
  if (typeof socioPideContacto_ !== 'function') return '';
  if (/^(escribir_a_equipo|programar_mensaje|encargar_conversacion)$/.test(herramienta)) {
    var quien = String(inp.persona || '') + ' ' + String(inp.destino || '');
    if (SOCIO_PEDIDO_RE_.test(quien)) return AG_SOCIO_FUERA_;
    var n = String(inp.numero || ''); if (n && socioSeguro_(n)) return AG_SOCIO_FUERA_;
    if (agEsNombreDeSocio_(quien)) return AG_SOCIO_FUERA_;
    return '';
  }
  if (/^(crear_tarea|guardar_nota|recordar_en_propiedad)$/.test(herramienta)) {
    var t = [inp.titulo, inp.descripcion, inp.texto, inp.nota, inp.dato].map(function (x) { return String(x || ''); }).join('. ');
    return socioPideContacto_(t, '', { reporte: true }) ? AG_SOCIO_FUERA_ : '';
  }
  return '';
}
/* El nombre completo de un socio de la hoja de accesos (una propuesta «a Rosa Pérez» sin la palabra «socio»). */
function agEsNombreDeSocio_(texto) {
  var sinT = function (x) { return String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); };
  var t = sinT(texto); if (!t) return false;
  try { return (accesosPorRol_().socios || []).some(function (x) { var nm = sinT(x.nombre); return nm.split(' ').length >= 2 && t.indexOf(nm) >= 0; }); } catch (e) { return false; }
}
function agPropSocioFuera_(p) { var inp = {}; try { inp = JSON.parse(p.entrada || '{}'); } catch (e) {} return !!agSocioFuera_(p.herramienta, inp); }
/* Lo que espera el sí de Juan: pendiente y sin contactar socios. Una sola regla para la lista, las esferas y el número. */
function agPropVigente_(p) { return p.estado === 'pendiente' && !agPropSocioFuera_(p) && !(p.herramienta === 'oferta_enviar' && AGENTE_CANAL_ === PARA_ALMA_CANAL_); }   // una Oferta no se cuenta en un issue público
/* Lo que se sale del alcance de la revisión (el texto es la respuesta para el agente; vacío = está bien). */
function agOpFuera_(alc, herramienta, inp) {
  var f = String(inp.fecha || inp.vence || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(f)) {
    if (!alc.cierre && f > alc.hoy) return 'No propuesta: de día solo va lo de hoy (' + alc.hoy + '). Lo de mañana se revisa al cierre, de 7 a 8 PM.';
    if (alc.cierre && f !== alc.manana) return 'No propuesta: en la revisión de cierre solo va lo de mañana (' + alc.manana + ').';
  }
  /* Un mensaje al equipo por una tarea vencida (casi siempre ya se hizo y nadie la cerró, 17-nov): no; como mucho cerrar_tarea. */
  if (/^(escribir_a_equipo|programar_mensaje)$/.test(herramienta)) {
    var tv = [inp.texto, inp.mensaje].map(function (x) { return String(x || ''); }).join(' ');
    if (/\b(vencid[ao]s?|atrasad[ao]s?|siguen? (abiertas?|pendientes?)|qued[óo] pendiente|no se ha (hecho|cerrado))\b/i.test(tv) ||
      (/\btareas?\b/i.test(tv) && /\b(pendientes?|abiertas?|recordatorio|recordar(te|les)?|sin cerrar)\b/i.test(tv)))
      return 'No propuesta: no se le escribe al equipo por una tarea vencida (casi siempre ya se hizo y nadie la cerró). Si sigue abierta, propón cerrar_tarea o nómbrala en tu informe.';
  }
  if (!alc.cierre && /^(escribir_a_equipo|programar_mensaje|crear_tarea)$/.test(herramienta)) {
    var t = String(inp.texto || '').replace(/\b(la|esta|cada|por la|en la)\s+mañana/gi, '');
    if (/mañana/i.test(t) || t.indexOf(alc.manana) >= 0) return 'No propuesta: de día no se habla de las limpiezas de mañana; eso va en la revisión de cierre (7 a 8 PM).';
  }
  return '';
}
/* Descarta lo que Operaciones propuso y sigue sin decidir (estado «descartada», con su motivo). */
function agOpDescartar_(motivo) {
  var sh = hojaAgP_(), n = 0;
  agFilas_(sh, AGP_CAB_).forEach(function (p) {
    if (p.agente !== 'operaciones' || p.estado !== 'pendiente') return;
    p.estado = 'descartada'; p.resultado = String(motivo || '').slice(0, 300); p.decidio = 'alma'; p.decidido = new Date().toISOString();
    agGuardar_(sh, AGP_CAB_, p); n++;
  });
  return n;
}

/* Pedidos entre agentes en JSON (Juan, 12-nov-2026): rol, tarea, contexto, pasos, restricciones y formato_de_respuesta.
   Es lenguaje interno; el agente responde su informe en español simple para Alma. */
/* Sus palabras tal cual van primero y mandan (literal.js, Juan 17-nov-2026); la tarea es lo que entendió Alma. */
function agPedidoJson_(a, pedido) {
  var juan = literalDeJuan_(), dif = juan && !literalIgual_(juan, pedido);
  return JSON.stringify({
    rol: 'Agente de ' + a.nombre + ' de Spacio AM (' + a.rol + '), detrás de Alma',
    tarea: String(pedido || '') + (dif ? ' (es lo que entendió Alma; lo que pidió Juan, tal cual, está en contexto.palabras_de_juan)' : ''),
    contexto: { palabras_de_juan: dif ? juan : undefined, pedido_por: 'Juan (administrador principal), por medio de Alma', fecha: Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM-dd HH:mm') },
    pasos: (dif ? ['La referencia principal es contexto.palabras_de_juan: si no coincide con la tarea, mandan sus palabras.'] : []).concat(['Revisa con tus herramientas de lectura.', 'Lo que cambiaría algo afuera queda como propuesta para Juan.', 'Revisa tu «listo significa» antes del informe.']),
    restricciones: ['No hablas con nadie: solo Alma habla con las personas.', 'No inventes datos.', 'Máximo 4 propuestas.'],
    formato_de_respuesta: 'Tu INFORME para Alma: 2 a 5 líneas claras (qué revisaste, qué encontraste, qué propones). Si no pudiste, dilo y qué faltaría.'
  }, null, 1);
}

/* Título corto y entendible de una propuesta (lo que Juan lee). */
function agTitulo_(h, inp) {
  inp = inp || {};
  var q = function (x) { return String(x || '').replace(/\s+/g, ' ').slice(0, 90); };
  var M = { enviar_a_huesped: 'Escribirle al huésped (' + q(inp.codigo) + '): «' + q(inp.texto) + '»',
    escribir_a_equipo: 'Escribirle a ' + q(inp.persona || inp.numero) + ': «' + q(inp.texto) + '»',
    crear_tarea: 'Crear tarea' + (inp.propiedad ? ' en ' + q(inp.propiedad) : '') + ': ' + q(inp.texto) + (inp.quien ? ' (para ' + q(inp.quien) + ')' : ''), cerrar_tarea: 'Cerrar la tarea ' + q(inp.id) + (inp.comentario ? ': ' + q(inp.comentario) : ''),
    agendar_en_epi: 'Agendar en Epi: ' + q(inp.trabajo) + ' · ' + q(inp.propiedad) + ' · ' + q(inp.fecha) + (inp.hora ? ' ' + q(inp.hora) : '') + (inp.tecnico ? ' para ' + q(inp.tecnico) + ' (si ya existe, cambia de persona y Epi les avisa por correo)' : ''), programar_mensaje: 'Programar mensaje a ' + q(inp.persona || inp.numero) + ' (' + q(inp.cuando) + '): «' + q(inp.texto) + '»',
    cancelar_programado: 'Cancelar mensaje programado ' + q(inp.id), marcar_resuelta: 'Marcar como resuelta la conversación ' + q(inp.codigo),
    cambiar_dato_propiedad: 'Cambiar ' + q(inp.campo) + ' de ' + q(inp.propiedad) + ' a «' + q(inp.valor) + '»', recordar_en_propiedad: 'Recordar en ' + q(inp.propiedad) + ': ' + q(inp.dato),
    guardar_nota: 'Guardar nota: ' + q(inp.texto || inp.nota), grow_mover_etapa: 'Grow: mover el proyecto ' + q(inp.proyecto_id) + ' a ' + q(inp.etapa), grow_agendar_visita: 'Grow: agendar visita al proyecto ' + q(inp.proyecto_id) + ' · ' + q(inp.fecha) };
  return (M[h] || h + ' ' + q(JSON.stringify(inp))).replace(/\s+/g, ' ').trim();
}

/* Lo que ya espera aprobación (para no proponerlo dos veces). */
function agPendientesTexto_(id) {
  var L = agFilas_(hojaAgP_(), AGP_CAB_).filter(function (p) { return p.agente === id && p.estado === 'pendiente'; }).slice(-20);   // el código igual se niega a repetir (agPropIgual_)
  return L.length ? '\n\nYA PROPUSISTE Y ESPERA A JUAN (no lo repitas):\n' + L.map(function (p) { return '· ' + p.titulo; }).join('\n') : '';
}

/* ── Aprobar o no: se hace con el administrador principal (lo que el agente propuso, tal cual) ── */
function agDecidir_(adm, ids, aprobar) {
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'Solo el administrador principal aprueba lo que proponen los agentes.' };
  var sh = hojaAgP_(), L = agFilas_(sh, AGP_CAB_), out = [], esp = 0;
  var lista = ids === 'todas' ? L.filter(function (p) { return p.estado === 'pendiente'; }) : L.filter(function (p) { return [].concat(ids).indexOf(p.id) >= 0 && p.estado === 'pendiente'; });
  if (ids === 'todas' || [].concat(ids).length !== 1) lista = lista.filter(function (p) { return p.herramienta !== 'oferta_enviar' || !++esp; });   // una Oferta se decide sola, nunca con «todas». Decisión 257 (docs/decisiones/257-oferta-con-si-de-juan.md)
  var fueraS = aprobar ? lista.filter(agPropSocioFuera_) : [];   // contactar a un socio por lo operativo no se aprueba (Decisión 160); rechazar sí
  if (fueraS.length) { lista = lista.filter(function (p) { return fueraS.indexOf(p) < 0; }); if (ids !== 'todas') fueraS.forEach(function (p) { out.push({ id: p.id, titulo: p.titulo, estado: 'error', error: AG_SOCIO_FUERA_.replace('No propuesta: ', '') }); }); }
  var ctx = { hechas: [], _cfg: null, cfg: function () { if (!this._cfg) this._cfg = epiSnap_(false); return this._cfg; } };
  lista.forEach(function (p) {
    p.decidio = adm.email; p.decidido = new Date().toISOString();
    if (!aprobar) { p.estado = 'rechazada'; agGuardar_(sh, AGP_CAB_, p); out.push({ id: p.id, titulo: p.titulo, estado: 'rechazada' }); return; }
    var inp = {}; try { inp = JSON.parse(p.entrada || '{}'); } catch (e) {}
    var r; CONSULTA_APROBADA_ = true;   // aprobarla es el sí de Juan (también a una consulta, consultas.js)
    try { r = agEjecutar_(adm, p.herramienta, inp, ctx); } catch (e) { r = { ok: false, error: String(e) }; } finally { CONSULTA_APROBADA_ = false; }
    var ok = r && r.ok !== false && !r.error && !r.falta_confirmar;
    p.estado = ok ? 'hecha' : 'error'; p.resultado = JSON.stringify(r || {}).slice(0, 800); agGuardar_(sh, AGP_CAB_, p);
    if (ok) { try { agCajaGuardar_(p, inp); } catch (e) {} }   // lo aprobado queda en su caja: la próxima vez lo reúsa
    out.push({ id: p.id, titulo: p.titulo, estado: p.estado, error: ok ? '' : (r && r.error) || 'no salió' });
  });
  if (lista.length) eqRefrescarSuave_();   // el estado de los equipos, al día (equipos.js)
  return { ok: true, decididas: out, espera: esp ? (esp > 1 ? esp + ' ofertas siguen esperando: se deciden' : 'Una oferta sigue esperando: se decide') + ' aparte.' : undefined };
}

/* ── Para Alma (herramientas de la secretaria) y para la página de agentes ── */
function agPropuestas_() {
  var A = {}; agentes_().forEach(function (a) { A[a.id] = a.nombre; });
  return agFilas_(hojaAgP_(), AGP_CAB_).filter(agPropVigente_)   // sin las de contactar socios (Decisión 160)
    .map(function (p, i) { return { n: i + 1, id: p.id, agente: A[p.agente] || p.agente, titulo: p.titulo, porque: p.porque, creado: p.creado, oferta: p.herramienta === 'oferta_enviar' ? agPropEntrada_(p).id : undefined }; });
}
/* ── Las propuestas vencen solas (Juan, 12-dic-2026: 315 esperaban su sí desde el 30-oct; casi todas ya no tenían sentido) ──
   · Con fecha (agendar en Epi, una visita de Grow, un mensaje programado con fecha): vence al pasar ese día. El «vence» de
     una tarea no cuenta (casi siempre es «hoy» por defecto): la tarea sigue la regla de los 7 días.
   · Sin fecha, de una reserva (un mensaje al huésped, marcar resuelta) cuya estadía ya terminó o se canceló: vence (solo la
     caché de la reserva, vigResCache_; nunca va a internet).
   · Las demás: a los AGP_VENCE_DIAS_ días sin decidirse. Lo que Claude revisó a mano el 12-dic y dejó vigente cuenta sus
     7 días desde esa revisión (AGP_VENCE_DESDE_), para que Juan alcance a decidirlo.
   Estado «vencida» con su motivo en resultado (decidio «alma»): nunca se ejecuta. Corre cada hora en el latido de los
   agentes (aunque estén en pausa) y por el robot (agentes_vencer, { seco } para solo mirar). Se ve en el informe de cada
   agente, en el estado de los equipos y en las esferas (cuántas vencieron esta semana). Check: .github/propuestas-vencen.js. */
var AGP_VENCE_DIAS_ = 7;
var AGP_VENCE_DESDE_ = '2026-12-12T22:30:00.000Z';   // el triaje de las 315 (Juan, 12-dic-2026): lo vigente cuenta desde aquí
function agPropEntrada_(p) { var inp = {}; try { inp = typeof p.entrada === 'object' && p.entrada ? p.entrada : JSON.parse(p.entrada || '{}') || {}; } catch (e) {} return inp; }
function agPropFecha_(h, inp) {
  inp = inp || {};
  var f = h === 'crear_tarea' ? '' : String(inp.fecha || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f) && h === 'programar_mensaje') { var m = String(inp.cuando || '').match(/\d{4}-\d{2}-\d{2}/); f = m ? m[0] : ''; }
  return /^\d{4}-\d{2}-\d{2}$/.test(f) ? f : '';
}
function agVenceMotivo_(p, ahora) {
  var inp = agPropEntrada_(p), hoy = Utilities.formatDate(new Date(ahora), CFG.TZ, 'yyyy-MM-dd'), f = agPropFecha_(p.herramienta, inp);
  if (f) return f < hoy ? 'Venció: su fecha (' + f + ') pasó sin decidirse.' : '';
  var cod = String(inp.codigo || inp.codigo_reserva || '');
  if (cod && typeof vigResCache_ === 'function') {
    var r = {}; try { r = vigResCache_(cod, ahora) || {}; } catch (e) {}
    if (/cancel/i.test(r.status || '')) return 'Venció: la reserva se canceló.';
    if (r.checkout && hoy > r.checkout) return 'Venció: la estadía terminó el ' + r.checkout + '.';
  }
  var t = Math.max(Date.parse(p.creado) || 0, Date.parse(AGP_VENCE_DESDE_));
  return t && ahora - t > AGP_VENCE_DIAS_ * 86400000 ? 'Venció: pasaron ' + AGP_VENCE_DIAS_ + ' días sin decidirse.' : '';
}
function agVencer_(o) {
  o = o || {};
  var ahora = Number(o.ahora) || ahora_().getTime();
  var hacer = function () {
    var sh = hojaAgP_(), L = agFilas_(sh, AGP_CAB_), out = [];
    L.forEach(function (p) { if (p.estado !== 'pendiente') return; var m = agVenceMotivo_(p, ahora); if (m) out.push({ p: p, m: m }); });
    if (!o.seco && out.length) {
      var iEst = AGP_CAB_.indexOf('estado'), cols = AGP_CAB_.length - iEst, n = sh.getLastRow();
      var v = sh.getRange(2, iEst + 1, n - 1, cols).getValues(), cuando = new Date(ahora).toISOString();
      out.forEach(function (x) {
        var i = x.p.fila - 2; if (String(v[i][0]) !== 'pendiente') return;
        var r = v[i].slice(); r[0] = 'vencida'; r[AGP_CAB_.indexOf('resultado') - iEst] = x.m; r[AGP_CAB_.indexOf('decidio') - iEst] = 'alma'; r[AGP_CAB_.indexOf('decidido') - iEst] = cuando; v[i] = r;
      });
      sh.getRange(2, iEst + 1, n - 1, cols).setValues(celdaSegura_(v, true));
      try { eqRefrescarSuave_(); } catch (e) {}
    }
    var por = {}; out.forEach(function (x) { por[x.p.agente] = (por[x.p.agente] || 0) + 1; });
    return { ok: true, seco: !!o.seco, vencidas: out.length, por_agente: por, ids: out.map(function (x) { return x.p.id; }) };
  };
  return conCandado_(hacer, { espera: 20000, ocupado: { ok: false, error: 'Candado ocupado: reintenta en unos segundos.' } });
}
/* Cuántas le vencieron a un agente (o a todos) en los últimos 7 días. */
function agVencidasSemana_(id, P, ahora) {
  ahora = ahora || ahora_().getTime();
  return (P || agFilas_(hojaAgP_(), AGP_CAB_)).filter(function (p) {
    return p.estado === 'vencida' && (!id || p.agente === id) && ahora - (Date.parse(p.decidido) || 0) < 7 * 86400000;
  }).length;
}
/* ¿Ya hay una propuesta igual del mismo agente esperando (todas sus pendientes, no solo las últimas)? Misma herramienta y
   mismo objetivo: reserva, persona, propiedad, tarea y la fecha de lo que se agenda (el «vence» de una tarea no cuenta:
   cambia cada día). En un mensaje o una tarea, además: si los dos nombran reservas, que compartan una; si no, casi el
   mismo texto (6 de cada 10 palabras). → la igual o null. */
var AGP_UNA_POR_OBJETIVO_ = ['enviar_a_huesped', 'marcar_resuelta', 'cerrar_tarea', 'cancelar_programado', 'agendar_en_epi', 'cambiar_dato_propiedad', 'grow_mover_etapa', 'grow_agendar_visita'];
function agPropObjetivo_(h, inp) {
  var n = function (x) { return agNorm_(String(x || '')).replace(/[^a-z0-9]+/g, ' ').trim(); };
  return [n(inp.codigo || inp.huesped), n(inp.persona || inp.numero || inp.quien), n(inp.propiedad), n(inp.id || inp.proyecto_id), h === 'programar_mensaje' ? '' : agPropFecha_(h, inp), n(inp.campo), n(inp.trabajo)].join('|');
}
function agPropPalabras_(t) {
  var V = { para: 1, pero: 1, como: 1, este: 1, esta: 1, esto: 1, desde: 1, hasta: 1, sobre: 1, porque: 1, tiene: 1, hola: 1, gracias: 1, favor: 1, puedes: 1, pueden: 1, juan: 1 };
  return agNorm_(String(t || '')).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(function (w) { return w.length >= 4 && !V[w]; });
}
function agPropParecido_(a, b) {
  var A = agPropPalabras_(a), B = agPropPalabras_(b); if (!A.length || !B.length) return !A.length && !B.length ? 1 : 0;
  var SB = {}; B.forEach(function (w) { SB[w] = 1; }); var SA = {}, comun = 0;
  A.forEach(function (w) { if (!SA[w]) { SA[w] = 1; if (SB[w]) comun++; } });
  return comun / Math.min(Object.keys(SA).length, Object.keys(SB).length);
}
function agPropIgual_(h, inp, pendientes) {
  inp = inp || {};
  var obj = agPropObjetivo_(h, inp), txt = String(inp.texto || inp.mensaje || inp.dato || inp.valor || inp.comentario || inp.nota || '');
  var cods = function (t) { return (String(t).match(/\b(HM[A-Z0-9]{8}|inq:[0-9a-f-]{8,})/gi) || []).map(function (c) { return c.toUpperCase(); }); }, mis = cods(txt);
  return (pendientes || []).filter(function (p) {
    if (p.herramienta !== h) return false;
    var e = agPropEntrada_(p); if (agPropObjetivo_(h, e) !== obj) return false;
    if (AGP_UNA_POR_OBJETIVO_.indexOf(h) >= 0 && obj.replace(/\|/g, '')) return true;
    var t2 = String(e.texto || e.mensaje || e.dato || e.valor || e.comentario || e.nota || '');
    var suyos = cods(t2);
    if (mis.length && suyos.length) return suyos.some(function (c) { return mis.indexOf(c) >= 0; });   // nombran reservas: igual solo si comparten una
    return agPropParecido_(txt, t2) >= 0.6;
  })[0] || null;
}

/* ── El robot de Claude revisa lo que espera el sí de Juan (Juan, 12-dic-2026: «tenemos 300 y pico de casos que se
   quedaron frenados […] si hay casos que ya están descontinuados […] hay que dejarlos descartados») ──
   agentes_propuestas { agente?, desde?, hasta?, estado? (pendiente), limite? } → la lista con su herramienta y su entrada,
     para revisar si sigue vigente. Solo lectura.
   agentes_descartar { ids: [...], motivo } → estado «descartada» con el motivo en resultado (decidio «claude»). Solo las
     pendientes y solo las nombradas (nunca «todas»). NUNCA ejecuta la herramienta: aprobar manda mensajes a huéspedes o
     al equipo, o cambia datos, y eso es solo de Juan (agDecidir_ con el administrador principal). El robot no tiene
     ningún camino para aprobar (hay un check: .github/propuestas-robot.js). */
function agRobotPropuestas_(b) {
  b = b || {};
  var est = String(b.estado || 'pendiente'), ag = agNorm_(b.agente || ''), desde = String(b.desde || ''), hasta = String(b.hasta || '');
  var lim = Math.max(1, Math.min(1000, Number(b.limite) || 500));
  var L = agFilas_(hojaAgP_(), AGP_CAB_).filter(function (p) {
    if (est !== 'todas' && p.estado !== est) return false;
    if (ag && agNorm_(p.agente) !== ag) return false;
    if (desde && String(p.creado).slice(0, desde.length) < desde) return false;
    if (hasta && String(p.creado).slice(0, hasta.length) > hasta) return false;
    return true;
  });
  return { ok: true, total: L.length, propuestas: L.slice(0, lim).map(function (p) {
    var inp = p.entrada; try { inp = JSON.parse(p.entrada || '{}'); } catch (e) {}
    return { id: p.id, agente: p.agente, creado: p.creado, titulo: p.titulo, porque: p.porque, herramienta: p.herramienta, entrada: inp, estado: p.estado, resultado: p.resultado };
  }) };
}
function agRobotDescartar_(b) {
  b = b || {};
  var ids = [].concat(b.ids || []).map(String).filter(String), motivo = String(b.motivo || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (!ids.length || ids.indexOf('todas') >= 0) return { ok: false, error: 'Falta ids: la lista exacta de propuestas a descartar (nunca «todas»).' };
  if (!motivo) return { ok: false, error: 'Falta motivo: por qué se descarta (queda en resultado).' };
  return conCandado_(function () {
    var sh = hojaAgP_(), n = sh.getLastRow(); if (n < 2) return { ok: true, descartadas: 0, ids: [], no_estaban: ids };
    var iId = AGP_CAB_.indexOf('id'), iEst = AGP_CAB_.indexOf('estado'), cols = AGP_CAB_.length - iEst;   // estado, resultado, decidio, decidido: las últimas columnas
    var idv = sh.getRange(2, iId + 1, n - 1, 1).getValues(), v = sh.getRange(2, iEst + 1, n - 1, cols).getValues(), hechas = [], cuando = new Date().toISOString();
    idv.forEach(function (f, i) {
      var id = String(f[0]);
      if (ids.indexOf(id) < 0 || String(v[i][0]) !== 'pendiente') return;
      var r = v[i].slice(); r[0] = 'descartada'; r[AGP_CAB_.indexOf('resultado') - iEst] = motivo; r[AGP_CAB_.indexOf('decidio') - iEst] = 'claude'; r[AGP_CAB_.indexOf('decidido') - iEst] = cuando;
      v[i] = r; hechas.push(id);
    });
    if (hechas.length) { sh.getRange(2, iEst + 1, n - 1, cols).setValues(celdaSegura_(v, true)); try { eqRefrescarSuave_(); } catch (e) {} }
    return { ok: true, descartadas: hechas.length, ids: hechas, no_estaban: ids.filter(function (x) { return hechas.indexOf(x) < 0; }) };
  }, { espera: 20000, ocupado: { ok: false, error: 'Candado ocupado: reintenta en unos segundos.' } });
}
/* El playbook en el prompt: pasos en orden, reglas (las de Juan incluidas) y la prueba antes de entregar. */
function agPlaybookTexto_(a) {
  /* el playbook del departamento (playbooks/<id>.md) manda; la hoja guarda lo que el dueño agrega y lo que ya aprobó */
  var md = ''; try { md = playbookLeer_(a.app ? AG_DEV_PLAYBOOK_[a.app] : a.id); } catch (e) {}
  var caja = a.caja ? 'TU CAJA DE HERRAMIENTAS (lo que Juan ya aprobó: úsalo como plantilla y no lo rehagas): ' + a.caja + '\n' : '';
  if (md) return 'TU PLAYBOOK:\n' + md.replace(/^> .*\n/m, '').trim() + '\n' + (a.reglas ? 'REGLAS QUE TE DIO JUAN (cúmplelas siempre): ' + a.reglas + '\n' : '') + caja +
    'Antes de tu informe revisa tu «listo significa» punto por punto y termina con «Listo: ✓ …» o «Falta: ✗ …».\n\n';
  return caja + (a.pasos ? 'TUS PASOS (en orden): ' + a.pasos + '\n' : '') +
    (a.reglas ? 'REGLAS QUE TE DIO JUAN (cúmplelas siempre): ' + a.reglas + '\n' : '') +
    (a.listo ? 'LISTO SIGNIFICA (tu prueba): antes de tu informe revisa cada punto y termina el informe con una línea «Listo: ✓ …» o «Falta: ✗ …»: ' + a.listo + '\n' : '') + '\n';
}
/* «No parches el chat, arregla el playbook»: Alma agrega lo que Juan corrigió a las reglas (o pasos, o «listo significa»)
   del agente; queda para todas sus rondas siguientes. En los subdepartamentos, Claude lo pasa a playbooks/<app>.md. */
function agAjustarPlaybook_(id, cambio, campo) {
  var a = agente_(id); if (!a) return { ok: false, error: 'No tengo ese agente. Tengo: ' + agentes_().map(function (x) { return x.id; }).join(', ') };
  campo = ['reglas', 'pasos', 'listo'].indexOf(campo) >= 0 ? campo : 'reglas';
  cambio = String(cambio || '').replace(/\s+/g, ' ').trim().slice(0, 400); if (!cambio) return { ok: false, error: 'Falta qué cambiar.' };
  var f = Utilities.formatDate(ahora_(), CFG.TZ, 'd MMM');
  a[campo] = (a[campo] ? a[campo] + ' · ' : '') + cambio + ' (' + f + ')';
  agGuardar_(hojaAg_(), AG_CAB_, a);
  return { ok: true, agente: a.nombre, campo: campo, playbook: { pasos: a.pasos, reglas: a.reglas, listo: a.listo } };
}
/* La caja de herramientas: lo que Juan aprobó de un agente (las últimas 8), para reusarlo como plantilla. */
function agCajaGuardar_(p, inp) {
  var a = agente_(p.agente); if (!a) return;
  var muestra = String(inp.texto || inp.mensaje || inp.descripcion || inp.titulo || '').replace(/\s+/g, ' ').slice(0, 160);
  var item = Utilities.formatDate(ahora_(), CFG.TZ, 'd MMM') + ': ' + p.titulo + ' (' + p.herramienta + ')' + (muestra ? ' — «' + muestra + '»' : '');
  var L = String(a.caja || '').split(' ¦ ').filter(String); L.push(item);
  a.caja = L.slice(-8).join(' ¦ '); agGuardar_(hojaAg_(), AG_CAB_, a);
}
function agTablero_(ses) {
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (adm && !adm.principal) { try { adm = vozWebAdmin_(ses) || adm; } catch (e) {} }
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'Por ahora el equipo de agentes es solo del administrador principal.' };
  var T = agFilas_(hojaAgT_(), AGT_CAB_), PV = agFilas_(hojaAgP_(), AGP_CAB_), A = agentes_();
  return { ok: true, alma: 'Alma · habla con todos', sistema: orgSistemaSeguro_(T, PV, A), agentes: A.map(function (a) {
    var ult = T.filter(function (t) { return t.agente === a.id; }).slice(-1)[0] || null;
    return { vencidas_semana: agVencidasSemana_(a.id, PV), id: a.id, tipo: a.tipo || '', app: a.app || '', pasos: a.pasos || '', reglas: a.reglas || '', listo: a.listo || '', caja: a.caja || '', nombre: a.nombre, rol: a.rol, mision: a.mision, horas: a.horas, dias: a.dias, estado: a.estado, presupuesto_usd: Number(a.presupuesto_usd || 0),
      gasto_mes: a.mes === Utilities.formatDate(ahora_(), CFG.TZ, 'yyyy-MM') ? Number(a.gasto_mes || 0) : 0, ultima: a.ultima, informe: ult ? ult.informe : '' };
  }), propuestas: agPropuestas_() };
}
function agAccion_(ses, b) {
  var adm = ses && ses.email ? adminPorEmail_(ses.email) : null;
  if (adm && !adm.principal) { try { adm = vozWebAdmin_(ses) || adm; } catch (e) {} }
  if (!adm || !esAdminPrincipal_(adm)) return { ok: false, error: 'solo admin principal' };
  if (b.equipo) return eqEsferas_(adm);   // tu equipo en esferas alrededor de la roca (equipos.js, #990)
  if (b.decidir) return agDecidir_(adm, b.decidir.ids, !!b.decidir.aprobar);
  if (b.correr) { var a = agente_(b.correr); return a ? agenteCorrer_(a, 'a mano', String(b.pedido || '')) : { ok: false, error: 'no existe ese agente' }; }
  if (b.estado && b.agente) { var g = agente_(b.agente); if (!g) return { ok: false, error: 'no existe' }; g.estado = b.estado === 'pausado' ? 'pausado' : 'activo'; agGuardar_(hojaAg_(), AG_CAB_, g); return { ok: true }; }
  return agTablero_(ses);
}

/* ── Desarrollo: la ronda de revisión la hace Claude (Claude Code, con los repos, Playwright y los skills de diseño) ── */
/* Quién une lo de una ronda o un pedido de desarrollo: Claudio mismo, con sus reglas de unir. Juan (26-dic-2026): «Yo ya no tengo que
   unir manualmente». Decía «Juan une» y sus PR en verde se quedaban esperándolo.
   Decisión 212 (docs/decisiones/212-un-solo-chat-de-desarrollo.md) */
var AG_UNE_CLAUDIO_ = 'Une tú tu PR con tus reglas (claudio/CLAUDIO.md, sección 3, paso 5) y comprueba que se publicó. Lo que ahí y en la sección 4 espera el sí de Juan (datos, dinero, llaves, permisos, envíos a terceros, debilitar una revisión), déjalo sin unir y dilo.';
var AG_DEV_OBJETIVOS_ = [
  { app: 'Hub', que: 'hub.spacioam.com (repo Hub-Spacioam): index.html, la bandeja, la conversación completa y su botón encajado, js/sa-nav.js (el botón roca, su menú y sus hints)' },
  { app: 'API', que: 'el Apps Script (apps-script/ en Hub-Spacioam): la API del Hub y de Alma, sus disparadores, hojas y tiempos de respuesta' },
  { app: 'Alma app', que: 'la app de Alma: alma/inicio.html (esferas de áreas, piedra, chat, pendientes), alma/agentes.html, alma/roca.html y, en el repo alma-app, las pantallas SwiftUI (navegador, barra abajo, Health, llamada)' },
  { app: 'Hola', que: 'hola.spacioam.com (repo hola-spacioam): el formulario de registro del huésped paso a paso y su resumen, en español e inglés' },
  { app: 'Epi', que: 'epi.spacioam.com (repo Epi-spacioam): programación, rutas del día, reportes con fotos y tareas' },
  { app: 'Grow', que: 'grow.spacioam.com (repo Grow-spacioam): proyectos, etapas y visitas' },
  { app: 'Mi', que: 'mi.spacioam.com (repo mi-spacioam): facturas, conta y reportes' },
  { app: 'Docs', que: 'docs.spacioam.com (repo Docs-spacioam): contratos y lectura de DPI' },
  { app: 'Physics and Motion', que: 'todo lo que se mueve en Alma: js/alma-fisica.js, el movimiento de la roca en js/sa-nav.js, ds/tokens/roca.json y, en alma-app, RocaAlma.swift' },
  { app: 'Equipo Isla', que: 'la isla de Alma: js/alma-isla.js y js/alma-isla-reglas.js (Decisión 058) y, en alma-app, FranjaReglas.swift; con las piezas de Physics and Motion' },
  { app: 'Equipo Menú de arriba', que: 'la barra de arriba del inicio (alma/inicio.html .ini-arriba, la Tarjeta de la hora en js/alma-tablero.js) y las pestañas de arriba del Centro de mando; con las piezas de Physics and Motion' },
  { app: 'Equipo Los 4', que: 'Los 4 en la barra (alma/inicio.html, window.AlmaCuatro y las animaciones c4-*), js/alma-cuatro-colores.js, js/sa-esfera.js y, en alma-app, TeTocaReglas.swift; con las piezas de Physics and Motion' },
  { app: 'Equipo Barra de abajo', que: 'la barra de abajo: SAMenu en js/sa-nav.js, la Barra del inicio (alma/inicio.html .tb-barra) y la Tabla del menú en js/alma-tablero.js (Decisión 047); con las piezas de Physics and Motion' },
  { app: 'Auditoría del Consejo', que: 'lo unido en Hub-Spacioam y alma-app desde la última auditoría (docs/auditorias-consejo.md) y las guías de .claude/skills/consejo/guias/',
    pasos: ['Sigue playbooks/auditoria-consejo.md en orden, con su tope: 8 cambios de muestra, 4 revisores y 1 ronda. Si se unieron menos de 5 cambios, termina ahí y dilo.',
      'Cada hallazgo real termina en su arreglo y en un cambio de la guía de su área o en una revisión automática.'],
    restricciones: ['Ninguna corrección quita ni limita una función: la que lo haría es una pregunta para Juan, con tu opción recomendada.', 'Un solo PR por repo.', AG_UNE_CLAUDIO_] }
];
function agDesarrolloRetro_(a, adm, origen) {
  var que = [
    'Eres el equipo de Desarrollo de Spacio AM. Esta ronda es una RETRO (' + origen + '): no revises apps; mira hacia atrás y convierte lo que se repite en reglas.',
    '', 'QUÉ MIRAS (últimas 3 semanas, en jforce15-coder/Hub-Spacioam y jforce15-coder/alma-app):',
    '· Los PRs unidos y cerrados: qué se arregló dos veces, qué se rompió después de unir, qué pidió Juan corregir.',
    '· Los avisos con etiqueta bots-prueba y alma-mejora, y los comentarios de las revisiones.',
    '', 'QUÉ HACES (un solo PR, siguiendo CLAUDE.md):',
    '1. Por cada error que se repite: una línea en ESTANDARES.md. Si una máquina lo puede detectar, un check nuevo en .github/workflows/estandares.yml (prúebalo: que falle con el error y pase sin él).',
    '2. Palabras que se usaron con dos significados: corrígelas en docs/GLOSARIO.md.',
    '3. Si algo del método en CLAUDE.md no sirvió o faltó, ajústalo.',
    '4. Descarta lo que sería un falso positivo; no agregues reglas por si acaso.',
    '5. En tu respuesta a Alma: 3 a 5 líneas con lo que aprendimos y el enlace al PR.'
  ].join('\n');
  var r = paraClaudeCrear_(adm, { titulo: 'Retro de Desarrollo: lo que se repite se vuelve regla', app: 'Hub', tipo: 'mejora', prioridad: 'normal', que_quiere: que });
  a.ultima = new Date().toISOString(); agGuardar_(hojaAg_(), AG_CAB_, a);
  agGuardar_(hojaAgT_(), AGT_CAB_, { id: 'agt' + Date.now(), agente: a.id, creado: a.ultima, origen: origen, pedido: 'retro', estado: r.ok ? 'con Claudio' : 'error',
    informe: r.ok ? 'Retro enviada a Claudio: convierte lo que se repitió en estándares, glosario y checks.' : 'No se pudo enviar: ' + (r.error || ''), costo_usd: 0, terminado: a.ultima });
  return { ok: !!r.ok, agente: a.nombre, informe: r.ok ? 'Le pasé la retro a Claudio. Te cuento qué reglas nuevas salen.' : r.error, propuestas: [], costo_usd: 0 };
}
/* Una ronda de Desarrollo. Cada subdepartamento revisa SU app con SU playbook (playbooks/<app>.md + las reglas que Juan
   agregó en la hoja); el jefe de Desarrollo, en su horario, hace la retro cada dos semanas, y por pedido de Juan hace lo
   que él diga. */
var AG_DEV_PLAYBOOK_ = { 'Hub': 'hub', 'API': 'api', 'Alma app': 'app-alma', 'Hola': 'hola', 'Epi': 'epi', 'Grow': 'grow', 'Mi': 'mi', 'Docs': 'docs', 'Physics and Motion': 'physics-motion',
  'Equipo Isla': 'equipo-isla', 'Equipo Menú de arriba': 'equipo-menu-arriba', 'Equipo Los 4': 'equipo-los-4', 'Equipo Barra de abajo': 'equipo-barra-abajo', 'Auditoría del Consejo': 'auditoria-consejo' };
/* La tarea de un pedido a Claudio lleva el número de su pedido: así el reenvío encuentra lo privado (escalarPrivadoDeFila_). */
function agTareaId_(pc) { return 'agt' + (String(pc || '').replace(/^pc/, '') || Date.now()); }
function agDesarrolloRonda_(a, adm, origen, pedido) {
  var p = PropertiesService.getScriptProperties();
  if (!a.app && !pedido) {   // el jefe: retro una semana sí y otra no
    var nR = Number(p.getProperty('AG_DEV_RETRO') || 0) + 1; p.setProperty('AG_DEV_RETRO', String(nR));
    if (nR % 2 === 0) return agDesarrolloRetro_(a, adm, origen);
    a.ultima = new Date().toISOString(); agGuardar_(hojaAg_(), AG_CAB_, a);
    return { ok: true, agente: a.nombre, informe: 'Esta semana no toca retro; los subdepartamentos revisan cada uno su app.', propuestas: [], costo_usd: 0 };
  }
  var obj = a.app ? AG_DEV_OBJETIVOS_.filter(function (o) { return o.app === a.app; })[0] || { app: a.app, que: a.mision } : null;
  /* Un pedido de Juan a Desarrollo (sin app) es lo que Alma no puede hacer sola: sale como en escalar.js (JSON, sin
     los pasos de revisión de pantallas; el 11-nov un listado de datos llegó con «míralo con Playwright en 5 tamaños»)
     y, si es para entregarle algo, Alma une y entrega sola (Juan, 12-nov-2026). */
  var dA = escalarDeAlma_(pedido), lit = dA.lit;   // sus palabras tal cual; lo que redactó Alma, solo en privado. Decisión 268 (docs/decisiones/268-lo-del-chat-no-va-en-el-pedido.md)
  if (!obj && pedido) {
    var re = escalarPedir_(adm, { pedido: lit || ESCALAR_SIN_PALABRAS_, literal: lit, tarea: lit ? '' : dA.tarea, privado: dA.privado, deAlma: lit ? '' : pedido, canal: typeof AGENTE_CANAL_ !== 'undefined' ? AGENTE_CANAL_ : '', motivo: 'alma' });
    a.ultima = new Date().toISOString(); agGuardar_(hojaAg_(), AG_CAB_, a);
    agGuardar_(hojaAgT_(), AGT_CAB_, { id: agTareaId_((re.claude || {}).id), agente: a.id, creado: a.ultima, origen: origen, pedido: pedido, estado: re.ok ? 'con Claudio' : 'error',
      informe: re.ok ? 'Pedido enviado a Claudio en JSON.' : 'No se pudo enviar: ' + (re.texto || ''), costo_usd: 0, terminado: a.ultima });
    return { ok: !!re.ok, agente: a.nombre, informe: re.ok ? 'Quedó pedido. Dile solo: «' + re.texto + '»' : re.texto, claude: re.claude, propuestas: [], costo_usd: 0 };
  }
  var pb = obj ? AG_DEV_PLAYBOOK_[obj.app] : '';
  var donde = obj ? obj.app : 'lo que pidió Juan';
  /* La ronda (o el pedido a una app) también va en JSON: rol, tarea, contexto, pasos, restricciones, formato_de_respuesta. */
  var que = JSON.stringify({
    rol: 'Subdepartamento ' + a.nombre + ' de Spacio AM: dueño de ' + obj.app + ' y de nada más, uno de los agentes que trabajan detrás de Alma.',
    tarea: dA.tarea || 'Tu ronda de revisión (' + origen + ').',
    contexto: { app: obj.app + ': ' + obj.que, meta: a.mision || '', playbook: pb ? 'playbooks/' + pb + '.md en jforce15-coder/Hub-Spacioam (meta, pasos, reglas, caja de herramientas y «listo significa»): síguelo en orden.' : '',
      reglas_nuevas_de_juan: a.reglas ? a.reglas + ' (cúmplelas y, en el mismo PR, pásalas a tu playbook)' : '', pedido_por: pedido ? 'Juan (administrador principal), por medio de Alma' : 'rutina',
      palabras_de_juan: lit || undefined },
    pasos: (lit ? [LITERAL_REGLA_] : []).concat(obj.pasos || [
      'Además de CLAUDE.md: ábrelo de verdad, sírvelo localmente y míralo con Playwright en iPhone SE (375×667), iPhone 15 (390×844), iPhone Pro Max (430×932), iPad (820×1180) y computadora (1280×800). Donde haga falta sesión, usa datos de prueba, nunca datos reales de huéspedes.',
      'Revisa con los skills de diseño: web-design-guidelines, apple-design, emil-design-eng, improve-animations y find-animation-opportunities, design-taste-frontend; para la app, ios-liquid-glass y write-swift. Respeta el sistema de diseño (ds/).',
      'Busca: textos cortados o que se salen, contraste bajo, botones que no se ven o miden menos de 44 px, cosas tapadas por la barra o el teclado, áreas seguras, cargas sin transición, animaciones bruscas, funciones que fallan y textos confusos.',
      'No corras los bots de prueba antes del PR: corren solos después de unir. Mira su último aviso (etiqueta bots-prueba) por si dejaron algo de tu app.',
      'Arregla lo claro y pequeño en UN PR de tu app, con evidencia antes y después.'
    ]),
    restricciones: obj.restricciones || ['No toques otras apps: si encuentras algo de otra, anótalo para su subdepartamento.', AG_UNE_CLAUDIO_],
    formato_de_respuesta: 'Antes de responder, revisa el «listo significa» de tu playbook punto por punto. A Alma: resumen corto con el enlace al PR, la línea «Listo: ✓ …» o «Falta: ✗ …», y lo que encontraste y no tocaste, de mayor a menor importancia.'
  }, null, 2);
  var r = paraClaudeCrear_(adm, { titulo: a.nombre + (pedido ? ' · pedido de Juan' : ' · ronda'), app: obj.app, tipo: 'mejora', prioridad: 'normal', que_quiere: que, literal: lit, privado: dA.privado });
  a.ultima = new Date().toISOString(); agGuardar_(hojaAg_(), AG_CAB_, a);
  agGuardar_(hojaAgT_(), AGT_CAB_, { id: agTareaId_(r.id), agente: a.id, creado: a.ultima, origen: origen, pedido: pedido || '', estado: r.ok ? 'con Claudio' : 'error',
    informe: r.ok ? 'Ronda enviada a Claudio: ' + donde + '. Cuando termine, Alma te cuenta en tu chat (Propósito · Desarrollo) y su PR aparece en el Centro de mando.' : 'No se pudo enviar: ' + (r.error || ''), costo_usd: 0, terminado: a.ultima });
  return { ok: !!r.ok, agente: a.nombre, informe: r.ok ? 'Le pasé la ronda a Claudio (' + donde + '). Te cuento cuando termine.' : r.error, propuestas: [], costo_usd: 0 };
}
