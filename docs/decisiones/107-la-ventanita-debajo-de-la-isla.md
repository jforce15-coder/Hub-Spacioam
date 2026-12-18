# 107 · La ventanita y el banner empiezan debajo de la isla y del área segura
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
La Decisión 103 dijo que A (la isla que crece) «sale desde la isla y cubre su lugar», con la cámara en el medio de su
barra de arriba. Se probó solo en Playwright, donde el área segura vale 0. En el iPhone de Juan (18-dic-2026, con
captura) la tarjeta quedó detrás de la Dynamic Island (se tapaba «1 de 2 ›» y el arranque del título) y Alma no se sentó
en su hueco: el hueco caía dentro de la barra de estado y la roca nunca entra ahí (rocaEncaje la deja entera dentro del
área segura, js/sa-nav.js), así que se quedaba más abajo, encima del texto. Juan:

> «Por alguna razón está desajustado. La notificación no baja hasta la posición que tiene que bajar y Alma no se
> posiciona en el lugar donde se tiene que posicionar.»

## Decisión
- `marco` y `marcoBanner` (js/sa-destino.js) ponen la parte de arriba en `max(fondo de la isla, área segura de arriba) + 8`.
  El área segura se lee de verdad (`env(safe-area-inset-top)`, arribaSeguro) en el iPhone y en el iPad.
- Así el hueco de Alma siempre queda donde la roca sí puede ir y el texto nunca queda debajo de ella.
- Cambia una parte de la Decisión 103: A ya no cubre el lugar de la isla; nace de ella (la animación sale desde la isla)
  y se queda justo debajo. El resto de la 103 sigue igual.

## Por qué
La roca de Alma nunca entra a la barra de estado (así no queda cortada ni bajo la hora). Si el hueco de Alma está ahí,
la roca no puede sentarse en él y cae sobre el texto. Y lo que está debajo de la Dynamic Island no se ve. Empezar debajo
de las dos cosas lo arregla en cualquier aparato, sin números a mano por modelo.

## Lo que no se toca
- La roca sigue entera dentro del área segura (rocaEncaje): no se le abre una excepción para la ventanita.
- Las tres formas y cuándo sale cada una (Decisión 103) siguen igual.
- No se usan alturas fijas por modelo: siempre el área segura real.

## Dónde vive
- `js/sa-destino.js`: marco, marcoBanner, colocar, colocarBanner y arribaSeguro.
- `.github/notif-ajustes.js`: bloques 11 y 13.

## Cómo se revisa
.github/notif-ajustes.js, bloque 13: en 390×844 con la Dynamic Island y un área segura de 59, y en el iPad, la tarjeta y
el banner empiezan debajo de los dos y el hueco de Alma queda entero dentro del área segura.
