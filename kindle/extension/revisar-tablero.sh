#!/bin/sh
# Name: Revisar tablero
# Author: Spacio AM
# Solo mira, no cambia nada. Deja el resultado en la raiz del Kindle: revisar-tablero.txt (sin llaves).
OUT=/mnt/us/revisar-tablero.txt
EXT=/mnt/us/extensions/pantalla-spacio
{
  echo "== Revisar tablero =="
  echo "-- instalador:"; cat /mnt/us/instalar-tablero.txt 2>/dev/null | head -n 8 || echo "(no se corrio el instalador)"
  echo "-- archivos:"; ls -l "$EXT/bin" 2>&1
  P=$(cat "$EXT/cache/tablero.pid" 2>/dev/null)
  if [ -n "$P" ] && kill -0 "$P" 2>/dev/null; then echo "tablero.sh: CORRIENDO ($P)"; else echo "tablero.sh: NO esta corriendo"; fi
  echo "-- carga:"; lipc-get-prop com.lab126.powerd status 2>/dev/null | grep -i -e charging -e "powerd" | head -n 3
  echo "preventScreenSaver: $(lipc-get-prop com.lab126.powerd preventScreenSaver 2>/dev/null)"
  echo "-- fbink:"; for f in /var/local/kmc/bin/fbink /mnt/us/koreader/fbink /mnt/us/libkh/bin/fbink /usr/bin/fbink; do [ -x "$f" ] && echo "SI $f"; done
  echo "-- config (sin llave):"; grep -v '^LLAVE' "$EXT/config/pantalla.conf" 2>/dev/null | grep -v '^#' | grep -v '^$'
  echo "-- prueba del museo:"; curl -s -o /dev/null -w "%{http_code}\n" --max-time 20 "https://www.artic.edu/iiif/2/081be15c-8812-c174-eeb2-cf318a2e67cf/full/!1024,706/90/gray.jpg" 2>&1
  echo "-- registro (ultimas 20):"; tail -n 20 "$EXT/cache/registro.txt" 2>/dev/null
} > "$OUT" 2>&1
cat "$OUT"
