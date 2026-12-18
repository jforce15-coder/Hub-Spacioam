# Spec: Ordenar por categorías que guías con la voz
## Problema
La pantalla de Fotos de Ordenar el teléfono tiene como meta liberar espacio («Libera 2,7 GB»). Juan quiere lo contrario: que Alma entienda cómo están organizadas las cosas del usuario, se lo proponga y el usuario lo corrija con la voz; liberar espacio es solo una consecuencia del orden. Además la pantalla usa una Alma distinta a la del inicio.

## Solución
1. **Diseño de Lo que pienso** en Fotos: cielo de noche, título serif grande, subtítulo en versalitas, tarjetas claras con su punto a la izquierda, chip de estado a la derecha, botones de vidrio abajo y **la roca oficial del inicio** (la de las web apps, por roca.html) abajo a la derecha. Las animaciones de Los 4 (salen de la isla, crean y llenan las carpetas) se quedan mientras Alma ordena.
2. **Primero propone**: al ordenar, Alma arma las categorías en el teléfono (Vision: capturas, documentos, casa, comida, personas, paisajes, videos) y las muestra como tarjetas con el chip **Propuesta**. Lo que el usuario toca pasa a **Tuya**.
3. **El usuario guía** con la voz (toca a Alma o «Dímelo con tu voz») o con un toque en la tarjeta: **renombrar** («a Comida llámala Restaurantes»), **dividir por años** («divide Personas y familia por años»), **dividir en N** («divide Spacio AM en Grow, Epi, Casa y Web»), **juntar** («junta Comida con Paisajes») y **deshacer**. Una categoría dividida guarda a sus **subcategorías**; lo que Alma agrupe después cae en la que le toca (el año de la foto).
4. **Mi orden** (la taxonomía del usuario) vive en un solo lugar (CategoriasGuardadas, en el teléfono) con una sola función de lectura (CategoriasReglas.miOrden) que después usarán Archivos, Correos y Conversaciones. Al Hub solo podrá ir Mi orden (nombres y reglas), nunca fotos ni caras.
5. **Liberar espacio** queda como tarjeta secundaria al final. Nada se borra sin el sí del usuario y el de iOS.
6. **Perfil de la persona y su mapa mundi** (tinta, Juan, 17-dic-2026: «Solo la persona y nosotros como empresa podemos ver todos los perfiles»): cada persona ve el suyo y los administradores de Spacio AM ven todos; nadie más. Antes de armarlo, la persona ve un aviso claro de que la empresa lo puede ver y lo acepta; las fotos y las caras siguen solo en el teléfono y al Hub sube solo el resumen del perfil y los lugares; la persona puede borrar su perfil (T5).

7. **Categoría › año por defecto y Alma divide sola** (tinta, Juan, 18-dic-2026): de fábrica cada categoría se divide por años, con «Sin fecha» dentro; «divide en 3» sin nombres: Alma elige y pone los nombres; con nombres, esos tal cual; al terminar Alma pregunta si quiere cambiar algún nombre; **Recorrer carpetas** muestra el árbol sin fotos para cambiar lo que quiera (T1b).

## Historias de usuario
1. Como usuario, abro Fotos y veo la misma Alma del inicio, con el diseño de Lo que pienso.
2. Como usuario, toco Ordenar y veo a Los 4 armar mis categorías; al terminar las veo como tarjetas con cuántas fotos, sus fechas y el chip Propuesta.
3. Como usuario, le digo a Alma «a Comida llámala Restaurantes» y la tarjeta cambia de nombre y pasa a Tuya (también su álbum en Fotos).
4. Como usuario, digo «divide Personas y familia por años» y aparecen sus subcategorías 2024, 2025, 2026 con sus fotos; las fotos nuevas de 2027 caen solas en 2027.
5. Como usuario, digo «divide Spacio AM en Grow, Epi, Casa y Web» y aparecen 4 subcategorías vacías para llenarlas.
6. Como usuario, digo «junta Comida con Paisajes» o «deshaz» y Alma lo hace y me dice qué hizo.
7. Como usuario, lo mismo lo puedo hacer tocando una tarjeta (Renombrar · Dividir por años · Dividir en… · Juntar con…).
8. Como usuario, encuentro «Liberar espacio» al final, y nada se borra sin mi sí.
9. Como usuario, las fotos, las caras y mi voz no salen del teléfono.
10. Como usuario, antes de que Alma arme mi perfil y mi mapa mundi veo un aviso claro de que Spacio AM lo puede ver y decido si acepto; si acepto, solo yo y los administradores de Spacio AM lo vemos, y lo puedo borrar cuando quiera.

11. Como usuario, al ordenar veo cada categoría dividida por años, y las fotos sin fecha en «Sin fecha» dentro de la misma categoría; si digo «divide por meses» o «no la dividas por años», se hace como digo.
12. Como usuario, digo «divide Paisajes en 3» y Alma la divide sola, pone los nombres y me pregunta «Así quedó: … ¿Quieres cambiar algún nombre?»; si digo «divídela en 3: trabajo, familia y viajes», usa exactamente esos.
13. Como usuario, toco «Recorrer carpetas» y veo mis categorías y subcategorías en árbol, sin fotos, con cuántas hay y de cuándo, y desde ahí renombro, divido, muevo o junto.

## Tickets (rebanadas verticales)
Ver [tareas.md](tareas.md).
