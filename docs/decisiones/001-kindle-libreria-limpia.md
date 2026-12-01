# 001 · El tablero del Kindle limpia las librerías de KOReader antes de usar curl
**Estado:** vigente
**Fecha:** 30-nov-2026 · **Quién decidió:** Claude (técnica), tras el aviso de Juan

## Contexto
Juan tocó «Buscar actualización» en el menú de KOReader y vio «no se pudo bajar el aviso de versión (código 000)».
Cuando KOReader llama a `tablero.sh`, este hereda `LD_LIBRARY_PATH` (las librerías de `koreader/libs`) y el `curl` del
Kindle carga una librería que no es la suya y falla sin decir nada (código 000).

## Decisión
`tablero.sh` empieza con `unset LD_LIBRARY_PATH LD_PRELOAD`, siempre, venga de donde venga la llamada.

## Por qué
Con la línea, la actualización y las descargas funcionan igual desde KOReader, desde el arranque y desde el cargador.
Sin ella, solo falla cuando la llama KOReader: un error difícil de ver en las pruebas.

## Lo que no se toca
- No quitar ni mover esa línea más abajo («parece de más»: no lo es).
- No pasar `LD_LIBRARY_PATH` a los procesos hijos que bajan cosas.

## Dónde vive
- `kindle/extension/pantalla-spacio/bin/tablero.sh`
