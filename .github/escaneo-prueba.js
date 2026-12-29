/* ESCANEO DE PRUEBA (Juan, 29-dic-2026: «Quiero que armemos un escaneo, por lo menos en un prototipo, rápido […] Quiero hacer un
   scan yo»; alma/escaneo-prueba.html · js/sa-escaneo-prueba.js · js/sa-escaneo-prueba-pagina.js). Sin red ni navegador, y con
   figuras dibujadas (nunca la foto de una persona):
   1. la silueta sale de restar el fondo vacío, aunque la cámara cambie la luz y la persona haga sombra en la pared;
   2. el encuadre dice lo que falta («Aléjate un paso», «Acércate un poco», «Muévete al centro») y hacia dónde, en espejo;
   3. la vuelta toma 48 fotos (cara: 24), una por segundo, y avisa de lado, de espaldas, ya casi y listo;
   4. el giro sigue al dedo, da la vuelta sin fin y su inercia es corta;
   5. el .zip que se guarda en Archivos es válido (lo abre un lector aparte);
   6. el volumen de prueba recupera la forma de una figura que gira parejo;
   7. LAS FOTOS NO SALEN DEL TELÉFONO: la política de la página cierra las salidas y el código no tiene ninguna.
   Uso:  node .github/escaneo-prueba.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const R = path.join(__dirname, '..'), lee = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const err = [], ok = (c, m) => { if (!c) err.push(m); };

/* Las cuentas se cargan sin pantalla: ni window ni document. */
const caja0 = { module: { exports: {} } }; vm.createContext(caja0);
try { vm.runInContext(lee('js/sa-escaneo-prueba.js'), caja0, { filename: 'sa-escaneo-prueba.js' }); } catch (e) { ok(false, '0 · js/sa-escaneo-prueba.js no carga sin pantalla: ' + e.message); }
const E = caja0.module.exports;

/* ── 1 · La silueta ── */
const W = 180, H = 320;
let semilla = 7; const azar = () => (semilla = (semilla * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function pared() {   // una pared clara con una lámpara a un lado y grano de cámara
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 4, luz = 205 - y * 0.12 + x * 0.1;
    d[p] = luz + azar() * 6; d[p + 1] = luz - 6 + azar() * 6; d[p + 2] = luz - 18 + azar() * 6; d[p + 3] = 255;
  }
  return d;
}
function dentro(x, y, f) {   // una figura dibujada: cabeza, tronco y dos piernas
  const cx = f.cx * W, y0 = f.y0 * H, alto = (f.y1 - f.y0) * H, a = alto * 0.13 * (f.ancho || 1);
  const cab = Math.hypot((x - cx) / (a * 0.62), (y - (y0 + alto * 0.08)) / (alto * 0.08)) <= 1;
  const tronco = Math.hypot((x - cx) / a, (y - (y0 + alto * 0.36)) / (alto * 0.22)) <= 1;
  const pierna = y >= y0 + alto * 0.5 && y <= y0 + alto && (Math.abs(x - (cx - a * 0.45)) <= a * 0.32 || Math.abs(x - (cx + a * 0.45)) <= a * 0.32);
  return cab || tronco || pierna;
}
function escena(fondo, f, luzCamara) {   // la misma pared con la figura, la sombra que hace y la cámara que cambió la luz
  const d = new Uint8ClampedArray(fondo.length), real = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 4, i = y * W + x;
    let r = fondo[p] * luzCamara, g = fondo[p + 1] * luzCamara, b = fondo[p + 2] * luzCamara;
    if (f && dentro(x, y, f)) { real[i] = 1; const piel = y < (f.y0 + (f.y1 - f.y0) * 0.5) * H; r = piel ? 196 : 34; g = piel ? 150 : 36; b = piel ? 124 : 44; }
    else if (f && dentro(x - 9, y - 3, f)) { r *= 0.78; g *= 0.78; b *= 0.78; }   // su sombra en la pared
    d[p] = r + azar() * 5; d[p + 1] = g + azar() * 5; d[p + 2] = b + azar() * 5; d[p + 3] = 255;
  }
  return { d, real };
}
const cuadros = [pared(), pared(), pared(), pared()], fondo = E.promedio(cuadros);
ok(E.tamano(720, 1280).w === 180 && E.tamano(720, 1280).h === 320 && E.tamano(1280, 720).w === 320, '1 · la silueta se saca en chico (180 × 320 de pie): más grande tumba Safari');
ok(E.cambio(cuadros[0], cuadros[1]) < 7 && E.cambio(cuadros[0], escena(fondo, { cx: 0.5, y0: 0.1, y1: 0.9 }, 1).d) > 7, '1 · «cambio» no distingue un fondo quieto de uno donde alguien se movió');
const persona = { cx: 0.5, y0: 0.12, y1: 0.9 }, e1 = escena(fondo, persona, 1.12);
const m1 = E.mascara(e1.d, fondo, W, H);
let une = 0, cruza = 0; for (let i = 0; i < W * H; i++) { if (m1[i] || e1.real[i]) une++; if (m1[i] && e1.real[i]) cruza++; }
ok(cruza / une > 0.9, '1 · la silueta no coincide con la figura (' + (cruza / une).toFixed(2) + '): revisa la resta del fondo, la luz de la cámara y la sombra');
ok(E.caja(E.mascara(escena(fondo, null, 1.15).d, fondo, W, H), W, H) === null, '1 · con el cuadro vacío ve a alguien: el cambio de luz de la cámara no es una persona');
const c1 = E.caja(m1, W, H);
ok(c1 && Math.abs(c1.y0 - 0.12) < 0.03 && Math.abs(c1.y1 - 0.9) < 0.03 && Math.abs(c1.cx - 0.5) < 0.04, '1 · la caja de la silueta no cae donde está la figura: ' + JSON.stringify(c1));

/* ── 2 · El encuadre ── */
const caja = (cx, y0, y1, ancho, cabeza) => ({ x0: cx - (ancho || 0.3) / 2, x1: cx + (ancho || 0.3) / 2, y0, y1, cx, area: 0.2, cabeza: cabeza || 0.1 });
const dice = (c, parte) => E.encuadre(c, parte || 'cuerpo');
ok(dice(null).estado === 'nadie' && !dice(null).bien, '2 · sin nadie en el cuadro no dice «nadie»');
ok(dice(caja(0.5, 0.0, 1.0)).texto === 'Aléjate un paso' && dice(caja(0.5, 0.2, 0.99)).texto === 'Aléjate un paso' && dice(caja(0.5, 0.01, 0.8)).texto === 'Aléjate un paso', '2 · con la cabeza o los pies cortados no dice «Aléjate un paso»');
ok(dice(caja(0.5, 0.4, 0.7)).texto === 'Acércate un poco', '2 · muy lejos no dice «Acércate un poco»');
const izq = dice(caja(0.25, 0.1, 0.9)), der = dice(caja(0.75, 0.1, 0.9));
ok(izq.texto === 'Muévete al centro' && der.texto === 'Muévete al centro', '2 · a un lado no dice «Muévete al centro»');
ok(izq.flecha === '→' && /a tu derecha/.test(izq.voz) && der.flecha === '←' && /a tu izquierda/.test(der.voz), '2 · en espejo: si sale a la izquierda de la pantalla va a su derecha (flecha →), y al revés');
ok(dice(caja(0.5, 0.1, 0.9)).bien && dice(caja(0.5, 0.1, 0.9)).texto === 'Ya te veo completo', '2 · bien encuadrado no dice «Ya te veo completo»');
ok(dice(E.espejo(c1)).bien, '2 · la figura dibujada, completa y al centro, no pasa el encuadre');
const e2 = E.espejo(caja(0.3, 0.1, 0.9)); ok(Math.abs(e2.cx - 0.7) < 1e-9 && Math.abs(e2.x0 - 0.55) < 1e-9, '2 · «espejo» no voltea la caja');
ok(dice(caja(0.5, 0.15, 1.0, 1.0, 0.4), 'cara').bien && dice(caja(0.5, 0.15, 1.0, 1.0, 0.4), 'cara').texto === 'Ya te veo bien' && dice(caja(0.5, 0.0, 1.0, 1.0, 0.4), 'cara').estado === 'cerca' && dice(caja(0.5, 0.15, 1.0, 1.0, 0.7), 'cara').estado === 'cerca' && dice(caja(0.5, 0.4, 1.0, 0.5, 0.12), 'cara').estado === 'lejos', '2 · la cara: con los hombros de lado a lado y hasta abajo está bien (manda la cabeza); sin aire arriba o la cabeza muy ancha, «cerca»; chiquita, «lejos»');
ok(c1 && c1.cabeza > 0.05 && c1.cabeza < 0.2 && Math.abs(E.espejo(c1).cabeza - c1.cabeza) < 1e-9, '2 · la caja no mide el ancho de la cabeza: ' + JSON.stringify(c1));
ok(!E.firme(['bien', 'bien', 'bien'], 6) && E.firme(['lejos', 'bien', 'bien', 'bien', 'bien', 'bien', 'bien'], 6) && !E.firme(['bien', 'bien', 'bien', 'lejos', 'bien', 'bien', 'bien'], 6), '2 · arranca sin 6 miradas buenas seguidas');
Object.keys({ nadie: 1, cerca: 1, lejos: 1 }).forEach((k) => ok(/\S/.test(E.encuadre(k === 'nadie' ? null : caja(0.5, k === 'cerca' ? 0 : 0.4, k === 'cerca' ? 1 : 0.6)).voz), '2 · «' + k + '» no tiene qué decir en voz alta'));

/* ── 3 · La vuelta ── */
ok(E.PARTES.cuerpo.fotos === 48 && E.PARTES.cara.fotos === 24 && E.PARTES.cuerpo.cadaMs === 1000 && E.PARTES.cara.cadaMs === 1000, '3 · el ritmo cambió: 48 fotos (cara: 24), una por segundo');
for (const total of [48, 24]) {
  const avisos = []; for (let i = 1; i <= total; i++) { const a = E.avisoVuelta(i, total); if (a) avisos.push([i, a]); }
  ok(avisos.length === 4 && avisos[0][0] === total / 4 && /de lado/.test(avisos[0][1]) && avisos[1][0] === total / 2 && /de espaldas/.test(avisos[1][1]) &&
    avisos[2][0] === total * 3 / 4 && /Ya casi/.test(avisos[2][1]) && avisos[3][0] === total && avisos[3][1] === 'Listo, ya puedes acercarte.', '3 · con ' + total + ' fotos los avisos no salen de lado, de espaldas, ya casi y listo: ' + JSON.stringify(avisos));
}
ok(E.angulo(12, 48) === 90 && E.angulo(0, 24) === 0, '3 · el ángulo de cada foto no es el de una vuelta pareja');

/* ── 4 · El giro ── */
ok(E.vista(0, 48) === 0 && E.vista(47.6, 48) === 0 && E.vista(-1, 48) === 47 && E.vista(49.2, 48) === 1 && E.vista(-97, 48) === 47, '4 · el giro no da la vuelta sin fin');
ok(E.arrastre(390, 390, 48) > 36 && E.arrastre(390, 390, 48) <= 48 && E.arrastre(-39, 390, 48) < 0, '4 · cruzar la pantalla con el dedo no recorre casi toda la vuelta');
let v = 40, ms = 0; while (v && ms < 5000) { v = E.inercia(v, 16); ms += 16; }
ok(v === 0 && ms > 200 && ms < 1500, '4 · la inercia no es corta (se apagó en ' + ms + ' ms)');

/* ── 5 · El .zip ── */
const bytes = (t) => Uint8Array.from(Buffer.from(t, 'utf8'));
const grande = new Uint8Array(70000); for (let i = 0; i < grande.length; i++) grande[i] = (i * 31) & 255;
const fecha = new Date(2026, 11, 29, 15, 30, 10), archivos = [{ nombre: 'foto-01.jpg', datos: grande }, { nombre: 'escaneo.json', datos: bytes('{"parte":"cuerpo"}') }, { nombre: 'niño-ñandú.txt', datos: bytes('figura dibujada') }];
const z = Buffer.from(E.zip(archivos, fecha));
ok(E.crc32(bytes('123456789')) === 0xCBF43926, '5 · crc32 no da el valor conocido');
ok(E.nombreZip('cuerpo', fecha) === 'escaneo-cuerpo-2026-12-29-1530.zip' && E.nombreZip('cara', fecha) === 'escaneo-cara-2026-12-29-1530.zip' && E.nombreFoto(0) === 'foto-01.jpg' && E.nombreFoto(47) === 'foto-48.jpg', '5 · los nombres del archivo y de las fotos cambiaron');
(function leerZip() {   // un lector aparte, a mano: índice, nombres, tamaños, contenido y su suma
  const fin = z.length - 22;
  if (z.readUInt32LE(fin) !== 0x06054b50) return ok(false, '5 · el .zip no termina con su cierre');
  const n = z.readUInt16LE(fin + 10); let pos = z.readUInt32LE(fin + 16);
  ok(n === archivos.length && z.readUInt32LE(fin + 12) + pos === fin, '5 · el índice del .zip no cuadra');
  for (let k = 0; k < n; k++) {
    if (z.readUInt32LE(pos) !== 0x02014b50) return ok(false, '5 · entrada ' + k + ' del índice dañada');
    const metodo = z.readUInt16LE(pos + 10), crc = z.readUInt32LE(pos + 16), tam = z.readUInt32LE(pos + 24), ln = z.readUInt16LE(pos + 28), lugar = z.readUInt32LE(pos + 42);
    const nombre = z.slice(pos + 46, pos + 46 + ln).toString('utf8');
    const ln2 = z.readUInt16LE(lugar + 26), datos = z.slice(lugar + 30 + ln2, lugar + 30 + ln2 + tam);
    ok(z.readUInt32LE(lugar) === 0x04034b50 && metodo === 0 && nombre === archivos[k].nombre && tam === archivos[k].datos.length && Buffer.compare(datos, Buffer.from(archivos[k].datos)) === 0 && E.crc32(datos) === crc, '5 · «' + archivos[k].nombre + '» no sale igual del .zip');
    pos += 46 + ln;
  }
})();
const partes = E.zipPartes(archivos, fecha); ok(Buffer.compare(Buffer.concat(partes.map((p) => Buffer.from(p))), z) === 0, '5 · zipPartes y zip no arman lo mismo');
try {   // y con el lector del sistema, si lo hay
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'escaneo-')), f = path.join(tmp, 'p.zip'); fs.writeFileSync(f, z);
  const r = cp.spawnSync('unzip', ['-t', f], { encoding: 'utf8' });
  if (!r.error) ok(r.status === 0 && /No errors detected/.test(r.stdout), '5 · unzip no abre el .zip: ' + (r.stdout + r.stderr).slice(-200));
  fs.rmSync(tmp, { recursive: true, force: true });
} catch (e) {}

(function leerPng() {   // la silueta como PNG: la abre zlib y vuelve píxel por píxel
  const zlib = require('zlib'), m = m1, b = Buffer.from(E.png(m, W, H)); let pos = 8, idat = null, bien = b.slice(0, 8).toString('hex') === '89504e470d0a1a0a', cab = null;
  while (pos < b.length) { const n = b.readUInt32BE(pos), tipo = b.slice(pos + 4, pos + 8).toString('latin1'), datos = b.slice(pos + 8, pos + 8 + n); if (E.crc32(b.slice(pos + 4, pos + 8 + n)) !== b.readUInt32BE(pos + 8 + n)) bien = false; if (tipo === 'IHDR') cab = datos; if (tipo === 'IDAT') idat = datos; pos += 12 + n; }
  ok(bien && cab && cab.readUInt32BE(0) === W && cab.readUInt32BE(4) === H && cab[8] === 1 && cab[9] === 0 && idat, '5 · la silueta en PNG no tiene su firma, su cabecera (un bit, grises) o sus sumas');
  let igual = !!idat; try { const crudo = zlib.inflateSync(idat), fila = 1 + Math.ceil(W / 8); igual = crudo.length === fila * H; for (let i = 0; igual && i < W * H; i++) if (((crudo[Math.floor(i / W) * fila + 1 + ((i % W) >> 3)] >> (7 - ((i % W) & 7))) & 1) !== m[i]) igual = false; } catch (e) { igual = false; }
  ok(igual, '5 · la silueta no vuelve igual de su PNG');
  const gr = E.png(new Uint8Array(900 * 700).fill(1), 900, 700); let zl = null; for (let p = 8; p < gr.length;) { const n = Buffer.from(gr).readUInt32BE(p); if (Buffer.from(gr).slice(p + 4, p + 8).toString('latin1') === 'IDAT') zl = Buffer.from(gr).slice(p + 8, p + 8 + n); p += 12 + n; }
  let largo = 0; try { largo = zlib.inflateSync(zl).length; } catch (e) {}
  ok(largo === (1 + Math.ceil(900 / 8)) * 700, '5 · un PNG grande (más de un bloque) no abre');
})();

/* ── 6 · Las siluetas guardadas y el volumen de prueba ── */
const vueltas = 48, sil = [];
for (let k = 0; k < vueltas; k++) {   // un cilindro de base ovalada (ancho 1, fondo 0,5) que gira parejo y un poco corrido del centro
  const t = 2 * Math.PI * k / vueltas, medio = 40 * Math.sqrt(Math.cos(t) ** 2 + 0.25 * Math.sin(t) ** 2), cx = 92 + 4 * Math.sin(t), m = new Uint8Array(W * H);
  for (let y = 60; y < 260; y++) for (let x = 0; x < W; x++) if (Math.abs(x + 0.5 - cx) <= medio) m[y * W + x] = 1;
  sil.push(m);
}
const ida = E.soltar(E.apretar(sil, W, H), W, H, vueltas);
ok(ida.length === vueltas && ida.every((m, k) => Buffer.compare(Buffer.from(m), Buffer.from(sil[k])) === 0) && E.apretar(sil, W, H).length === Math.ceil(W * H / 8) * vueltas, '6 · las siluetas no vuelven iguales de como se guardan (un bit por píxel)');
const todas = E.cajaDeTodas(sil, W, H); ok(todas.y === 60 && todas.h === 200 && todas.w >= 80 && todas.w <= 90, '6 · la caja de todas las siluetas no cubre la figura: ' + JSON.stringify(todas));
const casco = E.tallar(sil, W, H, { lado: 56 }), L = casco.lado, capa = Math.floor(casco.alto / 2);
let llenos = 0, anchoX = 0, anchoZ = 0;
for (let zz = 0; zz < L; zz++) for (let x = 0; x < L; x++) if (casco.vox[(capa * L + zz) * L + x]) { llenos++; if (zz === L >> 1) anchoX++; if (x === L >> 1) anchoZ++; }
const paso = todas.w / L, esperado = Math.PI * 40 * 20 / (paso * paso);
ok(Math.abs(llenos / esperado - 1) < 0.2 && anchoX > anchoZ * 1.6, '6 · el volumen de prueba no recupera el óvalo (área ' + (llenos / esperado).toFixed(2) + ' de lo esperado, ancho ' + anchoX + ' y fondo ' + anchoZ + ')');
const frente = E.vistaCasco(casco, 0), lado = E.vistaCasco(casco, Math.PI / 2), cuenta = (a) => { let n = 0; for (let x = 0; x < L; x++) if (a[capa * L + x]) n++; return n; };
ok(cuenta(frente) > cuenta(lado) * 1.6 && frente.length === L * casco.alto, '6 · el casco no se ve más ancho de frente que de lado');

/* ── 7 · Las fotos no salen del teléfono ── */
const PAG = lee('alma/escaneo-prueba.html'), sin = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');
const LIMPIA = sin(PAG), COD = ['js/sa-escaneo-prueba.js', 'js/sa-escaneo-prueba-pagina.js'].map((f) => sin(lee(f))).join('\n');
const POLITICA = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' blob:; media-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'";
const pol = LIMPIA.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
ok(pol && pol[1] === POLITICA, '7 · la política de la página cambió. Es lo que impide que las fotos salgan: déjala igual o pasa otra vez por revisor-seguridad.');
ok(pol && !/<(script|link|img|iframe)/i.test(LIMPIA.slice(0, pol.index)) && PAG.indexOf(pol[0]) < 4096, '7 · la política va antes de cualquier script o enlace, en los primeros 4096 bytes (así el Hub no le mete la baliza de medición)');
const scripts = LIMPIA.match(/<script\b[^>]*>/g) || [];
ok(scripts.length === 2 && /^<script src="\.\.\/js\/sa-escaneo-prueba\.js\?v=[\w-]+">$/.test(scripts[0]) && /^<script src="\.\.\/js\/sa-escaneo-prueba-pagina\.js\?v=[\w-]+">$/.test(scripts[1]), '7 · la página solo carga sus dos archivos (sin sesión ni menú del Hub: no necesita saber quién eres y no habla con nadie)');
ok(!/sa-sesion|sa-nav|https?:\/\/(?!www\.w3\.org)/.test(LIMPIA) && !/<(form|iframe|img|object|embed|link[^>]*stylesheet)\b/i.test(LIMPIA), '7 · la página trae algo de fuera (una dirección, una imagen, un formulario, una hoja de estilos): aquí todo es propio');
ok(!/\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|WebTransport|RTC[A-Z]|EventSource|postMessage|BroadcastChannel|window\.open|location\s*(\.href\s*)?=[^=]|location\.(assign|replace)|\.submit\(|\beval\b|new Function|importScripts|\bimport\s*\(|serviceWorker|https?:\/\//.test(COD), '7 · el código del escaneo tiene una salida (una petición, un mensaje, una navegación o una dirección). Las fotos del cuerpo no salen del teléfono: quítala.');
ok(!/console\.|localStorage|sessionStorage|document\.cookie|\bcaches\b|MediaRecorder/.test(COD), '7 · el escaneo no deja rastro en registros, cookies ni otra memoria: lo guardado va solo a su IndexedDB');
ok((COD.match(/indexedDB\.open\(/g) || []).length === 1 && /indexedDB\.open\('sa_escaneo_prueba', 1\)/.test(COD) && /navigator\.storage\.persist\(\)/.test(COD), '7 · lo guardado vive en una sola base del teléfono (sa_escaneo_prueba) y pide que no se borre sola');
ok((COD.match(/getUserMedia\s*\(/g) || []).length === 1 && /getUserMedia\(\{ video: \{ facingMode: 'user'[^)]*audio: false \}\)/.test(COD), '7 · la cámara se pide en un solo lugar: la de selfie y sin micrófono');
ok(/<video id="video" playsinline muted autoplay/.test(LIMPIA) && !/<input[^>]*type="?file/i.test(LIMPIA), '7 · el video va con playsinline y muted (iOS) y no se piden archivos');
ok((COD.match(/navigator\.share\(/g) || []).length === 1 && /navigator\.share\(\{ files: \[zip\] \}\)/.test(COD) && (COD.match(/\.download\b|download:/g) || []).length === 1, '7 · lo único que sale es el .zip, por el botón de compartir del sistema o como descarga, cuando la persona lo toca');
ok(/\$\('b-archivos'\)\.addEventListener\('click', archivos\)/.test(COD) && (COD.match(/\barchivos\(\)/g) || []).length === 1, '7 · «Guardar en Archivos» solo corre con el toque de la persona');
ok(/function apagar\(\) \{[\s\S]{0,160}getTracks\(\)\.forEach\(function \(p\) \{ p\.stop\(\); \}\)/.test(COD) && /function cancelar\(motivo\) \{[\s\S]{0,120}apagar\(\); callar\(\); soltar\(\);/.test(COD), '7 · cancelar apaga la cámara y descarta lo no guardado');
ok(/if \(document\.hidden\) \{ if \(!camara\.hidden\) cancelar\(/.test(COD) && /addEventListener\('pagehide', function \(\) \{ if \(!camara\.hidden\) cancelar\(''\); else apagar\(\); \}\)/.test(COD), '7 · salir de la pantalla o cerrarla apaga la cámara');
ok(/apagar\(\);\s+encima\(''\); guia\('Listo'/.test(COD), '7 · la cámara se apaga en cuanto sale la última foto');
ok(/Tus fotos se quedan en este teléfono\. No se suben a ningún lado\./.test(LIMPIA), '7 · la página dice claro «Tus fotos se quedan en este teléfono. No se suben a ningún lado.»');
ok(/id="b-cancelar"[^>]*>Cancelar</.test(LIMPIA) && /\$\('b-cancelar'\)\.addEventListener\('click'/.test(COD), '7 · siempre hay un «Cancelar» grande');
ok(/¿Borrar este escaneo\? No se puede deshacer\./.test(COD) && /boton\('Sí, borrar', 'peligro'/.test(COD), '7 · borrar pregunta antes');
ok(/await guardar\(meta, datos\);\s+if \(t !== S\.turno\) \{ await borrar\(meta\.id\)\.catch\(function \(\) \{\}\); return; \}\s+guardado = true;/.test(COD), '7 · si la persona cancela o sale mientras se guarda, lo guardado se borra: «no quedó nada guardado» tiene que ser cierto');
ok(/try \{ await escanear\(t, parte\); \} catch \(e\) \{ if \(t === S\.turno\) cancelar\('Algo falló\. Prueba otra vez\.'\); \}/.test(COD) && (COD.match(/\bescanear\(/g) || []).length === 2, '7 · si algo falla a medio escaneo, la cámara se apaga (cancelar) y lo dice');
ok(/if \(V && V\.meta\.id === m\.id\) cerrarVisor\(\);\s+borrar\(m\.id\)\.then\([^\n]*\n\s+\.catch\(function \(\) \{ txt\.lastChild\.textContent = 'No se pudo borrar\. Prueba otra vez\.'/.test(COD) && /if \(V === yo\) guardarMeta\(m\)/.test(COD) && (COD.match(/guardarMeta\(m\)/g) || []).length === 1, '7 · al borrar, primero se cierra su giro (un Recorte en curso no reescribe lo borrado) y, si no se pudo, lo dice');
ok(/if \(window\.top !== window\.self\) \{ aviso\([^)]*\); return; \}\s+if \(!navigator\.mediaDevices/.test(COD), '7 · dentro de otra página (un marco) no se abre la cámara');
ok((COD.match(/\.src\s*=[^=]/g) || []).length === 1 && /var urls = fotos\.map\(function \(f\) \{ return URL\.createObjectURL\(f\); \}\);/.test(COD) && /imgs: urls\.map\(function \(u\) \{ var im = new Image\(\); im\.decoding = 'async'; im\.src = u; return im; \}\)/.test(COD) && !/setAttribute\(\s*['"](src|href|action|srcset)['"]/.test(COD) && !/\.(srcset|action|formAction)\s*=[^=]/.test(COD), '7 · la única imagen que se carga es la foto guardada en el teléfono (una dirección blob:): ningún otro «.src =»');
ok(/Quien use este teléfono desbloqueado puede abrir esta lista\. Si guardas un escaneo en iCloud Drive, esa copia sí sube a tu iCloud\./.test(LIMPIA), '7 · «Mis escaneos» avisa quién más puede verlos y que una copia en iCloud Drive sí sube');
ok(/prefers-reduced-motion: reduce/.test(LIMPIA) && /prefers-reduced-motion: reduce/.test(COD) && /wakeLock\.request\('screen'\)/.test(COD) && /speechSynthesis/.test(COD), '7 · respeta reducir movimiento, mantiene la pantalla despierta y habla con la voz del teléfono');
ok((COD.match(/requestAnimationFrame\(/g) || []).length === 1 && !/setInterval\(/.test(COD) && /if \(!pedido && V && !document\.hidden\) pedido = requestAnimationFrame\(cuadro\)/.test(COD), '7 · el giro dibuja con un solo bucle, que se para si la página se esconde');
ok(!/three(\.module)?(\.min)?\.js|mediapipe|tensorflow|opencv/i.test(COD + LIMPIA), '7 · sin librerías ni modelos de fuera: todo es código propio');

/* ── 8 · El aparato por su nombre: en un iPad no dice «teléfono» ── */
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', DICE = 'Guardado en este teléfono. Apoya el teléfono.';
ok(E.aparato(DICE, IPHONE, 5) === DICE && E.aparato(DICE, MAC, 0) === DICE && E.aparato(DICE, MAC, 5) === 'Guardado en este iPad. Apoya el iPad.' && E.aparato(DICE, 'Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X)', 5) === 'Guardado en este iPad. Apoya el iPad.' && E.aparato('', MAC, 5) === '', '8 · en un iPad (que se presenta como una Mac que se toca) no dice «iPad» donde dice «teléfono», o lo cambia en un iPhone');
ok(/function ap\(texto\) \{ return E\.aparato\(texto \|\| '', navigator\.userAgent, navigator\.maxTouchPoints\); \}/.test(COD) && ['decir', 'aviso', 'guia', 'nota'].every((f) => new RegExp('function ' + f + '\\([^)]*\\) \\{[^\\n]*\\n?[^\\n]*\\bap\\(').test(COD)) && (LIMPIA.match(/ data-aparato>/g) || []).length === (LIMPIA.match(/teléfono/g) || []).length, '8 · lo que se lee y lo que se oye pasa por «ap», y cada texto de la página que dice «teléfono» lleva data-aparato');

err.forEach((e) => console.log('::error::Escaneo de prueba · ' + e));
if (!err.length) console.log('✓ escaneo de prueba: la silueta, el encuadre, la vuelta, el giro y el .zip funcionan, y las fotos no salen del teléfono');
process.exit(err.length ? 1 : 0);
