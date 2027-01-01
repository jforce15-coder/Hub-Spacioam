#!/usr/bin/env node
/* La Hoja de personaje que manda (Juan eligió A · Pasos, 31-dic-2026; specs/2026-12-31-creador-hojas-animacion, T1).
   Corre js/creador-lapiz.js y las funciones de apps-script/creador.js con un Drive de mentira, sin red:
   - la hoja completa: 6 vistas, 12 caras distintas y 8 acciones con sus objetos, siempre a lápiz;
   - aprobar la deja fija con su versión, aparte de la escena; otra escena la usa; un cambio la vuelve «cambió»;
   - dos toques no suben dos versiones, y si las hojas no se pueden leer no se guarda encima;
   - sin hoja aprobada no se pasa al movie still (salvo en un Video de artista), y Claude no puede cambiar ni inventar una aprobada;
   - solo el administrador principal, y aprobar nunca llama a un servicio de pago.
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
const L = require(path.join(RAIZ, 'js/creador-lapiz.js'));

/* El Hub de mentira: un Drive en memoria. Cualquier llamada a un servicio de fuera queda anotada en «fuera». */
function hub(o) {
  o = o || {}; const disco = {}, fuera = [], pedido = []; let n = 0;
  const archivo = k => ({ getId: () => k, getName: () => k, getLastUpdated: () => new Date(0), setContent: t => { disco[k] = t; }, getBlob: () => ({ getContentType: () => 'image/png', getBytes: () => Buffer.isBuffer(disco[k]) ? disco[k] : Buffer.from(String(disco[k])), getDataAsString: () => { if (caja.roto) throw new Error('Drive'); return disco[k]; } }) });
  const lista = ks => { let i = 0; return { hasNext: () => i < ks.length, next: () => archivo(ks[i++]) }; };
  const carpeta = { getId: () => 'c', getFilesByName: k => lista(k in disco ? [k] : []), getFiles: () => lista(Object.keys(disco)), createFile: (k, t) => { if (k && k.bytes) { t = k.bytes; k = k.nombre; } disco[k] = t; return archivo(k); } };
  const ctx = { console, Date, JSON, PropertiesService: { getScriptProperties: () => ({ getProperty: k => k === 'CREADOR_CARPETA' ? 'c' : caja.props[k] || null, setProperty: (k, v) => { caja.props[k] = v; } }) }, DriveApp: { getFileById: k => { if (!(k in disco)) throw new Error('no está'); return archivo(k); }, getFolderById: () => { if (caja.sinDrive) throw new Error('Drive'); return carpeta; }, createFolder: () => { caja.carpetas++; return carpeta; } }, MimeType: { PLAIN_TEXT: 't' },
    Utilities: { getUuid: () => ('0000000000' + (++n)).slice(-10) + '-aaaa-bbbb' }, paraClaudePrincipalSes_: s => /^(principal|otra)@/.test(s.email) ? 'x' : null, conCandado_: (f, op) => { if (typeof caja.ocupado === 'function' ? caja.ocupado(f) : caja.ocupado) { if (!('ocupado' in op)) throw new Error('candado ocupado'); return op.ocupado; } caja.dentro = true; try { return f(); } finally { caja.dentro = false; } },
    costoIA_: () => 0, registrarUso_() {},
    iaMensajes_: c => { fuera.push('claude'); pedido.push(JSON.stringify(c.messages)); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ content: [{ type: 'text', text: JSON.stringify(caja.claude ? caja.claude(c) : { paneles: [] }) }] }) }; },
    generarImagen_: o => { fuera.push('imagen'); return caja.genera(o); }, generarVideo_: () => fuera.push('video'), UrlFetchApp: { fetch: () => fuera.push('red') } };
  Object.assign(ctx, { CacheService: { getScriptCache: () => ({ get: k => caja.cache[k] || null, put: (k, v) => { caja.cache[k] = v; }, remove: k => { delete caja.cache[k]; } }) } });
  Object.assign(ctx.Utilities, { formatDate: () => caja.mes, base64Encode: b => Buffer.from(b).toString('base64'), base64Decode: t => Buffer.from(t, 'base64'), newBlob: (bytes, tipo, nombre) => ({ bytes, nombre }), DigestAlgorithm: {}, Charset: {}, computeDigest: (a, t) => require('crypto').createHash('sha256').update(t).digest(), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url') });
  Object.assign(ctx, { genPreciosProp_: () => ({}), genImagenModelos_: () => caja.modelos });
  vm.createContext(ctx); vm.runInContext(['creador', 'creadorprecio', 'creadorstill', 'storyboardestilo'].map(x => fs.readFileSync(path.join(RAIZ, 'apps-script/' + x + '.js'), 'utf8')).join('\n'), ctx);
  vm.runInContext(fs.readFileSync(path.join(RAIZ, 'apps-script/generador.js'), 'utf8').match(/^(var GEN_PRECIO_SEG_ .*|var GEN_VIDEO_USD_SEG_ .*|var GEN_(TAMANOS_|IMAGEN_USD_|TOKENS_USD_|LEE_IMAGEN_|PIENSA_|SALE_MAX_)\b.*|var GEN_PRECIO_IMAGEN_[\s\S]*?\n\];|function gen(Tarifa|Margen)_.*|function gen(PrecioVideo|PrecioImagen|EstimaImagen|CostoTokens)_[\s\S]*?\n})/gm).join('\n'), ctx);   // las tarifas son las de verdad
  const A = { creador: 'creadorApi_', creadorGuardar: 'creadorGuardarApi_', creadorDescribir: 'creadorDescribirApi_', creadorHojas: 'creadorHojasApi_', creadorHojaAprobar: 'creadorHojaAprobarApi_', creadorPrecio: 'creadorPrecioApi_', creadorSi: 'creadorSiApi_', creadorStillVer: 'creadorStillVerApi_' };
  const caja = { disco, fuera, pedido, roto: false, ocupado: false, sinDrive: false, carpetas: 0, cache: {}, props: {}, dentro: false, mes: '2027-01', modelos: ['gemini-nano-banana-3', 'gemini-3-pro-image-preview'], genera: () => { throw new Error('nadie dijo qué responde Google'); }, ctx, claude: o.claude, pedir: (a, b, ses) => JSON.parse(JSON.stringify(ctx[A[a]]({ email: (ses || 'principal') + '@prueba' }, JSON.parse(JSON.stringify(b || {}))))) };
  return caja;
}
module.exports = { hub };
if (require.main !== module) return;

let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { mal++; console.log('::error::✗ ' + m); } };
const tilo = { id: 'tilo', nombre: 'Tilo', edad: 'adulto', pelo: 'corto', atuendos: ['chumpa', 'chumpa', 'diario'], accesorios: ['bufanda'], notas: ['bufanda  roja,\nsiempre <b>'], colores: [{ que: 'chumpa', nombre: 'café', hex: '#6b4a2f' }, { que: 'x', hex: 'rojo' }] };
const panel = (id, o) => Object.assign({ seg: 5, nota: 'Camina', figuras: [{ tipo: 'persona', personaje: id }], fuente: { tipo: 'lapiz' } }, o);
const escena = L.normalizar({ id: 'esprueba01', titulo: 'Una', personajes: [tilo, { id: 'luna', nombre: 'Luna' }], paneles: [panel('tilo'), panel('luna')] });
const pj = escena.personajes[0];

// 1. La hoja completa, a lápiz
const giro = L.hojaParte(pj, 'giro'), caras = L.hojaParte(pj, 'caras'), acc = L.hojaParte(pj, 'acciones');
ok(giro.length === 6 && caras.length === 12 && acc.length === 8, 'La hoja trae 6 vistas, 12 caras y 8 acciones');
ok([giro, caras, acc].every(l => new Set(l.map(x => x.svg)).size === l.length && l.every(x => x.nombre && /^<svg[\s\S]*<path/.test(x.svg))), 'Cada casilla es un dibujo distinto, con su nombre');
ok(JSON.stringify(L.hojaParte(pj, 'caras')) === JSON.stringify(caras), 'El mismo personaje da siempre la misma hoja');
const conLentes = L.normPersonaje(Object.assign({}, pj, { accesorios: ['bufanda', 'lentes'] }));
ok(['giro', 'caras', 'acciones'].every(q => { const a = L.hojaParte(pj, q), b = L.hojaParte(conLentes, q); return a.filter((x, i) => x.svg !== b[i].svg).length >= a.length - 2; }), '«Ponle lentes» se ve en toda la hoja (de espaldas no se ven)');
ok(pj.colores.length === 1 && pj.colores[0].hex === '#6B4A2F' && L.hojaDatos(pj).some(d => d[0] === 'Ropa' && /Chumpa/.test(d[1])), 'Los datos dicen la ropa y los colores; un color que no es color no entra');

// 2. Aprobar
const H = hub();
const aprobar = (p, h) => H.pedir('creadorHojaAprobar', { personaje: L.sinHoja(p), firma: L.firmaHoja(p), hoja: h || (p.hoja ? p.hoja.id : '') });
ok(L.estadoHoja(pj) === 'lapiz' && L.puedeFase(escena, 'still').hojas.join() === 'tilo,luna', 'Sin aprobar, el movie still pide la hoja de cada uno que sale');
const r1 = aprobar(pj); pj.hoja = r1.hoja;
ok(r1.ok && r1.hoja.version === 1 && L.estadoHoja(pj) === 'aprobada' && L.puedeFase(escena, 'still').hojas.join() === 'luna', 'Al aprobarla queda en la versión 1 y ya no se pide');
ok(aprobar(pj).hoja.version === 1 && aprobar(pj, '').hoja.id === r1.hoja.id && H.pedir('creadorHojas').hojas.length === 1, 'Tocar dos veces (o si la respuesta se perdió) no crea otra versión ni otra hoja');
const limpia = L.normPersonaje(H.pedir('creadorHojas').hojas[0].personaje);
ok(L.firmaHoja(limpia) === r1.hoja.firma && !/[<>]/.test(limpia.notas[0]), 'Lo guardado es igual a lo aprobado: su firma no cambia al pasar por el Hub');

// 3. La escena guarda la referencia, y otra escena la usa
const luna = escena.personajes[1]; luna.hoja = aprobar(luna).hoja;
ok(L.puedeFase(escena, 'still').ok, 'Con las dos aprobadas se pasa al movie still');
const guardar = e => H.pedir('creadorGuardar', { escena: Object.assign({}, e, { personajes: e.personajes.map(p => L.estadoHoja(p) === 'aprobada' ? { id: p.id, nombre: p.nombre, hoja: p.hoja, ref: true } : p) }) });
guardar(escena);
ok(!/bufanda/.test(H.disco['escena-esprueba01.json']) && /bufanda/.test(H.disco['hojas.json']), 'La escena guarda solo la referencia; el personaje vive en su hoja');
const vuelve = L.normalizar(H.pedir('creador', { id: 'esprueba01' }).escena);
ok(L.panel(vuelve.paneles[0], vuelve) === L.panel(escena.paneles[0], escena) && L.estadoHoja(vuelve.personajes[0]) === 'aprobada', 'Al volver a abrirla, el personaje se dibuja igual y sigue aprobado');
const g = H.pedir('creadorHojas').hojas.filter(x => x.personaje.nombre === 'Tilo')[0];
const otra = L.normalizar({ personajes: [{ id: 'senor', nombre: 'TILO', pelo: 'calvo' }], paneles: [panel('senor')] }), tr = L.traerHoja(otra, g);
ok(tr.id === 'senor' && tr.escena.personajes.length === 1 && L.estadoHoja(tr.escena.personajes[0]) === 'aprobada' && tr.escena.personajes[0].pelo === 'corto', 'Traerla a otra escena toma el lugar del que se llama igual, con el id de esa escena');
const choque = L.traerHoja(L.normalizar({ personajes: [{ id: 'tilo', nombre: 'Otro' }] }), g);
ok(choque.escena.personajes.length === 2 && choque.id === 'tilo_2', 'Si el id ya es de otra persona, entra con uno nuevo y no la pisa');

// 4. Un cambio la deja en «cambió» hasta aprobarla otra vez, y Claude no toca la aprobación
const cb = L.aplicarCambios(vuelve, { personajes: [{ id: 'tilo', accesorios: ['bufanda', 'lentes'], hoja: { id: 'hofalsa0001', version: 9, firma: 'x' } }] }).escena.personajes[0];
ok(L.estadoHoja(cb) === 'cambio' && cb.hoja.id === r1.hoja.id, 'Un cambio por voz la deja en «cambió»; una hoja inventada por Claude no entra');
guardar(Object.assign({}, vuelve, { personajes: [cb, vuelve.personajes[1]] }));
const borrador = L.normalizar(H.pedir('creador', { id: 'esprueba01' }).escena);
ok(L.estadoHoja(borrador.personajes[0]) === 'cambio' && borrador.personajes[0].accesorios.length === 2, 'El cambio sin aprobar no se pierde al cerrar');
const r2 = aprobar(cb);
ok(r2.hoja.id === r1.hoja.id && r2.hoja.version === 2 && H.pedir('creadorHojas').hojas.length === 2, 'Aprobar el cambio sube la versión de la misma hoja');
ok(L.aplicarCambios({ personajes: [], paneles: [] }, { personajes: [{ id: 'z', hoja: { id: r1.hoja.id, version: 1, firma: 'x' } }] }).escena.personajes[0].hoja === null, 'Un personaje nuevo de Claude nunca llega aprobado');
const mezcla = L.conHojas([{ id: 'TILO', nombre: 'Tilo', pelo: 'calvo' }, { id: 'ana', nombre: 'Ana' }], [vuelve.personajes[0]]);
ok(mezcla.length === 2 && mezcla[0].pelo === 'corto' && mezcla[1].id === 'ana', 'Una escena nueva no cambia a quien ya tiene hoja');

// 5. Lo raro
const antes = H.disco['hojas.json']; H.roto = true;
const rr = aprobar(luna); H.roto = false;
ok(!rr.ok && /no guardé nada/.test(rr.error) && H.disco['hojas.json'] === antes, 'Si las hojas no se pueden leer, lo dice y no guarda encima');
H.sinDrive = true; let cayo = false; try { H.pedir('creador', { id: 'esprueba01' }); } catch (e) { cayo = true; }
const sd = [H.pedir('creadorHojas'), aprobar(luna)]; H.sinDrive = false;
ok(cayo && sd.every(r => !r.ok && r.error) && H.carpetas === 0 && H.disco['hojas.json'] === antes, 'Si Drive falla con la carpeta ya guardada, falla: nunca crea otra vacía');
H.ocupado = true; ok(!aprobar(cb).ok, 'Con el Hub ocupado lo dice'); H.ocupado = false;
ok(['creadorHojas', 'creadorHojaAprobar'].every(a => /solo para el administrador principal/.test(H.pedir(a, { personaje: pj, firma: 'abcd1' }, 'equipo').error)), 'Solo el administrador principal ve o aprueba hojas');
ok(!H.pedir('creadorHojaAprobar', { personaje: { id: 'x' }, firma: 'abcd1' }).ok && !H.pedir('creadorHojaAprobar', { personaje: pj, firma: '../x' }).ok, 'Sin nombre o con una firma rara, no se guarda');
delete H.disco['hojas.json'];
guardar(vuelve); ok(H.pedir('creador', { id: 'esprueba01' }).escena.sinHoja.length === 2, 'Si una hoja ya no está, la escena abre y dice de quién');
ok(L.hojasFaltan(Object.assign({}, escena, { personajes: [L.normPersonaje(tilo)], video: { formato: 'redes' } })).length === 0, 'En un Video de artista no se pide: el artista es la persona');
ok(L.puedeFase(Object.assign({}, escena, { fase: 'creacion', personajes: [L.normPersonaje(tilo)] }), 'still').ok, 'Una escena que ya iba adelante no se frena');
ok(H.fuera.length === 0, 'Aprobar, guardar y traer no llaman a Claude ni a un generador: no gastan');
H.pedir('creadorDescribir', { id: 'esprueba02', texto: 'Tilo camina', escena: { personajes: [pj, { id: 'suelto', nombre: 'Suelto' }], paneles: [] } });
ok(/personajes_con_hoja/.test(H.pedido[0]) && !/suelto/i.test(H.pedido[0].split('personajes_con_hoja')[1]) && !H.pedido[0].includes(r1.hoja.id), 'Al describir una escena nueva, Claude sabe quién ya tiene hoja y solo esos (sin su número interno)');

// 6. «Así se queda» por voz: igual de casos de sí y de no
['Así se queda', 'así se queda Tilo.', 'así se queda Tilo Paz', 'sí, así está bien', 'Apruébala', 'aprueba la hoja', 'listo, así lo dejamos', 'queda aprobado'].forEach(t => ok(L.apruebaHoja(t, 'Tilo Paz'), 'Aprueba: «' + t + '»'));
['así se queda pero con lentes', '¿así se ve de espaldas?', 'me parece bien, pero con lentes de aviador', 'que se quede sentado', 'no la apruebes', 'así se queda sin bufanda', '¿Así se queda?', 'así se queda mal', 'así se queda Luna'].forEach(t => ok(!L.apruebaHoja(t, 'Tilo Paz'), 'No aprueba: «' + t + '»'));

// 7. La página: el precio no aparece porque no cuesta, y el dibujo lo hace solo el lápiz
const html = fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8'), cod = fs.readFileSync(path.join(RAIZ, 'apps-script/Código.js'), 'utf8');
ok(['L.hojaParte(', 'L.hojaGrande(', 'L.estadoHoja(', 'L.traerHoja(', '"creadorHojaAprobar"', 'pf.hojas'].every(x => html.includes(x)), 'La página usa la hoja del lápiz y la aprueba en el Hub');
ok(["case 'creadorHojas'", "case 'creadorHojaAprobar'"].every(x => cod.includes(x)), 'El Hub conoce las acciones de la hoja');

if (mal) { console.log('\nHoja de personaje: ' + mal + ' fallaron. Arregla js/creador-lapiz.js (la hoja) o apps-script/creador.js (dónde se guarda).'); process.exit(1); }
console.log('\nHoja de personaje: todo bien.');
