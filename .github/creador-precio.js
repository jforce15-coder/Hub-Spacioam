#!/usr/bin/env node
/* El precio y el sí del Modo creador (T2 y T4 de specs/2026-12-31-creador-hojas-animacion; R-02 y R-05), con un Drive de mentira:
   - la cuenta sale del Hub, con la escena guardada, y es la suma de lo que se muestra;
   - sin la hoja aprobada de quien sale no hay sello, y sin sello no hay sí, aunque la página diga otra cosa;
   - el sí vale una vez, para esa cuenta exacta; si algo cambió o venció, se niega;
   - apagado de fábrica: sin el tope del mes que pone Juan no enciende, y apagado ningún camino llama a un generador;
   - solo el administrador principal. El still ya encendido lo prueba creador-still.js.
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
'use strict';
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const L = require(path.join(RAIZ, 'js/creador-lapiz.js')), { hub } = require('./creador-hoja.js');
let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { mal++; console.log('::error::✗ ' + m); } };
const H = hub(), ID = 'esprueba01', arch = 'escena-' + ID + '.json';
const e = L.normalizar({ id: ID, fase: 'still', personajes: [{ id: 'tilo', nombre: 'Tilo' }, { id: 'luna', nombre: 'Luna' }], paneles: [['tilo'], ['luna'], ['tilo'], []].map(g => ({ seg: 5, nota: 'x', figuras: g.map(q => ({ tipo: 'persona', personaje: q })) })) });
const guardar = () => H.pedir('creadorGuardar', { escena: Object.assign({}, e, { personajes: e.personajes.map(p => L.estadoHoja(p) === 'aprobada' ? { id: p.id, nombre: p.nombre, hoja: p.hoja, ref: true } : p) }) });
const aprobar = p => { p.hoja = H.pedir('creadorHojaAprobar', { personaje: L.sinHoja(p), firma: L.firmaHoja(p), hoja: p.hoja ? p.hoja.id : '' }).hoja; };
const laminas = () => Object.assign({}, ...e.personajes.filter(p => p.hoja).map(p => ({ [p.hoja.id]: { firma: p.hoja.firma, giro: '/9j/AAAA', caras: '/9j/AAAA', acciones: '/9j/AAAA' } }))), precio = (que, ns, ses) => H.pedir('creadorPrecio', { id: ID, que, ns, laminas: laminas() }, ses), si = (r, o, ses) => H.pedir('creadorSi', Object.assign({ sello: r.sello, precio: r.precio, si: true }, o), ses);
const nada = r => !r.ok && !r.apagado;

// 1. La hoja aprobada la exige el Hub
aprobar(e.personajes[0]); guardar();
const a = precio('still', [1, 2, 3, 4]);
ok(a.ok && a.falta.join() === 'Aprueba la hoja de Luna.' && !a.sello, 'Sin la hoja de Luna dice cuánto sería y qué falta, y no da sello');
ok(nada(si({ precio: a.precio })) && nada(si({ sello: 'inventado-0001', precio: a.precio })), 'Sin sello, o con uno inventado, el sí no sirve');
const d = JSON.parse(H.disco[arch]); d.personajes[1] = { id: 'luna', nombre: 'Luna', ref: true, hoja: { id: 'hofalsa0001', version: 3, firma: 'x' } }; H.disco[arch] = JSON.stringify(d);
ok(precio('still', [2]).falta.length === 1, 'Decir en la escena que está aprobada no alcanza: tiene que estar en las hojas');
d.personajes = d.personajes.slice(0, 1); H.disco[arch] = JSON.stringify(d); ok(precio('still', [2]).falta.length === 1, 'Un personaje que no está en la escena tampoco pasa');
const antes = a.precio; aprobar(e.personajes[1]); guardar();

// 2. La cuenta
const t = precio('still', [1, 2, 3, 4]), n = x => Number(x.replace('US$', '').replace(',', '.'));
ok(t.ok && !t.falta.length && t.sello && t.partidas.length === 1 && t.precio === 'US$0,29' && t.encendido === false && Math.abs(n(t.precio) - t.partidas.reduce((s, x) => s + n(x.precio), 0)) < 0.02, 'El total es la suma: 4 stills, tres con un personaje y uno sin nadie');
ok(antes === t.precio, 'Y el precio era el mismo antes de aprobar las hojas: el primero que se ve ya es el completo');
const uno = H.pedir('creadorPrecio', { uno: true }).precios, aCentavo = x => 'US$' + (Math.ceil(x * 100 - 1e-6) / 100).toFixed(2).replace('.', ',');
/* A mano, con la tarifa de Google: la imagen 0,0504; leer 1120 por lámina y 2000 de texto a 1,50 el millón; pensar 2000 a 7,50. */
const aMano = lam => aCentavo(0.0504 + (2000 + 1120 * lam) * 1.5 / 1e6 + 2000 * 7.5 / 1e6);
ok(uno.join() === [0, 3, 4, 3, 4].map(aMano).join() && uno[1] === 'US$0,08' && uno[2] === 'US$0,08' && uno[0] === 'US$0,07', 'El precio suma la imagen y lo que Google cobra por leer y pensar, al centavo de arriba: US$0,08 con 1 o con 2 personajes');
ok(precio('still', [1]).precio === uno[1] && precio('still', [4]).precio === uno[0], 'Y la cuenta de un panel es lo mismo que dice su botón');
H.modelos = ['modelo-sin-tarifa']; ok(!precio('still', [1]).sello && /No sé cuánto cuesta/.test(precio('still', [1]).falta.join()), 'Con un modelo sin tarifa conocida no hay precio ni sello'); H.modelos = ['gemini-nano-banana-3', 'gemini-3-pro-image-preview'];
ok(precio('still', [3, 1, 1, 'x', 0, -2, 1.5]).ns.join() === '1,3' && !precio('still', []).ok && !precio('otra', [1]).ok && precio('still', [39]).falta.length === 1, 'Paneles repetidos, raros o que no existen no entran en la cuenta');

// 3. El sí
ok(nada(si(t, { si: false })) && nada(si(t, { precio: 'US$0,01' })), 'Sin un sí claro o con otro precio, se niega');
ok(/venció/.test(si(t).error), 'Y ese sello ya no sirve');
const t2 = precio('still', [1]), r2 = si(t2);
ok(!r2.ok && r2.apagado && /no se cobró nada/.test(r2.error), 'Con todo en orden llega hasta el final y dice la verdad: todavía no está encendido');
ok(/venció/.test(si(t2).error), 'Un segundo toque no vale otro sí');
const t3 = precio('still', [1]); e.paneles[0].nota = 'otra cosa'; guardar(); ok(/cambió/.test(si(t3).error), 'Si la escena cambió después de ver el precio, se niega');
const t4 = precio('still', [1]); e.personajes[0].notas = ['con lentes']; aprobar(e.personajes[0]); guardar(); ok(/cambió/.test(si(t4).error), 'Si la hoja subió de versión, también');
const t5 = precio('still', [1]); e.personajes[0].notas = []; guardar(); ok(/Aprueba la hoja de Tilo/.test(si(t5).error), 'Si la hoja quedó sin aprobar, pide aprobarla');
aprobar(e.personajes[0]); guardar(); const t6 = precio('still', [1]); H.ocupado = true; ok(nada(si(t6)), 'Con el Hub ocupado se niega'); H.ocupado = false;

// 4. El paso entre dos stills
const p1 = precio('paso', [1]);
ok(p1.precio === 'US$0,18' && p1.falta.join() === 'Haz primero el still 1.,Haz primero el still 2.' && !p1.sello, 'Animar un paso cuesta US$0,18 y pide los dos stills');
e.paneles.slice(0, 2).forEach((p, i) => { p.still.hecho = { id: 'stfalso000' + i, firma: L.firmaStill(p), hojas: {} }; }); guardar();
ok(precio('paso', [1]).falta.length === 2, 'Que la escena diga que el still está hecho no alcanza: cuenta lo que hizo el Hub');
ok(precio('paso', [4]).falta.some(x => /no tiene siguiente/.test(x)), 'El último panel no tiene paso');
const hojaDe = q => e.personajes[q].hoja, quienDe = i => ['tilo', 'luna'][i], hecho = (i, q) => ({ n: i + 1, firma: H.ctx.creadorFirmaPanel_(JSON.parse(H.disco[arch]).paneles[i]), quien: [[quienDe(q), hojaDe(q).id, hojaDe(q).version]] });
H.disco['stills-' + ID + '.json'] = JSON.stringify({ stprueba0001: hecho(0, 0), stprueba0002: hecho(1, 1) }); const p2 = precio('paso', [1]); ok(p2.sello && si(p2).apagado, 'Con los dos stills hechos llega al sí, y tampoco genera');

// 5. La puerta comprueba más. Lo que se aparta solo pasa encendido: aquí Juan ya puso su tope, y quien hace es de mentira
ok([{ CREADOR_ENCENDIDO: 'si' }, { CREADOR_TOPE_MES: '5' }, { CREADOR_ENCENDIDO: 'si', CREADOR_TOPE_MES: '0' }, { CREADOR_ENCENDIDO: 'si', CREADOR_TOPE_MES: 'mucho' }].every(p => { H.props = p; const x = precio('still', [3]); return !x.encendido && si(x).apagado && !H.props.CREADOR_EN_CURSO && !H.props.CREADOR_GASTO; }), 'Sin tope no enciende, y con tope pero sin encender tampoco: no aparta ni cobra');
H.props = { CREADOR_ENCENDIDO: 'si', CREADOR_TOPE_MES: '5' };
const p3 = precio('paso', [1]); ok(!p3.encendido && si(p3).apagado, 'Animar un paso sigue apagado aunque los stills estén encendidos');
const s1 = precio('still', [1, 2, 3]); ok(s1.ns.join() === '3' && s1.partidas[0].precio === 'US$0,08' && /ya están hechos/.test(precio('still', [1, 2]).falta[0]), 'Un still ya hecho se salta y no se vuelve a pagar');
const a1 = precio('still', [3]), b1 = precio('still', [3]); ok(/venció/.test(si(a1).error) && !/venció|cambió/.test(si(b1).error) && H.fuera.length === 1, 'Dos pestañas no dan dos sellos que sirvan: vale solo el último precio'); H.fuera.length = 0; H.props.CREADOR_EN_CURSO = '';
const hacer = H.ctx.creadorHacer_; let adentro = null, otra = null, mismo = null, libre = null; const stills = H.disco['stills-' + ID + '.json'];
H.ctx.creadorHacer_ = R => { adentro = H.dentro; otra = precio('still', [3, 4]); mismo = precio('still', [1]); libre = precio('still', [4]); return { ok: true, modelo: R.modelo, ns: R.ns }; };
const s3 = precio('still', [3]); H.disco['stills-' + ID + '.json'] = '{}'; const g1 = si(s3); ok(g1.ok && adentro === false, 'Se aparta dentro del candado y se genera afuera');
ok(!otra.sello && otra.falta[0] === 'El still 3 ya se está haciendo.', 'Mientras se hace, otra pestaña no recibe sello para ese panel, ni junto con otros');
ok(mismo.sello || libre.sello, 'Otro panel sí se puede pedir mientras tanto');
H.disco['stills-' + ID + '.json'] = stills; ok(precio('still', [3]).sello, 'Al terminar queda libre');
H.ctx.creadorHacer_ = () => { throw new Error('se cortó'); }; ok(/No supe si terminó/.test(si(precio('still', [3])).error) && !precio('still', [3]).sello, 'Si se corta a medias sigue apartado: no se paga dos veces sin saber');
H.props.CREADOR_EN_CURSO = JSON.stringify({ ['still:' + ID + ':3']: Date.now() - 1 }); ok(precio('still', [3]).sello, 'Y se suelta solo cuando vence'); H.ctx.creadorHacer_ = hacer;
H.props = {}; const m1 = precio('still', [3]); ok(H.ctx.creadorModeloFalta_('gemini-nano-banana-3').otro_precio && /cambió/.test(si(m1).error), 'Si el modelo aprobado ya no existe, ese sí no sirve para otro');
ok(precio('still', [4]).precio === 'US$0,17' && g1.modelo === 'gemini-nano-banana-3', 'El precio siguiente ya sale con el modelo nuevo'); H.cache = {};
/* Las hojas de dos personajes, intercambiadas: ni el sí de antes ni el still de antes sirven. */
e.paneles[3].figuras = [{ tipo: 'persona', personaje: 'tilo' }, { tipo: 'persona', personaje: 'luna' }]; const juntos = L.normalizar(Object.assign({}, e)); e.paneles = juntos.paneles; guardar();
const x1 = precio('still', [4]), cruza = JSON.parse(H.disco[arch]), dos = cruza.personajes; H.disco['stills-' + ID + '.json'] = JSON.stringify({ stprueba0004: { n: 4, firma: H.ctx.creadorFirmaPanel_(cruza.paneles[3]), quien: dos.map(q => [q.id, q.hoja.id, q.hoja.version]) } });
ok(/ya están hechos/.test(precio('still', [4]).falta[0]), 'Con cada quien en su hoja, ese still está hecho');
const x2 = si(x1); H.disco['stills-' + ID + '.json'] = stills; const x3 = precio('still', [4]), limpio = H.disco[arch];
[dos[0].hoja, dos[1].hoja] = [dos[1].hoja, dos[0].hoja]; [dos[0].nombre, dos[1].nombre] = [dos[1].nombre, dos[0].nombre]; H.disco[arch] = JSON.stringify(cruza);
ok(!x2.ok && x3.sello && /cambió/.test(si(x3).error), 'Si las hojas de dos personajes se intercambian después del precio, el sí se niega');
H.disco['stills-' + ID + '.json'] = JSON.stringify({ stprueba0004: { n: 4, firma: H.ctx.creadorFirmaPanel_(cruza.paneles[3]), quien: [['tilo', dos[1].hoja.id, dos[1].hoja.version], ['luna', dos[0].hoja.id, dos[0].hoja.version]] } });
ok(precio('still', [4]).sello, 'Y un still hecho con las hojas cambiadas ya no cuenta como hecho'); H.disco['stills-' + ID + '.json'] = stills; H.disco[arch] = limpio;
const guardada = H.disco[arch], cambia = f => { const x = JSON.parse(guardada); f(x); H.disco[arch] = JSON.stringify(x); return precio('still', [3]); };
ok(cambia(x => { delete x.paneles[2].figuras[0].personaje; }).falta.join() === 'Di quién sale en el panel 3.', 'Una persona sin nombre pide quién es');
ok([h => { h.hoja.version++; }, h => { h.hoja.firma = 'otra1'; }, h => { h.nombre = 'Otro'; }].every(f => { const r = cambia(x => f(x.personajes[0])); return !r.sello && /La hoja de Tilo cambió/.test(r.falta[0]); }), 'Nombre, firma y versión tienen que ser los de la hoja guardada');
H.disco[arch] = guardada; const tr = L.traerHoja({ id: ID, paneles: [] }, H.pedir('creadorHojas').hojas.filter(h => h.personaje.nombre === 'Tilo')[0]).escena.personajes[0];
ok(cambia(x => { x.personajes[0] = { id: 'tilo', nombre: tr.nombre, ref: true, hoja: tr.hoja }; }).sello, 'Y al traerla de «Mis personajes» vuelve a servir'); H.disco[arch] = guardada;

// 6. Lo que dijo el botón alcanza: se aparta eso, queda lo que costó y vuelve la diferencia
H.props = { CREADOR_ENCENDIDO: 'si', CREADOR_TOPE_MES: '5' }; H.fuera.length = 0; const mes = () => JSON.parse(H.props.CREADOR_GASTO || '{}').usd || 0, IMG = { ok: true, archivo: { id: 'img-1' }, usd: 0.0504, intentos: [{ codigo: 200 }] };
const hace = (cobrados, ns) => { H.props.CREADOR_GASTO = ''; H.disco['stills-' + ID + '.json'] = '{}'; let apartado = 0, k = 0; H.genera = o => { apartado = apartado || mes(); return Object.assign({ modelo: o.modelo, cobrado: cobrados[k++] }, IMG); }; const p = precio('still', ns), z = si(p); return { p, z, apartado, queda: mes(), hizo: k }; }, MARGEN = 0.49152, cerca = (x, y) => Math.abs(x - y) < 2e-6;
const h1 = hace([0.0561], [1]); ok(h1.p.precio === 'US$0,08' && h1.apartado === 0.08 + MARGEN && h1.queda === 0.0561 && /costó US\$0,06\./.test(h1.z.resumen), 'Aparta US$0,08 y el margen, Google dice 0,0561: eso queda contado y lo demás vuelve al tope');
const h2 = hace([null], [1]); ok(h2.queda === 0.07344, 'Si Google no dice cuánto, queda lo calculado, nunca más que el botón');
const h3 = hace([0.15, 0.05, 0.05], [1, 2, 3]); ok(h3.p.precio === 'US$0,23' && h3.hizo === 2 && cerca(h3.queda, 0.2) && h3.z.libres.join() === '3' && /ya no cabía en el precio/.test(h3.z.error), 'Si uno sale más caro de lo calculado, no empieza otro que pase de lo que dijo el botón');
/* El cierre con el candado ocupado: lo que costó de más ya quedó contado al anotar cada still, o sigue apartado. */
const cierreOcupado = (cobrados, ns, cual) => { let v = 0; H.ocupado = () => ++v === cual; const x = hace(cobrados, ns); H.ocupado = false; H.props.CREADOR_EN_CURSO = ''; return Object.assign(x, { veces: v }); };
const c1 = cierreOcupado([0.3], [1], 3); ok(c1.veces === 3 && c1.z.hechos.length === 1 && cerca(c1.queda, 0.3 + MARGEN + 0.08 - 0.07344), 'Con el cierre ocupado, los US$0,30 que costó ya están contados y el margen sigue apartado: no se pierde el exceso');
const c2 = cierreOcupado([0.3], [1], 2); ok(!c2.z.hechos.length && c2.z.dudosos.join() === '1' && cerca(c2.queda, 0.3), 'Si lo ocupado fue al anotar el still, el cierre cuenta lo que Google cobró, no lo calculado');
H.ocupado = false; const c3 = hace([0.3], [1]); ok(c3.queda === 0.3 && /US\$0,30, más de lo previsto/.test(c3.z.resumen), 'Y sin nada ocupado queda justo lo que costó, una sola vez, y lo dice');
H.props = {}; H.disco['stills-' + ID + '.json'] = stills; H.fuera.length = 0; H.disco[arch] = guardada;

// 7. Otras puertas
const mio = precio('still', [4]), ajeno = si(mio, {}, 'otra'); ok(mio.sello && /venció/.test(ajeno.error) && si(precio('still', [4])).apagado, 'El sí solo sirve a quien vio ese precio');
const dicho = []; H.ctx.console = { log: (...x) => dicho.push(x.join(' ')), error: (...x) => dicho.push(x.join(' ')) }; const vio = precio('still', [4]), enSello = /principal@prueba/.test(H.cache.creador_si); H.roto = true; const malo = si(vio); H.roto = false; H.ctx.console = console;
ok(enSello && !/@prueba/.test(JSON.stringify([vio, malo, ajeno, dicho, H.disco, H.props])), 'Y su correo queda solo en el sello: ni en respuestas, ni en registros, ni en el Drive');
ok([precio('still', [1], 'equipo'), si(t6, {}, 'equipo')].every(r => /solo para el administrador principal/.test(r.error)), 'Solo el administrador principal ve precios y dice que sí');
H.roto = true; ok(!precio('still', [1]).ok, 'Si el Drive no se puede leer, no hay precio'); H.roto = false;
e.fase = 'storyboard'; guardar(); ok(/Movie still/.test(precio('still', [4]).falta[0]), 'En Storyboard pide pasar primero a Movie still');
ok(H.fuera.length === 0, 'Ningún camino llamó a un generador, a Claude ni a la red');
const gs = fs.readFileSync(path.join(RAIZ, 'apps-script/creadorprecio.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), html = fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8');
ok(!/generarImagen_\(|generarVideo_\(|uf_\(|UrlFetchApp/.test(gs), 'El archivo del precio no sabe generar: solo creadorstill.js, y solo encendido');
const todo = fs.readdirSync(path.join(RAIZ, 'apps-script')).filter(x => /\.js$/.test(x)).map(x => fs.readFileSync(path.join(RAIZ, 'apps-script', x), 'utf8')).join('\n');
ok(!/setPropert(y|ies)\([^)]*CREADOR_(TOPE_MES|ENCENDIDO)/.test(todo) && (todo.match(/^function creadorTope_/gm) || []).length === 1, 'Ningún código enciende ni pone el tope: hay uno solo y lo pone Juan');
ok(/"Sí, hazlo · " \+ r\.precio/.test(html) && (html.match(/"creadorSi"/g) || []).length === 1, 'En la página, el único sí es el botón que dice el precio');

if (mal) { console.log('\nEl precio y el sí: ' + mal + ' fallaron. Arregla apps-script/creadorprecio.js.'); process.exit(1); }
console.log('\nEl precio y el sí: todo bien.');
