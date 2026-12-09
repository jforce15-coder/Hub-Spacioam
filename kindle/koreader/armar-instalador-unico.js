/* Arma kindle/instalar-el-tablero.sh: el INSTALADOR ÚNICO del tablero (Juan, 2-dic-2026, #1170 T3: «que todo sea una sola
   instalación»). Un «libro» para documents (un .sh con «# Name:» se abre como libro desde la biblioteca del Kindle: los
   scriptlets de los jailbreaks de hoy) que, en un Kindle ya liberado con WinterBreak2, instala todo de una vez:
     · KOReader, si falta: lo pide a KPM (el gestor de paquetes que deja el jailbreak, /var/local/kmc/bin/kpm: «kpm -y update»
       y «kpm -y install koreader», con wifi). Si KPM no pudo, no toca nada y dice «Escribe ;kpm install koreader en la
       búsqueda y vuelve a abrir este libro». Sin KPM (el Kindle viejo, firmware 5.6.1.1 con el jailbreak clásico y KUAL,
       2-dic-2026) no lo intenta: KOReader llega copiado como carpeta desde el paquete (armar-paquete-kindle-viejo.js); si
       falta, dice que copie la carpeta koreader. Ahí este mismo libro lo corre KUAL › Pantalla Spacio › Instalar el Tablero
       (tablero.sh instalar), porque en ese firmware un .sh en documents no se ve como libro;
     · el complemento tablero.koplugin en /mnt/us/koreader/plugins (cada archivo tal cual; cambia la carpeta de un golpe);
     · la carpeta del tablero /mnt/us/extensions/pantalla-spacio entera (bin/tablero.sh, bin/pantalla.sh y, por si algún día
       hay KUAL, config.xml y menu.json). NO necesita KUAL ni MRPI (#1170, 2-dic-2026: con WinterBreak2 KUAL ya no funciona):
       es solo una carpeta; a tablero.sh lo llaman el arranque del Kindle (upstart, «arranque_si»), KOReader (Ajustes y
       «Buscar actualización») y la actualización automática. El Kindle de Juan (con KUAL) sigue igual;
     · config/pantalla.conf SOLO si no existe: el de ejemplo, con PUENTE y SIN llave. Uno que ya existe no se toca (si el
       Kindle ya tenía llave, la conserva);
     · KOReader como pantalla por defecto (koreader.auto, arranque al prender, el vigilante de tablero.sh) y la versión de
       la actualización automática (config/ota.estado), como el libro «Instalar Tablero en KOReader».
   NUNCA lleva llaves: al abrirse KOReader, el tablero muestra un código de 6 dígitos que el administrador principal aprueba
   en Ajustes → Kindle y el Kindle guarda su llave solo (tablero_emparejar.lua, apps-script/kindleemparejar.js).
   Lo que dice se ve en la pantalla (la salida del libro) y queda en /mnt/us/instalar-el-tablero.txt.
   Los bloques salen de armar-instalador-koreader.js (los mismos archivos que el paquete de la versión). El paquete para un
   Kindle nuevo (este libro, el README y WinterBreak2) lo arma kindle/koreader/armar-paquete-kindle.js.
     node kindle/koreader/armar-instalador-unico.js            escribe instalar-el-tablero.sh
     node kindle/koreader/armar-instalador-unico.js --revisar  sale con 1 si el instalador no está al día (lo usa el check) */
const fs = require('fs'), path = require('path');
const KO = require('./armar-instalador-koreader.js');
const DESTINO = path.join(__dirname, '..', 'instalar-el-tablero.sh');   // a la vista, en kindle/
const EXT_BASE = path.join(__dirname, '..', 'extension', 'pantalla-spacio');
/* Toda la extensión: lo del paquete de la versión y además config.xml (KUAL la reconoce por él). */
const EXT_TODO = [['config.xml', 'FIN_CONFIG_SPACIO', false]].concat(KO.EXT_ARCHIVOS);
const FIN_CONF = 'FIN_CONF_SPACIO';
/* El Kindle corre solo los primeros 400 KB (409 600 bytes) de un libro .sh y el instalador pesa más (Juan, 9-dic-2026: «line
   8141: syntax error: unexpected end of file (expecting "fi")», justo donde corta el byte 409 600). La cabecera, corta, busca
   el archivo entero en disco (su última línea es FIN_LIBRO), copia el cuerpo (desde la línea CUERPO) a /tmp y lo corre. */
const CUERPO = '# ===== CUERPO DEL INSTALADOR =====';
const FIN_LIBRO = (v) => '# Fin del instalador (versión ' + v + ')';
const LIMITE_CABECERA = 16 * 1024;

function armar() {
  const conf = fs.readFileSync(path.join(EXT_BASE, 'config', 'pantalla.conf.ejemplo'), 'utf8');
  if (conf.split('\n').includes(FIN_CONF)) throw new Error(FIN_CONF + ' aparece dentro de pantalla.conf.ejemplo');
  if (!/^LLAVE=$/m.test(conf) || /kdl_[a-f0-9]{8,}/.test(conf)) throw new Error('pantalla.conf.ejemplo tiene que ir con LLAVE= vacío');
  const V = KO.VERSION;
  const texto = [
    '#!/bin/sh',
    '# Name: Instalar el Tablero',
    '# Versión ' + V + ' (las que siguen llegan solas).',
    '# Author: Spacio AM',
    '# Instala todo de una vez en un Kindle liberado con WinterBreak2 (sin KUAL ni MRPI): KOReader si falta (con KPM), el',
    '# complemento del tablero y la carpeta del tablero. No lleva llaves: el tablero muestra un código y el Kindle recibe su llave sola.',
    '# En un Kindle viejo (5.6.1.1, sin KPM) lo corre KUAL > Pantalla Spacio > Instalar el Tablero, con KOReader ya copiado como carpeta.',
    '# Lo arma kindle/koreader/armar-instalador-unico.js: no lo edites a mano.',
    '# El Kindle corre solo los primeros 400 KB de un libro .sh (Juan, 9-dic-2026: «line 8141: syntax error: unexpected end of',
    '# file»). Esta cabecera es corta: busca este mismo archivo completo en disco, saca el cuerpo y lo corre. Si el archivo',
    '# llegó cortado (sin su última línea), no toca nada y lo dice.',
    'LIBRO_EN_DISCO=/mnt/us/documents/instalar-el-tablero.sh',
    'LIBRO=""',
    'for L in "$0" "$LIBRO_EN_DISCO" /mnt/us/extensions/pantalla-spacio/instalar-el-tablero.sh; do',
    '  [ -f "$L" ] && [ "$(tail -n 1 "$L")" = "' + FIN_LIBRO(V) + '" ] && { LIBRO="$L"; break; }',
    'done',
    'if [ -z "$LIBRO" ]; then',
    '  echo "NO: el libro Instalar el Tablero llegó incompleto y no toqué nada."',
    '  echo "Cópialo otra vez y, antes de desconectar el cable, expulsa el Kindle."',
    '  exit 1',
    'fi',
    'CUERPO="${TMPDIR:-/tmp}/instalar-el-tablero.$$.sh"',
    'sed -n "/^' + CUERPO + '$/,\\$p" "$LIBRO" > "$CUERPO" && sh "$CUERPO"',
    'R=$?',
    'rm -f "$CUERPO"',
    'exit $R',
    CUERPO,
    'OUT=/mnt/us/instalar-el-tablero.txt',
    'KO=/mnt/us/koreader',
    'PLUG="$KO/plugins/tablero.koplugin"',
    'NUEVO="$PLUG.nuevo"',
    'EXT=/mnt/us/extensions/pantalla-spacio',
    'KPM=/var/local/kmc/bin/kpm',
    'KPMLOG=/mnt/us/instalar-el-tablero-kpm.txt',
    '{',
    '  echo "== Instalar el Tablero =="',
    '  # 0. KOReader: si falta, se lo pide a KPM (el gestor que deja el jailbreak). PROBAR EN EL KINDLE: kpm desde un libro.',
    '  if [ ! -d "$KO/plugins" ] && [ -x "$KPM" ]; then',
    '    echo "Falta KOReader: lo instalo con KPM (con wifi, tarda unos minutos)..."',
    '    { "$KPM" -y update; "$KPM" -y install koreader; } > "$KPMLOG" 2>&1',
    '    [ -d "$KO/plugins" ] && echo "KOReader: listo." || echo "KPM no pudo instalar KOReader (detalle en instalar-el-tablero-kpm.txt)."',
    '  fi',
    '  if [ ! -d "$KO/plugins" ]; then',
    '    echo "NO: falta KOReader y no toqué nada."',
    '    if [ -x "$KPM" ]; then',
    '      echo "Escribe ;kpm install koreader en la búsqueda y vuelve a abrir este libro."',
    '    else',
    '      # Kindle viejo (sin KPM): KOReader se copia como carpeta desde el paquete.',
    '      echo "Copia la carpeta koreader del paquete a la carpeta principal del Kindle y vuelve a abrir este libro."',
    '    fi',
    '  else',
    '    [ -f "$KO/reader.lua" ] && [ -f "$KO/koreader.sh" ] || echo "OJO: la carpeta koreader parece incompleta: si KOReader no abre, cópiala otra vez entera."',
    '    # 1. El complemento del tablero en KOReader',
    '    rm -rf "$NUEVO"',
    '    mkdir -p "$NUEVO"',
    ...KO.bloquesPlugin(),
    '    rm -rf "$PLUG.viejo"',
    '    [ -d "$PLUG" ] && mv "$PLUG" "$PLUG.viejo"',
    '    mv "$NUEVO" "$PLUG" && rm -rf "$PLUG.viejo"',
    '    echo "Complemento: $(ls "$PLUG" | wc -l) archivos."',
    '    # 2. La carpeta del tablero (entera, aunque no estuviera; no necesita KUAL)',
    '    mkdir -p "$EXT/bin" "$EXT/config" "$EXT/cache"',
    ...KO.bloquesExt(EXT_TODO, '    '),
    '    echo "Carpeta del tablero: lista."',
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
    '      echo "1. En unos segundos KOReader se abre solo (o ábrelo: el libro KOReader de tu biblioteca)."',
    '      echo "2. El tablero muestra un código de 6 dígitos."',
    '      echo "3. En el celular, en la app de Alma: Ajustes > Kindle. Escribe el código, elige Tuyo o De familia y toca Aprobar."',
    '      echo "4. El Kindle recibe su llave solo y abre el tablero."',
    '    fi',
    '  fi',
    '} > "$OUT" 2>&1',
    'cat "$OUT"',
    FIN_LIBRO(V),
    ''
  ].join('\n');
  const cabecera = texto.slice(0, texto.indexOf('\n' + CUERPO + '\n'));
  if (texto.split('\n').filter(l => l === CUERPO).length !== 1) throw new Error('la línea ' + CUERPO + ' tiene que salir una sola vez');
  if (Buffer.byteLength(cabecera) > LIMITE_CABECERA) throw new Error('la cabecera del instalador pasa de ' + LIMITE_CABECERA + ' bytes: el Kindle solo corre los primeros 400 KB');
  return texto;
}
module.exports = { armar, DESTINO, CUERPO, FIN_LIBRO };
if (require.main === module) {
  const nuevo = armar();
  if (process.argv.includes('--revisar')) { const ok = fs.existsSync(DESTINO) && fs.readFileSync(DESTINO, 'utf8') === nuevo; process.exit(ok ? 0 : 1); }
  fs.writeFileSync(DESTINO, nuevo); fs.chmodSync(DESTINO, 0o755); console.log('instalar-el-tablero.sh listo (' + Math.round(nuevo.length / 1024) + ' KB)');
}
