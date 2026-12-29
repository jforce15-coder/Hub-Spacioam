# 219 · Lo que Alma le dice a un huésped tiene detrás a una persona
**Estado:** vigente
**Fecha:** 27-dic-2026 · **Quién decidió:** Juan (qué: que no se repitan cuatro fallos vistos con huéspedes) · Claude (técnica: cómo)

## Contexto
Cuatro fallos con huéspedes: salió el análisis interno de Alma en inglés («Wait, I need to reconsider…»); preguntaron dónde estaba la
tarjeta de acceso y salió la dirección del edificio; Alma dijo «el equipo está en eso» y nadie quedó esperando; y una reserva del mismo día
no recibió su PIN automático sin que nadie lo supiera.

## Decisión
- **Pensar en voz alta no sale.** La puerta de todo mensaje a un huésped (`salidaHuesped_`) también conoce a Alma corrigiéndose, releyendo sus
  reglas o contando lo que dijo el huésped, en español, inglés y portugués. El borrador se reescribe una vez; si insiste, no sale, avisa y
  queda una espera. Un WhatsApp suelto a un número (`waEnviarAlguien_`) también se frena si Alma se
  corrige en voz alta; ahí hablar del huésped en tercera persona sí se vale, porque puede ser para el equipo.
- **«La», «lo» y «ahí» se refieren a lo que dijo antes.** El turno termina en nuestra última respuesta; los mensajes de las 2 h anteriores van
  aparte al clasificador y al redactor. Si preguntó por una cosa (tarjeta, llave, control, toallas), la regla de la dirección no aplica, salvo
  que también pida la dirección con su nombre. La que ya tiene no cuenta, y si pregunta «¿dónde es?» o «¿dónde queda?», contesta las dos.
- **Decir que el equipo lo atiende deja una espera.** Lo decide el código, no el modelo: si el texto que salió promete a una persona,
  queda en la red de avisos (`CHICO_ESPERA`, Decisión 172) y a los `ESPERA_ROJO_SEG` avisa «SIN ATENDER». Solo la cierra una persona
  (`contestoPersona_`). Si la promesa ya quedó en ALMA_PROMESAS sin subir, avisa ella (Decisión 050) y no se duplica.
- **Cada promesa tiene su aviso.** Si la primera ya avisó o ya la contestaron, la segunda abre su propia espera. Lo que todavía no salió no se
  aplaza por una promesa.
- **Tras el «sin atender» de un ROJO o de un código, la espera sigue.** Antes ese era el último aviso aunque el huésped volviera a escribir.
- **El PIN que falta se avisa antes de que el huésped lo pida.** `pinFaltaRevisar_` mira cada 5 min a quien llega hoy; si a los 20 min no tiene un
  código vigente, avisa al equipo, y a los 45 min una vez más. Guarda la marca antes de avisar: sin marca, no avisa.
- **El aviso de un texto retenido no lleva códigos ni teléfonos** (`borradorFuera_`).

## Por qué
Una frase amable sin nadie detrás es peor que no contestar: el huésped espera y el equipo cree que Alma lo resolvió.

## Lo que no se toca
- Quién recibe un código y cuándo: `emergenciaEnviar_` sigue siendo la única puerta (Decisión 174).
- Al huésped no le sale ningún mensaje automático nuevo. Los avisos van por las vías que ya existían.
- El filtro que crea la Promesa al huésped (`PROM_RX_`): ampliarlo haría que Alma conteste sola más veces (Gestión de Alma).
- Las promesas de una llamada siguen por su camino (`vozPostCall_`).

## Dónde vive
- `apps-script/salidahuesped.js` (SALIDA_H_PIENSA_), `apps-script/direccion.js` (direccionObjeto_, huespedPrevios_, previosBloque_).
- `apps-script/promesas.js` (promesaEspera_, llamada por log_), `apps-script/agentechico.js` (chicoPrometio_), `apps-script/pinfalta.js`.

## Cómo se cuida
`.github/salida-huesped.js`, `.github/direccion-huesped.js`, `.github/agente-chico.js` (sección 16) y `.github/codigos-acceso.js` (219), con textos y
reservas inventados. Cada fallo tiene su caso, y cae con el código anterior.
