# 013 · Lo que Alma envía por orden de Juan sale a los 2 minutos: la ventana para deshacer
**Estado:** vigente
**Fecha:** 6-dic-2026 · **Quién decidió:** Juan

## Contexto
Desde la Decisión 012 un mensaje que Juan ordena sale sin pedirle otro sí. Eso quita fricción, pero deja a Juan sin forma
de echarse atrás si se equivocó de persona, de texto o cambió de idea un segundo después. Juan (6-dic-2026): «poner algún
tiempo de espera antes de enviar en caso el usuario quiera revertir el envío. Quizás 2 o 3 min».

## Decisión
- Lo que Alma envía **por orden de Juan** (huésped por la plataforma o WhatsApp, equipo, socios, contactos personales y
  correos) espera **2 minutos** (`ENVIO_ESPERA_MIN_`) antes de salir. Alma dice «Sale en 2 minutos; si cambias de idea,
  dime "no lo mandes"», nunca «enviado» mientras espera.
- En esos 2 minutos Juan lo deshace diciendo o escribiendo «no lo mandes», «espera» o «cancela» (chat, Modo calle,
  WhatsApp o la llamada) o con el botón «No lo mandes» del chat. El texto queda como borrador para editarlo.
- Si Juan pide de forma explícita que salga ya («mándalo ya mismo», «sin esperar», «es urgente»), sale en el momento. Lo
  decide el razonamiento del entregable (criterio 4, «prisa», campo `ya`), no una lista. El botón «Mándalo ya» también.
- Al salir no se anuncia nada; si falla, el aviso llega a su chat y a Pendientes y el texto vuelve a ser borrador.
- Mientras espera, «¿ya salió?» se contesta «todavía no, sale en X min» (la verdad de envíos lo cuenta «en camino»).

## Por qué
Gmail y los bancos hacen lo mismo: una ventana corta para deshacer cuesta poco (el huésped recibe el mensaje 2 minutos
después) y evita el error que no tiene arreglo, el mensaje equivocado que ya llegó. 2 minutos y no 3: el huésped espera
menos y alcanza para darse cuenta.

## Lo que no se toca
- No esperan las respuestas automáticas a huéspedes (contención), los envíos de los agentes sin orden de Juan, los
  programados, el «envío con deshacer» de las decisiones (tiene el suyo de 1 minuto) ni los de la familia.
- El freno de duplicado, el envío al colgar y la guardia de envíos siguen igual; lo deshecho se olvida en el freno de
  duplicado para que pueda pedirse otra vez.
- Sale exactamente lo que Juan aprobó (los mismos argumentos guardados), una sola vez.
- Propiedad `ENVIO_ESPERA = 0` la apaga: todo sale en el momento, como antes.

## Dónde vive
- `apps-script/envioespera.js` (la ventana: retener, guardar, salir, deshacer, la nota del turno, el atajo y el cierre)
- `apps-script/agente.js` (agEjecutar_ envuelve las herramientas que envían; la herramienta envio_en_espera)
- `apps-script/entregable.js` (criterio 4, prisa)
- `apps-script/envioverdad.js`, `apps-script/turnovivo.js`, `apps-script/prometer.js` («en camino», no «salió»)
- Check: `.github/envio-espera.js`
