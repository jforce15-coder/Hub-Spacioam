#!/usr/bin/env node
/* El still de cada panel (T2 de specs/2026-12-31-creador-hojas-animacion; R-02 y R-05), con un Drive y un Google de mentira:
   apagado no llama a nadie; encendido, un sí hace un still, con las láminas de la hoja aprobada y el modelo del precio; dos toques, el
   precio cambiado y el tope lleno se niegan; lo que falla se devuelve y lo dudoso no; la hoja vieja y el panel cambiado se rehacen.
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
'use strict';
const path = require('path'), RAIZ = path.join(__dirname, '..');
const L = require(path.join(RAIZ, 'js/creador-lapiz.js')), { hub } = require('./creador-hoja.js');
let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { mal++; console.log('::error::✗ ' + m); } };
const ID = 'esprueba01', JPG = '/9j/' + Buffer.from('lámina de prueba').toString('base64').replace(/=/g, ''), H = hub();
let e = L.normalizar({ id: ID, fase: 'still', personajes: [{ id: 'tilo', nombre: 'Tilo', colores: [{ que: 'chumpa', nombre: 'café', hex: '#6B4A2F' }] }, { id: 'luna', nombre: 'Luna' }],
  paneles: [['tilo'], ['luna'], ['tilo', 'luna'], ['tilo']].map((g, i) => ({ n: i + 1, seg: 5, nota: 'x', encuadre: 'medio', figuras: g.map(q => ({ tipo: 'persona', personaje: q })), still: { escena: 'Mira por la ventana ' + i } })) });
e.id = ID;
const guardar = () => H.pedir('creadorGuardar', { escena: Object.assign({}, e, { personajes: e.personajes.map(p => L.estadoHoja(p) === 'aprobada' ? { id: p.id, nombre: p.nombre, hoja: p.hoja, ref: true } : p) }) });
const aprobar = p => { p.hoja = H.pedir('creadorHojaAprobar', { personaje: L.sinHoja(p), firma: L.firmaHoja(p), hoja: p.hoja ? p.hoja.id : '' }).hoja; };
const laminas = () => Object.assign({}, ...e.personajes.map(p => ({ [p.hoja.id]: { firma: L.firmaHoja(p), giro: JPG, caras: JPG, acciones: JPG } })));
const firmas = () => Object.assign({}, ...e.paneles.map(p => ({ [p.n]: L.firmaStill(p) })));
const conLaminas = (l, ...ns) => H.pedir('creadorPrecio', { id: ID, que: 'still', ns, laminas: l }), precio = (...ns) => conLaminas(laminas(), ...ns), si = (r, o) => H.pedir('creadorSi', Object.assign({ sello: r.sello, precio: r.precio, si: true, firmas: firmas(), laminas: laminas() }, o));   // las láminas del sí no cuentan: solo las que entraron con el precio
const gasto = () => (JSON.parse(H.props.CREADOR_GASTO || '{}').usd || 0), curso = () => Object.keys(JSON.parse(H.props.CREADOR_EN_CURSO || '{}')).join();
const abrir = () => { e = L.normalizar(H.pedir('creador', { id: ID }).escena); e.id = ID; };
const estado = n => L.estadoStill(e.paneles[n - 1], e);
let pedidos = [], nImg = 0; const bien = o => { pedidos.push(o); const id = 'img-de-prueba-' + (++nImg); H.disco[id] = 'imagen ' + nImg; return { ok: true, modelo: o.modelo, usd: 0.0504, cobrado: 0.0561, archivo: { id, mime: 'image/png' }, intentos: [{ modelo: o.modelo, codigo: 200 }] }; };
e.personajes.forEach(aprobar); guardar();

// 1. Apagado
H.genera = bien; const a = precio(1), z = si(a);
ok(a.sello && !a.encendido && z.apagado && !H.fuera.length && !gasto() && !curso() && !Object.keys(H.disco).some(k => /^lamina|^stills/.test(k)), 'Apagado de fábrica: se ve el precio, y ni el sí genera, aparta, cobra o guarda algo');
ok(H.ctx.creadorHacer_({ que: 'still', ns: [1], copia: [] }, {}).apagado, 'Aunque alguien llegue directo a la función que genera, sigue apagado');

// 2. Encendido (lo que pondría Juan), con Google de mentira
H.props = { CREADOR_ENCENDIDO: 'si', CREADOR_TOPE_MES: '2' };
let adentro = null, apartado = null; H.genera = o => { adentro = H.dentro; apartado = [gasto(), curso()]; return bien(o); };
const p1 = precio(1), r1 = si(p1);
ok(r1.ok && r1.hechos.length === 1 && /Listo el still 1 · costó US\$0,06/.test(r1.resumen) && gasto() === 0.0561 && !curso(), 'Un sí hace un still, cuenta los US$0,0561 que dice Google en el mes y queda libre');
ok(adentro === false && apartado[0] === 0.57152 && apartado[1] === 'still:' + ID + ':1', 'El precio, el margen y el panel se apartan antes de llamar a Google, y se genera fuera del candado');
const o1 = pedidos[0]; ok(o1.modelo === 'gemini-nano-banana-3' && o1.ruta === 'google' && o1.imagenes.length === 3 && /Tilo: .*#6B4A2F/.test(o1.texto) && /ventana 0/.test(o1.texto) && /medium shot/.test(o1.texto), 'Va con el modelo del precio, las 3 láminas de su hoja, la ficha y el encuadre');
ok(/venció/.test(si(p1).error) && pedidos.length === 1, 'El segundo toque no hace otro');
abrir(); ok(estado(1) === 'hecho' && estado(2) === 'lapiz', 'Si la página se cerró antes de guardar, al abrir la escena el still pagado está en su panel');
guardar(); ok(/ya están hechos/.test(precio(1).falta[0]) && precio(1).hechos[0].hecho.id === e.paneles[0].still.hecho.id, 'Y no se vuelve a cobrar');
const v = H.pedir('creadorStillVer', { id: ID, still: e.paneles[0].still.hecho.id }); ok(v.ok && Buffer.from(v.base64, 'base64').toString() === 'imagen 1' && !H.pedir('creadorStillVer', { id: ID, still: 'img-de-prueba-1' }).ok && !H.pedir('creadorStillVer', { id: ID, still: 'constructor' }).ok && !H.pedir('creadorStillVer', { id: ID, still: e.paneles[0].still.hecho.id }, 'equipo').ok, 'La imagen se pide por su still; un archivo cualquiera del Drive no, y solo el administrador principal');

// 3. Las láminas: sin ellas no se genera, y mandan las guardadas
const hL = e.personajes[1].hoja, suya = o => ({ [hL.id]: Object.assign({ firma: hL.firma, giro: JPG, caras: JPG, acciones: JPG }, o) });
const l0 = conLaminas(undefined, 2); ok(!l0.sello && l0.laminas.join() === hL.id && /Falta el dibujo de la hoja de Luna/.test(l0.falta[0]), 'Sin las láminas de la hoja no hay sello, y dice de quién faltan');
const conLentes = L.normPersonaje(Object.assign({}, e.personajes[1], { accesorios: ['lentes'] }));
ok([suya({ giro: 'no soy un jpeg' }), suya({ firma: '' }), suya({ firma: L.firmaHoja(conLentes) })].every(l => !conLaminas(l, 2).sello) && pedidos.length === 1, 'Un dibujo que no es JPEG, sin firma o de un personaje cambiado sin aprobar no entra');
ok(!Object.keys(H.disco).some(k => k === 'lamina-' + hL.id + '-v1-giro.jpg'), 'Y no queda guardado');
const otraLam = '/9j/' + Buffer.from('otro dibujo').toString('base64').replace(/=/g, ''), kG = 'lamina-' + hL.id + '-v1-giro.jpg';
const l2 = precio(2), buena = H.disco[kG]; H.disco[kG] = Buffer.from(otraLam, 'base64'); ok(l2.sello && /cambió/.test(si(l2).error) && pedidos.length === 1, 'Si una lámina cambia entre el precio y el sí, se niega: va atada a la cuenta');
H.disco[kG] = buena; const l3 = precio(2), leer = H.ctx.creadorHacer_; H.ctx.creadorHacer_ = (R, b) => { H.disco[kG] = Buffer.from(otraLam, 'base64'); return leer(R, b); }; const l4 = si(l3); H.ctx.creadorHacer_ = leer; H.disco[kG] = buena;
ok(!l4.ok && /no son las que aprobaste.*No se cobró nada/.test(l4.error) && gasto() === 0.0561 && !curso() && pedidos.length === 1, 'Y si cambia justo después del sí, no se genera y se devuelve lo apartado');
const r3 = si(conLaminas(Object.assign(laminas(), { [e.personajes[0].hoja.id]: { firma: e.personajes[0].hoja.firma, giro: otraLam, caras: otraLam } }), 3)), o3 = pedidos[1];
ok(r3.ok && o3.imagenes.length === 4 && o3.imagenes.every(x => x.base64 !== otraLam) && o3.texto.indexOf('Tilo:') < o3.texto.indexOf('Luna:'), 'Con dos personajes van 2 láminas de cada uno, en orden, y mandan las que ya estaban guardadas');

// 4. Lo que falla
const falla = r => { H.genera = o => { pedidos.push(o); if (r instanceof Error) throw r; return r; }; }, g0 = gasto();
falla({ ok: false, clase: 'cuota', error: 'Google dice que se acabó la cuota.', intentos: [{ codigo: 429, clase: 'cuota' }] }); const antes = pedidos.length, f1 = si(precio(2, 4));
ok(!f1.ok && /cuota.*No se cobró nada/.test(f1.error) && gasto() === g0 && !curso() && pedidos.length === antes + 1 && precio(2, 4).sello, 'Si Google falla se devuelve lo apartado, no insiste con los demás y se puede volver a pedir');
H.genera = o => /ventana 1/.test(o.texto) ? { ok: false, error: 'Google respondió 400.', intentos: [{ codigo: 400 }] } : bien(o); const f2 = si(precio(2, 4));
ok(f2.ok && f2.hechos.map(x => x.n).join() === '4' && /Listo el still 4.*Lo demás no se cobró/.test(f2.resumen) && Math.abs(gasto() - g0 - 0.0561) < 1e-9 && !curso(), 'Si de dos sale uno, se cobra uno');
const sinFoto = c => { const g = gasto(); falla({ ok: false, sinImagen: true, cobrado: c, error: 'Google no devolvió imagen.', intentos: [{ codigo: 200 }] }); const x = si(precio(2)); return x.error === 'No salió la foto y puede haberse cobrado.' && !/No se cobró/.test(JSON.stringify(x)) && !curso() && Math.round((gasto() - g) * 1e4) / 1e4; };
ok(sinFoto(null) === 0.0734 && sinFoto(0.0123) === 0.0123, 'Si Google responde sin foto, cuenta lo que dijo que gastó y, si no lo dice, el precio calculado completo; se puede volver a pedir');
falla({ ok: false, error: 'No pude llamar a Google', intentos: [{ modelo: 'x', error: 'se cortó' }] }); const g1 = gasto(), f3 = si(precio(2));
ok(!f3.ok && /No supe/.test(f3.error) && Math.abs(gasto() - g1 - 0.07344 - 0.49152) < 1e-6 && curso() === 'still:' + ID + ':2' && !precio(2).sello, 'Si Google no contesta, el precio y el margen quedan contados ese mes, y no deja pagarlo otra vez por media hora');
H.props.CREADOR_EN_CURSO = ''; falla({ ok: false, clase: 'modelo', error: 'x', intentos: [] }); const g2 = gasto(), m0 = precio(2), f4 = si(m0), m1 = precio(2);
ok(f4.otro_precio && gasto() === g2 && m0.precio === 'US$0,08' && m1.precio === 'US$0,17' && /cambió/.test(si(m1, { precio: 'US$0,08' }).error), 'Si el modelo ya no existe no se cobra; el precio nuevo pide otro sí y el viejo no sirve'); H.cache = {};
falla(new Error('Drive lleno')); const f5 = si(precio(2)); ok(/No supe/.test(f5.error) && curso(), 'Si Google respondió y no se pudo guardar, tampoco se da por gratis'); H.props.CREADOR_EN_CURSO = '';

// 5. El tope: cabe el precio y un margen para lo que Google piense (US$0,49), o no empieza
H.genera = bien; H.props.CREADOR_TOPE_MES = '1'; H.props.CREADOR_GASTO = JSON.stringify({ mes: H.mes, usd: 0.43 }); const t1 = precio(2);
ok(!t1.sello && t1.falta.join() === 'No cabe en el tope del mes: llevas US$0,43 de US$1,00, y hay que dejar US$0,50 libres por si Google cobra de más.' && t1.llevas === 'US$0,43', 'Aunque el precio quepa, sin lugar para el margen no hay sello, y dice cuánto llevas y cuánto hay que dejar');
H.props.CREADOR_GASTO = JSON.stringify({ mes: H.mes, usd: 0.42 }); const t2 = precio(2); H.props.CREADOR_GASTO = JSON.stringify({ mes: H.mes, usd: 0.43 }); const nP = pedidos.length;
ok(t2.sello && /tope del mes/.test(si(t2).error) && pedidos.length === nP && gasto() === 0.43, 'Si se llenó entre el precio y el sí, se niega');
H.mes = '2027-02'; ok(precio(2).llevas === 'US$0,00' && precio(2).sello, 'En otro mes empieza en cero');
H.genera = o => { H.mes = '2027-03'; return { ok: false, clase: 'cuota', error: 'x', intentos: [{ codigo: 429 }] }; }; si(precio(2)); ok(gasto() > 0 && JSON.parse(H.props.CREADOR_GASTO).mes === '2027-02', 'Devolver algo del mes pasado no baja el de este');

// 6. Lo viejo y lo aprobado
H.genera = bien; H.props.CREADOR_TOPE_MES = '5'; H.props.CREADOR_GASTO = ''; abrir(); ok([1, 3, 4].every(n => estado(n) === 'hecho'), 'Los stills hechos siguen en su panel');
e.paneles[0].still.escena = 'Ahora sonríe'; guardar(); abrir(); ok(estado(1) === 'cambio' && precio(1).sello && estado(4) === 'hecho', 'Al cambiar la ficha, ese dice «Cambió» y se puede rehacer; los demás no se tocan');
e.personajes[1].notas = ['con capa']; aprobar(e.personajes[1]); guardar(); abrir(); ok(estado(3) === 'hoja' && estado(4) === 'hecho' && precio(3, 4).ns.join() === '3', 'Con una versión nueva de la hoja de Luna, se rehace solo donde sale ella');
const viejas = pedidos.length; ok(si(precio(3)).ok && /con capa/.test(pedidos[viejas].texto) && Object.keys(H.disco).some(k => /-v2-giro\.jpg$/.test(k)), 'Y se rehace con las láminas de la versión nueva');
abrir(); ok(estado(3) === 'hecho', 'Rehecho, vuelve a estar listo'); guardar();
e.paneles.reverse().forEach((p, i) => { p.n = i + 1; }); guardar(); ok(/ya están hechos/.test(precio(1).falta[0]), 'Mover un panel de lugar no vuelve a cobrar su still'); e.paneles.reverse().forEach((p, i) => { p.n = i + 1; }); guardar();
const q = precio(2), limpia = H.disco['escena-' + ID + '.json']; H.genera = o => { const d = JSON.parse(limpia); d.paneles[1].still.escena = 'otra cosa'; H.disco['escena-' + ID + '.json'] = JSON.stringify(d); return bien(o); }; const nA = pedidos.length, rq = si(q, { firmas: firmas() });
ok(rq.ok && /ventana 1/.test(pedidos[nA].texto) && precio(2).sello, 'Si la escena cambia mientras se hace, sale lo que se aprobó y el panel cambiado queda por hacer');
const c = JSON.parse(limpia); H.disco['escena-' + ID + '.json'] = limpia; c.paneles[1].still.hecho = { id: 'stinventado01', firma: L.firmaStill(e.paneles[1]), hojas: {} }; H.disco['escena-' + ID + '.json'] = JSON.stringify(c); abrir();
ok(e.paneles[1].still.hecho.id !== 'stinventado01', 'Un still inventado en la escena no se cree');
const j = L.normPanel(e.paneles[2], 2), cruz = JSON.parse(JSON.stringify(e)); [cruz.personajes[0].hoja, cruz.personajes[1].hoja] = [cruz.personajes[1].hoja, cruz.personajes[0].hoja]; cruz.personajes.forEach(p => { p.hoja.firma = L.firmaHoja(p); });
ok(L.estadoStill(j, e) === 'hecho' && L.estadoStill(j, cruz) === 'hoja', 'En la página, un still con las hojas de dos personajes cambiadas tampoco dice «hecho»');
ok(/<image href="data:image\/png/.test(L.tarjeta(e.paneles[0], e, { still: 'data:image/png;base64,AAAA' })), 'El still se ve en la tarjeta del panel');

if (mal) { console.log('\nEl still de cada panel: ' + mal + ' fallaron. Arregla apps-script/creadorstill.js o creadorprecio.js.'); process.exit(1); }
console.log('\nEl still de cada panel: todo bien.');
