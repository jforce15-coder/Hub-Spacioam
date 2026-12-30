# 251 · Precios vive en su propio proyecto: nace fuera del Hub y se enciende como biblioteca, igual que el Kindle

**Estado:** vigente
**Fecha:** 30-dic-2026 · **Quién decidió:** Juan (separar las funciones del Hub, 25-dic-2026; el tope de 5 MB no se sube) · Claude (técnica: cómo) · crear el proyecto y encenderlo esperan el sí de Juan

## Contexto
Precios del día (Decisión 248) y las Señales de demanda (Decisión 250) son código nuevo, y el Hub ya está a unos 20 KB de
su tope de 5 MB (Decisión 021). Con Precios adentro el Hub subiría 5,07 MB: no cabe. Juan ya había decidido el camino el
25-dic-2026: separar las funciones del Hub en proyectos independientes, empezando por el Kindle (Decisión 207).

El Kindle pudo nacer **apagado y adentro** del Hub, porque ya vivía ahí. Precios no puede: adentro no cabe, y encendido
necesita un proyecto de Google que todavía no existe (crearlo es de Juan). Hacía falta un tercer estado.

## Decisión
- **Precios es una parte aparte** («precios» de `traslado/proyectos.json`, biblioteca «PreciosAparte»): el motor, las reglas, las
  señales y sus recolectores. La frontera es una lista cerrada (precios.json, en la carpeta traslado/aparte/): 4 archivos, 28
  cosas que usa del Hub y 13 que el Hub usa de él. El código sigue en `apps-script/`; lo reparte `traslado/aparte.js` al publicar.
- **Nace «fuera»:** `"aparte": { "precios": "fuera" }` en `hub`. Sus archivos no suben al Hub ni a ningún otro lado, y en el Hub
  queda el puente con cada función de Precios respondiendo `{ ok: false, apagado: true }`, sin tirar. Unir no crea nada en
  Google y el Hub mide lo que de verdad sube.
- **Se enciende como el Kindle:** `"precios": true`, solo con su proyecto creado (`biblioteca_id`) y `sincronizar: true`.
  Volver a «fuera» lo apaga entero. `false` (todo junto) ya no sirve: pasa el tope, y la revisión de tamaño lo frena.
- **Los activadores viven en el Hub** (`apps-script/preciospuerta.js`): Google los crea y los llama por nombre solo en el
  proyecto que recibe. La puerta programa y quita los dos disparos; cuándo toca, el cupo y la corrida son de Precios.
- **Alma no gana un nombre de herramienta.** El ensayo y anotar una señal van dentro de `precio_por_noche`, con `que` = «ensayo»
  o «senal». Un nombre más en su lista se paga en cada turno, y los topes del prompt no se suben (Decisión 014).
- **Una sola regla entre fuentes:** el motor junta las señales con `pseCombinar_` (las de `TODO` cuentan junto con las de la
  zona) y no vuelve a descontar una «probable», que la hoja ya trae con un nivel menos.
- **Dos pestañas con dos nombres:** `ALMA_PRECIOS_CONFIG` es la de propiedades (el motor); la de los recolectores de señales
  es `ALMA_PRECIOS_FUENTES`.

## Por qué
- **Biblioteca y no otro servidor:** Precios lee 28 cosas del Hub (las hojas, Hospitable, el cupo, el candado, quién es el
  principal). Por internet serían más vueltas, un secreto más y las Propiedades mudadas. Así no se muda ningún dato.
- **«Fuera» y no un PR que espera a Google:** con el ajuste apagado el código no cabe, y encendido sin biblioteca el Hub
  entero deja de publicarse. «Fuera» deja unir hoy sin crear nada y sin tocar el tope.
- **El motor y las señales van juntos:** el motor usa la regla de las señales; separados cruzarían el puente en cada noche.
- **Lo que no se sabe todavía:** lo mismo que con el Kindle. Si Google carga la biblioteca en cada ejecución o solo cuando
  se usa. `aprender` pregunta cada hora si toca, así que la carga cada hora. Se mide al encender (specs/2026-12-29-precios-del-dia/encender.md).

## Lo que no se toca
- Un archivo de Precios nuevo va en `archivos` de la frontera. El tope de lo que se queda en el Hub solo baja.
- La biblioteca nunca usa sus propias Propiedades, caché, candado, ScriptApp ni Session: los da el Hub por el puente.
- Un activador (`newTrigger`) nunca va en un archivo de Precios: va en la puerta, con su nombre escrito.
- Ningún archivo de Precios escribe en Hospitable: cada llamada es `hosp_('get', …)` (hay un check).
- Encender pide `biblioteca_id` y `sincronizar: true`; encendida sale solo de main. En Google, solo alma@ es editor de ese
  proyecto: su código corre con los permisos del Hub y lee sus Propiedades. No borres ese proyecto con el ajuste encendido.
- Con «fuera», `sincronizar: true` solo si el proyecto ya existe: si no, unir lo crearía solo.
- Al hacer el corte de la Decisión 165, el ajuste de Precios se pone también en `hub-vivo`.
- El tope de 5 MB del Hub y los topes del prompt no se suben.

## Dónde vive
- `traslado/aparte.js` (reparte, arma el puente y el estado «fuera»)
- la frontera: precios.json, en la carpeta traslado/aparte/
- `apps-script/preciospuerta.js` (los activadores, en el Hub)
- `apps-script/preciosdia.js` · `apps-script/preciossenales.js` (cuándo toca programar)
- `apps-script/agente.js` (las dos funciones de Alma dentro de precio_por_noche)
- `.github/precios-aparte.js` (las pruebas)
