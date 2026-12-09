/* Arma kindle/koreader/instalar-koreader-spacio.sh: un «libro» para documents (un .sh con «# Name:» se abre como libro
   desde la biblioteca del Kindle), porque el iPad de Juan no puede abrir /mnt/us/koreader ni /mnt/us/extensions.
   Lleva adentro, tal cual, cada archivo de tablero.koplugin; al abrirlo los escribe en una carpeta nueva y la cambia de
   un golpe por /mnt/us/koreader/plugins/tablero.koplugin, pone el tablero.sh nuevo de KUAL (abre KOReader al prender y
   al cargar; no pinta mientras KOReader corre) con config/koreader.auto y su arranque, y dice cómo abrir el tablero. Nunca lleva llaves: el complemento lee la llave de pantalla.conf. Las Listas
   de Juan (settings/tablero-libros.json) no se tocan: viven fuera de la carpeta del complemento.
     node kindle/koreader/armar-instalador-koreader.js            escribe instalar-koreader-spacio.sh
     node kindle/koreader/armar-instalador-koreader.js --revisar  sale con 1 si el instalador no está al día (lo usa el check) */
const fs = require('fs'), path = require('path');
const BASE = path.join(__dirname, 'tablero.koplugin'), DESTINO = path.join(__dirname, 'instalar-koreader-spacio.sh');
const ARCHIVOS = ['_meta.lua', 'main.lua', 'tablero_comun.lua', 'tablero_red.lua', 'tablero_pantalla.lua', 'tablero_dibujo.lua', 'tablero_biblio.lua', 'tablero_libros.lua', 'tablero_enfoque.lua', 'tablero_lectura.lua', 'tablero_guardada.lua', 'tablero_ajustes.lua', 'tablero_brillo.lua', 'tablero_sistema.lua', 'tablero_estado.lua', 'tablero_ota.lua', 'tablero_version.lua', 'tablero_emparejar.lua', 'tablero_mislibros.lua', 'tablero_idioma.lua'];
/* Ronda 5 (KOReader como pantalla por defecto): también el tablero.sh nuevo de la extensión KUAL (abre KOReader al
   prender y al cargar si existe config/koreader.auto, y no pinta mientras KOReader corre) y su menú. */
const EXT_BASE = path.join(__dirname, '..', 'extension', 'pantalla-spacio');
/* Actualización automática (Kindle), 29-nov: este es el último libro que Juan copia a mano. Lleva todo lo del paquete de
   la versión N (también pantalla.sh) y deja escrito config/ota.estado con esa versión; las que siguen llegan solas
   (tablero.sh las baja y tablero_ota.lua revisa la firma). Nunca toca pantalla.conf. */
const EXT_ARCHIVOS = [['bin/tablero.sh', 'FIN_TABLERO_SPACIO', true], ['bin/pantalla.sh', 'FIN_PANTALLA_SPACIO', true], ['menu.json', 'FIN_MENU_SPACIO', false]];
const VERSION = (() => { const m = /version\s*=\s*(\d+)/.exec(fs.readFileSync(path.join(BASE, 'tablero_version.lua'), 'utf8')); if (!m) throw new Error('tablero_version.lua sin versión'); return Number(m[1]); })();
const FIN = 'FIN_TABLERO_KOREADER';

/* Las líneas que escriben cada archivo del complemento en "$NUEVO" (tal cual, con su fin de bloque). También las usa el
   instalador único (kindle/koreader/armar-instalador-unico.js). */
function bloquesPlugin() {
  const reales = fs.readdirSync(BASE).filter(f => !f.startsWith('.')).sort();
  const faltan = reales.filter(f => !ARCHIVOS.includes(f)), sobran = ARCHIVOS.filter(f => !reales.includes(f));
  if (faltan.length || sobran.length) throw new Error('ARCHIVOS no coincide con tablero.koplugin: ' + faltan.concat(sobran).join(', '));
  const bloques = [];
  for (const f of ARCHIVOS) {
    const t = fs.readFileSync(path.join(BASE, f), 'utf8');
    if (t.split('\n').includes(FIN)) throw new Error(FIN + ' aparece dentro de ' + f);
    bloques.push('    cat > "$NUEVO/' + f + '" <<\'' + FIN + '\'', t.replace(/\n$/, ''), FIN);
  }
  return bloques;
}
/* Las líneas que escriben archivos de la extensión KUAL en "$EXT" (a un lado y luego mv: el sh que corre sigue con el
   viejo). lista: [[ruta, fin de bloque, ejecutable]]; sangria: los espacios de delante. */
function bloquesExt(lista, sangria) {
  const ext = [], s = sangria == null ? '      ' : sangria;
  for (const [f, fin, ejecutable] of lista) {
    const t = fs.readFileSync(path.join(EXT_BASE, f), 'utf8');
    if (t.split('\n').includes(fin)) throw new Error(fin + ' aparece dentro de ' + f);
    ext.push(s + 'cat > "$EXT/' + f + '.nuevo" <<\'' + fin + '\'', t.replace(/\n$/, ''), fin);
    if (ejecutable) ext.push(s + 'chmod +x "$EXT/' + f + '.nuevo"');
    ext.push(s + 'mv "$EXT/' + f + '.nuevo" "$EXT/' + f + '"');
  }
  return ext;
}
function armar() {
  const bloques = bloquesPlugin(), ext = bloquesExt(EXT_ARCHIVOS);
  return [
    '#!/bin/sh',
    '# Name: Instalar Tablero en KOReader',
    '# Versión ' + VERSION + ' (la última que se copia a mano: las que siguen llegan solas).',
    '# Author: Spacio AM',
    '# Copia el complemento «Tablero Spacio» a /mnt/us/koreader/plugins/tablero.koplugin y deja KOReader como pantalla por defecto.',
    '# Lo arma kindle/koreader/armar-instalador-koreader.js: no lo edites a mano. No lleva llaves.',
    'OUT=/mnt/us/instalar-koreader-spacio.txt',
    'KO=/mnt/us/koreader',
    'PLUG="$KO/plugins/tablero.koplugin"',
    'NUEVO="$PLUG.nuevo"',
    'EXT=/mnt/us/extensions/pantalla-spacio',
    '{',
    '  echo "== Instalar Tablero en KOReader =="',
    '  if [ ! -d "$KO/plugins" ]; then',
    '    echo "NO: falta KOReader en /mnt/us/koreader (instálalo con KPM: ;kpm install koreader)"',
    '  else',
    '    rm -rf "$NUEVO"',
    '    mkdir -p "$NUEVO"',
    ...bloques,
    '    rm -rf "$PLUG.viejo"',
    '    [ -d "$PLUG" ] && mv "$PLUG" "$PLUG.viejo"',
    '    mv "$NUEVO" "$PLUG" && rm -rf "$PLUG.viejo"',
    '    echo "Complemento: $(ls "$PLUG" | wc -l) archivos en $PLUG"',
    '    # KOReader como pantalla por defecto (Juan, 29-nov): el tablero.sh nuevo abre KOReader al prender y al cargar.',
    '    if [ -d "$EXT/bin" ]; then',
    ...ext,
    '      echo 1 > "$EXT/config/koreader.auto"',
    '      # La versión de este libro para la actualización automática: solo se instalan versiones más nuevas (firmadas).',
    '      PISO=$(sed -n "s/^piso=//p" "$EXT/config/ota.estado" 2>/dev/null | tail -n 1 | tr -cd "0-9")',
    '      [ -n "$PISO" ] && [ "$PISO" -gt ' + VERSION + ' ] || PISO=' + VERSION,
    '      printf "version=' + VERSION + '\\npiso=%s\\n" "$PISO" > "$EXT/config/ota.estado"',
    '      rm -rf "$EXT/cache/ota/respaldo" "$EXT/cache/ota/reiniciar"',
    '      P="$EXT/cache/vigilar.pid"',
    '      if [ -f "$P" ] && kill -0 "$(cat "$P")" 2>/dev/null; then kill "$(cat "$P")" 2>/dev/null; rm -f "$P"; [ -f /etc/upstart/pantalla-spacio.conf ] || nohup "$EXT/bin/pantalla.sh" vigilar >/dev/null 2>&1 & fi',
    '      echo "Versión ' + VERSION + '. Desde ahora el tablero se actualiza solo (al prender, al cargar y una vez al día)."',
    '      SILENCIO=1 "$EXT/bin/tablero.sh" arranque_si >/dev/null 2>&1',
    '      SILENCIO=1 "$EXT/bin/tablero.sh" apagar >/dev/null 2>&1   # el que ya corría sigue con el código viejo',
    '      SILENCIO=1 "$EXT/bin/tablero.sh" encender >/dev/null 2>&1',
    '      [ -f /etc/upstart/tablero-spacio.conf ] && echo "KOReader se abrirá solo al prender el Kindle y al conectar el cargador." || echo "OJO: no pude dejar el arranque al prender (KUAL > Pantalla Spacio > Tablero al cargar > Arrancar solo)."',
    '    else',
    '      echo "Sin la extensión Pantalla Spacio: KOReader no se abrirá solo (instala antes Pantalla Spacio)."',
    '    fi',
    '    if grep -q "^LLAVE=kdl_" "$EXT/config/pantalla.conf" 2>/dev/null; then',
    '      echo "Llave de la pantalla: lista (pantalla.conf)."',
    '    else',
    '      echo "Falta la llave: abre antes el libro Instalar llave de la pantalla."',
    '    fi',
    '    echo "LISTO. Cómo abrirlo:"',
    '    echo "1. Abre KOReader (KUAL > KOReader). Si ya estaba abierto, ciérralo y ábrelo otra vez."',
    '    echo "2. El tablero se abre solo, acostado con el logo a la derecha."',
    '    echo "3. Si no: menú de arriba > Herramientas > Tablero Spacio > Abrir el tablero."',
    '    echo "4. Mantén el dedo en el tablero para ir a Libros o salir a KOReader."',
    '    echo "Para volver al sistema del Kindle: en KOReader, Herramientas > Tablero Spacio > Abrir KOReader al prender y al cargar (o en KUAL > Pantalla Spacio > KOReader al prender y al cargar > No)."',
    '  fi',
    '} > "$OUT" 2>&1',
    'cat "$OUT"',
    ''
  ].join('\n');
}
module.exports = { armar, DESTINO, ARCHIVOS, bloquesPlugin, bloquesExt, EXT_ARCHIVOS, VERSION, FIN };
if (require.main === module) {
  const nuevo = armar();
  if (process.argv.includes('--revisar')) { const ok = fs.existsSync(DESTINO) && fs.readFileSync(DESTINO, 'utf8') === nuevo; process.exit(ok ? 0 : 1); }
  fs.writeFileSync(DESTINO, nuevo); fs.chmodSync(DESTINO, 0o755); console.log('instalar-koreader-spacio.sh listo (' + Math.round(nuevo.length / 1024) + ' KB)');
}
