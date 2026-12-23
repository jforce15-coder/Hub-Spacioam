# 175 · Un pedido guardado sin internet sale solo con un sí y se hace una sola vez
**Estado:** vigente
**Fecha:** 23-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan, 23-dic-2026: el cerebro local es para apoyar al usuario cuando no hay señal, con lo básico, y para tomar pedidos; nunca
para mandar mensajes al exterior. Antes la app guardaba 5 pedidos por 30 minutos, los mandaba sola al volver la señal, y
cualquier respuesta del Hub (también «inicia sesión») los borraba. Un pedido podía perderse callado o salir dos veces.

## Decisión
- Cada pedido lleva un id desde que sale la primera vez (`pedido_id`). Si se guarda, conserva el mismo.
- La app no manda nada sola: al volver la señal estable los lee de a 3 y pregunta «¿Los mando?». El sí vale 2 min y solo para los que leyó.
- **Un pedido guardado nunca le manda nada a un tercero** (WhatsApp, huésped, correo, equipo): queda en borrador y Juan lo confirma en
  vivo viendo el texto. Tampoco confirma un borrador ni elige una opción: un «sí» de hace rato no sabía qué había pendiente. La marca
  sigue puesta si el turno pasa a segundo plano. Corre solo lo que mira y lo que queda para él (notas, sus tareas, su agenda sin
  invitados, temporizadores); una herramienta nueva queda frenada de fábrica.
- Tampoco une cambios ni abre un pedido en GitHub al cerrar el turno: dice qué haría y pregunta (el pedido queda en borrador).
- Si Alma se cae a la mitad no cuenta como hecho: sin nada usado la app lo conserva; con algo usado queda en duda.
- Se calcula desde la hora en que lo dijo («en 10 minutos»); si ese momento ya pasó, Alma lo dice.
- El Hub anota el id antes de hacerlo. La segunda vez contesta lo mismo sin hacerlo.
- Si empezó y no se sabe si terminó, no se repite: Alma lo dice y la persona lo revisa.
- La app quita un pedido solo cuando el Hub confirma ese id. Las apps sin id siguen igual.

## Por qué
Repetir de más manda dos veces el mismo mensaje a un huésped; repetir de menos se nota y se pide otra vez. Ante la duda, no se
repite. La conversación en vivo solo usa la caché para no sumar espera; lo guardado usa además el candado y las propiedades (30 días; solo id, estado y hora, y fuera del respaldo).

## Lo que no se toca
- El prompt, los turnos, la voz y las protecciones de ElevenLabs.
- La respuesta rápida (`calleRapida`): solo lee, así que repetirla no hace daño.

## Dónde vive
- `apps-script/pedidounavez.js`: pedidoUnaVez_, que envuelve la acción calle.
- `apps-script/envioconfirma.js`: envioGuardadoTurno_ y guardadoCorre_, el freno de lo guardado.
- `.github/pedido-una-vez.js` y `.github/envio-confirma.js`: las revisiones con dobles.
- alma-app (otro repo): Alma/PedidosGuardados.swift y Alma/PedidosGuardadosReglas.swift
