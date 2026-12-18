# Spec: Jam session en la Cocina

## Problema
Cocinar la misma receta con otros no existe en Alma: cada cuenta va sola, sin un paso común ni un temporizador común, y
lo que pasa no queda guardado ni termina en un Moment.

## Solución
Una **Jam session** en la Cocina que nace en la isla al empezar una receta. El anfitrión comparte el enlace él mismo; quien
lo abre lee que se graba y entra solo si acepta. El anfitrión marca el paso y el temporizador para todos. Al terminar, la
isla ofrece el Moment del plato (con una canción de Jam Studio si hay) y queda el **Libro de la Jam**. Estado en la caché
del script con latido de 2 s solo a la vista (Decisión 123).

## Historias de usuario
1. Como administrador principal, al empezar una receta la isla me ofrece abrir una Jam.
2. Como anfitrión, comparto el enlace yo mismo (hoja de compartir o copiar); Alma no invita a nadie.
3. Como invitado, antes de entrar leo que se graba y acepto o no entro.
4. Como invitado, veo el mismo paso que el anfitrión y, si me muevo, puedo volver a él.
5. Todos vemos el mismo temporizador.
6. Al terminar, la isla me ofrece el Moment del plato con una canción de Jam Studio si tengo.
7. El Libro de la Jam queda guardado.

## Fuera de esta rebanada
La Jam session de Cámara (quién puede grabar) y la de Música; el reparto y el 20 % (proyecto pjmxniz290560).
