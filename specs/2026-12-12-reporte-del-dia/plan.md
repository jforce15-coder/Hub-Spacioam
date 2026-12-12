# Plan: reporte-del-dia
**Archivos:** `apps-script/reportedia.js` (nuevo: funciones puras por parte, fuentes, hoja, disparador y robot), `apps-script/Código.js` (aprender llama `rddSiToca_`; robot `reporte_dia`), `apps-script/claudioapi.js` (anota lo de cada día en CLAUDIO_API_DIAS), `.github/reporte-dia.js` (check con dobles) y su paso en `estandares.yml`, `docs/GLOSARIO.md` (Reporte del día, Prorrateado, Pago único). Rebanada 2: el banco A · B · C (fuera del repo, en Pruebas). Rebanada 3, cuando Juan elija: la página y su tarjeta (REP_FIJOS_ de reportes.js con hoja: true, como el Reporte de la operación).
**Datos:** hoja privada GASTO_DIAS (una fila por día: total, por clase, medido, prorrateado, pagos, incompleto, faltan, llamadas, minutos y el día completo en JSON); propiedades GASTO_PLANES (de siempre), CLAUDIO_API_DIAS (nueva) y RDD_HECHO (estado del disparador). Fuentes: IA_USO, la lista de conversaciones de ElevenLabs (una lectura por rango, sin abrir cada una).
**Contra la constitución:**
1. Juan decide: la página espera su elección; los hechos (fuentes, montos, días) los averiguó el código.
2. Glosario: tres palabras nuevas en el mismo PR.
3. Una pregunta a la vez: la del pago único va con su opción recomendada.
4. Lo visual se decide mirando: banco A · B · C antes de construir la página.
5. Rebanadas verticales: la 1 (datos + disparador + hoja + check) sirve sola y se prueba con el robot.
6. Pirámide: la consistencia con Gasto de Alma y el «nunca cero» los revisa el check.
7. PR chico con prueba: check con dobles, `/verify`.
8. Repo público: ningún monto en el código, el PR, el banco ni specs/ (el check busca montos en el código).
9. Registro: proyecto pjmxky3zpf724.
**Riesgos y cómo se cuidan:** ElevenLabs y Google: una sola lectura por rango y el disparador va aparte de aprender (cupo). IA_USO grande: se leen las últimas 60 000 filas como en gasto.js; lo que no se leyó entero dice «sin dato». Sheets vuelve fecha el texto del día: se guarda con «'» y se lee normalizado.
