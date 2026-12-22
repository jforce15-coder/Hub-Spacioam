/* A los socios no se les contacta por lo operativo (Juan, 18-dic-2026, #1957).
   Decisión 160 (docs/decisiones/160-socios-sin-contacto-operativo.md). Con dobles, sin Google, IA ni WhatsApp. Revisa:
   1. socioContactoPermitido_ (apps-script/socios.js): «hubo una cancelación en 633» + destino socio → no sale; «escríbele
      al socio de 633» o su nombre → sale; el «sí» a un borrador → sale; el socio escribió y su tema sigue abierto → sale
      (Decisión 017); un destino que no es socio → sale;
   2. agSocioFuera_ (apps-script/agentes.js): ningún agente propone escribirle a un socio ni una tarea o nota para
      contactarlo; una tarea normal sí;
   3. las puertas la llaman: escribir_a_equipo, encargar_conversacion y programar_mensaje (agente.js), el bucle de
      propuestas, la lista y el aprobar de los agentes (agentes.js). Si quitas una, falla aquí: vuelve a ponerla.
   node .github/socios-no-operativo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const sacar = (src, nombre) => { const m = new RegExp('\\nfunction ' + nombre + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + nombre + ': vuelve a ponerla (Decisión 160)'); return m[0]; };
const varDe = (src, nombre) => { const m = new RegExp('\\nvar ' + nombre + ' = [^\\n]*').exec(src); if (!m) throw new Error('no encontré ' + nombre); return m[0]; };
const SOC = leer('socios.js'), AGE = leer('agente.js'), AGS = leer('agentes.js');

const SOCIO = '50255550123', OTRO = '50255550999';
const fin8 = x => String(x || '').replace(/\D/g, '').slice(-8);
let temas = [], cache = {};
const ctx = { console, JSON, String, RegExp, Array, Object,
  fin8_: fin8, accesosPorRol_: () => ({ socios: [{ nombre: 'Rosa Prueba', tel: SOCIO }] }),
  socioSeguro_: w => fin8(w) === fin8(SOCIO) ? { wa: SOCIO, nombre: 'Rosa Prueba', propiedad: 'Z9 - Prueba - 101' } : null,
  temaFilas_: () => temas, CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) } };
vm.createContext(ctx);
vm.runInContext([varDe(SOC, 'SOCIO_PEDIDO_RE_'), varDe(SOC, 'SOCIO_CONTACTO_RE_'), varDe(SOC, 'SOCIO_REPORTE_RE_'), sacar(SOC, 'socioPedidoReciente_'), sacar(SOC, 'socioPedidoGastar_'), sacar(SOC, 'socioPideContacto_'),
  sacar(SOC, 'socioContactoPermitido_'), sacar(SOC, 'socioTemaAbierto_'), varDe(AGS, 'AG_SOCIO_FUERA_'), sacar(AGS, 'agSocioFuera_'),
  sacar(AGS, 'agEsNombreDeSocio_'), sacar(AGS, 'agPropSocioFuera_'), sacar(AGS, 'agPropVigente_'), 'var AGENTE_TEXTO_ = "";', sacar(AGE, 'agSocioTarea_')].join('\n'), ctx);
const P = (d, o) => ctx.socioContactoPermitido_(d, o);
const socio = { tel: SOCIO, nombre: 'Rosa Prueba', rol: 'socio' };

// 1. la puerta de los envíos
ok(/NO SE ENVIÓ/.test(P(socio, { turno: 'Hubo una cancelación en Prueba 101, ¿qué hacemos?' })), 'una cancelación (con el apartamento) no es pedir que se le escriba al socio');
ok(/NO SE ENVIÓ/.test(P({ tel: SOCIO, nombre: 'Rosa' }, { turno: 'el huésped no sabe cómo entrar' })), 'reconoce al socio por su número aunque el destino no diga rol');
ok(P(socio, { turno: 'Escríbele al socio de Prueba 101 que ya quedó' }) === '', '«escríbele al socio…» sí sale');
ok(P(socio, { turno: 'Avísale a la propietaria que llega su reporte' }) === '', '«propietaria» sí sale');
ok(P(socio, { turno: 'Mándale a Rosa que ya quedó' }) === '', '«mándale a <nombre del socio>» sí sale');
ok(P(socio, { turno: 'sí', si: true }) === '', 'el «sí» a un borrador que Juan ya vio sí sale');
temas = [{ tipo: 'socio', estado: 'abierto', personas: [{ t: '+502 5555 0123' }] }];
ok(P(socio, { turno: 'dile que sí, que se suben' }) === '', 'el socio escribió y su tema sigue abierto: se le contesta (Decisión 017)');
temas = [];
ok(/NO SE ENVIÓ/.test(P(socio, { turno: '' })), 'sin turno de Juan (Los 4 de fondo, una propuesta aprobada) no sale');
ok(/NO SE ENVIÓ/.test(P(socio, { turno: 'Se canceló la de 101, no le digas nada al socio' })), '«no le digas nada al socio» no abre la puerta');
ok(/NO SE ENVIÓ/.test(P(socio, { turno: '¿Qué pasó con el socio de 101?' })), 'nombrar al socio sin pedir contactarlo no abre la puerta');
ok(/NO SE ENVIÓ/.test(P(socio, { turno: 'Rosa, la huésped, canceló' })), 'un huésped con el mismo nombre no abre la puerta');
ok(P(socio, { turno: 'Si no contesta recepción, avísale al socio' }) === '', 'un «no» lejos del verbo no anula el pedido');
ok(!ctx.socioPideContacto_('El socio preguntó por el pago') && !ctx.socioPideContacto_('Revisar la cuenta del socio'), 'lo que el socio hizo o su cuenta no es pedir contactarlo');
cache.SOCIO_PIDE_CONTACTO = '1'; ok(P(socio, { turno: 'que la llave está en recepción' }) === '', 'el pedido en dos turnos: lo pidió hace un momento, sale'); ok(/NO SE ENVIÓ/.test(P(socio, { turno: 'y avísale lo de la cancelación de 202' })), 'el permiso vale para un solo envío, no para otro socio después'); ok(/NO SE ENVIÓ/.test(P(socio, { turno: '' })), 'aun así, sin turno de Juan no sale'); cache = {};
ok(P({ tel: OTRO, nombre: 'Recepción Prueba', rol: 'equipo' }, { turno: 'hubo una cancelación' }) === '', 'a quien no es socio no le cambia nada');

// 2. los agentes
const F = (h, i) => ctx.agSocioFuera_(h, i);
ok(!!F('escribir_a_equipo', { persona: 'socio de Prueba 101', texto: 'Se canceló la reserva' }), 'un agente no propone escribirle «al socio»');
ok(!!F('programar_mensaje', { numero: SOCIO, texto: 'Recordatorio' }), 'ni programarle un mensaje a su número');
ok(!!F('crear_tarea', { texto: 'Avisar al propietario de la cancelación' }), 'ni una tarea para avisarle al propietario');
ok(!!F('guardar_nota', { texto: 'Hay que contactar al dueño de Prueba 101.' }), 'ni una nota para contactar al dueño');
ok(F('crear_tarea', { texto: 'Revisar la llave de agua de Prueba 101' }) === '', 'una tarea normal sí');
ok(F('crear_tarea', { texto: 'Mandar el reporte al socio de Prueba 101' }) === '', 'una tarea del reporte para el socio sí (es el canal que Juan definió)');
ok(!!F('crear_tarea', { texto: 'Avisar al socio de la cancelación. Revisar el reporte de limpieza' }), 'la excepción del reporte es por frase, no por todo el texto');
ok(!!F('escribir_a_equipo', { persona: 'Rosa Prueba', texto: 'Se canceló la reserva' }), 'ni escribirle por su nombre completo, sin la palabra «socio»');
ok(!ctx.agPropVigente_({ estado: 'pendiente', herramienta: 'crear_tarea', entrada: '{"texto":"Avisar al socio de la cancelación"}' }) && ctx.agPropVigente_({ estado: 'pendiente', herramienta: 'crear_tarea', entrada: '{"texto":"Cambiar el foco"}' }), 'agPropVigente_ deja fuera lo de contactar socios');
ok(!!ctx.agSocioTarea_('Avisar al socio de la cancelación') && ctx.agSocioTarea_('Cambiar el foco de la sala') === '', 'Alma tampoco crea una tarea o nota para contactar al socio (agente.js)');
ctx.AGENTE_TEXTO_ = 'Crea una tarea para avisarle al socio de 101'; ok(ctx.agSocioTarea_('Avisar al socio de la cancelación') === '', 'si Juan lo pide, la tarea sí');
ctx.AGENTE_TEXTO_ = 'mañana'; cache.SOCIO_PIDE_CONTACTO = '1'; ok(ctx.agSocioTarea_('Avisar al socio de la cancelación') === '', 'la tarea pedida en dos turnos sí'); ctx.AGENTE_TEXTO_ = ''; cache = {};
ok(F('escribir_a_equipo', { persona: 'Recepción Prueba', texto: 'Llega un huésped' }) === '', 'escribirle a recepción sí');
ok(ctx.agPropSocioFuera_({ herramienta: 'escribir_a_equipo', entrada: JSON.stringify({ persona: 'la socia', texto: 'x' }) }), 'una propuesta vieja guardada también cae');

// 3. las puertas la llaman
const caso = n => { const i = AGE.indexOf("case '" + n + "'"); return i < 0 ? '' : AGE.slice(i, AGE.indexOf("\n    case '", i + 10)); };
['escribir_a_equipo', 'encargar_conversacion', 'programar_mensaje'].forEach(n => ok(/socioSoloPrincipal_\([^;]*\|\| agSocioOp_\(/.test(caso(n)), n + ' llama a agSocioOp_ junto a socioSoloPrincipal_ (agente.js)'));
ok(/socioContactoPermitido_\(dest, \{ turno: String\(AGENTE_TEXTO_/.test(sacar(AGE, 'agSocioOp_')), 'agSocioOp_ pasa el turno de Juan a socioContactoPermitido_');
ok(/var fuera = agSocioFuera_\(/.test(AGS), 'el bucle de propuestas de los agentes usa agSocioFuera_ (agentes.js)');
ok(/function agPropuestas_\(\) \{[\s\S]*?filter\(agPropVigente_\)/.test(AGS), 'la lista «Esperan tu sí» deja fuera lo de contactar socios');
ok(/function agDecidir_\([\s\S]*?aprobar \? lista\.filter\(agPropSocioFuera_\)/.test(AGS), 'aprobar (también «Aprobar todas») no ejecuta lo de contactar socios; rechazar sí');
ok(/function eqPropVigente_\([^)]*\) \{[^\n]*agPropVigente_/.test(leer('equipos.js')) && (leer('equipos.js').match(/P\.filter\(eqPropVigente_\)|eqPropVigente_\(p\)/g) || []).length >= 2, 'las esferas y el estado de los equipos usan la misma regla y numeración (equipos.js)');
ok(/agSocioFuera_\(h, entrada\)/.test(leer('cuatrolanzar.js')), 'Los 4 no proponen ni mandan contactar socios (cuatrolanzar.js)');
ok(/case 'crear_tarea'[^\n]*\n[^\n]*agSocioTarea_/.test(AGE) && /case 'guardar_nota': var bN = agSocioTarea_/.test(AGE) && /socioPedidoAnotar_\(AGENTE_TEXTO_\)/.test(AGE), 'crear_tarea y guardar_nota pasan por agSocioTarea_ (agente.js)');
ok(/A socios y propietarios no les escribas ni lo sugieras/.test(AGE.slice(AGE.indexOf('var REGLAS_FIJAS_SECRETARIA_'), AGE.indexOf('var SEMILLA_SECRETARIA_'))), 'las reglas fijas de la secretaria la dicen');

if (fallo) console.log('::error::Decisión 160: a los socios no se les contacta por lo operativo. Usa socioContactoPermitido_ (socios.js) en cada envío y agSocioFuera_ (agentes.js) en las propuestas; no lo resuelvas solo en el prompt.');
process.exit(fallo);
