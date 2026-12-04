/* Prueba del idioma de la respuesta al huésped (apps-script/Código.js: idiomaDe_ y contencion_; Juan, 2-dic-2026).
   Lo que pasó: una huésped escribió «buenos días, toda vía no va agua caliente» y la respuesta automática salió en inglés.
   idiomaDe_ no encontraba ninguna de sus palabras, el idioma caía al de la reserva (zh) y contencion_, que solo tiene ES, EN
   y PT, eligió EN. Revisa que:
   1. el idioma sale de lo que ESCRIBIÓ el huésped (palabras y, si no hay, sus letras: ñ, ¿, ¡, tildes);
   2. con el idioma de su mensaje, la contención sale en ese idioma aunque la reserva diga otro (zh).
   Con dobles, sin Google. node .github/idioma-huesped.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const trozo = (re, nombre) => { const m = cod.match(re); if (!m) { ok(false, 'no encontré ' + nombre + ' en Código.js'); process.exit(1); } return m[0]; };

const ctx = { console, String, Array, Math, prompt_: () => '', variantes_: () => [] };
vm.createContext(ctx);
vm.runInContext(trozo(/^function idiomaDe_\(t\) \{[\s\S]*?\n\}/m, 'idiomaDe_'), ctx);
vm.runInContext(trozo(/^const CONTENCION_BANCO_ = \{[\s\S]*?\n\};/m, 'CONTENCION_BANCO_').replace(/^const /, 'var '), ctx);
vm.runInContext(trozo(/^function contencionPool_[^\n]*/m, 'contencionPool_'), ctx);
vm.runInContext(trozo(/^function contencion_\([\s\S]*?\n\}/m, 'contencion_'), ctx);

/* ── 1. El idioma de lo que escribió ── */
[['buenos días, toda vía no va agua caliente', 'es'], ['todavía no hay agua caliente', 'es'], ['buenos días', 'es'], ['¿Wifi?', 'es'],
  ['hola, no funciona el wifi', 'es'], ['No hot water', 'en'], ['Hi, the wifi is not working', 'en'], ['Olá, obrigado', 'pt']
].forEach(([t, l]) => ok(ctx.idiomaDe_(t) === l, '«' + t + '» → ' + l + ' (salió ' + JSON.stringify(ctx.idiomaDe_(t)) + ')'));
ok(ctx.idiomaDe_('你好') === '' && ctx.idiomaDe_('') === '', 'sin señal (otro alfabeto o vacío): vacío, y manda el idioma de la reserva');

/* ── 2. La contención en su idioma, aunque la reserva diga zh ── */
{
  const idioma = ctx.idiomaDe_('buenos días, toda vía no va agua caliente') || 'zh';   // como en Código.js: lo que escribió, si no, la reserva
  const t = ctx.contencion_(idioma, [], '');
  ok(ctx.CONTENCION_BANCO_.ES.indexOf(t) >= 0, 'huésped que escribe en español, reserva zh: la contención sale en español («' + t.slice(0, 40) + '…»)');
  ok(ctx.CONTENCION_BANCO_.EN.indexOf(ctx.contencion_('en', [], '')) >= 0, 'en inglés, en inglés');
}
/* ── 3. Cableado: el idioma de la respuesta sale primero del último mensaje del huésped ── */
ok(/const idiomaCtx = idiomaDe_\(ultGuest && ultGuest\.texto\) \|\| idiomaRes \|\| 'es';/.test(cod), 'el contexto usa primero el idioma de su último mensaje y después el de la reserva');
process.exit(fallo);
