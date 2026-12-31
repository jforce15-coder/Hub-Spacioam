# 054 · El resultado de un encargo de la misma llamada se dice dentro de ella
**Estado:** vigente
**Fecha:** 13-dic-2026 · **Quién decidió:** Claude (técnica), en un pedido de Juan (guardia, parte 6)

## Contexto
Guardia del 13-dic-2026 (llamada de las 22:27 UTC del 12-dic): la secretaria contestó «TARDA MÁS DE LO NORMAL», Juan dijo
«me quedo esperando» y a cada silencio de ElevenLabs («...», cada 11 s) Alma dijo «Sigo en eso, ya casi tengo la respuesta
completa». El resultado nunca entró a la llamada: en una llamada normal (no conferencia ni calle) la app no dice avisos, y el
rescate de la secretaria cortada solo corría en conferencia. Juan esperó 150 s y colgó.

## Decisión
Mientras la llamada espera un encargo (**encargo en espera**: TARDA MÁS DE LO NORMAL, ya_pedido, estado de segundo plano o
secretaria cortada), el Hub lo marca (`vozsigue_<conv>`, 15 min), Alma calla en los silencios y su resultado se dice dentro
de la llamada aunque no sea conferencia. El resultado cortado por voz se rescata en cualquier llamada de un administrador
desde la app.

## Por qué
La regla de Juan del 25-nov («avisos hablados solo en calle o conferencia») es para avisos nuevos que interrumpen. La
respuesta que Juan está esperando en la misma llamada no interrumpe: es lo que pidió. Sin esto, prometer «te lo digo en
cuanto esté» era falso.

## Lo que no se toca
- Solo los **resultados** pasan por la excepción; los demás avisos siguen la regla del 25-nov (la app filtra).
- No se tocan turn_timeout, end_call, el modelo ni la voz del agente: el silencio se maneja con la regla en la respuesta
  de la secretaria y con el filtro de la app.
- 13-dic-2026 (#1660): con un encargo en espera, una frase corta y ambigua («estoy bien») no cuenta como despedida:
  Alma pregunta «¿Cuelgo o esperas el resultado?». Es una regla de VOZ_ESPERA_REGLA_; la herramienta end_call no cambia.

- 31-dic-2026 (#2452): Juan reclamó el silencio («ya no me dijiste nada») y Alma dijo un resultado que nunca le llegó.
  VOZ_ESPERA_REGLA_ y la nota de la app dicen ahora «todavía no llega»: el resultado solo vale con un AVISO DE LA APP. Si la
  llamada colgó esperando el encargo, su resumen lleva una advertencia fija (vozResumenConEncargo_, vozSigueHubo_). Lo cuida
  `.github/encargo-sin-inventar.js`.

## Dónde vive
- `apps-script/seccortada.js` (vozSigueMarcar_, vozSigueApi_, rescate en cualquier llamada)
- `apps-script/voz.js` (VOZ_ESPERA_REGLA_ y la marca en vozSecretaria_)
- `apps-script/vozficha.js` (ya_pedido marca y promete el aviso en la llamada)
- `apps-script/segundoplano.js` (spSalida_: conf si la llamada lo espera)
- `apps-script/agente.js` (AGENTE_CONV_ viaja con el pedido)

## Ajuste 13-dic-2026 (ronda de las 21:45 UTC)
Con el encargo en espera, la app ya no cuelga la llamada por tope ni por silencio (Modo calle, conferencia) hasta 5 min
(`EncargoEsperaReglas.sostiene` en alma-app). Pasado eso vuelve la regla normal y el resultado llega como aviso.
Motivo: dos llamadas del 13-dic se cerraron por tope de 2 a 4 min antes de que llegara el resultado.
PR de la app: https://github.com/jforce15-coder/alma-app/pull/326
