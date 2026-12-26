# 212 · Un solo chat de desarrollo: las demás sesiones le informan a Claudio, y Claudio une
**Estado:** vigente
**Fecha:** 26-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Las rondas y los pedidos que el Hub manda a Claude Code llevaban en su encargo «No unas: Juan une», de antes de que Juan pidiera
unir solo (1-dic-2026). Contradecía a `claudio/CLAUDIO.md`: sus PR quedaban en verde sin que nadie los uniera, y otra sesión le
preguntaba a Juan si los unía. Juan: «Quiero que todo pase a través de ti. Si ellos ya terminaron su trabajo, te tienen que informar
a esta sesión. Y esta sesión es la que me tiene que escribir a mí. Yo ya no tengo que unir manualmente».

## Decisión
- Cada sesión, ronda o rutina **une lo suyo** con la única regla de unir: `claudio/CLAUDIO.md`, sección 3, paso 5.
- Juan tiene **un solo chat** de desarrollo, la sesión «Claudio - Equipo de desarrollo». Las demás sesiones le cuentan a ella.
- Esa sesión repasa los PR abiertos de todos los repos cada pocas horas y termina lo que otra dejó a medias, con la misma regla: nunca
  un PR de otra cuenta o de un fork.

## Por qué
Una regla escrita en dos lugares se contradice. El encargo ahora solo apunta a la de `CLAUDIO.md`.

## Lo que no se toca
- Lo que siempre espera el sí de Juan, también el código que lo cambia: datos, dinero o pagos, llaves, permisos o roles, envíos a terceros
  y un PR que debilita una revisión (Decisión 014).
- Lo que Alma escaló y une ella misma para entregar un pedido (`apps-script/escalar.js`) sigue igual.
- Las preguntas de un pedido siguen llegando con sus opciones a Pendientes (Decisión 166).

## Dónde vive
La regla: claudio/CLAUDIO.md (secciones 3 y 5); la cuida .github/un-solo-claudio.js. El código:
- `apps-script/agentes.js` (AG_UNE_CLAUDIO_)
- `apps-script/escalar.js` (escalarJson_)
- `apps-script/pruebaguiada.js` (el arreglo de una prueba)
