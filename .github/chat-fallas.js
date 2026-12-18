/* LAS TRES FALLAS DEL CHAT CON ALMA (Juan, 18-dic-2026, captura del iPhone a las 11:32: la roca enorme encima de la caja,
   «Pedido · No se pudo» fijado sin contexto y Alma en «Escribiendo…»). Decisión 127 (docs/decisiones/127-la-roca-no-tapa-la-caja-del-chat.md).
   Sin navegador; corre en cada PR.
   1. La roca no crece encima de la caja: rocaDestinoSigue y rocaTamChat (js/sa-nav.js) son una sola cada una, puras, y
      piedraDosTiempos y stoneRender las usan (el segundo tiempo nunca termina un destino viejo; en el chat la roca no pasa
      de 1,25 veces su lugar).
   2. Nada se fija sin título y motivo: SAChat.fijado (js/sa-chat.js) niega «No se pudo», una letra o «Pedido»; un pedido sin
      motivo no se guarda; lo malo guardado se borra al leer; pedidoDe saca el pedido de verdad de un aviso claude_fallo.
      sa-nav ya no fija lo que va entre «» y sa-destino no pregunta por el título fijo del aviso.
   3. «Escribiendo…» tiene tiempo límite (ESPERA.AVISO_MS ≤ 30 s, con «Volver a mandarlo») y el Hub quita «[por llamada]»
      de la respuesta. El pedido de un mensaje sale del Hub (mensajePedido_).
   4. El chat escrito se viste con las piezas del chat de voz (js/alma-chatvoz.js, vestir; Decisión 135), sin capa con
      !important, y la cabecera y la caja de sa-nav son piezas separadas (data-pieza).
   node .github/chat-fallas.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m, f) => { if (c) console.log('✓ ' + m); else { console.log('::error file=' + (f || 'js/sa-nav.js') + '::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const NAV = leer('js/sa-nav.js'), CHAT = leer('js/sa-chat.js'), DEST = leer('js/sa-destino.js'), CV = leer('js/alma-chatvoz.js');
function fuente(nombre) {
  const i = NAV.indexOf('function ' + nombre + '(');
  if (i < 0 || NAV.indexOf('function ' + nombre + '(', i + 1) >= 0) return null;   // una sola
  let j = NAV.indexOf('{', i), n = 0, k = j;
  for (; k < NAV.length; k++) { if (NAV[k] === '{') n++; else if (NAV[k] === '}' && --n === 0) break; }
  return NAV.slice(i, k + 1);
}
const fn = (n) => { const f = fuente(n); return f ? new Function(f + '; return ' + n + ';')() : null; };

/* 1 · la roca */
const sigue = fn('rocaDestinoSigue'), tam = fn('rocaTamChat');
ok(!!(sigue && tam), '1 · sa-nav.js tiene una sola rocaDestinoSigue y una sola rocaTamChat');
if (sigue && tam) {
  ok(sigue({ x: 100, y: 100, s: 251 }, { x: 101, y: 100, s: 251 }) && !sigue({ x: 195, y: 330, s: 251 }, { x: 334, y: 788, s: 38 }) && !sigue(null, { x: 1, y: 1, s: 1 }),
    '1 · rocaDestinoSigue: el mismo destino sigue; el centro del inicio no es el lugar del chat');
  ok(tam(258, true, 38) <= 38 * 1.25 && tam(258, true, 74) <= 74 * 1.25 && tam(258, false, 38) === 258 && tam(40, true, 38) === 40,
    '1 · rocaTamChat: en el chat la roca no pasa de 1,25 veces su lugar (258 px → ' + tam(258, true, 38).toFixed(1) + ' px); fuera del chat no cambia');
}
const dos = fuente('piedraDosTiempos') || '';
ok((dos.match(/rocaDestinoSigue\(t, q\)/g) || []).length >= 2 && /var q = stoneTarget\(\)/.test(dos), '1 · piedraDosTiempos: los dos segundos tiempos preguntan rocaDestinoSigue antes de terminar (si cambió, van al destino de ahora)');
ok(/D = rocaTamChat\(D, AL\.chat/.test(fuente('stoneRender') || ''), '1 · stoneRender pasa el tamaño por rocaTamChat en el chat');
ok(/function rocaChatLugar\(\)/.test(NAV) && /s = rocaChatLugar\(\)/.test(fuente('rocaChatPt') || '') && /return rocaChatPt\(\)/.test(fuente('stoneTarget') || ''), '1 · el lugar de la roca en el chat sale de rocaChatLugar (stoneTarget por rocaChatPt y rocaTamChat, la misma fuente)');

/* 2 · lo fijado */
const mem = {}; global.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
let C = null; try { C = require(path.join(R, 'js/sa-chat.js')); } catch (e) { ok(false, '2 · js/sa-chat.js se carga sin navegador: ' + e.message, 'js/sa-chat.js'); }
const F = C && C.fijado;
if (F) {
  ok(['No se pudo', 'a', 'Pedido', 'x', 'Cambio listo', '', 'Tema'].every((t) => !F.nombreValido(t)) && ['Llamada fallida navegador', 'Propósito · Desarrollo', 'Finanzas'].every((t) => F.nombreValido(t)),
    '2 · nombreValido niega «No se pudo», una letra, «Pedido» y los títulos fijos; acepta un nombre de verdad', 'js/sa-chat.js');
  ok(!F.valido({ texto: 'Llamada fallida navegador', tipo: 'pedido' }) && !F.valido({ texto: 'No se pudo', tipo: 'pedido', motivo: 'se llenó el tope del mes' }) && F.valido({ texto: 'Llamada fallida navegador', tipo: 'pedido', motivo: 'se llenó el tope del mes' }),
    '2 · valido: un pedido sin motivo o con un título fijo no se puede fijar', 'js/sa-chat.js');
  const m = { id: 'av:x:1', titulo: 'No se pudo', texto: 'Intenté «Llamada fallida navegador», pero no se pudo terminar.', datos: ['Pedido: Llamada fallida navegador', 'Qué pasó: se llenó el tope de Claudio de este mes', 'Qué falta: que me digas cómo seguir'], orbita: 'mp1' };
  const p = F.pedidoDe(m);
  ok(!!p && p.texto === 'Llamada fallida navegador' && /tope/.test(p.motivo) && p.orbita === 'mp1', '2 · pedidoDe saca el pedido y su motivo del aviso claude_fallo (no «No se pudo»)', 'js/sa-chat.js');
  ok(F.pedidoDe({ titulo: 'No se pudo', texto: 'No se pudo' }) === null && F.pedidoDe({ pedido: { nombre: 'a', motivo: 'algo que pasó aquí' } }) === null, '2 · pedidoDe sin nombre de verdad no da nada', 'js/sa-chat.js');
  ok(F.poner('yo', { texto: 'No se pudo', tipo: 'pedido' }) === false && !mem['sa_chat_fijado:yo'], '2 · poner se niega y no guarda un fijado sin título y motivo', 'js/sa-chat.js');
  mem['sa_chat_fijado:yo'] = JSON.stringify({ texto: 'No se pudo', tipo: 'pedido' }); mem['sa_chat_tema:yo'] = JSON.stringify({ nombre: 'a', t: Date.now() });
  ok(F.ver('yo') === null && !mem['sa_chat_fijado:yo'] && !mem['sa_chat_tema:yo'], '2 · lo malo que ya estaba guardado (el «No se pudo» de Juan, una letra) se borra al leer', 'js/sa-chat.js');
  ok(F.mezclar(null, { nombre: 'a' }) === null && !!F.mezclar(null, { nombre: 'Reserva de mañana' }), '2 · el tema de Alma con una letra o una palabra suelta no se fija', 'js/sa-chat.js');
}
const chatEn = fuente('chatEn') || '';
ok(!/match\(\/«\(\[\^»\]/.test(chatEn) && /pedidoDe\(o\.mensaje\)/.test(chatEn), '2 · chatEn ya no fija lo que va entre «»: fija solo SAChat.fijado.pedidoDe(o.mensaje)');
ok(!/m\.titulo \|\| "este mensaje"/.test(DEST) && /SANav\.chat\(\{ orbita: orb, mensaje: m \}\)/.test(DEST), '2 · sa-destino manda el mensaje entero: la pregunta no cita el título fijo del aviso', 'js/sa-destino.js');
ok(!/localStorage\.setItem\(fijClave\(\)/.test(NAV), '2 · sa-nav no guarda lo fijado por su cuenta (siempre por SAChat.fijado.poner, que revisa)');
ok(/data-f/.test(CHAT) && /"reintentar", "Reintentar"\], \["ver", "Ver"\], \["quitar", "Quitar"\]/.test(CHAT) && /function fijAccion\(q, v\)/.test(NAV), '2 · el pedido fijado trae Reintentar · Ver · Quitar y sa-nav los atiende (fijAccion)', 'js/sa-chat.js');

/* 3 · Escribiendo con tiempo límite */
ok(!!(C && C.ESPERA && C.ESPERA.AVISO_MS > 0 && C.ESPERA.AVISO_MS <= 30000), '3 · «Escribiendo…» tiene tiempo límite de 30 s o menos (ESPERA.AVISO_MS = ' + (C && C.ESPERA && C.ESPERA.AVISO_MS) + ')', 'js/sa-chat.js');
ok(/tope = setTimeout\(function \(\) \{[\s\S]{0,200}pt\.pensando\(false\)[\s\S]{0,300}ESPERA\.texto/.test(CHAT) && /ESPERA\.REINTENTAR && S\.reintento/.test(CHAT), '3 · al pasar el tiempo, los tres puntos se van, Alma lo dice y ofrece «Volver a mandarlo»', 'js/sa-chat.js');
ok(!!(C && C.esperaLlega && C.esperaLlega({ de: 'alma', id: 'a', canal: 'app', ts: 2000 }, 1000) && !C.esperaLlega({ de: 'alma', id: 'a', canal: 'llamada', ts: 2000 }, 1000)), '3 · la vigía trae la respuesta que llegó tarde (esperaLlega)', 'js/sa-chat.js');
const COD = leer('apps-script/Código.js'), MEN = leer('apps-script/mensajes.js');
const sinM = (() => { const i = COD.indexOf('function opSinMarcas_('); if (i < 0) return null; const l = COD.slice(i, COD.indexOf('\n', i)); return new Function(l + '; return opSinMarcas_;')(); })();
ok(!!sinM && sinM('[por llamada] Es la llamada fallida.') === 'Es la llamada fallida.' && /respuesta: opSinMarcas_\(ag\.respuesta\)/.test(COD), '3 · el Hub quita «[por llamada]» del principio de la respuesta de Alma', 'apps-script/Código.js');
ok(/function mensajePedido_\(m\)/.test(MEN) && /out\.pedido = ped/.test(MEN), '3 · el mensaje de Alma trae su pedido (mensajePedido_: nombre y motivo)', 'apps-script/mensajes.js');

/* 4 · la piel C en el chat escrito */
ok(/chatEscrito: function \(clase\)/.test(CV) && /h\.classList\.toggle\("cvt-on", on && !!CH\.cab\)/.test(CV) && /function vestir\(c\)/.test(CV) && /p\.claroLiviano/.test(CV), '4 · el chat escrito se viste con las piezas del chat de voz (vestir, la misma piel de AlmaPiensa)', 'js/alma-chatvoz.js');
ok(!/html\.cvt-on[^"]*!important/.test(CV), '4 · sin capa con !important encima del chat escrito (Decisión 135): cambia la pieza', 'js/alma-chatvoz.js');
ok(/<header data-pieza="chat-cabecera">/.test(NAV) && /data-pieza="chat-caja"/.test(NAV), '4 · la cabecera y la caja del chat son piezas separadas (data-pieza)');

/* 5 · Enviar siempre a la vista y la roca en su asiento, nunca encima de un botón de la caja (Juan, 18-dic-2026: «Alma tapa
   el botón de Send… está como perdida»). Decisión 145 (docs/decisiones/145-enviar-siempre-a-la-vista-y-la-roca-en-su-asiento.md) */
const sitio = fn('rocaChatSitio');
ok(!!sitio, '5 · sa-nav.js tiene una sola rocaChatSitio (el asiento de la roca en el chat)');
if (sitio) {
  const env = { l: 250, t: 770, r: 290, b: 810 }, libre = sitio({ x: 341, y: 795 }, 74, [env], 40), choca = sitio({ x: 300, y: 795 }, 74, [env], 40);
  const toca = (p, q, R) => Math.hypot(p.x - Math.max(q.l, Math.min(p.x, q.r)), p.y - Math.max(q.t, Math.min(p.y, q.b))) < R - .01;
  ok(libre.x === 341 && libre.y === 795 && libre.s === 74, '5 · rocaChatSitio: con la caja libre, la roca se queda en su asiento');
  ok(!toca(choca, env, 40) && choca.y <= env.t - 40 + .01 && choca.x === 300, '5 · rocaChatSitio: si un botón quedara bajo su borde, la roca sube justo encima (nunca sobre Enviar)');
  const dos = sitio({ x: 300, y: 795 }, 74, [env, { l: 280, t: 700, r: 320, b: 740 }], 40);
  ok(!toca(dos, env, 40) && !toca(dos, { l: 280, t: 700, r: 320, b: 740 }, 40), '5 · rocaChatSitio: tampoco cae sobre el botón de más arriba');
}
ok(/if \(AL\.chat\) return rocaChatPt\(\);/.test(fuente('stoneTarget') || '') && /rocaChatSitio\(/.test(fuente('rocaChatPt') || '') && /rocaRadioVisible\(s \/ 2\)/.test(fuente('rocaChatPt') || ''),
  '5 · stoneTarget pone la roca del chat con rocaChatPt, que pasa por rocaChatSitio con su borde visible');
ok(/\.san-chat form \.san-env\{display:grid\}/.test(NAV) && !/\.san-chat form \.san-env\{display:none\}/.test(NAV), '5 · Enviar de la caja de sa-nav se ve siempre (sin texto, apagado)');
ok(/\.san-chat\.cvt>form>\.cv-pil \.cv-env\{display:grid\}/.test(CV) && /form:not\(\.lleno\)>\.cv-pil \.cv-env\{opacity:[^}]*pointer-events:none\}/.test(CV), '5 · Enviar de la píldora del chat escrito se ve siempre; sin texto, apagado y sin tocar', 'js/alma-chatvoz.js');
ok(/envListo\(f, y\)/.test(NAV), '5 · al escribir o borrar, Enviar dice si se puede tocar (envListo, aria-disabled)');
process.exit(fallo);
