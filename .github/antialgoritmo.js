/* Antialgoritmo (Juan, 18-dic-2026; Decisión 109 (docs/decisiones/109-antialgoritmo-ideas-fuera-de-la-caja.md)): cuando Juan pide ideas, nombres, logos, eslóganes o negocios, o que Alma
   piense fuera de la caja, el método de mankidev/antialgorithm llega al prompt de ESE turno de la secretaria, con una semilla
   que no repite las recientes y las últimas jugadas; la etiqueta [[jugada: …]] nunca se ve y se guarda. No se activa en
   código, arreglos, textos con forma fija ni mensajes a otros. Sin red, con los dobles de prompts-armados.js.
   node .github/antialgoritmo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '..', 'apps-script'));
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const p = require('./prompts-armados.js').armar(DIR), ctx = p._ctx, R = c => vm.runInContext(c, ctx);
const it = R('antiIntencion_'), bloque = R('antialgoritmoBloque_');

/* 1. Los pedidos de Juan que lo encienden (y de qué tipo) */
[
  ['Dame 10 nombres para un café en Madrid', 'idea'],
  ['Necesito 10 ideas de negocios para el local de abajo', 'idea'],
  ['dame 5 ideas de logo para Spacio AM', 'visual'],
  ['Diseña un logo para la marca nueva', 'visual'],
  ['tres eslóganes para el Airbnb de Mónaco', 'texto'],
  ['Piensa fuera de la caja: ¿qué hacemos con el apartamento vacío en enero?', 'idea'],
  ['piensa diferente, eso es muy genérico', 'idea'],
  ['Eso suena a lo de siempre, dame algo distinto', 'idea'],
  ['¿Cómo le pongo al perro nuevo?', 'idea'],
  ['Dame ideas para el cumpleaños de mi hija', 'idea'],
  ['Hazme una lluvia de ideas para la campaña de Navidad', 'idea'],
  ['Quiero un nombre para la app de recetas', 'idea']
].forEach(([t, tipo]) => { const r = it(t); ok(r && r.tipo === tipo, 'se enciende con «' + t + '» (' + tipo + ')' + (r && r.tipo !== tipo ? ', salió ' + r.tipo : '')); });

/* 2. Lo que NO lo enciende: código, arreglos, forma fija, mensajes a otros, datos que se leen, la versión normal */
[
  'Arregla el error del botón de la isla',
  'Ponle nombre a la variable del código nuevo',
  'Escribe el commit de este cambio',
  'Escribe el README del repo',
  'Dame los nombres de los huéspedes de hoy',
  'Mándale a Gabriel el código de la puerta',
  'Escríbele un mensaje al huésped de Bonadiez con 3 frases de bienvenida',
  '¿Tienes idea de a qué hora llega el huésped?',
  'Dame la versión normal, 3 nombres clásicos para el café',
  '¿Qué hora es?',
  'Reserva a nombre de Pilar'
].forEach(t => ok(it(t) === null, 'no se enciende con «' + t + '»'));
ok(!!it('Piensa fuera de la caja y no me des lo de siempre'), '«fuera de la caja» gana aunque diga «lo de siempre»');

/* 3. La semilla no repite las recientes (seed.py: evita la mitad de los valores recién usados de cada eje) */
const props = ctx.PropertiesService.getScriptProperties();
props.setProperty('ANTI_SEMILLAS', '[]');
const ejes = R('ANTI_EJES_.idea'), azar0 = () => 0;   // el azar en 0: sin el freno, saldría siempre el primero
const s1 = R('antiSemilla_')('idea', { azar: azar0 }), s2 = R('antiSemilla_')('idea', { azar: azar0 });
ok(s1.verbo === ejes.verbo[0] && s2.verbo !== s1.verbo && s2.restriccion !== s1.restriccion && s2.region !== s1.region, 'la segunda semilla no repite la primera (verbo, restricción, región)');
for (let i = 0; i < 20; i++) R('antiSemilla_')('idea');
ok(JSON.parse(props.getProperty('ANTI_SEMILLAS')).length === R('ANTI_RECIENTES_'), 'el historial guarda solo las últimas ' + R('ANTI_RECIENTES_'));
const sv = R('antiSemilla_')('visual', { guardar: false });
ok(sv.tecnica && sv.composicion && sv.verbo && sv.escala && sv.ancla, 'la semilla visual trae técnica, composición, verbo, escala y ancla');
const antes = props.getProperty('ANTI_SEMILLAS'); R('antiSemilla_')('texto', { guardar: false });
ok(props.getProperty('ANTI_SEMILLAS') === antes, 'guardar: false no gasta el historial');

/* 4. Las jugadas: la etiqueta se quita, se guarda y vuelve en el siguiente bloque */
props.setProperty('ANTI_JUGADAS', '[]');
const resp = 'Te propongo estos:\n· Uno\n· Dos\n[[jugada: nombres desde el oficio del barrio, no del producto]]\n[[esfera: Propósito · Ideas]]';
const limpio = R('antiSacarJugada_')(resp);
ok(!/\[\[jugada/i.test(limpio) && /\[\[esfera:/.test(limpio) && /· Dos/.test(limpio), 'la etiqueta [[jugada: …]] sale del texto y lo demás queda');
ok(R('antiJugadas_')()[0].m === 'nombres desde el oficio del barrio, no del producto', 'la jugada queda guardada');
ok(R('antiSacarJugada_')('Hola, sin etiqueta') === 'Hola, sin etiqueta', 'sin etiqueta, el texto tal cual');

/* 5. El bloque llega al prompt del turno (en JSON) y no llega cuando no toca */
const b = bloque('dame 10 nombres para un café en Madrid', 'hub');
const j = JSON.parse(b.replace(/^[\s\S]*?: (?=\{)/, ''));
ok(/^\n\nANTIALGORITMO/.test(b) && j.pasos.length >= 5 && j.semilla && Array.isArray(j.jugadas_recientes) && j.jugadas_recientes[0] === 'nombres desde el oficio del barrio, no del producto', 'el bloque trae el método, la semilla y las últimas jugadas');
ok(/lo obvio aquí es X/.test(b) && /Una sola recomendación/.test(b) && /\[\[jugada:/.test(j.formato_de_respuesta), 'nombra lo obvio, pide UNA recomendación y la etiqueta de la jugada');
ok(/3 opciones como mucho/.test(bloque('dame 10 ideas de negocio', 'llamada')) && !/3 opciones como mucho/.test(b), 'en la llamada, corto y para el oído');
ok(bloque('arregla el bug del chat', 'hub') === '', 'en un arreglo no hay bloque');

let capt = null; ctx.opAgenteBucle_ = (adm, system) => { capt = system; return { respuesta: 'ok' }; }; ctx.rapidoIntentar_ = () => null;
const JUAN = "{ email: 'juan@x.com', nombre: 'Juan', principal: true }";
R('opAgente_(' + JUAN + ", 'Dame 10 nombres para un café en Madrid', 'hub', [], [])");
ok(/ANTIALGORITMO/.test(capt || ''), 'opAgente_ (la secretaria) recibe el bloque en el prompt del turno');
capt = null; R('opAgente_(' + JUAN + ", 'hola', 'hub', [], [])");
ok(capt !== null && !/ANTIALGORITMO/.test(capt), 'un «hola» no lo recibe (el presupuesto del prompt no cambia)');
const ag = fs.readFileSync(path.join(DIR, 'agente.js'), 'utf8');
ok(/antiSacarJugada_\(final\)/.test(ag.slice(ag.indexOf('function agCerrarTurno_'))), 'agCerrarTurno_ quita la jugada antes de que nadie la vea o la oiga');
process.exit(fallo);
