/* Alma no se queda callada (Juan, 8-dic-2026): le preguntó qué huésped le mandó los datos de su vuelo y quién limpió tras
   la salida de una huésped, y no le contestó. Revisa que:
   1. ninguna llamada a Claude lleva un texto vacío (iaMsgsLimpios_ en iaMensajes_, ia.js): un bloque vacío en el historial
      daba «400 text content blocks must be non-empty» en cada llamada siguiente;
   2. si se acaban las vueltas de herramientas, hay una vuelta más SIN herramientas para que conteste (opAgenteBucle_), y
      sin texto final nunca dice «Entendido.» después de buscar o de una pregunta (agRespuestaVacia_, agente.js);
   3. buscar_en_conversaciones encuentra lo que escribió un huésped (vuelo o palabras) sin abrir conversación por
      conversación, y está entre las herramientas fijas (buscarconversaciones.js);
   4. buscar_reservas trae quién limpió tras la salida (agLimpiezaTrasSalida_, agente.js).
   node .github/alma-no-calla.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const varDe = (src, nombre) => { const m = new RegExp('\\nvar ' + nombre + ' = [^\\n]*').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const textos = msgs => { const out = []; (msgs || []).forEach(m => { if (typeof m.content === 'string') out.push(m.content); else (m.content || []).forEach(b => { if (b.type === 'text') out.push(b.text); if (b.type === 'tool_result') { if (typeof b.content === 'string') out.push(b.content); else (b.content || []).forEach(x => x.type === 'text' && out.push(x.text)); } }); }); return out; };

/* 1 · nunca un texto vacío a la API */
const IA = leer('ia.js');
const c1 = { console: { warn() {}, log() {}, error() {} }, String, Object, Array }; vm.createContext(c1);
vm.runInContext([varDe(IA, 'IA_VACIO_'), sacar(IA, 'iaMsgsLimpios_')].join('\n'), c1);
const sucio = [
  { role: 'user', content: 'Hola' },
  { role: 'assistant', content: [{ type: 'text', text: '' }] },
  { role: 'user', content: [{ type: 'text', text: '   ' }, { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'x' } }] },
  { role: 'assistant', content: [{ type: 'text', text: '' }, { type: 'tool_use', id: 't1', name: 'buscar_reservas', input: {} }] },
  { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: [{ type: 'text', text: '' }] }, { type: 'text', text: '' }] },
  { role: 'user', content: [{ type: 'text', text: '' }] },
  { role: 'assistant', content: '' }];
const limpio = c1.iaMsgsLimpios_(sucio);
ok(textos(limpio).every(t => String(t).trim()), '1 · ningún texto vacío ni de solo espacios queda en la conversación: ' + JSON.stringify(textos(limpio)));
ok(limpio.every(m => typeof m.content === 'string' ? m.content.trim() : m.content.length), '1 · ningún mensaje queda sin contenido');
ok(limpio[3].content.some(b => b.type === 'tool_use' && b.id === 't1') && limpio[4].content.some(b => b.type === 'tool_result' && b.tool_use_id === 't1'), '1 · la herramienta y su resultado siguen en pareja');
ok(limpio[2].content.some(b => b.type === 'image'), '1 · la foto sin texto sigue');
ok(limpio[limpio.length - 1].role !== 'assistant' || String(limpio[limpio.length - 1].content).trim(), '1 · el relleno final vacío del asistente se quita');
const bueno = [{ role: 'user', content: 'Hola' }, { role: 'assistant', content: [{ type: 'text', text: 'Hola, Juan' }] }];
ok(c1.iaMsgsLimpios_(bueno) === bueno, '1 · una conversación sin vacíos pasa tal cual (no copia)');
const iaM = sacar(IA, 'iaMensajes_'), iaL = sacar(IA, 'iaCuerpoLimpio_'), iaV = sacar(IA, 'iaMensajesVarios_');   // la limpieza vive en iaCuerpoLimpio_ (Decisión 114: también la usa iaMensajesVarios_)
ok(/iaMsgsLimpios_\(cuerpo\.messages\)/.test(iaL) && /iaCuerpoLimpio_\(cuerpo\)/.test(iaM) && iaM.indexOf('iaCuerpoLimpio_') < iaM.indexOf('iaDirecto_'), '1 · iaMensajes_ limpia antes de mandar a Claude directo y al respaldo (todas las llamadas pasan por ahí)');
ok(/\.map\(iaCuerpoLimpio_\)/.test(iaV) && iaV.indexOf('iaCuerpoLimpio_') < iaV.indexOf('ufAll_'), '1 · iaMensajesVarios_ (el Consejo, en paralelo) limpia igual antes de mandar');

/* 2 · se acaban las vueltas: contesta igual; nunca «Entendido.» después de buscar */
const AGE = leer('agente.js');
const c2 = { String, AGENTE_TEXTO_: '' }; vm.createContext(c2);
vm.runInContext([varDe(AGE, 'AG_SIN_RESPUESTA_'), sacar(AGE, 'agRespuestaVacia_')].join('\n'), c2);
ok(c2.agRespuestaVacia_({ hechas: [], usoHerr: true }, 'Busca qué huésped mandó su vuelo') === c2.AG_SIN_RESPUESTA_, '2 · buscó y no hay texto: lo dice claro («' + c2.AG_SIN_RESPUESTA_.slice(0, 50) + '…»)');
ok(c2.agRespuestaVacia_({ hechas: [] }, '¿Quién limpió el 404?') === c2.AG_SIN_RESPUESTA_, '2 · una pregunta sin texto: lo dice claro');
ok(c2.agRespuestaVacia_({ hechas: [] }, 'ok') === 'Entendido.' && c2.agRespuestaVacia_({ hechas: [{ tipo: 'nota' }] }, 'guarda esto') === 'Listo.', '2 · un «ok» sigue siendo «Entendido.» y algo hecho, «Listo.»');
ok(!/['"]Entendido\.['"]/.test(AGE.replace(sacar(AGE, 'agRespuestaVacia_'), '')), '2 · «Entendido.» sale solo de agRespuestaVacia_ (no hay otro relleno suelto)');
ok(/agRespuestaVacia_\(ctx, AGENTE_TEXTO_\)/.test(sacar(AGE, 'agCerrarTurno_')), '2 · agCerrarTurno_ usa agRespuestaVacia_');
const bucle = sacar(AGE, 'opAgenteBucle_');
ok(/vuelta >= 8 && !final/.test(bucle) && /AG_CIERRE_NOTA_/.test(bucle) && /sinHerramientas: true/.test(bucle), '2 · al acabarse las vueltas, una vuelta más sin herramientas con la nota de cierre');
ok(/ctx\.usoHerr = true/.test(bucle) && /ctx\.usoHerr = true/.test(leer('rapido.js')), '2 · el bucle y el camino rápido anotan que usaron herramientas');
ok(/opc\.sinHerramientas\) cuerpo\.tool_choice = \{ type: 'none' \}/.test(sacar(AGE, 'claudeTools_')), '2 · claudeTools_ manda tool_choice none en la vuelta de cierre');

/* 3 · buscar en lo que escribieron los huéspedes */
const BC = leer('buscarconversaciones.js');
const c3 = { String, RegExp }; vm.createContext(c3);
vm.runInContext([varDe(BC, 'BCONV_VUELO_'), varDe(BC, 'BCONV_NUM_VUELO_'), sacar(BC, 'bconvNorm_'), sacar(BC, 'bconvCoincide_'), sacar(BC, 'bconvPalabras_')].join('\n'), c3);
['Mi vuelo AV 627 llega a las 14:30', 'Our flight lands at 3 pm, we are 2', 'Llegamos en UA1234 el jueves', 'Aterrizo a las 9 en La Aurora'].forEach(t => ok(c3.bconvCoincide_(t, [], 'vuelo'), '3 · vuelo: «' + t + '»'));
['Gracias por todo, nos vemos', 'El código de la puerta no funciona', ''].forEach(t => ok(!c3.bconvCoincide_(t, [], 'vuelo'), '3 · no es vuelo: «' + t + '»'));
ok(c3.bconvCoincide_('Creo que dejé un TÉRMO azul', c3.bconvPalabras_('termo'), '') && !c3.bconvCoincide_('Dejé una toalla', c3.bconvPalabras_('termo'), ''), '3 · por palabras, sin acentos ni mayúsculas');
ok(!c3.bconvCoincide_('cualquier cosa', [], ''), '3 · sin palabras ni tema no devuelve todo');
ok(/'buscar_en_conversaciones'/.test(varDe(AGE, 'AG_NUCLEO_')), '3 · está entre las herramientas fijas (no hay que buscarla)');
ok(/case 'buscar_en_conversaciones': return buscarEnConversaciones_\(adm, inp\)/.test(AGE) && /T\('buscar_en_conversaciones'/.test(AGE), '3 · definida y conectada en agEjecutar_');
ok(/privadoPuedeVer_\(adm, m\.conv\)/.test(sacar(BC, 'buscarEnConversaciones_')), '3 · respeta lo privado');

/* 4 · quién limpió tras la salida */
const UN = leer('unidad.js');
const c4 = { String, Object, Array, sumarDias_: (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }, vendNombre_: v => String((v && (v.nombre || v.email)) || '') };
vm.createContext(c4);
vm.runInContext(UN + '\n' + [varDe(AGE, 'AG_LIMP_DIAS_'), sacar(AGE, 'agLimpiezaEnReservas_'), sacar(AGE, 'agLimpiezaTrasSalida_')].join('\n'), c4);
const cfg = { vendors: [{ id: 'v1', email: 'a@x.com', nombre: 'Persona A' }, { id: 'v2', email: 'b@x.com', nombre: 'Persona B' }],
  schedules: [{ fecha: '2026-12-06', propiedad: 'Edificio 404', tipo: 'Limpieza', vendorEmail: 'a@x.com', hora: '11:00' },
    { fecha: '2026-12-06', propiedad: 'Edificio 405', tipo: 'Limpieza', vendorEmail: 'b@x.com' },
    { fecha: '2026-12-05', propiedad: 'Edificio 404', tipo: 'Limpieza', vendorEmail: 'b@x.com' }] };
const res = [{ propiedad: 'Z10 - Edificio - 404', salida: '2026-12-06', estado: 'confirmada' }, { propiedad: 'Z10 - Edificio - 404', salida: '2026-12-20', estado: 'confirmada' }];
c4.agLimpiezaEnReservas_(res, '2026-12-08', { cfg: () => cfg });
ok(/Persona A/.test(res[0].limpieza_tras_salida || '') && !/Persona B/.test(res[0].limpieza_tras_salida), '4 · la salida del 6 trae a quien limpió ese día esa unidad: ' + res[0].limpieza_tras_salida);
ok(!res[1].limpieza_tras_salida, '4 · una salida futura no trae limpieza');
ok(/agLimpiezaEnReservas_\(outR\.reservas, hoy, ctx\)/.test(AGE), '4 · buscar_reservas la agrega');

process.exit(fallo);
