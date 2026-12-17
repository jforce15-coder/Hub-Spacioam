# Proyectos: tarjetas inteligentes

**Pedido (Juan, 15-dic-2026):** «es malísima, poco intuitiva, no me dice nada, me pregunta así cuando no tiene nada que ver,
un sí no responde a la pregunta, no es inteligente… tienen que haber datos, estadísticas, filtros, quitar los que ya se
hicieron».

## Hechos (registro, 15-dic-2026; solo cuentas)
- 300 filas leídas (la hoja lee las últimas 300): 239 abiertas · 112 por probar · 71 en trabajo · 46 listo · 7 en pausa.
- Las 13 que «esperan tu decisión» eran TODAS «listo»: 11 solo esperaban su prueba («Probarlo (n pasos)») y 2 no traían
  pregunta clara (una pedía 3 cosas distintas). Ninguna traía pregunta con opciones.
- 30 «listo» de sesiones no esperaban a nadie y seguían contando como abiertas.
- Nada lleva más de 14 días quieto (la más vieja abierta tiene 10 días).

## Causas
1. «listo» no era terminado (REG_FIN_ = unido, cerrado): un «listo» con quien_espera Juan contaba como decisión.
2. Los proyectos de una sesión no podían guardar una pregunta con opciones: la página siempre ponía «Sí» y «Responder».
3. La negativa de #1063 («probar» suelto) solo miraba el que_falta del mismo pedido: cambiar el estado a «listo» después la
   saltaba.

## Solución (construido)
- Tipo de cada tarjeta (regTipo_): decidir · revisar · desbloquear · probar · informativo · en marcha · hecho; botones por tipo.
- proyecto_upsert acepta pregunta + opciones + recomendada (o preguntas), pasos + url, revisar, que_pasa, si_no; se niega a
  «espera a Juan» sin nada de eso y a «listo» que espera a Juan.
- Estado «archivado» con motivo; robot proyectos_limpiar (ensayo primero; solo archiva «listo» que no espera a nadie).
- Página: datos arriba, filtros (tipo, proyecto, quién, fecha), lo hecho fuera.

## Historias
1. Como administrador, veo cuántas cosas tengo por decidir, probar, desbloquear y revisar, y cuántas se cerraron esta semana.
2. Como administrador, contesto una pregunta tocando su opción (la recomendada marcada), nunca un «Sí» suelto.
3. Como administrador, pruebo con «Probar ahora» o marco «Ya lo probé»; desbloqueo con «Ver los pasos» y «Ya lo hice».
4. Como administrador, no veo lo que ya se hizo salvo que lo pida.

## Diseño (Juan eligió A · Bandeja por urgencia, 16-dic-2026)
- Lo que te espera y las pruebas en una bandeja, lo más viejo primero: «Lo próximo» en grande con sus botones y el resto
  «En fila», un renglón cada uno; su botón lo sube a «Lo próximo». Lo que no te espera sigue plegado abajo.
- «Para ti» (#1782, Pendientes) no lo cumplía: junta solo decisiones y pruebas de elegir, en tarjetas grandes; no cambia la
  página de Proyectos ni trae las pruebas de producto ni lo bloqueado.
