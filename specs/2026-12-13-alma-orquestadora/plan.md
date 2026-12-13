# Plan: alma-orquestadora
**Archivos:**
- Rebanada 1 (hecha, repo navegador): `safari/navegador.user.js` 0.6.0 (SONDEO, RITMO, QUIETA, quieta, ritmo, teclear,
  elListo, snapshot con números estables y «cambios», lote, pasos que cambian de página anotados), `apps-script/Code.gs`
  (sondeo largo con la vez de cada página, caché cada 150 ms, tomar la siguiente orden), `mcp/navegador-mcp.mjs` (nav_lote
  con plan, leer, nav_esperar por señal, reintentos cortos, ms_total), `pruebas/centro-velocidad.js` (en Revisar) y
  `pruebas/velocidad/` (Playwright, solo en local). No toca el bloque armado desde alma-app ni el modo enfoque.
- Rebanada 2 (Hub): `apps-script/caminos.js` nuevo, una sola función `caminoPlan_(pedido, contexto)` que arma el plan con la
  escalera (primero sin IA: recetas, hábitos, el mapa de caminos; si nada calza, un llamado al modelo chico con el JSON de
  siempre) y `caminoRevisar_(plan)` (lo ya hecho, receta o hábito, «Te toca»). `cuatrolanzar.js`: el Coordinador no reparte
  sin plan (la herramienta repartir se niega sin plan_id: escalón 1 de la pirámide). `sesiones.js`: el latido manda `plan`
  (el userscript 0.6 ya lo muestra; la app, con su paso en alma-app). Tarjeta del pedido: «Plan: …».
- Rebanada 3 (Hub): el **mapa de caminos** dentro de `caminos.js` (qué cubre cada conector: leer o cambiar) y la receta del
  editor de Hospitable como hábito (nav_reemplazar → tecla → esperar 4 s → salir), usada por el plan.
- Rebanada 4 (Hub): hoja ALMA_CAMINOS (pedido resumido sin datos personales, camino, ms, funcionó) y el paso a receta o hábito.
- Rebanada 5: paralelo (según la pregunta 3).

**Datos:** rebanada 1 sin hojas nuevas (todo en la caché del centro y el almacén del userscript: nv_ritmo, nv_hechas,
nv_ultimo). Rebanada 4: hoja ALMA_CAMINOS en el libro del Hub. Ninguna llave nueva.

**Contra la constitución:**
1. Juan decide: las 3 preguntas en aclaraciones.md; los hechos (qué tardaba y por qué) se midieron.
2. Una palabra: «escalera de caminos», «plan antes de ejecutar», «ritmo de persona» y «lote de pasos» entran al glosario en
   este PR; «Alma orquestadora» se deja para el modelo de negocio.
3. Pregunta primero: máximo 3, con recomendación.
4. Lo visual: la píldora solo cambia de texto («Plan: …»); no hay decisión de diseño nueva.
5. Rebanadas verticales: la 1 toca userscript + centro + MCP y se prueba sola (pruebas/velocidad).
6. Pirámide: el ritmo vive en una sola función (ritmo) por la que pasan los dos modos; los números en un solo lugar; la
   rebanada 2 hace imposible repartir sin plan (la herramienta se niega).
7. PR chico con prueba: navegador #5 con antes y después medido.
8. Repo público: ni datos ni llaves; las páginas de prueba son inventadas.
9. Registro: pjmxlai7bx240.

**Riesgos y cómo se cuidan:**
- Una orden tomada por un sondeo retenido de una página que ya se fue → la «vez» de cada carga: la vieja deja de esperar y
  la nueva recibe la orden otra vez (otra_vez); el userscript no repite una orden que ya empezó (nv_hechas).
- Páginas que nunca quedan quietas → todas las esperas tienen tope.
- Un agente que esperaba la página entera después de tocar → la respuesta dice cómo pedirla (leer «todo»).
- El centro nuevo no está publicado → el userscript 0.6 funciona con el viejo (medido: 15,0 s en vez de 12,7 s).
- Más llamadas al cupo de Apps Script → el sondeo largo solo con trabajo reciente; en reposo, cada 3 s (antes 2,5 s).
