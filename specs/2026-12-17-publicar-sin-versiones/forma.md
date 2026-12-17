# Forma: publicar-sin-versiones
| Camino | Qué cambia para Juan | Costo | Riesgo |
|---|---|---|---|
| **A · Cáscara + biblioteca, misma dirección.** El proyecto «hub» de hoy se queda como cáscara: guarda su dirección /exec, su implementación y sus activadores. El código pasa a una biblioteca nueva en alma@ y las Propiedades se copian con «traer». | Nunca más borra versiones del Hub. Nada cambia de dirección. | Medio día: acción «subir» en el Mudador (solo contenido, sin versión), generador de la cáscara y un check. Se mueve de noche. | Propiedades escritas durante el corte: pausa corta con el apagado del traslado. Si algo falla, la cáscara vuelve a su versión anterior (1 versión). |
| B · Cáscara nueva + el Hub de hoy como biblioteca | Igual, pero cambia la dirección /exec en páginas, ElevenLabs, webhooks y las otras apps. | Un día o más. | Alto: muchas direcciones que cambiar. |
| C · Publicar en tandas (con 150 o más guardadas, cada 3 h) | Sigue borrando, pero menos seguido. | Chico. | Los cambios tardan horas en salir. |
| D · Un agente de escritorio en la Mac mini con sesión de alma@, que una vez por semana haga Eliminar en bloque | No borra él, cuando llegue la Mac. | Kit instalar/mac-ia-local/. | Depende del diseño de la página de Google, y la sesión de alma@ vive en esa Mac. |

**Recomendado y por qué:** A, después de la prueba 2. Es el escalón 1 de la pirámide: el error no puede pasar, porque publicar ya no crea versiones. La dirección no cambia. Pasos:
1. **Prueba 2** con los mismos proyectos desechables. alma@ autoriza la cáscara una vez (un clic). Se prueban Propiedades del script, un activador de tiempo, Gmail avanzado y `ScriptApp.getService().getUrl()`.
2. **Mudador:** acción «subir». Sube solo el contenido de la biblioteca, con `PUT /content`, sin versión ni implementación.
3. **Generador de la cáscara** (traslado/empacar.js): lee los handlers de los activadores, incluidos los de constantes, y arma un envoltorio por cada uno. Un check en estandares.yml falla si un `newTrigger` apunta a una función sin envoltorio o que termina en `_`. La cáscara solo se vuelve a publicar cuando cambia esa lista (rara vez).
4. **Corte de noche:**
   - Crear la biblioteca.
   - «traer» las Propiedades a la biblioteca, con pausa del Hub.
   - Publicar la cáscara en el proyecto «hub». Es la última versión que gasta.
   - Probar el robot, la voz y los activadores.
   - Volver atrás: la implementación vuelve a la versión anterior del «hub».
