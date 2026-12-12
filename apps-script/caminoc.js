/* ═══ CAMINO C · LA SKILL EJECUTADA EN LAS RUTAS DE ALMA (Juan, 8-dic-2026: «sí») ═══════════════════════════════════════
   «Un skill es una serie de pasos ya conocidos: le quitamos el razonamiento para que solo sea ejecución; debería gastar
   menos, no más.» La prueba A/B (pruebaab.js) lo midió: B (el agente descubre la skill) salía ~US$0,0119 en 3 llamadas;
   C (ya se sabe qué skill toca) ~US$0,0007 en a lo más 1. Cuando el script ya arma la respuesta sola (0 llamadas), el juez
   le puso 17,5 de 20: el texto de plantilla sale seco. Por eso aquí va la LLAMADA CORTA FINAL: «calentar el texto».
   Una sola función para todas las rutas: caminoC_(skill, entrada, opc). Decisión 022 (docs/decisiones/022-camino-c.md).
   La skill es { id, script, completa?, campo?, system? }:
     · script(entrada): la parte mecánica, SIN IA (leer los datos, contar, comparar). Corre siempre antes de cualquier modelo.
       null = no le toca (la ruta sigue por su camino de siempre).
     · completa(resultado, entrada): si con el resultado ya se arma la respuesta, la devuelve como objeto con su texto en
       `campo` (por defecto «texto»); si hace falta redactar, null.
     · system: el SKILL.md fijo (reglas y formato). Nada del pedido: así es el mismo bloque en cada llamada de esa skill y
       claudeSystem_ (agente.js) le pone cache_control. Solo se usa si no hay `completa`.
   Lo que hace, en orden:
     1. el script; 2. con `completa`, la plantilla y, si opc.calentar, la llamada corta final (caminoCCalentar_);
     3. sin `completa`, UNA llamada sin herramientas: system = el SKILL.md, mensaje = pedido + entrada + resultado_script.
   C es para LEER Y REDACTAR: una ruta que envía, agenda o borra no pasa por aquí (esas siguen con su confirmación).
   La llamada corta final: el modelo más barato que ya redacta en el Hub (el rápido, rapidoModelo_), sin herramientas, con
   un system fijo; solo reescribe en tono cálido y simple. Si cambia, quita o inventa un número, una hora, un código o un
   nombre (caminoCMismosDatos_), si falla o si tarda en contestar vacío, sale el texto del script tal cual.
   Propiedades: CAMINOC_CALENTAR = 0 apaga la llamada corta final; CAMINOC_MODELO cambia su modelo.
   Rutas que lo usan: las respuestas instantáneas por escrito (instAgente_, instantaneas.js) y el camino C de la prueba A/B
   (pabCaminoC_, pruebaab.js). Check con dobles: .github/camino-c.js. */

var CAMINOC_MODELO_ = 'claude-haiku-5-5';   // el mismo de VOZ_RAPIDO_MODELO_ (rapido.js), por si se corre sin él
var CAMINOC_CALENTAR_MAX_ = 900, CAMINOC_CALENTAR_TOKENS_ = 500, CAMINOC_LISTA_MAX_ = 6;
/* El system de la llamada corta final: fijo (va a la caché) y en JSON, como todo prompt entre agentes (CLAUDE.md §5). */
var CAMINOC_CALENTAR_SYSTEM_ = JSON.stringify({
  rol: 'Alma, la asistente de Spacio AM, puliendo una respuesta ya armada para el administrador.',
  tarea: 'Reescribir el texto en un tono cálido, simple y humano, como se le habla a alguien de confianza, sin cambiar lo que dice.',
  contexto: ['El texto lo armó un script con datos reales: cada dato es exacto.', 'Se lee por escrito (chat o WhatsApp).',
    'Quien lo lee es el administrador. Las personas que nombra (huéspedes, equipo) son de quienes se habla, no a quienes se les habla.'],
  pasos: ['1. Lee el texto.', '2. Escríbelo de nuevo, natural y corto, en español de tú.', '3. Revisa que estén todos los números, horas, códigos y nombres, escritos igual.'],
  restricciones: ['No cambies, quites ni agregues números, horas, fechas, códigos ni nombres: cópialos tal cual (3 sigue siendo 3, no «tres»).',
    'Nunca le hables a una persona nombrada («Pedro, tu reserva…»): si usas «tú», es para el administrador.',
    'No agregues datos, estados, promesas, preguntas ni consejos que no estén en el texto (nada de «está lista» si no lo dice).', 'No más largo que el original más una frase corta.',
    'Sin markdown, sin emojis y sin saludo de entrada.'],
  formato_de_respuesta: 'Solo el texto reescrito, nada antes ni después.'
});

function caminoCModelo_() {
  var p = ''; try { p = String(PropertiesService.getScriptProperties().getProperty('CAMINOC_MODELO') || '').trim(); } catch (e) {}
  return p || (typeof rapidoModelo_ === 'function' ? rapidoModelo_() : CAMINOC_MODELO_);
}
function caminoCCalentarOn_() {
  try { return String(PropertiesService.getScriptProperties().getProperty('CAMINOC_CALENTAR') || '1') !== '0'; } catch (e) { return true; }
}
function caminoCTexto_(bloques) { return (bloques || []).filter(function (b) { return b && b.type === 'text'; }).map(function (b) { return b.text; }).join('\n').trim(); }

/* Los datos de un texto: cada palabra con un dígito (13:00, 1102, 3, HM4X9K2) y cada nombre (palabra con mayúscula). Al
   empezar una oración, una palabra común («Hoy», «Falta», «Llegan») no es nombre; «Sucely no tiene ruta» sí lo es. Una
   palabra que falte en la lista solo hace que se quede el texto de antes: el error posible es no calentar, nunca cambiar un dato. */
var CAMINOC_COMUNES_ = ('hoy manana pasado ayer el la los las lo un una unos unas en no hay falta faltan todo todos todas le les llega llegan llego ' +
  'llegaron sale salen salio salieron tiene tienen tuvo tuvieron nada choca es son esta estan antes cumple y a de del con si ya todavia que este ' +
  'eso para por al se tu te mi su hubo va van solo tambien hablarle ' +
  /* palabras con que empiezan las frases de las respuestas instantáneas («Ruta de Ana hoy…», «Reserva …», «Tareas abiertas…») */
  'ruta rutas reserva reservas tarea tareas limpieza limpiezas equipo equipos codigo llegadas salidas entrada salida sin ningun ninguna ninguno ' +
  'nadie aun pendiente pendientes abierta abiertas respuesta queda quedan tienes listo lista').split(' ');
function caminoCNorm_(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function caminoCDatos_(t) {
  t = String(t || '');
  var num = (t.match(/[0-9A-Za-zÀ-ÿ]*\d[0-9A-Za-zÀ-ÿ:./,-]*/g) || []).map(function (x) { return caminoCNorm_(x.replace(/[.,:;\/-]+$/, '')); });
  var nom = [], re = /[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+/g, m;
  while ((m = re.exec(t))) {
    var antes = t.slice(0, m.index).replace(/[ \t¡¿«"(]+$/, ''), w = caminoCNorm_(m[0]);
    if ((!antes || /[.!?\n]$/.test(antes)) && CAMINOC_COMUNES_.indexOf(w) >= 0) continue;
    nom.push(w);
  }
  return { num: num, nom: nom };
}
/* ¿El texto calentado trae los mismos datos? Todo dato del original está (como palabra entera) y no aparece ningún número nuevo. */
function caminoCMismosDatos_(orig, nuevo) {
  nuevo = String(nuevo || '').trim(); if (!nuevo) return false;
  if (nuevo.length > String(orig || '').length * 1.6 + 80) return false;
  var a = caminoCDatos_(orig), b = caminoCDatos_(nuevo);
  var nd = ' ' + caminoCNorm_(nuevo).replace(/[^a-z0-9:./,-]+/g, ' ') + ' ', nn = ' ' + caminoCNorm_(nuevo).replace(/[^a-z0-9]+/g, ' ') + ' ';
  var numEsta = function (w) { return [' ', '.', ',', ':', '-', '/'].some(function (f) { return nd.indexOf(' ' + w + f) >= 0; }); };
  if (!a.num.every(numEsta) || !a.nom.every(function (w) { return nn.indexOf(' ' + w + ' ') >= 0; })) return false;
  return b.num.every(function (w) { return a.num.indexOf(w) >= 0; });
}

/* La llamada corta final. Devuelve { texto, calentado, usos }: si no se pudo o cambió un dato, el texto de antes. */
function caminoCCalentar_(texto, opc) {
  opc = opc || {};
  var out = { texto: String(texto || ''), calentado: false, usos: [] };
  if (!out.texto.trim() || out.texto.length > CAMINOC_CALENTAR_MAX_ || !caminoCCalentarOn_()) return out;
  /* Una lista larga de nombres (las llegadas del día) vuelve igual de la llamada corta (medido el 8-dic): no se gasta en ella. */
  if (caminoCDatos_(out.texto).nom.length > CAMINOC_LISTA_MAX_) return out;
  var modelo = caminoCModelo_(), j = null;
  try {
    j = claudeTools_(modelo, CAMINOC_CALENTAR_SYSTEM_, [{ role: 'user', content: JSON.stringify({ texto: out.texto }) }], [], CAMINOC_CALENTAR_TOKENS_,
      { sinTemperatura: true, esfuerzo: 'low', sinPensar: true, funcion: opc.funcionCalentar || 'Camino C · calentar' });
  } catch (e) { console.error('caminoCCalentar_: ' + e); }
  if (!j) return out;
  out.usos.push({ modelo: modelo, usage: j.usage || {} });
  var t = caminoCTexto_(j.content).replace(/^[«"]|[»"]$/g, '').trim();
  if (caminoCMismosDatos_(out.texto, t)) { out.texto = t; out.calentado = true; }
  return out;
}

/* El camino C. opc: { calentar (sí/no, o una función del resultado), pedido, modelo, maxTokens, funcion, funcionCalentar }.
   → { ok, resultado, salida (objeto), texto, llamadas, usos: [{ modelo, usage }], calentado, error }. */
function caminoC_(skill, entrada, opc) {
  opc = opc || {};
  var r = { ok: false, resultado: null, salida: null, texto: '', llamadas: 0, usos: [], calentado: false, error: '' };
  try { r.resultado = skill.script(entrada); } catch (e) { r.error = 'el script falló: ' + String(e).slice(0, 150); return r; }
  if (r.resultado == null) { r.error = 'no le toca'; return r; }
  var lista = skill.completa ? skill.completa(r.resultado, entrada) : null, campo = skill.campo || 'texto';
  if (lista) {
    r.salida = lista; r.texto = String(lista[campo] == null ? '' : lista[campo]); r.ok = true;
    var quiere = typeof opc.calentar === 'function' ? opc.calentar(r.resultado, entrada) : opc.calentar;   // una ruta puede decidirlo por resultado (canal, tipo)
    if (quiere && r.texto) {
      var c = caminoCCalentar_(r.texto, opc);
      r.usos = r.usos.concat(c.usos); r.llamadas += c.usos.length;
      if (c.calentado) { r.salida = Object.assign({}, lista); r.salida[campo] = c.texto; r.texto = c.texto; r.calentado = true; }
    }
    return r;
  }
  var modelo = opc.modelo || CFG.MODELO_REDACTOR;
  var j = claudeTools_(modelo, skill.system, [{ role: 'user', content: JSON.stringify({ pedido: opc.pedido || '', entrada: entrada, resultado_script: r.resultado }) }], [],
    opc.maxTokens || 1200, { funcion: opc.funcion || 'Camino C · ' + skill.id });
  r.llamadas = 1;
  if (!j) { r.error = 'sin respuesta del modelo'; return r; }
  r.usos.push({ modelo: modelo, usage: j.usage || {} });
  r.texto = caminoCTexto_(j.content); r.ok = !!r.texto;
  if (!r.ok) r.error = 'el modelo no contestó texto';
  return r;
}
