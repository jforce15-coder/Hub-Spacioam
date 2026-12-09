/* El idioma de cada Kindle (Juan, 9-dic-2026, specs/2026-12-09-kindle-ingles): español o inglés, elegido en Ajustes del
   tablero. Revisa:
   1. kiT_ (Hub, apps-script/kindleidioma.js) y Idioma.t (Kindle, tablero_idioma.lua): cada texto escrito que pasa por
      ahí tiene su inglés (si no, en un Kindle en inglés saldría en español). Dice qué texto falta y dónde.
   2. kiIdioma_, kiT_ y kiFecha_ hacen lo que dicen (solo «es» o «en»; {n}; fechas en los dos idiomas).
   3. kiCambiar_ guarda el idioma en la llave y nada más; kxAccion_ «idioma» solo acepta es o en.
   4. El Worker solo deja pasar {accion: idioma, i: es|en}. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..');
let fallas = 0;
const ok = (c, m) => { if (c) console.log('✓ ' + m); else { fallas++; console.log('::error::' + m); } };
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* Los textos escritos de una llamada: el segundo argumento de kiT_( … , '…' ) o el primero de Idioma.t("…"). */
function literales(fuente, rx) {
  const l = []; let m;
  while ((m = rx.exec(fuente))) l.push(m[1].replace(/\\(['"\\])/g, '$1'));
  return l;
}
const ctx = { console, PropertiesService: null };
vm.createContext(ctx);
for (const f of fs.readdirSync(path.join(RAIZ, 'apps-script')).filter(f => /^kindleidioma.*\.js$/.test(f))) vm.runInContext(leer('apps-script/' + f), ctx);
const EN = vm.runInContext('kiDic_()', ctx);   // KI_EN_ y los diccionarios de cada parte (KI_EN_VISTAS_, KI_EN_LECTURA_, KI_EN_CELULAR_)

/* 1 · Un texto vive en UN solo diccionario (9-dic-2026: al juntar las partes, la Lectura y el celular traducían distinto
   el mismo tema y ganaba el último): si una parte necesita un texto que ya tiene otra, lo usa, no lo repite. */
{
  const dueno = {}, repetidos = [];
  for (const f of fs.readdirSync(path.join(RAIZ, 'apps-script')).filter(f => /^kindleidioma.*\.js$/.test(f))) {
    const c = {}; vm.createContext(c); vm.runInContext(leer('apps-script/' + f), c);
    for (const n of Object.keys(c).filter(n => /^KI_EN_\w*_$/.test(n))) for (const k of Object.keys(c[n])) {
      if (dueno[k]) repetidos.push('«' + k + '» en ' + dueno[k] + ' y ' + n); else dueno[k] = n;
    }
  }
  ok(!repetidos.length, '1 · Hub: cada texto está en un solo diccionario (KI_EN_, KI_EN_VISTAS_, KI_EN_LECTURA_, KI_EN_CELULAR_)' + (repetidos.length ? ': ' + repetidos.slice(0, 3).join(' · ') + (repetidos.length > 3 ? ' y ' + (repetidos.length - 3) + ' más' : '') : ''));
}

/* 1 · Hub */
const faltan = [];
for (const f of fs.readdirSync(path.join(RAIZ, 'apps-script')).filter(f => f.endsWith('.js'))) {
  const t = leer('apps-script/' + f).replace(/\/\*[\s\S]*?\*\//g, ' ');   // sin comentarios
  for (const s of literales(t, /kiT_\([^,()]*(?:\([^()]*\))?[^,()]*,\s*'((?:[^'\\]|\\.)*)'/g).concat(literales(t, /kiT_\([^,()]*(?:\([^()]*\))?[^,()]*,\s*"((?:[^"\\]|\\.)*)"/g)))
    if (!Object.prototype.hasOwnProperty.call(EN, s)) faltan.push(f + ': «' + s + '»');
}
ok(!faltan.length, '1 · Hub: cada kiT_ con un texto escrito tiene su inglés en un diccionario (KI_EN_ o el de su parte, apps-script/kindleidioma*.js)' + (faltan.length ? ': falta ' + faltan.slice(0, 5).join(' · ') + (faltan.length > 5 ? ' y ' + (faltan.length - 5) + ' más' : '') : ''));
const vacios = Object.keys(EN).filter(k => !String(EN[k]).trim() || /[ñáéíóú¿¡]/i.test(EN[k]) && !/Español|Idioma/.test(EN[k]));
ok(!vacios.length, '1 · Hub: ningún inglés de KI_EN_ está vacío o con letras del español' + (vacios.length ? ': «' + vacios[0] + '»' : ''));

/* 1 · Kindle */
const PLUG = 'kindle/koreader/tablero.koplugin/';
const lua = leer(PLUG + 'tablero_idioma.lua');
const tabla = lua.slice(lua.indexOf('local EN = {'), lua.indexOf('\n}', lua.indexOf('local EN = {')));
const enLua = new Set(literales(tabla, /\["((?:[^"\\]|\\.)*)"\]\s*=/g));
const faltanL = [];
for (const f of fs.readdirSync(path.join(RAIZ, PLUG)).filter(f => f.endsWith('.lua')))
  for (const s of literales(leer(PLUG + f).replace(/--\[\[[\s\S]*?\]\]/g, ' ').replace(/^\s*--.*$/gm, ' ').replace(/ -- .*$/gm, ' '), /Idioma\.t\("((?:[^"\\]|\\.)*)"/g)) if (!enLua.has(s)) faltanL.push(f + ': «' + s + '»');
ok(!faltanL.length, '1 · Kindle: cada Idioma.t con un texto escrito tiene su inglés en EN (tablero_idioma.lua)' + (faltanL.length ? ': falta ' + faltanL.slice(0, 5).join(' · ') + (faltanL.length > 5 ? ' y ' + (faltanL.length - 5) + ' más' : '') : ''));

/* 2 · kiIdioma_, kiT_, kiFecha_ */
const r = vm.runInContext(`[kiIdioma_(null), kiIdioma_({ idioma: 'en' }), kiIdioma_({ idioma: 'fr' }), kiIdioma_({ perfil: { tipo: 'familia' } }),
  kiT_('en', 'Listo: el tablero queda en español.'), kiT_({ idioma: 'es' }, 'Listo: el tablero queda en español.'), kiT_('en', 'Sin inglés {n}', { n: 3 }),
  kiFecha_('en', { dia: 2, d: 9, m: 11 }, 'larga'), kiFecha_('es', { dia: 2, d: 9, m: 11 }, 'larga'), kiFecha_({ idioma: 'en' }, { dia: 2, d: 9, m: 11 }, 'dia')]`, ctx);
ok(r[0] === 'es' && r[1] === 'en' && r[2] === 'es' && r[3] === 'es', '2 · kiIdioma_: solo «es» o «en»; sin idioma o con otro, español');
ok(r[4] === 'Done: the dashboard is now in English.' && r[5] === 'Listo: el tablero queda en español.' && r[6] === 'Sin inglés 3', '2 · kiT_: en inglés si lo hay, si no el español; {n} se cambia');
ok(r[7] === 'Tuesday, December 9' && r[8] === 'martes 9 de diciembre' && r[9] === 'Tuesday 9', '2 · kiFecha_: «Tuesday, December 9» y «martes 9 de diciembre»');

/* 3 · kiCambiar_ y kxAccion_ idioma */
{
  let guardado = null;
  const lista = [{ id: 'k1', huella: 'h1', nombre: 'Kindle', perfil: { tipo: 'familia', nombre: 'Christine' } }, { id: 'k2', huella: 'h2', revocado: 5 }];
  const c2 = { console, KP_PROP_: 'KINDLE_PANTALLAS', kpPantallas_: () => lista, kpGuardar_: (k, v) => { guardado = JSON.parse(JSON.stringify(v)); }, CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) } };
  vm.createContext(c2);
  for (const f of ['kindleidioma.js', 'kindleperfil.js', 'kindleacciones.js']) vm.runInContext(leer('apps-script/' + f), c2);
  c2.kdlPrincipal_ = () => 'juan'; c2.kdlMusicaDeJuan_ = () => true; c2.KT_MENU_ = [['inicio', 'Inicio'], ['spacio', 'Spacio']];
  const a = vm.runInContext(`kxAccion_(${JSON.stringify(lista[0])}, { accion: 'idioma', i: 'en' })`, c2);
  ok(a.ok && a.texto === 'Done: the dashboard is now in English.' && a.idioma === 'en' && guardado && guardado[0].idioma === 'en'
    && JSON.stringify(Object.keys(guardado[0]).sort()) === JSON.stringify(['huella', 'id', 'idioma', 'nombre', 'perfil']), '3 · accion idioma: guarda «en» en la llave (solo ese campo nuevo) y contesta en inglés');
  const b = vm.runInContext(`kxAccion_(${JSON.stringify(lista[0])}, { accion: 'idioma', i: 'fr' })`, c2);
  ok(!b.ok && b.estado === 400 && lista[0].idioma === 'en', '3 · un idioma que no es es o en no cambia nada');
  ok(vm.runInContext(`kpfPerfil_(${JSON.stringify(lista[0])}).idioma`, c2) === 'en' && vm.runInContext('kpfPerfil_(null).idioma', c2) === 'es', '3 · kpfPerfil_ trae el idioma de la llave (el principal sin idioma: español)');
  ok(vm.runInContext(`kiCambiar_('k2', 'en')`, c2) === null, '3 · una llave revocada no cambia de idioma');
}

/* 4 · Worker */
const w = leer('kindle/worker/pantalla-puente.js');
ok(/\/\^\(casa\|musica\|lectura_temas\|idioma\)\$\//.test(w) && /accion === 'idioma'\) campos\.i = \/\^\(es\|en\)\$\/\.test/.test(w), '4 · Worker: POST /accion deja pasar idioma solo con i = es o en');

if (fallas) { console.log(fallas + ' revisión(es) fallaron'); process.exit(1); }
