/* Wearables (alma/wearables.html, Decisión 236 (docs/decisiones/236-wearables.md)), sin red ni navegador: la cámara nunca manda, guarda
   ni deja prendido nada.
   Uso:  node .github/wearables.js [carpeta] */
const fs = require('fs'), path = require('path');
const R = path.resolve(process.argv[2] || path.join(__dirname, '..')), lee = f => fs.readFileSync(path.join(R, f), 'utf8');
let mal = 0; const ok = (b, t) => { if (!b) { mal++; console.log('::error::Wearables · ' + t); } };
const LISTA = ['js/wearables.js', 'js/wearables-escena.js', 'js/wearables-cara.js'], PAG = lee('alma/wearables.html');
const sin = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
const COD = LISTA.map(f => sin(lee(f))).join('\n'), TODO = COD + sin(PAG);
ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|RTCPeer|EventSource|script\.google|MediaRecorder|\.submit\(/.test(TODO), 'la página no manda nada: quita la petición, el envío o la grabación (la cara se busca en el aparato).');
ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|\bcaches\b/.test(TODO), 'la página no guarda nada en el aparato: quita la copia.');
ok((COD.match(/getUserMedia\(\{/g) || []).length === 1 && /getUserMedia\(\{video: \{facingMode: 'user'[\s\S]{0,140}audio: false\}\)/.test(COD), 'la cámara se pide en un solo lugar, la frontal y con audio: false.');
ok(!/<input[^>]*type="?file/i.test(PAG), 'no se piden fotos ni videos: es con la cámara en vivo (Juan, 28-dic-2026).');
const apaga = COD.match(/const apaga = \(\) => \{[^\n]*/), sale = COD.match(/const sale = \(\) => \{[^\n]*/);
ok(apaga && /getTracks\(\)\) t\.stop\(\)/.test(apaga[0]) && sale && /^const sale = \(\) => \{ apaga\(\);/.test(sale[0]), '«Quitármelas» tiene que apagar la cámara (apaga() es lo primero de sale()).');
ok(/visibilitychange'[\s\S]{0,140}sale\(\)/.test(COD) && /addEventListener\('pagehide', apaga\)/.test(COD), 'al esconder o cerrar la página la cámara se apaga.');
ok(/navigator\.share\(\{files: \[f\]\}\)/.test(COD) && (COD.match(/toBlob|toDataURL/g) || []).length === 1, 'la foto sale solo por el botón de foto y la manda la persona.');
const mapa = JSON.parse((PAG.match(/<script type="importmap">([\s\S]*?)<\/script>/) || [])[1] || '{}'), H = mapa.integrity || {};
ok(Object.keys(H).length >= 5 && Object.values(H).every(x => /^sha384-/.test(x)), 'las librerías van con su huella (integrity) en el importmap.');
for (const u of TODO.match(/https:\/\/cdn\.jsdelivr\.net\/[^'"` ]+/g) || []) ok(/@\d+\.\d+\.\d+\//.test(u), 'librería sin versión fija: ' + u);
const HOSTS = new Set((TODO.match(/https:\/\/[a-z0-9.-]+/g) || []));
for (const h of HOSTS) ok(['https://cdn.jsdelivr.net', 'https://storage.googleapis.com', 'https://static.xx.fbcdn.net', 'https://hub.spacioam.com'].includes(h), 'dirección nueva en la página de la cámara: ' + h);
for (const f of ['wearables.js', 'wearables-escena.js', 'wearables-cara.js']) ok(new RegExp(f.replace('.', '\\.') + '\\?v=').test(TODO), f + ' se carga sin ?v=.');
if (mal) process.exit(1);
console.log('✓ Wearables: la cámara no manda ni guarda nada y se apaga al salir');
