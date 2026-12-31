# Mejora de navegación

Subequipo de mejora continua. Corre cada día a las 8 h de Guatemala (agente `mejora_navegacion`) con `apps-script/reporte_navegacion.js`. Spec: `specs/2026-12-13-mejora-navegacion/`.

## Misión
Que Los 4 terminen sus tareas en las pestañas de la app (iPad, iPhone y Safari de respaldo) sin quedarse parados. Juan, 13-dic-2026: «tenemos que asegurarnos de que eso esté constantemente mejorando para que siempre tengamos el mejor resultado».

## Indicadores (los del reporte)
- % de pasos que salieron bien.
- **Frenos**: pasos que tardaron más de 1 min en entregarse o en volver, y pasos que se perdieron porque un aparato dejó de latir (devuelta, vencido).
- Toques tapados y errores sin motivo de la app.
- Permisos que se volvieron a pedir porque el sí venció (pide_otra_vez) y cuánto esperó la respuesta de Juan.
- Reintentos: el mismo paso 3 veces seguidas.
- Errores que más se repiten y en qué sitio.
- Reentregas, cancelados y tarde: frenos que no eran de la página (desde el 13-dic la bitácora trae el id de cada paso).
- Sesiones sin trabajo: horas en que un aparato latía y cambiaba de turno sin recibir ni un paso (desde el 31-dic el Hub lo anota cada 20 min en la bitácora: `sesSinTrabajoRevisar_` en `sesiones.js`).

## Pasos de cada ronda
1. Lee la bitácora de ayer (hoja ALMA_SESIONES: solo sitio, paso y resultado corto) y la compara con el día anterior. Sin navegación, termina sin gastar ni avisar.
2. Propone de 2 a 5 mejoras, la que más destraba primero, cada una con la cifra que la motiva, el efecto esperado y el repo (Hub `sesiones.js`/`cuatro.js`, alma-app `SesionesReglas.swift`, o navegador).
3. Lo **invisible** (Juan no nota nada: tiempos de espera, reintentos, cómo se lee la página, avisos que la app cierra sola) se le pasa a Claude en un solo pedido; Claude abre un PR por repo.
4. Lo **visible** (cambia lo que Juan ve o hace: cuánto dura su permiso, qué se le pide, la pantalla de Los 4) solo se propone. Espera su «Sí, hazlo» en `alma/reporte-navegacion.html` y queda una tarjeta en el Centro de mando.

## Reglas
- Mide antes y después: el reporte del día siguiente es la prueba de cada arreglo.
- Nunca guardes ni mandes texto de páginas, lo escrito, contraseñas ni códigos: la bitácora no los tiene y el reporte tampoco.
- Lo destructivo (borrar, enviar, pagar) sigue pidiendo el sí de Juan: ninguna mejora lo salta.
- Si una propuesta de ayer sigue sin hacerse y sigue siendo la que más destraba, se repite.

## Listo significa
- El reporte de ayer está en ALMA_REPORTES_NAV y se ve en Reportes › Alma app › Navegación.
- Cada propuesta dice su porqué, su efecto esperado y si es visible o invisible.
- Lo invisible ya está con Claude, y lo visible espera el sí de Juan.
