# Encender Precios aparte
Precios (Precios del día y Señales de demanda) nace «fuera»: unir no crea nada en Google y el Hub sube sin su código.
Decisión 251 (docs/decisiones/251-precios-aparte.md). Mismo camino que el Kindle (specs/2026-12-25-kindle-aparte/encender.md).
Unos 20 minutos, sin pausar el Hub. Los pasos 2 y 4 esperan el sí de Juan.

0. **Como queda al unir:** en `traslado/proyectos.json`, `precios` con `sincronizar: false` y `biblioteca_id` vacío; en `hub`,
   `"aparte": { "kindle": true, "precios": "fuera" }`. El Hub se publica sin Precios; los robots `precios_dia_estado`,
   `precios_dia_seco` y `precios_senal` responden «Precios todavía no está encendido».
1. **Antes, medir:** 10 GET vacíos al Hub, espaciados, y la mediana. Es la vara para el paso 5.
2. **Crear el proyecto (sí de Juan):** workflow «Traslado a Workspace», `proyecto` = `precios`, `crear` marcado, desde main. El
   Mudador lo crea en alma@ y sube el código. Debería decir `creado` y `subido`, sin `version`. Si el Mudador responde
   `accion_desconocida`, actualizarlo antes con `proyecto` = `mudador`.
   Juan confirma en ese proyecto, en Compartir, que **solo alma@ es editor** y que el acceso general es «Restringido»: su
   código corre con los permisos del Hub y lee sus Propiedades. Mirarlo otra vez justo antes del paso 4.
3. **PR corto:** en `traslado/proyectos.json`, el scriptId en `precios.biblioteca_id` y `precios.sincronizar: true`. El Hub sigue
   igual («fuera»); desde ahí la biblioteca se mantiene al día sola.
4. **PR de encendido (sí de Juan):** `"precios": true` en `hub`. Al unir sube la biblioteca y después el Hub, que ya la usa.
5. **Probar enseguida:** `precios_dia_estado` (debería responder el modo, «apagado»); `precios_senal` con `ver`; `aprender`
   corre sin errores nuevos en el registro; y otra vez los 10 GET vacíos.
6. **Prender la cuenta (decisión de Juan, aparte):** llenar la pestaña privada de propiedades y poner `PRECIOS_DIA_MODO` en
   «ensayo» en Ajustes. Hasta entonces Precios del día no corre. Las Señales de demanda empiezan a juntarse desde el paso 4.
7. **Si algo falla o el Hub va más lento:** `"precios": "fuera"` en `hub` y unir. No hace falta volver a una versión vieja:
   el Hub nunca tuvo Precios adentro.

**Lo que solo se ve en Google** (aquí se probó con dobles): que el Hub use la biblioteca sin pedir permisos otra vez, cuánto
tarda la carga (`aprender` la usa cada hora), y que «Uso» siga nombrando la tarea de Precios que gastó IA.
