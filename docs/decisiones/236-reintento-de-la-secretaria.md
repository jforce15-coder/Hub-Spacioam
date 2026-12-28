# 236 · La secretaria de la voz se reintenta una vez, solo antes de escribir nada y sin frase nueva
**Estado:** vigente
**Fecha:** 28-dic-2026 · **Quién decidió:** Juan (qué: reintentar la secretaria tras un error, mandarle menos contexto y avisar si falla más del 30 %,
sin cambiar lo que oye o ve) · Claude (cuándo se reintenta, los límites y que no haya frase nueva)

## Contexto
La semana del 21 al 27-dic la secretaria falló 2 de 3 veces en conferencia; la anterior, 4 de 32. El reporte no decía de qué tipo era cada error.
El pedido (#2316) proponía un reintento inmediato, luego una frase de relleno («Dame un momento…») y un tercer intento a los 2 s.

## Decisión
- **Un reintento, al instante, solo si nada quedó escrito.** `vozSecretaria_` marca `VOZ_SEC_ESCRIBIO_` antes de su primera escritura (chat, cola,
  Los 4, familia). Si se cae antes, por algo pasajero (tiempo, cuota, red, servicio) y con menos de 5 s desde que llegó el pedido, se repite una vez.
- **Sin frase nueva.** Si el segundo intento falla, sigue lo de siempre: segundo plano, que lo corre otra vez a los ~45 s y avisa. Ese es el tercer intento.
- **Cada intento queda aparte** en `voz_traza` (`secretaria_intento`), solo con el tipo de error; el reporte semanal cuenta los errores por tipo.
- **En una llamada van 12 mensajes de hasta 800 caracteres** al modelo (antes 24 y 2000). El pedido del turno y lo ya hecho van completos.
- **Aviso a Juan** (Centro de mando, atención) si en una hora hubo 3 usos o más y más del 30 % de error; uno cada 6 h, sin números largos ni correos.

## Por qué
Repetir después de escribir duplicaría el mensaje en el chat o, peor, un envío a un huésped. Una frase nueva cambia lo que Juan oye, y eso pide su sí
(playbooks/mejora-llamadas.md). Un error del código se repetiría igual: no se reintenta.

## Lo que no se toca
- No mover `VOZ_SEC_ESCRIBIO_ = true` más abajo en `vozSecretaria_` ni reintentar con la marca prendida.
- No sumar una frase de relleno al reintento sin el sí de Juan.
- No subir los límites de la conversación en llamada sin medir `hist_c` en `voz_traza` antes y después.

## Dónde vive
- `apps-script/vozreintento.js`
- `apps-script/voz.js`
- `apps-script/agente.js`
- `.github/voz-reintento.js`
