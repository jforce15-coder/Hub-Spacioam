# 072 · La Agencia de especialistas: los lee el Hub desde hub.spacioam.com y quien orquesta elige uno por parte, con su sombrero
**Estado:** vigente
**Fecha:** 16-dic-2026 · **Quién decidió:** Juan (el pedido: que Los 4 y Alma usen los agentes de agency-agents y que quien orquesta elija al correcto); cómo se guarda, se filtra y se usa, Claude (técnica)

## Contexto
Juan, 16-dic-2026: «Me gustaría que agregáramos este skill y que lo pusiéramos para cuando los 4 fantásticos trabajen, y
también para Alma… si hacemos un pedido de algo técnico, entonces el resultado tiene que ser de excelente nivel… que el agente
que orquesta escoja al agente correcto.» El repo github.com/msitarzewski/agency-agents (MIT) trae ~280 especialistas en .md
(4,9 MB). El proyecto de Apps Script del Hub ya pesa ~5 MB: meterlos ahí lo tumba.

## Decisión
- **Fuera de Apps Script.** Los .md viven en `agencia/<división>/` (fijados al commit dca2ec4, con su LICENSE y la atribución
  en `agencia/README.md`). `node tools/agencia.js` arma lo que se sirve: `agencia/indice.json` (id, nombre, división, para qué
  corto y palabras en español; menos de 95 KB para una llave de CacheService) y `agencia/sombreros/<id>.json` (~1 500 tokens,
  sin código). El Hub los lee de hub.spacioam.com (`apps-script/agencia.js`) y los guarda 6 h. Los .md no se sirven (solo son
  la fuente); `--revisar` comprueba que lo servido esté al día.
- **Contenido no confiable.** Se excluye lo obvio (plataformas de China, Drupal, gobiernos de EE. UU., Francia y Corea, la copia
  atada a una memoria externa; la lista con su porqué en `tools/agencia.js`) y en un sombrero nunca entra una línea que pida
  saltarse reglas, mandar datos afuera o correr código bajado. Un id que el modelo invente o que no esté entre los candidatos
  no entra (`cuatroLEspValido_`).
- **Filtro barato, sin IA.** Las raíces del pedido contra el índice: nombre 3, palabras en español 3, división 2, para qué 1;
  las raíces de un mandado («web», «precio», «foto»…) valen 1. Desde 3 puntos entra, máximo 8. La charla y los mandados no
  traen ninguno: el Coordinador ve lo mismo que antes y no se gasta de más.
- **Uno o ninguno, por parte.** El Coordinador ve `especialistas_posibles` y en cada parte de `planear` (o en `repartir`) pone
  `especialista` con `porque_especialista` en una línea. La parte, la cola y el agente guardan `esp` y `espn` (el nombre con su
  división). El agente del carril trabaja con el **sombrero** en su system (con la marca de caché: se paga una vez por turno);
  su encargo dice con qué sombrero. Las reglas de Spacio AM y las de su rol mandan sobre el sombrero (`AGENCIA_REGLAS_`).
- **Alma**: la herramienta `especialista` (a demanda, no carga en la charla): `buscar` da los candidatos y ella dice en una
  línea a quién eligió; `usar` le da el sombrero para contestar con ese nivel; o `los_4 pedir` con `especialista` (el
  Coordinador lo ve primero). El prompt de voz no cambia.
- **La historia lo dice**: el Coordinador «Eligió: Buscador con el sombrero de …: su porqué» y el agente «Con el sombrero de …:
  su encargo» (Los 4 en Safari y la app lo pintan de la historia; la tarjeta del agente lo dice bajo su nombre).

## Lo que un agente rompería sin saberlo
- Copiar los .md o el índice a `apps-script/`: el proyecto pasa de su tope y deja de publicarse.
- Servir los .md (agregar `md` a `publicarKvServido_`): sube 4,9 MB a KV sin que nadie los lea.
- Quitar `AGENCIA_DEBILES_` o bajar `AGENCIA_MIN_PUNTOS_`: los mandados empiezan a traer especialistas y el Coordinador gasta
  más en cada pedido.
- Aceptar cualquier `especialista` del modelo: una parte podría ponerse un sombrero que no se revisó.
- Subir de commit sin revisar: `tools/agencia.js --importar` se niega si el clon no está en `AGENCIA_COMMIT`; al cambiarlo,
  revisa lo nuevo como contenido no confiable.
