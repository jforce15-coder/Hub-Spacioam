# 012 · Un mensaje sale con la orden de Juan: se decide por el entregable, no por palabras de sí
**Estado:** vigente
**Fecha:** 6-dic-2026 · **Quién decidió:** Juan

## Contexto
El 6-dic Juan pidió en dos llamadas un mensaje a una huésped. En la primera dictó «hay que explicarle a ella…» y la voz
preguntó «¿Quieres que lo envíe ahora?» antes de pasarlo; el juez vio una pregunta sin contestar y lo dejó como borrador.
En la segunda dijo todo de corrido y terminó en «mándalo tú» (ya arreglado en #1388). Es la segunda corrección del mismo
tipo (la primera, 2-dic, «LA ORDEN SIGUE VIVA»). Juan: «cualquier palabra vale: claro, sí, está bien… Pero si yo le digo
"envía un mensaje" ya le estoy dando la instrucción: no me tiene que preguntar ni mandar el borrador. Distinto si le digo
"prepárame un borrador" o "un texto": ahí el entregable es el texto. Tenemos que entender cuál es el entregable.»

## Decisión
- La guardia de envíos decide por el **entregable** del pedido: envío, redacción (texto), consulta o costoso.
- Primero las reglas, puras y probadas (envioTurnoConfirma_). Si no deciden, el modelo rápido lee lo que dijo Juan y el
  pedido (entregableModelo_). El modelo solo puede abrir lo que las reglas dejaron sin decidir: nunca deja salir una
  pregunta de estado, un «no / espera / cambia» ni un pedido de texto. Si el modelo falla, no sale (falla cerrado).
- La orden sigue viva en la llamada: si Juan dio la orden y la voz igual preguntó «¿Lo envío?», sale sin pedirla dos
  veces. Un «sí» suelto no sigue vivo así. Al colgar, el «me encargo» usa la orden más reciente que nada frenó después.
- «Sin borrador», «no quiero ni ver el borrador» no es pedir el texto (envioPideVer_).
- Necesitan el sí aparte solo el dinero aplicado en la plataforma, lo que gasta créditos y lo irreversible que no es un
  mensaje; esas herramientas tienen su propia confirmación. Un mensaje que cuenta algo de dinero sale con la orden.
- La propiedad ENTREGABLE_MODELO cambia el modelo; «0» lo apaga (solo reglas).

## Por qué
Juan ya confía en cómo redacta Alma: pedirle un segundo sí a un mensaje que él ordenó es fricción, y dejarlo como borrador
hace que el huésped espere (el 6-dic esperó más de una hora). Las reglas solas no alcanzan para todas las formas de decir
lo mismo; el modelo entiende el significado, pero sin poder abrir lo que las reglas ya frenan, para que el incidente del
25-nov (una pregunta de estado que envió un borrador viejo) no vuelva.

## Lo que no se toca
- Una pregunta de estado nunca envía, aunque el modelo diga otra cosa.
- El modelo no reemplaza a las reglas: solo decide lo que ellas dejan en «no es un sí ni una orden de enviar».
- Sin transcripción o con el modelo caído, no sale nada (falla cerrado).
- Un «sí» corto no sobrevive a una pregunta nueva de la voz: solo la orden.

## Dónde vive
- `apps-script/entregable.js` (entregableDe_, envioJuzgar_, entregableModelo_)
- `apps-script/envioconfirma.js` (la orden sigue viva en la llamada, envioLlamadaOrdenViva_)
- `apps-script/enviodirecto.js` (envioPideVer_, ENVIO_SIN_BORRADOR_RE_)
- `apps-script/guardia.js` (el «me encargo» al colgar)
