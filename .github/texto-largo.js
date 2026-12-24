/* Prueba: un texto largo de Juan llega entero a Alma y a Claudio (Juan, 21-dic-2026: «en mi último texto estaban incluidas
   las notas, después de "Notas:"»; se perdía lo que pasaba de 4000 caracteres). Revisa:
   · literal.js: lo escrito va entero hasta LITERAL_ESCRITO_MAX_ (principio y final si es más largo); lo de una llamada sigue con su corte.
   · chat.js: el borrador para Claudio guarda un texto largo en trozos que caben en una propiedad (9 KB) y lo lee igual.
   · Código.js: el WhatsApp de un administrador se guarda hasta 45 000 (cabe en una celda), no con 4000.
   node .github/texto-largo.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

/* Propiedades del script en memoria, con el límite real de 9 KB por valor. */
const props = {};
const P = {
  getProperty: k => (k in props ? props[k] : null),
  setProperty: (k, v) => { if (Buffer.byteLength(String(v), 'utf8') > 9216) throw new Error('propiedad de más de 9 KB: ' + k); props[k] = String(v); },
  setProperties: o => Object.keys(o).forEach(k => P.setProperty(k, o[k])),
  deleteProperty: k => { delete props[k]; },
  getKeys: () => Object.keys(props)
};
const ctx = { console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date,
  PropertiesService: { getScriptProperties: () => P } };
vm.createContext(ctx);
vm.runInContext(leer('literal.js'), ctx);
/* De chat.js solo lo del borrador: sus constantes y funciones de propiedades. */
const chat = leer('chat.js');
const trozo = (re) => { const m = re.exec(chat); if (!m) { ok(false, 'chat.js: falta ' + re); return ''; } return m[0]; };
vm.runInContext([
  trozo(/var CLAUDE_BORR_PROP_ = [^\n]*/),
  trozo(/var CLAUDE_BORR_MAX_ = [^\n]*/),
  trozo(/function claudeBorradorLeer_\(email\) \{[\s\S]*?\n\}/),
  trozo(/function claudeBorradorGuardar_\(email, b\) \{[\s\S]*?\n\}/),
  trozo(/function claudeBorrPropLeer_\(P, email\) \{[\s\S]*?\n\}/),
  trozo(/function claudeBorrPropEscribir_\(P, email, b\) \{[\s\S]*?\n\}/)
].join('\n'), ctx);

/* Unas notas como las de Juan: instrucción arriba, «Notas:» y luego mucho texto con tildes. */
const instr = 'ALMA, te comparto un texto con todas mis notas. Organízalas por temas, con títulos.\n\nNotas:\n\n';
const nota = i => (i + 1) + '. Idea número ' + (i + 1) + ': qué pasaría si las personas pudieran publicar un problema y ganar algo por resolverlo… ¿Cómo?\n\n';
let notas = instr; for (let i = 0; notas.length < 12000; i++) notas += nota(i);
const finNotas = notas.trim().slice(-60);

const lit = ctx.literalCortar_(notas, true);
ok(lit.indexOf('ALMA, te comparto') === 0, 'lo escrito conserva el principio (la instrucción)');
ok(lit.slice(-60) === finNotas, 'lo escrito llega hasta la última nota (' + lit.length + ' de ' + notas.trim().length + ')');
ok(ctx.literalDeJuan_(notas) === lit, 'literalDeJuan_ en el chat o WhatsApp usa el corte de lo escrito');

let enorme = instr; for (let i = 0; enorme.length < 50000; i++) enorme += nota(i);
const litE = ctx.literalCortar_(enorme, true);
ok(litE.length <= ctx.LITERAL_ESCRITO_MAX_, 'uno enorme queda en LITERAL_ESCRITO_MAX_ (' + litE.length + ')');
ok(litE.indexOf('ALMA, te comparto') === 0 && litE.slice(-60) === enorme.trim().slice(-60), 'uno enorme guarda el principio y el final');

const dicho = 'x'.repeat(5000) + ' y lo que pido es esto';
const litV = ctx.literalCortar_(dicho);
ok(litV.length === ctx.LITERAL_MAX_ && /lo que pido es esto$/.test(litV), 'lo de una llamada sigue con su corte (lo último que dijo)');

/* El borrador: se guarda en trozos y se lee igual. */
const correo = 'principal@ejemplo.com';
ctx.claudeBorradorGuardar_(correo, { t: Date.now(), partes: [notas.trim()], literal: [lit], ult: '' });
const b = ctx.claudeBorradorLeer_(correo);
ok(b && b.partes[0] === notas.trim(), 'el borrador guarda el texto largo entero');
ok(b && b.literal[0] === lit, 'el borrador guarda sus palabras enteras');
ok(Object.keys(props).some(k => k.indexOf('CLAUDE_BORRT_') === 0), 'el texto largo va en trozos');
ok(!Object.keys(props).some(k => k.indexOf('CLAUDE_BORRT_') === 0 && k.indexOf('CLAUDE_BORRADOR_') === 0), 'un trozo no se confunde con un borrador');
ctx.claudeBorradorGuardar_(correo, { t: Date.now(), partes: ['Un pedido corto'], ult: '' });
ok(ctx.claudeBorradorLeer_(correo).partes[0] === 'Un pedido corto' && !Object.keys(props).some(k => k.indexOf('CLAUDE_BORRT_') === 0), 'al quedar corto, los trozos viejos se borran');
ctx.claudeBorradorGuardar_(correo, { t: Date.now(), partes: [notas.trim()], ult: '' });
ctx.claudeBorradorGuardar_(correo, null);
ok(!Object.keys(props).length, 'borrar el borrador borra también sus trozos');

/* El WhatsApp del administrador se guarda entero. */
const cod = leer('Código.js');
ok(/'in', celdaTexto_\(\(reenv [^\n]*\.slice\(0, 45000\)\), s_\(m\.id\), 'op:'/.test(cod), 'Código.js: el WhatsApp de un administrador se guarda entero (45 000, no 4000)');

process.exit(fallo);
