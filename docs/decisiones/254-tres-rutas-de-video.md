# 254 · Tres rutas de video y dos de imagen: cada una con la API oficial de su proveedor, y quien pide nombra el motor

**Estado:** vigente
**Fecha:** 30-dic-2026 · **Quién decidió:** Juan (qué: Wan, Seedance y Meta para video; Meta o Google para imagen; todo por API) · Claude (técnica: cómo se elige, qué pasa sin llave y el tope del día de fábrica, que Juan cambia con una propiedad)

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
- **El costo, dicho antes:** crear un video devuelve `usd_estimado`, y `cotizar` lo dice sin llamar al proveedor. Cotizar se
  resuelve primero, en toda ruta (también la local y la de hoy): no pide el trabajo ni toca ninguna cuenta. Seedance cobra por
  tokens: al terminar se corrige con los que de verdad usó.
- **Lo más largo que pide el Hub por Seedance o Meta son 15 segundos** (`GEN_VIDEO_SEG_MAX_`), aunque ellos lleguen a 30: cada
  segundo cuesta.
- **Tope del día** (segunda vuelta, 30-dic-2026): Seedance y Meta cobran por uso, así que comparten una cuenta del día. Al crear
  se suma el estimado de lista (con el candado único del Hub) y, si con eso pasa del tope, se niega sin llamar al proveedor y
  dice el tope y cómo cambiarlo. De fábrica son US$5 de lista al día (`GEN_TOPE_DIA_USD_`); Juan lo cambia con la propiedad
  `GEN_TOPE_DIA_USD`. Cotizar no suma. Lo reservado solo se devuelve si el proveedor dijo que no (respondió 300 o más) o si
  la tarea falló, y a la cuenta del día solo vuelve lo de hoy; si no respondió, o respondió bien sin tarea o sin imagen, se
  queda en la cuenta y se anota como estimado. La devolución se hace una vez, con el candado y releyendo la tarea. Wan y
  Google siguen como estaban. No se subió ningún tope que ya existiera.
- **El gasto se anota al crear:** en Seedance y Meta, el mismo estimado del tope queda en IA_USO en cuanto el proveedor acepta
  («· estimado»); al terminar solo se anota la diferencia («· ajuste») y el video se marca como guardado después de anotar.
  Así el gasto no depende de que alguien pregunte por la tarea.
- **Las llaves** (`ARK_API_KEY`, `META_MODEL_API_KEY`) se cargan en Ajustes › Llaves, como la de Wan. La de Meta solo viaja a la
  API de Meta; ninguna viaja al enlace de un video. Ninguna llamada del generador sigue redirecciones sola: todas salen por
  `genUf_`, y un 3xx al crear, al preguntar o en una imagen es un error más. En la bajada, si el proveedor manda a otro lado,
  se baja de ahí (solo https, hasta 3 saltos) sin ninguna cabecera. Lo que dice un proveedor en un error se devuelve y se
  guarda sin la llave.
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
- No subas `GEN_VIDEO_SEG_MAX_` ni `GEN_TOPE_DIA_USD_` por código: lo decide Juan (el tope, con su propiedad).
- No saques a Seedance ni a Meta del tope del día, ni sumes a esa cuenta sin el candado.
- No llames a internet desde el generador por fuera de `genUf_`, ni dejes que una llamada siga redirecciones sola, ni mandes
  una llave a un enlace.
- No guardes `GEN_TAREAS` ni la cuenta del día sin el candado, ni llames a internet con el candado tomado.
- Seedance no recibe fotos con caras de personas reales, y las condiciones de Meta piden el permiso de la persona para generar
  su imagen: eso no se rodea.
- El chef del día y la suscripción de Higgsfield siguen como están hasta que Juan cancele.

## Dónde vive
- `apps-script/generador.js`: GEN_MOTORES_, generarVideo_, generarVideoEstado_, genImagenMeta_, genErrorRuta_, genPrecioVideo_,
  genTopeDia_, genTareaPon_, genUf_ y genQuita_.
- `apps-script/gasto.js` (GASTO_GEN_PROV_), `apps-script/llaves.js` (las llaves, que también salen en la pantalla de Ajustes) y
  `apps-script/motion.js` (motionArte_).

## Cómo se cuida
`.github/generador.js` (partes 3b, 3c y 3d), con respuestas fingidas que tienen la forma de la documentación oficial: elegir la
ruta, la falta de llave, cada clase de error, el precio, la tarea que recuerda su ruta y el gasto una sola vez; y, en la 3c, el
tope del día, el gasto al crear, cotizar primero, la bajada que no sigue redirecciones y los errores sin la llave; en la 3d,
qué se devuelve y cuándo, el candado y que ninguna llamada siga redirecciones. Nunca llama a un proveedor.
