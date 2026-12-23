# 170 · Las conversaciones se hablan entre sí: el dato que llega después se suma al pedido en proceso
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
- Con algo en proceso, una frase que no es pregunta no la contestan los atajos ni el modelo rápido.

## Por qué
La caché ya tenía todo: leerla no alarga la ficha. Otra IA para clasificar costaría segundos en cada llamada, y el modelo que
contesta ya tiene la conversación entera. La regla va siempre en la ficha porque la app la pide hasta 9 minutos antes.

## Lo que no se toca
- Cada quien ve y suma solo a sus pedidos (por correo).
- Un complemento nunca da el sí de un envío; un «no» o un «espera» sí lo quita.
- Solo se dice «lo sumé» si quedó guardado.
- No se agrega otra llamada a la IA para decidir si es complemento.

## Dónde vive
- `apps-script/complementos.js`: la lista, la regla y el buzón.
- `apps-script/agente.js`: el turno, la herramienta y el bucle.
- `apps-script/segundoplano.js`: la salida y el pedido repetido.
- `apps-script/voz.js`: la ficha de la llamada.
- `apps-script/vozfluida.js`: la voz rápida pasa a la secretaria.

## Cómo se revisa
`.github/complementos.js`
