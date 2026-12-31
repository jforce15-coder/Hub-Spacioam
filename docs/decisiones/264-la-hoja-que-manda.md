# 264 · La hoja que manda: un personaje tiene una sola hoja aprobada, fuera de la escena
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (la forma: A · Pasos, y que la hoja mande sobre los stills y el video) · Claude (técnica: dónde vive y cómo se sabe que cambió)

## Contexto
Cada escena guardaba su propia copia del personaje: el mismo podía verse distinto en dos escenas y no había un momento de «así se
queda». Los stills y el video que siguen (specs/2026-12-31-creador-hojas-animacion) necesitan una sola verdad de cómo es.

## Decisión
- La hoja tiene cuatro partes, a lápiz y sin costo: Datos, Giro (6 vistas), Caras (12) y Acciones (8); en Datos, además, cada atuendo dibujado. La dibuja solo `js/creador-lapiz.js`.
- «Así se queda» la aprueba. Queda en `hojas.json`, en la carpeta privada del Modo creador, con su versión. La escena guarda la
  referencia (`ref: true`) y al abrirla el personaje sale de su hoja.
- **Aprobada** quiere decir que lo que se ve es igual a lo aprobado: se compara su firma (`firmaHoja`). Un cambio la deja en
  «Cambió», y ese borrador vive en la escena hasta aprobarlo; ahí sube la versión de la misma hoja.
- Del storyboard al movie still se pasa con la hoja aprobada de quienes salen. No se pide en un Video de artista (el artista es la
  persona) ni a una escena que ya iba adelante.
- Cada still guarda con qué versión de cada hoja se hizo y la firma de su panel (`estadoStill`): se rehacen solo los que cambiaron o
  llevan la hoja anterior de alguien que sale en ellos. Los segundos y las notas no lo vuelven viejo.
- Claude puede cambiar un personaje cuando se lo piden, pero nunca aprobarlo ni decir que un still está hecho: lo que mande de eso se ignora.
- Si `hojas.json` no se puede leer, no se guarda encima y se dice.

## Por qué
- **Una copia en cada escena:** es lo que había; dos copias terminan distintas.
- **Aprobar solo al generar el still:** se gastaría antes de haber dicho «así es».

## Lo que no se toca
- La limpieza de `normPersonaje` (lápiz) y la de `creadorHojaLimpia_` (Hub) dan lo mismo: si una cambia y la otra no, una hoja recién
  aprobada aparecería como «Cambió».
- Un dato nuevo en el personaje cambia la firma de las hojas ya aprobadas: se agrega con su valor vacío fuera de la firma.

## El still con la hoja (T2, 31-dic-2026)
- Un still solo se hace con la última versión aprobada de la hoja de cada personaje que sale (la de `hojas.json`, no la que diga la página).
- Sus referencias son las láminas a lápiz de esa versión (giro, caras y acciones; entre todos, como mucho 4). Se guardan la primera vez
  como `lamina-<hoja>-v<n>-<parte>.jpg` y desde ahí mandan las guardadas.
- El toque en «Hacer este still · US$…» es el sí. El Hub vuelve a calcular el precio y se niega si no es el del botón o si pasa el tope
  del mes del Modo creador (`CREADOR_TOPE_MES`, de fábrica US$10; solo lo cambia Juan). Dos toques con el mismo pedido cobran una vez.
- El still guarda con qué versión de cada hoja y de la ficha se hizo: si después cambian, dice «Lleva la hoja anterior» o «Cambió».
- La imagen se ve por su escena y su panel, y solo si el archivo está en la carpeta del generador: nunca un id que mande la página.

## Dónde vive
- `js/creador-lapiz.js` (la hoja, la firma y el paso al movie still) · `apps-script/creador.js` (dónde se guarda) · `alma/creador.html`
- `.github/creador-corrido.js` revisa qué stills se rehacen; `.github/creador-still.js`, el still con la hoja.
- `.github/creador-hoja.js` corre el lápiz y las funciones del Hub con un Drive de mentira.
