# Plan: generacion-propia-construir
**Archivos:** `apps-script/generador.js` nuevo (generarImagen_, generarVideo_, generarVideoEstado_, genAnotarHiggsfield_,
genComparar_, genRobot_); `apps-script/gasto.js` (gastoGenFuncion_ y gastoGen_: el único lugar que arma y lee el nombre;
las líneas de la Ruta propia en Google y Otros de Alma); `apps-script/reportedia.js` (lo mismo por día y la tarjeta de la
comparación); `apps-script/Código.js` (las acciones del robot); `apps-script/llaves.js` (DASHSCOPE_API_KEY en Ajustes › Llaves);
`.github/generador.js` y su paso en `estandares.yml`.
**Datos:** IA_USO (una fila por generación); propiedades GEN_IMAGEN_MODELO, GEN_VIDEO_MODELO, GEN_VIDEO_MODELO_IMAGEN,
GEN_PRECIOS, GEN_USD_CREDITO (opcionales), GEN_DESDE, GEN_RUTA_DE_HOY, GEN_TAREAS, GEN_CARPETA (las pone el Hub). Lo generado,
privado en el Drive de alma@ (carpeta «Alma · Ruta propia»).
**Contra la constitución:**
1. Juan decide: el plan de Higgsfield no se toca; la comparación le da los datos.
2. Glosario: la entrada «Ruta propia» dice dónde vive.
3. Pirámide: una sola puerta y un check que falla si aparece otra llamada a un generador.
4. Repo público: sin llaves, sin montos del plan (viven en GASTO_PLANES), sin imágenes.
5. PR chico con prueba: las tres tareas van en un PR, con dobles.
**Riesgos y cómo se cuidan:**
- Id de Nano Banana 3 sin confirmar: cae al anterior conocido; `generador_estado { listar: true }` muestra los ids reales.
- Facturación apagada: el error lo dice claro y no anota gasto.
- Wan sin llave: la ruta de hoy, anotada; nada se rompe.
- Doble conteo: lo de Higgsfield va con usd 0; la Ruta propia sale de «Claude · tokens».
