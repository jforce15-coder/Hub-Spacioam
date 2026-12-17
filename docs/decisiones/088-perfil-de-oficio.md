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
   `bodyskills` (cueros y cremas), sin copiarla.
2. **La línea visual es una constante**: `ELEGIDA` en `js/sa-perfil-oficio.js` (A · Cada una su línea, B · Cueros y
   cremas, C · Papel de Alma). Juan la elige en la prueba «Línea del perfil» (registro pjmxrpulnv649); al elegir se cambia
   solo esa letra. Mientras, la A (la recomendada).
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
La línea visual espera la elección de Juan en Pruebas; mientras, la A.
Que los tres oficios se vean como uno solo sin tres copias que se separan con el tiempo (regla de la pirámide), y que la
línea se pueda cambiar sin tocar los módulos.

## Dónde vive
- `js/sa-perfil-oficio.js` (la pieza: montar, html, lineaDe, ELEGIDA, LINEAS)
- `js/alma-cocina-mia.js` (perfilCfg, pintarMia) y `alma/cocina.html`
- `js/jam-oficio.js` (anotar, LOGROS, cfg, abrir) y `alma/musica-estudio.html`
- `apps-script/perfiloficio.js` (perfilOficioApi_, PO_MUSICA_CLAVE_), `apps-script/logros.js` (LOGROS_MODULOS_) y la ruta en `apps-script/Código.js`
- `.github/perfil-oficio.js` (la revisión, con dobles)

## Lo que no se toca
- No copies el HTML ni el CSS del perfil a un módulo: pásale la configuración a `SAPerfilOficio.montar`.
- No pongas en una tarjeta una foto que no pase `fotoOk` (solo data:image o rutas del Hub) ni atributos que no sean `data-*`.
- No agregues un logro de música solo en la página: va en `LOGROS` de `js/jam-oficio.js` y en `PO_MUSICA_CLAVE_` del Hub
  (lo revisa `.github/perfil-oficio.js`).
- No guardes en el Hub lo que se toca en Jam Studio: solo los logros ganados, con sesión.
