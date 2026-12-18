# 112 · El astro tiene vida propia: su carácter sale del movimiento de la siesta y tiene tres escenas con Alma
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (12-dic-2026: el astro tiene personalidad propia, torpe y tierno, nunca
habla, solo sonidos; se quedan las tres escenas de siesta; 12-dic-2026, en la prueba: «la personalidad va a depender del
movimiento que esté aplicándose en el sleep mode»); cómo se hace, Claude (técnica)

## Contexto
El astro (el solecito o la luna que gira alrededor de Alma, Decisión 035) era un reloj quieto. Juan pidió que tuviera vida:
un carácter propio, escenas con Alma en la siesta y que se portara según el invitado de la siesta que se está moviendo.

## Decisión
- **Su carácter sale del invitado de la siesta** que salió al último (sin ninguno, el robot del mes): una personalidad
  neutra para cada uno (Ordenado, Abrazo, Rebote, Veloz, Cascabel, Prisa, Refunfuño) con su ritmo (`tempo`), el tamaño de
  sus movimientos (`amp`), su torpeza, su manera de viajar, su gracia (`tic`) y su sonido. Todo en `ROCA.astro.vida`.
- **Con Alma quieta** el astro respira y cada 9 a 22 s hace su tic chico, sin alejarse más de `reposo.max` de su lugar.
- **Su turno en la siesta**: una de cada `turno_cada` (2) salidas de la siesta es una escena con el astro (El pleito,
  Empujones, El salto), aparte del mazo de los invitados. Alma se queda en su lugar a su tamaño (se mueve poquito: se
  ladea, se aplasta, se corre de lado) y el astro hace el viaje, siempre por fuera de su cuerpo.
- **Sonidos propios**: osciladores muy bajitos (`sonido.vol` ≤ 0,05), solo después de que la persona tocó la pantalla
  (el navegador lo exige) y solo por una función (`astroSonido`). Nunca habla.
- Las funciones puras (`rocaAstroPose`, `rocaAstroReposo`, `rocaAstroCorte`…) no tocan la página; el cableado pasa la
  pose de Alma por la misma de la siesta (`SI.pose`), así que `siestaTf`, su luz y `data-siesta` no cambian.

## Por qué
Un turno propio no cambia el orden del día de los invitados (ni sus revisiones) y deja que el astro sea el protagonista.
Que Alma se quede en su lugar hace que la escena se lea como un juego entre dos, sin otro paseo por la pantalla.

## Dónde vive
- `js/sa-nav.js`: las funciones puras (rocaAstroPose, rocaAstroReposo, rocaAstroCorte, rocaAstroTurno), el cableado
  (astroEmpieza, astroPasoEscena, astroVidaPinta) y los sonidos (astroSonido). Los números van en ds/tokens/roca.json →
  astro.vida (el bloque ROCA sale de ahí con tools/roca-generar.js); lo revisa .github/astro-vida.js.

## Lo que no se toca
- Nada con «reducir movimiento»: el astro se queda en su lugar y no hay escenas.
- Ningún nombre de película ni de personaje en el repo: los caracteres llevan nombres neutros y se describen por cómo se
  mueven.
- El reloj del astro (`astroPon`, sus grados y su fase) es el mismo: la vida va en una capa de adentro (`.san-astro-v`).
