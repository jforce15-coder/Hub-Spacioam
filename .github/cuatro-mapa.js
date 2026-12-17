/* El Mapa del Coordinador (js/alma-cuatro-mapa.js; Decisión 079 (docs/decisiones/079-mapa-del-coordinador.md); Juan, 14-dic-2026 eligió «C · Carril» en pjmxmayhmb134).
   Las reglas sin pantalla, con vistas de ejemplo (nada real):
   1. Las 4 pantallas de cada fila: las partes del plan de ese rol (lista, trabajando, en cola), su ventana de 4 y «Te toca».
   2. Sin plan: lo último que hizo y lo de ahora.
   3. Los destellos: Alma → Coordinador al sumar contexto, Coordinador → fila con una parte nueva o tomada, Buscador →
      Navegador y Navegador → Revisor al terminar una parte; un pedido nuevo no repite los del viejo.
   4. La banda «necesita a Juan» y el destello del Coordinador (piensa, reparte, descansa).
   5. Estático: Los 4 en Safari monta el mapa con la vista grande, arranca el primer turno y el inicio también; sin colores
      escritos en el componente (los de js/alma-cuatro-colores.js).
   node .github/cuatro-mapa.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const SRC = fs.readFileSync(path.join(R, 'js/alma-cuatro-mapa.js'), 'utf8');
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(SRC, ctx, { filename: 'alma-cuatro-mapa.js' });
const M = ctx.window.AlmaCuatroMapa;
ok(M && typeof M.montar === 'function' && M.orden.join() === 'buscador,navegador,revisor', 'el mapa: Buscador (1), Navegador (2) y Revisor (3), en ese orden');

const ag = (rol, o) => Object.assign({ rol, nombre: M.nombre[rol], estado: 'libre', hist: [] }, o || {});
const parte = (id, rol, estado, que, aparato) => ({ id, rol, estado, que: que || 'Parte ' + id, aparato: aparato || '' });
const vista = (agentes, mapa) => ({ agentes, mapa });

/* 1. Con plan */
{
  const v = vista([ag('coordinador', { estado: 'trabajando' }), ag('buscador', { estado: 'trabajando', sitio: 'ejemplo.test', paso: 'Buscando' }), ag('navegador'), ag('revisor')],
    { pedido: 'p1', plan: 'Plan de ejemplo', partes: [parte('a', 'buscador', 'hecha'), parte('b', 'buscador', 'tomada'), parte('c', 'buscador', 'libre'), parte('d', 'navegador', 'libre', 'Comparar', 'ipad')], alma: [] });
  const B = M.pantallas(v, 'buscador');
  ok(B.map(x => x.e).join() === 'listo,trabaja,cola,vacia' && B[1].sitio === 'ejemplo.test', 'Buscador: lista ✓, la que trabaja (con su sitio), en cola y una vacía');
  ok(M.pantallas(v, 'navegador').map(x => x.e + ':' + x.sitio).join() === 'cola:iPad,vacia:,vacia:,vacia:', 'Navegador: su parte en cola, con el aparato');
  ok(M.pantallas(v, 'revisor').every(x => x.e === 'vacia'), 'Revisor sin partes ni historia: 4 pantallas vacías');
  const muchas = vista([ag('buscador', { estado: 'trabajando' })], { pedido: 'p1', plan: 'x', partes: ['1', '2', '3', '4', '5', '6'].map((id, k) => parte(id, 'buscador', k < 4 ? 'hecha' : k === 4 ? 'tomada' : 'libre')), alma: [] });
  ok(M.pantallas(muchas, 'buscador').map(x => x.parte).join() === '3,4,5,6', 'con más de 4 partes: la ventana deja a la vista la que trabaja, con la última lista a su izquierda');
  const pide = vista([ag('navegador', { estado: 'durmiendo', pausa: { aviso: 'Escribe el código que te llegó.' } })], { pedido: 'p1', plan: 'x', partes: [parte('d', 'navegador', 'tomada')], alma: [] });
  ok(M.pantallas(pide, 'navegador')[0].e === 'toca' && M.necesita(pide.agentes[0]) === 'Te toca a ti: Escribe el código que te llegó', '«Te toca a ti»: la pantalla se marca y la banda dice la frase simple');
  ok(M.necesita(ag('navegador', { compra: { que: 'Lámpara de prueba.', sitio: 'tienda.test', monto: 14, moneda: 'USD' } })) === 'Necesita tu sí para pagar: Lámpara de prueba · US$ 14 · en tienda.test', 'el pago dice qué se paga, cuánto y dónde');
  ok(M.necesita(ag('coordinador', { compra: null })) === '', 'sin compra (null) nadie pide pagar');
}
/* 2. Sin plan: su historia */
{
  const v = vista([ag('buscador', { estado: 'trabajando', paso: 'Leyendo la página.', hist: [{ que: 'Tercero', ts: 3 }, { que: 'Segundo', ts: 2 }, { que: 'Primero', ts: 1 }] })], null);
  ok(M.pantallas(v, 'buscador').map(x => x.e + ':' + x.titulo).join() === 'listo:Primero,listo:Segundo,listo:Tercero,trabaja:Leyendo la página', 'sin plan: lo último que hizo (del más viejo al más nuevo) y lo de ahora');
}
/* 3. Los destellos */
{
  const v0 = vista([], { pedido: 'p1', partes: [parte('a', 'buscador', 'tomada'), parte('b', 'navegador', 'libre')], alma: [] });
  const v1 = vista([], { pedido: 'p1', partes: [parte('a', 'buscador', 'hecha'), parte('b', 'navegador', 'tomada'), parte('c', 'revisor', 'libre')], alma: [{ t: 'Alma trajo del correo', ts: 5 }] });
  ok(M.envios(v0, v1).map(e => e.k).join() === 'a-c,b-n,c-navegador,c-revisor', 'Alma → Coordinador; Buscador → Navegador al terminar; Coordinador → Navegador (tomada) y → Revisor (nueva)');
  const v2 = vista([], { pedido: 'p1', partes: [parte('a', 'buscador', 'hecha'), parte('b', 'navegador', 'hecha'), parte('c', 'revisor', 'libre')], alma: [{ t: 'x', ts: 5 }] });
  ok(M.envios(v1, v2).map(e => e.k).join() === 'n-r' && M.envios(v2, v2).length === 0, 'Navegador → Revisor; sin cambios, sin destellos');
  const v3 = vista([], { pedido: 'p2', partes: [parte('a', 'buscador', 'hecha')], alma: [] });
  ok(M.envios(v2, v3).length === 0 && M.envios(v2, vista([], null)).length === 0, 'un pedido nuevo no repite los destellos del viejo; sin mapa, nada');
}
/* 4. El Coordinador */
{
  ok(M.coordDe(vista([], null)).quieto === true, 'sin pedido: el destello descansa');
  ok(M.coordDe(vista([ag('coordinador', { estado: 'trabajando' })], { plan: '', coord: { suyo: true } })).piensa === true, 'sin plan: piensa (brilla rápido)');
  ok(M.coordDe(vista([ag('coordinador', { estado: 'trabajando', paso: 'Plan: algo' })], { plan: 'Plan', coord: { suyo: true } })).t === 'Reparte el trabajo', 'con plan: reparte el trabajo');
  ok(M.necesita(ag('revisor', { pide: { que: 'Borrar 3 fotos.' } })) === 'Necesita tu sí: Borrar 3 fotos' && M.necesita(ag('revisor')) === '', '«Necesita tu sí» cuando pide permiso; nada cuando no');
}
/* 5. Estático */
{
  const L4 = fs.readFileSync(path.join(R, 'alma/los4.html'), 'utf8'), INI = fs.readFileSync(path.join(R, 'alma/inicio.html'), 'utf8');
  ok(/alma-cuatro-mapa\.js\?v=/.test(L4) && /AlmaCuatroMapa\.montar\(/.test(L4) && /id="los4"/.test(L4) && /Volver a Los 4/.test(L4), 'Los 4 en Safari: el mapa es la vista de entrada y la vista grande (las tarjetas con su historia) tiene «Volver a Los 4»');
  ok(/action: "cuatro", arrancar: 1/.test(L4) && /hub\(\{ arrancar: 1 \}\)/.test(INI), 'Los 4 en Safari y el inicio arrancan el primer turno de un pedido recién llegado');
  const css = (SRC.match(/var CSS = \[[\s\S]*?\]\.join/) || [''])[0];
  ok(css && !/#[0-9a-f]{3,8}\b/i.test(css.replace(/var\(--[^)]*\)/g, '')) && !/cuatro-(naranja|verde|azul|amarillo)\s*:/.test(SRC), 'el componente no escribe colores de Los 4: usa var(--cuatro-…) de js/alma-cuatro-colores.js');
  ok((SRC.match(/requestAnimationFrame\(cuadro\)/g) || []).length === 2 && /else corriendo = false/.test(SRC) && /prefers-reduced-motion/.test(SRC), 'un solo bucle de cuadros (solo mientras vuela un destello) y respeta «reducir movimiento»');
}
if (fallo) { console.log('::error::El Mapa del Coordinador no cumple (js/alma-cuatro-mapa.js).'); process.exit(1); }
console.log('El Mapa del Coordinador cumple.');
