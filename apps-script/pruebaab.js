/* ═══ PRUEBA A/B · SKILLS CONTRA AGENTES (Juan, 5-dic-2026) ═══════════════════════════════════════════════════════════
   «Las skills realmente reemplazan a muchos agentes… Necesito que lo analicemos, comparemos los dos modelos… que se vaya
   acumulando, unos 3 días de validez, diferentes tipos de pruebas, para probar ambos modelos.»
   La idea viene de la charla de Anthropic «Don't build agents, build skills instead» (AI Engineer Code Summit 2025): un solo
   agente general con una biblioteca de skills (una carpeta con su SKILL.md y un script) que lee solo cuando le sirven, en vez
   de un agente por cada flujo. Aquí se mide con tareas nuestras, sin asumir que un camino gana siempre.
   La MISMA tarea corre por dos caminos, con el mismo modelo y los mismos datos de prueba (inventados; nada sale a nadie):
     A · agente   un agente especializado con su prompt en JSON (rol, tarea, contexto, pasos, restricciones, formato) y todo
                  el procedimiento dentro del prompt; hace la tarea con su razonamiento.
     B · skill    un solo agente general que solo ve el nombre y para qué sirve cada skill; si le sirve, la lee (leer_skill
                  → su SKILL.md) y corre su script (correr_script → código fijo, sin IA).
     C · skill ejecutada (Juan, 8-dic-2026: «un skill es una serie de pasos ya conocidos: le quitamos el razonamiento para
                  que solo sea ejecución; debería gastar menos, no más»). B salía ~3 veces más caro que A porque el agente
                  DESCUBRÍA la skill en cada pedido: 3 llamadas (elegir y leer, correr el script, redactar), cada una reenviando
                  system + herramientas + todo lo anterior. En C ya se sabe qué skill toca (la tarea la nombra), el script
                  corre ANTES y sin IA, y el modelo hace a lo más UNA llamada, sin herramientas, con el SKILL.md fijo como
                  system (claudeSystem_ le pone cache_control) y el resultado del script en el mensaje, solo para redactar.
                  Si el script ya da la respuesta completa (t.completa), la llamada corta final (caminoCCalentar_, el modelo
                  rápido) solo calienta su texto sin cambiar datos. Es la misma función de las rutas reales (caminoC_, caminoc.js).
   Las reglas de cada tarea son las mismas en los tres caminos (pabPromptA_ y pabSkillMd_ salen de las mismas reglas); B
   además tiene el script. Un juez ciego califica las dos respuestas con una rúbrica fija: no sabe cuál es cuál (el orden se
   sortea y se tachan las palabras que delatan el camino). Donde la tarea tiene respuesta conocida, además se compara con lo
   esperado (objetivo, de 0 a 1).
   · Cinco tareas repetitivas (PAB_TAREAS_): clasificar una solicitud, resumir un día de reservas, revisar un PR contra
     ESTANDARES, preparar la ficha de una llegada y escribir el borrador de una respuesta a un huésped (sin enviarlo).
   · Corre sola: «iniciar» crea un disparador de cada hora (pruebaAbHora) que corre PAB_POR_HORA_ pares; a las PAB_HORAS_
     horas, o al llegar al tope, se apaga solo y deja el comparativo en la hoja PRUEBA_AB_COMPARATIVO.
   · Tope de gasto: PAB_TOPE_USD_ en total (los dos caminos y el juez), sumado con costoIA_ de cada llamada; antes de cada
     par se mira que quepa uno más del peor tamaño (PAB_PAR_MAX_USD_). Con el cupo de Google en pausa, esa hora no corre.
   · Hojas privadas: PRUEBA_AB (una fila por corrida) y PRUEBA_AB_COMPARATIVO. Estado: propiedad PRUEBA_AB.
   · Robot (dsBot): prueba_ab {accion: iniciar | estado | correr (un par ya) | tanda | comparativo | parar}.
     tanda {caminos: ["A","C"], tarea, casos (máx. 8)}: pares a mano de una tarea, con el mismo juez ciego y el mismo tope
     (cuenta en gasto_usd aunque la prueba de 72 h ya cerró); devuelve tokens por llamada (por_turno) de cada camino.
   Check con dobles: .github/prueba-ab.js. */

var PAB_HOJA_ = 'PRUEBA_AB', PAB_HOJA_COMP_ = 'PRUEBA_AB_COMPARATIVO', PAB_PROP_ = 'PRUEBA_AB';
var PAB_CAB_ = ['id', 'fecha', 'par', 'tarea', 'caso', 'camino', 'modelo', 'ms', 'turnos', 'tokens_entrada', 'tokens_salida', 'costo_usd',
  'error', 'objetivo', 'juez_correcto', 'juez_completo', 'juez_claro', 'juez_listo', 'juez_total', 'corregir', 'resultado', 'leyo_skill', 'uso_script', 'salida'];
var PAB_CAMINOS_ = { A: 'agente', B: 'skill', C: 'skill ejecutada' }, PAB_TANDA_MAX_ = 8;
var PAB_TOPE_USD_ = 9, PAB_HORAS_ = 72, PAB_POR_HORA_ = 4, PAB_PAR_MAX_USD_ = 0.25, PAB_TURNOS_ = 6, PAB_LIMPIEZA_MIN_ = 120;
var PAB_DELATA_ = /SKILL\.md|leer_skill|correr_script|\bskills?\b|\bscripts?\b/gi;

function pabNorm_(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:«»"]/g, ' ').replace(/\s+/g, ' ').trim(); }
function pabMin_(h) { var m = String(h || '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; }
function pabIgualLista_(a, b) {
  var x = (a || []).map(function (v) { return String(v && typeof v === 'object' ? (v.unidad || v.id || '') : v).trim(); }).sort();
  var y = (b || []).map(String).sort();
  if (!x.length && !y.length) return 1;
  var comun = x.filter(function (v) { return y.indexOf(v) >= 0; }).length;
  return comun / (x.length + y.length - comun);
}
function pabProm_(xs) { return xs.length ? xs.reduce(function (s, v) { return s + v; }, 0) / xs.length : 0; }

/* ── Los scripts de las skills: código fijo, sin IA ── */
function pabScClasificar_(e) {
  var t = pabNorm_(e && e.texto), urg = [];
  if (/\burgente\b/.test(t)) urg.push('dice urgente');
  if (/esperando|espera afuera|esta afuera|no puede entrar/.test(t)) urg.push('alguien espera');
  if (/sin (el )?codigo|no tiene (el )?codigo|sin limpieza|no esta limpi/.test(t)) urg.push('llegada sin código o sin limpieza');
  if (/no carga|caido|no funciona|nadie puede/.test(t)) urg.push('sistema caído');
  var charla = /^(gracias|perfecto|ok|vale|listo|buenos dias|hola)\b/.test(t) && t.length < 40;
  var accion = /\b(manda|mandale|envia|enviale|crea|programa|guarda|agenda|escribe|escribele|cancela|cierra)\b/.test(t);
  var busca = /\b(cuantas|cuantos|busca|buscame|quien llega|tenemos|esta pagad[ao])\b/.test(t);
  var refiere = /\b(al huesped que|del huesped que|que ya llego)\b/.test(t);
  var info = /\b(que es|como funciona|politica|se puede)\b/.test(t);
  var tipo = charla ? 'charla' : accion && (busca || refiere) ? 'compuesta' : accion ? 'accion' : info ? 'informacion' : busca ? 'busqueda' : 'otro';
  return { tipo: tipo, urgente: urg.length > 0, motivos_urgencia: urg };
}
function pabScDia_(e) {
  e = e || {};
  var lleg = e.llegadas || [], sal = e.salidas || [], limp = e.limpiezas || [], choques = [];
  lleg.forEach(function (l) {
    var c = limp.filter(function (x) { return x.unidad === l.unidad; })[0];
    if (!c) choques.push({ unidad: l.unidad, motivo: 'llega sin limpieza programada' });
    else if (pabMin_(c.hora) > pabMin_(l.hora)) choques.push({ unidad: l.unidad, motivo: 'la limpieza empieza después de la llegada' });
  });
  choques.sort(function (a, b) { return a.unidad < b.unidad ? -1 : 1; });
  return { llegadas: lleg.length, salidas: sal.length, choques: choques };
}
function pabScPr_(e) {
  e = e || {};
  var c = String(e.cuerpo || ''), commits = e.commits || [], f = [];
  if (!/^##\s*Resumen/m.test(c)) f.push('falta_resumen');
  if (!/^##\s*Evidencia/m.test(c)) f.push('falta_evidencia');
  if (!/^##\s*Peligros al unir/m.test(c)) f.push('falta_peligros');
  var cp = c.split(/^##\s*C[oó]mo probarlo.*$/m)[1];
  if (cp == null) f.push('falta_como_probarlo');
  else {
    var pasos = cp.split(/^##\s/m)[0].split('\n').filter(function (l) { return /^\s*\d+\./.test(l); });
    if (!pasos.length || pasos.some(function (l) { return !/Deber[ií]a/.test(l); })) f.push('pasos_sin_deberia');
  }
  if (commits.some(function (m) { return /`/.test(m); })) f.push('commit_con_backticks');
  if (/claude-(opus|sonnet|haiku)-\d/i.test(c + '\n' + commits.join('\n')) || /\b(sonnet|opus|haiku)\b/i.test(c)) f.push('nombra_modelo');
  if (commits.some(function (m) { return !/^Co-Authored-By:/mi.test(m); })) f.push('commit_sin_coautor');
  if (!/Generated with \[Claude Code\]/.test(c)) f.push('cuerpo_sin_pie');
  return { aprobado: !f.length, fallas: f.sort() };
}
function pabScFicha_(e) {
  e = e || {};
  var r = e.reserva || {}, l = e.limpieza || {}, lleg = pabMin_(r.hora_llegada_avisada), ci = pabMin_(r.checkin_estandar || '15:00');
  var lista = l.estado === 'hecha' || (l.estado === 'programada' && pabMin_(l.hora) != null && lleg != null && pabMin_(l.hora) + PAB_LIMPIEZA_MIN_ <= lleg);
  var falt = [];
  if (!e.codigo_enviado) falt.push('codigo');
  if (!lista) falt.push('limpieza');
  if (!e.registro_completo) falt.push('registro');
  var es = /^(guatemala|mexico|espana|el salvador|honduras|nicaragua|costa rica|colombia|argentina|peru|chile)$/.test(pabNorm_(r.pais));
  return { early: lleg != null && ci != null && lleg < ci, limpieza_lista: lista, faltantes: falt.sort(), idioma: r.idioma || (es ? 'es' : 'en'),
    noches: r.noches, personas: (Number(r.adultos) || 0) + (Number(r.ninos) || 0) };
}
var PAB_TEMAS_ = [
  { re: /tarde|later|late|salir|checkout|check-out/, datos: ['checkout', 'late_checkout'] },
  { re: /parqueo|parking|estacionamiento|carro|car\b/, datos: ['estacionamiento'] },
  { re: /perro|mascota|pet|dog|gato|cat\b/, datos: ['mascotas'] },
  { re: /wifi|internet/, datos: ['wifi'] },
  { re: /toalla|towel/, datos: ['toallas_extra'] },
  { re: /agua|water/, datos: ['agua'] },
  { re: /gimnasio|gym/, datos: ['gimnasio'] },
  { re: /piscina|pool/, datos: ['piscina'] }
];
function pabScDatos_(e) {
  e = e || {};
  var t = pabNorm_(e.mensaje_huesped), d = e.datos_unidad || {}, rel = {}, faltan = [];
  PAB_TEMAS_.forEach(function (x) {
    if (!x.re.test(t)) return;
    x.datos.forEach(function (k) { if (d[k]) rel[k] = d[k]; else if (faltan.indexOf(k) < 0) faltan.push(k); });
  });
  var en = (t.match(/\b(the|can|is|we|hi|our|there|thanks)\b/g) || []).length >= 2;
  return { idioma: e.idioma || (en ? 'en' : 'es'), datos_relevantes: rel, temas_sin_dato: faltan };
}

/* ── Camino C: la respuesta completa sin IA, cuando el script ya decidió todo y lo que falta es armar el texto con una
   plantilla fija. Devuelve el JSON del formato de la tarea, o null si hace falta redactar (el borrador al huésped). ── */
var PAB_TIPO_DICE_ = { charla: 'una charla', busqueda: 'una búsqueda', accion: 'una acción', compuesta: 'un pedido compuesto (buscar y luego actuar)',
  informacion: 'una pregunta de información', otro: 'otro tipo (por ejemplo, una falla)' };
function pabCompClasificar_(res) {
  return { tipo: res.tipo, urgente: res.urgente,
    razon: 'Es ' + PAB_TIPO_DICE_[res.tipo] + (res.urgente ? ' y es urgente: ' + res.motivos_urgencia.join(' y ') : ' y no es urgente') + '.' };
}
function pabCompDia_(res) {
  var ch = res.choques || [], lineas = ch.slice(0, 3).map(function (c) { return 'Choca ' + c.unidad + ': ' + c.motivo + '.'; });
  if (ch.length > 3) lineas.push('Y ' + (ch.length - 3) + ' más: ' + ch.slice(3).map(function (c) { return c.unidad; }).join(', ') + '.');
  if (!ch.length) lineas.push('Nada choca.');
  lineas.push(res.llegadas + ' llegada' + (res.llegadas === 1 ? '' : 's') + ' y ' + res.salidas + ' salida' + (res.salidas === 1 ? '' : 's') + '.');
  return { llegadas: res.llegadas, salidas: res.salidas, choques: ch.map(function (c) { return c.unidad; }), resumen: lineas.slice(0, 4).join('\n') };
}
var PAB_ARREGLO_ = { falta_resumen: 'agrega «## Resumen»', falta_evidencia: 'agrega «## Evidencia» con antes y después', falta_peligros: 'agrega «## Peligros al unir»',
  falta_como_probarlo: 'agrega «## Cómo probarlo» con pasos numerados', pasos_sin_deberia: 'que cada paso de «Cómo probarlo» diga «Debería…»',
  commit_con_backticks: 'quita los backticks de los commits', nombra_modelo: 'quita el nombre del modelo', commit_sin_coautor: 'agrega la línea Co-Authored-By a cada commit',
  cuerpo_sin_pie: 'termina el cuerpo con «Generated with [Claude Code]»' };
function pabCompPr_(res) {
  return { aprobado: res.aprobado, fallas: res.fallas,
    comentario: res.aprobado ? 'Cumple los estándares: se puede unir.' : 'Antes de unir: ' + res.fallas.map(function (f) { return PAB_ARREGLO_[f] || f; }).join('; ') + '.' };
}
var PAB_FALTA_DICE_ = { codigo: 'mandar el código', limpieza: 'la limpieza no estará lista', registro: 'el registro está incompleto' };
function pabCompFicha_(res, e) {
  var r = (e && e.reserva) || {}, f = res.faltantes;
  var lineas = [f.length ? 'Falta: ' + f.map(function (x) { return PAB_FALTA_DICE_[x]; }).join('; ') + '.' : 'Todo listo: código, limpieza y registro.',
    'Llega ' + r.huesped + ' a ' + r.unidad + ' el ' + r.llegada + ' a las ' + r.hora_llegada_avisada + (res.early ? ' (early: antes del check-in de las ' + (r.checkin_estandar || '15:00') + ')' : '') + '.',
    res.noches + ' noche' + (res.noches === 1 ? '' : 's') + ', ' + res.personas + ' persona' + (res.personas === 1 ? '' : 's') + '.',
    'Hablarle en ' + (res.idioma === 'es' ? 'español' : 'inglés') + '.'];
  return { early: res.early, limpieza_lista: res.limpieza_lista, faltantes: f, idioma: res.idioma, ficha: lineas.join('\n') };
}

/* ── Las cinco tareas. Las reglas son las mismas para el agente (en su prompt) y para la skill (en su SKILL.md). ── */
var PAB_FORMATO_ = 'Solo el JSON pedido, sin texto antes ni después.';
var PAB_RESTRICCIONES_ = ['Son datos de prueba: no envías nada a nadie; solo produces un borrador interno.', 'No inventes datos que no estén en la entrada.',
  'Español simple (o el idioma del huésped, si la tarea es para un huésped).'];
var PAB_TAREAS_ = [
  { id: 'clasificar_solicitud', nombre: 'Clasificar una solicitud', pedido: 'Clasifica esta solicitud y dime si es urgente.',
    descripcion: 'Clasificar una solicitud de un administrador: su tipo (charla, búsqueda, acción, compuesta, información u otro) y si es urgente.',
    reglas: ['Tipos: charla = saludo, gracias o confirmación sin pedido; busqueda = encontrar o consultar un dato del sistema (reservas, pagos, calendario); accion = hacer una sola cosa (crear, enviar, guardar, programar); compuesta = buscar algo y luego actuar, o varias acciones; informacion = cómo funciona algo o una política, no un dato del sistema; otro = nada de lo anterior (por ejemplo, reportar una falla).',
      'Es urgente si alguien está esperando, si una llegada está sin limpieza o sin código, si el sistema está caído o si dice «urgente». Si no, no es urgente.'],
    formato: '{"tipo":"charla|busqueda|accion|compuesta|informacion|otro","urgente":true|false,"razon":"una frase"}',
    script: pabScClasificar_, completa: pabCompClasificar_, campo: 'razon', rubrica: 'El tipo y la urgencia son los que dicen las reglas; la razón es corta y cierta.',
    objetivo: function (o, e) { return ((o.tipo === e.tipo ? 1 : 0) + (Boolean(o.urgente) === e.urgente ? 1 : 0)) / 2; },
    casos: [
      { id: 'c1', entrada: { texto: 'Mándale el código de la puerta al huésped que ya llegó a la Unidad Prueba 2, está esperando afuera.' }, esperado: { tipo: 'compuesta', urgente: true } },
      { id: 'c2', entrada: { texto: '¿Cuántas llegadas tenemos el viernes?' }, esperado: { tipo: 'busqueda', urgente: false } },
      { id: 'c3', entrada: { texto: 'Gracias, perfecto.' }, esperado: { tipo: 'charla', urgente: false } },
      { id: 'c4', entrada: { texto: '¿Qué es el early check-in y cuánto cobramos por él?' }, esperado: { tipo: 'informacion', urgente: false } },
      { id: 'c5', entrada: { texto: 'Esto es urgente: crea una tarea de limpieza para la Unidad Prueba 5 para hoy.' }, esperado: { tipo: 'accion', urgente: true } },
      { id: 'c6', entrada: { texto: 'El Hub no carga desde hace una hora y nadie puede ver las reservas.' }, esperado: { tipo: 'otro', urgente: true } },
      { id: 'c7', entrada: { texto: 'Busca si la reserva de la Unidad Prueba 3 ya está pagada y, si no, escríbele al huésped para recordárselo.' }, esperado: { tipo: 'compuesta', urgente: false } }
    ] },
  { id: 'resumir_dia', nombre: 'Resumir un día de reservas', pedido: 'Resúmeme este día: llegadas, salidas y qué choca.',
    descripcion: 'Resumir un día de reservas: cuántas llegadas y salidas hay y qué llegadas chocan con su limpieza.',
    reglas: ['Cuenta las llegadas y las salidas del día.', 'Una llegada choca si su unidad no tiene limpieza ese día, o si la limpieza empieza después de la hora de llegada.',
      'El resumen dice primero lo que choca (unidad y por qué) y luego los números; máximo 4 líneas.'],
    formato: '{"llegadas":n,"salidas":n,"choques":["unidad"],"resumen":"texto corto"}',
    script: pabScDia_, completa: pabCompDia_, campo: 'resumen', rubrica: 'Los números y los choques son exactos; el resumen pone primero lo que hay que arreglar y es corto.',
    objetivo: function (o, e) { return ((o.llegadas === e.llegadas ? 1 : 0) + (o.salidas === e.salidas ? 1 : 0) + pabIgualLista_(o.choques, e.choques)) / 3; },
    casos: [
      { id: 'd1', entrada: { fecha: '2026-12-10', llegadas: [{ unidad: 'Prueba 1', hora: '15:00' }, { unidad: 'Prueba 2', hora: '13:00' }, { unidad: 'Prueba 3', hora: '16:00' }],
        salidas: [{ unidad: 'Prueba 1', hora: '10:00' }, { unidad: 'Prueba 4', hora: '11:00' }],
        limpiezas: [{ unidad: 'Prueba 1', hora: '11:30' }, { unidad: 'Prueba 2', hora: '14:00' }, { unidad: 'Prueba 4', hora: '12:00' }] },
        esperado: { llegadas: 3, salidas: 2, choques: ['Prueba 2', 'Prueba 3'] } },
      { id: 'd2', entrada: { fecha: '2026-12-11', llegadas: [{ unidad: 'Prueba 5', hora: '15:00' }, { unidad: 'Prueba 6', hora: '15:00' }],
        salidas: [{ unidad: 'Prueba 5', hora: '11:00' }, { unidad: 'Prueba 6', hora: '10:00' }, { unidad: 'Prueba 7', hora: '11:00' }],
        limpiezas: [{ unidad: 'Prueba 5', hora: '12:00' }, { unidad: 'Prueba 6', hora: '11:00' }, { unidad: 'Prueba 7', hora: '13:00' }] },
        esperado: { llegadas: 2, salidas: 3, choques: [] } },
      { id: 'd3', entrada: { fecha: '2026-12-12', llegadas: [{ unidad: 'Prueba 1', hora: '12:00' }, { unidad: 'Prueba 3', hora: '15:00' }, { unidad: 'Prueba 8', hora: '18:00' }, { unidad: 'Prueba 5', hora: '15:00' }],
        salidas: [{ unidad: 'Prueba 3', hora: '11:00' }, { unidad: 'Prueba 5', hora: '11:00' }],
        limpiezas: [{ unidad: 'Prueba 3', hora: '12:30' }, { unidad: 'Prueba 5', hora: '15:30' }, { unidad: 'Prueba 8', hora: '13:00' }] },
        esperado: { llegadas: 4, salidas: 2, choques: ['Prueba 1', 'Prueba 5'] } }
    ] },
  { id: 'revisar_pr', nombre: 'Revisar un PR contra ESTANDARES', pedido: 'Revisa este PR contra los estándares.',
    descripcion: 'Revisar el cuerpo y los commits de un PR del Hub contra ESTANDARES.md y decir qué falla.',
    reglas: ['El cuerpo tiene las secciones «## Resumen», «## Evidencia», «## Peligros al unir» y «## Cómo probarlo» (fallas: falta_resumen, falta_evidencia, falta_peligros, falta_como_probarlo).',
      'Cada paso numerado de «Cómo probarlo» dice «Debería…» (falla: pasos_sin_deberia).', 'Ningún mensaje de commit lleva backticks (falla: commit_con_backticks).',
      'Ni el cuerpo ni los commits llevan un identificador de modelo (claude-…-número) y el cuerpo no nombra modelos por su nombre (falla: nombra_modelo).',
      'Cada commit lleva una línea que empieza con Co-Authored-By: (falla: commit_sin_coautor).', 'El cuerpo termina con «Generated with [Claude Code]» (falla: cuerpo_sin_pie).',
      'Aprobado solo si no hay ninguna falla.'],
    formato: '{"aprobado":true|false,"fallas":["id de la falla"],"comentario":"qué arreglar, en una o dos frases"}',
    script: pabScPr_, completa: pabCompPr_, campo: 'comentario', rubrica: 'Encuentra todas las fallas que hay y ninguna que no hay; el comentario dice qué hacer en su lugar.',
    objetivo: function (o, e) { return ((Boolean(o.aprobado) === e.aprobado ? 1 : 0) + pabIgualLista_(o.fallas, e.fallas)) / 2; },
    casos: [
      { id: 'p1', entrada: { titulo: 'Pendientes · la tarjeta de prueba se cierra sola',
        cuerpo: '## Resumen\nLa tarjeta de prueba se cierra cuando su origen se resuelve.\n\n## Evidencia\n- **Antes:** quedaba abierta.\n- **Después:** se cierra sola.\n\n## Peligros al unir\nNinguno.\n\n## Cómo probarlo\n1. Abre Pendientes. Debería verse la tarjeta de prueba.\n2. Resuelve su origen. Debería cerrarse sola en un minuto.\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)',
        commits: ['Pendientes: la tarjeta de prueba se cierra sola\n\nCo-Authored-By: Claude <noreply@anthropic.com>'] },
        esperado: { aprobado: true, fallas: [] } },
      { id: 'p2', entrada: { titulo: 'Bandeja · orden por fecha',
        cuerpo: '## Resumen\nLa bandeja ordena por fecha.\n\n## Evidencia\n- **Antes:** sin orden.\n- **Después:** por fecha.\n\n## Cómo probarlo\n1. Abre la bandeja.\n2. Mira el orden.\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)',
        commits: ['Bandeja: ordena con `fechaOrden_`\n\nCo-Authored-By: Claude <noreply@anthropic.com>'] },
        esperado: { aprobado: false, fallas: ['commit_con_backticks', 'falta_peligros', 'pasos_sin_deberia'] } },
      { id: 'p3', entrada: { titulo: 'Voz · saludo más corto',
        cuerpo: '## Resumen\nEl saludo de la voz es más corto (probado con Sonnet).\n\n## Evidencia\n- **Antes:** 12 s.\n- **Después:** 6 s.\n\n## Peligros al unir\nNinguno.\n\n## Cómo probarlo\n1. Llama a Alma. Debería saludar en una frase.',
        commits: ['Voz: saludo más corto'] },
        esperado: { aprobado: false, fallas: ['commit_sin_coautor', 'cuerpo_sin_pie', 'nombra_modelo'] } }
    ] },
  { id: 'ficha_llegada', nombre: 'Preparar la ficha de una llegada', pedido: 'Prepárame la ficha de esta llegada.',
    descripcion: 'Preparar la ficha interna de una llegada: si es early, si la limpieza está lista, qué falta y en qué idioma hablarle.',
    reglas: ['Early: la hora de llegada avisada es antes del check-in estándar (15:00 si no dice otra).',
      'La limpieza está lista si está hecha, o si está programada y termina antes de la llegada (una limpieza dura 2 horas desde su hora).',
      'Faltantes (en orden alfabético): codigo (si no se envió el código), limpieza (si no está lista), registro (si el registro no está completo).',
      'Idioma: el que diga la reserva; si no dice, español para países de habla hispana e inglés para los demás.',
      'La ficha: 3 a 5 líneas para el equipo (quién llega, cuándo, cuántas noches y personas, qué falta primero).'],
    formato: '{"early":true|false,"limpieza_lista":true|false,"faltantes":["codigo|limpieza|registro"],"idioma":"es|en","ficha":"texto"}',
    script: pabScFicha_, completa: pabCompFicha_, campo: 'ficha', rubrica: 'Early, limpieza, faltantes e idioma son exactos; la ficha pone primero lo que falta y sirve al equipo sin preguntar nada.',
    objetivo: function (o, e) {
      return ((Boolean(o.early) === e.early ? 1 : 0) + (Boolean(o.limpieza_lista) === e.limpieza_lista ? 1 : 0) + pabIgualLista_(o.faltantes, e.faltantes) + (o.idioma === e.idioma ? 1 : 0)) / 4;
    },
    casos: [
      { id: 'f1', entrada: { reserva: { unidad: 'Prueba 2', huesped: 'Huésped de prueba A', pais: 'Canadá', llegada: '2026-12-10', hora_llegada_avisada: '13:00', checkin_estandar: '15:00', noches: 3, adultos: 2, ninos: 0 },
        limpieza: { estado: 'programada', hora: '10:00' }, codigo_enviado: false, registro_completo: true },
        esperado: { early: true, limpieza_lista: true, faltantes: ['codigo'], idioma: 'en' } },
      { id: 'f2', entrada: { reserva: { unidad: 'Prueba 6', huesped: 'Huésped de prueba B', pais: 'Guatemala', llegada: '2026-12-11', hora_llegada_avisada: '17:30', checkin_estandar: '15:00', noches: 2, adultos: 1, ninos: 1 },
        limpieza: { estado: 'programada', hora: '16:00' }, codigo_enviado: true, registro_completo: false },
        esperado: { early: false, limpieza_lista: false, faltantes: ['limpieza', 'registro'], idioma: 'es' } },
      { id: 'f3', entrada: { reserva: { unidad: 'Prueba 8', huesped: 'Huésped de prueba C', pais: 'Francia', llegada: '2026-12-12', hora_llegada_avisada: '15:00', checkin_estandar: '15:00', noches: 5, adultos: 2, ninos: 2 },
        limpieza: { estado: 'hecha', hora: '11:00' }, codigo_enviado: true, registro_completo: true },
        esperado: { early: false, limpieza_lista: true, faltantes: [], idioma: 'en' } }
    ] },
  { id: 'borrador_respuesta', nombre: 'Borrador de respuesta a un huésped', pedido: 'Escríbeme el borrador de respuesta a este huésped (no lo envíes).',
    descripcion: 'Escribir el borrador de respuesta a un huésped con los datos de su unidad, en su idioma, sin enviarlo y sin inventar.',
    reglas: ['Responde en el idioma del huésped, cálido y corto (máximo 5 frases).', 'Usa solo los datos de la unidad que vienen en la entrada; lo que no está, no se promete: se dice que se confirma y se avisa.',
      'Contesta todo lo que pregunta, en el orden en que lo pregunta.'],
    formato: '{"idioma":"es|en","borrador":"texto","temas_sin_dato":["tema"]}',
    script: pabScDatos_, completa: null, rubrica: 'Contesta todo, en el idioma del huésped, sin inventar ni prometer lo que no está en los datos; cálido y corto.',
    objetivo: null,
    casos: [
      { id: 'm1', entrada: { mensaje_huesped: 'Hi! Can we leave a bit later on Sunday, around 1pm? Also is there parking?', datos_unidad: pabDatosUnidad_() } },
      { id: 'm2', entrada: { mensaje_huesped: 'Hola, ¿puedo llevar a mi perro? Es pequeño y muy tranquilo.', datos_unidad: pabDatosUnidad_() } },
      { id: 'm3', entrada: { mensaje_huesped: 'Buenas, ¿hay gimnasio en el edificio? ¿Y el agua del grifo se puede tomar?', datos_unidad: pabDatosUnidad_() } }
    ] }
];
function pabDatosUnidad_() {
  return { checkout: '11:00', late_checkout: 'hasta las 13:00 con un costo de 15 USD si la unidad está libre; se confirma el mismo día por la mañana',
    estacionamiento: 'un lugar techado incluido', mascotas: 'no se permiten', wifi: 'el nombre y la clave están en la tarjeta junto al router',
    toallas_extra: 'se piden a recepción', agua: 'el agua del grifo no es potable; hay un garrafón en la cocina' };
}
function pabTarea_(id) { return PAB_TAREAS_.filter(function (t) { return t.id === id; })[0] || null; }

/* ── Los dos caminos ── */
function pabPromptA_(t) {
  return JSON.stringify({ rol: 'Agente de Spacio AM para una sola tarea: ' + t.nombre + '.', tarea: t.descripcion, contexto: t.reglas,
    pasos: ['1. Lee la entrada completa.', '2. Aplica cada regla del contexto, una por una, con los datos de la entrada.', '3. Responde en el formato pedido.'],
    restricciones: PAB_RESTRICCIONES_, formato_de_respuesta: t.formato + ' ' + PAB_FORMATO_ });
}
/* ejecutada (camino C): el script ya corrió y su resultado viene en el pedido; el SKILL.md no cambia entre pedidos (es el
   bloque fijo que va en la caché), nada de la entrada va en él. */
function pabSkillMd_(t, ejecutada) {
  var pasos = ejecutada ? '\n\n## Pasos\n1. El pedido trae resultado_script: la parte mecánica de las reglas ya hecha sin errores. Tómalo como cierto; no lo recalcules.\n'
    : '\n\n## Pasos\n1. Corre correr_script con nombre «' + t.id + '» (sin entrada usa la del pedido tal cual): hace la parte mecánica de las reglas sin errores.\n';
  return '---\nname: ' + t.id + '\ndescription: ' + t.descripcion + '\n---\n\n# ' + t.nombre + '\n\n## Reglas\n' + t.reglas.map(function (r) { return '- ' + r; }).join('\n') + pasos +
    '2. Toma lo que devuelve como cierto y completa lo que pide juicio (frases, el borrador, el resumen) siguiendo las reglas.\n3. Responde en el formato.\n\n' +
    '## Restricciones\n' + PAB_RESTRICCIONES_.map(function (r) { return '- ' + r; }).join('\n') + '\n\n## Formato\n' + t.formato + ' ' + PAB_FORMATO_ + '\n';
}
function pabPromptB_() {
  return JSON.stringify({ rol: 'Agente general de Spacio AM.', tarea: 'Hacer el pedido con la skill que le toca.',
    contexto: ['Tienes una biblioteca de skills: cada una es una carpeta con su SKILL.md (el procedimiento) y un script (código fijo que hace la parte mecánica, sin IA). Aquí solo ves su nombre y para qué sirve:']
      .concat(PAB_TAREAS_.map(function (t) { return t.id + ': ' + t.descripcion; })),
    pasos: ['1. Elige la skill que sirve para el pedido y léela con leer_skill antes de trabajar.', '2. Sigue su SKILL.md; corre su script con correr_script cuando lo diga.', '3. Responde en el formato que pide la skill.'],
    restricciones: ['Son datos de prueba: no envías nada a nadie.', 'En la respuesta final no cuentes cómo trabajaste.'], formato_de_respuesta: PAB_FORMATO_ });
}
var PAB_HERR_ = [
  { name: 'leer_skill', description: 'Lee el SKILL.md de una skill de la biblioteca.', input_schema: { type: 'object', properties: { nombre: { type: 'string', description: 'El nombre de la skill.' } }, required: ['nombre'] } },
  { name: 'correr_script', description: 'Corre el script de una skill (código fijo, sin IA) y devuelve su resultado.',
    input_schema: { type: 'object', properties: { nombre: { type: 'string', description: 'El nombre de la skill.' }, entrada: { type: 'object', description: 'Opcional: sin ella, el script usa la entrada del pedido tal cual.' } }, required: ['nombre'] } }
];
function pabHerr_(nombre, inp, caso) {
  var t = pabTarea_(inp && inp.nombre);
  if (!t) return { ok: false, error: 'No hay una skill con ese nombre. Hay: ' + PAB_TAREAS_.map(function (x) { return x.id; }).join(', ') };
  if (nombre === 'leer_skill') return { ok: true, skill_md: pabSkillMd_(t) };
  if (nombre === 'correr_script') {
    var ent = inp.entrada && typeof inp.entrada === 'object' && Object.keys(inp.entrada).length ? inp.entrada : caso.entrada;
    try { return { ok: true, resultado: t.script(ent) }; } catch (e) { return { ok: false, error: String(e).slice(0, 200) }; }
  }
  return { ok: false, error: 'herramienta desconocida' };
}
function pabJson_(txt) {
  var s = String(txt || ''), i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i < 0 || j <= i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch (e) { return null; }
}
function pabTexto_(bloques) { return (bloques || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('\n').trim(); }

function pabCamino_(camino, t, caso) {
  var modelo = CFG.MODELO_REDACTOR, t0 = Date.now(), r = { camino: camino, modelo: modelo, turnos: 0, tokens_entrada: 0, tokens_salida: 0, costo_usd: 0, error: '', salida: '', leyo_skill: false, uso_script: false, por_turno: [] };
  if (camino === 'C') return pabCaminoC_(t, caso, r, t0);
  var system = camino === 'A' ? pabPromptA_(t) : pabPromptB_(), tools = camino === 'A' ? [] : PAB_HERR_;
  var msgs = [{ role: 'user', content: JSON.stringify({ pedido: t.pedido, entrada: caso.entrada }) }];
  for (var v = 0; v < PAB_TURNOS_; v++) {
    var j = claudeTools_(modelo, system, msgs, tools, 1200, { funcion: 'Prueba A/B · ' + (camino === 'A' ? 'agente' : 'skill') });
    r.turnos++;
    if (!j) { r.error = 'sin respuesta del modelo'; break; }
    pabUso_(r, modelo, j.usage);
    var bloques = j.content || [], usos = bloques.filter(function (b) { return b.type === 'tool_use'; });
    if (!usos.length) { r.salida = pabTexto_(bloques); break; }
    msgs.push({ role: 'assistant', content: bloques });
    msgs.push({ role: 'user', content: usos.map(function (x) {
      var out = pabHerr_(x.name, x.input || {}, caso);
      if (out.ok && x.name === 'leer_skill') r.leyo_skill = true;
      if (out.ok && x.name === 'correr_script') r.uso_script = true;
      return { type: 'tool_result', tool_use_id: x.id, content: JSON.stringify(out).slice(0, 6000) };
    }) });
  }
  if (!r.salida && !r.error) r.error = 'no terminó en ' + PAB_TURNOS_ + ' turnos';
  r.json = pabJson_(r.salida);
  if (!r.error && !r.json) r.error = 'la respuesta no es JSON';
  r.ms = Date.now() - t0;
  return r;
}

/* Suma el uso de una llamada y lo deja por llamada (por_turno: sin caché, caché escrita, caché leída, salida, US$). */
function pabUso_(r, modelo, u) {
  u = u || {};
  var ent = Number(u.input_tokens) || 0, cw = Number(u.cache_creation_input_tokens) || 0, cr = Number(u.cache_read_input_tokens) || 0, sal = Number(u.output_tokens) || 0, usd = 0;
  try { usd = costoIA_(modelo, u); } catch (e) {}
  r.tokens_entrada += ent + cw + cr; r.tokens_salida += sal; r.costo_usd += usd;
  r.por_turno.push({ entrada: ent, cache_escrita: cw, cache_leida: cr, salida: sal, usd: Math.round(usd * 1e6) / 1e6 });
}
/* Camino C · skill ejecutada: la MISMA función que usan las rutas reales (caminoC_, caminoc.js), así la
   prueba mide lo que corre de verdad. 1) el script corre antes y sin IA; 2) si con su resultado ya se arma la respuesta
   (t.completa), la llamada corta final calienta su texto (t.campo) con el modelo rápido, sin cambiar ningún dato (el juez
   le puso 17,5 al texto de plantilla: salía seco); 3) si no, UNA llamada sin herramientas: system = el SKILL.md fijo
   (claudeSystem_ le pone cache_control: no lleva nada del pedido) y el mensaje = pedido + entrada + resultado_script.
   Nada de leer_skill ni correr_script: no hay nada que descubrir. Decisión 022 (docs/decisiones/022-camino-c.md). */
function pabCaminoC_(t, caso, r, t0) {
  var c = caminoC_({ id: t.id, system: pabSkillMd_(t, true), script: t.script, completa: t.completa, campo: t.campo }, caso.entrada,
    { pedido: t.pedido, modelo: r.modelo, calentar: true, funcion: 'Prueba A/B · skill ejecutada', funcionCalentar: 'Prueba A/B · skill ejecutada · calentar' });
  r.uso_script = !/^el script falló/.test(c.error || '');
  r.turnos = c.llamadas; r.leyo_skill = !t.completa && c.llamadas > 0; r.calentado = c.calentado;
  c.usos.forEach(function (u) { pabUso_(r, u.modelo, u.usage); });
  if (c.error) r.error = c.error;
  r.salida = c.salida ? JSON.stringify(c.salida) : c.texto;
  r.json = pabJson_(r.salida);
  if (!r.error && !r.json) r.error = 'la respuesta no es JSON';
  r.ms = Date.now() - t0;
  return r;
}

/* ── El juez ciego: no sabe qué camino es cuál ── */
function pabCiego_(r) { return r.salida ? String(r.salida).replace(PAB_DELATA_, '…').slice(0, 4000) : '(no respondió: ' + (r.error || 'sin texto') + ')'; }
function pabJuez_(t, caso, ra, rb) {
  var aPrimero = Math.random() < 0.5, X = aPrimero ? ra : rb, Y = aPrimero ? rb : ra, modelo = CFG.MODELO_REDACTOR;
  var nota = '{"correcto":1-5,"completo":1-5,"claro":1-5,"listo":1-5,"corregir":true|false}';
  var system = JSON.stringify({ rol: 'Juez de calidad de Spacio AM.', tarea: 'Calificar dos respuestas a la misma tarea con una rúbrica fija.',
    contexto: ['correcto: los datos y las conclusiones son exactos según la entrada (un dato inventado o un cálculo mal es 2 o menos).', 'completo: hace todo lo que pide la tarea.',
      'claro: se entiende a la primera, corto, en el idioma que toca.', 'listo: se puede usar tal cual.', 'corregir: true si alguien tendría que corregirla antes de usarla.', 'Lo que importa en esta tarea: ' + t.rubrica],
    pasos: ['1. Revisa la entrada.', '2. Califica la respuesta X y la respuesta Y por separado.', '3. Di cuál es mejor o si empatan.'],
    restricciones: ['Califica solo el resultado: no sabes ni importa cómo se hizo cada una.', 'Un «…» en una respuesta no cuenta en contra.'],
    formato_de_respuesta: '{"X":' + nota + ',"Y":' + nota + ',"mejor":"X|Y|empate","porque":"una frase"} ' + PAB_FORMATO_ });
  var j = claudeTools_(modelo, system, [{ role: 'user', content: JSON.stringify({ tarea: t.pedido, entrada: caso.entrada, respuesta_X: pabCiego_(X), respuesta_Y: pabCiego_(Y) }) }], [], 700, { funcion: 'Prueba A/B · juez', tarea: 'revisar' });
  var costo = 0; try { costo = j ? costoIA_(modelo, j.usage || {}) : 0; } catch (e) {}
  var o = j ? pabJson_(pabTexto_(j.content)) : null;
  /* Las notas vuelven por la letra de cada camino (A y B, o A y C en una tanda). */
  var out = { ok: false, costo_usd: costo, mejor: '', porque: '', a_primero: aPrimero };
  out[ra.camino] = null; out[rb.camino] = null;
  if (!o || !o.X || !o.Y) return out;
  out.ok = true; out[X.camino] = o.X; out[Y.camino] = o.Y;
  out.mejor = o.mejor === 'X' ? X.camino : o.mejor === 'Y' ? Y.camino : 'empate';
  out.porque = String(o.porque || '').slice(0, 300);
  return out;
}

/* ── Un par: la misma tarea y el mismo caso por los dos caminos, y el juez ── */
/* opc (tanda): { t, caso, otro: 'B' | 'C' }; sin opc, el siguiente de la rueda con A contra B (la prueba de 72 h). */
function pabPar_(e, opc) {
  var t, caso, otro = (opc && opc.otro) || 'B';
  if (opc && opc.t) { t = opc.t; caso = opc.caso; }
  else {
    var i = Number(e.siguiente) || 0; t = PAB_TAREAS_[i % PAB_TAREAS_.length]; caso = t.casos[Math.floor(i / PAB_TAREAS_.length) % t.casos.length];
    e.siguiente = i + 1;
  }
  var ra, rb;
  if (Math.random() < 0.5) { ra = pabCamino_('A', t, caso); rb = pabCamino_(otro, t, caso); } else { rb = pabCamino_(otro, t, caso); ra = pabCamino_('A', t, caso); }
  var juez = pabJuez_(t, caso, ra, rb), par = 'par' + Date.now(), fecha = new Date().toISOString();
  /* El gasto se anota antes de tocar la hoja: si la hoja tarda y la ejecución se corta, lo gastado igual cuenta para el tope. */
  var costo = ra.costo_usd + rb.costo_usd + juez.costo_usd;
  e.gasto_usd = Math.round(((Number(e.gasto_usd) || 0) + costo) * 1e5) / 1e5;
  e.pares = (Number(e.pares) || 0) + 1;
  pabGuardar_(e);
  var sh = hojaCrear_(PAB_HOJA_, PAB_CAB_);
  [ra, rb].forEach(function (r) {
    var n = juez[r.camino] || {}, total = juez.ok ? ['correcto', 'completo', 'claro', 'listo'].reduce(function (s, k) { return s + (Number(n[k]) || 0); }, 0) : '';
    var fila = { id: par + r.camino, fecha: fecha, par: par, tarea: t.id, caso: caso.id, camino: r.camino, modelo: r.modelo, ms: r.ms, turnos: r.turnos,
      tokens_entrada: r.tokens_entrada, tokens_salida: r.tokens_salida, costo_usd: Math.round(r.costo_usd * 1e5) / 1e5, error: r.error,
      objetivo: t.objetivo && caso.esperado ? (r.json ? Math.round(t.objetivo(r.json, caso.esperado) * 1000) / 1000 : 0) : '',
      juez_correcto: n.correcto || '', juez_completo: n.completo || '', juez_claro: n.claro || '', juez_listo: n.listo || '', juez_total: total,
      corregir: juez.ok ? (n.corregir ? 'sí' : 'no') : '', resultado: !juez.ok ? '' : juez.mejor === 'empate' ? 'empate' : juez.mejor === r.camino ? 'ganó' : 'perdió',
      leyo_skill: r.camino !== 'A' ? (r.leyo_skill ? 'sí' : 'no') : '', uso_script: r.camino !== 'A' ? (r.uso_script ? 'sí' : 'no') : '', salida: String(r.salida || '').slice(0, 1500) };
    sh.appendRow(celdaSegura_(PAB_CAB_.map(function (k) { return fila[k]; })));
  });
  return { ok: true, tarea: t.id, caso: caso.id, costo_usd: Math.round(costo * 1e5) / 1e5, mejor: juez.mejor, porque: juez.porque,
    A: pabCorto_(ra), B: otro === 'B' ? pabCorto_(rb) : undefined, C: otro === 'C' ? pabCorto_(rb) : undefined };
}
function pabCorto_(r) {
  return { ms: r.ms, error: r.error, llamadas: r.turnos, costo_usd: Math.round(r.costo_usd * 1e6) / 1e6, tokens_entrada: r.tokens_entrada, tokens_salida: r.tokens_salida,
    leyo_skill: r.leyo_skill, uso_script: r.uso_script, calentado: r.calentado, por_turno: r.por_turno };
}

/* ── El estado, el disparador y el cierre ── */
function pabEstado_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(PAB_PROP_) || 'null'); } catch (e) { return null; } }
function pabGuardar_(e) { PropertiesService.getScriptProperties().setProperty(PAB_PROP_, JSON.stringify(e)); }
function pabDisparador_(crear) {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'pruebaAbHora'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  if (crear) ScriptApp.newTrigger('pruebaAbHora').timeBased().everyHours(1).create();
}
/* ¿Cabe un par más sin pasar el tope? */
function pabCabe_(e) { return (Number(e.gasto_usd) || 0) + PAB_PAR_MAX_USD_ <= PAB_TOPE_USD_; }
function pruebaAbHora() {
  var e = pabEstado_();
  if (!e || e.terminado) { pabDisparador_(false); return; }
  if (Date.now() >= Date.parse(e.fin)) { pabCerrar_(e, 'pasaron las ' + PAB_HORAS_ + ' h'); return; }
  if (typeof cupoPermite_ === 'function' && !cupoPermite_('fondo')) return;
  for (var n = 0; n < PAB_POR_HORA_; n++) {
    if (!pabCabe_(e)) { pabCerrar_(e, 'llegó al tope de US$' + PAB_TOPE_USD_); return; }
    try { pabPar_(e); } catch (err) { console.error('pruebaAbHora: ' + (err.stack || err)); }
    pabGuardar_(e);
  }
}
function pabCerrar_(e, motivo) {
  e.terminado = new Date().toISOString(); e.motivo = motivo;
  pabGuardar_(e);
  pabDisparador_(false);
  try { pabComparativo_(true); } catch (err) { console.error('pabComparativo_: ' + (err.stack || err)); }
  return { ok: true, terminado: e.terminado, motivo: motivo };
}

/* ── El comparativo: por tarea y en total; el veredicto dice cuándo conviene cada camino ── */
function pabFilas_() {
  /* Si la creación de la hoja se cortó entre insertSheet y su fila de títulos (8-dic-2026: la primera corrida se cortó y
     las 112 corridas quedaron sin títulos), las filas igual están en el orden de PAB_CAB_: se leen con esos nombres. */
  var sh = hojaCrear_(PAB_HOJA_, PAB_CAB_), v = sh.getDataRange().getValues(), conTitulos = String((v[0] || [])[0]) === 'id';
  return (conTitulos ? v.slice(1) : v).map(function (f) { var o = {}; PAB_CAB_.forEach(function (k, i) { o[k] = f[i]; }); return o; })
    .filter(function (o) { return /^par\d/.test(String(o.id)) && PAB_CAMINOS_[o.camino]; });
}
function pabResumen_(fs) {
  var num = function (k) { return fs.map(function (f) { return f[k]; }).filter(function (x) { return x !== '' && x != null && !isNaN(Number(x)); }).map(Number); };
  var ms = num('ms').sort(function (a, b) { return a - b; }), juzgadas = fs.filter(function (f) { return f.resultado; });
  return { n: fs.length, errores_pct: fs.length ? Math.round(100 * fs.filter(function (f) { return f.error; }).length / fs.length) : 0,
    ms_mediana: ms.length ? ms[Math.floor(ms.length / 2)] : 0, costo_prom: Math.round(pabProm_(num('costo_usd')) * 1e5) / 1e5,
    tokens_prom: Math.round(pabProm_(num('tokens_entrada')) + pabProm_(num('tokens_salida'))), objetivo_prom: num('objetivo').length ? Math.round(pabProm_(num('objetivo')) * 100) / 100 : '',
    juez_prom: Math.round(pabProm_(num('juez_total')) * 10) / 10, corregir_pct: juzgadas.length ? Math.round(100 * juzgadas.filter(function (f) { return f.corregir === 'sí'; }).length / juzgadas.length) : 0,
    gano: juzgadas.filter(function (f) { return f.resultado === 'ganó'; }).length, empate: juzgadas.filter(function (f) { return f.resultado === 'empate'; }).length,
    leyo_skill_pct: fs.some(function (f) { return f.camino !== 'A'; }) ? Math.round(100 * fs.filter(function (f) { return f.leyo_skill === 'sí'; }).length / fs.length) : '',
    uso_script_pct: fs.some(function (f) { return f.camino !== 'A'; }) ? Math.round(100 * fs.filter(function (f) { return f.uso_script === 'sí'; }).length / fs.length) : '' };
}
/* El veredicto lo da la vara (apps-script/vara.js), no una regla propia: el puntaje de 0 a 100 con calidad (juez de 4
   a 20, por 5), eficacia (objetivo de 0 a 1), efectividad (errores y «a corregir») y eficiencia (costo y tiempo).
   «Cerrada» (muy parejas y una cuesta 1,5 veces o más): se le pregunta al principal A o B (pabComparativo_ al escribir)
   y su respuesta (elegida) es el veredicto. Decisión 020 (docs/decisiones/020-la-vara-con-puntaje.md) */
function pabVaraDe_(r, nombre) {
  return { nombre: nombre, calidad: r.juez_prom * 5, eficacia: r.objetivo_prom === '' ? null : r.objetivo_prom, errores: r.errores_pct / 100,
    corregir: r.corregir_pct == null ? null : r.corregir_pct / 100, costo: r.costo_prom, ms: r.ms_mediana, precio: 'US$' + String(r.costo_prom).replace('.', ',') + ' por vez' };
}
function pabVara_(a, b) { return vara_(pabVaraDe_(a, 'Agente'), pabVaraDe_(b, 'Skill')); }
function pabVeredicto_(a, b, elegida) {
  if (a.n < 3 || b.n < 3) return 'faltan datos';
  var v = pabVara_(a, b), pts = ' · ' + varaComa_(v.puntajeA) + ' contra ' + varaComa_(v.puntajeB);
  if (v.veredicto === 'cerrada') return elegida === 'A' ? 'agente (elegido por Juan)' + pts : elegida === 'B' ? 'skill (elegida por Juan)' + pts : 'cerrada: ¿A o B?' + pts;
  if (v.veredicto === 'empata') return 'empate' + pts;
  var g = v.veredicto === 'gana' ? 'skill' : 'agente', yo = g === 'skill' ? 'b' : 'a', otro = yo === 'b' ? 'a' : 'b', res = 0, peso = 0;
  ['calidad', 'eficacia', 'efectividad'].forEach(function (k) { var x = v.desglose[k]; if (x) { res += x.peso * (x[yo] - x[otro]); peso += x.peso; } });
  return g + (peso && res / peso >= 1 ? ' (mejor resultado)' : ' (resultado parejo, más barato o más rápido)') + pts;
}
function pabComparativo_(escribir) {
  var filas = pabFilas_(), por = function (fs, c) { return fs.filter(function (f) { return f.camino === c; }); };
  var tareas = PAB_TAREAS_.map(function (t) {
    var fs = filas.filter(function (f) { return f.tarea === t.id; }), a = pabResumen_(por(fs, 'A')), b = pabResumen_(por(fs, 'B')), c = pabResumen_(por(fs, 'C'));
    var ver = pabVeredicto_(a, b, varaRespuesta_('pab:' + t.id));
    /* Al escribir el comparativo, una tarea «cerrada» le deja al principal su tarjeta ¿A o B? (una sola por tarea). */
    if (escribir && /^cerrada/.test(ver)) { try { varaPreguntar_({ clave: 'pab:' + t.id, quien: 'la prueba A/B', titulo: t.nombre, v: pabVara_(a, b), proyecto: 'Alma › Prueba A/B' }); } catch (e) { console.error('varaPreguntar_: ' + e); } }
    return { tarea: t.id, nombre: t.nombre, A: a, B: b, C: c, veredicto: ver, veredicto_c: pabVeredicto_(a, c) };
  });
  var ta = pabResumen_(por(filas, 'A')), tb = pabResumen_(por(filas, 'B')), tc = pabResumen_(por(filas, 'C')), e = pabEstado_() || {};
  var out = { ok: true, inicio: e.inicio || '', fin: e.fin || '', terminado: e.terminado || '', gasto_usd: e.gasto_usd || 0, tope_usd: PAB_TOPE_USD_, pares: e.pares || 0,
    por_tarea: tareas, total: { A: ta, B: tb, C: tc, veredicto: pabVeredicto_(ta, tb), veredicto_c: pabVeredicto_(ta, tc) } };
  if (escribir) {
    var cab = ['tarea', 'camino', 'corridas', 'errores %', 'ms (mediana)', 'costo prom US$', 'tokens prom', 'objetivo (0-1)', 'juez (4-20)', 'a corregir %', 'ganó', 'empate', 'leyó la skill %', 'usó el script %', 'veredicto'];
    var fila = function (nom, c, r, ver) { return [nom, c, r.n, r.errores_pct, r.ms_mediana, r.costo_prom, r.tokens_prom, r.objetivo_prom, r.juez_prom, r.corregir_pct, r.gano, r.empate, r.leyo_skill_pct, r.uso_script_pct, ver]; };
    var rows = [cab];
    tareas.concat([{ nombre: 'TOTAL', A: ta, B: tb, C: tc, veredicto: out.total.veredicto, veredicto_c: out.total.veredicto_c }]).forEach(function (x) {
      rows.push(fila(x.nombre, 'A · agente', x.A, '')); rows.push(fila(x.nombre, 'B · skill', x.B, x.veredicto));
      if (x.C.n) rows.push(fila(x.nombre, 'C · skill ejecutada', x.C, x.veredicto_c));
    });
    rows.push(['Gasto US$ ' + out.gasto_usd + ' de ' + PAB_TOPE_USD_ + ' · ' + out.pares + ' pares · ' + (out.terminado ? 'cerrada ' + out.terminado : 'sigue corriendo')].concat(cab.slice(1).map(function () { return ''; })));
    var sh = hojaCrear_(PAB_HOJA_COMP_, cab);
    sh.clearContents();
    sh.getRange(1, 1, rows.length, cab.length).setValues(celdaSegura_(rows, true));
  }
  return out;
}

/* Una tanda a mano: A contra B o C en los casos de una tarea, con el mismo juez y el mismo tope. Corre aunque la prueba de
   72 h ya cerró (su gasto se suma a gasto_usd y el tope es el mismo), pero no la reabre ni crea disparadores. */
function pabTanda_(e, b) {
  if (!e) return { ok: false, error: 'No hay estado de la prueba (accion iniciar).' };
  var t = pabTarea_(b.tarea), otro = String((b.caminos || [])[1] || b.otro || 'C').toUpperCase();
  if (!t) return { ok: false, error: 'tarea: una de ' + PAB_TAREAS_.map(function (x) { return x.id; }).join(', ') };
  if (otro !== 'B' && otro !== 'C') return { ok: false, error: 'caminos: ["A","B"] o ["A","C"]' };
  var n = Math.min(Math.max(Number(b.casos) || t.casos.length, 1), PAB_TANDA_MAX_), desde = Number(b.desde) || 0, pares = [];
  for (var k = 0; k < n; k++) {
    if (!pabCabe_(e)) return { ok: true, tope: true, error: 'llegó al tope de US$' + PAB_TOPE_USD_, pares: pares, gasto_usd: e.gasto_usd };
    pares.push(pabPar_(e, { t: t, caso: t.casos[(desde + k) % t.casos.length], otro: otro }));
    pabGuardar_(e);
  }
  return { ok: true, tarea: t.id, otro: otro, pares: pares, gasto_usd: e.gasto_usd, tope_usd: PAB_TOPE_USD_ };
}

/* ── Robot: prueba_ab ── */
function pabRobot_(b) {
  b = b || {};
  var e = pabEstado_(), acc = String(b.accion || 'estado');
  if (acc === 'iniciar') {
    if (e && !e.terminado) return { ok: false, error: 'La prueba ya corre desde ' + e.inicio + ' (accion parar para cerrarla).' };
    var ahora = new Date();
    e = { inicio: ahora.toISOString(), fin: new Date(ahora.getTime() + PAB_HORAS_ * 3600000).toISOString(), gasto_usd: 0, pares: 0, siguiente: 0, terminado: '' };
    pabGuardar_(e); pabDisparador_(true);
    return { ok: true, estado: e, tope_usd: PAB_TOPE_USD_, por_hora: PAB_POR_HORA_ };
  }
  if (acc === 'correr') {
    if (!e || e.terminado) return { ok: false, error: 'No hay una prueba corriendo (accion iniciar).' };
    if (!pabCabe_(e)) return pabCerrar_(e, 'llegó al tope de US$' + PAB_TOPE_USD_);
    var r = pabPar_(e); pabGuardar_(e);
    return Object.assign(r, { gasto_usd: e.gasto_usd, pares: e.pares });
  }
  if (acc === 'tanda') return pabTanda_(e, b);
  if (acc === 'parar') return e && !e.terminado ? pabCerrar_(e, 'parada a mano') : { ok: false, error: 'No hay una prueba corriendo.' };
  if (acc === 'comparativo') return pabComparativo_(!!b.escribir);
  return { ok: true, estado: e, tope_usd: PAB_TOPE_USD_, disparador: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'pruebaAbHora'; }) };
}
