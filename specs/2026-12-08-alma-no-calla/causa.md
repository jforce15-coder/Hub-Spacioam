# Causa: alma-no-calla
**Síntoma (cómo se reproduce):**
1. Vuelo: agente_prueba con «Ayer un huésped me mandó la información de su vuelo… dime qué huésped es» tarda 3,5 min y contesta «Entendido.». En la llamada, el pedido siguió por detrás 375 s con 24 herramientas y terminó en «Entendido. Todavía no salió nada…».
2. Limpieza: en la llamada la primera respuesta fue el resumen de las limpiezas de hoy; el pedido pasó a segundo plano (4 herramientas, 41 s) y la respuesta llegó 24 s después de colgar. Por escrito sí contesta (35 s).

**Causa raíz (con su evidencia):**
1. No había herramienta para buscar por lo que escribieron los huéspedes: Alma abría conversación por conversación con ver_conversacion. Se acababan las 8 vueltas de opAgenteBucle_ sin texto final y agCerrarTurno_ ponía «Entendido.» (traza sgmxexcgft1805: 24 herramientas, 375 s).
2. «¿Quién limpió tras la salida de X?» necesitaba tres pasos (buscar la reserva, su salida, la ruta de ese día): no cabía en el plazo de la llamada.
3. Riesgo aparte (pista de ag_error): un bloque de texto vacío en la conversación tumba cada llamada siguiente con 400.

**Arreglo mínimo:** iaMsgsLimpios_ en iaMensajes_ (ia.js); vuelta de cierre sin herramientas y agRespuestaVacia_ (agente.js); herramienta buscar_en_conversaciones (buscarconversaciones.js); limpieza_tras_salida en buscar_reservas.
**Escalón de la pirámide:** diseño (los cuatro) + check (.github/alma-no-calla.js en estandares.yml).
