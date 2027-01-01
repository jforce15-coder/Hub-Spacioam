/* Chef del día (Juan, 12-dic-2026; specs/2026-12-12-recetario, H7 · T4): «cada día una receta de un chef de Chef's Table
   con 2 o 3 líneas de historia y 1 clip principal a 720p; los demás clips solo al tocar Cocinar esta». Sin red. Revisa:
     1. LA ROTACIÓN: empieza con Massimo Bottura, sigue el orden de docs/recetario-chefs.json, vuelve al 1 al terminar, dos
        días seguidos son dos chefs distintos y un día nuevo con otro chef se niega (salvo fuera_de_turno);
     2. GUARDAR (robot recetario_chef_guardar, con dobles): historia de 2 o 3 líneas, receta con ingredientes y pasos,
        fuente https, clip «aceptado» solo con la revisión de fotogramas completa y en sí, el día se junta con lo guardado,
        solo los últimos 8 días y nada en el repo;
     3. LEER (app recetarioChef): con sesión, el de hoy (o el último antes) y hasta 7 anteriores; el clip solo si está
        aceptado; «Cocinar esta» (recetarioChefCocinar) pide los demás clips una vez y solo el principal;
     4. LA PÁGINA: la portada de A (Juan, 12-dic-2026: «La del chef de la semana siempre debería estar como la principal»),
        el círculo en B primero, más grande y con su miniatura (foto o monograma con su color, nunca un disco liso), cada
        historia con su miniatura y su nombre; la ficha por el documental con historia, receta, crédito con enlace y el clip
        o la foto sobre el monograma; lo del Hub se pinta escapado; «Cocinar esta» pide los clips solo al tocarla;
     5. LOS ENRUTADORES, el cupo y el glosario.
   node .github/recetario-chef.js apps-script */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), DIR = path.join(RAIZ, process.argv[2] || 'apps-script');
let fallo = 0; const ok = (c, m, hacer) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (hacer ? ' → ' + hacer : '')); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const GS = leer(path.join(DIR, 'recetariochef.js')), COD = leer(path.join(DIR, 'Código.js')), CUPO = leer(path.join(DIR, 'cupo.js'));
const JS = leer(path.join(RAIZ, 'js', 'alma-recetario.js')), PAG = leer(path.join(RAIZ, 'alma', 'cocina.html')), GLO = leer(path.join(RAIZ, 'docs', 'GLOSARIO.md'));
const CHEFS = JSON.parse(leer(path.join(RAIZ, 'docs', 'recetario-chefs.json'))).chefs;
const cuerpo = (t, nombre) => { const i = t.indexOf('function ' + nombre + '('); if (i < 0) return ''; let n = 0, j = t.indexOf('{', i); for (let k = j; k < t.length; k++) { if (t[k] === '{') n++; else if (t[k] === '}' && --n === 0) return t.slice(i, k + 1); } return ''; };

/* Dobles de Apps Script */
const props = {}; let principal = true;
const sb = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; }, getKeys: () => Object.keys(props) }) },
  Utilities: { formatDate: (d, z, f) => d.toISOString().slice(0, 10) },
  candadoTomar_: () => () => {}, calendarioZonaJuan_: () => 'Europe/Madrid',
  vozWebAdmin_: ses => ({ email: ses.email, principal }), esAdminPrincipal_: adm => !!(adm && adm.principal), console
};
vm.createContext(sb); vm.runInContext(GS, sb);
const ses = { email: 'prueba@ejemplo.com' };
const marcasSi = {}; sb.RCT_REVISION_.ids.forEach(k => { marcasSi[k] = true; });
const DIA = (b, extra) => Object.assign({
  dia: b, chef: 'Massimo Bottura',
  historia: 'Abrió su osteria en Módena en los noventa y al principio el pueblo no entendía su cocina. Con los años la tradición emiliana se volvió arte y su mesa, una de las más premiadas del mundo.',
  receta: { titulo: 'Parmigiano en texturas', ingredientes: ['Parmigiano de 24 meses', 'Leche entera'], pasos: ['Ralla el queso fino.', 'Calienta la leche sin que hierva y funde el queso.'], temp_c: 80, minutos: 20 },
  fuente: { nombre: 'Revista de ejemplo', url: 'https://ejemplo.com/receta' }, clip_estado: 'sin_clip'
}, extra || {});

/* 1 · La rotación */
ok(sb.RCT_CHEFS_.length === CHEFS.length && sb.RCT_CHEFS_[0].nombre === 'Massimo Bottura' && sb.RCT_CHEFS_.every((c, i) => c.orden === i + 1 && c.nombre === CHEFS[i].nombre), '1 · la rotación del Hub es la de docs/recetario-chefs.json y empieza con Massimo Bottura');
let s = sb.rctChefSiguienteRobot_({ dia: '2026-12-13' });
ok(s.ok && s.chef.id === 'bottura' && !s.ya_guardado, '1 · sin nada guardado, el primero es Massimo Bottura');
let g = sb.rctChefGuardarRobot_(DIA('2026-12-13'));
ok(g.ok && g.chef_id === 'bottura', '1 · se guarda el día de Bottura' + (g.error ? ' (' + g.error + ')' : ''));
s = sb.rctChefSiguienteRobot_({ dia: '2026-12-14' });
ok(s.chef.id === CHEFS[1].id, '1 · al día siguiente toca el segundo (' + CHEFS[1].nombre + '): dos días, dos chefs');
g = sb.rctChefGuardarRobot_(DIA('2026-12-14'));
ok(!g.ok && /le toca a Enrique Olvera/.test(g.error), '1 · un día nuevo con otro chef se niega y dice a quién le toca');
g = sb.rctChefGuardarRobot_(DIA('2026-12-14', { chef: 'Enrique Olvera' }));
ok(g.ok && sb.rctChefLeer_('2026-12-14').restaurante === 'Pujol', '1 · con el chef que toca se guarda (restaurante y ciudad de la rotación si no vienen)');
ok(sb.rctChefGuardarRobot_(DIA('2026-12-15', { chef: 'Jamie Oliver', fuera_de_turno: true })).ok, '1 · fuera_de_turno deja guardar otro (si un restaurante cerró)');
props.RECETARIO_CHEF_ULTIMO = 'oliver|2026-12-15';
ok(sb.rctChefSiguienteRobot_({ dia: '2026-12-16' }).chef.id === 'bottura', '1 · después del último (56) vuelve al 1');
ok(!sb.rctChefGuardarRobot_(DIA('2026-12-16', { chef: 'Chef Inventado', fuera_de_turno: true })).ok, '1 · un chef fuera de la rotación no se guarda');

/* 2 · Guardar */
const malo = (x, rx, nom) => { const r = sb.rctChefGuardarRobot_(DIA('2026-12-13', x)); ok(!r.ok && rx.test(r.error || ''), '2 · se niega: ' + nom + (r.ok ? ' (lo guardó)' : ' (' + r.error + ')')); };
malo({ historia: 'Corta.' }, /de 60 a 420/, 'historia de una palabra');
malo({ historia: 'Una idea larga para llenar. Otra idea más para seguir. Una tercera que todavía cabe. Y una cuarta que ya sobra aquí.' }, /2 o 3 líneas/, 'historia de 4 oraciones');
ok(sb.rctChefGuardarRobot_(DIA('2026-12-13', { historia: 'Nació en Washington D. C. y aprendió en la cocina de su abuela. Hoy cocina con lo que trae el mercado cada mañana.' })).ok, '2 · «D. C.» no cuenta como dos oraciones');
malo({ receta: { ingredientes: ['uno'], pasos: ['a', 'b'] } }, /ingredientes: de 2 a 20/, 'receta con un solo ingrediente');
malo({ receta: { ingredientes: ['a', 'b'], pasos: 'todo junto' } }, /pasos va como lista/, 'pasos que no son lista');
malo({ receta: { ingredientes: ['a', 'b'], pasos: ['a', 'b'], temp_c: 140 } }, /temp_c va de 30 a 99/, 'temperatura imposible');
malo({ fuente: { nombre: 'x', url: 'http://inseguro.com' } }, /fuente con su enlace https/, 'fuente sin https');
malo({ clip_estado: 'publicado' }, /clip_estado es uno de/, 'un estado de clip que no existe');
malo({ clip_estado: 'por_revisar' }, /va clip_url/, 'por revisar sin clip');
malo({ clip_estado: 'aceptado', clip_url: 'https://cdn.ejemplo.com/a.mp4' }, /revisión de fotogramas/, 'aceptado sin revisión');
const incompleta = Object.assign({}, marcasSi); sb.RCT_REVISION_.siempre.slice(-1).forEach(k => delete incompleta[k]);
malo({ clip_estado: 'aceptado', clip_url: 'https://cdn.ejemplo.com/a.mp4', revision: { estado: 'aceptado', marcas: incompleta } }, /va completa/, 'aceptado con la revisión incompleta');
malo({ clip_estado: 'aceptado', clip_url: 'https://cdn.ejemplo.com/a.mp4', revision: { estado: 'rechazado', marcas: Object.assign({}, marcasSi, { corte_separa_en_linea: false }) } }, /queda «rechazado»/, 'aceptado con un «no» en la revisión');
g = sb.rctChefGuardarRobot_({ dia: '2026-12-13', clip_estado: 'por_revisar', clip_url: 'https://cdn.ejemplo.com/a.mp4' });
ok(g.ok && sb.rctChefLeer_('2026-12-13').historia.length > 60 && g.visible.clip_url === '', '2 · mandar solo el clip junta con lo guardado; por revisar no se muestra');
g = sb.rctChefGuardarRobot_({ dia: '2026-12-13', clip_estado: 'aceptado', clip_url: 'https://cdn.ejemplo.com/a.mp4', revision: { estado: 'aceptado', marcas: marcasSi } });
ok(g.ok && g.visible.clip_url === 'https://cdn.ejemplo.com/a.mp4', '2 · aceptado con la revisión completa y en sí: se muestra');
g = sb.rctChefGuardarRobot_({ dia: '2026-12-13', foto_final: 'https://cdn.ejemplo.com/platillo.jpg' });
ok(g.ok && g.visible.foto_final === 'https://cdn.ejemplo.com/platillo.jpg' && !('foto_url' in g.visible), '2 · foto_final (la del platillo terminado) se guarda y la app la recibe (Decisión 043)');
g = sb.rctChefGuardarRobot_({ dia: '2026-12-13', foto_url: 'https://cdn.ejemplo.com/paso.jpg' });
ok(!g.ok && /manda foto_final, la foto del platillo terminado/.test(g.error || ''), '2 · se niega: foto_url (dice que mande foto_final, la del platillo terminado)');
ok(sb.rctChefGuardarRobot_(DIA('2026-12-13', { historia: 'x'.repeat(30) + ' <b>negrita</b> ' + 'y'.repeat(40) + '.' })).ok && !/</.test(sb.rctChefLeer_('2026-12-13').historia), '2 · las etiquetas HTML se quitan al guardar');
for (let d = 17; d <= 30; d++) { const dia = '2026-12-' + d; sb.rctChefGuardarRobot_(DIA(dia, { chef: sb.rctChefSiguienteRobot_({ dia }).chef.nombre })); }
const guardados = Object.keys(props).filter(k => k.indexOf('RECETARIO_CHEF:') === 0).sort();
ok(guardados.length === 8 && guardados[0] === 'RECETARIO_CHEF:2026-12-23', '2 · solo quedan los últimos 8 días (' + guardados.length + ')');
ok(Object.values(props).every(v => v.length <= 8500) && /RCT_CHEF_TAM_ = 8500/.test(GS), '2 · cada día cabe en una propiedad (hasta 8 500 letras)');

/* 3 · Leer y «Cocinar esta» */
ok(sb.recetarioChefApi_(null, { dia: '2026-12-30' }).error === 'session', '3 · sin sesión no se lee');
let l = sb.recetarioChefApi_(ses, { dia: '2026-12-30' });
ok(l.ok && l.hoy.dia === '2026-12-30' && l.ultimos.length === 7 && l.ultimos[0].dia === '2026-12-29', '3 · el de hoy y los 7 anteriores, del más nuevo al más viejo');
l = sb.recetarioChefApi_(ses, { dia: '2026-12-31' });
ok(l.hoy.dia === '2026-12-30', '3 · si la tarea de hoy todavía no corrió, se ve el último');
ok(!('revision' in l.hoy) && !('guardado' in l.hoy), '3 · la app no recibe la revisión ni datos internos');
principal = false;
ok(sb.recetarioChefCocinarApi_(ses, { dia: '2026-12-30' }).pedido === false && !sb.rctChefLeer_('2026-12-30').pedido_clips, '3 · alguien que no es el principal no pide clips (créditos)');
principal = true;
const c1 = sb.recetarioChefCocinarApi_(ses, { dia: '2026-12-30' }), c2 = sb.recetarioChefCocinarApi_(ses, { dia: '2026-12-30' });
ok(c1.pedido && !c1.ya && c2.ya, '3 · «Cocinar esta» pide los demás clips una sola vez');
s = sb.rctChefSiguienteRobot_({ dia: '2026-12-31' });
ok(s.pedidos.length === 1 && s.pedidos[0].dia === '2026-12-30', '3 · la tarea diaria ve el pedido');
sb.rctChefGuardarRobot_({ dia: '2026-12-30', pedido_atendido: true });
ok(sb.rctChefSiguienteRobot_({ dia: '2026-12-31' }).pedidos.length === 0, '3 · al atenderlo deja de aparecer');
ok(sb.rctChefSiguienteRobot_({ dia: '2026-12-29' }).pedidos.length === 0 && /if \(d && d\.pedido_clips && !d\.pedido_atendido\)/.test(GS), '3 · ningún clip extra sin «Cocinar esta»');
ok((GS.match(/getProperty\(RCT_CHEF_PROP_/g) || []).length === 1 && (GS.match(/setProperty\(RCT_CHEF_PROP_/g) || []).length === 1, '3 · una sola función lee los días y una los escribe');

/* 4 · La página */
const A = cuerpo(JS, 'bibA'), B = cuerpo(JS, 'circulos'), F = cuerpo(JS, 'filaChef'), D = cuerpo(JS, 'docChef'), M = cuerpo(JS, 'chefMedia');
const P = cuerpo(JS, 'portadaChef'), T = cuerpo(JS, 'tarjChef'), CF = cuerpo(JS, 'chefFondo'), MI = cuerpo(JS, 'miniatura');
ok(/var c = CH\.hoy/.test(A) && /if \(c\) h \+= portadaChef\(c\);/.test(A) && A.indexOf('portadaChef(c)') < A.indexOf("fila('Nuevas esta semana'") && /data-acc="chef"/.test(P) && /Ver la receta/.test(P), '4 · A: el Chef del día es la portada, al frente y antes que todo; sin chef, la receta destacada');
ok(/\(c \? tarjDestacada\(\) : ''\)/.test(A) && /data-acc="receta"/.test(cuerpo(JS, 'tarjDestacada')) && /<div class="estante">/.test(A), '4 · A: con el chef de portada, la receta destacada va primera en el estante que se desliza');
ok(/fila\('Chef del día'/.test(F) && /CH\.ultimos\.map\(tarjChef\)/.test(F) && /chefFondo\(u\)/.test(T), '4 · A: los chefs de los días anteriores en su fila, cada uno con su monograma o su foto');
ok(B.indexOf('class="circ chef"') > -1 && /'<div class="circulos"><div class="filaH">' \+ chef \+/.test(B) && /chefFondo\(c\)/.test(B) && /esc\(chefCorto\(c\.chef\)\)/.test(B) && /if \(k === 'chef' && CH\.hoy\) \{ E\.chefDia = CH\.hoy\.dia; abrirDoc\('chef'\)/.test(JS), '4 · B: el círculo del Chef del día va primero, con su monograma (o foto) y su nombre corto, y abre su ficha');
ok(/CH\.cargando \? '<button type="button" class="circ chef espera"/.test(B) && /CH\.cargando = !!o\.hub;\s*\/\/[^\n]*\n\s*pintarBib\(\);/.test(cuerpo(JS, 'montar')), '4 · B: mientras el Chef del día llega del Hub, su círculo guarda el primer lugar');
ok(/miniatura\(x\[2\], x\[1\], hay\)/.test(B) && !/<i style="background:' \+ (c|x)\[1\] \+ '"><\/i>/.test(B) && /<svg/.test(MI) && /portada\(RECETA\)/.test(MI), '4 · B: cada historia lleva su miniatura (la foto final o el dibujo de su categoría), nunca un disco liso');
const DIB = (JS.match(/var DIBUJO = \{([\s\S]*?)\n  \};/) || [, ''])[1];
const sinDibujo = ['fav', 'carne', 'huevos', 'pollo', 'pescado', 'verduras', 'postres'].filter(k => !new RegExp('\\b' + k + ": '").test(DIB));
ok(!sinDibujo.length, '4 · B: cada categoría tiene su dibujo (la foto de las que tienen receta es su foto final: .github/recetario.js, paso 6)' + (sinDibujo.length ? ' (sin dibujo: ' + sinDibujo.join(', ') + ')' : ''));
ok(/E\.dpant === 'chef' \? docChef\(\)/.test(JS) && (JS.match(/doc\.innerHTML = \(/g) || []).length === 1, '4 · la ficha sube por el mismo documental (una sola función lo pinta)');
ok(/esc\(c\.chef\)/.test(D) && /esc\(c\.restaurante\)/.test(D) && /esc\(c\.historia\)/.test(D) && /li\(ing\)/.test(D) && /li\(pas\)/.test(D) && /target="_blank" rel="noopener"/.test(D) && /Receta original/.test(D), '4 · la ficha: chef, restaurante, historia, ingredientes, pasos y el crédito con el enlace');
ok(/<video class="sobre"/.test(M) && /class="foto"/.test(M) && /if \(u\) return chefFondo\(c\) \+/.test(M) && /if \(f\) return chefFondo\(c\) \+/.test(M) && /return chefFondo\(c\);/.test(M) && /class="cfondo"/.test(CF) && /esc\(iniciales\(c\.chef\)\)/.test(CF), '4 · la ficha: el clip si existe (con la foto final de portada); sin clip, la foto final; siempre sobre el monograma con su color');
ok(/var f = chefFinal\(c\);\s*return f \? chefFondo\(c\) \+ '<img class="foto"[^;]*: chefMedia\(c\);/.test(cuerpo(JS, 'chefPortada')), '4 · A: la portada del Chef del día es su foto final cuando la tiene (Decisión 043); si no, el clip o el monograma');
const W = { document: {} }; vm.createContext(W); W.window = W; vm.runInContext(JS, W);
ok(['Massimo Bottura', 'Norma Listman y Saqib Keval', 'Duangporn «Bo» Songvisava'].map(n => W.Recetario.chefCorto(n) + '/' + W.Recetario.iniciales(n)).join() === 'Bottura/MB,Listman y Keval/LK,Songvisava/DS', '4 · el nombre corto y el monograma de cada chef (sin apodos; dos chefs con «y»)');
const sinEsc = [F, D, B, M, P, T, CF, cuerpo(JS, 'chefPortada')].join('\n').match(/\+ (c|u|CH\.hoy)\.(chef|restaurante|ciudad|historia|dia|foto_final|clip_url)\b/g);
ok(!sinEsc, '4 · todo lo que llega del Hub se pinta con esc()' + (sinEsc ? ' (sin escapar: ' + sinEsc.join(', ') + ')' : ''));
ok(/o\.hub\('recetarioChefCocinar', \{ dia: c\.dia \}\)/.test(cuerpo(JS, 'chefCocinar')) && (JS.replace(/\/\*[\s\S]*?\*\//g, '').match(/recetarioChefCocinar/g) || []).length === 1 && /else if \(a === 'chefCocinar'\) chefCocinar\(v\)/.test(JS), '4 · los demás clips se piden SOLO al tocar «Cocinar esta»');
ok(/o\.hub\('recetarioChef', \{ dia: hoyLocal\(\) \}\)/.test(cuerpo(JS, 'chefCargar')) && /chefCargar\(\);/.test(cuerpo(JS, 'montar')), '4 · al abrir Cocina pide el Chef del día de la fecha del aparato');
ok(/if \(E\.dpant === 'chef' \|\|/.test(cuerpo(JS, 'gestos')), '4 · en la ficha deslizar de lado no salta a las escenas de la hamburguesa');
ok(/\.rc \.cfondo \{/.test(PAG) && /\.rc \.circ\.chef i \{/.test(PAG) && /\.rc \.dchef \{/.test(PAG) && /\.rc\[data-vista="A"\] \.dchef/.test(PAG) && ['.rc .dchef {', '.rc .circ.chef i {', '.rc .vA .portada {'].every(x => PAG.indexOf(x) > -1 && PAG.indexOf(x) < PAG.indexOf('/* recetario:fin */')), '4 · los estilos del Chef del día, los círculos y la portada van dentro del bloque del Recetario (el banco los copia)');
ok(/\.rc \.vA \.portada \{[^}]*height: 100%/.test(PAG) && /@media \(max-height: 520px\) \{[^@]*\.rc \.vA \.tarj \{/.test(PAG) && /\.rc \.vA \.txt \{[^}]*calc\(var\(--sl\) \+ 28px\)/.test(PAG), '4 · A en el teléfono acostado: la portada llena la pantalla, el texto respeta las zonas seguras y el estante cabe sin bajar');
ok(/alma-recetario\.js\?v=2026-12-(12-(historias|coccion|se-queda|foto-final|libro)|24-casita|31-(segura|formas2))|alma-recetario\.js\?v=2027-01-01-titulo/.test(PAG), '4 · Cocina pide la versión nueva del Recetario');

/* 5 · Enrutadores, cupo y glosario */
ok(/case 'recetarioChef': return json_\(recetarioChefApi_\(ses, body\)\)/.test(COD) && /case 'recetarioChefCocinar': return json_\(recetarioChefCocinarApi_\(ses, body\)\)/.test(COD), '5 · la app: recetarioChef y recetarioChefCocinar con la sesión');
const bot = cuerpo(COD, 'dsBotApi_');
ok(/case 'recetario_chef_guardar': return json_\(rctChefGuardarRobot_\(body\)\)/.test(bot) && /case 'recetario_chef_siguiente': return json_\(rctChefSiguienteRobot_\(body\)\)/.test(bot), '5 · el robot (con su llave): recetario_chef_guardar y recetario_chef_siguiente');
ok(/recetarioChef recetarioChefCocinar/.test(CUPO), '5 · las acciones de la app cuentan en el canal «inicio» del cupo');
ok(/^\| \*\*Chef del día\*\* \|/m.test(GLO) && /^\| \*\*Armador de clips\*\* \|/m.test(GLO), '5 · el glosario tiene «Chef del día» y «Armador de clips»');

if (fallo) process.exit(1);
console.log('Chef del día OK');
