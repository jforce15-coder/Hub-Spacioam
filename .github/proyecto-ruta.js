/* Proyecto › Subproyecto, nunca por esfera (Juan, 8-dic-2026; Decisión 018 (docs/decisiones/018-proyecto-subproyecto.md)): «Cuando me
   pongas las conversaciones, no me pongas las esferas. Las esferas es una clasificación más que todo para el tema de
   archivos… tenemos que hablar en función de proyectos y de proyectos dentro del proyecto».
   Pirámide, escalón 2. Revisa, con dobles (sin Google ni IA):
   1. una sola función: proyectoRuta_ da «Proyecto › Subproyecto» de un pedido, una prueba, un pendiente, un proyecto del
      registro, un tema del chat o un reporte (los ejemplos de Juan: Alma App › Voz y Spacio AM › Web app Hola), y nadie más
      la redefine;
   2. ningún texto para Juan ni ninguna agrupación vuelve a usar la esfera como grupo (frases como «por esfera › proyecto»,
      «organiza por esfera», «Por esfera»), en el Hub, las páginas, el glosario, los estándares y las herramientas;
   3. las agrupaciones (registro, Centro de mando, Pruebas, tablero, correo, reporte mensual) usan la ruta;
   4. el glosario tiene Proyecto y Subproyecto, y la Esfera queda solo para archivos.
   node .github/proyecto-ruta.js [raíz] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const AS = path.join(RAIZ, 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');

/* 1 · la función única */
const caja = {}; vm.createContext(caja); vm.runInContext(leer('apps-script/proyectoruta.js'), caja);
const R = (x) => caja.proyectoRuta_(x).texto;
const casos = [
  [{ titulo: 'La voz de Alma se corta en las llamadas', area: 'proposito', fuente: 'claude' }, 'Alma App › Voz'],
  [{ nombre: 'UI de la web app Hola: el menú', origen: 'sesion_claude_code', esfera: 'Propósito', area: 'Sin área' }, 'Spacio AM › Web app Hola'],
  [{ nombre: 'Algo nuevo', area: 'Alma App › Voz' }, 'Alma App › Voz'],
  [{ proyecto: 'Alma app', tema: 'Voz' }, 'Alma App › Voz'],
  [{ nombre: 'Lo que sea', area: 'Spacio AM › Portal de socios', origen: 'sesion_claude_code' }, 'Spacio AM › Portal de socios'],
  [{ nombre: 'Kindle: tablero táctil', esfera: 'Esencia', origen: 'sesion_claude_code', area: 'Sin área' }, 'Alma App › Kindle'],
  [{ titulo: 'Ana pide toallas extra', area: 'proposito', proyecto: 'Spacio AM', fuente: 'alma' }, 'Spacio AM › Operación'],
  [{ titulo: 'Cena del sábado con la familia', area: 'relaciones', fuente: 'alma' }, 'Personal › Familia'],
  [{ nombre: 'Cotización', proyecto: 'Empresa matriz', libre: true }, 'Empresa matriz › General']
];
casos.forEach(([x, esperado]) => ok(R(x) === esperado, '1 · ' + JSON.stringify(x).slice(0, 70) + ' → ' + esperado + (R(x) !== esperado ? ' (salió ' + R(x) + ')' : '')));
const esferas = ['Propósito', 'Relaciones', 'Finanzas', 'Health', 'Comunidad', 'Esencia'];
ok(caja.PROYECTOS_.every((p) => esferas.indexOf(p.n) < 0 && p.alias.every((a) => esferas.map((e) => e.toLowerCase()).indexOf(a) < 0)), '1 · ningún proyecto del catálogo es una esfera (el primer nivel siempre es un proyecto)');
const ts = fs.readdirSync(AS).filter((f) => f.endsWith('.js'));
const def = ts.filter((f) => /function proyectoRuta_\s*\(/.test(fs.readFileSync(path.join(AS, f), 'utf8')));
ok(def.join() === 'proyectoruta.js', '1 · una sola proyectoRuta_ (en apps-script/proyectoruta.js)' + (def.length !== 1 ? ': está en ' + def.join(', ') : ''));

/* 2 · ningún texto ni agrupación por esfera */
const MAL = /esfera\s*(›|→|>)\s*(área|area|proyecto)|por esferas? (y|›|→) ?proyecto|organiza(r)? por esfera|agrupad[ao]s? por esfera|en cola por esfera|['"]Por esfera['"]|una tarjeta por esfera|cada esfera es una tarjeta/i;
const NIEGA = /nunca por esfera|no por esfera|ya no por esfera|antes:? por esfera/i;
const MIRAR = [];
const andar = (d, filtro) => { if (!fs.existsSync(path.join(RAIZ, d))) return; fs.readdirSync(path.join(RAIZ, d), { withFileTypes: true }).forEach((e) => {
  const r = path.join(d, e.name); if (e.isDirectory()) { if (!/vendor|node_modules/.test(e.name)) andar(r, filtro); } else if (filtro.test(e.name)) MIRAR.push(r); }); };
andar('apps-script', /\.js$/); andar('js', /\.js$/); andar('alma', /\.html$/); andar('playbooks', /\.(md|json)$/); andar('.claude', /\.md$/); andar('kits', /\.md$/);
['docs/GLOSARIO.md', 'ESTANDARES.md', 'docs/PIRAMIDE.md', 'index.html'].forEach((f) => { if (fs.existsSync(path.join(RAIZ, f))) MIRAR.push(f); });
const malas = [];
MIRAR.forEach((f) => leer(f).split('\n').forEach((l, i) => { if (MAL.test(l) && !NIEGA.test(l)) malas.push(f + ':' + (i + 1)); }));
ok(!malas.length, '2 · ningún texto para Juan ni agrupación usa la esfera como grupo' + (malas.length ? ': ' + malas.slice(0, 8).join(', ') +
  '. Agrupa y nombra por Proyecto › Subproyecto con proyectoRuta_ (apps-script/proyectoruta.js); la esfera es solo para archivos (Decisión 018)' : ''));
const voz = leer('apps-script/vozficha.js'), fJuan = (/VOZ_FORMATO_JUAN_ = '([^']*)'/.exec(voz) || [])[1] || '';
ok(/proyecto › subproyecto/i.test(fJuan) && !/organiza por esfera/i.test(fJuan), '2 · el formato con Juan (voz, Claudio y modo agente) organiza por proyecto › subproyecto');

/* 3 · las agrupaciones usan la ruta */
const reg = leer('apps-script/registro.js'), pend = leer('apps-script/pendientes.js'), tab = leer('apps-script/tablero.js'), cor = leer('apps-script/correotriage.js');
const pg = leer('apps-script/pruebaguiada.js'), uso = leer('apps-script/usomensual.js'), nav = leer('js/sa-nav.js'), pj = leer('alma/proyectos.html');
const cuerpo = (t, n) => { const i = t.indexOf('function ' + n + '('); if (i < 0) return ''; let p = t.indexOf('{', i), d = 0, j = p; for (; j < t.length; j++) { if (t[j] === '{') d++; else if (t[j] === '}' && !--d) break; } return t.slice(i, j + 1); };
ok(/proyectoAgrupar_\(/.test(cuerpo(reg, 'regAgrupar_')) && !/esferas/.test(cuerpo(reg, 'regAgrupar_')), '3 · registro: la vista agrupa con proyectoAgrupar_, sin esferas');
ok(/proyectoRuta_\(/.test(cuerpo(reg, 'regVista_')) && /ruta\.texto/.test(cuerpo(reg, 'regCorto_')), '3 · registro: cada proyecto lleva su ruta (también lo que ve Claudio)');
ok(/proyectos: proyectoGrupos_\(/.test(cuerpo(pend, 'pendientesTodo_')) && /proyectoRutaPoner_\(/.test(cuerpo(pend, 'pendientesTodo_')), '3 · Centro de mando: cada cosa con su ruta y la lista de proyectos');
ok(/ruta/.test(cuerpo(pg, 'pruebaTarjetas_')) && !/REG_ESFERAS_\.indexOf/.test(cuerpo(pg, 'pruebaTarjetas_')), '3 · Pruebas: por Proyecto › Subproyecto, sin ordenar por esfera');
ok(/'Por proyecto'/.test(cuerpo(tab, 'tdPendientes_')) && !/esfera/i.test(cuerpo(tab, 'tdPendientes_').replace(/\/\*[\s\S]*?\*\//g, '')), '3 · tablero: «Por proyecto»');
ok(/ruta\.texto/.test(cuerpo(cor, 'ctriTexto_')) && !/nomArea|AREAS_/.test(cuerpo(cor, 'ctriTexto_')), '3 · correo: la decisión y «En cola» por ruta');
ok(/'Por proyecto:'/.test(cuerpo(uso, 'usoMensualTexto_')) && !/r\.esferas/.test(cuerpo(uso, 'usoMensualTexto_')), '3 · reporte mensual de consumo: por proyecto');
ok(/x\.ruta/.test(cuerpo(nav, 'pvJuntar')) && !/D\.areas/.test(cuerpo(nav, 'pvJuntar')) && /D\.proyectos/.test(cuerpo(nav, 'pvTemasVista')), '3 · el Centro de mando de la app agrupa por la ruta del Hub (D.proyectos), no por D.areas');
ok(/pvSub\(x, x\.p\)/.test(cuerpo(nav, 'pvParaDonde')) && /x\.ruta/.test(cuerpo(nav, 'notiEsferas')), '3 · Pruebas y Notificaciones de la app muestran la ruta');
ok(/j\.proyectos/.test(pj) && !/j\.esferas/.test(pj), '3 · alma/proyectos.html pinta por proyecto');

/* 4 · el glosario */
const glo = leer('docs/GLOSARIO.md');
ok(/^\| \*\*Proyecto\*\* \|/m.test(glo) && /^\| \*\*Subproyecto\*\* \|/m.test(glo), '4 · el glosario tiene Proyecto y Subproyecto');
ok(/^\| \*\*Esfera\*\* \|[^\n]*solo para clasificar archivos/m.test(glo), '4 · la Esfera queda solo para archivos');

console.log(fallo ? 'Proyecto › Subproyecto: FALLA' : 'Proyecto › Subproyecto: OK');
process.exit(fallo);
