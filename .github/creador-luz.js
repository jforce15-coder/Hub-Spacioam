#!/usr/bin/env node
/* Profundidad de escena del Modo creador (Juan, 30-dic-2026; registro pjmya161lb556): corre js/creador-luz.js y la parte de
   js/creador-lapiz.js que le da las capas. Juan eligió la C · Luz viva y pidió que también suba y baje, y ajustes para oscurecer
   solo el fondo, aclarar solo el frente, luces de estudio, de cine y niebla atrás o adelante. Sin red ni datos reales.
   Decisión 255 (docs/decisiones/255-profundidad-de-escena.md). */
'use strict';
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const LZ = require(path.join(RAIZ, 'js/creador-luz.js'));
const L = require(path.join(RAIZ, 'js/creador-lapiz.js'));
let mal = 0;
function ok(c, t) { if (c) console.log('✓ ' + t); else { mal++; console.log('✗ ' + t); } }

// 1. La luz de un panel se normaliza: lo raro vuelve a lo de fábrica y los números quedan en su rango
const n = LZ.normLuz({ luz: 'disco', fondo: 'oscuro', frente: 'x', tono: 'fria', x: 9, z: -3, alto: 'hola' });
ok(n.luz === 'viva' && n.fondo === 'oscuro' && n.frente === 'normal' && n.tono === 'fria' && n.x === 1 && n.z === 0 && n.alto === 0.4, 'normLuz deja cada ajuste en su lista y cada número en su rango');
ok(LZ.esOriginal({ luz: 'original' }) && !LZ.esOriginal({ luz: 'original', fondo: 'niebla' }), 'Original sin ajustes es «sin cambios»; con niebla ya no');

// 2. La frase de la ficha dice lo que se ve (y la altura, que Juan pidió)
ok(LZ.describir({ luz: 'original' }) === '', 'Original no escribe nada en la ficha');
ok(/alta, desde arriba/.test(LZ.describir({ luz: 'viva', alto: 0.9 })) && /baja, casi al piso/.test(LZ.describir({ luz: 'viva', alto: 0.1 })), 'La luz viva dice si va alta o baja');
ok(/a la derecha/.test(LZ.describir({ luz: 'viva', x: 0.8 })) && /al fondo/.test(LZ.describir({ luz: 'viva', z: 0.9 })), 'La luz viva dice de qué lado y a qué distancia');
const todo = LZ.describir({ luz: 'original', fondo: 'oscuro', frente: 'niebla' });
ok(/fondo oscurecido/i.test(todo) && /niebla baja al frente/.test(todo) && !/estudio|cine|penumbra/.test(todo), 'Solo oscurecer el fondo y niebla al frente: dice eso y nada más');
ok(/estudio/.test(LZ.describir({ luz: 'estudio' })) && /cine/.test(LZ.describir({ luz: 'cine', fondo: 'niebla' })) && /niebla en el fondo/.test(LZ.describir({ luz: 'cine', fondo: 'niebla' })), 'Estudio, cine y niebla al fondo se nombran');

// 3. El mapa de distancia: el piso se aleja hacia el horizonte, arriba es lejos y la figura queda donde está su pie
const W = 160, H = 90;
const capas = { hz: 40, figuras: [{ x0: 60, x1: 80, y0: 20, y1: 80, pie: 80 }] };
const M = LZ.mapa(capas, W, H);
const at = (x, y) => y * W + x;
ok(M.d[at(10, 85)] < M.d[at(10, 60)] && M.d[at(10, 60)] < M.d[at(10, 45)], 'El piso se aleja hacia el horizonte');
ok(M.d[at(10, 10)] >= 59 && M.t[at(10, 10)] > 0.99, 'Arriba del horizonte es el fondo');
ok(Math.abs(M.d[at(70, 35)] - M.d[at(70, 79)]) < 0.01 && M.d[at(70, 35)] < M.d[at(10, 35)], 'La figura tiene la distancia de su pie, delante de lo de atrás');
const vacia = new Uint8ClampedArray(W * H * 4);
const M0 = LZ.mapa(capas, W, H, vacia);
ok(M0.d[at(70, 35)] === M.d[at(10, 35)], 'Fuera del dibujo de la figura (máscara vacía) queda la distancia de lo de atrás: sin rectángulos de luz');

// 4. La cuenta de la luz: cada ajuste toca solo su zona
const base = new Uint8ClampedArray(W * H * 4).fill(200);
const lum = (o, i) => o[i * 4] + o[i * 4 + 1] + o[i * 4 + 2];
const lejos = at(10, 42), cerca = at(10, 88);
const orig = LZ.iluminar(base, M, { luz: 'original' });
const osc = LZ.iluminar(base, M, { luz: 'original', fondo: 'oscuro' });
ok(lum(orig, lejos) === 600 && lum(orig, cerca) === 600, 'Original deja la imagen igual');
ok(lum(osc, lejos) < 400 && lum(osc, cerca) === 600, 'Oscurecer el fondo oscurece solo el fondo');
const cla = LZ.iluminar(base, M, { luz: 'original', frente: 'claro' });
ok(lum(cla, cerca) > 660 && lum(cla, lejos) === 600, 'Aclarar el frente aclara solo el frente');
const nie = LZ.iluminar(new Uint8ClampedArray(W * H * 4).fill(30), M, { luz: 'original', fondo: 'niebla' });
ok(lum(nie, lejos) > 400 && lum(nie, cerca) === 90, 'La niebla al fondo borra la distancia y no toca lo cercano');
const nf = LZ.iluminar(new Uint8ClampedArray(W * H * 4).fill(30), M, { luz: 'original', frente: 'niebla' });
ok(lum(nf, cerca) > 200 && lum(nf, lejos) === 90, 'La niebla al frente va abajo, entre la cámara y la escena');
const cabeza = at(70, 24), pies = at(70, 79);
const alta = LZ.iluminar(base, M, { luz: 'viva', x: 0.1, z: 0.25, alto: 1 }), baja = LZ.iluminar(base, M, { luz: 'viva', x: 0.1, z: 0.25, alto: 0 });
ok(lum(alta, cabeza) > lum(baja, cabeza) && lum(baja, pies) > lum(alta, pies), 'Subir la luz alumbra más la cabeza y bajarla, los pies (se mueve en vertical)');
const izq = LZ.iluminar(base, M, { luz: 'viva', x: -0.9, z: 0.1, alto: 0.3 });
ok(lum(izq, at(15, 85)) > lum(izq, at(145, 85)), 'La luz viva a la izquierda alumbra la izquierda');

// 5. El dedo y la luz: lo que se toca en el piso es donde queda
const l2 = LZ.desdePantalla({ luz: 'viva', alto: 0.7 }, 0.3, 0.8, 0.45, 16 / 9), p2 = LZ.enPantalla(l2, 0.45, 16 / 9);
ok(Math.abs(p2.pu - 0.3) < 0.02 && Math.abs(p2.pv - 0.8) < 0.03 && l2.alto === 0.7, 'Arrastrar por el piso la lleva bajo el dedo y no cambia su altura');
ok(p2.v < p2.pv, 'La luz se ve arriba de su punto en el piso');

// 6. El lápiz da las capas sin cambiar el dibujo
const esc = L.normalizar({ personajes: [{ id: 'papa', nombre: 'Papá' }], paneles: [{ seg: 5, nota: 'llega', encuadre: 'conjunto', camara: {}, fondo: { lugar: 'calle', horizonte: 0.5 }, figuras: [{ tipo: 'persona', personaje: 'papa', x: 0.4 }, { tipo: 'maleta', x: 0.6 }, { tipo: 'perro', x: 0.8, y: 0.7 }], fuente: { tipo: 'lapiz' } }] });
const p = esc.paneles[0], antes = L.panel(p, esc), cp = L.capas(p, esc), despues = L.panel(p, esc);
ok(antes === despues, 'Pedir las capas no cambia el panel (mismo JSON, mismo SVG)');
ok(cp.figuras.length === 3 && cp.figuras.every(g => g.x1 > g.x0 && g.y1 > g.y0 && g.pie === g.y1) && cp.hz > 16 && cp.hz < 80, 'Cada figura trae su caja y su pie, y el panel su horizonte');
const solo = L.panel(p, esc, { solo: 'figuras' });
ok(solo.length > 200 && solo.length < antes.length && /<path/.test(solo), 'Las figuras solas salen en su propio SVG, más corto que el panel');

// 7. La luz se guarda con el still del panel y vuelve a editarse
const e2 = L.normalizar({ paneles: [{ seg: 5, nota: 'x', still: { iluminacion: 'noche', luz: { luz: 'cine', fondo: 'niebla', alto: 3 } } }] });
ok(e2.paneles[0].still.luz && e2.paneles[0].still.luz.luz === 'cine' && e2.paneles[0].still.luz.alto === 1, 'El still guarda la luz normalizada');
ok(!('luz' in L.normalizar({ paneles: [{ seg: 5, nota: 'x', still: {} }] }).paneles[0].still), 'Sin luz, el still no inventa una');

// 8. La página: la pieza carga antes que el lápiz y la ficha abre la Profundidad
const html = fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8');
const iLuz = html.indexOf('js/creador-luz.js'), iLap = html.indexOf('js/creador-lapiz.js');
ok(iLuz > 0 && iLuz < iLap, 'creador.html carga creador-luz.js antes que creador-lapiz.js');
ok(/id="luzv"/.test(html) && /abrirLuz\(p\)/.test(html) && /id="luz-riel"[^>]*role="slider"/.test(html), 'La ficha abre la Profundidad de escena, con su riel de altura');
ok(/p\.still\.iluminacion = LUZ\.describir\(l\)/.test(html), 'Con Listo, la frase va a la iluminación de la ficha (de ahí sale el prompt del movie still)');

if (mal) { console.log('\nProfundidad de escena: ' + mal + ' fallaron. Arregla js/creador-luz.js o su parte en creador-lapiz.js / creador.html.'); process.exit(1); }
console.log('\nProfundidad de escena: todo bien.');
