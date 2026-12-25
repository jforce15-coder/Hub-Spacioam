# 192 · El peldaño de la Mac: el mismo modelo abierto en la Mac, solo consultas y sin puertos
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: «tener el modelo Mac Mini en la Mac Mini y aparte… un modelo en la nube y… en los dispositivos») · Claude (técnica: cómo)
**Se apoya en:** la 085 (Kit de la Mac y Puente de escritorio), la 164 (Red de dispositivos), la 178 y la 185 (rutas de la IA y supervisores).

## Contexto
A la pregunta «Cuando Claude no responde, ¿qué hace Alma?» (proyecto Ultron · Alma sin internet o sin Claude), Juan contestó el
20-dic-2026 con tres cerebros: uno en la Mac mini, uno en la nube y uno en los dispositivos. Dos ya existían: los modelos abiertos
en Google Cloud con supervisores (178, 185) y el cerebro local del iPhone y el iPad (alma-app, apagado de fábrica). La Mac no:
el kit tenía Ollama en el pack 90 sin modelo y la tabla de rutas no tenía una fila para ella. Su respuesta es el sí al pack 90.

## Decisión
- **Una ruta más de la tabla** (`mac-local` en `IA_RUTAS_`): habla como los modelos abiertos, corre en la Mac y no paga por uso.
  El orden lo sigue poniendo `iaRutas_` (datos, mínimo, precio): sin examen va después de las rutas probadas y, por costar cero,
  antes de las de la nube que cobran. Ninguna regla la prefiere por nombre.
- **Solo consultas** (`datos: 'consulta'`): nada de huéspedes, envíos ni pagos. Abrirle más espera el sí de Juan, como a toda ruta nueva.
- **El mismo modelo y el mismo traductor que la nube**: qwen3:4b (Apache 2.0) en Ollama, y la consulta viaja con la forma que
  arma `iaAbiertoCuerpo_` y vuelve por `iaAbiertoRespuesta_`. Regla de Juan: el proceso es uno solo, el cerebro solo se cambia.
- **Sin puertos**: la Mac sigue sin escuchar a nadie. Su puente pregunta `texto_tomar` y el Hub le contesta en cuanto hay una
  consulta, o a los 20 s sin nada (espera larga), y entrega con `texto_entregar`. Va por la llave del puente (085) o sellado por la
  Red (164), y por la Red solo un equipo propio y enchufado toma consultas (nunca uno de la etapa «equipo» o «asociados»).
  Como mucho 2 esperas largas a la vez, para no comerse las ejecuciones del Hub que usa el chat. Ollama escucha solo en 127.0.0.1.
- **Nunca espera de más**: sin una pregunta de la Mac en el último minuto, la ruta no se usa; el Hub espera la respuesta 30 s como
  mucho (el cerebro de respaldo tiene 60) y después sigue la próxima ruta. Una entrega tarde no cuenta. Como mucho 4 consultas esperando.
- **Cada consulta, una sola Mac**: la toma una y solo esa la entrega. Todo vive en la caché, como mucho 2 minutos, y se borra al leerse.
  El texto nunca va al registro de la Mac ni a una hoja.
- **En el cerebro de respaldo** (`abiertoLlamar_`): las rutas de la nube van juntas por HTTP y la de la Mac por su cola; los
  supervisores la revisan como a cualquier ruta que no llega al mínimo. La Mac supervisa solo si no hay otra ruta.
- **Apagado de fábrica**: `IA_MAC` = 1 en Ajustes › Diagnóstico, después de correr el pack 90 (`bash instalar.sh --con 90`).

## Por qué
La Mac ya está pagada y su modelo no cuesta por uso: cuando las rutas de siempre no contestan, es el respaldo más barato para las
consultas. Una espera larga deja la consulta en la Mac en menos de un segundo sin abrir un puerto. Con el mismo modelo y el mismo
traductor que la nube, cambiar de cerebro no cambia lo que Alma puede decir.

## Lo que no se toca
- Abrir un puerto en la Mac o un túnel hacia ella: la Mac solo pregunta (085).
- Darle datos de huéspedes, envíos o pagos sin el sí de Juan, o herramientas que envían.
- Cambiar el modelo sin cambiar también el de la nube (un solo modelo abierto), salvo que Juan decida otra cosa.
- El cerebro local del teléfono: es para apoyar al usuario sin señal y nunca manda nada hacia afuera (alma-app).

## Dónde vive
- `apps-script/maclocal.js`: la cola en la caché, la espera del Hub (macTxPedir_), la espera larga (macTxTomar_), la entrega y el estado.
- `apps-script/ia.js`: la fila mac-local, iaRutas_ (solo con la Mac despierta), iaPedir_ y la parte «mac» de iaRutasEstado_.
- `apps-script/cerebroabierto.js`: abiertoLlamar_ llama a la Mac por su cola y a la nube por HTTP.
- `apps-script/escritorio.js` y `apps-script/reddispositivos.js`: las ops texto_tomar y texto_entregar. `apps-script/llaves.js`: IA_MAC.
- `instalar/mac-ia-local/packs/90-ollama.sh` (con el modelo en paquetes.json) y `instalar/mac-ia-local/puente/alma-puente.py` (el hilo de consultas).

## Cómo se cuida
`.github/mac-ia-local.js`, parte 6, con dobles: apagado y Mac dormida no esperan, dos Macs no toman la misma consulta, la entrega
tarde no cuenta, los topes de tamaño y de cola, solo consultas en la tabla, el cerebro de respaldo la llama y el puente solo le pasa a
Ollama lo de su lista. Quitando cada protección, su caso cae.
