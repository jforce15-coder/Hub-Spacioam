# Decisión: generacion-propia
**Veredicto:** falta aclarar (recomendado: va, por partes). Toca lo que Juan paga: el veredicto lo da él.

**Por qué (3 líneas):**
1. En fotos, Nano Banana 3 empata con Pro y cuesta un tercio; el Hub ya tiene la llave de Google para llamarlo directo.
2. En video simple, Wan cuesta de 4 a 10 veces menos que Seedance pero obedece menos: sirve para videos gratis y B-roll, no
   para el chef del día. La Mac local solo sirve para una cola de noche (minutos u horas por clip).
3. El ahorro real (≈US$20-30 al mes con el uso de hoy) solo llega si se cancela o se baja el plan Plus; mientras siga, mover
   cosas fuera no ahorra.

**Qué reemplazar ya:** fotos del sistema (apartamentos, ciudades, cocina, Health, diseños) → Nano Banana 3 (dentro de
Higgsfield desde hoy, sin trabajo; directo a Google cuando exista el generador del Hub).
**Qué esperar a la Mac mini:** Wan 2.2 5B local con ComfyUI y el plugin MCP (artokun/comfyui-mcp, MIT), como cola de noche
para videos gratis; medirlo allá antes de prometer tiempos.
**Qué se queda en Higgsfield:** el chef del día (Seedance), ediciones de video, voces por GPU y lo complejo.
**Riesgos:** facturación del proyecto de Google sin confirmar; Wan 3.0 sin pesos abiertos (solo API de Alibaba); Wan 2.2
local es Apache-2.0 (uso comercial libre) pero lento en Apple Silicon; las imágenes de Google traen marca invisible SynthID;
cambiar de modelo cambia un poco el estilo (Nano Banana 3 sale más suave que Pro); no se sabe si Higgsfield vende recargas sin
plan.

**Llaves que faltan (nunca en el chat):**
- Wan directo: llave de Alibaba Model Studio (DashScope) para el host dashscope-intl.aliyuncs.com, en Ajustes › Llaves.
  Alternativa: llave de fal para fal.run.
- Imágenes y Veo de Google: ninguna nueva. Falta confirmar que el proyecto de `GEMINI_KEY` (o el de la cuenta de Vertex del
  Cerebro) tiene la facturación activa.

**Pregunta para Juan (una):** ¿Construyo el generador propio de imágenes en el Hub (Google directo, Nano Banana siempre el
más nuevo) y pasamos los videos simples a Wan, dejando Higgsfield solo para lo complejo para decidir el Plus en la renovación?
- **A · Sí, por partes (recomendada):** fotos directo a Google ya; videos simples con Wan; Higgsfield para lo complejo; con un
  mes de datos decides si cancelas el Plus.
- B · No construir nada: quedarnos en Higgsfield pero con sus modelos baratos (Nano Banana 3 y Wan).
- C · Esperar a la Mac mini y medir Wan local antes de cambiar nada.

**Si va, lo que pasa al kit siguiente (construir):** `apps-script/generador.js` con UNA función que genera imagen
(Nano Banana por alias «el más nuevo», con el modelo de respaldo como en las notas de voz), anota cada generación en el
Gasto de Alma y tiene su acción del robot; luego el video con Wan cuando esté la llave; y el pack «ComfyUI + Wan 2.2» en el
Kit de la Mac de IA local como «más adelante».

**Banco de prueba:** 1UXpTRPh0TJrhbr9-2Odzb7nstCVHOG-R (Fotos A · B, Videos simples C · D).
