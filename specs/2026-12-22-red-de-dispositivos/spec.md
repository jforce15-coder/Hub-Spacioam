# Spec: red-de-dispositivos
**Pedido (Juan, 22-dic-2026, por Alma):** implementar su nota «Red de dispositivos de Alma» con su veredicto: no abrirla al
público todavía, empezar con nuestros equipos (computadoras enchufadas, casi nada con celulares), el cifrado ya, y la
infraestructura lista para un rollout. Decisión 164.

## Problema
Hoy solo hay un equipo posible (la Mac del Puente de escritorio) con una llave compartida que viaja en cada mensaje y un
contenido que va en claro dentro de HTTPS. No hay forma de sumar otro equipo propio, ni de abrir la red después sin
rehacerla.

## Solución
Una lista de equipos con alta por huella, llave propia por equipo, protocolo v1 firmado y cifrado, la regla «solo
computadoras enchufadas» y etapas de despliegue con el público cerrado en el código. Detrás, la misma cola (085).

## Historias
1. Como Juan, apruebo un equipo nuevo escribiendo las 6 letras que muestra; sin eso, no entra.
2. Como Juan, sé que lo que va y viene de mis equipos está cifrado y que la llave no viaja.
3. Como Juan, un celular o una portátil con batería no recibe tareas.
4. Como Juan, abro la red por etapas con una propiedad; el público solo con un PR que yo uno.
5. Como Juan, quito un equipo y su llave deja de servir al momento.
6. Como Claude, veo la lista y el etapa abierto (robot `red_dispositivos_estado`), nunca las llaves.

## Tickets (una rama, un PR)
- T1 Hub: `apps-script/reddispositivos.js`, rutas (doPost, Hub, robot) y llaves.
- T2 Equipo: `instalar/mac-ia-local/puente/alma_red.py`, el puente habla por la Red y el pack 04.
- T3 Revisión: `.github/red-dispositivos.js` en `estandares.yml`, glosario y Decisión 164.

## Lo que sigue (otro PR)
- La pantalla en la app de Alma para aprobar y quitar equipos (hoy: acción `redDispositivos` del Hub), con el patrón de
  «Emparejar el tablero» del Kindle, en Ajustes → Dispositivos. Hasta entonces el pack 04 queda «más adelante».
