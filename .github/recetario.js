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
     5. EL GLOSARIO tiene «Recetario», «Término» y «Foto final»;
     6. LA PORTADA ES LA FOTO FINAL (Juan, 12-dic-2026; Decisión 043): la da solo fotoFinal() (la foto del último paso) y
        toda portada (tarjeta, círculo, portada de A, historia de B, documental C) se pinta con portada(); ninguna pide
        img(), vid(), un poster ni un mapa de fotos por su cuenta; sin foto final, el dibujo de su categoría (y se anota);
        el Chef del día solo lee foto_final con chefFinal().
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
ok(/^\| \*\*Recetario\*\* \|/m.test(GLO) && /^\| \*\*Término\*\* \|/m.test(GLO) && /^\| \*\*Foto final\*\* \|/m.test(GLO), '5 · el glosario tiene «Recetario», «Término» y «Foto final»');

/* 6 · La portada es la foto final (Juan, 12-dic-2026: «La foto de portada de cada receta tiene que ser la foto final: esa
   última foto que muestra el producto o el platillo»). Decisión 043 (docs/decisiones/043-portada-foto-final.md). */
const USA = 'píntala con portada(RECETA) (o portada(RECETA, \'foto\')): da la foto final, la del último paso (fotoFinal)';
const sinCom = t => t.replace(/\/\*[\s\S]*?\*\//g, '');
const ult = R.PASOS[R.PASOS.length - 1], posterDe = k => ((JS.match(new RegExp('\\b' + k + ": \\{[^}]*poster: '(\\w+)'")) || [])[1] || '');
const esperada = ult.img || posterDe(ult.clip);
ok(typeof R.fotoFinal === 'function' && R.fotoFinal(R.RECETA) === esperada && esperada && fs.existsSync(path.join(RAIZ, 'assets', 'recetario', esperada + '.jpg')), '6 · la foto final de «' + R.RECETA.nombre + '» es la del último paso («' + ult.t + '»: ' + esperada + '.jpg) y existe', 'fotoFinal(r) lee solo el último paso: su img o la portada (poster) de su clip');
ok(R.RECETA.pasos === R.PASOS, '6 · la receta lleva sus pasos (RECETA.pasos): de ahí sale su foto final');
ok(R.fotoFinal({ k: 'pollo', pasos: [{ img: 'f1' }, { img: 'f4' }, { t: 'Servir' }] }) === '' && /<svg/.test(R.portada({ k: 'pollo', pasos: [{ img: 'f4' }, { t: 'Servir' }] })) && !/<img/.test(R.portada({ k: 'pollo', pasos: [{ img: 'f4' }, { t: 'Servir' }] })), '6 · sin foto en el último paso, la portada es el dibujo de su categoría: nunca la foto de un paso a medias', 'no busques hacia atrás: agrégale a la receta su último paso con la foto del platillo');
ok(R.fotoFinal({ pasos: [{ img: 'f1' }, { img: 'f4' }] }) === 'f4' && /src="[^"]*"/.test(R.portada({ pasos: [{ img: 'f1' }, { img: 'f4' }] })), '6 · con foto en el último paso, esa es la portada');
const SFF = R.sinFotoFinal();
ok(Array.isArray(SFF), '6 · recetas sin foto final (se ven con su dibujo): ' + (SFF.length ? SFF.join(', ') : 'ninguna'));
const PORTADAS = ['tarj', 'tarjDestacada', 'miniatura', 'bibA', 'bibB', 'docPortada'];
PORTADAS.forEach(f => {
  const b = sinCom(cuerpo(JS, f));
  const malo = b.match(/\bimg\(|\bvid\(|\bfoto\(|\bmedia\(|CLIPS\[|poster|<img|FOTO_CIRC|foto_url/);
  ok(b && /portada\(RECETA[,)]/.test(b) && !malo, '6 · ' + f + '() pinta su portada con portada(RECETA)' + (malo ? ' (pide «' + malo[0] + '» por su cuenta)' : ''), USA);
});
const CI = sinCom(cuerpo(JS, 'circulos')), imgsCI = CI.split('<img').slice(1);
ok(/miniatura\(/.test(CI) && !/\bimg\(|\bvid\(|CLIPS\[|poster|foto_url/.test(CI) && imgsCI.every(x => /^[^>]{0,40}chefFinal\(/.test(x)), '6 · los círculos: la receta por miniatura() → portada(); el chef, solo con chefFinal()', USA + '; el chef, chefFinal(c)');
const PO = sinCom(cuerpo(JS, 'portada')), FF = sinCom(cuerpo(JS, 'fotoFinal'));
ok(/var k = fotoFinal\(r\)/.test(PO) && (PO.match(/\bimg\(/g) || []).length === 1 && /l\[l\.length - 1\]/.test(FF) && !/for \(|while \(|\.filter\(|\.reverse\(/.test(FF), '6 · portada() solo usa fotoFinal(), y fotoFinal() mira solo el último paso (no busca hacia atrás)');
const codigo = sinCom(JS);
ok(!/FOTO_CIRC|foto_url/.test(codigo) && !/img\('(p5[268]|p60|f[1-4]|pbolsa|psellar)'\)/.test(codigo), '6 · ninguna foto de portada escrita a mano en la página (ni mapa de fotos por círculo, ni foto_url)', USA);
const enFinal = (cuerpo(JS, 'chefFinal').match(/foto_final/g) || []).length;
ok(enFinal > 0 && (codigo.match(/foto_final/g) || []).length === enFinal && /chefFinal\(c\)/.test(cuerpo(JS, 'chefPortada')) && /chefPortada\(c\)/.test(cuerpo(JS, 'portadaChef')) && /chefFinal\(u\)/.test(cuerpo(JS, 'tarjChef')), '6 · el Chef del día: solo chefFinal() lee foto_final, y su portada, su tarjeta y su círculo la usan', 'lee la foto del chef con chefFinal(c)');

if (fallo) process.exit(1);
console.log('Recetario OK');
