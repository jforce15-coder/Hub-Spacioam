# 254 · Tres rutas de video y dos de imagen: cada una con la API oficial de su proveedor, y quien pide nombra el motor

**Estado:** vigente
**Fecha:** 30-dic-2026 · **Quién decidió:** Juan (qué: Wan, Seedance y Meta para video; Meta o Google para imagen; todo por API) · Claude (técnica: cómo se elige y qué pasa sin llave)

## Contexto
Juan piensa cancelar la suscripción de Higgsfield y llegar a los modelos por su API:

> «Estoy pensando cancelar la subscripcion de higgsfield y conseguir acceso a los modelos de video e imagen por medio de API»
> «Para video necesiton que usemos WAN, Serdánce y el modelo de meta» (Seedance)
> «Y si la generamos con meta o con Google. La nitidez es muy buena y el costo es menor» (la imagen)

La Ruta propia (Decisión 102) ya hacía imágenes por Google y videos simples por Wan. Faltaban Seedance, que hasta hoy solo se
usaba dentro de Higgsfield, y Meta, que abrió su API (Muse Video y Muse Image). Lo investigado, con su enlace y su fecha, está
en `specs/2026-12-30-video-wan-seedance-meta/investigacion.md`.

## Decisión
- **Tres motores de video** (`GEN_MOTORES_` de `apps-script/generador.js`): `wan` (Alibaba Model Studio), `seedance` (ByteDance,
  por BytePlus ModelArk, su plataforma internacional) y `meta` (Muse Video, Meta Model API). **Dos de imagen:** `google` y `meta`
  (Muse Image). Cada uno con la API oficial de su proveedor; ningún revendedor en medio.
- **Quien pide nombra el motor** (`motor` en `generar_video` y `generar_imagen`). **Sin nombrarlo nada cambia:** video por Wan
  (el más barato) e imagen por Google.
- **Un motor nombrado sin su llave lo dice** («Falta la llave de X en Ajustes › Llaves») **y nunca cae solo a otra ruta.** Así
  nadie paga una ruta más cara creyendo que usó la barata. Lo de siempre se queda: un video sin motor nombrado y sin la llave de
  Wan sigue yendo a la ruta de hoy (Higgsfield desde una sesión), anotado.
- **Una sola forma para las tres rutas de video:** crear la tarea, guardarla con su ruta, preguntar su estado, bajar el video al
  Drive privado y anotar el gasto una vez. Cada motor solo dice cómo arma su pedido (`genWanPedido_`, `genSeedancePedido_`,
  `genMetaPedido_`) y dónde se pregunta su tarea. `generarVideo_` y `generarVideoEstado_` siguen siendo las únicas.
- **Los errores se dicen por clase,** igual en las tres: llave, saldo o facturación, modelo sin activar, cupo y contenido
  (`genErrorRuta_`). La cuenta sin saldo de BytePlus llega como 403: se mira antes que la llave.
- **El costo, dicho antes:** crear un video devuelve `usd_estimado`, y `cotizar` lo dice sin llamar al proveedor. Seedance cobra
  por tokens: al terminar se anota con los que de verdad usó.
- **Lo más largo que pide el Hub por Seedance o Meta son 15 segundos** (`GEN_VIDEO_SEG_MAX_`), aunque ellos lleguen a 30: cada
  segundo cuesta. No hay un tope de dinero nuevo ni se subió ninguno.
- **Las llaves** (`ARK_API_KEY`, `META_MODEL_API_KEY`) se cargan en Ajustes › Llaves, como la de Wan. La de Meta solo viaja a la
  API de Meta; ninguna viaja al enlace de un video.
- **El gasto:** «Generación · video · seedance», «Generación · video · meta» y «Generación · imagen · meta», en Otros de Alma,
  y los tres entran en la comparación de 30 días contra el plan de Higgsfield.
- **El Estudio de motion** puede mandar su arte por Meta con la propiedad `ESTUDIO_ARTE_MOTOR` = `meta`.

## Por qué
Con una sola forma, sumar un cuarto proveedor es escribir cómo arma su pedido, no otra copia de crear, esperar, bajar y anotar.
Que una ruta sin llave no caiga a otra evita el gasto que nadie pidió. La comparación tiene que sumar todas las rutas propias o
la Ruta propia parecería más barata de lo que es, justo cuando Juan decide si cancela Higgsfield.

## Lo que no se toca
- No hagas que un motor nombrado caiga a otro cuando falla o no tiene llave.
- No llames a Seedance, a Meta ni a Wan desde otro archivo: `.github/generador.js` lo niega.
- No subas `GEN_VIDEO_SEG_MAX_` por código: lo decide Juan.
- Seedance no recibe fotos con caras de personas reales, y las condiciones de Meta piden el permiso de la persona para generar
  su imagen: eso no se rodea.
- El chef del día y la suscripción de Higgsfield siguen como están hasta que Juan cancele.

## Dónde vive
- `apps-script/generador.js`: GEN_MOTORES_, generarVideo_, generarVideoEstado_, genImagenMeta_, genErrorRuta_ y genPrecioVideo_.
- `apps-script/gasto.js` (GASTO_GEN_PROV_), `apps-script/llaves.js` (las llaves, que también salen en la pantalla de Ajustes) y
  `apps-script/motion.js` (motionArte_).

## Cómo se cuida
`.github/generador.js` (parte 3b), con respuestas fingidas que tienen la forma de la documentación oficial: elegir la ruta, la
falta de llave, cada clase de error, el precio, la tarea que recuerda su ruta y el gasto una sola vez. Nunca llama a un proveedor.
