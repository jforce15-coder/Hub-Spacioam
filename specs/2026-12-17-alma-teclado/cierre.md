# Cierre: alma-teclado
**Veredicto:** va. El camino lo elige Juan en la prueba «Alma en el teclado» (A · B · C; recomendada A, empezando por T1).
**PRs:** Hub #1848 (spec y tickets, sin construir). Registro: pjmxs63a6s627 (por probar, con su banco).
**Retro del kit (qué le faltó, qué sobró):** le faltó un lugar para marcar cada hecho como confirmado o dudoso: se resolvió
con una columna «¿Seguro?» en investigacion.md. Si se repite en otra evaluación de plataforma (iOS, Mac), pasa a la plantilla
de la fase investigar.

## Construcción (17-dic-2026)
Juan eligió **A · Teclado de Alma** en la prueba pjmxs63a6s627. T1 en construcción: Hub `apps-script/teclado.js`
(`tecladoFicha` para la app, `tecladoAlma` para el teclado con su ficha, `teclado_medida` para el robot) y en alma-app la
extensión TecladoAlma con la Barrita de Alma (Mejora y Deshacer). **Cómo se mide** si la barrita sale con el Magic Keyboard:
el teclado anota en el llavero compartido cuántas veces salió, con o sin teclado físico (GameController) y su alto, sin
texto; la app lo trae al Hub al abrirse y el robot lo lee con `{"action":"teclado_medida"}`. Cada Mejora también trae si
había teclado físico. Más la prueba en la app de 3 pasos en el iPad de Juan.
