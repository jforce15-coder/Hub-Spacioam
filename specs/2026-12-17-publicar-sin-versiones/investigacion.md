# Investigación: publicar-sin-versiones
Idea: el truco de la **biblioteca en modo desarrollo**. Una **cáscara** se publica una sola vez como app web. Solo trae doGet,
doPost y los activadores, y llama a la **biblioteca** con el código real (`developmentMode: true`). Como la cáscara corre
como alma@, que es dueña de la biblioteca, usa siempre el código guardado (HEAD). Publicar sería solo subir el contenido,
sin versión y sin implementación nueva.

**Prueba 1 (17-dic-2026, cuenta alma@, dos proyectos desechables creados con el Mudador desde la rama claude/prueba-sin-versiones):**
- **Biblioteca:** función pública `hola()` más 6 archivos de relleno (~6 MB, lo que pesa el Hub).
- **Cáscara:** `doGet`/`doPost` que llaman a `Real.hola()`, con `"version": "0", "developmentMode": true`.

| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿La cáscara sirve el código nuevo sin versión nueva? | **Sí.** Cáscara en su versión 1 sin tocar. La biblioteca cambió de «A» a «B» y la cáscara respondió `"codigo":"B"` (3 de 3 llamadas). Luego, de «B» a «C»: respondió `"codigo":"C"`. En «estado», la cáscara seguía en la versión 1. | curl a /exec de la cáscara; acción «estado» del Mudador |
| ¿Funciona sin iniciar sesión (como el Hub, «cualquiera»)? | Sí. curl sin sesión devolvió 200, con el código de la biblioteca. | curl |
| ¿Es más lenta? | No se vio más lenta. 10 POST alternados: mismo código directo, mediana 5,85 s (3,19 a 8,92); por la cáscara, mediana 3,49 s (2,69 a 4,60). La primera llamada en frío: 7,5 s directo y 4,1 s por la cáscara. | curl -w time_total |
| ¿Qué entradas hacen falta? | Desde la cáscara solo se pueden llamar funciones públicas de la biblioteca (las que terminan en `_` son privadas). El Hub necesita doGet, doPost y los handlers de sus activadores. Hay 21 con nombre fijo (aprender, procesarCola, reporteDia…) y otros salen de constantes (BCAL_FN_, CUATRO_L_TIC_FN_, ENVIO_ESPERA_DISPARADOR_). No usa google.script.run, y HtmlService aparece en 2 archivos. | grep sobre apps-script/ de main |
| ¿Qué ve la biblioteca? | `ScriptApp.getScriptId()` dentro de la biblioteca devuelve el id de la **cáscara**. La caché del script de la biblioteca es suya, porque la cáscara no ve lo que la biblioteca guardó. LockService responde bien. | curl `?recursos=1` |
| ¿Y las Propiedades del script? | **Sin probar**: leerlas pide permiso (script.storage) y alma@ tiene que autorizarlo una vez. Según la guía de Google, las Propiedades del script y el candado creados en la biblioteca son los de la biblioteca. El Hub las usa en 749 lugares. | developers.google.com/apps-script/guides/libraries (tabla «Resource scoping») |
| ¿Y los activadores? | **Sin probar**, por el mismo permiso. El activador vive en la cáscara y corre como alma@, así que también usaría la HEAD. Su función tiene que existir en la cáscara. | guía de bibliotecas; manifiesto `developmentMode` |
| ¿Y los servicios avanzados (Gmail, People, Calendar)? | Van en el manifiesto de la biblioteca, que es donde corre el código. Sin probar. | apps-script/appsscript.json |

**Lo parecido que ya hicimos:** el traslado a alma@ (docs/specs/traslado-workspace.md). Ahí el Mudador ya crea proyectos, sube código y copia Propiedades con la acción «traer».
**Lo que contradice la idea:** Google presenta el modo desarrollo como algo para probar, no para producción. Además, no hay foto fija: lo que se sube queda vivo al instante y se vuelve atrás subiendo lo anterior desde git.
