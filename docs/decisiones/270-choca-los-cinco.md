# 270 · Los 4 celebran chocando los cinco, una vez por entrega de verdad
**Estado:** vigente
**Fecha:** 1-ene-2027 · **Quién decidió:** Juan (qué) · Claude (técnica: cuándo, con quién y la física)

## Contexto
Cuando uno de Los 4 terminaba su encargo se quedaba quieto y nada lo contaba. En la prueba «Equipo Los 4 · cómo entregan» Juan vio tres
gestos (A · Saltito y destello, B · Reverencia, C · Choca los cinco) y eligió **C · Choca los cinco**. Sobre todo lo que se mueve, pidió:
«Every bounce jump and movement should have a chain effect and a recoil. Very subtle but present» y «esas transiciones tienen que ser
seamless».

## Decisión
- **Qué se ve:** el que entrega se agacha, salta hacia su vecino, se tocan en lo alto con un destello de seis gotitas de sus dos colores y
  cada uno rebota a su sitio. Los otros dos lo sienten apenas. Dura 1,25 s; con dos choques, 1,7 s.
- **Cuándo:** una vez por entrega, cuando la lectura nueva del Hub dice «terminado» con el 100 % y la de antes lo tenía con un encargo. El
  tope, lo trabado, lo devuelto, la vuelta a la Base y una entrega con algo pendiente no se celebran.
- **Con quién:** su vecino de la derecha (el último, el de la izquierda), mejor uno despierto, nunca uno trabado o que espera a Juan. Dos
  vecinos que terminan a la vez chocan entre ellos; si son más, dos choques, uno tras otro. Sin vecino libre, salta solo.
- **Si no se ven** (un aviso en la isla, una pantalla encima, la página escondida), la entrega espera y se celebra al volver a verse,
  mientras siga en «terminado».
- **Con «reducir movimiento»**, quieto.

## Por qué
- Celebrar algo que no se entregó sería mentir: la regla es el 100 %, que solo pone una entrega completa.
- Una física calculada (gravedad, choque, resorte y la cadena entre vecinos) da el rebote y el efecto en cadena con la misma cuenta en la
  fila chica de la isla y en la barra grande.
- El movimiento va en `translate` y `scale`, aparte del vuelo y del carácter de cada uno: nada se pisa y nada salta.

## Lo que no se toca
- El dibujo, los colores, el tamaño y el lugar de Los 4 (Decisiones 087 y 200): esto es solo movimiento.
- No lo repitas al abrir la página ni lo uses para otra cosa que una entrega.
- No copies el movimiento: la barra y la isla llaman a la misma pieza.

## Dónde vive
- `js/alma-isla-reglas.js`: CHOCA, entregaron, porChocar, chocaPlan, choca y chocar.
- `js/alma-isla.js`: chocar (la fila junto a la isla o debajo).
- `alma/inicio.html`: barraChocar (donde no hay isla) y el destello (.los4-choca).

## Cómo se cuida
`.github/los4-choca.js`: el motor de verdad dice qué es una entrega y se prueban todas las combinaciones, el choque, el rebote y la cadena.
