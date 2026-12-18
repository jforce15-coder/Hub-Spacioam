# Plan: jam-en-vivo (parte 1 · T2 y T3 de specs/2026-12-14-jam-studio)
**Pedido:** construir el En vivo de Jam Studio con lo que Juan ya eligió (forma C · Escenario, graba por defecto, la isla
dice «● En vivo · Grabando», apagar la cámara, aviso de que se graba al pedir unirse, aprobación, tempo y tono con candado).
**Archivos:** js/jam-vivo-reglas.js (reglas puras), js/jam-vivo.js (pantalla, red y grabación), alma/musica-estudio.html
(botón, caja, Estudio ampliado con audio/salida/bpm/tono/candado y el cargador fuera de la app aparte), apps-script/jamvivo.js
y Código.js (5 acciones + robot jam_vivo_lista), .github/jam-vivo.js (check nuevo), .github/jam-aparte.js (punto 6),
estandares.yml, Decisión 121, glosario, mapa de funciones.
**Datos:** hoja privada ALMA_JAM_VIVO (id, codigo, reunion, creada, actualizada, anfitrion, estado, personas). La grabación,
en la hoja de reuniones de la Sala y la carpeta privada REUNION_CARPETA.
**Contra la constitución:** repo público sin nombres ni textos de una sesión; una sola entrada de la isla (AlmaIsla.estado);
la app aparte no cambia; la pirámide (las reglas que Juan eligió las cuida un check).
**Riesgos:** dos redes muy cerradas sin TURN pueden no verse (igual que la Sala); con bocina sin audífonos puede haber eco;
el Apps Script nuevo se publica al unir.
**Parte 2 (otro PR):** T4 Moments de la sesión en cámara lenta y T5 libro de la sesión.
