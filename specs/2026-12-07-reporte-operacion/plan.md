# Plan: reporte-operacion
**Archivos:**
- `apps-script/reporteoperacion.js` (nuevo): una función pura por indicador (`ropCancelaciones_`, `ropSinRespuesta_`, `ropPreguntas_`, `ropPromesas_`, `ropSinEntrar_`, `ropLimpiezaHuesped_`, `ropEquipoLimpieza_`, `ropDanios_`, `ropConsultas_`), la suma del mes (`ropMesDe_`), la página (`ropHtml_`), el análisis con su filtro de números (`ropAnalisis_`, `ropAnalisisLimpio_`), la lectura de las fuentes (`ropFuentesDia_`), el armado (`ropArmarDia_`, `ropArmarMes_`), la vuelta de cada hora (`ropSiToca_` → disparador de una vez `reporteOperacion`) y el robot (`ropRobot_`).
- `apps-script/reportes.js`: dos reportes de siempre nuevos (`operacion-dia`, `operacion-mes`, Spacio AM › Operación) cuyas entregas salen de su fila en ALMA_REPORTES_LISTA; cada entrega puede llevar nombre («Ayer, sábado 6 de diciembre») y se reemplaza si se vuelve a armar el mismo día; no se pueden volver recurrentes (ya llegan solos).
- `apps-script/Código.js`: `ropSiToca_()` en `aprender`; robot `reporte_operacion`; `ropAnalisis_` en `FUNC_IA_` (el Gasto de Alma lo cuenta como «Reporte de la operación · análisis»).
- `.github/reporte-operacion.js` (nuevo) + su paso en `estandares.yml`; `.github/reportes.js` (los dos fijos nuevos).
- `docs/GLOSARIO.md`: «Reporte de la operación».
**Datos:** hoja nueva ALMA_OPERACION_DIAS (periodo, tipo, creado, datos JSON, página) del libro privado: un renglón por día y uno por mes. El mes suma los días guardados. Las páginas van a ALMA_PAGINAS sin vencer (como todo reporte). Propiedad del script ROP_HECHO (el último día armado).
**Contra la constitución:**
1. Juan decide: lo que estaba en niebla (hora, umbral de «tarde», «a tiempo») queda como un número y va a Juan como pregunta.
2. Glosario: «Reporte de la operación» entra; usa Promesa al huésped, Consulta, Formulario de limpieza, Copia de Epi, Reportes.
3. Pregunta primero: máximo 3, con recomendación, sin parar la construcción.
4. Visual: la página sigue la forma de las demás de Reportes (tarjetas, número grande, detalle plegable).
5. Rebanada vertical: hoja + Apps Script + pantalla (Reportes) en un PR.
6. Pirámide: los números no se pueden inventar (los cuenta el código; el análisis se descarta si trae un número ajeno) y hay revisión con dobles.
7. PR chico con prueba: revisión en estandares.yml, captura con datos inventados.
8. Repo público: solo datos inventados en pruebas, spec y capturas.
9. Registro: proyecto pjmxdepml8454.
**Riesgos y cómo se cuidan:**
- Tiempo de ejecución: no corre dentro de `aprender` (que ya hace mucho); `aprender` solo programa un disparador de una vez y el armado corre en su propia ejecución. Si falla, se vuelve a programar a la hora siguiente (hasta las 22:00).
- Fuentes lentas o caídas: cada fuente va en su try; la que falla deja su indicador «sin dato todavía».
- Cupo de Google: Hospitable 1 lectura (con caché), Epi 1 getAll + hasta 10 getReport, la hoja ALMA_LOG por bloques desde el final.
- Datos de huéspedes: solo el nombre de pila y la propiedad en el detalle; la página vive en la hoja privada; la IA recibe solo números y nombres de propiedades.
