# Convergencia: cola-del-carril
**Veredicto:** falta T2 (espera la respuesta de Juan); T1, T3 y T4 (B · un renglón bajo cada pestaña) convergieron
| Historia o requisito | Está | Falta |
|---|---|---|
| H1 · la cola no se para | `cuatroCede_`, `cuatroCeder_`, el tic; `.github/cuatro.js` §12, `.github/cuatro-lanzar.js` §9 | — |
| H2 · vuelve al frente sin repetir | `cuatroVolver_`, `cuatroEmpezar_`, `cuatroDeAparte_`; despierta con su nota | — |
| H3 · las sesiones esperan su lugar | `sesColaPedir_`, `sesiones_probar` con tarea; `.github/sesiones.js` §12 | Que las llamadas sin tarea también hagan fila (pregunta 3) |
| H4 · veo cuántas esperan | `sesVista_`: «· 2 en cola · 1 te espera»; B: `sesSigueEn_` y el renglón de la Mesa (`js/sa-esfera.js`) | — |
| R-04 · máximo 2 y el estado cabe | Peor caso en el check: 7.948, 8.367 y 8.093 letras de 8.800 | — |
| R-07 · sin tarea, igual que antes | Check: mismas llaves y mismo texto | — |
| R-09 · bytes | 4.999.541 → por debajo (ver el PR) | — |
| Al acabarse la hora | Se cierra con su informe (lo de hoy) | T2: decisión de Juan |
