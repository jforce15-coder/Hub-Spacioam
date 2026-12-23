# Recibir: generacion-propia-construir
**Pedido tal cual:** «Sí, vamos por partes con la generación propia» (Juan, 17-dic-2026, por chat), respuesta a la pregunta
del estudio (specs/2026-12-17-generacion-propia/decision.md, opción A): fotos directo a Google ya; videos simples con Wan;
Higgsfield para lo complejo; con un mes de datos decide si cancela el plan Plus.

**En una frase, con palabras del glosario:** construir la **Ruta propia** en el Hub: una sola función que genera imágenes con
Google directo (siempre el Nano Banana más nuevo), una sola que genera videos simples con Wan, y el registro de lo que cuesta
cada generación en el **Gasto de Alma** para comparar a los 30 días contra el plan de Higgsfield.

**Para quién es y qué le pasa hoy:** para Juan (lo paga) y Alma (lo genera). Hoy casi todo pasa por el plan Plus de
Higgsfield, que pierde los créditos que no se usan cada día 7.

**Qué se sabe ya (hechos con su fuente):**
- El Hub no genera imágenes ni videos hoy: nadie llama a un generador desde apps-script, js ni alma (búsqueda en el código,
  17-dic-2026). Las fotos de apartamentos y el chef del día los genera una sesión de Claude Code con Higgsfield
  (apps-script/recetariochef.js: «El Hub no habla con Higgsfield»). Las fotos de ciudades en trips todavía no existen.
- El Hub ya llama a Google con `GEMINI_KEY` (notas de voz, `transcribir_` en apps-script/Código.js) con el mismo patrón de
  «modelos en orden, pasa al siguiente si uno no existe».
- El gasto de IA se registra en IA_USO (`registrarUso_`), que leen Gasto de Alma (apps-script/gasto.js) y el Reporte del día
  (apps-script/reportedia.js).
- Higgsfield no tiene API para el Hub: solo el conector de las sesiones.
- Las llaves nuevas se guardan en Ajustes › Llaves (`LLAVES_PERMITIDAS_`, apps-script/llaves.js) y se leen con `llave_`.

**Qué no se sabe todavía:** el id exacto de Nano Banana 3 en la API de Google (el estudio dice `gemini-nano-banana-3`, de
blogs); si el proyecto de `GEMINI_KEY` tiene la facturación activa; la llave de Wan (DashScope) no existe.
