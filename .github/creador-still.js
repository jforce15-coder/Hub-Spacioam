#!/usr/bin/env node
/* El still con la hoja (Juan eligió A · Pasos, 31-dic-2026; specs/2026-12-31-creador-hojas-animacion, T2).
   Corre las funciones de apps-script/creador.js y js/creador-lapiz.js con un Hub de mentira, sin red ni gasto:
   - solo el administrador principal; cotizar no genera;
   - sin la hoja aprobada (o con una versión vieja) no se genera nada;
   - el precio del botón tiene que ser el del Hub, y el tope del mes del Modo creador no se pasa;
   - el still lleva como referencia las láminas de la hoja (las guardadas mandan) y guarda la versión que usó;
   - dos toques con el mismo pedido cobran una vez; hacer un still no toca otro;
   - la imagen se ve solo por su escena y su panel, y solo si es un archivo del generador;
   - el lápiz conserva el still hecho y dice si la ficha o la hoja cambiaron después.
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const L = require(path.join(RAIZ, 'js/creador-lapiz.js'));
const ESTILO = require(path.join(RAIZ, 'apps-script/storyboardestilo.js'));

function hub() {
  const disco = {}, props = { CREADOR_CARPETA: 'c' }, cache = {}, gen = [], drive = {}; let n = 0;
  const archivo = k => ({ getId: () => k, getName: () => k, getLastUpdated: () => new Date(0), setContent: t => { disco[k] = t; },
    getBlob: () => ({ getDataAsString: () => disco[k], getBytes: () => Buffer.from(String(disco[k])), getContentType: () => 'image/jpeg' }) });
  const lista = ks => { let i = 0; return { hasNext: () => i < ks.length, next: () => archivo(ks[i++]) }; };
  const carpeta = { getId: () => 'c', getFilesByName: k => lista(k in disco ? [k] : []), getFiles: () => lista(Object.keys(disco)),
    createFile: (k, t) => { if (typeof k === 'object') { disco[k.nombre] = k.datos; return archivo(k.nombre); } disco[k] = t; return archivo(k); } };
  const carpetaDe = id => ({ hasNext: (() => { let d = false; return () => !d && (d = true); })(), next: () => ({ getId: () => drive[id].padre }) });
  const ctx = { console, Date, JSON, Math, Buffer, CFG: { TZ: 'America/Guatemala' },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] == null ? null : props[k], setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    DriveApp: { getFolderById: () => carpeta, createFolder: () => carpeta,
      getFileById: id => { if (!drive[id]) throw new Error('no'); return { getParents: () => carpetaDe(id), getBlob: () => ({ getBytes: () => Buffer.from('png'), getContentType: () => 'image/png' }) }; } },
    MimeType: { PLAIN_TEXT: 't' },
    Utilities: { getUuid: () => ('0000000000' + (++n)).slice(-10) + '-aaaa', formatDate: () => '2026-12', base64Encode: b => Buffer.from(b).toString('base64'),
      base64Decode: s => Buffer.from(s, 'base64').toString(), newBlob: (d, m, nombre) => ({ nombre, datos: d }) },
    paraClaudePrincipalSes_: s => s === 'principal' ? 'x' : null, conCandado_: (f) => f(),
    storyboardRolClaude_: () => 'rol', STORYBOARD_ESTILO_: ESTILO.STORYBOARD_ESTILO_, storyboardPromptStill_: ESTILO.storyboardPromptStill_,
    genImagenModelos_: () => ['gemini-nano-banana-3'], genPrecioImagen_: () => 0.0504, genPreciosProp_: () => ({}), genCarpeta_: () => ({ getId: () => 'gen' }),
    generarImagen_: o => { gen.push(o); const id = 'imgarchivo' + gen.length + 'xx'; drive[id] = { padre: 'gen' }; return { ok: true, usd: 0.0504, modelo: 'gemini-nano-banana-3', archivo: { id, mime: 'image/png' }, base64: 'cG5n' }; },
    iaMensajes_: () => { throw new Error('Claude no se llama aquí'); }, UrlFetchApp: { fetch: () => { throw new Error('red'); } } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(RAIZ, 'apps-script/creador.js'), 'utf8'), ctx);
  const A = { still: 'creadorStillApi_', ver: 'creadorStillVerApi_', aprobar: 'creadorHojaAprobarApi_', guardar: 'creadorGuardarApi_' };
  return { disco, props, cache, gen, drive, pedir: (a, b, ses) => JSON.parse(JSON.stringify(ctx[A[a]](ses || 'principal', JSON.parse(JSON.stringify(b || {}))))) };
}

let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { mal++; console.log('::error::✗ ' + m); } };
const tilo = { id: 'tilo', nombre: 'Tilo', edad: 'adulto', pelo: 'corto', atuendos: ['chumpa'], accesorios: ['bufanda'], colores: [{ que: 'chumpa', nombre: 'café', hex: '#6B4A2F' }] };
const panel = (id, nota) => ({ seg: 5, nota, encuadre: 'medio', figuras: [{ tipo: 'persona', personaje: id }], fuente: { tipo: 'lapiz' }, still: { personajes: 'Tilo', escena: nota, iluminacion: 'día', escenario: 'calle', efectos: 'ninguno' } });
const H = hub();
const e = L.normalizar({ id: 'esprueba01', titulo: 'Una', fase: 'still', personajes: [tilo], paneles: [panel('tilo', 'Camina'), panel('tilo', 'Saluda')] }); e.id = 'esprueba01';
const pj = e.personajes[0];
const lam = { giro: 'Z2lybw==', caras: 'Y2FyYXM=', acciones: 'YWNj' };
const pedido = (o) => Object.assign({ id: e.id, n: 1, escena: e, precio: 0.0504, pedido: 'pedido0001', firma: L.firmaStill(e.paneles[0]) }, o);

// 1. Quién y cuánto
ok(!H.pedir('still', pedido(), 'otro').ok && !H.pedir('ver', { id: e.id, n: 1 }, 'otro').ok, 'Solo el administrador principal hace o ve un still');
const c = H.pedir('still', { cotizar: true });
ok(c.ok && c.usd === 0.0504 && c.tope === 10 && c.gastado === 0 && !H.gen.length, 'Cotizar dice el precio, el tope y lo gastado, y no genera');

// 2. La hoja manda
ok(/Aprueba primero la hoja de Tilo/.test(H.pedir('still', pedido()).error) && !H.gen.length, 'Sin la hoja aprobada no se genera nada');
pj.hoja = H.pedir('aprobar', { personaje: L.sinHoja(pj), firma: L.firmaHoja(pj) }).hoja;
const viejo = JSON.parse(JSON.stringify(e)); viejo.personajes[0].hoja.version = 0;
ok(/cambió después de aprobarla/.test(H.pedir('still', pedido({ escena: viejo })).error) && !H.gen.length, 'Con una versión vieja de la hoja tampoco');

// 3. El precio del botón y el tope
const otro = H.pedir('still', pedido({ precio: 0.04 }));
ok(!otro.ok && otro.precio && otro.usd === 0.0504 && !H.gen.length, 'Si el precio del botón no es el del Hub, no cobra y dice el nuevo');
H.props.CREADOR_GASTO = JSON.stringify({ mes: '2026-12', usd: 9.97 });
ok(H.pedir('still', pedido()).tope && !H.gen.length, 'Con el tope del mes lleno no genera');
H.props.CREADOR_GASTO = JSON.stringify({ mes: '2026-11', usd: 9.99 });   // el mes pasado no cuenta

// 4. El still de verdad
H.pedir('guardar', { escena: e });
const r = H.pedir('still', pedido({ laminas: { [pj.hoja.id]: lam } }));
const g = H.gen[0] || {};
ok(r.ok && H.gen.length === 1 && r.hecho.hojas[pj.hoja.id] === 1 && /^st[a-z0-9]{6,16}$/.test(r.hecho.id) && r.hecho.firma === L.firmaStill(e.paneles[0]), 'Hace el still y guarda la versión de la hoja y la firma del panel con que se hizo');
ok(g.modelo === 'gemini-nano-banana-3', 'Genera solo con el modelo que dio el precio del botón (no pasa a otro que cueste distinto)');
ok(g.imagenes.length === 3 && g.imagenes.every(x => x.mime === 'image/jpeg') && g.tamano === '2K' && g.para === 'creador · still', 'Lleva las 3 láminas de la hoja como referencia (un personaje)');
ok(/Tilo/.test(g.texto) && /#6B4A2F/.test(g.texto) && g.texto.indexOf(ESTILO.STORYBOARD_ESTILO_.still.acabados.cine) === 0, 'El prompt empieza con el estilo único y dice quién es según su hoja, con sus colores');
ok(JSON.parse(H.props.CREADOR_GASTO).usd === 0.0504, 'Lo cobrado se suma al gasto del mes');
const guardada = JSON.parse(H.disco['escena-esprueba01.json']);
ok(guardada.paneles[0].still.hecho.archivo === r.hecho.archivo && !guardada.paneles[1].still.hecho, 'Queda en la escena guardada; el otro panel no se toca');

const antesFalla = JSON.parse(H.props.CREADOR_GASTO).usd;
H.pedir('still', pedido({ n: 9, pedido: 'pedido0009' }));
ok(JSON.parse(H.props.CREADOR_GASTO).usd === antesFalla && !H.cache.creador_still_pedido0009, 'Si no sale, lo apartado se devuelve y el pedido queda libre');
H.cache.creador_still_pedido0007 = 'curso';
ok(H.pedir('still', pedido({ pedido: 'pedido0007' })).curso && H.gen.length === 1, 'Mientras uno se hace, el mismo pedido no genera otro');
// 5. Dos toques y la segunda vez
const r2 = H.pedir('still', pedido({ laminas: { [pj.hoja.id]: lam } }));
ok(r2.ok && r2.repetido && H.gen.length === 1 && JSON.parse(H.props.CREADOR_GASTO).usd === 0.0504, 'El mismo pedido otra vez no cobra dos veces');
H.pedir('still', pedido({ n: 2, pedido: 'pedido0002', laminas: { [pj.hoja.id]: { giro: 'b3Rybw==', caras: 'b3Rybw==', acciones: 'b3Rybw==' } } }));
ok(H.gen.length === 2 && JSON.stringify(H.gen[1].imagenes) === JSON.stringify(g.imagenes), 'La segunda vez mandan las láminas guardadas de esa versión, no las de la página');

// 6. Verlo
const v = H.pedir('ver', { id: e.id, n: 1 });
ok(v.ok && v.base64 && v.mime === 'image/png', 'El still se ve por su escena y su panel');
const mala = JSON.parse(H.disco['escena-esprueba01.json']); mala.paneles[0].still.hecho.archivo = 'otroarchivo123'; H.drive.otroarchivo123 = { padre: 'privada' }; H.disco['escena-esprueba01.json'] = JSON.stringify(mala);
ok(!H.pedir('ver', { id: e.id, n: 1 }).ok, 'Si la escena apunta a un archivo que no es del generador, no lo devuelve');

// 7. El lápiz
const p1 = Object.assign({}, e.paneles[0], { still: Object.assign({}, e.paneles[0].still, { hecho: r.hecho }) });
const n1 = L.normPanel(p1, 0);
ok(n1.still.hecho && n1.still.hecho.archivo === r.hecho.archivo && L.estadoStill(n1, e) === 'hecho', 'El lápiz conserva el still hecho y lo da por listo');
const cf = L.aplicarFicha(Object.assign({}, e, { paneles: [n1, e.paneles[1]] }), 1, { iluminacion: 'noche con faroles' }), cambiada = cf.escena || cf;
ok(L.estadoStill(cambiada.paneles[0], e) === 'cambio', 'Si la ficha cambia después, dice que hay que rehacerlo');
const e2 = JSON.parse(JSON.stringify(e)); e2.personajes[0].hoja.version = 2;
ok(L.estadoStill(n1, e2) === 'hoja' && L.estadoStill(L.normPanel(e.paneles[1], 1), e) === 'lapiz', 'Con una hoja nueva dice «Lleva la hoja anterior»; sin still, a lápiz');
const pag = fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8');
ok(/creadorStill/.test(pag) && /Hacer este still · /.test(pag) && /cotizar: true/.test(pag), 'La página pide el precio y el botón lo dice antes de tocarlo');

if (mal) { console.log('\n' + mal + ' fallaron'); process.exit(1); }
console.log('\nEl still con la hoja: todo bien');
