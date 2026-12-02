# 002 · El Worker del Kindle nunca es un proxy abierto
**Estado:** vigente
**Fecha:** 28-nov-2026 · **Quién decidió:** Claude (técnica, seguridad)

## Contexto
El Kindle muestra fotos de la Lectura y portadas de libros que viven en otros sitios. Lo fácil sería que el Kindle le
pase la dirección al Worker y el Worker la baje. Eso convierte al Worker en un proxy que cualquiera con la llave podría
usar para pedir cualquier dirección (incluidas las internas: SSRF).

## Decisión
El Kindle solo manda números (versión, tema, pieza, id del libro). El Worker le pide la dirección al Hub, que solo la da
si es de una edición o un libro guardado, la baja él (http o https, sin usuario, sin IP ni localhost) y solo deja pasar
JPEG o PNG de 1,5 KB a 3 MB.

Mis libros (#1170 T7, 2-dic-2026) sigue la misma regla: el Kindle pide un libro solo por su id; el Hub lo baja de Drive
solo si ese id está en la carpeta de esa llave (nunca una dirección ni otra carpeta) y el Worker deja pasar solo ids,
nombres limpios y partes de hasta 2 MB.

## Por qué
Así la peor llave robada solo sirve para ver las fotos que el Hub ya eligió.

## Lo que no se toca
- No agregar un parámetro `url`, `src` ni parecido a ninguna ruta del Worker.
- No relajar la lista de tipos ni los tamaños para «que cargue esta foto».

## Dónde vive
- `kindle/worker/pantalla-puente.js`
- `apps-script/kindlemislibros.js` (Mis libros)
