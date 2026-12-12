/* ═══ ARMADOR DE CLIPS DEL RECETARIO (Juan, 12-dic-2026; specs/2026-12-12-recetario, H8 · T5) ═══════════════════════════
   El problema: en los borradores de hamburguesa el cuchillo bajaba en una dirección y la carne se abría en otra, y la carne
   molida parecía bistec. El modelo de video no entiende el cuchillo: mezcla lo que vio. Por eso NADIE escribe el prompt de
   un clip: lo arma esta función desde campos obligatorios y tablas (escalón 1 de docs/PIRAMIDE.md: que un prompt mal
   escrito no se pueda escribir).
     · tipo_toma: uno de los 6 de la guía de estilo (paisaje, retrato, manos, macro, cenital, fuego). Paisaje y retrato no
       llevan alimento ni corte: este armador es para los clips de cocina y los rechaza con el porqué.
     · lente, movimiento, luz y color: de listas fijas, y solo las que su tipo de toma admite.
     · alimento: del catálogo; cada uno trae su textura escrita con palabras de textura y sus palabras prohibidas
       (la carne molida prohíbe steak, grain, fibers, medium rare…: traen bistec).
     · accion: UNA sola (el campo no acepta listas), solo las posibles para ese alimento, con su herramienta y su dirección.
     · resultado: NO se escribe. Lo calcula el armador con la tabla de física (FISICA): si la hoja baja vertical, salen
       mitades izquierda y derecha; si va horizontal, la capa de arriba se levanta de la de abajo.
     · mano y sujeta: una mano trabaja y la otra sujeta (o queda fuera de cuadro): nunca manos sin oficio.
   Después de generar, el clip se revisa con la lista de fotogramas (revision): se marca a mano sí o no sobre las hojas de
   contacto de «Ver video»; un solo «no» lo deja «rechazado» y se rehace con el prompt corregido, nunca se arregla en edición.
   El Hub solo muestra un clip «aceptado» (apps-script/recetariochef.js exige la lista marcada).

   Desde la tarea diaria (Node, sin red):
     node tools/recetario-clip.js catalogo                         lo que se puede pedir (tomas, alimentos, acciones…)
     node tools/recetario-clip.js armar '<campos JSON>'            → { ok, prompt, generar, resultado, revision } o { ok:false, error }
     node tools/recetario-clip.js revisar '<campos>' '<marcas>'    → { ok, estado: aceptado|rechazado, marcas, noes }
   Como módulo: const C = require('./tools/recetario-clip.js'); C.armar(campos) (lanza ErrorArmador si algo no cuadra),
   C.revision(campos) (la lista que le toca a ese clip) y C.veredicto(campos, marcas).
   Fuentes: la guía de estilo de cocina y la física del corte (trabajo de estilo, 12-dic-2026), con palabras de Alma.
   Revisión: .github/recetario-clip.js. */
'use strict';

class ErrorArmador extends Error {}
const no = m => { throw new ErrorArmador(m); };

/* El modelo y el formato de todos los clips del Recetario (Juan, 12-dic-2026: 720p, 5 s, 9:16). */
const GENERAR = { model: 'seedance_2_5', aspect_ratio: '9:16', duration: 5, resolution: '720p' };

/* Los 6 tipos de toma de la guía. «tipos» = los tipos de acción física que cada toma admite. */
const TOMAS = {
  paisaje: { es: 'Paisaje de apertura', en: 'Wide establishing shot at blue hour', lentes: [24, 35], movimientos: ['dron_avanza', 'paneo_lento'], velocidad: 'Real time.', tipos: [] },
  retrato: { es: 'Retrato del chef', en: 'Medium close-up portrait, profile, looking off-frame', lentes: [50, 85], movimientos: ['acercamiento_lento'], velocidad: 'Real time.', tipos: [] },
  manos: { es: 'Manos trabajando', en: 'Close-up of hands at a dark wooden work surface', lentes: [50, 85, 100], movimientos: ['slider_izq_der', 'slider_der_izq', 'fija'], velocidad: '50% slow motion.', tipos: ['partir', 'rebanar', 'presion', 'volteo', 'inmersion', 'rallado', 'vertido'] },
  macro: { es: 'Macro de comida', en: 'Extreme macro close-up', lentes: [100], dioptria: true, movimientos: ['fija', 'micro_slider'], velocidad: '30% slow motion.', tipos: ['partir', 'rebanar', 'vertido', 'rallado'] },
  cenital: { es: 'Cenital', en: 'Top-down overhead shot, centered', lentes: [35, 50], movimientos: ['fija'], velocidad: 'Real time.', tipos: ['emplatado', 'vertido', 'rallado'] },
  fuego: { es: 'Fuego y vapor', en: 'Extreme close-up over a hot cast-iron griddle, black background', lentes: [85, 100], movimientos: ['fija'], velocidad: '25% slow motion.', tipos: ['presion', 'volteo'] }
};
const MOVIMIENTOS = {
  slider_izq_der: 'very slow lateral slider move from left to right',
  slider_der_izq: 'very slow lateral slider move from right to left',
  micro_slider: 'a barely perceptible micro slider move',
  fija: 'locked off, perfectly still',
  acercamiento_lento: 'very slow push-in',
  dron_avanza: 'slow high drone move forward',
  paneo_lento: 'slow steady pan'
};
const LUCES = {
  ventana_izquierda: 'single soft window light from camera left, soft diffused key, the right side falls into shadow',
  ventana_derecha: 'single soft window light from camera right, soft diffused key, the left side falls into shadow',
  contraluz_calido: 'single small warm light from behind the subject, rim-lighting the edges and any steam, the front falls into soft shadow'
};
const COLORES = {
  documental: 'deep but detailed blacks, cool teal shadows, warm amber highlights, muted background colors, natural saturated food colors, gentle highlight roll-off, subtle vignette, fine filmic texture',
  fuego: 'deep but detailed blacks, cool teal shadows, strong warm amber highlights from the heat, muted background colors, natural saturated food colors, gentle highlight roll-off, subtle vignette, fine filmic texture'
};
const HERRAMIENTAS = {
  cuchillo_de_sierra: { en: 'a serrated bread knife', modo: 'with a gentle sawing motion' },
  cuchillo_de_chef: { en: "a chef's knife", modo: 'with steady even pressure' },
  espatula: { en: 'a flat metal spatula', modo: 'in one smooth motion' },
  rallador: { en: 'a fine box grater', modo: 'with light even strokes' },
  dedos: { en: 'the fingertips', modo: 'slowly' },
  cuchara: { en: 'a spoon', modo: 'slowly' },
  mano: { en: 'the open hand', modo: 'gently' },
  bolsa_sellada: { en: 'a sealed vacuum bag held by its top edge', modo: 'slowly' }
};
/* Las direcciones posibles (física del corte, regla 2). */
const DIRECCIONES = { arriba_abajo: 'de arriba abajo', horizontal: 'horizontal', lejos_de_camara: 'lejos de la cámara', hacia_camara: 'hacia la cámara' };

/* LA TABLA DE FÍSICA: tipo de acción × dirección → el gesto y el RESULTADO. El resultado sale solo de aquí: nadie lo escribe.
   {h} = la herramienta, {a} = el alimento, {m} = el modo de la herramienta. */
const FISICA = {
  partir: {
    arriba_abajo: { gesto: 'pushes {h} straight down through the center of {a} {m}; the blade travels top to bottom and stays in contact with the food the whole time', resultado: 'the food separates into left and right halves along the vertical knife line', es: 'mitades izquierda y derecha' },
    horizontal: { gesto: 'draws {h} horizontally through {a}, parallel to the board, {m}; the blade stays level and in contact with the food', resultado: 'the top layer lifts off the bottom layer along the horizontal knife line', es: 'capa de arriba y capa de abajo' },
    lejos_de_camara: { gesto: 'pushes {h} straight away from the camera through {a} {m}; the blade stays in contact with the food', resultado: 'the food separates into a front piece and a back piece along the knife line', es: 'pieza de adelante y pieza de atrás' },
    hacia_camara: { gesto: 'draws {h} straight toward the camera through {a} {m}; the blade stays in contact with the food', resultado: 'the food separates into a front piece and a back piece along the knife line', es: 'pieza de adelante y pieza de atrás' }
  },
  rebanar: {
    arriba_abajo: { gesto: 'presses {h} straight down through the end of {a} {m}; the blade stays in contact with the food', resultado: 'one even slice falls away to the side along the vertical knife line while the rest of the piece stays still', es: 'una rebanada que cae de lado' }
  },
  presion: {
    arriba_abajo: { gesto: 'presses {h} straight down on {a} with even pressure', resultado: 'the food flattens and spreads outward at the edges, staying in one piece', es: 'se aplana y se abre en las orillas, en una pieza' }
  },
  volteo: {
    horizontal: { gesto: 'slides {h} flat under {a}, parallel to the surface, and turns it over once {m}', resultado: 'the food lands upside down in the same spot with the browned side now facing up', es: 'cae boca abajo en el mismo lugar, lo dorado arriba' }
  },
  inmersion: {
    arriba_abajo: { gesto: 'lowers {h} holding {a} straight down into a water bath {m}', resultado: 'the bag sinks fully below the surface and the water closes over it with small ripples that spread outward', es: 'la bolsa se hunde entera; ondas pequeñas hacia afuera' }
  },
  rallado: {
    arriba_abajo: { gesto: 'draws {a} straight down across the teeth of {h} {m}', resultado: 'fine shreds fall straight down and gather in a small loose pile under the grater', es: 'hebras que caen derecho y se juntan abajo' }
  },
  vertido: {
    arriba_abajo: { gesto: 'lets {a} fall from {h} straight down from above {m}', resultado: 'it falls straight down under gravity and settles on the surface without bouncing back up', es: 'cae derecho por la gravedad y se queda' }
  },
  emplatado: {
    arriba_abajo: { gesto: 'enters from the top of the frame and lowers {a} straight down with {h} into place {m}', resultado: 'it rests exactly where it is placed; nothing slides, bounces or floats', es: 'queda donde se pone; nada se desliza' }
  }
};

/* Lo que sale del alimento sigue la gravedad (regla 6). Cada alimento dice cuáles le tocan. */
const SECUNDARIA = {
  jugo_baja: 'a little juice runs down the cut face and pools on the board',
  vapor_sube: 'steam rises slowly and curls upward',
  queso_se_estira: 'melted cheese stretches in thin strands between the pieces until the strands break',
  migas_caen: 'a few crumbs fall straight down and stay near the cut',
  grasa_chisporrotea: 'fat sizzles out from under the edges and stays on the griddle'
};

/* Palabras que rompen la física en cualquier clip (explosiones, tajos de un golpe, varias acciones). */
const PROHIBIDAS_SIEMPRE = ['explode', 'explodes', 'burst', 'bursts', 'splash', 'splashes', 'in one swipe', 'swirls dramatically', 'and then', 'lifts and reveals', 'zoom in', 'handheld', 'shaky'];
const CARNE_MOLIDA_NO = ['steak', 'sirloin', 'ribeye', 'slice of beef', 'grain', 'fiber', 'fibers', 'medium rare', 'carpaccio', 'juicy beef'];

/* El catálogo. Cada alimento: cómo se dice, su textura (palabras de textura, no de antojo), lo prohibido, la física
   secundaria que le toca y sus acciones (cada una con su tipo de física, herramientas y direcciones posibles). */
const ALIMENTOS = {
  hamburguesa_carne_molida: {
    es: 'Hamburguesa armada (carne molida)',
    en: 'a stacked burger (toasted brioche bun, one thick ground-beef patty, melted cheddar)',
    textura: 'the patty is coarse, loose, crumbly ground meat with irregular edges and flecks of white fat, pink-brown center, no muscle grain; the soft brioche crumb compresses under the blade and springs back',
    prohibidas: CARNE_MOLIDA_NO,
    secundaria: ['jugo_baja', 'queso_se_estira', 'migas_caen', 'vapor_sube'],
    acciones: {
      cortar_por_la_mitad: { tipo: 'partir', herramientas: ['cuchillo_de_sierra'], direcciones: ['arriba_abajo'] },
      tapar: { tipo: 'emplatado', herramientas: ['mano'], direcciones: ['arriba_abajo'] }
    }
  },
  torta_carne_molida: {
    es: 'Torta de carne molida (sola)',
    en: 'one thick round ground-beef patty',
    textura: 'coarse, loose, crumbly ground meat with irregular cracked edges and flecks of white fat, no smooth surfaces, no muscle grain',
    prohibidas: CARNE_MOLIDA_NO,
    secundaria: ['vapor_sube', 'grasa_chisporrotea'],
    acciones: {
      aplastar: { tipo: 'presion', herramientas: ['espatula', 'mano'], direcciones: ['arriba_abajo'] },
      voltear: { tipo: 'volteo', herramientas: ['espatula'], direcciones: ['horizontal'] },
      meter_al_agua: { tipo: 'inmersion', herramientas: ['bolsa_sellada'], direcciones: ['arriba_abajo'] }
    }
  },
  bistec: {
    es: 'Bistec (músculo entero)',
    en: 'a thick whole-muscle beef steak',
    textura: 'long parallel muscle fibers, a clean smooth cut face, an even pink center and a dark seared crust',
    prohibidas: ['ground', 'minced', 'crumbly', 'patty', 'burger'],
    secundaria: ['jugo_baja', 'vapor_sube'],
    acciones: {
      rebanar: { tipo: 'rebanar', herramientas: ['cuchillo_de_chef'], direcciones: ['arriba_abajo'] },
      voltear: { tipo: 'volteo', herramientas: ['espatula'], direcciones: ['horizontal'] },
      meter_al_agua: { tipo: 'inmersion', herramientas: ['bolsa_sellada'], direcciones: ['arriba_abajo'] }
    }
  },
  pan_brioche: {
    es: 'Pan brioche',
    en: 'a round brioche bun',
    textura: 'a shiny golden crust and a soft, airy crumb that compresses under the blade and springs back',
    prohibidas: ['crunchy baguette', 'crackers'],
    secundaria: ['migas_caen'],
    acciones: { abrir_a_lo_largo: { tipo: 'partir', herramientas: ['cuchillo_de_sierra'], direcciones: ['horizontal'] } }
  },
  parmigiano: {
    es: 'Parmigiano Reggiano añejo',
    en: 'a wedge of aged Parmigiano Reggiano',
    textura: 'hard, dry and granular with tiny white crystals; it breaks into small shards and never stretches',
    prohibidas: ['melted', 'stretch', 'stretches', 'gooey', 'oozing', 'mozzarella'],
    secundaria: [],
    acciones: { rallar: { tipo: 'rallado', herramientas: ['rallador'], direcciones: ['arriba_abajo'] } }
  },
  sal_en_escamas: {
    es: 'Sal en escamas',
    en: 'flaky sea salt',
    textura: 'thin, flat, translucent white flakes that catch the backlight',
    prohibidas: ['powder', 'sugar'],
    secundaria: [],
    acciones: { espolvorear: { tipo: 'vertido', herramientas: ['dedos'], direcciones: ['arriba_abajo'] } }
  },
  salsa: {
    es: 'Salsa espesa',
    en: 'a glossy, slightly thick sauce',
    textura: 'smooth and glossy; it runs slowly, keeps its shine and pools at the lowest point',
    prohibidas: ['foam', 'bubbling over'],
    secundaria: ['vapor_sube'],
    acciones: { napar: { tipo: 'vertido', herramientas: ['cuchara'], direcciones: ['arriba_abajo'] } }
  },
  zanahoria: {
    es: 'Zanahoria cruda',
    en: 'a whole raw carrot',
    textura: 'crisp and dense; it snaps cleanly, shows bright orange rings on the cut face and never stretches or bends',
    prohibidas: ['stretch', 'gooey', 'melted', 'limp', 'mushy'],
    secundaria: [],
    acciones: {
      rebanar: { tipo: 'rebanar', herramientas: ['cuchillo_de_chef'], direcciones: ['arriba_abajo'] },
      partir_a_lo_largo: { tipo: 'partir', herramientas: ['cuchillo_de_chef'], direcciones: ['arriba_abajo', 'lejos_de_camara'] }
    }
  }
};

const MANOS = { derecha: 'right', izquierda: 'left' };
const SUJETA = {
  ninguna: 'the other hand stays out of frame',
  pieza: 'the {o} hand fingertips hold the food steady, curled away from the blade',
  pan_de_arriba: 'the {o} hand fingertips hold the top bun flat',
  tabla: 'the {o} hand rests flat on the board, away from the action',
  borde_del_plato: 'the {o} hand steadies the rim of the plate'
};
const OBLIGATORIOS = ['tipo_toma', 'lente', 'movimiento', 'luz', 'color', 'alimento', 'accion', 'herramienta', 'direccion', 'mano', 'sujeta'];
const OPCIONALES = ['secundaria', 'escenario'];
const NOMBRES = { tipo_toma: 'tipo de toma', lente: 'lente', movimiento: 'movimiento', luz: 'luz', color: 'color', alimento: 'alimento', accion: 'acción', herramienta: 'herramienta', direccion: 'dirección', mano: 'mano', sujeta: 'qué sujeta la otra mano' };
const CIERRE = 'Documentary food cinematography, realistic physics, single continuous shot, no cut, no extra hands, no text, no logos.';

const lista = o => Object.keys(o).join(', ');
const de = (tabla, k, campo) => (Object.prototype.hasOwnProperty.call(tabla, k) ? tabla[k] : no('«' + k + '» no es un valor de ' + campo + '. Usa uno de: ' + lista(tabla) + '.'));

/* ¿Aparece la palabra prohibida? Cuenta solo si no va negada: «no muscle grain» o «never stretches» dicen lo contrario. */
function aparece(texto, p) { return new RegExp('(?<!\\b(?:no|not|never)\\s+(?:\\w+\\s+)?)\\b' + p.replace(/ /g, '\\s+') + '\\b').test(texto); }

/* Revisa los campos y devuelve lo que el prompt necesita, ya normalizado. Se niega con el porqué y qué usar en su lugar. */
function validar(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) no('Pasa los campos como un objeto.');
  if ('resultado' in c) no('«resultado» no se escribe: lo calcula el armador desde la dirección (tabla FISICA). Quita ese campo.');
  if ('prompt' in c) no('El prompt no se escribe a mano: lo arma esta función desde los campos.');
  const raros = Object.keys(c).filter(k => OBLIGATORIOS.indexOf(k) < 0 && OPCIONALES.indexOf(k) < 0);
  if (raros.length) no('Campos que el armador no conoce: ' + raros.join(', ') + '. Los campos son: ' + OBLIGATORIOS.concat(OPCIONALES).join(', ') + '.');
  if (Array.isArray(c.accion) || /[,;+]|\by\b|\band\b/.test(String(c.accion || ''))) no('Una sola acción por clip: 5 s alcanzan para un gesto. Si la receta necesita dos, son dos clips.');
  const falta = OBLIGATORIOS.filter(k => c[k] == null || c[k] === '');
  if (falta.length) no('Falta ' + falta.map(k => NOMBRES[k]).join(', ') + '. Todos son obligatorios: sin ' + NOMBRES[falta[0]] + ' el modelo elige al azar.');
  const toma = de(TOMAS, c.tipo_toma, 'tipo de toma');
  if (!toma.tipos.length) no('«' + c.tipo_toma + '» (' + toma.es + ') no lleva alimento ni acción: este armador es para clips de cocina. Usa manos, macro, cenital o fuego.');
  const lente = Number(c.lente);
  if (toma.lentes.indexOf(lente) < 0) no('Con «' + c.tipo_toma + '» el lente va entre ' + toma.lentes.join(', ') + ' mm.');
  de(MOVIMIENTOS, c.movimiento, 'movimiento');
  if (toma.movimientos.indexOf(c.movimiento) < 0) no('Con «' + c.tipo_toma + '» el movimiento es uno de: ' + toma.movimientos.join(', ') + ' (lento y con motivo; nada de zoom ni cámara en mano).');
  de(LUCES, c.luz, 'luz'); de(COLORES, c.color, 'color');
  const al = de(ALIMENTOS, c.alimento, 'alimento');
  const acc = Object.prototype.hasOwnProperty.call(al.acciones, c.accion) ? al.acciones[c.accion] : no('«' + c.accion + '» no es posible con ' + c.alimento + '. Acciones posibles: ' + lista(al.acciones) + '.');
  if (toma.tipos.indexOf(acc.tipo) < 0) no('Una toma «' + c.tipo_toma + '» no sirve para ' + c.accion + ' (' + acc.tipo + '). Tomas que sí: ' + Object.keys(TOMAS).filter(k => TOMAS[k].tipos.indexOf(acc.tipo) >= 0).join(', ') + '.');
  de(HERRAMIENTAS, c.herramienta, 'herramienta');
  if (acc.herramientas.indexOf(c.herramienta) < 0) no('Para ' + c.accion + ' la herramienta es ' + acc.herramientas.join(' o ') + ', no ' + c.herramienta + '.');
  de(DIRECCIONES, c.direccion, 'dirección');
  const fis = FISICA[acc.tipo][c.direccion];
  if (acc.direcciones.indexOf(c.direccion) < 0 || !fis) no('La acción ' + c.accion + ' y la dirección «' + c.direccion + '» no cuadran: con ' + c.alimento + ' va ' + acc.direcciones.map(d => '«' + d + '»').join(' o ') + '.');
  de(MANOS, c.mano, 'mano'); de(SUJETA, c.sujeta, 'qué sujeta la otra mano');
  const sec = c.secundaria == null ? [] : Array.isArray(c.secundaria) ? c.secundaria : no('«secundaria» es una lista (p. ej. ["jugo_baja"]).');
  sec.forEach(s => { de(SECUNDARIA, s, 'física secundaria'); if (al.secundaria.indexOf(s) < 0) no('«' + s + '» no pasa con ' + c.alimento + '. Le tocan: ' + (al.secundaria.join(', ') || 'ninguna') + '.'); });
  const esc = c.escenario == null ? '' : String(c.escenario).trim();
  if (esc.length > 120) no('El escenario va corto (hasta 120 letras): solo dónde está, p. ej. «on a dark walnut board».');
  return { toma, lente, al, acc, fis, sec, esc };
}

/* Arma el prompt en inglés, siempre en el orden de la plantilla de la guía. Lanza ErrorArmador si algo no cuadra. */
function armar(c) {
  const v = validar(c), h = HERRAMIENTAS[c.herramienta], otra = c.mano === 'derecha' ? 'left' : 'right';
  const gesto = v.fis.gesto.replace('{h}', h.en).replace('{a}', v.al.en).replace('{m}', h.modo).replace(/\s+([;,.])/g, '$1');
  const lineas = [
    v.toma.en + ', vertical 9:16 frame, subject in the lower third' + (v.esc ? ', ' + v.esc : '') + '.',
    'Shot on a ' + v.lente + 'mm cinema prime' + (v.toma.dioptria ? ' with macro diopter' : '') + ', aperture f/' + (v.lente > 50 ? '2.8' : '2') + ', very shallow depth of field, background melts into soft bokeh.',
    'Camera: ' + MOVIMIENTOS[c.movimiento] + ', slow and steady, no shake, no zoom. ' + v.toma.velocidad,
    'Lighting: ' + LUCES[c.luz] + '. Low-key, dark background.',
    'Color grade: ' + COLORES[c.color] + '.',
    'Action (one continuous physical action only): the cook\'s ' + MANOS[c.mano] + ' hand ' + gesto + '; ' + SUJETA[c.sujeta].replace('{o}', otra) + '; ' + v.fis.resultado + '. Texture: ' + v.al.textura + '.' + (v.sec.length ? ' ' + v.sec.map(s => SECUNDARIA[s].charAt(0).toUpperCase() + SECUNDARIA[s].slice(1)).join('. ') + '.' : ''),
    CIERRE
  ];
  const prompt = lineas.join('\n'), bajo = prompt.toLowerCase();
  const mala = v.al.prohibidas.find(p => aparece(bajo, p)) || PROHIBIDAS_SIEMPRE.find(p => aparece(bajo, p));
  if (mala) no('La palabra «' + mala + '» no va en un clip de ' + c.alimento + (v.al.prohibidas.indexOf(mala) >= 0 ? ': trae otra comida. La textura correcta ya la pone el catálogo: «' + v.al.textura + '».' : ': rompe la física (nada explota, nada salta, una sola acción).'));
  return {
    ok: true, prompt, generar: Object.assign({}, GENERAR),
    resultado: v.fis.resultado, resultado_es: v.fis.es,
    campos: Object.assign({}, c, { secundaria: v.sec }),
    revision: revision(c)
  };
}

/* ── La lista de revisión de fotogramas (física del corte, sección 4), con palabras de Alma. Se marca a mano mirando
   las hojas de contacto. «si» dice cuándo le toca a un clip; sin «si», le toca a todos. ── */
const REVISION = [
  { id: 'corte_misma_linea', grupo: 'Corte', pregunta: '¿La hoja entra y sale por la misma línea en todos los cuadros?', si: v => v.corte },
  { id: 'corte_separa_en_linea', grupo: 'Corte', pregunta: '¿El alimento se separa a lo largo de esa línea (el resultado del armador)?', si: v => v.corte },
  { id: 'corte_en_contacto', grupo: 'Corte', pregunta: '¿La hoja toca el alimento mientras se abre (no se abre solo, ni antes ni después)?', si: v => v.corte },
  { id: 'resultado_cuadra', grupo: 'Física', pregunta: '¿Lo que pasa al final es el resultado del armador (y no otro)?' },
  { id: 'textura_correcta', grupo: 'Física', pregunta: '¿La textura es la del catálogo (la carne molida con grumos y grasa, sin fibras de bistec)?' },
  { id: 'tamano_igual', grupo: 'Física', pregunta: '¿El alimento mantiene su tamaño (no crece, no se encoge, no aparece otro)?' },
  { id: 'manos_maximo_dos', grupo: 'Manos', pregunta: '¿Hay como máximo dos manos, cada una unida a un brazo que sale del borde?' },
  { id: 'manos_cinco_dedos', grupo: 'Manos', pregunta: '¿Cinco dedos por mano y ninguno atraviesa la comida ni la herramienta?' },
  { id: 'manos_su_oficio', grupo: 'Manos', pregunta: '¿Cada mano hace lo suyo todo el clip (una trabaja, la otra sujeta o no está)?' },
  { id: 'liquidos_bajan', grupo: 'Líquidos y migas', pregunta: '¿El jugo o la salsa bajan; nada sube ni salta hacia arriba?', si: v => v.liquido },
  { id: 'vapor_sube', grupo: 'Líquidos y migas', pregunta: '¿El vapor o el humo suben y se curvan suave?', si: v => v.sec.indexOf('vapor_sube') >= 0 || v.sec.indexOf('grasa_chisporrotea') >= 0 },
  { id: 'migas_cerca', grupo: 'Líquidos y migas', pregunta: '¿Las migas o las hebras caen cerca y se quedan?', si: v => v.sec.indexOf('migas_caen') >= 0 || v.tipo === 'rallado' || v.tipo === 'vertido' },
  { id: 'queso_se_estira', grupo: 'Líquidos y migas', pregunta: '¿El queso fundido se estira entre las piezas y se rompe (no se vuelve sólido ni desaparece)?', si: v => v.sec.indexOf('queso_se_estira') >= 0 },
  { id: 'sin_salto', grupo: 'Continuidad', pregunta: '¿No hay salto de plano a mitad del clip?' },
  { id: 'fondo_quieto', grupo: 'Continuidad', pregunta: '¿Lo del fondo (tabla, plato, tazón) no cambia de lugar ni de forma?' },
  { id: 'sin_texto', grupo: 'Continuidad', pregunta: '¿No hay texto, logo ni marca de agua?' },
  { id: 'una_luz', grupo: 'Estilo', pregunta: '¿Una sola fuente de luz con su lado de sombra y el fondo oscuro?' },
  { id: 'camara_pareja', grupo: 'Estilo', pregunta: '¿La cámara se mueve lenta y pareja, sin temblor ni zoom?' }
];
const REVISION_SIEMPRE = REVISION.filter(r => !r.si).map(r => r.id);

/* La lista que le toca a ESTE clip (según su acción y su física secundaria). */
function revision(c) {
  const v = validar(c), tipo = v.acc.tipo;
  const ctx = { corte: tipo === 'partir' || tipo === 'rebanar', tipo, sec: v.sec, liquido: v.sec.indexOf('jugo_baja') >= 0 || c.alimento === 'salsa' };
  return REVISION.filter(r => !r.si || r.si(ctx)).map(r => ({ id: r.id, grupo: r.grupo, pregunta: r.pregunta }));
}

/* El veredicto: cada punto de su lista marcado sí (true) o no (false). Falta uno → se niega (la lista va completa).
   Un solo «no» → rechazado. Todo sí → aceptado. Lo que devuelve va tal cual a recetario_chef_guardar (campo revision). */
function veredicto(c, marcas) {
  const l = revision(c);
  if (!marcas || typeof marcas !== 'object' || Array.isArray(marcas)) no('Pasa las marcas como { id: true | false }.');
  const faltan = l.filter(r => typeof marcas[r.id] !== 'boolean').map(r => r.id);
  if (faltan.length) no('La revisión va completa: falta marcar ' + faltan.join(', ') + '.');
  const sobran = Object.keys(marcas).filter(k => !l.some(r => r.id === k));
  if (sobran.length) no('Esos puntos no le tocan a este clip: ' + sobran.join(', ') + '.');
  const noes = l.filter(r => marcas[r.id] === false).map(r => r.id), m = {};
  l.forEach(r => { m[r.id] = marcas[r.id]; });
  return { ok: true, estado: noes.length ? 'rechazado' : 'aceptado', marcas: m, noes };
}

function catalogo() {
  const t = {}; Object.keys(TOMAS).forEach(k => { const x = TOMAS[k]; t[k] = { es: x.es, lentes: x.lentes, movimientos: x.movimientos, acciones: x.tipos }; });
  const a = {}; Object.keys(ALIMENTOS).forEach(k => { const x = ALIMENTOS[k]; a[k] = { es: x.es, prohibidas: x.prohibidas, secundaria: x.secundaria, acciones: x.acciones }; });
  return { generar: GENERAR, obligatorios: OBLIGATORIOS, opcionales: OPCIONALES, tomas: t, alimentos: a, luces: Object.keys(LUCES), colores: Object.keys(COLORES), manos: Object.keys(MANOS), sujeta: Object.keys(SUJETA), direcciones: DIRECCIONES, secundaria: Object.keys(SECUNDARIA) };
}

module.exports = { armar, revision, veredicto, catalogo, validar, ErrorArmador, GENERAR, TOMAS, ALIMENTOS, FISICA, HERRAMIENTAS, DIRECCIONES, SECUNDARIA, PROHIBIDAS_SIEMPRE, REVISION, REVISION_SIEMPRE, OBLIGATORIOS };

if (require.main === module) {
  const [cmd, a, b] = process.argv.slice(2), js = s => { try { return JSON.parse(s); } catch (e) { return no('El JSON no se lee: ' + e.message); } };
  let r;
  try {
    if (cmd === 'catalogo') r = catalogo();
    else if (cmd === 'armar') r = armar(js(a));
    else if (cmd === 'revisar') r = veredicto(js(a), js(b));
    else r = no('Uso: node tools/recetario-clip.js catalogo | armar \'<campos>\' | revisar \'<campos>\' \'<marcas>\'');
  } catch (e) {
    if (!(e instanceof ErrorArmador)) throw e;
    process.stdout.write(JSON.stringify({ ok: false, error: e.message }, null, 1) + '\n'); process.exit(1);
  }
  process.stdout.write(JSON.stringify(r, null, 1) + '\n');
}
