/* Estilo de habla de la familia (Juan, 13-dic-2026: «Alma a mi esposa Christine le tiene que hablar en inglés de Nueva
   Zelanda, con un acento kiwi muy marcado. Hacerle bromas en ese acento»). Con dobles: sin hoja ni Google, fichas de ejemplo
   sin números reales. Decisión 052 (docs/decisiones/052-estilo-de-habla-familia.md).
   1. Una sola función decide (estiloHablaDe_): por la ficha de familia, nunca por un teléfono; «ninguno» lo apaga; solo familia.
   2. El estilo kiwi trae su vocabulario, las bromas cálidas y los datos claros primero.
   3. Christine nunca recibe el español neutro: ni en el Modo Weebo por escrito ni en el agente de la familia (con o sin hoja).
   4. Un WhatsApp por encargo (mensaje_personal, programar_mensaje) a alguien con estilo no sale si no viene en su estilo.
   5. Los canales usan la misma función: la llamada (ficha y saludo), lo que pide en la llamada, la conversación personal
      y guardar_familia (para cambiarlo sin código).
   node .github/estilo-habla.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const FICHAS = {
  t1: { tel: 't1', nombre: 'Christine', tipo: 'familia', rol: 'esposa de Juan', estilo: '' },
  t2: { tel: 't2', nombre: 'Sophia', tipo: 'familia', rol: 'hija de Juan', estilo: '' },
  t3: { tel: 't3', nombre: 'Christine Proveedora', tipo: 'proveedor', rol: 'transporte', estilo: '' }
};
function caja(fichas, sinHoja) {
  const props = {}, cache = {};
  const ctx = {
    console: { log() {}, error() {}, warn() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); } }) },
    prompt_: () => '',
    contactosTodos_: () => { if (sinHoja) throw new Error('sin hoja'); return Object.keys(fichas).map(k => fichas[k]); },
    contactoFicha_: t => { if (sinHoja) throw new Error('sin hoja'); return fichas[t] || null; }
  };
  vm.createContext(ctx);
  vm.runInContext(leer('estilohabla.js'), ctx, { filename: 'estilohabla.js' });
  vm.runInContext(leer('weebo.js'), ctx, { filename: 'weebo.js' });
  return ctx;
}
const c = caja(FICHAS);

/* 1 · Una sola función */
const kc = c.estiloHablaDe_(FICHAS.t1);
ok(kc && kc.id === 'kiwi' && kc.idioma === 'en-NZ', 'Christine (ficha de familia, sin estilo escrito): inglés kiwi por defecto');
ok(c.estiloHablaDe_({ tipo: 'familia', nombre: 'Christine', estilo: 'ninguno' }) === null, '«ninguno» en su ficha lo apaga');
ok(c.estiloHablaDe_(FICHAS.t3) === null && c.estiloHablaDe_({ tipo: 'socio', nombre: 'Christine', estilo: 'kiwi' }) === null, 'Solo la familia tiene estilo: un proveedor o un socio que se llame igual, no');
ok(c.estiloHablaDe_(FICHAS.t2) === null && c.estiloHablaDe_(Object.assign({}, FICHAS.t2, { estilo: 'kiwi' })).id === 'kiwi', 'Otra persona de la familia: sin estilo hasta que su ficha lo diga');
ok(c.estiloHablaValido_('Kiwi') === 'kiwi' && c.estiloHablaValido_('ninguno') === 'ninguno' && c.estiloHablaValido_('') === '' && c.estiloHablaValido_('pirata') === null, 'guardar_familia solo acepta un estilo que existe, «ninguno» o vacío');
const EH = leer('estilohabla.js');
ok(!/\+?\d[\d\s-]{7,}\d/.test(EH.replace(/\\u0300-\\u036f/g, '')), 'estilohabla.js no tiene teléfonos: se reconoce por la ficha');

/* 2 · El estilo kiwi */
const R = kc.regla;
const PALABRAS = ['sweet as', 'chur', 'yeah nah', 'heaps', 'keen', 'stoked', 'good as gold', "she'll be right", 'munted', 'togs', 'jandals', 'chilly bin', 'dairy', 'tramping', 'bro', 'cuz', '«eh»'];
const faltan = PALABRAS.filter(p => R.indexOf(p) < 0);
ok(!faltan.length, 'El kiwi trae su vocabulario' + (faltan.length ? ' (faltan: ' + faltan.join(', ') + ')' : ''));
ok(/aunque te escriba o te hable en español/.test(R) && /Nueva Zelanda/.test(R), 'Siempre en inglés de Nueva Zelanda, aunque le hablen en español');
ok(/Bromea/.test(R) && /nunca grosero ni burlándote/.test(R), 'Bromas ligeras y cálidas, nunca groseras ni burlándose del acento');
ok(/fechas, horas, montos, trámites y pasos/.test(R) && /nunca cambia un dato/.test(R), 'Los datos importantes, claros y exactos primero: el chiste va alrededor');
ok(/^Kia ora, Christine!/.test(c.estiloHablaSaludo_(FICHAS.t1)) && c.estiloHablaSaludo_(FICHAS.t2) === '', 'El saludo de la llamada en kiwi, solo para quien tiene el estilo');

/* 3 · Nunca el español neutro para Christine */
const NEUTRO = /neutro latinoamericano/;
ok(!NEUTRO.test(c.weeboAcento_(0, false, kc)) && /Nueva Zelanda/.test(c.weeboAcento_(3, false, kc)), 'weeboAcento_ con su estilo: kiwi en vez del neutro, en cualquier nivel');
ok(NEUTRO.test(c.weeboAcento_(2, false)) && NEUTRO.test(c.weeboAcento_(2, false, null)), 'Sin estilo, el neutro de siempre');
const msg = c.weeboBloque_({ contexto: 'familia', estilo: kc, texto: 'jaja', historial: ['hola', 'jaja'] });
const lineaAcento = (msg.match(/ACENTO[^\n]*/) || [''])[0];
ok(/Nueva Zelanda/.test(lineaAcento) && !NEUTRO.test(lineaAcento) && !/España/.test(lineaAcento), 'Modo Weebo por escrito con Christine: su línea de acento es kiwi, ni neutro ni España');
const famAg = c.weeboVozBloque_(true);
ok(/Con Christine: inglés de Nueva Zelanda/.test(famAg) && /con Juan, español neutro/.test(famAg) && famAg.indexOf(c.WEEBO_ACENTO_NEUTRO_) < 0, 'Agente de la familia: neutro solo con Juan; con Christine, kiwi');
ok(!/Con Sophia/.test(famAg), 'Agente de la familia: quien no tiene estilo no aparece');
const sin = caja(FICHAS, true);
ok(/Con Christine: inglés de Nueva Zelanda/.test(sin.weeboVozBloque_(true)), 'Sin la hoja (falla Contactos): Christine sigue en kiwi');
const apagada = caja({ t1: Object.assign({}, FICHAS.t1, { estilo: 'ninguno' }) });
ok(!/Con Christine/.test(apagada.weeboVozBloque_(true)), 'Si Juan lo apaga en su ficha, el agente de la familia vuelve al neutro con ella');
ok(/MEDICIÓN EN LA LLAMADA \(familia/.test(famAg), 'El resto de la medición de la familia sigue igual');

/* 4 · Los envíos por encargo */
const neg = c.estiloHablaExigir_('t1', { texto: 'Hola Christine, Juan llega a las 8.' });
ok(neg && neg.ok === false && neg.falta_estilo && /NO SALIÓ/.test(neg.error) && /estilo = "kiwi"/.test(neg.error) && /sweet as/.test(neg.error), 'A Christine sin estilo: no sale y Alma recibe la regla para reescribirlo');
ok(c.estiloHablaExigir_('t1', { estilo: 'kiwi' }) === null, 'Con estilo = kiwi: sale');
ok(c.estiloHablaExigir_('t2', {}) === null && c.estiloHablaExigir_('t3', {}) === null && c.estiloHablaExigir_('x', {}) === null, 'A quien no tiene estilo: sale como siempre');
ok(caja(FICHAS, true).estiloHablaExigir_('t1', {}) === null, 'Sin la hoja no se traba ningún envío');
const A = leer('agente.js');
const tramo = (a, b) => A.slice(A.indexOf(a), A.indexOf(b, A.indexOf(a) + 1));
ok(/estiloHablaExigir_\(numP, inp\)/.test(tramo("case 'mensaje_personal':", 'personalEnviar_(')), 'mensaje_personal revisa el estilo antes de enviar');
ok(/estiloHablaExigir_\(telP, inp\)/.test(tramo("case 'programar_mensaje':", 'progCrear_(')), 'programar_mensaje revisa el estilo antes de programar');
ok(/estilo: AG_ESTILO_/.test(tramo("T('mensaje_personal'", "T('proyectos_personales'")) && /estilo: \{ type: 'string' \}/.test(tramo("T('programar_mensaje'", "['texto', 'cuando', 'tipo']")), 'mensaje_personal y programar_mensaje tienen el parámetro estilo');

/* 5 · Los canales y guardar_familia */
const gf = tramo("T('guardar_familia'", "T('dar_acceso_mi_ayudante'");
ok(/estilo: s\('Estilo de habla: kiwi/.test(gf) && /\['nombre'\]\)/.test(gf), 'guardar_familia acepta estilo (Juan: «a Christine háblale así»), con solo el nombre');
ok(Object.keys(c.ESTILOS_HABLA_).every(k => gf.indexOf(k) >= 0), 'La descripción de guardar_familia nombra todos los estilos que existen');
const gfc = tramo("case 'guardar_familia':", "case 'mejora_para_claude':");
ok(/estiloHablaValido_\(inp\.estilo\)/.test(gfc) && /estilo: estF/.test(gfc), 'guardar_familia valida y guarda el estilo en la ficha');
const V = leer('voz.js');
const vf = V.slice(V.indexOf("} else if (tipo === 'familia') {"), V.indexOf("} else if (tipo === 'propietario') {"));
ok(/estiloHablaBloque_\(fEst\)/.test(vf) && /estiloHablaSaludo_\(fEst\)/.test(vf), 'La llamada: su ficha y su saludo llevan el estilo');
ok(/estiloHablaTel_\(tel\)/.test(V.slice(V.indexOf('function vozFamilia_'), V.indexOf('function vozFamilia_') + 1500)), 'Lo que pide en la llamada se le manda en su estilo');
const P = leer('contacto.js');
ok(/estiloHablaBloque_\(contactoFicha_\(wa\)\)/.test(P.slice(P.indexOf('function personalEntrante_'), P.indexOf('function personalObjetivo_'))), 'La conversación personal por WhatsApp sigue en su estilo');
ok(/weeboVozBloque_\(true\)/.test(leer('familia.js')), 'El agente de la familia usa el bloque con los estilos');
const C = leer('contactos.js');
ok(/'origen', 'estilo'\]/.test(C) && /contactosCabAsegurar_\(sh\)/.test(C), 'La ficha de Contactos tiene la columna «estilo»');

process.exit(fallo);
