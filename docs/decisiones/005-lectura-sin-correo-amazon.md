# 005 · La Lectura no se manda a Amazon por correo
**Estado:** vigente
**Fecha:** 29-nov-2026 · **Quién decidió:** Juan (opción A)

## Contexto
La Lectura se mandaba al correo de Send-to-Kindle. Amazon la convierte a azw3 y KOReader (el lector del tablero) no lo
abre.

## Decisión
La Lectura llega directo al Kindle: el tablero la dibuja y KOReader la abre como EPUB desde el Worker. El correo a Amazon
queda apagado salvo `LECTURA_CORREO = si`.

## Por qué
Una sola copia que sí se abre, sin depender de Amazon.

## Lo que no se toca
- No volver a prender el correo por defecto ni mandarlo «también, por si acaso».

## Dónde vive
- `apps-script/lectura.js`
