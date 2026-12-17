/* Banco de prueba (Juan, 3-dic-2026, #1213: toda prueba se hace ahí mismo, sin salir de la pantalla). Revisa:
   1. la plantilla docs/plantillas/banco-prueba.html existe, es una sola pantalla (prueba_visual_subir la acepta), no trae
      nada de fuera y tiene el reproductor: de 3 a 4 conversaciones de ejemplo con Antes y Después, cada línea con su voz
      (alma, claudio o maricarmen), Parar, y la voz por el puente alma-voz (decir con voz e id, espera «listo») o, sola, la
      del navegador;
   2. el guion de una prueba nueva lleva su banco y ningún paso que pida salir de la pantalla (y el error dice qué hacer);
      lo guardado antes, sin banco, se sigue leyendo;
   3. la pantalla (js/sa-prueba.js) pone el banco arriba y el paso abajo, para la conversación al responder y pasa la voz
      de cada línea a la voz local.
   node .github/banco-prueba.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = c => vm.runInContext(c, ctx);

/* 1 · La plantilla */
const PL = path.join(RAIZ, 'docs', 'plantillas', 'banco-prueba.html');
ok(fs.existsSync(PL), '1 · la plantilla del banco está en docs/plantillas/banco-prueba.html');
const html = fs.existsSync(PL) ? fs.readFileSync(PL, 'utf8') : '';
ok(/\sdata-una-pantalla\b/.test(html) && /<meta[^>]+name=["']viewport["']/i.test(html) && !/viewport-fit\s*=\s*cover/i.test(html), '1 · una sola pantalla: data-una-pantalla y la etiqueta viewport (sin viewport-fit=cover)');
ok(/main\.banco\s*\{[^}]*height:\s*100%/.test(html) && !/100dvh|100vh|100svh/.test(html), '1 · la altura es la del recuadro de la prueba (100 %), no la de la ventana');
ok(!/<script[^>]+src=|<link[^>]+href=["']https?:|src=["']https?:|url\(\s*["']?https?:/i.test(html), '1 · sin nada de fuera: ni scripts, ni hojas de estilo, ni imágenes de otro sitio');
/* prueba_visual_subir la guarda (con Drive de mentira) */
const archivos = {}; let nId = 0;
Object.assign(ctx, {
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'carpetaPV1234', setProperty: () => {} }) },
  DriveApp: { getFolderById: id => ({ getId: () => id, createFile: (n, h) => { const fid = 'archivo' + (++nId) + 'abcdefgh'; archivos[fid] = h; return { getId: () => fid }; } }), createFolder: () => { throw new Error('no'); } },
  MimeType: { HTML: 'text/html' }, Utilities: Object.assign({}, ctx.Utilities || {}, { formatDate: () => '2026-12-03-1300' })
});
const sube = R('pvSubirRobot_')({ nombre: 'Banco de prueba', html });
ok(sube.ok && archivos[sube.id] === html && /"banco"/.test(sube.uso), '1 · prueba_visual_subir acepta la plantilla y dice que el id va en guion.banco');
let datos = null;
try { datos = JSON.parse((html.match(/<script type="application\/json" id="datos">([\s\S]*?)<\/script>/) || [])[1]); } catch (e) { datos = null; }
ok(datos && datos.titulo && Array.isArray(datos.conversaciones), '1 · las conversaciones de ejemplo van en un bloque JSON (script#datos) con su título');
const conv = (datos && datos.conversaciones) || [];
const VOCES = ['alma', 'claudio', 'maricarmen'];
const lineaOk = l => Array.isArray(l) && VOCES.indexOf(l[0]) >= 0 && typeof l[1] === 'string' && l[1].trim() && l[1].length <= 400;
ok(conv.length >= 3 && conv.length <= 4, '1 · de 3 a 4 conversaciones de ejemplo');
ok(conv.length && conv.every(c => c.titulo && Array.isArray(c.antes) && c.antes.length && Array.isArray(c.despues) && c.despues.length && c.antes.concat(c.despues).every(lineaOk)), '1 · cada una con Antes y Después, y cada línea [voz, texto] con voz alma, claudio o maricarmen (hasta 400 letras)');
const texto = conv.map(c => c.antes.concat(c.despues).map(l => l[1]).join(' ')).join(' ');
ok(!/@|\+?\d[\d\s-]{6,}\d/.test(texto), '1 · el ejemplo no trae correos ni teléfonos (el repo es público)');
ok(/id="escena"/.test(html) && /id="dock"/.test(html) && /id="lineas"/.test(html) && /id="parar"/.test(html) && /id="antes"/.test(html) && /id="despues"/.test(html), '1 · escena arriba, dock abajo, las líneas, Parar y Antes · Después');
ok(/que: 'decir', texto: t, voz: quien, id: id/.test(html) && /m\.que === 'listo'/.test(html) && /VOZ\.esperas\[m\.id\]/.test(html), '1 · cada línea va por el puente alma-voz con su voz y su id, y espera «listo»');
ok(/speechSynthesis\.speak/.test(html) && /m\.que === 'parar'/.test(html), '1 · abierta sola usa la voz del navegador; y la prueba la para cuando Juan responde');
ok(/ev\.source !== window\.parent/.test(html), '1 · solo oye a la prueba que la contiene');
ok(/Cómo usarla/.test(html) && /prueba_visual_subir/.test(html) && /guion/.test(html) && /"banco"/.test(html), '1 · el comentario de arriba dice cómo usarla (copiar, cambiar, subir, poner el id en guion.banco)');

/* 2 · El guion */
const G = (g, op) => { ctx.G_ = g; ctx.O_ = op; return R('pruebaGuion_(G_, O_)'); };
const pasos = [{ haces: 'Toca una conversación de ejemplo', deberia: 'Se oye línea por línea', donde: 'app' }, { haces: 'Toca Antes', deberia: 'Se oye la de antes', donde: 'app', visual: 'otraPruebaVisual12' }];
let r = G({ pasos }, { banco: true });
ok(!r.ok && /ahí mismo/.test(r.error) && /docs\/plantillas\/banco-prueba\.html/.test(r.error) && /guion\.banco/.test(r.error), '2 · sin banco se niega y dice cómo armarlo');
r = G({ banco: 'bancoDePrueba123', pasos: [pasos[0], { haces: 'Camina con los AirPods', deberia: 'Te oye', donde: 'calle' }] }, { banco: true });
ok(!r.ok && /paso 2 pide salir de la pantalla/.test(r.error) && /simúlalo en el banco/.test(r.error), '2 · un paso «caminando» se niega: se simula en el banco');
r = G({ banco: 'bancoDePrueba123', pasos: [pasos[0], { haces: 'Haz algo', deberia: 'Pasa', donde: 'en el carro' }] }, { banco: true });
ok(!r.ok && /pide salir de la pantalla/.test(r.error), '2 · un «donde» que no es app, página ni iPad también');
r = G({ banco: 'bancoDePrueba123', pasos }, { banco: true });
ok(r.ok && r.guion.banco === 'bancoDePrueba123' && r.guion.pasos[1].visual === 'otraPruebaVisual12', '2 · con banco se guarda; un paso puede traer su propio «visual»');
r = G({ banco: 'bancoDePrueba123', pasos, intro: '  Los 4 por fin te ayudan.   Aquí ves cómo se mueven.  ' }, { banco: true });
ok(r.ok && r.guion.intro === 'Los 4 por fin te ayudan. Aquí ves cómo se mueven.', '2 · la intro de Alma (guion.intro) se guarda: es lo que cuenta al abrir la prueba (Pruebas v2)');
r = G({ pasos: [{ haces: 'Llama a Alma', deberia: 'Contesta', donde: 'llamada' }, pasos[0]] });
ok(r.ok && !r.guion.banco, '2 · lo guardado antes (sin banco, con una llamada) se sigue leyendo');
const reg = fs.readFileSync(path.join(DIR, 'registro.js'), 'utf8');
ok(/pruebaGuion_\(b\.guion, \{ banco: true \}\)/.test(reg), '2 · proyecto_upsert valida el guion con el banco (el robot recibe el error)');

/* 3 · La pantalla */
const ui = fs.readFileSync(path.join(RAIZ, 'js', 'sa-prueba.js'), 'utf8');
ok(/S\.banco = r\.prueba\.banco && api\.visual/.test(ui) && /montar\(quiero\); herramientas\(\)/.test(ui), '3 · con banco, el banco va en el escenario del armazón y el paso en la herramienta «Probar» (misma pantalla)');
ok(/quiero = x\.visual \|\| S\.banco/.test(ui), '3 · un paso con su propio «visual» lo pone en el escenario en lugar del banco');
ok(/"Paso " \+ \(S\.i \+ 1\) \+ " de " \+ n/.test(ui) && /"Debería…"/.test(ui) && /"Funcionó"/.test(ui) && /"Algo raro"/.test(ui), '3 · en «Probar»: «Paso n de N», «Debería…» y Funcionó · No · Algo raro');
ok(/if \(S\.pagina\) S\.pagina\.parar\(\); voz\.callar\(\)/.test(ui) && /que: "parar"/.test(ui), '3 · al responder, la conversación que sonaba se para');
ok(/var VOCES = \["alma", "claudio", "maricarmen"\]/.test(ui) && /mandar\(\{ que: "decir", texto: t, id: id, voz: quien \}\)/.test(ui) && /vozNavegador\(quien\)/.test(ui), '3 · la voz de cada línea va a la app (campo voz) o a una voz del navegador');
ok(/S\.oyendo \|\| root\.classList\.contains\("habla"\)/.test(ui), '3 · cuando el banco habla, la guía calla y deja de escuchar');

if (fallo) process.exit(1);
console.log('Banco de prueba: OK.');
