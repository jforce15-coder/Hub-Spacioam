# Spec: video-wan-seedance-meta
## Problema
Juan quiere dejar de depender de la suscripción de Higgsfield y llegar a los modelos por su API. La Ruta propia solo tenía Wan para video y Google para imagen: faltaban Seedance y el modelo de Meta.
## Solución
El generador del Hub gana dos motores de video (Seedance y Meta) y uno de imagen (Meta), cada uno con la API oficial de su proveedor. Quien pide nombra el motor; si no lo nombra, todo sigue como hoy. Un motor sin su llave lo dice claro y no cae a otro.
## Historias de usuario
### H1 · Elegir el motor del video (P1)
Como administrador principal, puedo pedir un video nombrando el motor (Wan, Seedance o Meta) y, si no nombro ninguno, sale por Wan como siempre.
**Prueba sola:** `node .github/generador.js .` (parte 3b: «Elegir la ruta»).
**Escenarios:** 1. **Dado** las tres llaves, **cuando** pido un video sin motor, **entonces** va por Wan. 2. **Dado** un motor que no existe, **cuando** lo pido, **entonces** se niega y dice cuáles hay, sin llamar a nadie.
### H2 · Sin llave, lo dice y no gasta en otra ruta (P1)
Como administrador principal, si pido un motor que no tiene su llave, me dice «Falta la llave de X en Ajustes › Llaves» y no usa otra ruta por su cuenta.
**Prueba sola:** `node .github/generador.js .` («Un motor nombrado sin su llave…»).
### H3 · Imagen por Meta o por Google (P1)
Como administrador principal, puedo pedir una imagen por Meta (con o sin fotos de referencia) y, sin nombrar motor, sale por Google como siempre.
**Prueba sola:** `node .github/generador.js .` («Imagen por Meta…»).
### H4 · El gasto completo y el costo dicho antes (P1)
Como administrador principal, veo cada generación de Seedance y de Meta en Gasto de Alma y en la comparación de 30 días, y al pedir un video me dicen cuánto costará.
**Prueba sola:** `node .github/generador.js .` («La comparación también suma…», «Seedance: dice el costo estimado antes»).
### H5 · Cargar las llaves desde Ajustes (P2)
Como administrador principal, puedo guardar la llave de Seedance y la de Meta en Ajustes › Llaves, con el enlace de dónde se consiguen.
**Prueba sola:** `node .github/llaves.js apps-script` y `node .github/generador.js .` (cableado).
### H6 · Los errores del proveedor se entienden (P2)
Como administrador principal, si la llave no sirve, la cuenta no tiene saldo, el modelo no está activado, se pasó el cupo o el contenido no pasa, me lo dice con esas palabras.
**Prueba sola:** `node .github/generador.js .` («Seedance: llave mala, cuenta sin saldo…»).
## Fuera de alcance
Cancelar Higgsfield · el chef del día (sigue en Higgsfield) · una herramienta de Alma para pedir clips (T8).
