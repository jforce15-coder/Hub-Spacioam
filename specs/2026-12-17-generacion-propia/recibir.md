# Recibir: generacion-propia
**Pedido tal cual:** «Deberíamos de usar esto para todas las generaciones que necesite el sistema. Por ejemplo, las
fotografías editoriales para las ciudades, en trips, los videos que se vayan a generar de los usuarios que van a ser gratis.
Y todos los diseños… de nuestra propia plataforma deberían de utilizar este sistema gratuito, y que solo utilizáramos de
momento Higgsfield para cosas más complejas. Y aparte, me gustaría que hiciéramos algunas pruebas comparando Higgsfield y
este sistema para ver si podemos reemplazar Higgsfield… podemos reemplazar Higgsfield conectándonos directo a Google Nano,
siempre el más nuevo, y conectándonos a herramientas de video más baratas como Wan 2 o esta… para que nosotros mismos estemos
generando localmente lo mismo, o con tokens directos de Google.» (Juan, 17-dic-2026, por chat, con un TikTok).

**El video (solo la idea):** Wan 2.2, modelo de video abierto de Alibaba; la versión 5B cabe en una GPU de 8 GB; Claude Code
lo maneja con un plugin MCP de ComfyUI: planea las escenas y une los clips.

**En una frase, con palabras del glosario:** que las generaciones de imagen y video del sistema (fotos editoriales, ciudades,
videos gratis de usuarios, diseños) salgan de una ruta propia (Google directo para imágenes, Wan para video, la **Mac de IA
local** cuando llegue) y que Higgsfield quede solo para lo complejo, con una comparación real antes de decidir.

**Para quién es y qué le pasa hoy:** para Juan (lo paga) y para Alma (lo genera). Hoy casi todo pasa por el plan Plus de
Higgsfield: 1 000 créditos al mes que se reinician cada día 7 aunque no se usen.

**Qué se sabe ya (hechos con su fuente):**
- Plan Plus de Higgsfield, 1 000 créditos al mes; saldo hoy 466 (Higgsfield, `balance` y `transactions`).
- El 7-dic se perdieron 689,64 créditos sin usar en el reinicio; el 7-nov, 25,75 (Higgsfield, `transactions`).
- La Mac de IA local (Mac mini, Apple Silicon, sin CUDA) no ha llegado; no hay nada instalado (kit `instalar/mac-ia-local/`,
  Decisión 085).
- El Hub ya habla con Google: `GEMINI_KEY` en las Propiedades del script (notas de voz, `apps-script/Código.js`, transcribir_)
  y la cuenta de servicio de Vertex AI del Cerebro (`apps-script/cerebro.js`).
- Este contenedor no tiene GPU.

**Qué no se sabe todavía:** cuánto paga Juan al mes por el plan Plus (no está en la tabla de planes del Hub: `gasto_planes`
dice «precio mensual no visible por la API»); cuánta memoria trae la Mac mini; si el proyecto de `GEMINI_KEY` tiene la
facturación activa (Nano Banana 3 por API no tiene capa gratis).
