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

### Quién baja (5-dic-2026)
Juan: «se conecta al internet, pero al actualizar dice que no tiene internet»; en el otro Kindle, «código 000». curl del
sistema fallaba donde KOReader sí tenía red. Ahora «Buscar actualización» (y la búsqueda de cada hora con KOReader abierto)
baja el aviso y el paquete con la red de KOReader (LuaSec, `Ota.prebajar`) a `cache/ota/ko/`, y `tablero.sh` los usa si son
de hace menos de 15 min; si no, curl como antes. **Lo bajado por quien sea pasa por la misma firma, el mismo sha256 y la
misma versión mínima** (`tablero_ota.lua` instalado). «Sin wifi» solo si no se ve la red por ningún lado (cmState,
KOReader, ruta por defecto) y curl no encuentra el servidor; el «código 000» ya no se muestra. Cada búsqueda deja
`cache/ota/red.txt` (lo escribe `tablero.sh`) y el complemento lo manda al Hub en `X-Kindle-Diag` (robot
`kindle_versiones`, campo `diag`).

### Quién firma (9-dic-2026)
Juan: «ambos Kindle se quedaron atascados en la actualización 21» y «sí» a kindle-firma. La llave solo estaba en la
computadora de una sesión de Claude (se borra al cerrarla), así que la versión 26 se unió pero nunca se firmó. Ahora la
llave vive como secreto del Worker **kindle-firma** (Cloudflare, solo se escribe, nadie la puede leer) y en cada vuelta de
la revisión de publicación el Hub compara la versión de `tablero_version.lua` en main con la publicada; si main es mayor, le
pide al Worker que firme (`apps-script/publicarkindle.js`). El Worker no confía en quien pide: toma el commit de main que
le da GitHub, baja de ese commit, revisa rutas, tamaños, la huella y que su llave sea la pareja de `Ota.PUBLICA`, y sube
primero el paquete y después el aviso. Es la misma llave de siempre: los Kindle que ya tienen la 25 siguen al día solos.

## Lo que no se toca
- No instalar nada sin firma «para probar».
- No bajar la versión mínima ni aceptar la misma versión otra vez.
- Nunca subir la llave privada al repo, ni dejar que el Worker firme algo que no sea main.

## Dónde vive
- `kindle/koreader/tablero.koplugin/tablero_ota.lua`
- `kindle/ota/empacar.js`
- `infra/cloudflare/kindle-firma.js` (el Worker que firma)
- `apps-script/publicarkindle.js` (el Hub que le pide la firma)
