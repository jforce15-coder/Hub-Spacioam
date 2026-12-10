# 027 · El Motion Insignia es el único movimiento de menús, selección y paso entre pantallas
**Estado:** vigente
**Fecha:** 10-dic-2026 · **Quién decidió:** Juan («quiero que etiquetemos esa fusión de los diferentes Motion que te di como el
Motion Insignia de Alma, y que toda el app tenga ese Motion: menús, transiciones entre selecciones y entre pantallas»); el
diseño, Claude (técnica)

## Contexto
Juan pidió que la barra del Tablero del teléfono, que solo tenía iconos, muestre el nombre de la opción elegida, que al
deslizar aparezca el nombre del que llega y se esconda el de los que pasaron, y que entre una selección y otra haya un
movimiento «líquido, squishy, morph, jelly». Después le puso nombre: el **Motion Insignia** de Alma, para toda la app y las
web apps.

## Decisión
- El Motion Insignia vive en el sistema de diseño: `SAMov.insignia(barra, activo, opts)` y `SAMov.pantalla(sale, entra, dir)`
  en `ds/movimiento.js`, `.sa-insignia-nom`, `.sa-insignia-entra` y `.sa-insignia-sale` en `ds/movimiento.css`, y los tokens
  `--insignia-*` en `ds/tokens/motion.css`.
- La píldora de la opción elegida se estira como gota hacia la nueva, se adelgaza, llega con un rebote corto (≤ 6 %) y se
  asienta (≤ 520 ms). El nombre aparece creciendo y el que se va se encoge. La pantalla nueva entra de lado con la misma
  gelatina suave.
- Todo menú, pestañas, cambio de selección y paso entre pantallas de cualquier página o web app usa estas piezas.
  `SAMov.pildora` ya llama a `SAMov.insignia`: lo que tenía píldora la hereda sin tocarlo. Nadie hace su propia píldora ni
  su propia transición de pantalla.
- Primero en el Tablero: en el teléfono es la **Gota del Tablero** (la barra con lente: lo del primer lugar dice su nombre,
  al deslizar aparecen los nombres y se esconden los que pasaron; la gota se estira, tiembla y se funde con una gotita), la
  fusión que Juan dio y que nombró Motion Insignia; en el iPad, la píldora baja por el menú de la izquierda con
  `SAMov.insignia`. Las pantallas del Tablero entran con `SAMov.pantalla` en los dos.
- Una pantalla que sale de un botón (el Tablero desde su botón) crece con `SAMov.crece`: la gota se estira hacia donde va,
  llena la pantalla y el contenido asienta con un rebote corto (`.sa-crece-asienta`); al cerrar se encoge de vuelta al botón
  (Juan, 10-dic-2026, #1514).
- En el inicio, el **Menú del inicio** (teléfono: Tablero · Música · Centro de mando) usa `SAMov.insignia` con eje x (Juan, 10-dic-2026).

## Por qué
Un solo movimiento de marca hace que todo se sienta de Alma. Con una sola pieza, cambiarlo es cambiar un archivo.

## Lo que no se toca
- Liviano en iPhone: solo transform, opacity y el ancho; sin blur ni will-change en lo que se mueve.
- Con «reducir movimiento», todo cambia sin animar.
- Es la única excepción de marca a «nunca rebota dos veces» de `ds/movimiento.md`: un solo rebote corto.
- Lo vigila `.github/motion-insignia.js`.

## Dónde vive
- `ds/movimiento.js`
- `ds/movimiento.css`
- `ds/tokens/motion.css`
- `js/alma-tablero.js`
- alma/inicio.html (Menú del inicio)
- `.github/motion-insignia.js`
