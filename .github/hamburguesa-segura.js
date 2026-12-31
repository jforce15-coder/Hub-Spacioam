/* La hamburguesa segura (31-dic-2026): la receta ofrecía 52 °C, que no deja segura la carne molida, y 1 h a 58 y 60 °C, que
   es poco para una torta de 2,5 cm; los atajos de Ajustes del Joule cambiaban la temperatura y dejaban el tiempo en 1 h. Sin red.
     1. LA TABLA: Recetario.TERM es la única; ningún término por debajo de 56 °C ni con menos minutos que PISO (la fuente de abajo);
     2. TODO LEE DE AHÍ: los chips, el Joule, «elegida» y los atajos; nadie escribe una temperatura ni un tiempo a mano;
     3. AJUSTES DEL JOULE, corrido con un DOM de mentira: cada atajo manda su temperatura Y su tiempo; con la receta no se baja de lo
        seguro aunque el Joule diga lo de antes (52 °C, 1 h), y la congelada conserva su hora de más;
     4. LA COCCIÓN QUE YA IBA A 52 °C dice cómo terminarla; lo guardado en 52 no vuelve ni se le cuenta a Alma;
     5. EL AVISO: niños, embarazadas, mayores o defensas bajas, 71 °C en el centro, con sus fuentes en «Qué es».
   Decisión 261 (docs/decisiones/261-carne-molida-segura.md)
   node .github/hamburguesa-segura.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let fallo = 0; const ok = (c, m, hacer) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (hacer ? ' → ' + hacer : '')); fallo = 1; } };
/* Minutos mínimos por temperatura para 25 mm, desde 5 °C, con el agua ya caliente. Baldwin, Sous Vide, Tabla 5.1
   (https://douglasbaldwin.com/sous-vide.html). No se cambia para que pase una receta: se cambia la receta. */
const PISO = { 56: 135, 57: 120, 58: 105, 59: 90, 60: 90 }, BAJA = 56, CONGELADA = 60;
const QUE = 'usa los minutos de la Tabla 5.1 de Baldwin, fila de 25 mm (PISO en este archivo; si el término es nuevo, agrega ahí su fila de la fuente); ante la duda, el más largo';
const JS = leer('js/alma-recetario.js'), PAG = leer('alma/cocina.html'), GLO = leer('docs/GLOSARIO.md'), AC = leer('js/alma-cocina.js');
const sinCom = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');

/* 1 · La tabla. La misma regla se prueba con tablas malas: si dejara pasar una, este check no sirve. */
const malos = T => T.filter(t => !(t.c >= BAJA) || PISO[t.c] == null || !(t.min >= PISO[t.c])).map(t => t.c + ' °C · ' + t.min + ' min');
const w = { document: {} }; vm.createContext(w); w.window = w; vm.runInContext(JS, w);
const R = w.Recetario;
ok(R.TERM.length && !malos(R.TERM).length, '1 · ningún término ni tiempo por debajo de lo seguro' + (malos(R.TERM).length ? ': ' + malos(R.TERM).join(', ') : ''), QUE);
ok(malos([{ c: 52, min: 600 }]).length && malos([{ c: 58, min: 60 }]).length && malos([{ c: 56, min: 120 }]).length && malos([{ c: 57.5, min: 200 }]).length && malos([{ c: 58 }]).length, '1 · y la regla sí detiene 52 °C, 1 h a 58 °C, 2 h a 56 °C, un término fuera de la tabla y uno sin tiempo');
ok(R.CONGELADA >= CONGELADA, '1 · congelada suma al menos 1 h', 'la fuente no trae tiempos desde congelada: no bajes de 60');
let bien = true;
for (let t = 20; t <= 99; t += 0.5) { const m = R.minimoDe(t), abajo = R.TERM.filter(x => x.c <= t).pop(); if (abajo ? m !== abajo.min : m !== null) bien = false; }
ok(bien && R.minimoDe(BAJA - 0.5) === null && R.minimoDe(56, true) === R.minimoDe(56) + R.CONGELADA, '1 · minimoDe: nada por debajo de 56 °C, y entre dos términos vale el tiempo del más bajo');

/* 2 · Todo lee de la tabla */
const cod = sinCom(JS), pag = sinCom(PAG);
ok(!/horas\(\)/.test(cod) && (cod.match(/minutos: minutos\(\)/g) || []).length === 2 && (cod.match(/J\.total = minutos\(\)/g) || []).length === 3, '2 · el Joule recibe minutos() (la tabla), nunca un tiempo escrito a mano');
ok(R.elegida().minutos === R.minimoDe(R.elegida().temp), '2 · la receta elegida lleva a Ajustes su tiempo de la tabla (' + R.elegida().temp + ' °C · ' + R.elegida().minutos + ' min)');
ok(!/data-t="\d/.test(pag) && /RT\.TERM\.forEach/.test(pag), '2 · los atajos de Ajustes del Joule se pintan con Recetario.TERM', 'no escribas temperaturas en el HTML');
ok(!/termino_52|c: 52\b|52 °C/.test(cod + pag), '2 · 52 °C no está en la receta, los atajos ni los clips');
const filaT = (GLO.match(/^\| \*\*Término\*\* \|.*$/m) || [''])[0], hm = m => Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '');
ok(filaT && R.TERM.every(t => filaT.indexOf(t.c + ' °C') >= 0 && filaT.indexOf(hm(t.min)) >= 0), '2 · el glosario («Término») dice los mismos términos y tiempos');

/* 3 y 4 · Ajustes del Joule corrido */
const guion = [...PAG.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => /window\.AlmaJoule = \{/.test(s))[0] || '';
function ajustes() {
  const els = {}, env = [], o = { pregunta: [], dice: true };
  const nodo = id => ({ id, hidden: false, textContent: '', className: '', dataset: {}, children: [], disabled: false, attrs: {}, innerHTML: '', firstChild: { textContent: '' },
    classList: { toggle() {} }, setAttribute(k, v) { this.attrs[k] = v; }, appendChild(x) { this.children.push(x); return x; }, addEventListener() {}, focus() {} });
  const doc = { hidden: false, activeElement: null, createTextNode: t => ({ textContent: t }), createElement: () => nodo(), getElementById: id => els[id] || (els[id] = nodo(id)) };
  const win = { Recetario: R, webkit: { messageHandlers: { alma: { postMessage: m => env.push(JSON.parse(JSON.stringify(m))) } } }, addEventListener() {} };
  R.joule = () => {};
  const c = { window: win, Recetario: R, document: doc, webkit: win.webkit, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 0, location: { href: '' }, confirm: t => { o.pregunta.push(t); return o.dice; }, Number, String, Math, JSON };
  vm.createContext(c); vm.runInContext(guion, c, { filename: 'cocina.html (Ajustes del Joule)' });
  return Object.assign(o, { el: doc.getElementById, env, A: win.AlmaJoule, J: win.AjustesJoule, iniciar() { env.length = 0; doc.getElementById('k-iniciar').onclick(); return env.filter(m => m.que === 'iniciar')[0]; } });
}
const EST = x => Object.assign({ tipo: 'estado', listo: true, activo: false }, x);
let a = ajustes(); a.A.evento(EST({}));
const ats = a.el('k-atajos').children;
ok(ats.length === R.TERM.length, '3 · hay un atajo por término');
ok(R.TERM.every((t, i) => { ats[i].onclick(); const m = a.iniciar(); return m && m.temp_c === t.c && m.minutos === t.min; }), '3 · cada atajo manda su temperatura y su tiempo', 'el atajo pone las dos cosas: ponerTemp y ponerTiempo');
a.el('k-tmenos').onclick(); a.dice = false; a.pregunta.length = 0;
ok(!a.iniciar() && a.pregunta.length === 1 && / mal$/.test(a.el('k-segura').className), '3 · con un atajo y menos tiempo, avisa en rojo y pregunta antes de iniciar');
a = ajustes(); a.J.receta({ nombre: R.RECETA.nombre, temp: 56, minutos: 135 }); a.A.evento(EST({ objetivo: 52, minutos: 60 }));
let m = a.iniciar(); ok(m && m.temp_c === 56 && m.minutos === 135, '3 · con la receta, lo que el Joule tenía de antes (52 °C, 1 h) no la baja');
for (let i = 0; i < 20; i++) { a.el('k-menos').onclick(); a.el('k-tmenos').onclick(); } m = a.iniciar();
ok(m && m.temp_c === 56 && m.minutos === 135 && a.el('k-menos').disabled && a.el('k-tmenos').disabled, '3 · con la receta, los botones de menos paran en lo seguro');
a = ajustes(); a.J.receta({ nombre: R.RECETA.nombre, temp: 60, minutos: 150, congelada: true }); a.A.evento(EST({})); a.el('k-menos').onclick(); m = a.iniciar();
ok(m && m.temp_c === 59.5 && m.minutos === R.minimoDe(58, true), '3 · congelada y medio grado menos: sube al tiempo del término de abajo, con su hora de más');
a = ajustes(); a.A.evento(EST({ objetivo: 50, minutos: 45 })); m = a.iniciar();
ok(m && m.temp_c === 50 && m.minutos === 45 && !a.pregunta.length, '3 · una cocción libre (un pescado) sigue como siempre');
a = ajustes(); a.A.evento(EST({ activo: true, temporizador: true, objetivo: 52, minutos: 120, coccion: { activa: true, fase: 'cocinando', receta: R.RECETA.nombre, objetivo: 52, minutos: 120 } }));
ok(/Menos de 56 °C es poco.*sartén hasta 71 °C en el centro/.test(a.el('k-segura').textContent), '4 · la hamburguesa que ya iba a 52 °C dice cómo terminarla (Ajustes del Joule)');
ok(/poca\(\) \?/.test(cod) && /Termínala en la sartén hasta 71 °C en el centro/.test(cod), '4 · y también el Recetario');
const w2 = { localStorage: { getItem: () => JSON.stringify({ pagina: 'recetario', pant: 4, term: 52, termino: 'Muy jugosa', receta: 'Hamburguesa sous vide', t: Date.now() }), setItem() {} }, addEventListener() {}, location: { pathname: '/alma/inicio.html', hash: '' }, document: { addEventListener() {} } };
w2.window = w2; vm.createContext(w2); vm.runInContext(AC, w2); const g = w2.AlmaCocina.donde(null);
ok(g && w2.AlmaCocina.paraInicio(g, null).indexOf('52') < 0, '4 · un 52 °C guardado de antes no se le cuenta a Alma');
ok(/TERM\.some\(function \(x\) \{ return x\.c === op\.term; \}\)/.test(cod), '4 · y al volver no se elige: queda la favorita');

/* 5 · El aviso */
ok(/Niños, embarazadas, mayores o defensas bajas: 71 °C en el centro/.test(R.RIESGO) && /RIESGO \+ ' <button type="button" data-acc="quees">/.test(cod) && /RT\.RIESGO/.test(pag), '5 · la pantalla del término y Ajustes del Joule dicen 71 °C en el centro para quien se cuida más');
ok(['douglasbaldwin.com/sous-vide.html', 'cdc.gov/restaurant-food-safety', 'cdc.gov/food-safety/risk-factors'].every(u => cod.indexOf(u) >= 0), '5 · «Qué es» lleva sus fuentes');
if (fallo) process.exit(1);
console.log('Hamburguesa segura OK');
