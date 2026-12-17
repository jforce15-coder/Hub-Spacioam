# Perfil de oficio · Cocina y Música con la forma del perfil de Body Skills

Kit: construir · Registro: pjmxrpulnv649 (Alma App › Perfil de oficio) · Juan, 17-dic-2026 · Decisión 088

## Problema
Juan: «así como hicimos el perfil de usuario del app Body Skills, así deberíamos de tener para el área de cocina, para el
área de música… los skills de la persona, las herramientas, los logros obtenidos». Hoy «Mi cocina» es una lista de
herramientas y logros, y Jam Studio no tiene perfil: no se ve lo que la persona ya sabe hacer.

## Solución
Una sola pieza del Núcleo común (`js/sa-perfil-oficio.js`) pinta el perfil con la forma del perfil A de Body Skills, y
cada oficio le pasa sus datos:
- **Cocina** («Mi cocina»): Skills = técnicas y recetas que ya cocina; Herramientas = las suyas (tocar una la cambia);
  Logros = ganados y por ganar. Datos de una acción del Hub, `perfil_oficio` (`apps-script/perfiloficio.js`).
- **Música** (Jam Studio, título del encabezado o «Tu perfil» en Favoritos): Skills = seis técnicas y lo que más toca;
  Herramientas = los instrumentos (tocar uno lo abre); Logros = la lista cerrada de `js/jam-oficio.js`. Cuenta en el
  aparato; con sesión, los logros suben al Hub.

## Tinta
- Forma del perfil A (portada, foto redonda, nombre grande y nota, dos datos, pestañas con su línea, carruseles). Sin feed ni likes.
- Pestañas Skills · Herramientas · Logros. Cocina usa sus datos de #1799 (Decisión 086). Música es Jam Studio.
- Logros en el Núcleo común (`logros.js`, `sa-logros.js`).

## Niebla
- **La línea visual** de Cocina y Música: A · Cada una su línea (recomendada) · B · Cueros y cremas · C · Papel de Alma.
  Prueba «Línea del perfil» (banco 1c8k6NR1Bl-CctVqLiPiotKNgwPtlKuQt). Se aplica cambiando `ELEGIDA`.
- Instrumentos físicos de la persona como herramientas de música (no construido).
- Body Skills todavía no usa la pieza (nace con su línea `bodyskills`).

## Historias de usuario
1. Como persona que cocina, puedo abrir «Mi cocina» y ver mis técnicas, las recetas que ya cocino y cuántas veces.
2. Como persona que cocina, puedo ver mis herramientas y tocar una para cambiarla, o agregar otra.
3. Como persona que cocina, puedo ver los logros que gané y los que me faltan, con candado.
4. Como músico en Jam Studio, puedo tocar el título y ver mis técnicas, lo que más toco y mi nivel.
5. Como músico, puedo tocar un instrumento en mi perfil y se abre para tocarlo.
6. Como músico con sesión, mis logros de música quedan con mis demás logros.
7. Como Juan, puedo elegir la línea visual en Pruebas y se cambia en un solo lugar.
