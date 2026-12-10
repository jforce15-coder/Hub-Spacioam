# 027 · Cuando la secretaria tarda, Alma no cuelga: lo trabaja por detrás y pregunta «¿algo más?»
**Estado:** vigente
**Fecha:** 10-dic-2026 · **Quién decidió:** Claude (rutina «ejecuta y entrega», pedido pc1796917646735); Juan puede revertirla

## Contexto
Guardia del 10-dic-2026: en conv_5301m9g85pp1f26bmg0d402cn3s4 (15:11 UTC, 40 s) y conv_1101m9g1y7fyfq3sbnz1pf9j7x6f
(13:23 UTC) la secretaria tardó más de 11.5 s («TARDA MÁS DE LO NORMAL») y Alma se despidió y colgó con end_call tras una
sola pregunta, sin que Juan se despidiera; en la de 13:23 Juan estaba empezando a hablar. Lo mandaba el prompt: «sin
CONVERSACIÓN CONTINUA, despídete y cuelga con end_call». En conv_4401m9g7e814eh7snh378pg88enb lo hizo bien: dijo que lo
trabajaba por detrás y siguió.

## Decisión
- Con «TARDA MÁS DE LO NORMAL» (o un segundo plano), Alma dice en una frase que lo trabaja por detrás y pregunta «¿algo
  más?». No cuelga por eso en ningún modo; cuelga solo con la DESPEDIDA ÚNICA (cuando la persona se despide o dice que es todo).
- Si ya había dicho «listo» o «quedó» antes de tiempo, lo corrige primero («Me adelanté: …»).

## Por qué
Colgar mientras Juan empieza a hablar corta lo que iba a pedir y lo obliga a volver a llamar. Seguir en la llamada no cuesta
nada: el pedido ya va por detrás y el aviso llega igual.

## Consecuencia
Si la persona de verdad se fue, la llamada se cierra por SILENCIO LARGO como siempre.

## Lo que no se toca
- No vuelvas a poner «despídete y cuelga con end_call» por tardar (lo revisa `.github/notif-ajustes.js`).

## Dónde vive
- `apps-script/voz.js` (viñeta «SEGUNDO PLANO», el resultado «TARDA MÁS DE LO NORMAL» y el de segundo plano)
- `.github/notif-ajustes.js`
