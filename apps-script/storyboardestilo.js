/* ═══ EL ESTILO DE LOS STORYBOARDS: UNA SOLA PIEZA (Juan, 14-dic-2026 y 18-dic-2026; Decisión 125 (docs/decisiones/125-estilo-de-storyboards-y-proceso-del-creador.md)) ═══════════════════
   Juan, 14-dic-2026: «como los story sketch de Disney de los 80 y 90». Juan, 18-dic-2026: «ya habíamos hablado que usáramos
   como principal referencia los storyboards de Disney de los 80s y 90s y de Pixar. Pero no los estás usando».
   Los storyboards de lanzamiento salieron con un dibujante suelto hecho a mano (monigotes) porque el estilo solo vivía en un
   comentario del lápiz. Desde aquí, TODO lo que pide o describe un storyboard o un movie still (el prompt de Claude del Modo
   creador, los prompts de imagen de cada cuadro, los del movie still, los videos de lanzamiento) sale de este archivo.
   Lo revisa .github/storyboard-estilo.js: nadie más escribe su propio estilo de storyboard.
   Solo el MÉTODO y el LENGUAJE de esos storyboards; nunca sus personajes, su arte ni sus nombres en la imagen.
   Alma (la roca) nunca se dibuja ni se genera: la imagen oficial se pone encima después (pantalla vacía en el cuadro).
   Corre en Apps Script (global) y en node (module.exports) para los scripts de la sesión y la revisión. */
var STORYBOARD_ESTILO_ = {
  version: '2026-12-18',
  referencia: 'Storyboards de animación de Disney de los 80 y 90 (story sketch) y de Pixar (story reels)',
  /* Lo que se ve en cada cuadro (el lenguaje del storyboard de estudio de animación). */
  rasgos: [
    'dibujo a lápiz suelto y expresivo: grafito encima de lápiz azul de construcción, con valores en gris de marcador',
    'gesto y actitud del personaje: línea de acción clara y poses exageradas que se leen en silueta',
    'staging claro: una idea por cuadro, el personaje separado del fondo, el ojo va a un solo lugar',
    'flechas rojas de cámara y de movimiento (paneo, acercamiento, entra y sale de cuadro)',
    'cuadro numerado por secuencia (SEQ 01 · 03) con su duración',
    'notas a mano al margen: lo que pasa y el diálogo',
    'cuadro de cine en papel crema con margen, como una tarjeta clavada en el corcho'
  ],
  prohibido: [
    'monigotes o figuras de palitos',
    'clip art, vectores planos o íconos',
    'render 3D o foto en el storyboard (eso es el movie still)',
    'personajes, logos o nombres de estudios reales',
    'dibujar o inventar a Alma: su pantalla va vacía y la roca oficial se pone encima'
  ],
  /* El prompt de imagen va en inglés (los modelos lo siguen mejor); lo que pasa va en el español de la escena. */
  imagen: {
    estilo: 'Hand-drawn animation storyboard panel in the manner of classic 1980s-1990s feature animation story sketches and modern computer-animation story reels: loose expressive graphite pencil over light blue construction lines, grey marker value washes, strong gesture and clear line of action, exaggerated readable poses, clear staging with one idea per panel, red camera and motion arrows, panel number and duration handwritten in the corner, handwritten margin note, cream paper card with a thin border, cinematic 16:9 framing.',
    negativo: 'stick figures, clip art, flat vector, icons, 3D render, photograph, color painting, copyrighted characters, studio logos, brand names, watermark, readable invented UI text, drawing of a mascot or rock on the phone screen',
    formato: '16:9'
  },
  /* El movie still: el fotograma de película de cada escena, donde se define personaje, escena, luz, escenario y efectos. */
  still: {
    campos: ['personajes', 'escena', 'iluminacion', 'escenario', 'efectos'],
    acabados: {
      cine: 'Cinematic movie still, live-action feature film frame, anamorphic lens, natural film grain, motivated lighting, shallow depth of field, color graded.',
      animacion_3d: 'Cinematic movie still from a modern 3D animated feature film, stylized original characters, soft global illumination, rich subsurface skin, expressive faces, filmic depth of field.'
    },
    negativo: 'storyboard, sketch, pencil, text, captions, subtitles, watermark, copyrighted characters, studio logos, brand names, distorted hands, the phone screen shows any mascot or rock (leave it blank for the official overlay)'
  }
};

function storyboardTexto_(v, max) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 400); }

/* El rol para Claude cuando arma un storyboard (lo usa creadorPrompt_). */
function storyboardRolClaude_() {
  var E = STORYBOARD_ESTILO_;
  return 'Eres el artista de story sketch de un estudio de animación. Referencia principal: ' + E.referencia +
    ' (solo su método y su lenguaje). Piensas cada toma así: ' + E.rasgos.join('; ') + '. Nunca: ' + E.prohibido.join('; ') + '.';
}

/* El prompt de imagen de UN cuadro del storyboard. c = { seq, n, plano, seg, camara, ve, dialogo, nota, personajes:[texto] } */
function storyboardPromptCuadro_(c) {
  c = c || {};
  var E = STORYBOARD_ESTILO_, partes = [E.imagen.estilo];
  var seq = ('0' + (Number(c.seq) || 1)).slice(-2), n = ('0' + (Number(c.n) || 1)).slice(-2);
  partes.push('Corner label: «SEQ ' + seq + ' · ' + n + (c.seg ? ' · ' + Number(c.seg) + 's' : '') + '».');
  if (c.plano) partes.push('Shot: ' + storyboardTexto_(c.plano, 60) + '.');
  if (c.camara) partes.push('Camera: ' + storyboardTexto_(c.camara, 120) + ' (draw it as red arrows).');
  if (c.personajes && c.personajes.length) partes.push('Characters (original, not from any film): ' + c.personajes.map(function (p) { return storyboardTexto_(p, 120); }).join('; ') + '.');
  partes.push('What happens (Spanish): ' + storyboardTexto_(c.ve, 500));
  if (c.dialogo) partes.push('Margin note handwritten in Spanish: «' + storyboardTexto_(c.dialogo, 140) + '».');
  if (c.telefono) partes.push('If a phone appears, its screen is a blank light rectangle (the official app art is added later).');
  return { prompt: partes.join(' '), negativo: E.imagen.negativo, formato: E.imagen.formato, estilo: E.version };
}

/* El prompt de imagen del MOVIE STILL de una escena. f = { personajes, escena, iluminacion, escenario, efectos, acabado } */
function storyboardPromptStill_(f) {
  f = f || {};
  var E = STORYBOARD_ESTILO_.still, ac = E.acabados[f.acabado] ? f.acabado : 'cine';
  var partes = [E.acabados[ac]];
  var nombres = { personajes: 'Characters', escena: 'Action', iluminacion: 'Lighting', escenario: 'Setting', efectos: 'Effects' };
  E.campos.forEach(function (k) { var v = storyboardTexto_(f[k], 400); if (v) partes.push(nombres[k] + ' (Spanish): ' + v + '.'); });
  partes.push('Any phone screen is blank and evenly lit (the official app art is added later).');
  return { prompt: partes.join(' '), negativo: E.negativo, formato: STORYBOARD_ESTILO_.imagen.formato, acabado: ac, estilo: STORYBOARD_ESTILO_.version };
}

/* ¿Este prompt es de nuestro estilo? Lo usa la revisión y cualquier script antes de mandar a generar. */
function storyboardRevisarPrompt_(r) {
  var errores = [], p = r && r.prompt ? String(r.prompt) : '';
  if (p.indexOf(STORYBOARD_ESTILO_.imagen.estilo) !== 0 && !Object.keys(STORYBOARD_ESTILO_.still.acabados).some(function (k) { return p.indexOf(STORYBOARD_ESTILO_.still.acabados[k]) === 0; }))
    errores.push('El prompt no empieza con el estilo de STORYBOARD_ESTILO_: arma el prompt con storyboardPromptCuadro_ o storyboardPromptStill_.');
  if (!r || !/stick figures|storyboard, sketch/.test(String(r.negativo || ''))) errores.push('Falta el negativo del estilo (sin monigotes ni clip art).');
  return { ok: !errores.length, errores: errores };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { STORYBOARD_ESTILO_: STORYBOARD_ESTILO_, storyboardRolClaude_: storyboardRolClaude_, storyboardPromptCuadro_: storyboardPromptCuadro_, storyboardPromptStill_: storyboardPromptStill_, storyboardRevisarPrompt_: storyboardRevisarPrompt_ };
