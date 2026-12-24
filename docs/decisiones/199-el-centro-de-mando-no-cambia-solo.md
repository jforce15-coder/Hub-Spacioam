# 199 · El Centro de mando no cambia solo
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: «de un momento a otro el centro de mando cambió… ya no están ordenados») · Claude (técnica)

## Contexto
La hoja tenía dos vistas: la de hoy (Para ti, con sus tres clases) y la de noviembre (una lista sin orden, con las pestañas «Necesita tu
sí» y «Notificaciones»). La vieja quedó como respaldo de una respuesta sin `areas`. El Hub ya nunca contesta así, pero cuando fallaba una
sola vez, `pendAplicar` borraba lo bueno y pintaba la vieja. La persona veía otra pantalla sin haber tocado nada.

## Decisión
Una sola vista. Si el Hub falla, no contesta o contesta sin su forma, se queda lo último que llegó, en su orden, y una línea lo dice con
«Intentar otra vez» (`pendMalAviso`). La vista vieja se borró.

## Por qué
Una falla de un segundo no puede cambiar dónde está cada cosa. Y un respaldo que nadie mira envejece: cuando aparece, parece otra app.

## Lo que no se toca
- No agregues otra vista «por si acaso» a `pendLista`: solo pinta `pendTemas`.
- No borres `AL.pendData` cuando algo falla.

## Dónde vive
- `js/sa-nav.js`
- `.github/pendientes-para-ti.js`
