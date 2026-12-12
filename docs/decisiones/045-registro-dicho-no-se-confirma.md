# 045 · Si Hola no tiene el registro, Alma nunca le confirma al huésped que está listo
**Estado:** vigente
**Fecha:** 12-dic-2026 · **Quién decidió:** Juan (ningún texto nuevo a huéspedes sin su sí; el caso va al equipo); el diseño, Claude (técnica)

## Contexto
11-dic-2026: un huésped escribió «ya llené la form». En Hola no había registro: había llenado el formulario viejo de Google
que todavía trae la plantilla de check-in de Hospitable de esa propiedad. Alma respondió sola «qué bueno que ya lo tienes
listo. El equipo recibe el registro y con eso el edificio queda notificado…». Al día siguiente recepción no lo dejó pasar.

## Decisión
Con FORM_STATUS=pendiente (Hola no tiene el registro):
- si el huésped afirma que ya lo llenó, Alma no le manda nada: el caso queda AMARILLO y va al equipo como decisión, con la
  nota «Dice que ya llenó el registro, pero en Hola no aparece…»;
- si el borrador del redactor confirma el registro, no sale: va igual al equipo.
Antes de frenar se vuelve a leer Hola sin la copia de 5 min: si el huésped lo acaba de enviar, Alma sigue como siempre.
ROJO (no puede entrar) sigue por su camino de siempre.

## Por qué
El huésped no distingue un formulario del otro y el modelo le cree. Confirmarlo deja al edificio sin aviso y al huésped
en la puerta. Lo que el equipo le diga (pedirle que lo llene en hola.spacioam.com) es un texto nuevo para un huésped: lo
decide el equipo, no Alma.

## Lo que no se toca
- No cambies la salida al equipo por una respuesta automática al huésped (ni «llénalo en Hola» fijo) sin el sí de Juan.
- No quites la lectura nueva de Hola: sin ella, un registro recién enviado se frenaría por la copia de 5 min.
- No saques la revisión del borrador: el prompt solo no alcanzó (el redactor ya sabía que el registro estaba pendiente).

## Dónde vive
- `apps-script/registrodicho.js`
- `apps-script/Código.js` (procesarTurno_)
