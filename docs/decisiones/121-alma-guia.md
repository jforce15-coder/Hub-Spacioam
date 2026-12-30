# 121 · Alma guía: la frase de Alma con la música y el Moment arriba de la roca
**Estado:** vigente
**Desde el 30-dic-2026:** apagada en el inicio (Decisión 256)
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué: eligió la C) · Claude (técnica: cómo)
  **Cambió con la Decisión 167:** la frase y la música ya no van sueltas: son widgets de la Pantalla de Alma (la frase con
  su Moment en una píldora; la música en el widget combinado, el círculo y la píldora que lo abraza). El lugar y el
  escondite siguen aquí, en #alma-guia.

## Contexto
En el banco «Inicio › Alma guía (predicción y música)» (registro pjmxnhbqmh420, #1898) Juan vio tres formas de poner,
arriba de Alma, la música y una predicción según el momento (A dos píldoras · B disco con el Moment como estrella ·
C frase de Alma con dos botones) y eligió la **C** (14-dic-2026).

## Decisión
- **Una frase y dos botones** arriba de la roca del inicio (`js/alma-guia.js`, `#alma-guia` en `alma/inicio.html`).
- **La frase** sale del **Contexto del momento**: casa · caminando · bici · ruta · parado · creando · sin.
- **Botón de música, una sola acción**: suena → «Pausar»; en pausa → «Seguir con «…»»; nada → «Sugerida: …» (la del día,
  `musicaSugeridaDia_`, la misma regla que la pantalla Música del Tablero). Marcado «Spotify». Solo el principal.
- **Moment**: abre la Cámara en Moments saliendo del botón (el Morph). En bici y en ruta **no hay Moment** (no se graba
  manejando): el segundo botón es «Siguiente» o la Sugerida. Al parar (≤ 3 min) y al estar creando, el Moment va primero.
- **El contexto lo calcula el iPhone** (alma-app `ContextoMomento.swift` con CoreMotion; reglas puras en
  `ContextoReglas.swift`): no pide ubicación, no se guarda y no se manda al Hub. El iPad y la computadora usan el Papel
  del aparato («casa»).
- Se esconde con lo mismo que esconde la hora (`#tb-hora`), en una llamada y con la Pantalla del transporte abierta; si
  no cabe entre la barra de arriba y la roca, no sale.

## Por qué
Juan quiere que Alma adivine lo que toca ahora sin abrir otra pantalla. La C habla como Alma (una frase) y deja solo dos
toques. Apple Music y la música libre de derechos todavía no existen en el código: no salen, nada inventado.

## Lo que no se toca
- El Contexto del momento nunca sale del iPhone ni se guarda en el Hub.
- Nada de Moment en bici ni en ruta.
- La música solo con la cuenta del principal (`musica_estado`/`musica_control` lo exigen).

## Dónde vive
- `js/alma-guia.js` (la frase, los botones y dónde caben) · `alma/inicio.html` (#alma-guia, su CSS y los eventos de la app).
- `apps-script/kindlemusica.js` (musicaSugeridaDia_ y la sugerida que ahora pasa musica_control).
- En alma-app: ContextoReglas.swift, ContextoMomento.swift y la acción «contexto» de Puente.swift.
- `.github/alma-guia.js` y su paso en `.github/workflows/estandares.yml`.
