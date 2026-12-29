# 211 · La barra real del iPhone: la hora, la señal y la pila son las de iOS, y Los 4 bajan a la barra de arriba
**Estado:** vigente
**Fecha:** 26-dic-2026 (lo pidió Juan el 25-dic-2026) · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**Reemplaza a:** la Decisión 157 (la isla ancha con la señal y la pila adentro).
**Nota (28-dic-2026):** la barra de arriba ya no lleva nuestra hora en la app y la fecha va a la izquierda de Los 4 (Decisión 231).

## Contexto
Con la Decisión 157 la isla del inicio se ensanchaba y pintaba adentro la señal y la pila, porque Los 4 iban en fila a la
derecha de la isla, por donde iOS pone la señal y la batería, y la app escondía la barra de estado. Juan, al verlo en su
iPhone (25-dic-2026): «el indicador de batería y de señal debe ir en la misma ubicación que está nativamente en el iPhone».
Se le preguntó qué hacer con Los 4 (A · Los 4 a la izquierda · B · Barra real del iPhone · C · Todo a la derecha) y eligió
**«Barra real del iPhone»**.

## Decisión
- En el **iPhone de pie** (con Dynamic Island o con muesca), en el inicio, la barra de estado es la de iOS: la hora a la
  izquierda y la señal, el Wi-Fi y la pila a la derecha, en su lugar de siempre. La app ya no la esconde en reposo.
- **Los 4 bajan a la barra de arriba de la página**: su fila va centrada debajo de la isla, a la altura de los botones de
  arriba, con la misma medida (SEMAFORO, Decisión 087) y el mismo toque. El número de la isla (Decisión 198) va después
  de ellos, en su línea.
- **La isla no se ensancha** con la señal y la pila: `aparatoAncho` da null en el iPhone de pie.
- La hora de iOS solo se esconde mientras el **texto de un aviso** llega a ella (o con la isla grande), como antes.
- El iPad, el iPhone acostado, la computadora y el navegador quedan igual: ahí Los 4 siguen al lado de la isla.

Lo técnico que eligió Claude (cambiable, ninguno cambia lo que Juan eligió):
- `barraDeIos(ap)` es la única cuenta de «aquí manda la barra de iOS» (iPhone de pie, con isla de verdad o con muesca).
  La muesca entra porque ahí la fila también pasaba por la señal y la pila.
- La fila debajo sale de `fila(ap)` con `debajo: true`: todo lo demás (el tamaño, el toque que abre el Progreso, el
  número, O Los 4 o el texto) sigue por el mismo camino. `FILA_DEBAJO.centro` (26) es el aire de la barra de arriba del
  inicio (6) más medio botón (40 / 2); `los4-fila.js` revisa que siga igual que `alma/inicio.html`.
- Con Alma escuchando (Decisión 059) la fila no se corre: debajo de la isla nada la toca.

## Por qué
- Juan lo pidió al usarlo: la señal de iOS es la del operador y el Wi-Fi de verdad (la nuestra era solo la calidad de la
  conexión de la app), y cada cosa queda donde el ojo la busca en un iPhone.
- Los 4 del tamaño del semáforo no caben al lado de la isla sin pasar por la señal y la pila: o ellos o la barra de iOS.

## Lo que no se toca
- La medida de Los 4 (SEMAFORO, Decisión 087) y que siempre estén a la vista en el inicio.
- O Los 4 o el texto (Decisión 142).
- El iPad y lo demás sin barra de iOS encima: Los 4 al lado de la isla, como en las Decisiones 077 y 087.

## Dónde vive
- `js/alma-isla-reglas.js`: barraDeIos, FILA_DEBAJO, fila (debajo), filaJunto, numeroEn, horaVisible y aparatoAncho.
- Sus pruebas: `.github/isla-reglas.js` (secciones 11, 12 y 14) y `.github/los4-fila.js`.

## Consecuencias
- La app de Alma sigue mandando la batería y la señal (`AlmaIsla.aparato`) y la página las recibe, pero en el iPhone de pie
  ya no las pinta. Lo que quedó sin uso de la Decisión 157 (aparatoPintar, APARATO, el envío desde alma-app) se retira en un
  cambio aparte, con su prueba.
- «Lo que falta» de la 157 (la hora y la pila propias en las otras pantallas) ya no hace falta: son las de iOS.
