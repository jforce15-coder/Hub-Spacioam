# 126 · Ordenar el teléfono puede quitar los álbumes que Alma armó (y solo esos)
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Ordenar el teléfono tenía una regla vieja: Alma **nunca borra** fotos ni álbumes; solo agrega lo que falta. El
18-dic-2026, con el botón **Crear álbumes** (alma-app #423), Juan pidió poder deshacerlo: que los álbumes que Alma armó
en Fotos se puedan quitar desde la app. Eso cambia la regla vieja en un solo punto, y un agente que lea «nunca borra»
en otro comentario podría quitar el botón o «arreglarlo».

## Decisión
- **Quitar los álbumes de Alma** borra solo lo que Alma armó en Fotos: las carpetas y álbumes que anotó al crearlos, los
  de sus Categorías y las carpetas «Alma · …» con lo de adentro.
- **Nunca una foto.** Las fotos siguen en la fototeca y en los otros álbumes del usuario.
- Pide dos sí: la confirmación de la app y la de iOS. Si iOS dice «No permitir», no se quita nada.
- El resto de Ordenar sigue igual: crear, rehacer y ordenar de noche **solo agregan**; nunca borran fotos ni álbumes.

## Por qué
Crear 14 álbumes de una vez sin poder deshacerlo deja al usuario atrapado si no le gusta cómo quedó. Deshacer solo lo
propio es seguro: lo del usuario no se toca.

## Lo que no se toca
- «Nunca borra» sigue valiendo para todo lo demás de Ordenar (fotos, álbumes del usuario, archivos).
- El único lugar que borra fotos sigue siendo el de las fotos que el usuario elige borrar (va a «Eliminado» 30 días):
  desde el 18-dic-2026, un grupo de Liberar espacio a la vez, con su sí (Decisión 130).

## Dónde vive
- `alma/inicio.html`: el texto del ritmo de Ordenar («Nunca borra», que vale para el orden) con su línea de esta decisión.
- alma-app: Alma/OrdenarFotos.swift (quitarAlbumesDeAlma, con su comentario de esta decisión, y deAlma) y
  Alma/OrdenFotosVista.swift (la confirmación que la llama).
- docs/GLOSARIO.md, entrada **Crear álbumes**.
