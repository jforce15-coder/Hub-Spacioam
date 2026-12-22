# 144 · El aviso del inicio va dentro de la Tarjeta de la hora
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**Nota (22-dic-2026):** donde dice «Navegador» en la Barra de arriba, ahora es Notas (Decisión 148).

## Contexto
Juan, 18-dic-2026, con la captura del iPhone en la app (el aviso «toca para decidir» encima de la Barra de arriba):

> «Notificaciones así como esta, en donde se ve que la notificación está encima de la barra superior, vamos a cambiar el
> comportamiento. Lo que vamos a hacer es que el botón de archivo, settings y browser se quedan fijos, y toda la parte de
> la hora, el día y todo que está en el centro, cuando entra una notificación, eso se va a cambiar y ahí se va a desplegar
> la notificación que está saliendo, y después se quita con animación y vuelve a la versión anterior, la de la fecha y la
> hora.»

Causa: el aviso que sale solo (la forma B, Decisión 103) colgaba de la isla (Decisión 092 y 107), en `position: fixed`
encima de todo. En el inicio, debajo de la isla está la Barra de arriba: el aviso tapaba la hora, la Carpeta y el
Navegador, y la roca viajaba a su hueco.

## Decisión
- Una página con lugar para el aviso lo marca con `data-sa-aviso-lugar="<id del vidrio>"`. En el inicio es `#aviso-hora`,
  el centro de la Barra de arriba (el mismo lugar que la hora y el saludo).
- `lugarAviso()` (js/sa-destino.js) es la única puerta: si el lugar se ve y su vidrio también, el aviso nace como **hijo**
  de ese lugar. No puede pintarse fuera de él ni tapar Carpeta, Navegador o Ajustes, y se mueve con la barra (Decisión 040).
- Mientras está, lo marcado con `data-sa-aviso-cede` (la hora y el saludo) se funde y no se toca, ni sus partes
  (`html.sad-en-hora`). El aviso baja un poco desde la isla con un fundido (curva `--ease`, sin rebote: contenido que entra
  solo, ds/movimiento.md); al irse sube hacia la isla y la hora entra a la vez (se cruzan). Con «reducir movimiento», un
  fundido de 150 ms.
- Ahí no lleva el hueco de Alma: la roca se queda donde está y nada le pasa por encima. Un punto coral late dos veces.
- No se estira: su ancho tope es 420 px por la escala del inicio, centrado en el eje de la hora. Si el lugar es angosto
  (menos de 180 px, como el iPhone chico) o el título no cabe, deja «toca para decidir» (ya lo dicen la flecha y el
  aria-label) y el título usa dos renglones.
- **Una sola regla para el lugar** (revisarLugar): cuando cambia si hay lugar (la barra vuelve o se aparta, se gira la
  pantalla), el aviso se muda a la hora o a la isla. Nunca queda encima de la barra ni escondido con ella. La barra que
  vuelve cuenta desde que empieza su fundido.
- Tocarlo hace lo mismo que antes (abre la decisión, la forma A); deslizar hacia arriba lo recoge; se va solo a los
  `BANNER_S` segundos. Uno a la vez: lo nuevo suma al número de la isla.
- Sin lugar (otras páginas) o con la barra apartada (`html.san-ocupada`, una hoja, el Tablero), cuelga de la isla como antes.

## Por qué
Primer escalón de la pirámide: que el error no se pueda escribir. El aviso del inicio es hijo del lugar del aviso, así que
no hay camino del código que lo pinte encima de los botones redondos; y la hora cede por una sola clase que pone y quita
el mismo banner.

## Lo que no se toca
- La forma A (la isla que crece, Decisión 092/107) y la C (el número de la isla).
- El dibujo de Alma y de Los 4; la física de la apertura (`capaVuelo`).

## Dónde vive
- `js/sa-destino.js`: lugarAviso, montar, revisarLugar, salir, banner, recogerBanner y su estilo (la clase en-hora).
- `alma/inicio.html`: el lugar aviso-hora y data-sa-aviso-cede en el saludo y en tb-hora.
- `.github/notif-ajustes.js` (bloque 15) y `.github/aviso-en-la-hora-navegador.js` (en `.github/workflows/bots-prueba.yml`).

## Cómo se revisó
Consejo de expertos en dos rondas (Marta, Raúl, Mateo, Bruno y Tomás; Mateo en la segunda); el ALTO y los MEDIO quedaron arreglados antes de unir.
