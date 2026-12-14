# Spec: los-4-en-la-isla
## Problema
Juan quiere a Los 4 arriba, usando la isla de la cámara, y avisos chicos: «lo más pequeño posible… altas solo cuando mostremos alguna imagen… o algún archivo».
## Solución
En la app, Los 4 viven en la isla de Alma. Un aviso hace crecer la isla hacia los lados con una línea; con imagen o archivo, también hacia abajo. Tocarlo baja la tarjeta del agente con sus botones.
## Historias de usuario
### H1 · Los 4 en la isla (P1)
Como administrador principal, en el iPhone veo a Los 4 salir de la isla y sentarse entre la hora y la isla; en el iPad, a los lados de una isla negra al centro de la barra de estado.
**Prueba sola:** abrir el inicio con Los 4 encendidos. **Escenarios:** 1. **Dado** Los 4 encendidos, **cuando** abro el inicio, **entonces** las 4 chispas están arriba y la barra de la app no tiene puntitos.
### H2 · Avisos de una línea (P1)
Como administrador principal, cuando uno termina, se traba, da un paso nuevo o espera mi sí, la isla crece hacia los lados con una sola línea y se recoge sola (lo que espera mi sí se queda).
**Prueba sola:** un aviso de prueba. **Escenarios:** 1. **Dado** un aviso sin imagen, **entonces** la isla no crece hacia abajo.
### H3 · Altos solo con imagen o archivo (P1)
Como administrador principal, un aviso con imagen o archivo muestra la miniatura o la ficha debajo.
### H4 · La tarjeta (P1)
Como administrador principal, al tocar el aviso baja una tarjeta debajo de la barra con su paso, el avance de los 4 y «Ver sus pestañas / Cerrar» o «Sí, bórralas / No».
### H5 · Tocar arriba en la app (P1)
Como administrador principal, en la app un toque corto en la barra de estado llega a la página; deslizar hacia abajo sigue trayendo la barra de dirección.
## Requisitos
- **R-01**: El alto del aviso sale de una sola función con su prueba.
- **R-02**: En el iPhone nada se dibuja encima de la isla de la cámara; la hora de iOS se esconde mientras la isla está crecida.
- **R-03**: En el iPad el aviso de una línea cabe en la franja de la barra de estado, sin tapar la hora ni la batería.
- **R-04**: En Safari y la computadora todo sigue como estaba.
## Éxito medible
- **E-01**: 0 avisos de texto más altos que la isla en la prueba (todas las combinaciones).
## Supuestos
- La isla del iPhone mide 126 × 37,33 pt (11 pt abajo; 14 pt con zona segura 62).
