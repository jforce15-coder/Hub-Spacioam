# 258 · Reportes y Pruebas son partes aparte del Hub: nacen apagadas y, encendidas, le devuelven más de 200 KB
**Estado:** vigente
**Fecha:** 31-dic-2026 · **Quién decidió:** Juan (separar las funciones del Hub, 25-dic-2026; el tope de 5 MB no se sube) · Claude (técnica: cuáles y cómo) · crear el proyecto de Reportes y encenderla: Juan, 31-dic-2026 («Hazlo tú»); Pruebas espera su sí

## Contexto
El Hub sube 4,99 MB y su tope son 5 (Decisión 021): quedaban 6 KB, y cualquier cambio en `apps-script/` ponía roja la revisión de
tamaño. Hacían falta al menos 150 KB de margen sin subir el tope. Se midió antes de elegir, con lo que de verdad sube (compactado y
acortado):
- **Código que nadie llama:** 23 funciones y valores privados sin ningún uso, 5,7 KB en el repo (unos 3 KB subidos). No alcanza.
  Se borró `accionCrear_`; casi todas las demás las usa alguna prueba, y lo que pesan no cambia nada.
- **Datos grandes sueltos:** no hay; la línea más larga mide 10 KB.
- **Funciones apagadas:** Precios y la Oferta ya están fuera (Decisiones 251 y 257); no queda otra grande.
- **Familias vivas** (KB subidos · cosas que usa del Hub · cosas que el Hub usa de ella): Los 4, 181 · 116 · 66; Claudio, 159 · 157 · 90;
  Pruebas, 125 · 56 · 37; Lectura, 116 · 29 · 31; Tarjetas, 115 · 84 · 81; Reportes, 113 · 64 · 36; la voz, 271 · 322 · 164.

Ninguna familia sola da 150 KB con poco riesgo. Los 4 llevan los topes de gasto y las pestañas de Juan y se usan en cada apertura de
la app; Claudio toca las llaves de GitHub; la voz, las llamadas. La Lectura de la semana usa 11 cosas del Kindle, que ya vive aparte:
su frontera cambiaría según el Kindle esté encendido o no (y la Decisión 207 ya la dejó en el Hub).

## Decisión
- **Reportes** (operación, día, mes, llamadas, navegación, Reporte vivo y la pestaña Reportes: 7 archivos) y **Pruebas** (Prueba
  guiada, historial, prueba visual, registro de pruebas, lista para la sesión y Prueba A/B: 6 archivos) son **partes aparte**, con el mecanismo del Kindle
  (Decisión 207): su frontera en `traslado/aparte/reportes.json` y `traslado/aparte/pruebas.json`, y su proyecto en
  `traslado/proyectos.json`. Son las dos familias frías (corren una vez al día, o cuando Juan prueba algo), sin dinero,
  sesiones ni mensajes a terceros adentro, y no guardan ninguna llave: todo eso lo siguen haciendo funciones del Hub, que les llegan por el puente.
- **Nacen apagadas:** `"reportes": false, "pruebas": false` en `aparte` del proyecto `hub`, con `sincronizar: false`. Unir no crea
  nada en Google y el Hub publica lo mismo que antes. **El peso baja al encenderlas, no al unir.**
- **Encendidas, el Hub baja unos 225 KB** (Reportes, unos 106; Pruebas, unos 119): de 6 KB de margen a unos 230.
- **Los activadores viven en el Hub**, en `apps-script/reportespuerta.js` (reporteDia, reporteOperacion) y
  `apps-script/pruebaspuerta.js` (pruebaAbHora, pruebasCerrar): Google los crea y los llama por nombre solo en el proyecto que
  recibe. La corrida de cada uno sigue en su archivo de siempre (`rddCorrida_`, `ropCorrida_`, `pabHora_`, `pruebasCierre_`).
- **Una fecha se mira por su tipo, no con `instanceof`:** cada proyecto de Apps Script tiene su propio `Date`, y una fecha que
  llega del otro lado (la celda de una hoja que leyó el Hub) no pasa `instanceof Date`. En los archivos de estas partes va
  `Object.prototype.toString.call(v) === '[object Date]'`, que da lo mismo junto y separado. Por lo mismo, la hora de un activador
  cruza en milisegundos (`pruebasCerrarEn_`).
- **Un valor del otro lado no se cambia desde la parte:** Pruebas suelta la lectura de microproyectos con `microOlvidar_()`.
- **El aviso de tamaño lo dice:** con menos de 150 KB de margen, `.github/tamano-apps-script.js` nombra las partes que ya están
  declaradas y siguen adentro.

## Cómo se encienden (con el sí de Juan; los mismos pasos del Kindle, una por una, primero Reportes)
1. **Antes, medir:** 10 GET vacíos al Hub, espaciados, y la mediana.
2. **Crear el proyecto:** workflow «Traslado a Workspace», `proyecto` = `reportes`, con `crear` marcado. Debería decir `creado` y
   `subido`, sin `version`. En Google, en Compartir, comprobar que **solo alma@ es editor** y que el acceso es «Restringido».
3. **Un solo PR de encendido** en `traslado/proyectos.json`: su id en `reportes.biblioteca_id`, `sincronizar: true` y `"reportes": true`
   en `aparte` de `hub`, los tres juntos. Al unir sube la biblioteca y después el Hub; si la biblioteca no sube, el Hub no se publica y
   sigue el de antes. (Eran dos PR; la revisión no acepta «apagada y sincronizando», y juntos es igual de seguro.)
4. **Mirar el workflow:** «Traslado a Workspace» en verde, primero `reportes` y después `hub`.
5. **Probar enseguida:** el robot `reporte_dia` y `reporte_operacion` con `ver`, la pestaña Reportes del Centro de mando, que al
   día siguiente lleguen los dos reportes de la mañana, y otra vez los 10 GET vacíos.
6. **Si algo falla o el Hub va más lento:** `"reportes": false` y unir. Solo cabe mientras el Hub no haya gastado el espacio
   ganado: por eso primero se mide y después se gasta.
7. Lo mismo con `pruebas` (probar: Alma › Pruebas abre, una prueba guiada de punta a punta, `pruebas_para_juan`).

## Por qué
- **Biblioteca y no «fuera»:** «fuera» apaga la función (sirve para lo que nace apagado, como Precios). Estas están vivas.
- **Biblioteca y no otro servidor:** entre las dos leen 120 cosas del Hub (hojas, el registro, el cupo, quién es el principal).
  Así no se muda ningún dato ni se pide un permiso nuevo.
- **Dos partes y no una grande:** cada una se enciende, se mide y se apaga sola. Si una da problemas, la otra no se entera.
- **Medido el 31-dic-2026, antes de encender Reportes:** 10 GET vacíos, mediana 5,2 s (de 4,5 a 7,0).
- **Lo que no se sabe todavía:** lo mismo que con el Kindle: cuánto le cuesta a Google cargar una biblioteca más. Se mide en el paso 5.

## Lo que no se toca
- Un archivo nuevo de Reportes o de Pruebas va en `archivos` de su frontera. El tope de lo que se queda (la puerta) solo baja.
- La biblioteca nunca usa sus propias Propiedades, caché, candado, ScriptApp ni Session: los da el Hub por el puente.
- Un activador (`newTrigger`) nunca va en un archivo de la parte: va en su puerta, con su nombre escrito.
- Nada de `instanceof` en los archivos de la parte.
- Encender pide `biblioteca_id` y `sincronizar: true`; encendida sale solo de main. No borres ese proyecto en Google con el ajuste
  encendido. Al hacer el corte de la Decisión 165, el ajuste se pone también en `hub-vivo`.
- El tope de 5 MB del Hub no se sube (Decisión 021).

## Dónde vive
- las dos fronteras: reportes.json y pruebas.json, en la carpeta traslado/aparte/ (las reparte el mecanismo de la Decisión 207, sin cambios)
- `apps-script/reportespuerta.js` · `apps-script/pruebaspuerta.js` (los activadores, en el Hub)
- `.github/partes-aparte.js` (las pruebas: separado responde igual que junto, con dobles) y `.github/tamano-apps-script.js`
