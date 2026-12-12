/* Google no cargó el Hub (8-dic-2026): a ratos Google no lee el código del Hub y responde su página de error («a server error
   occurred while reading from storage», DEADLINE_EXCEEDED) sin correr nada; 1 de cada 6 pedidos fallaba y Alma no pudo
   hacer un trabajo operativo. Revisa con dobles que call() de js/alma-client.js (la única puerta de las páginas al Hub):
   1. repite una sola vez cuando Google no cargó, y devuelve la respuesta buena del segundo intento;
   2. si Google vuelve a fallar, no insiste más: devuelve error google_no_cargo;
   3. cualquier otra falla (HTTP 500 sin ese texto) no se repite: pudo haber corrido y un mensaje saldría dos veces.
   node .github/google-no-cargo.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'alma-client.js'), 'utf8');
const PAGINA = '<html><body>Error We&#39;re sorry, a server error occurred while reading from storage. Error code DEADLINE_EXCEEDED.</body></html>';
const resp = (status, texto) => ({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(texto) });
function armar(respuestas) {
  const llamadas = [];
  const win = {};
  const ctx = { window: win, console, JSON, Object, Array, String, Promise, Date, encodeURIComponent, AbortController,
    setTimeout: (f) => setTimeout(f, 0), clearTimeout,
    fetch: (url, o) => { llamadas.push(JSON.parse(o.body)); const r = respuestas.shift(); return Promise.resolve(r || resp(200, '{"ok":true}')); } };
  ctx.window = win; vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  win.ALMA.configure('https://hub.prueba/exec', 'x');
  return { ALMA: win.ALMA, llamadas };
}
(async () => {
  let a = armar([resp(500, PAGINA), resp(200, '{"ok":true,"enviado":1}')]);
  let j = await a.ALMA.probarPush('alguien@prueba.test');
  ok(a.llamadas.length === 2 && j && j.ok === true && j.enviado === 1, 'Google no cargó: se repite una vez y vuelve la respuesta buena');
  a = armar([resp(200, PAGINA), resp(200, '{"ok":true}')]);
  j = await a.ALMA.probarPush('alguien@prueba.test');
  ok(a.llamadas.length === 2 && j.ok === true, 'la página de error con estado 200 también se reconoce');
  a = armar([resp(500, PAGINA), resp(500, PAGINA), resp(200, '{"ok":true}')]);
  j = await a.ALMA.probarPush('alguien@prueba.test');
  ok(a.llamadas.length === 2 && j.ok === false && j.error === 'google_no_cargo', 'si Google falla dos veces, no insiste: error google_no_cargo');
  a = armar([resp(500, '<html>Otro error</html>'), resp(200, '{"ok":true}')]);
  j = await a.ALMA.probarPush('alguien@prueba.test');
  ok(a.llamadas.length === 1 && j.error === 'HTTP 500', 'otra falla no se repite (pudo haber corrido)');
  ok(a.llamadas[0].action === 'probarPush', 'el pedido repetido es el mismo pedido');
  process.exit(fallo);
})().catch(e => { console.log('::error::' + e.stack); process.exit(1); });
