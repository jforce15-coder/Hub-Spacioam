/* Arma el «Tablero para Kindle viejo» (2-dic-2026): el paquete para un Kindle Paperwhite 1 (2012) que queda con el
   jailbreak clásico de NiLuJe («kindle-5.4-jailbreak»), en el firmware 5.6.1.1 y con el hotfix universal de KindleModding.
   Ahí no hay KPM ni scriptlets (un .sh en documents no se ve como libro): se usa KUAL clásico (un Kindlet .azw2) y MRPI,
   y KOReader se copia como carpeta. Quien lo instala solo tiene un iPad (app Archivos): todo son carpetas y archivos
   visibles, nada que empiece con punto. Nada de llaves: el tablero muestra un código y se aprueba en la app de Alma.
     Tablero para Kindle viejo/
       LEEME-PRIMERO.txt                       los 5 pasos en español simple
       1-hotfix/Update_hotfix_universal.bin    el hotfix (Ajustes > Actualizar tu Kindle, luego el libro «Run Hotfix»)
       3-copiar/documents/KUAL-KDK-2.0.azw2    KUAL clásico (el de los Kindle con firmware 5.x: Touch, PW, PW2…)
       3-copiar/documents/instalar-el-tablero.sh  el instalador único (lo corre KUAL › Pantalla Spacio › Instalar el Tablero)
       3-copiar/extensions/MRInstaller/        MRPI (el de software flotante blando, no el «khf»)
       3-copiar/extensions/koreader/           el lanzador de KOReader para KUAL
       3-copiar/extensions/pantalla-spacio/    la extensión del tablero (pantalla.conf sin llave y config/cacert.pem)
       3-copiar/koreader/                      KOReader para Kindle («kindle»: K5 y PW1, soft-float; no «kindlehf»)
       3-copiar/mrpackages/                    la carpeta de paquetes de MRPI (vacía)
   y lo mismo en tablero-kindle-viejo.zip.
   Lo de terceros NUNCA va en el repo: se baja de su fuente oficial (versión fija) y se revisa su sha256, su tamaño y que
   sea lo que dice ser (el .bin con la firma de actualización y los Paperwhite 1 en su lista; el .azw2 un Kindlet KDK 2.0;
   KOReader con su luajit ARM soft-float; cacert.pem con la suma que publica curl). Si una fuente cambia, el armador se
   niega y hay que revisar la nueva versión a mano antes de cambiar la suma aquí.
     node kindle/koreader/armar-paquete-kindle-viejo.js [--salida <carpeta>] [--descargas <carpeta>]
   Por omisión deja todo en <temporal>/tablero-kindle-viejo y guarda lo bajado en <temporal>/tablero-kindle-viejo-descargas
   (si ya está ahí con la suma correcta, no lo vuelve a bajar). */
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
const UNICO = require('./armar-instalador-unico.js');
const { leerZip, escribirZip, nombreSeguro } = require('./armar-paquete-kindle.js');
const CARPETA = 'Tablero para Kindle viejo', ZIP = 'tablero-kindle-viejo.zip';
const EXT_BASE = path.join(__dirname, '..', 'extension', 'pantalla-spacio');
const MB = 1024 * 1024;

/* Las fuentes oficiales, con versión fija. Las páginas que dicen cuál usar:
   · hotfix: kindlemodding.org/jailbreaking/Legacy/post-jailbreak/setting-up-a-hotfix/ (release 2.5.0 de KindleModding/Hotfix)
   · KUAL: el README de KUAL (hilo oficial www.mobileread.com/forums/showthread.php?t=203326): «(Touch, PW, PW2, KV, KT2,
     PW3) Put KUAL-KDK-2.0.azw2 in documents folder». kindlemodding.org solo ofrece KUAL-KDK-1.0.azw2 (K4 y anteriores) y
     PEKI (KUAL.sh: necesita scriptlets, que este firmware no tiene). El .tar.xz es el de los «Snapshots» de NiLuJe.
   · MRPI: kindlemodding.org/jailbreaking/Legacy/post-jailbreak/installing-kual-mrpi/ (el 1.7.N, con mrpi-K5 para el PW1;
     el «khf» es para firmware de software flotante duro)
   · KOReader: el paquete «kindle» de su release (frontend/device/kindle/device.lua, Kindle:otaModel: un Kindle táctil que
     no es Wario ni hard-float, como el PW1, usa «kindle»)
   · cacert.pem: curl.se/docs/caextract.html, con la suma de cacert.pem.sha256 (cambia seguido: no se fija la suma). */
const FUENTES = [
  { id: 'hotfix', archivo: 'Update_hotfix_universal.bin', url: 'https://github.com/KindleModding/Hotfix/releases/download/2.5.0/Update_hotfix_universal.bin',
    sha256: '94d5c05254b70c4905392515411f620168ac238db62c7dcbc48a1e31d5de6c59', min: 1 * MB, max: 10 * MB },
  { id: 'kual', archivo: 'KUAL-v2.7.37-gfcb45b5-20250419.tar.xz', url: 'https://storage.gra.cloud.ovh.net/v1/AUTH_2ac4bfee353948ec8ea7fd1710574097/mr-public/KUAL/KUAL-v2.7.37-gfcb45b5-20250419.tar.xz',
    sha256: '40c4b68712213adc7b667b9502cdd0c8099761fce1e1bf2b161b84102af54135', min: 100 * 1024, max: 5 * MB },
  { id: 'mrpi', archivo: 'kual-mrinstaller-1.7.N-r19303.zip', url: 'https://kindlemodding.org/jailbreaking/Legacy/post-jailbreak/installing-kual-mrpi/kual-mrinstaller-1.7.N-r19303.zip',
    sha256: 'aa564dd3988bf5c94c093ebe63bc59e9d66f6c19684984225a02bcc75848e996', min: 1 * MB, max: 10 * MB },
  { id: 'koreader', archivo: 'koreader-kindle-v2026.07.1.zip', url: 'https://github.com/koreader/koreader/releases/download/v2026.07.1/koreader-kindle-v2026.07.1.zip',
    sha256: '1fa9cc2784ffa42eaa309445d4e81661f825614c9c32349554fed6e4c8757a1d', min: 20 * MB, max: 120 * MB },
  { id: 'cacert', archivo: 'cacert.pem', url: 'https://curl.se/ca/cacert.pem', suma: 'https://curl.se/ca/cacert.pem.sha256', min: 100 * 1024, max: 2 * MB },
];
/* Los Paperwhite 1 (wifi, 3G y sus variantes) en la lista de aparatos de una actualización (kindletool). */
const PW1 = [0x24, 0x1b, 0x1c, 0x1d, 0x1f, 0x20];

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function curl(url, dest, max) {
  cp.execFileSync('curl', ['-sSL', '--fail', '--max-time', '600', '--max-filesize', String(max), '-o', dest, url], { stdio: ['ignore', 'ignore', 'pipe'] });
}
/* Baja (o toma de la carpeta de descargas) una fuente y revisa su suma y su tamaño → Buffer. */
function traer(f, descargas) {
  const dest = path.join(descargas, f.archivo);
  let esperada = f.sha256;
  if (f.suma) {
    const s = path.join(descargas, f.archivo + '.sha256');
    try { curl(f.suma, s, 4096); } catch (e) { throw new Error(f.id + ': no se pudo bajar su suma (' + f.suma + ')'); }
    const m = /^([0-9a-f]{64})\b/.exec(fs.readFileSync(s, 'utf8').trim());
    if (!m) throw new Error(f.id + ': la suma publicada no se entiende');
    esperada = m[1];
  }
  if (!(fs.existsSync(dest) && sha(fs.readFileSync(dest)) === esperada)) {
    try { curl(f.url, dest, f.max); } catch (e) { throw new Error(f.id + ': no se pudo bajar ' + f.url + ' (' + String(e.stderr || e.message).trim().slice(0, 160) + ')'); }
  }
  const buf = fs.readFileSync(dest);
  if (buf.length < f.min || buf.length > f.max) throw new Error(f.id + ': tamaño raro (' + buf.length + ' bytes)');
  if (sha(buf) !== esperada) throw new Error(f.id + ': la suma no coincide (¿una versión nueva? revísala a mano antes de cambiar la suma en el armador)');
  return buf;
}

/* ── Qué se saca de cada fuente: [{ nombre (en el paquete), datos, ejecutable }] ── */
function sacarHotfix(buf) {
  if (buf.slice(0, 4).toString('latin1') !== 'SP01') throw new Error('hotfix: no es un paquete de actualización firmado (SP01)');
  const i = buf.indexOf('FC04', 4, 'latin1');
  if (i < 0 || i > 4096) throw new Error('hotfix: no trae la cabecera de actualización (FC04)');
  const n = buf.readUInt16LE(i + 20), aparatos = [];
  for (let k = 0; k < n && i + 22 + 2 * k + 2 <= buf.length; k++) aparatos.push(buf.readUInt16LE(i + 22 + 2 * k));
  if (!PW1.every(d => aparatos.includes(d))) throw new Error('hotfix: no lista a los Paperwhite 1');
  return [{ nombre: '1-hotfix/Update_hotfix_universal.bin', datos: buf }];
}
function revisarKindlet(az) {
  const l = leerZip(az, { archivos: 500, total: 5 * MB }), man = l.find(x => x.nombre === 'META-INF/MANIFEST.MF');
  const t = man && man.datos ? man.datos.toString('utf8') : '';
  if (!/^SDK-Specification-Version: 2\.0\r?$/m.test(t) || !/KualKindlet/.test(t)) throw new Error('kual: KUAL-KDK-2.0.azw2 no es el Kindlet de KUAL para KDK 2.0');
}
function sacarKual(buf) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kual-'));
  try {
    const tx = path.join(tmp, 'kual.tar.xz'), dir = path.join(tmp, 'x');
    fs.writeFileSync(tx, buf); fs.mkdirSync(dir);
    try { cp.execFileSync('tar', ['-xJf', tx, '-C', dir, 'KUAL-KDK-2.0.azw2'], { stdio: ['ignore', 'ignore', 'pipe'] }); }
    catch (e) { throw new Error('kual: el .tar.xz no trae KUAL-KDK-2.0.azw2'); }
    const az = path.join(dir, 'KUAL-KDK-2.0.azw2');
    if (!fs.lstatSync(az).isFile()) throw new Error('kual: KUAL-KDK-2.0.azw2 no es un archivo');
    const datos = fs.readFileSync(az);
    revisarKindlet(datos);
    return [{ nombre: '3-copiar/documents/KUAL-KDK-2.0.azw2', datos }];
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
function deZip(id, buf, lim, dentro, necesarios) {
  const l = leerZip(buf, lim), puntos = l.filter(x => x.nombre.split('/').some(p => p.startsWith('.')));
  if (puntos.length) throw new Error(id + ': trae algo que empieza con punto (el iPad no lo copia): ' + puntos[0].nombre);
  const quedan = l.filter(x => dentro.some(d => x.nombre.startsWith(d)));
  const faltan = necesarios.filter(n => !quedan.some(x => x.nombre === n && x.datos));
  if (faltan.length) throw new Error(id + ': le falta ' + faltan[0]);
  return quedan.map(x => ({ nombre: '3-copiar/' + x.nombre, datos: x.datos, ejecutable: x.ejecutable }));
}
function sacarMrpi(buf) {
  return deZip('mrpi', buf, { archivos: 200, total: 20 * MB }, ['extensions/MRInstaller/', 'mrpackages/'],
    ['extensions/MRInstaller/bin/mrinstaller.sh', 'extensions/MRInstaller/config.xml', 'extensions/MRInstaller/menu.json', 'extensions/MRInstaller/data/mrpi-K5.tar.gz']);
}
function sacarKoreader(buf) {
  const l = deZip('koreader', buf, { archivos: 3000, total: 250 * MB }, ['koreader/', 'extensions/koreader/'],
    ['koreader/reader.lua', 'koreader/koreader.sh', 'koreader/luajit', 'koreader/data/ca-bundle.crt', 'extensions/koreader/menu.json', 'extensions/koreader/config.xml']);
  /* El luajit tiene que ser ARM de software flotante blando (EF_ARM_ABI_FLOAT_SOFT): el PW1 no corre el «kindlehf». */
  const lj = l.find(x => x.nombre === '3-copiar/koreader/luajit').datos;
  if (lj.length < 52 || lj.readUInt32BE(0) !== 0x7f454c46 || lj.readUInt16LE(18) !== 40) throw new Error('koreader: luajit no es un programa ARM');
  if (lj.readUInt32LE(36) & 0x400) throw new Error('koreader: es el KOReader de software flotante duro (kindlehf): el PW1 necesita «kindle»');
  return l;
}
function sacarCacert(buf) {
  const t = buf.toString('utf8');
  if ((t.match(/-----BEGIN CERTIFICATE-----/g) || []).length < 100) throw new Error('cacert: no parece un paquete de certificados');
  return [{ nombre: '3-copiar/extensions/pantalla-spacio/config/cacert.pem', datos: buf }];
}
const SACAR = { hotfix: sacarHotfix, kual: sacarKual, mrpi: sacarMrpi, koreader: sacarKoreader, cacert: sacarCacert };

/* ── Lo nuestro: el instalador único y la extensión del tablero (sin .gitignore, sin llave) ── */
function nuestros() {
  const libro = UNICO.armar();
  if (!fs.existsSync(UNICO.DESTINO) || fs.readFileSync(UNICO.DESTINO, 'utf8') !== libro) throw new Error('kindle/instalar-el-tablero.sh no está al día: node kindle/koreader/armar-instalador-unico.js');
  const conf = fs.readFileSync(path.join(EXT_BASE, 'config', 'pantalla.conf.ejemplo'), 'utf8');
  if (!/^LLAVE=$/m.test(conf) || /kdl_[a-f0-9]{8,}/.test(conf + libro)) throw new Error('pantalla.conf.ejemplo o el libro llevan una llave');
  const ext = f => fs.readFileSync(path.join(EXT_BASE, f));
  return [
    { nombre: '3-copiar/documents/instalar-el-tablero.sh', datos: Buffer.from(libro, 'utf8'), ejecutable: true },
    { nombre: '3-copiar/extensions/pantalla-spacio/config.xml', datos: ext('config.xml') },
    { nombre: '3-copiar/extensions/pantalla-spacio/menu.json', datos: ext('menu.json') },
    { nombre: '3-copiar/extensions/pantalla-spacio/bin/tablero.sh', datos: ext('bin/tablero.sh'), ejecutable: true },
    { nombre: '3-copiar/extensions/pantalla-spacio/bin/pantalla.sh', datos: ext('bin/pantalla.sh'), ejecutable: true },
    { nombre: '3-copiar/extensions/pantalla-spacio/config/pantalla.conf', datos: Buffer.from(conf, 'utf8') },
  ];
}

/* ── El LEEME ── */
function leeme() {
  return [
    'TABLERO PARA KINDLE VIEJO · LEE ESTO PRIMERO',
    'Para un Kindle Paperwhite de 2012 con el sistema 5.6.1.1. Toma unos 30 minutos. Nadie copia llaves.',
    '',
    'Antes de empezar',
    '- El Kindle ya dijo «**** JAILBREAK ****» y está otra vez en el sistema 5.6.1.1',
    '  (Inicio > Menú > Ajustes > Menú > Información del dispositivo).',
    '  Si todavía NO está en 5.6.1.1: haz los pasos 1 y 2 primero, después actualiza a 5.6.1.1 y abre otra vez «Run Hotfix».',
    '- Cárgalo y ten a mano el wifi de la casa.',
    '- Todo se copia con el iPad (app Archivos) y el cable. Nunca elijas «Reemplazar» sobre la carpeta documents del',
    '  Kindle: ahí están los libros. Copia lo de ADENTRO, como dice cada paso.',
    '',
    '1. Copia el hotfix y actualiza',
    '   Conecta el Kindle. Copia SOLO el archivo «Update_hotfix_universal.bin» (está en la carpeta «1-hotfix») a la carpeta',
    '   principal del Kindle. Si ahí hay otro archivo que termina en .bin, bórralo. Expulsa y desconecta.',
    '   En el Kindle: Inicio > Menú > Ajustes > Menú > Actualizar tu Kindle (Update Your Kindle) > Aceptar.',
    '   Espera a que se reinicie.',
    '',
    '2. Abre «Run Hotfix»',
    '   En la biblioteca aparece el libro «Run Hotfix». Ábrelo y espera a que termine.',
    '   (Si algún día el Kindle se actualiza solo, ábrelo otra vez.)',
    '',
    '3. Copia el resto (carpeta «3-copiar»)',
    '   Conecta otra vez el Kindle.',
    '   a. Lo que hay DENTRO de «documents» (KUAL-KDK-2.0.azw2 e instalar-el-tablero.sh) va DENTRO de la carpeta',
    '      documents del Kindle.',
    '   b. Lo que hay DENTRO de «extensions» (MRInstaller, koreader y pantalla-spacio) va DENTRO de la carpeta extensions',
    '      del Kindle. Si el Kindle no tiene carpeta extensions, copia la carpeta «extensions» entera.',
    '   c. Las carpetas «koreader» y «mrpackages» van a la carpeta principal del Kindle.',
    '   KOReader son unos 1 000 archivos: espera a que el iPad termine de copiar. Expulsa y desconecta.',
    '',
    '4. Abre KUAL > Pantalla Spacio > Instalar el Tablero',
    '   En la biblioteca aparece «KUAL». Ábrelo, toca «Pantalla Spacio» y luego «Instalar el Tablero».',
    '   Conecta el wifi si no lo está. En un minuto abajo dice: «Tablero instalado. KOReader se abre solo y muestra un código.»',
    '',
    '5. Aprueba el código como «De familia»',
    '   KOReader se abre solo y el tablero muestra un código de 6 dígitos. En el celular, en la app de Alma:',
    '   Ajustes > Kindle > Tablero del Kindle. Escribe el código, elige «De familia» con el nombre corto de quien lo va a',
    '   usar y toca Aprobar. El Kindle recibe su llave solo y abre el tablero.',
    '   Si el código vence (10 minutos), el Kindle pide otro solo.',
    '',
    'Si algo no sale',
    '- KUAL no aparece en la biblioteca: revisa que KUAL-KDK-2.0.azw2 esté dentro de documents y reinicia el Kindle',
    '  (Ajustes > Menú > Reiniciar). Si el Kindle habla de llaves, de desarrollador o de un aparato de prueba, abre otra',
    '  vez «Run Hotfix» y reinicia.',
    '- Abajo dice «Falta documents/instalar-el-tablero.sh»: cópialo otra vez (paso 3a).',
    '- Abajo dice «No se pudo: falta KOReader»: copia otra vez la carpeta koreader (paso 3c).',
    '- En la carpeta principal del Kindle queda instalar-el-tablero.txt (lo que hizo el instalador) y en',
    '  extensions/pantalla-spacio/cache/registro.txt lo que hace el tablero (por ejemplo, si el wifi no conecta).',
    '- MRPI queda listo para instalar extras más adelante (se copian a mrpackages y se escribe ;log mrpi en la búsqueda).',
  ].join('\r\n') + '\r\n';   // con \r\n: también se lee bien en el Bloc de notas de Windows
}

/* ── Armar ── */
function armar(o) {
  o = o || {};
  const salida = path.resolve(o.salida || path.join(os.tmpdir(), 'tablero-kindle-viejo')), raiz = path.join(salida, CARPETA);
  const descargas = path.resolve(o.descargas || path.join(os.tmpdir(), 'tablero-kindle-viejo-descargas'));
  fs.mkdirSync(descargas, { recursive: true });
  const fuentes = o.fuentes || FUENTES, de = {};
  let archivos = [{ nombre: 'LEEME-PRIMERO.txt', datos: Buffer.from(leeme(), 'utf8') }].concat(nuestros());
  for (const f of fuentes) {
    const buf = traer(f, descargas), l = SACAR[f.id](buf);
    de[f.id] = { url: f.url, bytes: buf.length, sha256: sha(buf) };
    archivos = archivos.concat(l);
  }
  /* mrpackages/ siempre, aunque el zip de MRPI no la traiga como carpeta. */
  if (!archivos.some(a => a.nombre === '3-copiar/mrpackages/')) archivos.push({ nombre: '3-copiar/mrpackages/', datos: null });
  const vistos = new Set();
  for (const a of archivos) {
    if (!nombreSeguro(a.nombre) || a.nombre.split('/').some(p => p.startsWith('.'))) throw new Error('nombre que no va en el paquete: ' + a.nombre);
    if (vistos.has(a.nombre)) throw new Error('dos veces en el paquete: ' + a.nombre);
    vistos.add(a.nombre);
    if (a.datos && /kdl_[a-f0-9]{64}/.test(a.datos.toString('latin1'))) throw new Error('lleva una llave: ' + a.nombre);
  }
  fs.rmSync(raiz, { recursive: true, force: true });
  for (const a of archivos) {
    const r = path.join(raiz, a.nombre);
    if (!r.startsWith(raiz + path.sep)) throw new Error('ruta fuera del paquete: ' + a.nombre);
    if (a.nombre.endsWith('/')) { fs.mkdirSync(r, { recursive: true }); continue; }
    fs.mkdirSync(path.dirname(r), { recursive: true });
    fs.writeFileSync(r, a.datos);
    if (a.ejecutable) fs.chmodSync(r, 0o755);
  }
  const zip = path.join(salida, ZIP);
  fs.writeFileSync(zip, escribirZip(archivos));
  return { raiz, zip, de, archivos: archivos.map(a => a.nombre) };
}
module.exports = { armar, leeme, FUENTES, CARPETA, ZIP, PW1 };
if (require.main === module) {
  const a = process.argv, val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  try {
    const r = armar({ salida: val('--salida'), descargas: val('--descargas') });
    console.log('Paquete listo: ' + r.raiz + ' (' + r.archivos.length + ' archivos) y ' + r.zip);
    for (const [id, d] of Object.entries(r.de)) console.log('  ' + id + ': ' + d.bytes + ' bytes · sha256 ' + d.sha256 + ' · ' + d.url);
  } catch (e) { console.error('No se pudo armar el paquete: ' + e.message); process.exit(1); }
}
