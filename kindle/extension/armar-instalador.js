/* Arma kindle/extension/instalar-tablero.sh: un «libro» para documents (un .sh con «# Name:» se abre como libro desde
   la biblioteca del Kindle), porque el iPad de Juan no puede abrir la carpeta extensions. Lleva adentro, tal cual,
   pantalla-spacio/bin/tablero.sh, bin/pantalla.sh (que ya no pinta encima del tablero mientras carga) y menu.json; al
   abrirlo los escribe a un lado y los cambia de un golpe (mv: el sh que está corriendo sigue con el archivo viejo),
   reinicia Pantalla Spacio si estaba encendida y enciende el tablero. Nunca lleva llaves (la llave ya está en
   config/pantalla.conf del Kindle).
     node kindle/extension/armar-instalador.js            escribe instalar-tablero.sh
     node kindle/extension/armar-instalador.js --revisar  sale con 1 si el instalador no coincide (lo usa el check) */
const fs = require('fs'), path = require('path');
const BASE = path.join(__dirname, 'pantalla-spacio'), DESTINO = path.join(__dirname, 'instalar-tablero.sh');
const ARCHIVOS = [['bin/tablero.sh', 'FIN_TABLERO_SPACIO', true], ['bin/pantalla.sh', 'FIN_PANTALLA_SPACIO', true], ['menu.json', 'FIN_MENU_SPACIO', false]];
function armar() {
  const bloques = [];
  for (const [f, fin, ejecutable] of ARCHIVOS) {
    const t = fs.readFileSync(path.join(BASE, f), 'utf8');
    if (t.split('\n').includes(fin)) throw new Error(fin + ' aparece dentro de ' + f);
    bloques.push('    cat > "$EXT/' + f + '.nuevo" <<\'' + fin + '\'', t.replace(/\n$/, ''), fin);
    if (ejecutable) bloques.push('    chmod +x "$EXT/' + f + '.nuevo"');
    bloques.push('    mv "$EXT/' + f + '.nuevo" "$EXT/' + f + '"');
  }
  return [
    '#!/bin/sh',
    '# Name: Instalar tablero Spacio v2',
    '# Author: Spacio AM',
    '# Copia el tablero (bin/tablero.sh), pantalla.sh y el menú de KUAL a extensions/pantalla-spacio y enciende el tablero.',
    '# Lo arma kindle/extension/armar-instalador.js: no lo edites a mano. No lleva llaves.',
    'OUT=/mnt/us/instalar-tablero.txt',
    'EXT=/mnt/us/extensions/pantalla-spacio',
    '{',
    '  echo "== Instalar tablero Spacio =="',
    '  if [ ! -d "$EXT" ]; then',
    '    echo "NO: falta la carpeta extensions/pantalla-spacio (instala primero Pantalla Spacio)"',
    '  else',
    '    mkdir -p "$EXT/bin"',
    ...bloques,
    '    P="$EXT/cache/vigilar.pid"',
    '    if [ -f "$P" ] && kill -0 "$(cat "$P")" 2>/dev/null; then "$EXT/bin/pantalla.sh" apagar; "$EXT/bin/pantalla.sh" encender; echo "Pantalla Spacio reiniciada."; fi',
    '    if grep -q "^LLAVE=kdl_" "$EXT/config/pantalla.conf" 2>/dev/null; then',
    '      "$EXT/bin/tablero.sh" apagar >/dev/null 2>&1   # el que ya corría sigue con el código viejo: se apaga y se prende el nuevo',
    '      "$EXT/bin/tablero.sh" encender',
    '      echo "tablero.sh: $(wc -c < "$EXT/bin/tablero.sh") bytes (versión nueva)"',
    '      echo "LISTO: tablero instalado y encendido. Conecta el cargador para verlo."',
    '      echo "En KUAL: Pantalla Spacio > Tablero al cargar > Probar ahora"',
    '    else',
    '      echo "Instalado, pero falta la llave: abre antes el libro Instalar llave de la pantalla."',
    '    fi',
    '  fi',
    '  echo "Carpeta bin:"; ls "$EXT/bin" 2>&1',
    '} > "$OUT" 2>&1',
    'cat "$OUT"',
    ''
  ].join('\n');
}
module.exports = { armar, DESTINO };
if (require.main === module) {
  const nuevo = armar();
  if (process.argv.includes('--revisar')) { const ok = fs.existsSync(DESTINO) && fs.readFileSync(DESTINO, 'utf8') === nuevo; process.exit(ok ? 0 : 1); }
  fs.writeFileSync(DESTINO, nuevo); fs.chmodSync(DESTINO, 0o755); console.log('instalar-tablero.sh listo');
}
