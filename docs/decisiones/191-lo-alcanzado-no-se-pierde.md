# 191 · Lo alcanzado no se pierde: si Claudio por la API se corta, lo no subido va a su rama y al relevo
**Estado:** vigente
**Fecha:** 24-dic-2026 · **Quién decidió:** Juan (qué: cambiar de cerebro sin perder el trabajo, 23-dic-2026) · Claude (técnica: cómo)

## Contexto
El relevo (Decisión 149) hace que otro cerebro siga donde quedó el anterior, pero solo con lo que el anterior alcanzó a subir y anotar.
Cuando el workflow «Claudio» (la API en GitHub Actions) se cortaba por tiempo, por el límite de uso de la cuenta o por un error, la
máquina de GitHub se borraba con todo lo que Claude había escrito y no había subido. El siguiente cerebro empezaba esa parte de cero.
La rutina y la sesión no tienen este problema de la misma forma: siguen la regla de subir la rama antes de anotar.

## Decisión
- **Un paso nuevo, «Guardar lo alcanzado»** (`.github/claudio/claudio.py guardar`), corre solo si el trabajo falló y antes del aviso de
  fallo. En Hub-Spacioam y en los repos de Juan que Claudio clonó al lado:
  - si estaba en su rama `claude/…`, sube ahí; si estaba en `main` (o sin rama), crea `claude/guardado-<id>`. Nunca sube a `main` ni
    a la fuerza: si la rama remota avanzó, la junta con un merge; si choca, no sube y lo dice;
  - suma los cambios de lo que ya estaba en git y, de lo nuevo, solo archivos de texto con extensión de código (js, html, css, md,
    json, py, swift, yml…) de hasta 1 MB. Nunca una foto, un PDF, un audio, un archivo con forma de llave (`.env`, `.pem`,
    `credentials…`, `*.local.json`, `.mcp.json`) ni nada de `.claude/` o `node_modules/`; con más de 200 nuevos, no sube ninguno.
    Lo deja en un commit «WIP: …» con el id del pedido, sin correr hooks;
  - si quedó un merge o un rebase a medias, no guarda y lo dice;
  - antes de subir, `correcciones.js --privado` revisa lo agregado y los mensajes de commit (reglas `llave`, `llave-de-respaldo` y
    `dato-personal`, que ahora también reconocen las llaves de Anthropic y de GitHub), y se niega si aparece el valor de una llave del
    job (la del Hub, la de GitHub, la de la API) o un trozo del texto del pedido. Si cae algo, no sube. El registro del workflow solo
    dice qué regla cayó: ni el archivo ni la línea, porque es público;
  - corre la copia de `claudio.py` y `correcciones.js` que está en `main`, no la del árbol que Claude acaba de editar: lo revisado no
    puede apagar su propia revisión.
- **El relevo lo cuenta.** Con la llave del pedido (sin gastarla) anota en «hecho» dónde quedó cada repo, o por qué no se pudo guardar.
  La rama y el commit del relevo solo se reemplazan cuando era la rama propia del Hub; una rama de guardado se nombra en «hecho» y el
  siguiente cerebro la suma a la suya.
- **Claude Code trabaja 100 minutos** (antes 110): el job dura 120 y quedan unos 15 para guardar, reportar el costo y avisar.

## Por qué
Es el único momento en que se puede salvar ese trabajo: después, la máquina ya no existe. Subirlo a una rama `claude/…` no une nada:
el PR y sus revisiones siguen igual, y el siguiente cerebro lo revisa antes de seguir.

## Lo que no se toca
- El relevo, `claudioDonde_` y quién sigue el trabajo (Decisiones 129 y 149): el aviso de fallo sigue igual, después de guardar.
- Las revisiones del PR: lo guardado es un WIP en una rama y pasa por todas al abrir o actualizar el PR.

## Dónde vive
- `.github/claudio/claudio.py`: el paso guardar (y guardar_repo, repos).
- `.github/workflows/claudio.yml`: el paso «Guardar lo alcanzado».
- `.github/correcciones.js`: el modo privado (solo llaves y datos personales).
- `.github/claudio-guardar.py`: la prueba con repos y un Hub de mentira (su paso en `.github/workflows/estandares.yml`).
