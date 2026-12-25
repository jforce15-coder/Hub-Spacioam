# 108 · En el iPad, el aviso de la isla va debajo de la hora y nada desenfoca la isla
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**Cambiada en parte por:** la [198](198-los-4-primero.md) (Los 4 primero: una palabra corta y un número).

## Contexto
En el iPad (Centro de mando, 18-dic-2026, con captura) la isla de arriba se veía borrosa: «Alma · 1 decisión» casi no
se leía. Y algunos avisos tapaban la hora y la barra de estado. Juan:

> «En el iPad el Island Bar se mira borroso en la parte de arriba y además cuando hay algunas notificaciones tapan la
> hora y se miran extrañas. Creo que deberían de ir debajo… debajo de esa barra superior en donde está la hora, o debajo
> o encima de esa barra pegado al Island Bar.»

Causa del desenfoque: con la roca encima de una hoja (el Centro de mando), la capa de sa-nav sube a CAPA.z
(2147483620), por encima de la isla (2147482600). El vidrio de la hoja quedaba encima de la isla y la desenfocaba.
Causa de la hora tapada: con un aviso, la isla crecía dentro de la franja de la barra de estado. IPAD.izq (210) suponía
que la hora termina ahí, pero «◀ TestFlight 1:37 AM Fri Dec 18» llega más lejos.

## Decisión
- Plegada, la isla sigue en la franja (Decisión 087). Con un aviso, la forma baja a IPAD.bajo (6) debajo de la barra de
  estado, pegada a la isla, y ahí crece hacia los lados (`forma` en js/alma-isla-reglas.js). Es la misma posición que la
  ventanita del iPhone (Decisión 107): debajo del área segura.
- La isla va por encima de todo lo de la página, también de las hojas con la roca encima: CAPA.los4 = 2147483640.

## Por qué
La barra de estado es de iOS: lo que se pinta ahí compite con la hora. Debajo de ella, el aviso se lee siempre y no
depende de cuánto mida lo que iOS pone a la izquierda. Y la isla es la barra de estado de Alma: nada se pinta encima.

## Lo que no se toca
- La isla plegada y Los 4 en su fila siguen en la franja (Decisión 087).
- En el iPhone nada cambia: el aviso sigue en la Dynamic Island.
- El ancho sigue dejando libres los lados (IPAD.izq y der), donde van el título y los botones de la página.

## Dónde vive
- `js/alma-isla-reglas.js`: forma (rama del iPad), IPAD.bajo y CAPA.los4.
- `.github/isla-reglas.js` (bloques 2 y 10) y `.github/los4-fila.js` (la capa).
