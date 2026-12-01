# 004 · El tablero del Kindle se actualiza solo con paquetes firmados
**Estado:** vigente
**Fecha:** 29-nov-2026 · **Quién decidió:** Juan («las actualizaciones no pueden ser automáticas?») y Claude (cómo)

## Contexto
Juan no copia archivos al Kindle. El tablero tiene que actualizarse solo, pero un paquete falso instalaría código en un
aparato de la casa.

## Decisión
Cada versión es un paquete (`tablero-N.paq`) y un aviso (`tablero.txt`) firmado con RSA-3072 y SHA-256. El Kindle solo
instala si la firma es nuestra y la versión es mayor que cualquiera ya vista; si el complemento no confirma al abrir,
`tablero.sh` vuelve a la anterior. Busca al arrancar, al conectar el cargador y cada hora. La llave privada vive fuera
del repo.

## Por qué
Actualizar solo sin firma sería abrir la puerta; con firma, solo nosotros publicamos.

## Lo que no se toca
- No instalar nada sin firma «para probar».
- No bajar la versión mínima ni aceptar la misma versión otra vez.
- Nunca subir la llave privada al repo.

## Dónde vive
- `kindle/koreader/tablero.koplugin/tablero_ota.lua`
- `kindle/ota/empacar.js`
