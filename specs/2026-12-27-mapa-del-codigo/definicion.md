# Definición: mapa-del-codigo
**Cómo se mide:** 5 preguntas reales del Hub (las que hace una sesión antes de cambiar algo), cada una a dos subagentes
iguales con contexto limpio: uno solo con grep y leer, otro con CodeGraph primero. Se comparan los tokens totales de
cada subagente y el tiempo. Umbral: ahorro de 20 % o más en el total.
1. Qué atiende la acción «empece» y cuándo dice «ocupado» o «reintenta».
2. Qué reglas aplica `tituloValidar_` y quién la llama.
3. Qué valida `proyecto_upsert` (`regUpsert_`).
4. Cómo decide `escalar.js` si Alma une sola un PR.
5. Qué se rompe si cambia la firma de `json_`.
