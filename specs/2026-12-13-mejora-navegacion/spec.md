# Spec: mejora-navegacion

## Problema
Los 4 se quedan parados (pasos que no vuelven, el iPad que deja de latir, permisos que vencen, toques tapados) y nadie lo mide: se nota solo cuando Juan pregunta.

## Solución
Un subequipo «Mejora de navegación» que cada día lee la bitácora de ayer, cuenta lo que frenó, la compara con el día anterior y propone arreglos: lo invisible va a Claude, lo visible espera el sí de Juan.

## Historias
1. (P1) Como administrador, cada mañana veo en Reportes qué frenó a Los 4 ayer, con cifras contra el día anterior. Prueba: abrir Reportes › Alma app › Navegación.
2. (P1) Como administrador, los arreglos que no cambian nada para mí llegan solos como PR al Centro de mando. Prueba: un reporte con una propuesta invisible crea el pedido a Claude.
3. (P2) Como administrador, decido con «Sí, hazlo» o «No» lo que cambia lo que veo o hago. Prueba: el botón cambia el estado y crea el pedido.
4. (P2) Como administrador, si ayer nadie navegó, no me llega nada. Prueba: día sin bitácora = sin aviso ni gasto.

## Éxito
- Cada freno de la bitácora se cuenta (prueba con dobles).
- Ningún texto de páginas sale de la bitácora.
