#!/usr/bin/env node
/* El tablero de Movie stills y Ver corrido (T3 de specs/2026-12-31-creador-hojas-animacion; H3, H5, R-03).
   Corre js/creador-corrido.js y js/creador-lapiz.js sin red:
   - los paneles pasan en orden con sus segundos exactos, y el paso (corte, encadenado, barrido, a negro) ocurre donde toca;
   - la cámara se mueve hacia donde dice el panel y nunca enseña un borde;
   - verla corrida no llama a nadie: es gratis;
   - un still se rehace solo si cambió su panel o la hoja de alguien que sale en él, y Claude no puede decir que está hecho.
   Decisión 264 (docs/decisiones/264-la-hoja-que-manda.md). */
'use strict';
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const C = require(path.join(RAIZ, 'js/creador-corrido.js')), L = require(path.join(RAIZ, 'js/creador-lapiz.js'));
let mal = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { mal++; console.log('::error::✗ ' + m); } };

// 1. El tiempo
const ps = [{ seg: 4, transicion: { tipo: 'encadenado' } }, { seg: 5, transicion: { tipo: 'corte' } }, { seg: 3, transicion: { tipo: 'fundido_negro' } }, { seg: 6, transicion: { tipo: 'encadenado' } }];
const en = t => C.momento(ps, t);
ok(C.total(ps) === 18 && [0, 3.99, 4, 8.99, 9, 12, 17.9].map(t => en(t).i).join() === '0,0,1,1,2,3,3', 'Cada panel dura sus segundos y pasan en orden');
ok(en(18).fin && en(18).u === 1 && en(99).i === 3 && en(-5).i === 0 && C.momento([], 1) === null, 'Al final se queda en el último cuadro; fuera de rango o sin paneles no se cae');
ok(en(3).v === 0 && en(3.6).v > 0.4 && en(3.6).v < 0.6 && en(8.9).v === 0 && en(17.9).v === 0, 'El encadenado mezcla al final del panel; el corte no, y el último no pasa a nada');
ok(en(11).negro === 0 && en(11.99).negro > 0.9 && en(12.01).negro > 0.9 && en(12.6).negro === 0 && en(11.99).v === 0, 'A negro: se apaga al salir y se abre al entrar');
let salto = 0; for (let t = 0; t < 18; t += 0.02) { const a = en(t), b = en(t + 0.02); if (Math.abs(a.negro - b.negro) > 0.1 || (a.i === b.i && Math.abs(a.v - b.v) > 0.1)) salto++; }
ok(!salto, 'Ningún paso da un salto');
ok(C.momento([{ seg: 0.4, transicion: { tipo: 'encadenado' } }, { seg: 1 }], 0.1).v === 0, 'Un panel muy corto no se pasa entero mezclándose');

// 2. La cámara
const cam = (mov, dir, u) => C.camara({ camara: { mov, dir } }, u);
let borde = 0; L.ESQUEMA.mov.forEach(m => L.ESQUEMA.dir.forEach(d => { for (let u = 0; u <= 1.0001; u += 0.05) { const c = cam(m, d, u), max = (c.s - 1) * 50 + 1e-9; if (c.s < 1 || Math.abs(c.x) > max || Math.abs(c.y) > max) borde++; } }));
ok(!borde, 'Con cualquier movimiento y hacia cualquier lado, el dibujo siempre cubre el cuadro');
ok(cam('zoom_in', '', 1).s > cam('zoom_in', '', 0).s && cam('zoom_out', '', 1).s < cam('zoom_out', '', 0).s && cam('fija', '', 0.5).s === 1, 'Se acerca, se aleja o se queda quieta');
ok(cam('paneo', 'der', 1).x < cam('paneo', 'der', 0).x && cam('paneo', 'izq', 1).x > cam('paneo', 'izq', 0).x && cam('tilt', 'arriba', 1).y > cam('tilt', 'arriba', 0).y && cam('tilt', 'abajo', 1).y < cam('tilt', 'abajo', 0).y, 'La cámara va hacia donde dice el panel');

// 3. Rehacer solo los viejos
const pj = (id, v) => { const p = L.normPersonaje({ id, nombre: id }); p.hoja = { id: 'ho' + id + '0000', version: v, firma: L.firmaHoja(p) }; return p; };
const e = L.normalizar({ id: 'esprueba01', fase: 'still', personajes: [{ id: 'tilo' }, { id: 'luna' }], paneles: [['tilo'], ['luna'], ['tilo', 'luna'], []].map(g => ({ seg: 5, nota: 'x', figuras: g.map(q => ({ tipo: 'persona', personaje: q })) })) });
e.personajes = [pj('tilo', 1), pj('luna', 1)];
ok(L.stillsPorHacer(e).join() === '1,2,3,4' && e.paneles.every(p => L.estadoStill(p, e) === 'lapiz'), 'Sin stills hechos, todos están a lápiz');
const hacer = () => e.paneles.forEach((p, i) => { p.still.hecho = { id: 'stprueba0' + i, firma: L.firmaStill(p), hojas: Object.fromEntries(L.salenEn(p, e).map(x => [x.hoja.id, x.hoja.version])) }; });
hacer(); ok(L.stillsPorHacer(e).length === 0, 'Recién hechos, ninguno se rehace');
ok(L.stillsPorHacer(L.normalizar(JSON.parse(JSON.stringify(e)))).length === 0, 'Guardar y abrir no los vuelve viejos');
e.personajes[0] = pj('tilo', 2);
ok(e.paneles.map(p => L.estadoStill(p, e)).join() === 'hoja,hecho,hoja,hecho', 'Si cambia la hoja de Tilo, solo los stills donde sale quedan con la hoja anterior');
hacer(); e.paneles[1].seg = 7; e.paneles[1].notas = [{ texto: 'corre' }]; ok(L.stillsPorHacer(e).length === 0, 'Cambiar los segundos o una nota no rehace el still');
const luz = L.aplicarFicha(e, 2, { iluminacion: 'de noche' }).escena; ok(L.stillsPorHacer(luz).join() === '2' && L.estadoStill(luz.paneles[1], luz) === 'cambio', 'Cambiar la ficha de uno lo marca solo a él');
const falso = { id: 'stfalso0001', firma: L.firmaStill(e.paneles[0]), hojas: {} };
const cb = L.aplicarCambios(e, { paneles: [{ n: 1, seg: 5, nota: 'otra', figuras: [], still: { hecho: falso } }, { n: 9, seg: 5, nota: 'nuevo', figuras: [], still: { hecho: falso } }] }).escena;
ok(cb.paneles[0].still.hecho.id === 'stprueba00' && !(cb.paneles[4].still || {}).hecho, 'Claude no puede decir que un still ya está hecho');

// El aviso del salto (T4, R-08): sale de los datos del panel, sin pagar
const dos = (a, b, tr) => { const P = o => ({ seg: 5, nota: 'x', transicion: { tipo: tr || 'corte' }, fondo: { lugar: 'calle', luz: (o && o.luz) || 'dia' }, figuras: [Object.assign({ tipo: 'persona', personaje: 'tilo', pose: 'camina', giro: 'perfil', mira: 'der' }, o)] }); return L.normalizar({ id: 'essalto0001', personajes: [{ id: 'tilo', nombre: 'Tilo', atuendos: ['diario', 'traje'], atuendo: 'diario' }], paneles: [P(a), P(b)] }); };
const ques = x => L.saltos(x, 1).map(s => s.que).join();
ok(ques(dos({}, {})) === '' && ques(dos({}, { atuendo: 'traje' })) === 'ropa' && ques(dos({}, { mira: 'izq' })) === 'lado' && ques(dos({}, { luz: 'noche' })) === 'luz', 'Avisa si en un corte cambia la ropa, el lado al que va o la luz, y si nada cambia no dice nada');
ok(ques(dos({ pose: 'parado' }, { pose: 'parado', mira: 'izq' })) === '' && ques(dos({}, { atuendo: 'traje', luz: 'noche' }, 'fundido_negro')) === '' && L.saltos(dos({}, {}), 2).length === 0, 'Quien está quieto puede voltear, si pasa por negro no es un salto y el último panel no tiene');
const roto = dos({}, { atuendo: 'traje', mira: 'izq', luz: 'noche' }), primero = JSON.stringify(roto.paneles[0]), tres = L.saltos(roto, 1); tres.forEach(s => L.arreglaSalto(roto, 1, s));
ok(tres.length === 3 && !L.saltos(roto, 1).length && JSON.stringify(roto.paneles[0]) === primero, 'Cada arreglo quita su salto y toca solo el panel que sigue');

// 4. Gratis, y en la página
const zoom = L.normPanel({ encuadre: 'medio', camara: { mov: 'zoom_in', altura: 'baja' }, figuras: [{ tipo: 'persona', personaje: 'tilo' }] }, 0);
ok(/ZOOM IN/.test(L.panel(zoom, e)) && !/ZOOM IN|CÁMARA BAJA/.test(L.panel(zoom, e, { limpio: true })) && L.panel(zoom, e).startsWith(L.panel(zoom, e, { limpio: true }).replace('</svg>', '')), 'El dibujo limpio es el mismo, sin las flechas ni las palabras de cámara');
const js = fs.readFileSync(path.join(RAIZ, 'js/creador-corrido.js'), 'utf8'), html = fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8');
ok(!/fetch|XMLHttpRequest|ALMA_CREADOR|pedir\(|sendBeacon|setInterval/.test(js), 'Ver corrido no llama a nadie: es gratis');
const ver = html.slice(html.indexOf('$("b-ver").onclick'), html.indexOf('$("b-ver").onclick') + 700);
ok(/CreadorCorrido\.abrir\(/.test(ver) && /quieto: QUIETO/.test(ver) && !/pedir\(/.test(ver), 'La página la abre con el mismo dibujo del lápiz y respeta «reducir movimiento»');
ok(['L.estadoStill(', 'L.rotulo(', '"Lleva la hoja anterior"'].every(x => html.includes(x)), 'El tablero marca el still que lleva la hoja anterior');

if (mal) { console.log('\nTablero y ver corrido: ' + mal + ' fallaron. Arregla js/creador-corrido.js (el tiempo y la cámara) o js/creador-lapiz.js (estadoStill).'); process.exit(1); }
console.log('\nTablero y ver corrido: todo bien.');
