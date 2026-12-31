# 088 · Perfil de oficio: el perfil de la persona en Cocina y Música, con una sola pieza
**Estado:** vigente
**Fecha:** 17-dic-2026 · **Quién decidió:** Juan (qué hace) · Claude (técnica: cómo)

## Contexto
Juan (17-dic-2026): «así como hicimos el perfil de usuario del app Body Skills, así deberíamos de tener para el área de
cocina, para el área de música… los skills de la persona, las herramientas, los logros obtenidos». La forma ya estaba
elegida (perfil A de Body Skills, 16-dic-2026): portada, foto redonda, nombre grande y nota, dos datos con ícono,
pestañas con la línea que marca la elegida y carruseles de tarjetas. Sin feed y sin likes.

## Decisión
1. **Una sola pieza del Núcleo común pinta todos los perfiles de oficio**: `js/sa-perfil-oficio.js` (`SAPerfilOficio`).
   Cada módulo le pasa su configuración (portada, retrato, datos, pestañas con grupos de tarjetas) y nada más. Las
   pestañas son siempre **Skills · Herramientas · Logros**. Body Skills la usa el día que se construya, con su línea
   `bodyskills` (cueros y cremas), sin copiarla. Un módulo puede poner un botón grande abajo, siempre a la vista (`cfg.pie`):
   en Música es «Crea tu video» (Juan, 25-dic-2026: «A · Del perfil al estudio»).
2. **La línea visual es una constante**: `ELEGIDA` en `js/sa-perfil-oficio.js` (A · Cada una su línea, B · Cueros y
   cremas, C · Papel de Alma). Juan la eligió en la prueba «Línea del perfil» (registro pjmxrpulnv649) el 17-dic-2026:
   **la C**, con un cambio. Su versión: «Me gustaría que fuera la opción C. Sin embargo, hoy me lo estás mostrando blanco,
   pero tiene también un tono como corinto o rojizo. Ese lo quiero cambiar por un beige suave, muy al estilo Apple, muy
   minimalista, muy limpio el diseño». El Papel queda: fondo `#FAF8F5`, tinta grafito `#2C2C2E`, texto suave `#6E6E73`,
   la arena `#D9C7AE` en la línea, el anillo y la barra, y un beige más hondo `#7A6548` para el texto pequeño (la arena
   sola da 1.6:1; el hondo, 5.2:1). Cocina y Música usan el Papel; Body Skills sigue en crema.
6. **Tu estilo** (Juan, 17-dic-2026: «que los usuarios pudieran, tanto en Body Skills como aquí, tener cierto nivel de
   personalización de su perfil… escojo entre las opciones ya predefinidas o puedo diseñar mi propio estilo»). Cada
   persona cambia cómo se ve SU perfil con un botón discreto junto a su foto («Tu estilo»; arriba a la derecha está la esfera de navegación) que abre una hoja desde abajo:
   - las líneas de la casa (`LINEAS`: Papel de fábrica, Crema, Cuero, Cocina de noche, Jam negro);
   - **Diseña el tuyo**: describe en palabras (o con la voz, `SAMicrofono`) y Alma devuelve un tema
     (`perfil_oficio` `que: "estilo_disenar"`; el modelo rápido de Cocina, prompt en JSON, respuesta solo JSON; si el
     tema no pasa, lo intenta una vez más diciendo por qué; como mucho 12 al día por persona, contados antes de llamar).
   Lo que se ve es siempre lo mismo: solo cambian colores (#RRGGBB), la letra (lista cerrada: Valky, Cormorant,
   Montserrat o la del sistema, las que el Hub ya carga), la forma (suave o recta), un detalle (ninguno, pespunte o luz)
   y dos textos propios (cap, máximo 40; nota, máximo 140), escapados. **Un tema es solo datos**: lo valida
   `poTemaValidar_` (bloque TEMA), que se niega a lo que no sea hex, letra de la lista o texto corto, tira lo demás y
   ajusta el texto suave y el del acento hasta 4.5:1. El bloque está igual en `js/sa-perfil-oficio.js` y en
   `apps-script/perfiloficio.js` (el cliente y el Hub; Apps Script no puede cargar un archivo de la web), y la revisión
   lo compara letra por letra. Se guarda por persona y por módulo en el Hub (`PERFIL_ESTILO:<correo>`, `que: "estilo"`)
   y viene con la respuesta de `perfil_oficio`; el aparato guarda una copia para pintar al instante. Elegir la de fábrica
   guarda `null`: si la línea de fábrica cambia, esa persona la sigue.
3. **Qué cuenta como skill** (propuesto por Claude):
   - Cocina: las **técnicas** de `CMI_TECNICAS_` (aprendida = tiene su logro `tecnica:<k>`) y las **recetas que ya
     cocina** (dominada a las 3 veces). Herramientas: las suyas (`cocinamia.js`). Datos de una sola acción del Hub:
     `perfil_oficio` (`apps-script/perfiloficio.js`).
   - Música (Jam Studio): seis técnicas que se ven al tocar (grabar a tiempo, armar capas, sacar de oído, tocar con Alma,
     explorar ritmos, guardar ideas) y lo que más toca, con su punto (Empezando · Ya suena con 30 notas · Fluida con 300).
     Herramientas: los instrumentos de Jam Studio.
4. **Música cuenta en el aparato** (`js/jam-oficio.js`, `localStorage alma_jam_oficio_v1`): Jam Studio no tiene sesión
   (Decisión 065). Solo números (cuántas notas por instrumento, cuántas pistas), nunca el audio. Con sesión, los logros
   ganados suben al Hub y quedan en los **Logros** del Núcleo común (`logros.js`, módulo `musica`); el Hub acepta solo
   las claves de la lista cerrada (`PO_MUSICA_CLAVE_`) y como mucho 5 puntos por logro.
5. **Entradas**: en Cocina, «Mi cocina» es el perfil. En Jam Studio, el título «Jam Studio» del encabezado y la fila «Tu
   perfil» de Favoritos (en pantallas de 360 px o menos el título se esconde: queda Favoritos).

## Por qué
La línea visual la eligió Juan mirando (C, con el beige en lugar del rojizo). Tu estilo da libertad sin abrir la puerta a
CSS o HTML del modelo: lo que se ve no cambia y el tema pasa por una sola validación en los dos lados.
Que los tres oficios se vean como uno solo sin tres copias que se separan con el tiempo (regla de la pirámide), y que la
línea se pueda cambiar sin tocar los módulos.

## Dónde vive
- `js/sa-perfil-oficio.js` (la pieza: montar, html, lineaDe, ELEGIDA, LINEAS)
- `js/alma-cocina-mia.js` (perfilCfg, pintarMia) y `alma/cocina.html`
- `js/jam-oficio.js` (anotar, LOGROS, cfg, abrir) y `alma/musica-estudio.html`
- `apps-script/perfiloficio.js` (perfilOficioApi_, PO_MUSICA_CLAVE_), `apps-script/logros.js` (LOGROS_MODULOS_) y la ruta en `apps-script/Código.js`
- `.github/perfil-oficio.js` (la revisión, con dobles: la línea de Juan, el bloque TEMA igual en los dos lados, la
  validación, el guardado por persona y módulo, el reintento y el límite del día)

## Lo que no se toca
- No copies el HTML ni el CSS del perfil a un módulo: pásale la configuración a `SAPerfilOficio.montar`.
- No pongas en una tarjeta una foto que no pase `fotoOk` (solo data:image o rutas del Hub) ni atributos que no sean `data-*`.
- No agregues un logro de música solo en la página: va en `LOGROS` de `js/jam-oficio.js` y en `PO_MUSICA_CLAVE_` del Hub
  (lo revisa `.github/perfil-oficio.js`).
- No guardes en el Hub lo que se toca en Jam Studio: solo los logros ganados, con sesión.
- No dejes que el modelo devuelva CSS, HTML ni una letra fuera de la lista: todo tema pasa por `poTemaValidar_` antes de
  guardarse y antes de pintarse. Si cambias el bloque TEMA, cámbialo en los dos archivos.
- No le cambies a nadie su estilo desde el código: cambiar `ELEGIDA` o el Papel mueve solo a quien está en «de fábrica».
