# Encender el Kindle aparte
Juan dio el sí el 26-dic-2026. Pasos 1 a 3 hechos ese día (mediana antes: 5,1 s); Juan confirmó Compartir (solo alma@, Restringido) y se siguió con el 4. Unos 20 minutos, sin pausar el Hub. Decisión 207 (docs/decisiones/207-kindle-aparte.md).

1. **Antes, medir:** 10 GET vacíos al Hub, espaciados, y la mediana. Es la vara para el paso 5.
2. **Crear el proyecto:** si el Mudador responde `accion_desconocida`, actualizarlo antes con `proyecto` = `mudador`. Workflow «Traslado a Workspace», `proyecto` = `kindle`, `crear` marcado. El Mudador lo crea en alma@ y sube
   el código. Debería decir `creado` y `subido`, sin `version`. No debería hacer falta «Permitir»: corre con los permisos del Hub (se confirma en el paso 5).
   Confirmar en ese proyecto, en Compartir, que **solo alma@ es editor** y que el acceso general es «Restringido»: quien pueda
   editarlo cambia código que corre con los permisos del Hub. Mirarlo otra vez justo antes del paso 4.
3. **PR corto:** en `traslado/proyectos.json`, el scriptId en `kindle.biblioteca_id` y `kindle.sincronizar: true`. El Hub sigue igual.
4. **PR de encendido:** `"aparte": { "kindle": true }` en `hub`. Al unir, sube la biblioteca y después el Hub, una versión.
5. **Probar enseguida:** el robot `kindle_vista_prueba` con `casa` e `inicio`; `kindle_versiones`; un Kindle de verdad pide su pantalla;
   Ajustes › Kindle abre; `procesarCola` corre; y otra vez los 10 GET vacíos.
6. **Si algo falla o el Hub va más lento:** en el editor del Hub (alma@), la implementación vuelve a la versión **1097**, la última con el
   Kindle adentro. Después, `"kindle": false` en `hub` y unir. Eso solo cabe mientras el Hub no crezca: junto queda a 3 bytes del tope,
   y desde el 26-dic (Tus servicios) se pasa por 0,5 KB: antes de apagar habría que recortar eso.

**Lo que solo se ve en Google** (aquí se probó con dobles): que el Hub use la biblioteca sin pedir permisos otra vez, el tiempo de
carga, y que «Uso» siga nombrando la tarea del Kindle que gastó IA (lee el nombre de la función en el error, que cruza dos proyectos).
Entre que sube la biblioteca y sube el Hub pasa cerca de un minuto con los dos lados distintos: solo si ese cambio tocó la frontera, un
Kindle puede fallar una vez y se arregla solo.

Después del corte de la Decisión 165, el ajuste se pone en `hub-vivo`.
