#!/bin/sh
# Name: Instalar llave de la pantalla
# Author: Spacio AM
# Copia documents/pantalla.conf a la extension Pantalla Spacio y lo borra de documents.
# Nunca muestra la llave: solo sus ultimos 4 caracteres.
OUT=/mnt/us/instalar-llave.txt
DST=/mnt/us/extensions/pantalla-spacio/config
SRC=""
for f in /mnt/us/documents/pantalla.conf /mnt/us/documents/pantalla.conf.txt /mnt/us/documents/pantalla*.conf /mnt/us/documents/pantalla*.txt /mnt/us/pantalla.conf; do
	[ -f "$f" ] && grep -q '^LLAVE=kdl_' "$f" && { SRC="$f"; break; }
done
{
  echo "== Instalar llave de la pantalla =="
  if [ ! -d /mnt/us/extensions/pantalla-spacio ]; then
    echo "NO: falta la carpeta extensions/pantalla-spacio"
  elif [ -z "$SRC" ]; then
    echo "NO: no encontre pantalla.conf en documents"
  else
    mkdir -p "$DST"
    tr -d '\r' < "$SRC" > "$DST/pantalla.conf" && rm -f "$SRC"
    L=$(sed -n 's/^LLAVE=//p' "$DST/pantalla.conf" | tail -n 1 | tr -d ' "')
    if echo "$L" | grep -Eq '^kdl_[a-f0-9]{64}$'; then
      echo "LISTO: llave instalada (termina en ...$(echo "$L" | tail -c 5))"
      echo "Ahora: KUAL > Pantalla Spacio > Probar ahora"
    else
      echo "NO: la llave del archivo no tiene la forma kdl_ + 64 letras"
    fi
  fi
  echo "Carpeta config:"; ls "$DST" 2>&1
} > "$OUT" 2>&1
cat "$OUT"
