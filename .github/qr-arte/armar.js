/* Arma, desde arte/qr/obras.json (la fuente), lo que se deriva de ella (Decisión 066):
   · la lista OBRAS de js/sa-qr.js (entre OBRAS-INICIO y OBRAS-FIN);
   · las obras del Kindle de apps-script/kindleqrarte.js (KQA_Z_): las marcadas «kindle», en gris, de 64 × 64 y 16 tonos,
     sacadas de su imagen de arte/qr/ (promedio de área), en gzip y base64;
   · arte/qr/CREDITOS.md.
   Para agregar una obra: su ficha en obras.json (con is_public_domain: true en api.artic.edu), su imagen cuadrada en
   arte/qr/, este armador y la revisión con decodificadores: node .github/qr-arte.js --lectores (ahí se ve si su nivel pasa).
   node .github/qr-arte/armar.js      (necesita jpeg-js: npm ci en esta carpeta, o QR_ARTE_DEC=<node_modules>) */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const RAIZ = path.join(__dirname, '..', '..'), DEC = process.env.QR_ARTE_DEC || path.join(__dirname, 'node_modules');
const JPEG = require(path.join(DEC, 'jpeg-js'));
const obras = JSON.parse(fs.readFileSync(path.join(RAIZ, 'arte', 'qr', 'obras.json'), 'utf8'));
const poner = (archivo, ini, fin, texto) => {
  const f = path.join(RAIZ, archivo), s = fs.readFileSync(f, 'utf8'), a = s.indexOf(ini), b = s.indexOf(fin);
  if (a < 0 || b < a) throw new Error(archivo + ': faltan las marcas ' + ini + ' … ' + fin);
  fs.writeFileSync(f, s.slice(0, a + ini.length) + '\n' + texto + '\n' + s.slice(s.lastIndexOf('\n', b) + 1));
};
/* 1 · la lista de la web */
const corta = o => ({ id: o.id, titulo: o.titulo, artista: o.artista, anio: o.anio, archivo: o.archivo, tinta: o.tinta, luz: o.luz, nivel: o.nivel, kindle: o.kindle });
poner('js/sa-qr.js', '/* OBRAS-INICIO */', '/* OBRAS-FIN */', '  var OBRAS = [\n' + obras.map(o => '    ' + JSON.stringify(corta(o))).join(',\n') + '\n  ];');
/* 2 · las del Kindle */
const gris = o => {
  const j = JPEG.decode(fs.readFileSync(path.join(RAIZ, 'arte', 'qr', o.archivo)), { useTArray: true, formatAsRGBA: true }), b = j.width / 64; let px = '';
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { let s = 0, c = 0;
    for (let yy = Math.floor(y * b); yy < Math.floor((y + 1) * b); yy++) for (let xx = Math.floor(x * b); xx < Math.floor((x + 1) * b); xx++) { const i = (yy * j.width + xx) * 4; s += 0.299 * j.data[i] + 0.587 * j.data[i + 1] + 0.114 * j.data[i + 2]; c++; }
    px += Math.round(s / c / 17).toString(16); }
  return { id: o.id, artista: o.artista, anio: o.anio, px };
};
const z = zlib.gzipSync(Buffer.from(JSON.stringify(obras.filter(o => o.kindle).map(gris)), 'utf8'), { level: 9 }).toString('base64');
poner('apps-script/kindleqrarte.js', '/* KQA-OBRAS-INICIO */', '/* KQA-OBRAS-FIN */', "var KQA_Z_ = '" + z + "';");
/* 3 · los créditos */
const md = ['# Las obras de nuestros QR con arte', '',
  'Todas son de **dominio público** (CC0 1.0) y vienen de la colección abierta del **Art Institute of Chicago**',
  '(api.artic.edu; cada una con `is_public_domain: true`, revisada una por una el 16-dic-2026). Aquí van recortadas en',
  'cuadrado y chicas (480 px). Nada de otras páginas ni de imágenes con derechos. Decisión 066',
  '(docs/decisiones/066-qr-con-arte.md); la ficha completa de cada una está en `obras.json`.', '',
  '| Obra | Artista | Año | Licencia | En el museo | Archivo | Kindle |', '|---|---|---|---|---|---|---|']
  .concat(obras.map(o => '| ' + o.titulo + ' | ' + o.artista + ' | ' + o.anio + ' | ' + o.licencia + ' | ' + o.enlace + ' | `' + o.archivo + '` | ' + (o.kindle ? 'sí' : '') + ' |'))
  .concat(['', 'Título original de cada una, como lo da el museo:', ''], obras.map(o => '- **' + o.titulo + '**: ' + o.titulo_museo + ' (' + o.artista + ', ' + o.anio + ').'), ['']);
fs.writeFileSync(path.join(RAIZ, 'arte', 'qr', 'CREDITOS.md'), md.join('\n'));
console.log('Armado: ' + obras.length + ' obras en js/sa-qr.js, ' + obras.filter(o => o.kindle).length + ' en el Kindle (' + z.length + ' bytes), y arte/qr/CREDITOS.md');
