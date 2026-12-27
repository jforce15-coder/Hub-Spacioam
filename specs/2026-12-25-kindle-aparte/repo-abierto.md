# Lo que falta para pasar el Kindle a su repo abierto
Nada de esto está hecho y no se creó ningún repo. Decisión 207 (docs/decisiones/207-kindle-aparte.md).

1. **Sacar lo nuestro del código.** El código de los 21 archivos nombra 261 veces cosas nuestras (marca, direcciones, ciudades, un nombre).
   La revisión solo deja que baje; al llegar a 0 está listo. También los comentarios y `kindle/` (KOReader, instalador y Worker).
2. **Que lo dé quien lo instala.** El puente ya dice las 55 cosas. De ellas, música, Casa, Lectura y «Hoy en Spacio» pasan a opcionales:
   sin ellas, esa pantalla no sale. Lo demás (candado, internet, hora, permisos) lleva una versión sencilla propia.
3. **Una puerta propia.** Un `doGet` y un `doPost` para quien lo use sin el Hub.
4. **Historia limpia.** El repo nace con una copia, nunca con la historia del Hub.
5. **Elegir la licencia.** Es de Juan. El complemento corre adentro de KOReader (AGPL-3.0): lo natural es esa misma para `tablero.koplugin`.
6. `node traslado/aparte.js kindle --exportar <carpeta>` ya deja el proyecto de Apps Script armado.

## Piezas de terceros
| Pieza | Cómo se usa | Licencia |
|---|---|---|
| KOReader | Se baja de su release; el complemento corre adentro | AGPL-3.0 (falta confirmarla en la versión fijada) |
| FBInk | Se usa el que ya está en el Kindle | GPL-3.0 o posterior (falta confirmarla) |
| Inter, Bebas Neue, Instrument Serif, Lora | Sus contornos van en `kindle/letras.json` | SIL OFL 1.1 (anotada en `kindleletras.js`); falta incluir su texto |
| KUAL, MRPI | Se bajan aparte, con suma fijada | **Sin confirmar**: no redistribuir, solo enlazar |
| WinterBreak2 y el jailbreak 5.4 | Se bajan aparte; nunca van en el repo | **Sin confirmar**: no redistribuir, solo enlazar |
| Certificados de curl.se | Se bajan aparte | MPL-2.0 (falta confirmarla) |
| Obras del Art Institute of Chicago | Por su API; solo las de dominio público | La obra, dominio público; revisar las condiciones de la API |
| Open Library, Google Books | Portadas por su API | Condiciones de cada servicio; las portadas no se guardan en el repo |
| Código QR | Escrito aquí según la norma | Nuestro |
