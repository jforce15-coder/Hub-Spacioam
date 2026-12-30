# Tareas: video-wan-seedance-meta
- [x] T1 [H1][H2] La forma común de una ruta de video y Wan dentro de ella, sin cambiar lo que hace (`apps-script/generador.js`) · prueba: `node .github/generador.js .` (las pruebas de antes).
- [x] T2 [H1][H6] Seedance por BytePlus ModelArk: crear, estado, foto a video, errores y precio por tokens · prueba: parte 3b.
- [x] T3 [H1][H6] Meta, Muse Video: crear, estado, bajar con la llave, foto de referencia y errores · prueba: parte 3b.
- [x] T4 [H3] Meta, Muse Image: con y sin fotos de referencia, el tamaño más cercano una vez · prueba: parte 3b.
- [x] T5 [H4] El gasto de las rutas nuevas en Otros de Alma y en la comparación de 30 días; `cotizar` y `usd_estimado` · prueba: partes 3b y 4.
- [x] T6 [H5] Las llaves en Ajustes › Llaves, con dónde conseguirlas · prueba: `node .github/llaves.js apps-script`.
- [x] T7 Decisión 254, glosario («Motor de generación») y la nota en la Decisión 102.
- [x] T10 Segunda vuelta (revisión de seguridad): tope del día de Seedance y Meta, el gasto se anota al crear, cotizar se resuelve primero, la bajada no sigue redirecciones y los errores van sin la llave · prueba: parte 3c.
- [x] T11 Última vuelta (segunda revisión de seguridad): lo reservado solo se devuelve si el proveedor dijo que no (y al tope, solo lo de hoy), las tareas y la devolución se guardan con el candado, y ninguna llamada del generador sigue redirecciones · prueba: parte 3d.
- [ ] T8 [niebla] **Que Alma pida un clip o una imagen por el generador.** Hoy no tiene esa herramienta (su `hacer_video` es el Estudio de motion). Falta que Juan decida: cómo le llega el resultado (el archivo queda privado en el Drive de alma@), si se le avisa cuando el video termina, y si cada generación espera su sí al precio (`cotizar` ya lo da). También falta lugar: quedan unos 6 KB del tope de tamaño del Hub.
- [ ] T9 **Probar con llaves de verdad** cuando Juan las cargue: un video de 5 s por cada motor y una imagen por Meta, y ajustar si la respuesta real difiere de la documentación (sobre todo el aviso de tamaño de Muse Image).

## Cómo probarlo (sin llaves)
1. Corre `node .github/generador.js .`. Debería decir 122 líneas con ✓ y ningún error.
2. Pide al robot `{"action":"generador_estado"}`. Debería listar los tres motores con su «para» y si su llave está.
3. Pide `{"action":"generar_video","texto":"Olas","para":"prueba","motor":"seedance"}` sin la llave cargada. Debería responder «Falta la llave de Seedance (ARK_API_KEY) en Ajustes › Llaves.» y no gastar nada.
4. Abre Ajustes › Llaves. Deberían salir «Videos con Seedance» y «Fotos y videos con Meta» en «Modelos de IA».
