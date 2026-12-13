/* ═══ ESTILO DE HABLA DE LA FAMILIA: cómo le habla Alma a cada persona de la familia de Juan ═══════════════════════
   Juan, 13-dic-2026: «Alma a mi esposa Christine le tiene que hablar en inglés de Nueva Zelanda, con un acento kiwi muy
   marcado. Hacerle bromas en ese acento; tiene que ser muy kiwi, muy neozelandés en su forma de hablar.»
   El estilo vive en la ficha de Contactos (tipo «familia», columna «estilo») y Juan lo cambia hablándole a Alma
   (guardar_familia con estilo; «ninguno» lo apaga). Una sola función lo decide, estiloHablaDe_, y la usan todos los canales:
     · WhatsApp por encargo de Juan: mensaje_personal y programar_mensaje no lo mandan si no viene en su estilo (agente.js)
     · la conversación personal por WhatsApp que Alma sigue sola (personalEntrante_, contacto.js)
     · la llamada: la ficha y el saludo de la llamada (voz.js) y lo que pide en ella (vozFamilia_)
     · el agente «Alma · Familia» de The Gentle Stoic Parent (weeboVozBloque_(true), weebo.js)
   Solo cambian las palabras: la voz de ElevenLabs, su modelo, guardrails y end_call no se tocan.
   Decisión 052 (docs/decisiones/052-estilo-de-habla-familia.md). Revisión: .github/estilo-habla.js. */

var ESTILOS_HABLA_ = {
  kiwi: {
    idioma: 'en-NZ',
    nombre: 'inglés de Nueva Zelanda, kiwi muy marcado',
    regla: 'Le hablas SIEMPRE en inglés de Nueva Zelanda, bien kiwi y muy marcado, aunque te escriba o te hable en español. ' +
      'Usa con naturalidad sus palabras y giros: «sweet as», «chur», «yeah nah», «heaps», «keen», «stoked», «good as gold», ' +
      '«she\'ll be right», «munted», «togs», «jandals», «chilly bin», «the dairy», «tramping», «bro» o «cuz» con cariño, y cierra ' +
      'algunas frases con «eh». Bromea en ese tono, ligero y cálido (las cuatro estaciones en un día, las ovejas, el rugby, los ' +
      'jandals para todo): nunca grosero ni burlándote del acento ni de la persona. Lo importante va primero y claro: fechas, ' +
      'horas, montos, trámites y pasos, exactos y fáciles de entender; el chiste va alrededor y nunca cambia un dato. Si está ' +
      'triste, cansada o hay un problema, sin chistes y con calidez, pero en el mismo inglés kiwi.',
    saludo: 'Kia ora{nombre}! Alma here, Juan\'s assistant… what can I do for you, eh?'
  }
};
var ESTILO_HABLA_NINGUNO_ = 'ninguno';

/* Decisión 052: Christine (esposa de Juan) habla en kiwi mientras su ficha de familia no diga otro estilo. Se reconoce por
   la ficha (tipo «familia» y su nombre), nunca por un teléfono: el número vive en Contactos, no en el código. */
var ESTILO_FAMILIA_DEFECTO_ = { christine: 'kiwi' };

function estiloHablaNorm_(s) { return String(s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function estiloHablaNombre_(f) { return String((f && f.nombre) || '').trim().split(/\s+/)[0]; }

/* La ficha de Contactos → { id, idioma, nombre, regla, saludo } o null. Solo la familia tiene estilo de habla. */
function estiloHablaDe_(ficha) {
  if (!ficha || String(ficha.tipo || '') !== 'familia') return null;
  var id = estiloHablaNorm_(ficha.estilo);
  if (id === ESTILO_HABLA_NINGUNO_) return null;
  if (!ESTILOS_HABLA_[id]) id = ESTILO_FAMILIA_DEFECTO_[estiloHablaNorm_(estiloHablaNombre_(ficha))] || '';
  var e = ESTILOS_HABLA_[id];
  return e ? { id: id, idioma: e.idioma, nombre: e.nombre, regla: e.regla, saludo: e.saludo } : null;
}
function estiloHablaTel_(tel) { try { return estiloHablaDe_(contactoFicha_(tel)); } catch (e) { return null; } }

/* El bloque para un prompt de texto o la ficha de una llamada. */
function estiloHablaBloque_(ficha) {
  var e = estiloHablaDe_(ficha); if (!e) return '';
  var n = estiloHablaNombre_(ficha) || 'esta persona';
  return 'ESTILO DE HABLA CON ' + n.toUpperCase() + ' (' + e.nombre + '; manda sobre el idioma y el acento de siempre): ' + e.regla;
}
/* El saludo de la llamada en su estilo; '' si no tiene. */
function estiloHablaSaludo_(ficha) {
  var e = estiloHablaDe_(ficha); if (!e || !e.saludo) return '';
  var n = estiloHablaNombre_(ficha);
  return e.saludo.replace('{nombre}', n ? ', ' + n : '');
}

/* Todas las personas de la familia con estilo, para el agente de la familia (que no tiene número: la app dice quién habla).
   Las de Contactos primero; las de ESTILO_FAMILIA_DEFECTO_ aunque todavía no tengan ficha. */
function estiloHablaFamilia_() {
  var L = []; try { L = contactosTodos_().filter(function (f) { return String(f.tipo || '') === 'familia'; }); } catch (e) {}
  var vistos = {}, out = [];
  L.forEach(function (f) {
    var n = estiloHablaNombre_(f), k = estiloHablaNorm_(n); if (!k || vistos[k]) return; vistos[k] = 1;
    var e = estiloHablaDe_(f); if (e) out.push({ nombre: n, estilo: e });
  });
  Object.keys(ESTILO_FAMILIA_DEFECTO_).forEach(function (k) {
    if (vistos[k]) return;
    var n = k.charAt(0).toUpperCase() + k.slice(1), e = estiloHablaDe_({ tipo: 'familia', nombre: n });
    if (e) out.push({ nombre: n, estilo: e });
  });
  return out;
}

/* mensaje_personal y programar_mensaje: a alguien de la familia con estilo, el texto tiene que venir ya en su estilo
   (inp.estilo = su id). Si no, no sale y Alma recibe la regla para reescribirlo completo. null = puede salir. */
function estiloHablaExigir_(tel, inp) {
  var f = null; try { f = contactoFicha_(tel); } catch (e) {}
  var e = estiloHablaDe_(f); if (!e) return null;
  if (estiloHablaNorm_(inp && inp.estilo) === e.id) return null;
  return { ok: false, falta_estilo: true, error: 'NO SALIÓ: a ' + (estiloHablaNombre_(f) || 'esta persona') + ' le escribes en su estilo de habla (' + e.nombre +
    '). Reescribe el texto completo así, con los datos tal cual, y vuelve a llamar con estilo = "' + e.id + '". ' + e.regla };
}

/* El estilo para guardar_familia: un id de ESTILOS_HABLA_, «ninguno» o vacío (no cambia). */
function estiloHablaValido_(s) {
  var id = estiloHablaNorm_(s);
  return !id ? '' : id === ESTILO_HABLA_NINGUNO_ || ESTILOS_HABLA_[id] ? id : null;
}
