# Aclaraciones: sesiones-de-los-4
| Rama | Tinta o niebla | Respuesta | Fuente o fecha del sí de Juan |
|---|---|---|---|
| Vista en el iPad | tinta | Las cuatro pantallas a la vez (mosaico 2 × 2): «me gusta mucho, estará perfecta así» | Juan, 12-dic-2026 |
| Vista en el iPhone | tinta | Mezcla de acordeón y mosaico como el selector de apps de iOS: tarjetas que se recorren de lado; al tocar una, pantalla completa; para volver, deslizar hacia arriba o el botón de minimizar | Juan, 12-dic-2026 |
| Qué muestra cada pantalla | tinta | La página y además las últimas 5 cosas que hizo ese agente (el proceso) | Juan, 12-dic-2026 |
| En qué aparato trabajan | tinta | En el disponible: el iPad si está conectado; si no, el iPhone; el otro se actualiza solo; con las restricciones de seguridad del usuario | Juan, 12-dic-2026 |
| Dónde corren los agentes | tinta | Dentro del Hub (cuatro.js, cuatrolanzar.js); topes 30 US$/día y 3 US$/pedido; Hora loca para mensajes; solo el administrador principal | Juan, 12-dic-2026 (specs/2026-12-12-cuatro-fantasticos) |
| ¿Sigue el Departamento de Navegación? | tinta | La pestaña de la app primero; el Safari es el respaldo y tiene que hacer EXACTAMENTE lo mismo que la app (abrir, leer, tocar, escribir, bajar, subir archivos…): «abres una página del Hub en Safari y ahí están las 4 pantallas de los 4 Fantásticos» | Juan, 12-dic-2026 |
| ¿El Hub manda JavaScript? | tinta | Nunca: pasos de una lista cerrada; la app solo corre esos | Spec, regla de seguridad |
| Pagos | tinta | Se detienen en «Aprobar pago»; `pedir_permiso` nunca sirve para pagar | Juan, 12-dic-2026 |
| Borrar en un anuncio | tinta (pedido) | Antes del primer borrado de cada apartamento, se detiene con una pregunta para Juan (qué anuncio, cuántas se borran, cuántas nuevas ya quedaron) y sigue solo con su «Sí»; nunca borra antes de comprobar las nuevas | Primera prueba real, 12-dic-2026 |
| Archivos | tinta (pedido) | Bandeja del aparato compartida por las 4 pestañas; el Hub solo ve nombre y tamaño; adjuntar con DataTransfer, nunca un selector manual | Primera prueba real, 12-dic-2026 |
| Orden de las fotos al subir | supuesto | El de la carpeta tal cual (la primera es la portada) salvo que Juan diga otra cosa | Recomendación |
| Quién tiene pestaña | supuesto | Buscador y Navegador con todos los pasos; Revisor solo mira; el Coordinador no navega (reparte) | Recomendación |
| Cuánto vale el «Sí» | supuesto | Para ese anuncio (sitio y número del anuncio) y 30 min | Recomendación |
| Con la app cerrada en los dos aparatos | supuesto | La pestaña se niega y el agente usa el respaldo; un paso sin aparato 5 min vence y el agente despierta con el error | Spec, niebla 2 (sin el push «Abre Alma»: queda para después) |
| Cuánto se guardan las sesiones | supuesto | Hasta «Borrar la sesión» de esa pestaña (en la vista, por rol) | Spec, niebla 4 |
| Las pestañas de agente en la lista de pestañas de Juan | supuesto | No: viven en Sesiones de los 4 | Spec, niebla 5 |
| Tomar una sesión | supuesto | En la pantalla completa Juan puede usar la pestaña; «Te toca a ti» y «Listo» devuelven al agente | Spec, niebla 3 |
| Cómo es el respaldo en Safari (R3) | supuesto | La web no deja meter Airbnb ni Google en un iframe, y una página no puede manejar otra de otro sitio. Por eso: (1) una página del Hub, «Los 4 en Safari» (alma/los4.html), con la misma vista que la app (mosaico en el iPad, tarjetas en el iPhone, historial de 5), y en cada tarjeta el estado, el paso y el último resultado en vez de la página en vivo; un toque abre o enfoca la pestaña de ese agente; (2) cuatro pestañas de Safari, una por agente, manejadas por el mismo userscript del Departamento de Navegación, que sabe de qué agente es cada una por una marca en la dirección y en su almacén; (3) los mismos pasos que la app, incluidos bajar (fetch o GM.xmlHttpRequest al almacén del userscript) y adjuntar (DataTransfer en el campo de la página); lo que no cabe pasa en trozos por el Hub y se borra al terminar; nunca contraseñas ni tarjetas; (4) el Hub decide: la app si late, Safari si no | Recomendación de la sesión, 12-dic-2026 |
| Con qué llave habla el Safari con el Hub (R3) | supuesto | Una llave propia de «Sesiones en Safari» que Juan guarda en Ajustes › Llaves y pega una vez en la configuración del userscript; nunca su sesión del Hub ni la del robot | Recomendación |
