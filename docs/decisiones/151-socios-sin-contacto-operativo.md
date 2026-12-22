# 151 · A los socios no se les contacta por lo operativo, salvo que Juan lo pida
**Estado:** vigente
**Fecha:** 18-dic-2026 (construida el 22-dic-2026) · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)
**No cambia:** la 017 (si un socio escribe, siempre se le contesta).

## Contexto
Juan, 18-dic-2026 (por llamada, #1957):

> «Cada vez que hay problemas, cancelaciones, que un huésped no sabe algo, tú nunca tienes que comunicarte con los socios
> ni tienes que sugerir comunicarte con los socios, a menos que yo te lo pida. No debe haber una tarea o una solicitud, ni
> siquiera una solicitud, de comunicarte con ellos. Ellos solo reciben información de parte de nosotros en los reportes y
> en los correos que nosotros les mandamos, que definimos juntos. Nunca hay que contactarlos directamente. Sobre todo con
> temas operativos. Salvo algunas excepciones donde yo te lo pida directamente.»

Antes, Alma y sus agentes (Finanzas revisaba «pendientes con socios») podían proponer escribirle a un socio o crear una
tarea para avisarle, y eso llegaba a «Esperan tu sí».

## Decisión
- **Envíos de Alma:** `socioContactoPermitido_` (apps-script/socios.js) es la única puerta. La llaman, con `agSocioOp_`,
  `escribir_a_equipo`, `programar_mensaje` y `encargar_conversacion` (apps-script/agente.js). Si el destino es socio, sale
  solo si: es el «sí» de Juan a un borrador que ya vio; su pedido pide contactarlo (`socioPideContacto_`: en una misma frase
  «socio», «propietario», «dueño» o su nombre, con un verbo de contacto y sin un «no» pegado), en este turno o en otro de
  los últimos 30 minutos; o el socio escribió primero y su tema sigue abierto (Decisión 017). Sin un turno de Juan (Los 4
  de fondo, una propuesta aprobada) no sale. El apartamento solo no basta: «se canceló la reserva de 101» no es pedirlo.
- **Tareas y notas de Alma:** `crear_tarea` y `guardar_nota` se niegan a una tarea o nota para contactar a un socio, salvo
  que Juan lo pida (`agSocioTarea_`). Una tarea sobre el reporte o el informe del socio sí pasa: es el canal definido.
- **Agentes y Los 4:** `agSocioFuera_` (apps-script/agentes.js, también en apps-script/cuatrolanzar.js) no deja proponer
  mensajes a un socio ni tareas o notas para contactarlo. Lo que ya estaba guardado y cae en la regla no sale en «Esperan
  tu sí», en las esferas ni en la numeración (`agPropVigente_`, una sola regla) y no se aprueba; rechazarlo sí se puede.
  No se toca la hoja: vencen solas. Finanzas ya no revisa «pendientes con socios» para avisarles: eso va en su informe.
- **Prompts:** la misma regla en una línea en las reglas fijas de la secretaria y en el de los agentes; la herramienta se
  niega aunque el prompt falle. El prompt de voz no cambia (está en su tope): la voz pasa todo por la secretaria.
- Los reportes y correos que Juan definió (Mi, reportes de socios) no pasan por estas puertas y siguen igual.

## Por qué
Una regla solo en el prompt se olvida en un mal día del modelo; la herramienta que se niega no (docs/PIRAMIDE.md, escalón 1).
El pedido de Juan en ese turno es la única señal fiable de «yo te lo pido»: el apartamento aparece en todo lo operativo.

## Qué se descartó
- Solo prompt: no alcanza para «ni siquiera una solicitud».
- Descartar en la hoja las propuestas viejas: cambiaría datos; basta con no listarlas ni aprobarlas.
- La línea en el prompt de voz: la voz pasa todo por la secretaria, que ya se niega, y el prompt de voz está en su tope.
  Queda un caso: en voz el turno es el pedido que redacta el modelo; si agrega «avísale al socio» por su cuenta, pasa.

## Lo que no se toca
- Decisión 017: si un socio escribe, siempre se le contesta (su tema abierto deja salir la respuesta).
- Los reportes y correos a socios que Juan definió (Mi, reportes), que no pasan por estas herramientas.
- `socioSoloPrincipal_`: a un socio solo le escribe el administrador principal, igual que antes.

## Dónde vive
- `apps-script/socios.js` (socioContactoPermitido_, socioTemaAbierto_, SOCIO_PEDIDO_RE_), `apps-script/agente.js`
  (agSocioOp_ y la regla fija), `apps-script/agentes.js` (agSocioFuera_, agPropVigente_), `apps-script/equipos.js`, `apps-script/cuatrolanzar.js`.
- Revisión: `.github/socios-no-operativo.js` (paso en estandares.yml).
