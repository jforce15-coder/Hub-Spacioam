/* La llamada dentro del chat y los errores de la Bandeja (Juan, 17-dic-2026). Revisa que:
   1. llamar desde el chat de Alma se queda en el chat (chatLlamada), sin cerrar el chat (almaChat(false)) ni agrandar a Alma;
   2. la llamada en el chat tiene «Solo texto» (chatSoloTexto → sesión.soloTexto) en la voz web (js/alma-voz.js) y en la
      nativa (alma/inicio.html → { accion: "voz", que: "solotexto" }, alma-app SoloTextoReglas);
   3. la Bandeja nunca le muestra a la persona el código de adentro («red», «timeout»): todo pasa por falla(r, …);
   4. con Alma en la isla de la app (SANav.enIsla) la ranura de la roca no guarda un hueco vacío en el encabezado.
   node .github/llamada-en-chat.js */
const fs = require('fs'), path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const nav = R('js/sa-nav.js'), voz = R('js/alma-voz.js'), ini = R('alma/inicio.html'), ban = R('alma/bandeja.html');

const llamar = (nav.match(/querySelector\("\.san-llamar"\)\.onclick = function[^\n]*/) || [''])[0];
ok(/if \(AL\.chat\) chatLlamada\(\)/.test(llamar) && !/almaChat\(false\)/.test(llamar), 'llamar desde el chat se queda en el chat (chatLlamada), sin almaChat(false)');
ok(/function chatLlamada\(\)/.test(nav) && /function chatColgar\(\)/.test(nav) && /function chatSoloTexto\(\)/.test(nav), 'sa-nav tiene chatLlamada, chatColgar y chatSoloTexto');
ok(/class="san-cb san-silencio"/.test(nav) && /\.san-silencio"\)\.onclick = function[^\n]*chatSoloTexto\(\)/.test(nav), 'el botón «Solo texto» del chat llama a chatSoloTexto');
ok(/AL\.ses\.soloTexto\(AL\.chatMudo\)/.test(nav), 'chatSoloTexto le pide a la sesión soloTexto');
ok(/soloTexto: function \(on\) \{ soloTexto = !!on;[^\n]*setVolume\(\{ volume: soloTexto \? 0 : 1 \}\)[^\n]*setMicMuted\(soloTexto\)/.test(voz), 'voz web: soloTexto calla la voz y el micrófono');
ok(/volume: soloTexto \? 0 : v/.test(voz), 'voz web: el coro no le devuelve el volumen a Alma en solo texto');
ok(/soloTexto: function \(on\) \{ nativa\(\{ accion: "voz", que: "solotexto", on: !!on \}\); \}/.test(ini), 'voz nativa: soloTexto va a la app (solotexto)');

ok(/function falla\(r, porOmision\)/.test(ban), 'la Bandeja tiene falla(r, …)');
const banSin = ban.replace(/function falla\(r, porOmision\) \{[\s\S]*?\n  \}/, '');
ok(!/r\.error\) \|\|/.test(banSin) && !/r\.error \|\|/.test(banSin), 'la Bandeja no muestra r.error crudo (usa falla)');
ok(/e === "red"\) return "Sin conexión/.test(ban), '«red» se dice «Sin conexión…»');

const slot = (nav.match(/function slotFor\(a\) \{\n[^\n]*/) || [''])[0];
ok(/san-isla-app[^\n]*return null/.test(slot), 'con Alma en la isla, slotFor no reserva la ranura');
ok(/enIsla: function \(on\) \{[^\n]*slotPull\(\)/.test(nav), 'SANav.enIsla suelta la ranura al entrar a la isla');
process.exit(fallo);
