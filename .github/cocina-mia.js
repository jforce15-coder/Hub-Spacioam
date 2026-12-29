/* Mi cocina (Juan, 17-dic-2026; Decisión 086 (docs/decisiones/086-cocina-herramientas-y-disenador.md)): Herramientas, Ficha, Diseñador de cocina, Desayunos rápidos y Logros.
   Sin navegador, con dobles:
   1. Sin marcas: ni Lékué, Westmark, Cosori, Siemens, Sage, Instant Pot, Dunavox ni Breville en el código de la Cocina ni en
      los nombres de assets/cocina (el folleto es solo referencia de estilo; los nombres comerciales viven en el Hub, privados).
   2. Los Desayunos rápidos: de 6 a 12 (Juan pidió uno más el 29-dic-2026), cada uno con su herramienta, su foto y la seguridad de los niños; los pasos de
      microondas dicen 800 W y la receta lleva la nota de que cambia según el microondas.
   3. Un solo vocabulario de tipos: los de la página (js/alma-cocina-mia.js) son los del Hub (CMI_TIPOS_), y cada receta usa
      solo tipos que existen.
   4. Los dos ganchos del Diseñador existen y hoy vuelven vacíos (nutrición de Body Skills, inventario de la cocina).
   5. El Diseñador: 3 o 4 opciones, siempre exactamente una «más sana» y primero; nada que pida una herramienta que la
      persona no tiene; lo raro del modelo se descarta. Una sola llamada al modelo, por claude_ (tacha secretos).
   6. Logros en el Núcleo común: un solo archivo (apps-script/logros.js y js/sa-logros.js), únicos por módulo y clave;
      cocinar con una herramienta nueva sube el Nivel de cocina.
   node .github/cocina-mia.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.argv[2] || path.join(__dirname, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const CMI = leer('apps-script/cocinamia.js'), LOG = leer('apps-script/logros.js'), MIA = leer('js/alma-cocina-mia.js'), REC = leer('js/alma-cocina-recetas.js');
const SAL = leer('js/sa-logros.js'), CO = leer('alma/cocina.html'), LIB = leer('js/alma-cocina-libro.js'), COD = leer('apps-script/Código.js');

/* ── 1 · sin marcas ── */
const MARCAS = /l[eé]ku[eé]|westmark|cosori|siemens|\bsage\b|instant ?pot|dunavox|breville/i;
[['js/alma-cocina-mia.js', MIA], ['js/alma-cocina-recetas.js', REC], ['js/sa-logros.js', SAL], ['apps-script/cocinamia.js', CMI], ['apps-script/logros.js', LOG]]
  .forEach(([f, t]) => ok(!MARCAS.test(t), f + ' no nombra marcas (el folleto es solo referencia; los nombres comerciales van en el Hub)'));
const assets = fs.existsSync(path.join(R, 'assets/cocina')) ? fs.readdirSync(path.join(R, 'assets/cocina')) : [];
ok(assets.length >= 10 && !assets.some((f) => MARCAS.test(f)), 'assets/cocina tiene sus fotos y ninguna lleva marca en el nombre');

/* ── 2 · los Desayunos rápidos ── */
const w = {}; vm.runInNewContext(REC, { window: w });
const CR = w.CocinaRecetas, des = CR.desayunos();
ok(des.length >= 6 && des.length <= 12, 'de 6 a 12 Desayunos rápidos (hay ' + des.length + ')');
ok(/800 ?W/.test(CR.NOTA_800) && /cambia|var[ií]a/i.test(CR.NOTA_800), 'la nota de 800 W dice que cambia según el microondas');
ok(/adulto/i.test(CR.SEGURIDAD) && /caliente/i.test(CR.SEGURIDAD), 'la seguridad: un adulto maneja el microondas y lo caliente');
des.forEach((r) => {
  ok(r.ninos && r.herramientas.length && r.foto && assets.indexOf(r.foto + '.jpg') >= 0, r.id + ': para los niños, con su herramienta y su foto');
  const micro = r.pasos.filter((p) => p.herr === 'microondas' || p.herr === 'microondas-huevo');
  if (micro.length) ok(micro.every((p) => !p.pot || /800 ?W/.test(p.pot)) && micro.some((p) => /800 ?W/.test(p.pot || '')) && r.nota === CR.NOTA_800, r.id + ': el microondas va a 800 W con su nota');
  ok(!/\b[A-ZÁÉÍÓÚ][a-záéíóú]+ (y|e) [A-ZÁÉÍÓÚ][a-záéíóú]+\b/.test(JSON.stringify(r).replace(/"(nombre|t|n)":"[^"]*"/g, '')), r.id + ': sin nombres de personas');
});
CR.CON_FOTO.forEach((k) => ok(assets.indexOf(k + '.jpg') >= 0, 'el ingrediente «' + k + '» tiene su foto'));

/* ── 3 · un solo vocabulario de tipos ── */
const tiposHub = Object.keys(vm.runInNewContext(CMI.match(/var CMI_TIPOS_ = (\{[\s\S]*?\n\});/)[1].replace(/^/, '(') + ')', {}));
const mTipos = MIA.match(/var TIPOS = (\{[\s\S]*?\});/);
const tiposPag = mTipos ? Object.keys(vm.runInNewContext('(' + mTipos[1] + ')', {})) : [];
ok(tiposHub.length >= 12 && JSON.stringify(tiposHub.slice().sort()) === JSON.stringify(tiposPag.slice().sort()), 'los tipos de la página son los del Hub (' + tiposHub.length + ')');
ok(['conservacion', 'utensilios'].every((t) => tiposHub.indexOf(t) >= 0), 'existen los tipos «conservación» y «utensilios»');
CR.RECETAS.forEach((r) => ok(r.herramientas.every((t) => tiposHub.indexOf(t) >= 0) && r.pasos.every((p) => !p.herr || tiposHub.indexOf(p.herr) >= 0), r.id + ': usa solo tipos que existen'));

/* ── 4 · los ganchos, vacíos hoy ── */
ok(/function cocinaGanchoNutricion_\(email\) \{ return null; \}/.test(CMI) && /function cocinaGanchoInventario_\(email\) \{ return null; \}/.test(CMI), 'los dos ganchos existen y hoy vuelven vacíos');

/* ── 5 · el Diseñador con dobles ── */
function caja(o) {
  o = o || {};
  const props = {}, llamadas = [];
  const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Math, String, Number, Object, Array, RegExp, Date,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: (k) => { delete props[k]; } }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
    Utilities: { getUuid: (() => { let n = 0; return () => 'u' + (++n) + '-0000-0000-0000'; })() },
    DriveApp: {}, rctQuien_: (s) => s && s.email, candadoTomar_: () => () => {},
    claude_: (modelo, max, sys, user) => { llamadas.push({ modelo, sys, user }); return typeof o.ia === 'function' ? o.ia(user) : (o.ia || ''); } };
  vm.createContext(ctx); vm.runInContext(LOG + '\n' + CMI, ctx);
  return { X: ctx, props, llamadas };
}
const op = (t, salud, herr, sana) => ({ titulo: t, por_que: 'rico', minutos: 10, porciones: 2, salud, mas_sana: !!sana, herramientas: herr,
  ingredientes: [{ n: 'Huevo', c: '2' }], pasos: [{ t: 'Uno', d: 'Primero', herr: herr[0] }, { t: 'Dos', d: 'Después' }] });
{
  const c = caja({ ia: JSON.stringify({ opciones: [op('A', 2, ['air-fryer'], true), op('B', 5, ['olla-presion'], true), op('C', 3, ['induccion']), op('D', 4, ['horno'])] }) });
  const ses = { email: 'p@x' };
  ['air-fryer', 'olla-presion', 'induccion', 'utensilios'].forEach((t, i) => c.X.cmiPoner_('p@x', { nombre: 'Marca ' + i, tipo: t }, true));
  const r = c.X.cocinaApi_(ses, { que: 'disenar', comida: 'cena', antojo: 'algo rico' });
  ok(r.ok && r.opciones.length === 3, 'el Diseñador quita lo que pide una herramienta que la persona no tiene (horno) y quedan 3');
  ok(r.opciones.filter((x) => x.mas_sana).length === 1 && r.opciones[0].mas_sana && r.opciones[0].titulo === 'B', 'exactamente una «más sana», la de más salud, y va primero');
  ok(c.llamadas.length === 1 && c.llamadas[0].modelo === 'claude-haiku-5-5', 'una sola llamada al modelo rápido, por claude_ (tacha secretos)');
  ok(!/Marca \d/.test(c.llamadas[0].user) && /air-fryer/.test(c.llamadas[0].user), 'al modelo van los tipos genéricos, nunca el nombre comercial de la persona');
  ok(r.ganchos && r.ganchos.nutricion === null && r.ganchos.inventario === null, 'los ganchos viajan vacíos');
  const r2 = caja({ ia: 'no sé, quizá pasta' }).X.cocinaApi_(ses, { que: 'disenar', comida: 'cena' });
  ok(!r2.ok && r2.error === 'rara', 'si el modelo contesta raro, «rara» y la página usa su recetario');
  const r3 = caja({ ia: JSON.stringify({ opciones: [op('A', 2, ['horno']), op('B', 5, ['horno'])] }) }).X.cocinaApi_(ses, { que: 'disenar' });
  ok(!r3.ok, 'menos de 3 opciones buenas no se muestran');
}

/* ── 6 · Logros y Nivel de cocina ── */
{
  const c = caja(), ses = { email: 'p@x' };
  c.X.cmiPoner_('p@x', { nombre: 'Mi freidora', tipo: 'air-fryer' }, true);
  const n0 = c.X.cmiNivel_('p@x').puntos;
  const h1 = c.X.cocinaApi_(ses, { que: 'hecho', receta: { id: 'tostadas', nombre: 'Tostadas', herramientas: ['air-fryer'], tecnica: 'aire' } });
  ok(h1.ok && h1.logros.some((l) => l.clave === 'primera-receta') && h1.logros.some((l) => l.clave === 'herr-usada:air-fryer' && /Ahora cocinas con/.test(l.titulo)), 'la primera receta y «Ahora cocinas con…» se desbloquean');
  ok(h1.nivel.puntos > n0, 'desbloquear una herramienta o técnica sube el Nivel de cocina');
  const h2 = c.X.cocinaApi_(ses, { que: 'hecho', receta: { id: 'tostadas', nombre: 'Tostadas', herramientas: ['air-fryer'], tecnica: 'aire' } });
  ok(h2.ok && !h2.logros.length, 'un logro se gana una sola vez');
  const lg = c.X.logrosApi_(ses, { modulo: 'cocina' });
  ok(lg.ok && lg.nuevos.length === 3, 'los logros nuevos llegan para el aviso');
  c.X.logrosApi_(ses, { que: 'visto', ids: lg.nuevos.map((x) => x.id) });
  ok(!c.X.logrosApi_(ses, { modulo: 'cocina' }).nuevos.length, 'vistos, no se vuelven a avisar');
  ok(c.X.logroOtorgar_('p@x', { modulo: 'bodyskills', clave: 'x', titulo: 'T', puntos: 2 }) && !c.X.logroOtorgar_('p@x', { modulo: 'otro', clave: 'x' }), 'Body Skills usa la misma pieza; un módulo desconocido no');
  const sv = caja().X.cocinaHerrSembrarRobot_;
  ok(typeof sv === 'function' && /function cocinaHerrSembrarRobot_[\s\S]*?cmiPoner_\(email, h, true\)/.test(CMI) && !/logroOtorgar_/.test(CMI.slice(CMI.indexOf('function cocinaHerrSembrarRobot_'), CMI.indexOf('function cocinaHerrVerRobot_'))), 'sembrar por el robot no da logros');
}
ok((leer('apps-script/logros.js').match(/function logroOtorgar_/g) || []).length === 1 && !/function logroOtorgar_/.test(CMI), 'Logros: una sola pieza en el Núcleo común (apps-script/logros.js)');
ok(/window\.SALogros|w\.SALogros\s*=/.test(SAL) && !/SALogros\s*=/.test(MIA), 'el aviso de logros es uno (js/sa-logros.js) y Mi cocina lo usa');
ok(/case 'cocina': return json_\(cocinaApi_\(ses, body\)\)/.test(COD) && /case 'logros': return json_\(logrosApi_\(ses, body\)\)/.test(COD), 'el Hub atiende «cocina» y «logros» con la sesión');
ok(/case 'cocina_herramientas_sembrar'/.test(COD) && /case 'cocina_herramientas_ver'/.test(COD), 'el robot siembra y ve el inventario');

/* ── la página ── */
['sa-microfono.js', 'sa-logros.js', 'alma-cocina-recetas.js', 'alma-cocina-mia.js'].forEach((f) => ok(new RegExp('<script src="../js/' + f.replace('.', '\\.') + '\\?v=').test(CO), 'alma/cocina.html carga ' + f));
ok(/comidas: Mia \? Mia\.COMIDAS/.test(CO) && /data-lb="comida"/.test(LIB), 'el Libro muestra las Comidas del día y abren el Diseñador');
ok(/Mia\.video\(\)/.test(CO), 'abrir el documental cuenta un video para el Nivel de cocina');
ok(!/data-foco>[^<]*<\/textarea>/.test(MIA) && !/id="cm-antojo"[^>]*data-foco/.test(MIA), 'el campo del antojo no toma el foco solo (en el iPhone abriría el teclado)');
ok((MIA.match(/setInterval\(/g) || []).length === 1 && !/requestAnimationFrame/.test(MIA), 'un solo bucle: el temporizador del paso');

if (fallo) process.exit(1); else console.log('OK · Mi cocina');
