# 130 · Alma nunca borra sin permiso: sugiere grupos y el usuario confirma cada uno
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Ordenar el teléfono ya ordenaba en Fotos y en Archivos y sugería qué sobraba, pero la pantalla mostraba las fotos sueltas
con un solo botón para mover todo a Eliminado. Juan aclaró el 18-dic-2026: «Alma no puede borrar sin el permiso del
usuario»; el sistema de orden que el usuario elige se aplica de verdad en los álbumes de Fotos y en Archivos (y se
reorganiza si lo cambia); y para eliminar, «en lugar de mostrar todos los archivos sueltos, deberíamos de dar sugerencias
de opciones de eliminación por categorías, por carpetas o subcarpetas o inclusive… por año». Además: «evitar siempre que
se eliminen fotografías de recuerdos o fotografías que la persona tomó»; buscar capturas, memes, fotos de referencia,
repetidas y de mala calidad.

## Decisión
- **Alma nunca borra sin permiso.** Sugiere **grupos** en **Liberar espacio** (Clase › carpeta › subcarpeta › año: la carpeta
  es la del sistema que el usuario eligió) con cuántas fotos son, cuánto ocupan y una muestra. El usuario confirma **un grupo
  a la vez**; después iOS pregunta la suya. Lo borrado va a «Eliminado» 30 días y Alma lo dice.
- **Nunca entra a un grupo** (protegido por código, dos candados: la única puerta de sugerir y otra vez al armar el grupo y al
  confirmar): favoritas, selfies, fotos con caras o personas, paisajes, arte, fotos bonitas, lo que Vision aún no miró, los
  Live Photos, las fotos que están en un álbum que armó la persona y las que la persona tomó con la cámara. De estas últimas
  solo puede salir una **copia que sobra** (repetida o de ráfaga: la mejor se queda) o una **de mala calidad** (borrosa, sin caras).
- Lo que sí se busca: capturas de más de 30 días, memes y guardadas (de un álbum de app como WhatsApp o Descargas, o con
  texto en la imagen), repetidas y borrosas. Todo se decide en el teléfono; ninguna foto sale de él.
- **Archivos sigue el mismo sistema** que Fotos (por categoría, por año, por año y mes o por tipo en cada año) y lo ya ordenado
  se reorganiza si el usuario lo cambia; Archivos nunca borra (lo que sobra va a «Para revisar · eliminar»).

## Por qué
Un botón para todo pide confiar a ciegas en cientos de fotos; un grupo con su conteo y su muestra se entiende de un vistazo y
se decide en un toque. Proteger en el código (y no en un texto) hace imposible que un recuerdo llegue a la pregunta.

## Lo que no se toca
- Nada mueve fotos a Eliminado salvo `moverAEliminados(grupo:)`, llamado solo desde la confirmación del grupo (hay checks en
  testflight.yml de alma-app: «Probar Ordenar el teléfono» y «Probar Liberar espacio»). Nunca un «Eliminar todo» sin grupo.
- No relajar `protegida(f, motivo)` para «liberar más»: lo que la persona tomó solo sale como copia que sobra o borrosa.
- La Decisión 126 (quitar los álbumes que Alma armó) sigue igual: nunca borra una foto.

## Dónde vive
- `alma/inicio.html`: el texto del ritmo de Ordenar («Lo que sobra… por grupos») con su línea de esta decisión.
- alma-app: Alma/LiberarEspacioReglas.swift (grupos, aBorrar, el segundo candado), Alma/OrdenarReglas.swift
  (protegida(f, motivo), tomadaPorLaPersona, bajaCalidad, carpeta(a, forma:)), Alma/OrdenarFotos.swift (moverAEliminados) y
  Alma/OrdenarVista.swift (Liberar espacio y la confirmación del grupo); pruebas en Pruebas/LiberarEspacio.
- docs/GLOSARIO.md, entrada **Liberar espacio**. Cómo se ve: un mosaico de carpetas, como Fotos › Álbumes (Juan, 31-dic-2026,
  opción C): cada celda es una carpeta con su muestra, su «Eliminar» y el mismo segundo candado.
