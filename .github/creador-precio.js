#!/usr/bin/env node
/* El precio y el sí del Modo creador (T2 y T4 de specs/2026-12-31-creador-hojas-animacion; R-02 y R-05), con un Drive de mentira:
   - la cuenta sale del Hub, con la escena guardada, y es la suma de lo que se muestra;
   - sin la hoja aprobada de quien sale no hay sello, y sin sello no hay sí, aunque la página diga otra cosa;
   - el sí vale una vez, para esa cuenta exacta; si algo cambió o venció, se niega;
   - solo el administrador principal, y hoy ningún camino llama a un generador.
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
const precio = (que, ns, ses) => H.pedir('creadorPrecio', { id: ID, que, ns }, ses), si = (r, o, ses) => H.pedir('creadorSi', Object.assign({ sello: r.sello, precio: r.precio, si: true }, o), ses);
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
ok(t.ok && !t.falta.length && t.sello && t.partidas.length === 3 && Math.abs(n(t.precio) - t.partidas.reduce((s, x) => s + n(x.precio), 0)) < 0.02, 'El total es la suma: 4 stills y la hoja a color de cada quien, una sola vez');
ok(antes === t.precio, 'Y el precio era el mismo antes de aprobar las hojas: el primero que se ve ya es el completo');
ok(n(precio('still', [4]).precio) === 0.05, 'Un still sin personajes cuesta solo su imagen');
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
const hojaDe = q => e.personajes[q].hoja, hecho = (i, q) => ({ firma: H.ctx.creadorFirmaPanel_(JSON.parse(H.disco[arch]).paneles[i]), hojas: { [hojaDe(q).id]: hojaDe(q).version } });
H.disco['stills-' + ID + '.json'] = JSON.stringify({ 1: hecho(0, 0), 2: hecho(1, 1) }); const p2 = precio('paso', [1]); ok(p2.sello && si(p2).apagado, 'Con los dos stills hechos llega al sí, y tampoco genera');

// 5. Lo de la revisión de seguridad
const s1 = precio('still', [1, 2, 3]); ok(s1.ns.join() === '3' && s1.partidas[0].precio === 'US$0,05' && /ya están hechos/.test(precio('still', [1, 2]).falta[0]), 'Un still ya hecho se salta y no se vuelve a pagar');
const a1 = precio('still', [3]), b1 = precio('still', [3]); ok(/venció/.test(si(a1).error) && si(b1).apagado, 'Dos pestañas no dan dos sellos que sirvan: vale solo el último precio');
const hacer = H.ctx.creadorHacer_; let adentro = null, otra = null, mismo = null, libre = null; const stills = H.disco['stills-' + ID + '.json'];
H.ctx.creadorHacer_ = R => { adentro = H.dentro; otra = precio('still', [3, 4]); mismo = precio('still', [1]); libre = precio('still', [4]); return { ok: true, modelo: R.modelo, ns: R.ns }; };
const s3 = precio('still', [3]); H.disco['stills-' + ID + '.json'] = '{}'; const g1 = si(s3); ok(g1.ok && adentro === false, 'Se aparta dentro del candado y se genera afuera');
ok(!otra.sello && otra.falta[0] === 'El still 3 ya se está haciendo.', 'Mientras se hace, otra pestaña no recibe sello para ese panel, ni junto con otros');
ok(!mismo.sello && mismo.falta.join() === 'La hoja a color de Tilo ya se está haciendo: espera a que termine.' && libre.sello, 'Otro still del mismo personaje espera su hoja a color y no la paga dos veces; uno sin él sí puede');
H.disco['stills-' + ID + '.json'] = stills; ok(precio('still', [3]).sello, 'Al terminar queda libre');
const hj = JSON.parse(H.disco['hojas.json']), hT = Object.values(hj.hojas).filter(h => h.personaje.nombre === 'Tilo')[0]; H.props.CREADOR_EN_CURSO = JSON.stringify({ ['hoja:' + hT.id + ':' + hT.version]: Date.now() + 60000 });
const antesHojas = H.disco['hojas.json']; ok(!precio('still', [3]).sello, 'También si la está haciendo otra escena'); hT.color = hT.version; H.disco['hojas.json'] = JSON.stringify(hj);
ok(precio('still', [3]).sello && precio('still', [3]).partidas.length === 1, 'Con la hoja a color ya hecha no se cobra ni se espera'); H.disco['hojas.json'] = antesHojas; H.props.CREADOR_EN_CURSO = '';
H.ctx.creadorHacer_ = () => { throw new Error('se cortó'); }; ok(/No supe si terminó/.test(si(precio('still', [3])).error) && !precio('still', [3]).sello, 'Si se corta a medias sigue apartado: no se paga dos veces sin saber');
H.props.CREADOR_EN_CURSO = JSON.stringify({ ['still:' + ID + ':3']: Date.now() - 1 }); ok(precio('still', [3]).sello, 'Y se suelta solo cuando vence'); H.ctx.creadorHacer_ = hacer;
const m1 = precio('still', [3]); ok(H.ctx.creadorModeloFalta_('gemini-nano-banana-3').otro_precio && /cambió/.test(si(m1).error), 'Si el modelo aprobado ya no existe, ese sí no sirve para otro');
ok(precio('still', [4]).precio === 'US$0,13' && g1.modelo === 'gemini-nano-banana-3', 'El precio siguiente ya sale con el modelo nuevo'); H.cache = {};
const guardada = H.disco[arch], cambia = f => { const x = JSON.parse(guardada); f(x); H.disco[arch] = JSON.stringify(x); return precio('still', [3]); };
ok(cambia(x => { delete x.paneles[2].figuras[0].personaje; }).falta.join() === 'Di quién sale en el panel 3.', 'Una persona sin nombre pide quién es');
ok([h => { h.hoja.version++; }, h => { h.hoja.firma = 'otra1'; }, h => { h.nombre = 'Otro'; }].every(f => { const r = cambia(x => f(x.personajes[0])); return !r.sello && /La hoja de Tilo cambió/.test(r.falta[0]); }), 'Nombre, firma y versión tienen que ser los de la hoja guardada');
H.disco[arch] = guardada; const tr = L.traerHoja({ id: ID, paneles: [] }, H.pedir('creadorHojas').hojas.filter(h => h.personaje.nombre === 'Tilo')[0]).escena.personajes[0];
ok(cambia(x => { x.personajes[0] = { id: 'tilo', nombre: tr.nombre, ref: true, hoja: tr.hoja }; }).sello, 'Y al traerla de «Mis personajes» vuelve a servir'); H.disco[arch] = guardada;

// 6. Otras puertas
ok([precio('still', [1], 'equipo'), si(t6, {}, 'equipo')].every(r => /solo para el administrador principal/.test(r.error)), 'Solo el administrador principal ve precios y dice que sí');
H.roto = true; ok(!precio('still', [1]).ok, 'Si el Drive no se puede leer, no hay precio'); H.roto = false;
e.fase = 'storyboard'; guardar(); ok(/Movie still/.test(precio('still', [4]).falta[0]), 'En Storyboard pide pasar primero a Movie still');
ok(H.fuera.length === 0, 'Ningún camino llamó a un generador, a Claude ni a la red');
const gs = fs.readFileSync(path.join(RAIZ, 'apps-script/creadorprecio.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), html = fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8');
ok(!/generarImagen_\(|generarVideo_\(|uf_\(|UrlFetchApp/.test(gs), 'El archivo del precio no sabe generar: encenderlo es otro PR, con el sí de Juan');
ok(/"Sí, hazlo · " \+ r\.precio/.test(html) && (html.match(/"creadorSi"/g) || []).length === 1, 'En la página, el único sí es el botón que dice el precio');

if (mal) { console.log('\nEl precio y el sí: ' + mal + ' fallaron. Arregla apps-script/creadorprecio.js.'); process.exit(1); }
console.log('\nEl precio y el sí: todo bien.');
