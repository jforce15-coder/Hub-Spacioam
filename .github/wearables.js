/* Wearables (alma/wearables.html, Decisión 236 (docs/decisiones/236-wearables.md)), sin red: la cámara nunca manda, guarda ni se queda
   prendida. 1. las salidas las cierra el navegador (la política de la página, exacta); 2. se corre js/wearables-camara.js con una cámara
   de mentira y se cierra o se esconde en cada espera: no puede quedar nada prendido; 3. las librerías son las del repositorio, con su huella.
   Uso:  node .github/wearables.js [carpeta] */
const fs = require('fs'), path = require('path'), {createHash} = require('crypto');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..')), lee = f => fs.readFileSync(path.join(R, f), 'utf8');
let mal = 0; const ok = (b, t) => { if (!b) { mal++; console.log('::error::Wearables · ' + t); } };
const POLITICA = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval' 'sha256-tdFhrIRZYAVaw/ItHhi49Wn3+sQaVjYl/qLC/fOZxPI='; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob: data:; media-src blob:; worker-src blob:; connect-src 'self' blob: https://static.xx.fbcdn.net/rsrc.php/yN/r/ https://storage.googleapis.com/mediapipe-models/ https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.20/wasm/; form-action 'none'; base-uri 'none'";
const HUELLAS = {
  'lector/draco_decoder.wasm': 'a680d927bed9cb864ddbd63521868891af2bfbe755092761b4837487618df8ac',
  'lector/draco_wasm_wrapper.js': '8bb2952d2ba7d67e1414f8df819410cb0434a666be53f671fff75f68843d76f6',
  'loaders/DRACOLoader.js': 'b50b8fd61d863e0cb5e0d3cea195d31841e0469d200124fc6d75bf9283ba8416',
  'loaders/GLTFLoader.js': '8e75bf59460ce06146cf6d1c560a1b8ed661f7a80713b2f271d35b421ac6cd31',
  'three.module.min.js': '08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7',
  'utils/BufferGeometryUtils.js': '9ea979cd1076bcc977328797d977980cb0c6197fa163262fd3a8908900d9d579',
  'vision_bundle.js': 'f353487624b6930eb9db530411344703c955e9aba9009f70d8e34853e5915a82',
  'vision_wasm_internal.js': '4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb'
};
const LISTA = ['js/wearables.js', 'js/wearables-escena.js', 'js/wearables-cara.js', 'js/wearables-camara.js'], PAG = lee('alma/wearables.html');
const sin = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, ''), COD = LISTA.map(f => sin(lee(f))).join('\n'), LIMPIA = sin(PAG);

// 1 · Salidas cerradas
const pol = LIMPIA.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/), antes = LIMPIA.slice(0, pol ? pol.index : 0);
ok(pol && pol[1] === POLITICA, 'la política de la página cambió. Es lo que impide que la imagen salga: déjala igual o pasa otra vez por revisor-seguridad.');
ok(pol && !/<(script|link|img|iframe)/i.test(antes), 'la política va antes de cualquier script o enlace.');
const mapa = (LIMPIA.match(/<script type="importmap">([\s\S]*?)<\/script>/) || [])[1] || '';
ok(POLITICA.includes("'sha256-" + createHash('sha256').update(mapa).digest('base64') + "'"), 'el importmap cambió y su huella en la política no: la página no abriría.');
const scripts = LIMPIA.match(/<script\b[^>]*>/g) || [];
ok(scripts.length === 2 && scripts.some(s => /src="\.\.\/js\/wearables\.js\?v=/.test(s)), 'la página solo carga js/wearables.js y su importmap (sin sesión: la cámara no necesita saber quién eres).');
ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|\bcaches\b|MediaRecorder/.test(COD), 'la página no guarda ni graba nada.');
ok((COD.match(/getUserMedia\s*\(/g) || []).length === 1 && (COD.match(/getUserMedia/g) || []).length === 2 && /getUserMedia\(\{video: \{facingMode: 'user'[^)]*audio: false\}\)/.test(COD), 'la cámara se pide en un solo lugar, la frontal y con audio: false.');
ok(!/<input[^>]*type="?file/i.test(PAG), 'no se piden fotos ni videos: es con la cámara en vivo (Juan, 28-dic-2026).');
ok((COD.match(/toBlob|toDataURL|convertToBlob/g) || []).length === 1 && /navigator\.share\(\{files: \[f\]\}\)/.test(COD), 'la foto sale solo por el botón de foto y la manda la persona.');
ok(!/\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|WebTransport|RTC[A-Z]|EventSource|postMessage|window\.open|location\s*(\.href\s*)?=[^=]|location\.(assign|replace)|\.submit\(|\beval\b|new Function/.test(COD), 'la página no manda nada: quita la petición, el mensaje o la navegación.');
ok((COD.match(/\bentra\b/g) || []).length === 2 && /onclick = \(\) => puestas \|\| abriendo \? sale\(\) : entra\(\);/.test(COD) && !/\$\('ponte'\)\.(click|dispatchEvent)|ponte'\)\.onclick\(/.test(COD), 'la cámara la enciende solo el toque en «Probármelas»: ni un enlace (#probar) ni el regreso a la página.');
ok(/const apaga = \(\) => \{[^\n]*cam\.cierra\(\)/.test(COD) && /const sale = \(\) => \{ apaga\(\);/.test(COD) && /if \(document\.hidden\) \{[^}]*sale\(\);/.test(COD) && /addEventListener\('pagehide', apaga\)/.test(COD), 'quitárselas, esconder o cerrar la página apaga la cámara.');
ok(/if \(!si\) this\.olvida\(\);/.test(COD) && /olvida\(\) \{[^\n]*clearRect[^\n]*pos\.fill\(0\); pt\.fill\(0\)/.test(COD) && /const sale = [^\n]*removeAttribute\(k\)[^\n]*tex\.dispose\(\)/.test(COD), 'al quitárselas se borra todo lo de la cara: cuadros, malla, medidas y contorno (olvida() y sale()).');
ok(/\$\('velar'\)\.addEventListener\('click', \(\) => abre\(false\)\)/.test(COD) && !/addEventListener\('pointerdown'[^\n]*abre\(false\)/.test(COD), 'cerrar los colores no puede tocar lo que hay debajo («Pruébatelas» enciende la cámara): lo recibe el velo.');
ok(/const seVa = [^\n]*setTimeout\(ya, \d+\)[^\n]*\n[^\n]*catch \(x\) \{ ya\(x\); \} \}; p\(\); \} catch \(x\) \{ ya\(x\); \}/.test(COD) && /finally \{ abriendo = false; \}/.test(COD), 'si la despedida falla, la cara igual se borra y el botón no se traba (seVa() con su catch y su reloj, entra() con finally).');
for (const m of COD.matchAll(/import\(?\s*(?:\{[^}]*\}\s*from\s*)?['"]([^'"]+)['"]/g)) ok(/^\.\/|^three$/.test(m[1]), 'librería de fuera: ' + m[1] + '. Va en js/vendor/gafas con su huella.');

// Lo que se repite se vuelve revisión (Hub #2331, #2525, #2532: tres veces el bot no vio «Pruébatelas» porque la página se trababa al abrir).
ok(/for \(const o of piezas\) \{\s*await respira\(\);/.test(COD) && /estrena\(e, cam, rtS, esc\); await respira\(\);/.test(COD) && /if \(salen && \(n === 1/.test(COD) && /F\.filter\(f => salen && !f\.tapa/.test(COD), 'la gafa se prepara a pedacitos (respira entre piezas y estrena cada material antes del primer cuadro) y las letras miden lo que las tapa solo si pueden salir: de un tirón, en un aparato lento, la página se traba al abrir y «Pruébatelas» no responde.');

// 3 · Librerías
const hay = []; const anda = d => { for (const f of fs.readdirSync(path.join(R, d))) { const p = d + '/' + f; if (fs.statSync(path.join(R, p)).isDirectory()) anda(p); else if (!/\.(md|txt)$/.test(f)) hay.push(p.slice('js/vendor/gafas/'.length)); } }; anda('js/vendor/gafas');
ok(hay.sort().join() === Object.keys(HUELLAS).sort().join(), 'js/vendor/gafas tiene archivos de más o de menos.');
// El Hub solo publica los tipos de EXT_HUB (.github/cupo_kv.py): otro archivo se une bien y en hub.spacioam.com da 404.
const ext = (lee('.github/cupo_kv.py').match(/^EXT_HUB = re\.compile\(r'(.+?)'\)/m) || [])[1], SALE = ext ? new RegExp(ext) : /(?!)/;
ok(ext, 'no encuentro EXT_HUB en .github/cupo_kv.py: ¿cambió de nombre?');
for (const f of hay) ok(SALE.test(f), 'js/vendor/gafas/' + f + ' no se publica en hub.spacioam.com por su tipo: usa uno de EXT_HUB.');
for (const f of hay) ok(createHash('sha256').update(fs.readFileSync(path.join(R, 'js/vendor/gafas', f))).digest('hex') === HUELLAS[f], 'js/vendor/gafas/' + f + ' no es la copia original.');

// 2 · La cámara de mentira
(async () => {
  const {camara} = await import('data:text/javascript;base64,' + Buffer.from(lee('js/wearables-camara.js')).toString('base64'));
  const espera = ms => new Promise(q => setTimeout(q, ms));
  for (const como of ['cierra', 'esconde']) for (const donde of ['prepara', 'pide', 'muestra', 'nunca', 'falla', 'otra']) {
    let vivas = 0, oculta = false, c = null, fin = ''; const golpe = d => { if (d !== donde) return; if (como === 'esconde') oculta = true; c.cierra(); };
    c = camara(async () => { await espera(1); vivas++; golpe('pide'); let on = true; return {getTracks: () => [{stop() { if (on) { on = false; vivas--; } }}]}; }, () => oculta);
    const abre = () => c.abre(async () => { await espera(1); golpe('prepara'); }, async () => { await espera(1); golpe('muestra'); if (donde === 'falla') throw new Error('x'); });
    if (donde === 'otra') { const a = abre().catch(x => x.name); await espera(1); await abre(); fin = await a; ok(fin === 'AbortError' && vivas === 1 && c.viva, 'dos aperturas seguidas dejan ' + vivas + ' cámaras prendidas'); c.cierra(); ok(vivas === 0, 'cerrar no apagó la cámara'); continue; }
    await abre().then(() => { fin = 'abre'; }, x => { fin = x.name; });
    if (donde === 'nunca') { ok(fin === 'abre' && vivas === 1 && c.viva, 'la cámara no abre'); c.cierra(); }
    else ok(fin === (donde === 'falla' ? 'Error' : 'AbortError'), como + ' en ' + donde + ': terminó en ' + fin);
    ok(vivas === 0 && !c.viva, 'la cámara queda prendida si se ' + como + ' en: ' + donde);
  }
  let vivas = 0; const t = camara(async () => { vivas++; }, () => false); await t.abre(() => new Promise(() => {}), async () => {}, 5).then(() => ok(false, 'sin tope de espera'), x => ok(x.name === 'TimeoutError' && vivas === 0, 'el tope de espera no corta antes de prender la cámara'));
  { const n = camara(async () => { vivas++; }, () => false), p = n.abre(() => new Promise(() => {}), async () => {}).catch(x => x.name); await espera(1); n.cierra(); ok(await Promise.race([p, espera(50)]) === 'AbortError', '«Cancelar» no responde mientras baja el motor'); }
  if (mal) process.exit(1);
  console.log('✓ Wearables: salidas cerradas, la cámara se apaga en cada espera y ' + hay.length + ' librerías con su huella');
})();
