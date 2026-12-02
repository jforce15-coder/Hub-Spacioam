/* Actualización automática (Kindle) — arma lo que el Kindle de Juan baja solo (Juan, 29-nov-2026: «actualizar los
   archivos del Kindle sin necesidad de que yo haga la conexión y mande el archivo»).
   Arma, desde el repo:
     · tablero-N.paq  el paquete: los archivos del complemento tablero.koplugin y de KUAL (bin/tablero.sh, bin/pantalla.sh,
                      menu.json) uno detrás del otro, tal cual;
     · tablero.txt    el aviso de versión: la versión N, el sha256 del paquete y de cada archivo, y la FIRMA (RSA-3072,
                      PKCS #1 v1.5, SHA-256) en la primera línea. El Kindle la revisa con la llave PÚBLICA de
                      tablero_ota.lua antes de leer nada más (kindle/koreader/tablero.koplugin/tablero_ota.lua).
   Decisión 004 (docs/decisiones/004-kindle-ota-firmada.md).
   La llave PRIVADA nunca va al repo ni se imprime: se lee de KINDLE_FIRMA_KEY (ruta a un PEM) o de ../.mud/kindle-firma.key.
     node kindle/ota/empacar.js                     arma el paquete y el aviso en ../kindle-ota (o --salida <carpeta>)
     node kindle/ota/empacar.js --revisar           sale con 1 si cambió un archivo del paquete y no se subió la versión, o
                                                    si la llave pública no es una RSA-3072 (lo usa el check; sin la privada)
     node kindle/ota/empacar.js --nueva-version     sube la versión (tablero_version.lua) a N+1 con la huella de hoy
     node kindle/ota/empacar.js --llave-nueva       crea el par de llaves (la privada fuera del repo, chmod 600) y pone la
                                                    pública en tablero_ota.lua (no pisa una privada que ya existe)
   Después de --nueva-version: node kindle/koreader/armar-instalador-koreader.js, node kindle/koreader/armar-instalador-unico.js
   (el instalador único, #1170 T3) y node kindle/extension/armar-instalador.js. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..', '..');
const PLUG = path.join(RAIZ, 'kindle', 'koreader', 'tablero.koplugin');
const EXT = path.join(RAIZ, 'kindle', 'extension', 'pantalla-spacio');
const OTA_LUA = path.join(PLUG, 'tablero_ota.lua'), VERSION_LUA = path.join(PLUG, 'tablero_version.lua');
const PLUG_REL = 'koreader/plugins/tablero.koplugin/', EXT_REL = 'extensions/pantalla-spacio/';
const EXT_ARCHIVOS = ['bin/tablero.sh', 'bin/pantalla.sh', 'menu.json'];
// Las mismas rutas que acepta el Kindle (Ota.RUTAS de tablero_ota.lua; el check revisa que digan lo mismo).
const RUTAS = [/^koreader\/plugins\/tablero\.koplugin\/[a-z_][a-z0-9_]*\.lua$/, /^extensions\/pantalla-spacio\/bin\/[a-z][a-z0-9_-]*\.sh$/, /^extensions\/pantalla-spacio\/menu\.json$/];
const MAX_ARCHIVO = 2 * 1024 * 1024, MAX_PAQUETE = 6 * 1024 * 1024, MAX_ARCHIVOS = 64;
const DIGEST_INFO = '3031300d060960864801650304020105000420';

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const rutaOk = r => typeof r === 'string' && r.length <= 120 && !r.includes('..') && !r.includes('//') && !r.startsWith('/') && !/[^a-z0-9_.\-/]/.test(r) && RUTAS.some(x => x.test(r));

/** Los archivos del paquete, en orden: [{ ruta (relativa a /mnt/us), datos (Buffer) }]. */
function archivos() {
  const plug = fs.readdirSync(PLUG).filter(f => !f.startsWith('.')).sort();
  const l = plug.map(f => ({ ruta: PLUG_REL + f, datos: fs.readFileSync(path.join(PLUG, f)) }))
    .concat(EXT_ARCHIVOS.map(f => ({ ruta: EXT_REL + f, datos: fs.readFileSync(path.join(EXT, f)) })));
  const malas = l.filter(a => !rutaOk(a.ruta));
  if (malas.length) throw new Error('ruta que el Kindle no acepta: ' + malas[0].ruta);
  return l;
}
/** La huella de lo que va en el paquete (sin tablero_version.lua): si cambia, hay que subir la versión. */
function huella(l) {
  return sha(l.filter(a => a.ruta !== PLUG_REL + 'tablero_version.lua').map(a => a.ruta + ' ' + sha(a.datos) + '\n').join(''));
}
function leerVersion() {
  const t = fs.existsSync(VERSION_LUA) ? fs.readFileSync(VERSION_LUA, 'utf8') : '';
  const v = /version\s*=\s*(\d+)/.exec(t), h = /huella\s*=\s*"([0-9a-f]{64})"/.exec(t);
  return { version: v ? Number(v[1]) : 0, huella: h ? h[1] : '' };
}
function textoVersion(version, h) {
  return ['-- La versión del Tablero Spacio para la actualización automática (Kindle). No la edites a mano: la sube',
    '-- «node kindle/ota/empacar.js --nueva-version» cuando cambia un archivo del paquete (la huella lo revisa el check).',
    'return { version = ' + version + ', huella = "' + h + '" }', ''].join('\n');
}
function publica() {
  const t = fs.readFileSync(OTA_LUA, 'utf8');
  const n = /Ota\.PUBLICA = \{\s*n = "([^"]*)",\s*e = (\d+),\s*\}/.exec(t);
  return n ? { n: n[1], e: Number(n[2]) } : null;
}
function ponerPublica(nHex) {
  const t = fs.readFileSync(OTA_LUA, 'utf8');
  const nuevo = t.replace(/(Ota\.PUBLICA = \{\s*n = ")[^"]*(",)/, (m, a, b) => a + nHex + b);
  if (nuevo === t && !t.includes(nHex)) throw new Error('no encontré Ota.PUBLICA en tablero_ota.lua');
  fs.writeFileSync(OTA_LUA, nuevo);
}
/** El módulo (hex) de una llave RSA (KeyObject pública o privada). */
function moduloHex(llave) {
  const jwk = (llave.type === 'public' ? llave : crypto.createPublicKey(llave)).export({ format: 'jwk' });
  return Buffer.from(jwk.n, 'base64url').toString('hex').replace(/^(00)+/, '');
}

/** Lo firmado (el cuerpo del aviso), byte por byte como lo lee el Kindle (Ota.leerManifiesto). */
function cuerpo(version, l, producto) {
  const paq = Buffer.concat(l.map(a => a.datos));
  const lineas = ['TABLERO-OTA 1', 'producto ' + (producto || 'tablero-spacio'), 'version ' + version,
    'paquete tablero-' + version + '.paq ' + paq.length + ' ' + sha(paq)];
  for (const a of l) lineas.push('archivo ' + a.ruta + ' ' + a.datos.length + ' ' + sha(a.datos));
  lineas.push('fin');
  return { texto: lineas.join('\n') + '\n', paquete: paq };
}
/** «firma <hex>\n» + cuerpo. La firma es RSA PKCS #1 v1.5 con SHA-256. */
function sobre(texto, privada) {
  const firma = crypto.sign('sha256', Buffer.from(texto), { key: privada, padding: crypto.constants.RSA_PKCS1_PADDING });
  return 'firma ' + firma.toString('hex') + '\n' + texto;
}

/** Lo que revisa el check (sin la llave privada). Devuelve la lista de problemas. */
function revisar() {
  const p = [];
  let l = [];
  try { l = archivos(); } catch (e) { return [e.message]; }
  const total = l.reduce((s, a) => s + a.datos.length, 0);
  if (l.length > MAX_ARCHIVOS || total > MAX_PAQUETE || l.some(a => a.datos.length > MAX_ARCHIVO)) p.push('el paquete es demasiado grande para el Kindle');
  for (const r of ['_meta.lua', 'main.lua', 'tablero_ota.lua', 'tablero_version.lua']) if (!l.some(a => a.ruta === PLUG_REL + r)) p.push('falta ' + r + ' en tablero.koplugin');
  const v = leerVersion();
  if (!(v.version >= 1)) p.push('tablero_version.lua no tiene una versión (corre node kindle/ota/empacar.js --nueva-version)');
  else if (v.huella !== huella(l)) p.push('cambiaste archivos del Kindle y la versión sigue en ' + v.version + ': corre node kindle/ota/empacar.js --nueva-version y vuelve a armar los instaladores');
  if (fs.existsSync(VERSION_LUA) && fs.readFileSync(VERSION_LUA, 'utf8') !== textoVersion(v.version, v.huella)) p.push('tablero_version.lua fue editado a mano (usa --nueva-version)');
  const pub = publica();
  if (!pub || !/^[0-9a-f]{768}$/.test(pub.n) || pub.e !== 65537 || !/^[89a-f]/.test(pub.n)) p.push('Ota.PUBLICA de tablero_ota.lua no es una llave RSA-3072 con e = 65537 (node kindle/ota/empacar.js --llave-nueva)');
  for (const a of l) if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(a.datos.toString('latin1'))) p.push('hay una llave privada dentro de ' + a.ruta);
  return p;
}

function rutaPrivada() { return process.env.KINDLE_FIRMA_KEY || path.join(RAIZ, '..', '.mud', 'kindle-firma.key'); }

module.exports = { archivos, huella, leerVersion, textoVersion, cuerpo, sobre, revisar, rutaOk, moduloHex, publica, RUTAS, DIGEST_INFO, PLUG_REL, EXT_REL };

if (require.main === module) {
  const arg = process.argv.slice(2);
  const fallar = m => { console.error(m); process.exit(1); };
  if (arg.includes('--revisar')) {
    const p = revisar();
    if (p.length) fallar(p.join('\n'));
    console.log('OK: versión ' + leerVersion().version + ' al día');
  } else if (arg.includes('--nueva-version')) {
    const v = leerVersion(), l = archivos();
    const n = v.version + 1;
    fs.writeFileSync(VERSION_LUA, textoVersion(n, 'f'.repeat(64)));   // primero existe (entra en la lista), luego la huella real
    fs.writeFileSync(VERSION_LUA, textoVersion(n, huella(archivos())));
    console.log('Versión ' + n + ' (antes ' + v.version + ', ' + l.length + ' archivos). Ahora: node kindle/koreader/armar-instalador-koreader.js && node kindle/extension/armar-instalador.js');
  } else if (arg.includes('--llave-nueva')) {
    const destino = rutaPrivada();
    if (fs.existsSync(destino) && !arg.includes('--forzar')) fallar('Ya hay una llave privada en ' + destino + ' (no la piso). Para usarla: node kindle/ota/empacar.js');
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 3072, publicExponent: 65537 });
    fs.mkdirSync(path.dirname(destino), { recursive: true, mode: 0o700 });
    fs.writeFileSync(destino, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
    fs.chmodSync(destino, 0o600);
    const n = moduloHex(publicKey);
    ponerPublica(n);
    console.log('Llave nueva: la privada quedó en ' + destino + ' (chmod 600, fuera del repo). Pública en tablero_ota.lua (huella ' + sha(n).slice(0, 16) + ').');
  } else {
    const p = revisar();
    if (p.length) fallar('No armo el paquete:\n' + p.join('\n'));
    const sal = arg.includes('--salida') ? path.resolve(arg[arg.indexOf('--salida') + 1]) : path.join(RAIZ, '..', 'kindle-ota');
    const rp = rutaPrivada();
    if (!fs.existsSync(rp)) fallar('Falta la llave privada (' + rp + ' o KINDLE_FIRMA_KEY).');
    const privada = crypto.createPrivateKey(fs.readFileSync(rp));
    if (moduloHex(privada) !== publica().n) fallar('La llave privada no es la pareja de la pública de tablero_ota.lua: el Kindle rechazaría el paquete.');
    const { version } = leerVersion(), l = archivos(), c = cuerpo(version, l), txt = sobre(c.texto, privada);
    const firma = Buffer.from(txt.slice(6, txt.indexOf('\n')), 'hex');
    if (!crypto.verify('sha256', Buffer.from(c.texto), { key: crypto.createPublicKey(privada), padding: crypto.constants.RSA_PKCS1_PADDING }, firma)) fallar('La firma no se verificó.');
    fs.mkdirSync(sal, { recursive: true });
    const paqNombre = 'tablero-' + version + '.paq';
    fs.writeFileSync(path.join(sal, paqNombre), c.paquete);
    fs.writeFileSync(path.join(sal, 'tablero.txt'), txt);
    // El comando para subirlo al Hub (KV del Worker hub-spacioam). Los números de la cuenta no van en el repo: se toman
    // de CF_CUENTA, CF_KV_HUB y CF_KV_PREFIJO (si no están, quedan marcados para llenarlos).
    const cuenta = process.env.CF_CUENTA || '<cuenta>', kv = process.env.CF_KV_HUB || '<kv-hub>', pref = process.env.CF_KV_PREFIJO || 'h1';
    const put = (archivo, ct) => 'curl -sS -X PUT "https://api.cloudflare.com/client/v4/accounts/' + cuenta + '/storage/kv/namespaces/' + kv +
      '/values/' + pref + ':%2Fkindle%2Fota%2F' + archivo + '" -H "Authorization: Bearer x" -F value=@' + archivo + " --form-string 'metadata={\"ct\":\"" + ct + "\"}'";
    const subir = ['#!/bin/sh', '# Sube la versión ' + version + ' del Tablero al Hub: primero el paquete, después el aviso (así el aviso nunca apunta a un paquete que falta).',
      'cd "$(dirname "$0")" || exit 1', 'set -e', put(paqNombre, 'application/octet-stream'), 'echo', put('tablero.txt', 'text/plain; charset=utf-8'), 'echo',
      'curl -s "https://hub.spacioam.com/kindle/ota/tablero.txt?t=$(date +%s)" | sed -n 4p', ''].join('\n');
    fs.writeFileSync(path.join(sal, 'subir.sh'), subir, { mode: 0o755 });
    console.log('Versión ' + version + ' lista en ' + sal + ': ' + paqNombre + ' (' + c.paquete.length + ' bytes, ' + l.length + ' archivos) y tablero.txt. Para subirla: sh ' + path.join(sal, 'subir.sh'));
  }
}
