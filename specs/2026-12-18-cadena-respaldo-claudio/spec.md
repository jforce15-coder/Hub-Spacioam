# Cadena de respaldo de Claudio

## Problema
Juan cree que Claudio dejó tareas sin hacer porque Google ya no daba espacio, y quiere que Claudio siempre pueda ejecutar:
si no es con Google, local; si no es local, en el teléfono.

## Solución
Una sola función decide dónde corre cada pedido (`claudioDonde_`, Decisión 129): plan (Claude Code) · API (GitHub Actions,
con tope) · GitHub sin Google (cuando el Hub no puede salir) · en espera. Si un nivel se llena o se cae, el pedido pasa al
siguiente sin repetir efectos (una llave de un solo uso por pedido, marca «con Claude» dentro del candado).

## Historias de usuario
1. Como administrador principal, cuando el tope del mes de la API se llena, mis pedidos los sigue haciendo Claude Code con mi plan.
2. Como administrador principal, un plan que Claudio ya armó no se pierde en «No se pudo» por el tope: lo ejecuta la misma rutina.
3. Como administrador principal, cuando Google no deja salir al Hub, mis pedidos los lanza GitHub solo, en 20 min o menos.
4. Como administrador principal, veo en la isla cuando un pedido cambió de camino, y solo me pide algo si ningún camino puede.
5. Como administrador principal, el gasto del mes no se infla con reservas de trabajos que ya terminaron.
6. (Siguiente) Como administrador principal, si la API y el plan están llenos, la IA local en la nube hace lo que puede.
7. (Siguiente) Como administrador principal, si nada en la nube responde, mi teléfono hace lo que se puede hacer ahí.
