# 008 · El Kindle baja por https con su propio paquete de certificados, nunca sin revisarlos
**Estado:** vigente
**Fecha:** 2-dic-2026 · **Quién decidió:** Claude (técnica, seguridad)

## Contexto
El Kindle viejo de la familia (Paperwhite 1, firmware 5.6.1.1) trae certificados raíz de 2015: WinterBreak2 no pudo
bajar nada por https en ese Kindle y la tienda decía «Problem loading results». `tablero.sh` y `pantalla.sh` usan el
`curl` del sistema contra el Worker, el Hub y la actualización firmada: con las raíces viejas, todo eso falla.

## Decisión
Toda bajada por https de `tablero.sh` y `pantalla.sh` pasa por una sola función, `traer`, que agrega `--cacert` con el
primer paquete de certificados que exista: el de `CA=` en `pantalla.conf`, el de KOReader
(`/mnt/us/koreader/data/ca-bundle.crt`) o `config/cacert.pem` (el de curl.se que trae el paquete del Kindle viejo,
revisado con su suma). Si no hay ninguno, `curl` usa los del sistema, como antes.

**Actualización (4-dic-2026, Juan: «no actualiza, código 000»).** El Hub y el Worker (Cloudflare, Google Trust Services)
mandan su cadena hasta «GTS Root R1 firmada por GlobalSign Root CA». El OpenSSL del Kindle viejo no busca otro camino
(«alternative chains»): sigue esa cadena y necesita **GlobalSign Root CA**, que ya no está en los paquetes de Mozilla de
hoy (ni en el de KOReader ni en `cacert.pem`). Con `--cacert` ese paquete reemplaza al del sistema y `curl` no confía:
`-w '%{http_code}'` da 000. Ahora `elegir_ca` arma `cache/ca-spacio.pem` = el paquete elegido + esa raíz (escrita en
`raiz_globalsign` de los dos .sh, igual y con su huella SHA-256 `EB:D4:10:40:…:33:1C:99`, revisada por una prueba;
vence el 28-ene-2028) y `traer` usa ese archivo. Va dentro de los .sh porque la actualización firmada solo puede
entregar `.lua`, `bin/*.sh` y `menu.json`. Y `porque` cambia el «código 000» por la causa: wifi, conexión, demora,
certificado o la fecha del Kindle (un año anterior a 2026).

## Por qué
Con un paquete al día el Kindle sigue revisando quién es el Worker y quién es el Hub. Apagar la revisión (`-k`) dejaría
que cualquiera en el wifi se haga pasar por el Hub: la firma de la actualización (decisión 004) protege el código, pero
no la llave del Kindle ni lo que se muestra.

## Lo que no se toca
- Nunca `-k`, `--insecure` ni nada que apague la revisión de certificados «para que funcione».
- No llamar a `curl` directo en esos scripts: siempre `traer` (hay una prueba que lo revisa).
- El complemento de KOReader no necesita esto: usa LuaSec con el paquete de KOReader.
- Antes de que venza GlobalSign Root CA (28-ene-2028), o si Cloudflare cambia de cadena, revisar `raiz_globalsign`.

## Dónde vive
- `kindle/extension/pantalla-spacio/bin/tablero.sh`
- `kindle/extension/pantalla-spacio/bin/pantalla.sh`
