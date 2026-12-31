/* La prueba visual (Juan, 3-dic-2026; apps-script/pruebavisual.js), con Drive y propiedades de mentira. Revisa:
   1. prueba_visual_subir guarda el HTML en la carpeta privada y devuelve su id; se niega a lo vacío, a lo que no es HTML,
      a lo que pesa de más y a lo que trae una llave;
   2. el guion guarda «visual» en el paso (solo un id limpio) y la prueba guiada lo entrega a la pantalla;
   3. pruebaVisual lo lee solo el administrador principal y solo si el archivo está en la carpeta (un id cualquiera de
      Drive no se lee);
   4. la pantalla (js/sa-prueba.js) abre la página en un iframe con sandbox SIN allow-same-origin.
   node .github/prueba-visual.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { armar } = require('./prompts-armados.js');
const a = armar(DIR), ctx = a._ctx, R = c => vm.runInContext(c, ctx);

const mem = {}, archivos = {}; let nId = 0;
function carpeta(id) { return { getId: () => id, createFile: (n, html) => { const fid = 'archivo' + (++nId) + 'abcdefgh'; archivos[fid] = { n, html, padre: id }; return { getId: () => fid }; } }; }
Object.assign(ctx, {
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in mem ? mem[k] : null), setProperty: (k, v) => { mem[k] = String(v); } }) },
  DriveApp: {
    createFolder: () => carpeta('carpetaPV1234'), getFolderById: id => { if (id !== 'carpetaPV1234') throw new Error('no'); return carpeta(id); },
    getFileById: id => { const f = archivos[id]; if (!f) throw new Error('no existe');
      return { getName: () => f.n, getBlob: () => ({ getDataAsString: () => f.html }), getParents: () => { let d = false; return { hasNext: () => !d, next: () => { d = true; return { getId: () => f.padre }; } }; } }; }
  },
  MimeType: { HTML: 'text/html' },
  Utilities: Object.assign({}, ctx.Utilities || {}, { formatDate: () => '2026-12-03-1300' })
});

/* 1. Subir */
const html = '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Roca</title><main data-una-pantalla><svg data-roca-quieta></svg><script>document.title="x"</script></main>';
let r = R('pvSubirRobot_')({ nombre: 'Roca: rueda y movimiento', html });
ok(r.ok && /^archivo\d+abcdefgh$/.test(r.id) && /^pv-2026-12-03-1300-roca-rueda-y-movimiento\.html$/.test(r.nombre), 'prueba_visual_subir guarda la página en la carpeta privada y devuelve su id');
ok(mem.PV_CARPETA === 'carpetaPV1234' && archivos[r.id].padre === 'carpetaPV1234', 'la carpeta «Pruebas visuales de Alma» se crea una vez y se recuerda');
const id = r.id;
ok(!R('pvSubirRobot_')({ html: '  ' }).ok, 'sin html no guarda');
ok(!R('pvSubirRobot_')({ html: 'hola, esto es texto' }).ok, 'lo que no es una página HTML no se guarda');
ok(!R('pvSubirRobot_')({ html: '<div>' + 'x'.repeat(1600000) + '</div>' }).ok, 'una página de más de 1,5 MB no se guarda');
ok(!R('pvSubirRobot_')({ html: '<meta name="viewport" content="width=device-width"><main><div>larga</div></main>' }).ok, 'una página sin data-una-pantalla no se guarda (hay que bajar para probarla)');
ok(!R('pvSubirRobot_')({ html: '<main data-una-pantalla><div>x</div></main>' }).ok, 'una página sin la etiqueta viewport no se guarda (en el teléfono se vería como de computadora)');
ok(/una sola pantalla/.test(R('pvSubirRobot_')({ html: '<main><div>x</div></main>' }).error), 'y el error dice qué hacer');
const llaveFalsa = 'sk-ant-' + 'api03-' + 'Q'.repeat(40);
ok(!R('pvSubirRobot_')({ html: '<meta name="viewport" content="x"><div data-una-pantalla>' + llaveFalsa + '</div>' }).ok, 'una página con algo que parece una llave no se guarda');
const foto = 'data:image/jpeg;base64,' + '/9j/4AAQSkZJRgABAQ' + 'A1b2C3d4E5f6G7h8'.repeat(8) + '==';
ok(!/llave/.test(String(R('pvSubirRobot_')({ html: '<meta name="viewport" content="x"><div data-una-pantalla><img src="' + foto + '"></div>' }).error || '')), 'una foto en base64 (el inicio real como imagen) no se toma por llave');
ok(!R('pvSubirRobot_')({ html: '<meta name="viewport" content="x"><div data-una-pantalla><img src="' + foto + '">' + llaveFalsa + '</div>' }).ok, 'con una foto al lado, la llave de verdad igual se ve');
/* La roca de verdad (Juan, 10-dic-2026: «estamos usando un Alma negro completamente fuera de lo que nosotros tenemos») */
r = R('pvSubirRobot_')({ nombre: 'Roca inventada', html: '<meta name="viewport" content="x"><main data-una-pantalla><div class="roca grande"></div></main>' });
ok(!r.ok && /roca-quieta\.svg/.test(r.error), 'un banco con una roca dibujada a mano no se guarda y el error dice cuál pegar');
ok(R('pvSubirRobot_')({ nombre: 'Rocas de río', html: '<meta name="viewport" content="x"><main data-una-pantalla><div class="rocas"></div></main>', nueva: true }).ok, 'una clase que solo se parece («rocas») sí se guarda');

/* 2. El guion */
let g = R('pruebaGuion_')({ pasos: [{ haces: 'Abre la prueba visual y mantén presionada la roca', deberia: 'Sale la rueda', donde: 'app', visual: id }, { haces: 'Suelta en Claudio', deberia: 'Se elige Claudio', donde: 'app', visual: '../../etc"><script>' }] });
ok(g.ok && g.guion.pasos[0].visual === id, 'el guion guarda «visual» en el paso');
ok(g.ok && g.guion.pasos[1].visual === '', 'un «visual» que no es un id limpio se descarta');
const src = fs.readFileSync(path.join(DIR, 'pruebaguiada.js'), 'utf8');
ok(/visual: p\.visual \|\| '', respuesta: ''/.test(src) && /donde_tx: PRUEBA_DONDE_\[p\.donde\] \|\| '', visual: p\.visual \|\| ''/.test(src), 'la prueba guiada guarda y entrega el «visual» de cada paso a la pantalla');

/* Lo que Juan elige se ve (Juan, 10-dic-2026: «si escojo un diseño, debería mostrarse en el prototipo»): cada opción del
   guion necesita su botón en el banco («B · Tinta») para que el armazón lo toque */
const conAB = R('pvSubirRobot_')({ nombre: 'Estilos de loops', nueva: true, html: '<meta name="viewport" content="x"><main data-una-pantalla><button>A · Papel</button><button aria-pressed="false">B · Tinta</button></main>' }).id;
const pasosB = [{ haces: 'Toca B', deberia: 'Debería verse B', donde: 'app' }, { haces: 'Toca A', deberia: 'Debería verse A', donde: 'app' }];
const opsABC = [{ grupo: 'estilo', titulo: 'Estilo', opciones: [{ k: 'A', t: 'A · Papel' }, { k: 'B', t: 'B · Tinta' }, { k: 'C', t: 'C · Geometría' }] }];
g = R('pruebaGuion_')({ banco: conAB, pasos: pasosB, opciones: opsABC }, { banco: true });
ok(!g.ok && /C \(Estilo\)/.test(g.error), 'una opción del guion sin su botón en el banco no se guarda (Juan la elegiría y no vería nada)');
g = R('pruebaGuion_')({ banco: conAB, pasos: pasosB, opciones: [{ grupo: 'estilo', titulo: 'Estilo', opciones: opsABC[0].opciones.slice(0, 2) }] }, { banco: true });
ok(g.ok, 'con un botón por opción sí se guarda');

/* 3. Leer */
ctx.paraClaudePrincipalSes_ = s => (s === 'juan' ? { email: 'juan@x', principal: true } : null);
r = R('pruebaApi_')('juan', 'visual', { id });
ok(r.ok && r.html === html && r.nombre === 'roca-rueda-y-movimiento', 'el administrador principal lee la prueba visual');
ok(!R('pruebaApi_')('otro', 'visual', { id }).ok, 'otro administrador no la lee');
archivos.ajenoArchivo99 = { n: 'contrato.pdf', html: 'secreto', padre: 'otraCarpeta' };
r = R('pruebaApi_')('juan', 'visual', { id: 'ajenoArchivo99' });
ok(!r.ok && !r.html, 'un archivo de Drive fuera de la carpeta no se lee aunque tengas su id');
ok(!R('pruebaApi_')('juan', 'visual', { id: '../x' }).ok, 'un id raro no se lee');
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
ok(/case 'pruebaVisual': return json_\(pruebaApi_\(ses, 'visual', body\)\)/.test(cod) && /case 'prueba_visual_subir': return json_\(pvSubirRobot_\(body\)\)/.test(cod), 'la app pide pruebaVisual y el robot sube con prueba_visual_subir');

/* 4. La pantalla */
const ui = fs.readFileSync(path.join(DIR, '..', 'js', 'sa-prueba.js'), 'utf8');
const sb = (ui.match(/setAttribute\("sandbox", "([^"]*)"\)/) || [])[1];
ok(sb !== undefined && /allow-scripts/.test(sb) && !/allow-same-origin/.test(sb) && !/allow-top-navigation/.test(sb), 'la página se abre en un iframe aislado (sin allow-same-origin): no ve la sesión de la app');
ok(/f\.srcdoc = conAdaptador\(r\.html\)/.test(ui) && /quiero = x\.visual \|\| S\.banco/.test(ui), 'el paso con «visual» lo pone en el escenario del armazón (el archivo tal cual, más su adaptador)');

ok(/ev\.source !== f\.contentWindow/.test(ui) && /m\.tipo !== "alma-voz"/.test(ui), 'la voz: solo se oyen mensajes del iframe de la prueba');
ok(/narrar\(String\(m\.texto \|\| ""\)\.slice\(0, 400\), \{ quien: m\.voz/.test(ui) && /que: "empieza"/.test(ui) && /que: "listo"/.test(ui), 'la voz: dice la frase (hasta 400 letras) con la voz local que pide la línea, avisa cuando empieza a sonar (Decisión 019) y cuando terminó');
ok(/removeEventListener\("message", oir\); voz\.callar\(\)/.test(ui), 'la voz: al volver a la prueba se calla y deja de escuchar');

/* 5. La vibración que pide el banco (js/sa-prueba.js, tactilFreno y oir): corre el código de verdad con una app de mentira */
{
  const corta = (desde, hasta) => { const i = ui.indexOf(desde), j = ui.indexOf(hasta, i); return i < 0 || j < 0 ? '' : ui.slice(i, j); };
  const golpes = corta('  function tactil(fuerte) {', '  /* La narración Media'), oirSrc = corta('        function oir(ev) {', '        w.addEventListener("message", oir);');
  const arma = (app) => {
    const v = { app: [], resp: [], t: 1000, marco: {} };
    const c = { w: app ? { webkit: { messageHandlers: { alma: { postMessage: m => v.app.push(m.accion + ':' + m.golpe) } } } } : {}, navigator: { vibrate: () => v.app.push('navegador') }, d: { hidden: false }, Date: { now: () => v.t }, VOCES: [], resp: o => v.resp.push(o), String, Object };
    vm.createContext(c); c.f = { contentWindow: v.marco };
    vm.runInContext(golpes + '\nvar freno = tactilFreno();\n' + oirSrc, c);
    v.c = c; v.pide = (m, de) => c.oir({ source: de || v.marco, data: Object.assign({ tipo: 'alma-voz' }, m) }); return v;
  };
  ok(golpes && oirSrc, 'vibración: encuentro tactil, tactilFreno y oir en js/sa-prueba.js');
  let v = arma(true); v.pide({ que: 'hola' }); ok(v.resp[0].tactil === true, 'vibración: en la app, «hola» contesta que la vibración la da la app (el banco no usa otra: nunca un golpe doble)');
  v.pide({ que: 'tactil' }); v.t += 50; v.pide({ que: 'tactil', fuerte: true }); ok(v.app.join() === 'isla:vuelve,isla:aviso', 'vibración: suave al pasar y firme al elegir, un golpe cada una');
  v = arma(true); for (let i = 0; i < 1000; i++) { v.t = 1000 + i; v.pide({ que: 'tactil' }); } ok(v.app.length <= 24 && v.app.length >= 20, 'vibración: mil pedidos en un segundo dan como mucho 24 golpes (' + v.app.length + ')');
  v = arma(true); for (let i = 0; i < 1000; i++) { v.t = 1000 + i; v.pide({ que: 'tactil', fuerte: true }); } ok(v.app.length <= 9, 'vibración: las firmes también tienen freno (' + v.app.length + ')');
  v = arma(true); v.pide({ que: 'tactil' }, {}); ok(!v.app.length, 'vibración: solo la pide el marco de la prueba abierta');
  v.c.d.hidden = true; v.pide({ que: 'tactil' }); ok(!v.app.length, 'vibración: con la app escondida, nada');
  v = arma(false); v.pide({ que: 'hola' }); v.pide({ que: 'tactil' }); ok(v.resp[0].tactil === false && !v.app.length, 'vibración: fuera de la app no la da esta pantalla (la da el banco)');
}
process.exit(fallo);
