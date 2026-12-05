/* UN MENSAJE, UNA VEZ · LA HORA EN CADA BURBUJA (Juan, 2-dic-2026): «En el chat duplica mis mensajes» (en su captura,
   «Algún avance ?» y «Si» salían dos veces seguidas) y «Deberíamos poner horas en las burbujas de los mensajes tipo
   WhatsApp. Útil sobre todo cuando se ve el historial». La causa: con una llamada abierta, lo que escribes en el chat se
   pinta al instante y entra a la llamada; la llamada lo devuelve como «lo que dijo Juan» y se pintaba otra vez.
   Revisa, sin navegador, js/sa-chat.js, js/sa-nav.js y ds/chat.css:
   1. SAChat.repetido (pura): el eco de lo que escribiste no se pinta otra vez (una sola vez: un «Sí» dicho dos veces sale
      dos); lo dicho por voz y su copia del Hub (historial o vigía) son uno; dos mensajes con id distinto son dos.
   2. SAChat.unirMensajes: una página del historial no repite lo que ya estaba y queda en orden de hora.
   3. El camino: cada mensaje lleva su llave (cid) y el pintor nunca pinta dos veces la misma; el chat único pasa por
      repetido antes de pintar; lo que escribes ahora siempre es nuevo; sa-nav le dice al chat qué texto mandó a la llamada.
   4. Las horas: de 12 horas («5:30 p. m.», js/sa-hora.js) con formateadores reusados (nada de toLocale…String por burbuja), la hora del mensaje (la que
      guarda el Hub, no la de pintar), el separador por día («Hoy», «Ayer», «lunes 30 de noviembre») y la hora en la burbuja
      sale de data-hora (no entra al texto que se copia).
   node .github/chat-una-vez.js [raíz] */
const fs = require('fs'), path = require('path');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=js/sa-chat.js::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const SC = leer('js/sa-chat.js'), NAV = leer('js/sa-nav.js'), CSS = leer('ds/chat.css');
require(path.resolve(R, 'js', 'sa-hora.js'));   // SAHora: la hora que se ve, en 12 horas (la carga cada página en <head>)
const S = require(path.resolve(R, 'js', 'sa-chat.js'));
const T0 = Date.UTC(2026, 11, 2, 15, 4);

/* 1 · repetido */
ok(typeof S.repetido === 'function' && typeof S.unirMensajes === 'function', '1 · sa-chat.js tiene repetido y unirMensajes');
{
  const escrito = { de: 'yo', texto: 'Algún avance ?', ts: T0, espera: 'Algún avance ?', local: true };
  const L = [{ id: 'op1', de: 'alma', texto: 'Hola', ts: T0 - 60000 }, escrito];
  const eco = { de: 'yo', texto: 'Algún avance?', ts: T0 + 400, local: true };
  ok(S.repetido(L, eco) === escrito, '1 · el eco de lo que escribiste en la llamada es el mismo mensaje (no se pinta otra vez)');
  L.push({ de: 'alma', texto: 'Déjame revisar.', ts: T0 + 900 });
  ok(S.repetido(L, { de: 'yo', texto: 'Algún avance ?', ts: T0 + 3000, local: true }) === null, '1 · el eco cuenta una sola vez: si lo vuelves a decir, sale');
  ok(S.repetido(L, { de: 'alma', texto: 'Algún avance ?', ts: T0 + 500 }) === null, '1 · lo mismo del otro lado no es eco');
  const v1 = { de: 'yo', texto: 'Sí', ts: T0, local: true };
  ok(S.repetido([v1], { de: 'yo', texto: 'Sí', ts: T0 + 5000, local: true }) === null, '1 · dos «Sí» dichos por voz (sin id) son dos');
  const v2 = { de: 'yo', texto: 'Sí', ts: T0, local: true };
  ok(S.repetido([v2], { id: 'op9', de: 'yo', texto: 'Sí.', ts: new Date(T0 + 4 * 60000).toISOString() }) === v2, '1 · lo dicho por voz y su copia del Hub (con id) son uno');
  ok(S.repetido([{ id: 'op1', de: 'yo', texto: 'Sí', ts: T0 }], { id: 'op2', de: 'yo', texto: 'Sí', ts: T0 + 1000 }) === null, '1 · dos mensajes con id distinto son dos aunque digan lo mismo');
  ok(S.repetido([{ id: 'op1', de: 'yo', texto: 'Sí', ts: T0 }], { de: 'yo', texto: 'Sí', ts: T0 + 1000, local: true }) === null, '1 · lo nuevo sin id nunca se pega a uno viejo del Hub');
  ok(S.repetido([{ id: 'op1', de: 'alma', texto: 'x', ts: T0 }], { id: 'op1', de: 'alma', texto: 'x', ts: T0 }) !== null, '1 · el mismo id es el mismo mensaje');
}

/* 2 · unirMensajes */
{
  const local = { de: 'yo', texto: 'Algún avance ?', ts: T0, espera: 'Algún avance ?', local: true, cid: 'l:1' };
  const pag = [{ id: 'op5', de: 'alma', texto: 'Antes', ts: new Date(T0 - 3600000).toISOString() }, { id: 'op6', de: 'yo', texto: 'Algún avance ?', ts: new Date(T0 + 2000).toISOString() }];
  const U = S.unirMensajes([local], pag);
  ok(U.length === 2 && U[0].id === 'op5' && U[1] === local && local.id === 'op6', '2 · el historial no repite lo que ya estaba (le pasa su id) y queda en orden');
  ok(S.unirMensajes(U, pag).length === 2, '2 · pedir la misma página otra vez no agrega nada');
}

/* 3 · el camino */
ok(/var id = llave\(meta\); if \(id && pintados\[id\]\) return null;/.test(SC) && /pintados = \{\}/.test(SC), '3 · el pintor nunca pinta dos veces la misma llave (pintados)');
ok(/if \(!cuerpo\) return;   \/\/ ya está pintado/.test(SC) && /var cuerpo = mensaje\("yo", ts \|\| Date\.now\(\), meta\); if \(!cuerpo\) return;/.test(SC), '3 · alma, yo y foto no pintan nada si la llave ya está');
ok(/var ya = nuevo \? null : repetido\(S\.todas\.msgs, m\);/.test(SC) && /pt\.yo\(m\.texto, tiempo\(m\), m\)/.test(SC) && /var unir = unirMensajes;/.test(SC), '3 · el chat único pasa por repetido antes de pintar y le da su llave al pintor');
ok(/yo: function \(texto\) \{[^\n]*agregar\(m, true, true\)/.test(SC), '3 · lo que escribes ahora siempre es nuevo (no se compara)');
ok(/voz: function \(de, texto, espera\)/.test(SC) && /function addMsg\(t, who, espera\)/.test(NAV) && /E\.u\.voz\(who === "a" \? "alma" : "yo", t, espera\)/.test(NAV), '3 · sa-nav le pasa al chat lo que mandó a la llamada (espera)');
ok(/addMsg\(v, "u", v\);/.test(NAV) && /w\.SAChat\.repetido\(E\.dichos, mm\)/.test(NAV), '3 · escribir con la llamada abierta marca el eco; sin el chat único, la misma regla');
ok(!/\.unir = function|var unir = function/.test(SC), '3 · no hay otra forma de juntar el historial (unirMensajes)');

/* 4 · las horas */
const nb = (x) => String(x).replace(/\u00a0/g, ' ');
ok(/^\d{1,2}:\d{2} [ap]\. m\.$/.test(nb(S.hora(T0))) && /^\d{1,2}:\d{2} [ap]\. m\.$/.test(nb(S.hora(Date.UTC(2026, 11, 2, 21, 7)))), '4 · la hora es de 12 horas, «5:30 p. m.» (Juan, 5-dic-2026: ' + nb(S.hora(T0)) + ')');
const z0 = S.zona(); S.zona('Europe/Madrid'); const hM = S.hora(T0); S.zona('America/Guatemala'); const hG = S.hora(T0); S.zona('Zona/Inventada'); const zI = S.zona(); S.zona(z0);
ok(nb(hM) === '4:04 p. m.' && nb(hG) === '9:04 a. m.' && zI === 'America/Guatemala', '4 · en la zona del administrador (Madrid 4:04 p. m., Guatemala 9:04 a. m.; una zona que no existe se ignora)');
const hoy = Date.UTC(2026, 11, 2, 18), sep = (d) => { S.zona('America/Guatemala'); const r = S.separador(hoy - d * 86400000, hoy); S.zona(z0); return r; };
ok(sep(0) === 'Hoy' && sep(1) === 'Ayer' && sep(2) === 'lunes 30 de noviembre' && /de 2025$/.test(sep(400)), '4 · el separador del día: «Hoy», «Ayer», «' + sep(2) + '» (con el año si no es este)');
ok(!/toLocale(Date|Time)?String\(/.test(SC.replace(/\/\*[\s\S]*?\*\//g, '')), '4 · sa-chat.js no arma un formateador por burbuja (usa fmt, reusado)');
ok(/var dk = msn \? diaClave\(t\) : ""/.test(SC) && !/SEP_MS/.test(SC), '4 · en el chat un separador por día (ya no cada 15 minutos)');
ok(/h = mm \? hora\(mm\._t\) : ""; if \(h\) b\.setAttribute\("data-hora", h\)/.test(SC) && /m\._t = t;/.test(SC), '4 · la hora de la burbuja es la del mensaje (la que guarda el Hub), no la de pintar');
ok(/if \(m && r\.yo\) \{[^\n]*pt\.retocar\(m\.cid, tiempo\(m\)\)/.test(SC), '4 · cuando el Hub guarda tu mensaje, la burbuja toma su hora');
ok(/\.sa-chat-burbuja\[data-hora\]::after\{ content:attr\(data-hora\); float:right/.test(CSS) && /\.sa-chat-burbuja--mia\[data-hora\]::after\{ color:rgba\(255,255,255/.test(CSS), '4 · ds/chat.css pinta la hora abajo a la derecha (blanca suave en las tuyas)');

if (fallo) process.exit(1);
console.log('Un mensaje, una vez; cada uno con su hora.');
