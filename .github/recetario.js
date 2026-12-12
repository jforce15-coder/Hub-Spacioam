/* Recetario de Alma (Juan, 12-dic-2026: «Quería el A en modo horizontal (iPad). En modo vertical quería el modo historias,
   B. Y el C lo utilizáramos cada vez que en el B se presione el botón Cocinar esta: que se abra hacia arriba con estilo
   documental»). Sin red ni navegador. Revisa:
     1. LAS FAVORITAS: se guardan por persona en el Hub (apps-script/recetario.js, RECETARIO_FAV:<correo>), solo con sesión,
        ids limpios, la más nueva primero, el tope RCT_FAV_MAX_ y en trozos si no caben en una propiedad; con dobles;
     2. LAS TRES VISTAS: horizontal → A, vertical → B (matchMedia de la orientación), «Cocinar esta» y «Cocinar» abren el
        documental C, que sube desde abajo; UNA función pinta la biblioteca (pintarBib) y UNA el documental (pintarDoc);
     3. LA RECETA: video solo en los pasos de acción (meter la bolsa, sellar) y uno por término (52/56/58/60 °C); los demás
        con foto, y cada foto existe en assets/recetario/; nada de ChefSteps en textos, fotos ni videos;
     4. EL JOULE: «Cocinar con el Joule» usa el mismo puente que Ajustes del Joule (accion "joule": iniciar con temp_c y
        minutos, comida, parar) y AlmaJoule.evento le pasa cada evento al Recetario; sin la app se simula y lo dice;
     5. EL GLOSARIO tiene «Recetario» y «Término».
   node .github/recetario.js apps-script */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..'), DIR = path.join(RAIZ, process.argv[2] || 'apps-script');
let fallo = 0; const ok = (c, m, hacer) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m + (hacer ? ' → ' + hacer : '')); fallo = 1; } };
const leer = f => fs.readFileSync(f, 'utf8');
const RCT = leer(path.join(DIR, 'recetario.js')), COD = leer(path.join(DIR, 'Código.js'));
const JS = leer(path.join(RAIZ, 'js', 'alma-recetario.js')), PAG = leer(path.join(RAIZ, 'alma', 'cocina.html')), GLO = leer(path.join(RAIZ, 'docs', 'GLOSARIO.md'));
const cuerpo = (t, nombre) => { const i = t.indexOf('function ' + nombre + '('); if (i < 0) return ''; let n = 0, j = t.indexOf('{', i); for (let k = j; k < t.length; k++) { if (t[k] === '{') n++; else if (t[k] === '}' && --n === 0) return t.slice(i, k + 1); } return ''; };

/* 1 · Las favoritas */
ok(/case 'recetarioFavoritas': return json_\(recetarioFavoritasApi_\(ses\)\)/.test(COD) && /case 'recetarioFavorita': return json_\(recetarioFavoritaApi_\(ses, body\)\)/.test(COD), '1 · recetarioFavoritas y recetarioFavorita están en el enrutador (con la sesión)');
const props = {}, sb = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; } }) },
  candadoTomar_: () => () => {}, notifQuien_: ses => (ses && ses.email ? String(ses.email).toLowerCase() : ''), console
};
vm.createContext(sb); vm.runInContext(RCT, sb);
const juan = { email: 'Prueba@Ejemplo.com' }, otra = { email: 'otra@ejemplo.com' };
ok(!sb.recetarioFavoritasApi_(null).ok && sb.recetarioFavoritaApi_(null, { id: 'hamburguesa-sous-vide', on: true }).error === 'session', '1 · sin sesión no se lee ni se guarda');
ok(sb.recetarioFavoritasApi_(juan).favoritas.length === 0, '1 · de fábrica no hay favoritas');
let r = sb.recetarioFavoritaApi_(juan, { id: 'hamburguesa-sous-vide', on: true });
sb.recetarioFavoritaApi_(juan, { id: 'huevo-63', on: true });
r = sb.recetarioFavoritasApi_({ email: 'prueba@ejemplo.com' });
ok(r.ok && r.favoritas.join() === 'huevo-63,hamburguesa-sous-vide', '1 · se guarda por persona (correo sin mayúsculas), la más nueva primero');
ok(sb.recetarioFavoritasApi_(otra).favoritas.length === 0, '1 · las de otra persona no cambian');
ok(sb.recetarioFavoritaApi_(juan, { id: 'hamburguesa-sous-vide', on: false }).favoritas.join() === 'huevo-63', '1 · quitar una deja las demás');
ok(!sb.recetarioFavoritaApi_(juan, { id: '../x,y', on: true }).ok && !sb.recetarioFavoritaApi_(juan, { id: 'a'.repeat(60), on: true }).ok, '1 · un id raro o larguísimo no se guarda');
for (let i = 0; i < sb.RCT_FAV_MAX_ + 5; i++) sb.recetarioFavoritaApi_(otra, { id: 'receta-de-prueba-larga-numero-' + String(i).padStart(4, '0'), on: true });
r = sb.recetarioFavoritasApi_(otra);
ok(r.favoritas.length === sb.RCT_FAV_MAX_ && Object.keys(props).filter(k => k.indexOf('RECETARIO_FAV:otra@ejemplo.com') === 0).length > 1 && Object.values(props).every(v => v.length <= sb.RCT_TROZO_), '1 · ' + sb.RCT_FAV_MAX_ + ' favoritas largas caben, en trozos de hasta ' + sb.RCT_TROZO_ + ' letras');
ok(/quita una/.test(sb.recetarioFavoritaApi_(otra, { id: 'una-mas', on: true }).error || ''), '1 · pasar el tope dice qué hacer (quitar una)');
ok(!/rec[A-Z]\w*_\s*\(/.test(RCT.replace(/recetario\w*Api_/g, '')), '1 · los nombres van con rct (rec es de recetas.js)');
ok(/hub\('recetarioFavoritas'\)/.test(JS) && /hub\('recetarioFavorita', \{ id: RECETA\.id, on: on \}\)/.test(JS) && /localStorage/.test(cuerpo(JS, 'favLocal')) && (JS.match(/localStorage/g) || []).length === (cuerpo(JS, 'favLocal').match(/localStorage/g) || []).length && /try \{/.test(cuerpo(JS, 'favLocal')), '1 · la página pide y guarda en el Hub; la copia del aparato vive en UNA función, con try');

/* 2 · Las tres vistas */
ok(/matchMedia\('\(orientation: landscape\)'\)/.test(JS) && /vistaBib = horizontal\(\) \? 'A' : 'B'/.test(JS), '2 · horizontal → A (Netflix), vertical → B (historias)');
ok(/if \(a === 'receta'\) abrirDoc\(\)/.test(JS) && /Cocinar esta<\/button>/.test(cuerpo(JS, 'bibB')) && /data-acc="receta">Cocinar esta/.test(cuerpo(JS, 'bibB')) && /data-acc="receta">▶ Cocinar/.test(cuerpo(JS, 'bibA')), '2 · «Cocinar esta» (B) y «Cocinar» (A) abren el documental C');
ok(/\.rc-doc \{[^}]*transform: translateY\(100%\)/.test(PAG) && /\.rc\.doc-on \.rc-doc \{[^}]*transform: none/.test(PAG), '2 · el documental sube desde abajo');
ok(/Capítulo · /.test(cuerpo(JS, 'docPortada')) && /class="mosaico"/.test(cuerpo(JS, 'docPaso')) && /on \? vid\(t\.clip\)/.test(cuerpo(JS, 'docPaso')) && /class="linea"/.test(cuerpo(JS, 'linea')), '2 · C: «Capítulo · …» sobre el video, el mosaico de 4 con solo el elegido corriendo y la línea de tiempo');
ok((JS.match(/bib\.innerHTML =/g) || []).length === 1 && (JS.match(/doc\.innerHTML = \(/g) || []).length === 1, '2 · una sola función pinta la biblioteca y una el documental');
ok(/arriba\(\) \+ circulos\(\)/.test(cuerpo(JS, 'bibB')) && /class="circulos"/.test(cuerpo(JS, 'circulos')) && /id="rc-rueda"/.test(cuerpo(JS, 'bibB')) && /Nuevas esta semana/.test(cuerpo(JS, 'bibA')) && /Tus favoritas/.test(cuerpo(JS, 'bibA')), '2 · B con círculos y rueda del término; A con Nuevas esta semana y Tus favoritas');

/* 3 · La receta */
const w = { document: {} }; vm.createContext(w); w.window = w; vm.runInContext(JS, w);
const R = w.Recetario;
ok(R && R.PASOS.filter(Boolean).length === 8 && R.TERM.map(t => t.c).join() === '52,56,58,60' && R.TERM.filter(t => t.fav).map(t => t.c).join() === '56', '3 · 8 pasos y los términos 52, 56 (la favorita), 58 y 60 °C');
const conVideo = R.PASOS.filter(p => p && p.clip).map(p => p.c);
ok(conVideo.join() === 'Al agua,Sellar' && R.PASOS.filter(p => p && !p.clip && !p.tipo).every(p => p.img), '3 · video solo en meter la bolsa y sellar; los demás pasos con foto');
const fotos = new Set((JS.match(/img\('(\w+)'\)/g) || []).map(x => x.slice(5, -2)));
R.PASOS.forEach(p => { if (p && p.img) fotos.add(p.img); });
(JS.match(/poster: '(\w+)'/g) || []).forEach(x => fotos.add(x.slice(9, -1)));
const faltan = [...fotos].filter(k => !fs.existsSync(path.join(RAIZ, 'assets', 'recetario', k + '.jpg')));
ok(fotos.size >= 10 && !faltan.length, '3 · cada foto y portada de video existe en assets/recetario/' + (faltan.length ? ' (faltan: ' + faltan.join(', ') + ')' : ''));
ok(/"\.\.\/assets\/recetario\/" \+ k \+ "\.jpg"/.test(PAG), '3 · Cocina pide las fotos a assets/recetario/');
ok(!/chefsteps\.com|ChefSteps/i.test(JS.replace(/\/\*[\s\S]*?\*\//g, '')), '3 · nada de ChefSteps en lo que se ve (solo sus datos, con palabras de Alma)');

/* 4 · El Joule */
ok(/mandar\(\{ que: 'iniciar', temp_c: E\.term, minutos: horas\(\) \* 60, receta: RECETA\.nombre \}\)/.test(JS) && /mandar\(\{ que: 'comida' \}\)/.test(JS) && /mandar\(\{ que: 'parar' \}\)/.test(JS), '4 · iniciar con temp_c, minutos y la receta (el encabezado de la cocción), comida y parar');
ok(/m\.accion = "joule"; try \{ webkit\.messageHandlers\.alma\.postMessage\(m\); \}/.test(PAG) && /if \(window\.Recetario\) Recetario\.joule\(e\);/.test(cuerpo(PAG.replace(/evento: function \(/, 'function evento('), 'evento')), '4 · el mismo puente de Ajustes del Joule y AlmaJoule.evento le pasa cada evento al Recetario');
ok(/esperando_comida: 'listo'/.test(JS) && /precalentando: 'calentando'/.test(JS) && /cocinando: 'cocinando'/.test(JS), '4 · los pasos del Joule (JouleReglas.swift) se leen como los del Recetario');
ok(/Joule simulado/.test(cuerpo(JS, 'cocinar')) && /if \(o\.nativo\)/.test(cuerpo(JS, 'cocinar')) && /Primero conecta el Joule/.test(cuerpo(JS, 'cocinar')), '4 · sin la app se simula y lo dice; con la app y sin Joule conectado, manda a conectarlo');
ok((JS.match(/setInterval\(/g) || []).length === 1 && /reloj\(false\)/.test(cuerpo(JS, 'detener')), '4 · un solo reloj, solo en la simulación, y se apaga');
ok(/verJoule\(location\.hash === "#joule"\)/.test(PAG) && /id="k-volver"/.test(PAG), '4 · «Joule» abre Ajustes del Joule (cocina.html#joule directo) y su flecha vuelve al Recetario');

/* 5 · El glosario */
ok(/^\| \*\*Recetario\*\* \|/m.test(GLO) && /^\| \*\*Término\*\* \|/m.test(GLO), '5 · el glosario tiene «Recetario» y «Término»');

if (fallo) process.exit(1);
console.log('Recetario OK');
