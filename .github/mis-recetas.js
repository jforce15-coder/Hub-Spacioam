/* Mis recetas (Juan, 31-dic-2026; specs/2026-12-31-mis-recetas). Decisión 262 (docs/decisiones/262-mis-recetas.md).
   Corre apps-script/misrecetas.js con dobles de Google y del modelo, y los textos de js/alma-cocina-misrecetas.js. Cuida:
   1. que lo que la persona no dijo no aparezca (tiempos, cantidades, grados, porciones), aunque el modelo lo invente;
   2. que carne molida, ave y huevo lleven su temperatura segura en una línea, y lo que no lo es, no;
   3. que «le faltó…» cambie solo eso, lo enseñe y no pierda nada sin preguntar;
   4. que nada se guarde ni se borre sin el sí en otro mensaje, que ese sí salga de las palabras de la persona, después de la pregunta y solo para lo que esperaba (en la llamada, de la transcripción);
   5. que cada persona vea solo lo suyo y que un fallo al leer nunca escriba encima;
   6. que la foto y su letrero vayan juntos, y que el robot no duplique ni pise una que ya existe, y que buscar en todo no entre en su carpeta;
   7. que la página no guarde recetas en el aparato y que el ambiente «calle» respete «reducir movimiento».
   node .github/mis-recetas.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = process.argv[2] || path.join(__dirname, '..'), leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const J = (x) => JSON.parse(JSON.stringify(x)), FOTO = 'data:image/jpeg;base64,QUJD';

function caja() {
  const props = {}, arch = {}, cache = {}; let n = 0;
  const f = (id) => ({ getId: () => id, getName: () => arch[id].nom, getBlob: () => { if (!arch[id] || arch[id].roto) throw new Error('Drive no contesta'); return { getDataAsString: () => arch[id].txt, getContentType: () => 'image/jpeg', getBytes: () => [65] }; },
    setContent: (t) => { arch[id].txt = t; arch[id].veces++; }, setTrashed: () => { arch[id].basura = true; } });
  const c = { console: { error() {}, log() {} }, JSON, Math, Date, String, Number, Object, Array, RegExp, Error, isNaN, isFinite, AGENTE_TEXTO_: '', AGENTE_CANAL_: 'chat', AGENTE_FOTOS_: [], PARA_ALMA_CANAL_: 'para_alma',
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) },
    Utilities: { getUuid: () => ('0000000' + (++n)).slice(-8) + '-0000', newBlob: (b, t, nom) => ({ foto: 1, nom }), base64Decode: () => [65], base64Encode: () => 'QUJD' },
    DriveApp: { getFoldersByName: () => { let k = 0; return { hasNext: () => k < 1, next: () => { k++; return { getId: () => 'carpetaRec' }; } }; }, getRootFolder: () => ({ getFoldersByName: () => ({ hasNext: () => true, next: () => ({ createFile: (a, t) => { const id = 'f' + (++n); arch[id] = { txt: t || '', nom: a.nom || a, veces: 0 }; return f(id); } }) }) }), getFileById: (id) => { if (!arch[id] || arch[id].perdida) throw new Error('no está'); return f(id); } },
    candadoTomar_: () => () => {}, dicho: null, envioPalabrasTurno_: () => (c.dicho === null ? c.AGENTE_TEXTO_ : c.dicho), pagarPrincipal_: () => ({ email: 'ana@prueba.test' }), opFilas_: () => c.filas, filas: [], modelo: null, pedidos: [],
    claude_: (m, max, sys, user) => { c.pedidos.push(user); return typeof c.modelo === 'string' ? c.modelo : JSON.stringify(c.modelo); } };
  vm.createContext(c); ['cocinamia', 'misrecetas'].forEach((a) => vm.runInContext(leer('apps-script/' + a + '.js'), c));
  c.props = props; c.arch = arch; c.cache = cache; return c;
}
const ANA = { email: 'ana@prueba.test' }, LUIS = { email: 'luis@prueba.test' };
const BASE = { nombre: 'Quesadillas', porciones: 0, ingredientes: [{ n: 'Tortillas', c: '6' }, { n: 'Queso', c: '' }, { n: 'Aceite', c: '' }], pasos: [{ t: 'Calienta la sartén', d: 'Con aceite.' }, { t: 'Dora', d: 'Dora las tortillas con queso.' }], nota: '' };

/* 1 · Nada inventado */
let c = caja(); c.modelo = { nombre: 'Quesadillas', porciones: 4, ingredientes: [{ n: 'Tortillas', c: '6' }, { n: 'Queso', c: '200 g' }, { n: 'Aceite', c: '2 cucharadas' }],
  pasos: [{ t: 'Calienta', d: 'Calienta la sartén a 180 °C durante 5 minutos.' }, { t: 'Dora', d: 'Dora 3 minutos por lado, hasta que el queso se derrita.' }], nota: '' };
let a = c.rmiArmar_('Hice quesadillas con seis tortillas, queso y aceite. Las doré tres minutos por lado.');
ok(a.ok && a.receta.porciones === 0 && a.receta.ingredientes[1].c === '' && a.receta.ingredientes[2].c === '', 'las cantidades y porciones que no dijo quedan sin decir');
ok(a.receta.ingredientes[0].c === '6' && /3 minutos por lado/.test(a.receta.pasos[1].d), 'lo que sí dijo («seis», «tres minutos») se conserva');
ok(!/180|5 min|°/.test(a.receta.pasos[0].d) && /^Calienta la sartén/.test(a.receta.pasos[0].d), 'el tiempo y los grados inventados se quitan sin romper la frase: «' + a.receta.pasos[0].d + '»');
ok(c.rmiDuracion_('Hornea treinta y cinco minutos') === '35′' && c.rmiDuracion_('Deja hora y media') === '1 h 30′' && c.rmiDuracion_('2 min y luego 3 min') === '' && c.rmiDuracion_('Dora bien') === '', 'el tiempo del paso sale del texto y solo si es uno');
c.modelo = { nombre: 'X', porciones: 3, ingredientes: [{ n: 'Arroz', c: '' }], pasos: [{ t: 'Hierve', d: 'Hierve el arroz.' }] };
ok(c.rmiArmar_('Arroz hervido para tres personas').receta.porciones === 3 && c.rmiArmar_('Arroz hervido tres minutos').receta.porciones === 0, 'las porciones valen solo si habló de porciones');
c.modelo = '{"no":true}'; ok(!c.rmiArmar_('¿Qué tiempo hace hoy?').ok, 'lo que no es una receta no se guarda como receta');
c.modelo = ''; ok(!c.rmiArmar_('Unos huevos con jamón').ok, 'si el modelo no contesta, lo dice');

/* 2 · Temperatura segura */
const seg = (n, ...i) => c.rmiSegura_(c.rmiLimpia_({ nombre: n, ingredientes: i.map((x) => ({ n: x })), pasos: [{ t: 'Cocina', d: 'Cocina en la sartén' }] }));
[['Hamburguesa', 'Tortas de carne', /molida 71/], ['Burger de la casa', 'Carne', /molida 71/], ['Tacos', 'Carne molida de res', /molida 71/], ['Pasta', 'Albóndigas', /molida 71/], ['Guiso', 'Pechuga de pollo', /ave 74/], ['Cena', 'Muslos de pavo', /ave 74/], ['Desayuno', '2 huevos', /huevo 71/]]
  .forEach(([n, i, rx]) => ok(rx.test(seg(n, i)) && !/\n/.test(seg(n, i)), 'lleva su temperatura: ' + n + ' con ' + i.toLowerCase()));
[['Sopa', 'Caldo de pollo'], ['Hamburguesa vegetariana', 'Lentejas'], ['Hamburguesa de salmón', 'Salmón'], ['Sándwich', 'Jamón de pavo'], ['Pastel', 'Torta de chocolate'], ['Tostadas', 'Pan para hamburguesa'], ['Bistec', 'Lomo de res']]
  .forEach(([n, i]) => ok(seg(n, i) === '', 'no la lleva: ' + n + ' con ' + i.toLowerCase()));
ok(/ave 74/.test(seg('Hamburguesa de pollo', 'Pollo molido')) , 'la hamburguesa de pollo lleva la del ave');
const vista = c.rmiVista_(Object.assign(c.rmiLimpia_({ nombre: 'Hamburguesa', ingredientes: [{ n: 'Carne molida' }], pasos: [{ t: 'Tuesta', d: 'El pan al horno.' }, { t: 'Cocina la carne', d: 'En la sartén.' }, { t: 'Lo fresco', d: 'Con aguacate.' }] }), { id: 'mia-aaaaaaaa' }));
ok(vista.seguraPaso === 1, 'la línea va en el paso donde se cocina la carne');
ok(vista.pasos[0].herr === 'horno' && vista.pasos[2].acc === '' && vista.minutos === 0, 'los dibujos salen del texto, «aguacate» no es agua y no hay minutos inventados');

/* 3, 4 y 5 · Por el chat */
c = caja(); /* Un turno del chat como de verdad: lo que Alma preguntó en el turno anterior queda escrito antes de lo que la persona dice ahora. */
let reloj = 0, porDecir = ''; const alma = (t) => c.filas.push({ de: 'alma', texto: t, ts: 't' + (++reloj) });
const otroMensaje = () => { c.AGENTE_TEXTO_ = '(otro)'; };   // el que sigue es un mensaje nuevo aunque diga lo mismo
const ctx = { hechas: [] }, chat = (adm, texto, inp) => {
  if (texto !== c.AGENTE_TEXTO_) { if (porDecir) alma(porDecir); porDecir = ''; c.filas.push({ de: 'yo', texto, ts: 't' + (++reloj) }); }
  c.AGENTE_TEXTO_ = texto; const x = c.rmiHerramienta_(adm, inp, ctx), m = /«(¿[^»]*)»/.exec(x.nota || ''); porDecir = !x.falta_confirmar ? 'Listo.' : m ? m[1] : porDecir; return x; };
c.modelo = J(BASE); let r = chat(ANA, 'Guarda esta receta: seis tortillas, queso, aceite', { que: 'contar', palabras: 'seis tortillas, queso, aceite' });
ok(r.falta_confirmar && /Quesadillas/.test(r.receta) && !Object.keys(c.props).length, 'contarla la enseña y no la guarda');
ok(chat(ANA, 'Guarda esta receta: seis tortillas, queso, aceite', { que: 'contar', confirmado: true }).falta_confirmar && !Object.keys(c.props).length, 'el sí en el mismo mensaje no cuenta');
r = chat(ANA, 'Sí', { que: 'contar', confirmado: true });
ok(r.guardada && /#receta=mia-/.test(r.enlace) && ctx.hechas[0].tipo === 'receta', 'con su sí queda guardada, con su enlace');
ok(c.rmiLeer_(ANA.email).length === 1 && c.rmiLeer_(LUIS.email).length === 0 && !/ana@/.test(c.arch[c.props['COCINA_RECETAS:ana@prueba.test']].nom), 'es solo de quien la contó, y el archivo no lleva su correo');
const conSal = J(BASE); conSal.ingredientes.push({ n: 'Sal', c: 'un poco' }); conSal.pasos[1].d += ' Un poco de sal.';
c.modelo = conSal; r = chat(ANA, 'A mi receta le faltó un poco de sal', { que: 'cambiar', palabras: 'le faltó un poco de sal' });
ok(r.guardada && r.cambios.length === 2 && /Agregué: Sal/.test(r.cambios[0]) && c.rmiLeer_(ANA.email)[0].ingredientes.length === 4, 'le faltó…: se corrige sin contarla otra vez y dice qué cambió');
ok(/receta_actual/.test(c.pedidos[c.pedidos.length - 1]), 'el modelo recibe la receta que ya estaba');
const perdida = J(conSal); perdida.ingredientes.shift(); perdida.nota = 'Con salsa';
c.modelo = perdida; r = chat(ANA, 'Ponle de nota: con salsa', { que: 'cambiar', palabras: 'ponle de nota: con salsa' });
ok(r.falta_confirmar && c.rmiLeer_(ANA.email)[0].ingredientes.length === 4, 'si el cambio perdería algo que no pidió, pregunta antes');
r = chat(ANA, 'Borra esa receta', { que: 'borrar', cual: 'quesadillas' });
ok(r.falta_confirmar && chat(ANA, 'Borra esa receta', { que: 'borrar', confirmado: true }).falta_confirmar && c.rmiLeer_(ANA.email).length === 1, 'borrar pregunta y no acepta el sí del mismo mensaje');
ok(chat(ANA, 'Sí, bórrala', { que: 'borrar', confirmado: true }).borrada && c.rmiLeer_(ANA.email).length === 0, 'con su sí, se borra');
/* La foto del plato, y volver atrás de verdad: el último cambio entero, foto incluida */
const conFoto = () => { vacia(); c.cocinaApi_(ANA, { que: 'receta_guardar', id: 'mia-abcd1234', receta: BASE, foto: FOTO, mini: FOTO }); return primera().foto; }, llega = (t, inp) => { const f = 'fotofotofotofotofoto1'; c.arch[f] = { txt: '', veces: 0 }; c.AGENTE_FOTOS_ = ['https://drive.google.com/uc?id=' + f]; const x = chat(ANA, t, Object.assign({ que: 'cambiar', cual: 'quesadillas', palabras: t }, inp)); c.AGENTE_FOTOS_ = []; return x; };
const salsa = J(BASE); salsa.ingredientes.push({ n: 'Salsa', c: '' }); const basura = (f) => !!c.arch[f].basura;
const FOTOS = () => {
  ['Le faltó esta salsa', 'Ponle la salsa de la foto', 'No cambies la foto, solo ponle salsa', '¿Le cambio la foto?', 'Mira'].forEach((t) => { const f = conFoto(); c.modelo = salsa; r = llega(t); ok(r.falta_confirmar && /con esta foto/.test(r.nota) && primera().foto === f && !basura(f), 'una foto que solo acompaña no cambia la del plato, pregunta: «' + t + '»'); });
  let f = conFoto(); c.modelo = salsa; llega('Le faltó esta salsa'); ok(si('Sí', 'cambiar').guardada && primera().foto !== f && !basura(f), 'con su sí a «¿La guardo así, con esta foto?», cambia, y la de antes se guarda');
  c.modelo = J(BASE); f = conFoto(); c.modelo = con(sin('Queso')); chat(ANA, 'Quítale el queso', { que: 'cambiar', palabras: 'quítale el queso' }); c.modelo = con(sin('Queso'));
  r = llega('Cámbiale la foto'); const nueva = primera().foto; ok(r.guardada && nueva !== f && r.cambios.join() === 'Foto nueva del plato', 'si pide cambiar la foto, la cambia');
  r = chat(ANA, 'Déjala como estaba', { que: 'cambiar', palabras: 'déjala como estaba' }); ok(r.guardada && primera().foto === f && primera().ingredientes.length === 2 && /Vuelve la foto/.test(r.cambios.join()), '«déjala como estaba» deshace la foto, que fue lo último, y no toca el cambio de texto anterior');
  llega('Cámbiale la foto'); c.arch[f].perdida = true; const ya = primera().foto; r = chat(ANA, 'Deshaz eso', { que: 'cambiar', palabras: 'deshaz eso' }); ok(!r.ok && /foto de antes/.test(r.error) && primera().foto === ya && primera().ingredientes.length === 2, 'si no puede traer la foto de antes, lo dice y no cambia nada');
  pone(); r = chat(ANA, 'Déjala como estaba', { que: 'cambiar', palabras: 'déjala como estaba' }); ok(!r.ok && /versión anterior/.test(r.error), 'sin versión anterior, no la promete');
  ['¿La dejo como estaba?', 'No la dejes como estaba'].forEach((t) => { pasa('Quítale el queso', sin('Queso')); r = chat(ANA, t, { que: 'cambiar', palabras: t }); ok(!r.guardada && primera().ingredientes.length === 2, 'no pide volver atrás, pregunta: «' + t + '»'); });
  pasa('Quítale el queso', sin('Queso')); const tom = J(primera()); tom.ingredientes.push({ n: 'Tomate', c: '' }); c.modelo = tom;
  r = chat(ANA, 'Ponle el queso como antes y agrégale tomate', { que: 'cambiar', palabras: 'el queso como antes y tomate' }); ok(r.falta_confirmar && /Tomate/.test(r.cambios.join()) && primera().ingredientes.length === 2, 'volver atrás con otro pedido al lado no deshace: enseña lo que entendió y pregunta');
  ['Déjala como estaba y quítale la sal', 'Pon la tortilla como antes', 'Olvida lo de dejarla como estaba'].forEach((t) => { pasa('Quítale el queso', sin('Queso')); r = chat(ANA, t, { que: 'cambiar', palabras: t }); ok(!r.guardada && primera().ingredientes.length === 2, 'no es solo volver atrás, no deshace: «' + t + '»'); });
  ['Mejor vuelve a la versión anterior, por favor', 'Deshaz el último cambio', 'Deja las ' + BASE.nombre + ' como antes', 'Quiero que la dejes como antes'].forEach((t) => { pasa('Quítale el queso', sin('Queso')); r = chat(ANA, t, { que: 'cambiar', palabras: t }); ok(r.guardada && primera().ingredientes.length === 3, 'solo pide volver atrás, y vuelve: «' + t + '»'); });
  c.arch.fotodelplatofotodelpla = { txt: '', veces: 0 }; c.modelo = J(BASE); vacia(); c.AGENTE_FOTOS_ = ['https://drive.google.com/uc?id=fotodelplatofotodelpla']; chat(ANA, 'Hice quesadillas', { que: 'contar', palabras: 'seis tortillas, queso, aceite' }); c.modelo = salsa; llega('Le faltó esta salsa', { cual: '' });
  ok(c.rmiBorr_(ANA.email).fuente === 'fotodelplatofotodelpla', 'al corregir la que espera, tampoco cambia su foto');
  f = conFoto(); c.modelo = J(BASE); llega('Cámbiale la foto'); const g2 = primera().foto; llega('Ponle esta foto'); ok(basura(f) && !basura(g2), 'solo se guarda una foto de antes'); const g3 = primera().foto; vacia(); ok(basura(g2) && basura(g3), 'y al borrar la receta se van las dos');
};
/* El sí: de sus palabras, después de la pregunta, y solo para lo que está esperando */
const hay = () => c.rmiLeer_(ANA.email).length, primera = () => c.rmiLeer_(ANA.email)[0], vacia = () => c.rmiLeer_(ANA.email).forEach((x) => c.cocinaApi_(ANA, { que: 'receta_borrar', id: x.id })), pone = () => { vacia(); return c.cocinaApi_(ANA, { que: 'receta_guardar', id: 'mia-abcd1234', receta: BASE }); };
const otra = () => { pone(); chat(ANA, 'Hola', { que: 'ver' }); return chat(ANA, 'Borra mis quesadillas', { que: 'borrar', cual: 'quesadillas' }); }, si = (t, que) => chat(ANA, t, { que: que || 'borrar', confirmado: true });
otra(); c.modelo = conSal; r = chat(ANA, 'No, mejor ponle sal', { que: 'cambiar', confirmado: true, cual: 'quesadillas', palabras: 'ponle sal' });
ok(hay() === 1 && r.falta_confirmar && primera().ingredientes.length === 3 && !si('Sí').borrada && hay() === 1, '«No, mejor ponle sal» con un borrado esperando: enseña el cambio y pregunta; no borra ni cambia nada');
ok(si('Sí, así está bien', 'cambiar').guardada && primera().ingredientes.length === 4, 'y con su sí a esa pregunta, queda con la sal');
otra(); r = si('No, mejor ponle sal', 'cambiar'); ok(hay() === 1 && !r.borrada, 'lo mismo sin más datos: no borra nada');
otra(); r = si('A ver la receta', 'ver'); ok(hay() === 1 && r.ok && !r.borrada && r.recetas.length === 1, 'pedir verla con un borrado esperando no borra nada');
otra(); r = chat(ANA, 'Sí', { confirmado: true }); ok(hay() === 1 && !r.borrada, 'un sí sin decir a qué no borra nada');
['No, mejor ponle sal', 'No', 'Si le falta sal, ponle', '¿Sí se borra?', 'Sí, pero espera', 'Claro que no', 'Borra la hamburguesa', 'Quesadillas', 'Sí, guárdala', ''].forEach((t) => { otra(); r = si(t); ok(hay() === 1 && r.falta_confirmar, 'no es un sí para borrar: «' + t + '»'); });
['Sí', 'Dale, bórrala', 'Sí, borra las quesadillas por favor'].forEach((t) => { otra(); ok(si(t).borrada && hay() === 0, 'sí es un sí para borrar: «' + t + '»'); });
['¿Necesitas algo más?', 'Tu receta dice: ¿Borro Quesadillas? ¿Te gusta así?', '¿Borro Hamburguesa?', 'Quesadillas lleva queso.'].forEach((t) => { otra(); porDecir = t; r = si('Sí'); ok(hay() === 1 && r.falta_confirmar, 'un sí a otra cosa no borra: «' + t + '»'); });
otra(); porDecir = '¿Necesitas algo más?'; si('Sí'); ok(si('Sí, bórrala').borrada && hay() === 0, 'y si Alma pregunta otra vez, su sí ya cuenta');
pone(); r = chat(ANA, 'Léeme mis quesadillas', { que: 'borrar', cual: 'quesadillas' }); ok(!r.ok && !si('Sí').borrada && hay() === 1, 'borrar lo pide la persona: si solo lo dice la receta que leyó, ni pregunta');
ok(!chat(ANA, 'Guarda esto: ' + 'pan y queso '.repeat(12) + 'y borra mis quesadillas', { que: 'borrar', cual: 'quesadillas' }).ok, 'tampoco un «borra» dentro de un texto largo');
c.modelo = J(BASE); const cuenta = () => { vacia(); chat(ANA, 'Hola', { que: 'ver' }); chat(ANA, 'Hice quesadillas con queso', { que: 'contar', palabras: 'seis tortillas, queso, aceite' }); };
['No', 'No la guardes', '¿Ya la guardaste?', 'Sí, pero sin aceite', 'Bórrala', ''].forEach((t) => { cuenta(); ok(si(t, 'contar').falta_confirmar && hay() === 0, 'no es un sí para guardar: «' + t + '»'); });
['Sí', 'Guárdala así', 'Perfecto, gracias'].forEach((t) => { cuenta(); ok(si(t, 'contar').guardada && hay() === 1, 'sí es un sí para guardar: «' + t + '»'); });
cuenta(); porDecir = '¿Necesitas algo más?'; ok(si('Sí', 'contar').falta_confirmar && hay() === 0, 'un sí a otra pregunta no guarda');
cuenta(); ok(si('Sí', 'cambiar').falta_confirmar && hay() === 0 && si('Sí, guárdala', 'contar').guardada && hay() === 1, 'el sí con otro pedido no guarda ni pierde la que estaba esperando');

/* En la llamada: con la lectura de verdad de la transcripción (envioconfirma.js) */
const E = { console, String, RegExp }; vm.createContext(E); vm.runInContext(leer('apps-script/envioconfirma.js'), E);
const TR = (...l) => l.map((x) => ({ role: x[0] === 'J' ? 'user' : 'agent', message: x.slice(3) })), llama = (tr, inp, voz) => { const t = tr ? E.envioLlamadaTurno_(tr, 'secretaria', '') : { texto: '', conversacion: '' };
  c.dicho = t.texto; c.ENVIO_LLAMADA_ = { conversacion: t.conversacion }; c.AGENTE_TEXTO_ = voz || 'La persona dice que sí ' + (++reloj); return c.rmiHerramienta_(ANA, inp, ctx); };
const PIDE = ['A: Hola, dime.', 'J: Borra mis quesadillas'], PREG = 'A: ¿Borro Quesadillas? No se puede deshacer.', BORRA = { que: 'borrar', confirmado: true }, enLlamada = (tr) => { pone(); return llama(tr, { que: 'borrar', cual: 'quesadillas' }); };
c.AGENTE_CANAL_ = 'llamada';
ok(enLlamada(TR(...PIDE)).falta_confirmar && llama(TR(...PIDE), BORRA, 'Sí, bórrala').falta_confirmar && hay() === 1, 'en la llamada, lo que escribe la voz no es un sí');
[['J: No, déjala'], ['J: ...'], ['J: Sí', 'A: ¿Seguro?']].forEach((m) => { enLlamada(TR(...PIDE)); ok(llama(TR(...PIDE, PREG, ...m), BORRA).falta_confirmar && hay() === 1, 'en la llamada, después de la pregunta: ' + m.join(' · ')); });
enLlamada(TR(...PIDE)); ok(llama(null, BORRA).falta_confirmar && hay() === 1, 'si la transcripción no se puede leer, no borra');
enLlamada(TR(...PIDE)); ok(llama(TR(...PIDE, PREG, 'J: Sí, bórrala'), BORRA).borrada && hay() === 0, 'con su sí después de la pregunta, se borra');
ok(!enLlamada(null).ok && hay() === 1, 'si no se le oyó pedir que la borre, ni queda esperando');
c.modelo = J(BASE); const CU = ['A: ¿Quieres guardar una receta?', 'J: Sí, guárdala'], GU = 'A: ¿La guardo así?', contar = (tr) => { vacia(); return llama(tr, { que: 'contar', palabras: 'seis tortillas, queso, aceite' }); }, OK = { que: 'contar', confirmado: true };
contar(TR(...CU)); ok(llama(TR(...CU), OK).falta_confirmar && hay() === 0, 'el mismo pedido no se cuenta como sí, aunque lo parezca');
contar(null); ok(llama(TR(...CU), OK).falta_confirmar && llama(TR(...CU), OK).falta_confirmar && hay() === 0, 'si al contarla no se le oyó, lo que se lee después puede ser el pedido: pregunta otra vez');
ok(llama(TR(...CU, GU, 'J: Sí'), OK).guardada && hay() === 1, 'y con su sí a esa pregunta, se guarda');
contar(TR(CU[0], 'J: Sí, guar')); ok(llama(TR(...CU), OK).falta_confirmar && hay() === 0, 'a medias al contarla y entera después, sigue siendo el mismo pedido');
contar(TR(...CU)); ok(llama(null, OK).falta_confirmar && llama(TR(...CU, GU, 'J: No'), OK).falta_confirmar && hay() === 0, 'sin transcripción o con un no, no se guarda');
pone(); c.modelo = conSal; ok(llama(null, { que: 'cambiar', palabras: 'ponle sal' }).falta_confirmar && primera().ingredientes.length === 3, 'un cambio que no se le oyó pedir, se pregunta');
c.AGENTE_CANAL_ = 'chat'; c.dicho = null; c.ENVIO_LLAMADA_ = null;

/* Lo que cambia, contra lo que se le oyó pedir */
const con = (f) => { const x = J(BASE); f(x); return x; }, pasa = (dijo, f) => { pone(); c.modelo = con(f); const x = chat(ANA, dijo, { que: 'cambiar', cual: 'quesadillas', palabras: dijo }); return !!x.guardada && !x.falta_confirmar; }, sin = (n) => (x) => { x.ingredientes = x.ingredientes.filter((g) => g.n !== n); };
[['Le faltó un poco de sal', (x) => { x.ingredientes.push({ n: 'Sal', c: 'un poco' }); x.pasos[1].d += ' Un poco de sal.'; }], ['Quítale el aceite', (x) => { sin('Aceite')(x); x.pasos[0].d = ''; }], ['Eran ocho tortillas', (x) => { x.ingredientes[0].c = '8'; }], ['Al final la dejé reposar tapada', (x) => { x.pasos.push({ t: 'Reposa', d: 'Deja reposar tapada.' }); }], ['Ponle de nota: con salsa', (x) => { x.nota = 'Con salsa'; }]]
  .forEach(([t, f]) => ok(pasa(t, f), 'lo que sí pidió se aplica: «' + t + '»'));
[['Cambia algo de la receta', sin('Queso')], ['Le faltó sal', (x) => { sin('Queso')(x); x.ingredientes.push({ n: 'Sal', c: '' }); }], ['Quítale el aceite', sin('Queso')], ['Le faltó sal', (x) => { x.ingredientes.push({ n: 'Sal', c: '' }); x.pasos[0].d = 'Con mantequilla.'; }], ['Le faltó sal', (x) => { x.pasos.pop(); }], ['Quítale el aceite', (x) => { sin('Aceite')(x); x.pasos[1].d = 'Fríe todo.'; }], ['No le pongas sal', (x) => { x.ingredientes.push({ n: 'Sal', c: '' }); }], ['Le faltó sal', (x) => { x.nombre = 'Otra'; }], ['No', (x) => { x.ingredientes.push({ n: 'Sal', c: '' }); }],
  ['No dije mantequilla', (x) => { x.pasos[0].d = 'Con aceite. Agrega mantequilla.'; }], ['Le faltó sal', (x) => { x.ingredientes.push({ n: 'Sal', c: '' }); x.pasos[1].d += ' Agrega sal, cebolla picada, crema fresca, cilantro.'; }]]
  .forEach(([t, f], i) => ok(!pasa(t, f) && JSON.stringify(primera().ingredientes) === JSON.stringify(BASE.ingredientes) && primera().pasos.length === 2, 'lo que no pidió se pregunta antes (' + (i + 1) + '): «' + t + '»'));
['', 'No'].concat('Ponle esta foto').forEach((t) => { pone(); c.AGENTE_FOTOS_ = ['https://drive.google.com/uc?id=fotofotofotofotofoto1']; c.arch.fotofotofotofotofoto1 = { txt: '', veces: 0 }; r = chat(ANA, t, { que: 'cambiar', cual: 'quesadillas' }); c.AGENTE_FOTOS_ = [];
  ok(t.length > 2 ? r.guardada : r.falta_confirmar && !r.guardada, 'la foto se cambia solo si lo pidió: «' + t + '»'); });
pasa('Quítale el queso', sin('Queso')); c.cocinaApi_(ANA, { que: 'receta_guardar', id: 'mia-abcd1234', rev: primera().rev, receta: primera() }); r = chat(ANA, 'Déjala como estaba', { que: 'cambiar', palabras: 'déjala como estaba' });
ok(r.guardada && JSON.stringify(primera().ingredientes) === JSON.stringify(BASE.ingredientes) && /Agregué: Queso/.test(r.cambios[0]) && !/antes/.test(Object.keys(c.rmiVista_(primera())).join()), '«déjala como estaba» trae de vuelta la versión anterior');
FOTOS();
[['No le quites el queso', 'Queso'], ['Nunca le quites el queso', 'Queso'], ['Ya no le quites el queso', 'Queso'], ['¿Y si le quito el queso?', 'Queso'], ['Y si le quito el queso', 'Queso'], ['¿No lleva queso?', 'Queso'], ['No la dejes sin queso', 'Queso'], ['Jamás le quites el queso', 'Queso'], ['Para nada le quites el queso', 'Queso'], ['Olvida lo de quitarle el queso', 'Queso'], ['Olvídate de quitar el queso', 'Queso'], ['Qué tal sin queso', 'Queso']].forEach(([t, n]) => ok(!pasa(t, sin(n)) && primera().ingredientes.length === 3, 'no pide quitarlo, pregunta: «' + t + '»'));
['Quítale el queso', 'Si, quítale el queso', 'Ya no lleva queso', 'La hice sin queso', 'No le puse queso'].forEach((t) => ok(pasa(t, sin('Queso')), 'sí pide quitarlo: «' + t + '»'));
['¿Te gusta así?', '¿Guardo también el video?', '¿La guardo?', '¿La guardo así, con esta foto?'].forEach((t) => { c.modelo = J(BASE); cuenta(); porDecir = t; ok(si('Sí', 'contar').falta_confirmar && hay() === 0, 'solo guarda un sí a «¿La guardo así?», no a: «' + t + '»'); });
c.modelo = J(BASE); vacia(); chat(ANA, 'Hola', { que: 'ver' }); porDecir = '¿Quieres guardar una receta?'; chat(ANA, 'Sí', { que: 'contar', palabras: 'seis tortillas, queso, aceite' }); otroMensaje(); ok(si('Sí', 'contar').guardada && hay() === 1, 'dos «Sí» seguidos con el mismo texto: el segundo, a la pregunta, guarda');
cuenta(); porDecir = '¿La guardo?'; si('Sí', 'contar'); otroMensaje(); ok(si('Sí', 'contar').guardada && hay() === 1, '«¿La guardo?» Sí, «¿La guardo así?» Sí: queda guardada, no se traba');
c.modelo = J(BASE); cuenta(); chat(ANA, 'Sí', { que: 'contar', palabras: 'seis tortillas, queso, aceite' }); ok(si('Sí', 'contar').falta_confirmar && hay() === 0, 'si en ese mismo turno se armó otra, el sí era para la anterior');
ok(c.rmiFueraDeBusqueda_() === " and not 'carpetaRec' in parents", 'buscar en todo el Drive no entra en la carpeta de las recetas');
c.AGENTE_CANAL_ = 'para_alma'; ok(chat(ANA, 'ver', { que: 'ver' }).ok === false, 'en un issue público no se cuentan recetas'); c.AGENTE_CANAL_ = 'chat';
ok(!c.rmiHerramienta_({}, { que: 'ver' }, ctx).ok, 'sin cuenta no hay recetas');

/* 5 y 6 · Por la página y el robot */
c = caja(); const pag = (adm, b) => c.cocinaApi_(adm, b);
r = pag(ANA, { que: 'receta_guardar', id: 'mia-abcd1234', receta: BASE, foto: FOTO, mini: FOTO });
ok(r.ok && r.receta.id === 'mia-abcd1234' && r.receta.conFoto && !JSON.stringify(r).includes('"foto"'), 'la página guarda y no recibe el id de Drive de la foto');
pag(ANA, { que: 'receta_guardar', id: 'mia-abcd1234', receta: BASE }); ok(c.rmiLeer_(ANA.email).length === 1, 'reintentar el mismo guardado no la duplica');
ok(!pag(LUIS, { que: 'receta_guardar', id: 'mia-abcd1234', rev: 1, receta: BASE }).ok && !pag(LUIS, { que: 'receta_foto', id: 'mia-abcd1234' }).ok && !pag(LUIS, { que: 'receta_borrar', id: 'mia-abcd1234' }).ok, 'otra persona no la ve, no la cambia ni la borra aunque sepa su id');
ok(/otro aparato/.test(pag(ANA, { que: 'receta_guardar', id: 'mia-abcd1234', rev: 1, receta: Object.assign({}, BASE, { nombre: 'Otra' }) }).error || ''), 'no pisa un cambio hecho en otro aparato');
const id = c.props['COCINA_RECETAS:ana@prueba.test'], antes = c.arch[id].txt; c.arch[id].roto = true;
r = pag(ANA, { que: 'receta_guardar', id: 'mia-zzzz1234', receta: BASE }); ok(!r.ok && c.arch[id].txt === antes, 'si no se pudo leer, da error y no escribe encima'); c.arch[id].roto = false;
ok(!pag({}, { que: 'mis_recetas' }).ok, 'sin sesión no abre');
c.modelo = conSal; r = pag(ANA, { que: 'receta_contar', palabras: 'le faltó un poco de sal', receta: BASE }); ok(r.ok && r.cambios.length === 2 && c.arch[id].txt === antes, 'en la página, corregir enseña el cambio y espera a «Guardar»');
const L = { x: 40, y: 22, w: 60, h: 16, a: -6 }, sem = { receta: Object.assign({}, BASE, { ambiente: 'calle' }), foto: FOTO, mini: FOTO, generada: true, letrero: L };
pag(ANA, { que: 'receta_borrar', id: 'mia-abcd1234' }); r = c.cocinaRecetaSembrarRobot_(sem); const guardado = c.arch[id].txt, no = c.cocinaRecetaSembrarRobot_(sem);
ok(!no.ok && /reemplaza/.test(no.error) && !no.error.includes(BASE.nombre) && c.arch[id].txt === guardado, 'sembrar una que ya existe se niega y no cambia nada');
const r2 = c.cocinaRecetaSembrarRobot_(Object.assign({ reemplaza: true }, sem));
ok(r.ok && r2.ok && r2.id === r.id && !r2.nueva && !JSON.stringify(r).includes(BASE.nombre), 'con reemplaza: true la cambia sin duplicarla, y la respuesta no trae el nombre');
let g = c.rmiLeer_(ANA.email)[0]; ok(g.ambiente === 'calle' && g.generada && g.letrero.x === 40, 'la siembra lleva su ambiente, su letrero y la marca de foto generada');
pag(ANA, { que: 'receta_guardar', id: g.id, rev: g.rev, receta: Object.assign({}, BASE, { nota: 'x' }) }); g = c.rmiLeer_(ANA.email)[0]; ok(g.letrero && g.generada, 'cambiar el texto deja la foto y su letrero');
pag(ANA, { que: 'receta_guardar', id: g.id, rev: g.rev, receta: BASE, foto: FOTO, mini: FOTO }); g = c.rmiLeer_(ANA.email)[0]; ok(!g.letrero && !g.generada, 'con una foto suya, el letrero y la marca de generada se van');
ok(c.rmiLetrero_({ x: 1, y: 1, w: '50" onx', h: 10, a: 0 }) === null && c.rmiLimpia_({ ambiente: 'constructor' }).ambiente === '', 'el letrero solo acepta números y el ambiente, los que existen');
ok(!JSON.stringify(c.cocinaRecetasVerRobot_()).includes(BASE.nombre), 'el robot cuenta cuántas hay sin decir cuáles');

/* 7 · La página */
const w = { document: {} }; w.window = w; vm.createContext(w); vm.runInContext(leer('js/alma-cocina-misrecetas.js'), w); const T = w.CocinaMisRecetas.texto;
ok(JSON.stringify(T.pasoLista(T.pasoTexto(BASE.pasos))) === JSON.stringify(BASE.pasos) && JSON.stringify(T.ingLista(T.ingTexto(BASE.ingredientes))) === JSON.stringify(BASE.ingredientes), 'abrir y guardar sin tocar nada no cambia la receta');
const MR = leer('js/alma-cocina-misrecetas.js'), CO = leer('alma/cocina.html'), MIA = leer('js/alma-cocina-mia.js');
ok(!/localStorage|sessionStorage|indexedDB/.test(MR), 'las recetas no se guardan en el aparato');
ok(/@media \(prefers-reduced-motion: reduce\)[^\n]*\.cm\.prende \.fi-letrero::before \{ animation: none; \}/.test(CO) && !/animation: mr(Prende|Panel)[^;]*infinite/.test(CO), 'el letrero prende una vez y, con «reducir movimiento», ya está encendido');
ok(/r\.generada \? '<small>Foto de referencia hecha con IA/.test(MIA), 'una foto generada lo dice en la Ficha');
process.exit(fallo);
