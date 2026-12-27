/* La configuración en el celular de un Kindle en inglés (Juan, 9-dic-2026, specs/2026-12-09-kindle-ingles T5): la página
   del QR (alma/kindle-bienvenida.html), su API (apps-script/kindlebienvenida.js), la asesoría de Mi tablero y el texto
   para su Claude (apps-script/kindlemitablero.js), con dobles de Google y datos INVENTADOS. Revisa:
   1. La página: cada texto fijo (texto, placeholder, aria-label, título) y cada t('…') del script tiene su inglés en EN; el
      inglés no tiene letras del español; el script no pone un texto en español sin pasar por t().
   2. La API: con un Kindle en inglés dice kindle.idioma «en» y los temas, los errores (también los de lectura.js y
      kindlemislibros.js, con sus números y direcciones) salen en inglés; antes de saber de qué Kindle es, en el idioma del
      celular; con un Kindle en español, todo igual que siempre.
   3. La asesoría: en inglés, Alma saluda y contesta en inglés, el prompt a Alma pide inglés (títulos de bloque en inglés)
      y la validación acepta lo que propone en inglés; en español, el prompt es KMT_PROMPT_ tal cual.
   4. Mi tablero armado: la hoja y la carpeta nuevas con nombre y encabezados en inglés, el texto para su Claude en inglés
      (con el id de SU carpeta y de cada bloque); en español, el texto de siempre. Una nota en inglés se acepta.
   5. Si hay Playwright (no en CI): la página abierta con el boleto de un Kindle en inglés no muestra texto en español en
      ninguno de sus pasos, y con uno en español saluda en español.
   node .github/kindle-celular-ingles.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..'), DIR = path.join(RAIZ, 'apps-script');
let fallas = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { fallas++; console.log('::error::' + m); } };
const leer = f => fs.readFileSync(f, 'utf8');
/* Palabras que delatan español en un texto que debería estar en inglés. */
const ESPANOL = /[ñáéíóú¿¡]|\b(el|la|los|las|que|de|del|tu|tus|para|con|una|por|mi|mis|se|es|está|y|o|en|sin|cada|hoy|ya|pero|como|aquí)\b/i;
const espanol = s => { const m = ESPANOL.exec(String(s)); return m ? m[0] : ''; };

/* ── 1 · La página ── */
const PAG = leer(path.join(RAIZ, 'alma', 'kindle-bienvenida.html'));
const script = (/<script>([\s\S]*?)<\/script>/.exec(PAG) || [])[1] || '';
const bloqueEN = /var EN = (\{[\s\S]*?\n {2}\});/.exec(script);
const EN = bloqueEN ? vm.runInNewContext('(' + bloqueEN[1] + ')') : {};
const deco = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const cuerpo = (/<body>([\s\S]*)<\/body>/.exec(PAG) || [])[1] || '';
const fijos = [(/<title>([^<]*)<\/title>/.exec(PAG) || [])[1] || '']
  .concat(cuerpo.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ').split(/<[^>]*>/).map(x => deco(x).trim()))
  .concat([...cuerpo.matchAll(/\s(?:placeholder|aria-label)="([^"]*)"/g)].map(m => deco(m[1]).trim()))
  .filter(x => /\p{L}/u.test(x) && !/^https?:\/\/$/.test(x));
const sinCom = script.replace(bloqueEN ? bloqueEN[0] : '', ' ').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'])\/\/.*$/gm, '$1');
const deT = [...sinCom.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)].map(m => m[1]);
const mapas = ['TEXTOS', 'TIPOS'].flatMap(n => { const m = new RegExp('var ' + n + ' = (\\{[^}]*\\})').exec(sinCom); return m ? Object.values(vm.runInNewContext('(' + m[1] + ')')) : ['falta ' + n]; });
const faltanP = [...new Set(fijos.concat(deT, mapas))].filter(k => !Object.prototype.hasOwnProperty.call(EN, k));
ok(bloqueEN && Object.keys(EN).length > 100 && !faltanP.length, '1 · página: cada texto fijo, cada t() y TEXTOS/TIPOS tienen su inglés en EN' + (faltanP.length ? ': falta «' + faltanP.slice(0, 4).join('» · «') + '»' + (faltanP.length > 4 ? ' y ' + (faltanP.length - 4) + ' más' : '') : ''));
const malEN = Object.keys(EN).filter(k => !String(EN[k]).trim() || /[ñáéíóú¿¡]/i.test(EN[k]));
ok(!malEN.length, '1 · página: ningún inglés de EN está vacío o con letras del español' + (malEN.length ? ': «' + malEN[0] + '»' : ''));
/* Un texto en español escrito en el script (con espacio o acento) que no pasa por t(): en inglés saldría en español. */
const sueltos = [...sinCom.matchAll(/(\bt\(\s*)?'((?:[^'\\]|\\.)*)'/g)].filter(m => !m[1] && /\p{L}/u.test(m[2]) && (/\s/.test(m[2].trim()) || /[ñáéíóú¿¡…]/i.test(m[2])) && !/^[ a-z-]*$/.test(m[2]) && !/^[#.[]/.test(m[2]))
  .map(m => m[2]).filter(x => !mapas.includes(x));
ok(!sueltos.length, '1 · página: el script no pone textos en español sin t()' + (sueltos.length ? ': «' + sueltos.slice(0, 3).join('» · «') + '»' : ''));
ok(/function ponerIdioma\(/.test(script) && /document\.documentElement\.lang = i/.test(script) && /cuerpo\.idioma = idioma/.test(script) && /r\.kindle && r\.kindle\.idioma/.test(script) && !/localStorage|innerHTML/.test(PAG),
  '1 · página: cambia lang del documento con el idioma del Kindle (kindle.idioma) y manda su idioma al Hub; sin localStorage ni innerHTML');

/* ── 2 a 4 · El Hub con dobles ── */
function caja() {
  const props = {}, cache = {}, hojas = {}, carpetas = {};
  let n = 0;
  const hoja = nombre => { const id = 'hoja' + (++n) + 'x'.repeat(28), tabs = {};
    const tab = nm => { const tt = { n: nm, filas: [], setName(x) { delete tabs[tt.n]; tt.n = x; tabs[x] = tt; return tt; }, getLastRow: () => tt.filas.length,
      getRange: (r) => ({ setValues(v) { v.forEach((f, i) => { tt.filas[r - 1 + i] = f.slice(); }); } }), setFrozenRows() {}, clear() { tt.filas = []; },
      protect() { return { d: '', setDescription(x) { tt.prot = x; return this; }, getEditors: () => [], removeEditors() {}, canDomainEdit: () => false }; } }; tabs[nm] = tt; return tt; };
    tab('Hoja 1');
    hojas[id] = { nombre, tabs, getId: () => id, getSheetByName: x => tabs[x] || null, getSheets: () => Object.values(tabs), insertSheet: x => tab(x), addEditor() {}, removeEditor() {} };
    return hojas[id]; };
  const carpeta = nombre => { const id = 'carp' + (++n) + 'z'.repeat(26), f = { nombre, getId: () => id, createFolder: x => carpeta(x), addEditor() {}, removeEditor() {}, getFiles: () => ({ hasNext: () => false }) }; carpetas[id] = f; return f; };
  const c = {
    console: { log() {}, error() {}, warn() {} }, JSON, Math, Date, String, Number, Object, Array, RegExp, isFinite, parseInt, Boolean,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    Utilities: { getUuid: () => crypto.randomUUID(), formatDate: d => new Date(d).toISOString().slice(0, 10) },
    SpreadsheetApp: { create: x => hoja(x), openById: id => { if (!hojas[id]) throw new Error('no existe'); return hojas[id]; } },
    DriveApp: { createFolder: x => carpeta(x), getFolderById: id => { if (!carpetas[id]) throw new Error('no existe'); return carpetas[id]; } },
    KP_PROP_: 'KINDLE_PANTALLAS', KT_MENU_: [['inicio', 'Inicio'], ['spacio', 'Spacio'], ['ajustes', 'Ajustes']],
    kpHuella_: s => crypto.createHash('sha256').update(String(s)).digest('hex'),
    celdaSegura_: x => x, kpPantallas_: () => JSON.parse(props.KINDLE_PANTALLAS || '[]'), kpGuardar_: (k, v) => { props[k] = JSON.stringify(v); },
    kdlPrincipal_: () => ({ email: 'juan@prueba.test' }), kdlMusicaDeJuan_: () => true,
    uf_: () => ({ getResponseCode: () => 404, getContentText: () => '' }),
    llamadas: [], respuesta: '', claude_: (modelo, max, system, user) => { c.llamadas.push({ system, user }); return typeof c.respuesta === 'function' ? c.respuesta(user) : c.respuesta; }
  };
  vm.createContext(c);
  const f = fs.readdirSync(DIR).filter(x => /^kindleidioma.*\.js$/.test(x)).sort().concat(['kindleperfil.js', 'lectura.js', 'kindlebienvenida.js', 'kindlemitablero.js', 'kindlemislibros.js']);
  vm.runInContext(f.map(x => leer(path.join(DIR, x))).join('\n'), c);
  c.props = props; c.cache = cache; c.hojas = hojas; c.carpetas = carpetas;
  c.run = (src, extra) => { Object.assign(c, extra || {}); return vm.runInContext(src, c); };
  return c;
}
const c = caja();
c.props.KINDLE_PANTALLAS = JSON.stringify([
  { id: 'pchris01', huella: 'a'.repeat(64), nombre: 'Kindle', perfil: { tipo: 'familia', nombre: 'Christine' }, idioma: 'en', por: 'juan@prueba.test' },
  { id: 'pana0001', huella: 'b'.repeat(64), nombre: 'Cuarto', perfil: { tipo: 'familia', nombre: 'Ana' }, por: 'juan@prueba.test' }]);
const [dEn, dEs] = JSON.parse(c.props.KINDLE_PANTALLAS);
const api = b => { Object.keys(c.cache).filter(k => /^kb_(abrir|n)_/.test(k)).forEach(k => { delete c.cache[k]; }); return JSON.parse(JSON.stringify(c.run('kindleBienvenidaApi_(B_)', { B_: Object.assign({ kindleBienvenida: 1 }, b) }))); };
const boleto = d => c.run('kbBoletoDe_(D_)', { D_: d });
const bEn = boleto(dEn), bEs = boleto(dEs);
const en = api({ accion: 'abrir', boleto: bEn }), es = api({ accion: 'abrir', boleto: bEs, idioma: 'en' });
const SE = en.sesion, SS = es.sesion;

/* 2 · La API */
const temasEn = en.lectura.temas.map(x => x.nombre + ' · ' + x.linea).filter(x => espanol(x));
ok(en.ok && en.kindle.idioma === 'en' && en.kindle.nombre === 'Christine' && Object.keys(en).sort().join() === 'kindle,lectura,ok,sesion,vence' && en.lectura.temas.some(x => x.nombre === 'Science') && !temasEn.length,
  '2 · abrir con el boleto de un Kindle en inglés: kindle.idioma «en» y los temas en inglés' + (temasEn.length ? ': «' + temasEn[0] + '»' : ''));
ok(es.ok && es.kindle.idioma === 'es' && es.lectura.temas.some(x => x.nombre === 'Ciencia') && es.lectura.temas.some(x => x.nombre === 'España, nómadas digitales y Nueva Zelanda'),
  '2 · con un Kindle en español: kindle.idioma «es» y los temas en español aunque el celular esté en inglés');
const usadoEn = api({ accion: 'abrir', boleto: bEn, idioma: 'en' }), usadoEs = api({ accion: 'abrir', boleto: bEn, idioma: 'es' }), usadoSin = api({ accion: 'abrir', boleto: bEn }), inv = api({ accion: 'abrir', boleto: 'f'.repeat(24), idioma: 'fr' });
ok(!usadoEn.ok && usadoEn.vencido && usadoEn.idioma === 'en' && /^This code was already used\./.test(usadoEn.error) && usadoEs.error === c.run('KB_VENCIDO_') && usadoSin.error === c.run('KB_VENCIDO_') && !('idioma' in usadoEs) && inv.error === c.run('KB_VENCIDO_'),
  '2 · un código ya usado (sin saber de qué Kindle es): en el idioma del celular; sin idioma u otro, en español como siempre');
const vencida = api({ accion: 'ver', sesion: 'a'.repeat(40), idioma: 'en' });
ok(!vencida.ok && /^This page has expired/.test(vencida.error), '2 · una sesión vencida, en el idioma del celular');
const temas0 = api({ accion: 'temas', sesion: SE, temas: [] }), temas0es = api({ accion: 'temas', sesion: SS, temas: [], idioma: 'en' });
ok(!temas0.ok && temas0.error === 'Mark at least one topic.' && temas0es.error === 'Marca al menos un tema.', '2 · el error de lectura.js va en el idioma del Kindle de la sesión (no en el del celular)');
const fz = api({ accion: 'fuente', sesion: SE, url: 'https://sinfeed.prueba.test/x' }), fzEs = api({ accion: 'fuente', sesion: SS, url: 'https://sinfeed.prueba.test/x' });
ok(!fz.ok && fz.error === 'I could not open https://sinfeed.prueba.test/x.' && fzEs.error === 'No pude abrir https://sinfeed.prueba.test/x.', '2 · un error con una dirección: el inglés con la misma dirección');
const ejemplos = {
  'Ya tienes 5 fuentes: quita una antes.': 'You already have 5 sources: remove one first.',
  'Son 12 temas: el máximo es 10 por semana (cada tema es un resumen más del modelo). Desmarca alguno.': 'That is 12 topics: the most is 10 per week. Unpick one.',
  'La página anuncia un RSS (https://blog.prueba.test/feed.xml) pero no responde con piezas.': 'The page points to an RSS (https://blog.prueba.test/feed.xml) but it does not answer with articles.',
  'Falta la dirección (https://…) del sitio o de su RSS.': 'The address (https://…) of the site or its RSS is missing.',
  'Un texto que no está': 'Un texto que no está' };
const malos = Object.keys(ejemplos).filter(k => c.run('kbTextoEn_(S_)', { S_: k }) !== ejemplos[k]);
ok(!malos.length, '2 · kbTextoEn_: los errores con números y direcciones salen en inglés con los mismos números; uno sin inglés queda en español' + (malos.length ? ': «' + malos[0] + '» → «' + c.run('kbTextoEn_(S_)', { S_: malos[0] }) + '»' : ''));
/* Cada error escrito que la página puede ver (kindlebienvenida.js, la asesoría y Mi tablero, Tus libros y lo de lectura.js
   que llega a la página) tiene su inglés: tal cual o con sus números y direcciones como {v0}. */
{
  const fuente = f => leer(path.join(DIR, f)).replace(/\/\*[\s\S]*?\*\//g, ' ');
  const cuerpoDe = (src, fn) => { const i = src.indexOf('function ' + fn + '('); if (i < 0) return '¡falta ' + fn + '!'; const j = src.indexOf('\n}', i); return src.slice(i, j); };
  const partes = [fuente('kindlebienvenida.js').split('/* ── 2. La página del celular')[1] || '',
    ...['kmtVer_', 'kmtAsesoria_', 'kmtCrear_', 'kmtHojaArmar_', 'kmtCarpetaArmar_'].map(fn => cuerpoDe(fuente('kindlemitablero.js'), fn)),
    ...['kmlVer_', 'kmlCrear_', 'kmlLista_'].map(fn => cuerpoDe(fuente('kindlemislibros.js'), fn)),
    ...['lecturaPerfilFuente_', 'lecturaProbar_', 'lecturaFavoritosPoner_'].map(fn => cuerpoDe(fuente('lectura.js'), fn))].join('\n');
  const textos = [...partes.matchAll(/error: '((?:[^'\\]|\\.)*)'(?!\s*\+)/g)].map(m => m[1]).concat(c.run('[KB_VENCIDO_, KB_SIN_KINDLE_]'));
  const sinIngles = [...new Set(textos)].filter(s => c.run('kbTextoEn_(S_)', { S_: s }) === s);
  ok(textos.length > 30 && !sinIngles.length, '2 · cada error escrito que puede llegar a la página (' + textos.length + ') tiene su inglés' + (sinIngles.length ? ': falta «' + sinIngles.slice(0, 3).join('» · «') + '»' : ''));
}

/* 3 · La asesoría */
const h0 = api({ accion: 'asesoria', sesion: SE, empezar: true }), h0es = api({ accion: 'asesoria', sesion: SS, empezar: true, idioma: 'en' });
ok(h0.ok && h0.asesoria.mensajes.length === 1 && /^Hi, Christine! Let's build your dashboard/.test(h0.asesoria.mensajes[0].texto) && /\?$/.test(h0.asesoria.mensajes[0].texto) && !espanol(h0.asesoria.mensajes[0].texto)
  && h0.asesoria.tipos.racha === 'streak' && h0es.asesoria.mensajes[0].texto === c.run('KMT_HOLA_').replace('{n}', ', Ana') && h0es.asesoria.tipos.racha === 'racha' && c.llamadas.length === 0,
  '3 · Alma saluda en inglés a un Kindle en inglés (y en español, igual que siempre, a uno en español)');
const vacio = api({ accion: 'asesoria', sesion: SE, mensaje: '' });
ok(!vacio.ok && vacio.error === 'Type your answer.', '3 · los avisos de la asesoría en inglés');
c.respuesta = () => JSON.stringify({ mensaje: 'Lovely! How would you know each day that it is going well?', propuesta: null });
const r1 = api({ accion: 'asesoria', sesion: SE, mensaje: 'I want to drink more water and read more books' });
const sysEn = JSON.parse(c.llamadas[c.llamadas.length - 1].system);
c.respuesta = () => JSON.stringify({ mensaje: 'Ahora en español', propuesta: null });
api({ accion: 'asesoria', sesion: SS, mensaje: 'Quiero tomar más agua' });
const sysEs = c.llamadas[c.llamadas.length - 1].system;
ok(r1.ok && r1.alma.startsWith('Lovely') && /inglés/.test(sysEn.contexto.idioma) && sysEn.restricciones.some(x => /TODO en inglés/.test(x)) && sysEn.restricciones.some(x => /Glasses of water/.test(x)) && !sysEn.restricciones.some(x => /^Español simple/.test(x))
  && ['rol', 'tarea', 'contexto', 'pasos', 'restricciones', 'formato_de_respuesta'].every(k => k in sysEn) && sysEs === JSON.stringify(c.run('KMT_PROMPT_')),
  '3 · el prompt a Alma (JSON) pide preguntar y proponer en inglés, con títulos de bloque en inglés; en español es KMT_PROMPT_ tal cual');
c.respuesta = () => JSON.stringify({ mensaje: 'Here is your dashboard. Do you like it?', propuesta: { bloques: [
  { titulo: 'Glasses of water', tipo: 'number', unidad: 'glasses', meta: null, como: 'How many glasses each day' },
  { titulo: 'Books this year', tipo: 'progress', unidad: 'books', meta: 12, como: 'Total books finished' },
  { titulo: 'Meditate', tipo: 'streak', unidad: '', meta: null, como: 'Yes on the days I meditate' },
  { titulo: 'Gratitude', tipo: 'lista', unidad: '', meta: null, como: 'Three good things' }] } });
const r2 = api({ accion: 'asesoria', sesion: SE, proponer: true });
const p2 = r2.asesoria && r2.asesoria.propuesta;
ok(r2.ok && r2.nueva && p2 && p2.length === 4 && p2.map(b => b.tipo).join() === 'numero,progreso,racha,lista' && p2[0].id === 'glasses-of-water' && p2[1].meta === 12
  && r2.asesoria.mensajes.some(m => m.quien === 'ella' && m.texto === 'Propose my dashboard with what you already know.'),
  '3 · la propuesta en inglés se valida igual (tipos en inglés o español, ids del título en inglés) y «propón» va en inglés');
c.respuesta = () => 'no es json';
const r3 = api({ accion: 'asesoria', sesion: SE, mensaje: 'Maybe add a walking streak' });
ok(r3.ok && r3.alma === 'Sorry, I got lost for a moment. Could you tell me again in other words?' && r3.asesoria.propuesta.length === 4, '3 · una respuesta que no sirve: Alma pide perdón en inglés y la propuesta sigue');

/* 4 · Mi tablero armado y el texto para su Claude */
const cr = api({ accion: 'tablero_crear', sesion: SE, correo: 'christine@prueba.test' });
const cfgEn = JSON.parse(c.props.KINDLE_MI_TABLERO_pchris01 || '{}'), hEn = c.hojas[cfgEn.hoja] || { tabs: {} }, fEn = c.carpetas[cfgEn.carpeta] || {};
const prEn = cr.tablero && cr.tablero.prompt || '';
ok(cr.ok && cr.tablero.estado === 'listo' && hEn.nombre === 'My dashboard · Christine' && hEn.tabs.Datos && hEn.tabs.Datos.filas[0].join() === 'date,block,value,note'
  && hEn.tabs.Bloques && hEn.tabs.Bloques.filas[0].join() === 'id,title,type,unit,goal,order,how it is measured' && hEn.tabs.Bloques.prot === 'Only the Hub changes the blocks of My dashboard' && fEn.nombre === 'My dashboard · notes',
  '4 · un Kindle en inglés: la hoja «My dashboard · Christine» con encabezados en inglés (las pestañas Datos y Bloques igual) y la carpeta «My dashboard · notes»');
const lineasEs = prEn.split('\n').filter(l => espanol(l.replace(/«Datos»/g, '')));
ok(/^Instructions for «My dashboard»/.test(prEn) && prEn.includes('- folder (parentId): ' + cfgEn.carpeta) && prEn.includes('2026-12-02 · glasses-of-water') && prEn.includes('[books-this-year] Books this year · progress toward 12 books')
  && prEn.includes('[meditate] Meditate · streak') && prEn.includes('Value: yes, on the day I did it.') && !lineasEs.length && !/Mi tablero · anotaciones/.test(prEn),
  '4 · el texto para su Claude está en inglés, con el id de SU carpeta y de cada bloque (solo «Datos», el nombre de la pestaña, queda igual)' + (lineasEs.length ? ': «' + lineasEs[0] + '»' : ''));
const nota = c.run('[kmtNotaValidar_("2026-12-09 · glasses-of-water", "6 | after dinner", B_, "2026-12-09"), kmtNotaValidar_("2026-12-09 · meditate", "yes", B_, "2026-12-09"), kmtSi_("yes"), kmtSi_("no")]', { B_: p2 });
ok(nota[0].ok && nota[0].fila.join('|') === '2026-12-09|glasses-of-water|6|after dinner' && nota[1].ok && nota[2] === true && nota[3] === false, '4 · las notas que deja su Claude en inglés se aceptan igual («yes» cuenta en la racha)');
c.respuesta = () => JSON.stringify({ mensaje: 'Te propongo esto.', propuesta: { bloques: [{ titulo: 'Vasos de agua', tipo: 'numero', unidad: 'vasos', meta: null, como: 'Cuántos vasos' }, { titulo: 'Libros del año', tipo: 'progreso', unidad: 'libros', meta: 12, como: '' }, { titulo: 'Meditar', tipo: 'racha', unidad: '', meta: null, como: '' }] } });
api({ accion: 'asesoria', sesion: SS, proponer: true });
const crEs = api({ accion: 'tablero_crear', sesion: SS, correo: 'ana@prueba.test', idioma: 'en' });
const cfgEs = JSON.parse(c.props.KINDLE_MI_TABLERO_pana0001 || '{}'), hEs = c.hojas[cfgEs.hoja] || { tabs: {} }, prEs = crEs.tablero && crEs.tablero.prompt || '';
ok(crEs.ok && hEs.nombre === 'Mi tablero · Ana' && hEs.tabs.Datos.filas[0].join() === 'fecha,bloque,valor,nota' && c.carpetas[cfgEs.carpeta].nombre === c.run('KMT_CARPETA_')
  && prEs === c.run('kmtPromptClaude_(B_, U_, C_)', { B_: JSON.parse(c.props.KINDLE_MI_TABLERO_pana0001).bloques, U_: 'https://docs.google.com/spreadsheets/d/' + cfgEs.hoja + '/edit', C_: cfgEs.carpeta })
  && /^Instrucciones para «Mi tablero»\n\nMi Kindle muestra «Mi tablero»/.test(prEs) && prEs.includes('en mi carpeta «Mi tablero · anotaciones»') && prEs.includes('- [vasos-de-agua] Vasos de agua · número (vasos): Cuántos vasos. Valor: solo el número (en vasos) de ese día.'),
  '4 · un Kindle en español: la hoja, la carpeta y el texto para su Claude como siempre');
const lib = api({ accion: 'libros_crear', sesion: SE, correo: 'no-es-correo' });
ok(!lib.ok && lib.error === 'Type your Google email (the one of your Gmail or Google account).', '4 · Tus libros: sus errores también en inglés');

/* 5 · La página en el navegador (si hay Playwright) */
(async () => {
  let pw = null; try { pw = require('playwright'); } catch (e) { pw = null; }
  let nav = null; if (pw) { try { nav = await pw.chromium.launch(); } catch (e) { nav = null; } }
  if (!nav) { console.log('· sin Playwright ni Chromium: la prueba de la página en el navegador se salta (corre en local)'); return; }
  try {
    const b2 = boleto(dEn), b3 = boleto(dEs);
    const abrirPagina = async (bol, idiomaCel) => {
      const ctx = await nav.newContext({ locale: idiomaCel, viewport: { width: 390, height: 844 } });
      const pg = await ctx.newPage();
      await pg.route('https://script.google.com/**', async ruta => {
        const cuerpo = JSON.parse(ruta.request().postData() || '{}');
        if (cuerpo.accion === 'libros') { const r = api(cuerpo); if (r.ok) r.libros = Object.assign(r.libros, { estado: 'listo', carpeta: 'https://drive.prueba.test/x', lista: [{ nombre: 'Libro.epub', tam: 1572864 }] }); return ruta.fulfill({ contentType: 'application/json', body: JSON.stringify(r) }); }
        return ruta.fulfill({ contentType: 'application/json', body: JSON.stringify(api(cuerpo)) });
      });
      await pg.goto('file://' + path.join(RAIZ, 'alma', 'kindle-bienvenida.html') + '#b=' + bol);
      await pg.waitForSelector('#paso-1.vivo');
      return { pg, ctx };
    };
    const { pg, ctx } = await abrirPagina(b2, 'es-ES');
    const vistos = [];
    const mirar = async donde => { vistos.push([donde, await pg.evaluate(() => document.title + '\n' + document.body.innerText + '\n' + [...document.querySelectorAll('[placeholder],[aria-label]')].map(e => (e.getAttribute('placeholder') || '') + ' ' + (e.getAttribute('aria-label') || '')).join(' '))]); };
    await mirar('bienvenida');
    const lang = await pg.evaluate(() => document.documentElement.lang);
    const paso = async (sel, donde, ms) => { await pg.click(sel); await pg.waitForTimeout(ms || 200); await mirar(donde); };
    await paso('#siguiente', 'lectura');
    await pg.fill('#f-url', 'https://sinfeed.prueba.test/x'); await paso('#f-agregar', 'lectura (una fuente que no sirve)');
    await paso('#siguiente', 'libros');
    await paso('#siguiente', 'Mi tablero (listo)');
    await paso('#rehacer', 'Mi tablero (asesoría)');
    c.respuesta = () => JSON.stringify({ mensaje: 'Done, here it is again. Do you like it?', propuesta: { bloques: [{ titulo: 'Glasses of water', tipo: 'numero', unidad: 'glasses', meta: null, como: 'How many glasses' }, { titulo: 'Walks', tipo: 'racha', unidad: '', meta: null, como: 'Yes on days I walk' }, { titulo: 'Books this year', tipo: 'progreso', unidad: 'books', meta: 12, como: '' }] } });
    await pg.fill('#msg', 'Add a walking streak'); await paso('#enviar', 'Mi tablero (propuesta)');
    await paso('#me-gusta', 'Mi tablero (correo)');
    await pg.fill('#c-correo', 'no'); await paso('#crear', 'Mi tablero (correo mal escrito)');
    await paso('#siguiente', 'listo');
    await paso('#siguiente', 'cerrar');
    const malas = vistos.map(([d, txt]) => [d, txt.split('\n').map(l => l.replace(/«Datos»/g, '')).filter(l => espanol(l))]).filter(x => x[1].length);
    ok(lang === 'en' && vistos.length >= 8 && !malas.length, '5 · navegador: con el boleto de un Kindle en inglés (celular en español) la página dice lang en y ningún paso muestra español'
      + (malas.length ? ': en ' + malas[0][0] + ' «' + malas[0][1][0] + '»' : ''));
    await ctx.close();
    const p2 = await abrirPagina(b3, 'en-US');
    const hola = await p2.pg.textContent('#hola'), lang2 = await p2.pg.evaluate(() => document.documentElement.lang), sig = await p2.pg.textContent('#siguiente');
    ok(hola === 'Hola, Ana' && lang2 === 'es' && sig === 'Empezar', '5 · navegador: con un Kindle en español (celular en inglés) la página queda en español');
    await p2.ctx.close();
  } finally { await nav.close(); }
})().catch(e => { fallas++; console.log('::error::5 · navegador: ' + e.message); }).finally(() => {
  if (fallas) { console.log(fallas + ' revisión(es) fallaron'); process.exit(1); }
});
