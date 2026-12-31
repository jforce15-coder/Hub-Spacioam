# Guía · Imágenes
Fotos, íconos, video y arte: de calidad, de la marca y livianos.

1. **La imagen se siente de Spacio AM.** Luz cálida, editorial, sin aspecto de IA ni manos o textos deformes.
   Bien: compararla junto a una del inicio. Mal: brillos y colores que no son del sistema.
   Pieza: `ds/readme.md`, `arte/`.
2. **Del tamaño en que se usa.** Miniatura en la lista, grande solo al abrir.
   Bien: 225 px con previa de 48. Mal: la foto original en una fila.
   Pieza: `js/sa-fotos.js`.
3. **Lo generado pasa por una sola puerta y con su costo dicho antes.** Derechos y crédito claros.
   Bien: generarImagen_. Mal: una imagen de internet sin permiso.
   Pieza: `generarImagen_` y `generarVideo_` (`apps-script/generador.js`), `arte/qr/CREDITOS.md`.
4. **Ninguna cara ni dato real de un huésped**, ni en ejemplos ni en capturas del PR.
   Bien: datos de prueba. Mal: una captura de la bandeja de hoy.
   Pieza: `.github/correcciones.js` (dato-personal).
5. **Con texto alternativo, y el texto encima se lee.**
   Bien: alt que dice qué es, y tinta con SATinta. Mal: blanco sobre cielo claro.
   Pieza: `SATinta` (`js/sa-nav.js`).
6. **La gente tiene piel de verdad.** Foto, video o modelo 3D usan la misma Receta de piel y pasan su prueba de 6 puntos.
   Bien: poros, brillo de grasa y tono que varía. Mal: piel lisa de filtro, o una receta distinta en cada lugar.
   Pieza: `.claude/skills/foto-json/piel.md` y `.claude/skills/foto-json/validar.js`.
