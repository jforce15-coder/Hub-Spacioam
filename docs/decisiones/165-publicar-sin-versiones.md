# 165 · Publicar el Hub sin versiones: una Entrada fija publicada una vez y el Código vivo en modo desarrollo
**Estado:** vigente
**Fecha:** 22-dic-2026 · **Quién decidió:** Claude (técnica: cómo), pedido de Juan por Alma · el corte espera el sí de Juan

## Contexto
Cada publicación del Hub crea una versión de Apps Script. Google guarda hasta 200 por proyecto y su API no deja borrarlas:
al llegar a 200 la publicación se traba (8-dic-2026) hasta que Juan las borra a mano en el editor. Con varias uniones al
día, eso pasa cada pocas semanas. La prueba 1 (17-dic-2026, specs/2026-12-17-publicar-sin-versiones/investigacion.md)
mostró que una app web publicada una sola vez que usa una biblioteca en modo desarrollo sirve el código nuevo de la
biblioteca sin versión nueva, y no es más lenta.

## Decisión
- El proyecto «hub» de hoy se queda como **Entrada fija del Hub**: la misma dirección /exec, la misma app web y los mismos
  activadores. Solo tiene doGet, doPost y una función por activador, y cada una reenvía al Código vivo
  (`entrada-fija/hub/`, lo arma `traslado/entrada-fija.js`). Se publica una vez y vuelve a publicarse solo si cambia su lista.
- El código real pasa al **Código vivo del Hub**: una biblioteca nueva en alma@ (proyecto «hub-vivo» de
  `traslado/proyectos.json`, `biblioteca: true`), que la Entrada fija usa con `version: "0"` y `developmentMode: true`.
- El Mudador gana la acción **«subir»**: solo `PUT /content`, nunca `/versions` ni `/deployments`. Un proyecto subido queda
  marcado «biblioteca» y «publicar» se niega con él; «subir» se niega con un proyecto que ya tiene app web.
- Hasta el **corte de noche** (specs/2026-12-17-publicar-sin-versiones/corte.md) todo queda dormido: «hub-vivo» tiene
  `sincronizar: false` y «hub» sigue publicando `apps-script/` como siempre. El corte toca producción y copia las
  Propiedades: espera el sí de Juan.

## Por qué
- Es el escalón 1 de la pirámide: publicar ya no crea versiones, así que el tope de 200 no se puede volver a llenar.
- La dirección /exec no cambia (páginas, ElevenLabs, webhooks y otras apps siguen igual): por eso la Entrada fija es el
  proyecto de siempre y no uno nuevo (camino A de forma.md).
- Riesgo aceptado: Google presenta el modo desarrollo como algo para probar. No hay foto fija: lo subido queda vivo al
  instante y volver atrás es subir lo anterior desde git (el Mudador guarda `sha_anterior`) o revertir el PR del corte.

## Lo que no se toca
- Un activador del Hub tiene que ser una function de primer nivel, pública (sin «_» al final) y con un nombre que se pueda
  leer: `newTrigger('texto')`, `newTrigger(CONSTANTE)` con su texto fijo o `LISTA.forEach(function (x) … newTrigger(x[0]))`.
  Desde la Entrada fija solo se ve lo público de la biblioteca; el check «Entrada fija del Hub al día» lo cuida.
- El acortado nunca renombra una función de primer nivel (Decisión 021); el mismo check lo comprueba con el código real.
- «subir» nunca crea versión ni implementación. Para publicar el Código vivo nunca se usa «publicar» ni «forzar».
- La Entrada fija no se edita a mano: se regenera con `node traslado/entrada-fija.js`.

## Dónde vive
- `traslado/Mudador.js` (acción «subir»: mudSubir_, mudProyecto_ y mudContenido_)
- `traslado/empacar.js` (`biblioteca: true` → «subir»)
- `traslado/entrada-fija.js` (el generador y su modo --revisar)
- `.github/entrada-fija.js` y el caso 9 de `.github/traslado.js` (las pruebas)
