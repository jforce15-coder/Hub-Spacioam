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
   5. Enviar siempre a la vista y la roca en su lugar (Decisión 145).
   6. Junto a Enviar, siempre Nota de voz y Mejorar en todo chat; Mejorar nunca envía (Decisión 162).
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
ok(/chatEscrito: function \(clase\)/.test(CV) && /h\.classList\.toggle\("cv-on", voz\); h\.classList\.add\("cvt-on"\)/.test(CV) && /function vestir\(o\)/.test(CV) && /c\.classList\.add\("cvt"\)/.test(CV) && /p\.claroLiviano/.test(CV), '4 · el chat escrito se viste con las piezas del chat de voz (vestir, la misma piel de AlmaPiensa)', 'js/alma-chatvoz.js');
ok(!/html\.cvt-on[^"]*!important/.test(CV), '4 · sin capa con !important encima del chat escrito (Decisión 135): cambia la pieza', 'js/alma-chatvoz.js');
ok(/<header data-pieza="chat-cabecera">/.test(NAV) && /data-pieza="chat-caja"/.test(NAV), '4 · la cabecera y la caja del chat son piezas separadas (data-pieza)');

/* 5 · Enviar siempre a la vista y la roca en su lugar junto al cuadro, nunca encima de un botón (Juan, 18-dic-2026: «Alma tapa
   el botón de Send… está como perdida»). Decisión 145 (docs/decisiones/145-enviar-siempre-a-la-vista-y-la-roca-en-su-lugar.md) */
const sitio = fuente('rocaChatSitio') && fuente('circuloToca') ? new Function(fuente('circuloToca') + fuente('rocaChatSitio') + '; return rocaChatSitio;')() : null;
ok(!!sitio, '5 · sa-nav.js tiene una sola rocaChatSitio y una sola circuloToca (el lugar de la roca en el chat)');
ok(/circuloToca\(p, rr, r\)/.test(fuente('botonBajo') || '') && /controlVisible\(e, r\)/.test(fuente('botonBajo') || '') && /controlVisible\(b, r\)/.test(fuente('rocaChatPt') || ''),
  '5 · botonBajo (Decisión 140) y rocaChatPt usan la misma cuenta círculo-rectángulo (circuloToca) y el mismo filtro de visibles (controlVisible)');
if (sitio) {
  const B = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b });
  const toca = (p, q, R) => Math.hypot(p.x - Math.max(q.left, Math.min(p.x, q.right)), p.y - Math.max(q.top, Math.min(p.y, q.bottom))) < R - .01;
  const env = B(250, 770, 290, 810), libre = sitio({ x: 341, y: 795 }, 74, [env], 40), choca = sitio({ x: 300, y: 795 }, 74, [env], 40);
  ok(libre.x === 341 && libre.y === 795 && libre.s === 74, '5 · rocaChatSitio: con el cuadro libre, la roca se queda en su lugar');
  ok(!toca(choca, env, 40) && choca.y <= env.top - 40 + .01 && choca.x === 300, '5 · rocaChatSitio: si un botón quedara bajo su borde, la roca sube justo encima (nunca sobre Enviar)');
  const pila = [0, 1, 2, 3, 4].map((k) => B(280, 770 - k * 60, 320, 810 - k * 60)), cinco = sitio({ x: 300, y: 795 }, 74, pila, 40);
  ok(pila.every((q) => !toca(cinco, q, 40)), '5 · rocaChatSitio: con 5 botones uno encima de otro, sube hasta que no toca ninguno (sin tope fijo de vueltas)');
}
ok(/if \(AL\.chat\) return rocaChatPt\(\);/.test(fuente('stoneTarget') || '') && /rocaChatSitio\(/.test(fuente('rocaChatPt') || '') && /rocaRadioVisible\(s \/ 2\)/.test(fuente('rocaChatPt') || ''),
  '5 · stoneTarget pone la roca del chat con rocaChatPt, que pasa por rocaChatSitio con su borde visible');
ok(/\.san-chat form \.san-env\{display:grid\}/.test(NAV) && !/\.san-chat form \.san-env\{display:none\}/.test(NAV), '5 · Enviar del cuadro de sa-nav se ve siempre (vacío, apagado)');
/* Enviar es la pieza única (Decisión 136, parte 2): sa-nav la arma con piezaEnviarHTML("san-env", false) = apagada. */
ok(/piezaEnviarHTML\("san-env", false\)/.test(NAV) && /aria-label="Enviar" aria-disabled="' \+ \(listo \? "false" : "true"\)/.test(NAV), '5 · Enviar de sa-nav nace apagado (aria-disabled="true" en su HTML)');
ok(/\.san-chat\.cvt>form>\.cv-pil \.cv-env\{display:grid\}/.test(CV) && /form:not\(\.lleno\)>\.cv-pil \.cv-env\{opacity:[^}]*pointer-events:none\}/.test(CV), '5 · Enviar de la píldora del chat escrito se ve siempre; vacío, apagado y sin tocar', 'js/alma-chatvoz.js');
ok(!/form:not\(\.lleno\)>\.cv-pil \.cv-emo\{display:none\}/.test(CV) && !/form:not\(\.lleno\) \.san-emo\{display:none\}/.test(NAV), '5 · la píldora sigue siendo la C (Decisión 106): el emoji no se esconde con el cuadro vacío', 'js/alma-chatvoz.js');
ok(/aria-disabled", f\.classList\.contains\("lleno"\)/.test(CV) && /envListo\(f, y\)/.test(NAV), '5 · Enviar de la píldora nace con su estado y, al escribir o borrar, dice si se puede tocar (envListo)');

/* 6 · El trío junto a Enviar: en todo chat, siempre Nota de voz y Mejorar (Juan, banco «Cómo se ven los chats», 17-dic-2026).
   Decisión 162 (docs/decisiones/162-trio-junto-a-enviar.md) */
const COMP = leer('js/sa-compositor.js'), BAN = leer('alma/bandeja.html'), CONV = leer('alma/conversaciones.html'), AQUI = leer('alma/index.html');
ok(/w\.SAComp = \{[^}]*mejorar: mejorar, nota: nota, trio: trio/.test(COMP) && (COMP.match(/function mejorar\(o\)/g) || []).length === 1 && (COMP.match(/function trio\(o\)/g) || []).length === 1,
  '6 · sa-compositor.js tiene una sola mejorar, nota y trio, y las exporta (SAComp)', 'js/sa-compositor.js');
const mej = (() => { const i = COMP.indexOf('function mejorar(o)'); return i < 0 ? '' : COMP.slice(i, COMP.indexOf('\n  function sumar', i)); })();
ok(!!mej && !/enviar|submit|\.click\(\)/i.test(mej), '6 · Mejorar nunca envía: SAComp.mejorar solo pone el texto en el cuadro', 'js/sa-compositor.js');
ok(/class="san-pb san-mic san-nota" aria-label="Nota de voz"/.test(NAV) && /class="san-pb san-mejorar" aria-label="Mejorar tu texto"[^>]*aria-disabled="true"/.test(NAV) && /SAComp\.mejorar\(/.test(NAV) && /SAComp\.nota\(/.test(NAV),
  '6 · el cuadro de sa-nav trae Nota de voz y Mejorar (nace apagado) junto a Enviar, con la lógica de SAComp');
ok(!/san-nota\{display:none|san-mejorar\{display:none|lleno[^"]*\.san-(nota|mejorar)\{display:none/.test(NAV), '6 · ninguna regla de sa-nav esconde Nota de voz o Mejorar');
ok(/class="cv-pb cv-mejorar"/.test(CV) && /b\("\.cv-mejorar", function \(\) \{ accion\("mejorar"\); \}\)/.test(CV) && /largo = true; notaDeVoz\(\);/.test(CV) && !/\.cv-mic,[^"]*\{display:none\}|\.cv-mic\{display:none\}|\.cv-mejorar[^{"]*\{display:none\}/.test(CV),
  '6 · la píldora C trae Mejorar junto a Enviar y nada esconde el micrófono (mantenerlo es la Nota de voz) ni Mejorar', 'js/alma-chatvoz.js');
ok(/SAComp\.trio\(\{[^}]*modo: "cuadro"/.test(BAN) && /sa-compositor\.js\?v=/.test(BAN), '6 · la Bandeja trae el trío y su nota de voz queda escrita en el cuadro (modo «cuadro»: nunca sale sola a un huésped)', 'alma/bandeja.html');
ok(/SAComp\.trio\(/.test(CONV) && /sa-compositor\.js\?v=/.test(CONV), '6 · Conversaciones trae el trío', 'alma/conversaciones.html');
ok(/SAComp\.trio\(/.test(AQUI) && !/id="mic"/.test(AQUI), '6 · «Alma aquí» trae el trío (Nota de voz reemplaza al micrófono que dictaba)', 'alma/index.html');
process.exit(fallo);
