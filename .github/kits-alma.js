/* Alma usa los kits (apps-script/kitsalma.js, 4-dic-2026): con el registro de proyectos de verdad (registro.js) y dobles de
   la hoja, Alma elige, abre, avanza fase por fase y cierra un kit; el estado queda en la fila; nada personal entra; solo el
   administrador principal; y «falta» deja el pedido para una sesión de Claude (/kit-nuevo).
   node .github/kits-alma.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const filas = [];
const ctx = { console, JSON, Object, Array, String, Number, Date, Math, RegExp,
  MICRO_LEIDAS_: null, MICRO_ESTADOS_: { unido: 'unido' },
  microFilasTodas_: () => JSON.parse(JSON.stringify(filas)),
  microGuardar_: m => { const i = filas.findIndex(x => x.id === m.id); if (i >= 0) filas[i] = JSON.parse(JSON.stringify(m)); else filas.push(JSON.parse(JSON.stringify(m))); },
  candadoTomar_: () => () => {}, pruebaSoloProbar_: () => false, pruebaGuion_: () => ({ ok: true }), pruebaBuildNum_: () => 0, pruebaAnotaciones_: () => [],
  esAdminPrincipal_: a => !!(a && a.principal), Utilities: { formatDate: () => '2026-12-04' },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => '' }) }, UNIR_DUENO_: 'x' };
vm.createContext(ctx);
['kitsdatos.js', 'proyectoruta.js', 'registro.js', 'kitsalma.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
const J = { principal: true }, kit = i => ctx.kitAlma_(J, i);

const l = kit({ accion: 'lista' });
ok(l.ok && l.kits.some(k => k.id === 'operacion') && l.kits.some(k => k.id === 'evaluar-idea') && !l.kits.some(k => k.id === 'construir'),
  'lista: los kits «para» alma (operacion, evaluar-idea), no los de código');
ok(!ctx.kitAlma_({ principal: false }, { accion: 'lista' }).ok, 'solo el administrador principal usa los kits');
ok(/Tengo: /.test(kit({ accion: 'abrir', kit: 'construir', nombre: 'x' }).error), 'un kit que no es de Alma no se abre y dice cuáles hay');

const a = kit({ accion: 'abrir', kit: 'operacion', nombre: 'Número nuevo de una recepción', esfera: 'Finanzas' });
ok(a.ok && a.fase.fase === 'recibir' && a.fase.numero === 1 && /pedido crudo/.test(a.fase.que_hace) && a.fase.hecha_cuando, 'abrir da la primera fase con qué hace y cuándo está hecha');
let f = filas.find(x => x.id === a.id);
ok(f && f.kit.id === 'operacion' && f.kit.fase === 'recibir' && f.esfera === 'Finanzas' && /fase 1 de 6: recibir/.test(f.que_falta) && f.quien_espera === '',
  'el trabajo queda en el registro: kit, fase, qué falta y nadie espera');
ok(/Ya hay un trabajo abierto/.test(kit({ accion: 'abrir', kit: 'operacion', nombre: 'Número nuevo de una recepción' }).error), 'no se abre dos veces el mismo trabajo');

let r = kit({ accion: 'fase', id: a.id, nota: 'cambió el WhatsApp de la recepción' });
ok(r.ok && r.hecha === 'recibir' && r.fase.fase === 'investigar' && r.fase.opcional, 'fase: da por hecha la actual y da la siguiente');
r = kit({ accion: 'fase', id: a.id, saltar: true });
ok(r.ok && r.fase.fase === 'aclarar' && filas.find(x => x.id === a.id).kit.hechas.investigar === 'saltada', 'una fase opcional se puede saltar y queda anotada');
kit({ accion: 'fase', id: a.id, saltar: true });
ok(/no es opcional/.test(kit({ accion: 'fase', id: a.id, saltar: true }).error), 'una fase que no es opcional no se salta');
r = kit({ accion: 'fase', id: a.id, nota: 'llamar al +502 5555 1234' });
ok(!r.ok && /Nada personal/.test(r.error) && filas.find(x => x.id === a.id).kit.fase === 'hacer', 'un teléfono en la nota no entra y la fase no avanza');
kit({ accion: 'fase', id: a.id }); r = kit({ accion: 'fase', id: a.id });
ok(r.fase.fase === 'cierre' && /cerrar/.test(kit({ accion: 'fase', id: a.id }).error), 'en cierre, «fase» pide cerrar con un veredicto');
ok(kit({ accion: 'ver', id: a.id }).fase.fase === 'cierre', 'ver dice en qué fase va');
ok(/veredicto es uno de: hecho/.test(kit({ accion: 'cerrar', id: a.id, veredicto: 'listo' }).error), 'un veredicto que el kit no tiene no cierra');
r = kit({ accion: 'cerrar', id: a.id, veredicto: 'hecho' }); f = filas.find(x => x.id === a.id);
ok(r.ok && f.estado === 'cerrado' && f.kit.veredicto === 'hecho' && f.kit.hechas.cierre && f.que_falta === '', 'cerrar: veredicto en la fila y el proyecto se cierra');
ok(/ya cerró/.test(kit({ accion: 'fase', id: a.id }).error) && kit({ accion: 'lista' }).abiertos.length === 0, 'un trabajo cerrado no avanza y sale de los abiertos');

const e = kit({ accion: 'abrir', kit: 'evaluar-idea', nombre: 'Proveedor de lavandería' });
['recibir', 'investigar', 'definir', 'dar-forma', 'decidir'].forEach(() => kit({ accion: 'fase', id: e.id }));
r = kit({ accion: 'cerrar', id: e.id, veredicto: 'va' });
ok(r.ok && /construir .*sesión de Claude/.test(r.sigue_con), 'evaluar-idea con «va» dice que sigue con construir en una sesión de Claude');

r = kit({ accion: 'falta', pedido: 'alta de un proveedor' }); f = filas.find(x => x.id === r.id);
ok(r.ok && f.quien_espera === 'sesión' && /kit-nuevo/.test(f.que_falta) && /^Kit nuevo: /.test(f.nombre), 'falta: queda para que una sesión de Claude cree el kit');
ok(!ctx.regUpsert_({ nombre: 'x', kit: { id: 'Mal Id', fase: 'recibir' } }).ok, 'el registro rechaza un kit con id mal escrito');
process.exit(fallo);
