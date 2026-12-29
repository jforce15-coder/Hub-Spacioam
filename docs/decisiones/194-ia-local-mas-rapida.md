# 194 · IA local más rápida: un modelo chico adelanta y el grande corrige, y solo se usa si se midió que gana
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: la IA local más rápida, con un modelo chico que adelanta y uno grande que corrige) · Claude (técnica: cómo)

## Contexto
La IA local en la nube (Decisión 120) escribe sus textos internos (guiones, prompts, pruebas) con Qwen3 4B en Ollama. Juan pidió que
sea más rápida con la idea de un modelo chico que adelanta y uno grande que corrige: la decodificación especulativa. El chico propone
unas palabras; el grande las revisa todas de una sola pasada, se queda con las que él habría escrito y escribe él la primera que no.
Lo que sale es lo del modelo grande; solo cambia cuánto tarda.

Medido el 24-dic-2026 con el Ollama fijado (v0.40.23): acepta un modelo `DRAFT` en el Modelfile, pero llama-server lo carga y no lo
usa («no implementations specified for speculative decoding») hasta que se le da `LLAMA_ARG_SPEC_TYPE=draft-simple`. En CPU, con eso
puesto, Qwen3 4B con Qwen3 0.6B fue **más lento** (5,4 contra 9,1 palabras por segundo): el chico solo ayuda donde el grande espera a
la memoria, como en la GPU. Por eso nada se da por hecho: se mide en la L4.

## Decisión
1. **Pack 07 del kit** (`packs/07-rapido.sh`, estado «listo»): baja Qwen3 0.6B (GGUF oficial de Qwen, fijado con commit y huella,
   Apache-2.0), le pone a Ollama `LLAMA_ARG_SPEC_TYPE=draft-simple` (un archivo aparte del servicio) y crea **alma-rapido**:
   `FROM qwen3:4b` (el mismo grande del pack 05) + `DRAFT` el chico + 4 palabras por vuelta.
2. **Solo se usa si gana**: `rapido_medir.py` corre los mismos 3 textos de prueba (inventados) en Qwen3 4B solo y en alma-rapido, y lo
   deja en uso solo si la mediana es al menos 1,15 veces más rápida (`mejora_minima`; nunca menos de 1,05). El resultado va a
   `/mnt/ia/estado/modelo-rapido.json` y el puente se lo dice al Hub en «hola».
3. **Nunca detiene el kit**: si no baja, no crea o no mide, la IA local sigue con Qwen3 4B y el estado dice por qué. Se reintenta con
   `bash instalar.sh --pack 07`.
4. **El Hub elige igual que siempre, en una sola función**: `nubeModeloTexto_` manda lo de siempre a alma-rapido si la máquina dijo que
   lo tiene en uso; el creativo pedido (Decisión 120) manda sobre él; los canales de afuera siguen negados. La máquina solo puede
   decir «alma-rapido»: otro nombre no cuenta.
5. **Cada pack lee su parte de `paquetes.json` por id** (`de_pack NN campo`), no por su lugar en la lista: los packs 02 a 05 leían el
   pack de al lado (índice corrido) y el kit se habría detenido en el 02 al primer encendido.

## Por qué
Más rápido sin cambiar quién escribe: el grande sigue decidiendo cada palabra. Y como en otro hardware puede ser más lento, la máquina
lo comprueba sola antes de usarlo, sin que nadie tenga que acordarse.

## Lo que no se toca
- No uses alma-rapido sin la medida: el Hub solo lo elige con `ollama: "alma-rapido"` del estado.
- No cambies el grande por otro modelo aquí: el grande es el del pack 05 (hay una revisión). Un grande distinto es otra decisión.
- No le pongas `falla` al pack 07: un fallo suyo no puede dejar sin IA local a lo demás.
- No vuelvas a leer `paquetes.json` por índice en un pack (hay una revisión).

## Dónde vive
- `instalar/nube-ia-local/packs/07-rapido.sh`, `instalar/nube-ia-local/puente/rapido_medir.py`, y el pack 07 en paquetes.json del kit
- `instalar/nube-ia-local/comun.sh` (de_pack), `instalar/nube-ia-local/puente/nube-puente.py` (modelo_rapido y la lista de modelos)
- `apps-script/nubeia.js` (nubeModeloTexto_, nubeRevisar_, nubePedir_, nubeHola_)

## Cómo se cuida
`.github/nube-ia-local.js`, parte 7: el pack fijado y con el mismo grande del 05; nunca `falla`; draft-simple, el `DRAFT` comprobado y la
medida antes de usarlo; `decidir` con 6 casos (gana; apenas igual; más lento; medido a medias; sin medida; mínimo bajado a mano);
`nubeModeloTexto_` y `nubeRevisar_` con el rápido; «hola» que solo acepta «alma-rapido»; y que cada `de_pack` de los packs exista en
`paquetes.json` y nadie lea por índice (con el 05 viejo, su caso cae).
