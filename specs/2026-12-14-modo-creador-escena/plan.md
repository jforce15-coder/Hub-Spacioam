# Plan: modo-creador-escena

**Archivos:**
- `js/creador-lapiz.js` (nuevo): el único dibujante. `panel(json)`, `tarjeta(json, opc)`, `hoja(personaje, opc)`,
  `validarEscena`, `validarPanel`, `validarPersonaje`, `tope(paneles)` (2:00), `aplicarCambios(escena, cambios)`.
  Funciona en el navegador y en node (su prueba).
- `.github/creador-lapiz.js` (nuevo) + paso en `estandares.yml`: mismo JSON → mismo SVG; lápiz azul, grises y tarjeta;
  lo mal hecho se rechaza con un mensaje que dice qué hacer; el tope de 2:00; la tarjeta mixta (TU VIDEO · POR GENERAR); nadie
  más escribe SVG del creador; la llamada a Claude pasa por la escalera y el prompt va en JSON.
- `apps-script/creador.js` (nuevo): acciones `creador`, `creadorDescribir`, `creadorFotos`, `creadorNueva`; robot
  `creador_probar` (la prueba real del costo). Router en `apps-script/Código.js`.
- `alma/creador.html` (nueva): Tu material → Tablero de corcho, hoja de personaje, Describir (SAMicrofono), contador y tira de pasos.
- `docs/GLOSARIO.md`: Modo creador, Escena, Storyboard, Panel, Tablero de corcho, Hoja de personaje, Tu material, Por generar.
- alma-app: `Alma/CreadorCamaraReglas.swift` + `Pruebas/CreadorCamara/main.swift` + paso en `testflight.yml`;
  `Alma/CamaraEnVivo.swift` (botón Creador), `Alma/CreadorCamara.swift` (la vista: PanelWeb + fotos clave del rollo),
  `Alma/PanelAlma.swift` (PanelWeb pasa el material al cargar).

**Datos:** Drive de alma@, carpeta privada «Modo creador» (escena-<id>.json y las fotos clave JPG chicas); su id en la
propiedad CREADOR_CARPETA. Modelo en la propiedad CREADOR_MODELO (de fábrica el escalón medio del Modo Creator).

**Contra la constitución:** 1) todo lo de Juan es tinta; 2) palabras nuevas al glosario; 3) sin preguntas abiertas;
4) lo visual ya se eligió mirando (banco A); 5) cada tarea toca pantalla + Apps Script + Drive; 6) pirámide: un solo
dibujante y el tope de 2:00 en código, con su check; 7) PR con Evidencia y Cómo probarlo; 8) nada personal en el repo ni en
el banco (escena inventada, material dibujado); 9) registro pjmxnc57n8715.

**Riesgos y cómo se cuidan:** el JSON de Claude viene mal → validador con mensajes y una vuelta de corrección; la escena se
pasa de 2:00 → `tope()` recorta y avisa; iPhone lento con muchas tarjetas → el grano es una imagen, sin filtros vivos y sin
bucles de animación; material privado → solo fotos clave chicas viajan, privadas en Drive.
