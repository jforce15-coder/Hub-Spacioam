/* Prueba de la Pregunta sugerida (Juan, 12-dic-2026; apps-script/sugerida.js, js/sa-chat.js, ds/chat.css). Con dobles, sin Google.
   1. La etiqueta [[sugerida: …]] sale del texto (nunca se ve ni se oye) y la pregunta queda limpia: corta, sin enlaces.
   2. Solo internos (audiencias principal y equipo) y solo en el chat de texto (hub o app); con el Modo clásico, no con Juan;
      nunca con la familia (herramientas limitadas), asociados ni externos.
   3. Sale de la MISMA respuesta: la regla va en el prompt del turno, agCerrarTurno_ la saca y opProcesar_ la pone en la
      respuesta solo si la persona la ve; sugerida.js no llama al modelo.
   4. La página pinta UNA ficha al final del hilo con r.sugerida, que se va al llegar otro mensaje o al escribir.
   node .github/pregunta-sugerida.js [raíz del repo] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error file=apps-script/sugerida.js::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');
const SUG = leer('apps-script/sugerida.js'), AGE = leer('apps-script/agente.js'), COD = leer('apps-script/Código.js');
const SC = leer('js/sa-chat.js'), CSS = leer('ds/chat.css'), NAV = leer('js/sa-nav.js');
const sacar = (src, nombre) => { const i = src.indexOf('function ' + nombre + '('); if (i < 0) return ''; const j = src.indexOf('\n}\n', i); return src.slice(i, j + 3); };

function caja(o) {
  o = o || {};
  const ctx = { console: { log() {}, error() {} }, String, Number, Object, Array, RegExp, JSON, Math,
    AGENTE_PERMITIDAS_: o.familia ? ['buscar'] : null,
    audienciaDe_: q => o.aud || (q.adm && q.adm.principal ? 'principal' : 'equipo'),
    clasicoActivo_: () => !!o.clasico };
  vm.createContext(ctx); vm.runInContext(SUG, ctx, { filename: 'sugerida.js' });
  return ctx;
}
const JUAN = { email: 'juan@x.test', principal: true }, GABI = { email: 'gabi@x.test', principal: false };

/* 1 · sacar la etiqueta */
{ const c = caja();
  const r = c.sugeridaSacar_('Hoy llegan dos huéspedes a Mónaco.\n\n[[sugerida: ¿A qué hora llega el primero?]]\n[[esfera: Propósito · Huéspedes]]');
  ok(r.sugerida === '¿A qué hora llega el primero?' && !/sugerida/.test(r.texto) && /\[\[esfera/.test(r.texto) && /^Hoy llegan/.test(r.texto), '1 · [[sugerida: …]] sale del texto y deja las otras etiquetas para su dueño');
  ok(c.sugeridaSacar_('Listo.').sugerida === '' && c.sugeridaSacar_('Listo.').texto === 'Listo.', '1 · sin etiqueta no hay pregunta y el texto no cambia');
  ok(c.sugeridaSacar_('Ok.\n[[sugerida: ' + 'x'.repeat(61) + '?]]').sugerida === '' && !/sugerida/.test(c.sugeridaSacar_('Ok.\n[[sugerida: ' + 'x'.repeat(61) + '?]]').texto), '1 · más de 60 caracteres: no sale (y la etiqueta igual se quita)');
  ok(c.sugeridaSacar_('Ok.\n[[sugerida: ¿Abro https://x.com?]]').sugerida === '', '1 · con un enlace: no sale');
  ok(c.sugeridaSacar_('Ok.\n[[sugerida: «¿cómo va la limpieza de B7?»]]').sugerida === '¿cómo va la limpieza de B7?', '1 · sin comillas ni espacios de más');
  ok(c.sugeridaSacar_('Ok. [[ sugerida : ¿Y mañana? ]]').sugerida === '¿Y mañana?', '1 · acepta espacios dentro de la etiqueta'); }

/* 2 · quién la ve */
{ ok(caja().sugeridaPermitida_(JUAN, 'hub') && caja().sugeridaPermitida_(JUAN, 'app'), '2 · el administrador principal la ve en el chat del Hub y de la app');
  ok(caja().sugeridaPermitida_(GABI, 'app'), '2 · el equipo interno también');
  ok(['llamada', 'calle', 'whatsapp', 'segundo_plano', ''].every(k => !caja().sugeridaPermitida_(JUAN, k)), '2 · en la llamada, el Modo calle, WhatsApp y segundo plano, no');
  ok(!caja({ aud: 'asociado' }).sugeridaPermitida_(GABI, 'hub') && !caja({ aud: 'externo' }).sugeridaPermitida_(GABI, 'hub'), '2 · asociados y externos, nunca');
  ok(!caja().sugeridaPermitida_(null, 'hub'), '2 · sin sesión, no');
  ok(!caja({ familia: true }).sugeridaPermitida_(JUAN, 'hub'), '2 · con las herramientas de la familia, no');
  ok(!caja({ clasico: true }).sugeridaPermitida_(JUAN, 'hub') && caja({ clasico: true }).sugeridaPermitida_(GABI, 'hub'), '2 · Modo clásico: no con Juan; con el equipo no cambia nada (clasico.js)');
  ok(caja().sugeridaRegla_(JUAN, 'hub') === caja().SUGERIDA_REGLA_ && caja().sugeridaRegla_(JUAN, 'llamada') === '' && caja({ clasico: true }).sugeridaRegla_(JUAN, 'hub') === '', '2 · la regla va al prompt solo si la persona la ve');
  const c = caja(), ag = { sugerida: '¿Cómo van los prototipos del Recetario?' };
  ok(c.sugeridaDelTurno_(JUAN, 'hub', ag, {}) === ag.sugerida, '2 · en la respuesta del chat, la pregunta');
  ok(c.sugeridaDelTurno_(JUAN, 'hub', ag, { borrador: {} }) === '' && c.sugeridaDelTurno_(GABI, 'hub', ag, { paraJuan: true }) === '' && c.sugeridaDelTurno_(JUAN, 'hub', ag, { claude: {} }) === '', '2 · si el turno fue un pedido a Claude o se le pasó a Juan, no');
  ok(caja({ aud: 'externo' }).sugeridaDelTurno_(GABI, 'hub', ag, {}) === '' && c.sugeridaDelTurno_(JUAN, 'llamada', ag, {}) === '', '2 · aunque el modelo la escriba, a quien no la ve no le llega'); }

/* 3 · la misma respuesta, sin otra llamada */
{ const cierre = sacar(AGE, 'agCerrarTurno_');
  ok(/sugeridaSacar_\(final\)/.test(cierre) && cierre.indexOf('sugeridaSacar_') < cierre.indexOf('chatSacarEtiqueta_') && /sugerida: sg\.sugerida/.test(cierre), '3 · agCerrarTurno_ saca [[sugerida: …]] antes que lo demás y la devuelve');
  const op = sacar(AGE, 'opAgente_');
  ok(/turno \+= sugeridaRegla_\(adm, canal\)/.test(op) && op.indexOf('sugeridaRegla_') < op.indexOf("system += turno"), '3 · la regla va en el prompt de este turno (después del corte de la caché)');
  ok(/sugeridaDelTurno_\(adm, canal, ag, turno\)/.test(sacar(COD, 'opProcesar_')) && /out\.sugerida = sug/.test(sacar(COD, 'opProcesar_')), '3 · opProcesar_ la pone en la respuesta de opEnviar solo por sugeridaDelTurno_');
  ok(!/claude_\(|claudeTools_\(|UrlFetchApp/.test(SUG.replace(/\/\*[\s\S]*?\*\//g, '')), '3 · sugerida.js no llama al modelo (sale de la misma respuesta)');
  ok(/\[\[sugerida: <pregunta>\]\]/.test(SUG) && /SUGERIDA_MAX_ = 60/.test(SUG) && /como si ella lo preguntara/.test(SUG) && /herramientas/.test(SUG), '3 · la regla pide una pregunta corta, como si la persona la hiciera, y que Alma pueda contestar'); }

/* 4 · la ficha en la página */
{ ok(/if \(r\.sugerida && !esperando && !r\.seguira\) sugPoner\(r\.sugerida\)/.test(SC), '4 · el chat pinta la ficha con r.sugerida, solo con la última respuesta');
  ok(/sugQuitar\(\);\s+\/\/ llegó otro mensaje/.test(SC) && /doc\.addEventListener\("input"/.test(SC), '4 · se va al llegar otro mensaje o al escribir');
  ok(/className = "sa-chat-sugerida"/.test(SC) && /b\.textContent = sug\.texto/.test(SC) && !/innerHTML = sug/.test(SC), '4 · una sola ficha, con la pregunta como texto (nunca HTML)');
  ok(/o\.alElegir\(t\); else u\.enviar\(t\)/.test(SC), '4 · tocarla la manda como si la hubieras escrito');
  ok(/\.sa-chat-sugerida\{[^}]*align-self:flex-end/.test(CSS) && /\.sa-chat-sugerida\{[^}]*border:1px solid var\(--chat-borde-cuadro\)/.test(CSS) && /prefers-reduced-motion: reduce\)\{ \.sa-chat-sugerida\{ animation:none/.test(CSS), '4 · ds/chat.css: a la derecha, borde fino, sin movimiento si se pide menos');
  ok(/var CHAT_V = "2026-12-(?:1[2-9]|[23]\d)/.test(NAV) || /var CHAT_V = "202[7-9]/.test(NAV), '4 · sa-nav.js pide la versión nueva de sa-chat.js y chat.css'); }

process.exit(fallo);
