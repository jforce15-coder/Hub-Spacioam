# 176 · Las conversaciones se hablan entre sí: el dato que llega después se suma al pedido en proceso
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (la idea), Claude (cómo)

## Contexto
Juan pidió una búsqueda en una llamada; en la segunda quiso dar el número del apartamento que ya había averiguado y Alma no
sabía de qué hablaba: tuvo que pedirlo de nuevo. El trabajo por detrás solo lo conocía el anillo del inicio (orbita.js). Ni
la ficha de la llamada ni el turno del chat lo traían, no había cómo sumarle nada, y el mismo pedido repetido con el número
contaba como «ya estoy en eso» y el número se tiraba.

## Decisión
- Cada turno, y la ficha de la llamada, traen sus últimos 5 pedidos por detrás (en proceso o terminados), de la caché.
- El mismo modelo que contesta decide si lo que oye es un complemento o un pedido nuevo; si duda, pregunta en una frase.
- `sumar_a_pedido` deja el dato en un buzón. El trabajo lo mira antes de cada vuelta y antes de cerrar.
- Lo que nadie recogió vuelve como pedido, con el anterior a la vista. Nada sale del buzón hasta que el trabajo termina.
- El mismo pedido repetido con algo nuevo, en cifras, en letras o en palabras, se suma. Ante la duda se suma: nunca se tira.
- Con algo en proceso, solo lo que parece un dato o un ajuste sale del camino rápido. «Dime las llegadas» sigue por él.
- `sumar_a_pedido` va en la lista solo si hay algo en proceso. Si el mensaje era solo el dato, cierra con una frase fija.
- **Entra un dato, se va el sí.** Un trabajo que recibe un complemento, diga lo que diga, sigue y lo usa, pero lo que le
  escriba a alguien o cambie algo se pregunta. Es la barrera del turno tardío (`ENVIO_TARDE_`, envioconfirma.js) con otro motivo.
- Si el dato llega mientras la IA piensa, frena también la herramienta de esa misma vuelta. Si el buzón no se puede leer, se frena.
- Solo se suma lo que Juan dijo en ese turno, con él delante. Un correo, una nota, una opción armada o un trabajo por detrás no.
- Si el trabajo falla, el dato queda en su pedido y no se repite solo. Si se cortó después de hacer algo, se le avisa.
- Si el número del dueño lleva a otra persona, no se encola: se le avisa al dueño.

## Por qué
La caché ya tenía todo: leerla no alarga la ficha. Otra IA para clasificar costaría segundos en cada llamada, y el modelo que
contesta ya tiene la conversación entera. La regla va siempre en la ficha porque la app la pide hasta 9 minutos antes.
Una lista de palabras de freno dejaba salir «es para Pilar» o «cámbiale la hora» con la orden de antes: el sí de Juan era para
otro texto.

## Lo que no se toca
- Cada quien ve y suma solo a sus pedidos (por correo).
- Un complemento nunca da ni conserva el sí. No se vuelve a una lista de palabras («no», «espera», «detén») para decidirlo.
- Solo se dice «lo sumé» si quedó guardado.
- No se agrega otra llamada a la IA para decidir si es complemento.

## Dónde vive
- `apps-script/complementos.js`: la lista, la regla y el buzón.
- `apps-script/agente.js`: el turno, la herramienta y el bucle.
- `apps-script/segundoplano.js`: la salida y el pedido repetido.
- `apps-script/voz.js`: la ficha de la llamada y, antes de encolar, la mirada a lo que ya sigue.
- `apps-script/envioconfirma.js`: la barrera que quita el sí.
- `apps-script/vozfluida.js`: la voz rápida pasa a la secretaria.

## Cómo se revisa
`.github/complementos.js`
