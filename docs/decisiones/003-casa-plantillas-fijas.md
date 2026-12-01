# 003 · Casa solo manda frases de plantillas fijas
**Estado:** vigente
**Fecha:** 29-nov-2026 · **Quién decidió:** Claude (técnica, seguridad), con la Casa C de Juan

## Contexto
La pantalla Casa del Kindle maneja las luces, el aire y la música con el Asistente de Google, a través del puente de la
casa. El Asistente obedece cualquier frase: si el Kindle o el Hub pudieran mandar texto libre, una llave robada podría
mandar cualquier orden a la casa.

## Decisión
Cada orden se arma solo con `CASA_PLANTILLAS_` («enciende {n}», «pon {n} al {v} %»…): el nombre del dispositivo sale de
la lista guardada (con `CASA_NOMBRE_RX_`), el número se acota y el color es uno de `CASA_COLORES_` (c0…c7). Cada toque
viaja con un boleto de 10 minutos y un solo uso, atado a la llave del Kindle.

## Por qué
El puente solo acepta verbos de la lista: no hay camino para texto libre hacia Google.

## Lo que no se toca
- No agregar una plantilla con texto que venga del Kindle o de un pedido.
- No aceptar colores, números ni nombres fuera de su lista o su rango.

## Dónde vive
- `apps-script/casadispositivos.js`
