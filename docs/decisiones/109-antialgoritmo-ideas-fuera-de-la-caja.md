# 109 · Antialgoritmo: las ideas de Alma salen fuera de la caja
**Estado:** vigente
**Fecha:** 18-dic-2026 · **Quién decidió:** Juan (qué) · Claude (técnica: cómo)

## Contexto
Juan le pidió a Alma «10 nombres para un café» y salió lo de siempre: Café Tertulia, Gato Negro, El Rincón de Malasaña.
Juan, 18-dic-2026, con el enlace de mankidev/antialgorithm:

> «Cada vez que le pidamos a Alma que piense fuera de la caja o que busque, por ejemplo, 10 ideas de algo, 10 ideas de un
> logo, de negocios, de nombres, o si le pedimos específicamente que piense diferente, deberíamos de usar este repo o lo que
> hace para pensar en ideas disruptivas y diferentes.»

## Decisión
- Una sola pieza, `apps-script/antialgoritmo.js`, decide si el pedido deja una elección creativa abierta (N ideas, nombres,
  logos, eslóganes, negocios; «fuera de la caja», «piensa diferente», «muy genérico», «lo de siempre»).
- Cuando aplica, el método del repo (MIT, © mankidev) va en el prompt de ESE turno de la secretaria, en JSON: nombrar lo
  obvio y alejarse por una razón del caso, una **semilla** que no repite las recientes, opciones distintas en especie con
  UNA recomendación, y las últimas **jugadas** para no volver costumbre la escapatoria.
- Sin otra llamada a la IA: todo va en el mismo turno. La jugada vuelve en la etiqueta `[[jugada: …]]`, que el sistema quita
  y guarda (sin datos del caso) en la propiedad `ANTI_JUGADAS`; las semillas en `ANTI_SEMILLAS`.
- Las reglas de la casa ganan: no aplica a código, arreglos, textos con forma fija (README, commits, mensajes a huéspedes o
  al equipo), datos que se leen ni cuando Juan pide la versión normal.
- La voz de ElevenLabs no se toca (tope del prompt): si en una llamada Alma le pasa el pedido a la secretaria, el bloque
  viaja ahí, corto y para el oído.
- Las sesiones de Claude usan la misma pieza con la skill antialgoritmo (`.claude/skills/antialgoritmo/SKILL.md`).

## Por qué
El método funciona porque no deja que el modelo elija desde su gusto (que es el promedio): parte de afuera, se acuerda
de lo que ya usó y se revisa antes de mostrar. Va en el mismo turno para no subir el gasto, y en una sola pieza para que
la detección no se copie (pirámide, escalón 1).

## Lo que no se toca
- La detección vive solo en `antiIntencion_`; nadie copia sus palabras a otro lado (lo revisa `.github/antialgoritmo.js`).
- Un «hola» o cualquier pedido que no es creativo no recibe el bloque: el presupuesto del prompt no cambia.

## Dónde vive
- `apps-script/antialgoritmo.js` · `apps-script/agente.js` (opAgente_ y agCerrarTurno_) · `apps-script/catalogoskills.js`.
- `.claude/skills/antialgoritmo/semilla.js` (la skill antialgoritmo, con su licencia MIT al lado).
- `.github/antialgoritmo.js` y su paso en `.github/workflows/estandares.yml`.
