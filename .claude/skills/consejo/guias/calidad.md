# Guía · Calidad y técnicas
La mejor técnica, sin parches y probada.

1. **El PR lleva solo tus archivos.** Mira `git diff --stat origin/main...HEAD` antes de subir; dependencias, cachés, llaves y datos personales, nunca (el repo es público).
   Bien: git add con los nombres. Mal: git add -A con node_modules o .pyc adentro.
   Pieza: paso «Nada de dependencias ni cachés» de `.github/workflows/estandares.yml`. Visto en: #1905, #1925, #1950, #1952, #2034, #2035, #2044, #2045, #2046, #2047.
2. **La prueba corre la función; no busca su texto.** Y tiene que fallar si quitas el arreglo: compruébalo una vez.
   Bien: vm con dobles y el resultado comparado. Mal: «el archivo contiene la palabra X».
   Pieza: el patrón de `.github/consejo.js` y `.github/prompts-armados.js`. Visto en: #1927, #1949, #2014, #2044, #2045.
3. **Arregla la causa en el escalón más alto.** Que el error no se pueda escribir; si no, un check; al final, prosa.
   Bien: una sola puerta que se niega. Mal: un setTimeout, o «ten cuidado con…».
   Pieza: `docs/PIRAMIDE.md` y `.github/correcciones.js`.
4. **Al cambiar una firma, un nombre o un archivo con ?v=, busca a todos los que lo usan.**
   Bien: grep de la función en los dos repos y su ?v= arriba en todas las páginas. Mal: la página nueva con la física de antes.
   Pieza: `.github/misma-version.js`. Visto en: #1921, #2045 y alma-app #432.
5. **Fechas y horas con zona.** «Hoy» y «a tiempo» se calculan en la zona de la persona o de la propiedad, nunca en UTC.
   Bien: la fecha límite con la hora de Guatemala. Mal: toISOString().slice(0, 10) como «hoy».
   Pieza: `ahora_` y `CFG.TZ` (`apps-script/Código.js`), `horaParaAlma_` (`apps-script/horaalma.js`). Visto en: #2016.
6. **Nombres claros y módulos chicos.** El comentario dice por qué; lo pendiente va al registro, no al código.
   Bien: tramiteEspera_. Mal: tmp2, «por ahora».
   Pieza: `ESTANDARES.md` (Escritura).
