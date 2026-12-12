/* Prueba de la guardia del 24-nov-2026 (Modo calle): Alma se desdijo de una limpieza que sí agendó, mandó «Alma más grave» a
   la secretaria y preguntó «¿Esto es para A o para B?» al oído. Revisa que:
   1. las respuestas de Alma en el historial llevan lo que quedó hecho (o falló) con su acción registrada, y el agente le
      dice que eso es real (agHechasHistorial_, AG_HECHAS_REGLA_ en opAgente_, agente.js);
   2. «Alma más grave» y parecidos se reconocen sin IA y van como pedido para Claudio, una sola vez en 30 min; lo que no es
      un ajuste de voz («más grave el problema del 1104», «habla con Flor») no (calleAjusteVoz_, calle.js);
   3. en la voz (llamada y calle) no se pregunta el tema, y «cuéntame sobre las limpiezas de hoy» es una consulta (temas.js).
   node .github/alma-no-se-desdice.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const varDe = (src, nombre) => { const m = new RegExp('\\nvar ' + nombre + ' = [^\\n]*').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };

/* 1 · lo que sí hizo */
const AGE = leer('agente.js');
const c1 = {}; vm.createContext(c1);
vm.runInContext([varDe(AGE, 'AG_HECHAS_ETIQUETA_'), varDe(AGE, 'AG_HECHAS_REGLA_'), sacar(AGE, 'agHechasHistorial_')].join('\n'), c1);
const linea = c1.agHechasHistorial_([{ tipo: 'epi', resumen: 'Limpieza · Z1 - Centro Vivo - 1103 · 2026-11-24 11:00' }]);
ok(/^\n\[Hecho con herramienta en ese turno: Limpieza · Z1 - Centro Vivo - 1103 · 2026-11-24 11:00\]$/.test(linea), '1 · la limpieza agendada viaja en el historial: ' + JSON.stringify(linea));
ok(/\[No se pudo en ese turno: Agendar en Epi \(falta la fecha\)\]/.test(c1.agHechasHistorial_([{ tipo: 'epi', resumen: 'Agendar en Epi', error: 'falta la fecha' }])), '1 · lo que falló también, como falló');
ok(c1.agHechasHistorial_([]) === '' && c1.agHechasHistorial_(undefined) === '', '1 · sin acciones no suma nada');
const opA = sacar(AGE, 'opAgente_');
ok(/agHechasHistorial_\(m\.acciones\)/.test(opA) && /rol === 'assistant'/.test(opA), '1 · opAgente_ lo agrega a cada respuesta de Alma del historial');
ok(/turno \+= AG_HECHAS_REGLA_/.test(opA) && /Nunca digas que no lo hiciste/.test(c1.AG_HECHAS_REGLA_), '1 · y le dice que eso es real: no se desdice');

/* 2 · «Alma más grave» */
const CAL = leer('calle.js'), cache = {}, encolados = [], guardadas = [];
const c2 = { console: { log() {}, error() {} }, String, Object, JSON,
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
  paraClaudeVozEncolar_: (adm, t, n) => { encolados.push({ t, n }); return true; },
  opGuardar_: (adm, de, canal, t, a, clas) => guardadas.push({ de, canal, t, clas }), CHAT_DESARROLLO_: { esfera: 'Propósito', subcategoria: 'Desarrollo' } };
vm.createContext(c2);
vm.runInContext([sacar(CAL, 'calleNorm_'), varDe(CAL, 'CALLE_AJUSTE_VOZ_S_'), varDe(CAL, 'CALLE_AJUSTE_VOZ_RE_'), sacar(CAL, 'calleAjusteVoz_'), sacar(CAL, 'calleAjusteVozPedir_')].join('\n'), c2);
['Alma más grave', 'Alma, más grave.', 'más grave', 'Habla más lento', 'Tu voz más aguda por favor', 'Ponte más grave Alma', 'Habla un poco más despacio'].forEach(t => ok(c2.calleAjusteVoz_(t), '2 · «' + t + '» es un ajuste de voz'));
['Más grave el problema del 1104', 'Habla con Flor', 'Cuéntame sobre las limpiezas de hoy', 'Alma', 'más tarde', 'Mándale más toallas al 1103'].forEach(t => ok(!c2.calleAjusteVoz_(t), '2 · «' + t + '» no es un ajuste de voz'));
const JUAN = { email: 'juan@ejemplo.com', nombre: 'Juan', principal: true };
const h1 = c2.calleAjusteVozPedir_(JUAN, 'Alma más grave'), h2 = c2.calleAjusteVozPedir_(JUAN, 'Alma más grave');
ok(encolados.length === 1 && /Ajuste de la voz de Alma/.test(encolados[0].t) && /Alma más grave/.test(encolados[0].t), '2 · va como pedido para Claudio, con sus palabras, una sola vez');
ok(/^Copiado/.test(h1) && /Ya está pedido/.test(h2) && h1.split(' ').length <= 12, '2 · al oído, corto: «' + h1 + '» y luego «' + h2 + '» (nunca «toma un rato»)');
ok(guardadas.length === 4 && guardadas.every(g => g.canal === 'calle' && g.clas.subcategoria === 'Desarrollo'), '2 · queda en el Chat con Alma, en Desarrollo');
const cal_ = sacar(CAL, 'calle_');
ok(/esAdminPrincipal_\(adm\) && calleAjusteVoz_\((?:texto|dicho)\)/.test(cal_) && cal_.indexOf('calleAjusteVoz_') < cal_.indexOf('opProcesar_'), '2 · calle_ lo atiende antes de la secretaria, solo para el principal');

/* 3 · el tema en la voz */
const TEM = leer('temas.js');
ok(!/TEMA_CANALES_PREGUNTA_|temaPregunta_|¿Esto es para '/.test(TEM), '3 · Alma no pregunta «¿Esto es para A o para B?» en ningún canal, tampoco en la llamada ni en el Modo calle (Juan, 28-nov-2026: no existe la función que la arma)');
const c3 = {}; vm.createContext(c3);
vm.runInContext([sacar(leer('sociosmi.js'), 'socioNorm_'), 'var ORBITA_SOBRA_ = /$^/;', varDe(TEM, 'TEMA_VERBO_'), sacar(TEM, 'temaVerbo_'), sacar(TEM, 'temaEsConsulta_')].join('\n'), c3);
ok(c3.temaEsConsulta_('Cuéntame sobre las limpiezas de hoy') && c3.temaEsConsulta_('Dime cuántas llegadas hay'), '3 · «cuéntame…» y «dime…» son consultas');
ok(!c3.temaEsConsulta_('Agenda la limpieza del 1103') && !c3.temaEsConsulta_('Escríbele a Flor'), '3 · un pedido con verbo no');

/* 4 · una nota del sistema imitada por el modelo no sale en lo que Alma dice (7-dic-2026) */
const c4 = {}; vm.createContext(c4); vm.runInContext(sacar(AGE, 'agSinNotaImitada_'), c4);
ok(c4.agSinNotaImitada_('Lo dejo en cola de nuevo.\n\n[Hecho con herramienta en ese turno: Navegación · en cola · Abre Mis pedidos]') === 'Lo dejo en cola de nuevo.', '4 · la nota «Hecho con herramienta» imitada se quita');
ok(c4.agSinNotaImitada_('No pude.\n[No se pudo en ese turno: Agendar (falta la fecha)]') === 'No pude.' && c4.agSinNotaImitada_('Va.\n[Hecho con herramienta en ese turno: cortada') === 'Va.', '4 · también la de «No se pudo» y una nota sin cerrar');
ok(c4.agSinNotaImitada_('La clave es [1234] y ya quedó.') === 'La clave es [1234] y ya quedó.', '4 · otros corchetes no se tocan');
ok(/respFinal = agSinNotaImitada_\(respFinal\)/.test(AGE), '4 · se aplica a la respuesta final');
const NAV = leer('navegacion.js');
ok(/NO prometas avisarle/.test(NAV) && /mírala con accion ver/.test(NAV), '4 · safari: Alma no promete avisar y mira la tarea cuando Juan vuelve a escribir');

if (fallo) process.exit(1);
console.log('OK: Alma no se desdice, «más grave» va a Claudio y en la voz no pregunta el tema');
