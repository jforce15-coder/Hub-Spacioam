# Spec: organigrama-equipo
## Problema
Tu equipo muestra tarjetas sueltas. Juan no ve de un vistazo cuántos agentes trabajan, para qué área y proyecto, quién lo
pidió, cómo va la información entre ellos y Alma, ni qué se quedó parado y por qué.
## Solución
Arriba de Tu equipo, el sistema como el inicio del iPad de noche: Alma (la roca oficial) al centro; Juan (una esfera con su
nombre), cada proyecto, Los 4 y Claudio son planetas de arcilla con su ícono, su nombre y su halo, del tamaño de su trabajo.
Cada tarea es un destello que orbita su planeta: en curso gira, pendiente gira despacio y hueco, atorado se queda quieto o se
frena con su aviso (al tocarlo dice por qué y qué lo destraba), terminado brilla y se suelta. Un pedido sale de Juan, entra en
la órbita de Alma con una curva y ella lo pasa a quien lo hace. Sin líneas. Las tarjetas de hoy quedan debajo.
La composición es tinta (Juan, 12-dic-2026): planetas y lunas como el inicio del iPad de noche; cada tarea es un destello que orbita su proyecto. En el banco quedan dos preguntas: si los planetas giran y cómo se ve un destello atorado.
## Historias de usuario
### H1 · Ver el equipo de un vistazo (P1)
Como administrador principal, puedo ver cuántos agentes hay, cuántos trabajan, cuántos están parados y cuántos descansan.
**Prueba sola:** con datos de ejemplo, las cuatro cuentas suman el total y coinciden con las luces.
### H2 · Ver el movimiento (P1)
Como administrador principal, puedo ver qué agentes trabajan porque su luz va y viene entre su esfera y Alma.
**Prueba sola:** un agente con corrida en curso se mueve; uno sin corrida descansa en su esfera; con «reducir movimiento» nada se mueve y el estado se sigue leyendo.
### H3 · Saber qué se paró y por qué (P1)
Como administrador principal, puedo tocar una luz parada y leer por qué se paró y qué la destraba.
**Prueba sola:** una corrida en curso de más de 2 h, una con error, propuestas de más de 24 h y un presupuesto agotado salen como paradas con su motivo.
### H4 · Saber quién pidió qué (P2)
Como administrador principal, puedo tocar una luz o una esfera y ver quién lo pidió (Juan, el equipo o la rutina), de qué área y de qué Proyecto › Subproyecto.
**Prueba sola:** una corrida pedida por Juan por Alma dice «Pidió Juan»; una de su horario dice «la rutina de las 8:00».
### H5 · Los 4 Fantásticos en el mismo dibujo (P2)
Como administrador principal, veo a Los 4 como su esfera con sus 4 luces de color (naranja, verde, azul, blanco); apagados, descansan.
**Prueba sola:** al apagarlos, sus luces dejan de moverse y la cuenta de trabajando baja 4.
## Fuera de este pedido
Cambiar lo que hacen los agentes, aprobar propuestas desde el organigrama (sigue en «Esperan tu sí») y la vista de Tu equipo (esferas) del inicio.
