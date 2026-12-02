/* Arma el PAQUETE para un Kindle nuevo (Juan, 2-dic-2026, #1170: «todo sea una sola instalación»): una carpeta lista para
   copiar con el cable a la carpeta principal del Kindle y el mismo contenido en un .zip (para publicarlo en
   hub.spacioam.com/kindle/). Sin KUAL ni MRPI: con WinterBreak2 ya no hacen falta (kindlemodding.org: KUAL «is now
   obsolete and does not work»).
     Tablero para Kindle/
       README-PRIMERO.txt               los 5 pasos en español simple
       documents/instalar-el-tablero.sh el libro «Instalar el Tablero» (kindle/koreader/armar-instalador-unico.js)
       winterbreak2/…                   el jailbreak, bajado de su release oficial (si hay red)
   WinterBreak2 es de terceros y cambia: NUNCA va en el repo. Se baja de WB2_URL (o se usa el wb2.zip que se le pase), se
   revisa (un zip de verdad, todo dentro de «winterbreak2/», sin «..» ni rutas absolutas, poco pesado) y se descomprime
   aquí. Sin red, el README dice dónde bajarlo. Nada de llaves: el libro no las lleva (el Kindle muestra un código).
     node kindle/koreader/armar-paquete-kindle.js [--salida <carpeta>] [--wb2 <wb2.zip>] [--sin-red]
   Por omisión deja todo en <temporal>/tablero-kindle (fuera del repo). */
const fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), cp = require('child_process');
const UNICO = require('./armar-instalador-unico.js');
const WB2_URL = 'https://github.com/KindleModding/Winterbreak2/releases/latest/download/wb2.zip';
const WB2_GUIA = 'https://kindlemodding.org/jailbreaking/WinterBreak2/';
const WB2_SITIO = 'https://penguins184.xyz/wb2';
const WB2_MAX = 5 * 1024 * 1024, WB2_ARCHIVOS = 100;
const CARPETA = 'Tablero para Kindle', ZIP = 'tablero-kindle.zip';

/* ── Zip: leer (solo lo que trae wb2.zip: guardado o deflate) y escribir (deflate) ── */
const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
/* Un nombre de adentro del zip que se puede escribir: relativo, sin «..», sin «\», sin caracteres de control. */
function nombreSeguro(n) { return !!n && !/^[\/\\]|\\|(^|\/)\.\.(\/|$)|[\x00-\x1f]|^[A-Za-z]:/.test(n); }
/* Lee un zip → [{ nombre, datos (Buffer; null si es carpeta), ejecutable }] o lanza si algo no está bien.
   lim (opcional): { archivos, total } en lugar de los de WinterBreak2 (el paquete del Kindle viejo trae KOReader entero). */
function leerZip(buf, lim) {
  const MAX_N = (lim && lim.archivos) || WB2_ARCHIVOS, MAX_T = (lim && lim.total) || WB2_MAX;
  let e = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('no es un zip');
  const n = buf.readUInt16LE(e + 10), cd = buf.readUInt32LE(e + 16), out = [];
  if (n > MAX_N) throw new Error('trae demasiados archivos (' + n + ')');
  let p = cd, total = 0;
  for (let k = 0; k < n; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('directorio del zip roto');
    const metodo = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16), comp = buf.readUInt32LE(p + 20), tam = buf.readUInt32LE(p + 24);
    const ln = buf.readUInt16LE(p + 28), lx = buf.readUInt16LE(p + 30), lc = buf.readUInt16LE(p + 32), loc = buf.readUInt32LE(p + 42);
    const ejecutable = !!((buf.readUInt32LE(p + 38) >>> 16) & 0o111);
    const nombre = buf.slice(p + 46, p + 46 + ln).toString('utf8');
    p += 46 + ln + lx + lc;
    if (!nombreSeguro(nombre)) throw new Error('nombre peligroso en el zip: ' + JSON.stringify(nombre));
    total += tam; if (total > MAX_T) throw new Error('el zip pesa demasiado');
    if (nombre.endsWith('/')) { out.push({ nombre, datos: null }); continue; }
    if (buf.readUInt32LE(loc) !== 0x04034b50) throw new Error('archivo del zip roto: ' + nombre);
    const ini = loc + 30 + buf.readUInt16LE(loc + 26) + buf.readUInt16LE(loc + 28), crudo = buf.slice(ini, ini + comp);
    const datos = metodo === 0 ? Buffer.from(crudo) : metodo === 8 ? zlib.inflateRawSync(crudo, { maxOutputLength: MAX_T }) : null;
    if (!datos) throw new Error('método de compresión ' + metodo + ' no soportado: ' + nombre);
    if (datos.length !== tam || crc32(datos) !== crc) throw new Error('el contenido no coincide (CRC): ' + nombre);
    out.push({ nombre, datos, ejecutable });
  }
  return out;
}
/* Escribe un zip con [{ nombre, datos, ejecutable }] (deflate; carpetas implícitas). Un nombre que termina en «/» y sin
   datos es una carpeta vacía (mrpackages/ del Kindle viejo). */
function escribirZip(lista) {
  const locales = [], central = []; let off = 0;
  const fecha = (() => { const d = new Date(2026, 11, 2); return { t: 0, d: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; })();
  for (const a of lista) {
    const datos = a.datos || Buffer.alloc(0), carpeta = a.nombre.endsWith('/');
    const nombre = Buffer.from(a.nombre, 'utf8'), comp = carpeta ? datos : zlib.deflateRawSync(datos, { level: 9 }), crc = crc32(datos);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(carpeta ? 0 : 8, 8); h.writeUInt16LE(fecha.t, 10); h.writeUInt16LE(fecha.d, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(datos.length, 22); h.writeUInt16LE(nombre.length, 26); h.writeUInt16LE(0, 28);
    locales.push(h, nombre, comp);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x0314, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(carpeta ? 0 : 8, 10); c.writeUInt16LE(fecha.t, 12); c.writeUInt16LE(fecha.d, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(datos.length, 24); c.writeUInt16LE(nombre.length, 28);
    c.writeUInt32LE((((carpeta ? 0o40755 : a.ejecutable ? 0o100755 : 0o100644) << 16) | (carpeta ? 0x10 : 0)) >>> 0, 38); c.writeUInt32LE(off, 42);
    central.push(c, nombre);
    off += 30 + nombre.length + comp.length;
  }
  const cd = Buffer.concat(central), fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(lista.length, 8); fin.writeUInt16LE(lista.length, 10); fin.writeUInt32LE(cd.length, 12); fin.writeUInt32LE(off, 16);
  return Buffer.concat(locales.concat([cd, fin]));
}

/* ── WinterBreak2 ── */
/* Los archivos de WinterBreak2 de un wb2.zip, revisados: todo dentro de «winterbreak2/» y al menos un archivo. */
function wb2De(buf) {
  const l = leerZip(buf).filter(x => x.datos);
  if (!l.length) throw new Error('el zip no trae archivos');
  const fuera = l.filter(x => !x.nombre.startsWith('winterbreak2/'));
  if (fuera.length) throw new Error('el zip trae algo fuera de winterbreak2/: ' + fuera[0].nombre);
  return l;
}
/* Baja wb2.zip de su release oficial (curl: respeta el proxy de la máquina) → Buffer o null (sin red). */
function bajarWb2() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wb2-')), dest = path.join(tmp, 'wb2.zip');
  try {
    cp.execFileSync('curl', ['-sSL', '--fail', '--max-time', '90', '--max-filesize', String(WB2_MAX), '-o', dest, WB2_URL], { stdio: ['ignore', 'ignore', 'pipe'] });
    return fs.readFileSync(dest);
  } catch (e) { return null; } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

/* ── El README ── */
function readme(conWb2) {
  const l = [
    'TABLERO PARA KINDLE · LEE ESTO PRIMERO',
    '',
    'Con esto, un Kindle nuevo queda con el Tablero. Nadie copia llaves. Toma unos 20 minutos.',
    'Es para un Kindle que se libera con WinterBreak2 (por ejemplo, un Paperwhite con el sistema 5.6.1.1).',
    '',
    'Antes de empezar',
    '- Carga el Kindle y ten a mano el wifi de la casa.',
    '- Si en la carpeta principal del Kindle hay un archivo que termina en .bin (una actualización de Amazon), bórralo.',
    '',
    '1. Copia todo con el cable',
    '   Conecta el Kindle a la computadora. Copia TODO lo que hay en esta carpeta a la carpeta principal del Kindle',
    '   (quedan «winterbreak2» y «documents» junto a lo que ya tiene; si pregunta, reemplaza). Expulsa el Kindle.',
    '',
    '2. Libera el Kindle (WinterBreak2)',
    '   Conecta el Kindle al wifi. Abre el Navegador experimental (Menú > Navegador experimental, o',
    '   Ajustes > Opciones del dispositivo > Avanzadas > Navegador experimental), escribe ' + WB2_SITIO,
    '   y toca «Jailbreak». Espera a que termine.',
    '',
    '3. Reinicia el Kindle',
    '   Ajustes > Menú > Reiniciar. Espera a que vuelva la biblioteca.',
    '',
    '4. Abre el libro «Instalar el Tablero»',
    '   Está en la biblioteca del Kindle, como un libro. Ábrelo. Si al Kindle le falta KOReader, lo instala solo (con wifi,',
    '   unos minutos). Si no puede, te dice: «Escribe ;kpm install koreader en la búsqueda y vuelve a abrir este libro».',
    '   Hazlo así: toca la lupa de arriba, escribe ;kpm install koreader, toca Enter, espera y abre otra vez el libro.',
    '',
    '5. Aprueba el código',
    '   KOReader se abre solo y el Kindle muestra un código de 6 dígitos. En la app de Alma: Ajustes > Kindle, escribe el',
    '   código, elige «De familia» con el nombre de quien lo va a usar y toca Aprobar. El Kindle recibe su llave solo.',
    '',
    'Después, el Kindle muestra un código QR: con la cámara del celular se eligen los temas de la Lectura, los libros y',
    'Mi tablero.',
    '',
    'Si algo no sale, en la carpeta principal del Kindle quedan instalar-el-tablero.txt (lo que hizo el libro) e',
    'instalar-el-tablero-kpm.txt (lo que dijo KPM al instalar KOReader).',
  ];
  if (!conWb2) l.push('',
    'FALTA WINTERBREAK2 (este paquete se armó sin internet)',
    '   Bájalo de ' + WB2_URL,
    '   Descomprímelo y copia su carpeta «winterbreak2» a la carpeta principal del Kindle (paso 1).',
    '   Guía oficial: ' + WB2_GUIA);
  return l.join('\r\n') + '\r\n';   // con \r\n: el Bloc de notas de Windows también lo muestra bien
}

/* ── Armar ── */
function armar(o) {
  o = o || {};
  const salida = path.resolve(o.salida || path.join(os.tmpdir(), 'tablero-kindle')), raiz = path.join(salida, CARPETA);
  const libro = UNICO.armar();
  if (!fs.existsSync(UNICO.DESTINO) || fs.readFileSync(UNICO.DESTINO, 'utf8') !== libro) throw new Error('kindle/instalar-el-tablero.sh no está al día: node kindle/koreader/armar-instalador-unico.js');
  if (/kdl_[a-f0-9]{8,}/.test(libro)) throw new Error('el libro lleva una llave');
  let wb2 = null, origen = 'sin red';
  const buf = o.wb2 ? fs.readFileSync(o.wb2) : o.sinRed ? null : bajarWb2();
  if (buf) { wb2 = wb2De(buf); origen = o.wb2 ? 'el zip que se pasó' : WB2_URL; }
  fs.rmSync(raiz, { recursive: true, force: true });
  const archivos = [{ nombre: 'README-PRIMERO.txt', datos: Buffer.from(readme(!!wb2), 'utf8') }, { nombre: 'documents/instalar-el-tablero.sh', datos: Buffer.from(libro, 'utf8'), ejecutable: true }]
    .concat((wb2 || []).map(x => ({ nombre: x.nombre, datos: x.datos })));
  for (const a of archivos) {
    const r = path.join(raiz, a.nombre);
    if (!r.startsWith(raiz + path.sep)) throw new Error('ruta fuera del paquete: ' + a.nombre);
    fs.mkdirSync(path.dirname(r), { recursive: true });
    fs.writeFileSync(r, a.datos);
    if (a.ejecutable) fs.chmodSync(r, 0o755);
  }
  const zip = path.join(salida, ZIP);
  fs.writeFileSync(zip, escribirZip(archivos));
  return { raiz, zip, wb2: !!wb2, origen, archivos: archivos.map(a => a.nombre) };
}
module.exports = { armar, leerZip, escribirZip, nombreSeguro, wb2De, readme, WB2_URL, CARPETA, ZIP };
if (require.main === module) {
  const a = process.argv, val = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  try {
    const r = armar({ salida: val('--salida'), wb2: val('--wb2'), sinRed: a.includes('--sin-red') });
    console.log('Paquete listo: ' + r.raiz + ' (' + r.archivos.length + ' archivos) y ' + r.zip);
    console.log(r.wb2 ? 'WinterBreak2: incluido (' + r.origen + ').' : 'WinterBreak2: NO incluido (sin red): el README dice dónde bajarlo.');
  } catch (e) { console.error('No se pudo armar el paquete: ' + e.message); process.exit(1); }
}
