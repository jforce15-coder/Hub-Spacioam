#!/usr/bin/env node
/* Profundidad de escena del Modo creador (Juan, 30-dic-2026; registro pjmya161lb556): corre js/creador-luz.js y la parte de
   js/creador-lapiz.js que le da las capas. Juan eligió la C · Luz viva y pidió que también suba y baje, y ajustes para oscurecer
   solo el fondo, aclarar solo el frente, luces de estudio, de cine y niebla atrás o adelante. El 31-dic-2026 pidió que la luz
   viva sea la de toda la escena y se combine con todo. Sin red ni datos reales.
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
ok(n.luz === 'natural' && n.viva === 'media' && n.sujeto === null && n.fondo === 'oscuro' && n.frente === 'normal' && n.tono === 'fria' && n.x === 1 && n.z === 0 && n.alto === 0.4, 'normLuz deja cada ajuste en su lista y cada número en su rango');
ok(LZ.esOriginal({ luz: 'original' }) && !LZ.esOriginal({ luz: 'original', fondo: 'niebla' }), 'Original sin ajustes es «sin cambios»; con niebla ya no');

const vieja = LZ.normLuz({ luz: 'viva', x: 0.5 }), cineViejo = LZ.normLuz({ luz: 'cine' });
ok(vieja.viva === 'media' && vieja.luz === 'natural' && vieja.x === 0.5 && cineViejo.viva === 'apagada' && cineViejo.luz === 'cine', 'Lo guardado antes se lee como lo que era: «viva» es la luz prendida y «cine», cine sin luz viva');

// 2. La frase de la ficha dice lo que se ve (y la altura, que Juan pidió)
ok(LZ.describir({ luz: 'original' }) === '', 'Original no escribe nada en la ficha');
ok(/alta, desde arriba/.test(LZ.describir({ luz: 'viva', alto: 0.9 })) && /baja, casi al piso/.test(LZ.describir({ luz: 'viva', alto: 0.1 })), 'La luz viva dice si va alta o baja');
ok(/desde la derecha/.test(LZ.describir({ x: 0.8 })) && /las sombras caen a la izquierda/.test(LZ.describir({ x: 0.8, z: 0.4 })), 'La luz viva dice de qué lado viene y hacia dónde caen las sombras');
ok(/detrás de los personajes \(contraluz\)/.test(LZ.describir({ z: 0.6, sujeto: 0.3 })) && /por delante de los personajes/.test(LZ.describir({ z: 0.6, sujeto: 0.9 })), 'Delante o a contraluz se dice según dónde está el personaje, no la cámara');
const junta = LZ.describir({ viva: 'fuerte', luz: 'cine', fondo: 'niebla', tono: 'fria', x: -0.6 });
ok(/fría fuerte/.test(junta) && /desde la izquierda/.test(junta) && /ilumina toda la escena/.test(junta) && /look de cine/.test(junta) && /niebla en el fondo/.test(junta) && junta.length <= 400, 'La luz viva se combina: dice su lado, el estilo y la niebla en una sola frase que cabe en la ficha');
ok(/de la izquierda, a contraluz y desde arriba/.test(LZ.corta({ x: -0.5, z: 0.8, sujeto: 0.3, alto: 0.9 })) && /sin cambios/.test(LZ.corta({ luz: 'original' })), 'Mientras se arrastra, una línea corta dice de dónde viene');
let larga = 0; LZ.AJUSTES.viva.forEach(v => LZ.AJUSTES.luz.forEach(e => LZ.AJUSTES.fondo.forEach(f => LZ.AJUSTES.frente.forEach(g => LZ.AJUSTES.tono.forEach(t => [0, 0.5, 1].forEach(a => [0.1, 0.9].forEach(z => { larga = Math.max(larga, LZ.describir({ viva: v, luz: e, fondo: f, frente: g, tono: t, alto: a, z: z, x: -0.9, sujeto: 0.5 }).length); })))))));
ok(larga <= 400, 'Ninguna combinación se corta en la ficha (la más larga: ' + larga + ' de 400)');
ok(LZ.esSuya(junta, { viva: 'fuerte', luz: 'cine', fondo: 'niebla', tono: 'fria', x: -0.6 }) && !LZ.esSuya('la luz de la vela', { luz: 'cine' }), 'Volver al original solo borra la frase que escribió la luz, nunca lo que dictó la persona');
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

const conBrazo = new Uint8ClampedArray(W * H * 4); [[70, 40], [88, 25]].forEach(q => { conBrazo[at(q[0], q[1]) * 4 + 3] = 255; });
const Mb = LZ.mapa(capas, W, H, conBrazo);
ok(Mb.d[at(88, 25)] === Mb.d[at(70, 40)] && Mb.d[at(90, 25)] > Mb.d[at(88, 25)], 'Un brazo en alto que sale de la caja lleva la distancia de su figura (no se alumbra como fondo)');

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

// 4b. Es la luz de TODA la escena y se combina con cada estilo (Juan, 31-dic-2026)
const der = o => LZ.iluminar(base, M, Object.assign({ viva: 'media', x: 0.9, z: 0.3, alto: 0.5 }, o)), izqd = o => LZ.iluminar(base, M, Object.assign({ viva: 'media', x: -0.9, z: 0.3, alto: 0.5 }, o));
LZ.AJUSTES.luz.forEach(e => {
  const a = izqd({ luz: e }), b = der({ luz: e });
  const gira = (i, d) => lum(a, i) > lum(b, i) && lum(b, d) > lum(a, d);
  ok(gira(at(12, 84), at(148, 84)) && gira(at(12, 20), at(148, 20)) && gira(at(63, 55), at(77, 55)), e + ': al pasar la luz de lado cambian el piso, el fondo y el lado alumbrado del personaje');
  ok(lum(a, at(12, 84)) !== lum(LZ.iluminar(base, M, { viva: 'apagada', luz: e }), at(12, 84)), e + ': con la luz viva prendida no se ve igual que sin ella');
});
const pareja = izqd({}); let minimo = 999; for (let i = 0; i < W * H; i++) minimo = Math.min(minimo, lum(pareja, i));
ok(minimo > 170, 'La luz alumbra toda la escena: ningún rincón queda en negro (mínimo ' + minimo + ' de 600)');
const medio = LZ.iluminar(base, M, { viva: 'media', x: -0.8, z: 0.05, alto: 0.6 }), sinFig = LZ.iluminar(base, LZ.mapa({ hz: 40, figuras: [] }, W, H), { viva: 'media', x: -0.8, z: 0.05, alto: 0.6 });
let der0 = 0, izq0 = 0; for (let y = 50; y < 90; y++) for (let x = 0; x < W; x++) { const i = at(x, y); if (M.de[i] < 0 && lum(sinFig, i) - lum(medio, i) > 40) { if (x > 70) der0++; else izq0++; } }
ok(der0 > 20 && der0 > izq0 * 5, 'La sombra del personaje cae en el piso al lado contrario de la luz (' + der0 + ' puntos a la derecha, ' + izq0 + ' a la izquierda)');
const con = v => { const o = LZ.iluminar(base, M, { viva: v, x: -0.9, z: 0.2, alto: 0.5, tono: 'neutra' }); return lum(o, at(63, 50)) - lum(o, at(78, 50)); };
ok(con('suave') < con('media') && con('media') < con('fuerte'), 'Suave, Media y Fuerte marcan cada vez más el lado de la luz');
const vo = LZ.iluminar(base, M, { viva: 'media', fondo: 'oscuro', x: -0.5 }), vn = LZ.iluminar(base, M, { viva: 'media', x: -0.5 });
ok(lum(vo, lejos) < lum(vn, lejos) * 0.7 && lum(vo, cerca) === lum(vn, cerca), 'Con la luz viva prendida, oscurecer el fondo sigue tocando solo el fondo');

const quemada = LZ.iluminar(new Uint8ClampedArray(W * H * 4).fill(255), M, { viva: 'fuerte', luz: 'cine', tono: 'calida', x: 0.6, z: 0.3, alto: 0.8 });
let torcida = 0; for (let i = 0; i < W * H; i++) if (quemada[i * 4 + 2] > quemada[i * 4] + 60 && M.t[i] < 0.5 && M.de[i] < 0 && lum(quemada, i) > 420) torcida++;
ok(torcida === 0, 'Cine con luz fuerte no deja manchas de otro color donde se quema');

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
ok(e2.paneles[0].still.luz && e2.paneles[0].still.luz.viva === 'apagada' && e2.paneles[0].still.luz.luz === 'cine' && e2.paneles[0].still.luz.alto === 1, 'El still guarda la luz normalizada');
ok(!('luz' in L.normalizar({ paneles: [{ seg: 5, nota: 'x', still: {} }] }).paneles[0].still), 'Sin luz, el still no inventa una');

// 8. La página: la pieza carga antes que el lápiz y la ficha abre la Profundidad
const html = fs.readFileSync(path.join(RAIZ, 'alma/creador.html'), 'utf8');
const iLuz = html.indexOf('js/creador-luz.js'), iLap = html.indexOf('js/creador-lapiz.js');
ok(iLuz > 0 && iLuz < iLap, 'creador.html carga creador-luz.js antes que creador-lapiz.js');
ok(/id="luzv"/.test(html) && /abrirLuz\(p\)/.test(html) && /id="luz-riel"[^>]*role="slider"/.test(html), 'La ficha abre la Profundidad de escena, con su riel de altura');
ok(/p\.still\.iluminacion = LUZ\.describir\(l\)/.test(html), 'Con Listo, la frase va a la iluminación de la ficha (de ahí sale el prompt del movie still)');

ok(/\["viva", "luz", "fondo", "frente", "tono"\]/.test(html) && !/=== "viva"/.test(html), 'La página da la luz viva y el estilo por separado: ya no hay que escoger entre uno y otro');

if (mal) { console.log('\nProfundidad de escena: ' + mal + ' fallaron. Arregla js/creador-luz.js o su parte en creador-lapiz.js / creador.html.'); process.exit(1); }
console.log('\nProfundidad de escena: todo bien.');
