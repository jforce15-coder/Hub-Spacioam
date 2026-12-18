/* La llamada dentro del chat y los errores de la Bandeja (Juan, 17-dic-2026). Revisa que:
   1. llamar desde el chat de Alma se queda en el chat (chatLlamada), sin cerrar el chat (almaChat(false)) ni agrandar a Alma;
   2. la llamada en silencio es UNA pieza (Juan, 18-dic-2026): vozAlternar → sesión.silencio (voz web y app
      { accion: "voz", que: "silencio" }, alma-app SoloTextoReglas.silencio), desde el inicio (almaSilencio, Alma en la isla y lo
      que dice escrito ahí) y desde el chat (burbujas);
   3. la Bandeja nunca le muestra a la persona el código de adentro («red», «timeout»): todo pasa por falla(r, …);
   4. con Alma en la isla de la app (SANav.enIsla) la ranura de la roca no guarda un hueco vacío en el encabezado.
   node .github/llamada-en-chat.js */
const fs = require('fs'), path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const nav = R('js/sa-nav.js'), voz = R('js/alma-voz.js'), ini = R('alma/inicio.html'), ban = R('alma/bandeja.html');

const llamar = (nav.match(/querySelector\("\.san-llamar"\)\.onclick = function[^\n]*/) || [''])[0];
ok(/if \(AL\.chat\) chatLlamada\(\)/.test(llamar) && !/almaChat\(false\)/.test(llamar), 'llamar desde el chat se queda en el chat (chatLlamada), sin almaChat(false)');
ok(/function chatLlamada\(\)/.test(nav) && /function chatColgar\(\)/.test(nav), 'sa-nav tiene chatLlamada y chatColgar');
/* La llamada en silencio (Juan, 18-dic-2026): UNA pieza para el inicio y el chat */
ok((nav.match(/function vozAlternar\(\)/g) || []).length === 1 && /AL\.ses\.silencio\(AL\.silencio\)/.test(nav), 'una sola vozAlternar le pide a la sesión silencio(on)');
ok(/\.san-silencio"\)\.onclick = function[^\n]*vozAlternar\(\)/.test(nav) && /\[data-a="voz"\]'\)\.onclick = function[^\n]*vozAlternar\(\)/.test(nav), 'la bocina del chat y el botón de la llamada usan la misma vozAlternar');
ok(/\[data-a="silencio"\]'\)\.onclick = function[^\n]*almaSilencio\(\)/.test(nav) && /function almaSilencio\(\)[\s\S]{0,120}AL\.silencio = true; almaMini\(\)/.test(nav), 'el inicio empieza la llamada en silencio con Alma en la isla (almaSilencio → almaMini)');
ok(/cfg\.alma\.start\(h, AL\.silencio \? \{ silencio: true \} : undefined\)/.test(nav), 'la sesión sabe desde el principio que va en silencio');
ok(/if \(AL\.silencio && AL\.min && !AL\.chat\) islaDice\(x\)/.test(nav), 'en silencio lo que dice Alma va escrito a la isla');
ok(!/soloTexto|chatMudo/.test(nav), 'sa-nav ya no usa soloTexto ni chatMudo (la llamada en silencio los reemplaza)');
ok(/silencio: function \(on\) \{ silencio = !!on;[^\n]*setVolume\(\{ volume: silencio \? 0 : 1 \}\)/.test(voz) && !/setMicMuted\(silencio\)/.test(voz), 'voz web: silencio calla la voz y deja el micrófono abierto');
ok(/volume: silencio \? 0 : v/.test(voz), 'voz web: el coro no le devuelve el volumen a Alma en silencio');
ok(/silencio: function \(on\) \{ nativa\(\{ accion: "voz", que: "silencio", on: !!on \}\); \}/.test(ini) && /if \(sil\) ph\.silencio = true/.test(ini), 'voz nativa: silencio y la llamada que empieza en silencio van a la app');

ok(/setTimeout\(function \(\) \{ if \(viva\(\) && \(AL\.on \|\| AL\.min\) && !AL\.chat\) almaEnd\(true\); \}, 2600\)/.test(nav), 'un error de la llamada no cierra el chat a los 2,6 s (viva, en llamada y fuera del chat; Decisión 135)');
ok(/function falla\(r, porOmision\)/.test(ban), 'la Bandeja tiene falla(r, …)');
const banSin = ban.replace(/function falla\(r, porOmision\) \{[\s\S]*?\n  \}/, '');
ok(!/r\.error\) \|\|/.test(banSin) && !/r\.error \|\|/.test(banSin), 'la Bandeja no muestra r.error crudo (usa falla)');
ok(/e === "red"\) return "Sin conexión/.test(ban), '«red» se dice «Sin conexión…»');

const slot = (nav.match(/function slotFor\(a\) \{\n[^\n]*/) || [''])[0];
ok(/san-isla-app[^\n]*return null/.test(slot), 'con Alma en la isla, slotFor no reserva la ranura');
ok(/enIsla: function \(on\) \{[^\n]*slotPull\(\)/.test(nav), 'SANav.enIsla suelta la ranura al entrar a la isla');
process.exit(fallo);
