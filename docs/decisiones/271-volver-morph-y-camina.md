# 271 · La vuelta al inicio: las barras cambian de forma y la roca camina a su casa
**Estado:** vigente
**Fecha:** 1-ene-2027 · **Quién decidió:** Juan (qué: A en el banco «Volver al inicio») · Claude (técnica: cómo)

## Contexto
Con el Inicio vivo (Decisión 138), volver al inicio en la app es un cuadro: la página de encima se desvanece en 220 ms. El
18-dic-2026 Juan eligió B «Quietas, cae» (Decisión 156, reemplazada por esta). El 1-ene-2027 volvió al banco y eligió
**A · «Morph y camina: las barras cambian de forma»**. Y dijo cómo quiere todo movimiento: «Every bounce jump and movement should
have a chain effect and a recoil. Very subtle but present» · «Esas transiciones tienen que ser seamless».

## Decisión
1. **La roca camina.** Sale de donde estaba en la página de encima y va a su casa exacta con su viaje de siempre (`piedraViaje`, la
   Zancada con pasos más cortos: `volver.camina` de `ds/tokens/roca.json`). No cambia de tamaño mientras anda: crece ya en casa.
2. **Las barras cambian de forma.** La de arriba y la de abajo del inicio nacen con el lugar y el tamaño de las de esa página y se vuelven las
   suyas con el resorte calmado del acordeón; lo de adentro entra en cadena. Solo `translate` y `scale`.
3. **En cadena.** Al llegar, la roca empuja las barras 3 px hacia su orilla, y retroceden.
4. **De dónde sale cada cosa.** Cada página de encima anota en el aparato su ruta y sus medidas (roca, cabecera y barra de abajo). Si
   la app manda `detail.de` con esas medidas en px del inicio, eso gana. Sin dato, la roca sale de la esquina donde vive el botón.
5. **Solo cuando la app lo pide** (`detail.cae: true`), como antes: sirve con la app de hoy, sin cambiarla. **Quieta** con Reducir
   movimiento, una escena, la conversación, la isla, una hoja encima o un viaje. Si el aviso llega con la página todavía
   escondida, empieza al volver a verse dentro de `volver.tope_ms`; más tarde, quieta.
6. **Nunca frena**: las barras y la roca se pueden tocar desde el primer cuadro.
7. **Nada se esconde ni tapa a la roca.** Mientras camina va en su capa de encima (`san-vuelta`) y la revisión de hojas (`tapaCheck`) espera:
   cruzar la barra de arriba no es tener una hoja encima, y los botones del inicio siguen a la vista.

## Por qué
Ver la misma roca salir de donde la dejaste y las mismas barras acomodarse dice «es el mismo lugar», sin un corte entre dos
pantallas. Reusar el viaje de la roca y el resorte del acordeón deja una sola física.

## Lo que no se toca
- No se guarda nada más que la ruta y las medidas, y solo en la app: ni la dirección completa, ni textos.
- La roca nunca cambia de tamaño mientras camina («Una roca, un plano»).
- En el arranque la roca sigue sin entrada propia (Decisión 105).
- El fundido de 220 ms de la página de encima sigue igual (`InicioVivoReglas.fundido`).

## Dónde vive
- `js/sa-nav.js`: rocaVuelve, barraMorph, vueltaGuarda y vueltaDe; los números, en ROCA.volver
  (ds/tokens/roca.json, generado con tools/roca-generar.js).
- `alma/inicio.html`: las dos barras llevan data-barra.
- `.github/caida-con-peso.js` (punto 9, en cada PR) y `.github/volver-cae-navegador.js` (con navegador; la corren los bots después de unir).
- alma-app no cambia. Para más precisión puede mandar detail.de desde InicioVivoReglas.jsVolvio.
