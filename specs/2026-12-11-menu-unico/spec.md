# Spec: menu-unico
## Problema
El inicio, el Tablero y el Centro de mando tienen cada uno su menú (la barra del inicio, el riel del Tablero y las pestañas
del Centro de mando), el momento del día es solo «día» o «noche», el fondo no sigue la hora, el brillo de Alma nunca cambia y
en el Giro del inicio viaja el botón Tablero en lugar de la roca (#1558). Juan lo vio resuelto en el banco «Menú único y cielo
por hora» (registro pjmxj9l6w8350) y pidió construirlo, con su nota del 11-dic-2026.
## Solución
Una sola **Fase del día** (amanecer, día, atardecer, noche, con el sol real) de la que salen el cielo del inicio, el vidrio
(claro, uno por fase, el mismo arriba y abajo), el brillo de Alma y el **Astro** que gira alrededor de Alma como un reloj. Y un
solo menú píldora (la elegida con icono y nombre, las demás con icono, un movimiento al azar en cada cambio) en el inicio, el
Tablero y arriba en el Centro de mando, que en el Giro guarda y lleva la roca.
## Historias de usuario
### H1 · La fase del día (P1)
Como administrador, veo el inicio con el cielo, el vidrio y el brillo de Alma de la hora: amanecer, día, atardecer o noche.
**Prueba sola:** `node .github/fase-dia.js` corre faseDia() con un sol de mentira y las capturas a las 8:22, 12:00, 17:45 y 21:30.
### H2 · El astro (P1)
Como administrador, veo alrededor de Alma un solecito de día y la luna de noche, en el lugar de la hora como en un reloj.
**Prueba sola:** a las 12:00 el sol arriba; a las 21:30 la luna a la izquierda, con su fase de hoy.
### H3 · Arriba y abajo, el mismo vidrio (P1)
Como administrador, la barra de la hora y la barra de abajo se ven del mismo vidrio en cada fase.
### H4 · El menú único (P2)
Como administrador, uso el mismo menú píldora en el inicio, el Tablero y arriba en el Centro de mando, con un movimiento al
azar en cada cambio, también al deslizar.
### H5 · El Giro con la roca (P2)
Como administrador, al girar el aparato en el inicio Alma guarda el menú, lo lleva y lo despliega (#1558); el Centro de mando
se queda en su esquina.
### H6 · Una barra arriba con el saludo (P3)
Como administrador, arriba hay una sola barra de vidrio con Archivos, Navegador y Ajustes redondos, y al centro «Hola,
<nombre>» que se vuelve la hora.
