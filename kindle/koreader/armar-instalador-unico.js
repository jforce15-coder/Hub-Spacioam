/* Arma kindle/instalar-el-tablero.sh: el INSTALADOR ÚNICO del tablero (Juan, 2-dic-2026, #1170 T3: «que todo sea una sola
   instalación»). Un «libro» para documents (un .sh con «# Name:» se abre como libro desde la biblioteca del Kindle) que,
   en un Kindle ya liberado (WinterBreak2, KUAL y MRPI) con KOReader puesto por KPM, instala todo de una vez:
     · el complemento tablero.koplugin en /mnt/us/koreader/plugins (cada archivo tal cual; cambia la carpeta de un golpe);
     · la extensión de KUAL «Pantalla Spacio» entera en /mnt/us/extensions/pantalla-spacio (config.xml, menu.json,
       bin/tablero.sh y bin/pantalla.sh), aunque no existiera;
     · config/pantalla.conf SOLO si no existe: el de ejemplo, con PUENTE y SIN llave. Uno que ya existe no se toca (si el
       Kindle ya tenía llave, la conserva);
     · KOReader como pantalla por defecto (koreader.auto, arranque al prender, el vigilante de tablero.sh) y la versión de
       la actualización automática (config/ota.estado), como el libro «Instalar Tablero en KOReader».
   NUNCA lleva llaves: al abrirse KOReader, el tablero muestra un código de 6 dígitos que el administrador principal aprueba
   en Ajustes → Kindle y el Kindle guarda su llave solo (tablero_emparejar.lua, apps-script/kindleemparejar.js).
   Los bloques salen de armar-instalador-koreader.js (los mismos archivos que el paquete de la versión).
     node kindle/koreader/armar-instalador-unico.js            escribe instalar-el-tablero.sh
     node kindle/koreader/armar-instalador-unico.js --revisar  sale con 1 si el instalador no está al día (lo usa el check) */
const fs = require('fs'), path = require('path');
const KO = require('./armar-instalador-koreader.js');
const DESTINO = path.join(__dirname, '..', 'instalar-el-tablero.sh');   // a la vista, en kindle/
const EXT_BASE = path.join(__dirname, '..', 'extension', 'pantalla-spacio');
/* Toda la extensión: lo del paquete de la versión y además config.xml (KUAL la reconoce por él). */
const EXT_TODO = [['config.xml', 'FIN_CONFIG_SPACIO', false]].concat(KO.EXT_ARCHIVOS);
const FIN_CONF = 'FIN_CONF_SPACIO';

function armar() {
  const conf = fs.readFileSync(path.join(EXT_BASE, 'config', 'pantalla.conf.ejemplo'), 'utf8');
  if (conf.split('\n').includes(FIN_CONF)) throw new Error(FIN_CONF + ' aparece dentro de pantalla.conf.ejemplo');
  if (!/^LLAVE=$/m.test(conf) || /kdl_[a-f0-9]{8,}/.test(conf)) throw new Error('pantalla.conf.ejemplo tiene que ir con LLAVE= vacío');
  const V = KO.VERSION;
  return [
    '#!/bin/sh',
    '# Name: Instalar el Tablero',
    '# Versión ' + V + ' (las que siguen llegan solas).',
    '# Author: Spacio AM',
    '# Instala todo de una vez en un Kindle ya liberado (KUAL y MRPI) con KOReader (;kpm install koreader): el complemento del',
    '# tablero en KOReader y la extensión de KUAL. No lleva llaves: el tablero muestra un código y el Kindle recibe su llave sola.',
    '# Lo arma kindle/koreader/armar-instalador-unico.js: no lo edites a mano.',
    'OUT=/mnt/us/instalar-el-tablero.txt',
    'KO=/mnt/us/koreader',
    'PLUG="$KO/plugins/tablero.koplugin"',
    'NUEVO="$PLUG.nuevo"',
    'EXT=/mnt/us/extensions/pantalla-spacio',
    '{',
    '  echo "== Instalar el Tablero =="',
    '  if [ ! -d "$KO/plugins" ]; then',
    '    echo "NO: falta KOReader. En la búsqueda del Kindle escribe ;kpm install koreader y luego abre otra vez este libro."',
    '  else',
    '    # 1. El complemento del tablero en KOReader',
    '    rm -rf "$NUEVO"',
    '    mkdir -p "$NUEVO"',
    ...KO.bloquesPlugin(),
    '    rm -rf "$PLUG.viejo"',
    '    [ -d "$PLUG" ] && mv "$PLUG" "$PLUG.viejo"',
    '    mv "$NUEVO" "$PLUG" && rm -rf "$PLUG.viejo"',
    '    echo "Complemento: $(ls "$PLUG" | wc -l) archivos."',
    '    # 2. La extensión de KUAL (entera, aunque no estuviera)',
    '    mkdir -p "$EXT/bin" "$EXT/config" "$EXT/cache"',
    ...KO.bloquesExt(EXT_TODO, '    '),
    '    echo "Extensión de KUAL: lista."',
    '    # 3. pantalla.conf: solo si no existe, sin llave (la pone el tablero al aprobar este Kindle). Uno que ya existe no se toca.',
    '    if [ -f "$EXT/config/pantalla.conf" ]; then',
    '      echo "pantalla.conf: ya estaba (no lo toqué)."',
    '    else',
    '      cat > "$EXT/config/pantalla.conf.nuevo" <<\'' + FIN_CONF + '\'',
    conf.replace(/\n$/, ''),
    FIN_CONF,
    '      mv "$EXT/config/pantalla.conf.nuevo" "$EXT/config/pantalla.conf"',
    '      echo "pantalla.conf: nuevo, sin llave."',
    '    fi',
    '    # 4. KOReader como pantalla por defecto y la versión de la actualización automática',
    '    echo 1 > "$EXT/config/koreader.auto"',
    '    PISO=$(sed -n "s/^piso=//p" "$EXT/config/ota.estado" 2>/dev/null | tail -n 1 | tr -cd "0-9")',
    '    [ -n "$PISO" ] && [ "$PISO" -gt ' + V + ' ] || PISO=' + V,
    '    printf "version=' + V + '\\npiso=%s\\n" "$PISO" > "$EXT/config/ota.estado"',
    '    rm -rf "$EXT/cache/ota/respaldo" "$EXT/cache/ota/reiniciar"',
    '    P="$EXT/cache/vigilar.pid"',
    '    if [ -f "$P" ] && kill -0 "$(cat "$P")" 2>/dev/null; then kill "$(cat "$P")" 2>/dev/null; rm -f "$P"; [ -f /etc/upstart/pantalla-spacio.conf ] || nohup "$EXT/bin/pantalla.sh" vigilar >/dev/null 2>&1 & fi',
    '    SILENCIO=1 "$EXT/bin/tablero.sh" arranque_si >/dev/null 2>&1',
    '    SILENCIO=1 "$EXT/bin/tablero.sh" apagar >/dev/null 2>&1',
    '    SILENCIO=1 "$EXT/bin/tablero.sh" encender >/dev/null 2>&1',
    '    echo "Versión ' + V + '. Desde ahora el tablero se actualiza solo."',
    '    if grep -q "^LLAVE=kdl_" "$EXT/config/pantalla.conf" 2>/dev/null; then',
    '      echo "LISTO. Este Kindle ya estaba aprobado: KOReader abre el tablero en un momento."',
    '    else',
    '      echo "LISTO. Ahora:"',
    '      echo "1. En unos segundos KOReader se abre solo (o ábrelo: KUAL > KOReader)."',
    '      echo "2. El tablero muestra un código de 6 dígitos."',
    '      echo "3. En el celular, en la app de Alma: Ajustes > Kindle. Escribe el código, elige Tuyo o De familia y toca Aprobar."',
    '      echo "4. El Kindle recibe su llave solo y abre el tablero."',
    '    fi',
    '  fi',
    '} > "$OUT" 2>&1',
    'cat "$OUT"',
    ''
  ].join('\n');
}
module.exports = { armar, DESTINO };
if (require.main === module) {
  const nuevo = armar();
  if (process.argv.includes('--revisar')) { const ok = fs.existsSync(DESTINO) && fs.readFileSync(DESTINO, 'utf8') === nuevo; process.exit(ok ? 0 : 1); }
  fs.writeFileSync(DESTINO, nuevo); fs.chmodSync(DESTINO, 0o755); console.log('instalar-el-tablero.sh listo (' + Math.round(nuevo.length / 1024) + ' KB)');
}
