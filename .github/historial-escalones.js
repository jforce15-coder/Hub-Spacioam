/* Ahorro · Chat operativo (pedido pc1798471752147; apps-script/agente.js, agHistVentana_): con más de 24 mensajes en las
   últimas 6 h, la ventana de la conversación avanza por escalones y no un mensaje por turno, para que el historial se lea
   de la caché en el turno siguiente. Con todo apps-script cargado, dobles de Google y sin red, se arma el pedido real de
   opAgente_ en turnos seguidos de una conversación larga y se revisa:
   1. hasta 24 mensajes, la ventana es la de siempre (todos);
   2. con más, nunca lleva menos que antes: los mismos 24 últimos están, en orden, y como mucho 24 + PASO - 1;
   3. en turnos seguidos, cada pedido empieza, letra por letra, con lo que el anterior dejó marcado al final del historial
      (salvo el turno en que sube el escalón, uno de cada PASO / 2);
   4. antes (ventana de 24 que se corre) eso no pasaba en ningún turno: la prueba mide lo que arregla.
   node .github/historial-escalones.js [carpeta apps-script] */
const path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const ctx = require('./prompts-armados.js').armar(DIR)._ctx, R = c => vm.runInContext(c, ctx);
const cuerpos = [];
ctx.registrarUso_ = () => {};
ctx.iaMensajes_ = c => { cuerpos.push(JSON.parse(JSON.stringify(c))); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ content: [{ type: 'text', text: 'ok' }], usage: {} }) }; };
ctx.rapidoIntentar_ = () => null; ctx.abiertoPrimero_ = () => null;
ctx.opAgenteBucle_ = (adm, system, msgs, tools) => { ctx.claudeTools_('claude-sonnet-4-6', system, msgs, tools, 1600); return { respuesta: 'ok', hechas: [] }; };

const MAX = R('AG_HIST_MAX_'), PASO = R('AG_HIST_PASO_');
/* 1 y 2: la ventana sola */
const lista = n => Array.from({ length: n }, (_, i) => i);
ctx.L_ = lista(20); ok(JSON.stringify(R('agHistVentana_(L_)')) === JSON.stringify(lista(20)), '1 · con 20 mensajes van los 20, como siempre');
let super_ = true, tope = true;
for (let n = MAX + 1; n <= 60; n++) {
  ctx.L_ = lista(n); const v = R('agHistVentana_(L_)');
  if (JSON.stringify(v.slice(-MAX)) !== JSON.stringify(lista(n).slice(-MAX))) super_ = false;
  if (v.length < MAX || v.length > MAX + PASO - 1) tope = false;
}
ok(super_, '2 · con más de ' + MAX + ' mensajes, siempre están los mismos ' + MAX + ' últimos de antes');
ok(tope, '2 · y lleva de ' + MAX + ' a ' + (MAX + PASO - 1) + ' mensajes');

/* 3: turnos seguidos de una conversación larga, con el pedido real */
const bloques = c => (Array.isArray(c.system) ? c.system : [{ type: 'text', text: String(c.system || '') }]).concat(...c.messages.map(m => Array.isArray(m.content) ? m.content : [{ type: 'text', text: m.content }]));
const sinMarca = b => { const x = Object.assign({}, b); delete x.cache_control; return x; };
const marcas = c => bloques(c).map((b, i) => b.cache_control ? i : -1).filter(i => i >= 0);
/* ¿el pedido b empieza con lo que a dejó marcado al final del historial (su penúltima marca)? */
const reusa = (a, b) => { const m = marcas(a), k = m[m.length - 2]; return k > 0 && JSON.stringify(bloques(a).slice(0, k + 1).map(sinMarca)) === JSON.stringify(bloques(b).slice(0, k + 1).map(sinMarca)); };
const base = Date.now() - 3 * 3600000, conv = [];
for (let i = 0; i < 30; i++) conv.push({ de: i % 2 ? 'alma' : 'yo', texto: (i % 2 ? 'Respuesta ' : 'Pedido ') + i, ts: new Date(base + i * 60000).toISOString(), acciones: [], canal: 'app', id: 'm' + i });
const turno = (previos, t) => { cuerpos.length = 0; ctx.AG_P_ = previos; R("opAgente_({ email: 'juan@x.com', nombre: 'Juan', principal: true }, '" + t + "', 'app', [], AG_P_)"); return cuerpos[0]; };
const correr = () => {
  const p = conv.slice(), pedidos = [];
  for (let t = 0; t < 8; t++) {
    pedidos.push(turno(p, 'Turno ' + t));
    p.push({ de: 'yo', texto: 'Turno ' + t, ts: new Date().toISOString(), acciones: [], canal: 'app', id: 'y' + t }, { de: 'alma', texto: 'ok ' + t, ts: new Date().toISOString(), acciones: [], canal: 'app', id: 'a' + t });
  }
  let si = 0; for (let t = 1; t < pedidos.length; t++) if (reusa(pedidos[t - 1], pedidos[t])) si++;
  return si;
};
const si = correr();
ok(si >= 7 - Math.ceil(7 / (PASO / 2)), '3 · en 7 turnos seguidos con 30 mensajes, ' + si + ' leen el historial de la caché (sube el escalón en los demás)');
/* 4: la ventana de antes (los últimos 24, corriéndose) no reusaba ninguno */
R('agHistVentana_ = function (v) { return v.slice(-24); }');
const antes = correr();
ok(antes === 0, '4 · con la ventana de antes, ' + antes + ' de 7 turnos reusaban el historial');
process.exit(fallo);
